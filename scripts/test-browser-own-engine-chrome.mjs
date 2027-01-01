#!/usr/bin/env node
// test-browser-own-engine-chrome — row B-e523 (主开发 r18545 / r18548): A CONVERSATION's OWN BROWSER SAYS WHICH ENGINE IT RUNS, and an older conversation goes to the default engine. In real pages: a throwaway hub in a
// git worktree (own data/, a scratch HOME) with an engine PLUGIN (scripts/fixtures/engine-plugin: its program answers `--version` and nothing more), the shipped `vibespace-browser` under each conversation's own
// environment, headless chrome over raw CDP. Stand-ins: `claude` (a process that waits), the driver (scripts/fixtures/fake-agent-browser.mjs, its two addresses answered here: a stream of one picture, and a socket
// that says which browser it is). No real driver, no real engine, no vendor. The verdicts and the reds are test-browser-own-engine's.
//   ① Chrome is the default: the live view's bar and the panel's rows name Chrome and the version that runs, at a desk in English and on a phone in Chinese
//   ② the default is the engine now: both rows say at once what that means for them, the live view keeps its name and says why in the hover; nothing is restarted
//   ③ the person's press on the one that may hold sign-ins, while it runs: one question, its row says when, nothing is restarted; the line under the setting counts the older ones that are left, and its press moves them
//   ④ their next commands: both run the engine, the sign-ins stand, each agent is told once, a helper of its own browser too; the live view and the rows name the engine
//   ⑤ the plugin is turned off: the next command is refused by name, the row says why, and its press gives the conversation its browser back; the plugin is on again: it stays on what the person picked, and says so
//   ⑥ a folder that an older version wrote, and nobody noted which engine that was: nothing is started, its row has two presses, and the one that is taken says that it goes one way
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width.
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { writeFakeAgentBrowser } from './fixtures/fake-agent-browser.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { WebSocket, WebSocketServer } = require('ws'), BB = require('../src/browser-builds.js');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker({ whole: true }), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify, all = (xs) => xs.every((x) => x === true);
const until = async (fn, ms = 15000, step = 100) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null;

const TMP = scratchDir('stmp-own-engine-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT, STREAM_PORT, SAYS_PORT] = await freePorts(4);
const root = mintRoot('own-engine-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), STATE = path.join(root, 'ab-state'), chromeHome = path.join(root, 'chrome-home'), WORK = path.join(home, 'work');
const CHROME_IS = '153.0.7990.11', ENGINE_IS = '154.0.8012.20', EID = 'vibespace.custom-browser', NAME = 'Harbor Browser', ENGINE = 'plugin:' + EID;
for (const d of [bin, chromeHome, WORK, path.join(home, '.claude'), path.join(home, '.config'), path.join(home, '.vibespace'), path.join(home, BB.BUILDS_REL, 'chrome-' + CHROME_IS)]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(home, BB.BUILDS_REL, 'chrome-' + CHROME_IS, 'chrome'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });

// ── the stand-ins: an agent that waits; the driver, with its two addresses answered here ──
const CLI_TMP = path.join(root, 'cli-tmp'); fs.mkdirSync(CLI_TMP, { mode: 0o700 });   // the shipped CLI's own run folder lies there (B-2241)
const PIDS = path.join(root, 'agents'), sys = (o) => J({ type: 'system', ...o });
fs.writeFileSync(path.join(bin, 'claude'), `#!/bin/sh
case " $* " in *" --version "*) echo "2.1.312 (Claude Code) stand-in"; exit 0;; *" --output-format "*) sleep 1; printf '%s\\n' '${sys({ subtype: 'init', session_id: '55555555-0000-4000-8000-0000000e5231', cwd: WORK, model: 'claude-sonnet-4-5', apiKeySource: 'none', tools: [], mcp_servers: [] })}';; esac
echo "$CLAUDE_WEBUI_SESSION_ID $$" >> '${PIDS}'
exec sleep 900
`, { mode: 0o755 });
const fake = writeFakeAgentBrowser(path.join(root, 'driver'), STATE);
fs.writeFileSync(path.join(bin, 'agent-browser'), `#!${process.execPath}
const [a, b] = process.argv.slice(2).filter((x) => x !== '--pin-tab'), say = (data) => { process.stdout.write(JSON.stringify({ success: true, data }) + '\\n'); process.exit(0); };
if (a === 'stream' && b === 'status') say({ connected: true, enabled: true, port: ${STREAM_PORT}, screencasting: false });
if (a === 'get' && b === 'cdp-url') say({ cdpUrl: 'ws://127.0.0.1:${SAYS_PORT}/devtools/browser/' + process.env.AGENT_BROWSER_NAMESPACE });
require(${J(fake.bin)});
`, { mode: 0o755 });
const launches = (key) => fake.launches().filter((x) => x.ns === 'vs-' + key), runs = (key) => { const l = launches(key).at(-1); return !l ? null : (l.config && l.config.executablePath) || l.exe ? 'the engine' : 'Chrome'; };
/** the socket of a running browser: it says which one it is, by what the driver launched there last */
const says = new WebSocketServer({ port: SAYS_PORT, host: '127.0.0.1' });
says.on('connection', (ws, req) => ws.on('message', (d) => {
  const m = JSON.parse(d), engine = runs(String(req.url).split('/').at(-1).slice(3)) === 'the engine', product = 'Chrome/' + (engine ? ENGINE_IS : CHROME_IS);
  const result = m.method === 'Browser.getVersion' ? { protocolVersion: '1.3', product, userAgent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) ${product} Safari/537.36` } : m.method === 'Target.getTargets' ? { targetInfos: [] } : m.method.startsWith('Target.set') ? {} : null;
  ws.send(J({ id: m.id, ...(m.sessionId ? { sessionId: m.sessionId } : {}), ...(result ? { result } : { error: { code: -32601, message: `'${m.method}' wasn't found` } }) }));
}));
/** the stream of the live view: one picture, twice a second */
const FIX = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/browser-stream/session-0.32.0.json'), 'utf8')).server_to_client, PAGE = 'https://flights.example.com/';
const stream = new WebSocketServer({ port: STREAM_PORT, host: '127.0.0.1' });
stream.on('connection', (ws) => { ws.send(J(FIX.status)); ws.send(J({ type: 'tabs', timestamp: Date.now(), tabs: [{ tabId: 't1', title: 'Flights to Lisbon', url: PAGE, active: true, type: 'page', label: null }] })); ws.send(J({ type: 'url', url: PAGE, timestamp: Date.now() })); });
const drawing = setInterval(() => { for (const c of stream.clients) if (c.readyState === 1) c.send(J({ ...FIX.frame, metadata: { ...FIX.frame.metadata, timestamp: Date.now() } })); }, 500);

// ── the hub, its engine plugin, the browser of the pages ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(path.join(wt, f))} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const PLUGIN = path.join(wt, 'data/plugins', EID), KERNEL = path.join(wt, 'data/plugins-state', EID, 'kernel', `${process.platform}-${process.arch}`, 'chrome');
for (const d of [PLUGIN, path.dirname(KERNEL)]) fs.mkdirSync(d, { recursive: true });
fs.copyFileSync(path.join(repo, 'scripts/fixtures/engine-plugin/server.js'), path.join(PLUGIN, 'server.js'));
fs.writeFileSync(path.join(PLUGIN, 'vibespace-plugin.json'), J({ ...JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/engine-plugin/vibespace-plugin.json'), 'utf8')), label: NAME }));
fs.writeFileSync(KERNEL, `#!/bin/sh\necho "Chromium ${ENGINE_IS}"\n`, { mode: 0o755 });
fs.writeFileSync(path.join(wt, 'data/settings.json'), J({ 'browser.autoBindLiveView': false }));
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: home, PATH: `${bin}:${process.env.PATH}`, CLAUDE_CMD: path.join(bin, 'claude'), FAKE_AB_STATE: STATE, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; clearInterval(drawing); for (const s of [says, stream]) { try { for (const c of s.clients) c.terminate(); s.close(); } catch { } } try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
if (!(await hub.ready())) { console.error('✗ ' + hub.notReady); process.exit(1); }
const api = async (method, p, body) => { const r = await fetch(hub.url(p), { method, headers: body === undefined ? {} : { 'Content-Type': 'application/json', 'sec-fetch-site': 'same-origin' }, body: body === undefined ? undefined : J(body) }); let json = null; try { json = await r.json(); } catch { } return { status: r.status, json }; };
const setting = (key, value) => api('PATCH', '/api/settings', { [key]: value }), plugin = (enabled) => api('POST', `/api/plugins/manifests/${EID}/enabled`, { enabled, trusted: true });
const rowOf = async (key) => ((await api('GET', '/api/browser/profiles')).json?.ephemerals || []).find((e) => e.browserKey === key) || null;

// ── a page: a browser context of its own, so its language is its own ──
const speak = async (url) => {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  return (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(J({ id, method, params })); });
};
const version = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json()).webSocketDebuggerUrl, 30000, 250);
if (!version) { console.error('✗ chrome never answered on its port'); process.exit(1); }
const browser = await speak(version);
const ROW = (id) => `document.querySelector('.bprof-ephemeral-browser[data-profile-id="${id}"]')`, LIVE = `[...app.wm.windows.values()].find((w) => w.type === 'browser-live' && w._browserLive)`;
const tab = async (lang, width, height, mobile) => {
  const { browserContextId } = await browser('Target.createBrowserContext'), { targetId } = await browser('Target.createTarget', { url: 'about:blank', browserContextId });
  const cdp = await speak(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${targetId}`);
  const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
  const press = realClicker({ evalJs: ev, cdp }), t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: hub.url('/') }); await sleep(300);
  await ev(`(localStorage.setItem('vibespace.lang', ${J(lang)}), window.__before = true)`); await cdp('Page.reload');
  const up = await until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen')`), 40000, 250);
  // Two pages of one person share their desktop: a window closed in one closes in the other. Here each shows what the suite opens in it, so none of them says what stands on its desktop
  await ev(`((ws) => { const send = ws.send.bind(ws); ws.send = (m) => (m && m.type === 'layout-sync' ? false : send(m)); return true; })(app.ws)`);
  const p = {
    t, ev, press, up: !!up, front: () => cdp('Page.bringToFront'),
    reveal: () => ev(`([...app.wm.windows.keys()].forEach((id) => app.wm.revealWindow(id)), true)`),
    only: (what) => ev(`([...app.wm.windows.keys()].forEach((id) => app.wm.closeWindow(id)), ${what}, true)`),
    panel: async (id) => { await p.only('app.openBrowserProfiles()'); await p.reveal(); return !!(await until(() => ev(`!!${ROW(id)} && ${ROW(id)}.getClientRects().length > 0`), 15000)); },
    /** a conversation's row as a person reads it: its name, the engine with what is said below it, the presses for its engine, and whether all of it lies inside the page */
    row: (id) => ev(`(() => { const r = ${ROW(id)}; if (!r) return null; const c = r.querySelector('.bprof-conv'), under = c.querySelector('.bprof-own-next, .bprof-own-cannot'), seen = (x) => x.getClientRects().length > 0;
      return { name: r.querySelector('.bprof-label').textContent, engine: [...c.childNodes].filter((x) => x !== under && x.nodeName !== 'BUTTON').map((x) => x.textContent).join('').trim(), says: under && seen(under) ? under.textContent : '', acts: [...r.querySelectorAll('button.bprof-own-engine')].filter((b) => seen(b) && !b.disabled).map((b) => b.textContent), inside: [r, ...r.querySelectorAll('button, div, span')].every((x) => !seen(x) || (x.getBoundingClientRect().right <= innerWidth + 1 && x.getBoundingClientRect().left >= -1)) }; })()`),
    /** …once it is so; else what it is */
    reads: async (id, engine, says, act = null) => { const is = (r) => !!r && r.engine === engine && r.says === says && r.inside && J(r.acts) === J(act ? [act] : []), got = await until(async () => { const r = await p.row(id); return is(r) ? r : null; }, 12000); return got ? true : { want: { engine, says, act }, got: await p.row(id) }; },
    act: (id, words) => until(() => press(`([...(${ROW(id)}?.querySelectorAll('button') || [])].find((b) => b.textContent === ${J(words)}))`), 8000),
    asked: () => until(() => ev(`(() => { const d = [...document.querySelectorAll('.dialog-overlay')].filter((x) => x.getClientRects().length > 0).at(-1); return d ? { text: d.textContent, ok: [...d.querySelectorAll('button')].map((b) => b.textContent) } : null; })()`), 8000),
    // (a question that removes something keeps its button off for a second)
    say: (words) => until(() => press(`([...document.querySelectorAll('.dialog-overlay button')].find((b) => b.getClientRects().length > 0 && !b.disabled && b.textContent === ${J(words)}))`), 8000),
    live: async (sid) => { await p.only(`app.openBrowserLive({ sessionId: ${J(sid)} })`); await p.reveal(); return !!(await until(() => ev(`(() => { const w = ${LIVE}; return !!w && w._browserLive.state().frames >= 1; })()`), 20000)); },
    /** the name in the live view's bar, or behind its «⋯» where the bar is too narrow, and its hover */
    bar: () => ev(`(() => { const w = ${LIVE}, l = w && w._browserLive.el().querySelector('.browser-live-backend-label'); return l ? { name: l.textContent, seen: l.getClientRects().length > 0, tip: l.title } : null; })()`),
    named: async (name, tip) => { const is = (b) => !!b && b.name === name && (!tip || b.tip === tip), got = await until(async () => { const b = await p.bar(); return is(b) ? b : null; }, 12000); return got ? true : { want: { name, tip }, got: await p.bar() }; },
    more: async () => { const open = await until(() => press(`((${LIVE})._browserLive.el().querySelector('.browser-live-more'))`), 5000); return open ? ev(`[...document.querySelectorAll('.browser-live-more-menu .context-menu-caption')].map((x) => x.textContent)`) : null; },
    /** …closed again, as Escape closes it: else it stands over what is looked at next */
    less: async () => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); return until(() => ev(`!document.querySelector('.browser-live-more-menu')`), 5000); },
    shot: async (name) => { if (!SHOTS) return; await p.front(); await sleep(400); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}-${lang}-${width}.png`), Buffer.from(r.data, 'base64')); shots.push(`${name}-${lang}-${width}.png`); },
  };
  return p;
};

// ── a conversation and its agent's commands, by the shipped CLI under the conversation's own environment ──
const sock = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), frames = []; sock.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
const conversation = async (name, { wrote = null } = {}) => {   // `wrote`: the version that wrote its folder before its first command
  const reqId = `c-${++seq}`; sock.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: WORK, cols: 80, rows: 24, reqId, sessionName: name })); const made = await until(() => frames.find((m) => m.type === 'created' && m.reqId === reqId), 20000), sid = made && made.sessionId;
  const env = await until(() => { for (const l of fs.readFileSync(PIDS, 'utf8').split('\n')) { const [s, pid] = l.split(' '); if (s !== sid || !(Number(pid) > 1)) continue; const e = Object.fromEntries(fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').filter(Boolean).map((x) => [x.slice(0, x.indexOf('=')), x.slice(x.indexOf('=') + 1)])); if (e.VIBESPACE_SESSION_TOKEN) return e; } return null; }, 15000);
  const c = { sid, name, key: null, id: null, open: (more) => c.run(['open', PAGE], more), run: (args, more = {}) => new Promise((done) => { const k = spawn(process.execPath, [path.join(wt, 'data/bin/vibespace-browser'), ...args], { env: { ...env, ...more, FAKE_AB_STATE: STATE, TMPDIR: CLI_TMP }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = '', err = ''; k.stdout.on('data', (d) => { out += d; }); k.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => { try { k.kill('SIGKILL'); } catch { } }, 40000); k.on('close', (code) => { clearTimeout(t); done({ code, out: out.slice(0, 600), err: err.slice(0, 900), told: (err.match(/note: .*\[browser_engine\]/g) || []) }); }); }) };
  if (env && wrote) { const dir = path.join(wt, 'data/browser-profiles', String(env.AGENT_BROWSER_NAMESPACE).replace(/^vs-/, '')); fs.mkdirSync(path.join(dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(dir, 'Default', 'Cookies'), 'a sign-in'); fs.writeFileSync(path.join(dir, 'Last Version'), wrote); }
  c.first = env ? await c.open() : { code: null, err: 'its environment was not read' };
  const e = await until(async () => ((await api('GET', '/api/browser/profiles')).json?.ephemerals || []).find((x) => x.sessionId === sid), 8000); c.key = e && e.browserKey; c.id = e && e.profileId; c.dir = path.join(wt, 'data/browser-profiles', String(c.key));
  return c;
};
const stopped = async (c) => { await api('POST', `/api/browser/profiles/${c.id}/stop`, {}); return !!(await until(async () => { const r = await rowOf(c.key); return r && !r.live; }, 15000)); };

try {
  const on = await plugin(true), desk = await tab('en', 1280, 800, false), phone = await tab('zh', 390, 844, true), pages = [desk, phone], each = (fn) => Promise.all(pages.map(fn));
  const flights = await conversation('Book the flights'); fs.mkdirSync(path.join(flights.dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(flights.dir, 'Default', 'Cookies'), 'a sign-in'); fs.writeFileSync(path.join(flights.dir, 'Last Version'), CHROME_IS);
  const bank = await conversation('Check the bank'); fs.mkdirSync(path.join(bank.dir, 'Default'), { recursive: true }); fs.writeFileSync(path.join(bank.dir, 'Last Version'), CHROME_IS);
  await setting('browser.keepConversationBrowser', false); const look = await conversation('Look something up'); await setting('browser.keepConversationBrowser', true);
  const signIn = () => fs.existsSync(path.join(flights.dir, 'Default', 'Cookies')), counts = () => [flights, look].map((c) => launches(c.key).length);
  ok(on.status === 200 && pages.every((p) => p.up) && flights.first.code === 0 && look.first.code === 0 && J([runs(flights.key), runs(look.key)]) === J(['Chrome', 'Chrome']), 'the world stands: three conversations, each with its own browser on Chrome, an engine plugin that is on, and two pages', { on, up: pages.map((p) => p.up), flights: flights.first, look: look.first });

  console.log('① Chrome is the default');
  const tipOf = (p, engine, version, more) => p.t('Running: {engine} {version}', { engine, version }) + ' · ' + more;
  const l1 = await each((p) => p.live(flights.sid)), b1 = await each((p) => p.named('Chrome 153', tipOf(p, 'Chrome', CHROME_IS, p.t('Your default for new browsers')))); await each((p) => p.shot('live-chrome'));
  const m1 = await phone.bar(), folded = m1.seen ? null : await phone.more(), said1 = m1.seen || (folded || []).includes(phone.t("Your agent's browser: {name}", { name: 'Chrome 153' })); if (!m1.seen) { await phone.shot('live-chrome-more'); await phone.less(); }
  ok(all(l1) && all(b1) && (await desk.bar()).seen && said1, 'the live view names it by the browser\'s own word, «Chrome 153», whole in the hover; on the phone in the bar or behind its «⋯»', { l1, b1, m1, folded });
  const o1 = await each((p) => p.panel(flights.id)), r1 = await each(async (p) => [await p.reads(flights.id, 'Chrome 153', ''), await p.reads(look.id, 'Chrome 153', '')]); await each((p) => p.shot('panel-chrome'));
  ok(all(o1) && all(r1.flat()), 'so do both rows of the panel, with nothing more to say', { o1, r1 });

  // a helper of that conversation: a handle and a browser of its own, which keeps nothing
  const minted = await flights.run(['new-child']), handle = (/VIBESPACE_BROWSER=(\S+)/.exec(minted.out) || [])[1], asHelper = { VIBESPACE_BROWSER: handle }, h1 = handle ? await flights.open(asHelper) : minted, helper = { key: handle, id: ((await rowOf(handle)) || {}).profileId };
  ok(h1.code === 0 && !!helper.id && runs(handle) === 'Chrome', 'a helper has a browser of its own, on Chrome too', { minted, h1 });

  console.log('② the default is the engine now');
  const n0 = counts(); await setting('browser.defaultEngine', ENGINE);
  const stays = (p) => p.t('Your default is {engine}. This one stays: it may hold sign-ins', { engine: NAME }), moves = (p) => p.t('{engine} from its next start: it keeps nothing that could be lost', { engine: NAME }), use = (p) => p.t('Use {engine}…', { engine: NAME });
  const r2 = await each(async (p) => [await p.reads(flights.id, 'Chrome 153', stays(p), use(p)), await p.reads(look.id, 'Chrome 153', moves(p))]); await each((p) => p.shot('panel-default-moved'));
  ok(all(r2.flat()), 'both rows say at once what that means, in the pages that stood open: the one that may hold sign-ins stays and has the press; the other one goes at its next start', r2);
  const l2 = await each((p) => p.live(flights.sid)), b2 = await each((p) => p.named('Chrome 153', tipOf(p, 'Chrome', CHROME_IS, p.t('New browsers use {engine}; this one keeps its engine (Agent browser panel)', { engine: NAME }))));
  ok(all(l2) && all(b2) && J(counts()) === J(n0), 'the live view keeps its name and says why in the hover; no browser was started again', { b2, starts: [n0, counts()] });

  console.log('③ the press, while it runs');
  await each((p) => p.panel(flights.id)); const pressed = await desk.act(flights.id, use(desk)), q = await desk.asked(); await desk.shot('the-question');
  const yes = q && q.ok.find((x) => x === `Use ${NAME}`), did = yes ? await desk.say(yes) : null, later = (p) => p.t('{engine} from its next start', { engine: NAME });
  const r3 = await each((p) => p.reads(flights.id, 'Chrome 153', later(p))); await each((p) => p.shot('panel-asked'));
  ok(pressed === true && !!q && q.text.includes(NAME) && did === true && all(r3) && J(counts()) === J(n0) && (await rowOf(flights.key)).live === true, 'one question; then its row says when, in both pages, and its browser runs on as it was', { pressed, miss: desk.press.lastMiss, q, r3, starts: [n0, counts()] });

  const left = (p) => p.t('Older conversations that keep the engine they have: {n}. They may hold sign-ins.', { n: 1 }), forAll = (p) => p.t('Use {engine} for them too…', { engine: NAME }), older = (p) => p.ev(`(() => { const b = document.querySelector('.settings-engine-older'); if (!b || !b.getClientRects().length) return null; b.scrollIntoView({ block: 'center' }); const g = b.querySelector('button'), box = g && g.getBoundingClientRect(); return { words: b.querySelector('.settings-engine-older-words')?.textContent, press: g?.textContent, inside: b.getBoundingClientRect().right <= innerWidth + 1 && !!box && box.right <= innerWidth + 1 && g.scrollWidth <= g.clientWidth + 1 && g.scrollHeight <= g.clientHeight + 1 }; })()`);
  await each((p) => p.only(`app._settingsUI.open({ search: ${J(p.t('Default browser engine'))} })`)); const s3 = await each((p) => until(async () => { const o = await older(p); return o && J(o) === J({ words: left(p), press: forAll(p), inside: true }) ? o : null; }, 12000)); await each((p) => p.shot('the-setting'));
  const for3 = await until(() => phone.press('.settings-engine-older-go'), 8000), q3 = await phone.asked(); await phone.shot('the-question-for-all'); const all3 = q3 ? await phone.say(phone.t('Use {engine}', { engine: NAME })) : null, over3 = await each((p) => until(async () => (await older(p)) === null, 12000)), bankRow = await rowOf(bank.key);
  ok(s3.every((x) => !!x) && for3 === true && !!q3 && all3 === true && over3.every((x) => x === true) && !!bankRow && !!bankRow.next && bankRow.next.is === 'asked' && bankRow.live === true, 'the line under the setting counts the one that is left, in both pages; its press moves it too, and the line is gone', { s3, miss: phone.press.lastMiss, q3, over3, next: bankRow.next });

  console.log('④ their next commands');
  const still = [await stopped(flights), await stopped(look)], a4 = await flights.open(), b4 = await look.open(), c4 = await flights.open(), told = [`note: your browser runs ${NAME} 154 from now on, no longer Chrome 153 [browser_engine]`];
  ok(all(still) && [a4, b4, c4].every((x) => x.code === 0) && J([runs(flights.key), runs(look.key)]) === J(['the engine', 'the engine']) && signIn(), 'both run the engine, and the sign-ins stand', { still, a4, b4, c4, runs: [runs(flights.key), runs(look.key)], signIn: signIn() });
  ok(J([a4.told, b4.told, c4.told]) === J([told, told, []]), 'each agent hears it in the answer to that command, once', [a4.told, b4.told, c4.told, a4.err]);
  const still4 = await stopped(helper), h4 = [await flights.open(asHelper), await flights.open(asHelper)];
  ok(still4 && h4.every((x) => x.code === 0) && runs(handle) === 'the engine' && h4[0].told.length === 1 && new RegExp(`your browser runs ${NAME} 154 from now on, no longer Chrome( 153)? \\[`).test(h4[0].told[0]) && h4[1].told.length === 0, 'its helper hears it too, of the helper\'s own browser, once', { still4, h4 });
  await each((p) => p.panel(flights.id)); const r4 = await each(async (p) => [await p.reads(flights.id, `${NAME} 154`, ''), await p.reads(look.id, `${NAME} 154`, '')]); await each((p) => p.shot('panel-on-the-engine'));
  const l4 = await each((p) => p.live(flights.sid)), b4s = await each((p) => p.named(`${NAME} 154`, tipOf(p, NAME, ENGINE_IS, p.t('Your default for new browsers')))); await each((p) => p.shot('live-on-the-engine')); const m4 = await phone.bar(); if (!m4.seen) { await phone.more(); await phone.shot('live-on-the-engine-more'); await phone.less(); }
  ok(all(r4.flat()) && all(l4) && all(b4s), 'the rows and the live view name the engine and its version', { r4, l4, b4s });

  console.log('⑤ the plugin is turned off');
  await stopped(flights); await each((p) => p.panel(flights.id)); await plugin(false); const off = await flights.open(), chromeUse = (p) => p.t('Use {engine}…', { engine: 'Chrome' });
  const r5 = await each((p) => until(async () => { const r = await p.row(flights.id); return r && r.says.includes(NAME) && r.acts.includes(chromeUse(p)) && r.inside ? r : null; }, 12000)); await each((p) => p.shot('panel-cannot-start'));
  ok(off.code !== 0 && /browser_engine_missing/.test(off.err + off.out) && r5.every((r) => !!r), 'its next command is refused by name; the row says why, with the engine\'s own name, and has the press', { off, r5: r5.map((r) => r && r.says), row: await desk.row(flights.id) });
  const back = await desk.act(flights.id, chromeUse(desk)), q5 = await desk.asked(); await desk.shot('the-question-older');
  ok(back === true && !!q5 && (q5.ok || []).includes('Remove and use Chrome'), 'the press asks first: this computer\'s Chrome is older than what wrote its folder last, so its sign-ins would go', { back, q5 });
  const sure = q5 ? await desk.say('Remove and use Chrome') : null, moved5 = await until(async () => { const r = await rowOf(flights.key); return r && !r.cannot ? r : null; }, 12000), a5 = await flights.open(), r6 = await each((p) => p.reads(flights.id, 'Chrome 153', '')); await each((p) => p.shot('panel-chrome-again'));
  ok(sure === true && !!moved5 && a5.code === 0 && runs(flights.key) === 'Chrome' && !signIn() && a5.told.length === 1 && new RegExp(`your browser runs Chrome( 153)? from now on, no longer ${NAME} 154, and starts empty \\[`).test(a5.told[0]) && all(r6), 'confirmed: the conversation has a browser again, empty, on Chrome; its row says so and its agent hears it', { sure, moved5: !!moved5, a5, r6 });
  const on5 = await plugin(true), picked = (p) => p.t('You chose {own} for this one. Your default is {engine}', { own: 'Chrome', engine: NAME }), r7 = await each((p) => p.reads(flights.id, 'Chrome 153', picked(p), use(p))); await each((p) => p.shot('panel-picked'));
  ok(on5.status === 200 && all(r7), 'the plugin is on again: it stays on what the person picked, and its row says whose choice that is, with the way back', { on5: on5.status, r7 });

  console.log('⑥ nobody noted which engine it had');
  const early = await conversation('Order the books', { wrote: '149.0.7827.3' }), which = (p) => p.t('Version {version} last opened this browser, and no engine here is known to be that version. You choose which engine opens it from now on:', { version: '149' }); await each((p) => p.panel(early.id));
  const r8 = await each((p) => until(async () => { const r = await p.row(early.id); return r && r.says === which(p) && J(r.acts) === J([use(p), chromeUse(p)]) && r.inside ? r : null; }, 12000)); await each((p) => p.shot('panel-which-engine')); const none8 = launches(early.key).length;
  ok(early.first.code !== 0 && /own_engine_asked/.test(early.first.err + early.first.out) && none8 === 0 && r8.every((r) => !!r), 'its first command is refused by name and nothing is started; the row says which version was there, and has a press for each of the two engines', { first: early.first, none8, row: await desk.row(early.id) });
  const go8 = await desk.act(early.id, use(desk)), q8 = await desk.asked(); await desk.shot('the-question-one-way'); const yes8 = q8 ? await desk.say(desk.t('Use {engine}', { engine: NAME })) : null, moved8 = await until(async () => { const r = await rowOf(early.key); return r && !r.cannot ? r : null; }, 12000), a8 = await early.open();
  ok(go8 === true && !!q8 && q8.text.includes('Chromium 149 cannot open them again after that.') && yes8 === true && !!moved8 && a8.code === 0 && runs(early.key) === 'the engine' && fs.existsSync(path.join(early.dir, 'Default', 'Cookies')) && a8.told.length === 1 && a8.told[0].includes(`your browser runs ${NAME} 154 from now on, no longer Chromium 149`), 'the press says that it goes one way; taken, its browser runs that engine, the sign-ins stand, and its agent hears it', { go8, q8, yes8, a8 });
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
sock.close(); end();
report();
