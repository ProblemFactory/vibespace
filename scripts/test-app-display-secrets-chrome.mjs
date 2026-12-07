#!/usr/bin/env node
// lane app-display-secrets HEAVY (B-4a59 piece 4): a real Chrome on the plan's private bus. With the Secret Service it
// keeps its OSCrypt key there ("v11" ciphertext, the store counts it) and a cookie it was given decrypts after a browser
// restart; the RED control — the setting off, no service — is Chrome's basic store ("v10"). The window's ⋯ ▸ Stored
// logins row is the REAL showContextMenu (esbuild iife of src/lib/utils.js + style.css) with the store's own count
// → PNG (VS_SECRETS_PNG). Fixtures only: scratch Xvfb (pinned high), HOME, runtime dir, profile; never the owner's bus.
// lane secrets-chrome-skip: a machine without the portal binaries (the CI runner) or python3-gi is a SKIP with the
// plan's / the facts' why (rc 0) BEFORE any plan.dirs use — test-desktop-app-rung-chrome's pattern for xpra.
// lane display-secret-fd (B-6c6d): ①b is the finding's own measurement — WHILE the real Chrome runs on the private
// bus, every readable /proc/<pid>/environ on this box is scanned for the per-display key: only a planted control
// (the scan's own positive control) holds it — never dbus-daemon, never a service it activated, never the app.
import { createRequire } from 'module';
import fs from 'fs'; import os from 'os'; import path from 'path'; import http from 'http';
import { spawn, spawnSync } from 'child_process';
import { CHROME_QUIET } from './scratch.mjs'; import { launchChrome, waitPortFile } from './cdp-page-target.mjs';   // B-9dd0 unit 2: a suite's Chrome starts with its background network roads off
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
import { verdictOf, gateOf } from './lib/check.mjs';
import { bornSinceRun } from './lib/ends-by-identity.mjs';   // r7707 (3): a leaked value stands only in a process born since the run
// B-1279 (主开发 r9624): a temp folder of the run's OWN for every start through the one scrub — under the start's own root,
// private, removed with the suite (never the machine's shared temp folder)
const ownTmp = (r) => { const d = path.join(String(r), 'run-tmp'); fs.mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const M = require(path.join(ROOT, 'src/desktop-apps.js')), D = require(path.join(ROOT, 'src/desktop-display.js'));
const CHROME = ['/opt/google/chrome/chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
let pass = 0, fail = 0, XVFB = null;   // XVFB: the suite's own X server — ended with SIGTERM so it removes its lock (B-e5d3)
const check = (n, ok, x = '') => { if (typeof ok !== 'boolean') throw new TypeError(`check: its condition is a ${typeof ok}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (ok) { pass++; console.log(`  ✓ ${n}`); } else { fail++; console.log(`  ✗ ${n}${x ? ` — ${x}` : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-adsec-h-')), kids = [];
const env = { PATH: process.env.PATH, HOME: path.join(tmp, 'home'), XDG_RUNTIME_DIR: path.join(tmp, 'run') };
for (const d of [env.HOME, env.XDG_RUNTIME_DIR]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
// a display nobody holds: neither a socket nor a lock — OR a lock whose pid is DEAD (int382 seam, B-e5d3: every killed Xvfb leaves
// both, and :188–:211 filled with them — 24 of 24 on the hub by 2026-11-05 — so the old picker returned none and Chrome started on
// «:undefined»). DEAD = /proc/<pid> absent AND kill(pid, 0) fails with ESRCH (an EPERM is a live process we cannot signal); Xvfb
// reclaims a stale lock and socket itself. None free ⇒ the suite fails BY NAME, never on «:undefined».
const pidDead = (pid) => { if (!(pid > 0) || fs.existsSync(`/proc/${pid}`)) return false; try { process.kill(pid, 0); return false; } catch (e) { return !!e && e.code === 'ESRCH'; } };
const lockPid = (lock) => { try { return Number(fs.readFileSync(lock, 'utf8').trim()) || 0; } catch { return 0; } };
function pickDisplay(root = '/tmp', dead = pidDead) {
  for (let n = 188; n < 212; n++) {
    const sock = path.join(root, '.X11-unix', `X${n}`), lock = path.join(root, `.X${n}-lock`);
    if (!fs.existsSync(sock) && !fs.existsSync(lock)) return n;
    if (fs.existsSync(lock) && dead(lockPid(lock))) return n;
  }
  return null;
}
// THE CONTROL (B-e5d3): a scratch /tmp whose 24 displays all hold a lock + socket — :188's lock names THIS process (alive), :189's
// pid 1 (EPERM: alive, not ours), :190–:211 a child that has exited (dead) ⇒ the seam's picker takes :190; the BASE's picker (no lock,
// no socket — nothing else) finds none (red by name: the «:undefined» of nightly380)
{
  const fx = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-adsec-fx-')); fs.mkdirSync(path.join(fx, '.X11-unix'));
  const deadPid = spawnSync('true').pid;
  for (let n = 188; n < 212; n++) { fs.writeFileSync(path.join(fx, '.X11-unix', `X${n}`), ''); fs.writeFileSync(path.join(fx, `.X${n}-lock`), `${String(n === 188 ? process.pid : n === 189 ? 1 : deadPid).padStart(10)}\n`); }
  const basePick = Array.from({ length: 24 }, (_, i) => 188 + i).find((n) => !fs.existsSync(path.join(fx, '.X11-unix', `X${n}`)) && !fs.existsSync(path.join(fx, `.X${n}-lock`)));
  const seamPick = pickDisplay(fx);
  check('CONTROL (B-e5d3): a window of stale locks — the base picker finds NONE («:undefined», red by name); the dead-pid picker takes :190, never :188 (this process, alive) nor :189 (pid 1, EPERM)', basePick === undefined && seamPick === 190, JSON.stringify({ basePick: basePick ?? null, seamPick, deadPid }));
  fs.rmSync(fx, { recursive: true, force: true });
}
const DN = pickDisplay();
if (DN === null) { console.log('  ✗ no X display free in :188–:211 — every one holds a lock of a LIVE process (or a socket with no lock); the suite cannot start its Xvfb'); process.exit(1); }
const DISP = `:${DN}`;
const pre = M.portalPlan({ dir: path.join(tmp, 'pre'), display: DISP, authFile: null, bins: D.portalBins({ env }), why: 'browser' });
const preFacts = pre.ok ? await D.appSecretsFacts({ env, mode: 'on', dataDir: path.join(tmp, 'pre-data'), id: 'da-pre' }) : null;
const skipWhy = !pre.ok ? `portalPlan: ${pre.why}` : /^python3 /.test((preFacts && preFacts.why) || '') ? `appSecretsFacts: ${preFacts.why}` : null;
if (skipWhy) { console.log(`SKIP: ${skipWhy}`); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(0); }
const srv = http.createServer((q, s) => { s.writeHead(200, { 'Set-Cookie': 'sid=kept-across-restart; Max-Age=86400', 'Content-Type': 'text/html' }); s.end('<title>login</title><p>hi'); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const URL0 = `http://127.0.0.1:${srv.address().port}/`;
async function cdp(prof) { // DevToolsActivePort → the browser target's websocket
  for (let i = 0; i < 100; i++) { try { const [port, p] = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n'); const ws = new WebSocket(`ws://127.0.0.1:${port}${p}`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); let n = 0; const wait = new Map(); ws.onmessage = (m) => { const o = JSON.parse(m.data); if (wait.has(o.id)) { wait.get(o.id)(o); wait.delete(o.id); } }; return { ws, send: (method, params = {}, sessionId) => new Promise((r) => { const id = ++n; wait.set(id, r); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); }) }; } catch { await sleep(100); } }
  throw new Error('no DevToolsActivePort');
}
let chromeChild = null; // lane display-secret-fd: the running app, for the environ census
async function chromeRun(appDir, plan, prof, fn) {
  try { fs.unlinkSync(path.join(prof, 'DevToolsActivePort')); } catch { /* first run */ }
  const c = launchChrome(CHROME, [...CHROME_QUIET, `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0', '--disable-features=ChromeWhatsNewUI', 'about:blank'], { env: { ...driverEnv(env, { roots: [tmp], tmp: ownTmp(tmp) }), DISPLAY: DISP, DBUS_SESSION_BUS_ADDRESS: plan.address, XDG_CURRENT_DESKTOP: 'GNOME' }, stdio: 'ignore' }); await waitPortFile(prof, { child: c, polls: 40 });
  kids.push(c); chromeChild = c;
  const b = await cdp(prof);
  const out = await fn(b);
  await b.send('Browser.close'); for (let i = 0; i < 100 && c.exitCode === null; i++) await sleep(100);
  return out;
}
async function bus(appDir, mode) {
  const plan = M.portalPlan({ dir: appDir, display: DISP, authFile: null, bins: D.portalBins({ env }), why: 'browser' });
  const facts = mode === 'on' ? await D.appSecretsFacts({ env, mode, dataDir: path.join(tmp, 'data'), id: path.basename(appDir) }) : { off: true };
  const ss = M.secretServicePlan({ plan, facts });
  if (ss.files.length) plan.files.push(...ss.files); // lane display-secret-fd: the service file + the one-shot key file; the key never rides the bus env
  const child = await D.startPortalBus({ plan, env, logFd: fs.openSync(path.join(appDir, 'app.log'), 'a') }); kids.push(child);
  return { plan, ss, child, facts };
}
// lane display-secret-fd: every process on this box whose environ holds `needle` — the agent's `cat /proc/*/environ`
const commOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { return '?'; } };
function procHolders(needle) {
  const out = []; let read = 0;
  for (const d of fs.readdirSync('/proc')) {
    if (!/^[0-9]+$/.test(d)) continue;
    if (!bornSinceRun(Number(d))) continue;   // r7707 (3): the key this run made cannot stand in a process born before the run — never opened
    let text = '';
    try { text = fs.readFileSync(`/proc/${d}/environ`, 'utf8'); } catch { continue; } // another user's, or gone
    read++;
    if (text.includes(needle)) out.push(`${d} ${commOf(d)}`);
  }
  return { out, read };
}
const prefixes = (prof) => spawnSync('python3', ['-c', 'import sqlite3,sys; print(",".join(sorted({bytes(r[0][:3]).decode("latin1") for r in sqlite3.connect(sys.argv[1]).execute("select encrypted_value from cookies")})))', path.join(prof, 'Default', 'Cookies')], { encoding: 'utf8' }).stdout.trim();
const visit = async (b) => { const { targetId } = (await b.send('Target.createTarget', { url: URL0 })).result; await sleep(1500); const all = (await b.send('Storage.getCookies')).result.cookies; await b.send('Target.closeTarget', { targetId }); return all; };
try {
  if (!CHROME) throw new Error('no Chrome on this machine');
  const X = spawn('Xvfb', [DISP, '-nolisten', 'tcp', '-screen', '0', '1280x800x24'], { stdio: 'ignore' }); kids.push(X); XVFB = X; await sleep(600);
  console.log(`① with the Secret Service (Chrome ${spawnSync(CHROME, [...CHROME_QUIET, '--version'], { env: driverEnv(env, { roots: [tmp], tmp: ownTmp(tmp) }), encoding: 'utf8' }).stdout.trim()}, ${DISP})`);
  const appOn = path.join(tmp, 'data', 'desktop-apps', 'da-chrome1'); fs.mkdirSync(appOn, { recursive: true });
  const profOn = path.join(tmp, 'prof-on');
  let b1 = await bus(appOn, 'on');
  const c1 = await chromeRun(appOn, b1.plan, profOn, visit);
  check('Chrome took the cookie', verdictOf(c1.some((c) => c.name === 'sid' && c.value === 'kept-across-restart')));
  check('Chrome sealed it with the KEYRING key (v11), not the basic store', prefixes(profOn) === 'v11', prefixes(profOn));
  const n1 = D.appSecretsOf({ rec: { secrets: 'on' }, dir: appOn }).count;
  check('the app\'s store keeps Chrome\'s item (the ⋯ count)', n1 >= 1, String(n1));
  b1.child.kill('SIGTERM'); await sleep(800); b1 = await bus(appOn, 'on'); // the whole session restarts: a NEW bus + service reads the sealed file
  const c2 = await chromeRun(appOn, b1.plan, profOn, async (b) => (await b.send('Storage.getCookies')).result.cookies);
  check('after a browser + bus restart the cookie still decrypts (the key round-tripped through the sealed store)', verdictOf(c2.some((c) => c.name === 'sid' && c.value === 'kept-across-restart')), JSON.stringify(c2.map((c) => c.name)));
  console.log('①b the environ census (lane display-secret-fd): the key is in NO process of this box but the planted control');
  await chromeRun(appOn, b1.plan, profOn, async () => {
    const keyHex = b1.facts.keyHex;
    const planted = spawn('sleep', ['5'], { env: { PATH: process.env.PATH, VS_SECRETS_SCAN_CONTROL: keyHex }, stdio: 'ignore' }); kids.push(planted);
    await sleep(300);
    const session = spawnSync('ps', ['-s', String(b1.child.pid), '-o', 'pid=,comm='], { encoding: 'utf8' }).stdout.trim().split('\n').map((l) => l.trim()).join(' · ');
    const { out, read } = procHolders(keyHex);
    console.log(`  census: ${read} environs read · the bus's session: ${session} · the app: ${chromeChild.pid} chrome`);
    check('ONLY the planted control holds the key — not dbus-daemon, not a service it activated, not the app (the scan proves itself on the control)', out.length === 1 && out[0] === `${planted.pid} sleep`, `${out.join(' · ')} (read ${read})`);
    check('the key file of this bring-up is gone — the service took it at start', !fs.existsSync(b1.ss.keyFile), b1.ss.keyFile);
    planted.kill('SIGKILL');
  });
  const log = fs.readFileSync(path.join(appOn, 'app.log'), 'utf8');
  check('Chrome\'s libsecret opened a plain session; nothing it stored is in the log', gateOf(/OpenSession plain/.test(log)) && !/kept-across-restart/.test(log), log.split('\n').filter((l) => l.includes('[secrets]')).slice(0, 4).join(' / '));
  console.log('② RED control: the setting off (no service on the bus)');
  const appOff = path.join(tmp, 'data', 'desktop-apps', 'da-chrome2'); fs.mkdirSync(appOff, { recursive: true });
  const profOff = path.join(tmp, 'prof-off'), b2 = await bus(appOff, 'off');
  await chromeRun(appOff, b2.plan, profOff, visit);
  check('no service ⇒ Chrome falls back to its basic store (v10)', prefixes(profOff) === 'v10', prefixes(profOff));
  console.log('③ the window\'s ⋯ ▸ Stored logins (the real showContextMenu, the store\'s count)');
  const esb = require(path.join(ROOT, 'node_modules/esbuild'));
  const entry = `import { showContextMenu } from './src/lib/utils.js'; import { t } from './src/lib/i18n.js';
    window.go = (n) => { showContextMenu(40, 40, [{ label: t('Scale'), children: [] }, { label: t('Stored logins ({n})', { n }), children: [{ label: t('VibeSpace keeps this app\\'s logins for it in its own session; after you forget them the app asks again.'), disabled: true }, { label: t('Forget all'), action() {} }] }, { label: t('Keep running'), action() {} }, { label: t('Stop app'), action() {} }]);
      const it = [...document.querySelectorAll('.context-menu *')].find((r) => r.children.length && /^Stored logins/.test(r.textContent.trim())) || [...document.querySelectorAll('.context-menu *')].find((r) => /^Stored logins/.test(r.textContent.trim()));
      if (it) it.dispatchEvent(new MouseEvent('mouseenter')); };`;
  const js = (await esb.build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'iife', write: false, logLevel: 'silent' })).outputFiles[0].text;
  fs.writeFileSync(path.join(tmp, 'menu.html'), `<!doctype html><html data-theme="dark"><head><link rel="stylesheet" href="file://${ROOT}/public/style.css"></head><body style="background:#1e1e1e;width:900px;height:360px"><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
  const pngOut = process.env.VS_SECRETS_PNG || path.join(tmp, 'menu.png');
  await chromeRun(appOn, b1.plan, path.join(tmp, 'prof-png'), async (b) => {
    const { targetId } = (await b.send('Target.createTarget', { url: `file://${tmp}/menu.html` })).result;
    const { sessionId } = (await b.send('Target.attachToTarget', { targetId, flatten: true })).result;
    await sleep(800); await b.send('Runtime.evaluate', { expression: `go(${n1})` }, sessionId); await sleep(700);
    const txt = (await b.send('Runtime.evaluate', { expression: '[...document.querySelectorAll(".context-menu")].map((m) => m.innerText).join(" | ")', returnByValue: true }, sessionId)).result.result.value;
    check('the ⋯ menu reads "Stored logins (n)" with the store\'s count + Forget all', gateOf(txt.includes(`Stored logins (${n1})`)) && verdictOf(/Forget all/.test(txt)), txt.slice(0, 200));
    await b.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 360, deviceScaleFactor: 1, mobile: false }, sessionId);
    fs.writeFileSync(pngOut, Buffer.from((await b.send('Page.captureScreenshot', { format: 'png' }, sessionId)).result.data, 'base64'));
  });
  check('PNG written', fs.statSync(pngOut).size > 5000, pngOut);
} finally {
  srv.close();
  for (const k of kids.reverse()) if (k !== XVFB) { try { k.kill('SIGKILL'); } catch { /* gone */ } }
  // B-e5d3: OUR Xvfb ends on SIGTERM so it removes its own lock + socket (a SIGKILL left both — the window filled with them)
  if (XVFB && XVFB.exitCode === null && XVFB.signalCode === null) {
    const gone = new Promise((r) => XVFB.once('exit', r)); try { XVFB.kill('SIGTERM'); } catch { /* gone */ }
    await Promise.race([gone, sleep(3000)]); if (XVFB.exitCode === null && XVFB.signalCode === null) { try { XVFB.kill('SIGKILL'); } catch { /* gone */ } }
  }
  if (XVFB) check(`our Xvfb ended and took its lock with it (${DISP}: /tmp/.X${DN}-lock gone)`, !fs.existsSync(`/tmp/.X${DN}-lock`));
  await sleep(300); fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
