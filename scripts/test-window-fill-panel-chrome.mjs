#!/usr/bin/env node
// test-window-fill-panel-chrome — B-47aa U1, THE FILL PANEL AS A PERSON MEETS IT, MEASURED THROUGH A REAL PAGE (主开发 r6436, the
// owner's pictures of ae0509635: the rows' names one character a line, the panel over the very boxes it types into, the «+ Add a
// row» fold closing itself, an added row named by an id, English under a Chinese interface). HEAVY (a browser). The REAL panel
// (src/lib/window-fill-panel.js with the real utils / i18n), bundled by esbuild, on a page served here with the real stylesheet,
// inside a stand-in desktop-app window (its `.window-content` holding a picture shell as the live view's does); a stand-in hub
// answers the person's fill doors and the Vault's contents (made-up values only). MEASURED, never a rule's presence:
//   (1) every row's NAME is the Vault window's label of its entry, then its field, and its box is at least 24 characters wide (24 ×
//       the width of «0» in its own font) on at most 2 lines — at the narrowest side panel (300 px) and below the view;
//   (2) the panel never covers the live view: the picture shell's rectangle and the panel's do not intersect — beside it on a wide
//       window, below it on a narrow one — and the picture keeps ≥ half the window's width (side) or ≥ 40 % of its height (below);
//   (3) the «+ Add a row» fold opened stays open while its entries load and through every redraw, and a plain row half typed keeps
//       its words and its very input elements;
//   (4) a row the person adds from the picker is named as the picker named it;
//   (6) r6451 (a): opened while the vault is locked, the panel reads its entries again when the vault's state changes by ANY road
//       (the page's vault-state broadcast the window hands it — that hand-off is pinned by TEXT in test-window-fill ⑥, not driven
//       by a real broadcast here: the leg calls the panel's vaultState as the window would); r6457: with NO fill shown the change
//       drops the list, so the next fill reads it; (b) a fill that ends takes the add form's words with it — and a read that
//       FAILED clears nothing; r6487 (1): the panel STAYS with its rows, says in one line that it could not read them and reads
//       again by itself (the words and the fold kept); when its three tries fail too it offers its own «Read again»;
//   (9) r6487 (3): every control of the panel (its buttons, the picker, the plain-row boxes) wears the app's own font;
//   (7) r6462: a press made on fill A after the agent swapped it for B (the page's read not landed yet) is refused by the hub; the
//       panel reads again and says in one line that the rows changed and nothing was done; r6467 (a): that line stays over the
//       refusal's own read alone — the read of another fill (C, asked before any press) and a Done that went through hide it;
//   (5) in zh the panel's own words are Chinese (no English word in them), the vault is «保险库», a typed row says «已输入到输入框»,
//       and the For-you card's sentence is said in zh.
// RED CONTROLS (each must turn ITS leg red): (1) the row rule as ae0509635 shipped it (the grid of 7 columns); (2) the stylesheet
// without the panel's room (it lies over the view again); (3) the taken redraw (every part of the panel re-made: the fold comes
// back closed, a typed row lost); (4) the taken naming (the raw entry's id after the field); (7) a panel taking the refusal as a
// mere error; (7, r6467 (a)) a panel whose line only a later press hides; (6b2, r6487 (1)) ac297705e's panel, gone on one failed
// read without a word; (6b3) a panel that tries for ever and never offers its own «Read again»; (9) the stylesheet without the
// panel's font rule.
// PNGs: the scratch dir (removed at the end).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, CHROME_QUIET } from './scratch.mjs';
import { waitPageTarget, launchChrome } from './cdp-page-target.mjs';   // the form 2.369.427 (lane lg-vault-file, 主开发 r6539): the release's §47h — every Chrome through the door
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-window-fill-panel-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!CHROME) { console.log('SKIP: no chrome binary on this machine'); process.exit(0); }
const WS = require(path.join(REPO, 'node_modules/ws'));
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-fillpanel-'));
const PNG = dir;
const CSS = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
const PANEL = fs.readFileSync(path.join(REPO, 'src/lib/window-fill-panel.js'), 'utf8');
// the controls' texts — written here (the shipped forms), the cure's text found by its own anchor (a control that builds nothing is red)
const ROW_RULE = /\.window-fill-row \{ display: flex; flex-direction: column;[^}]*\}/;
const SHIPPED_ROW_RULE = '.window-fill-row { display: grid; grid-template-columns: minmax(0, 1fr) minmax(120px, 1fr) minmax(80px, auto) auto auto auto auto; align-items: center; gap: 6px; padding: 5px 8px; background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--radius-sm); }';   // stale-pins: kept — the RED CONTROL's text: the row rule as ae0509635 shipped it, gone from the product on purpose
const ROOM_RULES = /\.window-content\.window-fill-open\.fill-side \{[^}]*\}[^\n]*\n\.window-content\.window-fill-open\.fill-below \{[^}]*\}\n/;
const REDRAW_AT = '    patchPicker();\n  }\n  /** r6451 (a)';
const REDRAW_TAKEN = "    patchPicker();\n    for (const k of [...root.children]) { const c = k.cloneNode(true); if (c.tagName === 'DETAILS') c.removeAttribute('open'); k.replaceWith(c); }   // the taken redraw: every part re-made\n  }\n  /** r6451 (a)";
const NAME_AT = "const nameOf = (r) => (r.kind === 'plain' ? r.label : `${labels.get(r.entry) || entryFallbackName(r.entry)} · ${fieldWord(r.field)}`);";
const VSTATE_AT = 'function vaultState() { entries = null; loading = null; loadSeq++; if (!view) { labels = new Map(); return; } loadEntries(); }';
const VSTATE_543 = 'function vaultState() { if (!view) return; entries = null; loading = null; loadEntries(); }';   // the taken form at 543f77c5a: nothing dropped while no fill is shown — stale-pins: kept (the RED CONTROL's text)
const FAIL_AT = 'if (r && !r.error) { readOk(); answered(r.fill || null); } else readFailed();';
const FAIL_543 = 'if (r && !r.error) { readOk(); answered(r.fill || null); } else answered(null);';   // the taken form at 543f77c5a: a failed read cleared the form
const FAIL_GONE = 'if (r && !r.error) { readOk(); answered(r.fill || null); } else view = null;';   // the taken form at ac297705e: the panel gone without a word, never read again — stale-pins: kept (the RED CONTROL's text)
const GIVEUP_AT = 'const more = readFails <= READ_RETRY_MS.length;';
const FONT_RULE = '.window-fill-panel button, .window-fill-panel select, .window-fill-panel input { font-family: inherit; }';
const VSTATE_TAKEN = 'function vaultState() { }';   // the taken form: the list read once, kept for the panel\'s life
const RESET_AT = "function resetForm() { plainLabel.value = ''; plainValue.value = ''; sel.value = ''; fold.open = false; }";
const CHANGED_AT = "const changedAnswer = (r) => !!r && r.code === 'fill_changed';";
const CHANGED_TAKEN = 'const changedAnswer = () => false;';   // the taken panel: a refused post is a toast, nothing read again, nothing said
const HIDE_AT1 = 'if (formFor !== null && fid !== formFor) { resetForm(); if (!afterRefusal) show(notice, false); }';
const HIDE_AT2 = 'answered(null); show(notice, false); render();';
const RESET_TAKEN = 'function resetForm() { }';   // the taken form: the add form keeps the last fill\'s words
const NAME_TAKEN = "const nameOf = (r) => (r.kind === 'plain' ? r.label : `${fieldWord(r.field)} · ${String(r.entry || '').replace(/^(web-login|totp|secret):/, '')}`);";
// the stand-in hub's made-up world
const LOGIN = 'web-login:https://mail.example.test#me@example.test';
const CONTENTS = [
  { entry: LOGIN, field: 'password', label: 'me@example.test · mail.example.test', kind: 'password' },
  { entry: 'secret:653f1c78e6', field: 'value', label: 'ExampleCAD licence', kind: 'license' },
  { entry: 'totp:mail', field: 'seed', label: 'mail', kind: 'totp' },
];
const ROWS0 = () => [
  { id: 'r1', kind: 'login', entry: LOGIN, field: 'account', label: 'account name', secret: false, shown: 'me@example.test', by: 'agent', state: 'waiting', why: null },
  { id: 'r2', kind: 'login', entry: LOGIN, field: 'secret', label: 'secret word', secret: true, shown: null, by: 'agent', state: 'failed', why: 'vault_locked' },
  { id: 'r3', kind: 'login', entry: LOGIN, field: 'code', label: 'two-step code', secret: true, shown: null, by: 'agent', state: 'typed', why: null },
  { id: 'r4', kind: 'plain', entry: null, field: null, label: 'Server', secret: false, shown: 'imap.example.test', by: 'agent', state: 'waiting', why: null },
];
let rows = ROWS0(), nextRow = 5, vaultSt = 'unlocked', fillOn = true, fillId = 'wf-0a1b2c3d', newN = 0, served = 0, failReads = 0, readsFailed = 0, readsAll = 0, typedPresses = 0;
const viewOf = () => ({ id: fillId, handle: 'da-one', label: 'ExampleMail - Add account', app: 'examplemail', why: `ExampleMail asks for its server, the account, the secret word, then a code (stand-in ${fillId})`, state: 'open', rows });   // the id in the agent's words: the page's fact that a read of THAT fill was drawn
let chrome = null, srv = null;
try {
  const stub = { name: 'stub', setup(b) {
    b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' }));
    b.onResolve({ filter: /vault-unlock\.js$/ }, () => ({ path: 'vu', namespace: 'stub' }));
    b.onLoad({ filter: /^bv$/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' }));
    b.onLoad({ filter: /^vu$/, namespace: 'stub' }, () => ({ contents: 'export const showUnlock = () => { window.__unlocks = (window.__unlocks || 0) + 1; };', loader: 'js' }));
  } };
  const panelAs = (text) => ({ name: 'panel-as', setup(b) { b.onLoad({ filter: /window-fill-panel\.js$/ }, () => ({ contents: text, loader: 'js' })); } });
  const entry = `import { mountFillPanel } from './window-fill-panel.js';
import { t } from './i18n.js';
window.t = t;
window.mountAt = (w, h) => {
  document.body.textContent = '';
  const win = document.createElement('div'); win.className = 'fill-test-win'; win.style.cssText = 'position:absolute;left:8px;top:8px;width:' + w + 'px;height:' + h + 'px;display:flex;flex-direction:column;border:1px solid #444';
  const content = document.createElement('div'); content.className = 'window-content';
  const shell = document.createElement('div'); shell.className = 'picture-shell'; shell.style.cssText = 'display:flex;flex-direction:column;height:100%;background:#000';
  const mount = document.createElement('div'); mount.style.cssText = 'flex:1;min-height:0;position:relative;overflow:hidden;background:#fff'; shell.append(mount);
  content.append(shell); win.append(content); document.body.append(win);
  const live = { mode: () => ({ leased: true, mine: false, mode: 'agent' }), takeOver: async () => { window.__took = (window.__took || 0) + 1; }, handBack: async () => { }, onChange: () => () => { } };
  window.__panel = mountFillPanel(content, 'da-one', live);
  return true;
};
window.ready = true;`;
  fs.mkdirSync(path.join(dir, 'www'), { recursive: true });
  const bundle = async (name, text) => {
    const r = await esbuild.build({ stdin: { contents: entry, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'fill-panel-entry.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'www', name + '.js'), plugins: [stub, ...(text ? [panelAs(text)] : [])], logLevel: 'silent' });
    return r;
  };
  ok(PANEL.includes(REDRAW_AT) && PANEL.includes(NAME_AT) && PANEL.includes(VSTATE_AT) && PANEL.includes(RESET_AT) && PANEL.includes(FAIL_AT) && PANEL.includes(CHANGED_AT) && PANEL.includes(HIDE_AT1) && PANEL.includes(HIDE_AT2) && PANEL.includes(GIVEUP_AT), 'CONTROL setup: the panel holds the nine lines the redraw, naming, vault-state and form controls replace (each found once)');
  await bundle('cure', null);
  await bundle('redraw', PANEL.replace(REDRAW_AT, REDRAW_TAKEN));
  await bundle('rawname', PANEL.replace(NAME_AT, NAME_TAKEN));
  await bundle('novstate', PANEL.replace(VSTATE_AT, VSTATE_TAKEN));
  await bundle('noreset', PANEL.replace(RESET_AT, RESET_TAKEN));
  await bundle('vstate543', PANEL.replace(VSTATE_AT, VSTATE_543));
  await bundle('fail543', PANEL.replace(FAIL_AT, FAIL_543));
  await bundle('failgone', PANEL.replace(FAIL_AT, FAIL_GONE));
  await bundle('nogiveup', PANEL.replace(GIVEUP_AT, 'const more = true;'));   // tries for ever, never its own «Read again»
  await bundle('nochanged', PANEL.replace(CHANGED_AT, CHANGED_TAKEN));
  await bundle('nohide', PANEL.replace(HIDE_AT1, 'if (formFor !== null && fid !== formFor) resetForm();').replace(HIDE_AT2, 'answered(null); render();'));   // the eighth's first form: the line hidden by a later press alone (stale-pins: kept — a red control)
  fs.writeFileSync(path.join(dir, 'www/cure.css'), CSS);
  ok(ROW_RULE.test(CSS) && ROOM_RULES.test(CSS) && CSS.includes(FONT_RULE), 'CONTROL setup: the stylesheet holds the row rule, the panel\'s room rules and its font rule the controls take out');
  fs.writeFileSync(path.join(dir, 'www/rowrule.css'), CSS.replace(ROW_RULE, SHIPPED_ROW_RULE));
  fs.writeFileSync(path.join(dir, 'www/noroom.css'), CSS.replace(ROOM_RULES, ''));
  fs.writeFileSync(path.join(dir, 'www/nofont.css'), CSS.replace(FONT_RULE, ''));
  const JS_OF = { cure: 'cure', rowrule: 'cure', noroom: 'cure', redraw: 'redraw', rawname: 'rawname', novstate: 'novstate', noreset: 'noreset', vstate543: 'vstate543', fail543: 'fail543', nochanged: 'nochanged', nohide: 'nohide', failgone: 'failgone', nogiveup: 'nogiveup', nofont: 'cure' };
  const CSS_OF = { cure: 'cure', rowrule: 'rowrule', noroom: 'noroom', redraw: 'cure', rawname: 'cure', novstate: 'cure', noreset: 'cure', vstate543: 'cure', fail543: 'cure', nochanged: 'cure', nohide: 'cure', failgone: 'cure', nogiveup: 'cure', nofont: 'nofont' };
  const html = (variant, lang) => `<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="/${CSS_OF[variant]}.css"><style>body{background:var(--bg-window);margin:0}</style></head><body>
<script>localStorage.setItem("vibespace.lang", ${JSON.stringify(lang)})</` + `script><script src="/${JS_OF[variant]}.js"></` + `script></body></html>`;
  const body = (q) => new Promise((r) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { try { r(JSON.parse(b || '{}')); } catch { r({}); } }); });
  const json = (r, o) => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x');
    const m = /^\/page\/(cure|rowrule|noroom|redraw|rawname|novstate|noreset|vstate543|fail543|nochanged|nohide|failgone|nogiveup|nofont)\/(en|zh)$/.exec(u.pathname);
    if (m) { rows = ROWS0(); nextRow = 5; vaultSt = 'unlocked'; fillOn = true; fillId = 'wf-0a1b2c3d'; newN = 0; served = 0; failReads = 0; readsFailed = 0; readsAll = 0; typedPresses = 0; r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html(m[1], m[2])); return; }
    if (u.pathname === '/ctl/fill/fail') { failReads = Number(u.searchParams.get('n')) || 1; readsFailed = 0; readsAll = 0; return json(r, { ok: true }); }   // the NEXT n reads of the fill fail (no answer); the counts start again
    if (u.pathname === '/ctl/reads') return json(r, { failed: readsFailed, all: readsAll });   // the fill's reads since the last «fail» (a fact to wait on)
    const ctl = /^\/ctl\/(vault|fill)\/(locked|unlocked|end|new)$/.exec(u.pathname);   // the stand-in hub's own switches (the leg's placed scene)
    if (u.pathname === '/ctl/served') return json(r, { n: served });
    if (u.pathname === '/ctl/typed') return json(r, { n: typedPresses });   // how many presses the hub TYPED
    // r6462: the stand-in judges a person's post as the engine does — the fill it names must be the one open, else fill_changed
    const changed = (op) => !op || op.fill !== fillId;
    const refuseChanged = () => { r.writeHead(409, { 'content-type': 'application/json' }); r.end(JSON.stringify(fillOn ? { error: 'the rows changed (stand-in)', code: 'fill_changed' } : { error: 'this fill has ended (stand-in)', code: 'fill_done' })); };   // no fill open: the road's own refusal, as the engine answers
    if (u.pathname === '/api/desktop/apps/da-one/fill/press' && q.method === 'POST') { const op = await body(q); if (changed(op)) return refuseChanged(); typedPresses++; rows = rows.map((x) => (x.id === op.row ? { ...x, state: 'typed' } : x)); return json(r, { ok: true, fill: viewOf(), result: { state: 'typed', code: null } }); }
    if (u.pathname === '/api/desktop/apps/da-one/fill/done' && q.method === 'POST') { const op = await body(q); if (changed(op)) return refuseChanged(); fillOn = false; return json(r, { ok: true, how: 'done', typed: typedPresses }); }   // how many contents answers have LANDED (a fact to wait on)
    if (ctl) { if (ctl[1] === 'vault') vaultSt = ctl[2]; else if (ctl[2] === 'end') fillOn = false; else { fillOn = true; fillId = `wf-9e8d7c${(0x6b + newN++).toString(16)}`; rows = ROWS0(); } return json(r, { ok: true, id: fillId }); }   // each new fill its own id (B, C, D …)
    if (u.pathname === '/api/desktop/apps/da-one/fill' && q.method === 'GET' && failReads > 0) { failReads--; readsFailed++; readsAll++; r.writeHead(502, { 'content-type': 'text/plain' }); r.end('bad gateway (test)'); return; }
    if (u.pathname === '/api/desktop/apps/da-one/fill' && q.method === 'GET') { readsAll++; return json(r, { ok: true, fill: fillOn ? viewOf() : null }); }
    if (u.pathname === '/api/vault/contents/read') { await sleep(150); served++; return json(r, vaultSt === 'unlocked' ? { ok: true, state: 'unlocked', rows: CONTENTS } : { ok: true, state: vaultSt, stores: [], rows: [] }); }   // the entries arrive AFTER the fold opened (the redraw the taken panel lost it to)
    if (u.pathname === '/api/desktop/apps/da-one/fill/rows' && q.method === 'POST') {
      const op = await body(q);
      if (changed(op)) return refuseChanged();
      if (op.op === 'add' && op.spec) {
        const cut = op.spec.lastIndexOf('/'), entry = op.spec.slice(0, cut), field = op.spec.slice(cut + 1), kind = entry.split(':')[0] === 'secret' ? 'secret' : entry.startsWith('totp:') ? 'code' : 'login';
        rows = [...rows, { id: 'r' + nextRow++, kind, entry, field, label: field, secret: field !== 'account', shown: null, by: 'person', state: 'waiting', why: null }];
      } else if (op.op === 'add' && op.plain) rows = [...rows, { id: 'r' + nextRow++, kind: 'plain', entry: null, field: null, label: op.plain.label, secret: false, shown: op.plain.value, by: 'person', state: 'waiting', why: null }];
      else if (op.op === 'up' || op.op === 'down') { const i = rows.findIndex((x) => x.id === op.row), j = op.op === 'up' ? i - 1 : i + 1; if (i >= 0 && j >= 0 && j < rows.length) { const c = rows.slice(); [c[i], c[j]] = [c[j], c[i]]; rows = c; } }
      else if (op.op === 'remove') rows = rows.filter((x) => x.id !== op.row);
      return json(r, { ok: true, fill: viewOf() });
    }
    const f = path.join(dir, 'www', path.basename(u.pathname)); if (fs.statSync(f, { throwIfNoEntry: false })?.isFile()) {   // (a file alone: whoever asks for «/» on a busy runner gets a 404, and the suite goes on, r20221)
      r.writeHead(200, { 'content-type': f.endsWith('.css') ? 'text/css' : 'text/javascript' }); r.end(fs.readFileSync(f)); return; }
    r.writeHead(404); r.end();
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const ORIGIN = 'http://127.0.0.1:' + srv.address().port;
  const home = path.join(dir, 'home'); fs.mkdirSync(home, { recursive: true });
  const env = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: home };   // B-1279 second slice (主开发 r10926, lane lg-vault-file): through the one scrub (the displays and the session's bus dropped there), its HOME set after
  const port = await freePort();
  chrome = launchChrome(CHROME, [...CHROME_QUIET, '--headless=new', '--remote-debugging-port=' + port, '--no-first-run', '--disable-gpu', '--password-store=basic', '--user-data-dir=' + path.join(home, 'p'), 'about:blank'], { stdio: 'ignore', env });
  const tgt = await waitPageTarget(port, { polls: 80, everyMs: 200, deadlineMs: 16000, child: chrome });
  if (!tgt) throw new Error('chrome never came up: ' + waitPageTarget.lastSeen + ' (a 16 s deadline, asked every 200 ms)');
  const sock = new WS(tgt.webSocketDebuggerUrl); await new Promise((r, j) => { sock.on('open', r); sock.on('error', j); });
  let seq = 0; const pend = new Map(), errors = [];
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
  const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
  const until = async (expr, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await ev(expr).catch(() => false)) return true; await sleep(50); } return false; };
  const open = async (variant, lang, w, h, { labels = true } = {}) => {
    await cdp('Page.navigate', { url: `${ORIGIN}/page/${variant}/${lang}` });
    await until('window.ready === true');
    await ev(`window.mountAt(${w}, ${h})`);
    return until("!!document.querySelector('.window-fill-panel') && document.querySelector('.window-fill-panel').style.display !== 'none' && document.querySelectorAll('.window-fill-row').length >= 4" + (labels ? " && document.querySelector('.window-fill-entry').options.length > 1" : ''), 6000);   // (labels: the Vault's contents came)
  };
  const shoot = async (name) => { const s = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG, name), Buffer.from(s.data, 'base64')); };
  // (1) + (2): the rows' names and the two rectangles
  const LOOK = `(() => { const R = (e) => e.getBoundingClientRect(); const cross = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
    const panel = document.querySelector('.window-fill-panel'), shell = document.querySelector('.picture-shell'), win = document.querySelector('.fill-test-win');
    const ctx = document.createElement('canvas').getContext('2d');
    const names = [...document.querySelectorAll('.window-fill-row')].map((li) => { const n = li.querySelector('.window-fill-name'), cs = getComputedStyle(n); ctx.font = cs.font; const zero = ctx.measureText('0').width; const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2; const b = R(n); return { text: n.textContent, width: Math.round(b.width), chars: Math.floor(b.width / zero), lines: Math.round(b.height / lh) }; });
    const p = R(panel), s = R(shell), w = R(win);
    return { names, overlap: Math.round(cross(p, s)), side: panel.parentElement.classList.contains('fill-side'), below: panel.parentElement.classList.contains('fill-below'), panelW: Math.round(p.width), panelH: Math.round(p.height), shellW: Math.round(s.width), shellH: Math.round(s.height), winW: Math.round(w.width), winH: Math.round(w.height) }; })()`;
  const looks = {};
  for (const variant of ['cure', 'rowrule', 'noroom']) for (const [tag, w, h] of [['wide', 1000, 640], ['narrowest-side', 760, 600], ['below', 600, 640]]) {
    const up = await open(variant, 'en', w, h);
    looks[`${variant}/${tag}`] = { up, ...(await ev(LOOK)) };
    if (variant === 'cure') await shoot(`${variant}-${tag}.png`);
  }
  const namesFine = (l) => l.up && l.names.length === 4 && l.names.every((n) => n.chars >= 24 && n.lines <= 2);
  const roomFine = (l) => l.up && l.overlap === 0 && (l.side ? l.shellW >= l.winW / 2 : l.below && l.shellH >= l.winH * 0.4);
  for (const tag of ['wide', 'narrowest-side', 'below']) {
    const l = looks[`cure/${tag}`];
    ok(namesFine(l) && l.names[0].text === 'me@example.test · mail.example.test · account name' && l.names[3].text === 'Server', `(1) ${tag}: every row is NAMED as the Vault window names its entry, then its field («${l.names[0] && l.names[0].text}»), its box ≥ 24 characters wide on ≤ 2 lines — ${l.names.map((n) => `${n.chars} ch / ${n.lines} line(s)`).join(', ')}`, l.names);
    ok(roomFine(l), `(2) ${tag}: the panel takes its OWN room ${l.side ? 'beside' : 'below'} the live view — the rectangles share ${l.overlap} px²; the picture keeps ${l.side ? `${l.shellW} of ${l.winW} px wide` : `${l.shellH} of ${l.winH} px high`} (panel ${l.panelW} × ${l.panelH})`, l);
  }
  ok(looks['cure/narrowest-side'].side && looks['cure/narrowest-side'].panelW === 300 && looks['cure/below'].below, 'the room: beside the view at 760 px (the narrowest side panel, 300 px), below it at 600 px', { side: looks['cure/narrowest-side'].panelW, below: looks['cure/below'].below });
  ok(['wide', 'narrowest-side'].some((tag) => !namesFine(looks[`rowrule/${tag}`])), 'RED CONTROL (1): the row rule as ae0509635 shipped it (a grid of 7 columns) collapses a name under 24 characters or past 2 lines', ['wide', 'narrowest-side'].map((tag) => looks[`rowrule/${tag}`].names.map((n) => `${n.chars} ch / ${n.lines}`)));
  ok(['wide', 'narrowest-side', 'below'].every((tag) => looks[`noroom/${tag}`].overlap > 0), 'RED CONTROL (2): without the panel\'s room it lies over the live view again', ['wide', 'narrowest-side', 'below'].map((tag) => looks[`noroom/${tag}`].overlap));
  // (3) the fold and a half-typed plain row through every redraw
  const FOLD = async (variant) => {
    const up = await open(variant, 'en', 1000, 640, { labels: false });   // the fold is opened while the Vault's contents are still on their way (150 ms)
    await ev("(() => { const f = document.querySelector('.window-fill-add'); f.querySelector('summary').click(); const l = document.querySelector('.window-fill-plain-label'), v = document.querySelector('.window-fill-plain-value'); l.value = 'Tenant'; v.value = 'acme-half'; l.__mark = 1; v.__mark = 1; return true; })()");
    await until("document.querySelector('.window-fill-entry').options.length > 4", 4000);   // the entries arrived: the panel redrew
    await ev('window.__panel.refresh()');
    await ev("(() => { const ups = [...document.querySelectorAll('.window-fill-row')][1].querySelectorAll('.window-fill-icon')[0]; ups.click(); return true; })()");
    await sleep(300);
    return { up, ...(await ev("(() => { const f = document.querySelector('.window-fill-add'), l = document.querySelector('.window-fill-plain-label'), v = document.querySelector('.window-fill-plain-value'); return { open: !!(f && f.open), label: l && l.value, value: v && v.value, same: !!(l && l.__mark && v && v.__mark) }; })()")) };
  };
  const fc = await FOLD('cure'), fr = await FOLD('redraw');
  ok(fc.up && fc.open && fc.label === 'Tenant' && fc.value === 'acme-half' && fc.same, '(3) the «+ Add a row» fold stays open while the entries load and through a refresh and a row moved; the half-typed plain row keeps its words in its very inputs', fc);
  ok(!(fr.open && fr.label === 'Tenant' && fr.value === 'acme-half'), 'RED CONTROL (3): the taken redraw (every part re-made) closes the fold or loses the half-typed row', fr);
  // (4) a row the person adds from the picker is named as the picker named it
  const ADD = async (variant) => {
    const up = await open(variant, 'en', 1000, 640);
    const pick = await ev("(() => { const f = document.querySelector('.window-fill-add'); f.open = true; const s = document.querySelector('.window-fill-entry'); const o = [...s.options].find((x) => x.value === 'secret:653f1c78e6/value'); s.value = o.value; document.querySelector('.window-fill-add-entry').click(); return o.textContent; })()");
    await until("document.querySelectorAll('.window-fill-row').length === 5", 4000);
    return { up, pick, name: await ev("(() => { const r = [...document.querySelectorAll('.window-fill-row')]; return r.length === 5 ? r[4].querySelector('.window-fill-name').textContent : null; })()") };
  };
  const ac = await ADD('cure'), ar = await ADD('rawname');
  ok(ac.up && ac.pick === 'ExampleCAD licence · value' && ac.name === ac.pick, `(4) the row the person added is named as the picker named it: «${ac.name}»`, ac);
  ok(ar.name !== ar.pick, `RED CONTROL (4): the taken naming draws the entry's id («${ar.name}»), not the picker's label`, ar);
  // (6a) r6451: opened while the vault is LOCKED (an empty picker), then unlocked by another road — the window hands the page's
  // vault-state broadcast to the panel, which reads its entries again
  const VST = async (variant) => {
    await cdp('Page.navigate', { url: `${ORIGIN}/page/${variant}/en` }); await until('window.ready === true');
    await ev("fetch('/ctl/vault/locked').then(() => true)");
    await ev('window.mountAt(1000, 640)');
    await until("document.querySelectorAll('.window-fill-row').length >= 4");
    await until("fetch('/ctl/served').then((x) => x.json()).then((j) => j.n >= 1)", 3000); await until('true');   // the contents' answer (locked, empty) has landed — then one more turn for the panel to draw it
    const before = await ev("document.querySelector('.window-fill-entry').options.length");
    await ev("fetch('/ctl/vault/unlocked').then(() => { window.__panel.vaultState('unlocked'); return true; })");
    await until("document.querySelector('.window-fill-entry').options.length > 1", 3000);
    return { before, after: await ev("document.querySelector('.window-fill-entry').options.length"), licence: await ev("[...document.querySelector('.window-fill-entry').options].some((o) => o.textContent === 'ExampleCAD licence · value')") };
  };
  const vs = await VST('cure'), vsr = await VST('novstate');
  ok(vs.before === 1 && vs.after === 6 && vs.licence === true, `(6a) r6451: opened while the vault is locked (picker ${vs.before} option), unlocked by another road — the panel reads its entries again (${vs.after} options, «ExampleCAD licence · value»)`, vs);
  ok(vsr.after === 1, 'RED CONTROL (6a): a panel that reads its list once keeps the empty picker after the unlock', vsr);
  // (6b) r6451: a fill that ends takes the add form's words with it — the next fill's panel finds it empty and folded
  const RST = async (variant) => {
    const up = await open(variant, 'en', 1000, 640);
    await ev("(() => { document.querySelector('.window-fill-add summary').click(); document.querySelector('.window-fill-plain-label').value = 'Tenant'; document.querySelector('.window-fill-plain-value').value = 'acme-half'; return true; })()");
    await ev("fetch('/ctl/fill/end').then(() => window.__panel.refresh()).then(() => true)");
    const hidden = await ev("document.querySelector('.window-fill-panel').style.display === 'none'");
    await ev("fetch('/ctl/fill/new').then(() => window.__panel.refresh()).then(() => true)");
    await until("document.querySelector('.window-fill-panel').style.display !== 'none'", 3000);
    return { up, hidden, ...(await ev("(() => ({ open: document.querySelector('.window-fill-add').open, label: document.querySelector('.window-fill-plain-label').value, value: document.querySelector('.window-fill-plain-value').value }))()")) };
  };
  const rs = await RST('cure'), rsr = await RST('noreset');
  ok(rs.up && rs.hidden && rs.open === false && rs.label === '' && rs.value === '', '(6b) r6451: the fill ended (the panel hid) and the next one opened — its add form is empty and folded (the last fill\'s half-typed row gone)', rs);
  ok(rsr.label === 'Tenant' || rsr.value === 'acme-half', 'RED CONTROL (6b): a panel that keeps the add form shows the last fill\'s half-typed words to the next one', rsr);
  // (6a2) r6457: a fill asked while the vault is LOCKED, closed; the vault unlocked elsewhere while NO fill is shown; a second fill
  // on the same window — its picker has the names (the change dropped the list, the next fill read it)
  const V2 = async (variant) => {
    await cdp('Page.navigate', { url: `${ORIGIN}/page/${variant}/en` }); await until('window.ready === true');
    await ev("fetch('/ctl/vault/locked').then(() => true)");
    await ev('window.mountAt(1000, 640)');
    await until("fetch('/ctl/served').then((x) => x.json()).then((j) => j.n >= 1)", 3000); await until('true');
    await ev("fetch('/ctl/fill/end').then(() => window.__panel.refresh()).then(() => true)");
    const hidden = await ev("document.querySelector('.window-fill-panel').style.display === 'none'");
    await ev("fetch('/ctl/vault/unlocked').then(() => { window.__panel.vaultState('unlocked'); return true; })");
    await ev("fetch('/ctl/fill/new').then(() => window.__panel.refresh()).then(() => true)");
    await until("document.querySelector('.window-fill-entry').options.length > 1", 3000);
    return { hidden, options: await ev("document.querySelector('.window-fill-entry').options.length") };
  };
  const v2 = await V2('cure'), v2r = await V2('vstate543');
  ok(v2.hidden === true && v2.options === 6, `(6a2) r6457: a locked fill closed, the vault unlocked while NO fill was shown, a second fill — its picker has the names (${v2.options} options)`, v2);
  ok(v2r.options === 1, 'RED CONTROL (6a2): 543f77c5a\'s vaultState (nothing dropped while no fill is shown) leaves the second fill an empty picker', v2r);
  // (6b2) r6457 / r6487 (1): a read of the fill that FAILS in the middle of typing — the panel STAYS with its rows, says in one
  // line that it could not read them and reads again by itself (its first try): the line goes; the words and the fold are there
  const HALF = "(() => { document.querySelector('.window-fill-add summary').click(); document.querySelector('.window-fill-plain-label').value = 'Tenant'; document.querySelector('.window-fill-plain-value').value = 'acme-half'; return true; })()";
  const READ_SAID = "(() => { const l = document.querySelector('.window-fill-read'); return l && l.style.display !== 'none' ? l.textContent : ''; })()";
  const READS = "fetch('/ctl/reads').then((x) => x.json())";
  const WORDS = "(() => ({ open: document.querySelector('.window-fill-add').open, label: document.querySelector('.window-fill-plain-label').value, value: document.querySelector('.window-fill-plain-value').value }))()";
  const PANEL_ON = "document.querySelector('.window-fill-panel').style.display !== 'none'";
  const F2 = async (variant) => {
    const up = await open(variant, 'en', 1000, 640);
    await ev(HALF);
    await ev("fetch('/ctl/fill/fail?n=1').then(() => window.__panel.refresh()).then(() => true)");
    const stays = await ev(PANEL_ON), said = await ev(READ_SAID);
    // its own next read is a fact at the stand-in (the 2nd read since the failure), then its answer drawn: the line gone
    const back = said ? (await until(`${READS}.then((j) => j.all >= 2)`, 4000)) && (await until(`${READ_SAID} === ''`, 2000)) : false;
    await ev('window.__panel.refresh().then(() => true)');   // a taken form that hid the panel shows it again (the cure: one more read, nothing changes)
    await until(PANEL_ON, 3000);
    return { up, stays, said, back, ...(await ev(WORDS)) };
  };
  const f2 = await F2('cure'), f2r = await F2('fail543'), f2g = await F2('failgone');
  ok(f2.up && f2.stays === true && /Could not read the rows — reading again/.test(f2.said) && f2.back === true && f2.open === true && f2.label === 'Tenant' && f2.value === 'acme-half', `(6b2) r6487 (1): a read of the fill that FAILED mid-typing kept the panel and its rows and said «${f2.said}»; the panel read again by itself and the line went — the half-typed words and the open fold were there throughout`, f2);
  ok(f2r.label === '' && f2r.value === '', 'RED CONTROL (6b2): 543f77c5a\'s form (a failed read taken as «the fill is gone») wiped the half-typed row', f2r);
  ok(f2g.stays === false && f2g.said === '', 'RED CONTROL (6b2, r6487 (1)): ac297705e\'s panel is gone on one failed read without a word', f2g);
  // (6b3) r6487 (1): the read and its three tries all fail — the line offers the panel's own «Read again»; one press reads the rows
  // (the link is back): the line goes, the words stay. Judged by the stand-in's count of reads, never by waiting for nothing
  const F3 = async (variant) => {
    const up = await open(variant, 'en', 1000, 640);
    await ev(HALF);
    await ev("fetch('/ctl/fill/fail?n=4').then(() => window.__panel.refresh()).then(() => true)");
    const spent = await until(`${READS}.then((j) => j.failed >= 4)`, 12000);
    // the fourth failure drawn: its own button offered (the cure) — or a fifth read already made by itself (a panel that never gives up)
    await until(`(async () => { const b = document.querySelector('.window-fill-read-btn'); if (b && b.style.display !== 'none') return true; return (await ${READS}).all >= 5; })()`, 3000);
    const offered = await ev("(() => { const b = document.querySelector('.window-fill-read-btn'); return !!b && b.style.display !== 'none'; })()");
    const said = await ev(READ_SAID), stays = await ev(PANEL_ON), reads = await ev(READS);
    let back = false;
    if (offered) { await ev("(() => { document.querySelector('.window-fill-read-btn').click(); return true; })()"); back = (await until(`${READS}.then((j) => j.all >= 5)`, 3000)) && (await until(`${READ_SAID} === ''`, 2000)); }
    return { up, spent, offered, said, stays, reads, back, ...(await ev(WORDS)) };
  };
  const f3 = await F3('cure'), f3r = await F3('nogiveup');
  ok(f3.up && f3.spent && f3.offered && f3.stays && /check the connection/.test(f3.said) && f3.reads.failed === 4 && f3.reads.all === 4 && f3.back === true && f3.label === 'Tenant' && f3.value === 'acme-half', `(6b3) r6487 (1): the read and its three tries failed (4 reads, none by a press) — the panel stayed and said «${f3.said}» with its own «Read again»; one press read the rows, the line went, the words stayed`, f3);
  ok(f3r.offered === false && f3r.reads.all >= 5, 'RED CONTROL (6b3): a panel that tries for ever never offers its own «Read again» (it read a fifth time by itself)', f3r);
  // (9) r6487 (3): every control of the panel wears the app's own font — never the browser's own button font
  const FONT = async (variant) => {
    await open(variant, 'en', 1000, 640);
    return ev("(() => { const want = getComputedStyle(document.querySelector('.window-fill-panel')).fontFamily; const all = [...document.querySelectorAll('.window-fill-panel button, .window-fill-panel select, .window-fill-panel input')]; return { want, n: all.length, odd: all.map((e) => [e.className || e.tagName, getComputedStyle(e).fontFamily]).filter(([, f]) => f !== want) }; })()");
  };
  const fo = await FONT('cure'), fon = await FONT('nofont');
  ok(fo.n >= 8 && fo.odd.length === 0, `(9) r6487 (3): every control of the panel — its buttons, the picker and the plain-row boxes (${fo.n}) — wears the app's own font`, fo);
  ok(fon.odd.length > 0, 'RED CONTROL (9): the stylesheet without the panel\'s font rule leaves its controls in the browser\'s own font', fon.odd.slice(0, 3));
  // (7) r6462: the agent swapped fill A for B on the window and the page's read has not landed; the person presses A's r1
  const SWAP = async (variant, whole = true) => {
    const up = await open(variant, 'en', 1000, 640);
    const shows = (id) => `document.querySelector('.window-fill-claim').textContent.includes('${id}')`;   // the read that answered fill <id> is drawn (a fact)
    const lineOn = "!!document.querySelector('.window-fill-notice') && document.querySelector('.window-fill-notice').style.display !== 'none'";
    const typedN = "fetch('/ctl/typed').then((x) => x.json()).then((j) => j.n)", ask = "fetch('/ctl/fill/new').then((x) => x.json()).then((j) => j.id)";
    const pressFirst = "(() => { document.querySelectorAll('.window-fill-row .window-fill-press')[0].click(); return true; })()";
    const B = await ev(ask);   // B is open now — the panel still shows A (no read yet)
    await ev(pressFirst);
    await until(shows(B), 3000);   // refused, read again: B drawn
    const typed1 = await ev(typedN), line = await ev("(document.querySelector('.window-fill-notice') || {}).textContent || ''"), shown = await ev(lineOn);
    if (!whole) return { up, typed1, line, shown };
    // r6467 (a): the agent asks C before any press — the read that answers C is not the refusal's own: the line goes
    const C = await ev(ask);
    await ev('window.__panel.refresh().then(() => true)');
    const drawnC = await until(shows(C), 3000), overC = await ev(lineOn);
    await ev(pressFirst);   // its next press names C
    await until("fetch('/ctl/typed').then((x) => x.json()).then((j) => j.n === 1)", 3000);
    const typed2 = await ev(typedN);
    // a refusal again (D asked while the panel shows C): its own read keeps the line; then a Done that went through (it names D) hides it
    const D = await ev(ask);
    await ev(pressFirst);
    const drawnD = await until(shows(D), 3000), overD = await ev(lineOn);
    await ev("(() => { document.querySelector('.window-fill-done').click(); return true; })()");
    await until("document.querySelector('.window-fill-panel').style.display === 'none'", 3000);
    const afterDone = await ev(lineOn);
    return { up, ids: [B, C, D], typed1, line, shown, drawnC, overC, typed2, drawnD, overD, afterDone };
  };
  const sw = await SWAP('cure'), swr = await SWAP('nochanged', false);
  ok(sw.up && new Set(sw.ids).size === 3 && sw.typed1 === 0 && sw.shown === true && /nothing was done/.test(sw.line) && sw.drawnC && sw.overC === false && sw.typed2 === 1 && sw.drawnD && sw.overD === true && sw.afterDone === false, `(7) r6462 / r6467 (a): a press on fill A after the swap typed NOTHING (the hub refused it), the panel read B and said «${sw.line}»; the agent asked C before any press — the read of C hid the line; the next press named C and typed; a refusal again (D) kept the line over its own read, and the Done that went through hid it`, sw);
  ok(swr.shown === false, 'RED CONTROL (7): a panel that takes the refusal as a mere error never says the rows changed and that nothing was done (a toast of the hub\'s words at most)', swr);
  const swh = await SWAP('nohide');
  ok(swh.overC === true && swh.afterDone === true, 'RED CONTROL (7, r6467 (a)): a panel whose line is hidden only by a later press keeps «the rows changed» over the read of another fill and after a Done', swh);
  // (5) zh: the panel's own words, the vault's word, the typed row, the card's sentence
  const zhUp = await open('cure', 'zh', 1000, 640);
  await shoot('cure-zh.png');
  const zh = await ev(`(() => { const own = [...document.querySelectorAll('.window-fill-head b, .window-fill-take-why, .window-fill-take-btn, .window-fill-warn, .window-fill-add summary, .window-fill-press, .window-fill-done, .window-fill-by, .window-fill-add-btn')].map((e) => e.textContent);
    const ph = [...document.querySelectorAll('.window-fill-plain-label, .window-fill-plain-value')].map((e) => e.placeholder);
    const typed = [...document.querySelectorAll('.window-fill-row.is-typed .window-fill-state')].map((e) => e.textContent);
    const locked = [...document.querySelectorAll('.window-fill-row.is-failed .window-fill-state')].map((e) => e.textContent);
    const card = window.t('Type into «{label}» from the vault? {n} rows proposed', { label: 'ExampleMail - Add account', n: 4 }), card1 = window.t('Type into «{label}» from the vault? 1 row proposed', { label: 'X' });
    return { own: [...own, ...ph], typed, locked, card, card1, head: document.querySelector('.window-fill-head b').textContent }; })()`);
  const english = (s) => /[A-Za-z]{3,}/.test(s.replace(/«[^»]*»/g, '').replace(/\b(?:Agent|VibeSpace)\b/g, ''));   // the app's own terms its zh words keep
  ok(zhUp && zh.own.length >= 12 && zh.own.every((s) => /[一-鿿]/.test(s) && !english(s)), '(5) zh: every word of the panel\'s own is Chinese — no English word in its buttons, lines, tags or placeholders', zh.own.filter((s) => !/[一-鿿]/.test(s) || english(s)));
  ok(/保险库/.test(zh.head) && !/密码库/.test(JSON.stringify(zh)), `(5)/(6) zh: the vault is the app's own word «保险库» («${zh.head}»)`, zh.head);
  ok(zh.typed.length === 1 && zh.typed[0] === '已输入到输入框' && zh.locked.length === 1 && /保险库/.test(zh.locked[0]) && /解锁/.test(zh.locked[0]) && !/待你处理/.test(zh.locked[0]), `(6) zh: a typed row says «${zh.typed[0]}» (never «手动填写»); the locked row says the vault is locked and Unlock… in the dialog that opened — no For-you notice is claimed (r6441 (A)): «${zh.locked[0]}»`, zh);
  ok(/保险库/.test(zh.card) && /ExampleMail - Add account/.test(zh.card) && /4/.test(zh.card) && !english(zh.card.replace('ExampleMail - Add account', '')) && /1/.test(zh.card1) && !english(zh.card1.replace('X', '')), `(5) zh: the For-you card's sentence is said in zh: «${zh.card}» / «${zh.card1}»`, zh);
  ok(errors.length === 0, 'no page exception', errors);
  sock.close();
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
finally {
  try { chrome && chrome.kill('SIGKILL'); } catch { }
  try { srv && srv.close(); } catch { }
  await sleep(200);
  fs.rmSync(dir, { recursive: true, force: true });
}
report();
