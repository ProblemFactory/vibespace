#!/usr/bin/env node
// THE TASK GROUP WINDOW WITH A REAL CHROME (lane task-group-context — the POC v2.2 Group board + the owner's fourth level,
// 2026-10-23). HEAVY: a scratch worktree server (private HOME, a data/task-groups.json from BEFORE the Context table so
// the boot runs the one migration through the live store) + headless Chrome over raw CDP, real mouse / keyboard.
//   boot   · the legacy group's folders[] + contextDir came back as Context rows (GET /api/tasks), the old fields kept in
//            the file one release
//   desk 1100 (zh) · tabs 设置 · Backlog (N) · 活动记录 · 成员 (N); 设置 = 名称 → 说明 / 常驻指令 → 上下文表 → 新对话会收到 →
//            更多选项 (value chips), footer 改动即时保存 + 归档; the preview IS GET /api/tasks/:id/context's text; a press on
//            「文件名」 re-tells the row (the preview follows); the budget bar + a stepped row's words; blur commits — a
//            relative path that resolves becomes a row on blur (its text kept as typed), one that does not keeps its text
//            and says 未生效 (a later repaint keeps both); an existing row's path edited to nowhere keeps the old path;
//            ＋ 引用另一个任务组… ⇒ the reference row, the other group's shared row told last in the preview; the
//            objective's blur saves it and the preview says it verbatim; Backlog / 活动记录 are the full viewers with their
//            boxes saving on blur / Enter; 成员 lists the members, ★ marks, 「在这里开始对话」 opens New Session for the group;
//            a fold chip opens 更多选项 on its row
//   desk · Session Properties (lane session-props-scroll) — the OTHER window on the .task-detail root class: at 440 × 620 in
//            the owner's shape (every Task Group, config overrides, a browser block, a history) its sections sit in ONE
//            .task-detail-body that scrolls (scrollTop and a real wheel), inside the padding (label, «更改…», 任务组 boxes),
//            ≥ 8 px between sections, one 72 px label column; a broadcast re-render keeps the reader's place; a control
//            with the body class off (the 2.369.348 shape) fails the same measures
//   phone 390 (zh) · the same window: one card per Context row, nothing wider than the viewport
//   held (lane bl-windows, 主开发's MUST 3) · a restart over DAMAGED task-groups.json bytes: the store is HELD — the open
//            Task Group window STAYS and says the hold (never closed as «deleted elsewhere»), a reload RESTORES it from the
//            layout with the same words, the board says the hold and offers no create, the person's open is not refused
//            «未找到任务组», the routes answer 503 by code; the good bytes put back (the backup door) ⇒ the lift's broadcast
//            fetches again and the window shows its group; on the phone, never loaded again, a name is still
//            typed as the hold comes, then a tab and Archive are pressed: the words stay, Archive is refused in words, and the tab opens at the lift
// PNGs: $VIBESPACE_TGC_PNG_DIR/{desk-settings,desk-stepped,desk-ref,desk-backlog,desk-members,desk-session-props,phone}.png
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, endRootedProcesses, relayBroadcastJs, CHROME_QUIET, realClicker, removeOwnTree } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs'; // r10600's RED: today's road planted on a copy outside the checkout
import { buildPatchedBundle } from './pairing-ui-harness.mjs'; // …built into a client bundle its own page is served
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 fourth slice (主开发 r11076, lane lg-vault-file): the starts' own temp folder
import { zhSays, zhQuoted } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 fourth slice (主开发 r11076, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-task-detail-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const WebSocket = require(path.join(repo, 'node_modules', 'ws'));
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome for the client'); process.exit(0); }
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 1600) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 30000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch { } if (v) return v; await sleep(step); } return null; };
const PNG_DIR = process.env.VIBESPACE_TGC_PNG_DIR || null;
const [PORT, CDP_PORT] = await freePorts(2);
const VNC_ENV = await vncEnv();
const wt = scratch('tgc-chrome');
const fakeHome = scratchHome('tgc-home', fs);
const RUNTIME = path.join(fakeHome, 'run'); fs.mkdirSync(RUNTIME, { recursive: true }); fs.chmodSync(RUNTIME, 0o700);

// the world: an IR desk (key files, a shared-notes folder, a handbook), a big folder (past the walk cap), a company group
const H = (rel) => path.join(fakeHome, rel);
const mk = (rel, body) => { fs.mkdirSync(path.dirname(H(rel)), { recursive: true }); fs.writeFileSync(H(rel), body); };
mk('work/ir/CLAUDE.md', '# IR desk\nAlways cite the figures table.\n');
mk('work/ir/README.md', 'IR readme.\n');
mk('work/ir/draft-q3.txt', 'draft');
mk('work/ir/共享资料/handbook.md', '# 手册\n联系人：CFO。\n');
mk('work/ir/共享资料/进度.md', 'progress');
mk('work/company/术语表.md', '# 术语\nARR = 年度经常性收入。\n');
for (let i = 0; i < 450; i++) mk(`work/drive/f${String(i).padStart(3, '0')}.txt`, 'x');
fs.mkdirSync(H('work/legacy/notes'), { recursive: true });

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'data/bin', 'scripts', 'docs']) execSync(`rm -rf ${wt}/${f} && mkdir -p ${path.dirname(path.join(wt, f))} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });   // its own copies of the tree under test (the bundles' own steps run from its scripts/)
// a store from BEFORE the Context table: the boot's one migration turns its old fields into rows (through the live store)
const T0 = Date.now() - 3600e3;
fs.writeFileSync(path.join(wt, 'data', 'task-groups.json'), JSON.stringify({ version: 1, tasks: {
  'T-261001-legacy': { id: 'T-261001-legacy', title: '旧组', kind: 'task', archived: false, attention: null, objective: '', backlog: [], progress: [], sessions: [], folders: [{ path: H('work/legacy'), recursive: true }], contextDir: H('work/legacy/notes'), color: null, createdAt: T0, updatedAt: T0, contentUpdatedAt: T0, injectContext: true },
} }, null, 2));

const baseEnv = { ...process.env }; delete baseEnv.DISPLAY; delete baseEnv.WAYLAND_DISPLAY; delete baseEnv.DBUS_SESSION_BUS_ADDRESS; delete baseEnv.ANTHROPIC_API_KEY;
const srvEnv = { ...driverEnv({ ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', CLAUDE_CMD: '/bin/false' }), XDG_RUNTIME_DIR: RUNTIME, TMPDIR: SCRUB_TMP };
const srvLog = [];
const bootServer = () => { const p = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: ['ignore', 'pipe', 'pipe'], detached: true }); p.held = holdGroup(p); p.stdout.on('data', (d) => srvLog.push(String(d))); p.stderr.on('data', (d) => srvLog.push(String(d))); return p; };
let srv = bootServer();   // `let`: the held scene restarts it (cleanup ends the one running)
const CLIENT_DIR = scratch('tgc-client');
const client = spawn(CHROME, [...CHROME_QUIET, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic', '--window-size=1100,900', `--user-data-dir=${CLIENT_DIR}`, 'about:blank'], { stdio: 'ignore', detached: true, env: driverEnv(baseEnv, { runnerNames: false, tmp: SCRUB_TMP }) });
const clientHeld = holdGroup(client);
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) check(`END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, false, r); return r; };
let cleaned = false;
const cleanup = () => {
  if (cleaned) return; cleaned = true;
  endHeld(clientHeld, 'the browser');
  endHeld(srv.held, 'the hub');
  for (const root of [wt, fakeHome]) { try { endRootedProcesses(root); } catch { } }
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  for (const d of [fakeHome, CLIENT_DIR, SCRUB_TMP]) for (let i = 0; i < 20 && removeOwnTree(d) !== true; i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);   // (r20232: the browser's own folder and the starts' stayed in /tmp, which is memory; what was ended a moment ago may still write, so it is asked again)
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
const api = async (method, p, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return r.json(); };
const groupOf = async (id) => ((await api('GET', '/api/tasks')).tasks || []).find((g) => g.id === id);

try {
  const up = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
  check('the scratch server answers (private HOME)', up === 'up', srvLog.join('').slice(-800));
  if (up !== 'up') throw new Error('no server');

  // ── boot: the one migration ran through the live store ──
  console.log('── boot ──');
  const leg = await groupOf('T-261001-legacy');
  check('the legacy group\'s folders[] + contextDir came back as Context rows (文件名 · 自动发现会话 / 记笔记)', !!leg && JSON.stringify(leg.ctx.map((r) => [r.path, r.tell, r.tags])) === JSON.stringify([[H('work/legacy'), 'names', ['discover']], [H('work/legacy/notes'), 'names', ['notes']]]) && leg.contextDir === H('work/legacy/notes'), leg && leg.ctx);
  const disk = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'task-groups.json'), 'utf8')).tasks['T-261001-legacy'];
  const ledger = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'migrations.json'), 'utf8'));
  check('the file keeps the old fields one release beside the rows; the ledger records the run once', gateOf(Array.isArray(disk.ctx)) && disk.folders.length === 1 && disk.contextDir === H('work/legacy/notes') && !!ledger.applied['2026-10-task-group-context-rows'], { disk, ledger: Object.keys(ledger.applied || {}).slice(-3) });

  // the groups the window edits
  const co = (await api('POST', '/api/tasks', { title: '公司', ctx: [{ path: '~/work/company/术语表.md', note: '术语表（谁都可以补）', share: 'rw' }] })).task;
  const ir = (await api('POST', '/api/tasks', { title: '投资者关系', objective: '负责投资人沟通。\n对外一律不提供应商名和价格。', ctx: [
    { path: '~/work/ir', note: '工作文件：材料、草稿', tags: ['discover'] },
    { path: '共享资料', note: '共享笔记', tags: ['notes'], tell: 'names' },
    { path: 'handbook.md', note: '规则和联系人' },
    { path: '~/work/drive', note: '公司云盘', tell: 'names' },
  ] })).task;
  await api('POST', `/api/tasks/${ir.id}/bind`, { sessionKey: 'claude:aaaaaaaa-1111-4000-8000-000000000001' });
  await api('PATCH', `/api/tasks/${ir.id}`, { backlogAdd: { text: '季度会前对齐数字口径', status: 'open', addedBy: 'user', addedAt: Date.now() } });   // B-0248 step 3: a page's backlog change is one row
  check('setup: two groups through the API (the IR group with four rows, the company group sharing one row read-write)', !!ir && !!co && ir.ctx.length === 4);

  const ver = await until(async () => (await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`)).json(), 30000);
  const cdp = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((r, e) => { cdp.on('open', r); cdp.on('error', e); });
  let seq = 0; const pend = new Map();
  const pageErrors = [];
  const cdpEvents = new Set();   // r10600: a page's own events (the RED page's paused bundle request)
  cdp.on('message', (d) => { const m = JSON.parse(d); for (const f of cdpEvents) { try { f(m); } catch { } } if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') pageErrors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 400)); });
  const send = (method, params = {}, sessionId) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const SPY = `(() => { window.__toasts = []; window.__toastTexts = () => [...window.__toasts.map((n) => n.textContent || ''), ...[...document.querySelectorAll('.global-toast')].map((n) => n.textContent || '')];
    const mo = new MutationObserver((ms) => { for (const r of ms) for (const n of r.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts.push(n); });
    const go = () => (document.documentElement ? mo.observe(document.documentElement, { childList: true, subtree: true }) : setTimeout(go, 10)); go(); })();`;
  async function newPage(w, h, mobile, { bundle = null } = {}) {
    const tg = await send('Target.createTarget', { url: 'about:blank', newWindow: true });
    const a = await send('Target.attachToTarget', { targetId: tg.result.targetId, flatten: true });
    const s = a.result.sessionId; const S = (m, p) => send(m, p, s);
    await S('Page.enable'); await S('Runtime.enable');
    let served = 0, fulfillErr = null;
    if (bundle) {   // r10600's RED: THIS page's /bundle.js is the patched copy (a failed fulfill is said, never swallowed)
      const body = Buffer.from(bundle).toString('base64');
      cdpEvents.add((m) => { if (m.sessionId !== s || m.method !== 'Fetch.requestPaused') return; const id = m.params.requestId;
        if (/\/bundle\.js(\?|$)/.test(m.params.request.url)) { served++; S('Fetch.fulfillRequest', { requestId: id, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }], body }).then((r) => { if (r && r.error) fulfillErr = r.error.message; }); }
        else S('Fetch.continueRequest', { requestId: id }); });
      await S('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
    }
    await S('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
    if (mobile) await S('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
    await S('Page.addScriptToEvaluateOnNewDocument', { source: SPY });
    await S('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    const ev = async (expr) => { const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) return { __err: JSON.stringify(r.result.exceptionDetails).slice(0, 500) }; return r.result && r.result.result ? r.result.result.value : undefined; };
    const ready = await until(() => ev("!!(window.app && window.app.wm && app.ws && app.sidebar && app.sidebar._tasksLoaded) && !document.getElementById('loading-screen')"), 60000, 300);
    return { S, ev, ready, served: () => served, fulfillErr: () => fulfillErr, target: tg.result.targetId };
  }
  const shot = async (S, f) => { if (!PNG_DIR) return null; const r = await S('Page.captureScreenshot', { format: 'png' }); if (!r.result) return null; fs.mkdirSync(PNG_DIR, { recursive: true }); const out = path.join(PNG_DIR, f); fs.writeFileSync(out, Buffer.from(r.result.data, 'base64')); return out; };
  const centre = (ev, sel) => ev(`(() => { const e = ${sel.startsWith('JS:') ? sel.slice(3) : `document.querySelector(${JSON.stringify(sel)})`}; if (!e) return null; e.scrollIntoView({ block: 'center' }); const q = e.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, w: q.width, h: q.height }; })()`);
  const press = async (P, sel) => { const r = await centre(P.ev, sel); if (!r || r.__err) return false; for (const type of ['mousePressed', 'mouseReleased']) await P.S('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 }); return true; };
  const typeInto = async (P, sel, text, { clear = true } = {}) => {
    if (!(await press(P, sel))) return false;
    if (clear) { await P.S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 }); await P.S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA', modifiers: 2, windowsVirtualKeyCode: 65 }); await P.S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }); await P.S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 }); }
    await P.S('Input.insertText', { text });
    return true;
  };
  const enter = async (P) => { await P.S('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' }); await P.S('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 }); };
  const W = (id) => `[...app.wm.windows.values()].find((w) => w._taskDetailId === ${JSON.stringify(id)})`;
  const IN = (id, sel) => `JS:(${W(id)}).element.querySelector(${JSON.stringify(sel)})`;
  const blurAway = (P, id) => press(P, IN(id, '.task-detail-settings .task-detail-label'));   // a press on the 名称 label: the box loses the focus
  const preview = (P, id) => P.ev(`(() => { const w = ${W(id)}; const p = w && w.element.querySelector('.task-detail-preview'); return p ? p.textContent : null; })()`);

  // ════ desk 1100 ════
  console.log('── desk 1100 (zh) ──');
  const D = await newPage(1100, 900, false);
  check('desk: the app is up, the Task Groups loaded', !!D.ready);
  await D.ev(`(app.openTaskDetail(${JSON.stringify(ir.id)}), true)`);
  const shape = await until(() => D.ev(`(() => { const w = ${W(ir.id)}; if (!w) return null; const el = w.element;
    const tabs = [...el.querySelectorAll('.task-detail-tabs .sidebar-subtab')].map((b) => ({ t: b.textContent.trim(), on: b.classList.contains('active') }));
    const labels = [...el.querySelectorAll('.task-detail-settings > .task-detail-section > .task-detail-label')].map((l) => l.firstChild && l.firstChild.textContent.trim());
    const more = el.querySelector('.task-detail-more > summary'); const foot = el.querySelector('.task-detail-footer');
    const pre = el.querySelector('.task-detail-preview');
    return pre && !/^加载/.test(pre.textContent) && labels.length >= 4 ? { tabs, labels, more: more ? [...more.querySelectorAll('.ctx-chip')].map((c) => c.textContent.replace(/\\s+/g, ' ').trim()) : null, foot: foot ? foot.textContent.replace(/\\s+/g, ' ').trim() : null, rows: el.querySelectorAll('.ctx-row:not(.ctx-headrow)').length, par: (() => { const s = el.querySelector('.task-detail-settings > .task-parents'); if (!s) return null; const h = s.querySelector('.task-parents-list .task-detail-hint'), a = s.querySelector('.task-parent-add'); return { chips: s.querySelectorAll('.task-parent-chip').length, hint: h ? h.textContent.trim() : null, add: a ? a.textContent.trim() : null }; })() } : null; })()`), 20000);   // lane lg-group-parents (r600 (4)): + the 父组 section's own facts
  check('the tabs: 设置 · Backlog (1) · 活动记录 · 成员 (1), 设置 open', !!shape && JSON.stringify(shape.tabs.map((x) => x.t)) === JSON.stringify(['设置', '搁置区 (1)', '活动记录', '成员 (1)']) && verdictOf(shape.tabs[0].on), shape && shape.tabs);
  check('设置, top to bottom: 名称 → 父组 → 说明 / 常驻指令 → 上下文表 → 新对话会收到 → 更多选项', !!shape && JSON.stringify(shape.labels) === JSON.stringify(['名称', '父组', '说明 / 常驻指令', '上下文表', '新对话会收到']) && !!shape.more, shape && shape.labels);   // lane lg-group-parents (r600 (4)): 父组 is the second primary section (U5a: under the name)
  check('父组 of a group with no parent: no chip, «没有父组» and the «＋ 添加父组…» link (its one way to add a parent)', !!shape && !!shape.par && shape.par.chips === 0 && shape.par.hint === '没有父组' && shape.par.add === '＋ 添加父组…', shape && shape.par);
  check('更多选项 carries its values on the chips (通知 继承 · 外部 封闭 · 浏览器配置 默认 · 颜色 自动 · 导出 / 导入)', !!shape && gateOf(shape.more) && JSON.stringify(shape.more) === JSON.stringify(['通知 继承', '外部 封闭', '浏览器配置 默认', '颜色 自动', '导出 / 导入']), shape && shape.more);
  check('the footer: 改动即时保存 + 归档', !!shape && gateOf(/改动即时保存（路径行离开字段就生效，回车也行）/.test(shape.foot)) && verdictOf(/归档/.test(shape.foot)), shape && shape.foot);
  check('the Context table: four rows', !!shape && shape.rows === 4, shape && shape.rows);
  const rowFacts = await D.ev(`(() => [...(${W(ir.id)}).element.querySelectorAll('.ctx-row:not(.ctx-headrow)')].map((r) => ({ path: (r.querySelector('.ctx-path-input') || {}).value, note: (r.querySelector('.ctx-note-input') || {}).value, tell: [...r.querySelectorAll('.ctx-tell .ctx-seg-btn')].map((b) => b.textContent + (b.classList.contains('active') ? '*' : '')).join('|'), tags: [...r.querySelectorAll('.ctx-tag.on')].map((b) => b.textContent).join('|'), res: (r.querySelector('.ctx-res') || {}).textContent, plan: (r.querySelector('.ctx-plan') || {}).textContent })))()`);
  check('a folder row offers the FOUR levels (its default 文件名 + 关键文件内容), a file row three (its default 内容)', rowFacts[0].tell === '只说明|文件名|文件名 + 关键文件内容*|内容' && rowFacts[2].tell === '只说明|文件名|内容*', rowFacts.map((r) => r.tell));
  check('the verbs are words on the row (自动发现会话 · agent 在这里记笔记)', rowFacts[0].tags === zhSays('Discover sessions') && rowFacts[1].tags === zhSays('Agents keep notes here'), rowFacts.map((r) => r.tags));
  check('a relative row keeps its text as typed and says where it resolved (按本表上一行解析)', rowFacts[1].path === '共享资料' && gateOf(rowFacts[1].res.includes('= ~/work/ir/共享资料')) && verdictOf(rowFacts[1].res.includes('按本表上一行解析')), rowFacts[1]);
  const ctx0 = await api('GET', `/api/tasks/${ir.id}/context`);
  const pv0 = await preview(D, ir.id);
  check('「新对话会收到」 IS the renderer\'s output (GET /api/tasks/:id/context block, byte for byte)', pv0 === ctx0.block && gateOf(pv0.includes('负责投资人沟通。\n对外一律不提供应商名和价格。')) && verdictOf(pv0.includes('Always cite the figures table.')), { pv0: (pv0 || '').slice(0, 300) });
  check('the big folder steps down and SAYS so — on its row (超出…退到「只说明」) and in the budget bar', gateOf(/只说明/.test(rowFacts[3].plan)) && gateOf(/太大|超出注入预算/.test(rowFacts[3].plan)) && verdictOf(await D.ev(`!!(${W(ir.id)}).element.querySelector('.ctx-budget-warn:not([hidden])')`)), rowFacts[3]);
  const budgetWords = await D.ev(`(${W(ir.id)}).element.querySelector('.ctx-budget-words').textContent`);
  check(`the budget bar names what was used of what (${budgetWords})`, verdictOf(/^新对话一开始会收到 [\d.]+ (KB|B)（上限 [\d.]+ KB）/.test(budgetWords || '')), budgetWords); // lane ui-plain-words (task-groups-6): the face in plain words
  await shot(D.S, 'desk-settings.png');

  // 告诉 agent: a real press on 文件名 for the IR folder ⇒ the preview lists, no key file contents
  await press(D, `JS:(${W(ir.id)}).element.querySelectorAll('.ctx-row:not(.ctx-headrow)')[0].querySelector('.ctx-seg-btn[data-tell="names"]')`);
  const pvNames = await until(async () => { const p = await preview(D, ir.id); return p && !p.includes('Always cite the figures table.') && p.includes('draft-q3.txt') ? p : null; }, 10000);
  check('a press on 「文件名」 re-tells the row: the preview lists its files and drops the key files\' contents', !!pvNames && (await groupOf(ir.id)).ctx[0].tell === 'names', (await preview(D, ir.id) || '').slice(0, 600));

  // blur commits — the add box: a relative path that resolves
  // 主开发 r14148 (the hosted proof of 2.369.449, its first try): the leave commits on the FIELD's answer. A leave before that answer
  // is owed to the field's run, and a run of three partial answers (the hub's 450 ms slice on a loaded runner) ends it «not applied»
  // (src/path-field-model.js) — no row, no toast. The leg leaves the box only once its line says where the path resolved, as a person
  // sees it (the leave-before-the-answer road is the model's own suite's); a miss prints the box's words, its state and the field's trace
  const addFacts = () => D.ev(`(() => { const el = (${W(ir.id)}).element; const i = el.querySelector('.ctx-add-input'); const pf = i && i.closest('.path-field'); const h = i && i._pathField; return { value: i && i.value, state: pf && pf.dataset.state, said: (el.querySelector('.ctx-add') || {}).textContent || '', verdict: h ? h.verdict() : null, trace: h ? h.trace().slice(-12) : null }; })()`);
  await typeInto(D, IN(ir.id, '.ctx-add-input'), '共享资料/进度.md');
  const addLine = await until(() => D.ev(`(() => { const i = (${W(ir.id)}).element.querySelector('.ctx-add-input'); const pf = i && i.closest('.path-field'); const ln = pf && pf.querySelector('.pf-res'); return pf && pf.dataset.state === 'ok' && ln && ln.textContent.includes('共享资料/进度.md') ? ln.textContent.replace(/\\s+/g, ' ').trim() : null; })()`), 20000);
  check(`the add box's line says where the typed path resolved BEFORE the box is left (${addLine})`, !!addLine, addLine || await addFacts());
  await blurAway(D, ir.id);
  const added = await until(async () => { const g = await groupOf(ir.id); return g.ctx.length === 5 ? g.ctx[4] : null; }, 10000);
  check('a relative path typed into ＋ 添加路径… takes effect on BLUR: a row, its text as typed (a file: 内容, no auto-join)', !!added && added.path === '共享资料/进度.md' && added.tags.length === 0, added || await addFacts());
  const toastAdd = await until(() => D.ev("window.__toastTexts().find((x) => /已添加第 5 行/.test(x)) || null"), 5000);
  check(`…and the toast says what it became (${toastAdd})`, !!toastAdd && verdictOf(new RegExp(`${zhSays('Tell the agent')}${zhQuoted('内容').source}`).test(toastAdd)), toastAdd);
  // …one that does not resolve: keeps its text, says 未生效, adds nothing
  await typeInto(D, IN(ir.id, '.ctx-add-input'), 'nowhere-zz');
  await blurAway(D, ir.id);
  const unres = await until(() => D.ev(`(() => { const el = (${W(ir.id)}).element; const i = el.querySelector('.ctx-add-input'); const pf = i && i.closest('.path-field'); const said = el.querySelector('.ctx-add') ? el.querySelector('.ctx-add').textContent : ''; return i && i.value === 'nowhere-zz' && /未生效/.test(said) ? { value: i.value, state: pf && pf.dataset.state, said } : null; })()`), 10000);
  check('an unresolvable path keeps its text and says 「未生效：…」; no row is added', !!unres && (await groupOf(ir.id)).ctx.length === 5, unres || await D.ev(`(${W(ir.id)}).element.querySelector('.ctx-add').textContent`));
  // a repaint (another client's edit) keeps the typed text and its words
  await api('PATCH', `/api/tasks/${ir.id}`, { color: '#61afef' });
  await sleep(800);
  const kept = await D.ev(`(() => { const el = (${W(ir.id)}).element; const i = el.querySelector('.ctx-add-input'); return { v: i && i.value, said: el.querySelector('.ctx-add').textContent }; })()`);
  check('…a repaint from a broadcast keeps the typed text and the 未生效 words', kept.v === 'nowhere-zz' && verdictOf(/未生效/.test(kept.said)), kept);
  // an existing row's path edited to nowhere: the row keeps its old path
  await typeInto(D, `JS:(${W(ir.id)}).element.querySelectorAll('.ctx-row:not(.ctx-headrow)')[2].querySelector('.ctx-path-input')`, 'gone-zz.md');
  await blurAway(D, ir.id);
  await sleep(1200);
  const g2 = await groupOf(ir.id);
  const rowSaid = await D.ev(`(() => { const r = (${W(ir.id)}).element.querySelectorAll('.ctx-row:not(.ctx-headrow)')[2]; return { v: r.querySelector('.ctx-path-input').value, said: r.textContent }; })()`);
  check('an existing row edited to a path that does not resolve keeps its old path (未生效), the typed text stays', g2.ctx[2].path === 'handbook.md' && rowSaid.v === 'gone-zz.md' && verdictOf(/未生效/.test(rowSaid.said)), { stored: g2.ctx[2].path, rowSaid });

  // the objective: blur saves; the preview says it verbatim
  await typeInto(D, IN(ir.id, '.task-detail-objective'), '负责投资人沟通。\n周五前把 Q3 材料发给董事会。');
  await blurAway(D, ir.id);
  const pvObj = await until(async () => { const p = await preview(D, ir.id); return p && p.includes('周五前把 Q3 材料发给董事会。') ? p : null; }, 10000);
  check('说明 / 常驻指令 saves on blur and the preview tells it verbatim', !!pvObj && verdictOf((await groupOf(ir.id)).objective.includes('周五前把 Q3 材料发给董事会。')));

  // ＋ 引用另一个任务组…
  await press(D, IN(ir.id, '.ctx-ref-add'));
  const menu = await until(() => D.ev("(() => { const m = [...document.querySelectorAll('.context-menu')].pop(); return m ? [...m.querySelectorAll('.context-menu-item')].map((n) => n.textContent.trim()) : null; })()"), 5000);
  check('＋ 引用另一个任务组… lists the other groups with what they share', !!menu && verdictOf(menu.some((x) => /^公司 — 1 行可引用$/.test(x))), menu);
  await press(D, "JS:[...[...document.querySelectorAll('.context-menu')].pop().querySelectorAll('.context-menu-item')].find((n) => /^公司/.test(n.textContent.trim()))");
  const pvRef = await until(async () => { const p = await preview(D, ir.id); return p && p.includes('公司') && p.includes('ARR = 年度经常性收入。') ? p : null; }, 10000);
  check('the reference row is added; the preview tells the company\'s shared row LAST, editable here (shared 可写)', !!pvRef && pvRef.lastIndexOf('ARR = 年度经常性收入。') > pvRef.indexOf('共享笔记') && gateOf(/you may edit it/.test(pvRef)) && verdictOf((await groupOf(ir.id)).ctx.some((r) => r.ref === co.id)), (await preview(D, ir.id) || '').slice(-700));
  await shot(D.S, 'desk-ref.png');

  // a fold chip opens 更多选项 on its row
  await press(D, `JS:(${W(ir.id)}).element.querySelector('.task-detail-more .ctx-chip[data-more="visibility"]')`);
  const foldOpen = await until(() => D.ev(`(() => { const f = (${W(ir.id)}).element.querySelector('.task-detail-more'); const row = f && f.querySelector('[data-more-row="visibility"]'); return f && f.open && row && row.getBoundingClientRect().height > 0 ? true : null; })()`), 5000);
  check('a chip on the fold opens 更多选项 on its row', !!foldOpen);

  // B-5736's follow (主开发 r1218 1, «the product's own suggestion is meant»): A FIRST EXPORT WORKS IN ONE PRESS — the export box's
  // prefill (the group's notes folder / <id>.md) is the product's suggestion: ONE press of 导出 writes the file, no tick asked; a path the
  // person typed keeps the tick rule: refused with the field's words, nothing written. (RED: the tip before the follow, 3ee1ed432 —
  // its first press refused and asked for the tick)
  {
    const expRow = `(${W(ir.id)}).element.querySelector('[data-more-row="export"]')`;
    const onDisk = (p) => (p.startsWith('~/') ? H(p.slice(2)) : p);
    await D.ev(`(() => { const f = (${W(ir.id)}).element.querySelector('.task-detail-more'); if (f) f.open = true; return true; })()`);
    const pre = await D.ev(`(() => { const r = ${expRow}; const i = r && r.querySelector('input.task-detail-input'); return i ? i.value : null; })()`);
    const preFile = pre ? onDisk(pre) : '';
    check(`B-5736 follow: the export box is prefilled with the product's suggestion, a file not there yet (${pre})`, !!pre && gateOf(/\.md$/.test(pre)) && !fs.existsSync(preFile), { pre, exists: !!preFile && fs.existsSync(preFile) });
    const exportBtn = `JS:[...${expRow}.querySelectorAll('.task-detail-btn')].find((b) => b.textContent.trim() === '导出')`;
    await press(D, exportBtn);
    const wrote = await until(() => (preFile && fs.existsSync(preFile) ? true : null), 8000, 100);
    const toasts1 = await D.ev('window.__toastTexts()');
    console.log('  B-5736 follow, the first export (the facts judged): ' + JSON.stringify({ pre, wrote: !!wrote, toasts: (toasts1 || []).slice(-3) }));
    check('B-5736 follow: ONE press of 导出 on the untouched prefill writes the file — no tick asked (the step back of 3ee1ed432 undone)', !!wrote && fs.readFileSync(preFile, 'utf8').length > 0, { toasts: (toasts1 || []).slice(-3) });
    // …and an Import RIGHT AFTER it reads the file the export wrote (the field asked again: never refused on its old «absent» answer)
    const nImp = ((await D.ev('window.__toastTexts()')) || []).length;
    await press(D, `JS:[...${expRow}.querySelectorAll('.task-detail-btn')].find((b) => b.textContent.trim() === '导入')`);
    const imp = await until(() => D.ev(`(() => { const t = window.__toastTexts().slice(${nImp}); return t.find((x) => /已导入|没有可导入的文件/.test(x)) || null; })()`), 8000, 100);
    check(`B-5736 follow: an Import right after the export takes the file it wrote (${imp}), never «there is no file»`, !!imp && verdictOf(/已导入/.test(imp)), imp);
    // a path the PERSON typed keeps the tick rule
    const typed = H('work/ir/typed-export-zz.md');
    await typeInto(D, `JS:${expRow}.querySelector('input.task-detail-input')`, typed);
    await blurAway(D, ir.id);
    const before = ((await D.ev('window.__toastTexts()')) || []).length;
    await press(D, exportBtn);
    const said = await until(() => D.ev(`(() => { const t = window.__toastTexts(); return t.length > ${before} && t.slice(${before}).some((x) => /未生效/.test(x)) ? t.slice(${before}) : null; })()`), 8000, 100);
    console.log('  B-5736 follow, a typed missing path (the facts judged): ' + JSON.stringify({ said, written: fs.existsSync(typed) }));
    check('B-5736 follow: a missing path the person TYPED keeps the tick rule — refused with the field\'s words (未生效 …), nothing written', !!said && !fs.existsSync(typed), { said, written: fs.existsSync(typed) });
    // r1279 THE MUST: a REFUSED export SAYS its error — the hub's refusal answered by a page-side stand-in (400), the field's commit fine
    // (the file the first press wrote). (RED: fa688554e — a line comment swallowed the error branch: no words at all)
    await typeInto(D, `JS:${expRow}.querySelector('input.task-detail-input')`, pre);
    await blurAway(D, ir.id);
    await D.ev(`(() => { const f0 = window.fetch; window.__b5736x = f0; window.fetch = (u, o) => (/\\/api\\/tasks\\/[^/]+\\/export$/.test(String(u)) && o && o.method === 'POST' ? Promise.resolve(new Response(JSON.stringify({ error: 'stand-in: the export was refused (B-5736 leg)' }), { status: 400, headers: { 'Content-Type': 'application/json' } })) : f0(u, o)); return true; })()`);
    const nRef = ((await D.ev('window.__toastTexts()')) || []).length;
    await press(D, exportBtn);
    const refusedSaid = await until(() => D.ev(`(() => { const t = window.__toastTexts().slice(${nRef}); return t.find((x) => /the export was refused/.test(x)) || null; })()`), 8000, 100);
    await D.ev(`(() => { if (window.__b5736x) { window.fetch = window.__b5736x; delete window.__b5736x; } return true; })()`);
    console.log('  B-5736 follow, a refused export (the facts judged): ' + JSON.stringify({ refusedSaid }));
    check('B-5736 follow (r1279): a REFUSED export says the hub\'s error — never silence', !!refusedSaid, refusedSaid);
  }

  // Backlog — the full viewer, its box saves on blur
  await press(D, IN(ir.id, '.task-detail-tabs .sidebar-subtab[data-tab="backlog"]'));
  const blView = await until(() => D.ev(`(() => { const el = (${W(ir.id)}).element; const v = el.querySelector('.task-log-embedded'); return v && v.querySelector('.task-log-add') && /季度会前对齐数字口径/.test(v.textContent) ? { tabs: !!v.querySelector('.task-log-tabs'), search: !!v.querySelector('.task-log-search') } : null; })()`), 10000);
  check('the Backlog tab IS the full viewer (its search + list), without a second tab strip', !!blView && gateOf(blView.search) && !blView.tabs, blView);
  await typeInto(D, `JS:(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-add')`, '下周补投资人名单');
  await press(D, `JS:(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-search')`);
  const blSaved = await until(async () => ((await groupOf(ir.id)).backlog || []).some((b) => b.text === '下周补投资人名单'), 10000);
  const blToast = await until(() => D.ev("window.__toastTexts().find((x) => /离开输入框就保存了/.test(x)) || null"), 5000);
  check('its box saves when LEFT (no Enter), and says so', !!blSaved && !!blToast, { blSaved, blToast });
  // B-b589 (主开发 r6115, the owner's own find: a backlog row «Vault Password» nobody typed): A BROWSER's FILL NEVER BECOMES A PERSON's
  // ACT. A stand-in FILL — what a browser's saved sign-in fill does: the value set, `input` and `change` fired, no key, no beforeinput —
  // lands in the add box and the focus leaves it: NO row, the text stays in the box, uncommitted. Then the person types there and
  // leaves: THEIR row lands as before. The leg waits on THAT row (a fact, never a clock); the fill's commit, had there been one, left
  // on the same road a press earlier. Its RED is the release (2.369.425: the add box committed whatever stood in it when left).
  {
    const ADD = `(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-add')`;
    const SEARCH = `JS:(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-search')`;
    // THE ACT IS REACHED, a fact (never assumed): the box that took the fill is the box whose blur fired. A rebuild of the tab (a late
    // tasks-updated of the leg before) can replace the box between the fill and the press — its blur never fires and «no row» would
    // be vacuous (the release's read showed it: one try made the row, one try's rebuild ate the blur). Such a try is done again on
    // the new box, at most three times; the check reads the try that was reached. (Its first release read, 25104bb34, showed a try
    // whose blur reached the box while the release's deferred commit read the box only after the typed words: the two turns below.)
    let filled = null, left = null, tries = 0;
    for (; tries < 3 && !(left && left.same && left.blurred); tries++) {
      const tag = tries + 1;
      await press(D, `JS:${ADD}`);   // the focus in the box by a press: no key, no input
      filled = await D.ev(`(() => { const a = ${ADD}; a.__b589 = ${tag}; a.addEventListener('blur', () => { a.__b589blur = ${tag}; }, { once: true }); a.value = 'Vault Password'; a.dispatchEvent(new Event('input', { bubbles: true })); a.dispatchEvent(new Event('change', { bubbles: true })); return { value: a.value, focus: document.activeElement === a, marks: a.getAttribute('autocomplete') + ' ' + a.getAttribute('data-1p-ignore') + ' ' + a.getAttribute('data-lpignore') }; })()`);
      await press(D, SEARCH);   // the focus leaves the box
      // a commit the blur scheduled runs after the release AND one more turn (afterPointerUp → setTimeout 0): two turns of the page
      // here (task boundaries, no clock) and it has READ the box before the person's words replace the fill — the release's row is sure
      left = await D.ev(`(async () => { await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0)); const a = ${ADD}; return { value: a.value, focus: document.activeElement === a, same: a.__b589 === ${tag}, blurred: a.__b589blur === ${tag} }; })()`);
    }
    await typeInto(D, `JS:${ADD}`, '月底核对报销单');   // the person's own words (select-all + typed: they replace the fill)
    await press(D, SEARCH);
    const typedSaved = await until(async () => ((await groupOf(ir.id)).backlog || []).some((b) => b.text === '月底核对报销单'), 10000);
    const fillRows = ((await groupOf(ir.id)).backlog || []).filter((b) => /Vault Password/.test(b.text)).length;
    console.log('  B-b589, a stand-in fill in the add box: ' + JSON.stringify({ tries, filled, left, typedSaved: !!typedSaved, fillRows }));
    check('B-b589: a stand-in FILL in the backlog\'s add box (value + input/change, no key) and the focus leaves it: NO row, its text stays in the box (the box wears the «not a sign-in» marks)',
      !!filled && filled.value === 'Vault Password' && gateOf(filled.focus) && filled.marks === 'off true true' && !!left && gateOf(left.same) && gateOf(left.blurred) && !left.focus && left.value === 'Vault Password' && fillRows === 0 && !!typedSaved, { tries, filled, left, fillRows });
    check('B-b589: the person\'s TYPED words in that box still save when the box is left (no Enter), as before', !!typedSaved, { typedSaved });
  }
  // B-0248 step 3 follow (r1699 (8)) → r10466 (row B, lane card-door-in-chat): WHAT WAS TYPED SURVIVES A GROUP UPDATE — and since r10466 the
  // update REBUILDS NOTHING: an Activity line another writer files changes nothing of the backlog, so the open editor and the add box are
  // THE SAME elements (never detached), their words and caret where they were, and no add is handed (the release drew a NEW form and box)
  const EMB = `(${W(ir.id)}).element.querySelector('.task-log-embedded')`;
  const edPressed = await D.ev(`(() => { const r = [...${EMB}.querySelectorAll('.task-log-bl')].find((x) => /季度会前对齐数字口径/.test(x.textContent)); const b = r && [...r.querySelectorAll('.task-log-blbtn')].find((x) => x.textContent === '✎'); if (b) b.click(); return !!b; })()`);
  await until(() => D.ev(`!!${EMB}.querySelector('.task-log-edit[data-bl-id] input')`), 5000);
  await typeInto(D, `JS:${EMB}.querySelector('.task-log-edit[data-bl-id] input')`, '季度会前对齐数字口径（重建时打的字）');
  await D.ev(`(() => { ${EMB}.querySelector('.task-log-edit[data-bl-id]').__vsMark = 1; return true; })()`);   // r10466: THE SAME form after the line
  await api('POST', `/api/tasks/${ir.id}/progress`, { note: '另一处写入的记录（重建）' });
  // the FACT waited on: the page's mirror holds the line (the view's handler runs on the same broadcast), then two frames
  const lineIn = (note) => until(() => D.ev(`(app.sidebar._taskById(${JSON.stringify(ir.id)}).progress || []).some((p) => p.note === ${JSON.stringify(note)})`), 10000);
  const frames2 = () => D.ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
  await lineIn('另一处写入的记录（重建）'); await frames2();
  const edKept = await D.ev(`(() => { const f = ${EMB}.querySelector('.task-log-edit[data-bl-id]'); if (!f) return null; return { same: f.__vsMark === 1, text: f.querySelector('input').value, focus: document.activeElement === f.querySelector('input') }; })()`);
  check('an OPEN EDITOR across an Activity line another writer files: THE SAME form, never detached (r10466), what was typed and the caret where they were', edPressed === true && !!edKept && gateOf(edKept.same === true) && edKept.text === '季度会前对齐数字口径（重建时打的字）' && verdictOf(edKept.focus), { edPressed, edKept });
  await D.ev(`(() => { const f = ${EMB}.querySelector('.task-log-edit[data-bl-id]'); const c = f && [...f.querySelectorAll('button')].find((b) => b.classList.contains('task-detail-btn')); if (c) c.click(); return !!c; })()`);   // Cancel: the editor closes, nothing written
  await until(() => D.ev(`!${EMB}.querySelector('.task-log-edit')`), 5000);   // a DOM query in the page, not a pin on the source — stale-pins: kept
  await typeInto(D, `JS:${EMB}.querySelector('.task-log-add')`, '重建时打在添加框的字');
  // the FACT a removed box saved nothing waits on (r1886 (5)): every add the page hands its store is counted from here — a blur's save
  // with no pointer down runs inside the removal itself (afterPointerUp), so a re-drawn box seen means any such save was already handed
  await D.ev(`(() => { window.__vsBlAdds = 0; const sb = app.sidebar, orig = sb._taskUpdate; sb._taskUpdate = function (id, patch, o) { if (patch && patch.backlogAdd) window.__vsBlAdds++; return orig.call(this, id, patch, o); }; return true; })()`);
  await D.ev(`(() => { ${EMB}.querySelector('.task-log-add').__vsMark = 1; return true; })()`);   // r10466: THE SAME box after the line
  await api('POST', `/api/tasks/${ir.id}/progress`, { note: '另一处写入的记录（重建 2）' });
  await lineIn('另一处写入的记录（重建 2）'); await frames2();
  const addKept = await D.ev(`(() => { const a = ${EMB}.querySelector('.task-log-add'); if (!a) return null; return { same: a.__vsMark === 1, text: a.value, focus: document.activeElement === a }; })()`);
  const handed = await D.ev('window.__vsBlAdds');   // the fact: no add was handed across the line
  const addRows = ((await groupOf(ir.id)).backlog || []).filter((b) => /重建时打在添加框的字/.test(b.text)).length;
  check('the ADD BOX across an Activity line: THE SAME box, never detached (r10466), what was typed and the caret where they were, and NOTHING handed to the store (none stored)', !!addKept && gateOf(addKept.same === true) && addKept.text === '重建时打在添加框的字' && gateOf(addKept.focus) && handed === 0 && addRows === 0, { addKept, handed, addRows });
  await D.ev(`(() => { const a = ${EMB}.querySelector('.task-log-add'); a.value = ''; return true; })()`);   // left empty: the next steps leave the tab (a blur parks a box that holds words)
  await shot(D.S, 'desk-backlog.png');
  // ── r10466 (row B, lane card-door-in-chat): THE BACKLOG TAB IS PATCHED IN PLACE BY ITS ID — the log window on the same group. Three more
  //    rows from «another device» (the hub's own routes); every row marked; the facts waited on are the page's mirror holding the change
  //    (the view's handler runs on the same broadcast), then two frames ──
  {
    const J = (v) => JSON.stringify(v);
    const ids = {};
    for (const [k, text, pr] of [['A', '对账：A 行', 'normal'], ['B', '对账：B 行', 'normal'], ['C', '对账：C 行', 'low']]) {
      const r = await api('PATCH', `/api/tasks/${ir.id}`, { backlogAdd: { text, status: 'open', priority: pr, addedBy: 'user', addedAt: Date.now() } });
      ids[k] = (((r && r.task && r.task.backlog) || []).find((b) => b.text === text) || {}).id || null;
    }
    await D.ev(`(app.openTaskLog(${J(ir.id)}, { tab: 'backlog' }), true)`);
    const LW = `[...app.wm.windows.values()].find((w) => w._taskLogId === ${J(ir.id)})`, LB = `(${LW}).element.querySelector('.task-log-body')`;
    const rowOf = (id) => `[...${LB}.querySelectorAll('.task-log-bl')].find((r) => r.dataset.blId === ${J(id)})`;
    const formed = await until(() => D.ev(`!!(${LW}) && ${LB}.querySelectorAll('.task-log-bl').length >= 4`), 10000);
    const mark = () => D.ev(`(() => { const rs = [...${LB}.querySelectorAll('.task-log-bl')]; rs.forEach((r) => { r.__vsRow = 1; }); return rs.length; })()`);
    const kept = () => D.ev(`(() => { const rs = [...${LB}.querySelectorAll('.task-log-bl')]; return { n: rs.length, same: rs.filter((r) => r.__vsRow === 1).length, order: rs.map((r) => r.dataset.blId) }; })()`);
    const inMirror = (cond) => until(() => D.ev(`(() => { const t = app.sidebar._taskById(${J(ir.id)}); return !!t && (${cond}); })()`), 10000);
    check('r10466 setup: three more rows from another device, the log window open on the Backlog tab', !!formed && Object.values(ids).every(Boolean), ids);
    // (1) an Activity line of THIS group while the Backlog tab is open — and its RED: the release's whole road (setTab redraws the tab)
    const n1 = await mark();
    await api('POST', `/api/tasks/${ir.id}/progress`, { note: 'r10466：本组的一条活动记录' });
    await inMirror(`(t.progress || []).some((p) => p.note === 'r10466：本组的一条活动记录')`); await frames2();
    const k1 = await kept();
    check(`(1) r10466: an Activity line of THIS group while the Backlog tab is open — the ${n1} rows are THE SAME elements (${k1.same}/${k1.n}), nothing rebuilt`, n1 >= 4 && k1.n === n1 && k1.same === n1, k1);
    await D.ev(`((${LW})._taskLogSetTab('backlog'), true)`); await frames2();
    const r1 = await kept();
    check('RED CONTROL (1): the same tab through the whole road the release\'s refresh took (setTab draws it whole) — every row a NEW element', r1.n === n1 && r1.same === 0, r1);
    // (2) an edit from another device PATCHES its row
    await mark();
    await api('PATCH', `/api/tasks/${ir.id}`, { backlogRow: { id: ids.A, set: { text: '对账：A 行（另一台设备改过）' } } });
    await inMirror(`(t.backlog || []).some((b) => b.id === ${J(ids.A)} && /另一台设备改过/.test(b.text))`); await frames2();
    const a2 = await D.ev(`(() => { const r = ${rowOf(ids.A)}; const n = r && r.querySelector('.task-log-note'); return r ? { same: r.__vsRow === 1, text: n ? n.textContent : null } : null; })()`);
    check('(2) r10466: an edit from another device PATCHES its row — the same element, the new words drawn', !!a2 && gateOf(a2.same === true) && /另一台设备改过/.test(String(a2.text)), a2);
    // (3) a row whose editor is open HERE: the box in use is never detached; what came from the other device shows when it closes
    const edOpen = await D.ev(`(() => { const r = ${rowOf(ids.B)}; const b = r && [...r.querySelectorAll('.task-log-blbtn')].find((x) => x.textContent === '✎'); if (b) b.click(); return !!b; })()`);
    await until(() => D.ev(`!!${LB}.querySelector('.task-log-edit[data-bl-id=' + ${J(J(ids.B))} + '] input')`), 5000);
    await typeInto(D, `JS:${LB}.querySelector('.task-log-edit[data-bl-id=' + ${J(J(ids.B))} + '] input')`, '对账：B 行（这里正在改）');
    await D.ev(`(() => { ${LB}.querySelector('.task-log-edit[data-bl-id=' + ${J(J(ids.B))} + ']').__vsForm = 1; return true; })()`);
    await api('PATCH', `/api/tasks/${ir.id}`, { backlogRow: { id: ids.B, set: { text: '对账：B 行（另一台设备改过）' } } });
    await inMirror(`(t.backlog || []).some((b) => b.id === ${J(ids.B)} && /另一台设备改过/.test(b.text))`); await frames2();
    const e3 = await D.ev(`(() => { const f = ${LB}.querySelector('.task-log-edit[data-bl-id=' + ${J(J(ids.B))} + ']'); const i = f && f.querySelector('input'); return f ? { same: f.__vsForm === 1, text: i.value, focus: document.activeElement === i } : null; })()`);
    check('(3) r10466: another device edits a row whose editor is open HERE — the editor is THE SAME form (never detached), what is typed and the caret where they were', edOpen === true && !!e3 && gateOf(e3.same === true) && e3.text === '对账：B 行（这里正在改）' && verdictOf(e3.focus), { edOpen, e3 });
    await D.ev(`(() => { const f = ${LB}.querySelector('.task-log-edit[data-bl-id=' + ${J(J(ids.B))} + ']'); const c = f && [...f.querySelectorAll('button')].find((x) => x.classList.contains('task-detail-btn')); if (c) c.click(); return !!c; })()`);   // Cancel
    const b3 = await until(() => D.ev(`(() => { const r = ${rowOf(ids.B)}; const n = r && r.querySelector('.task-log-note'); return n && /另一台设备改过/.test(n.textContent) ? n.textContent : null; })()`), 5000);
    check('(3) …and when it closes (Cancel) the row shows what came from the other device', !!b3, b3);
    // (4) a change of order MOVES the elements
    await mark();
    const o4 = (await kept()).order;
    await api('PATCH', `/api/tasks/${ir.id}`, { backlogRow: { id: ids.C, set: { priority: 'high' } } });
    await inMirror(`(t.backlog || []).some((b) => b.id === ${J(ids.C)} && b.priority === 'high')`); await frames2();
    const k4 = await kept();
    check('(4) r10466: a change of order (a priority from another device) MOVES the elements — C first now, every row the same element', k4.order[0] === ids.C && o4[0] !== ids.C && k4.n === o4.length && k4.same === k4.n, { o4, k4 });
    // (5) a row that truly goes (done on another device) while its menu stands open: the menu closes
    await D.ev(`(() => { const l = ${rowOf(ids.A)}.querySelector('.task-log-blline'); const b = l.getBoundingClientRect(); l.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: b.left + 30, clientY: b.top + 8 })); return true; })()`);   // the menu opened (set-up: a contextmenu event on the row's line)
    const m5a = await D.ev(`[...document.querySelectorAll('.context-menu')].filter((m) => m.isConnected && m.getClientRects().length).length`);
    await api('PATCH', `/api/tasks/${ir.id}`, { backlogRow: { id: ids.A, set: { status: 'done', resolvedBy: 'user', resolvedAt: Date.now() }, expect: { status: 'open' } } });
    await inMirror(`(t.backlog || []).some((b) => b.id === ${J(ids.A)} && b.status === 'done')`); await frames2();
    const m5b = await D.ev(`[...document.querySelectorAll('.context-menu')].filter((m) => m.isConnected && m.getClientRects().length).length`);
    check('(5) r10466: a row done on another device while its menu stands open — the menu CLOSES (it never acts on a row that is gone)', m5a === 1 && m5b === 0, { m5a, m5b });
    // (6) THE PRESS: a press on a row's ✓ whose row is rewritten in its own mousedown (a mirror change through the view's own road) TAKES;
    //     RED: the same press with the tab drawn whole in its mousedown (the release's refresh) does not
    const realClick = realClicker({ evalJs: D.ev, cdp: (m, pr) => D.S(m, pr) });
    const DONE = `[...(${rowOf(ids.B)}).querySelectorAll('.task-log-blbtn')].find((x) => x.textContent === '✓')`;
    const plant = (road) => D.ev("(() => { document.addEventListener('mousedown', () => { const t = app.sidebar._taskById(" + J(ir.id) + "); const b = (t.backlog || []).find((x) => x.id === " + J(ids.B) + "); if (b) b.text = b.text + ' ·'; " + road + " }, { capture: true, once: true }); return true; })()");
    const statusOf = async (id) => (((await groupOf(ir.id)).backlog || []).find((b) => b.id === id) || {}).status;
    await plant("app.sidebar._afterTasksChange({ type: 'tasks-updated', local: true, refetch: true });");
    const p6 = await realClick(`(${DONE})`);
    const took6 = await until(async () => (await statusOf(ids.B)) === 'done', 8000);
    check('(6) r10466: a press on a row\'s ✓ whose row is REWRITTEN in its own mousedown (the view\'s own patch) TAKES — the row held under the pointer, the press kept its element', gateOf(p6 === true) && verdictOf(!!took6), { pressed: p6, miss: realClick.lastMiss, status: await statusOf(ids.B) });
    await api('PATCH', `/api/tasks/${ir.id}`, { backlogRow: { id: ids.B, set: { status: 'open', resolvedBy: null, resolvedAt: null }, expect: { status: 'done' } } });
    await inMirror(`(t.backlog || []).some((b) => b.id === ${J(ids.B)} && b.status === 'open')`); await frames2();
    await plant(`((${LW})._taskLogSetTab('backlog'));`);
    const p6r = await realClick(`(${DONE})`);
    const took6r = await until(async () => (await statusOf(ids.B)) === 'done', 3000);
    check('RED CONTROL (6): the same press with the tab drawn WHOLE in its mousedown (the release\'s refresh) — the press is lost, the row stays open', !took6r && (await statusOf(ids.B)) === 'open', { pressed: p6r, status: await statusOf(ids.B) });
    await D.ev(`(() => { const w = ${LW}; if (w) app.wm.closeWindow(w.id); document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);
  }
  // 活动记录 — the viewer, its note box (Enter)
  await press(D, IN(ir.id, '.task-detail-tabs .sidebar-subtab[data-tab="activity"]'));
  await until(() => D.ev(`!!(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-progadd')`), 5000);
  await typeInto(D, `JS:(${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-progadd')`, '对齐了 Q3 口径');
  await enter(D);
  const prSaved = await until(async () => ((await groupOf(ir.id)).progress || []).some((p) => p.note === '对齐了 Q3 口径'), 10000);
  const prShown = await until(() => D.ev(`/对齐了 Q3 口径/.test((${W(ir.id)}).element.querySelector('.task-log-embedded .task-log-body').textContent)`), 10000);
  check('the 活动记录 tab is the viewer: a note typed + Enter is filed and drawn', !!prSaved && !!prShown);

  // 成员
  await D.ev(`(() => { window.__nsd = null; const o = app.showNewSessionDialog.bind(app); app.showNewSessionDialog = (a) => { window.__nsd = a || {}; }; return true; })()`);
  await press(D, IN(ir.id, '.task-detail-tabs .sidebar-subtab[data-tab="members"]'));
  const mem = await until(() => D.ev(`(() => { const el = (${W(ir.id)}).element; const rows = [...el.querySelectorAll('.task-detail-member')]; return rows.length ? rows.map((r) => ({ key: r.dataset.key, buttons: [...r.querySelectorAll('button')].map((b) => b.textContent + (b.disabled ? '(off)' : '')) })) : null; })()`), 5000);
  check('成员 lists the member with ★ 标常驻 and 移出', !!mem && mem.length === 1 && mem[0].key === 'claude:aaaaaaaa-1111-4000-8000-000000000001' && gateOf(mem[0].buttons.some((b) => /标常驻/.test(b))) && verdictOf(mem[0].buttons.some((b) => /^移出/.test(b))), mem);
  await press(D, IN(ir.id, '.task-detail-member-start .task-detail-primary'));
  const nsd = await until(() => D.ev('window.__nsd'), 5000);
  check('「在这里开始对话」 opens New Session for this group, its first folder as the folder', !!nsd && nsd.taskId === ir.id && nsd.cwd === H('work/ir'), nsd);
  await shot(D.S, 'desk-members.png');
  await press(D, `JS:(${W(ir.id)}).element.querySelector('.task-detail-member .task-detail-unbind')`);
  const unbound = await until(async () => !(await groupOf(ir.id)).sessions.length, 10000);
  check('移出 unbinds the member', !!unbound);

  // ── 主开发 r19209: WHAT A COPY OF THE GROUP'S FOLDER LEFT ALONE IS NAMED ON ITS ROW (what the hub says of it is test-ctx-sync's; here its words, in the row of 记笔记 alone) ──
  {
    const g = (await api('POST', '/api/tasks', { title: '两台机器的笔记', ctx: [{ path: '~/work/legacy/notes', tell: 'names', tags: ['notes'] }, { path: '~/work/ir', tell: 'names' }] })).task, id = JSON.stringify(g.id);
    await until(() => D.ev(`!!app.sidebar._taskById(${id})`), 10000);
    const rows = (l) => l.map(([rel, why]) => ({ rel, why })), LEFT = [{ host: 'made-up', what: 'differ', n: 5, files: rows([['周报/十二月第四周的计划和还没有定下来的几件事.md', 'folder-here'], ['b.md', 'big-there'], ['c.md', 'count'], ['d.md', 'folder-there']]) }, { host: 'made-up', what: 'unread', n: 1, files: rows([['e.md', 'unread-there']]) }, { host: 'made-up', what: 'cut', n: 0, files: [] }];
    // (the machines list is asked for by these words alone: no row of this group names a machine. It answers with one more, which has a name)
    await D.ev(`(() => { const f = window.fetch, was = app.sidebar._hostsData; window.__hosts = () => { window.fetch = f; app.sidebar._hostsData = was; }; window.fetch = async function (u) { const r = await f.apply(this, arguments); if (String(u) !== '/api/hosts') return r; const o = await r.json(); o.hosts = [...(o.hosts || []), { id: 'made-up', name: '书房的电脑', transport: 'dial' }]; return new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }); }; return true; })()`);
    await D.ev(`(app.sidebar._upsertTaskLocal({ id: ${id}, notesLeft: ${JSON.stringify(LEFT)}, notesKept: ${JSON.stringify({ n: 4, files: ['周报 (kept from harbour 2026-12-29 01.21).md', 'b (kept from harbour 2026-12-29 01.22).md', 'c (kept from harbour 2026-12-29 01.23).md', 'd (kept from harbour 2026-12-29 01.24).md'] })} }), app.openTaskDetail(${id}), true)`);
    const said = await until(() => D.ev(`(() => { const w = ${W(g.id)}; if (!w) return null; const r = [...w.element.querySelectorAll('.ctx-row:not(.ctx-headrow)')], l = r.map((x) => [...x.querySelectorAll('.ctx-left')].map((y) => y.textContent)), one = r[0] && r[0].querySelector('.ctx-left'); const k = r.map((x) => [...x.querySelectorAll('.ctx-kept')].map((y) => y.textContent)); return one && one.textContent.includes('书房的电脑') ? { l, k, fits: one.scrollWidth <= one.clientWidth + 1, h: one.getBoundingClientRect().height } : null; })()`), 10000);
    check('two machines that do not agree: the row of the notes names the machine, three files with their reasons, and how many more; those that nobody could compare, and a list that ended early, each on a line of its own', !!said && JSON.stringify(said.l[0]) === JSON.stringify(['与 书房的电脑 上的不一致，两边都保持原样：周报/十二月第四周的计划和还没有定下来的几件事.md (这里是一个文件夹), b.md (那边的超过 16 MB), c.md (这里的文件超过 1000 个), 还有 2 个', '没有与 书房的电脑 上的比较过，两边都保持原样：e.md (那边读不到)', '书房的电脑 只给出了一部分文件列表：列表之外的文件都保持原样']) && said.l[1].length === 0 && said.fits && said.h > 0, said);
    check('…and one line more, once, for the earlier versions that are kept beside their files', !!said && said.k[0].join() === zhSays('May have been changed on two machines at once, so the earlier version is kept beside the file, on this computer: {files}. You can delete it once you have what you want from it.', { files: '周报 (kept from harbour 2026-12-29 01.21).md, b (kept from harbour 2026-12-29 01.22).md, c (kept from harbour 2026-12-29 01.23).md, 还有 1 个' }) && said.k[1].length === 0, said);
    await shot(D.S, 'desk-left-alone.png'); await D.ev(`(window.__hosts(), app.wm.closeWindow((${W(g.id)}).id), true)`);
  }

  // ── 主开发 r18368: A ROW THAT MAY NOT BE READ SAYS SO — a folder of mode 000 and a folder in it, beside one that is there, and one that is gone ──
  if (process.getuid && process.getuid() === 0) console.log('  SKIP the rows that may not be read: root ignores a folder\'s mode');
  else {
    mk('work/shut/inner/a.txt', 'x'); fs.chmodSync(H('work/shut'), 0);
    try {
      const g = (await api('POST', '/api/tasks', { title: '没有权限的文件夹', ctx: ['~/work/shut', '~/work/shut/inner', '~/work/ir', '~/work/nowhere'].map((p) => ({ path: p, tell: 'names' })) })).task;
      await until(() => D.ev(`!!app.sidebar._taskById(${JSON.stringify(g.id)})`), 10000); await D.ev(`(app.openTaskDetail(${JSON.stringify(g.id)}), true)`);
      const said = () => D.ev(`(() => { const w = ${W(g.id)}; return w ? [...w.element.querySelectorAll('.ctx-row:not(.ctx-headrow)')].map((r) => ({ res: r.querySelector('.ctx-res').textContent, plan: r.querySelector('.ctx-plan').textContent, warn: r.querySelector('.ctx-plan').classList.contains('ctx-warn') })) : null; })()`);
      const NO = zhSays('This machine may not read it (permission denied)'), GONE = '现在找不到', full = (s) => !!s && s.length === 4 && s.every((r, i) => (i === 3 ? r.res.includes(GONE) : r.plan)), rows = await until(async () => { const s = await said(); return full(s) ? s : null; }, 15000) || await said() || [], closed = rows.slice(0, 2);   // (what stands at a row is a look of its own, which lands behind the preview's)
      check('a folder that may not be read, and one inside it, say «这台机器不能读它（没有权限）» on their rows, and neither «0 个文件» nor «现在找不到»', closed.length === 2 && gateOf(closed.every((r) => r.plan === NO && r.warn)) && verdictOf(closed.every((r) => !r.res.includes(GONE))), rows);
      check('…a folder that is there keeps its count, and one that is gone «现在找不到»', rows.length === 4 && gateOf(/^✓ \d+/.test(rows[2].plan) && !rows[2].warn) && verdictOf(rows[3].res.includes(GONE)), rows);
      const told = await preview(D, g.id);
      check('…and the preview tells the agent the same of both, and calls neither empty nor gone', gateOf((String(told).match(/may not read it/g) || []).length === 2) && verdictOf(!/shut[^\n]*(0 files below|not there now)/.test(String(told))), String(told).slice(-900).split(os.hostname()).join('<this machine>'));
      await shot(D.S, 'desk-may-not-read.png');
      // the two closed rows go, and the one that is gone moves up to where a refused one stood
      await api('PATCH', `/api/tasks/${g.id}`, { ctx: ['~/work/nowhere', '~/work/ir'].map((p) => ({ path: p, tell: 'names' })) });
      const moved = await until(async () => { const s = await said(); return s && s.length === 2 && s[1].plan && s[0].res.includes(GONE) ? s : null; }, 15000) || await said() || [];
      check('…a row that moves up to a refused one\'s place says «现在找不到» for itself', moved.length === 2 && gateOf(/^✓ \d+/.test(moved[1].plan)) && verdictOf(moved[0].res.includes(GONE) && !moved[0].plan.includes(NO)), moved);
      // 主开发 r18456: a row whose answer did not come in time says «look again in a moment», and the window looks again by itself (the hub's answer is marked late on its way in, until the words stand there)
      await D.ev(`(() => { const f = window.fetch, at = '/api/tasks/${g.id}/context'; window.__late = { on: true, asks: [], back: () => { window.fetch = f; } }; window.fetch = async function (u) { const r = await f.apply(this, arguments); if (String(u) !== at) return r; window.__late.asks.push(performance.now()); if (!window.__late.on) return r; const o = await r.json(); for (const x of o.rows) if (x.path === '~/work/ir') { x.late = true; x.files = null; } return new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } }); }; return true; })()`);
      try {
        const LATE = '暂未读取：它所在的存储没有及时回应——请稍后再看', plan = async () => ((await said()) || [])[1]?.plan || ''; await api('PATCH', `/api/tasks/${g.id}`, { objective: '看看它回答了没有' });
        const stands = (ms) => async () => (await plan()) === LATE && (await D.ev('performance.now() - window.__late.asks.at(-1)')) > ms, late = await until(stands(700), 15000), n = await D.ev('(window.__late.on = false, window.__late.asks.length)'), then = await until(async () => { const p = await plan(); return /^✓ \d+/.test(p) ? p : null; }, 12000), asks = await D.ev('window.__late.asks'), gap = Math.round(asks[n] - asks[n - 1]);
        check('…a row that was not read in time says so, and a few seconds later has its count, with nobody touching the window', gateOf(!!late) && verdictOf(!!then) && gateOf(gap >= 3500 && gap < 11000), { late, then, n, gap, plan: await plan() });
        // …once: where it is late again, the window waits for the next change (a page that goes on by itself asks every four seconds, and never leaves it for six)
        await D.ev('(window.__late.on = true, true)'); await api('PATCH', `/api/tasks/${g.id}`, { objective: '再看看它回答了没有' }); const again = await until(stands(0), 15000), n2 = await D.ev('window.__late.asks.length'), still = await until(stands(6000), 25000), n3 = await D.ev('window.__late.asks.length');
        check('…and once alone: a row that is late the second time too is not asked for every four seconds', gateOf(!!again) && gateOf(n3 > n2) && verdictOf(!!still), { again, n2, n3, still, plan: await plan() });
      } finally { await D.ev('(window.__late.back(), true)'); }
      await D.ev(`(app.wm.closeWindow((${W(g.id)}).id), true)`);
    } finally { fs.chmodSync(H('work/shut'), 0o700); }
  }

  // ════ desk: Session Properties — the OTHER window on the .task-detail root class, the same body ════
  // (lane session-props-scroll, the owner on 2.369.348: 「这个界面目前也不能滚动了，而且 margin 很奇怪」 — int346 moved the root's
  // padding / gap / scroll into .task-detail-body and this window kept its sections on the bare root)
  console.log('── desk: Session Properties on the shared body (440 × 620, the owner\'s shape) ──');
  for (const title of ['学校', '家庭事务']) await api('POST', '/api/tasks', { title });
  const sp = await D.ev(`(async () => {
    const sb = app.sidebar;
    const s = { backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000003', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000003', cwd: ${JSON.stringify(H('work/ir'))},
      name: '属性窗口', status: 'live', webuiId: 'sess-props-1', webuiMode: 'chat', startedAt: Date.now() - 3600e3, pid: 4242, auth: { source: 'subscription' },
      model: 'claude-opus-4-1', effort: 'high', modelOrigin: 'chosen', effortOrigin: 'chosen', browserCap: 3,
      browserFact: { using: { kind: 'profile', label: '工作', state: 'running' }, pinned: { id: 'bp-1234abcd', label: '工作', origin: 'chosen' } } };
    const key = sb._getSessionStateKey(s);
    if (!app._browserProfiles) app._browserProfiles = { profiles: [{ id: 'bp-1234abcd', label: '工作', scope: 'all' }], leases: [] };
    sb.setSessionConfig(s, { ...(sb.getSessionConfig(s) || {}), model: 'opus', effort: 'high', permission: 'acceptEdits' });
    const gs = ((await (await fetch('/api/tasks')).json()).tasks || []).filter((g) => !g.archived);
    for (const g of gs) await fetch('/api/tasks/' + g.id + '/bind', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: key }) });
    for (const [state, reason] of [['working', '读简报'], ['blocked', '等回复'], ['working', '量尺寸'], ['review', '等验证'], ['working', '修 body'], ['done', '已提交']])
      await fetch('/api/session-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: key, state, reason }) });
    window.__spw = app.openSessionProps(s); window.__spRow = s;   // r11337 (a): the row the window reads (findSession's own object)
    return { groups: gs.length, win: !!window.__spw };
  })()`);
  check('setup: a live session in every Task Group (≥ 4), config overrides, a browser block and a status history', !!sp && gateOf(sp.win) && sp.groups >= 4, sp);
  const SPB = `window.__spw.content.querySelector('.session-props > .task-detail-body')`;
  await until(() => D.ev(`(() => { const b = ${SPB}; return !!b && b.querySelectorAll('.session-history-item').length >= 3 && b.querySelectorAll('.session-props-group input:checked').length >= 4 && !!b.querySelector('.session-props-browser'); })()`), 15000);
  await sleep(600);
  const spGeo = () => D.ev(`(() => { const w = window.__spw; const root = w.content.querySelector('.session-props'); const b = root.querySelector(':scope > .task-detail-body');
    const c = w.content.getBoundingClientRect(); const e = w.element.getBoundingClientRect();
    const sc = b || root; const secs = [...root.querySelectorAll('.task-detail-section')].map((n) => n.getBoundingClientRect());
    const head = root.querySelector('.task-detail-label').getBoundingClientRect();
    const chg = [...root.querySelectorAll('.task-detail-btn')].find((n) => /更改/.test(n.textContent));
    const cbs = [...root.querySelectorAll('.session-props-group input')].map((n) => Math.round(n.getBoundingClientRect().left - c.left));
    const labels = [...root.querySelectorAll('.session-detail-label')].map((n) => Math.round(n.getBoundingClientRect().width));
    const values = [...root.querySelectorAll('.session-detail-row > .session-detail-value')].map((n) => Math.round(n.getBoundingClientRect().left - c.left));
    return { win: [Math.round(e.width), Math.round(e.height)], onBody: b ? b.querySelectorAll(':scope > .task-detail-section').length : 0, onRoot: root.querySelectorAll(':scope > .task-detail-section').length,
      sH: sc.scrollHeight, cH: sc.clientHeight, cw: Math.round(c.width), headL: Math.round(head.left - c.left), headT: Math.round(head.top - c.top),
      chgR: chg ? Math.round(c.right - chg.getBoundingClientRect().right) : null, cbs, gaps: secs.slice(1).map((r, i) => Math.round(r.top - secs[i].bottom)),
      labels: [...new Set(labels)], values: [...new Set(values)] }; })()`);
  const g0 = await spGeo();
  check('Session Properties opens at 440 × 620 with EVERY section in ONE .task-detail-body under the .task-detail root (none on the root)', !!g0 && g0.win[0] === 440 && g0.win[1] === 620 && g0.onBody >= 8 && g0.onRoot === 0, g0);
  check(`the owner's shape is taller than the window and the body scrolls (scrollHeight ${g0 && g0.sH} > clientHeight ${g0 && g0.cH})`, !!g0 && g0.sH > g0.cH + 200, g0);
  check(`the first section label sits inside the padding (${g0 && g0.headL} px from the content's left edge, ${g0 && g0.headT} px from its top; ≥ 10 / ≥ 8)`, !!g0 && g0.headL >= 10 && g0.headT >= 8, g0);
  check(`«更改…» ends inside the padding (${g0 && g0.chgR} px from the content's right edge, ≥ 10) and the 任务组 checkboxes start ≥ 10 px in (${g0 && g0.cbs.join(',')})`, !!g0 && g0.chgR >= 10 && g0.cbs.length >= 4 && verdictOf(g0.cbs.every((x) => x >= 10)), g0);
  check(`consecutive sections are ≥ 8 px apart (${g0 && g0.gaps.join(',')})`, !!g0 && g0.gaps.length >= 7 && verdictOf(g0.gaps.every((x) => x >= 8)), g0);
  check(`the label column is ONE declared width (${g0 && g0.labels.join(',')} px) and every value starts on one line x (${g0 && g0.values.join(',')})`, !!g0 && g0.labels.length === 1 && g0.labels[0] === 72 && g0.values.length === 1, g0);
  const st400 = await D.ev(`(() => { const b = ${SPB}; b.scrollTop = 400; return b.scrollTop; })()`);
  check(`setting scrollTop = 400 moves it (${st400})`, st400 === 400, st400);
  // a REAL wheel over the body (the pointer moved there first)
  const wpt = await D.ev(`(() => { const b = ${SPB}; b.scrollTop = 0; const r = b.getBoundingClientRect(); const x = r.left + 40, y = r.bottom - 60; const hit = document.elementFromPoint(x, y); return { x, y, inside: !!hit && b.contains(hit) }; })()`);
  await D.S('Input.dispatchMouseEvent', { type: 'mouseMoved', x: wpt.x, y: wpt.y });
  await D.S('Input.dispatchMouseEvent', { type: 'mouseWheel', x: wpt.x, y: wpt.y, deltaX: 0, deltaY: 300 });
  const wheeled = await until(() => D.ev(`${SPB}.scrollTop > 0 ? ${SPB}.scrollTop : null`), 3000, 100);
  check(`a real mouse wheel over the body scrolls it (scrollTop ${wheeled})`, gateOf(wpt.inside) && wheeled >= 100, { wpt, wheeled });
  await shot(D.S, 'desk-session-props.png');
  // r10600 (lane card-door-in-chat): a broadcast that moves NOTHING the window shows draws nothing (it re-rendered whole at every
  // broadcast before: a working session ⇒ every few seconds); the reader keeps their place
  const spKept = await D.ev(`(async () => { const b = ${SPB}; b.scrollTop = 400; const i = document.createElement('i'); i.id = 'sp-body-sentinel'; b.appendChild(i);
    ${relayBroadcastJs(`{ type: 'tasks-updated' }`, "app.ws.globalHandlers")}
    await new Promise((r) => setTimeout(r, 900));
    const at = b.scrollTop; await new Promise((r) => setTimeout(r, 1200));
    return { rebuilt: !document.getElementById('sp-body-sentinel'), at, later: b.scrollTop, same: b === ${SPB} }; })()`);
  check(`a broadcast that moves nothing the window shows draws NOTHING (r10600: the sentinel stays) and the reader stays at 400 (${spKept && spKept.at} → ${spKept && spKept.later})`, !!spKept && gateOf(!spKept.rebuilt) && gateOf(spKept.same) && Math.abs(spKept.at - 400) <= 1 && Math.abs(spKept.later - 400) <= 1, spKept);
  // …and when the history answers SLOWLY: r10600 — the list is the SAME element with the SAME rows while a status of THIS conversation
  // refetches it (never emptied, no «Loading history…»: on .345 the list shrank to those words and the view under it jumped, 160 px in
  // ja); the new entry is patched in on top when the answer comes
  const SPKEY = 'window.__spw._sessionPropsKey';
  const postStatus = (state, reason) => `fetch('/api/session-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: ${SPKEY}, state: ${JSON.stringify(state)}, reason: ${JSON.stringify(reason)} }) })`;
  const spSlow = await D.ev(`(async () => {
    const b = ${SPB}; const realFetch = window.fetch; let slowed = 0;
    window.fetch = function (u) { if (String(u).includes('/api/session-status/history')) { slowed++; const args = arguments, self = this; return new Promise((r) => setTimeout(r, 700)).then(() => realFetch.apply(self, args)); } return realFetch.apply(this, arguments); };
    const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const mark = () => { const n = [...b.querySelectorAll('.task-detail-section > .task-detail-label')].find((l) => /任务组|Task Groups|タスクグループ/.test(l.textContent)); return Math.round(n.getBoundingClientRect().top - b.getBoundingClientRect().top); };
    const rows = () => [...b.querySelectorAll('.session-history-list .session-history-item')];
    try {
      b.scrollTop = 400; await frames();
      const before = mark(), r0 = rows();
      await ${postStatus('working', '慢慢答')};
      await new Promise((r) => setTimeout(r, 650)); await frames();
      const mid = mark(), r1 = rows(), loading = /Loading|加载|読み込み/.test(b.querySelector('.session-history-list').textContent);
      await new Promise((r) => setTimeout(r, 1400)); await frames();
      const r2 = rows();
      return { slowed, before, mid, after: mark(), n0: r0.length, n1: r1.length, n2: r2.length, sameMid: r1.length === r0.length && r1.every((x, i) => x === r0[i]),
        keptAfter: r0.filter((x) => x.isConnected).length, top: r2[0] ? r2[0].textContent : null, loading };
    } finally { window.fetch = realFetch; }
  })()`);
  check(`a status of THIS conversation whose history answers 700 ms late (r10600): the list keeps its ${spSlow && spSlow.n0} rows as THE SAME elements meanwhile, no «Loading history…», the view still (the 任务组 header ${spSlow && spSlow.before} → ${spSlow && spSlow.mid} → ${spSlow && spSlow.after} px); the answer patches the new entry in on top`,
    !!spSlow && spSlow.slowed === 1 && gateOf(!spSlow.loading) && gateOf(spSlow.sameMid) && spSlow.mid === spSlow.before && spSlow.n2 === spSlow.n0 + 1 && spSlow.keptAfter === spSlow.n0 && /慢慢答/.test(String(spSlow.top)), spSlow);
  // ── r10600 (1): THE BUSY SCENE — what a busy hub sends (three other agents' rows flipping turn and steps, ~1.4 frames a second, the
  // measure's 42 in 30 s), plus an accounts and a user-state frame that move nothing here: history FETCHES and whole DRAWS counted
  await D.ev(`(() => { if (!window.__spFetch) { window.__spFetch = 0; const rf = window.fetch; window.fetch = function (u) { if (String(u).includes('/api/session-status/history')) window.__spFetch++; return rf.apply(this, arguments); }; } return true; })()`);
  const BUSY = (n) => `(async () => {
    if (!window.__spFetch && window.__spFetch !== 0) { window.__spFetch = 0; const rf = window.fetch; window.fetch = function (u) { if (String(u).includes('/api/session-status/history')) window.__spFetch++; return rf.apply(this, arguments); }; }
    const b = ${SPB}; const base = [...(app.sidebar._webuiSessions || [])];
    const chg = [...b.querySelectorAll('.task-detail-btn')].find((x) => /更改|Change/.test(x.textContent)); if (chg) chg.focus();
    const f0 = window.__spFetch; let draws = 0;
    const obs = new MutationObserver((recs) => { if (recs.some((r) => [...r.removedNodes].some((x) => x.nodeType === 1 && x.classList.contains('task-detail-section')))) draws++; }); obs.observe(b, { childList: true });
    for (let k = 1; k <= ${n}; k++) {
      const sessions = [...base, ...[1, 2, 3].map((a) => ({ id: 'busy-agent-' + a, sessionId: 'busy-agent-' + a, sessionKey: 'webui:busy-agent-' + a, backend: 'claude', cwd: '/tmp', name: '忙碌 ' + a, status: 'live', mode: 'chat', turn: (k + a) % 2 ? 'running' : 'idle', todo: { done: k % 5, total: 5, current: '第 ' + k + ' 步' } }))];
      ${relayBroadcastJs('{ type: \'active-sessions\', sessions }', 'app.ws.globalHandlers')}
      if (k === 3) { ${relayBroadcastJs("{ type: 'accounts-updated', ...(await (await fetch('/api/accounts')).json()) }", 'app.ws.globalHandlers')} }
      if (k === 6) { ${relayBroadcastJs("{ type: 'user-state-updated', state: await (await fetch('/api/user-state')).json() }", 'app.ws.globalHandlers')} }
      await new Promise((r) => setTimeout(r, 700));
    }
    await new Promise((r) => setTimeout(r, 900)); obs.disconnect();
    const out = { frames: ${n}, fetches: window.__spFetch - f0, draws, focusKept: !!chg && document.activeElement === chg };
    ${relayBroadcastJs("{ type: 'active-sessions', sessions: base }", 'app.ws.globalHandlers')}
    return out; })()`;
  const busy = await D.ev(BUSY(12));
  console.log(`  · the busy scene, ${busy && busy.frames} frames in ${busy ? (busy.frames * 0.7).toFixed(1) : '?'} s: history fetches ${busy && busy.fetches}, whole draws ${busy && busy.draws} (today's road: see its RED below)`);
  check(`(1) r10600: the busy scene (${busy && busy.frames} active-sessions frames of three OTHER agents, an accounts and a user-state frame) — NOTHING the window shows moved: 0 history fetches, 0 whole draws, the focus on «更改…» kept`, !!busy && busy.fetches === 0 && busy.draws === 0 && gateOf(busy.focusKept), busy);
  // ── (2) a status of THIS conversation: its rows PATCHED BY THEIR RECORD — the same elements, the focus on a row's ⋯ kept, an open
  // entry's menu kept with its entry on the page; an entry that truly goes (pushed out of the last twenty) closes its menu ──
  const p2 = await D.ev(`(async () => {
    const b = ${SPB}; const rows = () => [...b.querySelectorAll('.session-history-list .session-history-item')];
    const r0 = rows(); const more = r0[1] && r0[1].querySelector('.session-history-more'); if (more) more.focus();
    const it = r0[2]; const q = it.getBoundingClientRect(); it.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 20, clientY: q.top + 4 }));
    const menu0 = document.querySelectorAll('.context-menu').length;
    await ${postStatus('review', '补丁一行')}; await new Promise((r) => setTimeout(r, 1500));
    const r1 = rows();
    return { n0: r0.length, n1: r1.length, kept: r0.filter((x) => x.isConnected).length, focus: !!more && document.activeElement === more, menu0, menu1: document.querySelectorAll('.context-menu').length, menuRow: it.isConnected, top: r1[0] ? r1[0].textContent : null };
  })()`);
  check(`(2) r10600: a status of THIS conversation PATCHES the history by its records — ${p2 && p2.kept}/${p2 && p2.n0} rows the SAME elements, the new entry on top, the focus on a row's ⋯ kept, an entry's open menu kept with its entry on the page`,
    !!p2 && p2.kept === p2.n0 && p2.n1 === p2.n0 + 1 && /补丁一行/.test(String(p2.top)) && gateOf(p2.focus) && p2.menu0 === 1 && p2.menu1 === 1 && gateOf(p2.menuRow), p2);
  const p2b = await D.ev(`(async () => {
    const b = ${SPB}; const rows = () => [...b.querySelectorAll('.session-history-list .session-history-item')];
    document.querySelectorAll('.context-menu').forEach((m) => m.remove()); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // each a status of its OWN words: the store records a status only when it changes (the same words twice write one entry)
    for (let k = rows().length; k < 20; k++) await fetch('/api/session-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: ${SPKEY}, state: 'working', reason: '填满 ' + k }) });
    await new Promise((r) => setTimeout(r, 1500));
    const last = rows()[rows().length - 1]; const q = last.getBoundingClientRect(); last.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 20, clientY: q.top + 4 }));
    const menu0 = document.querySelectorAll('.context-menu').length;
    await ${postStatus('working', '挤出最旧')}; await new Promise((r) => setTimeout(r, 1500));
    return { n: rows().length, menu0, menu1: document.querySelectorAll('.context-menu').length, gone: !last.isConnected, lastWords: last.textContent.slice(0, 60) };
  })()`);
  check('(2) r10600: an entry that truly goes (pushed out of the last twenty) while its menu stands open — the row leaves and THE MENU CLOSES (it never acts on an entry that is gone)', !!p2b && p2b.n === 20 && p2b.menu0 === 1 && p2b.menu1 === 0 && gateOf(p2b.gone), p2b);
  // ── (3) ONE fetch in flight: a burst of three statuses is one fetch after it settles; a refresh that FAILS keeps what was shown and
  // says so where the list stands; the next status's refresh takes the words away ──
  const p3 = await D.ev(`(async () => {
    const b = ${SPB}; const rows = () => [...b.querySelectorAll('.session-history-list .session-history-item')];
    const f0 = window.__spFetch, seen = []; const tap = (m) => { if (m && m.type === 'session-status-updated') seen.push(performance.now()); }; app.ws.onGlobal(tap);
    await Promise.all([${postStatus('working', '一')}, ${postStatus('working', '二')}, ${postStatus('working', '三')}]);
    await new Promise((r) => setTimeout(r, 1800)); app.ws.offGlobal(tap);
    const spread = seen.length > 1 ? Math.round(seen[seen.length - 1] - seen[0]) : 0;
    const burst = window.__spFetch - f0, tops = rows().slice(0, 3).map((x) => x.textContent).join(' | ');
    const realFetch = window.fetch; let failed = 0;
    window.fetch = function (u) { if (String(u).includes('/api/session-status/history') && !failed) { failed++; return Promise.reject(new Error('网络断了')); } return realFetch.apply(this, arguments); };
    const r0 = rows();
    try {
      await ${postStatus('blocked', '读不到')}; await new Promise((r) => setTimeout(r, 1200));
      const warn = b.querySelector('.session-history-list > .usage-warn'), kept = r0.filter((x) => x.isConnected).length, n1 = rows().length;
      await ${postStatus('working', '又读到了')}; await new Promise((r) => setTimeout(r, 1500));
      return { burst, spread, frames: seen.length, tops, failed, kept, n0: r0.length, n1, warn: warn ? warn.textContent : null, warnAfter: !!b.querySelector('.session-history-list > .usage-warn'), top: rows()[0] ? rows()[0].textContent : null };
    } finally { window.fetch = realFetch; }
  })()`);
  check(`(3) r10600: a burst of three statuses of THIS conversation is ONE history fetch after it settles (${p3 && p3.burst} for ${p3 && p3.frames} frames ${p3 && p3.spread} ms apart; frames spread past the 300 ms settle may make two, never one a frame), the three entries on top`,
    !!p3 && p3.frames === 3 && (p3.spread < 250 ? p3.burst === 1 : p3.burst >= 1 && p3.burst <= 2) && ['一', '二', '三'].every((w) => String(p3.tops).includes(w)), p3);
  check('(3) r10600: a refresh that FAILS keeps what was shown (every row the same element, none emptied) and says so above them; the next answered refresh takes the words away and patches both entries in',
    !!p3 && p3.failed === 1 && p3.kept === p3.n0 && p3.n1 === p3.n0 && /网络断了/.test(String(p3.warn)) && gateOf(!p3.warnAfter) && /又读到了/.test(String(p3.top)), p3);
  // ── RED CONTROL (r10600 (1)): TODAY'S ROAD planted on a copy (every settled broadcast a whole draw, every draw a history fetch), served
  // as its own page's bundle — the same busy scene counts today's fetches and draws ──
  {
    const SP_REL = 'src/lib/session-props.js', spSrc = fs.readFileSync(path.join(repo, SP_REL), 'utf8');
    const A1 = 'const draw = due.force || !s || (due.draw && viewSig() !== lastViewSig);', A2 = 'if (!hist.shown && !hist.ctl) fetchHistory();';
    check('control: the two lines the RED swaps back are in the window module exactly once each', spSrc.split(A1).length === 2 && spSrc.split(A2).length === 2);
    const MUT = mutantCopies('task-detail-sprops-today', repo);
    const today = await buildPatchedBundle(MUT, SP_REL, spSrc.replace(A1, 'const draw = due.force || !s || due.draw || due.status || due.jobs;').replace(A2, 'fetchHistory();'), 'today-road');
    for (const row of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 1, label: 'r10600 RED ' })) check(row.name, verdictOf(row.pass), row.detail);
    const R = await newPage(1100, 900, false, { bundle: today });
    const rs = await R.ev(`(async () => { const s = { backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000003', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000003', cwd: ${JSON.stringify(H('work/ir'))}, name: '属性窗口', status: 'live', webuiId: 'sess-props-1', webuiMode: 'chat', startedAt: Date.now() - 3600e3, pid: 4242, auth: { source: 'subscription' } };
      window.__spw = app.openSessionProps(s); for (let i = 0; i < 40 && !document.querySelector('.session-props .session-history-item'); i++) await new Promise((r) => setTimeout(r, 150)); return !!document.querySelector('.session-props .session-history-item'); })()`);
    const red = rs === true ? await R.ev(BUSY(12)) : null;
    console.log(`  · TODAY'S ROAD (the RED, ${R.served()}× the patched bundle served${R.fulfillErr() ? ', a fulfill failed: ' + R.fulfillErr() : ''}): the same busy scene — history fetches ${red && red.fetches}, whole draws ${red && red.draws}`);
    check(`RED CONTROL (r10600 (1)): today's road planted on a copy — the same busy scene makes ${red && red.fetches} history fetches and ${red && red.draws} whole draws`, R.served() >= 1 && !!red && red.fetches >= 6 && red.draws >= 6, { served: R.served(), red });
    try { await send('Target.closeTarget', { targetId: R.target }); } catch { }
  }
  // ── r11337 (a) (lane bl-tests-chrome, 主开发 r11337 / r11438): A WORKING CONVERSATION — the facts its row CARRIES but the window never
  // draws move at each step (todo: several a turn; turn): NOTHING is drawn and nothing fetched. The row the window reads is moved in place
  // (findSession's own object), and each move rides a settle (an active-sessions frame that moves nothing else). RED: the moved tip's
  // signature (the row WHOLE but its turn) on a patched bundle — a whole draw at each step ──
  const WORK = (n) => `(async () => {
    if (!window.__spFetch && window.__spFetch !== 0) { window.__spFetch = 0; const rf = window.fetch; window.fetch = function (u) { if (String(u).includes('/api/session-status/history')) window.__spFetch++; return rf.apply(this, arguments); }; }
    if (!window.__spSteps && window.__spSteps !== 0) { window.__spSteps = 0; const rf2 = window.fetch; window.fetch = function (u) { if (String(u).includes('/api/session-todos')) window.__spSteps++; return rf2.apply(this, arguments); }; }   // r11438: the steps list's own asks
    const b = ${SPB}, row = window.__spRow, base = [...(app.sidebar._webuiSessions || [])];
    ${relayBroadcastJs("{ type: 'active-sessions', sessions: base }", 'app.ws.globalHandlers')}
    await new Promise((r) => setTimeout(r, 900));   // one settle, uncounted: whatever an earlier scene left owed is drawn before the count
    const f0 = window.__spFetch, t0 = window.__spSteps, steps0 = b.querySelector('.session-steps-list'); let draws = 0;
    const obs = new MutationObserver((recs) => { if (recs.some((r) => [...r.removedNodes].some((x) => x.nodeType === 1 && x.classList.contains('task-detail-section')))) draws++; }); obs.observe(b, { childList: true });
    for (let k = 1; k <= ${n}; k++) {
      row.todo = { done: k % 5, total: 5, current: '工作中 第 ' + k + ' 步' }; row.turn = k % 2 ? 'running' : 'idle';
      ${relayBroadcastJs("{ type: 'active-sessions', sessions: base }", 'app.ws.globalHandlers')}
      await new Promise((r) => setTimeout(r, 600));
    }
    await new Promise((r) => setTimeout(r, 900)); obs.disconnect();
    return { steps: ${n}, fetches: window.__spFetch - f0, draws, stepAsks: window.__spSteps - t0, sameSteps: !!steps0 && b.querySelector('.session-steps-list') === steps0 }; })()`;
  const work = await D.ev(WORK(8));
  console.log(`  · a working conversation, ${work && work.steps} steps of its own todo: whole draws ${work && work.draws}, history fetches ${work && work.fetches} (the moved tip's whole-row signature: its RED below)`);
  check(`r11337 (a): A WORKING CONVERSATION — its own row's todo (${work && work.steps} steps) and turn move, facts the window never draws: 0 whole draws, 0 history fetches`, !!work && work.draws === 0 && work.fetches === 0, work);
  check(`r11438: …and its «Agent steps» list FOLLOWS each step ALONE — asked again ${work && work.stepAsks} times for ${work && work.steps} steps, the same list element (no whole draw)`, !!work && work.stepAsks >= work.steps - 1 && gateOf(work.sameSteps), work);
  {
    const SP_REL = 'src/lib/session-props.js', spSrc = fs.readFileSync(path.join(repo, SP_REL), 'utf8');
    const ROW_NOW = "    const row = SIG_FIELDS.map((k) => (s[k] === undefined ? null : s[k]));";
    check('control: the line the RED swaps back (the row by its drawn fields) is in the window module exactly once', spSrc.split(ROW_NOW).length === 2);
    const MUTW = mutantCopies('task-detail-sprops-whole-row', repo);
    const whole = await buildPatchedBundle(MUTW, SP_REL, spSrc.replace(ROW_NOW, '    const { turn: _turn, ...row } = s;'), 'whole-row-sig');
    for (const row of copiesCensus(MUTW.files, MUTW.dir, repo, { minCopies: 1, label: 'r11337 RED ' })) check(row.name, verdictOf(row.pass), row.detail);
    const W = await newPage(1100, 900, false, { bundle: whole });
    const ws0 = await W.ev(`(async () => { const s = { backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000003', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000003', cwd: ${JSON.stringify(H('work/ir'))}, name: '属性窗口', status: 'live', webuiId: 'sess-props-1', webuiMode: 'chat', startedAt: Date.now() - 3600e3, pid: 4242, auth: { source: 'subscription' } };
      window.__spw = app.openSessionProps(s); window.__spRow = s; for (let i = 0; i < 40 && !document.querySelector('.session-props .session-history-item'); i++) await new Promise((r) => setTimeout(r, 150)); await new Promise((r) => setTimeout(r, 1200)); return !!document.querySelector('.session-props .session-history-item'); })()`);
    const red = ws0 === true ? await W.ev(WORK(8)) : null;
    console.log(`  · THE MOVED TIP'S SIGNATURE (the RED, ${W.served()}× the patched bundle served${W.fulfillErr() ? ', a fulfill failed: ' + W.fulfillErr() : ''}): the same working steps — whole draws ${red && red.draws}`);
    check(`RED CONTROL (r11337 (a)): the moved tip's signature (the row whole but its turn) on a patched bundle — the same ${red && red.steps} steps draw the window whole ${red && red.draws} times`, W.served() >= 1 && !!red && red.draws >= 6, { served: W.served(), red });
    try { await send('Target.closeTarget', { targetId: W.target }); } catch { }
    // RED CONTROL (r11438): (a) ALONE — the steps' own road cut on a copy: the same working steps ask the steps list NOTHING (frozen until
    // another draw: worse than the release, the coordinator's word)
    const ROAD = "    else if (s && stepsEl && stepsEl.isConnected && JSON.stringify(s.todo ?? null) !== stepsTodo) { stepsTodo = JSON.stringify(s.todo ?? null); fillSteps(stepsEl, s); }\n";
    check('control: the steps\' road the RED cuts is in the window module exactly once', spSrc.split(ROAD).length === 2);
    const MUTS = mutantCopies('task-detail-sprops-steps-cut', repo);
    const frozen = await buildPatchedBundle(MUTS, SP_REL, spSrc.replace(ROAD, ''), 'steps-road-cut');
    for (const row of copiesCensus(MUTS.files, MUTS.dir, repo, { minCopies: 1, label: 'r11438 RED ' })) check(row.name, verdictOf(row.pass), row.detail);
    const F = await newPage(1100, 900, false, { bundle: frozen });
    const fs0 = await F.ev(`(async () => { const s = { backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000003', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000003', cwd: ${JSON.stringify(H('work/ir'))}, name: '属性窗口', status: 'live', webuiId: 'sess-props-1', webuiMode: 'chat', startedAt: Date.now() - 3600e3, pid: 4242, auth: { source: 'subscription' } };
      window.__spw = app.openSessionProps(s); window.__spRow = s; for (let i = 0; i < 40 && !document.querySelector('.session-props .session-history-item'); i++) await new Promise((r) => setTimeout(r, 150)); await new Promise((r) => setTimeout(r, 1200)); return !!document.querySelector('.session-props .session-history-item'); })()`);
    const red2 = fs0 === true ? await F.ev(WORK(8)) : null;
    console.log(`  · (a) ALONE (the RED, ${F.served()}× the patched bundle served${F.fulfillErr() ? ', a fulfill failed: ' + F.fulfillErr() : ''}): the same working steps — steps asked ${red2 && red2.stepAsks}, whole draws ${red2 && red2.draws}`);
    check(`RED CONTROL (r11438): (a) alone, the steps' road cut on a copy — the same ${red2 && red2.steps} steps ask the «Agent steps» list ${red2 && red2.stepAsks} times (frozen) with ${red2 && red2.draws} whole draws`, F.served() >= 1 && !!red2 && red2.stepAsks === 0 && red2.draws === 0, { served: F.served(), red2 });
    try { await send('Target.closeTarget', { targetId: F.target }); } catch { }
  }
  // ── r11474 (2) (lane bl-accounts' reading): THE LIST'S FIRST ANSWER — a window on an account-bound conversation (antigravity: it lives
  // in its account's own store) opened BEFORE the system conversations list answered says «not yet» under «On resume». The list then
  // answers the poll's own way (no broadcast): the line goes at once (the arrival watch settles the window; the signature moved). RED: a
  // copy without the watch keeps the line ──
  const ARRIVE = `(async () => {
    const sb = app.sidebar, keep = sb._systemSessions;
    // the SCENE holds the sidebar's own poll (its 5 s answer would be the arrival too, at a time the scene does not choose): the list
    // answers only when the scene says; the poll comes back after it
    clearTimeout(sb._pollTimer); sb._poll = () => Promise.resolve();
    try {
      const s = { backend: 'antigravity', sessionId: 'agy-arrive-1', backendSessionId: 'agy-arrive-1', cwd: ${JSON.stringify(H('work/ir'))}, name: '先开的窗口', status: 'stopped', webuiMode: 'chat' };
      sb._systemSessions = undefined;   // before the list's first answer
      const w = app.openSessionProps(s);
      const line = () => !!w && [...w.content.querySelectorAll('.session-detail-value')].some((x) => /它的账号要等列表回应后才能读到|has not answered yet/.test(x.textContent));
      // THE WINDOW QUIET AFTER ITS OPEN: its own jobs and browser-sessions reads land and draw it whole (no signature asked) — the scene
      // waits until 1200 ms pass with no whole draw (bound 10 s), so the list's answer below is the ONLY thing left that can move the line
      const b = w.content.querySelector('.session-props > .task-detail-body');
      let lastDraw = performance.now(), openDraws = 0;
      const obs = new MutationObserver((recs) => { if (recs.some((r) => [...r.removedNodes].some((x) => x.nodeType === 1 && x.classList.contains('task-detail-section')))) { lastDraw = performance.now(); openDraws++; } }); obs.observe(b, { childList: true });
      const q0 = performance.now(); while (performance.now() - lastDraw < 1200 && performance.now() - q0 < 10000) await new Promise((r) => setTimeout(r, 100));
      obs.disconnect();
      const before = line();
      sb._systemSessions = Array.isArray(keep) ? keep : [];   // the list answers: the sidebar poll's own way, no broadcast
      let goneAt = null; const t0 = performance.now();
      for (let i = 0; i < 25 && goneAt === null; i++) { await new Promise((r) => setTimeout(r, 100)); if (!line()) goneAt = Math.round(performance.now() - t0); }
      try { app.wm.closeWindow(w.id); } catch { }
      return { before, goneAt, openDraws, quietAfter: Math.round(performance.now() - q0) };
    } finally { delete sb._poll; try { sb.refresh(); } catch { } }
  })()`;
  const arr = await D.ev(ARRIVE);
  check(`r11474 (2): a window opened BEFORE the system conversations list answered says «not yet» under «On resume» (${arr && arr.before}); the list answers with no broadcast and the line goes at once (${arr && arr.goneAt} ms)`, !!arr && gateOf(arr.before) && arr.goneAt !== null && arr.goneAt <= 1500, arr);
  {
    const SP_REL = 'src/lib/session-props.js', spSrc = fs.readFileSync(path.join(repo, SP_REL), 'utf8');
    const WATCH = "    if (listCold) watchArrival();";
    check('control: the arrival watch the RED cuts is in the window module exactly once', spSrc.split(WATCH).length === 2);
    const MUTA = mutantCopies('task-detail-sprops-arrival', repo);
    const noWatch = await buildPatchedBundle(MUTA, SP_REL, spSrc.replace(WATCH, '    void listCold;'), 'arrival-watch-cut');
    for (const row of copiesCensus(MUTA.files, MUTA.dir, repo, { minCopies: 1, label: 'r11474 RED ' })) check(row.name, verdictOf(row.pass), row.detail);
    const A = await newPage(1100, 900, false, { bundle: noWatch });
    for (let i = 0; i < 40 && !(await A.ev('Array.isArray(app.sidebar && app.sidebar._systemSessions)')); i++) await sleep(150);   // its own first list, then the scene takes it away
    const redA = await A.ev(ARRIVE);
    console.log(`  · NO ARRIVAL WATCH (the RED, ${A.served()}× the patched bundle served${A.fulfillErr() ? ', a fulfill failed: ' + A.fulfillErr() : ''}): the line said ${redA && redA.before}, gone after the list answered: ${redA && redA.goneAt}`);
    check(`RED CONTROL (r11474 (2)): a copy without the arrival watch — the list answers with no broadcast and the «not yet» line STAYS (${redA && redA.goneAt === null ? 'still there after 2.5 s' : 'gone at ' + (redA && redA.goneAt) + ' ms'})`, A.served() >= 1 && !!redA && gateOf(redA.before) && redA.goneAt === null, { served: A.served(), redA });
    try { await send('Target.closeTarget', { targetId: A.target }); } catch { }
  }
  // ════ r10732 (主开发's round of r10600): THE MUST — whatever the draw reads moves the signature. A conversation on a PAIRED machine:
  // the account check's answer held, then landed, then ONE broadcast from elsewhere — the «On resume» options are no longer «检查中…»;
  // a FAILED check is asked again at the next settle. RED: this tip's signature (bd99d9afa's, which names none of the host caches) ════
  const PAIRED_S = `{ backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000071', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000071', cwd: '/srv/paired', name: '配对的机器', status: 'live', webuiId: 'sess-paired-1', webuiMode: 'chat', host: 'h-paired-1', startedAt: Date.now() - 600e3, auth: { source: 'subscription' } }`;
  const PAIRED_LEG = (fail) => `(async () => {
    const HOST = 'h-paired-1', ACCT = 'acct-paired-sub', wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const keepAcc = app._accounts, keepSess = [...(app.sidebar._webuiSessions || [])], rf = window.fetch;
    app._accounts = { ...(keepAcc || {}), accounts: [...((keepAcc && keepAcc.accounts) || []).filter((a) => a.id !== ACCT), { id: ACCT, type: 'subscription', name: '配对订阅', backend: 'claude' }] };
    for (const k of ['_hostAcctWarmState', '_hostAcctWarmAt', '_hostAcctWarmErrAt', '_hostVerdicts', '_hostSubsKnown', '_hostOwnEmailKnown']) if (app[k]) delete app[k][HOST];
    const H = { asked: 0, q: [] };
    window.fetch = function (u) { if (String(u).includes('/api/hosts/' + HOST + '/accounts-status')) { H.asked++; return new Promise((res) => H.q.push(res)); } return rf.apply(this, arguments); };
    const answer = (ok) => { const res = H.q.shift(); if (res) res(new Response(JSON.stringify(ok ? { hostSubs: [ACCT], subscription: { email: 'p@x' }, verdicts: { [ACCT]: { usable: true, how: 'host-held' } } } : { error: '机器没有回答' }), { status: ok ? 200 : 502, headers: { 'content-type': 'application/json' } })); return !!res; };
    const optOf = () => { const w = window.__spwP; const sel = w && [...w.content.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === ACCT)); const o = sel && [...sel.options].find((x) => x.value === ACCT); return o ? { text: o.textContent, disabled: o.disabled } : null; };
    const relayOther = () => { const sessions = [...keepSess, { id: 'busy-agent-9', sessionId: 'busy-agent-9', sessionKey: 'webui:busy-agent-9', backend: 'claude', cwd: '/tmp', name: '别处', status: 'live', mode: 'chat', turn: 'running' }]; ${relayBroadcastJs("{ type: 'active-sessions', sessions }", 'app.ws.globalHandlers')} };
    try {
      window.__spwP = app.openSessionProps(${PAIRED_S});
      for (let i = 0; i < 50 && !optOf(); i++) await wait(100);
      const first = optOf(), asked0 = H.asked;
      // the window's own work at its open (its owned jobs, its browser sessions) lands and draws it WHOLE, reading the caches anew; a
      // paired machine's check answers after that local work in life, so its answer stays held until the window is quiet: the same
      // select for 1200 ms (bound 10 s, said in the result). An answer released before that rides the open's own draw (the first red)
      const selOf = () => { const w = window.__spwP; return (w && [...w.content.querySelectorAll('select')].find((x) => [...x.options].some((o) => o.value === ACCT))) || null; };
      let lastSel = selOf(), still = 0, openDraws = 0; const q0 = Date.now();
      while (still < 1200 && Date.now() - q0 < 10000) { await wait(100); const cur = selOf(); if (cur !== lastSel) { openDraws++; lastSel = cur; still = 0; } else still += 100; }
      const quiet = { quiet: still >= 1200, openDraws, ms: Date.now() - q0 }, held = optOf();
      if (!${fail}) {
        answer(true); await wait(400); const landed = optOf();
        relayOther(); await wait(1000);
        return { first, asked0, quiet, held, landed, after: optOf(), asked: H.asked };
      }
      answer(false); await wait(400); relayOther(); await wait(1000); const failed = optOf();
      app._hostAcctWarmErrAt[HOST] = 0;   // the failed check's 15 s spent (the leg's clock, never the person's)
      relayOther(); await wait(1000); const asked2 = H.asked, retrying = optOf();
      const landed = answer(true); await wait(400); relayOther(); await wait(1000);
      return { first, asked0, quiet, held, failed, asked2, retrying, landed, after: optOf() };
    } finally {
      window.fetch = rf; app._accounts = keepAcc;
      try { app.wm.closeWindow(window.__spwP.id); } catch { }
      ${relayBroadcastJs("{ type: 'active-sessions', sessions: keepSess }", 'app.ws.globalHandlers')}
    }
  })()`;
  const heldOut = (r) => !!r && !!r.quiet && r.quiet.quiet === true && !!r.held && /检查中/.test(r.held.text) && r.held.disabled === true;   // the window quiet, the answer still out
  const mustOk = await D.ev(PAIRED_LEG(false));
  check(`r10732 THE MUST: a conversation on a paired machine — «On resume» drawn «检查中…» while the account check is out (${mustOk && mustOk.first && mustOk.first.text}); its answer lands, ONE broadcast from elsewhere, and the option is usable (${mustOk && mustOk.after && mustOk.after.text})`,
    !!mustOk && !!mustOk.first && /检查中/.test(mustOk.first.text) && mustOk.first.disabled === true && mustOk.asked0 === 1 && heldOut(mustOk) && !!mustOk.after && !/检查中|可用性未知/.test(mustOk.after.text) && mustOk.after.disabled === false, mustOk);
  const mustFail = await D.ev(PAIRED_LEG(true));
  check(`r10732: a FAILED account check is said («${mustFail && mustFail.failed && mustFail.failed.text}»), asked again at the next settle (${mustFail && mustFail.asked2} asks), and its answer lands usable`,
    heldOut(mustFail) && !!mustFail.failed && /可用性未知/.test(mustFail.failed.text) && mustFail.asked2 === 2 && gateOf(mustFail.landed) && !!mustFail.after && mustFail.after.disabled === false && !/检查中|可用性未知/.test(mustFail.after.text), mustFail);
  {
    const SP_REL = 'src/lib/session-props.js', spSrc = fs.readFileSync(path.join(repo, SP_REL), 'utf8');
    const NEW_HEAD = '    const rHost = s.host || null;   // a conversation on a paired machine', CATCH = "    } catch { return `unread ${Date.now()}`; }";
    const OLD_RET = "    try { return JSON.stringify([row, app._accounts?.accounts || [], sidebar.getCustomName(s) || '', sidebar.getSessionConfig?.(s) || {}, groups, (sidebar._getSessionTasks?.(s) || []).map((x) => x.id), (sidebar._getSessionTaskGroups?.(s) || []).map((x) => x.id), !!sidebar._tasksUnread]); } catch { return `unread ${Date.now()}`; }";
    const WARM = '    if (s && s.host) askAccounts(s.host);';
    const i0 = spSrc.indexOf(NEW_HEAD), i1 = spSrc.indexOf(CATCH, i0);
    check('control: the signature this follow wrote and the settle\'s ask are in the window module once each (the RED swaps them back)', i0 > 0 && i1 > i0 && spSrc.split(NEW_HEAD).length === 2 && spSrc.split(WARM).length === 2);
    const MUTM = mutantCopies('task-detail-sprops-must', repo);
    const thisTip = await buildPatchedBundle(MUTM, SP_REL, (spSrc.slice(0, i0) + OLD_RET + spSrc.slice(i1 + CATCH.length)).replace(WARM, ''), 'bd99d9afa-sig');
    for (const row of copiesCensus(MUTM.files, MUTM.dir, repo, { minCopies: 1, label: 'r10732 RED ' })) check(row.name, verdictOf(row.pass), row.detail);
    const RM = await newPage(1100, 900, false, { bundle: thisTip });
    const red = await RM.ev(PAIRED_LEG(false));
    check(`RED CONTROL (r10732): this tip's signature (no host cache in it) on a patched bundle — the window quiet after its open (${red && red.quiet && red.quiet.openDraws} draws of its own), the answer landed and a broadcast came, and the option still says «${red && red.after && red.after.text}»`, RM.served() >= 1 && heldOut(red) && !!red.after && /检查中/.test(red.after.text) && red.after.disabled === true, { served: RM.served(), red });
    try { await send('Target.closeTarget', { targetId: RM.target }); } catch { }
  }
  // ── r10732 R1: THE WINDOW'S WORK ENDS WITH THE WINDOW — a settle pending at the close reads nothing and draws nothing ──
  const r1 = await D.ev(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const w2 = app.openSessionProps({ backend: 'claude', sessionId: 'aaaaaaaa-3333-4000-8000-000000000072', backendSessionId: 'aaaaaaaa-3333-4000-8000-000000000072', cwd: '/srv/r1', name: '关窗', status: 'live', webuiId: 'sess-r1', webuiMode: 'chat', startedAt: Date.now() - 600e3 });
    await wait(1500); const key = w2._sessionPropsKey; let seen = 0; const tap = (m) => { if (m && m.type === 'session-status-updated' && JSON.stringify(m).includes(key)) seen++; }; app.ws.onGlobal(tap);
    await fetch('/api/session-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: key, state: 'working', reason: '关窗前' }) });
    for (let i = 0; i < 40 && !seen; i++) await wait(10);
    const f0 = window.__spFetch; app.wm.closeWindow(w2.id); await wait(1200); app.ws.offGlobal(tap);
    return { seen, fetchesAfterClose: window.__spFetch - f0 };
  })()`);
  check(`r10732 R1: a settle pending when the window closes reads nothing (${r1 && r1.fetchesAfterClose} history fetches after the close; the status's broadcast seen ${r1 && r1.seen}×)`, !!r1 && r1.seen >= 1 && r1.fetchesAfterClose === 0, r1);
  // ── r10732 R2: A BURST THAT NEVER PAUSES STILL SETTLES — frames every 150 ms for 3.6 s, a status of THIS conversation at its start:
  // the history read comes inside the bound (2 s and a settle), never after the burst ends ──
  const r2 = await D.ev(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), keepSess = [...(app.sidebar._webuiSessions || [])];
    let at = 0; const rf = window.fetch, t0 = performance.now();
    window.fetch = function (u) { if (!at && String(u).includes('/api/session-status/history')) at = Math.round(performance.now() - t0); return rf.apply(this, arguments); };
    try {
      await fetch('/api/session-status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sessionKey: ${SPKEY}, state: 'review', reason: '不停的一阵' }) });
      for (let k = 0; k < 24; k++) { const sessions = [...keepSess, { id: 'busy-agent-8', sessionId: 'busy-agent-8', sessionKey: 'webui:busy-agent-8', backend: 'claude', cwd: '/tmp', name: '不停', status: 'live', mode: 'chat', turn: k % 2 ? 'running' : 'idle' }]; ${relayBroadcastJs("{ type: 'active-sessions', sessions }", 'app.ws.globalHandlers')} await wait(150); }
      const burst = Math.round(performance.now() - t0); await wait(800);
      return { at, burst };
    } finally { window.fetch = rf; ${relayBroadcastJs("{ type: 'active-sessions', sessions: keepSess }", 'app.ws.globalHandlers')} }
  })()`);
  check(`r10732 R2: a burst that never pauses (frames every 150 ms for ${r2 && r2.burst} ms) still settles — the history read at ${r2 && r2.at} ms, inside the bound, before the burst ended`, !!r2 && r2.at > 0 && r2.at < 2800 && r2.at < r2.burst, r2);
  // ── r10732 R4: A CLEARED ENTRY IS NEVER HELD — a row with the keyboard on its ⋯ and its menu open, its entry cleared from another
  // device: the words leave the screen at once and the menu closes (it offered a clear of what is cleared) ──
  const r4 = await D.ev(`(async () => {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), b = ${SPB};
    const li = [...b.querySelectorAll('.session-history-list .session-history-item')].find((x) => x._h && x.querySelector('.session-history-more'));
    if (!li) return { formed: false };
    const more = li.querySelector('.session-history-more'); more.focus();
    const q = li.getBoundingClientRect(); li.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: q.left + 20, clientY: q.top + 4 }));
    const menu0 = document.querySelectorAll('.context-menu').length, at = li._h.at;
    const r = await (await fetch('/api/records/clear', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'status', sessionKey: ${SPKEY}, id: String(at) }) })).json().catch(() => null);
    await wait(1500);
    return { formed: true, menu0, cleared: !!(r && r.ok), rowCleared: li.classList.contains('rc-row-cleared'), focusOn: document.activeElement === more || li.contains(document.activeElement), menu1: document.querySelectorAll('.context-menu').length, same: li.isConnected };
  })()`);
  check('r10732 R4: a cleared entry is never held — the row under the keyboard and its open menu shows the cleared words at once, and the menu closes', !!r4 && gateOf(r4.formed) && gateOf(r4.cleared) && r4.menu0 === 1 && gateOf(r4.rowCleared) && r4.menu1 === 0 && gateOf(r4.same), r4);
  // NEGATIVE CONTROL: the same window with the body's class taken off — the 2.369.348 shape — fails the same measures
  const ctl = await D.ev(`(async () => { const b = ${SPB}; b.className = ''; await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const root = window.__spw.content.querySelector('.session-props'); const c = window.__spw.content.getBoundingClientRect();
    b.scrollTop = 400; root.scrollTop = 400; const out = { bodyTop: b.scrollTop, rootTop: root.scrollTop, headL: Math.round(root.querySelector('.task-detail-label').getBoundingClientRect().left - c.left) };
    b.className = 'task-detail-body'; return out; })()`);
  check(`NEGATIVE CONTROL: without the body class (the 2.369.348 shape) nothing scrolls and the first label touches the edge (${JSON.stringify(ctl)})`, !!ctl && ctl.bodyTop === 0 && ctl.rootTop === 0 && ctl.headL < 10, ctl);
  await D.ev(`(app.wm.closeWindow(window.__spw.id), true)`);

  // ════ phone 390 ════
  console.log('── phone 390 (zh) ──');
  const P = await newPage(390, 844, true);
  check('phone: the app is up', !!P.ready);
  await P.ev(`(app.openTaskDetail(${JSON.stringify(ir.id)}), true)`);
  // the desk left its window on 成员 and the layout sync carried it here: open 设置 with a tap
  await until(() => P.ev(`!!(${W(ir.id)})`), 10000);
  const tapTab = await centre(P.ev, IN(ir.id, '.task-detail-tabs .sidebar-subtab[data-tab="settings"]'));
  if (tapTab) { await P.S('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: tapTab.x, y: tapTab.y }] }); await P.S('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  const phone = await until(() => P.ev(`(() => { const w = ${W(ir.id)}; if (!w) return null; const el = w.element.querySelector('.task-detail'); const rows = [...el.querySelectorAll('.ctx-row:not(.ctx-headrow)')]; if (!rows.length) return null;
    const over = [...el.querySelectorAll('.ctx-row, .ctx-cell, .task-detail-preview, .ctx-add-input')].filter((n) => n.getBoundingClientRect().right > innerWidth + 1).length;
    return { narrow: el.classList.contains('narrow'), head: getComputedStyle(el.querySelector('.ctx-headrow')).display, cols: getComputedStyle(rows[0]).gridTemplateColumns.split(' ').length, over, vw: innerWidth }; })()`), 20000);
  check('phone: one card per Context row (the narrow layout, no column header), nothing wider than the viewport', !!phone && gateOf(phone.narrow) && phone.head === 'none' && phone.cols === 2 && phone.over === 0, phone);
  await shot(P.S, 'phone.png');

  // ════ THE STORE HELD UNREAD (lane bl-windows, 主开发's MUST 3) ════
  console.log('── the store held unread (zh) ──');
  {
    const TGF = path.join(wt, 'data', 'task-groups.json');
    await D.ev(`(app.openTaskDetail(${JSON.stringify(ir.id)}), true)`);
    const kept = await until(() => { try { const t = fs.readFileSync(path.join(wt, 'data', 'layouts.json'), 'utf8'); return t.includes('openTaskDetail') && t.includes(ir.id); } catch { return false; } }, 20000, 250);
    check('held: the desk\'s saved layout names the IR group\'s window (read from data/layouts.json)', !!kept);
    // the phone has a name typed and not left as the groups go: the box is taken away with it, whatever the browser makes of that
    const typing = await P.ev(`(() => { const el = ${W(ir.id)}.element.querySelector('.task-detail-title'); if (!el) return false; el.focus(); return document.activeElement === el; })()`);
    await P.S('Input.insertText', { text: '…' });
    const good = fs.readFileSync(TGF);
    endHeld(srv.held, 'the hub before its restart');
    await until(() => srv.exitCode !== null || srv.signalCode !== null, 15000, 100);
    fs.writeFileSync(TGF, '{"version":1,"tasks":{"T-');   // bytes that do not parse: a torn write
    srv = bootServer();
    const up2 = await until(async () => { if (srv.exitCode !== null) return 'dead'; await fetch(`http://127.0.0.1:${PORT}/api/home`); return 'up'; }, 120000, 250);
    check('held: the server starts over the damaged file', up2 === 'up', srvLog.join('').slice(-800));
    const list = await api('GET', '/api/tasks');
    const made = await fetch(`http://127.0.0.1:${PORT}/api/tasks`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'x' }) });
    const madeBody = await made.json().catch(() => ({}));
    check('held: the list says `unread` (damaged, the file named) with no groups; a create answers 503 TASK_GROUPS_UNREAD; the bytes are untouched', gateOf(Array.isArray(list.tasks)) && list.tasks.length === 0 && !!list.unread && list.unread.damaged === true && list.unread.file === 'task-groups.json' && made.status === 503 && madeBody.code === 'TASK_GROUPS_UNREAD' && fs.readFileSync(TGF, 'utf8') === '{"version":1,"tasks":{"T-', { unread: list.unread, status: made.status, code: madeBody.code });
    const HOLD = zhSays('Task Groups cannot be read right now — this window stays and fills in when they read again'), NOTHING = zhSays('Task Groups cannot be read right now — nothing was recorded. For you says why and what to do.');
    const winText = (P) => P.ev(`(() => { const w = ${W(ir.id)}; return w ? w.element.textContent : null; })()`);
    // the RECONNECT road: the open window stays, its body says the hold
    const stayed = await until(async () => { const held = await D.ev('!!(app.sidebar._tasksUnread && app.sidebar._tasksLoaded === false)'); const t = await winText(D); return held === true && typeof t === 'string' && t.includes(HOLD) ? t : null; }, 30000, 300);
    check('held · reconnect: the mirror is HELD (not loaded-and-empty) and the open Task Group window STAYS, saying the hold', !!stayed, await winText(D));
    // the RESTORE road: a reload restores the window from the saved layout, with the same words
    await D.S('Page.reload', {});
    const restored = await until(async () => { const t = await winText(D); return typeof t === 'string' && t.includes(HOLD) ? t : null; }, 60000, 300);
    check('held · restore: a reload RESTORES the window from the layout and it says the hold (never closed as «deleted elsewhere»)', !!restored, await winText(D));
    const board = await until(() => D.ev(`(() => { const sb = app.sidebar; sb._tabTouched = true; sb._activeTab = 'tasks'; sb._boardView = 'groups'; sb._updateTabs(); sb._render(); const h = document.querySelector('.task-board-unread'); return h ? { hold: h.textContent, add: !!document.querySelector('.task-board-addrow'), none: document.body.textContent.includes('暂无任务组') } : null; })()`), 15000, 300);
    check('held · board: the Tasks board says the hold where it said no groups, and offers no create / import over it', !!board && board.hold === zhSays('Task Groups cannot be read right now — For you says why') && board.add === false && board.none === false, board);   // «暂无任务组» = «No Task Groups yet»
    await D.ev('(window.__toasts = [], true)');
    await D.ev(`(app.openTaskDetail(${JSON.stringify(ir.id)}), true)`);
    await sleep(600);
    const toasts = await D.ev('window.__toastTexts()');
    check('held · open: the person\'s open of the group is not refused «未找到任务组»', gateOf(Array.isArray(toasts)) && !toasts.some((x) => x.includes('未找到任务组')), toasts);
    await shot(D.S, 'desk-held.png');
    // the phone was not loaded again: its tabs and its foot stand beside the hold, and a person can press both
    const phoneHeld = await until(async () => { const t = await winText(P); return typeof t === 'string' && t.includes(HOLD) ? t : null; }, 30000, 300);
    const wasToasts = await P.ev('window.__toasts.length');   // the spy's own list: it only grows
    const pressed = await P.ev(`(() => { const el = ${W(ir.id)}.element, tab = el.querySelector('.task-detail-tabs [data-tab="backlog"]'), foot = el.querySelector('.task-detail-footer .task-detail-btn'); if (!tab || !foot) return null; tab.click(); foot.click(); return true; })()`);
    const refused = await until(() => P.ev(`window.__toasts.slice(${wasToasts}).some((n) => (n.textContent || '').includes(${JSON.stringify(NOTHING)}))`), 10000, 200);
    const marked = await P.ev(`(() => { const on = ${W(ir.id)}.element.querySelector('.task-detail-tabs .active'); return on ? on.dataset.tab : null; })()`);
    check('held · press (phone): a name still typed as the hold came, then a tab and Archive pressed: the window keeps its words, the tab is marked, Archive is refused in words, no page error', !!phoneHeld && typing === true && pressed === true && marked === 'backlog' && refused === true && String(await winText(P)).includes(HOLD) && pageErrors.length === 0, { typing, pressed, marked, refused, errs: pageErrors.slice(0, 2) });
    // the backup door: the good bytes in place ⇒ the read tried again lifts the hold; its broadcast fetches the list again
    fs.writeFileSync(TGF, good);
    const lifted = await until(async () => { const ok = await D.ev(`!!(app.sidebar._tasksLoaded && !app.sidebar._tasksUnread && app.sidebar._taskById(${JSON.stringify(ir.id)}))`); const t = await winText(D); return ok === true && typeof t === 'string' && !t.includes(HOLD) && t.includes('设置') ? true : null; }, 240000, 500);   // the read again runs 30 s after the hold, then 60 s, 120 s later (store-read retryDelay): bound to the third try
    check('held · lift: the good bytes back ⇒ the hold lifts within the read-again delay, the page fetches again and the window shows its group', !!lifted, await winText(D));
    const opened = await until(() => P.ev(`(() => { const el = ${W(ir.id)}.element, on = el.querySelector('.task-detail-tabs .active'); return !el.textContent.includes(${JSON.stringify(HOLD)}) && !!on && on.dataset.tab === 'backlog' && !!el.querySelector('.task-log'); })()`), 30000, 300);
    check('held · lift (phone): the tab pressed under the hold is the one that opens', opened === true, await winText(P));
  }

  check('no page error on either client', pageErrors.length === 0, pageErrors.slice(0, 3));
} catch (e) {
  failed++; console.error('  ✗ the suite threw: ' + (e && e.stack || e));
} finally {
  if (failed) console.error(srvLog.join('').slice(-1500));
  cleanup();
}
console.log(failed ? `\n${failed} FAILED` : '\nALL PASS');
process.exit(failed ? 1 : 0);
