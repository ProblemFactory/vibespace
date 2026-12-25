#!/usr/bin/env node
// THE STRIP'S LADDER (lane mask-value-shape, the chat status strip step two — P4; the owner's arrangement of 2026-11-14, page
// /var/tmp/vibespace-lanes/chat-status-strip/page.md §4 and the artboard N.html; the laws of the build brief): the REAL
// src/lib/chat-status-bar.js bundled by esbuild into a static page with the REAL public/style.css + chat.css, in a real Chrome,
// at the chat window's own widths 280 / 320 / 360 / 420 / 500 / 720 / 960 / 1200 / 1440, in zh / ja / en, two faces (dark /
// light), two fixtures — FULL: every mark at once with the long real values (a locked model with a long name, its thinking
// level, the permission mode that asks nothing, a context at 99 %, waiting for you, a lost link, an armed auto-continue, three
// things on row 2: a browser and a channel with long titles, background work); BARE: nothing transient:
//   ① ONE row at 960 and above; the SAME two rows below it — every mark on the row the table gives it (src/lib/strip-table.js)
//   ② nothing cut: every mark inside the bar's box; nothing behind «⋯» (no ⋯ chip, nothing folded); a long title is cut INSIDE
//      its own chip (its words ellipsized, the chip inside the bar)
//   ③ the short forms at 360 and below (the doors' words hidden: «38%», «⟳ 1», «⚙ 设置»), the full ones above
//   ④ the height: one row ≤ 30 px, two rows ≤ 60 px
//   ⑤ the model door's words, where no effort is reported (the longest words it has): the effort gives way before the model's name, is cut at its end alone, and says so («…»), and stands on the name's line; at the
//      widths of a phone and a narrow window, and on a phone's own page. From 390 px on it has room for its first letter and the «…» at the least. PNGs of that page: $VS_UI_SHOTS_DIR (the kit's `--shots`) or the scratch dir, model-door-<lang>-390-<leg>.png
//   RED CONTROL: the base's ONE row put back (nowrap, every chip its full width) at 500 px ⇒ ① and ② go red; taken back, green.
// FONT LEGS (the cure of its first, hosted run — red at every width on the runner's DejaVu Sans, never run before): the whole
// ladder runs once per leg of scripts/scratch.mjs fontLegs() — `dejavu` (Chrome under a scratch fontconfig naming only the runner's
// font dirs) and `box` (this machine's own sans) — and prints the face Chrome DREW the bar in; the dejavu leg judges it is DejaVu
// Sans. The widths add 375 and 390 (phones), 768 (a tablet) and 1280 (a desk) — the owner's picture widths; the pictures carry the
// leg in their names.
// The faces: the laws are judged on the dark face; the light face is pictured (the geometry is the stylesheet's, not the colours).
// The widths are WINDOW widths (page §4): the bar judges them on its .window (_layout); this page has no window, so its host —
// the bar's own box — stands for the window, the same number in the page and the ladder.
// PNGs: STRIP_LADDER_PNG_DIR (default: the scratch dir) <lang>-<face>-<fixture>-<width>.png — the pictures for the owner.
// SKIPs with evidence without chrome. Scratch: the suite's own scratch root only. No server, no network, no sign-in.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePort, scratch, ONBOARDED_SOURCE, runFontLegs, runnerFontEnv, drawnFace, CHROME_QUIET } from './scratch.mjs';
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
import { checker } from './lib/check.mjs';   // THE ONE assertion helper (B-1747): the condition FIRST, a boolean; a swap throws
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-vault's slice (主开发 r11295): THE ONE SCRUB of this suite's browser starts
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-vault's slice (主开发 r11295): the starts' own temp folder
// B-1279, lane bl-vault's slice (主开发 r11295): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-strip-ladder-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const { ok, report, counts } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome on this machine'); process.exit(0); }
const fi = process.argv.indexOf('--font'), FONT = fi > 0 ? process.argv[fi + 1] : null;   // one font leg; none = every leg, each a child
if (!FONT) process.exit(runFontLegs(fileURLToPath(import.meta.url)));
const ROOT = scratch(`strip-ladder-${FONT}`); fs.mkdirSync(ROOT, { recursive: true });
const PNG_DIR = process.env.STRIP_LADDER_PNG_DIR || path.join(ROOT, 'png'); fs.mkdirSync(PNG_DIR, { recursive: true });
const { STRIP_ROWS, ONE_ROW_PX, SHORT_FORM_PX } = await import(path.join(REPO, 'src/lib/strip-table.js'));
const PLACE = Object.fromEntries(STRIP_ROWS.map((r) => [r.key, r.place]));
const WIDTHS = [280, 320, 360, 375, 390, 420, 500, 720, 768, 960, 1200, 1280, 1440];   // + 375 / 390 phones, 768 a tablet, 1280 a desk (the owner's picture widths)
const LANGS = ['zh', 'ja', 'en'];
const FACES = ['dark', 'light'];

// ── the page: the bar module, the real stylesheets, a fixture builder and the measure ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const entry = path.join(ROOT, 'entry.js');
fs.writeFileSync(entry, `import { ChatStatusBar } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-status-bar.js'))};
const PLACE = ${JSON.stringify(PLACE)};
window.mkStrip = (fixture, width) => {
  const host = document.getElementById('host'); host.innerHTML = ''; host.style.width = width + 'px';
  document.querySelectorAll('.chat-status-dropdown').forEach((d) => d.remove());
  const ws = { send() {}, onGlobal() {}, offGlobal() {}, on() {}, off() {} };
  const sb = new ChatStatusBar(ws, 'sid-ladder', { backend: 'claude', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {}, onDesignRequest: () => {}, onJumpToAsk: () => {} });
  host.appendChild(sb.element); sb.popupContainer = host;
  if (fixture === 'full') {
    const now = Date.now();
    sb.applyStatus({ model: 'claude-fable-5-1[1m]', modelLocked: true, lockedModel: 'fable[1m]', contextWindow: 1000000, lastUsage: { input_tokens: 980000, cache_read_input_tokens: 9000 }, total_cost_usd: 63854.44, permissionMode: 'bypassPermissions', effort: 'ultracode' });
    sb.setPendingAsks([{ kind: 'main', requestId: 'r-ladder', label: 'Approve the deploy' }]);
    sb.setTurnState('requires_action');
    sb.setRemoteState({ state: 'reconnecting', attempts: 2 });
    sb.setAutoResume({ enabled: true, armed: true, watch: false, resetsAt: now + 3600e3 });
    sb.setArtifacts({ ok: true, count: 56, codeCount: 0, rows: [] });
    sb.setOutbox({ total: 51, waiting: 2 });
    sb.setBrowserProfile({ key: 'k-ladder', fact: { input: 'agent' }, words: { show: true, line: 'Agent browser · the research profile with a long name', amber: false } });
    const row = { key: 'lark:c-ladder', title: '产品发布协调群（周报 / 版本节奏 / 值班表）', convId: 'c-ladder', account: 'Lark', icon: 'chat', op: 'read', at: now };
    sb.setChannelTouches({ rows: [row], latest: row });
    sb.setTasks({ t1: { status: 'running', description: '盯着构建，失败的集成测试重跑直到全部通过' } });
  } else if (fixture === 'unsaid') {
    sb.applyStatus({ model: 'claude-opus-4-6', permissionMode: 'default' });
  } else {
    sb.applyStatus({ model: 'claude-fable-5-1', contextWindow: 200000, lastUsage: { input_tokens: 76000 }, permissionMode: 'default', effort: 'high' });
  }
  sb.render();
  window.sb = sb; return true;
};
/** the model door: is its name whole, and where do the effort's words begin and end? room: what is left for them; least: what their first letter and a «…» take */
window.doorWords = () => {
  const of = (sel) => { const e = window.sb.element.querySelector('.chat-status-model ' + sel), b = e.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e); const w = r.getBoundingClientRect(), s = getComputedStyle(e);
    const first = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode(), pen = document.createElement('canvas').getContext('2d'); pen.font = s.font; pen.letterSpacing = s.letterSpacing; const least = pen.measureText(first.data.slice(0, 1) + '…').width; return { room: Math.round((e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)) * 10) / 10, least: Math.round(least * 10) / 10, says: e.textContent, box: Math.round(b.width * 10) / 10, h: Math.round(b.height), mid: Math.round((w.top + w.height / 2) * 10) / 10, before: Math.round((b.left - w.left) * 10) / 10, cut: e.scrollWidth > e.clientWidth, dots: s.textOverflow === 'ellipsis' && s.display === 'block' }; };
  return { name: of('.chat-status-model-label'), effort: of('.chat-status-effort') };
};
window.measure = () => {
  const bar = window.sb.element, br = bar.getBoundingClientRect();
  const kids = [...bar.children].filter((c) => !c.classList.contains('chat-status-rowbreak') && !c.classList.contains('chat-status-classline') && c.getBoundingClientRect().width > 0);
  const mid = (c) => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; };
  const rowsAt = []; for (const m of kids.map(mid).sort((a, b) => a - b)) if (!rowsAt.length || m - rowsAt[rowsAt.length - 1] > 6) rowsAt.push(m);
  const rowOf = (c) => { const m = mid(c); let k = 0; rowsAt.forEach((x, i) => { if (Math.abs(x - m) < Math.abs(rowsAt[k] - m)) k = i; }); return k; };
  const marks = kids.map((c) => ({ key: c.getAttribute('data-chip'), row: rowOf(c), r: c.getBoundingClientRect() }));
  const wrongRow = rowsAt.length > 1 ? marks.filter((m) => (m.row === 0) !== (PLACE[m.key] === 'row1')).map((m) => m.key + '@' + (m.row + 1)) : [];
  const cut = marks.filter((m) => m.r.left < br.left - 0.5 || m.r.right > br.right + 0.5 || m.r.bottom > br.bottom + 0.5 || m.r.top < br.top - 0.5).map((m) => m.key);
  const unknown = marks.filter((m) => !PLACE[m.key]).map((m) => m.key);
  const words = [...bar.querySelectorAll('.chat-status-door-word')].filter((e) => getComputedStyle(e).display !== 'none').length;
  const titles = [...bar.querySelectorAll('.chat-status-browser-text, .chat-status-channels-text, .chat-status-door-title')].map((e) => ({ cls: e.className, cutInside: e.scrollWidth > e.clientWidth + 1, ellipsis: getComputedStyle(e).textOverflow }));
  return { w: Math.round(br.width), h: Math.round(br.height), rows: rowsAt.length, row1: marks.filter((m) => m.row === 0).map((m) => m.key).join(' '), row2: marks.filter((m) => m.row === 1).map((m) => m.key).join(' '),
    wrongRow, cut, unknown, more: !!bar.querySelector('.chat-status-more'), folded: bar.querySelectorAll('.chat-status-folded').length,
    short: bar.classList.contains('chat-status-short'), oneRowClass: bar.classList.contains('chat-status-one-row'), words, titles, marks: marks.length };
};`);
await esbuild.build({ entryPoints: [entry], bundle: true, outfile: path.join(ROOT, 'bundle.js'), format: 'iife', platform: 'browser', target: 'es2020', loader: { '.css': 'css' }, logLevel: 'silent' });
fs.writeFileSync(path.join(ROOT, 's0.css'), fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8'));
fs.writeFileSync(path.join(ROOT, 's1.css'), fs.readFileSync(path.join(REPO, 'public/chat.css'), 'utf8'));
fs.writeFileSync(path.join(ROOT, 'index.html'), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try { const q = new URLSearchParams(location.search); localStorage.setItem('vibespace.lang', q.get('lang') || 'en'); document.documentElement.dataset.theme = q.get('face') || 'dark'; } catch {}</script>
<link rel="stylesheet" href="s0.css"><link rel="stylesheet" href="s1.css">
</head><body style="margin:0;padding:12px;background:var(--bg-app, #111)"><div class="chat-view" style="display:block;position:relative;height:auto"><div id="host" style="position:relative"></div></div><script src="bundle.js"></script></body></html>`);
const pageUrl = (lang, face) => 'file://' + path.join(ROOT, 'index.html') + `?lang=${lang}&face=${face}`;

// ── Chrome: its own scratch profile, no keyring, no bus, no display ──
const CDP = await freePort();
const chrome = spawn(CHROME, ['--headless=new', ...CHROME_QUIET, `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--allow-file-access-from-files',
  '--password-store=basic', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: { ...driverEnv({ ...process.env, ...(FONT === 'dejavu' ? runnerFontEnv(path.join(ROOT, 'fonts')) : {}) }, { runnerNames: false, tmp: SCRUB_TMP }), HOME: ROOT, XDG_RUNTIME_DIR: ROOT, DISPLAY: '', DBUS_SESSION_BUS_ADDRESS: '' } });
const chromeHeld = holdGroup(chrome);
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) ok(false, `END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, r); return r; };
const done = async () => {
  endHeld(chromeHeld, 'the browser');
  if (chrome.exitCode === null && chrome.signalCode === null) await new Promise((r) => { chrome.once('exit', r); setTimeout(r, 5000); });
  for (let i = 0; i < 200; i++) { try { process.kill(-chrome.pid, 0); } catch { break; } await sleep(25); }
};
let target = null; for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { console.log('SKIP: chrome exposed no CDP page target'); await done(); process.exit(counts.fail ? 1 : 0); }
const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
let seq = 0; const pend = new Map(); const pageErrors = [];
cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || '?'); });
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
const ev = async (js) => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
await send('Runtime.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: every chrome suite pre-sets vs-onboarded (this page is not the app, but the rule is a census)
await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 400, deviceScaleFactor: 1, mobile: false });
const open = async (lang, face) => {
  await send('Page.navigate', { url: pageUrl(lang, face) });
  for (let i = 0; i < 80; i++) { if (await ev('typeof window.mkStrip === "function" && document.readyState === "complete"')) return true; await sleep(100); }
  return false;
};
const at = async (fixture, width) => { await ev(`window.mkStrip(${JSON.stringify(fixture)}, ${width})`); await sleep(120); await ev('window.sb.render(), true'); await sleep(60); return ev('window.measure()'); };
const shot = async (name, dir = PNG_DIR) => {
  const r = await ev(`(() => { const b = document.getElementById('host').getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`);
  const s = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, r.x - 6), y: Math.max(0, r.y - 6), width: r.w + 12, height: r.h + 12, scale: 1 } });
  if (s.result && s.result.data) fs.writeFileSync(path.join(dir, name), Buffer.from(s.result.data, 'base64'));
};
/** ⑤ over one measure of the model door */
const roomy = (d) => !(d.width < 390) && d.effort.least > 0 && d.effort.room >= d.effort.least, doorOk = (d) => !!d && (d.width < 390 || roomy(d)) && d.effort.before <= 0.5 && (!d.effort.cut || d.effort.dots) && (!d.name.cut || d.effort.box < 1) && d.effort.h >= 24 && Math.abs(d.effort.mid - d.name.mid) <= 1.5;
const DOOR_WIDTHS = [320, 360, 375, 390, 420, 500], phone = (on) => send('Emulation.setDeviceMetricsOverride', on ? { width: 414, height: 400, deviceScaleFactor: 2, mobile: true } : { width: 1500, height: 400, deviceScaleFactor: 1, mobile: false });
/** every width at the desk, and 390 on a phone's own page */
const doorsAt = async () => { const seen = []; for (const width of DOOR_WIDTHS) { await at('unsaid', width); seen.push({ width, ...await ev('window.doorWords()') }); } await phone(true); await at('unsaid', 390); seen.push({ width: 'phone', ...await ev('window.doorWords()') }); return seen; };
/** the four laws over one measure; `want` = 1 or 2 rows */
const lawsOf = (m, width) => {
  const want = width >= ONE_ROW_PX ? 1 : 2;
  const rowsOk = m.rows === want && m.wrongRow.length === 0;
  const whole = m.cut.length === 0 && !m.more && m.folded === 0 && m.unknown.length === 0 && m.titles.every((t) => !t.cutInside || t.ellipsis === 'ellipsis');
  const forms = width <= SHORT_FORM_PX ? m.short && m.words === 0 : !m.short;
  const height = want === 1 ? m.h <= 30 : m.h <= 60;
  return { rowsOk, whole, forms, height, all: rowsOk && whole && forms && height };
};

try {
  for (const lang of LANGS) {
    for (const face of FACES) {
      if (!ok(await open(lang, face), `${lang}/${face}: the static page booted (the real bar + the real stylesheets)`)) continue;
      if (face === 'dark') {   // the face Chrome DREW the bar in (CSS.getPlatformFontsForNode), printed; the dejavu leg judges it
        await at('full', 500);
        const drawn = await drawnFace(async (method, params) => (await send(method, params)).result || {}, '.chat-status-bar .chat-status-model-label');
        console.log(`  ${FONT} leg, ${lang}: the bar is drawn in «${drawn}»`);
        if (FONT === 'dejavu') ok(drawn === 'DejaVu Sans', `${lang}: the dejavu leg draws the bar in the hosted runner's DejaVu Sans («${drawn}»)`);
      }
      for (const fixture of ['full', 'bare']) {
        for (const width of WIDTHS) {
          const m = await at(fixture, width);
          await shot(`${FONT}-${lang}-${face}-${fixture}-${width}.png`);
          if (face !== 'dark') continue; // the laws on one face; the other is pictured
          const L = lawsOf(m, width);
          ok(L.all, `${FONT} ${lang} ${fixture} ${width} px: ${m.rows} row(s) (want ${width >= ONE_ROW_PX ? 1 : 2}) — row 1 «${m.row1}»${m.rows > 1 ? `, row 2 «${m.row2}»` : ''}; nothing cut, nothing behind ⋯; ${width <= SHORT_FORM_PX ? 'the short forms' : 'the full forms'}; ${m.h} px`,
            { L, m });
        }
      }
    }
  }
  const SHOTS = process.env.VS_UI_SHOTS_DIR || PNG_DIR; fs.mkdirSync(SHOTS, { recursive: true });
  for (const lang of LANGS) {
    await open(lang, 'dark');
    const seen = await doorsAt(); await shot(`model-door-${lang}-390-${FONT}.png`, SHOTS); await phone(false);
    ok(seen.every(doorOk), `${FONT} ${lang}: «${seen[0].name.says} · ${seen[0].effort.says}» at ${DOOR_WIDTHS.join(' / ')} px and on a phone: the name is whole, the effort begins with its first letter and ends with … where it is cut, on the name's line (${seen.filter((d) => d.effort.cut).map((d) => d.width).join(', ') || 'nowhere'}); from 390 px on there is room for a letter of it and the … (${seen.filter(roomy).map((d) => `${d.width}: ${d.effort.room} of ${d.effort.least}`).join(', ')})`, seen.filter((d) => !doorOk(d)));
    if (lang !== 'en') continue;
    await ev(`(() => { const st = document.createElement('style'); st.id = 'door-red'; st.textContent = '.chat-status-bar > .chat-status-model[data-chip] > span.chat-status-effort { display: inline-flex !important; flex-shrink: 8 !important; padding-block: 0 !important; }'; document.head.appendChild(st); return true; })()`);
    const was = await doorsAt(); await phone(false); await ev(`(() => { document.getElementById('door-red').remove(); return true; })()`);
    ok(seen.some((d) => d.effort.cut) && was.some((d) => d.effort.before > 0.5 && !d.effort.dots) && was.some((d) => d.name.cut && d.effort.box > 1), `RED CONTROL: as a centred row that gives way 8 : 1 it loses its first letters (${was.filter((d) => d.effort.before > 0.5).map((d) => d.width).join(', ')}), and the name is cut beside it (${was.filter((d) => d.name.cut).map((d) => d.width).join(', ')})`, was);
    await ev(`(() => { const st = document.createElement('style'); st.id = 'door-red'; st.textContent = '.chat-status-bar > .chat-status-model[data-chip] > span.chat-status-effort { align-content: normal !important; }'; document.head.appendChild(st); return true; })()`);
    const high = (await doorsAt()).filter((d) => !doorOk(d)); await phone(false); await ev(`(() => { document.getElementById('door-red').remove(); return true; })()`);
    ok(high.length === 1 && high[0].width === 'phone' && high[0].name.mid - high[0].effort.mid > 3, 'RED CONTROL: with its line at the top of a phone\'s taller button it stands above the name', high);
    await ev(`(() => { const st = document.createElement('style'); st.id = 'door-red'; st.textContent = '.chat-status-bar > .chat-status-model[data-chip] > span.chat-status-effort { max-width: 0 !important; padding-inline: 0 !important; }'; document.head.appendChild(st); return true; })()`);
    const none = await doorsAt(); await phone(false); await ev(`(() => { document.getElementById('door-red').remove(); return true; })()`);
    ok(none.every((d) => d.effort.room === 0 && doorOk({ ...d, width: 0 }) && doorOk(d) === (d.width < 390)), 'RED CONTROL: with no room at all for the effort every other law still holds, and this one says no at each width from 390 on', none);
  }
  // RED CONTROL — the base's ONE row put back (nowrap, overflow hidden) at 500 px: the arrangement's laws go red; taken back, green
  await open('zh', 'dark');
  await ev(`(() => { const st = document.createElement('style'); st.id = 'ladder-red'; st.textContent = '.chat-status-bar { flex-wrap: nowrap !important; overflow: hidden !important; } .chat-status-bar > * { flex: none !important; max-width: none !important; }'; document.head.appendChild(st); return true; })()`);
  const red = lawsOf(await at('full', 500), 500);
  await ev(`(() => { document.getElementById('ladder-red').remove(); return true; })()`);
  const back = lawsOf(await at('full', 500), 500);
  ok(!red.rowsOk && !red.whole && back.all, `RED CONTROL: the base's ONE row put back at 500 px breaks ① (rows ${red.rowsOk}) and ② (whole ${red.whole}); taken back, the same case holds (${back.all})`, { red, back });
  ok(pageErrors.length === 0, `no page error on the way (${pageErrors.length})`, pageErrors.slice(0, 3));
  console.log(`  pictures: ${PNG_DIR} (${fs.readdirSync(PNG_DIR).filter((f) => f.endsWith('.png')).length} PNGs)`);
} finally { try { cdp.close(); } catch { } await done(); }
report();
