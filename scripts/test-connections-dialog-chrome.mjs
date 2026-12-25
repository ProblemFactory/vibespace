#!/usr/bin/env node
// test-connections-dialog-chrome — row B-2565 «Connections», unit U4 «the grant a person sets, and the record» and its FOLLOW (lane
// bl-windows, 主开发 r10857 / r10989): THE CONNECTIONS DIALOG AS DRAWN, in a real Chrome over a throwaway hub on a plain copy of THIS
// working tree. A CAMERA SUITE: its pictures are for the coordinator's own look; every law it shows is pinned WITH ITS RED in the fast
// scripts/test-connections-record.mjs, and its legs here read the page as a person sees it. THE SEED (the scene's own plant, said here):
// two declared connections in the tree's data folder before the hub starts — «Standin gate», read signed out, with ONE name a hand-out
// held back (STANDIN_DB_URL), and «Standin tool», read signed in — and a record of use: ONE old `used` line of the gate, then 250 newer
// lines of the tool (made-up names, a made-up host, conversations not running). Scenes ③ and ④ plant a FOLDER in a file's place (the
// grants file, the record file) and take it away after.
//   ① THE LIST, A QUIET ROW BESIDE A BUSY ONE (r10989 MUST 2) — the gate keeps its last use and its line under the tool's 250 newer
//      lines; the chips in words; the held-back name; «No conversation may use it yet.» once the grants mirror is in — PICTURE
//      u4f-1-quiet-busy
//   ② THE FORM — one field refused, said BESIDE it in the model's words (a plain name of VibeSpace's own)
//   ③ A GRANT SAVE REFUSED (r10989 MUST 1, r11052 T3) — the grants file cannot be written: «Who may use it» says the grants store's own
//      words («Not saved: nothing changed. Press Save again.») in its own line, NO toast beside it — PICTURE u4f-2-grant-refused
//   ④ THE RECORD NOT READ (r10989 MUST 3) — every row says so, never «no run» — PICTURE u4f-3-record-unread
//   ⑤ ANOTHER DEVICE'S CHANGES (r10989 S5) — a declare, a grant and a record line redraw the open dialog; a form a person is typing
//      in is left as it is
//   ⑥ THE GRANTS MIRROR's START FAILS (r11052 THE MUST) — CDP's Fetch domain fails /api/sync/grants once: a standing grant's row says
//      «could not be read», no «Choose…»; the next refresh asks the start again and the grant shows
//   ⑥b A FORM LEFT OPEN WHILE ANOTHER DEVICE TAKES A RIGHT AWAY (row B-708a) — the Save is not written, the form reads again: what was
//      taken away is not in it, what the person ticked is, «Now: …» beside it; the next Save is over that — PICTURE u4f-4-changed-elsewhere
//   ⑦ THE SWITCH GOING OFF WHILE THE DIALOG IS OPEN (r10989 S4) — it redraws: the rows as they stand, its sentence, no Declare, no
//      row press, no «Choose…»; the held-back note puts the value first
// THE DOORS: the hub boots through scripts/hub-boot.mjs (ONE minted root, §57c), the browser through scripts/cdp-page-target.mjs
// (§47h), the tree's client built as the product builds its own (scripts/client-bundle.mjs); a person's press through THE still door
// (scripts/scratch.mjs stillPresser — test-still-press's law). Pictures with the kit's shots flag (VS_UI_SHOTS_DIR). Requires
// google-chrome (SKIP without).
// Run: node scripts/test-connections-dialog-chrome.mjs
import { freePort, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser, scratchDir as scrubTmpOf } from './scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { armWatchdog } from './suite-watchdog.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE SUITES' ONE HUB BOOT (§57c)
import { startChrome } from './cdp-page-target.mjs';   // §47h THE BROWSER DOOR
import { buildClientBundleApi } from './client-bundle.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's browser start
import { checker } from './lib/check.mjs';
import { overWhatStands } from './grain-base.mjs';
import * as FX from './fixtures/connection-standin.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VNC_ENV = await vncEnv();
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-connections-dialog-chrome') : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const ROOT = mintRoot('conn-dialog');
const chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
const SCRUB_TMP = scrubTmpOf('stmp-connections-dialog-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // the start's own temp folder (B-1279's second law)
const PENDS = new Map();
armWatchdog({ capMs: 300e3, exit: (code) => process.exit(code), pending: () => [...PENDS.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`) });

// ── THE TREE and THE SEED ──
const wt = path.join(ROOT, 'head');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
await buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') });
const NOW = Date.now();
const SEED = { v: 1, syncVersion: 1, connections: [
  { id: 'cn-0a0a0a0a0a01', ...FX.decl('Standin gate', 'vs-standin-gate'), env: ['STANDIN_PROFILE', 'STANDIN_DB_URL'], lastReading: { signedIn: false, expiresAt: null, account: null, asOf: NOW - 60e3 }, waiters: [],
    heldBack: [{ name: 'STANDIN_DB_URL', why: 'value_reads_as_secret', at: NOW - 120e3 }] },
  { id: 'cn-0a0a0a0a0a02', ...FX.decl('Standin tool', 'vs-standin-tool'), lastReading: { signedIn: true, expiresAt: NOW + 86400e3, account: null, asOf: NOW - 30e3 }, waiters: [], heldBack: [] },
] };
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'connections.json'), JSON.stringify(SEED, null, 1), { mode: 0o600 });
// the record of use: ONE old `used` line of the gate, then 250 newer lines of the tool (r10989 MUST 2's scene) — ids and codes only
const CQ = 'c0ffee00-0000-4000-8000-00000000000a', CB = 'c0ffee00-0000-4000-8000-00000000000b';
const recLine = (o) => JSON.stringify({ id: require('node:crypto').randomBytes(6).toString('hex'), at: o.at, connection: o.connection, conversation: o.conversation, job: null, verdict: o.verdict }) + '\n';
let REC = recLine({ at: NOW - 3600e3, connection: 'cn-0a0a0a0a0a01', conversation: CQ, verdict: 'used' });
for (let i = 0; i < 250; i++) REC += recLine({ at: NOW - 3000e3 + i * 1000, connection: 'cn-0a0a0a0a0a02', conversation: CB, verdict: i % 3 ? 'used' : 'not_granted' });
const RECF = path.join(wt, 'data', 'connection-audit.jsonl');
fs.writeFileSync(RECF, REC, { mode: 0o600 });

const port = await freePort(), home = path.join(ROOT, 'home');
for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(home, d), { recursive: true });
const hub = startHub({ root: ROOT, tree: wt, port, log: 'hub-1', env: { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: '/bin/sh', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
const up = await hub.ready({ ms: 60000 });
ok(up === true, 'the hub (this tree, seeded) answered /api/home', up ? undefined : hub.log().slice(-800));
const origin = `http://127.0.0.1:${port}`;

// ── raw CDP ──
const CDP_PORT = await freePort();
const started = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
  '--disable-background-timer-throttling', `--user-data-dir=${path.join(ROOT, 'chrome')}`, 'about:blank'],
{ suite: 'test-connections-dialog-chrome', polls: 120, everyMs: 250, env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const WebSocket = require('ws');
const target = started.target;
if (!target) { ok(false, 'the browser exposed a CDP page target (the door said what it saw)', 'its line above names what it last saw'); report(); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); PENDS.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown');
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; PENDS.set(id, { method, at: Date.now() }); pend.set(id, (m) => (m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result)));
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch { } await sleep(150); } try { return !!(await evalJs(expr)); } catch { return false; } };
const shot = async (name) => { if (!SHOTS) return; try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(data, 'base64')); } catch { } };
const api = (method, url, body) => evalJs(`(async () => { const r = await fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }); let j = null; try { j = await r.json(); } catch { } return { status: r.status, j }; })()`);
await cdp('Runtime.enable'); await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { if (!localStorage.getItem('vibespace.lang')) localStorage.setItem('vibespace.lang', 'en'); } catch {}" });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const load = async () => {
  await cdp('Page.navigate', { url: origin + '/' });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 30000) return rej(new Error("no app after 30s")); setTimeout(w, 200); })(); })');
  await waitFor(`!document.getElementById('loading-screen')`, 20000); await sleep(700);
};
// a person's press through THE still door: the target still, under its own point, the press's landing read; a press NOT made is said
const stillPress = stillPresser({ evalJs, cdp });
const press = async (expr, why) => {
  const made = await stillPress('JS:' + expr, { touch: false, timeoutMs: 6000 });
  await sleep(250);
  if (made) return true;
  const l = stillPress.last || {};
  ok(false, `the press was made: ${why}`, `${l.verdict}${l.look ? ` (under its point: ${l.look.under})` : ''}${l.landed && !l.landed.ok ? ` — ${l.landed.why}` : ''}`);
  return false;
};
const DLG = `document.querySelector('.connections-dialog')`;
const rowsOf = `[...(${DLG} || document.createElement('i')).querySelectorAll('.connection-row')]`;

const GJ = path.join(wt, 'data', 'grants.json');
/** a folder planted in a file's place (the scene's own plant, said in the header) → its undo: the folder goes, the file comes back */
const plantDir = (f) => { const kept = fs.existsSync(f) ? f + '.kept' : null; if (kept) fs.renameSync(f, kept); fs.mkdirSync(f); return () => { try { fs.rmdirSync(f); } catch { } if (kept) fs.renameSync(kept, f); }; };
const ROW = (label) => `${rowsOf}.find((r) => (r.querySelector('.connection-label') || {}).textContent === ${JSON.stringify(label)})`;
const rowFacts = `(() => { const tx = (r, s) => [...r.querySelectorAll(s)].map((e) => e.textContent.trim());
  return ${rowsOf}.map((r) => ({ label: tx(r, '.connection-label')[0], chip: tx(r, '.connection-chip')[0], lastUsed: tx(r, '.connection-last-used'), held: tx(r, '.connection-held'), heldDo: tx(r, '.connection-held-do'),
    who: tx(r, '.connection-who-words')[0], choose: r.querySelectorAll('.connection-who-choose').length, acts: tx(r, '.connection-acts button'),
    recTitle: tx(r, '.connection-record-title')[0], lines: tx(r, '.connection-record-line'), none: tx(r, '.connection-record-none'), unread: tx(r, '.connection-record-unread') })); })()`;
/** open the dialog and wait for its rows with the grants mirror IN (until then a row says «not read yet», never «nobody») */
const openDlg = async () => { await evalJs('(() => { app._openConnections(); return true; })()'); return waitFor(`${rowsOf}.length >= 2 && ${rowsOf}.every((r) => !/not read yet/.test((r.querySelector('.connection-who-words') || {}).textContent || ''))`, 15000); };

try {
  await load();
  const sw = await api('PATCH', '/api/settings', { 'connections.cliLogins': true });
  ok(!!sw && sw.status === 200, 'the Connections switch is turned on through the page', sw);

  // ① THE LIST — a quiet row beside a busy one
  const drawn = await openDlg();
  const L = await evalJs(rowFacts);
  const gate = (L || []).find((r) => r.label === 'Standin gate'), tool = (L || []).find((r) => r.label === 'Standin tool');
  ok(drawn && !!gate && !!tool && /^Signed out/.test(gate.chip) && /^Signed in/.test(tool.chip) && /expires/.test(tool.chip), '① two rows, each with its state chip in words (signed out; signed in, its expiry)', L);
  ok(!!gate && gate.lastUsed.length === 1 && /^Last used /.test(gate.lastUsed[0]) && gate.lines.length === 1 && gate.none.length === 0 && !!tool && tool.lines.length === 5 && /^Last used /.test(tool.lastUsed[0] || ''),
    '① r10989 MUST 2: the quiet row keeps its last use and its one line under 250 newer lines of the busy one; the busy row shows its five newest', { gate, tool });
  ok(!!gate && gate.held.length === 1 && /^STANDIN_DB_URL — held back since /.test(gate.held[0]) && /its value reads as a secret/.test(gate.held[0]) && gate.heldDo.length === 1 && /^Take the name out of the declaration/.test(gate.heldDo[0]) && !!tool && tool.held.length === 0,
    '① the held-back name: which name, why, since when — never a value — and what the person does about it', gate);
  ok([gate, tool].every((r) => r && r.who === 'No conversation may use it yet.' && r.choose === 1 && JSON.stringify(r.acts) === JSON.stringify(['Edit…', 'Sign-in…', 'Remove']) && r.recTitle === 'Runs through VibeSpace’s command' && r.unread.length === 0),
    '① «No conversation may use it yet.» said once the grants mirror is in; three presses a row; «Choose…»; the record\'s title', L);
  await shot('u4f-1-quiet-busy');

  // ② THE FORM — one field refused, said beside it
  await press(`${DLG}.querySelector('.connections-declare')`, '«Declare a connection…»');
  const formUp = await waitFor(`!!document.querySelector('.connection-form-dialog')`, 8000);
  await evalJs(`(() => { const f = document.querySelector('.connection-form-dialog'); const set = (k, v) => { const i = f.querySelector('[data-field="' + k + '"] input'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); };
    set('label', 'Standin form'); set('command', 'vs-standin-cli'); set('verbs.status', 'status'); set('verbs.signIn', 'login'); set('statusReading.signedIn', 'user'); set('approvalHost', 'gate.example.test');
    const box = f.querySelector('[data-field="env"] input'); box.value = 'VS_STANDIN_X'; box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return true; })()`);
  await press(`document.querySelector('.connection-form-save')`, '«Declare»');
  const refusedShown = await waitFor(`(() => { const s = document.querySelector('.connection-form-dialog [data-field="env"] .connection-field-said'); return !!s && !s.hidden && /VibeSpace's own names/.test(s.textContent); })()`, 8000);
  const others = await evalJs(`[...document.querySelectorAll('.connection-form-dialog .connection-field-said')].filter((s) => !s.hidden).length`);
  ok(formUp && refusedShown && others === 1, '② a field the model refuses is said BESIDE it in the model\'s words (a plain name of VibeSpace\'s own), and nowhere else', { formUp, refusedShown, others });

  // ③ A GRANT SAVE REFUSED — said in the grants store's own words
  await load(); await openDlg();
  const unplantG = plantDir(GJ);
  try {
    await press(`(${ROW('Standin tool')}).querySelector('.connection-who-choose')`, '«Choose…» on «Standin tool»');
    const whoUp = await waitFor(`!!document.querySelector('.connection-who-dialog .pp-row-everyone')`, 8000);
    await press(`document.querySelector('.connection-who-dialog .pp-row-everyone')`, 'the picker\'s «All agents» row');
    await press(`document.querySelector('.connection-who-save')`, '«Save»');
    const said = await waitFor(`(() => { const s = document.querySelector('.connection-who-refusal'); return !!s && !s.hidden && s.textContent.trim().length > 0; })()`, 8000);
    await sleep(400);   // a toast, if any were drawn, stands by now
    const W = await evalJs(`(() => { const s = document.querySelector('.connection-who-refusal'); return { text: s ? s.textContent.trim() : null, open: !!document.querySelector('.connection-who-dialog'), toast: [...document.querySelectorAll('#global-toasts .global-toast')].some((e) => /Not saved/.test(e.textContent)) }; })()`);
    ok(whoUp && said && W.text === 'Not saved: nothing changed. Press Save again.' && W.open && W.toast === false,
      '③ r10989 MUST 1 + r11052 T3: a grant the grants store could not write is said in ITS words («Not saved: nothing changed. Press Save again.») in the dialog\'s own line, the dialog left open — no toast beside it', W);
    await shot('u4f-2-grant-refused');
  } finally { unplantG(); }

  // ④ THE RECORD NOT READ — said so on every row, never «no run»
  await load();
  const unplantR = plantDir(RECF);
  try {
    await evalJs('(() => { app._openConnections(); return true; })()');
    const up4 = await waitFor(`${rowsOf}.length === 2 && ${rowsOf}.every((r) => r.querySelector('.connection-record-unread'))`, 15000);
    const U = await evalJs(rowFacts);
    ok(up4 && U.every((r) => r.unread.length === 1 && /^The record could not be read/.test(r.unread[0]) && r.none.length === 0 && r.lines.length === 0 && r.lastUsed.length === 0),
      '④ r10989 MUST 3: a record the hub could not read is said so on every row, in place of the record — never «No run through VibeSpace’s command yet.»', U);
    await shot('u4f-3-record-unread');
  } finally { unplantR(); }

  // ⑤ ANOTHER DEVICE'S CHANGES — the open dialog redraws; a form a person is typing in is left as it is
  await load(); await openDlg();
  await press(`${DLG}.querySelector('.connections-declare')`, '«Declare a connection…»');
  await waitFor(`!!document.querySelector('.connection-form-dialog')`, 8000);
  await evalJs(`(() => { const i = document.querySelector('.connection-form-dialog [data-field="label"] input'); i.value = 'Half typed'; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  const d3 = await api('POST', '/api/connections', FX.decl('Standin third', 'vs-standin-third'));
  const third = await waitFor(`${rowsOf}.length === 3`, 10000);
  const g3 = await overWhatStands((base) => api('PUT', '/api/connections/cn-0a0a0a0a0a02/grant', { to: [{ kind: 'everyone' }], except: [], base }));   // row B-708a
  const granted = await waitFor(`(((${ROW('Standin tool')}) || document.createElement('i')).querySelector('.connection-who-words') || {}).textContent === 'All agents'`, 10000);
  fs.appendFileSync(RECF, recLine({ at: Date.now(), connection: 'cn-0a0a0a0a0a01', conversation: CQ, verdict: 'requested' }));
  await evalJs(`(() => { app.ws._dispatch({ type: 'connection-record' }); return true; })()`);   // the hub's frame for a new line (no content), handed to the page's own dispatch
  const lined = await waitFor(`[...((${ROW('Standin gate')}) || document.createElement('i')).querySelectorAll('.connection-record-line')].some((e) => /asked you to look/.test(e.textContent))`, 8000);
  const F = await evalJs(`(() => { const i = document.querySelector('.connection-form-dialog [data-field="label"] input'); return { open: !!i, value: i ? i.value : null }; })()`);
  ok(!!d3 && d3.status === 200 && third, '⑤ r10989 S5: a connection declared by another device appears in the open dialog', d3);
  ok(!!g3 && g3.status === 200 && granted, '⑤ a grant set by another device redraws «Who may use it» in words («All agents»)', g3);
  ok(lined, '⑤ a record line (the record\'s frame, one re-read a second) redraws the row\'s record');
  ok(F.open && F.value === 'Half typed', '⑤ …and the form a person is typing in is left as it is (its words kept, still open)', F);

  // ⑥ THE GRANTS MIRROR's START FAILS (r11052 THE MUST) — a grant stands (scene ⑤'s), its start gets no answer: the row says «could not
  //    be read» and draws no «Choose…»; the next refresh asks the start again — the standing grant shows
  await load();
  let failGrants = true;
  const onPaused = async (d) => {
    let m; try { m = JSON.parse(d); } catch { return; }
    if (m.method !== 'Fetch.requestPaused') return;
    const rid = m.params.requestId;
    try { if (failGrants && /\/api\/sync\/grants/.test(m.params.request.url)) await cdp('Fetch.failRequest', { requestId: rid, errorReason: 'Failed' }); else await cdp('Fetch.continueRequest', { requestId: rid }); } catch { }
  };
  sock.on('message', onPaused);
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/sync/grants*', requestStage: 'Request' }] });
  try {
    await evalJs('(() => { app._openConnections(); return true; })()');
    const WHO_TOOL = `(((${ROW('Standin tool')}) || document.createElement('i')).querySelector('.connection-who-words') || {}).textContent`;
    const unreadWho = await waitFor(`${WHO_TOOL} === 'Who may use it could not be read.'`, 15000);
    const noChoose = await evalJs(`((${ROW('Standin tool')}) || document.createElement('i')).querySelectorAll('.connection-who-choose').length === 0`);
    failGrants = false;
    await evalJs(`(() => { app.ws._dispatch({ type: 'connection-record' }); return true; })()`);   // a refresh is asked: the start is asked again there
    const shown = await waitFor(`${WHO_TOOL} === 'All agents'`, 10000);
    ok(unreadWho && noChoose, '⑥ r11052 THE MUST: the grants mirror\'s start gets no answer while a grant stands — the row says «Who may use it could not be read.» and draws no «Choose…» (no empty pick, no Save that replaces it)', { unreadWho, noChoose });
    ok(shown, '⑥ …and NO STATE IS STUCK: the next refresh asks the start again — the standing grant shows («All agents»)');
  } finally { failGrants = false; try { await cdp('Fetch.disable'); } catch { } sock.off('message', onPaused); }

  // ⑥b A FORM LEFT OPEN WHILE ANOTHER DEVICE TAKES A RIGHT AWAY (row B-708a)
  {
    const mk = async (title) => { const r = await api('POST', '/api/tasks', { title }); return (r && r.j && (r.j.id || (r.j.task && r.j.task.id))) || ''; };
    const [G1, G2, G3] = [await mk('Standin one'), await mk('Standin two'), await mk('Standin three')], grp = (id) => ({ kind: 'group', id }), CN = 'cn-0a0a0a0a0a01';
    const held = async () => { const r = await api('GET', '/api/sync/grants'); return JSON.stringify((Object.values((r && r.j && r.j.data) || {}).filter((x) => x && x.door === 'connection' && x.resource === CN).flatMap((x) => (x.to || []).map((e) => e.id))).sort()); };
    const seeded = await overWhatStands((base) => api('PUT', `/api/connections/${CN}/grant`, { to: [grp(G1), grp(G2)], except: [], base }));
    await load(); await openDlg();
    await press(`(${ROW('Standin gate')}).querySelector('.connection-who-choose')`, '«Choose…» on «Standin gate»');
    const WHO = `document.querySelector('.connection-who-dialog')`, rowAt = (id) => `[...${WHO}.querySelectorAll('.pp-row')].find((r) => r.dataset.key === 'group:${id}')`;
    const formed = await waitFor(`!!${WHO} && !!(${rowAt(G3)}) && (${rowAt(G2)}).getAttribute('aria-selected') === 'true'`, 10000);
    await press(rowAt(G3), 'the picker\'s «Standin three»');
    const took = await overWhatStands((base) => api('PUT', `/api/connections/${CN}/grant`, { to: [grp(G1)], except: [], base }));   // another device: «Standin two» goes
    await press(`document.querySelector('.connection-who-save')`, '«Save» over the list the form had read');
    const saidIt = await waitFor(`(() => { const s = document.querySelector('.connection-who-dialog .vw-ak-changed'); return !!s && !s.hidden && /nothing was saved/.test(s.textContent); })()`, 8000);
    const look = `(() => { const d = ${WHO}; return d ? { chips: [...d.querySelectorAll('.pp-chip')].map((c) => c.dataset.key).sort(), now: ((d.querySelector('.vw-ak-nowline') || {}).textContent || '') } : null; })()`;
    const V = await evalJs(look), after = await held();
    ok(!!seeded && seeded.status === 200 && !!took && took.status === 200 && formed && saidIt && after === JSON.stringify([G1]), '⑥b row B-708a: a form left open while another device took a right away — its Save is NOT written: what was taken away stays taken, and the form says so', { seeded, took, formed, saidIt, after });
    ok(!!V && JSON.stringify(V.chips) === JSON.stringify([`group:${G1}`, `group:${G3}`].sort()) && V.now === 'Now: Standin one', '⑥b …the form stands on what is there now, with the person\'s own tick kept and what stands said beside it', V);
    await shot('u4f-4-changed-elsewhere');
    await press(`document.querySelector('.connection-who-save')`, '«Save» again, over what the form shows');
    const closed = await waitFor(`!${WHO}`, 8000), landed = await held();
    ok(closed && landed === JSON.stringify([G1, G3].sort()), '⑥b …and the next Save is over that: the person\'s pick is in, the right taken away is not back', { closed, landed });
  }

  // ⑦ THE SWITCH GOING OFF WHILE THE DIALOG IS OPEN — it redraws
  await load(); await openDlg();
  const off = await api('PATCH', '/api/settings', { 'connections.cliLogins': false });
  const redrawn = await waitFor(`!!(${DLG} && ${DLG}.querySelector('.connections-off'))`, 10000);
  const O = await evalJs(`(() => { const d = ${DLG}; const vis = (e) => !!e && !e.hidden && e.getBoundingClientRect().width > 0; return { declare: vis(d.querySelector('.connections-declare')), acts: d.querySelectorAll('.connection-acts').length, choose: d.querySelectorAll('.connection-who-choose').length, said: (d.querySelector('.connections-off') || {}).textContent || '', heldDo: [...d.querySelectorAll('.connection-held-do')].map((e) => e.textContent.trim()) }; })()`);
  ok(!!off && off.status === 200 && redrawn && O.declare === false && O.acts === 0 && O.choose === 0 && /^With the Connections switch off/.test(O.said) && O.heldDo.length === 1 && /^Change the value VibeSpace runs with, or — once the Connections switch is on again — take the name out/.test(O.heldDo[0]),
    '⑦ r10989 S4: the switch going off while the dialog is open redraws it — the rows as they stand and its sentence; no Declare, no row press, no «Choose…»; the held-back note puts the value first', O);
} catch (e) {
  ok(false, 'the scenes ran', e && e.stack);
}
ok(pageErrors.length === 0, 'no page errors', pageErrors.slice(0, 5));
report();
