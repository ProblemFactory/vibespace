// test-menu-bounds-chrome.mjs — A MENU IS BOUNDED BY THE SCREEN (lane ui-controls-and-bugs; 主开发's width-sweep rule 4,
// 2026-11-13). Every context menu is placed by ONE function, utils.js placeMenu (showContextMenu's and the file explorer's
// own builder): it never leaves the viewport — it moves up / clamps when there is no room below, it scrolls inside when it is
// taller than the screen, a menu whose rows change after it opened is placed again, and a capped menu keeps its closing rows
// (Properties / Terminate / Delete) in view without a scroll. The REAL drawers, bundled from the tree (esbuild), in a real
// headless Chrome at 1024×700 and 800×600, each menu opened near the bottom-right corner; every row's box is read.
//   ① a short menu: every row inside the viewport
//   ② a long menu (the session card's shape: a 7-row last group ending «Properties…» «Terminate»): the menu inside the
//      viewport, it scrolls inside, its last two rows visible without a scroll
//   ③ the file explorer's builder, then its office rows patched in after it opened (the sweep's 1024 defect): «Delete»
//      still inside the viewport
//   ④ a submenu opened at the bottom-right: inside the viewport
//   ④b / ④c (B-87fd (1), r5642): a phone's submenu below its row — wrapped, inside the window, its last row reachable (thirty rows
//      scroll inside); a wide window's submenu flipped to the left — its right edge on its row's left edge (the fast pins hold the REDs)
//   ⑤ a menu that places itself (the desktop list: rows patched, then its own top) is never re-placed behind its back; a
//      plain menu its caller patches is not moved either (following is the file explorer builder's opt-in)
//   ⑥ followContent (one helper for every follower): runs once filled, again on growth, never after its box left
//   ⑦ an OFF row is drawn at full strength (its why's effective opacity 1)
//   CONTROL: ③ with the re-placement switched off (no MutationObserver) — «Delete» falls below the screen: the judge bites
import fs from 'node:fs'; import path from 'node:path'; import net from 'node:net';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { ONBOARDED_SOURCE, scratchDir, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // test-architecture: every chrome suite pre-sets 'vs-onboarded' before it navigates
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): the start's own temp folder
// B-1279 slice 4 (主开发 r11298, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-menu-bounds-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const require = createRequire(path.join(ROOT, 'package.json'));
const CHROME = ['/opt/google/chrome/chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
const esb = require('esbuild'); const WebSocket = require('ws');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log('  ✓ ' + n); } else { failed++; console.error('  ✗ ' + n + (e ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.once('error', rej); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
const tmp = scratchDir('menu-bounds');   // the suite helper's scratch (test-ci-gate-tiers: no gated suite claims a fixed /tmp path)
const entry = `import * as U from './src/lib/utils.js'; import { installExplorerOps } from './src/lib/file-explorer-ops.js';
class FE {} installExplorerOps(FE); const fe = new FE();
window.__menus = { showContextMenu: U.showContextMenu, followContent: U.followContent, fe };`;
const js = (await esb.build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'js' }, bundle: true, format: 'iife', write: false, logLevel: 'silent' })).outputFiles[0].text;
fs.writeFileSync(path.join(tmp, 'menus.html'), `<!doctype html><html data-theme="dark"><head><link rel="stylesheet" href="file://${ROOT}/public/style.css"><link rel="stylesheet" href="file://${ROOT}/public/viewers.css"></head><body style="background:#1e1e1e;margin:0"><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`);
const CDP = await freePort();
// B-1279 slice 4 (主开发 r11298, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--allow-file-access-from-files', `--user-data-dir=${path.join(tmp, 'prof')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
try {
  let target = null; target = await waitPageTarget(CDP, { polls: 60, everyMs: 250 }); // B-fcae: the one waiter (a miss always waits)
  const ws = new WebSocket(target.webSocketDebuggerUrl); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  // the boxes of the open menu (the last one) and of its rows, viewport px; `vis` = inside the menu's visible box
  const READ = `(() => { const ms = [...document.querySelectorAll('.context-menu:not(.context-submenu)')]; const m = ms[ms.length - 1]; if (!m) return null;
    const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; const mb = R(m);
    const rows = [...m.children].filter((k) => /context-menu-(item|caption|note)/.test(k.className)).map((k) => { const b = R(k); return { text: k.textContent.trim(), ...b, vis: b.t >= mb.t - 0.5 && b.b <= mb.b + 0.5 }; });
    return { vw: innerWidth, vh: innerHeight, menu: mb, scrolls: m.scrollHeight > m.clientHeight + 1, overflowY: getComputedStyle(m).overflowY, rows }; })()`;
  const inside = (b, vw, vh) => b.l >= -0.5 && b.t >= -0.5 && b.r <= vw + 0.5 && b.b <= vh + 0.5;
  const ROWS = (n, pre) => Array.from({ length: n }, (_, i) => ({ label: `${pre} ${i + 1}`, action: () => {} }));
  for (const [vw, vh] of [[1024, 700], [800, 600]]) {
    const at = `${vw}x${vh}`;
    await cdp('Emulation.setDeviceMetricsOverride', { width: vw, height: vh, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: `file://${tmp}/menus.html` }); await sleep(600);
    await ev('new Promise((r) => { const t = setInterval(() => { if (window.__menus) { clearInterval(t); r(1); } }, 50); })');
    const X = vw - 12, Y = vh - 12;
    // ① a short menu
    await ev(`(() => { __menus.showContextMenu(${X}, ${Y}, ${JSON.stringify(ROWS(8, 'Row'))}.map((x) => ({ ...x, action() {} }))); return 1; })()`); await sleep(100);
    const s1 = await ev(READ);
    check(`${at} ① a short menu opened at the bottom-right corner: the menu and EVERY row inside the viewport`, !!s1 && gateOf(inside(s1.menu, vw, vh)) && verdictOf(s1.rows.every((r) => inside(r, vw, vh))), s1 && { menu: s1.menu, out: s1.rows.filter((r) => !inside(r, vw, vh)).map((r) => r.text) });
    // ② a long menu: the session card's shape (groups; the last one 7 rows ending Properties… / Terminate)
    const long = [...ROWS(12, 'Open'), { separator: true }, ...ROWS(8, 'Locate'), { separator: true }, ...ROWS(5, 'Admin'), { label: 'Properties…', action() {} }, { label: 'Terminate', action() {} }];
    await ev(`(() => { __menus.showContextMenu(${X}, ${Y}, ${JSON.stringify(long)}.map((x) => x.separator ? x : ({ ...x, action() {} }))); return 1; })()`); await sleep(150);
    const s2 = await ev(READ);
    const tail2 = s2 && s2.rows.slice(-2);
    check(`${at} ② a menu taller than the screen stays inside the viewport and scrolls INSIDE`, !!s2 && gateOf(inside(s2.menu, vw, vh)) && gateOf(s2.scrolls) && verdictOf(/auto|scroll/.test(s2.overflowY)), s2 && { menu: s2.menu, scrolls: s2.scrolls, overflowY: s2.overflowY });
    check(`${at} ② its closing rows («Properties…», «Terminate») are in view without a scroll`, !!tail2 && tail2.map((r) => r.text).join('|') === 'Properties…|Terminate' && verdictOf(tail2.every((r) => r.vis && inside(r, vw, vh))), tail2);
    check(`${at} ② every visible row is inside the viewport (the rest are inside the menu's own scroll)`, !!s2 && verdictOf(s2.rows.filter((r) => r.vis).every((r) => inside(r, vw, vh))), s2 && s2.rows.filter((r) => r.vis && !inside(r, vw, vh)).map((r) => r.text));
    // ③ the file explorer's own builder: the file menu's shape, then its office rows patched in AFTER it opened
    const fileMenu = (noObserver) => `(async () => { ${noObserver ? 'const MO = window.MutationObserver; window.MutationObserver = undefined;' : ''}
      document.querySelectorAll('.context-menu').forEach((m) => m.remove());
      const items = [{ label: 'Open', action() {} }, { label: 'Edit', action() {} }, { label: 'Open as Hex', action() {} }, { key: 'office-1', note: true, label: 'Checking LibreOffice…' },
        { sep: true }, ...Array.from({ length: 6 }, (_, i) => ({ label: 'Copy ' + i, action() {} })), { sep: true }, { label: 'Rename', action() {} }, { label: 'Properties', action() {} }, { label: 'Delete', action() {} }];
      const menu = __menus.fe._buildMenu(${X}, ${Y}, items);
      const before = menu.getBoundingClientRect().bottom;
      __menus.fe._patchMenuRows(menu, 'office', [{ key: 'office-1', note: true, label: 'LibreOffice Calc is not installed on this machine' }, { key: 'office-2', label: 'Install LibreOffice on this machine…', action() {} },
        { key: 'office-3', label: 'Open with…', action() {} }, { key: 'office-4', label: 'Open with another app…', action() {} }, { key: 'office-5', label: 'Show in folder', action() {} }, { key: 'office-6', label: 'One more', action() {} }]);
      await new Promise((r) => setTimeout(r, 120));
      ${noObserver ? 'window.MutationObserver = MO;' : ''}
      const del = [...menu.children].find((k) => k.textContent.trim() === 'Delete').getBoundingClientRect();
      return { before, menu: (() => { const r = menu.getBoundingClientRect(); return { t: r.top, b: r.bottom, l: r.left, r: r.right }; })(), del: { t: del.top, b: del.bottom, l: del.left, r: del.right }, vh: innerHeight }; })()`;
    const s3 = await ev(fileMenu(false));
    check(`${at} ③ the file explorer's menu, its office rows patched in after it opened: still inside the viewport, «Delete» on screen`, !!s3 && s3.menu.t >= -0.5 && s3.menu.b <= vh + 0.5 && s3.del.b <= vh + 0.5 && s3.del.t >= -0.5, s3);
    const c3 = await ev(fileMenu(true));
    check(`${at} CONTROL ③ with the re-placement switched off, the grown menu runs past the screen (the judge bites)`, !!c3 && (c3.menu.b > vh + 0.5 || c3.del.b > vh + 0.5), c3);
    // ④ a submenu at the bottom-right
    await ev(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); __menus.showContextMenu(${X}, ${Y}, [{ label: 'One', action() {} }, { label: 'More', children: Array.from({ length: 9 }, (_, i) => ({ label: 'Sub ' + i, action() {} })) }]); const row = [...document.querySelectorAll('.context-menu > .context-menu-item')].find((e) => /^More/.test(e.textContent)); row.dispatchEvent(new MouseEvent('mouseenter')); return 1; })()`);
    await sleep(200);
    const s4 = await ev(`(() => { const sub = [...document.querySelectorAll('.context-menu .context-menu')].find((e) => e.style.display !== 'none'); if (!sub) return null; const r = sub.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; })()`);
    check(`${at} ④ a submenu opened at the bottom-right is inside the viewport`, !!s4 && verdictOf(inside(s4, vw, vh)), s4);
    // ⑤ A MENU THAT PLACES ITSELF IS NEVER MOVED BEHIND ITS BACK (the acceptance reader's must-fix: the desktop list keeps its
    // TOP after a remote change patches its rows — lane desktop-doors-table r4/r5; an observer on every menu re-placed it from
    // its anchor, so its rows moved under the pointer). The desktop list's protocol: opened with `up` from the taskbar, rows
    // patched in, then its own placement writes its top. A plain menu a caller patches is not moved either (the release's).
    const own = await ev(`(async () => { document.querySelectorAll('.context-menu').forEach((m) => m.remove());
      const m = __menus.showContextMenu(${X}, ${Y}, Array.from({ length: 6 }, (_, i) => ({ label: 'Desk ' + i, action() {} })), 'context-menu', { up: true, placesItself: true });
      const kept = Math.round(m.getBoundingClientRect().top) - 40; m.style.top = kept + 'px';   // its own placement (keep-its-top)
      for (let i = 0; i < 3; i++) { const r = document.createElement('div'); r.className = 'context-menu-item'; r.textContent = 'Added ' + i; m.insertBefore(r, m.children[1]); }
      m.style.top = kept + 'px';   // _placeList after the patch: the top it stood at
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const top = Math.round(m.getBoundingClientRect().top), pinned = [...m.children].filter((k) => k.dataset && k.dataset.menuTail).length;   // read before the next menu (one per class) takes its place
      const plain = __menus.showContextMenu(${X} - 300, 40, Array.from({ length: 3 }, (_, i) => ({ label: 'Plain ' + i, action() {} })));
      const pTop = plain.getBoundingClientRect().top; plain.appendChild(Object.assign(document.createElement('div'), { className: 'context-menu-item', textContent: 'Late' }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { kept, top, pinned, plainMoved: Math.round(plain.getBoundingClientRect().top - pTop) }; })()`);
    check(`${at} ⑤ a menu that places itself (the desktop list's protocol: rows patched, then its own top written) is never re-placed behind its back — its top stays where its owner put it, no row pinned`, !!own && own.top === own.kept && own.pinned === 0, own);
    check(`${at} ⑤ …and a plain menu its caller patches is not moved either (following is the builder's opt-in — the release's behaviour)`, !!own && own.plainMoved === 0, own);
  }
  // ⑥ FOLLOWING AN OPEN BOX (utils.js followContent — placeMenu's opt-in follow and the status bar's panel settle; the reader's
  // panel-1 mutant — the re-settle on growth dropped — had no red suite): it runs once filled, again when its content grows,
  // and ends with the box
  const fol = await ev(`(async () => { const box = document.createElement('div'); document.body.appendChild(box); let n = 0;
    if (typeof __menus.followContent !== 'function') return null;
    __menus.followContent(box, () => { n++; });
    box.textContent = 'filled'; await new Promise((r) => setTimeout(r, 60)); const afterFill = n;
    box.appendChild(document.createElement('div')).textContent = 'grew'; await new Promise((r) => setTimeout(r, 80)); const afterGrow = n;
    box.remove(); box.textContent = 'gone'; await new Promise((r) => setTimeout(r, 80)); return { afterFill, afterGrow, afterGone: n }; })()`);
  check('⑥ followContent: it runs once the box is filled, again when its content grows (one frame), and never after the box left the page', !!fol && fol.afterFill >= 1 && fol.afterGrow > fol.afterFill && fol.afterGone === fol.afterGrow, fol);
  // ⑦ THE OFF ROW IS WORDS AT FULL STRENGTH (the reader's grammar-1 mutant — an off row at opacity .4 again — had no red suite)
  const offr = await ev(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); const m = __menus.showContextMenu(40, 40, [{ label: 'Live', action() {} }, { label: 'Blocked', off: 'it needs a sign-in' }]);
    const row = m.querySelector('.context-menu-off'); if (!row) return null; let o = 1; for (let e = row.querySelector('.door-why'); e && e !== document.body; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
    const why = row.querySelector('.door-why'); return { o, why: why && why.textContent, whyColor: why && getComputedStyle(why).color }; })()`);
  check('⑦ an OFF row draws at full strength — its why\'s effective opacity 1 (never a greyed row with a tooltip)', !!offr && offr.o >= 0.99 && offr.why === 'it needs a sign-in', offr);
  // ④b / ④c (B-87fd (1), 主开发 r5642) THE SUBMENU's OPEN ON A REAL PAGE — DRAW, MEASURE, PLACE (src/lib/utils.js openSubmenu). The fast
  // scripts/test-menu-bounds-pins.mjs drives the same sequence over a MODEL of the CSS shrink-to-fit rule and holds the REDs (the
  // present tip's sequence); this browser reading is the proof the model stands for.
  const SUBROWS = (n) => Array.from({ length: n }, (_, i) => ({ label: `Member ${i + 1} with a long name · can bill usage credits past its quota · out of quota until Nov 30, 8:53 PM`, action() {} }));
  const openSub = (x, y, n) => `(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); __menus.showContextMenu(${x}, ${y}, [{ label: 'One row whose words make this menu as wide as a phone lets it be', action() {} }, { label: 'Team', children: ${JSON.stringify(SUBROWS(n).map((r) => r.label))}.map((label) => ({ label, action() {} })) }, { label: 'Below one', action() {} }, { label: 'Below two', action() {} }]); const row = [...document.querySelectorAll('.context-menu > .context-menu-item')].find((e) => /^Team/.test(e.textContent)); row.dispatchEvent(new MouseEvent('mouseenter')); return 1; })()`;
  const READSUB = `(() => { const sub = [...document.querySelectorAll('.context-menu .context-menu')].find((e) => e.style.display !== 'none'); if (!sub) return null; const row = sub.parentElement; const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const s = R(sub), rw = R(row); sub.scrollTop = sub.scrollHeight; const last = R(sub.lastElementChild); return { s, row: rw, last, below: sub.classList.contains('context-menu-below'), scrolls: sub.scrollHeight > sub.clientHeight + 1, vw: innerWidth, vh: innerHeight }; })()`;
  // ④b a phone (390×844), the parent menu as wide as the phone (neither side holds its submenu), its row low in the window: below its
  // row, its names wrapped (taller than first measured), inside the window, its last row reachable
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: false });
  for (const [n, what] of [[4, 'four wrapped rows'], [30, 'thirty wrapped rows (taller than the window)']]) {
    await ev(openSub(20, 700, n)); await sleep(250);
    const b = await ev(READSUB);
    check(`390×844 ④b ${what}: drawn below its row, inside the window, its last row reachable (scrolled into the submenu's own box)`, !!b && gateOf(b.below) && gateOf(inside(b.s, b.vw, b.vh)) && b.last.b <= b.s.b + 0.5 && b.last.t >= b.s.t - 0.5 && (n < 30 || verdictOf(b.scrolls)), b);
  }
  // ④c a wide window (1280×900), the menu at its right edge: the submenu to its left keeps the width it was measured at — its right
  // edge on its row's left edge, never back over its row
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await ev(openSub(1270, 200, 5)); await sleep(250);
  const c = await ev(READSUB);
  check('1280×900 ④c a submenu flipped to its row\'s left sits beside it: its right edge on the row\'s left edge (never back over its row), inside the window', !!c && !c.below && Math.abs(c.s.r - c.row.l) <= 1 && verdictOf(inside(c.s, c.vw, c.vh)), c);
  // (the ONE-placement source pin: MOVED to the fast scripts/test-menu-bounds-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)
} finally { cleanup(); }
console.log(failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
