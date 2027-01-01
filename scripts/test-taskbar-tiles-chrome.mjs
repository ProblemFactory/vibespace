#!/usr/bin/env node
// B-eece (主开发 r10085, lane card-door-in-chat): THE TASKBAR's TILES IN A REAL PAGE — ONE WIDTH FOR EVERY TILE, A PATH's END KEPT. The
// person (2026-12-07, with a picture of the taskbar): «话说宽度是怎么计算的，为啥设备运维大师那个宽度那么窄», then «我觉得这个 UX 不是很好».
// A THROWAWAY hub in a git worktree + headless chrome over raw CDP. The windows are plain frames (kind machine-app: never persisted, no
// app behind them) whose titles are SET here — made-up names and folders under the hub's own home: the one set-up, named; the page is
// otherwise only read, and pressed through THE door.
//   ① RED CONTROL — the RELEASE's rules on this page (src/lib/taskbar.js without its path painter, built as the product builds, and
//      style.css's tile rule as the release had it, both served through the Fetch domain): at the wide bar the group tile is NARROWER
//      than its neighbours, and the long path is cut at its END (its last folder not drawn) — the pictures BEFORE
//   ② the wide bar (1600 × 900): six tiles, one a group of two windows — every tile ONE width (± 1 px): the cap while the strip has room
//   ③ the long path: its LAST FOLDER whole in its tile, the head cut before it, this machine's home written «~»
//   ④ the other second lines: a paired machine's folder — its label at the start, its last folder whole; a kind's words one text as
//      before (no spans); the group's words, and no number on its icon; every single tile's hover words the window's WHOLE title
//   ⑤ the narrow bar (951 × 585): twelve tiles — every tile one width, never under the floor (90); the «+N» chip counts exactly the
//      tiles the strip cuts, as today; a markup-shaped folder drawn as its characters (no element made, nothing run)
//   ⑥ a tile's PRESS (THE door: scripts/scratch.mjs realClicker) focuses its window
//   ⑦ zh and ja: one width at the wide bar, the group's words in the page's language
//   ⑨ B-6cf9 ON A PATH LINE (主开发 r10269): a press on a tile's second line whose window's title changes in its own mousedown TAKES (the
//      active window minimized) — the line, never a span the painter redraws, takes the press; RED CONTROL: the spans taking the press
//      again (748c4f3a5's form) — the planted press does not take
//   ⑧ THE DESKTOP TIER's FOUR VIEWPORTS (scripts/test-desktop-small-chrome.mjs's: 951 × 585, 1024 × 600, 1100 × 700, 1280 × 640 — 主开发
//      r10216): twelve tiles — every tile at the FLOOR (one width, 90), then the «+N» chip pressed (THE door) and its list drawn: the list
//      holds exactly the tiles the strip cuts; a picture of each, in the release's rules (①) and in this tip's
//   PICTURES (--shots <dir>, or VS_UI_SHOTS_DIR): BEFORE (①) and AFTER, the same scenes — the wide bar (six tiles, one group) and the
//   narrow bar (twelve); zh and ja after; at each of ⑧'s four viewports «<before|after>-<w>x<h>-floor.png» (the tiles at their floor
//   width) and «<before|after>-<w>x<h>-chip-list.png» (the «+N» chip's list open over the strip). The tile's real HTML5 drag (its data the window's id, the desktop button it springs) and the
//   «+N» list stay heavy scripts/test-desktop-small-chrome.mjs ⑥ / ⑯; the pure split: fast scripts/test-desktop-small.mjs §3c.
// Run: node scripts/test-taskbar-tiles-chrome.mjs [--shots DIR]   (SKIPs without chrome)
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, realClicker, relayBroadcastJs } from './scratch.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs'; // ①'s RED CONTROL: the patched copy lives outside the checkout
import { buildPatchedBundle } from './pairing-ui-harness.mjs'; // …built into a client bundle the control page is served
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs'; // 主开发 r10607: the Chrome starts through THE ONE SCRUB (test-start-scrub-debt's two laws)
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('tiles-chrome'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
const chromeTmp = path.join(root, 'chrome-tmp');   // r10607: the browser's own temp folder, under the run's root (the scrub's second law)
for (const d of [fakeHome, chromeHome, profile, chromeTmp]) fs.mkdirSync(d, { recursive: true });
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-taskbar-tiles-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { passed++; console.log('  ✓ ' + n); } else { failed++; console.log('  ✗ ' + n + (e === undefined ? '' : ' — ' + JSON.stringify(e).slice(0, 900))); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the RELEASE's rules (the control): the painter's one line out of taskbar.js, the tile's flex as the release had it ──
const TB_REL = 'src/lib/taskbar.js', PAINT = '  pathSpans(subtitle, app._localHome);';
const tbSrc = fs.readFileSync(path.join(repo, TB_REL), 'utf8'), cssSrc = fs.readFileSync(path.join(repo, 'public/style.css'), 'utf8');
const FLEX_NOW = '  flex: 1 1 0; transition: var(--moves);', FLEX_REL = '  flex-shrink: 1; transition: var(--moves);';
check('control: the painter\'s line is in taskbar.js once, the tile\'s one-width rule in style.css once (the control takes each out)', tbSrc.split(PAINT).length === 2 && cssSrc.split(FLEX_NOW).length === 2);
const MUT = mutantCopies('taskbar-tiles', repo);
const relBundle = await buildPatchedBundle(MUT, TB_REL, tbSrc.split('\n').filter((l) => !l.startsWith(PAINT)).join('\n'), 'release');
const relCss = cssSrc.split(FLEX_NOW).join(FLEX_REL);
for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 1, label: 'control: ' })) check(row.name, verdictOf(row.pass), row.detail);

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_OPEN: '1' } });
// the browser through THE DOOR (§47h: scripts/cdp-page-target.mjs startChrome — the launch and its page target's wait in one)
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${profile}`, 'about:blank'], { env: driverEnv(process.env, { roots: [root], runnerNames: false, tmp: chromeTmp, home: chromeHome }), polls: 40, everyMs: 250 });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { }
  try { hub.stop(); } catch { }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
};
process.on('exit', cleanup);

const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0, control = false, served = 0; const pend = new Map();
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method !== 'Fetch.requestPaused') return;
  const p = m.params, u = new URL(p.request.url);
  const body = control && u.pathname === '/bundle.js' ? [relBundle, 'application/javascript'] : control && u.pathname === '/style.css' ? [relCss, 'text/css'] : null;
  if (body) { served++; cdp('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: body[1] }, { name: 'Cache-Control', value: 'no-store' }], body: Buffer.from(body[0]).toString('base64') }).catch(() => { }); }
  else cdp('Fetch.continueRequest', { requestId: p.requestId }).catch(() => { });
});
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, ms = 20000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { } if (v) return v; if (Date.now() - t0 > ms) return v; await sleep(150); } };
const realClick = realClicker({ evalJs, cdp });
const shot = async (name) => {
  if (!SHOTS) return;
  const b = await evalJs(`(() => { const r = document.getElementById('taskbar').getBoundingClientRect(); return { x: r.left, y: Math.max(0, r.top - 4), w: r.width, h: r.height + 8 }; })()`);
  const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: b.x, y: b.y, width: Math.max(1, b.w), height: Math.max(1, b.h), scale: 1 } });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64'));
};
const openPage = async (lang, [w, h]) => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await until('!!(window.app && app.wm)', 30000); await evalJs(`localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); true`);
  await cdp('Page.reload'); await until('!!(window.app && app.wm)', 30000); await evalJs('app.ready'); await until(`!document.getElementById('loading-screen')`, 30000);
  await until('!!app._localHome', 15000);
};
// THE SET-UP (named): every window closed, then plain frames with made-up titles; two of them made one group (a tab chain)
const LONG_LAST = 'ledger-sync-service';
const SCENE = (twelve) => `(async () => {
  document.querySelectorAll('[data-popover]').forEach((p) => p.remove());
  for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id);
  const H = app._localHome, mk = (title) => app.wm.createWindow({ title, type: 'machine-app', width: 420, height: 260 });
  const ws = { long: mk('Ledger agent — ' + H + '/work/clients/northwind/integrations/${LONG_LAST}'), billing: mk('Billing review — ' + H + '/work/clients/northwind/billing-portal'),
    paired: mk('Payments API — build-box: /home/dev/src/payments-api'), kind: mk('Calculator'), docs: mk('Docs pass — ' + H + '/work/clients/contoso/handbook-site') };
  const g1 = mk('Release notes — ' + H + '/work/oss/release-notes'), g2 = mk('Changelog — ' + H + '/work/oss/changelog-tool');
  app.wm.createTabChain(g1, g2);
  if (${twelve ? 'true' : 'false'}) {
    for (const n of ['seven', 'eight', 'nine', 'ten', 'eleven']) ws[n] = mk('Agent ' + n + ' — ' + H + '/work/lab/agent-' + n);
    ws.markup = mk('Probe — ' + H + '/tmp/<img src=x onerror="window.__tbx=1">');
  }
  app.wm.focusWindow(ws.docs.id);
  await new Promise((r) => setTimeout(r, 300)); app.updateTaskbar();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { ids: Object.fromEntries(Object.entries(ws).map(([k, w]) => [k, w.id])), group: g1.id, home: H };
})()`;
const TILES = `(() => { const strip = document.getElementById('taskbar-items'), sr = strip.getBoundingClientRect();
  const tiles = [...strip.querySelectorAll(':scope > .taskbar-item')].map((el) => { const r = el.getBoundingClientRect(), sub = el.querySelector('.taskbar-subtitle');
    return { id: el.dataset.winId, w: Math.round(r.width * 10) / 10, left: r.left - sr.left, right: r.right - sr.left, group: el.classList.contains('taskbar-group'), title: el.title,
      sub: sub ? sub.textContent : null, path: !!(sub && sub.classList.contains('tb-path')), spans: sub ? sub.children.length : 0, icon: (el.querySelector('.taskbar-icon-stack') || {}).textContent ?? null, label: el.getAttribute('aria-label'), active: el.classList.contains('active') }; });
  const chip = document.getElementById('taskbar-overflow'), gap = parseFloat(getComputedStyle(strip).columnGap) || 0;
  return { stripW: sr.width, gap, tiles, chip: chip && !chip.hidden ? chip.textContent : null, cut: tiles.filter((t) => t.left < -0.5 || t.right > sr.width + 0.5).map((t) => t.id),
    imgs: strip.querySelectorAll('img').length, tbx: window.__tbx === undefined ? null : window.__tbx }; })()`;
// a tile's last folder: its characters' boxes inside the line's visible box (a Range reads the laid-out glyphs, clipped or not — a folder
// past the line's end lies past its box), and the head cut before it
const LAST = (id, last) => `(() => { const el = document.querySelector('#taskbar-items > .taskbar-item[data-win-id="' + ${JSON.stringify(id)} + '"]'), sub = el && el.querySelector('.taskbar-subtitle'); if (!sub) return null;
  const box = sub.getBoundingClientRect(), tw = document.createTreeWalker(sub, NodeFilter.SHOW_TEXT), nodes = []; let n, text = '';
  while ((n = tw.nextNode())) { nodes.push([n, text.length]); text += n.data; }
  const last = ${JSON.stringify(last)}, at = text.lastIndexOf(last); if (at < 0) return { found: false, text };
  const pos = (i) => { for (let k = nodes.length - 1; k >= 0; k--) if (i >= nodes[k][1]) return [nodes[k][0], i - nodes[k][1]]; return [nodes[0][0], 0]; };
  const a = pos(at), b = pos(at + last.length - 1), range = document.createRange(); range.setStart(a[0], a[1]); range.setEnd(b[0], b[1] + 1);
  const rr = range.getBoundingClientRect(), head = sub.querySelector('.tb-path-head'), tail = sub.querySelector('.tb-path-tail');
  return { found: true, text, inside: rr.width > 0 && rr.left >= box.left - 0.5 && rr.right <= box.right + 0.5, rr: [Math.round(rr.left), Math.round(rr.right)], box: [Math.round(box.left), Math.round(box.right)],
    head: head ? head.textContent : null, tail: tail ? tail.textContent : null, headCut: head ? head.scrollWidth > head.clientWidth + 0.5 : null, tailCut: tail ? tail.scrollWidth > tail.clientWidth + 0.5 : null }; })()`;
const settle = () => evalJs('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), 120))))');
const tilesOf = async () => { await settle(); return evalJs(TILES.replace("title: el.title,", "title: el.title, winTitle: (app.wm.windows.get(el.dataset.winId) || {}).title,")); };
const spread = (f) => { const ws = f.tiles.map((t) => t.w); return ws.length ? Math.max(...ws) - Math.min(...ws) : Infinity; };
const want = (f) => Math.min(200, Math.max(90, (f.stripW - f.gap * (f.tiles.length - 1)) / f.tiles.length));
const WIDE = [1600, 900], NARROW = [951, 585];
const VIEWS = [[951, 585], [1024, 600], [1100, 700], [1280, 640]];   // the desktop tier's four (test-desktop-small-chrome VIEWPORTS)
// a picture of the «+N» chip's list over the strip: from the list's top to the taskbar's foot, the page's whole width
const shotList = async (name) => {
  if (!SHOTS) return;
  const b = await evalJs(`(() => { const t = document.getElementById('taskbar').getBoundingClientRect(), p = document.querySelector('.taskbar-overflow-list'); const q = p && p.getClientRects().length ? p.getBoundingClientRect() : t; const top = Math.max(0, Math.min(t.top, q.top) - 4); return { x: 0, y: top, w: innerWidth, h: t.bottom - top + 4 }; })()`);
  const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: b.x, y: b.y, width: Math.max(1, b.w), height: Math.max(1, b.h), scale: 1 } });
  fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64'));
};
// the list as a person sees it: createPopover builds it HIDDEN below its chip and taskbar.js places it above the chip on the next frame
// (menuPlace) — read (and pictured) only once it is shown and stands above its chip, never at its first place
const LIST = `(() => { const p = document.querySelector('.taskbar-overflow-list'), c = document.getElementById('taskbar-overflow'); if (!p || !c || !p.getClientRects().length || getComputedStyle(p).visibility === 'hidden') return null; if (!(p.getBoundingClientRect().bottom <= c.getBoundingClientRect().top + 1)) return null; const rows = [...p.querySelectorAll('.overlap-switcher-item')]; return { rows: rows.length, ids: rows.map((r) => r.dataset.winId) }; })()`;
/** ⑧: at each of the four viewports, twelve tiles: the strip at its floor (a picture), the «+N» chip pressed through THE door and its list
 *  (a picture), the chip pressed again (its list closes) — `phase` names the pictures (before = the release's rules, after = this tip) */
const fourViews = async (phase) => {
  const out = [];
  for (const [w, h] of VIEWS) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    const s = await evalJs(SCENE(true)), f = await tilesOf();
    await shot(`${phase}-${w}x${h}-floor.png`);
    const pressed = f.chip ? await realClick('#taskbar-overflow') : false;
    const list = pressed ? await until(LIST, 5000) : null;
    await shotList(`${phase}-${w}x${h}-chip-list.png`);
    if (list) { await realClick('#taskbar-overflow'); await until(`!document.querySelector('.taskbar-overflow-list')`, 3000); }
    out.push({ w, h, f, pressed, list, ids: s.ids });
  }
  return out;
};
const ZH = (await import('../src/lib/i18n-zh.js')).default, JA = (await import('../src/lib/i18n-ja.js')).default;

try {
  check('the hub boots', verdictOf(await hub.ready().then(() => true, () => false)));
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });

  // ── ① the RELEASE's rules on this page: the pictures BEFORE, and its two faults ──
  console.log('① RED CONTROL — the release\'s rules (its taskbar.js without the path painter, its tile rule), served to this page');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/bundle.js*', requestStage: 'Request' }, { urlPattern: '*/style.css*', requestStage: 'Request' }] });
  control = true;
  await openPage('en', WIDE);
  let sc = await evalJs(SCENE(false));
  const r1 = await tilesOf(), rl = await evalJs(LAST(sc.ids.long, LONG_LAST));
  await shot('before-wide-en.png');
  const rg = r1.tiles.find((t) => t.group), rs = r1.tiles.filter((t) => !t.group);
  check(`RED CONTROL: the page was served the release's bundle and stylesheet (${served}×)`, served >= 2, served);
  check(`RED CONTROL: at the wide bar the release's tiles are UNEVEN — the group tile narrower than its neighbours (group ${rg && rg.w} px, the singles ${rs.map((t) => t.w).join(' / ')})`, !!rg && rs.length === 5 && rg.w < Math.max(...rs.map((t) => t.w)) - 1 && spread(r1) > 1, r1.tiles);
  check('RED CONTROL: the release cuts the long path at its END — its last folder lies past the line (not drawn)', !!rl && rl.found && rl.inside === false && rl.tail === null, rl);
  await cdp('Emulation.setDeviceMetricsOverride', { width: NARROW[0], height: NARROW[1], deviceScaleFactor: 1, mobile: false });
  sc = await evalJs(SCENE(true)); await tilesOf();
  await shot('before-narrow-en.png');
  console.log('①b the release\'s rules at the desktop tier\'s four viewports: the pictures BEFORE (the floor, the «+N» chip\'s list)');
  const before4 = await fourViews('before');
  check(`RED CONTROL ①b: the release's page drew the four viewports (${before4.map((v) => `${v.w}: ${v.f.tiles.length} tiles, «${v.f.chip}»`).join(' · ')})`, before4.length === 4 && before4.every((v) => v.f.tiles.length === 12), before4.map((v) => ({ w: v.w, chip: v.f.chip, list: v.list })));
  control = false; await cdp('Fetch.disable');

  // ── ② ③ ④ ⑥ the wide bar, the real page ──
  console.log('② the wide bar (1600 × 900): six tiles, one a group — ONE width');
  await openPage('en', WIDE);
  sc = await evalJs(SCENE(false));
  const f2 = await tilesOf();
  await shot('after-wide-en.png');
  check(`every tile ONE width: ${f2.tiles.map((t) => t.w).join(' / ')} px (an equal share ${want(f2).toFixed(1)}, the cap 200; the group tile among them)`, f2.tiles.length === 6 && f2.tiles.some((t) => t.group) && spread(f2) <= 1 && f2.tiles.every((t) => Math.abs(t.w - want(f2)) <= 1.5), f2);
  console.log('③ the long path: its last folder whole, the cut before it, the home «~»');
  const l3 = await evalJs(LAST(sc.ids.long, LONG_LAST));
  check(`the last folder «${LONG_LAST}» drawn WHOLE inside its tile's line (${l3 && l3.rr} within ${l3 && l3.box})`, !!l3 && l3.found && l3.inside === true && l3.tail === '/' + LONG_LAST && l3.tailCut === false, l3);
  check(`…the head cut BEFORE it, this machine's home written «~» (head «${l3 && l3.head}»)`, !!l3 && l3.headCut === true && typeof l3.head === 'string' && l3.head.startsWith('~/work/clients/'), l3);
  console.log('④ the other second lines, the group, the hover words');
  const l4 = await evalJs(LAST(sc.ids.paired, 'payments-api'));
  check(`a paired machine's folder: its label at the start, its last folder whole (head «${l4 && l4.head}», tail «${l4 && l4.tail}»)`, !!l4 && l4.found && l4.inside === true && l4.tail === '/payments-api' && typeof l4.head === 'string' && l4.head.startsWith('build-box: ~/'), l4);
  const kt = f2.tiles.find((t) => t.id === sc.ids.kind), gt = f2.tiles.find((t) => t.group);
  check(`a kind's words stay ONE text as before («${kt && kt.sub}», no spans)`, !!kt && kt.sub === 'Machine app' && !kt.path && kt.spans === 0, kt);
  check(`the group tile says in words how many windows it is («${gt && gt.sub}»), and its icon has no number: one at the corner of an icon is read as messages`, !!gt && gt.sub === '2 windows' && gt.icon === '' && gt.label.endsWith(' — 2 windows'), gt);
  check('every single tile\'s hover words are its window\'s WHOLE title', f2.tiles.filter((t) => !t.group).every((t) => t.title === t.winTitle && t.title.length > 0), f2.tiles.map((t) => [t.title, t.winTitle]));
  console.log('⑥ a tile\'s press (THE door) focuses its window');
  const sel = `#taskbar-items > .taskbar-item[data-win-id="${sc.ids.billing}"]`;
  const pressed = await realClick(sel);
  check('a REAL press on another tile: its window is the active one', gateOf(pressed) && verdictOf(!!(await until(`app.wm.activeWindowId === ${JSON.stringify(sc.ids.billing)}`, 5000))), { pressed, miss: realClick.lastMiss });

  // ── ⑤ the narrow bar ──
  console.log('⑤ the narrow bar (951 × 585): twelve tiles — one width, the floor, the «+N» chip as today');
  await cdp('Emulation.setDeviceMetricsOverride', { width: NARROW[0], height: NARROW[1], deviceScaleFactor: 1, mobile: false });
  sc = await evalJs(SCENE(true));
  const f5 = await tilesOf();
  await shot('after-narrow-en.png');
  check(`twelve tiles, every one ONE width never under the floor: ${f5.tiles.map((t) => t.w).join(' / ')} px`, f5.tiles.length === 12 && spread(f5) <= 1 && f5.tiles.every((t) => t.w >= 89.5 && Math.abs(t.w - want(f5)) <= 1.5), f5);
  check(`the «+N» chip counts exactly the tiles the strip cuts (${f5.cut.length}: «${f5.chip}»)`, f5.cut.length > 0 ? f5.chip === '+' + f5.cut.length : f5.chip === null, { cut: f5.cut, chip: f5.chip });
  const mt = f5.tiles.find((t) => t.id === sc.ids.markup);
  check('a markup-shaped folder is drawn as its characters — no element made, nothing run', !!mt && typeof mt.sub === 'string' && mt.sub.includes('<img src=x onerror="window.__tbx=1">') && f5.imgs === 0 && f5.tbx === null, { mt, imgs: f5.imgs, tbx: f5.tbx });

  // ── ⑨ B-6cf9 on a path line ──
  console.log('⑨ B-6cf9 on a path line (主开发 r10269): a press on the second line whose title changes in its own mousedown TAKES');
  await cdp('Emulation.setDeviceMetricsOverride', { width: WIDE[0], height: WIDE[1], deviceScaleFactor: 1, mobile: false });
  const take9 = async (undo) => {
    const s9 = await evalJs(SCENE(false)), id = s9.ids.docs, title0 = await evalJs(`app.wm.windows.get(${JSON.stringify(id)}).title`);
    // the RED's set-up (named): the spans take the press again, as 748c4f3a5 drew them
    if (undo) await evalJs(`(() => { const s = document.createElement('style'); s.id = 'tb-red-pe'; s.textContent = '.tb-path > span { pointer-events: auto !important; }'; document.head.appendChild(s); return true; })()`);
    // the plant (test-desktop-small-chrome's B-6cf9 form): the window's title changes in the press's own mousedown
    await evalJs(`(() => { document.addEventListener('mousedown', () => { app.wm.setTitle(${JSON.stringify(id)}, ${JSON.stringify(title0 + ' ·')}); }, { capture: true, once: true }); return true; })()`);
    const pressed = await realClick(`#taskbar-items > .taskbar-item[data-win-id="${id}"] .taskbar-subtitle`);
    await until(`!!(app.wm.windows.get(${JSON.stringify(id)}) || {}).isMinimized`, 1500);
    const f = await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(id)}); return { min: !!(w && w.isMinimized), title: w ? w.title : null }; })()`);
    await evalJs(`(() => { const s = document.getElementById('tb-red-pe'); if (s) s.remove(); app.wm.setTitle(${JSON.stringify(id)}, ${JSON.stringify(title0)}); return true; })()`);
    return { pressed, min: f.min, planted: f.title === title0 + ' ·' };
  };
  const red9 = await take9(true), ok9 = await take9(false);
  check('RED CONTROL ⑨: the spans taking the press again (748c4f3a5\'s form) — the planted press does NOT take', gateOf(red9.planted === true) && red9.min === false, red9);
  check('⑨ B-6cf9 on a path line: a press on a tile\'s second line whose window\'s title changes in its own mousedown TAKES (minimized) — the line, not a span the painter redraws, takes it', gateOf(ok9.planted === true) && gateOf(ok9.pressed === true) && ok9.min === true, ok9);
  // ── ⑧ the desktop tier's four viewports ──
  console.log('⑧ the desktop tier\'s four viewports: twelve tiles at the floor, the «+N» chip and its list');
  const after4 = await fourViews('after');
  for (const v of after4) {
    check(`${v.w} × ${v.h}: twelve tiles, every one ONE width at the floor or above (${[...new Set(v.f.tiles.map((t) => t.w))].join(' / ')} px), the chip «${v.f.chip}» counting the ${v.f.cut.length} tiles the strip cuts`, v.f.tiles.length === 12 && spread(v.f) <= 1 && v.f.tiles.every((t) => t.w >= 89.5) && (v.f.cut.length > 0 ? v.f.chip === '+' + v.f.cut.length : v.f.chip === null), { tiles: v.f.tiles.map((t) => t.w), cut: v.f.cut, chip: v.f.chip });
    if (v.f.cut.length) check(`${v.w} × ${v.h}: the chip pressed (THE door), its list holds EXACTLY the cut tiles (${v.list && v.list.rows} rows)`, gateOf(v.pressed === true) && !!v.list && v.list.rows === v.f.cut.length && v.list.ids.every((id) => v.f.cut.includes(id)), { pressed: v.pressed, list: v.list, cut: v.f.cut });
  }
  // ── ⑩ what each window's conversation does now (row B-5418, src/lib/tile-now.js) ──
  // The set-up (named): the frames are given conversations of a list made here (the page's own reading of the hub's list is stopped for this one page), and what they do comes in as the hub's own message, through the page's own handlers
  const NOW_SCENE = `(async () => {
    const sc = await ${SCENE(false)}, sb = app.sidebar; sc.ids.ended = app.wm.createWindow({ title: 'Old notes — ' + sc.home + '/work/notes', type: 'machine-app', width: 420, height: 260 }).id; app.wm.focusWindow(sc.ids.docs); const wins = app.wm.windows, W = (id) => wins.get(id); sb._mergeAndRender = () => {}; const g2 = W(sc.group)._tabChain.tabs[1];
    const ROWS = [['long', sc.ids.long, 'running', 'runs'], ['billing', sc.ids.billing, 'waiting', 'you'], ['paired', sc.ids.paired, 'idle', 'rests'], ['kind', sc.ids.kind, 'term', null], ['docs', sc.ids.docs, 'idle', 'rests'], ['ended', sc.ids.ended, 'ended', null], ['g1', sc.group, 'idle', 'rests'], ['g2', g2, 'running', 'thinks']];
    window.__row = {}; for (const [name, id, turn] of ROWS) { const w = W(id), term = turn === 'term'; w.type = term ? 'terminal' : 'chat'; w._openSpec = { action: 'x', serverId: 'sess-' + name, backend: 'claude' }; app.wm.setTitleMeta(id, { backend: 'claude' }); window.__row[name] = { id, s: { webuiId: 'sess-' + name, sessionId: name, backendSessionId: name, backend: 'claude', status: turn === 'ended' ? 'stopped' : 'live', webuiMode: term ? 'terminal' : 'chat', name, cwd: sc.home, startedAt: Date.now() }, live: { id: 'sess-' + name, mode: term ? 'terminal' : 'chat', turn: term ? undefined : turn } }; }
    window.__list = () => { sb._allSessions = Object.values(window.__row).map((r) => r.s); sb._webuiSessions = Object.values(window.__row).filter((r) => r.s.status === 'live').map((r) => r.live); for (const fn of sb._listHears || []) fn(); };
    window.__says = (states, whole) => { const at = Date.now() - 3 * 60e3, msg = { type: 'conv-now', ...(whole ? { whole: true } : {}), states: Object.fromEntries(Object.entries(states).map(([k, does]) => ['claude:' + k, does && { does, at }])) }; ${relayBroadcastJs('msg')} };
    window.__list(); window.__says(Object.fromEntries(ROWS.filter((r) => r[3]).map((r) => [r[0], r[3]])), true); return sc; })()`;
  const SAYS = `Object.fromEntries([...document.querySelectorAll('#taskbar-items > .taskbar-item')].map((el) => { const s = el.querySelector('.tile-now'), sub = el.querySelector('.taskbar-subtitle'), r = s && s.getBoundingClientRect(), b = sub.getBoundingClientRect(); return [Object.entries(window.__row).find(([, x]) => x.id === el.dataset.winId)[0], { says: s ? s.textContent : null, title: el.title, line: sub.textContent, clear: [...el.querySelectorAll('.mode-badge')].every((m) => m.getBoundingClientRect().right <= el.querySelector('.taskbar-text').getBoundingClientRect().left + 0.5), stands: !s || (s.scrollWidth <= s.clientWidth && r.right <= el.getBoundingClientRect().right && (el.classList.contains('taskbar-group') ? b.width === 0 : r.right <= b.left && Math.abs(r.top + r.height / 2 - b.top - b.height / 2) <= 1.5)) }]; }))`;
  console.log('⑩ what each window\'s conversation does now, in words on its tile');
  await openPage('en', WIDE); sc = await evalJs(NOW_SCENE); const f10 = await tilesOf(), s10 = await evalJs(SAYS), saidOn = (x) => Object.fromEntries(Object.entries(x).map(([k, v]) => [k, v.says]));
  await shot('now-wide-en.png');
  check('whoever is at work says so, whatever step it is at, and who waits for the person says that, the group of how many of its windows it is true, and then no second number beside it; one at rest and one that does not run say it; the terminal of which nobody can say more says nothing; the word stands whole before the folder, on its line, and the mark at the corner of the icon covers none of it', JSON.stringify(saidOn(s10)) === JSON.stringify({ long: 'Working', billing: 'Waits for you', paired: 'At rest', kind: null, docs: 'At rest', g1: 'Working: 1 window', ended: 'Stopped' }) && Object.values(s10).every((x) => x.stands && x.line && x.clear), s10);
  check('…the tiles are of ONE width all the same, and the pointer reads what it does under the whole name of the window', f10.tiles.length === 7 && f10.tiles.find((t) => t.group).label.endsWith(' — Working: 1 window — 2 windows') && spread(f10) <= 1 && f10.tiles.find((t) => t.id === sc.ids.long).title.endsWith('\nRunning a command · for 3 min') && !f10.tiles.find((t) => t.id === sc.ids.kind).title.includes('\n'), f10.tiles.map((t) => [t.w, t.title]));
  const moved = await evalJs(`(async () => { const tile = (n) => document.querySelector('#taskbar-items > .taskbar-item[data-win-id="' + window.__row[n].id + '"]'), a = [tile('long'), tile('docs')]; window.__row.long.live.turn = 'idle'; window.__row.docs.live.turn = 'running'; window.__list(); window.__says({ long: 'rests', docs: 'writes' }); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return { same: a[0] === tile('long') && a[1] === tile('docs'), now: ${SAYS} }; })()`);
  check('as one ends its turn and another begins, the word changes on the very same tiles, and the words at the pointer with it', moved.same && moved.now.long.says === 'At rest' && moved.now.long.title.endsWith('\nAt rest · for 3 min') && moved.now.docs.says === 'Working' && moved.now.docs.title.endsWith('\nWriting · for 3 min'), moved);
  // a press whose own mousedown takes the word away; and what lies under the pointer where the word stands
  const TILE10 = `#taskbar-items > .taskbar-item[data-win-id="${sc.ids.billing}"]`, under10 = await evalJs(`(() => { const r = document.querySelector('${TILE10} .tile-now').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); document.addEventListener('mousedown', () => { window.__row.billing.s.webuiMode = 'terminal'; window.__row.billing.live.mode = 'terminal'; window.__list(); window.__says({ billing: null }); }, { capture: true, once: true }); return { word: e.classList.contains('tile-now'), tile: !!e.closest('.taskbar-item') }; })()`), pressed10 = await realClick(TILE10);
  check('where the word stands the pointer is on the tile itself, never on the word; and a press whose own mousedown takes the word away is a press on the tile: its window comes to the front', under10.tile && !under10.word && gateOf(pressed10) && verdictOf(!!(await until(`app.wm.activeWindowId === ${JSON.stringify(sc.ids.billing)} && !document.querySelector('${TILE10} .tile-now')`, 5000))), { under10, pressed10, miss: realClick.lastMiss });
  await evalJs(`(() => { const el = document.querySelector('#taskbar-items > .taskbar-group'); el.click(); if (!document.querySelector('.taskbar-group-chooser')) el.click(); return true; })()`); const rows10 = await until(`(() => { const l = [...document.querySelectorAll('.taskbar-group-chooser .overlap-switcher-item')]; return l.length && l.map((r) => [(r.querySelector(':scope > .tile-now') || {}).textContent || null, r.title, [...r.querySelectorAll(':scope > .tile-now, :scope > .taskbar-chooser-label')].every((x) => x.getBoundingClientRect().right <= r.getBoundingClientRect().right + 0.5)]); })()`, 5000);
  check('the group\'s list says which of its tabs it is, and a name that is longer than the list leaves the word its place', JSON.stringify(rows10) === JSON.stringify([['At rest', 'At rest · for 3 min', true], ['Working', 'Thinking · for 3 min', true]]), rows10);
  if (SHOTS) { const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: WIDE[1] - 130, width: 1300, height: 130, scale: 2 } }); fs.writeFileSync(path.join(SHOTS, 'now-list-en.png'), Buffer.from(r.data, 'base64')); }
  // the picture for whoever has never seen it (PICTURES alone): the same bar with names as people give them
  if (SHOTS) { await openPage('zh', WIDE); await evalJs(NOW_SCENE); await evalJs(`(() => { const NAMES = { long: '对账脚本', billing: '发票核对', paired: '支付接口', kind: '部署终端', docs: '使用手册', ended: '旧笔记', g1: '更新说明', g2: '更新记录' };
    for (const [k, x] of Object.entries(window.__row)) { const w = app.wm.windows.get(x.id); app.wm.setTitle(x.id, NAMES[k] + (w.title.includes(' — ') ? w.title.slice(w.title.indexOf(' — ')) : '')); } app.updateTaskbar(); return true; })()`); await settle();
    const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 44, y: WIDE[1] - 46, width: 1390, height: 46, scale: 1.4 } }); fs.writeFileSync(path.join(SHOTS, 'first-look-zh.png'), Buffer.from(r.data, 'base64')); }
  for (const lang of ['zh', 'ja']) for (const [as, size] of [['wide', WIDE], ['narrow', NARROW]]) { await openPage(lang, size); await evalJs(NOW_SCENE); await settle(); await shot(`now-${as}-${lang}.png`); }
  // ── ⑪ the frame: how many windows one covers, and the strip beside a closed sidebar (the first looks of 2026-12-31) ──
  console.log('⑪ a title bar says in words how many windows it covers, or nothing; a closed sidebar has no lit icon');
  await openPage('en', WIDE); const BARS = (ids) => `(() => ${JSON.stringify(ids)}.map((id) => { const b = app.wm.windows.get(id).element.querySelector('.win-overlap-btn'), r = b.getBoundingClientRect(); return [b.textContent, Math.round(r.width) > 0, b.scrollWidth <= b.clientWidth]; }))()`, said11 = (ids, want) => until(`JSON.stringify(${BARS(ids)}) === ${JSON.stringify(JSON.stringify(want))}`, 4000);
  const w11 = await evalJs(`(() => { for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id); const mk = (title) => app.wm.createWindow({ title, type: 'machine-app', width: 520, height: 300 }), at = (w, x, y) => { w.element.style.left = x + 'px'; w.element.style.top = y + 'px'; }; const a = mk('One'), b = mk('Two'), c = mk('Three'); at(a, 20, 20); at(b, 700, 20); at(c, 20, 420); app.wm._scheduleOverlapUpdate(); return [a.id, b.id, c.id]; })()`), none11 = ['', false, true], put = (i, x, y) => evalJs(`(() => { const e = app.wm.windows.get(${JSON.stringify(w11[i])}).element; e.style.left = '${x}px'; e.style.top = '${y}px'; app.wm._scheduleOverlapUpdate(); return true; })()`);
  const alone11 = await said11(w11, [none11, none11, none11]); await put(1, 300, 60); const two11 = await said11(w11, [none11, ['Covers 1 window ▾', true, true], none11]); await put(2, 120, 120); const three11 = await said11(w11, [none11, ['Covers 1 window ▾', true, true], ['Covers 2 windows ▾', true, true]]); await evalJs(`(app.wm.focusWindow(${JSON.stringify(w11[0])}), true)`); const front11 = await said11(w11, [['Covers 2 windows ▾', true, true], none11, ['Covers 1 window ▾', true, true]]); await evalJs(`(app.wm.focusWindow(${JSON.stringify(w11[2])}), true)`); const back11 = await said11(w11, [['Covers 1 window ▾', true, true], none11, ['Covers 2 windows ▾', true, true]]);
  check('windows that lie apart have no such word and no gap where it would stand; of two that overlap the upper one says that it covers one; the one that lies over both says two; and as another one comes to the front it is that one which says it', verdictOf(!!alone11 && !!two11 && !!three11 && !!front11 && !!back11), { alone11, two11, three11, front11, back11, now: await evalJs(BARS(w11)) });
  await shot('frame-bar-en.png'); if (SHOTS) { const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1000, height: 560, scale: 1 } }); fs.writeFileSync(path.join(SHOTS, 'frame-en.png'), Buffer.from(r.data, 'base64')); }
  const pressed11 = await realClick(`[id="${w11[2]}"] .win-overlap-btn, .window:last-child .win-overlap-btn`), list11 = pressed11 ? await until(`(() => { const p = document.querySelector('.overlap-switcher'); return p && [...p.querySelectorAll('.overlap-switcher-item')].map((x) => x.textContent).sort(); })()`, 3000) : null;
  check('pressed, it lists those windows by their names', gateOf(pressed11) && JSON.stringify(list11) === JSON.stringify(['One', 'Two']), { pressed11, list11, miss: realClick.lastMiss }); await evalJs(`(document.querySelectorAll('.overlap-switcher').forEach((p) => p.remove()), true)`);
  const LIT = `(() => ({ open: app.sidebar.isOpen, strip: document.getElementById('sidebar-rail').getBoundingClientRect().width > 20, lit: [...document.querySelectorAll('.rail-item.active')].map((b) => b.dataset.rail) }))()`, litAs = []; for (const open of [true, false, true]) { await evalJs(`(app.sidebar.toggle(${open}), true)`); await settle(); litAs.push(await evalJs(LIT)); }
  check('the strip of icons lights the one that stands open beside it; with the sidebar closed none is lit, and open again it is the same one', litAs.every((x) => x.strip) && litAs[0].lit.length === 1 && litAs[1].lit.length === 0 && !litAs[1].open && JSON.stringify(litAs[2]) === JSON.stringify(litAs[0]), litAs);
  // ── ⑫ that word and its neighbours, at four widths, in each language (主开发 r20029, r20031) ──
  // It yields first: its words stand where the whole name and the whole account stand beside them, else its sign alone, as wide as a button; a bar under 440 px, which is that of a window of 440, has neither (its menu does the same). No button and no account is pushed out by it, and a tab stands where it stands with nothing under the window
  const LONG12 = 'The harbour works and their second quarter, with the notes on every crane', WIDTHS12 = [900, 640, 500, 440], TABS12 = { one: 0, two: 1, six: 5, rows: 5 };
  const lay12 = (how) => evalJs(`(async () => { const W = app.wm; for (const id of [...W.windows.keys()]) W.closeWindow(id); app.settings.set('window.tabWrap', ${how === 'rows'}); const mk = (title, l, t, w, h) => { const x = W.createWindow({ title, type: 'machine-app', width: w, height: h }); x.element.style.left = l + 'px'; x.element.style.top = t + 'px'; return x; };
    mk('One', 40, 60, 200, 120); mk('Two', 80, 120, 200, 120); const x = window.__bar12 = mk(${JSON.stringify(LONG12)}, 30, 30, 900, 260); W.setAuthBadge(x.id, { source: 'pooled', name: '\u5168\u90e8', poolTarget: 'Northwind Harbour Max' });
    for (let i = 0; i < ${TABS12[how]}; i++) { const g = mk(['Tides', 'The list of the cranes', 'Night shift', 'What the pilots said', 'Ropes'][i], 30, 30, 300, 200); if (x._tabChain) W.addToTabChain(x._tabChain, g); else W.createTabChain(x, g); } if (x._tabChain) W.switchTab(x._tabChain, 0); W.focusWindow(x.id); return (x._tabChain || { tabs: [x.id] }).tabs; })()`);
  const at12 = (over, widths = WIDTHS12) => evalJs(`(async () => { const W = app.wm, out = [], x = window.__bar12, bar = x.titleBar, L = bar.getBoundingClientRect.bind(bar); x.element.style.left = '${over ? 30 : 500}px'; x.element.style.top = '${over ? 30 : 500}px';
    for (const w of ${JSON.stringify(widths)}) { x.element.style.width = w + 'px'; W._updateOverlapIndicators(); await new Promise((r) => setTimeout(r, 160)); const b = bar.querySelector('.win-overlap-btn'), r = b.getBoundingClientRect(), chip = bar.querySelector('.win-auth-badge'), t = x.titleSpan, tabs = [...bar.querySelectorAll('.tab-item')].map((e) => { const p = e.getBoundingClientRect(), hit = document.elementFromPoint(p.left + p.width / 2, p.top + p.height / 2), box = bar.querySelector('.tab-bar-tabs').getBoundingClientRect(), there = p.top >= box.top - 1 && p.bottom <= box.bottom + 1;   // (a row past the third is come to by scrolling)
        return { at: [p.left - L().left, p.top - L().top, p.width].map(Math.round), hit: !there || (!!hit && e.contains(hit)) }; });
      out.push({ w, narrow: bar.offsetWidth < 440, form: !r.width || getComputedStyle(b).visibility === 'hidden' ? 'none' : r.width > 26 ? 'words' : 'sign', px: Math.round(r.width), tip: b.title, cut: !tabs.length && t.scrollWidth > t.clientWidth + 1, chip: chip && chip.offsetWidth ? chip.dataset.mode : null, tabs: tabs.map((x) => x.at), rows: new Set(tabs.map((x) => x.at[1])).size, hit: tabs.every((x) => x.hit),
        buttons: [...bar.querySelectorAll('.win-minimize, .win-maximize, .win-close')].every((e) => { const p = e.getBoundingClientRect(); return Math.round(p.width) === 24 && p.right <= L().right + 0.5 && e.contains(document.elementFromPoint(p.left + 12, p.top + p.height / 2)); }) }); } return out; })()`);
  for (const [lang, D] of [['en', {}], ['zh', ZH], ['ja', JA]]) {
    console.log(`⑫ ${lang}: a title bar that says how many it covers, beside its name, its account and its tabs`); await openPage(lang, WIDE); const says12 = (D['Covers {n} windows ▾'] || 'Covers {n} windows ▾').replace('{n}', '2').replace(/\s*▾$/, ''), bad = [], seen12 = {};
    for (const how of Object.keys(TABS12)) {
      const ids = await lay12(how), over = await at12(true), free = await at12(false); seen12[how] = over.map((x) => [x.w, x.form, x.chip, x.rows]);
      over.forEach((x, i) => { const f = free[i], alone = how === 'one'; if (!(x.buttons && x.hit && x.tip.startsWith(says12) && x.chip && f.form === 'none' && x.narrow === (x.w === 440) && (x.narrow ? x.form === 'none' : x.form === 'words' ? alone && !x.cut && x.chip === 'full' : x.px === 24) && (alone ? x.chip !== 'icon' : x.chip === f.chip && JSON.stringify(x.tabs) === JSON.stringify(f.tabs)))) bad.push({ how, over: x, free: { chip: f.chip, tabs: f.tabs, form: f.form } }); });
      if (how === 'rows') { await at12(true, [640]); const last = ids.at(-1), hit = await realClick(`.tab-item[data-win-id="${last}"]`), on = hit && await until(`(() => { const c = window.__bar12._tabChain; return c.tabs[c.active] === ${JSON.stringify(last)}; })()`, 3000); if (!on) bad.push({ how, press: 'the last tab of the last row', hit, miss: realClick.lastMiss }); if (!(over.at(-1).rows > 1)) bad.push({ how, rows: over.at(-1).rows }); }
    }
    check(`${lang}: alone, as two tabs, as six, and as six in rows, at ${WIDTHS12.join(', ')}: the three buttons stand there, the account has words where the window is alone, and each tab stands where it does with nothing under it and takes a press, one in the last row too`, bad.length === 0, bad.length ? [bad.map((b) => `${b.how} ${b.over ? b.over.w : b.press || 'rows'}`), ...bad.slice(0, 2)] : seen12); await shot(`frame-rows-${lang}.png`);
    if (lang !== 'en') continue;
    await lay12('one'); const wide12 = await at12(true, [1200, 500]); check('where there is room for all the words stand, and in a small window the sign', wide12[0].form === 'words' && wide12[1].form === 'sign', wide12); await shot('frame-sign-en.png');
    await evalJs("(window.__bar12.element.dataset.bar12 = '1', true)"); const press12 = await realClick('[data-bar12] .win-overlap-btn'), list12 = press12 ? await until(`(() => { const p = document.querySelector('.overlap-switcher'); return p && [...p.querySelectorAll('.overlap-switcher-item')].map((x) => x.textContent).sort(); })()`, 3000) : null; check('a press on the sign lists the same windows', JSON.stringify(list12) === JSON.stringify(['One', 'Two']), { press12, list12, miss: realClick.lastMiss }); await evalJs(`(document.querySelectorAll('.overlap-switcher').forEach((p) => p.remove()), true)`);
    await evalJs(`(app.wm._fitCovers = (h) => h.titleBar.querySelector('.win-overlap-btn').classList.remove('is-mark'), true)`); const red12 = await at12(true, [640, 500]); await evalJs('(delete app.wm._fitCovers, true)'); const was12 = await at12(true, [640, 500]), less = (a, b) => ['icon', 'compact', 'full'].indexOf(a) < ['icon', 'compact', 'full'].indexOf(b); check('CONTROL (the words never yield): they stand there though the name is cut, or the account has fewer words than it would', red12.every((x) => x.form === 'words') && red12.some((x, i) => x.cut || less(x.chip, was12[i].chip)), [red12, was12].map((l) => l.map((x) => [x.w, x.form, x.chip, x.cut])));
  }
  await evalJs(`(async () => { for (const id of [...app.wm.windows.keys()]) app.wm.closeWindow(id); app.settings.set('window.tabWrap', false); return true; })()`);
  // ── ⑦ zh and ja ──
  for (const [lang, D] of [['zh', ZH], ['ja', JA]]) {
    console.log(`⑦ ${lang}: the wide bar`);
    await openPage(lang, WIDE);
    sc = await evalJs(SCENE(false));
    const f7 = await tilesOf();
    await shot(`after-wide-${lang}.png`);
    const g7 = f7.tiles.find((t) => t.group), words = String(D['{n} windows'] || '').replace('{n}', '2');
    check(`${lang}: every tile ONE width (${f7.tiles.map((t) => t.w).join(' / ')} px), the group's words «${g7 && g7.sub}»`, f7.tiles.length === 6 && spread(f7) <= 1 && !!g7 && words.length > 0 && g7.sub === words, f7);
    const l7 = await evalJs(LAST(sc.ids.long, LONG_LAST));
    check(`${lang}: the long path's last folder whole, the cut before it`, !!l7 && l7.inside === true && l7.headCut === true, l7);
  }
  if (SHOTS) check('the pictures are written (before and after, the same scenes; zh and ja after; the four viewports\' floor and chip-list pictures before and after)', verdictOf(['before-wide-en.png', 'before-narrow-en.png', 'after-wide-en.png', 'after-narrow-en.png', 'after-wide-zh.png', 'after-wide-ja.png', ...['before', 'after'].flatMap((ph) => VIEWS.flatMap(([w, h]) => [`${ph}-${w}x${h}-floor.png`, `${ph}-${w}x${h}-chip-list.png`]))].every((f) => fs.existsSync(path.join(SHOTS, f)))));
} catch (e) {
  check('the run did not throw', false, e && e.stack);
}
console.log(`\n${failed ? '✗' : '✓'} test-taskbar-tiles-chrome: ${passed} passed, ${failed} failed${SHOTS ? ` · shots: ${SHOTS}` : ''}`);
console.log(failed ? 'FAIL' : `ALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
