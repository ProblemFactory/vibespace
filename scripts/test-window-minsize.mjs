#!/usr/bin/env node
// A WINDOW'S OWN MINIMUM SIZE (2.369.158, docs/design-desktop-apps.zh.md §7.6; the owner, 2026-09-23,
// GNOME Calculator on the xpra rung with its keypad cut off: "if the inner window has a minimum height,
// the OUTER window's resize must be limited to that height"). Fast, no browser:
//   §1 the PURE rule (src/lib/window-min-size.js): the floor, the drag clamp that keeps the opposite
//      edge fixed, raise-to-min, the window minimum from a content minimum + chrome under the UI scale;
//   §2 the REAL WindowManager methods over a fake DOM (the test-hidden-view-suspend pattern):
//      setMinSize raises an open window and pins the inline min (the terminal's rule: a CSS min that
//      every sizing path honours), the resize DRAG stops at the minimum from every edge — with a
//      PATCHED COPY of window.js carrying the pre-fix drag (`Math.max(320, …)`) as the failing control;
//   §3 wiring pins: the drag and setMinSize use the PURE rule, the phone layout forces min 0
//      !important (the window IS the screen there — the picture scales instead), desktop-app-window
//      turns the view's onMinSize into setMinSize through windowMinForPane.
//   §4 (inc-muhmqvzf-jodk, 2026-09-26 — the owner's Chrome snapped into the right third of a 1×3 grid,
//      its right side cut): a zone / cell / half / range / stored bounds / restored size SMALLER than the
//      window's minimum never hangs past the workspace (#workspace is overflow: clip) — the PURE zoneBox
//      table, the REAL WindowManager paths on the owner's 1450×878 workspace (the right cell, the bottom
//      half both ways, a grid range, stored bounds from a wider screen, the restore from maximize, the
//      default placement at UI 125 %), with a patched copy carrying the pre-fix placement as the control.
//   §4b (r2, the verifier's MAJOR + lows): a box the WINDOW MANAGER kept itself — the px through a minimize, the
//      prevBounds through a maximize — on a workspace that narrowed meanwhile (the sidebar opened): minimize →
//      narrow → restore and maximize → narrow → un-maximize land inside, the captured fractions never hang (the
//      cascade: widen again ⇒ still inside), a capture of a display:none window never writes zeros, stored bounds
//      land on whole px, a workspace-CAPPED raise stays local — a patched copy with the r2 levers pulled back as the
//      control.
//   §5 (lane app-fit-fixed, 2026-10-03 — WeChat's login in a blank window, Inkscape's welcome cut): a window whose app
//      FIXES its size (WindowManager.setFixedSize) takes it exactly, never capped at the workspace, and is not resizable
//      (no drag, no maximize, a zone moves it, never sizes it); null releases it — a patched copy without the lock as
//      the control, wiring pins for the drag's snap branch, the CSS and desktop-app-window.
//   §6 (lane app-window-fit-topleft, B-1f0b — the coordinator's decision on app-fit-fixed's «Larger than the workspace»:
//      the 1000×900 GTK fixture at 2× on an 878 px workspace kept its cascade x): the PURE verdict table
//      (src/lib/desktop-app-placement.js fixedWindowPlacement — fits ⇒ the cascade, taller / wider / both ⇒ the workspace's
//      top-left, wider ⇒ the title bar held to the workspace, the phone layout keeps scale-to-fit), the REAL
//      WindowManager at the lock and at a workspace reflow (this client's, never captured nor announced; the stored place
//      back when it fits again), a call-site census (the lock and the reflow only — never a drag frame), and a patched
//      copy with the verdict's two calls pulled back as the control (x kept, the ✕ past the edge, no re-judge).
// Prerequisite: `npm run build`. Run: node scripts/test-window-minsize.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored } from './scratch.mjs'; // B-92aa r2217: the control's edit is anchored (the unanchored-controls census); scratch.mjs FIRST of the local imports (§113)
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
// The negative controls' patched copies of src/lib/window.js are written
// OUTSIDE the tree (scripts/mutant-copy.mjs: `.mjs`, every relative import
// rewritten to the real file's URL). They used to be un-ignored siblings
// (src/lib/vs-wm-{min,cap}-<pid>.js) — a dirty tree while the suite ran.
const MUTW = mutantCopies('wm-minsize', repo);

const read = (f) => fs.readFileSync(path.join(repo, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!fs.existsSync(path.join(repo, 'src/lib/build-version.js'))) { console.error('  ✗ src/lib/build-version.js missing — run `npm run build` first'); process.exit(1); }

// a fake DOM just wide enough for window.js's import graph and its resize handles
const docListeners = {};
globalThis.document = {
  createElement: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild() {}, append() {}, setAttribute() {}, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }),
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: { appendChild() {}, classList: { add() {}, remove() {}, contains: () => false } }, documentElement: { style: {}, classList: { add() {}, remove() {} } },
  addEventListener: (k, fn) => { (docListeners[k] ||= []).push(fn); }, removeEventListener: (k, fn) => { docListeners[k] = (docListeners[k] || []).filter((f) => f !== fn); },
};
globalThis.window = globalThis;
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.innerWidth = 1600; globalThis.innerHeight = 1000;
globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
Object.defineProperty(globalThis, 'navigator', { value: { language: 'en', userAgent: 'node' }, configurable: true });
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0); globalThis.cancelAnimationFrame = (id) => clearTimeout(id);
globalThis.ResizeObserver = class { observe() {} disconnect() {} };
globalThis.MutationObserver = class { observe() {} disconnect() {} };
const fireDoc = (k, ev) => { for (const fn of [...(docListeners[k] || [])]) fn({ type: k, ...ev }); }; // the DOM always sets event.type (lane-drag-release's end door reads it)

const MS = await import('../src/lib/window-min-size.js');

console.log('§1 the PURE rule (src/lib/window-min-size.js)');
{
  ok(gateOf(same(MS.WINDOW_FLOOR, { w: 320, h: 180 })) && verdictOf(/\.window \{[^}]*min-width: 320px; min-height: 180px;/.test(read('public/style.css'))), 'the floor IS the .window CSS minimum (320×180 — the rule the terminal lives by)');
  ok(gateOf(same(MS.minOf({}), { w: 320, h: 180 })) && gateOf(same(MS.minOf({ minWidth: 100, minHeight: 90 }), { w: 320, h: 180 })) && verdictOf(same(MS.minOf({ minWidth: 402.2, minHeight: 700 }), { w: 403, h: 700 })), 'minOf: a window\'s own minimum, never below the floor, whole px up');
  const min = { w: 400, h: 700 };
  ok(verdictOf(same(MS.clampToMin({ left: 100, top: 50, width: 300, height: 500 }, 'se', min), { left: 100, top: 50, width: 400, height: 700 })), 'an se drag past the minimum stops there (the top-left stays)');
  ok(verdictOf(same(MS.clampToMin({ left: 250, top: 250, width: 250, height: 500 }, 'nw', min), { left: 100, top: 50, width: 400, height: 700 })), 'an nw drag past the minimum: the RIGHT and BOTTOM edges stay where they were (right 500, bottom 750) — the window never slides');
  ok(verdictOf(same(MS.clampToMin({ left: 10, top: 10, width: 800, height: 900 }, 'se', min), { left: 10, top: 10, width: 800, height: 900 })), 'a size above the minimum is untouched');
  ok(gateOf(same(MS.raiseToMin({ width: 380, height: 600 }, min), { width: 400, height: 700, raised: true })) && MS.raiseToMin({ width: 900, height: 800 }, min).raised === false, 'raiseToMin: a restored / open size below the minimum is raised to it');
  ok(verdictOf(same(MS.windowMinForPane({ w: 360, h: 616 }, { w: 2, h: 60 }, 1), { w: 362, h: 676 })), 'windowMinForPane: the app\'s 360×616 pane + the window\'s own chrome (title bar + status strip + borders, 2×60) = 362×676');
  ok(verdictOf(same(MS.windowMinForPane({ w: 360, h: 616 }, { w: 2, h: 60 }, 1.25), { w: 290, h: 541 })), 'under UI scale 1.25 the chrome + pane are VIEWPORT px ⇒ ÷ 1.25 = layout px (290×541; minOf then applies the floor)');
  ok(MS.windowMinForPane(null, { w: 2, h: 60 }, 1) === null && MS.windowMinForPane({ w: 0, h: 10 }, {}, 1) === null, 'no content minimum ⇒ no window minimum of its own');
  // r2 (the verifier: a DPR-1 takeover of a 2x calculator asked for a 742x1299 window on an 815 px workspace)
  ok(gateOf(same(MS.minOf({ minWidth: 742, minHeight: 1299 }, { w: 1356, h: 815 }), { w: 742, h: 815 })) && verdictOf(same(MS.minOf({ minWidth: 742, minHeight: 1299 }, { w: 1356.6, h: 815.4 }), { w: 742, h: 815 })), 'minOf(win, workspace): a minimum TALLER than the workspace is capped at the workspace (whole px down) — the content then scales');
  ok(gateOf(same(MS.minOf({ minWidth: 742, minHeight: 1299 }, { w: 200, h: 100 }), { w: 320, h: 180 })) && gateOf(same(MS.minOf({ minWidth: 742, minHeight: 1299 }), { w: 742, h: 1299 })) && verdictOf(same(MS.minOf({ minWidth: 742, minHeight: 1299 }, { w: 0, h: 0 }), { w: 742, h: 1299 })), '…never below the .window floor (a tiny workspace), and no cap without a laid-out workspace');
  ok(gateOf(same(MS.keepInside({ left: 70, top: 70, width: 742, height: 815 }, { w: 1356, h: 815 }), { left: 70, top: 0, width: 742, height: 815, moved: true })) && MS.keepInside({ left: 10, top: 10, width: 400, height: 300 }, { w: 1356, h: 815 }).moved === false, 'keepInside: a window raised past the workspace edge slides up/left just enough (never resized); one inside is untouched');
}

console.log('§2 the REAL WindowManager methods over a fake DOM');
const mkEl = (w, h, l = 100, t = 100) => {
  const handles = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'].map((dir) => ({ dataset: { dir }, _l: {}, addEventListener(k, fn) { this._l[k] = fn; } }));
  const el = { style: { width: `${w}px`, height: `${h}px`, left: `${l}px`, top: `${t}px` }, handles, querySelectorAll: (sel) => (sel === '.resize-handle' ? handles : []), classList: { add() {}, remove() {}, contains: () => false } };
  for (const [k, v] of [['offsetWidth', 'width'], ['offsetHeight', 'height'], ['offsetLeft', 'left'], ['offsetTop', 'top']]) Object.defineProperty(el, k, { configurable: true, get: () => Math.max(parseFloat(el.style[v]) || 0, k === 'offsetWidth' ? parseFloat(el.style.minWidth) || 0 : k === 'offsetHeight' ? parseFloat(el.style.minHeight) || 0 : -1e9) });
  return el;
};
const mkWm = (WM) => {
  const wm = Object.create(WM.prototype);
  Object.assign(wm, { windows: new Map(), grid: null, workspace: { offsetWidth: 1600, offsetHeight: 1000 }, _hideMq: { matches: false }, _notify() { wm.notified = (wm.notified || 0) + 1; }, _scheduleOverlapUpdate() {}, _captureGridBounds() {}, _syncChainBounds() {} });
  return wm;
};
const drag = async (wm, win, dir, dx, dy) => {
  const h = win.element.handles.find((x) => x.dataset.dir === dir);
  // the handle's door is a POINTER press since lane-drag-release (the drag fed from the handle that captured the pointer —
  // this fake has no capture, so the feed is the document's pointermove / pointerup, the same end rules)
  h._l.pointerdown({ clientX: 500, clientY: 500, button: 0, stopPropagation() {}, preventDefault() {} });
  fireDoc('pointermove', { clientX: 500 + dx, clientY: 500 + dy, altKey: false, buttons: 1 });
  await sleep(5);
  fireDoc('pointerup', {});
  const s = win.element.style;
  return { left: parseFloat(s.left), top: parseFloat(s.top), width: parseFloat(s.width), height: parseFloat(s.height) };
};
const run = async (WM, label) => {
  const wm = mkWm(WM);
  const win = { id: 'w1', element: mkEl(900, 800, 100, 100), onResize() { win.resized = (win.resized || 0) + 1; }, gridBounds: null, _tabChain: null, isMaximized: false };
  wm.windows.set('w1', win);
  wm._setupResize(win);
  if (typeof wm.setMinSize === 'function') wm.setMinSize('w1', { w: 402, h: 700 }); else { win.minWidth = 402; win.minHeight = 700; }
  const se = await drag(wm, win, 'se', -800, -700);
  win.element.style.width = '900px'; win.element.style.height = '800px'; win.element.style.left = '100px'; win.element.style.top = '100px';
  const nw = await drag(wm, win, 'nw', 800, 700);
  return { wm, win, se, nw, label };
};
{
  const { WindowManager } = await import('../src/lib/window.js');
  const A = await run(WindowManager, 'shipped');
  ok(A.win.element.style.minWidth === '402px' && A.win.element.style.minHeight === '700px' && A.win.minWidth === 402 && A.win.minHeight === 700, 'setMinSize pins the minimum on the window (winInfo.minWidth/minHeight) AND as the inline min-width/min-height — the one rule every sizing path honours (snap, grid cells, presets, maximize, layout restore)');
  ok(verdictOf(same(A.se, { left: 100, top: 100, width: 402, height: 700 })), `a resize drag from the SE corner 800 px past it STOPS at the minimum — the cursor overshoots, the window does not (${JSON.stringify(A.se)})`);
  ok(verdictOf(same(A.nw, { left: 598, top: 200, width: 402, height: 700 })), `from the NW corner the right/bottom edges stay put (right 1000, bottom 900) and the size stops at 402×700 (${JSON.stringify(A.nw)})`);
  // an OPEN window below a new minimum is raised now
  const wm = mkWm(WindowManager);
  const w2 = { id: 'w2', element: mkEl(500, 400, 20, 30), onResize() { w2.r = (w2.r || 0) + 1; }, gridBounds: { left: 0, top: 0, width: 0.3, height: 0.4 }, _tabChain: null, isMaximized: false };
  wm.windows.set('w2', w2);
  let captured = 0; wm._captureGridBounds = () => { captured++; };
  wm.setMinSize('w2', { w: 640, h: 700 });
  ok(w2.element.style.width === '640px' && w2.element.style.height === '700px' && w2.element.style.left === '20px' && w2.r === 1 && captured === 1 && wm.notified === 1, 'a new minimum above an OPEN window raises it now (its top-left kept), re-captures its grid bounds and saves the layout');
  wm.setMinSize('w2', { w: 640, h: 700 });
  ok(w2.r === 1 && wm.notified === 1, 'the same minimum again is a no-op (no resize storm from a re-announced constraint)');
  wm.setMinSize('w2', null);
  ok(w2.element.style.minWidth === '' && w2.minWidth === null && verdictOf(same(MS.minOf(w2), MS.WINDOW_FLOOR)), 'null clears the minimum (back to the .window floor)');
  // a MINIMIZED window (display:none ⇒ offset 0) is judged by its inline size, never shrunk to the minimum from a zero reading
  const w4 = { id: 'w4', element: mkEl(900, 800, 0, 0), onResize() { w4.r = 1; }, gridBounds: null, _tabChain: null, isMaximized: false, isMinimized: true };
  Object.defineProperty(w4.element, 'offsetWidth', { get: () => 0 }); Object.defineProperty(w4.element, 'offsetHeight', { get: () => 0 });
  wm.windows.set('w4', w4);
  wm.setMinSize('w4', { w: 402, h: 700 });
  ok(w4.element.style.width === '900px' && w4.element.style.height === '800px' && !w4.r, 'a minimized window (offset 0) keeps its 900×800 — a zero measurement never "raises" (shrinks) it');
  // r2: a minimum the WORKSPACE cannot hold is capped at it — the window fills the workspace height, slid up, and the drag stops there
  const wmW = mkWm(WindowManager); wmW.workspace = { offsetWidth: 1356, offsetHeight: 815 };
  const w5 = { id: 'w5', element: mkEl(900, 600, 70, 70), onResize() {}, gridBounds: null, _tabChain: null, isMaximized: false };
  wmW.windows.set('w5', w5); wmW._setupResize(w5);
  wmW.setMinSize('w5', { w: 742, h: 1299 });
  const s5 = w5.element.style;
  ok(w5.minHeight === 1299 && s5.minHeight === '815px' && s5.minWidth === '742px' && s5.height === '815px' && s5.top === '0px' && s5.width === '900px', `a DPR-1 takeover of a 2x app (minimum 742×1299 on an 815 px workspace): the window's minimum is CAPPED at the workspace (${s5.minWidth} × ${s5.minHeight}) and the window raised to ${s5.width} × ${s5.height} at top ${s5.top} — on screen, never hanging past it (the app's own minimum stays on the record: ${w5.minWidth}×${w5.minHeight})`);
  const d5 = await drag(wmW, w5, 'se', -900, -900);
  ok(d5.width === 742 && d5.height === 815, `…the drag stops at the capped minimum (${d5.width}×${d5.height})`, d5);
  wmW.workspace = { offsetWidth: 1600, offsetHeight: 1400 };
  wmW._reflowWindows();
  ok(s5.minHeight === '1299px' && s5.height === '1299px', `a workspace that grows (the browser window, a monitor) gives the full minimum back on the reflow (${s5.minHeight}, height ${s5.height})`);
  const wmP = mkWm(WindowManager); wmP._hideMq = { matches: true };
  const w3 = { id: 'w3', element: mkEl(390, 700, 0, 0), onResize() { w3.r = 1; }, gridBounds: null, _tabChain: null, isMaximized: false };
  wmP.windows.set('w3', w3);
  wmP.setMinSize('w3', { w: 402, h: 900 });
  ok(w3.element.style.width === '390px' && !w3.r, 'on the ≤768 px phone layout nothing is raised (the window IS the screen; the view scales the picture instead)');

  // CONTROL: a patched copy of window.js with the pre-fix drag (the .window floor only)
  const src = read('src/lib/window.js');
  const lines = [
    ["          if (dir.includes('e')) newW = Math.max(min.w, sW + dx);", "          if (dir.includes('e')) newW = Math.max(320, sW + dx);"],
    ["          if (dir.includes('w')) { newW = Math.max(min.w, sW - dx); newL = sL + sW - newW; }", "          if (dir.includes('w')) { newW = Math.max(320, sW - dx); newL = sL + sW - newW; }"],
    ["          if (dir.includes('s')) newH = Math.max(min.h, sH + dy);", "          if (dir.includes('s')) newH = Math.max(180, sH + dy);"],
    ["          if (dir.includes('n')) { newH = Math.max(min.h, sH - dy); newT = sT + sH - newH; }", "          if (dir.includes('n')) { newH = Math.max(180, sH - dy); newT = sT + sH - newH; }"],
    ["          ({ left: newL, top: newT, width: newW, height: newH } = clampToMin({ left: newL, top: newT, width: newW, height: newH }, dir, min)); // a grid snap never takes it below", ''],
  ];
  const hits = lines.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(hits.every((n) => n === 1)), `the drag's minimum is spelled once per edge in window.js (the control patches exactly those lines: ${hits.join(', ')})`);
  let mut = src; for (const [from, to] of lines) mut = mut.replace(from, to);
  const mutFile = MUTW.write('src/lib/window.js', mut, 'min');
  try {
    const M = await run((await import(mutFile)).WindowManager, 'pre-fix');
    ok(M.se.height < 700 && M.se.width < 402, `CONTROL: the pre-fix drag takes the calculator's window to ${M.se.width}×${M.se.height} — below its 402×700 minimum (CSS would hold the box; the drag itself never stopped)`, M.se);
  } finally { /* MUTW's scratch dir is removed at exit */ }
  // CONTROL (r2): the uncapped minimum — the shipped-then-refuted r1 spelling — puts the window past the workspace
  const capLine = '  _ownMinOf(win) { return minOf(win, this._workspaceBox()); }';
  ok(src.split(capLine).length === 2, 'the workspace cap is spelled once in window.js (the control patches exactly it)');
  const capFile = MUTW.write('src/lib/window.js', editAnchor(src, capLine, '  _ownMinOf(win) { return minOf(win); } // pre-fix CONTROL', "src/lib/window.js"), 'cap');
  try {
    const WC = (await import(capFile)).WindowManager;
    const wmC = mkWm(WC); wmC.workspace = { offsetWidth: 1356, offsetHeight: 815 };
    const wc = { id: 'wc', element: mkEl(900, 600, 70, 70), onResize() {}, gridBounds: null, _tabChain: null, isMaximized: false };
    wmC.windows.set('wc', wc);
    wmC.setMinSize('wc', { w: 742, h: 1299 });
    ok(wc.element.style.minHeight === '1299px' && parseFloat(wc.element.style.top) + parseFloat(wc.element.style.height) > 815, `CONTROL: uncapped, the same minimum makes a ${wc.element.style.height} window at top ${wc.element.style.top} on an 815 px workspace — the keypad off-screen, and no size smaller possible (the verifier's p2-B)`, wc.element.style);
  } finally { /* MUTW's scratch dir is removed at exit */ }
}

console.log('§3 wiring pins');
{
  const wj = read('src/lib/window.js'), css = read('public/style.css'), daw = read('src/lib/desktop-app-window.js'), xv = read('src/lib/xpra-view.js');
  ok(gateOf(/import \{ minOf, clampToMin, raiseToMin, keepInside, zoneBox, wholePx, frameBox \} from '\.\/window-min-size\.js';/.test(wj)) && gateOf(/const min = this\._ownMinOf\(win\);/.test(wj)) && verdictOf(/clampToMin\(\{ left: newL, top: newT, width: newW, height: newH \}, dir, min\)/.test(wj)), 'window.js\'s resize drag reads the window\'s minimum through the PURE rule and clamps AFTER the grid snap');
  ok(!/Math\.max\(320, new[WH]\)|Math\.max\(180, new[WH]\)/.test(wj), 'no second spelling of the floor in the drag (the old `Math.max(320, newW)` is gone)');
  ok(verdictOf(/@media \(max-width: 768px\), \(pointer: coarse\) and \(max-width: 1023px\)[\s\S]*?\.window \{[^}]*min-width: 0 !important; min-height: 0 !important;/.test(css)), 'the phone layout forces min 0 !important (an inline minimum would push the full-screen window off the phone)');
  ok(gateOf(/app\.wm\.setMinSize\(winInfo\.id, min\)/.test(daw)) && gateOf(/windowMinForPane\(minPane, \{ w: er\.width - pr\.width, h: er\.height - pr\.height \}, uiScale\(\)\)/.test(daw)) && verdictOf(/onMinSize: applyMinSize/.test(daw)), 'desktop-app-window turns the view\'s onMinSize into setMinSize: pane + the window\'s own chrome (viewport rects) under the UI scale');
  ok(verdictOf(/if \(win\.minWidth \|\| win\.minHeight\) this\._applyOwnMin\(win\);/.test(wj)), 'WIRING PIN (r2): the workspace-resize reflow re-applies every own minimum (the cap follows the workspace)');
  ok(gateOf(/new ResizeObserver\(scheduleMin\)/.test(daw)) && gateOf(/minRo\?\.observe\(winInfo\.element\); minRo\?\.observe\(winInfo\.titleBar\);/.test(daw)) && gateOf(/for \(const el of \[view\.bar, view\.pane\]\) if \(el && minRo\) minRo\.observe\(el\);/.test(daw)) && gateOf(/window\.addEventListener\('vs:ui-scale', scheduleMin, \{ signal: winInfo\._listenerCtl\?\.signal \}\)/.test(daw)) && !/minTries/.test(daw), 'WIRING PIN (r2): the window minimum is RE-MEASURED when the chrome resizes (title bar, status strip), when the window is laid out again (a hidden tab / desktop / minimize — the bounded 20 s retry `minTries` is gone) and when the UI scale changes');
  ok(gateOf(/const changed = _uiScaleVal !== s;/.test(read('src/lib/utils.js'))) && verdictOf(/if \(changed\) \{ try \{ window\.dispatchEvent\(new CustomEvent\('vs:ui-scale'/.test(read('src/lib/utils.js'))), 'WIRING PIN (r2): applyUiPrefs announces a UI-scale CHANGE (`vs:ui-scale`) — the one place the scale is applied');
  ok(gateOf(/onMinSize\?\.\(m \? \{ \.\.\.m \} : null\)/.test(xv)) && verdictOf(/minPaneCss\(constraints, drawRatio\)/.test(xv)), 'the xpra view computes the minimum pane from the main window\'s constraints and the ratio');
}

console.log('§4 a zone smaller than the minimum never hangs past the workspace (inc-muhmqvzf-jodk)');
{
  // ── the PURE rule ──
  const WS = { w: 1450, h: 878 }, CHROME_MIN = { w: 502, h: 154 };
  const zb = (z, m, ws, g) => { const r = MS.zoneBox(z, m, ws, g); return { left: r.left, top: r.top, width: r.width, height: r.height, moved: r.moved, raised: r.raised }; };
  ok(verdictOf(same(zb({ left: 968, top: 4, width: 478, height: 870 }, CHROME_MIN, WS, 4), { left: 944, top: 4, width: 502, height: 870, moved: true, raised: true })), 'zoneBox: the owner\'s right third of a 1×3 grid on a 1450 px workspace (478 px cell, 502 px minimum) — raised to 502 and slid left to end at the cell\'s edge (944 + 502 = 1446, the 4 px gutter kept), never 968 + 502 = 1470');
  ok(verdictOf(same(zb({ left: 4, top: 4, width: 478, height: 870 }, CHROME_MIN, WS, 4), { left: 4, top: 4, width: 502, height: 870, moved: false, raised: true })), '…the FIRST cell grows into its neighbour and stays where it is (the overlap the law always allowed)');
  ok(verdictOf(same(zb({ left: 4, top: 441, width: 1442, height: 433 }, { w: 362, h: 618 }, WS, 4), { left: 4, top: 256, width: 1442, height: 618, moved: true, raised: true })), 'zoneBox: the calculator\'s bottom half (433 px zone, 618 px minimum) slides UP to end at 874, never 441 + 618 = 1059');
  ok(verdictOf(same(zb({ left: 200, top: 100, width: 600, height: 400 }, CHROME_MIN, WS, 4), { left: 200, top: 100, width: 600, height: 400, moved: false, raised: false })), 'a zone above the minimum is untouched');
  ok(gateOf(same(zb({ left: 1305, top: 88, width: 435, height: 263 }, { w: 320, h: 180 }, WS, 4), { left: 1305, top: 88, width: 435, height: 263, moved: false, raised: false })) && verdictOf(same(zb({ left: 1305, top: 88, width: 435, height: 263 }, CHROME_MIN, WS, 4), { left: 1238, top: 88, width: 502, height: 263, moved: true, raised: true })), 'a zone the PERSON left hanging off the edge: never moved without a raised minimum, and with one it keeps ITS right edge (1740) — the minimum never adds a crop');
  ok(gateOf(same(zb({ left: 100, top: 0, width: 300, height: 100 }, { w: 1600, h: 100 }, WS, 4), { left: 0, top: 0, width: 1600, height: 100, moved: true, raised: true })) && verdictOf(same(zb({ left: -50, top: 0, width: 400, height: 100 }, { w: 600, h: 100 }, WS, 4), { left: -50, top: 0, width: 600, height: 100, moved: false, raised: true })), 'never slid past the workspace\'s own left edge (a box wider than the room stops at 0); a zone already left of it is not pushed further');
  ok(verdictOf(same(zb({ left: 968, top: 4, width: 478, height: 870 }, CHROME_MIN, null, 4), { left: 968, top: 4, width: 502, height: 870, moved: false, raised: true })), 'no laid-out workspace ⇒ the raised size, no slide');

  // ── the REAL WindowManager paths, the owner's workspace (1450×878 layout px: a 1920 px viewport, the sidebar at 470) ──
  const pathsOn = async (WM) => {
    const wm = mkWm(WM); wm.workspace = { offsetWidth: 1450, offsetHeight: 878 };
    // the element as CSS lays it out: never below its inline min NOR the .window floor (320×180 — every window's minimum)
    const mkElFloor = (w, h, l, t) => { const el = mkEl(w, h, l, t); Object.defineProperty(el, 'offsetWidth', { configurable: true, get: () => Math.max(parseFloat(el.style.width) || 0, parseFloat(el.style.minWidth) || 0, MS.WINDOW_FLOOR.w) }); Object.defineProperty(el, 'offsetHeight', { configurable: true, get: () => Math.max(parseFloat(el.style.height) || 0, parseFloat(el.style.minHeight) || 0, MS.WINDOW_FLOOR.h) }); return el; };
    const mk = (id, min, w = 900, h = 620) => { const win = { id, element: mkElFloor(w, h, 70, 70), onResize() {}, gridBounds: null, _tabChain: null, isMaximized: false }; wm.windows.set(id, win); if (min) wm.setMinSize(id, min); return win; };
    const box = (win) => { const e = win.element; return { l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight, w: e.offsetWidth, h: e.offsetHeight }; };
    const out = {};
    const chrome = mk('chrome', CHROME_MIN);
    wm.grid = { rows: 1, cols: 3 };
    wm._positionToCell(chrome, 2, false); out.cell = box(chrome);
    wm._positionToCell(chrome, 0, false); out.cell0 = box(chrome);
    const calc = mk('calc', { w: 362, h: 618 });
    wm._applySnap('calc', 'bottom'); out.snapBottom = box(calc);
    wm.snapToHalf('calc', 'bottom'); out.halfBottom = box(calc);
    wm.grid = { rows: 2, cols: 2 };
    wm._snapToGridRange('calc', 2, 3); out.range = box(calc);
    wm._positionToCell(calc, 3, false); out.cell22 = box(calc);
    // stored bounds of the right third captured on a 1876 px workspace (no sidebar), applied on the owner's 1450 px one
    chrome.gridBounds = { left: 0.6674, top: 0.0046, width: 0.3305, height: 0.9909 };
    wm._applyGridBounds(chrome); out.bounds = box(chrome);
    wm._reflowWindows(); out.reflow = box(chrome);
    // the restore from maximize of a bottom half the pre-fix code stored
    calc.isMaximized = true; calc.prevBounds = { left: '4px', top: '441px', width: '1442px', height: '433px' };
    wm.toggleMaximize('calc'); out.restore = box(calc); out.restoreMax = calc.isMaximized;
    // a terminal (the .window floor only) in the last column of a 1×6 grid: 237 px cells, the 320 px floor
    const term = mk('term', null, 600, 400);
    wm.grid = { rows: 1, cols: 6 };
    wm._positionToCell(term, 5, false); out.floor6 = box(term);
    // the default placement at UI 125 % (a 963 px viewport ⇒ a 685.6 layout px workspace, offsetHeight 686) for a 900×620 desktop app
    const wmU = mkWm(WM); wmU.workspace = { offsetWidth: 1536, offsetHeight: 686 }; wmU.windowCounter = 1;
    out.def = wmU._defaultPlacement(900, 620);
    wmU.windowCounter = 7; out.def7 = wmU._defaultPlacement(900, 620);
    const wmT = mkWm(WM); wmT.workspace = { offsetWidth: 600, offsetHeight: 400 }; wmT.windowCounter = 1;
    out.defTiny = wmT._defaultPlacement(700, 500);
    // the phone layout: the window IS the screen, the zone as given
    const wmP = mkWm(WM); wmP.workspace = { offsetWidth: 390, offsetHeight: 700 }; wmP._hideMq = { matches: true };
    const ph = { id: 'ph', element: mkEl(390, 700, 0, 0), onResize() {}, gridBounds: null, _tabChain: null, isMaximized: false }; wmP.windows.set('ph', ph); ph.minWidth = 502;
    out.phone = wmP._placeWindow(ph, { left: 0, top: 0, width: 390, height: 700 }, 4);
    return out;
  };
  const inside = (b) => b.l >= 0 && b.t >= 0 && b.r <= 1450 + 1e-6 && b.b <= 878 + 1e-6;
  const { WindowManager } = await import('../src/lib/window.js');
  const A = await pathsOn(WindowManager);
  await sleep(300); // the snap paths' own 220 ms timers
  ok(gateOf(inside(A.cell)) && A.cell.l === 944 && A.cell.w === 502 && A.cell.r === 1446, `THE OWNER'S CASE: Chrome (minimum 502) snapped into the right cell of a 1×3 grid on a 1450 px workspace ends at ${A.cell.r} ≤ 1450 (left ${A.cell.l}, the pre-fix 968 hung 20 px past the edge)`, A.cell);
  ok(A.cell0.l === 4 && A.cell0.w === 502, `the first cell: the window stays at 4 and overlaps its neighbour (${A.cell0.l} + ${A.cell0.w})`, A.cell0);
  ok(gateOf(inside(A.snapBottom)) && A.snapBottom.t === 256 && A.snapBottom.h === 618, `the calculator (minimum 618 high) dragged to the BOTTOM snap zone ends at ${A.snapBottom.b} ≤ 878 (top ${A.snapBottom.t}; pre-fix 441 + 618 = 1059)`, A.snapBottom);
  ok(gateOf(inside(A.halfBottom)) && A.halfBottom.t === 256, `…snapToHalf('bottom') (command mode) the same (${A.halfBottom.t}–${A.halfBottom.b})`, A.halfBottom);
  ok(gateOf(inside(A.range)) && verdictOf(inside(A.cell22)), `…a shift-drag grid RANGE (the bottom row of 2×2, ${A.range.t}–${A.range.b}) and the bottom-right cell of 2×2 (${A.cell22.l},${A.cell22.t}–${A.cell22.r},${A.cell22.b}) the same`, { range: A.range, cell22: A.cell22 });
  ok(gateOf(inside(A.bounds)) && gateOf(inside(A.reflow)) && A.bounds.w === 502, `stored bounds of the right third from a 1876 px workspace applied on the 1450 px one (layout restore / sync / the sidebar opening — _applyGridBounds) end at ${A.bounds.r.toFixed(1)} ≤ 1450, and the workspace reflow keeps it there (${A.reflow.r.toFixed(1)})`, { bounds: A.bounds, reflow: A.reflow });
  ok(gateOf(inside(A.restore)) && A.restoreMax === false, `the restore from maximize of a stored bottom half (4,441 1442×433) lands inside (${A.restore.t}–${A.restore.b})`, A.restore);
  ok(gateOf(inside(A.floor6)) && A.floor6.w === 320, `a terminal (the .window floor 320) in the last cell of a 1×6 grid (237 px) ends at ${A.floor6.r.toFixed(1)} ≤ 1450 — the rule is every window's, not the desktop app's`, A.floor6);
  ok(gateOf(same(A.def, { left: 70, top: 66, width: 900, height: 620 })) && gateOf(same(A.def7, { left: 250, top: 66, width: 900, height: 620 })) && verdictOf(same(A.defTiny, { left: 0, top: 0, width: 600, height: 400 })), `the DEFAULT placement at UI 125 % (a 686 px workspace): the cascade's 70 + 620 slides up to ${A.def.top} (pre-fix 4 px hung past the bottom); a tiny workspace caps the size`, { def: A.def, def7: A.def7, tiny: A.defTiny });
  ok(verdictOf(same({ ...A.phone }, { left: 0, top: 0, width: 390, height: 700 })), 'the ≤768 px phone layout takes the zone as given (the window IS the screen; the picture scales)');

  // CONTROL: a patched copy of window.js with the pre-fix placement — the zone written as given, the cascade as it falls
  const src = read('src/lib/window.js');
  const levers = [
    ['    const box = ws && !this._mobileLayout() ? zoneBox(zone, this._ownMinOf(win), ws, gap) : { ...zone };', '    const box = { ...zone }; // pre-fix CONTROL: the zone as given'],
    ['    if (!ws) return box;', '    return box; // pre-fix CONTROL: the cascade as it falls'],
  ];
  const hits = levers.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(hits.every((n) => n === 1)), `CONTROL: each placement lever is spelled exactly once in window.js (${hits.join(', ')})`);
  let mut = src; for (const [from, to] of levers) mut = mut.replace(from, to);
  const f = MUTW.write('src/lib/window.js', mut, 'place');
  const C = await pathsOn((await import(f)).WindowManager);
  await sleep(300);
  ok(C.cell.r > 1450 && C.snapBottom.b > 878 && C.halfBottom.b > 878 && C.range.b > 878 && C.bounds.r > 1450 && C.restore.b > 878 && C.floor6.r > 1450 && C.def.top + C.def.height > 686, `CONTROL: with the pre-fix placement the same acts hang past the workspace — the right cell to ${C.cell.r} (the owner's 20 px), the bottom half to ${C.snapBottom.b}, the range to ${C.range.b}, stored bounds to ${C.bounds.r.toFixed(1)}, the restore to ${C.restore.b}, the 1×6 terminal to ${C.floor6.r.toFixed(1)}, the default to ${C.def.top + C.def.height}`, C);

  // WIRING: every path that puts a window into a zone goes through the ONE placement (a new path writing the zone itself is the bug again)
  const body = (name) => { const i = src.indexOf(`\n  ${name}(`); if (i < 0) return ''; const j = src.indexOf('\n  }\n', i); return src.slice(i, j); };
  const through = ['_applyGridBounds', '_applySnap', 'snapToHalf', '_snapToGridRange', '_positionToCell'];
  const bad = ['_glideTo', ...through].filter((n) => !(n === '_glideTo' ? /this\._placeWindow\(win, / : /this\.(?:_placeWindow|_glideTo)\(win, /).test(body(n)) || /style\.(width|height|left|top)\s*=/.test(body(n)));
  ok(!bad.length, `WIRING: ${through.join(', ')} place through _placeWindow (a snap by way of _glideTo) and write no left/top/width/height of their own${bad.length ? ` — not: ${bad.join(', ')}` : ''}`);
  ok(gateOf(/this\._placeWindow\(win, box, 4\)/.test(body('toggleMaximize'))) && verdictOf(/if \(x === undefined\) \(\{ left: x, top: y, width, height \} = place\?\.gridBounds \? \{ left: 0, top: 0, width, height \} : this\._defaultPlacement\(width, height\)\);/.test(src)), 'WIRING: the restore from maximize places through _placeWindow; createWindow takes the default placement from _defaultPlacement');
}

console.log('§4b r2 — a box the window manager kept ITSELF, on a workspace that changed meanwhile (inc-muhmqvzf-jodk r2)');
{
  // ── the PURE rules ──
  ok(gateOf(same(MS.wholePx({ left: 727.03, top: 4.0388, width: 778.94, height: 870.01 }), { left: 727, top: 4, width: 779, height: 870 })) && verdictOf(same(MS.wholePx({ left: 967.73, top: 4.04, width: 479.2, height: 870.0 }), { left: 968, top: 4, width: 479, height: 870 })), 'wholePx: the EDGES on whole layout px (727.03 + 778.94 = 1505.97 ⇒ 727 … 1506, width 779) — the sizes follow the edges, never rounded apart');
  ok(verdictOf(same(MS.rescaleBox({ left: 1252, top: 4, width: 620, height: 870 }, { w: 1876, h: 878 }, { w: 1450, h: 878 }), { left: 968, top: 4, width: 479, height: 870 })), 'rescaleBox: the right third of a 1876 px workspace carried to a 1450 px one = the same fractions (968 … 1447), where the reflow puts a visible twin');
  const B0 = { left: 1252, top: 4, width: 620, height: 870 };
  ok(MS.rescaleBox(B0, { w: 1876, h: 878 }, { w: 1876, h: 878 }) === B0 && MS.rescaleBox(B0, undefined, { w: 1450, h: 878 }) === B0 && MS.rescaleBox(B0, { w: 1876, h: 878 }, null) === B0 && MS.rescaleBox(B0, { w: 0, h: 0 }, { w: 1450, h: 878 }) === B0, 'rescaleBox: the same workspace, an older record without one, or none laid out ⇒ the box exactly as stored');

  // ── the REAL WindowManager flows (the verifier's recipe): the sidebar closed ⇒ a 1876 px workspace, the sidebar at
  //    470 open ⇒ 1450; Chrome's minimum 502; the element as CSS lays it out (display:none measures 0 — a real
  //    minimized window — a % size is of the workspace, integer offsets, never below its min / the .window floor) ──
  const WIDE = { w: 1876, h: 878 }, NARROW = { w: 1450, h: 878 };
  const flowsOn = async (WM) => {
    const fresh = () => {
      const wm = mkWm(WM); delete wm._captureGridBounds; // the REAL capture — what it persists IS the cascade
      wm.focusWindow = () => {};
      wm.workspace = { offsetWidth: WIDE.w, offsetHeight: WIDE.h };
      return wm;
    };
    const setWs = (wm, b) => { wm.workspace.offsetWidth = b.w; wm.workspace.offsetHeight = b.h; };
    const mkLaid = (wm, w, h, l, t) => {
      const el = mkEl(w, h, l, t), shown = () => el.style.display !== 'none';
      const len = (v, of) => (/%$/.test(String(v)) ? (parseFloat(v) / 100) * of : parseFloat(v) || 0);
      const def = (k, fn) => Object.defineProperty(el, k, { configurable: true, get: () => (shown() ? Math.round(fn()) : 0) });
      def('offsetLeft', () => len(el.style.left, wm.workspace.offsetWidth)); def('offsetTop', () => len(el.style.top, wm.workspace.offsetHeight));
      def('offsetWidth', () => Math.max(len(el.style.width, wm.workspace.offsetWidth), parseFloat(el.style.minWidth) || 0, MS.WINDOW_FLOOR.w));
      def('offsetHeight', () => Math.max(len(el.style.height, wm.workspace.offsetHeight), parseFloat(el.style.minHeight) || 0, MS.WINDOW_FLOOR.h));
      return el;
    };
    const mkWin = (wm, id) => { const win = { id, element: mkLaid(wm, 900, 620, 70, 70), onResize() { win.resized = (win.resized || 0) + 1; }, gridBounds: null, _tabChain: null, isMaximized: false, isMinimized: false }; wm.windows.set(id, win); wm.setMinSize(id, { w: 502, h: 154 }); return win; };
    const box = (win) => { const e = win.element; return { l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight, w: e.offsetWidth }; };
    const intoRightThird = (wm, win) => { wm.grid = { rows: 1, cols: 3 }; wm._positionToCell(win, 2, false); wm._captureGridBounds(win); }; // the drop + its capture
    const out = {};
    { // (a) minimize → the sidebar opens → restore
      const wm = fresh(), a = mkWin(wm, 'a');
      intoRightThird(wm, a); out.aWide = box(a);
      wm.minimize('a');
      const r0 = a.resized || 0;
      setWs(wm, NARROW); wm._reflowWindows();
      out.aHiddenResized = (a.resized || 0) - r0; out.aHiddenStyle = [a.element.style.left, a.element.style.width];
      wm._captureGridBounds(a); out.aHiddenBounds = { ...a.gridBounds }; // a capture while display:none (the autosave's, a snap timer's)
      wm.restore('a'); await sleep(80); // + restore's own capture
      out.aRestored = box(a); out.aBounds = { ...a.gridBounds };
      setWs(wm, WIDE); wm._reflowWindows(); out.aWiden = box(a);
      setWs(wm, NARROW); wm._reflowWindows(); out.aNarrow = box(a);
    }
    { // (b) maximize → the sidebar opens → un-maximize
      const wm = fresh(), b = mkWin(wm, 'b');
      intoRightThird(wm, b);
      wm.toggleMaximize('b'); await sleep(80);
      setWs(wm, NARROW); wm._reflowWindows();
      out.bMax = box(b);
      wm.toggleMaximize('b'); await sleep(80);
      out.bRestored = box(b); out.bBounds = { ...b.gridBounds };
      setWs(wm, WIDE); wm._reflowWindows(); out.bWiden = box(b);
      setWs(wm, NARROW); wm._reflowWindows(); out.bNarrow = box(b);
      // …and a maximize with NO workspace change restores the stored px exactly (the rescale is only for a change)
      const c = mkWin(wm, 'c'); intoRightThird(wm, c); out.cBefore = box(c);
      wm.toggleMaximize('c'); await sleep(80); wm.toggleMaximize('c'); await sleep(80); out.cAfter = box(c);
    }
    { // low: stored bounds land on whole layout px (the verifier's phone → desktop round trip wrote 727.03 / 778.94)
      const wm = fresh(), d = mkWin(wm, 'd'); setWs(wm, NARROW);
      d.gridBounds = { left: 0.5014, top: 0.0046, width: 0.5372, height: 0.9909 }; wm._applyGridBounds(d);
      out.whole = [d.element.style.left, d.element.style.top, d.element.style.width, d.element.style.height];
    }
    { // low: a raise by a workspace-CAPPED minimum (a 1280×800 client taking the seat of a 2× calculator: minimum
      //      722×1234 on an 810×715 workspace) stays this client's — the shared grid bounds untouched, nothing announced
      const wm = fresh(); wm.workspace = { offsetWidth: 810, offsetHeight: 715 };
      const e = { id: 'e', element: mkLaid(wm, 805, 503, 4, 100), onResize() {}, gridBounds: { left: 0.0049, top: 0.1399, width: 0.9938, height: 0.7035 }, _tabChain: null, isMaximized: false, isMinimized: false };
      wm.windows.set('e', e); const g0 = { ...e.gridBounds }, n0 = wm.notified || 0;
      wm.setMinSize('e', { w: 722, h: 1234 });
      out.capped = { h: e.element.style.height, top: e.element.style.top, boundsKept: same(e.gridBounds, g0), notified: (wm.notified || 0) - n0 };
      const wm2 = fresh(); wm2.workspace = { offsetWidth: 1600, offsetHeight: 1400 };
      const f = { id: 'f', element: mkLaid(wm2, 805, 503, 4, 100), onResize() {}, gridBounds: { left: 0.0025, top: 0.0714, width: 0.5031, height: 0.3593 }, _tabChain: null, isMaximized: false, isMinimized: false };
      wm2.windows.set('f', f); const f0 = { ...f.gridBounds };
      wm2.setMinSize('f', { w: 722, h: 1234 });
      out.uncapped = { h: f.element.style.height, recaptured: !same(f.gridBounds, f0), notified: wm2.notified || 0 };
    }
    return out;
  };
  const inside = (b, ws) => b.l >= 0 && b.t >= 0 && b.r <= ws.w && b.b <= ws.h;
  const past = (b, ws) => Math.max(0, b.r - ws.w);
  const fracOk = (g) => g && g.left + g.width <= 1 + 1e-9 && g.top + g.height <= 1 + 1e-9 && g.width > 0;
  const { WindowManager } = await import('../src/lib/window.js');
  const A = await flowsOn(WindowManager);
  console.log(`    (a) right third on 1876: ${JSON.stringify(A.aWide)} → minimized, 1450 → restored ${JSON.stringify(A.aRestored)} bounds ${JSON.stringify(A.aBounds)} → 1876 ${JSON.stringify(A.aWiden)} → 1450 ${JSON.stringify(A.aNarrow)}`);
  console.log(`    (b) right third on 1876 → maximized, 1450 → un-maximized ${JSON.stringify(A.bRestored)} bounds ${JSON.stringify(A.bBounds)} → 1876 ${JSON.stringify(A.bWiden)} → 1450 ${JSON.stringify(A.bNarrow)}`);
  ok(gateOf(inside(A.aWide, WIDE)) && A.aWide.l === 1252 && A.aWide.w === 620, `(a) the drop: Chrome in the right third of 1×3 with the sidebar CLOSED (1876 px) — ${A.aWide.l} + ${A.aWide.w}`, A.aWide);
  ok(verdictOf(inside(A.aRestored, NARROW)), `(a) THE VERIFIER'S FLOW: minimize → the sidebar opens (1450 px) → restore lands INSIDE (${A.aRestored.l}–${A.aRestored.r}, ${past(A.aRestored, NARROW)} CSS px past; pre-fix 1252–1872 = 422 past ⇒ 844 device px at DPR 2)`, A.aRestored);
  ok(verdictOf(fracOk(A.aBounds)), `(a) …and restore's capture persists fractions INSIDE the workspace (left ${A.aBounds.left} + width ${A.aBounds.width} ≤ 1; pre-fix 0.8634 + 0.4276)`, A.aBounds);
  ok(gateOf(inside(A.aWiden, WIDE)) && verdictOf(inside(A.aNarrow, NARROW)), `(a) THE CASCADE: the sidebar closed again (1876) ⇒ ${A.aWiden.l}–${A.aWiden.r}, opened again (1450) ⇒ ${A.aNarrow.l}–${A.aNarrow.r} — inside both times`, { widen: A.aWiden, narrow: A.aNarrow });
  ok(A.aHiddenResized === 0 && A.aHiddenStyle[0] === '945px' && A.aHiddenStyle[1] === '502px', `(a) the reflow PLACES the minimized window (its inline box ${A.aHiddenStyle.join(' / ')} while display:none) and tells its view nothing until the restore (onResize ×${A.aHiddenResized} while hidden)`, { hiddenResized: A.aHiddenResized, style: A.aHiddenStyle });
  ok(gateOf(fracOk(A.aHiddenBounds)) && A.aHiddenBounds.width > 0.3 && A.aHiddenBounds.left > 0.6, `(a) a capture of the display:none window reads its inline px, never zeros (${JSON.stringify(A.aHiddenBounds)}; pre-fix {0,0,0,0} — the autosave's first capture of a minimized window, a snap's 220 ms capture after a quick minimize)`, A.aHiddenBounds);
  ok(verdictOf(inside(A.bRestored, NARROW)), `(b) THE VERIFIER'S FLOW: maximize → the sidebar opens (1450 px) → un-maximize lands INSIDE (${A.bRestored.l}–${A.bRestored.r}, ${past(A.bRestored, NARROW)} CSS px past; pre-fix the stale prevBounds 1252–1872 = 422 past)`, A.bRestored);
  ok(A.bRestored.l === A.aRestored.l && A.bRestored.w === A.aRestored.w, `(b) …exactly where the minimized twin and a visible window's reflow land (${A.bRestored.l} + ${A.bRestored.w}) — the box carried as fractions, then the ONE placement`, { a: A.aRestored, b: A.bRestored });
  ok(gateOf(fracOk(A.bBounds)) && gateOf(inside(A.bWiden, WIDE)) && verdictOf(inside(A.bNarrow, NARROW)), `(b) THE CASCADE: the captured fractions stay inside (${A.bBounds.left} + ${A.bBounds.width}; pre-fix 0.8634 + 0.4276) and the sidebar closing / opening again keeps the window inside (${A.bWiden.l}–${A.bWiden.r} on 1876, ${A.bNarrow.l}–${A.bNarrow.r} on 1450)`, { bounds: A.bBounds, widen: A.bWiden, narrow: A.bNarrow });
  ok(verdictOf(same(A.cBefore, A.cAfter)), `(b) a maximize with NO workspace change restores the stored px exactly (${JSON.stringify(A.cAfter)})`, { before: A.cBefore, after: A.cAfter });
  ok(verdictOf(A.whole.every((v) => /^\d+px$/.test(v))), `low: stored bounds on a 1450 px workspace land on WHOLE layout px (${A.whole.join(' ')}; pre-fix 727.03px-class fractions)`, A.whole);
  ok(A.capped.h === '715px' && A.capped.top === '0px' && gateOf(A.capped.boundsKept) && A.capped.notified === 0, `low: a raise by a workspace-CAPPED minimum stays this client's — raised to ${A.capped.h} at top ${A.capped.top}, the shared grid bounds untouched (${A.capped.boundsKept}), nothing announced (${A.capped.notified} notify) — the sync no longer moves the other client's window`, A.capped);
  ok(A.uncapped.h === '1234px' && gateOf(A.uncapped.recaptured) && A.uncapped.notified === 1, `low: …an UNCAPPED raise is still re-captured and announced (${A.uncapped.h}, notify ×${A.uncapped.notified}) — the 2.369.158 rule unchanged`, A.uncapped);

  // CONTROL: a patched copy with the r2 levers pulled back (minimized windows skipped by the reflow, the stale prevBounds
  // px, the offsets read of a display:none window, the fractional stored box, the capped raise shared)
  const src = read('src/lib/window.js');
  const levers = [
    ['      if (win.gridBounds && !win.isMaximized) this._applyGridBounds(win);', '      if (win.gridBounds && !win.isMinimized && !win.isMaximized) this._applyGridBounds(win); // pre-fix CONTROL'],
    ['const p = win.prevBounds, box = frameBox(p, this._workspaceBox());', 'const p = win.prevBounds, box = frameBox(p); // pre-fix CONTROL: the stale px'],
    ['    const b = this._layoutBoxOf(win.element);', '    const b = { left: win.element.offsetLeft, top: win.element.offsetTop, width: win.element.offsetWidth, height: win.element.offsetHeight }; // pre-fix CONTROL'],
    ['    this._placeWindow(win, wholePx({ left: b.left * r.width, top: b.top * r.height, width: b.width * r.width, height: b.height * r.height }), 4);', '    this._placeWindow(win, { left: b.left * r.width, top: b.top * r.height, width: b.width * r.width, height: b.height * r.height }, 4); // pre-fix CONTROL'],
    ['    const full = minOf(win), local = full.w > min.w || full.h > min.h;', '    const local = false; // pre-fix CONTROL'],
  ];
  const hits = levers.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(hits.every((n) => n === 1)), `CONTROL: each r2 lever is spelled exactly once in window.js (${hits.join(', ')})`);
  let mut = src; for (const [from, to] of levers) mut = mut.replace(from, to);
  const f = MUTW.write('src/lib/window.js', mut, 'r2');
  const C = await flowsOn((await import(f)).WindowManager);
  console.log(`    CONTROL (a) restored ${JSON.stringify(C.aRestored)} bounds ${JSON.stringify(C.aBounds)} → 1876 ${JSON.stringify(C.aWiden)}; (b) un-maximized ${JSON.stringify(C.bRestored)} bounds ${JSON.stringify(C.bBounds)} → 1876 ${JSON.stringify(C.bWiden)}`);
  ok(!inside(C.aRestored, NARROW) && past(C.aRestored, NARROW) === 422 && !fracOk(C.aBounds) && !inside(C.aWiden, WIDE), `CONTROL (a): pre-r2, minimize → sidebar → restore hangs ${past(C.aRestored, NARROW)} CSS px past the 1450 px workspace (the verifier's 422 ⇒ 844 device px at DPR 2), captures ${C.aBounds.left} + ${C.aBounds.width}, and the widening cascades to ${past(C.aWiden, WIDE)} past 1876`, C);
  ok(!inside(C.bRestored, NARROW) && past(C.bRestored, NARROW) === 422 && !fracOk(C.bBounds) && !inside(C.bWiden, WIDE), `CONTROL (b): pre-r2, maximize → sidebar → un-maximize hangs ${past(C.bRestored, NARROW)} CSS px past, captures ${C.bBounds.left} + ${C.bBounds.width}, cascades to ${past(C.bWiden, WIDE)} past 1876`, C);
  ok(verdictOf(same(C.aHiddenBounds, { left: 0, top: 0, width: 0, height: 0 })), `CONTROL: pre-r2, a capture of the display:none window writes ${JSON.stringify(C.aHiddenBounds)}`, C.aHiddenBounds);
  ok(!C.whole.every((v) => /^\d+px$/.test(v)), `CONTROL: pre-r2, stored bounds land on fractional px (${C.whole.join(' ')})`, C.whole);
  ok(!C.capped.boundsKept && C.capped.notified === 1, `CONTROL: pre-r2, the capped raise re-captures the shared bounds and announces them (kept ${C.capped.boundsKept}, notify ×${C.capped.notified})`, C.capped);
}

console.log('§4d the workspace changes its size: every window is placed, the page is laid out once');
{
  // a page that knows when a size is read behind a write: the browser lays everything out for it, there and then
  const reads = async (WM, n) => {
    const wm = mkWm(WM), told = []; let dirty = false, forced = 0; const look = (v) => { if (dirty) { forced++; dirty = false; } return v; }, room = { w: 1600, h: 1000 };
    wm.workspace = { get offsetWidth() { return look(room.w); }, get offsetHeight() { return look(room.h); } };
    for (let i = 0; i < n; i++) { const el = mkEl(400, 300, 10 * i, 10 * i), style = {}; for (const k of ['left', 'top', 'width', 'height', 'minWidth', 'minHeight']) { let v = el.style[k] || ''; Object.defineProperty(style, k, { enumerable: true, get: () => v, set: (x) => { if (x !== v) { v = x; dirty = true; } } }); }
      el.style = style; for (const [k, v] of [['offsetWidth', 'width'], ['offsetHeight', 'height'], ['offsetLeft', 'left'], ['offsetTop', 'top']]) Object.defineProperty(el, k, { configurable: true, get: () => look(Math.round(parseFloat(style[v]) || 0)) }); for (const k of ['clientLeft', 'clientTop']) Object.defineProperty(el, k, { configurable: true, get: () => look(1) });
      wm.windows.set('w' + i, { id: 'w' + i, element: el, onResize: () => { told.push(i); return el.offsetWidth; }, ...(i % 3 ? {} : { minWidth: 300, minHeight: 200 }), gridBounds: { left: 0.02 * i, top: 0.03 * i, width: 0.3, height: 0.4 }, _tabChain: null, isMaximized: false, isMinimized: false }); }
    const step = (w, h) => { Object.assign(room, { w, h }); forced = 0; wm._reflowWindows(); return forced; }, boxes = () => [...wm.windows.values()].map((w) => ['left', 'top', 'width', 'height'].map((k) => w.element.style[k]).join(' ')).join(' | ');
    step(1500, 1000); const steps = [step(1400, 1000), step(1300, 900)]; return { steps, boxes: boxes(), told: told.length, go: wm._go || null };
  };
  const { WindowManager } = await import('../src/lib/window.js'), now = await reads(WindowManager, 12), few = await reads(WindowManager, 3);
  const red = await reads((await import(MUTW.write('src/lib/window.js', editAnchor(editAnchor(read('src/lib/window.js'), '    const read = this._go?.bars?.get(win); if (read) return read;', '    const read = null; if (read) return read;', 'src/lib/window.js'), "_sizeNow() { return this._go?.size || {", '_sizeNow() { return null || {', 'src/lib/window.js'), 'reflow'))).WindowManager, 12);
  const alone = async (from, to, tag) => reads((await import(MUTW.write('src/lib/window.js', editAnchor(read('src/lib/window.js'), from, to, 'src/lib/window.js'), tag))).WindowManager, 12), each = [await alone('      reach.push(win);\n', '      this._keepReachable(win);\n', 'widths'), await alone('if (this._go) this._go.resized.add(win); else this._tellResized(win);', 'this._tellResized(win);', 'views'), await alone('this._go?.placed?.get(win) || {', 'null || {', 'mins')];
  // one view that throws keeps no other from hearing its size, nor the word that windows changed from being said
  const throws = (WM) => { const wm = mkWm(WM), heard = []; delete wm._notify; wm.onWindowsChanged = () => heard.push('changed'); const warn = console.warn; console.warn = () => heard.push('said'); try { for (const id of ['a', 'b']) wm.windows.set(id, { id, element: mkEl(400, 300), onResize: () => { if (id === 'a') throw new Error('a view'); heard.push(id); }, gridBounds: { left: 0.1, top: 0.1, width: 0.3, height: 0.4 }, _tabChain: null }); const over = wm.oneGo(); wm._reflowWindows(); wm._notify(); over(); } finally { console.warn = warn; } return heard; };
  ok(same(throws(WindowManager), ['said', 'b', 'changed']), 'a view that throws at its new size: said in the console, the next view hears its own, and the word that windows changed goes out', throws(WindowManager));
  ok(each.every((r) => r.steps.every((x) => x >= 4) && r.boxes === now.boxes), 'RED, each look by itself: the widths, the views that measure themselves, the windows with a minimum of their own', each.map((r) => r.steps));
  ok(now.steps.every((x) => x <= 1) && same(now.steps, few.steps) && now.told === 36 && now.go === null, 'a step of the sidebar\'s edge asks the browser for one layout at the most, with twelve windows as with three, and nothing of that look is kept behind it', { now: now.steps, few: few.steps, told: now.told });
  ok(red.steps.every((x) => x >= 12) && red.boxes === now.boxes && /px/.test(now.boxes), 'RED (each window measured behind the one written before): one and more a window, for the very same places', { red: red.steps });
}

console.log('§4c a snapped window has the box it glides to (row B-1c81)');
{
  // the picture of the glide has hardly begun (7 % of the way), however long after the snap it is asked: a busy page. What is kept of each snap, in the workspace's px
  const FROM = { left: 100, top: 100, width: 500, height: 400 }, px = (g) => g && [g.left * 1600, g.top * 1000, g.width * 1600, g.height * 1000].map(Math.round);
  const glides = async (WM) => {
    const wm = mkWm(WM), el = mkEl(500, 400, 100, 100), win = { id: 'g', element: el, onResize() { }, gridBounds: null, _tabChain: null, isMaximized: false }; delete wm._captureGridBounds; wm.windows.set('g', win);
    for (const [k, v] of [['offsetWidth', 'width'], ['offsetHeight', 'height'], ['offsetLeft', 'left'], ['offsetTop', 'top']]) Object.defineProperty(el, k, { configurable: true, get: () => Math.round(FROM[v] + 0.07 * (parseFloat(el.style[v]) - FROM[v])) });
    const out = {}; wm.snapToHalf('g', 'right'); await sleep(260); out.half = px(win.gridBounds); wm._applySnap('g', 'left'); await sleep(260); out.zone = px(win.gridBounds);
    wm.grid = { rows: 2, cols: 2 }; wm._positionToCell(win, 3, true); wm._captureGridBounds(win); out.cell = px(win.gridBounds); wm._snapToGridRange?.('g', 0, 1); await sleep(260); out.range = px(win.gridBounds);
    Object.assign(el.style, { left: '300px', top: '200px' }); wm._captureGridBounds(win); out.moved = px(win.gridBounds);
    // snapped on the wide page, which is narrow now: the stylesheet lays the window over the whole screen and leaves its style as it was
    wm.grid = null; wm.snapToHalf('g', 'right'); wm.workspace = { offsetWidth: 390, offsetHeight: 700 }; wm._hideMq = { matches: true }; for (const [k, v] of [['offsetWidth', 390], ['offsetHeight', 700], ['offsetLeft', 0], ['offsetTop', 0]]) Object.defineProperty(el, k, { configurable: true, get: () => v }); wm._captureGridBounds(win); out.narrow = { ...win.gridBounds }; return out;   // moved by the hand since: read as it is laid out
  };
  const { WindowManager } = await import('../src/lib/window.js'), now = await glides(WindowManager);
  const red = await glides((await import(MUTW.write('src/lib/window.js', editAnchor(read('src/lib/window.js'), 'const to = !this._mobileLayout() && el._glidesTo; if (to && ', 'const to = null; if (to && ', 'src/lib/window.js'), 'glide'))).WindowManager);
  ok(same([now.half, now.zone, now.cell, now.range], [[802, 4, 794, 992], [4, 4, 794, 992], [802, 502, 794, 494], [4, 4, 1592, 494]]), 'a half, an edge, a cell and a range of cells: the place each was sent to is what is kept, whatever the picture shows', now);
  const wide = await glides((await import(MUTW.write('src/lib/window.js', editAnchor(read('src/lib/window.js'), 'const to = !this._mobileLayout() && el._glidesTo;', 'const to = el._glidesTo;', 'src/lib/window.js'), 'glide-narrow'))).WindowManager);
  ok(same(now.narrow, { left: 0, top: 0, width: 1, height: 1 }) && wide.narrow.left > 2 && wide.narrow.width > 2, 'snapped on a wide page that is a phone\'s now: it is read as the stylesheet lays it, the whole screen. RED (the place it was sent to): twice the screen, and beside it', { now: now.narrow, red: wide.narrow });
  ok(red.half[0] < 200 && red.cell[1] < 200 && same(now.moved, red.moved), 'RED (read off the picture): a place 7 % of the way, where a reload puts the window; one moved since is read as it is laid out', red);
}

console.log('§5 lane app-fit-fixed — a window whose app FIXES its size takes that size and is not resizable (the owner: 「对于自己定死尺寸的窗口我们应该遵循他们的尺寸并且禁止缩放」)');
{
  // the measured cases (real xpra 6.5.4, DPR 2, desktop.appScale 2, 2026-10-03): WeChat's login = a 280×380 CSS pane in a
  // 282×382 window (seamless: no bars), Inkscape's welcome = a 710×678 pane in a 712×743 window; a fixed 1000×900 GTK window
  // at 2× = a 1002×965 window on an 878 px tall workspace — larger than the screen, kept at the app's size
  const fixedOn = async (WM) => {
    const wm = mkWm(WM);
    const mk = (id, w, h, l, t) => { const el = mkEl(w, h, l, t); const cls = new Set(); el.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, on) => (on ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) }; el.cls = cls; const win = { id, element: el, onResize() { win.r = (win.r || 0) + 1; }, gridBounds: null, _tabChain: null, isMaximized: false }; wm.windows.set(id, win); wm._setupResize(win); return win; };
    const box = (win) => { const s = win.element.style; return { left: parseFloat(s.left), top: parseFloat(s.top), width: parseFloat(s.width), height: parseFloat(s.height) }; };
    const out = {};
    const a = mk('wx', 900, 620, 130, 130);
    out.lock = typeof wm.setFixedSize === 'function' ? wm.setFixedSize('wx', { w: 282, h: 382 }) : (a.element.style.width = '282px', a.element.style.height = '382px', true);
    out.again = typeof wm.setFixedSize === 'function' ? wm.setFixedSize('wx', { w: 282, h: 382 }) : false;
    out.locked = box(a); out.inline = [a.element.style.minWidth, a.element.style.maxWidth, a.element.style.minHeight, a.element.style.maxHeight]; out.cls = a.element.cls.has('window-fixed-size');
    out.se = await drag(wm, a, 'se', 300, 200);
    out.nw = await drag(wm, a, 'nw', -100, -100);
    wm.toggleMaximize('wx'); out.max = { isMax: a.isMaximized, box: box(a) };
    if (a.isMaximized) wm.toggleMaximize('wx');
    await sleep(80);
    out.half = wm._placeWindow(a, { left: 800, top: 4, width: 796, height: 992 }, 4); out.halfBox = box(a);
    out.resizeTo = wm.resizeWindowTo('wx', { w: 700, h: 500 }); out.afterResizeTo = box(a);
    wm.setMinSize('wx', { w: 282, h: 382 }); out.minKept = [a.element.style.minWidth, a.element.style.maxWidth];
    out.release = typeof wm.setFixedSize === 'function' ? wm.setFixedSize('wx', null) : true;
    out.released = box(a); out.releasedInline = [a.element.style.minWidth, a.element.style.maxWidth, a.element.style.minHeight, a.element.style.maxHeight]; out.releasedCls = a.element.cls.has('window-fixed-size');
    out.seAfter = await drag(wm, a, 'se', 100, 50);
    // larger than the workspace (1600×1000 here): the app's size, never capped, its top-left on the workspace
    const b = mk('big', 900, 620, 500, 300);
    if (typeof wm.setFixedSize === 'function') wm.setFixedSize('big', { w: 1702, h: 1065 }); else { b.minWidth = 1702; b.minHeight = 1065; wm._applyOwnMin(b); }
    out.big = box(b);
    wm._placeWindow(b, { left: 400, top: 250, width: 400, height: 250 }, 4); out.bigCell = box(b);
    // a maximized window that becomes fixed is restored first
    const c = mk('mx', 700, 500, 50, 60); wm.toggleMaximize('mx'); await sleep(60);
    if (typeof wm.setFixedSize === 'function') wm.setFixedSize('mx', { w: 400, h: 300 });
    out.mx = { isMax: c.isMaximized, box: box(c) };
    return out;
  };
  const { WindowManager } = await import('../src/lib/window.js');
  const A = await fixedOn(WindowManager);
  ok(A.lock === true && A.again === false && gateOf(same(A.locked, { left: 130, top: 130, width: 282, height: 382 })) && gateOf(same(A.inline, ['282px', '282px', '382px', '382px'])) && verdictOf(A.cls), `setFixedSize: WeChat's 282×382 — the window TAKES the app's size (its top-left kept), min = max inline (the .window floor 320 overruled), class window-fixed-size; the same size again changes nothing (${JSON.stringify(A.locked)})`);
  ok(gateOf(same(A.se, A.locked)) && verdictOf(same(A.nw, A.locked)), `no resize drag: the SE and NW handles leave it at 282×382 (${JSON.stringify(A.se)} / ${JSON.stringify(A.nw)})`);
  ok(A.max.isMax === false && verdictOf(same(A.max.box, A.locked)), 'no maximize: toggleMaximize (the button, the double-click, the command, the app\'s own request) leaves it at its size');
  ok(gateOf(same(A.halfBox, { left: 800, top: 4, width: 282, height: 382 })) && verdictOf(same(A.half, A.halfBox)), `a zone (a snap half, a grid cell, stored bounds, a layout) MOVES it to the zone's corner and never sizes it (${JSON.stringify(A.halfBox)})`);
  ok(A.resizeTo === false && gateOf(same(A.afterResizeTo, A.halfBox)) && verdictOf(same(A.minKept, ['282px', '282px'])), 'resizeWindowTo (a Scale ▸ relaunch\'s fit) refuses; a new minimum never overwrites the fixed min / max');
  ok(A.release === true && gateOf(same(A.released, { left: 700, top: 4, width: 900, height: 620 })) && A.releasedInline[1] === '' && A.releasedInline[3] === '' && A.releasedInline[0] === '320px' && !A.releasedCls, `null RELEASES it (WeChat's login replaced by its resizable main): the size before the lock comes back (900×620, slid inside the workspace), max cleared, the own minimum back under the .window floor, resizable (${JSON.stringify(A.released)})`);
  ok(A.seAfter.width > 900 && A.seAfter.height > 620, `…and the SE handle resizes it again (${JSON.stringify(A.seAfter)})`);
  ok(gateOf(same(A.big, { left: 0, top: 0, width: 1702, height: 1065 })) && verdictOf(same(A.bigCell, { left: 0, top: 0, width: 1702, height: 1065 })), `a fixed window LARGER than the 1600×1000 workspace keeps the app's size (never capped, never scaled), its top-left slid onto the workspace (0,0), the rest past the edge — a grid cell moves it, never shrinks it (${JSON.stringify(A.big)})`);
  ok(A.mx.isMax === false && verdictOf(same(A.mx.box, { left: 50, top: 60, width: 400, height: 300 })), `a MAXIMIZED window whose app fixes its size is restored first, then takes the size (${JSON.stringify(A.mx.box)})`);

  // CONTROL: a patched copy with the lock's levers pulled back (no setFixedSize — the window only gets the app's size as a
  // MINIMUM, today's rule: workspace-capped, resizable, maximizable, zone-sized)
  const src = read('src/lib/window.js');
  const levers = [
    ['  setFixedSize(id, size) {', '  _setFixedSizeOff(id, size) { // pre-fix CONTROL'],
    ['        if (win._resizeOp || win.fixedSize) return false;', '        if (win._resizeOp) return false;'],
    ['    if (win.fixedSize && !win.isMaximized) return; // lane app-fit-fixed', '    if (false) return; // pre-fix CONTROL'],
  ];
  const hits = levers.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(hits.every((n) => n === 1)), `CONTROL: each lock lever is spelled exactly once in window.js (${hits.join(', ')})`);
  let mut = src; for (const [from, to] of levers) mut = mut.replace(from, to);
  const C = await fixedOn((await import(MUTW.write('src/lib/window.js', mut, 'fixed'))).WindowManager);
  ok(!same(C.se, C.locked) && C.max.isMax === true && C.big.width < 1702, `CONTROL: pre-fix the "fixed" window is resized by the handle (${JSON.stringify(C.se)}), maximized (${C.max.isMax}) and capped at the workspace (${C.big.width}×${C.big.height}) — the app's fixed picture then sits in a blank pane or is scaled`);

  // WIRING: the drag never offers a snap / grid zone to a fixed window (both the move and the drop), the CSS hides its
  // handles + maximize, the phone layout overrules the inline max, desktop-app-window feeds setFixedSize
  ok(src.split('if (!e.altKey && !shakeBypass && snapEnabled && !win.fixedSize) {').length === 3, 'WIRING: the title-bar drag\'s snap / grid branch is skipped for a fixed window on the move AND on the drop (2 sites)');
  const css = read('public/style.css'), daw = read('src/lib/desktop-app-window.js');
  ok(gateOf(/\.window\.window-fixed-size > \.resize-handle, \.window\.window-fixed-size \.win-maximize \{ display: none; \}/.test(css)) && verdictOf(/@media \(max-width: 768px\), \(pointer: coarse\) and \(max-width: 1023px\)[\s\S]*?\.window \{[^}]*max-width: none !important; max-height: none !important;/.test(css)), 'WIRING: style.css hides a fixed window\'s resize handles and maximize button; the phone layout forces max none !important (the window IS the screen)');
  ok(gateOf(/onFixedSize: applyFixedSize, fixedFollows: \(\) => !app\.wm\._mobileLayout\(\)/.test(daw)) && gateOf(/app\.wm\.setFixedSize\(winInfo\.id, windowMinForPane\(fixedPane, \{ w: er\.width - pr\.width, h: er\.height - pr\.height \}, uiScale\(\)\)\)/.test(daw)) && verdictOf(/if \(!fixedPane && winInfo\.fixedSize\) \{ app\.wm\.setFixedSize\(winInfo\.id, null\)/.test(daw)), 'WIRING: desktop-app-window turns the view\'s onFixedSize into setFixedSize (pane + the measured chrome, windowMinForPane) and releases it when the view says null; the picture scales only on the phone layout');
}

console.log('§6 lane app-window-fit-topleft (B-1f0b) — a fixed window LARGER than the workspace stands at its top-left, its ✕ on screen');
{
  const P = await import('../src/lib/desktop-app-placement.js');
  // the owner's workspace at 2× (1920×963, the sidebar at 470) = 1450×878 layout px; the frames lane app-fit-fixed's reproducer
  // measured: the 1000×900 GTK fixture at 2× = a 1002×965 window, WeChat's login 282×382, Inkscape's welcome 712×743
  const WS = { w: 1450, h: 878 };
  const V = (fixed, frame, workspace = WS, phone = false) => P.fixedWindowPlacement({ fixed, frame, workspace, phone });
  const cellOf = (v) => [v.act, v.left, v.top, v.barMax, v.why];
  const TABLE = [
    ['fits — WeChat\'s login 282×382', V(true, { w: 282, h: 382 }), ['cascade', null, null, null, 'fits']],
    ['fits — Inkscape\'s welcome 712×743', V(true, { w: 712, h: 743 }), ['cascade', null, null, null, 'fits']],
    ['fits — exactly the workspace, 1450×878', V(true, { w: 1450, h: 878 }), ['cascade', null, null, null, 'fits']],
    ['taller — the 1000×900 fixture at 2× (1002×965)', V(true, { w: 1002, h: 965 }), ['top-left', 0, 0, null, 'taller']],
    ['taller by one px — 1002×879', V(true, { w: 1002, h: 879 }), ['top-left', 0, 0, null, 'taller']],
    ['wider — 1602×465', V(true, { w: 1602, h: 465 }), ['top-left', 0, 0, 1450, 'wider']],
    ['larger both ways — 1702×1065', V(true, { w: 1702, h: 1065 }), ['top-left', 0, 0, 1450, 'larger']],
    ['the phone layout — the window IS the screen and the picture scales to fit (app-fit-fixed\'s «named, not fixed»)', V(true, { w: 1002, h: 965 }, { w: 390, h: 700 }, true), ['none', null, null, null, 'phone']],
    ['a resizable window (not fixed)', V(false, { w: 1002, h: 965 }), ['none', null, null, null, 'not-fixed']],
    ['a workspace not laid out', V(true, { w: 1002, h: 965 }, null), ['none', null, null, null, 'no-workspace']],
    ['no frame', V(true, null), ['none', null, null, null, 'no-frame']],
  ];
  for (const [name, got, want] of TABLE) ok(verdictOf(same(cellOf(got), want)), `PURE fixedWindowPlacement: ${name} ⇒ ${want[0]}${want[0] === 'top-left' ? ' (0,0)' : ''}${want[3] ? `, the title bar ≤ ${want[3]} px` : ''}`, got);
  ok(gateOf(same(V(true, { w: 1002, h: 965 }), V(true, { w: 1002, h: 965 }))) && !/^\s*import\b|\brequire\(/m.test(read('src/lib/desktop-app-placement.js')), 'PURE: the same facts give the same cell; desktop-app-placement.js imports nothing');

  // the REAL WindowManager over the fake DOM, on the owner's 1450×878 workspace
  const placeOn = async (WM) => {
    const wm = mkWm(WM); wm.workspace = { offsetWidth: 1450, offsetHeight: 878 };
    let captured = 0; wm._captureGridBounds = () => { captured++; };
    const mk = (on, id, w, h, l, t) => {
      const el = mkEl(w, h, l, t); el.clientLeft = 1; const cls = new Set();
      el.classList = { add: (c) => cls.add(c), remove: (c) => cls.delete(c), toggle: (c, v) => (v ? cls.add(c) : cls.delete(c)), contains: (c) => cls.has(c) };
      const win = { id, element: el, titleBar: { style: { maxWidth: '' } }, onResize() {}, onMoved() { win.moved = (win.moved || 0) + 1; }, gridBounds: null, _tabChain: null, isMaximized: false };
      on.windows.set(id, win); return win;
    };
    const box = (win) => { const st = win.element.style; return { left: parseFloat(st.left), top: parseFloat(st.top), width: parseFloat(st.width), height: parseFloat(st.height), bar: win.titleBar.style.maxWidth }; };
    const frac = (win) => { const b = box(win); win.gridBounds = { left: b.left / 1450, top: b.top / 878, width: b.width / 1450, height: b.height / 878 }; }; // its stored place (a drop's capture)
    const out = {};
    // at the LOCK: a cascade window (100,100) whose app then fixes its size
    const a = mk(wm, 'tall', 700, 500, 100, 100); wm.setFixedSize('tall', { w: 1002, h: 965 }); out.tall = box(a);
    const b = mk(wm, 'wide', 700, 500, 100, 100); wm.setFixedSize('wide', { w: 1602, h: 465 }); out.wide = box(b);
    const c = mk(wm, 'fits', 700, 500, 130, 130); wm.setFixedSize('fits', { w: 712, h: 743 }); out.fits = box(c);
    const wmP = mkWm(WM); wmP._hideMq = { matches: true }; wmP.workspace = { offsetWidth: 390, offsetHeight: 700 };
    const p = mk(wmP, 'phone', 390, 700, 0, 0); p.element.style.left = '12px'; p.element.style.top = '34px'; wmP.setFixedSize('phone', { w: 1002, h: 965 }); out.phone = box(p);
    wm.setFixedSize('wide', null); out.released = box(b); wm.windows.delete('wide'); wm.windows.delete('tall'); wm.windows.delete('fits');
    // a WORKSPACE RESIZE re-judges: a window that fit (at its stored place 100,60) on a workspace made shorter, then back
    const d = mk(wm, 'rs', 700, 500, 100, 60); wm.setFixedSize('rs', { w: 712, h: 743 }); frac(d); out.rsLock = box(d);
    const c0 = captured, n0 = wm.notified || 0;
    wm.workspace = { offsetWidth: 1450, offsetHeight: 600 }; wm._reflowWindows(); out.rsShort = box(d); out.rsMoved = d.moved || 0;
    wm._reflowWindows(); out.rsAgain = box(d); out.rsMovedAgain = d.moved || 0;
    out.rsQuiet = { captured: captured - c0, notified: (wm.notified || 0) - n0 };
    wm.workspace = { offsetWidth: 1450, offsetHeight: 878 }; wm._reflowWindows(); out.rsBack = box(d);
    // the sidebar opened wider: a 1002-wide fixed window at 200,50 on a 900 px workspace, then the sidebar narrowed again
    const e = mk(wm, 'nar', 700, 500, 200, 50); wm.setFixedSize('nar', { w: 1002, h: 600 }); frac(e);
    wm.workspace = { offsetWidth: 900, offsetHeight: 878 }; wm._reflowWindows(); out.narrow = box(e);
    wm.workspace = { offsetWidth: 1450, offsetHeight: 878 }; wm._reflowWindows(); out.narrowBack = box(e);
    return out;
  };
  const { WindowManager } = await import('../src/lib/window.js');
  const A = await placeOn(WindowManager);
  ok(verdictOf(same(A.tall, { left: 0, top: 0, width: 1002, height: 965, bar: '' })), `LOCK, taller (the 1000×900 fixture at 2×): the window stands at the workspace's top-left (0,0), the app's size kept — never the cascade's x (${JSON.stringify(A.tall)})`);
  ok(verdictOf(same(A.wide, { left: 0, top: 0, width: 1602, height: 465, bar: '1449px' })), `LOCK, wider: (0,0), and its title bar held to the workspace (1450 − the 1 px border = 1449 px: the ✕ at the workspace's right edge, on screen) (${JSON.stringify(A.wide)})`);
  ok(verdictOf(same(A.fits, { left: 130, top: 130, width: 712, height: 743, bar: '' })), `LOCK, fits (Inkscape's welcome): it keeps the cascade (130,130), the bar free (${JSON.stringify(A.fits)})`);
  ok(verdictOf(same(A.phone, { left: 12, top: 34, width: 1002, height: 965, bar: '' })), `LOCK on the phone layout: no placement (the window IS the screen there; the picture scales to fit) (${JSON.stringify(A.phone)})`);
  ok(A.released.bar === '' && A.released.width === 700, `RELEASE (null): the bar is free again, the size before the lock back (${JSON.stringify(A.released)})`);
  ok(gateOf(same(A.rsLock, { left: 100, top: 60, width: 712, height: 743, bar: '' })) && gateOf(same(A.rsShort, { left: 0, top: 0, width: 712, height: 743, bar: '' })) && A.rsMoved === 1, `WORKSPACE RESIZE (the browser made 600 px tall): the reflow re-judges — the window that fit at 100,60 is now taller ⇒ (0,0), told once as a move (${JSON.stringify(A.rsShort)})`);
  ok(gateOf(same(A.rsAgain, A.rsShort)) && A.rsMovedAgain === 1, 'the same workspace reflowed again moves nothing (the verdict stands, the window is there)');
  ok(verdictOf(same(A.rsQuiet, { captured: 0, notified: 0 })), `the reflow's move is THIS client's: never captured into the shared grid bounds, never announced (${JSON.stringify(A.rsQuiet)})`);
  ok(verdictOf(same(A.rsBack, A.rsLock)), `the workspace back at 878 px: it fits again ⇒ its stored place comes back (${JSON.stringify(A.rsBack)})`);
  ok(gateOf(same(A.narrow, { left: 0, top: 0, width: 1002, height: 600, bar: '899px' })) && verdictOf(same(A.narrowBack, { left: 200, top: 50, width: 1002, height: 600, bar: '' })), `the SIDEBAR opened wider (a 900 px workspace): a 1002-wide window ⇒ (0,0) with its bar at 899 px; narrowed again ⇒ its place, the bar free (${JSON.stringify(A.narrow)} → ${JSON.stringify(A.narrowBack)})`);

  // the call sites: the verdict is asked in ONE place, and that place only at the lock and at the workspace reflow
  const src = read('src/lib/window.js');
  const sites = (re) => (src.match(re) || []).length;
  ok(sites(/fixedWindowPlacement\(/g) === 1 && sites(/this\._placeFixed\(/g) === 2 && gateOf(/if \(!this\._placeFixed\(win, true\) && !this\._mobileLayout\(\)\) \{/.test(src)) && verdictOf(/if \(win\.fixedSize && this\._placeFixed\(win\)\) continue;/.test(src)), `CENSUS: fixedWindowPlacement( is asked once (_placeFixed: ${sites(/fixedWindowPlacement\(/g)}), _placeFixed( from the lock (setFixedSize) and the workspace reflow (_reflowWindows) only — never a drag frame (${sites(/this\._placeFixed\(/g)} sites)`);
  const reflowBody = src.slice(src.indexOf('  _reflowWindows() {'), src.indexOf('  _scheduleReflowWindows() {'));
  ok(gateOf(reflowBody.includes('this._placeFixed(win)')) && verdictOf(/new ResizeObserver\(\(\) => this\._scheduleReflowWindows\(\)\)/.test(src)), 'WIRING: the re-judge rides the workspace ResizeObserver\'s rAF-coalesced reflow (the sidebar, the browser window) — no observer, timer or listener of its own');

  // CONTROL: the verdict's two calls pulled back (lane app-fit-fixed's code: keepInside alone at the lock, no re-judge)
  const levers = [
    ['    if (!this._placeFixed(win, true) && !this._mobileLayout()) {', '    if (!this._mobileLayout()) { // pre-fix CONTROL'],
    ['      if (win.fixedSize && this._placeFixed(win)) continue;', '      if (false) continue; // pre-fix CONTROL'],
  ];
  const hits = levers.map(([from]) => src.split(from).length - 1);
  ok(verdictOf(hits.every((n) => n === 1)), `CONTROL: each lever is spelled exactly once in window.js (${hits.join(', ')})`);
  let mut = src; for (const [from, to] of levers) mut = mut.replace(from, to);
  const C = await placeOn((await import(MUTW.write('src/lib/window.js', mut, 'topleft'))).WindowManager);
  ok(C.tall.left === 100 && C.tall.top === 0 && C.wide.top === 100 && C.wide.bar === '' && C.rsShort.left === 100 && C.rsMoved === 0, `CONTROL: pre-fix the taller window keeps the cascade's x (${C.tall.left},${C.tall.top}: "x kept, top slid to 0" — app-fit-fixed's report), the wider one its y (${C.wide.left},${C.wide.top}) with its bar — and the ✕ — 1602 px wide past a 1450 px workspace, and a workspace resize re-judges nothing (${JSON.stringify(C.rsShort)})`);
}

console.log('§7 B-92aa (the coordinator\'s r2217) — the window manager SAYS what a fit applies: a relaunch plans its first map on that answer');
{
  // fitSizeFor answers the size resizeWindowTo applies — the window's own minimum raised, capped at the workspace (1600×1000 here)
  // — or null where it refuses (maximized, minimized, a tab chain, a fixed size, the phone layout); resizeWindowTo returns THAT
  // answer. desktop-app-window.js relaunchPlanFor hands a relaunch's new connection only this size (refused ⇒ no plan; capped ⇒
  // the capped pane). RED: the release's resizeWindowTo, which says only `true`, gives a caller no size to plan on
  const fitOn = (WM) => {
    const wm = mkWm(WM), out = {};
    const el = mkEl(900, 620, 100, 100); el.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
    const a = { id: 'fa', element: el, onResize() {}, gridBounds: null, _tabChain: null, isMaximized: false }; wm.windows.set('fa', a);
    const size = () => [el.style.width, el.style.height];
    out.plain = [wm.fitSizeFor('fa', { w: 1225.5, h: 951.25 }), wm.resizeWindowTo('fa', { w: 1225.5, h: 951.25 }), size()];
    out.capped = [wm.fitSizeFor('fa', { w: 1818, h: 1264 }), wm.resizeWindowTo('fa', { w: 1818, h: 1264 }), size()];
    a.minWidth = 700; a.minHeight = 500;
    out.raised = [wm.fitSizeFor('fa', { w: 400, h: 300 }), wm.resizeWindowTo('fa', { w: 400, h: 300 }), size()];
    a.isMaximized = true; out.max = [wm.fitSizeFor('fa', { w: 900, h: 600 }), wm.resizeWindowTo('fa', { w: 900, h: 600 }), size()]; a.isMaximized = false;
    wm._hideMq = { matches: true }; out.phone = [wm.fitSizeFor('fa', { w: 900, h: 600 }), wm.resizeWindowTo('fa', { w: 900, h: 600 }), size()]; wm._hideMq = { matches: false };
    out.none = [wm.fitSizeFor('nope', { w: 900, h: 600 }), wm.fitSizeFor('fa', { w: 0, h: 600 })];
    return out;
  };
  const { WindowManager } = await import('../src/lib/window.js');
  const F = fitOn(WindowManager);
  ok(gateOf(same(F.plain[0], { w: 1225.5, h: 951.25 })) && gateOf(same(F.plain[1], F.plain[0])) && gateOf(same(F.plain[2], ['1225.5px', '951.25px']))
    && gateOf(same(F.capped[0], { w: 1600, h: 1000 })) && gateOf(same(F.capped[1], F.capped[0])) && gateOf(same(F.capped[2], ['1600px', '1000px']))
    && gateOf(same(F.raised[0], { w: 700, h: 500 })) && gateOf(same(F.raised[1], F.raised[0])) && verdictOf(same(F.raised[2], ['700px', '500px'])),
    `B-92aa r2217: fitSizeFor answers what resizeWindowTo then APPLIES and returns — a size kept at 0.01 px (${JSON.stringify(F.plain[0])}), capped at the 1600×1000 workspace (${JSON.stringify(F.capped[0])}), raised to the window's own 700×500 minimum (${JSON.stringify(F.raised[0])})`, F);
  ok(F.max[0] === null && F.max[1] === false && gateOf(same(F.max[2], ['700px', '500px'])) && F.phone[0] === null && F.phone[1] === false && gateOf(same(F.phone[2], ['700px', '500px'])) && F.none[0] === null && F.none[1] === null,
    'B-92aa r2217: where resizeWindowTo REFUSES (a maximized window, the phone layout), fitSizeFor answers null and nothing moves — no window, no size asked: null', F);
  const wsrc = read('src/lib/window.js');
  const relSrc = anchored(wsrc, '    return { w: nw, h: nh };\n  }\n  /** B-92aa (the coordinator\'s r2217)', '    return true;\n  }\n  /** B-92aa (the coordinator\'s r2217)', 'B-92aa r2217 control: the release\'s answer');
  const R = fitOn((await import(MUTW.write('src/lib/window.js', relSrc, 'b92aa-true'))).WindowManager);
  ok(R.capped[1] === true && !(R.capped[1] && R.capped[1].w), `RED CONTROL (B-92aa r2217): the release's resizeWindowTo answers only ${JSON.stringify(R.capped[1])} for a fit it CAPPED — a caller cannot tell the capped size from the one it asked`, R.capped);
}

// ── tree: THE TREE IS NEVER WRITTEN (B-0220 generalized, batch r1) ──
// Measured HERE, while every patched copy this run made still exists (the exit
// handlers remove them — a census taken after exit passes on the pre-fix
// placement too). The copies used to be SIBLINGS inside src/ (gitignored, so
// a plain `git status` never saw them) and any suite scanning src/ beside this
// one counted them as product code; they are written to this process's scratch
// dir now (scripts/mutant-copy.mjs).
console.log('\ntree: the patched copies never touch the tree');
for (const r of copiesCensus(MUTW.files, MUTW.dir, repo, { minCopies: 4 })) ok(verdictOf(r.pass), 'tree: ' + r.name + (r.pass ? '' : ' — ' + r.detail));

console.log(`${fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`}`);
process.exit(fail ? 1 : 0);
