// A PAGE WHERE A PERSON TYPES WHILE IT DRAWS AGAIN (row B-b4ff, lane bl-tests-a), for the two suites of it: test-typed-stands-chrome (a box that saves as it is left) and
// test-typed-dialogs-chrome (seven dialogs). A scratch hub over a plain copy of this checkout, its page in a headless Chrome, real presses and typing; beside the tree's own files copies
// with an old fault put back (`copies`: a copy's name → its files' edits, in a probe bundle), and `scene`, which walks the same presses over both. Not a suite: it asserts its premises alone.
import { anchored, freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, realClicker, relayBroadcastJs, scratchDir } from '../scratch.mjs';   // FIRST (§113)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildClientBundle } from '../client-bundle.mjs';
import { mintRoot, startHub, strippedEnv } from '../hub-boot.mjs';
import { startChrome } from '../cdp-page-target.mjs';
import { loadPage } from '../cdp-page-load.mjs';
import { checker } from './check.mjs';
import { driverEnv } from './keeper-record-ends.mjs';   // B-1279: the ONE scrub of a browser's start

/** (a window type, and an open action, is named once a page: a copy names none) */
export const NO_TYPE = ["import { registerWindowType, svgIcon16 } from './window-types.js';\n", "import { svgIcon16 } from './window-types.js';\nconst registerWindowType = () => {};\n"];
export const NO_ACTION = ["import { registerOpenAction } from './window-types.js';\n", 'const registerOpenAction = () => {};\n'];

/** `name` = the suite's (test-<name>-chrome); `probe` = the probe bundle's source; `synced`: the probe has a state mirror of its own (it exports initStateSync). SKIPs without chrome */
export async function typedPage(name, { copies, probe, synced = false }) {
  const SCRUB_TMP = scratchDir(`stmp-${name}`); fs.chmodSync(SCRUB_TMP, 0o700);   // …with a temp folder of this suite's own
  const require = createRequire(import.meta.url);
  const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
  const VNC_ENV = await vncEnv();
  const [PORT, CDP_PORT] = await freePorts(2);
  const root = mintRoot(name), wt = path.join(root, 'tree'), HOME = path.join(root, 'home'), BIN = path.join(root, 'bin'), GROUPS = path.join(root, 'groups');
  for (const d of [HOME, BIN, GROUPS, path.join(root, 'chrome-home')]) fs.mkdirSync(d, { recursive: true });
  const { ok, report } = checker();
  const J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const arg = process.argv.indexOf('--shots'), SHOTS = arg > 0 ? path.resolve(process.argv[arg + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, `test-${name}-chrome`) : path.join(root, 'shots');
  fs.mkdirSync(SHOTS, { recursive: true });

  // ── the tree: a plain copy of this checkout, its bundle built; the red copies beside the files they are made of, in a probe bundle ──
  for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
  const lib = (f) => path.join(wt, 'src/lib', f);
  for (const [as, files] of Object.entries(copies)) for (const [file, edits] of Object.entries(files)) fs.writeFileSync(lib(file.replace('.js', `-${as}.js`)), edits.reduce((s, [from, to]) => anchored(s, from, to, `${file}, the copy «${as}»`), fs.readFileSync(lib(file), 'utf8')));
  buildClientBundle({ repo, root: wt, outFile: 'public/bundle.js' });
  execFileSync(path.join(repo, 'node_modules/.bin/esbuild'), ['--bundle', '--platform=browser', '--target=es2020', '--format=iife', '--log-level=error', '--global-name=__typedProbe', '--outfile=public/typed-probe.js'], { cwd: wt, input: probe, stdio: ['pipe', 'ignore', 'inherit'] });

  fs.writeFileSync(path.join(BIN, 'claude'), '#!/bin/sh\nexit 0\n'); for (const n of ['crontab', 'systemctl']) fs.writeFileSync(path.join(BIN, n), '#!/bin/sh\nexit 0\n'); for (const n of fs.readdirSync(BIN)) fs.chmodSync(path.join(BIN, n), 0o755);   // no agent CLI is run, no table of the machine's read
  const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, TZ: 'UTC', VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: path.join(BIN, 'claude'), PATH: `${BIN}:${process.env.PATH || ''}` } });
  const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic',
    '--disable-background-timer-throttling', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: path.join(root, 'chrome-home') }, suite: `test-${name}-chrome` });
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
  const val = (sel) => evalJs(`document.querySelector(${J(sel)})?.value ?? null`), text = (sel) => evalJs(`document.querySelector(${J(sel)})?.textContent ?? null`), inUse = (sel) => evalJs(`(() => { const e = document.querySelector(${J(sel)}); return !!e && e === document.activeElement; })()`);
  const over = async (sel, words) => { await press(sel); await run(`document.querySelector(${J(sel)}).select()`); await type(words); };   // the box's words marked, and typed over
  const sent = () => evalJs('__ts.sent.splice(0)');
  /** what went to a road that names `part`, once something has (the page's own posts, a draft or a mark of use, are none of a scene's) */
  const sends = async (part, ms = 4000) => { await until(`__ts.sent.some((x) => x.to.includes(${J(part)}))`, ms); return (await sent()).filter((x) => x.to.includes(part)); };

  // ── what the page asks is counted, and a route a scene names is answered here (`on`; a number under `status` is the answer's), held until it is let go, or not at all (`gone`), or so many ms late (`slow`), or the hub does what is asked and its answer is lost (`lost`; `after` = what comes before the page knows that); every other ask goes to the hub ──
  const WORLD = `(() => {
    const ts = window.__ts = { on: {}, slow: {}, gone: null, lost: null, after: null, hold: null, held: [], sent: [], asked: {}, real: window.fetch.bind(window) };
    ts.say = (m) => ${relayBroadcastJs('m', 'app.ws.globalHandlers')};
    ts.ears = []; ts.deaf = () => { ts.ears.push(...app.ws.globalHandlers.splice(0)); }; ts.hears = () => { app.ws.globalHandlers.unshift(...ts.ears.splice(0)); };   // (no word of the hub's reaches the page between the two)
    ts.go = () => { ts.hold = null; for (const f of ts.held.splice(0)) f(); };
    window.fetch = (u, o) => {
      const way = new URL(String((u && u.url) || u), location.origin).pathname, read = !!o && o.method === 'POST' && /^\\/api\\/(?:vault|automation|may-use|accounts|hosts|connections|frontends)\\/(?:.+\\/)?read$/.test(way);   // a person's read is a POST at «<its path>/read» (row B-fa62): a scene names it as the GET it was
      const p = read ? way.slice(0, -5) : way, m = read ? 'GET' : (o && o.method) || 'GET', at = m + ' ' + p, on = ts.on[at];
      ts.asked[at] = (ts.asked[at] || 0) + 1;
      if (m !== 'GET') { let body = null; try { body = JSON.parse(o.body); } catch { } ts.sent.push({ to: p, body }); }
      const a = typeof on === 'function' ? on() : on;   // (what the hub knew as it was asked, this ask with it, however late it answers)
      if (ts.gone === at) return Promise.reject(new TypeError('the scene: no hub'));
      if (ts.lost === at) return ts.real(u, o).then(async () => { if (ts.after) await ts.after(); throw new TypeError('the scene: the answer is lost'); });
      const words = a === undefined ? null : JSON.stringify(a);
      const answer = () => (words === null ? ts.real(u, o) : Promise.resolve(new Response(words, { status: Number.isInteger(a && a.status) ? a.status : 200, headers: { 'Content-Type': 'application/json' } })));
      if (ts.hold === at) return new Promise((res, rej) => { const go = () => res(answer()); ts.held.push(go); o?.signal?.addEventListener('abort', () => { const i = ts.held.indexOf(go); if (i >= 0) { ts.held.splice(i, 1); rej(new DOMException('the scene: let go of', 'AbortError')); } }, { once: true }); });   // (one the page lets go of ends there, as a real one does: held on, it kept its place among the four that a page asks at once)
      return ts.slow[at] ? new Promise((res) => setTimeout(() => res(answer()), ts.slow[at])) : answer();
    };
    return true; })()`;
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'en'); } catch {}" });
  const up = await hub.ready() === true; ok(up, 'the hub is up'); if (!up) report();
  await loadPage(cdp, hub.url('/'), { bootMs: 60000 }); await until(`!document.getElementById('loading-screen')`, 30000); await evalJs(WORLD);
  await run(`await new Promise((res, rej) => { const s = document.createElement('script'); s.src = '/typed-probe.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); })`);
  if (await evalJs(`typeof __typedProbe === 'object'`) !== true) { ok(false, 'the probe bundle comes up (else every scene over it falls)', pageErrors); report(); }
  if (synced) await run('__typedProbe.initStateSync(app.ws)');

  const seen = {};
  /** one scene in both forms: a throw is a red by its name, and the walk goes on; every dialog of it closed behind it */
  const scene = async (name, fn, old = 'before') => {   // `old` = the name of the other form
    const s = seen[name] = {};
    for (const form of [old, 'now']) {
      missed = []; const one = s[form] = {};
      try { await run('clearInterval(__ts.beat); __ts.hears(); Object.assign(__ts, { on: {}, slow: {}, gone: null, lost: null, after: null, hold: null, held: [], sent: [], asked: {} })'); await noToasts(); await fn(one, form === 'now'); } catch (e) { one.threw = String(e && e.message).slice(0, 300); }
      one.missed = missed;
      await run(`__ts.go(); for (const w of [...app.wm.windows.values()]) { w.onCloseRequest = null; app.wm.closeWindow(w.id); } for (let i = 0; i < 6 && document.querySelector('.dialog-overlay:not(.hidden) .dialog-close'); i++) { (document.querySelector('.dialog-unsaved-discard') || document.querySelector('.dialog-overlay:not(.hidden) .dialog-close')).click(); await new Promise((r) => setTimeout(r, 120)); }`);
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
  /** the scenes' end: nothing uncaught in the page, where the pictures are, the count */
  const end = () => { ok(pageErrors.length === 0, 'no uncaught error in the page', pageErrors.slice(0, 5)); console.log(`  pictures in ${SHOTS}`); report(); };
  return { ok, end, J, sleep, GROUPS, CDP_PORT, target, cdp, evalJs, until, run, shot, press, type, key, val, text, inUse, over, sent, sends, noToasts, scene, all, holds, group, line, missed: { clear: () => { missed = []; } } };
}
