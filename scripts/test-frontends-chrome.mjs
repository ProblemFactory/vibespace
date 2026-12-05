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
//   ②b 主开发 r8901 (1): a REFUSED press (Rename with no name) keeps its answer on its row through the list's own redraw (a new row
//      node, the same words) — red twin: the dialog opened afresh has no answer to show; a list read that FAILED (the read dropped,
//      planted) is said «could not be read», never «No frontend is paired» — red twin: an empty list read says exactly that
// PICTURES ($VS_UI_SHOTS_DIR, else none): frontends-list-{en,zh}.png, frontends-at-limit-{en,zh}.png, frontends-revoked-{en,zh}.png,
// frontends-add-{en,zh}.png, frontends-unread-{en,zh}.png, frontends-refused-kept-{en,zh}.png, frontends-not-read-{en,zh}.png
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { checker, gateOf } from './lib/check.mjs';
import { buildClientBundle } from './client-bundle.mjs';
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('frontends-chrome'), wt = path.join(root, 't'), HOME = path.join(root, 'home'), PROFILE = path.join(root, 'chrome'), chromeHome = path.join(root, 'chrome-home');
for (const d of [HOME, PROFILE, chromeHome]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const check = (n, c, e) => ok(c, n, e);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = JSON.stringify;
const PNG_DIR = process.env.VS_UI_SHOTS_DIR || null;

// ── THE TREE: a worktree of this checkout, its bundle built here; its data folder planted with three frontends ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });   // the product's own build (scripts/client-bundle.mjs)
const NOW = Date.now();
const VEC = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/frontend-key-vectors.json'), 'utf8')).vectors;   // the published keys: their key words known
const ROWS = [
  { id: 'fe-0a1b2c3d4e5f', pub: VEC[0].pub, state: 'pinned', name: 'Notes', origin: 'https://notes.example', pinnedAt: NOW - 3 * 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 60, lastSeen: Math.floor((NOW - 120000) / 60000) * 60000 },
  { id: 'fe-1a2b3c4d5e6f', pub: VEC[2].pub, state: 'pinned', name: 'Phone', origin: null, pinnedAt: NOW - 86400000, pinnedBy: '0123456789ab', gen: 0, limitPerMinute: 30, lastSeen: null },
  { id: 'fe-2a3b4c5d6e7f', pub: VEC[2].pub, state: 'revoked', name: 'Old tablet', origin: 'https://tablet.example', pinnedAt: NOW - 20 * 86400000, pinnedBy: '0123456789ab', gen: 1, limitPerMinute: 60, revokedAt: NOW - 7200000, lastSeen: null },
];
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data/frontends.json'), J({ v: 1, frontends: ROWS }), { mode: 0o600 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--window-size=1100,800', '--disable-background-timer-throttling', `--user-data-dir=${PROFILE}`, 'about:blank'], { env: { ...process.env, HOME: chromeHome }, suite: 'test-frontends-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
if (!target) { ok(false, 'boot: a chrome page target'); report(); }
const WebSocket = require('ws');
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, (m) => res(m)); ws.send(JSON.stringify({ id, method, params })); });
const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : null; };
const until = async (fn, ms = 15000, step = 150) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const shot = async (name) => { if (!PNG_DIR) return; try { fs.mkdirSync(PNG_DIR, { recursive: true }); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); } catch { } };
const hubList = async () => (await fetch(hub.url('/api/frontends'), { headers: { 'sec-fetch-site': 'same-origin' } })).text();
let langScript = null, onboarded = false;
async function openPage(lang) {
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  const r = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
  langScript = r.result && r.result.identifier;
  if (!onboarded) { await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); onboarded = true; }   // every chrome suite pre-sets vs-onboarded before its navigate
  await cdp('Page.navigate', { url: hub.url('/') });
  return until(() => ev("!!(window.app && app.wm && typeof app._openFrontends === 'function') && !document.getElementById('loading-screen')"), 60000, 300);
}

try {
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
  check('the scratch hub answers (no sign-in; its data folder planted with three frontends)', await hub.ready() === true, hub.log().slice(-600));
  const DIALOG = `(() => { const d = document.getElementById('frontends-dialog'); if (!d) return null;
    const rows = [...d.querySelectorAll('.frontend-row')].map((r) => ({ id: r.dataset.id, revoked: r.classList.contains('revoked'), name: r.querySelector('.frontend-name')?.textContent || '', origin: r.querySelector('.frontend-origin')?.textContent || '', words: r.querySelector('.frontend-keywords')?.textContent || '', state: r.querySelector('.frontend-state')?.textContent || '', requests: r.querySelector('.frontend-requests')?.textContent || '', atLimit: !!r.querySelector('.frontend-requests.at-limit'), acts: [...r.querySelectorAll('.frontend-acts button')].map((b) => b.textContent) }));
    return { title: d.querySelector('.dialog-header h3')?.textContent || '', rows, unread: d.querySelector('.frontends-unread')?.textContent || '', off: d.querySelector('.frontends-off')?.textContent || '', addHidden: !!d.querySelector('.frontends-add')?.hidden, word: d.querySelector('.frontend-word')?.textContent || '', ends: d.querySelector('.frontend-word-ends')?.textContent || '', address: d.querySelector('.frontend-word-address')?.textContent || '', html: d.innerHTML }; })()`;
  const W = {
    en: { badName: 'A name needs at least one visible character.', empty: 'No frontend is paired.', title: 'Paired frontends', door: 'Paired frontends…', notes: 'Calls itself “Notes”', notWeb: 'Not a web page: no origin', stated: 'Its browser stated https://notes.example', limit: /^At its limit until /, revoked: /^Revoked /, revoke: 'Revoke', unread: /^The paired frontends could not be read: /, ends: /^It ends at /, noAddr: 'No public address is set for this VibeSpace: the frontend uses the address you reach it at.' },
    zh: { badName: '名字至少需要一个可见字符。', empty: '还没有配对的前端。', title: '已配对的前端', door: '已配对的前端…', notes: '自称“Notes”', notWeb: '不是网页：没有来源', stated: '其浏览器声明的来源：https://notes.example', limit: /^已达上限，/, revoked: /^已于 .* 撤销$/, revoke: '撤销', unread: /^无法读取已配对的前端：/, ends: /^它在 .* 失效。$/, noAddr: '这个 VibeSpace 没有设置公开地址：前端使用你访问它时的地址。' },
  };
  // the list's answer, PLANTED in the page (the count is U3's; the held answer is the store's own words) — the real answer otherwise
  const plantFetch = (mode) => `(() => { const real = window.__realFetch || (window.__realFetch = window.fetch.bind(window)); window.fetch = async (u, o) => {
    const r = await real(u, o); if (String(u) !== '/api/frontends' || (o && o.method && o.method !== 'GET')) return r;
    const b = await r.clone().json();
    if (${J(mode)} === 'drop') throw new TypeError('Failed to fetch');   // the read dropped on its way (planted)
    if (${J(mode)} === 'empty') return new Response(JSON.stringify({ on: true, frontends: [], pinned: 0, max: 32 }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (${J(mode)} === 'limit') { const f = b.frontends.find((x) => x.id === 'fe-0a1b2c3d4e5f'); f.requests = { count: 60, limit: 60, freesAt: Date.now() + 42000 }; }
    if (${J(mode)} === 'unread') { return new Response(JSON.stringify({ on: true, frontends: [], pinned: 0, max: 32, unread: 'VibeSpace cannot read the paired frontends right now (EISDIR); it reads them again by itself every few minutes. Nothing is written over them, and no frontend is added, changed or removed until they read' }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
    return new Response(JSON.stringify(b), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; return true; })()`;
  const unplant = "(() => { if (window.__realFetch) window.fetch = window.__realFetch; return true; })()";
  // the dialog closed by its own ✕ and opened again by the app's opener (its list read afresh)
  const reopen = "(async () => { const c = document.querySelector('#frontends-dialog .dialog-close'); if (c) c.click(); for (let i = 0; i < 60 && document.getElementById('frontends-dialog'); i++) await new Promise((r) => setTimeout(r, 50)); app._openFrontends(); return true; })()";

  for (const lang of ['en', 'zh']) {
    const w = W[lang];
    console.log(`— ${lang}`);
    const pg = { ev, shot, ready: await openPage(lang) };
    check(`${lang}: the page is up with the app's opener`, !!pg.ready);
    await pg.ev('app._openFrontends(), true');   // the door «Paired frontends…» of the Settings row runs this opener (its census: test-needs-doors)
    const d1 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? d : null; })()`), 15000);
    const notes = d1 && d1.rows.find((r) => r.id === 'fe-0a1b2c3d4e5f'), phone = d1 && d1.rows.find((r) => r.id === 'fe-1a2b3c4d5e6f'), old = d1 && d1.rows.find((r) => r.id === 'fe-2a3b4c5d6e7f');
    check(`${lang}: ② THE LIST «${d1 && d1.title}»: the names in quotes as text, the origin stated or «not a web page», the key words, pinned / revoked`, !!d1 && d1.title === w.title && !!notes && notes.name === w.notes && notes.origin === w.stated && notes.words === VEC[0].keyWords
      && !!phone && phone.origin === w.notWeb && phone.words === VEC[2].keyWords && !!old && old.revoked && w.revoked.test(old.state) && old.acts.length === 1, d1 && d1.rows);
    check(`${lang}: ② no public key's bytes anywhere in the dialog`, !!d1 && !d1.html.includes(VEC[0].pub) && !d1.html.includes(VEC[2].pub));
    await pg.shot(`frontends-list-${lang}.png`);
    // ②b r8901 (1): a refused press keeps its answer through the redraw; a failed read is said as not read
    const ROWQ = `document.querySelector('#frontends-dialog .frontend-row[data-id="fe-0a1b2c3d4e5f"]')`;
    await pg.ev(`(() => { const r = ${ROWQ}; r.__before = true; r.querySelector('.frontend-name-input').value = ''; r.querySelector('.frontend-rename').click(); return true; })()`);
    await until(() => pg.ev(`(() => { const r = ${ROWQ}; return r && !r.__before ? true : null; })()`), 8000);   // the list's own redraw after the press: a new row node
    await sleep(600);
    const kept = await pg.ev(`(() => { const r = ${ROWQ}; return { redrawn: !!r && !r.__before, said: (r && r.querySelector('.frontend-said')?.textContent) || '' }; })()`);
    check(`${lang}: ②b a REFUSED press keeps its answer on its row through the list's redraw: «${kept && kept.said}» (r8901 (1))`, !!kept && kept.redrawn && kept.said === w.badName, kept);
    await pg.shot(`frontends-refused-kept-${lang}.png`);
    await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
    const fresh = await pg.ev(`(() => { const r = ${ROWQ}; return (r && r.querySelector('.frontend-said')?.textContent) || ''; })()`);
    check(`${lang}: ②b red twin: the dialog opened afresh shows no answer — the check above reads the kept answer, not a constant`, fresh === '', fresh);
    await pg.ev(plantFetch('drop')); await pg.ev(reopen);
    const dn = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.unread ? { unread: d.unread, text: document.getElementById('frontends-dialog').innerText, add: d.addHidden } : null; })()`), 15000);
    check(`${lang}: ②b a list read that FAILED (dropped, planted) is said «${dn && dn.unread}» — never «${w.empty}»`, !!dn && w.unread.test(dn.unread) && !dn.text.includes(w.empty) && dn.add, dn);
    await pg.shot(`frontends-not-read-${lang}.png`);
    await pg.ev(unplant); await pg.ev(plantFetch('empty')); await pg.ev(reopen);
    const de = await until(() => pg.ev(`(() => { const d = ${DIALOG}; const t = document.getElementById('frontends-dialog')?.innerText || ''; return d && t.includes(${J(w.empty)}) ? { unread: d.unread, t } : null; })()`), 15000);
    check(`${lang}: ②b red twin: a read that answered an EMPTY list says «${w.empty}» and nothing of «could not be read»`, !!de && !de.unread, de && de.unread);
    await pg.ev(unplant); await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.rows.length === 3 ? true : null; })()`), 15000);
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
    const hubNow = JSON.parse(await hubList());
    const hubPhone = hubNow && Array.isArray(hubNow.frontends) ? hubNow.frontends.find((r) => r.id === 'fe-1a2b3c4d5e6f') : null;
    check(`${lang}: ④ «Phone» REVOKED by the real press: the row reads «${d4 && d4.state}» and the hub's own list says revoked`, !!d4 && w.revoked.test(d4.state) && gateOf(!!hubPhone && hubPhone.state === 'revoked'), { d4, hubPhone });
    await pg.shot(`frontends-revoked-${lang}.png`);
    // ⑤ the add dialog: the switch on, the REAL word
    await pg.ev("fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'frontends.pairing': true }) }).then((r) => r.ok)");
    await pg.ev(reopen);
    await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && !d.off && d.rows.length === 3 ? true : null; })()`), 15000);
    await pg.ev("document.querySelector('#frontends-dialog .frontends-add').click(), true");
    const d5 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.word ? d : null; })()`), 15000);
    const listNow = await hubList();
    check(`${lang}: ⑤ THE ADD DIALOG: the real word «${d5 && d5.word}» (two groups of five), when it ends, no public address set — and the hub's list carries no word`, !!d5 && /^[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}$/.test(d5.word) && w.ends.test(d5.ends) && d5.address === w.noAddr && !listNow.includes(d5.word), d5 && { word: d5.word, ends: d5.ends, address: d5.address });
    await pg.shot(`frontends-add-${lang}.png`);
    // ⑥ «could not be read» (the held answer planted — the store's own words)
    await pg.ev(plantFetch('unread')); await pg.ev(reopen);
    const d6 = await until(() => pg.ev(`(() => { const d = ${DIALOG}; return d && d.unread ? d : null; })()`), 15000);
    check(`${lang}: ⑥ «COULD NOT BE READ» (the held answer planted): the dialog says so in the store's own words, no row and no «Add»`, !!d6 && w.unread.test(d6.unread) && d6.rows.length === 0 && d6.addHidden, d6 && { unread: d6.unread, add: d6.addHidden });
    await pg.shot(`frontends-unread-${lang}.png`);
    await pg.ev(unplant);
  }
  const words = hub.log().match(/[0-9A-HJKMNP-TV-Z]{5}-[0-9A-HJKMNP-TV-Z]{5}/g) || [];
  check('the journal names no one-time word', words.length === 0, words.slice(0, 2));
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
}
report();
