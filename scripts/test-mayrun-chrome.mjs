#!/usr/bin/env node
// test-mayrun-chrome — THE MAY-RUN MARK IN A REAL PAGE (B-0bd4 U2 (b), lane bl-chat-c, 主开发 r7574 (5) / r7640 (1); the pictures, r7403
// (1)): a conversation whose agent CLI MAY still run on its paired machine is LISTED STOPPED in a state of its own — its sidebar row and
// its window say ONE sentence that teaches the way (the machine, the pid, what to run there to see it and end it, then «press Resume
// again»), in English and in Chinese; never «ended», never «crashed», never running.
// PLANT, said: the hub's KEPT RECORD of that conversation — the record a may-run end leaves (src/server/boot-restore.js mayRunRecordOf,
// the same function its writer keepMayRun calls), written into the throwaway hub's data before it starts — and the paired machine it
// names (a DIAL machine: its device never dials in here, so nothing leaves the hub). The hub READS IT BACK at its start (the kept
// copies' read-back: «a hub start finds the mark and restores that same state», r7574 (2)); everything after that is the product's.
// A THROWAWAY server in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP (test-helper-watch-chrome's skeleton).
//   ① THE ROW: its card's stop line says the mark's sentence (data-stop-reason may-run)
//   ② THE WINDOW: the conversation opened as its card's View button opens it (app.viewSession with the card's own options — never a
//      Resume, which would be a person's press on a conversation that may still run) — its read-only note says the same sentence,
//      beside its Resume button
//   ③ the same in Chinese (the page's language set to zh, reloaded)
//   CONTROL: a second kept record of another conversation with a RESTART's reason — its card says the restart's sentence, never the
//   mark's (the reads are not blind)
//   ④ THE LIVE ROAD (主开发 r7941 (8)): a stub claude behind the real chat wrapper says the remote state may-run on its stream: the live
//      card's chip and its tip (look first); its end: the EXIT FRAME's may-run branch in the LIVE window; then a person's Resume press,
//      REFUSED by the product's own sweep on this machine (a planted keeper record names the conversation and this suite's sleep, no birth)
//   --shots <dir> (or VS_UI_SHOTS_DIR): mayrun-row-{en,zh}.png, mayrun-window-{en,zh}.png, mayrun-chip-en.png, mayrun-live-exit-en.png and
//   mayrun-refused-en.png (1440×900)
// Its FAST TWIN (r7403 (2)): scripts/test-mayrun-mark.mjs ② — the same record read back by a new boot instance, its row's mark and
// the sentence in en / zh / ja. Requires google-chrome (SKIP without). Run: node scripts/test-mayrun-chrome.mjs [--shots <dir>]
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-mayrun-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-mayrun-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const BR = require(path.join(repo, 'src/server/boot-restore.js'));

const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('mayrun-chrome-wt'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check «${n}»: a boolean verdict, not ${typeof c}`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } return c; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── throwaway server in a worktree (the tree's src/ + built public/) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const DATA = path.join(wt, 'data'), META = path.join(DATA, 'session-meta');
fs.mkdirSync(META, { recursive: true });
// THE PLANT (said above): the paired machine (a dial machine — its device never dials in) and the two kept records
const HOST = 'host-dial-buildbox', MACHINE = 'build box', PID = 4242;
fs.writeFileSync(path.join(DATA, 'hosts.json'), JSON.stringify({ hosts: [{ id: HOST, name: MACHINE, transport: 'dial', deviceId: 'buildbox' }] }));
const CID = '4e1b0000-0000-4000-8000-0000000c7a21', CID_R = '4e1b0000-0000-4000-8000-0000000c7a22';
const base = (cid, name) => ({ webuiSessionId: 'sess-' + cid.slice(-4), backend: 'claude', backendSessionId: cid, claudeSessionId: cid, name, nameExplicit: true, cwd: '/home/far/proj', mode: 'chat', host: HOST, hostName: MACHINE, keeperSid: 'k-' + cid.slice(-4), createdAt: Date.now() - 3600e3 });
fs.writeFileSync(path.join(META, 'cw-21-1796200000021.json.stopped'), JSON.stringify(BR.mayRunRecordOf(base(CID, 'Survey the repo'), { pid: PID, why: 'no-birth', at: Date.now() - 60e3 }, Date.now() - 60e3)));
fs.writeFileSync(path.join(META, 'cw-22-1796200000022.json.stopped'), JSON.stringify({ ...base(CID_R, 'Nightly build'), status: 'stopped', stoppedAt: Date.now() - 120e3, stopReason: 'dead-socket-at-boot' }));

// ④'s PLANT (主开发 r7941 (8), said): a stub `claude` (its first user turn says the remote state may-run on its stream, then it ends at
// a mark of this suite's), the conversation's folder, and — for the Resume press — a keeper record on THIS machine naming that
// conversation and this suite's own sleep with no birth, beside the keeper file the writer sweep's keeper leg runs
const stubDir = path.join(root, 'stub'), LCWD = path.join(root, 'work'), GO = path.join(root, 'stub-go'), LSID = '4e1b0000-0000-4000-8000-0000000c7a23', LPID = 4243;
for (const d of [stubDir, LCWD]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(stubDir, 'claude'), `#!${process.execPath}
const fs = require('fs'), args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.322 (Claude Code)'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const out = (o) => process.stdout.write(JSON.stringify(o) + '\\n');
out({ type: 'system', subtype: 'init', session_id: ${JSON.stringify(LSID)}, model: 'claude-sonnet-5-5', cwd: ${JSON.stringify(LCWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.322', apiKeySource: 'none' });
setTimeout(() => process.exit(0), 90000);   // never outlives the suite
let buf = '', said = false;
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const line = buf.slice(0, i); buf = buf.slice(i + 1);
  let m = null; try { m = JSON.parse(line); } catch {} if (!m || m.type !== 'user' || said) continue; said = true;
  out({ type: '_remote_state', state: 'may-run', pid: ${LPID}, why: 'no-birth' });
  const w = setInterval(() => { if (fs.existsSync(${JSON.stringify(GO)})) { clearInterval(w); process.exit(0); } }, 100);
} });
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const HUB_ENV = { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: path.join(stubDir, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' };
const hub = startHub({ root, tree: wt, port: PORT, env: HUB_ENV });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, suite: 'test-mayrun-chrome' });
let cleaned = false;
let holder = null;   // ④'s sleep (this suite's own child: ended by its handle)
const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch {} try { holder && holder.kill('SIGKILL'); } catch {} try { fs.writeFileSync(GO, '1'); } catch {} };
process.on('exit', cleanup);
armWatchdog({ capMs: 240e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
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
const shot = async (name) => { if (!SHOTS) return null; const r = await cdp('Page.captureScreenshot', { format: 'png' }); const f = path.join(SHOTS, name); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); return f; };
const openPage = async (lang = 'en') => {
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)})}catch{}` });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 200); })(); })');
  await sleep(800);
};
const WHY = (reason) => `([...document.querySelectorAll('.session-card-why')].find((e) => e.dataset.stopReason === ${JSON.stringify(reason)} && e.getClientRects().length > 0) || null)`;
/** the row (its card's stop line), then the window opened from that card (its read-only note) — each with its picture */
const scene = async (lang, SENT) => {
  // the session sidebar opened as a person opens it (the rail's toggle; the page starts with it closed — the first heavy read found
  // the cards in the document and none drawn)
  await evalJs('(app.sidebar.toggle(true), true)');
  const row = await waitFor(`!!${WHY('may-run')}`, 30000);
  const rowText = await evalJs(`(() => { const e = ${WHY('may-run')}; if (!e) return null; e.scrollIntoView({ block: 'center' }); return e.textContent; })()`);
  const ctl = await evalJs(`(() => { const e = ${WHY('dead-socket-at-boot')}; return e ? e.textContent : null; })()`);
  await sleep(300);
  const rowShot = await shot(`mayrun-row-${lang}.png`);
  // the window: as the card's View button opens it (src/lib/session-card.js viewBtn: app.viewSession with agentOptsOf(row)) — the row
  // the sidebar holds, its own options
  const pressed = await evalJs(`(() => { const s = (app.sidebar && app.sidebar._allSessions || []).find((r) => (r.backendSessionId || r.sessionId) === ${JSON.stringify(CID)}); if (!s) return false;
    app.viewSession(s.sessionId, s.cwd, s.webuiName || s.name, { backend: s.backend || 'claude', backendSessionId: s.backendSessionId || s.sessionId, hostId: s.host || undefined, keeperSid: s.keeperSid || undefined }); return true; })()`);
  const NOTE = `([...document.querySelectorAll('.chat-resume-note')].find((e) => e.dataset.stopWhy === '1' && e.getClientRects().length > 0) || null)`;
  const opened = await waitFor(`!!${NOTE} && ${SENT}.test(${NOTE}.textContent)`, 30000);
  const note = await evalJs(`(() => { const e = ${NOTE}; return e ? { text: e.textContent, resume: !!(e.parentElement && e.parentElement.querySelector('.chat-resume-btn')) } : null; })()`);
  await sleep(300);
  const winShot = await shot(`mayrun-window-${lang}.png`);
  const shown = await evalJs(`(() => ({ cards: [...document.querySelectorAll('.session-card-why')].map((e) => e.dataset.stopReason + ': ' + e.textContent.slice(0, 80)).slice(0, 6), notes: [...document.querySelectorAll('.chat-resume-note')].map((e) => e.textContent.slice(0, 120)) }))()`);
  return { row, rowText, ctl, pressed: pressed === true, opened, note, rowShot, winShot, shown };
};

try {
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  console.log('① ② the row and the window — English');
  await openPage('en');
  const EN = `Not stopped: pid ${PID} on ${MACHINE} may still be running this conversation — on ${MACHINE}, «ps -p ${PID} -o args» shows what it is, and if it is this conversation's agent CLI, «kill ${PID}» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone. If ${MACHINE} is gone for good, so is this conversation's transcript, and nothing can resume it.`;   // 主开发 r7941 (5): the other program's and the gone machine's clause
  const EN_RE = new RegExp('^' + EN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const en = await scene('en', String(EN_RE));
  check('① the ROW of a conversation that may still run: its card says the mark\'s sentence (the machine, the pid, what to run there, then «press Resume again»)', en.row === true && en.rowText === EN, { rowText: en.rowText, shown: en.shown });
  check('CONTROL: another kept conversation with a RESTART\'s reason says the restart\'s sentence, never the mark\'s', en.ctl === 'Its process ended while the server was down.', { ctl: en.ctl });
  check('② the WINDOW, opened as its card\'s View button opens it: its read-only note says the same sentence, beside its Resume button', en.pressed && en.opened && !!en.note && en.note.text.startsWith(EN) && en.note.resume === true, { note: en.note, shown: en.shown });

  console.log('③ the same in Chinese');
  await openPage('zh');
  const ZH = zhSays("Not stopped: pid {pid} on {machine} may still be running this conversation — on {machine}, «ps -p {pid} -o args» shows what it is, and if it is this conversation's agent CLI, «kill {pid}» ends it. Then press Resume again. If it is another program, leave it: Resume is admitted once that pid is gone. If {machine} is gone for good, so is this conversation's transcript, and nothing can resume it.", { machine: MACHINE, pid: PID });
  const ZH_RE = new RegExp('^' + ZH.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const zh = await scene('zh', String(ZH_RE));
  check('③ 中文: the row and the window say «未停止：…然后再按“恢复”。»', zh.row === true && zh.rowText === ZH && zh.pressed && zh.opened && !!zh.note && zh.note.text.startsWith(ZH), { rowText: zh.rowText, note: zh.note, shown: zh.shown });

  console.log('④ the LIVE road: the card\'s chip and its tip, the exit frame in a live window, a refused Resume');
  await openPage('en');
  const WebSocket2 = require('ws');
  const ws = new WebSocket2(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r));
  const wsFrames = []; ws.on('message', (d) => { try { wsFrames.push(JSON.parse(String(d))); } catch {} });
  ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: LCWD, reqId: 'mr-live' }));
  let lsid = null; for (let i = 0; i < 80 && !lsid; i++) { const f = wsFrames.find((m) => m && m.type === 'created'); if (f) lsid = f.sessionId; else await sleep(250); }
  check('④ a live claude chat session is created through the real spawn path (the stub behind the real chat wrapper)', !!lsid);
  const LVIEW = `([...(window.app.sessions?.values?.() || [])].find((v) => v && v._messageList && v.sessionId === window.__lsid))`;
  await evalJs(`window.__lsid = ${JSON.stringify(lsid)}; app.attachSession(${JSON.stringify(lsid)}, 'Live mark', ${JSON.stringify(LCWD)}, { mode: 'chat', backend: 'claude' }); app.sidebar.toggle(true); true`);
  await waitFor(`!!(${LVIEW}) && !!${LVIEW}._container.querySelector('textarea.chat-input')`, 20000);
  await evalJs(`(() => { ${LVIEW}._container.querySelector('textarea.chat-input').focus(); return true; })()`);
  await cdp('Input.insertText', { text: 'go' });
  await cdp('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  // THE CHIP of the live card (its remote state may-run) and its TIP: one sentence family, LOOK FIRST (r7941 (5))
  const CHIP = `([...document.querySelectorAll('.sess-remote-chip')].find((e) => /not stopped/.test(e.textContent) && e.getClientRects().length > 0) || null)`;
  const chipSeen = await waitFor(`!!${CHIP}`, 20000);
  const chipTip = await evalJs(`(() => { const e = ${CHIP}; if (!e) return null; e.scrollIntoView({ block: 'center' }); return e.dataset.tip || null; })()`);
  const box = await evalJs(`(() => { const e = ${CHIP}; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (box) await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: box.x, y: box.y });
  const TIP_WORDS = "Not stopped: this conversation's agent CLI may still be running on its machine — look there among its processes (for example with «ps -ef»), and only if one is this conversation's agent CLI, end it. Then press Resume again.";
  const tipShown = await waitFor(`[...document.querySelectorAll('body *')].some((e) => e.children.length === 0 && e.getClientRects().length > 0 && e.textContent.startsWith(${JSON.stringify(TIP_WORDS.slice(0, 60))}) && !e.closest('.sess-remote-chip'))`, 4000);
  await sleep(300);
  const chipShot = await shot('mayrun-chip-en.png');
  check('④ THE CHIP: the live card says «not stopped — may still run there», and its tip looks FIRST (the look, then an end only for this conversation\'s agent CLI)', chipSeen && chipTip === TIP_WORDS, { chipSeen, chipTip, tipShown });
  // THE EXIT FRAME in the LIVE window: the stub ends; the window says the stopped row's sentence, read-only — never «Session ended.»
  fs.writeFileSync(GO, '1');
  const LIVE_SENT = `Not stopped: pid ${LPID} on`;
  const exitDrawn = await waitFor(`!!(${LVIEW}) && ${LVIEW}._container.textContent.includes(${JSON.stringify(LIVE_SENT)})`, 20000);
  const liveText = await evalJs(`(() => { const v = ${LVIEW}; if (!v) return null; const t = v._container.textContent; const i = t.indexOf(${JSON.stringify(LIVE_SENT)}); return i < 0 ? t.slice(-300) : t.slice(i, i + 520); })()`);
  const endedWords = await evalJs(`(() => { const v = ${LVIEW}; return !!v && v._container.textContent.includes('Session ended.'); })()`);
  await sleep(300);
  const exitShot = await shot('mayrun-live-exit-en.png');
  check('④ THE EXIT FRAME\'s may-run branch in a LIVE window: the stopped row\'s sentence (the pid, the look, the other program\'s clause), never «Session ended.»',
    exitDrawn && !endedWords && /«ps -p 4243 -o args» shows what it is/.test(liveText || '') && /If it is another program, leave it: Resume is admitted once that pid is gone\./.test(liveText || ''), { liveText, endedWords });
  // A REFUSED RESUME, by the product's own sweep on this machine: the keeper record planted now (said above), then the person's press
  holder = spawn('sleep', ['120'], { stdio: 'ignore' });
  const runDir = path.join(fakeHome, '.vibespace', 'run'), binDir = path.join(fakeHome, '.vibespace', 'bin');
  fs.mkdirSync(runDir, { recursive: true }); fs.mkdirSync(binDir, { recursive: true });
  fs.copyFileSync(path.join(wt, 'data', 'bin', 'vibespace-remote-keeper'), path.join(binDir, 'vibespace-remote-keeper'));
  fs.writeFileSync(path.join(runDir, 'k-live.json'), JSON.stringify({ childPid: holder.pid, cmd: ['claude', '--resume', LSID], mode: 'pipe', startedAt: Date.now(), claudeSessionId: LSID }));
  const kept = await waitFor(`(app.sidebar && app.sidebar._allSessions || []).some((r) => (r.backendSessionId || r.sessionId) === ${JSON.stringify(LSID)} && r.status === 'stopped')`, 20000);
  await evalJs(`(() => { const s = (app.sidebar && app.sidebar._allSessions || []).find((r) => (r.backendSessionId || r.sessionId) === ${JSON.stringify(LSID)}); if (!s) return false;
    app.viewSession(s.sessionId, s.cwd, s.webuiName || s.name, { backend: s.backend || 'claude', backendSessionId: s.backendSessionId || s.sessionId }); return true; })()`);
  const RBTN = `([...document.querySelectorAll('.chat-resume-btn')].find((e) => e.getClientRects().length > 0) || null)`;
  const btn = await waitFor(`!!${RBTN}`, 20000);
  if (btn) await evalJs(`(${RBTN}).click(), true`);
  const REFUSED = 'Not resumed: pid ' + holder.pid + ' on';
  const refused = await waitFor(`[...document.querySelectorAll('body *')].some((e) => e.getClientRects().length > 0 && e.textContent.includes(${JSON.stringify(REFUSED)}) && e.textContent.includes('If it is another program, leave it: Resume is admitted once that pid is gone.'))`, 30000);
  await sleep(400);
  const refusedShot = await shot('mayrun-refused-en.png');
  const sweepSkipped = /local pre-resume sweep skipped/.test(hub.log());
  if (!kept || !btn || (!refused && sweepSkipped)) check(`NOT FORMED: the refused Resume's scene (kept ${kept}, its Resume button ${btn}, the local sweep ${sweepSkipped ? 'SKIPPED: this hub runs no device daemon for this machine' : 'ran'}) — nothing of the refusal is judged`, false, { log: hub.log().split('\n').filter((l) => /sweep|resume/i.test(l)).slice(-6) });
  else check('④ A REFUSED RESUME, by the product\'s own sweep on this machine: «Not resumed: pid N on this machine …», the look, and the other program\'s clause', refused, { shown: await evalJs(`[...document.querySelectorAll('.toast, .chat-system, .chat-resume-note')].map((e) => e.textContent.slice(0, 200)).slice(-4)`) });
  try { holder.kill('SIGKILL'); } catch {}
  ws.close();
  if (SHOTS) check(`④ its shots are written (the chip, the live exit, the refused Resume)`, [chipShot, exitShot, refusedShot].every((f) => !!f && fs.existsSync(f) && fs.statSync(f).size > 1000), { chipShot, exitShot, refusedShot });

  if (SHOTS) check(`the shots are written: ${SHOTS}`, [en.rowShot, en.winShot, zh.rowShot, zh.winShot].every((f) => !!f && fs.existsSync(f) && fs.statSync(f).size > 1000), { en: [en.rowShot, en.winShot], zh: [zh.rowShot, zh.winShot] });
  check('no page exception in the whole run', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++;
  console.error('✗ the suite threw: ' + (e && e.stack || e));
}
if (failed) { try { const L = hub.log().split('\n').filter((l) => /kept|may-run|restore|stopped/i.test(l)); console.error(`the hub's log: ${L.length} lines on the kept records (the last 20)\n${L.slice(-20).map((l) => '    ' + l.slice(0, 300)).join('\n')}`); } catch {} }
if (SHOTS) console.log(`\nshots: ${SHOTS}`);
console.log(`\n${failed ? `${failed} FAILED` : `ALL PASS (${passed})`}`);
process.exit(failed ? 1 : 0);
