#!/usr/bin/env node
// THE FIRST MESSAGE OF A NEW CHAT, AS ITS PAGE SHOWS IT, WITH A REAL CHROME (row B-fea9, 主开发 r19054 / r19069): the page's own first send, a real holder, the real chat wrapper, a stand-in for the agent program that
// writes down what it hears. What stands behind it: test-first-line-waits (the hub's half), test-first-message-whole (every start, by the socket).
//   ① an ordinary start: a message of 20,000 characters is heard whole, once, and stands in the chat once
//   ② a start of five seconds, zh / ja / en: from the third on the chat says that it waits, once; then it goes, and stands there once
//   ③ a wrapper that never comes up: the page says that the message was not sent, with its words whole and a way to copy them; no bubble stands there
//   ④ a wrapper that reads after its bound: the chat says that the message was passed on without its word; it arrives torn, its bubble says that it was not delivered, and the words are back in the box
//   ⑤ a program that ends before it reads the message: its bubble says that it was not delivered
// HEAVY: a plain copy of this checkout with its bundle built here, a scratch hub, headless Chrome. PNGs: $VS_UI_SHOTS_DIR/test-first-message-chrome/{waits-zh,waits-ja,waits-en,back,torn,unread}.png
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
{ const f = path.join(wt, 'data/bin/chat-wrapper.js');   // THE SLOW START: the program loads, and does nothing for as long as the scene's file says; under zero it ends at once
  fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), '#!/usr/bin/env node\n', `#!/usr/bin/env node\ntry { const ms = Number(require('fs').readFileSync(${J(HOLD)}, 'utf8')) || 0; if (ms < 0) process.exit(1); if (ms) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { }\n`, 'the slow start')); }
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --log-level=error', { cwd: wt, stdio: 'ignore' });

const hubEnv = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN_SH, CLAUDE_CMD: path.join(BIN, 'claude'), PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CODEX_CMD']) delete hubEnv[k];
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env: hubEnv });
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
  async function newPage(lang) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const S = (m, p) => send(m, p, a.result.sessionId);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && app.wm && app.ws && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 60000, 300);
    check(`${lang}: the page is up`, !!ready);
    const shot = async (name) => { if (!PNG_DIR) return; try { fs.mkdirSync(PNG_DIR, { recursive: true }); await S('Page.bringToFront'); const r = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); } catch { } };
    return { ev, shot, close: () => send('Target.closeTarget', { targetId: tg.result.targetId }) };
  }
  /** what a person sees in the one chat that is open: their bubbles that begin with the words, the bubble's mark, the chat's own lines, the box */
  const SEEN = (mark) => `(() => { const all = [...app.wm.windows.values()].filter((x) => x.element.querySelector('.chat-msg-user, .chat-input-area, textarea')), words = 'the first words ${mark} '; if (!all.length) return null;
    const own = (x) => [...x.element.querySelectorAll('.chat-msg-user')].filter((b) => b.textContent.includes(words)), e = (all.find((x) => own(x).length) || all[all.length - 1]).element, mine = own({ element: e });   // (a page opens the windows of the ones before it as well)
    return { bubbles: mine.length, chip: mine.map((b) => b.querySelector('.chat-queue-chip')?.textContent.trim() || '').join('|'), struck: mine.some((b) => { const x = b.querySelector('.chat-queue-chip'); return !!x && getComputedStyle(x).textDecorationLine.includes('line-through'); }), lines: [...e.querySelectorAll('.chat-msg-system')].map((x) => x.textContent.trim()).filter(Boolean), box: [...e.querySelectorAll('textarea')].map((t) => t.value).join('') }; })()`;
  const text = (chars, mark) => { const end = ` and the last word ${mark}`; let s = `the first words ${mark}`; for (let i = 0; s.length < chars; i++) s += ` w${i}`; return s.slice(0, chars - end.length) + end; };
  const heard = (cwd) => { try { return fs.readFileSync(SAID, 'utf8').trim().split('\n').map((l) => JSON.parse(l)).filter((r) => r.cwd === cwd).map((r) => r.text); } catch { return []; } };
  const start = async (pg, name, words, hold) => { const cwd = path.join(WORK, name); fs.mkdirSync(cwd, { recursive: true }); fs.writeFileSync(HOLD, hold ? String(hold) : ''); await pg.ev(`(() => { app.createSession({ cwd: ${J(cwd)}, backend: 'claude', mode: 'chat', initialMessage: ${J(words)} }); return 1; })()`); return cwd; };
  const WAITS = { zh: 'agent 还在启动。你发的内容在这里等着，它一就绪就送过去。', ja: 'エージェントはまだ起動中です。送った内容はここで待ち、準備ができしだい渡されます。', en: 'The agent is still starting. What you sent waits here and goes to it as soon as it is ready.' };

  console.log('① an ordinary start');
  { const pg = await newPage('en'), t = text(20000, 'A'), cwd = await start(pg, 'a', t, 0); await until(() => heard(cwd).length > 0, 40000); await sleep(1500); const s = await pg.ev(SEEN('A'));
    check('20,000 characters are heard whole, once', heard(cwd).length === 1 && heard(cwd)[0] === t, heard(cwd).map((x) => x.length));
    check('…and stand in the chat once, with nothing said about a wait', !!s && s.bubbles === 1 && !s.lines.some((l) => l.includes(WAITS.en)), s && { ...s, box: s.box.length }); await pg.close(); }

  console.log('② a start of five seconds');
  for (const lang of ['zh', 'ja', 'en']) {
    const pg = await newPage(lang), t = text(6000, lang), cwd = await start(pg, 'b-' + lang, t, 5000);
    const w = await until(async () => { const x = await pg.ev(SEEN(lang)); return x && x.lines.some((l) => l.includes(WAITS[lang])) ? x : null; }, 20000, 100), early = heard(cwd).length; await pg.shot(`waits-${lang}.png`);
    await until(() => heard(cwd).length > 0, 20000); await sleep(1500); const s = await pg.ev(SEEN(lang));
    check(`${lang}: the chat says that the message waits, while nobody heard it`, !!w && early === 0, w && w.lines);
    check(`${lang}: then it goes: heard whole, once, it stands in the chat once, and that it waited was said once`, heard(cwd).length === 1 && heard(cwd)[0] === t && !!s && s.bubbles === 1 && s.lines.filter((l) => l.includes(WAITS[lang])).length === 1, { heard: heard(cwd).map((x) => x.length), s: s && { ...s, box: s.box.length } }); await pg.close();
  }

  console.log('③ a wrapper that never comes up');
  { const pg = await newPage('zh'), t = text(6000, 'C'), cwd = await start(pg, 'c', t, -1); const said = await until(() => pg.ev("(() => { const x = document.querySelector('.global-toast-words'); return x && x.getClientRects().length ? x.textContent : null; })()"), 30000), s = await pg.ev(SEEN('C')); await pg.shot('back.png');
    check('nobody heard it, no bubble stands there, and the page says that it was not sent, with its words whole', heard(cwd).length === 0 && !!said && said.includes(t) && said.includes('你的消息没有发出') && (!s || s.bubbles === 0), { said: said && said.length, head: said && said.slice(0, 80), bubbles: s && s.bubbles }); await pg.close(); }

  console.log('④ a wrapper that reads after its bound');
  { const pg = await newPage('zh'), t = text(6000, 'D'), cwd = await start(pg, 'd', t, 24000);
    const u = await until(async () => { const x = await pg.ev(SEEN('D')); return x && x.lines.some((l) => l.includes('agent 还没有报告自己已就绪')) ? x : null; }, 40000), s = await until(async () => { const x = await pg.ev(SEEN('D')); return x && x.box.includes(t) && x.chip ? x : null; }, 30000); await sleep(500); await pg.shot('torn.png');
    check('at the bound the chat says that the message was passed on without its word', !!u, u && u.lines);
    check('it arrived torn: nobody heard it, its one bubble says «not delivered», and the words are back in the box', heard(cwd).length === 0 && !!s && s.bubbles === 1 && s.chip === '未送达' && s.struck === false, { heard: heard(cwd).map((x) => x.length), ...(s ? { ...s, box: s.box.length } : await pg.ev(SEEN('D'))) }); await pg.close(); }

  console.log('⑤ a program that ends before it reads');
  { fs.writeFileSync(ENDS, '1'); const pg = await newPage('zh'), t = text(300, 'E'), cwd = await start(pg, 'e', t, 0); const s = await until(async () => { const x = await pg.ev(SEEN('E')); return x && x.chip ? x : null; }, 30000); await sleep(1500); await pg.shot('unread.png'); const now = await pg.ev(SEEN('E')); fs.unlinkSync(ENDS);
    check('nobody heard it, and its one bubble says «not delivered»', heard(cwd).length === 0 && !!s && !!now && now.bubbles === 1 && now.chip === '未送达' && now.struck === false, { s, now }); await pg.close(); }
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
} finally {
  cleanup();
  console.log(`\n${failed ? failed + ' FAILED (' + passed + ' passed)' : 'ALL PASS (' + passed + ')'}`);
  process.exit(failed ? 1 : 0);
}
