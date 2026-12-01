#!/usr/bin/env node
import { scratch, freePort, ONBOARDED_SOURCE, CHROME_QUIET } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
// THE POD UPDATE ON THE PAGE (row B-079b unit U4, lane lg-vault-file — 主开发 r6764 / r6768 / r6776 / r6793 / r6840) — the REAL
// src/lib/pod-update.js bundled by esbuild into a static page with the REAL public/style.css, in a real Chrome (through the browser door,
// scripts/cdp-page-target.mjs), its read GET /api/pod-update and the boot probe answered by the page's own fetch stub (the U2 contract's
// bodies, lines/card-door-in-chat-b079b-u2.md), the app's socket hooks driven by the suite:
//   ① NOTHING is drawn for none, done, a state this build does not know, or a refused read (law 6)
//   ② each slice-1 state's sentence and its ONE button: not-placed (no button), app-first (the existing Update dialog), asked (the owner's
//      reason, the administrator's asked date, «What a restart does…»), waiting by hand / paused ([Cancel] → withdraw; a refusal said in
//      the strip)
//   ③ THE ORDER: after the maintenance banner, the vault strip and the held-store strip in every arrival order (their own insertion lines,
//      pinned as they are in their files — none of them changed)
//   ④ LAW 3: the owner's reason and contact as TEXT — a planted markup, a «{n}» and a dictionary key stay the planted string, no element
//   ⑤ LAW 4: no disabled or aria-disabled button in any state; at most one button on the strip; no close control on it
//   ⑥ THE COST DIALOG: bl-jobs' settled sentences in their five groups, no count, no quiet-road line; a refused consent said IN the dialog;
//      a good one closes it and the strip turns to «waiting»
//   ⑦ THE PHONE (390 × 844): the strip and its button inside the screen, the sentence wrapping; the dialog's buttons reachable
//   ⑧ THE PROGRESS VIEW (law 2): the socket falls while waiting → the progress line in the strip (no modal, no button); the hub back and
//      ready → a RELOAD when nothing is held, the release's own held words + «Reload the page» when the app's ONE hold says unsaved work;
//      a blip (the hub answers at once) → no reload; 20 minutes → the late words, the contact as text, «Reload the page»
//   ⑨ the pins: app.js's stale watch and this module ask the ONE hold (app._pageHoldsWork); no page value stored; zh and ja drawn
//   REDS (mutants of src/lib/pod-update.js served to esbuild by a load hook — nothing written into the tree): the reason through innerHTML
//   (law 3), the hold not asked (law 2)
// Scratch: the suite's own scratch root only. No server, no network, no sign-in.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { startChrome } from './cdp-page-target.mjs';
import { endChild } from './lib/ends-by-identity.mjs';   // the browser ends through what its handle proves (test-pid-identity's ring)
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { WebSocket } = require('ws');
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome on this machine'); process.exit(0); }
const ROOT = scratch('pod-update-chrome'); fs.mkdirSync(ROOT, { recursive: true });
const src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const ZH = (await import(path.join(REPO, 'src/lib/i18n-zh.js'))).default;
const { STALE_WORDS } = await import(path.join(REPO, 'src/lib/stale-watch.js'));

// ── the page: the module (or a mutant of it), a fake app, the fetch stub, the standing strips' own insertion rules ──
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const MOD = path.join(REPO, 'src/lib/pod-update.js');
const ENTRY = `import { initPodUpdate } from ${JSON.stringify(MOD)};
const P = window.__pu = { answers: {}, calls: [], G: [], S: [], hold: false, updateOpened: 0, boot: [] };
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
window.fetch = async (url, opts = {}) => {
  const u = String(url); P.calls.push([u, (opts && opts.method) || 'GET', opts && opts.body ? String(opts.body) : null]);
  if (u.startsWith('/api/boot')) { const next = P.boot.length > 1 ? P.boot.shift() : P.boot[0]; if (!next || next === 'down') throw new TypeError('Failed to fetch'); return json(200, { phase: next }); }
  const a = P.answers[u]; if (!a) throw new TypeError('Failed to fetch'); return json(a[0], a[1]);
};
const app = { ws: { onGlobal: (f) => P.G.push(f), onStateChange: (f) => P.S.push(f) }, _repoDir: '/home/x/vibespace', _showUpdateConfirmDialog() { P.updateOpened++; }, _pageHoldsWork: () => P.hold };
P.start = (read) => { P.answers['/api/pod-update'] = [200, read]; initPodUpdate(app); };
P.push = (b) => P.G.forEach((f) => f({ type: 'pod-update', ...b }));
P.socket = (on) => P.S.forEach((f) => f(on));
// the standing strips, each by ITS OWN insertion line (src/lib/app.js the banner; src/lib/vault-unlock.js the vault strip; src/lib/store-held.js the held strip)
P.plant = (id) => { const wrap = document.getElementById('main-wrapper'); const e = document.createElement('div'); e.id = id; e.textContent = id;
  if (id === 'maintenance-banner') wrap.insertBefore(e, wrap.firstChild);
  else if (id === 'vault-lock-strip') { const mb = document.getElementById('maintenance-banner'); if (mb && mb.parentNode === wrap) wrap.insertBefore(e, mb.nextSibling); else wrap.insertBefore(e, wrap.firstChild); }
  else { const after = [document.getElementById('vault-lock-strip'), document.getElementById('maintenance-banner')].find((x) => x && x.parentNode === wrap); wrap.insertBefore(e, after ? after.nextSibling : wrap.firstChild); } };
P.order = () => [...document.getElementById('main-wrapper').children].map((e) => e.id || e.className);
`;
const bundleOf = async (name, mutate = null) => {
  const entry = path.join(ROOT, `entry-${name}.js`); fs.writeFileSync(entry, ENTRY);
  const plugins = mutate ? [{ name: 'serve-mutant', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]pod-update\.js$/ }, () => ({ contents: mutate(src('src/lib/pod-update.js')), loader: 'js', resolveDir: path.join(REPO, 'src/lib') })); } }] : [];
  await esbuild.build({ entryPoints: [entry], bundle: true, outfile: path.join(ROOT, `bundle-${name}.js`), format: 'iife', platform: 'browser', target: 'es2020', logLevel: 'silent', plugins });
  fs.writeFileSync(path.join(ROOT, `${name}.html`), `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>try { const q = new URLSearchParams(location.search); localStorage.setItem('vibespace.lang', q.get('lang') || 'en'); if (q.get('fast')) { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms >= 600000 ? 300 : ms, ...a); } } catch {}</script>
<link rel="stylesheet" href="s0.css"></head><body style="margin:0"><div id="main-wrapper" style="display:flex;flex-direction:column"><div id="desk" class="desk">desk</div></div><script src="bundle-${name}.js"></script></body></html>`);
};
const anchorIn = (text, a, b, name) => { if (text.split(a).length !== 2) throw new Error(`ANCHOR (${name}): not found exactly once`); return text.replace(a, () => b); };
fs.writeFileSync(path.join(ROOT, 's0.css'), src('public/style.css'));
await bundleOf('real');
await bundleOf('red-markup', (t) => anchorIn(t, "  for (const p of parts) text.append(typeof p === 'string' ? document.createTextNode(p) : el('span', 'pus-own', p.own));", "  for (const p of parts) { if (typeof p === 'string') text.append(document.createTextNode(p)); else { const s = el('span', 'pus-own'); s.innerHTML = p.own; text.append(s); } }", 'red-markup'));
await bundleOf('red-hold', (t) => anchorIn(t, "  if (app && typeof app._pageHoldsWork === 'function' && app._pageHoldsWork()) { view = 'held'; draw(); return; }\n", '', 'red-hold'));

// ── Chrome, through the door ──
const CDP = await freePort();
const { child } = await startChrome(CHROME, ['--headless=new', ...CHROME_QUIET, `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files', '--password-store=basic', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
  { suite: 'test-pod-update-chrome', stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: { ...process.env, HOME: ROOT, XDG_RUNTIME_DIR: ROOT, DISPLAY: '', DBUS_SESSION_BUS_ADDRESS: '' } });
const target = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page');
const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
let seq = 0; const pend = new Map(); const pageErrors = [];
cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || 'exception'); });
const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
const ev = async (js) => { const r = await send('Runtime.evaluate', { expression: js, awaitPromise: true, returnByValue: true }); return r.result && r.result.result ? r.result.result.value : undefined; };
await send('Runtime.enable'); await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // §47: every chrome suite pre-sets vs-onboarded
const metrics = (w, h, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
const open = async (name, q = '') => { await send('Page.navigate', { url: 'file://' + path.join(ROOT, `${name}.html`) + `?${q}` }); for (let i = 0; i < 80; i++) { if (await ev('!!(window.__pu && document.readyState === "complete")')) return true; await sleep(100); } return false; };
const until = async (js, ms = 4000) => { const t0 = Date.now(); for (;;) { const v = await ev(js); if (v) return v; if (Date.now() - t0 > ms) return v; await sleep(50); } };
const strip = () => ev(`(() => { const s = document.getElementById('pod-update-strip'); if (!s) return null; const b = [...s.querySelectorAll('button')]; const own = s.querySelector('.pus-own');
  return { text: s.textContent, state: s.dataset.state, buttons: b.map((x) => x.textContent), disabled: b.filter((x) => x.disabled || x.getAttribute('aria-disabled') === 'true').length, closers: s.querySelectorAll('[class*="close"], .dialog-close').length,
    own: own ? own.textContent : null, ownKids: own ? own.children.length : null, imgs: s.querySelectorAll('img').length, said: s.querySelector('.pus-said')?.textContent || null }; })()`);
const T0 = { id: '2026-12-a', reason: { en: 'Security fixes in the system image.', zh: '系统镜像中的安全修复。' }, deadline: '2026-12-08T00:00:00Z' };
const drawn = (state, extra = {}) => ({ ok: true, state, variant: null, target: T0, wish: null, firstShownAt: null, ...extra });
await metrics(1280, 800);

console.log('① nothing is drawn unless the state says so (law 6)');
{
  const none = [];
  for (const read of [{ ok: true, state: 'none' }, { ok: true, state: 'done' }, { ok: true, state: 'restarting' }, { ok: true, state: 'overdue' }, { ok: false, code: 'agent_forbidden' }]) {
    await open('real'); await ev(`window.__pu.start(${JSON.stringify(read)})`); await sleep(150); none.push([read.state || read.code, await strip()]);
  }
  ok(none.every(([, s]) => s === null), 'none, done, a reserved state, another unit\'s state and a refused read draw NOTHING', none);
}

console.log('② each slice-1 state: its sentence and its ONE button');
{
  await open('real'); await ev(`window.__pu.start(${JSON.stringify(drawn('not-placed', { firstShownAt: null }))})`);
  const np = await until('document.getElementById("pod-update-strip")') && await strip();
  ok(np && np.buttons.length === 0 && /not ready here yet/.test(np.text), '«not placed yet»: one sentence, NO button', np);
  await ev(`window.__pu.push(${JSON.stringify(drawn('app-first'))})`); await sleep(100);
  const af = await strip();
  ok(af && af.buttons.length === 1 && af.buttons[0] === 'Update VibeSpace…' && /newer VibeSpace first/.test(af.text), 'app first: the sentence and «Update VibeSpace…»', af);
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await sleep(80);
  ok(await ev('window.__pu.updateOpened === 1'), '…which opens the EXISTING Update dialog (the app\'s own, unchanged)');
  await ev(`window.__pu.push(${JSON.stringify(drawn('asked', { firstShownAt: 1 }))})`); await sleep(100);
  const as = await strip();
  ok(as && as.buttons.length === 1 && as.buttons[0] === 'What a restart does…' && as.own === 'Security fixes in the system image.' && /asks for the restart by/.test(as.text) && !/quiet|by itself/.test(as.text), 'asked: the owner\'s reason, the administrator\'s asked date (no quiet-road promise), «What a restart does…»', as);
  await ev(`window.__pu.push(${JSON.stringify(drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 2 } }))})`); await sleep(100);
  const wb = await strip();
  ok(wb && wb.buttons.join() === 'Cancel' && /next round; it may come at any moment/.test(wb.text), 'waiting (by hand): the by-hand sentence and [Cancel]', wb);
  await ev(`window.__pu.answers['/api/pod-update/withdraw'] = [409, { ok: false, code: 'already-there', error: 'x' }]`);
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.querySelector("#pod-update-strip .pus-said")');
  const said = await strip(), call = await ev('window.__pu.calls.filter((c) => c[0] === "/api/pod-update/withdraw")');
  ok(said && said.said === 'This update is already done' && call.length === 1 && JSON.parse(call[0][2]).id === '2026-12-a', 'a refused Cancel posts the target\'s id and says its reason by name IN the strip', { said, call });
  await ev(`window.__pu.push(${JSON.stringify(drawn('waiting', { variant: 'paused', wish: { by: 'person', at: 2 } }))})`); await sleep(100);
  const wp = await strip();
  ok(wp && wp.buttons.join() === 'Cancel' && /paused updates/.test(wp.text), 'waiting (paused): its own sentence and [Cancel]', wp);
}

console.log('③ the order: after the standing strips, in every arrival order');
{
  const pins = [['src/lib/app.js', 'wrap.insertBefore(el, wrap.firstChild);'], ['src/lib/vault-unlock.js', 'if (mb && mb.parentNode === wrap) wrap.insertBefore(strip, mb.nextSibling);'], ['src/lib/store-held.js', "const after = [document.getElementById('vault-lock-strip'), document.getElementById('maintenance-banner')].find((x) => x && x.parentNode === wrap);"]];
  ok(pins.every(([f, l]) => src(f).includes(l)), 'the three standing strips insert themselves as the page models them (their own lines, unchanged)', pins.filter(([f, l]) => !src(f).includes(l)));
  const orders = [['maintenance-banner', 'vault-lock-strip', 'store-held-strip', 'POD'], ['POD', 'vault-lock-strip', 'store-held-strip', 'maintenance-banner'], ['store-held-strip', 'POD', 'maintenance-banner'], ['POD', 'vault-lock-strip']];
  const bad = [];
  for (const o of orders) {
    await open('real');
    for (const x of o) { if (x === 'POD') { await ev(`window.__pu.start(${JSON.stringify(drawn('asked'))})`); await until('document.getElementById("pod-update-strip")'); } else await ev(`window.__pu.plant(${JSON.stringify(x)})`); }
    const got = await ev('window.__pu.order()'), pi = got.indexOf('pod-update-strip'), lastStanding = Math.max(...['maintenance-banner', 'vault-lock-strip', 'store-held-strip'].map((id) => got.indexOf(id)));
    if (!(pi > lastStanding && got[pi + 1] === 'desk')) bad.push([o.join('>'), got.join('>')]);
  }
  ok(bad.length === 0, `the strip stands after the last standing strip and before the desk in ${orders.length} arrival orders`, bad);
}

console.log('④ LAW 3: the owner\'s reason and contact are text');
const PLANT = '<img src=x onerror="window.__xss=1">{n} Unlock…';
{
  await open('real', 'lang=zh');
  await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { target: { ...T0, reason: { en: 'en', zh: PLANT } } }))})`); await until('document.getElementById("pod-update-strip")'); await sleep(100);
  const s = await strip();
  ok(s && s.own === PLANT && s.ownKids === 0 && s.imgs === 0 && !(await ev('!!window.__xss')) && s.text.includes(ZH['A restart is needed for an update: {reason}'].split('{reason}')[0]), 'the reason is the planted string as text (no element, no script, «{n}» and the key untranslated) inside the zh frame', s);
  await open('red-markup', 'lang=zh');
  await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { target: { ...T0, reason: { en: 'en', zh: PLANT } } }))})`); await until('document.getElementById("pod-update-strip")'); await sleep(200);
  const r = await strip();
  ok(r && r.imgs === 1, 'RED: the reason through innerHTML makes an element of the owner\'s text', r);
}

console.log('⑤ LAW 4: no greyed button, one button, no close control — in every state');
{
  const seen = [];
  for (const b of [drawn('not-placed'), drawn('app-first'), drawn('asked'), drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 1 } }), drawn('waiting', { variant: 'paused', wish: { by: 'person', at: 1 } })]) {
    await open('real'); await ev(`window.__pu.start(${JSON.stringify(b)})`); await until('document.getElementById("pod-update-strip")'); seen.push([b.state, b.variant, await strip()]);
  }
  ok(seen.every(([, , s]) => s && s.disabled === 0 && s.buttons.length <= 1 && s.closers === 0), 'every state: no disabled or aria-disabled button, at most ONE button, no close control', seen.map(([st, v, s]) => [st, v, s && s.buttons, s && s.disabled, s && s.closers]));
}

console.log('⑥ the cost dialog: the settled sentences, no count; a refusal said where it was pressed');
{
  await open('real'); await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { target: { ...T0, minutes: 4, image: '9.9.9' } }))})`); await until('document.getElementById("pod-update-strip")');
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
  const d = await ev(`(() => { const d = document.getElementById('pod-update-dialog'); return { heads: [...d.querySelectorAll('.pud-head')].map((h) => h.textContent), items: d.querySelectorAll('.pud-list li').length, text: d.textContent,
    buttons: [...d.querySelectorAll('.dialog-actions button')].map((b) => b.textContent), own: d.querySelector('.pud-why .pus-own')?.textContent }; })()`);
  ok(d && d.heads.length === 5 && d.items === 22 && d.own === 'Security fixes in the system image.' && /system image 9\.9\.9/.test(d.text) && /about 4 minutes/.test(d.text) && !/\{[a-z]+\}/.test(d.text) && !/working right now|\/tmp|quiet|has been told/.test(d.text) && d.buttons.join('|') === 'Restart for the update|Not now',
    'the reason as text, the five groups of the settled sentences (22 lines with this page\'s own), the measured minutes; no count, no path, no quiet-road line; two buttons', d);
  await ev(`window.__pu.answers['/api/pod-update/consent'] = [409, { ok: false, code: 'not-placed', error: 'x' }]`);
  await ev('document.querySelector("#pod-update-dialog .pud-go").click()'); await until('!document.querySelector("#pod-update-dialog .pud-said").hidden');
  const r = await ev(`({ said: document.querySelector('#pod-update-dialog .pud-said').textContent, open: !!document.getElementById('pod-update-dialog'), disabled: document.querySelectorAll('#pod-update-dialog button[disabled]').length })`);
  ok(r.said === 'This update is not ready here yet' && r.open && r.disabled === 0, 'a refused consent: its reason by name IN the dialog, the dialog still open, no greyed button', r);
  await ev(`window.__pu.answers['/api/pod-update/consent'] = [200, ${JSON.stringify(drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 3 } }))}]`);
  await ev('document.querySelector("#pod-update-dialog .pud-go").click()'); await until('!document.getElementById("pod-update-dialog")');
  const w = await strip();
  ok(!(await ev('!!document.getElementById("pod-update-dialog")')) && w && w.state === 'waiting', 'a good consent closes the dialog and the strip turns to «waiting» from the press\'s own answer', w);
}

console.log('⑦ the phone (390 × 844)');
{
  await metrics(390, 844, true);
  await open('real', 'lang=ja'); await ev(`window.__pu.start(${JSON.stringify(drawn('asked'))})`); await until('document.getElementById("pod-update-strip")');
  const p = await ev(`(() => { const s = document.getElementById('pod-update-strip').getBoundingClientRect(), b = document.querySelector('#pod-update-strip .pus-go').getBoundingClientRect(); return { sl: s.left, sr: s.right, bl: b.left, br: b.right, h: s.height, vw: innerWidth }; })()`);
  ok(p.sl >= 0 && p.sr <= p.vw + 0.5 && p.bl >= 0 && p.br <= p.vw + 0.5 && p.h > 20, 'the strip and its button stand inside the screen; the sentence wraps (ja)', p);
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
  const dl = await ev(`(() => { const b = document.querySelector('#pod-update-dialog .pud-go'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, bt: r.bottom, vw: innerWidth, vh: innerHeight }; })()`);
  ok(dl.l >= 0 && dl.r <= dl.vw + 0.5 && dl.t >= 0 && dl.bt <= dl.vh + 0.5, 'the dialog scrolls and its button is reachable on the phone', dl);
  await metrics(1280, 800);
}

console.log('⑧ the progress view (law 2)');
{
  const W8 = drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 1 }, target: { ...T0, contact: '<b>the help channel</b>' } });
  const toGone = async (name, q, boot, hold) => {
    await open(name, q); await ev(`window.__pu.start(${JSON.stringify(W8)}); window.__pu.hold = ${hold}; window.__pu.boot = ${JSON.stringify(boot)}; window.__marker = 1;`); await until('document.getElementById("pod-update-strip")');
    await ev('window.__pu.socket(false)'); await sleep(50);
  };
  await toGone('real', '', ['down', 'down', 'ready'], false);
  const g = await strip();
  ok(g && g.state === 'gone' && g.buttons.length === 0 && /has stopped answering/.test(g.text) && !(await ev('!!document.querySelector(".dialog-overlay, [role=dialog]")')), 'the socket falls while waiting: the progress line IN the strip — no modal, no button', g);
  const reloaded = await until('window.__marker !== 1', 15000);
  ok(reloaded === true, 'the hub back and ready, nothing held: the page RELOADS');
  await toGone('real', '', ['down', 'down', 'ready'], true);
  await until('document.getElementById("pod-update-strip")?.dataset.state === "held"', 15000);
  const h = await strip();
  ok(h && h.state === 'held' && h.text.includes(STALE_WORDS.unsaved) && h.buttons.join() === 'Reload the page' && (await ev('window.__marker === 1')), 'the app\'s ONE hold says unsaved work: NO reload — the release\'s own held words and «Reload the page»', h);
  await toGone('red-hold', '', ['down', 'down', 'ready'], true);
  ok((await until('window.__marker !== 1', 15000)) === true, 'RED: a progress view that does not ask the hold reloads a page holding unsaved work');
  await toGone('real', '', ['ready'], false);
  await until('document.getElementById("pod-update-strip")?.dataset.state === "waiting"', 5000);
  const blip = await strip();
  ok(blip && blip.state === 'waiting' && (await ev('window.__marker === 1')), 'a blip (the hub answers at once): no reload, the strip drawn again from a fresh read', blip);
  await toGone('real', 'fast=1', ['down'], false);
  await until('document.getElementById("pod-update-strip")?.dataset.state === "late"', 8000);
  const late = await strip();
  ok(late && late.state === 'late' && /has not come back yet/.test(late.text) && late.own === '<b>the help channel</b>' && late.ownKids === 0 && late.buttons.join() === 'Reload the page', '20 minutes (timers sped up): the late words, the contact as TEXT, «Reload the page» — the wait goes on', late);
}

console.log('⑨ the pins');
{
  const appjs = src('src/lib/app.js'), mod = src('src/lib/pod-update.js');
  ok(/unsaved: \(\) => this\._pageHoldsWork\(\),/.test(appjs) && appjs.split('heldWords([...document.querySelectorAll(').length === 2 && /app\._pageHoldsWork\(\)/.test(mod), 'the stale watch and the progress view ask the ONE hold (app._pageHoldsWork) — its rule written once');
  ok(!/localStorage|sessionStorage/.test(mod.replace(/\/\/.*$/gm, '')) && (mod.match(/innerHTML/g) || []).length === 1, 'no page value stored; the one innerHTML is the icon (the owner\'s words never)');
  await open('real', 'lang=zh'); await ev(`window.__pu.start(${JSON.stringify(drawn('not-placed'))})`); await until('document.getElementById("pod-update-strip")');
  const zh = await strip();
  ok(zh && zh.text.includes(ZH['An update is on its way but is not ready here yet. Nothing to do for now.']), 'zh drawn from its own rows', zh);
  ok(pageErrors.length === 0, 'no page error in any scene', pageErrors.slice(0, 5));
}

try { cdp.close(); } catch { }
endChild(child, 'SIGKILL', { group: true });
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
