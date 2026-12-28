#!/usr/bin/env node
// 主开发 r18896 (lane lg-store-writes): A FORGET WHILE THE DATA DRIVE DOES NOT ANSWER, as a person sees it — the real «Agent browser» window (an
// esbuild bundle of src/lib/browser-trace-view.js) in one headless Chrome, over loopback stand-in routes that answer what the hub answers:
//   ① the row under «Deleted profiles (kept aside)»: since when it is being removed, and whether the drive is silent or refused the change (its
//      code), at a desk in English and on a phone in Chinese and Japanese; whole, on no other row, with nothing to press
//   ② the drive answers: the rows go, the page says which one lies aside now; the one that stayed is listed again as a leftover (its words are
//      the hub's own notice: test-browser-housekeeping ⑤b)
//   RED CONTROL (a bundle whose window does not draw them): the section says «Nothing set aside.» while two folders are on their way
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width. No hub, no browser profile, no vendor.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, anchored, ONBOARDED_SOURCE, CHROME_QUIET, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { launchChrome, waitBrowserTarget } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-browser-forget-away'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, shots = [];
const DICT = { en: {}, zh: (await import('../src/lib/i18n-zh.js')).default, ja: (await import('../src/lib/i18n-ja.js')).default };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), J = JSON.stringify, from = (p) => J(path.join(repo, p));
const express = require(path.join(repo, 'node_modules/express')), esbuild = require(path.join(repo, 'node_modules/esbuild')), WebSocket = require(path.join(repo, 'node_modules/ws'));
const root = scratch('bfa-chrome'), web = express(), VIEW = path.join(repo, 'src/lib/browser-trace-view.js');
const entry = `import { openBrowserProfilesWindow } from ${from('src/lib/browser-trace-view.js')};
import { clockOf } from ${from('src/lib/page-time.js')};
let hear = null; window.__tell = (m) => hear && hear(m); window.__clock = (ms) => clockOf(ms);
const wm = { windows: new Map(), revealWindow() { }, createWindow(o) { const win = document.createElement('div'); win.className = 'window window-active'; win.style.cssText = 'position:fixed;inset:0;display:flex;flex-direction:column'; const content = document.createElement('div'); content.className = 'window-content'; content.style.cssText = 'flex:1;min-height:0;overflow:auto'; win.appendChild(content); document.body.appendChild(win); const w = { id: 'w1', type: o.type, element: win, content }; this.windows.set('w1', w); return w; }, setTitle() { } };
const app = { wm, ws: { onGlobal: (f) => { hear = f; }, offGlobal() { }, send() { } }, settings: { get: () => '', serverValue: () => '' }, sessions: [], tasks: [] };
openBrowserProfilesWindow(app, {}); window.__ready = true;`;
const src = fs.readFileSync(VIEW, 'utf8'), blind = anchored(src, 'for (const g of v.going || []) fg.appendChild(goingRow(g));', '', 'the window draws no folder on its way').replace(' && !(v.going || []).length) fg.appendChild(', ') fg.appendChild(');
const bundle = (out, mut) => esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(root, out), loader: { '.css': 'empty' }, logLevel: 'error',
  plugins: mut ? [{ name: 'blind', setup(b) { b.onLoad({ filter: /browser-trace-view\.js$/ }, () => ({ contents: blind, loader: 'js', resolveDir: path.dirname(VIEW) })); } }] : [] });
await bundle('ui.js', false); await bundle('ui-blind.js', true);
// what the hub answers: a profile and a folder without a record, both on their way aside; then what the drive's answer made of them
const SINCE = Date.now() - 4 * 60000, HOME = '/srv/u/.agent-browser', SHOP = { dir: HOME + '/vs-shopping', kind: 'profile', label: 'Shopping', since: SINCE, why: 'no answer' }, OLD = { dir: HOME + '/vs-old-scratch', kind: 'folder', label: 'vs-old-scratch', since: SINCE + 60000, why: 'refused', code: 'ENOSPC' };
const BASE = { profiles: [], ephemeral: { trace: { n: 0, bytes: 0 } }, ephemeralBrowsers: [], kept: [], keptSweep: null, orphans: [], orphansBase: HOME, orphansWhy: null, forgotten: [], going: [], sweep: null, limits: { bytesPerProfile: 5e7, bytesDefault: 5e7, bytesFloor: 1e6, recordingRetentionMs: 864e5, recordingBytesPerProfile: 5e8, staleDays: 30, graceMs: 6e4, recordingFloor: 3 }, traceOn: true, taps: [], version: null };
let view = null;
const waiting = () => ({ ...BASE, going: [SHOP, OLD] }), answered = () => ({ ...BASE, orphans: [{ dir: OLD.dir, name: OLD.label, bytes: null, ageMs: null, kind: 'orphan' }], forgotten: [{ id: 'fg-1', profileId: 'bp-0000abcd', label: 'Shopping', from: SHOP.dir, dir: SHOP.dir + '.forgotten-9', bytes: null, at: Date.now(), why: '', deletedAt: null }] });
web.get('/style.css', (req, res) => res.type('css').send(fs.readFileSync(path.join(repo, 'public/style.css'), 'utf8')));
for (const f of ['ui.js', 'ui-blind.js']) web.get('/' + f, (req, res) => res.type('js').send(fs.readFileSync(path.join(root, f))));
web.get('/api/browser/housekeeping', (req, res) => res.json(view)); web.all(/^\/api\//, (req, res) => res.json({}));
web.get('/', (req, res) => res.type('html').send(`<!doctype html><html data-theme="${req.query.theme || 'light'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><script src="/${req.query.blind ? 'ui-blind' : 'ui'}.js"></script></body></html>`));
const PORT = await freePort(), srv = await new Promise((r) => { const s = web.listen(PORT, '127.0.0.1', () => r(s)); }), CDP = await freePort(), prof = scratch('bfa-chrome-profile');
const chrome = launchChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--password-store=basic', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch { } try { srv.close(); } catch { } for (const d of [prof, root]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup); for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
await waitBrowserTarget(CDP, { child: chrome, suite: 'test-browser-forget-away-chrome' });
async function page(lang, width, height, { blind: b = false, theme = 'light' } = {}) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(); ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 700 });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch { }` });
  const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  const until = async (x, looks = 200) => { for (let i = 0; i < looks; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
  const t = (k, p = {}) => (DICT[lang][k] || k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?theme=${theme}${b ? '&blind=1' : ''}` }); const ready = await until('window.__ready === true && !!document.querySelector(".bprof-section, .bprof-empty")');
  return { ev, until, t, ready: !!ready, close: () => { try { ws.close(); } catch { } }, shot: async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await sleep(300); const r = await cdp('Page.captureScreenshot', { format: 'png' }), f = `forget-away-${name}-${lang}-${width}.png`; fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, f), Buffer.from(r.result.data, 'base64')); shots.push(f); } };
}
// the rows as drawn: their words, whether each stands whole inside the page and over no other row, and what in them can be pressed
const ROWS = `(() => { const rows = [...document.querySelectorAll('.bprof-going')]; if (rows[0]) rows[0].scrollIntoView({ block: 'center' }); const box = (n) => n.getBoundingClientRect(), over = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  return rows.map((r) => { const b = box(r), why = r.querySelector('.bprof-going-why'), w = why && box(why); return { label: r.querySelector('.bprof-label').textContent, line: why && why.textContent, title: r.title, whole: b.height > 10 && b.left >= -1 && b.right <= innerWidth + 1 && !!w && w.right <= b.right + 1 && why.scrollWidth <= why.clientWidth + 1 && w.bottom <= b.bottom + 1, over: [...document.querySelectorAll('.bprof-row')].some((o) => o !== r && over(b, box(o))), press: r.querySelectorAll('button, a').length }; }); })()`;
const TOASTS = `[...document.querySelectorAll('#global-toasts > *')].map((n) => n.textContent).join(' | ')`;

for (const [lang, width, height, theme] of [['en', 1280, 800, 'light'], ['zh', 390, 844, 'dark'], ['ja', 390, 844, 'light']]) {
  console.log(`${lang}, ${width} wide`);
  view = waiting(); const p = await page(lang, width, height, { theme });
  const rows = await p.until(`${ROWS}.length === 2 && ${ROWS}`), time = async (ms) => p.ev(`window.__clock(${ms})`);
  const want = [['Shopping', p.t('Being removed since {time}. The data drive has not answered yet; it finishes by itself.', { time: await time(SHOP.since) })], ['vs-old-scratch', p.t('Being removed since {time}. The data drive refused the change ({code}); it is tried again by itself.', { time: await time(OLD.since), code: 'ENOSPC' })]];
  ok(p.ready && !!rows && J(rows.map((r) => [r.label, r.line])) === J(want) && rows.every((r) => r.title === p.t('Until then its folder stays where it is.')), `① ${lang} ${width}: both rows say since when and which of the two it is`, rows);
  ok(!!rows && rows.every((r) => r.whole && !r.over && r.press === 0), `① ${lang} ${width}: each row whole, over no other, nothing to press`, rows);
  await p.shot('waiting');
  view = answered(); await p.ev(`window.__tell({ type: 'browser-housekeeping-updated' })`);
  const gone = await p.until(`!document.querySelector('.bprof-going') && document.querySelectorAll('.bprof-forgotten').length === 1`), said = await p.until(`${TOASTS}.includes('Shopping') && ${TOASTS}`), back = await p.until(`document.body.textContent.includes(${J(p.t('{n} unregistered director(ies)', { n: 1 }))})`);
  ok(!!gone && !!said && said.includes(p.t('Deleted {label} — kept aside until you delete it permanently', { label: 'Shopping' })) && !said.includes('vs-old-scratch') && !!back, `② ${lang} ${width}: the drive answered: the rows go, the one set aside is said, the one that stayed counts as a leftover again (its list is folded)`, { gone, said, back });
  await p.shot('answered'); p.close();
}
{ view = waiting(); const p = await page('en', 1280, 800, { blind: true });
  const none = await p.until(`document.body.textContent.includes('Nothing set aside.')`), n = await p.ev(`document.querySelectorAll('.bprof-going').length`);
  ok(!!none && n === 0, 'RED CONTROL (the window does not draw them): «Nothing set aside.» while two folders are on their way', { none, n }); p.close(); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
