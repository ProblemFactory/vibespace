#!/usr/bin/env node
// THE FIRST MESSAGE OF A NEW CHAT, AS ITS PAGE SHOWS IT, WITH A REAL CHROME (row B-fea9, 主开发 r19054 / r19069): the page's own first send, a real holder, the real chat wrapper, a stand-in for the agent program that
// writes down what it hears. What stands behind it: test-first-line-waits (the hub's half), test-first-message-whole (every start, by the socket).
//   ① an ordinary start: a message of 20,000 characters is heard whole, once, and stands in the chat once
//   ② a start of five seconds, zh / ja / en: the words stand there from the start on, dimmed, with what they wait for; then the message stands at that place, once
//   ③ a wrapper that never comes up: the page says that the message was not sent, with its words whole and a way to copy them; its bubble stays and says «not delivered»
//   ④ a wrapper that reads after its bound: the chat says that the message was passed on without its word; it arrives torn, its bubble says that it was not delivered, and the words are back in the box
//   ⑥ three in a row before the agent runs, one with a picture: in their order, on a second page and after its reload too; the page that sent them, reloaded meanwhile, has none of them in its box; a Stop in the middle gives them back
//   ⑦ what no page keeps any more: sent, reloaded, sent again, Stop; three with a picture, reloaded, Stop: the hub gives them back, in their order. Sent, reloaded, a draft, the hub started anew: the bubble stays, «not delivered», as large as the messages
//   ⑧ three, and a wrapper that never comes up: each bubble stays, on the page that sent them and on a second one · ⑨ a goal in the wait: its ten seconds rest; dropped by a Stop beside a draft it is said, and no part of a message
//   ⑤ a program that ends before it reads the message: its bubble says that it was not delivered
// HEAVY: a plain copy of this checkout with its bundle built here, a scratch hub, headless Chrome. PNGs: $VS_UI_SHOTS_DIR/test-first-message-chrome/{waits-zh,waits-ja,waits-en,back,torn,unread,three-waiting,held-light,held-dark,lost-light,lost-dark,hub-anew,goal-stopped}.png
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, vncEnv, anchored, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE ONE HUB BOOT: the root, the hub, and the end of everything that carries a HOME in the root
import { launchChrome, waitBrowserTarget } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { driverEnv } from './lib/keeper-record-ends.mjs';   // THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';
import { zhSays, zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// the scrub drops the run's TMPDIR, so the browser is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-first-message-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const J = JSON.stringify, PNG_DIR = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-first-message-chrome') : null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const ROOT = mintRoot('first-message-page'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home'), BIN = path.join(ROOT, 'fake-bin'), WORK = path.join(home, 'work'), SAID = path.join(ROOT, 'said.log'), HOLD = path.join(ROOT, 'hold-wrapper'), ENDS = path.join(ROOT, 'ends');
for (const d of ['home/.claude/projects', 'home/.claude/sessions', 'home/.config', 'home/.vibespace', 'home/work', 'chrome-home', 'fake-bin']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2); if (a[0] === '--version') { console.log('2.1.358 (Claude Code)'); process.exit(0); }
if (!a.includes('stream-json')) process.exit(0);
if (fs.existsSync(${J(ENDS)})) { setTimeout(() => process.exit(3), 2500); return; }
const id = '5f1d0000-0000-4000-8000-' + String(process.pid).padStart(12, '0'), uuid = () => require('crypto').randomUUID();
const say = (o) => process.stdout.write(JSON.stringify({ session_id: id, uuid: uuid(), ...o }) + '\\n');
say({ type: 'system', subtype: 'init', cwd: process.cwd(), model: 'claude-opus-5-6', tools: [], mcp_servers: [], permissionMode: 'default', slash_commands: [], apiKeySource: 'none' });
let buf = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); let f = null; try { f = JSON.parse(l); } catch { } if (!f || f.type !== 'user') continue;
  const c = f.message.content; fs.appendFileSync(${J(SAID)}, JSON.stringify({ cwd: process.cwd(), text: typeof c === 'string' ? c : c.map((b) => b.text || '').join('') }) + '\\n');
  say({ type: 'assistant', message: { id: 'm' + Date.now(), role: 'assistant', model: 'claude-opus-5-6', content: [{ type: 'text', text: 'heard' }], usage: { input_tokens: 1, output_tokens: 1 } } });
  say({ type: 'result', subtype: 'success', is_error: false, duration_ms: 1, num_turns: 1, result: 'heard', usage: { input_tokens: 1, output_tokens: 1 } }); } });
process.stdin.on('end', () => process.exit(0)); process.on('SIGTERM', () => process.exit(0));
`, { mode: 0o755 });
const LOGIN_SH = path.join(ROOT, 'login-shell');
fs.writeFileSync(LOGIN_SH, `#!/bin/sh\nPATH='${BIN}':/usr/bin:/bin; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });

const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
// five seconds and once more a minute after its start a hub writes one short line of its own into each running chat (src/server/jobs-wiring.js pushAcceptToLiveSessions). Where that moment falls into scene ④'s hold, the line goes first at the bound,
// and behind a whole line a terminal cuts nothing: the message is heard, whole. Scene ④ is of a message that goes alone
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), J({ 'agents.jobNotify': false }));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
{ const f = path.join(wt, 'data/bin/chat-wrapper.js');   // THE SLOW START: the program loads, and does nothing for as long as the scene's file says; under zero it ends behind that time
  fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), '#!/usr/bin/env node\n', `#!/usr/bin/env node\ntry { const ms = Number(require('fs').readFileSync(${J(HOLD)}, 'utf8')) || 0; if (ms) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Math.abs(ms)); if (ms < 0) process.exit(1); } catch { }\n`, 'the slow start')); }
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --log-level=error', { cwd: wt, stdio: 'ignore' });

const hubEnv = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN_SH, CLAUDE_CMD: path.join(BIN, 'claude'), PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CODEX_CMD']) delete hubEnv[k];
let hub = startHub({ root: ROOT, tree: wt, port: PORT, env: hubEnv });
// the browser starts through THE ONE SCRUB, handed this suite's own temp folder and a HOME in the root (rule nine of hub-boot.mjs: the helper ends it before the root goes)
const client = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${path.join(ROOT, 'client')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { client.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);

try {
  const up = await hub.ready({ ms: 120000 });
  check('the scratch hub answers', up === true, hub.log().slice(-600));
  if (!up) throw new Error('no server');
  const ver = await waitBrowserTarget(CDP_PORT, { child: client, polls: 120 });
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(J({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  async function newPage(lang, theme = null) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const S = (m, p) => send(m, p, a.result.sessionId);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); ${theme ? `localStorage.setItem('theme', ${J(theme)});` : ''} } catch {}` });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && app.wm && app.ws && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 60000, 300);
    check(`${lang}: the page is up`, !!ready);
    const shot = async (name) => { if (!PNG_DIR) return; try { fs.mkdirSync(PNG_DIR, { recursive: true }); await S('Page.bringToFront'); const r = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); } catch { } };
    return { ev, shot, inUse: (sel) => S('Emulation.setFocusEmulationEnabled', { enabled: true }).then(() => ev(`(() => { const a = ${sel}; a.focus(); return document.hasFocus() && document.activeElement === a; })()`)), close: () => send('Target.closeTarget', { targetId: tg.result.targetId }) };
  }
  /** what a person sees in the one chat that is open: their bubbles that begin with the words, the bubble's mark, the chat's own lines, the box */
  const SEEN = (mark) => `(() => { const all = [...app.wm.windows.values()].filter((x) => x.element.querySelector('.chat-msg-user, .chat-input-area, textarea')), words = 'the first words ${mark} '; if (!all.length) return null;
    const own = (x) => [...x.element.querySelectorAll('.chat-message-list .chat-msg-user')].filter((b) => b.textContent.includes(words)), still = (x) => [...x.element.querySelectorAll('.chat-waits .chat-msg-waits')].filter((b) => b.textContent.includes(words)), e = (all.find((x) => own(x).length || still(x).length) || all[all.length - 1]).element, mine = own({ element: e }), waits = still({ element: e }), top = (b) => Math.round(b.getBoundingClientRect().top - e.getBoundingClientRect().top);   // (a page opens the windows of the ones before it as well)
    return { waits: waits.length, mark: waits.map((b) => b.querySelector('.chat-queue-chip')?.textContent.trim() || '').join('|'), at: [...waits, ...mine].map(top)[0] ?? null, dim: waits.every((b) => [...b.children].some((x) => getComputedStyle(x).opacity < 1)), bubbles: mine.length, chip: mine.map((b) => b.querySelector('.chat-queue-chip')?.textContent.trim() || '').join('|'), struck: mine.some((b) => { const x = b.querySelector('.chat-queue-chip'); return !!x && getComputedStyle(x).textDecorationLine.includes('line-through'); }), lines: [...e.querySelectorAll('.chat-msg-system')].map((x) => x.textContent.trim()).filter(Boolean), box: [...e.querySelectorAll('textarea')].map((t) => t.value).join('') }; })()`;
  const text = (chars, mark) => { const end = ` and the last word ${mark}`; let s = `the first words ${mark}`; for (let i = 0; s.length < chars; i++) s += ` w${i}`; return s.slice(0, chars - end.length) + end; };
  const heard = (cwd) => { try { return fs.readFileSync(SAID, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.cwd === cwd).map((r) => r.text); } catch { return []; } };
  const start = async (pg, name, words, hold) => { const cwd = path.join(WORK, name); fs.mkdirSync(cwd, { recursive: true }); fs.writeFileSync(HOLD, hold ? String(hold) : ''); await pg.ev(`(() => { app.createSession({ cwd: ${J(cwd)}, backend: 'claude', mode: 'chat', initialMessage: ${J(words)} }); return 1; })()`); return cwd; };
  const WAITS = { zh: zhSays('Waiting for the agent to start'), ja: 'エージェントの起動待ち', en: 'Waiting for the agent to start' }, GREY = [zhClause('The agent is still starting. What was sent waits here and goes to it as soon as it is ready.'), 'まだ起動中です', 'is still starting'];

  console.log('① an ordinary start');
  { const pg = await newPage('en'), t = text(20000, 'A'), cwd = await start(pg, 'a', t, 0); await until(() => heard(cwd).length > 0, 40000); await sleep(1500); const s = await pg.ev(SEEN('A'));
    check('20,000 characters are heard whole, once', heard(cwd).length === 1 && heard(cwd)[0] === t, heard(cwd).map((x) => x.length));
    check('…and stand in the chat once, with nothing left that waits', !!s && s.bubbles === 1 && s.waits === 0 && !s.lines.some((l) => GREY.some((g) => l.includes(g))), s && { ...s, box: s.box.length }); await pg.close(); }

  console.log('② a start of five seconds');
  for (const lang of ['zh', 'ja', 'en']) {
    const pg = await newPage(lang), t = text(6000, lang), cwd = await start(pg, 'b-' + lang, t, 5000);
    const w = await until(async () => { const x = await pg.ev(SEEN(lang)); return x && x.waits ? x : null; }, 20000, 100); await sleep(3500); const still = await pg.ev(SEEN(lang)), early = heard(cwd).length; await pg.shot(`waits-${lang}.png`);
    await until(() => heard(cwd).length > 0, 20000); await sleep(1500); const s = await pg.ev(SEEN(lang));
    check(`${lang}: while nobody heard it the words stand in the chat, dimmed, once, with what they wait for beside them and no second line about it`, early === 0 && !!w && !!still && still.waits === 1 && still.bubbles === 0 && still.mark === WAITS[lang] && still.dim === true && !still.lines.some((l) => GREY.some((g) => l.includes(g))), { early, still: still && { ...still, box: still.box.length } });
    check(`${lang}: then it goes: heard whole, once, it stands in the chat once, at the same place, and nothing waits`, heard(cwd).length === 1 && heard(cwd)[0] === t && !!s && s.bubbles === 1 && s.waits === 0 && Math.abs(s.at - still.at) <= 2, { heard: heard(cwd).map((x) => x.length), was: still && still.at, s: s && { ...s, box: s.box.length } }); await pg.close();
  }

  console.log('③ a wrapper that never comes up');
  { const pg = await newPage('zh'), t = text(6000, 'C'), cwd = await start(pg, 'c', t, -1); const said = await until(() => pg.ev("(() => { const x = document.querySelector('.global-toast-words'); return x && x.getClientRects().length ? x.textContent : null; })()"), 30000), s = await pg.ev(SEEN('C')); await pg.shot('back.png');
    check('nobody heard it: its bubble stays and says «not delivered», and the page says that it was not sent, with its words whole', heard(cwd).length === 0 && !!said && said.includes(t) && said.includes('你的消息没有发出') && !!s && s.bubbles === 0 && s.waits === 1 && s.mark === '未送达', { said: said && said.length, head: said && said.slice(0, 80), s: s && { ...s, box: s.box.length } }); await pg.close(); }

  console.log('④ a wrapper that reads after its bound');
  { const pg = await newPage('zh'), t = text(6000, 'D'), cwd = await start(pg, 'd', t, 24000);
    const u = await until(async () => { const x = await pg.ev(SEEN('D')); return x && x.lines.some((l) => l.includes(zhClause('The agent has not said that it is ready yet. What was sent has been passed on to it now. If no answer comes, send it again.'))) ? x : null; }, 40000), s = await until(async () => { const x = await pg.ev(SEEN('D')); return x && x.box.includes(t) && x.chip ? x : null; }, 30000); await sleep(500); await pg.shot('torn.png');
    check('at the bound the chat says that the message was passed on without its word', !!u, u && u.lines);
    check('it arrived torn: nobody heard it, its one bubble says «not delivered», the words are back in the box, and the wrapper\'s own line in English is not there as well', heard(cwd).length === 0 && !!s && s.bubbles === 1 && s.chip === '未送达' && s.struck === false && !s.lines.some((l) => l.includes('did not reach Claude')), { heard: heard(cwd).map((x) => x.length), ...(s ? { ...s, box: s.box.length } : await pg.ev(SEEN('D'))) }); await pg.close(); }

  console.log('⑤ a program that ends before it reads');
  { fs.writeFileSync(ENDS, '1'); const pg = await newPage('zh'), t = text(300, 'E'), cwd = await start(pg, 'e', t, 0); const s = await until(async () => { const x = await pg.ev(SEEN('E')); return x && x.chip ? x : null; }, 30000); await sleep(1500); await pg.shot('unread.png'); const now = await pg.ev(SEEN('E')); fs.unlinkSync(ENDS);
    check('nobody heard it, and its one bubble says «not delivered»', heard(cwd).length === 0 && !!s && !!now && now.bubbles === 1 && now.chip === '未送达' && now.struck === false, { s, now }); await pg.close(); }

  console.log('⑥ three in a row, one with a picture, on two pages');
  const sidOf = (pg, cwd) => until(() => pg.ev(`(() => { const w = [...app.wm.windows.values()].find((x) => x.element.textContent.includes(${J(cwd)}) && app.sessions.get(x.id)?.sessionId); return w ? app.sessions.get(w.id).sessionId : null; })()`), 20000);
  const WAITING = (sid) => `(() => { const v = window.__v = [...app.sessions.values()].find((x) => x.sessionId === ${J(sid)}) || window.__v; return v ? { tray: v._container.querySelectorAll('.chat-attach-item img').length, zoom: [v._messageList, v._waits.el].map((x) => x.style.zoom).join(), waits: [...v._container.querySelectorAll('.chat-waits .chat-msg-waits')].map((b) => [(b.textContent.match(/number (one|two|three|four)/) || [])[0], b.querySelector('.chat-queue-chip')?.textContent.trim()].join(': ')), drawn: [...v._container.querySelectorAll('.chat-message-list .chat-msg-user')].map((b) => (b.textContent.match(/number (one|two|three|four)/) || [])[0]), list: v._container.querySelectorAll('.chat-message-list .chat-msg-waits').length, total: v._total, buttons: v._container.querySelectorAll('.chat-waits button:not(:disabled)').length, box: (v._container.querySelector('textarea')?.value || '').trim() } : null; })()`;
  const open = (pg, sid, cwd) => pg.ev(`(() => { app.attachSession(${J(sid)}, 'two', ${J(cwd)}, { mode: 'chat', backend: 'claude' }); return 1; })()`);
  const type = (pg, sid, words) => pg.ev(`(() => { const v = [...app.sessions.values()].find((x) => x.sessionId === ${J(sid)}), a = v._container.querySelector('textarea'); a.value = ${J(words)}; a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })); return a.value; })()`);
  /** a picture, as the clipboard hands one over */
  const paste = async (pg, sid) => { await pg.ev(`(async () => { const v = [...app.sessions.values()].find((x) => x.sessionId === ${J(sid)}), a = v._container.querySelector('textarea'), c = document.createElement('canvas'); c.width = 240; c.height = 150; const x = c.getContext('2d'); x.fillStyle = 'rgb(30,90,200)'; x.fillRect(0, 0, 240, 150); const blob = await new Promise((r) => c.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], 'blue.png', { type: 'image/png' })); a.focus(); a.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return 1; })()`); return until(async () => (await pg.ev(WAITING(sid)))?.tray === 1, 8000, 100); };
  const three = async (pg, name, hold) => {
    const cwd = await start(pg, name, 'this is number one', hold), sid = await sidOf(pg, cwd); await until(async () => ((await pg.ev(WAITING(sid))) || { waits: [] }).waits.length === 1, 15000, 100);
    await type(pg, sid, 'this is number two'); await paste(pg, sid); await type(pg, sid, 'this is number three');
    const one = await until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length === 3 ? x : null; }, 8000, 100); return { cwd, sid, one };
  };
  const THREE = 'this is number one\n\nthis is number two\n\nthis is number three', M = 'Waiting for the agent to start', ORDER = J([`number one: ${M}`, `number two: ${M}`, `number three: 1 attachment(s) · ${M}`]), NUM = J(['number one', 'number two', 'number three']);
  { const pg = await newPage('en'), { cwd, sid, one } = await three(pg, 'f', 14000), pg2 = await newPage('en'); await open(pg2, sid, cwd); const two = await until(async () => { const x = await pg2.ev(WAITING(sid)); return x && x.waits.length ? x : null; }, 10000, 100); await pg2.shot('three-waiting.png'); const early = heard(cwd).length;
    check('they stand in the order they were typed, each with its mark; the picture is said', early === 0 && !!one && J(one.waits) === ORDER, { early, one });
    check('a page that opens the chat meanwhile shows the same, and has nothing to press on them; none of them is a message of the list or of its count', !!two && J(two.waits) === ORDER && two.buttons === 0 && two.list === 0 && two.drawn.length === 0 && two.total === 0, two);
    await pg2.ev('location.reload()').catch(() => { }); await sleep(1500); await until(() => pg2.ev("!!(window.app && app.wm && app.ws && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 30000, 300); await open(pg2, sid, cwd); const again = await until(async () => { const x = await pg2.ev(WAITING(sid)); return x && x.waits.length ? x : null; }, 6000, 100);
    check('…and after a reload of it; and in no box of it stand words that wait there', heard(cwd).length > 0 || (!!again && J(again.waits) === ORDER && again.box === '' && two.box === ''), { heard: heard(cwd).length, again, two: two && two.box });
    await until(() => heard(cwd).length >= 3, 30000); await sleep(1500); const e1 = await pg.ev(WAITING(sid)), e2 = await pg2.ev(WAITING(sid));
    check('they are heard in that order, and stand in the chat in that order on both pages, once each', J(heard(cwd).map((x) => (x.match(/number \w+/) || [])[0])) === NUM && [e1, e2].every((x) => !!x && x.waits.length === 0 && J(x.drawn) === NUM), { heard: heard(cwd), e1, e2 }); await pg2.close(); await pg.close(); }
  { const pg = await newPage('en'), cwd = await start(pg, 'h', 'this is number one', 14000), sid = await sidOf(pg, cwd); await until(async () => ((await pg.ev(WAITING(sid))) || { waits: [] }).waits.length === 1, 15000, 100); await type(pg, sid, 'this is number two'); const pinned = await until(() => fs.readFileSync(path.join(wt, 'data', 'drafts.json'), 'utf8').includes('this is number two'), 4000, 100);   // (the page keeps its words there while they wait)
    await pg.ev('location.reload()').catch(() => { }); await sleep(1500); await until(() => pg.ev("!!(window.app && app.wm && app.ws && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 30000, 300); await open(pg, sid, cwd); const back = await until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length ? x : null; }, 6000, 100), early = heard(cwd).length;
    await until(() => heard(cwd).length > 1, 20000); await sleep(1500); const end = await pg.ev(WAITING(sid));
    check('the page that sent it, reloaded inside the wait: the words stand in the chat, not in its box as well, while they wait and once they went', pinned === true && early === 0 && !!back && back.waits.length === 2 && back.box === '' && !!end && end.box === '' && J(end.drawn) === J(['number one', 'number two']) && heard(cwd).length === 2, { pinned, early, back, end, heard: heard(cwd) }); await pg.close(); }
  { const pg = await newPage('en'), { cwd, sid, one } = await three(pg, 'g', 12000); await pg.ev(`(() => { app.ws.send({ type: 'interrupt', sessionId: ${J(sid)} }); return 1; })()`); const out = await until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length === 0 && x.box.includes('three') ? x : null; }, 5000, 100) || await pg.ev(WAITING(sid));
    check('a Stop in the middle: nothing waits any more, and what this page typed is back in its box, in the order it was sent, with its picture', !!one && !!out && out.waits.length === 0 && out.box === THREE && out.tray === 1 && out.drawn.length === 0, { one, out });
    await pg.ev(`(() => { const v = window.__v; v._chatInput._attachments = []; v._chatInput._renderAttachments(); return 1; })()`);
    await pg.ev(`(() => { const a = [...app.sessions.values()].find((x) => x.sessionId === ${J(sid)})._container.querySelector('textarea'); a.value = ''; a.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`); await type(pg, sid, 'this is number four'); const w4 = await until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length === 1 ? x : null; }, 5000, 100);
    await until(() => heard(cwd).length > 0, 30000); await sleep(1500); const e4 = await pg.ev(WAITING(sid));
    check('…and what is typed after it waits, goes, and is all that the program hears', !!w4 && J(heard(cwd)) === J(['this is number four']) && !!e4 && J(e4.drawn) === J(['number four']) && e4.waits.length === 0, { w4, heard: heard(cwd), e4 }); await pg.close(); }

  const isUp = (pg) => until(() => pg.ev("!!(window.app && app.wm && app.ws && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 30000, 300);
  const reload = async (pg, sid, cwd, n) => { await until(() => fs.readFileSync(path.join(wt, 'data', 'drafts.json'), 'utf8').includes('this is number'), 4000, 100); await pg.ev('location.reload()').catch(() => { }); await sleep(1500); await isUp(pg); await open(pg, sid, cwd); return until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length === n ? x : null; }, 6000, 100); };
  const stop = (pg, sid) => pg.ev(`(() => { app.ws.send({ type: 'interrupt', sessionId: ${J(sid)} }); return 1; })()`), draft = (pg, words) => pg.ev(`(() => { const a = window.__v._container.querySelector('textarea'); a.value = ${J(words)}; a.dispatchEvent(new Event('input', { bubbles: true })); return 1; })()`);
  const first = async (pg, name, hold) => { const cwd = await start(pg, name, 'this is number one', hold), sid = await sidOf(pg, cwd); await until(async () => ((await pg.ev(WAITING(sid))) || { waits: [] }).waits.length === 1, 15000, 100); return { cwd, sid }; };
  const toasts = (pg) => pg.ev("[...document.querySelectorAll('.global-toast')].map((e) => e.textContent).join(' | ')");
  console.log('⑦ what no page keeps any more');
  { const pg = await newPage('en'), { cwd, sid } = await first(pg, 'j', 14000), back = await reload(pg, sid, cwd, 1); await type(pg, sid, 'this is number two'); await until(async () => (await pg.ev(WAITING(sid))).waits.length === 2, 4000, 100); await stop(pg, sid);
    const want = 'this is number one\n\nthis is number two', out = await until(async () => { const x = await pg.ev(WAITING(sid)); return x.waits.length === 0 && x.box === want ? x : null; }, 6000, 100) || await pg.ev(WAITING(sid)), said = await toasts(pg); await sleep(3500); const still = await pg.ev(WAITING(sid));
    check('sent, reloaded, sent again, then a Stop: both stand in the box, in their order, and nothing waits', heard(cwd).length === 0 && !!back && back.box === '' && out.box === want && out.waits.length === 0 && still.box === want && still.waits.length === 0, { back, out, still, said }); await pg.close(); }
  { const pg = await newPage('en'), { cwd, sid, one } = await three(pg, 'k', 16000), back = await reload(pg, sid, cwd, 3), used = await pg.inUse("window.__v._container.querySelector('textarea')"); await stop(pg, sid);
    const out = await until(async () => { const x = await pg.ev(WAITING(sid)); return x.waits.length === 0 && x.box === THREE && x.tray === 1 ? x : null; }, 6000, 100) || await pg.ev(WAITING(sid)), said = await toasts(pg); await sleep(3500); const still = await pg.ev(WAITING(sid));
    check('three in a row, one with a picture, reloaded, somebody about to write in the box, then a Stop: all three stand in it, in their order, once, and the picture in the tray', used === true && heard(cwd).length === 0 && !!one && !!back && back.box === '' && back.tray === 0 && out.box === THREE && out.tray === 1 && out.waits.length === 0 && still.box === THREE && still.tray === 1 && still.waits.length === 0, { back, out, still, said }); await pg.close(); }
  { const pg = await newPage('en'), { cwd, sid } = await first(pg, 'l', 16000); await pg.ev("localStorage.setItem('termFontSize', '20')"); const back = await reload(pg, sid, cwd, 1); await draft(pg, 'a draft'); await sleep(800); hub.stop({ hubOnly: true }); hub = startHub({ root: ROOT, tree: wt, port: PORT, env: hubEnv, log: 'hub2' }); const again = await hub.ready({ ms: 60000 });
    const lost = await until(async () => { const x = await pg.ev(WAITING(sid)); return x && x.waits.length === 1 && x.waits[0].includes('Not delivered') ? x : null; }, 25000, 200) || await pg.ev(WAITING(sid)); await pg.shot('hub-anew.png'); await pg.ev("localStorage.removeItem('termFontSize')");
    check('sent, reloaded, a draft typed, and the hub started anew: the bubble stays with its words, «Not delivered», and the draft stands in the box', again === true && !!back && J(lost.waits) === J(['number one: Not delivered']) && lost.box === 'a draft' && lost.drawn.length === 0, { again, back, lost, log: hub.log().slice(-300) });
    check('…and it is as large as the messages are: the chat\'s font size holds for what waits as well', !!back && back.zoom === `${20 / 14},${20 / 14}`.replace(/\d+\.\d+/g, (n) => String(Number(Number(n).toFixed(5)))), back && back.zoom); await pg.close(); }

  console.log('⑧ three, and a wrapper that never comes up');
  { const pg = await newPage('en', 'light'), { cwd, sid, one } = await three(pg, 'm', -16000), pg2 = await newPage('en', 'dark'); await open(pg2, sid, cwd); const two = await until(async () => { const x = await pg2.ev(WAITING(sid)); return x && x.waits.length === 3 ? x : null; }, 10000, 100);
    // (the pages of one browser share what is chosen for the theme: each is given its own right before its picture, and nothing of it is kept)
    const wears = async (p, theme, name) => { await p.ev(`app.themeManager.apply(${J(theme)}, { store: false })`); await sleep(400); await p.shot(name); return p.ev("(() => { const g = getComputedStyle(document.documentElement).getPropertyValue('--bg-root').trim(); return `${document.documentElement.dataset.theme} ${parseInt(g.slice(1, 3), 16) > 127 ? 'bright' : 'dark'}`; })()"); }, grounds = [await wears(pg, 'light', 'held-light.png'), await wears(pg2, 'dark', 'held-dark.png')];
    const NEVER = J(['number one: Not delivered', 'number two: Not delivered', 'number three: Not delivered · blue.png']), endOn = async (p) => await until(async () => { const x = await p.ev(WAITING(sid)); return x && J(x.waits) === NEVER ? x : null; }, 30000, 200) || p.ev(WAITING(sid)), l1 = await endOn(pg), l2 = await endOn(pg2); await sleep(3500); const s1 = await pg.ev(WAITING(sid)), s2 = await pg2.ev(WAITING(sid)); grounds.push(await wears(pg, 'light', 'lost-light.png'), await wears(pg2, 'dark', 'lost-dark.png'));
    check('a page in the light theme and one in the dark, each as its picture is named', J(grounds) === J(['light bright', 'dark dark', 'light bright', 'dark dark']), grounds);
    check('each of the three bubbles stays, «Not delivered», the picture by its name: on the page that sent them and on a second one', heard(cwd).length === 0 && !!one && !!two && [l1, l2, s1, s2].every((x) => !!x && J(x.waits) === NEVER), { l1, l2, s1, s2 }); await pg2.close(); await pg.close(); }

  console.log('⑨ a goal in the wait');
  { const pg = await newPage('en'), { cwd, sid } = await first(pg, 'n', 15000); await type(pg, sid, '/goal be done'); await sleep(11000); const early = heard(cwd).length, said = await toasts(pg), x = await pg.ev(WAITING(sid)); await until(() => heard(cwd).length > 0, 20000); await sleep(2500); const then = await toasts(pg), goal = await pg.ev('window.__v._container.textContent.includes("be done")');
    check('it waits for eleven seconds and more: nobody says meanwhile that it was not confirmed, or gives it back; it is set behind the message', early === 0 && ![said, then].some((s) => /not confirmed/i.test(s)) && x.box === '' && goal === true, { early, said, then, x, goal }); await pg.close(); }
  // its page is reloaded in the wait: the Enter came right behind the last key
  for (const [name, behind] of [['p', ''], ['q', 'a draft']]) {
    const pg = await newPage('en'), { cwd, sid } = await first(pg, name, 15000); await type(pg, sid, '/goal be done'); if (behind) await draft(pg, behind); await sleep(900); const back = await reload(pg, sid, cwd, 1); await until(() => heard(cwd).length > 0, 20000); await sleep(2500);
    const x = await pg.ev(WAITING(sid)), set = await pg.ev(`(() => { const v = window.__v; return !!v._statusBar?._goal || /Goal set|be done/.test([...v._container.querySelectorAll('.chat-msg-system')].map((e) => e.textContent).join(' ')); })()`);
    check(behind ? '…and one behind which a draft was typed, its page reloaded: the draft stands in the box, and the goal is set' : '…one whose page is reloaded in the wait: its words stand in the box, and it is not set as well', !!back && (behind ? x.box === behind && set === true : x.box === '/goal be done' && set === false), { back, x, set, heard: heard(cwd) }); await pg.close(); }
  { const pg = await newPage('en'), { cwd, sid } = await first(pg, 'o', 14000); await type(pg, sid, '/goal be done'); await draft(pg, 'a draft'); await sleep(600); await stop(pg, sid); const want = 'this is number one\n\na draft', out = await until(async () => { const x = await pg.ev(WAITING(sid)); return x.waits.length === 0 && x.box === want ? x : null; }, 6000, 100) || await pg.ev(WAITING(sid)); await sleep(1000);
    const line = await pg.ev("[...window.__v._container.querySelectorAll('.chat-msg-system')].map((x) => x.textContent.trim()).filter((s) => s.includes('goal')).join(' | ')"), stands = () => String(JSON.parse(fs.readFileSync(path.join(wt, 'data', 'drafts.json'), 'utf8')).data['chat:' + sid] || ''); await until(() => stands() === want, 6000, 200); const kept = stands(); await pg.shot('goal-stopped.png');   // (its file is written a moment later)
    check('…and a Stop drops it beside a draft: the chat says so with its words, and it is no part of what stands in the box, or is kept for it', heard(cwd).length === 0 && out.box === want && line.includes('no goal was set') && line.includes('/goal be done') && kept === want, { out, line, kept }); await pg.close(); }
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
} finally {
  cleanup();
  console.log(`\n${failed ? failed + ' FAILED (' + passed + ' passed)' : 'ALL PASS (' + passed + ')'}`);
  process.exit(failed ? 1 : 0);
}
