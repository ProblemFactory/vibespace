#!/usr/bin/env node
// A PHONE COMES BACK TO THE WINDOW THE PERSON WAS IN (B-b35b, 主开发 r5909). Found by lane artifacts-by-intent while placing r5865,
// and placed by this suite's scene at the release (run c3184a441-20261129023405-both).
//
// THE LAW. On a phone only the window on show is displayed. After a reload, the phone shows the window this tab had on show from the
// first picture on (layout.js _frontOfLaid, mobile-nav.js restoreShown). A window whose content comes LATE never takes the screen from
// it, and is never noted as the window on show by its own coming. The file viewer is such a window: its content is made only after
// /api/file/info answers. Its FRAME stands from the first turn (row B-b8f0, layout.js layRow), and what comes into a frame takes no front.
// Only a person's own act changes the window on show: a press on another window, or a window the person opens then.
// A desktop-width page has no phone nav, so nothing changes there.
//
// A worktree server of this tree (esbuild bundle) boots on ONE desktop. Its record holds one STOPPED conversation: the transcript is
// on disk and the claude never answers. Headless chrome over raw CDP drives a PHONE page (390×844, touch):
//   ⓪ THE SCENE: the phone shows the conversation. The person opens a picture: the viewer takes the screen, and the phone's own
//      save writes it into the desktop's record (a real press first makes the save the person's). The person goes back to the
//      conversation by the title's switcher (real presses through the still door).
//   ① RED CONTROL: the release's order is planted back on this page. A document-start trap brings what comes into a frame to the front,
//      as a maker that knows no frame does, and the plant is witnessed. After a reload the late viewer takes the screen and is noted: red at will. The person goes back.
//   ② THE LAW: after a reload, once the late viewer has its content (made after the put-back, witnessed: the file's answer is held back till then) and once the boot's span is over,
//      the conversation is on show and noted, and the viewer is built but not shown. A second reload reads the same.
//   ③ A picture the PERSON opens after the reload takes the screen and is noted (a person's act changes the window on show).
//   ④ TWO LATE WINDOWS: both viewers are in the record and both are built after the put-back. Neither is shown; the conversation
//      stays on show.
//   ⑤ A DESKTOP-WIDTH page (1440×900) on the same record: no phone nav; the window that lies highest in the record is in front (the last picture), and stays it.
//   ⑥ A CONVERSATION THAT NO LONGER EXISTS at the reload (its transcript gone, the hub no longer lists it): the phone shows the
//      conversation's own row, its stopped tile «Session stopped — click to resume» (layout.js placeholderFor). Never a late viewer.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c, B-cdb2)
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR: the one launch, the waiter handed the child
import { buildClientBundleApi } from './client-bundle.mjs';   // 主开发 r1291: the suite's client is built as the product builds its own
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-phone-reload-shown-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // the per-run singleton-Desktop display and port for every server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');

let skipped = 0;
const { ok, counts } = checker();   // THE ONE checker (scripts/lib/check.mjs): a condition is a boolean and a name a string, else it throws
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const J = JSON.stringify;
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
// ONE minted root (hub-boot rules 1 and 9), made before anything of the suite exists. At exit, or at a signal, the helper ends the hub
// and everything rooted here (the CLIs and Chrome carry the root's HOME), removes the worktree through git, then the root.
const ROOT = mintRoot('prs-ui');
const procs = new Set(); let hub = null; const sockets = new Set();
// the conversation's folder is OUTSIDE /tmp/vs-*: session discovery skips every scratch cwd and every minted root (src/fixture-guard.js)
const CONV = fs.mkdtempSync(path.join(os.tmpdir(), 'prs-conv-'));
/** the suite's own end, registered AFTER the mint, so it runs after the helper's end (hub-boot rule 3: no signal line of its own) */
function cleanup() {
  for (const s of sockets) { try { s.close(); } catch { } }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  if (hub) { try { hub.stop(); } catch { } }
  try { fs.rmSync(CONV, { recursive: true, force: true }); } catch { }
}
process.on('exit', cleanup);

// ── the record (invented words and ids) ──
const CID = 'c0ffee35-0000-4000-8000-0000000000b5';
const META = [{ id: 'desk-1', name: 'Desk 1' }];
// a 1×1 PNG: a picture opens in the file viewer (type 'viewer', a rendered viewer), which the restore builds after its file read
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!dtachOk) ok(false, 'dtach is NOT installed — this suite cannot run its sessions here: a red, never a green skip');
else await (async () => {
  const fakeHome = path.join(ROOT, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });   // the HOME in the root (rules 2 and 9)
  const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
  fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 }); // a claude that never answers (VS_NO_REAL_CLI)
  const PORT = await freePort();
  const BASE = `http://127.0.0.1:${PORT}`;
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' });   // the root's ONE worktree (rule 1; the helper removes it through git)
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  const version = JSON.parse(fs.readFileSync(path.join(wt, 'package.json'), 'utf8')).version;
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(version)};\n`);
  await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
  ok(fs.statSync(path.join(wt, 'public/bundle.js')).size > 500000, 'the worktree built its own bundle (scripts/client-bundle.mjs, the product\'s own options)');

  // the STOPPED conversation: its transcript under the scratch HOME (discovery lists it stopped), its row c-1 on Desk 1
  const cwd = path.join(CONV, 'harbor'); fs.mkdirSync(cwd, { recursive: true });
  const proj = path.join(fakeHome, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, CID + '.jsonl'), [
    J({ type: 'user', cwd, sessionId: CID, uuid: 'u00000b5-0000-4000-8000-000000000001', timestamp: '2026-11-28T10:00:00.000Z', message: { role: 'user', content: 'Harbor notes' } }),
    J({ type: 'assistant', cwd, sessionId: CID, uuid: 'a00000b5-0000-4000-8000-000000000001', parentUuid: 'u00000b5-0000-4000-8000-000000000001', timestamp: '2026-11-28T10:00:05.000Z', message: { id: 'msg_b5', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'noted' }], usage: { input_tokens: 1, output_tokens: 1 } } }),
  ].join('\n') + '\n');
  const filesDir = path.join(ROOT, 'files'); fs.mkdirSync(filesDir, { recursive: true });
  const PIC = path.join(filesDir, 'pier.png'); fs.writeFileSync(PIC, PNG);
  const layouts = { current: null, autoSave: null, saved: {}, customGrids: [], desktopMeta: META.map((m) => ({ ...m })), desktops: {
    'desk-1': { autoSave: { windows: [{ winId: 'c-1', title: `Harbor notes — ${cwd}`, type: 'chat', isMinimized: false, isMaximized: false, gridBounds: { left: 0.1, top: 0.1, width: 0.5, height: 0.6 }, zIndex: 100, backend: 'claude', backendSessionId: CID, claudeSessionId: CID, cwd, serverSessionId: 'sess-1-35000' }], grid: null, updatedAt: 1000 } } } };
  fs.rmSync(path.join(wt, 'data'), { recursive: true, force: true }); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
  execFileSync('cp', ['-r', path.join(repo, 'data', 'bin'), path.join(wt, 'data', 'bin')]); // the tracked wrappers (without them every session dies at birth)
  fs.writeFileSync(path.join(wt, 'data', 'layouts.json'), J(layouts, null, 1));
  hub = startHub({ root: ROOT, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '' } });
  const journal = () => hub.log();
  if (!ok(!!(await until(() => journal().includes('Ready.'), 60000, 100)), 'the worktree server booted', journal().slice(-800))) return;
  const api = async (p) => (await fetch(`${BASE}${p}`)).json();
  const recordOf = async () => { const l = await api('/api/layouts').catch(() => null); return ((((l && l.desktops) || {})['desk-1'] || {}).autoSave || {}).windows || []; };

  // ── headless chrome over raw CDP ──
  const CDP = await freePort();
  const xdg = fs.mkdtempSync(path.join(ROOT, 'xdg-')); fs.chmodSync(xdg, 0o700);
  // B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  const ch = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--window-size=1440,900', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv({ PATH: process.env.PATH }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: fakeHome, XDG_RUNTIME_DIR: xdg } });
  procs.add(ch);
  const pages = async () => { try { return (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).filter((t) => t.type === 'page'); } catch { return []; } };
  const first = await waitPageTarget(CDP, { polls: 120, everyMs: 250, child: ch });   // §47h: the waiter handed the child (its spawn-to-page time said)
  if (!ok(!!first, 'chrome exposed a CDP page target')) return;
  // a second page (the desktop-width one), opened by the first page's socket
  const newPage = async () => { const { targetId } = await PH.send('Target.createTarget', { url: 'about:blank', newWindow: true }); let pt = null; for (let i = 0; i < 40 && !pt; i++) { pt = (await pages()).find((t) => t.id === targetId); if (!pt) await sleep(150); } return pt ? client(pt.webSocketDebuggerUrl, { targetId }) : null; };
  // every content that comes into a frame (the page's one maker, asked for the id of a frame that stands), kept with the moment's fact: was
  // the phone's put-back of its window over (mobile-nav.js `_shownBooted`)? — the witness that it came LATE. The file's answer waits for that
  // moment, or it might come before it; `__plantOn` (the RED CONTROL): what comes in is brought to the front, as the release's maker did
  const WATCH = `(() => { window.__fills = []; let a; const over = () => !!a && (a._mobileNav ? !!a._mobileNav._shownBooted : !!a.layoutManager && !a.layoutManager._bootRestoring), get = window.fetch;
    window.fetch = async (u, ...r) => { if (String((u && u.url) || u).includes('/api/file/info')) for (let i = 0; i < 300 && !over(); i++) await new Promise((d) => setTimeout(d, 50)); return get.call(window, u, ...r); };
    Object.defineProperty(window, 'app', { configurable: true, get() { return a; }, set(v) { a = v; const wm = v && v.wm, make = wm && wm.createWindow; if (!make) return; wm.createWindow = (o) => { const f = o && o.syncId ? wm.windows.get(o.syncId) : null, frame = !!(f && f._frame), putBack = over(), w = make(o); if (frame && w) { window.__fills.push({ id: w.id, putBack }); if (window.__plantOn) { window.__plant = true; wm.focusWindow(w.id); } } return w; }; } }); })();`;
  const PLANT = `window.__plantOn = true;`;
  const client = async (wsUrl, { phone = false, targetId = null } = {}) => {
    const sock = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 }); sockets.add(sock);
    await new Promise((r, e) => { sock.on('open', r); sock.on('error', e); });
    let seq = 0; const pend = new Map();
    sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
    const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'en'); } catch {}` + WATCH });
    if (phone) { await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
    else await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const X = { send, ev };
    const up = async () => { const u = await until(async () => { try { return await ev('!!(window.app && window.app.desktopManager && window.app.desktopManager.activeDesktopId)'); } catch { return false; } }, 30000, 200); if (u) await ev('window.app.ready'); return u; };
    X.boot = async () => { await send('Page.navigate', { url: `${BASE}/` }); return up(); };
    // a reload is read in the NEW document only: the old one is marked first, and the wait is for a page without the mark
    X.reload = async () => { await ev('(window.__oldDoc = true)'); await send('Page.reload', {}); const fresh = await until(async () => { try { return await ev('!window.__oldDoc'); } catch { return false; } }, 20000, 100); return fresh && up(); };
    // a REAL press through THE still door (scratch.mjs realClicker): measured, aimed, landed where it was aimed — a pointerdown,
    // which the layout reads as the person's input. A CSS selector, or an expression that starts with «(»
    X.press = realClicker({ evalJs: ev, cdp: send });
    // the RED CONTROL's plant, on THIS page only: from the next document on, what comes into a frame is brought to the
    // front (the release's order) — the trap above stands before the app does and the restore starts 1.5 s later; witnessed by __plant
    let plantId = null;
    X.plant = async (on) => { if (on) { const r = await send('Page.addScriptToEvaluateOnNewDocument', { source: PLANT }); plantId = (r && r.identifier) || null; return !!plantId; } if (plantId) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: plantId }); plantId = null; return true; };
    X.close = async () => { try { if (targetId) await send('Target.closeTarget', { targetId }); } catch { } };
    return X;
  };

  // THE WINDOW ON SHOW, read: the active window's kind and id, whether it is displayed, the phone's note of its window on show for
  // the desktop (sessionStorage vibespace.phoneShown) and that window's kind, the boot's own marks, and every window's kind
  const SHOWN = `(() => { const wm = app.wm, d = app.desktopManager.activeDesktopId, w = wm.windows.get(wm.activeWindowId); let note = null; try { note = JSON.parse(sessionStorage.getItem('vibespace.phoneShown') || '{}')[d] || null; } catch { } const nw = note ? wm.windows.get(note) : null; return { active: w ? w.type : null, activeId: wm.activeWindowId || null, displayed: !!w && w.element.getClientRects().length > 0, note, noteType: nw ? nw.type : null, putBackOver: !!(app._mobileNav && app._mobileNav._shownBooted), booting: !!app.layoutManager._booting, windows: [...wm.windows.values()].map((x) => x.type + ':' + x.id) }; })()`;
  // every window this document filled, with the fact read at its filling (was the phone's put-back over?) and whether it is displayed now
  const LATE = `(window.__fills || []).map((x) => { const w = app.wm.windows.get(x.id); return { type: w ? w.type : null, id: x.id, title: w ? String(w.title || '') : null, putBack: x.putBack, displayed: !!w && w.element.getClientRects().length > 0 }; })`;
  const CHAT_ID = `(([...app.wm.windows.values()].find((w) => w.type === 'chat') || {}).id || null)`;
  const viewerBuilt = (name) => `[...app.wm.windows.values()].some((w) => w.type === 'viewer' && !w._frame && String(w.title || '').includes(${J(name)}))`;
  const viewerOf = (late, name) => late.find((x) => x.type === 'viewer' && String(x.title || '').includes(name)) || null;
  const PICS = ['pier.png', 'dock.png'];
  fs.writeFileSync(path.join(filesDir, 'dock.png'), PNG);

  const PH = await client(first.webSocketDebuggerUrl, { phone: true });
  let chatId = null;
  const chatOnShow = (s) => s.active === 'chat' && s.activeId === chatId && s.displayed === true;
  const viewersHidden = (late, names) => names.every((n) => { const v = viewerOf(late, n); return !!v && v.displayed === false; });
  // the person goes back to the conversation by the title's switcher: a press on the title, then a press on its row
  const backToChat = async () => {
    const titled = await PH.press('#mobile-nav-title');
    const listed = await until(async () => PH.ev(`!!document.querySelector('.mobile-win-switcher .mobile-win-row[data-win-id="${chatId}"]')`), 5000, 100);
    const rowed = listed && await PH.press(`.mobile-win-switcher .mobile-win-row[data-win-id="${chatId}"]`);
    const back = await until(async () => { const s = await PH.ev(SHOWN); return chatOnShow(s) && s.note === chatId; }, 8000, 150);
    return { titled, listed, rowed, back, s: await PH.ev(SHOWN) };
  };
  // the person opens a picture: a real press on the conversation (the save that follows is the person's), then the door a file's tap calls
  const openPicture = async (name) => {
    const pressed = await PH.press(`(app.wm.windows.get(${J(chatId)}).content)`);
    await PH.ev(`(app.openFile(${J(path.join(filesDir, name))}, ${J(name)}), true)`);
    const shown = await until(async () => { const s = await PH.ev(SHOWN); return s.active === 'viewer' && s.displayed && (await PH.ev(viewerBuilt(name))); }, 15000, 150);
    const noted = await until(async () => { const t = await PH.ev(SHOWN); return t.note === t.activeId && t.noteType === 'viewer'; }, 5000, 100);
    const inRecord = await until(async () => (await recordOf()).some((w) => w && w.type === 'viewer' && String(w.filePath || w.title || '').includes(name)), 15000, 250);
    return { pressed, shown, noted, inRecord, s: await PH.ev(SHOWN), rec: (await recordOf()).map((w) => `${w.type}:${w.winId}`) };
  };
  // a reload, read once every named viewer is built, then once the boot's span is over
  const readAfterReload = async (X, names) => {
    const booted = await X.reload();
    const built = await until(async () => { for (const n of names) if (!(await X.ev(viewerBuilt(n)))) return false; return true; }, 20000, 100);
    const atBuilt = await X.ev(SHOWN), late = await X.ev(LATE);
    const over = await until(async () => !(await X.ev('app.layoutManager._booting')), 15000, 200);
    const atEnd = await X.ev(SHOWN), lateEnd = await X.ev(LATE), plant = (await X.ev('window.__plant === true')) === true;
    return { booted, built, over, atBuilt, atEnd, late, lateEnd, plant, allLate: names.every((n) => { const v = viewerOf(late, n); return !!v && v.putBack === true; }) };
  };

  try {
    console.log('⓪ THE SCENE — a phone in a conversation, a picture opened, back to the conversation');
    if (!ok(await PH.boot() && (await PH.ev('app.isMobile')) === true, '⓪ the page booted as a phone (390×844, touch)')) return;
    await until(async () => !!(await PH.ev(CHAT_ID)), 20000, 200); chatId = await PH.ev(CHAT_ID);
    const s0 = await PH.ev(SHOWN);
    if (!ok(!!chatId && chatOnShow(s0), '⓪ the phone shows the conversation (its window built from the record, on show)', s0)) return;
    const o0 = await openPicture('pier.png');
    if (!ok(o0.pressed && o0.shown && o0.noted && o0.inRecord && o0.rec.includes(`chat:${chatId}`), '⓪ the person opened a picture: the viewer took the screen and was noted, and the phone\'s own save put it in the desktop\'s record beside the conversation (the plant)', o0)) return;
    const b0 = await backToChat();
    if (!ok(b0.titled && b0.listed && b0.rowed && b0.back, '⓪ the person went back to the conversation (the title\'s switcher, two real presses): it is on show and noted as the phone\'s window on show', b0)) return;

    console.log('① RED CONTROL — the release\'s order planted back on this page');
    const planted = await PH.plant(true);
    const c1 = await readAfterReload(PH, ['pier.png']);
    const unplanted = await PH.plant(false);
    ok(planted && c1.plant && c1.booted && c1.built && c1.allLate && c1.atEnd.active === 'viewer' && c1.atEnd.noteType === 'viewer' && !chatOnShow(c1.atEnd), '① RED CONTROL: with what comes into a frame brought to the front (the release\'s order; the plant witnessed), the late viewer TAKES the screen after the reload and is NOTED, so the old order is red at will', { plant: c1.plant, allLate: c1.allLate, atBuilt: c1.atBuilt, atEnd: c1.atEnd });
    const b1 = await backToChat();
    if (!ok(unplanted && b1.back, '① …the plant is removed, and the person goes back to the conversation (the switcher)', b1)) return;

    console.log('② THE LAW — a reload comes back to the conversation');
    const r2 = await readAfterReload(PH, ['pier.png']);
    ok(r2.booted && r2.built && r2.allLate && !r2.plant, '② after the reload the viewer\'s content came LATE, after the phone had put its own window back (the scene formed; no plant on this page)', { late: r2.late, plant: r2.plant });
    ok(chatOnShow(r2.atBuilt) && viewersHidden(r2.late, ['pier.png']), '② once the late viewer is built, the conversation the person was in is on show; the viewer is built but not shown', { atBuilt: r2.atBuilt, late: r2.late });
    ok(r2.over && chatOnShow(r2.atEnd) && r2.atEnd.note === chatId, '② once the boot\'s span is over, the conversation is still on show and still the phone\'s noted window (nothing late was noted by its own creation)', r2.atEnd);
    const r2b = await readAfterReload(PH, ['pier.png']);
    ok(r2b.booted && r2b.built && r2b.over && chatOnShow(r2b.atBuilt) && chatOnShow(r2b.atEnd) && r2b.atEnd.note === chatId, '② a second reload comes back to the conversation too', { atBuilt: r2b.atBuilt, atEnd: r2b.atEnd });

    console.log('③ a picture the PERSON opens after the reload takes the screen');
    const o3 = await openPicture('dock.png');
    ok(o3.pressed && o3.shown && o3.noted && o3.s.active === 'viewer', '③ after the reload the person opens a second picture: its viewer takes the screen and is noted (a person\'s act changes the window on show)', o3);
    const b3 = await backToChat();
    if (!ok(b3.back && o3.inRecord, '③ …both pictures stand in the desktop\'s record, and the person goes back to the conversation', { b3, rec: o3.rec })) return;

    console.log('④ TWO LATE WINDOWS');
    const r4 = await readAfterReload(PH, PICS);
    ok(r4.booted && r4.built && r4.allLate, '④ after the reload BOTH viewers\' contents came late (each after the phone\'s put-back)', r4.late);
    ok(chatOnShow(r4.atBuilt) && viewersHidden(r4.late, PICS) && r4.over && chatOnShow(r4.atEnd) && r4.atEnd.note === chatId, '④ …the conversation stays on show and noted, and neither late viewer is shown', { atBuilt: r4.atBuilt, atEnd: r4.atEnd, late: r4.lateEnd });

    console.log('⑤ A DESKTOP-WIDTH PAGE');
    const DK = await newPage();
    const dBoot = !!DK && await DK.boot();
    const dBuilt = dBoot && await until(async () => { for (const n of PICS) if (!(await DK.ev(viewerBuilt(n)))) return false; return true; }, 20000, 100);
    const dRead = dBoot ? await DK.ev(`({ phoneNav: !!app._mobileNav, mobile: app.isMobile === true, active: (app.wm.windows.get(app.wm.activeWindowId) || {}).type || null })`) : null;
    ok(dBoot && dBuilt && !!dRead && dRead.phoneNav === false && dRead.mobile === false && dRead.active === 'viewer', '⑤ a desktop-width page (1440×900) on the same record has no phone nav: the window that lies highest in the record, the last picture, is in front', dRead);
    if (DK) await DK.close();

    console.log('⑥ A CONVERSATION THAT NO LONGER EXISTS at the reload');
    fs.rmSync(path.join(proj, CID + '.jsonl'), { force: true });
    const listed6 = async () => { const l = await api('/api/sessions?rebuild=1').catch(() => null); const all = (l && (l.sessions || l)) || []; return Array.isArray(all) ? all : []; };
    const gone = await until(async () => !(await listed6()).some((s) => s && (s.backendSessionId === CID || s.sessionId === CID || s.claudeSessionId === CID)), 20000, 500);
    ok(gone, '⑥ the conversation no longer exists: its transcript is removed and the hub no longer lists it', { gone });
    const r6 = await readAfterReload(PH, PICS);
    const form6 = await PH.ev(`(() => { const w = app.wm.windows.get(${J(chatId)}); if (!w) return null; const ph = w.content && w.content.querySelector('.session-placeholder'); return { type: w.type, placeholder: ph ? (ph.dataset.placeholder || 'yes') : null, words: String(((ph || w.content) || {}).textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 160) }; })()`);
    console.log(`  · ⑥ what is shown: the row ${chatId}: ${J(form6)}`);
    ok(r6.booted && r6.built && r6.over && r6.atEnd.activeId === chatId && r6.atEnd.displayed === true && viewersHidden(r6.lateEnd, PICS) && !!form6 && form6.placeholder === 'stopped' && /Session stopped — click to resume/.test(form6.words), '⑥ …after the reload the phone shows the conversation\'s OWN row: its stopped tile «Session stopped — click to resume» (the hub no longer lists it; the row stays the window on show), never a late viewer; neither viewer is shown', { atBuilt: r6.atBuilt, atEnd: r6.atEnd, form6 });
  } catch (e) {
    ok(false, 'the suite threw', e && e.stack ? e.stack.split('\n').slice(0, 4).join(' | ') : String(e));
  }
})();

console.log(`\n${counts.fail ? `${counts.fail} FAILED` : 'ALL PASS'} (${counts.pass} passed${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(counts.fail ? 1 : 0);
