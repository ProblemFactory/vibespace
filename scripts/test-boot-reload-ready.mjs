#!/usr/bin/env node
// THE RELOAD WAITS FOR READY, THE SPLASH RECOVERS BY ITSELF (heavy, chrome —
// lane update-reload-ready, B-0ece). A worktree server that boots slowly on
// purpose (VIBESPACE_TEST_BOOT_HOLD_MS — TEST ONLY: a boot step that finishes
// after that many ms, so GET /api/boot says `booting` while it listens):
//   ① a page opened mid-boot says "VibeSpace is starting… (N sessions
//     reconnected)", asks for its layout only once the server is ready, and
//     loads by itself — no reload, no button;
//   ② ⚙ → Update VibeSpace…'s progress (app._runSelfUpdate; /api/self-update
//     + its status answered by CDP Fetch — never a real update) across a REAL
//     restart onto a slow-booting server: the dialog says the server is
//     starting and the page reloads only after the server is ready;
//   ②b an update that landed and stopped nothing (scripts/update.sh's own line, its exit 0): the dialog says that the server still
//     runs the version before — it used to say «Already up to date» (B-55ac); a server still stopping when the update ends: the dialog
//     waits, the page never reloads onto the old one; a run that brought nothing new: the running version against the one on the disk;
//   ③ GET /api/layouts never answers (CDP Fetch holds it): the splash climbs
//     the retry ladder (a short one via window.__vsBootLadderTest), then shows
//     the reason in words + Reload; one boot-stuck telemetry event lands on
//     the server naming /api/layouts; Reload recovers;
//   ④ patched-copy control: the same judges over a bundle rebuilt with the
//     pre-fix rules (no boot gate, reload on the first answer) go red.
// Run: node scripts/test-boot-reload-ready.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 S1 (主开发 r9296 / r9519, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 S1 follow (主开发 r9608): the starts' own temp folder
// B-1279 S1 follow (主开发 r9608, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private
// /tmp/vt-XXXXXX lies under no root a start names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-boot-reload-ready'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('boot-ready-wt'), PROFILE = scratch('boot-ready-chrome'), FIXTURE = scratch('boot-ready-canonical'), SHOTS = scratch('boot-ready-shots');
fs.mkdirSync(FIXTURE, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true }); // an empty canonical: /api/version never reaches the network
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 800) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
let srv = null;
const srvLog = fs.openSync(path.join(SHOTS, 'server.log'), 'a');
const startServer = (holdMs) => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANGELOG_FIXTURE_DIR: FIXTURE, VIBESPACE_TEST_BOOT_HOLD_MS: String(holdMs) }, stdio: ['ignore', srvLog, srvLog] }); };
const stopServer = async () => { const p = srv; srv = null; if (!p) return; p.kill('SIGKILL'); await new Promise((r) => { if (p.exitCode !== null || p.signalCode) r(); else p.once('exit', r); }); };
const boot = async () => { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/boot`); return r.ok ? await r.json() : null; } catch { return null; } };
const untilBoot = async (pred, ms = 30000) => { const t0 = Date.now(); for (;;) { const b = await boot(); if (b && pred(b)) return b; if (Date.now() - t0 > ms) return b; await sleep(100); } };
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1280,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.kill('SIGKILL'); } catch { }
  try { endRootedProcesses(wt); } catch { } // whatever the scratch server started ends with it
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  for (const d of [PROFILE, FIXTURE]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });

// ── raw CDP (events too: frameNavigated stamps, Fetch.requestPaused) ──
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 80, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
if (!target) { console.error('  ✗ boot: no chrome page'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(); const navs = []; let onPaused = null;
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Page.frameNavigated' && !m.params.frame.parentId) navs.push(Date.now());
  if (m.method === 'Fetch.requestPaused' && onPaused) onPaused(m.params);
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const shot = async (name) => { try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch { } };
const fulfillJson = (requestId, obj) => cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(obj)).toString('base64') }).catch(() => { });
await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsReadyAt = 0; addEventListener("DOMContentLoaded", () => { const w = () => window.app ? app.ready.then(() => { window.__vsReadyAt = Date.now(); }) : setTimeout(w, 50); w(); });' });
const URL = `http://127.0.0.1:${PORT}/`;
const SPLASH = `(() => { const s = document.getElementById('loading-screen'); return s ? { line: s.querySelector('.boot-line')?.textContent || '', btn: s.querySelector('.boot-reload')?.textContent || '' } : null; })()`;
// the restore's GET /api/layouts = the LAST one asked before app.ready (the custom-grid buttons ask too, off the splash path)
const layoutsAt = `(() => { const ts = performance.getEntriesByType('resource').filter((x) => /\\/api\\/layouts(\\?|$)/.test(x.name)).map((x) => performance.timeOrigin + x.startTime).filter((t) => !window.__vsReadyAt || t <= window.__vsReadyAt); return ts.length ? Math.max(...ts) : 0; })()`;

// ── ① a page opened mid-boot ──
async function legMidBoot(tag) {
  const out = {};
  startServer(6000);
  const b0 = await untilBoot((b) => b.phase === 'booting', 30000);
  out.servedBooting = b0?.phase === 'booting';
  const n0 = navs.length;
  await cdp('Page.navigate', { url: URL });
  out.line = await until(`(${SPLASH})?.line`, { timeout: 5000 });
  out.readyEarly = await evalJs('window.__vsReadyAt || 0');
  await shot(`${tag}-1-mid-boot.png`);
  const b1 = await untilBoot((b) => b.phase === 'ready', 30000);
  out.readyAt = b1?.readyAt;
  out.pageReadyAt = await until('window.__vsReadyAt || 0', { timeout: 20000 });
  out.layoutsAt = await evalJs(layoutsAt);
  await until(`!document.getElementById('loading-screen')`, { timeout: 3000 }); // the 300 ms fade
  out.splash = await evalJs(SPLASH);
  out.navs = navs.length - n0;
  return out;
}
const judgeMidBoot = (o, pfx) => [
  [`${pfx}① the server listens and says booting (the test hold)`, o.servedBooting, o],
  [`${pfx}① the splash says "${o.line}"`, /^VibeSpace is starting… \(\d+ sessions reconnected\)$/.test(o.line || ''), o.line],
  [`${pfx}① the page asks for its layout only once the server is ready (GET /api/layouts ${o.layoutsAt && o.readyAt ? Math.round(o.layoutsAt - o.readyAt) + ' ms after ready' : '?'})`, o.layoutsAt && o.readyAt && o.layoutsAt >= o.readyAt - 50 && !o.readyEarly, o],
  [`${pfx}① …and loads by itself: app.ready ${o.pageReadyAt && o.readyAt ? Math.round(o.pageReadyAt - o.readyAt) + ' ms after ready' : 'never'}, one navigation, the splash gone, no button`, o.pageReadyAt && o.pageReadyAt - o.readyAt < 15000 && o.navs === 1 && o.splash === null, o],
];

// ── ② the update reload waits for ready ──
async function legUpdate(tag) {
  const out = { texts: [] };
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/self-update*' }] });
  onPaused = (p) => {
    if (/\/api\/self-update\/status/.test(p.request.url)) return fulfillJson(p.requestId, { log: 'Pulling the latest code…\nRestarting the service…\n', running: true });
    return fulfillJson(p.requestId, { success: true });
  };
  const n0 = navs.length;
  await evalJs('void app._runSelfUpdate()');
  await sleep(2500);
  await stopServer();
  await sleep(1500);
  startServer(8000);
  const sampler = (async () => { for (let i = 0; i < 200 && navs.length === n0; i++) { try { const t = await evalJs(`document.querySelector('.su-msg')?.textContent || ''`); if (t && out.texts[out.texts.length - 1] !== t) out.texts.push(t); } catch { } await sleep(150); } })();
  const b1 = await untilBoot((b) => b.phase === 'ready', 40000);
  out.readyAt = b1?.readyAt;
  for (let i = 0; i < 100 && navs.length === n0; i++) await sleep(100);
  await sampler;
  out.navAt = navs[n0] || 0;
  out.pageReadyAt = await until('window.__vsReadyAt || 0', { timeout: 20000 });
  await shot(`${tag}-2-after-update.png`);
  await cdp('Fetch.disable'); onPaused = null;
  return out;
}
const judgeUpdate = (o, pfx) => [
  [`${pfx}② the dialog said the server is starting (${o.texts.join(' → ').slice(0, 160)})`, o.texts.some((t) => /^VibeSpace is starting… \(\d+ sessions reconnected\)$/.test(t)), o.texts],
  [`${pfx}② the page reloads only once the new server is ready (${o.navAt && o.readyAt ? Math.round(o.navAt - o.readyAt) + ' ms after ready' : 'no reload'})`, o.navAt && o.readyAt && o.navAt >= o.readyAt, o],
  [`${pfx}② …and the reloaded page loads by itself`, o.pageReadyAt && o.pageReadyAt >= o.navAt, o],
];

// ── ②b an update that stopped nothing (B-55ac) ──
// the update's own words, read off scripts/update.sh: every line it can end with that says the server was not stopped — the files name
// no server, not told for certain (scripts/hub-stop.mjs signalled no process), and not told that anything starts the server again
// (the stop script is never asked). test-hub-own-stop ⑦ (quick) reads the same lines and this count
const LEFT_LINES = [...fs.readFileSync(path.join(repo, 'scripts/update.sh'), 'utf8').matchAll(/echo "(✓ Updated\.[^"]*still runs the version before[^"]*)"/g)].map((m) => m[1]);
const UPDATE_SAYS = fs.readFileSync(path.join(repo, 'scripts/update.sh'), 'utf8');
const lineOf = (words) => (new RegExp(`echo "(${words}[^"]*)"`).exec(UPDATE_SAYS) || [])[1] || null;
/** one update that ends with `line`, the version on the disk `disk` (null: the running one) → what the dialog says; `later`: the page's
 *  clock moved on 9 s once the dialog stands (its «Already up to date» waits 8 s); `wait`: no last word is due, look again after that long */
async function legEnding(line, { disk = null, later = false, wait = 0, tag = '2b' } = {}) {
  const out = { line, navs: navs.length, version: await evalJs(`fetch('/api/version').then((r) => r.json()).then((v) => v.version)`) };
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/self-update*' }] });
  onPaused = (p) => fulfillJson(p.requestId, /\/status/.test(p.request.url) ? { log: `== now at abc1234 (v${disk || out.version})\n${wait ? '== restarting supervised server (pid 4242)\n' : ''}${line}\n__UPDATE_EXIT:0\n`, running: false } : { success: true });
  await evalJs('void app._runSelfUpdate()');
  if (later) { await until(`document.querySelector('.selfupd-log')?.textContent`, { timeout: 15000 }); await evalJs('void (() => { const now = Date.now.bind(Date); Date.now = () => now() + 9000; })()'); }
  const look = (sel) => `(() => { const m = document.querySelector('${sel}'); return m && { text: m.textContent, cls: m.className, log: document.querySelector('.selfupd-log')?.textContent || '' }; })()`;
  if (wait) { await until(`/still stopping/.test(document.querySelector('.su-msg')?.textContent || '')`, { timeout: 15000 }); await sleep(wait); out.said = await evalJs(look('.su-msg')); }
  else out.said = await until(look('.su-msg.ob-warn, .su-msg.ob-ok, .su-msg.ob-bad'), { timeout: 15000 });
  await shot(`${tag}-ending.png`);
  await evalJs(`(() => { const w = document.getElementById('self-update-dialog')?.closest('.window'); for (const x of app.wm.windows.values()) if (x.element === w) app.wm.closeWindow(x.id); document.getElementById('self-update-dialog')?.remove(); return true; })()`);
  await cdp('Fetch.disable'); onPaused = null;
  out.navs = navs.length - out.navs;
  return out;
}

// ── ③ a request that never answers ──
async function legHang() {
  const out = { lines: [] };
  const held = [];
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'window.__vsBootLadderTest = { stallMs: 1000, ladder: [1000, 1000, 1000, 1000] };' });
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/layouts*' }] });
  onPaused = (p) => { held.push(p.requestId); }; // never answered
  await cdp('Page.navigate', { url: URL });
  const t0 = Date.now();
  for (let i = 0; i < 300; i++) {
    const s = await evalJs(SPLASH).catch(() => null);
    if (s?.line && out.lines[out.lines.length - 1] !== s.line) out.lines.push(s.line);
    if (s?.btn) { out.btn = s.btn; break; }
    await sleep(100);
  }
  out.ms = Date.now() - t0; out.held = held.length;
  await shot('3-gave-up.png');
  await cdp('Fetch.disable'); onPaused = null;
  const n0 = navs.length;
  const c = await evalJs(`(() => { const r = document.querySelector('#loading-screen .boot-reload')?.getBoundingClientRect(); return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; })()`);
  if (c) for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: c.x, y: c.y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 });
  for (let i = 0; i < 50 && navs.length === n0; i++) await sleep(100);
  out.reloaded = navs.length > n0;
  out.pageReadyAt = await until('window.__vsReadyAt || 0', { timeout: 20000 });
  const dir = path.join(wt, 'data', 'telemetry');
  for (let i = 0; i < 60 && !out.stuck; i++) {
    try { for (const f of fs.readdirSync(dir)) { const hit = fs.readFileSync(path.join(dir, f), 'utf8').split('\n').find((l) => /"boot-stuck"/.test(l)); if (hit) out.stuck = JSON.parse(hit); } } catch { }
    if (!out.stuck) await sleep(250);
  }
  return out;
}

try {
  const m = await legMidBoot('fix');
  for (const [n, c, e] of judgeMidBoot(m, '')) check(n, verdictOf(c), e);
  const u = await legUpdate('fix');
  for (const [n, c, e] of judgeUpdate(u, '')) check(n, verdictOf(c), e);
  check(`②b the update script has a line for each way it stops nothing, and each says so (${LEFT_LINES.length})`, LEFT_LINES.length === 3, LEFT_LINES);
  const left = await legEnding(LEFT_LINES[LEFT_LINES.length - 1]);
  check(`②b an update that stopped nothing: the dialog says the server still runs the version before, never «Already up to date», and shows the update's own line; the page is not reloaded («${left.said?.text}»)`,
    left.said?.text === 'Updated, but the server was not restarted: it still runs the version before. The log below says why and what to do.' && left.said.cls === 'su-msg ob-warn' && left.said.log.includes(left.line) && left.navs === 0, left);
  const SAME = lineOf('✓ Already up to date'), STILL = lineOf('✓ Updated\\. The server is still stopping');
  const still = await legEnding(STILL, { disk: '99.0.0', wait: 3000, tag: '2b-still' });
  check(`②b a server still stopping when the update ends: the dialog waits and says so, no reload onto the old version («${still.said?.text}»)`,
    gateOf(STILL) && still.said?.text === 'Updated. The server is still stopping: the page reloads by itself once the new version is up.' && still.said.cls === 'su-msg' && still.navs === 0, still);
  const older = await legEnding(SAME, { disk: '99.0.0', tag: '2b-older' });
  check(`②b a run that brought nothing new, the server older than the files: said, never «Already up to date» («${older.said?.text}»)`,
    gateOf(SAME) && older.said?.text === left.said?.text && older.said.cls === 'su-msg ob-warn' && older.navs === 0, older);
  const same = await legEnding(SAME, { later: true, tag: '2b-same' });
  check(`②b a run that brought nothing new, the server at the files' version: «${same.said?.text}»`, gateOf(SAME) && same.said?.text === `Already up to date (v${same.version})` && same.navs === 0, same);
  const h = await legHang();
  check(`③ the splash climbed the ladder in words (${h.lines.slice(0, 2).join(' | ').slice(0, 160)})`, verdictOf(h.lines.some((l) => /^Waiting for the server \(\/api\/layouts: no answer within 1 s\) — trying again in 1 s$/.test(l))), h.lines);
  check(`③ …then the reason in words + Reload after ${(h.ms / 1000).toFixed(1)} s: "${h.lines[h.lines.length - 1]}"`, h.btn === 'Reload now' && gateOf(/^The server did not answer \/api\/layouts \(no answer within 1 s\) after 5 tries\.$/.test(h.lines[h.lines.length - 1] || '')) && h.held >= 5, h); // five boot tries (+ the custom-grid buttons' own ask, off the splash path)
  check('③ one boot-stuck telemetry event reached the server, naming /api/layouts', gateOf(h.stuck) && verdictOf(/\/api\/layouts: stall after 5 tries/.test(h.stuck.detail || '')), h.stuck);
  check('③ Reload (the request answers again) recovers: the page loads', gateOf(h.reloaded) && h.pageReadyAt > 0, h);

  // ── ④ the patched-copy control: the pre-fix rules, rebuilt into the scratch worktree's bundle ──
  await stopServer();
  const appJs = path.join(wt, 'src/lib/app.js');
  let a = fs.readFileSync(appJs, 'utf8');
  const g1 = 'if (!await awaitBootReady()) return;', g2 = 'const r = await waitServerReady({ ...bootDeps(), onStatus: (b) => setPhase(startingLine(b)), onRetry: (x) => setPhase(retryLine(x)) });';
  const anchored = a.includes(g1) && a.includes(g2);
  a = a.replace(g1, '').replace(g2, 'const r = { ok: true };');
  fs.writeFileSync(appJs, a);
  execSync(`${path.join(repo, 'node_modules/.bin/esbuild')} src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --minify --log-level=error`, { cwd: wt, stdio: 'inherit' });
  await cdp('Page.navigate', { url: 'about:blank' });
  const mc = await legMidBoot('control');
  const uc = await legUpdate('control');
  const redM = judgeMidBoot(mc, '').filter(([, c]) => !c).map(([n]) => n), redU = judgeUpdate(uc, '').filter(([, c]) => !c).map(([n]) => n);
  check(`④ control (pre-fix bundle): ① goes red — ${redM.length} judge(s): ${redM.map((n) => n.slice(0, 70)).join(' | ')}`, gateOf(anchored) && verdictOf(redM.some((n) => /only once the server is ready/.test(n))), { anchored, redM, mc });
  check(`④ control (pre-fix bundle): ② goes red — the page reloaded ${uc.navAt && uc.readyAt ? Math.round(uc.readyAt - uc.navAt) + ' ms BEFORE ready' : '?'}`, gateOf(anchored) && verdictOf(redU.some((n) => /reloads only once/.test(n))), { redU, uc });
} catch (e) { failed++; console.error('  ✗ suite crashed: ' + (e.stack || e.message)); }
console.log(`screenshots + server log: ${SHOTS}`);
console.log(failed ? `FAILED (${failed} of ${passed + failed})` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
