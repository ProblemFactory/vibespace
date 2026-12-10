#!/usr/bin/env node
// THE MOVE's DOOR ON THE PAGE, PICTURED (row B-4373 step two, slice 1a — 主开发 r11128: «the page's door and «Move not finished» in one Chrome
// leg, with ONE PICTURE for the owner (the confirm, and a row whose move is unfinished)»). A real hub (the release's hub-boot) on a plain copy
// of this tree with its own data folder, a real headless Chrome on its page; STAND-INS ONLY (no agy runs: a move starts nothing).
//   SCENE: two named Antigravity accounts S and T (the release's AccountManager); under S, conversation A (its index row, a kept stopped record
//          naming S) and conversation M whose move to an account that is gone stands unfinished (its «moving» row planted on disk — the start's
//          recovery cannot settle it: its target's folder is not there).
//   ① the sidebar draws M's row with ONE plain line, «Move not finished»;
//   ② the card's billing switcher on A (the page's own showBillingSwitcher, the sidebar card's road) offers T; its press opens THE MOVE's
//      confirm «Move this conversation to “…”?» — PICTURED with M's row beside it (one picture);
//   ③ the confirm pressed: the page's toast says «Now on …», A's files stand under T and its row names T.
//   r11158 (the sidebar line's class hunt — each leg RED at b1e772fd0): A carries a saved pick of the OLD account S, set before the move;
//   ④ Session Properties' «On resume» on A states T and is not a choice;   ⑤ the CARD's own «Resume in Chat» (it passes the saved pick)
//   — the create states T and the hub takes it;   ⑥ a stopped row on the machine's own login: its switcher ticks the CLI-login line;
//   ⑦ M's card repaints when its row's `moving` flips;   ⑧ through the sidebar's own merge: another harness's stopped row reads as
//   before (its account null on the page), a stopped Antigravity row keeps its own.
// PICTURE: VS_UI_SHOTS_DIR/test-agy-move-chrome (the kit's --shots) else the scratch root: agy-move-confirm-and-unfinished-row.png
// Heavy: a server + Chrome. Run: node scripts/test-agy-move-chrome.mjs   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';   // §113: the scratch import first
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const { ok, report } = checker();
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome'); process.exit(0); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 150) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 >= ms) return null; await sleep(step); } };
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const ROOT = mintRoot('agy-move-chrome');
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-agy-move-chrome') : path.join(ROOT, 'png');
fs.mkdirSync(SHOTS, { recursive: true });
const WT = path.join(ROOT, 't'), HOME = path.join(ROOT, 'home'), WORK = path.join(ROOT, 'work'), CHROME_HOME = path.join(ROOT, 'chrome-home');
for (const d of [path.join(WT, 'data'), WORK, CHROME_HOME, ...['.claude/projects', '.claude/sessions', '.config', '.vibespace'].map((x) => path.join(HOME, x))]) fs.mkdirSync(d, { recursive: true });
for (const f of ['src', 'public', 'server.js', 'package.json']) execFileSync('cp', ['-r', path.join(REPO, f), path.join(WT, f)]);
execFileSync('cp', ['-r', path.join(REPO, 'data', 'bin'), path.join(WT, 'data', 'bin')]);
fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(WT, 'node_modules'));
const DATA = path.join(WT, 'data'), META = path.join(DATA, 'session-meta');
fs.mkdirSync(META, { recursive: true });

// ── the two named accounts ──
const H8 = require(path.join(REPO, 'src/harnesses/antigravity.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const prev = process.env.HOME; process.env.HOME = HOME;
const am = new AccountManager({ dataDir: DATA });
const mk = (name) => { const x = am.createHomeSubscription('antigravity', { name }); fs.mkdirSync(path.dirname(path.join(x.dir, H8.TOKEN_REL)), { recursive: true }); fs.writeFileSync(path.join(x.dir, H8.TOKEN_REL), 'STAND-IN-LOGIN', { mode: 0o600 }); am.finalizeHomeSubscription(x.id); return { id: x.id, dir: x.dir, name }; };
const S = mk('Move S (old)'), T = mk('Move T (new)');
process.env.HOME = prev;
await until(() => { try { const ids = JSON.parse(fs.readFileSync(path.join(DATA, 'accounts.json'), 'utf8')).accounts.map((x) => x.id); return ids.includes(S.id) && ids.includes(T.id); } catch { return false; } }, 15000);
const storeOf = (root) => path.join(root, '.gemini', 'antigravity-cli');
for (const x of [S, T]) for (const d of ['conversations', 'brain']) fs.mkdirSync(path.join(storeOf(x.dir), d), { recursive: true });

// ── A (to be moved) and M (its move unfinished, its target gone) under S ──
const A = 'a0e1a000-0000-4000-8000-0000000000aa', M = 'e0e1e000-0000-4000-8000-0000000000ee', GONE = 'agy-ffffffffffff';
const cwdOf = (k) => { const d = path.join(WORK, k); fs.mkdirSync(d, { recursive: true }); return d; };
{
  const ix = new DatabaseSync(path.join(storeOf(S.dir), 'conversation_summaries.db'));
  ix.exec("CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))");
  const ins = ix.prepare('INSERT INTO conversation_summaries (conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?)');
  let n = 0;
  for (const [id, title] of [[A, 'Kiln glaze notes'], [M, 'Pottery shop plan']]) {
    const db = new DatabaseSync(path.join(storeOf(S.dir), 'conversations', id + '.db')); db.exec('CREATE TABLE stand_in (k TEXT)'); db.close();
    fs.mkdirSync(path.join(storeOf(S.dir), 'brain', id, '.system_generated', 'logs'), { recursive: true });
    ins.run(id, title, `2026-12-10 0${++n}:00:00.000000000+00:00`, JSON.stringify(['file://' + cwdOf(id.slice(0, 1))]), '', 0, `2026-12-10 0${n}:00:00.000000000+00:00`);
    const sock = `cw-${n}-179600000000${n}`;
    fs.writeFileSync(path.join(META, sock + '.json.stopped'), JSON.stringify({ webuiSessionId: `sess-${n}-179600000000${n}`, backend: 'antigravity', backendSessionId: id, accountId: S.id, name: title, nameExplicit: true, cwd: cwdOf(id.slice(0, 1)), mode: 'chat', status: 'stopped', stoppedAt: Date.now() - n * 60000, stopReason: 'ended', endedBy: { kind: 'person', actorId: null, name: null } }));
  }
  ix.close();
  fs.writeFileSync(path.join(DATA, 'conversation-holders.json'), JSON.stringify({ v: 1, rows: { [`antigravity:${M}`]: { holder: S.id, from: S.id, to: GONE, state: 'moving', wrapper: null, cli: null, at: Date.now(), landedAt: null, said: 'planted by the suite: its target is gone' } } }));
}

// ── the hub and the page ──
const STUB = path.join(ROOT, 'bin', 'agy'); fs.mkdirSync(path.dirname(STUB), { recursive: true }); fs.writeFileSync(STUB, '#!/bin/sh\nexit 0\n', { mode: 0o755 });   // a stand-in: nothing in this scene starts agy
const hub = startHub({ root: ROOT, tree: WT, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VS_NO_REAL_CLI: '1', ANTIGRAVITY_CMD: STUB, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_AGENTD_ROOT: path.join(ROOT, 'agentd') } });
if (!(await hub.ready())) { console.error(`✗ the hub did not come ready\n${hub.log().slice(-3000)}`); process.exit(1); }
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,900', `--user-data-dir=${path.join(ROOT, 'chrome-profile')}`, 'about:blank'], { wait: 'page', suite: 'test-agy-move-chrome', env: { ...process.env, HOME: CHROME_HOME } });   // the browser door (§47h); its HOME in the root (hub-boot's rule nine)
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });
const WebSocket = require('ws');
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map();
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
const ready = await until(() => evalJs('!!(window.app && window.app.sidebar && window.app.ready)').catch(() => false), 60000, 250);
const settled = ready ? await evalJs('Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 60000))])').catch(() => false) : false;
const splashGone = await until(() => evalJs(`(() => { const s = document.getElementById('loading-screen'); return !s || !s.isConnected || getComputedStyle(s).display === 'none' || Number(getComputedStyle(s).opacity) === 0; })()`).catch(() => false), 30000, 200);
ok(!!ready && settled === true && !!splashGone, 'the page is up and READY (app.ready resolved, the loading screen gone) before anything is pressed or pictured', { ready, settled, splashGone });
const rowsOf = `(window.app.sidebar._allSessions || []).filter((r) => r.backend === 'antigravity')`;
const listed = await until(() => evalJs(`${rowsOf}.some((r) => r.backendSessionId === ${JSON.stringify(M)} && r.moving === true) && ${rowsOf}.some((r) => r.backendSessionId === ${JSON.stringify(A)})`).catch(() => false), 60000, 500);
ok(!!listed, 'the list carries A, and M with `moving` (the holder record over the rows)', await evalJs(`${rowsOf}.map((r) => [r.backendSessionId.slice(0, 4), r.accountId, r.moving === true])`).catch((e) => e.message));

console.log('① the row whose move is unfinished');
await evalJs('window.app.sidebar.toggle(true); true');   // the sessions list open (as a person sees it), so the picture holds the row
const drawn = await until(() => evalJs(`[...document.querySelectorAll('.session-card-moving')].filter((e) => e.offsetParent !== null).map((e) => e.textContent.trim())`).then((x) => (x.length ? x : null)).catch(() => null), 20000, 300);
ok(!!drawn && drawn.includes('Move not finished'), 'the sidebar draws M\'s row with ONE plain line, «Move not finished» (visible: the list open)', drawn);

// r11158: a SAVED PICK of the old account on A (as the release's billing switcher writes it) — after the move no page door may state it
await evalJs(`window.app.sidebar.setSessionConfig('antigravity:${A}', { ...(window.app.sidebar.getSessionConfig('antigravity:${A}') || {}), account: ${JSON.stringify(S.id)} }); true`);

console.log('② the card\'s billing switcher on A: the move\'s confirm, pictured');
await evalJs(`(() => { const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(A)}); window.app.showBillingSwitcher(row, { x: 420, y: 260 }); return true; })()`);
const item = await until(() => evalJs(`(() => { const els = [...document.querySelectorAll('body *')].filter((e) => e.children.length === 0 && /Move T \\(new\\)/.test(e.textContent || '') && e.offsetParent !== null); const el = els[els.length - 1]; if (!el) return false; (el.closest('[role="menuitem"], li, button, [class*="item"]') || el).click(); return true; })()`).catch(() => false), 10000, 200);
ok(!!item, 'the switcher offers T and its press is taken', item);
const confirmShown = await until(() => evalJs(`document.body.innerText.includes('Move this conversation to “Move T (new)”?')`).catch(() => false), 10000, 200);
ok(!!confirmShown, 'THE MOVE\'s confirm opens: «Move this conversation to “Move T (new)”?», never «Switch billing … restart»', await evalJs(`document.body.innerText.includes('Switch & restart')`).catch(() => null));
await evalJs('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');   // two painted frames: the dialog drawn (no timer)
const shot = await cdp('Page.captureScreenshot', { format: 'png' });
const PIC = path.join(SHOTS, 'agy-move-confirm-and-unfinished-row.png');
fs.writeFileSync(PIC, Buffer.from(shot.data, 'base64'));
ok(fs.statSync(PIC).size > 10000 && (await evalJs(`document.body.innerText.includes('Move not finished')`)) === true, `ONE PICTURE for the owner: the confirm and M's «Move not finished» row in one frame — ${PIC}`, PIC);

console.log('③ the confirm pressed: the move');
const pressed = await evalJs(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && x.textContent.trim() === 'Move'); const el = b[b.length - 1]; if (!el) return false; el.click(); return true; })()`);
ok(pressed === true, 'the confirm\'s «Move» pressed');
const toast = await until(() => evalJs(`document.body.innerText.includes('Now on Move T (new).')`).catch(() => false), 30000, 200);
ok(!!toast, 'the page says «Now on Move T (new).»');
const moved = await until(() => fs.existsSync(path.join(storeOf(T.dir), 'conversations', A + '.db')) && fs.existsSync(path.join(storeOf(T.dir), 'brain', A)) && !fs.existsSync(path.join(storeOf(S.dir), 'conversations', A + '.db')), 10000);
ok(!!moved, 'A\'s files stand under T, nothing of it under S');
const hubRow = await until(async () => { try { const b = await (await fetch(`http://127.0.0.1:${PORT}/api/sessions?rebuild=1`)).json(); const r = (b.sessions || []).filter((x) => x.backend === 'antigravity' && x.backendSessionId === A); return r.length && r.every((x) => x.accountId === T.id) ? r : null; } catch { return null; } }, 15000, 300);
ok(!!hubRow && hubRow.length === 1, 'the hub\'s own list names T for A, once (the holder record over the old index row)', hubRow);
const rowOnT = await until(() => evalJs(`${rowsOf}.some((r) => r.backendSessionId === ${JSON.stringify(A)} && r.accountId === ${JSON.stringify(T.id)})`).catch(() => false), 15000, 300);
ok(!!rowOnT, 'A\'s row names T at once (the door reads the list again: sidebar.refresh — RED before it: the method did not exist and the row waited for the next tick)', await evalJs(`${rowsOf}.filter((r) => r.backendSessionId === ${JSON.stringify(A)}).map((r) => JSON.stringify(Object.fromEntries(Object.entries(r).filter(([k, v]) => v == null || typeof v !== 'object'))))`).catch((e) => e.message));

console.log('④ r11158: Session Properties on A — «On resume» states T, the account that HOLDS it, and is not a choice');
ok((await evalJs(`(window.app.sidebar.getSessionConfig('antigravity:${A}') || {}).account`)) === S.id, 'A carries a saved pick of the OLD account S (set before the move)');
await evalJs(`(() => { const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(A)}); window.app.openSessionProps(row); return true; })()`);
const held = await until(() => evalJs(`(() => { const el = [...document.querySelectorAll('select.session-config-select')].find((x) => x.dataset.heldBy); return el ? { value: el.value, disabled: el.disabled, heldBy: el.dataset.heldBy } : null; })()`).catch(() => null), 10000, 200);
ok(!!held && held.value === T.id && held.disabled === true, 'Properties\' «On resume» names T and is not a choice (RED at b1e772fd0: it showed the saved pick S, a pick the resume does not use)', held || await evalJs(`[...document.querySelectorAll('select.session-config-select')].map((x) => [x.value, x.disabled])`).catch((e) => e.message));

console.log('⑤ r11158: the CARD\'s own «Resume in Chat» (its menu passes the saved pick S) — the create states T and the hub takes it');
await evalJs(`(() => { window.__sent = []; window.__got = []; const ws = window.app.ws; const orig = ws.send.bind(ws); ws.send = (m) => { try { window.__sent.push(typeof m === 'string' ? JSON.parse(m) : m); } catch { } return orig(m); }; ws.onGlobal((m) => { try { window.__got.push(m); } catch { } }); return true; })()`);
const menuOpen = await evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card')].find((c) => c.offsetParent !== null && (c.textContent || '').includes('Kiln glaze notes')); if (!card) return false; const r = card.getBoundingClientRect(); card.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 20, clientY: r.top + 10 })); return true; })()`);
ok(menuOpen === true, 'A\'s card in the list, its menu opened (a right-click on it)');
const resumeItem = await until(() => evalJs(`(() => { const els = [...document.querySelectorAll('.context-menu .context-menu-item *, .context-menu .context-menu-item')].filter((e) => e.children.length === 0 && (e.textContent || '').trim() === 'Resume in Chat' && e.offsetParent !== null); const el = els[els.length - 1]; if (!el) return false; (el.closest('.context-menu-item') || el).click(); return true; })()`).catch(() => false), 10000, 200);
ok(!!resumeItem, 'its «Resume in Chat» pressed (the card\'s own door: it passes the saved pick)');
const frame = await until(() => evalJs(`(window.__sent || []).find((m) => m && m.type === 'create' && m.resumeId === ${JSON.stringify(A)}) || null`).catch(() => null), 15000, 200);
ok(!!frame && frame.accountId === T.id, 'the card\'s Resume states T, the account that HOLDS it (the row first, whatever pick a door passes) — RED at b1e772fd0: it stated the saved pick S', frame && { accountId: frame.accountId, saved: S.id, holder: T.id });
const answer = await until(() => evalJs(`(window.__got || []).find((m) => m && m.reqId === ${JSON.stringify(frame ? frame.reqId : '')} && (m.type === 'created' || m.type === 'error')) || null`).catch(() => null), 20000, 200);
ok(!!answer && answer.type === 'created', 'the hub takes it (no refusal naming the account that holds it)', answer && { type: answer.type, code: answer.code, message: answer.message });

console.log('⑥ r11158: a stopped Antigravity row on the machine\'s own login — its switcher ticks the CLI-login line');
const X = 'b0e1b000-0000-4000-8000-0000000000bb';
const asked = await evalJs(`(() => { const sb = window.app.sidebar, sys = sb._systemSessions;
  try {
    sb._systemSessions = [...(sys || []), { backend: 'antigravity', backendSessionId: ${JSON.stringify(X)}, sessionId: ${JSON.stringify(X)}, status: 'stopped', accountId: 'subscription', name: 'on the machine login', cwd: '/tmp' }];
    sb._merge();
    const row = sb._allSessions.find((r) => r.backendSessionId === ${JSON.stringify(X)});
    if (!row) return 'no row';
    if (row.accountId !== 'subscription') return 'the row reads ' + row.accountId;
    window.app.showBillingSwitcher(row, { x: 420, y: 260 });
    return true;
  } finally { sb._systemSessions = sys; sb._merge(); } })()`);
// the menu is position: fixed (utils.showContextMenu), so ITS offsetParent is always null — drawn = it has a box; showContextMenu removes any
// earlier one, so the last is the switcher's
const menuRows = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()) : null; })()`).catch(() => null), 5000, 100);
const ticked = (menuRows || []).filter((x) => x.startsWith('✓'));
ok(asked === true && ticked.length === 1 && ticked[0] === menuRows[0] && !/Move [ST]/.test(ticked[0]), 'the switcher ticks ONE line, the CLI-login one (the machine\'s login) — RED at b1e772fd0: nothing was ticked and the CLI-login line offered a move', { asked, menuRows });
await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);

console.log('⑦ r11158: M\'s card repaints when its row\'s `moving` flips (the render gate reads it)');
const flips = await evalJs(`(() => { const sb = window.app.sidebar, seen = () => [...document.querySelectorAll('.session-card-moving')].filter((e) => e.offsetParent !== null).length;
  const r = (sb._systemSessions || []).find((x) => x.backendSessionId === ${JSON.stringify(M)});
  if (!r) return { r: 'absent' };
  const before = seen(); r.moving = false; sb._mergeAndRender(); const after = seen(); r.moving = true; sb._mergeAndRender(); const back = seen();
  return { before, after, back }; })()`);
ok(!!flips && flips.before === 1 && flips.after === 0 && flips.back === 1, 'the line goes when the move is no longer unfinished and comes back when it is — RED at b1e772fd0: the render gate did not read `moving`', flips);

console.log('⑧ r11158: through the sidebar\'s own merge — another harness\'s stopped row reads as before, a stopped Antigravity row keeps its own');
const others = await evalJs(`(() => { const sb = window.app.sidebar; const sys = sb._systemSessions, web = sb._webuiSessions;
  try {
    sb._systemSessions = [
      { backend: 'claude', backendSessionId: 'c1aade00-0000-4000-8000-0000000000c1', sessionId: 'c1aade00-0000-4000-8000-0000000000c1', status: 'stopped', accountId: 'cl-0123456789ab', name: 'another harness', cwd: '/tmp' },
      { backend: 'antigravity', backendSessionId: 'a9e10000-0000-4000-8000-0000000000a9', sessionId: 'a9e10000-0000-4000-8000-0000000000a9', status: 'stopped', accountId: ${JSON.stringify(T.id)}, name: 'bound', cwd: '/tmp' }];
    sb._webuiSessions = []; sb._merge();
    return sb._allSessions.filter((r) => r.name === 'another harness' || r.name === 'bound').map((r) => [r.backend, r.accountId]);
  } finally { sb._systemSessions = sys; sb._webuiSessions = web; sb._merge(); } })()`);
const claudeRow = (others || []).find((x) => x[0] === 'claude'), agyRow = (others || []).find((x) => x[0] === 'antigravity');
ok(!!claudeRow && claudeRow[1] === null && !!agyRow && agyRow[1] === T.id, 'a stopped row of ANOTHER harness reads as before (its account null on the page), a stopped Antigravity row keeps its own', others);
sock.close();
hub.stop();
report();
