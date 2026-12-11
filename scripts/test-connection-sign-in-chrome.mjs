#!/usr/bin/env node
// test-connection-sign-in-chrome — row B-2565 «Connections» U2, the sign-in dialog AS DRAWN (主开发 r7388: the camera's walk of b92badeda,
// finds F1 and F6), in a real Chrome. TWO throwaway servers over plain copies of THIS working tree: `head`, and `control` = the same tree
// with the tool-words rule cut back out of the stylesheet (the base) — F1's leg runs on both: the head passes, the control is RED.
// A MADE-UP command-line tool under the scratch HOME stands in for a real one (it talks to nothing): it prints its lines and waits.
//   ① F1 — THE TOOL's WORDS WRAP (desktop 1280×800 and phone 390×844): a sign-in whose approval line the declared reader does not
//      take (no link, no code drawn) leaves the tool's own words the person's only road to the code — the words block's scroll width
//      equals its width, the dialog never scrolls sideways, and the code itself is on the screen. RED: the control tree (no wrap rule).
//   ② F6 — A PRESS THAT DOES NOTHING (phone): the camera's own sequence — «Missing tool»'s sheet by its card's door, its refused press
//      (a toast), its sheet closed by its ✕, then «Standin tool»'s sheet by ITS card's door and its sign-in pressed — a sign-in STARTS
//      (the dialog says «Waiting for your approval.» within 10 s). If it does not, every fact of the moment is printed (which sheets
//      are in the page and shown, the toasts, the row's live part on the hub).
// THE DOORS: both hubs boot through scripts/hub-boot.mjs (ONE minted root holds the two trees, every HOME, the stand-in tool and the
// browser's profile — the helper ends them all, §57c / rule nine), the browser through scripts/cdp-page-target.mjs (§47h), each
// tree's client built as the product builds its own (scripts/client-bundle.mjs), every press through THE still door (scratch.mjs
// stillPresser — a touch on the phone, a mouse on the desktop), every leg through scripts/lib/check.mjs.
// Requires google-chrome (SKIP without). Run: node scripts/test-connection-sign-in-chrome.mjs
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { armWatchdog } from './suite-watchdog.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c)
import { startChrome } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR: the one launch, the waiter handed the child
import { buildClientBundleApi } from './client-bundle.mjs';   // each tree's client built as the product builds its own
import { checker } from './lib/check.mjs';
import * as FX from './fixtures/connection-standin.mjs';   // the premises, read by this suite's fast twin too (test-connection-engine ⑩)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-connection-sign-in-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();   // THE ONE checker: a condition is a boolean and a name a string, else it throws
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const VNC_ENV = await vncEnv();   // the per-run singleton-Desktop names every hub this suite boots carries (test-architecture §57)
// THE SHOTS FOLDER (the kit's shots flag): this suite's own folder in it
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-connection-sign-in-chrome') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
// ONE root (hub-boot.mjs rules 1, 2, 9): the two trees, every hub's HOME, the stand-in tool and the browser's HOME and profile — at the
// exit the helper ends the hubs and everything rooted here (the browser carries the root's HOME), then removes the root
const ROOT = mintRoot('conn-signin');
const BIN = path.join(ROOT, 'bin');
fs.mkdirSync(BIN, { recursive: true });
const chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
const PENDS = new Map();
armWatchdog({ capMs: SHOTS ? 600e3 : 300e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── THE STAND-IN TOOL: made-up, talks to nothing. «login» prints its lines (mode «long»: ONE long line the declared reader does not
// take — the person's only road to the code; mode «form»: the declared form) and waits for a line in its fifo; a Stop ends it ──
const CODE = FX.CODE, LONG = FX.LONG_LINE;
fs.writeFileSync(path.join(BIN, 'vs-standin-cli'), `#!/bin/sh
D="$HOME/.vs-standin"; mkdir -p "$D"
case "$1" in
  status) if [ -f "$D/approved" ]; then echo '{"user":"standin-user"}'; exit 0; fi; echo '{"user":null}'; exit 3 ;;   # U5's scene: signed in once approved
  login)
    echo "Starting the made-up sign-in…"
    if [ "$(cat "$D/mode" 2>/dev/null)" = form ]; then echo ${JSON.stringify(FX.FORM_LINE)}; else echo ${JSON.stringify(LONG)}; fi
    [ -p "$D/word" ] || mkfifo "$D/word"
    read w < "$D/word"
    [ "$w" = approve ] && : > "$D/approved"   # U5's scene: the person approved on the provider's page
    exit 0 ;;
esac
exit 2
`, { mode: 0o755 });

// ── THE CONTROL = the base: the tool-words rule cut back out of a copy (the patch applies exactly once, or the setup is red) ──
const RULE = '.conn-signin-said { white-space: pre-wrap; overflow-wrap: anywhere; max-width: 100%; margin: 4px 0 0; user-select: text; -webkit-user-select: text; }\n';
const makeTree = async (name, patches) => {
  const wt = path.join(ROOT, name);
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
  const hits = patches.map(([f, from, to]) => { const p = path.join(wt, f), src = fs.readFileSync(p, 'utf-8'), n = src.split(from).length - 1; if (n === 1) fs.writeFileSync(p, src.replace(from, () => to)); return n; });
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
  return { wt, hits };
};
const head = await makeTree('head', []);
const ctl = await makeTree('control', [['public/style.css', RULE, '']]);
ok(ctl.hits.every((n) => n === 1), 'CONTROL setup: the patch that cuts the tool-words rule back out applies exactly once (the control tree = the base)', ctl.hits);

let hubs = 0;
const startServer = async (tree) => {
  const port = await freePort(), n = ++hubs;
  const home = path.join(ROOT, `home-${n}`);   // the hub's HOME in the root (rules 2 and 9)
  for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
  // the person's login shell finds the stand-in (its PATH from the HOME's own profile); a second command finds nothing
  for (const f of ['.profile', '.bash_profile', '.zprofile', '.zshenv']) fs.writeFileSync(path.join(home, f), `export PATH="${BIN}:$PATH"\n`);
  const hub = startHub({ root: ROOT, tree: tree.wt, port, log: `hub-${n}`,
    env: { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: '/bin/sh', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
  const up = await hub.ready({ ms: 60000 });
  ok(up === true, `hub ${n} (the ${path.basename(tree.wt)} tree) answered /api/home`, up ? undefined : hub.log().slice(-800));
  return { origin: `http://127.0.0.1:${port}`, port, home, hub };
};

// ── raw CDP ──
const CDP_PORT = await freePort();
// the browser through the door (test-architecture §47h): its launcher keeps the browser's last lines, its waiter applies the law
const started = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ suite: 'test-connection-sign-in-chrome', polls: 120, everyMs: 250, env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun, DISPLAY: '' } });
const WebSocket = require('ws');
const target = started.target;
if (!target) { ok(false, 'the browser exposed a CDP page target (the door said what it saw)', 'its line above names what it last saw'); report(); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = []; const dialogs = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
  // U5's restart scene: a JavaScript dialog is RECORDED (said with the evidence) and answered, never left to hold a navigation
  if (m.method === 'Page.javascriptDialogOpening') { dialogs.push({ type: m.params.type, message: String(m.params.message || '').slice(0, 160) }); try { sock.send(JSON.stringify({ id: ++seq, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); } catch { } }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return !!(await evalJs(expr)); } catch { return false; } };
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { if (!localStorage.getItem('vibespace.lang')) localStorage.setItem('vibespace.lang', 'en'); } catch {}" });

let phone = false;
const view = async (isPhone) => {
  phone = isPhone;
  await cdp('Emulation.setDeviceMetricsOverride', isPhone ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Emulation.setTouchEmulationEnabled', isPhone ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });   // off takes no point count (1–16 only)
  await cdp('Emulation.setEmulatedMedia', { features: isPhone ? [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] : [] });
};
// a person's press through THE still door (scratch.mjs stillPresser): the target still, under its own point, the press's landing read
// (its pointerdown and click on it) — a touch on the phone, a mouse on the desktop; a press NOT made is said with what the door saw
const stillPress = stillPresser({ evalJs, cdp });
const press = async (expr, why) => {
  const made = await stillPress('JS:' + expr, { touch: phone, timeoutMs: 6000 });
  await sleep(250);
  if (made) return { made: true };
  const l = stillPress.last || {};
  return { made: false, why: `${why}: ${l.verdict}${l.look ? ` (under its point: ${l.look.under})` : ''}${l.landed && !l.landed.ok ? ` — ${l.landed.why}` : ''}` };
};
const VIS = `(sel) => [...document.querySelectorAll(sel)].filter((e) => e.getBoundingClientRect().width > 0 && e.checkVisibility({ visibilityProperty: true }))`;
const DLG = `((${VIS})('.conn-signin-dialog')).pop()`;
const BTN = (re) => `(() => { const d = ${DLG}; return d ? [...d.querySelectorAll('.conn-signin-acts button')].find((b) => ${re}.test(b.textContent.trim())) : null; })()`;
const STATE = `(() => { const d = ${DLG}; const s = d && d.querySelector('.conn-signin-state'); return s ? s.textContent : null; })()`;
const CLOSE = `(() => { const d = ${DLG}; if (!d) return null; const w = d.closest('.window'); const x = w && w.querySelector('.win-close'); if (x && x.getBoundingClientRect().width > 0) return x; const c = d.querySelector('.dialog-close'); if (c && c.getBoundingClientRect().width > 0) return c; const m = document.getElementById('mobile-nav-close'); return m && m.getBoundingClientRect().width > 0 ? m : null; })()`;
const TRAY = `[document.getElementById('user-todos-popup'), document.getElementById('phone-home')].filter((e) => e && !e.classList.contains('hidden') && e.getBoundingClientRect().width > 0)`;
const DOOR = (label) => `(() => { for (const r of ${TRAY}) for (const it of r.querySelectorAll('.ut-item:not(.ut-item-resolved)')) if (((it.querySelector('.ut-text') || it).innerText || '').startsWith(${JSON.stringify(label)})) return [...it.querySelectorAll('.ut-door, button')].find((b) => b.getBoundingClientRect().width > 0 && /^Sign in…$/.test(b.textContent.trim() || b.getAttribute('aria-label') || '')) || null; return null; })()`;
const openTray = async () => { if (await evalJs(`(${TRAY}).length > 0`)) return true; await press(`(document.getElementById(${JSON.stringify(phone ? 'mobile-nav-todos' : 'taskbar-user-todos')}))`, 'the For-you door'); return waitFor(`(${TRAY}).length > 0`, 5000); };
const page = (expr) => evalJs(`(async () => { ${expr} })()`);
// U5's restart scene (G3 at 9d9e6e28c: Page.navigate to the restarted hub gave no answer for 543 s — the watchdog's hang): every
// navigation of that scene is BOUNDED, and one that does not answer is a named red with what was seen — the old page's own answer
// (its main thread), the new hub's answer to its page, any dialog, the hub's last lines — never the watchdog's hang
const navBounded = async (url, ms) => { let t; try { await Promise.race([cdp('Page.navigate', { url }), new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`Page.navigate ${url} gave no answer in ${ms} ms`)), ms); })]); return { ok: true }; } catch (e) { return { ok: false, why: String(e && e.message) }; } finally { clearTimeout(t); } };
const pageAnswers = async () => { try { return await Promise.race([evalJs('location.href'), sleep(3000).then(() => 'NO ANSWER in 3 s (the page\'s main thread)')]); } catch (e) { return 'threw: ' + (e && e.message); } };
const hubAnswersPage = async (origin) => { const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 5000); try { const r = await fetch(origin + '/', { signal: ac.signal }); return `HTTP ${r.status}`; } catch (e) { return 'no answer in 5 s: ' + (e && e.message); } finally { clearTimeout(t); } };
const api = (method, url, body) => page(`const r = await fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }, ${body ? `body: ${JSON.stringify(JSON.stringify(body))}` : ''} }); return { status: r.status, j: await r.json().catch(() => null) };`);
const facts = async (ids) => ({
  sheets: await evalJs(`[...document.querySelectorAll('.conn-signin-dialog')].map((d) => ({ title: (d.closest('.dialog') || d).querySelector('.dialog-title, h3, .modal-title')?.textContent || '', shown: d.getBoundingClientRect().width > 0 && d.checkVisibility({ visibilityProperty: true }), state: d.querySelector('.conn-signin-state')?.textContent || '', buttons: [...d.querySelectorAll('.conn-signin-acts button')].map((b) => b.textContent.trim()) }))`),
  toasts: await evalJs(`[...document.querySelectorAll('#global-toasts .global-toast')].map((e) => e.textContent.trim().slice(0, 120))`),
  live: await (async () => { const r = await api('GET', '/api/connections'); return ids.map((id) => { const row = r && r.j && (r.j.connections || []).find((c) => c.id === id); return { id, signIn: row && row.signIn ? { phase: row.signIn.phase, whyCode: row.signIn.whyCode } : null }; }); })(),
});
const DECL = FX.decl;

const runTree = async (label, tree) => {
  const RED = label === 'control';
  const srv = await startServer(tree);
  const mode = (m) => { fs.mkdirSync(path.join(srv.home, '.vs-standin'), { recursive: true }); fs.writeFileSync(path.join(srv.home, '.vs-standin', 'mode'), m); };
  const load = async () => {
    await cdp('Page.navigate', { url: srv.origin + '/' });
    await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })');
    await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
  };
  await view(false); await load();
  const sw = await api('PATCH', '/api/settings', { 'connections.cliLogins': true });
  const a = await api('POST', '/api/connections', DECL('Standin tool', 'vs-standin-cli'));
  const b = await api('POST', '/api/connections', DECL('Missing tool', 'vs-standin-missing'));
  const sid = a && a.j && a.j.row && a.j.row.id, mid = b && b.j && b.j.row && b.j.row.id;
  ok(!!(sw && sw.status === 200 && sid && mid), `[${label}] the scene: the switch ON, two connections declared through the owner's routes from the page`, { sw, a, b });
  if (!sid || !mid) return;

  // ① F1 — the tool's words wrap (desktop, then the phone)
  for (const isPhone of [false, true]) {
    if (RED && !isPhone) continue;   // the control proves the rule at the phone's width
    const V = `[${label} ${isPhone ? 'phone 390×844' : 'desktop 1280×800'}]`;
    await view(isPhone); await load(); mode('long');
    await evalJs(`app.openConnectionSignIn(${JSON.stringify(sid)}); true`);
    await waitFor(`!!${DLG}`, 8000);
    const p1 = await press(BTN('/^(Sign in…|Renew the sign-in…)$/'), 'the sign-in press');
    const waiting = await waitFor(`${STATE} === 'Waiting for your approval.' && /To sign in to the made-up service/.test((${DLG})?.querySelector('.conn-signin-said')?.textContent || '')`, 15000);
    const box = await evalJs(`(() => { const d = ${DLG}; if (!d) return null; const pre = d.querySelector('.conn-signin-said'), shell = d, body = d.querySelector('.dialog-body') || d;
      const tn = [...pre.childNodes].find((n) => n.nodeType === 3 && n.textContent.includes(${JSON.stringify(CODE)})); let code = null;
      if (tn) { const rg = document.createRange(), i = tn.textContent.indexOf(${JSON.stringify(CODE)}); rg.setStart(tn, i); rg.setEnd(tn, i + ${CODE.length}); const r = rg.getBoundingClientRect(); code = { l: r.left, r: r.right, t: r.top, b: r.bottom }; }
      return { preSW: pre.scrollWidth, preCW: pre.clientWidth, bodySW: body.scrollWidth, bodyCW: body.clientWidth, shellSW: shell.scrollWidth, shellCW: shell.clientWidth, docSW: document.documentElement.scrollWidth, vw: innerWidth, code, link: !!d.querySelector('.conn-signin-open'), codeLine: d.querySelector('.conn-signin-code')?.textContent || '', ws: getComputedStyle(pre).whiteSpace }; })()`);
    const fits = !!box && box.preSW <= box.preCW + 1 && box.bodySW <= box.bodyCW + 1 && box.shellSW <= box.shellCW + 1 && !!box.code && box.code.l >= 0 && box.code.r <= box.vw + 0.5;
    if (!RED) {
      ok(!!(p1.made && waiting && box && !box.link && !box.codeLine), `${V} the scene: a sign-in whose line the declared reader does not take — waiting, no link, no code drawn; the tool's words are the only road`, { p1, box });
      ok(fits, `${V} F1: the tool's words WRAP — their block's scroll width equals its width, the dialog never scrolls sideways, and the code ${CODE} is on the screen`, box);
    } else {
      ok(!!(p1.made && waiting && !fits), `${V} RED: without the rule the tool's words stay one line — the block scrolls sideways, or the code is off the screen`, { p1, waiting, box });
    }
    const stop = await press(BTN('/^Stop this sign-in$/'), 'Stop');
    await waitFor(`/This sign-in ended/.test(${STATE} || '')`, 10000);
    if (!stop.made) ok(false, `${V} the sign-in was stopped by its own press`, stop);
    await evalJs(`(() => { const c = ${CLOSE}; if (c) c.click(); return true; })()`); await sleep(400);
  }
  if (RED) return;

  // ② F6 — the camera's own sequence on the phone: a refused press on «Missing tool», then «Standin tool»'s sign-in pressed
  await view(true); await load(); mode('form');
  await api('POST', `/api/connections/${mid}/check`);   // the card «Missing tool: …was not found by your login shell»
  await openTray();
  const dm = await press(DOOR('Missing tool'), '«Missing tool»\'s card door');
  await waitFor(`/Missing tool/.test(document.title + ' ' + ((${DLG})?.closest('.dialog')?.textContent || ''))`, 6000);
  const refused = await press(BTN('/^(Check now|Sign in…|Renew the sign-in…)$/'), '«Missing tool»\'s press');
  const toast = await waitFor(`[...document.querySelectorAll('#global-toasts .global-toast')].some((e) => /did not find the tool/.test(e.textContent))`, 6000);
  const shut = await press(CLOSE, '«Missing tool»\'s ✕'); await sleep(500);
  await openTray();
  const ds = await press(DOOR('Standin tool'), '«Standin tool»\'s card door');
  await waitFor(`!!${DLG} && /Standin tool/.test(((${DLG})?.closest('.dialog') || document.body).textContent)`, 6000);
  const p6 = await press(BTN('/^(Sign in…|Renew the sign-in…)$/'), '«Standin tool»\'s sign-in press');
  const began = await waitFor(`${STATE} === 'Waiting for your approval.'`, 10000);
  const f = await facts([sid, mid]);
  ok(!!(dm.made && refused.made && toast && shut.made && ds.made && p6.made && began), '[head phone 390×844] F6: after «Missing tool»\'s refused press, «Standin tool»\'s sheet opened by its card\'s door and its sign-in PRESSED — a sign-in STARTS (the dialog says «Waiting for your approval.»)',
    { dm, refused, toast, shut, ds, p6, began, ...f });
  await press(BTN('/^Stop this sign-in$/'), 'Stop');
};

await runTree('head', head);
await runTree('control', ctl);

// ── THE SHOTS (主开发 r7399 (2) / r7403 (1)): with the kit's shots flag (VS_UI_SHOTS_DIR) the recipe's named scenes are FORMED on a
// fresh head server per language, each checked as formed, and pictured — English and Chinese, the desktop and a phone. Every picture
// is «A» (nothing stands between the hub and the page); the declarations and the stand-in tool are the scene's own plants, said here ──
const shot = async (name) => { if (!SHOTS) return; try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(data, 'base64')); } catch { } };
const shotsTree = async (lang) => {
  const W = FX.WORDS[lang], re = (...ws) => `/^(${ws.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})$/`;
  const srv = await startServer(head);
  const mode = (m) => { fs.mkdirSync(path.join(srv.home, '.vs-standin'), { recursive: true }); fs.writeFileSync(path.join(srv.home, '.vs-standin', 'mode'), m); };
  const load = async () => {
    await cdp('Page.navigate', { url: srv.origin + '/' });
    await evalJs(`new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })`);
    await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
  };
  await view(false); await load();
  await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`); await load();
  await api('PATCH', '/api/settings', { 'connections.cliLogins': true });
  let sid = ((await api('POST', '/api/connections', DECL('Standin tool', 'vs-standin-cli'))).j || {}).row?.id;
  const mid = ((await api('POST', '/api/connections', DECL('Missing tool', 'vs-standin-missing'))).j || {}).row?.id;
  ok(!!(sid && mid), `[shots ${lang}] the scene: the switch ON, «Standin tool» and «Missing tool» declared (plants, said: the stand-in tool and its declarations)`);
  if (!sid || !mid) return;
  const signIn = async (tag) => {
    await evalJs(`app.openConnectionSignIn(${JSON.stringify(sid)}); true`); await waitFor(`!!${DLG}`, 8000);
    const p = await press(BTN(re(W.sign, W.renew)), `${tag}: the sign-in press`);
    return p.made && await waitFor(`${STATE} === ${JSON.stringify(W.waiting)}`, 15000);
  };
  const stopClose = async () => { await press(BTN(re(W.stop)), 'Stop'); await sleep(600); await evalJs(`(() => { const c = ${CLOSE}; if (c) c.click(); return true; })()`); await sleep(400); };
  for (const isPhone of [false, true]) {
    const F = isPhone ? 'phone' : 'desktop', V = `[shots ${lang} ${F}]`;
    await view(isPhone); await load();
    if (isPhone) {   // the tool's own words where the reader takes nothing: wrapped at the phone's width, the code on the screen
      mode('long');
      const ok1 = await signIn('wrap') && await waitFor(`/made-up service/.test((${DLG})?.querySelector('.conn-signin-said')?.textContent || '')`, 8000);
      ok(!!ok1, `${V} F1: the tool's own words, wrapped at the phone's width — the code ${CODE} in them, on the screen`); await shot(`${lang}-phone-F1-tool-words-wrapped`); await stopClose();
    }
    mode('form');   // scene 5: the approval link and the code drawn
    const ok5 = await signIn('5') && await waitFor(`!!(${DLG})?.querySelector('.conn-signin-open') && /${CODE}/.test((${DLG})?.querySelector('.conn-signin-code')?.textContent || '')`, 8000);
    ok(!!ok5, `${V} scene 5: «Open the approval page» and the code drawn`); await shot(`${lang}-${F}-05-waiting-link-and-code`); await stopClose();
    if (isPhone) {   // scene 11a: the switch off — the refused press's toast, its door, and the sheet stepping aside
      await api('PATCH', '/api/settings', { 'connections.cliLogins': false });
      await evalJs(`app.openConnectionSignIn(${JSON.stringify(sid)}); true`); await waitFor(`!!${DLG}`, 8000);
      await press(BTN(re(W.sign, W.renew)), '11a: the refused press');
      const t11 = await waitFor(`[...document.querySelectorAll('#global-toasts .global-toast button')].some((b) => b.textContent.trim() === ${JSON.stringify(W.settings)})`, 8000);
      await shot(`${lang}-phone-11a-toast-with-its-door`);
      const door = await press(`[...document.querySelectorAll('#global-toasts .global-toast button')].find((b) => b.textContent.trim() === ${JSON.stringify(W.settings)})`, '11a: the toast\'s door');
      const front = door.made && await waitFor(`!${DLG} && !!document.querySelector('.settings-window') && document.querySelector('.settings-window').getBoundingClientRect().width > 0`, 8000);
      ok(!!(t11 && front), `${V} scene 11a: the toast's «${W.settings}» — the sheet steps aside and Settings is in front (F5)`, { t11, door }); await shot(`${lang}-phone-11a-settings-in-front`);
      await api('PATCH', '/api/settings', { 'connections.cliLogins': true }); await load();
    }
    // scene 11b: «Missing tool» says its state, offers only «Check now»; its press refused by a toast
    await api('POST', `/api/connections/${mid}/check`);
    await evalJs(`app.openConnectionSignIn(${JSON.stringify(mid)}); true`); await waitFor(`!!${DLG}`, 8000);
    const only = await waitFor(`(() => { const d = ${DLG}; const b = d ? [...d.querySelectorAll('.conn-signin-acts button')].map((x) => x.textContent.trim()) : []; return b.length === 1 && b[0] === ${JSON.stringify(W.check)} && /vs-standin-missing/.test(d.querySelector('.conn-signin-state')?.textContent || ''); })()`, 8000);
    ok(!!only, `${V} scene 11b: «Missing tool» says the tool was not found and offers only «${W.check}» (F2)`); await shot(`${lang}-${F}-11b-missing-tool-dialog`);
    await press(BTN(re(W.check)), '11b: Check now');
    const t11b = await waitFor(`document.querySelectorAll('#global-toasts .global-toast').length > 0`, 8000);
    ok(!!t11b, `${V} scene 11b: the press refused by its toast`); await shot(`${lang}-${F}-11b-toast`);
    await evalJs(`(() => { const c = ${CLOSE}; if (c) c.click(); return true; })()`); await sleep(400);
    // scene 13: (phone) the sign-in pressed after the refused one STARTS (F6); then the remove — the dialog says only that (F3); the tray's ends (F4)
    const ok13 = await signIn('13');
    ok(!!ok13, `${V} scene 13: «Standin tool»'s sign-in pressed after «Missing tool»'s refused press STARTS (F6)`); await shot(`${lang}-${F}-13-waiting-before-the-remove`);
    await api('DELETE', `/api/connections/${sid}`);
    const gone = await waitFor(`(() => { const d = ${DLG}; return !!d && d.querySelector('.conn-signin-state')?.textContent === ${JSON.stringify(W.removed)} && getComputedStyle(d.querySelector('.conn-signin-vendor')).display === 'none'; })()`, 8000);
    ok(!!gone, `${V} scene 13: the removed dialog says only «${W.removed}» — no vendor's line (F3)`); await shot(`${lang}-${F}-13-dialog-removed`);
    await evalJs(`(() => { const c = ${CLOSE}; if (c) c.click(); return true; })()`); await sleep(400);
    await openTray(); await sleep(600); await shot(`${lang}-${F}-13-tray-after-the-remove`);
    const raw = await evalJs(`(${TRAY}).some((r) => /\\bgone\\b/.test(r.innerText))`);
    ok(raw === false, `${V} scene 13: the tray never says a raw «gone» (F4)`);
    sid = ((await api('POST', '/api/connections', DECL('Standin tool', 'vs-standin-cli'))).j || {}).row?.id;   // a fresh «Standin tool» for the phone's scenes
  }

  // ── scene U5 (row B-2565 U5, lane bl-windows, 主开发 r11263 / r11266): THE BUTTON's COUNT AND THE RESULT. Two conversations wait on
  // «Standin tool» — plants, said: their ids written into the hub's own file while it is stopped (the only writer of waiters is the
  // agent door, which needs a running agent); they do not run on this hub, so the wake cannot judge their grant now — they stay
  // waiting, and the card and the row SAY so. The stand-in tool signs in on the word «approve» (the person's approval, planted). ──
  { await view(false);
    const V = `[shots ${lang} desktop U5]`;
    const left = await navBounded('about:blank', 20000);   // the page leaves the hub BEFORE it stops: no page is left on a stopped hub here
    ok(left.ok, `${V} the page left the hub before it stopped`, left.ok ? undefined : { why: left.why, page: await pageAnswers(), dialogs });
    if (!left.ok) report();
    // ONLY the hub (hubOnly — the restart's own form): a whole stop ends every process whose HOME lies in the root, and this suite's
    // own Chrome has its HOME there — G3 and G4 found the browser gone after a whole stop (every CDP call unanswered, at load ~1)
    await srv.hub.stop({ hubOnly: true });
    const file = path.join(head.wt, 'data', 'connections.json');
    let seeded = false;
    try { const doc = JSON.parse(fs.readFileSync(file, 'utf8')); const r5 = (doc.connections || []).find((x) => x.id === sid); if (r5) { r5.waiters = ['conv-u5-a', 'conv-u5-b']; fs.writeFileSync(file, JSON.stringify(doc, null, 1)); seeded = true; } } catch { }
    ok(seeded, `${V} the plant: two waiting conversations written into the stopped hub's file`);
    const srv5 = await startServer(head);
    fs.mkdirSync(path.join(srv5.home, '.vs-standin'), { recursive: true }); fs.writeFileSync(path.join(srv5.home, '.vs-standin', 'mode'), 'form');
    const went = await navBounded(srv5.origin + '/', 30000);
    ok(went.ok, `${V} the page reached the restarted hub`, went.ok ? undefined : { why: went.why, page: await pageAnswers(), hub: await hubAnswersPage(srv5.origin), dialogs, hubLog: srv5.hub.log().slice(-600) });
    if (!went.ok) report();
    await evalJs(`new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })`);
    await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
    // a new port is a NEW ORIGIN: its storage is empty, so the page came up in English — the run's language again, as the tree's own load
    // does (G5: the zh run's U5 row read in English, the waiting state's zh words never matched)
    await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
    const relang = await navBounded(srv5.origin + '/', 30000);
    ok(relang.ok, `${V} the restarted hub's page in the run's language`, relang.ok ? undefined : { why: relang.why, page: await pageAnswers(), dialogs });
    if (!relang.ok) report();
    await evalJs(`new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })`);
    await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
    await api('PATCH', '/api/settings', { 'connections.cliLogins': true });
    await evalJs(`app.openConnectionSignIn(${JSON.stringify(sid)}); true`); await waitFor(`!!${DLG}`, 8000);
    const COUNT = '/(wakes 2 waiting conversations once approved|唤醒 2 个等待中的对话)/';
    const counted = await waitFor(`!!${BTN(COUNT)}`, 10000);
    ok(!!counted, `${V} the sign-in button carries the money word and its count: «… wakes 2 waiting conversations once approved (starts a turn each)»`, await evalJs(`(() => { const d = ${DLG}; return d ? [...d.querySelectorAll('.conn-signin-acts button')].map((b) => b.textContent.trim()) : null; })()`));
    await shot(`${lang}-desktop-u5-1-button-wakes-two`);
    const pressed = await press(BTN(COUNT), 'U5: the counted press');
    const waiting = pressed.made && await waitFor(`${STATE} === ${JSON.stringify(W.waiting)}`, 15000);
    const fifo = path.join(srv5.home, '.vs-standin', 'word');
    for (let i = 0; i < 100 && !(fs.existsSync(fifo) && fs.statSync(fifo).isFIFO()); i++) await sleep(100);
    if (fs.existsSync(fifo) && fs.statSync(fifo).isFIFO()) fs.writeFileSync(fifo, 'approve\n');
    await evalJs(`(() => { const c = ${CLOSE}; if (c) c.click(); return true; })()`); await sleep(400);
    await evalJs(`app._openConnections(); true`);
    const ROWLINE = `(() => { const e = [...document.querySelectorAll('.connection-last-wake')].find((x) => x.getBoundingClientRect().width > 0); return e ? e.textContent : ''; })()`;
    const stood = await waitFor(`/(still waiting 2|仍在等待 2)/.test(${ROWLINE})`, 20000);
    ok(!!(waiting && stood), `${V} after the approval the result stands on the connection's row: «After the last approval: woken 0, at their next turn 0, still waiting 2.» (the two do not run on this hub)`, await evalJs(ROWLINE));
    await evalJs(`(() => { const e = [...document.querySelectorAll('.connection-last-wake')].find((x) => x.getBoundingClientRect().width > 0); if (e) e.closest('.connection-row, .bnew-row, li, section, div').scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300);   // the owner's picture: the row that holds the result, in view
    await shot(`${lang}-desktop-u5-2-row-after-approval`);
    await evalJs(`(() => { const x = [...document.querySelectorAll('.connections-dialog')].pop(); const w = x && x.closest('.window'); const c = w && w.querySelector('.win-close'); if (c) c.click(); return true; })()`); await sleep(400);
    await openTray(); await sleep(600);
    const said = await evalJs(`(${TRAY}).some((r) => /(not every waiting conversation was woken|并非所有等待中的对话都已唤醒)/.test(r.innerText))`);
    ok(said === true, `${V} the card says not every waiting conversation was woken (open in For you)`);
    await shot(`${lang}-desktop-u5-3-card-not-every-one-woken`);
  }
};
if (SHOTS) { for (const lang of ['en', 'zh']) await shotsTree(lang); }
ok(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 5));
report();
