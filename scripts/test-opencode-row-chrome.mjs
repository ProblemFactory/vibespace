#!/usr/bin/env node
// lane bl-design (row B-6631, 主开发 r19485 / r19490): OPENCODE'S ROW IN MANAGE AGENTS, AS A PERSON MEETS IT. A hub of a copy of this tree on scratch folders, whose login shell is a
// scratch one, a desktop and a phone in headless Chrome. The install runs the very command that ships, and meets the suite's own `npm`: a
// script that knows this one command, waits for a word and then fails, or lays a stand-in under the program's name into a scratch npm folder: nothing is fetched, no real program is started.
//   ① not here: its card stands with the one button that installs it, and nothing ran yet; with no command known the vendor's page stands in the button's place. No accounts under it, no «not logged in»
//   ② Install pressed: a terminal that a person sees, that runs the command that ships; the card says that it is being installed, on this page, on the phone, and on the page that was loaded again
//   ③ the ✕ of that terminal asks, and a no keeps it and its install   ④ it fails: the card says so and leads to that terminal, and offers it once more
//   ⑤ once more: the terminal of the one that failed closes at once; a second screen closes the window of the one that runs, its install lives on, and its card shows the terminal again. It works: the card has its version, and
//     its «…» says what cannot be seen, and has «Update»
//   ⑥ its sign-in, in the «…»: one sentence first, then its own command in a terminal   ⑦ an old copy: what to do first stands on the card, and no «Update» anywhere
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
  const press = async (sel) => { await cdp('Page.bringToFront'); await until(`!document.querySelector('.agents-strut')`, 200); if (!await until(`!!(${sel})`, 120)) return false;   // (Manage agents is not being drawn anew: its new block takes the old one's place in one step, and the target of a press would be the one that went)
    // …nor is it about to be: the target is the same one a quarter of a second later. (Opened while it stands open the page is drawn once more, in 30 to 170 ms, and a press that fell in between was called a miss: it lands on the new button of the same name, and does what that says)
    for (let i = 0; i < 20; i++) { await ev(`(() => { window.__held = ${sel}; return 1; })()`); await sleep(250); if (await ev(`!!window.__held && window.__held === (${sel}) && !document.querySelector('.agents-strut')`).catch(() => false)) break; }
    await ev(`(() => { (${sel}).scrollIntoView({ block: 'nearest' }); return 1; })()`); return still('JS:' + sel, { timeoutMs: 6000 }); };
  const shot = async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await ev(`(() => { ${ROW}?.scrollIntoView({ block: 'center' }); return 1; })()`); await sleep(400); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `opencode-${name}.png`), Buffer.from(r.result.data, 'base64')); };
  const load = async () => { await cdp('Page.navigate', { url: origin + '/' }); return until('!!window.app && !!app.sidebar && typeof app._showAgentsFor === "function" && !document.getElementById("loading-screen")', 900); };
  /** Manage agents, opened anew → its card's words, its buttons, what stands under it, and whether any of its words leaves the page */
  const agents = async (want = null) => { await ev(`(() => { window.__before = ${ROW} || null; app._showAgentsFor(null, { forceModal: true }); return 1; })()`); await until(`(!window.__before || !window.__before.isConnected) && !document.querySelector('.agents-strut')`, 100);   // (the card that this opening draws, not the one that stood there)
    return until(`(() => { const r = ${ROW}; if (!r) return null; const s = ${SEEN}; return ${want ? `(${want})(s)` : 'true'} ? s : null; })()`, 400); };
  /** the card's «…», opened by a press and shut again → what its head says, and its lines; or, with \`go\`, that line pressed */
  const LINES = `[...document.querySelectorAll('.context-menu.row-more-menu .context-menu-item')].filter((x) => x.getClientRects().length > 0)`;
  const more = async (go = null) => { if (!await press(`${ROW}?.querySelector('.prog-more')`) || !await until(`${LINES}.length > 0`, 100)) return null; const m = await ev(`(() => { const its = ${LINES}, menu = its[0].closest('.context-menu'); return { head: [...menu.querySelectorAll('.row-head-line')].map((x) => x.textContent), items: its.map((x) => x.textContent.trim()) }; })()`);
    if (go) return press(`${LINES}.find((x) => x.textContent.trim() === ${J(go)})`); await ev(`(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); document.querySelectorAll('.context-menu.row-more-menu').forEach((x) => x.remove()); return 1; })()`); return m; };
  return { ev, until, press, shot, load, agents, more };
}
const ROW = `[...document.querySelectorAll('.prog-card[data-program="opencode"]')].find((r) => r.getClientRects().length > 0)`, INSTALL = `${ROW}?.querySelector('.prog-acts .prog-install')`, BTN = (word) => `[...(${ROW}?.querySelectorAll('button') || [])].find((b) => b.getClientRects().length > 0 && b.textContent.trim() === ${J(word)})`;
const SEEN = `(() => { const r = ${ROW}, box = document.createRange(); box.selectNodeContents(r); return { text: r.innerText.replace(/\\s+/g, ' ').trim(), acts: [...r.querySelectorAll('button:not(.prog-more)')].filter((b) => b.getClientRects().length > 0).map((b) => b.textContent.trim() || b.getAttribute('aria-label') || b.title), rows: r.querySelectorAll('.acct-key-row').length, wide: [...box.getClientRects()].some((q) => q.width > 0 && (q.right > innerWidth + 0.5 || q.left < -0.5)) }; })()`;
const TERMS = `[...app.wm.windows.values()].filter((w) => w.type === 'terminal')`, DIALOG = `[...document.querySelectorAll('.dialog-overlay:not([id])')].reverse().find((o) => o.querySelector('.dialog-footer .btn-create'))`;
const has = (s, ...words) => !!s && words.every((w) => s.text.includes(w) || s.acts.includes(w));

console.log('① not here');
const A = await page(1280, 860); ok(!!await A.load(), 'a page of the hub stands');
await A.ev(`(() => { const f = window.fetch; window.__bare = true; window.fetch = async (u, o) => { const r = await f(u, o); if (!window.__bare || !String(u).startsWith('/api/backend-status') || String(u).includes('only=')) return r; const d = await r.json(); if (d.opencode) d.opencode.setup = { ...d.opencode.setup, install: null }; return new Response(JSON.stringify(d), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return 1; })()`);
const bare = await A.agents(); ok(has(bare, 'OpenCode', '如何安装') && !bare.acts.includes('安装') && !bare.wide, '① with no command known the card stands, with the vendor\'s page in the button\'s place', bare); await A.shot('no-command');
await A.ev('(() => { window.__bare = false; return 1; })()'); const absent = await A.agents(`(s) => s.acts.includes('安装')`);
ok(has(absent, 'OpenCode', '安装') && !absent.text.includes('未登录') && absent.rows === 0 && !absent.wide, '① as it ships it can be installed; nobody says «not logged in», and no accounts stand under it', absent); await A.shot('absent');
const tip = await A.ev(`${INSTALL}?.title`); ok(/^在 .+ 上安装 OpenCode$/.test(tip || '') && npmAsked().length === 0, '① its tip says what will be installed, and where; nothing ran yet', { tip, asked: npmAsked() });

console.log('② being installed');
ok(await A.press(INSTALL) && !!await A.until(`${TERMS}.length === 1`, 200), '② its button opens a terminal that a person sees');
const begun = await hubSays((v) => v && v.runs === true); ok(!!begun, '② the hub knows that an install stands', begun); await A.until(`${TERMS}[0].element.textContent.includes('fetching')`, 60); for (let i = 0; i < 60 && !npmAsked().length; i++) await sleep(150); ok(J(npmAsked()) === J([CMD]), '② that terminal ran exactly this command, once', npmAsked()); await A.shot('install-window');
const mine = await A.agents(); ok(has(mine, '正在安装', '显示终端') && !mine.acts.includes('安装') && !mine.text.includes('找不到'), '② the card says that it is being installed, and offers no second one; nothing beside it says that the shell does not find it', mine); await A.shot('installing');
const P = await page(390, 844, { phone: true }); ok(!!await P.load(), '② a phone'); const there = await P.agents(); ok(has(there, '正在安装', '显示终端') && !there.wide, '② the phone, that pressed nothing, says the same, and its words stay on the page', there); await P.shot('installing-phone');
await sleep(4500); const old = await installs(); ok(!!old && old.runs === true, '② past its youth it is known by who has the front of its terminal', old);

console.log('③ its window asks');
const shutAgents = async () => ok(await A.press(`document.querySelector('.window[data-form="agents-dialog-overlay"] .win-close')`) && !!await A.until(`!document.getElementById('agents-dialog-overlay')`, 100), 'the page is closed again'); await shutAgents();
const CLOSE = `${TERMS}[0].element.querySelector('.win-close')`; await A.press(CLOSE); const asks = await A.until(`${DIALOG}?.textContent`, 100);
const no = await A.ev(`${DIALOG}?.querySelector('.btn-cancel').textContent`);
ok(!!asks && asks.includes('停止安装？') && asks.includes('OpenCode 还在这个窗口里安装') && no === '继续安装', '③ its ✕ asks before it stops the install, and its other button says that it goes on', { asks, no }); await A.shot('close-asks');
await A.press(`${DIALOG}.querySelector('.btn-cancel')`); await A.until(`!${DIALOG}`, 60); const kept = [await A.ev(`${TERMS}.length`), await installs()]; ok(kept[0] === 1 && !!kept[1] && kept[1].runs === true, '③ a no keeps the window and the install', kept);

console.log('④ it fails');
word('fail'); ok(!!await hubSays((v) => v && v.runs === false), '④ the hub hears that its command is over');
const lost = await A.agents(), why = await A.more(); ok(has(lost, '还没找到', '显示终端', '重新安装', '如何安装') && !!why && why.head.some((x) => x.includes('最后几行')), '④ the card says that it is not found, leads to that terminal and offers it once more; its «…» says where to look', { lost, why }); await A.shot('not-found');

console.log('⑤ it works');
ok(await A.press(BTN('重新安装')) && !!await hubSays((v) => v && v.runs === true), '⑤ once more');
await A.ev(`(() => { app.wm.focusWindow(${TERMS}[0].id); return 1; })()`); await A.press(CLOSE); const first = await A.until(`${TERMS}.length === 1`, 100); ok(!!first && !await A.ev(`!!${DIALOG}`) && (await installs()).runs === true, '⑤ the window of the one that failed closes at once, though the new one runs', first);
const told = await A.ev(`[...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent)`); ok(!told.some((x) => x.includes(zh['Closed the window — the terminal keeps running'])), '⑤ …and nothing says that its terminal keeps running: it ended with its window', told);
const B = await page(1280, 860); ok(!!await B.load() && !!await B.until(`${TERMS}.length === 1`, 600), '⑤ a second screen has the window of the one that runs'); await B.shot('second-screen');
await B.press(CLOSE); const shut = [!!await B.until(`${TERMS}.length === 0`, 200), !!await A.until(`${TERMS}.length === 0`, 600), await A.ev(`!!${DIALOG}`)], lives = await installs(); await sleep(1500); const still = await installs();
ok(J(shut) === J([true, true, false]) && !!lives && lives.runs === true && !!still && still.runs === true, '⑤ that screen closes it: it goes on both, nobody is asked, and its install lives on', { shut, lives, still });
const away = await A.agents(); ok(has(away, '正在安装', '显示终端') && await A.press(BTN('显示终端')) && !!await A.until(`${TERMS}.length === 1`, 200), '⑤ …and from its card the terminal is shown again', away);
word('ok'); ok(!!await hubSays((v) => v && v.runs === false) && fs.existsSync(path.join(BIN, 'opencode')), '⑤ its command is over, and the program lies there');
await A.agents(); await A.more('重新检查'); const here = await A.until(`(() => { const r = ${ROW}; const s = r && ${SEEN}; return s && s.text.includes('9.9.1') ? s : null; })()`, 200), hereMore = await A.more();
ok(has(here, '9.9.1') && here.rows === 0 && !here.acts.includes('安装') && !here.text.includes('未登录') && !!hereMore && hereMore.head.some((x) => x.includes('自己保管登录')) && ['在终端里登录', '更新', '重新检查'].every((w) => hereMore.items.some((x) => x.includes(w))), '⑤ installed: its version on the card; in its «…» what cannot be seen, its own sign-in, «Update» and a look anew', { here, hereMore }); ok(J(npmAsked()) === J([CMD, CMD]), '⑤ npm was asked twice in all, by the two presses, each time for this alone', npmAsked()); await A.shot('here');
const pHere = await P.agents(`(s) => s.text.includes('9.9.1')`); ok(!!pHere && !pHere.wide, '⑤ the phone the same', pHere); await P.shot('here-phone');
await shutAgents();

console.log('⑥ its sign-in');
await A.agents(); const terms = await A.ev(`${TERMS}.length`); const SIGN = ((hereMore || {}).items || []).find((x) => x.startsWith('在终端里登录')); await A.more(SIGN); const words = await A.until(`${DIALOG}?.textContent`, 100); ok(!!words && words.includes('“OpenAI”和“Claude Agent”') && words.includes('ChatGPT 和 Claude 订阅请只在它们自己的程序里登录') && await A.ev(`${TERMS}.length`) === terms && !fs.existsSync(RAN), '⑥ one sentence stands before it, and no terminal was opened yet', words); await A.shot('sign-in');
await A.press(`${DIALOG}.querySelector('.btn-create')`); let ran = ''; for (let i = 0; i < 80 && !ran; i++) { await sleep(150); ran = fs.existsSync(RAN) ? fs.readFileSync(RAN, 'utf8').trim() : ''; } ok(ran === 'auth login --standalone', '⑥ then a terminal runs its own command', ran);

console.log('⑦ an old copy');
fs.rmSync(path.join(BIN, 'opencode')); fs.symlinkSync(pkgBin('opencode-ai'), path.join(BIN, 'opencode'));
const aged = await A.agents(`(s) => s.text.includes('旧版')`), agedMore = await A.more(); ok(has(aged, '装的是旧版', `npm uninstall -g --prefix ${NPM} opencode-ai`, '如何安装') && !aged.acts.includes('安装') && !!agedMore && ![...aged.acts, ...agedMore.items].some((x) => x.includes('更新')), '⑦ the card itself says what to do first, and neither it nor its «…» has an «Update» or an «Install», which npm would refuse beside it', { aged, agedMore }); await A.shot('old-copy');
const pAged = await P.agents(`(s) => s.text.includes('旧版')`); ok(has(pAged, `npm uninstall -g --prefix ${NPM} opencode-ai`) && !pAged.wide, '⑦ the phone the same: the long command breaks, and stays on the page', pAged); await P.shot('old-copy-phone');
ok(errors.length === 0, 'no page threw', errors.slice(0, 3));
report();
