#!/usr/bin/env node
// Sidebar lazy-folder scroll preservation (2.228.3, recurring user report:
// "scroll down, click a card's expand arrow → the list jumps back to the
// top"). Mechanism under test: a re-render resets every lazy folder to an
// EMPTY pending div, the list's scrollHeight collapses, and _render()'s
// scrollTop restore clamps to ~0 before the IntersectionObserver can
// materialize anything. The fix reserves each folder's previous height
// (_lazyHeights in _render → minHeight in _observeFolder). This drives the
// REAL render/observer/clamp machinery in a throwaway worktree server +
// headless chrome (raw CDP), feeding _renderGrouped synthetic folders.
// + (lane backend-icons) the 后端 filter popover's backend marks seen PAINTED at 1×/2× DPR, every BACKEND_META
// iconSrc loading as an image — with RED controls (their section below).
// + (row B-0add) the list's place is written back late only where nobody moved the list since the render — its section below.
// + (主开发 r19458) a status word of one of 190 conversations is written on its card: no card is replaced, and its place, its group's count and its open history follow — the section at the end.
// + (task 29) a run of changes in the groups is drawn together, and not under a hand — in that section.
// Run: node scripts/test-sidebar-scroll.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf } from './lib/check.mjs';
import { buildClientBundle } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 3 (主开发 r11149, lane bl-ci): the start's own temp folder
// B-1279 slice 3 (主开发 r11149, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-sidebar-scroll'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const root = mintRoot('scroll-smoke'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) {
  execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

fs.mkdirSync(path.join(root, 'home'), { recursive: true }); // the hub's HOME lies in its root (hub-boot.mjs)
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, VIBESPACE_SKIP_AGENT_HOOKS: '1', HOME: path.join(root, 'home') } });
// B-1279 slice 3 (主开发 r11149, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--disable-background-timer-throttling', `--user-data-dir=${scratch('scroll-smoke-chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });

const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(scratch('scroll-smoke-chrome'), { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);

await hub.ready();

const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
});
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaljs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};

await cdp('Runtime.enable');
ws.on('message', (d) => { const m = JSON.parse(d);
  if (m.method === 'Runtime.consoleAPICalled') { try { console.log('[page]', m.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 500)); } catch {} }
  if (m.method === 'Runtime.exceptionThrown') { try { console.log('[pageEX]', m.params.exceptionDetails?.exception?.description?.slice(0, 300) || JSON.stringify(m.params.exceptionDetails).slice(0, 200)); } catch {} }
});
await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
for (let i = 0; i < 60; i++) { if (await evaljs('!!(window.app && window.app.sidebar && window.app.sidebar.listEl)').catch(() => false)) break; await sleep(400); }

// Fresh profile starts rail-collapsed (44px strip, main panel width 0) — a
// zero-height scroller makes every scroll op a no-op. Expand like a user:
// click the active rail item (re-click while collapsed EXPANDS per 2.177.0).
await evaljs(`(() => { window.app.sidebar.toggle(true); return document.querySelector('.sidebar')?.className; })()`);
await sleep(400);
const h = await evaljs(`window.app.sidebar.listEl.closest('.sidebar-section').clientHeight`);
check('sidebar expanded (scroller has height)', h > 200, `clientHeight=${h}`);

const result = await evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const sb = window.app.sidebar;
  let sc = sb.listEl.closest('.sidebar-section');
  const pickScroller = () => { sc = [sb.listEl, sb.listEl.closest('.sidebar-section')].find((el) => el && el.scrollHeight > el.clientHeight + 4) || sc; };
  // 50 folders x 3 stopped sessions — enough content to scroll deep
  const fakes = [];
  for (let g = 0; g < 50; g++) for (let i = 0; i < 3; i++) fakes.push({
    sessionId: 'fk-' + g + '-' + i, claudeSessionId: 'fk-' + g + '-' + i,
    status: 'stopped', backend: 'claude', cwd: '/tmp/proj-' + g, name: 'fake ' + g + '-' + i,
    startedAt: Date.now() - g * 3600e3 - i * 60e3, mtime: Date.now() - g * 3600e3,
  });
  // Drive the REAL lazy grouped renderer through the REAL _render preserve path
  sb._renderInner = () => { sb.listEl.innerHTML = ''; sb._renderGrouped(fakes); };
  sb._lastRenderView = null;
  sb._render();
  await sleep(500); // observer materializes viewport folders
  const pendingWithHeight = [...sb.listEl.querySelectorAll('.folder-sessions')]
    .filter((d) => d.dataset.lazy !== 'rendered' && parseInt(d.style.minHeight || '0') > 0).length;
  pickScroller(); // the real scroller only overflows once content exists
  const fullHeight = sc.scrollHeight;
  const target = Math.floor(sc.scrollHeight * 0.6);
  sc.scrollTop = target;
  const landed = sc.scrollTop; // may clamp if content short — record what we got
  await sleep(500); // observer renders folders at the new viewport
  const before = sc.scrollTop;
  // simulate the expand-toggle re-render (sidebar-render onExpandToggle)
  sb._expandedCardId = 'fk-30-0';
  sb._render();
  const immediatelyAfter = sc.scrollTop;
  await sleep(500);
  const after = sc.scrollTop;
  const rebuiltHeight = sc.scrollHeight;
  return { pendingWithHeight, fullHeight, landed, before, immediatelyAfter, after, rebuiltHeight };
})()`);

check('lazy machinery active (pending folders exist below the fold)', result.pendingWithHeight > 0, JSON.stringify(result));
check('deep scroll actually landed (content tall enough)', result.landed > 500, `landed=${result.landed} fullHeight=${result.fullHeight}`);
check('scrollTop survives the expand re-render (sync)', Math.abs(result.immediatelyAfter - result.before) < 80, `before=${result.before} after-sync=${result.immediatelyAfter}`);
check('scrollTop stays after observer settles', Math.abs(result.after - result.before) < 120, `before=${result.before} after=${result.after}`);
check('rebuilt scrollHeight holds (reserved heights)', result.rebuiltHeight > result.fullHeight * 0.8, `full=${result.fullHeight} rebuilt=${result.rebuiltHeight}`);

// ── THE 后端 FILTER'S MARKS, SEEN (lane backend-icons, the owner 2026-10-23: Claude and Codex with their marks,
// «Antigravity CLI» with none — 「图标补一下」). public/brand/{antigravity,opencode}.svg opened with an XML comment
// holding a double hyphen; Chrome refused the whole file, so the mask painted nothing. The browser is the oracle the
// owner saw fail: (a) every BACKEND_META iconSrc loads as an image (naturalWidth > 0), and a double-hyphen comment
// prepended to today's antigravity.svg is a load ERROR (the oracle sees the defect); (b) with one session per backend
// the popover opened by a real click holds a row per backend whose .backend-icon-mark PAINTS — pixels of the mark's
// box that change when the mark is hidden, at 1× and 2× DPR — and the same mark pointed at the defective file paints
// nothing (the measure sees the owner's symptom). The drift guard is test-brand-svg (fast). PNGs → $VS_BACKEND_FILTER_PNG_DIR.
const { BACKEND_META } = await import(pathToFileURL(path.join(repo, 'src/lib/agent-meta.js')).href);
const MARKED = Object.values(BACKEND_META).filter((m) => m.iconSrc);
const agSvg = fs.readFileSync(path.join(repo, 'public/brand/antigravity.svg'), 'utf8'), svgUrl = (t) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t);
const goodUrl = svgUrl(agSvg), brokenUrl = svgUrl('<!-- recolored by --backend-icon-color -->\n' + agSvg);   // the same bytes, one comment apart
const imgVerdict = (src) => evaljs(`new Promise((r) => { const i = new Image(); i.onload = () => r(i.naturalWidth); i.onerror = () => r('error'); i.src = ${JSON.stringify(src)}; })`);
for (const m of MARKED) { const w = await imgVerdict(m.iconSrc); check(`${m.id}'s mark ${m.iconSrc} loads as an image in Chrome`, w > 0, `naturalWidth=${w}`); }
const [goodW, brokenW] = [await imgVerdict(goodUrl), await imgVerdict(brokenUrl)];
check('RED CONTROL: a double-hyphen comment prepended to antigravity.svg is a load error in Chrome; the same bytes without it load', brokenW === 'error' && goodW > 0, `broken=${brokenW} good=${goodW}`);
const PNG_DIR = process.env.VS_BACKEND_FILTER_PNG_DIR || null;
const clipShot = async (r) => (await cdp('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } })).result.data;
const markSel = (id) => `document.querySelector('.backend-filter-menu .backend-icon[data-backend="${id}"] .backend-icon-mark')`;
const painted = async (id) => {   // pixels of the mark's box (device px) that change when the mark is hidden
  const q = await evaljs(`(() => { const m = ${markSel(id)}; if (!m) return null; const r = m.getBoundingClientRect(); return { x: Math.floor(r.x) - 1, y: Math.floor(r.y) - 1, w: Math.ceil(r.width) + 2, h: Math.ceil(r.height) + 2 }; })()`);
  if (!q) return -1;
  const on = await clipShot(q);
  await evaljs(`${markSel(id)}.style.visibility = 'hidden'`); await sleep(60);
  const off = await clipShot(q);
  await evaljs(`${markSel(id)}.style.visibility = ''`);
  return evaljs(`(async () => { const load = (s) => new Promise((r, j) => { const i = new Image(); i.onload = () => r(i); i.onerror = j; i.src = 'data:image/png;base64,' + s; });
    const [A, B] = await Promise.all([load(${JSON.stringify(on)}), load(${JSON.stringify(off)})]); const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const x = c.getContext('2d');
    x.drawImage(A, 0, 0); const a = x.getImageData(0, 0, c.width, c.height).data; x.clearRect(0, 0, c.width, c.height); x.drawImage(B, 0, 0); const b = x.getImageData(0, 0, c.width, c.height).data;
    let n = 0; for (let k = 0; k < a.length; k += 4) if (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 24) n++; return n; })()`);
};
const SESSIONS = JSON.stringify(MARKED.map((m, i) => ({ sessionId: 'bi-' + m.id, claudeSessionId: 'bi-' + m.id, status: 'stopped', backend: m.id, cwd: '/tmp/proj-icons', name: m.id, startedAt: Date.now() - i * 60e3, mtime: Date.now() - i * 60e3 })));
for (const dpr of [1, 2]) {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: dpr, mobile: false });
  await evaljs(`document.querySelector('.backend-filter-menu')?.remove()`);
  let rows = [];
  for (let attempt = 0; attempt < 3 && rows.length < MARKED.length; attempt++) {   // an active-sessions frame may land between the seed and the press
    const b = await evaljs(`(() => { const sb = window.app.sidebar; sb._webuiSessions = ${SESSIONS}; sb._systemSessions = []; document.querySelector('.backend-filter-menu')?.remove();
      const r = document.getElementById('backend-filter').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: b.x, y: b.y, button: 'left', clickCount: 1 });
    await sleep(300);
    rows = await evaljs(`[...document.querySelectorAll('.backend-filter-menu .status-filter-item .backend-icon[data-backend]')].map((e) => ({ id: e.dataset.backend, mark: !!e.querySelector('.backend-icon-mark'), label: e.closest('.status-filter-item').textContent.trim() }))`);
  }
  check(`${dpr}×: the 后端 popover, opened by a real click, lists one row per marked backend`, verdictOf(MARKED.every((m) => rows.some((r) => r.id === m.id && r.mark))), JSON.stringify(rows));
  const px = {};
  for (let t = 0; t < 20; t++) {   // the masks fetch on first paint: settle on evidence, not a fixed sleep
    for (const m of MARKED) if (!(px[m.id] > 0)) px[m.id] = await painted(m.id);
    if (MARKED.every((m) => px[m.id] > 0)) break;
    await sleep(150);
  }
  for (const m of MARKED) check(`${dpr}×: «${m.label}» row's mark paints (${px[m.id]} px)`, px[m.id] > 0, `painted=${px[m.id]}`);
  if (PNG_DIR) { const r = await evaljs(`(() => { const r = document.querySelector('.backend-filter-menu').getBoundingClientRect(); return { x: r.x - 4, y: r.y - 4, w: r.width + 8, h: Math.min(r.height + 8, 480) }; })()`); fs.mkdirSync(PNG_DIR, { recursive: true }); fs.writeFileSync(path.join(PNG_DIR, `backend-filter-${dpr}x.png`), Buffer.from(await clipShot(r), 'base64')); }
  if (dpr === 1) {
    const ag = MARKED.find((m) => m.id === 'antigravity') || MARKED[MARKED.length - 1];
    await evaljs(`${markSel(ag.id)}.style.setProperty('--backend-icon-mask', ${JSON.stringify(`url("${brokenUrl}")`)})`); await sleep(300);
    const dead = await painted(ag.id);
    await evaljs(`${markSel(ag.id)}.style.setProperty('--backend-icon-mask', ${JSON.stringify(`url("${goodUrl}")`)})`); await sleep(300);
    const twin = await painted(ag.id);   // the same data: road with the good bytes paints — so a 0 above is the parse, not the road
    await evaljs(`${markSel(ag.id)}.style.setProperty('--backend-icon-mask', ${JSON.stringify(`url("${ag.iconSrc}")`)})`);
    check(`RED CONTROL: the «${ag.label}» mark pointed at the double-hyphen file paints nothing (the owner's symptom, measured the same way); the same bytes without the comment paint`, dead === 0 && twin > 0, `broken=${dead} good=${twin}`);
  }
  await evaljs(`document.querySelector('.backend-filter-menu')?.remove()`);
}
await cdp('Emulation.clearDeviceMetricsOverride');

// ── THE LIST'S PLACE OVER A RENDER, AND WHO MOVED IT SINCE (row B-0add, 主开发 r18087). A render writes the place back at once and, where the box had cut
// it, once more a frame later. The late write came whoever had moved the list meanwhile, at every render, also at one that drew nothing under a rail panel:
// a scroll made between a render and its next frame was undone, and a press landed on another row (the Channels list, two of three lone runs of 12-26).
// Each leg makes the move in the render's own turn, before its frame: nothing is timed. `at` = where the list stands two frames later
const PLACES = `(async () => {
  const sb = window.app.sidebar, frames = async (n = 2) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); };
  const hosts = () => [sb.listEl, sb.listEl.closest('.sidebar-section')], own = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
  const box = () => hosts().find((el) => el.scrollHeight > el.clientHeight + 4), out = {};
  sb._railShow('folders'); await frames();
  // the session list: 400 rows' height, drawn anew by every render; \`cut\`: at first a tenth of it, whole again before the next frame
  let draws = 0, cut = false;
  sb._renderInner = () => { draws++; if (sb._mobileDrilldown) { detail(); return; } const d = document.createElement('div'); d.style.height = (cut ? 1600 : 16000) + 'px'; sb.listEl.innerHTML = ''; sb.listEl.appendChild(d); if (cut) queueMicrotask(() => { d.style.height = '16000px'; }); };
  const leg = async ({ render, move = false }) => {
    cut = false; sb._render(); await frames(); box().scrollTop = 9000; await frames();
    const from = box().scrollTop, n = draws; cut = leg.cut === true;
    render(); const now = box().scrollTop; await null; if (move) box().scrollTop = 4000; await frames();
    return { from, now, drawn: draws - n, at: box().scrollTop };
  };
  const byRender = () => sb._render(), byList = () => { sb._sessionDigest = null; sb._mergeAndRender(); };   // the list's own refresh, its rows changed
  out.kept = [await leg({ render: byRender }), await leg({ render: byList })];
  out.moved = [await leg({ render: byRender, move: true }), await leg({ render: byList, move: true })];
  // a phone's task group, opened by a tap: drawn outside _render, its cards 9000 px high; as it is drawn anew something reads the emptied list's height
  const detail = () => { const l = sb.listEl; sb._renderMobileTaskDetail('A group', [], []); void l.scrollHeight; const d = document.createElement('div'); d.style.height = '9000px'; l.appendChild(d); };
  sb._mobileDrilldown = { type: 'group', key: 'g', label: 'A group' }; detail(); box().scrollTop = 3000; await frames();
  { const from = box().scrollTop, n = draws; byList(); await frames(); out.tapped = { from, drawn: draws - n, at: box().scrollTop }; }
  sb._mobileDrilldown = null;
  leg.cut = true;
  out.cutKept = await leg({ render: byRender }); out.cutMoved = await leg({ render: byRender, move: true });
  delete sb._renderInner;
  // a rail panel and the Remote tab's: built once, they stand through a render; every write of the two boxes is counted
  out.panels = {};
  for (const [tab, sel] of [['channels', '.rail-panel-channels'], ['mounts', '.mounts-panel']]) {
    sb._railShow(tab);
    const first = tab === 'channels' ? sel + ' .chan-groups' : sel;   // the panel's box stands at once: its first draw is waited for, a later one writes the place itself
    for (let i = 0; i < 200 && !sb.listEl.querySelector(first); i++) await new Promise((r) => setTimeout(r, 50));
    const el = sb.listEl.querySelector(first) && sb.listEl.querySelector(sel); if (!el) { out.panels[tab] = null; continue; }
    const tall = document.createElement('div'); tall.style.height = '6000px'; el.appendChild(tall); await frames();
    const b = box(); b.scrollTop = 2500; await frames();
    const writes = [], from = b.scrollTop; for (const h of hosts()) Object.defineProperty(h, 'scrollTop', { configurable: true, get() { return own.get.call(this); }, set(v) { writes.push(v); own.set.call(this, v); } });
    sb._render(); own.set.call(b, 700); await frames();
    for (const h of hosts()) delete h.scrollTop;
    out.panels[tab] = { from, same: sb.listEl.querySelector(sel) === el, writes, at: b.scrollTop }; tall.remove();
  }
  return out;
})()`;
const placesOf = async () => {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(400);
  for (let i = 0; i < 100; i++) { if (await evaljs('!!(window.app && window.app.sidebar && window.app.sidebar.listEl && window.app.sidebar._railEl) && !document.getElementById(\'loading-screen\')').catch(() => false)) break; await sleep(200); }
  return evaljs(PLACES);
};
const near = (a, b) => Math.abs(a - b) <= 2, legs = (P) => ({
  kept: P.kept.every((l) => l.drawn >= 1 && near(l.from, 9000) && near(l.at, 9000)),
  moved: P.moved.every((l) => l.drawn >= 1 && near(l.now, 9000) && near(l.at, 4000)),
  cutKept: P.cutKept.now < 8000 && near(P.cutKept.at, 9000),
  cutMoved: P.cutMoved.now < 8000 && near(P.cutMoved.at, 4000),
  tapped: P.tapped.drawn >= 1 && near(P.tapped.from, 3000) && near(P.tapped.at, 3000),
  panels: ['channels', 'mounts'].every((k) => !!P.panels[k] && P.panels[k].same && near(P.panels[k].from, 2500) && P.panels[k].writes.length === 0 && near(P.panels[k].at, 700)),
});
const J = (x) => JSON.stringify(x);
{
  const P = await placesOf(), L = legs(P);
  check('B-0add: a list nobody moved stands where it stood, behind a render and behind the list\'s own refresh', L.kept, J(P.kept));
  check('B-0add: a scroll made between the render and its next frame stands, on both roads', L.moved, J(P.moved));
  check('B-0add: a place the box had cut (its content shorter for a moment) is written back a frame later', L.cutKept, J(P.cutKept));
  check('B-0add: …and not where the list was moved meanwhile', L.cutMoved, J(P.cutMoved));
  check('B-0add: a phone\'s task group, opened by a tap, stands where it was scrolled to behind the list\'s next refresh', L.tapped, J(P.tapped));
  check('B-0add: under a rail panel, and under the Remote tab\'s, a render that draws nothing writes no place back', L.panels, J(P.panels));
}
// RED COPIES: the page built from the source with one thing as it was, the same legs
const SB = 'src/lib/sidebar.js', TASKS = 'src/lib/sidebar-tasks.js', NOW = Object.fromEntries([SB, TASKS].map((f) => [f, fs.readFileSync(path.join(wt, f), 'utf8')]));
const LATE = 'if (Math.abs(left - keep) > 2) frame(() => { if (el.scrollTop === left) el.scrollTop = keep; });', STANDS = 'if (!panel || this.listEl.firstElementChild !== panel) keepPlaces(hosts, keeps);';
const TAPPED = "    this._lastRenderView = this._viewKey();   // a tap draws it outside _render: the next render keeps its place (row B-0add)\n";
for (const [name, from, to, want, file = SB] of [
  ['the late write as it was, whoever moved the list', LATE, 'frame(() => { if (Math.abs(el.scrollTop - keep) > 2) el.scrollTop = keep; });', { kept: true, moved: false, cutKept: true, cutMoved: false, tapped: true, panels: true }],
  ['no late write at all', LATE, '', { kept: true, moved: true, cutKept: false, cutMoved: true, tapped: true, panels: true }],
  ['a panel that stood is written back too', STANDS, 'keepPlaces(hosts, keeps);', { kept: true, moved: true, cutKept: true, cutMoved: true, tapped: true, panels: false }],
  ['a tapped task group draws and tells nobody what the list shows now', TAPPED, '', { kept: true, moved: true, cutKept: true, cutMoved: true, tapped: false, panels: true }, TASKS],
]) {
  if (NOW[file].split(from).length !== 2) { check(`RED COPY (${name}): its line stands once in ${file}`, false); continue; }
  for (const f of [SB, TASKS]) fs.writeFileSync(path.join(wt, f), f === file ? NOW[f].replace(from, () => to) : NOW[f]);
  buildClientBundle({ repo, root: wt, outFile: 'public/bundle.js' });   // as the product builds it
  const P = await placesOf(), L = legs(P);
  check(`RED COPY (${name}): exactly its own legs fall`, J(L) === J(want), J({ L, P }));
}

// ── A STATUS WORD OF ONE OF 190 (主开发 r19458, src/lib/sidebar-status.js). Each vibespace-status of each agent drew the whole list anew under the person's hand. The real page over 190 rows, forty of them at work, all of them
// in one group; the hub's own frame, handed to the page's own ear. `cards`: thrown away; `made`: elements put into the list; `draws`: whole draws. The order, the filter and the frames of one picture without a page: test-status-word
const WORDS = `(async () => {
  const sb = window.app.sidebar, out = {}, N = 190, now = Date.now(), pics = async (n = 3) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(() => r())); };
  const until = async (f) => { for (let i = 0; i < 100 && !f(); i++) await new Promise((r) => setTimeout(r, 30)); return !!f(); };
  const rows = Array.from({ length: N }, (_, i) => ({ sessionId: 'w-' + i, backendSessionId: 'w-' + i, claudeSessionId: 'w-' + i, backend: 'claude', agentKind: 'primary', status: i < 40 ? 'live' : 'stopped', webuiId: i < 40 ? 'cw-w' + i : null, webuiMode: 'chat', cwd: '/tmp/words-' + (i % 6), name: 'words ' + i, startedAt: now - i * 60e3 }));
  const key = (i) => sb._getSessionStateKey(rows[i]), all = {};
  out.ready = await until(() => sb._statusMark && sb._statusMark.loaded && sb._tasksLoaded);   // the page's own first questions are answered: no late answer lands on the scene
  let list = rows; sb._merge = () => { sb._allSessions = list; }; sb._pushUserState = () => {}; sb.app.syncSessionIdentity = () => {};
  sb._tasks = [{ id: 'T-words', title: 'Words', createdAt: 1, sessions: rows.map((r, i) => key(i)), folders: [] }]; sb._fetchTasks = () => {}; sb._fetchStatuses = () => {};
  let draws = 0, own = 0; const seen = [], draw = sb._render; sb._render = function (...a) { draws++; seen.push({ at: performance.now(), own: own > 0, by: own ? '' : (new Error().stack || '').split(String.fromCharCode(10)).slice(2, 6).map((l) => l.trim().split(' (')[0]).join(' < ') }); return draw.apply(this, a); };
  for (const k of ['_drawRun', '_afterTasksChange']) { const f = sb[k]; sb[k] = function (...a) { own++; try { return f.apply(this, a); } finally { own--; } }; }   // (what the groups' changes draw, and what anybody else does)
  let past = [{ at: now, state: 'working', reason: 'the first word', setBy: 'agent' }], asked = 0; const f0 = window.fetch; window.fetch = (u, ...a) => (String(u).startsWith('/api/session-status/history') ? (asked++, Promise.resolve(new Response(JSON.stringify({ history: past }), { headers: { 'Content-Type': 'application/json' } }))) : f0(u, ...a));
  // a frame of the hub: the records that moved, in no order of its own (a whole map, as a page takes it that has none)
  const say = (o, cleared) => { Object.assign(all, o); for (const k of Object.keys(all)) if (!all[k]) delete all[k]; sb._onStatusDelta({ type: 'session-status-updated', statuses: { ...all }, ...(cleared ? { cleared } : {}) }); };
  const rec = (state, reason, urgency) => ({ state, reason, ...(urgency ? { urgency } : {}), setBy: 'agent', at: now });
  const card = (i) => [...sb.listEl.querySelectorAll('.session-item-card')].find((c) => c._sessionId === 'w-' + i), chip = (c) => c && c.querySelector('.session-card-row .sess-state-chip'), order = () => [...sb.listEl.querySelectorAll('.session-item-card')].map((c) => c._sessionId).filter(Boolean);
  const watch = async (act, more = () => ({})) => {
    let made = 0, cards = 0; const had = new Set(sb.listEl.querySelectorAll('*')), seen = (l) => { for (const m of l) { for (const e of m.addedNodes) if (e.nodeType === 1) for (const x of [e, ...e.querySelectorAll('*')]) if (!had.has(x)) { had.add(x); made++; } for (const e of m.removedNodes) if (e.nodeType === 1 && !e.isConnected) cards += (e.matches('.session-item-card') ? 1 : 0) + e.querySelectorAll('.session-item-card').length; } };
    const o = new MutationObserver(seen), d = draws; o.observe(sb.listEl, { childList: true, subtree: true }); act(); await pics(); seen(o.takeRecords()); o.disconnect(); return { made, cards, draws: draws - d, ...more() };
  };
  const of = (i) => { const c = card(i), h = chip(c), m = c && c.querySelector('.now-remark'), w = c && c.querySelector('.now-words'); return c ? { does: h.textContent, says: m.hidden ? '' : m.dataset.sign, words: w.hidden ? '' : w.textContent, tip: m.dataset.tip || '', colour: c.dataset.urgency || '' } : null; };   // (does: its state, which no word of its agent is, row B-5418; says, words, tip: what its agent says of itself, beside it)
  const go = async (tab, view) => { sb._railShow(tab); sb._activeTab = tab; if (view) sb._boardView = view; sb._mergeAndRender(); sb._render(); await pics(6); };
  // the list of folders: one word, then one of a conversation that has ended, taken back
  await go('folders'); out.drawn = order().length; { const was = card(3); const did = of(3).does; out.folder = await watch(() => say({ [key(3)]: rec('blocked', 'the key is missing', 'high') }), () => ({ ...of(3), did, same: card(3) === was })); }
  { const rested = of(10).does, asks = sb.app.getWaitingSessionKeys, was = card(10); sb.app.getWaitingSessionKeys = () => new Set([key(10)]); const r = await watch(() => sb.refreshTaskAttention(), () => ({ ...of(10), rested, same: card(10) === was })); sb.app.getWaitingSessionKeys = asks; await watch(() => sb.refreshTaskAttention()); out.blinks = { ...r, over: of(10).does }; }
  await watch(() => say({ [key(41)]: rec('review', 'look at it') })); const before = of(41); out.back = await watch(() => say({ [key(41)]: null }), () => ({ before, ...of(41) }));
  out.three = await watch(() => { say({ [key(5)]: rec('review', 'one') }); say({ [key(6)]: rec('done', 'two') }); say({ [key(5)]: rec('blocked', 'three') }); }, () => ({ five: of(5).tip, six: of(6).says }));
  // the card that is open: its Mark line and its history, and what was cleared from that history
  sb._expandedCardId = 'w-7'; sb._render(); await pics(); await until(() => card(7)?.querySelector('.session-history-list'));
  { const c = card(7), text = () => c.querySelector('.session-detail-steps').textContent, n = asked, first = text(); past = [...past, { at: now + 1, state: 'review', reason: 'the second word', setBy: 'agent' }];
    const r = await watch(() => say({ [key(7)]: rec('review', 'the second word') })); await until(() => /the second word/.test(text())); const then = text(), mark = /the second word/.test(c.textContent.replace(then, ''));
    const same = card(7) === c, steps = () => card(7).querySelector('.session-detail-steps').textContent; let gone = false; past = [{ at: now + 2, state: 'done', reason: 'what is left', setBy: 'user' }];
    const r2 = await watch(() => { say({}, [{ key: key(7), ats: [now] }]); gone = !/the first word/.test(sb.listEl.textContent); }); await until(() => /what is left/.test(steps())); out.open = { cards: r.cards, draws: r.draws, same, first: /the first word/.test(first), then: /the second word/.test(then), mark, gone, drew: r2.draws, left: steps(), asked: asked - n }; }
  sb._expandedCardId = null; for (const k of Object.keys(all)) delete all[k];
  // what came along with a word while it was a whole draw (主开发 r19525): a list of the hub came since, and nothing in it asks for a draw: other steps, another account, a newer record. Behind the next word of somebody else the list is as a whole draw makes it
  const whole = () => [...sb.listEl.querySelectorAll('.session-item-card')].filter((c) => c._sessionId).map((c) => [c._sessionId, c.dataset.urgency || '', c.innerHTML.replace(/ style="[^"]*"/g, '').replace(/>\\s+</g, '><').trim()].join(' ')), pill = () => card(2)?.querySelector('.session-todo-pill')?.textContent.trim() || '';
  const along = async (tab, view, from, k) => {
    sb._sessionStatuses = {}; for (const x of Object.keys(all)) delete all[x]; list = rows; Object.assign(rows[2], { todo: { done: 3, total: 5, current: 'write it' } }); Object.assign(rows[8], { todo: { done: 1, total: 2 } }); Object.assign(rows[4], { auth: { source: 'subscription', name: 'Anna' } }); Object.assign(rows[30], { startedAt: now - 30 * 60e3 });
    await go(tab, view); await until(() => order().length >= from); const d = draws, was = order(), p0 = pill();
    list = rows.map((r, i) => ({ ...r, ...({ 2: { todo: { done: 4, total: 5, current: 'run the tests' } }, 8: { todo: { done: 2, total: 2 } }, 4: { auth: { source: 'subscription', name: 'Berta' } }, 6: { auth: { source: 'api-key', name: 'Key ' + k } }, 30: { startedAt: now + k } })[i] })); sb._mergeAndRender(); await pics();
    const came = draws - d, r = await watch(() => say({ [key(3)]: rec('review', 'look at it') })), is = whole(), at = order(), p1 = pill(); sb._render(); await pics(6); await until(() => order().length >= at.length); const want = whole(), odd = is.findIndex((x, i) => x !== want[i]);
    return { ...r, came, pills: [p0, p1], turned: at.join() !== was.join(), as: is.length === want.length && odd < 0, odd: odd < 0 ? null : [is[odd].slice(0, 1200), want[odd].slice(0, 1200)] };
  };
  out.along = [await along('folders', null, 60, 1000), await along('tasks', 'groups', N, 2000)]; list = rows; for (const x of Object.keys(all)) delete all[x];
  // the board of the groups: the count at the group's head, and the card's place among the 190
  sb._sessionStatuses = {}; await go('tasks', 'groups'); await until(() => order().length >= N); { const head = () => sb.listEl.querySelector('.task-board-item .task-attn-badge')?.textContent || '', was = card(9), at = order(), h0 = head(), r = await watch(() => say({ [key(9)]: rec('blocked', 'the key is missing') }), () => ({ ...of(9), same: card(9) === was, head: [h0, head()] })); await watch(() => say({ [key(12)]: rec('blocked', 'this too') })); const is = order(); out.board = { ...r, two: head(), first: is.slice(0, 2), rest: is.slice(2).join() === at.filter((x) => x !== 'w-9' && x !== 'w-12').join(), n: is.length }; }
  // a run of changes in the groups (task 29): ten in a second, as the hub's own frames in its order, and two more while a row is pressed. COUNTED IS WHAT THESE CHANGES DRAW: the page is a whole one, its hub tells it other things too, and one of those draws the list as well (the public run of
  // 2027-01-02, red at the first try: one draw more in the second of rest). So whoever else drew is named, a play in which somebody did is played again, and the first play has such a word said on purpose
  { const wait = (ms) => new Promise((r) => setTimeout(r, ms)), turn = (title) => { const m = sb._tasksMark; sb._onTasksDelta({ type: 'tasks-updated', epoch: m.epoch, base: m.seq, seq: m.seq + 1, changed: [{ id: 'T-words', updatedAt: Date.now(), contentUpdatedAt: 0, counts: {}, patch: { title } }] }); }, says = (w) => sb.listEl.querySelector('.task-board-item')?.textContent.includes(w);
    const play = async (word) => {
      const from = seen.length, mine = () => seen.slice(from).filter((x) => x.own); await wait(1100); const t0 = performance.now(); turn('Named 0'); const once = mine().length === 1 && says('Named 0'); for (let i = 1; i < 10; i++) { await wait(100); turn('Named ' + i); }
      const span = performance.now() - t0, last = await until(() => says('Named 9')), n = mine().length; word?.(); await wait(1100); const rests = mine().length === n, ats = mine().map((x) => x.at), apart = ats.every((t, i) => !i || t - ats[i - 1] > 950);
      const c = card(9), e = mine().length; c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); turn('Held 1'); turn('Held 2'); await wait(1300); const kept = card(9) === c && mine().length === e; c.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); const then = await until(() => says('Held 2'));
      return { once, last, n, most: 2 + Math.floor(span / 1000), apart, rests, kept, then, more: mine().length - e, others: seen.slice(from).filter((x) => !x.own).map((x) => x.by) };
    };
    out.beside = await play(() => { for (const h of [...sb.app.ws.globalHandlers]) h({ type: 'harness-caps-updated', backend: 'claude', caps: {} }); }); const plays = []; do plays.push(await play()); while (plays.at(-1).others.length && plays.length < 5); out.run = { ...plays.at(-1), plays: plays.length, before: plays.slice(0, -1).flatMap((x) => x.others) }; }
  // the flat list under a filter: one that comes in draws it, a word that leaves everybody where they are does not
  for (const k of Object.keys(all)) delete all[k]; sb._sessionStatuses = {}; await go('tasks', 'tasks');
  // …chosen in the menu itself: a box for each state that there is, by the word of the cards (src/lib/state-filter.js), and it is kept
  await watch(() => say({ [key(19)]: rec('blocked', 'for its box') }));
  document.getElementById('backend-filter').click(); await pics(); { const menu = document.querySelector('.backend-filter-menu'), rows = [...menu.querySelectorAll('[data-pick]')]; out.boxes = { all: rows.map((r) => r.dataset.pick + ':' + r.textContent), fits: menu.getBoundingClientRect().bottom <= innerHeight && menu.getBoundingClientRect().top >= 0 }; menu.querySelector('[data-pick="said:stuck"] input').click(); out.boxes.kept = localStorage.getItem('vibespace.taskViewStates'); menu.remove(); await pics(); } await watch(() => say({ [key(19)]: null }));
  { const n0 = order(), none = !!sb.listEl.querySelector('.task-view-empty'), r0 = await watch(() => say({ [key(19)]: rec('blocked', 'the first of them') })), n1 = order(), r = await watch(() => say({ [key(20)]: rec('blocked', 'and this') })), n2 = order(), r2 = await watch(() => say({ [key(20)]: rec('blocked', 'and why') }), () => of(20)); out.filter = { none, n: [n0.length, n1.length, n2.length], came: n1.includes('w-19') && n2.includes('w-20'), draws: [r0.draws, r.draws, r2.draws], cards: r2.cards, tip: r2.tip }; }
  sb._taskViewStatusFilter = null; localStorage.removeItem('vibespace.taskViewStates'); window.fetch = f0; return out;
})()`;
const wordsOf = async () => {
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(400);
  for (let i = 0; i < 100; i++) { if (await evaljs('!!(window.app && window.app.sidebar && window.app.sidebar.listEl && window.app.sidebar._railEl) && !document.getElementById(\'loading-screen\')').catch(() => false)) break; await sleep(200); }
  await evaljs('window.app.sidebar.toggle(true)'); return evaljs(WORDS);
};
const quiet = (r) => r.cards === 0 && r.draws === 0 && r.made < 50, wordLegs = (W) => ({
  folder: W.ready && W.drawn > 60 && quiet(W.folder) && W.folder.same && W.folder.says === 'stuck' && W.folder.words === 'the key is missing' && /the key is missing/.test(W.folder.tip) && W.folder.colour === 'high' && W.folder.does === W.folder.did,
  back: quiet(W.back) && W.back.before.says === 'look' && W.back.says === '' && W.back.words === '' && W.back.colour === '',
  three: quiet(W.three) && /three/.test(W.three.five) && W.three.six === 'done',
  open: W.open.cards === 0 && W.open.draws === 0 && W.open.same && W.open.first && W.open.then && W.open.mark,
  clear: W.open.gone && W.open.drew >= 1 && /what is left/.test(W.open.left) && !/first word|second word/.test(W.open.left),
  along: W.along.every((a) => quiet(a) && a.came === 0 && J(a.pills) === J(['3/5', '4/5']) && a.turned && a.as),
  board: W.board.n === 190 && quiet(W.board) && W.board.same && J(W.board.head) === J(['', '1 stuck']) && W.board.two === '2 stuck' && J([...W.board.first].sort()) === J(['w-12', 'w-9']) && W.board.rest,
  run: W.run.once && W.run.last && W.run.n >= 2 && W.run.n <= W.run.most && W.run.apart && W.run.rests && W.run.kept && W.run.then && W.run.more === 1 && W.run.others.length === 0,
  beside: W.beside.others.length >= 1 && W.beside.rests && W.beside.last && W.beside.more === 1,
  filter: W.filter.none && W.filter.came && J(W.filter.n) === J([0, 1, 2]) && W.filter.draws[0] >= 1 && W.filter.draws[1] >= 1 && W.filter.draws[2] === 0 && W.filter.cards === 0 && /and why/.test(W.filter.tip),
  boxes: J(W.boxes.all) === J(['busy:Working', 'you:Waits for you', 'rests:At rest', 'stopped:Stopped', 'said:stuck:It says it is stuck']) && W.boxes.fits && W.boxes.kept === '["said:stuck"]',
  blinks: quiet(W.blinks) && W.blinks.same && W.blinks.does === W.blinks.rested && W.blinks.over === W.blinks.rested && W.blinks.rested !== '',
});
{
  for (const f of [SB, TASKS]) fs.writeFileSync(path.join(wt, f), NOW[f]);
  buildClientBundle({ repo, root: wt, outFile: 'public/bundle.js' });
  const W = await wordsOf(), L = wordLegs(W);
  check(`r19458: a status word of one of 190 is written on its card (${W.drawn} drawn): no card is replaced, ${W.folder.made} elements are new; the sign beside its state, the words and the card's colour say it, and its state stays`, L.folder, J([W.drawn, W.folder]));
  check('r19458: a word that is taken back leaves the card without one', L.back, J(W.back));
  check('r19458: three words at once are one picture', L.three, J(W.three));
  check('r19458: the card that is open keeps standing; its Mark line and its history follow', L.open, J(W.open));
  check('r19525: what was cleared from a history is off the page in the same act, and the history is read again', L.clear, J(W.open));
  check(`r19525: the steps, the account and the time of a record that came since are on the cards behind the next word of anybody, and the list is what a whole draw makes of it, ${W.along.map((a) => a.made).join(' and ')} elements new`, L.along, J(W.along));
  check('r19458: in a group the card goes to the place its word gives it, alone, and the count at the group\'s head follows', L.board, J(W.board));
  check(`task 29: ten changes of a group in a second are ${W.run.n} draws of the list, the first at once and the last one surely; a row that is pressed stays where it is until it is let go`, L.run, J(W.run));
  check('task 29: a word of the hub\'s own that draws the list in the second of rest is named, and is no draw of the run', L.beside, J(W.beside));
  check('B-5418: the filter of the flat list names the states that there are, by the cards\' words, whole on the screen; the choice is kept', L.boxes, J(W.boxes));
  check('r19458: under a state filter one that comes in draws the list, also the first one of all; any other word does not', L.filter, J(W.filter));
  check('r19458: a window that blinks draws no list, and its chat\'s card goes on saying what the chat does (who waits for the person is read from the conversation)', L.blinks, J(W.blinks));
  const WORD = 'src/lib/sidebar-status.js', LINE = 'if (owed && !this._patchStatuses(owed)) this._render();', src = fs.readFileSync(path.join(wt, WORD), 'utf8'); if (src.split(LINE).length !== 2) check('RED COPY (r19458): its line stands once', false);
  fs.writeFileSync(path.join(wt, WORD), src.replace(LINE, 'if (owed) this._render();')); const RUN = 'metaChanged(msg)) this._drawRun();'; if (NOW[TASKS].split(RUN).length !== 2) check('RED COPY (task 29): its line stands once', false); fs.writeFileSync(path.join(wt, TASKS), NOW[TASKS].replace(RUN, 'metaChanged(msg)) this._render();')); buildClientBundle({ repo, root: wt, outFile: 'public/bundle.js' });
  const R = await wordsOf(), RL = wordLegs(R); check(`RED COPY (r19458: the whole list for every word, as it was): ${R.folder.cards} cards thrown away for one word`, !RL.folder && !RL.board && !RL.three && R.folder.cards > 60 && R.folder.draws >= 1, J([R.folder, R.board]));
  check(`RED COPY (task 29: the whole list for every change, as it was): ${R.run.n} draws for ten changes, and the row goes from under the hand`, !RL.run && R.run.n === 10 && !R.run.kept, J(R.run));
}

ws.close();
console.log(failed === 0 ? 'ALL PASS' : `${failed} FAILED`);
process.exit(failed ? 1 : 0);
