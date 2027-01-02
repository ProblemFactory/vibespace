#!/usr/bin/env node
// test-mount-park-chrome — B-edbe AND «limited» IN A REAL BROWSER (heavy, chrome — 主开发 r7419: the pictures of a unit a person looks at,
// made by its own suite's shots, and kept as a guard: its legs judge the DRAWN words). A worktree hub (scripts/hub-boot.mjs) in UTC over a
// data folder PLANTED before its start: ONE cloud storage record PARKED after a wedge (its mount point a bare folder — no mount of any kind;
// a stand-in mount program at data/bin/rclone that answers its version and nothing else; the park at its SIXTH step, its next try 50 min
// ahead, so the hub's own try never runs here) and its open For-you item; a headless Chrome through the door (cdp-page-target startChrome)
// whose zone is Asia/Shanghai, eight hours ahead of the hub's. Each scene in English and Chinese, at a desktop and a phone:
//   ① the Remote row PARKED: its words by code, its next try in the PAGE's zone, named
//   ② the For-you item in TWO ZONES (the device eight hours from the hub): the item, the row, the door and the start name the SAME time —
//      the page's own zone (src/lib/page-time.js: the instance's, the hub's here: UTC), named — never the device's unnamed time
//   ③ the Files window at the parked storage's folder: the door's own sentence
//   ④ a conversation started in that folder: refused where it was started, the door's sentence and its «Show in Remote»
//   ⑦ the start doors (主开发 r7317 (6)): a SHELL started in that folder — refused like a conversation, never the bare folder, never $HOME
//      (⑦b, 主开发 r8163: the toast gone, the window's body keeps its «Show in Remote» beside the sentence)
//   ⑧ the start doors (r7317 (5)): a STOPPED job planted in that folder, its Start pressed in Background Work — refused at once in the
//      reader's language, with «Show in Remote»; nothing runs in the bare folder
//   ⑥ «limited»: its row and words — a PLANT in the page's own answer (no hub reaches «limited» without a real daemon's profile), its
//      connected row with NO «Couldn't connect:» head; a control row that is not connected keeps it
//   ⑥b «paced» (主开发 r9278 (3)): its row says it in the reader's language — the rate and the calls waiting, kept connected (主开发 r9718
//      M5: no «by itself») — the same PLANT's form (no hub reaches «paced» without a real daemon's profile), drawn like «limited»
//   ⑥c a HUNG ROOT CHECK's rows (主开发 r9711 / r9714 / r9718): «unanswered» (its minutes) and its «next check» form in the reader's
//      language, drawn like «limited», each offering the control its words name first (Disconnect) WITH the bare folder's caution; the
//      teardown's own words (its cause and minutes, M7) on a row not connected, which offers the second control (Connect)
//   ⑥d a START THAT ENDED ON A REFUSED SIGN-IN (主开发 r16059): the one sentence in the reader's language, its Re-authorize button, and under it
//      «Details» with the program's own line, drawn whole inside the row when opened, still open after the list is drawn again, shut for a fault anew (r16266; the same PLANT's form)
// NOT FORMED HERE: ⑤ the row after the mount is back — the sweep's alive verdict on a MOUNTED storage, and no mount of any kind runs on
// the kit; test-mount-park-tries (c) and (M3) prove it on the real manager.
// Run: node scripts/test-mount-park-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-mount-park-chrome'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('mount-park-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home'), BIN = path.join(root, 'bin');
for (const d of [HOME, PROFILE, chromeHome, BIN]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-mount-park-chrome') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });
const PAGE_ZONE = 'Asia/Shanghai';

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));

// THE PLANT, in the stores' own files before the hub reads them
const PIN = require(path.join(wt, 'src', 'rclone-pin.js')).VERSION;   // the pin's ONE place (r10320)
const DATA = path.join(wt, 'data'), MP = path.join(root, 'storage', 'OneDrive'), FOLDER = path.join(MP, 'proj');
fs.mkdirSync(path.join(DATA, 'bin'), { recursive: true }); fs.mkdirSync(FOLDER, { recursive: true });
fs.writeFileSync(path.join(FOLDER, 'notes.md'), 'the person\'s notes\n');
// the stand-in mount program: it answers its version (the pinned one: no install, no upgrade) and refuses everything else
fs.writeFileSync(path.join(DATA, 'bin', 'rclone'), `#!/bin/sh\ncase "$1" in version) echo "rclone ${PIN}";; *) echo "the stand-in mount program runs nothing" >&2; exit 1;; esac\n`); fs.chmodSync(path.join(DATA, 'bin', 'rclone'), 0o755);
fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n'); fs.chmodSync(path.join(BIN, 'claude'), 0o755);   // no agent CLI is run: the start is refused before it
// the scratch hub's Background Work lists the jobs «outside the registry» from `crontab -l` and the user's systemd units: on a test
// machine those are the MACHINE's own (its user's paths would stand in ⑧'s pictures) — two stand-ins that answer none, first on its PATH
const SYSBIN = path.join(root, 'sysbin'); fs.mkdirSync(SYSBIN, { recursive: true });
for (const n of ['crontab', 'systemctl']) { fs.writeFileSync(path.join(SYSBIN, n), '#!/bin/sh\nexit 0\n'); fs.chmodSync(path.join(SYSBIN, n), 0o755); }
const NOW = Date.now(), NEXT = NOW + 50 * 60e3, FIRST = NOW - 3 * 3600e3, ID = 'od';
fs.writeFileSync(path.join(DATA, 'mounts.json'), JSON.stringify({ mounts: [{ id: ID, name: 'OneDrive', type: 'onedrive', desired: 'mounted', customPath: MP,
  parked: { at: NOW - 10 * 60e3, verdict: 'wedged', reason: 'the listing hung 2 sweeps in a row while the backend answered each time', strikes: 2, provider: 'OneDrive', mp: MP, n: 6, nextAt: NEXT, firstAt: FIRST } }], shares: [] }, null, 2));
// its For-you item OPEN (the restore files the park's item as an update: it fills an open one, never a dismissed one)
fs.writeFileSync(path.join(DATA, 'user-todos.json'), JSON.stringify({ items: [{ id: 'ut-0d0d0d0d0d', sessionKey: 'mounts', text: 'Storage OneDrive is disconnected', detail: '', urgency: 'high', kind: 'action', status: 'open', by: 'agent', sessionName: 'Storage', jobId: null, i18n: null, action: { type: 'mount-reconnect', mountId: ID }, itemKey: `park:${ID}`, expiresAt: null, options: null, reply: null, origin: 'server', createdAt: NOW, resolvedAt: null, resolvedBy: null }] }));
// 主开发 r7317 (the start doors' pictures): a STOPPED job whose folder is that parked storage's — its own store's record, written before
// the start (⑧ presses its Start)
fs.writeFileSync(path.join(DATA, 'jobs.json'), JSON.stringify([{ id: 'jb-parkdoor1', kind: 'task', name: 'nightly export', state: 'down', desiredUp: false, owner: {}, access: { conversations: [] }, cmd: { argv: ['sh', '-c', 'true'], cwd: FOLDER }, runs: [], createdAt: NOW - 3600e3 }]));

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, TZ: 'UTC', VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: path.join(BIN, 'claude'), PATH: `${SYSBIN}:${process.env.PATH || ''}` } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-mount-park-chrome' });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
// a picture is taken once the page's FINITE animations have ended (a column that slides away, a sheet that rises): its second read's
// phone ② pictures caught the Remote column half-way out (an endless spinner is not waited for; 3 s at most)
const settled = () => until(`document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))`, { timeout: 3000, step: 100 });
const shot = async (name) => { try { await settled(); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name.replace(/[^\w.-]+/g, '_')), Buffer.from(r.data, 'base64')); } catch (e) { console.log(`  (shot ${name}: ${e.message})`); } };
const desk = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] }); };
const phone = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); };
// the reader's clock (the page's own zone): what a person in Shanghai reads for an instant
const readerClock = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: PAGE_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms);
const hubClock = (ms) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(ms);
const AT = readerClock(NEXT), AT_HUB = hubClock(NEXT), HM12 = `${Number(AT_HUB.slice(0, 2)) % 12 || 12}:${AT_HUB.slice(3)}`;
// THE PAGE's TIME: its one formatter's zone (the instance's — the hub's, UTC, here), NAMED because the device's differs; never the device's
const pageSays = (txt) => typeof txt === 'string' && /UTC/.test(txt) && (txt.includes(AT_HUB) || txt.includes(HM12)) && !txt.includes(AT);
const URL_ = hub.url('/');
const load = async (lang) => {
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {} return true; })()`).catch(() => null);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigation (the onboarded preset)
  await loadPage(cdp, URL_, { bootMs: 60000 });
  await until(`!document.getElementById('loading-screen')`, { timeout: 30000 }); await sleep(800);
};
const openRemote = async () => {
  await evalJs(`(() => { const s = app.sidebar; if (typeof s._railGo === 'function') s._railGo('mounts'); else { s._activeTab = 'mounts'; s._updateTabs && s._updateTabs(); s._render && s._render(); } return true; })()`);
  return until(`!!document.querySelector('.mounts-row[data-mount-name]')`, { timeout: 15000 });
};
const rowLine = (name) => evalJs(`(() => { const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === ${JSON.stringify(name)}); const e = r && r.querySelector('.mounts-errline'); return e ? e.textContent : null; })()`);
const WORDS = {
  en: { job: 'which is not connected right now', parked: 'trying again by itself at', foryou: 'tries again by itself at', door: 'is reconnecting by itself', head: 'Couldn’t connect:', limited: 'slowing down or refusing its requests', show: 'Show in Remote' },
  zh: { job: '而它现在没有连接', parked: '自动重试', foryou: '自动重试', door: '正在自动重新连接', head: '连接失败:', limited: '放慢或拒绝它的请求', show: '' },
};
// ⑥d: what the hub sends for a start that ended on a refused sign-in — its sentence, and the program's own line (box row 3819's, R1, as the hub cuts it: test-mount-oauth-probe 2h)
const OVER_ROW = { words: require(path.join(repo, 'src/mount-error-words.js')).WORDS.start_sign_in_over, said: '2026/12/22 17:00:13 CRITICAL: «name»: failed to get root: Get "https://graph.microsoft.com/…": couldn\'t fetch token: invalid_grant: maybe token expired?' };
// «limited» (⑥): a PLANT in the page's own answer — rclone available, ONE connected row coded liveness_limited and a control row not connected
const LIMITED_PLANT = `(() => { const F = window.fetch; window.fetch = async function (input, init) { const r = await F.apply(this, arguments); try {
  const u = new URL(typeof input === 'string' ? input : input.url, location.href), m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
  if (m !== 'GET' || u.pathname !== '/api/mounts' || !r.ok || !(window.__vsLimitedPlant || window.__vsPacedPlant || window.__vsRootPlant || window.__vsOverPlant)) return r;
  const j = await r.clone().json(); j.rcloneAvailable = true;
  j.mounts = window.__vsOverPlant === 'well' ? [{ id: 'vs-over', name: 'OneDrive', type: 'onedrive', desired: 'mounted', mounted: false, error: null }] : window.__vsOverPlant ? [{ id: 'vs-over', name: 'OneDrive', type: 'onedrive', desired: 'mounted', mounted: false, error: ${JSON.stringify(OVER_ROW.words)}, errorCode: 'start_sign_in_over', errorParams: { said: ${JSON.stringify(OVER_ROW.said)} } }]
    : window.__vsRootPlant ? [{ id: 'vs-unans', name: 'OneDrive', type: 'onedrive', desired: 'mounted', mounted: true, error: 'storage not answering', errorCode: 'liveness_unanswered', errorParams: { min: 16 }, probe: { verdict: 'unanswered', strikes: 0 } },
    { id: 'vs-next', name: 'Work drive', type: 'onedrive', desired: 'mounted', mounted: true, error: 'storage not answering', errorCode: 'liveness_unansweredNext', errorParams: {}, probe: { verdict: 'dead', strikes: 1 } },
    { id: 'vs-ctl', name: 'Drive', type: 'drive', desired: 'mounted', mounted: false, error: 'storage stopped answering', errorCode: 'liveness_waitedOut', errorParams: { min: 16 } }] : [window.__vsPacedPlant ? { id: 'vs-pace', name: 'OneDrive', type: 'onedrive', desired: 'mounted', mounted: true, error: 'storage slow because its requests to the provider are paced', errorCode: 'liveness_paced', errorParams: { r: 2, m: 41 }, probe: { verdict: 'paced', strikes: 0 } }
    : { id: 'vs-lim', name: 'OneDrive', type: 'onedrive', desired: 'mounted', mounted: true, error: 'storage waiting on its provider', errorCode: 'liveness_limited', errorParams: {}, probe: { verdict: 'limited', strikes: 0 } },
    { id: 'vs-ctl', name: 'Drive', type: 'drive', desired: 'mounted', mounted: false, error: 'storage stopped answering', errorCode: 'liveness_dead', errorParams: { N: 2 } }];
  return new Response(JSON.stringify(j), { status: r.status, statusText: r.statusText, headers: r.headers }); } catch { return r; } }; })();`;

try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: LIMITED_PLANT });
  await cdp('Emulation.setTimezoneOverride', { timezoneId: PAGE_ZONE });
  ok(await hub.ready() === true, 'the hub is up in UTC (a parked storage planted; the stand-in mount program; its open For-you item)');
  ok(AT !== AT_HUB, `the two zones differ: the device reads ${AT}, the page's zone (the hub's, UTC) says ${AT_HUB}`);
  await until('true'); await sleep(3000);   // the restore runs 2 s after the wiring: the row's words and the item are filed then

  for (const lang of ['en', 'zh']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size(); await load(lang);
      const tag = `${lang}.${form}`;
      console.log(`① the Remote row parked (${tag})`);
      ok(await openRemote(), `① ${tag}: the Remote column opens with its row`);
      const row = await rowLine('OneDrive');
      await shot(`1-row-parked.${tag}.png`);
      ok(typeof row === 'string' && row.includes(WORDS[lang].parked) && pageSays(row) && row.startsWith(WORDS[lang].head),
        `① ${tag}: the parked row reads its words by code with the next try in the PAGE's zone, named (${AT_HUB} UTC, never the device's ${AT}) — «${row}»`);
      console.log(`② the For-you item in two zones (${tag})`);
      // the PHONE's own door: while the Remote column covers the bar, its first row «For you · N» (#drawer-foryou) is what a person presses —
      // it closes the column and shows the phone's first screen (or the sheet); the bar's badge only where it is drawn (its first read
      // pressed the covered badge: nothing opened, «null» — 5a5b07050-20261202070832h-box)
      await evalJs(`(() => { const seen = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden'; const b = ${JSON.stringify(form)} === 'phone' ? [document.getElementById('drawer-foryou'), document.getElementById('mobile-nav-todos')].find(seen) : document.getElementById('taskbar-user-todos'); if (b) b.click(); return !!b; })()`);
      // the item as DRAWN: in the viewport and on top at its own point (elementFromPoint), never only its text somewhere in the page — its
      // second read's phone leg passed on a text the sliding column still covered; the phone's tray stands in #phone-home
      const item = await until(`(() => { for (const x of document.querySelectorAll('#user-todos-popup .ut-item .ut-text, #phone-home .ut-item .ut-text, .ut-item .ut-text')) { if (!x.textContent.includes('OneDrive')) continue; const r = x.getBoundingClientRect(); if (!r.width || !r.height) continue; const cx = r.left + Math.min(r.width / 2, 40), cy = r.top + Math.min(r.height / 2, 10); if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) continue; const hit = document.elementFromPoint(cx, cy), row = x.closest('.ut-item'); if (hit && row && hit.closest('.ut-item') === row && document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))) return x.textContent; } return null; })()`, { timeout: 15000 });
      // the PHONE's page draws a row as ONE line (its time cut off: its third read's picture «Storage OneDrive is disconnected: i…»): a person
      // taps the row and the accordion opens it, its whole sentence drawn — the leg does the same and takes the text only when nothing of it
      // is clipped (the desktop's tray draws the time in its first lines)
      const opened = form !== 'phone' ? true : await (async () => {
        await evalJs(`(() => { const x = [...document.querySelectorAll('#phone-home .ut-item .ut-text, #user-todos-popup .ut-item .ut-text')].find((e) => e.textContent.includes('OneDrive') && e.getClientRects().length); if (x) x.click(); return !!x; })()`);
        return until(`(() => { const x = [...document.querySelectorAll('#phone-home .ut-item .ut-text, #user-todos-popup .ut-item .ut-text')].find((e) => e.textContent.includes('OneDrive') && e.getClientRects().length); const row = x && x.closest('.ut-item'); return !!row && row.classList.contains('ut-open') && x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1 && document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity)); })()`, { timeout: 8000 });
      })();
      await shot(`2-foryou-two-zones.${tag}.png`);
      ok(typeof item === 'string' && item.includes(WORDS[lang].foryou) && pageSays(item) && !!opened,
        `② ${tag}: the item names the SAME time as the row — the page's zone, named (${AT_HUB} UTC), never the device's ${AT}${form === 'phone' ? ' — the row opened by a tap, its whole sentence drawn' : ''} — «${item}»`);
      await evalJs(`(() => { try { app.phoneHome && app.phoneHome.hide && app.phoneHome.hide(); } catch {} document.querySelectorAll('#user-todos-popup, .context-menu').forEach((e) => { try { e.remove(); } catch {} }); return true; })()`);   // the phone's first screen put away before ③
      console.log(`③ the Files window at the parked storage's folder (${tag})`);
      await evalJs(`(() => { app.openFileExplorer(${JSON.stringify(FOLDER)}); return true; })()`);
      const hint = await until(`(() => { const h = [...document.querySelectorAll('.file-list .empty-hint')].map((x) => x.textContent).find((x) => x.includes('OneDrive')); return h || null; })()`, { timeout: 15000 });
      await shot(`3-files-door.${tag}.png`);
      ok(typeof hint === 'string' && pageSays(hint) && (!WORDS[lang].door || hint.includes(WORDS[lang].door)),
        `③ ${tag}: the Files window says the door's own sentence with the page's time — «${hint}»`);
      console.log(`④ a conversation started in that folder (${tag})`);
      await evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast').forEach((e) => e.remove()); app.createSession({ cwd: ${JSON.stringify(FOLDER)}, name: 'park-${tag}', mode: 'chat', backend: 'claude' }); return true; })()`);
      const toast = await until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast.global-toast-error')].map((x) => ({ body: (x.querySelector('.global-toast-body') || x).textContent, door: (x.querySelector('.global-toast-action') || {}).textContent || '' })).find((x) => x.body.includes('OneDrive')); return t || null; })()`, { timeout: 20000 });
      await shot(`4-start-refused.${tag}.png`);
      ok(!!toast && pageSays(toast.body) && !!toast.door && (!WORDS[lang].show || toast.door.includes(WORDS[lang].show)) && fs.readdirSync(FOLDER).join() === 'notes.md',
        `④ ${tag}: the start is refused where it was made — the door's sentence (${toast && toast.body}) and its door «${toast && toast.door}»; the bare folder holds only the person's file`);
      // 主开发 r7317 (6): a SHELL started in that folder — refused like a conversation, never the bare folder, never $HOME in its place
      console.log(`⑦ a shell started in that folder (${tag})`);
      await evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast').forEach((e) => e.remove()); app.createSession({ cwd: ${JSON.stringify(FOLDER)}, name: 'park-shell-${tag}', mode: 'terminal', backend: 'shell' }); return true; })()`);
      const sh = await until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast.global-toast-error')].map((x) => ({ body: (x.querySelector('.global-toast-body') || x).textContent, door: (x.querySelector('.global-toast-action') || {}).textContent || '' })).find((x) => x.body.includes('OneDrive')); return t || null; })()`, { timeout: 20000 });
      await shot(`7-shell-refused.${tag}.png`);
      ok(!!sh && pageSays(sh.body) && !!sh.door && (!WORDS[lang].show || sh.door.includes(WORDS[lang].show)) && fs.readdirSync(FOLDER).join() === 'notes.md',
        `⑦ ${tag}: a SHELL is refused where it was started, like a conversation — the door's sentence (${sh && sh.body}) and «${sh && sh.door}»; nothing opened in the bare folder`);
      // 主开发 r8163 (the look at ⑦): the toast goes in seconds; the refused window keeps the sentence AND its door, in its body's own slot
      await evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast').forEach((e) => e.remove()); return true; })()`);
      const bodyDoor = await until(`(() => { const b = [...document.querySelectorAll('.empty-hint-door .mount-door-open')].find((x) => x.getClientRects().length > 0); return b ? b.textContent : null; })()`, { timeout: 5000 });
      await shot(`7b-shell-door.${tag}.png`);
      ok(typeof bodyDoor === 'string' && (!WORDS[lang].show || bodyDoor.includes(WORDS[lang].show)),
        `⑦b ${tag}: the toast gone, the refused window still says its sentence with its door «${bodyDoor}» in its body (主开发 r8163)`);
      // 主开发 r7317 (5): a person's press on a JOB whose folder is on it — refused at once, in the reader's language, with the storage's door
      console.log(`⑧ a job's Start pressed in that folder (${tag})`);
      await evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast').forEach((e) => e.remove()); const s = app.sidebar; if (typeof s._railGo === 'function') s._railGo('jobs'); return true; })()`);
      // the panel draws a job inside two folds — its session's («created by you») and its family's («nightly export ×1»), folded by default
      // and kept per person: each fold drawn closed is opened ONCE (a mark on that element: a poll that comes before the redraw never
      // closes it again), then the card's own Start is pressed (the box's row 2298: the card was never drawn, every read null)
      const pressed = await until(`(() => { const once = (x) => { if (!x.dataset.vsOpened) { x.dataset.vsOpened = '1'; x.click(); } return null; };
        const sh = [...document.querySelectorAll('.jobs-sess-head')].find((x) => x.getAttribute('aria-expanded') !== 'true'); if (sh) return once(sh);
        const g = [...document.querySelectorAll('.jobs-group')].find((x) => (x.querySelector('.jobs-group-name') || {}).textContent === 'nightly export'); if (g && g.getAttribute('aria-expanded') !== 'true') return once(g);
        const c = [...document.querySelectorAll('.jobs-card')].find((x) => x.textContent.includes('nightly export')); const b = c && c.querySelector('.jobs-btn.jobs-btn-ok'); if (!b) return null; b.click(); return true; })()`, { timeout: 15000 });
      const jt = await until(`(() => { const t = [...document.querySelectorAll('#global-toasts .global-toast.global-toast-error')].map((x) => ({ body: (x.querySelector('.global-toast-body') || x).textContent, door: (x.querySelector('.global-toast-action') || {}).textContent || '' })).find((x) => x.body.includes('OneDrive') && x.body.includes(${JSON.stringify(WORDS[lang].job)})); return t || null; })()`, { timeout: 15000 });
      await shot(`8-job-press-refused.${tag}.png`);
      ok(!!pressed && !!jt && !!jt.door && (!WORDS[lang].show || jt.door.includes(WORDS[lang].show)) && fs.readdirSync(FOLDER).join() === 'notes.md',
        `⑧ ${tag}: a job's Start on that folder is refused at once — «${jt && jt.body}», its door «${jt && jt.door}»; nothing ran in the bare folder`);
    }
  }

  console.log('⑥ «limited»: its row and words (a PLANT in the page\'s own answer: no hub reaches it without a real daemon\'s profile)');
  for (const lang of ['en', 'zh']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size();
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsLimitedPlant = true;' });
      await load(lang); const tag = `${lang}.${form}`;
      ok(await openRemote(), `⑥ ${tag}: the Remote column opens with the planted rows`);
      const lim = await rowLine('OneDrive'), ctl = await rowLine('Drive');
      // 主开发 r7607: the DRAWN colour — the connected row's words in the theme's warning text colour (--warn-text), the row not
      // connected in the error red (--red); each read against a probe of its own variable in the same page and theme
      const ink = await evalJs(`(() => { const line = (n) => { const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === n); const e = r && r.querySelector('.mounts-errline'); return e ? getComputedStyle(e).color : null; };
        const probe = (v) => { const p = document.createElement('span'); p.style.color = 'var(' + v + ')'; document.body.appendChild(p); const c = getComputedStyle(p).color; p.remove(); return c; };
        return { lim: line('OneDrive'), ctl: line('Drive'), warn: probe('--warn-text'), red: probe('--red') }; })()`);
      await shot(`6-limited-row.${tag}.png`);
      ok(typeof lim === 'string' && lim.includes(WORDS[lang].limited) && !lim.startsWith(WORDS[lang].head) && typeof ctl === 'string' && ctl.startsWith(WORDS[lang].head),
        `⑥ ${tag}: the CONNECTED row's words stand alone (no «${WORDS[lang].head}» head) — «${lim}»; the row not connected keeps its head — «${ctl}»`);
      ok(!!ink && !!ink.warn && ink.lim === ink.warn && ink.ctl === ink.red && ink.warn !== ink.red,
        `⑥ ${tag}: drawn in the theme's WARNING colour under the green dot (${ink && ink.lim} = --warn-text ${ink && ink.warn}); the row not connected keeps the error red (${ink && ink.ctl} = --red ${ink && ink.red})`, ink);
    }
  }
  // ⑥b «paced» (主开发 r9278 (3)): the row SAYS it in the reader's language — the table's own words with the rate and the count (the page
  // words the code from src/mount-liveness.js); drawn like «limited» (no head, the warning colour)
  console.log('⑥b «paced»: its row says it — the rate and the calls waiting, kept connected (the same PLANT\'s form)');
  const LT = require(path.join(repo, 'src/mount-liveness.js'));
  for (const lang of ['en', 'zh', 'ja']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size();
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsPacedPlant = true;' });
      await load(lang); const tag = `${lang}.${form}`, want = LT.wordsFor('paced', lang, { r: 2, m: 41 });
      ok(await openRemote(), `⑥b ${tag}: the Remote column opens with the planted rows`);
      const pace = await rowLine('OneDrive');
      const ink = await evalJs(`(() => { const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === 'OneDrive'); const e = r && r.querySelector('.mounts-errline');
        const p = document.createElement('span'); p.style.color = 'var(--warn-text)'; document.body.appendChild(p); const warn = getComputedStyle(p).color; p.remove(); return { line: e ? getComputedStyle(e).color : null, warn }; })()`);
      await shot(`6b-paced-row.${tag}.png`);
      ok(typeof pace === 'string' && pace.startsWith(want) && !!ink && ink.line === ink.warn,
        `⑥b ${tag}: the row says it, its words first (no «Couldn’t connect:» head) — «${pace}» (the table's «${want}»), in the warning colour (${ink && ink.line} = --warn-text ${ink && ink.warn})`, ink);
    }
  }
  // ⑥c 主开发 r9711 / r9714 / r9718: a HUNG ROOT CHECK's rows — «unanswered» (the minutes to the one deadline the code acts on, M6) and
  // its «next check» form, each naming the row's OWN first control WITH the bare folder's caution (M8), drawn like «limited» (no head, the
  // warning colour); the teardown's own words (its cause and minutes, M7) on a row not connected, which offers the second control — each in
  // the reader's language (the i18n tables' own words)
  console.log('⑥c r9711: a hung root check\'s rows — unanswered, its next-check form, the teardown\'s words — with the controls they name');
  const label = (f, k) => { const mm = new RegExp(`^\\s*"${k}":\\s*"([^"]*)"`, 'm').exec(fs.readFileSync(path.join(repo, f), 'utf8')); return mm ? mm[1] : null; };
  const CTL = { en: ['Disconnect', 'Connect'], zh: [label('src/lib/i18n-zh.js', 'Disconnect'), label('src/lib/i18n-zh.js', 'Connect')], ja: [label('src/lib/i18n-ja.js', 'Disconnect'), label('src/lib/i18n-ja.js', 'Connect')] };
  const CAUTION = { en: 'stays on this machine', zh: zhSays('A reconnect usually hangs it again, so VibeSpace does not reconnect it by itself. Anything written into its folder meanwhile stays on this machine and is moved aside at the next connect. Press Reconnect when it should be tried again.').match(/留在[^，]+/)[0], ja: 'このマシンに残り' };
  for (const lang of ['en', 'zh', 'ja']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size();
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsRootPlant = true;' });
      await load(lang); const tag = `${lang}.${form}`;
      const wantU = LT.wordsFor('unanswered', lang, { min: 16 }), wantN = LT.wordsFor('unansweredNext', lang, {}), wantD = LT.wordsFor('waitedOut', lang, { min: 16 });
      ok(await openRemote(), `⑥c ${tag}: the Remote column opens with the planted rows`);
      const un = await rowLine('OneDrive'), nx = await rowLine('Work drive'), gone = await rowLine('Drive');
      const ctl = await evalJs(`(() => { const titles = (name) => { const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === name); return r ? [...r.querySelectorAll('.mounts-icon-btn')].map((b) => b.title) : null; };
        const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === 'OneDrive'), e = r && r.querySelector('.mounts-errline');
        const p = document.createElement('span'); p.style.color = 'var(--warn-text)'; document.body.appendChild(p); const warn = getComputedStyle(p).color; p.remove();
        return { un: titles('OneDrive'), nx: titles('Work drive'), off: titles('Drive'), ink: e ? getComputedStyle(e).color : null, warn }; })()`);
      await shot(`6c-root-rows.${tag}.png`);
      const [dis, con] = CTL[lang];
      ok(typeof un === 'string' && un.startsWith(wantU) && typeof nx === 'string' && nx.startsWith(wantN) && !!ctl && ctl.ink === ctl.warn,
        `⑥c ${tag}: the rows say it whole, their words first (no head) — «${(un || '').slice(0, 70)}…» · «${(nx || '').slice(0, 70)}…», in the warning colour (${ctl && ctl.ink} = ${ctl && ctl.warn})`, ctl);
      ok(!!dis && !!con && un.includes(dis) && un.includes(con) && un.includes(CAUTION[lang]) && Array.isArray(ctl.un) && ctl.un.includes(dis) && Array.isArray(ctl.nx) && ctl.nx.includes(dis) && Array.isArray(ctl.off) && ctl.off.includes(con),
        `⑥c ${tag}: «unanswered» names the row's own controls with the bare folder's caution — its row offers «${dis}» (${JSON.stringify(ctl.un)}), the row not connected «${con}» (${JSON.stringify(ctl.off)})`, ctl);
      ok(typeof gone === 'string' && gone.includes(wantD), `⑥c ${tag}: the teardown's row names its cause and minutes — «${(gone || '').slice(0, 110)}»`);
    }
  }
  // ⑥d 主开发 r16059: a start that ended on a refused sign-in — the sentence, its button, and the program's own line in «Details» under them
  console.log('⑥d r16059: a start that ended on a refused sign-in — its sentence, Re-authorize, the program\'s own line under them');
  const SAY = { en: OVER_ROW.words, zh: label('src/lib/i18n-zh.js', OVER_ROW.words), ja: label('src/lib/i18n-ja.js', OVER_ROW.words) };
  // A closed fold's text still ANSWERS a height (its box is laid out when it is asked for, never drawn): shut is judged by «seen» and by what the fold takes under its own head
  const foldNow = () => evalJs(`(() => { const r = [...document.querySelectorAll('.mounts-row[data-mount-name]')].find((x) => x.dataset.mountName === 'OneDrive'), e = r && r.querySelector('.mounts-errline'), f = e && e.nextElementSibling, p = f && f.querySelector('pre'), b = e && e.querySelector('.mounts-reauth-btn');
    if (!f || !p) return { line: e ? e.textContent : null, fold: false }; const R = r.getBoundingClientRect(), Q = p.getBoundingClientRect();
    return { line: e.textContent, btn: b ? b.textContent : null, fold: f.matches('details.mounts-errline-details'), open: f.open, text: p.textContent, tall: Math.round(Q.height), seen: p.checkVisibility(), under: Math.round(f.getBoundingClientRect().height - f.querySelector('summary').getBoundingClientRect().height), inside: Q.left >= R.left && Q.right <= R.right + 1 && p.scrollWidth <= p.clientWidth + 1, asked: r.style.opacity }; })()`);
  for (const lang of ['en', 'zh', 'ja']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size();
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsOverPlant = true;' });
      await load(lang); const tag = `${lang}.${form}`;
      ok(await openRemote(), `⑥d ${tag}: the Remote column opens with the planted row`);
      const shut = await foldNow();
      await shot(`6d-sign-in-over.${tag}.png`);
      ok(!!SAY[lang] && !!shut && String(shut.line).includes(SAY[lang]) && !!shut.btn && shut.btn.includes('OneDrive') && shut.fold && shut.open === false && shut.seen === false && shut.under === 0,
        `⑥d ${tag}: the row says the one sentence with its button «${shut && shut.btn}», the program's own line folded under them — «${shut && shut.line}»`, shut);
      await evalJs(`(() => { const s = [...document.querySelectorAll('.mounts-row[data-mount-name] > details.mounts-errline-details > summary')][0]; if (s) s.click(); return !!s; })()`); await sleep(300);
      const open = await foldNow();
      await shot(`6d-sign-in-over-open.${tag}.png`);
      ok(!!open && open.open === true && open.text === OVER_ROW.said && open.tall > 0 && open.seen === true && open.under >= open.tall && open.inside === true && !open.asked,
        `⑥d ${tag}: opened, the program's own line is drawn whole inside the row (${open && open.tall} px tall), and the press asked for no connect`, open);
      await evalJs(`(() => { const r = document.querySelector('.mounts-row[data-mount-name]'); if (r) r.dataset.vsOld = '1'; app.sidebar._renderMounts(); return true; })()`);
      const fresh = await until(`(() => { const r = document.querySelector('.mounts-row[data-mount-name]'); return !!r && !r.dataset.vsOld; })()`, { timeout: 10000 }), again = await foldNow();
      ok(!!fresh && !!again && again.open === true && again.text === OVER_ROW.said, `⑥d ${tag}: it is still open after the list is drawn again`, again);
      if (tag !== 'en.desktop') continue;
      // r16266: the fault gone, then a fault anew: the fold the person opened was the first one's
      const drawn = async (plant, fault) => { await evalJs(`(() => { window.__vsOverPlant = ${plant}; const r = document.querySelector('.mounts-row[data-mount-name]'); if (r) r.dataset.vsOld = '1'; app.sidebar._renderMounts(); return true; })()`);
        // drawn from the NEW answer: a redraw already under way when the plant turns still draws the one before
        return await until(`(() => { const r = document.querySelector('.mounts-row[data-mount-name]'); return !!r && !r.dataset.vsOld && !!r.querySelector('.mounts-errline') === ${fault}; })()`, { timeout: 10000 }) ? foldNow() : null; };
      const well = await drawn(`'well'`, false), anew = await drawn('true', true);
      ok(!!well && well.line === null && well.fold === false && !!anew && anew.text === OVER_ROW.said && anew.open === false && anew.seen === false, `⑥d ${tag}: the storage well again and refused anew, its fold is drawn shut`, { well, anew });
    }
  }
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
} finally {
  console.log(`(shots: ${SHOTS})`);
  try { ws.close(); } catch { }
}
report();
