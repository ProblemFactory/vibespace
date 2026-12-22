#!/usr/bin/env node
// test-upload-progress-chrome — B-bf17 (主开发 r8013 / r8019, lane bl-scratch — the owner's ask) IN A REAL BROWSER (heavy, chrome): an
// upload's ONE line for the whole batch — percent, the bytes of the whole, its speed and its time left — in the chat window and in the
// file explorer, formed by the browser's OWN network: DevTools' upload throttling for the bytes (Network.emulateNetworkConditions) and
// the request held at the Fetch domain for the stall and for «sent, being written…» — never by a size against the machine or a sleep.
// A worktree hub (scripts/hub-boot.mjs) with the FAKE agy behind the real wrapper (test-agy-attach-chrome's road: a chat made by the
// page's own createSession, no vendor CLI) and a headless Chrome through the door (cdp-page-target startChrome). English and Chinese, a
// desktop and a phone; each leg judges the DRAWN words and their FORM (one line where the line's own width holds it, else two; each
// drawn line ONE line, never wrapped, never cut with dots):
//   THE CHAT WINDOW's LINE (above the box it types in, never over it):
//   ① one large file midway: «NN% · x MB / 12.0 MB · y MB/s · about … left»
//   ② several files (45: 40 small ones in the first request, 5 large in the second): «40 of 45 files» (the hub-answered count) in front
//   ③ the stall: the second request held before its first byte — «no progress for N sec», N growing; no speed, no time left
//   ④ every byte sent, the answer held: «4.0 MB / 4.0 MB · sent, being written…» — no percent, no time left
//   THE FILE EXPLORER (the listing's FIRST row while the upload runs — no click; each file's own row keeps its percent; the Upload
//   popover's entry says the two lines):
//   ⑤ one large file midway  ⑥ several files: «N of 8 files sent» (the one multipart knows what it SENT, never «done»)
//   ⑦ every byte sent, the answer held: «sent, being written…»
//   ⑫ r15592: SEVERAL files in the one request, every byte sent, the answer held: «8 of 8 files sent · 3.0 MB / 3.0 MB · being written…» —
//      «sent» is said once
//   ⑧ r8019 (d): the reporting sender's request carries the page's own Origin, Sec-Fetch-* and cookie, as the fetch before it does —
//      the request that carried ①'s bytes: since B-e0c3 a file of one piece or more goes the resume road, so its piece (an
//      XMLHttpRequest PUT /api/upload/resume/piece); a smaller one the one-shot POST /api/upload (主开发 r8957: the train's hosted red)
//   ⑨ 主开发 r8047 (2): two uploads at once in one chat window, the first refused (its answer made at the Fetch domain): a row each —
//      the refusal's words stand in their own row while the second's line moves on beside them
//   ⑩ r8047 (1): a re-send shown as one — two files, the answer a proxy's 504 page made BEFORE the hub has them (at the Fetch domain's
//      request stage: a proxy that never forwarded them): the page asks what landed under its mark (nothing), then «sending again · 0
//      of 2 files · NN% · …» while the per-file fallback sends them again. (主开发 r8957: a 504 made at the RESPONSE stage comes after
//      the hub placed both on the conversation's kept folder — since B-e0c3 (r8078 (11)) they are «there», never placed twice and
//      never sent again: test-upload-resume ㉒ ㉓ judge that road)
//   ⑪ 主开发 r8078 (A) / r8090: a TOAST STANDING beside the line — the app's own «Kept with this conversation…» (an upload's end)
//      while the next upload's line runs: the two boxes never share a place — a phone: the stack LIFTED above the line (RED, the stack
//      at its release place: the toast lies over the line); a desktop with the chat window low and ASIDE: nothing lifted, apart
//   (r8078 (B), (C)) ⑥ each file's row says ITS OWN file — sent, its own percent, waiting — never the batch's; ⑦ the popover's bar is
//      full at «sent, being written…». Every scene starts with no toast and no earlier row standing (the pictures say their own scene)
// A scene that does not form says NOT FORMED in one line, with what it read.
// Run: node scripts/test-upload-progress-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-upload-progress-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('upload-progress-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
const CWD = path.join(HOME, 'proj'), UPD = path.join(root, 'w', 'up'), STUB = path.join(root, 'stub');
for (const d of [HOME, PROFILE, chromeHome, CWD, UPD, STUB, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(HOME, x))]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const MB = 1048576, RATE = 2 * MB;   // the throttled upload: 2 MB a second (the browser's own network conditions)
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-upload-progress-chrome') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// THE FAKE agy (test-agy-attach-chrome's, scripts/fixtures/antigravity-agy) behind the REAL wrapper: a chat window, no vendor CLI
const stubPath = path.join(STUB, 'agy');
fs.writeFileSync(stubPath, `#!${process.execPath}
process.env.AGY_STUB_LOG = ${J(STUB)} + '/stdin-' + (process.env.CLAUDE_WEBUI_SESSION_ID || 'none') + '.jsonl';
require(${J(path.join(repo, 'scripts/fixtures/antigravity-agy'))});
`, { mode: 0o755 });
const agyStarted = (sid) => { try { return fs.readFileSync(path.join(STUB, `stdin-${sid}.jsonl`), 'utf8').split('\n').filter(Boolean).some((l) => { try { const x = JSON.parse(l); return Array.isArray(x.argv) && x.argv.includes('--input-format'); } catch { return false; } }); } catch { return false; } };

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, ANTIGRAVITY_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-upload-progress-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the tree, the home and the profile go with hub-boot.mjs's root
if (!target) { ok(false, 'boot: a chrome page target'); report(); }

const WebSocket = require('ws');
// a request held at the Fetch domain arrives WITH its body (postData + its base64 entries): the first read's 10 MB of zero bytes,
// escaped six characters a byte, passed 64 MB and threw — the files are now non-zero bytes, the held bodies small, the cap 256 MB,
// and a socket that fails ends the walk in one line
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
ws.on('error', (e) => { ok(false, `the DevTools socket failed — ${e && e.message}`); report(); });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map(), on = new Map(), pageErrors = [];
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text || '?'); } catch { } }
  const f = m.method && on.get(m.method); if (f) { try { f(m.params); } catch { } }
});
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); return r.result ? r.result.value : undefined; };
const until = async (expr, { timeout = 15000, step = 100 } = {}) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const settled = () => until(`document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getTiming && a.effect.getTiming().iterations === Infinity))`, { timeout: 3000, step: 100 });
const shot = async (name) => { try { await settled(); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name.replace(/[^\w.-]+/g, '_')), Buffer.from(r.data, 'base64')); } catch (e) { console.log(`  (shot ${name}: ${e.message})`); } };
const desk = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'hover' }, { name: 'pointer', value: 'fine' }] }); };
const phone = async () => { await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] }); };
const URL_ = hub.url('/');
const load = async (lang) => {
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {} return true; })()`).catch(() => null);
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigation (the onboarded preset)
  await loadPage(cdp, URL_, { bootMs: 60000 });
  await until(`!document.getElementById('loading-screen')`, { timeout: 30000 });
  await until(`typeof window.app === 'object' && !!window.app && typeof window.app.openFileExplorer === 'function'`, { timeout: 15000 });   // r7823 (5): the fact the old 800 ms waited for
};

// THE BROWSER's OWN NETWORK: its upload throttled; an upload request held at the Fetch domain (before its first byte, or its answer)
const throttle = (rate) => cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: rate });
let holdRule = null; const held = [];
const isUpload = (q) => { try { return q.method === 'POST' && new URL(q.url).pathname === '/api/upload'; } catch { return false; } };
const isPiece = (q) => { try { return q.method === 'PUT' && new URL(q.url).pathname === '/api/upload/resume/piece'; } catch { return false; } };   // B-e0c3: a file of one piece or more
const go = (p) => (p.responseStatusCode != null || p.responseErrorReason != null
  ? cdp('Fetch.continueResponse', { requestId: p.requestId }).catch(() => cdp('Fetch.continueRequest', { requestId: p.requestId })) : cdp('Fetch.continueRequest', { requestId: p.requestId })).catch(() => null);
let fulfillRule = null;   // ⑨ / ⑩: the nth upload request answered by the browser itself ({status, type, body})
on.set('Fetch.requestPaused', (p) => {
  if (isUpload(p.request) && fulfillRule) { const a = fulfillRule(); if (a) { cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: a.status, responseHeaders: [{ name: 'Content-Type', value: a.type }], body: Buffer.from(a.body).toString('base64') }).catch(() => null); return; } }
  if (isUpload(p.request) && holdRule && holdRule()) held.push(p); else go(p);
});
const fulfillAt = async (nth, a, stage = 'Request') => { let n = 0; fulfillRule = () => (++n === nth ? a : null); await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/upload*', requestStage: stage }] }); };
const holdAt = async (stage, nth) => { held.length = 0; let n = 0; holdRule = () => ++n === nth; await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/upload*', requestStage: stage }] }); };
const release = async () => { holdRule = null; fulfillRule = null; for (const p of held.splice(0)) await go(p); await cdp('Fetch.disable').catch(() => null); };
// the requests' headers as sent (⑧): the page's own fetch and its reporting sender
const reqs = new Map();
on.set('Network.requestWillBeSent', (p) => { reqs.set(p.requestId, { ...(reqs.get(p.requestId) || {}), url: p.request.url, method: p.request.method, type: p.type }); });
on.set('Network.requestWillBeSentExtraInfo', (p) => { reqs.set(p.requestId, { ...(reqs.get(p.requestId) || {}), headers: p.headers }); });
// the page's files: zero bytes of a size (a line's picture needs no content)
const FILES = (list) => `[${list.map(([n, size]) => `new File([new Uint8Array(${size}).fill(97)], ${J(n)})`).join(', ')}]`;   // «a» bytes: one JSON character a byte when a held request carries its body
const poll = async (expr, test, { timeout = 20000, step = 100 } = {}) => { const t0 = Date.now(); let last = null; for (;;) { try { last = await evalJs(expr); } catch { } if (last && test(last)) return { r: last, formed: true }; if (Date.now() - t0 > timeout) return { r: last, formed: false }; await sleep(step); } };

// A LINE's DRAWN FORM: which of its two forms shows, each shown line's count of line boxes (ONE = never wrapped), cut with dots or not,
// its width against the box it sits above
const FORM = `const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top))).size; };
  const vis = (e) => !!e && getComputedStyle(e).display !== 'none';
  const form = (box, one, two, under) => { const cs = getComputedStyle(box), shown = vis(one) ? 'one' : vis(two) ? 'two' : 'none', parts = shown === 'one' ? [one] : shown === 'two' ? [...two.children] : [];
    const br = box.getBoundingClientRect(), ur = under ? under.getBoundingClientRect() : null;
    return { text: (box.textContent || '').trim(), shown, one: one ? one.textContent : '', l1: two && two.children[0] ? two.children[0].textContent : '', l2: two && two.children[1] ? two.children[1].textContent : '',
      cw: Math.round(box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)), lines: parts.map(lines), cut: parts.some((e) => getComputedStyle(e).textOverflow === 'ellipsis') || box.scrollWidth > box.clientWidth + 1,
      over: !!ur && br.bottom > ur.top + 1 && br.top < ur.bottom - 1 }; };`;
const V = (sid) => `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === ${J(sid)}))`;
// the chat line: the box above the input (its width is the form's container) and an upload's own row in it (r8047 (2): a row each)
const LINE_C = (sid) => `(() => { const v = ${V(sid)}, el = v && v._chatInput && v._chatInput._uploadToastEl; if (!el || el.classList.contains('hidden')) return null; const row = el.querySelector('.chat-upload-row-line'); if (!row) return null; ${FORM}
  return { ...form(el, row.querySelector('.chat-upload-one'), row.querySelector('.chat-upload-two'), v._chatInput._textarea), text: (row.textContent || '').trim() }; })()`;
const ROWS_C = (sid) => `(() => { const v = ${V(sid)}, el = v && v._chatInput && v._chatInput._uploadToastEl; if (!el || el.classList.contains('hidden')) return []; return [...el.children].map((r) => ({ text: (r.textContent || '').trim(), err: r.classList.contains('chat-upload-row-error'), line: r.classList.contains('chat-upload-row-line') })); })()`;
const EXU = 'window.__ux._explorer';
const LINE_E = `(() => { const row = document.querySelector('.file-list .file-item.file-upload-batch'); if (!row) return null; ${FORM}
  const f = form(row, row.querySelector('.file-upload-batch-one'), row.querySelector('.file-upload-batch-two'), null);
  const pcts = [...document.querySelectorAll('.file-list .file-item.file-uploading:not(.file-upload-batch) .file-upload-pct')].map((e) => (e.textContent || '').trim());
  const pop = document.querySelector('.upload-popover .upload-active-line');
  return { ...f, first: row === row.parentElement.firstElementChild, pcts, pop: pop ? [...pop.children].map((e) => e.textContent) : null }; })()`;

// THE WORDS a line's parts are judged by (src/lib/upload-line.js, en / zh)
const WORDS = {
  en: { sentW: 'sent', waitW: 'waiting', again: 'sending again', speed: '/s', left: 'about .+ left', stall: 'no progress for (\\d+) sec', writing: 'sent, being written…', being: 'being written…', files: (d, n) => `${d} of ${n} files`, sent: (n) => `(\\d+) of ${n} files sent` },
  zh: { sentW: '已发送', waitW: '等待中', again: '重新发送中', speed: '/秒', left: '约剩 .+', stall: '已 (\\d+) 秒 没有进展', writing: '已发送，正在写入…', being: '正在写入…', files: (d, n) => `${d}/${n} 个文件`, sent: (n) => `已发送 (\\d+)/${n} 个文件` },
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SIZE = '[\\d.]+ (?:B|KB|MB)';
// a line's shape: one = again · files · pct · sizes · speed · tail; l1 = again · pct · speed · tail; l2 = files · sizes
const shape = (w, { again = null, files = null, pct = true, total, speed = true, tail }) => {
  const A = again ? esc(again) : null, F = files, P = pct ? '(\\d+)%' : null, S = `${SIZE} / ${esc(total)}`, SP = speed ? `${SIZE}${esc(w.speed)}` : null;
  const re = (xs) => new RegExp(`^${xs.filter(Boolean).join(' · ')}$`);
  return { one: re([A, F, P, S, SP, tail]), l1: re([A, P, SP, tail]), l2: re([F, S]) };
};
// the form's verdict: the form its width asks (the chat line: two at ≤ 520 px; the explorer's row: one at ≥ 460 px), every drawn line
// ONE line, never cut; the words of the shown form in their shape
const judge = (r, sh, kind) => {
  if (!r) return { ok: false, why: 'no line' };
  const want = kind === 'chat' ? (r.cw <= 520 ? 'two' : 'one') : (r.cw >= 460 ? 'one' : 'two');
  const words = r.shown === 'one' ? sh.one.test(r.one) : r.shown === 'two' ? sh.l1.test(r.l1) && sh.l2.test(r.l2) : false;
  const okv = r.shown === want && r.lines.length && r.lines.every((n) => n === 1) && !r.cut && !r.over && words;
  return { ok: okv, why: `${r.shown} form (its width ${r.cw} px asks ${want}), lines ${J(r.lines)}, cut ${r.cut}, over the box ${r.over}, words ${words ? 'in shape' : 'NOT in shape'}: «${r.shown === 'one' ? r.one : `${r.l1}» / «${r.l2}`}»` };
};
// each scene's pictures show their own scene only: no toast and no earlier upload's row standing (r8078: the first read's phone
// pictures held earlier scenes' toasts and a refusal's 10 s)
const clearToasts = () => evalJs(`(() => { document.querySelectorAll('#global-toasts > .global-toast').forEach((e) => e.remove()); return true; })()`).catch(() => null);
const fresh = async (sid) => { await clearToasts(); if (sid) await evalJs(`(() => { const v = ${V(sid)}, el = v && v._chatInput && v._chatInput._uploadToastEl; if (el) { el.replaceChildren(); v._chatInput._uploadSettle(); } return true; })()`).catch(() => null); };
const pctOf = (r) => { const m = /(\d+)%/.exec(r ? (r.shown === 'one' ? r.one : r.l1) : ''); return m ? Number(m[1]) : -1; };
const scene = async (label, fn) => { try { await fn(); } catch (e) { ok(false, `${label}: the scene threw — ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } finally { await release().catch(() => null); await throttle(-1).catch(() => null); await evalJs(`(() => { document.querySelectorAll('.upload-popover').forEach((e) => e.remove()); return true; })()`).catch(() => null); } };

// a chat THE WAY A PERSON MAKES ONE: the page's own createSession (the fake agy behind the real wrapper)
async function openChat(name) {
  const before = await evalJs(`[...app.sessions.values()].filter((v) => v && v._messageList).map((v) => v.sessionId)`);
  await evalJs(`app.createSession({ cwd: ${J(CWD)}, name: ${J(name)}, mode: 'chat', backend: 'antigravity' }); true`);
  const sid = await until(`([...app.sessions.values()].find((v) => v && v._messageList && !${J(before || [])}.includes(v.sessionId))?.sessionId) || null`, { timeout: 20000, step: 250 });
  if (!sid) return null;
  for (let i = 0; i < 80 && !agyStarted(sid); i++) await sleep(250);
  return (await until(`!!(${V(sid)})?._chatInput?._textarea`, { timeout: 15000 })) ? sid : null;
}
const chatUpload = (sid, list) => evalJs(`(() => { const v = ${V(sid)}; v._chatInput._textarea.value = ''; window.__upDone = false; Promise.resolve(v._chatInput.uploadFiles(${FILES(list)})).finally(() => { window.__upDone = true; }); return true; })()`);
const chatEnd = async (sid) => { await until(`window.__upDone === true`, { timeout: 60000 }); return evalJs(`(${V(sid)})._chatInput._textarea.value`); };
const exUpload = (list) => evalJs(`(() => { window.__upDone = false; Promise.resolve(${EXU}._uploadFiles(${FILES(list)})).finally(() => { window.__upDone = true; }); return true; })()`);
// r15592: an upload that ended keeps its last words, dimmed, until the listing is drawn again — the next leg begins once that line is gone
// (the release's own run read ⑥'s ended line as ⑦'s)
const exEnd = async () => { const gone = await until(`window.__upDone === true && ${EXU}._activeUploads.size === 0 && !document.querySelector('.file-list .file-upload-batch')`, { timeout: 60000 }); if (!gone) ok(false, `the explorer: an ended upload's line never left the listing (${J(await evalJs(LINE_E).catch(() => null))})`); return gone; };
const ownLine = (x, total) => x.text.includes(` / ${total}`);   // …and reads its own line only (each leg's batch has a size of its own beside ⑤ / ⑥, whose words differ)
const sizeOn = (name) => { try { return fs.statSync(path.join(UPD, name)).size; } catch { return -1; } };

try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  ok(await hub.ready() === true, 'the hub is up (a worktree hub, the fake agy behind the real wrapper)');
  for (const lang of ['en', 'zh']) {
    for (const [form, size] of [['desktop', desk], ['phone', phone]]) {
      await size(); await load(lang);
      const tag = `${lang}.${form}`, w = WORDS[lang];
      const sid = await openChat(`up-${tag}`);
      ok(!!sid, `${tag}: a chat window made by the page's own createSession (the fake agy behind the real wrapper)`);
      if (sid) {
        await scene(`① ${tag}`, async () => {
          console.log(`① the chat window: one large file midway (${tag})`);
          await fresh(sid);
          const mark = reqs.size;
          await throttle(RATE); await chatUpload(sid, [[`big-${tag}.bin`, 12 * MB]]);
          const sh = shape(w, { total: '12.0 MB', tail: w.left });
          const { r, formed } = await poll(LINE_C(sid), (x) => pctOf(x) >= 15 && pctOf(x) <= 85 && new RegExp(w.left).test(x.text));
          await shot(`1-chat-large.${tag}.png`);
          if (!formed) { ok(false, `① ${tag}: NOT FORMED — no reading midway with a time left (read: ${J(r)})`); return; }
          const j = judge(r, sh, 'chat');
          ok(j.ok, `① ${tag}: one 12 MB file at ${pctOf(r)} % — ${j.why}`);
          await throttle(-1);
          const box = await chatEnd(sid);
          ok(String(box).includes(`big-${tag}.bin`), `① ${tag}: it landed, its path in the box (${J(String(box).slice(-80))})`);
          if (tag === 'en.desktop') {
            // ⑧ r8019 (d): the reporting sender's request (an XMLHttpRequest) carries the page's own headers, as its fetch before it
            const mine = [...reqs.values()].slice(mark);
            const check = mine.filter((q) => q.method === 'POST' && /\/api\/upload\/check$/.test(new URL(q.url).pathname)).pop(), up = mine.filter((q) => isUpload(q) || isPiece(q)).pop();   // the request that carried the bytes, on either road
            const KEYS = ['origin', 'sec-fetch-site', 'sec-fetch-mode', 'sec-fetch-dest', 'cookie', 'referer', 'user-agent', 'accept-language'];
            const hv = (q) => Object.fromEntries(KEYS.map((k) => [k, q && q.headers ? (Object.entries(q.headers).find(([x]) => x.toLowerCase() === k) || [])[1] ?? null : undefined]));
            const a = hv(check), b = hv(up);
            ok(!!check && !!up && !!up.headers && J(a) === J(b) && a.origin && a['sec-fetch-site'] === 'same-origin',
              `⑧ the upload (${up && up.type}, ${up && up.method} ${up && new URL(up.url).pathname}) and the page's fetch before it (${check && check.type}) carry the same ${KEYS.join(', ')} — ${J(b)}`);
          }
        });
        const several = (k) => [...Array.from({ length: 40 }, (_, i) => [`s${String(i).padStart(2, '0')}-${k}-${tag}.txt`, 50 * 1024]), ...Array.from({ length: 5 }, (_, i) => [`L${i}-${k}-${tag}.bin`, 2 * MB])];
        await scene(`② ${tag}`, async () => {
          console.log(`② the chat window: several files (${tag})`);
          await fresh(sid);
          await throttle(RATE); await chatUpload(sid, several('m'));
          const sh = shape(w, { files: w.files(40, 45), total: '12.0 MB', tail: w.left });
          const { r, formed } = await poll(LINE_C(sid), (x) => x.text.includes(w.files(40, 45)) && pctOf(x) >= 25 && pctOf(x) <= 90 && new RegExp(w.left).test(x.text));
          await shot(`2-chat-several.${tag}.png`);
          if (!formed) { ok(false, `② ${tag}: NOT FORMED — no reading in the second request with a time left (read: ${J(r)})`); return; }
          const j = judge(r, sh, 'chat');
          ok(j.ok, `② ${tag}: 45 files (12 MB), the first request answered — ${j.why}`);
          await throttle(-1); const box = await chatEnd(sid);
          ok((String(box).match(new RegExp(`-m-${esc(tag)}\\.`, 'g')) || []).length === 45, `② ${tag}: the 45 landed, their paths in the box`);
        });
        await scene(`③ ${tag}`, async () => {
          console.log(`③ the chat window: the stall (${tag})`);
          await fresh(sid);
          // its second request is HELD with its body in the message: 2 MB in all here (the first read's 10 MB passed the socket's cap)
          const stallList = [...Array.from({ length: 40 }, (_, i) => [`s${String(i).padStart(2, '0')}-s-${tag}.txt`, 26214]), ...Array.from({ length: 5 }, (_, i) => [`L${i}-s-${tag}.bin`, 209716])];
          await holdAt('Request', 2); await throttle(RATE); await chatUpload(sid, stallList);
          const sh = shape(w, { files: w.files(40, 45), total: '2.0 MB', speed: false, tail: w.stall });
          const { r, formed } = await poll(LINE_C(sid), (x) => new RegExp(w.stall).test(x.text), { timeout: 30000 });
          await shot(`3-chat-stall.${tag}.png`);
          if (!formed) { ok(false, `③ ${tag}: NOT FORMED — the second request held, no stall said (held ${held.length}; read: ${J(r)})`); return; }
          const n1 = Number(new RegExp(w.stall).exec(r.text)[1]);
          const later = await poll(LINE_C(sid), (x) => { const m = new RegExp(w.stall).exec(x.text); return !!m && Number(m[1]) > n1; }, { timeout: 5000 });
          const j = judge(r, sh, 'chat');
          ok(j.ok && later.formed && held.length === 1 && !new RegExp(w.left).test(r.text),
            `③ ${tag}: the second request held before its first byte — ${j.why}; the seconds grow (${n1} → ${later.r && new RegExp(w.stall).exec(later.r.text)?.[1]}), no time left`);
          await release(); await throttle(-1); await chatEnd(sid);
        });
        await scene(`④ ${tag}`, async () => {
          console.log(`④ the chat window: every byte sent, the answer held (${tag})`);
          await fresh(sid);
          await holdAt('Response', 1); await throttle(RATE); await chatUpload(sid, [[`w-${tag}.bin`, 4 * MB]]);
          const sh = shape(w, { pct: false, total: '4.0 MB', speed: false, tail: esc(w.writing) });
          const { r, formed } = await poll(LINE_C(sid), (x) => x.text.includes(w.writing), { timeout: 30000 });
          await shot(`4-chat-writing.${tag}.png`);
          if (!formed) { ok(false, `④ ${tag}: NOT FORMED — the answer held, «${w.writing}» never said (held ${held.length}; read: ${J(r)})`); return; }
          const j = judge(r, sh, 'chat');
          ok(j.ok && !/%/.test(r.text), `④ ${tag}: the answer held — ${j.why}`);
          await release(); await throttle(-1); await chatEnd(sid);
        });
        await scene(`⑨ ${tag}`, async () => {
          console.log(`⑨ the chat window: two uploads at once, the first refused (${tag})`);
          await fresh(sid);
          await fulfillAt(1, { status: 500, type: 'application/json', body: J({ success: false, error: 'no space left on device', code: 'ENOSPC' }) }); await throttle(RATE);
          await evalJs(`(() => { const v = ${V(sid)}; v._chatInput._textarea.value = ''; window.__upA = false; Promise.resolve(v._chatInput.uploadFiles(${FILES([[`r-${tag}.bin`, 64 * 1024]])})).finally(() => { window.__upA = true; }); return true; })()`);
          const a = await poll(ROWS_C(sid), (rows) => rows.some((r) => r.err), { timeout: 20000 });
          if (!a.formed) { ok(false, `⑨ ${tag}: NOT FORMED — the first upload's refusal never stood in its row (read: ${J(a.r)})`); return; }
          const refusal = a.r.find((r) => r.err).text;
          fulfillRule = null; await cdp('Fetch.disable').catch(() => null);   // the second's 12 MB never held: its body stays out of the socket
          await evalJs(`(() => { const v = ${V(sid)}; window.__upB = false; Promise.resolve(v._chatInput.uploadFiles(${FILES([[`b-${tag}.bin`, 12 * MB]])})).finally(() => { window.__upB = true; }); return true; })()`);
          const both = await poll(ROWS_C(sid), (rows) => rows.some((r) => r.err) && rows.some((r) => r.line && /\d+%/.test(r.text)), { timeout: 5000 });
          await shot(`9-chat-two.${tag}.png`);
          if (!both.formed) { ok(false, `⑨ ${tag}: NOT FORMED — the second upload's line never stood beside the refusal within its 3 s (read: ${J(both.r)})`); return; }
          const lineNow = both.r.find((r) => r.line).text;
          const later = await poll(ROWS_C(sid), (rows) => rows.some((r) => r.line && r.text !== lineNow), { timeout: 2500 });
          const errLater = later.r && later.r.find((r) => r.err);
          ok(later.formed && !!errLater && errLater.text === refusal && both.r.length === 2,
            `⑨ ${tag}: the first refused («${refusal}») in its own row; the second's line beside it («${lineNow}»), then moved on («${later.r && (later.r.find((r) => r.line) || {}).text}») — the refusal's row unchanged under the second's tick (${!!errLater && errLater.text === refusal})`);
          await release(); await throttle(-1);
          await until(`window.__upA === true && window.__upB === true`, { timeout: 60000 });
        });
        await scene(`⑩ ${tag}`, async () => {
          console.log(`⑩ the chat window: a re-send shown as one (${tag})`);
          await fresh(sid);
          await fulfillAt(1, { status: 504, type: 'text/html', body: '<html><body>504 Gateway Time-out</body></html>' }, 'Request'); await throttle(RATE);   // r8957: before the hub has them
          await chatUpload(sid, [[`ra-${tag}.bin`, 4 * MB], [`rb-${tag}.bin`, 4 * MB]]);
          const sh = shape(w, { again: w.again, files: w.files(0, 2), total: '8.0 MB', tail: w.left });
          const { r, formed } = await poll(LINE_C(sid), (x) => x.text.includes(w.again) && pctOf(x) >= 10 && pctOf(x) <= 90 && new RegExp(w.left).test(x.text), { timeout: 30000 });
          await shot(`10-chat-again.${tag}.png`);
          if (!formed) { ok(false, `⑩ ${tag}: NOT FORMED — the first request answered with a 504 page, no «${w.again}» line with a time left (read: ${J(r)})`); return; }
          const j = judge(r, sh, 'chat');
          ok(j.ok, `⑩ ${tag}: a proxy's 504 page before the hub had them, nothing landed under the mark, the files sent again — ${j.why}`);
          await release(); await throttle(-1); await chatEnd(sid);
        });
        await scene(`⑪ ${tag}`, async () => {
          console.log(`⑪ the chat window: a toast standing beside the line (${tag})`);
          await fresh(sid);
          if (form === 'desktop') {   // r8090 (2): the window low and on the side AWAY from the stack (its own place: beside the inbox button)
            await evalJs(`(() => { const v = ${V(sid)}, el = v && v.winInfo && v.winInfo.element; if (!el) return false; Object.assign(el.style, { left: '60px', top: (innerHeight - 420) + 'px', width: '330px', height: '360px' }); return true; })()`);
          }
          await chatUpload(sid, [[`k-${tag}.txt`, 1024]]); await chatEnd(sid);   // its end: the app's own «Kept with this conversation…», 8 s
          const STACK = `(() => { const ts = [...document.querySelectorAll('#global-toasts > .global-toast')]; if (!ts.length) return null; const rs = ts.map((x) => x.getBoundingClientRect()); return { top: Math.round(Math.min(...rs.map((r) => r.top))), bottom: Math.round(Math.max(...rs.map((r) => r.bottom))), left: Math.round(Math.min(...rs.map((r) => r.left))), right: Math.round(Math.max(...rs.map((r) => r.right))) }; })()`;
          await poll(STACK, (x) => !!x, { timeout: 8000 }); await settled();   // a toast slides 8 px up as it comes (0.18 s): read its place once it has come
          const s0 = await poll(STACK, (x) => !!x, { timeout: 8000 });   // the stack's place with no upload box standing: the release's place
          await throttle(RATE); await chatUpload(sid, [[`kl-${tag}.bin`, 12 * MB]]);
          const PLACES = `(() => { const v = ${V(sid)}, box = v && v._chatInput && v._chatInput._uploadToastEl, s = ${STACK}; if (!box || box.classList.contains('hidden') || !s) return null; const b = box.getBoundingClientRect(); return { s, box: { top: Math.round(b.top), bottom: Math.round(b.bottom), left: Math.round(b.left), right: Math.round(b.right) }, line: !!box.querySelector('.chat-upload-row-line') }; })()`;
          const { r, formed } = await poll(PLACES, (x) => x.line, { timeout: 8000 });
          await evalJs('new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res(true))))');   // the placement runs in the frame after it is asked: two of the page's own frames
          await settled();   // (and a toast that came meanwhile has come)
          const r1 = (await evalJs(PLACES)) || r;
          await shot(`11-chat-toast.${tag}.png`);
          if (!formed || !s0.formed) { ok(false, `⑪ ${tag}: NOT FORMED — no toast standing beside the line (read: ${J(r)} / ${J(s0.r)})`); return; }
          const meets = (a, b) => a.bottom > b.top + 1 && a.top < b.bottom - 1 && a.right > b.left + 1 && a.left < b.right - 1;
          const apart = !meets(r1.s, r1.box), red = meets(s0.r, r1.box), moved = r1.s.bottom !== s0.r.bottom;
          if (form === 'desktop' && red) { ok(false, `⑪ ${tag}: NOT FORMED — the window did not stand aside of the stack (the stack ${J(s0.r)}, the box ${J(r1.box)})`); return; }
          ok(apart && (form === 'phone' ? moved && red : !moved), form === 'phone'
            ? `⑪ ${tag}: a toast standing and the line running — the stack stands above the line (its bottom ${s0.r.bottom} → ${r1.s.bottom}), the boxes apart (the line's box ${J(r1.box)}) — RED (the release's place, read in this page with no box): ${red ? 'the toast over the line' : 'apart'}`
            : `⑪ ${tag}: the chat window low and aside (its box ${J(r1.box)}): the stack stays at its own place (${J(s0.r)} → ${J(r1.s)}), the boxes apart`);
          await throttle(-1); await chatEnd(sid);
        });
      }

      // THE FILE EXPLORER over a scratch folder of this machine
      await evalJs(`(() => { window.__ux = app.openFileExplorer(${J(UPD)}); return !!(window.__ux && window.__ux._explorer); })()`);
      ok(!!(await until(`${EXU}.currentPath === ${J(UPD)} && Array.isArray(${EXU}.items)`, { timeout: 15000 })), `${tag}: the Files window lists the upload folder`);
      await scene(`⑤ ${tag}`, async () => {
        console.log(`⑤ the explorer: one large file midway (${tag})`);
        await clearToasts();
        const name = `big-${tag}.bin`;
        await throttle(RATE); await exUpload([[name, 12 * MB]]);
        const sh = shape(w, { total: '12.0 MB', tail: w.left });
        const { r, formed } = await poll(LINE_E, (x) => pctOf(x) >= 15 && pctOf(x) <= 85 && new RegExp(w.left).test(x.text));
        await shot(`5-explorer-large.${tag}.png`);
        if (!formed) { ok(false, `⑤ ${tag}: NOT FORMED — no reading midway with a time left (read: ${J(r)})`); return; }
        const j = judge(r, sh, 'explorer');
        ok(j.ok && r.first && r.pcts.length === 1 && /^\d+%$/.test(r.pcts[0]), `⑤ ${tag}: the listing's first row — ${j.why}; the file's own row «${r.pcts[0]}»`);
        await evalJs(`(() => { ${EXU}._triggerUpload(${EXU}._uploadBtn); return true; })()`);
        const pop = await poll(LINE_E, (x) => Array.isArray(x.pop) && !!x.pop[0]);
        await shot(`5-explorer-popover.${tag}.png`);
        ok(pop.formed && sh.l1.test(pop.r.pop[0]) && sh.l2.test(pop.r.pop[1]), `⑤ ${tag}: the Upload popover's entry says the two lines «${pop.r && pop.r.pop && pop.r.pop[0]}» / «${pop.r && pop.r.pop && pop.r.pop[1]}»`);
        await throttle(-1); await exEnd();
        ok(sizeOn(name) === 12 * MB, `⑤ ${tag}: ${name} landed whole (${sizeOn(name)} bytes)`);
      });
      await scene(`⑥ ${tag}`, async () => {
        console.log(`⑥ the explorer: several files (${tag})`);
        await clearToasts();
        const list = Array.from({ length: 8 }, (_, i) => [`p${i}-${tag}.bin`, 1.5 * MB]);
        await throttle(RATE); await exUpload(list);
        const sh = shape(w, { files: w.sent(8), total: '12.0 MB', tail: w.left });
        const { r, formed } = await poll(LINE_E, (x) => { const m = new RegExp(w.sent(8)).exec(x.text); return !!m && Number(m[1]) >= 2 && Number(m[1]) <= 6 && new RegExp(w.left).test(x.text); });
        await shot(`6-explorer-several.${tag}.png`);
        if (!formed) { ok(false, `⑥ ${tag}: NOT FORMED — no reading with 2–6 files sent and a time left (read: ${J(r)})`); return; }
        const j = judge(r, sh, 'explorer');
        // r8078 (B): each row its OWN file — in the files' order (the listing draws the last first): sent, then one going, then waiting
        const rank = (x) => (x === w.sentW ? 2 : /^\d+%$/.test(x) ? 1 : x === w.waitW ? 0 : -1), order = r.pcts.slice().reverse().map(rank);
        const own = r.pcts.length === 8 && order.every((x) => x >= 0) && order.every((x, i) => !i || x <= order[i - 1]) && new Set(order).size >= 2;
        ok(j.ok && r.first && own, `⑥ ${tag}: eight files, ONE line first — ${j.why}; each file's row says its own (${J(r.pcts.slice().reverse())}, in the files' order)`);
        await throttle(-1); await exEnd();
        ok(list.every(([n]) => sizeOn(n) === 1.5 * MB), `⑥ ${tag}: the eight landed whole`);
      });
      await scene(`⑦ ${tag}`, async () => {
        console.log(`⑦ the explorer: every byte sent, the answer held (${tag})`);
        await clearToasts();
        await holdAt('Response', 1); await throttle(RATE); await exUpload([[`w-${tag}.bin`, 4 * MB]]);
        const sh = shape(w, { pct: false, total: '4.0 MB', speed: false, tail: esc(w.writing) });
        const { r, formed } = await poll(LINE_E, (x) => ownLine(x, '4.0 MB') && x.text.includes(w.writing), { timeout: 30000 });
        await shot(`7-explorer-writing.${tag}.png`);
        if (!formed) { ok(false, `⑦ ${tag}: NOT FORMED — the answer held, «${w.writing}» never said (held ${held.length}; read: ${J(r)})`); return; }
        const j = judge(r, sh, 'explorer');
        ok(j.ok && !/%/.test(r.one + r.l1), `⑦ ${tag}: the answer held — ${j.why}`);
        // r8078 (C): the popover's bar follows the same model — full while its words say «sent, being written…»
        await evalJs(`(() => { ${EXU}._triggerUpload(${EXU}._uploadBtn); return true; })()`);
        const bar = await poll(`(() => { const f = document.querySelector('.upload-popover .upload-active-fill'), l = document.querySelector('.upload-popover .upload-active-line'); return f && l ? { width: f.style.width, words: l.textContent } : null; })()`, (x) => x.words.includes(w.writing), { timeout: 5000 });
        await shot(`7-explorer-popover-writing.${tag}.png`);
        ok(bar.formed && bar.r.width === '100%', `⑦ ${tag}: the popover's bar at «${w.writing}»: ${bar.r && bar.r.width}`);
        await release(); await throttle(-1); await exEnd();
      });
      await scene(`⑫ ${tag}`, async () => {
        console.log(`⑫ the explorer: several files, every byte sent, the answer held (${tag})`);
        await clearToasts();
        const list = Array.from({ length: 8 }, (_, i) => [`q${i}-${tag}.bin`, 384 * 1024]);   // 3.0 MB in the one request: its body rides the held request's message
        await holdAt('Response', 1); await throttle(RATE); await exUpload(list);
        const sh = shape(w, { files: w.sent(8), pct: false, total: '3.0 MB', speed: false, tail: esc(w.being) });
        const { r, formed } = await poll(LINE_E, (x) => ownLine(x, '3.0 MB') && !/%/.test(x.text) && x.text.includes(w.being), { timeout: 30000 });
        await shot(`12-explorer-several-writing.${tag}.png`);
        if (!formed) { ok(false, `⑫ ${tag}: NOT FORMED — the answer of the one request held, «${w.being}» never said (held ${held.length}; read: ${J(r)})`); return; }
        const j = judge(r, sh, 'explorer'), said = r.shown === 'one' ? r.one : `${r.l2} · ${r.l1}`, all = Number((new RegExp(w.sent(8)).exec(said) || [])[1]) === 8;
        // RED (the words of the release put in this very line): the shape refuses them — «sent» twice
        const old = said.replace(w.being, w.writing), red = !judge({ ...r, one: r.one.replace(w.being, w.writing), l1: r.l1.replace(w.being, w.writing) }, sh, 'explorer').ok && old.split(w.sentW).length === 3;
        ok(j.ok && all && said.split(w.sentW).length === 2 && r.pcts.length === 8 && r.pcts.every((x) => x === w.sentW) && red, `⑫ ${tag}: eight files in one request, the answer held — ${j.why}; «${w.sentW}» once; each file's row «${[...new Set(r.pcts)].join('», «')}» — RED (the release's words in this line): «${old}» is refused`);
        await release(); await throttle(-1); await exEnd();
        ok(list.every(([n]) => sizeOn(n) === 384 * 1024), `⑫ ${tag}: the eight landed whole`);
      });
    }
  }
  const mine = pageErrors.filter((e) => /upload|postWithProgress|_paintUploadLine|uploadLine/i.test(e));
  ok(mine.length === 0, `no page error from the upload's code (${mine.length}${mine.length ? `: ${mine.slice(0, 2).join(' | ')}` : ''})`);
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
} finally {
  console.log(`(shots: ${SHOTS})`);
  try { ws.close(); } catch { }
}
report();
