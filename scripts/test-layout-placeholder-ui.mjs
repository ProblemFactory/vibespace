#!/usr/bin/env node
// THE PLACEHOLDER TILE AND THE ONE-DESKTOP RESTORE, SEEN (lane layout-stopped-window — the owner 2026-10-30 «我的个人桌面丢了很多
// 窗口»): the chrome half of scripts/test-layout-stopped-window.mjs. A worktree server of this tree (esbuild bundle) boots on a
// record shaped like 个人 after the 09:18:22 write — eleven chat windows, four naming a conversation whose session is stopped
// (no transcript on this box), seven nameless — and headless chrome over raw CDP:
//   ① a desktop page (1440×900, zh) builds ELEVEN placeholder tiles — four «会话已停止 — 点击恢复», seven «会话不可用», each
//      with its window's name, inside its window; past the 20 s grace the server's record still holds eleven (nothing dropped)
//   ② a second desktop page shows the same eleven; the first page's close of one tile reaches it LIVE (the record without it ⇒
//      it closes) and the server's record holds ten
//   ③ a phone (390×844, touch, zh and ja) shows its window on show as the tile, full screen
//   ④ the door: ⚙ → System → 恢复之前的布局… lists the 06:50 rollback point with each desktop its own button; 个人's press (and
//      its confirm) restores 个人 ALONE — twelve windows on every page after the reload (eleven placeholders + the file window),
//      工作 / 研究 as they were
// ROUND 3 (the r2 acceptance): the record also holds ONE remote-shaped entry (a fake host id, a 60-char title, its session gone)
//   ⑤ every «会话不可用» tile says why and offers three doors (≥ 44 px) at 1440; the remote tile's machine is its own line, seen
//      whole while the title is cut; «打开会话列表» opens the list on the stopped sessions searched by the name; ✕ asks first —
//      cancel keeps the entry, «移除» removes it (②); on the phone every word is ≥ 16 px and the doors ≥ 44 px (③); the dialog
//      opened from a tile's «恢复之前的布局…» has the 06:50 point's 个人 SELECTED (④)
// ROUND 4 (the r3 acceptance): a RUNNING session of a nameless tile's name is on the hub (a raw create — no window shows it, the
//   incident's own case): «打开会话列表» opens the list on ALL searched by the name, the running row SHOWN and marked (⑤, the
//   shot); a second tile's «恢复之前的布局…» pressed while the dialog is open redraws it for ITS slot (④)
// Screenshots go to $LSW_SHOTS_DIR when set (the lane's report), else nowhere.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, relayBroadcastJs, CHROME_QUIET } from './scratch.mjs';
import { buildClientBundleApi } from './client-bundle.mjs';   // 主开发 r1291: a suite's changed client is built as the product builds its own
import { loadPage } from './cdp-page-load.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-layout-placeholder-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const J = JSON.stringify;
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = scratch('lsw-ui');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const SHOTS = process.env.LSW_SHOTS_DIR ? path.resolve(process.env.LSW_SHOTS_DIR) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const procs = new Set(); const worktrees = new Set(); let fakeHome = null;
function cleanup() {
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  try { endRootedProcesses(ROOT); } catch { }
  if (fakeHome) { try { endRootedProcesses(fakeHome); } catch { } } // r4: the running «Van build» session (its cwd is under ROOT too)
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  if (fakeHome) { try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { } }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });

// ── the record (invented words; the measured shape) ──
const NAMES = ['Ledger', 'Tutor', 'Ops desk', 'Coursework', 'Trip planner', 'Van build', 'Butler', 'Colony game', 'Game monitor', 'Cluster admin', 'Quiz maker'];
const GB = (i) => ({ left: (i % 4) / 4, top: Math.floor(i / 4) / 3, width: 0.25, height: 1 / 3 });
const CID = (i) => `c0ffee${String(i).padStart(2, '0')}-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`;
const CWD = (i) => '/srv/u/proj-' + i;
const named = (i) => ({ winId: 'win-p-' + i, title: `${NAMES[i]} — ${CWD(i)}`, type: 'chat', isMinimized: false, isMaximized: false, gridBounds: GB(i), zIndex: 100 + i,
  openSpec: { action: 'attachSession', serverId: `sess-${i + 1}-17000`, backend: 'claude', backendSessionId: CID(i), sessionKey: 'claude:' + CID(i), name: 'first message ' + i, cwd: CWD(i), mode: 'chat' },
  backend: 'claude', backendSessionId: CID(i), claudeSessionId: CID(i), serverSessionId: `sess-${i + 1}-17000`, cwd: CWD(i) });
const bare = (i) => ({ winId: 'win-p-' + i, title: NAMES[i], type: 'chat', isMinimized: false, isMaximized: false, gridBounds: GB(i), zIndex: 100 + i });
const filesWin = (id, dir, gb) => ({ winId: id, title: path.basename(dir), type: 'files', isMinimized: false, isMaximized: false, gridBounds: gb, zIndex: 300, openSpec: { action: 'openFileExplorer', path: dir }, explorerPath: dir });
const META = [{ id: 'desk-p', name: '个人' }, { id: 'desk-w', name: '工作' }, { id: 'desk-r', name: '研究' }];
// r3: a REMOTE-shaped entry — a fake machine (no paired host is needed to draw it), a 60-char title, its session gone from this hub
const LONG = 'Investigate why the nightly integration build fails on main.';
const remote = { winId: 'win-p-r', title: LONG, type: 'chat', isMinimized: false, isMaximized: false, gridBounds: GB(11), zIndex: 111, hostId: 'host-gpu', cwd: '/srv/remote/build',
  openSpec: { action: 'attachSession', serverId: 'sess-gone-77', hostId: 'host-gpu', mode: 'chat', cwd: '/srv/remote/build' } };

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!dtachOk) skip('dtach is not installed — the worktree server cannot run sessions here');
else await (async () => {
  fakeHome = scratchHome('lsw-ui-home', fs);
  const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
  fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 }); // a claude that never answers (VS_NO_REAL_CLI)
  const PORT = await freePort();
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  const version = JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version;
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(version)};\n`);
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
  ok(fs.statSync(path.join(wt, 'public/bundle.js')).size > 500000, 'the worktree built its own bundle (esbuild JS API)');

  const dir = (n) => { const d = path.join(ROOT, 'files', n); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, n + '.txt'), n); return d; };
  const NOW = [...NAMES.map((_, i) => (i < 4 ? named(i) : bare(i))), remote];
  const layouts = { current: null, autoSave: null, saved: {}, customGrids: [], desktopMeta: META.map((m) => ({ ...m })), desktops: {
    'desk-p': { autoSave: { windows: NOW, grid: null, updatedAt: 1000 } },
    'desk-w': { autoSave: { windows: [filesWin('w-1', dir('w1'), GB(0)), filesWin('w-2', dir('w2'), GB(1))], grid: null, updatedAt: 1000 } },
    'desk-r': { autoSave: { windows: [filesWin('r-1', dir('r1'), GB(0))], grid: null, updatedAt: 1000 } } } };
  // the 06:50 rollback point: 个人 TWELVE (eleven named + a file window), 工作 three
  const point = JSON.parse(J(layouts));
  point.desktops['desk-p'].autoSave.windows = [...NAMES.map((_, i) => named(i)), filesWin('win-p-files', dir('p-files'), GB(11))];
  point.desktops['desk-w'].autoSave.windows.push(filesWin('w-3', dir('w3'), GB(2)));
  const POINT = 'layout-2026-10-30T06-50-53-927Z-1h.json', SUMMARY = { 个人: 12, 工作: 3, 研究: 1 };
  // the scratch data/ is wiped EXCEPT data/bin (r4: the tracked wrappers — pty-wrapper.js… — without them every session a test starts dies at
  // birth, «Cannot find module …/data/bin/pty-wrapper.js», socket=gone): the worktree's OWN git copy stays (B-54d9 N2 — r4 copied the
  // caller's data/bin, a production checkout's when run from one)
  for (const e of fs.readdirSync(path.join(wt, 'data'))) if (e !== 'bin') fs.rmSync(path.join(wt, 'data', e), { recursive: true, force: true });
  fs.mkdirSync(path.join(wt, 'data', 'layout-history'), { recursive: true });
  fs.writeFileSync(path.join(wt, 'data', 'layouts.json'), J(layouts, null, 1));
  fs.writeFileSync(path.join(wt, 'data', 'layout-history', POINT), J({ at: 1793343053927, summary: SUMMARY, totalWindows: 16, change: [['个人', 12, 11]], layouts: point }));
  fs.writeFileSync(path.join(wt, 'data', 'layout-history', POINT.replace(/\.json$/, '.meta.json')), J({ at: 1793343053927, summary: SUMMARY, totalWindows: 16, change: [['个人', 12, 11]] }));
  let journal = '';
  // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
  const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' }, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv); srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 60000, 100)), 'the worktree server booted', journal.slice(-800))) return;
  const api = async (p) => (await fetch(`http://127.0.0.1:${PORT}${p}`)).json();

  // ── headless chrome over raw CDP ──
  const CDP = await freePort();
  const xdg = fs.mkdtempSync(path.join(ROOT, 'xdg-')); fs.chmodSync(xdg, 0o700);
  // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  const ch = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--window-size=1440,900', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ PATH: process.env.PATH }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: fakeHome, XDG_RUNTIME_DIR: xdg } });
  procs.add(ch);
  const pages = async () => { try { return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
  let first = null; for (let i = 0; i < 120 && !first; i++) { first = (await pages())[0]; if (!first) await sleep(250); }
  if (!ok(!!first, 'chrome exposed a CDP page target')) return;
  const client = async (wsUrl, { lang = 'zh', phone = false } = {}) => {
    const sock = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
    let seq = 0; const pend = new Map(); const hear = new Set(); // (⑥: the CDP events — a held request's Fetch.requestPaused)
    sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method) for (const f of hear) f(m); });
    const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
    const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
    if (phone) { await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
    else await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const X = { send, ev, close: () => { try { sock.close(); } catch { } }, on: (f) => { hear.add(f); return () => hear.delete(f); } };
    X.boot = async () => {
      // (主开发 r1291) THE ONE PAGE LOAD (scripts/cdp-page-load.mjs): tied to this navigation's document; every boot — a suite-built bundle's too — prints its time and asks
      const lp = await loadPage(send, `http://127.0.0.1:${PORT}/`, { who: 'test-layout-placeholder-ui boot' }); console.log(`  · a boot: the app booted in ${lp.ms} ms (${lp.asks} ask(s))`);
      const up = await until(async () => { try { return await ev('!!(window.app && window.app.desktopManager && window.app.desktopManager.activeDesktopId)'); } catch { return false; } }, 30000, 200);
      if (up) await ev('window.app.ready');
      return up;
    };
    X.tiles = () => ev(`[...document.querySelectorAll('.session-placeholder')].map((t) => { const w = t.closest('.window'), r = t.getBoundingClientRect(), wr = w ? w.getBoundingClientRect() : null; const q = (c) => t.querySelector(c); const nm = q('.session-placeholder-name'), hs = q('.session-placeholder-host'); const hr = hs ? hs.getBoundingClientRect() : null;
      return { kind: t.dataset.placeholder, name: nm?.textContent || '', say: q('.session-placeholder-say')?.textContent || '', why: q('.session-placeholder-why')?.textContent || '', where: q('.session-placeholder-where')?.textContent || '', tag: t.tagName, id: w ? [...app.wm.windows.values()].find((x) => x.element === w)?.id : null, w: Math.round(r.width), h: Math.round(r.height), inside: !!wr && r.left >= wr.left - 1 && r.right <= wr.right + 1 && r.top >= wr.top - 1 && r.bottom <= wr.bottom + 1, shown: r.width > 0 && r.height > 0 && getComputedStyle(w).visibility !== 'hidden',
        nameCut: !!nm && nm.scrollWidth > nm.clientWidth + 1, nameShown: !!nm && (() => { const nr = nm.getBoundingClientRect(); return nr.height >= 10 && nr.top >= r.top - 1 && nr.bottom <= r.bottom + 1; })(), fits: t.scrollHeight <= t.clientHeight + 1, host: hs?.textContent || '', hostWhole: !!hs && hs.scrollWidth <= hs.clientWidth + 1 && hr.width > 0 && hr.left >= r.left - 1 && hr.right <= r.right + 1 && getComputedStyle(hs).visibility !== 'hidden',
        doors: [...t.querySelectorAll('.session-placeholder-door')].map((b) => { const br = b.getBoundingClientRect(); return { door: b.dataset.door, text: b.textContent, w: Math.round(br.width), h: Math.round(br.height), px: parseFloat(getComputedStyle(b).fontSize) }; }),
        minPx: Math.min(...[...t.querySelectorAll('div,button')].filter((e) => e.childElementCount === 0 && e.textContent.trim()).map((e) => parseFloat(getComputedStyle(e).fontSize))) }; })`);
    X.shot = async (name) => { if (!SHOTS) return null; await until(() => ev("(() => { const s = document.getElementById('loading-screen'); if (!s || !s.isConnected) return true; const c = getComputedStyle(s); return c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05; })()").catch(() => true), 20000, 200); await sleep(300); const r = await send('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name + '.png'); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; };
    X.click = async (expr) => { const p = await ev(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView?.({ block: 'center' }); const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`); if (!p) return false; for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 }); return true; };
    return X;
  };
  const newPage = async (opts) => { const { targetId } = await P1.send('Target.createTarget', { url: 'about:blank', newWindow: true }); let pt = null; for (let i = 0; i < 40 && !pt; i++) { pt = (await pages()).find((t) => t.id === targetId); if (!pt) await sleep(150); } return pt ? client(pt.webSocketDebuggerUrl, opts) : null; };
  const P1 = await client(first.webSocketDebuggerUrl, { lang: 'zh' });
  let P2 = null, PH = null, PJ = null;
  try {
    // ① the desktop page
    const want = (X, n) => until(async () => (await X.tiles()).length === n, 20000, 200);
    ok(gateOf(await P1.boot()) && verdictOf(await want(P1, 12)), '① the desktop page (zh) booted on 个人 and built TWELVE placeholder tiles (2.369.363: none — the record\'s windows were unbuildable)', await P1.tiles().catch((e) => e.message));
    const t1 = await P1.tiles();
    const stopped = t1.filter((t) => t.kind === 'stopped'), gone = t1.filter((t) => t.kind === 'unavailable');
    ok(stopped.length === 4 && gone.length === 8 && gateOf(stopped.every((t) => t.say === zhSays('Session stopped — click to resume') && t.tag === 'BUTTON')) && verdictOf(gone.every((t) => t.say === zhSays('Session unavailable') && t.tag === 'DIV')), `① four «会话已停止 — 点击恢复» (buttons) + eight «会话不可用» (the seven nameless + the remote one) (${stopped.length} + ${gone.length})`, t1.map((t) => [t.kind, t.say]));
    ok(verdictOf(t1.every((t) => [...NAMES, LONG].includes(t.name) && t.inside && t.shown && t.w >= 120 && t.h >= 60)), '① each tile says its window\'s NAME (the title\'s, not the first message) and sits inside its window, drawn (≥ 120×60)', t1.map((t) => [t.name, t.w, t.h, t.inside, t.shown]));
    // ⑤ r3: why, and the three doors — every «会话不可用» tile
    const WHY = [zhSays('This window was saved without its conversation or its folder, so it cannot be reopened from here.'), zhSays('The record of its conversation is gone from this hub.'), zhSays('Its machine “{host}” is not paired with this hub.', { host: 'host-gpu' })];
    ok(verdictOf(gone.every((t) => WHY.includes(t.why) && t.doors.length === 3 && t.doors.map((d) => d.text).join('|') === `恢复之前的布局…|${zhSays('Open the session list')}|移除` && t.doors.every((d) => d.h >= 44 && d.w >= 44))), '⑤ every «会话不可用» tile SAYS WHY in one line and offers three doors — 恢复之前的布局… · 打开会话列表 · 移除 — each ≥ 44 px (2.369.365 r2: none)', gone.map((t) => [t.name, t.why, t.doors.map((d) => [d.text, d.w, d.h])]));
    ok(verdictOf(t1.every((t) => t.fits && t.nameShown)), '⑤ at 1440 every tile FITS its window and shows its name (r3 run 1: the remote tile overflowed and its name line had shrunk away — the name now never shrinks, the tile scrolls from its top)', t1.filter((t) => !t.fits || !t.nameShown).map((t) => [t.id, t.fits, t.nameShown]));
    const rt = t1.find((t) => t.id === 'win-p-r');
    ok(gateOf(rt) && rt.name === LONG && gateOf(rt.nameCut) && rt.host === '在 host-gpu' && gateOf(rt.hostWhole) && rt.where === '/srv/remote/build' && verdictOf([zhSays('The record of its conversation is gone from this hub.'), zhSays('Its machine “{host}” is not paired with this hub.', { host: 'host-gpu' })].includes(rt.why)), '⑤ the REMOTE tile: its 60-char title is cut by the ellipsis, its machine «在 host-gpu» is its OWN line, seen whole (r2: « · host-gpu» was cut off with the title), its folder shown, its reason the record\'s (gone) or the hub\'s (not paired)', rt);
    const st0 = t1.find((t) => t.id === 'win-p-0');
    ok(gateOf(st0) && st0.where === '/srv/u/proj-0' && gone.find((t) => t.id === 'win-p-4')?.where === '', '⑤ the folder the record holds is on the tile (the stopped one\'s); a nameless record holds none and its reason says so', { st: st0 && st0.where, un: gone.find((t) => t.id === 'win-p-4') });
    await P1.shot('desktop-zh-1440');
    // ⑤ r4 «打开会话列表»: the list opens on ALL, searched by the window's name — a RUNNING conversation of that name (the
    // incident's: the resume-all's late answer started it in a session no window shows) is SHOWN and marked
    const vanCwd = path.join(ROOT, 'files', 'van'); fs.mkdirSync(vanCwd, { recursive: true });
    const vws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const vmsgs = [];
    vws.on('message', (d) => { try { vmsgs.push(JSON.parse(d)); } catch { } });
    await new Promise((r, e) => { vws.on('open', r); vws.on('error', e); });
    // a TERMINAL session: the fake claude (`exec sleep 600`) runs in its pty for the whole suite; the door's search is the same
    // for any mode (r4 runs 1-4 were red here on the harness: the create's name field, then the scratch data/ wiped of data/bin)
    vws.send(J({ type: 'create', backend: 'claude', mode: 'terminal', cwd: vanCwd, cols: 80, rows: 24, reqId: 'lsw-van', sessionName: NAMES[5] })); // the wire's name field (session-lifecycle createSession's)
    await until(() => vmsgs.some((m) => m.type === 'created' && m.reqId === 'lsw-van'), 20000, 100);
    const vanId = vmsgs.find((m) => m.type === 'created' && m.reqId === 'lsw-van')?.sessionId || null;
    // the creating socket stays open through ⑤ (test-agent-window-chrome's shape: a birth whose only client left at once is not the case under test)
    const liveRow = `(app.sidebar._allSessions || []).filter((s) => s.status === 'live' && (s.name === ${J(NAMES[5])} || s.webuiName === ${J(NAMES[5])})).map((s) => s.sessionId)`;
    ok(!!vanId && verdictOf(await until(async () => (await P1.ev(liveRow)).length === 1, 20000, 250)), '⑤ a RUNNING session «Van build» is on the hub (a raw create: no window shows it) — the sidebar\'s rows hold it live', { vanId, rows: await P1.ev(liveRow).catch((e) => e.message), webui: await P1.ev('(app.sidebar._webuiSessions || []).map((w) => [w.id, w.name, w.mode, w.backend])').catch((e) => e.message), frames: vmsgs.map((m) => m.type).slice(-12), exits: vmsgs.filter((m) => /exit|error|refus/i.test(m.type)).slice(0, 3), journal: journal.split('\n').filter((l) => /sess-1-|\[session\]|Van build/.test(l)).slice(-8) });
    const sbOpen0 = await P1.ev('!!app.sidebar.isOpen');
    const found = `(() => { const c = [...document.querySelectorAll('.session-item-card.door-found')]; return c.map((x) => ({ text: x.textContent.slice(0, 80), seen: (() => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight; })() })); })()`;
    ok(gateOf(await P1.click(`app.wm.windows.get('win-p-5')?.element.querySelector('[data-door="sessions"]')`)) && verdictOf(await until(async () => (await P1.ev(`app.sidebar.isOpen !== false && app.sidebar._activeView === null && document.getElementById('session-filter').value === ${J(NAMES[5])}`)) && (await P1.ev(found)).length === 1, 8000)), '⑤ «打开会话列表» opens the session list on ALL, searched by the window\'s name («Van build») — and the RUNNING row is SHOWN, marked, on screen (23eaffef5: the 停止 view — the live row filtered away, «没有正在运行的会话»)', await P1.ev(`({ open: app.sidebar.isOpen, view: app.sidebar._activeView, q: document.getElementById('session-filter').value, found: ${found}, quick: [...document.querySelectorAll('#status-quick-tabs .status-quick-tab')].map((b) => b.textContent + (b.classList.contains('active') ? '*' : '')) })`).catch((e) => e.message));
    const fd = (await P1.ev(found))[0];
    ok(gateOf(fd) && gateOf(/Van build/.test(fd.text)) && gateOf(fd.seen) && J(await P1.ev('[...app.sidebar._statusFilter].sort()')) === J(['external', 'live', 'stopped', 'tmux']), '⑤ …the marked row is «Van build», seen; the status filter is as it was (the door sets the search only)', fd);
    await P1.shot('sessions-zh-1440');
    await P1.ev(`(() => { app.sidebar._doorFound = null; document.getElementById('session-filter').value = ''; app.sidebar._render(); app.sidebar.toggle(${sbOpen0}); return true; })()`); // the list as it was (open, it narrows the grid)
    try { vws.close(); } catch { }
    await sleep(800);
    // the grace: nothing dropped
    await sleep(22000);
    await P1.ev('(async () => { const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; await lm._doAutoSave(); return true; })()');
    await sleep(1500);
    const rec1 = (await api('/api/layouts')).desktops['desk-p'].autoSave.windows;
    ok(rec1.length === 12 && rec1.filter((w) => w.backendSessionId).length === 4, `① past the 20 s grace (and a save) the server's 个人 still holds TWELVE — none dropped as 'unbuilt' (${rec1.length})`, rec1.map((w) => w.winId));
    // ② a second desktop page; a close on the first reaches it live
    P2 = await newPage({ lang: 'zh' });
    ok(!!P2 && gateOf(await P2.boot()) && verdictOf(await want(P2, 12)), '② a second desktop page shows the same twelve placeholders');
    const target = gone.find((t) => t.id !== 'win-p-r' && t.id !== 'win-p-4' && t.id !== 'win-p-5').id;
    const confirmUp = () => P1.ev(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.querySelector('h3')?.textContent === '移除这个窗口？'); return d ? { msg: d.querySelector('.dialog-hint')?.textContent || d.textContent, ok: d.querySelector('.btn-create')?.textContent, cancel: d.querySelector('.btn-cancel')?.textContent } : null; })()`);
    await P1.ev(`(() => { app.wm.focusWindow(${J(target)}); return true; })()`); // its frame on top: the ✕ a person sees
    ok(gateOf(await P1.click(`app.wm.windows.get(${J(target)})?.element.querySelector('.win-close')`)) && verdictOf(await until(async () => !!(await confirmUp()), 5000)), '② ✕ on an unavailable tile ASKS first: «移除这个窗口？» (r2: closed at once — the entry gone from the record)', await confirmUp());
    const cu = await confirmUp();
    ok(gateOf(cu) && gateOf(/永久删除/.test(cu.msg)) && cu.ok === '移除' && cu.cancel === '取消', '② …the confirm says the entry is deleted FOR GOOD (only an older rollback point still holds it); 移除 / 取消', cu);
    await P1.shot('confirm-remove-zh');
    ok(gateOf(await P1.click(`[...document.querySelectorAll('.dialog')].find((x) => x.querySelector('h3')?.textContent === '移除这个窗口？')?.querySelector('.btn-cancel')`)) && verdictOf(await until(async () => !(await confirmUp()), 3000)), '② cancel closes the confirm');
    await sleep(2500);
    ok((await api('/api/layouts')).desktops['desk-p'].autoSave.windows.length === 12 && verdictOf((await P1.tiles()).some((t) => t.id === target)), '② …and KEEPS the entry: the tile stays, the server\'s 个人 still holds twelve');
    ok(gateOf(await P1.click(`app.wm.windows.get(${J(target)})?.element.querySelector('[data-door="remove"]')`)) && gateOf(await until(async () => !!(await confirmUp()), 5000)) && verdictOf(await P1.click(`[...document.querySelectorAll('.dialog')].find((x) => x.querySelector('h3')?.textContent === '移除这个窗口？')?.querySelector('.btn-create')`)), '② «移除» asks the same confirm, and 移除 is pressed');
    ok(verdictOf(await until(async () => (await api('/api/layouts')).desktops['desk-p'].autoSave.windows.length === 11, 8000)), '② the server\'s record holds ELEVEN (the person\'s confirmed close is the one way a nameless placeholder leaves)');
    ok(verdictOf(await until(async () => (await P2.tiles()).length === 11 && !(await P2.tiles()).some((t) => t.id === target), 8000)), '② …and the second page\'s tile closed LIVE (the record without it ⇒ it closes there) — its four «stopped» tiles stay tiles (the record\'s same dead attach is no new recipe)', await P2.tiles());
    await P2.shot('desktop2-zh-after-close');
    // ③ the phone
    PH = await newPage({ lang: 'zh', phone: true });
    ok(!!PH && gateOf(await PH.boot()) && verdictOf(await until(async () => (await PH.ev('app.isMobile')) && (await PH.tiles()).some((t) => t.shown), 20000, 200)), '③ a phone (390×844, touch, zh) booted as a phone and shows its window on show as a placeholder tile');
    await PH.ev(`(() => { app.wm.focusWindow('win-p-r'); return true; })()`);
    await until(async () => (await PH.tiles()).some((t) => t.shown && t.id === 'win-p-r'), 5000, 200);
    const ph = (await PH.tiles()).filter((t) => t.shown);
    ok(ph.length >= 1 && ph[0].w >= 300 && ph[0].h >= 300 && gateOf(ph[0].inside) && verdictOf([zhSays('Session stopped — click to resume'), zhSays('Session unavailable')].includes(ph[0].say)), '③ the phone\'s tile fills its window (≥ 300×300), words in zh', ph);
    const pr = ph.find((t) => t.id === 'win-p-r');
    ok(gateOf(pr) && pr.minPx >= 16 && pr.doors.length === 3 && gateOf(pr.doors.every((d) => d.h >= 44 && d.w >= 44 && d.px >= 16)) && gateOf(pr.hostWhole) && pr.host === '在 host-gpu' && verdictOf(pr.nameShown), '③ on the phone the «会话不可用» tile\'s every word is ≥ 16 px and its three doors ≥ 44 px; its machine is seen whole', pr && { minPx: pr.minPx, doors: pr.doors, host: pr.host, hostWhole: pr.hostWhole });
    await PH.shot('phone-zh-390');
    PJ = await newPage({ lang: 'ja', phone: true });
    ok(!!PJ && gateOf(await PJ.boot()) && verdictOf(await until(async () => (await PJ.tiles()).some((t) => t.shown && ['セッションは停止しています — クリックで再開', 'セッションを利用できません'].includes(t.say)), 20000, 200)), '③ …and in ja (セッションは停止しています — クリックで再開 / セッションを利用できません)', await PJ.tiles().catch(() => []));
    await PJ.ev(`(() => { app.wm.focusWindow('win-p-r'); return true; })()`);
    ok(verdictOf(await until(async () => (await PJ.tiles()).some((t) => t.shown && t.id === 'win-p-r' && t.doors.map((d) => d.text).join('|') === '以前のレイアウトを復元…|セッション一覧を開く|削除'), 5000, 200)), '③ …its doors in ja (以前のレイアウトを復元… · セッション一覧を開く · 削除)', (await PJ.tiles().catch(() => [])).filter((t) => t.shown));
    await PJ.shot('phone-ja-390');
    PH.close(); PJ.close();
    // ④ the door — from a «会话不可用» tile (r3): the dialog opens ON the newest point that still names its conversation
    ok(verdictOf(await P1.click(`app.wm.windows.get('win-p-4')?.element.querySelector('[data-door="rollback"]')`)), '④ the «Trip planner» tile\'s «恢复之前的布局…» is pressed');
    const deskBtn = `.lh-desk[data-id="${POINT}"][data-desk="个人"]`; // THE 06:50 row's 个人 (the close above wrote a newer point — its row comes first)
    ok(verdictOf(await until(() => P1.ev(`!!document.querySelector('${deskBtn}')`), 8000)), '④ the dialog (⚙ → System → 恢复之前的布局…\'s) lists the 06:50 point with each desktop its own button (个人 / 工作 / 研究)', await P1.ev(`[...document.querySelectorAll('.lh-desk')].map((b) => b.textContent)`).catch(() => null));
    const picked = await P1.ev(`[...document.querySelectorAll('.lh-desk.is-picked')].map((b) => ({ id: b.dataset.id, desk: b.dataset.desk, current: b.getAttribute('aria-current'), focused: document.activeElement === b }))`);
    const note = await P1.ev(`document.querySelector('.lh-slot')?.textContent || ''`);
    ok(picked.length === 1 && picked[0].id === POINT && picked[0].desk === '个人' && picked[0].current === 'true' && verdictOf(/Trip planner/.test(note)), '④ …with the 06:50 point\'s 个人 SELECTED (the newest point whose 个人 still names «Trip planner»\'s conversation — the newer ones hold it nameless) and a line that says so', { picked, note, rows: await P1.ev(`[...document.querySelectorAll('.lh-row')].length`) });
    await P1.shot('dialog-zh'); // tile A's OWN dialog, before the second tile's press (B-54d9 N1: taken after it, the two shots were one picture)
    // r4: a SECOND tile's door while the dialog is open ⇒ the dialog is redrawn for ITS slot (23eaffef5: raised with A's line)
    ok(gateOf(await P1.ev(`(() => { const b = app.wm.windows.get('win-p-9')?.element.querySelector('[data-door="rollback"]'); if (!b) return false; b.click(); return true; })()`)) && verdictOf(await until(() => P1.ev(`/Cluster admin/.test(document.querySelector('.lh-slot')?.textContent || '') && document.querySelectorAll('.lh-slot').length === 1 && !!document.querySelector('${deskBtn}.is-picked')`), 8000)), '④ …tile «Cluster admin»\'s «恢复之前的布局…» pressed while it is open: ONE dialog, redrawn for «Cluster admin» (its line, its point selected)', await P1.ev(`({ notes: [...document.querySelectorAll('.lh-slot')].map((x) => x.textContent), picked: [...document.querySelectorAll('.lh-desk.is-picked')].map((b) => b.dataset.id + '/' + b.dataset.desk) })`).catch((e) => e.message));
    await P1.shot('dialog-second-tile-zh');
    const deskWords = await P1.ev(`[...document.querySelectorAll('.lh-desk')].map((b) => [b.textContent, b.title])`);
    const w0650 = await P1.ev(`(() => { const b = document.querySelector('${deskBtn}'); return b ? [b.textContent, b.title] : null; })()`);
    ok(gateOf(w0650) && gateOf(/^个人 12/.test(w0650[0])) && w0650[1] === zhSays('Restore only “{desktop}”', { desktop: '个人' }), '④ the 06:50 row\'s button says the desktop and its count («个人 12 …»), its title «只恢复「个人」»', { w0650, all: deskWords });
    ok(gateOf(await P1.click(`document.querySelector('${deskBtn}')`)) && verdictOf(await until(() => P1.ev(`[...document.querySelectorAll('button')].some((b) => b.textContent === ${JSON.stringify(zhSays('Restore only “{desktop}”', { desktop: '个人' }))})`), 5000)), '④ the press asks first: «只恢复「个人」…？» (the other desktops stay as they are now)');
    await P1.shot('confirm-zh');
    const reloads = (X) => X.ev('window.__lswMark = 1; true');
    await reloads(P1); await reloads(P2);
    const jAt = journal.length; // the hub's own lines from the press on (④'s facts below)
    ok(verdictOf(await P1.click(`[...document.querySelectorAll('button')].find((b) => b.textContent === ${JSON.stringify(zhSays('Restore only “{desktop}”', { desktop: '个人' }))})`)), '④ the confirm is pressed');
    ok(verdictOf(await until(async () => (await api('/api/layouts')).desktops['desk-p'].autoSave.windows.length === 12, 8000)), '④ the server\'s 个人 is the point\'s TWELVE', (await api('/api/layouts')).desktops['desk-p'].autoSave.windows.map((w) => w.winId));
    const after = await api('/api/layouts');
    ok(after.desktops['desk-w'].autoSave.windows.length === 2 && after.desktops['desk-r'].autoSave.windows.length === 1, '④ …工作 and 研究 as they are NOW (2 / 1 — the point held 工作 three)', { w: after.desktops['desk-w'].autoSave.windows.length, r: after.desktops['desk-r'].autoSave.windows.length });
    const reloaded = (X) => until(async () => { try { return (await X.ev('window.__lswMark === undefined && !!(window.app && app.desktopManager && app.desktopManager.activeDesktopId)')); } catch { return false; } }, 20000, 250);
    ok(gateOf(await reloaded(P1)) && verdictOf(await reloaded(P2)), '④ both pages reloaded (layout-restored is broadcast to every client)');
    const built = (X) => until(async () => (await X.ev(`${J(point.desktops['desk-p'].autoSave.windows.map((w) => w.winId))}.filter((id) => app.wm.windows.has(id)).length`)) === 12 && (await X.tiles()).length === 11, 20000, 250);
    // the facts that name the half (lane bl-windows, the 2.369.410 hosted red — this leg said nothing): each page's point ids it
    // lacks and its window and tile counts; the server's 个人 after the reload against the point (what it lacks, what it adds);
    // the hub's last layout lines since the press (a refusal, a write) — compact: ok() keeps 900 characters
    const PIDS = point.desktops['desk-p'].autoSave.windows.map((w) => w.winId);
    const facts = async (X) => { try { const r = await X.ev(`(() => { const ids = ${J(PIDS)}; return { lacks: ids.filter((id) => !app.wm.windows.has(id)), windows: app.wm.windows.size }; })()`); return { ...r, tiles: (await X.tiles()).length }; } catch (e) { return String(e && e.message || e).slice(0, 60); } };
    const b1 = await built(P1), b2 = await built(P2);
    const srvFacts = async () => { try { const ids = (await api('/api/layouts')).desktops['desk-p'].autoSave.windows.map((w) => w.winId); return { n: ids.length, lacks: PIDS.filter((x) => !ids.includes(x)), adds: ids.filter((x) => !PIDS.includes(x)) }; } catch { return null; } };
    ok(gateOf(b1) && verdictOf(b2), '④ on a hub whose sessions are stopped the restored 个人 shows TWELVE windows on both pages — eleven placeholders + the file window, not 0', b1 && b2 ? undefined : { P1: await facts(P1), P2: await facts(P2), server: await srvFacts(), hub: journal.slice(jAt).split('\n').filter((l) => /\[layout/.test(l)).slice(-3).map((l) => l.slice(0, 100)) });
    await P1.shot('restored-zh-1440');

    // ⑥ lane phone-dock-restore (the owner 2026-11-02 on the iPhone: «恢复之前布局的那个按钮加载速度有点慢，然后也没有任何提示让人那边
    //    confused»): A DOOR THAT WAITS SAYS IT WAITS. The hub's answers HELD (CDP Fetch on /api/layout-history*): the dialog's shell
    //    and «正在读取布局历史…» stand within 300 ms, before the answer; a read that fails is SAID («读取布局历史失败：…» — never «暂无回滚点»);
    //    a restore's press says «正在恢复…» while the hub works; the page that asked shows ITS toast alone (the base: «布局已在另一台设备上
    //    恢复» above it — the hub's broadcast reaches the asking page too). RED CONTROL: this tree's bundle with the lane's lines of
    //    setup-flows.js / app.js put back as 74b98357e had them — the same probe reads «加载中…», «暂无回滚点», the button as it was, two toasts.
    // (lane ui-language pick 4: the layout history's button and its confirm say the dialog's own verb — `layout::Restore` «恢复»,
    //  as in «恢复之前的布局…»; the release's «还原» stays the word of the other «Restore» senses)
    const probe6 = async (X) => {
      const held = []; const off = X.on((m) => { if (m.method === 'Fetch.requestPaused' && /\/api\/layout-history/.test(m.params.request.url)) held.push(m.params.requestId); });
      const navs = []; const offN = X.on((m) => { if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navs.push(Date.now()); }); // (r2: the page's reloads)
      const next = async (ms = 8000) => { await until(() => held.length > 0, ms, 20); return held.shift(); };
      const out = {};
      try {
        await X.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/layout-history*', requestStage: 'Request' }] });
        const DLG = `document.getElementById('layout-history-dialog')`;
        // (a) the shell before the answer: the press's own clock to two frames later
        out.shell = await X.ev(`(async () => { const t0 = performance.now(); void app._showLayoutHistory(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const d = ${DLG}; return { ms: Math.round(performance.now() - t0), seen: !!d && d.getClientRects().length > 0, says: d ? (d.querySelector('.dialog-body') || d).textContent.trim() : null, list: !!(d && d.querySelector('.lh-list')) }; })()`);
        let id = await next(); out.heldGet = !!id;
        await X.send('Fetch.continueRequest', { requestId: id });
        await until(() => X.ev(`${DLG}?.querySelectorAll('.lh-row').length || 0`), 8000, 50); out.rows = await X.ev(`${DLG}?.querySelectorAll('.lh-row').length || 0`);
        await X.ev(`(${DLG}?.querySelector('.dialog-close')?.click(), true)`); await sleep(300);
        // (b) a read that fails is said
        await X.ev('(void app._showLayoutHistory(), true)'); id = await next();
        await X.send('Fetch.failRequest', { requestId: id, errorReason: 'ConnectionRefused' });
        await until(() => X.ev(`!/正在读取|加载中/.test(${DLG}?.textContent || '加载中')`), 8000, 50);
        out.failSays = await X.ev(`(${DLG}?.querySelector('.dialog-body')?.textContent || '').trim()`);
        await X.ev(`(${DLG}?.querySelector('.dialog-close')?.click(), true)`); await sleep(300);
        // (c) the restore's press while the hub works, and the toasts of the page that asked
        await X.ev('(void app._showLayoutHistory(), true)'); id = await next(); await X.send('Fetch.continueRequest', { requestId: id });
        await until(() => X.ev(`!!${DLG}?.querySelector('.lh-restore')`), 8000, 50);
        await X.ev(`(() => { window.__lh6 = []; const g = document.getElementById('global-toasts') || document.body; new MutationObserver(() => { for (const t of g.querySelectorAll('.global-toast')) if (!window.__lh6.includes(t.textContent)) window.__lh6.push(t.textContent); }).observe(g, { childList: true, subtree: true, characterData: true }); return 1; })()`);
        await X.click(`${DLG}.querySelector('.lh-restore')`);
        await until(() => X.ev(`[...document.querySelectorAll('button')].some((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`), 5000, 50);
        await X.click(`[...document.querySelectorAll('button')].find((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`);
        id = await next(); await sleep(300);
        out.busy = await X.ev(`(() => { const b = ${DLG}?.querySelector('.lh-restore[aria-busy="true"]'); return { open: !!${DLG}, words: b ? b.textContent : null, held: !!${DLG}?.querySelector('.lh-list')?.inert }; })()`);
        await X.ev('window.__lswMark6 = 1; true');
        await X.send('Fetch.continueRequest', { requestId: id });
        await until(() => X.ev(`(window.__lh6 || []).some((t) => /布局已恢复/.test(t))`), 8000, 20); await sleep(150);
        out.toasts = await X.ev('window.__lh6 || []').catch(() => null);
      } finally { off(); try { await X.send('Fetch.disable'); } catch { } }
      await until(async () => { try { return (await X.ev('window.__lswMark6 === undefined && !!(window.app && app.desktopManager && app.desktopManager.activeDesktopId)')); } catch { return false; } }, 20000, 250);
      await sleep(1200); offN(); out.reloads = navs.length;
      return out;
    };
    const good6 = (o) => !!o && !!o.shell && o.shell.seen && o.shell.ms < 300 && o.shell.says === '正在读取布局历史…' && !o.shell.list && o.heldGet && o.rows >= 1;
    const fail6 = (o) => !!o && /^读取布局历史失败：/.test(o.failSays || '') && !/暂无回滚点/.test(o.failSays || '');
    const busy6 = (o) => !!o && !!o.busy && o.busy.open && o.busy.words === '正在恢复…' && o.busy.held;
    const toast6 = (o) => !!o && Array.isArray(o.toasts) && o.toasts.some((t) => /布局已恢复 — 正在刷新/.test(t)) && !o.toasts.some((t) => /另一台设备/.test(t));
    const g6 = await probe6(P1);
    ok(verdictOf(good6(g6)), `⑥ the GET held: the dialog's shell stands ${g6.shell && g6.shell.ms} ms after the press (< 300) saying «${g6.shell && g6.shell.says}», no list yet; the answer released ⇒ ${g6.rows} rows`, g6);
    ok(verdictOf(fail6(g6)), `⑥ a read that fails is SAID in the dialog: «${g6.failSays}» (never «暂无回滚点»)`, g6.failSays);
    ok(verdictOf(busy6(g6)), `⑥ the restore's press while the hub works: the button says «${g6.busy && g6.busy.words}», the list held`, g6.busy);
    ok(gateOf(toast6(g6)) && g6.reloads === 1, `⑥ the page that asked shows ITS toast alone: ${J(g6.toasts)} — and reloads once (${g6.reloads}; r2: the broadcast that names its rid)`, g6);
    await P1.shot('history-busy-zh');
    // ⑦ round 2 (P4 — the broadcast had no identity: ANY `layout-restored` during this page's press counted as its own, so a press
    //    the hub refused said «restored» and reloaded, and another device's restore was swallowed): the POST names its rid, the hub
    //    echoes it, the page matches ITS OWN only (⑥ (c) is the own: one toast, one reload). Here the POST is HELD; another device's
    //    broadcast injected during it ⇒ that device's words, at once, no «reloading»; the POST then refused (404 «not found») ⇒ the
    //    error said, the button's words back, NO reload. RED CONTROL: app.js matching any broadcast during the press (round 1).
    const probe7 = async (X) => {
      const held = [], navs = []; const off = X.on((m) => { if (m.method === 'Fetch.requestPaused' && /\/api\/layout-history/.test(m.params.request.url)) held.push(m.params); if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navs.push(Date.now()); });
      const next = async (ms = 8000) => { await until(() => held.length > 0, ms, 20); return held.shift(); };
      const out = {}, DLG = `document.getElementById('layout-history-dialog')`;
      try {
        await X.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/layout-history*', requestStage: 'Request' }] });
        await X.ev('(void app._showLayoutHistory(), true)'); let p = await next(); await X.send('Fetch.continueRequest', { requestId: p.requestId });
        await until(() => X.ev(`!!${DLG}?.querySelector('.lh-restore')`), 8000, 50);
        await X.ev(`(() => { window.__lh7 = []; const g = document.getElementById('global-toasts') || document.body; new MutationObserver(() => { for (const t of g.querySelectorAll('.global-toast')) if (!window.__lh7.includes(t.textContent)) window.__lh7.push(t.textContent); }).observe(g, { childList: true, subtree: true, characterData: true }); return 1; })()`);
        await X.click(`${DLG}.querySelector('.lh-restore')`);
        await until(() => X.ev(`[...document.querySelectorAll('button')].some((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`), 5000, 50);
        await X.click(`[...document.querySelectorAll('button')].find((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`);
        p = await next(); try { out.rid = JSON.parse(p.request.postData || '{}').rid || null; } catch { out.rid = null; }
        await X.ev(`(() => { window.__mark7 = 1; ${relayBroadcastJs(`{ type: 'layout-restored', rid: 'r-another-device' }`, "app.ws.globalHandlers")} return 1; })()`);
        await sleep(400); out.during = await X.ev('[...(window.__lh7 || [])]');
        const n0 = navs.length;
        await X.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 404, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(J({ error: 'not found' })).toString('base64') });
        await sleep(2500); out.reloads = navs.length - n0;
        out.after = await X.ev(`(() => ({ mark: window.__mark7 === 1, toasts: [...(window.__lh7 || [])], open: !!${DLG}, words: ${DLG}?.querySelector('.lh-restore')?.textContent || null, busy: !!${DLG}?.querySelector('[aria-busy="true"]'), held: !!${DLG}?.querySelector('.lh-list')?.inert }))()`).catch(() => null);
        await X.ev(`(${DLG}?.querySelector('.dialog-close')?.click(), true)`).catch(() => { }); await sleep(300);
      } finally { off(); try { await X.send('Fetch.disable'); } catch { } }
      await until(async () => { try { return (await X.ev('!!(window.app && app.desktopManager && app.desktopManager.activeDesktopId)')); } catch { return false; } }, 20000, 250);
      return out;
    };
    // (a toast's textContent ends with its close ✕ — the exact words are compared without it: never «… — 正在刷新…»)
    const own7 = (o) => !!o && /^r[0-9a-z]{6,}$/.test(o.rid || '') && !!o.after && o.after.mark && o.reloads === 0 && o.after.toasts.some((t) => /not found|失败/.test(t)) && !o.after.toasts.some((t) => /布局已恢复 — 正在刷新/.test(t))
      && (o.during || []).some((t) => t.replace(/✕$/, '') === '布局已在另一台设备上恢复') && o.after.open && o.after.words === '恢复' && !o.after.busy && !o.after.held;
    const g7 = await probe7(P1);
    ok(verdictOf(own7(g7)), `⑦ the press names its restore (rid «${g7.rid}»); another device's broadcast during it says «${(g7.during || []).join(' | ')}»; the hub then refuses the press ⇒ the error said (${J(g7.after && g7.after.toasts)}), the button «${g7.after && g7.after.words}» again, ${g7.reloads} reloads`, g7);
    // ⑥ r3 (Q1 — a LOST ANSWER: the hub wrote the restore and broadcast it, the POST's answer never came back; round 1 reloaded
    //    at 900 ms, round 2 waited on that POST for ever under «正在恢复…»): the POST HELD, never answered; the broadcast naming
    //    the press's rid injected ⇒ the press's own toast, once, and ONE reload within 1.5 s. RED CONTROL: app.js's r2 line.
    const probe8 = async (X) => {
      const held = [], navs = []; const off = X.on((m) => { if (m.method === 'Fetch.requestPaused' && /\/api\/layout-history/.test(m.params.request.url)) held.push(m.params); if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navs.push(Date.now()); });
      const next = async (ms = 8000) => { await until(() => held.length > 0, ms, 20); return held.shift(); };
      const out = {}, DLG = `document.getElementById('layout-history-dialog')`; let post = null;
      try {
        await X.send('Fetch.enable', { patterns: [{ urlPattern: '*/api/layout-history*', requestStage: 'Request' }] });
        await X.ev('(void app._showLayoutHistory(), true)'); const p = await next(); await X.send('Fetch.continueRequest', { requestId: p.requestId });
        await until(() => X.ev(`!!${DLG}?.querySelector('.lh-restore')`), 8000, 50);
        // (the toasts ⑦ left on screen are not this press's: only a toast drawn after this line is counted)
        await X.ev(`(() => { window.__lh8 = []; const g = document.getElementById('global-toasts') || document.body, old = new Set(g.querySelectorAll('.global-toast')); new MutationObserver(() => { for (const t of g.querySelectorAll('.global-toast')) if (!old.has(t) && !window.__lh8.includes(t.textContent)) window.__lh8.push(t.textContent); }).observe(g, { childList: true, subtree: true, characterData: true }); return 1; })()`);
        await X.click(`${DLG}.querySelector('.lh-restore')`);
        await until(() => X.ev(`[...document.querySelectorAll('button')].some((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`), 5000, 50);
        await X.click(`[...document.querySelectorAll('button')].find((b) => b.textContent === '恢复' && !b.classList.contains('lh-restore') && b.getClientRects().length)`);
        post = await next(); try { out.rid = JSON.parse(post.request.postData || '{}').rid || null; } catch { out.rid = null; }
        const n0 = navs.length, t0 = Date.now();
        await X.ev(`(() => { ${relayBroadcastJs(`{ type: 'layout-restored', rid: ${J(out.rid)} }`, "app.ws.globalHandlers")} return 1; })()`);
        await sleep(300); out.toasts = await X.ev('[...(window.__lh8 || [])]').catch(() => null);
        await until(() => navs.length > n0, 3000, 20); out.ms = navs.length > n0 ? navs[n0] - t0 : null;
        await sleep(1500); out.reloads = navs.length - n0;
        if (!out.reloads) out.stuck = await X.ev(`${DLG}?.querySelector('.lh-restore[aria-busy="true"]')?.textContent || null`).catch(() => null);
      } finally { if (post) { try { await X.send('Fetch.failRequest', { requestId: post.requestId, errorReason: 'Aborted' }); } catch { } } off(); try { await X.send('Fetch.disable'); } catch { } }
      if (!out.reloads) { await sleep(400); await X.ev(`(${DLG}?.querySelector('.dialog-close')?.click(), true)`).catch(() => { }); await sleep(300); }
      await until(async () => { try { return (await X.ev('!!(window.app && app.desktopManager && app.desktopManager.activeDesktopId)')); } catch { return false; } }, 20000, 250);
      return out;
    };
    const lost8 = (o) => !!o && /^r[0-9a-z]{6,}$/.test(o.rid || '') && o.reloads === 1 && o.ms != null && o.ms <= 1500 && Array.isArray(o.toasts) && o.toasts.length === 1 && o.toasts[0].replace(/✕$/, '') === '布局已恢复 — 正在刷新…';
    const g8 = await probe8(P1);
    ok(verdictOf(lost8(g8)), `⑥ r3 the POST's answer LOST (held, never answered), the broadcast naming its rid «${g8.rid}» heard ⇒ the press's own toast ${J(g8.toasts)} and ${g8.reloads} reload ${g8.ms} ms after it (≤ 1500)`, g8);
    // the mutants (a copy of this tree's src/ with lines swapped — this tree's bundle otherwise), served for bundle.js
    const SF = fs.readFileSync(path.join(wt, 'src/lib/setup-flows.js'), 'utf8'), AP = fs.readFileSync(path.join(wt, 'src/lib/app.js'), 'utf8');
    const mutBoot = async (tag, back) => {
      const anchored = back.every(([src, from]) => src.split(from).length === 2);
      let mutSF = SF, mutAP = AP; for (const [src, from, to] of back) { if (src === SF) mutSF = mutSF.replace(from, to); else mutAP = mutAP.replace(from, to); }
      const MUTD = path.join(ROOT, tag); fs.cpSync(path.join(wt, 'src'), path.join(MUTD, 'src'), { recursive: true });
      fs.writeFileSync(path.join(MUTD, 'src/lib/setup-flows.js'), mutSF); fs.writeFileSync(path.join(MUTD, 'src/lib/app.js'), mutAP);
      await buildClientBundleApi({ repo, entry: path.join(MUTD, 'src/client.js'), outFile: path.join(MUTD, 'bundle.js'), nodePaths: [path.join(repo, 'node_modules')] });
      const MB = fs.readFileSync(path.join(MUTD, 'bundle.js')).toString('base64');
      const offB = P1.on((m) => { if (m.method === 'Fetch.requestPaused' && /bundle\.js/.test(m.params.request.url)) P1.send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body: MB }).catch(() => { }); });
      await P1.send('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
      await P1.boot(); await P1.send('Fetch.disable'); offB();
      return anchored;
    };
    // RED CONTROL (⑦): app.js takes ANY broadcast during the press as its own (round 1's line) — the refused press says «restored»
    const a7 = await mutBoot('mut7', [[AP, 'if (own && msg.rid && msg.rid === own.rid) { if (msg.unsaved) { noteStoreUnsaved(msg.unsaved); own.unsaved(msg.unsaved); } else own.landed(); return; }', 'if (own) { own.landed(); return; }']]);
    const r7 = await probe7(P1);
    ok(gateOf(a7) && !own7(r7), `RED CONTROL (⑦): app.js matching any broadcast during the press${a7 ? '' : ' — AN ANCHOR MOVED'} ⇒ the refused press reads as restored (${J(r7.after && r7.after.toasts)}, ${r7.reloads} reloads) — ⑦ red`, r7);
    // RED CONTROL (⑥ r3): app.js's r2 line — its own broadcast only marked, the reload left to the POST's answer ⇒ none, for ever
    const a8 = await mutBoot('mut8', [[AP, 'if (own && msg.rid && msg.rid === own.rid) { if (msg.unsaved) { noteStoreUnsaved(msg.unsaved); own.unsaved(msg.unsaved); } else own.landed(); return; }', 'if (own && msg.rid && msg.rid === own.rid) { own.heard = true; return; }']]);
    const r8 = await probe8(P1);
    ok(gateOf(a8) && !lost8(r8) && r8.reloads === 0, `RED CONTROL (⑥ r3): app.js's r2 line${a8 ? '' : ' — AN ANCHOR MOVED'} ⇒ the lost answer leaves ${J(r8.toasts)}, ${r8.reloads} reloads, the button «${r8.stuck}» — ⑥ r3 red`, r8);
    // RED CONTROL: the same probe over the base's dialog (the lane's lines put back) — each leg goes red by name
    const back = [[SF, "t('Reading the layout history…')", "t('Loading…')"], [SF, 'if (!r || r.error || !Array.isArray(r.entries)) {', 'if (false) {'], [SF, 'const entries = r.entries;', 'const entries = r?.entries || [];'],
      [SF, "b.textContent = t('Restoring…'); b.setAttribute('aria-busy', 'true'); if (list) list.inert = true; this._layoutRestoring = own;", ''],
      [AP, 'if (own && msg.rid && msg.rid === own.rid) { if (msg.unsaved) { noteStoreUnsaved(msg.unsaved); own.unsaved(msg.unsaved); } else own.landed(); return; }', ''], [AP, "if (own) { showToast(t('Layout restored on another device')); return; }", '']];
    const anchored = await mutBoot('mut6', back);
    const r6 = await probe6(P1);
    ok(gateOf(anchored) && !good6(r6) && !fail6(r6) && !busy6(r6) && !toast6(r6), `RED CONTROL (⑥): the base's dialog (the lane's ${back.length} lines put back${anchored ? '' : ' — AN ANCHOR MOVED'}) — the shell says «${r6.shell && r6.shell.says}», a failed read «${r6.failSays}», the pressed button «${r6.busy && r6.busy.words}», the toasts ${J(r6.toasts)} — each ⑥ leg red`, r6);
  } finally { P1.close(); if (P2) P2.close(); }
})();

console.log(`\n${fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`}${skipped ? ` (${skipped} skipped)` : ''}`);
process.exit(fail ? 1 : 0);
