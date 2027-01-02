#!/usr/bin/env node
// A BROWSER THAT OPENS VIBESPACE FOR THE FIRST TIME IS ASKED FOR A CODE (row B-bc56), AS A PERSON MEETS IT — HEAVY (a real hub of a copy of this tree on scratch folders, headless Chrome, two browsers that know nothing of each other; loopback
// alone, no account, no program of an agent). A throwaway copy asks for no code: VIBESPACE_SIGNIN=code makes this one ask (src/first-open.js). The rules one by one: scripts/test-first-open.mjs.
//   ① the start's log names the command and holds no code; that command shows the code and the address that carries it
//   ② THE ADDRESS WITH THE CODE: one press and the page of VibeSpace stands; the address is clean, no step back leads to the code, and nothing that the hub was asked held it
//   ③ ANOTHER BROWSER: the page that asks; a wrong code is told so; the right one, in small letters, and then a password or not now; «not now» opens VibeSpace
//   ④ EVERY OTHER BROWSER OUT, from the gear menu: the other one comes to the page that asks by itself, and the code is another one
//   ④b THE VAULT locked from a browser that came by the code: the press says first who stays signed in, and this browser stays
//   ⑤ A PASSWORD, set by the second browser where the code was typed: the first one comes to the page of the password
//   ⑤b A SECOND VIBESPACE ON ANOTHER PORT of the same computer, opened in the same browser: both stay open, and a sign-out of the one leaves the other (a browser keeps cookies by the host name alone)
//   ⑥ nothing is cut and nothing stands past the edge, on a phone and on a wide page, in three languages and for each way it was installed
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`). Requires google-chrome (SKIP without). Run: node scripts/test-first-open-chrome.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, relayBroadcastJs, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub start
import { buildClientBundleApi } from './client-bundle.mjs';   // …and their one build of the page
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { startChrome } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-first-open-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), WebSocket = require(path.join(repo, 'node_modules/ws'));
const VNC_ENV = await vncEnv(), ROOT = mintRoot('first-open'), wt = path.join(ROOT, 'tree'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
for (const d of [chromeHome, chromeRun, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(home, x))]) fs.mkdirSync(d, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
let chrome = null; process.on('exit', () => { try { if (chrome) chrome.child.kill('SIGKILL'); } catch { } });   // behind the root's own end, which ends all that has its home there
armWatchdog({ capMs: 300e3, exit: (c) => process.exit(c) });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// the addresses that another computer opens: made up, for a suite's hub listens on this computer alone, and no picture shows this machine's own (the rule itself: scripts/test-first-open.mjs ⑤)
const THERE = ['http://192.0.2.20:3456', 'http://198.51.100.7:3456']; fs.writeFileSync(path.join(wt, 'src/open-address.js'), `module.exports = { openAddresses: (o) => (o && o.origin && Number(o.port) ? [{ kind: 'lan', base: ${J(THERE[0])} }, { kind: 'tailscale', base: ${J(THERE[1])} }] : []) };\n`);
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
const [PORT, CDP, PORT2] = await freePorts(3), origin = `http://localhost:${PORT}`, FILE = path.join(wt, 'data/first-open.json'), codeNow = () => { const c = JSON.parse(fs.readFileSync(FILE, 'utf8')).code; return c ? `${c.slice(0, 4)}-${c.slice(4)}` : null; };
const env = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: '/bin/bash', PATH: [path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VIBESPACE_SIGNIN: 'code' };
for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'OPENCODE_CMD']) delete env[k];
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env }), up = await hub.ready({ ms: 90000, path: '/login' });
ok(up === true, 'the hub of the copy answers', up ? undefined : hub.log().slice(-800)); if (!up) report();

console.log('① the start and the command');
const line = await hub.waitForLog(/needs an access code/, 15000), first = codeNow();
ok(!!line && /vibespace code/.test(line) && !!first && !hub.log().includes(first) && !hub.log().includes(first.replace('-', '')), '① the log names the command, and the code does not stand in it', line);
const shown = execFileSync(process.execPath, [path.join(wt, 'data/bin/vibespace'), 'code'], { env: { PATH: env.PATH, HOME: home, PORT: String(PORT) }, encoding: 'utf8', timeout: 20000 }), LINK = (shown.match(/http:\/\/\S+/) || [])[0];
ok(LINK === `${origin}/code#${first}` && shown.includes(`\n  ${first}`), '① the command shows the address that carries the code, and the code', shown);

chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--user-data-dir=${path.join(chromeHome, 'profile')}`, 'about:blank'], CDP,
  { suite: 'test-first-open-chrome', polls: 120, everyMs: 250, wait: 'browser', env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const connect = async (url) => { const ws = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r)); let seq = 0; const pend = new Map(), heard = []; ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method) heard.push(m); }); return { heard, cdp: (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); }) }; };
const top = await connect((await (await fetch(`http://127.0.0.1:${CDP}/json/version`)).json()).webSocketDebuggerUrl);
const asked = [], errors = [];
/** a browser of its own: its cookies and what it keeps are nobody else's */
async function browser({ width = 1280, height = 820, phone = false, lang = 'zh' } = {}) {
  const ctx = (await top.cdp('Target.createBrowserContext')).result.browserContextId;
  const page = async () => {
    const id = (await top.cdp('Target.createTarget', { url: 'about:blank', browserContextId: ctx })).result.targetId, { cdp, heard } = await connect(`ws://127.0.0.1:${CDP}/devtools/page/${id}`);
    await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', '${lang}'); } catch {}` });
    const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
    const until = async (x, looks = 240) => { for (let i = 0; i < looks; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
    const still = stillPresser({ evalJs: ev, cdp }), press = async (sel) => { await cdp('Page.bringToFront'); if (!await until(`!!(${sel})`, 160)) return false; return still(`JS:${sel}`); };
    const type = async (text) => { await cdp('Page.bringToFront'); for (const c of text) { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', text: c, key: c }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: c }); } }, enter = async () => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); };
    const shot = async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `first-open-${name}.png`), Buffer.from(r.result.data, 'base64')); };
    return { more: page, cdp, ev, until, press, type, enter, shot, size: async (w, h, m = false) => { await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: m ? 2 : 1, mobile: m }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: m, maxTouchPoints: m ? 5 : 1 }); }, go: (url) => cdp('Page.navigate', { url }), sent: () => heard.filter((m) => m.method === 'Network.requestWillBeSent').map((m) => ({ url: m.params.request.url, ref: m.params.request.headers.Referer || '', body: m.params.request.postData || '' })), threw: () => heard.filter((m) => m.method === 'Runtime.exceptionThrown').map((m) => m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text) };
  };
  return { page };
}
const APP = '!!window.app && !!app.sidebar && !document.getElementById("loading-screen")', ASKS = '!!document.getElementById("ask") && !document.getElementById("ask").hidden && location.pathname';
const VIS = '.filter((e) => e.getClientRects().length)', withText = (sel, w) => `[...document.querySelectorAll(${J(sel)})]${VIS}.find((e) => e.textContent.trim() === ${J(w)})`;

console.log('② the address with the code');
const A = await (await browser()).page(); await A.go(LINK); const stands = await A.until(APP, 900), at = await A.ev('location.href'), bare = first.replace('-', '');
ok(!!stands && at === `${origin}/`, '② one press, and the page of VibeSpace stands, at a clean address', at);
const back = await A.cdp('Page.getNavigationHistory'), urls = back.result.entries.map((e) => e.url), sent = A.sent(), holds = sent.filter((r) => [r.url, r.ref].some((x) => x.includes(first) || x.includes(bare)) || (r.body.includes(bare) && !r.url.endsWith('/api/first-open')));
ok(urls.every((u) => !u.includes(first)) && holds.length === 0 && sent.filter((r) => r.body.includes(bare)).length === 1 && !hub.log().includes(first) && !hub.log().includes(bare), '② no step back leads to the code; one request carried it, in its body; no address, no log', { urls, holds: holds.map((x) => x.url) });
await A.ev('(() => { app._showOnboarding(true, 2); return 1; })()'); const step = await A.until(`(() => { const c = document.querySelector('.ob-way-in .is-code code'); return c && { code: c.textContent, at: [...document.querySelectorAll('.ob-way-in .is-address code')].map((x) => x.textContent), head: document.querySelector('#welcome h1').textContent, past: document.querySelector('#welcome').scrollWidth - document.querySelector('#welcome').clientWidth }; })()`);
ok(!!step && step.code === first && step.head === '在其他电脑上打开 VibeSpace' && step.past <= 0 && J(step.at) === J(THERE), '② the first steps say how another computer gets in: the addresses to open there, and the code', step); await A.shot('steps-zh'); await A.ev('(() => { document.querySelector(".ob-close").click(); return 1; })()');

console.log('③ another browser');
const two = await browser(), B = await two.page(); await B.go(`${origin}/`); const sentTo = await B.until(ASKS);
ok(sentTo === '/login' && await B.ev('document.activeElement && document.activeElement.id') === 'code' && await B.ev('fetch("/api/home").then((r) => r.status)') === 401, '③ the page that asks, the box ready to be typed into; behind it nothing answers', sentTo); await B.shot('ask-zh');
await B.type('aaaa-aaaa'); await B.enter(); const wrong = await B.until('document.getElementById("err").textContent'); ok(wrong === '访问码不正确。请检查后重试。' && await B.ev('document.getElementById("code").disabled') === false, '③ a wrong one is told so, and the box is ready again', wrong); await B.shot('wrong-zh');
await B.type(first.toLowerCase().replace('-', '')); await B.press('document.getElementById("go")'); const offer = await B.until('!document.getElementById("pass").hidden && document.getElementById("pass").innerText'); ok(/已登录/.test(offer || '') && /还可以设置密码/.test(offer || ''), '③ the right one, in small letters and without its dash: in, and asked whether to set a password', offer); await B.shot('password-zh');
await B.press('document.getElementById("later")'); ok(!!await B.until(APP, 900) && await B.ev('location.href') === `${origin}/` && await B.ev('localStorage.getItem("vs-protect-asked")') === '1', '③ «not now» opens VibeSpace, and the first steps do not ask it again');

console.log('④ every other browser out');
await A.ev('(() => { app._openBrowsers(); return 1; })()'); const OUT = withText('.browsers-dialog-body button', '登出其他浏览器'), box = await A.until(`(() => { const d = document.querySelector('.browsers-dialog-body .is-code code'); return d && { code: d.textContent, at: [...document.querySelectorAll('.browsers-dialog-body .is-address code')].map((x) => x.textContent), words: document.querySelector('.browsers-dialog-body').innerText }; })()`);
ok(!!box && box.code === first && J(box.at) === J(THERE) && /同一网络内可用/.test(box.words) && /访问码（每个浏览器首次打开时输入一次）/.test(box.words) && /设置密码后，其他浏览器需要使用密码登录，访问码失效。此浏览器保持登录/.test(box.words), '④ the dialog shows the code that they are asked for, and what each press does', box && box.code); await A.shot('browsers-zh');
ok(await A.press(OUT), 'a press on «sign out all other browsers»'); const thrown = await B.until(ASKS, 400), second = codeNow(), redrawn = await A.until(`document.querySelector('.browsers-dialog-body .is-code code')?.textContent === ${J(second)}`);
ok(thrown === '/login' && second !== first && !!redrawn && await A.ev('fetch("/api/home").then((r) => r.status)') === 200, '④ the other one comes to the page that asks by itself, this one stays, and the dialog shows the new code', { thrown, redrawn });
await A.ev('(() => { document.querySelector(".browsers-dialog-body").closest(".dialog, .form-window, .dialog-overlay")?.querySelector(".dialog-close, .window-close, [data-close]")?.click(); return 1; })()');

console.log('④b the vault, where browsers came by the access code');
{
  const PW = 'the first-open suite second password', set = await A.ev(`fetch('/api/vault/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J('the first-open suite second password')} }) }).then((r) => r.status)`); void PW;
  await A.ev("(() => { app.replayOpenSpec({ action: 'openVault' }); return 1; })()"); const DO = `document.querySelector('.vw-head[data-state="unlocked"] .vault-do-lock')`, label = await A.until(`${DO} && ${DO}.textContent`, 300); await A.press(DO);
  const ASKED = `[...document.querySelectorAll('.dialog, .form-window, .dialog-overlay, .dialog-form')].map((d) => d.innerText).find((x) => /已打开的浏览器保持登录/.test(x))`, said = await A.until(ASKED, 200); await A.shot('lock-zh'); const before = await A.ev("fetch('/api/vault/state').then((r) => r.json()).then((j) => j.state)");
  ok(set === 200 && label === '锁定保险库' && /请使用“其他浏览器…”中的“登出其他浏览器”/.test(said || '') && before === 'unlocked', '④b the press says «lock the vault», and asks first: who is open stays signed in, and where the others are signed out; nothing is locked yet', { set, label, said, before });
  const YES = `[...document.querySelectorAll('.dialog button, .form-window button, .dialog-overlay button, .dialog-form button')].filter((e) => e.getClientRects().length && !e.classList.contains('vault-do-lock')).find((e) => e.textContent.trim() === '锁定保险库')`; await A.press(YES); const shut = await A.until(`document.querySelector('.vw-head')?.dataset.state === 'locked'`, 300);
  ok(!!shut && await A.ev('fetch("/api/home").then((r) => r.status)') === 200 && await A.ev('location.pathname') === '/', '④b it is locked, and this browser is in still', shut); await A.ev("(() => { document.querySelectorAll('.dialog-overlay, .dialog-form').forEach((o) => o.remove()); return 1; })()");
}

console.log('④ what a VibeSpace from before the codes is told, in For you');
{
  // the real item, filed by the real producer into a store of its own, and handed to the page as the hub hands it
  const { UserTodoManager } = require(path.join(repo, 'src/user-todos.js')), DIR = path.join(ROOT, 'told'); fs.mkdirSync(DIR, { recursive: true }); const store = new UserTodoManager({ dataDir: DIR, onChange: () => { } });
  require(path.join(repo, 'src/server/first-open-notice.js')).create({ auth: { guarded: false, openFromBefore: true, firstTold: false, firstTells() { } }, todos: () => store })(); const snap = store.snapshot();
  await A.ev(`(() => { ${relayBroadcastJs(`{ type: 'user-todos-updated', todos: ${J(snap)} }`)} app.openInbox(); return 1; })()`);
  const CODE = withText('button', '启用访问码'), words = await A.until(`(() => { const b = ${CODE}; if (!b) return null; const w = b.closest('.window') || document.body; return /未设置密码/.test(w.innerText) ? w.innerText : null; })()`);
  ok(!!words && /此 VibeSpace 未设置密码/.test(words) && /两种方式下，此浏览器都无需登录/.test(words) && /设置密码…/.test(words), '④ the item says what is so, what can be done, and that neither shuts this browser out; its two presses stand beside it', words && words.slice(0, 300)); await A.shot('foryou-zh');
  ok(await A.press(CODE) && !!await A.until(`document.querySelector('.browsers-dialog-body .is-code code')?.textContent === ${J(second)}`), '④ a press on it, and the dialog shows the code that other browsers are asked for');
}

console.log('⑤ a password');
await B.type(second); await B.enter(); await B.until('!document.getElementById("pass").hidden'); await B.type('abc'); await B.enter(); const short = await B.until('document.getElementById("perr").textContent');
await B.type('-four-words'); await B.enter(); const inB = await B.until(APP, 900), outA = await A.until('!!document.getElementById("pw") && !document.getElementById("pass") && location.pathname', 400);
ok(short === '至少 4 个字符' && !!inB && outA === '/login' && codeNow() === null, '⑤ set where the code was typed: VibeSpace opens there, and the other browser comes to the page of the password', { short, outA });
await A.type('abc-four-words'); await A.enter(); ok(!!await A.until(APP, 900), '⑤ …and gets in by it');
const C = await (await browser()).page(); await C.go(LINK); ok(!!await C.until('!!document.getElementById("pw") && !document.getElementById("ask")') && !/#/.test(await C.ev('location.href')), '⑤ the old address with its code leads a new browser to the password, and the code is gone from it', await C.ev('location.href'));

console.log('⑤b a second one on another port');
{
  const ROOT2 = mintRoot('first-open-2'), wt2 = path.join(ROOT2, 'tree'), home2 = path.join(ROOT2, 'home'), there = `http://localhost:${PORT2}`; for (const x of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home2, x), { recursive: true });
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(wt, f), path.join(wt2, f), { recursive: true }); fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt2, 'node_modules'));
  const hub2 = startHub({ root: ROOT2, tree: wt2, port: PORT2, env: { ...env, ...await vncEnv(), HOME: home2 } }), up2 = await hub2.ready({ ms: 90000, path: '/login' }); ok(up2 === true, '⑤b the second one answers', up2 ? undefined : hub2.log().slice(-800));
  const c2 = up2 && await (async () => { for (let i = 0; i < 100; i++) { try { const c = JSON.parse(fs.readFileSync(path.join(wt2, 'data/first-open.json'), 'utf8')).code; if (c) return c; } catch { } await sleep(50); } return null; })(), code = (P) => P.ev('fetch("/api/home").then((r) => r.status)');
  const A2 = await A.more(); await A2.go(`${there}/code#${c2}`); const in2 = await A2.until(APP, 900); await A.go(`${origin}/`); const in1 = await A.until(APP, 900); ok(!!c2 && !!in2 && !!in1 && await A.ev('location.href') === `${origin}/` && await code(A) === 200 && await code(A2) === 200, '⑤b its address opens it in the same browser, and the first one, opened anew, is open still', [await A.ev('location.href'), await A2.ev('location.href')]);
  const out2 = await A2.ev('fetch("/api/logout", { method: "POST" }).then((r) => r.status)'); ok(out2 === 200 && await code(A2) === 401 && await code(A) === 200, '⑤b a sign-out of the second one leaves the first one open'); errors.push(...A2.threw()); hub2.stop();
}

console.log('⑥ nothing cut');
const { codePageHtml } = require(path.join(repo, 'src/first-open-page.js')), FO = require(path.join(repo, 'src/first-open.js')), FILES = path.join(ROOT, 'pages'); fs.mkdirSync(FILES, { recursive: true });
const MEASURE = `(() => { const W = document.documentElement, over = [...document.querySelectorAll('body *')].filter((e) => e.getClientRects().length && (e.getBoundingClientRect().right > innerWidth + 0.5 || e.getBoundingClientRect().left < -0.5 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'))).map((e) => e.id || e.className || e.tagName); return { over, wide: W.scrollWidth - innerWidth, high: W.scrollHeight - innerHeight }; })()`;
const bad = []; for (const lang of ['zh', 'en', 'ja']) {
  const D = await (await browser({ lang })).page();
  for (const how of ['terminal', 'service', 'container', 'folder']) {
    const way = { ...FO.wayOf({ bin: how === 'folder' ? null : FO.HOME_BIN, container: how === 'container' }), how }, f = path.join(FILES, `${how}-${lang}.html`); fs.writeFileSync(f, codePageHtml({ nonce: 'x', lang, ...way }));
    for (const [w, h, phone] of [[1280, 820, false], [390, 844, true], [320, 640, true]]) { await D.size(w, h, phone); await D.go('file://' + f); await D.until('!!document.getElementById("cmd")'); const m = await D.ev(MEASURE); const copies = await D.ev('document.getElementById("copy").getClientRects().length > 0'); if (m.over.length || m.wide > 0 || (w === 1280 && m.high > 0) || copies === phone) bad.push([lang, how, w, m, copies]); if (w !== 320 && (lang === 'zh' || how === 'service')) await D.shot(`${how}-${lang}-${w}`); }
  }
}
ok(bad.length === 0, '⑥ the page that asks: in three languages, for the four ways it was installed, at 1280, 390 and 320: nothing past the edge, nothing cut; the copy sign stands where there is something to paste into, never under a finger', bad.slice(0, 4));
for (const P of [A, B, C]) errors.push(...P.threw()); ok(errors.length === 0, 'no page threw', errors.slice(0, 3)); void asked;
report();
