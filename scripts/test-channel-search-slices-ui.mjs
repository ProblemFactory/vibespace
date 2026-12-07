#!/usr/bin/env node
// B-5ab4 STEP 4 (lane lg-providers, 主开发 r9495 / r9583) — HEAVY (chrome, zero vendor calls, no product server): WHAT A PERSON SEES
// OF THE SEARCH IN SLICES. The REAL renderChannelsPanel and its search dialog (openSearchResults, an esbuild iife of the tree — the
// walk card's harness) in headless chrome over a stub HTTP server that answers the message search in SLICES, its second slice HELD
// until the suite lets it go: ① RUNNING — the first slice's hits shown at once, the line «Searching… N of M conversations read», Stop
// shown; ② the END — the next slice asked by itself, its hits added, «Searched the M conversations saved here», Stop gone; ③ a search
// with no match says «No message matches.» only after its last slice; ④ Stop while a slice runs posts the stop for this page's own
// id and the line says what was read; desk (1100 px) and phone (390 px), en and zh; ⑤ CONTROL (the bundle rebuilt from a copy whose
// dialog asks no next slice): ② is red. VS_UI_SHOTS_DIR=<dir> (the kit's --shots) writes, in its test-channel-search-slices-ui folder,
// running-en-desk.png … end-zh-phone.png (the pictures of the line, 主开发 r7403 (1)).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: the browser starts through THE ONE SCRUB — its own home and temp folder in its root

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channel-search-slices-ui') : '';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the bundle: the REAL panel of the tree; the search dialog opened as the panel opens it (patch rewrites channels-panel.js for the control)
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const dir = scratch('chan-search-slices-ui');
async function bundle(name, patch = null) {
  const entry = `import { renderChannelsPanel, openSearchResults } from ${JSON.stringify(path.join(repo, 'src/lib/channels-panel.js'))};
const hs = new Set();
const app = { ws: { onGlobal: (h) => { hs.add(h); return () => hs.delete(h); }, offGlobal: (h) => hs.delete(h), onStateChange() {}, offStateChange() {} },
  wm: { windows: new Map(), createWindow() { throw new Error('no wm in this harness'); } }, openChannel: (a, id) => { window.__opened = [a, id]; } };
renderChannelsPanel(app, document.getElementById('host'));
window.__search = (q) => openSearchResults(app, { adapterIds: ['acct'], q });`;
  const plugins = patch ? [{ name: 'patch', setup(b) { b.onLoad({ filter: /channels-panel\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(patch.from)) throw new Error('patch anchor missing'); return { contents: s.replace(patch.from, patch.to), loader: 'js' }; }); } }] : [];
  await esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('after.js');
await bundle('nonext.js', { from: '      while (my === gen && !ended && going()) {', to: '      while (false) {' }).catch((e) => ok(false, 'CONTROL bundle (no next slice)', e.message));

// ── the stub server: one account, its message search answered in slices (made up — never anyone's data)
const NOW = Date.now(), H = 3600e3;
const ACCT = { id: 'acct', kind: 'slack', label: 'Workspace', connectable: true, enabled: true, auth: { state: 'connected', user: 'Member' }, authState: 'ok', authCause: null, authSince: null, presets: [], credentials: [], walkKind: null, walkWhy: null, walkBounded: false, walk: null, walkLogBytes: null };
const hit = (i) => ({ key: `acct/c${i}`, convId: `c${i}`, title: `Room ${i}`, record: { vendorId: `m${i}`, at: NOW - i * H, author: { id: 'u1', name: 'userA' }, text: `the budget, made-up line ${i}`, kind: 'message' } });
// q → its slices: [first, second]; the second HELD until the suite lets it go
const SLICES = {
  budget: [{ results: [hit(1), hit(2), hit(3)], files: 10, total: 40, unread: 0, next: 'n1', nextAt: NOW - 5 * H }, { results: [hit(6), hit(7)], files: 30, total: 40, unread: 0, next: null, nextAt: null }],
  nomatch: [{ results: [], files: 20, total: 40, unread: 0, next: 'm1', nextAt: NOW - 9 * H }, { results: [], files: 20, total: 40, unread: 0, next: null, nextAt: null }],
  stopme: [{ results: [hit(1)], files: 10, total: 40, unread: 0, next: 's1', nextAt: NOW - 5 * H }, { results: [hit(4)], files: 30, total: 40, unread: 0, next: null, nextAt: null }],
};
let held = [];   // the held second slices: resolvers
const release = () => { const h = held; held = []; for (const r of h) r(); };
const stops = [], asks = [];
const files = { '/style.css': [path.join(repo, 'public/style.css'), 'text/css'] };
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (o, st = 200) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/') { const lang = u.searchParams.get('lang') === 'zh' ? 'zh' : 'en'; res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:var(--bg-root)} #win{background:var(--bg-window);min-height:100vh;box-sizing:border-box;padding:10px 8px}</style><script>try{localStorage.setItem('vibespace.lang',${JSON.stringify(lang)})}catch{}</script></head><body><div id="win"><div id="host" class="rail-panel rail-panel-channels chan-window"></div></div><script src="/${u.searchParams.get('b') || 'after.js'}"></script></body></html>`); return; }
  if (/^\/[a-z]+\.js$/.test(u.pathname) && fs.existsSync(path.join(dir, u.pathname.slice(1)))) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, u.pathname.slice(1)))); return; }
  if (files[u.pathname]) { res.writeHead(200, { 'Content-Type': files[u.pathname][1] }); res.end(fs.readFileSync(files[u.pathname][0])); return; }
  if (u.pathname === '/api/channels') return json({ adapters: [ACCT], kinds: [], counts: { all: 0, byAdapter: { acct: 0 } }, heads: { acct: [] }, conversations: [] });
  if (u.pathname === '/api/channels/rows') return json({ rows: [], next: null, total: 0 });
  if (u.pathname === '/api/channel-groups') return json({ groups: [] });
  if (u.pathname === '/api/user-state') { if (req.method === 'GET') return json({}); req.on('data', () => {}); req.on('end', () => json({ ok: true })); return; }
  if (u.pathname === '/api/channels/search/stop' && req.method === 'POST') { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => { try { stops.push(JSON.parse(b || '{}').who || ''); } catch { stops.push('?'); } json({ ok: true, stopped: 1 }); }); return; }
  if (u.pathname === '/api/channels/search') {
    const q = String(u.searchParams.get('q') || ''), from = u.searchParams.get('from');
    asks.push({ q, slice: u.searchParams.get('slice'), who: u.searchParams.get('who') || '', from });
    const s = SLICES[q];
    if (!s) return json({ ok: true, results: [], files: 0, total: 0, unread: 0, next: null });
    if (!from) return json({ ok: true, ...s[0], vendorSearch: null });
    held.push(() => json({ ok: true, ...s[1] }));   // the second slice waits for the suite
    return;
  }
  json({ error: 'not in this harness' }, 404);
});
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const CDP_PORT = await freePort();
const chromeRoot = scratch('chan-search-slices-chrome');
const chromeHome = path.join(chromeRoot, 'home'), chromeTmp = path.join(chromeRoot, 'tmp'), chromeDir = path.join(chromeRoot, 'profile');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeTmp, { recursive: true, mode: 0o700 }); fs.mkdirSync(chromeDir, { recursive: true });
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { wait: 'browser', suite: 'test-channel-search-slices-ui', env: driverEnv(process.env, { roots: [chromeRoot], home: chromeHome, tmp: chromeTmp, runnerNames: false }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); } catch {} for (const d of [chromeRoot, dir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
async function page(w, h, query) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?${query}` });
  for (let i = 0; i < 80; i++) { await sleep(150); if (await ev('typeof window.__search === "function"').catch(() => false)) break; }
  const shot = async (file) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    await cdp('Page.bringToFront');
    await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
    const r = await cdp('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
  };
  return { ev, shot, close: () => { try { ws.close(); } catch {} } };
}
// the dialog as drawn: its status line, section one's coverage note, its hits, whether Stop shows
const READ = `(() => { const d = document.getElementById('chan-search-dialog'); if (!d) return null; const st = d.querySelector('.chan-flow-status'); const note = d.querySelector('.chan-search-saved .chan-search-cov'); const stop = d.querySelector('.chan-search-stop');
  return { status: st ? st.textContent.trim() : null, note: note ? note.textContent.trim() : null, hits: d.querySelectorAll('.chan-search-saved .chan-search-hit').length, stop: !!(stop && !stop.hidden && stop.offsetParent !== null), w: d.getBoundingClientRect().width }; })()`;
const until = async (p, fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await p.ev(READ).catch(() => null); if (v && fn(v)) return v; await sleep(120); } return null; };   // its bound run out: null (a timed-out mark — test-ci-gate's census), never its last read
const WORDS = {
  en: { running: 'Searching… 10 of 40 conversations read', end: 'Searched the 40 conversations saved here', none: 'No message matches.', bounded: 'Searched the 10 most recently active of 40 conversations saved here' },
  zh: { running: '正在搜索… 已读 40 个对话中的 10 个', end: '搜了本机保存的 40 个对话' },
};
try {
  for (const lang of ['en', 'zh']) for (const [view, w, h] of [['desk', 1100, 900], ['phone', 390, 844]]) {
    const label = `${view} ${lang}`;
    console.log(`§ ${label}: a search in slices — running, then its end`);
    const p = await page(w, h, `lang=${lang}`);
    await p.ev(`window.__search('budget')`);
    const run = await until(p, (v) => v.hits >= 3 && v.note === WORDS[lang].running);
    ok(!!run && run.hits === 3 && run.note === WORDS[lang].running && run.stop && run.w <= w, `${label} ① RUNNING: the first slice's three hits shown at once, «${WORDS[lang].running}», Stop shown — the next slice asked by itself`, JSON.stringify(run));
    ok(asks.some((a) => a.q === 'budget' && a.from === 'n1' && a.slice === '1' && a.who), `${label} ① the next slice asked with the first one's next and this page's own id (no press)`, JSON.stringify(asks.slice(-3)));
    await p.shot(`running-${lang}-${view}.png`);
    release();
    const end = await until(p, (v) => v.hits === 5 && v.note === WORDS[lang].end && !v.stop);
    ok(!!end && end.hits === 5 && end.note === WORDS[lang].end && !end.stop, `${label} ② the END: the second slice's hits added in their place (5), «${WORDS[lang].end}», Stop gone`, JSON.stringify(end));
    await p.shot(`end-${lang}-${view}.png`);
    if (lang === 'en' && view === 'desk') {
      console.log('§ ③ no match: «No message matches.» only after the last slice; ④ Stop');
      await p.ev(`document.querySelectorAll('#chan-search-dialog').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); })`);
      await p.ev(`window.__search('nomatch')`);
      const mid = await until(p, (v) => v.note === 'Searching… 20 of 40 conversations read');
      ok(!!mid && mid.status !== WORDS.en.none && mid.stop, `③ while a slice is out: the status is NOT «No message matches.» («${mid && mid.status}»)`, JSON.stringify(mid));
      release();
      const nm = await until(p, (v) => v.status === WORDS.en.none);
      ok(!!nm && nm.status === WORDS.en.none && nm.note === WORDS.en.end, '③ after the LAST slice: «No message matches.», «Searched the 40 conversations saved here»', JSON.stringify(nm));
      await p.ev(`document.querySelectorAll('#chan-search-dialog').forEach((x) => { const c = x.closest('.modal-overlay') || x; c.remove(); })`);
      const s0 = stops.length;
      await p.ev(`window.__search('stopme')`);
      await until(p, (v) => v.stop && v.hits >= 1);
      await p.ev(`(() => { const b = document.querySelector('#chan-search-dialog .chan-search-stop'); if (b) b.click(); return !!b; })()`);
      const st = await until(p, (v) => !v.stop && v.note === WORDS.en.bounded);
      ok(stops.length > s0 && !!stops[stops.length - 1] && !!st && !st.stop && st.note === WORDS.en.bounded && st.hits === 1, `④ STOP while a slice runs: the stop posted for this page's own id, Stop gone, the line says what was read («${WORDS.en.bounded}»)`, JSON.stringify({ st, stops: stops.slice(s0) }));
      release();
      await sleep(400);
      const after = await p.ev(READ);
      ok(after && after.hits === 1, '④ the held slice answered AFTER Stop adds nothing', JSON.stringify(after));
    }
    p.close();
  }
  console.log('§ ⑤ CONTROL: the dialog asks no next slice');
  const c = await page(1100, 900, 'lang=en&b=nonext.js');
  await c.ev(`window.__search('budget')`);
  await sleep(600); release();
  const ce = await until(c, (v) => v.hits === 5 && v.note === WORDS.en.end, 2500);
  ok(!(ce && ce.hits === 5 && ce.note === WORDS.en.end), `⑤ CONTROL (a copy whose dialog asks no next slice): the END never comes (${ce ? ce.hits : '?'} hits, «${ce && ce.note}») — ② would go red`, JSON.stringify(ce));
  c.close();
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
release();
report();
