#!/usr/bin/env node
// test-phone-composer-chrome — THE PHONE COMPOSER (lane phone-chat-composer, owner 2026-10-13: "手机版布局有点丑陋啊…
// 输入框非常窄。下面状态栏又很稀疏") in a real Chrome: the REAL ChatInput + ChatStatusBar bundle stacked like the chat
// view's bottom panel, the real public CSS, the hub voice route over a FAKE Dropline, a fake microphone.
//   phone 390 / 412 (DPR 3, Android UA, touch): the field owns ≥ 72 % / ≥ 75 % of the composer row; ONE "+" door
//     (36×36) whose sheet reaches the image / file / folder inputs; the mic INSIDE the field's trailing edge and its
//     recording capsule in place (fake getUserMedia) → the words land; send 40×40 sends; the ⤢ glyph only past 2 lines;
//     the status bar the strip's SAME two rows ≤ 84 px (lane mask-value-shape, the owner's arrangement of 2026-11-14 — it
//     was ONE row with the rest behind ⋯), no horizontal overflow with the agent-browser chip present, no gap > 8 px,
//     nothing folded; the thinking level inside the model door, the output style a row of «⚙ 对话设置» (each opens its menu)
//   desk 1100: the composer + bar DOM signature is the pinned desk one; its PNG equals the one rendered with the lane's
//     phone CSS block stripped (RED control: the same block un-gated ⇒ a different PNG)
//   ③ lane phone-take-photo (owner 2026-11-09 «为啥我在手机上添加图片的时候不能拍照»): the sheet reads 拍照 / 照片 / 文件 / 文件夹,
//     each with its glyph; 拍照's input = image/*, capture="environment", one shot; the gallery's = image/*, multiple, NO
//     capture; a photo set on the camera input (DOM.setFileInputFiles — headless Chrome has no camera) = ONE chip, sent with
//     the message as an image block; a cancelled camera adds nothing and says nothing; a phone-wide window on a FINE pointer
//     (no finger device) has no 拍照 row; the desk has no camera input at all
//   ⑥ THE BOX KEEPS ITS WIDTH (主开发 r8870, a colleague's report: «Resumed … to deliver: …» squeezed the box to one letter a line):
//     at 390 (phone) and 520, en / zh / ja, every form of the resumed line with a long name stands on a line of its own and the field
//     keeps its placeholder on one line (measured: its inner width against the placeholder's one-line width); the squeeze's own scene
//     (a name grown until the note leaves the box ~24 px) on the cure and, RED, on the release (chat.css with the block stripped);
//     every other note of the row shown with one word never shares the box's line. PNGs box-width-<en|zh>-<390|520>-<before|after>.png
//   ⑦ row B-437e's follow (主开发 r11168): A REFUSED SEND WITH ITS WORDS BACK — the picture. A PLANT, said: the real ChatInput, the
//     real CSS and the real toast; the hub's refusal (send_failed) stubbed: the give-back road called as chat-view's _giveRefusedBack
//     calls it (ChatInput.refusedSend with THAT send's msgId), the toast's words read from src/lib/chat-view.js's own text. A send,
//     then words typed since: the refused words come back IN FRONT, a blank line between. PNG refused-send-words-back-en-520.png
//   ⑧ the row's words of the first look: of what a value is, there while there is room and the first to go; the key that sends, by its name; where the clock stood the word «Queue», no wider and no higher
// PNGs: PHONE_COMPOSER_PNG_DIR (default: the scratch dir; else the kit's --shots folder VS_UI_SHOTS_DIR), named <PHONE_COMPOSER_TAG|after>-390.png, -412.png,
//   -412-light.png, -390-rec.png, -390-settings.png, -390-sheet.png, -390-shot.png, desk-1100.png
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, removeOwnTree } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): the start's own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE START'S OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so the browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-phone-composer-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 700) : ''}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const root = scratch('phonecomp');
process.on('exit', () => { for (const d of [root, SCRUB_TMP]) for (let i = 0; i < 20 && removeOwnTree(d) !== true; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50); });   // what this run wrote goes with it (r20232: /tmp is memory, and it had no name left for a file); its browser was ended a moment ago and may still write, so it is asked again
const SHOTS = process.env.PHONE_COMPOSER_PNG_DIR || process.env.VS_UI_SHOTS_DIR || root;   // the kit's --shots folder (r7403's pictures)
const TAG = process.env.PHONE_COMPOSER_TAG || 'after';
let chrome = null, srv = null, vendor = null;
const end = (code) => { try { chrome && chrome.kill('SIGKILL'); } catch { } try { srv && srv.close(); vendor && vendor.close(); } catch { } process.exit(code); };
// the suite's own clock (scripts/suite-watchdog.mjs, the two-clock rule): its 150 s ceiling, before the gate's budget — it names
// the leg it was in, the CDP calls nobody answered, and the gate's digest (it was `✗ TIMEOUT (150 s)` and nothing else)
const CDP_PENDS = new Set();
armWatchdog({ capMs: 150e3, exit: end, pending: () => [...CDP_PENDS].flatMap((m) => [...m.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`)) });

// ── the fake Dropline (answers every dictation with one sentence) ──
vendor = http.createServer((req, res) => {
  req.on('data', () => { });
  req.on('end', () => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ request_id: 'dct_p1', mode: 'dictate', final_text: 'DICTATED ON THE PHONE', transcript: { text: 'dictated on the phone', language: 'en' }, rewrite: { status: 'used', reason: null } })); });
});
await new Promise((r) => vendor.listen(0, '127.0.0.1', r));
const express = require(path.join(REPO, 'node_modules/express'));
const store = { resolveIntegration: (id) => (id === 'dropline' ? { source: 'user', values: { apiKey: 'dl_phone_fake_0123456789' } } : { source: 'none', values: {} }) };
const prefs = { enabled: true, config: { language: 'auto' } };
const client = require(path.join(REPO, 'src/server/dropline-client.js')).create({ integrations: () => store, pluginOn: () => prefs.enabled, base: `http://127.0.0.1:${vendor.address().port}`, log: { log() { }, warn() { } } });

// ── the page: ChatInput over ChatStatusBar inside a .chat-view column (the chat window's bottom panel) ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const entry = `import { ChatInput } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-input.js'))};
import { ChatStatusBar } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-status-bar.js'))};
import { showToast } from ${JSON.stringify(path.join(REPO, 'src/lib/utils.js'))};
window.__toast = showToast;   // ⑦ (row B-437e's follow): the real toast
window.__sent = [];
const ws = { send(m) { if (m && m.type === 'chat-input') window.__sent.push(m.text); }, on() {}, off() {}, onMessage() {}, isConnected: () => true };
window.__mount = () => {
  const frame = document.getElementById('frame');
  const list = document.createElement('div'); list.className = 'chat-message-list'; list.style.flex = '1';
  const ci = new ChatInput(ws, 'sess-phone-composer', { onSend() {}, onInterrupt() {}, getCwd: () => '/home/u/projects/vibespace', getHost: () => null, getUploadDir: () => '',
    isTouch: () => window.innerWidth <= 768, getTouchEnterSends: () => false, getEnterSends: () => true,
    getVoiceFacts: () => ({ title: 'Phone composer', messages: [] }), openPlugins: () => {} });
  const sb = new ChatStatusBar(ws, 'sess-phone-composer', { backend: 'claude', onSearch: () => { window.__searched = (window.__searched || 0) + 1; } });
  frame.append(list, ci.element, sb.element);
  sb.popupContainer = frame;
  sb.setModel('claude-fable-5-1'); sb.setEffort('high', 'high'); sb.setOutputStyle('ultracode'); sb.setPermMode('bypassPermissions');
  sb.setBrowserProfile({ key: 'k1', fact: { input: 'agent' }, words: { show: true, line: 'Agent 浏览器 · 无配置（临时浏览器）', amber: false } });
  ci.updateTodos(Array.from({ length: 13 }, (_, i) => ({ content: 'step ' + (i + 1), activeForm: 'doing step ' + (i + 1), status: i < 8 ? 'completed' : (i === 8 ? 'in_progress' : 'pending') })));
  window.__ci = ci; window.__sb = sb;
  return true;
};`;
await esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(root, 'page.js'), loader: { '.css': 'empty' }, logLevel: 'error' });
const app = express();
app.use(require(path.join(REPO, 'src/routes/voice.js')).create({ client, prefs: () => prefs, log: { log() { }, warn() { } } }));
// chat.css variants for the desk proof: as shipped · the lane's phone block stripped · the same block un-gated (RED control)
const chatCss = fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8');
const BLOCK = /\/\* ── THE PHONE COMPOSER[\s\S]*?\/\* ── end THE PHONE COMPOSER ── \*\//;
const BOX_BLOCK = /\/\* ── THE BOX KEEPS ITS WIDTH[\s\S]*?\/\* ── end THE BOX KEEPS ITS WIDTH ── \*\//;   // ⑥: the row's law, stripped = the release
const cssVariant = { real: chatCss, stripped: chatCss.replace(BLOCK, ''), leak: chatCss.replace(BLOCK, (b) => b.replace(/@media \(max-width: 768px\), \(pointer: coarse\) and \(max-width: 1023px\)/g, '@media all')), release: chatCss.replace(BOX_BLOCK, '') };
for (const n of ['style', 'viewers', 'fonts']) if (fs.existsSync(path.join(REPO, `public/${n}.css`))) app.get(`/${n}.css`, (q, s) => s.type('text/css').send(fs.readFileSync(path.join(REPO, `public/${n}.css`))));
app.get('/chat.css', (q, s) => s.type('text/css').send(cssVariant[q.query.v] || chatCss));
app.get('/page.js', (q, s) => s.type('text/javascript').send(fs.readFileSync(path.join(root, 'page.js'))));
app.get('/', (q, s) => s.type('text/html').send(`<!doctype html><html data-theme="${q.query.theme === 'light' ? 'light' : 'dark'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/viewers.css"><link rel="stylesheet" href="/chat.css?v=${q.query.css || 'real'}"><link rel="stylesheet" href="/fonts.css"><style>body{margin:0;background:var(--bg-window)} #frame{position:fixed;inset:0;display:flex;flex-direction:column}</style></head><body><div id="frame" class="chat-view"></div><script src="/page.js"></script></body></html>`));
const PORT = await freePort();
srv = http.createServer(app);
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));

// ── Chrome: a scratch profile, a private HOME / XDG_RUNTIME_DIR, headless (no DISPLAY) ──
const CDP_PORT = await freePort();
const chromeHome = path.join(root, 'chrome-home'), chromeRun = path.join(root, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true, mode: 0o700 });
const cenv = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun };   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): through the one scrub (the displays dropped there), its HOME and runtime folder set after
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${path.join(root, 'profile')}`, 'about:blank'], { env: cenv, stdio: 'ignore' });
const WebSocket = require(path.join(REPO, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }

const FAKE_MIC = `(() => {
  window.__gum = 0;
  const gum = async () => { window.__gum++; const ac = new AudioContext(); const o = ac.createOscillator(); const d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = gum;
  class FakeRecorder extends EventTarget {
    constructor(stream, opts) { super(); this.stream = stream; this.mimeType = (opts && opts.mimeType) || 'audio/webm;codecs=opus'; this.state = 'inactive'; }
    static isTypeSupported(t) { return /webm/.test(t); }
    start() { this.state = 'recording'; }
    stop() { if (this.state === 'inactive') return; this.state = 'inactive'; setTimeout(() => { this.ondataavailable && this.ondataavailable({ data: new Blob(['OPUS-FAKE '.repeat(40)], { type: this.mimeType }) }); this.onstop && this.onstop(); }, 30); }
  }
  window.MediaRecorder = FakeRecorder;
  // which hidden input a sheet row reached (the file chooser itself never opens headless)
  window.__picked = [];
  const click = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () { if (this.type === 'file') { window.__picked.push(this.hasAttribute('webkitdirectory') ? 'folder' : this.hasAttribute('capture') ? 'camera' : (this.accept === 'image/*' ? 'image' : 'file')); return; } return click.call(this); };
})();`;
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 15; SM-S938B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
async function page(w, h, { phone, theme = 'dark', css = 'real', lang = 'zh' }) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(); CDP_PENDS.add(pend);
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id).r(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, { r, method, at: Date.now() }); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {} ${FAKE_MIC}` });
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (phone) { await cdp('Emulation.setUserAgentOverride', { userAgent: ANDROID_UA, platform: 'Linux armv8l' }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: phone ? 3 : 1, mobile: !!phone });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?theme=${theme}&css=${css}` });
  for (let i = 0; i < 100 && !(await ev('typeof window.__mount === "function" && document.readyState === "complete"').catch(() => false)); i++) await sleep(100);
  await ev('window.__mount()');
  await ev('document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))');
  const until = async (expr, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(60); } return false; };
  await until(`!document.documentElement.classList.contains('voice-absent')`, 5000); // lane voice-everywhere: the mic shows once /api/voice/status said on
  const mouse = async (type, x, y, buttons = 0) => cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const tap = async (sel) => {
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null; })()`);
    if (!r) return false;
    await mouse('mouseMoved', r[0], r[1]); await mouse('mousePressed', r[0], r[1], 1); await mouse('mouseReleased', r[0], r[1]);
    await sleep(120); return true;
  };
  const shot = async (file, band = 300) => {
    fs.mkdirSync(SHOTS, { recursive: true });
    const pic = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: h - band, width: w, height: band, scale: 1 } });
    const buf = Buffer.from(pic.result.data, 'base64');
    if (file) { fs.writeFileSync(path.join(SHOTS, file), buf); console.log(`    (PNG ${path.join(SHOTS, file)})`); }
    return crypto.createHash('sha1').update(buf).digest('hex');
  };
  return { cdp, ev, until, tap, shot, close: () => { CDP_PENDS.delete(pend); ws.close(); } };
}
const rect = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; })()`;
const inside = (a, b) => a && b && a.l >= b.l - 0.5 && a.r <= b.r + 0.5 && a.t >= b.t - 0.5 && a.b <= b.b + 0.5;

// ③ lane phone-take-photo: the camera door's input, a shot through it, a cancel; a headless Chrome has no camera, so the shot
// is a real JPEG file set on the input by CDP (DOM.setFileInputFiles) — what the camera hands the page after a shot
const SHOT_JPG = path.join(root, 'shot.jpg');
async function cameraLeg(p) {
  console.log('③ 390 — the camera door (lane phone-take-photo)');
  // the «photo»: a real JPEG drawn by the page itself (a device label), written where CDP can hand it to the input
  const jpg = await p.ev(`(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 480; const g = c.getContext('2d'); g.fillStyle = '#5b6470'; g.fillRect(0, 0, 640, 480); g.fillStyle = '#f4f1e8'; g.fillRect(120, 150, 400, 180); g.fillStyle = '#222'; g.font = 'bold 40px sans-serif'; g.fillText('SW-3F-07', 170, 230); g.font = '26px sans-serif'; g.fillText('10.0.3.7 · port 24', 170, 290); return c.toDataURL('image/jpeg', 0.85).split(',')[1]; })()`);
  fs.writeFileSync(SHOT_JPG, Buffer.from(jpg, 'base64'));
  const attrs = await p.ev(`(() => { const ins = [...document.querySelectorAll('#frame .chat-input-wrap > input[type=file]')]; return ins.map((e) => ({ accept: e.accept, capture: e.getAttribute('capture'), multiple: e.multiple, dir: e.hasAttribute('webkitdirectory') })); })()`);
  const cam = attrs.filter((a) => a.capture !== null), gal = attrs.filter((a) => a.capture === null && a.accept === 'image/*');
  ok('390: ONE camera input — image/*, capture="environment", one shot', cam.length === 1 && cam[0].accept === 'image/*' && cam[0].capture === 'environment' && !cam[0].multiple, attrs);
  ok('390: the gallery input has NO capture and keeps multiple', gal.length === 1 && verdictOf(gal[0].multiple), attrs);
  if (cam.length !== 1) { // no camera door to drive: the rest of the leg fails BY NAME (the base's RED), never a page throw
    for (const n of ['390: a cancelled camera adds nothing and says nothing', '390: CDP set the shot on the camera input', '390: the shot becomes ONE attachment chip (the picked image\'s chip, its name) and nothing is said', '390: the shot is sent WITH the message — one image block (image/jpeg) + the words; the chip row clears']) ok(n, false, 'no camera input');
    return;
  }
  await p.ev(`(() => { const t = document.querySelector('#frame textarea'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); window.__toasts = 0; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts++; }).observe(document.body, { childList: true, subtree: true }); return true; })()`);
  // a cancelled camera: the input fires `cancel` (no file) — and a change with no file: nothing is added, nothing said
  await p.ev(`(() => { const c = document.querySelector('#frame .chat-input-wrap > input[capture]'); c.dispatchEvent(new Event('cancel', { bubbles: true })); c.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
  await sleep(300);
  const after0 = await p.ev(`({ chips: document.querySelectorAll('#frame .chat-attach-item').length, toasts: window.__toasts })`);
  ok('390: a cancelled camera adds nothing and says nothing', after0.chips === 0 && after0.toasts === 0, after0);
  const doc = await p.cdp('DOM.getDocument', { depth: 0 });
  const q = await p.cdp('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#frame .chat-input-wrap > input[capture]' });
  const set = await p.cdp('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: [SHOT_JPG] });
  ok('390: CDP set the shot on the camera input', !set.error && !!q.result.nodeId, set.error || q);
  const chip = await p.until(`document.querySelectorAll('#frame .chat-attach-item').length === 1 && !!document.querySelector('#frame .chat-attach-item img')`, 5000);
  const one = await p.ev(`({ chips: document.querySelectorAll('#frame .chat-attach-item').length, name: (document.querySelector('#frame .chat-attach-name') || {}).textContent, toasts: window.__toasts })`);
  ok('390: the shot becomes ONE attachment chip (the picked image\'s chip, its name) and nothing is said', gateOf(chip) && one.chips === 1 && one.name === 'shot.jpg' && one.toasts === 0, one);
  await p.shot(`${TAG}-390-shot.png`);
  await p.ev(`(() => { const t = document.querySelector('#frame textarea'); t.value = 'the label on the switch'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  const n0 = await p.ev('window.__sent.length');
  await p.tap('#frame .chat-send-btn');
  await p.until(`window.__sent.length > ${n0}`, 3000);
  const sent = await p.ev(`(() => { try { const m = JSON.parse(window.__sent[window.__sent.length - 1]); const c = m.message.content; return { images: c.filter((b) => b.type === 'image').map((b) => b.source.media_type + ':' + b.source.data.length), text: (c.find((b) => b.type === 'text') || {}).text, chips: document.querySelectorAll('#frame .chat-attach-item').length }; } catch (e) { return { raw: window.__sent.slice(-1), err: String(e) }; } })()`);
  ok('390: the shot is sent WITH the message — one image block (image/jpeg) + the words; the chip row clears', gateOf(sent.images) && sent.images.length === 1 && gateOf(/^image\/jpeg:\d+$/.test(sent.images[0])) && sent.text === 'the label on the switch' && sent.chips === 0, sent);
}

/** piece 7's resumed line (16c64ec4d): {hidden, display, h} of #frame's .chat-resumed-line, or null when the composer has none */
const RESUMED_LINE = "(() => { const rl = document.querySelector('#frame .chat-resumed-line'); if (!rl) return null; const b = rl.getBoundingClientRect(); return { hidden: rl.hidden, display: getComputedStyle(rl).display, h: Math.round(b.height * 10) / 10 }; })()";
async function phoneLeg(w, minRatio) {
  console.log(`① phone ${w} (DPR 3, Android UA, touch, dark) — the field owns the row, one + door, the mic in the field, one 40-px bar`);
  const p = await page(w, 860, { phone: true });
  await p.shot(`${TAG}-${w}.png`);
  const rl = await p.ev(`${RESUMED_LINE}`);
  ok(`${w}: with no delivery resume the resumed line (piece 7) is in the composer, hidden, and takes no room (display none, height 0)`, !!rl && rl.hidden === true && rl.display === 'none' && rl.h === 0, rl);
  const m = await p.ev(`(() => {
    const area = document.querySelector('#frame .chat-input-area'), cs = getComputedStyle(area);
    const row = area.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const ta = document.querySelector('#frame textarea').getBoundingClientRect();
    const bar = document.querySelector('#frame .chat-status-bar');
    const els = [...bar.children].filter((e) => e.offsetWidth > 0 && !e.classList.contains('chat-status-rowbreak'));
    const kids = els.map((e) => e.getBoundingClientRect());
    // (lane mask-value-shape, the strip's step two) a gap is judged between NEIGHBOURS ON ONE ROW; the space before a mark the
    // arrangement pushes to its row's end («⚙ 对话设置» on row 2, the context at the short forms — margin-left: auto) is the
    // arrangement's, not a gap (the hosted run: 9 px before ⚙ at 390 and 412)
    const pushed = (e) => e.matches('.chat-status-two-rows > .chat-status-settings, .chat-status-two-rows.chat-status-short > .chat-status-ctx');
    const gaps = []; for (let i = 1; i < kids.length; i++) { const same = Math.abs((kids[i].top + kids[i].height / 2) - (kids[i - 1].top + kids[i - 1].height / 2)) <= 6; if (same && !pushed(els[i])) gaps.push({ at: els[i].getAttribute('data-chip'), px: Math.round((kids[i].left - kids[i - 1].right) * 10) / 10 }); }
    const gap = gaps.reduce((m, g) => Math.max(m, g.px), 0);
    const mids = []; for (const y of kids.map((r) => r.top + r.height / 2).sort((a, b) => a - b)) if (!mids.length || y - mids[mids.length - 1] > 6) mids.push(y);
    const shown = [...document.querySelectorAll('#frame .chat-input-wrap > *')].filter((e) => e.offsetWidth > 0).map((e) => e.className);
    return { ratio: ta.width / row, row, ta: ta.width, taH: ta.height, barH: bar.getBoundingClientRect().height, sw: bar.scrollWidth, cw: bar.clientWidth, gap, gaps, browser: !!bar.querySelector('.chat-status-browser'), more: !!bar.querySelector('.chat-status-more'), folded: bar.querySelectorAll('.chat-status-folded').length, rows: mids.length, shown };
  })()`);
  ok(`${w}: the field owns ≥ ${minRatio * 100} % of the composer row (${(m.ratio * 100).toFixed(1)} % of ${m.row} px)`, m.ratio >= minRatio, m);
  ok(`${w}: the field is ≥ 44 px tall at rest`, m.taH >= 44 && m.taH < 60, m.taH);
  ok(`${w}: the row shows ONE leading door and the field — no image / upload / mic buttons beside it`, JSON.stringify(m.shown) === JSON.stringify(['chat-plus-btn', 'chat-input-field']), m.shown);
  const plus = await p.ev(rect('#frame .chat-plus-btn')), send = await p.ev(rect('#frame .chat-send-btn')), field = await p.ev(rect('#frame .chat-input-field textarea')), mic = await p.ev(rect('#frame .chat-input-field .chat-voice-btn'));
  ok(`${w}: the + door is 36×36`, gateOf(plus) && Math.round(plus.w) === 36 && Math.round(plus.h) === 36, plus);
  ok(`${w}: send is 40×40`, gateOf(send) && Math.round(send.w) === 40 && Math.round(send.h) === 40, send);
  ok(`${w}: the mic sits INSIDE the field at its trailing edge (a 40×40 hit area — lane voice-everywhere)`, gateOf(inside(mic, field)) && field.r - mic.r <= 8 && Math.round(mic.h) === 40, { mic, field });
  ok(`${w}: the status bar is the strip's TWO rows ≤ 84 px (${m.rows} rows, ${Math.round(m.barH)} px)`, m.rows === 2 && m.barH <= 84, { rows: m.rows, barH: m.barH });
  ok(`${w}: no horizontal overflow with the agent-browser chip present`, gateOf(m.browser) && m.sw <= m.cw, m);
  console.log(`    ${w}: the gaps judged (neighbours on one row): ${JSON.stringify(m.gaps)}`);
  ok(`${w}: no gap between neighbouring bar chips > 8 px (⚙ pushed to row 2's end is the arrangement's), nothing behind ⋯ (no ⋯, nothing folded)`, m.gap <= 8 && !m.more && m.folded === 0, m);
  // the + sheet: four rows (lane phone-take-photo: 拍照 first, on a finger device), each reaching its own hidden input
  const picked = [];
  for (const i of [0, 1, 2, 3]) {
    await p.tap('#frame .chat-plus-btn');
    const rows = await p.ev(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => ({ text: e.textContent.trim(), svg: !!e.querySelector('.chat-sheet-ico svg'), h: Math.round(e.getBoundingClientRect().height) }))`).catch(() => []);
    if (i === 0) {
      if (w === 390) await p.shot(`${TAG}-390-sheet.png`, 420);
      ok(`${w}: the + sheet says what each row opens — 拍照 / 照片 / 文件 / 文件夹`, JSON.stringify(rows.map((r) => r.text)) === JSON.stringify(['拍照', '照片', '文件', '文件夹']), rows);
      ok(`${w}: every sheet row wears its glyph and is ≥ 44 px tall (the phone sheets' row)`, rows.length === 4 && verdictOf(rows.every((r) => r.svg && r.h >= 44)), rows);
    }
    await p.tap(`.context-menu .context-menu-item:nth-child(${i + 1})`);
    picked.push(...(await p.ev('window.__picked.splice(0)')));
  }
  ok(`${w}: each sheet row reaches its input (camera · image · file · folder)`, JSON.stringify(picked) === JSON.stringify(['camera', 'image', 'file', 'folder']), picked);
  if (w === 390) await cameraLeg(p);
  // the ⤢ glyph: hidden at one line, shown past two
  const exp1 = await p.ev(`document.querySelector('#frame .chat-expand-btn').offsetWidth`);
  await p.ev(`(() => { const t = document.querySelector('#frame textarea'); t.focus(); t.value = 'one\\ntwo\\nthree\\nfour'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await sleep(100);
  const exp2 = await p.ev(rect('#frame .chat-expand-btn')), field2 = await p.ev(rect('#frame .chat-input-field textarea'));
  ok(`${w}: ⤢ hidden at one line, inside the field past two lines`, exp1 === 0 && gateOf(exp2) && exp2.w > 0 && verdictOf(inside(exp2, field2)), { exp1, exp2, field2 });
  // send
  await p.ev(`(() => { const t = document.querySelector('#frame textarea'); t.value = 'hello from the phone'; t.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await p.tap('#frame .chat-send-btn');
  ok(`${w}: the send button sends`, verdictOf(await p.until(`window.__sent.includes('hello from the phone')`, 3000)), await p.ev('window.__sent'));
  // the mic: capsule in place inside the field, the words land
  await p.ev(`(() => { const t = document.querySelector('#frame textarea'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); return true; })()`);
  await p.tap('#frame .chat-voice-btn');
  const rec = await p.until(`!!document.querySelector('#frame .chat-input-field .chat-voice-btn.recording') && window.__gum > 0`, 5000);
  const cap = await p.ev(rect('#frame .chat-voice-btn.recording')), field3 = await p.ev(rect('#frame .chat-input-field textarea'));
  ok(`${w}: the mic records — the capsule replaces it in place, inside the field`, gateOf(rec) && verdictOf(inside(cap, field3)), { rec, cap, field3 });
  if (w === 390) await p.shot(`${TAG}-390-rec.png`);
  await p.tap('#frame .chat-voice-btn.recording');
  ok(`${w}: the dictated words land in the field`, verdictOf(await p.until(`document.querySelector('#frame textarea').value.includes('DICTATED ON THE PHONE')`, 6000)), await p.ev(`document.querySelector('#frame textarea').value`));
  // nothing to open first (lane mask-value-shape): the agent-browser chip and the thinking level (inside the model door) are
  // on the bar; the output style is a row of «⚙ 对话设置» whose press opens the style's own menu at the door
  const doors = await p.ev(`(() => { const b = document.querySelector('#frame .chat-status-bar'); const br = b.querySelector('.chat-status-browser'); const ef = b.querySelector('.chat-status-model .chat-status-effort'); return { browserW: br ? br.offsetWidth : 0, effortW: ef ? ef.offsetWidth : 0, settings: !!b.querySelector('.chat-status-settings') }; })()`);
  ok(`${w}: nothing to open first — the agent-browser chip and the thinking level (inside the model door) are on the bar, «⚙ 对话设置» last`, doors.browserW > 0 && doors.effortW > 0 && verdictOf(doors.settings), doors);
  await p.tap('#frame .chat-status-settings');
  const rows = await p.ev(`[...document.querySelectorAll('.chat-status-dropdown .chat-status-settings-row')].map((e) => ({ row: e.dataset.row, text: e.textContent }))`).catch(() => []);
  if (w === 390) await p.shot(`${TAG}-390-settings.png`);
  ok(`${w}: «⚙ 对话设置» lists its rows, each with its present value — the output style among them`, verdictOf(rows.some((r) => r.row === 'style' && /输出风格/.test(r.text))), rows);
  await p.tap('.chat-status-dropdown .chat-status-settings-row[data-row="style"]');
  const sty = await p.ev(`(() => { const d = document.querySelector('.chat-status-dropdown'); return { dd: !!d, settings: !!(d && d.querySelector('.chat-status-settings-row')), rows: d ? d.querySelectorAll('.chat-status-dropdown-item').length : 0 }; })()`);
  ok(`${w}: the style row opens the style's own menu, at the door`, gateOf(sty.dd) && !sty.settings && sty.rows >= 2, sty);
  await p.ev(`(() => { document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove()); return true; })()`);
  await p.tap('#frame .chat-status-model .chat-status-effort');
  const eff = await p.ev(`(() => { const d = document.querySelector('.chat-status-dropdown'); return { dd: !!d && /high|max|low|medium/i.test(d.textContent) }; })()`);
  ok(`${w}: the thinking level's press (inside the model door) opens its own menu`, verdictOf(eff.dd), eff);
  p.close();
  if (w === 412) {
    const l = await page(412, 860, { phone: true, theme: 'light' });
    await l.shot(`${TAG}-412-light.png`);
    l.close();
  }
}

await phoneLeg(390, 0.72);
await phoneLeg(412, 0.75);

console.log('④ 390 on a FINE pointer (a narrow desk window, no finger device) — the sheet has no 拍照 row');
{
  const f = await page(390, 860, { phone: false });
  await f.tap('#frame .chat-plus-btn');
  const rows = await f.ev(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent.trim())`).catch(() => []);
  const touch = await f.ev(`matchMedia('(hover: none) and (pointer: coarse)').matches`);
  ok('fine pointer: the + sheet reads 照片 / 文件 / 文件夹 — no row that cannot work', !touch && JSON.stringify(rows) === JSON.stringify(['照片', '文件', '文件夹']), { touch, rows });
  f.close();
}

console.log('② desk 1100 — the composer + bar untouched (DOM signature pinned; PNG = the phone block stripped; RED control = un-gated)');
{
  const SIG_JS = `(() => { const sig = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\\s+/).join('.') : '') + (e.children.length ? '(' + [...e.children].map(sig).join(',') + ')' : ''); return sig(document.querySelector('#frame .chat-input-area')) + '|' + sig(document.querySelector('#frame .chat-status-bar')); })()`;
  const d = await page(1100, 760, { phone: false });
  const sig = await d.ev(SIG_JS);
  const deskCam = await d.ev(`document.querySelectorAll('#frame input[capture]').length`); // lane phone-take-photo
  const real = await d.shot('desk-1100.png', 260);
  // piece 7's resumed line with NO delivery resume: in the composer, hidden, no box (display none, height 0) — then the CONTROL
  // proves the measure sees a shown line (unhidden with words ⇒ a height), and puts it back hidden (after the picture above)
  const rlDesk = await d.ev(`${RESUMED_LINE}`);
  const rlShown = await d.ev(`(() => { const rl = document.querySelector('#frame .chat-resumed-line'); if (!rl) return null; rl.textContent = 'Resumed just now to deliver a message'; rl.hidden = false; const h = rl.getBoundingClientRect().height; rl.hidden = true; rl.textContent = ''; return Math.round(h * 10) / 10; })()`);
  d.close();
  const s = await page(1100, 760, { phone: false, css: 'stripped' }); const stripped = await s.shot(null, 260); s.close();
  const k = await page(1100, 760, { phone: false, css: 'leak' }); const leak = await k.shot(null, 260); const leakSig = await k.ev(SIG_JS); k.close();
  console.log(`    desk sig sha1 ${crypto.createHash('sha1').update(sig).digest('hex').slice(0, 12)} · png ${real.slice(0, 12)}`);
  // re-pinned .334: lane agent-window-no-pop put div.chat-agent-cards first in the input area; re-pinned by lane
  // agy-status-bar-facts: the (claude) bar ends in ONE span.chat-status-unreported.chat-status-dim — the facts its row lacks;
  // re-pinned .362 by lane claude-steer-inject (09097d333468 → 43b4907f5e0b, measured: the signature differs from the base's by
  // exactly button.chat-hold-btn.hidden(svg(circle,path)) right after button.chat-steer-btn.hidden(svg(path))) — the composer's
  // HOLD button, the chain's own Alt+Enter door («hold it to the turn's end»), hidden on the desk until a Claude turn runs
  // re-pinned by lane ui-language (43b4907f5e0b → 7eb3a7d04bc1, measured on the box at 8fde20d8b): the fixture's bar runs in
  // bypassPermissions, and the perm chip now carries .danger there (the walk's chat-status-bar-2: a mode that asks nothing is
  // drawn in the warning colour) — span.chat-status-perm.chat-status-clickable.danger
  // re-pinned .412 for lane bl-chat-c's B-02a3 (8a4b93e94, the coordinator's ruling (1): THE GROUP PRESS) by lane
  // bl-tests-chrome (7eb3a7d04bc1 → 98f87f3662f7, by arithmetic: the .362 signature kept whole in the logs + .danger hashes
  // to 7eb3a7d04bc1, and + exactly button.chat-stash-go.chat-stash-groups-go(span.chat-stash-go-label,span.chat-stash-cost)
  // right after span.chat-stash-nobutton hashes to 98f87f3662f7, the hash the block's first checkpoint 8cef0006a printed) —
  // the stash strip's hidden group press, drawn only mid-turn where Enter steers
  // re-pinned .413 for the manager stack's piece 7 (16c64ec4d «deliveries resume their addressee»: div.chat-resumed-line, the
  // line that says a delivery resumed the conversation, built in every composer and hidden until one did) by lane
  // bl-tests-chrome (98f87f3662f7 → a91b527c602d, the hash the second hosted run 44661171878 measured at 3a207bf23; by
  // arithmetic: the .412 signature + exactly div.chat-resumed-line right after div.chat-agent-cards hashes to a91b527c602d).
  // That the hidden line takes no room is a law the pin cannot give: the leg below the pin
  // re-pinned for the chat status strip's step two (lane mask-value-shape, the chain onto 944de13f9 for 2.369.414): the bar
  // is the strip's table — door classes (chat-status-door-word / -door-short / -door-sep), the class hairlines
  // (span.chat-status-classline) at one row, the words' spans (span.chat-status-words), no ⋯ (a91b527c602d → e3f1f68357cd, the
  // hash the chain's own heavy read measured at 0e9d5765e on the first test machine, its whole signature printed in that log)
  // re-pinned for the put-back's ONE node (lane bl-windows, 主开发 r12401; record 3880's follow, 57c85dcbe «The put-back's sentence
  // stays true and is one node»): div.chat-queue-strip.chat-queue-kept.hidden(div.chat-queue-head(svg(path),span)), built in EVERY
  // composer right after the queue strip and hidden unless a Stop's put-back is kept (e3f1f68357cd → 2e686a054277, the hash the kit's
  // heavy read measured at the train tip 155c7c78c on the first test machine, run 155c7c78c-20261215062247-box, both tries, its whole
  // signature printed in that log; the day's hosted run at the same tip was red on this leg alone, twice)
  // re-pinned for the hints that can be put away (row B-5e94, lane bl-jobs; 2e686a054277 → f12fa1911aca, by arithmetic: the whole signature that the heavy read 7deb243f6-20261228121712h-box printed, without exactly
  // button.chat-stash-go.chat-stash-away and button.hint-x.chat-stash-x(svg(path)) before the strip's list, both hidden, and button.hint-x.chat-todo-x(svg(path)) behind the open step, hashes to 2e686a054277)
  // re-pinned for the words of the row (2026-12-31, row B-5418; f12fa1911aca → 54a34a556009, by arithmetic: the whole signature without the span in the hold button and the span.chat-status-says in the level, and with the lock's svg(rect,path) in the mode, hashes to f12fa1911aca)
  // re-pinned for the word in the clock's place (2026-12-31, row B-5418; 54a34a556009 → 335174bc3881, by arithmetic: the whole signature with (svg(circle,path),span) laid back into button.chat-hold-btn.hidden hashes to 54a34a556009)
  const DESK_SIG = process.env.PHONE_COMPOSER_DESK_SIG || '335174bc3881';
  ok('desk: the composer + bar DOM signature is the pinned desk one (no + door, no in-field mic, no ⋯)', crypto.createHash('sha1').update(sig).digest('hex').slice(0, 12) === DESK_SIG && !/chat-plus-btn|chat-input-field|chat-status-more/.test(sig), sig);   // stale-pins: kept — a «gone» check: no ⋯ in the desk signature
  // ALSO (lane bl-tests-chrome, .412): a missed pin prints the WHOLE signature, in pieces a log keeps whole (ok() cuts a detail at
  // 700 chars and the signature is ~1650), so the next re-pin is placed by a diff against the last one, not by arithmetic
  if (crypto.createHash('sha1').update(sig).digest('hex').slice(0, 12) !== DESK_SIG) for (let i = 0, n = Math.ceil(sig.length / 180); i < n; i++) console.log(`    desk sig whole [${i + 1}/${n}]: ${sig.slice(i * 180, (i + 1) * 180)}`);
  ok('desk: the PNG equals the render with the phone block stripped', real === stripped, { real, stripped });
  ok('desk: no camera input on the desk (lane phone-take-photo)', deskCam === 0, deskCam);
  ok('desk: with no delivery resume the resumed line (piece 7) is in the composer, hidden, and takes no room (display none, height 0)', !!rlDesk && rlDesk.hidden === true && rlDesk.display === 'none' && rlDesk.h === 0, rlDesk);
  ok(`desk CONTROL: the same measure sees a SHOWN resumed line (${rlShown} px high) — the zero above is the line's own, not a blind probe`, typeof rlShown === 'number' && rlShown > 0, rlShown);
  ok('RED control: the phone block un-gated changes the desk PNG', leak !== real && leakSig === sig, { leak, real });
}

console.log('\n⑥ the box keeps its width (主开发 r8870): a note in the composer\'s row takes a line of its own; the box keeps a width to type in');
{
  // A COLLEAGUE's REPORT (2026-12-05): a chat window ~530 px wide, «Resumed 1:15 AM PT to deliver: <a job>» beside the message box,
  // the box squeezed to a column one letter wide. The row (.chat-input-area) wraps; the note (.chat-resumed-line) had no width of its
  // own, so a sentence a little narrower than the row sat beside the box (basis 0) and left it the pixels over. MEASURED, never by eye:
  // the field's inner width against its placeholder's one-line width (the canvas, the field's own font), and the note's box against
  // the box's — on a line of its own when one ends where the other begins.
  // ONE LAW FOR THE ROW (主开发 r8952): on the train a second cure gave the resumed line a basis of its own (B-882d's follow), so the red
  // below, stripping the row's law, still kept the box — the line's own rule is folded into the law, and no note's own rule may give it a
  // basis again (else the red strips one of two and cannot form)
  const ownRule = (chatCss.match(/^\.chat-resumed-line \{[^}]*\}/m) || [''])[0];
  ok('setup: ONE law for the row — the resumed line\'s own rule gives it no flex basis or width of its own (the row\'s law does)', !!ownRule && !/\bflex\b|\bwidth\s*:/.test(ownRule), ownRule);
  ok('setup: chat.css holds THE BOX KEEPS ITS WIDTH block exactly once (the red below strips it: the row\'s law, nothing else keeps the box)', chatCss.split('/* ── THE BOX KEEPS ITS WIDTH').length === 2 && BOX_BLOCK.test(chatCss) && cssVariant.release !== chatCss);
  const MEASURE = `(() => {
    const row = document.querySelector('#frame .chat-input-area'), wrap = row && row.querySelector(':scope > .chat-input-wrap'), ta = row && row.querySelector('textarea'), rl = row && row.querySelector(':scope > .chat-resumed-line');
    if (!row || !wrap || !ta || !rl) return null;
    const R = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), w: Math.round(b.width), h: Math.round(b.height) }; };
    const cs = getComputedStyle(ta), cv = document.createElement('canvas').getContext('2d'); cv.font = cs.font;
    const inner = ta.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    return { row: R(row), wrap: R(wrap), field: R(ta), note: R(rl), shown: !rl.hidden, inner: Math.round(inner), ph: Math.ceil(cv.measureText(ta.placeholder).width), placeholder: ta.placeholder, text: rl.textContent };
  })()`;
  const ownLine = (a, b) => !!a && !!b && (a.b <= b.t + 0.5 || a.t >= b.b - 0.5);   // two boxes on different lines of the row
  // THE REPORTED SCENE has nothing between the note and the box: the fixture's 13 todos (①'s) draw a full-width line there, which kept
  // the release's note off the box's line (this leg's first box run: its red did not form) — so ⑥ clears them and judges that nothing
  // shown stands between the two
  const BARE = `(() => { window.__ci.updateTodos([]); const row = document.querySelector('#frame .chat-input-area'); const kids = [...row.children]; const a = kids.findIndex((e) => e.classList.contains('chat-resumed-line')), b = kids.findIndex((e) => e.classList.contains('chat-input-wrap')); return kids.slice(a + 1, b).filter((e) => getComputedStyle(e).display !== 'none' && getComputedStyle(e).position !== 'absolute').map((e) => String(e.className)); })()`;
  const keeps = (m) => !!m && m.inner >= m.ph;                                         // the placeholder on one line
  const AT = Date.UTC(2026, 11, 5, 9, 15);
  const LONG = 'nightly reconciliation of every regional office\'s invoices for the quarterly finance review';
  const FORMS = [
    ['plain', { at: AT, params: { what: LONG } }],
    ['you allowed it', { at: AT, params: { what: LONG }, by: { kind: 'person' } }],
    ['allowed by a key', { at: AT, params: { what: LONG, by: 'nightly-finance-reconciliation' }, by: { kind: 'key' } }],
    ['the hand-over refused', { at: AT, params: { what: LONG }, refused: { code: 'timer_marked' } }],
    ['the inbox not opened', { at: AT, params: { what: LONG, seconds: 60 }, refused: { code: 'inbox_not_open' } }],
    ['no message mid-session', { at: AT, params: { what: LONG }, refused: { code: 'no_mid_session' } }],
    ['the inbox gone', { at: AT, params: { what: LONG }, refused: { code: 'inbox_gone' } }],
  ];
  // THE SQUEEZE's SCENE: the plain form with a name grown until the note's one-line width leaves the box ~24 px beside the send
  // column (the reported shape) — the same name on the release and on the cure
  const BAND = `(() => {
    const row = document.querySelector('#frame .chat-input-area'), rl = row.querySelector(':scope > .chat-resumed-line'), send = row.querySelector(':scope > .chat-send-col');
    const cs = getComputedStyle(row), inner = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), gap = parseFloat(cs.columnGap) || 0;
    const target = inner - 2 * gap - send.getBoundingClientRect().width - 24;
    const oneLine = () => { const c = rl.cloneNode(true); c.hidden = false; c.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;white-space:nowrap;'; document.body.append(c); const w = c.getBoundingClientRect().width; c.remove(); return w; };
    let name = 'Q', w = 0;
    for (let i = 0; i < 600; i++) { window.__ci.setResumedBy({ at: ${AT}, params: { what: name } }); w = oneLine(); if (w >= target - 4) break; name += 'q'; }
    return { name, w: Math.round(w), target: Math.round(target) };
  })()`;
  // EVERY OTHER NOTE of the row: each child that is not a control (the box, the steer and hold buttons, the send column) and stands in
  // the row's flow, shown with ONE short word (the case a note sized by its words is narrowest) — never on the box's line
  const NOTES = `(() => {
    const row = document.querySelector('#frame .chat-input-area'), wrap = row.querySelector(':scope > .chat-input-wrap');
    const R = (e) => { const b = e.getBoundingClientRect(); return { t: b.top, b: b.bottom }; };
    const out = [];
    for (const el of [...row.children]) {
      if (el.matches('.chat-input-wrap, .chat-steer-btn, .chat-hold-btn, .chat-send-col')) continue;
      const pos = getComputedStyle(el).position; if (pos === 'absolute' || pos === 'fixed') continue;   // a toast stands over the row, not in it
      el.hidden = false; el.classList.remove('hidden'); el.textContent = 'x'; el.style.display = '';
      if (getComputedStyle(el).display === 'none') { out.push({ cls: el.className, shown: false }); continue; }
      const a = R(el), b = R(wrap);
      out.push({ cls: String(el.className).split(' ')[0], own: a.b <= b.t + 0.5 || a.t >= b.b - 0.5 });
      el.hidden = true;
    }
    return out;
  })()`;
  for (const [w, h, phone] of [[390, 844, true], [520, 760, false]]) {
    for (const lang of ['en', 'zh', 'ja']) {
      const d = await page(w, h, { phone, lang });
      const between = await d.ev(BARE);
      ok(`${w}${phone ? ' (phone)' : ''} ${lang} setup: the reported scene — nothing shown between the resumed line and the box (the todos cleared)`, Array.isArray(between) && between.length === 0, between);
      const bad = [];
      for (const [form, line] of FORMS) {
        await d.ev(`window.__ci.setResumedBy(${JSON.stringify(line)})`);
        await d.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
        const m = await d.ev(MEASURE);
        if (!(m && m.shown && ownLine(m.note, m.wrap) && keeps(m))) bad.push({ form, m });
      }
      ok(`${w}${phone ? ' (phone)' : ''} ${lang}: every form of the resumed line, with a long name, stands on a line of its own and the box keeps its placeholder on one line (${FORMS.length} forms)`, bad.length === 0, bad.slice(0, 2));
      if (lang === 'ja') { d.close(); continue; }
      const band = await d.ev(BAND);
      await d.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      const cure = await d.ev(MEASURE);
      ok(`${w}${phone ? ' (phone)' : ''} ${lang}: THE SQUEEZE's SCENE (a note ${band.w} px of a ${cure ? cure.row.w : '?'} px row) — the note on a line of its own, the box ${cure ? cure.field.w : '?'} px, its placeholder on one line (${cure ? cure.inner : '?'} ≥ ${cure ? cure.ph : '?'} px)`, !!cure && ownLine(cure.note, cure.wrap) && keeps(cure), { band, cure });
      await d.shot(`box-width-${lang}-${w}-after.png`, 300);
      if (lang === 'en' && w === 520) {
        const notes = await d.ev(NOTES);
        const shared = notes.filter((n) => n.shown !== false && !n.own);
        ok(`${w} ${lang}: EVERY OTHER NOTE of the row (${notes.filter((n) => n.shown !== false).map((n) => n.cls).join(', ')}) shown with one word stands on a line of its own — none shares the box's line`, notes.filter((n) => n.shown !== false).length >= 8 && shared.length === 0, notes);
      }
      d.close();
      // RED: the release (the block stripped) — the same name, the same width: the note sits beside the box and squeezes it
      const r = await page(w, h, { phone, lang, css: 'release' });
      const rBetween = await r.ev(BARE);
      const rb = await r.ev(BAND);
      await r.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
      const rel = await r.ev(MEASURE);
      await r.shot(`box-width-${lang}-${w}-before.png`, 300);
      r.close();
      ok(`${w}${phone ? ' (phone)' : ''} ${lang} RED: the row's law stripped (what the release had) squeezes the box — the note (${rb.w} px) on the box's line, the field ${rel ? rel.field.w : '?'} px, its placeholder cut (${rel ? rel.inner : '?'} < ${rel ? rel.ph : '?'} px)`, Array.isArray(rBetween) && rBetween.length === 0 && !!rel && !ownLine(rel.note, rel.wrap) && !keeps(rel), { rBetween, rb, rel });
    }
  }
}

console.log('\n⑦ row B-437e\'s follow (主开发 r11168): a refused send with its words back — the picture');
{
  // A PLANT, said: the real ChatInput, the real CSS and the real toast (src/lib/utils.js showToast); the hub's refusal stubbed — the
  // page's give-back road called as chat-view's _giveRefusedBack calls it (ChatInput.refusedSend with THAT send's msgId); the toast's
  // words READ from src/lib/chat-view.js's own text (the send_failed reason, then the prefixed put-back), never typed here
  const CV = fs.readFileSync(path.join(REPO, 'src/lib/chat-view.js'), 'utf8');
  const reasonT = (CV.match(/case 'send_failed': return t\('([^']+)', \{ cause \}\);/) || [])[1];
  const putT = (CV.match(/msg\.code === 'send-refused'[^\n]*?put === 'prefixed' \? t\('([^']+)'\)/) || [])[1];
  ok('⑦ setup: the toast\'s words found in src/lib/chat-view.js (the send_failed reason and the prefixed put-back)', !!reasonT && !!putT, { reasonT, putT });
  const words = `${String(reasonT || '').replace('{cause}', 'writing to the session failed: EPIPE')} ${putT || ''}`;
  const SENT = 'Please summarize the release notes', SINCE = 'and the open issues';
  const r = await page(520, 640, { phone: false, lang: 'en' });
  const got = await r.ev(`(() => {
    const ci = window.__ci, ta = ci._textarea;
    ta.value = ${JSON.stringify(SENT)}; ta.dispatchEvent(new Event('input', { bubbles: true }));
    ci._send();
    const id = [...(ci._sentAwaiting ? ci._sentAwaiting.keys() : [])].pop() || null;
    const cleared = ta.value === '';
    ta.value = ${JSON.stringify(SINCE)}; ta.dispatchEvent(new Event('input', { bubbles: true }));
    const put = ci.refusedSend(id);
    window.__toast(${JSON.stringify(words)}, { type: 'error' });
    return { id: !!id, cleared, put, box: ta.value, sent: window.__sent.slice(-1)[0] || null };
  })()`);
  await r.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
  // 主开发 r11186: the toast AT REST — ITS OWN fade-in ended (toast-in, 0.18 s), never mid-fade. Never the page's every animation: the
  // status bar's «thinking…» spinner runs for ever, and waiting on it hung the suite (its watchdog, the kit's read at fa43ad45a)
  await r.ev('Promise.all([...document.querySelectorAll("#global-toasts .global-toast")].flatMap((e) => e.getAnimations()).map((a) => a.finished)).then(() => true)');
  const toastOpacity = await r.ev('(() => { const e = document.querySelector("#global-toasts .global-toast"); return e ? getComputedStyle(e).opacity : null; })()');
  const toast = await r.ev(`(() => { const all = [...document.querySelectorAll('.toast, [class*="toast"]')].filter((e) => e.getBoundingClientRect().width > 0); return all.map((e) => e.textContent).join(' | '); })()`);
  await r.shot('refused-send-words-back-en-520.png', 640);
  r.close();
  ok(`⑦ 520 en: a send the hub refused by name (send_failed) gives its words back IN FRONT of the words typed since, a blank line between — the box «${String(got.box).replace(/\n/g, '⏎')}»; the toast «${toast.slice(0, 200)}», at rest (opacity ${toastOpacity}); PNG refused-send-words-back-en-520.png`,
    got.id && got.cleared && got.put === 'prefixed' && got.box === SENT + '\n\n' + SINCE && got.sent === SENT && toast.includes(putT || '\u0000') && toast.includes('EPIPE') && toastOpacity === '1', { ...got, toastOpacity });
}

console.log('⑧ what the row under the box says at the first look (2026-12-31): of what a value is, and which key sends');
{
  // the strip in a chat window of each width, in a desk page: with its small words, and with them taken away by hand: no more of the marks may be hidden than without them, and the strip is as high as it was
  const LOOK = `(() => { const b = document.querySelector('.chat-status-bar'), over = (q) => [...b.querySelectorAll(q)].map((e) => (e.clientWidth > 0 ? e.scrollWidth - e.clientWidth : 0)).filter((d) => d > 1), cut = () => over(':scope > [data-chip], :scope > [data-chip] > span').reduce((n, d) => n + d, 0), many = () => over(':scope > [data-chip] > span').length, h = () => b.getBoundingClientRect().height, more = () => [...b.querySelectorAll('.chat-status-says')].filter((e) => e.getClientRects().length).map((e) => e.textContent.trim()); const is = { more: more(), cut: cut(), h: h() }, had = b.className; b.classList.add('chat-status-terse'); const bare = { cut: cut(), many: many(), h: h() }; b.className = had; b.classList.remove('chat-status-terse'); const all = { cut: cut(), many: many() }; b.className = had; return { is, bare, all, perm: b.querySelector('[data-chip="perm"]').innerHTML }; })()`;
  const wideAs = async (p, w) => { await p.ev(`(() => { const f = document.getElementById('frame'); f.classList.add('window'); f.style.position = 'relative'; f.style.width = '${w}px'; return true; })()`); await sleep(160); await p.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))'); return p.ev(LOOK); };
  for (const lang of ['zh', 'en', 'ja']) {
    const p = await page(1440, 420, { phone: false, lang }); await p.ev(`(window.__sb.applyStatus({ contextWindow: 200000, lastUsage: { input_tokens: 64000 } }), true)`);
    const at = []; for (const w of [1440, 960, 700, 520, 420, 380, 340, 300, 420, 1440]) at.push([w, await wideAs(p, w)]);
    ok(`⑧ ${lang}: at no width is more of a mark hidden, or the strip higher, for the sake of the small words`, at.every(([, x]) => x.is.cut <= x.bare.cut && x.is.h === x.bare.h), at.map(([w, x]) => [w, x.is, x.bare]));
    const W = { zh: ['推理', '已用'], en: ['Effort', 'used'], ja: ['推論', '使用'] }[lang], full = JSON.stringify(W); ok(`⑧ ${lang}: with room they stand there («${W.join('», «')}»), in the narrowest they do not, and they are back as it widens again`, JSON.stringify(at[0][1].is.more) === full && at[7][1].is.more.length === 0 && JSON.stringify(at[9][1].is.more) === full, at.map(([w, x]) => [w, x.is.more]));
    if (lang === 'en') ok('⑧ RED (the words stay whatever the room): at some width more of the marks is hidden', at.some(([, x]) => x.all.cut > x.bare.cut), at.map(([w, x]) => [w, x.all.cut, x.bare.cut]));
    ok(`⑧ ${lang}: that everything is allowed is said as it stands, in words, with no lock beside them`, at[0][1].perm === `<span class="chat-status-words">${{ zh: zhSays('perm::All allowed'), en: 'All allowed', ja: 'すべて許可中' }[lang]}</span>`, at[0][1].perm); p.close();
  }
  // (审查 S1) the mark of a connection holds bare text, and a long title is cut either way: counted by number, neither says that the small words took its room
  for (const lang of ['zh', 'en']) {
    const p = await page(1440, 420, { phone: false, lang }); await p.ev(`(window.__sb.applyStatus({ contextWindow: 200000, lastUsage: { input_tokens: 64000 } }), window.__sb.setRemoteState({ state: 'unprotected' }), true)`);
    const at = []; for (const w of [1440, 960, 820, 760, 700, 640, 580, 520, 460, 420, 380, 340]) at.push([w, await wideAs(p, w)]); await p.ev(`(window.__sb.setRemoteState(null), true)`); p.close();
    ok(`⑧ ${lang}: with the mark of a connection in the strip too, at no width is more of a mark hidden for the sake of the small words`, at.every(([, x]) => x.is.cut <= x.bare.cut && x.is.h === x.bare.h) && at[0][1].is.more.length === 2, at.map(([w, x]) => [w, x.is, x.bare]));
    if (lang === 'en') ok('⑧ RED (the marks counted, as it was): at some width as many are cut with the words as without them, and more of them is hidden', at.some(([, x]) => x.all.many <= x.bare.many && x.all.cut > x.bare.cut), at.map(([w, x]) => [w, x.all, x.bare]));
  }
  const d = await page(1100, 760, { phone: false, lang: 'en' }), KEY = `(() => { const e = document.querySelector('.chat-shortcut-hint'); return [e.textContent, e.title]; })()`, keys = {}; keys.plain = await d.ev(KEY);
  await d.tap('.chat-expand-btn'); keys.tall = await d.ev(KEY); await d.tap('.chat-expand-btn'); keys.again = await d.ev(KEY);
  await d.ev(`(window.__ci._getEnterSends = () => false, window.__ci._updateSendModes(), true)`); keys.newline = await d.ev(KEY); await d.ev(`(window.__ci._getEnterSends = () => true, window.__ci._updateSendModes(), true)`);
  await d.ev(`(window.__ci.setQueue([], { queue: true, steer: true, queueOps: true, enterDoor: 'steer' }), window.__ci.showTyping(), true)`); keys.runs = await d.ev(KEY); await d.tap('.chat-expand-btn'); keys.runsTall = await d.ev(KEY); await d.ev(`(window.__ci._isTouch = () => true, window.__ci._updateSendModes(), true)`); keys.touch = await d.ev(KEY); d.close();
  ok('⑧ under the send button stands the key that sends, by its name: Enter; with Ctrl in the tall box and where the person set Enter to be a new line; while a turn runs the pointer reads what it does then; on a touch screen whose Enter is a new line nothing', JSON.stringify(keys) === JSON.stringify({ plain: ['Enter', 'Enter sends'], tall: ['Ctrl+Enter', 'Ctrl+Enter sends'], again: ['Enter', 'Enter sends'], newline: ['Ctrl+Enter', 'Ctrl+Enter sends'], runs: ['Enter', 'Enter sends now·Alt+Enter queues until the turn ends'], runsTall: ['Ctrl+Enter', 'Ctrl+Enter sends now·Alt+Enter queues until the turn ends'], touch: ['', ''] }), keys);
  // the button that keeps a message to the end of the turn: a word in the room the clock had (the lead's word: one press, in its place); the clock is laid back by hand, and the row has the same places
  for (const [lang, word, sentence] of [['zh', '排队', '等这一轮结束再发'], ['en', 'Queue', 'Send when this turn is over'], ['ja', '後で', 'このターンが終わったら送信']]) {
    const t = await page(390, 844, { phone: true, lang }); await t.ev(`(window.__ci.setQueue([], { queue: true, steer: true, queueOps: true, enterDoor: 'steer' }), window.__held = 0, window.__ci._onHoldChord = () => { window.__held++; }, true)`);
    const ROW = `(() => { const at = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map((n) => Math.round(n * 10) / 10); }; return [at('.chat-input-wrap'), at('.chat-hold-btn'), at('.chat-send-col')]; })()`, ink = (q) => `(() => { const e = document.querySelector('${q}'), r = document.createRange(); r.selectNodeContents(e); return { word: e.textContent, room: e.clientWidth, ink: r.getBoundingClientRect().width }; })()`;
    const row = await t.ev(ROW), face = await t.ev(ink('.chat-hold-btn')); await t.shot(`${TAG}-390-hold-${lang}.png`, 220);
    await t.tap('.chat-hold-btn'); const held = await t.ev('window.__held');
    await t.tap('#frame .chat-plus-btn'); const rows8 = await t.ev(`[...document.querySelectorAll('.context-menu .context-menu-item')].map((e) => e.textContent.trim())`); if (lang === 'zh') await t.shot(`${TAG}-390-sheet-hold.png`, 420); await t.ev(`(document.querySelector('.chat-plus-sheet .context-menu-item:last-child').click(), true)`); const twice = await t.ev('window.__held');
    const clock = await t.ev(`(document.querySelector('.chat-hold-btn').innerHTML = '<svg width="16" height="16" style="display:block"></svg>', ${ROW})`); t.close();
    ok(`⑧ 390 ${lang}: to send as the turn is over stands beside the send button in one word («${word}»), in the place and the size the clock had, and one press does it`, face.word === word && face.ink > 0 && face.ink <= face.room - 2 && JSON.stringify(row) === JSON.stringify(clock) && row[1][2] === 36 && held === 1, { face, row, clock, held });
    ok(`⑧ 390 ${lang}: the whole sentence is the last row behind the «+», and does the same`, rows8.length === 5 && rows8.at(-1) === sentence && twice === 2, { rows8, twice });
  }
}

console.log(`\n${pass} passed, ${fail} failed`);
end(fail ? 1 : 0);
