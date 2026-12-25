#!/usr/bin/env node
// A PICTURE A MESSAGE SHOWED OUTLIVES ITS TEMP FILE — READ FROM ITS RECORD, in a real page (lane chat-attachments-persist,
// the cut — 主开发 2026-11-13: «the record is the store»). A THROWAWAY hub in a git worktree + headless chrome over raw CDP;
// a fake HOME holds a claude transcript whose agent READ a screenshot under a temporary folder (the transcript keeps its
// bytes, as the CLI does).
//   ① (主开发 r13555 / r13746) the card holds the picture's place, so the view draws it FROM ITS RECORD (/api/chat-picture/<transcript
//      id>/<uuid>/<n>); its file is its label, its link and its fallback (data-path-src = /api/file/raw?path=…&look=<the look's id>);
//      a record that does not answer draws the file once and the record is asked again by a fetch — and NOTHING is copied
//   ② the temp file is CLEANED and the hub RESTARTED ⇒ the old message still draws its picture — read from the record by the
//      hub's transcript worker, drawn from it at once (nothing swapped)
//   ③ a record that never carried the bytes (and its temp file gone) ⇒ the card says «This picture was stored in a temporary
//      folder and is gone» (a true word, not a broken image)
//   ④ (主开发 r14036) the two facts only a browser tells, which the look card's one-owner roads stand on: a source set to the value it
//      already holds (after a load, after a failure), and a picture the broken card's rule hides (it still loads and fails)
//   ⑤ (row B-f15b) a picture keeps its room before it is there: held at its address, measured, let go, measured again — the box kept is the
//      box drawn and no text under one moves, in a wide window, a narrow one and on a phone; its red, the same page without the marks
// Run: node scripts/test-chat-attachments-chrome.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET, freePort } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-attachments-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
// freePort is scratch.mjs's — 主开发 r14070: the helper's pick (scratch.mjs: the band, claimed for this process's life)
const PORT = await freePort(), CDP_PORT = await freePort();
const wt = scratch('cap-chrome-wt'), fakeHome = scratch('cap-chrome-home'), profile = scratch('cap-chrome-profile'), tmpDir = scratch('cap-chrome-tmp');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// a REAL picture (1×1 PNG) under a temporary folder, read by the agent; the transcript keeps its bytes (the CLI's own shape)
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c10000000049454e44ae426082', 'hex');
fs.mkdirSync(tmpDir, { recursive: true });
const SHOT = path.join(tmpDir, 'screen-1.png'), SHOT2 = path.join(tmpDir, 'screen-2-never-kept.png');   // SHOT2: a record without bytes, its file gone
fs.writeFileSync(SHOT, PNG);
const SID = '5a5a5a5a-1111-4222-8333-944444444444';
const cwd = scratch('cap-chrome-proj'); fs.mkdirSync(cwd, { recursive: true });
const ts = (i) => new Date(1700000000000 + i * 60000).toISOString();
const recs = [
  { type: 'user', uuid: 'u-1', timestamp: ts(1), sessionId: SID, cwd, message: { role: 'user', content: [{ type: 'text', text: 'PIC-MARKER take a screenshot' }] } },
  { type: 'assistant', uuid: 'a-2', timestamp: ts(2), sessionId: SID, cwd, message: { role: 'assistant', id: 'msg-2', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_pic1', name: 'Read', input: { file_path: SHOT } }], usage: { input_tokens: 10, output_tokens: 5 } } },
  { type: 'user', uuid: 'u-3', timestamp: ts(3), sessionId: SID, cwd, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_pic1', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: PNG.toString('base64') } }] }] } },
  { type: 'assistant', uuid: 'a-4', timestamp: ts(4), sessionId: SID, cwd, message: { role: 'assistant', id: 'msg-4', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_pic2', name: 'Read', input: { file_path: SHOT2 } }], usage: { input_tokens: 10, output_tokens: 5 } } },
  { type: 'user', uuid: 'u-5', timestamp: ts(5), sessionId: SID, cwd, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_pic2', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: '' } }] }] } },
  { type: 'assistant', uuid: 'a-6', timestamp: ts(6), sessionId: SID, cwd, message: { role: 'assistant', id: 'msg-6', model: 'claude-fable-5', content: [{ type: 'text', text: 'PIC-MARKER done' }], usage: { input_tokens: 10, output_tokens: 5 } } },
];
const projDir = path.join(fakeHome, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
fs.mkdirSync(projDir, { recursive: true });
fs.writeFileSync(path.join(projDir, `${SID}.jsonl`), recs.map((r) => JSON.stringify(r)).join('\n') + '\n');
const RECORD_URL = `/api/chat-picture/${SID}/u-3/0?b=claude`;   // the place: the transcript, the record's uuid, the picture's ordinal

let srv = null;
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const startServer = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1' }, stdio: 'ignore' }); };
const stopServer = async () => { const p = srv; srv = null; if (!p) return; p.kill('SIGTERM'); await new Promise((r) => { const t = setTimeout(() => { try { p.kill('SIGKILL'); } catch { } r(); }, 8000); p.once('exit', () => { clearTimeout(t); r(); }); }); };
const ready = async () => { for (let i = 0; i < 120; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/api/home`); if (r.status < 500) return true; } catch { } await sleep(250); } return false; };
startServer();
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.kill('SIGKILL'); } catch { }
  for (const r of [wt, fakeHome]) { try { endRootedProcesses(r); } catch { } }   // whatever the hub started under its roots
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
};
process.on('exit', cleanup);

const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, ms = 15000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > ms) return v; await sleep(150); } };
const view = () => evalJs(`(() => { const before = new Set(app.wm.windows.keys()); app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(cwd)}, 'pic-view', { backend: 'claude', backendSessionId: ${JSON.stringify(SID)} }); return [...app.wm.windows.keys()].find((id) => !before.has(id)) || null; })()`);
const card = (win, n = 0) => `(() => { const w = app.wm.windows.get(${JSON.stringify(win)}); const img = w && w.element.querySelectorAll('img.chat-tool-img')[${n}]; if (!img || !img.complete) return null; const box = img.closest('.chat-media'); const miss = box && box.querySelector('.chat-media-missing'); return { src: img.getAttribute('src'), rec: img.dataset.recordSrc || '', tried: img.dataset.recordTried || '', path: img.dataset.pathSrc || '', pathTried: img.dataset.pathTried || '', w: img.naturalWidth, broken: !!(box && box.classList.contains('chat-media-broken')), missing: miss ? miss.textContent : '' }; })()`;

try {
  check('the hub boots', verdictOf(await ready()));
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const openPage = async () => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    await until('!!(window.app && app.wm)', 30000); await evalJs('app.ready'); await until(`!document.getElementById('loading-screen')`, 30000);
  };
  await openPage();
  console.log('① the picture drawn from its file; the card names its record — nothing is copied');
  const w1 = await view();
  const c1 = await until(`(() => { const c = ${card(w1)}; return c && c.w > 0 ? c : null; })()`, 20000);
  // 主开发 r13555 / r13746 (lane lg-providers): A CARD OF A LOOK SHOWS WHAT WAS LOOKED AT — it holds the picture's place, so it draws FROM
  // ITS RECORD; its file is its fallback, the address carrying the look's own id. Each leg judged over the shape the law replaced too (its red)
  const fromRecord = (c) => !!c && c.src === RECORD_URL && c.w === 1 && !c.broken;
  check('the old message draws the agent\'s screenshot FROM ITS RECORD (/api/chat-picture/…, the card holds its place) — RED the order before r13555 (drawn from /api/file/raw)', fromRecord(c1) && !fromRecord({ ...c1, src: c1 && c1.path }), c1);
  const SHOT_RAW = `/api/file/raw?path=${encodeURIComponent(SHOT)}`;
  const fallbackOf = (c) => !!c && String(c.path || '').startsWith(SHOT_RAW + '&look=') && String(c.path).length > (SHOT_RAW + '&look=').length;
  check('…and the card keeps its FILE\'s address as its fallback (data-path-src = /api/file/raw?path=<the file>&look=<the look\'s own id>) — RED one shared address for two looks (no look id)', fallbackOf(c1) && !fallbackOf({ ...c1, path: SHOT_RAW }), c1);
  // THE OTHER DIRECTION (r13558): a record that does not answer draws the FILE once meanwhile and the record is ASKED AGAIN by a fetch, never
  // through the picture. The record's addresses blocked for this one step (CDP Network), the page's fetch watched; the card asked to draw its
  // record again
  await cdp('Network.enable'); await cdp('Network.setBlockedURLs', { urls: ['*/api/chat-picture/*'] });
  await evalJs(`(() => { if (!window.__recordAsks) { window.__recordAsks = []; const f = window.fetch; window.fetch = (u, o) => { try { const a = String((u && u.url) || u); if (a.includes('/api/chat-picture/')) window.__recordAsks.push(a); } catch { } return f(u, o); }; } const w = app.wm.windows.get(${JSON.stringify(w1)}); const img = w && w.element.querySelectorAll('img.chat-tool-img')[0]; if (!img) return false; img.src = ${JSON.stringify(RECORD_URL)} + '&again=1'; return true; })()`);
  const c1b = await until(`(() => { const c = ${card(w1)}; return c && c.pathTried && c.w > 0 ? c : null; })()`, 20000);
  const asks = await until('(window.__recordAsks || []).length ? window.__recordAsks.slice() : null', 10000);
  await cdp('Network.setBlockedURLs', { urls: [] });
  const pathOnce = (c, a) => !!c && c.pathTried === '1' && c.src === c.path && fallbackOf(c) && c.w === 1 && !c.broken && Array.isArray(a) && a.some((u) => u.startsWith(RECORD_URL));
  check('a record that does not answer ⇒ the card draws its FILE once meanwhile (its data-path-src, through .src) and the record is ASKED AGAIN by a fetch — RED the order before r13555 (a broken card, nothing asked)', pathOnce(c1b, asks) && !pathOnce({ ...(c1b || {}), pathTried: '', src: RECORD_URL, broken: true }, []), { c1b, asks });
  await sleep(500);
  check('NOTHING is copied: no data/chat-attachments folder appears for a picture a message showed', !fs.existsSync(path.join(wt, 'data', 'chat-attachments')) || fs.readdirSync(path.join(wt, 'data', 'chat-attachments')).length === 0);

  console.log('② the temp file CLEANED and the hub RESTARTED ⇒ the old message still draws its picture');
  fs.rmSync(SHOT, { force: true });
  await stopServer(); startServer();
  check('the hub is back', verdictOf(await ready()));
  await openPage();
  const w2 = await view();
  const c2 = await until(`(() => { const c = ${card(w2)}; return c && c.w > 0 ? c : null; })()`, 20000);
  const drawnAtOnce = (c) => fromRecord(c) && !c.tried;   // drawn from the record, never swapped in after a failed file (the order before r13555)
  check('the file gone ⇒ the old message draws FROM ITS RECORD at once (nothing swapped) — read from the transcript — RED the order before r13555 (the file asked first, the record swapped in after)', drawnAtOnce(c2) && !drawnAtOnce({ ...(c2 || {}), tried: '1' }), c2 || await evalJs(card(w2)));
  const direct = await fetch(`http://127.0.0.1:${PORT}${RECORD_URL}`).then(async (r) => ({ s: r.status, b: Buffer.from(await r.arrayBuffer()) })).catch(() => null);
  check('…its bytes are the record\'s, byte for byte (the owner\'s page; no password set on this throwaway hub)', !!direct && direct.s === 200 && verdictOf(direct.b.equals(PNG)), direct && direct.s);

  console.log('③ a record that never carried the bytes, its temp file gone ⇒ a true word, not a broken image');
  const c3 = await until(`(() => { const c = ${card(w2, 1)}; return c && c.broken ? c : null; })()`, 20000);
  check('no bytes and no file ⇒ «This picture was stored in a temporary folder and is gone» (the card, not a broken image)', !!c3 && gateOf(c3.broken) && !c3.rec && verdictOf(/stored in a temporary folder and is gone/.test(c3.missing)), c3 || await evalJs(card(w2, 1)));

  // 主开发 r14036 (B-38ce's limit, ONE OWNER A CARD): THE TWO FACTS ONLY A BROWSER TELLS, which the look card's roads stand on — read on a
  // picture of the page's own classes OUTSIDE every chat list (no view's handler hears it), the record's address that loads and one that fails
  console.log('④ (主开发 r14036) the two browser facts the look card\'s roads stand on: a source set to the value it holds; a hidden picture');
  const facts = await evalJs(`(async () => {
    const OK = ${JSON.stringify(RECORD_URL)}, GONE = '/api/chat-picture/no-such-record/none/0';
    const tryOf = (u, n) => u + (u.includes('?') ? '&' : '?') + 'try=' + n;   // the page's own join (_recordPictureFailed): the record's address may already hold a query
    const box = document.createElement('div'); box.className = 'chat-media'; box.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(box);
    const img = document.createElement('img'); img.className = 'chat-tool-img'; box.appendChild(img);
    const next = () => new Promise((z) => { let done = false; const f = (e) => { if (done) return; done = true; img.removeEventListener('load', f); img.removeEventListener('error', f); z(e.type); }; img.addEventListener('load', f); img.addEventListener('error', f); setTimeout(() => { if (!done) { done = true; img.removeEventListener('load', f); img.removeEventListener('error', f); z('nothing'); } }, 3000); });
    let w = next(); img.src = OK; const shown = await w;
    w = next(); img.src = OK; const sameOk = await w;            // the value it already holds, set again (a picture that loaded)
    w = next(); img.src = GONE; const shownErr = await w;
    w = next(); img.src = GONE; const sameErr = await w;          // the value it already holds, set again (a picture that failed)
    box.classList.add('chat-media-broken');                       // the broken card's own rule hides the picture (display: none)
    const display = getComputedStyle(img).display;
    w = next(); img.src = tryOf(OK, 1); const hiddenOk = await w;
    w = next(); img.src = tryOf(GONE, 1); const hiddenErr = await w;
    box.remove();
    return { shown, sameOk, shownErr, sameErr, display, hiddenOk, hiddenErr };
  })()`);
  // r14088's word: the same-value set is a READING, not a check — it accepts every outcome, so it is printed and never counted
  console.log(`  · the facts read in a real page — a source set to the value it holds: after a load «${facts && facts.sameOk}», after a failure «${facts && facts.sameErr}»; a picture the broken card hides (display ${facts && facts.display}): «${facts && facts.hiddenOk}» and «${facts && facts.hiddenErr}»`);
  check('the facts were read in a real page — a shown picture loaded and failed as asked, and the broken card\'s rule hid it (display none)', !!facts && facts.shown === 'load' && facts.shownErr === 'error' && facts.display === 'none', facts);
  check('A HIDDEN PICTURE STILL LOADS AND FAILS — a set on a card the broken rule hides is heard (its load or its error), so a road that sets a broken card\'s source is never left waiting on nothing', !!facts && facts.hiddenOk === 'load' && facts.hiddenErr === 'error', facts);

  // ROW B-f15b: A PICTURE KEEPS ITS ROOM BEFORE IT IS THERE. A second conversation with pictures of several sides, each with a line of text under
  // it. Their addresses are HELD (CDP Fetch), the page is measured, they are let go, it is measured again: the box kept is the box drawn, and no
  // line of text has moved — in a wide window, a narrow one and on a phone. The box drawn is today's: the same loaded picture without its mark
  console.log('⑤ (row B-f15b) a picture keeps its room before it is there: held, measured, let go, measured again');
  const made = await evalJs(`(async () => { const one = (w, h, type) => new Promise((z) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#4a7'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.fillRect(4, 4, w / 3, h / 5); z(c.toDataURL(type).split(',')[1]); }); return { wide: await one(1280, 720, 'image/png'), tall: await one(300, 1200, 'image/png'), small: await one(120, 40, 'image/png'), camera: await one(800, 600, 'image/jpeg'), typed: await one(1000, 500, 'image/png'), page: await one(612, 792, 'image/png'), flat: await one(1600, 300, 'image/png') }; })()`);
  { // the camera's: an EXIF block behind the first marker says «turned» (orientation 6), so a browser draws it 600 wide and 800 high
    const b = Buffer.from(made.camera, 'base64'), tiff = Buffer.from([0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0]), app1 = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
    made.camera = Buffer.concat([b.subarray(0, 2), Buffer.from([0xff, 0xe1, 0, app1.length + 2]), app1, b.subarray(2)]).toString('base64');
  }
  const SID2 = '6b6b6b6b-1111-4222-8333-955555555555', PICS = ['wide', 'tall', 'small', 'camera'], WANT = ['1280x720', '300x1200', '120x40', '600x800'];
  const pic = (k) => ({ type: 'image', source: { type: 'base64', media_type: k === 'camera' ? 'image/jpeg' : 'image/png', data: made[k] } });
  let at = 10; const rec = (type, uuid, content, more = {}) => ({ type, uuid, timestamp: ts(at++), sessionId: SID2, cwd, ...more, message: type === 'user' ? { role: 'user', content } : { role: 'assistant', id: `msg-${uuid}`, model: 'claude-fable-5', content, usage: { input_tokens: 10, output_tokens: 5 } } });
  const recs2 = [rec('user', 'r-1', [{ type: 'text', text: 'ROOM-MARKER my own picture' }, pic('typed')])];
  for (const k of PICS) recs2.push(rec('assistant', `r-${k}-a`, [{ type: 'tool_use', id: `toolu_${k}`, name: 'Read', input: { file_path: path.join(tmpDir, `${k}-gone.${k === 'camera' ? 'jpg' : 'png'}`) } }]), rec('user', `r-${k}-b`, [{ type: 'tool_result', tool_use_id: `toolu_${k}`, content: [pic(k)] }]), rec('assistant', `r-${k}-c`, [{ type: 'text', text: `UNDER ${k}` }]));
  recs2.push(rec('user', 'r-pages', [pic('page'), pic('flat')], { isMeta: true }), rec('assistant', 'r-end', [{ type: 'text', text: 'UNDER pages' }]));
  fs.writeFileSync(path.join(projDir, `${SID2}.jsonl`), recs2.map((r) => JSON.stringify(r)).join('\n') + '\n');
  // what a held address answers: `hold` keeps it, `busy` says of the first picture that its record is still being looked through, `go` lets it through
  const heldPics = new Map(); let gate = 'hold';
  const answer = ([requestId, url]) => cdp(...(gate === 'busy' && url.includes(`/r-${PICS[0]}-b/`) ? ['Fetch.fulfillRequest', { requestId, responseCode: 503, responseHeaders: [{ name: 'content-type', value: 'application/json' }], body: Buffer.from(JSON.stringify({ why: 'finding', retryMs: 1500 })).toString('base64') }] : ['Fetch.continueRequest', { requestId }])).catch(() => { });
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.method !== 'Fetch.requestPaused') return; const one = [m.params.requestId, m.params.request.url]; if (gate === 'hold') heldPics.set(...one); else answer(one); });
  const roomView = () => evalJs(`(() => { const before = new Set(app.wm.windows.keys()); app.viewSession(${JSON.stringify(SID2)}, ${JSON.stringify(cwd)}, 'room-view', { backend: 'claude', backendSessionId: ${JSON.stringify(SID2)} }); return [...app.wm.windows.keys()].find((id) => !before.has(id)) || null; })()`);
  const imgsOf = (win) => `[...app.wm.windows.get(${JSON.stringify(win)}).element.querySelectorAll('img.chat-tool-img')]`;
  // every picture's box and mark, and where each line of text under one begins (against the list's own top)
  const read = (win) => evalJs(`(() => { const list = app.wm.windows.get(${JSON.stringify(win)}).element.querySelector('.chat-message-list'), top = (el) => Math.round((el.getBoundingClientRect().top + list.scrollTop) * 10) / 10, box = (i) => { const r = i.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; };
    return { pics: ${imgsOf(win)}.map((i) => ({ box: box(i), sides: i.dataset.sides || '', w: i.naturalWidth, h: i.naturalHeight })), under: [...list.querySelectorAll('.chat-text')].filter((e) => /^UNDER /.test(e.textContent.trim())).map((e) => [e.textContent.trim(), top(e)]), wide: list.clientWidth }; })()`);
  // the same pictures with their marks away for one measure: today's rule over the same page
  const bare = (win) => evalJs(`(() => { const l = ${imgsOf(win)}, m = l.map((i) => i.dataset.sides); for (const i of l) delete i.dataset.sides; const out = l.map((i) => { const r = i.getBoundingClientRect(); return [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }); l.forEach((i, n) => { if (m[n]) i.dataset.sides = m[n]; }); return out; })()`);
  const near = (a, b, by = 0.5) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= by), same = (a, b, by) => a.length === b.length && a.every((x, i) => near(x, b[i], by));
  await cdp('Network.setCacheDisabled', { cacheDisabled: true });
  for (const [how, width, mobile, narrow, dpr] of [['a wide window', 1500, false, 0, 1], ['a narrow window', 1500, false, 300, 1], ['a phone', 390, true, 0, 2.625]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height: 3000, deviceScaleFactor: dpr, mobile });
    await openPage();
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/chat-picture/*' }] }); heldPics.clear(); gate = 'hold';
    const w5 = await roomView();
    await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(w5)}); if (${mobile}) return; w.element.style.top = '0px'; w.element.style.height = '2900px'; if (${narrow}) w.element.style.width = '${narrow}px'; window.dispatchEvent(new Event('resize')); })()`);
    const there = await until(`(() => { const l = ${imgsOf(w5)}; return l.length === 5 && l[0].complete && l[0].naturalWidth > 0 ? 1 : 0; })()`, 20000);
    for (let i = 0; i < 100 && heldPics.size < PICS.length; i++) await sleep(100);
    await sleep(400);   // the folds, the fonts and the list's own first measures
    const held = await read(w5), heldBare = await bare(w5);
    if (how === 'a wide window') {   // «Still finding this picture…» is no end: the card asks again in a second or two, and its room stays meanwhile
      gate = 'busy'; for (const one of heldPics) await answer(one); heldPics.clear();
      // read in one turn of the page, while the words stand (they go again with each ask)
      const mid = await until(`(() => { const list = app.wm.windows.get(${JSON.stringify(w5)}).element.querySelector('.chat-message-list'), i = ${imgsOf(w5)}[1], b = i.closest('.chat-media'), m = b.querySelector('.chat-media-missing');
        if (!b.classList.contains('chat-media-broken') || !b.classList.contains('chat-media-finding')) return null;
        const under = () => [...list.querySelectorAll('.chat-text')].filter((e) => /^UNDER /.test(e.textContent.trim())).map((e) => Math.round((e.getBoundingClientRect().top + list.scrollTop) * 10) / 10), out = { words: getComputedStyle(m).display === 'none' ? '' : m.textContent, seen: getComputedStyle(i).visibility, at: under() };
        b.classList.remove('chat-media-finding'); out.without = under(); b.classList.add('chat-media-finding'); return out; })()`, 20000) || { words: '', at: [], without: [] };
      check(`${how}: while a card says «${mid.words}» its room stays, the words stand in it, the broken picture is not seen, and no line of text under it has moved — RED (without that rule): the text goes up by the picture's height, and down again at the next ask`, /finding/i.test(mid.words) && mid.seen === 'hidden' && same(held.under.map(([, y]) => [y]), mid.at.map((y) => [y])) && held.under[0][1] - mid.without[0] > 100, { mid, held: held.under });
    }
    gate = 'go'; for (const one of heldPics) await answer(one);
    const came = await until(`${imgsOf(w5)}.every((i) => i.complete && i.naturalWidth > 0)`, 20000);
    await cdp('Fetch.disable');
    await sleep(400);
    const drawn = await read(w5), today = await bare(w5), hold = held.pics.slice(1), was = heldBare.slice(1);
    console.log(`  · ${how} (list ${held.wide} px): kept ${JSON.stringify(hold.map((p) => p.box))}, drawn ${JSON.stringify(drawn.pics.slice(1).map((p) => p.box))}, without their marks while they are held ${JSON.stringify(was)}`);
    check(`${how}: ${PICS.length} pictures are held and not there, and each has its room already, the sides those it is drawn with (${WANT.join(', ')})`, !!there && (!narrow || held.wide < 360) && hold.length === PICS.length && hold.every((p, i) => p.w === 0 && p.sides === WANT[i] && p.box[1] > 20), { held, n: heldPics.size });
    check(`${how}: they come, and the box kept is the box drawn; every mark stands, for it said what came`, came === true && same(held.pics.map((p) => p.box), drawn.pics.map((p) => p.box)) && drawn.pics.slice(1).every((p, i) => p.sides === WANT[i] && `${p.w}x${p.h}` === WANT[i]), { held, drawn });
    check(`${how}: …and no line of text under one has moved`, held.under.length === PICS.length + 1 && held.under.every(([t, y], i) => drawn.under[i] && drawn.under[i][0] === t && Math.abs(drawn.under[i][1] - y) <= 0.5), { held: held.under, drawn: drawn.under });
    check(`${how}: the box is the one the picture has without its mark, a person's own picture (${drawn.pics[0] && drawn.pics[0].sides}) among them`, drawn.pics[0].sides === '1000x500' && same(drawn.pics.map((p) => p.box), today, 1), { drawn: drawn.pics.map((p) => p.box), today });
    check(`${how}: RED (the marks away while they are held): not one has its room, so every line under them would have moved`, was.length === PICS.length && was.every((b, i) => b[1] <= 4 && hold[i].box[1] - b[1] > 20), was);
    if (how === 'a wide window') {   // a PDF's pages, drawn when their card is opened: read in the very turn it opens, before one of them is there
      const pages = await evalJs(`(async () => { const d = app.wm.windows.get(${JSON.stringify(w5)}).element.querySelector('.chat-attach-pages details'); const l = [...d.querySelectorAll('img')], h = () => l.map((i) => Math.round(i.getBoundingClientRect().height)); d.open = true; const there = l.map((i) => i.naturalWidth), kept = h(); for (let i = 0; i < 100 && !l.every((i) => i.complete && i.naturalWidth > 0); i++) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const drawnH = h(); for (const i of l) delete i.dataset.sides; return { there, kept, drawn: drawnH, today: h() }; })()`);
      check('a PDF\'s pages: in the turn their card opens none is there and each has its room, the one it is drawn in and the one of today', pages.there.length === 2 && pages.there.every((w) => w === 0) && pages.kept.every((h, i) => h > 100 && h === pages.drawn[i] && h === pages.today[i]) && pages.kept[1] < pages.kept[0], pages);
    }
  }
  await cdp('Emulation.clearDeviceMetricsOverride');
} catch (e) {
  check('the run did not throw', false, e && e.stack);
} finally { await stopServer(); }
console.log(`\n${failed ? '✗' : '✓'} test-chat-attachments-chrome: ${passed} passed, ${failed} failed`);
console.log(failed ? 'FAIL' : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
