#!/usr/bin/env node
// lane bl-design (row B-6631): MANAGE AGENTS KEEPS ITS PLACE WHEN IT IS DRAWN ANEW, measured on the page of a hub of its own (a copy of this tree on scratch folders, its login shell a
// scratch one that finds no agent program; nine accounts by key, made up). src/lib/redraw-place.js is what does it; its numbers alone are test-agents-page-words ⑨.
//   ① «Re-check», in the «…» of the last program: while the hub is asked every row stands where it stood; then the new ones stand there, and the focus is on that «…», the new one
//   ② accounts come above meanwhile, and a second pass begins before the first is over: the same   ③ a star: its row and its button   ④ the row at the top is gone for good: the next ones stand
//   ⑤ the person scrolls while it is drawn: that is their place   ⑥ another tab begins at its top   ⑦ at 125 % and on a phone the same
//   ⑧ RED (a page without it, whose rows go before the new ones are there): the press throws the person to the top, and the focus is lost
// A wait is on a fact, bounded by a count of looks; no verdict reads the clock. PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, anchored, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE, stillPresser } from './scratch.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub start
import { buildClientBundleApi } from './client-bundle.mjs';   // …and their one build of the page
import { driverEnv } from './lib/keeper-record-ends.mjs';   // the one scrub of a browser's start
import { startChrome } from './cdp-page-target.mjs';   // the one door of a browser's start and its first answer
const SCRUB_TMP = scratchDir('stmp-agents-place-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), SHOTS = process.env.VS_UI_SHOTS_DIR || null, J = JSON.stringify, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), WebSocket = require(path.join(repo, 'node_modules/ws'));
const VNC_ENV = await vncEnv(), ROOT = mintRoot('agents-place'), wt = path.join(ROOT, 'tree'), home = path.join(ROOT, 'home'), chromeHome = path.join(ROOT, 'chrome-home'), chromeRun = path.join(ROOT, 'chrome-run'), BIN = path.join(ROOT, 'bin');
for (const d of [BIN, chromeHome, chromeRun, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(home, x))]) fs.mkdirSync(d, { recursive: true }); fs.chmodSync(chromeRun, 0o700);
let chrome = null; process.on('exit', () => { try { if (chrome) chrome.child.kill('SIGKILL'); } catch { } });   // behind the root's own end, which ends all that has its home there
armWatchdog({ capMs: 300e3, exit: (c) => process.exit(c) });

fs.mkdirSync(path.join(ROOT, 'shell')); const LOGIN = path.join(ROOT, 'shell/bash');
fs.writeFileSync(LOGIN, `#!/bin/sh\nPATH='${BIN}'; export PATH\nwhile [ $# -gt 0 ]; do case "$1" in -c) shift; exec /bin/bash --norc --noprofile -c "$1";; *) shift;; esac; done\nexec /bin/bash --norc --noprofile -i\n`, { mode: 0o755 });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true });
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${J(require(path.join(repo, 'package.json')).version)};\n`);
const env = { ...strippedEnv(), ...VNC_ENV, HOME: home, SHELL: LOGIN, PATH: [BIN, path.join(wt, 'data/bin'), path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' };
for (const k of ['CLAUDE_CMD', 'CODEX_CMD', 'AGY_CMD', 'ANTHROPIC_API_KEY', 'OPENAI_API_KEY']) delete env[k];
const build = () => buildClientBundleApi({ repo, entry: path.join(wt, 'src/client.js'), outFile: path.join(wt, 'public/bundle.js') }); await build();
const [PORT, CDP] = await freePorts(2), origin = `http://127.0.0.1:${PORT}`;
const hub = startHub({ root: ROOT, tree: wt, port: PORT, env }), up = await hub.ready({ ms: 90000, path: '/api/jobs' });
ok(up === true, 'the hub of the copy answers', up ? undefined : hub.log().slice(-800)); if (!up) report();
const api = async (method, p, body) => (await fetch(origin + p, { method, headers: { 'Content-Type': 'application/json', Origin: origin }, ...(body ? { body: J(body) } : {}) })).json();
const adds = async (name) => (await api('POST', '/api/accounts', { name, key: ['sk-ant', 'api03', 'made', 'up', name.replace(/\W/g, '')].join('-') })).account?.id;
const IDS = []; for (let i = 1; i <= 9; i++) IDS.push(await adds(`Plan ${i}`)); ok(IDS.every(Boolean), 'nine accounts stand', IDS);

chrome = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', `--user-data-dir=${path.join(ROOT, 'profile')}`, 'about:blank'],
  { suite: 'test-agents-place-chrome', polls: 120, everyMs: 250, wait: 'browser', env: driverEnv({ ...process.env, DISPLAY: '' }, { roots: [ROOT], home: chromeHome, xdg: chromeRun, tmp: SCRUB_TMP, runnerNames: false }) });
const errors = [], BODY = `document.querySelector('.agents-dialog-body')`;
/** every row in view, by its name, with its distance from the top of the view; the focus; the length */
const SEEN = `(() => { const b = ${BODY}, v = b.getBoundingClientRect(), rows = {}; for (const r of b.querySelectorAll('.acct-key-row, .prog-head')) { const q = r.getBoundingClientRect(); if (q.bottom > v.top + 1 && q.top < v.bottom - 1) rows[r.dataset.id || r.querySelector('b')?.textContent || r.className] = Math.round((q.top - v.top) * 10) / 10; }
  const f = document.activeElement, own = f && b.contains(f) ? { words: f.title, kind: f.className, row: f.closest('.acct-key-row')?.dataset.id || f.closest('.prog-card')?.dataset.program || null } : null; return { rows, focus: own, top: b.scrollTop, long: b.scrollHeight, view: b.clientHeight }; })()`;
async function page(width, height, { phone = false, scale = '100' } = {}) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(), cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(J({ id, method, params })); });
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: phone ? 2 : 1, mobile: phone }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone, maxTouchPoints: phone ? 5 : 1 });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  // the gate: the page's read of the accounts waits for the suite's word, so what stands meanwhile can be read (while this computer is asked for its programs the old rows stay where they are, row B-6631)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', 'zh'); localStorage.setItem('vibespace.uiScale', '${scale}'); } catch { } { const f = window.fetch; window.__gate = null; window.__asked = 0; window.fetch = async (u, o) => { if (/^\\/api\\/accounts(\\?|$)/.test(String(u)) && (!o || !o.method || o.method === 'GET')) { window.__asked++; if (window.__gate) await window.__gate.p; } return f(u, o); }; window.__shut = () => { let go; const p = new Promise((r) => { go = r; }); window.__gate = { p, go }; }; window.__open = () => { const g = window.__gate; window.__gate = null; if (g) g.go(); }; }` });
  const ev = async (x) => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + J(r.result.exceptionDetails).slice(0, 700)); return r.result?.result?.value; };
  const until = async (x, looks = 240) => { for (let i = 0; i < looks; i++) { const v = await ev(x).catch(() => null); if (v) return v; await sleep(50); } return null; };
  const still = stillPresser({ evalJs: ev, cdp });   // a person's press: the target stands still, under its own point, and the press is seen to land on it
  const press = async (sel) => { await cdp('Page.bringToFront'); return still('JS:' + sel, { timeoutMs: 6000, touch: phone }); };
  const shot = async (name) => { if (!SHOTS) return; await cdp('Page.bringToFront'); await sleep(200); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `agents-place-${name}.png`), Buffer.from(r.result.data, 'base64')); };
  /** the pass is over: every row is back, nothing holds the page's length any more */
  const drawn = (ids = IDS) => until(`(async () => { const b = ${BODY}; if (!b || window.__gate || !b.querySelector('.prog-card')) return false; await app._agentsFill; await new Promise((r) => setTimeout(r, 60)); return !b.querySelector('.agents-strut') && ${J(ids)}.every((id) => b.querySelector('.acct-key-row[data-id="' + id + '"]')) && b.querySelectorAll('.prog-card[data-program] .prog-more').length >= 4; })()`, 400);
  const open = async () => { await cdp('Page.navigate', { url: origin + '/' }); if (!await until('!!window.app && !!app.sidebar && typeof app._showAgentsFor === "function" && !document.getElementById("loading-screen")', 900)) return false; await ev(`(() => { localStorage.setItem('vibespace.agentsTab', 'accounts'); app._showAgentsFor(null, { forceModal: true }); return 1; })()`); return !!await drawn(); };
  const at = async (y) => { await ev(`(() => { ${BODY}.scrollTop = ${y}; return 1; })()`); await sleep(120); return ev(SEEN); };
  const key = async (k, code = k) => { for (const type of ['rawKeyDown', ...(k === 'Enter' ? ['char'] : []), 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: { Enter: 13, ArrowDown: 40 }[k], ...(type === 'char' ? { text: '\r' } : {}) }); await sleep(120); };
  return { ev, until, press, shot, open, drawn, at, key, seen: () => ev(SEEN) };
}
const FOOT = `[...${BODY}.querySelectorAll('.prog-card[data-program] .prog-more')].at(-1)`, LINE = `[...document.querySelectorAll('.context-menu.row-more-menu .context-menu-item')].find((x) => /检查/.test(x.textContent))`, mark = (P) => P.ev(`(() => { window.__was = ${BODY}.querySelector('.prog-card'); window.__n = window.__asked; return 1; })()`), away = (P) => P.until('window.__asked > window.__n');   // (the new pass has begun: the hub is asked)
/** each of these rows stands where it stood (to a point) → those that do not */
/** the same by the keyboard: the «…», the line, Enter */
const byKeys = async (P) => { await P.ev(`(() => { ${FOOT}.focus({ focusVisible: true }); return 1; })()`); await P.key('Enter'); for (let i = 0; i < 12 && !await P.ev(`${LINE.replace(/\.find\(/, '.some(')} && /检查/.test(document.activeElement?.textContent || '') && !!document.activeElement.closest('.context-menu')`); i++) await P.key('ArrowDown'); await P.key('Enter'); return !await P.ev(`!!document.querySelector('.context-menu')`); };
const recheck = async (P) => await P.press(FOOT) && !!await P.until(LINE.replace(/^/, '!!'), 60) && P.press(LINE);   // (the «…» of the last program, and its line)
const moved = (a, b, but = []) => Object.entries(a.rows).filter(([k, y]) => !but.includes(k) && !(k in b.rows && Math.abs(b.rows[k] - y) <= 1)).map(([k, y]) => [k, y, b.rows[k]]);

const A = await page(1280, 620); ok(await A.open(), 'the page stands with its rows');
console.log('① «Re-check» in the «…» of the last program, by the keyboard');
let was = await A.at(1e6); ok(was.top > 200 && Object.keys(was.rows).length >= 3, 'the person stands at its last row, the page is longer than the view', was); await A.shot('before');
await A.ev('(window.__shut(), 1)'); await mark(A); ok(await byKeys(A) && !!await away(A), 'the press lands, and the hub is asked');
await sleep(150); const during = await A.seen(), stands = await A.ev(`({ was: window.__was.isConnected, says: [...${BODY}.querySelectorAll('.agents-strut > span')].map((x) => x.textContent).join('') })`);
ok(stands.was === true && stands.says === '' && Math.abs(during.top - was.top) <= 1 && moved(was, during).length === 0, '① meanwhile every row stands where it stood: nothing goes before the new ones are there', { stands, top: [was.top, during.top], moved: moved(was, during) }); await A.shot('during');
await A.ev('(window.__open(), 1)'); await A.drawn(); let now = await A.seen();
ok(moved(was, now).length === 0 && !!now.focus && /：更多操作$/.test(now.focus.words) && /\bprog-more\b/.test(now.focus.kind), '① back: each row in view stands where it stood, and the focus is on that «…», the new one', { moved: moved(was, now), focus: now.focus, top: [was.top, now.top] }); await A.shot('after');

console.log('② more rows above, and a second pass in the middle of the first');
const B = await page(1280, 430); await B.open(); was = await B.at(1e6); await B.ev('(window.__shut(), 1)'); await mark(B); await recheck(B); await away(B);   // (a shorter window: the programs under the accounts are what stands there)
const asked = await B.ev('window.__asked'), more = [await adds('Plan 10'), await adds('Plan 11')]; const again = await B.until(`window.__asked > ${asked}`, 200); await B.ev('(window.__open(), 1)'); await B.drawn([...IDS, ...more]); now = await B.seen(); await A.drawn([...IDS, ...more]);
ok(!!again && !Object.keys(was.rows).some((k) => IDS.includes(k)) && now.long > was.long + 30 && now.top > was.top + 30 && moved(was, now).length === 0, '② two accounts came above, by a pass that began before the first was over: the rows in view stand where they stood, though the page is longer and scrolled further', { again, moved: moved(was, now), long: [was.long, now.long], top: [was.top, now.top], focus: now.focus });

console.log('②b a second pass at any moment of the first');
{ const lost = []; for (const wait of [0, 8, 16, 24, 32, 45, 60, 90, 140]) { const from = await B.at(1e6); await B.ev(`(() => { app._agentsRefreshHook(); setTimeout(() => app._agentsRefreshHook({ byItself: true }), ${wait}); return new Promise((r) => setTimeout(() => r(1), ${wait + 60})); })()`); await B.drawn([...IDS, ...more]); const to = await B.seen(); if (moved(from, to).length) lost.push([wait, from.top, to.top]); }
  ok(lost.length === 0, '②b the rows in view stand where they stood, whenever the hub says the next thing while the page is being drawn', lost); }
console.log('③ a star');
await A.at(0); const mid = await A.ev(`(() => { const b = ${BODY}, r = b.querySelector('.acct-key-row[data-id="${IDS[5]}"]'); b.scrollTop += r.getBoundingClientRect().top - b.getBoundingClientRect().top - 140; return 1; })()`); await sleep(120); was = await A.seen();
await mark(A); ok(mid === 1 && was.top > 20 && await A.press(`${BODY}.querySelector('.acct-key-row[data-id="${IDS[5]}"] .acct-def')`) && await A.press(`[...document.querySelectorAll('.dialog-overlay:not(#agents-dialog-overlay) button')].filter((b) => b.getClientRects().length && b.textContent.trim() === '设为默认').at(-1)`) && !!await A.until('!window.__was.isConnected'), '③ the star of a row in the middle is pressed (an account that is paid by use: the page asks first, and hears yes), and the page is drawn anew'); await A.drawn(); now = await A.seen();
ok(moved(was, now).length === 0 && now.focus?.row === IDS[5] && /\bacct-def on\b/.test(now.focus.kind), '③ its row stands where it stood, and the focus is on its star, that is set now', { moved: moved(was, now), focus: now.focus });

console.log('④ the row at the top is gone for good');
const first = Object.entries(was.rows).filter(([k]) => IDS.includes(k)).sort((a, b) => a[1] - b[1])[0]; was = await A.ev(`(() => { const b = ${BODY}, r = b.querySelector('.acct-key-row[data-id="${first[0]}"]'); b.scrollTop += r.getBoundingClientRect().top - b.getBoundingClientRect().top + 6; return 1; })()`).then(() => sleep(120)).then(() => A.seen());
await mark(A); await api('DELETE', `/api/accounts/${first[0]}`); await A.until('!window.__was.isConnected'); await A.drawn(IDS.filter((x) => x !== first[0])); now = await A.seen();
ok(was.rows[first[0]] < 0 && !(first[0] in now.rows) && moved(was, now, [first[0]]).length === 0, '④ those below it stand where they stood', { gone: first, moved: moved(was, now, [first[0]]) });

console.log('⑤ the person scrolls meanwhile');
await A.at(1e6); await A.ev('(window.__shut(), 1)'); await mark(A); await recheck(A); await away(A); await A.at(30); await A.ev('(window.__open(), 1)'); await A.drawn(IDS.filter((x) => x !== first[0])); now = await A.seen();
ok(now.top === 30, '⑤ where they went is where they stay', now.top);

console.log('⑥ another tab');
await A.at(1e6); await A.ev(`(() => { [...${BODY}.querySelectorAll('.agents-tab')][1].click(); return 1; })()`); await A.until(`${BODY}.querySelectorAll('.agents-tab')[1].classList.contains('active')`); await sleep(300); const other = await A.seen();
await A.ev(`(() => { [...${BODY}.querySelectorAll('.agents-tab')][0].click(); return 1; })()`); await A.drawn(IDS.filter((x) => x !== first[0])); ok(other.top === 0 && (await A.seen()).top === 0, '⑥ it begins at its top, and so does the first one, come back to', other.top);

console.log('⑦ at 125 %, and on a phone');
for (const [name, w, h, o] of [['at 125 %', 1280, 620, { scale: '125' }], ['on a phone', 390, 700, { phone: true }]]) {
  const P = await page(w, h, o); const up2 = await P.open().catch(() => false); const live = IDS.filter((x) => x !== first[0]); const stood = up2 || !!await P.drawn(live); was = await P.at(1e6); const lead = Object.entries(was.rows).sort((x, y) => x[1] - y[1])[0][0]; await mark(P); const hit = await recheck(P); await P.until('!window.__was.isConnected'); await adds(`Plan of ${w}`); await P.drawn(live); now = await P.seen();
  ok(stood && hit && was.top > 100 && now.top > 100 && !moved(was, now).some(([k]) => k === lead), `⑦ ${name}: the row at the top of the view stands where it stood, though another account came under it`, { stood, hit, moved: moved(was, now), focus: now.focus, top: [was.top, now.top] }); await P.shot(o.phone ? 'phone' : 'scaled');
}

console.log('⑧ RED: a page without it');
{ const f = path.join(wt, 'src/lib/redraw-place.js'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf8'), 'const redraw = ({ keep, stays = null, holds = null }) => {\n', 'const redraw = ({ keep, stays = null, holds = null }) => {\n    keep = false; holds = null;\n', 'the page without it'));
  const m = path.join(wt, 'src/lib/manage-agents.js'); fs.writeFileSync(m, anchored(fs.readFileSync(m, 'utf8'), "const before = tab === 'accounts' && drawnTab === tab ? ", "const before = tab === '' ? ", 'the rows go before the new ones are there')); await build(); }
const R = await page(1280, 620); await R.open().catch(() => false); await R.drawn(IDS.filter((x) => x !== first[0])); was = await R.at(1e6); await mark(R); await byKeys(R); await R.until('!window.__was.isConnected'); await R.drawn(IDS.filter((x) => x !== first[0])); now = await R.seen();
ok(was.top > 200 && now.top === 0 && now.focus === null, '⑧ RED: the same press throws the person to the top, and the focus is gone', { was: was.top, now: now.top, focus: now.focus });
ok(errors.length === 0, 'no page threw', errors.slice(0, 3));
report();
