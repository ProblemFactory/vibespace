#!/usr/bin/env node
// test-preset-load-ui — A NAMED PRESET GIVES BACK EVERY WINDOW IT SAVED, IN A REAL BROWSER (heavy, chrome — row B-b7c3, 主开发 r9039).
// A worktree hub (scripts/hub-boot.mjs) in UTC with a claude stand-in that answers its first two lines and then waits (no agent CLI is
// run), ONE live chat conversation made through the hub's own ws create, and a headless Chrome through the door (cdp-page-target
// startChrome) at a desk width (1440×900). In en and zh:
//   ① the person's desk: the live chat, Settings and Usage, each at its own place; the preset saved (the product's savePreset). Two
//      rows the page cannot give back join the hub's copy of the preset through its own route (POST /api/layouts/<name> — A PLANT,
//      said as one): a chat whose conversation nothing names any more, and a window of a kind this page no longer has;
//   ② the person moves on: Settings and Usage closed, the chat moved to another place;
//   ③ THE PRESS: the presets dialog (its own door, app._showPresetsDialog — the toolbar's command) and a REAL press on the preset's card;
//   ④ judged: (a) Settings and Usage come back, each at its saved place, not minimized; (c) the chat — the same window, never a second —
//      back at its saved place, not minimized; (b) ONE toast says what could not be given back, by count and kind, in the page's own
//      language. Pictures: the desk after the load with its toast, and the toast alone.
//   ⑤ RED ON THE RELEASE's TEXT: the same desk over a bundle whose layout.js is the release's preset load (B-b7c3's parts taken out by
//      their anchors, each judged by count): Settings and Usage never come back, the chat ends minimized, nothing is said.
// Its fast twin: scripts/test-layout-dup-storm.mjs §R10 (p) / (ps) / (pa) / (pb) — the same load over the stand-in page.
// Run: node scripts/test-preset-load-ui.mjs [--shots <dir>]   (SKIPs without chrome or dtach)
import { execSync, execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { buildClientBundleApi } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-preset-load-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!dtachOk) { console.log('SKIP: dtach is not installed — no live conversation can be made here'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('preset-load-ui'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home'), BIN = path.join(root, 'bin'), CWD = path.join(root, 'work');
for (const d of [HOME, PROFILE, chromeHome, BIN, CWD]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const J = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-preset-load-ui') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
// a red control's product edit, its anchor judged BY NAME (B-0d3e): a count but one is a red row naming the anchor — never a silent copy
function editAnchor(text, from, to, file) {
  const n = String(text).split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${J(from).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// THE CLAUDE STAND-IN: a chat start (stream-json) gets its first two lines — the hook's and the init's, naming one conversation id —
// then it waits; nothing else is run, nothing is billed
const SID = crypto.randomUUID();
const hookLine = J({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
const initLine = J({ type: 'system', subtype: 'init', session_id: SID, cwd: CWD, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hookLine}' '${initLine}';; esac\nexec sleep 600\n`, { mode: 0o755 });
// the scratch hub's Background Work reads `crontab -l` and the user's systemd units: two stand-ins that answer none, first on its PATH
const SYSBIN = path.join(root, 'sysbin'); fs.mkdirSync(SYSBIN, { recursive: true });
for (const n of ['crontab', 'systemctl']) { fs.writeFileSync(path.join(SYSBIN, n), '#!/bin/sh\nexit 0\n'); fs.chmodSync(path.join(SYSBIN, n), 0o755); }

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, TZ: 'UTC', VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: path.join(BIN, 'claude'), PATH: `${SYSBIN}:${BIN}:${process.env.PATH || ''}` } });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-preset-load-ui' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
// every ask is bounded and a closed socket ends the asks pending — each BY NAME (r8962's client discipline)
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); const q = m.id ? pend.get(m.id) : null; if (q) { pend.delete(m.id); clearTimeout(q.t); q.r(m); } });
ws.on('close', () => { const left = [...pend.values()]; pend.clear(); for (const q of left) { clearTimeout(q.t); q.e(new Error(`the page's CDP socket closed with ${q.method} pending`)); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; const q = { method, r: (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result)), e: rej, t: setTimeout(() => { pend.delete(id); rej(new Error(`CDP ${method} got no answer in 30 s`)); }, 30000) }; pend.set(id, q); ws.send(J({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const settled = () => until(`document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))`, { timeout: 3000, step: 100 });
const shot = async (name, clipSel = null) => {
  try {
    await settled();
    const clip = clipSel ? await evalJs(`(() => { const e = document.querySelector(${J(clipSel)}); if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? { x: Math.max(0, r.left - 8), y: Math.max(0, r.top - 8), width: r.width + 16, height: r.height + 16, scale: 1 } : null; })()`) : null;
    const r = await cdp('Page.captureScreenshot', { format: 'png', ...(clip ? { clip } : {}) });
    fs.writeFileSync(path.join(SHOTS, name.replace(/[^\w.-]+/g, '_')), Buffer.from(r.data, 'base64'));
  } catch (e) { console.log(`  (shot ${name} not taken: ${e.message})`); }
};
await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Page.enable'); await cdp('Runtime.enable');   // the domains on BEFORE the new-document preset (without them the first-run wizard covers every press)
await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });   // ⑤'s bundle is read again from the tree
const up = await hub.ready() === true;   // the hub's own listening line, then an answer on /api/home
ok(up, 'the hub is up before the page is loaded', { notReady: hub.notReady || null, tail: hub.log().slice(-1500) });   // a hub that is not up says WHY (its end, or no listening line) — the box's alone re-read met one with no word
if (!up) report();

// ── the live conversation, through the hub's own ws create ──
const hws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`), msgs = [];
hws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
await new Promise((r, e) => { hws.on('open', r); hws.on('error', e); });
hws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, cols: 80, rows: 24, reqId: 'b7c3', name: 'Preset notes' }));
const t0c = Date.now(); while (!msgs.some((m) => m.type === 'created' && m.reqId === 'b7c3') && Date.now() - t0c < 20000) await sleep(100);
const created = msgs.find((m) => m.type === 'created' && m.reqId === 'b7c3');
if (!ok(!!(created && created.sessionId), 'a live chat conversation was made through the hub\'s own create', { tail: hub.log().slice(-600) })) report();
const SESSION = created.sessionId;
process.on('exit', () => { try { hws.close(); } catch { } });

const NAME = 'B7C3 desk';
const PLACES = { chat: { left: 0, top: 0, width: 0.5, height: 1 }, settings: { left: 0.5, top: 0, width: 0.5, height: 0.5 }, usage: { left: 0.5, top: 0.5, width: 0.5, height: 0.5 } };
const MOVED = { left: 0.25, top: 0.25, width: 0.5, height: 0.5 };
// two rows the page cannot give back (A PLANT through the preset's own route): a chat whose conversation no machine lists, and a
// window of a kind this page has no registration for
const PLANTED = [
  { winId: 'win-b7c30000-0001', type: 'chat', title: 'Old notes', backend: 'claude', backendSessionId: 'b7c30000-0000-4000-8000-000000000001', gridBounds: { left: 0, top: 0, width: 0.3, height: 0.3 } },
  { winId: 'win-b7c30000-0002', type: 'b7c3-retired', title: 'Retired kind', openSpec: { action: 'openRetiredB7c3' }, gridBounds: { left: 0.3, top: 0, width: 0.3, height: 0.3 } },
];
const WORDS = {
  en: 'Not given back by this preset: 1 conversation that no longer exists · 1 window this page can no longer open',   // each part said at one (r9056 (1))
  zh: '此预设未能还原：1 个已不存在的对话 · 1 个本页已无法再打开的窗口',   // 主开发 r9108: the part's words a person would say
};
const URL_ = hub.url('/');
const load = async (lang) => {
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {} return true; })()`).catch(() => null);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigation (the onboarded preset)
  await loadPage(cdp, URL_, { bootMs: 60000 });
  await until(`!document.getElementById('loading-screen')`, { timeout: 30000 }); await sleep(800);
};
const wins = () => evalJs(`(() => [...app.wm.windows.values()].map((w) => ({ id: w.id, type: w.type, min: !!w.isMinimized, gb: w.gridBounds || null })))()`);
const near = (a, b) => !!a && !!b && ['left', 'top', 'width', 'height'].every((k) => Math.abs(Number(a[k]) - b[k]) <= 0.02);
const realClick = realClicker({ evalJs, cdp });
const toastNow = () => evalJs(`(() => [...document.querySelectorAll('#global-toasts .global-toast-body')].map((e) => e.innerText))()`);

/** ①–③: the desk made, saved (with the plant), changed, and the preset's card pressed → { chatId, pressed } */
async function desk(lang) {
  await evalJs(`(() => { for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id); document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); return true; })()`);
  await until(`app.wm.windows.size === 0`, { timeout: 5000 });
  const chatId = await evalJs(`(() => { const w = app.attachSession(${J(SESSION)}, 'Preset notes', ${J(CWD)}, { mode: 'chat', backend: 'claude' }); return w ? w.id : null; })()`);
  await evalJs(`(() => { app._settingsUI.open(); app.openUsage(); return true; })()`);
  const three = await until(`(() => { const t = [...app.wm.windows.values()].map((w) => w.type); return t.includes('chat') && t.includes('settings') && t.includes('usage'); })()`, { timeout: 15000 });
  // the conversation known by its id before the save (the sidebar's list — the capture's identity)
  const named = await until(`(app.sidebar?._allSessions || []).some((s) => s.webuiId === ${J(SESSION)} && (s.backendSessionId || s.sessionId) === ${J(SID)})`, { timeout: 15000 });
  await evalJs(`(() => { const P = ${J(PLACES)}; for (const w of app.wm.windows.values()) { const b = P[w.type]; if (b) { w.gridBounds = { ...b }; app.wm._applyGridBounds(w); } } return true; })()`);
  await sleep(300);
  await evalJs(`app.layoutManager.savePreset(${J(NAME)}).then(() => true)`);
  const planted = await evalJs(`(async () => { const s = JSON.parse(JSON.stringify(app.layoutManager._savedPresets[${J(NAME)}] || null)); if (!s) return false; s.windows = (s.windows || []).concat(${J(PLANTED)}); const r = await fetch('/api/layouts/' + encodeURIComponent(${J(NAME)}), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s) }); return r.ok; })()`);
  const saved = await evalJs(`(() => { const s = app.layoutManager._savedPresets[${J(NAME)}]; return s ? s.windows.map((w) => w.type) : null; })()`);
  ok(!!chatId && !!three && !!named && planted === true && Array.isArray(saved) && ['chat', 'settings', 'usage'].every((k) => saved.includes(k)), `① (${lang}) the desk: the live chat, Settings and Usage at their places, the preset saved holding all three; the two rows it cannot give back planted through its own route`, { chatId, three, named, planted, saved });
  // ② the person moves on
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) { if (w.type === 'settings' || w.type === 'usage') app.wm.closeWindow(w.id); else if (w.type === 'chat') { w.gridBounds = ${J(MOVED)}; app.wm._applyGridBounds(w); } } return true; })()`);
  const moved = await until(`(() => { const t = [...app.wm.windows.values()]; return t.length === 1 && t[0].type === 'chat'; })()`, { timeout: 5000 });
  ok(!!moved, `② (${lang}) Settings and Usage closed, the chat moved`, { wins: await wins() });
  // ③ the presets dialog and a REAL press on the preset's card
  await evalJs(`app._showPresetsDialog().then(() => true)`);
  const card = await until(`(() => { const c = [...document.querySelectorAll('#saved-presets-list .layout-card')].find((x) => (x.querySelector('.layout-card-name')?.textContent || '').includes(${J(NAME)})); const i = c && c.querySelector('.layout-card-info'); if (!i) return false; i.setAttribute('data-vs-b7c3', '1'); return true; })()`, { timeout: 8000 });
  await shot(`presets-dialog-${lang}.png`);
  const pressed = !!card && !!(await realClick('[data-vs-b7c3="1"]'));
  return { chatId, pressed };
}

for (const lang of ['en', 'zh']) {
  console.log(`— ${lang}: ① the desk, ② moved on, ③ the press, ④ judged —`);
  await load(lang);
  ok(await evalJs(`localStorage.getItem('vs-onboarded') === '1' && !document.getElementById('welcome')?.classList.contains('onboarding')`) === true, `(${lang}) the onboarded preset took: no first-run wizard over the page (§47)`);
  const { chatId, pressed } = await desk(lang);
  ok(pressed, `③ (${lang}) a real press on the preset's card`);
  await until(`(() => { const t = [...app.wm.windows.values()].map((w) => w.type); return t.includes('settings') && t.includes('usage'); })()`, { timeout: 10000 });
  const said = await until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast-body')].map((e) => e.innerText).find((x) => x.includes(${J(WORDS[lang].slice(0, 6))})); return t || null; })()`, { timeout: 8000 });
  await sleep(1200);   // the late placements (an opener's own frame) and the 200 ms resize
  const after = await wins(), of = (k) => after.filter((w) => w.type === k);
  const s = of('settings'), u = of('usage'), c = of('chat');
  ok(s.length === 1 && u.length === 1 && !s[0].min && !u[0].min && near(s[0].gb, PLACES.settings) && near(u[0].gb, PLACES.usage), `④ (a) (${lang}) Settings and Usage — kinds the preset load names no branch for — COME BACK by their saved recipe, each at its saved place, not minimized`, { after });
  ok(c.length === 1 && c[0].id === chatId && !c[0].min && near(c[0].gb, PLACES.chat), `④ (c) (${lang}) the open chat the preset names is THE SAME window, back at its saved place, never minimized, never a second`, { chatId, after });
  ok(typeof said === 'string' && said === WORDS[lang] && (await toastNow()).filter((x) => x.includes(WORDS[lang].slice(0, 6))).length === 1, `④ (b) (${lang}) ONE toast says what the preset could not give back, by count and kind — «${said}»`, { said, want: WORDS[lang] });
  await shot(`preset-after-load-${lang}.png`);
  await shot(`preset-toast-${lang}.png`, '#global-toasts');
}

// ⑤ RED ON THE RELEASE's TEXT: the bundle rebuilt with the release's preset load (B-b7c3's parts out, by their anchors)
{
  console.log('— ⑤ the same desk over the release\'s preset load (RED expected) —');
  const LF = path.join(wt, 'src/lib/layout.js'), L = fs.readFileSync(LF, 'utf8');
  const mapNow = `      const term = this.app.sessions.get(winId);
      const who = windowTypeCapture(win, { session: term, sessions: this.app.sidebar?._allSessions || [], legacyIdFor }) || {};
      if (who.backendSessionId) openTermByBackendSessionId.set(\`\${who.backend || 'claude'}:\${who.backendSessionId}\`, { winId, win, term });
      if (who.serverSessionId) openTermByServerId.set(who.serverSessionId, { winId, win, term });
`;
  const mapThen = `      if (win.type === 'terminal') {
        const term = this.app.sessions.get(winId);
        if (term) {
          const sidebarSess = (this.app.sidebar._allSessions || []).find(s => s.webuiId === term.sessionId);
          if (sidebarSess) {
            const backend = sidebarSess.backend || 'claude';
            const backendSessionId = sidebarSess.backendSessionId || sidebarSess.sessionId;
            openTermByBackendSessionId.set(\`\${backend}:\${backendSessionId}\`, { winId, win, term });
          }
          openTermByServerId.set(term.sessionId, { winId, win, term });
        }
      }
`;
  let R = editAnchor(L, mapNow, mapThen, 'src/lib/layout.js');
  R = editAnchor(R, '            } else placeStanding(activeMatch.id, ws);   // B-b7c3 (c)\n', '            }\n', 'src/lib/layout.js');
  R = editAnchor(R, '            else placeStanding(activeMatch.id, ws);   // B-b7c3 (c)\n', '', 'src/lib/layout.js');
  R = editAnchor(R, '      } else if (ws.openSpec?.action) {\n        // B-b7c3 (a)', '      } else if (false) {\n        // B-b7c3 (a)', 'src/lib/layout.js');
  R = editAnchor(R, "    if (notBackSaid) showToast(notBackSaid, { type: 'info', duration: 15000 });\n", "    if (false) showToast(notBackSaid, { type: 'info', duration: 15000 });\n", 'src/lib/layout.js');
  const RED = path.join(wt, 'src/lib/layout-release-b7c3.js');
  fs.writeFileSync(RED, R + '\nglobalThis.__vsPresetRed = true;\n');   // the red bundle's own mark: the page READ this copy
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  // THE ONE SUITE-BUILT CLIENT BUNDLE (scripts/client-bundle.mjs: the product's own esbuild arguments, read from package.json), the
  // release's preset load resolved in place of layout.js by a plugin
  let built = null;
  try {
  built = await buildClientBundleApi({ repo: wt, outFile: path.join(wt, 'public/bundle.js'),
    plugins: [{ name: 'preset-release-layout', setup(b) { b.onResolve({ filter: /(^|\/)layout\.js$/ }, (a) => (a.importer !== RED && path.resolve(a.resolveDir, a.path) === LF ? { path: RED } : undefined)); } }] });   // the PRODUCT's src/lib/layout.js only (gate 2's red: a package's own util/layout.js was taken for it)
  } catch (e) { ok(false, '⑤ the red bundle is built (scripts/client-bundle.mjs, the release\'s preset load in place of src/lib/layout.js)', { error: String(e && e.message || e).slice(0, 1500) }); report(); }
  console.log(`  · the red bundle: ${built.bytes} bytes in ${built.ms} ms (minified ${built.minified})`);
  await load('en');
  ok(await evalJs('globalThis.__vsPresetRed === true') === true, '⑤ the page runs the red bundle (its own mark read)');
  const { chatId, pressed } = await desk('en (release)');
  await sleep(4000);   // what the release's load did, given its time
  const after = await wins(), of = (k) => after.filter((w) => w.type === k), c = of('chat'), said = (await toastNow()).filter((x) => x.includes(WORDS.en.slice(0, 6)));
  ok(pressed && of('settings').length === 0 && of('usage').length === 0, '⑤ RED (a) on the release\'s text: Settings and Usage never come back from the preset', { after });
  ok(pressed && c.length === 1 && c[0].id === chatId && c[0].min === true, '⑤ RED (c) on the release\'s text: the open chat the preset names ends MINIMIZED', { chatId, after });
  ok(pressed && said.length === 0, '⑤ RED (b) on the release\'s text: nothing is said of the rows it could not give back', { said });
  await shot('release-after-load-en.png');
}
console.log(`  pictures in ${SHOTS}`);
report();
