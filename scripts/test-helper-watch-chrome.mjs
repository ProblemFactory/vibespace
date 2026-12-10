#!/usr/bin/env node
// test-helper-watch-chrome — THE HELPER WATCH IN A REAL PAGE (incident hotfix H3, lane bl-chat-c; its small follow 677de3264 and the
// tests-only follow, 主开发 r7174 / r7409): a helper that runs across a hub RESTART, whose earlier records the hub cannot show, opens in
// the viewer with the SENTENCE AS ITS HEAD LINE (outside the record list) and every record told after the restart below it, in order —
// a record that arrives while the viewer is open is drawn BELOW the earlier ones, the head line stays the head line.
// A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (test-rewind-dark-chrome's skeleton).
// A stub `claude` behind the REAL chat-wrapper through the REAL create path: its first user turn draws an Agent card (tu-hw), marks
// that helper RUNNING in the wrapper's task map (task_started, never a task_notification) and from then on tells one helper record a
// second on the parent's stream (parent_tool_use_id tu-hw, its own uuid). PLANT, said: the helper's transcript is NOT on disk — so the
// hub, after its restart, cannot count or show the records told before it (the recipe's scene 7: «Earlier records … are not shown»).
//   ① the conversation is created and asked; the helper's card runs and its records arrive
//   ② THE RESTART: the hub's own process stopped and started again (the conversation's dtach session and the stub live on); the
//      restore marks the helper and re-arms its watch
//   ③ View Log on the running card (a real press): the viewer's HEAD LINE is the sentence, outside the record list (the element just
//      before it); the records told since the restart are in the list in order; ONE MORE record arrives and is drawn LAST
//   ④ the same in Chinese (the page's language set to zh, reloaded): «这个助手日志的较早记录没有显示——等它结束后再打开一次。»
//   CONTROL: the sentence put INSIDE the record list by hand ⇒ the order read says so (the order legs are not blind)
//   --shots <dir> (or VS_UI_SHOTS_DIR): helper-viewer-head-en.png and helper-viewer-head-zh.png, each taken after the newer record
//   is drawn (1440×900)
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-helper-watch-chrome.mjs [--shots <dir>]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-helper-watch-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed — a chat session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-helper-watch-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('helper-watch-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const stubDir = path.join(root, 'stub'); fs.mkdirSync(stubDir, { recursive: true });
const CWD = path.join(fakeHome, 'work'); fs.mkdirSync(CWD, { recursive: true });
const SID = '4e1b0000-0000-4000-8000-0000000c7a01', TU = 'tu-hw', TASK = 'a7c0ffee00009999';
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the stub CLI: its first user turn draws the Agent card, marks the helper running, then one helper record a second ──
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.322 (Claude Code)'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const SID = ${JSON.stringify(SID)}, TU = ${JSON.stringify(TU)}, TASK = ${JSON.stringify(TASK)};
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: SID, model: 'claude-sonnet-5-5', cwd: ${JSON.stringify(CWD)}, tools: ['Bash', 'Agent'], permissionMode: 'default', claude_code_version: '2.1.322', apiKeySource: 'none' });
let buf = '', started = false, n = 0;
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1);
  if (!line.trim()) continue;
  let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user' || started) continue;
  started = true;
  setTimeout(() => {
    out({ type: 'assistant', uuid: 'as-card', session_id: SID, message: { id: 'msg_agent', type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'tool_use', id: TU, name: 'Agent', input: { description: 'Survey the repo', prompt: 'a made-up task', subagent_type: 'general-purpose' } }], stop_reason: 'tool_use', usage: { input_tokens: 1, output_tokens: 1 } } });
    out({ type: 'system', subtype: 'task_started', tool_use_id: TU, task_id: TASK, task_type: 'local_agent', description: 'Survey the repo', session_id: SID });
    setInterval(() => { n++; out({ type: 'assistant', uuid: 'hw-step-' + n, parent_tool_use_id: TU, session_id: SID, message: { id: 'msg_hw_' + n, type: 'message', role: 'assistant', model: 'claude-sonnet-5-5', content: [{ type: 'text', text: 'helper step ' + n }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } } }); }, 1000);
  }, 150);
} });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── throwaway server in a worktree (the tree's src/ + built public/ + the wrappers) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' };
let hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-helper-watch-chrome' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
armWatchdog({ capMs: 300e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();

// ── raw CDP ──
const WebSocket = require('ws');
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(); const pageErrors = [];
sock.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); } catch {} }
});
const cdp = (method, params = {}) => new Promise((res, rej) => {
  const id = ++seq; const tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000);
  pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); });
  sock.send(JSON.stringify({ id, method, params }));
});
const evalJs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
  return r.result.value;
};
const waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await evalJs(expr)) return true; } catch {} await sleep(200); } try { return !!(await evalJs(expr)); } catch { return false; } };
const RCK = realClicker({ evalJs, cdp });
const VIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__sid))`;
/** the open helper viewer: the head line (if any), the list it stands before, the helper's steps in the list's order */
const HEAD = `([...document.querySelectorAll('.chat-head-note')].find((e) => e.getClientRects().length > 0) || null)`;
const viewerRead = () => evalJs(`(() => { const h = ${HEAD}; if (!h) return { head: null };
  const list = h.nextElementSibling; const steps = list ? [...list.querySelectorAll('.chat-msg')].map((m) => (/helper step (\\d+)/.exec(m.textContent) || [])[1]).filter(Boolean).map(Number) : [];
  const inside = list ? [...list.querySelectorAll('.chat-msg')].some((m) => /not shown/.test(m.textContent) || /没有显示/.test(m.textContent)) : false;
  return { head: h.textContent, listIsNext: !!list && list.classList.length > 0 && !list.classList.contains('chat-head-note'), steps, inside, headTop: Math.round(h.getBoundingClientRect().top), listTop: list ? Math.round(list.getBoundingClientRect().top) : null }; })()`);
const ordered = (r) => !!r && !!r.head && r.listIsNext && !r.inside && r.steps.length >= 2 && r.steps.every((s, i) => i === 0 || s > r.steps[i - 1]) && r.headTop <= r.listTop;
const shot = async (name) => { if (!SHOTS) return null; const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; };
const openPage = async (lang = 'en') => {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})}catch{}` });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
  // what the page is told about the helper — said beside a red leg: each helper view's attach answer (its records, the sentence's
  // field), and the parent's helper records with the re-arm mark's running total (present only while the hub holds the mark)
  await evalJs(`(() => { window.__hw = { attached: [], records: 0, last: null }; app.ws.onGlobal((m) => { try {
    if (m && m.type === 'attached' && String(m.sessionId || '').startsWith('sub-') && window.__hw.attached.length < 8) window.__hw.attached.push({ sid: m.sessionId, n: Array.isArray(m.messages) ? m.messages.length : null, total: m.totalCount == null ? null : m.totalCount, earlierNotShown: m.earlierNotShown || null });
    else if (m && m.type === 'subagent-message') { window.__hw.records++; window.__hw.last = { uuid: (m.message && m.message.uuid) || null, total: m.total == null ? null : m.total, partial: m.partial == null ? null : m.partial }; }
  } catch {} }); return true; })()`);
  await sleep(800);
};
const attach = async (sid) => {
  await evalJs(`window.__sid = ${JSON.stringify(sid)}; app.attachSession(${JSON.stringify(sid)}, 'helper watch', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  return waitFor(`!!(${VIEW}) && !!${VIEW}._container.querySelector('.chat-agent-view-btn')`, 30000);
};
/** View Log on the running card (a real press), then the viewer's head line and ONE more record after it opened */
/** 主开发 r7745: NOTHING IS DRAWN OVER THE HEAD LINE — the sentence's own line boxes (a Range over its words) meet no visible element of
 *  the view that floats (absolute / fixed / sticky: the position pill, the history pill, the run bar, …). Rectangles, never
 *  elementFromPoint: the position pill takes no pointer events, so a point read would pass straight through it */
const CLEAR = `(() => { const h = ${HEAD}; if (!h) return { ok: false, why: 'no head line' };
  const rg = document.createRange(); rg.selectNodeContents(h); const words = [...rg.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
  const v = h.closest('.chat-view') || document.body, over = [];
  for (const e of v.querySelectorAll('*')) {
    if (e === h || h.contains(e) || e.contains(h)) continue;
    const cs = getComputedStyle(e); if (!/^(absolute|fixed|sticky)$/.test(cs.position) || cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
    if (words.some((w) => b.left < w.right && b.right > w.left && b.top < w.bottom && b.bottom > w.top)) over.push(String(e.className || e.tagName).slice(0, 48));
  }
  const r = h.getBoundingClientRect();
  return { ok: words.length > 0 && over.length === 0, over: [...new Set(over)], lines: words.length, width: Math.round(r.width), height: Math.round(r.height) }; })()`;
const viewLog = async (lang, SENTENCE) => {
  // the helper's card folds with its run («1 agent ops · running…», chat.collapseKinds 'agent' — the default): the run's header opens it,
  // as a person does, before the press (test-agy-subagent-chrome's road; the first run of this suite pressed a folded, hidden button)
  const MSGX = `([...document.querySelectorAll('.chat-view .chat-agent-view-btn')].map((b) => b.closest('.chat-msg')).find(Boolean) || null)`;
  for (let i = 0; i < 4; i++) {
    if (!(await evalJs(`(() => { const m = ${MSGX}; return !!m && m.classList.contains('chat-run-collapsed'); })()`))) break;
    await evalJs(`(() => { let x = (${MSGX}).previousElementSibling; while (x && !x.classList.contains('chat-run-header')) x = x.previousElementSibling; if (x) x.click(); return !!x; })()`);
    await waitFor(`(() => { const m = ${MSGX}; return !!m && !m.classList.contains('chat-run-collapsed') && m.querySelector('.chat-agent-view-btn').getBoundingClientRect().height > 0; })()`, 2500);
  }
  const pressed = await RCK('.chat-view .chat-agent-view-btn', { scroll: 'center' });
  const opened = await waitFor(`!!${HEAD} && ${SENTENCE}.test(${HEAD}.textContent)`, 30000);
  const first = await viewerRead();
  const told = await evalJs(`({ ...(window.__hw || {}), drawn: [...document.querySelectorAll('.chat-msg')].map((m) => (/helper step (\\d+)/.exec(m.textContent) || [])[1]).filter(Boolean).map(Number).slice(-40) })`);
  const last0 = first.steps && first.steps.length ? first.steps[first.steps.length - 1] : 0;
  const grew = await waitFor(`(() => { const h = ${HEAD}; const l = h && h.nextElementSibling; const s = l ? [...l.querySelectorAll('.chat-msg')].map((m) => (/helper step (\\d+)/.exec(m.textContent) || [])[1]).filter(Boolean).map(Number) : []; return s.length && s[s.length - 1] > ${last0}; })()`, 20000);
  await sleep(300);
  const after = await viewerRead();
  const clear = await evalJs(CLEAR);
  const file = await shot(`helper-viewer-head-${lang}.png`);
  return { pressed, opened, grew, first, after, file, told, clear };
};

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await openPage('en');

  console.log('① a stub claude behind the real chat-wrapper; its helper runs and tells a record a second');
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  await new Promise((r) => ws.on('open', r));
  const frames = []; ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch {} });
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'hw1' }));
  let sid = null;
  for (let i = 0; i < 80 && !sid; i++) { const f = frames.find((m) => m?.type === 'created'); if (f) sid = f.sessionId; else await sleep(250); }
  check('① a live claude chat session is created through the real spawn path', !!sid);
  await evalJs(`window.__sid = ${JSON.stringify(sid)}; app.attachSession(${JSON.stringify(sid)}, 'helper watch', ${JSON.stringify(CWD)}, { mode: 'chat', backend: 'claude' }); true`);
  await waitFor(`!!(${VIEW}) && !!${VIEW}._container.querySelector('textarea.chat-input')`, 20000);
  await evalJs(`(() => { const ta = ${VIEW}._container.querySelector('textarea.chat-input'); ta.focus(); return true; })()`);
  await cdp('Input.insertText', { text: 'go' });
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  const card = await waitFor(`!!${VIEW}._container.querySelector('.chat-agent-view-btn')`, 20000);
  await sleep(4000);   // a few helper records on the stream before the restart
  check('① the helper\'s card runs in the parent chat (View Log on it) and its records arrive', card === true);

  console.log('② the hub restarts (its own process only); the restore re-arms the helper');
  ws.close();
  hub.stop({ hubOnly: true });
  await sleep(500);
  hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV, log: 'hub2' });
  const up = await hub.ready();
  await sleep(7000);   // the restore re-arms its helpers about 5 s after its restore line
  check('② the hub is up again after its restart', up === true);

  console.log('③ View Log after the restart — English');
  await openPage('en');
  check('③ the conversation reattaches after the restart with its running helper card', await attach(sid));
  const EN = /^Earlier records of this helper's log are not shown — open it again after it finishes\.$/;
  const en = await viewLog('en', String(EN));
  check(`③ the viewer's HEAD LINE is the sentence «${en.first && en.first.head}», outside the record list (the element just before it)`, en.pressed === true && en.opened === true && !!en.first.head && EN.test(en.first.head) && en.first.listIsNext && !en.first.inside, { ...en.first, pressed: en.pressed, told: en.told });
  check(`③ a record that arrived while the viewer was open is drawn LAST, the earlier ones above it in order (steps ${JSON.stringify(en.after.steps)}), the head line still first`, en.grew === true && ordered(en.after), en.after);

  check(`③ nothing is drawn over the head line: no floating element of the view meets the sentence's words (${JSON.stringify(en.clear)})`, !!en.clear && en.clear.ok === true, en.clear);
  // ③b THE WINDOW's FLOOR (主开发 r7745): the viewer narrowed to the window floor (320 px, src/lib/window-min-size.js WINDOW_FLOOR — the
  // width an edge drag stops at): the sentence wraps whole, and still nothing is drawn over it
  {
    const narrowed = await evalJs(`(() => { const w = [...document.querySelectorAll('.window')].find((e) => e.querySelector('.chat-head-note')); if (!w) return false; w.style.width = '320px'; return true; })()`);
    await waitFor(`(() => { const h = ${HEAD}; return !!h && h.getBoundingClientRect().width < 320; })()`, 3000);
    await sleep(400);   // the head line's height told to what floats over the list (its ResizeObserver)
    const nclear = await evalJs(CLEAR), nhead = await viewerRead();
    const nfile = await shot('helper-viewer-head-en-narrow.png');
    en.narrowFile = nfile;
    check(`③b at the window's floor (320 px) the head line is the sentence whole (${nclear && nclear.height} px high) and nothing is drawn over it (${JSON.stringify(nclear)})`, narrowed === true && !!nhead.head && EN.test(nhead.head) && !!nclear && nclear.ok === true, { nclear, head: nhead.head });
    // CONTROL: the release's place of what floats over the list's top edge (its offset WITHOUT the head line), the position pill shown
    // with words — the same read sees it over the sentence (the read is not blind)
    const ctl = await evalJs(`(() => { const h = ${HEAD}; const v = h && h.closest('.chat-view'); const p = v && v.querySelector('.chat-pos-indicator'); if (!p) return null;
      const was = { kept: v.style.getPropertyValue('--chat-kept-h'), cls: p.className, text: p.textContent };
      v.style.setProperty('--chat-kept-h', '0px'); p.classList.remove('hidden'); p.textContent = '120-170 / 3000';
      const r = ${CLEAR};
      v.style.setProperty('--chat-kept-h', was.kept); p.className = was.cls; p.textContent = was.text;
      return r; })()`);
    check('CONTROL: the position pill at the release\'s place (no head line in its offset) is seen over the sentence by the same read', !!ctl && ctl.ok === false && ctl.over.some((c) => /chat-pos-indicator/.test(c)), ctl);
  }

  console.log('④ the same in Chinese');
  await openPage('zh');
  check('④ the conversation reattaches with the page in Chinese', await attach(sid));
  const ZH = /^这个助手日志的较早记录没有显示——等它结束后再打开一次。$/;
  const zh = await viewLog('zh', String(ZH));
  check(`④ 中文: nothing is drawn over the head line (${JSON.stringify(zh.clear)})`, !!zh.clear && zh.clear.ok === true, zh.clear);
  check(`④ 中文: the head line «${zh.first && zh.first.head}» outside the list; a newer record drawn last (steps ${JSON.stringify(zh.after.steps)})`, zh.pressed === true && zh.opened === true && !!zh.first.head && ZH.test(zh.first.head) && zh.grew === true && ordered(zh.after), { first: zh.first, after: zh.after, told: zh.told });

  { // CONTROL: the sentence put INSIDE the record list by hand — the order read says so
    await evalJs(`(() => { const h = ${HEAD}; const l = h && h.nextElementSibling; if (!l) return false; const e = document.createElement('div'); e.className = 'chat-msg chat-msg-system'; e.id = 'hw-ctl'; e.textContent = h.textContent; l.appendChild(e); return true; })()`);
    const planted = await viewerRead();
    await evalJs(`(() => { document.getElementById('hw-ctl')?.remove(); return true; })()`);
    check('CONTROL: the sentence put inside the record list ⇒ the order read sees it there (the order legs are not blind)', planted.inside === true && !ordered(planted), planted);
  }
  if (SHOTS) check(`the shots are written: ${SHOTS}`, [en.file, zh.file, en.narrowFile].every((f) => !!f && fs.existsSync(f) && fs.statSync(f).size > 1000), { en: en.file, zh: zh.file });
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + (e && e.stack || e));
}
if (failed) { try { const L = hub.log().split('\n').filter((l) => /restore|re-arm|helper|subagent|tu-hw|a7c0ffee/i.test(l)); console.error(`the hub's log since its last start: ${L.length} lines on the restore and the helper (the last 30)\n${L.slice(-30).map((l) => '    ' + l.slice(0, 300)).join('\n')}`); } catch {} }
if (SHOTS) console.log(`\nshots: ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED (${passed} passed)` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
