#!/usr/bin/env node
// test-old-mail-scene-chrome — U3c unit C (lane lg-providers, 主开发 r11120 C6; r11656): THE OLDER MAILS' RUN, END TO END, IN A BROWSER.
// HEAVY: a throwaway worktree's server (hub-boot.mjs) with Google answered by scripts/fixtures/channels-vendor-stub.cjs (no vendor call
// leaves the machine) and a SUITE-OWNED preload: it turns the run ON for this hub only (the switch is the coordinator's — no product code
// turns it on), answers the old mails' thread reads and the labels listing (made-up ids, no real mailbox), and connects TWO Gmail
// accounts by the engine's own consent road (the loopback; the token exchange the stub's). Account A reads its inbox: three
// conversations of one old mail each (stored as a release before bodies were kept). Account B reads LABELS WHOSE NAMES CANNOT BE READ
// (a name its listing does not hold): its run holds by that name and says nothing on its page. NOTHING of the run is a card, a push, a
// toast or an item: only the account's own page lines.
//   ① THE START (C5): each account given its state by the run's own road (the store's ledger), the first ask after its own live pass
//   ② THE WORKING LINE (C3) on A's own page while the run works (its second conversation's read HELD by the suite's mark)  pictures 1 (en), 2 (zh)
//   ③ B — the names that cannot be read: no line on its page, not one read of its conversations
//   ④ A HOLD A PERSON MUST LIFT (r11839 M2): the second conversation's read refused for its scope — A's line says it, the hold is the
//      ACCOUNT needing the person: its section opens by itself at the page's first draw, and folded its head counts it          pictures 3, 4
//   ④b A WAIT NEEDS NOBODY (主开发 r15475): a storage limit set (the suite's own switch of the setting) — A's section stays folded and its
//      head says nothing of it; the press that unfolds it shows the line                                                       pictures 5, 6
//   ④c A CONVERSATION THE PERSON OPENED GOES FIRST (主开发 r15490): the third opened while the limit stands; the limit removed, it is asked for
//      before the second, and its formatted part is drawn in the window that stood open                                    picture 7
//   ⑤ THE END LINE (C2) WHILE A's SECTION IS FOLDED (r11839 M2): A's run ends — the folded section holds the line
//      hidden and NO seen mark is written; the press that unfolds it shows «The full text of 3 older mails was fetched.» and marks it
//                                                                                                                         pictures 8, 9
//   ⑥ SEEN ONCE: the next page draws no end line                                                                          picture 10 (en)
// Shots: the kit's --shots folder (VS_UI_SHOTS_DIR), else a scratch folder; <n>-<scene>-<lang>.png, run.log.
// Requires google-chrome (SKIP without). Run: node scripts/test-old-mail-scene-chrome.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub boot (§57c)
import { frontState, becameFront, frontShot, bringTab } from './cdp-front-shot.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { buildClientBundle } from './client-bundle.mjs';
import { checker, verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice: THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';
const SCRUB_TMP = scrubTmpOf('stmp-old-mail-scene-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const TRANSCRIPT = [];
const { ok, report } = checker({ log: (l) => { TRANSCRIPT.push(String(l)); console.log(l); } });
const say = (l) => { TRANSCRIPT.push(String(l)); console.log(l); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
const PORT = await freePort(), CDP_PORT = await freePort();
const ROOT = mintRoot('old-mail-scene'), wt = path.join(ROOT, 't');
const fakeHome = path.join(ROOT, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(ROOT, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-old-mail-scene-chrome') : scratch('old-mail-scene-shots');
fs.mkdirSync(SHOTS, { recursive: true });
process.on('exit', () => { try { fs.writeFileSync(path.join(SHOTS, 'run.log'), TRANSCRIPT.join('\n') + '\n'); } catch { } });
const DONE = path.join(ROOT, 'seeded.json'), HOLD2 = path.join(ROOT, 'hold-second-read'), CALLS = path.join(ROOT, 'run-calls.ndjson'), PRELOAD = path.join(ROOT, 'old-mail-scene-preload.cjs');
const LIMIT = path.join(ROOT, 'storage-limit-set');   // r11839 M2: while this file stands the hub reads a storage limit (64 MB) — the suite's own switch of the setting
const NARROW = path.join(ROOT, 'second-read-refused');   // r15475: while this file stands the second conversation's read is refused for its scope — a hold a person must lift
const STUB = path.join(ROOT, 'stub'); fs.mkdirSync(STUB, { recursive: true });
fs.writeFileSync(path.join(STUB, 'mode.json'), JSON.stringify({ email: 'member.a@example.invalid', refresh: 'ok', expiresIn: 3600 }));
// the hub's Google client by the env rung (no presets file written or named)
const DRIVE_CLIENTS = JSON.stringify([{ key: 'channels', label: 'Channels', clientId: 'ch.apps.googleusercontent.com', clientSecret: ['channels', 'secret', '0000'].join('-') }]);
fs.writeFileSync(HOLD2, 'held by the suite until its working-line pictures\n');

// ── THE SUITE-OWNED PRELOAD (never loaded by product code) ──
fs.writeFileSync(PRELOAD, `'use strict';
const Module = require('module'), path = require('path'), fs = require('fs'), http = require('http');
const WT = process.cwd(), ENG = path.join(WT, 'src/server/channels-engine.js');
const DONE = ${JSON.stringify(DONE)}, HOLD2 = ${JSON.stringify(HOLD2)}, CALLS = ${JSON.stringify(CALLS)}, LIMIT = ${JSON.stringify(LIMIT)}, NARROW = ${JSON.stringify(NARROW)};
const sleep = (ms) => new Promise((z) => setTimeout(z, ms));
const b64u = (s) => Buffer.from(s, 'utf-8').toString('base64url');
const HTML = '<html><body><h2>Your parking is confirmed</h2><p>Booking <b>P-123</b>.</p></body></html>';
const T0 = Date.now(), CONVS = ['thr_old_0001', 'thr_old_0002', 'thr_old_0003'], CONV_B = 'thr_old_0101';
const mail = (id, conv, at) => ({ id, threadId: conv, internalDate: String(at), snippet: 'Your parking is confirmed.', labelIds: ['INBOX'],
  payload: { mimeType: 'multipart/alternative', partId: '', headers: [{ name: 'From', value: 'Parking desk <no-reply@parking.example>' }, { name: 'Subject', value: 'Your parking is confirmed' }, { name: 'To', value: 'member.a@example.invalid' }],
    parts: [{ partId: '0', mimeType: 'text/plain', headers: [], body: { data: b64u('Your parking is confirmed. Booking P-123.'), size: 40 } }, { partId: '1', mimeType: 'text/html', headers: [], body: { data: b64u(HTML), size: HTML.length } }] } });
const MAILS = { thr_old_0001: [mail('m-old-1', 'thr_old_0001', T0 - 5 * 86400e3)], thr_old_0002: [mail('m-old-2', 'thr_old_0002', T0 - 4 * 86400e3)], thr_old_0003: [mail('m-old-3', 'thr_old_0003', T0 - 3 * 86400e3)], thr_old_0101: [mail('m-old-b', 'thr_old_0101', T0 - 6 * 86400e3)] };
// THE OLD MAILS' READS and THE LABELS LISTING, answered here; every other Google call to the vendor stub (loaded first by NODE_OPTIONS)
const stubFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  let u = null; try { u = new URL(String(url)); } catch { }
  if (u && u.hostname === 'gmail.googleapis.com') {
    const p = u.pathname.replace(/^\\/gmail\\/v1\\/users\\/me/, '');
    const auth = String((init.headers && (init.headers.Authorization || init.headers.authorization)) || '');
    const tok = auth.replace(/^Bearer\\s+/i, '');
    const cid = Object.keys(MAILS).find((c) => p === '/threads/' + c);
    if (cid) {
      if (cid === 'thr_old_0002') while (fs.existsSync(HOLD2)) await sleep(100);
      fs.appendFileSync(CALLS, JSON.stringify({ at: Date.now(), path: p, token: tok.slice(-6) }) + '\\n');
      if (cid === 'thr_old_0002' && fs.existsSync(NARROW)) return new Response(JSON.stringify({ error: { code: 403, message: 'Request had insufficient authentication scopes.', errors: [{ reason: 'ACCESS_TOKEN_SCOPE_INSUFFICIENT' }] } }), { status: 403, headers: { 'content-type': 'application/json' } });
      return new Response(JSON.stringify({ id: cid, historyId: '900', messages: MAILS[cid] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (p === '/labels') { fs.appendFileSync(CALLS, JSON.stringify({ at: Date.now(), path: p, token: tok.slice(-6) }) + '\\n'); return new Response(JSON.stringify({ labels: [{ id: 'Label_7', name: 'Receipts', type: 'user' }] }), { status: 200, headers: { 'content-type': 'application/json' } }); }
  }
  return stubFetch(url, init);
};
const get = (url) => new Promise((resolve) => { http.get(url, (res) => { res.resume(); res.on('end', () => resolve(res.statusCode)); }).on('error', () => resolve(0)); });
const orig = Module._load;
let wrapped = false, seeded = false;
Module._load = function (request, parent, isMain) {
  const m = orig.apply(this, arguments);
  if (!wrapped && m && typeof m.create === 'function') {
    let f = null; try { f = Module._resolveFilename(request, parent, isMain); } catch { }
    if (f === ENG) { wrapped = true; const c0 = m.create; m.create = function (o = {}, ...rest) {
      // THE SWITCH is the hub's own since the wiring unit (主开发 r14829: the channels' wiring hands oldMailOn true) — this suite no longer
      // patches it (r14858 (5)). The suite keeps two things of its own: the run's first ask not held a whole minute (the scene is short)
      // and the storage limit read as set while the suite's mark stands (r11839 M2: a person's setting, here the suite's)
      const ss = o.serverSetting;
      const e = c0.call(this, { ...o, oldMailFirstAskMs: 0, serverSetting: (k) => (k === 'channels.attachmentBudgetMB' && fs.existsSync(LIMIT) ? 64 : (typeof ss === 'function' ? ss(k) : undefined)) }, ...rest);
      // r14858 (round 385's must, shape (a)): THE RUN's START IS THE ENGINE's OWN, once a process, at its start — the scene's two accounts
      // must stand at a start, as a person's accounts do at the restart onto this release: the FIRST boot seeds them (its start finds no
      // mail account and records nothing), then the suite RESTARTS the hub (its data kept) and that start gives both their state; the
      // second boot seeds nothing (the seed's own mark stands)
      if (!seeded && !fs.existsSync(DONE)) { seeded = true; seed(e).catch((err) => { try { fs.writeFileSync(DONE, JSON.stringify({ failed: String((err && err.stack) || err) })); } catch { } }); }
      return e; }; }
  }
  return m;
};
async function connectOne(e, opts, code) {
  const r = await e.connect('gmail', opts);
  await get(r.flow.redirectUri + '/?state=' + new URL(r.flow.consentUrl).searchParams.get('state') + '&code=' + code);
  const id = r.adapter.id;
  const rec = () => e.store.adapters.live().adapters.find((x) => x.id === id);
  for (let i = 0; i < 600 && !(rec() && rec().lastPass); i++) await sleep(100);
  if (!(rec() && rec().lastPass)) throw new Error(id + ': its first pass never landed');
  await e.idle(id);
  return id;
}
async function seed(e) {
  for (let i = 0; i < 600 && typeof e.connect !== 'function'; i++) await sleep(100);
  await sleep(1500);   // the engine started (the first boot's start: no mail account yet — the run's start comes at the restart, r14858)
  const gm = require(path.join(WT, 'src/channels/gmail.js'));
  const oldRecordOf = (id, m) => { const r = gm.toRecord(id, m.threadId, { ...m, payload: { ...m.payload, mimeType: 'text/plain', parts: undefined, body: { data: b64u('Your parking is confirmed. Booking P-123.') } } }, {}); if (r.raw) delete r.raw.textForm; return r; };
  const land = async (id, convs) => {
    await e.store.index.update(() => { for (const c of convs) { const en = e.store.index.entry(id, c); en.title = 'Your parking is confirmed'; en.kind = 'thread'; en.lastAt = T0; en.listedAt = T0; } });
    for (const c of convs) await e.store.appendRecords(id, c, MAILS[c].map((m) => oldRecordOf(id, m)));
  };
  const a = await connectOne(e, { clientPreset: 'channels' }, 'auth-code-a');
  await land(a, CONVS);
  const b = await connectOne(e, { clientPreset: 'channels', newAccount: true }, 'auth-code-b');
  await e.store.adapters.update((ad) => { const r0 = ad.adapters.find((x) => x.id === b); r0.options = { ...(r0.options || {}), scope: 'labels', labels: 'Nowhere' }; });   // a label name its listing does not hold
  await land(b, [CONV_B]);
  fs.writeFileSync(DONE, JSON.stringify({ a, b }));
}
`);

// ── throwaway worktree + WORKING-TREE overlay ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'scripts/fixtures']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });

const bootHub = () => startHub({ root: ROOT, tree: wt, port: PORT, nodeArgs: ['--require', PRELOAD], env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '',
  VIBESPACE_GDRIVE_CLIENTS: DRIVE_CLIENTS, NODE_OPTIONS: `--require ${path.join(wt, 'scripts/fixtures/channels-vendor-stub.cjs')}`, VS_VENDOR_STUB_DIR: STUB } });
let hub = bootHub();

const up = await hub.ready({ ms: 60000 });
ok(verdictOf(up), 'the worktree server booted through hub-boot.mjs (the vendor stub and the suite\'s preload)');
let seeded = null;
for (let i = 0; i < 480 && !seeded; i++) { try { seeded = JSON.parse(fs.readFileSync(DONE, 'utf8')); } catch { } if (!seeded) await sleep(250); }
ok(!!(seeded && seeded.a && seeded.b), `the preload connected two Gmail accounts by the engine's own consent road and stored their old mails (${JSON.stringify(seeded).slice(0, 400)})`);
const A = seeded && seeded.a, B = seeded && seeded.b;
// r14858 (shape (a)): THE RESTART ONTO THIS RELEASE — the accounts stand now, and the run's start is the engine's own at a start: the hub
// is ended (graced: SIGTERM first, so its stores land) and started again over the same data; that start gives each account its state
{
  const first = hub, ended = first.stop({});
  let gone = false;
  for (let i = 0; i < 200 && !(gone = first.child.exitCode !== null || !!first.child.signalCode); i++) await sleep(100);
  hub = bootHub();
  const again = await hub.ready({ ms: 60000 });
  ok(gone && ended.left.length === 0 && verdictOf(again), `THE RESTART: the first hub ended (${ended.signalled.length} by identity, ${ended.left.length} left) and the hub came up again over its data, its two accounts standing at its start`, { gone, left: ended.left });
}
// The browser starts AFTER the restart: its HOME lies in the root (hub-boot rule 9), so a hub's stop ends it with everything rooted
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });

// ── CDP: one page, in front; every picture through frontShot ──
const WebSocket = require('ws');
const FS = frontState();
const tgt = await waitPageTarget(CDP_PORT, { child: chrome });
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((res) => ws.on('open', res));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const bring = bringTab(CDP_PORT, tgt.id);
becameFront(FS, tgt.id, bring);
await cdp('Runtime.enable'); await cdp('Page.enable');
const evaljs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result && r.result.result ? r.result.result.value : undefined; };
const shot = async (name) => frontShot(FS, tgt.id, bring, async () => { const { result } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(result.data, 'base64')); return name; }, { name: `picture ${name}`, say });
let langScript = null;
async function load(lang) {
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` })).result.identifier;
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  for (let i = 0; i < 160; i++) { try { if (await evaljs("!!(window.app && window.app.wm && window.app.sidebar) && !document.getElementById('loading-screen')")) return true; } catch { } await sleep(250); }
  return false;
}
/** the Channels rail, the attention view, the Accounts part and the account's own card opened (a person's presses) → the card's run line (or null) */
const cardLine = (id) => evaljs(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const sb = window.app.sidebar; if (!sb._railEl) return { rail: false };
  const shown = (el) => !!el && el.getClientRects().length > 0;   // the rail opened once — a second press would close it
  if (!shown(document.querySelector('.rail-panel-channels'))) sb._railGo('channels'); let p = null; for (let i = 0; i < 80 && !shown(p = document.querySelector('.rail-panel-channels')); i++) await sleep(250); if (!shown(p)) return { panel: false };
  const focus = p.querySelector('.chan-view-btn[data-view="focus"]'); if (focus) { focus.click(); await sleep(300); }
  const part = p.querySelector('.chan-part[data-part="accounts"]'); if (part && part.classList.contains('chan-part-collapsed')) part.querySelector('.chan-part-head').click();
  const card = () => p.querySelector('.chan-sec[data-adapter=${JSON.stringify(id)}]'); for (let i = 0; i < 40 && !card(); i++) await sleep(100); if (!card()) return { card: false };
  if (card().classList.contains('chan-collapsed')) card().querySelector('.chan-sec-head').click();
  await sleep(300); const line = card().querySelector('[data-chan-old-mail]'); if (line) line.scrollIntoView({ block: 'center' });
  return { card: true, line: line ? { kind: line.dataset.chanOldMail, text: line.textContent.trim() } : null }; })()`);
/** the rail and the Accounts part opened, the account's section LEFT AS IT IS (no press on its head) → its fold, its run line (and whether it is
 *  VISIBLE), the folded head's need words */
const cardPeek = (id) => evaljs(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const sb = window.app.sidebar; if (!sb._railEl) return { rail: false };
  const shown = (el) => !!el && el.getClientRects().length > 0;
  if (!shown(document.querySelector('.rail-panel-channels'))) sb._railGo('channels'); let p = null; for (let i = 0; i < 80 && !shown(p = document.querySelector('.rail-panel-channels')); i++) await sleep(250); if (!shown(p)) return { panel: false };
  const focus = p.querySelector('.chan-view-btn[data-view="focus"]'); if (focus) { focus.click(); await sleep(300); }
  const part = p.querySelector('.chan-part[data-part="accounts"]'); if (part && part.classList.contains('chan-part-collapsed')) part.querySelector('.chan-part-head').click();
  const card = () => p.querySelector('.chan-sec[data-adapter=${JSON.stringify(id)}]'); for (let i = 0; i < 40 && !card(); i++) await sleep(100); if (!card()) return { card: false };
  await sleep(300); const c = card(), line = c.querySelector('[data-chan-old-mail]'), need = c.querySelector('.chan-sec-fold-need');
  return { card: true, folded: c.classList.contains('chan-collapsed'), need: need && shown(need) ? need.title : '', line: line ? { kind: line.dataset.chanOldMail, text: line.textContent.trim(), visible: shown(line) } : null }; })()`);
const pressHead = (id) => evaljs(`(() => { const c = document.querySelector('.rail-panel-channels .chan-sec[data-adapter=${JSON.stringify(id)}]'); if (!c) return false; c.querySelector('.chan-sec-head').click(); return true; })()`);
const seenOf = (id) => evaljs(`fetch('/api/user-state').then((r) => r.json()).then((s) => (s && s.channelsOldMailSeen && s.channelsOldMailSeen[${JSON.stringify(id)}]) || null)`);
async function waitLine(id, cond, ms = 120000) { const t0 = Date.now(); let v = null; for (;;) { v = await cardLine(id); if (v && cond(v)) return { ok: true, v }; if (Date.now() - t0 > ms) return { ok: false, v }; await sleep(1000); } }
const zhRow = (k) => { const line = fs.readFileSync(path.join(repo, 'src/lib/i18n-zh.js'), 'utf8').split('\n').find((x) => x.trim().startsWith(JSON.stringify(k) + ':')); return line ? JSON.parse(line.trim().replace(/^"(?:[^"\\]|\\.)*":\s*/, '').replace(/,\s*(\/\/.*)?$/, '')) : null; };
const callsOf = () => { try { return fs.readFileSync(CALLS, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
const WORKING = 'Fetching the full text of older mails — ', ZH_WORKING = (zhRow('Fetching the full text of older mails — how long it takes could not be counted (at most {k} conversations a minute).') || '').split('——')[0].trim();

try {
  ok(!!ZH_WORKING, `the zh working line's words are read from the tree (${ZH_WORKING})`);
  console.log('① the start: each account given its state by the run\'s own road');
  const st = (id) => { try { return JSON.parse(fs.readFileSync(path.join(wt, 'data/channels', id, 'old-mail.json'), 'utf8')); } catch { return null; } };
  let sa = null; for (let i = 0; i < 240 && !(sa = st(A)); i++) await sleep(500);
  const led = (() => { try { return JSON.parse(fs.readFileSync(path.join(wt, 'data/channels/files-moved.json'), 'utf8')); } catch { return null; } })();
  ok(!!sa && sa.pass === 1 && !!st(B) && !!(led && led.applied && led.applied['2026-12-old-mail-start']), 'THE START: both accounts given their state (pass 1), recorded once in the store\'s own ledger', { a: sa && sa.pass, ledger: led && led.applied });

  console.log('② the working line on A\'s own page while the run works');
  ok(verdictOf(await load('en')), 'the page loaded the app (en)');
  const w = await waitLine(A, (v) => !!(v.line && v.line.text.startsWith(WORKING)));
  ok(w.ok && w.v.line.kind === 'working', `C3: A's own page says the working line (${w.v && w.v.line && w.v.line.text})`, w.v);
  await shot('1-working-en');
  ok(verdictOf(await load('zh')), 'the page loaded the app (zh)');
  const wz = await waitLine(A, (v) => !!(v.line && v.line.text.startsWith(ZH_WORKING)));
  ok(wz.ok, `C3 in zh: ${wz.v && wz.v.line && wz.v.line.text}`, wz.v);
  await shot('2-working-zh');

  console.log('③ B — the names that cannot be read: no line, not one read of its conversations');
  const vb = await cardLine(B);
  const bReads = callsOf().filter((c) => c.path === '/threads/thr_old_0101').length;
  ok(vb && vb.card === true && vb.line === null && bReads === 0, `B's page says nothing of the run (a scope it can only hold), and its old conversation was never read (${bReads})`, vb);

  console.log('④ a hold a person must lift (r11839 M2): the second conversation\'s read refused for its scope — the account needing the person, open by itself, counted when folded');
  fs.writeFileSync(NARROW, 'refused by the suite\n');
  fs.rmSync(HOLD2, { force: true });   // the held read goes on and is refused: the run holds by «scope-narrowed»
  const LIMIT_WORDS = 'Older mails wait while a storage limit is set; remove it to keep their full text.', SCOPE_WORDS = "Older mails wait: this account's access no longer covers reading mail.";
  const noFolds = () => evaljs("fetch('/api/user-state', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ channelsPanelFolds: {} }) }).then((r) => r.ok)");   // no fold choice left from the presses before: the page's own default decides
  const peekUntil = async (words) => { let p = null; for (let i = 0; i < 60 && !(p && p.line && p.line.text === words); i++) { await load('en'); p = await cardPeek(A); if (!(p && p.line && p.line.text === words)) await sleep(1000); } return p; };
  ok(verdictOf(await load('en')), 'the page loaded the app (en)');
  await noFolds();
  const hp0 = await peekUntil(SCOPE_WORDS);
  ok(!!(hp0 && hp0.line && hp0.line.text === SCOPE_WORDS), 'the hold stands on A\'s page (its access no longer covers reading mail)', hp0);
  // the page decides a section's fold at its FIRST draw and holds it (a need that comes later raises the folded head, it never opens the
  // list under the person's hand): the page that first saw the hold may have drawn A before it came — a fresh page draws it with the hold
  ok(verdictOf(await load('en')), 'a fresh page: its first draw already holds the hold');
  const hp = await cardPeek(A);
  ok(hp && hp.card === true && hp.folded === false && hp.line && hp.line.kind === 'hold' && hp.line.visible === true,
    `M2: a person's hold opens A's section BY ITSELF at the page's first draw — the line in sight: «${hp && hp.line && hp.line.text}»`, hp);
  await shot('3-hold-open-en');
  await pressHead(A); await sleep(500);
  const hf = await cardPeek(A);
  ok(hf && hf.folded === true && /^1 need attention$/.test(hf.need), `M2: folded by a press, A's head still says it — «${hf && hf.need}»`, hf);
  await shot('4-hold-folded-en');

  console.log('④b a wait needs nobody (主开发 r15475): the storage limit set — A\'s section stays folded, its head says nothing of it; the press that unfolds it shows the line');
  fs.rmSync(NARROW, { force: true });
  fs.writeFileSync(LIMIT, 'a storage limit, set by the suite\n');   // the storage setting changed = the person's act: the hold is lifted, and under a limit the run waits
  await noFolds();
  const lp0 = await peekUntil(LIMIT_WORDS);
  ok(!!(lp0 && lp0.line && lp0.line.text === LIMIT_WORDS && lp0.line.kind === 'wait'), 'the wait stands on A\'s page (the storage limit read as set)', lp0);
  ok(verdictOf(await load('en')), 'a fresh page: its first draw already holds the wait');
  const lp = await cardPeek(A);
  ok(lp && lp.card === true && lp.folded === true && lp.need === '' && lp.line && lp.line.kind === 'wait' && lp.line.visible === false,
    `r15475: with a storage limit set A's section stays FOLDED by itself and its head asks nothing of the person («${lp && lp.need}»)`, lp);
  await shot('5-limit-folded-en');
  await pressHead(A); await sleep(500);
  const lo = await cardPeek(A);
  ok(lo && lo.folded === false && lo.line && lo.line.visible === true && lo.line.text === LIMIT_WORDS, `r15475: the press that unfolds A shows the one line — «${lo && lo.line && lo.line.text}»`, lo);
  await shot('6-limit-line-en');
  await pressHead(A); await sleep(500);   // folded again: ⑤'s end line comes while the section is folded

  console.log('④c a conversation the person opened goes first, and its window shows the full text where it stands (主开发 r15490): the third opened while the run waits, the second still owed');
  const winState = () => evaljs(`(() => { const w = window.__old, r = w && w.content.querySelector('.chanmsg[data-vid="m-old-3"]'); return { row: !!r, mail: !!(r && r.querySelector('.chanmail')), frame: !!(r && r.querySelector('.chanmail-frame')) }; })()`);
  await evaljs(`(() => { window.__old = window.app.openChannel(${JSON.stringify(A)}, 'thr_old_0003'); return true; })()`);
  let ws0 = null; for (let i = 0; i < 80 && !(ws0 && ws0.row); i++) { ws0 = await winState(); if (!ws0.row) await sleep(250); }
  await sleep(2000);   // what the opening itself reads of the conversation is over
  ws0 = await winState();
  ok(ws0.row && !ws0.mail, 'the opened old mail stands in its window as it was stored: its text alone, no formatted part', ws0);
  const c1 = callsOf().length;
  fs.rmSync(LIMIT, { force: true });   // the limit removed: the run goes on to its end
  let ws1 = null; for (let i = 0; i < 240 && !(ws1 && ws1.mail); i++) { ws1 = await winState(); if (!ws1.mail) await sleep(250); }
  const firstRead = (callsOf().slice(c1).find((c) => /^\/threads\/thr_old_000[123]$/.test(c.path)) || {}).path;
  ok(ws1.row && ws1.mail && firstRead === '/threads/thr_old_0003', `the opened conversation is asked for before the one the run stood at (${firstRead}), and its formatted part is drawn in the window that stood open — no second opening`, { ws1, firstRead });
  for (let i = 0; i < 40 && !(await winState()).frame; i++) await sleep(250);
  await shot('7-opened-en');
  await evaljs('(() => { window.app.wm.closeWindow(window.__old.id); return true; })()'); await sleep(2500);   // the pages after this one draw no window (the layout saves itself two seconds after a change)

  console.log('⑤ the end line while A\'s section is folded (r11839 M2): drawn hidden, never marked seen; the press that unfolds it shows it and marks it');
  let endDisk = null; for (let i = 0; i < 360 && !(endDisk && endDisk.written === true); i++) { endDisk = st(A); if (!(endDisk && endDisk.written === true)) await sleep(500); }
  ok(!!(endDisk && endDisk.written === true), 'A\'s run ended: its end written in its state', endDisk && { kept: endDisk.kept, written: endDisk.written });
  ok(verdictOf(await load('en')), 'the page loaded the app (en)');
  let fe = null; for (let i = 0; i < 60 && !(fe && fe.line && fe.line.kind === 'end'); i++) { fe = await cardPeek(A); if (!(fe && fe.line && fe.line.kind === 'end')) await sleep(1000); }
  await sleep(3000);   // more draws of the folded section: none of them may mark the line seen
  const seenFolded = await seenOf(A), fe2 = await cardPeek(A);
  ok(fe && fe.folded === true && fe.line && fe.line.kind === 'end' && fe.line.visible === false && fe2.line && fe2.line.visible === false && seenFolded === null,
    `M2: the end line drawn into the FOLDED section is hidden there and NOT marked seen (${J(seenFolded)}) — it is still owed`, { fe, seenFolded });
  await shot('8-end-folded-en');
  await pressHead(A); await sleep(500);
  const fo = await cardPeek(A);
  let seenOpen = null; for (let i = 0; i < 20 && !seenOpen; i++) { seenOpen = await seenOf(A); if (!seenOpen) await sleep(250); }
  ok(fo && fo.folded === false && fo.line && fo.line.visible === true && fo.line.text === 'The full text of 3 older mails was fetched.' && typeof seenOpen === 'string' && seenOpen.length > 0,
    `C2 + M2: the press that unfolds A shows «${fo && fo.line && fo.line.text}» — and marks it seen then (${seenOpen})`, { fo, seenOpen });
  if (fo && fo.line && fo.line.visible) await evaljs(`(() => { const l = document.querySelector('.rail-panel-channels .chan-sec[data-adapter=${JSON.stringify(A)}] [data-chan-old-mail]'); if (l) l.scrollIntoView({ block: 'center' }); return true; })()`);
  await shot('9-end-en');
  const aReads = callsOf().filter((c) => /^\/threads\/thr_old_000[123]$/.test(c.path)), by = (c) => aReads.filter((x) => x.path === `/threads/${c}`).length;
  ok(by('thr_old_0001') === 1 && by('thr_old_0002') === 2 && by('thr_old_0003') >= 1,
    `one read a conversation, and the second's twice — refused for its scope, then asked again once the limit was removed; not one more while the hold or the limit stood (the third's own window reads it too, as any opened conversation's): ${aReads.map((c) => c.path).join(', ')}`);

  console.log('⑥ seen once: the next page draws no end line');
  ok(verdictOf(await load('en')), 'the page loaded the app again (en)');
  await sleep(2000);
  const after = await cardLine(A);
  ok(after && after.card === true && after.line === null, 'C2: the end line stood until the page was seen once — the next page draws none', after);
  await shot('10-seen-en');
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 5).join(' · ') : e}`); }
try { ws.close(); } catch { }
report();
