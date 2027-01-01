#!/usr/bin/env node
// A WHOLE TAB GROUP CLOSES ONLY AFTER A QUESTION — in chrome, with a real mouse (B-a67c, 2026-10-02; the owner:
// "当窗口是tabbed或者side by side的时候，注意点击整体的关闭要有个警告提示确认要关闭x个标签页吗，避免想关闭tab但点错").
// Heavy: headless chrome on a scratch copy of this tree (src, public, server.js, data/bin — no git worktree), three
// File Explorer windows in one tab group, CDP mouse + keys:
//   (a) TABS — a real click on the frame's ✕ opens the house dialog "Close 3 tabs?" naming the three tabs exactly as
//       the strip shows them, "Close 3 tabs" / Cancel; every tab still open under it; Esc keeps every tab; the Cancel
//       button keeps every tab; Enter closes all three.
//   (b) a TAB's own ✕ closes that tab with no dialog; the other two stay grouped.
//   (c) SIDE BY SIDE — the same frame ✕: "Close 3 tabs?" naming the left half then the right, Cancel keeps the split,
//       a pane tab's own ✕ closes one with no dialog, Enter on the frame ✕ closes the rest.
//   (d) the taskbar GROUP button's right-click "Close group" and the frame's own title-bar menu "Close group" ask the
//       same question (Esc keeps all; Enter closes all).
//   (e) a lone window's ✕ closes at once, no dialog; a programmatic close of every member (layout sync's shape) never
//       asks.
//   (f)–(h) r13284, A TAB's TITLE CAN BE READ (the owner's report of 2026-12-17: five tabs each «Al…», «Multi-row tabs» ON, one row):
//       five long titles sharing their first nine letters in a strip of about 660 px —
//       (f) ON: more than one row, every label at least 9em or its whole title, the title bar taller than one row, a real press on a
//           last-row tab shows it — RED CONTROL: the scratch stylesheet without the wrap's floor ⇒ one row;
//       (g) OFF: one row as before; the hover text at each label is its window's WHOLE title, and the new one after a rename — RED
//           CONTROL: the hover text cut to nine letters in a rebuilt scratch bundle;
//       (h) a split: the left half wraps by itself, the right half's one tab stays one row; a shown pane's hover text keeps its note
//           under its whole title. A real phone is NOT MEASURED (the phone strip's own rules are untouched: the new rules sit in the
//           complement of the phone class's media list).
//   (i)–(k) r13377, the follow of record 4320 (conversation windows: the harness's mark, a billing chip, a For-you badge):
//       (i) ON, a window at its 320-px floor: no tab wider than its row; the split badge and each window button answer at their
//           centres; (j) ON, side by side — the divider at its left stop, and a right half narrower than one tab's floor: no tab passes
//           its half, the badge and the buttons answer; (k) OFF, a strip crowded until a conversation tab is 20 px: the hover text at
//           its ICON has the window's whole title first; (l) r13387, the PHONE page with the setting ON and more tabs than one row:
//           every tab can be reached by the strip's own scroll (a real phone is NOT MEASURED). Each prints its figures in its name;
//           a scene that does not form is NOT FORMED.
//   (m)–(o) r13404 / r13413: the kind mark, the billing chip and the For-you badge each at its centre; a real shell titling itself in
//       a tab not shown while the tab keeps the session's name (r13453; its RED control the (e) form); a tab drag in a wrapped strip of more than three rows reaching a row out of view by the wheel.
//   (p)–(t) r13466 / r13472: rows out of view marked by a thin shade; a hand's scroll kept across a redraw; the narrow half's ✕; the
//       wheel on a one-row strip (and (l′) the phone's); the narrow mark settling across its bound twice — each read again at RECORD
//       4337's form by RED CONTROL (4337); (q′) a wheel over a wrapped strip still moves it up and down.
//   (u)–(x) r13487: a window added to a group keeps its row in view (M1); two redraws in one task keep a hand's scroll (M2) — both
//       read red at 081a65f3b's form by RED CONTROL (081a65f3b); (w) no wrapped strip or half has sideways overflow; (x) in a row of
//       ordinary width a tab's extras are not shrunk.
//   CONTROL: the scratch bundle rebuilt with the pre-fix frame ✕ (requestClose) ⇒ (a) red — no dialog, and the click
//   ends only the host (tabs[0]) while the tab on show stays: the bug the owner's request presumed fixed.
// Run: node scripts/test-tab-close-confirm-ui.mjs   (after `npm run build`; SKIPs without chrome)
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-tab-close-confirm-ui'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop names for the server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
if (!fs.existsSync(path.join(repo, 'public/bundle.js'))) { console.error('  ✗ public/bundle.js missing — run `npm run build` first'); process.exit(1); }

const [PORT, CDP_PORT] = await freePorts(2);
const ROOT = scratch('tcc');
const wt = path.join(ROOT, 'tree'), PROFILE = path.join(ROOT, 'chrome'), HOME = path.join(ROOT, 'home');
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// the scratch tree: a copy of what the server serves (no git — nothing registers anywhere)
fs.mkdirSync(wt, { recursive: true });
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(HOME, d), { recursive: true });
for (const f of ['src', 'public', 'server.js', 'package.json']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.cpSync(path.join(repo, 'data/bin'), path.join(wt, 'data/bin'), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));

let srv = null, chrome = null;
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const boot = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, HOME, PORT: String(PORT), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' }, stdio: 'ignore' }); };
boot();
const REAL_MOUSE = '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4';
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,800', REAL_MOUSE,
  '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv.kill('SIGKILL'); } catch {}
  try { endRootedProcesses(ROOT); } catch {} // §57b: the server's setsid daemon (and anything else rooted here) dies with the suite
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });
const waitServer = async () => { for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
check('the scratch server answers', verdictOf(await waitServer()));

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250 }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const until = async (expr, { timeout = 2500, step = 25 } = {}) => { const t0 = Date.now(); for (;;) { const v = await evalJs(expr); if (v) return v; if (Date.now() - t0 > timeout) return v; await sleep(step); } };
const URL = `http://127.0.0.1:${PORT}/`;
const POLL_APP = 'new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })';
const mouse = (type, x, y, extra = {}) => cdp('Input.dispatchMouseEvent', { type, x, y, ...extra });
const VK = { Enter: 13, Escape: 27 };
const backTab = async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, modifiers: 8 }); await new Promise((r) => setTimeout(r, 60)); };   // (Shift+Tab: from the button of the act back to «Cancel», to what the dialog holds, to «✕»)
const key = async (k) => { await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: VK[k], ...(k === 'Enter' ? { text: '\r' } : {}) }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: VK[k] }); await sleep(150); };
// a rect, read until it holds still (the chrome bar folds on a frame after a resize — a captured rect can move)
const stableRect = async (expr) => {
  let last = null, same = 0;
  for (let i = 0; i < 60; i++) {
    const r = await evalJs(`(() => { const el = ${expr}; if (!el) return null; const r = el.getBoundingClientRect(); return r.width && r.height ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null; })()`);
    if (r && last && r.x === last.x && r.y === last.y) { if (++same >= 2) return r; } else same = 0;
    last = r; await sleep(40);
  }
  return last;
};
// THE suite's ONE press by coordinates (its still-press ledger row, test-still-press ⑤): a click, or the start of a tab DRAG — the
// still door presses and releases at one point and has no drag, so leg (o)'s drag starts here and releases where it ends
const pressAt = async (pt, { button = 'left' } = {}) => {
  await mouse('mouseMoved', pt.x, pt.y); await sleep(80);
  await mouse('mousePressed', pt.x, pt.y, { button, buttons: button === 'left' ? 1 : 2, clickCount: 1 });
};
const click = async (pt, { button = 'left' } = {}) => {
  await pressAt(pt, { button });
  await mouse('mouseReleased', pt.x, pt.y, { button, buttons: 0, clickCount: 1 });
  await sleep(150);
};
const W = (id) => `app.wm.windows.get(${JSON.stringify(id)})`;
const FRAME_X = (host) => `${W(host)}?.titleBar.querySelector('.window-controls .win-close')`;
const TAB_X = (host, id) => `${W(host)}?.titleBar.querySelector('.tab-item[data-win-id="${id}"] .tab-close')`;
// what is on screen: the dialog (title, the listed names, the buttons), the windows still open, the strip's own labels
const STATE = `(() => {
  const ids = window.__ids || {};
  const ov = [...document.querySelectorAll('.dialog-overlay')].pop() || null;
  const dlg = ov && ov.querySelector('.dialog');
  const open = Object.entries(ids).filter(([, id]) => app.wm.windows.has(id)).map(([k]) => k).join('');
  const host = Object.values(ids).map((id) => app.wm.windows.get(id)).find((w) => w && w._tabChain && w._tabChain.tabs[0] === w.id);
  const strip = host ? [...host.titleBar.querySelectorAll('.tab-item .tab-label')].map((el) => el.textContent) : [];
  return {
    dialog: dlg ? { title: dlg.querySelector('.dialog-header h3')?.textContent, list: [...dlg.querySelectorAll('.dialog-list li')].map((li) => li.textContent), ok: dlg.querySelector('.btn-create')?.textContent, cancel: dlg.querySelector('.btn-cancel')?.textContent, okFocused: document.activeElement === dlg.querySelector('.btn-create'), danger: !!dlg.querySelector('.btn-create.danger') } : null,
    overlays: document.querySelectorAll('.dialog-overlay').length,
    open, strip, chainSize: host ? host._tabChain.tabs.length : 0, layout: host ? host._tabChain.layout || 'tabs' : null,
    shown: host ? (Object.entries(ids).find(([, id]) => id === host._tabChain.tabs[host._tabChain.active]) || [null])[0] : null,
  };
})()`;
const state = () => evalJs(STATE);
// three File Explorer windows A B C in ONE group (C on show), or `split` = A | B side by side with C on A's side
const SETUP = (mode) => `(async () => {
  document.querySelectorAll('[data-popover], .dialog-overlay').forEach((p) => p.remove());
  for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id);
  const a = app.openFileExplorer('/tmp'), b = app.openFileExplorer('/usr'), c = app.openFileExplorer('/etc');
  window.__ids = { A: a.id, B: b.id, C: c.id };
  ${mode === 'lone' ? '' : `app.wm.createTabChain(a, b); app.wm.addToTabChain(a._tabChain, c);`}
  ${mode === 'split' ? `app.wm.bindSplit(a, b, { side: 'right' });` : ''}
  { const box = app.wm._workspaceBox(); if (box && a._tabChain) app.wm._placeWindow(app.wm.windows.get(a._tabChain.tabs[0]), { left: 60, top: 40, width: 1000, height: 520 }); }
  await new Promise((r) => setTimeout(r, 500));
  app.updateTaskbar();
  // the three explorer titles differ by folder; wait until each tab's label is its real name (the strip draws win.title)
  return window.__ids;
})()`;
let ids = null;
const settle = async () => { await sleep(300); };

async function legA(tag = '(a)') {
  const out = {};
  const host = ids.A;
  out.before = await state();
  await click(await stableRect(FRAME_X(host)));
  out.ask = await until(`(${STATE}).dialog`, { timeout: 1500 }) ? await state() : await state();
  return out;
}

try {
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: URL });
  await sleep(1500);
  await evalJs(POLL_APP);
  await sleep(800);

  // ══ (a) TABS ══
  console.log('(a) a tab group: the frame\'s ✕ asks; Esc and Cancel keep every tab; Enter closes all');
  ids = await evalJs(SETUP('tabs')); await settle();
  const a0 = await legA();
  const s0 = a0.before, s1 = a0.ask;
  check(`the group is up: 3 tabs, the strip reads ${JSON.stringify(s0.strip)}, tab ${s0.shown} on show, no dialog`, s0.chainSize === 3 && s0.strip.length === 3 && !s0.dialog && s0.open === 'ABC' && s0.shown === 'C', s0);
  check(`a real click on the frame's ✕ opens the house dialog "${s1.dialog && s1.dialog.title}" with "${s1.dialog && s1.dialog.ok}" / "${s1.dialog && s1.dialog.cancel}"`, !!s1.dialog && s1.dialog.title === 'Close 3 tabs?' && s1.dialog.ok === 'Close 3 tabs' && s1.dialog.cancel === 'Cancel' && verdictOf(s1.dialog.danger), s1.dialog);
  check(`…naming every tab exactly as the strip shows them (${JSON.stringify(s1.dialog && s1.dialog.list)})`, !!s1.dialog && JSON.stringify(s1.dialog.list) === JSON.stringify(s0.strip), { list: s1.dialog && s1.dialog.list, strip: s0.strip });
  check('…every tab still open under the question, the confirm button holding the keyboard (Enter)', s1.open === 'ABC' && s1.chainSize === 3 && gateOf(s1.dialog) && verdictOf(s1.dialog.okFocused), s1);
  await key('Escape');
  const s2 = await state();
  check('Esc = Cancel: the dialog goes, all three tabs stay in their group', !s2.dialog && s2.overlays === 0 && s2.open === 'ABC' && s2.chainSize === 3, s2);
  await click(await stableRect(FRAME_X(ids.A)));
  await until(`(${STATE}).dialog`, { timeout: 1500 });
  await click(await stableRect(`[...document.querySelectorAll('.dialog-overlay')].pop()?.querySelector('.btn-cancel')`));
  const s3 = await state();
  check('the Cancel button (a real click) keeps every tab', !s3.dialog && s3.open === 'ABC' && s3.chainSize === 3, s3);
  // …and so does Enter on it: the keys walk back to «Cancel» and to «✕», and press (主开发 r20099: the whole dialog's Enter was its yes)
  for (const sel of ['.btn-cancel', '.dialog-close']) {
    await click(await stableRect(FRAME_X(ids.A))); await until(`(${STATE}).dialog`, { timeout: 1500 });
    const on = `(() => { const d = [...document.querySelectorAll('.dialog-overlay')].pop(), a = document.activeElement; return !!d && !!a && a === d.querySelector('${sel}'); })()`; let steps = 0; for (; steps < 6 && !(await evalJs(on)); steps++) await backTab();
    const there = await evalJs(on); await key('Enter'); const s = await state(); check(`Enter on ${sel === '.btn-cancel' ? '«Cancel»' : '«✕»'}, walked to by Tab, keeps every tab`, there && !s.dialog && s.overlays === 0 && s.open === 'ABC' && s.chainSize === 3, { steps, there, s });
  }
  await click(await stableRect(FRAME_X(ids.A)));
  await until(`(${STATE}).dialog`, { timeout: 1500 });
  await key('Enter');
  await until(`!(${STATE}).open`, { timeout: 2000 });
  const s4 = await state();
  check(`Enter = "Close 3 tabs": every tab of the group closes (open: "${s4.open}"), the dialog is gone`, s4.open === '' && !s4.dialog && s4.overlays === 0, s4);

  // ══ (b) a TAB's own ✕ ══
  console.log('(b) a tab\'s own ✕ closes that tab, no question');
  ids = await evalJs(SETUP('tabs')); await settle();
  await click(await stableRect(TAB_X(ids.A, ids.B)));
  await sleep(500);
  const b1 = await state();
  check(`a real click on tab B's own ✕ closes B with NO dialog (open "${b1.open}", overlays ${b1.overlays}); A and C stay grouped`, !b1.dialog && b1.overlays === 0 && b1.open === 'AC' && b1.chainSize === 2, b1);

  // ══ (c) SIDE BY SIDE ══
  console.log('(c) side by side: the same question, the halves in order; a pane tab\'s own ✕ never asks');
  ids = await evalJs(SETUP('split')); await settle();
  const c0 = await state();
  check(`the split is up (layout ${c0.layout}, strip ${JSON.stringify(c0.strip)})`, c0.layout === 'split' && c0.chainSize === 3, c0);
  await click(await stableRect(FRAME_X(ids.A)));
  await until(`(${STATE}).dialog`, { timeout: 1500 });
  const c1 = await state();
  check(`side by side the frame's ✕ asks "${c1.dialog && c1.dialog.title}", naming the left half then the right as the strip draws them (${JSON.stringify(c1.dialog && c1.dialog.list)})`, !!c1.dialog && c1.dialog.title === 'Close 3 tabs?' && JSON.stringify(c1.dialog.list) === JSON.stringify(c0.strip), { dialog: c1.dialog, strip: c0.strip });
  await key('Escape');
  const c2 = await state();
  check('Esc keeps the split whole (3 tabs, still side by side)', !c2.dialog && c2.open === 'ABC' && c2.chainSize === 3 && c2.layout === 'split', c2);
  await click(await stableRect(TAB_X(ids.A, ids.C)));
  await sleep(500);
  const c3 = await state();
  check(`a pane tab's own ✕ (C) closes C alone with no dialog (open "${c3.open}", ${c3.chainSize} tabs, ${c3.layout})`, !c3.dialog && c3.overlays === 0 && c3.open === 'AB' && c3.chainSize === 2, c3);
  await click(await stableRect(FRAME_X(ids.A)));
  await until(`(${STATE}).dialog`, { timeout: 1500 });
  const c4 = await state();
  check(`…the frame's ✕ on the two left asks "${c4.dialog && c4.dialog.title}"`, !!c4.dialog && c4.dialog.title === 'Close 2 tabs?' && c4.dialog.ok === 'Close 2 tabs' && c4.dialog.list.length === 2, c4.dialog);
  await key('Enter');
  await until(`!(${STATE}).open`, { timeout: 2000 });
  const c5 = await state();
  check(`Enter closes both panes (open "${c5.open}")`, c5.open === '' && !c5.dialog, c5);

  // ══ (d) the menus ══
  console.log('(d) the taskbar group\'s "Close group" and the frame\'s own menu ask the same question');
  const menuRow = (re) => `[...document.querySelectorAll('.taskbar-context-menu *')].filter((el) => ${re}.test(el.textContent || '') && ![...el.children].some((k) => ${re}.test(k.textContent || ''))).pop()`;
  ids = await evalJs(SETUP('tabs')); await settle();
  await click(await stableRect(`document.querySelector('.taskbar-group[data-win-id="${ids.A}"]') || document.querySelector('.taskbar-group')`), { button: 'right' });
  await until(`!!(${menuRow('/Close group/')})`, { timeout: 1500 });
  await click(await stableRect(menuRow('/Close group/')));
  await until(`(${STATE}).dialog`, { timeout: 1500 });
  const d1 = await state();
  check(`the taskbar group button's right-click "Close group" asks "${d1.dialog && d1.dialog.title}" (all 3 still open)`, !!d1.dialog && d1.dialog.title === 'Close 3 tabs?' && d1.open === 'ABC', d1);
  await key('Escape');
  const d2 = await state();
  check('…Esc keeps every tab', !d2.dialog && d2.open === 'ABC' && d2.chainSize === 3, d2);
  // the frame's own menu: a right-click on the title bar beside the strip (not on a tab)
  const barPt = await evalJs(`(() => { const w = ${W(ids.A)}; const tb = w.titleBar.getBoundingClientRect(); const strip = w.titleBar.querySelector('.tab-bar-tabs'); const tabs = [...w.titleBar.querySelectorAll('.tab-item')].map((t) => t.getBoundingClientRect()); const ctl = w.titleBar.querySelector('.window-controls').getBoundingClientRect(); const right = Math.max(...tabs.map((r) => r.right)); return { x: Math.round((right + ctl.left) / 2), y: Math.round(tb.top + tb.height / 2), gap: Math.round(ctl.left - right), strip: !!strip }; })()`);
  check(`the frame's title bar has room beside its tabs for a right-click (${barPt.gap} px)`, barPt.gap > 20, barPt);
  await click(barPt, { button: 'right' });
  await until(`!!(${menuRow('/Close group/')})`, { timeout: 1500 });
  const hasGroupRow = await evalJs(`!!(${menuRow('/Close group/')})`);
  check('the frame\'s own title-bar menu says "Close group"', verdictOf(hasGroupRow));
  if (hasGroupRow) {
    await click(await stableRect(menuRow('/Close group/')));
    await until(`(${STATE}).dialog`, { timeout: 1500 });
    const d3 = await state();
    check(`…and asks "${d3.dialog && d3.dialog.title}"`, !!d3.dialog && d3.dialog.title === 'Close 3 tabs?' && d3.open === 'ABC', d3);
    await key('Enter');
    await until(`!(${STATE}).open`, { timeout: 2000 });
    const d4 = await state();
    check(`…Enter closes every tab (open "${d4.open}")`, d4.open === '' && !d4.dialog, d4);
  }
  // a tab's own menu keeps the plain Close (one window)
  ids = await evalJs(SETUP('tabs')); await settle();
  await click(await stableRect(`${W(ids.A)}?.titleBar.querySelector('.tab-item[data-win-id="${ids.B}"] .tab-label')`), { button: 'right' });
  await until(`!!(${menuRow('/Close/')})`, { timeout: 1500 });
  const tabMenu = await evalJs(`({ group: !!(${menuRow('/Close group/')}), close: !!(${menuRow('/^\\s*✕ Close\\s*$/')}) })`);
  check(`a TAB's own right-click menu offers the plain "✕ Close" (one window), never "Close group" (${JSON.stringify(tabMenu)})`, gateOf(tabMenu.close) && !tabMenu.group, tabMenu);
  if (tabMenu.close) {
    await click(await stableRect(menuRow('/^\\s*✕ Close\\s*$/')));
    await sleep(500);
    const d5 = await state();
    check(`…which closes B alone, no dialog (open "${d5.open}")`, !d5.dialog && d5.overlays === 0 && d5.open === 'AC', d5);
  }

  // ══ (e) never asks ══
  console.log('(e) a lone window and a programmatic close never ask');
  ids = await evalJs(SETUP('lone')); await settle();
  await click(await stableRect(FRAME_X(ids.A)));
  await sleep(500);
  const e1 = await state();
  check(`a lone window's ✕ closes it at once, no dialog (open "${e1.open}")`, !e1.dialog && e1.overlays === 0 && e1.open === 'BC', e1);
  ids = await evalJs(SETUP('tabs')); await settle();
  await evalJs(`(() => { const ch = ${W(ids.A)}._tabChain; for (const id of [...ch.tabs]) app.wm.closeWindow(id); return true; })()`);
  await sleep(500);
  const e2 = await state();
  check(`a programmatic close of every member (the layout replay's closeWindow) asks nothing and ends the group (open "${e2.open}")`, !e2.dialog && e2.overlays === 0 && e2.open === '', e2);

  // ══ (f)–(h) r13284: A TAB's TITLE CAN BE READ, AND «MULTI-ROW TABS» WRAPS ══
  // The owner's report (2026-12-17): five tabs of one split half each read «Al…» with «Multi-row tabs» ON, one row. Five File
  // Explorer windows whose titles share their first nine letters, grouped in ONE window whose strip is about 660 px wide; `wrap` = the
  // setting «Multi-row tabs»; `split` = the five on the left and a sixth alone on the right. The titles are set (a named set-up) once
  // each explorer has loaded its folder (an explorer names itself by its path when its listing lands).
  const J = JSON.stringify;
  const LONG = ['Alpha-run one: the deploy notes of the first window', 'Alpha-run two: the staging review of the second', 'Alpha-run three: the hotfix list of the third window', 'Alpha-run four: the customer report of the fourth', 'Alpha-run five: the release checklist of the fifth'];
  const LONE = 'Bravo: the lone window on the right';
  const SETUP_TITLES = (wrap, split) => `(async () => {
    document.querySelectorAll('[data-popover], .dialog-overlay').forEach((p) => p.remove());
    for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id);
    app.settings.set('window.tabWrap', ${!!wrap});
    const dirs = ['/tmp', '/usr', '/etc', '/var', '/opt'${split ? ", '/srv'" : ''}];
    const ws = dirs.map((d) => app.openFileExplorer(d));
    for (let i = 0; i < 100 && !ws.every((w, k) => String(w.title || '').includes(dirs[k].slice(1))); i++) await new Promise((r) => setTimeout(r, 50));
    const names = ${J(LONG)}.concat(${split ? J([LONE]) : '[]'});
    ws.forEach((w, i) => app.wm.setTitle(w.id, names[i]));
    app.wm.createTabChain(ws[0], ws[1]);
    for (const w of ws.slice(2)) app.wm.addToTabChain(ws[0]._tabChain, w);
    ${split ? "app.wm.bindSplit(ws[0], ws[5], { side: 'right' });" : ''}
    app.wm._placeWindow(app.wm.windows.get(ws[0]._tabChain.tabs[0]), { left: 60, top: 40, width: ${split ? 1100 : 760}, height: 420 });
    await new Promise((r) => setTimeout(r, 500));
    window.__tids = ws.map((w) => w.id);
    return window.__tids;
  })()`;
  // the strip as drawn: each tab's row (its top), its label's width against the floor (9em of its own font, or its whole text where
  // shorter), the title bar's height against one row, the halves of a split, every label's text
  const STRIP = `(() => {
    const host = app.wm.windows.get(window.__tids[0]); const host0 = host && host._tabChain ? app.wm.windows.get(host._tabChain.tabs[0]) : host;
    const tb = host0.titleBar, strip = tb.querySelector('.tab-bar-tabs');
    const one = (el) => { const r = el.getBoundingClientRect(), lab = el.querySelector(':scope > .tab-label'), lr = lab.getBoundingClientRect(); const fs = parseFloat(getComputedStyle(lab).fontSize); const need = Math.min(9 * fs, lab.scrollWidth); return { id: el.dataset.winId, top: Math.round(r.top), l: Math.round(r.left), w: Math.round(r.width), lw: Math.round(lr.width), need: Math.round(need), text: lab.textContent, ok: lr.width >= need - 1 }; };
    const rows = (els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size;
    const tabs = [...tb.querySelectorAll('.tab-item')];
    const left = [...tb.querySelectorAll('.tab-strip-half[data-side="left"] .tab-item')], right = [...tb.querySelectorAll('.tab-strip-half[data-side="right"] .tab-item')];
    return { wrap: !!(strip && strip.classList.contains('tab-wrap')), stripW: strip ? Math.round(strip.getBoundingClientRect().width) : 0, rows: rows(tabs), tbH: Math.round(tb.getBoundingClientRect().height), rowH: parseFloat(getComputedStyle(host0.element).getPropertyValue('--title-height')) || 0, tabs: tabs.map(one), leftRows: rows(left), rightRows: rows(right), left: left.length, right: right.length, active: host0._tabChain ? host0._tabChain.tabs[host0._tabChain.active] : null };
  })()`;
  // the hover text at a point: the browser shows the title of the nearest element under the pointer that has one
  const hoverAt = (pt) => evalJs(`(() => { const e = document.elementFromPoint(${pt.x}, ${pt.y}); const h = e && e.closest('[title]'); return h ? h.getAttribute('title') : null; })()`);
  const labelPt = (id) => stableRect(`[...document.querySelectorAll('.tab-item[data-win-id="${id}"] .tab-label')][0]`);

  console.log('(f) «Multi-row tabs» ON: five long titles that share their first nine letters wrap to more rows, each label readable');
  await evalJs(SETUP_TITLES(true, false)); await settle();
  const f1 = await evalJs(STRIP);
  check(`ON, a strip of ${f1.stripW} px: the five tabs stand in MORE THAN ONE ROW (${f1.rows} rows)`, f1.wrap === true && f1.tabs.length === 5 && f1.rows > 1, f1);
  check(`…every label keeps at least 9em of its own font or its whole title (${f1.tabs.map((x) => `${x.lw}/${x.need}`).join(', ')} px)`, verdictOf(f1.tabs.every((x) => x.ok)), f1.tabs);
  check(`…the title bar grows by rows: ${f1.tbH} px for ${f1.rows} rows, taller than one row (${f1.rowH} px)`, f1.rowH > 0 && f1.tbH > f1.rowH, { tbH: f1.tbH, rowH: f1.rowH });
  check(`…each label is its window's whole title as text (${J(f1.tabs.map((x) => x.text.slice(0, 12)))})`, JSON.stringify(f1.tabs.map((x) => x.text).sort()) === JSON.stringify([...LONG].sort()), f1.tabs.map((x) => x.text));
  { const lastTop = Math.max(...f1.tabs.map((x) => x.top)); const target = f1.tabs.find((x) => x.top === lastTop && x.id !== f1.active);
    const at = target ? await labelPt(target.id) : null;
    if (target) await click(at);
    const f2 = await evalJs(STRIP);
    check(`…a real press on a tab of the ${lastTop > Math.min(...f1.tabs.map((x) => x.top)) ? 'second' : 'only'} row SHOWS it (${target && target.text.slice(0, 16)}…)`, gateOf(target) && f2.active === target.id, { target, active: f2.active });
    // r13377 A, a reading: does the press re-wrap the rows under the pointer (the active tab carries the door and a bolder label), and
    // how far; and which tab stands under the press point after it
    if (target && at) { const moved = f1.tabs.map((a) => { const b = f2.tabs.find((y) => y.id === a.id); return b ? { dx: b.l - a.l, dy: b.top - a.top, dw: b.w - a.w } : null; }).filter((d) => d && (d.dx || d.dy || d.dw));
      const under = await evalJs(`(() => { const e = document.elementFromPoint(${at.x}, ${at.y}); const t = e && e.closest('.tab-item'); return t ? t.dataset.winId : null; })()`);
      console.log(`    reading (r13377): the press moved ${moved.length} of ${f1.tabs.length} tabs (rows ${f1.rows} → ${f2.rows}; the largest move ${moved.length ? Math.max(...moved.map((d) => Math.abs(d.dx) + Math.abs(d.dy))) : 0} px, the largest width change ${moved.length ? Math.max(...moved.map((d) => Math.abs(d.dw))) : 0} px); under the press point after it: ${under === target.id ? 'the pressed tab' : under ? 'ANOTHER tab' : 'no tab'}`); } }

  console.log('(g) «Multi-row tabs» OFF: the same strip stays one row; every tab\'s hover text is its whole title, and after a rename');
  await evalJs(SETUP_TITLES(false, false)); await settle();
  const g1 = await evalJs(STRIP);
  check(`OFF: one row as before (${g1.rows} row, the strip ${g1.stripW} px, tabs ${g1.tabs.map((x) => x.w).join('/')} px)`, g1.wrap === false && g1.rows === 1 && g1.tabs.length === 5, g1);
  const hovers = [];
  for (const x of g1.tabs) hovers.push({ text: x.text, hover: await hoverAt(await labelPt(x.id)) });
  check('…resting the pointer on each tab\'s label, the hover text is its WHOLE title', verdictOf(hovers.every((h) => h.hover === h.text)), hovers);
  { const id = g1.tabs[1].id, renamed = 'Alpha-run renamed: the second window under a new and longer title';
    await evalJs(`(app.wm.setTitle(${J(id)}, ${J(renamed)}), 1)`); await sleep(200);
    const h2 = await hoverAt(await labelPt(id));
    check(`…after a rename the hover text is the NEW whole title («${h2}»)`, h2 === renamed, { h2, renamed }); }

  console.log('(h) a split: the left half wraps by itself while the right half\'s one tab stays one row');
  await evalJs(SETUP_TITLES(true, true)); await settle();
  const h1 = await evalJs(STRIP);
  check(`ON, side by side: the left half's five tabs stand in ${h1.leftRows} rows, the right half's one tab in ${h1.rightRows}`, h1.left === 5 && h1.right === 1 && h1.leftRows > 1 && h1.rightRows === 1, h1);
  check('…every label of the split keeps its readable floor', verdictOf(h1.tabs.every((x) => x.ok)), h1.tabs);
  { const pane = h1.tabs.find((x) => x.text === LONE); const hp = pane ? await hoverAt(await labelPt(pane.id)) : null;
    check(`…a pane shown side by side keeps its own note under its whole title in its hover text («${String(hp).replace(/\n/g, ' ⏎ ')}»)`, gateOf(pane) && typeof hp === 'string' && hp.startsWith(LONE + '\n'), { hp }); }
  await evalJs(`(app.settings.set('window.tabWrap', false), 1)`);

  // ══ (i)–(k) r13377, THE FOLLOW OF RECORD 4320: a tab never wider than its row, nothing of a tab over the strip's tail, the
  // split badge or the window's buttons; the hover text at a conversation tab's ICON is the whole title. Conversation windows
  // (type chat, the harness's mark from setTitleMeta, the billing chip from setAuthBadge, the For-you badge from setInboxBadge)
  // grouped in ONE frame. Each leg prints its figures in its own name; a scene that does not form is NOT FORMED by name. ══
  const POOLF = { source: 'pooled', name: 'All', poolTarget: 'Team Max' };
  const chatNames = (n) => Array.from({ length: n }, (_, k) => `Alpha-run chat ${k + 1}: the deploy notes of conversation number ${k + 1}`);
  // r13404 (f): the For-you badge is PINNED on the first conversation — the panel's recount (user-todos-panel syncBadges, at every
  // window change) takes a badge with no For-you row away, and a conversation window with no session has none; the pin hands the
  // panel's own call the badge for that one window (every other window keeps the panel's word)
  const SETUP_CHATS = ({ wrap, n = 3, split = false, width, ratio = null, chip = true, badge = true, kind = null }) => `(async () => {
    document.querySelectorAll('[data-popover], .dialog-overlay').forEach((p) => p.remove());
    if (!app.wm.__pinWrapped) { const own = app.wm.setInboxBadge; app.wm.setInboxBadge = function (id, b) { const p = window.__pinBadge; return own.call(this, id, p && p.id === id ? p.b : b); }; app.wm.__pinWrapped = true; }
    window.__pinBadge = null;
    for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id);
    app.settings.set('window.tabWrap', ${!!wrap});
    const ws = ${J(chatNames(n))}.map((nm) => app.wm.createWindow({ title: nm, type: 'chat' }));
    ws.forEach((w, i) => app.wm.setTitleMeta(w.id, i === 1 && ${J(kind)} ? { backend: 'claude', agentKind: ${J(kind)} } : { backend: 'claude' }));
    app.wm.createTabChain(ws[0], ws[1]);
    for (const w of ws.slice(2)) app.wm.addToTabChain(ws[0]._tabChain, w);
    ${split ? "app.wm.bindSplit(ws[0], ws[ws.length - 1], { side: 'right' });" : ''}
    app.wm._placeWindow(app.wm.windows.get(ws[0]._tabChain.tabs[0]), { left: 60, top: 40, width: ${Number(width)}, height: 360 });
    ${ratio != null ? `app.wm.setSplitRatio(ws[0]._tabChain, ${Number(ratio)});` : ''}
    ${chip ? `for (const w of ws) app.wm.setAuthBadge(w.id, ${J(POOLF)});` : ''}
    ${badge ? "window.__pinBadge = { id: ws[0].id, b: { count: 2, urgency: 'normal' } }; app.wm.setInboxBadge(ws[0].id, window.__pinBadge.b);" : ''}
    await new Promise((r) => setTimeout(r, 700));
    window.__cids = ws.map((w) => w.id);
    return window.__cids;
  })()`;
  // the frame as drawn: each tab against the row it stands in (the strip, or its half), its NEED by record 4320's floor (the label's
  // 9em or whole title, plus every other child at its own width, the gaps and the padding), and what answers at the centre of the
  // split badge and of each window button
  const GEOM = `(() => {
    const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const tb = host.titleBar;
    const shown = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
    const nameOf = (e) => { if (!e) return null; const tab = e.closest('.tab-item'); const cls = typeof e.className === 'string' ? e.className : e.tagName; return tab ? 'tab #' + window.__cids.indexOf(tab.dataset.winId) + ' (' + (cls || e.tagName) + ')' : (cls || e.tagName); };
    const tabs = [...tb.querySelectorAll('.tab-item[data-win-id]')].map((t) => {
      const row = t.closest('.tab-strip-half') || t.closest('.tab-bar-tabs'); const r = t.getBoundingClientRect(), rr = row.getBoundingClientRect();
      const cs = getComputedStyle(t), gap = parseFloat(cs.columnGap) || 0, kids = [...t.children].filter((k) => getComputedStyle(k).position !== 'absolute' && shown(k));
      const lab = t.querySelector(':scope > .tab-label'); const fs = lab ? parseFloat(getComputedStyle(lab).fontSize) : 0;
      const need = kids.reduce((s, k) => s + (k === lab ? Math.min(9 * fs, lab.scrollWidth) : k.getBoundingClientRect().width), 0) + gap * Math.max(0, kids.length - 1) + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
      return { k: window.__cids.indexOf(t.dataset.winId), side: t.closest('.tab-strip-half')?.dataset.side || 'strip', l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), rowL: Math.round(rr.left), rowR: Math.round(rr.right), rowW: Math.round(rr.width), over: Math.round(Math.max(0, r.right - rr.right, rr.left - r.left) * 10) / 10, need: Math.round(need), chip: !!t.querySelector(':scope > .win-auth-badge'), inbox: !!t.querySelector(':scope > .win-inbox-badge') };
    });
    const btns = [...tb.querySelectorAll(':scope > .tab-split-btn'), ...tb.querySelectorAll('.window-controls .win-btn')].filter(shown).map((b) => {
      const r = b.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const e = document.elementFromPoint(x, y);
      return { btn: [...b.classList].filter((c) => c === 'tab-split-btn' || /^win-(?!btn$)/.test(c))[0] || b.className, x: Math.round(x), y: Math.round(y), own: !!e && b.contains(e), got: nameOf(e) };
    });
    const sb = tb.querySelector('.tab-bar-tabs'); const sideways = sb ? Math.max(0, ...[sb, ...sb.querySelectorAll(':scope > .tab-strip-half')].map((b) => b.scrollWidth - b.clientWidth)) : 0;
    return { sideways, hostW: Math.round(host.element.getBoundingClientRect().width), wrap: !!tb.querySelector('.tab-bar-tabs.tab-wrap'), split: host._tabChain.layout === 'split', ratio: host._tabChain.split ? host._tabChain.split.ratio : null, badgeHidden: tb.classList.contains('split-btn-hidden'), tabs, btns };
  })()`;
  const overOf = (g) => Math.max(0, ...g.tabs.map((x) => x.over));
  const lawHolds = (g) => g.tabs.length > 0 && g.tabs.every((x) => x.over <= 0.5) && ['win-minimize', 'win-maximize', 'win-close'].every((c) => g.btns.some((b) => b.btn === c)) && g.btns.every((b) => b.own);
  const answers = (g) => g.btns.map((b) => `${b.btn}→${b.own ? 'itself' : b.got}`).join(', ');
  const READS = {};   // r13487: the (i), (j1), (j2) readings, for (w)
  const leg = async (name, fn) => { try { await fn(); } catch (e) { check(`${name}: the leg ran to its end`, false, String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); } };

  console.log('(i) r13377 leg 1: «Multi-row tabs» ON in a window at its floor width; a conversation tab with a billing chip and a For-you badge');
  await leg('(i)', async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 3, width: 320 })); await settle();
    const g = READS.i = await evalJs(GEOM);
    const formed = g.hostW <= 330 && g.wrap && g.tabs.some((x) => x.chip && x.inbox);
    if (!formed) { check(`(i) NOT FORMED: a window at its floor (${g.hostW} px), ON (${g.wrap}), a tab with a billing chip and a For-you badge (${g.tabs.some((x) => x.chip && x.inbox)})`, false, g); return; }
    check(`(i) ON, a ${g.hostW}-px window: no tab is wider than its row (the most over: ${overOf(g)} px; each tab w/need/row ${g.tabs.map((x) => `${x.w}/${x.need}/${x.rowW}`).join(', ')}), and each button answers at its centre (${answers(g)})`, lawHolds(g), g);
  });

  console.log('(j) r13377 leg 2: side by side, ON — the divider at its left stop; a right half narrower than one tab\'s floor');
  await leg('(j)', async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, split: true, width: 1000, ratio: 0.15 })); await settle();
    const g1 = READS.j1 = await evalJs(GEOM);
    const f1 = g1.split && g1.wrap && Math.abs((g1.ratio || 0) - 0.15) < 0.005;
    if (!f1) check(`(j1) NOT FORMED: a split (${g1.split}), ON (${g1.wrap}), the divider at its left stop (ratio ${g1.ratio})`, false, g1);
    else check(`(j1) ON, the divider at its left stop (ratio ${g1.ratio}, a ${g1.hostW}-px frame): no tab passes its half (the most over: ${overOf(g1)} px; each tab side/w/need/half ${g1.tabs.map((x) => `${x.side[0]}/${x.w}/${x.need}/${x.rowW}`).join(', ')}), the badge and the window's buttons answer at their centres (${answers(g1)}${g1.badgeHidden ? '; the badge stepped aside' : ''})`, lawHolds(g1), g1);
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, split: true, width: 520 })); await settle();
    const g2 = READS.j2 = await evalJs(GEOM);
    const right = g2.tabs.filter((x) => x.side === 'right');
    const f2 = g2.split && g2.wrap && right.length > 0 && right.some((x) => x.rowW < x.need);
    if (!f2) check(`(j2) NOT FORMED: a split in a ${g2.hostW}-px frame whose right half is narrower than one tab's floor (right half/need ${right.map((x) => `${x.rowW}/${x.need}`).join(', ')})`, false, g2);
    else check(`(j2) ON, a ${g2.hostW}-px frame whose right half (${right.map((x) => x.rowW).join('/')} px) is narrower than its tab's floor (${right.map((x) => x.need).join('/')} px): no tab passes its half (the most over: ${overOf(g2)} px; each tab side/w/need/half ${g2.tabs.map((x) => `${x.side[0]}/${x.w}/${x.need}/${x.rowW}`).join(', ')}), the badge and the window's buttons answer at their centres (${answers(g2)}${g2.badgeHidden ? '; the badge stepped aside' : ''})`, lawHolds(g2), g2);
  });

  console.log('(k) r13377 leg 3: «Multi-row tabs» OFF, a strip crowded until a conversation tab is 20 px — the hover text at its ICON');
  await leg('(k)', async () => {
    await evalJs(SETUP_CHATS({ wrap: false, n: 16, width: 420, chip: false, badge: false })); await settle();
    const r = await evalJs(`(() => {
      const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const strip = host.titleBar.querySelector('.tab-bar-tabs').getBoundingClientRect();
      const t = [...host.titleBar.querySelectorAll('.tab-item[data-win-id]')].find((x) => !x.classList.contains('active') && x.getBoundingClientRect().right <= strip.right && x.getBoundingClientRect().width <= 24);
      if (!t) return { formed: false, widths: [...host.titleBar.querySelectorAll('.tab-item[data-win-id]')].map((x) => Math.round(x.getBoundingClientRect().width)) };
      const icon = t.querySelector(':scope > .tab-icon-wrap > *'); const ir = icon ? icon.getBoundingClientRect() : null;
      const x = ir ? ir.left + ir.width / 2 : 0, y = ir ? ir.top + ir.height / 2 : 0; const e = ir ? document.elementFromPoint(x, y) : null; const h = e && e.closest('[title]');
      return { formed: !!icon && !!e && t.contains(e), k: window.__cids.indexOf(t.dataset.winId), w: Math.round(t.getBoundingClientRect().width), name: app.wm.windows.get(t.dataset.winId).title, iconTitle: icon ? icon.getAttribute('title') : null, marks: t.getAttribute('data-mark-words'), x: Math.round(x), y: Math.round(y), hover: h ? h.getAttribute('title') : null };
    })()`);
    if (!r.formed) { check(`(k) NOT FORMED: no conversation tab of 24 px or less with its icon under the point (${J(r.widths || r)})`, false, r); return; }
    check(`(k) OFF, tab #${r.k} at ${r.w} px: the hover text at its ICON's centre has the window's whole title as its first line and the icon's words («${r.marks}») on the next (it reads «${String(r.hover).replace(/\n/g, ' ⏎ ')}»; the icon's own title «${r.iconTitle}»)`, typeof r.hover === 'string' && r.hover.split('\n')[0] === r.name && r.iconTitle === null && !!r.marks && r.hover.split('\n')[1] === r.marks, r);
  });

  // r13404 (b) THE ROWS HAVE A BOUND (r13387's reading made a leg): ON, twelve tabs in a 320-px window — the strip shows at most THREE
  // rows, every tab is reached by the strip's OWN scroll (brought within its range, as a wheel moves it, answering at the centre of its
  // visible part), and the window's content keeps its height: at most two rows more than the same window with the setting OFF
  const REACH = (boxExpr) => `(async () => {
    const box = ${boxExpr}; if (!box) return null;
    const tabs = [...box.querySelectorAll('.tab-item[data-win-id]')]; const b0 = box.getBoundingClientRect();
    const tops0 = tabs.map((t) => Math.round(t.getBoundingClientRect().top - b0.top));
    const visRows = new Set(tabs.filter((t) => { const r = t.getBoundingClientRect(); return Math.min(r.bottom, b0.bottom) - Math.max(r.top, b0.top) >= 8; }).map((t) => Math.round(t.getBoundingClientRect().top))).size;
    const out = [];
    for (const t of tabs) {
      const a = t.getBoundingClientRect(), s0 = box.getBoundingClientRect();
      box.scrollLeft = Math.max(0, Math.min(box.scrollLeft + (a.left - s0.left), box.scrollWidth - box.clientWidth));
      box.scrollTop = Math.max(0, Math.min(box.scrollTop + (a.top - s0.top), box.scrollHeight - box.clientHeight));
      await new Promise((res) => requestAnimationFrame(() => res()));
      const r = t.getBoundingClientRect(), s = box.getBoundingClientRect();
      const x0 = Math.max(r.left, s.left, 0), x1 = Math.min(r.right, s.right, innerWidth), y0 = Math.max(r.top, s.top, 0), y1 = Math.min(r.bottom, s.bottom, innerHeight);
      const e = x1 - x0 >= 8 && y1 - y0 >= 8 ? document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2) : null;
      out.push({ k: window.__cids.indexOf(t.dataset.winId), reach: !!e && t.contains(e), seen: Math.round(Math.max(0, x1 - x0)) + 'x' + Math.round(Math.max(0, y1 - y0)) });
    }
    box.scrollLeft = 0; box.scrollTop = 0;
    return { boxW: Math.round(b0.width), boxH: Math.round(b0.height), rows: new Set(tops0).size, above: tops0.filter((v) => v < -1).length, visRows, tabs: out };
  })()`;
  // the room the title bar leaves the window (its bottom to the window's bottom): a conversation window with no session draws no
  // content box of its own (its content reads 0 px with the setting OFF too), so the room is the measure, never the box
  const HOSTBOX = `(() => { const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const e = host.element.getBoundingClientRect(), b = host.titleBar.getBoundingClientRect(); return { hostW: Math.round(e.width), hostH: Math.round(e.height), tbH: Math.round(b.height), room: Math.round(e.bottom - b.bottom), contentH: Math.round(host.content.getBoundingClientRect().height) }; })()`;
  await leg('(i′)', async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 320, chip: false, badge: false })); await settle();
    const m = await evalJs(HOSTBOX);
    const r = await evalJs(REACH(`app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]).titleBar.querySelector('.tab-bar-tabs')`));
    await evalJs(`(app.settings.set('window.tabWrap', false), 1)`); await settle();
    const off = await evalJs(HOSTBOX);
    const formed = !!r && r.tabs.length === 12 && r.rows > 3;
    if (!formed) { check(`(i′) NOT FORMED: ON, twelve tabs in a ${m.hostW}-px window needing more than three rows (${r && r.rows} rows)`, false, { m, r }); return; }
    const lost = r.tabs.filter((x) => !x.reach);
    check(`(i′) ON, 12 tabs in a ${m.hostW}×${m.hostH} window (${r.rows} rows of tabs): the strip shows ${r.visRows} rows (at most three) in ${r.boxH} px, the title bar is ${m.tbH} px and leaves the window ${m.room} px below it (OFF: ${off.room} px), and every tab is reached by the strip's own scroll (${lost.length ? 'OUT OF REACH: ' + lost.map((x) => '#' + x.k + ' ' + x.seen).join(', ') : 'all twelve'})`,
      r.visRows <= 3 && r.boxH <= 3 * 26 + 2 && m.room > 0 && m.room >= off.room - 2 * 26 - 2 && lost.length === 0, { m, off, r });
  });

  // r13387 the PHONE page: «Multi-row tabs» ON, more tabs than one row — every tab can be reached in the strip (the phone strip is a
  // fixed 44-px row with its own scroll). Each tab is brought by the STRIP's own scroll, within its range (as a finger moves it), and
  // the tab must answer at the centre of its visible part. A real phone is NOT MEASURED.
  console.log('(l) r13387: the phone page, «Multi-row tabs» ON, more tabs than one row — every tab can be reached in the strip');
  await leg('(l)', async () => {
    try {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true, screenWidth: 390, screenHeight: 844, screenOrientation: { type: 'portraitPrimary', angle: 0 } });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
      await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
      await until(`document.documentElement.dataset.vc === 'compact'`, { timeout: 6000 });
      await evalJs(SETUP_CHATS({ wrap: true, n: 6, width: 390, chip: false, badge: false }));
      await evalJs(`(app.wm.revealWindow(window.__cids[0]), 1)`); await sleep(1200);
      const r = await evalJs(`(async () => {
        const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const strip = host.titleBar.querySelector('.tab-bar-tabs');
        const sr = strip.getBoundingClientRect(), cs = getComputedStyle(strip); const tabs = [...strip.querySelectorAll('.tab-item[data-win-id]')];
        const tops0 = tabs.map((t) => Math.round(t.getBoundingClientRect().top - sr.top));
        const out = [];
        for (const t of tabs) {
          const a = t.getBoundingClientRect(), s0 = strip.getBoundingClientRect();
          strip.scrollLeft = Math.max(0, Math.min(strip.scrollLeft + (a.left - s0.left), strip.scrollWidth - strip.clientWidth));
          strip.scrollTop = Math.max(0, Math.min(strip.scrollTop + (a.top - s0.top), strip.scrollHeight - strip.clientHeight));
          await new Promise((res) => requestAnimationFrame(() => res()));
          const b = t.getBoundingClientRect(), s = strip.getBoundingClientRect();
          const x0 = Math.max(b.left, s.left, 0), x1 = Math.min(b.right, s.right, innerWidth), y0 = Math.max(b.top, s.top, 0), y1 = Math.min(b.bottom, s.bottom, innerHeight);
          const e = x1 - x0 >= 8 && y1 - y0 >= 8 ? document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2) : null;
          out.push({ k: window.__cids.indexOf(t.dataset.winId), reach: !!e && t.contains(e), seen: Math.round(Math.max(0, x1 - x0)) + 'x' + Math.round(Math.max(0, y1 - y0)) });
        }
        strip.scrollLeft = 0; strip.scrollTop = 0;
        return { vc: document.documentElement.dataset.vc, wrap: app.settings.get('window.tabWrap') === true, wrapClass: strip.classList.contains('tab-wrap'), flexWrap: cs.flexWrap, overflowX: cs.overflowX, overflowY: cs.overflowY, stripW: Math.round(sr.width), stripH: Math.round(sr.height),
          sumW: Math.round(tabs.reduce((n, t) => n + t.getBoundingClientRect().width, 0)), rows: new Set(tops0).size, above: tops0.filter((v) => v < -1).length, tops0, tabs: out };
      })()`);
      const formed = r.vc === 'compact' && r.wrap && r.tabs.length === 6 && r.sumW > r.stripW;
      if (!formed) { check(`(l) NOT FORMED: the phone page (${r.vc}), ON (${r.wrap}), six tabs wider together (${r.sumW} px) than the strip (${r.stripW} px)`, false, r); return; }
      const lost = r.tabs.filter((x) => !x.reach);
      check(`(l) the phone page, ON, six tabs (${r.sumW} px together) in a ${r.stripW}×${r.stripH} strip (the wrap class ${r.wrapClass}, flex-wrap ${r.flexWrap}, overflow ${r.overflowX}/${r.overflowY}; ${r.rows} rows, ${r.above} tabs above the strip's top): ONE row (r13404 (d): the phone never wraps), and every tab can be reached by the strip's own scroll (${lost.length ? 'OUT OF REACH: ' + lost.map((x) => '#' + x.k + ' ' + x.seen).join(', ') : 'all six'})`, r.rows === 1 && lost.length === 0, r);
    } finally {
      await cdp('Emulation.clearDeviceMetricsOverride'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [] });
      await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    }
  });

  // r13404 (c) ONE HOVER TEXT ON THE WHOLE TAB BUT ITS BUTTONS: a sub-agent conversation's KIND MARK carries no title of its own (its
  // words ride the tab's hover text under the whole title); the billing chip shows its own tip alone (an empty title keeps the tab's
  // native text off it); the For-you badge, a button, keeps its own words
  console.log('(m) r13404 (c): one hover text on the whole tab but its buttons — the kind mark, the billing chip, the For-you badge');
  await leg('(m)', async () => {
    await evalJs(SETUP_CHATS({ wrap: false, n: 3, width: 1000, kind: 'subagent' })); await settle();
    const r = await evalJs(`(() => {
      const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]);
      const tabOf = (k) => host.titleBar.querySelector('.tab-item[data-win-id="' + window.__cids[k] + '"]');
      const at = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) return { shown: false }; const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const h = e && e.closest('[title]'); return { shown: true, own: !!e && el.contains(e), hover: h ? h.getAttribute('title') : null }; };
      const t1 = tabOf(1), t0 = tabOf(0);
      const kind = t1 && t1.querySelector('.tab-agent-kind-icon'), chip = t1 && t1.querySelector(':scope > .win-auth-badge'), inbox = t0 && t0.querySelector(':scope > .win-inbox-badge');
      return { name1: app.wm.windows.get(window.__cids[1]).title, marks1: t1 && t1.getAttribute('data-mark-words'), kindTitle: kind ? kind.getAttribute('title') : 'none', kindAt: at(kind), chipTitle: chip ? chip.getAttribute('title') : 'none', chipTip: chip ? chip.dataset.tip || '' : '', chipAt: at(chip), inboxTitle: inbox ? inbox.getAttribute('title') : 'none', inboxAt: at(inbox) };
    })()`);
    const formed = !!r.kindAt && r.kindAt.shown && r.kindAt.own && !!r.chipAt && r.chipAt.shown && r.chipAt.own && !!r.inboxAt && r.inboxAt.shown && r.inboxAt.own;
    if (!formed) { check('(m) NOT FORMED: a sub-agent conversation\'s tab with its kind mark and a billing chip, and a tab with the For-you badge, each answering at its own centre', false, r); return; }
    const kl = String(r.kindAt.hover || '').split('\n');
    check(`(m) at the KIND MARK's centre the hover text is the tab's: the whole title first, «${r.marks1}» under it (it reads «${String(r.kindAt.hover).replace(/\n/g, ' ⏎ ')}»; the mark's own title «${r.kindTitle}»)`, r.kindTitle === null && kl[0] === r.name1 && !!r.marks1 && /Subagent/.test(r.marks1) && kl[1] === r.marks1, r);
    check(`(m) the billing chip shows its own tip alone: its title is empty, so the tab's native text is kept off it (at its centre «${r.chipAt.hover}»); its tip «${r.chipTip.slice(0, 40)}…»`, r.chipTitle === '' && r.chipAt.hover === '' && r.chipTip.length > 0, r);
    check(`(m) the For-you badge keeps its own words at its centre («${r.inboxAt.hover}»)`, typeof r.inboxAt.hover === 'string' && r.inboxAt.hover === r.inboxTitle && r.inboxAt.hover !== r.name1 && /item/.test(r.inboxAt.hover), r);
  });

  // r13453 (record 4334's find): a terminal PROGRAM's own title (OSC 0) and the page's identity sync («name — folder», setTitle about
  // every 5 s) are two writers of one title, so a TAB keeps the session's name: its label and hover text read the same before the
  // program's title, right after it (read in the same turn the window's title is the program's), and after a turn of the sync. The
  // lone window's title bar is not judged (the release's). RED: the (e) form (the program's title through setTitle) — the tab flips.
  const TERM_NEW = 'Charlie: the terminal names itself';
  const termScene = async (waitSyncMs) => {
    const CMD = "sleep 12; printf '\\033]0;%s\\007' '" + TERM_NEW + "'; exec sleep 600";
    await evalJs(`(() => { document.querySelectorAll('[data-popover], .dialog-overlay').forEach((p) => p.remove()); window.__pinBadge = null; window.__nLast = null; for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id); app.settings.set('window.tabWrap', false); window.__nx = app.openFileExplorer('/tmp').id; app.openShellTerminal(undefined, { initialCommand: ${J(CMD)} }); return 1; })()`);
    const tid = await until(`(() => { const w = [...app.wm.windows.values()].find((x) => x.type === 'terminal'); return w ? w.id : null; })()`, { timeout: 15000 });
    if (!tid) return { formed: false, why: 'no terminal window opened (a shell session needs dtach on the machine)' };
    await evalJs(`(() => { const ex = app.wm.windows.get(window.__nx), te = app.wm.windows.get(${J(tid)}); app.wm.createTabChain(ex, te); const ch = ex._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(ex.id)); return 1; })()`);
    const READ = `(() => { const w = app.wm.windows.get(${J(tid)}); if (!w) return null; const host = w._tabChain ? app.wm.windows.get(w._tabChain.tabs[0]) : null; const tab = host && host.titleBar.querySelector('.tab-item[data-win-id="' + w.id + '"]'); return { title: w.title, grouped: !!tab, shown: w._tabChain ? w._tabChain.tabs[w._tabChain.active] === w.id : null, label: tab ? tab.querySelector('.tab-label').textContent : null, hover: tab ? String(tab.getAttribute('title') || '').split('\\n')[0] : null }; })()`;
    // the last reading before the program's title is kept; the first with it is read in the same turn
    const hit = await until(`(() => { const r = ${READ}; if (!r) return null; if (r.title !== ${J(TERM_NEW)}) { window.__nLast = r; return null; } return { before: window.__nLast, after: r }; })()`, { timeout: 30000, step: 25 });
    if (!hit) return { formed: false, why: `the program did not title its window «${TERM_NEW}» within 30 s`, last: await evalJs(READ) };
    let later = null;
    if (waitSyncMs) { await sleep(waitSyncMs); later = await evalJs(READ); }
    return { formed: !!hit.before && hit.before.grouped && hit.before.shown === false && !!hit.before.label && hit.before.label !== TERM_NEW, ...hit, later };
  };
  console.log('(n) r13453: a terminal program sets its own title — the TAB keeps the session\'s name (two writers of one title)');
  await leg('(n)', async () => {
    const t = await termScene(6500);
    if (!t.formed) { check(`(n) NOT FORMED: ${t.why || 'a grouped terminal tab, not shown, carrying the session\'s name before its program titled itself'}`, false, t); return; }
    const same = (x) => !!x && x.label === t.before.label && x.hover === t.before.hover;
    check(`(n) the program titled its window «${t.after.title}» (its tab not shown): the tab keeps the session's name «${t.before.label}» right after it (label «${t.after.label}», hover «${t.after.hover}») and after a turn of the sync (label «${t.later && t.later.label}», hover «${t.later && t.later.hover}»)`, same(t.after) && same(t.later), t);
  });

  // r13413 a TAB DRAG in a wrapped strip of more than three rows: the strip clips now (it scrolls), so a row out of view is reached
  // by the wheel DURING the drag (the strip does not scroll by itself at its edge — read, the limit named in the line). A real
  // press on a tab of the first row, a sideways move (a reorder), the wheel over the strip, a move to its last visible row, the
  // release: the tab lands in a row that was out of view when the drag began. The insertion marker and the drag's ghost are body
  // children, never clipped by the strip (read).
  console.log('(o) r13413: a tab drag in a wrapped strip of more than three rows — a row out of view reached by the wheel during the drag');
  await leg('(o)', async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 480, chip: false, badge: false })); await settle();
    const STRIPQ = `app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]).titleBar.querySelector('.tab-bar-tabs')`;
    const s0 = await evalJs(`(() => { const strip = ${STRIPQ}; strip.scrollTop = 0; const sr = strip.getBoundingClientRect(); const tabs = [...strip.querySelectorAll('.tab-item[data-win-id]')];
      const inView = (t) => { const r = t.getBoundingClientRect(); return r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1; };
      const first = tabs.find(inView); const lab = first ? first.querySelector('.tab-label').getBoundingClientRect() : null;
      return { rows: new Set(tabs.map((t) => Math.round(t.getBoundingClientRect().top))).size, scrollMax: Math.round(strip.scrollHeight - strip.clientHeight), lastInView: Math.max(-1, ...tabs.map((t, i) => (inView(t) ? i : -1))), order: tabs.map((t) => t.dataset.winId), id: first ? first.dataset.winId : null,
        x: lab ? Math.round(lab.left + lab.width / 2) : 0, y: lab ? Math.round(lab.top + lab.height / 2) : 0, sx: Math.round(sr.left + sr.width / 2), sy: Math.round(sr.top + sr.height / 2), sRight: Math.round(sr.right), sBottom: Math.round(sr.bottom) }; })()`);
    if (!(s0.rows > 3 && s0.scrollMax > 0 && s0.id)) { check(`(o) NOT FORMED: a wrapped strip of more than three rows that scrolls (${s0.rows} rows, scroll range ${s0.scrollMax} px)`, false, s0); return; }
    await pressAt({ x: s0.x, y: s0.y }); await sleep(80);
    for (const dx of [6, 14, 30, 48]) { await mouse('mouseMoved', s0.x + dx, s0.y, { button: 'left', buttons: 1 }); await sleep(60); }
    await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: s0.sx, y: s0.sy, deltaX: 0, deltaY: 400, buttons: 1 }); await sleep(250);
    const tx = s0.sRight - 12, ty = s0.sBottom - 8;
    await mouse('mouseMoved', tx - 4, ty, { button: 'left', buttons: 1 }); await sleep(80);
    await mouse('mouseMoved', tx, ty, { button: 'left', buttons: 1 }); await sleep(200);
    const mid = await evalJs(`(() => { const strip = ${STRIPQ}; const m = document.querySelector('.tab-insert-marker'); const sr = strip.getBoundingClientRect(); const mr = m ? m.getBoundingClientRect() : null;
      return { scrollTop: Math.round(strip.scrollTop), marker: !!m, markerInStrip: !!mr && mr.top >= sr.top - 2 && mr.bottom <= sr.bottom + 2, markerParent: m ? m.parentElement.tagName : null }; })()`);
    await mouse('mouseReleased', tx, ty, { button: 'left', buttons: 0, clickCount: 1 }); await sleep(400);
    const after = await evalJs(`[...(${STRIPQ}).querySelectorAll('.tab-item[data-win-id]')].map((t) => t.dataset.winId)`);
    const at = after.indexOf(s0.id);
    check(`(o) a drag of a first-row tab in a ${s0.rows}-row strip (rows 0–${s0.lastInView} of the tabs in view): the wheel during the drag scrolled the strip ${mid.scrollTop} px, the marker (a ${mid.markerParent} child) stood in the strip's view (${mid.markerInStrip}), and the tab landed at place ${at}, out of view when the drag began`, mid.scrollTop > 0 && mid.marker && mid.markerInStrip && at > s0.lastInView, { s0, mid, after, at });
  });

  // ══ (p)–(s) r13466, THE TAB STRIP UNIT (主开发 r13466, on RECORD 4337's tip): (p) rows out of view marked by a thin shade at the
  // edge that hides them, none when every row shows; (q) a hand's scroll kept across a redraw, the shown tab's row brought in only
  // when the shown tab changes; (r) the narrow half — the extras yield before the ✕ and the icon, a tab not shown hides its ✕ where
  // it is narrower than icon, ✕ and padding, the shown one keeps it; (s) a vertical wheel over a ONE-ROW strip scrolls it sideways
  // (a wrapped strip keeps its up-and-down scroll: (q)'s wheel). Each scene is a function: RED CONTROL (4337) reads it again at
  // RECORD 4337's form.
  const STRIP_OF = `app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]).titleBar.querySelector('.tab-bar-tabs')`;
  const frames = (n = 3) => evalJs(`new Promise((res) => { let k = ${n}; const f = () => (--k > 0 ? requestAnimationFrame(f) : res(1)); requestAnimationFrame(f); })`);
  const shaded = (x) => !!x && typeof x.shade === 'string' && /inset/.test(x.shade);
  const sceneP = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 320, chip: false, badge: false })); await settle();
    const at = async (where) => {
      await evalJs(`(() => { const s = ${STRIP_OF}; s.scrollTop = ${where === 'top' ? '0' : where === 'end' ? 's.scrollHeight' : 'Math.round((s.scrollHeight - s.clientHeight) / 2)'}; return 1; })()`); await frames();
      return evalJs(`(() => { const s = ${STRIP_OF}; return { st: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight), above: s.classList.contains('tab-rows-above'), below: s.classList.contains('tab-rows-below'), shade: getComputedStyle(s).boxShadow }; })()`);
    };
    const top = await at('top'), mid = await at('mid'), end = await at('end');
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, width: 1000, chip: false, badge: false })); await settle(); await frames();
    const few = await evalJs(`(() => { const s = ${STRIP_OF}; return { rows: new Set([...s.querySelectorAll('.tab-item')].map((t) => Math.round(t.getBoundingClientRect().top))).size, max: Math.round(s.scrollHeight - s.clientHeight), above: s.classList.contains('tab-rows-above'), below: s.classList.contains('tab-rows-below'), shade: getComputedStyle(s).boxShadow }; })()`);
    return { top, mid, end, few };
  };
  const pFormed = (r) => r.top.max > 0 && r.few.rows <= 3 && r.few.max <= 0;
  const pOk = (r) => r.top.below && !r.top.above && shaded(r.top) && r.mid.above && r.mid.below && shaded(r.mid) && r.end.above && !r.end.below && shaded(r.end) && !r.few.above && !r.few.below && !shaded(r.few);
  const sceneQ = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 320, chip: false, badge: false })); await settle();
    await evalJs(`(() => { const ch = app.wm.windows.get(window.__cids[0])._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(window.__cids[0])); (${STRIP_OF}).scrollTop = 0; return 1; })()`); await frames();
    const box = await evalJs(`(() => { const r = (${STRIP_OF}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await mouse('mouseMoved', box.x, box.y);
    for (let i = 0; i < 6; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box.x, y: box.y, deltaX: 0, deltaY: 120 }); await sleep(60); }
    await frames();
    const s1 = await evalJs(`(() => { const s = ${STRIP_OF}; window.__qStrip = s; return { st: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight), left: Math.round(s.scrollLeft) }; })()`);
    await evalJs(`(app.wm.setTitleMeta(window.__cids[5], { backend: 'claude', model: 'r13466-redraw' }), 1)`); await frames(4);   // a meta change redraws the strip (window.js setTitleMeta)
    const s2 = await evalJs(`(() => { const s = ${STRIP_OF}; return { st: Math.round(s.scrollTop), redrawn: s !== window.__qStrip }; })()`);
    await evalJs(`(() => { const ch = app.wm.windows.get(window.__cids[0])._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(window.__cids[11])); return 1; })()`); await frames();
    const s3 = await evalJs(`(() => { const s = ${STRIP_OF}; const sr = s.getBoundingClientRect(); const t = s.querySelector('.tab-item[data-win-id="' + window.__cids[11] + '"]'); const r = t ? t.getBoundingClientRect() : null; return { st: Math.round(s.scrollTop), inView: !!r && r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1 }; })()`);
    return { s1, s2, s3 };
  };
  const qFormed = (r) => r.s1.max > 0 && r.s1.st > 0 && r.s2.redrawn;
  const qOk = (r) => Math.abs(r.s2.st - r.s1.st) <= 1 && r.s3.inView;
  const READR = `(() => { const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const refC = host.titleBar.querySelector('.tab-item.active > .tab-close, .tab-item.tab-pane > .tab-close'); const CW = refC && refC.offsetWidth ? refC.offsetWidth : 16;
    const closeAt = (t) => { const c = t.querySelector(':scope > .tab-close'); if (!c) return { has: false }; if (getComputedStyle(c).display === 'none') return { has: true, shown: false }; const r = c.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { has: true, shown: true, answers: !!e && c.contains(e) }; };
    return [...host.titleBar.querySelectorAll('.tab-strip-half .tab-item[data-win-id]')].map((t) => { const ic = t.querySelector(':scope > .tab-icon-wrap'), cs = getComputedStyle(t); const need = (ic ? ic.offsetWidth : 0) + CW + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.columnGap) || 0);
      return { k: window.__cids.indexOf(t.dataset.winId), side: t.closest('.tab-strip-half').dataset.side, w: Math.round(t.getBoundingClientRect().width), need: Math.round(need), shown: t.classList.contains('active') || t.classList.contains('tab-pane'), chip: !!t.querySelector(':scope > .win-auth-badge'), close: closeAt(t) }; }); })()`;
  const sceneR = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, split: true, width: 520, chip: true, badge: false })); await settle(); await frames();
    const r1 = await evalJs(READR);   // the right half about 110 px, its shown pane with a billing chip
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, split: true, width: 320, ratio: 0.15, chip: false, badge: false })); await settle(); await frames();
    const r2 = await evalJs(READR);   // the divider at its left stop in a window at its floor: the left half narrower than icon, ✕ and padding
    return { r1, r2 };
  };
  const rFormed = (r) => r.r1.some((x) => x.side === 'right' && x.chip && x.shown) && r.r2.some((x) => x.w < x.need && !x.shown);
  const rOk = (r) => { const rp = r.r1.find((x) => x.side === 'right' && x.shown); const narrowNotShown = r.r2.filter((x) => x.w < x.need && !x.shown);
    return !!rp && rp.close.shown === true && rp.close.answers === true && narrowNotShown.every((x) => x.close.has && x.close.shown === false) && r.r2.filter((x) => x.shown).every((x) => x.close.shown === true); };
  const sceneS = async () => {
    await evalJs(SETUP_CHATS({ wrap: false, n: 16, width: 420, chip: false, badge: false })); await settle(); await frames();
    const b = await evalJs(`(() => { const s = ${STRIP_OF}; s.scrollLeft = 0; const r = s.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), maxX: Math.round(s.scrollWidth - s.clientWidth), rows: new Set([...s.querySelectorAll('.tab-item')].map((t) => Math.round(t.getBoundingClientRect().top))).size }; })()`);
    await mouse('mouseMoved', b.x, b.y); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: b.x, y: b.y, deltaX: 0, deltaY: 120 }); await frames();
    return { ...b, after: await evalJs(`Math.round((${STRIP_OF}).scrollLeft)`) };
  };
  const sFormed = (r) => r.rows === 1 && r.maxX > 0;
  const sOk = (r) => r.after > 0;
  // r13472 (2): the narrow mark toggles a class that hides a ✕ from inside the bar's own resize frame — it cannot loop (the tab's
  // width is its row's, the ✕'s width cached on the tab). The left half crosses the narrow bound and back, twice (the divider's
  // ratio 0.15 / 0.5); after each move the mark matches the tab's width against its icon, ✕ and padding, and no tab's class changes
  // in the next 600 ms (a loop never stops)
  const sceneT = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 4, split: true, width: 320, ratio: 0.15, chip: false, badge: false })); await settle(); await frames();
    const HOST = `app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0])`;
    const READT = `(() => { const host = ${HOST}; const refC = host.titleBar.querySelector('.tab-item.active > .tab-close, .tab-item.tab-pane > .tab-close'); const CW = refC && refC.offsetWidth ? refC.offsetWidth : 16; return [...host.titleBar.querySelectorAll('.tab-strip-half[data-side="left"] .tab-item[data-win-id]')].filter((t) => !(t.classList.contains('active') || t.classList.contains('tab-pane'))).map((t) => { const ic = t.querySelector(':scope > .tab-icon-wrap'), cs = getComputedStyle(t); const need = (ic ? ic.offsetWidth : 0) + CW + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.columnGap) || 0); return { w: t.clientWidth, need: Math.round(need * 10) / 10, under: t.clientWidth < need, narrow: t.classList.contains('tab-narrow') }; }); })()`;
    const QUIET = `new Promise((res) => { const host = ${HOST}; let n = 0; const mo = new MutationObserver((ms) => { for (const m of ms) if (m.target.classList && m.target.classList.contains('tab-item')) n++; }); mo.observe(host.titleBar, { attributes: true, attributeFilter: ['class'], subtree: true }); setTimeout(() => { mo.disconnect(); res(n); }, 600); })`;
    const out = [];
    for (const ratio of [0.15, 0.5, 0.15, 0.5]) {
      await evalJs(`(app.wm.setSplitRatio(app.wm.windows.get(window.__cids[0])._tabChain, ${ratio}), 1)`); await sleep(250); await frames();
      const quiet = await evalJs(QUIET);
      out.push({ ratio, quiet, tabs: await evalJs(READT) });
    }
    return out;
  };
  // r13487 (4): (l′) the phone page's wheel, its own scene (so RED CONTROL (4337) reads it red at that form)
  const sceneL2 = async () => {
    try {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true, screenWidth: 390, screenHeight: 844, screenOrientation: { type: 'portraitPrimary', angle: 0 } });
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
      await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
      await until(`document.documentElement.dataset.vc === 'compact'`, { timeout: 6000 });
      await evalJs(SETUP_CHATS({ wrap: true, n: 6, width: 390, chip: false, badge: false }));
      await evalJs(`(app.wm.revealWindow(window.__cids[0]), 1)`); await sleep(1200);
      const wb = await evalJs(`(() => { const s = ${STRIP_OF}; s.scrollLeft = 0; const q = s.getBoundingClientRect(); return { vc: document.documentElement.dataset.vc, x: Math.round(q.left + q.width / 2), y: Math.round(q.top + q.height / 2), maxX: Math.round(s.scrollWidth - s.clientWidth) }; })()`);
      await mouse('mouseMoved', wb.x, wb.y); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: wb.x, y: wb.y, deltaX: 0, deltaY: 120 }); await sleep(200);
      return { ...wb, after: await evalJs(`Math.round((${STRIP_OF}).scrollLeft)`) };
    } finally {
      await cdp('Emulation.clearDeviceMetricsOverride'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setEmulatedMedia', { features: [] });
      await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    }
  };
  const l2Formed = (r) => r.vc === 'compact' && r.maxX > 0;
  const l2Ok = (r) => r.after > 0;
  // r13487 M1: a window ADDED to a group (addToTabChain redraws, then switches to it, in one task) into a four-row strip scrolled to its
  // top rows — the new tab's row is in view (the switch's bring-in stands; the redraw's frame never puts the old scroll back over it)
  const sceneU = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 320, chip: false, badge: false })); await settle();
    await evalJs(`(() => { const ch = app.wm.windows.get(window.__cids[0])._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(window.__cids[0])); (${STRIP_OF}).scrollTop = 0; return 1; })()`); await frames();
    const before = await evalJs(`(() => { const s = ${STRIP_OF}; return { rows: new Set([...s.querySelectorAll('.tab-item')].map((t) => Math.round(t.getBoundingClientRect().top))).size, st: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight) }; })()`);
    await evalJs(`(() => { const w = app.wm.createWindow({ title: 'Alpha-run chat 13: the window added last', type: 'chat' }); app.wm.setTitleMeta(w.id, { backend: 'claude' }); window.__uNew = w.id; app.wm.addToTabChain(app.wm.windows.get(window.__cids[0])._tabChain, w); return 1; })()`); await frames(4);
    const after = await evalJs(`(() => { const s = ${STRIP_OF}; const ch = app.wm.windows.get(window.__cids[0])._tabChain; const sr = s.getBoundingClientRect(); const t = s.querySelector('.tab-item[data-win-id="' + window.__uNew + '"]'); const r = t ? t.getBoundingClientRect() : null; return { shown: ch.tabs[ch.active] === window.__uNew, st: Math.round(s.scrollTop), inView: !!r && r.top >= sr.top - 1 && r.bottom <= sr.bottom + 1 }; })()`);
    return { before, after };
  };
  const uFormed = (r) => r.before.rows > 3 && r.before.st === 0 && r.after.shown;
  const uOk = (r) => r.after.inView;
  // r13487 M2: TWO redraws in ONE task (the owner dots set on two tabs in one evaluation — each a key change, window.js setOwnerBadge
  // redraws the strip) keep a hand's scroll
  const sceneV = async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 12, width: 320, chip: false, badge: false })); await settle();
    await evalJs(`(() => { const ch = app.wm.windows.get(window.__cids[0])._tabChain; app.wm.switchTab(ch, ch.tabs.indexOf(window.__cids[0])); (${STRIP_OF}).scrollTop = 0; return 1; })()`); await frames();
    const box = await evalJs(`(() => { const r = (${STRIP_OF}).getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; })()`);
    await mouse('mouseMoved', box.x, box.y);
    for (let i = 0; i < 6; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: box.x, y: box.y, deltaX: 0, deltaY: 120 }); await sleep(60); }
    await frames();
    const s1 = await evalJs(`(() => { const s = ${STRIP_OF}; window.__vStrip = s; return { st: Math.round(s.scrollTop), max: Math.round(s.scrollHeight - s.clientHeight) }; })()`);
    await evalJs(`(() => { app.wm.setOwnerBadge(window.__cids[2], { dots: [{ color: 'var(--accent)', name: 'Alpha' }] }); app.wm.setOwnerBadge(window.__cids[3], { dots: [{ color: 'var(--accent)', name: 'Bravo' }] }); return 1; })()`); await frames(4);
    const s2 = await evalJs(`(() => { const s = ${STRIP_OF}; return { st: Math.round(s.scrollTop), redrawn: s !== window.__vStrip }; })()`);
    return { s1, s2 };
  };
  const vFormed = (r) => r.s1.max > 0 && r.s1.st > 0 && r.s2.redrawn;
  const vOk = (r) => Math.abs(r.s2.st - r.s1.st) <= 1;
  const tFormed = (r) => r.length === 4 && r[0].tabs.some((x) => x.under) && r[1].tabs.length > 0 && r[1].tabs.every((x) => !x.under) && r[2].tabs.some((x) => x.under);
  const tOk = (r) => r.every((st) => st.quiet === 0 && st.tabs.every((x) => x.narrow === x.under));
  const fig = {
    p: (r) => `top ${r.top.above ? '▲' : '·'}${r.top.below ? '▼' : '·'} mid ${r.mid.above ? '▲' : '·'}${r.mid.below ? '▼' : '·'} end ${r.end.above ? '▲' : '·'}${r.end.below ? '▼' : '·'} (shade ${shaded(r.top) ? 'drawn' : 'none'}), ${r.few.rows} rows: ${r.few.above || r.few.below || shaded(r.few) ? 'marked' : 'no mark'}`,
    q: (r) => `the wheel scrolled the strip to ${r.s1.st}/${r.s1.max} px, a redraw ${r.s2.redrawn ? 'made a new strip' : 'kept the strip'} at ${r.s2.st} px, a switch to the last tab ${r.s3.inView ? 'brought its row into view' : 'left its row out of view'} (${r.s3.st} px)`,
    r: (r) => `the right half's shown pane (chip) ✕ ${(r.r1.find((x) => x.side === 'right' && x.shown) || {}).close?.answers ? 'answers' : 'does NOT answer'}; the narrow tabs (w/need) ${r.r2.filter((x) => x.w < x.need).map((x) => `${x.w}/${x.need}${x.shown ? ' shown ✕ ' + (x.close.shown ? 'kept' : 'hidden') : ' ✕ ' + (x.close.shown ? 'shown' : 'hidden')}`).join(', ')}`,
    s: (r) => `${r.rows} row, ${r.maxX} px of sideways room: a vertical wheel moved it to ${r.after} px`,
    'l′': (r) => `the phone page (${r.vc}), ${r.maxX} px of sideways room: a vertical wheel moved the one row to ${r.after} px`,
    u: (r) => `a ${r.before.rows}-row strip at ${r.before.st} px; the added window ${r.after.shown ? 'shown' : 'NOT shown'}, its row ${r.after.inView ? 'in view' : 'OUT OF VIEW'} (the strip at ${r.after.st} px)`,
    v: (r) => `a hand's scroll at ${r.s1.st}/${r.s1.max} px; two redraws in one task ${r.s2.redrawn ? 'made a new strip' : 'kept the strip'} at ${r.s2.st} px`,
    t: (r) => r.map((st) => `${st.ratio}: ${st.tabs.map((x) => `${x.w}/${x.need} ${x.narrow ? 'marked' : 'clear'}`).join(' ')}, ${st.quiet} class changes after`).join('; '),
  };
  const SCENES = { p: [sceneP, pFormed, pOk, 'rows out of view are marked at the edge that hides them, and nothing when every row shows'], q: [sceneQ, qFormed, qOk, 'a hand\'s scroll is kept across a redraw; the shown tab\'s row comes into view when the shown tab changes'], r: [sceneR, rFormed, rOk, 'the narrow half: the extras yield before the ✕ (the shown pane\'s ✕ answers); a tab not shown hides its ✕ where it is too narrow, the shown one keeps it'], s: [sceneS, sFormed, sOk, 'a vertical wheel over a one-row strip scrolls it sideways'], t: [sceneT, tFormed, tOk, 'the narrow mark across the bound and back, twice: it matches the width and settles (no class change after)'], 'l′': [sceneL2, l2Formed, l2Ok, 'on the phone page a vertical wheel over the one row scrolls it sideways'] };
  const SCENES2 = { u: [sceneU, uFormed, uOk, 'a window added to a group (a redraw, then a switch, in one task): the new tab\'s row is in view'], v: [sceneV, vFormed, vOk, 'two redraws in one task keep a hand\'s scroll'] };
  const RES = {};
  for (const [k, [scene, formed, ok, words]] of Object.entries(SCENES)) {
    console.log(`(${k}) r13466: ${words}`);
    await leg(`(${k})`, async () => { const r = RES[k] = await scene(); if (!formed(r)) { check(`(${k}) NOT FORMED: ${fig[k](r)}`, false, r); return; } check(`(${k}) ${words} — ${fig[k](r)}`, ok(r), r); });
  }
  // r13472 (3): the wheel listener may cancel, so it runs on every wheel over the strip; over a WRAPPED strip it reads four numbers,
  // finds no sideways room and uses nothing — the browser's own up-and-down scroll is unchanged: (q)'s six wheels took the wrapped
  // strip to its hidden rows and moved nothing sideways
  if (RES.q) check(`(q′) a vertical wheel over a WRAPPED strip still moves it up and down (to ${RES.q.s1.st} of ${RES.q.s1.max} px) and nothing sideways (${RES.q.s1.left} px)`, RES.q.s1.max > 0 && RES.q.s1.st > 0 && RES.q.s1.left === 0, RES.q.s1);
  for (const [k, [scene, formed, ok, words]] of Object.entries(SCENES2)) {
    console.log(`(${k}) r13487: ${words}`);
    await leg(`(${k})`, async () => { const r = await scene(); if (!formed(r)) { check(`(${k}) NOT FORMED: ${fig[k](r)}`, false, r); return; } check(`(${k}) ${words} — ${fig[k](r)}`, ok(r), r); });
  }
  // r13487, said from a run (the round's NOT VERIFIED): (w) no wrapped strip or half had sideways overflow in (i), (j1), (j2);
  // (x) in a row of ordinary width (a 1000-px window, ON) a tab's billing chip and For-you badge are not shrunk
  { const rs = ['i', 'j1', 'j2'].filter((k) => READS[k]).map((k) => [k, READS[k].sideways]);
    check(`(w) no wrapped strip or half has sideways overflow (${rs.map(([k, v]) => `${k} ${v} px`).join(', ')})`, rs.length === 3 && rs.every(([, v]) => v <= 0.5), rs); }
  await leg('(x)', async () => {
    await evalJs(SETUP_CHATS({ wrap: true, n: 3, width: 1000, chip: true, badge: true })); await settle(); await frames();
    const x = await evalJs(`(() => { const host = app.wm.windows.get(app.wm.windows.get(window.__cids[0])._tabChain.tabs[0]); const t = host.titleBar.querySelector('.tab-item[data-win-id="' + window.__cids[0] + '"]'); const cut = (el) => el ? { w: el.clientWidth, need: el.scrollWidth } : null; return { tabW: t ? Math.round(t.getBoundingClientRect().width) : 0, chip: cut(t && t.querySelector(':scope > .win-auth-badge')), inbox: cut(t && t.querySelector(':scope > .win-inbox-badge')) }; })()`);
    if (!x.chip || !x.inbox) { check(`(x) NOT FORMED: a tab with a billing chip and a For-you badge in a 1000-px window (${J(x)})`, false, x); return; }
    check(`(x) in a row of ordinary width a tab's extras are not shrunk (the tab ${x.tabW} px; the chip ${x.chip.w}/${x.chip.need} px, the For-you badge ${x.inbox.w}/${x.inbox.need} px)`, x.chip.w >= x.chip.need - 0.5 && x.inbox.w >= x.inbox.need - 0.5, x);
  });
  await evalJs(`(app.settings.set('window.tabWrap', false), 1)`);

  // ══ CONTROL — the pre-fix frame ✕, rebuilt into the scratch bundle ══
  console.log('CONTROL: the frame\'s ✕ back on requestClose (pre-fix), rebuilt into the scratch bundle ⇒ (a) fails');
  const MOD = path.join(wt, 'src/lib/window.js');
  const src = fs.readFileSync(MOD, 'utf8');
  const FIX = 'this.requestCloseGroup(winInfo.id); };';
  check('the door is spelled where the control patches it (once)', src.split(FIX).length === 2);
  fs.writeFileSync(MOD, src.replace(FIX, 'this.requestClose(winInfo.id); };'));
  execFileSync(path.join(wt, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
  await cdp('Page.navigate', { url: URL });
  await sleep(1500);
  await evalJs(POLL_APP);
  await sleep(800);
  ids = await evalJs(SETUP('tabs')); await settle();
  const k = await legA('control');
  await sleep(400);
  const k2 = await state();
  check(`CONTROL: the pre-fix ✕ (clicked while C was on show: ${k.before.shown}) shows NO dialog and ends only the hidden host A (open "${k2.open}", ${k2.chainSize} tabs left, ${k2.shown} on show) — (a) can go red`, k.before.shown === 'C' && !k.ask.dialog && k2.open === 'BC' && k2.chainSize === 2 && k2.shown === 'C', { ask: k.ask, after: k2 });
  // ══ RED CONTROLS of (f) and (g), r13284 ══
  console.log('RED CONTROL (f): the scratch stylesheet without the wrap\'s floor ⇒ ON stays ONE row');
  { const CSSF = path.join(wt, 'public/style.css'); const css = fs.readFileSync(CSSF, 'utf8');
    const i0 = css.indexOf('/* r13284 — A TAB\'s TITLE CAN BE READ'), i1 = i0 < 0 ? -1 : css.indexOf('\n}\n', css.indexOf('@media (min-width: 1024px), (min-width: 769px) and (not (pointer: coarse))', i0));
    check('the wrap\'s floor is spelled where the control cuts it (once)', i0 > 0 && i1 > i0 && css.split('/* r13284 — A TAB\'s TITLE CAN BE READ').length === 2);
    fs.writeFileSync(CSSF, css.slice(0, i0) + css.slice(i1 + 3));
    await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    await evalJs(SETUP_TITLES(true, false)); await settle();
    const k = await evalJs(STRIP);
    check(`RED CONTROL: without the floor, ON reads ONE row (${k.rows}) — (f) can go red`, k.wrap === true && k.rows === 1, k);
    fs.writeFileSync(CSSF, css); }
  console.log('RED CONTROL (g): the hover text cut to nine letters, rebuilt into the scratch bundle ⇒ (g) red');
  { const TG = path.join(wt, 'src/lib/tab-group.js'); const tg = fs.readFileSync(TG, 'utf8');
    const CUT = "if (lines.length) tab.title = lines.join('\\n'); else tab.removeAttribute('title');";
    check('the hover text is spelled where the control cuts it (once)', tg.split(CUT).length === 2);
    fs.writeFileSync(TG, tg.replace(CUT, "if (lines.length) tab.title = lines.join('\\n').slice(0, 9); else tab.removeAttribute('title');"));
    execFileSync(path.join(wt, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
    await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    await evalJs(SETUP_TITLES(false, false)); await settle();
    const k = await evalJs(STRIP); const hk = k.tabs[0] ? await hoverAt(await labelPt(k.tabs[0].id)) : null;
    check(`RED CONTROL: the cut hover text («${hk}») is not the whole title — (g) can go red`, gateOf(k.tabs[0]) && hk === k.tabs[0].text.slice(0, 9) && hk !== k.tabs[0].text, { hk, text: k.tabs[0] && k.tabs[0].text }); }
  console.log('RED CONTROL (n): the program\'s title through setTitle (record 4334\'s (e) form), rebuilt into the scratch bundle ⇒ the tab flips');
  { const TJ = path.join(wt, 'src/lib/terminal.js'); const tj = fs.readFileSync(TJ, 'utf8');
    const LINE = 'if (title) { winInfo.title = title; winInfo.titleSpan.textContent = title; }';
    check('the program\'s title write is spelled where the control plants the (e) form (once)', tj.split(LINE).length === 2);
    fs.writeFileSync(TJ, tj.replace(LINE, 'if (title) globalThis.app.wm.setTitle(winInfo.id, title);'));
    execFileSync(path.join(wt, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
    await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    const t = await termScene(0);
    check(`RED CONTROL: with the (e) form the tab flips to the program's title right after it (label «${t.after && t.after.label}», before «${t.before && t.before.label}») — (n) can go red`, t.formed === true && !!t.after && t.after.label === TERM_NEW, t); }
  console.log('RED CONTROL (081a65f3b): the round\'s found form put back into the scratch tree (the old scroll restored over a bring-in; no owed position) ⇒ (u) and (v) read red');
  { const TG = path.join(wt, 'src/lib/tab-group.js'); let tg = fs.readFileSync(TG, 'utf8');
    const PUT = [['    tabBar._vsOwedScroll = keptScroll;\n', ''], ['      if ((chain._bringSeq || 0) === owedSeq && this._shownKey(chain) === owedShown) this._restoreStripScroll(tabBar, owed);\n', '      this._restoreStripScroll(tabBar, keptScroll);\n']];
    check('the round\'s two cures are spelled where the control puts the found form back (each once)', PUT.every(([a]) => tg.split(a).length === 2));
    for (const [a, b] of PUT) tg = tg.replace(a, b);
    fs.writeFileSync(TG, tg);
    execFileSync(path.join(wt, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
    await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    for (const [k, [scene, formed, ok]] of Object.entries(SCENES2)) {
      const r = await scene();
      check(`RED CONTROL (081a65f3b): (${k}) at the found form reads red — ${fig[k](r)}`, formed(r) && !ok(r), r);
    }
  }
  console.log('RED CONTROL (4337): RECORD 4337\'s form of the strip put back into the scratch tree ⇒ (p), (q), (r), (s), (t) and (l′) read red');
  { const CSSF = path.join(wt, 'public/style.css'); const css = fs.readFileSync(CSSF, 'utf8');
    const C0 = css.indexOf('  /* r13466 (3):'), C1 = C0 < 0 ? -1 : css.indexOf('\n}\n', C0);
    check('the unit\'s CSS is spelled where the control takes it out (once)', C0 > 0 && C1 > C0 && css.split('/* r13466 (3):').length === 2);
    fs.writeFileSync(CSSF, css.slice(0, C0) + css.slice(C1 + 1));
    const TG = path.join(wt, 'src/lib/tab-group.js'); let tg = fs.readFileSync(TG, 'utf8');
    const PUT = [['  _fitStripMarks(tb) {\n', '  _fitStripMarks(tb) { return;\n'], ['  _wireStripScroll(tb, bar) {\n', '  _wireStripScroll(tb, bar) { return;\n'], ['  _restoreStripScroll(bar, kept) {\n', '  _restoreStripScroll(bar, kept) { return;\n'], ['    if (chain._keptShown === key) return;\n', '']];
    check('the unit\'s four writers are spelled where the control puts RECORD 4337\'s form back (each once)', PUT.every(([a]) => tg.split(a).length === 2));
    for (const [a, b] of PUT) tg = tg.replace(a, b);
    fs.writeFileSync(TG, tg);
    execFileSync(path.join(wt, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify', '--log-level=error'], { cwd: wt, stdio: 'ignore' });
    await cdp('Page.navigate', { url: URL }); await sleep(1500); await evalJs(POLL_APP); await sleep(800);
    for (const [k, [scene, formed, ok]] of Object.entries(SCENES)) {
      const r = await scene();
      check(`RED CONTROL (4337): (${k}) at RECORD 4337's form reads red — ${fig[k](r)}`, formed(r) && !ok(r), r);
    }
  }
} catch (e) {
  failed++;
  console.error('  ✗ the suite threw: ' + (e && e.stack || e));
}

console.log(failed ? `FAILED (${failed}; ${passed} passed)` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
