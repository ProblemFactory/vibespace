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
//   ④ Session Properties' «On resume» on A STATES T as plain text with ONE note under it (r11177 K1: no greyed control, the way on said,
//      «Switch billing…» its door, the pick made before said);   ④b the card's config popover: its Account row the same — no choice;   ⑤ the CARD's own «Resume in Chat» (it passes the saved pick)
//   — the create states T and the hub takes it;   ⑥ a stopped row on the machine's own login: its switcher ticks the CLI-login line;
//   ④c r11205 N1: a conversation whose holder account was REMOVED — the resume's own words in Properties and the popover;
//   ④d r11214 P1: «removed» only once the accounts list has answered with a list (held, not yet answered: no «removed», no select);
//   ⑪ r11328 7 (D11) / r11423 M1: a window whose session object is missing — its SPEC names a paired machine — never takes the local move
//      road, and its restart resumes ON that machine (⑪b: the same for a Claude window: the resume line is every harness's).
//   ⑫ slice 1b (主开发 r11393 (a)): the two storages said BEFORE the press — with the accounts list's fact «other» (planted on the page;
//      the fact itself: test-conversation-move §4) a conversation on the machine's login offers no named account and one on a named
//      account no CLI-login line, ONE plain line (a caption) in their place; the fact NOT READ, or one storage, offers them as before.
//   ⑫b r11633 A6 (iii): the one storage line drawn right under the held note's sentence on its three surfaces — Properties (a fresh window), the
//      card's popover, and the refusal bar (inside ⑨: the same bar drawn again with the fact planted «other»).
//   ⑪c r11565 (2): the MENU half of M1 — a paired machine's stopped window lists its rows by that machine: a pool refused there, and every
//      Antigravity account too, by its own sentence («runs on this machine only»: its sign-in never leaves here, the create refuses it), whatever that
//      machine's verdict says; the verdicts are READ for a harness whose sign-in may be held there (Claude: offered with one, refused without);
//      RED (last): a page built without that rule goes by the verdict for T too, and offers the account whose start is refused.
//      ⑪ / ⑪b judge the REAL create message the page sent (r11565 (3)).
//   ⑩ r11205 N2: the list's poll never waits on a request that does not answer, and an older answer of either kind changes nothing (r11214 P3);
//   ⑦ M's card repaints when its row's `moving` flips;   ⑨ r11177 K1: the refusal bar of a dead window whose holder cannot
//   serve names the holder and the way on, no other-account door;   ⑧ through the sidebar's own merge: another harness's stopped row reads as
//   before (its account null on the page), a stopped Antigravity row keeps its own.
//   ⑬ r11718 U2: the press on an IDLE LIVE conversation — offered (its own confirm words), one request, the page's own tail resumes it where
//      the answer names (its window's id excluded) and says L3's words; one answering refused before any request; not proven: not started.
// PICTURE: VS_UI_SHOTS_DIR/test-agy-move-chrome (the kit's --shots) else the scratch root: agy-move-confirm-and-unfinished-row.png
// Heavy: a server + Chrome. Run: node scripts/test-agy-move-chrome.mjs   (SKIPs without chrome)
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { freePorts, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, withoutVendorKeys, anchored } from './scratch.mjs';   // §113: the scratch import first
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { startChrome } from './cdp-page-target.mjs';   // the browser door (test-architecture §47h)
import { loadPage } from './cdp-page-load.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // ⑪c's RED: a changed client built as the product builds its own
import { checker } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r11444): THE ONE SCRUB of the Chrome this suite starts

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
const A = 'a0e1a000-0000-4000-8000-0000000000aa', M = 'e0e1e000-0000-4000-8000-0000000000ee', Q = 'c0e1c000-0000-4000-8000-0000000000cc', G = 'd0e1d000-0000-4000-8000-0000000000dd', GONE = 'agy-ffffffffffff';
const cwdOf = (k) => { const d = path.join(WORK, k); fs.mkdirSync(d, { recursive: true }); return d; };
{
  const ix = new DatabaseSync(path.join(storeOf(S.dir), 'conversation_summaries.db'));
  ix.exec("CREATE TABLE IF NOT EXISTS `conversation_summaries` (`conversation_id` text,`title` text NOT NULL DEFAULT \"\",`preview` text NOT NULL DEFAULT \"\",`step_count` integer NOT NULL DEFAULT 0,`last_modified_time` datetime NOT NULL,`workspace_uris` text NOT NULL,`status` text NOT NULL DEFAULT \"\",`parent_conversation_id` text NOT NULL DEFAULT \"\",`nesting_depth` integer NOT NULL DEFAULT 0,`last_user_input_time` datetime NOT NULL,PRIMARY KEY (`conversation_id`))");
  const ins = ix.prepare('INSERT INTO conversation_summaries (conversation_id, title, last_modified_time, workspace_uris, parent_conversation_id, nesting_depth, last_user_input_time) VALUES (?,?,?,?,?,?,?)');
  // 主开发 r13393, THE DAYS FROM THIS RUN's OWN CLOCK — never a written day. The Sessions tab draws a stopped row whose start (this
  // index's last_modified_time, src/agy-discover.js) is older than seven days under History, drawn closed (src/lib/sidebar-workbench.js
  // RECENT_MS): the written «2026-12-10 0n:00» crossed it on 2026-12-17 and every leg that acts on a card read red. In agy's own
  // spelling, an hour apart in the order the written days had (A the oldest, four hours before now).
  const dayOf = (hoursAgo) => new Date(Date.now() - hoursAgo * 3600e3).toISOString().replace('T', ' ').replace(/\.(\d{3})Z$/, '.$1000000+00:00');
  const days = [];
  let n = 0;
  for (const [id, title] of [[A, 'Kiln glaze notes'], [M, 'Pottery shop plan'], [Q, 'Glaze firing log'], [G, 'Clay supplier list']]) {
    const db = new DatabaseSync(path.join(storeOf(S.dir), 'conversations', id + '.db')); db.exec('CREATE TABLE stand_in (k TEXT)'); db.close();
    fs.mkdirSync(path.join(storeOf(S.dir), 'brain', id, '.system_generated', 'logs'), { recursive: true });
    const day = dayOf(5 - ++n); days.push(day);
    ins.run(id, title, day, JSON.stringify(['file://' + cwdOf(id.slice(0, 1))]), '', 0, day);
    const sock = `cw-${n}-179600000000${n}`;
    fs.writeFileSync(path.join(META, sock + '.json.stopped'), JSON.stringify({ webuiSessionId: `sess-${n}-179600000000${n}`, backend: 'antigravity', backendSessionId: id, accountId: S.id, name: title, nameExplicit: true, cwd: cwdOf(id.slice(0, 1)), mode: 'chat', status: 'stopped', stoppedAt: Date.now() - n * 60000, stopReason: 'ended', endedBy: { kind: 'person', actorId: null, name: null } }));
  }
  ix.close();
  console.log(`· the index rows' days, from this run's clock (four to one hour ago): ${days.join(' · ')}`);
  fs.writeFileSync(path.join(DATA, 'conversation-holders.json'), JSON.stringify({ v: 1, rows: { [`antigravity:${M}`]: { holder: S.id, from: S.id, to: GONE, state: 'moving', wrapper: null, cli: null, at: Date.now(), landedAt: null, said: 'planted by the suite: its target is gone' },
    // r11205 N1: G was moved to an account that was REMOVED since — its record names the gone account (the product keeps this state on purpose)
    [`antigravity:${G}`]: { holder: GONE, from: S.id, to: GONE, state: 'held', wrapper: null, cli: null, at: Date.now() - 60000, landedAt: Date.now() - 50000, said: null } } }));
}

// ── the hub and the page ──
const STUB = path.join(ROOT, 'bin', 'agy'); fs.mkdirSync(path.dirname(STUB), { recursive: true }); fs.writeFileSync(STUB, '#!/bin/sh\nexit 0\n', { mode: 0o755 });   // a stand-in: nothing in this scene starts agy
const hub = startHub({ root: ROOT, tree: WT, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME, VS_NO_REAL_CLI: '1', ANTIGRAVITY_CMD: STUB, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_AGENTD_ROOT: path.join(ROOT, 'agentd') } });
if (!(await hub.ready())) { console.error(`✗ the hub did not come ready\n${hub.log().slice(-3000)}`); process.exit(1); }
// 主开发 r11444 (B-1279's form, as the train's other Chrome suites start theirs): THE CHROME THROUGH THE ONE SCRUB — keeper-record-ends
// driverEnv over the vendor-key scrub: the run's root, its OWN temp and runtime folders (the scrub's second law), the session names dropped;
// its HOME under the run's root, as before
const RUN_TMP = path.join(ROOT, 'chrome-tmp'), RUN_XDG = path.join(ROOT, 'chrome-xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const chromeEnv = driverEnv(withoutVendorKeys({ ...process.env }), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG, home: CHROME_HOME });
const { child: chrome, target } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,900', `--user-data-dir=${path.join(ROOT, 'chrome-profile')}`, 'about:blank'], { wait: 'page', suite: 'test-agy-move-chrome', env: chromeEnv });   // the browser door (§47h); its HOME in the root (hub-boot's rule nine)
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

console.log('④ r11158 / r11177 K1: Session Properties on A — «On resume» STATES T as plain text, ONE note under it (no hover), «Switch billing…» is its door, the earlier pick S is said');
ok((await evalJs(`(window.app.sidebar.getSessionConfig('antigravity:${A}') || {}).account`)) === S.id, 'A carries a saved pick of the OLD account S (set before the move)');
await evalJs(`(() => { const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(A)}); window.app.openSessionProps(row); return true; })()`);
const NOTE_A = 'Its files are under this account, so it resumes there. To resume it on another account, move it first with Switch billing….', PICK_S = 'The account picked for it before, “Move S (old) (subscription)”, is not used: its files are not there.';
const noteOf = (root) => `(() => { const el = ${root}.querySelector('[data-held-by]'); const note = [...${root}.querySelectorAll('[data-held-why]')].pop(); if (!el || !note) return el ? { tag: el.tagName, text: (el.textContent || '').trim(), note: null } : null;
  const r = el.closest('.session-detail-row, .session-config-row'); const lines = [...note.children].map((x) => (x.textContent || '').trim()); const door = note.querySelector('.held-account-door');
  return { tag: el.tagName, text: (el.textContent || '').trim(), heldBy: el.dataset.heldBy, drawn: el.getClientRects().length > 0, selects: r ? r.querySelectorAll('select').length : -1, greyed: r ? [...r.querySelectorAll('select, input, button')].filter((x) => x.disabled).length : -1,
    lines, noteDrawn: note.getClientRects().length > 0, tips: note.querySelectorAll('[title], [data-tip]').length, door: door ? { text: door.textContent, drawn: door.getClientRects().length > 0 } : null }; })()`;
const held = await until(() => evalJs(noteOf('document')).then((x) => (x && x.note !== null ? x : null)).catch(() => null), 10000, 200);
ok(!!held && held.tag !== 'SELECT' && held.heldBy === T.id && held.text.includes('Move T (new)') && held.drawn && held.selects === 0 && held.greyed === 0, 'Properties\' «On resume» STATES T as plain text — no select, nothing greyed (RED at 6943bf63f: a disabled select with its reason in a tooltip; at b1e772fd0: the saved pick S, a choice)', held || await evalJs(`[...document.querySelectorAll('select.session-config-select')].map((x) => [x.value, x.disabled])`).catch((e) => e.message));
ok(!!held && held.noteDrawn && held.tips === 0 && held.lines[0] === NOTE_A && !!held.door && held.door.drawn && held.door.text === 'Switch billing…', '…its ONE note stands under it, drawn with no hover, and its words «Switch billing…» are a door', held);
ok(!!held && held.lines[1] === PICK_S, '…and the pick made for it before (S) is SAID, never dropped in silence', held);
const opened4 = await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); const d = [...document.querySelectorAll('[data-held-why] .held-account-door')].pop(); if (!d) return false; d.click(); return true; })()`);
const menu4 = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()) : null; })()`).catch(() => null), 5000, 100);
ok(opened4 === true && !!menu4 && menu4.some((x) => /Move S \(old\)/.test(x)), '…and that door opens the billing switcher on this conversation (one call)', { opened4, menu4 });
await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);
ok((await evalJs(`(window.app.sidebar.getSessionConfig('antigravity:${A}') || {}).account`)) === S.id, '…and the saved pick S is KEPT (a draw never writes; it is used only where the row names no account)');

console.log('④b r11177 K1: the CARD\'s config popover on A — its Account row is no choice: T in plain words, the same note, the same door');
await evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card')].find((c) => (c.textContent || '').includes('Kiln glaze notes')); const b = card && card.querySelector('.session-expand-btn'); if (b && !card.classList.contains('expanded')) b.click(); return !!b; })()`);
const gear = await until(() => evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card.expanded')].find((c) => (c.textContent || '').includes('Kiln glaze notes')); const g = card && [...card.querySelectorAll('button')].find((b) => b.title === 'Session parameters'); if (!g) return false; g.click(); return true; })()`).catch(() => false), 10000, 200);
const pop = await until(() => evalJs(`(() => { const p = document.querySelector('.session-config-popover'); if (!p) return null; const rows = [...p.querySelectorAll('.session-config-row')]; const acct = rows.find((r) => (r.querySelector('.session-config-label') || {}).textContent === 'Account'); return { acctSelect: acct ? acct.querySelectorAll('select').length : -1, held: ${noteOf('p')} }; })()`).catch(() => null), 10000, 200);
ok(!!gear && !!pop && pop.acctSelect === 0 && !!pop.held && pop.held.heldBy === T.id && pop.held.text.includes('Move T (new)'), 'the popover\'s Account row STATES T — no select to pick another (RED at 6943bf63f: an enabled select; a pick of S then Resume started on T without a word)', { gear, pop });
ok(!!pop && !!pop.held && pop.held.noteDrawn && pop.held.lines[0] === NOTE_A && pop.held.lines[1] === PICK_S && !!pop.held.door && pop.held.door.text === 'Switch billing…', '…the same ONE note under it: the way on, a door, and the pick made before said', pop && pop.held);
const opened4b = await evalJs(`(() => { const d = document.querySelector('.session-config-popover [data-held-why] .held-account-door'); if (!d) return false; d.click(); return true; })()`);
const menu4b = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? { items: [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()), popover: !!document.querySelector('.session-config-popover') } : null; })()`).catch(() => null), 5000, 100);
ok(opened4b === true && !!menu4b && menu4b.items.some((x) => /Move S \(old\)/.test(x)) && menu4b.popover === false, '…its door closes the popover and opens the billing switcher', { opened4b, menu4b });
await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);

console.log('④c r11205 N1: a conversation whose holder account was REMOVED — Properties and the card\'s popover say so in the resume\'s own words: no select, no raw id, no door');
const REMOVED = 'The account this conversation lived in was removed — the conversation stays in that account’s own store, so no other account can resume it.';
await evalJs(`(() => { const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(G)}); if (row) window.app.openSessionProps(row); return !!row; })()`);
const gone = await until(() => evalJs(`(() => { const el = document.querySelector('[data-held-by=${JSON.stringify(GONE)}]'); if (!el) return null; const r = el.closest('.session-detail-row');
  return { text: (el.textContent || '').trim(), tag: el.tagName, drawn: el.getClientRects().length > 0, selects: r ? r.querySelectorAll('select').length : -1, doors: [...document.querySelectorAll('[data-held-why=${JSON.stringify(GONE)}]')].length, idShown: (r ? r.textContent : '').includes(${JSON.stringify(GONE)}) }; })()`).catch(() => null), 10000, 200);
ok(!!gone && gone.tag !== 'SELECT' && gone.text === REMOVED && gone.drawn === true && gone.selects === 0 && gone.doors === 0 && gone.idShown === false, 'Properties on G (its holder removed): the resume\'s own words as text — no select, no raw id, no door that leads nowhere (RED at c309019c3: an ENABLED select, a pick never used)', gone);
await evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card')].find((c) => (c.textContent || '').includes('Clay supplier list')); const b = card && card.querySelector('.session-expand-btn'); if (b && !card.classList.contains('expanded')) b.click(); return !!b; })()`);
const gearG = await until(() => evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card.expanded')].find((c) => (c.textContent || '').includes('Clay supplier list')); const g = card && [...card.querySelectorAll('button')].find((b) => b.title === 'Session parameters'); if (!g) return false; g.click(); return true; })()`).catch(() => false), 10000, 200);
const popG = await until(() => evalJs(`(() => { const p = document.querySelector('.session-config-popover'); if (!p) return null; const rows = [...p.querySelectorAll('.session-config-row')]; const acct = rows.find((r) => (r.querySelector('.session-config-label') || {}).textContent === 'Account'); if (!acct) return null;
  const val = acct.querySelector('.session-config-held'); return { selects: acct.querySelectorAll('select').length, text: ((val || {}).textContent || '').trim(), drawn: !!val && val.getClientRects().length > 0, idShown: p.textContent.includes(${JSON.stringify(GONE)}), notes: p.querySelectorAll('[data-held-why]').length }; })()`).catch(() => null), 10000, 200);
ok(!!gearG && !!popG && popG.selects === 0 && popG.text === REMOVED && popG.drawn === true && popG.idShown === false && popG.notes === 0, '…and the card\'s popover the same: the removed account in the resume\'s own words, never its raw id nor «it resumes there» (RED at c309019c3: the raw id and a sentence that was untrue)', { gearG, popG });
await evalJs(`(() => { document.querySelectorAll('.session-config-popover').forEach((p) => p.remove()); return true; })()`);

console.log('④d r11214 P1: «removed» is said ONLY once the accounts list has answered with a list — never while it is held, nor before it has answered');
for (const [what, conv, title, state] of [['held', Q, 'Glaze firing log', `{ accounts: [], held: { code: 'accounts_unread' }, answered: true }`], ['not yet answered', M, 'Pottery shop plan', `{ accounts: [], held: null, answered: false }`]]) {
  const seen = await evalJs(`(async () => { const app = window.app, was = app._accounts; app._accounts = { ...was, ...${state} };
    try {
      const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(conv)}); if (!row) return { row: 'absent' };
      app.openSessionProps(row);
      for (let i = 0; i < 50; i++) {
        const el = [...document.querySelectorAll('[data-held-by]')].find((x) => x.dataset.heldBy === row.accountId && x.closest('.session-detail-row') && (x.textContent || '').trim());
        if (el) { const r = el.closest('.session-detail-row'); return { text: (el.textContent || '').trim(), drawn: el.getClientRects().length > 0, selects: r.querySelectorAll('select').length, gone: el.dataset.heldGone === '1' }; }
        await new Promise((res) => setTimeout(res, 100));
      }
      return { selects: [...document.querySelectorAll('select.session-config-select')].length, none: true };
    } finally { app._accounts = was; } })()`).catch((e) => ({ error: e.message }));
  ok(!!seen && seen.text && seen.text !== REMOVED && seen.gone === false && seen.drawn === true && seen.selects === 0, `P1: the accounts list ${what} — Properties on «${title}» (its account exists) says NO «removed» and draws no select, its line as text (RED at bd4f29a52: «removed» for an account that exists)`, seen);
}

console.log('⑩ r11205 N2: the list\'s poll never waits on a request that does not answer; an older answer arriving last paints nothing');
const n2 = await evalJs(`(async () => { const sb = window.app.sidebar, real = window.fetch; let release = null, held = false;
  window.fetch = (u, o) => { if (!held && String(u).startsWith('/api/sessions')) { held = true; return new Promise((res) => { release = res; }); } return real(u, o); };
  try {
    const o0 = sb._systemSessions;
    const p1 = sb.refresh();                         // its request never answers (until it is released below)
    const p2 = sb.refresh();                         // a newer poll (the tick, a tab's return and a refresh each start one)
    const done2 = await Promise.race([p2.then(() => true), new Promise((r) => setTimeout(() => r(false), 8000))]);
    const o1 = sb._systemSessions;
    if (release) release(new Response(JSON.stringify({ sessions: [] }), { status: 200, headers: { 'content-type': 'application/json' } }));   // the OLDER answer arrives last: an empty list
    const done1 = await Promise.race([p1.then(() => true), new Promise((r) => setTimeout(() => r(false), 8000))]);
    return { done2, painted: o1 !== o0 && Array.isArray(o1) && o1.length > 0, done1, kept: sb._systemSessions === o1 && Array.isArray(o1) && o1.length > 0, n: (sb._systemSessions || []).length };
  } finally { window.fetch = real; } })()`);
ok(!!n2 && n2.done2 === true && n2.painted === true, 'a poll whose request never answers holds nothing up: a newer poll starts and paints (RED at c309019c3: the one-at-a-time lock made every later poll wait on it)', n2);
ok(!!n2 && n2.done1 === true && n2.kept === true, '…and the older answer arriving last paints NOTHING (the list stays the newer one: an older answer never paints over a newer one)', n2);
const n3 = await evalJs(`(async () => { const sb = window.app.sidebar, real = window.fetch; let release = null, held = false;
  window.fetch = (u, o) => { if (!held && String(u).startsWith('/api/sessions')) { held = true; return new Promise((res) => { release = res; }); } return real(u, o); };
  try {
    const p1 = sb.refresh();
    await Promise.race([sb.refresh(), new Promise((r) => setTimeout(r, 8000))]);   // a newer poll paints
    const fails0 = sb._pollFails || 0, err0 = sb._pollError || '';
    if (release) release(new Response(JSON.stringify({ error: 'an older poll failed' }), { status: 500, headers: { 'content-type': 'application/json' } }));   // its FAILURE arrives last
    await Promise.race([p1, new Promise((r) => setTimeout(r, 8000))]);
    return { fails0, fails1: sb._pollFails || 0, err0, err1: sb._pollError || '' };
  } finally { window.fetch = real; } })()`);
ok(!!n3 && n3.fails1 === n3.fails0 && n3.err1 === n3.err0, 'r11214 P3: an older poll\'s FAILURE arriving after a newer poll painted counts NOTHING (no fail, no error: the stale line is never drawn over a fresh list) — RED at bd4f29a52', n3);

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
    sb.setSessionConfig('antigravity:' + ${JSON.stringify(X)}, { account: ${JSON.stringify(S.id)} });   // r11177 K7: an OLD saved pick of a named account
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
ok(asked === true && ticked.length === 1 && ticked[0] === menuRows[0] && !/Move [ST]/.test(ticked[0]), 'the switcher ticks ONE line, the CLI-login one (the machine\'s login), though an old saved pick names S — the holder IS the tick (RED at b1e772fd0: nothing ticked; at 6943bf63f: the saved pick S ticked, r11177 K7)', { asked, menuRows });
await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);

console.log('⑫ slice 1b (主开发 r11393 (a)): the two storages said BEFORE the press — the switcher offers no move it would refuse, ONE line in its place');
const APART = "This machine's own login keeps its files on other storage than VibeSpace's accounts, so conversations are not moved between them here.";
const cliRow = String((menuRows || [])[0] || '').replace(/^✓\s*/, '');
const switcherOf = async (id, holder, storage) => {
  const asked2 = await evalJs(`(() => { const sb = window.app.sidebar, sys = sb._systemSessions, acc = window.app._accounts, was = acc.homeStorage;
    try {
      acc.homeStorage = ${JSON.stringify(storage)};   // THE WIRING PLANTS THE READING (the fact itself: test-conversation-move §4)
      sb._systemSessions = [...(sys || []), { backend: 'antigravity', backendSessionId: ${JSON.stringify(id)}, sessionId: ${JSON.stringify(id)}, status: 'stopped', accountId: ${JSON.stringify(holder)}, name: 'storage leg', cwd: '/tmp' }];
      sb._merge();
      const row = sb._allSessions.find((r) => r.backendSessionId === ${JSON.stringify(id)});
      if (!row) return 'no row';
      window.app.showBillingSwitcher(row, { x: 420, y: 260 });
      return true;
    } finally { sb._systemSessions = sys; sb._merge(); acc.homeStorage = was; } })()`);
  const got = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? { rows: [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()), caps: [...m.querySelectorAll('.context-menu-caption')].map((x) => x.textContent.trim()) } : null; })()`).catch(() => null), 5000, 100);
  await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);
  return { asked: asked2, rows: (got && got.rows) || [], caps: (got && got.caps) || [] };
};
{
  const m1 = await switcherOf('b0e1b000-0000-4000-8000-0000000000c1', 'subscription', { antigravity: 'other' });
  ok(m1.asked === true && cliRow && m1.rows.some((x) => x.replace(/^✓\s*/, '') === cliRow) && !m1.rows.some((x) => /Move [ST]/.test(x)) && m1.caps.filter((c) => c === APART).length === 1,
    '⑫ OTHER storage, a conversation on the machine\'s login: no named account offered, the CLI-login line kept, and ONE plain line says why (a caption, not a control)', m1);
  const m2 = await switcherOf('b0e1b000-0000-4000-8000-0000000000c2', S.id, { antigravity: 'other' });
  ok(m2.asked === true && !m2.rows.some((x) => x.replace(/^✓\s*/, '') === cliRow) && m2.rows.some((x) => /Move T/.test(x)) && m2.caps.filter((c) => c === APART).length === 1,
    '⑫ OTHER storage, a conversation on a named account: no CLI-login line offered, the other named account kept, the SAME one line', m2);
  const m3 = await switcherOf('b0e1b000-0000-4000-8000-0000000000c3', 'subscription', {});
  ok(m3.asked === true && m3.rows.some((x) => /Move S/.test(x)) && m3.rows.some((x) => /Move T/.test(x)) && !m3.caps.includes(APART),
    '⑫ the fact NOT READ: the menu as before — the targets offered (the judge refuses by name at a press), no storage line on a guess', m3);
  const m4 = await switcherOf('b0e1b000-0000-4000-8000-0000000000c4', 'subscription', { antigravity: 'same' });
  ok(m4.asked === true && m4.rows.some((x) => /Move T/.test(x)) && !m4.caps.includes(APART), '⑫ ONE storage: the targets offered, no storage line', m4);
}
console.log('⑫b r11633 A6 (iii): the one storage line drawn under the held note — Session Properties and the card\'s popover (the bar: ⑨)');
{
  // a FRESH Properties window (every one open is closed first: an open window keeps its last draw), the fact planted «other» on the page
  await evalJs(`(() => { for (const w of [...window.app.wm.windows.values()]) if (w._sessionPropsKey) window.app.wm.closeWindow(w.id); window.__hsWas = window.app._accounts.homeStorage; window.app._accounts.homeStorage = { antigravity: 'other' };
    const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(A)}); if (row) window.app.openSessionProps(row); return !!row; })()`);
  const props = await until(() => evalJs(noteOf('document')).then((x) => (x && Array.isArray(x.lines) && x.lines.includes(APART) ? x : null)).catch(() => null), 10000, 200);
  ok(!!props && props.noteDrawn && props.lines[1] === APART, '⑫b Properties: a conversation ON A NAMED ACCOUNT draws the one storage line right under its held note\'s sentence (before the earlier pick\'s line) (RED at 0650eca15: no such line)', props);
  await evalJs(`(() => { for (const w of [...window.app.wm.windows.values()]) if (w._sessionPropsKey) window.app.wm.closeWindow(w.id); document.querySelectorAll('.session-config-popover').forEach((p) => p.remove()); return true; })()`);
  await evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card')].find((c) => (c.textContent || '').includes('Kiln glaze notes')); const b = card && card.querySelector('.session-expand-btn'); if (b && !card.classList.contains('expanded')) b.click(); return !!b; })()`);
  const gear12 = await until(() => evalJs(`(() => { const card = [...document.querySelectorAll('.session-item-card.expanded')].find((c) => (c.textContent || '').includes('Kiln glaze notes')); const g = card && [...card.querySelectorAll('button')].find((b) => b.title === 'Session parameters'); if (!g) return false; g.click(); return true; })()`).catch(() => false), 10000, 200);
  const pop12 = await until(() => evalJs(`(() => { const p = document.querySelector('.session-config-popover'); if (!p) return null; return ${noteOf('p')}; })()`).then((x) => (x && Array.isArray(x.lines) ? x : null)).catch(() => null), 10000, 200);
  ok(!!gear12 && !!pop12 && pop12.noteDrawn && pop12.lines[1] === APART, '⑫b the card\'s popover: the same held note, the same one line right under its sentence', pop12);
  await evalJs(`(() => { document.querySelectorAll('.session-config-popover').forEach((p) => p.remove()); window.app._accounts.homeStorage = window.__hsWas; return true; })()`);
}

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
console.log('⑨ r11177 K1: the refusal bar of a dead window whose holder cannot serve — it names the holder and the way on (Switch billing is its door), no other-account choice');
await evalJs(`(() => { const a = (window.app._accounts.accounts || []).find((x) => x.id === ${JSON.stringify(S.id)}); window.__sWas = JSON.stringify(a); Object.assign(a, { loggedIn: false, loginState: { state: 'logged-out' }, facts: { state: 'read' }, oat: null }); return true; })()`);
await evalJs(`(() => { const row = ${rowsOf}.find((r) => r.backendSessionId === ${JSON.stringify(Q)}); window.app.viewSession(${JSON.stringify(Q)}, row ? row.cwd : '', 'Glaze firing log', { backend: 'antigravity', backendSessionId: ${JSON.stringify(Q)} }); return true; })()`);
const barShown = await until(() => evalJs(`(() => { const hit = [...window.app.sessions.entries()].find(([, v]) => v && typeof v._showAccountRefusalBar === 'function' && (v._getSessionIds?.() || {}).backendSessionId === ${JSON.stringify(Q)}); if (!hit) return null; const v = hit[1], ids = v._getSessionIds();
  const verdict = window.app._resumeAccountVerdict({ backend: ids.backend, backendSessionId: ids.backendSessionId }); if (!verdict || verdict.ok) return { verdict }; v._showAccountRefusalBar(verdict, ids); return { verdict: { why: verdict.why, held: verdict.held, to: (verdict.doors.find((d) => d.kind === 'switch') || { to: [] }).to.length } }; })()`).catch((e) => ({ error: e.message })), 15000, 300);
const barNote = await until(() => evalJs(`(() => { const bar = [...document.querySelectorAll('.chat-account-bar')].pop(); if (!bar) return null; const note = bar.querySelector('[data-held-why]'); const door = note && note.querySelector('.held-account-door');
  return { note: note ? [...note.children].map((x) => (x.textContent || '').trim()) : null, drawn: note ? note.getClientRects().length > 0 : false, door: door ? door.textContent : null, switchDoor: !!bar.querySelector('.chat-account-switch'), none: (bar.querySelector('.chat-account-none') || {}).textContent || null }; })()`).catch(() => null), 10000, 200);
ok(!!barShown && barShown.verdict && barShown.verdict.held === true && barShown.verdict.why === 'wiped' && !!barNote && barNote.drawn && barNote.switchDoor === false
  && !!barNote.note && barNote.note[0] === 'Its files are under “Move S (old)”, so it resumes only there. To resume it on another account, move it first with Switch billing….' && barNote.door === 'Switch billing…',
  'the bar of a conversation that lives under S, S signed out: no other-account door, ONE note naming S and the way on, «Switch billing…» its door (RED at 6943bf63f: «no other account can run it», the way on unsaid)', { barShown, barNote });
// r11633 A6 (iii): the SAME bar drawn again with the storage fact planted «other» — the one storage line stands last under its note
const barApart = await evalJs(`(() => { const acc = window.app._accounts, was = acc.homeStorage; acc.homeStorage = { antigravity: 'other' };
  try { const hit = [...window.app.sessions.entries()].find(([, v]) => v && typeof v._showAccountRefusalBar === 'function' && (v._getSessionIds?.() || {}).backendSessionId === ${JSON.stringify(Q)}); if (!hit) return null;
    const v = hit[1], ids = v._getSessionIds(); const verdict = window.app._resumeAccountVerdict({ backend: ids.backend, backendSessionId: ids.backendSessionId }); if (!verdict || verdict.ok) return { verdict: !!verdict };
    v._showAccountRefusalBar(verdict, ids); const bar = [...document.querySelectorAll('.chat-account-bar')].pop(); const note = bar && bar.querySelector('[data-held-why]');
    return { lines: note ? [...note.children].map((x) => (x.textContent || '').trim()) : null, drawn: note ? note.getClientRects().length > 0 : false }; } finally { acc.homeStorage = was; } })()`).catch((e) => ({ error: e.message }));
ok(!!barApart && barApart.drawn && Array.isArray(barApart.lines) && barApart.lines[1] === APART, '⑫b the refusal bar: with the fact «other», the one storage line stands right under its held note\'s sentence (RED at 0650eca15)', barApart);
const opened9 = await evalJs(`(() => { const d = [...document.querySelectorAll('.chat-account-bar [data-held-why] .held-account-door')].pop(); if (!d) return false; d.click(); return true; })()`);
const menu9 = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? [...m.querySelectorAll('.context-menu-item')].map((x) => x.textContent.trim()) : null; })()`).catch(() => null), 5000, 100);
ok(opened9 === true && !!menu9 && menu9.some((x) => /Move T \(new\)/.test(x)), '…and that door opens the billing switcher on this conversation', { opened9, menu9 });
await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); const all = window.app._accounts.accounts || []; const i = all.findIndex((x) => x.id === ${JSON.stringify(S.id)}); if (i >= 0 && window.__sWas) all[i] = JSON.parse(window.__sWas); return true; })()`);
// r11423 M1: the switcher reads a window's machine ONCE and every road out uses it. A paired machine's stopped window (its session object
// missing, its SPEC naming the machine): the switch never takes the local move road, and its RESTART resumes ON THAT MACHINE. Each
// conversation here has a saved pick and NO row, so the CLI-login line is not ticked and its press always reaches the switch (a ticked
// row's press is a no-op: the vacuous form red control T1 caught)
const PAIRED = 'f00dface-0000-4000-8000-0000000000ff', PAIRED_C = 'f00dface-0000-4000-8000-0000000000cc';
const restartOn = async (backend, id, login) => {
  const w = await evalJs(`(() => { const win = window.app.wm.createWindow({ title: 'A paired machine stopped conversation', type: 'chat', openSpec: { backend: ${JSON.stringify(backend)}, backendSessionId: ${JSON.stringify(id)}, hostId: 'h-paired-1', cwd: '/' } }); window.app.sidebar.setSessionConfig(${JSON.stringify(backend)} + ':' + ${JSON.stringify(id)}, { account: ${JSON.stringify(T.id)} }); window.__movePosts = []; window.__resumes = []; const f = window.fetch; window.__fetchWas = f; window.fetch = (u, o) => { try { if (String(u).includes('/api/accounts/conversation-move')) window.__movePosts.push(String(u)); } catch { } return f(u, o); }; window.__resumeWas = window.app.resumeSession; window.app.resumeSession = (...args) => { window.__resumes.push({ id: args[0], hostId: (args[3] || {}).hostId || null, backend: (args[3] || {}).backend || null }); return window.__resumeWas.apply(window.app, args); };   /* r11565 (3): the REAL resume runs — the leg judges its create message */ window.app.showBillingSwitcher(win.id, { x: 420, y: 260 }); return win.id; })()`);
  const pressed = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; if (!m) return null; const els = [...m.querySelectorAll('*')].filter((e) => (e.textContent || '').trim().startsWith(${JSON.stringify(login)})); const el = els[els.length - 1]; if (!el) return null; el.click(); return true; })()`).catch(() => null), 10000, 200);
  const moveConfirm = await until(() => evalJs(`document.body.innerText.includes('Move this conversation to')`).catch(() => false), 1500, 100);
  const restart = await until(() => evalJs(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && x.textContent.trim() === 'Switch & restart'); const el = b[b.length - 1]; if (!el) return null; el.click(); return true; })()`).catch(() => null), 10000, 200);
  const resumed = await until(() => evalJs('window.__resumes.length ? window.__resumes[0] : null').catch(() => null), 10000, 100);
  // r11565 (3): THE REAL CREATE MESSAGE the page sent for it (the socket's own frames), never the stand-in's argument
  const created = await until(() => evalJs(`(window.__sent || []).find((m) => m && m.type === 'create' && (m.resumeId === ${JSON.stringify(id)} || m.backendSessionId === ${JSON.stringify(id)})) || null`).catch(() => null), 15000, 200);
  const posts = await evalJs('window.__movePosts.length');
  const seen = resumed ? null : await evalJs(`({ menus: [...document.querySelectorAll('.context-menu')].map((m) => (m.textContent || '').slice(0, 300)), buttons: [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => x.textContent.trim()).slice(0, 12) })`).catch((e) => e.message);
  // it closes what it opened: the window, the menu, the saved pick, the fetch and resume stand-ins
  await evalJs(`(() => { if (window.__fetchWas) window.fetch = window.__fetchWas; if (window.__resumeWas) window.app.resumeSession = window.__resumeWas; document.querySelectorAll('.context-menu').forEach((m) => m.remove()); try { window.app.sidebar.setSessionConfig(${JSON.stringify(backend)} + ':' + ${JSON.stringify(id)}, {}); } catch { } try { window.app.wm.closeWindow?.(${JSON.stringify(w)}); } catch { } return true; })()`);
  return { w, pressed, moveConfirm, restart, resumed, created: created && { type: created.type, hostId: created.hostId || null, backend: created.backend || null, resumeId: created.resumeId || null }, posts, seen };
};
console.log('⑪ r11328 7 (D11) / r11423 M1: a paired machine\'s stopped Antigravity window — never the local move road; its restart resumes ON that machine');
const p11 = await restartOn('antigravity', PAIRED, 'Google login');
ok(!!p11.w && !!p11.pressed && !p11.moveConfirm && p11.posts === 0 && !!p11.restart && !!p11.created && p11.created.hostId === 'h-paired-1' && p11.created.backend === 'antigravity', '…the switch takes no move road (no move confirm, no post), and «Switch & restart» resumes ON the paired machine — the REAL create message names h-paired-1 (r11565 (3)) (RED at eed3569cf: no machine, a CLI on THIS machine; at f77cefb81: the move\'s confirm)', p11);
console.log('⑪b r11423 M1: the same one reading cures the same press for another harness (Claude): its restart resumes on the paired machine');
const p11b = await restartOn('claude', PAIRED_C, 'CLI login');
ok(!!p11b.w && !!p11b.pressed && !!p11b.restart && !!p11b.created && p11b.created.hostId === 'h-paired-1' && p11b.created.backend === 'claude', '…a paired machine\'s stopped Claude window: «Switch & restart» resumes on h-paired-1 too — its REAL create message (r11565 (3)) (RED at eed3569cf: no machine — the resume line was every harness\'s)', p11b);
console.log('⑪c r11565 (2): the MENU half of M1 — a paired machine\'s stopped window lists its rows by THAT machine: a pool refused there, and an account that runs on this machine only, whatever the machine\'s verdict');
const awayMenu = (() => {
  const POOL = { id: 'agy-pool-c11', name: 'Pool C', type: 'pooled', pooled: true, backend: 'antigravity', loggedIn: true, current: null, currentName: null };
  const CLAUDE = { id: 'cl-c11', name: 'Claude C', type: 'subscription', backend: 'claude', loggedIn: true };
  const menuOn = async (verdicts, backend) => {
    const w = await evalJs(`(() => { const acc = window.app._accounts; window.__accWas = acc.accounts; acc.accounts = [...(acc.accounts || []), ${JSON.stringify(POOL)}, ${JSON.stringify(CLAUDE)}];
      window.__hvWas = window.app._hostVerdicts; window.app._hostVerdicts = { ...(window.app._hostVerdicts || {}), 'h-paired-1': ${JSON.stringify(verdicts)} };
      const win = window.app.wm.createWindow({ title: 'A paired machine stopped conversation (menu)', type: 'chat', openSpec: { backend: ${JSON.stringify(backend)}, backendSessionId: ${JSON.stringify('f00dface-0000-4000-8000-0000000000c1')}, hostId: 'h-paired-1', cwd: '/' } });
      window.app.showBillingSwitcher(win.id, { x: 420, y: 260 }); return win.id; })()`);
    const rows = await until(() => evalJs(`(() => { const all = document.querySelectorAll('.context-menu'), m = all[all.length - 1]; return m && m.getClientRects().length ? [...m.querySelectorAll('.context-menu-item')].map((x) => ({ text: x.textContent.trim(), off: x.classList.contains('context-menu-off'), why: (x.querySelector('.door-why') || {}).textContent || '' })) : null; })()`).catch(() => null), 5000, 100);
    await evalJs(`(() => { document.querySelectorAll('.context-menu').forEach((m) => m.remove()); const acc = window.app._accounts; if (window.__accWas) acc.accounts = window.__accWas; window.app._hostVerdicts = window.__hvWas; try { window.app.wm.closeWindow?.(${JSON.stringify(w)}); } catch { } return true; })()`);
    return rows || [];
  };
  const rowOf = (rows, re) => rows.find((r) => re.test(r.text)) || null;
  return async (verdicts, backend = 'antigravity') => { const m = await menuOn(verdicts, backend); return { pool: rowOf(m, /Pool C/), t: rowOf(m, /Move T/), s: rowOf(m, /Move S/), c: rowOf(m, /Claude C/) }; };
})();
const HELD_THERE = { [T.id]: { usable: true, how: 'host-held' } };   // that machine's verdict for T: it holds T's own login (S has none)
const hereOnlyRow = (row, name) => !!row && row.off && row.why === `“${name}” runs on this machine only. On another machine, pick that machine’s own login.`;
{
  const { pool, t: t1, s: s1 } = await awayMenu(HELD_THERE);
  ok(!!pool && pool.off && /Pooled accounts/.test(pool.why), '⑪c a pooled account is REFUSED on the paired machine\'s window, its words said (RED at eed3569cf: the spec\'s machine unread, the pool offered as on this machine)', { pool });
  ok(hereOnlyRow(t1, T.name) && hereOnlyRow(s1, S.name), '⑪c an account that runs on this machine only is REFUSED on the paired machine\'s window by its own sentence: T, though that machine\'s verdict says it holds it, and S, with none there', { t1, s1 });
  const { t: t2, s: s2 } = await awayMenu({});
  ok(hereOnlyRow(t2, T.name) && hereOnlyRow(s2, S.name), '⑪c CONTROL: the same menu with the machine\'s verdict for T taken away — nothing changes, both refused by the same sentence', { t2, s2 });
  const { c: c1 } = await awayMenu({ 'cl-c11': { usable: true, how: 'host-held' } }, 'claude'), { c: c2 } = await awayMenu({}, 'claude');
  ok(!!c1 && !c1.off && !!c2 && c2.off, '⑪c the machine\'s VERDICTS are read where a sign-in may be held there: a Claude account it holds is offered on its stopped window, and without that verdict refused', { c1, c2 });
}
console.log('⑬ r11718 U2: THE PRESS ON AN IDLE LIVE CONVERSATION — the switcher offers it, refuses one answering, and THE PAGE\'s own tail starts it where the answer names');
{
  // a LIVE local Antigravity row (the card path: the row object), the move's answer PLANTED (the judge itself: test-conversation-move §7),
  // the restart RECORDED and never run — no program starts (L6). Each press closes what it opened
  const LIVE = 'feedface-0000-4000-8000-0000000000d1';
  const liveRow = (turn) => ({ backend: 'antigravity', backendSessionId: LIVE, sessionId: LIVE, webuiId: 'w-live-13', accountId: S.id, turn, cwd: '/', name: 'Live A13', webuiMode: 'chat' });
  const pressOn = async (row, answer, { confirm = true, started = null } = {}) => {
    await evalJs(`(() => { window.__movePosts = []; window.__resumes = []; const f = window.fetch; window.__fetchWas13 = f;
      window.fetch = (u, o) => { if (String(u).includes('/api/accounts/conversation-move')) { try { window.__movePosts.push(JSON.parse((o && o.body) || '{}')); } catch { window.__movePosts.push({}); } return Promise.resolve(new Response(JSON.stringify(${JSON.stringify(answer)}), { status: 200, headers: { 'Content-Type': 'application/json' } })); } return f(u, o); };
      window.__resumeWas13 = window.app.resumeSession; window.app.resumeSession = (...args) => { window.__resumes.push({ id: args[0], opts: args[3] || {}, tail: typeof (args[3] || {}).onCreateResult === 'function' }); return undefined; };   /* the tail's own answer read IN the page (a function never crosses the wire) */
      window.app.showBillingSwitcher(${JSON.stringify(row)}, { x: 420, y: 260 }); return true; })()`);
    const item = await until(() => evalJs(`(() => { const els = [...document.querySelectorAll('.context-menu *')].filter((e) => e.children.length === 0 && /Move T \\(new\\)/.test(e.textContent || '') && e.offsetParent !== null); const el = els[els.length - 1]; if (!el) return false; (el.closest('.context-menu-item') || el).click(); return true; })()`).catch(() => false), 5000, 100);
    const words = confirm ? await until(() => evalJs(`document.body.innerText.includes('It is stopped, its files move to that account, and it starts again there. Nothing is sent to it.')`).catch(() => false), 5000, 100) : false;
    const pressed = confirm && words ? await evalJs(`(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent !== null && x.textContent.trim() === 'Move'); const el = b[b.length - 1]; if (!el) return false; el.click(); return true; })()`) : false;
    if (pressed) await until(() => evalJs('window.__movePosts.length > 0').catch(() => false), 5000, 100);
    const resumed = pressed && answer.restartOn ? await until(() => evalJs('window.__resumes.length ? window.__resumes[0] : null').catch(() => null), 5000, 100) : null;
    // the tail's own answer: the create landed (true) or was refused (false) — its words follow
    if (resumed && started !== null) await evalJs(`(() => { const r = window.__resumes[0]; if (r && r.opts && typeof r.opts.onCreateResult === 'function') r.opts.onCreateResult(${started ? 'true' : 'false'}, {}); return true; })()`);
    const posts = await evalJs('window.__movePosts.slice()');
    await evalJs(`(() => { if (window.__fetchWas13) window.fetch = window.__fetchWas13; if (window.__resumeWas13) window.app.resumeSession = window.__resumeWas13; document.querySelectorAll('.context-menu').forEach((m) => m.remove()); return true; })()`);
    return { item, words, pressed, posts, resumed: resumed && { id: resumed.id, accountId: resumed.opts.accountId || null, excludeWebuiId: resumed.opts.excludeWebuiId || null, backend: resumed.opts.backend || null, tail: resumed.tail === true } };
  };
  const toastSays = (text) => until(() => evalJs(`document.body.innerText.includes(${JSON.stringify(text)})`).catch(() => false), 8000, 100);
  // (a) an IDLE live conversation: its own confirm words; the press posts ONCE; the answer names T, so the page's own tail resumes it there
  // (this window's live id excluded, nothing sent), and the create landing says «Now on …»
  const a = await pressOn(liveRow('idle'), { ok: true, code: 'moved', live: true, restartOn: T.id, from: S.id, to: T.id, row: 'held', parts: [{ key: 'Now on {to}.', params: { to: 'Live T13' } }], said: 'Now on Live T13.' }, { started: true });
  ok(!!a.item && a.words === true && a.pressed === true && a.posts.length === 1 && a.posts[0].id === LIVE && a.posts[0].to === T.id,
    '⑬ (a) an idle LIVE Antigravity conversation is OFFERED the move: its confirm says it is stopped, moved and started again, nothing sent; one press, one request (RED at 19e75d0bd: «It is running — stop it, then move it…», nothing offered)', a);
  ok(!!a.resumed && a.resumed.id === LIVE && a.resumed.accountId === T.id && a.resumed.excludeWebuiId === 'w-live-13' && a.resumed.backend === 'antigravity' && a.resumed.tail === true && (await toastSays('Now on Live T13.')) === true,
    '⑬ (a) the answer names T: THE PAGE\'s own switch-and-restart tail resumes it ON T (its ended window\'s id excluded), and the start landing says «Now on …»', a.resumed);
  // (b) one ANSWERING now: refused by name before any request — no confirm, no post
  const b = await pressOn(liveRow('running'), { ok: true }, { confirm: false });
  ok(!!b.item && b.posts.length === 0 && (await toastSays('It is answering now — move it when its turn has ended.')) === true,
    '⑬ (b) a live conversation ANSWERING now: «It is answering now — move it when its turn has ended.», no request sent (RED at 19e75d0bd: the old words)', b);
  // (c) not moved, both proven gone: the answer names S — started again where it stands; a start REFUSED says so, and where to resume it
  const c = await pressOn(liveRow('idle'), { ok: false, code: 'target-holds', live: true, restartOn: S.id, from: S.id, to: S.id, row: 'back', parts: [{ key: '{to} already holds files of this conversation.', params: { to: 'Live T13c' } }, { key: 'It stays on {from}.', params: { from: 'Live S13c' } }] }, { started: false });
  ok(!!c.resumed && c.resumed.accountId === S.id && (await toastSays('Live T13c already holds files of this conversation. It stays on Live S13c. It did not start again — resume it there.')) === true,
    '⑬ (c) not moved: its tail starts it again where it stands (S); the start refused, the words say which account holds it and that it does not run', c.resumed);
  // (d) NOT proven gone: no account named — NOT started; the judge's words alone
  const d = await pressOn(liveRow('idle'), { ok: false, code: 'live-not-proven', live: true, restartOn: null, from: S.id, to: S.id, row: 'back', parts: [{ key: 'Its program could not be proven ended, so it was neither moved nor started again. It stays on {from}; resume it there once it has ended.', params: { from: 'Live S13d' } }] });
  ok(d.pressed === true && d.resumed === null && (await evalJs('window.__resumes.length')) === 0 && (await toastSays('Its program could not be proven ended, so it was neither moved nor started again. It stays on Live S13d; resume it there once it has ended.')) === true,
    '⑬ (d) not proven gone: nothing started (no resume), the words say where it stays and what to do', d);
}

console.log('⑪c RED (last: the page is loaded anew): the same menu on a page built WITHOUT the rule «runs on this machine only»');
{
  const RED = path.join(ROOT, 'red-here-only'), LIFECYCLE = 'src/lib/session-lifecycle.js';
  fs.cpSync(path.join(REPO, 'src'), path.join(RED, 'src'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'node_modules'), path.join(RED, 'node_modules'));
  fs.writeFileSync(path.join(RED, LIFECYCLE), anchored(fs.readFileSync(path.join(REPO, LIFECYCLE), 'utf8'), '      if (rHostId && a.hereOnly) return t(', '      if (false) return t(', 'the billing menu without «runs on this machine only»'));
  buildClientBundle({ repo: REPO, root: RED, outFile: path.join(WT, 'public', 'bundle.js') });   // the hub serves it by its own route
  await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
  await loadPage(cdp, `http://127.0.0.1:${PORT}/?c=red`);
  // the new page's own list first: both rows there with the field the rule reads, their sign-in read (a sign-in not read yet refuses nothing)
  const known = await until(() => evalJs(`${JSON.stringify([S.id, T.id])}.every((id) => ((window.app._accounts || {}).accounts || []).some((x) => x.id === id && x.hereOnly === true && x.loggedIn === true && (!x.facts || x.facts.state === 'read')))`).catch(() => false), 30000, 200);
  const held = known ? await awayMenu(HELD_THERE) : {}, none = known ? await awayMenu({}) : {};
  ok(!!known && !!held.t && !held.t.off && !!held.s && held.s.off && !hereOnlyRow(held.s, S.name) && !!none.t && none.t.off && !hereOnlyRow(none.t, T.name),
    '⑪c RED CONTROL: without the rule the menu goes by that machine\'s verdict — T, held there, is OFFERED (its start is refused by the create); without the verdict T, and S, are refused by other words', { known, held, none });
}

sock.close();
hub.stop();
report();
