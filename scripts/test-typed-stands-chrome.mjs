#!/usr/bin/env node
// test-typed-stands-chrome — WHAT A PERSON TYPED STANDS WHILE THE PAGE DRAWS AGAIN, and goes only by their own press (row B-b4ff; 主开发 r18867: the Activity
// note of a Task Group, first). Heavy, chrome: a scratch hub, its page, its own groups, real presses and typing. Beside each scene its RED: the same presses on
// a copy of that file with the old fault put back.
//   the log window: half a sentence in the note's box over a conversation's first line in that group: it stands, still in use, and NOTHING IS SENT.
//   the Task Group window, its log empty: the same over another group's new name, and over the first line of its own log.
// Run: node scripts/test-typed-stands-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: the ONE scrub of a browser's start
const SCRUB_TMP = scratchDir('stmp-typed-stands'); fs.chmodSync(SCRUB_TMP, 0o700);   // …with a temp folder of this suite's own
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('typed-stands'), wt = path.join(root, 'tree'), HOME = path.join(root, 'home'), BIN = path.join(root, 'bin'), GROUPS = path.join(root, 'groups');
for (const d of [HOME, BIN, GROUPS, path.join(root, 'chrome-home')]) fs.mkdirSync(d, { recursive: true });
const { ok, report } = checker();
const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const arg = process.argv.indexOf('--shots'), SHOTS = arg > 0 ? path.resolve(process.argv[arg + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-typed-stands-chrome') : path.join(root, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

// ── the tree: a plain copy of this checkout, its bundle built; the red copies beside the files they are made of, in a probe bundle ──
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
const lib = (f) => path.join(wt, 'src/lib', f), NO_TYPE = ["import { registerWindowType, svgIcon16 } from './window-types.js';\n", "import { svgIcon16 } from './window-types.js';\nconst registerWindowType = () => {};\n"];   // (a window type is named once a page)
for (const [file, edits] of Object.entries({
  'task-detail.js': [NO_TYPE, ["':scope > .empty-hint:only-child'", "'.empty-hint:only-child'"]],
  'task-log.js': [["import { registerOpenAction } from './window-types.js';\n", 'const registerOpenAction = () => {};\n'], ['(state.noteBox || (state.noteBox = makeNoteBox()))', 'makeNoteBox()'], ["if (how === 'blur' && state.rerendering) return;", '']],
})) fs.writeFileSync(lib(file.replace('.js', '-before.js')), edits.reduce((s, [from, to]) => anchored(s, from, to, `the old ${file}`), fs.readFileSync(lib(file), 'utf8')));
const PROBE = `export { openTaskDetail as detailBefore } from './src/lib/task-detail-before.js'; export { openTaskLog as logBefore } from './src/lib/task-log-before.js';`;
const build = (args, input) => execFileSync(path.join(repo, 'node_modules/.bin/esbuild'), ['--bundle', '--platform=browser', '--target=es2020', '--format=iife', '--log-level=error', ...args], { cwd: wt, input, stdio: ['pipe', 'ignore', 'inherit'] });
build(['src/client.js', '--outfile=public/bundle.js', '--loader:.css=css'], ''); build(['--global-name=__typedProbe', '--outfile=public/typed-probe.js'], PROBE);

fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n'); for (const n of ['crontab', 'systemctl']) fs.writeFileSync(path.join(BIN, n), '#!/bin/sh\nexit 0\n'); for (const n of fs.readdirSync(BIN)) fs.chmodSync(path.join(BIN, n), 0o755);   // no agent CLI is run, no table of the machine's read
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, TZ: 'UTC', VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: path.join(BIN, 'claude'), PATH: `${BIN}:${process.env.PATH || ''}` } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
  '--disable-background-timer-throttling', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: path.join(root, 'chrome-home') }, suite: 'test-typed-stands-chrome' });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
if (!target) { ok(false, 'boot: a chrome page target'); report(); }
const { WebSocket } = require('ws');
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map(), pageErrors = [];
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(String(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text).slice(0, 300)); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); sock.send(J({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`the page threw: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`); return r.result.value; };
const until = async (expr, ms = 10000) => { const t0 = Date.now(); for (;;) { let v = null; try { v = await evalJs(expr); } catch { /* not there yet */ } if (v) return true; if (Date.now() - t0 > ms) return false; await sleep(80); } };
const run = (body) => evalJs(`(async () => { ${body}; return true; })()`);
const shot = async (name) => { try { const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(data, 'base64')); } catch (e) { console.log(`  (picture ${name} not taken: ${e.message})`); } };
const realClick = realClicker({ evalJs, cdp });
let missed = [];
const noToasts = () => run(`document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove())`);   // (one lies over the buttons of a dialog for as long as it stands)
const press = async (sel) => { await noToasts(); const hit = !!(await realClick(sel)); if (!hit) missed.push(`${sel}: ${(realClick.lastMiss && realClick.lastMiss.why) || 'no such element'}`); return hit; };
const type = async (text) => { await cdp('Input.insertText', { text }); await sleep(120); };
const key = async (k, vk) => { for (const type of ['rawKeyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code: k, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, ...(k === 'Enter' && type === 'rawKeyDown' ? { type: 'keyDown', text: '\r' } : {}) }); await sleep(150); };
const val = (sel) => evalJs(`document.querySelector(${J(sel)})?.value ?? null`), inUse = (sel) => evalJs(`(() => { const e = document.querySelector(${J(sel)}); return !!e && e === document.activeElement; })()`);
const sent = () => evalJs('__ts.sent.splice(0)');

// ── what the page asks is counted, and an answer planted or held where a scene says so; every other ask goes to the hub ──
const WORLD = `(() => {
  const ts = window.__ts = { on: {}, hold: null, held: [], sent: [], asked: {}, real: window.fetch.bind(window) };
  ts.go = () => { ts.hold = null; for (const f of ts.held.splice(0)) f(); };
  window.fetch = (u, o) => {
    const p = new URL(String((u && u.url) || u), location.origin).pathname, m = (o && o.method) || 'GET', at = m + ' ' + p, a = ts.on[at];
    ts.asked[at] = (ts.asked[at] || 0) + 1;
    if (m !== 'GET') { let body = null; try { body = JSON.parse(o.body); } catch { } ts.sent.push({ to: p, body }); }
    const words = a === undefined ? null : JSON.stringify(typeof a === 'function' ? a() : a);   // (what the hub knew as it was asked, however late it answers)
    const answer = () => (words === null ? ts.real(u, o) : Promise.resolve(new Response(words, { headers: { 'Content-Type': 'application/json' } })));
    return ts.hold === at ? new Promise((res) => ts.held.push(() => res(answer()))) : answer();
  };
  return true; })()`;
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'en'); } catch {}" });
const up = await hub.ready() === true; ok(up, 'the hub is up'); if (!up) report();
await loadPage(cdp, hub.url('/'), { bootMs: 60000 }); await until(`!document.getElementById('loading-screen')`, 30000); await evalJs(WORLD);
await run(`await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/typed-probe.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); })`);
if (await evalJs(`typeof __typedProbe === 'object'`) !== true) { ok(false, 'the probe bundle comes up (else every scene over it falls)', pageErrors); report(); }

const seen = {};
/** one scene in both forms: a throw is a red by its name, and the walk goes on; every dialog of it closed behind it */
const scene = async (name, fn) => {
  const s = seen[name] = {};
  for (const form of ['before', 'now']) {
    missed = []; const one = s[form] = {};
    try { await run('Object.assign(__ts, { on: {}, hold: null, held: [], sent: [], asked: {} })'); await noToasts(); await fn(one, form === 'now'); } catch (e) { one.threw = String(e && e.message).slice(0, 300); }
    one.missed = missed;
    await run(`__ts.go(); for (const w of [...app.wm.windows.values()]) { w.onCloseRequest = null; app.wm.closeWindow(w.id); } for (let i = 0; i < 6 && document.querySelector('.dialog-overlay:not(.hidden) .dialog-close'); i++) { (document.querySelector('.dialog-unsaved-discard') || document.querySelector('.dialog-overlay:not(.hidden) .dialog-close')).click(); await new Promise((r) => setTimeout(r, 120)); }`);
    console.log(`  ${name} ${form}: ${J(one)}`);
  }
  ok([s.before, s.now].every((x) => !x.threw && !x.missed.length), `${name} premise, both forms: every press landed and the scene ran to its end`, [s.before, s.now].map((x) => [x.threw, x.missed]));
  return [s.now, s.before];
};
const all = (xs, f) => xs.every(f);

const group = async (title) => { const dir = path.join(GROUPS, title); fs.mkdirSync(dir, { recursive: true }); return evalJs(`(async () => { const r = await (await __ts.real('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ title, contextDir: dir }))} })).json(); for (let i = 0; i < 60 && !app.sidebar._taskById(r.task.id); i++) await new Promise((z) => setTimeout(z, 100)); return r.task.id; })()`); };
const line = (id, note, session) => run(`await __ts.real('/api/tasks/${id}/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ note, session }))} })`);
// ── the Activity note, over the hub's own groups ──
{
  const BOX = '.task-log-progadd';
  const [N, O] = await scene('the log window:', async (s, now) => {
    const id = await group(now ? 'note-now' : 'note-before'), notes = () => evalJs(`(async () => { const r = await (await __ts.real('/api/tasks/${id}/progress')).json(); return r.entries.map((p) => p.note); })()`);
    await line(id, 'the first', 'one'); await run(`${now ? 'app.openTaskLog' : '__typedProbe.logBefore.bind(null, app)'}(${J(id)}, { tab: 'activity' })`); await until(`!!document.querySelector('${BOX}') && document.querySelector('.task-log-body').textContent.includes('the first')`); await sleep(300);
    await press(BOX); await type('half a sen'); await run(`document.querySelector('.task-log-head').dataset.was = '1'`); await sent();
    await line(id, 'from another conversation', 'two'); s.drawn = await until(`!!document.querySelector('.task-log-head') && !document.querySelector('.task-log-head[data-was]')`, 5000); await sleep(600);
    s.inUse = await inUse(BOX); s.words = await val(BOX); s.sentAtTheDraw = (await sent()).map((x) => x.body?.note).filter(Boolean); s.inTheGroup = (await notes()).includes('half a sen'); if (now) await shot('note-log-window');
    if (now) {
      await type('tence'); await key('Enter', 13); await sleep(500); s.whole = await notes(); s.empty = await val(BOX);
      // …left by the person: sent, as before
      await press(BOX); await type('left by hand'); await press('.task-log-search'); await sleep(700); s.left = (await notes()).includes('left by hand');
      // …refused: it comes back in front of what was typed since
      await run(`__ts.on['POST /api/tasks/${id}/progress'] = { error: 'refused by the scene' }; __ts.hold = 'POST /api/tasks/${id}/progress'`); await press(BOX); await type('not taken'); await key('Enter', 13); await type('the next'); await run('__ts.go()'); await sleep(300); s.refused = await val(BOX); await run(`document.querySelector('${BOX}').value = ''`);
    }
  });
  ok(all([N, O], (s) => s.drawn), 'the log window: premise, both: a conversation\'s first line in the group drew the tab anew', [N, O]);
  ok(N.inUse && N.words === 'half a sen' && N.sentAtTheDraw.length === 0 && !N.inTheGroup, 'the log window: half a sentence stands over it, still in use, and NOTHING IS SENT', N);
  ok((N.whole || []).includes('half a sentence') && N.empty === '' && N.left, 'the log window: …ended with Enter it is in the group whole; left by the person, a note is sent as before', N);
  ok(N.refused === 'not taken the next', 'the log window: a note the hub refused comes back in front of what was typed since', N.refused);
  ok(!O.inUse && O.words !== 'half a sen' && O.inTheGroup === true && J(O.sentAtTheDraw) === J(['half a sen']), 'the log window: RED: the box is made anew, and what stood in it is IN THE GROUP, nobody having pressed anything', O);
  // …in the Task Group window, whose log is empty: any group's new name drew that tab anew
  const other = await group('another-group');
  const [G, H] = await scene('the Task Group window:', async (s, now) => {
    const title = now ? 'empty-now' : 'empty-before', id = await group(title), HINT = '.task-detail-body .task-log-body .empty-hint:only-child';
    await run(`${now ? 'app.openTaskDetail' : '__typedProbe.detailBefore.bind(null, app)'}(${J(id)}, { tab: 'activity' })`); s.empty = await until(`!!document.querySelector('${BOX}') && !!document.querySelector('${HINT}')`); await sleep(300);
    await press(BOX); await type('half a sen'); await sent(); await run(`document.querySelector('${BOX}').dataset.was = '1'`);
    await run(`await __ts.real('/api/tasks/${other}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'renamed ${title}' }) })`); s.told = await until(`app.sidebar._taskById(${J(other)}).title === 'renamed ${title}'`, 5000); await sleep(500);
    s.same = await evalJs(`document.querySelector('${BOX}')?.dataset.was === '1'`); s.inUse = await inUse(BOX); s.words = await val(BOX); s.sentAtTheDraw = (await sent()).map((x) => x.body?.note).filter(Boolean);
    if (now) {   // …and the first line of its own log, of a conversation nobody saw here before
      await line(id, 'the first line here', 'one'); s.line = await until(`document.querySelector('.task-detail-body .task-log-body').textContent.includes('the first line here')`, 5000); await sleep(500);
      s.overLine = [await evalJs(`document.querySelector('${BOX}')?.dataset.was === '1'`), await inUse(BOX), await val(BOX), (await sent()).filter((x) => x.body?.note).length]; await shot('note-group-window'); await run(`document.querySelector('${BOX}').value = ''`);
    }
  });
  ok(all([G, H], (s) => s.empty && s.told), 'the Task Group window: premise, both: an empty log, half a sentence in its box, another group renamed', [G, H]);
  ok(G.same && G.inUse && G.words === 'half a sen' && G.sentAtTheDraw.length === 0, 'the Task Group window: the same box, still in use, nothing sent', G);
  ok(G.line && J(G.overLine) === J([true, true, 'half a sen', 0]), 'the Task Group window: …and over the first line of its own log: the same box, still in use, nothing sent', G.overLine);
  ok(!H.same && H.words !== 'half a sen' && J(H.sentAtTheDraw) === J(['half a sen']), 'the Task Group window: RED: it draws its tab anew at another group\'s new name, and the half sentence is sent', H);
}
ok(pageErrors.length === 0, 'no uncaught error in the page', pageErrors.slice(0, 5));
console.log(`  pictures in ${SHOTS}`);
report();
