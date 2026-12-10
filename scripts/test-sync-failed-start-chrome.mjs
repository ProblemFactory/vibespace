#!/usr/bin/env node
// test-sync-failed-start-chrome — ROW B-96af (lane bl-windows, 主开发 r11094 / r11097): THE COMPOSER AFTER A DRAFTS START THAT GOT NO
// ANSWER, in a real Chrome over a throwaway hub on a plain copy of THIS working tree. A CAMERA SUITE: its picture is for the coordinator's
// own look; the law (a failed start held as a hold is; a typed draft joined, never written over; the re-ask's steps) is pinned WITH ITS
// REDS in the fast scripts/test-sync-failed-start.mjs. THE SCENE's PLANTS (said here): CDP's Fetch domain fails /api/sync/drafts at the
// page's boot while a conversation holds a stored draft; for ②b a page shim also holds the page's resync (its one message) until let go;
// a stand-in agy (the repo's own fixture) is the chat. Where the window is not back at a reload, the person opens it from its row.
//   ① a chat conversation, a draft typed in its box — stored on the hub
//   ②a only the start's request fails (the socket free): THE LAW — the box shows the stored draft (read by the resync's whole state, or
//      replayed while the store is held) or is EMPTY and says so; never empty and silent (the page's own race picks the road; said)
//   ②b the start fails AND no whole state answers it (the resync held): the box is EMPTY and its placeholder says the drafts cannot be read and that
//      reloading this page loses what is typed — PICTURE u96-1-composer-failed-start
//   ③ both let go: the store's next step reads it — the stored draft lands, nothing written over it
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser, scratchDir as scrubTmpOf } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { armWatchdog } from './suite-watchdog.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c)
import { startChrome } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VNC_ENV = await vncEnv();
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-sync-failed-start-chrome') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ROOT = mintRoot('sync-failed');
const chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
const SCRUB_TMP = scrubTmpOf('stmp-sync-failed-start-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // the start's own temp folder (B-1279's second law)
const PENDS = new Map();
armWatchdog({ capMs: 300e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── THE TREE and THE SEED ──
const wt = path.join(ROOT, 'head');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
const port = await freePort(), home = path.join(ROOT, 'home');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
// THE STAND-IN agy (made-up, talks to nothing: the repo's own fixture behind a launcher in the root) — a chat to hold a draft
const stubDir = path.join(ROOT, 'stub'); fs.mkdirSync(stubDir, { recursive: true });
const stubPath = path.join(stubDir, 'agy');
fs.writeFileSync(stubPath, `#!${process.execPath}\nprocess.env.AGY_STUB_LOG = ${JSON.stringify(stubDir)} + '/stdin.jsonl';\nrequire(${JSON.stringify(path.join(repo, 'scripts/fixtures/antigravity-agy'))});\n`, { mode: 0o755 });
const CWD = path.join(home, 'proj'); fs.mkdirSync(CWD, { recursive: true });
const hub = startHub({ root: ROOT, tree: wt, port, log: 'hub-1', env: { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: '/bin/sh', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', ANTIGRAVITY_CMD: stubPath } });
const up = await hub.ready({ ms: 60000 });
ok(up === true, 'the hub (this tree, seeded) answered /api/home', up ? undefined : hub.log().slice(-800));
const origin = `http://127.0.0.1:${port}`;

// ── raw CDP ──
const CDP_PORT = await freePort();
const started = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ suite: 'test-sync-failed-start-chrome', polls: 120, everyMs: 250, env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const WebSocket = require('ws');
const target = started.target;
if (!target) { ok(false, 'the browser exposed a CDP page target (the door said what it saw)', 'its line above names what it last saw'); report(); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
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
const shot = async (name) => { if (!SHOTS) return; try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(data, 'base64')); } catch { } };
const api = (method, url, body) => evalJs(`(async () => { const r = await fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; })()`);
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { if (!localStorage.getItem('vibespace.lang')) localStorage.setItem('vibespace.lang', 'en'); } catch {}" });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const load = async () => {
  await cdp('Page.navigate', { url: origin + '/' });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })');
  await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
};
// a person's press through THE still door: the target still, under its own point, the press's landing read; a press NOT made is said
const stillPress = stillPresser({ evalJs, cdp });
const press = async (expr, why) => {
  const made = await stillPress('JS:' + expr, { touch: false, timeoutMs: 6000 });
  await sleep(250);
  if (made) return true;
  const l = stillPress.last || {};
  ok(false, `the press was made: ${why}`, `${l.verdict}${l.look ? ` (under its point: ${l.look.under})` : ''}${l.landed && !l.landed.ok ? ` — ${l.landed.why}` : ''}`);
  return false;
};
const VS = (sid) => `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === ${JSON.stringify(sid)}))`;
const KEY = 'Your saved drafts can’t be read right now: what you type stays on this page until they read again — reloading this page loses it';
const DRAFT = 'a stored draft the person has not sent yet';
const storedDraft = (sid) => evalJs(`(async () => { try { const r = await fetch('/api/sync/drafts'); const j = await r.json(); return (j && j.data && j.data[${JSON.stringify('chat:')} + ${JSON.stringify(sid)}]) || null; } catch { return null; } })()`);

try {
  await load();
  // ① a conversation and its stored draft
  await evalJs(`(() => { app.createSession({ cwd: ${JSON.stringify(CWD)}, name: 'standin draft', mode: 'chat', backend: 'antigravity' }); return true; })()`);
  const made = await waitFor(`!!([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v._chatInput && v._chatInput._textarea))`, 20000);
  const sid = made ? await evalJs(`([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v._chatInput)).sessionId`) : null;
  if (sid) { await evalJs(`(() => { (${VS(sid)})._chatInput._textarea.focus(); return true; })()`); await cdp('Input.insertText', { text: DRAFT }); }
  let stored = null; for (let i = 0; i < 40 && stored !== DRAFT; i++) { await sleep(200); stored = sid ? await storedDraft(sid) : null; }
  ok(!!sid && stored === DRAFT, '① a chat conversation, a draft typed in its box — stored on the hub', { sid, stored });
  await sleep(1500);   // the layout's own autosave — the window MAY come back at the reload; where it does not, the person opens it from its row

  // ② the reload: the drafts start gets NO answer (CDP's Fetch fails it; `failed` counts the plant formed)
  let failDrafts = true, failed = 0;
  const onPaused = async (d) => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (m.method !== 'Fetch.requestPaused') return;
    const rid = m.params.requestId;
    try { if (failDrafts && /\/api\/sync\/drafts/.test(m.params.request.url)) { failed++; await cdp('Fetch.failRequest', { requestId: rid, errorReason: 'Failed' }); } else await cdp('Fetch.continueRequest', { requestId: rid }); } catch { }
  };
  // the window MAY come back at the reload; where it does not, the person opens it from its row (as test-draft-focus-chrome does)
  const reopen = async () => {
    let back = await waitFor(`!!(${VS(sid)})?._chatInput?._textarea`, 3000);
    if (!back) { await evalJs(`app.attachSession(${JSON.stringify(sid)}, 'standin draft', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'antigravity' }); true`); back = await waitFor(`!!(${VS(sid)})?._chatInput?._textarea`, 20000); }
    return back;
  };
  const boxOf = () => evalJs(`(() => { const ta = (${VS(sid)})?._chatInput?._textarea; return ta ? { value: ta.value, ph: ta.placeholder } : null; })()`);
  const SETTLED = `(() => { const ta = (${VS(sid)})?._chatInput?._textarea; return !!ta && (ta.value === ${JSON.stringify(DRAFT)} || (ta.value === '' && ta.placeholder === ${JSON.stringify(KEY)})); })()`;   // the draft shown, or empty and said
  // ②b's plant (said here): the page's RESYNC is held — its one `state-resync` message is not sent while the scene holds it (the socket
  // itself is up, the window opens; no other message is touched) — so no whole state answers the failed start until the scene lets go
  const HOLD_RESYNC = "(() => { const P = window.WebSocket && window.WebSocket.prototype; if (!P || P.__vsHeldResync) return; window.__vsResyncHeld = true; const send = P.send; P.send = function (d) { try { if (window.__vsResyncHeld && typeof d === 'string' && d.indexOf('\"type\":\"state-resync\"') >= 0) return; } catch { } return send.call(this, d); }; P.__vsHeldResync = true; })();";
  sock.on('message', onPaused);
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/sync/drafts*', requestStage: 'Request' }] });
  let holdId = null;
  try {
    // ②a ONLY the start's request fails, the socket free — THE LAW on this road: the box shows the stored draft or it is EMPTY and says
    // so; never empty and silent. The page's own race (the socket's open against the start's failure) picks one of three roads, each
    // said, none judged: READ (the resync named the failed store, the hub's whole state landed); SHOWN WHILE HELD (the resync went
    // first, the hub replayed the draft's op, the failure then held the store — typing is kept and joined); SAID (empty, the clause)
    await load();
    const aBack = sid ? await reopen() : false;
    if (aBack) await waitFor(SETTLED, 10000);
    const A = aBack ? await boxOf() : null;
    const aRead = !!A && A.value === DRAFT && A.ph !== KEY, aShown = !!A && A.value === DRAFT && A.ph === KEY, aSaid = !!A && A.value === '' && A.ph === KEY;
    console.log(`  · ②a's road: ${aRead ? 'READ — the socket\'s first resync named the failed store, the hub\'s whole state landed' : aShown ? 'SHOWN WHILE HELD — the resync went first, the hub replayed the draft\'s op, the failure then held the store' : aSaid ? 'SAID — empty, the clause; the steps ask it again' : 'none of the three'} (failed requests: ${failed})`);
    ok(failed > 0 && (aRead || aShown || aSaid), '②a (a SCENE: any of three roads — not counted as a leg, r11162 J8) only the drafts start\'s request fails (the socket free): the box shows the stored draft (read by a whole state, or replayed by the socket while the store is held) or is EMPTY and says so — never empty and silent', { failed, A });
    // ②b the start fails AND no whole state answers it (the page's resync held): the box is EMPTY and says it — the picture
    failed = 0;
    holdId = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: HOLD_RESYNC })).identifier;
    const heldReady = await Promise.race([load().then(() => true), sleep(40000).then(() => false)]);
    if (!heldReady) console.log('  · ②b: the page was not ready within 40 s with its resync held — the scene goes on and says what it sees');
    const bBack = sid ? await reopen() : false;
    if (bBack) await waitFor(SETTLED, 10000);
    const B = bBack ? await boxOf() : null;
    ok(failed > 0 && !!B && B.value === '' && B.ph === KEY, '②b the drafts start got NO answer and no whole state answers it: the box is EMPTY (never the stored draft taken for none) and its placeholder says the drafts cannot be read and that reloading this page loses what is typed', { failed, B });
    await shot('u96-1-composer-failed-start');
    // ③ both let go: the store's next step (5 s, then 15 s more) asks the start again and reads it
    failDrafts = false;
    await evalJs('(() => { window.__vsResyncHeld = false; return true; })()');
    const landed = await waitFor(`(${VS(sid)})._chatInput._textarea.value === ${JSON.stringify(DRAFT)}`, 30000);
    const C = landed ? await boxOf() : null;
    ok(landed && !!C && C.ph !== KEY && (await storedDraft(sid)) === DRAFT, '③ both let go: the store\'s next step asks the start again and reads it — the stored draft lands in the box, the clause is gone, and the hub keeps the draft (nothing written over it)', { C });
  } finally { failDrafts = false; try { if (holdId) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: holdId }); } catch { } try { await cdp('Fetch.disable'); } catch { } sock.off('message', onPaused); }
} catch (e) {
  ok(false, 'the scenes ran', e && e.stack);
}
ok(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 5));
report();
