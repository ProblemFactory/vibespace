#!/usr/bin/env node
// test-may-use-chrome.mjs — unit «what it may use» (the owner, 2026-11-17: «话说现在似乎没办法根据对话看到它到底有什么channel之类的
// 权限？»), IN A REAL PAGE: a throwaway hub (THE boot helper — scripts/hub-boot.mjs), headless Chrome (raw CDP, no keyring:
// --password-store=basic, the session bus dropped), a LIVE claude conversation behind the real wrapper (a stub CLI), the fake
// channel accounts (VIBESPACE_CHANNELS_FAKE=1). The fast twin is scripts/test-may-use.mjs (the doors, the cost, the route).
//   ① the conversation's card menu has «What it may use…»; it opens Session Properties AT that section (scrolled into view)
//   ② the section in THE OWNER'S ORDER (sessions, channels first among the resources, browser, vault, keys, exits, windows, the
//      sign-in notice's «Always» (Sign-in credentials — B-1bdf unit 1; drawn because this live Claude conversation on the hub's own machine
//      can meet the notice — B-5b8a: a conversation that cannot draws no such card, proved by the fast twin's ㉒), the built-ins last); its Task Group named; an account the group grants ticked and LOCKED, «through Task Group …»
//   ③ the channel tick is the form's own: ticking an account writes THIS conversation's access row (the same PUT the New
//      Session form writes — read back from the hub), unticking takes it back
//   ④ LIVE: a grant changed elsewhere (every agent given a third account, through the API) redraws the section — no reopen
//   ⑤ ITS OWN CONTAINER decides: the form's accordion below 400 px, the cards above — at 280 / 360 / 440 / 900 / 1440 px the
//      section never overflows its window; no greyed control except the locked ticks a Task Group gives
//   ⑥ every name escaped: a Task Group titled with markup is drawn as text
//   ⑦ the route refuses an agent's own session token (human_only) — the real hub, the stub's own vsst_
//   ㉒ B-5b8a: the «Sign-in credentials» card of THIS conversation (it can meet the notice), drawn with its empty words — en, then zh (the
//      page loaded again in zh); pictures may-use-signin-en.png / -zh.png (MU_SHOTS, or the kit's --shots: VS_UI_SHOTS_DIR)
//   ㉔ B-1bdf U3b (lane card-door-in-chat, 主开发 r9458): another store's «Always» (AWS) drawn by its store's name, en and zh, then
//      taken back on the page — the next call naming the file is held again
//   ㉓ B-1bdf unit 2a (lane card-door-in-chat, 主开发 r9179): A PAIRED MACHINE's conversation — its «Sign-in credentials» card by its machine's
//      register receipt (on / «Not on there» / «Not known there»: never drawn as guarded without it) and its sign-in card naming the
//      machine, en and zh. NO PAIRED MACHINE IN THE KIT: the page draws, with its own code, what the REAL src/server/may-use.js answers
//      for a paired session as the dial road leaves it (its host, the register's receipt) and the card the REAL
//      src/server/sign-in-notice.js files for a remote caller into a real For-you store (src/user-todos.js) — both handed to the page
//      through CDP Fetch in place of the hub's own answer for THIS conversation; pictures may-use-signin-paired-{on,off,unknown}-en.png,
//      foryou-signin-paired-en.png and their -zh twins
//   ㉕ row B-96a4 (主开发 r15955, lane bl-fleet): a Task Group that is ARCHIVED still leaves its conversation out — the words under the
//      account's and the browser's row name it and say where it is lifted, and «Who can use it» draws it in its Except list by its name
//      and «(archived)», in en, zh and ja; pictures may-use-archived-{en,zh,ja}.png, browser-who-archived-{en,zh,ja}.png; the account's
//      row, which has no tick, is MEASURED: nothing in it lies on another part,
//      at 900 px and at 480 px (may-use-archived-480-{en,zh,ja}.png)
//   ㉖ row B-fa62 (主开发 r19225, lane bl-fleet): THE HUB OPENED OVER PLAIN HTTP BY A NAME (no secure context): the Vault window has its rows and «What it
//      may use» is drawn, by the reads that go by POST; the GETs of that very page are refused there, and the Vault window handed such an answer is
//      empty; pictures vault-plain-http.png, may-use-plain-http.png
// Heavy (a hub + a browser). Written and READ by the lane; run by the integrator at lining (the train's heavy pre-check).
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, ONBOARDED_SOURCE, vncEnv, withoutVendorKeys, CHROME_QUIET, chromeNames, anchored } from './scratch.mjs';
import { grainBase } from './grain-base.mjs';
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r13965: ㉔'s RED — the release's paint, built as the product builds its own bundle
import { mintRoot, startHub } from './hub-boot.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279, lane bl-windows's slice (主开发 r11578 / r11612): the start's own temp folder
import { zhSays, zhClause } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279, lane bl-windows's slice (主开发 r11578 / r11612): THE START'S OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so the browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-may-use-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const VNC_ENV = await vncEnv();
const [PORT, CDP_PORT] = await freePorts(2);
const BASE = `http://127.0.0.1:${PORT}`, PLAIN_NAME = 'hub.example.test';   // ㉖: the same hub by a name, which this suite's Chrome alone maps to the loopback
const root = mintRoot('may-use-chrome');
const wt = path.join(root, 't'), fakeHome = path.join(root, 'home'), stubDir = path.join(root, 'stub'), CWD = path.join(root, 'cwd'), chromeDir = path.join(root, 'chrome');
const SHOTS = process.env.MU_SHOTS ? path.resolve(process.env.MU_SHOTS) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-may-use-chrome') : '';   // B-5b8a: the kit's --shots (VS_UI_SHOTS_DIR) too
for (const d of [fakeHome, stubDir, CWD, chromeDir, ...(SHOTS ? [SHOTS] : [])]) fs.mkdirSync(d, { recursive: true });
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new TypeError(`check(name, cond): the name is a ${typeof n} — the arguments are swapped`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LIVE_SID = crypto.randomUUID();

// ── the hub: the committed tree + this tree's src / public / data/bin, in the helper's root ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
execSync(`rm -rf ${wt}/data/bin && mkdir -p ${wt}/data && cp -r ${repo}/data/bin ${wt}/data/bin`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const stubPath = path.join(stubDir, 'claude');
fs.writeFileSync(stubPath, `#!${process.execPath}
const fs = require('fs');
const args = process.argv.slice(2);
if (args.includes('--version')) { console.log('2.1.274 (Claude Code) stub'); process.exit(0); }
if (args.includes('--help')) { console.log('Usage: claude [options]'); process.exit(0); }
fs.writeFileSync(${JSON.stringify(stubDir)} + '/env-' + process.pid + '.json', JSON.stringify(process.env));
process.stdout.write(JSON.stringify({ type: 'system', subtype: 'init', session_id: ${JSON.stringify(LIVE_SID)}, model: 'claude-fable-5', cwd: ${JSON.stringify(CWD)}, tools: [], permissionMode: 'default', claude_code_version: '2.1.274' }) + '\\n');
process.stdin.on('data', () => {});
process.stdin.on('end', () => process.exit(0));
`, { mode: 0o755 });
const hub = startHub({ root, tree: wt, port: PORT, env: { ...withoutVendorKeys(process.env), ...VNC_ENV, HOME: fakeHome, CLAUDE_CMD: stubPath, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' } });
const booted = await hub.ready();
check(`the hub answered within the boot budget (${booted ? 'yes' : 'NO'})`, booted);
if (!booted) { console.log(hub.log().slice(-2000)); console.log('FAILED'); process.exit(1); }
// the suite's own Chrome: no keyring (--password-store=basic), no session bus (a locked keyring hangs a headless navigation)
const { DBUS_SESSION_BUS_ADDRESS: _bus, ...chromeEnv } = process.env;
const chrome = spawn(CHROME, [...CHROME_QUIET, chromeNames({ map: { [PLAIN_NAME]: '127.0.0.1' } }), '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--password-store=basic', '--disable-background-timer-throttling', '--window-size=1600,1000', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(chromeEnv, { runnerNames: false, tmp: SCRUB_TMP }) });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the helper leaves a suite's own Chrome alone (it is not rooted by HOME)

// ── raw CDP ──
const WebSocket = require('ws');
let target = null;
for (let i = 0; i < 120 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => sock.on('open', r));
let seq = 0; const pend = new Map();
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); });
const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const until = async (expr, ms = 15000) => { const t0 = Date.now(); let v = null; while (Date.now() - t0 < ms) { try { v = await evalJs(expr); } catch { v = null; } if (v) return v; await sleep(150); } return v; };
const baseOf = (p) => grainBase(async (q) => (await j('GET', q)).json, p);   // row B-708a: a list that gives is saved over the one it was read from
const j = async (method, p, body, headers = {}) => { const r = await fetch(BASE + p, { method, headers: { 'Content-Type': 'application/json', ...headers }, ...(body ? { body: JSON.stringify(body) } : {}) }); let json = null; try { json = await r.json(); } catch { } return { status: r.status, json }; };
const shot = async (name) => { if (!SHOTS) return; const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
// r7695 (the find): the Page domain ENABLED before the seed — a script added to every new document is evaluated only for a Page
// agent that is enabled; this suite never enabled it, so the onboarded mark never landed and every one of its pictures on
// 2.369.429 carried the welcome tour over the page (the product opens the tour only when that mark is missing)
await cdp('Page.enable');
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
await cdp('Page.navigate', { url: `${BASE}/` });
check('the page booted', !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000)));
// THE SEED's WITNESS (r7695): the mark is in the page's own storage BEFORE the app read it, and no welcome tour stands over the
// page — the app's tour check runs at boot (app.js _maybeShowOnboarding); give it its turn, then judge what the page shows
await sleep(600);
const seeded = await evalJs(`(() => { const w = document.getElementById('welcome'); return { mark: localStorage.getItem('vs-onboarded'), tour: !!(w && w.classList.contains('onboarding') && !w.classList.contains('hidden')) }; })()`);
check('the seeded onboarded mark landed before the app read it — no welcome tour over the page (a picture of the tour is no picture of the page)', !!seeded && seeded.mark === '1' && seeded.tour === false, seeded);

console.log('— a LIVE conversation (the stub CLI behind the real wrapper), a Task Group, three fake channel accounts');
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
await new Promise((r) => ws.on('open', r));
const frames = [];
ws.on('message', (d) => { try { frames.push(JSON.parse(String(d))); } catch { } });
ws.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: CWD, reqId: 'mu1' }));
let wid = null;
for (let i = 0; i < 80 && !wid; i++) { const f = frames.find((m) => m && m.type === 'created'); if (f) wid = f.sessionId; else await sleep(250); }
let token = null;
for (let i = 0; i < 80 && !token; i++) { for (const f of fs.readdirSync(stubDir).filter((x) => x.startsWith('env-'))) { try { const e = JSON.parse(fs.readFileSync(path.join(stubDir, f), 'utf8')); if (e.VIBESPACE_SESSION_TOKEN) token = e.VIBESPACE_SESSION_TOKEN; } catch { } } if (!token) await sleep(250); }
const KEY = `claude:${LIVE_SID}`;
const knows = await until(`!!(app.sidebar?._allSessions || []).find((s) => s.webuiId === ${JSON.stringify(wid)} && (s.backendSessionId === ${JSON.stringify(LIVE_SID)} || s.claudeSessionId === ${JSON.stringify(LIVE_SID)}))`, 30000);
check('a live claude conversation, its own id known to the page, its own vsst_ in its env', !!wid && !!knows && !!token && token.startsWith('vsst_'), { wid, knows, token: !!token });
const TITLE = 'Ledger <b>lane</b>';
const tk = await j('POST', '/api/tasks', { title: TITLE });
const TID = tk.json && (tk.json.id || (tk.json.task && tk.json.task.id));
const bd = TID ? await j('POST', `/api/tasks/${encodeURIComponent(TID)}/bind`, { sessionKey: KEY }) : { status: 0 };
const accts = await j('GET', '/api/channels?scope=accounts');
const ACC = ((accts.json && accts.json.adapters) || []).filter((a) => a && a.id && !a.builtin && a.listed !== false && (a.reach || 'grants') === 'grants');
check('a Task Group (titled with markup) holds the conversation; three fake channel accounts to judge', !!TID && bd.status === 200 && ACC.length >= 3, { TID, bind: bd.status, accounts: ACC.map((a) => a.id) });
const [A1, A2, A3] = ACC;
// the hosted run (主开发 00:53Z): a fresh stand-in account sends under REVIEW, where a Task Group's «send» is capped (409
// authority-capped, rightly) — the account's own policy route sets direct first, as the owner's Edit dialog would
const pol = await j('PUT', `/api/channels/adapters/${encodeURIComponent(A1.id)}`, { policy: 'direct', base: null });
check(`«${A1.label}»'s sending policy set to direct through the account's own route (under review a group's «send» is capped)`, pol.status === 200, pol);
const g1 = await j('PUT', `/api/channels/adapters/${encodeURIComponent(A1.id)}/access`, { base: await baseOf(`/api/channels/adapters/${encodeURIComponent(A1.id)}/access`), access: [{ principal: { kind: 'group', id: TID }, authority: 'send' }] });
check(`«${A1.label}» shared with the Task Group (can send) through the account's own access route`, g1.status === 200, g1);

console.log('— ① the card menu\'s «What it may use…» opens Properties AT the section');
const menu = await until(`(() => { const c = [...document.querySelectorAll('.session-item-card')].find((x) => x._webuiId === ${JSON.stringify(wid)}); if (!c) return null; c.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 300, clientY: 200 })); const m = document.querySelector('.context-menu'); return m ? [...m.children].map((e) => (e.textContent || '').trim()).filter(Boolean) : null; })()`, 15000);
check('the conversation\'s menu lists «What it may use…» right after «Properties…»', Array.isArray(menu) && menu.indexOf('What it may use…') === menu.indexOf('Properties…') + 1, menu);
await evalJs(`(() => { const m = document.querySelector('.context-menu'); const it = m && [...m.children].find((e) => (e.textContent || '').trim() === 'What it may use…'); if (it) it.click(); return !!it; })()`);
const SEC = '.session-props-may-use .mu-section';
const drawn = await until(`!!document.querySelector(${JSON.stringify(SEC + ' [data-row="chan"]')})`, 20000);
const SCROLL = `(() => { const s = document.querySelector('.session-props-may-use'); const b = s && s.closest('.task-detail-body'); if (!s || !b) return null; const top = s.getBoundingClientRect().top - b.getBoundingClientRect().top; return { top: Math.round(top), scrollTop: Math.round(b.scrollTop) }; })()`;
// WAIT for the scroll to land (the hosted run measured once, before the frame: top 795, scrollTop 0), never one reading
const scrolled = (await until(`(() => { const m = ${SCROLL}; return m && m.top >= -2 && m.top <= 40 && m.scrollTop > 0 ? m : null; })()`, 10000)) || (await evalJs(SCROLL));
check('Properties opened with «What it may use» drawn and SCROLLED INTO VIEW (the section at the body\'s top)', !!drawn && scrolled && scrolled.top >= -2 && scrolled.top <= 40 && scrolled.scrollTop > 0, scrolled);
await shot('may-use-440.png');

console.log('— ② the owner\'s order; the Task Group named; a group grant ticked and locked');
// the order is read on the CARDS: Properties opens 440 px wide, where the section (~399 px) is the accordion — the hosted run
// read only ["builtins"]. Give the window its width and wait on the section's own shape, then back to 440 for ③ and ④
const SHAPE = `(() => { const s = document.querySelector(${JSON.stringify(SEC)}); if (!s) return null; return { w: Math.round(s.getBoundingClientRect().width), acc: !!s.querySelector('.ns-res-list'), cards: !!s.querySelector('.ns-card[data-card="vibespace"]') }; })()`;
const sizeTo = async (W) => { const id = await evalJs(`(() => { for (const [id, w] of app.wm.windows) if (w._sessionPropsKey) return id; return null; })()`); await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(id)}); w.element.style.width = '${W}px'; return true; })()`); return until(`(() => { const m = ${SHAPE}; return !!m && (m.w < 400 ? m.acc && !m.cards : m.cards && !m.acc) ? m : null; })()`, 5000); };
const wide = await sizeTo(900);
const order = await evalJs(`[...document.querySelectorAll(${JSON.stringify(SEC + ' .ns-card[data-card="vibespace"] > [data-row], ' + SEC + ' .ns-card[data-card="vibespace"] > [data-fact], ' + SEC + ' .ns-builtin')})].map((e) => e.classList.contains('ns-builtin') ? 'builtins' : (e.dataset.row || e.dataset.fact))`);
check('the kinds in THE OWNER\'S ORDER: sessions, channels, browser, vault, keys, exits, windows, the sign-in notice\'s «Always» (Sign-in credentials — drawn because THIS conversation can meet the notice: a Claude Code conversation on the hub\'s own machine, B-5b8a; where it cannot, the kind is not in the view: the fast twin\'s ㉒) — the built-ins last (read on the cards, the window 900 px)', !!wide && wide.cards && JSON.stringify(order) === JSON.stringify(['sessions', 'chan', 'bprof', 'vault', 'keys', 'exits', 'windows', 'signin', 'builtins']), { order, shape: wide });
await sizeTo(440);
const g1row = await until(`(() => { const r = document.querySelector(${JSON.stringify(SEC + ' .ns-acc.granted[data-acc-row="' + A1.id + '"]')}); if (!r) return null; const i = r.querySelector('input'); return { checked: i && i.checked, disabled: i && i.disabled, text: r.textContent }; })()`, 15000);
check(`«${A1.label}»: ticked and locked, «through Task Group …» naming the group, can send`, g1row && g1row.checked && g1row.disabled && g1row.text.includes('Through Task Group') && g1row.text.includes(TITLE) && g1row.text.includes('can send'), g1row);
const reach = await evalJs(`(document.querySelector(${JSON.stringify(SEC + ' [data-reach]')}) || {}).textContent || ''`);
check('「会话」 says the group it joined (the form\'s words)', reach.includes('Joined') && reach.includes(TITLE), reach);
console.log('— ⑥ every name escaped');
check('the Task Group titled «Ledger <b>lane</b>» is TEXT — no <b> element inside the section', await evalJs(`!document.querySelector(${JSON.stringify(SEC + ' b b')}) && ![...document.querySelectorAll(${JSON.stringify(SEC + ' b')})].some((e) => e.textContent === 'lane' && e.parentElement && e.parentElement.textContent.includes('Ledger'))`));

console.log('— ③ the tick is the form\'s own: written to the account\'s access record, taken back');
const ownRow = async () => { const v = await j('GET', `/api/channels/adapters/${encodeURIComponent(A2.id)}/view`); const g = v.json && v.json.adapter && v.json.adapter.accountGrain; return !!(g && (g.access || []).some((r) => r && r.principal && r.principal.kind === 'agent' && String(r.principal.id) === LIVE_SID)); };
check(`«${A2.label}» starts not given (tickable)`, !(await ownRow()) && !!(await evalJs(`!!document.querySelector(${JSON.stringify(SEC + ' input[data-acc="' + A2.id + '"]:not(:checked):not([disabled])')})`)));
await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(SEC + ' input[data-acc="' + A2.id + '"]')}); i.click(); return true; })()`);
let wrote = false; for (let i = 0; i < 40 && !wrote; i++) { wrote = await ownRow(); if (!wrote) await sleep(250); }
const onRow = await until(`!!document.querySelector(${JSON.stringify(SEC + ' label.ns-acc.on[data-acc-row="' + A2.id + '"] input:checked')})`, 10000);
check('ticking writes THIS conversation\'s own access row (read back from the hub) and the row redraws ticked', wrote && !!onRow, { wrote, onRow });
await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(SEC + ' input[data-acc="' + A2.id + '"]')}); i.click(); return true; })()`);
let gone = false; for (let i = 0; i < 40 && !gone; i++) { gone = !(await ownRow()); if (!gone) await sleep(250); }
check('unticking takes the row back (the same PUT)', gone);

console.log('— ④ LIVE: a grant changed elsewhere redraws the section, no reopen');
const g3 = await j('PUT', `/api/channels/adapters/${encodeURIComponent(A3.id)}/access`, { base: await baseOf(`/api/channels/adapters/${encodeURIComponent(A3.id)}/access`), access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }] });
const live3 = await until(`(() => { const r = document.querySelector(${JSON.stringify(SEC + ' .ns-acc.granted[data-acc-row="' + A3.id + '"]')}); return r ? r.textContent : null; })()`, 15000);
check(`«${A3.label}» given to every agent through the API: the open section redraws it ticked and locked, «All agents»`, g3.status === 200 && !!live3 && live3.includes('All agents'), { status: g3.status, live3 });

console.log('— ⑤ its own container decides; bounded at every width; no greyed control with a hint');
const winId = await evalJs(`(() => { for (const [id, w] of app.wm.windows) if (w._sessionPropsKey) return id; return null; })()`);
for (const W of [280, 360, 440, 900, 1440]) {
  await evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(winId)}); w.element.style.width = '${W}px'; return true; })()`);
  // wait on the SECTION'S OWN STATE (its shape follows its width — the ResizeObserver's repaint), never a fixed sleep
  const shapeOf = `(() => { const s = document.querySelector(${JSON.stringify(SEC)}); if (!s) return null; return { w: Math.round(s.getBoundingClientRect().width), acc: !!s.querySelector('.ns-res-list'), cards: !!s.querySelector('.ns-card[data-card="vibespace"]'), over: s.scrollWidth - s.clientWidth, greyed: s.querySelectorAll('input[disabled]:not(:checked)').length }; })()`;
  await until(`(() => { const m = ${shapeOf}; return !!m && (m.w < 400 ? m.acc && !m.cards : m.cards && !m.acc); })()`, 5000);
  const m = await evalJs(shapeOf);
  const narrow = m && m.w < 400;
  check(`${W} px window (section ${m && m.w} px): ${narrow ? 'the accordion' : 'the cards'}, nothing overflows, no greyed control`, m && (narrow ? m.acc && !m.cards : m.cards && !m.acc) && m.over <= 1 && m.greyed === 0, m);
  await shot(`may-use-${W}.png`);
}

console.log('— ⑧ r5746 unit two: the keys are the New Session form\'s ticks — its own grant ticked, an untick the engine\'s ungrant; a group\'s ticked and locked');
{
  // the fixtures by their product roads, from the page itself (a person's doors): the vault set up, two keys minted, one granted to the Task Group
  const papi = (method, p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
  const keysNow = async () => (((await papi('GET', '/api/automation/keys')).json || {}).keys || []);
  const su = await papi('POST', '/api/vault/setup', { password: 'may-use lane second password' });
  const mint = async (name) => ((await papi('POST', '/api/automation/keys', { name, scopes: ['conversations.rename'] })).json || {}).key || null;
  const kOwn = await mint('Ledger dispatch'), kGrp = await mint('Group notices'), kDoom = await mint('Doomed key');   // (kDoom: r5943 (4)'s refused tick)
  const gg = await papi('POST', `/api/automation/keys/${kGrp && kGrp.id}/grants`, { subjects: [`group:${TID}`] });
  check('the vault set up, two keys minted, «Group notices» granted to the Task Group — each by its product door', su.status === 200 && !!kOwn && !!kGrp && gg.status === 200, { su: su.status, gg: gg.status });
  await sizeTo(900);
  const krow = (id) => `(() => { const r = document.querySelector(${JSON.stringify(`${SEC} [data-key-row="${id}"]`)}); if (!r) return null; const i = r.querySelector('input'); return { ticked: !!(i && i.checked), locked: !!(i && i.disabled), tickable: !!r.querySelector('input[data-key-tick]'), text: r.textContent }; })()`;
  const g0 = await until(krow(kGrp.id), 15000), o0 = await until(krow(kOwn.id), 15000);   // the grant landed ⇒ the grants mirror re-reads the section
  check('the keys row is ticks: «Group notices» ticked and LOCKED, «through Task Group …» naming the group; «Ledger dispatch» not given, a tick', !!g0 && g0.ticked && g0.locked && g0.text.includes('Through Task Group') && g0.text.includes(TITLE) && !!o0 && !o0.ticked && o0.tickable && !o0.locked, { g0, o0 });
  const ownOf = async () => ((await keysNow()).find((k) => k.id === kOwn.id) || { grants: [] }).grants.filter((g) => g.subject === `session:${LIVE_SID}`);
  await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kOwn.id}"]`)}); i.click(); return true; })()`);
  let own = []; for (let i = 0; i < 40 && !own.length; i++) { own = await ownOf(); if (!own.length) await sleep(250); }
  const on = await until(`(() => { const r = ${krow(kOwn.id)}; return r && r.ticked && !r.locked ? r : null; })()`, 10000);
  check('ticking writes THIS conversation\'s own grant of the key (ONE, read back from the hub: session:<its id>) and the row redraws ticked', own.length === 1 && !!on, { own, on });
  await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kOwn.id}"]`)}); i.click(); return true; })()`);
  let gone = false; for (let i = 0; i < 40 && !gone; i++) { gone = (await ownOf()).length === 0; if (!gone) await sleep(250); }
  const off = await until(`(() => { const r = ${krow(kOwn.id)}; return r && !r.ticked && !r.locked ? r : null; })()`, 10000);   // free again, not only unticked: the press itself draws the untick, and the box is held until the hub has answered (B-574d: on the disk); a press on a held box does nothing
  const grp = ((await keysNow()).find((k) => k.id === kGrp.id) || { grants: [] }).grants;
  check('unticking takes exactly that grant back (the engine\'s ungrant) — the group\'s grant of the other key untouched', gone && !!off && grp.length === 1 && grp[0].subject === `group:${TID}`, { gone, off, grp });
  // r5943 (5): A KEY HOLDING BOTH its own grant and the group's — ticked as its own; the untick takes only the own; the group's is read back
  { await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kOwn.id}"]`)}); i.click(); return true; })()`);
    let own2 = []; for (let i = 0; i < 40 && !own2.length; i++) { own2 = await ownOf(); if (!own2.length) await sleep(250); }
    const gg2 = await papi('POST', `/api/automation/keys/${kOwn.id}/grants`, { subjects: [`group:${TID}`] });
    const both = await until(`(() => { const r = ${krow(kOwn.id)}; return r && r.ticked && r.tickable && !r.locked ? r : null; })()`, 10000);
    await evalJs(`(() => { const i = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kOwn.id}"]`)}); i.click(); return true; })()`);
    let gone2 = false; for (let i = 0; i < 40 && !gone2; i++) { gone2 = (await ownOf()).length === 0; if (!gone2) await sleep(250); }
    const after = ((await keysNow()).find((k) => k.id === kOwn.id) || { grants: [] }).grants;
    const lockedNow = await until(`(() => { const r = ${krow(kOwn.id)}; return r && r.ticked && r.locked ? r : null; })()`, 10000);
    check('a key with BOTH its own grant and the group\'s: drawn as its own tick; the untick takes ONLY the own grant — the group\'s read back, the row redrawn locked through the group', own2.length === 1 && gg2.status === 200 && !!both && gone2 && after.length === 1 && after[0].subject === `group:${TID}` && !!lockedNow, { own2, both, after, lockedNow }); }
  // r5943 (4): A TICK THE HUB REFUSES IS PUT BACK AND SAYS WHY — the key revoked by its door while the section still draws it
  { const rv = await papi('POST', `/api/automation/keys/${kDoom.id}/revoke`);
    const drawn = await evalJs(`!!document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kDoom.id}"]`)})`);
    if (!drawn) console.log('  ⊘ SKIP a tick the hub refuses: the scene did not form (the section no longer drew the revoked key at the press)');
    else {
      const back = await evalJs(`new Promise((done) => { const i = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kDoom.id}"]`)}); i.click();
        const t0 = Date.now(); const look = () => { const said = [...document.querySelectorAll('#global-toasts .global-toast')].some((t) => t.textContent.includes('Doomed key') && /revoked/.test(t.textContent));
          const j = document.querySelector(${JSON.stringify(`${SEC} input[data-key-tick="${kDoom.id}"]`)});
          if (said) return done({ said, put: !j || !j.checked }); if (Date.now() - t0 > 10000) return done({ said: false, put: !j || !j.checked }); setTimeout(look, 50); }; look(); })`);
      const none = ((await keysNow()).find((k) => k.id === kDoom.id) || { grants: [] }).grants.length === 0;
      check('a tick the hub refuses (the key revoked meanwhile): said by the key\'s name and why, the checkbox put BACK, nothing written', rv.status === 200 && back.said && back.put && none, { rv: rv.status, back, none });
    }
  }
  await sizeTo(440);
}

console.log('— ⑦ the route refuses an agent\'s own token');
const agent = await j('GET', `/api/may-use?key=${encodeURIComponent(KEY)}`, null, { Authorization: `Bearer ${token}` });
check('GET /api/may-use with the conversation\'s own vsst_: 403 human_only, the token never echoed', agent.status === 403 && agent.json && agent.json.code === 'human_only' && !JSON.stringify(agent.json).includes(token), agent);
const agentPost = await j('POST', '/api/may-use/read', { key: KEY }, { Authorization: `Bearer ${token}` });
check('…and by the page\'s own road, POST /api/may-use/read: refused the same', agentPost.status === 403 && agentPost.json && agentPost.json.code === 'human_only' && !JSON.stringify(agentPost.json).includes(token), agentPost);
const page = await evalJs(`fetch('/api/may-use?key=' + encodeURIComponent(${JSON.stringify(KEY)})).then((r) => r.status)`);
check('the same read from the page itself (the cookie): 200', page === 200, page);

// ── ㉒ B-5b8a (主开发 r7479 / r7558): THE «SSH KEYS» CARD OF THIS conversation (it can meet the notice), drawn — en, then zh ──
console.log('— ㉒ B-5b8a: the «Sign-in credentials» card of this conversation (a Claude Code conversation on the hub\'s own machine), en and zh');
{
  const ROW = `${SEC} .ns-card[data-card="vibespace"] > [data-row="signin"]`;
  const cardOf = async () => { await sizeTo(900); return until(`(() => { const r = document.querySelector(${JSON.stringify(ROW)}); if (!r) return null; r.scrollIntoView({ block: 'center' }); return { text: (r.textContent || '').replace(/\\s+/g, ' ').trim() }; })()`, 10000); };   // \\s inside the template: a bare \s is a plain «s» there (the first read lost every lowercase s)
  // the picture shows the card, not what stands over it: the welcome tour (its own Skip — this suite's seeded key does not keep it
  // away on 2.369.429, every shot of the suite showed it) and an earlier leg's toast
  const clearView = () => evalJs(`(() => { const s = document.getElementById('ob-skip'); if (s && s.offsetParent) s.click(); document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
  const en = await cardOf();
  check('㉒ en: the «Sign-in credentials» card is drawn for this conversation, its empty words its own (nothing allowed yet)', !!en && en.text.includes('Sign-in credentials') && en.text.includes('Nothing allowed'), en);
  await clearView(); await sleep(300);
  await shot('may-use-signin-en.png');
  // zh: the page's own language word (localStorage vibespace.lang, read at boot), the page loaded again, Properties opened at the
  // section by the menu's own command (session.mayUse → app.openSessionProps(s, { section: 'may-use' }))
  await evalJs(`(() => { localStorage.setItem('vibespace.lang', 'zh'); return true; })()`);
  await cdp('Page.navigate', { url: `${BASE}/` });
  const back = !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000));
  const opened = back && (await until(`(() => { const s = (app.sidebar?._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(wid)}); if (!s) return null; app.openSessionProps(s, { section: 'may-use' }); return true; })()`, 20000));
  const zh = opened ? await cardOf() : null;
  check('㉒ zh: the same card in Chinese (「登录凭据」), the page loaded again in zh and the section opened by the menu\'s own command', !!zh && zh.text.includes('登录凭据'), { back, opened, zh });
  await clearView(); await sleep(300);
  await shot('may-use-signin-zh.png');
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return true; })()`);
}

// ── ㉔ B-1bdf U3b (主开发 r9458): ANOTHER STORE's «ALWAYS», DRAWN BY ITS STORE's NAME — the hook's door holds this conversation's own
// call naming ~/.aws/credentials, the person answers «Always» on its card, the row reads «AWS» (never «aws») with its Take back, en
// and zh (a store's name is never translated), and the Take back on the page ends it ──
console.log('— ㉔ B-1bdf U3b: another store\'s «Always» drawn by its store\'s name, en and zh, then taken back on the page');
{
  const ROW = `${SEC} .ns-card[data-card="vibespace"] > [data-row="signin"]`, AWSROW = `${ROW} [data-mu-row="sign-in-place|aws"]`;
  const pf = (method, p, body) => evalJs(`fetch(${JSON.stringify(p)}, { method: ${JSON.stringify(method)}, headers: { 'Content-Type': 'application/json' }${body ? `, body: ${JSON.stringify(JSON.stringify(body))}` : ''} }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) }))`);
  const clearView = () => evalJs(`(() => { const s = document.getElementById('ob-skip'); if (s && s.offsetParent) s.click(); document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
  const reopen = async (lang) => {
    await evalJs(lang ? `(() => { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); return true; })()` : `(() => { localStorage.removeItem('vibespace.lang'); return true; })()`);
    await cdp('Page.navigate', { url: `${BASE}/` });
    const back = !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000));
    return back && !!(await until(`(() => { const s = (app.sidebar?._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(wid)}); if (!s) return null; app.openSessionProps(s, { section: 'may-use' }); return true; })()`, 20000));
  };
  const rowOf = async () => { await sizeTo(900); return until(`(() => { const r = document.querySelector(${JSON.stringify(AWSROW)}); if (!r) return null; r.scrollIntoView({ block: 'center' }); const b = r.querySelector('b'); const k = document.querySelector(${JSON.stringify(ROW)}); return { name: b ? b.textContent : null, back: !!r.querySelector('[data-kind="aws"]'), card: k ? (k.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 300) : '' }; })()`, 10000); };
  const held = await j('POST', '/api/agent/sign-in-notice', { tool: 'Bash', kind: 'aws', file: '~/.aws/credentials', act: 'name' }, { Authorization: `Bearer ${token}` });
  const td = await pf('GET', '/api/user-todos');
  const ask = (((td.json || {}).todos || {}).open || []).find((x) => x && x.action && x.action.type === 'sign-in-ask' && x.action.kind === 'aws');
  const always = ask ? await pf('POST', `/api/sign-in-notices/asks/${ask.action.askId}`, { answer: 'always' }) : null;
  check('㉔ an «Always» for AWS: the hook\'s door held this conversation\'s own call (one card, kind aws), the person answered «Always» on it', held.status === 200 && !!held.json && held.json.decision === 'deny' && !!ask && !!always && always.status === 200, { held: held.json && held.json.decision, ask: !!ask, always });
  const en = (await reopen(null)) ? await rowOf() : null;
  check('㉔ en: the row reads «Reads your AWS credentials without asking», the store\'s own word (never the id «aws»), with its Take back, under «Sign-in credentials»', !!en && en.name === 'Reads your AWS credentials without asking' && en.back && en.card.includes('Sign-in credentials'), en);
  await clearView(); await sleep(300);
  await shot('may-use-signin-aws-en.png');
  const zh = (await reopen('zh')) ? await rowOf() : null;
  check('㉔ zh: the same row in Chinese, «不经询问读取你的 AWS 凭据» (the store\'s name never translated), under 「登录凭据」', !!zh && zh.name === '不经询问读取你的 AWS 凭据' && zh.back && zh.card.includes('登录凭据'), zh);
  await clearView(); await sleep(300);
  await shot('may-use-signin-aws-zh.png');
  // 主开发 r13965 — ONE REPLY PAINTED AGAIN (the hosted first try of 12-15: the zh row read «不经询问读取你的 不经询问读取你的 AWS 凭据 凭据» —
  // the release's paint wrote the row's sentence INTO the reply it drew, and the narrow line crossed painted that reply again). The
  // SAME reply is painted again by the product's own two roads, each a fact: the narrow line crossed (the section's shape turns), the
  // sign-in kind's fold pressed and pressed back (its aria-expanded turns), the wide shape again — and the row reads its sentence ONCE.
  // RED: the release's paint, a bundle built from this source with its one line back, served to the page for one load — on the same
  // roads its row reads the sentence wrapped around itself.
  const SENT = '不经询问读取你的 AWS 凭据', HEAD = '不经询问读取你的';
  const repaint = async () => {
    const narrow = await sizeTo(360);
    const folds = [];
    for (let k = 0; k < 2; k++) folds.push(await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(SEC + ' [data-res-tog="signin"]')}); if (!b) return null; b.click(); const n = document.querySelector(${JSON.stringify(SEC + ' [data-res-tog="signin"]')}); return n ? n.getAttribute('aria-expanded') : null; })()`));
    const row = await rowOf();
    return { narrow: !!narrow, folds, row, painted: !!narrow && folds.length === 2 && folds[0] != null && folds[1] != null && folds[0] !== folds[1] && !!row };
  };
  const again1 = await repaint();
  check(`㉔ zh: ONE reply painted again by the product's own roads — the narrow line crossed both ways, the sign-in fold pressed and pressed back (${JSON.stringify(again1.folds)}) — the row still reads «${SENT}» once`, again1.painted && again1.row.name === SENT, again1);
  let redBundle = null, redErr = '';
  try {
    const SECSRC = fs.readFileSync(path.join(repo, 'src/lib/may-use-section.js'), 'utf8');
    const released = anchored(SECSRC, 'const kinds = Object.fromEntries(v.kinds.map((k) => [k.kind, Array.isArray(k.rows) ? { ...k, rows: k.rows.map((r) => ({ ...r })) } : k]));', 'const kinds = Object.fromEntries(v.kinds.map((k) => [k.kind, k]));', 'the release\'s paint: the reply\'s own rows drawn');
    const MUT = path.join(root, 'mut-paint');
    fs.cpSync(path.join(repo, 'src'), path.join(MUT, 'src'), { recursive: true });
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(MUT, 'node_modules'));
    fs.writeFileSync(path.join(MUT, 'src/lib/may-use-section.js'), released);
    redBundle = buildClientBundle({ repo, root: MUT, outFile: path.join(MUT, 'bundle-mut.js') }).buf;
  } catch (e) { redErr = String((e && e.message) || e).split('\n')[0]; }
  let served = 0;
  const onBundle = async (d) => {
    let m = null; try { m = JSON.parse(d); } catch { return; }
    if (!m || m.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = m.params;
    let mine = false; try { mine = !!redBundle && new URL(request.url).pathname === '/bundle.js'; } catch { mine = false; }
    try {
      if (mine) { served++; await cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/javascript' }, { name: 'Cache-Control', value: 'no-store' }], body: redBundle.toString('base64') }); }
      else await cdp('Fetch.continueRequest', { requestId });
    } catch { }
  };
  let red = null;
  if (redBundle) {
    sock.on('message', onBundle);
    await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp('Fetch.enable', { patterns: [{ urlPattern: '*bundle.js*', requestStage: 'Request' }] });
    red = (await reopen('zh')) ? await rowOf() : null;
    const redAgain = red ? await repaint() : null;
    await cdp('Fetch.disable'); sock.off('message', onBundle);
    red = { first: red, again: redAgain, served };
  }
  const wrapped = (n) => typeof n === 'string' && n.split(HEAD).length - 1 >= 2;
  check(`㉔ RED CONTROL: the release's paint (its bundle served ${served} time(s)) on the same roads reads the sentence wrapped around itself — ${red && red.again && red.again.row ? `«${red.again.row.name}»` : redErr || 'no row read'}`, !!red && served >= 1 && !!red.again && red.again.painted && wrapped(red.again.row.name), red || redErr);
  // the tree's own bundle again, before the Take back
  const back = (await reopen('zh')) ? await rowOf() : null;
  if (redBundle) { await cdp('Network.setCacheDisabled', { cacheDisabled: false }); await cdp('Network.disable'); }
  check(`㉔ zh: the tree's own page again (the release's bundle was served for ${served} load(s), then no more) — the row reads «${SENT}» once`, !!back && back.name === SENT, back);
  // the Take back on the page (the person's press): the row leaves; the next call naming the file is asked again
  await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(AWSROW + ' [data-kind="aws"]')}); if (b) b.click(); return !!b; })()`);
  const gone = await until(`!document.querySelector(${JSON.stringify(AWSROW)})`, 10000);
  const again = await j('POST', '/api/agent/sign-in-notice', { tool: 'Bash', kind: 'aws', file: '~/.aws/credentials', act: 'name' }, { Authorization: `Bearer ${token}` });
  check('㉔ taken back on the page: the row leaves and the next call naming ~/.aws/credentials is held again', !!gone && again.status === 200 && !!again.json && again.json.decision === 'deny', { gone, again: again.json && again.json.decision });
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return true; })()`);
}

// ── ㉓ B-1bdf unit 2a (主开发 r9179): A PAIRED MACHINE's conversation — «Sign-in credentials» by its receipt, its card naming the machine ──
console.log('— ㉓ B-1bdf unit 2a: a paired machine\'s conversation — «Sign-in credentials» by its receipt (on / not on there / not known there) and its sign-in card naming the machine, en and zh');
{
  const ROW = `${SEC} .ns-card[data-card="vibespace"] > [data-row="signin"]`;
  const MU = require(path.join(repo, 'src/server/may-use.js')), SIN = require(path.join(repo, 'src/server/sign-in-notice.js'));
  const GS = require(path.join(repo, 'src/server/grants-store.js')), UT = require(path.join(repo, 'src/user-todos.js'));
  const none = () => [];
  const doors = { channels: { mayUseFor: () => ({ accounts: [], answers: [] }) }, browser: { admitsFor: none }, logins: { mayUseFor: none }, vaultUse: { mayUseFor: none }, automation: { mayUseFor: none }, exits: { mayUseFor: none }, windows: { mayUseFor: none } };
  // the paired session AS THE DIAL ROAD LEAVES IT: its host, and (when its start kept one) the register's receipt
  const viewOf = async (there) => {
    const sess = { backend: 'claude', backendSessionId: LIVE_SID, claudeSessionId: LIVE_SID, cwd: CWD, host: 'h-2', _dialDeviceId: 'dev-2', name: 'Ledger agent', ...(there ? { _noticeThere: there } : {}) };
    const mu = MU.create({ activeSessions: new Map([[wid, sess]]), sessionKeyOf: () => KEY, addressableId: () => LIVE_SID, storedRow: async () => null, groupsOf: () => [], noAgentOf: () => false, browserKeyOf: () => '', grants: () => ({ rowsOfDoor: () => [] }), doors, log: () => { } });
    return mu.viewFor(KEY, { webuiId: wid });
  };
  const V = { on: await viewOf({ on: true, why: null }), off: await viewOf({ on: false, why: 'could not read ~/.claude/settings.json' }), unknown: await viewOf(null) };
  const thereOf = (v) => { const k = v && v.ok && v.view.kinds.find((x) => x.kind === 'signin'); return k ? k.there || null : null; };
  check('㉓ the REAL may-use.js over a paired session: the «Sign-in credentials» kind is there for all three receipts, each by its word (on / off / unknown)', thereOf(V.on) === 'on' && thereOf(V.off) === 'off' && thereOf(V.unknown) === 'unknown', { on: thereOf(V.on), off: thereOf(V.off), unknown: thereOf(V.unknown) });
  // the card: the REAL engine, a remote caller, a real For-you store in this suite's own scratch
  const utDir = path.join(root, 'ut23'); fs.mkdirSync(utDir, { recursive: true });
  const store = new UT.UserTodoManager({ dataDir: utDir, onChange: () => { } });
  const eng = SIN.create({ userTodos: store, grants: () => GS.create({ memory: true }) });
  const v = eng.verdict({ conversationKey: LIVE_SID, conversationKeys: [LIVE_SID, `webui:${wid}`], sessionKey: KEY, name: 'Ledger agent', remote: true, machine: 'build-box' }, { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_ed25519', act: 'read' });
  const TODOS = { todos: { ...store.snapshot(), now: Date.now() } };
  // the card's words AS THE PAGE DRAWS THEM: its i18n key and params. The store's English `text` of an agent-origin item is belted in
  // message mode (src/agent-output-belt.js maskForSink) — its first read here (f9f7421b2's own heavy read) found the sentence whole in
  // neither, while the page drew the card whole from the params (the legs below): the find is said in the line
  const J23 = JSON.stringify(TODOS), KEY23 = '"key":"{who} on {machine} tried to read an SSH key — {file}"';
  check('㉓ the REAL engine holds the paired call and files ONE card naming the machine (its i18n key once, the machine and the key\'s path word in its params)', v.decision === 'deny' && J23.split(KEY23).length === 2 && J23.includes('"machine":"build-box"') && J23.includes('"file":"~/.ssh/id_ed25519"'), { decision: v.decision, keyCount: J23.split(KEY23).length - 1 });
  // the page asks; THIS conversation's answers are handed in (CDP Fetch), every other request goes on to the hub
  let serve = null;
  const onPaused = async (d) => {
    let m = null; try { m = JSON.parse(d); } catch { return; }
    if (!m || m.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = m.params; let body = null;
    try { const u = new URL(request.url); if (serve && u.pathname === '/api/may-use/read' && JSON.parse(request.postData || '{}').key === KEY) body = serve.mayUse; else if (serve && u.pathname === '/api/user-todos' && request.method === 'GET') body = TODOS; } catch { body = null; }
    try { if (body) await cdp('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(body)).toString('base64') }); else await cdp('Fetch.continueRequest', { requestId }); } catch { }
  };
  sock.on('message', onPaused);
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/may-use*', requestStage: 'Request' }, { urlPattern: '*/api/user-todos', requestStage: 'Request' }] });
  const clearView = () => evalJs(`(() => { const s = document.getElementById('ob-skip'); if (s && s.offsetParent) s.click(); document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
  const openAt = async (mayUse) => {
    serve = { mayUse };
    await cdp('Page.navigate', { url: `${BASE}/` });
    const back = !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000));
    const opened = back && (await until(`(() => { const s = (app.sidebar?._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(wid)}); if (!s) return null; app.openSessionProps(s, { section: 'may-use' }); return true; })()`, 20000));
    if (!opened) return null;
    await sizeTo(900);
    return until(`(() => { const r = document.querySelector(${JSON.stringify(ROW)}); if (!r) return null; r.scrollIntoView({ block: 'center' }); return { text: (r.textContent || '').replace(/\\s+/g, ' ').trim() }; })()`, 10000);
  };
  const trayCard = async (words) => {
    await evalJs(`(() => { const p = document.getElementById('user-todos-popup'); if (!p || p.classList.contains('hidden')) document.getElementById('taskbar-user-todos').click(); return 1; })()`);
    return until(`(() => { const r = [...document.querySelectorAll('#user-todos-popup .ut-bands .ut-item')].find((x) => (x.textContent || '').includes(${JSON.stringify(words)})); if (!r) return null; r.scrollIntoView({ block: 'center' }); return { text: (r.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 400) }; })()`, 10000);
  };
  const WORDS = {
    en: { on: 'its paired machine asks you', off: 'Not on there', unknown: 'Not known there', card: 'Ledger agent on build-box tried to read an SSH key' },
    zh: { on: zhSays('Nothing allowed — a Claude Code conversation on its paired machine asks you before a tool call reads a credential').split('——')[1].split('在工具调用')[0], off: '那里没有开启', unknown: '那里未知', card: '（build-box 上）试图读取一个 SSH 密钥' },
  };
  for (const lang of ['en', 'zh']) {
    if (lang === 'zh') await evalJs(`(() => { localStorage.setItem('vibespace.lang', 'zh'); return true; })()`);
    for (const st of ['on', 'off', 'unknown']) {
      const got = await openAt(V[st]);
      check(`㉓ ${lang}: a paired conversation whose receipt says ${st}: the «Sign-in credentials» card says so in its own words («${WORDS[lang][st]}») — never «nothing allowed … on this machine»${st === 'off' ? ', and «Not on there» says its reason (r9243 (5))' : ''}`, !!got && got.text.includes(WORDS[lang][st]) && !got.text.includes('on this machine') && !got.text.includes(zhSays('Nothing allowed — a Claude Code conversation on this machine asks you before a tool call reads a credential').split('——')[1].split('在工具调用')[0]) && (st !== 'off' || got.text.includes('(could not read ~/.claude/settings.json)')), got);
      await clearView(); await sleep(300);
      await shot(`may-use-signin-paired-${st}-${lang}.png`);
    }
    const card = await trayCard(WORDS[lang].card);
    check(`㉓ ${lang}: the For-you card the engine filed names the machine (${WORDS[lang].card}) and the key's path word`, !!card && card.text.includes(WORDS[lang].card) && card.text.includes('~/.ssh/id_ed25519'), card);
    await clearView(); await sleep(300);
    await shot(`foryou-signin-paired-${lang}.png`);
  }
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return true; })()`);
  await cdp('Fetch.disable'); sock.off('message', onPaused); serve = null;
  try { store.stop(); } catch { }
}

console.log('— ㉕ B-96a4: a Task Group that is archived still leaves its conversation out — said under the row, and named in the Except list, en, zh and ja');
{
  const made = await j('POST', '/api/tasks', { title: 'Night crew' }), NIGHT = made.json && (made.json.id || (made.json.task && made.json.task.id));
  const bound = NIGHT ? await j('POST', `/api/tasks/${encodeURIComponent(NIGHT)}/bind`, { sessionKey: KEY }) : { status: 0 };
  const chan = await j('PUT', `/api/channels/adapters/${encodeURIComponent(A2.id)}/access`, { base: await baseOf(`/api/channels/adapters/${encodeURIComponent(A2.id)}/access`), access: [{ principal: { kind: 'everyone', id: '*' }, authority: 'draft' }], except: [{ kind: 'group', id: NIGHT }] });
  const prof = await j('POST', '/api/browser/profiles', { label: 'Team browser', use: { mode: 'all', except: [{ kind: 'task', id: NIGHT }] } }), PID = prof.json && (prof.json.id || (prof.json.profile && prof.json.profile.id));
  check('㉕ a Task Group holds the conversation; an account and an agent browser are shared with all agents but that group, each through its own route', !!NIGHT && bound.status === 200 && chan.status === 200 && !!PID, { NIGHT, bound: bound.status, chan, prof });
  const WORDS = { en: { left: 'left out through the archived Task Group “Night crew”', living: 'left out — Except: Night crew', chip: 'Night crew (archived)' }, zh: { left: zhClause('left out through the archived Task Group “{name}”: an archived group gives nothing and still leaves out its conversations and those of the groups under it. Take it out of this grant’s Except list to let them in; the group stands at the end of the Task Groups list, marked archived.', 0, { name: 'Night crew' }), chip: 'Night crew （已归档）' }, ja: { left: 'アーカイブ済みのタスクグループ「Night crew」により除外', chip: 'Night crew （アーカイブ済み）' } };
  const reopen = async (lang) => {
    await evalJs(lang === 'en' ? `(() => { localStorage.removeItem('vibespace.lang'); return true; })()` : `(() => { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); return true; })()`);
    await cdp('Page.navigate', { url: `${BASE}/` });
    const back = !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000));
    return back && !!(await until(`(() => { const s = (app.sidebar?._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(wid)}); if (!s) return null; app.openSessionProps(s, { section: 'may-use' }); return true; })()`, 20000));
  };
  const clearView = () => evalJs(`(() => { const s = document.getElementById('ob-skip'); if (s && s.offsetParent) s.click(); document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
  /** the account's row and the browser's kind, once both say `words` (else what they say at the end of the wait) */
  const said = async (words) => {
    await sizeTo(900);
    const read = `(() => { const one = (q) => { const r = document.querySelector(q); return r ? (r.textContent || '').replace(/\\s+/g, ' ').trim() : null; }; return { chan: one(${JSON.stringify(`${SEC} [data-acc-row="${A2.id}"]`)}), browser: one(${JSON.stringify(`${SEC} [data-row="bprof"]`)}) }; })()`;
    return (await until(`(() => { const r = ${read}; return r.chan && r.browser && r.chan.includes(${JSON.stringify(words)}) && r.browser.includes(${JSON.stringify(words)}) ? r : null; })()`, 15000)) || { not: words, ...(await evalJs(read)) };
  };
  /** the left-out account's row, measured by what is DRAWN (a name in a track of 16 px has a box of 16 px and spills out of it): does its name lie on its
   *  words, or its door on either, how many lines high is its door, what part of the row its words may use. `how`: 'bare' = the row until row B-96a4 (it starts with its name),
   *  'beside' = the tick's place empty, the words beside the name; '' = as the page draws it */
  const measured = (how) => evalJs(`(() => {
    const r = document.querySelector(${JSON.stringify(`${SEC} [data-acc-row="${A2.id}"]`)}); if (!r) return null;
    const gap = r.firstElementChild, name = r.querySelector('.ns-acc-n'), words = r.querySelector('.ns-pv-via'), door = r.querySelector('.ns-acc-end [data-door]');
    if (!name || !words || !door || gap === name || !r.classList.contains('ns-acc-out')) return { parts: [!!name, !!words, !!door, gap !== name, r.className] };
    const how = ${JSON.stringify(how)}, ink = (e) => { const x = document.createRange(); x.selectNodeContents(e); return [...x.getClientRects()]; };
    if (how) r.classList.remove('ns-acc-out');
    if (how === 'bare') gap.remove();
    const N = ink(name), W = ink(words), D = ink(door), over = (A, B) => A.some((n) => B.some((w) => w.left < n.right - 1 && w.right > n.left + 1 && w.top < n.bottom - 1 && w.bottom > n.top + 1));
    const out = { on: over(N, W), door: over(N, D) || over(W, D), lines: new Set(D.map((x) => Math.round(x.top))).size, part: Math.round(100 * words.getBoundingClientRect().width / r.getBoundingClientRect().width) };
    if (how === 'bare') r.insertBefore(gap, r.firstChild);
    if (how) r.classList.add('ns-acc-out');
    return out;
  })()`);
  const first = (await reopen('en')) ? await said(WORDS.en.living) : null;
  check('㉕ while the group lives: «left out — Except: Night crew» under the account and under the browser', !!first && !first.not, first);
  const put = await j('PATCH', `/api/tasks/${encodeURIComponent(NIGHT)}`, { archived: true });
  for (const lang of ['en', 'zh', 'ja']) {
    const got = (await reopen(lang)) ? await said(WORDS[lang].left) : null;
    check(`㉕ ${lang}: the group archived, the conversation is still left out of both, and the words name the archived group`, put.status === 200 && !!got && !got.not, { put: put.status, got });
    await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(`${SEC} [data-row="bprof"]`)}); if (r) r.scrollIntoView({ block: 'center' }); return true; })()`);
    await clearView(); await sleep(300);
    await shot(`may-use-archived-${lang}.png`);
    const m = await measured(''), was = await measured('bare');
    check(`㉕ ${lang}: nothing of the left-out account's row lies on another part of it — its name, its words, its door on one line`, !!m && m.on === false && m.door === false && m.lines === 1 && m.part >= 80, m);
    check(`㉕ ${lang} CONTROL: the row until row B-96a4, which starts with its name — the name lies on the words, the door is broken over lines`, !!was && was.on === true && was.lines > 1, was);
    const small = await sizeTo(480), n = await measured(''), beside = await measured('beside');
    await evalJs(`(() => { const r = document.querySelector(${JSON.stringify(`${SEC} [data-acc-row="${A2.id}"]`)}); if (r) r.scrollIntoView({ block: 'center' }); return true; })()`); await sleep(300);
    await shot(`may-use-archived-480-${lang}.png`);
    check(`㉕ ${lang}: the same in a window of 480 px, still the cards: the words have the row's width`, !!small && small.w >= 400 && !!n && n.on === false && n.door === false && n.lines === 1 && n.part >= 80, { small, n });
    check(`㉕ ${lang} CONTROL: with the words beside the name they get what is left there, under two thirds of the row`, !!beside && beside.part > 0 && beside.part < 67, beside);
    await sizeTo(900);
    await evalJs(`(() => { const b = document.querySelector(${JSON.stringify(`${SEC} [data-door="bprof"][data-id="${PID}"]`)}); if (b) b.click(); return !!b; })()`);
    const chip = await until(`(() => { const d = document.getElementById('browser-who-dialog'); const x = d && (d.textContent || '').replace(/\\s+/g, ' '); return x && x.includes(${JSON.stringify(WORDS[lang].chip)}) ? x.slice(0, 400) : null; })()`, 15000);
    check(`㉕ ${lang}: «Who can use it» draws the archived group in its Except list by its name and the word for «archived»`, !!chip, chip || await evalJs(`(() => { const d = document.getElementById('browser-who-dialog'); return d ? (d.textContent || '').slice(0, 400) : 'no dialog'; })()`));
    await clearView(); await sleep(300);
    await shot(`browser-who-archived-${lang}.png`);
  }
  await evalJs(`(() => { localStorage.removeItem('vibespace.lang'); return true; })()`);
}

// ── ㉖ row B-fa62: THE SAME HUB, OPENED OVER PLAIN HTTP BY A NAME (no secure context): there a page's own GET names no page, and the reads that are a
// person's go by POST ──
console.log('— ㉖ B-fa62: the hub opened over plain http by a name: the Vault window has its rows, «What it may use» is drawn');
{
  const THERE = `http://${PLAIN_NAME}:${PORT}`, KEYNAME = 'Ledger dispatch';   // (the key of ⑧: a stored value the vault lists)
  await cdp('Page.navigate', { url: `${THERE}/` });
  const back = !!(await until(`!!(window.app && window.app.ready)`, 30000)) && (await evalJs('app.ready.then(() => true)')) && !!(await until(`!document.getElementById('loading-screen')`, 30000));
  const where = await evalJs(`({ secure: window.isSecureContext, at: location.origin })`);
  check('㉖ the page stands, over plain http, at a name that is not this machine\'s own: no secure context', back && where.secure === false && where.at === THERE, where);
  const byGet = (p) => evalJs(`fetch(${JSON.stringify(p)}).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }))`);
  const g1 = await byGet('/api/vault/contents'), g2 = await byGet(`/api/may-use?key=${encodeURIComponent(KEY)}`), g3 = await byGet('/api/automation/keys');
  check('㉖ CONTROL: what its windows asked until row B-fa62, a GET of this very page, is refused as another site\'s: the list, «What it may use», the keys', [g1, g2, g3].every((g) => g.status === 403 && g.body && g.body.code === 'cross_site'), [g1, g2, g3]);
  const clear = () => evalJs(`(() => { document.querySelectorAll('#global-toasts .global-toast').forEach((x) => x.remove()); return true; })()`);
  /** the Vault window opened anew, once `want` holds of it (else as it stands at the end of the wait) */
  const vault = async (want) => {
    await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'vault') app.wm.closeWindow(w.id); app.replayOpenSpec({ action: 'openVault' }); return true; })()`);
    const look = `(() => { const l = document.querySelector('.vw-list'), n = document.querySelector('.vw-note-text'); if (!l || !n) return null; const rows = [...l.querySelectorAll('.vw-row')]; return { rows: rows.length, waits: !!l.querySelector('.vault-wait'), key: rows.some((r) => r.textContent.includes(${JSON.stringify(KEYNAME)})), doors: !!l.querySelector('.vw-row[data-store="automation"] .vw-ak-audit'), note: n.textContent }; })()`;
    return (await until(`(() => { const v = ${look}; return v && !v.waits && (${want}) ? v : null; })()`, 20000)) || evalJs(look);
  };
  const v = await vault('v.key && v.doors');
  await clear(); await sleep(300); await shot('vault-plain-http.png');
  check(`㉖ the Vault window lists what is stored: «${KEYNAME}» stands there with its doors (its grants are a second read)`, !!v && !v.waits && v.rows > 0 && v.key && v.doors, v);
  // the same window over the answer that the GET has there
  const refuse = async (d) => { let m = null; try { m = JSON.parse(d); } catch { return; } if (!m || m.method !== 'Fetch.requestPaused') return; try { await cdp('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: g1.status, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(JSON.stringify(g1.body)).toString('base64') }); } catch { } };
  sock.on('message', refuse);
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*/api/vault/contents/read', requestStage: 'Request' }] });
  const red = await vault('!!v.note');
  await cdp('Fetch.disable'); sock.off('message', refuse);
  check('㉖ RED CONTROL: the same window handed the GET\'s own answer is empty, and says why in the page\'s own words, not in the hub\'s', !!red && !red.waits && red.rows === 0 && red.note.includes('VibeSpace answers this only to you, on its own page; this request was refused') && !red.note.includes('own page only'), red);
  await evalJs(`(() => { for (const w of [...app.wm.windows.values()]) if (w.type === 'vault') app.wm.closeWindow(w.id); return true; })()`);
  const opened = !!(await until(`(() => { const s = (app.sidebar?._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(wid)}); if (!s) return null; app.openSessionProps(s, { section: 'may-use' }); return true; })()`, 20000));
  if (opened) await sizeTo(900);
  const mu = await until(`(() => { const s = document.querySelector(${JSON.stringify(SEC)}); if (!s || !s.querySelector('[data-acc-row="${A1.id}"]') || !s.querySelector('[data-key-row]')) return null; return { kinds: s.querySelectorAll('.ns-card[data-card="vibespace"] > [data-row]').length, key: [...s.querySelectorAll('[data-key-row]')].some((r) => r.textContent.includes(${JSON.stringify(KEYNAME)})), unread: s.textContent.includes('Could not read what it may use') }; })()`, 20000);
  await clear(); await sleep(300); await shot('may-use-plain-http.png');
  check('㉖ «What it may use» is drawn whole: its kinds, the account the Task Group gives, the keys by their names', opened && !!mu && mu.kinds >= 5 && mu.key && !mu.unread, { opened, mu, says: mu ? null : await evalJs(`(document.querySelector(${JSON.stringify(SEC)}) || {}).textContent || 'no section'`) });
}

try { ws.close(); } catch { }
console.log(`\n${failed ? 'FAILED' : 'ALL PASS'} (${passed} passed, ${failed} failed)`);
process.exit(failed ? 1 : 0);
