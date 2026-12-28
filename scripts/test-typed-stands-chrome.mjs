#!/usr/bin/env node
// test-typed-stands-chrome — WHAT A PERSON TYPED STANDS WHILE THE PAGE DRAWS AGAIN, and goes only by their own press (row B-b4ff; 主开发 r18867: the Activity
// note of a Task Group, first). Heavy, chrome: a scratch hub, its page, its own groups, real presses and typing. Beside each scene its RED: the same presses on
// a copy of that file with the old fault put back.
//   A DRAW takes the box out: the log window at a conversation's first line in that group; the Task Group window, its log empty, at another group's new name
//     and at the first line of its own log; the same window while the groups cannot be read. It stands, and NOTHING IS SENT.
//   NOBODY LEFT IT: the page goes to the back (another tab in front), the window is closed on another device. Nothing is sent; back, then left: sent, once.
//   REFUSED, or no hub: the words come back and it is said why; «Saved…» stands behind a yes alone.
//   …and the other boxes that save as they are left: a Context row's key file, the Backlog's «+ Park an item».
// Run: node scripts/test-typed-stands-chrome.mjs [--shots <dir>]   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { anchored, freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, stillPresser, scratchDir } from './scratch.mjs';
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
  'blur-commit.js': [["left(input, () => commit('blur')); });", "afterPointerUp(() => commit('blur')); });"], ['export function left(input, fn) {\n', 'export function left(input, fn) {\n  if (fn) { afterPointerUp(fn); return; }\n']],   // every «blur» a leaving
  'task-detail.js': [NO_TYPE, ["from './task-log.js';", "from './task-log-before.js';"], ["from './blur-commit.js';", "from './blur-commit-before.js';"], ["':scope > .empty-hint:only-child'", "'.empty-hint:only-child'"], ['if (viewer) viewer.render(); else sayHeld();', 'sayHeld();'],
    ['if (await writeRows(rows)) return;', 'await writeRows(rows); if (rows) return;'], ["add.value = keyTyped.get(rk) || '';", '']],
  'task-log.js': [["import { registerOpenAction } from './window-types.js';\n", 'const registerOpenAction = () => {};\n'], ["from './blur-commit.js';", "from './blur-commit-before.js';"], ['(state.noteBox || (state.noteBox = makeNoteBox()))', 'makeNoteBox()'], ['if (!r || r.error) {', 'if (r && r.error) {'], ['state.noteEnds?.(); ', '']],
})) fs.writeFileSync(lib(file.replace('.js', '-before.js')), edits.reduce((s, [from, to]) => anchored(s, from, to, `the old ${file}`), fs.readFileSync(lib(file), 'utf8')));
for (const [file, edits] of Object.entries({   // r18889: «is it drawn» asked too late, behind the press that hides its pane
  'blur-commit.js': [['if (inUse(input) || !drawn(input)) return;', 'if (inUse(input)) return;'], ['if (input.isConnected !== false) afterPointerUp(', 'if (input.isConnected !== false && drawn(input)) afterPointerUp(']],
  'task-log.js': [["import { registerOpenAction } from './window-types.js';\n", 'const registerOpenAction = () => {};\n'], ["from './blur-commit.js';", "from './blur-commit-late.js';"]],
})) fs.writeFileSync(lib(file.replace('.js', '-late.js')), edits.reduce((s, [from, to]) => anchored(s, from, to, `the late ${file}`), fs.readFileSync(lib(file), 'utf8')));
const PROBE = `export { openTaskDetail as detailBefore } from './src/lib/task-detail-before.js'; export { openTaskLog as logBefore } from './src/lib/task-log-before.js'; export { openTaskLog as logLate } from './src/lib/task-log-late.js';`;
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
const sent = () => evalJs('__ts.sent.splice(0)'), toasts = () => evalJs(`[...document.querySelectorAll('#global-toasts .global-toast-body')].map((x) => x.textContent).join(' | ')`);
/** what a box's words were sent as since the last look: a note, a Backlog row, a row's key files */
const sentWords = async () => (await sent()).map((x) => x.body?.note || x.body?.backlogAdd?.text || (x.body?.ctx && x.body.ctx.flatMap((c) => c.keys || []).join())).filter(Boolean);
/** a finger on `sel`: the release comes before the press the browser makes of it, and with that press the box is left → what the page heard */
const finger = stillPresser({ evalJs, cdp }), tap = async (sel) => { await run(`window.__finger = null; document.addEventListener('pointerdown', (e) => { window.__finger = e.pointerType; }, { once: true, capture: true })`); const hit = await finger(sel, { touch: true }); await sleep(400); return hit && evalJs('window.__finger'); };
/** another tab of the browser in front of the page, and back. Counted in the page: the «blur» its box heard while it was still the one in use */
const away = async (sel) => {
  await run(`const b = document.querySelector(${J(sel)}); window.__heard = 0; b.addEventListener('blur', () => { if (document.activeElement === b) window.__heard++; })`);
  const tab = async (what, how = 'GET') => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/${what}`, { method: how })).text(), { id } = JSON.parse(await tab('new?about:blank', 'PUT')); await tab(`activate/${id}`); let how = 'another tab', heard = await until('window.__heard > 0', 3000);
  if (!heard) { how = 'the focus taken from the page'; await cdp('Emulation.setFocusEmulationEnabled', { enabled: true }); await sleep(200); await cdp('Emulation.setFocusEmulationEnabled', { enabled: false }); heard = await until('window.__heard > 0', 3000); }
  await sleep(500); return { heard, how, back: async () => { await tab(`close/${id}`); await tab(`activate/${target.id}`); await cdp('Page.bringToFront'); await sleep(400); } };
};

// ── what the page asks is counted, and an answer planted, or none given, where a scene says so; every other ask goes to the hub ──
const WORLD = `(() => {
  const ts = window.__ts = { on: {}, gone: null, sent: [], real: window.fetch.bind(window) };
  window.fetch = (u, o) => {
    const p = new URL(String((u && u.url) || u), location.origin).pathname, m = (o && o.method) || 'GET', at = m + ' ' + p, a = ts.on[at];
    if (m !== 'GET') { let body = null; try { body = JSON.parse(o.body); } catch { } ts.sent.push({ to: p, body }); }
    if (ts.gone === at) return Promise.reject(new TypeError('the scene: no hub'));
    const words = a === undefined ? null : JSON.stringify(a);
    return words === null ? ts.real(u, o) : Promise.resolve(new Response(words, { status: (a && a.status) || 200, headers: { 'Content-Type': 'application/json' } }));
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
const scene = async (name, fn, old = 'before') => {   // `old` = the name of the other form
  const s = seen[name] = {};
  for (const form of [old, 'now']) {
    missed = []; const one = s[form] = {};
    try { await run('Object.assign(__ts, { on: {}, gone: null, sent: [] })'); await noToasts(); await fn(one, form === 'now'); } catch (e) { one.threw = String(e && e.message).slice(0, 300); }
    one.missed = missed;
    await run(`for (const w of [...app.wm.windows.values()]) { w.onCloseRequest = null; app.wm.closeWindow(w.id); } for (let i = 0; i < 6 && document.querySelector('.dialog-overlay:not(.hidden) .dialog-close'); i++) { (document.querySelector('.dialog-unsaved-discard') || document.querySelector('.dialog-overlay:not(.hidden) .dialog-close')).click(); await new Promise((r) => setTimeout(r, 120)); }`);
    console.log(`  ${name} ${form}: ${J(one)}`);
  }
  ok([s[old], s.now].every((x) => !x.threw && !x.missed.length), `${name} premise, both forms: every press landed and the scene ran to its end`, [s[old], s.now].map((x) => [x.threw, x.missed]));
  return [s.now, s[old]];
};
const all = (xs, f) => xs.every(f), holds = (f) => { try { return f() === true; } catch { return false; } };   // (a scene that did not run to its end is red by its premise, and the walk goes on)

const group = async (title) => { const dir = path.join(GROUPS, title); fs.mkdirSync(dir, { recursive: true }); return evalJs(`(async () => { const r = await (await __ts.real('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ title, contextDir: dir }))} })).json(); for (let i = 0; i < 60 && !app.sidebar._taskById(r.task.id); i++) await new Promise((z) => setTimeout(z, 100)); return r.task.id; })()`); };
/** a line of a conversation in a group's log. On the page as well: one that comes late draws the tab anew under the scene's next step */
const line = async (id, note, session) => {
  await run(`await __ts.real('/api/tasks/${id}/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: ${J(J({ note, session }))} })`);
  if (!await until(`(app.sidebar._taskById(${J(id)})?.progress || []).some((p) => p.note === ${J(note)})`, 8000)) missed.push(`the page heard no «${note}»`);
  await sleep(300);
};
const notesOf = (id) => evalJs(`(async () => (await (await __ts.real('/api/tasks/${id}/progress')).json()).entries.map((p) => p.note))()`), rowOf = (id) => evalJs(`(async () => (await (await __ts.real('/api/tasks')).json()).tasks.find((x) => x.id === ${J(id)}))()`);
const change = (id, patch) => run(`await __ts.real('/api/tasks/${id}', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: ${J(J(patch))} })`);
const BOX = '.task-log-progadd', PARK = '.task-log-add:not(.task-log-progadd)', HALF = 'half a sen', FIND = '.task-log-search', SAVED = 'Saved when you left the box', TAB = (k) => `.task-detail-tabs .sidebar-subtab[data-tab="${k}"]`;
const openLog = async (now, id, tab = 'activity', old = 'logBefore') => { await run(`${now ? 'app.openTaskLog' : `__typedProbe.${old}.bind(null, app)`}(${J(id)}, { tab: '${tab}' })`); const there = await until(`!!document.querySelector('.task-log-body')`); await sleep(300); return there; };
const openGroup = async (now, id, tab) => { await run(`${now ? 'app.openTaskDetail' : '__typedProbe.detailBefore.bind(null, app)'}(${J(id)}, { tab: '${tab}', full: true })`); const there = await until(`!!document.querySelector('.task-detail-tabs')`); await sleep(300); return there; };
const half = async (sel = BOX, words = HALF) => { await press(sel); await type(words); await run(`document.querySelector(${J(sel)}).dataset.was = '1'`); await sent(); };
const stands = async (sel = BOX) => ({ same: await evalJs(`document.querySelector(${J(sel)})?.dataset.was === '1'`), inUse: await inUse(sel), words: await val(sel), sent: await sentWords() });
const whole = (x) => !!x && x.same && x.inUse && x.words === HALF && x.sent.length === 0;

// ── A DRAW takes the box out ──
{
  const [N, O] = await scene('the log window, a conversation\'s first line:', async (s, now) => {
    const id = await group(now ? 'note-now' : 'note-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half(); await run(`document.querySelector('.task-log-head').dataset.was = '1'`);
    await line(id, 'from another conversation', 'two'); s.drawn = await until(`!!document.querySelector('.task-log-head') && !document.querySelector('.task-log-head[data-was]')`, 5000); await sleep(600);
    s.is = await stands(); s.inTheGroup = (await notesOf(id)).includes(HALF); if (now) { await shot('note-log-window'); await type('tence'); await key('Enter', 13); await sleep(500); s.notes = await notesOf(id); s.empty = await val(BOX); }
  });
  ok(holds(() => N.drawn && O.drawn), 'the log window: premise, both: a conversation\'s first line in the group drew the tab anew', [N, O]);
  ok(holds(() => whole(N.is) && !N.inTheGroup), 'the log window: half a sentence stands over it, still in use, and NOTHING IS SENT', N);
  ok(holds(() => J(N.notes.filter((x) => x.startsWith('half'))) === J(['half a sentence']) && N.empty === ''), 'the log window: …ended with Enter it is in the group, whole and once', N.notes);
  ok(holds(() => !O.is?.inUse && O.inTheGroup === true && J(O.is.sent) === J([HALF])), 'the log window: RED: what stood in the box is IN THE GROUP, nobody having pressed anything', O);

  const other = await group('another-group');
  const [G, H] = await scene('the Task Group window, its log empty:', async (s, now) => {
    const title = now ? 'empty-now' : 'empty-before', id = await group(title); await openGroup(now, id, 'activity'); s.empty = await until(`!!document.querySelector('.task-detail-body .task-log-body .empty-hint:only-child')`); await half();
    await change(other, { title: `renamed ${title}` }); s.told = await until(`app.sidebar._taskById(${J(other)}).title === 'renamed ${title}'`, 5000); await sleep(500); s.is = await stands();
    if (now) { await run(`document.querySelector('.task-log-head').dataset.was = '1'`); await line(id, 'the first line here', 'one'); s.line = await until(`document.querySelector('.task-detail-body .task-log-body').textContent.includes('the first line here') && !document.querySelector('.task-log-head[data-was]')`, 5000); await sleep(500); s.overLine = await stands(); await shot('note-group-window'); await run(`document.querySelector('${BOX}').value = ''`); }
  });
  ok(holds(() => G.empty && H.empty && G.told && H.told), 'the Task Group window: premise, both: an empty log, half a sentence in its box, another group renamed', [G, H]);
  ok(holds(() => whole(G.is)), 'the Task Group window: the same box, still in use, nothing sent', G);
  ok(holds(() => G.line && !!G.overLine && whole(G.overLine)), 'the Task Group window: …and over the first line of its own log, which drew the tab anew', G.overLine);
  ok(holds(() => !H.is?.same && J(H.is?.sent) === J([HALF])), 'the Task Group window: RED: it opens its tab anew at another group\'s new name, and the half sentence is sent', H);

  const [K, L] = await scene('the groups cannot be read for a while:', async (s, now) => {
    const id = await group(now ? 'held-now' : 'held-before'); await line(id, 'the first', 'one'); await openGroup(now, id, 'settings'); await press(TAB('activity')); await until(`!!document.querySelector('${BOX}')`); await half();
    await run(`__ts.on['GET /api/tasks'] = { unread: { code: 'torn' } }; app.sidebar._fetchTasks()`); s.held = await until(`document.querySelector('.task-detail-body').textContent.includes('cannot be read right now') && !document.querySelector('${BOX}')`, 5000); await sleep(400); s.sent = await sentWords();
    await run(`delete __ts.on['GET /api/tasks']; app.sidebar._fetchTasks()`); s.lifted = await until(`!!document.querySelector('${BOX}')`, 5000); await sleep(300); s.words = await val(BOX); s.after = await sentWords(); s.inTheGroup = (await notesOf(id)).includes(HALF); await run(`document.querySelector('${BOX}').value = ''`);
    if (now) {   // …the caret goes nowhere as they read again: a person who typed in the Backlog's box, and went to another one meanwhile, types on there
      await press(TAB('backlog')); await until(`!!document.querySelector('${PARK}')`); await half(PARK); await run(`__ts.on['GET /api/tasks'] = { unread: { code: 'torn' } }; app.sidebar._fetchTasks()`); await until(`!document.querySelector('${PARK}')`, 5000); await run(`document.body.insertAdjacentHTML('beforeend', '<textarea id="ts-else" style="position:fixed;left:0;bottom:0;z-index:99999"></textarea>'); document.getElementById('ts-else').focus()`);
      await run(`delete __ts.on['GET /api/tasks']; app.sidebar._fetchTasks()`); await until(`!!document.querySelector('${PARK}')`, 5000); await sleep(300); s.caret = await inUse('#ts-else'); s.parked = await val(PARK); await run(`document.getElementById('ts-else').remove(); document.querySelector('${PARK}').value = ''`);
    }
  });
  ok(holds(() => K.held && L.held && K.lifted && L.lifted), 'the groups cannot be read: premise, both: the window said so over the half sentence, and filled in again', [K, L]);
  ok(holds(() => K.sent.length === 0 && K.after.length === 0 && K.words === HALF && !K.inTheGroup), 'the groups cannot be read: nothing is sent, and the half sentence is in its box when they read again', K);
  ok(holds(() => K.caret === true && K.parked === HALF), 'the groups cannot be read: …half an item in the Backlog\'s box is kept as well, and the caret stays where the person went meanwhile', K);
  ok(holds(() => J(L.sent) === J([HALF]) && L.words === ''), 'the groups cannot be read: RED: it is sent, and gone from the box', L);
}
// ── NOBODY LEFT IT ──
{
  const [N, O] = await scene('another tab in front:', async (s, now) => {
    const id = await group(now ? 'away-now' : 'away-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    const a = await away(BOX); s.heard = a.heard; s.how = a.how; s.sentAway = await sentWords(); await a.back(); s.is = await stands();
    if (now) { await type('tence'); await press(FIND); await sleep(600); s.notes = await notesOf(id); s.said = await toasts(); s.empty = await val(BOX); }
  });
  ok(holds(() => N.heard && O.heard), 'another tab in front: premise, both: the box heard «blur» while it was still the one in use', [N, O]);
  ok(holds(() => N.sentAway.length === 0 && whole(N.is)), 'another tab in front: nothing is sent, and back in front the half sentence is there, the box in use', N);
  ok(holds(() => J((N.notes || []).filter((x) => x.startsWith('half'))) === J(['half a sentence']) && N.empty === '' && N.said.includes(SAVED)), 'another tab in front: …then ended and left in earnest: it is sent as ever, whole and once, and that is said', N);
  ok(holds(() => J(O.sentAway) === J([HALF])), 'another tab in front: RED: the half sentence is sent as the page goes to the back', O);

  const [C, D] = await scene('the window closed on another device:', async (s, now) => {
    const id = await group(now ? 'closed-now' : 'closed-before'); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    await run(`for (const w of [...app.wm.windows.values()]) if (w._taskLogId === ${J(id)}) app.wm.closeWindow(w.id)`); s.closed = await until(`!document.querySelector('${BOX}')`, 3000); await sleep(500); s.sent = await sentWords(); s.inTheGroup = (await notesOf(id)).includes(HALF);
    await openLog(now, id); s.again = await val(BOX); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => C.closed && D.closed && C.sent.length === 0 && !C.inTheGroup && C.again === HALF), 'the window closed on another device: nothing is sent, and the half sentence stands in the box when the window opens again', [C, D]);
  ok(holds(() => D.inTheGroup === true && D.again === ''), 'the window closed on another device: RED: the half sentence is in the group', D);
}
{
  const [N, O] = await scene('its window hidden by the page:', async (s, now) => {
    const id = await group(now ? 'hidden-now' : 'hidden-before'), show = (how) => run(`for (const w of [...app.wm.windows.values()]) if (w._taskLogId === ${J(id)}) w.element.style.display = '${how}'`); await line(id, 'the first', 'one'); await openLog(now, id); await half();
    await run(`window.__heard = 0; document.querySelector('${BOX}').addEventListener('blur', () => { window.__heard++; })`); await show('none'); s.heard = await until('window.__heard > 0', 3000); await sleep(500); s.sent = await sentWords(); await show(''); await sleep(200); s.words = await val(BOX); s.inTheGroup = (await notesOf(id)).includes(HALF); await run(`document.querySelector('${BOX}').value = ''`);
  });
  ok(holds(() => N.heard && O.heard), 'its window hidden by the page: premise, both: the box heard «blur»', [N, O]);
  ok(holds(() => N.sent.length === 0 && N.words === HALF && !N.inTheGroup && O.inTheGroup === true), 'its window hidden by the page (as a drag over another window\'s tabs does): nothing is sent and the words stand; RED: the half sentence is in the group', [N, O]);
}
// ── LEFT BY THE PERSON, each way there is ──
{
  const [N, O] = await scene('left by the person:', async (s, now) => {
    const id = await group(now ? 'left-now' : 'left-before'), WIN = '.window:has(.task-detail-tabs) .win-close'; await line(id, 'the first', 'one'); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${BOX}')`);
    await press(BOX); await type('by a press'); await press(FIND); await sleep(500); await press(BOX); await type('by touch'); await noToasts(); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); s.touched = await tap(FIND); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await sleep(600); await press(BOX); await type('by Tab'); await key('Tab', 9); await sleep(500); await press(BOX); await type('by another tab of the window'); await press(TAB('backlog')); await sleep(600);
    const again = async () => { await until(`!!document.querySelector('${BOX}')`); await sleep(300); s.shown.push(await val(BOX)); }; s.shown = [];
    await press(TAB('activity')); await again(); await press(BOX); await type('by a press on its own tab'); await press(TAB('activity')); await sleep(600); await again();
    await press(BOX); await type('by closing the window'); await press(WIN); await sleep(700); await openGroup(now, id, 'activity'); await again(); s.notes = (await notesOf(id)).filter((x) => x.startsWith('by ')).reverse();
  });
  ok(holds(() => all([N, O], (s) => s.touched === 'touch' && J(s.notes) === J(['by a press', 'by touch', 'by Tab', 'by another tab of the window', 'by a press on its own tab', 'by closing the window']) && J(s.shown) === J(['', '', '']))), 'left by the person, by a press, by touch, by Tab, by another tab of the window, by its own tab or by closing it: the note is sent once, as before, and stands in no box after it', [N, O]);

  // …by a press in the strip of its frame: another window's tab, which is shown at the press itself
  const FRAME = '[data-host] ', winOf = (id) => `[...app.wm.windows.values()].find((w) => w._taskLogId === ${J(id)})`, tabOf = async (id) => `.tab-item[data-win-id="${await evalJs(`${winOf(id)}.id`)}"]`;
  const [S, R] = await scene('left by the person, another window\'s tab in the same frame:', async (s, now) => {
    const id = await group(now ? 'strip-now' : 'strip-late'), id2 = await group(now ? 'strip-other-now' : 'strip-other-late'); await line(id, 'the first', 'one'); await openLog(now, id, 'activity', 'logLate'); await openLog(true, id2);
    await run(`const a = ${winOf(id)}; a.content.dataset.host = '1'; app.wm.createTabChain(a, ${winOf(id2)}, { show: false })`); await until(`!!document.querySelector('${await tabOf(id2)}')`); await sleep(300); const own = await tabOf(id), other = await tabOf(id2), seenNow = () => evalJs(`document.querySelector('${FRAME}${BOX}').getClientRects().length > 0`);
    await press(FRAME + BOX); await type('by the strip'); await press(other); await sleep(600); s.hidden = !(await seenNow()); s.notes = [(await notesOf(id)).filter((x) => x === 'by the strip').length]; await press(own); await sleep(300); s.shown = [await seenNow(), await val(FRAME + BOX)]; await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
    await press(FRAME + BOX); await type('by a finger there'); await noToasts(); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true }); s.touched = await tap(other); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await sleep(600); s.hidden2 = !(await seenNow()); s.notes.push((await notesOf(id)).filter((x) => x === 'by a finger there').length); await press(own); await sleep(300); s.shown2 = await val(FRAME + BOX); await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
  }, 'late');
  ok(holds(() => all([S, R], (s) => s.hidden && s.hidden2 && s.shown[0] && s.touched === 'touch')), 'another window\'s tab in the same frame: premise, both: pressed by mouse and by finger, the pane went, and came back at its own tab', [S, R]);
  ok(holds(() => J(S.notes) === J([1, 1]) && S.shown[1] === '' && S.shown2 === ''), 'another window\'s tab in the same frame: the note is sent once each time, and the box is empty behind it', S);
  ok(holds(() => J(R.notes) === J([0, 0])), 'another window\'s tab in the same frame: RED, «is it drawn» asked behind the press: nothing is sent, and nothing is said', R);

  const [Y] = await scene('side by side, a tab of the other side pressed:', async (s, now) => {
    const ids = []; for (const k of ['left', 'right', 'right-two']) { ids.push(await group(`${k}-${now ? 'now' : 'before'}`)); await openLog(now || k !== 'left', ids.at(-1)); }
    await run(`const [a, b, c] = [${ids.map(winOf).join(', ')}]; a.content.dataset.host = '1'; a.element.style.width = '1100px'; app.wm.bindSplit(a, b, { side: 'right' }); app.wm.addToTabChain(a._tabChain, c, { afterId: b.id }, { show: false })`); const third = await tabOf(ids[2]); await until(`!!document.querySelector('${third}')`); await sleep(500);
    const shows = () => evalJs(`[${ids.map((i) => `${winOf(i)}.content.getClientRects().length > 0`).join(', ')}]`); s.before = await shows(); await half(FRAME + BOX); await press(third); await sleep(500); s.after = await shows(); s.is = await stands(FRAME + BOX); if (now) await shot('note-side-by-side'); await run(`document.querySelector('${FRAME}${BOX}').value = ''`);
  });
  ok(holds(() => J(Y.before) === J([true, true, false]) && J(Y.after) === J([true, false, true])), 'side by side: premise: the pressed tab came up on the right, the left side stayed', Y);
  ok(holds(() => whole(Y.is)), 'side by side: the caret and the half sentence stay on the left, and nothing is sent', Y);

  const [V, X] = await scene('left by the person, the log open in two windows:', async (s, now) => {
    const id = await group(now ? 'two-now' : 'two-before'), HERE = `.task-detail-body ${BOX}`, THERE = `.task-log:not(.task-log-embedded) ${BOX}`; await line(id, 'the first', 'one'); await openLog(now, id); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${HERE}')`); s.two = await evalJs(`document.querySelectorAll('${BOX}').length === 2`);
    await press(HERE); await type('once from here'); await press(TAB('backlog')); await sleep(600); s.shown = [await val(THERE)]; await press(TAB('activity')); await until(`!!document.querySelector('${HERE}')`); await sleep(200); s.shown.push(await val(HERE), await val(THERE));
    await press(HERE); await type('and once more'); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(700); s.shown.push(await val(THERE)); await openGroup(now, id, 'activity'); await until(`!!document.querySelector('${HERE}')`); await sleep(200); s.shown.push(await val(HERE), await val(THERE)); s.notes = (await notesOf(id)).filter((x) => x.includes('once')).reverse();
  });
  ok(holds(() => all([V, X], (s) => s.two && J(s.notes) === J(['once from here', 'and once more']) && s.shown.length === 6 && s.shown.every((x) => x === ''))), 'left by the person, the log open in two windows: sent once, and it stands in neither box', [V, X]);
}
// ── REFUSED, or no hub ──
{
  const [N, O] = await scene('refused:', async (s, now) => {
    const id = await group(now ? 'refused-now' : 'refused-before'), at = `POST /api/tasks/${id}/progress`; await line(id, 'the first', 'one'); await openLog(now, id);
    await run(`__ts.on[${J(at)}] = { status: 503, code: 'TASK_GROUPS_UNREAD', error: 'unread' }`); await press(BOX); await type('not taken'); await press(FIND); await sleep(700); s.words = await val(BOX); s.said = await toasts(); if (now) await shot('note-refused'); await run(`document.querySelector('${BOX}').value = ''`);
    await run(`delete __ts.on[${J(at)}]; __ts.gone = ${J(at)}`); await press(BOX); await type('nobody there'); await press(FIND); await sleep(700); s.words2 = await val(BOX); s.said2 = await toasts();
    await run('__ts.gone = null'); if (now) { await press(BOX); await press(FIND); await sleep(600); s.notes = await notesOf(id); s.said3 = await toasts(); }
    // …its box gone by the time the refusal comes: a press on another tab of the Task Group window
    const id2 = await group(now ? 'refused-tab-now' : 'refused-tab-before'); await line(id2, 'the first', 'one'); await openGroup(now, id2, 'activity'); await until(`!!document.querySelector('.task-detail-tabs') && !!document.querySelector('.task-detail-body ${BOX}')`); await run(`__ts.on['POST /api/tasks/${id2}/progress'] = { status: 503, error: 'the scene refuses' }`);
    await press(`.task-detail-body ${BOX}`); await type('refused behind the tab'); await press(TAB('backlog')); await sleep(700); await press(TAB('activity')); await until(`!!document.querySelector('.task-detail-body ${BOX}')`); await sleep(200); s.behindTheTab = await val(`.task-detail-body ${BOX}`); await run(`delete __ts.on['POST /api/tasks/${id2}/progress']; document.querySelector('.task-detail-body ${BOX}').value = ''`);
    // …and refused first, the words back in the box; then another tab, then the cross, the box not touched
    await run(`__ts.on['POST /api/tasks/${id2}/progress'] = { status: 503, error: 'the scene refuses' }`); await press(`.task-detail-body ${BOX}`); await type('back in the box'); await press(`.task-detail-body ${FIND}`); await sleep(700); const back = async () => { await until(`!!document.querySelector('.task-detail-body ${BOX}')`); await sleep(200); return val(`.task-detail-body ${BOX}`); };
    s.untouched = [await back()]; await press(TAB('backlog')); await sleep(300); await press(TAB('activity')); s.untouched.push(await back()); await press('.window:has(.task-detail-tabs) .win-close'); await sleep(400); await openGroup(now, id2, 'activity'); s.untouched.push(await back());
    await run(`delete __ts.on['POST /api/tasks/${id2}/progress']`); if (now) { await press(`.task-detail-body ${BOX}`); await press(TAB('backlog')); await sleep(600); s.notes2 = (await notesOf(id2)).filter((x) => x.includes('back in the box')); await press(TAB('activity')); s.after2 = await back(); }
  });
  ok(holds(() => N.words === 'not taken' && N.said.includes('cannot be read right now') && !N.said.includes(SAVED)), 'refused: the words come back, and it is said why, never «Saved…»', N);
  ok(holds(() => N.words2 === 'nobody there' && N.said2.includes('server unreachable') && !N.said2.includes(SAVED)), 'no hub: the same', N);
  ok(holds(() => (N.notes || []).includes('nobody there') && !!N.said3 && N.said3.includes(SAVED)), '…and left again with the hub there: it is sent, and «Saved…» is said', N);
  ok(holds(() => N.behindTheTab === 'refused behind the tab' && O.behindTheTab === ''), 'refused as another tab of the window was pressed: the words stand in the box when that tab is opened again; RED: they are gone', [N.behindTheTab, O.behindTheTab]);
  ok(holds(() => J(N.untouched) === J(['back in the box', 'back in the box', 'back in the box']) && J(O.untouched) === J(['', '', ''])), 'refused, the words back in the box: they stand there over another tab of the window and over ✕, the box not touched; RED: they are gone', [N.untouched, O.untouched]);
  ok(holds(() => J(N.notes2) === J(['back in the box']) && N.after2 === ''), '…then left in earnest: sent once, and the box is empty', [N.notes2, N.after2]);
  ok(holds(() => O.words === '' && O.words2 === '' && O.said.includes(SAVED) && O.said2.includes(SAVED)), 'refused, or no hub: RED: the words are gone, and the page says «Saved…»', O);
}
// ── the other boxes that save as they are left ──
{
  const KEY = '.ctx-key-add', NAME = 'NOTES-HERE.md';
  const [N, O] = await scene('a Context row\'s key file:', async (s, now) => {
    const id = await group(now ? 'key-now' : 'key-before'), ctx = (await rowOf(id)).ctx; await change(id, { ctx: ctx.map((r, k) => (k ? r : { ...r, tell: 'index' })) }); await sleep(400); await openGroup(now, id, 'settings'); s.there = await until(`!!document.querySelector('${KEY}')`); await run(`document.querySelector('${KEY}').scrollIntoView({ block: 'center' })`); await sleep(300);
    const at = `PATCH /api/tasks/${id}`, keys = async () => ((await rowOf(id)).ctx[0].keys || []).includes(NAME);
    await half(KEY, 'NOTES-'); const a = await away(KEY); s.heard = a.heard; s.sentAway = await sentWords(); await a.back(); s.keysAway = ((await rowOf(id)).ctx[0].keys || []).includes('NOTES-'); await run(`document.querySelector('${KEY}').value = ''`);
    await run(`__ts.on[${J(at)}] = { status: 503, code: 'TASK_GROUPS_UNREAD', error: 'unread' }`); await press(KEY); await type(NAME); await press('.ctx-keys .task-detail-hint'); await sleep(700); s.words = await val(KEY); s.said = await toasts(); await run(`delete __ts.on[${J(at)}]`);
    await run(`document.querySelector('${KEY}').dataset.old = '1'`); await line(id, 'said meanwhile', 'one'); s.drawn = await until(`!!document.querySelector('${KEY}:not([data-old])')`, 5000); await sleep(300); s.overADraw = await val(KEY); if (now) { await press(KEY); await key('Enter', 13); for (let i = 0; i < 20 && !(await keys()); i++) await sleep(150); s.taken = await keys(); s.empty = await val(KEY); }
  });
  ok(holds(() => N.there && O.there && N.heard && O.heard), 'a Context row\'s key file: premise, both: the box is there, and heard «blur» as another tab came in front', [N, O]);
  ok(holds(() => N.sentAway.length === 0 && !N.keysAway && O.keysAway === true), 'a Context row\'s key file: half a name is not written as the page goes to the back; RED: it is', [N, O]);
  ok(holds(() => N.words === NAME && N.said.includes('nothing was recorded') && N.drawn === true && N.overADraw === NAME && N.taken === true && N.empty === ''), 'a Context row\'s key file: refused, the name comes back, stands over a draw, and Enter writes it', N);
  ok(holds(() => O.words === '' && O.drawn === true && O.overADraw === ''), 'a Context row\'s key file: RED: refused, it is gone', O);

  const [P, Q] = await scene('the Backlog\'s «+ Park an item»:', async (s, now) => {
    const id = await group(now ? 'park-now' : 'park-before'), parked = async () => ((await rowOf(id)).backlog || []).map((b) => b.text); await openLog(now, id, 'backlog'); await half(PARK);
    const a = await away(PARK); s.heard = a.heard; s.away = await parked(); await a.back(); if (now) { await type('tence'); await press(FIND); await sleep(700); s.left = await parked(); }
  });
  ok(holds(() => P.heard && Q.heard), 'the Backlog\'s «+ Park an item»: premise, both: the box heard «blur» as another tab came in front', [P, Q]);
  ok(holds(() => P.away.length === 0 && J(P.left) === J(['half a sentence']) && J(Q.away) === J([HALF])), 'the Backlog\'s «+ Park an item»: half an item is not parked as the page goes to the back; left in earnest it is, once; RED: the half one is parked', [P, Q]);
}
ok(pageErrors.length === 0, 'no uncaught error in the page', pageErrors.slice(0, 5));
console.log(`  pictures in ${SHOTS}`);
report();
