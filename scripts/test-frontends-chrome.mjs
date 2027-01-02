#!/usr/bin/env node
// ROW B-3dc8 P2 U2a + U2b — «PAIRED FRONTENDS…» ON A REAL HUB WITH A REAL CHROME (lane bl-tests-chrome, 主开发 r8764 / r8782: U2a is
// taken after the coordinator's look at its pictures — en and zh: the list, the add dialog, a row at its limit, a revoked row, «could
// not be read»; U2b: a stand-in frontend on another origin pairs and the card page is compared and pressed).
// HEAVY: a plain copy of this checkout (its bundle built here by esbuild) booted as a scratch hub with NO sign-in, its data folder
// planted with three frontends (data/frontends.json: «Notes» pinned from a web page's origin, «Phone» pinned with no origin, «Old
// tablet» revoked two hours ago). Headless Chrome over raw CDP, in en and in zh:
//   ① the dialog opened by the app's opener (the door «Paired frontends…» of the Settings row runs it — its census: test-needs-doors)
//   ② THE LIST: each name in quotes as TEXT, the origin as its browser stated it or «not a web page», the KEY WORDS, pinned / revoked,
//      the request line — no public key's bytes anywhere in the page
//   ③ A ROW AT ITS LIMIT: the request count is U3's (its door feeds it); here the list's answer is PLANTED in the page (the one
//      count set to its limit, said so) and the row says «at its limit until …»
//   ④ «Revoke» on «Phone» ⇒ the REAL revoke: the row reads revoked, and the hub's own list says so
//   ⑤ THE ADD DIALOG: the switch turned on (PATCH /api/settings from the page), «Add a frontend» ⇒ the REAL word (two groups of
//      five), when it ends, «no public address is set», and the hub's list carries no word
//   ⑥ «COULD NOT BE READ»: the list's answer PLANTED as the held store answers (the hold's own words), the dialog says so, no act
//   ②b 主开发 r8901 (1): a REFUSED press (Rename with no name) keeps its answer on its row through the list's own redraw (a new row
//      node, the same words) — red twin: the dialog opened afresh has no answer to show; a list read that FAILED (the read dropped,
//      planted) is said «could not be read», never «No frontend is paired» — red twin: an empty list read says exactly that
//   U2b — A STAND-IN FRONTEND (scripts/fixtures/frontend-standin.html, served by this suite, never shipped) on a SECOND ORIGIN: once
//   another SITE (http://fe.localhost:<port>, a secure context Chrome resolves to this machine) and once the same site on another port
//   (http://127.0.0.1:<port>). It makes its OWN Ed25519 key in WebCrypto (not extractable, kept in its origin's IndexedDB), computes its
//   key words with its OWN code, and asks the pair door with credentials omitted:
//   ⑦ pending, the hub's answer carrying the page's own key words; MEASURED (the plan check's list): Ed25519 in WebCrypto and IndexedDB,
//      the preflight, what a page can read of a failed fetch, a credentialed request (the hub's Lax cookie rides it from the same site
//      only, and neither page can read the answer: the door never answers credentials)
//   ⑧ the person's dialog lists the request with the LINK «Compare the key and decide» (no pin button in the app); ONE For-you pointer
//   ⑨ THE CARD PAGE (en): the key words LARGE = the stand-in's own, what it reads (one sentence, no tick: r8798), its limit; «Pin this key»
//      ⇒ «Pinned: …», the hub's row with its own id; in zh, «Refuse» ⇒ «已拒绝 — 没有固定任何密钥。»
//   ⑩ the stand-in again (its key read back from IndexedDB): its signed status read answers pinned with the hub's id; MEASURED: the card
//      page opened from another site's page is cut from its opener (Cross-Origin-Opener-Policy same-origin); the refused one hears gone
//   ⑪ a frontend that is no web page (this suite's own node code): pending, «not a web page: no origin»
//   ⑭b U3 follow (主开发 r9143 must 2): the hub stopped and the SAME tree started again WITH a sign-in password — the Lock toast there:
//      the count read before the lock, the page signed out at once (no press offered on a page that cannot keep it), its words carried
//      to the first load after the person signs in again, said there WITH the press that opens the list
// PICTURES ($VS_UI_SHOTS_DIR, else none): frontends-list-{en,zh}.png, frontends-at-limit-{en,zh}.png, frontends-revoked-{en,zh}.png,
// frontends-add-{en,zh}.png, frontends-unread-{en,zh}.png, frontends-refused-kept-{en,zh}.png, frontends-not-read-{en,zh}.png; U2b:
// frontends-standin-pending.png, frontends-request-{en,zh}.png, frontends-card-{en,zh}.png, frontends-card-pinned-en.png,
// frontends-card-refused-zh.png, frontends-standin-pinned.png; U3: frontends-standin-reads.png (⑬ the read verbs after the pin),
// frontends-lock-toast-{en,zh}.png (⑭ the Lock toast: how many keep working, one press to the list); the U3 follow (⑭b, a hub WITH a
// sign-in): frontends-lock-signin-landed-en.png, frontends-lock-signin-after-en.png, frontends-lock-signin-list-en.png (no picture AT the
// press: r9991, a picture asked as the page leaves is never taken inside the landing's wait)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, chromeNames } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker, gateOf } from './lib/check.mjs';
import { buildClientBundle } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-frontends-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT, SP, DEAD] = await freePorts(4);   // the hub, Chrome's CDP, the stand-in frontend's server, an address nobody answers
const root = mintRoot('frontends-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
for (const d of [HOME, PROFILE, chromeHome]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const check = (n, c, e) => ok(c, n, e);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const PNG_DIR = process.env.VS_UI_SHOTS_DIR || null;

// ── THE TREE: a worktree of this checkout, its bundle built here; its data folder planted with three frontends ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });   // the product's own build (scripts/client-bundle.mjs)
const NOW = Date.now();
const FK = require(path.join(repo, 'src/frontend-key.js'));
const VEC = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/frontend-key-vectors.json'), 'utf8')).vectors;   // the published keys: their key words known
const ROWS = [
  { id: 'fe-0a1b2c3d4e5f', pub: VEC[0].pub, state: 'pinned', name: 'Notes', origin: 'https://notes.example', pinnedAt: NOW - 3 * 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 60, lastSeen: Math.floor((NOW - 120000) / 60000) * 60000 },
  { id: 'fe-1a2b3c4d5e6f', pub: VEC[2].pub, state: 'pinned', name: 'Phone', origin: null, pinnedAt: NOW - 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 30, lastSeen: null },
  { id: 'fe-2a3b4c5d6e7f', pub: VEC[2].pub, state: 'revoked', name: 'Old tablet', origin: 'https://tablet.example', pinnedAt: NOW - 20 * 86400000, pinnedBy: '0123456789ab', gen: 1, limitPerMinute: 60, revokedAt: NOW - 7200000, lastSeen: null },
];
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data/frontends.json'), J({ v: 1, frontends: ROWS }), { mode: 0o600 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, chromeNames({ map: { 'fe.localhost': '127.0.0.1' } }) /* the stand-in frontend's other SITE: the names rule's own map (B-9dd0) */, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1100,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-frontends-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
if (!target) { ok(false, 'boot: a chrome page target'); report(); }
const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(), events = [], docs = [];   // docs (r9505): every Document request the page made, uncapped — a landing is judged by its own request
// 主开发 r9855 (THE PRINT for ⑭b's hosted red): the page's own /ws connections as the browser saw them (made, its handshake's status, a
// close frame, closed, an error) and every read of the home route (its status, or how it failed), each with the instant this suite
// heard it — printed after ⑭b's press, never judged. Bounded at 2000 each
const socks = [], homes = new Map();
const sockNote = (m) => {
  const p = m.params || {}, at = Date.now(), ts = p.timestamp;   // r9862 (3): the protocol's own instant
  if (m.method === 'Network.webSocketCreated') { if (/\/ws(\?|$)/.test(String(p.url || '')) && socks.length < 2000) socks.push({ at, id: p.requestId, ev: 'made' }); return; }
  if (!socks.some((x) => x.id === p.requestId) || socks.length >= 2000) return;
  if (m.method === 'Network.webSocketHandshakeResponseReceived') socks.push({ at, id: p.requestId, ev: 'handshake', status: p.response && p.response.status });
  else if (m.method === 'Network.webSocketFrameReceived' && p.response && p.response.opcode === 8) socks.push({ at, id: p.requestId, ev: 'close frame', said: String(p.response.payloadData || '').slice(0, 80) });
  else if (m.method === 'Network.webSocketClosed') socks.push({ at, ts, id: p.requestId, ev: 'closed' });
  else if (m.method === 'Network.webSocketFrameError') socks.push({ at, id: p.requestId, ev: 'error', said: String(p.errorMessage || '').slice(0, 80) });
};
const homeNote = (m) => {
  const p = m.params || {};
  if (m.method === 'Network.requestWillBeSent') { try { if (new URL(p.request.url).pathname === '/api/home' && homes.size < 2000) homes.set(p.requestId, { at: Date.now(), status: null, failed: null, answeredAt: null }); } catch { } return; }
  const h = homes.get(p.requestId); if (!h) return;
  if (m.method === 'Network.responseReceived') { h.status = p.response && p.response.status; h.answeredAt = Date.now(); }
  else if (m.method === 'Network.loadingFailed') { h.failed = String(p.errorText || 'failed').slice(0, 60); h.answeredAt = Date.now(); }
};
// 主开发 r9861: the page's own HOLDS on a navigation, heard on this suite's socket with no change to the page (Page is enabled below):
// a dialog opening (its kind and words, cut to 80) and each navigation asked, scheduled, cleared, started or committed on a frame
const pageHolds = [];
const holdNote = (m) => {
  const p = m.params || {}, at = Date.now(), ts = p.timestamp;   // r9862 (3): the protocol's own instant where the event has one
  if (pageHolds.length >= 2000) return;
  if (m.method === 'Page.javascriptDialogOpening') pageHolds.push({ at, ts, ev: 'dialog', kind: p.type, said: String(p.message || '').slice(0, 80) });
  else if (m.method === 'Page.frameRequestedNavigation') pageHolds.push({ at, ev: 'navigation asked', frame: String(p.frameId || '').slice(0, 8), reason: p.reason, url: String(p.url || '').slice(-60) });
  else if (m.method === 'Page.frameScheduledNavigation') pageHolds.push({ at, ev: 'navigation scheduled', frame: String(p.frameId || '').slice(0, 8), reason: p.reason, delay: p.delay, url: String(p.url || '').slice(-60) });
  else if (m.method === 'Page.frameClearedScheduledNavigation') pageHolds.push({ at, ev: 'scheduled navigation cleared', frame: String(p.frameId || '').slice(0, 8) });
  else if (m.method === 'Page.frameStartedNavigating') pageHolds.push({ at, ev: 'navigation started', frame: String(p.frameId || '').slice(0, 8), kind: p.navigationType, url: String(p.url || '').slice(-60) });
  else if (m.method === 'Page.frameNavigated' && p.frame && !p.frame.parentId) pageHolds.push({ at, ev: 'committed', url: String(p.frame.url || '').slice(-60) });
};
ws.on('message', (d) => { const m = JSON.parse(d); if (m.method && m.method.startsWith('Page.')) holdNote(m); });   // r9861
// 主开发 r9862 (3): a crash of the page's target and every exception thrown in the page, each with the suite's instant and the protocol's
const pageFaults = [];
ws.on('message', (d) => { const m = JSON.parse(d); const p = m.params || {}; if (pageFaults.length >= 400) return;
  if (m.method === 'Inspector.targetCrashed') pageFaults.push({ at: Date.now(), ev: 'the target crashed' });
  else if (m.method === 'Inspector.detached') pageFaults.push({ at: Date.now(), ev: 'the inspector detached', said: String(p.reason || '').slice(0, 80) });
  else if (m.method === 'Runtime.exceptionThrown') { const x = p.exceptionDetails || {}; pageFaults.push({ at: Date.now(), ts: p.timestamp, ev: 'an exception in the page', said: String((x.exception && x.exception.description) || x.text || '').split('\n')[0].slice(0, 80) }); }
});
ws.on('message', (d) => { const m = JSON.parse(d); if (m.method && m.method.startsWith('Network.webSocket')) sockNote(m); if (m.method === 'Network.requestWillBeSent' || m.method === 'Network.responseReceived' || m.method === 'Network.loadingFailed') homeNote(m); });   // r9855
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && m.method.startsWith('Network.requestWillBeSent')) { if (m.method === 'Network.requestWillBeSent' && m.params && m.params.type === 'Document') docs.push(m); if (events.length < 5000) events.push(m); } });
// every ask BOUNDED (U3 follow: a CDP socket that closed under an ask left the suite waiting 300 s, gate 67dcfe3e9) — an answer, or
// the bound's own words; a closed socket answers every ask still out at once
const lostReads = { n: 0 };   // r9505's red: the next N evaluates go unanswered on purpose (answered only at their own bound, as the hosted run's was)
const lostShots = { n: 0 };   // r9991's red: the next N picture asks go unanswered on purpose (answered only at their own bound: a picture asked as the page leaves)
const cdp = (method, params = {}, ms = 30000) => new Promise((res) => {
  if (method === 'Runtime.evaluate' && lostReads.n > 0) { lostReads.n--; setTimeout(() => res({ error: { message: `${method}: no answer in ${ms} ms (a read lost on purpose: the red's stand-in)` } }), ms); return; }
  if (method === 'Page.captureScreenshot' && lostShots.n > 0) { lostShots.n--; setTimeout(() => res({ error: { message: `${method}: no answer in ${ms} ms (a picture lost on purpose: the red's stand-in)` } }), ms); return; }
  const id = ++seq; const t = setTimeout(() => { if (pend.delete(id)) res({ error: { message: `${method}: no answer in ${ms} ms` } }); }, ms);
  pend.set(id, (m) => { clearTimeout(t); res(m); });
  try { ws.send(JSON.stringify({ id, method, params })); } catch (e) { pend.delete(id); clearTimeout(t); res({ error: { message: `${method}: ${e && e.message}` } }); }
});
ws.on('close', () => { for (const [id, f] of [...pend]) { pend.delete(id); f({ error: { message: 'the CDP socket closed' } }); } });
const evb = async (expr, ms = 30000) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, ms); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : null; };
const ev = (expr) => evb(expr);
// r9505 (主开发, the release's hosted red of ⑭b): A READ ACROSS A PAGE THAT LEAVES IS BOUNDED SHORT AND ASKED AGAIN. An evaluate sent as the
// page navigates can go unanswered (its context torn down under it); with cdp()'s 30 s one outlasted the 20 s landing window (85157 ms red
// against 53758 green: one whole bound). Every poll that waits across a navigation reads through evq — 2 s, then asked again by its loop,
// whose own window is only the outer guard
const EVQ_MS = 2000;
const evq = (expr) => evb(expr, EVQ_MS);
/** the first Document request for `path` the page made since `mark` → its time after `t0` by the browser's own clock (ms), or null */
const docAt = (mark, p, t0) => { const m = docs.slice(mark).find((x) => { try { return new URL(x.params.request.url).pathname === p; } catch { return false; } }); return m ? Math.round(m.params.wallTime * 1000) - t0 : null; };
const until = async (fn, ms = 15000, step = 150) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };
// r9991: a picture SAYS how it ended ('taken', 'no folder', or the ask's own words), bounded by its caller when the caller asks
const shot = async (name, ms = 30000) => { if (!PNG_DIR) return 'no folder'; try { fs.mkdirSync(PNG_DIR, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }, ms); if (!r.result || !r.result.data) return `no picture: ${(r.error && r.error.message) || 'no data'}`; fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); return 'taken'; } catch (e) { return `no picture: ${e && e.message}`; } };
const hubList = async () => (await fetch(hub.url('/api/frontends'), { headers: { 'sec-fetch-site': 'same-origin' } })).text();
let langScript = null, onboarded = false;
async function openPage(lang) {
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  const r = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
  langScript = r.result && r.result.identifier;
  if (!onboarded) { await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); onboarded = true; }   // every chrome suite pre-sets vs-onboarded before its navigate
  await cdp('Page.navigate', { url: hub.url('/') });
  return until(() => evq("!!(window.app && app.wm && typeof app._openFrontends === 'function') && !document.getElementById('loading-screen')"), 60000, 300);   // r9505: across the navigation, each read bounded short
}

try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  check('the scratch hub answers (no sign-in; its data folder planted with three frontends)', await hub.ready() === true, hub.log().slice(-600));
  const DIALOG = `(() => { const d = document.getElementById('frontends-dialog'); if (!d) return null;
    const rows = [...d.querySelectorAll('.frontend-row')].map((r) => ({ id: r.dataset.id, revoked: r.classList.contains('revoked'), name: r.querySelector('.frontend-name')?.textContent || '', origin: r.querySelector('.frontend-origin')?.textContent || '', words: r.querySelector('.frontend-keywords')?.textContent || '', state: r.querySelector('.frontend-state')?.textContent || '', requests: r.querySelector('.frontend-requests')?.textContent || '', atLimit: !!r.querySelector('.frontend-requests.at-limit'), acts: [...r.querySelectorAll('.frontend-acts button')].map((b) => b.textContent) }));
    return { title: d.querySelector('.dialog-header h3')?.textContent || '', rows, unread: d.querySelector('.frontends-unread')?.textContent || '', off: d.querySelector('.frontends-off')?.textContent || '', addHidden: !!d.querySelector('.frontends-add')?.hidden, word: d.querySelector('.frontend-word')?.textContent || '', ends: d.querySelector('.frontend-word-ends')?.textContent || '', address: d.querySelector('.frontend-word-address')?.textContent || '', html: d.innerHTML }; })()`;
  const W = {
    en: { badName: 'That name has no visible character.', empty: 'No frontend is paired.', title: 'Paired frontends', door: 'Paired frontends…', notes: 'Calls itself “Notes”', notWeb: 'Not a web page: no origin', stated: 'It states the origin https://notes.example', limit: /^At its limit until /, revoked: /^Revoked /, revoke: 'Revoke', unread: /^The paired frontends could not be read: /, ends: /^It ends at /, noAddr: 'No public address is set for this VibeSpace: the frontend uses the address you reach it at.' },
    zh: { badName: '这个名字没有可见字符。', empty: '还没有配对的前端。', title: '已配对的前端', door: '已配对的前端…', notes: '自称“Notes”', notWeb: '不是网页：没有来源', stated: '它声明的来源：https://notes.example', limit: /^已达上限，/, revoked: /^已于 .* 撤销$/, revoke: '撤销', unread: /^无法读取已配对的前端：/, ends: /^它在 .* 失效。$/, noAddr: '这个 VibeSpace 没有设置公开地址：前端使用你访问它时的地址。' },
  };
  // the list's answer, PLANTED in the page (the count is U3's; the held answer is the store's own words) — the real answer otherwise
  const plantFetch = (mode) => `(() => { const real = window.__realFetch || (window.__realFetch = window.fetch.bind(window)); window.fetch = async (u, o) => {
    const r = await real(u, o); if (String(u) !== '/api/frontends/read') return r;   // (the page's own read of the list, a POST since row B-fa62)
    const b = await r.clone().json();
    if (${J(mode)} === 'drop') throw new TypeError('Failed to fetch');   // the read dropped on its way (planted)
    if (${J(mode)} === 'empty') return new Response(JSON.stringify({ on: true, frontends: [], pinned: 0, max: 32 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (${J(mode)} === 'limit') { const f = b.frontends.find((x) => x.id === 'fe-0a1b2c3d4e5f'); f.requests = { count: 60, limit: 60, freesAt: Date.now() + 42000 }; }
    if (${J(mode)} === 'unread') { return new Response(JSON.stringify({ on: true, frontends: [], pinned: 0, max: 32, unread: 'VibeSpace cannot read the paired frontends right now (EISDIR); it reads them again by itself every few minutes. Nothing is written over them, and no frontend is added, changed or removed until they read' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
    return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; return true; })()`;
  const unplant = "(() => { if (window.__realFetch) window.fetch = window.__realFetch; return true; })()";
  // the dialog closed by its own ✕ and opened again by the app's opener (its list read afresh)
  const reopen = "(async () => { const c = document.querySelector('#frontends-dialog .dialog-close'); if (c) c.click(); for (let i = 0; i < 60 && document.getElementById('frontends-dialog'); i++) await new Promise((r) => setTimeout(r, 50)); app._openFrontends(); return true; })()";

  for (const lang of ['en', 'zh']) {
    const w = W[lang];
    console.log(`— ${lang}`);
    const pg = { ev, shot, ready: await openPage(lang) };
    check(`${lang}: the page is up with the app's opener`, !!pg.ready);
    await pg.ev('app._openFrontends(), true');   // the door «Paired frontends…» of the Settings row runs this opener (its census: test-needs-doors)
    const d1 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? d : null; })()`), 15000);
    const notes = d1 && d1.rows.find((r) => r.id === 'fe-0a1b2c3d4e5f'), phone = d1 && d1.rows.find((r) => r.id === 'fe-1a2b3c4d5e6f'), old = d1 && d1.rows.find((r) => r.id === 'fe-2a3b4c5d6e7f');
    check(`${lang}: ② THE LIST «${d1 && d1.title}»: the names in quotes as text, the origin stated or «not a web page», the key words, pinned / revoked`, !!d1 && d1.title === w.title && !!notes && notes.name === w.notes && notes.origin === w.stated && notes.words === VEC[0].keyWords
      && !!phone && phone.origin === w.notWeb && phone.words === VEC[2].keyWords && !!old && old.revoked && w.revoked.test(old.state) && old.acts.length === 1, d1 && d1.rows);
    check(`${lang}: ② no public key's bytes anywhere in the dialog`, !!d1 && !d1.html.includes(VEC[0].pub) && !d1.html.includes(VEC[2].pub));
    await pg.shot(`frontends-list-${lang}.png`);
    // ②b r8901 (1): a refused press keeps its answer through the redraw; a failed read is said as not read
    const ROWQ = `document.querySelector('#frontends-dialog .frontend-row[data-id="fe-0a1b2c3d4e5f"]')`;
    await pg.ev(`(() => { const r = ${ROWQ}; r.querySelector('.frontend-seen').textContent = 'BEFORE'; r.querySelector('.frontend-name-input').value = ''; r.querySelector('.frontend-rename').click(); return true; })()`);
    await until(() => pg.ev(`(() => { const r = ${ROWQ}; return r && r.querySelector('.frontend-seen').textContent !== 'BEFORE' ? true : null; })()`), 8000);   // the list's own redraw after the press: the row stands (row B-b4ff), its facts are written anew
    await sleep(600);
    const kept = await pg.ev(`(() => { const r = ${ROWQ}; return { redrawn: !!r && r.querySelector('.frontend-seen').textContent !== 'BEFORE', said: (r && r.querySelector('.frontend-said')?.textContent) || '' }; })()`);
    check(`${lang}: ②b a REFUSED press keeps its answer on its row through the list's redraw: «${kept && kept.said}» (r8901 (1))`, !!kept && kept.redrawn && kept.said === w.badName, kept);
    await pg.shot(`frontends-refused-kept-${lang}.png`);
    await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
    const fresh = await pg.ev(`(() => { const r = ${ROWQ}; return (r && r.querySelector('.frontend-said')?.textContent) || ''; })()`);
    check(`${lang}: ②b red twin: the dialog opened afresh shows no answer — the check above reads the kept answer, not a constant`, fresh === '', fresh);
    await pg.ev(plantFetch('drop')); await pg.ev(reopen);
    const dn = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.unread ? { unread: d.unread, text: document.getElementById('frontends-dialog').innerText, add: d.addHidden } : null; })()`), 15000);
    check(`${lang}: ②b a list read that FAILED (dropped, planted) is said «${dn && dn.unread}» — never «${w.empty}»`, !!dn && w.unread.test(dn.unread) && !dn.text.includes(w.empty) && dn.add, dn);
    await pg.shot(`frontends-not-read-${lang}.png`);
    await pg.ev(unplant); await pg.ev(plantFetch('empty')); await pg.ev(reopen);
    const de = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const t = document.getElementById('frontends-dialog')?.innerText || ''; return d && t.includes(${J(w.empty)}) ? { unread: d.unread, t } : null; })()`), 15000);
    check(`${lang}: ②b red twin: a read that answered an EMPTY list says «${w.empty}» and nothing of «could not be read»`, !!de && !de.unread, de && de.unread);
    await pg.ev(unplant); await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
    // ③ a row at its limit (the count planted: U3's door feeds it)
    await pg.ev(plantFetch('limit')); await pg.ev(reopen);
    const d3 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const n = d && d.rows.find((r) => r.id === 'fe-0a1b2c3d4e5f'); return n && n.atLimit ? n : null; })()`), 15000);
    check(`${lang}: ③ A ROW AT ITS LIMIT (its count planted — U3's door feeds it): «${d3 && d3.requests}»`, !!d3 && w.limit.test(d3.requests), d3);
    await pg.shot(`frontends-at-limit-${lang}.png`);
    await pg.ev(unplant); await pg.ev(reopen);
    // ④ the real revoke of «Phone» (en only: the zh page then shows it revoked)
    if (lang === 'en') {
      await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
      await pg.ev(`(() => { const r = document.querySelector('#frontends-dialog .frontend-row[data-id="fe-1a2b3c4d5e6f"]'); const b = [...r.querySelectorAll('.frontend-acts button')].find((x) => x.textContent === ${J(w.revoke)}); b.click(); return true; })()`);
    }
    const d4 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const p = d && d.rows.find((r) => r.id === 'fe-1a2b3c4d5e6f'); return p && p.revoked ? p : null; })()`), 15000);
    const hubNow = JSON.parse(await hubList());
    const hubPhone = hubNow && Array.isArray(hubNow.frontends) ? hubNow.frontends.find((r) => r.id === 'fe-1a2b3c4d5e6f') : null;
    check(`${lang}: ④ «Phone» REVOKED by the real press: the row reads «${d4 && d4.state}» and the hub's own list says revoked`, !!d4 && w.revoked.test(d4.state) && gateOf(!!hubPhone && hubPhone.state === 'revoked'), { d4, hubPhone });
    await pg.shot(`frontends-revoked-${lang}.png`);
    // ⑤ the add dialog: the switch on, the REAL word
    await pg.ev("fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'frontends.pairing': true }) }).then((r) => r.ok)");
    await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && !d.off && d.rows.length === 3 ? true : null; })()`), 15000);
    await pg.ev("document.querySelector('#frontends-dialog .frontends-add').click(), true");
    const d5 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.word ? d : null; })()`), 15000);
    const listNow = await hubList();
    check(`${lang}: ⑤ THE ADD DIALOG: the real word «${d5 && d5.word}» (two groups of five), when it ends, no public address set — and the hub's list carries no word`, !!d5 && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(d5.word) && w.ends.test(d5.ends) && d5.address === w.noAddr && !listNow.includes(d5.word), d5 && { word: d5.word, ends: d5.ends, address: d5.address });
    await pg.shot(`frontends-add-${lang}.png`);
    // ⑥ «could not be read» (the held answer planted — the store's own words)
    await pg.ev(plantFetch('unread')); await pg.ev(reopen);
    const d6 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.unread ? d : null; })()`), 15000);
    check(`${lang}: ⑥ «COULD NOT BE READ» (the held answer planted): the dialog says so in the store's own words, no row and no «Add»`, !!d6 && w.unread.test(d6.unread) && d6.rows.length === 0 && d6.addHidden, d6 && { unread: d6.unread, add: d6.addHidden });
    await pg.shot(`frontends-unread-${lang}.png`);
    await pg.ev(unplant);
  }

  // ── U2b: A STAND-IN FRONTEND ON A SECOND ORIGIN PAIRS; THE CARD PAGE IS COMPARED AND PRESSED ──
  console.log('— U2b: a stand-in frontend pairs from another origin; the card page decides');
  const standin = fs.readFileSync(path.join(repo, 'scripts/fixtures/frontend-standin.html'));
  const sv = http.createServer((req, res) => { if (req.url === '/standin.html') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(standin); } else { res.writeHead(404); res.end(); } });
  await new Promise((r) => sv.listen(SP, '127.0.0.1', r));
  await cdp('Network.enable');
  const HUB = hub.url(''), CROSS = `http://fe.localhost:${SP}`, SAME = `http://127.0.0.1:${SP}`;
  const standinAt = (origin, h) => `${origin}/standin.html#${new URLSearchParams(h).toString()}`;
  const visit = async (url) => { await cdp('Page.navigate', { url }); await sleep(300); };
  const mintWord = async () => { const r = await ev("fetch('/api/frontends/word', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then((r) => r.json())"); return r && r.word; };
  const STANDIN = '(() => { const s = window.__standin; return s && s.done ? JSON.parse(JSON.stringify(s)) : null; })()';
  const evG = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); return r.result && r.result.result ? r.result.result.value : null; };
  /** a credentialed request from the page now shown (a simple one: no preflight) — can it read the answer, and did the hub's cookie ride it */
  const cookieProbe = async () => {
    const mark = events.length;
    const at = await ev('location.origin');
    const read = await ev(`fetch(${J(HUB + '/api/frontend/pair')}, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'text/plain' }, body: 'probe' }).then(() => 'read', (e) => e.name)`);
    await sleep(400);
    const ids = events.slice(mark).filter((e) => e.method === 'Network.requestWillBeSent' && e.params.request.url === HUB + '/api/frontend/pair' && e.params.request.method === 'POST').map((e) => e.params.requestId);
    const xs = events.slice(mark).filter((e) => e.method === 'Network.requestWillBeSentExtraInfo' && ids.includes(e.params.requestId));
    return { at, read, seen: ids.length, cookie: xs.some((e) => Object.entries(e.params.headers || {}).some(([k, v]) => k.toLowerCase() === 'cookie' && /vs_probe=1/.test(String(v)))) };
  };
  const preflights = () => events.filter((e) => e.method === 'Network.requestWillBeSent' && e.params.request.url === HUB + '/api/frontend/pair' && (e.params.type === 'Preflight' || e.params.request.method === 'OPTIONS')).length;
  await cdp('Network.setCookie', { name: 'vs_probe', value: '1', url: HUB + '/', sameSite: 'Lax' });

  // ⑦ the stand-in on another SITE
  await openPage('en');
  const w1 = await mintWord();
  await visit(standinAt(CROSS, { hub: HUB, word: w1, name: 'Notes on my phone' }));
  const s1 = await until(() => evq(STANDIN), 20000);
  const a1 = s1 && s1.answers[0];
  check(`⑦ THE STAND-IN FRONTEND at ${CROSS} (another SITE): its own WebCrypto Ed25519 key (not extractable, kept in IndexedDB), its own key words «${s1 && s1.keyWords}» — the hub answers «pending» with the same words`,
    !!s1 && s1.ed25519 === true && s1.extractable === false && s1.idbStored === true && !!a1 && a1.status === 200 && a1.state === 'pending' && a1.keyWords === s1.keyWords && s1.keyWords === FK.keyWordsOf(s1.pub, crypto), s1);
  await shot('frontends-standin-pending.png');
  const failed = await ev(`(async () => { if (location.origin !== ${J(CROSS)}) return ['not on the stand-in: ' + location.origin]; const r = []; for (const u of [${J(`http://127.0.0.1:${DEAD}/api/frontend/pair`)}, ${J(HUB + '/api/frontends')}]) { try { await fetch(u, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: '{}' }); r.push('read'); } catch (e) { r.push(e.name + ': ' + e.message); } } return r; })()`);
  check(`⑦ MEASURED: a page of another site cannot tell an address nobody answers from a hub route that answers no CORS — both «${failed && failed[0]}» (its words: «no frontend door answered at this address»)`, Array.isArray(failed) && failed.length === 2 && failed[0] === failed[1] && /^TypeError/.test(failed[0]), failed);
  const ck1 = await cookieProbe();

  // ⑧ the person's dialog, ⑨ the card page (en)
  await openPage('en');
  await ev('app._openFrontends(), true');
  const REQ = `(() => { const d = document.getElementById('frontends-dialog'); const r = d && d.querySelector('.frontend-request'); return r ? { id: r.dataset.id, name: r.querySelector('.frontend-name')?.textContent || '', origin: r.querySelector('.frontend-origin')?.textContent || '', ends: r.querySelector('.frontend-ends')?.textContent || '', link: r.querySelector('.frontend-compare')?.textContent || '', href: r.querySelector('.frontend-compare')?.getAttribute('href') || '', pins: [...d.querySelectorAll('button')].filter((b) => /Pin this key|固定这个密钥/.test(b.textContent)).length } : null; })()`;
  const dq = await until(() => ev(REQ), 15000);
  check(`⑧ THE DIALOG lists the request: «${dq && dq.name}», «${dq && dq.origin}», «${dq && dq.ends}» and the LINK «${dq && dq.link}» to its card page — no pin button in the app`,
    !!dq && dq.name === 'Calls itself “Notes on my phone”' && dq.origin === `It states the origin ${CROSS}` && dq.link === 'Compare the key and decide' && dq.href === `/card.html#frontend/${dq.id}` && dq.pins === 0 && /^It ends at /.test(dq.ends), dq);
  await shot('frontends-request-en.png');
  const todos = await ev("fetch('/api/user-todos').then((r) => r.json())");
  const open = (todos && todos.todos && todos.todos.open) || [];
  check('⑧ ONE For-you pointer for it (frontend-pair: a door to the card page; it decides nothing)', open.filter((i) => i.action && i.action.type === 'frontend-pair' && dq && i.action.requestId === dq.id).length === 1, open.map((i) => i.action && i.action.type));
  const CARD = "(() => { const b = [...document.querySelectorAll('button')].map((x) => x.textContent); return b.length >= 2 ? { h1: document.querySelector('h1')?.textContent || '', kw: document.querySelector('.keywords')?.textContent || '', buttons: b, ticks: document.querySelectorAll('input[type=checkbox]').length, limit: document.querySelector('input.limit')?.value || '', text: document.body.innerText } : null; })()";
  await visit(`${HUB}/card.html#frontend/${dq && dq.id}`);
  const card = await until(() => evq(CARD), 15000);   // r9505: across visit()'s navigation
  check(`⑨ THE CARD PAGE (en): «${card && card.h1}», the key words LARGE «${card && card.kw}» = the stand-in's own screen, what it reads (one sentence, no tick — r8798), its limit (60 proposed), «Pin this key» / «Refuse»`,
    !!card && !!s1 && card.h1 === '“Notes on my phone” asks to be paired' && card.kw === s1.keyWords && card.ticks === 0 && card.text.includes('Once pinned, it reads your For-you list as this page draws it: a question whole, and the title of every other open item, which can name a conversation or an account. Nothing else.') && card.limit === '60' && card.buttons.includes('Pin this key') && card.buttons.includes('Refuse') && card.text.includes(`It states the origin ${CROSS}`), card);
  await shot('frontends-card-en.png');
  await sleep(800);   // past the page's arming window
  await ev("[...document.querySelectorAll('button')].find((b) => b.textContent === 'Pin this key').click(), true");
  const pinnedTxt = await until(() => ev("document.body.innerText.includes('Pinned: it reads with its own id from now on.') ? document.body.innerText : null"), 15000);
  const row = (JSON.parse(await hubList()).frontends || []).find((r) => s1 && r.keyWords === s1.keyWords);
  check('⑨ «Pin this key» pressed on the card page: «Pinned: it reads with its own id from now on.», the hub holds the frontend with its own id, the origin its browser stated, the limit 60 and both scopes',
    !!pinnedTxt && !!row && row.state === 'pinned' && /^fe-[0-9a-f]{12}$/.test(row.id) && row.origin === CROSS && row.limitPerMinute === 60 && J(row.scopes) === '["foryou.list","foryou.read"]', row);
  await shot('frontends-card-pinned-en.png');

  // ⑩ the stand-in again: its key from IndexedDB, its state; the card page opened from it (COOP)
  await visit(standinAt(CROSS, { hub: HUB, name: 'Notes on my phone' }));
  const s2 = await until(() => evq(STANDIN), 20000);
  const a2 = s2 && s2.answers[0];
  check(`⑩ the stand-in again, its key read back from IndexedDB: its own signed status read answers «pinned» with the hub's id ${row && row.id}`, !!s2 && s2.fromIdb === true && !!s1 && s2.keyWords === s1.keyWords && !!a2 && a2.state === 'pinned' && !!row && a2.id === row.id, s2);
  await shot('frontends-standin-pinned.png');
  // ⑬ U3 (主开发 r8980): THE READ VERBS from the stand-in's own page (another origin), signed by its key with the id the pin handed it:
  // hello names the id and the three verbs; foryou.list answers the open items as the card page draws them, and its own mark again
  // answers «unchanged» (a bounded poll)
  const id1 = row && row.id;
  const reads = await evG(`(async () => { if (location.origin !== ${J(CROSS)}) return { notHere: location.origin }; const k = window.__standinKey, V = window.__standinVerb;
    const h = await V(k, ${J(id1)}, 'hello', null), l = await V(k, ${J(id1)}, 'foryou.list', null), again = await V(k, ${J(id1)}, 'foryou.list', { mark: l.mark });
    window.__standinSay('Pinned as ' + h.id + ' — hello: VibeSpace ' + h.version + '; For you holds ' + l.total + ' open item(s); asked again with its mark: ' + (again.unchanged ? 'unchanged' : 'changed') + '.');
    return { h: { status: h.status, id: h.id, verbs: (h.verbs || []).map((x) => x.verb), scopes: h.scopes }, l: { status: l.status, total: l.total, kinds: (l.items || []).map((i) => i.kind), mark: l.mark }, again: { status: again.status, unchanged: again.unchanged === true } }; })()`);
  check(`⑬ U3: the stand-in READS after its pin, from its own origin: hello names its id «${id1}» and the three verbs; foryou.list answers ${reads && reads.l && reads.l.total} open item(s) as the card page draws them; its own mark again answers «unchanged»`,
    !!reads && !!reads.h && reads.h.status === 200 && reads.h.id === id1 && J(reads.h.verbs) === J(['hello', 'foryou.list', 'foryou.read']) && reads.l.status === 200 && Number.isInteger(reads.l.total) && /^[0-9a-f]{64}$/.test(String(reads.l.mark)) && reads.again.status === 200 && reads.again.unchanged, reads);
  await shot('frontends-standin-reads.png');
  const coop = await evG(`(async () => { if (location.origin !== ${J(CROSS)}) return 'not on the stand-in: ' + location.origin; const w = window.open(${J(`${HUB}/card.html#frontend/${dq && dq.id}`)}, '_blank'); if (!w) return 'blocked'; for (let i = 0; i < 50; i++) { await new Promise((r) => setTimeout(r, 100)); if (w.closed) return 'severed'; } return 'kept'; })()`);
  check(`⑩ MEASURED: the card page opened from another site's page is cut from its opener (Cross-Origin-Opener-Policy same-origin): «${coop}»`, coop === 'severed', coop);
  try { const tl = await cdp('Target.getTargets'); for (const t of ((tl.result && tl.result.targetInfos) || [])) if (t.type === 'page' && /\/card\.html#frontend\//.test(t.url) && t.targetId !== target.id) await cdp('Target.closeTarget', { targetId: t.targetId }); } catch { }

  // ⑭ U3 (主开发 r8980 (1), choice (B)): THE LOCK TOAST — the vault set up from the person's own page, the Vault window's «Lock now»
  // pressed: with paired frontends pinned the toast says how many keep working (the hub's own count) and that they read For you only,
  // with ONE press that opens the Paired frontends list
  await openPage('en');
  const setup12 = await ev("fetch('/api/vault/setup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'the frontends suite second password' }) }).then((r) => r.status)");
  await ev("app.replayOpenSpec({ action: 'openVault' }), true");
  const unlocked12 = await until(() => ev("document.querySelector('.vw-head') && document.querySelector('.vw-head').dataset.state === 'unlocked' ? true : null"), 15000);
  const pinnedNow = (JSON.parse(await hubList()).pinned);
  await ev("document.querySelector('.vw-head .vault-do-lock').click(), true");
  const toast12 = await until(() => ev("(() => { const b = [...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).find((x) => x.includes('Paired frontends that keep working')); const a = [...document.querySelectorAll('.global-toast-action')].map((x) => x.textContent); return b ? { text: b, actions: a } : null; })()"), 15000);
  await shot('frontends-lock-toast-en.png');
  check(`⑭ U3: THE LOCK TOAST (the vault set up ${setup12}, the Vault window's «Lock now»): «${toast12 && toast12.text}» — the hub's own count (${pinnedNow}) and ONE press «Paired frontends…»`,
    setup12 === 200 && unlocked12 === true && Number.isInteger(pinnedNow) && pinnedNow >= 1 && !!toast12 && toast12.text.includes(`Vault locked. Paired frontends that keep working: ${pinnedNow} — they read For you only.`) && toast12.actions.filter((x) => x === 'Paired frontends…').length === 1, { setup12, unlocked12, pinnedNow, toast12 });
  await ev("[...document.querySelectorAll('.global-toast-action')].find((x) => x.textContent === 'Paired frontends…').click(), true");
  const list12 = await until(() => ev("document.getElementById('frontends-dialog') ? true : null"), 15000);
  check('⑭ …its ONE press opens the Paired frontends list, where each is revoked', list12 === true);
  await ev("(() => { const d = document.getElementById('frontends-dialog'); const x = d && d.querySelector('.dialog-close, .modal-close, [data-close]'); if (x) x.click(); return true; })()");
  // r9140 / r9143 (i): the same toast in zh — the vault unlocked again from the person's own page, «Lock now» pressed once more
  await openPage('zh');
  const unlZ = await ev("fetch('/api/vault/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'the frontends suite second password' }) }).then((r) => r.status)");
  await ev("app.replayOpenSpec({ action: 'openVault' }), true");
  const unlockedZ = await until(() => ev("document.querySelector('.vw-head') && document.querySelector('.vw-head').dataset.state === 'unlocked' ? true : null"), 15000);
  await ev("document.querySelector('.vw-head .vault-do-lock').click(), true");
  const toastZ = await until(() => ev("(() => { const b = [...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).find((x) => x.includes('仍在工作的已配对前端')); const a = [...document.querySelectorAll('.global-toast-action')].map((x) => x.textContent); return b ? { text: b, actions: a } : null; })()"), 15000);
  await shot('frontends-lock-toast-zh.png');
  check(`⑭ zh: THE LOCK TOAST «${toastZ && toastZ.text}» with ONE press «已配对的前端…»`, unlZ === 200 && unlockedZ === true && !!toastZ && toastZ.text.includes(`保险库已锁定。仍在工作的已配对前端：${pinnedNow} 个 — 它们只读取“待你处理”。`) && toastZ.actions.filter((x) => x === '已配对的前端…').length === 1, { unlZ, unlockedZ, toastZ });

  // ⑦ again from the same SITE (another port), ⑧ ⑨ in zh, the refusal
  await openPage('zh');
  const w2 = await mintWord();
  await visit(standinAt(SAME, { hub: HUB, word: w2, name: 'Desk app' }));
  const s3 = await until(() => evq(STANDIN), 20000);
  const a3 = s3 && s3.answers[0];
  const ck2 = await cookieProbe();
  check(`⑦ the same from ${SAME} (the same SITE, another origin): its own key, «pending» with its own key words`, !!s3 && s3.ed25519 === true && !!a3 && a3.state === 'pending' && a3.keyWords === s3.keyWords && !!s1 && s3.keyWords !== s1.keyWords, s3);
  check(`⑦ MEASURED: a credentialed request from either page cannot be read (the door never answers credentials) — the hub's Lax cookie rode it from the same site: ${ck2.cookie}, from another site: ${ck1.cookie}; preflights seen: ${preflights()}`,
    ck1.at === CROSS && ck2.at === SAME && ck1.read === 'TypeError' && ck2.read === 'TypeError' && ck1.seen >= 1 && ck2.seen >= 1, { ck1, ck2 });
  await openPage('zh');
  await ev('app._openFrontends(), true');
  const dz = await until(() => ev(REQ), 15000);
  check(`⑧ zh: the dialog lists «${dz && dz.name}», «${dz && dz.origin}» and the link «${dz && dz.link}»`, !!dz && dz.name === '自称“Desk app”' && dz.link === '核对密钥并决定' && dz.origin.endsWith(SAME) && dz.pins === 0, dz);
  await shot('frontends-request-zh.png');
  await visit(`${HUB}/card.html#frontend/${dz && dz.id}`);
  const cz = await until(() => evq(CARD), 15000);   // r9505: across visit()'s navigation
  const asksZh = (name) => /f_asks: \{.*?zh: '([^']+)'/.exec(fs.readFileSync(path.join(repo, 'public', 'card.html'), 'utf8'))[1].replace('{name}', name);   // the page's own table of words, which the one-word run writes too
  check(`⑨ zh: the card page «${cz && cz.h1}», its key words = the stand-in's own`, !!cz && !!s3 && cz.h1 === asksZh('Desk app') && cz.kw === s3.keyWords && cz.buttons.includes('固定这个密钥') && cz.buttons.includes('拒绝'), cz);
  await shot('frontends-card-zh.png');
  await sleep(800);
  await ev("[...document.querySelectorAll('button')].find((b) => b.textContent === '拒绝').click(), true");
  const refusedTxt = await until(() => ev("document.body.innerText.includes('已拒绝 — 没有固定任何密钥。') ? document.body.innerText : null"), 15000);
  check('⑨ zh: «拒绝» (Refuse) pressed — «已拒绝 — 没有固定任何密钥。», and no row for that key on the hub', !!refusedTxt && !(JSON.parse(await hubList()).frontends || []).some((r) => s3 && r.keyWords === s3.keyWords), refusedTxt && refusedTxt.slice(0, 200));
  await shot('frontends-card-refused-zh.png');
  await visit(standinAt(SAME, { hub: HUB, name: 'Desk app' }));
  const s4 = await until(() => evq(STANDIN), 20000);
  check('⑩ the refused stand-in reads its state: «gone» (refused and ended are one word)', !!s4 && s4.fromIdb === true && s4.answers[0] && s4.answers[0].state === 'gone', s4 && s4.answers);

  // ⑪ a frontend that is no web page: this suite's own node code
  await openPage('en');
  const w3 = await mintWord();
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const npub = FK.b64uOf(new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }).subarray(12)));
  const nraw = Buffer.from(JSON.stringify({ op: 'pair', word: w3, pub: npub, name: 'Shell tool' })), ntime = Math.floor(Date.now() / 1000), nnonce = FK.b64uOf(new Uint8Array(crypto.randomBytes(16)));
  const ntext = FK.signedText({ label: 'pair', id: null, verb: 'pair', time: ntime, nonce: nnonce, bodyHash: FK.bodyHashOf(new Uint8Array(nraw), crypto) });
  const nr = await fetch(HUB + '/api/frontend/pair', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-VibeSpace-Frontend': `v1.-.${ntime}.${nnonce}.${FK.b64uOf(new Uint8Array(crypto.sign(null, Buffer.from(ntext, 'utf8'), privateKey)))}` }, body: nraw });
  const nj = await nr.json().catch(() => null);
  const nq = (JSON.parse(await hubList()).pairing || []).find((q) => q.name === 'Shell tool');
  check('⑪ a frontend that is no web page (node): «pending» with its key words, its request «not a web page: no origin»', nr.status === 200 && !!nj && nj.state === 'pending' && nj.keyWords === FK.keyWordsOf(npub, crypto) && !!nq && nq.origin === null, { nj, nq });
  sv.close();
  // ── B-8b15 (主开发 r9047 / r9050): THE TELLING MEASURE on this real Chrome — measured, judged nothing. A tab's virtual authenticator
  // added on one session of the tab (socket A, attached flat); then a SECOND connection to the tab's OWN target (a browser socket
  // attached flat, or the tab's page socket), let go CLEANLY (the detach answered; the page socket closed) or ENDED HARD (terminate).
  // At that connection's close, SEEN, the old authenticator is read back on A, then every 5 ms up to 2 s: the browser's own time to let
  // go. A second trial pairs a new one at once at the close and watches it 1 s: is a pairing made at once lost again? The line takes
  // the watch's door bound (lateReadMs) from these numbers.
  {
    const ver = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
    // r9092 (7): every ask of the measure is BOUNDED (2 s), and so is a socket's open — a browser that stops answering ends the measure, never the suite
    const open = (url) => new Promise((res, rej) => {
      const s = new WebSocket(url, { maxPayload: 8 * 1024 * 1024, handshakeTimeout: 3000 }); let n = 0; const p2 = new Map();
      const closed = new Promise((r) => s.on('close', () => r(Date.now())));
      s.on('message', (d) => { const m = JSON.parse(d); if (m.id && p2.has(m.id)) { p2.get(m.id)(m); p2.delete(m.id); } });
      s.on('error', (e) => rej(e));
      s.on('open', () => res({ s, closed, ask: (method, params = {}, sessionId) => new Promise((r) => { const id = ++n; const t = setTimeout(() => { p2.delete(id); r({ error: { message: `${method}: no answer in 2000 ms` } }); }, 2000); p2.set(id, (m) => { clearTimeout(t); r(m); }); try { s.send(J({ id, method, params, ...(sessionId ? { sessionId } : {}) })); } catch (e) { clearTimeout(t); p2.delete(id); r({ error: { message: String(e.message) } }); } }) }));
    });
    let A = null, sidA = null;
    try { A = await open(ver.webSocketDebuggerUrl); const at = await A.ask('Target.attachToTarget', { targetId: target.id, flatten: true }); sidA = at.result && at.result.sessionId; } catch { A = null; }
    const pair = async () => { await A.ask('WebAuthn.enable', { enableUI: false }, sidA); const a = await A.ask('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: false, automaticPresenceSimulation: true } }, sidA); return a.result ? a.result.authenticatorId : null; };
    const known = async (auth) => !!auth && !(await A.ask('WebAuthn.getCredentials', { authenticatorId: auth }, sidA)).error;
    let lastSeenMs = null;
    const second = async (kind, end) => {   // → the second connection's close, SEEN (its time) — bounded (3 s)
      const B = await open(kind === 'page' ? target.webSocketDebuggerUrl : ver.webSocketDebuggerUrl);
      if (kind === 'browser') { const at = await B.ask('Target.attachToTarget', { targetId: target.id, flatten: true }); const sid = at.result && at.result.sessionId; if (sid) { await B.ask('DOM.enable', {}, sid); if (end === 'clean') await B.ask('Target.detachFromTarget', { sessionId: sid }); } }
      else await B.ask('Page.getLayoutMetrics', {});
      const asked = Date.now();   // r9092 (6): the close's own time, asked → SEEN (the helper's close wait is set from it)
      if (end === 'hard') B.s.terminate(); else B.s.close(1000);
      const seenAt = await Promise.race([B.closed, sleep(3000).then(() => null)]);
      lastSeenMs = seenAt ? seenAt - asked : null;
      return seenAt || Date.now();
    };
    const rows20 = [];
    if (A && sidA) for (const [kind, end] of [['browser', 'clean'], ['browser', 'hard'], ['page', 'clean'], ['page', 'hard']]) try {
      const old = await pair();
      const seenAt = await second(kind, end), closeSeenMs = lastSeenMs;
      const atSeen = await known(old);
      let dropMs = atSeen ? null : 0;
      while (dropMs === null && Date.now() - seenAt < 2000) { await sleep(5); if (!(await known(old))) dropMs = Date.now() - seenAt; }
      const fresh = await pair(), seen2 = await second(kind, end), atOnce = await pair();   // a pairing made at once at the close
      let lostAgainMs = null;
      while (lostAgainMs === null && Date.now() - seen2 < 1000) { await sleep(5); if (!(await known(atOnce))) lostAgainMs = Date.now() - seen2; }
      rows20.push({ kind, end, closeSeenMs, atSeen, dropMs, pairedAtOnce: !!atOnce, lostAgainMs, freshGoneToo: !(await known(fresh)) });
    } catch (e) { rows20.push({ kind, end, error: String((e && e.message) || e) }); }
    try { if (A) A.s.close(1000); } catch { }
    console.log(`  · ⑳ THE TELLING MEASURE (B-8b15, r9047 / r9050), this Chrome — measured, judged nothing: ${J(rows20)}`);
    check('⑳ the telling measure ran: four connections to the tab\'s own target (a browser socket and a page socket, each let go cleanly and ended hard), each read back from the close SEEN', rows20.length === 4 && rows20.every((r) => r.pairedAtOnce), rows20);
  }
  // ── B-8b15 stage 2 (主开发 r9047 / r9091): ONE ROAD END TO END on this real Chrome. The REAL dialogs watch (a passkey store wired, so it
  // pairs the tab's virtual authenticator) over this suite's browser; then the REAL viewport's picture of the tab, and a live view of it
  // opened and ended. Each is a page socket of the tab's own target, which takes the authenticator when it goes; the watch's door
  // pairs it again. The authenticator is read back on the watch's own session after each: KNOWN.
  {
    const Dm = require(path.join(repo, 'src/server/browser-dialogs.js'));
    const VPm = require(path.join(repo, 'src/server/browser-viewport.js'));
    const PSm = require(path.join(repo, 'src/browser-passkey-store.js'));
    const cryptoN = require('node:crypto');
    const ver2 = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json();
    let file2 = null; const said2 = [];
    const dl2 = Dm.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: ver2.webSocketDebuggerUrl }) }, log: { warn: (x) => said2.push(String(x)), error() { }, log() { } }, passkeys: { read: () => file2, write: (o) => { file2 = JSON.parse(JSON.stringify(o)); }, cipher: PSm.cipherOf(cryptoN, cryptoN.randomBytes(32)) } });
    const PID2 = 'bp-0000b8b2', tid2 = String(target.id);
    const auth2 = () => { const w = dl2._watches.get(PID2); const e = w && w.targets.get(tid2); return e && e.pk ? e.pk.auth || null : null; };
    // the authenticator read back on the watch's OWN session, by this suite (the product object keeps no suite-only read: the round's
    // point, r9176) — 'ok' when the browser knows it, 'lost' when it says the environment or the authenticator is gone
    const readBack2 = (ms = 2000) => new Promise((resolve) => {
      const w = dl2._watches.get(PID2), e = w && w.targets.get(tid2), aid = e && e.pk ? e.pk.auth : null;
      if (!w || !w.ws || w.ws.readyState !== 1 || !e || !e.sid || !aid) return resolve('none');
      const id = ++w.id; const tm = setTimeout(() => { if (w.waiting.delete(id)) resolve('silent'); }, ms);
      w.waiting.set(id, (m) => { clearTimeout(tm); resolve(m && m.result ? 'ok' : /not been enabled|not found|Could not find/i.test(String((m && m.error && m.error.message) || '')) ? 'lost' : 'refused'); });
      try { w.ws.send(JSON.stringify({ id, method: 'WebAuthn.getCredentials', params: { authenticatorId: aid }, sessionId: e.sid })); } catch { w.waiting.delete(id); clearTimeout(tm); resolve('refused'); }
    });
    const roads2 = [];
    try {
      await dl2.arm(PID2);
      const a0 = await until(async () => (auth2() && (await readBack2()) === 'ok' ? auth2() : null), 10000, 50);
      const road = async (name, act) => {
        const before = auth2(); const t0 = Date.now(); await act();
        const back = await until(async () => { const a = auth2(); return a && a !== before && (await readBack2()) === 'ok' ? a : null; }, 3000, 20);
        roads2.push({ name, paired: !!back, ms: back ? Date.now() - t0 : null, readBack: await readBack2() });
      };
      if (a0) {
        await road('a picture', () => VPm.captureTarget(ver2.webSocketDebuggerUrl, tid2));
        await road('a live view\'s end', async () => { const h = await VPm.watchTarget(ver2.webSocketDebuggerUrl, tid2, {}); await sleep(300); if (h && h.close) h.close(); });
      }
      check(`B-8b15 stage 2 on this real Chrome: the watch's authenticator (${a0 ? 'paired' : 'NOT paired'}) after a picture and after a live view's end — the door paired it again and the read-back says KNOWN after each (${J(roads2)})`,
        !!a0 && roads2.length === 2 && roads2.every((r) => r.paired && r.readBack === 'ok'), { roads2, said: said2.filter((x) => x.includes('passkey')).slice(0, 4) });
    } finally { try { dl2.shutdown(); } catch { } }
  }
  const words = hub.log().match(/[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}/g) || [];
  check('the journal names no one-time word', words.length === 0, words.slice(0, 2));

  // ⑭b (主开发 r9143 must 2): THE LOCK TOAST ON A HUB WITH A SIGN-IN — this hub stopped and the same tree started again WITH a
  // sign-in password (the ordinary production setup). The person signs in, unlocks, presses «Lock now»: what the page draws at the
  // press, where it lands, and what it says once the person signs in again — each pictured, the times measured (said, never judged)
  // hubOnly (scripts/hub-boot.mjs): the full stop ends EVERY process whose HOME lies in the root — this suite's own Chrome among them
  // (its HOME is root/chrome-home), and the next CDP ask then waits on a closed socket forever (gate 67dcfe3e9: 300 s, twice). The
  // second hub's FULL stop at the leg's end ends whatever the first one started
  await hub.stop({ signal: 'SIGTERM', hubOnly: true });
  const SIGN_IN = 'frontends-suite-sign-in-9', SECOND = 'the frontends suite second password';
  const hub2 = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: SIGN_IN }, log: 'hub-signin' });
  check('⑭b the same tree started again WITH a sign-in password', await hub2.ready() === true, hub2.log().slice(-600));
  const signIn = async () => {
    await cdp('Page.navigate', { url: hub2.url('/login') });
    await until(() => evq("document.readyState === 'complete' && location.pathname === '/login' ? true : null"), 20000);   // r9505: across the navigation to the sign-in
    return ev(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J(SIGN_IN)} }) }).then((r) => r.status)`);
  };
  const in1 = await signIn();
  const unl = await ev(`fetch('/api/vault/unlock', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J(SECOND)} }) }).then((r) => r.status)`);
  await openPage('en');
  const signedOn = await ev('app._authEnabled === true');
  const pinnedS = await ev("fetch('/api/frontends').then((r) => r.json()).then((j) => j.pinned)");
  await ev("app.replayOpenSpec({ action: 'openVault' }), true");
  const unlockedS = await until(() => ev("document.querySelector('.vw-head') && document.querySelector('.vw-head').dataset.state === 'unlocked' ? true : null"), 15000);
  const TOAST = "(() => { const b = [...document.querySelectorAll('.global-toast-body')].map((x) => x.textContent).find((x) => x.includes('Paired frontends that keep working')); const a = [...document.querySelectorAll('.global-toast-action')].map((x) => x.textContent); return b ? { text: b, actions: a, at: location.pathname } : null; })()";
  // what the page draws after the press, read every 20 ms until it lands on the sign-in (gate 266dd9ef1 measured: NO toast is drawn —
  // the lock's sign-out closes this page's socket before the lock's own reply, and the page leaves for the sign-in first): the toast
  // when one is seen (its picture then), and the landing's own time
  // r9505 (the release's hosted red, placed: the leg's own read): THE LANDING IS ITS EFFECT — the sign-in document's own request seen on
  // this suite's socket, then a read of the page — each read bounded short (evq) and asked again when lost; the 20 s is the outer guard
  // 主开发 r9857 (ii): the protocol's frame event may carry data frames only, so THE CLOSE's CODE is read in the page itself: a listener on
  // the app's own socket (app.ws.ws) records its close event (code, clean, reason); attached before the press and to each socket the
  // page makes after it, at every read of the wait below. It only listens; nothing of the page's own handling changes
  const WATCH_WS = "(() => { const s = window.app && app.ws && app.ws.ws; const log = (window.__vs14bWs = window.__vs14bWs || []); if (s && !s.__vs14b) { s.__vs14b = true; const r = { seen: Date.now(), state: s.readyState }; log.push(r); s.addEventListener('close', (e) => { r.closed = Date.now(); r.code = e.code; r.clean = e.wasClean; r.reason = String(e.reason || '').slice(0, 80); try { sessionStorage.setItem('vs-suite-14b-close', JSON.stringify({ closed: r.closed, code: r.code, clean: r.clean, reason: r.reason })); } catch (x) { } }); } return log.slice(-12).map((r) => ({ ...r })); })()";
  let pageWs = await evq(WATCH_WS); if (!Array.isArray(pageWs)) pageWs = [];
  try { await cdp('Inspector.enable'); } catch { }   // r9862 (3): its crash event
  const polls = [];   // r9862 (3): each read of the wait below — the page's path and ready state, or how the read ended
  const pressedAt = Date.now(), docMark = docs.length;
  await ev("document.querySelector('.vw-head .vault-do-lock').click(), true");
  let atPress = null, toastSeenMs = null, landedMs = null, docMs = null;
  while (Date.now() - pressedAt < 20000 && landedMs == null) {
    if (docMs == null) docMs = docAt(docMark, '/login', pressedAt);
    const x = await evq(`(() => ({ t: ${TOAST}, at: location.pathname, ready: document.readyState, ws: ${WATCH_WS} }))()`);
    if (polls.length < 1500) polls.push({ ms: Date.now() - pressedAt, ...(x && !x.__err ? { path: x.at, ready: x.ready } : { read: x && x.__err ? String(x.__err).slice(0, 40) : 'no answer' }) });   // r9862 (3)
    if (x && !x.__err && Array.isArray(x.ws) && x.at !== '/login') pageWs = x.ws;   // r9857 (ii): the newest read of this document's sockets
    if (x && !x.__err) {
      // 主开发 r9991 (the release's hosted red: the toast seen, then NO landing in 20 s, the carried words still standing): NO PICTURE INSIDE
      // THIS WAIT. The toast's picture was asked here, as the page leaves for the sign-in; a picture ask the navigation leaves unanswered
      // waits cdp()'s 30 s, past this wait's own 20 s, and the landing is never read. Every ask in this wait is a read bounded EVQ_MS
      if (x.t && !atPress) { atPress = x.t; toastSeenMs = Date.now() - pressedAt; }
      if (docMs != null && x.at === '/login' && x.ready === 'complete') landedMs = Date.now() - pressedAt;
    }
    await sleep(20);
  }
  const landed = landedMs != null;
  {   // 主开发 r9855: THE PRINT (never judged): the page's /ws as the browser saw it, and every home read, each in ms after the press
    const openAtPress = [...new Set(socks.filter((x) => x.ev === 'made' && x.at < pressedAt).map((x) => x.id))].filter((id) => !socks.some((x) => x.id === id && (x.ev === 'closed' || x.ev === 'error') && x.at < pressedAt));
    const after = socks.filter((x) => x.at >= pressedAt).map((x) => ({ ev: x.ev, sock: openAtPress.includes(x.id) ? 'open at the press' : 'made after it', ms: x.at - pressedAt, ...(x.status != null ? { status: x.status } : {}), ...(x.said ? { said: x.said } : {}) }));
    const reads = [...homes.values()].filter((h) => h.at >= pressedAt).map((h) => ({ asked: h.at - pressedAt, answered: h.answeredAt != null ? h.answeredAt - pressedAt : null, ...(h.status != null ? { status: h.status } : {}), ...(h.failed ? { failed: h.failed } : {}) }));
    const own = pageWs.map((r) => ({ seen: r.seen - pressedAt, stateThen: r.state, ...(r.closed ? { closed: r.closed - pressedAt, code: r.code, clean: r.clean, reason: r.reason } : { closed: false }) }));
    // 主开发 r9887: the page's close record KEPT in the tab's own storage (it survives the page's own navigation, same origin), read after
    // the wait wherever the page is — on green the page leaves a few ms after the close, before the next read of its document
    let keptClose = await evq("sessionStorage.getItem('vs-suite-14b-close')");
    try { keptClose = keptClose && typeof keptClose === 'string' ? JSON.parse(keptClose) : keptClose; } catch { }
    if (keptClose && typeof keptClose === 'object' && Number.isFinite(keptClose.closed)) keptClose = { ...keptClose, closed: keptClose.closed - pressedAt };
    try { await evq("(sessionStorage.removeItem('vs-suite-14b-close'), true)"); } catch { }
    const holds = pageHolds.filter((x) => x.at >= pressedAt).map(({ at, ...x }) => ({ ...x, ms: at - pressedAt }));
    {   // 主开发 r9862 (3): the wait's reads (equal neighbours collapsed: from / to ms, how many), every document request of any path after
        // the press (its own wall time), the page's faults, the hub's own journal line of that lock
      const runs = []; for (const q of polls) { const k = JSON.stringify({ path: q.path, ready: q.ready, read: q.read }); const last = runs[runs.length - 1]; if (last && last.k === k) { last.to = q.ms; last.n++; } else runs.push({ k, from: q.ms, to: q.ms, n: 1 }); }
      const docsAfter = docs.slice(docMark).map((x) => { let path = '?'; try { path = new URL(x.params.request.url).pathname; } catch { } return { path, ms: Math.round(x.params.wallTime * 1000) - pressedAt, frame: String(x.params.frameId || '').slice(0, 8) }; });
      const faults = pageFaults.filter((x) => x.at >= pressedAt).map(({ at, ...x }) => ({ ...x, ms: at - pressedAt }));
      const lockLine = String(hub2.log() || '').split('\n').filter((l) => l.includes('[vault] locked (')).slice(-1)[0] || 'none';
      console.log(`  · ⑭b THE PRINT (主开发 r9862): the wait's reads ${JSON.stringify(runs.slice(0, 30).map(({ k, ...r }) => ({ ...JSON.parse(k), ...r })))}${runs.length > 30 ? ` (+${runs.length - 30})` : ''}; every document request after the press ${JSON.stringify(docsAfter.slice(0, 20))}; the page's faults ${JSON.stringify(faults.slice(0, 20))}; the hub's journal of that lock «${lockLine.slice(-160)}»`);
    }
    console.log(`  · ⑭b THE PRINT (主开发 r9861): the page's dialogs and navigations asked, scheduled, cleared, started or committed after the press (ms) ${JSON.stringify(holds.slice(0, 40))}${holds.length > 40 ? ` (+${holds.length - 40})` : ''}`);
    console.log(`  · ⑭b THE PRINT (主开发 r9855 / r9857 / r9887): THE PAGE's OWN SOCKETS, from their close events (ms after the press; seen = when the listener went on) ${JSON.stringify(own)}; the close KEPT in the tab's storage, read after the wait ${JSON.stringify(keptClose === undefined ? null : keptClose)}; the browser's /ws events (connections open at the press ${openAtPress.length}) ${JSON.stringify(after.slice(0, 40))}${after.length > 40 ? ` (+${after.length - 40})` : ''}; every read of the home route after the press (ms) ${JSON.stringify(reads.slice(0, 40))}${reads.length > 40 ? ` (+${reads.length - 40})` : ''}`);
  }
  const landedPic = await shot('frontends-lock-signin-landed-en.png', EVQ_MS);   // r9991: the picture AFTER the landing, bounded short, its end said
  const unansweredReads = polls.filter((q) => q.read).length;   // r9991: the wait's reads the page did not answer (each asked again), SAID in the line
  const carriedS = await ev("sessionStorage.getItem('vibespace.lockedFrontends')");
  check(`⑭b A HUB WITH A SIGN-IN (r9143 must 2): the count read BEFORE the lock (${pinnedS}); at the press the page drew ${atPress ? `the toast «${atPress.text}» with ${atPress.actions.includes('Paired frontends…') ? 'its press' : 'NO press'} (seen ${toastSeenMs} ms after it)` : 'NO toast before it left'} — the lock signed it out: its sign-in document asked ${docMs != null ? `${docMs} ms after the press (the browser's own clock)` : 'NOT heard in the wait'}, the page there ${landedMs != null ? `${landedMs} ms after it` : `NOT read there in the wait (its last read: ${JSON.stringify(polls[polls.length - 1] || null)})`}, the words carried in the tab for the next sign-in (${carriedS}); the wait's reads with no page answer: ${unansweredReads} (each bounded ${EVQ_MS} ms and asked again); the picture after the landing: ${landedPic}`,
    in1 === 200 && unl === 200 && signedOn === true && Number.isInteger(pinnedS) && pinnedS >= 1 && unlockedS === true
    && (!atPress || (atPress.text.includes(`Vault locked. Paired frontends that keep working: ${pinnedS} — they read For you only.`) && !atPress.actions.includes('Paired frontends…')))
    && landed === true && !!carriedS && JSON.parse(carriedS).n === pinnedS, { in1, unl, signedOn, pinnedS, unlockedS, atPress, toastSeenMs, docMs, landedMs, carriedS, unansweredReads, landedPic });
  const in2 = await ev(`fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: ${J(SIGN_IN)} }) }).then((r) => r.status)`);
  await openPage('en');
  const after = await until(() => ev(TOAST), 15000);
  const unlockUp = await ev("!!document.getElementById('vault-unlock-dialog')");
  await shot('frontends-lock-signin-after-en.png');
  await ev("[...document.querySelectorAll('.global-toast-action')].find((x) => x.textContent === 'Paired frontends…').click(), true");
  const listS = await until(() => ev("(() => { const d = document.getElementById('frontends-dialog'); if (!d) return null; const r = d.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2)); return { onTop: !!top && d.contains(top) }; })()"), 15000);
  await shot('frontends-lock-signin-list-en.png');
  const leftS = await ev("sessionStorage.getItem('vibespace.lockedFrontends')");
  check(`⑭b …SIGNED IN AGAIN (the vault still locked${unlockUp ? ', its unlock dialog up' : ''}): the carried toast «${after && after.text}» WITH its ONE press, and the press opens the Paired frontends list (on top: ${listS && listS.onTop}); said once (the carry gone: ${leftS === null})`,
    in2 === 200 && !!after && after.text.includes(`Vault locked. Paired frontends that keep working: ${pinnedS} — they read For you only.`) && after.actions.filter((x) => x === 'Paired frontends…').length === 1 && !!listS && listS.onTop === true && leftS === null,
    { in2, after, unlockUp, listS, leftS });
  {   // 主开发 r9862 (4): THE LANDING READER's POSITIVE CONTROL — the reader takes a landing only from a document request heard on this
      // suite's socket; the legs that proved it navigated by the protocol's command, ⑭b's page navigates ITSELF (it sets its address, as
      // the socket's close probe does). Here the page sets its own address to the sign-in: the reader must hear that document request
    const cMark = docs.length, cT0 = Date.now();
    await evq("(location.href = '/login', true)");
    let cDoc = null; while (Date.now() - cT0 < 10000 && cDoc == null) { cDoc = docAt(cMark, '/login', cT0); if (cDoc == null) await sleep(20); }
    const cAt = await until(() => evq("document.readyState === 'complete' ? location.pathname : null"), 10000);
    const cDocs = docs.slice(cMark).map((x) => { try { return new URL(x.params.request.url).pathname; } catch { return '?'; } });
    check(`⑭b CONTROL (主开发 r9862 (4)): a page that sets its OWN address to the sign-in — the landing reader hears its document request (${cDoc} ms after the act; every document request ${JSON.stringify(cDocs)}; the page then at ${cAt})`, cDoc != null, { cDoc, cDocs, cAt });
  }
  // ⑭b RED of r9505's cure: the same road — a page that leaves for the sign-in — with the FIRST read after the act LOST on purpose (cdp()'s
  // stand-in answers it only at its own bound, as the hosted run's evaluate went unanswered). Scaled to a 5 s window: THE RELEASE's FORM
  // (each read bounded 7.5 s — longer than its window, as 30 s was against 20 s — and the landing a read alone) reads NO landing; THE
  // CURE's FORM (each read bounded 0.5 s and asked again; the landing the document's own request, then a read) sees it
  const outS = await ev("fetch('/api/logout', { method: 'POST' }).then((r) => r.status)");
  const leaveFor = async (form) => {
    await cdp('Page.navigate', { url: 'about:blank' });
    await until(() => evq("location.href === 'about:blank' && document.readyState === 'complete' ? true : null"), 5000, 50);
    const t0 = Date.now(), mark = docs.length;
    await cdp('Page.navigate', { url: hub2.url('/login') });   // the act that makes the page leave: the browser's own answer, never the leaving page's
    lostReads.n = 1;
    let landed = null, doc = null;
    while (Date.now() - t0 < 5000 && landed == null) {
      if (form === 'cure' && doc == null) doc = docAt(mark, '/login', t0);
      const x = await evb("(() => ({ at: location.pathname, ready: document.readyState }))()", form === 'cure' ? 500 : 7500);
      if (x && !x.__err && x.at === '/login' && x.ready === 'complete' && (form !== 'cure' || doc != null)) landed = Date.now() - t0;
      await sleep(20);
    }
    const lostLeft = lostReads.n; lostReads.n = 0;
    return { form, landed, doc, lostSpent: lostLeft === 0, ms: Date.now() - t0 };
  };
  const lfCure = await leaveFor('cure'), lfRel = await leaveFor('release');
  check(`⑭b (r9505) the cure's landing wait over a page that leaves for the sign-in, its first read LOST: the document asked ${lfCure.doc} ms after the act, the page read there ${lfCure.landed} ms after it — the lost read asked again`,
    outS === 200 && lfCure.lostSpent === true && lfCure.doc != null && lfCure.landed != null, { outS, lfCure });
  check(`⑭b RED «the release's landing wait» (reads bounded longer than the window, the landing a read alone): its first read lost, it reads NO landing (${lfRel.landed}) in its window — the hosted run's red, reproduced`,
    lfRel.lostSpent === true && lfRel.landed == null, { lfRel });
  // ⑭b RED of r9991's cure (主开发 r9991): the same road, a page that leaves for the sign-in, with a PICTURE asked as it leaves and LOST on
  // purpose (cdp()'s stand-in answers it only at its own bound, as the release's hosted run's picture at the toast is held to have gone
  // unanswered: PROBABLY, not measured). Scaled to a 5 s window: TODAY's FORM (the picture asked inside the wait at its first look, bounded
  // 7.5 s, longer than the window as 30 s was against 20 s) reads NO landing; THE CURE's FORM (no picture inside the wait, the reads bounded
  // 0.5 s and asked again, the picture after the landing, bounded short and its end said) sees it
  const leaveShot = async (form) => {
    await cdp('Page.navigate', { url: 'about:blank' });
    await until(() => evq("location.href === 'about:blank' && document.readyState === 'complete' ? true : null"), 5000, 50);
    const t0 = Date.now(), mark = docs.length;
    await cdp('Page.navigate', { url: hub2.url('/login') });   // the act that makes the page leave: the browser's own answer, never the leaving page's
    lostShots.n = 1;
    let landed = null, doc = null, pic = null;
    while (Date.now() - t0 < 5000 && landed == null) {
      if (form === 'today' && pic == null) { const r = await cdp('Page.captureScreenshot', { format: 'png' }, 7500); pic = r.result && r.result.data ? 'answered' : (r.error && r.error.message) || 'no data'; continue; }   // the toast's picture, inside the wait
      if (doc == null) doc = docAt(mark, '/login', t0);
      const x = await evb("(() => ({ at: location.pathname, ready: document.readyState }))()", 500);
      if (x && !x.__err && x.at === '/login' && x.ready === 'complete' && doc != null) landed = Date.now() - t0;
      await sleep(20);
    }
    if (form === 'cure') { const r = await cdp('Page.captureScreenshot', { format: 'png' }, 500); pic = r.result && r.result.data ? 'answered' : (r.error && r.error.message) || 'no data'; }   // after the landing
    const lostLeft = lostShots.n; lostShots.n = 0;
    return { form, landed, doc, pic, lostSpent: lostLeft === 0, ms: Date.now() - t0 };
  };
  const lsCure = await leaveShot('cure'), lsToday = await leaveShot('today');
  check(`⑭b (r9991) the cure's landing wait over a page that leaves for the sign-in, a picture of it LOST: the document asked ${lsCure.doc} ms after the act, the page read there ${lsCure.landed} ms after it; the picture, asked only after the landing, said its end («${lsCure.pic}»)`,
    lsCure.lostSpent === true && lsCure.doc != null && lsCure.landed != null && /no answer in 500 ms/.test(String(lsCure.pic)), { lsCure });
  check(`⑭b RED «today's landing wait» (the picture asked inside the wait as the page leaves, bounded longer than the window): that picture lost, it reads NO landing (${lsToday.landed}) in its window — the release's hosted red's condition, made at will`,
    lsToday.lostSpent === true && lsToday.landed == null && /no answer in 7500 ms/.test(String(lsToday.pic)), { lsToday });
  await hub2.stop({ signal: 'SIGTERM' });
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
}
report();
