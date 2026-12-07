#!/usr/bin/env node
// test-channel-api-files-ui — row B-3774 (b), lane lg-providers (主开发 r8092, road (A)): WHAT A PERSON SEES of the files agents fetched
// through an account's api door, in a REAL page on a REAL hub (HEAVY: two hub boots, a bundle, headless Chrome; ZERO vendor calls).
//   ① boot one: a Slack account through the product's own paste-back — the hub runs with scripts/fixtures/channels-vendor-stub.cjs
//      preloaded (slack.com answered by the recorded fake), as test-channel-api-chrome does; then the hub ends (SIGTERM: its stores flush)
//   ② THE PLANT, BEFORE boot two — the product's own doors in this process (scripts/lib/api-files-plant.mjs, said as a plant: no call
//      leaves the box): two attachments through the files door, three files AGENTS fetched through the REAL raw-API door's streamed read
//      (a stand-in vendor body) in two conversations that never existed on this hub — so all three are listed with the orphans
//   ③ boot two on that data: the digest holds BOTH figures apart, the owner's orphans door lists the three
//   ④ in en and zh, at 1280 px and 390 px (a phone): the account card — «Attachments kept» and «Fetched by agents», two lines on ONE card,
//      each whole on the screen; its Remove… — the confirm COUNTS the agents' files BEFORE the press (Cancel: nothing went); Settings —
//      «Files agents fetched for conversations that no longer exist» with its Remove… and its confirm (Cancel: nothing went)
//      — Settings and its confirm judged ON TOP too (the element at their middle is theirs), opened after the boot's restore; on the
//      phone its RED CONTROL: the Channels sheet opened over Settings is «covered» (cure 2's look: the sheet stood over Settings)
//   ⑤ CONTROL: the bundle rebuilt without the card's agents line — the card shows one figure while the hub holds two (④'s card leg red)
//   ⑥ the person's press: Settings' Remove… → Delete removes exactly the three (the files gone, the line empty, the card's line gone,
//      the attachments kept)
//   ⑦ the full round's fold (c) (主开发 r9037): the hub's two orphans answers stood in at the page — a list that could not be made, and
//      entries that could not be judged, SAY «could not check»; a sweep that leaves files says how many and draws its line again
// VS_UI_SHOTS_DIR=<dir> (the kit's --shots, 主开发 r7094) writes, in its test-channel-api-files-ui folder, <scene>-<lang>-<width>.png for
// the scenes card, remove, settings and settings-remove (the pictures of the line, 主开发 r7403 (1)). Its FAST TWIN: test-channel-api-stream ⑤.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, landingWriter, ownerPageHeaders } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { startChrome } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h): the launch and its wait
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9516): the suite's browser starts through THE ONE SCRUB of the environment
import { buildClientBundle } from './client-bundle.mjs';   // THE ONE suite-built client bundle (test-ci-gate's census): the product's own esbuild arguments
import { checker } from './lib/check.mjs';
import { EXPECT, plantAgentsFiles } from './lib/api-files-plant.mjs';

const VNC_ENV = await vncEnv();   // per-run singleton-Desktop names (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channel-api-files-ui') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const CAPS = require(path.join(repo, 'src/channel-caps.js'));
// the zh words the page draws, from its own dictionary (a value's \' read as ' first — the i18n reader's trap)
const ZH_SRC = fs.readFileSync(path.join(repo, 'src/lib/i18n-zh.js'), 'utf8');
const zhOf = (k) => { const head = `\n  ${JSON.stringify(k)}: `; const at = ZH_SRC.indexOf(head); if (at < 0) throw new Error(`no zh entry for «${k}»`); const rest = ZH_SRC.slice(at + head.length); const lit = /^"(?:[^"\\]|\\.)*"/.exec(rest); if (!lit) throw new Error(`the zh entry for «${k}» is no string literal`); return JSON.parse(lit[0].replace(/\\'/g, "'")); };   // its leading literal only: a line may carry a trailing comment
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? String(v[k]) : m));
const T = (lang) => (k, v) => fill(lang === 'zh' ? zhOf(k) : k, v);
const mb1 = (b) => `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1)} MB`;   // Settings' own size words (settings-ui _renderKeptFiles)
const WORDS = (lang) => ({
  agents: CAPS.agentsKeptText({ agents: EXPECT.agents }, { t: T(lang) }),
  go: CAPS.agentsGoText({ agents: EXPECT.agents }, { t: T(lang) }),
  orphans: T(lang)('Files agents fetched for conversations that no longer exist: {n} files, {size}', { n: EXPECT.orphans.files, size: mb1(EXPECT.orphans.bytes) }),
  sweep: T(lang)('Remove {n} files ({size}) that agents fetched for conversations that no longer exist? This cannot be undone.', { n: EXPECT.orphans.files, size: mb1(EXPECT.orphans.bytes) }),
  remove: T(lang)('Remove…'),
});

// ── the scratch hub's tree: a worktree of HEAD with the working tree over it, its own data/ and HOME (never production) ──
const root = mintRoot('chan-api-files-ui'), wt = path.join(root, 't');
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // the suite's browser carries a HOME in the root
const chromeTmp = path.join(root, 'chrome-tmp'); fs.mkdirSync(chromeTmp, { recursive: true, mode: 0o700 });   // B-1279's temp folders (主开发 r9695, lane bl-ci's census): the browser's OWN temp folder, in the run's root — private, removed with it
const chromeDir = path.join(root, 'chrome');
const STUB = path.join(root, 'stub'); fs.mkdirSync(STUB, { recursive: true });
const hubTmp = path.join(root, 'tmp'); fs.mkdirSync(hubTmp, { recursive: true, mode: 0o700 });   // B-1279's temp folders (主开发 r9625 / r9628, lane bl-ci's census): the hub's OWN temp folder, in the run's root — private, removed with it
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin', 'scripts/fixtures']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
const build = () => buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });   // the tree's src (or the control's patched copy of it)
build();
const PORT = await freePort(), CDP_PORT = await freePort(), BASE = `http://127.0.0.1:${PORT}`;
const ENV = { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, TMPDIR: hubTmp, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NODE_OPTIONS: `--require ${path.join(wt, 'scripts/fixtures/channels-vendor-stub.cjs')}`, VS_VENDOR_STUB_DIR: STUB };
const post = async (p, b) => { const r = await fetch(BASE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...ownerPageHeaders(BASE) }, body: JSON.stringify(b) }); let json = null; try { json = await r.json(); } catch { /* no body */ } return { status: r.status, json }; };
const getJson = async (p) => { try { const r = await fetch(BASE + p); return r.ok ? await r.json() : null; } catch { return null; } };
const until = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch { /* not yet */ } await sleep(200); } return false; };
const ended = async (h) => { h.stop({ signal: 'SIGTERM' }); return until(async () => !fs.existsSync(`/proc/${h.pid}`), 30000); };   // SIGTERM: the stores flush; this suite's own child
// a kept file's own name only (its f-….record.json beside it is no file)
const filesIn = (dir, pre) => { const out = []; const walk = (x) => { let ns = []; try { ns = fs.readdirSync(x, { withFileTypes: true }); } catch { return; } for (const n of ns) { const q = path.join(x, n.name); if (n.isDirectory()) walk(q); else if (/^f-[0-9a-f]{16}(\.[a-z0-9]{1,8})?$/.test(n.name)) out.push(q); } }; let tops = []; try { tops = fs.readdirSync(dir); } catch { /* none yet */ } for (const t of tops) if (t.startsWith(pre)) walk(path.join(dir, t)); return out; };

console.log('① boot one: a Slack account through the product\'s own paste-back (the vendor stub answers; no call leaves the box)');
let hub = startHub({ root, tree: wt, port: PORT, env: ENV, log: 'hub-one' });
ok(await hub.ready({ ms: 60000 }), 'boot one: the scratch hub answered (the vendor stub preloaded)');
const SV = require(path.join(wt, 'scripts/fixtures/slack-vendor.cjs'));
const con = await post('/api/channels/adapters/slack/connect', {});
const cred = (con.json && con.json.adapter && con.json.adapter.id) || null;
const fin = cred ? await post(`/api/channels/adapters/${encodeURIComponent(cred)}/auth/finish`, { url: SV.TOKEN }) : null;
ok(!!cred && !!fin && fin.status === 200, `a Slack account is connected through the paste-back — ${cred}`, { con: con.status, fin: fin && fin.status, said: fin && fin.json });
ok(await ended(hub), 'boot one ended (SIGTERM: its stores flushed) before the plant');

console.log('② the plant, BEFORE boot two — the product\'s own doors in this process (a plant, said as one: nothing is sent anywhere)');
const DATA = path.join(wt, 'data');
let planted;
try { planted = await plantAgentsFiles({ tree: wt, dataDir: DATA, cred, kind: 'slack', writer: landingWriter() }); } catch (e) { planted = { error: String((e && e.message) || e) }; }
const FROOT = planted && planted.root;
const apiFiles = () => filesIn(FROOT, 'api-'), keptFiles = () => filesIn(FROOT, 'slack-');
ok(!planted.error && planted.kept.length === 3 && planted.attachments === 2 && apiFiles().length === 3 && keptFiles().length === 2,
  `planted: ${planted.attachments} attachments kept and ${planted.kept && planted.kept.length} files fetched by agents (${apiFiles().length} in the account's agents' folder)`, planted);

console.log('③ boot two on the planted data: both figures apart in the digest; the owner\'s orphans door lists the three');
hub = startHub({ root, tree: wt, port: PORT, env: ENV, log: 'hub-two' });
ok(await hub.ready({ ms: 60000 }), 'boot two: the hub answered on the planted data');
const acctOf = async () => { const d = await getJson('/api/channels'); return (d && (d.adapters || []).find((a) => a.id === cred)) || null; };
ok(await until(async () => { const a = await acctOf(); return !!(a && a.auto && a.auto.agents && a.auto.agents.files === EXPECT.agents.files && a.auto.kept && a.auto.kept.files >= EXPECT.kept.files); }, 90000),
  'the digest holds both figures on the account (its first pass asked the tally)', await acctOf().then((a) => a && a.auto));
// the attachments' figure in the card's own template, ANY count (the stub's own messages may bring files fetched by themselves meanwhile)
const reEsc = (x) => x.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
const keptRe = (lang) => new RegExp('^(?:' + ['Attachments kept: 1 file · {size}', 'Attachments kept: {n} files · {size}'].map((k) => reEsc(lang === 'zh' ? zhOf(k) : k).replace('{n}', '[\\d,]+').replace('{size}', '[\\d.]+\\u00a0(?:KB|MB|GB)')).join('|') + ')$');
const orph = await getJson('/api/channels/api/files/orphans');
ok(!!orph && orph.files === EXPECT.orphans.files && orph.bytes === EXPECT.orphans.bytes && orph.conversations === EXPECT.orphans.conversations, `the owner's door lists the agents' files of conversations that no longer exist: ${orph && orph.files} files, ${orph && orph.bytes} bytes`, orph);

// ── the browser ──
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,900', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { env: driverEnv(process.env, { roots: [root], home: chromeHome, tmp: chromeTmp, runnerNames: false }) });   // B-1279 (r9516): the one scrub — the session's names never, its HOME in the root
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { /* gone */ } });
const WebSocket = require('ws');
ok(!!(target && target.webSocketDebuggerUrl), 'chrome exposed a page target (the browser door)');
if (!target || !target.webSocketDebuggerUrl) report();
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map();
// ⑦ (the full round's fold (c)): a page event's own handler (Fetch.requestPaused), beside each call's answer
const on = new Map();
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method && on.has(m.method)) on.get(m.method)(m.params); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const waitFor = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { /* not yet */ } await sleep(150); } return false; };
const shot = async (name) => { if (!SHOTS) return; try { const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); } catch { /* a picture is never the verdict */ } };
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: a returning person — no first-run wizard
const metrics = async (w) => {
  if (w === 'phone') { await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); }
  else { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); }
};
const open = async (lang) => {   // the language is read at boot: set it, then the second load is in it
  await loadPage(cdp, BASE + '/', { bootMs: 60000 });
  await evalJs(`(() => { try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {} return true; })()`);
  await loadPage(cdp, BASE + '/', { bootMs: 60000 });
  return waitFor(`!!(window.app && window.app.sidebar && window.app._settingsUI && !document.getElementById('loading-screen'))`, 40000);
};
// a line is WHOLE when it stands inside the screen and nothing of its words is cut (no overflow, no box wider than the screen)
const WHOLE = `const whole = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.left >= -0.5 && r.right <= innerWidth + 0.5 && r.top >= -0.5 && r.bottom <= innerHeight + 0.5 && e.scrollWidth <= e.clientWidth + 1; };`;
// cure 2's phone picture: a line is ON TOP when the element at its middle is the line itself (or inside it) — whole on the screen is not
// seen when something covers it (the Channels sheet over Settings on a phone)
const ON_TOP = `const onTop = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === e || e.contains(h)); };`;
const CRED = JSON.stringify(cred);
/** the account card, opened, its two lines read */
const CARD = `(async () => { ${WHOLE}
  const sb = window.app.sidebar; if (sb && sb._railGo) sb._railGo('channels');
  const sel = (k) => '[' + k + '="' + CSS.escape(${CRED}) + '"]';
  let kept = null;
  for (let i = 0; i < 160 && !(kept = document.querySelector(sel('data-chan-kept'))); i++) await new Promise((r) => setTimeout(r, 250));
  if (!kept) return { fail: 'the card drew no kept line' };
  const part = kept.closest('.chan-part');   // the Accounts group the card sits in: folded by default — opened first, as a person does
  if (part && part.classList.contains('chan-part-collapsed')) part.querySelector('.chan-part-head').click();
  for (let i = 0; i < 40 && part && part.classList.contains('chan-part-collapsed'); i++) await new Promise((r) => setTimeout(r, 100));
  const sec = kept.closest('.chan-sec');
  if (sec.classList.contains('chan-collapsed')) sec.querySelector('.chan-sec-head').click();
  for (let i = 0; i < 40 && sec.classList.contains('chan-collapsed'); i++) await new Promise((r) => setTimeout(r, 100));   // the card OPEN (a fact), never a fixed wait
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const agents = sec.querySelector(sel('data-chan-agents-kept'));
  (agents || kept).scrollIntoView({ block: 'center' });
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return { kept: kept.textContent, agents: agents ? agents.textContent : null, oneCard: !!agents && agents.closest('.chan-sec') === sec, whole: [whole(kept), whole(agents)] };
})()`;
/** the card's Remove… from its own menu (right-click on its head): the confirm, read and left open */
const REMOVE = (label) => `(async () => { ${WHOLE}
  const sec = document.querySelector('[data-chan-kept="' + CSS.escape(${CRED}) + '"]').closest('.chan-sec');
  const leaves = () => [...document.querySelectorAll('body *')].filter((e) => !e.children.length && e.textContent.trim() === ${JSON.stringify(label)});
  const before = new Set(leaves());
  const head = sec.querySelector('.chan-sec-head'), r = head.getBoundingClientRect();
  head.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 24, clientY: r.top + 8 }));
  let item = null;
  for (let i = 0; i < 40 && !item; i++) { item = leaves().find((e) => !before.has(e)); if (!item) await new Promise((z) => setTimeout(z, 100)); }
  if (!item) return { fail: 'the card menu drew no ' + ${JSON.stringify(label)} };
  item.click();
  let dlg = null;
  for (let i = 0; i < 60 && !dlg; i++) { dlg = [...document.querySelectorAll('.dialog')].find((d) => d.getClientRects().length && d.querySelector('.dialog-footer .btn-cancel')); if (!dlg) await new Promise((z) => setTimeout(z, 100)); }
  if (!dlg) return { fail: 'no confirm opened' };
  await new Promise((z) => requestAnimationFrame(() => requestAnimationFrame(z)));
  return { text: dlg.textContent, whole: whole(dlg) };
})()`;
const CANCEL = `(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.getClientRects().length && x.querySelector('.dialog-footer .btn-cancel')); if (!d) return false; d.querySelector('.dialog-footer .btn-cancel').click(); return true; })()`;
/** Settings at the upload folder's row: the agents' orphans line with its Remove… */
const SETTINGS = `(async () => { ${WHOLE} ${ON_TOP}
  for (let i = 0; i < 80 && window.app.layoutManager && window.app.layoutManager._restoring; i++) await new Promise((z) => setTimeout(z, 250));
  const restoring = !!(window.app.layoutManager && window.app.layoutManager._restoring);
  window.app._settingsUI.open({ focusKey: 'chat.uploadDir' });
  let line = null;
  for (let i = 0; i < 160; i++) { line = document.querySelector('[data-kept-api-orphans]'); if (line && line.textContent.trim()) break; await new Promise((z) => setTimeout(z, 250)); }
  if (!line || !line.textContent.trim()) return { fail: 'Settings drew no agents\\' orphans line' };
  line.scrollIntoView({ block: 'center' });
  await new Promise((z) => requestAnimationFrame(() => requestAnimationFrame(z)));
  const b = line.querySelector('button');
  return { text: line.textContent, button: b ? b.textContent : null, whole: whole(line), buttonWhole: whole(b), top: onTop(line), buttonTop: onTop(b), sheetOpen: !!(window.app.sidebar && window.app.sidebar.isOpen), restoring };
})()`;
const SWEEP_OPEN = `(async () => { ${WHOLE} ${ON_TOP}
  const b = document.querySelector('[data-kept-api-orphans] button'); if (!b) return { fail: 'no Remove… on the line' };
  b.click();
  let dlg = null;
  for (let i = 0; i < 60 && !dlg; i++) { dlg = [...document.querySelectorAll('.dialog')].find((d) => d.getClientRects().length && d.querySelector('.dialog-footer .btn-create')); if (!dlg) await new Promise((z) => setTimeout(z, 100)); }
  if (!dlg) return { fail: 'no confirm opened' };
  await new Promise((z) => requestAnimationFrame(() => requestAnimationFrame(z)));
  return { text: dlg.textContent, whole: whole(dlg), top: onTop(dlg) };
})()`;
// THE RED CONTROL of the judge (the phone): the Channels sheet opened over Settings — the same line is «covered», and on top again once
// the sheet yields (each a fact, bounded; never a fixed wait)
const COVERED = `(async () => { ${ON_TOP}
  const sb = window.app.sidebar, line = document.querySelector('[data-kept-api-orphans]');
  if (!sb || !line) return { fail: 'no sidebar or no line' };
  sb.toggle(true);
  for (let i = 0; i < 30 && onTop(line); i++) await new Promise((z) => setTimeout(z, 100));
  const r = { open: !!sb.isOpen, top: onTop(line) };
  sb.toggle(false);
  for (let i = 0; i < 30 && !onTop(line); i++) await new Promise((z) => setTimeout(z, 100));
  r.back = onTop(line);
  return r;
})()`;
const CLOSE_SETTINGS = `(() => { for (const [id, w] of window.app.wm.windows || []) if (w && w.type === 'settings') window.app.wm.closeWindow(id); return true; })()`;

console.log('④ the three surfaces, en and zh, 1280 px and 390 px — each sentence whole; every Cancel leaves everything');
for (const lang of ['en', 'zh']) {
  const W = WORDS(lang);
  for (const w of ['desk', 'phone']) {
    const tag = `${lang}-${w}`;
    await metrics(w);
    ok(await open(lang), `${tag}: the page booted in ${lang}`);
    const c = await evalJs(CARD);
    ok(!c.fail && keptRe(lang).test(c.kept) && c.agents === W.agents && c.oneCard === true && c.whole[0] === true && c.whole[1] === true,
      `${tag}: the account card — «${c.kept}» and «${c.agents}», two figures on ONE card, each whole on the screen`, c);
    await shot(`card-${tag}`);
    const rm = await evalJs(REMOVE(W.remove));
    ok(!rm.fail && rm.text.includes(W.go) && rm.whole === true && apiFiles().length === 3,
      `${tag}: Remove… — the confirm counts them BEFORE the press («${W.go}»), whole on the screen; the files still there (${apiFiles().length})`, rm);
    await shot(`remove-${tag}`);
    ok(await evalJs(CANCEL), `${tag}: Cancel`);
    ok(await until(async () => !!(await acctOf()) && apiFiles().length === 3, 5000), `${tag}: after Cancel the account and its agents' files stand`);
    const s = await evalJs(SETTINGS);
    ok(!s.fail && s.text.startsWith(W.orphans) && s.button === W.remove && s.whole === true && s.buttonWhole === true && s.top === true && s.buttonTop === true,
      `${tag}: Settings — «${W.orphans}» with its «${s.button}», whole on the screen AND on top (nothing over it)`, s);
    await shot(`settings-${tag}`);
    if (w === 'phone') {
      const cov = await evalJs(COVERED);
      ok(!cov.fail && cov.open === true && cov.top === false && cov.back === true,
        `${tag}: RED CONTROL — with the Channels sheet opened over Settings the same judge says «covered» (the pictures before this cure), on top again once it yields`, cov);
    }
    const sw = await evalJs(SWEEP_OPEN);
    ok(!sw.fail && sw.text.includes(W.sweep) && sw.whole === true && sw.top === true, `${tag}: its confirm — «${W.sweep}», whole on the screen and on top`, sw);
    await shot(`settings-remove-${tag}`);
    ok(await evalJs(CANCEL), `${tag}: Cancel`);
    ok(apiFiles().length === 3, `${tag}: after Cancel the three files stand (${apiFiles().length})`);
    await evalJs(CLOSE_SETTINGS);
  }
}

console.log('⑤ CONTROL: the bundle rebuilt without the card\'s agents line — one figure drawn while the hub holds two');
{
  const PANEL = path.join(wt, 'src/lib/channels-panel.js');
  const src0 = fs.readFileSync(PANEL, 'utf8');
  const LINE = "    if (agentsWords) { const n = noteLine('chan-sec-note', agentsWords); n.dataset.chanAgentsKept = a.id; out.push(n); }\n";
  ok(src0.split(LINE).length === 2, 'CONTROL setup: the card\'s agents line is one statement where the control takes it out');
  fs.writeFileSync(PANEL, src0.split(LINE).join(''));
  build();
  await metrics('desk');
  ok(await open('en'), 'CONTROL: the page booted on the rebuilt bundle');
  const c = await evalJs(CARD);
  ok(!c.fail && c.agents === null && keptRe('en').test(c.kept) && !!((await acctOf()) || {}).auto && !!(await acctOf()).auto.agents,
    `CONTROL: the card draws «${c.kept}» alone while the hub holds the agents' figure — ④'s card leg would go red`, c);
  fs.writeFileSync(PANEL, src0);
  build();
}

console.log('⑥ the person\'s press: Settings\' Remove… → Delete takes exactly the three; the attachments stay');
{
  await metrics('desk');
  ok(await open('en'), 'the page booted on the tree\'s own bundle again');
  const before = keptFiles();
  const s = await evalJs(SETTINGS);
  const sw = s.fail ? s : await evalJs(SWEEP_OPEN);
  const pressed = !sw.fail && await evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.getClientRects().length && x.querySelector('.dialog-footer .btn-create')); if (!d) return false; d.querySelector('.dialog-footer .btn-create').click(); return true; })()`);
  ok(pressed === true, 'Delete pressed in the confirm', { s, sw });
  ok(await until(async () => apiFiles().length === 0, 15000), `the three files the agents fetched are gone from the hub's disk (${apiFiles().length} left)`);
  ok(await waitFor(`(() => { const l = document.querySelector('[data-kept-api-orphans]'); return !!l && !l.textContent.trim(); })()`, 10000), 'Settings\' line is empty after the press');
  const o2 = await getJson('/api/channels/api/files/orphans');
  ok(!!o2 && o2.files === 0 && before.length >= 2 && before.every((f) => fs.existsSync(f)), `the owner's door lists none now; every attachment kept before the press stands (${before.filter((f) => fs.existsSync(f)).length} of ${before.length})`, o2);
  await evalJs(CLOSE_SETTINGS);
  ok(await until(async () => { const a = await acctOf(); return !!a && !(a.auto && a.auto.agents); }, 20000), 'the account\'s «fetched by agents» figure is gone from the digest');
  const c = await evalJs(CARD);
  ok(!c.fail && c.agents === null, 'the card draws no agents\' line any more', c);
}

console.log('⑦ the full round\'s fold (c) (主开发 r9037): the orphans row SAYS «could not check» — never nothing — and a sweep that could not take every file says how many stayed and draws its line again');
{
  // the hub's two answers stood in at the page (request interception): the row's words are the page's own, read as a person sees them
  const ans = { list: null, remove: null };
  on.set('Fetch.requestPaused', (q) => {
    const body = /\/orphans\/remove/.test(q.request.url) ? ans.remove : ans.list;
    cdp('Fetch.fulfillRequest', { requestId: q.requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') }).catch(() => {});
  });
  await metrics('desk');
  ok(await open('en'), '⑦: the page booted');
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/channels/api/files/orphans*', requestStage: 'Request' }] });
  const ROW = `(async () => { ${WHOLE} ${ON_TOP}
    window.app._settingsUI.open({ focusKey: 'chat.uploadDir' });
    let u = null;
    for (let i = 0; i < 120; i++) { u = document.querySelector('[data-kept-api-unchecked]'); if (u && u.textContent.trim()) break; await new Promise((z) => setTimeout(z, 250)); }
    if (!u || !u.textContent.trim()) return { fail: 'no «could not check» line' };
    u.scrollIntoView({ block: 'center' });
    await new Promise((z) => requestAnimationFrame(() => requestAnimationFrame(z)));
    const l = document.querySelector('[data-kept-api-orphans]');
    return { text: u.textContent, whole: whole(u), top: onTop(u), line: l ? l.textContent : null };
  })()`;
  // (1) the list could not be made (the records could not be read): the row says so, no orphans line
  ans.list = { conversations: 0, files: 0, bytes: 0, ids: [], unchecked: 0, why: 'records-unreadable' };
  const r1 = await evalJs(ROW);
  ok(!r1.fail && r1.text === 'Could not check which files agents fetched belong to conversations that no longer exist — they are kept' && r1.whole === true && r1.top === true && !(r1.line && r1.line.trim()), `⑦ a list that could not be made says «${r1.text}» (whole, on top), and offers nothing to remove`, r1);
  await shot('settings-unchecked-en-desk');
  await evalJs(CLOSE_SETTINGS);
  // (2) two entries could not be judged, three are listed; the sweep takes two and one stays: said, and the line drawn again from what stands
  ans.list = { conversations: 2, files: 3, bytes: 3 * 1048576, ids: ['api-a', 'api-b', 'api-c'], unchecked: 2 };
  ans.remove = { conversations: 2, files: 2, bytes: 2 * 1048576, left: 1 };
  const r2 = await evalJs(ROW);
  ok(!r2.fail && r2.text === 'Could not check whether 2 conversations that agents fetched files for still exist — their files are kept' && /Files agents fetched for conversations that no longer exist: 3 files/.test(r2.line || ''), `⑦ entries that could not be judged are said («${r2.text}») beside the listed ones`, r2);
  ans.list = { conversations: 1, files: 1, bytes: 1048576, ids: ['api-c'], unchecked: 2 };   // what stands after the sweep, as the hub would list it
  const sw = await evalJs(SWEEP_OPEN);
  const pressed = !sw.fail && await evalJs(`(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => x.getClientRects().length && x.querySelector('.dialog-footer .btn-create')); if (!d) return false; d.querySelector('.dialog-footer .btn-create').click(); return true; })()`);
  ok(pressed === true, '⑦ Delete pressed', sw);
  ok(await waitFor(`(() => { const t = document.getElementById('global-toasts'); return !!t && /Removed 2 files \\(2\\.0 MB\\); 1 could not be removed now/.test(t.textContent); })()`, 10000), '⑦ the sweep that could not take every file says «Removed 2 files (2.0 MB); 1 could not be removed now»');
  ok(await waitFor(`(() => { const l = document.querySelector('[data-kept-api-orphans]'); return !!l && /: 1 files, 1\\.0 MB/.test(l.textContent); })()`, 10000), '⑦ its line is drawn again from what stands (1 file), never cleared while files remain');
  await shot('settings-left-en-desk');
  await cdp('Fetch.disable');
  on.delete('Fetch.requestPaused');
  await evalJs(CLOSE_SETTINGS);
}

try { sock.close(); } catch { /* ended */ }
report();
