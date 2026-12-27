#!/usr/bin/env node
// THE SCREEN VIEW IN A REAL PAGE (src/lib/interactive-screen.js, public/chat.css .ixs; row B-1c52: the third mode, Chat (interactive)). One
// headless Chrome, a phone of 390 px and a desk of 1280 px; the page's own socket class; behind it the hub's door, its half and the real
// wrapper, with the stand-in for Claude Code. No program of a vendor is started.
//   ① the same letters as the program's screen; a long row wraps, nothing is wider than the page; the keys stand in the page, big enough
//   ② a message typed, a question answered with the key row; an input method: its word is seen while it is made and goes in, before a key of
//     the row too; the Enter that ends it answers nothing, and that is said
//   ③ a reply full of markup is letters; a mark in it is copied, not the program's Ctrl+C
//   ④ two hundred empty rows are folded; who reads above keeps the row under their eyes; a pasted text goes in as pasted, and the Paste key
//     without a clipboard has a box for it
//   ⑤ no connection: what was not pressed is said, letter for letter, and never pressed later; a new hub: the same screen; a key pressed
//     while VibeSpace types itself is said
//   ⑥ the words in Chinese; the end
//   ⑦ the view alone, over a made socket: a late, an older and a missing answer; an input method's word that is refused, or left; a letter
//     replaced afterwards; a lost text; a sign that turns the line; a cursor far above the end; a slow scroll; the end, hidden and shown, taken
//     away; a Mac's keys
//   ⑧ RED: the rows as markup; a view that keeps keys for later; the css without the wrap
// Pictures: VIBESPACE_SCREEN_PNG=<folder> keeps them.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { CHROME_QUIET, ONBOARDED_SOURCE, anchored, endScratchAtExit, freePort, scratchDir, stillPresser } from './scratch.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { openBench } from './lib/interactive-bench.mjs';
import { wrapped } from './lib/interactive-wrapped.mjs';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome binary on this machine'); process.exit(0); }
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), WS = require('ws'), esbuild = require('esbuild'), DOOR = require('../src/server/interactive-door.js');
const { ok, report } = checker({ whole: true }), ROOT = scratchDir('interactive-screen'); endScratchAtExit(ROOT);
const SID = 'made' /* as lib/interactive-wrapped.mjs names its conversation */, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8'), PNG = process.env.VIBESPACE_SCREEN_PNG || '';

// ── the page: the real view on the real socket class ──
const VIEW = src('src/lib/interactive-screen.js'), CSS = `${src('public/style.css')}\n${src('public/chat.css')}`, WRAP = '.ixs-row { white-space: break-spaces; overflow-wrap: anywhere;';
const entry = `import { InteractiveScreen } from './interactive-screen.js'; import { WsManager } from './ws.js'; import { installLongPressContextMenu } from './utils.js'; installLongPressContextMenu();
const ws = new WsManager(), v = new InteractiveScreen({ ws, sessionId: ${J(SID)} }); document.getElementById('at').append(v.element); v.show(true);
let clock = 1000; v._guard._now = () => clock; window.__tick = (ms) => { clock += ms; }; window.__v = v; window.__ws = ws;
const S = (q) => document.querySelector(q), box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
window.__look = () => { const view = S('.ixs-view'), rows = [...document.querySelectorAll('.ixs-row')], line = parseFloat(getComputedStyle(view).lineHeight) || 1;
  return { rows: rows.map((r) => r.textContent.replace(/ +$/, '')), folded: rows.filter((r) => r.classList.contains('is-folded')).length, lines: rows.map((r) => Math.round(r.getBoundingClientRect().height / line)), wide: view.scrollWidth - view.clientWidth, over: rows.filter((r) => r.scrollWidth > r.clientWidth + 1).length,
    view: box(view), cursor: S('.ixs-cursor') ? box(S('.ixs-cursor')) : null, on: S('.ixs-cursor') ? S('.ixs-cursor').textContent : null, keys: [...document.querySelectorAll('.ixs-key')].map((k) => ({ label: k.textContent, title: k.getAttribute('aria-label'), ...box(k) })), note: S('.ixs-note').textContent, word: S('.ixs-word').hidden ? null : { ...box(S('.ixs-word')), text: S('.ixs-word').textContent }, pad: !!S('.ixs-pad'), top: (() => { const v = view.getBoundingClientRect().top, r = rows.find((x) => x.offsetHeight && x.getBoundingClientRect().bottom > v + 1); return r ? [r.textContent, Math.round(r.getBoundingClientRect().top - v)] : null; })(),
    page: { w: innerWidth, h: innerHeight, wide: document.documentElement.scrollWidth }, marks: document.querySelectorAll('.ixs-rows img, .ixs-rows b, .ixs-rows script').length, drawn: !!window.__drawn, below: view.scrollHeight - view.scrollTop - view.clientHeight, focus: document.activeElement === S('.ixs-box'), name: view.getAttribute('aria-label'), ended: S('.ixs').classList.contains('is-ended') }; };
window.__alone = (mac = false) => {
  const sent = [], ears = [], states = [], ws = { connected: true, ws: { readyState: 1 }, send: (o) => sent.push(o), onGlobal: (f) => { ears.push(f); return () => {}; }, onStateChange: (f) => states.push(f), offStateChange: (f) => states.splice(states.indexOf(f), 1) }, x = new InteractiveScreen({ ws, sessionId: 's' }), at = document.createElement('div'); let rev = 0;
  x._mac = mac; at.style.cssText = 'position:fixed;inset:0;z-index:9;background:#000'; at.append(x.element); document.body.append(at); x.show(true); const hear = (o) => ears.forEach((f) => f({ sessionId: 's', view: x._name, ...o })), input = () => x._box.dispatchEvent(new InputEvent('input', { bubbles: true }));
  return { x, sent, states, ws, box: x._box, input, hear, word: (type, data) => x._box.dispatchEvent(new CompositionEvent('composition' + type, { bubbles: true, data })), key: (o) => x._box.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...o })), type: (s) => { x._box.value += s; input(); }, keys: () => sent.filter((o) => o.type === 'interactive-keys'), note: () => x._note.textContent, rows: () => [...x._rows.children].map((r) => r.textContent), button: (l) => [...x._keys.children].find((k) => k.textContent === l),
    screen: (rows, cursor) => hear({ type: 'interactive-screen', frame: { type: 'snapshot', rev: ++rev, rows, cursor } }), change: (o) => { hear({ type: 'interactive-screen', frame: { type: 'rows', from: rev, rev: rev + 1, ...o } }); rev++; }, answer: (reqId, code) => hear({ type: 'interactive-keys-result', reqId, ok: !code, code }), end() { x.dispose(); at.remove(); } }; };
window.ready = true;`;
/** what the view does by itself: over a socket of its own, whose hub is this script */
const ALONE = `(async () => {
  const R = {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), painted = async () => { for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); }, never = window.__alone(), G = window.__alone(), A = window.__alone();
  A.screen(['one', '$ '], { x: 2, y: 1 }); await painted(); A.type('a'); A.type('b'); A.answer(2, 'old-screen'); const said = A.note(); A.type('c'); R.within = [A.keys().length, A.note()]; A.answer(1); R.older = A.note() === R.within[1] && said !== R.within[1];
  await sleep(1050); A.type('d'); R.after = A.keys().pop(); A.answer(3); R.clean = A.note();
  G.screen(['one', '$ '], { x: 2, y: 1 }); G.key({ key: 'Home' });
  A.type('e'); await sleep(3100); G.key({ key: 'End' }); R.dark = A.note(); A.type('f'); R.waits = [A.keys().length, A.note()]; A.answer(4); R.known = A.note(); R.asked = [never.sent.filter((o) => o.type === 'interactive-watch').length, never.note()]; never.end();
  await sleep(1050); G.key({ key: 'End' }); R.given = [G.keys().length]; await sleep(1050); for (const o of G.x._out.values()) o.at -= 29000; G.key({ key: 'ArrowUp' }); R.given.push(G.keys().length, G.keys().pop().bytes); G.end(); A.box.value = ''; A.x._had = ''; A.type('e'); A.box.value = '\u00e9'; A.input(); for (const k of [5, 6, 7]) A.answer(k); A.word('start', ''); A.box.value += '\u53c8'; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: () => Promise.resolve('x') } }); A.button('Paste').click(); await sleep(50); R.letters = A.keys().slice(-5).map((o) => o.bytes);
  const all = () => A.keys().map((o) => o.bytes), yes = () => { for (const k of [...A.x._out.keys()]) A.answer(k); }, enter = { key: 'Enter' }; yes(); A.type('run '); A.word('start', ''); A.word('update', 'ni'); R.strip = [A.x._word.textContent, A.x._word.hidden]; A.box.value += '\u4f60'; A.word('end', '\u4f60'); A.key(enter); R.hint = [A.note()]; yes(); R.hint.push(A.note(), all().slice(-2).join('|'), A.x._word.hidden);
  A.word('start', ''); A.box.value += '\u597d'; A.word('end', '\u597d'); A.answer(A.keys().length, 'playing'); A.key(enter); R.lost = A.note(); await sleep(1050);
  A.word('start', ''); A.box.value += 'b'; A.box.dispatchEvent(new FocusEvent('blur')); R.left = [all().pop(), A.x._word.hidden]; yes();
  A.type('teh'); A.x._paste('X Y'); R.pasted = [all().slice(-2).join('|'), A.box.value]; yes(); A.type('a long sentence, lost'); A.answer(A.keys().length, 'playing'); R.pause = [A.keys().length]; for (let i = 0; i < 3; i++) { A.type('x'); await sleep(400); } R.pause.push(A.keys().length, A.note()); await sleep(1050); A.type('a'); yes(); R.kept = [A.note()]; A.key(enter); yes(); R.kept.push(A.note());
  A.screen(['rm \u202egnp.exe', '$ '], { x: 2, y: 1 }); await painted(); R.turned = A.rows()[0];
  const many = Array.from({ length: 200 }, (_, i) => 'row ' + i), v = A.x._view; A.screen(many, { x: 0, y: 100 }); A.x._follow = true; await painted(); const m = A.x._rows.querySelector('.ixs-cursor').getBoundingClientRect(), b = v.getBoundingClientRect(); R.seen = m.top >= b.top && m.bottom <= b.bottom;
  v.scrollTop = v.scrollHeight; await painted(); const end = v.scrollTop; A.change({ up: 0, len: 200, set: [[0, 'changed']], cursor: { x: 0, y: 100 } }); await painted(); R.stays = [Math.round(v.scrollTop - end), end > 1000, A.rows()[0]];
  const last = { x: 0, y: 199 }, off = () => Math.round(v.scrollHeight - v.clientHeight - v.scrollTop); A.change({ up: 0, len: 200, set: [], cursor: last }); A.x._follow = true; A.x._place(); await painted(); A.word('start', ''); A.word('update', 'ni'); await painted(); const under = off(); A.word('end', ''); await painted(); A.change({ up: 0, len: 200, set: [[1, 'on']], cursor: last }); await painted(); R.follows = [under, A.x._follow, off()];
  for (let i = 0; i < 4; i++) { v.scrollTop -= 3; await painted(); A.change({ up: 0, len: 200, set: [[2, 'n' + i]], cursor: last }); await painted(); } R.slow = off();
  const watches = () => A.sent.filter((o) => o.type === 'interactive-watch').map((o) => o.on).join(); A.x.show(false); A.x.show(true); const k0 = A.keys().length; A.key(enter); R.shown = [watches(), A.keys().length - k0, A.note()]; A.screen(['one', '$ '], { x: 2, y: 1 }); await sleep(1050); A.key(enter); yes(); R.shown.push(A.keys().length - k0, A.note());
  const press = (V, o) => V.key(o), C = { key: 'c', code: 'KeyC', ctrlKey: true }; let n = A.keys().length; getSelection().selectAllChildren(A.x._rows.firstChild); press(A, C); R.copy = A.keys().length - n; getSelection().removeAllRanges(); A.word('start', ''); A.type('q'); const before = A.sent.length; A.end(); await sleep(50); R.gone = [A.x._timers.size, A.states.length, A.x.element.isConnected, A.sent.slice(before).map((o) => o.type + o.on).join()];
  const E = window.__alone(); E.screen(['one', '$ '], { x: 2, y: 1 }); E.hear({ type: 'interactive-screen', frame: { type: 'ended' } }); const n0 = E.sent.length; E.ws.connected = false; for (const f of E.states) f(false); E.ws.connected = true; for (const f of E.states) f(true); await sleep(100); R.ended = [E.note(), E.sent.length - n0]; E.end();
  const M = window.__alone(true); M.screen(['one', 'two', '$ '], { x: 2, y: 2 }); await painted(); getSelection().selectAllChildren(M.x._rows.firstChild); press(M, C); R.mac = M.keys().map((o) => o.bytes); M.answer(1); M.type('kept'); n = M.keys().length; press(M, { key: 'a', code: 'KeyA', metaKey: true }); R.all = [getSelection().toString().split('\\n').map((r) => r.trim()).filter(Boolean).join('|'), M.keys().length - n, document.activeElement === M.x._view]; M.x._view.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: 'z', code: 'KeyZ' })); R.all.push(document.activeElement === M.box); M.end();
  return R; })()`;
async function bundle(name, view = VIEW) {
  const plugins = [{ name: 'as', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'as' })); b.onLoad({ filter: /^bv$/, namespace: 'as' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); b.onLoad({ filter: /lib\/interactive-screen\.js$/ }, () => ({ contents: view, loader: 'js' })); } }];
  await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'screen-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(ROOT, `${name}.js`), loader: { '.css': 'empty' }, logLevel: 'silent', plugins });
}
await Promise.all([bundle('real'),
  bundle('markup', anchored(VIEW, 'else { r.el.textContent = hidden(text);', 'else { r.el.innerHTML = text;', 'the rows as markup')),
  bundle('later', anchored(anchored(VIEW, "    if (!this._open()) return this._miss('', bytes);\n", '', 'keys kept for later'), "    if (!this._fresh) { if (!this._stateNow) this._state(FETCHING()); return this._miss('', bytes); }\n", '', 'keys on no screen'))]);
fs.writeFileSync(path.join(ROOT, 'real.css'), CSS); fs.writeFileSync(path.join(ROOT, 'flat.css'), anchored(CSS, WRAP, '.ixs-row { white-space: pre;', 'the css without the wrap'));
const html = (js, css, lang) => `<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/${css}.css"><style>html,body{margin:0;height:100%;overflow:hidden}#at{height:100%}</style></head><body><div id="at"></div><script>localStorage.setItem('vibespace.lang', ${J(lang)})</` + `script><script src="/${js}.js"></` + `script></body></html>`;

// ── its server: the pages, and the socket whose frames go to the hub's door as in src/ws-handler.js ──
let half = null, away = false; const SESSION = { get interactive() { return half; } }, socks = new Set(), pressed = [];
const srv = http.createServer((q, r) => {
  const m = /^\/page\/(\w+)\/(\w+)\/(\w+)$/.exec(q.url); if (m) { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html(m[1], m[2], m[3])); return; }
  const f = path.join(ROOT, path.basename(q.url)); if (/\.(js|css)$/.test(f) && fs.existsSync(f)) { r.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : 'text/javascript' }); r.end(fs.readFileSync(f)); return; } r.writeHead(q.url === '/api/home' ? 200 : 404); r.end('{}');
});
const wss = new WS.WebSocketServer({ noServer: true });
srv.on('upgrade', (q, s, h) => { if (away) { s.destroy(); return; } wss.handleUpgrade(q, s, h, (ws) => {
  socks.add(ws); ws._personPage = true; ws.on('close', () => { socks.delete(ws); DOOR.socketClosed(ws); });
  ws.on('message', async (d) => {
    const o = JSON.parse(String(d)), session = SESSION; if (o.type === 'interactive-watch') { const r = DOOR.watch(ws, session, o); if (!r.ok) ws.send(J({ type: 'interactive-watch-result', sessionId: o.sessionId, view: o.view, ...r })); }
    if (o.type === 'interactive-keys') { pressed.push(o.bytes); const r = await DOOR.keys(ws, session, o); if (ws.readyState === 1) ws.send(J({ type: 'interactive-keys-result', sessionId: o.sessionId, view: o.view, reqId: o.reqId, ...r })); }
  });
}); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const ORIGIN = `http://127.0.0.1:${srv.address().port}`;

// ── the browser ──
const home = path.join(ROOT, 'home'); fs.mkdirSync(home, { recursive: true }); const cdpPort = await freePort();
const chrome = launchChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${cdpPort}`, '--no-first-run', '--disable-gpu', '--password-store=basic', `--user-data-dir=${path.join(home, 'p')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: ROOT }), HOME: home } });
const benches = [];
try {
  const target = await waitPageTarget(cdpPort, { polls: 80, everyMs: 200, deadlineMs: 16000, child: chrome }); if (!target) throw new Error(`the browser never came up: ${waitPageTarget.lastSeen}`);
  const sock = new WS(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r, no) => { sock.on('open', r); sock.on('error', no); });
  let seq = 0; const waits = new Map(), errors = [];
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && waits.has(m.id)) { waits.get(m.id)(m); waits.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text); });
  const cdp = (method, params = {}) => new Promise((yes, no) => { const id = ++seq, late = setTimeout(() => { waits.delete(id); no(new Error(`${method}: no answer in 20 s`)); }, 20000); waits.set(id, (m) => { clearTimeout(late); if (m.error) no(new Error(`${method}: ${m.error.message}`)); else yes(m.result); }); sock.send(J({ id, method, params })); });
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'the page threw'); return r.result.value; };
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const look = () => ev('window.__look()'), until = async (f, what, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end;) { const v = await f(); if (v) return v; await sleep(25); } ok(false, `seen in the page: ${what}`, await look().catch((e) => e.message)); return null; };
  const key = async (name) => { const d = { Enter: { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }, c: { key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, modifiers: 2, commands: ['copy'] } }[name]; await cdp('Input.dispatchKeyEvent', { type: d.text ? 'keyDown' : 'rawKeyDown', ...d }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...d, text: undefined }); };
  const letters = (text) => cdp('Input.insertText', { text });
  let resting = 0; const press = stillPresser({ evalJs: ev, cdp: async (m, p) => { if (p && p.type === 'touchEnd') await sleep(resting); return cdp(m, p); } }), tap = async (l, how) => { if (!(await press(`JS:[...document.querySelectorAll('.ixs-key')].find((k) => k.textContent === ${J(l)})`, how))) ok(false, `the key ${l} is pressed`, press.last); };
  /** a finger rests on a key of the row for `ms` → what went in meanwhile, and what behind its lift */
  const finger = async (label, ms, some = 1) => { const n = pressed.length; resting = ms; await tap(label, { touch: true, click: false }); resting = 0; await until(() => pressed.length >= n + some, `the finger on ${label}`); await sleep(150); const m = pressed.length; await sleep(400); return [pressed.slice(n, m), pressed.length - m]; };
  const shot = async (name) => { if (!PNG) return; fs.mkdirSync(PNG, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG, `${name}.png`), Buffer.from(r.data, 'base64')); };
  const size = (w, h, mobile) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  const open = async (js, css = 'real', lang = 'en') => { await cdp('Page.navigate', { url: `${ORIGIN}/page/${js}/${css}/${lang}` }); await until(() => ev('window.ready === true').catch(() => false), 'the page'); };
  const trim = (l) => l.map((r) => r.replace(/ +$/, '')), like = async (a, l) => { const rows = [...(l || await look()).rows]; while (rows.length && !rows[rows.length - 1]) rows.pop(); return J(trim(a.screen())) === J(rows); }, drawn = (a, what) => until(async () => { const l = await look(); return (await like(a, l)) && l; }, what).then((l) => l || look());
  /** a part of the walk: one that breaks does not hide the ones behind it */
  const part = async (label, f) => { console.log(label); try { await f(); } catch (e) { ok(false, `${label}: ran to its end`, String((e && e.stack) || e)); } };
  const EVIL = '<img src=x onerror="window.__drawn=1"><b class="bad">bold</b> &amp; <script>window.__drawn=1</script>';
  const model = ({ u }) => { const m = /go (\w)$/.exec(u); return m ? [{ tool: 'Bash', input: { command: `touch t${m[1]}.txt && echo ran-${m[1]}`, description: 'Make it' } }] : /markup$/.test(u) ? [{ text: `${EVIL}\nand a last row` }] : /slowly$/.test(u) ? [{ text: ['one\n', { hold: 'more' }, 'two\nthree\nfour\n'] }] : /many$/.test(u) ? [{ text: Array.from({ length: 80 }, (_, i) => `- point ${i + 1}\n`) }] : null; };
  async function world(name) { const root = path.join(ROOT, name); fs.mkdirSync(root, { recursive: true }); const a = await openBench({ root, scene: { model }, knobs: { pace: 0.1 }, terminal: wrapped() }); benches.push(a); half = a.terminal.session; await a.ready(); return a; }
  const long = `${'a long row that goes on and on '.repeat(6)}and ends`;

  for (const [name, w, h, mobile] of [['phone', 390, 844, true], ['desk', 1280, 800, false]]) await part(`①②③④ ${name}, ${w} px`, async () => {
    await size(w, h, mobile); const a = await world(name); await open('real'); let l = await drawn(a, 'the same screen');
    ok(!!l && l.rows.some((r) => /^Claude Code v/.test(r)) && l.name === 'The program’s own screen', `${name}: the page has the letters of the program’s screen`, [l && l.rows, a.screen()]);
    await ev(`document.querySelector('.ixs-rows').click()`); ok((await look()).focus, 'a press into the screen: the keys go there');
    await letters(long); await a.until(() => a.has(/and ends$/), 'the long row'); await a.rest(); l = await drawn(a, 'the long row'); const k = l.rows.findIndex((r) => /and ends$/.test(r));
    ok(l.wide === 0 && l.over === 0 && l.page.wide === w && (mobile ? l.lines[k] >= 4 : l.lines[k] <= 2), `a row of ${long.length} letters takes ${l.lines[k]} lines, and nothing is wider than the page`, { wide: l.wide, over: l.over, page: l.page, lines: l.lines[k] });
    ok(l.keys.map((x) => x.label).join(' ') === '1 2 3 y n Enter Esc Tab ⌫ ← ↑ ↓ → Paste' && l.keys.every((x) => x.l >= 0 && x.r <= w && x.b <= h && x.w >= (mobile ? 40 : 30) && x.h >= (mobile ? 40 : 30)) && l.view.b <= Math.min(...l.keys.map((x) => x.t)), 'every key stands in the page, below the screen, big enough for a finger', l.keys);
    ok(l.cursor && l.cursor.t >= l.view.t && l.cursor.b <= l.view.b + 1 && l.on === ' ', 'the cursor is seen, behind the last letter', [l.cursor, l.view, l.on]); await shot(`${name}-long`);
    await key('c'); await a.until(() => !a.has(/and ends$/), 'Ctrl+C empties the row'); await a.pause(1200); await a.rest();

    if (mobile) { const [once] = await finger('2', 800); ok(once.join('|') === '2', 'a finger that rests on a key before it lifts presses it, once', once); const [on, after] = await finger('⌫', 1500, 2); ok(on.length >= 2 && on.every((b) => b === '\x7f') && after === 0, 'on ⌫ it goes on till it lifts, and not any more behind that', [on.length, after]); await a.rest(); }
    await letters('go Y'); await tap('Enter'); await a.until(a.dialog, 'the question'); await a.rest(); l = await drawn(a, 'the question'); await shot(`${name}-question`); ok(l.rows.some((r) => r === 'Permission Required: Bash command') && l.focus, 'a message typed and sent with the key row; the text box keeps the focus');
    await tap('1'); await tap('Enter'); await a.until(() => a.came('Stop').length, 'the answer'); await a.rest(); ok(a.has(/^ran-Y$/) && !!(await drawn(a, 'the result')), 'the question answered with the key row'); { const n = pressed.length; await tap('←', { hold: 2000 }); await a.rest(); const held = pressed.slice(n); ok(held.length >= 3 && held.every((b) => b === '\x1b[D'), 'an arrow that is held down goes on', held.length); }

    await cdp('Input.imeSetComposition', { text: 'nihao', selectionStart: 5, selectionEnd: 5 }); l = await look(); ok(!!l.word && l.word.text === 'nihao' && l.word.h >= 20 && l.word.t >= l.view.b - 1 && l.word.b <= h && l.focus && !a.has(/nihao/), 'a word that is being made is seen, in the page, and the program knows nothing of it yet', [l.word, l.view]); await shot(`${name}-word`); await letters('你好'); await a.until(() => a.has(/你好$/), 'the word of the input method'); await a.rest(); const asked = a.asked().length; await key('Enter'); await sleep(150); await a.rest();
    ok(a.asked().length === asked && a.has(/你好$/) && !a.has(/nihao/), 'an input method: its word stands in the box, its letters do not, and the Enter that ended it sends nothing', a.screen().slice(-4)); l = await look(); ok(l.word === null && l.note === 'Your input method just ended a word. Press Enter again.', 'and that is said', l.note); await ev('window.__tick(1000)');
    await cdp('Input.imeSetComposition', { text: '又', selectionStart: 1, selectionEnd: 1 }); await tap('⌫'); await a.rest(); ok(a.has(/你好$/) && pressed.slice(-2).join('|') === '又|\x7f', 'a key of the row behind an open word: the word goes in first, then the key', pressed.slice(-3)); await ev('window.__tick(1000)');
    await letters(' markup'); await key('Enter'); await a.until(() => a.asked().length === asked + 1, 'the next Enter sends'); await a.until(() => a.has(/and a last row$/), 'the reply'); await a.rest(); l = await drawn(a, 'the reply');
    ok(l.rows.some((r) => r.includes(EVIL)) && l.marks === 0 && !l.drawn, 'a reply full of markup stands there as its letters', [l.rows.filter((r) => /img/.test(r)), l.marks, l.drawn]); await shot(`${name}-markup`);
    await letters('zz'); await a.until(() => a.has(/zz$/), 'two letters'); await a.rest(); { const n = pressed.length, held = await ev(`(() => { const r = [...document.querySelectorAll('.ixs-row')].find((x) => /and a last row$/.test(x.textContent)); document.querySelector('.ixs-view').focus(); getSelection().selectAllChildren(r); return getSelection().toString(); })()`); await key('c'); await until(() => ev('getSelection().isCollapsed'), 'the mark is gone'); const kept = pressed.length === n; await key('c'); await a.until(() => !a.has(/zz$/), 'the row is empty'); ok(held.endsWith('and a last row') && kept && pressed.slice(n).join('|') === '\x03', 'a row can be marked, Ctrl+C over the mark is the browser’s and takes the mark away; the next one is the program’s', [held, pressed.slice(n)]); await a.pause(1200); await a.rest(); await ev(`document.querySelector('.ixs-rows').click()`); }

    await letters('/'); await a.until(() => a.screen().length > 150, 'the empty rows of a slash'); await a.rest(); l = await drawn(a, 'the slash'); ok(l.folded > 150 && l.lines.reduce((s, n) => s + n, 0) < 70, `${l.folded} empty rows are folded`, l.lines.filter(Boolean).length); await tap('⌫'); await a.rest();
    await ev(`(() => { const d = new DataTransfer(); d.setData('text/plain', 'pasted \\u001b[201~ many'); document.querySelector('.ixs-box').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); })()`);
    await a.until(() => a.has(/pasted \[201~ many$/), 'the pasted text'); ok(pressed[pressed.length - 1] === '\x1b[200~pasted [201~ many\x1b[201~', 'a pasted text goes in as pasted, and cannot end its own mark', pressed[pressed.length - 1]);
    await tap('Enter'); await a.until(() => a.has(/point 80$/), 'the long list'); await a.rest(); l = await drawn(a, 'the long list'); ok(l.below <= 1, 'a screen that goes on is followed', l.below);
    await ev(`document.querySelector('.ixs-view').scrollTop = 60`); await sleep(100); const top = (await look()).top; a.write('x'); await a.rest(); await drawn(a, 'one more letter'); l = await look(); ok(l.below > 100 && J(l.top) === J(top), 'who reads above keeps the row under their eyes while the program goes on', [l.below, top, l.top]); await tap('⌫'); await until(async () => (await look()).below <= 1, 'the end'); await a.rest(); ok((await look()).below <= 1, 'and a key goes back to the end');
    await ev(`Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { readText: () => Promise.reject(new Error('made')) } })`); await tap('Paste'); await until(async () => (await look()).pad, 'the box for a paste'); await shot(`${name}-pad`); await ev(`(() => { const p = document.querySelector('.ixs-pad'); p.value = 'by'; p.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: 'y' })); })()`); ok((await look()).pad, 'a letter typed into it is no paste'); await ev(`(() => { const d = new DataTransfer(); d.setData('text/plain', 'by hand'); document.querySelector('.ixs-pad').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); })()`); await a.until(() => a.has(/by hand$/), 'its text'); ok(!(await look()).pad, 'the Paste key without a clipboard: a box takes the text, and is gone');
    await ev(`navigator.clipboard.readText = () => Promise.resolve(' and by the key')`); if (mobile) await finger('Paste', 800); else await tap('Paste'); await a.until(() => a.has(/by hand and by the key$/), 'the text of the clipboard'); ok(pressed.filter((b) => / and by the key/.test(b)).length === (mobile ? 1 : 2), 'and with one the text goes in at once, once, by a slow finger too'); for (let i = 0; i < 'by hand and by the key'.length; i++) a.write('\x7f'); await a.rest();

    if (name === 'phone') {
      console.log('⑤ no connection'); await a.rest(); const rows = J(a.screen()), before = pressed.length; away = true; for (const s of socks) s.terminate(); await until(async () => /Not connected/.test((await look()).note), 'the word that it is not connected'); await tap('1'); await letters('z'); await tap('↑');
      l = await look(); ok(l.note === 'Not connected. The screen may be old, and no key is pressed. Not pressed: 1z ↑' && l.rows.length > 5, 'what was not pressed is said, letter for letter, and the last screen still stands', l.note); await shot('phone-away');
      a.terminal.again(); half = a.terminal.session; away = false; await until(() => ev('window.__v._fresh'), 'the connection is back, and the screen', 20000); await sleep(200); await a.rest();
      ok(pressed.length === before && J(a.screen()) === rows && !!(await drawn(a, 'the same screen')), 'a new hub: the same screen, and no key of before was pressed', pressed.slice(before)); l = await look(); ok(l.note === 'Not pressed: 1z ↑', 'what was lost is still said', l.note); await sleep(1050);
      const p = half.play([{ stands: [], write: [], then: [{ row: { up: 0 }, is: 'never' }], ms: 60000 }], 'p-page'); await tap('2'); await tap('3'); l = await until(async () => { const x = await look(); return /typing right now.*23 Nothing goes in until/.test(x.note) && x; }, 'the word for it') || await look(); half.halt('p-page'); await p; ok(l.note === 'Not pressed: 1z ↑ VibeSpace is typing right now. Try again in a moment. Not pressed: 23 Nothing goes in until you stop typing for a second.', 'keys pressed while VibeSpace types itself are said too', l.note);
      await sleep(1050); await letters('w'); await until(async () => (await look()).note === '', 'the note goes'); await a.rest(); ok(a.has(/w$/) && !a.has(/[123z]w$/), 'the next key goes in, and the note is gone', a.screen().slice(-2)); await tap('⌫'); await a.rest();
    } else {
      console.log('⑥ Chinese, and the end'); await open('real', 'real', 'zh'); l = await drawn(a, 'the screen in Chinese'); const own = [l.name, ...l.keys.map((x) => x.title).filter(Boolean)]; ok(own.length === 6 && own.every((s) => /[一-鿿]/.test(s) && !/[A-Za-z]/.test(s)), 'its own words are Chinese', own);
      await ev(`document.querySelector('.ixs-rows').click()`); await letters('/exit'); await a.rest(); await key('Enter'); await until(async () => (await look()).ended, 'the end'); l = await until(async () => { const x = await look(); return x.cursor === null && x; }, 'no cursor any more'); await tap('1'); l = await look(); ok(l.note === '程序已经结束。 没有按下：1' && l.rows.length > 3, 'after the end the last screen stands, without a cursor, and no key goes', [l.note, l.rows.slice(-3)]); await shot('desk-ended');
    }
  });

  await part('⑦ the view alone', async () => {
  await size(1280, 800, false); await open('real'); const v = await ev(ALONE), OLD = 'The screen had changed before your key arrived. Look at it before you press again.', DARK = 'It is not known whether this went in. Look at the screen before you press again. Not known: e', PAUSE = 'Nothing goes in until you stop typing for a second.', BUSY = 'VibeSpace is typing right now. Try again in a moment.', HINT = 'Your input method just ended a word. Press Enter again.';
  ok(v.within[0] === 2 && v.within[1] === `${OLD} Not pressed: bc ${PAUSE}` && v.older, 'behind a refused key nothing goes in for a second, and that is said, and an older key’s yes takes no word of it away', v);
  ok(v.after.bytes === 'd' && v.after.after === 2 && v.after.seen === 1 && v.clean === '', 'after a pause the next key goes in, with the screen it was pressed on, and the note is gone', v.after);
  ok(v.dark === DARK && v.waits[0] === 4 && v.waits[1] === `${DARK} Not pressed: f Nothing else goes in until that is known, for half a minute at most.` && v.known === 'Not pressed: f', 'a key nobody answered for three seconds is not known, and the next one waits; its answer comes after all: known', [v.dark, v.waits, v.known]);
  ok(J(v.given) === J([1, 2, '\x1b[A']), 'half a minute after a key nobody ever answered the next one goes in all the same', v.given);
  ok(v.asked[0] >= 2 && v.asked[1] === 'The screen is being fetched. Press again when it is there.', 'a screen that does not come is asked for again, and that is said', v.asked);
  ok(J(v.strip) === J(['ni', false]) && J(v.hint) === J([HINT, HINT, 'run |\u4f60', true]), 'the strip shows the word that is being made, not what went in before; that its Enter answered nothing stands till a later key went in', [v.strip, v.hint]);
  ok(v.lost === `${BUSY} Not pressed: \u597d Enter ${PAUSE}`, 'a word that was refused: nobody is told to press Enter behind it', v.lost);
  ok(J(v.left) === J(['b', true]), 'a word that is left by going elsewhere goes in', v.left);
  ok(v.pasted[0] === 'teh|X Y' && v.pasted[1] === '', 'a paste: the letters before it are not taken back any more', v.pasted);
  ok(v.pause[0] === v.pause[1] && v.pause[2] === `${BUSY} Not pressed: a long sentence, lostxxx ${PAUSE}` && J(v.kept) === J(['Not pressed: a long sentence, lostxxx', '']), 'who types on without a pause is told why nothing goes in; a lost text stands while it is typed anew, till Enter', [v.pause, v.kept]);
  ok(v.follows[0] <= 1 && v.follows[1] === true && v.follows[2] <= 1, 'the strip comes and goes: the end is still followed', v.follows); ok(v.slow === 12, 'who scrolls away ever so slowly is let go', v.slow);
  ok(v.shown[0].endsWith('true,false,true') && v.shown[1] === 0 && v.shown[2] === 'The screen is being fetched. Press again when it is there. Not pressed: Enter' && v.shown[3] === 1 && v.shown[4] === '', 'hidden and shown again: a new look, and no key before its screen is there', v.shown);
  ok(J(v.gone) === J([0, 0, false, 'interactive-watchfalse']), 'taken away it leaves no timer and no ear, and says that nobody looks', v.gone); ok(J(v.ended) === J(['The program has ended.', 0]), 'after the end a new connection asks for nothing, and the end is still said', v.ended);
  ok(J(v.letters) === J(['e', '\x7f', '\u00e9', '\u53c8', 'x']), 'a letter that the keyboard replaces afterwards is taken back first; an open word goes in before the clipboard', v.letters);
  ok(v.turned === 'rm ⟦U+202E⟧gnp.exe', 'a sign that turns the line stands as its number', v.turned);
  ok(v.seen && v.stays[0] === 0 && v.stays[1] && v.stays[2] === 'changed', 'a cursor far above the end is the place that is followed; who reads the end stays there', [v.seen, v.stays]);
  ok(v.copy === 0 && J(v.mac) === J(['\x03']) && J(v.all) === J(['one|two|$', 0, true, true]), 'over a mark Ctrl+C is the browser’s copy, on a Mac the program’s key; Cmd+A there marks the screen, and the next letter has the text box again', [v.copy, v.mac, v.all]);
  });

  await part('⑧ red', async () => {
  await size(390, 844, true); const r = await world('red');
  await open('markup'); await drawn(r, 'the screen, with rows as markup'); await ev(`document.querySelector('.ixs-rows').click()`); await letters('x markup'); await key('Enter'); await r.until(() => r.has(/and a last row$/), 'the reply'); await r.rest(); await until(async () => (await look()).marks > 0, 'markup drawn'); ok((await look()).marks > 0, 'RED: rows set as markup draw a picture and a bold word');
  await open('real', 'flat'); await drawn(r, 'the screen, without the wrap'); await ev(`document.querySelector('.ixs-rows').click()`); await letters(long); await r.rest(); await drawn(r, 'the long row'); const flat = await look(); ok(flat.wide > 0 || flat.over > 0, 'RED: without the wrap a row is wider than the page', [flat.wide, flat.over]);
  await open('later'); await drawn(r, 'the screen'); const n = pressed.length; away = true; for (const s of socks) s.terminate(); await until(async () => /Not connected/.test((await look()).note), 'not connected'); await tap('n'); away = false; await until(() => pressed.length > n, 'the kept key comes', 20000); ok(pressed[pressed.length - 1] === 'n', 'RED: a view that hands its keys on without looking presses one after the connection is back', pressed.slice(n));
  });
  ok(errors.length === 0, 'the page threw nothing', errors); sock.close();
  for (const a of benches) ok(a.faults.length === 0, `nothing went wrong behind the page (${path.basename(a.ROOT || 'world')})`, a.faults);
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); } finally {
  for (const a of benches) await a.end().catch(() => { }); try { chrome.kill('SIGKILL'); } catch { } for (const s of socks) s.terminate(); srv.close();
}
report();
