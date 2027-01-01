#!/usr/bin/env node
// test-restore-reads-chrome — lane hub-loop-stalls, unit 2 of (g) (主开发 r6456; the pictures r6688, the recipe renewed for r7141):
// A CONVERSATION THAT SURVIVED A HUB RESTART WHILE ITS FILES WERE STILL BEING READ ON A SLOW DISK, IN A REAL PAGE — the six pictures,
// each in English AND in Chinese at 1440×900, and each scene's words asserted, so the pictures are a real test too.
// A THROWAWAY hub in a git worktree (scripts/hub-boot.mjs: its own data/, a scratch HOME, sign-in off, VS_NO_REAL_CLI=1, the probes'
// cap VIBESPACE_PROBE_CAP_MS=3000) + headless Chrome through the browser door (scripts/cdp-page-target.mjs startChrome) over raw CDP.
// Per language, a FRESH PAIR of survivors on the one root (one root, one worktree — hub-boot rule 1):
//   FIRST START: two shell conversations by the hub's own create door (ws `create`, named «slow one» / «slow two» by its own
//     `sessionName` field, src/ws-create.js:1239), an echo typed in each; then the hub ended by its own identity (hub-boot stop,
//     hubOnly) — the dtach conversations survive, as at every restart.
//   THE STAND-IN SLOW DISK: each one's side file data/session-buffers/<id>.json moved aside (its bytes kept), a FIFO made at its path
//     — the restore's read of it (src/server/boot-restore.js askedRead → wrapperReadOffLoop) waits until this suite writes.
//   SECOND START over the same data: both reads wait; at the cap both are LISTED (the journal's «⏳ <socket>: its wrapper's files
//     are still being read … LISTED» line, boot-restore.js:1368).
//   ① the list: both rows wear the chip «its files are still being read», and its tip on hover (src/lib/session-card.js:416-420)
//   ② a press on «slow one»'s listed row: its window says its reason's own words (src/lib/session-lifecycle.js:1064-1066)
//   ③ a Rename of «slow one» from its row menu: the hub refuses; the page shows the notice naming it, its socket beside
//      (src/ws-handler.js:472 + refusedUnread, :977-986)
//   ④ a Stop (the row menu's Terminate) of «slow two»: its notice (src/ws-handler.js:470, sayUnreadStop); its row gone at once. Its own
//      side file stands until the disk has answered (row B-333c: what an agent said is kept before its files go, and whose they are is
//      read of that file: src/server/wrapper-files.js removeWrapperFiles)
//   ⑤ «slow one»'s FIFO served its saved bytes: before (the chip) and after — a normal row under its own id, opened, its echo shown
//   ⑥ «slow two»'s read served too: it stays gone, and now its side file goes
// TWO FACTS OF THE TREE THE RECIPE DID NOT NAME, each handled here and SAID in the run's lines:
//   (a) THE PAGE's RENAME of a row stays on the page unless the harness writes names back: sidebar-state.js renameSession stores a
//       custom name and sends ws `rename-session` only where backendFeatureCaps(row.backend).renameWriteback (:698) — a listed row
//       carries backend 'claude' (server.js activeSessionsPayload; its listing has no backend) and claude's row is false. So ③
//       presses the menu's Rename for real and says whether its notice came; when it did not, the page's own rename frame
//       (app.renameBackendSession, src/lib/app.js:2988 — the frame refusedUnread answers by `webuiId`) carries the same act to the
//       hub, and the run says which road showed the notice.
//   (b) THE STOP READS THE FIFO AND THEN UNLINKS IT: a Stop of a listed survivor removes ITS OWN wrapper files (removeWrapperFiles),
//       once that file has said whose it is — a second read that waits beside the restore's. Before ④ the suite opens the FIFO's
//       write end (O_WRONLY|O_NONBLOCK: it opens while the hub's read waits) and HOLDS it, so both reads stay out; ⑥ writes the
//       saved bytes into it and closes it: one read has them, the other one the end of the file, and either is an answer. And the
//       Stop's removal is kept: at the round's end a side file the Stop removed is NOT put back (only a FIFO still standing is
//       unlinked and its saved file put back).
// SERVING A FIFO (the recipe's own rule): opened O_WRONLY|O_NONBLOCK (ENXIO = nobody reads yet: asked again), the saved bytes
// written, closed, then ~100 ms of rest so a reader's end-of-file read never meets a second writer; a FIFO once served is served to
// every later reader (the late registration's attach, the pid pass) until the round puts its file back — no read left waiting.
// PICTURES: VS_UI_SHOTS_DIR=<dir> (under <dir>/test-restore-reads-chrome/) or --shots <dir> (that folder itself); with neither, the
// legs run and no picture is written. Requires google-chrome or chromium (SKIP without), dtach, and a fresh `npm run build`.
// Run: node scripts/test-restore-reads-chrome.mjs [--shots <dir>]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { startChrome } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR: the one launch, the waiter handed the child
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so (test-ci-gate §2p)
import { endChild } from './lib/ends-by-identity.mjs';   // the kill law: the browser by the handle this suite holds
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-restore-reads-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const VNC_ENV = await vncEnv();   // per-run singleton-Desktop display + port (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUITE = 'test-restore-reads-chrome';
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public', 'bundle.js'))) { console.log('✗ no public/bundle.js — run `npm run build` first'); process.exit(1); }
const si = process.argv.indexOf('--shots');
const SHOTS = si > 0 && process.argv[si + 1] ? path.resolve(process.argv[si + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, SUITE) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const LANGS = ['en', 'zh'];

let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
/** a precondition: checked like a leg, and when it fails the round stops there (its end still runs) */
const need = (c, n, e) => { check(n, !!c, e); if (!c) throw Object.assign(new Error(`a precondition failed: ${n}`), { said: true }); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (v) => JSON.stringify(v);
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** a bounded poll on a named effect (hub-boot rule 6): the read once it holds, else the read marked timed out */
const until = async (fn, ms, what, step = 100) => { const end = Date.now() + ms; for (;;) { const v = await fn(); if (v) return v; if (Date.now() >= end) return markTimedOut(v, ms, what); await sleep(step); } };
const lstatOf = (p) => { try { return fs.lstatSync(p); } catch { return null; } };
const isFifo = (p) => { const st = lstatOf(p); return !!st && st.isFIFO(); };

// ── THE WORDS, read from the tree: the English keys (the ones the hub and the page say), the Chinese from src/lib/i18n-zh.js —
//    the row a key names there (the last one: a JS object keeps the last), filled the way t() fills it (src/lib/i18n.js:44-48) ──
const K = {
  chip: 'its files are still being read',   // src/lib/session-card.js:419
  tip: 'This conversation keeps running. VibeSpace is still reading its files from the data folder, so it is not opened here yet; it opens by itself once its files are read. Stop ends it.',   // session-card.js:420 — and the open's words, session-lifecycle.js:1066
  refused: '“{name}” ({sock}): its files are still being read — this change is refused until it opens. Stop ends the conversation.',   // src/ws-handler.js:472 FILES_PENDING_ACT
  stopped: '“{name}” ({sock}) was stopped here while its files were still being read.',   // src/ws-handler.js:470 FILES_PENDING_STOP
  rename: 'Rename…', renameOk: 'Rename', terminate: 'Terminate',   // the row menu (session-card.js session.rename / session.terminate) and its two dialogs' buttons
};
const ZH = fs.readFileSync(path.join(repo, 'src', 'lib', 'i18n-zh.js'), 'utf8');
const zhOf = (en) => {
  const k = JSON.stringify(en) + ': ', i = ZH.lastIndexOf(k);
  if (i < 0) return null;
  const m = /^"(?:[^"\\]|\\.)*"/.exec(ZH.slice(i + k.length, i + k.length + 4000));
  try { return m ? JSON.parse(m[0]) : null; } catch { return null; }
};
const wordsIn = (lang, en, params = null) => { const s = lang === 'zh' ? zhOf(en) : en; return s == null ? null : params ? s.replace(/\{(\w+)\}/g, (m, k) => (params[k] !== undefined ? String(params[k]) : m)) : s; };

// ── one root, one worktree (the tree's src/ + built public/ + data/bin, where the pty wrapper lives) ──
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('restore-reads-wt'), wt = path.join(root, 't');
const fakeHome = path.join(root, 'home');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
for (const rc of ['.zshrc', '.bashrc']) fs.writeFileSync(path.join(fakeHome, rc), '');   // a login shell with no rc file of its own may ask its first-run questions instead of running the echo
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the browser's HOME in the root
const ASIDE = path.join(root, 'aside');   // where each side file is moved aside, its bytes kept
execFileSync('git', ['worktree', 'add', '--detach', wt, 'HEAD'], { cwd: repo, stdio: 'ignore' });
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
for (const f of ['src', 'public', 'server.js', 'package.json', path.join('data', 'bin')]) {
  fs.rmSync(path.join(wt, f), { recursive: true, force: true });
  fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const BUF = path.join(wt, 'data', 'session-buffers'), META = path.join(wt, 'data', 'session-meta'), SOCKS = path.join(wt, 'data', 'sockets');   // server.js:223-226

// ── the hub: every start through hub-boot (test-architecture §57c), every end by its own identity ──
const hubEnv = () => ({ ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VS_NO_REAL_CLI: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PROBE_CAP_MS: '3000', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' });
let hub = null;
const startTheHub = (tag) => { hub = startHub({ root, tree: wt, port: PORT, env: hubEnv(), log: tag, ...(SHOTS ? { keepLog: path.join(SHOTS, `hub-${tag}.log`) } : {}) }); return hub; };
/** the hub's own stop (SIGTERM, its pid AND start time — hub-boot endHub), its sessions left running (hubOnly); a hub that does not
 *  end in 20 s is ended by force, by the same identity */
async function stopTheHub(why) {
  if (!hub || hub.stopped) return true;
  const h = hub;
  h.stop({ signal: 'SIGTERM', hubOnly: true });
  let ended = await until(() => h.child.exitCode !== null || h.child.signalCode !== null, 20000, `the hub's own end at its SIGTERM (${why})`);
  if (!ended) { h.stop({ signal: 'SIGKILL', hubOnly: true }); ended = await until(() => h.child.exitCode !== null || h.child.signalCode !== null, 5000, `the hub's end by force (${why})`); }
  return !!ended;
}
const WebSocket = require('ws');
/** a socket of this suite's own on the hub (sign-in off: no cookie) — the create, attach, input and kill doors */
async function hubSocket() {
  const s = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r, j) => { s.on('open', r); s.on('error', j); });
  s.on('error', () => { });
  const frames = [];
  s.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
  return { frames, send: (o) => s.send(JSON.stringify(o)), close: () => { try { s.close(); } catch { } } };
}
/** the socket's name a create gives its conversation (src/ws-create.js:692: 'cw-' + the id past «sess-»), proven by its record
 *  (data/session-meta/<socket>.json naming the id); else the record that names the id */
function sockOf(id) {
  const named = (f) => { try { return JSON.parse(fs.readFileSync(path.join(META, f), 'utf8')).webuiSessionId === id; } catch { return false; } };
  const guess = String(id).startsWith('sess-') ? 'cw-' + String(id).slice('sess-'.length) : null;
  if (guess && named(guess + '.json')) return guess;
  let names = []; try { names = fs.readdirSync(META).filter((f) => /^cw-.+\.json$/.test(f)); } catch { }
  const f = names.find(named);
  return f ? f.slice(0, -'.json'.length) : guess;
}
const recordOf = (sock) => { try { return JSON.parse(fs.readFileSync(path.join(META, sock + '.json'), 'utf8')); } catch { return null; } };

// ── THE FIFOS: the placed ones of the round, served by one quiet timer (the recipe's «SERVING A FIFO») ──
const FIFOS = new Map();   // the side file's path → { bytes, aside, serve, restUntil, served: [], held }
const serveTick = () => {
  for (const [f, p] of FIFOS) {
    if (!p.serve || Date.now() < p.restUntil) continue;
    if (!isFifo(f)) continue;   // gone (a Stop removed its wrapper files) or put back
    let fd;
    try { fd = fs.openSync(f, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); } catch { continue; }   // ENXIO: no reader waits now
    let n = 0, why = null;
    try { n = fs.writeSync(fd, p.bytes); } catch (e) { why = (e && e.code) || String(e); }
    try { fs.closeSync(fd); } catch { }
    p.served.push({ at: Date.now(), bytes: n, of: p.bytes.length, ...(why ? { why } : {}) });
    p.restUntil = Date.now() + 100;   // a reader's end-of-file read never meets a second writer
  }
};
const fifoTimer = setInterval(serveTick, 20); fifoTimer.unref();
/** ④'s HELD WRITE END: opened while the hub's read waits in the FIFO (a non-blocking open for writing succeeds only then) */
function holdWriter(s) {
  const p = FIFOS.get(s.side);
  if (!p) return { ok: false, why: 'no FIFO placed' };
  try { p.held = fs.openSync(s.side, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); return { ok: true }; } catch (e) { return { ok: false, why: (e && e.code) || String(e) }; }
}
/** ⑥: the saved bytes into the held write end, then its close (the end of the file for every reader of it) */
function releaseHeld(s) {
  const p = FIFOS.get(s.side);
  if (!p || p.held == null) return { ok: false, why: 'no write end held' };
  let n = 0, why = null;
  try { n = fs.writeSync(p.held, p.bytes); } catch (e) { why = (e && e.code) || String(e); }
  try { fs.closeSync(p.held); } catch { }
  p.held = null;
  p.served.push({ at: Date.now(), bytes: n, of: p.bytes.length, held: true, ...(why ? { why } : {}) });
  return { ok: !why && n === p.bytes.length, bytes: n, of: p.bytes.length, why };
}
/** the round's end for one survivor: no more serving, a held end closed, a FIFO still standing unlinked and its saved file put back
 *  (renamed over it — one step); a side file its Stop removed stays removed */
function putBack(s) {
  const p = FIFOS.get(s.side);
  if (!p) return 'no FIFO placed';
  FIFOS.delete(s.side);
  if (p.held != null) { try { fs.closeSync(p.held); } catch { } p.held = null; }
  const st = lstatOf(s.side);
  if (!st) return 'its side file is gone (its Stop removed its wrapper files) — not put back';
  if (!st.isFIFO()) return 'a file that is not the FIFO stands there — left as it is';
  const tmp = p.aside + '.back';
  fs.copyFileSync(p.aside, tmp);
  fs.renameSync(tmp, s.side);
  return 'the FIFO unlinked, its saved file put back';
}

// ── headless Chrome through the door, raw CDP ──
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--disable-background-timer-throttling', '--window-size=1440,900', `--user-data-dir=${path.join(root, 'chrome-profile')}`, 'about:blank'],
{ env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, polls: 120, everyMs: 250 });
process.on('exit', () => { clearInterval(fifoTimer); endChild(chrome, 'SIGKILL'); });   // (the helper's end ran first: rule nine)
if (!target) { check('chrome exposed a CDP page target', false); process.exit(1); }
const pend = new Map(), pageErrors = [];
armWatchdog({ exit: () => process.exit(1), pending: () => [...pend.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
let seq = 0;
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); p.done(m); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch { } }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000);
  pend.set(id, { method, at: Date.now(), done: (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); } });
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms, what) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } return markTimedOut(false, ms, what); };
const RCK = realClicker({ evalJs, cdp });   // THE still door: a real press, waited on while its target moves, checked where it landed
/** the row menu: the pointer moved over the row, then the page's own contextmenu event at that point (as test-may-use-chrome
 *  opens a row's menu) — no coordinate press outside THE still door (test-still-press ⑤'s ratchet); the menu's items are
 *  pressed through the door (RCK) */
const rightClick = async (expr) => {
  const at = await evalJs(`(() => { const e = ${expr}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: Math.round(q.left + Math.min(q.width / 2, 48)), y: Math.round(q.top + q.height / 2) }; })()`);
  if (!at) return false;
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
  return (await evalJs(`(() => { const e = ${expr}; if (!e) return false; e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: ${at.x}, clientY: ${at.y}, button: 2, buttons: 2 })); return true; })()`)) === true;
};
const mouseAway = () => cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1430, y: 890 });
/** the page's set-up, once, before the first navigate (its text stands ahead of every navigate below: test-architecture's census) */
const pageSetUp = async () => {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: before every navigate
};
const shots = [];
const shot = async (name) => {
  if (!SHOTS) return false;
  try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); shots.push(name); return true; } catch (e) { console.log(`    (the picture ${name} was not taken: ${e && e.message})`); return false; }
};
// the page's own facts, read the same way in every scene: a sidebar row by the live id it carries (card._webuiId, session-card.js:271),
// its chip (.sess-remote-chip), the toasts' words (#global-toasts, utils.js showToast), the row menu's items (.context-menu-item), a
// dialog's confirm button (.dialog-footer .btn-create), a window by the id it opened (winInfo._openSpec.serverId) and a terminal's text
// (the xterm buffer, never the DOM rows: the WebGL renderer paints a canvas)
const PAGE_HELPERS = `(() => { const rr = window.__rr = {
  card: (id) => [...document.querySelectorAll('.session-item-card')].find((c) => c._webuiId === id && c.offsetParent) || null,
  anyCard: (id) => [...document.querySelectorAll('.session-item-card')].some((c) => c._webuiId === id),
  nameOf: (id) => { const c = rr.card(id); return c ? (c.querySelector('.session-card-name') || c) : null; },
  chip: (id) => { const c = rr.card(id); return c ? c.querySelector('.sess-remote-chip') : null; },
  toasts: () => [...document.querySelectorAll('#global-toasts .global-toast-body')].map((b) => b.textContent),
  menuItem: (w) => [...document.querySelectorAll('.context-menu .context-menu-item')].find((e) => e.getClientRects().length > 0 && e.textContent.trim() === w) || null,
  okBtn: (w) => [...document.querySelectorAll('.dialog-footer .btn-create')].filter((b) => b.getClientRects().length > 0 && b.textContent.trim() === w).pop() || null,
  win: (sid) => [...window.app.wm.windows.values()].find((w) => w._openSpec && w._openSpec.serverId === sid) || null,
  term: (sid) => [...window.app.sessions.values()].find((v) => v && v.terminal && v.terminal.buffer && v.sessionId === sid) || null,
  termText: (sid) => { const v = rr.term(sid); if (!v) return null; const b = v.terminal.buffer.active; let s = ''; for (let i = 0; i < b.length; i++) { const l = b.getLine(i); if (l) s += l.translateToString(true) + '\\n'; } return s; },
}; return true; })()`;
const rowsSeen = (ids) => evalJs(`${J(ids)}.map((id) => { const c = window.__rr.card(id), chip = window.__rr.chip(id); return { id, card: !!c, any: window.__rr.anyCard(id), name: c ? ((c.querySelector('.session-card-name') || {}).textContent || '') : null, chip: chip ? ((chip.querySelector('.chip-text') || {}).textContent || '') : null, tip: chip ? (chip.dataset.tip || '') : null }; })`);
const toastHas = (w) => `window.__rr.toasts().includes(${J(w)})`;
/** a bounded look that NOTHING comes: true the moment a row of one of `ids` is on the page, false when the look ends with none */
const cameBack = async (ids, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await evalJs(`${J(ids)}.some((id) => window.__rr.anyCard(id))`)) return true; await sleep(200); } return false; };
const PICTURES_A_ROUND = 9;   // 1-list, 1-tip, 2-open, 3-refused, 4-stopped, 5-before, 5-after-row, 5-after-opened, 6-still-gone

// ── FIRST START: the pair, named by the create door; an echo in each; the hub's own end; the FIFOs ──
async function makeSurvivors(R) {
  const { lang } = R;
  console.log(`setup (${lang}): FIRST START — two shell conversations through the hub's create door, an echo typed in each`);
  startTheHub(`first-${lang}`);
  need(await hub.ready(), `setup (${lang}): the first start answers`);
  const c = await hubSocket();
  for (const [name, mark] of [['slow one', 'SLOW-ONE'], ['slow two', 'SLOW-TWO']]) {
    const n = c.frames.filter((m) => m && m.type === 'created').length;
    c.send({ type: 'create', backend: 'shell', mode: 'terminal', cwd: fakeHome, cols: 120, rows: 30, sessionName: name, reqId: `${lang}-c${R.pair.length + 1}` });
    const made = await until(() => c.frames.filter((m) => m && m.type === 'created')[n] || null, 30000, `the create of «${name}»`);
    const s = { name, mark, id: (made && made.sessionId) || null };
    R.pair.push(s);
    if (!s.id) continue;
    c.send({ type: 'attach', sessionId: s.id });
    await until(() => c.frames.some((m) => m && m.type === 'attached' && m.sessionId === s.id), 10000, `the attach of «${name}»`);
    c.send({ type: 'input', sessionId: s.id, data: `echo ${mark}-$((40+2))\r` });   // its OUTPUT «…-42» is in no typed line: the history it leaves
  }
  need(R.pair.length === 2 && R.pair.every((s) => s.id), `setup (${lang}): the create door made both conversations`, R.pair);
  for (const s of R.pair) { s.sock = sockOf(s.id); s.side = path.join(BUF, s.id + '.json'); s.buf = path.join(BUF, s.id + '.buf'); }
  const wrote = await until(() => R.pair.every((s) => { try { return fs.readFileSync(s.buf, 'utf8').includes(`${s.mark}-42`); } catch { return false; } }), 20000, 'each echo in its history file');
  const sides = await until(() => R.pair.every((s) => !!lstatOf(s.side)), 15000, 'each wrapper\'s side file');
  const named = await until(() => R.pair.every((s) => { const m = recordOf(s.sock); return !!m && m.webuiSessionId === s.id && m.name === s.name; }), 15000, 'each record, named');
  need(!!wrote && !!sides && !!named, `setup (${lang}): each has its history (the echo's output), its wrapper's side file and its record named «slow one» / «slow two»`, R.pair.map((s) => ({ name: s.name, id: s.id, sock: s.sock, record: recordOf(s.sock) && recordOf(s.sock).name })));
  c.close();
  need(await stopTheHub(`the ${lang} first start`), `setup (${lang}): the first start ends by its own stop (SIGTERM, its pid and start time)`);
  need(R.pair.every((s) => !!lstatOf(path.join(SOCKS, s.sock))), `setup (${lang}): both dtach conversations survive the hub's end (each socket stands)`);
  for (const s of R.pair) {
    s.aside = path.join(ASIDE, lang, s.id + '.json');
    fs.mkdirSync(path.dirname(s.aside), { recursive: true });
    fs.renameSync(s.side, s.aside);   // moved aside, its bytes kept
    const bytes = fs.readFileSync(s.aside);
    execFileSync('mkfifo', [s.side]);
    FIFOS.set(s.side, { bytes, aside: s.aside, serve: false, restUntil: 0, served: [], held: null });
  }
  need(R.pair.every((s) => isFifo(s.side)), `setup (${lang}): each side file moved aside and a FIFO made at its path (the stand-in slow disk)`);
}

// ── SECOND START + the page in the round's language ──
async function secondStart(R) {
  const { lang } = R;
  console.log(`setup (${lang}): SECOND START over the same data — the restore's read of each FIFO waits`);
  startTheHub(`second-${lang}`);
  need(await hub.ready(), `setup (${lang}): the second start answers (its listen waited for the probes' 3 s cap)`);
  const lines = [];
  for (const s of R.pair) lines.push(await hub.waitForLog(new RegExp(`⏳ ${esc(s.sock)}: its wrapper's files are still being read`), 30000));
  need(lines.every(Boolean), `setup (${lang}): the hub's journal says each is LISTED while its files are still being read (boot-restore.js:1368)`, lines);
  R.side = await hubSocket();
  R.langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` })).identifier;   // the page's language is per device (src/lib/i18n.js:9)
  await loadPage(cdp, `http://127.0.0.1:${PORT}/`);
  await evalJs(PAGE_HELPERS);
  need((await evalJs(`localStorage.getItem('vibespace.lang')`)) === lang, `(${lang}) the page runs in its language`);
  await sleep(800);
}

async function scenes(R) {
  const { lang } = R, [A, B] = R.pair;
  const W = { chip: wordsIn(lang, K.chip), tip: wordsIn(lang, K.tip), rename: wordsIn(lang, K.rename), renameOk: wordsIn(lang, K.renameOk), terminate: wordsIn(lang, K.terminate),
    refused: wordsIn(lang, K.refused, { name: A.name, sock: A.sock }), stopped: wordsIn(lang, K.stopped, { name: B.name, sock: B.sock }) };

  console.log(`① (${lang}) the list: both rows LISTED with the chip, and its tip`);
  const both = `!!(window.__rr.card(${J(A.sock)}) && window.__rr.card(${J(B.sock)}))`;
  let listed = await waitFor(both, 10000, 'both listed rows in the sidebar');
  if (!listed) { await evalJs('(window.app.sidebar && !window.app.sidebar.isOpen && window.app.sidebar.toggle(true), true)'); listed = await waitFor(both, 15000, 'both listed rows, the sidebar opened'); }
  const rows1 = await rowsSeen([A.sock, B.sock]);
  console.log(`    (the rows: ${rows1.map((x) => `«${x.name}» ${x.id}`).join(', ')})`);
  check(`① (${lang}) both rows are LISTED, each wearing the chip «${W.chip}»`, listed === true && rows1.every((x) => x.card && x.chip === W.chip), rows1);
  check(`① (${lang}) …the chip's tip says «${W.tip}»`, rows1.every((x) => x.tip === W.tip), rows1.map((x) => x.tip));
  await shot(`${lang}-1-list.png`);
  const at = await evalJs(`(() => { const c = window.__rr.chip(${J(A.sock)}); if (!c) return null; c.scrollIntoView({ block: 'center' }); const q = c.getBoundingClientRect(); return { x: Math.round(q.left + q.width / 2), y: Math.round(q.top + q.height / 2) }; })()`);
  if (at) await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y });
  const tipShown = !!at && await waitFor(`(() => { const t = document.querySelector('.instant-tooltip'); return !!t && t.style.display === 'block' && t.textContent === ${J(W.tip)}; })()`, 5000, 'the chip\'s tip on hover');
  check(`① (${lang}) …and a pointer over the chip shows that tip (the page's instant tooltip, utils.js setupInstantTooltip)`, tipShown === true, { at, tip: await evalJs(`(() => { const t = document.querySelector('.instant-tooltip'); return t ? { shown: t.style.display, text: t.textContent } : null; })()`) });
  await shot(`${lang}-1-tip.png`);
  await mouseAway();

  console.log(`② (${lang}) an open of «slow one»'s listed row: the window's words`);
  const pressed2 = await RCK(`(window.__rr.nameOf(${J(A.sock)}))`);
  const miss2 = RCK.lastMiss;
  const words2 = await waitFor(`(() => { const w = window.__rr.win(${J(A.sock)}); return !!w && [...w.content.querySelectorAll('.empty-hint')].some((e) => e.textContent === ${J(W.tip)}); })()`, 15000, 'the open window\'s words');
  const seen2 = await evalJs(`(() => { const w = window.__rr.win(${J(A.sock)}); return w ? [...w.content.querySelectorAll('.empty-hint')].map((e) => e.textContent) : null; })()`);
  check(`② (${lang}) a press on «slow one»'s listed row opens a window that says its reason's own words «${W.tip}» (it opens by itself once its files are read)`, pressed2 === true && words2 === true, { pressed2, miss2, seen2 });
  await shot(`${lang}-2-open.png`);

  console.log(`③ (${lang}) a Rename of «slow one» from its row menu: the hub refuses it`);
  const menu3 = await rightClick(`window.__rr.nameOf(${J(A.sock)})`) && await waitFor(`!!window.__rr.menuItem(${J(W.rename)})`, 5000, 'the row menu\'s Rename…');
  const item3 = menu3 === true && await RCK(`(window.__rr.menuItem(${J(W.rename)}))`);
  const dlg3 = item3 === true && await waitFor(`!!window.__rr.okBtn(${J(W.renameOk)})`, 5000, 'the Rename dialog');
  const typed3 = dlg3 === true && await evalJs(`(() => { const b = window.__rr.okBtn(${J(W.renameOk)}); const f = b && b.closest('.dialog-footer'); const i = f && f.parentElement && f.parentElement.querySelector('input'); if (!i) return false; i.focus(); i.select(); return true; })()`);
  if (typed3 === true) await cdp('Input.insertText', { text: A.name });   // its own name: the picture shows the row as it was
  const ok3 = dlg3 === true && await RCK(`(window.__rr.okBtn(${J(W.renameOk)}))`);
  const byMenu = ok3 === true && await waitFor(toastHas(W.refused), 4000, 'a notice after the menu\'s Rename');
  let road3 = byMenu === true ? 'the row menu\'s Rename (its dialog\'s press)' : null;
  if (!road3) {
    // fact (a) of the head: the menu's Rename of this row stayed on the page — the page's own rename frame carries the act to the hub
    console.log(`    (③ the row menu's Rename stayed on this page: no notice in 4 s — the row's harness writes no name back, sidebar-state.js:698; the page's own rename frame, app.renameBackendSession, carries the act to the hub now)`);
    const sent = await evalJs(`(() => { const s = ((window.app.sidebar && window.app.sidebar._allSessions) || []).find((x) => x.webuiId === ${J(A.sock)}); if (!s) return false; window.app.renameBackendSession(s, ${J(A.name)}); return true; })()`);
    if (sent === true && await waitFor(toastHas(W.refused), 8000, 'the refused notice')) road3 = 'the page\'s own rename frame (app.renameBackendSession)';
  }
  if (road3) console.log(`    (③ the notice came by ${road3})`);
  check(`③ (${lang}) the Rename of «slow one» is REFUSED by the hub and the page shows the notice «${W.refused}»`, !!road3, { menu3, item3, dlg3, typed3, ok3, byMenu, miss: RCK.lastMiss, toasts: await evalJs('window.__rr.toasts()') });
  check(`③ (${lang}) …and «slow one» is still LISTED with its chip (a refused act changes nothing)`, (await rowsSeen([A.sock]))[0].chip === W.chip);
  await shot(`${lang}-3-refused.png`);

  console.log(`④ (${lang}) a Stop of «slow two» (its row menu's Terminate): its notice, its row gone`);
  const held = holdWriter(B);   // fact (b) of the head: the Stop reads the FIFO that the hub's read still waits in, and unlinks it behind that
  console.log(`    (④ «slow two»'s FIFO write end ${held.ok ? 'is HELD by the suite before the Stop' : `could NOT be held (${held.why}) — its read is served by its path in ⑥ if the path still stands`})`);
  const menu4 = await rightClick(`window.__rr.nameOf(${J(B.sock)})`) && await waitFor(`!!window.__rr.menuItem(${J(W.terminate)})`, 5000, 'the row menu\'s Terminate');
  const item4 = menu4 === true && await RCK(`(window.__rr.menuItem(${J(W.terminate)}))`);
  const dlg4 = item4 === true && await waitFor(`!!window.__rr.okBtn(${J(W.terminate)})`, 8000, 'the Terminate confirm');
  const ok4 = dlg4 === true && await RCK(`(window.__rr.okBtn(${J(W.terminate)}))`);
  const notice4 = ok4 === true && await waitFor(toastHas(W.stopped), 10000, 'the Stop\'s notice');
  const gone4 = ok4 === true && await waitFor(`!window.__rr.anyCard(${J(B.sock)})`, 10000, 'the stopped row leaving the list');
  let early = false; for (const end = Date.now() + 3000; gone4 === true && !early && Date.now() < end; await sleep(100)) early = !lstatOf(B.side);   // (taken away before the disk has answered, what an agent said would be gone with it)
  check(`④ (${lang}) the Stop of «slow two» says «${W.stopped}»`, notice4 === true, { menu4, item4, dlg4, ok4, miss: RCK.lastMiss, toasts: await evalJs('window.__rr.toasts()') });
  check(`④ (${lang}) …its row leaves the list at once; its own side file (the FIFO's path) stands as long as the disk has not said whose it is`, gone4 === true && held.ok === true && early === false, { gone4, held, early, rows: await rowsSeen([A.sock, B.sock]) });
  await shot(`${lang}-4-stopped.png`);

  console.log(`⑤ (${lang}) «slow one»'s read lands (its FIFO served its saved bytes): before and after`);
  const before5 = (await rowsSeen([A.sock]))[0];
  check(`⑤ (${lang}) before its read lands, «slow one» is still LISTED with its chip`, before5.card === true && before5.chip === W.chip, before5);
  await shot(`${lang}-5-before.png`);
  need(FIFOS.has(A.side), `⑤ (${lang}) «slow one»'s FIFO is still placed, its read still out`);
  FIFOS.get(A.side).serve = true;
  const reg5 = await hub.waitForLog(new RegExp(`Reconnected: ${esc(A.id)}(?!\\S)`), 20000);   // boot-restore.js: «✓ Reconnected: <id>» (B-ae8c, 主开发 r13797: by its id, never its name) — the late registration's own line
  const normal5 = await waitFor(`!window.__rr.anyCard(${J(A.sock)}) && !!window.__rr.card(${J(A.id)}) && !window.__rr.chip(${J(A.id)})`, 20000, 'the normal row under its own id');
  if (normal5 === true) A.registered = true;
  check(`⑤ (${lang}) once its read lands, the hub registers «slow one» in full (its journal's «Reconnected»), and the page shows a NORMAL row under its own id: the chip gone`, !!reg5 && normal5 === true, { reg5, served: FIFOS.get(A.side) && FIFOS.get(A.side).served, rows: await rowsSeen([A.sock, A.id]) });
  await shot(`${lang}-5-after-row.png`);
  const pressed5 = normal5 === true && await RCK(`(window.__rr.nameOf(${J(A.id)}))`);
  const hist5 = pressed5 === true && await waitFor(`(() => { const t = window.__rr.termText(${J(A.id)}); return !!t && t.includes(${J(A.mark + '-42')}); })()`, 20000, 'its history in the opened terminal');
  check(`⑤ (${lang}) …opening it attaches its terminal with its history (the echo's output «${A.mark}-42»)`, hist5 === true, { pressed5, miss: RCK.lastMiss, text: pressed5 === true ? String(await evalJs(`window.__rr.termText(${J(A.id)})`) || '').trim().slice(-300) : null });
  await shot(`${lang}-5-after-opened.png`);

  console.log(`⑥ (${lang}) «slow two»'s read lands too: it stays stopped`);
  const r6 = held.ok ? releaseHeld(B) : { ok: isFifo(B.side), why: isFifo(B.side) ? 'served by its path' : 'no write end held and its path is gone: its read cannot be served' };
  if (FIFOS.get(B.side)) FIFOS.get(B.side).serve = true;   // a FIFO still standing at its path is served to every reader too
  const sideGone = !!(await until(() => !lstatOf(B.side), 10000, '«slow two»\'s side file removed, once the disk has answered'));
  const back6 = await cameBack([B.sock, B.id], 4000);
  const relog6 = new RegExp(`Reconnected: ${esc(B.id)}(?!\\S)`).test(hub.log());   // by its id, as ⑤ waits for A's (the same form: ⑤'s wait proves it bites)
  check(`⑥ (${lang}) its saved bytes reach the read still out (${r6.ok ? `${r6.bytes != null ? r6.bytes + ' bytes' : 'served'}` : r6.why})`, r6.ok === true, r6);
  check(`⑥ (${lang}) …the disk has answered: its own side file goes now`, sideGone === true, { sideGone, stands: !!lstatOf(B.side), served: FIFOS.get(B.side) && FIFOS.get(B.side).served });
  check(`⑥ (${lang}) …and «slow two» stays gone: no row comes back in 4 s, and the hub registers nothing of it`, back6 === false && relog6 === false, { back6, relog6, rows: await rowsSeen([B.sock, B.id]) });
  await shot(`${lang}-6-still-gone.png`);
}

/** the round's end, on every road: the FIFOs gone and the saved files put back, the pair ended through the hub's own kill door, the
 *  page away, the hub ended by its identity, and the round's saved layout removed (the next round's page restores no window of this
 *  one; test-phone-reload-shown-ui writes its own scratch hub's data/layouts.json the same way) */
async function endRound(R) {
  console.log(`end (${R.lang}): the FIFOs unlinked and the saved files put back, the pair ended through the hub's kill door, the hub ended by its identity`);
  for (const s of R.pair) if (s.side) console.log(`    «${s.name}»: ${putBack(s)}`);
  if (R.side && hub && !hub.stopped) {
    const ids = [...new Set(R.pair.flatMap((s) => [s.id, s.sock]).filter(Boolean))];
    for (const id of ids) {
      R.side.send({ type: 'kill', sessionId: id });
      await until(() => R.side.frames.some((m) => m && m.type === 'killed' && m.sessionId === id), 5000, `the hub's answer to the kill of ${id}`);
    }
  }
  if (R.side) R.side.close();
  try { await cdp('Page.navigate', { url: 'about:blank' }); } catch { }
  if (R.langScript) { try { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: R.langScript }); } catch { } }
  check(`end (${R.lang}): the hub ends by its own stop`, await stopTheHub(`the ${R.lang} round's end`));
  fs.rmSync(path.join(wt, 'data', 'layouts.json'), { force: true });
}

try {
  console.log(`pictures: ${SHOTS || 'none (set VS_UI_SHOTS_DIR, or pass --shots <dir>)'}`);
  const missing = Object.values(K).filter((en) => zhOf(en) == null);
  const ws = fs.readFileSync(path.join(repo, 'src', 'ws-handler.js'), 'utf8'), card = fs.readFileSync(path.join(repo, 'src', 'lib', 'session-card.js'), 'utf8');
  check('the words this suite asserts are the tree\'s own (the hub\'s two notices in src/ws-handler.js, the chip and its tip in src/lib/session-card.js), each with its zh row', missing.length === 0 && ws.includes(K.refused) && ws.includes(K.stopped) && card.includes(K.chip) && card.includes(K.tip), { missing });
  await pageSetUp();
  for (const lang of LANGS) {
    console.log(`\n── ${lang} ──`);
    const R = { lang, pair: [], side: null, langScript: null };
    try { await makeSurvivors(R); await secondStart(R); await scenes(R); } catch (e) { if (!(e && e.said)) { failed++; console.error(`  ✗ the ${lang} round threw: ${(e && e.stack) || e}`); } } finally { try { await endRound(R); } catch (e) { failed++; console.error(`  ✗ the ${lang} round's end threw: ${(e && e.stack) || e}`); } }
  }
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
  if (SHOTS) check(`every picture written (${shots.length} of ${LANGS.length * PICTURES_A_ROUND} in ${SHOTS})`, shots.length === LANGS.length * PICTURES_A_ROUND, shots);
} catch (e) {
  failed++;
  console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
