#!/usr/bin/env node
// test-window-press-chrome — WHAT A PRESS ON A WINDOW COSTS, MEASURED IN A BROWSER (lane bl-storage, «the page follows the hand»). A hub of this tree,
// headless Chrome, two windows side by side, each with thousands of elements in it. The browser's own trace says how many elements each style
// pass of a press went through (UpdateLayoutTree elementCount):
//   ① a press on the other window restyles the frames, their bars and the strip: at most 50 elements a pass, whatever stands in the windows. (Read by the pass: the frame's border fades in,
//     one small pass a picture, and how many pictures a machine draws in that time says nothing of the press)
//   ② RED: the same press with the phone heads' two rules as they were («> :not(.window-title)») goes through everything in both windows
//   ③ A PHONE ON ITS SIDE, and the column beside a phone's page: the head shows the title and nothing else, with every badge a window can carry
// The rules' own words are read in scripts/test-window-press.mjs (fast). Run: node scripts/test-window-press-chrome.mjs
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, scratchDir, stillPresser } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c, B-cdb2)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';   // 主开发 r1291: the suite's client is built as the product builds its own
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
const SCRUB_TMP = scratchDir('stmp-window-press'); fs.chmodSync(SCRUB_TMP, 0o700);   // B-1279: the start's own temp folder
const VNC_ENV = await vncEnv(), require = createRequire(import.meta.url), { WebSocket } = require('ws');
const { ok, counts } = checker(), J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = mintRoot('press-ui'); let hub = null, chrome = null, sock = null;
process.on('exit', () => { try { sock?.close(); } catch { } try { chrome?.kill('SIGKILL'); } catch { } try { hub?.stop(); } catch { } });
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('  ⊘ SKIP no chrome/chromium on this box — every leg needs one'); process.exit(0); }
/** the two rules as they were, laid behind the sheet (②) */
const AS_IT_WAS = '@media (orientation: landscape) { html[data-vc="regular"] .window.window-active > .window-titlebar > :not(.window-title) { display: none !important; } } html[data-vc="compact"][data-sidecol] .window.window-active > .window-titlebar > :not(.window-title):not(.tab-bar-tabs) { display: none !important; }';

await (async () => {
  const home = path.join(ROOT, 'home'), wt = path.join(ROOT, 'wt'); fs.mkdirSync(path.join(home, '.config'), { recursive: true }); const PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version)};\n`);
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
  const files = path.join(ROOT, 'files'); fs.mkdirSync(files); fs.writeFileSync(path.join(files, 'one.txt'), 'one\n');
  fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data')); execFileSync('cp', ['-r', path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin')]);
  hub = startHub({ root: ROOT, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' } });
  if (!ok(!!(await until(() => hub.log().includes('Ready.'), 60000)), 'the hub is up', hub.log().slice(-600))) return;

  const CDP = await freePort(), xdg = fs.mkdtempSync(path.join(ROOT, 'xdg-')); fs.chmodSync(xdg, 0o700);
  chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1600,1000', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home, XDG_RUNTIME_DIR: xdg } });
  const target = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: chrome }); if (!ok(!!target, 'a browser page is there')) return;
  sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 }); await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
  let seq = 0, traced = [], traceOver = null; const pend = new Map(), send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Tracing.dataCollected') traced.push(...m.params.value); else if (m.method === 'Tracing.tracingComplete') traceOver?.(); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 500)); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable'); await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const start = async (screen) => { await send('Emulation.setDeviceMetricsOverride', screen); await send('Emulation.setTouchEmulationEnabled', screen.mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false }); await send('Page.navigate', { url: `${BASE}/?n=${++seq}` }); return until(async () => { try { return await ev('!!(window.app && app.wm && app.desktopManager && app.desktopManager.activeDesktopId && document.documentElement.dataset.vc) && app.ready.then(() => true)'); } catch { return false; } }, 40000); };
  /** two windows side by side, each with 3000 elements in it (`page`: which of them is in front at the end) */
  const TWO = `(async () => { const wm = app.wm, made = []; for (const [name, left] of [['A window of its own', 0.02], ['Another window', 0.51]]) { const w = wm.createWindow({ title: name, type: 'viewer' }); w.content.innerHTML = '<div class="press-many" style="height:100%;overflow:auto">' + Array.from({ length: 1000 }, (_, i) => '<p>line <b>' + i + '</b> <i>of it</i></p>').join('') + '</div>'; w.gridBounds = { left, top: 0.04, width: 0.46, height: 0.8 }; wm._applyGridBounds(w); made.push(w.id); }
    window.__two = made; await new Promise((r) => setTimeout(r, 900)); return made; })()`;
  const turn = () => ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), 250))))');
  /** a person's press in the middle of window `id`, traced: how many elements each style pass of it went through */
  const still = stillPresser({ evalJs: ev, cdp: send }), press = async (id) => { await turn(); traced = []; const over = new Promise((r) => { traceOver = r; }); await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] } });
    const hit = await still(`JS:app.wm.windows.get(${J(id)}).content.querySelector('.press-many')`); await turn(); await send('Tracing.end'); await over; const passes = traced.filter((e) => /^(UpdateLayoutTree|RecalculateStyles)$/.test(e.name) && e.args?.elementCount != null).map((e) => e.args.elementCount); return { hit, front: await ev('app.wm.activeWindowId'), n: passes.reduce((a, b) => a + b, 0), passes }; };

  console.log('① A PRESS ON THE OTHER WINDOW'); if (!ok(await start({ width: 1600, height: 1000, deviceScaleFactor: 1, mobile: false }), 'the page is up on a computer\'s screen')) return;
  const [a, b] = await ev(TWO), many = await ev('document.querySelectorAll(".press-many *").length'), vc = await ev('document.documentElement.dataset.vc || ""'); await press(b); const runs = [await press(a), await press(b), await press(a)];
  ok(many === 6000 && runs.every((r) => r.hit) && J(runs.map((r) => r.front)) === J([a, b, a]) && runs.every((r) => r.passes.length > 0), `the scene: ${many} elements in two windows, each press brings the other one to the front, and the trace has its style passes`, { many, vc, runs });
  ok(runs.every((r) => Math.max(...r.passes) <= 50), `no style pass of a press goes through more than 50 elements (the largest: ${runs.map((r) => Math.max(...r.passes)).join(', ')}; the border's fade with them: ${runs.map((r) => r.n).join(', ')})`, runs);
  console.log('② RED: THE PHONE HEADS\' TWO RULES AS THEY WERE'); await ev(`(() => { const s = document.createElement('style'); s.id = 'as-it-was'; s.textContent = ${J(AS_IT_WAS)}; document.head.append(s); return true; })()`); await turn(); await press(b); const red = [await press(a), await press(b)];
  ok(red.every((r) => Math.max(...r.passes) >= many / 2), `one pass of the same press goes through what stands in the windows (${red.map((r) => Math.max(...r.passes)).join(', ')})`, red);

  console.log('③ THE HEAD OF A PHONE ON ITS SIDE, AND BESIDE THE COLUMN');
  /** what is drawn of a title bar with every badge on it: the classes of its children on show. Set and read in one turn: the page's own look at what waits for the person takes a made-up count off in the next picture */
  const head = (vcWanted, column) => ev(`(async () => { const wm = app.wm, w = wm.windows.get(window.__two[1]), id = w.id; wm.focusWindow(id); await new Promise((r) => setTimeout(r, 400)); wm.setOwnerBadge(id, { dots: [{ color: 'red', name: 'x' }] }); wm.setInboxBadge(id, { count: 2, urgency: 'normal' }); wm.setAuthBadge(id, { source: 'api-key', label: 'k' }); wm.setSays(id, { is: 'working', kind: 'agent' });
    const x = document.createElement('button'); x.className = 'phone-pane-close'; w.titleBar.append(x); const s = document.createElement('button'); s.className = 'tab-split-btn'; w.titleBar.append(s); document.documentElement.dataset.vc = ${J(vcWanted)}; if (${J(column)}) document.documentElement.dataset.sidecol = ${J(column)}; else delete document.documentElement.dataset.sidecol;
    const kids = [...w.titleBar.children].map((el) => [el.classList[0], getComputedStyle(el).display !== 'none']); const bar = getComputedStyle(w.titleBar).display; x.remove(); s.remove(); return { all: kids.map(([c]) => c).sort(), shown: kids.filter(([, on]) => on).map(([c]) => c), bar }; })()`);
  ok(await start({ width: 844, height: 390, deviceScaleFactor: 2, mobile: true }), 'a phone on its side'); await ev(TWO); const side = await head('regular', null), column = await head('compact', 'left');
  ok(side.all.length === 9 && J(side.shown) === J(['window-title']), `on its side the head shows the title alone, of ${side.all.length} parts`, side);
  ok(column.all.length === 9 && column.bar !== 'none' && J(column.shown) === J(['window-title']), 'and so does the head beside the column', column);
})().catch((e) => ok(false, 'the suite threw', String((e && e.stack) || e).slice(0, 900)));
console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed)`); process.exit(counts.fail ? 1 : 0);
