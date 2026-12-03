#!/usr/bin/env node
// ROW B-3dc8 P2 U2a — «PAIRED FRONTENDS…» ON A REAL HUB WITH A REAL CHROME (lane bl-tests-chrome, 主开发 r8764: U2a is taken after
// the coordinator's look at its pictures — en and zh: the list, the add dialog, a row at its limit, a revoked row, «could not be read»).
// HEAVY: a plain copy of this checkout (its bundle built here by esbuild) booted as a scratch hub with NO sign-in, its data folder
// planted with three frontends (data/frontends.json: «Notes» pinned from a web page's origin, «Phone» pinned with no origin, «Old
// tablet» revoked two hours ago). Headless Chrome over raw CDP, in en and in zh:
//   ① the dialog opened by the app's opener (the door «Paired frontends…» of the Settings row runs it — its census: test-needs-doors)
//   ② THE LIST: each name in quotes as TEXT, the origin as its browser stated it or «not a web page», the KEY WORDS, pinned / revoked,
//      the request line — no public key's bytes anywhere in the page
//   ③ A ROW AT ITS LIMIT: the request count is U3's (its door feeds it); here the list's answer is PLANTED in the page (the one
//      count set to its limit, said so) and the row says «at its limit until …»
//   ④ «Revoke» on «Phone» ⇒ the REAL revoke: the row reads revoked, and the hub's own list says so
//   ⑤ THE ADD DIALOG: the switch turned on (PATCH /api/settings from the page), «Add a frontend» ⇒ the REAL word (two groups of
//      five), when it ends, «no public address is set», and the hub's list carries no word
//   ⑥ «COULD NOT BE READ»: the list's answer PLANTED as the held store answers (the hold's own words), the dialog says so, no act
// PICTURES ($VS_UI_SHOTS_DIR, else none): frontends-list-{en,zh}.png, frontends-at-limit-{en,zh}.png, frontends-revoked-{en,zh}.png,
// frontends-add-{en,zh}.png, frontends-unread-{en,zh}.png
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, scratchHome, vncEnv, endRootedProcesses, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.log(`  ✗ ${n}${e === undefined ? '' : ' — ' + JSON.stringify(e).slice(0, 600)}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const J = JSON.stringify;
const PNG_DIR = process.env.VS_UI_SHOTS_DIR || null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const ROOT = scratch('frontends-chrome');
fs.rmSync(ROOT, { recursive: true, force: true });
const home = scratchHome('frontends-chrome-home', fs);

// ── THE TREE: a plain copy of this checkout, its bundle built here; its data folder planted with three frontends ──
const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --log-level=error', { cwd: wt, stdio: 'ignore' });
const NOW = Date.now();
const VEC = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/frontend-key-vectors.json'), 'utf8')).vectors;   // the published keys: their key words known
const ROWS = [
  { id: 'fe-0a1b2c3d4e5f', pub: VEC[0].pub, state: 'pinned', name: 'Notes', origin: 'https://notes.example', pinnedAt: NOW - 3 * 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 60, lastSeen: Math.floor((NOW - 120000) / 60000) * 60000 },
  { id: 'fe-1a2b3c4d5e6f', pub: VEC[2].pub, state: 'pinned', name: 'Phone', origin: null, pinnedAt: NOW - 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 30, lastSeen: null },
  { id: 'fe-2a3b4c5d6e7f', pub: VEC[2].pub, state: 'revoked', name: 'Old tablet', origin: 'https://tablet.example', pinnedAt: NOW - 20 * 86400000, pinnedBy: '0123456789ab', gen: 1, limitPerMinute: 60, revokedAt: NOW - 7200000, lastSeen: null },
];
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data/frontends.json'), J({ v: 1, frontends: ROWS }), { mode: 0o600 });

const srvEnv = { ...process.env, ...VNC_ENV, PORT: String(PORT), HOME: home, PATH: [path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CLAUDE_CMD', 'CODEX_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete srvEnv[k];
const srvLog = [];
const srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
srv.stdout.on('data', (d) => srvLog.push(String(d))); srv.stderr.on('data', (d) => srvLog.push(String(d)));
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${path.join(ROOT, 'client')}`, 'about:blank'], { stdio: 'ignore', detached: true });
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  try { process.kill(-client.pid, 'SIGKILL'); } catch { }
  try { process.kill(-srv.pid, 'SIGKILL'); } catch { }
  for (const root of [ROOT, home]) { try { endRootedProcesses(root); } catch { } }
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
  try { fs.rmSync(home, { recursive: true, force: true }); } catch { }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch hub answers (no sign-in; its data folder planted with three frontends)', up === 'up', srvLog.join('').slice(-600));
  if (up !== 'up') throw new Error('no server');
  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(J({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  async function newPage(lang) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : null; };
    const ready = await until(() => ev("!!(window.app && app.wm && typeof app._openFrontends === 'function') && !document.getElementById('loading-screen')"), 60000, 300);
    const shot = async (name) => { if (!PNG_DIR) return; try { fs.mkdirSync(PNG_DIR, { recursive: true }); const r = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); } catch { } };
    return { ev, ready, shot, close: () => send('Target.closeTarget', { targetId: tg.result.targetId }) };
  }
  const DIALOG = `(() => { const d = document.getElementById('frontends-dialog'); if (!d) return null;
    const rows = [...d.querySelectorAll('.frontend-row')].map((r) => ({ id: r.dataset.id, revoked: r.classList.contains('revoked'), name: r.querySelector('.frontend-name')?.textContent || '', origin: r.querySelector('.frontend-origin')?.textContent || '', words: r.querySelector('.frontend-keywords')?.textContent || '', state: r.querySelector('.frontend-state')?.textContent || '', requests: r.querySelector('.frontend-requests')?.textContent || '', atLimit: !!r.querySelector('.frontend-requests.at-limit'), acts: [...r.querySelectorAll('.frontend-acts button')].map((b) => b.textContent) }));
    return { title: d.querySelector('.dialog-header h3')?.textContent || '', rows, unread: d.querySelector('.frontends-unread')?.textContent || '', off: d.querySelector('.frontends-off')?.textContent || '', addHidden: !!d.querySelector('.frontends-add')?.hidden, word: d.querySelector('.frontend-word')?.textContent || '', ends: d.querySelector('.frontend-word-ends')?.textContent || '', address: d.querySelector('.frontend-word-address')?.textContent || '', html: d.innerHTML }; })()`;
  const W = {
    en: { title: 'Paired frontends', door: 'Paired frontends…', notes: 'Calls itself “Notes”', notWeb: 'Not a web page: no origin', stated: 'Its browser stated https://notes.example', limit: /^At its limit until /, revoked: /^Revoked /, revoke: 'Revoke', unread: /^The paired frontends could not be read: /, ends: /^It ends at /, noAddr: 'No public address is set for this VibeSpace: the frontend uses the address you reach it at.' },
    zh: { title: '已配对的前端', door: '已配对的前端…', notes: '自称“Notes”', notWeb: '不是网页：没有来源', stated: '其浏览器声明的来源：https://notes.example', limit: /^已达上限，/, revoked: /^已于 .* 撤销$/, revoke: '撤销', unread: /^无法读取已配对的前端：/, ends: /^它在 .* 失效。$/, noAddr: '这个 VibeSpace 没有设置公开地址：前端使用你访问它时的地址。' },
  };
  // the list's answer, PLANTED in the page (the count is U3's; the held answer is the store's own words) — the real answer otherwise
  const plantFetch = (mode) => `(() => { const real = window.__realFetch || (window.__realFetch = window.fetch.bind(window)); window.fetch = async (u, o) => {
    const r = await real(u, o); if (String(u) !== '/api/frontends' || (o && o.method && o.method !== 'GET')) return r;
    const b = await r.clone().json();
    if (${J(mode)} === 'limit') { const f = b.frontends.find((x) => x.id === 'fe-0a1b2c3d4e5f'); f.requests = { count: 60, limit: 60, freesAt: Date.now() + 42000 }; }
    if (${J(mode)} === 'unread') { return new Response(JSON.stringify({ on: true, frontends: [], pinned: 0, max: 32, unread: 'VibeSpace cannot read the paired frontends right now (EISDIR); it reads them again by itself every few minutes. Nothing is written over them, and no frontend is added, changed or removed until they read' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
    return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; return true; })()`;
  const unplant = "(() => { if (window.__realFetch) window.fetch = window.__realFetch; return true; })()";
  // the dialog closed by its own ✕ and opened again by the app's opener (its list read afresh)
  const reopen = "(async () => { const c = document.querySelector('#frontends-dialog .dialog-close'); if (c) c.click(); for (let i = 0; i < 60 && document.getElementById('frontends-dialog'); i++) await new Promise((r) => setTimeout(r, 50)); app._openFrontends(); return true; })()";

  for (const lang of ['en', 'zh']) {
    const w = W[lang];
    console.log(`— ${lang}`);
    const pg = await newPage(lang);
    check(`${lang}: the page is up with the app's opener`, !!pg.ready);
    await pg.ev('app._openFrontends(), true');   // the door «Paired frontends…» of the Settings row runs this opener (its census: test-needs-doors)
    const d1 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? d : null; })()`), 15000);
    const notes = d1 && d1.rows.find((r) => r.id === 'fe-0a1b2c3d4e5f'), phone = d1 && d1.rows.find((r) => r.id === 'fe-1a2b3c4d5e6f'), old = d1 && d1.rows.find((r) => r.id === 'fe-2a3b4c5d6e7f');
    check(`${lang}: ② THE LIST «${d1 && d1.title}»: the names in quotes as text, the origin stated or «not a web page», the key words, pinned / revoked`, !!d1 && d1.title === w.title && !!notes && notes.name === w.notes && notes.origin === w.stated && notes.words === VEC[0].keyWords
      && !!phone && phone.origin === w.notWeb && phone.words === VEC[2].keyWords && !!old && old.revoked && w.revoked.test(old.state) && old.acts.length === 1, d1 && d1.rows);
    check(`${lang}: ② no public key's bytes anywhere in the dialog`, !!d1 && !d1.html.includes(VEC[0].pub) && !d1.html.includes(VEC[2].pub));
    await pg.shot(`frontends-list-${lang}.png`);
    // ③ a row at its limit (the count planted: U3's door feeds it)
    await pg.ev(plantFetch('limit')); await pg.ev(reopen);
    const d3 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const n = d && d.rows.find((r) => r.id === 'fe-0a1b2c3d4e5f'); return n && n.atLimit ? n : null; })()`), 15000);
    check(`${lang}: ③ A ROW AT ITS LIMIT (its count planted — U3's door feeds it): «${d3 && d3.requests}»`, !!d3 && w.limit.test(d3.requests), d3);
    await pg.shot(`frontends-at-limit-${lang}.png`);
    await pg.ev(unplant); await pg.ev(reopen);
    // ④ the real revoke of «Phone» (en only: the zh page then shows it revoked)
    if (lang === 'en') {
      await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
      await pg.ev(`(() => { const r = document.querySelector('#frontends-dialog .frontend-row[data-id="fe-1a2b3c4d5e6f"]'); const b = [...r.querySelectorAll('.frontend-acts button')].find((x) => x.textContent === ${J(w.revoke)}); b.click(); return true; })()`);
    }
    const d4 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const p = d && d.rows.find((r) => r.id === 'fe-1a2b3c4d5e6f'); return p && p.revoked ? p : null; })()`), 15000);
    const hub = await (await fetch(`http://127.0.0.1:${PORT}/api/frontends`, { headers: { 'sec-fetch-site': 'same-origin' } })).json();
    const hubPhone = hub && Array.isArray(hub.frontends) ? hub.frontends.find((r) => r.id === 'fe-1a2b3c4d5e6f') : null;
    check(`${lang}: ④ «Phone» REVOKED by the real press: the row reads «${d4 && d4.state}» and the hub's own list says revoked`, !!d4 && w.revoked.test(d4.state) && gateOf(!!hubPhone && hubPhone.state === 'revoked'), { d4, hubPhone });
    await pg.shot(`frontends-revoked-${lang}.png`);
    // ⑤ the add dialog: the switch on, the REAL word
    await pg.ev("fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'frontends.pairing': true }) }).then((r) => r.ok)");
    await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && !d.off && d.rows.length === 3 ? true : null; })()`), 15000);
    await pg.ev("document.querySelector('#frontends-dialog .frontends-add').click(), true");
    const d5 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.word ? d : null; })()`), 15000);
    const listNow = await (await fetch(`http://127.0.0.1:${PORT}/api/frontends`, { headers: { 'sec-fetch-site': 'same-origin' } })).text();
    check(`${lang}: ⑤ THE ADD DIALOG: the real word «${d5 && d5.word}» (two groups of five), when it ends, no public address set — and the hub's list carries no word`, !!d5 && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(d5.word) && w.ends.test(d5.ends) && d5.address === w.noAddr && !listNow.includes(d5.word), d5 && { word: d5.word, ends: d5.ends, address: d5.address });
    await pg.shot(`frontends-add-${lang}.png`);
    // ⑥ «could not be read» (the held answer planted — the store's own words)
    await pg.ev(plantFetch('unread')); await pg.ev(reopen);
    const d6 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.unread ? d : null; })()`), 15000);
    check(`${lang}: ⑥ «COULD NOT BE READ» (the held answer planted): the dialog says so in the store's own words, no row and no «Add»`, !!d6 && w.unread.test(d6.unread) && d6.rows.length === 0 && d6.addHidden, d6 && { unread: d6.unread, add: d6.addHidden });
    await pg.shot(`frontends-unread-${lang}.png`);
    await pg.ev(unplant);
    await pg.close();
  }
  const words = srvLog.join('').match(/[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}/g) || [];
  check('the journal names no one-time word', words.length === 0, words.slice(0, 2));
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
} finally {
  console.log(`\n${failed ? failed + ' FAILED (' + passed + ' passed)' : 'ALL PASS (' + passed + ')'}`);
  cleanup();
  process.exit(failed ? 1 : 0);
}
