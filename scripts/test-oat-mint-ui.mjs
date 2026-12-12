#!/usr/bin/env node
// THE MINT IN THE DIALOG, IN CHROME (lane oat-mint-flow, owner 2026-10-13):
// the REAL Manage Agents `_oatDialog` (esbuild of src/lib/manage-agents.js)
// against the REAL mint routes + ORCH (src/server/oat-mint.js) over the FAKE
// claude (scripts/fixtures/oat-mint/fake-claude) and the REAL AccountManager,
// the WS `oat-mint` broadcast to two pages. Legs: press → the link + the code
// field, the dialog STAYS OPEN; a second page shows the same phase live;
// paste a code → 已保存 on both pages → closes itself → reopened: the Active
// line; the zero-copy button (a hub browser profile exists) points the
// profile's tab at the localhost-callback URL; Esc on a running sign-in asks,
// then cancels (the CLI gone); oat-verify F1: nothing proves whose token it is
// ⇒ the pick (the ruling's zh sentence + the rows + 保存 / 不保存), another
// account's sign-in ⇒ 这把 token 属于 …；没有保存; phone 390 fits. PNGs (zh):
// link / code / saved / confirm / mismatch at desk 1100, phone at 390 →
// $OAT_PNG_DIR or the scratch dir.
// lane heavy3-flake-races (the flake of int264 / int268 / int274 / rel277, now
// named): each page RECORDS its dialog's every phase (`__phases`, armed at
// load) — the second page's 已保存 is read off its own record, because the
// dialog closes itself 2 s after saving and a slow screenshot of page A used
// to outlast that (RED CONTROL: the old live look after the self-close);
// §3b THE LATE ANSWER: POST …/code's answer (`minting`) held on the hub until
// the page drew the push of the save, then released — the dialog stays
// 已保存 (mintShowVerdict drops the older snapshot); RED CONTROL: the pre-fix
// guard (an older RUN's echo only), bundled for a third page, draws the late
// answer back over the push.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { fakeClaudeCmd } from './fixtures/oat-mint/fake-wrap.mjs';
import { waitPageList } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 5 (主开发 r11406, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 5 (主开发 r11406, lane bl-ci): the start's own temp folder
// B-1279 slice 5 (主开发 r11406, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-oat-mint-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!CHROME) { console.log('SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})'); process.exit(0); }
const TOKEN = ['sk', '-ant-oat01-UIdummy_'].join('') + 'Zx9Yw8Vu7Ts6'.repeat(7) + '-q';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-oatui-'));
const PNG = process.env.OAT_PNG_DIR || dir;
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const O = require(path.join(REPO, 'src/server/oat-mint.js'));
const express = require(path.join(REPO, 'node_modules/express'));
const { WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));
const WS = require(path.join(REPO, 'node_modules/ws'));
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const am = new AccountManager({ dataDir: path.join(dir, 'data') });
const acct = am.createSubscription({ name: 'Work Max' }).id;
am.createSubscription({ name: 'Home Pro' });
am.setEmail(acct, 'work@example.com');
// what the fake CLI writes into its scratch config at sign-in (the ORCH's F1 proof) — rewritten per leg
const identFile = path.join(dir, 'identity.json');
fs.writeFileSync(identFile, JSON.stringify({ emailAddress: 'work@example.com' }));
const rec = path.join(dir, 'fake.jsonl');
const scratch = path.join(dir, 'mints'); fs.mkdirSync(scratch);
let chrome = null, srv = null, mint = null;
try {
  // ── the page: the real dialog, a WS shim, stubbed hub-browser door ──────
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const entry = `import { installManageAgents } from './manage-agents.js';
class App {}
installManageAgents(App, {});
const app = new App();
const hs = [];
app.ws = { onGlobal(h) { hs.push(h); return () => { const i = hs.indexOf(h); if (i >= 0) hs.splice(i, 1); }; } };
const sock = new WebSocket(location.origin.replace('http', 'ws') + '/ws');
sock.onmessage = (e) => { const m = JSON.parse(e.data); window.__casts.push(m); for (const h of [...hs]) h(m); };
window.__casts = []; window.__browsed = []; window.__refreshes = 0;
window.__phases = []; // [phase, words] per paint of #oat-mint — recorded from the page's load, so nothing shown is missed
new MutationObserver((ms) => { for (const r of ms) if (r.type === 'attributes' && r.target.id === 'oat-mint') window.__phases.push([r.target.dataset.phase, r.target.textContent]); }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-phase'] });
window.__answers = 0; // mint answers the dialog has CONSUMED (counted a task after its own await of the body)
const fetch0 = window.fetch;
window.fetch = async (...a) => { const r = await fetch0(...a); if (String(a[0]).includes('/oat/mint')) { const j0 = r.json.bind(r); r.json = () => j0().finally(() => setTimeout(() => { window.__answers++; }, 0)); } return r; };
app.browseYourself = (pid, o) => { window.__browsed.push({ pid, label: o && o.label }); return null; };
window.openOat = async () => { const a = await (await fetch('/api/test/account')).json(); app._oatDialog(a.id, a, () => { window.__refreshes++; }); };
window.wsReady = () => sock.readyState === 1;`;
  await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'oat-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'www/oat.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
  // the RED control's page: the dialog with the PRE-FIX guard (an older run's echo only — a late answer of the same run drew)
  const NEW_GUARD = "if (m && mintShowVerdict(mint, m) !== 'show') return;";
  const preFix = { name: 'pre-fix-guard', setup(b) { b.onLoad({ filter: /manage-agents\.js$/ }, (a) => { const src = fs.readFileSync(a.path, 'utf8'); if (!src.includes(NEW_GUARD)) throw new Error('the guard line moved: ' + NEW_GUARD); return { contents: src.replace(NEW_GUARD, 'if (m && mint && m.id !== mint.id && live() && m.startedAt < mint.startedAt) return;'), loader: 'js' }; }); } };
  await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'oat-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'www/oat-prefix.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion, preFix] });
  fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'www/style.css'));
  fs.writeFileSync(path.join(dir, 'www/index.html'), '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><script>localStorage.setItem("vibespace.lang","zh")</' + 'script><script src="/oat.js"></' + 'script></body></html>');
  fs.writeFileSync(path.join(dir, 'www/prefix.html'), fs.readFileSync(path.join(dir, 'www/index.html'), 'utf8').replace('/oat.js', '/oat-prefix.js'));
  // ── the hub: real routes + ORCH over the fake CLI; browser door stubbed ──
  const app = express(); app.use(express.json());
  const navs = [];
  srv = http.createServer(app);
  const wss = new WebSocketServer({ server: srv, path: '/ws' });
  const broadcastAll = (m) => { const j = JSON.stringify(m); for (const c of wss.clients) { try { c.send(j); } catch { } } };
  mint = O.create({ accounts: am, claudeCmd: fakeClaudeCmd(dir, { TOKEN, RECORD: rec, IDENTITY_FILE: identFile }), env: process.env, tmpRoot: scratch, broadcastAll, log: () => { } });
  // lane heavy3-flake-races: the late answer made deterministic — while `hold.on`, POST …/code's answer waits here
  const hold = { on: false, held: [] };
  app.use((req, res, next) => { if (hold.on && req.method === 'POST' && /\/oat\/mint\/[^/]+\/code$/.test(req.path)) { const json = res.json.bind(res); res.json = (b) => { hold.held.push(() => json(b)); return res; }; } next(); });
  const release = () => { hold.on = false; for (const f of hold.held.splice(0)) f(); };
  O.registerMintRoutes(app, { mint, isAgentBearer: (req) => /^Bearer\s+(vsst_|jbt_)/i.test(String(req.headers.authorization || '')) });
  app.get('/api/test/account', (req, res) => { const a = am.get(acct); res.json({ id: acct, name: a.name, oat: !!a.oatEnc, oatDaysLeft: a.oatEnc ? 365 : null }); });
  app.get('/api/browser/profiles', (req, res) => res.json([{ id: 'bp-ab12', label: 'Personal' }]));
  app.post('/api/browser/profiles/:id/browse', (req, res) => res.json({ ok: true, profileId: req.params.id, key: 'hu-ab12', how: 'open', fresh: 'f1' }));
  app.post('/api/browser/browse/:key/navigate', (req, res) => { navs.push({ key: req.params.key, url: req.body && req.body.url }); res.json({ ok: true }); });
  app.use(express.static(path.join(dir, 'www')));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const ORIGIN = 'http://127.0.0.1:' + srv.address().port;
  // ── chrome: scratch profile, private HOME + XDG_RUNTIME_DIR, headless ────
  const CDP_PORT = await freePort();
  const home = path.join(dir, 'home'), xdg = path.join(dir, 'xdg'); fs.mkdirSync(home); fs.mkdirSync(xdg, { mode: 0o700 });
  // B-1279 slice 5 (主开发 r11406, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder; the scrub drops
  // the session names (DISPLAY, WAYLAND_DISPLAY, the bus), so the suite's own deletes went. Still carried after it:
  // HOME (its own home in its folder) and XDG_RUNTIME_DIR (its own runtime folder, 0700 — the scrub drops the session's)
  const env = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home, XDG_RUNTIME_DIR: xdg };
  chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=1100,820', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env });
  const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
  // THE PAGE IN FRONT (主开发 r1101, 2026-11-21 — the release mirror of 2.369.414, run 44886765836: A.shot('code.png') timed out
  // at 30 s: page A had been a BACKGROUND tab since page B was opened with /json/new, and a picture waits for a frame of its
  // page). `front` is the page in front; toFront() brings a page there; a picture brings ITS page to the front first (bounded,
  // one retry said by name) and hands the front back to the page that had it, so every other leg runs as it did.
  let front = null;
  const toFront = async (P) => { await P.cdp('Page.bringToFront'); front = P; await sleep(150); };
  let list = null;
  list = await waitPageList(CDP_PORT, { polls: 80, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
  if (!list) throw new Error('chrome never came up on the devtools port');
  const connect = async (target, page = '/') => {
    const sock = new WS(target.webSocketDebuggerUrl);
    await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
    let seq = 0; const pend = new Map(); const errors = [];
    sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
    const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
    const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
    const waitFor = async (e, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(e)) return true; await sleep(60); } return false; };
    await cdp('Page.enable'); await cdp('Runtime.enable');
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 820, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: ORIGIN + page });
    await waitFor('typeof window.openOat === "function" && window.wsReady()');
    const shot = async (file) => {
      const was = front;
      for (let i = 0; i < 2; i++) {
        await toFront(me);
        try {
          const s = await race(cdp('Page.captureScreenshot', { format: 'png' }), 10000, `the picture ${file}`);
          fs.writeFileSync(path.join(PNG, file), Buffer.from(s.data, 'base64'));
          if (i) console.log(`    (the picture ${file} came on its one retry)`);
          break;
        } catch (e) {
          if (i) throw new Error(`the picture ${file} did not come twice, its page brought to the front each time — ${e.message}`);
          console.log(`    (the picture ${file}: ${e.message} — once more, its page brought to the front again)`);
        }
      }
      if (was && was !== me) await toFront(was);
    };
    const me = { cdp, ev, waitFor, shot, errors, close: () => sock.close() };
    return me;
  };
  const tB = await (await fetch('http://127.0.0.1:' + CDP_PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  const A = await connect(list.find((t) => t.type === 'page'));
  const B = await connect(tB);
  front = B;   // /json/new opened B in front: A is the background tab (the placement's read, and the hosted red's own shape)
  const phase = (P) => P.ev('document.querySelector("#oat-mint")?.dataset.phase || null');
  // 主开发 r10246 (hotfix 438's hosted run, heavy 4 of 7, its first try: «Cannot read properties of null (reading 'click')» at §3's
  // Send): A PRESS WAITS ON THE THING IT PRESSES — the control drawn and enabled — and presses it in the same look. A control that
  // never comes is a red BY NAME with the dialog's phase and the page's own record of every phase it drew; never a sleep, never a
  // blind click on a node the page has not drawn yet
  const press = async (P, sel, ms = 10000) => {
    const q = JSON.stringify(sel);
    const drawn = await P.waitFor(`(() => { const b = document.querySelector(${q}); return !!b && !b.disabled; })()`, ms);
    if (!drawn) throw new Error(`the press on ${sel} found nothing to press within ${ms} ms — the dialog's phase ${await P.ev('document.querySelector("#oat-mint")?.dataset.phase || null')}, the phases it drew ${JSON.stringify(await P.ev('window.__phases.map(([p]) => p)'))}`);
    const done = await P.ev(`(() => { const b = document.querySelector(${q}); if (!b || b.disabled) return false; b.click(); return true; })()`);
    if (!done) throw new Error(`the press on ${sel}: drawn, then gone before the press`);
  };
  const fakeFacts = () => (fs.existsSync(rec) ? fs.readFileSync(rec, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

  console.log('§1 press → the link, the dialog stays open (zh, desk 1100)');
  await A.ev('openOat()');
  ok(verdictOf(await A.waitFor('document.querySelector("#oat-run")?.textContent === "开始：在浏览器里登录"')), 'the start button reads 开始：在浏览器里登录');
  await press(A, '#oat-run');
  ok(verdictOf(await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code"')), 'phase waiting-code reached', await phase(A));
  ok(verdictOf(await A.ev('!!document.querySelector("#oat-dialog")')), 'the dialog is STILL OPEN (no terminal, no close)');
  const href = await A.ev('document.querySelector("#oat-open")?.href');
  ok(gateOf(/^https:\/\/claude\.example\/cai\/oauth\/authorize\?/.test(href || '')) && verdictOf(await A.ev('document.querySelector("#oat-open").target === "_blank"')), 'the sign-in link opens the CLI\'s URL in a new tab', href);
  ok(await A.ev('document.querySelector(".oat-who")?.textContent') === '请以“Work Max”身份登录', 'the bold who-line: 请以“Work Max”身份登录');
  ok(await A.ev('document.querySelector("label.oat-code-label")?.textContent') === '如果页面给了你一串登录码，粘到这里', 'the code field: 如果页面给了你一串登录码，粘到这里');
  ok(verdictOf(await A.waitFor('!document.querySelector("#oat-hub-row")?.hidden && /Personal/.test(document.querySelector("#oat-hub-row").textContent)')), 'a hub browser profile exists ⇒ 在 VibeSpace 的浏览器里登录, naming the profile');
  ok(verdictOf(await A.ev('!document.querySelector(".oat-manual").open')), 'the manual paste is collapsed (另一种方式)');
  await A.shot('link.png');

  console.log('§2 a second page follows the same mint');
  await B.ev('openOat()');
  ok(verdictOf(await B.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code"')), 'a dialog opened on another page shows the LIVE phase (waiting-code)', await phase(B));

  console.log('§3 paste the code → 已保存 → the Active line');
  await A.ev('(() => { const i = document.querySelector("#oat-code"); i.value = "fakecode123#FAKESTATE"; i.dispatchEvent(new Event("input")); })()');
  await A.shot('code.png');
  await B.ev('window.__phases.length = 0');
  // RED CONTROL (r10246): the Send drawn a beat late (taken out of its row and put back 400 ms later, its own handler kept) — the
  // release's blind click finds nothing there (the hosted first try's TypeError); the press waits for it and presses it
  const blind = await A.ev('(() => { const b = document.querySelector("#oat-send"); const row = b.parentNode, next = b.nextSibling; b.remove(); setTimeout(() => row.insertBefore(b, next), 400); try { document.querySelector("#oat-send").click(); return "clicked"; } catch (e) { return String(e && e.message); } })()');
  ok(gateOf(/reading 'click'/.test(blind)), 'RED CONTROL: the release\'s blind click on a Send drawn a beat late throws the hosted first try\'s TypeError', blind);
  await press(A, '#oat-send');
  ok(verdictOf(await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "saved"')), 'phase saved (the press waited for the Send it pressed)', await phase(A));
  ok(await A.ev('document.querySelector(".oat-saved")?.textContent') === '✓ 已保存 · 有效 1 年', 'the words: ✓ 已保存 · 有效 1 年');
  await A.shot('saved.png');
  // B's own paints, recorded since before the send: its dialog closes itself 2 s after 已保存, and A's screenshot just
  // above can take longer than that on a loaded runner (the mirror's red) — the record keeps what B showed
  ok(verdictOf(await B.waitFor('window.__phases.some(([p, w]) => p === "saved" && w.includes("已保存"))')), 'the second page shows 已保存 too (WS oat-mint)', await B.ev('window.__phases'));
  ok(gateOf(await B.waitFor('!document.querySelector("#oat-dialog")', 4000)) && !(await B.ev('document.querySelector("#oat-mint")?.dataset.phase === "saved"')) && verdictOf((await B.ev('window.__phases')).some(([p]) => p === 'saved')),
    'RED CONTROL (the old wait): looked at once its dialog closed itself, the second page no longer says 已保存 — only the record armed before the send holds it');
  ok(am.getOat(acct) === TOKEN, 'the token is in the store');
  ok(verdictOf(fakeFacts().some((f) => f.code === 'fakecode123#FAKESTATE')), 'the code reached the CLI');
  ok(await A.ev('window.__refreshes') >= 1, 'the roster refresh ran');
  ok(verdictOf(await A.waitFor('!document.querySelector("#oat-dialog")', 4000)), 'the dialog closed itself (2 s)');
  const casts = JSON.stringify(await A.ev('window.__casts'));
  ok(!casts.includes(TOKEN.slice(13, 40)) && !(await A.ev('document.documentElement.outerHTML')).includes(TOKEN.slice(13, 40)), 'the token never reached the page (WS frames + DOM)');
  await A.ev('openOat()');
  ok(verdictOf(await A.waitFor('/365/.test(document.querySelector("#oat-active")?.textContent || "")')), 'reopened: the Active line (365 days)', await A.ev('document.querySelector("#oat-active")?.textContent'));
  await A.ev('document.querySelector("#oat-dialog .dialog-close")?.click()');

  console.log('§3b the late answer: POST …/code answers AFTER the push of the save (held on the hub)');
  const lateAnswer = async (P) => {
    am.clearOat(acct);
    await P.ev('openOat()'); await P.waitFor('!!document.querySelector("#oat-run")');
    await press(P, '#oat-run');
    const waiting = await P.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code"');
    hold.on = true;
    await P.ev('(() => { window.__phases.length = 0; window.__answers = 0; const i = document.querySelector("#oat-code"); i.value = "latecode#S0"; i.dispatchEvent(new Event("input")); })()');
    await press(P, '#oat-send');
    const pushed = await P.waitFor('window.__phases.some(([p]) => p === "saved")'); // the push of the save, drawn first
    const held = hold.held.length;
    release();
    const consumed = await P.waitFor('window.__answers >= 1'); // the dialog has read the late answer (a task after its await)
    const seq = (await P.ev('window.__phases')).map(([p]) => p);
    await P.waitFor('!document.querySelector("#oat-dialog")', 4000);
    return { waiting, pushed, held, consumed, seq, stored: am.getOat(acct) === TOKEN };
  };
  const late = await lateAnswer(A);
  ok(gateOf(late.waiting) && gateOf(late.pushed) && late.held === 1 && gateOf(late.consumed) && gateOf(late.stored) && late.seq[late.seq.length - 1] === 'saved' && !late.seq.slice(late.seq.indexOf('saved')).includes('minting'),
    'the late answer (minting, an older revision) never repaints over the push: the dialog stays 已保存 (mintShowVerdict → stale)', late);
  const tC = await (await fetch('http://127.0.0.1:' + CDP_PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  const C = await connect(tC, '/prefix.html');
  const lateC = await lateAnswer(C);
  ok(gateOf(lateC.waiting) && gateOf(lateC.pushed) && lateC.held === 1 && gateOf(lateC.consumed) && verdictOf(lateC.seq.slice(lateC.seq.indexOf('saved')).includes('minting')),
    'RED CONTROL: the pre-fix guard (an older run\'s echo only) draws the late answer back over the push — 已保存 → minting', lateC);
  C.close();

  console.log('§4 zero-copy: the hub browser profile');
  await A.ev('openOat()'); await A.waitFor('!!document.querySelector("#oat-run")');
  await press(A, '#oat-run');
  await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code" && !document.querySelector("#oat-hub-row").hidden');
  await press(A, '#oat-hub');
  await A.waitFor('window.__browsed.length > 0');
  const live = mint.forAccount(acct);
  ok(navs.length === 1 && navs[0].key === 'hu-ab12' && navs[0].url === live.localUrl && verdictOf(/redirect_uri=http%3A%2F%2Flocalhost/.test(live.localUrl)), 'the profile\'s tab is pointed at the $BROWSER URL (localhost callback on the hub)', navs);
  ok((await A.ev('window.__browsed'))[0]?.pid === 'bp-ab12', 'the live view of that profile opens');

  console.log('§5 Esc on a running sign-in asks, then cancels');
  const pid = fakeFacts().filter((f) => !f.code).pop().pid;
  await A.ev('document.querySelector("#oat-dialog").closest(".modal-overlay, .dialog-overlay")?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })) ?? document.querySelector("#oat-dialog").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
  ok(verdictOf(await A.waitFor('[...document.querySelectorAll(".btn-create.danger")].some((b) => !b.closest("#oat-dialog"))')), 'Esc asks first (取消登录？)');
  ok(mint.forAccount(acct).phase === 'waiting-code', '… nothing cancelled before the answer');
  await A.ev('[...document.querySelectorAll(".btn-create.danger")].filter((b) => !b.closest("#oat-dialog")).pop().click()');
  ok(verdictOf(await A.waitFor('!document.querySelector("#oat-dialog")')), 'confirmed → the dialog closes');
  await sleep(300);
  let alive = true; try { process.kill(pid, 0); } catch { alive = false; }
  ok(mint.forAccount(acct).phase === 'cancelled' && !alive, 'the mint is cancelled and the CLI is gone', { phase: mint.forAccount(acct).phase, alive });

  console.log('§5b whose token: the pick, then another account\'s sign-in refused (oat-verify F1)');
  const mintTo = async (codeVal) => {
    await A.ev('openOat()'); await A.waitFor('!!document.querySelector("#oat-run")');
    await press(A, '#oat-run');
    await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code"');
    await A.ev(`(() => { const i = document.querySelector("#oat-code"); i.value = ${JSON.stringify(codeVal)}; i.dispatchEvent(new Event("input")); })()`);
    await press(A, '#oat-send');
  };
  am.clearOat(acct);
  fs.writeFileSync(identFile, ''); // CLI 2.1.296: setup-token leaves no identity
  await mintTo('pickcode#S1');
  ok(verdictOf(await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "confirm"')), 'no proof ⇒ phase confirm (nothing saved)', await phase(A));
  ok(await A.ev('document.querySelector(".oat-confirm-q")?.textContent') === 'CLI 的 setup-token 不记录登录的是哪个账号，无法自动核对。你刚在浏览器里登录的是哪个账号？', 'the ruling\'s sentence: CLI 的 setup-token 不记录登录的是哪个账号…');
  const opts = await A.ev('[...document.querySelectorAll("#oat-pick option")].map((o) => [o.textContent, o.selected])');
  ok(JSON.stringify(opts) === JSON.stringify([['Work Max', true], ['Home Pro', false]]), 'the picker lists the subscription rows, the dialog\'s row preselected', opts);
  ok(await A.ev('document.querySelector("#oat-keep")?.textContent') === '保存' && await A.ev('document.querySelector("#oat-drop")?.textContent') === '不保存' && !am.getOat(acct), '保存 / 不保存; nothing stored before the answer');
  ok(!(await A.ev('document.documentElement.outerHTML')).includes(TOKEN.slice(13, 40)), 'the held token is not on the page');
  await toFront(A);
  await A.shot('confirm.png');
  await press(A, '#oat-keep');
  ok(gateOf(await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "saved"')) && am.getOat(acct) === TOKEN, '保存 ⇒ saved under the picked row');
  await A.waitFor('!document.querySelector("#oat-dialog")', 4000);
  am.clearOat(acct);
  fs.writeFileSync(identFile, JSON.stringify({ emailAddress: 'someone-else@example.com' }));
  await mintTo('othercode#S2');
  ok(verdictOf(await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "failed"')), "another account's sign-in ⇒ failed", await phase(A));
  ok(await A.ev('document.querySelector(".oat-failed")?.textContent') === '这把 token 属于 someone-else@example.com，不是 Work Max；没有保存' && !am.getOat(acct), 'the words: 这把 token 属于 someone-else@example.com，不是 Work Max；没有保存 — nothing stored', await A.ev('document.querySelector(".oat-failed")?.textContent'));
  await A.shot('mismatch.png');
  await A.ev('document.querySelector("#oat-dialog .dialog-close")?.click()');
  fs.writeFileSync(identFile, JSON.stringify({ emailAddress: 'work@example.com' }));

  console.log('§6 phone 390');
  await A.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(300);
  await A.ev('openOat()'); await A.waitFor('!!document.querySelector("#oat-run")');
  await press(A, '#oat-run');
  await A.waitFor('document.querySelector("#oat-mint")?.dataset.phase === "waiting-code"');
  const fit = await A.ev('(() => { const d = document.querySelector("#oat-dialog").getBoundingClientRect(); const s = document.querySelector("#oat-send").getBoundingClientRect(); return { vw: innerWidth, left: d.left, right: d.right, sw: document.documentElement.scrollWidth, sendRight: s.right }; })()');
  ok(fit.vw === 390 && fit.left >= 0 && fit.right <= 390 && fit.sw <= 390 && fit.sendRight <= 390, 'the dialog fits 390 (no sideways scroll; Send on screen)', fit);
  await A.shot('phone.png');
  ok(A.errors.length === 0 && B.errors.length === 0, 'no page exceptions', [...A.errors, ...B.errors]);
  A.close(); B.close();
} catch (e) { fail++; console.log('  ✗ ' + (e && e.stack || e)); }
finally {
  try { mint && mint.stopAll(); } catch { }
  try { chrome && chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.close(); } catch { }
  await sleep(200);
  ok(fs.readdirSync(scratch).length === 0, 'every mint\'s scratch dir is gone');
  console.log('PNGs: ' + PNG);
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`\ntest-oat-mint-ui: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
