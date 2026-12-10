#!/usr/bin/env node
// test-voice-follow-chrome — lane voice-follows-focus (the owner 2026-10-21: 「我发现还是有些输入框不能用 drop line，比如说编辑或者
// 拒绝 Agent 要发的消息」; 2026-10-13: 「每个输入框都做一下 Dropline」). DICTATION IS A PROPERTY OF FOCUS: in a real Chrome, over the
// REAL hub route (src/routes/voice.js + src/server/dropline-client.js) and a FAKE Dropline http server (never a real call),
// the REAL boxes are focused and dictated into — the words land AT THE CARET, the box's own rules run (`input`), nothing is
// committed (no Enter: the reject is not sent, the dialog not answered, the question not submitted), the field keeps its
// focus through the presses on the microphone, and the microphone stands BESIDE the field (never over it).
//   ① desk 1280: the Outbox proposal's REJECT reason box (followed — it had no microphone), its EDIT box (its own in-field
//      microphone, no second one), the API proposal's reject popover, the chat question card's own answer (a dictated line
//      break is a space: no Enter), a createModalShell showInputDialog box (the microphone and its chip over the modal's
//      backdrop), a settings text row (its onchange saves after the blur), the theme editor's name, the For-you row's reply
//      box (its own microphone), a [contenteditable] (a Range at the caret), a type=email box (no caret API: its end)
//   ② the exclusions, by the predicate: the vault's password (its unlock dialog), xterm's helper textarea (a real terminal)
//      — NO microphone; the chat composer keeps its own (no follower)
//   ③ the press: a press on the follower's microphone inside a createPopover popover keeps it open — two layers: the
//      follower's window-capture guard and the closer's own voice fact (lane phone-tray-voice-done); MUTANT (the guard
//      removed) still keeps it, MUTANT 2 (the guard AND the closer's voice fact removed) closes it; blur ⇒ gone; a field removed while focused ⇒ gone; a recording outlives a
//      blur and lands in ITS field; voice input off ⇒ absent
//   ④ phone 390×844 and 375×812 (touch): a TAP on the reject box shows a 40-px microphone outside the field, inside the
//      view, clear of the keyboard-yield strip; a TAP on it keeps the focus (no blur) and the words land at the caret
//   ④b the owner's phone 448×850 (lane phone-tray-voice-done, inc-mvhzgiq8-bs3j: 「这个"报告问题"的输入框也不能使用语音输入」 — on
//      2.369.334, before the follower): the REAL Report a problem dialog (incident-recorder.js captureIncident, a
//      createModalShell textarea) — a tap on its box shows the follower's microphone ≥ 40×40, outside the box, inside the
//      screen, ON TOP of the modal; a tap records, a tap stops, the words land in the box; nothing captured
//   ⑤ RED CONTROL = the base's shape: the same page over a PATCHED COPY of today's src/lib/voice-input.js in the scratch dir,
//      the follower unexported (the base had none) — no microphone on the reject box. Never the repository's history: the
//      Actions checkout is depth 1, so the .335 cut's read of the base commit was a red there (lane ci-335-reds)
//   ⑥ THE CENSUS (scripts/test-voice-focus.mjs, grep-derived): printed; each box this suite rendered is judged at run time
//      exactly as the census judged its site
//   ⑦ A FOLLOWER NEVER POLLS LAYOUT (lane window-close-stall, the owner 2026-11-11: «every time I close a window it now
//      stalls»): the Report a problem box focused, NOTHING moving, 5 s after the first placement ⇒ the follower places 0 times
//      (its own elementsFromPoint, counted in the page) and forces 0 layouts (a CDP trace); the same 5 s while ANOTHER pane
//      scrolls; the focus arms no timer. Then its signals, each a real change: the box grows (its ResizeObserver), a sibling
//      ABOVE it grows by 40 px (主开发's layout shift: the ResizeObserver over its ancestors), a key typed (the cheap road: no
//      hit test), the holder moves without a scroll (its style), a 2-s drag (≤ one placement a frame) and 5 s of streaming
//      into the holder (≤ one a message) — both counts printed — a popover over it and gone, the dialog removed without a blur.
//      MUTANTS: the 250-ms timer back ⇒ the idle pins RED; the window-capture scroll listener back ⇒ the scroll pin RED.
//   r7724 (主开发, the pale buttons accepted as placed): an Outbox card ARMS for P.ARM_MS after it appears or moves — its actions drawn
//      at 0.55 (.chan-prop-arming), a press only nudges it. THIS HARNESS's plant (window.__outbox: armedAt '0', pressable at once while
//      the class still draws it pale) is the ONLY place pale and pressable meet: no picture taken under that plant is a look. Every
//      picture of a card waits for its arming to lift (the class gone, its actions at opacity 1: a fact, judged per picture) — RED:
//      the card as planted, read in the plant's own turn, is drawn pale
// PNGs: VIBESPACE_VOICE_PNG_DIR (default: the scratch dir) → follow-reject.png, follow-dialog.png, follow-phone-390.png,
//   follow-phone-375.png, follow-report-448.png
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { census, libFiles, appCss, rowText } from './test-voice-focus.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 third slice (主开发 r11039, lane lg-vault-file): the starts' own temp folder
// B-1279 third slice (主开发 r11039, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-voice-follow-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
let pass = 0, fail = 0;
const ok = (name, cond, detail) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; console.log(`  ✗ ${name}${detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 900) : ''}`); }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// r7724: the arming of the Outbox card holding `sel` AS DRAWN — its class, its actions and how many read pale (computed opacity under 1);
// null when `sel` is not in a card
const ARM_FACTS = (sel) => `(() => { const e = document.querySelector(${JSON.stringify(sel)}); const c = e && e.closest('.chan-prop'); if (!c) return null; const bs = [...c.querySelectorAll(':scope > .chan-prop-actions button')]; return { arming: c.classList.contains('chan-prop-arming'), n: bs.length, pale: bs.filter((b) => Number(getComputedStyle(b).opacity) < 1).length, op: bs.length ? getComputedStyle(bs[0]).opacity : null }; })()`;
const root = scratch('voice-follow');
const SHOTS = process.env.VS_UI_SHOTS_DIR || process.env.VIBESPACE_VOICE_PNG_DIR || root;   // (B-c507: the kit's --shots folder first)
let chrome = null, srv = null, vendor = null;
const end = (code) => { try { chrome && chrome.kill('SIGKILL'); } catch { } try { srv && srv.close(); vendor && vendor.close(); } catch { } process.exit(code); };
// a leg that throws (a page exception, a missing element) is a RED with Chrome torn down — never an orphaned browser
for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { fail++; console.log(`  ✗ the suite threw — ${String((e && e.stack) || e).slice(0, 900)}`); console.log(`\n${fail} FAILED (${pass} passed)`); end(1); });
const CDP_PENDS = new Set();
armWatchdog({ capMs: 400e3, exit: end, pending: () => [...CDP_PENDS].flatMap((m) => [...m.values()].map((x) => `CDP ${x.method} (${((Date.now() - x.at) / 1000).toFixed(1)} s)`)) });

// ── the fake Dropline (the vendor stubbed: never a real call) ──
const KEY = 'dl_follow_fake_0123456789';
const calls = [];
const answers = [];
vendor = http.createServer((req, res) => {
  const chunks = []; req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks).toString('utf8');
    const field = (n) => { const m = new RegExp(`name="${n}"\\r\\nContent-Type: [^\\r]+\\r\\n\\r\\n([\\s\\S]*?)\\r\\n--`).exec(body); return m ? m[1] : null; };
    calls.push({ url: req.url, context: JSON.parse(field('context') || 'null') });
    const a = answers.shift() || 'DICTATED';
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ request_id: 'dct_f' + calls.length, mode: 'dictate', final_text: a, transcript: { text: a.toLowerCase(), language: 'en' }, rewrite: { status: 'used', reason: null } }));
  });
});
await new Promise((r) => vendor.listen(0, '127.0.0.1', r));

// ── the hub: the real voice route + client; the boxes' own routes recorded (a commit would show here) ──
const express = require(path.join(REPO, 'node_modules/express'));
const store = { resolveIntegration: (id) => (id === 'dropline' ? { source: 'user', values: { apiKey: KEY } } : { source: 'none', values: {} }) };
const prefs = { enabled: true, config: { language: 'auto' } };
const client = require(path.join(REPO, 'src/server/dropline-client.js')).create({ integrations: () => store, pluginOn: () => prefs.enabled, base: `http://127.0.0.1:${vendor.address().port}`, log: { log() { }, warn() { } } });
const routes = [];
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const VI_PATH = path.join(REPO, 'src/lib/voice-input.js');
const entry = `import * as VI from ${JSON.stringify(VI_PATH)};
import { dictationTarget } from ${JSON.stringify(path.join(REPO, 'src/voice-focus.js'))};
import { renderProposalCard } from ${JSON.stringify(path.join(REPO, 'src/lib/channel-outbox.js'))};
import { renderApiCard } from ${JSON.stringify(path.join(REPO, 'src/lib/channel-api-card-view.js'))};
import { ChatRenderers } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-renderers.js'))};
import { renderRow, replyBoxEl } from ${JSON.stringify(path.join(REPO, 'src/lib/user-todos-row.js'))};
import { showInputDialog, createPopover } from ${JSON.stringify(path.join(REPO, 'src/lib/utils.js'))};
import { SettingsUI } from ${JSON.stringify(path.join(REPO, 'src/lib/settings-ui.js'))};
import { SETTINGS_SCHEMA } from ${JSON.stringify(path.join(REPO, 'src/lib/settings-schema.js'))};
import { ThemeEditor } from ${JSON.stringify(path.join(REPO, 'src/lib/theme-editor.js'))};
import { showUnlock } from ${JSON.stringify(path.join(REPO, 'src/lib/vault-unlock.js'))};
import { ChatInput } from ${JSON.stringify(path.join(REPO, 'src/lib/chat-input.js'))};
import { Terminal } from '@xterm/xterm';
import { t } from ${JSON.stringify(path.join(REPO, 'src/lib/i18n.js'))};
import { installIncidentRecorder } from ${JSON.stringify(path.join(REPO, 'src/lib/incident-recorder.js'))};
window.__follow = () => (typeof VI.followFocus === 'function' ? VI.followFocus() : 'absent');
window.__judge = (sel) => { const el = document.querySelector(sel); if (!el || !VI.fieldFacts) return null; const f = VI.fieldFacts(el); return { ...dictationTarget(f), tag: f.tag, type: f.type }; };   // + the box's kind (⑥ matches it to its own site)
window.__notePlugins = (rows) => VI.noteVoicePlugins(rows);
window.__sends = [];
window.__events = [];
const vals = {}, ls = {};
const def = (k) => (SETTINGS_SCHEMA[k] ? SETTINGS_SCHEMA[k].default : undefined);
const settings = { get: (k) => (k in vals ? vals[k] : def(k)), set: (k, v) => { vals[k] = v; for (const f of [...(ls[k] || [])]) f(v); }, isModified: (k) => k in vals && vals[k] !== def(k), reset: (k) => settings.set(k, def(k)), on: (k, f) => { (ls[k] = ls[k] || new Set()).add(f); }, off: (k, f) => { if (ls[k]) ls[k].delete(f); } };
window.__vals = vals;
const app = { settings, isMobile: innerWidth < 600, sessions: new Map(), _refreshThemeDropdown() {},
  ws: { send: (m) => window.__sends.push(m), onGlobal() { return () => {}; }, offGlobal() {}, onStateChange() {}, offStateChange() {} },
  wm: { windows: new Map(), createWindow() { throw new Error('no wm'); } },
  themeManager: { current: 'dark', apply() {}, _clearInlineOverrides() {}, extractThemeValues: () => ({}), getTerminalTheme: () => ({}), registerCustomTheme() {}, setLivePreview() {}, unregisterCustomTheme() {} } };
const stage = () => { for (const s of document.querySelectorAll('.dialog-overlay, .theme-editor-panel, #user-todos-popup, [data-popover], .voice-chip-float')) s.remove(); /* a leg's 5-s 已插入 chip would cover the next leg's buttons */ const s = document.getElementById('stage'); s.textContent = ''; return s; };
// every field the person could type into: its input / change events counted (the box's own rules)
for (const ev of ['input', 'change', 'blur', 'keydown']) document.addEventListener(ev, (e) => { if (e.target && e.target.matches && e.target.matches('input, textarea, [contenteditable]')) window.__events.push({ ev, cls: e.target.className || e.target.tagName, key: e.key || null }); }, true);
window.__outbox = (text, extra) => {   // (B-c507: \`extra\` plants another kind — a reaction's one-line card)
  const s = stage();
  const p = { id: 'pr-follow-1', state: 'awaiting-approval', adapterId: 'lark:a', convId: 'oc_dana', text, at: Date.now(), updatedAt: Date.now(), drafter: { name: 'agent' }, ...(extra || {}) };
  const card = renderProposalCard(app, p, {});
  card.dataset.armedAt = '0';   // armed now (the 600-ms arming guard has its own suite)
  s.appendChild(card);
  return true;
};
const T0 = Date.now();
window.__api = () => {
  const s = stage();
  const rec = { status: 'pending', cred: 'lark-1', credLabel: 'Lark · ops', at: T0 - 3600e3, conv: 'agent-1', principal: { kind: 'agent', id: 'agent-1', name: 'Odd jobs' }, host: 'open.feishu.cn', query: [['receive_id_type', 'chat_id']], headers: { 'content-type': 'application/json' }, bodySha: 'ab'.repeat(32), tier: 'write-ask', digest: 'd-1', id: 'api-send', method: 'POST', path: '/open-apis/im/v1/messages', body: '{"receive_id":"oc_fixture","msg_type":"text"}', bodyBytes: 46, sensitive: null, offersAlways: true, shape: 'POST open.feishu.cn/open-apis/im/*/messages', objectName: 'Product room', objectConv: { adapterId: 'lark-1', convId: 'oc_fixture' }, note: 'post the weekly summary' };
  s.appendChild(renderApiCard(rec, null, { app }));
  return true;
};
window.__ask = () => {
  const s = stage();
  const el = document.createElement('div'); el.className = 'chat-msg'; s.appendChild(el);
  const r = new ChatRenderers({ ws: app.ws, sessionId: 'sess-follow', app, compact: false, messageList: s });
  r.renderPermissionOverlay(el, { id: 'm-ask', permission: { kind: 'user_input', requestId: 'rq-follow', questions: [{ question: 'Which branch should the follower land on?', header: 'Branch', options: [{ label: 'master' }, { label: 'rel335' }], multiSelect: false }], input: {} } }, { mount: el });
  return true;
};
window.__fy = () => {
  const s = stage();
  const pop = document.createElement('div'); pop.id = 'user-todos-popup';
  pop.style.cssText = 'position:fixed;left:0;right:0;top:0;padding:8px 8px 12px;background:var(--bg-dialog);border-bottom:1px solid var(--border);color:var(--text);font:13px system-ui';
  const item = { id: 'td-follow-1', title: 'Which branch should the follower land on?', detail: 'reply with the branch name.', sessionKey: 'claude:sess-follow', createdAt: Date.now() - 120000, options: ['master', 'rel335'] };
  const ctx = { t, nameFor: () => 'Follow lane chat', wordsOf: (i) => i.title, detailOf: (i) => i.detail, replyState: () => ({ show: true, enabled: true, why: '' }) };
  const row = renderRow({ item, resolved: false }, ctx);
  pop.appendChild(row); document.body.appendChild(pop);
  row.querySelector(':scope > .ut-body').append(replyBoxEl(t));
  return true;
};
window.__dialog = () => { stage(); window.__answer = 'pending'; showInputDialog({ title: 'Rename the window', label: 'Name', value: '' }).then((v) => { window.__answer = v; }); return true; };
window.__settingsRow = () => {
  const s = stage();
  const ui = new SettingsUI(app);
  ui._search = 'chat.uploaddir'; ui._facts = {};
  const host = document.createElement('div'); host.className = 'settings-body'; host.style.cssText = 'position:absolute;left:0;top:0;width:900px;height:700px;overflow:auto';
  const nav = document.createElement('nav'); nav.className = 'settings-nav';
  const content = document.createElement('div'); content.className = 'settings-content';
  host.append(nav, content); s.appendChild(host);
  ui._renderContent(content, nav);
  return true;
};
window.__theme = () => { stage(); new ThemeEditor(app).open('dark'); return true; };
window.__report = () => { stage(); if (!app.captureIncident) installIncidentRecorder(app); app.captureIncident(); return true; }; // ⚙ › Report a problem (the incident recorder's own dialog)
window.__vault = () => { stage(); showUnlock(); return true; };
window.__term = () => { const s = stage(); const d = document.createElement('div'); d.id = 'term-host'; d.style.cssText = 'position:absolute;left:20px;top:20px;width:640px;height:220px'; s.appendChild(d); const term = new Terminal({ cols: 60, rows: 8 }); term.open(d); term.focus(); window.__xterm = term; return true; };
window.__pop = () => {
  const s = stage();
  const a = document.createElement('button'); a.id = 'pop-anchor'; a.textContent = 'Rename…'; a.style.cssText = 'position:absolute;left:300px;top:200px'; s.appendChild(a);
  const pop = createPopover(a, 'zz-follow-pop');
  const inp = document.createElement('input'); inp.className = 'zz-pop-input'; inp.placeholder = 'A new name'; inp.style.cssText = 'width:260px;margin:30px 8px 8px';
  pop.appendChild(inp); pop.style.visibility = ''; pop.style.background = 'var(--bg-dialog)'; pop.style.border = '1px solid var(--border)';
  return true;
};
window.__ce = () => { const s = stage(); const d = document.createElement('div'); d.className = 'zz-ce'; d.contentEditable = 'true'; d.setAttribute('aria-label', 'A note'); d.style.cssText = 'position:absolute;left:40px;top:120px;width:500px;min-height:60px;border:1px solid var(--border);padding:6px;color:var(--text)'; d.textContent = 'Hello world'; s.appendChild(d); return true; };
window.__email = () => { const s = stage(); const i = document.createElement('input'); i.type = 'email'; i.className = 'zz-email'; i.placeholder = 'Who'; i.style.cssText = 'position:absolute;left:40px;top:160px;width:300px'; i.value = 'Hello world'; s.appendChild(i); return true; };
window.__composer = () => {
  const s = stage();
  const ci = new ChatInput(app.ws, 'sess-follow-ci', { onSend() {}, onInterrupt() {}, getCwd: () => '/home/u/p', getHost: () => null, getUploadDir: () => '', isTouch: () => false, getTouchEnterSends: () => false, getEnterSends: () => true, getVoiceFacts: () => ({ title: 'x', messages: [] }), openPlugins() {} });
  const f = document.createElement('div'); f.className = 'chat-view'; f.style.cssText = 'position:absolute;left:0;right:0;bottom:0'; f.appendChild(ci.element); s.appendChild(f);
  return true;
};`;
async function bundle(name, plugins = []) {
  await esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(root, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('page.js');
// MUTANT: the follower's window-capture press guard removed (the press reaches the popover's outside-press closer)
const VI_SRC = fs.readFileSync(VI_PATH, 'utf8');
const GUARD = "  window.addEventListener('pointerdown', guard, { capture: true, ...o });\n";
ok('the mutant anchor (the press guard) is in voice-input.js exactly once', VI_SRC.split(GUARD).length === 2);
await bundle('mutant.js', [{ name: 'no-guard', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]voice-input\.js$/ }, () => ({ contents: VI_SRC.replace(GUARD, ''), loader: 'js', resolveDir: path.dirname(VI_PATH) })); } }]);
// MUTANT 2 (lane phone-tray-voice-done): the guard removed AND the outside-press closer's voice fact removed (utils.js) — the
// press on the microphone reaches a closer that reads it as outside
const U_PATH = path.join(REPO, 'src/lib/utils.js'), U_SRC = fs.readFileSync(U_PATH, 'utf8');
const VOICE_FACT = '    voice: !!target?.closest?.(VOICE_UI),\n';
ok('the mutant 2 anchor (the closer\'s voice fact) is in utils.js exactly once', U_SRC.split(VOICE_FACT).length === 2);
await bundle('mutant2.js', [{ name: 'no-guard-no-voice', setup(b) {
  b.onLoad({ filter: /src[\\/]lib[\\/]voice-input\.js$/ }, () => ({ contents: VI_SRC.replace(GUARD, ''), loader: 'js', resolveDir: path.dirname(VI_PATH) }));
  b.onLoad({ filter: /src[\\/]lib[\\/]utils\.js$/ }, () => ({ contents: U_SRC.replace(VOICE_FACT, ''), loader: 'js', resolveDir: path.dirname(U_PATH) }));
} }]);
// ⑦'s MUTANTS (lane window-close-stall): the base's two polls put back after the press guard — the 250-ms timer, and the
// window-capture scroll listener (any scroll anywhere on the page placed the follower)
const POLL_TIMER = GUARD + '  setInterval(followSoon, 250);\n';
const POLL_SCROLL = GUARD + "  window.addEventListener('scroll', followSoon, { capture: true, passive: true, ...o });\n";
ok('⑦ the timer is gone from voice-input.js (no setInterval in the follower) and the page-wide scroll listener too', !/setInterval\(followSoon/.test(VI_SRC) && !/addEventListener\('scroll', followSoon, \{ capture: true/.test(VI_SRC));
await bundle('poll-timer.js', [{ name: 'poll-timer', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]voice-input\.js$/ }, () => ({ contents: VI_SRC.replace(GUARD, POLL_TIMER), loader: 'js', resolveDir: path.dirname(VI_PATH) })); } }]);
await bundle('poll-scroll.js', [{ name: 'poll-scroll', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]voice-input\.js$/ }, () => ({ contents: VI_SRC.replace(GUARD, POLL_SCROLL), loader: 'js', resolveDir: path.dirname(VI_PATH) })); } }]);
// RED CONTROL = the base's shape (no follower): a PATCHED COPY of today's voice-input.js in the scratch dir with followFocus
// unexported, so app.js's call has nothing to call, as on the base. It runs on any checkout: no git history (lane ci-335-reds)
const FOLLOW_EXPORT = 'export function followFocus() {';
ok('the control anchor (the follower\'s export) is in voice-input.js exactly once', VI_SRC.split(FOLLOW_EXPORT).length === 2);
const BASE_COPY = path.join(root, 'voice-input.base-shape.js');
fs.writeFileSync(BASE_COPY, VI_SRC.replace(FOLLOW_EXPORT, 'function followFocus() {'));
await bundle('base.js', [{ name: 'base-vi', setup(b) { b.onLoad({ filter: /src[\\/]lib[\\/]voice-input\.js$/ }, () => ({ contents: fs.readFileSync(BASE_COPY, 'utf8'), loader: 'js', resolveDir: path.dirname(VI_PATH) })); } }]);

const app = express();
app.use(express.json());
app.use(require(path.join(REPO, 'src/routes/voice.js')).create({ client, prefs: () => prefs, log: { log() { }, warn() { } } }));
app.post(/^\/api\/channels\/outbox\/([^/]+)\/(reject|approve)$/, (q, s) => { routes.push({ url: q.path, body: q.body }); s.json({ ok: true, proposal: { id: q.params[0], state: q.params[1] === 'reject' ? 'rejected' : 'sent' } }); });
app.post(/^\/api\/channels\/api\/proposals\/([^/]+)\/(reject|approve|resubmit)$/, (q, s) => { routes.push({ url: q.path, body: q.body }); s.json({ ok: true }); });
app.get('/api/custom-themes', (q, s) => s.json({}));
app.get('/api/vault/facts', (q, s) => s.json({ state: 'locked' }));
// the app's stylesheets in public/index.html's order (chat.css after style.css — the cascade the chip lost)
const CSS = [...String(fs.readFileSync(path.join(REPO, 'public/index.html'), 'utf8')).matchAll(/<link rel="stylesheet" href="\/([\w-]+)\.css">/g)].map((m) => m[1]);
const cssFile = (n) => (n === 'xterm' ? path.join(REPO, 'node_modules/@xterm/xterm/css/xterm.css') : path.join(REPO, `public/${n}.css`));
for (const n of CSS) app.get(`/${n}.css`, (q, s) => (fs.existsSync(cssFile(n)) ? s.type('text/css').send(fs.readFileSync(cssFile(n))) : s.type('text/css').send('')));
const BUNDLES = ['page', 'mutant', 'mutant2', 'base', 'poll-timer', 'poll-scroll']; // (every bundle built above — the page serves exactly these)
for (const n of BUNDLES) app.get(`/${n}.js`, (q, s) => s.type('text/javascript').send(fs.readFileSync(path.join(root, `${n}.js`))));
app.get('/', (q, s) => s.type('text/html').send(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${CSS.map((n) => `<link rel="stylesheet" href="/${n}.css">`).join('')}<style>body{margin:0;background:var(--bg-window);color:var(--text);font:13px system-ui} #stage{position:fixed;inset:0;padding:120px 24px 24px;overflow:auto}</style></head><body><div id="stage"></div><script src="/${BUNDLES.includes(q.query.b) ? q.query.b : 'page'}.js"></script></body></html>`));
app.use((q, s) => s.status(404).json({ error: 'not in this harness' }));
const PORT = await freePort();
srv = http.createServer(app);
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));

// ── Chrome: a scratch profile, a private HOME / XDG_RUNTIME_DIR, no display (headless) ──
const CDP_PORT = await freePort();
const chromeHome = path.join(root, 'chrome-home'), chromeRun = path.join(root, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true, mode: 0o700 });
const cenv = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun };   // B-1279 third slice (主开发 r11039, lane lg-vault-file): through the one scrub (the displays dropped there), its HOME and runtime folder set after
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required', `--user-data-dir=${path.join(root, 'chrome-profile')}`, 'about:blank'], { env: cenv, stdio: 'ignore' });
const WebSocket = require(path.join(REPO, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }

const FAKE_MIC = `(() => {
  const gum = async () => { const ac = new AudioContext(); const o = ac.createOscillator(); const d = ac.createMediaStreamDestination(); o.connect(d); o.start(); return d.stream; };
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = gum;
  class FakeRecorder extends EventTarget {
    constructor(stream, opts) { super(); this.mimeType = (opts && opts.mimeType) || 'audio/webm;codecs=opus'; this.state = 'inactive'; }
    static isTypeSupported(t) { return /webm/.test(t); }
    start() { this.state = 'recording'; }
    stop() { if (this.state === 'inactive') return; this.state = 'inactive'; setTimeout(() => { this.ondataavailable && this.ondataavailable({ data: new Blob(['\\x1aE\\xdf\\xa3 OPUS-FAKE '.repeat(40)], { type: this.mimeType }) }); this.onstop && this.onstop(); }, 30); }
  }
  window.MediaRecorder = FakeRecorder;
})();`;
async function page(w, h, { touch = false, b = 'page', follow = true, lang = 'zh' } = {}) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(); CDP_PENDS.add(pend);
  const traceBuf = []; let traceDone = null;
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id).r(m); pend.delete(m.id); } else if (m.method === 'Tracing.dataCollected') { for (const e of m.params.value) traceBuf.push(e); } else if (m.method === 'Tracing.tracingComplete' && traceDone) traceDone(); });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, { r, method, at: Date.now() }); ws.send(JSON.stringify({ id, method, params })); });
  /** a CDP trace of `ms` (lane window-close-stall ⑦) → the events of THIS page's main thread between its two marks */
  const trace = async (ms) => {
    traceBuf.length = 0;
    await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'disabled-by-default-devtools.timeline.stack', 'blink.user_timing'] } });
    await sleep(300);
    await cdp('Runtime.evaluate', { expression: "performance.mark('vf7-a'), window.__vf && (window.__vf.hits = 0, window.__vf.rafs = 0)" });
    await sleep(ms);
    await cdp('Runtime.evaluate', { expression: "performance.mark('vf7-b')" });
    const done = new Promise((r) => { traceDone = r; });
    await cdp('Tracing.end'); await done; traceDone = null;
    const a = traceBuf.find((e) => e.name === 'vf7-a'), b = traceBuf.find((e) => e.name === 'vf7-b');
    if (!a || !b) return null;
    return traceBuf.filter((e) => e.pid === a.pid && e.tid === a.tid && e.ts >= a.ts && e.ts <= b.ts);
  };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {} ${FAKE_MIC}` });
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (touch) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?b=${b}` });
  for (let i = 0; i < 100 && !(await ev('typeof window.__outbox === "function"').catch(() => false)); i++) await sleep(100);
  await ev(`window.__errs = []; window.addEventListener('error', (e) => window.__errs.push(String(e.message))); window.addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason && e.reason.message || e.reason)));`);
  const started = follow ? await ev('window.__follow()') : null;
  const until = async (expr, ms = 6000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(50); } return false; };
  const mouse = async (type, x, y, buttons = 0) => cdp('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' && !buttons ? 'none' : 'left', buttons, clickCount: type === 'mouseMoved' ? 0 : 1 });
  // a target below the fold is brought into view first (no scroll when it is already seen — a focused field's caret stays put)
  const center = (sel) => ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; let b = e.getBoundingClientRect(); if (b.top < 0 || b.bottom > innerHeight) { e.scrollIntoView({ block: 'center' }); b = e.getBoundingClientRect(); } return b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null; })()`);
  const clickAt = async (x, y) => { await mouse('mouseMoved', x, y); await mouse('mousePressed', x, y, 1); await mouse('mouseReleased', x, y, 0); };
  const clickSel = async (sel) => { const r = await center(sel); if (!r) return false; await clickAt(r[0], r[1]); return true; };
  const touchTap = async (x, y) => { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, radiusX: 4, radiusY: 4, force: 1, id: 1 }] }); await sleep(40); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(150); };
  const tapSel = async (sel) => { const r = await center(sel); if (!r) return false; await touchTap(r[0], r[1]); return true; };
  const press = touch ? tapSel : clickSel;
  const key = async (k, code, vk) => { await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk }); };
  const shot = async (file, sel, pad = 12) => {
    fs.mkdirSync(SHOTS, { recursive: true });
    // r7724: a picture of an Outbox card is taken once its arming has lifted (a fact, judged here) — the card as a person sees it
    // after reading it, never the harness's plant (the head)
    const a0 = await ev(ARM_FACTS(sel));
    if (a0) {
      const lifted = await until(`(() => { const f = ${ARM_FACTS(sel)}; return !!f && !f.arming && f.pale === 0; })()`);
      const a1 = await ev(ARM_FACTS(sel));
      ok(`r7724 «${file}»: the card's arming lifted before its picture — no chan-prop-arming, its ${a1 && a1.n} actions at opacity 1`, lifted && !!a1 && !a1.arming && a1.pale === 0, { before: a0, at: a1 });
    }
    const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
    const x = Math.max(0, r[0] - pad), y = Math.max(0, r[1] - pad - 48);
    const pic = await cdp('Page.captureScreenshot', { format: 'png', clip: { x, y, width: Math.min(w - x, r[2] + 2 * pad), height: Math.min(h - y, r[3] + 2 * pad + 96), scale: 1 } });
    fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64'));
    console.log(`    (PNG ${path.join(SHOTS, file)})`);
  };
  return { cdp, ev, until, clickSel, clickAt, tapSel, press, touchTap, key, shot, started, trace, close: () => { CDP_PENDS.delete(pend); ws.close(); } };
}

// the follower's microphone for the focused field: geometry + who holds the focus
const MIC = '.voice-follow:not([hidden]) > .voice-btn';
const geo = (p, sel) => p.ev(`(() => {
  const f = document.querySelector(${JSON.stringify(sel)}), host = document.querySelector('.voice-follow:not([hidden])');
  if (!f) return { field: false };
  const r = f.getBoundingClientRect(), m = host ? host.getBoundingClientRect() : null;
  const cx = m ? m.left + m.width / 2 : 0, cy = m ? m.top + m.height / 2 : 0;
  const top = m ? document.elementFromPoint(cx, cy) : null;
  return { field: true, mic: !!m && m.width > 0 && getComputedStyle(host).display !== 'none', w: m && m.width, h: m && m.height, side: host && host.dataset.side,
    overField: !!m && m.left < r.right && r.left < m.right && m.top < r.bottom && r.top < m.bottom,
    inView: !!m && m.left >= 0 && m.top >= 0 && m.right <= innerWidth && m.bottom <= innerHeight,
    onTop: !!top && !!top.closest && !!top.closest('.voice-follow'), focused: document.activeElement === f, svg: !!(host && host.querySelector('svg')), n: document.querySelectorAll('.voice-follow').length };
})()`);
/** set the field's text and caret (no focus move), press the microphone, press again, wait for the words */
async function dictate(p, sel, { value = 'Hello world', caret = 6, answer = 'DICTATED', want = null, ce = false } = {}) {
  if (value !== null) await p.ev(`(() => { const f = document.querySelector(${JSON.stringify(sel)}); ${ce ? `f.textContent = ${JSON.stringify(value)}; const r = document.createRange(); r.setStart(f.firstChild, ${caret}); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r);` : `f.value = ${JSON.stringify(value)}; try { f.setSelectionRange(${caret}, ${caret}); } catch {}`} window.__events.length = 0; return true; })()`);
  const n0 = calls.length;
  answers.length = 0; answers.push(answer);
  await p.press(MIC);
  const recording = await p.until(`!!document.querySelector('.voice-follow .voice-btn.recording')`, 4000);
  const focusRec = await p.ev(`document.activeElement === document.querySelector(${JSON.stringify(sel)})`);
  await sleep(250);
  await p.press('.voice-follow .voice-btn .voice-time');
  const target = want != null ? want : value.slice(0, caret) + answer + value.slice(caret);
  const read = ce ? `document.querySelector(${JSON.stringify(sel)}).textContent` : `document.querySelector(${JSON.stringify(sel)}).value`;
  const landed = await p.until(`${read} === ${JSON.stringify(target)}`, 6000);
  await sleep(120);
  const after = await p.ev(`(() => ({ value: ${read}, focused: document.activeElement === document.querySelector(${JSON.stringify(sel)}), events: window.__events.slice(), chip: (document.querySelector('.voice-chip-float:not(.hidden)') || {}).dataset?.code || null }))()`);
  return { recording, focusRec, landed, ...after, call: calls.length === n0 + 1 ? calls[calls.length - 1] : null, n: calls.length - n0 };
}
const noBlur = (d) => !d.events.some((e) => e.ev === 'blur');
const noEnter = (d) => !d.events.some((e) => e.ev === 'keydown' && e.key === 'Enter');
const inputFired = (d) => d.events.some((e) => e.ev === 'input');
const judged = {};

// B-c507 (the owner's report on 2.369.429: «Shift+Enter does not make a new line but sends» — a sent refusal cannot be taken
// back): A REFUSAL'S REASON BOX HOLDS LINES. Real keys on the real boxes (the Outbox card's and the API card's): Shift+Enter makes a
// line and sends NOTHING; the box grows with its text; the input method's Enter (a composition, its key code 229, the commit) sends
// nothing; a plain Enter sends ONCE, the reason with its lines as typed; at 400 characters the box says its bound, shows six lines and
// scrolls. The pictures (主开发 r7647), each card, the page's language: the box empty, three lines, at its bound; and (en) the refusal
// as the agent reads it. Each leg's red: test-card-grammar ②b (a changed copy of the view per leg), the roads' 400: test-channel-api,
// test-channel-outbox.
async function reasonScene(p, lang) {
  const enter = async (modifiers = 0) => {
    await p.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r', unmodifiedText: '\r', modifiers });
    await p.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, modifiers });
  };
  const typeLines = async (lines) => { for (const [i, l] of lines.entries()) { if (i) await enter(8); await p.cdp('Input.insertText', { text: l }); } };   // Shift+Enter between lines
  const LINES = ['The numbers are not final yet.', 'Wait for the review on Friday,', 'then post the short summary.'];
  const WHOLE = LINES.join('\n');
  // THE BOUND: 400 characters on eight lines (seven of 49, the last of 50) — the box shows six lines, then it scrolls
  const L = (n, k) => `${n}. the numbers are not final yet, wait for the review on Friday, then post`.slice(0, k);
  const LONG = [1, 2, 3, 4, 5, 6, 7].map((n) => L(n, 49)).concat([L(8, 50)]).join('\n');
  const BOUND_WORDS = lang === 'zh' ? '最多 400 个字符' : 'At most 400 characters';
  const fieldFacts = (sel) => p.ev(`(() => { const e = document.querySelector(${JSON.stringify(sel)}); if (!e) return null; const b = e.parentElement && e.parentElement.querySelector('.chan-reason-bound'); return { value: e.value, h: e.offsetHeight, sh: e.scrollHeight, ch: e.clientHeight, bound: b && !b.hidden ? b.textContent : null }; })()`);
  // r7724's RED: the card AS PLANTED (the moment the earlier pictures caught: a fresh card per scene, shot 0.3 to 1.1 s after it) wears
  // its arming — read in the plant's own turn, so the reading is the plant's, never a clock's
  const asPlanted = await p.ev(`(() => { window.__outbox('The quarterly numbers are in — shall I post them to the product room?'); return ${ARM_FACTS('.chan-prop')}; })()`);
  ok(`r7724 RED (${lang}): the Outbox card as planted is drawn PALE — chan-prop-arming, its ${asPlanted && asPlanted.n} actions at opacity ${asPlanted && asPlanted.op}: a picture taken now shows a card nobody can press yet`, gateOf(asPlanted) && asPlanted.arming === true && asPlanted.n >= 3 && asPlanted.pale === asPlanted.n && asPlanted.op === '0.55', asPlanted);
  for (const [kind, where, plant, open, sel, card] of [
    ['outbox', 'the Outbox card', "window.__outbox('The quarterly numbers are in — shall I post them to the product room?')", '.chan-prop [data-reject]', '.chan-prop-rejectbox textarea.chan-opt-input', '.chan-prop'],
    ['api', 'the API card', 'window.__api()', '.chan-api-reject', '.chan-api-reject-pop textarea.chan-api-why', '.chan-api-card'],
  ]) {
    // ── the box EMPTY, then THREE LINES typed after Shift+Enter, the input method's Enter, a plain Enter ──
    routes.length = 0;
    await p.ev(plant);
    await p.clickSel(open);
    const focused = await p.until(`document.activeElement === document.querySelector(${JSON.stringify(sel)})`);
    const f0 = await fieldFacts(sel);
    ok(`B-c507 (${lang}) ${where}: Reject… opens the reason box EMPTY, the caret in it, its bound unsaid`, gateOf(focused) && !!f0 && f0.value === '' && f0.bound === null, f0);
    await p.shot(`reason-box-${kind}-1-empty-${lang}.png`, card);
    await typeLines(LINES);
    await sleep(300);
    const f = await fieldFacts(sel);
    ok(`B-c507 (${lang}) ${where}: Shift+Enter makes a NEW LINE and sends nothing — three lines in the box, no request`, !!f && f.value === WHOLE && routes.length === 0, { f, routes });
    ok(`B-c507 (${lang}) ${where}: the box GREW with its text (one line when it opened, three now, none hidden)`, !!f && f.h > f0.h && f.sh <= f.ch + 1, { f0, f });
    await p.shot(`reason-box-${kind}-2-three-lines-${lang}.png`, card);
    await p.cdp('Input.imeSetComposition', { text: '时间', selectionStart: 2, selectionEnd: 2 });
    await p.cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
    await p.cdp('Input.insertText', { text: '时间' });   // the commit (compositionend)
    await p.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229 });
    await sleep(400);
    const v2 = (await fieldFacts(sel) || {}).value;
    ok(`B-c507 (${lang}) ${where}: the input method's Enter sends nothing (the committed word stays in the box)`, routes.length === 0 && v2 === WHOLE + '时间', { v2, routes });
    await enter(0);
    for (let i = 0; i < 40 && !routes.length; i++) await sleep(50);
    ok(`B-c507 (${lang}) ${where}: a plain Enter sends ONCE, the reason with its lines as typed`, routes.length === 1 && gateOf(/\/reject$/.test(routes[0].url)) && routes[0].body.reason === WHOLE + '时间', routes);
    // ── THE BOUND: 400 characters on eight lines — six shown, then it scrolls; the box says its bound; a 401st is not taken ──
    routes.length = 0;
    await p.ev(plant);
    await p.clickSel(open);
    await p.until(`document.activeElement === document.querySelector(${JSON.stringify(sel)})`);
    await typeLines(LONG.split('\n'));
    await sleep(300);
    const fb = await fieldFacts(sel);
    ok(`B-c507 (${lang}) ${where}: at 400 characters the box says its bound («${BOUND_WORDS}») and stops growing at six lines, then scrolls`, !!fb && fb.value === LONG && LONG.length === 400 && fb.bound === BOUND_WORDS && fb.sh > fb.ch + 1 && routes.length === 0, { fb: fb && { ...fb, value: fb.value.length }, routes });
    await p.shot(`reason-box-${kind}-3-bound-${lang}.png`, card);
    await p.cdp('Input.insertText', { text: 'x' });
    const fx = await fieldFacts(sel);
    ok(`B-c507 (${lang}) ${where}: a 401st character is not taken (the box keeps the 400)`, !!fx && fx.value === LONG, fx && fx.value.length);
    await enter(0);
    for (let i = 0; i < 40 && !routes.length; i++) await sleep(50);
    const sent = routes.length === 1 ? routes[0].body.reason : null;
    ok(`B-c507 (${lang}) ${where}: a plain Enter sends the 400 characters, their lines as typed`, routes.length === 1 && sent === LONG, { n: routes.length, len: sent && sent.length });
    // ── THE REFUSAL AS THE AGENT READS IT (once, in the English page): the receipt's own words, built by the REAL receipt function
    // from the reason the page posted (src/channel-policy.js renderReceiptBlock / src/channel-api-card.js receiptText), drawn
    // here as text for the picture — a plant of the view, never of the words ──
    if (lang === 'en' && sent) {
      const text = kind === 'outbox'
        ? require(path.join(REPO, 'src/channel-policy.js')).renderReceiptBlock({ status: 'rejected', proposalId: 'pr-follow-1', adapterId: 'lark:a', convId: 'oc_dana', reason: sent }, { adapterLabel: 'Lark', title: 'Product room' })
        : require(path.join(REPO, 'src/channel-api-card.js')).receiptText({ id: 'api-follow', method: 'POST', host: 'open.feishu.cn', path: '/open-apis/im/v1/messages', credLabel: 'Lark · ops', status: 'rejected', reason: sent });
      ok(`B-c507 ${where}: the refusal as the agent reads it carries all 400 characters, their lines as typed`, kind === 'outbox' ? text.includes(`reason: ${LONG}`) : text.includes(`"${LONG}"`), text.slice(0, 900));
      await p.ev(`(() => { const pre = document.createElement('pre'); pre.id = 'vf-agent-receipt'; pre.textContent = ${JSON.stringify(text)}; pre.style.cssText = 'white-space: pre-wrap; max-width: 760px; margin: 16px; padding: 12px; font: 12px/1.45 monospace; color: var(--text); background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--radius-sm); position: relative; z-index: 5'; document.body.prepend(pre); window.scrollTo(0, 0); return true; })()`);
      await p.shot(`reason-box-${kind}-4-agent-receipt.png`, '#vf-agent-receipt');
      await p.ev(`(() => { document.getElementById('vf-agent-receipt')?.remove(); return true; })()`);
    }
    routes.length = 0;
  }
  // ── THE ONE-LINE CARD (a reaction's): its receipt is ONE line (spec §5.3), so its box stops at 200 (P.INLINE_REASON_READ_MAX);
  // Shift+Enter makes a new line IN THE BOX, which the agent reads as a space ──
  {
    const RX = { id: 'pr-follow-rx', kind: 'reaction', draftedBy: { kind: 'agent', id: 'agent-1', name: 'Worker' }, reaction: { op: 'add', key: 'THUMBSUP', glyph: '👍', msg: 'om_1', quote: { author: 'Ada', text: 'ship it' } }, policy: { mode: 'review', reasons: ['reaction-policy'] } };
    const sel = '.chan-prop-rejectbox textarea.chan-opt-input';
    const S200 = [1, 2, 3].map((n) => L(n, 49)).concat([L(4, 50)]).join('\n');   // 200 characters on four lines
    const RB = lang === 'zh' ? '最多 200 个字符' : 'At most 200 characters';
    routes.length = 0;
    await p.ev(`window.__outbox('', ${JSON.stringify(RX)})`);
    await p.clickSel('.chan-prop [data-reject]');
    const focused = await p.until(`document.activeElement === document.querySelector(${JSON.stringify(sel)})`);
    await typeLines(S200.split('\n'));
    await sleep(300);
    const fr = await fieldFacts(sel);
    ok(`B-c507 (${lang}) the one-line card (a reaction's): Shift+Enter makes a new line in its box, nothing sent; at 200 characters the box says its bound («${RB}»)`, gateOf(focused) && S200.length === 200 && !!fr && fr.value === S200 && fr.bound === RB && routes.length === 0, { fr: fr && { ...fr, value: fr.value.length }, routes });
    await p.shot(`reason-box-reaction-200-${lang}.png`, '.chan-prop');
    await enter(0);
    for (let i = 0; i < 40 && !routes.length; i++) await sleep(50);
    const sentR = routes.length === 1 ? routes[0].body.reason : null;
    ok(`B-c507 (${lang}) the one-line card: a plain Enter sends its 200 characters as typed`, routes.length === 1 && sentR === S200, { n: routes.length, len: sentR && sentR.length });
    if (lang === 'en' && sentR) {
      const text = require(path.join(REPO, 'src/channel-policy.js')).renderReceiptBlock({ status: 'rejected', kind: 'reaction', reaction: RX.reaction, proposalId: RX.id, adapterId: 'lark:a', convId: 'oc_dana', reason: sentR }, { adapterLabel: 'Lark', title: 'Product room' });
      ok('B-c507 the one-line card: the agent reads the refusal as ONE line — every character, its new lines as spaces', text.includes(`(${S200.replace(/\n/g, ' ')})`), text);
      await p.ev(`(() => { const pre = document.createElement('pre'); pre.id = 'vf-agent-receipt'; pre.textContent = ${JSON.stringify(text)}; pre.style.cssText = 'white-space: pre-wrap; max-width: 760px; margin: 16px; padding: 12px; font: 12px/1.45 monospace; color: var(--text); background: var(--bg-input); border: 1px solid var(--border); border-radius: var(--radius-sm); position: relative; z-index: 5'; document.body.prepend(pre); window.scrollTo(0, 0); return true; })()`);
      await p.shot('reason-box-reaction-agent-receipt.png', '#vf-agent-receipt');
      await p.ev(`(() => { document.getElementById('vf-agent-receipt')?.remove(); return true; })()`);
    }
    routes.length = 0;
  }
}

console.log('① desk 1280 — the boxes the owner named, and the rest of the client: focus ⇒ the microphone beside the field ⇒ the words at the caret, nothing committed');
{
  const p = await page(1280, 860);
  ok('followFocus() binds once (a second call is a no-op)', p.started === true && (await p.ev('window.__follow()')) === false);
  // — the Outbox proposal's REJECT reason box: it had NO microphone (the owner's 「拒绝」) —
  await p.ev(`window.__outbox('The quarterly numbers are in — shall I post them to the product room?')`);
  await p.clickSel('.chan-prop [data-reject]');
  const rj = '.chan-prop-rejectbox textarea.chan-opt-input';
  await p.until(`document.activeElement === document.querySelector(${JSON.stringify(rj)})`);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g1 = await geo(p, rj);
  ok('the Outbox proposal\'s REJECT reason box (focused by Reject…) has a microphone — BESIDE the field (not over it), inside the view, on top, an SVG; ONE', gateOf(g1.mic) && !g1.overField && gateOf(g1.inView) && gateOf(g1.onTop) && gateOf(g1.svg) && gateOf(g1.focused) && g1.n === 1, g1);
  judged['channel-api-card-view.js field outbox'] = await p.ev(`window.__judge(${JSON.stringify(rj)})`);   // (B-c507: the Outbox's box is reasonBox's text area; a key's third word is a label)
  await p.shot('follow-reject.png', '.chan-prop');
  const d1 = await dictate(p, rj);
  ok('dictated into the reject box: the words land AT THE CARET ("Hello DICTATEDworld"), `input` fired, the field kept the focus through both presses (no blur)', gateOf(d1.recording) && gateOf(d1.landed) && gateOf(d1.focusRec) && gateOf(d1.focused) && gateOf(noBlur(d1)) && verdictOf(inputFired(d1)), d1);
  ok('…and NOTHING is committed: no Enter, no reject request (the Outbox reject box sent on an Enter once — chat-enter-keys.js, 2026-10-14)', gateOf(noEnter(d1)) && routes.length === 0, { routes, ev: d1.events });
  const ph1 = await p.ev(`document.querySelector(${JSON.stringify(rj)}).placeholder`);
  ok('the dictation\'s context = the box\'s label (its placeholder, 「理由（agent 会读到）」) + the card\'s words (≤ 600 chars), no conversation', !!d1.call && d1.call.context.title === ph1 && gateOf(/quarterly numbers are in/.test(d1.call.context.text || '')) && (d1.call.context.text || '').length <= 600 && d1.call.context.before === 'Hello ' && d1.call.context.after === 'world', d1.call && d1.call.context);
  await p.clickSel('.chan-prop-rejectbox .mounts-btn-primary');
  for (let i = 0; i < 40 && !routes.length; i++) await sleep(50);
  ok('the person\'s own Reject then sends the dictated reason (the box\'s value is real)', routes.length === 1 && gateOf(/\/reject$/.test(routes[0].url)) && routes[0].body.reason === 'Hello DICTATEDworld', routes);
  await p.until(`!document.querySelector(${JSON.stringify(MIC)})`, 2000);
  ok('the field gone with the card\'s re-render or its blur ⇒ no microphone left behind', verdictOf(await p.ev(`!document.querySelector(${JSON.stringify(MIC)})`)));
  routes.length = 0;
  // — the Outbox EDIT box: its own in-field microphone (voiceField), no second one —
  await p.ev(`window.__outbox('Draft: the numbers are in.')`);
  await p.clickSel('.chan-prop [data-edit]');
  await p.until(`document.activeElement === document.querySelector('.chan-prop-edit')`);
  await sleep(200);
  const g2 = await p.ev(`(() => { const f = document.querySelector('.chan-prop-edit'), b = f.parentElement.querySelector(':scope > .voice-btn'); const r = b && b.getBoundingClientRect(); return { wrapped: f.parentElement.classList.contains('voice-field'), own: !!b && r.width > 0, follow: document.querySelectorAll('.voice-follow:not([hidden])').length }; })()`);
  ok('the Outbox EDIT box (the owner\'s 「编辑」, measured): its own microphone inside the box (voiceField) — the follower adds NO second one', gateOf(g2.wrapped) && gateOf(g2.own) && g2.follow === 0, g2);
  judged['channel-outbox.js editor'] = await p.ev(`window.__judge('.chan-prop-edit')`);
  await p.ev(`(() => { const f = document.querySelector('.chan-prop-edit'); f.value = 'Draft: the numbers are in.'; f.setSelectionRange(6, 6); return true; })()`);
  answers.length = 0; answers.push(' EDITED');
  await p.clickSel('.chan-prop-edit + .voice-btn');
  await p.until(`!!document.querySelector('.chan-prop-edit + .voice-btn.recording')`);
  await sleep(250);
  await p.clickSel('.chan-prop-edit + .voice-btn .voice-time');
  ok('…dictated through it: the words at the caret, nothing approved', gateOf(await p.until(`document.querySelector('.chan-prop-edit').value === 'Draft: EDITED the numbers are in.'`)) && routes.length === 0, await p.ev(`document.querySelector('.chan-prop-edit').value`));
  // — the API proposal's reject popover —
  await p.ev('window.__api()');
  await p.clickSel('.chan-api-reject');
  await p.until(`document.activeElement === document.querySelector('.chan-api-why')`);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g3 = await geo(p, '.chan-api-why');
  judged['channel-api-card-view.js field api'] = await p.ev(`window.__judge('.chan-api-why')`);
  const d3 = await dictate(p, '.chan-api-why');
  ok('the API proposal\'s reject popover: a microphone beside its box; the words at the caret; the popover still open, nothing rejected', gateOf(g3.mic) && !g3.overField && gateOf(d3.landed) && gateOf(d3.focused) && gateOf(noBlur(d3)) && (gateOf(await p.ev(`!!document.querySelector('.chan-api-reject-pop')`))) && routes.length === 0, { g3, d3 });
  await reasonScene(p, 'zh');   // B-c507: the reason box's real keys and its pictures (zh)
  // — the chat question card's own answer: a dictated line break is a SPACE (no Enter), the card's rule runs —
  await p.ev('window.__ask()');
  await p.clickSel('.chat-ask-custom');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g4 = await geo(p, '.chat-ask-custom');
  judged['chat-renderers.js customInput'] = await p.ev(`window.__judge('.chat-ask-custom')`);
  const d4 = await dictate(p, '.chat-ask-custom', { value: '', caret: 0, answer: 'the follower\nbranch', want: 'the follower branch' });
  const submit = await p.ev(`(() => { const b = [...document.querySelectorAll('.chat-permission-inline button')].find((x) => /提交|Submit/.test(x.textContent)); return b ? { disabled: b.disabled } : null; })()`);
  ok('the chat question card\'s own answer: a microphone beside it; a dictated line break becomes a space (a one-line box never takes an Enter)', gateOf(g4.mic) && !g4.overField && gateOf(d4.landed) && verdictOf(noEnter(d4)), { g4, d4 });
  ok('…its own rule ran (input ⇒ the answer is selected, Submit enabled) and NOTHING was submitted (no permission-response sent)', gateOf(inputFired(d4)) && gateOf(submit) && submit.disabled === false && (await p.ev('window.__sends.length')) === 0, { submit, sends: await p.ev('window.__sends') });
  // — a createModalShell showInputDialog box: the microphone and its chip OVER the modal's backdrop —
  await p.ev('window.__dialog()');
  await p.until(`document.activeElement && document.activeElement.matches('.dialog-overlay input')`);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g5 = await geo(p, '.dialog-overlay input');
  judged['utils.js input'] = await p.ev(`window.__judge('.dialog-overlay input')`);
  await p.shot('follow-dialog.png', '.dialog-overlay .dialog');
  const d5 = await dictate(p, '.dialog-overlay input', { value: '', caret: 0, answer: 'Planning board' });
  const chipTop = await p.ev(`(() => { const c = document.querySelector('.voice-chip-float:not(.hidden)'), m = document.querySelector('.voice-follow'); if (!c || !m) return null; const b = c.getBoundingClientRect(), q = m.getBoundingClientRect(); const e = document.elementFromPoint(b.left + 4, b.top + b.height / 2); return { onTop: !!e && !!e.closest('.voice-chip-float'), fixed: getComputedStyle(c).position === 'fixed', above: b.bottom <= q.top + 1, right: Math.abs(b.right - q.right) < 2 }; })()`);
  ok('showInputDialog\'s box: the microphone stands over the modal\'s backdrop (on top at its centre), beside the box', gateOf(g5.mic) && gateOf(g5.onTop) && !g5.overField && verdictOf(g5.inView), g5);
  ok('…the words land, the dialog is NOT answered (no Enter) and its "已插入 · 撤销" chip floats ABOVE its microphone (right edges aligned, fixed) over the backdrop — chat.css\'s composer chip rule no longer wins the cascade', gateOf(d5.landed) && gateOf(noEnter(d5)) && (await p.ev('window.__answer')) === 'pending' && !!chipTop && gateOf(chipTop.onTop) && gateOf(chipTop.fixed) && gateOf(chipTop.above) && verdictOf(chipTop.right), { d5, chipTop, answer: await p.ev('window.__answer') });
  // CONTROL: the base's one-class rule (the selector switched back in place, then restored) — chat.css wins: the chip is
  // absolute at the page's LEFT edge with z-index 20, under the dialog's backdrop
  const ctl = await p.ev(`(() => { for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; } for (const r of rules) if (r.selectorText === '.voice-chip.voice-chip-float') { r.selectorText = '.voice-chip-float'; const c = document.querySelector('.voice-chip-float:not(.hidden)'); const st = getComputedStyle(c), b = c.getBoundingClientRect(); const e = document.elementFromPoint(b.left + 4, b.top + b.height / 2); const out = { position: st.position, z: st.zIndex, left: Math.round(b.left), onTop: !!e && !!e.closest('.voice-chip-float') }; r.selectorText = '.voice-chip.voice-chip-float'; return out; } } return null; })()`);
  ok('CONTROL (the base\'s one-class .voice-chip-float): the chip is absolute at the page\'s left edge, z-index 20, under the backdrop', !!ctl && ctl.position === 'absolute' && ctl.z === '20' && ctl.left < 4 && ctl.onTop === false, ctl);
  await p.clickSel('.dialog-overlay .btn-create');
  ok('…the person\'s OK answers it with the dictated name', verdictOf(await p.until(`window.__answer === 'Planning board'`, 3000)), await p.ev('window.__answer'));
  // — a settings text row: the words land; its onchange saves at the blur —
  await p.ev('window.__settingsRow()');
  const SR = '.settings-content input.settings-input-text';
  ok('a settings text row is drawn (「Upload files to」 — chat.uploadDir)', verdictOf(await p.until(`!!document.querySelector(${JSON.stringify(SR)})`, 4000)));
  await p.clickSel(SR);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g6 = await geo(p, SR);
  judged['settings-ui.js input'] = await p.ev(`window.__judge(${JSON.stringify(SR)})`);
  const d6 = await dictate(p, SR, { value: '/home/u/uploads', caret: 15, answer: '/voice' });
  await p.clickAt(1200, 840);
  ok('a settings text row: a microphone beside it; the words at the caret; its own onchange saves them once the box is left (as after typing)', gateOf(g6.mic) && !g6.overField && gateOf(d6.landed) && (verdictOf(await p.until(`window.__vals['chat.uploadDir'] === '/home/u/uploads/voice'`, 3000))), { g6, d6, vals: await p.ev('window.__vals') });
  ok('…and the microphone goes with the blur', verdictOf(await p.until(`!document.querySelector(${JSON.stringify(MIC)})`, 2000)));
  // — the theme editor's name —
  await p.ev('window.__theme()');
  ok('the theme editor opens', verdictOf(await p.until(`!!document.querySelector('.theme-editor-name')`, 4000)));
  await p.clickSel('.theme-editor-name');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const g7 = await geo(p, '.theme-editor-name');
  judged['theme-editor.js nameInput'] = await p.ev(`window.__judge('.theme-editor-name')`);
  const d7 = await dictate(p, '.theme-editor-name', { value: '', caret: 0, answer: 'Dusk' });
  ok('the theme editor\'s name: a microphone beside it, the words in it', gateOf(g7.mic) && !g7.overField && gateOf(d7.landed) && verdictOf(d7.focused), { g7, d7 });
  // — the For-you row's reply: its own microphone, no follower —
  await p.ev('window.__fy()');
  await p.clickSel('#user-todos-popup .ut-reply-input');
  await sleep(250);
  const g8 = await p.ev(`(() => { const f = document.querySelector('#user-todos-popup .ut-reply-input'); return { own: !!f.parentElement.querySelector(':scope > .voice-btn'), focused: document.activeElement === f, follow: document.querySelectorAll('.voice-follow:not([hidden])').length }; })()`);
  ok('the For-you row\'s reply box: its own microphone (voiceField), focused — no second microphone from the follower', gateOf(g8.own) && gateOf(g8.focused) && g8.follow === 0, g8);
  // — a contenteditable: a Range at the caret —
  await p.ev('window.__ce()');
  await p.clickSel('.zz-ce');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const d9 = await dictate(p, '.zz-ce', { ce: true });
  ok('a [contenteditable]: a microphone; the words at the caret (a Range — insertText), `input` fired, the focus kept', gateOf(d9.landed) && gateOf(d9.focused) && verdictOf(inputFired(d9)), d9);
  // — a type=email box: no caret API ⇒ at its end —
  await p.ev('window.__email()');
  await p.clickSel('.zz-email');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const d10 = await dictate(p, '.zz-email', { want: 'Hello worldDICTATED' });
  ok('a type=email box (no caret API in Chrome): the words at its end, never an exception', gateOf(d10.landed) && verdictOf(d10.focused), d10);
  ok('no page error on the desk legs', (await p.ev('window.__errs')).length === 0, await p.ev('window.__errs'));
  p.close();
}

console.log('①b B-c507 — a refusal\'s reason box in English: the same real keys, its pictures (en)');
{
  const p = await page(1280, 860, { lang: 'en' });
  await reasonScene(p, 'en');
  p.close();
}

console.log('② the exclusions are the predicate\'s — the vault\'s password, the terminal; the composer keeps its own');
{
  const p = await page(1280, 860);
  await p.ev('window.__vault()');
  const pw = '#vault-unlock-pw';
  ok('the vault\'s unlock dialog: its second-password box is focused…', gateOf(await p.until(`!!document.querySelector('${pw}')`, 4000)) && (gateOf(await p.clickSel(pw))) && (verdictOf(await p.until(`document.activeElement === document.querySelector('${pw}')`))));
  await sleep(400);
  judged['vault-unlock.js i'] = await p.ev(`window.__judge('${pw}')`);
  ok('…and gets NO microphone (secret — type=password)', (await p.ev(`document.querySelectorAll('.voice-follow').length`)) === 0 && gateOf(judged['vault-unlock.js i']) && judged['vault-unlock.js i'].why === 'secret', judged['vault-unlock.js i']);
  await p.ev('window.__term()');
  ok('a real xterm terminal holds the focus (its helper textarea)…', verdictOf(await p.until(`document.activeElement && document.activeElement.classList.contains('xterm-helper-textarea')`, 4000)));
  await sleep(400);
  const tj = await p.ev(`window.__judge('.xterm-helper-textarea')`);
  ok('…and gets NO microphone (terminal)', (await p.ev(`document.querySelectorAll('.voice-follow').length`)) === 0 && gateOf(tj) && tj.why === 'terminal', tj);
  await p.ev('window.__composer()');
  await p.clickSel('.chat-view textarea');
  await sleep(400);
  const cg = await p.ev(`(() => ({ focused: document.activeElement === document.querySelector('.chat-view textarea'), own: !!document.querySelector('.chat-view .chat-voice-btn'), follow: document.querySelectorAll('.voice-follow').length }))()`);
  ok('the chat composer keeps ITS microphone (placement chat, richer facts) — the follower adds none', gateOf(cg.focused) && gateOf(cg.own) && cg.follow === 0, cg);
  p.close();
}

console.log('③ the press: a popover stays open; blur / removal ⇒ gone; a recording outlives a blur; voice off ⇒ absent');
{
  const p = await page(1280, 860);
  await p.ev('window.__pop()');
  await p.clickSel('.zz-pop-input');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  const d = await dictate(p, '.zz-pop-input', { value: '', caret: 0, answer: 'Renamed' });
  ok('a field inside a createPopover popover: the presses on the follower\'s microphone are no outside press — the popover stays open, the words land', gateOf(d.landed) && (verdictOf(await p.ev(`!!document.querySelector('.zz-follow-pop') && document.querySelector('.zz-follow-pop').isConnected`))), d);
  // blur ⇒ gone
  await p.clickAt(1200, 840);
  ok('a blur (a press elsewhere) ⇒ the microphone is gone', verdictOf(await p.until(`!document.querySelector('.voice-follow')`, 2000)));
  // removal while focused ⇒ gone
  await p.ev('window.__dialog()');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  await p.ev(`document.querySelector('.dialog-overlay').remove(), true`);
  ok('the field removed while it holds the focus (a dialog closed by a script) ⇒ the microphone is gone too', verdictOf(await p.until(`!document.querySelector('.voice-follow')`, 2000)));
  // a recording outlives a blur and lands in ITS field
  await p.ev('window.__api()');
  await p.clickSel('.chan-api-reject');
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  await p.ev(`(() => { const f = document.querySelector('.chan-api-why'); f.value = 'too wide'; f.setSelectionRange(8, 8); return true; })()`);
  answers.length = 0; answers.push(' — ask first');
  await p.clickSel(MIC);
  await p.until(`!!document.querySelector('.voice-follow .voice-btn.recording')`);
  await p.ev(`(() => { const o = document.createElement('input'); o.className = 'zz-other'; o.style.cssText = 'position:absolute;left:40px;top:40px'; document.getElementById('stage').appendChild(o); o.focus(); return true; })()`);
  await sleep(200);
  const mid = await p.ev(`({ host: !!document.querySelector('.voice-follow .voice-btn.recording'), n: document.querySelectorAll('.voice-follow').length })`);
  await p.clickSel('.voice-follow .voice-btn .voice-time');
  const landed = await p.until(`document.querySelector('.chan-api-why').value === 'too wide — ask first'`);
  ok('a recording outlives a blur: its microphone stays (one), the words land in ITS field (unfocused: a range edit)', gateOf(mid.host) && mid.n === 1 && verdictOf(landed), { mid, value: await p.ev(`document.querySelector('.chan-api-why').value`) });
  ok('…then the microphone follows the field that holds the focus now', verdictOf(await p.until(`(() => { const h = document.querySelector('.voice-follow:not([hidden])'); const o = document.querySelector('.zz-other'); if (!h || !o) return false; const a = h.getBoundingClientRect(), b = o.getBoundingClientRect(); return Math.abs(a.right - b.right) < 60 || Math.abs(a.left - b.right) < 60; })()`, 3000)));
  // voice input off ⇒ absent
  await p.ev(`window.__notePlugins([{ id: 'voice-input', enabled: false }]), true`);
  await p.ev('window.__email()');
  await p.clickSel('.zz-email');
  await sleep(300);
  ok('voice input off (the plugins-updated broadcast) ⇒ the follower\'s microphone is ABSENT (not greyed)', verdictOf(await p.ev(`[...document.querySelectorAll('.voice-follow')].every((h) => getComputedStyle(h).display === 'none')`)));
  await p.ev(`window.__notePlugins([{ id: 'voice-input', enabled: true }]), true`);
  ok('…and back with the broadcast', verdictOf(await p.until(`!!document.querySelector('.voice-follow') && getComputedStyle(document.querySelector('.voice-follow')).display !== 'none'`, 2000)));
  ok('no page error on the press legs', (await p.ev('window.__errs')).length === 0, await p.ev('window.__errs'));
  p.close();
  // MUTANTS: the window-capture guard removed — the closer's own voice fact still keeps the popover (lane
  // phone-tray-voice-done: a press on the voice UI is never an outside press); the voice fact removed too ⇒ it closes
  const popAfterPress = async (b) => {
    const m = await page(1280, 860, { b });
    await m.ev('window.__pop()');
    await m.clickSel('.zz-pop-input');
    await m.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
    await m.clickSel(MIC);
    await sleep(300);
    const open = await m.ev(`!!document.querySelector('.zz-follow-pop')`);
    m.close();
    return open;
  };
  ok('MUTANT (the press guard removed): the popover STILL stays open — the outside-press closer\'s own voice fact keeps it too', verdictOf(await popAfterPress('mutant')));
  ok('MUTANT 2 (the guard AND the closer\'s voice fact removed): the same press closes the popover — the two layers are what keep it', !(await popAfterPress('mutant2')));
}

console.log('④ phone (touch) — a tap on the reject box: a 40-px microphone outside the field, in the view, clear of the keyboard-yield strip; a tap on it keeps the focus');
for (const [w, h] of [[390, 844], [375, 812]]) {
  const p = await page(w, h, { touch: true });
  await p.ev(`window.__outbox('The quarterly numbers are in — shall I post them to the product room?')`);
  await p.tapSel('.chan-prop [data-reject]');
  const rj = '.chan-prop-rejectbox textarea.chan-opt-input';
  await p.until(`document.activeElement === document.querySelector(${JSON.stringify(rj)})`);
  // the keyboard-yield strip (the chat's "your keys come here" line) right above the box
  await p.ev(`(() => { const s = document.createElement('div'); s.className = 'chat-kbd-yield'; s.textContent = '你在给 agent 打字（浏览器仍由你驾驶）'; document.querySelector('.chan-prop-rejectbox').before(s); return true; })()`);
  await p.tapSel(rj);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  await sleep(150);
  const g = await geo(p, rj);
  const strip = await p.ev(`(() => { const m = document.querySelector('.voice-follow').getBoundingClientRect(), s = document.querySelector('.chat-kbd-yield').getBoundingClientRect(); return { over: m.left < s.right && s.left < m.right && m.top < s.bottom && s.top < m.bottom }; })()`);
  ok(`${w}×${h}: a TAP on the reject box ⇒ a microphone ≥ 40×40, outside the field, inside the view, on top`, gateOf(g.mic) && g.w >= 40 && g.h >= 40 && !g.overField && gateOf(g.inView) && gateOf(g.onTop) && verdictOf(g.focused), g);
  ok(`${w}×${h}: …never over the keyboard-yield strip`, strip.over === false, { strip, side: g.side });
  const d = await dictate(p, rj);
  ok(`${w}×${h}: a TAP on it records, a tap stops — the box keeps the focus (the keyboard stays), the words at the caret, nothing sent`, gateOf(d.recording) && gateOf(d.focusRec) && gateOf(d.landed) && gateOf(d.focused) && gateOf(noBlur(d)) && routes.length === 0, d);
  const ch = await p.ev(`(() => { const c = document.querySelector('.voice-chip-float:not(.hidden)'), f = document.querySelector(${JSON.stringify(rj)}); if (!c) return null; const b = c.getBoundingClientRect(), r = f.getBoundingClientRect(); return { over: b.left < r.right && r.left < b.right && b.top < r.bottom && r.top < b.bottom, inView: b.top >= 0 && b.bottom <= innerHeight, side: document.querySelector('.voice-follow').dataset.side }; })()`);
  ok(`${w}×${h}: …its 已插入 · 撤销 chip never lies over the words it just wrote (the far side of the microphone)`, !!ch && ch.over === false && verdictOf(ch.inView), ch);
  await p.shot(`follow-phone-${w}.png`, '.chan-prop');
  // the owner's 「编辑」 on the phone: the Outbox Edit… box keeps its OWN microphone (voiceField), ≥ 40×40, inside the box
  await p.tapSel('.chan-prop [data-edit]');
  await p.until(`!!document.querySelector('.chan-prop-edit')`);
  const eg = await p.ev(`(() => { const f = document.querySelector('.chan-prop-edit'), b = f.parentElement.querySelector(':scope > .voice-btn'); if (!b) return null; const q = b.getBoundingClientRect(), r = f.getBoundingClientRect(); return { w: q.width, h: q.height, inBox: q.left >= r.left - 1 && q.right <= r.right + 1 && q.top >= r.top - 1 && q.bottom <= r.bottom + 1, follow: document.querySelectorAll('.voice-follow:not([hidden])').length }; })()`);
  ok(`${w}×${h}: the Outbox Edit… box (the owner's 「编辑」) has its own microphone on the phone — ≥ 40×40 inside the box, no second one`, !!eg && eg.w >= 40 && eg.h >= 40 && gateOf(eg.inBox) && eg.follow === 0, eg);
  ok(`${w}×${h}: no page error`, (await p.ev('window.__errs')).length === 0, await p.ev('window.__errs'));
  p.close();
}

console.log('④b the owner\'s phone 448×850 (touch) — the Report a problem box (the incident recorder\'s dialog): the follower\'s microphone over the modal, the words in the box');
{
  const p = await page(448, 850, { touch: true });
  await p.ev('window.__report()');
  const rp = '.dialog-overlay .dialog-body textarea.dialog-input';
  await p.until(`!!document.querySelector(${JSON.stringify(rp)})`);
  await p.tapSel(rp);
  await p.until(`!!document.querySelector(${JSON.stringify(MIC)})`, 3000);
  await sleep(150);
  const g = await geo(p, rp);
  const rt = await p.ev(`window.__judge(${JSON.stringify(rp)})`);
  ok('448×850: a TAP on the Report a problem box (a dictation target by the predicate) ⇒ the follower\'s microphone ≥ 40×40, outside the box, inside the screen, ON TOP of the modal (its centre hits the microphone, not the dialog)', !!rt && gateOf(rt.ok) && gateOf(g.mic) && g.w >= 40 && g.h >= 40 && !g.overField && gateOf(g.inView) && gateOf(g.onTop) && verdictOf(g.focused), { g, rt });
  const posts0 = routes.length;
  const d = await dictate(p, rp, { value: '', caret: 0, answer: 'The tray closed when I stopped the dictation' });
  ok('448×850: a TAP records, a tap stops — the words land in the Report a problem box, which keeps the focus; the dialog stays and nothing is captured', gateOf(d.recording) && gateOf(d.focusRec) && gateOf(d.landed) && gateOf(d.focused) && gateOf(noBlur(d)) && (gateOf(await p.ev(`!!document.querySelector(${JSON.stringify(rp)})`))) && routes.length === posts0, d);
  await p.shot('follow-report-448.png', '.dialog-overlay .dialog');
  ok('448×850: no page error', (await p.ev('window.__errs')).length === 0, await p.ev('window.__errs'));
  p.close();
}

console.log('⑤ RED CONTROL = the base\'s shape (the follower unexported in a patched copy): the same reject box has NO microphone');
{
  const p = await page(1280, 860, { b: 'base' });
  ok('the control bundle has no followFocus (voice-input.base-shape.js: today\'s file, the follower unexported)', p.started === 'absent', p.started);
  await p.ev(`window.__outbox('The quarterly numbers are in — shall I post them to the product room?')`);
  await p.clickSel('.chan-prop [data-reject]');
  await p.until(`document.activeElement === document.querySelector('.chan-prop-rejectbox textarea')`);
  await sleep(800);
  const base = await p.ev(`(() => { const f = document.querySelector('.chan-prop-rejectbox textarea'), r = f.getBoundingClientRect(); const near = [...document.querySelectorAll('.chat-voice-btn')].filter((b) => { const q = b.getBoundingClientRect(); return q.width > 0 && Math.abs(q.top - r.top) < 80; }).length; return { focused: document.activeElement === f, mics: near }; })()`);
  ok('BASE SHAPE: the focused reject box has no microphone at all — the check ① proves is RED without the follower', gateOf(base.focused) && base.mics === 0, base);
  p.close();
}

console.log('⑦ A FOLLOWER NEVER POLLS LAYOUT — the Report a problem box focused, nothing moving: 0 placements, 0 forced layouts in 5 s; the same while another pane scrolls; its signals');
{
  const RP = '.dialog-overlay .dialog-body textarea.dialog-input';
  // THE FOLLOWER'S OWN HIT TESTS = its placements: placeFollow makes exactly one document.elementsFromPoint call (underPoint) and
  // nothing else on this page calls it (geo() reads elementFromPoint) — counted in the page. A trace's HitTest events also hold
  // Chrome's own (hover after a scroll, the cursor): printed, not judged. A forced layout = a trace Layout with a JS stack. Beside
  // them: requestAnimationFrame callbacks that ran (the follower places in one), the timers armed after the focus, visibility.
  const COUNT = `(() => { if (window.__vfWrapped) return true; window.__vfWrapped = true; const V = window.__vf = { hits: 0, rafs: 0, intervals: 0 };
    const f = Document.prototype.elementsFromPoint; Document.prototype.elementsFromPoint = function (...a) { V.hits++; return f.apply(this, a); };
    const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf((t) => { V.rafs++; return cb(t); });
    const si = window.setInterval.bind(window); window.setInterval = (...a) => { V.intervals++; return si(...a); };
    return true; })()`;
  const SCROLLER = `(() => { const d = document.createElement('div'); d.id = 'zz-other-pane'; d.style.cssText = 'position:fixed;left:0;top:0;width:260px;height:300px;overflow:auto;z-index:1'; d.innerHTML = Array.from({ length: 400 }, (_, i) => '<p>line ' + i + '</p>').join(''); document.body.appendChild(d); return true; })()`;
  const DRIVE = `(() => { const d = document.getElementById('zz-other-pane'); window.__vfDrive = setInterval(function vfDrive() { d.scrollTop = (d.scrollTop + 9) % 4000; }, 40); return true; })()`;
  const STOP = `(clearInterval(window.__vfDrive), true)`;
  const V0 = `(() => { const v = window.__vf; v.hits = 0; v.rafs = 0; v.intervals = 0; return true; })()`;
  const VREAD = `({ ...window.__vf, visible: document.visibilityState, focus: document.hasFocus() })`;
  const cost = (evs) => {
    if (!evs) return null;
    const forced = evs.filter((e) => e.name === 'Layout' && e.args && e.args.beginData && e.args.beginData.stackTrace && !e.args.beginData.stackTrace.some((f) => /^vf(Drive|Drag|Stream)$/.test(f.functionName)));
    return { chromeHitTests: evs.filter((e) => e.name === 'HitTest' && e.ph !== 'E').length, forcedLayouts: forced.length, stacks: forced.slice(0, 3).map((e) => e.args.beginData.stackTrace.slice(0, 3).map((f) => f.functionName || '(anon)').join(' < ')) };
  };
  const window5 = async (p) => { await p.ev(V0); const evs = await p.trace(5000); return { ...cost(evs), ...(await p.ev(VREAD)) }; };
  const scene = async (b) => {
    const p = await page(1280, 860, { b });
    await p.cdp('Page.bringToFront');
    // (the bundle this scene asked for is the one the page runs — a mutant page that fell back to page.js judged nothing)
    ok(`⑦ the «${b}» page runs ${b}.js`, verdictOf(await p.ev(`[...document.scripts].some((s) => s.src.endsWith('/${b}.js'))`)));
    await p.ev(COUNT);
    await p.ev('window.__report()');
    await p.until(`!!document.querySelector(${JSON.stringify(RP)})`);
    await p.ev(SCROLLER);
    await p.ev(V0);
    await p.clickSel(RP);
    const shown = await p.until(`!!document.querySelector(${JSON.stringify(MIC)}) && document.activeElement === document.querySelector(${JSON.stringify(RP)})`, 3000);
    await sleep(1000); // the first placement and the observers' first deliveries
    const armed = await p.ev(VREAD);
    const idle = await window5(p);
    await p.ev(DRIVE);
    await sleep(300);
    const scroll = { ...(await window5(p)), scrolled: await p.ev(`document.getElementById('zz-other-pane').scrollTop > 0`) };
    await p.ev(STOP);
    return { p, shown, armed, idle, scroll };
  };
  const g = await scene('page');
  console.log(`    after the focus (1 s): ${JSON.stringify(g.armed)}`);
  console.log(`    nothing moving 5 s: ${JSON.stringify(g.idle)}`);
  console.log(`    another pane scrolling 5 s: ${JSON.stringify(g.scroll)}`);
  ok('⑦ the Report a problem box focused ⇒ the follower\'s microphone shows', verdictOf(g.shown));
  ok('⑦ the focus arms NO timer (0 setInterval in the second after it)', g.armed.intervals === 0, g.armed);
  ok('⑦ NOTHING MOVING, 5 s after the first placement: the follower places 0 times (0 hit tests of its own) and forces 0 layouts', g.idle.hits === 0 && g.idle.forcedLayouts === 0, g.idle);
  ok('⑦ ANOTHER PANE SCROLLING (not an ancestor of the field), 5 s: the follower places 0 times and forces 0 layouts', gateOf(g.scroll.scrolled) && g.scroll.hits === 0 && g.scroll.forcedLayouts === 0, g.scroll);
  const p = g.p;
  const g0 = await geo(p, RP);
  ok('⑦ …and the microphone still stands beside the box (outside it, in the view, on top), the box focused', gateOf(g0.mic) && !g0.overField && gateOf(g0.inView) && gateOf(g0.onTop) && verdictOf(g0.focused), g0);
  const rel = () => p.ev(`(() => { const m = document.querySelector('.voice-follow').getBoundingClientRect(), f = document.querySelector(${JSON.stringify(RP)}).getBoundingClientRect(); return { dx: Math.round(m.left - f.left), dy: Math.round(m.top - f.top), fx: Math.round(f.left), fy: Math.round(f.top), hidden: document.querySelector('.voice-follow').hidden }; })()`);
  const beside = async (label, act, { ms = 2000 } = {}) => {
    const before = await rel(); await p.ev(V0);
    await p.ev(act);
    let ok2 = false;
    for (const t0 = Date.now(); Date.now() - t0 < ms && !ok2; await sleep(50)) { const g2 = await geo(p, RP); ok2 = g2.mic && !g2.overField && g2.inView; }
    const after = await rel(), v = await p.ev(VREAD);
    return { label, before, after, placements: v.hits, ok: ok2 };
  };
  // (1) its size: the box grows (its own ResizeObserver)
  const s1 = await beside('grow', `(() => { const f = document.querySelector(${JSON.stringify(RP)}); f.style.height = (f.getBoundingClientRect().height + 60) + 'px'; return true; })()`);
  ok('⑦ SIGNAL — the box grows (its ResizeObserver): the microphone is placed again, outside the box', gateOf(s1.ok) && s1.placements >= 1 && s1.after.fy !== s1.before.fy, s1);
  // (2) 主开发's read: A LAYOUT SHIFT INSIDE THE HOLDER — a sibling ABOVE the field grows by 40 px (a validation line): the field
  // moves, nothing scrolls, its size and the holder's attributes untouched — the ResizeObserver over its ancestors; 0 timers
  const s2 = await beside('sibling', `(() => { const f = document.querySelector(${JSON.stringify(RP)}); const v = document.createElement('div'); v.className = 'zz-validation'; v.style.cssText = 'height:40px'; v.textContent = 'a validation line'; f.parentElement.insertBefore(v, f); return true; })()`);
  ok('⑦ SIGNAL — a sibling above the box grows by 40 px (the field moves, nothing scrolls): the microphone is beside the box again, 0 timers armed', gateOf(s2.ok) && s2.after.fy !== s2.before.fy && Math.abs(s2.after.dy - s2.before.dy) <= 1 && (await p.ev('window.__vf.intervals')) === 0, s2);
  // (3) the person's own act in the field: a key typed re-places by the cheap road — nothing moved ⇒ no hit test
  await p.ev(V0); await p.key('a', 'KeyA', 65); await sleep(300);
  const typed = await p.ev(VREAD);
  ok('⑦ a key typed in the box (nothing moved): the follower looks once and makes NO hit test (the cheap road)', typed.hits === 0, typed);
  // (4) a pane that moved without a scroll: the holder's style written (the window manager's move) — same offset after
  const s4 = await beside('move', `(document.querySelector('.dialog-overlay').style.transform = 'translate(-180px, 40px)', true)`);
  ok('⑦ SIGNAL — the pane that holds it moves without a scroll (its holder\'s style): the microphone moves with the box (the same offset)', gateOf(s4.ok) && s4.after.fx === s4.before.fx - 180 && Math.abs(s4.after.dx - s4.before.dx) <= 1 && Math.abs(s4.after.dy - s4.before.dy) <= 1, s4);
  // 主开发's numbers: (a) a 2-s DRAG of the holder — its style written every frame; (b) 5 s of STREAMING into the holder — a line
  // added above the field 1.8 / s and the holder's class flipped with each (the chat window's per-message shape)
  await p.ev(V0);
  const drag = await p.ev(`new Promise((res) => { const o = document.querySelector('.dialog-overlay'); let n = 0; const t0 = performance.now(); const step = function vfDrag() { n++; o.style.transform = 'translate(' + (-180 + Math.round(40 * Math.sin(n / 6))) + 'px, ' + (40 + (n % 20)) + 'px)'; if (performance.now() - t0 < 2000) requestAnimationFrame(step); else res(n); }; requestAnimationFrame(step); })`);
  await sleep(100);
  const dv = await p.ev(VREAD);
  const g5 = await geo(p, RP);
  console.log(`    DRAG 2 s: ${drag} frames of style writes on the holder ⇒ ${dv.hits} placements (one hit test each)`);
  ok('⑦ a 2-s drag of the holder: at most one placement a frame, and the microphone beside the box at the end', drag > 30 && dv.hits <= drag + 1 && gateOf(g5.mic) && !g5.overField, { drag, dv, g5 });
  await p.ev(V0);
  await p.ev(`(() => { const f = document.querySelector(${JSON.stringify(RP)}); const o = document.querySelector('.dialog-overlay'); const list = document.createElement('div'); list.className = 'zz-stream'; f.parentElement.insertBefore(list, f); let n = 0; window.__vfStream = setInterval(function vfStream() { const l = document.createElement('p'); l.textContent = '流式输出第 ' + (++n) + ' 行 — streaming line ' + n; l.style.margin = '0'; list.appendChild(l); o.classList.toggle('zz-busy'); }, 555); return true; })()`);
  await sleep(5000);
  await p.ev('(clearInterval(window.__vfStream), true)');
  await sleep(150);
  const sv = await p.ev(VREAD), lines = await p.ev(`document.querySelectorAll('.zz-stream p').length`), g6 = await geo(p, RP);
  console.log(`    STREAMING 5 s: ${lines} lines added above the box (each one a class flip on the holder) ⇒ ${sv.hits} placements (one hit test each)`);
  ok('⑦ 5 s of streaming into the holder (a line a message, the holder\'s class flipped): one placement a message at most, the microphone beside the box', lines >= 8 && sv.hits <= lines + 1 && gateOf(g6.mic) && !g6.overField, { lines, sv, g6 });
  // (5) something laid over it, then gone: the holder's parent's child list; the one hit test hides / shows it
  await p.ev(`(() => { const f = document.querySelector(${JSON.stringify(RP)}).getBoundingClientRect(); const c = document.createElement('div'); c.id = 'zz-cover'; c.setAttribute('data-popover', ''); c.style.cssText = 'position:fixed;z-index:100000;background:#fff;left:' + (f.left - 60) + 'px;top:' + (f.top - 60) + 'px;width:' + (f.width + 120) + 'px;height:' + (f.height + 120) + 'px'; document.body.appendChild(c); return true; })()`);
  const covered = await p.until(`document.querySelector('.voice-follow').hidden === true`, 2000);
  await p.ev(`(document.getElementById('zz-cover').remove(), true)`);
  const uncovered = await p.until(`document.querySelector('.voice-follow').hidden === false`, 2000);
  ok('⑦ SIGNAL — a popover laid over the box hides the microphone; gone again ⇒ it is back', gateOf(covered) && verdictOf(uncovered), { covered, uncovered });
  // (6) a field removed without a blur — the dialog's whole sheet removed (an ancestor, not the field's parent)
  await p.ev(`(document.querySelector('.dialog-overlay').remove(), true)`);
  ok('⑦ SIGNAL — the dialog removed with the box focused (no blur): the follower is gone', verdictOf(await p.until(`!document.querySelector('.voice-follow')`, 2000)));
  ok('⑦ no page error', (await p.ev('window.__errs')).length === 0, await p.ev('window.__errs'));
  p.close();
  // MUTANTS — each poll put back is RED here, by name
  const mt = await scene('poll-timer');
  console.log(`    MUTANT the 250-ms timer back: armed ${JSON.stringify(mt.armed)} · idle ${JSON.stringify(mt.idle)}`);
  ok('⑦ MUTANT (the 250-ms timer back): the focus arms a timer and, nothing moving, the follower places every tick — the idle pins are RED', gateOf(mt.shown) && mt.armed.intervals >= 1 && mt.idle.hits >= 10, { armed: mt.armed, idle: mt.idle });
  mt.p.close();
  const ms2 = await scene('poll-scroll');
  console.log(`    MUTANT the page-wide scroll listener back: idle ${JSON.stringify(ms2.idle)} · scroll ${JSON.stringify(ms2.scroll)}`);
  ok('⑦ MUTANT (the window-capture scroll listener back): another pane scrolling places the follower every frame — the scroll pin is RED', gateOf(ms2.shown) && ms2.idle.hits === 0 && ms2.scroll.hits >= 10, { idle: ms2.idle, scroll: ms2.scroll });
  ms2.p.close();
}

console.log('⑥ THE CENSUS (scripts/test-voice-focus.mjs, grep-derived) — and the boxes rendered here judged at run time as their sites were');
{
  const C = census(libFiles(REPO), appCss(REPO));
  const by = {};
  for (const r of C) (by[r.verdict.why] = by[r.verdict.why] || []).push(r);
  console.log(`    ${C.length} sites: ${Object.entries(by).map(([w, rs]) => `${w} ${rs.length}`).join(' · ')}`);
  for (const w of ['secret', 'terminal', 'disabled', 'read-only', 'opted-out', 'hidden']) for (const r of by[w] || []) console.log(`      ${rowText(r)}`);
  // THE BOX'S OWN SITE (the 2.369.410 train's hosted red, 2026-11-18): one file may make ONE name for several boxes — settings-ui.js
  // makes `input` for two checkboxes, a range, a number and two text rows — so a rendered box is judged against the sites of ITS
  // KIND (an input's static type as the census read it = the type the page reports at run time; a site whose type is set at run
  // time stays in), never the union of every site of that name. B-1747 made this leg real: its ok had the condition and the
  // name swapped, so a truthy string sat in the condition and the union's «not-text|target» was never judged
  const ofKind = (r, rt) => r.tag !== 'input' || !rt || !rt.type || r.facts.dynamic || (r.facts.type || 'text') === rt.type;
  const censusOf = (file, name, rt, kinded = true) => [...new Set(C.filter((r) => r.file === file && r.name === name && (name !== 'input' || r.tag === 'input') && (!kinded || ofKind(r, rt))).map((r) => r.verdict.why))].join('|') || 'NO SITE';
  const pairs = Object.entries(judged).map(([k, rt]) => { const [file, name] = k.split(' '); return { k, runtime: rt && rt.why, type: rt && rt.type, census: censusOf(file, name, rt) }; });
  ok(`every box rendered here is judged at run time as the census judged its site (${pairs.map((x) => `${x.k}: ${x.runtime}`).join(' · ')})`, pairs.length >= 8 && verdictOf(pairs.every((x) => x.runtime === x.census)), pairs);
  // CONTROLS: the union (the leg as it was — red on the hosted run once it was real) does not match the settings text row; and the
  // kind is a real filter — that same verdict judged as a CHECKBOX of settings-ui.js meets the checkbox sites' «not-text»
  const st = judged['settings-ui.js input'];
  ok('CONTROL: the settings text row against the UNION of settings-ui.js\'s `input` sites (the leg as it was) does NOT match — the union reads not-text and target', !!st && st.why === 'target' && st.type === 'text' && censusOf('settings-ui.js', 'input', st, false).split('|').sort().join() === 'not-text,target', st);
  ok('CONTROL: the kind is a real filter — a target verdict judged as a CHECKBOX of settings-ui.js meets the checkbox sites («not-text»), never «target»', censusOf('settings-ui.js', 'input', { why: 'target', type: 'checkbox' }) === 'not-text');
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
end(fail ? 1 : 0);
