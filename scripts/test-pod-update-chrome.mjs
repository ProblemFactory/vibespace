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
//   ⑩ K6 (lane card-door-in-chat — 主开发 r7033 / r7035): «waiting» with K2's optional `release` — each state's sentence and buttons
//      (asking, released and maybe none; held and unreached [Cancel]; refused by each code [Ask again] (主开发 r7325); late [Restart now] [Cancel]),
//      zh and ja; a paused target keeps its words unless a release is on its way; Restart now posts a consent; the progress view on a
//      road pod says the release, never «the administrator has probably started it»; the phone holds late's two buttons
//   ⑬ THE COST DIALOG's TWO ANSWERS (主开发 r7204): the app's own buttons (their computed look, never the bare button face) in the dialog's
//      footer outside the scrolled body, both inside the viewport with the body at its top — a phone (en, zh) and a desktop; red: today's tree
//   ⑩ PICTURES (主开发 r7403 (1)): with VS_UI_SHOTS_DIR set (the kit's --shots), the refused (paused) and late strips in en, zh and ja,
//      a desktop (1280 × 800) and a phone (390 × 844), into <dir>/test-pod-update-chrome/ — twelve, checked written
//   ⑭ THE NEWEST READ WINS (主开发 r7213): in the PRESSING tab a consent's own reply that comes after the service's pushed answer
//      draws nothing (held, refused, unreached); a read's answer after a push the same; the socket DOWN when the service's answer is
//      pushed (r7216): the progress view's probe read, or the read at the socket's return, puts the strip right; the deadline said
//      with its hour in the page's zone — reds: today's tree, and a page with no read at the socket's return
//   REDS (mutants of src/lib/pod-update.js served to esbuild by a load hook — nothing written into the tree): the reason through innerHTML
//   (law 3), the hold not asked (law 2)
// Scratch: the suite's own scratch root only. No server, no network, no sign-in.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { startChrome } from './cdp-page-target.mjs';
import { endChild } from './lib/ends-by-identity.mjs';   // the browser ends through what its handle proves (test-pid-identity's ring)
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): the starts' own temp folder
// B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every start of this suite is handed this folder of its own (0700, removed at its exit)
const SCRUB_TMP = scrubTmpOf('stmp-pod-update-chrome'); fs.chmodSync(SCRUB_TMP, 0o700); process.on('exit', () => { try { fs.rmSync(SCRUB_TMP, { recursive: true, force: true }); } catch { } });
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
const JA = (await import(path.join(REPO, 'src/lib/i18n-ja.js'))).default;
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
  const a = P.answers[u]; if (!a) throw new TypeError('Failed to fetch');
  if (P.gate[u]) return new Promise((r) => P.gate[u].push(() => r(json(a[0], a[1]))));   // U4's round: an answer HELD until P.open(u)
  return json(a[0], a[1]);
};
const app = { ws: { onGlobal: (f) => P.G.push(f), onStateChange: (f) => P.S.push(f) }, _repoDir: '/home/x/vibespace', _showUpdateConfirmDialog() { P.updateOpened++; }, _pageHoldsWork: () => P.hold };
P.start = (read) => { P.answers['/api/pod-update'] = [200, read]; initPodUpdate(app); };
P.startBare = () => initPodUpdate(app);   // U4's round: a read with no answer at all (an older hub, the network down)
P.gate = {}; P.open = (u) => { const q = P.gate[u] || []; delete P.gate[u]; q.forEach((f) => f()); };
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
<script>try { const q = new URLSearchParams(location.search); localStorage.setItem('vibespace.lang', q.get('lang') || 'en'); if (q.get('fast')) { const st = window.setTimeout; window.setTimeout = (f, ms, ...a) => st(f, ms >= 600000 ? 300 : ms === 15000 ? 300 : ms, ...a); } } catch {}</script>
<link rel="stylesheet" href="s0.css"></head><body style="margin:0"><div id="main-wrapper" style="display:flex;flex-direction:column"><div id="desk" class="desk">desk</div></div><script src="bundle-${name}.js"></script></body></html>`);
};
const anchorIn = (text, a, b, name) => { if (text.split(a).length !== 2) throw new Error(`ANCHOR (${name}): not found exactly once`); return text.replace(a, () => b); };
fs.writeFileSync(path.join(ROOT, 's0.css'), src('public/style.css'));
await bundleOf('real');
await bundleOf('red-markup', (t) => anchorIn(t, "  for (const p of parts) text.append(typeof p === 'string' ? document.createTextNode(p) : el('span', 'pus-own', p.own));", "  for (const p of parts) { if (typeof p === 'string') text.append(document.createTextNode(p)); else { const s = el('span', 'pus-own'); s.innerHTML = p.own; text.append(s); } }", 'red-markup'));
await bundleOf('red-hold', (t) => anchorIn(t, "  if (app && typeof app._pageHoldsWork === 'function' && app._pageHoldsWork()) { view = 'held'; draw(); return; }\n", '', 'red-hold'));
// K6's reds: a Cancel drawn once released; the administrator's words on a road pod's progress view; a code outside the list shown raw
await bundleOf('red-k6-cancel', (t) => anchorIn(t, "    case 'released': parts.push(releasedWords(target)); return [null, null];\n", "    case 'released': parts.push(releasedWords(target)); return [cancel, null];\n", 'red-k6-cancel'));
await bundleOf('red-k6-admin', (t) => anchorIn(t, "  if (rel) return rel.state === 'released' || rel.state === 'asking' ? releasedWords(target) : paused ? t(W.gonePaused) : t(R.maybe);\n", '', 'red-k6-admin'));
// K6's cure (主开发 r7137): the gone words by the field alone (the tip before the cure); a lookup that reads inherited names; a press with no bound
await bundleOf('red-gone-any', (t) => anchorIn(t, "  if (rel) return rel.state === 'released' || rel.state === 'asking' ? releasedWords(target) : paused ? t(W.gonePaused) : t(R.maybe);\n", '  if (rel) return releasedWords(target);\n', 'red-gone-any'));
await bundleOf('red-inherited', (t) => anchorIn(t, "const ownWord = (table, code) => (typeof code === 'string' && Object.prototype.hasOwnProperty.call(table, code) ? table[code] : null);", 'const ownWord = (table, code) => (table[code] ? String(table[code]) : null);', 'red-inherited'));
// 主开发 r7204: today's tree — the two answers as bare buttons appended INSIDE the scrolled body
await bundleOf('red-bare-buttons', (t) => [["el('div', 'dialog-footer');", "el('div', 'dialog-actions');"], ["el('button', 'btn-create pud-go',", "el('button', 'pud-go',"],
  ["el('button', 'btn-cancel pud-later',", "el('button', 'pud-later',"], ['  sh.body.append(box);\n  sh.dialog.append(saidEl, actions);', '  box.append(saidEl, actions);\n  sh.body.append(box);']]
  .reduce((x, [a, b]) => anchorIn(x, a, b, 'red-bare-buttons'), t));
// 主开发 r7213: today's tree — a request's answer drawn whatever came first; the deadline's day alone
await bundleOf('red-reply-drawn', (t) => [['  if (r && r.ok === true) { if (at === pushes) take(r); return null; }', '  if (r && r.ok === true) { take(r); return null; }'],
  ['if (at === pushes) take(b); }', 'take(b); }']].reduce((x, [a, b]) => anchorIn(x, a, b, 'red-reply-drawn'), t));
await bundleOf('red-no-return-read', (t) => anchorIn(t, '    if (!view) read();\n', '', 'red-no-return-read'));   // r7216: no read at the socket's return
await bundleOf('red-day-only', (t) => [["import { stampAt as pageStamp } from './page-time.js';", "import { stampAt as pageStamp, dateOf as pageDate } from './page-time.js';"],
  ['pageStamp(ms, { full: true, words: true })', 'pageDate(ms, { full: true, words: true })']].reduce((x, [a, b]) => anchorIn(x, a, b, 'red-day-only'), t));
await bundleOf('red-no-bound', (t) => anchorIn(t, '  try { why = await Promise.race([press(kind), new Promise((r) => { bound = setTimeout(() => r(t(NOT_CONFIRMED)), PRESS_BOUND_MS); })]); }', '  try { why = await press(kind); }', 'red-no-bound'));
// U4's round (主开发 r7114): an unguarded strip press; a refusal lost behind a closed dialog; a state added to the drawn set; the reason through t()
await bundleOf('red-unguarded', (t) => anchorIn(t, "  if (pressing) return;\n  pressing = true; said = ''; draw();", "  pressing = true; said = ''; draw();", 'red-unguarded'));
await bundleOf('red-escape-lost', (t) => anchorIn(t, "    if (!saidEl.isConnected) { said = why2; draw(); return; }", '', 'red-escape-lost'));
await bundleOf('red-drawn-done', (t) => anchorIn(t, "const DRAWN = Object.freeze(['app-first', 'asked', 'waiting', 'not-placed', 'overdue', 'announced']);", "const DRAWN = Object.freeze(['app-first', 'asked', 'waiting', 'not-placed', 'overdue', 'announced', 'done']);", 'red-drawn-done'));   // U7: the anchor follows the list (+ the quiet road's two states)
await bundleOf('red-reason-t', (t) => anchorIn(t, "return String(r[lang] || r.en || ''); };", "return t(String(r[lang] || r.en || '')); };", 'red-reason-t'));
await bundleOf('red-k6-restart', (t) => anchorIn(t, 'return [ask, null]; }', 'return [again, null]; }', 'red-k6-restart'));   // r7325: «Restart now» under a refusal
await bundleOf('red-k6-raw', (t) => anchorIn(t, '    case \'refused\': { const why = ownWord(RELEASE_CODE_WORDS, rel.code);', '    case \'refused\': { const why = ownWord(RELEASE_CODE_WORDS, rel.code) || rel.code;', 'red-k6-raw'));

// ── Chrome, through the door ──
const CDP = await freePort();
const { child } = await startChrome(CHROME, ['--headless=new', ...CHROME_QUIET, `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files', '--password-store=basic', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
  { suite: 'test-pod-update-chrome', stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP, xdg: ROOT }), HOME: ROOT } });   // B-1279 slice (主开发 r10965 / r10986, lane bl-jobs): through the one scrub (it drops the display and the bus)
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
// U4's round (r7114 (4)): the read was taken (its fetch is in the stub's calls) and two turns of the page's loop have run
const readSettled = async () => { await until('window.__pu.calls.some((c) => c[0] === "/api/pod-update")'); await ev('new Promise((r) => setTimeout(() => setTimeout(r, 0), 0))'); };
{
  const none = [];
  for (const read of [{ ok: true, state: 'none' }, { ok: true, state: 'done' }, { ok: true, state: 'restarting' }, { ok: true, state: 'failed' } /* U7: overdue is LIVE now — the reserved failed stands for «another unit's state» */, { ok: false, code: 'agent_forbidden' }]) {
    await open('real'); await ev(`window.__pu.start(${JSON.stringify(read)})`); await readSettled(); none.push([read.state || read.code, await strip()]);
  }
  await open('real'); await ev('window.__pu.startBare()'); await readSettled(); none.push(['no answer at all', await strip()]);
  ok(none.every(([, s]) => s === null), 'none, done, a reserved state, another unit\'s state, a refused read and a read with NO answer at all (an older hub, the network down) draw NOTHING — each judged once its read was taken (a fact, never a fixed wait)', none);
  await open('red-drawn-done'); await ev(`window.__pu.start(${JSON.stringify({ ok: true, state: 'done' })})`); await readSettled();
  ok((await strip()) !== null, 'RED control: a drawn set that holds «done» draws a strip for it (the leg above bites)');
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
    buttons: [...d.querySelectorAll('.dialog-footer button')].map((b) => b.textContent), own: d.querySelector('.pud-why .pus-own')?.textContent }; })()`);
  ok(d && d.heads.length === 5 && d.items === 23 && d.own === 'Security fixes in the system image.' && /system image 9\.9\.9/.test(d.text) && /about 4 minutes/.test(d.text) && /A chat running on a paired machine keeps running there\./.test(d.text) && /Any other terminal there is lost\./.test(d.text) && !/\{[a-z]+\}/.test(d.text) && !/working right now|\/tmp|quiet|has been told/.test(d.text) && d.buttons.join('|') === 'Not now|Allow the restart',
    'the reason as text, the five groups of the settled sentences (23 lines with this page\'s own; a paired machine\'s chat and its terminals each their own: B-fb3d), the measured minutes; no count, no path, no quiet-road line; two buttons', d);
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

console.log('⑩ K6: the road\'s sentences, from `release` (lane card-door-in-chat; 主开发 r7033 / r7035)');
const RD = (state, code, extra = {}) => drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 2 }, release: { state, ...(code ? { code } : {}), at: 3 }, ...extra });
{
  const want = [
    ['asking', 'Restart allowed. Asking for it now; it begins within seconds.', []],
    ['held', 'Restart allowed. It begins as soon as the update service can take it.', ['Cancel']],
    ['released', 'VibeSpace is restarting for the update. This page reconnects by itself when the restart is over. A restart already on its way cannot be called back.', []],
    ['maybe', 'The restart may be starting. If it does, this page reconnects by itself when it is over.', []],
    ['unreached', 'The update service did not answer. This VibeSpace runs as before; it is asked again shortly.', ['Cancel']],
    ['late', 'The restart did not start in time. Nothing stopped.', ['Restart now', 'Cancel']],
  ];
  await open('real'); await ev(`window.__pu.start(${JSON.stringify(RD('asking'))})`); await until('document.getElementById("pod-update-strip")');
  const seen = [];
  for (const [st, words, buttons] of want) {
    await ev(`window.__pu.push(${JSON.stringify(RD(st))})`); await until(`document.getElementById("pod-update-strip")?.textContent.includes(${JSON.stringify(words)})`);
    const s = await strip(); seen.push([st, s && s.buttons]);
    ok(s && s.text.includes(words) && s.buttons.join() === buttons.join() && s.disabled === 0 && s.closers === 0 && !/administrator/.test(s.text), `${st}: its sentence and its buttons [${buttons.join(', ')}], nothing greyed, never the by-hand words`, s);
  }
  const CODES = { 'not-known': 'it does not know this VibeSpace', clock: 'this VibeSpace\'s clock does not match', 'not-the-target': 'the update has changed', paused: 'updates are paused for now', 'not-staged': 'the update is not prepared for this VibeSpace yet', closed: 'the update round is closed', gone: 'it could not find this VibeSpace' };
  const refusals = [];
  for (const [code, why] of Object.entries(CODES)) {
    await ev(`window.__pu.push(${JSON.stringify(RD('refused', code))})`); await until(`document.getElementById("pod-update-strip")?.textContent.includes(${JSON.stringify(why)})`);
    const s = await strip(); refusals.push([code, s && s.text.includes(`The update service said no: ${why}. Nothing stopped.`) && s.buttons.join() === 'Ask again']);
  }
  ok(refusals.every(([, good]) => good), `refused: each of the ${refusals.length} codes in the page's own words, «Nothing stopped.», and [Ask again] (r7325: the press asks again; «Restart now» is late's)`, refusals);
  const RAW = '<img src=x onerror="window.__xss=1">raw-word';
  await ev(`window.__pu.push(${JSON.stringify(RD('refused', RAW))})`); await until('(() => { const x = document.getElementById("pod-update-strip")?.textContent || ""; return x.includes("Nothing stopped.") && !x.includes("The update service said no"); })()');
  const raw = await strip();
  ok(raw && raw.text.includes('Nothing stopped.') && !raw.text.includes('The update service said no') && !raw.text.includes('raw-word') && raw.imgs === 0 && !(await ev('!!window.__xss')), 'a code outside the list: «Nothing stopped.» alone — no word of the service on the page', raw);
  await ev(`window.__pu.push(${JSON.stringify(RD('released', null, { target: { ...T0, minutes: 4 } }))})`); await until('/about 4 minutes/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  ok(/usually in about 4 minutes\. A restart already on its way cannot be called back\./.test((await strip()).text), 'released with the target\'s minutes: «usually in about 4 minutes»');
  await ev(`window.__pu.push(${JSON.stringify(RD('held', null, { variant: 'paused' }))})`); await until('/paused updates/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  const ph = await strip();
  await ev(`window.__pu.push(${JSON.stringify(RD('released', null, { variant: 'paused' }))})`); await until('/restarting for the update/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  const pr = await strip();
  ok(ph && /paused updates/.test(ph.text) && ph.buttons.join() === 'Cancel' && pr && /restarting for the update/.test(pr.text) && pr.buttons.length === 0, 'a paused target keeps its own words and [Cancel] — unless a release is already on its way (a pause cannot recall it)', { ph, pr });
  // Restart now: a fresh consent; Cancel in late: a withdraw
  await ev(`window.__pu.push(${JSON.stringify(RD('late'))})`); await until('/did not start in time/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  await ev(`window.__pu.answers['/api/pod-update/consent'] = [200, ${JSON.stringify(RD('asking'))}]`);
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('/Asking for it now/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  const cons = await ev('window.__pu.calls.filter((c) => c[0] === "/api/pod-update/consent")');
  await ev(`window.__pu.push(${JSON.stringify(RD('late'))})`); await until('/did not start in time/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  await ev(`window.__pu.answers['/api/pod-update/withdraw'] = [200, ${JSON.stringify(drawn('asked', { firstShownAt: 1 }))}]`);
  await ev('document.querySelector("#pod-update-strip .pus-second").click()'); await until('document.getElementById("pod-update-strip")?.dataset.state === "asked"');
  const wd = await ev('window.__pu.calls.filter((c) => c[0] === "/api/pod-update/withdraw")');
  ok(cons.length === 1 && JSON.parse(cons[0][2]).id === '2026-12-a' && wd.length === 1 && (await strip()).state === 'asked', 'late: [Restart now] posts a fresh consent and the strip says «asking» from its answer; [Cancel] posts a withdraw', { cons, wd });
  // r7325: refused's [Ask again] is the same fresh consent
  await ev(`window.__pu.push(${JSON.stringify(RD('refused', 'paused'))})`); await until('/updates are paused for now/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  await ev(`window.__pu.answers['/api/pod-update/consent'] = [200, ${JSON.stringify(RD('asking'))}]`);
  await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('/Asking for it now/.test(document.getElementById("pod-update-strip")?.textContent || "")');
  const cons2 = await ev('window.__pu.calls.filter((c) => c[0] === "/api/pod-update/consent")');
  ok(cons2.length === 2 && JSON.parse(cons2[1][2]).id === '2026-12-a', 'refused: [Ask again] posts the same fresh consent and the strip says «asking» from its answer', cons2.length);
  // zh and ja, each from its own rows
  for (const [lang, table] of [['zh', ZH], ['ja', JA]]) {
    await open('real', `lang=${lang}`); await ev(`window.__pu.start(${JSON.stringify(RD('late'))})`); await until('document.getElementById("pod-update-strip")');
    const s = await strip();
    const frame = table['The update service said no: {why}. Nothing stopped.'].replace('{why}', table['updates are paused for now']);
    await ev(`window.__pu.push(${JSON.stringify(RD('refused', 'paused'))})`); await until(`document.getElementById("pod-update-strip")?.textContent.includes(${JSON.stringify(frame)})`);
    const r = await strip();
    ok(s && s.text.includes(table['The restart did not start in time. Nothing stopped.']) && s.buttons.join() === [table['Restart now'], table['Cancel']].join() && r && r.text.includes(frame) && r.buttons.join() === table['Ask again'], `${lang}: late and refused / paused drawn from its own rows, the code's words inside the frame`, { s, r });
  }
  // the progress view on a road pod: the release's words, never the administrator's
  const toGoneRoad = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(RD('released'))}); window.__pu.boot = ["down"];`); await until('document.getElementById("pod-update-strip")');
    await ev('window.__pu.socket(false)'); await until('document.getElementById("pod-update-strip")?.dataset.state === "gone"');
    return strip();
  };
  const g = await toGoneRoad('real');
  ok(g && g.state === 'gone' && /restarting for the update/.test(g.text) && !/administrator/.test(g.text) && g.buttons.length === 0, 'the socket falls on a road pod: the progress view says the release — never «the administrator has probably started it»', g);
  const ga = await toGoneRoad('red-k6-admin');
  ok(ga && /administrator has probably started it/.test(ga.text), 'RED: a progress view that ignores the release says the administrator\'s words on a road pod', ga);
  // the reds of the strip
  await open('red-k6-cancel'); await ev(`window.__pu.start(${JSON.stringify(RD('released'))})`); await until('document.getElementById("pod-update-strip")');
  const rc = await strip();
  ok(rc && rc.buttons.join() === 'Cancel', 'RED: a Cancel drawn once released (a release cannot be recalled) is seen by the leg above', rc);
  await open('red-k6-raw'); await ev(`window.__pu.start(${JSON.stringify(RD('refused', RAW))})`); await until('document.getElementById("pod-update-strip")');
  const rr = await strip();
  ok(rr && rr.text.includes('raw-word'), 'RED: a code outside the list shown raw puts a word of the service on the page (the leg above bites)', rr);
  await open('red-k6-restart'); await ev(`window.__pu.start(${JSON.stringify(RD('refused', 'paused'))})`); await until('document.getElementById("pod-update-strip")');
  const rk = await strip();
  ok(rk && rk.buttons.join() === 'Restart now', 'RED: «Restart now» under a refusal (the release before r7325) is seen by the leg above', rk);
  // the phone: late's two buttons inside the screen (ja)
  await metrics(390, 844, true);
  await open('real', 'lang=ja'); await ev(`window.__pu.start(${JSON.stringify(RD('late'))})`); await until('document.getElementById("pod-update-strip")');
  const p = await ev(`(() => { const vw = window.innerWidth; return [...document.querySelectorAll('#pod-update-strip .pus-go')].map((b) => { const r = b.getBoundingClientRect(); return { l: r.left, r: r.right, vw }; }); })()`);
  ok(p.length === 2 && p.every((b) => b.l >= 0 && b.r <= b.vw + 0.5), 'the phone (390 × 844, ja): late\'s two buttons stand inside the screen', p);
  await metrics(1280, 800);
  // r7403 (1): THE PICTURES — the suite's own shots (the kit's --shots sets VS_UI_SHOTS_DIR): refused (paused) and late, en / zh / ja, a desktop and a phone
  const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-pod-update-chrome') : null;
  if (SHOTS) {
    fs.mkdirSync(SHOTS, { recursive: true });
    const wrote = [];
    for (const lang of ['en', 'zh', 'ja']) for (const [w, h, mobile, form] of [[1280, 800, false, 'desktop'], [390, 844, true, 'phone']]) {
      await metrics(w, h, mobile);
      await open('real', `lang=${lang}`); await ev(`window.__pu.start(${JSON.stringify(RD('refused', 'paused'))})`); await until('document.getElementById("pod-update-strip")?.querySelector(".pus-go")');
      for (const [st, read] of [['refused', null], ['late', RD('late')]]) {
        if (read) { await ev(`window.__pu.push(${JSON.stringify(read)})`); await until('document.getElementById("pod-update-strip")?.querySelectorAll(".pus-go").length === 2 || document.getElementById("pod-update-strip")?.querySelector(".pus-second")'); }
        const name = `k6-${st}-${lang}-${form}-${w}.png`;
        try { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.result.data, 'base64')); wrote.push(name); } catch { /* said below */ }
      }
    }
    await metrics(1280, 800);
    ok(wrote.length === 12, `the pictures: refused and late in en, zh and ja, a desktop and a phone — ${wrote.length} of 12 written to ${SHOTS}`, wrote);
  } else console.log('  · the pictures: not asked (no VS_UI_SHOTS_DIR) — the kit\'s --shots takes them');
}

console.log('⑪ U4\'s round (主开发 r7114, ridden in K6): the strip\'s press attended, a refusal behind a closed dialog said, the gone words true, the reason never a dictionary key');
{
  // (1) THE MUST: one strip press at a time — no button while it is out, a second press ignored, a refusal draws the button again
  const once = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 2 } }))})`); await until('document.getElementById("pod-update-strip")');
    await ev(`window.__pu.answers['/api/pod-update/withdraw'] = [503, { ok: false, code: 'not-written', error: 'x' }]; window.__pu.gate['/api/pod-update/withdraw'] = [];`);
    await ev('(() => { const b = document.querySelector("#pod-update-strip .pus-go"); b.click(); b.click(); })()');
    const during = await strip(), calls = await ev('window.__pu.calls.filter((c) => c[0] === "/api/pod-update/withdraw").length');
    await ev('window.__pu.open("/api/pod-update/withdraw")'); await until('document.querySelector("#pod-update-strip .pus-said")');
    return { during, calls, after: await strip() };
  };
  const g = await once('real');
  ok(g.calls === 1 && g.during && g.during.buttons.length === 0 && g.after && g.after.said === 'The choice could not be saved — nothing was changed; try again' && g.after.buttons.join() === 'Cancel',
    'two presses of [Cancel]: exactly ONE call; while it is out the strip draws no button; its refusal draws [Cancel] again with its sentence', g);
  const gr = await once('red-unguarded');
  ok(gr.calls === 2, 'RED control: an unguarded press sends two calls (the leg above bites)', gr.calls);
  // (2) a refused consent after the dialog was closed by Escape: said in the strip
  const esc = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { firstShownAt: 1 }))})`); await until('document.getElementById("pod-update-strip")');
    await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
    await ev(`window.__pu.answers['/api/pod-update/consent'] = [503, { ok: false, code: 'not-written', error: 'x' }]; window.__pu.gate['/api/pod-update/consent'] = [];`);
    await ev('document.querySelector("#pod-update-dialog .pud-go").click()');
    await ev('document.getElementById("pod-update-dialog").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))'); await until('!document.getElementById("pod-update-dialog")');
    await ev('window.__pu.open("/api/pod-update/consent")'); await until('!!document.querySelector("#pod-update-strip .pus-said")', 2000);
    return strip();
  };
  const e = await esc('real');
  ok(e && e.state === 'asked' && e.said === 'The choice could not be saved — nothing was changed; try again', 'a consent refused after the dialog was closed by Escape: the refusal is said IN THE STRIP (a person\'s failed press reaches the person)', e);
  const er = await esc('red-escape-lost');
  ok(er && !er.said, 'RED control: a refusal written only into the closed dialog is said nowhere (the leg above bites)', er);
  // (3) the «gone» words follow the variant, true where the hold keeps the page
  const goneOf = async (variant, lang = '') => {
    await open('real', lang); await ev(`window.__pu.start(${JSON.stringify(drawn('waiting', { variant, wish: { by: 'person', at: 1 } }))}); window.__pu.boot = ["down"];`); await until('document.getElementById("pod-update-strip")');
    await ev('window.__pu.socket(false)'); await until('document.getElementById("pod-update-strip")?.dataset.state === "gone"');
    return strip();
  };
  const gb = await goneOf('by-hand'), gp = await goneOf('paused'), gz = await goneOf('paused', 'lang=zh');
  ok(gb && /reconnects by itself when the restart is over/.test(gb.text) && !/comes back by itself/.test(gb.text) && gp && /Updates are paused for now, so this may not be the update/.test(gp.text) && !/probably started/.test(gp.text)
    && gz && gz.text.includes(ZH['VibeSpace has stopped answering. Updates are paused for now, so this may not be the update. This page reconnects by itself when VibeSpace is back.']),
    'the socket falls: by hand, the administrator has probably started it and the page reconnects; paused, never «probably started» (the variant contradicts it); zh from its own row', { gb: gb && gb.text, gp: gp && gp.text });
  // (4) the reason planted as a string that IS a dictionary key by itself
  const keyed = async (name) => { await open(name, 'lang=zh'); await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { target: { ...T0, reason: { en: 'en', zh: 'Cancel' } } }))})`); await until('document.getElementById("pod-update-strip")'); return strip(); };
  const kk = await keyed('real'), kr = await keyed('red-reason-t');
  ok(kk && kk.own === 'Cancel', 'the owner\'s reason that IS a dictionary key by itself («Cancel») stays the owner\'s string, never translated', kk);
  ok(kr && kr.own === ZH['Cancel'], 'RED control: a reason handed to t() comes out translated (the leg above bites)', kr);
}

console.log('⑫ K6\'s cure (主开发 r7137): the gone words by the release\'s state; own names only; the press\'s own bound');
{
  // THE MUST: a connection that falls for another reason never says a release is on its way
  const gone = async (name, b) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(b)}); window.__pu.boot = ["down"];`); await until('document.getElementById("pod-update-strip")');
    await ev('window.__pu.socket(false)'); await until('document.getElementById("pod-update-strip")?.dataset.state === "gone"');
    return strip();
  };
  const scenes = [['refused', RD('refused', 'not-staged'), /The restart may be starting/], ['held under a pause', RD('held', null, { variant: 'paused' }), /Updates are paused for now, so this may not be the update/],
    ['unreached', RD('unreached'), /The restart may be starting/], ['late', RD('late'), /The restart may be starting/], ['released', RD('released'), /cannot be called back/], ['asking', RD('asking'), /cannot be called back/]];
  const seen = [];
  for (const [what, b, want] of scenes) { const g = await gone('real', b); seen.push([what, g && want.test(g.text) && (/^(released|asking)$/.test(what) || !/cannot be called back/.test(g.text))]); }
  ok(seen.every(([, good]) => good), 'the connection falls: released and asking say the release\'s sentence; refused, held under a pause, unreached and late NEVER say «cannot be called back» (the paused words, or the sentence that promises nothing)', seen);
  const red = await gone('red-gone-any', RD('refused', 'not-staged'));
  ok(red && /cannot be called back/.test(red.text), 'RED control: the gone words chosen by the field alone (the tip before the cure) say a release is on its way after a refusal (the leg above bites)', red && red.text);
  // (1) a lookup by a code's name reads the table's OWN names only
  const inh = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(RD('refused', 'constructor'))})`); await until('document.getElementById("pod-update-strip")');
    const s1 = await strip();
    await ev(`window.__pu.push(${JSON.stringify(drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 2 } }))}); window.__pu.answers['/api/pod-update/withdraw'] = [409, { ok: false, code: 'toString', error: 'x' }];`);
    await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.querySelector("#pod-update-strip .pus-said")');
    return { s1, s2: await strip() };
  };
  const o = await inh('real');
  ok(o.s1 && o.s1.text.includes('Nothing stopped.') && !/function|native code/.test(o.s1.text) && o.s2 && o.s2.said === 'No answer — nothing was changed; try again', 'a code named «constructor» or «toString» reads no inherited name: «Nothing stopped.» alone, and the press\'s own «No answer» sentence', o);
  const oi = await inh('red-inherited');
  ok(/function|native code/.test(((oi.s1 && oi.s1.text) || '') + ((oi.s2 && oi.s2.said) || '')), 'RED control: a lookup that reads inherited names draws a function\'s text (the leg above bites)', oi);
  // (2) a strip press that never settles: its own bound, the button back with the sentence that the choice could not be confirmed
  const bounded = async (name) => {
    await open(name, 'fast=1'); await ev(`window.__pu.start(${JSON.stringify(drawn('waiting', { variant: 'by-hand', wish: { by: 'person', at: 2 } }))})`); await until('document.getElementById("pod-update-strip")');
    await ev(`window.__pu.answers['/api/pod-update/withdraw'] = [200, { ok: true, state: 'asked' }]; window.__pu.gate['/api/pod-update/withdraw'] = [];`);
    await ev('document.querySelector("#pod-update-strip .pus-go").click()');
    await until('document.querySelector("#pod-update-strip .pus-said")', 3000);
    return strip();
  };
  const bd = await bounded('real');
  ok(bd && bd.said === 'The choice could not be confirmed. It may still take effect.' && bd.buttons.join() === 'Cancel', 'a press whose request never settles: after its own bound the button is drawn again, with the sentence that the choice could not be confirmed', bd);
  const bn = await bounded('red-no-bound');
  ok(bn && !bn.said && bn.buttons.length === 0, 'RED control: a press with no bound leaves the strip with no button (the leg above bites)', bn);
}

console.log('⑬ the cost dialog\'s two answers (主开发 r7204): the app\'s own buttons, in the row that stays in view');
{
  const LOOK = `(() => { const d = document.getElementById('pod-update-dialog'); if (!d) return null; const dg = d.querySelector('.dialog'), b = d.querySelector('.dialog-body');
    if (dg) dg.scrollTop = 0; if (b) b.scrollTop = 0;
    const bare = document.createElement('button'); bare.textContent = 'x'; document.body.append(bare); const face = getComputedStyle(bare).backgroundColor; bare.remove();
    const one = (sel) => { const e = d.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
      return { bg: cs.backgroundColor, row: !!e.closest('.dialog-footer') && !e.closest('.dialog-body'), seen: r.height > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight + 0.5 && r.right <= innerWidth + 0.5 }; };
    return { face, go: one('.pud-go'), later: one('.pud-later'), scrolls: !!b && b.scrollHeight > b.clientHeight + 1, vh: innerHeight }; })()`;
  const scene = async (name, q, w, h, mobile) => {
    await metrics(w, h, mobile);
    await open(name, q); await ev(`window.__pu.start(${JSON.stringify(drawn('asked', { target: { ...T0, minutes: 4, image: '9.9.9' } }))})`); await until('document.getElementById("pod-update-strip")');
    await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
    return ev(LOOK);
  };
  const good = (v, phone) => !!v && !!v.go && !!v.later && v.go.bg !== v.face && v.later.bg !== v.face && v.go.bg !== v.later.bg && v.go.row && v.later.row && v.go.seen && v.later.seen && (!phone || v.scrolls);
  const seen = [];
  for (const [q, w, h, mobile] of [['lang=en', 390, 844, true], ['lang=zh', 390, 844, true], ['lang=en', 1280, 800, false]]) seen.push([q, w, await scene('real', q, w, h, mobile)]);
  ok(seen.every(([, w, v]) => good(v, w < 500)), 'the two answers are the app\'s own buttons (each computed look is not the bare button face; the consent the one filled, «Not now» the plain), in the dialog\'s footer outside the scrolled body, BOTH inside the viewport with the body scrolled to its top: a phone (en, zh; the body longer than its box) and a desktop', seen);
  const red = await scene('red-bare-buttons', 'lang=en', 390, 844, true);
  ok(!good(red, true), 'RED control: today\'s tree (bare buttons appended inside the scrolled body) fails it (the leg above bites)', red);
  await metrics(1280, 800);
}

console.log('⑭ the newest read wins (主开发 r7213): the pressing tab after the service answered; a read after a push; the deadline\'s hour');
{
  const WORDS = { held: 'It begins as soon as the update service can take it.', refused: 'updates are paused for now', unreached: 'The update service did not answer.' };
  const ASKING = 'Restart allowed. Asking for it now; it begins within seconds.';
  // THE ORDER, placed by the stub's own seam (never a sleep): the dialog's consent is HELD; the hub pushes «asking», then the service's
  // answer; only THEN is the press's own reply let go — the reply the hub made while it was asking
  const pressed = async (name, st, code) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(drawn('asked'))})`); await until('document.getElementById("pod-update-strip")');
    await ev(`window.__pu.answers['/api/pod-update/consent'] = [200, ${JSON.stringify(RD('asking'))}]; window.__pu.gate['/api/pod-update/consent'] = [];`);
    await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
    await ev('document.querySelector("#pod-update-dialog .pud-go").click()'); await until('(window.__pu.gate["/api/pod-update/consent"] || []).length === 1');
    await ev(`window.__pu.push(${JSON.stringify(RD('asking'))})`); await ev(`window.__pu.push(${JSON.stringify(RD(st, code))})`);
    await until(`(document.getElementById("pod-update-strip")?.textContent || "").includes(${JSON.stringify(WORDS[st])})`);
    await ev('window.__pu.open("/api/pod-update/consent")'); await until('!document.getElementById("pod-update-dialog")');
    const x = await strip(); return { st, text: x && x.text, buttons: x && x.buttons };
  };
  const right = (x) => !!x && !!x.text && x.text.includes(WORDS[x.st]) && !x.text.includes(ASKING);
  const seen = [];
  for (const [st, code] of [['held'], ['refused', 'paused'], ['unreached']]) seen.push(await pressed('real', st, code));
  ok(seen.every(right) && seen[1].buttons.join() === 'Ask again', 'the PRESSING tab: a consent from the dialog whose own reply comes AFTER the service\'s pushed answer draws the pushed state, never «asking» again — held, refused (its Ask again door drawn), unreached', seen);
  const red = await pressed('red-reply-drawn', 'refused', 'paused');
  ok(!right(red), 'RED control: today\'s tree (the reply drawn whatever came first) says «asking» after the refusal, with no door (the leg above bites)', red);
  // the read on the socket's return: its answer (made before the push) comes after the push
  const reread = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(RD('asking'))})`); await until('document.getElementById("pod-update-strip")');
    await ev(`window.__pu.gate['/api/pod-update'] = []; window.__pu.socket(true);`); await until('(window.__pu.gate["/api/pod-update"] || []).length === 1');
    await ev(`window.__pu.push(${JSON.stringify(RD('held'))})`); await until(`(document.getElementById("pod-update-strip")?.textContent || "").includes(${JSON.stringify(WORDS.held)})`);
    await ev('window.__pu.open("/api/pod-update")'); await ev('new Promise((r) => setTimeout(() => setTimeout(r, 0), 0))');   // the held answer taken: two turns of the page's loop
    const x = await strip(); return { st: 'held', text: x && x.text };
  };
  const rr = await reread('real');
  ok(right(rr), 'a read whose answer comes after a push (the socket\'s return) draws nothing over the push', rr);
  const rrRed = await reread('red-reply-drawn');
  ok(!right(rrRed), 'RED control: today\'s tree draws the read\'s older answer over the push (the leg above bites)', rrRed);
  // r7216: the socket DOWN when the service's answer is pushed — that push never reaches this tab, and the press's reply is dropped
  // (a push came while it was out) or drawn (none came). No push can come while the socket is down, so the reads that follow are drawn.
  const pressOut = async (name) => {
    await open(name); await ev(`window.__pu.start(${JSON.stringify(drawn('asked'))})`); await until('document.getElementById("pod-update-strip")');
    await ev(`window.__pu.answers['/api/pod-update/consent'] = [200, ${JSON.stringify(RD('asking'))}]; window.__pu.gate['/api/pod-update/consent'] = []; window.__pu.boot = ['ready'];`);
    await ev('document.querySelector("#pod-update-strip .pus-go").click()'); await until('document.getElementById("pod-update-dialog")');
    await ev('document.querySelector("#pod-update-dialog .pud-go").click()'); await until('(window.__pu.gate["/api/pod-update/consent"] || []).length === 1');
  };
  const newest = `window.__pu.answers['/api/pod-update'] = [200, ${JSON.stringify(RD('refused', 'paused'))}]`;   // the hub's newest word: its push is LOST
  const has = (w) => `(document.getElementById("pod-update-strip")?.textContent || "").includes(${JSON.stringify(w)})`;
  // (x) the hub's «asking» reached this tab, then the socket fell: the strip is in «waiting», so the progress view's probe asks the
  //     hub — it answers at once (only the socket fell) and the probe's own read draws the newest word; the reply is dropped
  const fellAfterPush = async (name) => {
    await pressOut(name);
    await ev(`window.__pu.push(${JSON.stringify(RD('asking'))})`); await until(has(ASKING));
    await ev(newest); await ev('window.__pu.socket(false)'); await until(has(WORDS.refused));
    const probe = await strip();
    await ev('window.__pu.open("/api/pod-update/consent")'); await until('!document.getElementById("pod-update-dialog")');
    await ev('window.__pu.socket(true)'); await ev('new Promise((r) => setTimeout(() => setTimeout(r, 0), 0))');
    const x = await strip(); return { st: 'refused', text: x && x.text, buttons: x && x.buttons, afterProbe: probe && probe.text };
  };
  // (y) the socket fell before the hub's first push: the strip still said «asked» (no progress view), no push came while the press was
  //     out, so its reply («asking») is drawn; the read at the socket's return draws the newest word
  const fellFirst = async (name) => {
    await pressOut(name);
    await ev('window.__pu.socket(false)'); await ev(newest);
    await ev('window.__pu.open("/api/pod-update/consent")'); await until('!document.getElementById("pod-update-dialog")');
    const before = await strip();
    await ev('window.__pu.socket(true)'); await until(has(WORDS.refused), 2000);
    const x = await strip(); return { st: 'refused', text: x && x.text, buttons: x && x.buttons, beforeReturn: before && before.text };
  };
  const dx = await fellAfterPush('real'), dy = await fellFirst('real'), dyRed = await fellFirst('red-no-return-read');
  ok(right(dx) && (dx.afterProbe || '').includes(WORDS.refused) && dx.buttons.join() === 'Ask again', 'the socket down when the answer is pushed, after «asking» reached the tab: the progress view\'s probe finds the hub up and ITS read draws the newest word (refused, its door); the dropped reply draws nothing; the socket\'s return reads again', dx);
  ok(right(dy) && (dy.beforeReturn || '').includes(ASKING) && dy.buttons.join() === 'Ask again', 'the socket down before any push: the press\'s reply is drawn (none came), and the read at the socket\'s return puts the strip right (refused, its door)', dy);
  ok(!right(dyRed), 'RED control: a page with no read at the socket\'s return stays on «asking» (the leg above bites)', dyRed);
  // (a) the deadline, midnight UTC of the 8th, in a page whose zone is America/Los_Angeles: the afternoon of the 7th, with its hour
  await send('Emulation.setTimezoneOverride', { timezoneId: 'America/Los_Angeles' });
  const by = async (name) => { await open(name); await ev(`window.__pu.start(${JSON.stringify(drawn('asked'))})`); await until('document.getElementById("pod-update-strip")'); const x = await strip(); return x && x.text; };
  const dl = await by('real'), dr = await by('red-day-only');
  await send('Emulation.setTimezoneOverride', { timezoneId: '' });
  ok(!!dl && /Dec 7/.test(dl) && /4:00/.test(dl) && !/Dec 8/.test(dl), 'the deadline is said with its HOUR in the page\'s zone: midnight UTC of the 8th reads «Dec 7, 2026, 4:00 PM» where the page lives in America/Los_Angeles', dl);
  ok(!!dr && !/4:00/.test(dr), 'RED control: today\'s tree says the day alone (the leg above bites)', dr);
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

console.log('⑳ U7 THE QUIET RULE — every state of the quiet road drawn, en / zh / ja and the phone (the pictures: VS_UI_SHOTS_DIR)');
{
  const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'pod-update-quiet') : null;
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const shot = async (file, sel, vw, pad = 8) => {
    if (!SHOTS) return;
    const r = await ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
    if (!r) return;
    const pic = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, r[0] - 8), y: Math.max(0, r[1] - pad), width: Math.min(vw, r[2] + 16), height: r[3] + pad + 8, scale: 1 } });
    if (pic && pic.result && pic.result.data) fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64'));
  };
  // r8628 (1): the road opens AT the deadline when the notice showed 48 hours before it (the common case: one time named); the floor's
  // case (a notice first shown late) is its own scene with the later time
  const open0 = Date.parse(T0.deadline), openLate = open0 + 36 * 3600000;
  const QR = (o) => ({ openAt: open0, quiet: false, since: null, why: null, laterUntil: null, announceUntil: null, byItself: true, ...o });
  const SCENES = [
    ['1-asked-promise', drawn('asked', { quietRoad: { openAt: open0, byItself: true } }), /by [^.]+\. After that it restarts by itself at a quiet time\./],   // one time named
    ['1c-asked-promise-late-notice', drawn('asked', { quietRoad: { openAt: openLate, byItself: true } }), /After \S.+ it restarts by itself at a quiet time\./],   // the 48-hour floor's later time
    ['2-overdue', drawn('overdue', { quietRoad: QR({ quiet: true }) }), /is due\. It restarts by itself the first time/],
    ['3-overdue-not-quiet', drawn('overdue', { quietRoad: QR({ why: 'waiting', since: open0 + 600000 }) }), /has not been quiet since .+: a conversation is waiting for an answer/],
    ['3b-overdue-not-quiet-now', drawn('overdue', { quietRoad: QR({ why: 'waiting' }) }), /It is not quiet now: a conversation is waiting for an answer/],
    ['3c-overdue-watched', drawn('overdue', { quietRoad: QR({ why: 'watch', since: open0 }) }), /has not been quiet since .+: it has been watched for less than two hours/],
    ['3d-overdue-agent-screen', drawn('overdue', { quietRoad: QR({ why: 'screen', heldBy: 'Data pipeline' }) }), /It waits while Data pipeline is open on its own terminal screen[\s\S]*Update now/],   // r8242: the conversation by its name, the press beside it
    ['3e-overdue-busy-shell', drawn('overdue', { quietRoad: QR({ why: 'terminal', heldBy: 'Build box' }) }), /It waits while a program runs in the terminal Build box\. Let it finish, or update now[\s\S]*Update now/],   // r8259: a busy shell named
    ['3f-overdue-work', drawn('overdue', { quietRoad: QR({ why: 'work', heldBy: 'python3 (4242)' }) }), /It waits while a program is working on this pod: python3 \(4242\)\. Let it finish, or update now[\s\S]*Update now/],   // r8259 (A): work measured, named
    ['3g-overdue-dav', drawn('overdue', { quietRoad: QR({ why: 'dav', since: open0 + 60000 }) }), /has not been quiet since .+: files were copied over WebDAV/],   // r8259 (B)
    ['4-overdue-later', drawn('overdue', { quietRoad: QR({ laterUntil: open0 + 86400000 }) }), /put off until/],
    ['5-overdue-ended', drawn('overdue', { variant: 'ended', quietRoad: QR({ byItself: false }) }), /administrator does the restart; it does not happen by itself/],
    ['5b-overdue-no-road', drawn('overdue', { variant: 'by-hand', quietRoad: QR({ byItself: false }) }), /administrator does the restart; it does not happen by itself/],
    ['1b-asked-no-road', drawn('asked', { quietRoad: { openAt: open0, byItself: false } }), /^(?![\s\S]*by itself)[\s\S]*\S/],
    ['6-announced', drawn('announced', { quietRoad: QR({ quiet: true, announceUntil: open0 + 600000 }) }), /restarts for its update in 10 minutes/],
    ['7-quiet-waiting', drawn('waiting', { variant: 'quiet', wish: { by: 'quiet', at: open0 }, quietRoad: QR({ quiet: true }) }), /Nobody is using this pod/],
    ['8-back', { ok: true, state: 'done', variant: 'quiet', doneAt: open0 + 7200000 }, /was updated on/],
  ];
  const ENGLISH = /This pod|Quiet now|Nobody is using|restarts by itself/;
  const seen = [];
  for (const [lang, vw, vh, mobile] of [['en', 1280, 800, false], ['zh', 1280, 800, false], ['ja', 1280, 800, false], ['en', 390, 844, true]]) {
    await metrics(vw, vh, mobile);
    for (const [name, body, re] of SCENES) {
      await open('real', `lang=${lang}`); await ev(`window.__pu.start(${JSON.stringify(body)})`);
      await until('document.getElementById("pod-update-strip")');
      const st = await strip();
      const good = !!st && st.buttons.length === 1 && st.disabled === 0 && !/\{[a-z]+\}/.test(st.text) && (lang === 'en' ? re.test(st.text) : !ENGLISH.test(st.text));
      seen.push({ lang, mobile, name, good, text: st && st.text.slice(0, 200), buttons: st && st.buttons });
      await shot(`${name}-${lang}${mobile ? '-phone' : ''}.png`, '#pod-update-strip', vw);
    }
    if (!mobile) {   // the cost dialog's small line: the road, and that it comes back locked (r7875 (4))
      await open('real', `lang=${lang}`); await ev(`window.__pu.start(${JSON.stringify(SCENES[0][1])})`);
      await until('document.getElementById("pod-update-strip")');
      await ev(`(() => { const b = document.querySelector('#pod-update-strip button'); if (b) b.click(); return true; })()`);
      await until('document.querySelector(".pud-small")');
      const small = await ev(`(() => { const e = document.querySelector('.pud-small'); return e ? e.textContent : null; })()`);
      seen.push({ lang, name: 'dialog-small-line', good: !!small && !/\{[a-z]+\}/.test(small) && (lang === 'en' ? /comes back locked/.test(small) : !/comes back locked/.test(small)), text: small });
      await ev(`(() => { const e = document.querySelector('.pud-small'); if (e) e.scrollIntoView({ block: 'center' }); return true; })()`);   // r8628 (2): the line in view
      await shot(`9-dialog-small-line-${lang}.png`, '.pud-small', vw, 160);
    }
  }
  ok(seen.every((x) => x.good), `U7: every state of the quiet road drawn with ONE button and no greyed one, its words true, no placeholder left, zh and ja from their own rows, the dialog's small line (${seen.length} draws: en, zh, ja, the phone)`, seen.filter((x) => !x.good));
  { // r8259: a name with markup in it is drawn as TEXT (its own text node), never as markup
    await metrics(1280, 800, false);
    const MARK = '<img src=x onerror="window.__puqPwned=1">';
    await open('real', 'lang=en'); await ev(`window.__pu.start(${JSON.stringify(drawn('overdue', { quietRoad: QR({ why: 'screen', heldBy: MARK }) }))})`);
    await until('document.getElementById("pod-update-strip")'); await sleep(150);
    const mk = await ev(`(() => { const s = document.getElementById('pod-update-strip'); return { img: !!s.querySelector('img'), text: s.textContent, pwned: !!window.__puqPwned }; })()`);
    ok(!!mk && mk.img === false && mk.pwned === false && mk.text.includes(MARK), 'r8259: a conversation\'s name with markup in it is drawn as text — no element made, nothing run', mk);
  }
  ok(pageErrors.length === 0, 'U7: no page error in the quiet road\'s scenes', pageErrors.slice(0, 5));
}

try { cdp.close(); } catch { }
endChild(child, 'SIGKILL', { group: true });
try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { }
report();
