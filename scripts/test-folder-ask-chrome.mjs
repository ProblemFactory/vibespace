#!/usr/bin/env node
// A CHAT IN A FOLDER THAT BRINGS PROGRAMS OF ITS OWN IS ASKED ABOUT FIRST, WITH A REAL CHROME (row B-d4c0, 主开发 r18836, lane bl-tests-chrome): src/server/folder-door.js in the start (src/ws-create.js), src/lib/folder-ask.js on the page.
// HEAVY: a plain copy of this checkout, its bundle built here, booted as a scratch hub; a stand-in `claude` that writes down what it was started with; a repository with a hook, a server (its name holds markup), a rule that denies.
//   ① en / zh / ja: a new chat there is not started; the DIALOG names what the folder brings, as text, and three answers; «Do not open» leaves a window that says nothing ran, and the words that were typed
//   ② Enter is «Open without them»: Claude Code starts with the person's settings alone, the folder named, its deny rule handed over; the chat says so. The next chat there is not asked about
//   ③ «Restart with them»: what the folder brings is told once more, and with the yes the same conversation is started as every other
//   ④ a folder where conversations ran before is not asked about and starts as it always did   ⑤ Session Properties say what was answered, and take it back
//   ①b a file behind a line opens in the editor beside the question; the window that waits leads back to it; a question nobody waits for goes; on a phone it makes room for the file
//   ⑦ (row B-853f) the plain Restart of a chat in which nothing was said: the same id, nothing resumed; behind its first message a resume as ever
// PNGs: $VIBESPACE_FOLDER_ASK_PNG_DIR/{ask-en,ask-zh,ask-ja,not-opened,file,phone,phone-file,without,again,with,props,props-asked}.png, or $VS_UI_SHOTS_DIR/test-folder-ask-chrome
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, vncEnv, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // THE ONE HUB BOOT: the root, the hub, and the end of everything that carries a HOME in the root
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';
// the scrub drops the run's TMPDIR, so the browser is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-folder-ask-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1400) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const J = JSON.stringify;
const PNG_DIR = process.env.VIBESPACE_FOLDER_ASK_PNG_DIR || (process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-folder-ask-chrome') : null);   // (the kit's --shots too)
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const ROOT = mintRoot('folder-ask-wt'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home');
for (const d of ['home/.claude/projects', 'home/.claude/sessions', 'home/.config', 'home/.vibespace', 'chrome-home']) fs.mkdirSync(path.join(ROOT, d), { recursive: true });

// ── THE MACHINE: the person's shell has a stand-in claude, which writes down its words and three of its variables and answers its start ──
const BIN = path.join(ROOT, 'fake-bin'), STRANGE = path.join(home, 'strange'), MINE = path.join(home, 'mine'), MARK = path.join(ROOT, 'ran.log'), SAID = path.join(ROOT, 'said.log');
for (const d of [BIN, STRANGE, MINE]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(BIN, 'claude'), `#!${process.execPath}
const fs = require('fs'), a = process.argv.slice(2); if (a[0] === '--version') { console.log('2.1.358 (Claude Code)'); process.exit(0); }
if (!a.includes('stream-json')) process.exit(0);
const at = a.indexOf('--resume'), own = a.indexOf('--session-id'), id = at >= 0 ? a[at + 1] : own >= 0 ? a[own + 1] : '5f1d0000-0000-4000-8000-' + String(process.pid).padStart(12, '0'), said = (fs.existsSync(${JSON.stringify(SAID)}) ? fs.readFileSync(${JSON.stringify(SAID)}, 'utf8') : '').includes(id);
if (at >= 0 && !said) { console.error('No conversation found with session ID: ' + id); process.exit(1); }   // (as the real one: the file of a conversation comes with its first message)
if (own >= 0 && said) { console.error('Error: Session ID ' + id + ' is already in use.'); process.exit(1); }
fs.appendFileSync(${JSON.stringify(MARK)}, JSON.stringify({ a, cwd: process.cwd(), dirs: process.env.CLAUDE_CODE_ADDITIONAL_DIRECTORIES_CLAUDE_MD || null, id }) + '\\n');
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: id, cwd: process.cwd(), model: 'claude-opus-5-6', tools: [], mcp_servers: [], permissionMode: 'default', slash_commands: [], apiKeySource: 'none', uuid: id }) + '\\n');
const file = process.env.HOME + '/.claude/projects/' + process.cwd().replace(/[/._]/g, '-') + '/' + id + '.jsonl', writes = (m) => { fs.mkdirSync(file.slice(0, file.lastIndexOf('/')), { recursive: true }); fs.appendFileSync(file, JSON.stringify({ type: 'user', uuid: m.uuid || null, sessionId: id, cwd: process.cwd(), timestamp: new Date().toISOString(), message: m.message }) + '\\n'); };   // (…with its first message, and no sooner)
let heard = ''; process.stdin.on('data', (d) => { heard += d; const l = heard.split('\\n'); heard = l.pop(); for (const x of l) { try { const m = JSON.parse(x); if (m.type === 'user') writes(m); if (m.type === 'user') fs.appendFileSync(${JSON.stringify(SAID)}, JSON.stringify({ id, cwd: process.cwd(), uuid: m.uuid || null, text: JSON.stringify(m.message.content) }) + '\\n'); } catch { } } }); process.stdin.on('end', () => process.exit(0)); process.on('SIGTERM', () => process.exit(0));
`, { mode: 0o755 });
const plant = (d) => { fs.mkdirSync(path.join(d, '.git'), { recursive: true }); fs.writeFileSync(path.join(d, '.git/HEAD'), 'ref: x\n'); fs.mkdirSync(path.join(d, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(d, '.claude/settings.json'), J({ hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'echo S3CRET' }] }] }, permissions: { deny: ['Bash(rm:*)'] } })); fs.writeFileSync(path.join(d, '.mcp.json'), J({ mcpServers: { 'db<b>x</b>': { command: 'x' } } })); };
plant(STRANGE); plant(MINE);
const LOGIN_SH = path.join(ROOT, 'login-shell');
fs.writeFileSync(LOGIN_SH, `#!/bin/sh\nPATH='${BIN}':/usr/bin:/bin; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/sh -c "$1";; *) shift;; esac; done; exit 9\n`, { mode: 0o755 });

// ── THE TREE: a plain copy of this checkout, its bundle built here ──
const wt = path.join(ROOT, 'tree');
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
fs.writeFileSync(path.join(wt, 'data/known-folders.json'), J({ v: 1, seeded: { '': 1 }, folders: [{ dir: MINE, ran: ['claude'], at: 1 }] }));   // (an instance that has its list already)
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --log-level=error', { cwd: wt, stdio: 'ignore' });

const hubEnv = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN_SH, PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' };
for (const k of ['DISPLAY', 'WAYLAND_DISPLAY', 'DBUS_SESSION_BUS_ADDRESS', 'CLAUDE_CMD', 'CODEX_CMD']) delete hubEnv[k];
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env: hubEnv });
// the browser starts through THE ONE SCRUB, handed this suite's own temp folder and a HOME in the root (rule nine of hub-boot.mjs: the helper ends it before the root goes)
const client = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1100,800', `--user-data-dir=${path.join(ROOT, 'client')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { client.kill('SIGKILL'); } catch { } };
process.on('exit', cleanup);

try {
  const up = await hub.ready({ ms: 120000 });
  check('the scratch hub answers (its SHELL a scratch login shell)', up === true, hub.log().slice(-600));
  if (!up) throw new Error('no server');
  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(J({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const SPY = `(() => { window.__answers = []; window.__toasts = [];
    const iv = setInterval(() => { if (!window.app || !app.ws || !app.ws.onGlobal || app.ws.__spied) return; app.ws.__spied = true; clearInterval(iv);
      app.ws.onGlobal((m) => { if (m && (m.type === 'created' || m.type === 'error')) window.__answers.push({ type: m.type, id: m.sessionId || null, code: m.code || null, folderWithout: m.folderWithout === true }); }); }, 50);
    new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts.push(n.textContent || ''); }).observe(document.documentElement, { childList: true, subtree: true }); })();`;
  async function newPage(lang, { width = 1600, height = 900, mobile = false } = {}) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    await S('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${J(lang)}); } catch {}` });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: J(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && app.wm && app.ws && app.ws.__spied && typeof app.createSession === 'function') && !document.getElementById('loading-screen')"), 60000, 300);
    const shot = async (name) => { if (!PNG_DIR) return; try { fs.mkdirSync(PNG_DIR, { recursive: true }); await S('Page.bringToFront'); const r = await S('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(PNG_DIR, name), Buffer.from(r.result.data, 'base64')); } catch { } };
    /** a real key, as a keyboard sends it */
    const key = async (name, code, text) => { await S('Page.bringToFront'); await S('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', key: name, code: name, windowsVirtualKeyCode: code, ...(text ? { text } : {}) }); await S('Input.dispatchKeyEvent', { type: 'keyUp', key: name, code: name, windowsVirtualKeyCode: code }); };
    return { ev, ready, shot, key, close: () => send('Target.closeTarget', { targetId: tg.result.targetId }) };
  }
  const ran = () => { try { return fs.readFileSync(MARK, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  const DIALOG = `(() => { const d = document.getElementById('folder-ask-dialog'); if (!d) return null; const q = (s) => d.querySelector(s);
    return { title: q('.dialog-header h3')?.textContent || '', where: q('.folder-ask-where')?.textContent || '', lines: [...d.querySelectorAll('.folder-ask-words')].map((x) => x.textContent), files: [...d.querySelectorAll('.folder-ask-list li')].map((x) => [...x.querySelectorAll('button.folder-ask-file')].map((b) => b.textContent).join()), buttons: ['no', 'with', 'without'].map((k) => q('.folder-ask-' + k)?.textContent || ''),
      bTags: d.querySelectorAll('.dialog-body b, .folder-ask b').length, focus: document.activeElement === q('.folder-ask-without'), text: d.textContent, shown: d.getClientRects().length > 0 }; })()`;
  const FILES = ['.claude/settings.json', '.mcp.json'], file = (i) => `document.querySelectorAll('#folder-ask-dialog button.folder-ask-file')[${i}].click()`;
  /** the editors that are open: what stands in each, where, and the question's own box */
  const EDITORS = `(() => { const box = (e) => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width) }; }, q = document.getElementById('folder-ask-dialog');
    return { q: q && q.getClientRects().length ? box(q) : null, eds: [...app.wm.windows.values()].filter((w) => w.type === 'editor').map((w) => ({ path: w._filePath, text: (w.element.querySelector('.cm-content') || {}).textContent || '', at: box(w.element), active: app.wm.activeWindowId === w.id })) }; })()`;
  const open = (pg, cwd, more = {}) => pg.ev(`(() => { window.__answers = []; app.createSession({ cwd: ${J(cwd)}, backend: 'claude', mode: 'chat', ...${J(more)} }); return 1; })()`), answer = (pg) => until(() => pg.ev("(window.__answers || [])[0] || null"), 60000);
  const WORDS = {
    en: ['This folder brings programs or settings of its own', ['Hooks: SessionStart', 'Servers: db<b>x</b>'], ['Do not open', 'Open and use them', 'Open without them']],
    zh: ['这个文件夹自带程序或设置', ['钩子：SessionStart', '服务器：db<b>x</b>'], ['不打开', '打开并使用', '不带它们打开']],
    ja: ['このフォルダーには独自のプログラムや設定が付属しています', ['フック：SessionStart', 'サーバー：db<b>x</b>'], ['開かない', '開いて使う', 'これらなしで開く']],
  };
  console.log('① the question, before anything runs');
  let en = null;
  for (const lang of ['zh', 'ja', 'en']) {
    const pg = await newPage(lang), W = WORDS[lang]; check(`${lang}: the page is up`, !!pg.ready);
    await open(pg, STRANGE, { initialMessage: 'the words I typed' }); const a = await answer(pg), d = await until(() => pg.ev(DIALOG), 10000);
    check(`${lang}: the start is refused by name and nothing ran`, !!a && a.type === 'error' && a.code === 'folder-asks' && ran().length === 0, a);
    check(`${lang}: the question names the folder, what it brings and the file behind each line, as text, with three answers`, !!d && d.title === W[0] && d.where === STRANGE && J(d.lines) === J(W[1]) && J(d.files) === J(FILES) && J(d.buttons) === J(W[2]) && d.bTags === 0 && !d.text.includes('S3CRET'), d);
    check(`${lang}: the answer that runs nothing of it has the focus`, !!d && gateOf(await until(() => pg.ev(`(${DIALOG} || {}).focus === true`), 5000)));
    await pg.shot(`ask-${lang}.png`);
    if (lang === 'en') { en = pg; break; }
    if (lang === 'ja') await pg.key('Escape', 27); else await pg.ev("document.querySelector('#folder-ask-dialog .folder-ask-no').click()");
    const left = await until(() => pg.ev("document.querySelector('.folder-not-opened')?.textContent || null"), 5000); if (lang === 'zh') await pg.shot('not-opened.png');
    check(`${lang}: ${lang === 'ja' ? 'Escape' : '«do not open»'}: nothing ran, and the words that were typed stand in the window`, !!left && left.includes('the words I typed') && left.includes(STRANGE) && ran().length === 0, left);
    await pg.close();
  }
  console.log('①b a file behind a line');
  const WAITS = "(() => { const w = document.querySelector('.folder-waits'); return w ? w.textContent : null; })()", waits = await en.ev(WAITS);
  check('the window of the chat says that it waits for the answer, and leads to the question', waits === 'This chat opens once you have answered the question about its folder.Show the question', waits);
  await en.ev(file(0)); const e1 = await until(async () => { const x = await en.ev(EDITORS); return x && x.eds.length === 1 && x.eds[0].text.includes('SessionStart') ? x : null; }, 20000); await sleep(500); const e2 = await en.ev(EDITORS); await en.shot('file.png');
  check('a press on it opens the file in the editor, as text, beside the question, which stays', !!e1 && e1.eds[0].path === path.join(STRANGE, '.claude/settings.json') && !!e2.q && e2.q.r <= e2.eds[0].at.l && !!(await en.ev(DIALOG)) && ran().length === 0, e2);
  await en.ev(file(0)); await sleep(300); await en.ev("document.querySelector('.folder-waits button').click()"); const e3 = await en.ev(EDITORS), d3 = await until(() => en.ev(`(() => { const d = ${DIALOG}; return d && d.focus ? d : null; })()`), 5000);
  check('a second press shows the same editor; and the window that waits brings the question back in front', e3.eds.length === 1 && !e3.eds[0].active && !!d3, { e3, d3 });
  const left = await newPage('en'); await open(left, STRANGE); await until(() => left.ev(DIALOG), 60000); await left.ev("app.wm.closeWindow([...app.wm.windows.values()].find((w) => w.element.querySelector('.folder-waits')).id)");
  check('a question that no window waits for any more goes, and nothing ran', gateOf(await until(async () => !(await left.ev(DIALOG)), 5000)) && ran().length === 0); await left.close();
  const phone = await newPage('en', { width: 390, height: 844, mobile: true }); await open(phone, STRANGE); await until(() => phone.ev(DIALOG), 60000); await phone.shot('phone.png'); await phone.ev(file(1));
  const p1 = await until(async () => { const x = await phone.ev(EDITORS), d = await phone.ev(DIALOG); return x && x.eds.length === 1 && x.eds[0].text.includes('mcpServers') && d && !d.shown ? x : null; }, 20000); await phone.shot('phone-file.png');
  await phone.ev("app.wm.closeWindow([...app.wm.windows.values()].find((w) => w.type === 'editor').id)"); const p2 = await until(async () => { const d = await phone.ev(DIALOG); return d && d.shown ? d : null; }, 5000);
  check('on a phone the question makes room for the file, and is back when that is closed', !!p1 && p1.eds[0].at.w >= 380 && !!p2, { p1, p2 }); await phone.close();
  console.log('② without them');
  await en.ev('window.__answers = [], 1'); await en.key('Enter', 13, '\r'); const c1 = await until(async () => ran()[0] || null, 60000), said = await until(() => en.ev("(() => { const l = document.querySelector('.chat-folder-without'); return l ? { text: l.textContent, door: !!l.querySelector('.chat-folder-with') } : null; })()"), 30000);
  const flag = (r, f) => { const i = r ? r.a.indexOf(f) : -1; return i < 0 ? null : r.a[i + 1]; }, denies = (r) => { try { return JSON.parse(flag(r, '--settings')).permissions.deny || []; } catch { return []; } };
  check('Claude Code is started with the person\'s settings alone, the folder named for its CLAUDE.md, its rule that denies handed over', !!c1 && c1.cwd === STRANGE && flag(c1, '--setting-sources') === 'user' && flag(c1, '--add-dir') === STRANGE && c1.dirs === '1' && denies(c1).includes('Bash(rm:*)'), c1);
  check('the chat says that it runs without them, and has the way back', !!said && said.text.startsWith('This chat runs without the programs and settings that its folder brings for Claude') && said.door, said);
  await sleep(600); await en.shot('without.png');
  // the words that were typed before the question: sent once, behind the answer, and drawn as those of any chat that is opened with some
  const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } }, WHERE = "[...document.querySelectorAll('.chat-msg-user')].filter((x) => x.offsetParent).map((x) => ({ chat: String(x.dataset.msgId).split(':')[0], html: x.outerHTML.slice(0, 400) }))";
  const drawn = await en.ev(WHERE), other = await newPage('en'); await open(other, MINE, { initialMessage: 'the words I typed' }); await until(async () => lines(SAID).some((x) => x.cwd === MINE), 60000); await sleep(1500); const plain = await other.ev(WHERE), heard = lines(SAID); await other.close();
  check('the words typed before the question are sent once behind the answer', heard.filter((x) => x.cwd === STRANGE).length === 1 && heard.filter((x) => x.cwd === MINE).length === 1, heard);
  // (counted chat by chat: a page that is opened later has the windows of the ones before it as well)
  const times = (l) => Object.values(l.reduce((n, x) => ({ ...n, [x.chat]: (n[x.chat] || 0) + 1 }), {})), itsOwn = plain.filter((x) => !drawn.some((y) => y.chat === x.chat));
  check('…and stand in the chat once', J(times(drawn)) === '[1]' && itsOwn.length === 1 && times(plain).every((n) => n === 1), { drawn, plain, said: heard });
  const kept = JSON.parse(fs.readFileSync(path.join(wt, 'data/known-folders.json'), 'utf8')).folders.find((f) => f.dir === STRANGE); check('the answer is kept for the folder', !!kept && kept.claude === 'without' && !kept.ran, kept);
  const two = await newPage('en'); await open(two, STRANGE); const a2 = await answer(two), c2 = await until(async () => ran().filter((r) => r.cwd === STRANGE)[1] || null, 30000); check('the next chat there is not asked about, and starts without them too', !!a2 && a2.type === 'created' && a2.folderWithout && flag(c2, '--setting-sources') === 'user' && !(await two.ev(DIALOG)), { a2, c2 }); await two.close();
  console.log('③ with them after all');
  await until(() => en.ev("(app.sidebar?._allSessions || []).some((s) => s.webuiId && (s.sessionId || s.backendSessionId || '').startsWith('5f1d'))"), 20000);
  await en.ev("document.querySelector('.chat-folder-without .chat-folder-with').click()"); const again = await until(() => en.ev(DIALOG), 10000); await en.shot('again.png');
  check('the way back tells first what the folder brings, and nothing has ended', !!again && J(again.lines) === J(WORDS.en[1]) && again.where === STRANGE && J(again.buttons) === J(['Cancel', 'Restart with them', '']) && ran().filter((r) => r.cwd === STRANGE).length === 2, again);
  await en.ev('window.__answers = [], 1'); await en.ev("document.querySelector('#folder-ask-dialog .folder-ask-with').click()"); const c3 = await until(async () => ran().find((r) => r.id === c1.id && r !== c1 && r.a.includes('--resume')) || null, 40000);
  check('the same conversation is started again, as every other start', !!c3 && flag(c3, '--resume') === c1.id && !c3.a.includes('--setting-sources') && !c3.a.includes('--add-dir') && c3.dirs === null, c3);
  const gone = await until(async () => { const x = JSON.parse(fs.readFileSync(path.join(wt, 'data/known-folders.json'), 'utf8')).folders.find((f) => f.dir === STRANGE); return x && x.claude === 'with' ? x : null; }, 15000); check('and the folder\'s answer with it', !!gone, gone);
  const a3 = await until(() => en.ev("(window.__answers || []).find((a) => a.type === 'created') || null"), 30000); check('the hub\'s own answer to that start says that nothing is left out', !!a3 && a3.folderWithout === false, a3);
  await sleep(600); check('that chat says nothing of it any more', gateOf(await until(() => en.ev("!!document.querySelector('.chat-view, .chat-container, .chat-messages') && ![...document.querySelectorAll('.chat-folder-without')].some((x) => x.offsetParent)"), 10000))); await en.shot('with.png');
  console.log('④ a folder in use');
  const n = ran().length; await open(en, MINE); const a4 = await answer(en), c4 = await until(async () => ran()[n] || null, 30000);
  check('it is not asked about, and starts as it always did', !!a4 && a4.type === 'created' && !a4.folderWithout && !!c4 && c4.cwd === MINE && !c4.a.includes('--setting-sources') && !denies(c4).includes('Bash(rm:*)') && !(await en.ev(DIALOG)), { a4, c4 });
  console.log('⑤ the way back from an answer');
  const PROPS = "(() => { const b = document.querySelector('.session-props .folder-ask-again'), r = [...document.querySelectorAll('.session-props .session-detail-row')].find((x) => x.querySelector('.session-detail-label')?.textContent === 'What this folder brings of its own'); return r ? { text: r.querySelector('.session-detail-value').textContent, door: !!b } : null; })()";
  const first5 = (a3 && a3.id) || ''; await until(() => en.ev(`!!(app.sidebar?._allSessions || []).find((s) => s.webuiId === ${J(first5)} && s.status === 'live')`), 20000); await en.ev(`app.openSessionProps((app.sidebar?._allSessions || []).find((s) => s.webuiId === ${J(first5)}))`); const p5 = await until(() => en.ev(PROPS), 15000), SEEN = "(() => { const r = [...document.querySelectorAll('.session-props .session-detail-row')].find((x) => x.querySelector('.session-detail-label')?.textContent === 'What this folder brings of its own'); r?.scrollIntoView({ block: 'center' }); return !!r; })()"; await en.ev(SEEN); await sleep(300); await en.shot('props.png');
  check('Session Properties say what was answered about the folder, with the way to take it back', !!p5 && p5.text === `New chats in ${STRANGE} use them. You said yes. This chat uses them.` && p5.door, p5);
  await en.ev("document.querySelector('.session-props .folder-ask-again').click()"); const p6 = await until(async () => { const x = await en.ev(PROPS); return x && !x.door ? x : null; }, 10000), m = ran().length; await en.ev(SEEN); await sleep(300); await en.shot('props-asked.png'); await en.ev('window.__answers = [], 1'); await open(en, STRANGE); const a5 = await answer(en), d5 = await until(() => en.ev(DIALOG), 10000);
  check('taken back: the next chat there is asked about again, and nothing ran', !!p6 && p6.text === `You are asked before the next new chat opens in ${STRANGE}. This chat uses them.` && !!a5 && a5.code === 'folder-asks' && !!d5 && ran().length === m, { p6, a5 });
  await en.ev('window.__answers = [], 1'); await en.ev("document.querySelector('#folder-ask-dialog .folder-ask-without').click()"); const a7 = await until(() => en.ev("(window.__answers || []).find((a) => a.type === 'created') || null"), 30000), of = (id) => en.ev(`fetch('/api/folder-answer?' + new URLSearchParams({ backend: 'claude', cwd: ${J(STRANGE)}, session: ${J(id)} })).then((r) => r.json()).then((x) => x.answer && x.answer.lines.map((l) => l.key).join(' '))`), its = [await of(first5), await of('')];
  check('answered anew in another chat: the line speaks of new chats there, and the one that runs with them goes on saying so', !!a7 && a7.folderWithout === true && its[0] === 'New chats in {folder} do not use them. You said no. This chat uses them.' && its[1] === 'New chats in {folder} do not use them. You said no.', { a7, its });
  console.log('⑥ with them after all, in a chat in which nothing was said');
  const BOX = `(() => { const v = [...app.sessions.values()].find((x) => x.sessionId === ${J((a7 && a7.id) || '')}); return v ? { id: v._getSessionIds().backendSessionId || '', said: v._messages.filter((m) => m.role === 'user').length } : null; })()`;
  const e6 = await until(async () => { const x = await en.ev(BOX); return x && x.id.startsWith('5f1d') ? x : null; }, 20000), runs6 = ran().length, last6 = ran()[runs6 - 1];
  await en.ev(`(() => { const v = [...app.sessions.values()].find((x) => x.sessionId === ${J((a7 && a7.id) || '')}), b = v._chatInput._textarea; b.value = 'typed and not sent'; b.dispatchEvent(new Event('input', { bubbles: true })); window.__answers = []; v._messageList.querySelector('.chat-folder-with').click(); })()`);
  await until(() => en.ev(DIALOG), 10000); await en.ev("document.querySelector('#folder-ask-dialog .folder-ask-with').click()"); const c6 = await until(async () => ran()[runs6] || null, 30000), a6 = await until(() => en.ev("(window.__answers || []).find((a) => a.type === 'created' || a.type === 'error') || null"), 30000);
  check('it has an id by then, and is started once more as it was, with what the folder brings: nothing is to go on in a conversation that has no file', !!e6 && e6.said === 0 && !!c6 && c6.cwd === STRANGE && !c6.a.includes('--resume') && !c6.a.includes('--setting-sources') && c6.id !== last6.id && !!a6 && a6.type === 'created' && a6.folderWithout === false, { e6, c6, a6 });
  const t6 = await until(() => en.ev(`[...app.sessions.values()].find((x) => x.sessionId === ${J((a6 && a6.id) || '')})?._chatInput?._textarea?.value || null`), 15000); check('what was typed there stands in its box', t6 === 'typed and not sent', t6); await sleep(600); await en.shot('empty-again.png');
  console.log('⑦ the plain Restart of an empty chat (row B-853f)');
  const viewOf = (id) => `[...app.sessions.values()].find((x) => x.sessionId === ${J(id || '')})`, restart = async (id, cid) => { const n = ran().length; await until(() => en.ev(`!!(app.sidebar?._allSessions || []).find((s) => s.webuiId === ${J(id)} && (s.sessionId || s.backendSessionId) === ${J(cid)})`), 20000); await en.ev(`window.__answers = []; app.restartConversationInPlace({ webuiId: ${J(id)} })`);
    const run = await until(async () => ran()[n] || null, 40000), a = await until(() => en.ev("(window.__answers || []).find((x) => x.type === 'created' || x.type === 'error') || null"), 30000); return { run, a }; };
  const id7 = c6 && c6.id, r7 = await restart(a6 && a6.id, id7); check('nothing was said yet: it is started again under its own id, and nothing is resumed', !!r7.run && flag(r7.run, '--session-id') === id7 && !r7.run.a.includes('--resume') && !!r7.a && r7.a.type === 'created', r7);
  await sleep(1500); const s7 = await until(() => en.ev(`(() => { const v = ${viewOf(r7.a && r7.a.id)}; return v ? { id: v._getSessionIds().backendSessionId || '', said: v._messages.filter((m) => m.role === 'user').length, text: v._messageList.textContent } : null; })()`), 15000); await en.shot('empty-restarted.png');
  check('its window stands there with an empty chat, and no word of a conversation that is missing', !!s7 && s7.said === 0 && !/No transcript|not found|could not/i.test(s7.text), s7);
  await en.ev(`app._sendChatMessage(${J((r7.a && r7.a.id) || '')}, 'the first word', ${viewOf(r7.a && r7.a.id)})`); const w7 = await until(async () => lines(SAID).find((x) => x.id === id7 && x.text.includes('the first word')) || null, 30000); await sleep(800);
  const r8 = await restart(r7.a && r7.a.id, id7); check('its first message goes into that conversation, and a Restart behind it resumes it as ever', !!w7 && !!r8.run && flag(r8.run, '--resume') === id7 && !r8.run.a.includes('--session-id') && !!r8.a && r8.a.type === 'created', { w7, r8 });
} catch (e) {
  check('the suite ran to its end', false, e && e.stack);
} finally {
  cleanup();
  console.log(`\n${failed ? failed + ' FAILED (' + passed + ' passed)' : 'ALL PASS (' + passed + ')'}`);
  process.exit(failed ? 1 : 0);
}
