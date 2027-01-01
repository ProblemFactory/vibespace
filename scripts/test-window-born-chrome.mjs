#!/usr/bin/env node
// test-window-born-chrome — A WINDOW IS BORN IN ITS PLACE, MEASURED IN A BROWSER (row B-b8f0, the owner's wish; lane bl-storage). A hub of
// this tree, headless Chrome, one desktop of twenty windows of all kinds: conversations that run, stopped ones with a recipe and one saved by
// its conversation alone, terminals, an explorer, a text, a page, a document, a picture, a table, bytes, a web view, Settings, Usage,
// Background Work, Search, For you; a tab group, a side-by-side one, one maximized, one minimized, one snapped. The page itself lays them
// out and saves them; what it saved is the measure of every later visit. EVERY PICTURE THE BROWSER DRAWS is read (a frame callback), for five seconds:
//   ① THE FIRST VISIT: from the press on the desktop's preview, the first picture that shows the desktop has every window where it was left:
//     box, order, minimized, maximized, groups and their front tab, title. In no later picture does a box change, a window come or go, or the front change
//   ② RED: the same visit with the clocks of the release (the place 500 ms behind the making, no frames, the groups after a second). What a red page would save of its desktop is not sent: the next leg reads the record as it was left
//   ③ THE PAGE's START on that desktop: from the picture in which the splash goes, the same
//   ④ A PERSON TAKES A FRAME IN HAND WHILE IT LOADS (the hub's answers about a file and the conversations are held back): one is moved, one is closed, one is
//     brought to the front. When the answers come, what the person did stands, the closed one does not come back, nothing takes the front
//   ③b A TERMINAL BEHIND ANOTHER TAB: on a visit and at the page's start its screen comes to the size of the pane on show and its program is told it, as the one on show, before anybody presses its tab. RED: it measures the box it has not
//   ③c THE NAMES: one that the person gave and one given at its start stand over their windows in every picture of the visit, though the recipe they are laid by has the first message. RED: the recipe is believed
//   ⑤ A PHONE: the window this tab showed on that desktop is on show in the first picture of its start, and it stays
//   ⑥ THE WAY BACK (r20144): a page started anew on a smaller screen. The maximized one, its □ pressed, stands in the frame it had before; the snapped one, pulled out by its title bar, has the size it had before, each as the same
//     share of this workspace as of the one it was left on
// Run: node scripts/test-window-born-chrome.mjs [--shots <dir>]
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker, scratchDir } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c, B-cdb2)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';   // 主开发 r1291: the suite's client is built as the product builds its own
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
const SCRUB_TMP = scratchDir('stmp-window-born'); fs.chmodSync(SCRUB_TMP, 0o700);   // B-1279: the start's own temp folder
const VNC_ENV = await vncEnv(), require = createRequire(import.meta.url), { WebSocket } = require('ws');
const { ok, counts } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ROOT = mintRoot('born-ui'), CONV = fs.mkdtempSync(path.join(os.tmpdir(), 'born-conv-')), sockets = new Set(); let hub = null, chrome = null;   // the conversations' folders are OUTSIDE /tmp/vs-*: discovery skips every minted root (src/fixture-guard.js)
process.on('exit', () => { for (const s of sockets) { try { s.close(); } catch { } } try { chrome?.kill('SIGKILL'); } catch { } try { hub?.stop(); } catch { } try { fs.rmSync(CONV, { recursive: true, force: true }); } catch { } });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const LOOK = 5000;   // how long every picture is read
/** …and a terminal that measures the box it has not, behind another tab (③b) */
const HIDDEN = [['src/lib/window-frame.js', '  if (!pane) return fn();\n', '  return fn();\n']];
/** …and a recipe whose name is believed (③c) */
const NAMES = [['src/lib/layout.js', '    return nameRead(ws, hub);\n', "    return '';\n"], ['src/lib/session-lifecycle.js', 'const name = app.sidebar?.getCustomName(spec.sessionKey || spec.backendSessionId || spec.sessionId) || app', 'const name = app']];
/** THE RELEASE's CLOCKS put back into a copy of the client (②): the maker is told no place, it goes in 500 ms later; a content that is on its way has no frame; the groups form a second behind */
const CLOCKS = [['src/lib/layout.js', '() => places.set(id, p), () => places.delete(id));', '() => {}, () => {});'], ['src/lib/layout.js', '    if (win) return layIn(wm, win, p);\n', '    if (win) { setTimeout(() => layIn(wm, win, p), 500); return win; }\n'],
  ['src/lib/layout.js', '    win = this._layFrame(ws, p);\n', '    return null;\n'], ['src/lib/layout.js', '    this.queueRecordChains(desk, state);\n    if (front) this._frontOfLaid(desk);\n', '    setTimeout(() => this.queueRecordChains(desk, state), 1000);\n'], ['src/lib/desktop-manager.js', '    if (building.length) this.app.layoutManager?.queueRecordChains?.(desktopId, state, { naming: building });\n', '    if (building.length) setTimeout(() => lm.queueRecordChains(desktopId, state, { naming: building }), 1000);\n']];

if (!CHROME) { console.log('  ⊘ SKIP no chrome/chromium on this box — every leg needs one'); process.exit(0); }
let dtach = true; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); } catch { dtach = false; }
if (!ok(dtach, 'dtach is here (this suite runs conversations and terminals)')) process.exit(1);

await (async () => {
  // ── the hub: this tree, a HOME of its own, a `claude` that starts and never answers ──
  const home = path.join(ROOT, 'home'), wt = path.join(ROOT, 'wt'), BIN = path.join(ROOT, 'bin'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true }); fs.mkdirSync(BIN, { recursive: true });
  fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexec sleep 900\n', { mode: 0o755 }); const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
  /** the client with these lines as they were → its bytes, handed to a page in the bundle's place */
  const redClient = async (name, edits) => { const dir = path.join(ROOT, name); fs.mkdirSync(dir); execFileSync('cp', ['-r', path.join(wt, 'src'), path.join(dir, 'src')]); fs.symlinkSync(path.join(repo, 'node_modules'), path.join(dir, 'node_modules'));
    for (const [rel, from, to] of edits) { const f = path.join(dir, rel), text = fs.readFileSync(f, 'utf8'); if (text.split(from).length !== 2) throw new Error(`${name}: ${rel} has not once ${from.slice(0, 70)}`); fs.writeFileSync(f, text.replace(from, () => to)); }
    await buildClientBundleApi({ repo, entry: path.join(dir, 'src/client.js'), outFile: path.join(dir, 'bundle.js') }); return Buffer.concat([Buffer.from('window.__red = true;\n'), fs.readFileSync(path.join(dir, 'bundle.js'))]).toString('base64'); };
  const RED = { clocks: await redClient('red-clocks', CLOCKS), hidden: await redClient('red-hidden', HIDDEN), names: await redClient('red-names', NAMES) };
  // the stopped conversations: a transcript each under the HOME
  const talks = ['harbor', 'orchard', 'ferry', 'quarry'].map((name, i) => { const id = `c0ffee35-0000-4000-8000-00000000b8f${i}`, cwd = path.join(CONV, name), dir = path.join(home, '.claude/projects', cwd.replace(/[/._]/g, '-')); fs.mkdirSync(cwd, { recursive: true }); fs.mkdirSync(dir, { recursive: true });
    const rows = []; let up = null; for (let k = 0; k < 40; k++) for (const [type, message] of [['user', { role: 'user', content: `${name}, question ${k}` }], ['assistant', { id: `msg_${name}_${k}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `${name}, answer ${k}. `.repeat(12) }] }]]) { const uuid = `${type === 'user' ? 'a' : 'b'}${i}0000${String(k).padStart(2, '0')}-0000-4000-8000-00000000b8f0`; rows.push(J({ type, cwd, sessionId: id, uuid, parentUuid: up, timestamp: new Date(Date.UTC(2026, 10, 28, 10, k, type === 'user' ? 0 : 5)).toISOString(), message })); up = uuid; }
    fs.writeFileSync(path.join(dir, id + '.jsonl'), rows.join('\n') + '\n'); return { name, id, cwd }; });
  const files = path.join(ROOT, 'files'); fs.mkdirSync(files); const put = (n, d) => { fs.writeFileSync(path.join(files, n), d); return path.join(files, n); };
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');   // (a picture and bytes that are no text ask the hub before they are opened; a text is an editor at once)
  const F = { text: put('notes.txt', 'one line\n'.repeat(400)), page: put('page.html', '<h1>A page</h1>'), doc: put('report.md', '# A report\n\n' + 'A line of it.\n\n'.repeat(80)), pic: put('pier.png', PNG), more: put('lighthouse.png', PNG), table: put('table.csv', 'a,b,c\n' + '1,2,3\n'.repeat(300)), bytes: put('bytes.bin', Buffer.alloc(4096)) };
  fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data')); execFileSync('cp', ['-r', path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin')]);
  fs.writeFileSync(path.join(wt, 'data/layouts.json'), J({ current: null, autoSave: null, saved: {}, customGrids: [], desktopMeta: [{ id: 'desk-a', name: 'Desk A' }, { id: 'desk-b', name: 'Desk B' }], desktops: {} }));
  hub = startHub({ root: ROOT, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' } });
  if (!ok(!!(await until(() => hub.log().includes('Ready.'), 60000)), 'the hub is up', hub.log().slice(-600))) return;
  const recordOf = async (d) => { const l = await (await fetch(`${BASE}/api/layouts`)).json().catch(() => null); return l?.desktops?.[d]?.autoSave?.windows || []; };

  // ── the browser ──
  const CDP = await freePort(), xdg = fs.mkdtempSync(path.join(ROOT, 'xdg-')); fs.chmodSync(xdg, 0o700);
  chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--window-size=1600,1000', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home, XDG_RUNTIME_DIR: xdg } });
  const target = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: chrome }); if (!ok(!!target, 'a browser page is there')) return;
  /** EVERY PICTURE, READ: `__watch(why)` starts it. In each frame callback the windows on show on this desktop as they stand: box, height, state, group, title, in front; kept where it differs from the picture before. `at`: ms since the start */
  const WATCH = `(() => {
    const read = () => { const a = window.app, wm = a && a.wm; if (!wm || !wm.windows) return null; const d = a.desktopManager && a.desktopManager.activeDesktopId, wins = {}; const px = (v) => Math.round(v * 2) / 2;
      for (const w of wm.windows.values()) { if (w._desktopId !== d || w.type === 'form') continue; const ch = w._tabChain, host = ch ? wm.windows.get(ch.tabs[0]) : w, r = host && host.element.getBoundingClientRect(), pane = ch && ch.layout === 'split' ? w.content.getBoundingClientRect() : null;
        wins[w.id] = { box: r ? [px(r.left), px(r.top), px(r.width), px(r.height)].join() : null, z: ch && host !== w ? null : Number(w.element.style.zIndex) || 0, min: !!w.isMinimized, max: !!w.isMaximized, group: ch ? ch.layout + ':' + ch.tabs.join('+') + '@' + ch.active : null, pane: pane ? [px(pane.left), px(pane.width)].join() : null, frame: !!w._frame, type: w.type, icon: !!(w.iconSpan && w.iconSpan.innerHTML), title: !!String(w.title || '').trim(), name: String(w.title || '') }; }
      const order = Object.entries(wins).filter(([, w]) => w.z !== null).sort((x, y) => x[1].z - y[1].z).map(([id]) => id); for (const w of Object.values(wins)) delete w.z;
      return { desk: d, order, wins, front: wm.activeWindowId, splash: !!document.getElementById('loading-screen') && !document.getElementById('loading-screen').classList.contains('gone') && !window.__up }; };
    window.__read = read; window.__pictures = null;
    window.__watch = (why, ms = ${LOOK}) => { const t0 = performance.now(), P = window.__pictures = { why, n: 0, seen: [], over: false }; let was = ''; const look = () => { const now = read(), text = JSON.stringify(now); P.n++; if (now && text !== was) { was = text; P.seen.push({ at: Math.round(performance.now() - t0), ...now }); } if (performance.now() - t0 < ms) requestAnimationFrame(look); else P.over = true; }; requestAnimationFrame(look); return true; };
    addEventListener('click', (e) => { if (window.__onPress && e.target.closest && e.target.closest('.desktop-preview-wrapper')) { window.__onPress = false; window.__watch('the press'); } }, true);
    // A TERMINAL'S SIZES: how wide it was as its first line was written, how large its screen is now, which size its program was told last
    let page; const told = {}, wrote = window.__wrote = {}, sent = window.__sent = []; Object.defineProperty(window, 'app', { configurable: true, get: () => page, set: (a) => { page = a; window.__oldRecipes(a); const send = a.ws.send.bind(a.ws), S = a.sessions, set = S.set.bind(S); a.ws.send = (m) => { if (m && m.type === 'resize') told[m.sessionId] = m.cols + 'x' + m.rows; if (m && m.type === 'layout-sync') { if (window.__red) return; sent.push([m.desktopId, ((m.state && m.state.windows) || []).length]); } return send(m); };   // (a red page saves nothing: its boxes are no desktop's)
      S.set = (id, s) => { const term = s && s.terminal; if (term && term.write && !wrote[id]) { const write = term.write.bind(term), w = wrote[id] = { at: null }; term.write = (...x) => { if (w.at === null) w.at = term.cols + 'x' + term.rows; return write(...x); }; } return set(id, s); }; } });
    window.__sizes = (id) => { const s = window.app.sessions.get(id), term = s && s.terminal; return { first: wrote[id] ? wrote[id].at : null, screen: term ? term.cols + 'x' + term.rows : null, told: (s && told[s.sessionId]) || null }; };
    // A RECIPE SAVED BEFORE (③c): the name in it is the conversation's first message
    window.__oldRecipes = (a) => { const was = a.replayOpenSpec.bind(a); a.replayOpenSpec = (spec, id) => was(spec && /^(attach|view)Session$/.test(spec.action) ? { ...spec, name: 'the first message' } : spec, id); };
    try { localStorage.setItem('vibespace.lang', 'en'); } catch { }
  })()`;
  const client = async (url, { phone = false } = {}) => {
    const sock = new WebSocket(url, { maxPayload: 256 * 1024 * 1024 }); sockets.add(sock); await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
    let seq = 0, held = null; const pend = new Map(), X = { red: null }, send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
    sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method !== 'Fetch.requestPaused') return;
      const { requestId, request } = m.params, p = new URL(request.url).pathname; if (p === '/bundle.js' && X.red) { send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: RED[X.red] }).catch(() => { }); return; }
      const go = () => send('Fetch.continueRequest', { requestId }).catch(() => { }); if (held && /^\/api\/(file\/info|sessions|active)$/.test(p)) held.push(go); else go(); });
    const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 500)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable'); await send('Fetch.enable', { patterns: ['*/bundle.js*', '*/api/file/info*', '*/api/sessions*', '*/api/active*'].map((urlPattern) => ({ urlPattern, requestStage: 'Request' })) });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH });
    await send('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false }); if (phone) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    const up = () => until(async () => { try { return await ev('!!(window.app && app.desktopManager && app.desktopManager.activeDesktopId)'); } catch { return false; } }, 40000, 100);
    Object.assign(X, { send, ev, press: realClicker({ evalJs: ev, cdp: send }), hold: () => { held = []; }, let: () => { const h = held || []; held = null; for (const go of h) go(); return h.length; },
      /** a new document, and its start read from the moment the page is the person's (app.ready: the splash goes then) */
      start: async () => { await ev('(window.__old = true)').catch(() => { }); await send('Page.navigate', { url: `${BASE}/?n=${++seq}` }); await until(async () => { try { return await ev('!window.__old'); } catch { return false; } }, 20000, 50); if (!(await up())) return false; return ev(`app.ready.then(() => { window.__up = true; return window.__watch('the start'); })`); },
      pictures: async () => { await until(async () => ev('!!(window.__pictures && window.__pictures.over)'), LOOK + 20000, 100); return ev('window.__pictures'); },
      mouse: async (type, x, y, buttons = type === 'mouseReleased' ? 0 : 1) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons, clickCount: 1 }),   // (the way to the title bar is a move with no button down)
      shot: async (name) => { if (SHOTS) { await send('Page.bringToFront'); const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); } } });
    return X; };
  const PC = await client(target.webSocketDebuggerUrl);
  /** the person presses the desktop's preview; a press that hits nothing is said here, by name, and not by what is missing later */
  const NO = `(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => /Resume interrupted sessions/.test(x.textContent)); return d ? [...d.querySelectorAll('button')].find((x) => !/Resume all/.test(x.textContent) && x.textContent.trim().length > 1) || null : null; })()`;
  /** …and a page that starts with stopped conversations asks whether they shall go on: the person says no first, for the question lies over every press */
  const goes = async (X) => { if (await until(() => X.ev(`!!${NO}`), 2500)) { await X.press(NO); await until(async () => !(await X.ev(`!!${NO}`)), 4000); }
    if (!(await X.press('.desktop-preview[data-desktop-id="desk-b"]'))) throw new Error('the preview of the desktop was not pressed: ' + J(X.press.lastMiss)); };

  // ── ⓪ the desktop is laid out by the page itself, and saved ──
  console.log('⓪ A DESKTOP OF TWENTY WINDOWS'); await PC.start(); await goes(PC); await until(() => PC.ev(`app.desktopManager.activeDesktopId === 'desk-b' && !app.desktopManager._restoring && !app.layoutManager._restoring`), 20000);
  const made = await PC.ev(`(async () => { const app = window.app, wm = app.wm, F = ${J(F)}, T = ${J(talks)}, live = ${J(CONV)}, by = {}; const wait = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = f(); if (v) return v; await new Promise((r) => setTimeout(r, 50)); } return null; };
    const opens = async (name, run, more = () => true) => { const had = new Set(wm.windows.keys()); run(); const w = await wait(() => [...wm.windows.values()].find((x) => !had.has(x.id) && x.type !== 'form' && x._openSpec && more(x))); by[name] = w ? w.id : null; };
    for (const n of ['run-1', 'run-2']) await opens(n, () => app.createSession({ cwd: T[n === 'run-1' ? 0 : 1].cwd, name: n, mode: 'chat', backend: 'claude' })); for (const n of ['shell-1', 'shell-2', 'shell-3']) await opens(n, () => app.openShellTerminal(live));
    for (const x of T) await opens(x.name, () => app.viewSession(x.id, x.cwd, x.name, { backend: 'claude', backendSessionId: x.id }));
    await opens('folder', () => app.openFileExplorer(${J(files)})); for (const k of ['text', 'page', 'doc', 'pic', 'table']) await opens(k, () => app.openFile(F[k], F[k].split('/').pop())); await opens('bytes', () => app.openFile(F.bytes, 'bytes.bin', { hex: true }));
    await opens('web', () => app.openBrowser(${J(BASE + '/login')})); await opens('settings', () => app._settingsUI.open()); await opens('usage', () => app.openUsage()); await opens('work', () => app.openJobs({ forceWindow: true })); await opens('search', () => app.openSearch()); await opens('foryou', () => app.openInbox()); await opens('more', () => app.openFile(F.more, 'lighthouse.png'));
    const ids = Object.values(by), W = (n) => wm.windows.get(by[n]); ids.forEach((id, i) => { const w = wm.windows.get(id); if (!w) return; if (w.isMaximized) wm.toggleMaximize(id); w.gridBounds = { left: 0.02 + (i % 6) * 0.12, top: 0.02 + Math.floor(i / 6) * 0.14, width: 0.3 + (i % 3) * 0.04, height: 0.4 }; wm._applyGridBounds(w); });
    W('shell-2').gridBounds = { left: 0.02, top: 0.3, width: 0.8, height: 0.4 }; wm._applyGridBounds(W('shell-2')); wm.createTabChain(W('shell-2'), W('shell-3')); wm.switchTab(W('shell-2')._tabChain, 0);   // a terminal behind a terminal, wider than eighty columns
    wm.createTabChain(W('harbor'), W('folder')); wm.addToTabChain(W('harbor')._tabChain, W('text')); wm.bindSplit(W('run-1'), W('shell-1'), { side: 'right' }); wm.snapToHalf(by.doc, 'right'); wm.toggleMaximize(by.usage); wm.minimize(by.work); wm.minimize(by.table);
    const o = W('orchard'); o._conversation = { backend: 'claude', backendSessionId: T[1].id, cwd: T[1].cwd }; o._openSpec = null;   // …saved by its conversation alone
    app.sidebar.setCustomName('claude:' + T[2].id, 'The ferry'); by.names = await wait(() => { app.syncSessionIdentity(app.sidebar._allSessions || []); return /^The ferry/.test(W('ferry').title) && /^run-1/.test(W('run-1').title); }, 15000); delete by.names;
    for (const n of ['web', 'ferry', 'settings', 'harbor', 'pic', 'usage', 'run-1', 'search', 'quarry', 'bytes']) wm.focusWindow(by[n]); await new Promise((r) => setTimeout(r, 700));
    const boxOf = (w) => Object.values(w.gridBounds).join(), kept = boxOf(W('doc')); wm._captureGridBounds(W('doc')); window.__snap = [kept, boxOf(W('doc'))];   // (a snap keeps its box 220 ms after it asked for an animation of 200; on a busy page that one has hardly begun, and the box kept is one of its first pictures: an older fault, a row of its own)
    const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm.scheduleAutoSave(); return by; })()`);
  const ids = Object.values(made), facts = (r) => J(r.map((w) => [w.winId, ...['left', 'top', 'width', 'height'].map((k) => w.gridBounds?.[k]), !!w.isMinimized, !!w.isMaximized, !!w.isSnapped, w.zIndex]).sort());
  /** the hub's record is the desktop as it stands on the page: every window, its box, its state, its height (a save from the middle of the laying out is not «as it was left») */
  const whole = async () => { const r = await recordOf('desk-b'); return ids.every((id) => r.some((w) => w.winId === id)) && r.some((w) => w.winId === made.harbor && w.tabChain) && facts(r) === facts(await PC.ev(`app.layoutManager.captureWindows('desk-b')`)); };
  const saved = await until(whole, 20000, 200), left = await PC.ev('window.__read()');
  const there = await recordOf('desk-b'), here = await PC.ev(`app.layoutManager.captureWindows('desk-b')`);
  if (!ok(saved && ids.length >= 20 && !ids.includes(null) && Object.keys(left.wins).length === ids.length, `the page laid out ${ids.length} windows, and the hub has them`, { made, desk: left.desk, wins: Object.keys(left.wins).length, hub: (await recordOf('desk-b')).length, sent: await PC.ev('window.__sent'), differ: (() => { const a = JSON.parse(facts(there)), b = JSON.parse(facts(here)); return a.filter((x) => !b.some((y) => J(x) === J(y))).slice(0, 4); })() })) return; await PC.shot('0-left');
  { const [kept, now] = await PC.ev('window.__snap'); if (kept !== now) console.log(`  · the snap had kept ${kept} for a window that stands at ${now}`); }
  const rows = await recordOf('desk-b'), row = (n) => rows.find((w) => w.winId === made[n]); ok(row('orchard').openSpec === undefined && row('orchard').backendSessionId === talks[1].id && row('usage').isMaximized === true && row('work').isMinimized === true && row('doc').isSnapped === true && row('run-1').tabChain?.layout === 'split', 'one of them is saved by its conversation alone; maximized, minimized, snapped and side by side are in the record', { orchard: [row('orchard').openSpec, row('orchard').backendSessionId], usage: row('usage').isMaximized, work: row('work').isMinimized, doc: row('doc').isSnapped, run: row('run-1').tabChain });

  /** how a picture differs from the desktop as it was left (or from another picture): → one line a window */
  const differs = (a, b) => { const out = []; for (const id of new Set([...Object.keys(a.wins), ...Object.keys(b.wins)])) { const x = a.wins[id], y = b.wins[id], n = Object.keys(made).find((k) => made[k] === id) || id; if (!x || !y) { out.push(`${n}: ${x ? 'missing' : 'new'}`); continue; } for (const k of ['box', 'min', 'max', 'group', 'pane', 'icon', 'title']) if (J(x[k]) !== J(y[k])) out.push(`${n} ${k}: ${x[k]} → ${y[k]}`); } if (J(a.order) !== J(b.order)) out.push('the order'); return out; };
  /** what the pictures of one run say: when the desktop stood whole, and what changed behind its first picture */
  const says = (P, want = left) => { const on = P.seen.filter((s) => s.desk === 'desk-b' && !s.splash), first = on[0]; if (!first) return { n: P.n, first: null }; const whole = on.find((s) => differs(want, s).length === 0); return { n: P.n, firstAt: first.at, wholeAt: whole ? whole.at : null, first: differs(want, first), later: on.slice(1).flatMap((s) => differs(first, s).map((d) => `${s.at} ms · ${d}`)), fronts: [...new Set(on.map((s) => s.front))].map((id) => Object.keys(made).find((k) => made[k] === id) || id), frames: Object.values(first.wins).filter((w) => w.frame).length, framed: Object.entries(first.wins).filter(([, w]) => w.frame).map(([id]) => Object.keys(made).find((k) => made[k] === id) || id), unfilled: Object.values(on.at(-1).wins).filter((w) => w.frame).length }; };
  const visit = async (X) => { await X.start(); await X.pictures(); await X.ev('(window.__onPress = true)'); await goes(X); const P = await X.pictures(); return { s: says(P), P }; };
  /** the two terminals of one tab group, five seconds behind the visit or the start: how large the screen of each is, and what its program was told (the first line may come before either has measured, on show or not) */
  const widths = async () => { const w = await PC.ev(`(() => { const b = app.wm.windows.get(${J(made['shell-3'])}); return { shown: window.__sizes(${J(made['shell-2'])}), behind: window.__sizes(${J(made['shell-3'])}), hidden: !!b && b.content.classList.contains('tab-hidden') && b.content.offsetWidth === 0 }; })()`); return { ...w, right: w.hidden === true && parseInt(w.shown.screen) > 90 && w.shown.told === w.shown.screen && w.behind.screen === w.shown.screen && w.behind.told === w.shown.told }; };
  /** the names over the two windows in every picture that shows the desktop: the one the person gave, the one given at the start */
  const namesIn = (P) => ['ferry', 'run-1'].map((n) => [...new Set(P.seen.filter((x) => x.desk === 'desk-b' && !x.splash && x.wins[made[n]]).map((x) => x.wins[made[n]].name))]), kept = ['ferry', 'run-1'].map((n) => [left.wins[made[n]].name]);
  const holds = (s) => s.first !== null && s.first.length === 0 && s.later.length === 0 && s.fronts.length === 1 && s.unfilled === 0, brief = (s) => ({ ...s, first: s.first?.slice(0, 12), firstN: s.first?.length, later: s.later?.slice(0, 16), laterN: s.later?.length });

  console.log('① THE FIRST VISIT'); const v1 = await visit(PC), one = v1.s, oneNames = namesIn(v1.P), oneWide = await widths(); await PC.shot('1-visit');
  ok(holds(one), `the first picture that shows the desktop has all ${ids.length} windows where they were left, and for five seconds no box changes, none comes or goes, and the front stays`, brief(one));
  ok(one.frames > 0, 'some of them stood there before their content was to be had', { frames: one.frames }); ok(one.fronts[0] === 'bytes', 'the one in front is the one that was in front', one.fronts);
  console.log(`  · from the press to every window in its place: ${one.wholeAt} ms (the first picture of the desktop: ${one.firstAt} ms); ${one.n} pictures read; ${one.frames} frames stood in the first one: ${one.framed.join(', ')}`);

  console.log('② RED: THE CLOCKS OF THE RELEASE'); PC.red = 'clocks'; const two = (await visit(PC)).s; PC.red = null;
  ok(two.first !== null && two.first.length > 0 && two.later.length > 0, 'the same desktop, the place laid half a second behind the making, no frames, the groups a second behind: windows out of place in the first picture, and boxes that change behind it', brief(two));
  console.log(`  · the release's clocks: ${two.first?.length} differences in the first picture, ${two.later?.length} changes behind it, whole at ${two.wholeAt} ms`);

  console.log('③ THE PAGE\'S START ON THAT DESKTOP'); await PC.start(); await PC.pictures(); await PC.ev(`(app.desktopManager.reorderDesktop('desk-b', 'desk-a'), true)`);
  const asked = await until(async () => { const l = await (await fetch(`${BASE}/api/layouts`)).json().catch(() => null); return l?.desktopMeta?.[0]?.id === 'desk-b'; }, 10000); await PC.start(); const p3 = await PC.pictures(), three = says(p3), threeNames = namesIn(p3), threeWide = await widths(); await PC.shot('3-start');
  ok(asked && holds(three), 'as the splash goes every window stands where it was left; for five seconds behind it nothing moves, and the front stays', brief(three));
  PC.red = 'clocks'; await PC.start(); const threeRed = says(await PC.pictures()); PC.red = null; ok(threeRed.first !== null && (threeRed.first.length > 0 || threeRed.later.length > 0), 'RED: with the release\'s clocks windows change behind the splash', brief(threeRed));

  console.log('③b A TERMINAL BEHIND ANOTHER TAB'); PC.red = 'hidden'; await PC.start(); await PC.pictures(); const wideRed = await widths(); PC.red = null;
  ok(oneWide.right && threeWide.right, 'on the visit and at the page\'s start its screen has the size of the pane on show and its program has been told it, before anybody presses its tab', { visit: oneWide, start: threeWide });
  ok(wideRed.hidden === true && parseInt(wideRed.shown.told) > 90 && wideRed.behind.told === null, 'RED: it measures the box it has not, and its program hears nothing', wideRed);

  console.log('③c THE NAMES'); ok(/^The ferry/.test(kept[0][0]) && /^run-1/.test(kept[1][0]) && J(oneNames) === J(kept) && J(threeNames) === J(kept), 'on the visit and at the page\'s start each stands under its own name in every picture, though the recipe has the first message', { kept, visit: oneNames, start: threeNames });

  console.log('④ A PERSON TAKES A FRAME IN HAND WHILE IT LOADS'); await PC.ev(`(app.desktopManager.reorderDesktop('desk-a', 'desk-b'), true)`); await until(async () => { const l = await (await fetch(`${BASE}/api/layouts`)).json().catch(() => null); return l?.desktopMeta?.[0]?.id === 'desk-a'; }, 10000); await PC.start(); await PC.pictures();
  PC.red = 'names'; const namesRed = namesIn((await visit(PC)).P); PC.red = null; ok(namesRed.some((n) => n.some((x) => /the first message/.test(x))), 'RED of ③c: the recipe is believed, and a window stands under the first message', namesRed); await PC.start(); await PC.pictures();
  PC.hold(); await PC.ev('(window.__onPress = true)'); await goes(PC); await until(() => PC.ev(`app.desktopManager.activeDesktopId === 'desk-b' && !!app.wm.windows.get(${J(made.pic)})`), 10000);
  const at = (id, part = '.window-title') => PC.ev(`(() => { const r = app.wm.windows.get(${J(id)}).element.querySelector(${J(part)}).getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 }; })()`), stands = (id) => PC.ev(`(() => { const w = app.wm.windows.get(${J(id)}); return !w ? 'absent' : w._frame ? 'frame' : 'window of ' + w.type; })()`), stood = [await stands(made.pic), await stands(made.bytes), await stands(made.more)], frames = (await PC.ev(`[...app.wm.windows.values()].filter((w) => w._frame).map((w) => w.id)`)).map((id) => Object.keys(made).find((k) => made[k] === id) || id), boxNow = async () => (await PC.ev(`(window.__read().wins[${J(made.pic)}] || {}).box`)) || '';
  /** the person takes a window by its title bar and lets it go so far from there, in twelve steps */
  const pulls = async (id, dx, dy) => { const g = await at(id); await PC.mouse('mouseMoved', g.x, g.y, 0); await PC.mouse('mousePressed', g.x, g.y); await sleep(60); for (let k = 1; k <= 12; k++) { await PC.mouse('mouseMoved', g.x + (k * dx) / 12, g.y + (k * dy) / 12); await sleep(30); } await sleep(120); await PC.mouse('mouseReleased', g.x + dx, g.y + dy); await sleep(400); };
  await PC.ev(`(app.wm.focusWindow(${J(made.pic)}), true)`); const was = await boxNow(); await pulls(made.pic, 144, 108);
  const moved = await boxNow(), by = [0, 1].map((k) => Number(moved.split(',')[k]) - Number(was.split(',')[k])), hand = by[0] > 120 && by[0] < 160 && by[1] > 85 && by[1] < 125;
  await PC.ev(`(app.wm.focusWindow(${J(made.bytes)}), true)`); await PC.press(`(app.wm.windows.get(${J(made.bytes)}).element.querySelector('.win-close'))`); const closed = await PC.ev(`!app.wm.windows.has(${J(made.bytes)})`); await PC.ev(`(app.wm.focusWindow(${J(made.more)}), true)`); await PC.press(`(app.wm.windows.get(${J(made.more)}).element.querySelector('.window-title'))`); const front = await PC.ev('app.wm.activeWindowId');
  await PC.ev(`window.__watch('the answers')`); const let_ = PC.let(), four = await PC.pictures(), end = await PC.ev('window.__read()'), all = four.seen.filter((s) => s.desk === 'desk-b'); await sleep(1500); const rec = await recordOf('desk-b');
  ok(stood.every((x) => x === 'frame') && let_ > 0 && was === left.wins[made.pic].box && hand && closed && front === made.more, 'the scene: three frames whose content is held back; the person moved one by its title bar, closed one and pressed one', { stood, frames, held: let_, left: left.wins[made.pic].box, was, moved, by, closed, front: Object.keys(made).find((k) => made[k] === front) || front });
  ok(all.every((s) => s.wins[made.pic]?.box === moved) && end.wins[made.pic]?.frame === false, 'the content comes into the frame where the person put it', { moved, boxes: [...new Set(all.map((s) => s.wins[made.pic]?.box))] });
  ok(all.every((s) => !s.wins[made.bytes]) && !rec.some((w) => w.winId === made.bytes), 'the closed one comes back in no picture, and the record has it no more', { back: all.filter((s) => s.wins[made.bytes]).map((s) => s.at) });
  ok(all.every((s) => s.front === made.more) && end.wins[made.more]?.frame === false, 'what comes takes no front from the one the person pressed', [...new Set(all.map((s) => s.front))]);
  ok(Object.values(end.wins).every((w) => !w.frame), 'every frame has its content', Object.entries(end.wins).filter(([, w]) => w.frame).map(([id]) => id));

  console.log('⑤ A PHONE'); const { targetId } = await PC.send('Target.createTarget', { url: 'about:blank', newWindow: true }); let t2 = null; await until(async () => { t2 = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((x) => x.id === targetId); return !!t2; }, 8000); const PH = await client(t2.webSocketDebuggerUrl, { phone: true });
  await PC.ev(`(app.desktopManager.reorderDesktop('desk-b', 'desk-a'), true)`); await until(async () => { const l = await (await fetch(`${BASE}/api/layouts`)).json().catch(() => null); return l?.desktopMeta?.[0]?.id === 'desk-b'; }, 10000); await PH.start(); await PH.pictures(); await PH.ev(`(app.wm.focusWindow(${J(made.quarry)}), true)`); await until(() => PH.ev(`JSON.parse(sessionStorage.getItem('vibespace.phoneShown') || '{}')['desk-b'] === ${J(made.quarry)}`), 8000);
  await PH.start(); const P5 = await PH.pictures(), on = P5.seen.filter((s) => !s.splash); await PH.shot('5-phone'); ok((await PH.ev('app.isMobile')) === true && on.length > 0 && on.every((s) => s.front === made.quarry) && new Set(on.map((s) => s.wins[made.quarry]?.box)).size === 1, 'the phone starts with the window this tab showed, in the first picture, and it stays where it is', { fronts: [...new Set(on.map((s) => s.front))], boxes: [...new Set(on.map((s) => s.wins[made.quarry]?.box))] });

  console.log('⑥ THE WAY BACK, ON A SMALLER SCREEN'); await PC.send('Target.activateTarget', { targetId: target.id }).catch(() => { }); await PC.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await PC.start(); await PC.pictures(); if (await until(() => PC.ev(`!!${NO}`), 2500)) { await PC.press(NO); await until(async () => !(await PC.ev(`!!${NO}`)), 4000); }   // (the question about what stopped lies over every press)
  const shares = (n) => PC.ev(`(() => { const w = app.wm.windows.get(${J(made[n])}), e = w.element, s = app.wm.workspace, W = s.offsetWidth, H = s.offsetHeight; return { ws: [W, H], max: w.isMaximized, snap: !!w._isSnapped, box: [e.offsetLeft / W, e.offsetTop / H, e.offsetWidth / W, e.offsetHeight / H] }; })()`), near = (x, b, from = 0) => !!b && ['left', 'top', 'width', 'height'].every((k, i) => i < from || Math.abs(x.box[i] - b[k]) < 0.01);
  const big = await shares('usage'), half = await shares('doc'), was6 = [row('usage').preMaxBounds, row('doc').preSnapBounds]; await PC.ev(`(app.wm.focusWindow(${J(made.usage)}), true)`); await PC.press(`(app.wm.windows.get(${J(made.usage)}).element.querySelector('.win-maximize'))`); await sleep(500); const back = await shares('usage'); await PC.shot('6-back');
  await PC.ev(`(app.wm.focusWindow(${J(made.doc)}), true)`); await pulls(made.doc, -168, 144); const out = await shares('doc');
  ok(big.max && big.box[2] > 0.99 && !back.max && near(back, was6[0]), 'the maximized one, its □ pressed behind a start on a smaller screen, stands in the frame it had before it was maximized', { was: was6[0], big, back });
  ok(half.snap && Math.abs(half.box[2] - 0.5) < 0.01 && !out.snap && near(out, was6[1], 2), 'the one a command had snapped to a half, pulled out by its title bar, has the size it had before', { was: was6[1], half, out });
})().catch((e) => ok(false, 'the suite threw', String((e && e.stack) || e).slice(0, 900)));
console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed)`); process.exit(counts.fail ? 1 : 0);
