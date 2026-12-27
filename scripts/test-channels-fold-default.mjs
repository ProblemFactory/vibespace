#!/usr/bin/env node
// lane channels-fold-default — HEAVY (chrome, zero vendor calls, no product server): the Channels list opens FOLDED (the
// owner, 2026-10-11: "能不能让 channels 默认收缩，不然翻找起来很困难" — his Lark alone opened with 81 conversations). The
// REAL renderChannelsPanel (an esbuild iife of the tree, the test-channels-internal-look harness) in headless chrome, zh,
// over a stub HTTP server: three accounts, 60 conversations — Lark (40, the owner's long list) and Gmail (12) with nothing
// that needs the person, Slack (8, two handed to an agent) — and an in-memory /api/user-state (PATCH merges, so a reload reads what was kept).
// ① first paint: Slack open, Lark and Gmail folded, each folded head saying its count + unread (no row of theirs drawn);
// ② a row that comes to need the person in folded Gmail raises the head's "need attention" + dot — Gmail stays folded,
// the same rows / nodes (no jumping list); ③ the person's open / close is user state and survives a reload both ways;
// ④ the filter finds a row inside folded Gmail (the section opens virtually, only its match, nothing written) and
// clearing it folds Gmail back; ⑤ the phone (390 px) — the same rule, nothing wider than the screen.
// ⑦ B-243d (主开发 r8650, lane nl-mounts): A COUNT A PERSON ACTS ON IS NEVER CUT SILENTLY — at the rail panel's 260 px, in en, zh and ja,
// a FOLDED head with a long account name beside a two-digit «need attention» count: the count stays whole (the name gives way) or its words'
// cut is shown (an ellipsis) — its digits never; at 260, 180 and 140 px (under 160 px of panel the digits stand alone), on the desk; RED: the
// release's markup and rule clip it silently. Pictures fold-<px>-<lang>.png.
// ⑧ row B-adb0 (主开发 r18075, r18200, lane bl-tests-a): THE ACCOUNTS PART, once open, folds by the person's hand alone: the last open section folded by the person, a word of the
// hub (and the echo of the fold) behind it — the part stays open, every head in sight; a page opened with every section folded has the part folded, a filter's
// match opens it while it is typed, and so does a section that comes to stand open in it: one the person opened on another page, an account connected elsewhere whose sign-in is dead.
// ⑨ a page opened while the hub still reads its list (a start: the accounts there, no row yet): nothing is held then; the list lands and Slack, handed to an agent, opens.
// CONTROLS (the bundle rebuilt): the person's choice ignored ⇒ ③ red; the default not held ⇒ ② red; the part's default not held, a folded part that stays folded whatever opens in it, or a default held over a list that does not stand ⇒ ⑧ (and ⑨) red.
// FDF_TREE=<dir> bundles another tree (a base checkout: the suite is red there); FDF_SHOTS=<dir> writes desk.png
// (1100 px), phone.png (390 px) and desk-filter.png.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, anchored, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): the start's own temp folder
// B-1279 slice 4 (主开发 r11298, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channels-fold-default'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const tree = process.env.FDF_TREE ? path.resolve(process.env.FDF_TREE) : repo;
// the RUNNER'S face (主开发 r8956, the train's hosted red): the Actions runner draws DejaVu Sans — ⑦'s pages force it where this machine
// has it (fc-list), as test-channels-i18n's driver does, so the kit reads what the hosted run reads
const FACE = (() => { try { return /DejaVu Sans/.test(require('node:child_process').execFileSync('fc-list', [':', 'family'], { encoding: 'utf8', timeout: 10000 })) ? 'DejaVu Sans' : ''; } catch { return ''; } })();
const SHOTS = process.env.FDF_SHOTS || (process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channels-fold-default') : '');   // the kit's --shots folder too (B-243d)
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail ? '\n      ' + String(detail).slice(0, 900) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the bundle: the REAL panel of the tree (patch = {from, to} rewrites channels-panel.js for a control)
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const dir = scratch('chan-fold-default');
async function bundle(name, patch = null) {
  const entry = `import { renderChannelsPanel } from ${JSON.stringify(path.join(tree, 'src/lib/channels-panel.js'))};
const hs = new Set();
const app = { ws: { onGlobal: (h) => { hs.add(h); return () => hs.delete(h); }, offGlobal: (h) => hs.delete(h), onStateChange() {}, offStateChange() {} },
  wm: { windows: new Map(), createWindow() { throw new Error('no wm in this harness'); } }, openChannel: (a, id) => { window.__opened = [a, id]; } };
window.__fire = (m) => { for (const h of [...hs]) h(m); };
renderChannelsPanel(app, document.getElementById('host'));`;
  const plugins = patch ? [{ name: 'patch', setup(b) { b.onLoad({ filter: /channels-panel\.js$/ }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const p of [].concat(patch)) { if (!s.includes(p.from)) throw new Error('patch anchor missing'); s = s.replace(p.from, p.to); } return { contents: s, loader: 'js' }; }); } }] : [];
  await esbuild.build({ stdin: { contents: entry, resolveDir: tree, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('after.js');
await bundle('nomemory.js', { from: 'const choice = FOLDS ? FOLDS[accountFoldKey(a.id)] : null;', to: 'const choice = null;' }).catch((e) => ok(false, 'CONTROL bundle (no memory)', e.message));
await bundle('foldrelease.js', [{ from: `const [sepEl, nEl, wEl] = need.childNodes;`, to: `const sepEl = { textContent: '' }, nEl = need, wEl = { textContent: '' };` }, { from: `const sepText = needN ? '· ' : '', nText = needN ? whole.slice(0, cut) : '', wText = needN ? whole.slice(cut) : '';`, to: `const sepText = '', nText = needN ? '· ' + whole : '', wText = '';` }, { from: "need.append(chanEl('span', 'chan-sec-fold-sep'), chanEl('span', 'chan-sec-fold-n'), chanEl('span', 'chan-sec-fold-w')); ", to: '' }]).catch((e) => { RED_WHY = RED_WHY || 'the release bundle: ' + e.message; });   // ⑦'s RED: the count's digits and words in ONE span again
await bundle('partanew.js', { from: 'held: ACCOUNTS_FOLD, folds: ', to: 'held: null, folds: ' }).catch((e) => ok(false, 'CONTROL bundle (the part\'s default not held)', e.message));
await bundle('heldshut.js', { from: 'ACCOUNTS_FOLD = partFold.held;', to: 'if (ACCOUNTS_FOLD === true) partFold.folded = ![...curFolds.values()].some((f) => f.virtual); else ACCOUNTS_FOLD = partFold.held;' }).catch((e) => ok(false, 'CONTROL bundle (a folded part stays folded)', e.message));
await bundle('heldearly.js', { from: 'listNow = !!store.wholeGen && channelsListStands(d);', to: 'listNow = true;' }).catch((e) => ok(false, 'CONTROL bundle (held over a list that does not stand)', e.message));
await bundle('heldword.js', { from: 'listNow = !!store.wholeGen && channelsListStands(d);', to: 'listNow = channelsListStands(d);' }).catch((e) => ok(false, 'CONTROL bundle (a partial word read as the list)', e.message));
await bundle('notheld.js', { from: 'if (!DEFAULT_FOLD.has(a.id) && listNow) DEFAULT_FOLD.set(', to: 'DEFAULT_FOLD.set(' }).catch((e) => ok(false, 'CONTROL bundle (default not held)', e.message));

// ── the stub server (synthesized — never the owner's data)
const NOW = Date.now(), H = 3600e3;
const agent = { principal: { id: 'claude:ops', name: 'Ops agent', kind: 'agent' }, source: 'conversation' };
const acct = (id, kind, label) => ({ id, kind, label, connectable: true, enabled: true, auth: { state: 'connected' } });
const adapters = [acct('lark:a', 'lark', 'Lark'), acct('gmail:a', 'gmail', 'Gmail'), acct('slack:a', 'slack', 'Slack')];
const rowsOf = (id, n, title, extra = () => ({})) => Array.from({ length: n }, (_, i) => ({ key: `${id}/c${i}`, adapterId: id, id: 'c' + i, title: `${title} ${i + 1}`, kind: 'group', lastAt: NOW - (i + 1) * 0.7 * H, lastText: `note ${i + 1}`, unread: i % 3, freshness: { state: 'live', seconds: 30 }, ...extra(i) }));
const convs = [
  ...rowsOf('lark:a', 40, '项目群'),
  ...rowsOf('gmail:a', 12, 'Thread', (i) => (i === 9 ? { title: 'Quarterly invoice zeta', lastText: 'Please find the invoice attached' } : {})),
  ...rowsOf('slack:a', 8, '#channel', (i) => (i === 1 || i === 5 ? { assignment: agent } : {})),
];
const digestOf = (ads, cs) => ({ adapters: ads, kinds: [], counts: { all: cs.length, byAdapter: Object.fromEntries(ads.map((a) => [a.id, cs.filter((c) => c.adapterId === a.id).length])) }, heads: Object.fromEntries(ads.map((a) => [a.id, cs.filter((c) => c.adapterId === a.id).slice(0, 30).map((c) => c.key)])), conversations: cs });
const digest = digestOf(adapters, convs);
// ⑦ B-243d: the LONG world — Gmail under a long account name, its 12 rows each needing the person (an @ of them): a two-digit count
const LONG_NAME = 'Quarterly Finance Shared Inbox — Northwest Region';
const adaptersLong = [acct('lark:a', 'lark', 'Lark'), acct('gmail:a', 'gmail', LONG_NAME), acct('slack:a', 'slack', 'Slack')];
const convsLong = convs.map((c) => (c.adapterId === 'gmail:a' ? { ...c, atYou: 1, unread: 3 } : c));
const digestLong = digestOf(adaptersLong, convsLong);
let LONG = false, READING = false;
const digestReading = { ...digestOf(adapters, []), scope: 'first', paused: { files: ['index.json'], lifts: null, reading: { done: 1, of: 2 } } };   // ⑨: the hub's answer while it reads its list (channels-engine digestWalk)
let EARLY = null;   // ⑧'s early draw: the answers of /api/channels kept back until the page has drawn once without them (`&early=1`)
let US = {};   // the user state — PATCH merges top-level keys (the server's rule), a reload reads it back
let patches = 0;
const files = { '/style.css': [path.join(tree, 'public/style.css'), 'text/css'] };
// ⑦'s RED: the release's rule — style.css served with the cure cut (the fold's count unshrinkable inside a fold that clips, the name's wide floor)
let RED_WHY = null;
try {
  const CSS = fs.readFileSync(path.join(tree, 'public/style.css'), 'utf8');
  const red = anchored(anchored(anchored(CSS, '.chan-sec.chan-collapsed .chan-sec-fold { display: inline-flex; align-items: center; gap: 4px; min-width: var(--fold-need-min, 0px);',
    '.chan-sec.chan-collapsed .chan-sec-fold { display: inline-flex; align-items: center; gap: 4px; min-width: 0;', 'the fold\'s floor'),   // stale-pins: kept (the release's fold rule)
    '.chan-sec-fold-need { color: var(--accent); font-weight: 600; display: inline-flex; flex: 0 1 auto; min-width: var(--fold-need-min, 0px); overflow: hidden; }\n.chan-sec-fold-sep, .chan-sec-fold-n { flex: none; }\n.chan-sec-fold-sep, .chan-sec-fold-n, .chan-sec-fold-w { white-space: pre; }   /* a flex item trims its own edge spaces: «· 12 need attention» read «·12need attention» */\n.chan-sec-fold-w { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n.chan-sec-fold-unread { flex: 0 1000 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n.chan-sec.chan-collapsed .chan-sec-name { flex-shrink: 1000; min-width: 0; }\n.chan-sec.chan-collapsed .chan-sec-head .chan-cred-chip { display: none; }\n',
    '.chan-sec-fold-need { color: var(--accent); font-weight: 600; flex-shrink: 0; }\n.chan-sec-fold-unread { min-width: 0; overflow: hidden; text-overflow: ellipsis; }\n', 'the cure'),   // stale-pins: kept (the red rebuilds the release's two lines)
    /\/\* B-243d \(lane nl-mounts\): under 160 px of panel a FOLDED head[\s\S]*?\n\}\n/, '', 'the narrow form');   // stale-pins: kept (the red rebuilds the release's two lines)
  fs.writeFileSync(path.join(dir, 'style-red.css'), red); files['/style-red.css'] = [path.join(dir, 'style-red.css'), 'text/css'];
} catch (e) { RED_WHY = e.message; }   // a tree without the cure (FDF_TREE=<base>): ⑦'s red is said by name, the other legs still read
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (o) => { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/${u.searchParams.get('css') === 'red' ? 'style-red.css' : 'style.css'}"><style>body{margin:0;background:var(--bg-root)} #win{background:var(--bg-window);width:${u.searchParams.get('w') || '520px'};min-height:100vh;box-sizing:border-box;padding:10px 8px}</style>${u.searchParams.get('face') && FACE ? `<style>html, body { font-family: '${FACE}', sans-serif !important; }</style>` : ''}<script>try{localStorage.setItem('vibespace.lang',${JSON.stringify(u.searchParams.get('lang') || 'zh')})}catch{}</script></head><body><div id="win"><div id="host" class="rail-panel rail-panel-channels chan-window"></div></div><script src="/${u.searchParams.get('b') || 'after.js'}"></script>${u.searchParams.get('early') ? `<script>${u.searchParams.get('early') === 'word' ? `window.__fire({ type: 'channels-updated', partial: true, digest: ${JSON.stringify({ ...digest, partial: true, conversations: [] })} }); ` : ''}window.__fire({ type: 'user-state-updated', state: ${JSON.stringify(US)} }); window.__early = document.querySelectorAll('.chan-part[data-part="accounts"]').length + ' part, ' + document.querySelectorAll('.chan-account').length + ' accounts'; fetch('/early-drawn');</script>` : ''}</body></html>`); return; }
  if (/^\/[a-z]+\.js$/.test(u.pathname) && fs.existsSync(path.join(dir, u.pathname.slice(1)))) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, u.pathname.slice(1)))); return; }
  if (files[u.pathname]) { res.writeHead(200, { 'Content-Type': files[u.pathname][1] }); res.end(fs.readFileSync(files[u.pathname][0])); return; }
  if (u.pathname.startsWith('/brand/')) { const f = path.join(tree, 'public', path.normalize(u.pathname)); if (f.startsWith(path.join(tree, 'public/brand/')) && fs.existsSync(f)) { res.writeHead(200, { 'Content-Type': 'image/svg+xml' }); res.end(fs.readFileSync(f)); return; } }
  if (u.pathname === '/api/channels') { const say = () => json(READING ? digestReading : LONG ? digestLong : digest); if (EARLY) EARLY.push(say); else say(); return; }
  if (u.pathname === '/early-drawn') { const kept = EARLY || []; EARLY = null; for (const say of kept) say(); return json({ ok: true }); }
  if (u.pathname === '/api/channels/rows') {
    const q = (u.searchParams.get('q') || '').trim().toLowerCase(), ad = u.searchParams.get('adapter') || u.searchParams.get('adapterId') || '';
    const rows = (LONG ? convsLong : convs).filter((c) => (!ad || c.adapterId === ad) && (!q || [c.title, c.lastText].some((x) => String(x).toLowerCase().includes(q))));
    return json({ rows, next: null, total: rows.length });
  }
  if (u.pathname === '/api/channel-groups') return json({ groups: [] });
  if (u.pathname === '/api/user-state') {
    if (req.method === 'GET') return json(US);
    let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { try { US = { ...US, ...JSON.parse(b) }; patches++; } catch {} json({ ok: true }); }); return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{"error":"not in this harness"}');
});
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const CDP_PORT = await freePort();
const chromeDir = scratch('chan-fold-default-chrome');
// B-1279 slice 4 (主开发 r11298, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); } catch {} for (const d of [chromeDir, dir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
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
  const load = async () => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?${query}` });
    for (let i = 0; i < 80; i++) { await sleep(150); if (await ev(`document.querySelectorAll('.chan-account .chan-sec-head').length === 3`).catch(() => false)) break; }
    await sleep(250);
  };
  await load();
  const shot = async (file) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); const [ww, hh] = await ev(`(() => { const b = document.getElementById('win').getBoundingClientRect(); return [Math.ceil(b.width), Math.ceil(b.height)]; })()`); const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: Math.min(ww, w), height: Math.min(hh, 1400), scale: 1 }, captureBeyondViewport: true }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64')); };
  return { ev, shot, load, close: () => { try { ws.close(); } catch {} } };
}

// every account section as drawn: its fold, the head's words, the rows drawn and VISIBLE
const SECS = `(() => {
  const out = {};
  for (const s of document.querySelectorAll('.chan-account[data-adapter]')) {
    const f = s.querySelector('.chan-sec-fold'), vis = (el) => !!el && el.getBoundingClientRect().height > 0;
    const need = s.querySelector('.chan-sec-fold-need'), news = s.querySelector('.chan-sec-news');
    out[s.dataset.adapter] = { folded: s.classList.contains('chan-collapsed'), fold: s.dataset.fold, count: (s.querySelector('.chan-sec-count') || {}).textContent,
      bits: vis(f) ? f.textContent : '', need: f ? Number(f.dataset.need) : null, needColor: need ? getComputedStyle(need).color : '', dot: vis(news),
      rows: [...s.querySelectorAll('.chan-rows .chan-row')].filter(vis).map((r) => r.textContent.slice(0, 40)), right: Math.round(s.getBoundingClientRect().right) };
  }
  const part = document.querySelector('.chan-part[data-part="accounts"]');
  return { secs: out, accountsFolded: !!(part && part.classList.contains('chan-part-collapsed')), vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth,
    accent: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() };
})()`;
const firstPaint = (S, label) => {
  const { 'lark:a': L, 'gmail:a': G, 'slack:a': K } = S.secs;
  ok(gateOf(K) && !K.folded && K.fold === 'open' && K.rows.length === 8 && gateOf(L) && gateOf(L.folded) && L.fold === 'folded' && L.rows.length === 0 && gateOf(G) && gateOf(G.folded) && G.rows.length === 0 && !S.accountsFolded,
    `${label} ① first paint: Slack (two rows handed to an agent) OPEN with its rows; Lark (40) and Gmail (12) — nothing needs the person — FOLDED, no row of theirs drawn; Accounts open`, JSON.stringify({ L: L && [L.folded, L.fold, L.rows.length], G: G && [G.folded, G.rows.length], K: K && [K.folded, K.rows.length], acc: S.accountsFolded }));
  ok(L.count === '40' && gateOf(/^· \d+ 条未读$/.test(L.bits)) && G.count === '12' && gateOf(/^· 12 条未读$/.test(G.bits)) && !G.dot && !L.dot && K.bits === '',
    `${label} ① each FOLDED head says what is inside — its count and unread ("40 · N 条未读", "12 · 12 条未读"); the open head draws no fold words`, JSON.stringify({ L: [L.count, L.bits], G: [G.count, G.bits], K: K.bits }));
  ok(S.sw <= S.vw && verdictOf(Object.values(S.secs).every((s) => s.right <= S.vw)), `${label} nothing wider than the screen`, JSON.stringify({ vw: S.vw, sw: S.sw }));
};

console.log('§1 desk (1100 px, zh, light): the first paint');
const d = await page(1100, 900, 'b=after.js');
firstPaint(await d.ev(SECS), 'desk');
await d.shot('desk.png');

console.log('§2 a row that comes to need the person in folded Gmail');
const ARRIVE = `(async () => {
  const sec = document.querySelector('.chan-account[data-adapter="gmail:a"]'), box = sec.querySelector('.chan-rows'), kids = box.children.length;
  window.__fire({ type: 'channels-updated', digest: { partial: true, conversations: [{ key: 'gmail:a/c2', adapterId: 'gmail:a', id: 'c2', title: 'Thread 3', kind: 'group', lastAt: Date.now(), lastText: 'please look', unread: 1, freshness: { state: 'live', seconds: 1 }, assignment: ${JSON.stringify(agent)} }] } });
  await new Promise((r) => setTimeout(r, 200));
  const s2 = document.querySelector('.chan-account[data-adapter="gmail:a"]');
  return { same: s2 === sec && s2.querySelector('.chan-rows') === box, kids0: kids };
})()`;
const A = await d.ev(ARRIVE);
const S2 = (await d.ev(SECS)).secs['gmail:a'];
ok(gateOf(A.same) && gateOf(S2.folded) && S2.rows.length === 0 && S2.need === 1 && gateOf(/1 需关注/.test(S2.bits)) && gateOf(S2.dot) && gateOf(S2.needColor) && S2.needColor !== 'rgb(0, 0, 0)',
  '② Gmail stays FOLDED (the same section, the same rows box — no jumping list); its head now says "1 需关注" in the accent and wears the dot', JSON.stringify({ A, S2 }));

console.log('§3 the person\'s open / close is kept — a reload reads it back both ways');
const p0 = patches;
await d.ev(`(() => { document.querySelector('.chan-account[data-adapter="lark:a"] > .chan-sec-head').click(); document.querySelector('.chan-account[data-adapter="slack:a"] > .chan-sec-head').click(); return 1; })()`);
await sleep(300);
ok(patches === p0 + 2 && gateOf(US.channelsPanelFolds) && US.channelsPanelFolds['acct:lark:a'] === false && US.channelsPanelFolds['acct:slack:a'] === true,
  '③ opening Lark and folding Slack write the person\'s choices to user state (`acct:lark:a: false`, `acct:slack:a: true`)', JSON.stringify({ patches: patches - p0, folds: US.channelsPanelFolds }));
await d.load();
const R = (await d.ev(SECS)).secs;
ok(gateOf(R['lark:a']) && !R['lark:a'].folded && R['lark:a'].rows.length === 30 && gateOf(R['slack:a'].folded) && R['slack:a'].rows.length === 0 && verdictOf(R['gmail:a'].folded),
  '③ after a RELOAD: Lark open (its first 30 rows) and Slack folded — the remembered fold wins over the default both ways', JSON.stringify(Object.fromEntries(Object.entries(R).map(([k, v]) => [k, [v.folded, v.rows.length]]))));

console.log('§4 the filter finds a row inside a folded section');
await d.ev(`(() => { document.querySelector('.chan-account[data-adapter="lark:a"] > .chan-sec-head').click(); return 1; })()`);
await sleep(200);
const p1 = patches;
const FIND = (q) => `(async () => { const i = document.querySelector('input[data-channel-filter]'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })); await new Promise((r) => setTimeout(r, 700)); return 1; })()`;
await d.ev(FIND('invoice zeta'));
const Q = (await d.ev(SECS)).secs;
ok(Q['gmail:a'].fold === 'filter' && !Q['gmail:a'].folded && Q['gmail:a'].rows.length === 1 && gateOf(/Quarterly invoice zeta/.test(Q['gmail:a'].rows[0])) && gateOf(Q['slack:a'].folded) && verdictOf(Q['lark:a'].folded),
  '④ typing "invoice zeta": folded Gmail opens VIRTUALLY with its one match; Slack and Lark (no match) keep their folds', JSON.stringify(Object.fromEntries(Object.entries(Q).map(([k, v]) => [k, [v.fold, v.rows]]))));
await d.shot('desk-filter.png');
await d.ev(FIND(''));
const C = (await d.ev(SECS)).secs;
ok(gateOf(C['gmail:a'].folded) && C['gmail:a'].fold === 'folded' && C['gmail:a'].rows.length === 0 && patches === p1 && !('acct:gmail:a' in US.channelsPanelFolds),
  '④ the filter cleared: Gmail is folded again — the virtual open was never written (no PATCH)', JSON.stringify({ g: C['gmail:a'], patches: patches - p1 }));
d.close();

console.log('§5 phone (390 px): the same rule');
US = {};
const ph = await page(390, 844, 'b=after.js&w=100%25');
firstPaint(await ph.ev(SECS), 'phone');
await ph.shot('phone.png');
ph.close();

console.log('§6 CONTROLS: the bundle rebuilt without each half');
if (fs.existsSync(path.join(dir, 'nomemory.js'))) {
  US = {};
  const c1 = await page(1100, 900, 'b=nomemory.js');
  await c1.ev(`(() => { document.querySelector('.chan-account[data-adapter="lark:a"] > .chan-sec-head').click(); return 1; })()`);
  await sleep(300);
  await c1.load();
  const X = (await c1.ev(SECS)).secs['lark:a'];
  ok(gateOf(US.channelsPanelFolds) && US.channelsPanelFolds['acct:lark:a'] === false && verdictOf(X.folded), 'CONTROL: the person\'s choice ignored — the open was written yet Lark is folded again after the reload (leg ③ would be red)', JSON.stringify({ folds: US.channelsPanelFolds, X }));
  c1.close();
}
if (fs.existsSync(path.join(dir, 'notheld.js'))) {
  US = {};
  const c2 = await page(1100, 900, 'b=notheld.js');
  await c2.ev(ARRIVE);
  const Y = (await c2.ev(SECS)).secs['gmail:a'];
  ok(!Y.folded && Y.rows.length === 12, 'CONTROL: the default re-decided at every draw — the arriving row OPENS Gmail under the person\'s hand (leg ② would be red)', JSON.stringify(Y));
  c2.close();
}

console.log('§8 row B-adb0: the Accounts part, once open, folds by the person\'s hand alone');
// the person folds the last open section (Slack); then the hub speaks: a word of its own, or the echo of the fold. What stands of the part, and of the heads in it
const LASTFOLD = (road) => `(async () => {
  const sec = (id) => document.querySelector('.chan-account[data-adapter="' + id + '"]'), frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const at = () => { const p = document.querySelector('.chan-part[data-part="accounts"]'); return { part: p.classList.contains('chan-part-collapsed') ? 'folded' : 'open', open: [...document.querySelectorAll('.chan-account[data-adapter]')].filter((s) => !s.classList.contains('chan-collapsed')).length, heads: [...document.querySelectorAll('.chan-account .chan-sec-head')].filter((h) => h.getBoundingClientRect().height > 0).length }; };
  const of = window.fetch; let save = null; window.fetch = (u, o) => { const r = of(u, o); if (o && o.method === 'PATCH') save = r; return r; };
  const from = at(); sec('slack:a').querySelector('.chan-sec-head').click(); const pressed = at(); window.fetch = of;
  if (${JSON.stringify(road)} === 'word') window.__fire({ type: 'channels-updated', digest: { partial: true, conversations: [] } });
  else { await save; await new Promise((r) => setTimeout(r, 0)); window.__fire({ type: 'user-state-updated', state: await (await fetch('/api/user-state')).json() }); }   // behind its save's answer: an echo that comes while the save is out is passed over
  let after = at(); for (let i = 0; i < 20; i++) { await frame(); after = at(); }
  return { from, pressed, after };
})()`;
const stood = (x) => J8(x.from) === J8({ part: 'open', open: 1, heads: 3 }) && J8(x.pressed) === J8({ part: 'open', open: 0, heads: 3 }), J8 = (x) => JSON.stringify(x);
for (const road of ['word', 'echo']) {
  US = {};
  const p8 = await page(1100, 900, 'b=after.js');
  const X = await p8.ev(LASTFOLD(road));
  ok(stood(X) && X.after.part === 'open' && X.after.heads === 3 && X.after.open === 0, `⑧ the last open section folded, then ${road === 'word' ? 'a word of the hub' : 'the echo of the fold'}: the Accounts part stays open, its three heads in sight`, J8(X));
  if (road === 'echo') {
    // a fresh page: every section folded by the person's choices ⇒ the part folded, as designed; a filter's match opens it, cleared it is folded again
    await p8.load();
    const all = await p8.ev(SECS), n0 = patches;
    await p8.ev(FIND('invoice zeta')); const typed = await p8.ev(SECS);
    await p8.ev(FIND('')); const cleared = await p8.ev(SECS);
    await p8.ev(`(() => { window.__fire({ type: 'user-state-updated', state: { channelsPanelFolds: { 'acct:slack:a': true, 'acct:lark:a': false } } }); return 1; })()`);
    const other = await p8.ev(SECS);
    ok(all.accountsFolded === true && typed.accountsFolded === false && typed.secs['gmail:a'].rows.length === 1 && cleared.accountsFolded === true && patches === n0,
      '⑧ a page opened with every section folded has the part folded; the filter\'s match is in sight while it is typed; cleared, the part is folded again and nothing was written', J8({ all: all.accountsFolded, typed: typed.accountsFolded, rows: typed.secs['gmail:a'].rows, cleared: cleared.accountsFolded, patches: patches - n0 }));
    ok(other.accountsFolded === false && other.secs['lark:a'].folded === false && other.secs['lark:a'].rows.length > 0, '⑧ …and a section another page opened is in sight here too: the part opens with it', J8({ part: other.accountsFolded, lark: other.secs['lark:a'].folded, rows: other.secs['lark:a'].rows.length }));
    await p8.ev(`(() => { window.__fire({ type: 'user-state-updated', state: { channelsPanelFolds: { 'acct:slack:a': true, 'acct:lark:a': true } } }); return 1; })()`);
    const again = await p8.ev(SECS); ok(again.accountsFolded === false && again.secs['lark:a'].folded === true, '⑧ …it is folded there again: the section folds, the part stays open', J8({ part: again.accountsFolded, lark: again.secs['lark:a'].folded }));
  }
  p8.close();
  if (fs.existsSync(path.join(dir, 'partanew.js'))) {
    US = {};
    const r8 = await page(1100, 900, 'b=partanew.js');
    const Y = await r8.ev(LASTFOLD(road));
    ok(stood(Y) && Y.after.part === 'folded' && Y.after.heads === 0, `RED (as it was, the part's default worked out anew at every draw): ${road === 'word' ? 'the hub\'s word' : 'the echo'} folds the whole part under the hand, no head in sight`, J8(Y));
    r8.close();
  }
}
// 主开发 r18200: the page stands with every section folded and the part with them; on another device an account is connected whose sign-in is dead (the hub's whole word says it). The account, its red line and
// Reconnect are in sight here, at the desk's width and at a phone's; and so they are for who opens the page afterwards
const DEAD = { ...acct('gmail:b', 'gmail', 'Gmail 2'), authState: 'expired', authSince: NOW - H }, digestDead = digestOf([...adapters, DEAD], convs);
const REDLINE = `(() => { const s = document.querySelector('.chan-account[data-adapter="gmail:b"]'), box = (x) => { const r = x && x.getBoundingClientRect(); return !!r && r.width > 0 && r.height > 0 && r.left >= 0 && r.right <= innerWidth + 1; }; return { part: document.querySelector('.chan-part[data-part="accounts"]').classList.contains('chan-part-collapsed') ? 'folded' : 'open', open: s ? !s.classList.contains('chan-collapsed') : null, head: box(s && s.querySelector('.chan-sec-head')), line: box(s && s.querySelector('.chan-sec-reauth')), button: box(s && s.querySelector('.chan-sec-reauth-btn')) }; })()`;
for (const [w, h, where, q] of [[1100, 900, 'desk', ''], [390, 844, 'phone', '&w=100%25']]) for (const [b, own] of [['after.js', true], ['heldshut.js', false]]) if (fs.existsSync(path.join(dir, b))) {
  US = { channelsPanelFolds: { 'acct:slack:a': true } };
  const pd = await page(w, h, `b=${b}${q}`), before = await pd.ev(REDLINE);
  await pd.ev(`(async () => { window.__fire(${J8({ type: 'channels-updated', digest: digestDead })}); for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(() => r())); return 1; })()`);
  const x = await pd.ev(REDLINE), formed = before.part === 'folded' && before.open === null && x.open === true;
  if (own) ok(formed && x.part === 'open' && x.head && x.line && x.button, `⑧ ${where}: an account connected on another device needs its sign-in: the part opens with it, its red line and Reconnect in sight`, J8({ before, x }));
  else ok(formed && x.part === 'folded' && !x.head && !x.line && !x.button, `RED (d3b8514ec, a folded part stays folded), ${where}: the account stands open in it and nobody sees it`, J8({ before, x }));
  pd.close();
}
US = {};
// a draw before the hub's first answer (another page's fold came in, the person typed): no account stands in it, and it decides nothing
for (const [b, own] of [['after.js', true], ['heldearly.js', false]]) if (fs.existsSync(path.join(dir, b))) {
  US = { channelsPanelFolds: { 'acct:slack:a': true } }; EARLY = [];
  const pe = await page(1100, 900, `b=${b}&early=1`);
  const drawn = await pe.ev('window.__early'), E = await pe.ev(SECS), secs = Object.values(E.secs);
  const formed = drawn === '1 part, 0 accounts' && EARLY === null && secs.length === 3 && secs.every((s) => s.folded);
  if (own) ok(formed && E.accountsFolded === true, '⑧ a draw before the first answer decides nothing: the list lands with every section folded, and the part is folded, as designed', J8({ drawn, part: E.accountsFolded }));
  else ok(formed && E.accountsFolded === false, 'RED (the default decided at any draw): the empty draw before the first answer holds the part open for the page', J8({ drawn, part: E.accountsFolded }));
  pe.close();
}
// …and with a partial word of the hub before that answer: it names the accounts and no row, so nothing in them seems to need the person yet
for (const [b, own] of [['after.js', true], ['heldword.js', false]]) if (fs.existsSync(path.join(dir, b))) {
  US = { channelsPanelFolds: {} }; EARLY = [];   // no fold chosen, yet the folds are in the word: without them the panel draws nothing before that answer
  const pw = await page(1100, 900, `b=${b}&early=word`);
  const drawn = await pw.ev('window.__early'), E = await pw.ev(SECS), slack = E.secs['slack:a'].folded, formed = drawn === '1 part, 3 accounts' && EARLY === null;
  if (own) ok(formed && slack === false && E.accountsFolded === false, '⑧ a partial word before the first answer decides nothing: the list lands, and the account that needs the person stands open in an open part', J8({ drawn, slack, part: E.accountsFolded }));
  else ok(formed && slack === true && E.accountsFolded === true, 'RED (a partial word read as the list): that account and the whole part stay folded for the page', J8({ drawn, slack, part: E.accountsFolded }));
  pw.close();
}
US = {};

console.log('§9 a page opened while the hub still reads its list');
// the read lands and the hub says the whole list; what stands of the sections before and behind it
const LANDS = `(async () => {
  const at = () => ({ part: document.querySelector('.chan-part[data-part="accounts"]').classList.contains('chan-part-collapsed') ? 'folded' : 'open', open: [...document.querySelectorAll('.chan-account[data-adapter]')].filter((s) => !s.classList.contains('chan-collapsed')).map((s) => s.dataset.adapter).join() });
  const reading = at();
  window.__fire({ type: 'channels-updated', digest: ${J8({ ...digest, scope: 'first', paused: null })} });
  for (let i = 0; i < 20; i++) await new Promise((r) => requestAnimationFrame(() => r()));
  return { reading, landed: at() };
})()`;
for (const [b, own] of [['after.js', true], ['heldearly.js', false]]) if (fs.existsSync(path.join(dir, b))) {
  US = {}; READING = true;
  const p9 = await page(1100, 900, `b=${b}`);
  READING = false;
  const X = await p9.ev(LANDS);
  if (own) ok(J8(X.reading) === J8({ part: 'folded', open: '' }) && J8(X.landed) === J8({ part: 'open', open: 'slack:a' }), '⑨ no row stands yet: every section folded, nothing held; the list lands: Slack (two rows handed to an agent) opens, the part with it', J8(X));
  else ok(J8(X.reading) === J8({ part: 'folded', open: '' }) && J8(X.landed) === J8({ part: 'folded', open: '' }), 'RED (as it was, the default held over a list not read yet): what needs the person stays folded for the life of the page', J8(X));
  p9.close();
}
US = {};

console.log('§7 B-243d: a folded head\'s «need attention» count — its digits always whole; its words cut only with an ellipsis');
// the folded Gmail head as drawn, on the DESK (a 1100 px viewport; the panel's own width set): the count's DIGITS by a text range (the
// same measure for the release's one-span markup), the need span against the fold's and the head's edges, the words' own cut
const HEADFIT = `(() => {
  const s = document.querySelector('.chan-account[data-adapter="gmail:a"]'); if (!s) return null;
  const h = s.querySelector('.chan-sec-head'), f = s.querySelector('.chan-sec-fold'), need = s.querySelector('.chan-sec-fold-need'), name = s.querySelector('.chan-sec-name');
  const r = (el) => el.getBoundingClientRect(), R = (x) => Math.round(x * 10) / 10, n = String(f.dataset.need);
  let rr = null; const tw = document.createTreeWalker(need, NodeFilter.SHOW_TEXT);
  for (let x = tw.nextNode(); x && !rr; x = tw.nextNode()) { const k = x.data.indexOf(n); if (k >= 0) { const g = document.createRange(); g.setStart(x, k); g.setEnd(x, k + n.length); rr = g.getBoundingClientRect(); } }
  const edge = Math.min(r(need).right, r(f).right, r(h).right) + 0.5;
  const w = s.querySelector('.chan-sec-fold-w'), wordsCut = !!w && w.scrollWidth > w.clientWidth + 1, wordsShown = wordsCut && getComputedStyle(w).textOverflow === 'ellipsis' && w.clientWidth >= 4;   // an ellipsis needs its own room to be SEEN
  const clipped = r(need).right > r(f).right + 0.5 || r(f).right > r(h).right + 0.5 || need.scrollWidth > need.clientWidth + 1;
  // the sentence's spaces are DRAWN where its words are (a flex item trims its own edge spaces): the separator's trailing space and the
  // words' leading one each have a box of real width (a trimmed space has none; innerText cannot tell — it parts flex items itself)
  const spaceW = (el, at) => { const t = el && el.firstChild; if (!t || !t.data || t.data[at] !== ' ') return 1; const g = document.createRange(); g.setStart(t, at); g.setEnd(t, at + 1); return g.getBoundingClientRect().width; };
  const sepEl = need.querySelector('.chan-sec-fold-sep');
  const spaced = !w || getComputedStyle(w).display === 'none' || ((!sepEl || spaceW(sepEl, sepEl.textContent.length - 1) > 0.5) && spaceW(w, 0) > 0.5);
  return { folded: s.classList.contains('chan-collapsed'), needN: Number(n), text: need.textContent, digits: !!rr && rr.width > 0 && rr.right <= edge,
    whole: !clipped && !wordsCut, cutShown: !clipped && wordsShown, clipped, spaced, rendered: need.innerText, nameGave: !!name && (name.scrollWidth > name.clientWidth + 1 || name.clientWidth === 0),
    at: { digits: rr ? [R(rr.left), R(rr.right)] : null, need: R(r(need).right), fold: R(r(f).right), head: R(r(h).right) } };
})()`;
LONG = true;
const fits = {};
for (const px of [260, 180, 140]) for (const lang of ['en', 'zh', 'ja']) {
  US = { channelsPanelFolds: { 'acct:gmail:a': true } };   // folded by the person's own choice (a section that needs the person opens by default)
  const pg = await page(1100, 700, `b=after.js&w=${px}px&lang=${lang}&face=runner`);
  fits[`${lang}-${px}`] = await pg.ev(HEADFIT);
  await pg.ev(`(() => { const s = document.querySelector('.chan-account[data-adapter="gmail:a"]'); if (s) s.scrollIntoView({ block: 'center' }); return 1; })()`);   // the folded head IN the picture (a narrow panel scrolls it below)
  await sleep(150);
  await pg.shot(`fold-${px}-${lang}.png`);
  pg.close();
}
const F = Object.entries(fits);
ok(F.length === 9 && F.every(([, v]) => v && v.folded && v.needN === 12 && v.digits && !v.clipped && (v.whole || v.cutShown) && v.spaced),
  `⑦ B-243d: a FOLDED head (a long account name, 12 needing the person) at 260, 180 and 140 px (under 160 px of panel the digits stand alone, the sentence on the count's title) in en, zh and ja — the count's DIGITS whole, its words whole or cut WITH an ellipsis, never clipped at the fold's edge, its spaces drawn: ${F.map(([k, v]) => `${k} ${v && v.whole ? 'whole' : v && v.cutShown ? 'words cut, shown' : `BAD(${!v ? 'no head' : [!v.digits && 'digits', v.clipped && `clipped: need ${v.at.need} fold ${v.at.fold} head ${v.at.head}`, !v.spaced && 'spaces'].filter(Boolean).join(', ') || 'words'})`}`).join(' · ')} — the face: ${FACE || 'this machine\'s own (no DejaVu Sans here)'}`, JSON.stringify(fits));
ok(F.every(([, v]) => v && v.nameGave), '⑦ …the account\'s name gave way first (its own ellipsis, or out of the way: its tile names the account)', JSON.stringify(F.map(([k, v]) => [k, v && v.nameGave])));
if (RED_WHY) ok(false, `⑦ RED not built: ${RED_WHY}`);
else {
  // RED: the release — its markup (the count in one span, foldrelease.js — the stub serves a bundle named by letters only) and its rule (style.css served with the cure cut) — at the SAME
  // widths, ja (where it was seen): the count cut at the fold's edge with nothing shown
  const reds = {};
  for (const px of [260, 180]) {
    US = { channelsPanelFolds: { 'acct:gmail:a': true } };
    const pr = await page(1100, 700, `b=foldrelease.js&w=${px}px&lang=ja&css=red&face=runner`);
    reds[px] = await pr.ev(HEADFIT);
    pr.close();
  }
  ok(Object.values(reds).every((X) => !!X && X.folded && X.clipped && !X.cutShown), 'RED (the release\'s markup and rule, ja, 260 and 180 px): the count CLIPPED at the fold\'s edge with nothing shown', JSON.stringify(reds));
}
LONG = false; US = {};
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass} passed, 0 failed)`);
process.exit(fail ? 1 : 0);
