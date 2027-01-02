#!/usr/bin/env node
// ROW B-1309, STEP A, IN A REAL PAGE: a window on a paired machine's conversation whose file became another one there and is past what a look
// fetches. A throwaway hub in a git worktree (own data/, a scratch HOME) + headless chrome over raw CDP; the machine is a folder of this
// run's own behind a stand-in `ssh` that answers the hub's looks for a transcript and nothing else. The fast twin is test-copy-stands.
//   ① a Claude conversation open in English: the file is replaced there, a look sees it, and the open window draws itself again: the line at the
//      end names the machine and says no time; the window is paged up to its first message; a small file put there lands, and the line goes
//   ② a Codex conversation of three files whose first one stands still: the line lies between that file's last answer and the next file
//   ③ that hub is started again under an open window: it keeps its line and is paged up from the same copy; then its socket is lost, the file lands
//      meanwhile, and the window hears of it on its next socket
//   ④ on a phone, in Chinese and in English
//   ⑤ that machine is away (row B-333c): a window is drawn from the copy, and its bar says from when it is, that the machine did not respond, and offers to ask it again
//   ⑥ it is back, and its program has cleared the file: a person presses that, and the bar says that the conversation was not found there; what was said stays on the screen
//   after ①, and on the phone: a small file takes the place of an ordinary window's file, and that window draws itself again from it (step A3)
//   after ③, and in ④ at each width: an agent too old to give lines (its refusal put in the hub's place: this machine has no agent) is named over
//   the list and under the search box, whole, each with the way to its update
// PNGs only into $VS_UI_SHOTS_DIR (the kit's `--shots`), one a scene, language and width.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratchDir, ONBOARDED_SOURCE, vncEnv, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 150) => { const t = Date.now() + ms; for (;;) { let v = null; try { v = await fn(); } catch { } if (v) return v; if (Date.now() > t) return null; await sleep(step); } };
const ZH = (await import('../src/lib/i18n-zh.js')).default, SHOTS = process.env.VS_UI_SHOTS_DIR || null;

const TMP = scratchDir('stmp-copy-stands-chrome'); fs.chmodSync(TMP, 0o700);
const VNC_ENV = await vncEnv(), [PORT, CDP_PORT] = await freePorts(2);
const root = mintRoot('copy-stands-wt'), wt = path.join(root, 't'), home = path.join(root, 'home'), bin = path.join(root, 'stub'), chromeHome = path.join(root, 'chrome-home'), far = path.join(root, 'far');
const CWD = '/srv/shop', STUDIO = 'h-studio', farClaude = path.join(far, '.claude', 'projects', '-srv-shop'), farCodex = path.join(far, '.codex', 'sessions', '2026', '12', '22');
for (const d of [bin, chromeHome, farClaude, farCodex, path.join(home, '.claude', 'projects'), path.join(home, '.claude', 'sessions'), path.join(home, '.codex', 'sessions'), path.join(home, '.config'), path.join(home, '.vibespace')]) fs.mkdirSync(d, { recursive: true });

// ── the machine: its `ssh` runs the hub's looks for a transcript (the search with its stat, the reads by `cat` and `tail`) over that folder, and ends any other command ──
fs.writeFileSync(path.join(bin, 'ssh'), `#!/bin/sh
for a; do last=$a; done
[ -e '${far}/.away' ] && exit 255
case "$last" in 'f=$(find '*|*'cat "$f"'*|*'tail -c +"$2" "$f"'*) HOME='${far}'; export HOME; exec /bin/sh -c "$last" ;; esac
exit 1
`, { mode: 0o755 });
/** a file put there as a program puts it, over the one that stands under that name; \`large\`: past what the hub fetches whole (a hole behind its text: no byte of it is ever read) */
const put = (dir, name, text, large = false) => { const beside = path.join(dir, name + '.new'); fs.writeFileSync(beside, text); if (large) fs.truncateSync(beside, 65 * 1048576); fs.renameSync(beside, path.join(dir, name)); };
let ids = 0, clock = Date.UTC(2026, 11, 22, 9);
const newId = () => `7b7b7b7b-0000-4000-8000-${String(++ids).padStart(12, '0')}`, SHOP = newId(), BASKET = newId(), TILL = newId(), CARTS = [newId(), newId(), newId()];
const turns = (id, n, what) => Array.from({ length: n }, (_, k) => k + 1).flatMap((i) => {
  const rec = (type, message) => JSON.stringify({ type, uuid: newId(), timestamp: new Date(clock += 1000).toISOString(), cwd: CWD, sessionId: id, message }) + '\n';
  return [rec('user', { role: 'user', content: `Question ${i}: what does step ${i} of ${what} do?` }), rec('assistant', { id: `msg_${id.slice(-4)}_${i}`, role: 'assistant', model: 'claude-opus-4-6', content: [{ type: 'text', text: `Step ${i} of ${what} reads the list and writes it back.` }] })];
}).join('');
const FIX = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/codex-taken-back-0.177.3.json'), 'utf8')).files, { codexFileIdOf, codexThreadIdOf } = require('../src/discovery-facts.js');
const PIECES = ['01', '25', '30'].map((t) => Object.keys(FIX).find((n) => codexFileIdOf(n).endsWith('0000000000' + t))), THREAD = codexThreadIdOf(PIECES[0]), textOf = (n) => FIX[n].join('\n') + '\n';
put(farClaude, SHOP + '.jsonl', turns(SHOP, 90, 'the shop')); put(farClaude, BASKET + '.jsonl', turns(BASKET, 3, 'the basket')); put(farClaude, TILL + '.jsonl', turns(TILL, 90, 'the till')); for (const n of PIECES) put(farCodex, n, textOf(n));

// ── the hub and the browser ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules')); fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'hosts.json'), JSON.stringify({ hosts: [{ id: STUDIO, name: 'Studio', user: 'nobody', host: 'studio.example.test', port: 22, createdAt: Date.now() }] }));
const ENV = { ...strippedEnv(), ...VNC_ENV }, boot = (log) => startHub({ root, tree: wt, port: PORT, log, env: { ...ENV, HOME: home, PATH: `${bin}:${ENV.PATH || process.env.PATH}`, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', NO_AUTO_UPDATE: '1' } });
let hub = boot('hub');
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--password-store=basic',
  '--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', `--user-data-dir=${path.join(root, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: TMP }), HOME: chromeHome } });
let ended = false; const end = () => { if (ended) return; ended = true; try { chrome.kill('SIGKILL'); } catch { } };
process.on('exit', end);
const pend = new Map(), pageErrors = [];
armWatchdog({ capMs: 240e3, exit: () => { end(); process.exit(1); }, pending: () => [...pend.keys()].map((id) => `CDP call #${id}`) });
await hub.ready();
const WebSocket = require('ws');
const target = await until(async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'), 30000, 250);
if (!target) { console.error('✗ chrome never exposed a CDP page target'); process.exit(1); }
const sock = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 }); await new Promise((r) => sock.on('open', r));
let seq = 0;
sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text || 'unknown'); });
const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq, tm = setTimeout(() => { pend.delete(id); rej(new Error('cdp timeout: ' + method)); }, 20000); pend.set(id, (m) => { clearTimeout(tm); m.error ? rej(new Error(m.error.message)) : res(m.result); }); sock.send(JSON.stringify({ id, method, params })); });
const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
const shots = [], shot = async (name) => { if (!SHOTS) return; await sleep(450); const r = await cdp('Page.captureScreenshot', { format: 'png' }); fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); shots.push(name); };

// ── the page ──
let lang = 'en'; const t = (k, p = {}) => (lang === 'zh' ? ZH[k] || k : k).replace(/\{(\w+)\}/g, (m, x) => (x in p ? String(p[x]) : m));
const LINE = "The file of this conversation on {machine} was replaced or rewritten, and it is too large to fetch whole. What shows here is this hub's last copy, as it stood before; it no longer matches that file.";
const PART = "The file this part of the conversation comes from was replaced or rewritten on {machine}, and it is too large to fetch whole. What shows above is this hub's last copy of it, as it stood before; it no longer matches that file.";
const OLD = 'Could not check for earlier messages: the VibeSpace agent on the machine this conversation runs on is too old to read them — reconnect the machine to upgrade it', OLD_SEARCH = 'The search could not finish: the VibeSpace agent on the machine this conversation runs on is too old to search its older messages — reconnect the machine to upgrade it';
const said = (k) => t(k, { machine: 'Studio' });
const VIEW = `([...(window.app.sessions?.values?.() || [])].filter((v) => v && v._messageList && v._viewAttachSpec && v._viewAttachSpec.backendSessionId === window.__conv).at(-1))`;
/** the list as it is drawn: each card's words, on one line */
const cards = () => ev(`[...${VIEW}._messageList.querySelectorAll('.chat-msg')].filter((e) => e.getClientRects().length > 0).map((e) => (e.querySelector('.chat-system-text') || e).textContent.replace(/\\s+/g, ' ').trim())`);
const at = (list, words) => list.findIndex((x) => x.includes(words));
await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
async function page(width, height, mobile, to) {
  lang = to;
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` }); await sleep(300);
  await ev(`(localStorage.setItem('vibespace.lang', ${JSON.stringify(to)}), window.__before = true)`); await cdp('Page.reload');
  // the page after the reload, never the one before; the machine's name is in its list before a line is drawn with it
  return until(() => ev(`!window.__before && !!(window.app && app.ws && app.ws.connected && app.sidebar) && !document.getElementById('loading-screen') && !!app.sidebar._hostsData?.hosts?.some((h) => h.id === ${JSON.stringify(STUDIO)})`), 40000, 250);
}
const open = async (conv, name, backend = 'claude') => { await ev(`(window.__conv = ${JSON.stringify(conv)}, app.viewSession(${JSON.stringify(conv)}, ${JSON.stringify(CWD)}, ${JSON.stringify(name)}, { backend: ${JSON.stringify(backend)}, backendSessionId: ${JSON.stringify(conv)}, hostId: ${JSON.stringify(STUDIO)} }), true)`); return until(async () => { const c = await cards(); return c.length > 1 ? c : null; }, 25000); };
/** a look at the machine by another road than this window's: a person's Retry (`press`), which asks the machine whenever it is pressed — an
 *  older page's own ask is held to one look in ten seconds a conversation, and the window asked one as it opened */
const look = async (conv, backend = 'claude') => (await fetch(`http://127.0.0.1:${PORT}/api/session-history-gap?${new URLSearchParams({ backend, backendSessionId: conv, cwd: CWD, host: STUDIO, press: '1' })}`)).status;
const toLine = () => ev(`([...${VIEW}._messageList.querySelectorAll('.chat-system-text')].find((e) => e.textContent.includes('Studio'))?.scrollIntoView({ block: 'center' }), true)`);
/** paged up until its first message is there: a page is asked for where a person scrolls */
const toTop = (words) => until(async () => { await ev(`(${VIEW}._messageList.dispatchEvent(new WheelEvent('wheel', { deltaY: -400 })), ${VIEW}._messageList.scrollTop = 0, true)`); const c = await cards(); return at(c, words) >= 0 ? c : null; }, 25000, 300);
/** the hub's answer for an old agent, put in its place: what a search says, the row over the list, each whole on the screen; the row's door is pressed */
const aged = async (conv, name, width) => {
  await open(conv, name); await ev(`(async () => { const real = window.fetch; window.fetch = (u, ...a) => (String(u).includes('/api/session-history-gap?') ? Promise.resolve(new Response(JSON.stringify({ error: 'device-agent-old', code: 'device-agent-old' }), { status: 503, headers: { 'content-type': 'application/json' } })) : real(u, ...a)); const v = ${VIEW}; await v._gapMinimapWait; v._gapProbeFailed = null; v._noEarlierSaid = false; await v._initGapMinimap({ press: true }); return true; })()`);   // the window's own probe first: one that is out keeps a second from being asked
  const whole = (outer) => `(() => { const r = ${outer}, d = r && r.querySelector('.agent-update-door'); if (!d) return null; const a = r.getBoundingClientRect(), b = d.getBoundingClientRect(); return { said: r.textContent, whole: a.left >= 0 && a.right <= innerWidth && b.left >= a.left && b.right <= a.right && b.bottom <= a.bottom && document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2) === d, high: Math.round(a.height) }; })()`;
  let bar = null; await ev(`(${VIEW}._search.open(), ${VIEW}._search._input.value = 'Step', ${VIEW}._search._executeSearch('Step'), true)`);
  const found = await until(async () => { bar = await ev(whole(`${VIEW}._search._searchStatus`)); return bar?.whole && bar.high < 120; }, 10000);
  await shot(`agent-old-search-${lang}-${width}.png`); await ev(`(${VIEW}._search._bar.querySelector('.chat-search-close').click(), true)`);
  const ROW = `${VIEW}._container.querySelector('.chat-history-status[data-kind="error"]')`; let row = null;
  const seen = await until(async () => { await ev(`(${VIEW}._messageList.dispatchEvent(new WheelEvent('wheel', { deltaY: -400 })), ${VIEW}._messageList.scrollTop = 0, true)`); row = await ev(whole(ROW)); return row?.whole; }, 15000, 300);
  await shot(`agent-old-${lang}-${width}.png`); await ev(`(window.__tab = app.sidebar._activeTab, ${ROW}?.querySelector('.agent-update-door')?.click(), true)`);
  const sheet = await until(() => ev(`app.sidebar.isOpen && app.sidebar._activeTab === 'mounts' && [...document.querySelectorAll('.mounts-row[data-host-id]')].some((r) => r.dataset.hostId === ${JSON.stringify(STUDIO)} && r.getClientRects().length > 0)`), 10000);
  await ev('(app.isMobile || app.sidebar._railShow?.(window.__tab), true)');   // the side panel as it was
  ok(!!found && bar.said.includes(t(OLD_SEARCH)) && bar.said.includes(t('Update its agent…')), `an agent too old to give lines (${lang}, ${width}): a search says so under its box, whole, with the way to its update`, bar);
  ok(!!seen && row.said.includes(t(OLD)) && row.said.includes(t('Update its agent…')) && !!sheet, `…and so does the row over the list; its press opens Remote, where that machine's row and its agent's doors stand`, { row, sheet });
};
/** an ordinary window, and a small file that takes the place of the one it was drawn from: nobody touches the window, and it is the new file's */
const lands = async (conv, name, width) => {
  put(farClaude, conv + '.jsonl', turns(conv, 5, 'the cart')); const before = await open(conv, name);
  put(farClaude, conv + '.jsonl', turns(conv, 6, 'the new cart')); await look(conv);
  const after = await until(async () => { const c = await cards(); return at(c, 'Step 6 of the new cart') >= 0 ? c : null; }, 15000), AGAIN = t('This history was read again while this window was open, so the window is drawn again from it.');
  const says = await ev(`${VIEW}._container.querySelector('.chat-history-status')?.textContent || ''`);
  ok(!!before && at(before, 'Step 5 of the cart') >= 0 && !!after && after.length === 12 && after.every((x) => x.includes('the new cart')) && says.includes(AGAIN), `a small file takes the place of an ordinary window's file (${lang}, ${width}): the window draws itself again from it, every card, and says so in a passing line`, { before: (before || []).slice(-2), after: after || await cards(), says });
  await shot(`landed-${lang}-${width}.png`);
};
const bottom = () => ev(`(${VIEW}._messageList.scrollTop = ${VIEW}._messageList.scrollHeight, true)`);

try {
  console.log('① a Claude conversation, open while its file is replaced');
  const up = await page(1280, 800, false, 'en'), first = up ? await open(SHOP, 'Shop page') : null;
  ok(!!first && at(first, 'Step 90 of the shop') >= 0 && at(first, 'replaced or rewritten') < 0, 'it opens from the machine, with no line', { up, first: (first || []).slice(-3) });
  put(farClaude, SHOP + '.jsonl', turns(SHOP, 4, 'the new shop'), true);
  const status = await look(SHOP), drawn = await until(async () => { const c = await cards(); return at(c, said(LINE)) >= 0 ? c : null; }, 15000), end1 = drawn && drawn.length - 1;
  ok(!!drawn && at(drawn, said(LINE)) === end1 && at(drawn, 'Step 90 of the shop') === end1 - 1 && at(drawn, 'the new shop') < 0, 'a look sees another file past the bound: the open window draws itself again, and its last line says so and names the machine', { status, tail: (drawn || await cards()).slice(-3) });
  const WAITS = `(document.body.innerText.match(/Trying again|not loaded yet/g) || []).length`, waits = await ev(WAITS), there = await ev(`(() => { const e = document.body.appendChild(document.createElement('div')); e.textContent = 'Trying again at 9:00'; try { return ${WAITS}; } finally { e.remove(); } })()`), quiet = await ev(`({ code: ${VIEW}._reask && ${VIEW}._reask.code, in: Math.round((${VIEW}._reask.due - Date.now()) / 1000) })`);
  ok(waits === 0 && there === 1 && quiet.code === 'copy-stands' && quiet.in > 40, 'no time is promised and no press is asked for; the window asks by itself, a minute on (such words, put there, are found)', { waits, there, quiet });
  await sleep(6500); await bottom(); await shot('claude-en-1280.png');   // the word that the window was drawn again is gone after six seconds
  const top = await toTop('Question 1: what does step 1 of');
  ok(!!top && at(top, 'the new shop') < 0, 'it is paged up to its first message, every page from the same copy', (top || await cards()).slice(0, 3));
  put(farClaude, SHOP + '.jsonl', turns(SHOP, 4, 'the new shop'));
  await ev(`(${VIEW}._reaskEvent({ type: 'due' }), true)`);   // the minute is over
  const landed = await until(async () => { const c = await cards(); return at(c, 'Step 4 of the new shop') >= 0 ? c : null; }, 20000);
  ok(!!landed && at(landed, 'replaced or rewritten') < 0 && at(landed, 'Step 90 of the shop') < 0, 'a file the hub can fetch stands there: the window\'s own ask brings it, and the line is gone', (landed || await cards()).slice(-3));

  await lands(CARTS[0], 'Cart page', 1280);

  console.log('② a Codex conversation of three files, its first one replaced');
  const whole = await open(THREAD, 'Counting', 'codex'), order = (c) => ['VS-A11', said(PART), 'VS-U15', 'VS-A101'].map((w) => at(c, w));
  put(farCodex, PIECES[0], textOf(PIECES[0]).replace(/VS-U11/g, 'VS-U81'), true); await look(THREAD, 'codex');
  const part = await until(async () => { const c = await cards(); return at(c, said(PART)) >= 0 ? c : null; }, 15000), places = order(part || []);
  ok(!!whole && order(whole)[1] === -1 && !!part && places.every((x, i) => x >= 0 && (!i || x > places[i - 1])) && places[1] === places[0] + 1, 'the line lies between that file\'s last answer and the next file; what came later is read as ever', { places, part });
  await sleep(6500); await toLine(); await shot('codex-en-1280.png');

  console.log('③ the hub started again, and a socket that was lost, under an open window');
  const till = await open(TILL, 'Till page'); put(farClaude, TILL + '.jsonl', turns(TILL, 4, 'the new till'), true); await look(TILL);
  const stood = await until(async () => at(await cards(), said(LINE)) >= 0, 15000), lines = (c) => (c || []).filter((x) => x.includes(said(LINE))).length;
  await ev('(window.__was = app.ws.ws, true)'); hub.stop({ hubOnly: true }); hub = boot('hub2');
  const up2 = await hub.ready(), back = await until(() => ev('app.ws.ws !== window.__was && app.ws.connected === true'), 40000); await sleep(1500);   // what the new socket brings is drawn
  const goes = await cards(), first3 = await toTop('Question 1: what does step 1 of the till');
  ok(!!till && !!stood && up2 && !!back && lines(goes) === 1 && at(goes, 'Step 90 of the till') >= 0 && at(goes, said(LINE)) === at(goes, 'Step 90 of the till') + 1, 'the hub is started again: the window goes on with its one line, behind its last answer', { stood, up2, back, tail: goes.slice(-3) });
  ok(!!first3 && at(first3, 'the new till') < 0, 'and is paged up to its first message from the same copy', (first3 || await cards()).slice(0, 3)); await bottom();
  // the page makes no new socket until the file has landed here by another road's look
  await ev('(app.ws.connect = () => { }, app.ws.ws.close(), true)');
  const lost = await until(() => ev('app.ws.connected !== true'), 10000); put(farClaude, TILL + '.jsonl', turns(TILL, 4, 'the new till')); await look(TILL); await sleep(600);
  const unheard = at(await cards(), 'the new till') < 0; await ev('(delete app.ws.connect, app.ws.connect(), true)');
  const heard = await until(async () => { const c = await cards(); return at(c, 'Step 4 of the new till') >= 0 ? c : null; }, 40000);
  ok(!!lost && unheard && !!heard && lines(heard) === 0 && at(heard, 'of the till reads') < 0, 'its socket is lost, and the file lands meanwhile: the window hears nothing of it, and on its next socket it is drawn again from the new file, with no line', { lost, unheard, tail: (heard || await cards()).slice(-3) });

  await aged(TILL, 'Till page', 1280);

  console.log('④ Chinese, and a phone');
  await page(1280, 800, false, 'zh'); const zh = await open(THREAD, '计数', 'codex');
  ok(!!zh && at(zh, said(PART)) >= 0 && said(PART) !== PART.replace('{machine}', 'Studio'), 'a window opened anew says it in Chinese', zh); await toLine(); await shot('codex-zh-1280.png');
  put(farClaude, BASKET + '.jsonl', turns(BASKET, 3, 'the basket')); const small = await open(BASKET, '购物篮');
  put(farClaude, BASKET + '.jsonl', turns(BASKET, 2, 'the new basket'), true); await look(BASKET);
  const zh2 = await until(async () => { const c = await cards(); return at(c, said(LINE)) >= 0 ? c : null; }, 15000);
  ok(!!small && !!zh2 && at(zh2, said(LINE)) === zh2.length - 1, 'and so does an open Claude one', zh2 || await cards()); await sleep(6500); await bottom(); await shot('claude-zh-1280.png'); await aged(TILL, '收银台', 1280);
  for (const to of ['zh', 'en']) {
    await page(390, 844, true, to); const c = await open(BASKET, to === 'zh' ? '购物篮' : 'Basket'), wide = await ev(`(() => { const l = ${VIEW}._messageList; return l.scrollWidth - l.clientWidth; })()`);
    ok(!!c && at(c, said(LINE)) === c.length - 1 && wide <= 0, `on a phone (${to}): the line is whole, nothing runs out of the list`, { tail: (c || []).slice(-2), wide }); await bottom(); await shot(`claude-${to}-390.png`);
    await open(THREAD, to === 'zh' ? '计数' : 'Counting', 'codex'); await toLine(); await shot(`codex-${to}-390.png`);
    await lands(CARTS[to === 'zh' ? 1 : 2], to === 'zh' ? '购物车' : 'Cart page', 390);
    await aged(TILL, to === 'zh' ? '收银台' : 'Till page', 390);
  }

  console.log('⑤ the machine is away');
  fs.writeFileSync(path.join(far, '.away'), ''); const AWAY = (to) => { lang = to; return said('Copy from {time}. Device {machine} did not respond.').split('{time}'); };
  for (const [to, width, mobile] of [['zh', 1280, false], ['en', 1280, false], ['zh', 390, true], ['en', 390, true]]) {
    await page(width, mobile ? 844 : 800, mobile, to); const c = await open(CARTS[0], to === 'zh' ? '购物车' : 'Cart page'), [pre, post] = AWAY(to);
    const bar = await until(() => ev(`(() => { const r = ${VIEW}._container.querySelector('.chat-resume-bar'), x = r && r.textContent.replace(/\\s+/g, ' '); if (!x || !x.includes(${JSON.stringify(post.trim())})) return null; const b = r.getBoundingClientRect(); return { x, whole: b.left >= 0 && b.right <= innerWidth && r.scrollWidth <= r.clientWidth, high: Math.round(b.height) }; })()`), 15000);
    ok(!!c && at(c, 'Step 6 of the new cart') >= 0 && !!bar && bar.x.includes(pre.trim()) && /\d{1,2}:\d{2}/.test(bar.x) && bar.x.includes(said('Reconnect to {machine}')) && !bar.x.includes(said('Resume on {machine}')) && bar.whole, `the copy is drawn (${to}, ${width}), and its bar says from when it is and that the machine did not respond, and offers to ask it again, not to go on there`, { bar, tail: (c || []).slice(-1) }); await shot(`old-copy-${to}-${width}.png`);
  }
  console.log('⑥ it is back, and its program has cleared the file');
  fs.rmSync(path.join(far, '.away')); fs.rmSync(path.join(farClaude, `${CARTS[0]}.jsonl`));
  for (const [to, width, mobile] of [['zh', 1280, false], ['en', 1280, false], ['zh', 390, true], ['en', 390, true]]) {
    await page(width, mobile ? 844 : 800, mobile, to); lang = to; const c = await open(CARTS[0], to === 'zh' ? '购物车' : 'Cart page'), post = said('Copy from {time}. This conversation was not found on device {machine}.').split('{time}')[1].trim();
    const words = () => ev(`(() => { const r = ${VIEW}._container.querySelector('.chat-resume-bar'); return r && r.textContent.replace(/\\s+/g, ' '); })()`), first = await until(words), pressed = !!first && first.includes(said('Reconnect to {machine}')); if (pressed) await ev(`${VIEW}._container.querySelector('.chat-resume-btn').click()`);
    const bar = await until(async () => { const x = await words(); return x && x.includes(post) ? x : null; }), still = await ev(`${VIEW}._messageList.textContent.includes('Step 6 of the new cart')`);
    ok((width === 1280 && to === 'zh' ? pressed : true) && !!bar && bar.includes(said('Try again')) && !bar.includes(said('Resume on {machine}')) && still && !!c, `${pressed ? 'a press asks it at once' : 'it is asked as the window opens'}, and the bar says that it was not found there (${to}, ${width}): ${bar}`, { first, bar, still }); await shot(`gone-there-${to}-${width}.png`);
  }
  ok(pageErrors.length === 0, 'no page exception in the whole run', pageErrors.slice(0, 3));
} catch (e) { ok(false, 'the suite threw: ' + ((e && e.stack) || e)); }
if (SHOTS) console.log(`  PNGs (${shots.length}) in ${SHOTS}: ${shots.join(' ')}`);
report();
