#!/usr/bin/env node
// THE LIST OF TASK GROUPS UNDER A SEARCH, AS A PERSON SEES IT (the owner's question of 2027-01-02; src/lib/sidebar-narrow.js). A THROWAWAY hub in a git worktree + headless Chrome over raw CDP; the list itself is made up and laid into the page (no conversation runs, no program is started).
//   ① typed into the search box: who matches is drawn, the line at the end is in sight and its press clears · ② nobody matches · ③ something is held over the list: the other groups come up below the line, and one takes it · ④ a lead that is really gone · ⑤ a phone: nothing wider than the screen, the press a finger high
// What each block says, each filter, the other lists, red copies ⇒ test-sidebar-narrow (fast).
//   SHOTS (--shots <dir> or VS_UI_SHOTS_DIR): the whole list, the search of the owner's picture, nobody, the drag, the lead that is gone, the phone; in zh, the search in en too
// Run: node scripts/test-sidebar-narrow-chrome.mjs   (SKIPs without chrome)
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, realClicker, scratchDir } from './scratch.mjs';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { startChrome } from './cdp-page-target.mjs';
import { loadPage } from './cdp-page-load.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of the browser's start…

const SCRUB_TMP = scratchDir('stmp-sidebar-narrow-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);   // …which drops the run's TMPDIR: this suite's own
const VNC_ENV = await vncEnv(), require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), J = JSON.stringify;
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p)); if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1]) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-sidebar-narrow-chrome') : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

// ── the world: a hub of this tree over a HOME of its own ──
const [PORT, CDP_PORT] = await freePorts(2), BASE = `http://127.0.0.1:${PORT}`, root = mintRoot('sidebar-narrow'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), chromeHome = path.join(root, 'chrome-home'), profile = path.join(root, 'chrome-profile');
for (const d of [chromeHome, profile, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(fakeHome, x))]) fs.mkdirSync(d, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'data/bin', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(`${wt}/${f}`)} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true }); execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
const hub = startHub({ root, tree: wt, port: PORT, log: 'hub', env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1280,860', `--user-data-dir=${profile}`, 'about:blank'], { env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome }, polls: 40, everyMs: 250, port: CDP_PORT });
let cleaned = false; const cleanup = () => { if (cleaned) return; cleaned = true; try { chrome.kill('SIGKILL'); } catch { } }; process.on('exit', cleanup);
const pend = new Map(), pageErrors = []; armWatchdog({ capMs: 240e3, exit: () => { cleanup(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
const WebSocket = require('ws'), sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r)); let seq = 0;
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') { const x = m.params.exceptionDetails; pageErrors.push(String((x.exception && x.exception.description) || x.text).slice(0, 400)); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(J({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
const click = realClicker({ evalJs, cdp }), shot = async (name) => { if (!SHOTS) return; await sleep(350); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); };
async function see(name, read, holds, ms = 20000) { const end = Date.now() + ms; let v = null, yes = false, threw = null; for (;;) { try { v = await evalJs(read); yes = !!holds(v); threw = null; } catch (e) { threw = String((e && e.message) || e).slice(0, 300); } if (yes || Date.now() > end) break; await sleep(120); } ok(yes, name, threw ? { threw, v } : v); return v; }
async function press(what, expr) { const end = Date.now() + 15000; let why = null; for (;;) { try { if (await click(`(${expr})`)) return true; why = (click.lastMiss && click.lastMiss.why) || 'it is not there'; } catch (e) { why = String((e && e.message) || e).slice(0, 300); } if (Date.now() > end) break; await sleep(150); } ok(false, `HARNESS: the press on ${what} did not land`, why); return false; }
const type = async (text) => { await press('the search box', `document.getElementById('session-filter')`); await evalJs(`document.getElementById('session-filter').select()`); await cdp('Input.insertText', { text }); };

// ── the list, made up: nine conversations of three groups and two teams ──
const WORLD = ({ gone = false } = {}) => `(() => { const sb = app.sidebar, t0 = Date.now(); let n = 0; const row = (id, name, more = {}) => ({ sessionKey: 'claude:' + id, sessionId: id, backend: 'claude', backendSessionId: id, name, status: 'stopped', cwd: '/home/me/harbour', agentKind: 'primary', startedAt: t0 - 6e5 * ++n, ...more }), group = (id, title, l, more = {}) => ({ id, title, createdAt: t0 - 1e3 * ++n, sessions: l.map((x) => 'claude:' + x), folders: [], ...more }), team = (id, title, lead, l, more = {}) => group(id, title, [lead, ...l], { led: { lead: 'claude:' + lead, limits: {}, members: l.map((m) => ({ key: 'claude:' + m, for: '' })) }, ...more });
  sb._merge = () => {}; sb._poll = async () => {}; sb._fetchTasks = async () => {}; sb._allSessions = [row('a1', 'Always-On 值班'), row('a2', '价格表'), row('s1', '作业'), row('l1', '主开发'), row('m1', 'Always-On 桌面'), row('m2', '终端'), row('m3', '文件'), row('m4', '待处理'), row('l2', '厨房'), row('c1', '菜单'), row('u1', 'always-on 草稿')].filter((r) => !(${gone} && r.sessionId === 'l1'));
  sb._tasks = [group('G1', '港口', ['a1', 'a2']), group('G2', '学校', ['s1']), group('G3', '空的任务组', []), team('T1', 'VibeSpace 开发', 'l1', ['m1', 'm2', 'm3', 'm4']), team('T2', '食堂', 'l2', ['c1'], { parents: ['G1'] })]; sb._activeTab = 'tasks'; sb._boardView = 'groups'; sb._updateTabs(); sb._render(); return sb.listEl.querySelectorAll('.folder-group, .mobile-folder-card').length; })()`;
const LIST = `app.sidebar.listEl`, READ = `(() => { const l = ${LIST}, f = l.querySelector('.list-narrow-foot'), b = f && f.querySelector('button'), box = b && b.getBoundingClientRect(), s = l.getBoundingClientRect(); return { blocks: [...l.querySelectorAll('.folder-group > .folder-header > .folder-path, .mobile-folder-card .mobile-folder-path')].map((e) => e.textContent.trim()), cards: [...l.querySelectorAll('.session-item-card')].filter((c) => c._row && c.offsetHeight).map((c) => c._row.sessionId), foot: f && f.textContent, inSight: !!box && box.width > 0 && box.top >= 0 && box.bottom <= innerHeight && document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2) === b, high: box && Math.round(box.height), wide: document.documentElement.scrollWidth <= innerWidth && l.scrollWidth <= l.clientWidth + 1 && (!f || [f, ...f.children].every((e) => e.getBoundingClientRect().right <= s.right + 1)), drops: [...l.querySelectorAll('.narrow-drop')].filter((e) => e.offsetHeight).map((e) => e.textContent), fold: l.querySelector('.team-fold')?.textContent || null, says: l.innerText }; })()`;
const open = async (lang, { phone = false, gone = false } = {}) => { await cdp('Emulation.setDeviceMetricsOverride', phone ? { width: 390, height: 844, deviceScaleFactor: 2, mobile: true } : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: phone }); await evalJs(`localStorage.setItem('vibespace.lang', ${J(lang)})`); await loadPage(cdp, `${BASE}/`); await see(`the page is up (${lang}${phone ? ', a phone' : ''})`, `!document.getElementById('loading-screen') && !!app.sidebar && app.sidebar._tasksLoaded === true`, (v) => v === true, 60000); await evalJs(`(() => { if (!app.sidebar.isOpen) app.sidebar.toggle(true); return true; })()`); await evalJs(WORLD({ gone })); await sleep(200); };

try {
  ok(await hub.ready(), 'the hub answers', 'no answer'); await loadPage(cdp, `${BASE}/`);
  console.log('① typed into the search box');
  await open('zh'); await see('the whole list: every group, and no line at its end', READ, (v) => v.blocks.length === 5 && !v.foot); await shot('01-whole-zh');
  await type('Always-On'); const some = await see('who matches is drawn, a group and a team without anybody are not, and one line says so', READ, (v) => v.blocks.length === 3 && v.cards.includes('m1') && v.cards.includes('a1') && v.cards.includes('u1') && !v.cards.includes('m2') && !!v.foot); await shot('02-search-zh');
  ok(some.inSight && some.wide && !/不在此列表|没有[会对]话/.test(some.says) && /匹配 1 个/.test(some.fold), 'the press that clears is in sight, nothing runs out of the list, and nothing there says what is not so', some);
  await press('«clear the search»', `${LIST}.querySelector('.list-narrow-foot button')`); await see('the press clears it, and everything is there again', READ, (v) => v.blocks.length === 5 && !v.foot);
  console.log('② nobody matches'); await type('qqqq'); await see('that line alone, no empty page', READ, (v) => !v.blocks.length && !!v.foot && v.inSight); await shot('03-nobody-zh');
  console.log('③ something is held over the list'); await type('Always-On'); await see('the search stands', READ, (v) => v.blocks.length === 3);
  const HOLD = (type_, to) => `(() => { const d = new DataTransfer(); d.setData('application/x-session-key', 'claude:u1'); d.setData('application/x-session-id', 'u1'); (${to}).dispatchEvent(new DragEvent('${type_}', { bubbles: true, cancelable: true, dataTransfer: d })); return true; })()`, SCHOOL = `[...${LIST}.querySelectorAll('.narrow-drop')].find((e) => e.textContent === '学校')`;
  await evalJs(HOLD('dragenter', `${LIST}.querySelector('.session-item-card')`)); await see('the groups without a match stand below the line', READ, (v) => v.drops.length === 2 && v.drops.includes('学校')); await evalJs(HOLD('dragover', SCHOOL)); await shot('04-held-zh');
  await evalJs(`(() => { window.__put = []; app.sidebar._taskBind = (id, s) => { window.__put.push([id, s.sessionKey]); }; })()`); await evalJs(HOLD('drop', SCHOOL)); await see('one of them takes it, and they are gone again', `({ put: window.__put, open: ${LIST}.classList.contains('drops-open') })`, (v) => J(v.put) === J([['G2', 'claude:u1']]) && !v.open);
  console.log('④ a lead that is really gone'); await open('zh', { gone: true }); await see('it says so, and what can be done', READ, (v) => /找不到组长的对话/.test(v.says) && /选择组长/.test(v.says));
  const size = await evalJs(`(() => { const of = (q) => [...${LIST}.querySelectorAll('.team-nolead ' + q)].filter((e) => e.textContent.trim() && !e.querySelector('button')).map((e) => parseFloat(getComputedStyle(e).fontSize)); return { name: of('.session-card-name'), under: of('.session-card-sub') }; })()`);
  ok(size.name.length === 1 && size.under.length > 0 && size.under.every((n) => n < size.name[0]), 'what is said below its first line is smaller than that line', size); await shot('05-gone-zh');
  console.log('⑤ a phone, and in English'); await open('zh', { phone: true }); await type('Always-On'); const p = await see('the same on a phone', READ, (v) => v.blocks.length === 3 && !!v.foot); ok(p.wide && p.high >= 44, 'nothing wider than its screen, and the press is a finger high', p); await shot('06-phone-zh');
  await open('en'); await type('Always-On'); await see('in English', READ, (v) => v.blocks.length === 3 && /2 more Task Groups have no matching conversations/.test(v.foot) && /Clear search/.test(v.foot)); await shot('07-search-en');
  ok(pageErrors.length === 0, 'the page threw nothing', pageErrors.slice(0, 4));
} catch (e) { ok(false, 'the suite runs to its end', String((e && e.stack) || e).split('\n').slice(0, 4).join(' | ')); console.error(hub.log().slice(-1500)); }
report(); cleanup(); process.exit(process.exitCode || 0);
