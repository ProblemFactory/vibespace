#!/usr/bin/env node
// A LONG PRESS ON CHAT TEXT SELECTS IT — the real browser (lane mobile-select, 2026-10-02; the owner, from a tester's
// phone: "手机模式下想要复制一段chatview里的内容会触发右键菜单导致选择了右键菜单的内容，无法正确选择要复制的内容").
// A THROWAWAY server in a git worktree (own data/, a scratch HOME with one view-only fixture transcript) + headless
// chrome over raw CDP. The phone: 390×844, DPR 3, an Android UA, touch emulation, hover:none / pointer:coarse.
// TWO touch paths, both measured:
//   ANDROID-SHAPED — Emulation.setEmitTouchEventsForMouse('mobile'): Chrome's OWN gesture provider runs, so the native
//     long press happens (selectstart → the word selected → a TRUSTED contextmenu, pointerType touch, ~680 ms) beside
//     our 500 ms timer — the incident's exact order. (Input.dispatchTouchEvent never produces the native long press in
//     headless — measured.)
//   iOS-SHAPED — Input.dispatchTouchEvent held 700 ms: no native long press, our timer is the only menu source.
// Legs:
//   ① the … button on every user / assistant text message, ≥ 36 px wide, drawn over none of its message's words, the
//      element under its own centre (verify r1 F1: a code-first message's toolbar painted over it), no code block /
//      table narrowed beside it (F1: a BFC beside the float was 38 px narrower to its end); ①b the same in BUBBLE mode
//      (F2: the shrink-to-fit bubble put a short message's words UNDER the button)
//   ② ANDROID: a long press on an assistant paragraph ⇒ the platform's selection (non-empty, in that paragraph), the
//      trusted contextmenu NOT cancelled, no synthetic one, NO menu in the DOM, nothing drawn over the selected word
//   ③ iOS: a long press on the words ⇒ no synthetic contextmenu, no menu
//   ④ a long press on the message's chrome — the gutter, the Thinking toggle, the role label (label mode) ⇒ the menu;
//      ANDROID in the gutter: ONE menu build (the trusted one after ours is swallowed)
//   ⑤ the … tap ⇒ the menu; Copy text ⇒ the WHOLE message on the clipboard, the toast naming its lines (M3)
//   ⑥ M2: the menu open, a long press on another message's words ⇒ the menu closes, the selection stands
//   ⑦ M2 census on live surfaces: the message menu, Message details, a toast — every element computed user-select none;
//      each chrome selector built INSIDE the selectable chat list still none, a plain div there 'text' (the control)
//   ⑧ DESKTOP unchanged (1280×800, mouse): no … buttons; a right-click on the words is not cancelled and opens no app
//      menu; a right-click on the strip opens Message details
//   ⑨ a touch TABLET (1024×768, hover none / pointer coarse, not ≤ 768 px): the hover buttons are hidden, the … is the
//      element under its centre and a tap on it opens the menu (verify r1 F3: an invisible "Open in editor" sat over it)
//   ⑩ A CONTROL NEVER COVERS THE WORDS IT SERVES (lane think-tools-phone, the owner 2026-11-07 from a phone: «这个换行和复制按钮
//      挡住了字，并且隐藏不掉。»): at 360 px (touch) the Thinking block (the owner's zh words) and every code fence — no shown tool's rect
//      covers a word of its block (\S+ ranges clipped to the block's box), at rest AND scrolled sideways to the end; the
//      Thinking block carries ONE Copy, in its summary (no Wrap); every tool a finger's target (≥ 44 px, words ≥ 12 px);
//      its Copy tapped = the whole thinking on the clipboard, the block still open; then the 1280-px desktop page, the
//      mouse over each block in turn: no word under a shown tool, the thinking's one door, the 24 px mouse target kept.
//      ROUND 2 (the acceptance: the tap leg red 7 of 8): this suite's ⑧ / ⑨ pages open the same session, the hub's window
//      sync hides + shows this chat for 4 ms during ⑩ and arms its RESUME (2.8 s in which an input-less scroll goes back
//      to the tail) — the tap now waits for the door to SETTLE and the door's rect must not move between touchstart and
//      click; a PERSON inside an armed resume (a finger drag, then the tap) copies, the door unmoved past both re-tail
//      rungs; a tap on the summary's label folds the block, one on its door never; and on the desktop a mouse click on
//      Copy leaves its row to FADE when the mouse leaves while a keyboard Tab shows it (:focus-visible, not :focus-within)
// Requires google-chrome (SKIP without). Run: node scripts/test-mobile-select.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, stillPresser, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
import { frontState, becameFront, frontShot } from './cdp-front-shot.mjs';   // a picture is of the page in front (r1354)
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-mobile-select'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2);
const ROOT = scratchDir('msel'); // ONE scratch root: the worktree, HOME, chrome profile and shots live under it
const wt = path.join(ROOT, 'wt'), fakeHome = path.join(ROOT, 'home'), SHOTS = path.join(ROOT, 'shots');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
fs.mkdirSync(SHOTS, { recursive: true });
const CWD = path.join(fakeHome, 'proj');
const SID = 'f01d0000-0000-4000-8000-00000000c0de'; // view-only fixture (the mobile-gaps precedent: a non-guarded id under a scratch HOME)
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the fixture: four turns, each answer a wrapped paragraph + a code block, one Thinking card ──────────────────────
fs.mkdirSync(CWD, { recursive: true });
const ANSWER = (k) => `Answer ${k}: the quick brown fox jumps over the lazy dog, a line of prose long enough to wrap on a phone screen twice over.\n\n\`\`\`js\nconst x = ${k};\n\`\`\``;
// verify r1: a message whose FIRST block is a code block (its toolbar sat over the …) and one whose first block is a table
const CODE_FIRST = '```js\nconst x = 0; // a code block as the FIRST block of the message\n```\nthen a closing line.';
const TABLE_FIRST = '| col a | col b |\n|---|---|\n| 1 | 2 |\n\na line after the table.';
// ⑩: the owner's Thinking block, word for word the shape of the owner's shot (a zh line long enough to run under a top-right tool)
const THINK = 'W46N43 的炮塔能量只剩 150–210，原因大概是 spawn 队列卡了：队首的 harvester 要求要 3640 能量，但能量上限只有 600，又排在最高优先级，把后面的加能量单位全堵住了。我接下来查清并疏通。';
const textOf = (k) => (k === 0 ? CODE_FIRST : k === 1 ? TABLE_FIRST : ANSWER(k));
{
  const lines = []; let ts0 = Date.now() - 3600e3, n = 0;
  const ts = () => new Date((ts0 += 5e3)).toISOString();
  for (let k = 0; k < 6; k++) {
    // k = 0 is a two-letter question: in bubble mode a message shorter than the button is the one whose words fell
    // UNDER it (verify r1 F2 — the longer questions still wrapped beside the float, so only this row catches a revert)
    lines.push(JSON.stringify({ type: 'user', message: { role: 'user', content: k === 0 ? 'hi' : `question ${k} about the deployment plan` }, uuid: `u-${n++}`, timestamp: ts(), cwd: CWD, sessionId: SID }));
    if (k === 1) lines.push(JSON.stringify({ type: 'assistant', message: { id: `msg_t${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'thinking', thinking: THINK, signature: 'sig' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `t-${n++}`, timestamp: ts(), cwd: CWD, sessionId: SID }));
    lines.push(JSON.stringify({ type: 'assistant', message: { id: `msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: textOf(k) }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: `a-${n++}`, timestamp: ts(), cwd: CWD, sessionId: SID }));
  }
  const proj = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  fs.writeFileSync(path.join(proj, `${SID}.jsonl`), lines.join('\n') + '\n');
}

// ── throwaway server in a worktree (no rebuild: overlays the built public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }, stdio: 'ignore' });
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
// B-1279 / B-442c (主开发 r12761, slice K4): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const cleanup = () => {
  endsOf([ROOT]);   // first: the ONE root's own (the worktree, the home and Chrome's profile lie under it)
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv.kill('SIGKILL'); } catch {}
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [path.join(ROOT, 'chrome'), fakeHome, wt]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
  if (!failed) { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} } // a red run keeps its shots for the human look
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); break; } catch { await sleep(250); } }

// ── raw CDP, one client per page ────────────────────────────────────────────
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) {
  try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch {}
  if (!target) await sleep(250);
}
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
// A PICTURE IS OF THE PAGE IN FRONT (主开发 r1354; test-ci-gate §2o's page factory): the phone (the launch's own tab), then desk and tab (Target.createTarget,
// which Chrome puts in FRONT): the battery's threw-path picture of the phone could be of a page behind them.
// ONE front state; every picture goes through frontShot (its page brought to the front only when it is not there, bounded,
// one retry said by name, the front handed back to the page that had it, so each other leg runs with the page in front it had)
const FS = frontState();
const connectPage = async (wsUrl) => {
  const sock = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => sock.on('open', r));
  let seq = 0; const pend = new Map(); const pageErrors = [];
  sock.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
  });
  const cdp = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq; pend.set(id, (m) => m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result));
    sock.send(JSON.stringify({ id, method, params }));
  });
  /** a command whose ack may never come (the touch emulator holds a pressed mouse's ack) — sent, never awaited */
  const send = (method, params = {}) => { const id = ++seq; sock.send(JSON.stringify({ id, method, params })); };
  const evalJs = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result.value;
  };
  const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await evalJs(expr)) return true; await sleep(150); } return evalJs(expr); };
  const waitApp = () => evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
  /** A DESKTOP OF ITS OWN (主开发 r19121): every page of this suite is another device of the one person, and a window that one of them opens comes to every other that shows the same desktop, in front on a wide one. A page
   *  loads on the first desktop: each goes to its own before it opens anything, and the first one stays empty (a window of a desktop that is not shown would stand in the document all the same) */
  const ownDesk = () => evalJs(`(async () => { const dm = app.desktopManager, id = dm.createDesktop(); await dm.switchTo(id); for (let i = 0; i < 100 && (dm._restoring || dm.activeDesktopId !== id); i++) await new Promise((r) => setTimeout(r, 50)); return dm.activeDesktopId === id && app.wm.windows.size === 0; })()`);
  const bring = () => cdp('Page.bringToFront');
  const front = async () => { await bring(); becameFront(FS, wsUrl, bring); };
  const shot = async (name) => { try { const r = await frontShot(FS, wsUrl, bring, () => cdp('Page.captureScreenshot', { format: 'png' }), { name: `the picture ${name}` }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); } catch {} };
  becameFront(FS, wsUrl, bring);   // connected right after its tab opened: the launch's own tab, or a Target.createTarget tab in front
  return { cdp, send, evalJs, waitFor, waitApp, ownDesk, front, shot, pageErrors };
};
// the page's event log (window CAPTURE — before the door can stop anything) + every menu build, from the first script
const INSTRUMENT = `(() => { window.__log = []; window.__menus = 0;
  const desc = (n) => { const el = n && (n.nodeType === 1 ? n : n.parentElement); return el ? el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\\s+/).join('.') : '') : null; };
  for (const type of ['touchstart', 'touchend', 'contextmenu', 'selectstart']) addEventListener(type, (e) => { const row = { type, trusted: e.isTrusted, ptype: e.pointerType ?? null, target: desc(e.target) }; window.__log.push(row); setTimeout(() => { row.prevented = e.defaultPrevented; }, 0); }, true);
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.classList.contains('context-menu')) window.__menus++; }).observe(document, { childList: true, subtree: true }); // the Document itself: documentElement does not exist yet when this runs
})();`;

const phone = await connectPage(target.webSocketDebuggerUrl);
const { cdp, evalJs, waitFor } = phone;
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Mobile Safari/537.36';
// (a toast too: ⑤'s "Copied…" toast outlived its leg and sat over the bottom row of ⑦'s menu — the tap hit the toast)
const resetLog = () => evalJs(`window.__log = []; window.__menus = 0; getSelection().removeAllRanges(); document.querySelectorAll('.context-menu, .msg-meta-pop, .global-toast').forEach((p) => p.remove()); true`);
/** the point over word `word` of the n-th visible element matching sel (CSS px of the emulated viewport) */
const wordPoint = (sel, word, nth = -1) => evalJs(`(() => { const all = [...document.querySelectorAll(${JSON.stringify(sel)})]; const el = all.at(${nth}); if (!el) return null; el.scrollIntoView({ block: 'center' });
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const i = n.data.indexOf(${JSON.stringify(word)}); if (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + ${word.length}); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; } } return null; })()`);
/** ANDROID-SHAPED long press: Chrome's own touch emulator turns a held mouse into a touch + its gestures */
const androidPress = async (pt, holdMs = 900) => {
  await phone.front();
  await cdp('Emulation.setEmitTouchEventsForMouse', { enabled: true, configuration: 'mobile' });
  phone.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  await sleep(holdMs);
  phone.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
  await sleep(350);
  await cdp('Emulation.setEmitTouchEventsForMouse', { enabled: false });
};
/** iOS-SHAPED long press / a tap: raw touch events (no native gesture in headless — our timer is the only menu). `path`
 *  (⑩'s finger drag): the finger moves through those points (~8 ms apart) and rests 150 ms before it lifts (no fling) — the
 *  suite's ONE touch-press site carries the drag too (test-still-press ⑤ counts sites; a drag presses no target) */
const touchPress = async (pt, holdMs = 700, { path = null, afterMs = 250 } = {}) => {
  await phone.front();
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y }] });
  if (path) {
    for (const q of path) { await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q.x, y: q.y }] }); await sleep(8); }
    await sleep(150); const end = path.at(-1) || pt; await cdp('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: end.x, y: end.y }] }); await sleep(30);
  } else await sleep(holdMs);
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(afterMs);
};
const tapAt = (pt) => touchPress(pt, 60);
const centerOf = (sel, nth = -1) => evalJs(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(sel)})].at(${nth}); if (!el) return null; el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
const menuItems = () => evalJs(`[...document.querySelectorAll('.context-menu.chat-msg-menu .context-menu-item')].map((el) => el.textContent.trim())`);
const escape = async () => { await evalJs(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); true`); await sleep(150); };

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await cdp('Emulation.setUserAgentOverride', { userAgent: ANDROID_UA, platform: 'Linux armv8l' });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await cdp('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], origin: `http://127.0.0.1:${PORT}` });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await phone.waitApp();
  await sleep(1000);
  check('the phone works on a desktop of its own, empty', verdictOf(await phone.ownDesk()));
  const env = await evalJs(`({ mobile: app.isMobile, touch: app.isTouch, iw: innerWidth, dpr: devicePixelRatio })`);
  check(`the phone: app.isMobile + app.isTouch at ${env.iw} px, DPR ${env.dpr}`, gateOf(env.mobile) && gateOf(env.touch) && env.iw === 390 && env.dpr === 3, env);
  await evalJs(`app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'mobile select'); true`);
  check('the view-only fixture chat renders (6 answers + 1 Thinking card)', verdictOf(await waitFor(`document.querySelectorAll('.chat-view .chat-msg-assistant .chat-text p').length >= 6 && !!document.querySelector('.chat-view .chat-thinking summary')`, 20000)));
  await sleep(600);

  // ── ① the … button ──
  console.log('① the … button');
  // THE CENSUS over every text message: the button, glyph hits, the element under its centre, BFC blocks narrowed
  // beside it, the first text line beside (not under) it — run in compact mode (the default) and in bubble mode (①b)
  const CENSUS = `(() => { const msgs = [...document.querySelectorAll('.chat-view .chat-msg')].filter((m) => m.querySelector('.chat-text'));
    const rows = msgs.map((m) => { const b = m.querySelector('.chat-msg-more'); if (!b) return { has: false };
      m.scrollIntoView({ block: 'center' });
      const br = b.getBoundingClientRect(); const hits = []; let firstTop = null;
      const w = document.createTreeWalker(m, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.data.trim() || b.contains(n)) continue; const r = document.createRange(); r.selectNodeContents(n); for (const q of r.getClientRects()) { if (q.right > br.left + 0.5 && q.left < br.right - 0.5 && q.bottom > br.top + 0.5 && q.top < br.bottom - 0.5) hits.push(n.data.slice(0, 20)); if (firstTop == null || q.top < firstTop) firstTop = q.top; } }
      const at = document.elementFromPoint(br.left + br.width / 2, br.top + br.height / 2); const covered = !(at && (at === b || b.contains(at)));
      const text = m.querySelector('.chat-text'); const tw = text ? text.getBoundingClientRect().width : 0;
      const narrowed = [...m.querySelectorAll('.chat-text pre, .chat-code-block, .chat-table-wrap')].filter((x) => tw - x.getBoundingClientRect().width > 2).map((x) => x.className || x.tagName);
      const tb = m.querySelector('.chat-code-toolbar'); const toolbarBelow = tb ? tb.getBoundingClientRect().top >= br.bottom - 1 : null;
      const firstBlock = text && [...text.children].find((c) => c !== b); const clearedFirst = !!firstBlock && firstBlock.matches('.chat-pre-wrap, .chat-table-wrap'); // F1: a code block / table first starts BELOW the button by design (bubble mode hosts the button in .chat-text itself)
      return { has: true, w: Math.round(br.width), h: Math.round(br.height), hits, covered, at: covered && at ? at.tagName.toLowerCase() + '.' + String(at.className).split(' ')[0] : null, narrowed, toolbarBelow, clearedFirst, textBeside: firstTop != null && firstTop < br.bottom - 2, firstKind: (b.parentElement && [...b.parentElement.children].find((c) => c !== b)?.tagName.toLowerCase()) || null, us: getComputedStyle(b).userSelect, label: b.getAttribute('aria-label') }; });
    return { n: msgs.length, compact: !!document.querySelector('.chat-compact'), rows, thinking: !!document.querySelector('.chat-view .chat-msg:has(.chat-thinking) .chat-msg-more') }; })()`;
  const more = await evalJs(CENSUS);
  check(`every user / assistant text message carries a … button (${more.rows.filter((r) => r.has).length}/${more.n}, compact mode)`, gateOf(more.compact) && more.n === 12 && verdictOf(more.rows.every((r) => r.has)), more);
  check(`…≥ 36 px wide, labelled, user-select none (${more.rows[0]?.w}×${more.rows[0]?.h}, "${more.rows[0]?.label}")`, verdictOf(more.rows.every((r) => r.w >= 36 && r.label === 'Message actions' && r.us === 'none')), more.rows[0]);
  check('…and drawn over NONE of its message\'s words (the 21×16 hover buttons overlapped 18 of 18 — design-mobile-gaps)', verdictOf(more.rows.every((r) => r.hits.length === 0)), more.rows.filter((r) => r.hits.length));
  check('…the element under its own centre on every message (verify r1 F1: a code-first message\'s toolbar "Wrap" sat over it)', verdictOf(more.rows.every((r) => !r.covered)), more.rows.filter((r) => r.covered));
  check('…no code block / table narrowed beside it; the code-first message\'s toolbar sits BELOW the button (F1: a BFC beside the float was 38 px narrower to its last line)', gateOf(more.rows.every((r) => r.narrowed.length === 0)) && gateOf(more.rows.some((r) => r.toolbarBelow === true)) && verdictOf(more.rows.every((r) => r.toolbarBelow !== false)), more.rows.filter((r) => r.narrowed.length || r.toolbarBelow === false));
  check('…the first line of every paragraph-first message beside the button, never under it; a code-first / table-first message starts below it (F1, the clear)', gateOf(more.rows.every((r) => (r.clearedFirst ? !r.textBeside : r.textBeside))) && more.rows.filter((r) => r.clearedFirst).length === 2, more.rows.filter((r) => (r.clearedFirst ? r.textBeside : !r.textBeside)));
  check('the Thinking card (no text to copy beyond its toggle) has none — its toggle is the menu press', !more.thinking);
  // ①b BUBBLE MODE (verify r1 F2): the bubble is a shrink-to-fit flex item — with the float in the bubble every short
  // message's words went UNDER the button ("hi" 41 → 68 px wide, +28 px); inside the first paragraph they share the line
  await evalJs(`app.settings.set('chat.compactMode', false); true`); await sleep(600);
  const bub = await evalJs(CENSUS);
  check(`BUBBLE mode: every text message carries the … (${bub.rows.filter((r) => r.has).length}/${bub.n}), over none of its words, the element under its centre`, !bub.compact && bub.n === 12 && verdictOf(bub.rows.every((r) => r.has && r.hits.length === 0 && !r.covered)), bub.rows.filter((r) => !r.has || r.hits.length || r.covered));
  check('BUBBLE mode: the first line of EVERY paragraph-first message beside the button (the short user questions included) — never under it; the two block-first ones below it', gateOf(bub.rows.every((r) => (r.clearedFirst ? !r.textBeside : r.textBeside))) && bub.rows.filter((r) => r.clearedFirst).length === 2, bub.rows.filter((r) => (r.clearedFirst ? r.textBeside : !r.textBeside)));
  check('BUBBLE mode: no code block / table narrowed beside the button', verdictOf(bub.rows.every((r) => r.narrowed.length === 0 && r.toolbarBelow !== false)), bub.rows.filter((r) => r.narrowed.length || r.toolbarBelow === false));
  await phone.shot('01b-bubble.png');
  await evalJs(`app.settings.set('chat.compactMode', true); true`); await sleep(600);
  await phone.shot('01-more-buttons.png');

  // ── ② ANDROID: a long press on the words ──
  console.log('② Android-shaped long press on an assistant paragraph');
  await resetLog();
  const pt = await wordPoint('.chat-view .chat-msg-assistant .chat-text p', 'quick');
  await androidPress(pt);
  const a = await evalJs(`(() => { const s = getSelection(); const r = s.rangeCount ? s.getRangeAt(0).getBoundingClientRect() : null; const at = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
    return { sel: s.toString(), inPara: !!s.anchorNode && !!s.anchorNode.parentElement?.closest('.chat-msg-assistant .chat-text p'), menus: document.querySelectorAll('.context-menu').length, built: window.__menus, log: window.__log, over: at ? (at.closest('.context-menu, [data-popover]') ? 'menu' : at.tagName.toLowerCase()) : null }; })()`);
  const trustedCm = a.log.filter((r) => r.type === 'contextmenu' && r.trusted);
  const synthCm = a.log.filter((r) => r.type === 'contextmenu' && !r.trusted);
  console.log('    measured order: ' + a.log.map((r) => `${r.type}${r.type === 'contextmenu' ? (r.trusted ? '(trusted ' + r.ptype + ')' : '(synthetic)') : ''}${r.prevented ? '[prevented]' : ''}`).join(' → '));
  check(`the platform's selection holds a word of that paragraph ("${a.sel}")`, a.sel.trim().length > 0 && verdictOf(a.inPara), a);
  check('the native long press happened (selectstart, then a TRUSTED touch contextmenu) and the page did NOT cancel it', gateOf(a.log.some((r) => r.type === 'selectstart')) && trustedCm.length === 1 && trustedCm[0].ptype === 'touch' && trustedCm[0].prevented === false, a.log);
  check('no synthetic contextmenu was dispatched (the door never armed its timer on text)', synthCm.length === 0, synthCm);
  check(`NO menu in the DOM, none built (${a.menus} / ${a.built}), nothing drawn over the selected word (${a.over})`, a.menus === 0 && a.built === 0 && a.over !== 'menu', a);
  await phone.shot('02-android-selection.png');

  // ── ③ iOS: our timer is the only menu source ──
  console.log('③ iOS-shaped long press on the words');
  await resetLog();
  await touchPress(await wordPoint('.chat-view .chat-msg-assistant .chat-text p', 'lazy', -2));
  const i3 = await evalJs(`({ cm: window.__log.filter((r) => r.type === 'contextmenu').length, built: window.__menus, end: window.__log.find((r) => r.type === 'touchend') })`);
  check(`no synthetic contextmenu, no menu (${i3.cm} / ${i3.built}), the touchend not cancelled (the platform's selection would stand)`, i3.cm === 0 && i3.built === 0 && gateOf(i3.end) && i3.end.prevented === false, i3);

  // ── ④ the message's chrome keeps the menu ──
  console.log('④ a long press on the message\'s chrome');
  await resetLog();
  const gutter = await evalJs(`(() => { const m = [...document.querySelectorAll('.chat-view .chat-msg-assistant')].filter((x) => x.querySelector('.chat-text p')).at(-1); m.scrollIntoView({ block: 'center' }); const r = m.getBoundingClientRect(); const p = m.querySelector('.chat-text p').getBoundingClientRect(); return { x: r.left + 1.5, y: p.top + 8 }; })()`); // the role strip: the phone's gutter is ~11 px (3 px strip + 8 px padding), its middle is within the text slop
  const gutterIs = await evalJs(`(() => { const el = document.elementFromPoint(${gutter.x}, ${gutter.y}); return el ? el.className : null; })()`);
  await touchPress(gutter);
  let items = await menuItems();
  check(`a long press in the message GUTTER (left of the words, on ${gutterIs}) opens the message menu: ${items.join(' / ')}`, gateOf(items.includes('Copy text')) && gateOf(items.includes('Open in editor')) && verdictOf(items.includes('Message details')), items);
  await escape();
  await resetLog();
  await androidPress(gutter);
  const g2 = await evalJs(`({ built: window.__menus, open: document.querySelectorAll('.context-menu.chat-msg-menu').length, cms: window.__log.filter((r) => r.type === 'contextmenu').map((r) => (r.trusted ? 'trusted' : 'synthetic') + (r.prevented ? '/prevented' : '')), sel: getSelection().toString(), log: window.__log.map((r) => r.type + (r.trusted ? '' : '(synthetic)') + ':' + r.target) })`);
  check(`ANDROID on the strip: our menu at 500 ms, the trusted contextmenu after it swallowed — ONE menu built and still open (${g2.built}; ${g2.cms.join(', ')})`, g2.built === 1 && g2.open === 1 && gateOf(g2.cms.includes('synthetic/prevented')) && verdictOf(g2.cms.includes('trusted/prevented')), g2);
  check(`…and the platform's long press selected nothing under it ("${g2.sel}" — before the hold-off it selected "Answer" and that selection closed the menu)`, g2.sel === '', g2);
  await escape();
  await resetLog();
  await touchPress(await centerOf('.chat-view .chat-thinking > summary'));
  items = await menuItems();
  check(`a long press on the Thinking toggle (a <summary>) opens the menu: ${items.join(' / ')}`, gateOf(items.includes('Copy text')) && verdictOf(items.includes('Message details')), items);
  await escape();
  await evalJs(`document.querySelector('.chat-view').dataset.roleIndicator = 'label'; true`); await sleep(200);
  await resetLog();
  await touchPress(await centerOf('.chat-view .chat-msg-user .chat-role'));
  items = await menuItems();
  const roleUS = await evalJs(`getComputedStyle(document.querySelector('.chat-view .chat-role')).userSelect`);
  check(`label mode: a long press on the role label (the message HEADER, user-select ${roleUS}) opens the menu: ${items.join(' / ')}`, roleUS === 'none' && verdictOf(items.includes('Copy text')), items);
  await escape();
  await evalJs(`document.querySelector('.chat-view').dataset.roleIndicator = 'border'; true`); await sleep(200);

  // ── ⑤ the … tap + Copy text (M3) ──
  console.log('⑤ the … button and Copy text');
  await resetLog();
  await tapAt(await centerOf('.chat-view .chat-msg-assistant .chat-msg-more'));
  items = await menuItems();
  check(`a tap on the … button opens the message menu: ${items.join(' / ')}`, items[0] === 'Copy text' && gateOf(items.includes('Open in editor')) && verdictOf(items.includes('Message details')), items);
  await phone.shot('05-more-menu.png');
  await tapAt(await evalJs(`(() => { const el = [...document.querySelectorAll('.chat-msg-menu .context-menu-item')].find((x) => x.textContent.trim() === 'Copy text'); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`));
  await sleep(300);
  const want = textOf(5); // the last assistant message
  const wantLines = want.split('\n').length;
  const toast = await evalJs(`[...document.querySelectorAll('.global-toast')].map((t) => t.textContent.trim()).join(' | ')`);
  const clip = await evalJs(`navigator.clipboard.readText().catch((e) => 'ERR ' + e.message)`);
  check(`Copy text puts the WHOLE message on the clipboard (${clip.length} chars, the last answer verbatim)`, clip === want, { clip: clip.slice(0, 80), want: want.slice(0, 80) });
  check(`…and the toast names what was copied: "${toast}"`, verdictOf(toast.includes(`Copied the whole message (${wantLines} lines)`)), toast);
  check('…and the menu closed', verdictOf(await evalJs(`!document.querySelector('.chat-msg-menu')`)));

  // ── ⑥ M2: a selection that starts outside the open menu closes it ──
  console.log('⑥ the menu open, a long press on other words');
  await resetLog();
  await tapAt(await centerOf('.chat-view .chat-msg-user .chat-msg-more', -1));
  const open6 = await evalJs(`!!document.querySelector('.chat-msg-menu')`);
  await androidPress(await wordPoint('.chat-view .chat-msg-assistant .chat-text p', 'brown', -1));
  const s6 = await evalJs(`({ open: !!document.querySelector('.chat-msg-menu'), sel: getSelection().toString() })`);
  check(`the menu was open (${open6}); the long press on another message's words selects ("${s6.sel}") AND closes it (a long press is never an outside TAP — the selection closer did)`, gateOf(open6) && !s6.open && s6.sel.trim().length > 0, s6);

  // ── ⑦ the user-select census on live surfaces ──
  console.log('⑦ chrome text is never selectable');
  await resetLog();
  await tapAt(await centerOf('.chat-view .chat-msg-assistant .chat-msg-more'));
  const usOf = (sel) => evalJs(`(() => { const root = document.querySelector(${JSON.stringify(sel)}); if (!root) return null; const els = [root, ...root.querySelectorAll('*')].filter((e) => !e.matches('input, textarea, select, [contenteditable]')); return { n: els.length, bad: els.filter((e) => getComputedStyle(e).userSelect !== 'none').map((e) => e.className || e.tagName) }; })()`);
  const menuUS = await usOf('.context-menu.chat-msg-menu');
  check(`the message menu: every element user-select none (${menuUS?.n} elements)`, gateOf(menuUS) && menuUS.n >= 4 && menuUS.bad.length === 0, menuUS);
  await tapAt(await evalJs(`(() => { const el = [...document.querySelectorAll('.chat-msg-menu .context-menu-item')].find((x) => x.textContent.trim() === 'Message details'); const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`));
  await sleep(250);
  await phone.shot('07-meta.png');
  const metaUS = await usOf('.msg-meta-pop');
  check(`Message details (a popover): every element user-select none (${metaUS?.n} elements)`, gateOf(metaUS) && metaUS.n >= 4 && metaUS.bad.length === 0, metaUS);
  await escape(); await evalJs(`document.querySelectorAll('.msg-meta-pop').forEach((p) => p.remove()); true`);
  const toastUS = await usOf('#global-toasts');
  check(`the toast stack: every element user-select none (${toastUS?.n} elements)`, gateOf(toastUS) && toastUS.n >= 1 && toastUS.bad.length === 0, toastUS);
  const built = await evalJs(`(() => { const list = document.querySelector('.chat-view .chat-message-list');
    const make = (attrs) => { const d = document.createElement('div'); for (const [k, v] of Object.entries(attrs)) d.setAttribute(k, v); const row = document.createElement('div'); row.className = 'context-menu-item'; row.textContent = 'words'; d.appendChild(row); list.appendChild(d); return d; };
    const cases = { '[data-popover]': { 'data-popover': '1' }, '.context-menu': { class: 'context-menu' }, '.global-toast': { class: 'global-toast' }, '.overlap-switcher': { class: 'overlap-switcher' }, '.tab-item': { class: 'tab-item' }, '.chat-msg-more': { class: 'chat-msg-more' }, 'plain div (control)': {} };
    const out = {}; for (const [k, attrs] of Object.entries(cases)) { const d = make(attrs); out[k] = getComputedStyle(d.firstChild).userSelect; d.remove(); } return out; })()`);
  const chromeOk = Object.entries(built).filter(([k]) => !k.startsWith('plain')).every(([, v]) => v === 'none');
  check(`each chrome surface built INSIDE the selectable chat list stays none (${Object.entries(built).map(([k, v]) => k + ':' + v).join(', ')}) — the plain div there is 'text' (the control: the list opts in, the rule is what differs)`, gateOf(chromeOk) && built['plain div (control)'] === 'text', built);

  // ── ⑧ DESKTOP unchanged ──
  console.log('⑧ desktop (mouse) unchanged');
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' });
  let dt = null;
  for (let i = 0; i < 40 && !dt; i++) { dt = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.id === targetId); if (!dt) await sleep(150); }
  const desk = await connectPage(dt.webSocketDebuggerUrl);
  await desk.cdp('Runtime.enable'); await desk.cdp('Page.enable');
  await desk.cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await desk.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await desk.cdp('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  await desk.cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await desk.waitApp(); await sleep(800);
  check('…the desktop page too', verdictOf(await desk.ownDesk()));
  await desk.front();
  const denv = await desk.evalJs(`({ touch: app.isTouch, mobile: app.isMobile })`);
  if (!(await desk.evalJs(`document.querySelectorAll('.chat-view .chat-text p').length >= 4`))) {
    await desk.evalJs(`app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'mobile select'); true`);
  }
  check('the desktop page renders the same chat (not touch, not mobile)', !denv.touch && !denv.mobile && verdictOf(await desk.waitFor(`document.querySelectorAll('.chat-view .chat-text p').length >= 4`, 20000)), denv);
  await sleep(500);
  check('no … buttons on a mouse client (the hover buttons + the strip serve it)', verdictOf(await desk.evalJs(`document.querySelectorAll('.chat-msg-more').length === 0 && document.querySelectorAll('.chat-msg > .chat-open-editor-btn').length > 0`)));
  const rclick = async (p) => { await desk.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y }); await desk.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: p.x, y: p.y, button: 'right', clickCount: 1 }); await desk.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: p.x, y: p.y, button: 'right', clickCount: 1 }); await sleep(300); };
  await desk.evalJs(`window.__log = []; true`);
  const dp = await desk.evalJs(`(() => { const p = [...document.querySelectorAll('.chat-view .chat-msg-assistant .chat-text p')].at(-1); p.scrollIntoView({ block: 'center' }); const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); const n = w.nextNode(); const i = n.data.indexOf('quick'); const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 5); const b = r.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  await rclick(dp);
  const d1 = await desk.evalJs(`({ cm: window.__log.filter((r) => r.type === 'contextmenu'), menu: !!document.querySelector('.chat-msg-menu'), meta: !!document.querySelector('.msg-meta-pop') })`);
  check('a right-click on the words: the browser\'s own menu (the contextmenu NOT cancelled), no app menu, no metadata popup — as before', d1.cm.length === 1 && d1.cm[0].ptype === 'mouse' && d1.cm[0].prevented === false && !d1.menu && !d1.meta, d1);
  const strip = await desk.evalJs(`(() => { const m = [...document.querySelectorAll('.chat-view .chat-msg-assistant')].filter((x) => x.querySelector('.chat-text p')).at(-1); const r = m.getBoundingClientRect(); return { x: r.left + 3, y: r.top + 12 }; })()`);
  await rclick(strip);
  check('a right-click on the message\'s left strip opens Message details — as before', verdictOf(await desk.evalJs(`!!document.querySelector('.msg-meta-pop')`)));
  await desk.front().catch(() => {});

  // ── ⑨ a touch TABLET (verify r1 F3) ──
  console.log('⑨ a touch tablet (1024×768, hover none / coarse — isTouch, not isMobile)');
  const tabT = await cdp('Target.createTarget', { url: 'about:blank' });
  let tt = null;
  for (let i = 0; i < 40 && !tt; i++) { tt = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.id === tabT.targetId); if (!tt) await sleep(150); }
  const tab = await connectPage(tt.webSocketDebuggerUrl);
  await tab.cdp('Runtime.enable'); await tab.cdp('Page.enable');
  await tab.cdp('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 2, mobile: true });
  await tab.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await tab.cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  await tab.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await tab.cdp('Page.addScriptToEvaluateOnNewDocument', { source: INSTRUMENT });
  await tab.cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await tab.waitApp(); await sleep(800);
  check('…and the tablet page', verdictOf(await tab.ownDesk()));
  await tab.front();
  if (!(await tab.evalJs(`document.querySelectorAll('.chat-view .chat-msg-more').length >= 12`))) await tab.evalJs(`app.viewSession(${JSON.stringify(SID)}, ${JSON.stringify(CWD)}, 'mobile select'); true`);
  check('the tablet page: isTouch, not isMobile, the … buttons present', verdictOf(await tab.waitFor(`app.isTouch && !app.isMobile && document.querySelectorAll('.chat-view .chat-msg-more').length >= 12`, 20000)));
  await sleep(400);
  const tp = await tab.evalJs(`(() => { const b = [...document.querySelectorAll('.chat-view .chat-msg-assistant .chat-msg-more')].at(-1); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const c = { x: r.left + r.width / 2, y: r.top + r.height / 2 }; const at = document.elementFromPoint(c.x, c.y); const hov = [...document.querySelectorAll('.chat-msg > .chat-open-editor-btn')]; return { c, atIsBtn: !!at && (at === b || b.contains(at)), at: at ? at.tagName.toLowerCase() + '.' + String(at.className).split(' ')[0] : null, hover: { n: hov.length, shown: hov.filter((h) => getComputedStyle(h).display !== 'none').length }, windows: document.querySelectorAll('.window').length }; })()`);
  check(`the hover buttons are hidden on the tablet (${tp.hover.n} buttons, ${tp.hover.shown} shown) and the … is the element under its own centre (${tp.at})`, tp.hover.n > 0 && tp.hover.shown === 0 && verdictOf(tp.atIsBtn), tp);
  await tab.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tp.c.x, y: tp.c.y }] }); await sleep(60);
  await tab.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(300);
  const t9 = await tab.evalJs(`({ items: [...document.querySelectorAll('.context-menu.chat-msg-menu .context-menu-item')].map((el) => el.textContent.trim()), windows: document.querySelectorAll('.window').length })`);
  check(`a tap on the … opens the message menu on the tablet (${t9.items.join(' / ')}) and opens no editor window (before the fix: an invisible "Open in editor" took the tap)`, gateOf(t9.items.includes('Copy text')) && t9.windows === tp.windows, t9);
  await tab.shot('09-tablet.png');
  // ── ⑩ lane think-tools-phone: a control never covers the words it serves ──
  console.log('⑩ the code toolbar and the Thinking door never cover the words (360 px touch, then a desktop hover)');
  const TT10 = `window.__tt10 = (() => {
    const blocks = () => [...document.querySelectorAll('.chat-view .chat-thinking pre, .chat-view .chat-text pre')].filter((b) => b.getClientRects().length);
    const opacityOf = (x) => { let op = 1; for (let e = x; e && e !== document.body; e = e.parentElement) op *= Number(getComputedStyle(e).opacity); return op; };
    const toolsOf = (b) => { const wrap = b.parentElement.classList.contains('chat-pre-wrap') ? b.parentElement : null; return [...(wrap ? wrap.querySelectorAll(':scope > .chat-code-toolbar button') : []), ...(b.closest('.chat-thinking')?.querySelectorAll(':scope > summary button') || [])]; };
    const measure = (i) => { const b = blocks()[i]; const br = b.getBoundingClientRect();
      const tools = toolsOf(b).map((x) => { const r = x.getBoundingClientRect(); const cs = getComputedStyle(x); return { label: x.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), font: parseFloat(cs.fontSize), shown: opacityOf(x) > 0.05 && cs.visibility !== 'hidden' && r.width > 0, inSummary: !!x.closest('summary'), r: [r.left, r.top, r.right, r.bottom] }; });
      const words = []; const tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())) for (const m of n.data.matchAll(/\\S+/g)) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        for (const q of rg.getClientRects()) { const L = Math.max(q.left, br.left), R = Math.min(q.right, br.right), T = Math.max(q.top, br.top), B = Math.min(q.bottom, br.bottom); if (R - L > 0.5 && B - T > 0.5) words.push([m[0].slice(0, 20), L, T, R, B]); } }
      const hits = []; for (const t of tools) if (t.shown) for (const w of words) if (w[3] > t.r[0] + 0.5 && w[1] < t.r[2] - 0.5 && w[4] > t.r[1] + 0.5 && w[2] < t.r[3] - 0.5) hits.push(t.label + ' over ' + w[0]);
      return { kind: b.closest('.chat-thinking') ? 'thinking' : 'code', tools: tools.map(({ r, ...t }) => t), hits, words: words.length };
    };
    return { n: () => blocks().length, measure,
      at: (i) => { const b = blocks()[i]; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { x: r.left + Math.min(40, r.width / 2), y: r.top + Math.min(10, r.height / 2) }; },
      side: (i, end) => { const b = blocks()[i]; b.scrollLeft = end ? b.scrollWidth : 0; return b.scrollLeft; } };
  })(); true`;
  /** every block: its tools + the words a shown tool covers, at rest and scrolled sideways to its end (`hover` moves the mouse there first) */
  const census10 = async (pg, hover) => {
    await pg.evalJs(`document.querySelectorAll('.chat-view .chat-thinking').forEach((d) => { d.open = true; }); ${TT10}`); await sleep(300);
    const n = await pg.evalJs('__tt10.n()'); const rows = [];
    for (let i = 0; i < n; i++) {
      const at = await pg.evalJs(`__tt10.at(${i})`); await sleep(150);
      if (hover) { await pg.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: at.x, y: at.y }); await sleep(300); }
      const rest = await pg.evalJs(`__tt10.measure(${i})`);
      const moved = await pg.evalJs(`__tt10.side(${i}, true)`); await sleep(120);
      const side = await pg.evalJs(`__tt10.measure(${i})`); await pg.evalJs(`__tt10.side(${i}, false)`);
      rows.push({ ...rest, moved, sideHits: side.hits });
    }
    return rows;
  };
  await phone.front();
  await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 3, mobile: true });
  await sleep(600);
  const p10 = await census10(phone, false);
  const th10 = p10.filter((r) => r.kind === 'thinking'), code10 = p10.filter((r) => r.kind === 'code');
  check(`360 px: the Thinking block and ${code10.length} code fences drawn (${await evalJs('innerWidth')} px), each with its tools shown`, th10.length === 1 && code10.length >= 5 && verdictOf(p10.every((r) => r.tools.some((t) => t.shown))), p10.map((r) => ({ kind: r.kind, tools: r.tools.map((t) => t.label + (t.shown ? '' : '(hidden)')) })));
  check('…no shown tool covers a word of its block — at rest (the owner\'s shot: «复制» / «换行» over «spawn 队列卡…»)', verdictOf(p10.every((r) => r.hits.length === 0)), p10.filter((r) => r.hits.length).map((r) => ({ kind: r.kind, hits: r.hits.slice(0, 6) })));
  check(`…nor scrolled sideways to its end (${code10.filter((r) => r.moved > 0).length} fences scroll; an overlay would cover whatever slid under it)`, gateOf(code10.some((r) => r.moved > 0)) && verdictOf(p10.every((r) => r.sideHits.length === 0)), p10.filter((r) => r.sideHits.length).map((r) => ({ kind: r.kind, hits: r.sideHits.slice(0, 6) })));
  check(`the Thinking block carries ONE door — Copy, in its summary — and no Wrap (it is prose, already wrapped): ${th10[0] ? th10[0].tools.map((t) => t.label + (t.inSummary ? ' (summary)' : ' (row)')).join(', ') : 'none'}`, th10.length === 1 && th10[0].tools.length === 1 && th10[0].tools[0].label === 'Copy' && verdictOf(th10[0].tools[0].inSummary), th10[0]);
  const small10 = p10.flatMap((r) => r.tools.filter((t) => t.shown && (t.w < 44 || t.h < 44 || t.font < 12)).map((t) => `${r.kind} ${t.label} ${t.w}×${t.h} ${t.font}px`));
  check(`every shown tool is a finger's target — ≥ 44×44 px, words ≥ 12 px (${p10.flatMap((r) => r.tools).slice(0, 2).map((t) => `${t.label} ${t.w}×${t.h} ${t.font}px`).join(', ')})`, small10.length === 0, small10.slice(0, 6));
  // THE TAP (round 2 — the acceptance found this leg red 7 of 8 there; measured, r2 probe): the suite's own ⑧ desktop and
  // ⑨ tablet pages opened this session on this page's desktop then (each has its own since r19121; a person's two devices do not), and the hub's window sync reached THIS page during ⑩ —
  // _createRemoteWindow focuses the remote window, then ours: on the narrow layout a 4-ms hide/show of this chat
  // (setHidden 'mobile' on → off), which arms the view's RESUME (re-tail rungs at 1.24 / 2 s; for 2.8 s an INPUT-LESS
  // scroll away from the tail is displacement — unpinSkipResume — and goes back to the tail). r1's scrollIntoView is
  // input-less and landed ~2 s into it: the list returned to its tail within a frame (the door 267 → −300 px) under the
  // synthetic tap, whose click hit the pre. A finger is never moved: touchmove is positioning, the view drops its re-tail.
  // (a) scroll, then WAIT FOR THE DOOR TO SETTLE (its rect equal over 2 frames and 300 ms without a scroll; scrolled again
  //     if a re-tail took it off screen) and the door's rect must not move between the touchstart and the click;
  // (b) a PERSON inside an armed resume — the view's own hider door flipped as the sync flips it; the control: an
  //     input-less scroll there IS re-tailed (r1's miss, on purpose) — a finger drag, then a tap as soon as the list
  //     stops ⇒ copied, the door unmoved from the touchstart to the click and past both rungs.
  const DOOR10 = `[...document.querySelectorAll('.chat-view .chat-thinking-copy')].find((x) => x.getClientRects().length)`;
  const settle10 = () => evalJs(`new Promise((res) => { const door = ${DOOR10}; if (!door) return res(null); const list = door.closest('.chat-message-list');
    let lastScroll = performance.now(); const onS = () => { lastScroll = performance.now(); }; list.addEventListener('scroll', onS, { passive: true });
    const t0 = performance.now(); let tries = 1, lastTry = t0, last = null, same = 0; door.scrollIntoView({ block: 'center' });
    (function f() { const r = door.getBoundingClientRect(); const k = Math.round(r.left) + ',' + Math.round(r.top); const now = performance.now();
      if (r.bottom < 0 || r.top > innerHeight) { if (now - lastTry >= 250) { tries++; lastTry = now; door.scrollIntoView({ block: 'center' }); } last = null; same = 0; }
      else { same = k === last ? same + 1 : 0; last = k; }
      const ok = same >= 2 && now - lastScroll >= 300;
      if (ok || now - t0 > 6000) { list.removeEventListener('scroll', onS); res({ settled: ok, ms: Math.round(now - t0), tries, x: r.left + r.width / 2, y: r.top + r.height / 2, top: Math.round(r.top) }); }
      else requestAnimationFrame(f); })(); })`);
  /** the door's rect at the touchstart and at the click (window capture, once each) */
  const armTap10 = () => evalJs(`(() => { const door = ${DOOR10}; window.__tap10 = []; const gen = window.__tapGen = (window.__tapGen || 0) + 1; for (const ty of ['touchstart', 'click']) addEventListener(ty, (e) => { if (window.__tapGen !== gen) return; const r = door.getBoundingClientRect(); window.__tap10.push({ ty, onDoor: e.target === door || door.contains(e.target), at: Math.round(r.left) + ',' + Math.round(r.top) }); }, { capture: true, once: true }); return 1; })()`); // a generation: a listener left by a tap that never clicked records nothing later
  const tapped10 = () => evalJs(`(async () => ({ clip: await navigator.clipboard.readText().catch((e) => 'ERR ' + e.message), open: !!(${DOOR10})?.closest('details')?.open, tap: window.__tap10, log: window.__log.map((r) => r.type + ':' + r.target) }))()`);
  const unmoved10 = (c) => c.tap.length === 2 && c.tap.every((x) => x.onDoor) && c.tap[0].at === c.tap[1].at;
  const frames10 = (ms) => evalJs(`new Promise((res) => { const door = ${DOOR10}; const t0 = performance.now(); const seen = []; (function f() { const top = Math.round(door.getBoundingClientRect().top); if (seen.at(-1) !== top) seen.push(top); if (performance.now() - t0 < ${ms}) requestAnimationFrame(f); else res(seen); })(); })`);
  /** a FINGER: touchStart, touchMove in 45-px steps every ~8 ms, held still 150 ms (no fling), touchEnd — the compositor
   *  scrolls the list under it */
  const fingerDrag = (dy) => { const x = 180, y0 = 300, n = Math.max(6, Math.ceil(dy / 45));
    return touchPress({ x, y: y0 }, 0, { path: Array.from({ length: n }, (_, k) => ({ x, y: y0 + (dy * (k + 1)) / n })), afterMs: 0 }); };
  /** the door once the list stopped under the lifted finger (its rect equal over 3 frames) — where a person's eye finds it */
  const stillDoor = () => evalJs(`new Promise((res) => { const door = ${DOOR10}; let last = null, same = 0; const t0 = performance.now(); (function f() { const r = door.getBoundingClientRect(); const k = Math.round(r.top); same = k === last ? same + 1 : 0; last = k; if (same >= 3 || performance.now() - t0 > 2000) res({ x: r.left + r.width / 2, y: r.top + r.height / 2, top: k }); else requestAnimationFrame(f); })(); })`);
  await evalJs(`navigator.clipboard.writeText('').catch(() => {}); true`);
  const s10 = await settle10();
  await resetLog(); await armTap10();
  if (s10) await tapAt(s10);
  await sleep(300);
  const c10 = await tapped10();
  check(`a tap on the Thinking's Copy — once the view settled (${s10 && s10.ms} ms, ${s10 && s10.tries} scroll(s)) — puts the whole thinking on the clipboard (${c10.clip.length} chars), the block stays open, and the door never moved under the finger (${(c10.tap || []).map((x) => x.ty + ' ' + x.at).join(' / ')})`,
    !!s10 && gateOf(s10.settled) && c10.clip === THINK && gateOf(c10.open) && verdictOf(unmoved10(c10)), { s10, ...c10, clip: c10.clip.slice(0, 40) });
  // (b) THE PERSON inside an armed resume
  await evalJs(`navigator.clipboard.writeText('').catch(() => {}); (() => { const l = (${DOOR10}).closest('.chat-message-list'); l.scrollTop = l.scrollHeight; return 1; })()`); await sleep(700);
  const arm10 = await evalJs(`(() => { const door = ${DOOR10}; const v = [...app.sessions.values()].find((x) => typeof x.setHidden === 'function' && x._container && x._container.contains(door)); if (!v) return null; v.setHidden('mobile', true); v.setHidden('mobile', false); return { pinned: v._pinned, at: Date.now() }; })()`);
  const t10 = Date.now();
  const ctl10 = await evalJs(`(() => { (${DOOR10}).scrollIntoView({ block: 'center' }); return 1; })()`) && await frames10(250);
  const atTail10 = await evalJs(`Math.round((${DOOR10}).getBoundingClientRect().top)`);
  await fingerDrag(Math.min(420, Math.max(0, 390 - atTail10))); if ((await evalJs(`(${DOOR10}).getBoundingClientRect().top`)) < 60) await fingerDrag(300);
  const f10 = await stillDoor();
  const tapAfter10 = Date.now() - t10;
  await resetLog(); await armTap10(); await tapAt(f10); await sleep(200);
  const p10c = await tapped10();
  const rest10 = await frames10(Math.max(0, 2400 - (Date.now() - t10)));
  check(`a PERSON inside an armed resume (the sync's own hide/show; an input-less scroll there is re-tailed: the door ${ctl10 ? ctl10.join(' → ') : '?'}) — a finger drag brings the door to ${f10.top} px, a tap as the list stops (+${tapAfter10} ms) copies the whole thinking (${p10c.clip.length} chars), the door unmoved from the touchstart to the click and past both re-tail rungs (${rest10.join(' → ')})`,
    !!arm10 && gateOf(arm10.pinned) && !!ctl10 && ctl10.at(-1) < 0 && f10.top > 0 && p10c.clip === THINK && gateOf(p10c.open) && gateOf(unmoved10(p10c)) && rest10.length === 1 && rest10[0] === f10.top, { arm10, ctl10, f10, tapAfter10, ...p10c, clip: p10c.clip.slice(0, 40), rest10 });
  // THE SUMMARY: the door sits INSIDE <summary> — a tap on the summary's LABEL folds the block (the toggle is live), a tap on the
  // door never does (its press is preventDefault + stopPropagation — test-chat-pre-tools ③ pins the handler; Chrome's own
  // activation target is the button, measured: a door without them stays open here too, so this pins the behaviour)
  const lab10 = await evalJs(`(() => { const d = (${DOOR10}).closest('details'); const r = d.querySelector('summary .chat-thinking-label').getBoundingClientRect(); return { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2 }; })()`);
  await tapAt(lab10); await sleep(250);
  const folded10 = await evalJs(`!([...document.querySelectorAll('.chat-view .chat-thinking')].find((d) => d.getClientRects().length)?.open)`);
  await evalJs(`[...document.querySelectorAll('.chat-view .chat-thinking')].forEach((d) => { d.open = true; }); true`); await sleep(200);
  check(`the door sits inside the Thinking's <summary>: a tap on the label folds the block (${folded10 ? 'folded' : 'still open'}), the taps on the door above left it open`, gateOf(folded10) && gateOf(c10.open) && gateOf(p10c.open) && verdictOf(await evalJs(`!!(${DOOR10}).closest('summary')`)));
  await evalJs(`__tt10.at(0)`); await sleep(200);
  await phone.shot('10-phone-thinking.png');
  await evalJs(`(() => { const b = [...document.querySelectorAll('.chat-view .chat-text .chat-pre-wrap')][0]; b.scrollIntoView({ block: 'center' }); return 1; })()`); await sleep(200);
  await phone.shot('10-phone-code.png');
  await desk.front();
  const d10 = await census10(desk, true);
  check(`desktop, the mouse over each block (${d10.length}): no shown tool covers a word — at rest or scrolled sideways`, d10.length >= 6 && gateOf(d10.every((r) => r.hits.length === 0 && r.sideHits.length === 0)) && verdictOf(d10.every((r) => r.tools.some((t) => t.shown))), d10.filter((r) => r.hits.length || r.sideHits.length || !r.tools.some((t) => t.shown)).map((r) => ({ kind: r.kind, hits: r.hits.slice(0, 4), side: r.sideHits.slice(0, 4), tools: r.tools.map((t) => t.label + (t.shown ? '' : '(hidden)')) })));
  const dth = d10.find((r) => r.kind === 'thinking');
  check(`desktop: the Thinking block's one door (Copy, in its summary), every tool still a 24 px mouse target (${d10.flatMap((r) => r.tools).slice(0, 2).map((t) => `${t.w}×${t.h}`).join(', ')})`, !!dth && dth.tools.length === 1 && dth.tools[0].label === 'Copy' && gateOf(dth.tools[0].inSummary) && verdictOf(d10.every((r) => r.tools.every((t) => t.w >= 24 && t.h >= 24))), { dth, small: d10.flatMap((r) => r.tools.filter((t) => t.w < 24 || t.h < 24)) });
  await desk.shot('10-desk-hover.png');
  // T2 (round 2): a MOUSE click on a code block's Copy focuses the button — the row FADES once the mouse leaves (the base's
  // hover fade; r1's :focus-within kept it shown); a keyboard Tab inside the row (:focus-visible) shows it with the mouse away
  // HEADLESS reports (hover: none) on this mouse page (measured; Emulation.setEmulatedMedia does not lift it), so chat.css's
  // touch block shows every row at rest — the leg turns THAT block off for its clicks (a mouse desktop's sheet) and back
  const hov10 = await desk.evalJs(`(() => { window.__hoverNone = []; if (!matchMedia('(hover: none)').matches) return 0;
    for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) if (r instanceof CSSMediaRule && r.media.mediaText === '(hover: none)' && /chat-code-toolbar/.test(r.cssText)) { r.media.mediaText = 'not all'; window.__hoverNone.push(r); } }
    return window.__hoverNone.length; })()`);
  const kb = await desk.evalJs(`(() => { const w = [...document.querySelectorAll('.chat-view .chat-text .chat-pre-wrap')].find((x) => x.getClientRects().length); w.scrollIntoView({ block: 'center' }); const b = [...w.querySelectorAll(':scope > .chat-code-toolbar button')][0]; window.__kbBtn = b; window.__kbRow = w.querySelector(':scope > .chat-code-toolbar'); return { label: b.textContent.trim() }; })()`);
  await sleep(150);
  kb.pressed = await stillPresser({ evalJs: desk.evalJs, cdp: desk.cdp })('JS:window.__kbBtn'); // a mouse click, through THE still door (test-still-press ⑤)
  await desk.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 }); await sleep(450);
  const k1 = await desk.evalJs(`({ focused: !!__kbRow.contains(document.activeElement), op: getComputedStyle(__kbRow).opacity, fv: !!document.activeElement?.matches(':focus-visible') })`);
  await desk.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await desk.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 }); await sleep(450);
  const k2 = await desk.evalJs(`({ focused: !!__kbRow.contains(document.activeElement), op: getComputedStyle(__kbRow).opacity, fv: !!document.activeElement?.matches(':focus-visible'), on: document.activeElement?.textContent?.trim() })`);
  check(`desktop: a mouse click on «${kb.label}» focuses it, and its row FADES once the mouse leaves (opacity ${k1.op}); a keyboard Tab inside the row shows it (${k2.on}: opacity ${k2.op}, :focus-visible)`,
    gateOf(kb.pressed) && gateOf(k1.focused) && !k1.fv && Number(k1.op) === 0 && gateOf(k2.focused) && gateOf(k2.fv) && Number(k2.op) === 1, { hoverNoneBlocksOff: hov10, pressed: kb.pressed, k1, k2 });
  await desk.evalJs(`document.activeElement?.blur(); for (const r of window.__hoverNone || []) r.media.mediaText = '(hover: none)'; true`);
  check('no page errors on any page', phone.pageErrors.length === 0 && desk.pageErrors.length === 0 && tab.pageErrors.length === 0, [...phone.pageErrors, ...desk.pageErrors, ...tab.pageErrors].slice(0, 3));
} catch (e) {
  failed++;
  console.error('  ✗ the battery threw: ' + (e?.stack || e));
  await phone.shot('zz-threw.png');
}

{ // B-1279 / B-442c (主开发 r12761): what the hub started, ended by identity while the hub lives, judged
  const first = endsOf([ROOT]), again = endsOf([ROOT]);
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(srv.pid) && again.length === 0);
}
if (failed) console.error(`\n${failed} FAILED (${passed} passed) — screenshots in ${SHOTS}`);
else console.log(`\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
