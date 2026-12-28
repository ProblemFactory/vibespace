#!/usr/bin/env node
// test-signin-again-chrome.mjs — THE REFUSED CODEX ACCOUNT's ROW AND ITS PRESS, IN CHROME (row B-8764, its second commit; 主开发 r18776, lane bl-fleet).
//
// The REAL Codex section of Manage Agents (src/lib/manage-agents.js _renderCodexAccounts, its ⋯ menu, its presses) over the REAL store and the REAL module (src/server/signin-again.js) on a
// scratch data folder. The line the page would run in a terminal is run by the suite with sh, a stand-in for the vendor's program first on its path; the refusal is planted, the sign-ins
// are made up. zh throughout. (The judging, the ends and the line itself: test-signin-again, quick.)
//   §1 the row says that its sign-in was refused, whole and in one line, and its press opens the sign-in; signed in as the same account, it is said and the line goes
//   §2 signed in as another account: said by name, and the row stays as it was
//   §3 the ⋯ menu's «重新登录»; on an account that is well it asks first, and «cancel» opens nothing
//   §4 a second press while one is open: told so, with «start over»; §5 a phone, 390 wide
// PNGs → $VS_UI_SHOTS_DIR/test-signin-again-chrome or the scratch folder: row / signed-in / another / menu / well / open / phone-row / phone-another.
import { freePort, scratchDir, ONBOARDED_SOURCE, CHROME_QUIET } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})'); process.exit(0); }
const ROOT = scratchDir('codex-again-page'), TMP = scratchDir('stmp-codex-again-page'); fs.chmodSync(TMP, 0o700);
const PNG = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-signin-again-chrome') : ROOT; fs.mkdirSync(PNG, { recursive: true });
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real one
const { AccountManager } = require(path.join(REPO, 'src/accounts.js')), AGAIN = require(path.join(REPO, 'src/server/signin-again.js')), HARNESSES = require(path.join(REPO, 'src/harnesses'));
const express = require(path.join(REPO, 'node_modules/express')), WS = require(path.join(REPO, 'node_modules/ws')), esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const end = Date.now() + ms; for (;;) { const v = await f(); if (v || Date.now() > end) return v; await sleep(40); } };

// ── the store: two accounts in a pool, the first one refused ──
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const signIn = (user, email, n) => JSON.stringify({ auth_mode: 'chatgpt', tokens: { id_token: [b64({ alg: 'none' }), b64({ email, 'https://api.openai.com/auth': { chatgpt_user_id: user, chatgpt_account_id: 'space-one', chatgpt_plan_type: 'plus' } }), 'x'].join('.'), access_token: ['made-up', n].join('-'), refresh_token: ['made-up-r', n].join('-') } });
const am = new AccountManager({ dataDir: path.join(ROOT, 'data') }), A = am.createCodexSubscription({ name: 'Work ChatGPT' }).id, B = am.createCodexSubscription({ name: 'Second ChatGPT' }).id;
const fileA = path.join(am.codexSubDir(A), 'auth.json');
fs.writeFileSync(fileA, signIn('user-one', 'one@example.test', 1), { mode: 0o600 }); fs.writeFileSync(path.join(am.codexSubDir(B), 'auth.json'), signIn('user-two', 'two@example.test', 1), { mode: 0o600 });
am.setPoolTarget(am.createPool({ name: 'Work pool', backend: 'codex', members: [A, B] }).id, B);
for (const x of am.list().accounts) am.displayRefresh(x.id);
await am.displaySettled();
const refused = new Map([[A, Date.now() - 4 * 60e3]]); am.setSignInRefusals((id) => refused.get(id) || null);
const heard = [];   // the notices, as the hub sends them to every page
const again = AGAIN.create({ accounts: am, harnessOf: (b) => HARNESSES.get(b), signedIn: (id) => refused.delete(id), lookMs: 40, log: { log() { }, warn() { } }, notice: (key, tpl, params, o) => heard.push({ type: 'server-notice', key, level: o.level, text: tpl, i18n: { key: tpl, params } }) });   // → how many: said

// ── the page: the section, its toasts, its terminal's line ──
const WWW = path.join(ROOT, 'www'); fs.mkdirSync(WWW);
const stub = { name: 'stub', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
const entry = `import { installManageAgents } from './manage-agents.js';
import { showToast } from './utils.js'; import { noticeWords, takeOwnNotice } from './notice-words.js'; import { t } from './i18n.js';
class App { constructor() { this.ws = { onGlobal() { return () => { }; } }; this._codexAccountUsage = {}; } async refreshAccounts() { return (await fetch('/api/accounts')).json(); } openSignInTerminal(cwd, o) { window.__lines.push(o.initialCommand); } }
installManageAgents(App, {});
window.__lines = []; const app = window.app = new App();
window.draw = async () => { const body = document.querySelector('#body'); body.textContent = ''; await app._renderCodexAccounts({ body, selectedHost: null, done() { }, run() { }, refresh: () => window.draw(), st: { codex: { loggedIn: false } } }); };
window.hear = (m) => { if (!takeOwnNotice(m.key)) showToast(noticeWords(m, t), { type: m.level >= 2 ? 'error' : undefined, duration: 60000 }); };   // app.js's rule: a press of this page is said by the press itself
window.ready = true;`;
await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(WWW, 'page.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stub] });
const SHEETS = [...fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8').matchAll(/<link rel="stylesheet" href="\/([\w-]+\.css)">/g)].map((m) => m[1]).filter((f) => fs.existsSync(path.join(REPO, 'public', f)));   // the page's own, in its order (one that the build makes may not lie there)
for (const f of SHEETS) fs.copyFileSync(path.join(REPO, 'public', f), path.join(WWW, f));
fs.writeFileSync(path.join(WWW, 'index.html'), '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' + SHEETS.map((f) => `<link rel="stylesheet" href="/${f}">`).join('') + '</head><body><div id="body" style="padding:12px;max-width:760px"></div><script>localStorage.setItem("vibespace.lang","zh")</' + 'script><script src="/page.js"></' + 'script></body></html>');
const app = express(); app.use(express.json());
app.get('/api/accounts', (req, res) => res.json(am.list()));
app.post('/api/accounts/:id/signin-again', async (req, res) => { const r = await again.begin(req.params.id, { over: (req.body && req.body.over) || null }); return r.ok ? res.json({ success: true, attempt: r.attempt, loginCmd: r.loginCmd }) : res.status(r.status).json({ code: r.code, attempt: r.attempt, error: r.code }); });
app.get('/api/accounts/:id/signin-again/:attempt', async (req, res) => { const r = await again.outcome(req.params.id, req.params.attempt); return !r ? res.status(404).json({ code: 'signin_gone', error: 'gone' }) : res.json(r.open ? r : { ended: r.what, key: r.key, level: r.level, text: r.words, i18n: { key: r.words, params: r.params } }); });
app.use(express.static(WWW));
const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));

// ── the terminal: the line, run by sh, the stand-in first on its path ──
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN);
fs.writeFileSync(path.join(BIN, 'codex'), '#!/bin/sh\ncat "$VS_SIGN_IN" > "$CODEX_HOME/auth.json"\n', { mode: 0o755 });
const runs = (line, text) => new Promise((r) => { const f = path.join(ROOT, 'sign-in.json'); fs.writeFileSync(f, text); spawn('sh', ['-c', line], { env: { PATH: `${BIN}:/usr/bin:/bin`, HOME: ROOT, VS_SIGN_IN: f }, stdio: 'ignore' }).on('exit', r); });

let chrome = null, sock = null;
try {
  const home = path.join(ROOT, 'home'), run = path.join(ROOT, 'xdg'); fs.mkdirSync(home); fs.mkdirSync(run, { mode: 0o700 });
  const at = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', '--remote-debugging-port=' + (await freePort()), '--no-first-run', '--disable-gpu', '--password-store=basic', '--window-size=900,700', '--user-data-dir=' + path.join(ROOT, 'chrome'), 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: home, XDG_RUNTIME_DIR: run }, suite: 'test-signin-again-chrome' });
  chrome = at.child; sock = new WS(at.target.webSocketDebuggerUrl); await new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); });
  let seq = 0; const pend = new Map(), errors = [];
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'the page threw'); return r.result.value; };
  const seen = (e) => until(() => ev(`!!(${e})`));
  const shot = async (name, sel = null) => { await sleep(350); /* what moves in has come to rest */ const clip = sel ? await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: Math.max(0, b.left - 8), y: Math.max(0, b.top - 8), width: b.width + 16, height: b.height + 16, scale: 2 }; })()`) : undefined; fs.writeFileSync(path.join(PNG, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) })).data, 'base64')); };
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const size = (width, height, mobile) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await size(900, 700, false); await cdp('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/` }); await seen('window.ready === true');
  const ROW = `.acct-key-row[data-id="${A}"]`, WELL = `.acct-key-row[data-id="${B}"]`, chip = (row) => `document.querySelector('${row} .acct-login-chip')`;
  /** the hub's notice arrives, and the page has asked how its own press ended: what stands there then, and how often it says `words` */
  const toldOnce = async (words) => { await until(() => heard.length); await hearAll(); await seen(`[...document.querySelectorAll('.global-toast-body')].some((x) => x.textContent.includes(${JSON.stringify(words)}))`); await ev('window.draw()'); return ev(`[...document.querySelectorAll('.global-toast-body')].filter((x) => x.textContent.includes(${JSON.stringify(words)})).length`); };
  const toasts = () => ev(`[...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).join(' | ')`), lines = () => ev('window.__lines.length'), dialog = `[...document.querySelectorAll('.dialog-overlay, .modal-overlay, dialog, .dialog')].at(-1)`;
  const hearAll = async () => { for (const m of heard.splice(0)) await ev(`window.hear(${JSON.stringify(m)})`); };
  const wipe = () => ev(`document.querySelectorAll('.global-toast').forEach((x) => x.remove())`);
  /** where the row's line stands: whole (nothing of it cut), inside its row, and what it says */
  const placed = (row) => ev(`(() => { const c = ${chip(row)}; if (!c) return null; const s = c.querySelector('span') || c, b = c.getBoundingClientRect(), r = document.querySelector('${row}').getBoundingClientRect(); return { text: s.textContent, whole: s.scrollWidth <= s.clientWidth + 1 || getComputedStyle(s).overflow === 'visible', inside: b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1, right: Math.round(b.right), wide: innerWidth, page: document.documentElement.scrollWidth }; })()`);

  // §1
  await ev('window.draw()'); const p1 = await placed(ROW), none = await ev(`!${chip(WELL)}`); await shot('row', '#body');
  ok(!!p1 && p1.text === '登录被拒绝——请重新登录' && p1.inside && p1.whole && none, '§1 the refused account\'s row says it, whole and inside its row; the one that is well says nothing', { p1, none });
  await ev(`${chip(ROW)}.click()`); await seen('window.__lines.length === 1'); const line = await ev('window.__lines[0]'), t1 = await toasts();
  ok(line.includes('"$p" login --device-auth') && line.trim().endsWith('"codex"') /* the program it runs, named last */ && line.includes(AGAIN.PREFIX) && t1.includes('已打开终端') && t1.includes('Work ChatGPT'), '§1 its press opens the vendor\'s own sign-in in a terminal, at once, and says with whom to sign in', { line: line.slice(-160), t1 });
  await wipe(); await runs(line, signIn('user-one', 'one@example.test', 2)); const n2 = await toldOnce('已在“Work ChatGPT”上重新登录'), t2 = await toasts(); await shot('signed-in');
  ok(n2 === 1 && await ev(`!${chip(ROW)}`) && fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2), '§1 signed in as the same account: it is said, once, the row\'s line is gone, the new sign-in is the account\'s', { n2, t2 });

  // §2
  refused.set(A, Date.now() - 60e3); await wipe(); await ev('window.draw()'); await ev(`${chip(ROW)}.click()`); await seen('window.__lines.length === 2'); await wipe();
  await runs(await ev('window.__lines[1]'), signIn('user-three', 'three@example.test', 3)); const n3 = await toldOnce('three@example.test'), t3 = await toasts(); await shot('another');
  ok(n3 === 1 && t3.includes('不是同一个账号') && t3.includes('没有做任何改动') && t3.includes('添加 ChatGPT 账号') && !!(await placed(ROW)) && fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2), '§2 signed in as another account: said by name with the way to add it; the row and its sign-in stay as they were', t3);

  // §3
  await wipe(); const menuOf = async (row) => { await ev(`document.querySelector('${row} .acct-menu').click()`); await seen(`[...document.querySelectorAll('.context-menu *')].some((x) => x.textContent.trim() === '重新登录')`); };
  const press = (words, within = '.context-menu') => ev(`[...document.querySelectorAll('${within} *')].filter((x) => x.textContent.trim() === '${words}').at(-1).click()`);
  await menuOf(WELL); await shot('menu'); const drawn = await ev(`getComputedStyle(document.querySelector('.context-menu')).backgroundColor`); await press('重新登录'); await seen(`document.body.textContent.includes('据 VibeSpace 所知')`); await shot('well'); const n0 = await lines();
  await ev(`[...document.querySelectorAll('button')].filter((x) => /^取消$/.test(x.textContent.trim())).at(-1).click()`); await sleep(150);
  ok(/^rgba?\(/.test(drawn) && drawn !== 'rgba(0, 0, 0, 0)', 'the menu is drawn as the page draws it (its sheets are the page\'s own)', { drawn, SHEETS });
  ok(n0 === 2 && await lines() === 2 && again.standing().length === 0, '§3 on an account that is well the menu\'s «重新登录» asks first, and «取消» opens nothing', { n0, after: await lines(), standing: again.standing().length });

  // §4
  await ev(`${chip(ROW)}.click()`); await seen('window.__lines.length === 3'); await ev(`${chip(ROW)}.click()`); await seen(`document.body.textContent.includes('已经在一个终端里打开')`); await shot('open');
  await ev(`[...document.querySelectorAll('button')].filter((x) => x.textContent.trim() === '重新开始').at(-1).click()`); await seen('window.__lines.length === 4');
  const both = [await ev('window.__lines[2]'), await ev('window.__lines[3]')]; await runs(both[0], signIn('user-one', 'one@example.test', 8)); await sleep(150); const still = fs.readFileSync(fileA, 'utf8') === signIn('user-one', 'one@example.test', 2);
  ok(both[0] !== both[1] && still && again.standing().join() === A, '§4 a second press while one is open is told so; started over, the first one counts for nothing', { still });

  // §5
  await size(390, 844, true); await wipe(); await ev('window.draw()'); const p5 = await placed(ROW); await shot('phone-row');
  ok(!!p5 && p5.text === '登录被拒绝——请重新登录' && p5.inside && p5.whole && p5.right <= 390 && p5.page <= 390, '§5 on a phone the line stands whole inside its row, and nothing scrolls sideways', p5);
  await runs(both[1], signIn('user-three', 'three@example.test', 9)); const n5 = await toldOnce('three@example.test'); await sleep(200); await shot('phone-another');
  const box = await ev(`(() => { const b = [...document.querySelectorAll('.global-toast')].at(-1).getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; })()`);
  ok(n5 === 1 && box.left >= 0 && box.right <= 390 && box.top >= 0 && box.bottom <= 844, '§5 …and so does the refusal of the wrong account', box);
  ok(errors.length === 0, 'no page exception', errors);
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e).slice(0, 600)); }
finally {
  try { if (sock) sock.close(); } catch { }
  try { if (chrome) chrome.kill('SIGKILL'); } catch { }
  srv.close(); if (srv.closeAllConnections) srv.closeAllConnections();
  console.log('PNGs: ' + PNG);
}
report('test-signin-again-chrome');
