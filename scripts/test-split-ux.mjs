#!/usr/bin/env node
// THE OWNER'S SIDE-BY-SIDE GESTURES — the chrome gate (docs/design-split-ux.zh.md
// §6 chunk 3; heavy). The owner (2026-09-23): "我本来是想拖动窗口到左侧，结果莫名其妙进入了
// side by side模式 … 标签位置不符合直觉 … 和普通tabbed模式不太好区分 … 往左拖却让窗口出现在了右侧".
// Second directive: no drag-time split logic; the tab merge stays the ONE exception to
// ordinary drag + snap; side by side is an explicit second step after the merge.
//
// Scene = scripts/dbg-split-gesture.mjs (the §1 numbers): a worktree server on a free
// port, a fake `claude` on CLAUDE_CMD, two chat sessions Alpha / Bravo, A SNAPPED LEFT
// (its title bar covers the 30 px snap band), B free on the right; a desktop page
// 1280×900, later a SECOND desktop page and a phone page (390×844, iPhone UA).
// Every gesture is a real title-bar drag through Input.dispatchMouseEvent.
//   1  G1 — B dragged LEFT, released on the RIGHT half of A's title bar (below the snap
//      band) ⇒ no chain, B moved left > 300 px to the pointer-centred position ±8 px, A
//      unmoved; 1a the §1 path exactly (released at the bar's centre row, INSIDE the top
//      band — the snap indicator showing) ⇒ no chain, B takes the snap the indicator promised
//   2  G2 — released at workspace.left + 12 over A's title bar ⇒ no chain, B = the left
//      snap zone (±2 px), B._isSnapped
//   3  body NEGATIVE — B dragged into A's content area and HELD 1.5 s ⇒ no chain, B moved
//   4  the merge is the only exception — B onto A's icon stack ⇒ a tabs chain, the ⫿
//      button pulsing, the "Grouped as tabs" toast with "Show side by side"; clicking it ⇒
//      split, pair [A,B] (the active B stays RIGHT, where the strip has it — §14), strip order == pair order, ONE glyph between
//      the pane tabs, each pane tab's underline = ownerColor(its session) (computed colours)
//   5  the badge — .on + aria-pressed; its menu = Unsplit / Swap left and right; swap ⇒ pair
//      and strip [B,A]; unsplit ⇒ tabs, the host rect unchanged (±1 px), the button back
//   6  undo — an announced bindSplit(A, free B) names both + Undo ⇒ B free at its pre-split
//      rect (±2 px), A unmoved; from a tabs chain via the button + Undo ⇒ tabs, host ±1 px;
//      a STALE undo (the pair changed first) ⇒ the "Nothing to undo" toast, never silence
//   7  the divider — hover lights it (≠ the window border), right-click = the same two items
//   8  two clients — a second desktop page shows the same layout / pair / strip order after
//      the split and after a swap (the chainSyncKey structural rebuild); no echo reverts it
//   9  phone — one pane, no button / glyph shown, the model still split, its save never flattens
//  10  command mode — Ctrl+\ v splits a tabs chain, v again unsplits, V swaps
//  11  r1 (the verifier's three) — ① a plain tab switch on a 3-tab chain re-labels the
//      button with the partner the click WILL use (splitPartner of the new recent) and the
//      click uses it; ② a split taken through the strip button withdraws the "Grouped as
//      tabs" toast, and its action SAYS why when the split already happened elsewhere or the
//      group is gone (never a silent no-op); ③ the window menu's "Beside {name}" keeps the
//      focus on the tab that was right-clicked (the strip button's rule)
//  12  SPLIT TABS v2 (docs/design-split-ux.zh.md §8, inc-muhfb5al-jzk6): L1 the strip is TWO halves ON the panes'
//      columns (glyph = divider ±1 px) and they follow a REAL divider drag frame by frame (control: the subgrid rule
//      neutered ⇒ misaligned); L2 a LEFT-half tab shows on the left, the right pane untouched; L3 a drag inside a
//      half reorders (marker, persisted, client 2 follows in place, no ping-pong; control: moveTabInChain neutered);
//      L4 across the boundary MOVES the tab (it carries its display), the last tab out ends the split; L5 vertical
//      still detaches; horizontal-first TEARS OFF once pulled out of the bar, a wobble inside the 30 px margin stays
//      a reorder (inc-muly2izg-cks3 — b970f16d kept it a reorder for the whole drag); L10 Ctrl+Shift+PageDown / PageUp (control: inert outside a
//      group); L6 a path opened from a chat is born beside THAT chat (never the active window), again = its tab,
//      tab / window per setting, a reload restores the born windows, client 2 gets the async viewer IN the chain
//      (control: the pre-fix reconcile ⇒ free); L9 a pre-v2 record restores as a valid split; L7 mergeDropLayout =
//      split lands the merge side by side with Undo (back where it stood) / Unsplit (control: tabs)
//  13  inc-muiq348r-jwb5 (the owner on an Android phone: "我在手机上怎么切换不到 vibespace 大开发这个 session？"): a
//      window the user NAMES is revealed AS ITSELF — a real merge makes Alpha the HOST with Bravo on show; the HOST's
//      sidebar card (D1, + a control with the door neutered), the window list row (D2), the palette (D3) and go-to (D4)
//      SHOW Alpha; a press on the title bar / into the shown guest keeps Bravo and names it (D5); a 448×850 DPR 3
//      Android phone booted on the record: the switcher's HOST row shows Alpha (P1 — the incident), the guest row
//      Bravo (P2), a tap into the content keeps the tab (P3), the host row with another window on screen (P2b), the
//      reveal saved like a tab click while the desktop keeps its own tab (P4), and the door neutered ⇒ the incident (P5)
//  14  inc-mv4q1u6b-ksyh (the owner 2026-10-12: "这个分屏的逻辑非常诡异，为啥在右侧的标签页分屏后跑到左侧了"): A SPLIT NEVER
//      MOVES A TAB ACROSS THE STRIP — at 1100×800 a REAL click on the ⫿ button of [A, B] with B active ⇒ A's pane LEFT, B's
//      RIGHT, halves [A] | [B], the focus on B (CONTROL: the pre-fix door — the guest always on the right — puts B LEFT);
//      the mirror (A active); [A, B, C] with C active and B the most recent ⇒ B | C, halves [A, B] | [C], the strip kept;
//      a 390×844 phone client: one strip, the sides still [A, B] | [C]. SPLIT_UX_ONLY=sides runs it alone;
//      SPLIT_UX_PNG_DIR receives before.png / after.png / phone.png.
// RED on 2.369.160 (the title-bar half zone): 1 / 1a / 2 split, 4 has no button / toast.
// SKIPs with evidence without chrome / dtach. Free ports, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, stillPresser, endRootedProcesses } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): the starts' own temp folder
// B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-split-ux'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');
const C = require('../src/lib/chain-layout.js');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ROOT = scratch('split-ux');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const procs = new Set(); const worktrees = new Set(); let fakeHome = null;
// B-1279 / B-442c (主开发 r12761, slice K4): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
function cleanup() {
  endsOf([ROOT, fakeHome]);   // first: the roots' own (the worktree, the fake binaries and Chrome's profile lie under ROOT)
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore' }); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  if (fakeHome) { try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { } }
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(1); });

const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — every leg needs one');
else if (!dtachOk) skip('dtach is not installed — a local session cannot be created here');
else await (async () => {
  fakeHome = scratchHome('split-ux-home', fs);
  const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
  // each fake session names its OWN conversation (the fixture family + the shell's pid): two sessions sharing one
  // conversation id are one conversation to a restoring client — the second client would attach both windows to it
  const hookLine = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: '%s', hook_name: 'SessionStart' });
  const initLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: '%s', cwd: ROOT, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\nSID="e2e00000-0000-4000-8000-$(printf '%012d' $$)"\ncase " $* " in *" --output-format "*) sleep 1; printf '${hookLine}\\n${initLine}\\n' "$SID" "$SID";; esac\nexec sleep 600\n`, { mode: 0o755 });
  const PORT = await freePort(), CDP = await freePort();
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  // B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
  const env = { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
  let journal = '';
  const srv = spawn('node', ['server.js'], { cwd: wt, env, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv); srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 40000, 100)), 'the worktree server booted', journal.slice(-800))) return;
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); const msgs = []; ws.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
  const create = async (reqId, name) => { ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId, name })); await until(() => msgs.some((m) => m.type === 'created' && m.reqId === reqId), 15000); return msgs.find((m) => m.type === 'created' && m.reqId === reqId)?.sessionId; };
  const sidA = await create('a', 'Alpha'), sidB = await create('b', 'Bravo'), sidC = await create('c', 'Charlie');
  const killSessions = async () => {
    for (const sid of [sidA, sidB, sidC].filter(Boolean)) ws.send(JSON.stringify({ type: 'kill', sessionId: sid }));
    await until(() => [sidA, sidB, sidC].filter(Boolean).every((sid) => msgs.some((m) => (m.type === 'killed' || m.type === 'exited') && m.sessionId === sid)), 8000);
  };
  let chrome = null, P1 = null;
  // the suite ends what it started, on every path: the two fake-claude sessions live under dtach and would outlive the server
  try {
  if (!ok(gateOf(sidA) && gateOf(sidB) && verdictOf(sidC), 'three chat sessions (Alpha, Bravo, Charlie) were created on the fake claude', journal.slice(-600))) return;
  await sleep(1200);

  // ── headless chrome, the desktop page ──
  // B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${path.join(ROOT, 'chrome')}`, '--window-size=1280,900', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'], env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
  procs.add(chrome);
  let target = null; for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page'); } catch { } if (!target) await sleep(250); }
  if (!ok(!!target, 'chrome exposed a CDP page target')) return;
  const client = async (wsUrl) => {
    const cdp = new WebSocket(wsUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
    let seq = 0; const pend = new Map();
    cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
    const ev = async (js) => {
      const r = await send('Runtime.evaluate', { expression: `(async () => { const app = window.app, wm = app.wm; const rect = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, top: r.top, width: r.width, height: r.height, right: r.right, bottom: r.bottom }; }; const chats = () => [...wm.windows.values()].filter((w) => w.type === 'chat'); const sidOf = (id) => (app.sessions.get(id) || {}).sessionId || null; const bySid = (sid) => chats().find((w) => sidOf(w.id) === sid) || null; const disp = (el) => getComputedStyle(el).display; ${js} })()`, returnByValue: true, awaitPromise: true });
      if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw');
      return r.result?.result?.value;
    };
    await send('Page.enable'); await send('Runtime.enable');
    return { send, ev, close: () => { try { cdp.close(); } catch { } } };
  };
  const bootOk = async (X) => { for (let i = 0; i < 120; i++) { try { if (await X.ev('if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]);')) return true; } catch { } await sleep(250); } return false; };
  P1 = await client(target.webSocketDebuggerUrl);
  await P1.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard would cover the chrome on an empty runner
  await P1.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await P1.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  if (!ok(verdictOf(await bootOk(P1)), 'the app booted in headless chrome (desktop, 1280×900)')) return;
  await sleep(1500);
  const ev = P1.ev;
  const S = JSON.stringify;
  const mouse = (type, x, y, extra = {}) => P1.send('Input.dispatchMouseEvent', { type, x, y, ...extra });
  const click = async (pt) => { await mouse('mouseMoved', pt.x, pt.y); await mouse('mousePressed', pt.x, pt.y, { button: 'left', clickCount: 1 }); await mouse('mouseReleased', pt.x, pt.y, { button: 'left', clickCount: 1 }); await sleep(250); };
  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const clearToasts = () => ev(`document.getElementById('global-toasts')?.remove(); document.querySelectorAll('.taskbar-context-menu').forEach((m) => m.remove()); return true;`);
  /** The toast whose body contains `text` (its body, its action button's label and rect), or null. */
  const toastWith = (text) => ev(`const t = [...document.querySelectorAll('.global-toast')].find((x) => (x.querySelector('.global-toast-body')?.textContent || '').includes(${S(text)})); if (!t) return null; const a = t.querySelector('.global-toast-action'); return { body: t.querySelector('.global-toast-body').textContent, action: a ? a.textContent : null, actionRect: a ? rect(a) : null };`);
  const menuItems = () => ev(`const m = document.querySelector('.taskbar-context-menu'); if (!m) return null; return [...m.querySelectorAll(':scope > .taskbar-context-menu-item')].map((el) => ({ label: el.textContent.trim(), rect: rect(el) }));`);

  /** Both windows closed and reopened: A SNAPPED LEFT (the real snap), B free on the right (the dbg scene). */
  const scene = async () => {
    await clearToasts();
    await ev(`for (const w of [...wm.windows.values()]) wm.closeWindow(w.id); return true;`);
    await until(() => ev('return wm.windows.size === 0;'), 5000);
    await ev(`app.attachSession(${S(sidA)}, 'Alpha', ${S(ROOT)}, { mode: 'chat', backend: 'claude' }); return true;`);
    await until(() => ev(`return !!bySid(${S(sidA)});`), 10000);
    await ev(`app.attachSession(${S(sidB)}, 'Bravo', ${S(ROOT)}, { mode: 'chat', backend: 'claude' }); return true;`);
    await until(() => ev(`return !!bySid(${S(sidB)});`), 10000);
    return ev(`const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}); wm._applySnap(A.id, 'left'); A._isSnapped = true; B.element.style.left = '700px'; B.element.style.top = '80px'; B.element.style.width = '480px'; B.element.style.height = '360px'; B._isSnapped = false; B._preSnapBounds = null; wm._captureGridBounds(B); wm.activeWindowId = B.id; return new Promise((res) => setTimeout(() => res({ A: A.id, B: B.id, a: rect(A.element), b: rect(B.element), aBar: rect(A.titleBar), bBar: rect(B.titleBar), bTitle: rect(B.titleSpan), aIcon: rect(A.titleBar.querySelector('.window-icon-stack')), aContent: rect(A.content), ws: rect(wm.workspace) }), 450));`);
  };
  /** A real title-bar drag: press B's title span, `steps` moves, optionally hold, release. */
  const drag = async (from, to, { steps = 14, holdMs = 0 } = {}) => {
    await mouse('mouseMoved', from.x, from.y);
    await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 });
    let snapShown = null;
    for (let i = 1; i <= steps; i++) {
      const x = from.x + (to.x - from.x) * (i / steps), y = from.y + (to.y - from.y) * (i / steps);
      await mouse('mouseMoved', x, y, { button: 'left', buttons: 1 }); await sleep(35);
    }
    if (holdMs) { const t0 = Date.now(); while (Date.now() - t0 < holdMs) { await mouse('mouseMoved', to.x, to.y, { button: 'left', buttons: 1 }); await sleep(150); } }
    snapShown = await ev('return wm.snapIndicator.style.display !== \'none\' && wm.snapIndicator.style.display !== \'\';');
    await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 });
    await sleep(650); // past the 220 ms snap animation + the bounds capture
    return { snapShown };
  };
  const state = (ids) => ev(`const A = wm.windows.get(${S(ids.A)}), B = wm.windows.get(${S(ids.B)}); const ch = B._tabChain || A._tabChain; const host = ch && wm.windows.get(ch.tabs[0]); return { chain: !!(B._tabChain || A._tabChain), layout: ch ? ch.layout : 'free', a: rect(A.element), b: rect(B.element), bOff: { left: B.element.offsetLeft, top: B.element.offsetTop, width: B.element.offsetWidth, height: B.element.offsetHeight }, bSnapped: !!B._isSnapped, bDisplay: disp(B.element), zones: wm._getSnapZones(4) };`);
  const sameRect = (x, y, tol) => near(x.left, y.left, tol) && near(x.top, y.top, tol) && near(x.width, y.width, tol) && near(x.height, y.height, tol);
  const zoneRect = (z) => ({ left: z.left, top: z.top, width: z.width, height: z.height });
  const layoutPx = (o) => ({ left: o.left, top: o.top, width: o.width, height: o.height });

  // ── 14 · THE SPLIT KEEPS EVERY TAB ON ITS SIDE (inc-mv4q1u6b-ksyh, the owner 2026-10-12: "这个分屏的逻辑非常诡异，为啥在
  // 右侧的标签页分屏后跑到左侧了") — defined here, run LAST; SPLIT_UX_ONLY=sides runs it alone. A 1100×800 desk, a REAL
  // click on the strip's ⫿ button; the panes' rects, the halves' tabs, the focus; then a 390×844 phone client.
  const sidesLegs = async () => {
    console.log('— 14 · the split keeps every tab on its side (inc-mv4q1u6b-ksyh)');
    const png = async (X, name) => { const dir = process.env.SPLIT_UX_PNG_DIR; if (!dir) return; const r = await X.send('Page.captureScreenshot', { format: 'png' }); if (r.result?.data) fs.writeFileSync(path.join(dir, name), Buffer.from(r.result.data, 'base64')); };
    const NAMES = { [sidA]: 'Alpha', [sidB]: 'Bravo', [sidC]: 'Charlie' };
    await P1.send('Page.bringToFront');
    await P1.send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    await sleep(300);
    // the chats `sids` as ONE tabs chain in that strip order (the first the host) at a free rect; `show` = the tabs switched to, in order
    const group = async (sids, show) => {
      await clearToasts();
      await ev(`app.settings.set('window.mergeDropLayout', 'tabs'); for (const w of [...wm.windows.values()]) wm.closeWindow(w.id); return true;`);
      await until(() => ev('return wm.windows.size === 0;'), 5000);
      for (const sid of sids) { await ev(`app.attachSession(${S(sid)}, ${S(NAMES[sid])}, ${S(ROOT)}, { mode: 'chat', backend: 'claude' }); return true;`); await until(() => ev(`return !!bySid(${S(sid)});`), 10000); }
      await sleep(300);
      await ev(`const W = ${S(sids)}.map(bySid); const A = W[0]; if (A._isSnapped || A.isMaximized) { A._isSnapped = false; A._preSnapBounds = null; } A.element.style.left = '40px'; A.element.style.top = '40px'; A.element.style.width = '980px'; A.element.style.height = '600px'; wm._captureGridBounds(A); wm.createTabChain(A, W[1]); for (const w of W.slice(2)) wm.addToTabChain(A._tabChain, w); const ch = A._tabChain; for (const sid of ${S(show)}) wm.switchTab(ch, ch.tabs.indexOf(bySid(sid).id)); document.getElementById('global-toasts')?.remove(); return true;`);
      await sleep(400);
    };
    const look = () => ev(`const ch = bySid(${S(sidA)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const tb = host.titleBar; const b = tb.querySelector(':scope > .tab-split-btn'); const pane = (sid) => { const w = bySid(sid); return w && w._tabChain === ch && disp(w.content) !== 'none' ? rect(w.content) : null; }; return { layout: ch.layout, pair: ch.split ? ch.split.pair.map(sidOf) : null, left: ch.split ? ch.split.left.map(sidOf) : null, right: ch.split ? ch.split.right.map(sidOf) : null, order: ch.order.map(sidOf), active: sidOf(ch.tabs[ch.active]), focus: sidOf(wm.activeWindowId), halves: [...tb.querySelectorAll('.tab-strip-half')].map((h) => ({ side: h.dataset.side, tabs: [...h.querySelectorAll('.tab-item')].map((t) => sidOf(t.dataset.winId)) })), strip: [...tb.querySelectorAll('.tab-item')].map((t) => ({ sid: sidOf(t.dataset.winId), x: t.getBoundingClientRect().left })).sort((p, q) => p.x - q.x).map((t) => t.sid), panes: Object.fromEntries(ch.tabs.map((id) => [sidOf(id), pane(sidOf(id))])), titles: Object.fromEntries(ch.tabs.map((id) => [sidOf(id), String(wm.windows.get(id).title || '')])), btn: b ? { r: rect(b), title: b.title } : null };`);
    // the button's words: the partner on the side the click will give it, by its name (the attach name, or the window title
    // a later rename gave it — the words are written at render / switch, a rename does not rewrite them)
    const says = (x, side, sid) => !!(x.btn && (side === 'left' ? /^Show side by side — .+ on the left, this tab on the right$/ : /^Show side by side — this tab on the left, .+ on the right$/).test(x.btn.title) && [NAMES[sid], String(x.titles[sid] || '').split(' — ')[0]].some((n) => n && x.btn.title.includes(n)));
    const L = (sids) => sids.map((x) => (x === sidA ? 'A' : x === sidB ? 'B' : x === sidC ? 'C' : x)).join(',');
    const sideBySide = (x, l, r) => !!(x.panes[l] && x.panes[r] && x.panes[l].right <= x.panes[r].left + 8 && x.panes[l].width > 150 && x.panes[r].width > 150);
    // ① the incident: [A, B], B active (B on the RIGHT of the strip) ⇒ the button ⇒ A LEFT, B RIGHT, the focus on B
    await group([sidA, sidB], [sidB]);
    const b0 = await look();
    ok(b0.layout === 'tabs' && L(b0.strip) === 'A,B' && b0.active === sidB && gateOf(b0.btn) && verdictOf(says(b0, 'left', sidA)), `14① the scene: tabs [A, B], B active; the ⫿ button says "${b0.btn && b0.btn.title}" (the partner on ITS side)`, S(b0));
    await png(P1, 'before.png');
    if (b0.btn) await click(centre(b0.btn.r));
    await sleep(400);
    const b1 = await look();
    const t1 = await toastWith('Side by side');
    ok(b1.layout === 'split' && L(b1.pair) === 'A,B' && verdictOf(sideBySide(b1, sidA, sidB)), `14① the click ⇒ A's pane LEFT, B's pane RIGHT (A ${b1.panes[sidA] && Math.round(b1.panes[sidA].left)}–${b1.panes[sidA] && Math.round(b1.panes[sidA].right)}, B ${b1.panes[sidB] && Math.round(b1.panes[sidB].left)}–${b1.panes[sidB] && Math.round(b1.panes[sidB].right)}) — B stays on the side it sat on`, S(b1));
    ok(S(b1.halves) === S([{ side: 'left', tabs: [sidA] }, { side: 'right', tabs: [sidB] }]) && L(b1.strip) === 'A,B', '14① the halves: [A] | [B] — the strip order unchanged', S(b1.halves));
    ok(b1.active === sidB && b1.focus === sidB, '14① the focus stays on B (the tab the user acted on)', S({ active: b1.active, focus: b1.focus }));
    ok(gateOf(t1) && gateOf(/ \| /.test(t1.body)) && gateOf([NAMES[sidA], b1.titles[sidA].split(' — ')[0]].some((n) => t1.body.split(' | ')[0].includes(n))) && verdictOf([NAMES[sidB], b1.titles[sidB].split(' — ')[0]].some((n) => t1.body.split(' | ')[1].includes(n))), `14① the toast names the panes left | right: "${t1 && t1.body}"`, S(t1));
    await png(P1, 'after.png');
    // CONTROL: the pre-fix door on the same scene (splitActive's old call — the guest always on the right) ⇒ B's pane LEFT
    await group([sidA, sidB], [sidB]);
    await ev(`const ch = bySid(${S(sidA)})._tabChain; wm.bindSplit(bySid(${S(sidB)}), bySid(${S(sidA)}), { side: 'right', focus: 'anchor' }); return true;`);
    await sleep(400);
    const k1 = await look();
    ok(k1.layout === 'split' && L(k1.pair) === 'B,A' && verdictOf(sideBySide(k1, sidB, sidA)), '14① CONTROL: the pre-fix door puts B (the RIGHT tab) in the LEFT pane — the owner\'s incident; the leg sees it', S(k1));
    // ② the mirror: [A, B], A active ⇒ A LEFT, B RIGHT, the focus on A
    await group([sidA, sidB], [sidB, sidA]);
    const m0 = await look();
    ok(m0.layout === 'tabs' && m0.active === sidA && gateOf(m0.btn) && verdictOf(says(m0, 'right', sidB)), `14② the mirror scene: A active; the button says "${m0.btn && m0.btn.title}"`, S(m0));
    if (m0.btn) await click(centre(m0.btn.r));
    await sleep(400);
    const m1 = await look();
    ok(m1.layout === 'split' && L(m1.pair) === 'A,B' && gateOf(sideBySide(m1, sidA, sidB)) && m1.focus === sidA && S(m1.halves) === S([{ side: 'left', tabs: [sidA] }, { side: 'right', tabs: [sidB] }]), '14② the click ⇒ A LEFT, B RIGHT, the focus on A', S(m1));
    // ③ [A, B, C], C active, B the most recent ⇒ B LEFT, C RIGHT; A stays left of B (halves [A, B] | [C])
    await group([sidA, sidB, sidC], [sidB, sidC]);
    const r0 = await look();
    ok(r0.layout === 'tabs' && L(r0.strip) === 'A,B,C' && r0.active === sidC && gateOf(r0.btn) && verdictOf(says(r0, 'left', sidB)), `14③ the scene: tabs [A, B, C], C active, B the most recent; the button says "${r0.btn && r0.btn.title}"`, S(r0));
    // B-9cd4 ② the ⫿ words name a window by its LIVE name: a rename of the partner B re-words the button at once (wm.setTitle —
    // the rename door the tab label already follows); the pre-fix words were written at render / switch only
    const renamed = 'Renamed Bravo';
    const rn = await ev(`const ch = bySid(${S(sidA)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const b = host.titleBar.querySelector(':scope > .tab-split-btn'); const B = bySid(${S(sidB)}); const before = b.title; wm.setTitle(B.id, ${S(renamed)} + ' — ' + (String(B.title).split(' — ')[1] || '')); const r = b.getBoundingClientRect(); const tb = host.titleBar.getBoundingClientRect(); return { before, title: b.title, aria: b.getAttribute('aria-label'), tab: (host.titleBar.querySelector('.tab-item[data-win-id="' + B.id + '"] .tab-label') || {}).textContent || '', r: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, tb: { x: tb.left, y: tb.top, w: tb.width, h: tb.height } };`);
    ok(gateOf(rn.title.includes(renamed)) && !rn.before.includes(renamed) && rn.aria === rn.title && gateOf(/ on the left, this tab on the right$/.test(rn.title)) && verdictOf(rn.tab.startsWith(renamed)), `14③ B-9cd4 a rename of the partner re-words the ⫿ button at once: "${rn.before}" → "${rn.title}"`, S(rn));
    if (process.env.SPLIT_UX_PNG_DIR) { // the hovered button + its title attribute (a native tooltip never paints into a CDP screenshot — the caption is the attribute, read live)
      await P1.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: rn.r.x, y: rn.r.y });
      await ev(`const ch = bySid(${S(sidA)})._tabChain; const b = wm.windows.get(ch.tabs[0]).titleBar.querySelector(':scope > .tab-split-btn'); const cap = document.createElement('div'); cap.id = 'vs-tip-evidence'; cap.textContent = 'title attribute: ' + b.title; cap.style.cssText = 'position:fixed;left:' + Math.max(0, ${rn.tb.x}) + 'px;top:' + (${rn.tb.y} + ${rn.tb.h} + 6) + 'px;z-index:2147483647;background:#ffffe1;color:#000;border:1px solid #777;font:12px sans-serif;padding:3px 6px;'; document.body.appendChild(cap); return true;`);
      await sleep(200);
      const shot = await P1.send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, rn.tb.x), y: Math.max(0, rn.tb.y - 4), width: Math.min(1100, rn.tb.w + 8), height: rn.tb.h + 40, scale: 1 } });
      if (shot.result?.data) fs.writeFileSync(path.join(process.env.SPLIT_UX_PNG_DIR, 'tooltip.png'), Buffer.from(shot.result.data, 'base64'));
      await ev(`document.getElementById('vs-tip-evidence')?.remove(); return true;`);
    }
    if (r0.btn) await click(centre(r0.btn.r));
    await sleep(400);
    const r1 = await look();
    ok(r1.layout === 'split' && L(r1.pair) === 'B,C' && gateOf(sideBySide(r1, sidB, sidC)) && !r1.panes[sidA], '14③ the click ⇒ B LEFT, C RIGHT (A hidden on the left side)', S(r1));
    ok(S(r1.halves) === S([{ side: 'left', tabs: [sidA, sidB] }, { side: 'right', tabs: [sidC] }]) && L(r1.strip) === 'A,B,C' && r1.focus === sidC, '14③ the halves [A, B] | [C] — the strip [A, B, C] unchanged, no tab crossed it (the guest-alone creation gave [B | A, C]); the focus on C', S({ halves: r1.halves, strip: r1.strip, focus: r1.focus }));
    // ④ the phone (≤ 768 px the halves dissolve into ONE strip): the same chain from the server, the sides still hold
    const deskId14 = await ev('return app.desktopManager ? app.desktopManager.activeDesktopId : null;');
    const recOnDisk = () => { try { const d = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'layouts.json'), 'utf8')); const st = (deskId14 && d.desktops && d.desktops[deskId14] && d.desktops[deskId14].autoSave) || d.autoSave; const w = ((st && st.windows) || []).find((x) => x.tabChain && !x.isTabGuest); return w ? w.tabChain : null; } catch { return null; } };
    await ev(`const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; return lm._doAutoSave();`);
    ok(verdictOf(await until(() => { const c = recOnDisk(); return !!(c && c.layout === 'split' && c.split && Array.isArray(c.split.left) && c.split.left.length === 2); }, 8000)), '14④ the [A, B | C] split is on disk before the phone boots', S(recOnDisk()));
    const created = await P1.send('Target.createTarget', { url: 'about:blank', newWindow: true });
    let pt = null; for (let i = 0; i < 40 && !pt; i++) { try { pt = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page' && t.id === created.result.targetId); } catch { } if (!pt) await sleep(150); }
    if (!ok(!!pt, '14④ a phone page target')) return;
    const P = await client(pt.webSocketDebuggerUrl);
    try {
      await P.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
      await P.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await P.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
      await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      await P.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
      if (!ok(verdictOf(await bootOk(P)), '14④ the app booted on the phone page (390×844)')) return;
      if (deskId14) await P.ev(`const dm = app.desktopManager; if (dm && dm.activeDesktopId !== ${S(deskId14)}) await dm.switchTo(${S(deskId14)}); return true;`);
      ok(verdictOf(await until(() => P.ev("const c = chats().find((w) => w._tabChain); return !!(c && c._tabChain.layout === 'split');"), 15000)), '14④ the phone restored the chain WITH the split');
      // B-9cd4 ① BEFORE any pick the phone paints the group: the frame carries the active mark (the ONE window a phone shows)
      // and the focus names the chain's active tab C — the pre-fix boot left the mark on a hidden guest frame (a blank screen)
      await sleep(800);
      const ph0 = await P.ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); const marks = [...document.querySelectorAll('.window.window-active')].map((e) => [...wm.windows.values()].find((w) => w.element === e)?.id || '?'); const r = host.element.getBoundingClientRect(); const pane = wm.windows.get(ch.tabs[ch.active]).content.getBoundingClientRect(); return { activeId: sidOf(wm.activeWindowId), chainActive: sidOf(ch.tabs[ch.active]), host: sidOf(host.id), marks: marks.map(sidOf), hostRect: { w: r.width, h: r.height }, pane: { w: pane.width, h: pane.height }, disp: getComputedStyle(host.element).display };`);
      ok(ph0.chainActive === sidC && ph0.activeId === sidC && L(ph0.marks) === L([ph0.host]) && ph0.disp !== 'none' && ph0.hostRect.w > 300 && ph0.pane.w > 300 && ph0.pane.h > 300, `14④ B-9cd4 the phone's FIRST paint (no pick) is the group's frame showing its active tab C (the split verdict's active pane) — never a blank screen`, S(ph0));
      await png(P, 'phone.png');
      // a phone booted on the record shows the group once a window of it is picked (the switcher's tap = focusWindow)
      await P.ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; wm.focusWindow(ch.tabs[ch.active]); return true;`);
      await sleep(800);
      const ph = await P.ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); const items = [...host.titleBar.querySelectorAll('.tab-item')].filter((t) => t.getBoundingClientRect().width > 0); return { left: ch.split.left.map(sidOf), right: ch.split.right.map(sidOf), strip: items.map((t) => ({ sid: sidOf(t.dataset.winId), x: t.getBoundingClientRect().left, y: t.getBoundingClientRect().top })).sort((p, q) => (Math.abs(p.y - q.y) > 8 ? p.y - q.y : p.x - q.x)).map((t) => t.sid), halvesShown: [...host.titleBar.querySelectorAll('.tab-strip-half')].filter((h) => h.getBoundingClientRect().width > 0).length, shown: ch.tabs.filter((id) => disp(wm.windows.get(id).content) !== 'none').map(sidOf), isMobile: !!app.isMobile };`);
      ok(gateOf(ph.isMobile) && L(ph.left) === 'A,B' && L(ph.right) === 'C', '14④ the phone\'s model keeps the sides [A, B] | [C]', S(ph));
      ok(L(ph.strip) === 'A,B,C' && ph.halvesShown === 0 && ph.shown.length === 1, `14④ the phone draws ONE strip (the halves dissolved) in the strip order ${L(ph.strip)} — the sides still hold; one pane shown`, S(ph));
      await png(P, 'phone-picked.png');
    } finally {
      P.close();
      await P1.send('Target.closeTarget', { targetId: created.result.targetId });
      await P1.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    }
  };
  if (process.env.SPLIT_UX_ONLY === 'sides') { await sidesLegs(); return; }

  // ── 1 · G1 ──
  console.log('— 1 · G1: B dragged LEFT, released on the RIGHT half of A\'s title bar ⇒ a move, never a split');
  {
    const ids = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    // below the 30 px top snap band, still on A's title bar: an ordinary free drop
    const yLow = Math.min(ids.aBar.bottom - 2, ids.ws.top + 33);
    ok(yLow - ids.ws.top >= 30 && yLow < ids.aBar.bottom && yLow > ids.aBar.top, `the release row (${Math.round(yLow - ids.ws.top)} px into the workspace) is on A's title bar and outside the snap band`, S({ aBar: ids.aBar, ws: ids.ws }));
    const to = { x: ids.aBar.left + ids.aBar.width * 0.8, y: yLow };
    const d = await drag(from, to);
    const st = await state(ids);
    const dx = to.x - from.x, dy = to.y - from.y;
    ok(!st.chain && st.layout === 'free', 'no chain — the drop on the right half of A\'s bar did not split (2.369.160: layout=split, B on the RIGHT)', S(st));
    ok(st.bDisplay === 'flex', 'B is still its own window (display flex)', st.bDisplay);
    ok(st.b.width > 0 && ids.b.left - st.b.left > 300, `B moved LEFT by ${Math.round(ids.b.left - st.b.left)} px (> 300)`, S({ before: ids.b, after: st.b }));
    ok(gateOf(near(st.b.left, ids.b.left + dx, 8)) && verdictOf(near(st.b.top, ids.b.top + dy, 8)), `B sits where the pointer carried it (Δ ${Math.round(dx)}, ${Math.round(dy)}; ±8 px)`, S({ want: { left: ids.b.left + dx, top: ids.b.top + dy }, got: st.b, snapShown: d.snapShown }));
    ok(!st.bSnapped && !d.snapShown, 'no snap indicator at release, B not snapped (a free drop)', S(d));
    ok(verdictOf(sameRect(st.a, ids.a, 1)), 'A did not move', S({ before: ids.a, after: st.a }));
  }
  console.log('— 1a · the §1 path exactly: released at the centre row of A\'s bar, INSIDE the top snap band');
  {
    const ids = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    const to = { x: ids.aBar.left + ids.aBar.width * 0.8, y: ids.aBar.top + ids.aBar.height / 2 };
    const zone = await ev(`return wm._getSnapZone(${to.x}, ${to.y});`);
    const d = await drag(from, to);
    const st = await state(ids);
    ok(!st.chain, 'no chain (2.369.160 split here with the snap indicator showing)', S(st));
    ok(st.bDisplay === 'flex' && ids.b.left - st.b.left > 300, `B moved left ${Math.round(ids.b.left - st.b.left)} px, still its own window`, S(st.b));
    ok(gateOf(zone) && gateOf(d.snapShown) && gateOf(st.bSnapped) && verdictOf(sameRect(layoutPx(st.bOff), zoneRect(st.zones[zone]), 2)), `B took the '${zone}' snap the indicator promised (±2 px)`, S({ zone, snapShown: d.snapShown, got: st.bOff, want: zone && st.zones[zone] }));
    ok(verdictOf(sameRect(st.a, ids.a, 1)), 'A did not move', S({ before: ids.a, after: st.a }));
  }

  // ── 2 · G2 ──
  console.log('— 2 · G2: released at workspace.left + 12 over A\'s title bar ⇒ the LEFT snap, never a split');
  {
    const ids = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    const to = { x: ids.ws.left + 12, y: Math.min(ids.aBar.bottom - 2, ids.ws.top + 33) };
    const onA = await ev(`const el = document.elementFromPoint(${to.x}, ${to.y}); const A = wm.windows.get(${S(ids.A)}); return !!(el && A.titleBar.contains(el));`);
    ok(verdictOf(onA), 'the release point is on A\'s title bar (elementFromPoint before the drag)');
    const d = await drag(from, to);
    const st = await state(ids);
    ok(!st.chain, 'no chain — the edge drop did not split (2.369.160: pair [B,A] shadowing the snap)', S(st));
    ok(gateOf(d.snapShown) && gateOf(st.bSnapped) && verdictOf(sameRect(layoutPx(st.bOff), zoneRect(st.zones.left), 2)), 'B = wm._getSnapZones(4).left (±2 px), B._isSnapped', S({ got: st.bOff, want: st.zones.left, snapShown: d.snapShown, bSnapped: st.bSnapped }));
    ok(verdictOf(sameRect(st.a, ids.a, 1)), 'A did not move', S({ before: ids.a, after: st.a }));
  }

  // ── 3 · the body NEGATIVE ──
  console.log('— 3 · no body zone: B dragged into A\'s content and held 1.5 s ⇒ still no split');
  {
    const ids = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    const to = { x: ids.aContent.left + ids.aContent.width / 2, y: ids.aContent.top + ids.aContent.height / 2 };
    const d = await drag(from, to, { holdMs: 1500 });
    const st = await state(ids);
    ok(!st.chain, 'no chain after a 1.5 s hold over A\'s body (R1: no drag-time split of any kind)', S(st));
    ok(st.bDisplay === 'flex' && gateOf(near(st.b.left, ids.b.left + (to.x - from.x), 8)) && verdictOf(near(st.b.top, ids.b.top + (to.y - from.y), 8)), 'B moved with the pointer (±8 px)', S({ b: st.b, dx: to.x - from.x, dy: to.y - from.y, snapShown: d.snapShown }));
    ok(verdictOf(sameRect(st.a, ids.a, 1)), 'A did not move');
  }

  // ── 4 · the merge, then the explicit second step ──
  console.log('— 4 · the merge is the only drag exception; side by side is the second, explicit step');
  let ids4 = null;
  {
    const ids = ids4 = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    const to = centre(ids.aIcon);
    await mouse('mouseMoved', from.x, from.y);
    await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 });
    for (let i = 1; i <= 14; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / 14, from.y + (to.y - from.y) * i / 14, { button: 'left', buttons: 1 }); await sleep(35); }
    await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 });
    await sleep(200);
    const m = await ev(`const A = wm.windows.get(${S(ids.A)}), B = wm.windows.get(${S(ids.B)}); const ch = A._tabChain; const host = ch && wm.windows.get(ch.tabs[0]); const btn = host && host.titleBar.querySelector(':scope > .tab-split-btn'); return { same: !!ch && ch === B._tabChain, layout: ch && ch.layout, tabs: ch && ch.tabs, btn: !!btn, pulse: !!(btn && btn.classList.contains('pulse')), btnDisp: btn ? disp(btn) : null, pressed: btn ? btn.getAttribute('aria-pressed') : null };`);
    ok(gateOf(m.same) && m.layout === 'tabs' && m.tabs.length === 2, 'B dropped on A\'s icon stack ⇒ ONE tabs chain (the merge is untouched)', S(m));
    ok(gateOf(m.btn) && m.btnDisp !== 'none' && gateOf(m.pulse) && m.pressed === 'false', 'the strip carries the .tab-split-btn, pulsing once (.pulse), aria-pressed=false', S(m));
    const tt = await toastWith('Grouped as tabs');
    ok(gateOf(tt) && tt.action === 'Show side by side', 'a toast "Grouped as tabs" with a "Show side by side" button', S(tt));
    if (!tt || !tt.actionRect) return;
    await click(centre(tt.actionRect));
    await sleep(300);
    const s = await ev(`const A = wm.windows.get(${S(ids.A)}), B = wm.windows.get(${S(ids.B)}); const ch = A._tabChain; const host = wm.windows.get(ch.tabs[0]); const strip = [...host.titleBar.querySelectorAll('.tab-item')]; const glyphs = [...host.titleBar.querySelectorAll('.tab-split-glyph')]; const g = glyphs[0]; const probe = (c) => { const p = document.createElement('div'); p.style.background = c; document.body.appendChild(p); const v = getComputedStyle(p).backgroundColor; p.remove(); return v; }; return { layout: ch.layout, pair: ch.split && ch.split.pair, active: ch.tabs[ch.active], strip: strip.map((t) => t.dataset.winId), glyphs: glyphs.length, glyphBetween: (() => { if (!g) return false; const d = host.element.querySelector(':scope > .tab-split-divider'); if (!d) return false; const gr = g.getBoundingClientRect(), dr = d.getBoundingClientRect(); const tl = strip.find((t) => t.dataset.winId === ch.split.pair[0]).getBoundingClientRect(), trr = strip.find((t) => t.dataset.winId === ch.split.pair[1]).getBoundingClientRect(); return Math.abs((gr.left + gr.width / 2) - (dr.left + dr.width / 2)) <= 1 && tl.right <= gr.left + 1 && trr.left >= gr.right - 1; })(), glyphHidden: g ? g.getAttribute('aria-hidden') : null, panes: strip.filter((t) => t.classList.contains('tab-pane')).map((t) => ({ id: t.dataset.winId, sid: sidOf(t.dataset.winId), got: getComputedStyle(t, '::before').backgroundColor })), probe: { A: probe(${S(C.ownerColor(sidA))}), B: probe(${S(C.ownerColor(sidB))}) }, aLeft: rect(A.content).left, bLeft: rect(B.content).left };`);
    ok(s.layout === 'split' && S(s.pair) === S([ids.A, ids.B]) && s.active === ids.B, 'one click ⇒ split, pair [A, B]: the active B stays on the RIGHT, where the strip has it (inc-mv4q1u6b-ksyh — the old rule put it LEFT)', S(s));
    ok(s.bLeft > s.aLeft, `B's pane is drawn right of A's (${Math.round(s.bLeft)} > ${Math.round(s.aLeft)})`, S(s));
    ok(S(s.strip) === S(s.pair), 'the strip\'s tab order == the pane order (tab-item data-win-id sequence)', S({ strip: s.strip, pair: s.pair }));
    ok(s.glyphs === 1 && gateOf(s.glyphBetween) && s.glyphHidden === 'true', 'exactly ONE .tab-split-glyph, between the two pane tabs — over the divider, ±1 px (split tabs v2: the halves\' boundary) — aria-hidden', S(s));
    const pa = s.panes.find((p) => p.sid === sidA), pb = s.panes.find((p) => p.sid === sidB);
    ok(s.panes.length === 2 && gateOf(pa) && gateOf(pb) && pa.got === s.probe.A && pb.got === s.probe.B && s.probe.A !== s.probe.B, `each pane tab's underline = ownerColor(its session) as computed colours (Alpha ${s.probe.A}, Bravo ${s.probe.B})`, S(s.panes));
  }

  // ── 5 · the badge: Unsplit / Swap ──
  console.log('— 5 · the same button is the badge: Swap left and right / Unsplit');
  {
    const ids = ids4;
    await clearToasts();
    const b = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const btn = host.titleBar.querySelector(':scope > .tab-split-btn'); return { on: btn.classList.contains('on'), pressed: btn.getAttribute('aria-pressed'), r: rect(btn), title: btn.title };`);
    ok(gateOf(b.on) && b.pressed === 'true', 'in the split the button is .on + aria-pressed=true (the badge)', S(b));
    await click(centre(b.r));
    let items = await menuItems();
    ok(gateOf(items) && S(items.map((i) => i.label)) === S(['Unsplit', 'Swap left and right']), 'clicking it opens a menu: Unsplit / Swap left and right', S(items));
    if (items) await click(centre(items.find((i) => i.label === 'Swap left and right').rect));
    const sw = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); return { pair: ch.split && ch.split.pair, strip: [...host.titleBar.querySelectorAll('.tab-item')].map((t) => t.dataset.winId) };`);
    ok(S(sw.pair) === S([ids.B, ids.A]) && S(sw.strip) === S([ids.B, ids.A]), 'Swap ⇒ pair [B, A] and the strip follows [B, A]', S(sw));
    const before = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); return { host: rect(host.element), btn: rect(host.titleBar.querySelector(':scope > .tab-split-btn')) };`);
    await click(centre(before.btn));
    items = await menuItems();
    if (items) await click(centre(items.find((i) => i.label === 'Unsplit').rect));
    const un = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const btn = host.titleBar.querySelector(':scope > .tab-split-btn'); return { layout: ch.layout, tabs: ch.tabs.length, host: rect(host.element), on: btn && btn.classList.contains('on'), pressed: btn && btn.getAttribute('aria-pressed'), glyphs: host.titleBar.querySelectorAll('.tab-split-glyph').length };`);
    ok(un.layout === 'tabs' && un.tabs === 2 && un.glyphs === 0, 'Unsplit ⇒ back to tabs (both still in the group, no glyph)', S(un));
    ok(verdictOf(sameRect(un.host, before.host, 1)), 'the host rect is unchanged (±1 px)', S({ before: before.host, after: un.host }));
    ok(un.on === false && un.pressed === 'false', 'the button is back in its entry state (no .on, aria-pressed=false)', S(un));
  }

  // ── 6 · Undo ──
  console.log('— 6 · every announced split is undoable; a stale undo SAYS so');
  {
    const ids = await scene();
    await ev(`const A = wm.windows.get(${S(ids.A)}), B = wm.windows.get(${S(ids.B)}); wm.bindSplit(A, B, { announce: true }); return true;`);
    await sleep(250);
    const names = await ev(`return [wm.windows.get(${S(ids.A)}).title, wm.windows.get(${S(ids.B)}).title];`);
    const tt = await toastWith('Side by side');
    ok(verdictOf(await ev(`return wm.windows.get(${S(ids.A)})._tabChain?.layout === 'split';`)), 'bindSplit(A, free B, {announce}) split them');
    ok(gateOf(tt) && gateOf(tt.body.includes(names[0])) && gateOf(tt.body.includes(names[1])) && tt.action === 'Undo', 'the toast names both windows and carries an Undo button', S({ tt, names }));
    if (tt && tt.actionRect) await click(centre(tt.actionRect));
    await sleep(300);
    let st = await state(ids);
    ok(!st.chain && st.bDisplay === 'flex', 'Undo ⇒ B is a free window again', S(st));
    ok(verdictOf(sameRect(st.b, ids.b, 2)), 'B is back at its pre-split rect (±2 px)', S({ before: ids.b, after: st.b }));
    ok(verdictOf(sameRect(st.a, ids.a, 2)), 'A did not move', S({ before: ids.a, after: st.a }));
    // from a tabs chain, through the button
    await clearToasts();
    await ev(`wm.createTabChain(wm.windows.get(${S(ids.A)}), wm.windows.get(${S(ids.B)})); return true;`);
    await sleep(300);
    const t0 = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); return { layout: ch.layout, host: rect(host.element), btn: rect(host.titleBar.querySelector(':scope > .tab-split-btn')) };`);
    await click(centre(t0.btn));
    const tt2 = await toastWith('Side by side');
    ok(t0.layout === 'tabs' && gateOf(await ev(`return wm.windows.get(${S(ids.A)})._tabChain.layout === 'split';`)) && gateOf(tt2) && tt2.action === 'Undo', 'the button split the tabs chain and offered Undo', S(tt2));
    if (tt2 && tt2.actionRect) await click(centre(tt2.actionRect));
    const u2 = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = ch && wm.windows.get(ch.tabs[0]); return { layout: ch && ch.layout, tabs: ch && ch.tabs.length, host: host && rect(host.element) };`);
    ok(u2.layout === 'tabs' && u2.tabs === 2 && verdictOf(sameRect(u2.host, t0.host, 1)), 'Undo ⇒ tabs again, nothing moved (host ±1 px)', S({ before: t0.host, after: u2 }));
    // a STALE undo: the pair changed before the click
    await clearToasts();
    await click(centre(t0.btn));
    const tt3 = await toastWith('Side by side');
    await ev(`wm.swapSplit(wm.windows.get(${S(ids.A)})._tabChain); return true;`);
    if (tt3 && tt3.actionRect) await click(centre(tt3.actionRect));
    const stale = await toastWith('Nothing to undo');
    const lay = await ev(`return wm.windows.get(${S(ids.A)})._tabChain.layout;`);
    ok(gateOf(stale) && lay === 'split', 'a stale Undo (the pair was swapped first) ⇒ the "Nothing to undo any more" toast, the split left alone — never silent', S({ stale, lay }));
  }

  // ── 7 · the divider ──
  console.log('— 7 · the divider: brighter than a border, lit on hover, right-click = the two verbs');
  {
    await clearToasts();
    const d0 = await ev(`const ch = chats()[0]._tabChain; const host = wm.windows.get(ch.tabs[0]); const d = host.element.querySelector(':scope > .tab-split-divider'); return { layout: ch.layout, r: rect(d), rest: getComputedStyle(d).backgroundColor, border: getComputedStyle(host.element).borderTopColor };`);
    await mouse('mouseMoved', d0.r.left + d0.r.width / 2, d0.r.top + d0.r.height / 2);
    await sleep(400);
    const hov = await ev(`const ch = chats()[0]._tabChain; const d = wm.windows.get(ch.tabs[0]).element.querySelector(':scope > .tab-split-divider'); return { hover: getComputedStyle(d).backgroundColor, matches: d.matches(':hover') };`);
    ok(d0.layout === 'split' && d0.rest !== d0.border, `at rest the divider (${d0.rest}) differs from the window border (${d0.border})`, S(d0));
    ok(gateOf(hov.matches) && hov.hover !== d0.border && hov.hover !== d0.rest, `hovered it lights up (${hov.hover})`, S(hov));
    const cx = d0.r.left + d0.r.width / 2, cy = d0.r.top + d0.r.height / 2;
    await mouse('mousePressed', cx, cy, { button: 'right', clickCount: 1 });
    await mouse('mouseReleased', cx, cy, { button: 'right', clickCount: 1 });
    await sleep(250);
    const items = await menuItems();
    ok(gateOf(items) && S(items.map((i) => i.label)) === S(['Unsplit', 'Swap left and right']), 'right-click on the divider ⇒ Unsplit / Swap left and right', S(items));
    const still = await ev(`return chats()[0]._tabChain.layout;`);
    ok(still === 'split', 'the right press did not start a divider drag or change the layout', still);
    await clearToasts();
    await mouse('mouseMoved', 640, 880);
  }

  // ── 8 · two clients ──
  console.log('— 8 · a second desktop client sees the same split and follows a swap');
  const deskId = await ev('return app.desktopManager ? app.desktopManager.activeDesktopId : null;');
  const layoutsPath = path.join(wt, 'data', 'layouts.json');
  const chainFromDisk = () => { try { const d = JSON.parse(fs.readFileSync(layoutsPath, 'utf8')); const st = (deskId && d.desktops && d.desktops[deskId] && d.desktops[deskId].autoSave) || d.autoSave; const w = ((st && st.windows) || []).find((x) => x.tabChain && !x.isTabGuest); return w ? w.tabChain : null; } catch { } return null; };
  const view = (X) => X.ev(`const c = chats().find((w) => w._tabChain); if (!c) return null; const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); return { layout: ch.layout, pair: ch.split ? ch.split.pair.map(sidOf) : null, strip: [...host.titleBar.querySelectorAll('.tab-item')].map((t) => sidOf(t.dataset.winId)), grid: host.element.classList.contains('tab-split') };`);
  const newPage = async () => {
    const created = await P1.send('Target.createTarget', { url: 'about:blank', newWindow: true }); // its OWN window: a background tab is hidden (no rAF) — two visible desktops are two windows
    let pt = null; for (let i = 0; i < 40 && !pt; i++) { try { pt = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page' && t.id === created.result.targetId); } catch { } if (!pt) await sleep(150); }
    return pt ? { X: await client(pt.webSocketDebuggerUrl), targetId: created.result.targetId } : null;
  };
  const saveNow = async () => {
    const want = await view(P1);
    await ev(`const lm = app.layoutManager; lm._userDirty = true; lm._lastUserInputAt = Date.now(); lm._lastSentJson = null; return lm._doAutoSave();`);
    return until(() => { const c = chainFromDisk(); return !!(c && c.layout === want.layout && (!want.pair || (c.split && c.split.pair.length === 2))); }, 8000);
  };
  {
    ok(verdictOf(await saveNow()), 'the desktop client\'s split reached data/layouts.json');
    const p2 = await newPage();
    if (!ok(!!p2, 'a second page target (desktop client 2)')) return;
    const Q = p2.X;
    await Q.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await Q.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await Q.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    if (!ok(verdictOf(await bootOk(Q)), 'the second desktop client booted')) return;
    if (deskId) await Q.ev(`const dm = app.desktopManager; if (dm && dm.activeDesktopId !== ${S(deskId)}) await dm.switchTo(${S(deskId)}); return true;`);
    const vis = [await ev('return document.visibilityState;'), await Q.ev('return document.visibilityState;')];
    ok(vis[0] === 'visible' && vis[1] === 'visible', 'both desktop clients are VISIBLE (two windows, not two tabs)', S(vis));
    const v1 = await view(P1);
    const got = await until(async () => S(await view(Q)) === S(v1), 15000, 200);
    const v2 = await view(Q);
    ok(gateOf(got) && v1.layout === 'split' && verdictOf(v2.grid), 'client 2 shows the same split: layout, pair and strip order (as sessions)', S({ v1, v2 }));
    ok(S(v2.strip) === S(v2.pair), 'client 2\'s strip is in visual order too', S(v2));
    // client 2 applies nothing while its own boot restore settles (layout.js: _restoring + a 5 s cooldown after
    // restoreLayout — a broadcast landing inside it is DROPPED, never deferred: a pre-existing gate, reported, not
    // this lane's) — the swap is made once client 2 is past it, the way a person reaches for a second window
    ok(verdictOf(await until(() => Q.ev('return app.layoutManager._restoring === false;'), 15000, 100)), 'client 2 finished its boot restore (its layout-sync gate is open)');
    // swap on client 1 through its badge (a real click ⇒ a user-caused save)
    const br = await ev(`const ch = chats().find((w) => w._tabChain)._tabChain; return rect(wm.windows.get(ch.tabs[0]).titleBar.querySelector(':scope > .tab-split-btn'));`);
    await click(centre(br));
    const items = await menuItems();
    if (items) await click(centre(items.find((i) => i.label === 'Swap left and right').rect));
    const v1s = await view(P1);
    ok(S(v1s.pair) === S([...v1.pair].reverse()), 'client 1 swapped (its own view)', S({ v1, v1s }));
    const followed = await until(async () => S(await view(Q)) === S(v1s), 15000, 200);
    const v2s = await view(Q);
    ok(gateOf(followed) && gateOf(v2s.grid) && S(v2s.strip) === S(v2s.pair), 'client 2 followed the swap — pair AND strip reversed (the chainSyncKey carries the pair order ⇒ a structural rebuild)', S({ v1s, v2s }));
    await sleep(4000);
    const late1 = await view(P1), late2 = await view(Q);
    ok(S(late1) === S(v1s) && S(late2) === S(v1s), 'four seconds later neither client reverted (no echo ping-pong — the §6b guards)', S({ late1, late2 }));
    ok(verdictOf(await Q.ev('return app.layoutManager._userDirty !== true;')), 'client 2 never became a user-dirty writer (it only applied)');
    Q.close(); await P1.send('Target.closeTarget', { targetId: p2.targetId });
  }

  // ── 9 · the phone ──
  console.log('— 9 · the phone shows one pane, no button / glyph, and never flattens the split');
  {
    await P1.send('Page.bringToFront');
    ok(verdictOf(await saveNow()), 'the swapped split is on disk before the phone boots');
    const want = await view(P1);
    const pp = await newPage();
    if (!ok(!!pp, 'a phone page target')) return;
    const P = pp.X;
    await P.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await P.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await P.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', platform: 'iPhone' });
    await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await P.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    if (!ok(verdictOf(await bootOk(P)), 'the app booted on the phone page (390×844)')) return;
    if (deskId) await P.ev(`const dm = app.desktopManager; if (dm && dm.activeDesktopId !== ${S(deskId)}) await dm.switchTo(${S(deskId)}); return true;`);
    const has = await until(() => P.ev("const c = chats().find((w) => w._tabChain); return !!(c && c._tabChain.layout === 'split');"), 15000);
    ok(verdictOf(has), 'the phone restored the chain WITH the split in its model');
    const ph = await P.ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); const members = ch.tabs.map((id) => wm.windows.get(id)); const shown = members.filter((w) => w && disp(w.content) !== 'none').map((w) => w.id); const vis = (sel) => [...document.querySelectorAll(sel)].filter((el) => disp(el) !== 'none' && el.getBoundingClientRect().width > 0).length; return { layout: ch.layout, pair: ch.split && ch.split.pair.map(sidOf), shown: shown.length, narrow: wm._mobileLayout(), isMobile: app.isMobile, btnVisible: vis('.tab-split-btn'), glyphVisible: vis('.tab-split-glyph') };`);
    ok(ph.layout === 'split' && S(ph.pair) === S(want.pair) && gateOf(ph.narrow) && verdictOf(ph.isMobile), 'the phone\'s model says split with the same pair (narrow, isMobile)', S({ ph, want }));
    ok(ph.shown === 1, 'the phone DISPLAYS one pane', S(ph));
    ok(ph.btnVisible === 0 && ph.glyphVisible === 0, 'no .tab-split-btn / .tab-split-glyph visible on the phone', S(ph));
    // L8 (split tabs v2): the phone keeps ONE strip — the halves dissolve, the tabs read left then right in one row
    const ph8 = await P.ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; const host = wm.windows.get(ch.tabs[0]); const halves = [...host.titleBar.querySelectorAll('.tab-strip-half')]; const tabs = [...host.titleBar.querySelectorAll('.tab-item')].map((t) => ({ sid: sidOf(t.dataset.winId), r: t.getBoundingClientRect() })); return { halfDisp: halves.map((h) => disp(h)), sides: ch.split ? [...ch.split.left, ...ch.split.right].map(sidOf) : null, byX: [...tabs].sort((a, b) => a.r.left - b.r.left).map((t) => t.sid), tops: [...new Set(tabs.map((t) => Math.round(t.r.top)))], tbDisp: disp(host.titleBar) };`);
    ok(ph8.halfDisp.length === 2 && gateOf(ph8.halfDisp.every((d) => d === 'contents')) && ph8.tbDisp === 'flex' && ph8.tops.length === 1 && S(ph8.byX) === S(ph8.sides), 'L8 the phone shows ONE strip: the halves dissolve (display: contents), the title bar is a flex row, the tabs sit in one row reading left then right', S(ph8));
    await P.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 400 }] });
    await P.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await sleep(100);
    ok(verdictOf(await P.ev('return app.layoutManager._userDirty === true;')), 'a real tap made the phone user-dirty (its save is a user-caused save)');
    const saved = await P.ev(`const lm = app.layoutManager; lm._lastSentJson = null; const st = lm.captureState(); const w = st.windows.find((x) => x.tabChain && !x.isTabGuest); await lm._doAutoSave(); return w && w.tabChain;`);
    ok(gateOf(saved) && saved.layout === 'split' && gateOf(saved.split) && saved.split.pair.length === 2, 'the phone\'s captureState carries the split verbatim', S(saved));
    await sleep(1200);
    const disk = chainFromDisk();
    ok(gateOf(disk) && disk.layout === 'split' && gateOf(disk.split) && disk.split.pair.length === 2, 'after the phone\'s save, data/layouts.json still says split (never flattened)', S(disk));
    const desk = await view(P1);
    ok(desk.layout === 'split' && gateOf(desk.grid) && S(desk.pair) === S(want.pair), 'the desktop client still shows the same split after the phone\'s broadcast', S(desk));
    P.close(); await P1.send('Target.closeTarget', { targetId: pp.targetId });
  }

  // ── 10 · command mode ──
  console.log('— 10 · command mode: Ctrl+\\ v toggles side by side, V swaps');
  {
    await P1.send('Page.bringToFront');
    await clearToasts();
    await ev(`const c = chats().find((w) => w._tabChain); const ch = c._tabChain; wm.unbindSplit(ch); wm.activeWindowId = ch.tabs[ch.active]; return true;`);
    const key = async (k) => {
      await P1.send('Input.dispatchKeyEvent', { type: 'keyDown', key: '\\', code: 'Backslash', windowsVirtualKeyCode: 220, modifiers: 2 });
      await P1.send('Input.dispatchKeyEvent', { type: 'keyUp', key: '\\', code: 'Backslash', windowsVirtualKeyCode: 220, modifiers: 2 });
      await sleep(80);
      const shift = k === k.toUpperCase();
      await P1.send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: 'Key' + k.toUpperCase(), text: k, windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), modifiers: shift ? 8 : 0 });
      await P1.send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: 'Key' + k.toUpperCase(), windowsVirtualKeyCode: k.toUpperCase().charCodeAt(0), modifiers: shift ? 8 : 0 });
      await sleep(300);
    };
    const cm = () => ev(`const ch = chats().find((w) => w._tabChain)._tabChain; return { layout: ch.layout, pair: ch.split ? [...ch.split.pair] : null, active: ch.tabs[ch.active], order: [...ch.order] };`);
    const c0 = await cm();
    await key('v');
    const c1 = await cm();
    ok(c0.layout === 'tabs' && c1.layout === 'split' && gateOf(c1.pair.includes(c0.active)) && S(c1.pair) === S(c0.order.filter((x) => c1.pair.includes(x))) && S(c1.order) === S(c0.order), 'Ctrl+\\ v on a tabs chain ⇒ side by side, the active tab with its partner each on the side the strip has them (the strip unchanged)', S({ c0, c1 }));
    await key('v');
    const c2 = await cm();
    ok(c2.layout === 'tabs', 'Ctrl+\\ v again ⇒ back to tabs', S(c2));
    await key('v');
    const c3 = await cm();
    await key('V');
    const c4 = await cm();
    ok(c3.layout === 'split' && c4.layout === 'split' && S(c4.pair) === S([...c3.pair].reverse()), 'Ctrl+\\ V ⇒ left and right swapped', S({ c3, c4 }));
  }

  // ── 11 · r1: the verifier's three ──
  console.log('— 11 · r1: the strip button names the partner it will use; the merge toast never lies; the menu keeps the focus');
  {
    // ② the merge toast is withdrawn when the split is taken through the strip button
    const ids = await scene();
    const from = { x: ids.bTitle.left + ids.bTitle.width / 2, y: ids.bBar.top + ids.bBar.height / 2 };
    const to = centre(ids.aIcon);
    await mouse('mouseMoved', from.x, from.y);
    await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 });
    for (let i = 1; i <= 14; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / 14, from.y + (to.y - from.y) * i / 14, { button: 'left', buttons: 1 }); await sleep(35); }
    await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 });
    await sleep(250);
    const mt = await toastWith('Grouped as tabs');
    ok(gateOf(mt) && mt.action === 'Show side by side', '11② the merge raised "Grouped as tabs" [Show side by side]', S(mt));
    const br = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; return rect(wm.windows.get(ch.tabs[0]).titleBar.querySelector(':scope > .tab-split-btn'));`);
    await click(centre(br));
    const after = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; return ch && ch.layout;`);
    const stale = await toastWith('Grouped as tabs');
    ok(after === 'split' && stale === null, '11② the strip button split the group AND withdrew the "Grouped as tabs" toast (r0: it stayed up, its action a silent no-op)', S({ after, stale }));
    ok(!!(await toastWith('Side by side')), '11② the split\'s own Undo toast is the one left');
    // its action, if it ever runs after the split happened elsewhere (a remote apply), SAYS so
    await clearToasts();
    await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; wm.unbindSplit(ch); wm._afterUserMerge(ch); ch.layout = 'split'; ch.split = { pair: [ch.tabs[0], ch.tabs[1]], ratio: 0.5, dir: 'row' }; wm._normalizeChain(ch); wm._applyChainLayout(ch); wm._renderTabBar(ch); return true;`);
    const mt2 = await toastWith('Grouped as tabs');
    if (mt2 && mt2.actionRect) await click(centre(mt2.actionRect));
    const said = await toastWith('Already shown side by side');
    ok(gateOf(mt2) && verdictOf(said), '11② the stale merge toast\'s action ⇒ "Already shown side by side" (never silence)', S({ mt2, said }));
    // … and when the group is gone
    await clearToasts();
    await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; wm.unbindSplit(ch); wm._afterUserMerge(ch); wm._detachFromChain(ch, ${S(ids.B)}); return true;`);
    const mt3 = await toastWith('Grouped as tabs');
    if (mt3 && mt3.actionRect) await click(centre(mt3.actionRect));
    const gone = await toastWith('The tab group changed');
    ok(gateOf(mt3) && gateOf(gone) && verdictOf(await ev(`return !wm.windows.get(${S(ids.A)})._tabChain;`)), '11② the group dissolved before the click ⇒ its action says "The tab group changed…"', S({ mt3, gone }));

    // ① three tabs [Alpha, Bravo, Charlie]; a split then an unsplit; a plain tab click must re-label the button
    await clearToasts();
    await ev(`app.attachSession(${S(sidC)}, 'Charlie', ${S(ROOT)}, { mode: 'chat', backend: 'claude' }); return true;`);
    await until(() => ev(`return !!bySid(${S(sidC)});`), 10000);
    const idC = await ev(`return bySid(${S(sidC)}).id;`);
    await ev(`const A = wm.windows.get(${S(ids.A)}), B = wm.windows.get(${S(ids.B)}), Cw = wm.windows.get(${S(idC)}); if (A._tabChain) wm._detachFromChain(A._tabChain, B.id); wm.createTabChain(A, B); wm.addToTabChain(A._tabChain, Cw); const ch = A._tabChain; wm.switchTab(ch, ch.tabs.indexOf(A.id)); wm.splitActive(ch); wm.unbindSplit(ch); return true;`);
    await sleep(300);
    const tabRect = (id) => ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const t = [...host.titleBar.querySelectorAll('.tab-item')].find((x) => x.dataset.winId === ${S(id)}); return t ? rect(t) : null;`);
    const b0 = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const btn = wm.windows.get(ch.tabs[0]).titleBar.querySelector(':scope > .tab-split-btn'); return { tabs: ch.tabs.length, layout: ch.layout, title: btn && btn.title };`);
    ok(b0.tabs === 3 && b0.layout === 'tabs', '11① a 3-tab chain in tabs after split + unsplit', S(b0));
    const tb = await tabRect(ids.B);
    if (tb) await click(centre(tb));
    const b1 = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; const btn = wm.windows.get(ch.tabs[0]).titleBar.querySelector(':scope > .tab-split-btn'); const partner = wm.windows.get((${C.splitPartner.toString()})(ch, ch.recent)); return { active: ch.tabs[ch.active], order: [...ch.order], recent: ch.recent, partnerId: partner && partner.id, partnerTitle: partner && String(partner.title || ''), title: btn && btn.title, aria: btn && btn.getAttribute('aria-label'), btn: btn && rect(btn), others: ch.tabs.filter((x) => partner && x !== partner.id && x !== ch.tabs[ch.active]).map((x) => String(wm.windows.get(x).title || '')) };`);
    ok(b1.active === ids.B && gateOf(b1.partnerId) && b1.partnerId !== ids.B, '11① the Bravo tab click made Bravo active; splitPartner names another tab', S(b1));
    ok(gateOf(b1.title) && gateOf(b1.partnerTitle) && gateOf(b1.title.includes(b1.partnerTitle)) && !b1.others.some((o) => o && b1.title.includes(o + ' on the right')) && b1.aria === b1.title, `11① the button's title/aria-label names splitPartner's window "${b1.partnerTitle}" (r0: the stale name from before the switch)`, S(b1));
    if (b1.btn) await click(centre(b1.btn));
    const p1 = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; return { layout: ch.layout, pair: ch.split && ch.split.pair };`);
    ok(p1.layout === 'split' && S(p1.pair) === S(b1.order.filter((x) => x === ids.B || x === b1.partnerId)), '11① the click used the partner the tooltip named: pair = Bravo and that window in strip order', S({ p1, b1 }));

    // ③ right-click the Alpha tab ⇒ Show side by side ▸ Beside Charlie ⇒ pair [A, C], the focus stays on A
    await clearToasts();
    await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; wm.unbindSplit(ch); return true;`);
    await sleep(200);
    const ta = await tabRect(ids.A);
    const nameC = await ev(`return String(wm.windows.get(${S(idC)}).title || '').split(' — ')[0];`);
    if (ta) { const pt = centre(ta); await mouse('mouseMoved', pt.x, pt.y); await mouse('mousePressed', pt.x, pt.y, { button: 'right', clickCount: 1 }); await mouse('mouseReleased', pt.x, pt.y, { button: 'right', clickCount: 1 }); await sleep(250); }
    const row = await ev(`const m = document.querySelector('.taskbar-context-menu'); if (!m) return null; const r = [...m.querySelectorAll(':scope > .taskbar-context-menu-item')].find((el) => el.firstChild && String(el.firstChild.textContent).startsWith('Show side by side')); return r ? rect(r) : null;`);
    ok(!!row, '11③ the Alpha tab\'s menu has "Show side by side ▸"', S(row));
    if (row) { await mouse('mouseMoved', row.left + 10, row.top + row.height / 2); await sleep(250); }
    const item = await ev(`const m = document.querySelector('.taskbar-context-menu'); const it = m && [...m.querySelectorAll('.taskbar-context-menu .taskbar-context-menu .taskbar-context-menu-item')].find((el) => el.textContent.includes(${S(nameC)})); return it ? rect(it) : null;`);
    if (item) { const pt = centre(item); await mouse('mouseMoved', pt.x - 20, pt.y); await mouse('mouseMoved', pt.x, pt.y); await click(pt); }
    const f = await ev(`const ch = wm.windows.get(${S(ids.A)})._tabChain; return { layout: ch.layout, pair: ch.split && ch.split.pair, active: ch.tabs[ch.active], wmActive: wm.activeWindowId };`);
    ok(gateOf(item) && f.layout === 'split' && S(f.pair) === S([ids.A, idC]), '11③ "Beside Charlie" ⇒ pair [Alpha, Charlie]', S({ item, f }));
    ok(f.active === ids.A && f.wmActive === ids.A, '11③ the focus stays on the right-clicked Alpha (r0: it moved to Charlie)', S(f));
    await clearToasts();
  }

  // ── 12 · SPLIT TABS v2 (docs/design-split-ux.zh.md §8, inc-muhfb5al-jzk6, 2026-09-25) ──
  // The owner: "首先并排之后tab列表都在左侧，比较难看出来哪边是哪个tab。其次我没法拖动tab重排序，最后我只能调整右侧展示的tab而无法调整左侧的。"
  // + "以后从窗口打开文件路径/本地链接的时候默认side by side展示吧 … 也都加入设置选项"
  console.log('— 12 · split tabs v2: the strip halves, both sides switchable, tab drag, links side by side, the two settings');
  {
    await P1.send('Page.bringToFront');
    await clearToasts();
    fs.writeFileSync(path.join(ROOT, 'notes.txt'), '# notes\n\none\ntwo\nthree\n');
    fs.writeFileSync(path.join(ROOT, 'data.csv'), 'a,b\n1,2\n');
    fs.mkdirSync(path.join(ROOT, 'sub'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'sub', 'x.txt'), 'x\n');
    const tagFn = `const tag = (id) => { const w = wm.windows.get(id); return sidOf(id) || (w ? w.type + ':' + String(w._filePath || w._explorerPath || '').split('/').pop() : id); };`;
    /** A, B, C as ONE chain on a known host rect (tabs; A shown); every other window closed. */
    const v2scene = () => ev(`document.getElementById('global-toasts')?.remove(); for (const w of [...wm.windows.values()]) { if (w.type !== 'chat') wm.closeWindow(w.id); } for (const w of chats()) { if (w._tabChain) wm._detachFromChain(w._tabChain, w.id); } const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}), Cw = bySid(${S(sidC)}); A.element.style.left = '20px'; A.element.style.top = '20px'; A.element.style.width = '1100px'; A.element.style.height = '560px'; A._isSnapped = false; wm._captureGridBounds(A); wm.createTabChain(A, B); wm.addToTabChain(A._tabChain, Cw); wm.switchTab(A._tabChain, A._tabChain.tabs.indexOf(A.id)); wm.focusWindow(A.id); return { A: A.id, B: B.id, C: Cw.id };`);
    /** The chain of window A as sessions / window tags, the halves, the panes, the divider (viewport px). */
    const v2 = (X, aSid = sidA) => X.ev(`${tagFn} const A = bySid(${S(aSid)}); const ch = A && A._tabChain; if (!ch) return { chain: false }; const host = wm.windows.get(ch.tabs[0]); const tb = host.titleBar; const div = host.element.querySelector(':scope > .tab-split-divider'); const pane = (id) => { const w = wm.windows.get(id); return w ? rect(w.content) : null; }; return { chain: true, layout: ch.layout, pair: ch.split ? ch.split.pair.map(tag) : null, left: ch.split ? ch.split.left.map(tag) : null, right: ch.split ? ch.split.right.map(tag) : null, order: ch.order.map(tag), active: tag(ch.tabs[ch.active]), wmActive: tag(wm.activeWindowId), halves: [...tb.querySelectorAll('.tab-strip-half')].map((h) => ({ side: h.dataset.side, r: rect(h), tabs: [...h.querySelectorAll('.tab-item')].map((t) => tag(t.dataset.winId)), disp: getComputedStyle(h).display })), strip: [...tb.querySelectorAll('.tab-item')].map((t) => ({ id: tag(t.dataset.winId), r: rect(t), shown: t.classList.contains('tab-pane') })), glyph: tb.querySelector('.tab-split-glyph') ? rect(tb.querySelector('.tab-split-glyph')) : null, divider: div ? rect(div) : null, panes: ch.split ? ch.split.pair.map(pane) : null, host: rect(host.element) };`);
    const tabAt = (st, id) => st.strip.find((t) => t.id === id);
    const cx = (r) => r.left + r.width / 2;
    /** A real tab drag: press, `steps` moves along the path, optional mid-drag probe, release. */
    const tabDrag = async (from, to, { steps = 12, mid = null } = {}) => {
      await mouse('mouseMoved', from.x, from.y);
      await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 });
      for (let i = 1; i <= steps; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / steps, from.y + (to.y - from.y) * i / steps, { button: 'left', buttons: 1 }); await sleep(30); }
      const m = mid ? await mid() : null;
      await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 });
      await sleep(350);
      return m;
    };
    const markerNow = () => ev(`const m = document.querySelector('.tab-insert-marker'); return m ? { side: m.dataset.side, index: Number(m.dataset.index), r: rect(m) } : null;`);
    const toDisk = (pred, ms = 8000) => until(() => { const c = chainFromDisk(); return !!(c && pred(c)); }, ms);

    // L1 — the halves on the panes' columns, following the divider LIVE
    const ids12 = await v2scene();
    const T = (id) => (id === ids12.A ? sidA : id === ids12.B ? sidB : id === ids12.C ? sidC : id);
    await ev(`wm.bindSplit(wm.windows.get(${S(ids12.A)}), wm.windows.get(${S(ids12.C)}), { side: 'right', focus: 'anchor' }); return true;`);
    await sleep(350);
    let s = await v2(P1);
    const L = s.halves.find((h) => h.side === 'left'), Rh = s.halves.find((h) => h.side === 'right');
    ok(s.layout === 'split' && S(s.left) === S([sidA, sidB]) && S(s.right) === S([sidC]) && S(s.pair) === S([sidA, sidC]), 'L1 the split is [A, B | C]: C alone on its side, every other tab with the anchor A (the creation rule)', S(s));
    ok(gateOf(L) && gateOf(Rh) && S(L.tabs) === S([sidA, sidB]) && S(Rh.tabs) === S([sidC]), 'L1 the strip is TWO halves, each listing ITS side in order', S(s.halves));
    const alignedAt = (x) => !!(x && x.glyph && x.divider && x.panes && near(cx(x.glyph), cx(x.divider), 1) && near(x.halves[1].r.left, x.panes[1].left, 1) && near(x.halves[0].r.right, x.panes[0].right, 1) && x.halves[0].r.left >= x.panes[0].left && x.halves[0].r.left <= x.panes[0].left + 14);
    ok(verdictOf(alignedAt(s)), `L1 the halves sit on the panes' columns: the glyph centre = the divider centre (${cx(s.glyph).toFixed(1)} vs ${cx(s.divider).toFixed(1)}), the right half starts at the right pane, the left half ends at the left pane (±1 px)`, S({ halves: s.halves.map((h) => h.r), glyph: s.glyph, divider: s.divider, panes: s.panes }));
    // a REAL divider drag: the strip boundary follows it frame by frame
    const d0 = s.divider, dy = d0.top + 200;
    await mouse('mouseMoved', cx(d0), dy); await mouse('mousePressed', cx(d0), dy, { button: 'left', clickCount: 1 });
    const live = [];
    for (const f of [0.42, 0.34, 0.28, 0.5, 0.66, 0.72]) {
      const x = s.host.left + s.host.width * f;
      await mouse('mouseMoved', x, dy, { button: 'left', buttons: 1 }); await sleep(70);
      const g = await v2(P1);
      live.push({ f, glyph: cx(g.glyph), divider: cx(g.divider), rightHalf: g.halves[1].r.left, rightPane: g.panes[1].left, ok: alignedAt(g) });
    }
    await mouse('mouseReleased', s.host.left + s.host.width * 0.72, dy, { button: 'left', clickCount: 1 }); await sleep(300);
    ok(live.length === 6 && gateOf(live.every((p) => p.ok)) && Math.abs(live[2].divider - live[5].divider) > 300, 'L1 DURING a real divider drag (6 frames, 28 % → 72 %) the strip boundary follows it: glyph centre = divider centre and the right half starts at the right pane, ±1 px, every frame (no JS per frame — the title bar is a subgrid)', S(live));
    // CONTROL: the same measurement with the subgrid rule neutered at runtime ⇒ the halves no longer follow the panes
    await ev(`const st = document.createElement('style'); st.id = 'vs-ctl-nosubgrid'; st.textContent = '.window.tab-split > .window-titlebar { display: flex !important; }'; document.head.appendChild(st); return true;`);
    await sleep(150);
    const ctl = await v2(P1);
    await ev(`document.getElementById('vs-ctl-nosubgrid')?.remove(); return true;`);
    ok(!alignedAt(ctl), 'L1 CONTROL: with the title bar a plain flex row (the subgrid rule neutered) the same measurement fails — it judges the layout, not a tautology', S({ halves: ctl.halves.map((h) => h.r), glyph: ctl.glyph, divider: ctl.divider, panes: ctl.panes }));

    // L1b (v2 verify r1, low ②) — a NARROW host at the widest ratio: no tab of the right half is PAINTED under the
    // window controls. As shipped a 640 px host dragged to 0.85 drew the right half's tab over □ — its column (95 px)
    // was narrower than the controls (89) + the badge, and the tail was reserved by a PADDING of a scroll box (which
    // paints its overflow into its padding). Now the right column keeps a floor (splitColumns: the controls + a tab's
    // room), the tail is a margin, and the badge steps aside on a tight column.
    const tailAt = () => ev(`const ch = wm.windows.get(${S(ids12.A)})._tabChain; const host = wm.windows.get(ch.tabs[0]); const tb = host.titleBar; const ctl = tb.querySelector(':scope > .window-controls'); const b0 = [...ctl.querySelectorAll('.win-btn')].find((b) => { const c = getComputedStyle(b); return c.display !== 'none' && c.visibility !== 'hidden'; }); const br = rect(b0); const at = (x, y) => document.elementFromPoint(x, y); const bh = at(br.left + br.width / 2, br.top + br.height / 2); const half = tb.querySelector('.tab-strip-half[data-side="right"]'); const hr = rect(half); const cr = rect(ctl); const tabs = [...half.querySelectorAll('.tab-item')].map((t) => { const r = rect(t); const l = Math.max(r.left, hr.left), rr = Math.min(r.right, hr.right); const h = rr - l > 2 ? at((l + rr) / 2, r.top + r.height / 2) : null; return { r, visL: l, visR: rr, vis: Math.max(0, rr - l), hit: !!(h && h.closest('.tab-item') === t) }; }); const badge = tb.querySelector(':scope > .tab-split-btn'); const dv = host.element.querySelector(':scope > .tab-split-divider'); return { ratio: ch.split.ratio, host: rect(host.element), divider: dv ? rect(dv) : null, half: hr, ctl: cr, b0: br, tabs, btnHit: !!(bh && b0.contains(bh)), paintsUnder: tabs.some((x) => x.vis > 0.5 && x.visR > cr.left + 0.5), badgeShown: !!badge && getComputedStyle(badge).display !== 'none', badge: badge ? rect(badge) : null, hidden: tb.classList.contains('split-btn-hidden') };`);
    await ev(`const A = wm.windows.get(${S(ids12.A)}); A.element.style.width = '640px'; wm._captureGridBounds(A); return true;`); await sleep(300);
    {
      const n0 = await v2(P1);
      const dv = n0.divider, y = dv.top + 150, x0 = cx(dv), x1 = n0.host.right - 3;
      await mouse('mouseMoved', x0, y); await mouse('mousePressed', x0, y, { button: 'left', clickCount: 1 });
      for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', x0 + (x1 - x0) * i / 6, y, { button: 'left', buttons: 1 }); await sleep(60); }
      await mouse('mouseReleased', x1, y, { button: 'left', clickCount: 1 }); await sleep(400);
    }
    const n1 = await tailAt();
    ok(gateOf(near(n1.ratio, 0.85, 0.001)) && verdictOf(near(n1.host.width, 640, 2)), `L1b a 640 px host, the divider dragged to the widest ratio (${n1.ratio})`, S({ ratio: n1.ratio, host: n1.host }));
    ok(!n1.paintsUnder && verdictOf(n1.btnHit), 'L1b no right-half tab is painted under the window controls — the first visible control button is the element at its own centre', S(n1));
    ok(n1.tabs.length === 1 && n1.tabs[0].vis >= 30 && verdictOf(n1.tabs[0].hit), `L1b …and the right half's tab still shows (${n1.tabs[0] && Math.round(n1.tabs[0].vis)} px) and is the element at its visible centre — the column's floor keeps a tab's room beside the controls (the ratio stays 0.85; the divider stops at the floor)`, S(n1));
    ok(!n1.badgeShown && verdictOf(n1.hidden), 'L1b the ⫿ badge steps aside when the right column cannot hold it beside the controls and a tab (the divider\'s right-click keeps Unsplit / Swap)', S(n1));
    // CONTROL: the as-shipped columns (no floor) and tail (a padding reservation, the badge kept) ⇒ the same measurement finds the tab under the controls
    await ev(`const ch = wm.windows.get(${S(ids12.A)})._tabChain; wm.windows.get(ch.tabs[0]).element.style.gridTemplateColumns = 'minmax(0, 0.85fr) 6px minmax(0, 0.15fr)'; const st = document.createElement('style'); st.id = 'vs-ctl-tail'; st.textContent = '.window.tab-split > .window-titlebar > .tab-bar-split > .tab-strip-half[data-side="right"] { margin-right: 0 !important; padding-right: calc(var(--split-ctl, 89px) + 30px) !important; } .window-titlebar.split-btn-hidden .tab-split-btn { display: inline-flex !important; }'; document.head.appendChild(st); return true;`);
    await sleep(250);
    const nc = await tailAt();
    await ev(`document.getElementById('vs-ctl-tail')?.remove(); const ch = wm.windows.get(${S(ids12.A)})._tabChain; wm._applyChainLayout(ch); return true;`);
    ok(verdictOf(nc.paintsUnder) || !nc.btnHit, 'L1b CONTROL: with the as-shipped columns and tail (no floor, a padding, the badge kept) the same measurement finds the tab painted under the controls — it judges the paint, not a tautology', S(nc));
    await ev(`const A = wm.windows.get(${S(ids12.A)}); A.element.style.width = '1100px'; wm._captureGridBounds(A); wm.setSplitRatio(A._tabChain, 0.5); return true;`); await sleep(400);
    const n2 = await tailAt();
    ok(gateOf(n2.badgeShown) && !n2.hidden && !n2.paintsUnder, 'L1b back on the 1100 px host at 0.5 the badge is back — it steps aside only while the column is too narrow', S(n2));

    // L2 — BOTH sides switchable: a tab of the LEFT half shows on the left, the right pane untouched
    s = await v2(P1);
    const rightPaneBefore = s.panes[1];
    await click(centre(tabAt(s, sidB).r));
    let s2 = await v2(P1);
    ok(S(s2.pair) === S([sidB, sidC]) && s2.active === sidB, 'L2 a click on B in the LEFT half shows B on the LEFT (pair [B, C]) — the owner: "I can only change the right side"', S(s2));
    ok(gateOf(sameRect(s2.panes[1], rightPaneBefore, 1)) && s2.pair[1] === sidC, 'L2 …and the right pane is untouched: still C, same rect (the retired D19 (a) replaced the non-anchor pane — C — instead)', S({ before: rightPaneBefore, after: s2.panes[1] }));
    ok(S(s2.left) === S([sidA, sidB]) && S(tabAt(s2, sidA) && [tabAt(s2, sidA).shown, tabAt(s2, sidB).shown, tabAt(s2, sidC).shown]) === S([false, true, true]), 'L2 the lists do not move; the strip marks each side\'s shown tab (B and C), A waits in the left half', S(s2.strip));

    // client 2 boots now (before the drags) and waits out its restore gate — the L3 / L6 follower
    ok(verdictOf(await saveNow()), 'the v2 scene reached data/layouts.json (client 2 boots from it)');
    const p2 = await newPage();
    if (!ok(!!p2, 'a second desktop client for the v2 legs')) return;
    const Q = p2.X;
    await Q.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
    await Q.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await Q.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    ok(verdictOf(await bootOk(Q)), 'client 2 booted');
    if (deskId) await Q.ev(`const dm = app.desktopManager; if (dm && dm.activeDesktopId !== ${S(deskId)}) await dm.switchTo(${S(deskId)}); return true;`);
    ok(verdictOf(await until(() => Q.ev('return app.layoutManager._restoring === false;'), 15000, 100)), 'client 2 is past its boot-restore gate');
    await P1.send('Page.bringToFront');

    // L3 — a drag WITHIN a half reorders; the order persists and reaches client 2 (in place)
    s = await v2(P1);
    const bA = tabAt(s, sidA).r, bB = tabAt(s, sidB).r;
    const mid3 = await tabDrag(centre(bB), { x: bA.left + 6, y: centre(bB).y }, { mid: markerNow });
    const s3 = await v2(P1);
    ok(gateOf(mid3) && mid3.side === 'left' && mid3.index === 0 && mid3.r.height > 8, 'L3 mid-drag an insertion marker shows the slot (left half, index 0)', S(mid3));
    ok(S(s3.left) === S([sidB, sidA]) && S(s3.pair) === S([sidB, sidC]) && s3.layout === 'split', 'L3 dragging B before A inside the LEFT half reorders it: left [B, A] — never a new split, the pair unchanged', S(s3));
    ok(!(await ev('return !!document.querySelector(".tab-insert-marker") || !!document.querySelector(".tab-item.tab-reordering");')), 'L3 the marker and the dragged mark are gone after the drop');
    ok(verdictOf(await toDisk((c) => c.split && Array.isArray(c.split.left) && c.split.left.length === 2 && c.split.right.length === 1 && Array.isArray(c.order))), 'L3 the reorder is PERSISTED: layouts.json carries the order and the side lists', S(chainFromDisk()));
    const f3 = await until(async () => { const q = await v2(Q); return q.chain && S(q.left) === S(s3.left) && S(q.right) === S(s3.right) && S(q.pair) === S(s3.pair); }, 15000, 200);
    const q3 = await v2(Q);
    ok(gateOf(f3) && q3.halves.length === 2 && S(q3.halves[0].tabs) === S([sidB, sidA]), 'L3 client 2 follows: the same side lists, pair and halves (a same-member change is applied IN PLACE)', S({ q3, s3 }));
    // CONTROL: the reorder path neutered at runtime ⇒ the same kind of drag changes nothing
    await sleep(1200); // client 2 takes the reorder first (it DROPS a layout-sync inside its 1 s post-apply gate — the pre-existing §7 gap, not this lane's)
    await ev(`wm.__moveOrig = wm.moveTabInChain; wm.moveTabInChain = () => false; return true;`);
    s = await v2(P1);
    await tabDrag(centre(tabAt(s, sidA).r), { x: tabAt(s, sidB).r.left + 6, y: centre(tabAt(s, sidA).r).y });
    const c3 = await v2(P1);
    await ev(`wm.moveTabInChain = wm.__moveOrig; delete wm.__moveOrig; return true;`);
    ok(S(c3.left) === S([sidB, sidA]), 'L3 CONTROL: with moveTabInChain neutered the same drag leaves left [B, A] — the leg judges the ONE mutation path', S(c3.left));
    await sleep(4000);
    const late1 = await v2(P1), late2 = await v2(Q);
    ok(S(late1.left) === S([sidB, sidA]) && S(late2.left) === S([sidB, sidA]) && S(late2.pair) === S(late1.pair), 'L3 four seconds later neither client reverted (the §6b guards: no echo ping-pong)', S({ l1: late1.left, l2: late2.left }));
    ok(verdictOf(await Q.ev('return app.layoutManager._userDirty !== true;')), 'L3 client 2 only applied (never a user-dirty writer)');

    // L11 (v2 verify r1, finding ①) — a REAL divider drag on client 2 ACROSS a structural change made on client 1
    // mid-drag (§6b guard 3 defers the record to the pointerup, then it is applied in place). The drag survives on
    // client 2 and reaches client 1 and the disk in ONE send; no echo. As shipped: applyChainRecord copied the
    // record's ratio (0.50) over the drag (0.15) and the apply's user-dirty clear dropped the pointerup's save —
    // client 2 snapped back one second later and nothing was persisted.
    {
      const ratioOf = (X) => X.ev(`const ch = bySid(${S(sidA)})._tabChain; return ch && ch.split ? ch.split.ratio : null;`);
      const counters = (X) => X.ev(`if (!window.__vsCnt) { window.__vsCnt = { send: 0, apply: 0, restore: 0 }; const s0 = app.ws.send.bind(app.ws); app.ws.send = (m) => { if (m && m.type === 'layout-sync') window.__vsCnt.send++; return s0(m); }; const a0 = wm.applyChainRecord.bind(wm); wm.applyChainRecord = (...x) => { window.__vsCnt.apply++; return a0(...x); }; const r0 = wm.restoreTabChain.bind(wm); wm.restoreTabChain = (...x) => { window.__vsCnt.restore++; return r0(...x); }; } const c = { ...window.__vsCnt }; window.__vsCnt.send = 0; window.__vsCnt.apply = 0; window.__vsCnt.restore = 0; return c;`);
      /** Client 2 drags the divider from where it is to `toF` of the host in 7 moves 60 ms apart; between move 4 and 5
       *  client 1 (keydown-marked, as a user) moves the first LEFT tab to the end of its side — and the leg waits until
       *  client 2 HOLDS that record (deferred, _pendingRemote). Returns the release instant. */
      const dragAcross = async (toF) => {
        const q = await v2(Q);
        const y = q.divider.top + 180, x0 = cx(q.divider), x1 = q.host.left + q.host.width * toF;
        await Q.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0, y });
        await Q.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: x0, y, button: 'left', clickCount: 1 });
        let held = false;
        for (let i = 1; i <= 7; i++) {
          await Q.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: x0 + (x1 - x0) * i / 7, y, button: 'left', buttons: 1 }); await sleep(60);
          if (i === 4) {
            await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' })); const ch = bySid(${S(sidA)})._tabChain; return wm.moveTabInChain(ch, ch.split.left[0], { side: 'left', index: ch.split.left.length - 1 });`);
            held = await until(() => Q.ev('return !!app.layoutManager._pendingRemote;'), 4000, 100);
          }
        }
        await Q.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: x1, y, button: 'left', clickCount: 1 });
        return { t0: Date.now(), held };
      };
      await Q.send('Page.bringToFront');
      await counters(Q); await counters(P1);
      const before11 = await v2(P1);
      const d11 = await dragAcross(0.15);
      await sleep(Math.max(0, d11.t0 + 1000 - Date.now()));
      const q1s = await ratioOf(Q);
      await sleep(Math.max(0, d11.t0 + 5000 - Date.now()));
      const q5s = await ratioOf(Q), p5s = await ratioOf(P1), disk5 = chainFromDisk();
      const cQ = await counters(Q), cP = await counters(P1);
      const q11 = await v2(Q), p11 = await v2(P1);
      ok(verdictOf(d11.held), 'L11 client 2 was HOLDING client 1\'s structural record while its pointer was down (§6b guard 3 — the scene the finding needs)');
      ok(S(p11.left) === S([...before11.left.slice(1), before11.left[0]]) && S(q11.left) === S(p11.left) && S(q11.pair) === S(p11.pair), 'L11 the reorder made on client 1 landed on both clients (applied in place on client 2)', S({ before: before11.left, p: p11.left, q: q11.left }));
      ok(gateOf(near(q1s, 0.15, 0.02)) && verdictOf(near(q5s, 0.15, 0.02)), `L11 client 2 KEEPS its drag: ${q1s} one second after the release, ${q5s} after five (as shipped: 0.50 — the record's ratio)`, S({ q1s, q5s }));
      ok(gateOf(near(p5s, 0.15, 0.02)) && gateOf(disk5) && gateOf(disk5.split) && verdictOf(near(disk5.split.ratio, 0.15, 0.02)), `L11 …and it reached client 1 (${p5s}) and data/layouts.json (${disk5 && disk5.split && disk5.split.ratio})`, S({ p5s, disk: disk5 && disk5.split }));
      ok(cQ.send === 1 && cQ.apply === 1 && cQ.restore === 0 && cP.send === 1 && cP.restore === 0, `L11 exactly ONE layout-sync from client 2 (the kept drag), one in-place apply there, no rebuild, and client 1 sent only its own reorder — no echo (client 2 ${S(cQ)}, client 1 ${S(cP)})`, S({ cQ, cP }));
      // CONTROL: the drag's hold neutered on client 2 (the as-shipped path) ⇒ the record's ratio wins, nothing leaves client 2
      await sleep(1500);
      await Q.ev('wm.__holdOrig = wm._holdSplitRatio; wm._holdSplitRatio = () => {}; return true;');
      await counters(Q); await counters(P1);
      const dc = await dragAcross(0.5);
      await sleep(Math.max(0, dc.t0 + 5000 - Date.now()));
      const qc = await ratioOf(Q), pc = await ratioOf(P1), diskc = chainFromDisk(), cQc = await counters(Q);
      await Q.ev('wm._holdSplitRatio = wm.__holdOrig; delete wm.__holdOrig; return true;');
      ok(gateOf(dc.held) && gateOf(near(qc, 0.15, 0.02)) && gateOf(near(pc, 0.15, 0.02)) && gateOf(diskc) && gateOf(near(diskc.split.ratio, 0.15, 0.02)) && cQc.send === 0, `L11 CONTROL: with the hold neutered on client 2 the same drag (0.15 → 0.50) snaps back to the record's ratio (${qc}), client 1 and the disk never learn it, client 2 sends nothing — the as-shipped loss`, S({ qc, pc, disk: diskc && diskc.split, cQc }));
      // back to 0.5 for the legs below (client 1 as a user; client 2 applies it in place)
      await sleep(1500);
      await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' })); wm.setSplitRatio(bySid(${S(sidA)})._tabChain, 0.5); return true;`);
      ok(verdictOf(await until(async () => near(await ratioOf(Q), 0.5, 0.01), 6000, 150)), 'L11 the ratio is back to 0.5 on client 2 (for the legs below)');
      await sleep(1500);
      await P1.send('Page.bringToFront');
    }

    // L4a (v2 verify r1, low ⑤ — the sentence the design now says): a PRESS shows a tab first (the browser rule), so a
    // POINTER drag always moves a SHOWN tab — the hidden B dragged across arrives shown on the right; only the keyboard /
    // API move (moveTabInChain with no press) keeps a hidden tab hidden.
    s = await v2(P1);
    ok(S(s.left) === S([sidB, sidA]) && S(s.right) === S([sidC]) && s.pair[0] === sidA, 'L4a the scene: left [B, A], right [C], B HIDDEN (the left side shows A)', S(s));
    await tabDrag(centre(tabAt(s, sidB).r), { x: tabAt(s, sidC).r.right + 30, y: centre(tabAt(s, sidB).r).y });
    const s4a = await v2(P1);
    ok(S(s4a.left) === S([sidA]) && S(s4a.right) === S([sidC, sidB]) && S(s4a.pair) === S([sidA, sidB]), 'L4a the HIDDEN B dragged across arrives SHOWN on the right (pair [A, B]): the press showed it, the move carried its display', S(s4a));
    await ev(`const ch = bySid(${S(sidA)})._tabChain; wm.moveTabInChain(ch, bySid(${S(sidB)}).id, { side: 'left', index: 0 }); return true;`); await sleep(200);
    const s4k = await v2(P1);
    await ev(`const ch = bySid(${S(sidA)})._tabChain; wm.moveTabInChain(ch, bySid(${S(sidA)}).id, { side: 'right' }); return true;`); await sleep(200);
    const s4h = await v2(P1);
    ok(S(s4k.pair) === S([sidB, sidC]) && S(s4h.right) === S([sidC, sidA]) && S(s4h.pair) === S([sidB, sidC]), 'L4a …while the API move keeps a hidden tab hidden: A (hidden) moved to the right side, the pair stays [B, C]', S({ s4k, s4h }));
    await ev(`const ch = bySid(${S(sidA)})._tabChain; wm.moveTabInChain(ch, bySid(${S(sidA)}).id, { side: 'left', index: 1 }); return true;`); await sleep(300);

    // L4 — across the boundary MOVES the tab; the last tab out of a side ends the split
    s = await v2(P1);
    const aR = tabAt(s, sidA).r, cR = tabAt(s, sidC).r;
    ok(S(s.left) === S([sidB, sidA]) && S(s.pair) === S([sidB, sidC]), 'L4 the scene: left [B, A] with A HIDDEN (the left side shows B)', S(s));
    const mid4 = await tabDrag(centre(aR), { x: cR.right + 30, y: centre(aR).y }, { mid: markerNow });
    const s4 = await v2(P1);
    ok(gateOf(mid4) && mid4.side === 'right', 'L4 mid-drag over the right half the marker is on the RIGHT side', S(mid4));
    ok(s4.layout === 'split' && S(s4.left) === S([sidB]) && S(s4.right) === S([sidC, sidA]) && S(s4.pair) === S([sidB, sidA]), 'L4 the HIDDEN A dragged across MOVES to the right side SHOWN (pair [B, A]): the press shows a tab first (the browser rule), so a pointer drag always moves a SHOWN tab and carries its display; the left shows B (v2 verify r1 ⑤ — only the keyboard / API move keeps a hidden tab hidden)', S(s4));
    const bR = tabAt(s4, sidB).r;
    await tabDrag(centre(bR), { x: tabAt(s4, sidA).r.right + 20, y: centre(bR).y });
    const s4b = await v2(P1);
    ok(gateOf(s4b.chain) && s4b.layout === 'tabs' && s4b.halves.length === 0 && s4b.order.length === 3 && s4b.order[2] === sidB, 'L4 dragging the LAST tab out of the left side ends the split: tabs, all three still grouped, B where it was dropped', S(s4b));

    // L5 — the first 8 px decide: vertical = the old detach path; horizontal-first = a reorder until it leaves the bar
    s = await v2(P1);
    const cT = tabAt(s, sidC).r;
    await tabDrag(centre(cT), { x: centre(cT).x + 12, y: centre(cT).y + 90 }, { steps: 10 });
    const s5 = await v2(P1);
    const cFree = await ev(`const w = bySid(${S(sidC)}); return { chain: !!w._tabChain, disp: getComputedStyle(w.element).display };`);
    ok(!cFree.chain && cFree.disp === 'flex' && gateOf(s5.chain) && !s5.order.includes(sidC), 'L5 a VERTICAL tab drag still pulls the tab out as its own window (the pre-v2 detach, |dy| > 30)', S({ cFree, s5 }));
    // re-group C, then a drag that starts HORIZONTAL and is then pulled 90 px down OUT of the bar TEARS OFF
    // (inc-muly2izg-cks3, 2026-09-28 — userW on the Stage: "Browser 拖不出来": his pull from the tab toward the
    // workspace was more horizontal than vertical, and v2's "decided once" kept it a reorder for the whole drag;
    // PURE tabDragMode now tears a reorder off once the pointer leaves the strip's band by > 30 px)
    await ev(`const A = bySid(${S(sidA)}), Cw = bySid(${S(sidC)}); wm.addToTabChain(A._tabChain, Cw); return true;`); await sleep(300);
    s = await v2(P1);
    const aT = tabAt(s, sidA).r;
    await mouse('mouseMoved', centre(aT).x, centre(aT).y); await mouse('mousePressed', centre(aT).x, centre(aT).y, { button: 'left', clickCount: 1 });
    for (let i = 1; i <= 4; i++) { await mouse('mouseMoved', centre(aT).x + 5 * i, centre(aT).y, { button: 'left', buttons: 1 }); await sleep(30); }
    for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', centre(aT).x + 20, centre(aT).y + 15 * i, { button: 'left', buttons: 1 }); await sleep(30); }
    await mouse('mouseReleased', centre(aT).x + 20, centre(aT).y + 90, { button: 'left', clickCount: 1 }); await sleep(350);
    const aTorn = await ev(`const A = bySid(${S(sidA)}); return { chain: !!A._tabChain, disp: getComputedStyle(A.element).display, others: chats().filter((w) => w !== A).every((w) => w._tabChain) };`);
    ok(!aTorn.chain && aTorn.disp === 'flex' && verdictOf(aTorn.others), 'L5 a drag decided HORIZONTAL in its first 8 px and then pulled 90 px down out of the bar TEARS the tab off as its own window (the reporter\'s diagonal pull — b970f16d kept it a reorder, inc-muly2izg-cks3)', S(aTorn));
    // re-group A; a sideways drag that WOBBLES 18 px below the bar (inside the 30 px margin) stays a reorder
    await ev(`const A = bySid(${S(sidA)}), Bw = bySid(${S(sidB)}); wm.addToTabChain(Bw._tabChain, A); return true;`); await sleep(300);
    s = await v2(P1);
    const aW = tabAt(s, sidA).r;
    const barW = await ev(`const h = wm.windows.get(bySid(${S(sidB)})._tabChain.tabs[0]); return rect(h.titleBar);`);
    await mouse('mouseMoved', centre(aW).x, centre(aW).y); await mouse('mousePressed', centre(aW).x, centre(aW).y, { button: 'left', clickCount: 1 });
    for (let i = 1; i <= 4; i++) { await mouse('mouseMoved', centre(aW).x - 5 * i, centre(aW).y, { button: 'left', buttons: 1 }); await sleep(30); }
    for (let i = 1; i <= 6; i++) { await mouse('mouseMoved', centre(aW).x - 20 - 10 * i, barW.bottom + 18, { button: 'left', buttons: 1 }); await sleep(30); }
    await mouse('mouseReleased', centre(aW).x - 80, barW.bottom + 18, { button: 'left', clickCount: 1 }); await sleep(350);
    ok(verdictOf(await ev(`return !!bySid(${S(sidA)})._tabChain && wm.windows.size === 3 && chats().every((w) => w._tabChain);`)), 'L5 a sideways reorder that wobbles 18 px below the bar (inside the 30 px margin) stays a reorder — nothing tears off');

    // L10 — Ctrl+Shift+PageDown / PageUp move the active tab within its list; inert outside a group
    await ev(`const A = bySid(${S(sidA)}); const ch = A._tabChain; ch.order = [A.id, ...ch.tabs.filter((x) => x !== A.id)]; wm._normalizeChain(ch); wm._renderTabBar(ch); wm.switchTab(ch, ch.tabs.indexOf(A.id)); wm.focusWindow(A.id); return true;`);
    await sleep(200);
    const chord = async (X, key, vk) => { await X.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: vk, modifiers: 10 }); await X.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: vk, modifiers: 10 }); await sleep(250); };
    const o0 = (await v2(P1)).order;
    await chord(P1, 'PageDown', 34);
    const o1 = (await v2(P1)).order;
    await chord(P1, 'PageDown', 34); await chord(P1, 'PageDown', 34);
    const o2 = (await v2(P1)).order;
    await chord(P1, 'PageUp', 33);
    const o3 = (await v2(P1)).order;
    ok(o0[0] === sidA && o1[1] === sidA && o2[2] === sidA && o3[1] === sidA && (await v2(P1)).active === sidA, 'L10 Ctrl+Shift+PageDown moves the active tab one place right (twice more: it stops at the edge), PageUp one place left; the tab stays the active one', S({ o0, o1, o2, o3 }));
    // CONTROL: a window in no group ⇒ the chord is inert (no move, no toast — the browser keeps it). It stands on its own premise,
    // proven before the chord (主开发 r7921: one hosted first-try red whose detail could not say which half fell): the window is in no
    // group and is the active one, and no toast is on the page. The chord is then judged by its own facts: the group's order as it
    // was, the window manager's move never asked (counted at its door), and no toast in the command's words. Any other toast is
    // printed, never judged. A premise that did not form is its own line.
    // 主开发 r14536 / r14537 (train 2.369.452's candidate C, its first hosted try: «NOT FORMED», its detail printed «[object Object]» — this
    // leg handed ok() the object): the premise is FORMED BY THE LEG — the detach and the focus first, THEN the toasts cleared, then a
    // bounded wait on the page's own three facts (C in no group, wm.activeWindowId C, no toast on the page), read alike twice; the bound
    // only says NOT FORMED, and NOT FORMED names which part did not hold. The control's judgment below is unchanged
    await ev(`const Cw = bySid(${S(sidC)}); wm._detachFromChain(Cw._tabChain, Cw.id); wm.focusWindow(Cw.id); return true;`);
    await clearToasts();
    const toastsNow = () => ev('return [...document.querySelectorAll(".global-toast")].map((t) => (t.querySelector(".global-toast-body")?.textContent || t.textContent || "").slice(0, 80));');
    const look10 = async () => ({ ...(await ev(`const Cw = bySid(${S(sidC)}); return { noGroup: !Cw._tabChain, active: wm.activeWindowId === Cw.id };`)), toasts: await toastsNow() });
    const holds10 = (p) => p.noGroup === true && p.active === true && p.toasts.length === 0;
    let pre10 = await look10(), held10 = 0;
    // what the page did meanwhile is the leg's to answer and to SAY: a toast that came after the clear is cleared again, a focus taken back is
    // given again — each counted (re10) and printed with the facts, so the next NOT FORMED or a green read names what left the premise so
    const re10 = { cleared: 0, refocused: 0 };
    for (const t0 = Date.now(); held10 < 2 && Date.now() - t0 < 5000;) {
      await sleep(100); pre10 = await look10(); held10 = holds10(pre10) ? held10 + 1 : 0;
      if (pre10.toasts.length) { re10.cleared++; await clearToasts(); }
      if (!pre10.active && pre10.noGroup) { re10.refocused++; await ev(`wm.focusWindow(bySid(${S(sidC)}).id); return true;`); }
    }
    if (re10.cleared || re10.refocused) console.log(`    · L10 premise formed by the leg: ${JSON.stringify(re10)} (a toast after the first clear / a focus taken back)`);
    const formed10 = held10 >= 2;
    const part10 = formed10 ? '' : [pre10.noGroup ? null : 'the window is IN A GROUP', pre10.active ? null : 'it is NOT the active one', pre10.toasts.length ? `a toast is on the page (${pre10.toasts.join(' | ')})` : null].filter(Boolean).join('; ') || 'the three held, but never twice in a row';
    ok(formed10, `L10 CONTROL's premise: the window is in no group, it is the active one, no toast is on the page${formed10 ? '' : ` — NOT FORMED (within 5 s): ${part10}`}`, S({ ...pre10, re10 }));
    if (formed10) {
      const before10 = (await v2(P1)).order;
      await ev('wm.__l10Moves = 0; wm.__l10Move = wm.moveActiveTab; wm.moveActiveTab = function (...a) { wm.__l10Moves++; return wm.__l10Move.apply(this, a); }; return true;');
      await chord(P1, 'PageDown', 34);
      const moves10 = await ev('const n = wm.__l10Moves; wm.moveActiveTab = wm.__l10Move; delete wm.__l10Move; delete wm.__l10Moves; return n;');
      const after10 = (await v2(P1)).order, said10 = await toastWith('Group two windows first'), toasts10 = await toastsNow();
      ok(S(after10) === S(before10) && moves10 === 0 && !said10, 'L10 CONTROL: from a window in no group the chord does nothing (inert — no move, no toast)', S({ before10, after10, moves10, toasts10 }));
    }

    // L6 — open a path from a chat: born side by side in THAT chat's chain; the same path again = its tab; tab / window per setting
    await v2scene();
    await ev(`const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}), Cw = bySid(${S(sidC)}); wm._detachFromChain(A._tabChain, B.id); wm._detachFromChain(Cw._tabChain, Cw.id); B.element.style.left = '700px'; wm.focusWindow(B.id); return true;`);
    await sleep(300);
    const openFrom = (X, sid, p) => X.ev(`const w = bySid(${S(sid)}); const cv = app.sessions.get(w.id); cv._renderers._openLinkTarget(document.createElement('span'), null, ${S(p)}); return true;`);
    ok((await ev('return app.settings.get("window.openLinkPlacement");')) === 'split' && (verdictOf(await ev(`return wm.activeWindowId === bySid(${S(sidB)}).id;`))), 'L6 the default placement is split, and ANOTHER window (B) is the active one — the source must be the chat the link is in');
    await openFrom(P1, sidA, path.join(ROOT, 'notes.txt'));
    await until(() => ev(`return [...wm.windows.values()].some((w) => w.type === 'editor');`), 8000);
    await sleep(300);
    let s6 = await v2(P1);
    ok(gateOf(s6.chain) && s6.layout === 'split' && S(s6.pair) === S([sidA, 'editor:notes.txt']) && S(s6.right) === S(['editor:notes.txt']), 'L6 a path opened from chat A is BORN side by side in A\'s chain: [A | notes.txt]', S(s6));
    ok(verdictOf(await ev(`return !bySid(${S(sidB)})._tabChain;`)), 'L6 …never beside the ACTIVE window B (it stays alone)');
    await openFrom(P1, sidA, path.join(ROOT, 'notes.txt') + ':3');
    await sleep(800);
    ok((await ev(`return [...wm.windows.values()].filter((w) => w.type === 'editor').length;`)) === 1 && (await ev(`return wm.windows.get(wm.activeWindowId)?.type;`)) === 'editor', 'L6 the SAME path opened again from A shows its tab (one editor, focused) — never a second window');
    await openFrom(P1, sidA, path.join(ROOT, 'data.csv'));
    await until(() => ev(`return [...wm.windows.values()].some((w) => w.type === 'viewer');`), 8000); await sleep(300);
    s6 = await v2(P1);
    ok(s6.layout === 'split' && s6.left[0] === sidA && S(s6.right) === S(['editor:notes.txt', 'viewer:data.csv']) && s6.pair[1] === 'viewer:data.csv' && s6.pair[0] === sidA, 'L6 on a chain already split the next open joins the side the source is NOT on and is shown there (A stays shown)', S(s6));
    await ev(`app.settings.set('window.openLinkPlacement', 'tab'); return true;`);
    await openFrom(P1, sidA, path.join(ROOT, 'sub'));
    await until(() => ev(`return [...wm.windows.values()].some((w) => w.type === 'files');`), 8000); await sleep(300);
    s6 = await v2(P1);
    ok(S(s6.left) === S([sidA, 'files:sub']) && s6.pair[0] === 'files:sub', 'L6 openLinkPlacement = tab: the folder joins as a TAB right after A, on A\'s side, and is shown there', S(s6));
    await ev(`app.settings.set('window.openLinkPlacement', 'window'); return true;`);
    await openFrom(P1, sidA, path.join(ROOT, 'sub', 'x.txt'));
    await until(() => ev(`return [...wm.windows.values()].some((w) => w._filePath && w._filePath.endsWith('x.txt'));`), 8000); await sleep(300);
    ok(verdictOf(await ev(`const w = [...wm.windows.values()].find((x) => x._filePath && x._filePath.endsWith('x.txt')); return !!w && !w._tabChain && getComputedStyle(w.element).display === 'flex';`)), 'L6 openLinkPlacement = window: today\'s free window');
    await ev(`app.settings.set('window.openLinkPlacement', 'split'); const w = [...wm.windows.values()].find((x) => x._filePath && x._filePath.endsWith('x.txt')); if (w) wm.closeWindow(w.id); return true;`);
    // the born windows survive a RELOAD: layouts.json carries the chain; the async viewer replay is waited for
    s6 = await v2(P1);
    ok(verdictOf(await saveNow()), 'L6 the chain with the born windows is on disk');
    await P1.send('Page.reload');
    ok(verdictOf(await bootOk(P1)), 'L6 client 1 reloaded');
    const back = await until(async () => { const r = await v2(P1); return r.chain && S(r.left) === S(s6.left) && S(r.right) === S(s6.right) && S(r.pair) === S(s6.pair); }, 20000, 250);
    const r6 = await v2(P1);
    ok(gateOf(back) && r6.halves.length === 2, 'L6 after a reload the chain comes back WITH its born windows (editor, CSV viewer, folder), the same sides and panes — the async viewer replay was waited for', S({ want: s6, got: r6 }));
    const act6 = await ev('return { id: wm.activeWindowId, live: wm.activeWindowId == null || wm.windows.has(wm.activeWindowId), ids: [...wm.windows.keys()] };');
    ok(verdictOf(act6.live), 'L6 after the reload wm.activeWindowId names a LIVE window (v2 verify r1 ⑦: the restore re-keys windows to their saved ids — the active id must follow)', S(act6));
    // client 2 (F2's race): the CSV viewer (an ASYNC openFile replay) lands IN the chain, never as a free window
    await P1.send('Page.bringToFront');
    const inChainQ = () => Q.ev(`const v = [...wm.windows.values()].filter((w) => w.type === 'viewer'); return { n: v.length, inChain: v.filter((w) => !!w._tabChain).length, free: v.filter((w) => !w._tabChain && getComputedStyle(w.element).display !== 'none').length };`);
    const race = await until(async () => { const r = await inChainQ(); return r.n >= 1 && r.inChain === r.n; }, 15000, 200);
    ok(verdictOf(race), 'L6 client 2: the CSV viewer (created by an ASYNC openFile replay) is IN the chain, not a free window (the pending chain waited for it)', S(await inChainQ()));
    // CONTROL: on client 2 the pre-fix reconcile (group whatever is there, at once), and no frame for a file that is on its way (row B-b8f0: with one the group is whole at once) ⇒ a newly opened async viewer stays FREE there
    await Q.ev(`const lm = app.layoutManager; lm.__lf = lm._layFrame; lm._layFrame = () => null; lm.__rc = lm._reconcileChain; lm._reconcileChain = function ({ tc }) { const present = tc.tabs.filter((id) => wm.windows.has(id)); if (present.length >= 2) { for (const id of present) { const w = wm.windows.get(id); if (w && w._tabChain) wm._detachFromChain(w._tabChain, id); } wm.restoreTabChain(present, tc.active, { layout: tc.layout, split: tc.split, order: tc.order }); } return true; }; return true;`);
    fs.writeFileSync(path.join(ROOT, 'more.csv'), 'c,d\n3,4\n');
    // client 1 just reloaded: past its own restore gate, and a real input so its next save is a user-caused one
    await until(() => ev('return app.layoutManager._restoring === false;'), 15000, 100);
    await P1.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16, modifiers: 8 });
    await P1.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    await openFrom(P1, sidA, path.join(ROOT, 'more.csv'));
    await sleep(3000);
    const ctl6 = await Q.ev(`const v = [...wm.windows.values()].find((w) => w.type === 'viewer' && (w._filePath || '').endsWith('more.csv')); return v ? { inChain: !!v._tabChain, disp: getComputedStyle(v.element).display } : null;`);
    await Q.ev(`const lm = app.layoutManager; lm._layFrame = lm.__lf; delete lm.__lf; lm._reconcileChain = lm.__rc; delete lm.__rc; return true;`);
    ok(gateOf(ctl6) && !ctl6.inChain, 'L6 CONTROL: with no frame on client 2 and its reconcile reverted to "group whatever is there now" the async viewer lands as a FREE window — the race is real, and the frame and the pending chain are what closes it', S(ctl6));
    Q.close(); await P1.send('Target.closeTarget', { targetId: p2.targetId });
    await P1.send('Page.bringToFront');

    // L9 — an OLD layouts record (no order, no side lists) restores as a valid split
    await v2scene();
    await ev(`window.__l9sent = 0; if (!window.__l9hook) { window.__l9hook = 1; const s0 = app.ws.send.bind(app.ws); app.ws.send = function (m) { if (m && m.type === 'layout-sync') window.__l9sent++; return s0(m); }; } return true;`);
    await ev(`wm.bindSplit(bySid(${S(sidA)}), bySid(${S(sidC)}), { side: 'right', focus: 'anchor' }); return true;`); await sleep(300);
    // 2.369.199 integration: the bind is a HELD chain act for a minute (lane stage-blank r5 ⑦ `_heldChainActs`, lane desktop-move
    // r5 ② `_chainAt`) — a record arriving inside it never undoes it and the act is re-sent BY DESIGN (test-window-binding-model ⑦).
    // L9 judges an OLD record's restore, so the page's own save lands first and the act is made old before the old record is sent
    await until(() => ev(`const lm = app.layoutManager; return window.__l9sent > 0 && !lm._deferT && !lm._saveWaitsForDrop && !(lm._unacked || []).length;`), 8000, 100); // the bind's OWN save has LEFT and been READ — it is debounced, and sent after the old record it overwrote it (2.369.199 integration)
    await toDisk((c) => c.layout === 'split' && !!c.order);
    await ev(`const lm = app.layoutManager; lm._heldChainActs?.clear?.(); lm._heldCloses?.clear?.(); for (const w of wm.windows.values()) { w._chainAt = 0; w._boundsAt = 0; w._movedAt = 0; if (w._tabChain) delete w._tabChain._ratioHeld; } return true;`); // every held act of this page made old (the bind's geometry witness too — lane desktop-move r5 ③)
    const oldState = await ev(`const st = app.layoutManager.captureState(); for (const w of st.windows) if (w.tabChain) { delete w.tabChain.order; if (w.tabChain.split) { delete w.tabChain.split.left; delete w.tabChain.split.right; } } return st;`);
    ws.send(JSON.stringify({ type: 'layout-sync', state: oldState, desktopId: deskId || undefined }));
    ok(verdictOf(await toDisk((c) => c.layout === 'split' && !c.order && c.split && !c.split.left)), 'L9 the store now holds a PRE-v2 record (no order, no side lists)', S(chainFromDisk()));
    await P1.send('Page.reload');
    ok(verdictOf(await bootOk(P1)), 'L9 client 1 reloaded onto the old record');
    const got9 = await until(async () => { const r = await v2(P1); return r.chain && r.layout === 'split'; }, 20000, 250);
    const r9 = await v2(P1);
    ok(gateOf(got9) && S(r9.left) === S([sidA, sidB]) && S(r9.right) === S([sidC]) && S(r9.pair) === S([sidA, sidC]) && r9.halves.length === 2 && verdictOf(alignedAt(r9)), 'L9 it restores as a VALID split by the repair rule: the non-anchor pane C alone on the right, B with the anchor A; the halves on the panes', S(r9));
    const act9 = await ev('return { id: wm.activeWindowId, live: wm.activeWindowId == null || wm.windows.has(wm.activeWindowId), ids: [...wm.windows.keys()] };');
    ok(verdictOf(act9.live), 'L9 after the reload wm.activeWindowId names a LIVE window (v2 verify r1 ⑦: applyPosition re-keyed the windows but not the active id — it pointed at nothing)', S(act9));

    // THE TOAST PRESS (主开发 r10518 / r10525 — the release 2.369.439's own hosted run, its first try: L7c (tabs) read the state the drop
    // left, whole, after the Undo's press. The leg pressed by coordinates read ONCE, with no look at where the press landed and no read
    // of the toasts after it, so a press that MISSED and an Undo whose guard REFUSED (tab-group.js undoSplit: «Nothing to undo any
    // more — the group changed») printed the same two crosses. The toast stack is placed again one frame after a child of <body> comes
    // or goes and clear of every composer (utils.js), and this drop lays the panes out again a frame later.) Every toast press of
    // L7–L7d now goes through THE STILL DOOR (scratch.mjs stillPresser: two looks that agree, the press, where it LANDED) and the
    // toasts on the page are read right after it. An attempt whose press the door could not land is NOT FORMED, said by name and
    // made again from its scene (at most 3; three are a counted SKIP). After a press that LANDED, the leg waits on the press's own
    // fact (TOAST_ACT_MS, the bound named in its red); a landed press whose fact never came is RED with the toasts after the press
    // and at the bound — that red goes to the coordinator before any cure (r10525: then it is the product's)
    const toastActs = (text) => ev(`const t = [...document.querySelectorAll('.global-toast')].find((x) => (x.querySelector('.global-toast-body')?.textContent || '').includes(${S(text)})); return t ? [...t.querySelectorAll('.global-toast-action')].map((a) => ({ label: a.textContent, r: rect(a) })) : null;`);
    const TOAST_ACT_MS = 3000;
    const SPt = stillPresser({ evalJs: (x) => ev(`return ${x};`), cdp: (m, p) => P1.send(m, p) });
    const toastActSel = (text, i) => `JS:(() => { const t = [...document.querySelectorAll('.global-toast')].find((x) => (x.querySelector('.global-toast-body')?.textContent || '').includes(${S(text)})); return t ? t.querySelectorAll('.global-toast-action')[${i}] || null : null; })()`;
    const toastsOnPage = () => ev(`return [...document.querySelectorAll('.global-toast')].map((t) => ({ body: (t.querySelector('.global-toast-body')?.textContent || '').slice(0, 120), acts: [...t.querySelectorAll('.global-toast-action')].map((a) => a.textContent) }));`);
    /** Up to 3 attempts: `run()` builds the scene, makes the drop and names the toast's action ({ text, i, label }, or null when no
     *  toast offers it — then nothing is pressed and the leg's own checks judge what stands). → { press, skipped }: `press` =
     *  { toasts } (read right after a press that LANDED), null when nothing was pressed */
    const viaDoor = async (name, run) => {
      const misses = [];
      for (let k = 0; k < 3; k++) {
        const act = await run();
        if (!act) return { press: null, skipped: false };
        const landed = await SPt(toastActSel(act.text, act.i), { timeoutMs: 3000 });
        const l = SPt.last || {}, toasts = await toastsOnPage();
        if (landed) return { press: { toasts }, skipped: false };
        const why = l.landed ? l.landed.why : `${l.verdict} after ${l.waitedMs} ms (under its point: ${l.look && l.look.under})`;
        misses.push(why);
        console.log(`  · ${name} attempt ${k + 1}: NOT FORMED — the still door could not land the press on «${act.label}» (${why}; the toasts after it: ${S(toasts)}): made again from its scene`);
        await clearToasts();
      }
      skip(`(not formed, counted): ${name} — in 3 attempts the still door landed no press on the toast's action: ${S(misses)}`);   // 主开发 r10616: the suite's own count, so its last line says it
      return { press: null, skipped: true };
    };
    /** After the press: wait (≤ TOAST_ACT_MS) on `fact` (→ true once the press's effect stands). → what a red prints beside its
     *  reading ({} once it stood): whether a press landed, the toasts right after it and at the bound */
    const actFact = async (via, fact) => {
      if (await until(fact, TOAST_ACT_MS)) return {};
      return { pressLanded: !!via.press, boundMs: TOAST_ACT_MS, toastsAfterPress: via.press ? via.press.toasts : null, toastsAtBound: await toastsOnPage() };
    };

    // L7 — window.mergeDropLayout = split: the merge drop lands side by side at once; Undo puts the window back; Unsplit keeps the group
    const mergeScene = () => ev(`document.getElementById('global-toasts')?.remove(); for (const w of [...wm.windows.values()]) { if (w.type !== 'chat') wm.closeWindow(w.id); } for (const w of chats()) { if (w._tabChain) wm._detachFromChain(w._tabChain, w.id); } const Cw = bySid(${S(sidC)}); if (Cw && !Cw.isMinimized) wm.minimize(Cw.id); /* a detached C sits exactly on A (the host rect) — its icon would be the drop target */ const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}); A.element.style.left = '20px'; A.element.style.top = '20px'; A.element.style.width = '640px'; A.element.style.height = '480px'; B.element.style.left = '720px'; B.element.style.top = '260px'; B.element.style.width = '460px'; B.element.style.height = '380px'; A._isSnapped = false; B._isSnapped = false; B._preSnapBounds = null; wm._captureGridBounds(A); wm._captureGridBounds(B); wm.focusWindow(B.id); return new Promise((res) => setTimeout(() => res({ a: rect(A.element), b: rect(B.element), bTitle: rect(B.titleSpan), aIcon: rect(A.titleBar.querySelector('.window-icon-stack')) }), 300));`);
    const mergeDrag = async (g) => { const from = centre(g.bTitle), to = centre(g.aIcon); await mouse('mouseMoved', from.x, from.y); await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 }); for (let i = 1; i <= 14; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / 14, from.y + (to.y - from.y) * i / 14, { button: 'left', buttons: 1 }); await sleep(35); } await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 }); await sleep(350); };
    await ev(`app.settings.set('window.mergeDropLayout', 'split'); return true;`);
    let g7 = null, s7 = null, t7 = null, grouped7 = null;
    const via7 = await viaDoor('L7 Undo', async () => { g7 = await mergeScene(); await mergeDrag(g7); s7 = await v2(P1); t7 = await toastActs('Side by side'); grouped7 = await toastWith('Grouped as tabs'); return t7 && t7[0] ? { text: 'Side by side', i: 0, label: t7[0].label } : null; });
    ok(s7.layout === 'split' && S(s7.pair) === S([sidA, sidB]), 'L7 mergeDropLayout = split: B dropped on A\'s icon stack lands side by side AT ONCE, the dragged B on the RIGHT', S(s7));
    ok(gateOf(t7) && S(t7.map((a) => a.label)) === S(['Undo', 'Unsplit']) && !grouped7, 'L7 the toast offers Undo and Unsplit (no "Grouped as tabs" offer)', S(t7));
    if (!via7.skipped) {
      const read7 = () => ev(`const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}); return { aChain: !!A._tabChain, bChain: !!B._tabChain, a: rect(A.element), b: rect(B.element), bDisp: getComputedStyle(B.element).display };`);
      let u7 = await read7();
      const w7 = await actFact(via7, async () => { u7 = await read7(); return !u7.aChain && !u7.bChain && u7.bDisp === 'flex' && sameRect(u7.b, g7.b, 2) && sameRect(u7.a, g7.a, 2); });
      ok(!u7.aChain && !u7.bChain && u7.bDisp === 'flex' && gateOf(sameRect(u7.b, g7.b, 2)) && verdictOf(sameRect(u7.a, g7.a, 2)), 'L7 Undo ⇒ B is its own window again at the rect it had BEFORE the drag (±2 px), A unmoved', S({ before: g7, after: u7, ...w7 }));
    }
    const via7b = await viaDoor('L7 Unsplit', async () => { g7 = await mergeScene(); await mergeDrag(g7); const t = await toastActs('Side by side'); return t && t[1] ? { text: 'Side by side', i: 1, label: t[1].label } : null; });
    if (!via7b.skipped) {
      let s7b = await v2(P1);
      const w7b = await actFact(via7b, async () => { s7b = await v2(P1); return !!s7b.chain && s7b.layout === 'tabs' && s7b.order.length === 2; });
      ok(gateOf(s7b.chain) && s7b.layout === 'tabs' && s7b.order.length === 2, 'L7 Unsplit ⇒ the two stay GROUPED, as tabs', S({ ...s7b, ...w7b }));
    }
    await ev(`app.settings.set('window.mergeDropLayout', 'tabs'); return true;`);
    g7 = await mergeScene();
    await mergeDrag(g7);
    const s7c = await v2(P1);
    ok(s7c.layout === 'tabs' && !!(await toastWith('Grouped as tabs')), 'L7 CONTROL: the default (tabs) — the same drop groups as tabs and offers "Show side by side" (the setting is read at the drop)', S(s7c));
    await clearToasts();

    // L7b / L7c (v2 verify r1, lows ③ ④): a THIRD window dropped on a two-tab chain's strip. triScene = A + B grouped
    // (A the host; `split` ⇒ [A | B] through the programmatic bind — silent), C free where B stood.
    const triScene = (split) => mergeScene().then(() => ev(`const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}), Cw = bySid(${S(sidC)}); wm.createTabChain(A, B); ${split ? `wm.bindSplit(A, B, { side: 'right', focus: 'anchor' });` : ''} if (Cw.isMinimized) wm.restore(Cw.id); Cw.element.style.left = '720px'; Cw.element.style.top = '260px'; Cw.element.style.width = '460px'; Cw.element.style.height = '380px'; Cw._isSnapped = false; Cw._preSnapBounds = null; wm._captureGridBounds(Cw); wm.focusWindow(Cw.id); document.getElementById('global-toasts')?.remove(); return new Promise((res) => setTimeout(() => { const t = (id) => rect([...A.titleBar.querySelectorAll('.tab-item')].find((x) => x.dataset.winId === id)); res({ tA: t(A.id), tB: t(B.id), c: rect(Cw.element), cTitle: rect(Cw.titleSpan) }); }, 350));`));
    const barDrag = async (from, to) => { await mouse('mouseMoved', from.x, from.y); await mouse('mousePressed', from.x, from.y, { button: 'left', clickCount: 1 }); for (let i = 1; i <= 14; i++) { await mouse('mouseMoved', from.x + (to.x - from.x) * i / 14, from.y + (to.y - from.y) * i / 14, { button: 'left', buttons: 1 }); await sleep(35); } await mouse('mouseReleased', to.x, to.y, { button: 'left', clickCount: 1 }); await sleep(400); };
    // L7b — mergeDropLayout = split: C dropped BETWEEN A and B lands side by side; the toast's Unsplit puts C back
    // at the slot it was dropped on (= the tabs setting's result). As shipped it went to the END: [A, B, C].
    await ev(`app.settings.set('window.mergeDropLayout', 'tabs'); return true;`);
    let g7t = await triScene(false);
    const slot = (g) => ({ x: (g.tA.right + g.tB.left) / 2, y: g.tA.top + g.tA.height / 2 });
    await barDrag(centre(g7t.cTitle), slot(g7t));
    const ref7 = await v2(P1);
    ok(gateOf(ref7.chain) && ref7.layout === 'tabs' && S(ref7.order) === S([sidA, sidC, sidB]), 'L7b (reference) under `tabs` C dropped between A and B lands at that slot: [A, C, B]', S(ref7));
    await ev(`app.settings.set('window.mergeDropLayout', 'split'); return true;`);
    let s7d = null, t7d = null;
    const via7d = await viaDoor('L7b Unsplit', async () => { g7t = await triScene(false); await barDrag(centre(g7t.cTitle), slot(g7t)); s7d = await v2(P1); t7d = await toastActs('Side by side'); return t7d && t7d[1] ? { text: 'Side by side', i: 1, label: t7d[1].label } : null; });
    ok(s7d.layout === 'split' && S(s7d.left) === S([sidA, sidC]) && S(s7d.right) === S([sidB]) && S(s7d.pair) === S([sidC, sidB]) && gateOf(t7d) && S(t7d.map((a) => a.label)) === S(['Undo', 'Unsplit']), 'L7b under `split` the same drop lands side by side WHERE IT WAS DROPPED — C beside B on its left, [A, C | B] (inc-mv4q1u6b-ksyh; as shipped C went alone to the RIGHT), the toast offers Undo / Unsplit', S({ s7d, t7d }));
    if (!via7d.skipped) {
      let u7d = await v2(P1);
      const w7d = await actFact(via7d, async () => { u7d = await v2(P1); return u7d.layout === 'tabs' && S(u7d.order) === S(ref7.order); });
      ok(u7d.layout === 'tabs' && S(u7d.order) === S(ref7.order), `L7b the toast's Unsplit returns C to the slot it was DROPPED on — ${S((u7d.order || []).map((x) => x === sidA ? 'A' : x === sidB ? 'B' : 'C'))}, the tabs setting's own result (as shipped: C last)`, S({ got: u7d.order, want: ref7.order, ...w7d }));
    }
    // the badge menu's plain Unsplit ("left then right") agrees: the split never moved C (inc-mv4q1u6b-ksyh)
    g7t = await triScene(false);
    await barDrag(centre(g7t.cTitle), slot(g7t));
    await ev(`const ch = bySid(${S(sidA)})._tabChain; wm.unbindSplit(ch); return true;`);
    const c7d = await v2(P1);
    ok(S(c7d.order) === S([sidA, sidC, sidB]), 'L7b the plain Unsplit of the same split reads left then right = [A, C, B] too — the drop split never moved C', S(c7d.order));
    // CONTROL: the pre-fix F3 door (the dragged window always on the RIGHT) on the same [A, C, B] ⇒ C alone on the right,
    // the plain Unsplit [A, B, C] — the leg sees a tab crossing the strip
    await ev(`app.settings.set('window.mergeDropLayout', 'tabs'); return true;`);
    g7t = await triScene(false);
    await barDrag(centre(g7t.cTitle), slot(g7t));
    await ev(`app.settings.set('window.mergeDropLayout', 'split'); const ch = bySid(${S(sidA)})._tabChain; wm.bindSplit(bySid(${S(sidB)}), bySid(${S(sidC)}), { side: 'right', focus: 'guest' }); wm.unbindSplit(ch); return true;`);
    const k7d = await v2(P1);
    ok(S(k7d.order) === S([sidA, sidB, sidC]), 'L7b CONTROL: the pre-fix F3 side (always right) moves C past B — [A, B, C] after the plain Unsplit', S(k7d.order));
    await clearToasts();
    // L7c — a drop onto a chain ALREADY split (either setting): C joins the half under the pointer and is shown there;
    // the toast says so and offers Undo — C back at its pre-drag rect, the split back to [A | B]. As shipped: silent.
    for (const mode of ['tabs', 'split']) {
      await ev(`app.settings.set('window.mergeDropLayout', ${S(mode)}); return true;`);
      let g = null, s7e = null, t7e = null;
      const via7e = await viaDoor(`L7c (${mode}) Undo`, async () => { g = await triScene(true); await barDrag(centre(g.cTitle), { x: g.tA.right - 3, y: g.tA.top + g.tA.height / 2 }); s7e = await v2(P1); t7e = await toastActs('Side by side'); return t7e && t7e[0] ? { text: 'Side by side', i: 0, label: t7e[0].label } : null; });
      ok(s7e.layout === 'split' && S(s7e.left) === S([sidA, sidC]) && S(s7e.pair) === S([sidC, sidB]), `L7c (${mode}) C dropped on the LEFT half joins it and is shown there: left [A, C], pair [C, B]`, S(s7e));
      ok(gateOf(t7e) && S(t7e.map((a) => a.label)) === S(['Undo']), `L7c (${mode}) …and a toast names the new pair with an Undo (as shipped: no toast at all)`, S(t7e));
      if (!via7e.skipped) {
        const read7e = () => ev(`const Cw = bySid(${S(sidC)}); return { cChain: !!Cw._tabChain, c: rect(Cw.element), cDisp: getComputedStyle(Cw.element).display };`);
        let u7e = await read7e(), a7e = await v2(P1);
        const w7e = await actFact(via7e, async () => { u7e = await read7e(); a7e = await v2(P1); return !u7e.cChain && u7e.cDisp === 'flex' && sameRect(u7e.c, g.c, 2) && a7e.layout === 'split' && S(a7e.left) === S([sidA]) && S(a7e.right) === S([sidB]) && S(a7e.pair) === S([sidA, sidB]); });
        ok(!u7e.cChain && u7e.cDisp === 'flex' && verdictOf(sameRect(u7e.c, g.c, 2)), `L7c (${mode}) Undo ⇒ C is its own window again at the rect it had BEFORE the drag (±2 px)`, S({ before: g.c, after: u7e.c, ...w7e }));
        ok(a7e.layout === 'split' && S(a7e.left) === S([sidA]) && S(a7e.right) === S([sidB]) && S(a7e.pair) === S([sidA, sidB]), `L7c (${mode}) …and the split is back to [A | B] as it was before the drop`, S({ ...a7e, ...w7e }));
      }
      await clearToasts();
    }
    // L7d — that Undo restores the split's layout from BEFORE the drop (sides, order, pair), not just "C out": a split
    // [A, D | B] with D HIDDEN (D = an editor), C dropped between A and D ⇒ left [A, C, D], pair [C, B]; Undo ⇒
    // [A, D | B], pair [A, B]. The detach alone would show D — the tab now at C's old slot.
    const l7d = async (neuter) => {
      await ev(`app.settings.set('window.mergeDropLayout', 'tabs'); app.settings.set('window.openLinkPlacement', 'window'); return true;`);
      let g = null, b = null, d = null;
      const via = await viaDoor(`L7d${neuter ? ' CONTROL' : ''} Undo`, async () => {
      if (neuter) await ev('if (wm.__rcl) { wm._restoreChainLayout = wm.__rcl; delete wm.__rcl; } return true;');   // each attempt's scene as the first's: the neuter only from the drag on
      await triScene(true);
      await openFrom(P1, sidA, path.join(ROOT, 'notes.txt'));
      await until(() => ev(`return [...wm.windows.values()].some((w) => w.type === 'editor');`), 8000); await sleep(300);
      g = await ev(`const A = bySid(${S(sidA)}), Cw = bySid(${S(sidC)}); const D = [...wm.windows.values()].find((w) => w.type === 'editor'); const ch = A._tabChain; wm.addToTabChain(ch, D, { side: 'left', index: 1 }); wm.switchTab(ch, ch.tabs.indexOf(A.id)); wm.focusWindow(Cw.id); document.getElementById('global-toasts')?.remove(); return new Promise((res) => setTimeout(() => { const t = (id) => rect([...A.titleBar.querySelectorAll('.tab-item')].find((x) => x.dataset.winId === id)); res({ tA: t(A.id), tD: t(D.id), c: rect(Cw.element), cTitle: rect(Cw.titleSpan) }); }, 350));`);
      b = await v2(P1);
      if (neuter) await ev('wm.__rcl = wm._restoreChainLayout; wm._restoreChainLayout = () => {}; return true;');
      await barDrag(centre(g.cTitle), { x: (g.tA.right + g.tD.left) / 2, y: g.tA.top + g.tA.height / 2 });
      d = await v2(P1); const tt = await toastActs('Side by side');
      return tt && tt[0] ? { text: 'Side by side', i: 0, label: tt[0].label } : null;
      });
      // the press's own fact, common to the plain Undo and its CONTROL: C is out of the group (the detach); what the layout is then, the checks judge
      const w = via.skipped ? {} : await actFact(via, () => ev(`return !bySid(${S(sidC)})._tabChain;`));
      const u = await v2(P1);
      if (neuter) await ev('if (wm.__rcl) { wm._restoreChainLayout = wm.__rcl; delete wm.__rcl; } return true;');
      await ev(`app.settings.set('window.openLinkPlacement', 'split'); return true;`);
      await clearToasts();
      return { b, d, u, c: g.c, skipped: via.skipped, w, cAfter: await ev(`const Cw = bySid(${S(sidC)}); return { chain: !!Cw._tabChain, r: rect(Cw.element) };`) };
    };
    const r7d = await l7d(false);
    ok(S(r7d.b.left) === S([sidA, 'editor:notes.txt']) && S(r7d.b.pair) === S([sidA, sidB]) && S(r7d.d.left) === S([sidA, sidC, 'editor:notes.txt']) && S(r7d.d.pair) === S([sidC, sidB]), 'L7d the scene: [A, D | B] with D hidden; C dropped between A and D ⇒ left [A, C, D], pair [C, B]', S({ b: r7d.b.left, d: r7d.d }));
    if (!r7d.skipped) ok(!r7d.cAfter.chain && gateOf(sameRect(r7d.cAfter.r, r7d.c, 2)) && S(r7d.u.left) === S([sidA, 'editor:notes.txt']) && S(r7d.u.right) === S([sidB]) && S(r7d.u.pair) === S([sidA, sidB]), 'L7d Undo ⇒ C back at its rect, and the split exactly as before the drop: [A, D | B], pair [A, B] (D hidden again)', S({ u: r7d.u, cAfter: r7d.cAfter, ...r7d.w }));
    const c7d2 = await l7d(true);
    if (!c7d2.skipped) ok(S(c7d2.u.pair) === S(['editor:notes.txt', sidB]), 'L7d CONTROL: with the restore of the before-layout neutered the same Undo leaves D shown (pair [D, B]) — the detach alone does not undo the drop', S({ ...c7d2.u, ...c7d2.w }));
    await ev(`for (const w of [...wm.windows.values()]) if (w.type === 'editor') wm.closeWindow(w.id); app.settings.set('window.mergeDropLayout', 'tabs'); return true;`);
    // ── 13 · inc-muiq348r-jwb5 (2026-09-26, the owner on an Android phone: "我在手机上怎么切换不到 vibespace 大开发
    //    这个 session？"): a window the user NAMES is revealed AS ITSELF — a tab group's HOST is switched to (its row in
    //    the phone switcher, its sidebar card, the palette, the window list, go-to); a press on the frame keeps the tab
    //    on show. The incident's shape: A (Alpha) the HOST, B (Bravo) the guest ON SHOW, made by a real merge.
    console.log('— 13 · inc-muiq348r-jwb5: naming a group\'s HOST shows the host; a press on the frame keeps the tab');
    const R13 = (X) => X.ev(`const A = bySid(${S(sidA)}); const ch = A && A._tabChain; if (!ch) return { chain: false }; const host = wm.windows.get(ch.tabs[0]); const shown = ch.tabs.filter((id) => { const w = wm.windows.get(id); return w && disp(w.content) !== 'none' && w.content.getBoundingClientRect().width > 0; }).map(sidOf); const r = host.element.getBoundingClientRect(); const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height * 0.6); const hw = ch.tabs.map((id) => wm.windows.get(id)).find((w) => w && hit && w.content.contains(hit)); const nav = document.getElementById('mobile-nav-title'); return { chain: true, layout: ch.layout, host: sidOf(ch.tabs[0]), active: sidOf(ch.tabs[ch.active]), shown, hit: hw ? sidOf(hw.id) : null, activeWin: sidOf(wm.activeWindowId), titles: Object.fromEntries(ch.tabs.map((id) => [sidOf(id), wm.windows.get(id).title])), nav: nav ? nav.textContent : null };`);
    const showB = async (X, how) => { const st = await R13(X); if (st.active === sidB) return st; if (how === 'click') { const tb = await X.ev(`const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}); const host = wm.windows.get(A._tabChain.tabs[0]); const t = host.titleBar.querySelector('.tab-item[data-win-id="' + B.id + '"]'); return t ? rect(t) : null;`); if (tb) await click(centre(tb)); } else await X.ev(`const B = bySid(${S(sidB)}); wm.revealWindow(B.id); return true;`); await sleep(200); return R13(X); };
    {
      await P1.send('Page.bringToFront');
      await clearToasts();
      const g13 = await mergeScene();
      await mergeDrag(g13);
      await clearToasts();
      const s0 = await showB(P1, 'click');
      ok(gateOf(s0.chain) && s0.layout === 'tabs' && s0.host === sidA && s0.active === sidB && S(s0.shown) === S([sidB]) && s0.hit === sidB, '13 scene (the incident): a real merge made ONE tabs group — Alpha the HOST, Bravo the guest ON SHOW', S(s0));
      const T = s0.titles || {};
      // the phone's nav title names the window — its NAME, « (n)» on the compact bar (lane phone-six: the folder cut a 390 px bar to «Sessio…»)
      const navNames = (nav, title) => { const n = String(title || '').split(' — ')[0], v = String(nav || ''); return !!n && (v === n || v.startsWith(n + ' (') || (!!title && v.startsWith(String(title)))); }; // the NAME on the regular class (phone-six's head), the WHOLE title + « (n)» on the compact class (the release's words, kept by the recovery port onto .397)
      // D1 · the sidebar card (default click = focus) of the HOST
      const nameA = String(T[sidA] || '').split(' — ')[0];
      await ev(`if (!app.sidebar.isOpen) app.sidebar.toggle(true); if (app.sidebar._activeTab !== 'folders' && app.sidebar._railGo) app.sidebar._railGo('folders'); return true;`); await sleep(500);
      const card = await ev(`const names = [...document.querySelectorAll('.session-item-card .session-card-name')].filter((n) => n.getBoundingClientRect().width > 0 && n.textContent.trim() === ${S(nameA)}); const n = names[0]; if (!n) return { x: null, names: [...document.querySelectorAll('.session-item-card .session-card-name')].map((x) => x.textContent.trim()).slice(0, 12), open: app.sidebar.isOpen, tab: app.sidebar._activeTab }; n.scrollIntoView({ block: 'center' }); const r = n.getBoundingClientRect(); return { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2, clickBehavior: app.settings.get('sessionCard.clickBehavior') };`);
      if (ok(gateOf(card) && card.x !== null, `13 D1 the HOST's sidebar card is on screen ("${nameA}")`, S(card))) {
        await click(card);
        await sleep(300);
        const d1 = await R13(P1);
        ok(d1.active === sidA && S(d1.shown) === S([sidA]) && d1.hit === sidA && d1.activeWin === sidA, `13 D1 a click on the HOST's sidebar card (clickBehavior ${card.clickBehavior}) SHOWS the host — the group switched to its tab, the pane under the frame is Alpha (as shipped: Bravo stayed, the card said Alpha)`, S(d1));
        // CONTROL: the door neutered to the pre-fix raise ⇒ the same card click leaves Bravo on screen
        await showB(P1, 'click');
        await ev(`if (!app.sidebar.isOpen) app.sidebar.toggle(true); wm.__rv13 = wm.revealWindow; wm.revealWindow = function (id) { this.focusWindow(id); return true; }; return true;`); await sleep(400);
        const card2 = await ev(`const n = [...document.querySelectorAll('.session-item-card .session-card-name')].find((x) => x.getBoundingClientRect().width > 0 && x.textContent.trim() === ${S(nameA)}); if (!n) return null; const r = n.getBoundingClientRect(); return { x: r.left + Math.min(20, r.width / 2), y: r.top + r.height / 2 };`);
        if (card2) await click(card2);
        await sleep(300);
        const d1c = await R13(P1);
        await ev(`wm.revealWindow = wm.__rv13; delete wm.__rv13; return true;`);
        ok(!!card2 && d1c.active === sidB && S(d1c.shown) === S([sidB]) && d1c.activeWin === sidA, '13 D1 CONTROL: with revealWindow neutered to the pre-fix raise the same card click leaves Bravo on screen under the active window Alpha (the leg sees the bug)', S(d1c));
      }
      await ev(`if (app.sidebar.isOpen) app.sidebar.toggle(false); return true;`); await sleep(300);
      // D2 · the taskbar window list (the group's row is labelled with the HOST's title)
      await showB(P1, 'click');
      const chip = await ev(`const c = document.getElementById('taskbar-status'); return c && c.getBoundingClientRect().width > 0 ? rect(c) : null;`);
      if (ok(!!chip, '13 D2 the taskbar window-list chip is on screen')) {
        await click(centre(chip));
        await sleep(250);
        const row = await ev(`const rows = [...document.querySelectorAll('.overlap-switcher-item')].filter((r) => r.getBoundingClientRect().width > 0); const r = rows.find((x) => x.textContent.includes(${S(T[sidA] || 'Alpha')})); return r ? { r: rect(r), labels: rows.map((x) => x.textContent.trim().slice(0, 40)) } : { r: null, labels: rows.map((x) => x.textContent.trim().slice(0, 40)) };`);
        if (ok(!!row.r, '13 D2 the window list shows the group as ONE row under the host\'s title', S(row.labels))) {
          await click(centre(row.r));
          await sleep(300);
          const d2 = await R13(P1);
          ok(d2.active === sidA && S(d2.shown) === S([sidA]) && d2.hit === sidA, '13 D2 the window list\'s row (labelled Alpha) SHOWS Alpha (as shipped: Bravo under Alpha\'s name)', S(d2));
        }
      }
      // D3 · the Ctrl+K palette
      await showB(P1, 'click');
      await ev(`document.activeElement && document.activeElement.blur && document.activeElement.blur(); return true;`);
      await P1.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
      await P1.send('Input.dispatchKeyEvent', { type: 'keyUp', modifiers: 2, key: 'k', code: 'KeyK', windowsVirtualKeyCode: 75, nativeVirtualKeyCode: 75 });
      const pal = await until(() => ev(`return !!document.querySelector('.palette-overlay .palette-input');`), 3000);
      if (ok(verdictOf(pal), '13 D3 Ctrl+K opens the session palette')) {
        await ev(`document.querySelector('.palette-overlay .palette-input').focus(); return true;`);
        await P1.send('Input.insertText', { text: nameA });
        await sleep(300);
        const typed = await ev(`return document.querySelector('.palette-overlay .palette-input').value;`);
        const top = await ev(`const it = document.querySelector('.palette-list .palette-item.active'); return it ? it.querySelector('.palette-name').textContent.trim() : null;`);
        await P1.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
        await P1.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, nativeVirtualKeyCode: 13 });
        await sleep(400);
        const d3 = await R13(P1);
        ok(typed === nameA && top === nameA && d3.active === sidA && S(d3.shown) === S([sidA]) && d3.hit === sidA, `13 D3 the palette: "${typed}" typed, the selected item "${top}", Enter SHOWS Alpha`, S(d3));
      }
      // D4 · go-to (the card's GoTo button / the For-you link / clickBehavior goto) — app.goToWindow is that door
      await showB(P1, 'click');
      await ev(`app.goToWindow(${S(sidA)}); return true;`); await sleep(300);
      const d4 = await R13(P1);
      ok(d4.active === sidA && S(d4.shown) === S([sidA]) && d4.activeWin === sidA, '13 D4 go-to the HOST shows the host (goToWinId used to resolve only a guest)', S(d4));
      // D5 · the POINTER contract: a press on the frame keeps the tab on show — and names IT, never the hidden host
      const s5 = await showB(P1, 'click');
      const bar = await ev(`const A = bySid(${S(sidA)}); const host = wm.windows.get(A._tabChain.tabs[0]); const tb = host.titleBar.getBoundingClientRect(); const ctl = host.titleBar.querySelector('.window-controls').getBoundingClientRect(); const y = tb.top + tb.height / 2; for (let x = ctl.left - 3; x > tb.left + 4; x -= 6) { const el = document.elementFromPoint(x, y); if (el && el.closest('.window-titlebar') === host.titleBar && !el.closest('.tab-item, .window-controls, .window-icon-stack, .tab-split-btn, button, input')) return { x, y }; } return null;`);
      if (ok(!!bar && s5.active === sidB, '13 D5 a bare spot on the group\'s title bar exists (the strip, the icons and the controls excluded) while Bravo is on show', S({ bar, s5 }))) {
        await click(bar);
        const d5 = await R13(P1);
        ok(d5.active === sidB && S(d5.shown) === S([sidB]) && d5.activeWin === sidB, '13 D5 a press on the group\'s TITLE BAR keeps the tab on show (Bravo) and names it as the active window (as shipped: the hidden host)', S(d5));
      }
      const body5 = await ev(`const B = bySid(${S(sidB)}); const r = B.content.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.35 };`);
      await click(body5);
      const d5b = await R13(P1);
      ok(d5b.active === sidB && S(d5b.shown) === S([sidB]) && d5b.activeWin === sidB, '13 D5 a press INTO the shown guest\'s content keeps the tab and names Bravo (its content lives in the host element — the press used to name the hidden host)', S(d5b));

      // ── the PHONE (the incident's device: 448×850, DPR 3, touch, an Android UA) boots onto this record ──
      await P1.send('Page.bringToFront');
      await showB(P1, 'click');
      ok(verdictOf(await saveNow()), '13 the group (Bravo on show) is on disk before the phone boots');
      const diskB = chainFromDisk();
      const pp = await newPage();
      if (ok(!!pp, '13 a phone page target (448×850)')) {
        const P = pp.X;
        await P.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47
        await P.send('Emulation.setDeviceMetricsOverride', { width: 448, height: 850, deviceScaleFactor: 3, mobile: true });
        await P.send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
        await P.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
        await P.send('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
        await P.send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
        if (ok(verdictOf(await bootOk(P)), '13 the app booted on the phone (448×850, DPR 3, Android UA)')) {
          if (deskId) await P.ev(`const dm = app.desktopManager; if (dm && dm.activeDesktopId !== ${S(deskId)}) await dm.switchTo(${S(deskId)}); return true;`);
          await until(() => P.ev(`const A = bySid(${S(sidA)}); return !!(A && A._tabChain && !app.layoutManager._restoring);`), 20000, 250);
          await sleep(600);
          // B-1279 hub slice D (主开发 r11409 / r11420 / r11428, lane bl-ci): this page reading, an unrelated second `const env`, is named pageEnv (the census reads every declaration of a name)
          const pageEnv = await P.ev(`return { mobile: app.isMobile, touch: app.isTouch, iw: innerWidth, dpr: devicePixelRatio, nav: !!app._mobileNav };`);
          const p0 = await R13(P);
          ok(gateOf(pageEnv.mobile) && gateOf(pageEnv.touch) && gateOf(pageEnv.nav) && pageEnv.iw === 448 && pageEnv.dpr === 3 && gateOf(p0.chain) && p0.layout === 'tabs' && p0.host === sidA && p0.active === sidB, '13 P0 the phone restored the incident\'s record: one tabs group, Alpha the host, Bravo its active tab (isMobile, isTouch, 448 px, DPR 3)', S({ env: pageEnv, p0, diskB }));
          const tap = async (pt) => { await P.send('Page.bringToFront'); await P.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt.x, y: pt.y }] }); await sleep(60); await P.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(350); };
          const navPt = async () => P.ev(`const n = document.getElementById('mobile-nav-title'); const r = n.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };`);
          const rowPt = (title) => P.ev(`const rows = [...document.querySelectorAll('.mobile-win-switcher .mobile-win-row')]; const r = rows.find((x) => x.textContent.includes(${S(title)})); if (!r) return { pt: null, rows: rows.map((x) => x.textContent.trim().slice(0, 40)) }; r.scrollIntoView({ block: 'nearest' }); const b = r.getBoundingClientRect(); return { pt: { x: b.left + 60, y: b.top + b.height / 2 }, rows: rows.map((x) => x.textContent.trim().slice(0, 40)) };`);
          const pickRow = async (title) => { await tap(await navPt()); const r = await rowPt(title); if (r.pt) await tap(r.pt); else await P.ev(`document.querySelector('.mobile-win-switcher')?.remove(); return true;`); await sleep(250); return r; };
          // the incident's screen: the group on show with its GUEST (the owner was reading Project B) — reached by its row
          await pickRow(T[sidB]);
          const p0b = await R13(P);
          ok(p0b.active === sidB && S(p0b.shown) === S([sidB]) && p0b.hit === sidB && verdictOf(navNames(p0b.nav, T[sidB])), '13 P0 the GUEST\'s row puts the group on screen showing Bravo (the incident\'s starting screen)', S(p0b));
          // P1 · THE INCIDENT: the title → the HOST's row
          const r1 = await pickRow(T[sidA]);
          const p1 = await R13(P);
          ok(!!r1.pt && p1.active === sidA && S(p1.shown) === S([sidA]) && p1.hit === sidA && p1.activeWin === sidA && verdictOf(navNames(p1.nav, T[sidA])), `13 P1 THE INCIDENT: the phone switcher's HOST row shows the host — the group's active tab is Alpha, the pane on screen is Alpha, the nav title says Alpha (as shipped: Bravo stayed under the title "Alpha")`, S({ rows: r1.rows, p1 }));
          // P2 · the guest's row still works (the door that always worked)
          await pickRow(T[sidB]);
          const p2 = await R13(P);
          ok(p2.active === sidB && S(p2.shown) === S([sidB]) && p2.hit === sidB && verdictOf(navNames(p2.nav, T[sidB])), '13 P2 the GUEST\'s row shows Bravo (unchanged)', S(p2));
          // P3 · a tap INTO the shown guest's content keeps the tab and the title names Bravo (never the hidden host)
          const mid = await P.ev(`const B = bySid(${S(sidB)}); const r = B.content.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 };`);
          await tap(mid);
          const p3 = await R13(P);
          ok(p3.active === sidB && S(p3.shown) === S([sidB]) && p3.activeWin === sidB && verdictOf(navNames(p3.nav, T[sidB])), '13 P3 a tap into the shown content keeps the tab (the pointer contract) and the nav title / active window stay Bravo (as shipped: the tap named the hidden host — its title, its highlight, its ✕)', S(p3));
          // P2b · the HOST's row while ANOTHER window is on screen (Charlie): the group comes back on the host, not on its guest
          await pickRow(T[sidB]);
          const cTitle = await P.ev(`const C = bySid(${S(sidC)}); if (C && C.isMinimized) wm.restore(C.id); return C ? C.title : null;`);
          await pickRow(cTitle);
          const p2c = await R13(P);
          await pickRow(T[sidA]);
          const p2b = await R13(P);
          ok(!!cTitle && p2c.activeWin === sidC && S(p2c.shown) === S([]) && p2b.active === sidA && S(p2b.shown) === S([sidA]) && p2b.hit === sidA, '13 P2b with another window on screen (Charlie; the group behind it on Bravo) the HOST\'s row brings the group back ON THE HOST', S({ p2c, p2b }));
          // P4 · multi-client: the phone's reveal travels as a TAB CLICK does — the record's `active` names the host
          // after the phone's own save; the desktop keeps ITS tab (`active` is never in the structural key, §6b)
          await pickRow(T[sidA]);
          const saved = await until(() => { const c = chainFromDisk(); return !!(c && c.tabs && c.tabs[c.active] && c.tabs.length === 2 && c.active === 0); }, 12000, 250);
          const deskAfter = await R13(P1);
          ok(gateOf(saved) && deskAfter.active === sidB, '13 P4 the phone\'s reveal of the host is saved like a tab click (data/layouts.json active = 0, the host) and the desktop client keeps its own tab (Bravo) — no new sync path', S({ disk: chainFromDisk(), deskAfter }));
          // P5 · CONTROL: the door neutered to the pre-fix raise (focusWindow) ⇒ the host row leaves Bravo on screen
          await pickRow(T[sidB]);
          await P.ev(`wm.__rv13 = wm.revealWindow; wm.revealWindow = function (id) { this.focusWindow(id); return true; }; return true;`);
          await pickRow(T[sidA]);
          const p5 = await R13(P);
          await P.ev(`wm.revealWindow = wm.__rv13; delete wm.__rv13; return true;`);
          ok(p5.active === sidB && S(p5.shown) === S([sidB]) && p5.activeWin === sidA, '13 P5 CONTROL: with revealWindow neutered to the pre-fix raise, the same HOST row leaves Bravo on screen under the active window Alpha — the incident, reproduced by this leg', S(p5));
        }
        P.close(); await P1.send('Target.closeTarget', { targetId: pp.targetId });
      }
      // D6 (verify r1, 2026-09-26; LAST in this section — it makes and deletes a second desktop, which the phone legs
      //    above must not inherit) · Locate of a group member on ANOTHER desktop: its group is set to show it THERE
      // (raise: false) and the ACTIVE window here stays what it was — switchTab names the tab it shows as the active
      // window, and a window on another desktop must never be it (Ctrl+\ x would have closed it, the taskbar highlight
      // and the phone title named a window nobody could see). As shipped in r0 the desktop-hidden host became active.
      const d6run = (neuter) => ev(`const dm = app.desktopManager; if (!dm) return null; const A = bySid(${S(sidA)}), B = bySid(${S(sidB)}), Cw = bySid(${S(sidC)}); const ch = A._tabChain; if (Cw.isMinimized) wm.restore(Cw.id); wm.switchTab(ch, ch.tabs.indexOf(B.id)); const two = dm.createDesktop('Two'); dm.moveWindowToDesktop(A.id, two); wm.focusWindow(Cw.id); const before = sidOf(wm.activeWindowId); const real = wm.revealWindow; if (${neuter ? 'true' : 'false'}) wm.revealWindow = function (id, { raise = true } = {}) { const w = this.windows.get(id); const c = w._tabChain; const idx = c ? c.tabs.indexOf(id) : -1; if (c && idx >= 0 && c.active !== idx) this.switchTab(c, idx); if (!raise) return true; this.focusWindow(id); return true; }; try { app.flashWindow(${S(sidA)}); await new Promise((r) => setTimeout(r, 300)); } finally { wm.revealWindow = real; } const host = wm.windows.get(ch.tabs[0]); const out = { before, after: sidOf(wm.activeWindowId), active: sidOf(ch.tabs[ch.active]), hidden: !!host._hiddenByDesktop, sameDesk: dm.activeDesktopId === ${S(deskId)} }; dm.moveWindowToDesktop(A.id, ${S(deskId)}); await dm.deleteDesktop(two); wm.focusWindow(Cw.id); return out;`);
      const d6 = await d6run(false);
      ok(gateOf(d6) && d6.before === sidC && d6.after === sidC && d6.active === sidA && gateOf(d6.hidden) && verdictOf(d6.sameDesk), '13 D6 Locate (flashWindow) of the HOST on another desktop: its group is set to show Alpha there, the desktop is not switched, and the ACTIVE window stays Charlie (as shipped in r0: the desktop-hidden Alpha became the active window)', S(d6));
      const d6c = await d6run(true);
      ok(gateOf(d6c) && d6c.before === sidC && d6c.after === sidA && d6c.active === sidA && verdictOf(d6c.hidden), '13 D6 CONTROL: the r0 door (a tab choice that does not keep the active window) makes the desktop-hidden host the active window — the leg sees it', S(d6c));
    }
  }

  // ── 14 · the split keeps every tab on its side (defined above, after the helpers) ──
  await sidesLegs();

  } finally {
    if (P1) P1.close();
    try { if (chrome) chrome.kill('SIGKILL'); } catch { }
    await killSessions();
    try { ws.close(); } catch { }
    { // B-1279 / B-442c (主开发 r12761): what the hub started, ended by identity while the hub lives, judged
      const first = endsOf([ROOT, fakeHome]), again = endsOf([ROOT, fakeHome]);
      ok(first.includes(srv.pid) && again.length === 0, `B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`);
    }
    srv.kill('SIGKILL');
  }
})().catch((e) => ok(false, 'the chrome leg threw', e && (e.stack || e.message)));

console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass} passed, ${fail} failed${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
