#!/usr/bin/env node
// test-upload-resume-chrome — B-e0c3 (主开发 r8015 / r8019, lane bl-scratch — the owner's ask) IN A REAL BROWSER (heavy, chrome): AN
// UPLOAD SURVIVES A BREAK AND GOES ON FROM WHERE IT STOPPED, on a phone, en and zh — the pictures the coordinator looks at. The same
// worktree hub and fake agy as test-upload-progress-chrome; the breaks are the BROWSER's OWN: DevTools' network made offline in the
// middle of an upload and online again (the page's own `offline` / `online` events), and the page reloaded — never a sleep:
//   ① the chat window: a 20 MB file, the network gone after its first piece — «paused: no connection»; the network back — «going on
//      from N%»; the whole lands
//   ② the file explorer: the network gone, the page RELOADED, the same file picked again — «going on from N% — this file was already
//      partly sent»; only what was missing is sent; the whole lands
//   ③ THE BOUND (r8019 (1)): twenty unfinished uploads stand — the start refused, the person asked «Remove it and go on?»; the press
//      removes the oldest and the upload goes on
//   ④ the chat line's own Cancel (r8019 (7)): pressed mid-upload — «Upload cancelled», the staging removed (the hub's status of that
//      upload answers «not held», r8361 (h))
//   (r8361 (h)) ② also counts the bytes the page hands the network after the reload: exactly the file less what the hub held
// A scene that does not form says NOT FORMED in one line, with what it read.
// Run: node scripts/test-upload-resume-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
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
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('upload-resume-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
const CWD = path.join(HOME, 'proj'), UPD = path.join(root, 'w', 'up'), STUB = path.join(root, 'stub');
for (const d of [HOME, PROFILE, chromeHome, CWD, UPD, STUB, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(HOME, x))]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const MB = 1048576, RATE = 2 * MB;   // the throttled upload: 2 MB a second (the browser's own network conditions)
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const SHOTS = arg('--shots') ? path.resolve(arg('--shots')) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-upload-resume-chrome') : path.join(root, 'shots');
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
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...process.env, HOME: chromeHome }, suite: 'test-upload-resume-chrome' });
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
  en: { sentW: 'sent', waitW: 'waiting', again: 'sending again', speed: '/s', left: 'about .+ left', stall: 'no progress for (\\d+) sec', writing: 'sent, being written…', files: (d, n) => `${d} of ${n} files`, sent: (n) => `(\\d+) of ${n} files sent` },
  zh: { sentW: '已发送', waitW: '等待中', again: '重新发送中', speed: '/秒', left: '约剩 .+', stall: '已 (\\d+) 秒 没有进展', writing: '已发送，正在写入…', files: (d, n) => `${d}/${n} 个文件`, sent: (n) => `已发送 (\\d+)/${n} 个文件` },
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
const exEnd = () => until(`window.__upDone === true && ${EXU}._activeUploads.size === 0`, { timeout: 60000 });
const sizeOn = (name) => { try { return fs.statSync(path.join(UPD, name)).size; } catch { return -1; } };

// a file the person picks: its bytes, name and modified time fixed (the same file picked again after a reload is the same file)
const FILES_AT = (list) => `[${list.map(([n, size]) => `new File([new Uint8Array(${size}).fill(97)], ${J(n)}, { lastModified: 1767225600000 })`).join(', ')}]`;
const chatUploadAt = (sid, list) => evalJs(`(() => { const v = ${V(sid)}; v._chatInput._textarea.value = ''; window.__upDone = false; Promise.resolve(v._chatInput.uploadFiles(${FILES_AT(list)})).finally(() => { window.__upDone = true; }); return true; })()`);
const exUploadAt = (list) => evalJs(`(() => { window.__upDone = false; Promise.resolve(${EXU}._uploadFiles(${FILES_AT(list)})).finally(() => { window.__upDone = true; }); return true; })()`);
// the network gone and back KEEPS the scene's own rate (its first read, 41b34b377-20261203072912h-box: the return lifted the throttle, the
// rest went up in a blink and «going on from N%» was never on screen to be read)
const offline = (gone, rate = RATE) => cdp('Network.emulateNetworkConditions', { offline: !!gone, latency: 0, downloadThroughput: -1, uploadThroughput: rate });
// 主开发 r8361 (h): what the page SENDS and what the hub ANSWERED, recorded in the page — every byte of a piece as it is handed to the
// network, every start's answer (its id, what the hub holds); and every text the upload's line showed (a MutationObserver), so a line
// that stood for less than a poll's step is still judged by what it said
const RECORD = `(() => { if (window.__rec) return true; window.__rec = { put: 0, starts: [], seen: [] }; const O = XMLHttpRequest.prototype.open, S = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.open = function (m, u) { this.__m = m; this.__u = String(u); return O.apply(this, arguments); }; XMLHttpRequest.prototype.send = function (b) { if (this.__m === 'PUT' && this.__u.includes('/api/upload/resume/piece') && b && typeof b.size === 'number') window.__rec.put += b.size; if (this.__m === 'POST' && this.__u.includes('/api/upload/resume/start')) this.addEventListener('load', () => { try { window.__rec.starts.push(JSON.parse(this.responseText)); } catch { } }); return S.apply(this, arguments); }; new MutationObserver(() => { for (const el of document.querySelectorAll('.file-list .file-item.file-upload-batch, .chat-upload-row-line')) { const t = (el.textContent || '').trim(), q = window.__rec.seen; if (t && q[q.length - 1] !== t) { q.push(t); if (q.length > 400) q.shift(); } } }).observe(document.body, { subtree: true, childList: true, characterData: true }); return true; })()`;
const rec = () => evalJs(`window.__rec ? { put: window.__rec.put, starts: window.__rec.starts, seen: window.__rec.seen } : null`).catch(() => null);
const WORDS2 = {
  en: { paused: 'paused: no connection', goingOn: /going on from \d+%/, reload: /going on from \d+% — this file was already partly sent/, cancelled: 'Upload cancelled', bound: 'Remove it and go on' },
  zh: { paused: '已暂停：没有连接', goingOn: /从 \d+% 继续/, reload: /从 \d+% 继续——这个文件之前已发送了一部分/, cancelled: '已取消上传', bound: '移除它并继续' },
};
const BATCH_TEXT = `(() => { const row = document.querySelector('.file-list .file-item.file-upload-batch'); return row ? (row.textContent || '').trim() : null; })()`;
const openFiles = async () => { await evalJs(`(() => { window.__ux = app.openFileExplorer(${J(UPD)}); return !!(window.__ux && window.__ux._explorer); })()`); return until(`${EXU}.currentPath === ${J(UPD)} && Array.isArray(${EXU}.items)`, { timeout: 15000 }); };

try {
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  ok(await hub.ready() === true, 'the hub is up (a worktree hub, the fake agy behind the real wrapper)');
  for (const lang of ['en', 'zh']) {
    await phone(); await load(lang);
    const tag = `${lang}.phone`, w = { ...WORDS[lang], ...WORDS2[lang] };
    const sid = await openChat(`resume-${tag}`);
    ok(!!sid, `${tag}: a chat window made by the page's own createSession`);
    if (sid) {
      await scene(`① ${tag}`, async () => {
        console.log(`① the chat window: the network gone and back (${tag})`);
        await fresh(sid); await evalJs(RECORD); await throttle(RATE);
        await chatUploadAt(sid, [[`pz-${tag}.bin`, 20 * MB]]);
        const through = await poll(LINE_C(sid), (x) => pctOf(x) >= 42, { timeout: 40000 });   // the first piece (8 MiB of 20) through
        if (!through.formed) { ok(false, `① ${tag}: NOT FORMED — the first piece never went through (read: ${J(through.r)})`); return; }
        await offline(true);
        const p = await poll(LINE_C(sid), (x) => x.text.includes(w.paused), { timeout: 20000 });
        await shot(`1-paused.${tag}.png`);
        await offline(false);   // the network back: the page's own «online» event
        const g = await poll(LINE_C(sid), (x) => w.goingOn.test(x.text), { timeout: 30000 });
        await shot(`1-going-on.${tag}.png`);
        const box = await chatEnd(sid), said1 = ((await rec()) || { seen: [] }).seen.find((x) => w.goingOn.test(x)) || null;
        ok(p.formed && (g.formed || !!said1) && String(box).includes(`pz-${tag}.bin`), `① ${tag}: «${p.r && p.r.text}» while the network was gone; «${g.formed ? g.r.text : said1}» when it came back${g.formed ? '' : ' (read from what the line said: it stood less than a poll)'}; the file landed (its path in the box)`);
      });
      await scene(`③ ${tag}`, async () => {
        console.log(`③ the bound's refusal and its press (${tag})`);
        await fresh(sid);
        const ids = await evalJs(`(async () => { const ids = []; for (let i = 0; i < 20; i++) { const r = await fetch('/api/upload/resume/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ destDir: ${J(UPD)}, name: 'held-${lang}-' + i + '.bin', size: 1024, mtime: i }) }); if (r.ok) ids.push((await r.json()).id); } return ids; })()`);
        const made = (ids || []).length;
        await chatUploadAt(sid, [[`bd-${tag}.bin`, 9 * MB]]);
        const q = await poll(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.querySelector('.dialog-footer .btn-create.danger')); return d ? { text: (d.textContent || '').trim(), yes: (d.querySelector('.dialog-footer .btn-create.danger').textContent || '').trim() } : null; })()`, (x) => !!x, { timeout: 20000 });
        await shot(`3-bound.${tag}.png`);
        if (!q.formed) { ok(false, `③ ${tag}: NOT FORMED — no question at the bound (${made} unfinished made)`); return; }
        await evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.querySelector('.dialog-footer .btn-create.danger')); d.querySelector('.dialog-footer .btn-create.danger').click(); return true; })()`);
        const box = await chatEnd(sid);
        const rows3 = await evalJs(ROWS_C(sid)).catch(() => null);
        ok(made === 20 && q.r.yes === w.bound && String(box).includes(`bd-${tag}.bin`), `③ ${tag}: ${made} unfinished uploads standing — the start refused and the person asked («${q.r.yes}»: «${q.r.text.slice(0, 160)}»); the press removed the oldest — the box after it: «${String(box).slice(0, 200)}»${String(box).includes(`bd-${tag}.bin`) ? ' (the file landed)' : ` — NOT LANDED; the line's rows: ${J(rows3)}`}`);
        await evalJs(`(async () => { for (const id of ${J(ids || [])}) await fetch('/api/upload/resume?id=' + id, { method: 'DELETE' }); return true; })()`);   // the scene's own unfinished uploads go (the next language starts with none)
      });
      await scene(`④ ${tag}`, async () => {
        console.log(`④ the chat line's own Cancel (${tag})`);
        await fresh(sid); await evalJs(RECORD); await evalJs(`(() => { window.__rec.starts = []; return true; })()`); await throttle(RATE);
        await chatUploadAt(sid, [[`cx-${tag}.bin`, 20 * MB]]);
        const going = await poll(LINE_C(sid), (x) => pctOf(x) >= 10, { timeout: 30000 });
        await shot(`4-cancel-before.${tag}.png`);
        const pressed = await evalJs(`(() => { const v = ${V(sid)}, b = v._chatInput._uploadToastEl.querySelector('.chat-upload-row-line .chat-upload-row-btn'); if (b) b.click(); return !!b; })()`);
        const end = await poll(ROWS_C(sid), (rows) => rows.some((r) => r.text.startsWith(w.cancelled)), { timeout: 15000 });
        await shot(`4-cancelled.${tag}.png`);
        await chatEnd(sid);
        const st4 = ((await rec()) || { starts: [] }).starts.find((x) => x && x.id) || null;
        const held4 = st4 ? await evalJs(`fetch('/api/upload/resume/status?id=${st4.id}').then(async (r) => ({ code: r.status, body: await r.json().catch(() => null) }))`).catch(() => null) : null;
        ok(going.formed && pressed && end.formed && !!st4 && !!held4 && held4.code === 404 && held4.body && held4.body.code === 'upload_resume_unknown',
          `④ ${tag}: the line's ✕ pressed at ${pctOf(going.r)}% — «${end.r && (end.r.find((r) => r.text.startsWith(w.cancelled)) || {}).text}»; the hub holds nothing of it after (its status: ${held4 ? `${held4.code} ${held4.body && held4.body.code}` : 'NOT READ'}) — the staging removed (r8361 (h))`);
      });
    }
    await scene(`② ${tag}`, async () => {
      console.log(`② the explorer: the network gone, the page reloaded, the same file again (${tag})`);
      await clearToasts();
      ok(!!(await openFiles()), `${tag}: the Files window lists the upload folder`);
      const name = `rl-${tag}.bin`;
      await throttle(RATE); await exUploadAt([[name, 20 * MB]]);
      const through = await poll(BATCH_TEXT, (x) => /(\d+)%/.test(x) && Number(/(\d+)%/.exec(x)[1]) >= 42, { timeout: 40000 });
      if (!through.formed) { ok(false, `② ${tag}: NOT FORMED — the first piece never went through (read: ${J(through.r)})`); return; }
      await offline(true);
      const p = await poll(BATCH_TEXT, (x) => x.includes(w.paused), { timeout: 20000 });
      await shot(`2-paused-files.${tag}.png`);
      await offline(false); await throttle(-1);
      await load(lang);   // the person reloads the page: the File is gone with it; the hub keeps what it holds
      await clearToasts(); await openFiles(); await evalJs(RECORD);
      await throttle(RATE); await exUploadAt([[name, 20 * MB]]);
      const g = await poll(BATCH_TEXT, (x) => w.reload.test(x), { timeout: 30000 });
      await shot(`2-going-on-reload.${tag}.png`);
      await throttle(-1); await exEnd();
      const r2 = (await rec()) || { put: -1, starts: [], seen: [] }, held2 = (r2.starts.find((x) => x && x.resumed) || {}).held, said2 = r2.seen.find((x) => w.reload.test(x)) || null;
      ok(p.formed && (g.formed || !!said2) && sizeOn(name) === 20 * MB && Number.isSafeInteger(held2) && held2 > 0 && r2.put === 20 * MB - held2,
        `② ${tag}: «${p.r}» before the reload; the same file picked again after it: «${g.formed ? g.r : said2}»; landed whole (${sizeOn(name)} bytes) — after the reload the hub held ${held2} and the page sent ${r2.put} bytes: only what was missing (r8361 (h))`);
    });
  }
  const mine = pageErrors.filter((e) => /upload|resume|postWithProgress|_paintUploadLine|uploadLine/i.test(e));
  ok(mine.length === 0, `no page error from the upload's code (${mine.length}${mine.length ? `: ${mine.slice(0, 2).join(' | ')}` : ''})`);
} catch (e) {
  ok(false, `the walk threw: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
} finally {
  console.log(`(shots: ${SHOTS})`);
  try { ws.close(); } catch { }
}
report();
