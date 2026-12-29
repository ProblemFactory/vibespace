#!/usr/bin/env node
// test-resumed-line-chrome — THE LINE OF A CONVERSATION THAT A DELIVERY RESUMED, BY REAL PRESSES (row B-ae0a, 主开发 r18732): a throwaway hub in a git worktree, a stand-in for `claude` behind the REAL
// chat-wrapper, a machine's restart staged by ending all of it, and TWO pages of the hub that boots again: a desk at 1280 px and a phone at 390 px in Chinese. The jobs' moments pass while the hub is
// down, so the boot tells them late and resumes who they are for: the real jobs engine, the real resume line, the real hand-over.
//   ① four jobs resumed a conversation: the line on both pages; a press on it opens the sheet, with every name; the one the line does not name is shown in Background Work, on the desk and in the phone's
//      window; and so is a job that has ended, whose group is folded. Beside the line the release's own way to draw it
//   ② the ✕, pressed on the phone: gone on the desk too, and after the page is loaded again; the same from the keyboard
//   ③ an agent's message resumed another one: its group opens from the sheet; a later message of that agent leaves the line, the person's own message on the desk takes it from the phone. (The two pages show
//      ONE desktop: the group's window, opened on the phone, comes in front on the desk as well, a moment later. The leg waits for it, and the chat is brought back by its place in the task bar)
//   ④ one whose agent does not open its inbox: the line says that the message waits; the person's message leaves it, and once what waited is handed over it goes by itself
//   --shots <dir> (or VS_UI_SHOTS_DIR): line-1280, sheet-1280, line-390-zh, sheet-390-zh, job-390-zh, waits-1280
// Requires google-chrome + dtach (SKIP without). Run: node scripts/test-resumed-line-chrome.mjs [--shots <dir>]
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';   // FIRST (§113): the re-home before any of the tree's modules
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { mintRoot, startHub, strippedEnv, endRooted } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
import { RELEASE_LINE } from './lib/resumed-line-release.mjs';

const TMP = scratchDir('stmp-resumed-line-chrome'); fs.chmodSync(TMP, 0o700);   // the browser's own temp folder (B-1279)
const require = createRequire(import.meta.url), J = (x) => JSON.stringify(x), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report, counts } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
try { execSync('command -v dtach', { stdio: 'ignore', shell: '/bin/bash' }); } catch { console.log('SKIP: dtach is not installed: a session cannot be created here'); process.exit(0); }
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-resumed-line-chrome') : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2), VNC_ENV = await vncEnv(), BASE = `http://127.0.0.1:${PORT}`;
const root = mintRoot('resumed-line-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), stub = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), CWD = path.join(home, 'work');
for (const d of ['.claude/sessions', '.config', '.vibespace', 'work'].map((x) => path.join(home, x)).concat(stub, chromeHome)) fs.mkdirSync(d, { recursive: true });

// ── the stand-in: it says which conversation it is, answers each frame it takes, and serves an inbox as the CLI does (its record, its key, its socket). `quiet-<id>` beside it: it opens none while that file is there ──
fs.writeFileSync(path.join(stub, 'claude'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto'), args = process.argv.slice(2), DIR = ${J(stub)}, HOME = ${J(home)};
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
const again = args.includes('--resume'), sid = again ? args[args.indexOf('--resume') + 1] : crypto.randomUUID();
fs.writeFileSync(DIR + '/env-' + process.pid + '.json', JSON.stringify({ pid: process.pid, sid, again, token: process.env.VIBESPACE_SESSION_TOKEN || null }));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: sid, model: 'claude-fable-5', cwd: process.cwd(), tools: [], permissionMode: 'default', claude_code_version: '2.1.274' }) + '\\n');
if (!again) { const at = new Date().toISOString(), dir = path.join(HOME, '.claude', 'projects', process.cwd().replace(/[/._]/g, '-')), base = { timestamp: at, cwd: process.cwd(), sessionId: sid }; fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, sid + '.jsonl'), [{ type: 'user', message: { role: 'user', content: 'Good morning.' }, uuid: 'u-' + sid, ...base }, { type: 'assistant', message: { id: 'msg_' + sid, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'Good morning. I watch the harbour.' }], usage: { input_tokens: 1, output_tokens: 1 } }, uuid: 'a-' + sid, parentUuid: 'u-' + sid, ...base }].map((x) => JSON.stringify(x)).join('\\n') + '\\n'); }
const took = (line, by) => { let m = null; try { m = JSON.parse(line); } catch { } if (!m || m.type !== 'user') return; fs.appendFileSync(DIR + '/took-' + sid, by + ' ' + line + '\\n'); process.stdout.write(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, session_id: sid, result: 'ok' }) + '\\n'); };
const reader = (on) => { let b = ''; return (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); if (l.trim()) on(l); } }; };
const serve = () => {
  const reg = path.join(HOME, '.claude', 'sessions'), sock = DIR + '/in-' + process.pid + '.sock', key = crypto.randomBytes(16).toString('hex'), st = fs.readFileSync('/proc/self/stat', 'utf8'), procStart = st.slice(st.lastIndexOf(')') + 2).split(' ')[19];
  net.createServer((c) => { let authed = false; c.on('data', reader((l) => { let m = null; try { m = JSON.parse(l); } catch { } if (m && m.type === 'auth') authed = m.token === key; else if (authed) took(l, 'inbox'); })); c.on('error', () => { }); })
    .listen(sock, () => { fs.writeFileSync(path.join(reg, process.pid + '.' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16) + '.key'), key, { mode: 0o600 }); fs.writeFileSync(path.join(reg, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: sid, messagingSocketPath: sock, procStart, startedAt: Date.now() })); });
};
(function open() { if (again && fs.existsSync(DIR + '/quiet-' + sid)) return void setTimeout(open, 200); serve(); })();
process.stdin.on('data', reader((l) => took(l, 'typed'))); process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });

// ── the hub over the tree's own files, booted twice; an agent's own tools ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
let hub = null; const boot = () => { hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: home, CLAUDE_CMD: path.join(stub, 'claude'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1', VS_NO_REAL_CLI: '1' } }); return hub.ready({ ms: 30000 }); };
const WebSocket = require('ws'); let ws = null; const frames = [];
const connect = async () => { ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`); await new Promise((r) => ws.on('open', r)); ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } }); };
const until = async (is, ms = 20000) => { for (const t0 = Date.now(); ;) { const v = await is(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(150); } };
const runs = () => fs.readdirSync(stub).filter((f) => f.startsWith('env-')).map((f) => { try { return JSON.parse(fs.readFileSync(path.join(stub, f), 'utf8')); } catch { return null; } }).filter(Boolean);
const tookOf = (sid) => { try { return fs.readFileSync(path.join(stub, `took-${sid}`), 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const cli = (bin, args, token) => new Promise((res) => { const p = spawn(process.execPath, [path.join(wt, 'data/bin', bin), ...args], { env: { PATH: process.env.PATH, HOME: home, VIBESPACE_API: BASE, VIBESPACE_SESSION_TOKEN: token }, stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; }); p.on('close', (code) => res({ code, out })); });
const live = async (name) => { const had = new Set(runs().map((x) => x.sid)), reqId = `rl-${name}`; ws.send(J({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId, name })); const c = await until(() => frames.find((m) => m && m.type === 'created' && m.reqId === reqId)), st = await until(() => runs().find((x) => !had.has(x.sid) && x.token)); return { name, wid: c && c.sessionId, sid: st && st.sid, token: st && st.token }; };
/** the live row of a conversation as every page gets it, by its id */
const rowOf = (sid) => { for (let i = frames.length - 1; i >= 0; i--) if (frames[i] && frames[i].type === 'active-sessions') return frames[i].sessions.find((x) => x && (x.backendSessionId === sid || x.claudeSessionId === sid)) || null; return null; };
const resumed = (sid, ms = 120000) => until(() => { const r = rowOf(sid); return r && r.resumedBy ? r : null; }, ms);

// ── the browser: two pages of it. It starts behind the machine's restart, which ends everything under this suite's folder ──
let chrome = null; const browser = async () => { const { child, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', `--user-data-dir=${wt}-chrome`, 'about:blank'],
  { env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome }, suite: 'test-resumed-line-chrome' }); chrome = child; if (!target) throw new Error('chrome never exposed a CDP page target'); return target; };
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome?.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);
const pend = new Map(), pageErrors = [], shots = []; let seq = 0;
armWatchdog({ capMs: 600e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
/** the page has told the hub of its windows and has nothing of the other page's left to lay: its last save is read, no record waits or is being laid (a window opened while one is on its way is judged by a record that cannot know it) */
const OWES_NOTHING = `(() => { const lm = app.layoutManager; return !lm._restoring && !lm._deferT && !lm._pendingRemote.size && !lm._unacked.length && Date.now() - (lm._saveAskedAt || 0) > 600; })()`;
async function pageOn(url, { phone = false } = {}) {
  const sock = new WebSocket(url, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
  sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error(`cdp timeout: ${method}`)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); if (m.error) rej(new Error(m.error.message)); else res(m.result); }); sock.send(J({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`page threw: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
  const waitFor = async (expr, ms = 20000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { try { if (await evalJs(expr)) return true; } catch { } await sleep(120); } return false; };
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (phone) {
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `{ const get = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return k === 'vibespace.lang' ? 'zh' : get.call(this, k); }; }` });   // (the two pages share one store: this one alone reads Chinese)
    await cdp('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36', platform: 'Linux armv8l' });
    await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'hover', value: 'none' }, { name: 'pointer', value: 'coarse' }] });
  }
  await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const p = { cdp, evalJs, waitFor, press: realClicker({ evalJs, cdp }) };
  p.load = async () => { await cdp('Page.navigate', { url: `${BASE}/` }); await sleep(300); await evalJs('new Promise((res, rej) => { const t0 = Date.now(); (function w() { if (window.app) return res(app.ready); if (Date.now() - t0 > 20000) return rej(new Error("no app after 20s")); setTimeout(w, 150); })(); })'); };
  const V = (c) => `([...(app.sessions?.values?.() || [])].find((v) => v && v._chatInput && v.sessionId === ${J(c.wid)}))`;
  /** its window on this page, in front, its pieces found by its name */
  p.opens = async (c) => { await waitFor(OWES_NOTHING); await evalJs(`if (!${V(c)}) app.attachSession(${J(c.wid)}, ${J(c.name)}, ${J(CWD)}, { mode: 'chat', backend: 'claude' }); true`); const there = await waitFor(`!!${V(c)} && !!${V(c)}._chatInput`); for (let i = 0; there && i < 10; i++) { await evalJs(`(() => { const v = ${V(c)}; app.wm.focusWindow(v.winInfo.id); app.phoneHome?.hide?.(); v._container.dataset.suite = ${J(c.name)}; return true; })()`); await sleep(700); if (await evalJs(`app.wm.activeWindowId === ${V(c)}.winInfo.id`)) break; } return there; };   // (a phone hands the window it showed back once more, half a second after another page's came in: src/lib/layout.js _createRemoteWindow)
  p.sel = (c, s) => `[data-suite="${c.name}"] ${s}`;
  /** the line above its box, as a person sees it: '' = none */
  p.line = (c) => evalJs(`(() => { const l = document.querySelector(${J(`[data-suite="${c.name}"] .chat-resumed-line`)}); return l && !l.hidden && l.getClientRects().length ? l.textContent : ''; })()`);
  p.noLine = (c, ms = 10000) => waitFor(`(() => { const l = document.querySelector(${J(`[data-suite="${c.name}"] .chat-resumed-line`)}); return !!l && l.hidden; })()`, ms);
  p.sheet = () => evalJs(`(() => { const d = document.getElementById('resumed-sheet'); if (!d) return null; const r = d.querySelector('.dialog').getBoundingClientRect(); return { title: d.querySelector('h3').textContent, lines: [...d.querySelectorAll('p')].map((e) => e.textContent), rows: [...d.querySelectorAll('.resumed-sheet-item')].map((e) => [e.dataset.of.split(':')[0], e.querySelector('.resumed-sheet-name').textContent, e.tagName, Math.round(e.getBoundingClientRect().height)]), left: Math.round(r.left), right: Math.round(r.right), wide: document.documentElement.scrollWidth }; })()`);
  p.shot = async (name) => { if (!SHOTS) return; await sleep(400); const r = await cdp('Page.captureScreenshot', { format: 'png' }), f = path.join(SHOTS, `${name}.png`); fs.writeFileSync(f, Buffer.from(r.data, 'base64')); shots.push(f); };
  return p;
}
try {
  await boot(); await connect();
  console.log('the scene: four conversations and their jobs, then the machine restarts');
  const answers = async (p) => { try { const r = await fetch(`${BASE}${p}`); return r.status === 200 ? await r.json() : null; } catch { return null; } }, ready = !!await until(() => answers('/api/jobs'), 30000);   // (a hub that just booted answers «starting» for a moment)
  const R = await live('nightly'), M = await live('pier'), C = await live('coordinator'), W = await live('mole'), all = [R, M, C, W];
  const known = !!await until(async () => { const r = await answers('/api/channel-groups/roster'); return !!r && all.every((x) => (r.sessions || []).some((s) => s.cid === x.sid)); }), reach = (await fetch(`${BASE}/api/sessions/${M.wid}/msg-reachability`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: J({ level: 'messageable' }) })).status, AT = new Date(Date.now() + 25000).toISOString();   // (a person opens «pier» to messages of other agents)
  const set = await Promise.all([[R, 'nightly-report'], [R, 'build'], [R, 'backup'], [R, 'index-harbour'], [C, 'look-again'], [W, 'tide-table']].map(([who, name]) => cli('vibespace-job', ['notify-cron', '--name', name, '--at', AT, '--text', `the words of ${name}`], who.token)));
  const made = await cli('vibespace-msg', ['group', 'create', 'Harbour watch', M.sid, '--quiet', '--yes'], C.token);
  ok(ready && known && reach === 200 && all.every((x) => x.wid && x.sid && x.token) && set.every((r) => r.code === 0) && made.code === 0, 'four conversations of a stand-in, six one-time jobs of theirs, and a message group of two', { ready, known, reach, set: set.map((r) => r.out.slice(0, 120)), made: made.out.slice(0, 200) });
  fs.writeFileSync(path.join(stub, `quiet-${W.sid}`), ''); try { ws.close(); } catch { }
  const ended = hub.stop({ graceMs: 0 }), early = Date.now() < Date.parse(AT); await sleep(Math.max(0, Date.parse(AT) + 1500 - Date.now())); frames.length = 0;   // (a crash: nobody closes anything; and the jobs' moments pass)
  // a process that stood in a disk wait at that stop was not read, so nobody knows whose it is (hub-boot.mjs): looked for once more before the next boot. One of the scene's own is told and ended; somebody else's on this machine says nothing here
  const unread = ended.left.filter((x) => x.why === 'in an uninterruptible wait'), outlived = [...ended.left.filter((x) => !unread.includes(x)), ...(unread.length ? endRooted(root, { graceMs: 0 }).signalled : [])];
  await boot(); await connect(); const back = await resumed(R.sid), backC = await resumed(C.sid); R.wid = back && back.id; C.wid = backC && backC.id; C.token = (runs().find((x) => x.again && x.sid === C.sid) || {}).token;
  ok(early && outlived.length === 0 && !!R.wid && !!C.wid && !!C.token, 'the hub boots again, and what the jobs had to say resumes the conversations they are of', { early, outlived, unread, back: back && back.resumedBy });

  const desk = await pageOn((await browser()).webSocketDebuggerUrl); await desk.load();
  const other = await desk.cdp('Target.createTarget', { url: 'about:blank', newWindow: true }), phone = await pageOn(`ws://127.0.0.1:${CDP_PORT}/devtools/page/${other.targetId}`, { phone: true }); await phone.load();   // (a window of its own: both pages stand in front)

  const key = async (k, more = {}) => { await desk.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, ...more }); await desk.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, ...more }); await sleep(300); }, ENTER = { windowsVirtualKeyCode: 13, text: '\r' };
  /** the person's words in its box on the desk: pressed, typed, sent. A press that misses types NOTHING (the keys stand in another chat's box then) and says why → true, or the words of what went wrong */
  const says = async (c, text) => { const box = desk.sel(c, 'textarea'), at = await desk.press(box, { scroll: 'nearest' }); if (at !== true) return `not pressed: ${(desk.press.lastMiss || {}).why || 'no such box on the page'}`;
    if (!await desk.evalJs(`document.activeElement === document.querySelector(${J(box)})`)) return 'pressed, and the keys are not in the box'; await desk.cdp('Input.insertText', { text }); await desk.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await desk.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    return !!await until(() => tookOf(c.sid).some((l) => l.startsWith('typed ') && l.includes(text))) || `sent, and the program behind it never took it; the box holds ${J(await desk.evalJs(`document.querySelector(${J(box)})?.value ?? null`))}`; };
  /** one part after another, each to its own end: one that throws is a red of its own, and the next runs (with --shots both pages are pictured as a red leaves them) */
  let nth = 0; const part = async (name, fn) => {
    const had = counts.fail; nth++; console.log(name); try { await fn(); } catch (e) { ok(false, `part ${nth} ran to its end`, String((e && e.stack) || e)); }
    if (SHOTS && counts.fail > had) for (const [p, who] of [[desk, 'desk'], [phone, 'phone']]) { try { fs.writeFileSync(path.join(SHOTS, `red-${nth}-${who}.png`), Buffer.from((await p.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); } catch { } }
  };

  await part('① every name', async () => {
  await desk.opens(R); await phone.opens(R); await desk.waitFor(`!document.querySelector(${J(desk.sel(R, '.chat-resumed-line'))}).hidden`); await phone.waitFor(`!document.querySelector(${J(desk.sel(R, '.chat-resumed-line'))}).hidden`);
  const l1 = await desk.line(R), l2 = await phone.line(R); await desk.shot('line-1280'); await phone.shot('line-390-zh');
  const size = await phone.evalJs(`(() => { const b = (s) => { const r = document.querySelector(${J(phone.sel(R, ''))} + s).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), Math.round(r.right)]; }; return { x: b('.chat-resumed-x'), open: b('.chat-resumed-open'), wide: document.documentElement.scrollWidth }; })()`);
  ok(/^Resumed .+ to deliver: .+, .+, .+ \+1$/.test(l1) && /为送达以下内容而恢复：.+ \+1$/.test(l2), 'four jobs resumed it: both pages say so, three by name and one more', { l1, l2 });
  ok(size.x[0] >= 40 && size.x[1] >= 40 && size.open[1] >= 40 && size.x[2] <= 390 && size.wide <= 390, 'on the phone the sentence and its ✕ are each as large as a finger, on the screen', size);
  const rel = await desk.evalJs(`(() => { const l = document.querySelector(${J(desk.sel(R, '.chat-resumed-line'))}), e = document.createElement('div'); e.className = 'chat-resumed-line suite-release'; (${RELEASE_LINE})(e, ${J(back.resumedBy)}); l.after(e); return { presses: e.querySelectorAll('button, a, [tabindex]').length, says: e.textContent }; })()`), relPress = await desk.press('.suite-release', { scroll: 'nearest' }); await sleep(600);
  const relAfter = await desk.evalJs(`(() => { const e = document.querySelector('.suite-release'), r = { stands: !!e && !e.hidden, sheet: !!document.getElementById('resumed-sheet') }; e.remove(); return r; })()`);
  ok(rel.presses === 0 && / \+1$/.test(rel.says) && relAfter.stands && !relAfter.sheet, 'RED (the release\'s own way to draw it, beside the line): a press on it does nothing, it cannot be closed, and the fourth name stands nowhere', { rel, relPress, relAfter });
  const p1 = await desk.press(desk.sel(R, '.chat-resumed-open'), { scroll: 'nearest' }); await desk.waitFor(`document.querySelectorAll('#resumed-sheet .resumed-sheet-item').length === 4`); const s1 = await desk.sheet(); await desk.shot('sheet-1280');
  ok(p1 === true && !!s1 && s1.title === 'Why this conversation was resumed' && /^VibeSpace had restarted, and this conversation’s background work had news for it\.$/.test(s1.lines[0]) && s1.rows.map((r) => r[1]).sort().join() === 'backup,build,index-harbour,nightly-report' && s1.rows.every((r) => r[2] === 'BUTTON'), 'a press on the line: why, when, and all four, one a line', s1);
  const list = async () => ((await (await fetch(`${BASE}/api/jobs`)).json()).jobs || []), name4 = (s1.rows.find((r) => !l1.includes(r[1])) || [])[1], id4 = ((await list()).find((x) => x.name === name4) || {}).id;
  /** its card in Background Work, as a person sees it: open, marked, on the screen */
  const inSight = (p, id) => p.waitFor(`(() => { const e = [...document.querySelectorAll('[data-job="${id}"]')].find((x) => x.getClientRects().length), r = e && e.getBoundingClientRect(); return !!r && e.classList.contains('jobs-focus') && e.classList.contains('jobs-open') && r.top >= 0 && r.top < innerHeight - 20 && r.left < innerWidth; })()`, 15000);
  const p2 = await desk.press(`#resumed-sheet [data-of="job:${id4}"]`, { scroll: 'nearest' }), seen4 = await inSight(desk, id4), shut = await desk.evalJs(`!document.getElementById('resumed-sheet')`);
  ok(!!id4 && p2 === true && seen4 && shut, 'the one the line does not name is a press like the others: Background Work shows that very job', { name4, id4, p2, seen4 });
  await phone.press(phone.sel(R, '.chat-resumed-open'), { scroll: 'nearest' }); await phone.waitFor(`document.querySelectorAll('#resumed-sheet .resumed-sheet-item').length === 4`); const s2 = await phone.sheet(); await phone.shot('sheet-390-zh');
  ok(!!s2 && s2.title === '这个对话为什么恢复' && s2.left >= 0 && s2.right <= 390 && s2.wide <= 390 && s2.rows.length === 4 && s2.rows.every((r) => r[3] >= 44), 'the sheet on the phone stands on its screen, each name as large as a finger', s2);
  const p5 = await phone.press(`#resumed-sheet [data-of="job:${id4}"]`, { scroll: 'nearest' }), seen5 = await inSight(phone, id4); await phone.shot('job-390-zh'); ok(p5 === true && seen5, 'and on the phone, which has no side bar: its window shows that job', { p5, seen5 });
  await cli('vibespace-job', ['run', 'true', '--name', 'once-only'], C.token); const once = await until(async () => (await list()).find((x) => x.name === 'once-only' && x.state === 'done'), 30000), drawn = async (p) => p.evalJs(`[...document.querySelectorAll('[data-job="${once && once.id}"]')].some((x) => x.getClientRects().length)`);
  // (the hub said that it ended; the phone's list hears it a moment later, and while the job runs there its group stands open)
  await phone.evalJs('app.openJobs(); true'); const head = await phone.waitFor(`[...document.querySelectorAll('.jobs-sess-head')].some((x) => x.getClientRects().length)`), folded = head && await phone.waitFor(`[...document.querySelectorAll('.jobs-group')].some((g) => g.getClientRects().length && g.getAttribute('aria-expanded') === 'false' && g.querySelector('.jobs-group-name')?.textContent === 'once-only')`) && !(await drawn(phone)), folds = async () => J((await (await fetch(`${BASE}/api/user-state`)).json()).jobsPanelFolds || null), f0 = await folds();
  const asks = async (p) => { await p.evalJs(`app.openJobs({ focusJobId: ${J(once && once.id)} }); true`); return inSight(p, once && once.id); }, e1 = await asks(desk), e2 = await asks(phone), f1 = await folds(), has = e2 ? null : await phone.evalJs(`[...app.wm.windows.values()].map((w) => w.type + (w.id === app.wm.activeWindowId ? ' (in front)' : '') + (w.element.getClientRects().length ? '' : ' (not shown)')).join(', ')`);   // (one page after the other: the mark on the card is there for four seconds)
  ok(!!once && folded && e1 && e2 && f0 === f1, 'a job that has ended stands in a folded group and is drawn nowhere: asked for by its name it is shown, on the desk and on the phone, and the folds the person saved are as they were', { once: once && once.state, head, folded, e1, e2, f0, f1, ...(has == null ? {} : { onThePhone: has }) });
  const field = `[...document.querySelectorAll('[data-job="${once && once.id}"]')].find((x) => x.getClientRects().length)?.querySelector('.jobs-memory-input')`, there = await desk.waitFor(`!!(${field})`); await desk.evalJs(`(() => { const i = ${field}; i.closest('[data-job]').dataset.mine = '1'; i.focus(); return true; })()`); await desk.cdp('Input.insertText', { text: '777' });
  await desk.evalJs(`app.openJobs({ focusJobId: ${J(id4)} }); true`); const e3 = await inSight(desk, id4), mine = await desk.evalJs(`(() => { const i = document.querySelector('[data-mine] .jobs-memory-input'); return i ? { value: i.value, caret: document.activeElement === i } : null; })()`);
  ok(there && e3 && !!mine && mine.value.endsWith('777') && mine.caret, 'somebody types in a card of that list while another job is asked for: that one is shown, and the card, its words and the caret stay', { there, e3, mine });
  });

  await part('② its ✕', async () => {
  await phone.opens(R); await desk.opens(R);
  const x = await phone.press(phone.sel(R, '.chat-resumed-x'), { scroll: 'nearest' }), goneHere = await phone.noLine(R), goneThere = await desk.noLine(R);
  ok(x === true && goneHere && goneThere, 'its ✕ pressed on the phone: gone there, and on the desk', { x, goneHere, goneThere });
  await desk.load(); await desk.opens(R); await sleep(1500); ok(await desk.line(R) === '', 'and after the page is loaded again it does not come back', await desk.line(R));

  await desk.opens(C); const lc = await desk.waitFor(`!document.querySelector(${J(desk.sel(C, '.chat-resumed-line'))}).hidden`); await desk.evalJs(`document.querySelector(${J(desk.sel(C, '.chat-resumed-open'))}).focus(); true`); await key('Enter', ENTER); const kSheet = await desk.waitFor(`document.querySelectorAll('#resumed-sheet .resumed-sheet-item').length === 1`); await key('Escape', { windowsVirtualKeyCode: 27 }); const kShut = await desk.waitFor(`!document.getElementById('resumed-sheet')`);
  await desk.evalJs(`document.querySelector(${J(desk.sel(C, '.chat-resumed-open'))}).focus(); true`); await key('Tab', { windowsVirtualKeyCode: 9 }); const kTab = await desk.evalJs(`document.activeElement === document.querySelector(${J(desk.sel(C, '.chat-resumed-x'))})`); await key('Enter', ENTER); const kGone = await desk.noLine(C), inBox = await desk.evalJs(`document.activeElement === document.querySelector(${J(desk.sel(C, 'textarea'))})`);
  ok(lc && kSheet && kShut && kTab && kGone && inBox, 'from the keyboard: Enter on the line opens the sheet, Escape closes it, Tab goes on to the ✕, and Enter there takes the line away, and the keys are in the box', { lc, kSheet, kShut, kTab, kGone, inBox });
  });

  await part('③ an agent\'s message, and the person\'s', async () => {
  const gid = (/\b(g-[0-9a-f]{8})\b/.exec(made.out) || [])[1], sent = await cli('vibespace-msg', ['send', gid || 'Harbour watch', 'The pier light is out.', '--wake'], C.token), backM = await resumed(M.sid); M.wid = backM && backM.id;
  await desk.opens(M); await phone.opens(M); await desk.waitFor(`!document.querySelector(${J(desk.sel(M, '.chat-resumed-line'))}).hidden`); const l3 = await desk.line(M);
  ok(sent.code === 0 && !!M.wid && /to deliver: .*Harbour watch$/.test(l3), 'an agent wrote to a conversation that the restart had ended, and woke it: its line names the sender and the group', { sent: sent.out.slice(0, 200), l3 });
  await cli('vibespace-msg', ['send', gid || 'Harbour watch', 'And the bell.'], C.token); await sleep(2500); const still = [await desk.line(M), await phone.line(M)]; ok(still.every((l) => l !== ''), 'a later message of that agent leaves the line on both pages', still);
  const shows = (p) => p.evalJs(`JSON.stringify([...app.wm.windows.values()].map((w) => (w._openSpec || {}).serverId || (w._openSpec || {}).convId || w.type).sort())`), told = !!await until(async () => await desk.evalJs(OWES_NOTHING) && await phone.evalJs(OWES_NOTHING) && await shows(desk) === await shows(phone));   // both pages show the same windows, and neither has word on its way
  await phone.press(phone.sel(M, '.chat-resumed-open'), { scroll: 'nearest' }); await phone.waitFor(`document.querySelectorAll('#resumed-sheet .resumed-sheet-item').length === 1`); const s3 = await phone.sheet(), p3 = await phone.press('#resumed-sheet .resumed-sheet-item', { scroll: 'nearest' }), miss3 = p3 === true ? '' : (phone.press.lastMiss || {}).why, group = await phone.waitFor(`!document.getElementById('resumed-sheet') && [...document.querySelectorAll('.chanwin-group')].some((e) => e.getClientRects().length && /The pier light is out/.test(e.innerText))`);
  ok(!!s3 && s3.rows.length === 1 && s3.rows[0][0] === 'group' && p3 === true && group, 'its group opens from the sheet, with that message', { s3, told, p3, miss3, group, stands: [await shows(desk), await shows(phone)] });
  await phone.opens(M);
  const inFront = (is) => desk.waitFor(`(() => { const w = app.wm.windows.get(app.wm.activeWindowId); return !!w && (${is}); })()`);
  const shared = await inFront(`!!w.content.querySelector('.chanwin-group')`), under = await desk.evalJs(`(() => { const r = document.querySelector(${J(desk.sel(M, 'textarea'))}).getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.chanwin') ? 'covers the box' : 'leaves the box free'; })()`);
  const its = await desk.evalJs(`[...app.sessions.values()].find((v) => v && v._chatInput && v.sessionId === ${J(M.wid)}).winInfo.id`), p6 = shared && await desk.press(`.taskbar-item[data-win-id="${its}"]`, { scroll: 'nearest' }), raised = await inFront(`w.id === ${J(its)}`);
  console.log(`  (the group's window ${under} of the chat as it comes)`); ok(shared && p6 === true && raised, 'the group\'s window, opened on the phone, stands on the desk as well, in front: a press in the task bar brings the chat back', { shared, under, p6: p6 || (shared && (desk.press.lastMiss || {}).why) || 'not pressed', raised });
  const typed = await says(M, 'Thank you, I saw it.'), offPhone = await phone.noLine(M), offDesk = await desk.noLine(M);
  ok(typed === true && offPhone && offDesk, 'the person writes there on the desk: the line is gone, on the phone as well', { typed, offPhone, offDesk });
  });

  await part('④ what still waits', async () => {
  const backW = await until(() => { const r = rowOf(W.sid); return r && r.resumedBy && r.resumedBy.refused ? r : null; }, 120000); W.wid = backW && backW.id;
  await desk.opens(W); await phone.opens(W); await desk.waitFor(`!document.querySelector(${J(desk.sel(W, '.chat-resumed-line'))}).hidden`); const l4 = await desk.line(W); await desk.shot('waits-1280');
  ok(!!backW && backW.resumedBy.refused.code === 'inbox_not_open' && /its agent did not open its inbox within 60 s, so the message waits for its next turn/.test(l4), 'its agent did not open its inbox: the line says that the message waits', { row: backW && backW.resumedBy, l4 });
  const typedW = await says(W, 'Are you there?'); await sleep(2500); const stays = [await desk.line(W), await phone.line(W)];
  ok(typedW === true && stays.every((l) => l !== ''), 'the person writes there, and the message still waits: the line stays, on both pages', { typedW, stays });
  fs.rmSync(path.join(stub, `quiet-${W.sid}`)); const its = runs().find((r) => r.again && r.sid === W.sid), opened = !!await until(() => !!its && fs.existsSync(path.join(home, '.claude', 'sessions', `${its.pid}.json`)));   // (the record of the run that was resumed, not of the one the restart ended)
  const hand = await desk.press(desk.sel(W, '.chat-stash-go'), { scroll: 'nearest' }), handed = !!await until(() => tookOf(W.sid).some((l) => l.startsWith('inbox ') && l.includes('the words of tide-table')), 60000), w1 = await desk.noLine(W, 20000), w2 = await phone.noLine(W, 20000);
  ok(opened && handed && w1 && w2, 'its inbox opens and the message is handed over: the line goes by itself, on both pages', { opened, hand, handed, w1, w2 });
  });
  if (SHOTS) ok(shots.length === 6 && shots.every((f) => fs.statSync(f).size > 1000), `the pictures are written: ${SHOTS}`, shots);
  ok(pageErrors.length === 0, 'no exception in either page', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite ran to its end', String((e && e.stack) || e)); }
try { const L = hub.log().split('\n').filter((l) => /\[(?:delivery-wake|deliver|stash|jobs)\]/.test(l)); if (L.length) console.log(`the hub on its deliveries (the last 24):\n${L.slice(-24).map((l) => `    ${l.slice(0, 260)}`).join('\n')}`); } catch { }
report();
