#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19485 / r19490): OPENCODE'S ROW IN MANAGE AGENTS, AS A PERSON MEETS IT. A hub of a copy of this tree on scratch folders, whose login shell is a
// scratch one, a desktop and a phone in headless Chrome. The install runs the very command that ships, and meets the suite's own `npm`: a
// script that knows this one command, waits for a word and then fails, or lays a stand-in under the program's name into a scratch npm folder: nothing is fetched, no real program is started.
//   ① not here: the row stands with its button, whose tip is that command; with no command known the vendor's page stands in the button's place. No accounts under it, no «not logged in»
//   ② Install pressed: a terminal that a person sees; the row says that it is being installed, on this page, on the phone, and on the page that was loaded again
//   ③ the ✕ of that terminal asks, and a no keeps it and its install   ④ it fails: the row says where to look, and offers it once more
//   ⑤ once more: the terminal of the one that failed closes at once; a second screen closes the window of the one that runs, its install lives on, and its row shows the terminal again. It works: the row has its version, says
//     what cannot be seen, and «Update»
//   ⑥ its sign-in: one sentence first, then its own command in a terminal   ⑦ an old copy: what to do first, and no «Update»
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, anchored, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub start
import zh from '../src/lib/i18n-zh.js';
import { standInsOnly } from './lib/standin-reach.mjs';   // a stand-in is declared and proven (主开发 r19540)
import { buildClientBundleApi } from './client-bundle.mjs';   // …and their one build of the page
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { startChrome } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-opencode-row-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), WebSocket = require(path.join(repo, 'node_modules/ws'));
const VNC_ENV = await vncEnv(), ROOT = mintRoot('opencode-row'), NPM = path.join(ROOT, 'npm'), BIN = path.join(NPM, 'bin'), wt = path.join(ROOT, 'tree'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
for (const d of [BIN, chromeHome, chromeRun, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(home, x))]) fs.mkdirSync(d, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
let chrome = null; process.on('exit', () => { try { if (chrome) chrome.child.kill('SIGKILL'); } catch { } });   // behind the root's own end, which ends all that has its home there
armWatchdog({ capMs: 300e3, exit: (c) => process.exit(c) });

// ── the machine: a login shell of its own that finds what lies in the scratch npm folder; a stand-in program; a script in the place of the install ──
const GO = path.join(ROOT, 'go'), word = (w) => { fs.writeFileSync(GO + '.part', w); fs.renameSync(GO + '.part', GO); }, RAN = path.join(ROOT, 'ran.log'), sh = (file, text) => fs.writeFileSync(file, `#!/bin/sh\n${text}`, { mode: 0o755 }), pkgBin = (pkg) => path.join(NPM, 'lib/node_modules', pkg, 'bin/opencode');
for (const pkg of ['@opencode/cli', 'opencode-ai']) { fs.mkdirSync(path.dirname(pkgBin(pkg)), { recursive: true }); sh(pkgBin(pkg), `[ "$1" = --version ] && { echo 9.9.1; exit 0; }\necho "$*" >> '${RAN}'\necho 'Add a provider (the stand-in of the suite)'\nread -r answer\n`); }
const CMD = 'npm install -g @opencode/cli@latest', ASKED = path.join(ROOT, 'asked.log'), npmAsked = () => (fs.existsSync(ASKED) ? fs.readFileSync(ASKED, 'utf8').trim().split('\n') : []).filter((x) => x.includes('install'));
sh(path.join(BIN, 'npm'), `echo "npm $*" >> '${ASKED}'\n[ "npm $*" = '${CMD}' ] || { echo 'the npm of the suite knows one command' >&2; exit 64; }\necho 'fetching the program'\nwhile [ ! -f '${GO}' ]; do sleep 0.2; done\nword=$(cat '${GO}'); rm -f '${GO}'\n[ "$word" = fail ] && { echo 'error: the folder is not yours to write' >&2; exit 1; }\nln -sf '${pkgBin('@opencode/cli')}' '${path.join(BIN, 'opencode')}'\necho 'added 1 package'\n`);
fs.mkdirSync(path.join(ROOT, 'shell')); const LOGIN = path.join(ROOT, 'shell/bash');
sh(LOGIN, `PATH='${BIN}':/usr/bin:/bin; export PATH; PS1='$ '; export PS1\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/bash --norc --noprofile -c "$1";; *) shift;; esac; done\nexec /bin/bash --norc --noprofile -i\n`);
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
// the copy's two words: a shorter youth of a terminal, and the version by the stand-in's own word (the real reader starts no program under the suites' belt)
{ const f = path.join(wt, 'src/server/harness-setup.js'); let s = fs.readFileSync(f, 'utf8');
  s = anchored(s, 'const YOUNG_MS = 15 * 1000;', 'const YOUNG_MS = 4 * 1000;', 'a shorter youth'); s = anchored(s, "versionOf = (id, p, o) => require('./program-version.js').lineOf(id, p, o),", "versionOf = async () => '9.9.1',", 'the stand-in\'s version'); fs.writeFileSync(f, s); }
const env = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN, PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'OPENCODE_CMD']) delete env[k];
standInsOnly({ names: ['opencode'], searchPath: env.PATH, roots: [ROOT] });   // before anything is started: no real program of that name in reach, else red by name and the end
await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
const [PORT, CDP] = await freePorts(2), origin = `http://127.0.0.1:${PORT}`;
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env }), up = await hub.ready({ ms: 90000, path: '/api/jobs' });
ok(up === true, 'the hub of the copy answers', up ? undefined : hub.log().slice(-800)); if (!up) report();
const installs = async () => (await (await fetch(`${origin}/api/backend-status?only=installs`)).json()).opencode || null;
const hubSays = async (want, looks = 120) => { let v = null; for (let i = 0; i < looks; i++) { v = await installs(); if (want(v)) return { v }; await sleep(250); } return null; };

chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'],
  { suite: 'test-opencode-row-chrome', polls: 120, everyMs: 250, wait: 'browser', env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const errors = [];
async function page(width, height, { phone = false } = {}) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(), cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'zh'); localStorage.setItem('theme', 'dark'); } catch { }` });
  const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 700)); return r.result?.result?.value; };
  const until = async (x, looks = 240) => { for (let i = 0; i < looks; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
  const still = stillPresser({ evalJs: ev, cdp });   // a person's press: the target stands still, under its own point, and the press is seen to land on it
  const press = async (sel) => { await cdp('Page.bringToFront'); if (!await until(`!!(${sel})`, 120)) return false; await ev(`(() => { (${sel}).scrollIntoView({ block: 'nearest' }); return 1; })()`); return still('JS:' + sel, { timeoutMs: 6000 }); };
  const shot = async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await ev(`(() => { ${ROW}?.scrollIntoView({ block: 'center' }); return 1; })()`); await sleep(400); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `opencode-${name}.png`), Buffer.from(r.result.data, 'base64')); };
  const load = async () => { await cdp('Page.navigate', { url: origin + '/' }); return until('!!window.app && !!app.sidebar && typeof app._showAgentsFor === "function" && !document.getElementById("loading-screen")', 900); };
  /** Manage agents, opened anew → its row's words, its buttons, what stands under it, and whether any of its words leaves the page */
  const agents = async (want = null) => { await ev(`(() => { app._showAgentsFor(null, { forceModal: true }); return 1; })()`); return until(`(() => { const r = ${ROW}; if (!r) return null; const s = ${SEEN}; return ${want ? `(${want})(s)` : 'true'} ? s : null; })()`, 400); };
  return { ev, until, press, shot, load, agents };
}
const ROW = `[...document.querySelectorAll('.ob-backend[data-program="opencode"]')].find((r) => r.getClientRects().length > 0)`, BTN = (act) => `${ROW}?.querySelector('[data-act="${act}"]')`, RECHECK = `${ROW}?.querySelector('.cli-recheck')`;
const SEEN = `(() => { const r = ${ROW}, under = []; for (let e = r.nextElementSibling; e && !e.classList.contains('ob-backend'); e = e.nextElementSibling) under.push(e.className); const box = document.createRange(); box.selectNodeContents(r); return { text: r.textContent.replace(/\\s+/g, ' '), acts: [...r.querySelectorAll('.agent-actions button')].map((b) => b.textContent.trim()), under, below: (() => { const a = r.querySelector('.agent-actions').getBoundingClientRect(), w = r.querySelector('.ob-backend-id').getBoundingClientRect(); return a.top >= w.bottom - 1 && w.width > r.clientWidth * 0.8; })(), wide: [...box.getClientRects()].some((q) => q.right > innerWidth + 0.5 || q.left < -0.5) }; })()`;
const TERMS = `[...app.wm.windows.values()].filter((w) => w.type === 'terminal')`, DIALOG = `[...document.querySelectorAll('.dialog-overlay:not([id])')].reverse().find((o) => o.querySelector('.dialog-footer .btn-create'))`;
const has = (s, ...words) => !!s && words.every((w) => s.text.includes(w) || s.acts.includes(w));

console.log('① not here');
const A = await page(1280, 860); ok(!!await A.load(), 'a page of the hub stands');
await A.ev(`(() => { const f = window.fetch; window.__bare = true; window.fetch = async (u, o) => { const r = await f(u, o); if (!window.__bare || !String(u).startsWith('/api/backend-status') || String(u).includes('only=')) return r; const d = await r.json(); if (d.opencode) d.opencode.setup = { ...d.opencode.setup, install: null }; return new Response(JSON.stringify(d), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return 1; })()`);
const bare = await A.agents(); ok(has(bare, 'OpenCode', '未安装', '如何安装') && !bare.acts.includes('安装'), '① with no command known the row stands, with the vendor\'s page in the button\'s place', bare); await A.shot('no-command');
await A.ev('(() => { window.__bare = false; return 1; })()'); const absent = await A.agents(`(s) => s.acts.includes('安装')`);
ok(has(absent, 'OpenCode', '未安装', '安装', '（登录 shell）找不到') && !absent.below && !absent.text.includes('未登录') && absent.under.length === 0 && !absent.wide, '① as it ships it can be installed; nobody says «not logged in», and no accounts stand under it', absent); await A.shot('absent');
const tip = await A.ev(`${BTN('install')}?.title`); ok(tip === CMD && npmAsked().length === 0, '① its tip is the command that it will run, and nothing ran yet', { tip, asked: npmAsked() });

console.log('② being installed');
ok(await A.press(BTN('install')) && !!await A.until(`${TERMS}.length === 1`, 200), '② its button opens a terminal that a person sees');
const begun = await hubSays((v) => v && v.runs === true); ok(!!begun, '② the hub knows that an install stands', begun); await A.until(`${TERMS}[0].element.textContent.includes('fetching')`, 60); for (let i = 0; i < 60 && !npmAsked().length; i++) await sleep(150); ok(J(npmAsked()) === J([CMD]), '② that terminal ran exactly this command, once', npmAsked()); await A.shot('install-window');
const mine = await A.agents(); ok(has(mine, '正在终端窗口里安装', '装好了，重新检查') && !mine.acts.includes('安装') && !mine.text.includes('找不到'), '② the row says that it is being installed, and offers no second one; nothing beside it says that the shell does not find it', mine); await A.shot('installing');
const P = await page(390, 844, { phone: true }); ok(!!await P.load(), '② a phone'); const there = await P.agents(); ok(has(there, '正在终端窗口里安装') && !there.wide, '② the phone, that pressed nothing, says the same, and its words stay on the page', there); await P.shot('installing-phone');
await sleep(4500); const old = await installs(); ok(!!old && old.runs === true, '② past its youth it is known by who has the front of its terminal', old);

console.log('③ its window asks');
const shutAgents = async () => ok(await A.press(`document.querySelector('.window[data-form="agents-dialog-overlay"] .win-close')`) && !!await A.until(`!document.getElementById('agents-dialog-overlay')`, 100), 'the page is closed again'); await shutAgents();
const CLOSE = `${TERMS}[0].element.querySelector('.win-close')`; await A.press(CLOSE); const asks = await A.until(`${DIALOG}?.textContent`, 100);
const no = await A.ev(`${DIALOG}?.querySelector('.btn-cancel').textContent`);
ok(!!asks && asks.includes('停止安装？') && asks.includes('OpenCode 还在这个窗口里安装') && no === '继续安装', '③ its ✕ asks before it stops the install, and its other button says that it goes on', { asks, no }); await A.shot('close-asks');
await A.press(`${DIALOG}.querySelector('.btn-cancel')`); await A.until(`!${DIALOG}`, 60); const kept = [await A.ev(`${TERMS}.length`), await installs()]; ok(kept[0] === 1 && !!kept[1] && kept[1].runs === true, '③ a no keeps the window and the install', kept);

console.log('④ it fails');
word('fail'); ok(!!await hubSays((v) => v && v.runs === false), '④ the hub hears that its command is over');
const lost = await A.agents(); ok(has(lost, '还没找到', '最后几行', '重新安装', '如何安装') && lost.acts.length > 2 && lost.below, '④ the row says where to look, and offers it once more; its buttons, more than two, stand under the words', lost); await A.shot('not-found');

console.log('⑤ it works');
ok(await A.press(BTN('install')) && !!await hubSays((v) => v && v.runs === true), '⑤ once more');
await A.ev(`(() => { app.wm.focusWindow(${TERMS}[0].id); return 1; })()`); await A.press(CLOSE); const first = await A.until(`${TERMS}.length === 1`, 100); ok(!!first && !await A.ev(`!!${DIALOG}`) && (await installs()).runs === true, '⑤ the window of the one that failed closes at once, though the new one runs', first);
const told = await A.ev(`[...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent)`); ok(!told.some((x) => x.includes(zh['Closed the window — the terminal keeps running'])), '⑤ …and nothing says that its terminal keeps running: it ended with its window', told);
const B = await page(1280, 860); ok(!!await B.load() && !!await B.until(`${TERMS}.length === 1`, 600), '⑤ a second screen has the window of the one that runs'); await B.shot('second-screen');
await B.press(CLOSE); const shut = [!!await B.until(`${TERMS}.length === 0`, 200), !!await A.until(`${TERMS}.length === 0`, 600), await A.ev(`!!${DIALOG}`)], lives = await installs(); await sleep(1500); const still = await installs();
ok(J(shut) === J([true, true, false]) && !!lives && lives.runs === true && !!still && still.runs === true, '⑤ that screen closes it: it goes on both, nobody is asked, and its install lives on', { shut, lives, still });
const away = await A.agents(); ok(has(away, '正在终端窗口里安装', '显示终端') && await A.press(BTN('show')) && !!await A.until(`${TERMS}.length === 1`, 200), '⑤ …and from its row the terminal is shown again', away);
word('ok'); ok(!!await hubSays((v) => v && v.runs === false) && fs.existsSync(path.join(BIN, 'opencode')), '⑤ its command is over, and the program lies there');
await A.agents(); await A.press(RECHECK); const here = await A.until(`(() => { const r = ${ROW}; const s = r && ${SEEN}; return s && s.text.includes('已安装') ? s : null; })()`, 200);
ok(has(here, '9.9.1', '自己保管登录', '在终端里登录', '更新', '重新检查') && here.under.length === 0 && !here.acts.includes('安装'), '⑤ installed: its version, what cannot be seen, its own sign-in, «Update» and a look anew', here); ok(J(npmAsked()) === J([CMD, CMD]), '⑤ npm was asked twice in all, by the two presses, each time for this alone', npmAsked()); await A.shot('here');
const pHere = await P.agents(`(s) => s.text.includes('已安装')`); ok(has(pHere, '自己保管登录') && !pHere.wide, '⑤ the phone the same', pHere); await P.shot('here-phone');
await shutAgents();

console.log('⑥ its sign-in');
await A.agents(); const terms = await A.ev(`${TERMS}.length`); await A.press(BTN('signin')); const words = await A.until(`${DIALOG}?.textContent`, 100); ok(!!words && words.includes('“OpenAI”和“Claude Agent”') && words.includes('ChatGPT 和 Claude 订阅请只在它们自己的程序里登录') && await A.ev(`${TERMS}.length`) === terms && !fs.existsSync(RAN), '⑥ one sentence stands before it, and no terminal was opened yet', words); await A.shot('sign-in');
await A.press(`${DIALOG}.querySelector('.btn-create')`); let ran = ''; for (let i = 0; i < 80 && !ran; i++) { await sleep(150); ran = fs.existsSync(RAN) ? fs.readFileSync(RAN, 'utf8').trim() : ''; } ok(ran === 'auth login --standalone', '⑥ then a terminal runs its own command', ran);

console.log('⑦ an old copy');
fs.rmSync(path.join(BIN, 'opencode')); fs.symlinkSync(pkgBin('opencode-ai'), path.join(BIN, 'opencode'));
const aged = await A.agents(`(s) => s.text.includes('旧版')`); ok(has(aged, '装的是旧版', `npm uninstall -g --prefix ${NPM} opencode-ai`, '如何安装') && !aged.acts.includes('更新') && !aged.acts.includes('安装') && aged.acts.length > 2 && aged.below, '⑦ it says what to do first, and has no «Update» and no «Install», which npm would refuse beside it; its buttons stand under the words', aged); await A.shot('old-copy');
const pAged = await P.agents(`(s) => s.text.includes('旧版')`); ok(has(pAged, `npm uninstall -g --prefix ${NPM} opencode-ai`) && !pAged.wide, '⑦ the phone the same: the long command breaks, and stays on the page', pAged); await P.shot('old-copy-phone');
ok(errors.length === 0, 'no page threw', errors.slice(0, 3));
report();
