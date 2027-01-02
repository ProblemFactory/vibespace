#!/usr/bin/env node
// B-5ab4 step 3A U2 (lane lg-providers) — HEAVY (chrome, zero vendor calls, no product server): WHAT A PERSON SEES OF THE
// EARLIER-MESSAGES WALK on the account card. The REAL renderChannelsPanel (an esbuild iife of the tree — the
// test-channel-reauth-line harness) in headless chrome over a stub HTTP server, TWELVE accounts, one a scene: never started,
// fetching, a wait, a HOLD (the one writer's own phase, 主开发 r7394 (1): «paused», never «fetching»), stopped (with the logs'
// size), done, done with conversations ended early, the writer's own end («counters-full»), the hub keeping history bounded, a record of another shape held in place (主开发 r7509),
// nothing earlier at a vendor (agents); and B-5ab4 unit 3's C4c (lane lg-providers, 主开发 r9356): SIX MAIL ACCOUNTS of the all-mail walk —
// never pressed (its first words: the rate from held numbers, «ordered by when each thread began»), fetching, ended at the manifest's bound,
// a mailbox identity not known (no switch), and (主开发 r9523) DONE — what it fetched, named, and how a new fetch takes more — and ENDED
// with its press — what that press fetches now. ① each card (opened by its head: a healthy account folds by default) — its walk lines and its switch, in en
// and zh, desk (1100 px) and phone (390 px): the words, the one switch where a walk can run, none where it cannot, no
// percentage, nothing wider than the screen, a 36 px target on the phone; ② the switch presses the walk's own route (start on
// the never-started card, stop on the fetching one) and nothing else; ③ CONTROL (the bundle rebuilt without the walk's
// lines): ① is red. ④ B-f37d C5 unit C's second follow (主开发 r9879 (5), (3)): three accounts with an older-mail archive — not read, a
// read that failed, all mail in the archive: the card's words, its «N+» count, no «No conversations yet» over an archive; two
// CONTROLS (the bundle without the not-read words; the old hint unguarded). VS_UI_SHOTS_DIR=<dir> (the kit's --shots) writes, in its test-channel-walk-card-ui folder, desk-en.png, desk-zh.png, phone-en.png and phone-zh.png (the pictures of the line,
// 主开发 r7403 (1)).
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { startChrome } from './cdp-page-target.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channel-walk-card-ui'); fs.chmodSync(SCRUB_TMP, 0o700);

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channel-walk-card-ui') : '';   // the kit's --shots (主开发 r7094) hands VS_UI_SHOTS_DIR
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── the bundle: the REAL panel of the tree (patch = {from, to} rewrites channels-panel.js for the control)
const esbuild = require(path.join(repo, 'node_modules/esbuild'));
const dir = scratch('chan-walk-card');
async function bundle(name, patch = null) {
  const entry = `import { renderChannelsPanel } from ${JSON.stringify(path.join(repo, 'src/lib/channels-panel.js'))};
const hs = new Set();
const app = { ws: { onGlobal: (h) => { hs.add(h); return () => hs.delete(h); }, offGlobal: (h) => hs.delete(h), onStateChange() {}, offStateChange() {} },
  wm: { windows: new Map(), createWindow() { throw new Error('no wm in this harness'); } }, openChannel: (a, id) => { window.__opened = [a, id]; } };
renderChannelsPanel(app, document.getElementById('host'));`;
  const plugins = patch ? [{ name: 'patch', setup(b) { b.onLoad({ filter: /channels-panel\.js$/ }, (a) => { const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(patch.from)) throw new Error('patch anchor missing'); return { contents: s.replace(patch.from, patch.to), loader: 'js' }; }); } }] : [];
  await esbuild.build({ stdin: { contents: entry, resolveDir: repo, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(dir, name), loader: { '.css': 'empty' }, logLevel: 'error', plugins });
}
await bundle('after.js');
await bundle('nowalk.js', { from: '    const wl = chanCaps.walkLines(a, {', to: '    const wl = { lines: [], verb: null } || chanCaps.walkLines(a, {' }).catch((e) => ok(false, 'CONTROL bundle (no walk lines)', e.message));
// r7958: the cure's first form — the walk drawn on a CONNECTED card only (the three held cards would say nothing and have no Stop)
await bundle('connonly.js', { from: '  const walkOn = !!(a.walk && a.walk.on);', to: '  const walkOn = false;' }).catch((e) => ok(false, 'CONTROL bundle (connected only)', e.message));

// B-f37d C5 unit C's second follow (主开发 r9879 (5), (3)): ④'s controls — the card without its not-read words; the old empty hint unguarded
await bundle('nonote.js', { from: "    else if (st0 === 'unread') words.push(", to: "    else if (false) words.push(" }).catch((e) => ok(false, 'CONTROL bundle (no not-read words)', e.message));
await bundle('hint.js', { from: ' && !archiveNotReady(a.archive)) rows.appendChild(', to: ') rows.appendChild(' }).catch((e) => ok(false, 'CONTROL bundle (the empty hint unguarded)', e.message));

// ── the stub server (synthesized — never anyone's data)
const NOW = Date.now(), H = 3600e3, DAY = 86400e3, MB = 1048576;
const OLDEST = NOW - 400 * DAY;
const acct = (id, kind, label, extra = {}) => ({ id, kind, label, connectable: true, enabled: true, auth: { state: 'connected', user: 'Member' }, authState: 'ok', authCause: null, authSince: null, presets: [], credentials: [], walkKind: 'older-pager', walkWhy: null, walkBounded: false, walk: null, walkLogBytes: null, ...extra });
const view = (extra) => ({ on: true, by: 'owner', at: NOW - 2 * H, scope: 'account', phase: 'running', convs: { done: 3, all: 12, failed: 0 }, oldestAt: OLDEST, fetched: 420, waitingSince: null, waitingWhy: null, waitingUntil: null, waitingFacts: null, limit: null, doneAt: null, endedAt: null, ...extra });
const mailView = (extra) => ({ kind: 'all-mail', on: false, phase: null, why: null, until: null, facts: null, counts: null, startedAt: 0, endedAt: null, share: { pct: 25, unitsPerMin: 750, of: 3000 }, perDay: 53731, archived: false, archiveBytes: 0, ownerKnown: true, ...extra });
const mailCounts = (landed, unnamed = 0) => ({ listed: landed + unnamed, skipped: 0, named: landed + unnamed, unnamed, landed, landings: Math.ceil(landed / 2048) });
const SCENES = [
  acct('slack:never', 'slack', 'Slack never'),
  acct('slack:run', 'slack', 'Slack run', { walk: view({}) }),
  acct('slack:wait', 'slack', 'Slack wait', { walk: view({ phase: 'wait', waitingSince: NOW - 60e3, waitingWhy: 'vendor-limit', waitingUntil: NOW + 30 * 60e3 }) }),
  acct('slack:held', 'slack', 'Slack held', { walk: view({ phase: 'hold', waitingSince: NOW - 60e3, waitingWhy: 'index-held' }) }),
  acct('slack:stopped', 'slack', 'Slack stopped', { walk: view({ on: false, phase: 'stopped', endedAt: NOW - H }), walkLogBytes: 3 * MB }),
  acct('slack:done', 'slack', 'Slack done', { walk: view({ on: false, phase: 'done', convs: { done: 12, all: 12, failed: 0 }, fetched: 1800, doneAt: NOW - H }) }),
  acct('slack:early', 'slack', 'Slack early', { walk: view({ on: false, phase: 'done', convs: { done: 12, all: 12, failed: 2 }, fetched: 1500, doneAt: NOW - H }) }),
  acct('slack:full', 'slack', 'Slack full', { walk: view({ on: false, phase: 'ended', limit: { code: 'counters-full', words: 'more than 64 conversations carry a pending count at once — the walk ended there; fetching again starts it anew', at: NOW - H }, endedAt: NOW - H }) }),
  acct('slack:bounded', 'slack', 'Slack bounded', { walkBounded: true }),
  acct('slack:foreign', 'slack', 'Slack foreign', { walk: view({ on: false, phase: 'hold', foreign: true, waitingWhy: 'record-unknown', convs: { done: 0, all: 0, failed: 0 }, fetched: 0, oldestAt: null }) }),
  // 主开发 r7863 (1): WHAT A PERSON SWITCHED ON, THE PERSON CAN SEE AND STOP — a walk that is on, on an account that is not connected
  acct('slack:signin', 'slack', 'Slack sign-in', { auth: { state: 'expired', user: 'Member', why: 'needs-reauth' }, authState: 'expired', walk: view({ phase: 'hold', waitingSince: NOW - 60e3, waitingWhy: 'sign-in' }) }),
  acct('slack:vault', 'slack', 'Slack vault', { auth: { state: 'vault-locked', user: 'Member' }, authState: 'vault-locked', walk: view({ phase: 'hold', waitingSince: NOW - 60e3, waitingWhy: 'vault-locked' }) }),
  acct('slack:off', 'slack', 'Slack off', { enabled: false, walk: view({ phase: 'hold', waitingSince: NOW - 60e3, waitingWhy: 'disabled' }) }),
  // 主开发 r7958 (2): A WALK THAT IS ON HAS ITS STOP IN EVERY STATE — on a hub since switched to bounded keeping
  acct('slack:boundedon', 'slack', 'Slack bounded on', { walkBounded: true, walk: view({ phase: 'hold', waitingSince: NOW - 60e3, waitingWhy: 'bounds' }) }),
  acct('agents:a', 'agents', 'Agents', { walkKind: null, walkWhy: 'made-here' }),
  // B-5ab4 unit 3, C4c: the mail account's walk lands cold — the engine's coldWalkView as the card reads it
  acct('gmail:a', 'gmail', 'Gmail', { walkKind: 'all-mail', walk: mailView({}) }),
  acct('gmail:on', 'gmail', 'Gmail on', { walkKind: 'all-mail', walk: mailView({ on: true, phase: 'running', counts: mailCounts(4096, 3), startedAt: NOW - 2 * H, archived: true, archiveBytes: 1.2 * MB }) }),
  acct('gmail:full', 'gmail', 'Gmail full', { walkKind: 'all-mail', walk: mailView({ phase: 'ended', why: 'manifest-full', counts: mailCounts(2048), endedAt: NOW - H, archived: true }) }),
  acct('gmail:unknown', 'gmail', 'Gmail unknown', { walkKind: 'all-mail', walk: mailView({ ownerKnown: false }) }),
  // 主开发 r9523 (the short round's must): AFTER AN END there is no next page — the done card names what it fetched (the setting it listed
  // under) and how a new fetch takes more; an end that offers its press names what that press fetches NOW (the setting widened since)
  acct('gmail:done', 'gmail', 'Gmail done', { walkKind: 'all-mail', walk: mailView({ phase: 'done', counts: mailCounts(2147, 2), endedAt: NOW - H, archived: true, covered: { scope: 'inbox', labels: '', query: '' } }) }),
  acct('gmail:failed', 'gmail', 'Gmail failed', { walkKind: 'all-mail', options: { scope: 'all' }, walk: mailView({ phase: 'ended', why: 'failed', counts: mailCounts(300), endedAt: NOW - H, archived: true, covered: { scope: 'inbox', labels: '', query: '' } }) }),
];
let adapters = SCENES;
const rowsOf = (id, n) => Array.from({ length: n }, (_, i) => ({ key: `${id}/c${i}`, adapterId: id, id: 'c' + i, title: `Room ${i + 1}`, kind: 'group', lastAt: NOW - (i + 1) * 0.7 * H, lastText: `note ${i + 1}`, unread: 0, freshness: { state: 'live', seconds: 30 } }));
let convs = adapters.flatMap((a) => rowsOf(a.id, 2));
const digestNow = () => ({ adapters, kinds: [], counts: { all: convs.length, byAdapter: Object.fromEntries(adapters.map((a) => [a.id, convs.filter((c) => c.adapterId === a.id).length])) }, heads: Object.fromEntries(adapters.map((a) => [a.id, convs.filter((c) => c.adapterId === a.id).map((c) => c.key)])), conversations: convs });
const files = { '/style.css': [path.join(repo, 'public/style.css'), 'text/css'] };
const posts = [];   // every write the page made: [method, path]
const HELD_ROWS = new Set(['mail:unread', 'mail:allold']), heldRes = [];   // ④: the not-read cards' pages, answered only at the leg's end
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const json = (o, st = 200) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (u.pathname === '/') { const lang = u.searchParams.get('lang') === 'zh' ? 'zh' : 'en'; res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(`<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/style.css"><style>body{margin:0;background:var(--bg-root)} #win{background:var(--bg-window);width:${u.searchParams.get('w') || '520px'};min-height:100vh;box-sizing:border-box;padding:10px 8px}</style><script>try{localStorage.setItem('vibespace.lang',${JSON.stringify(lang)})}catch{}</script></head><body><div id="win"><div id="host" class="rail-panel rail-panel-channels chan-window"></div></div><script src="/${u.searchParams.get('b') || 'after.js'}"></script></body></html>`); return; }
  if (/^\/[a-z]+\.js$/.test(u.pathname) && fs.existsSync(path.join(dir, u.pathname.slice(1)))) { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(fs.readFileSync(path.join(dir, u.pathname.slice(1)))); return; }
  if (files[u.pathname]) { res.writeHead(200, { 'Content-Type': files[u.pathname][1] }); res.end(fs.readFileSync(files[u.pathname][0])); return; }
  if (u.pathname === '/api/channels') return json(digestNow());
  if (u.pathname === '/api/channels/rows' && HELD_ROWS.has(u.searchParams.get('adapter') || '')) { heldRes.push(res); return; }   // ④: the page asked, held — the card read before any answer
  // r10017 (R3): the hub's own road for a failed account's page — 200 with its rows and the account's state «failed» (never a 503)
  if (u.pathname === '/api/channels/rows' && (u.searchParams.get('adapter') || '') === 'mail:failed') return json({ rows: [], next: null, total: 2, archive: { accounts: [{ id: 'mail:failed', state: 'failed', code: 'archive-unreadable' }] } });
  if (u.pathname === '/api/channels/rows') { const ad = u.searchParams.get('adapter') || u.searchParams.get('adapterId') || ''; const rows = convs.filter((c) => !ad || c.adapterId === ad); return json({ rows, next: null, total: rows.length }); }
  if (u.pathname === '/api/channel-groups') return json({ groups: [] });
  if (u.pathname === '/api/user-state') { if (req.method === 'GET') return json({}); req.on('data', () => {}); req.on('end', () => json({ ok: true })); return; }
  const wk = /^\/api\/channels\/([^/]+)\/walk(\/stop)?$/.exec(u.pathname);
  if (wk && req.method === 'POST') { posts.push([req.method, u.pathname]); req.on('data', () => {}); req.on('end', () => json({ walk: { ...view({}), on: !wk[2] } })); return; }
  if (req.method !== 'GET') posts.push([req.method, u.pathname]);
  json({ error: 'not in this harness' }, 404);
});
const PORT = await freePort();
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const CDP_PORT = await freePort();
const chromeDir = scratch('chan-walk-card-chrome');
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const { child: chrome } = await startChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${chromeDir}`, 'about:blank'], { wait: 'browser', suite: 'test-channel-walk-card-ui', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });   // the browser door (test-architecture §47h)
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { srv.close(); } catch {} for (const d of [chromeDir, dir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
const WebSocket = require(path.join(repo, 'node_modules/ws'));
async function page(w, h, query) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?${query}` });
  // the page's own fact: every account's section drawn (a wait on what the page says, never a count of turns)
  for (let i = 0; i < 80; i++) { await sleep(150); if (await ev(`document.querySelectorAll('.chan-account[data-adapter]').length === ${adapters.length}`).catch(() => false)) break; }
  // nothing here needs the person, so the Accounts band and each healthy account's section are FOLDED by default (lane
  // channels-fold-default) — the person opens the band, then the account, by their heads; the walk's lines live under them
  const OPENALL = `(() => { const pa = document.querySelector('[data-part="accounts"].chan-part-collapsed > .chan-part-head'); if (pa) pa.click(); for (const h of document.querySelectorAll('.chan-account.chan-collapsed[data-adapter] > .chan-sec-head')) h.click(); return (document.querySelector('[data-part="accounts"].chan-part-collapsed') ? 1 : 0) + document.querySelectorAll('.chan-account.chan-collapsed[data-adapter]').length; })()`;
  for (let i = 0; i < 20; i++) { if ((await ev(OPENALL)) === 0) break; await sleep(150); }   // r7863: the loops end on the page's own facts — no padding after them
  const shot = async (file) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const [ww, hh] = await ev(`(() => { const b = document.getElementById('win').getBoundingClientRect(); return [Math.ceil(b.width), Math.ceil(b.height)]; })()`);
    // the WHOLE page painted (a capture past the viewport leaves the cards below it unpainted — the first pictures showed four of
    // twelve): the viewport made as tall as the page for the shot, two frames waited, then the size of the scene given back
    await cdp('Page.bringToFront');   // a picture is of the page in front (test-ci-gate §2o): every scene's page is a tab of its own
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: Math.max(h, hh), deviceScaleFactor: 2, mobile: w < 600 });
    await ev('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))');
    const r = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: ww, height: hh, scale: 1 } });
    fs.writeFileSync(path.join(SHOTS, file), Buffer.from(r.result.data, 'base64'));
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 600 });
  };
  return { ev, shot, close: () => { try { ws.close(); } catch {} } };
}

// every account section's walk lines as drawn: their words, the switch (its words, its verb, its size), the widths
const CARDS = `(() => {
  const out = {};
  for (const s of document.querySelectorAll('.chan-account[data-adapter]')) {
    const ls = [...s.querySelectorAll('[data-chan-walk]')];
    const v = s.querySelector('[data-chan-walk-verb]');
    out[s.dataset.adapter] = {
      lines: ls.map((n) => { const c = n.cloneNode(true); for (const b of c.querySelectorAll('button')) b.remove(); return c.textContent.trim(); }),
      shown: ls.every((n) => n.getBoundingClientRect().height > 0), right: Math.max(0, ...ls.map((n) => Math.round(n.getBoundingClientRect().right))),
      verb: v ? v.dataset.chanWalkVerb : null, btn: v ? v.textContent.trim() : null, btnH: v ? Math.round(v.getBoundingClientRect().height) : 0, btnRight: v ? Math.round(v.getBoundingClientRect().right) : 0,
    };
  }
  return { cards: out, vw: document.documentElement.clientWidth, sw: document.documentElement.scrollWidth };
})()`;
// THE WORDS, per language (en = the keys; zh = the tree's dictionary, quoted here as the person reads them)
const W = {
  en: { never: /^Earlier messages are fetched only as you scroll up\.$/, start: 'Fetch all earlier messages', stop: 'Stop',
    run: /^Fetching earlier messages — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+?$/,
    wait: /^Fetching earlier messages — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — the vendor said its limit — waiting the time it asked$/,
    held: /^Fetching earlier messages is paused — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — the channels are paused on this hub$/,
    stopped: [/^Fetching earlier messages stopped — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+?$/, /^3 MB of messages kept on this hub for this account$/],
    done: /^All earlier messages are here \(as far as the vendor serves them\) — 12 of 12 conversations done, 1800 messages fetched/,
    early: /^Fetching earlier messages finished — some conversations ended early — 12 of 12 conversations done \(2 ended early\), 1500 messages fetched/,
    full: /^Fetching earlier messages ended: too many conversations waited at once — fetching again starts anew$/,
    bounded: /^Keeping is bounded on this hub, so earlier messages are not fetched/, made: /made here/,
    mailStart: 'Fetch all earlier mail',
    mailNever: /^Fetch all earlier mail: every earlier thread's title, people and date is read in the background, so new mail always comes first — about 53,731 threads a day, at the 750 vendor units a minute this account gives the background$/,
    mailOrder: /^The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it\. It goes on in the background, also after a restart, until you stop it; nothing is deleted\.$/,
    mailCovers: /^It fetches what this account's Mailbox setting covers: Inbox\. To fetch more, widen that setting in this account's settings; a change applies from the next page, and nothing already kept is removed\.$/,
    mailOn: /^Fetching earlier mail — 4,096 threads kept · about 53,731 threads a day, at the 750 vendor units a minute this account gives the background$/,
    mailUnread: /^3 threads could not be read so far$/,
    mailFull: /^Fetching earlier mail ended: the archive holds at most 16,384 landings and is full — nothing was dropped — 2,048 threads kept$/,
    mailDone: /^All earlier mail is listed — 2,147 threads kept$/, mailDoneUnread: /^2 threads could not be read — a new fetch lists them again$/,   // r9523
    mailFetched: /^It fetched what this account's Mailbox setting covers: Inbox\. To fetch more, widen that setting, then fetch again — a new fetch skips what is kept\.$/,
    mailFailed: /^Fetching earlier mail ended: it could not go on — 300 threads kept$/,
    mailNow: /^A new fetch takes what this account's Mailbox setting covers now: All mail \(not spam or trash\); to fetch more, widen that setting first — what is kept is skipped\.$/,
    mailUnknown: /^This account's mailbox identity is not known, so its earlier mail cannot be kept — sign in to it again\.$/,
    foreign: /^This account's earlier-messages record is of a kind this version does not read — it is kept as it is, and nothing is fetched\.$/,
    signin: /^Fetching earlier messages is paused — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — the sign-in expired — sign in again on this account$/,
    vault: /^Fetching earlier messages is paused — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — the vault is locked$/,   // r7958: the cause alone — the card's own line says the way
    off: /^Fetching earlier messages is paused — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — disabled$/,   // r7958: the card's own word, one word for one state
    boundedon: /^Fetching earlier messages is paused — 3 of 12 conversations done, 420 messages fetched · oldest day reached .+? — keeping is bounded on this hub$/ },
  zh: { never: /^更早的消息只在你向上滚动时抓取。$/, start: '抓取全部更早的消息', stop: '停止',
    run: new RegExp(String.raw`^正在抓取更早的消息 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}`),
    wait: new RegExp(String.raw`^正在抓取更早的消息 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 平台说到了上限——按它要求的时间等待$`),
    held: new RegExp(String.raw`^抓取更早的消息已暂停 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 本实例的频道已暂停$`),
    stopped: [new RegExp(`^已停止抓取更早的消息 — ${zhSays('{done} of {all} conversations done, {n} messages fetched', { done: 3, all: 12 }).split('，')[0]}`), /3 MB/],
    done: /^更早的消息已全部抓到（以平台提供的为限） — /, early: new RegExp(String.raw`^${zhLike('Fetching earlier messages finished — some conversations ended early').source} — ${zhLike('{done} of {all} conversations done ({failed} ended early), {n} messages fetched', { as: { all: '12', done: '12', failed: '2', n: '1500' } }).source}`),
    full: new RegExp(String.raw`^抓取更早的消息已结束：${zhLike('too many conversations waited at once — fetching again starts anew').source}$`),
    bounded: /^本实例的保存有上限/, made: /^没有可从平台抓取的更早消息——这些消息就是在这里产生的。$/,
    mailStart: '抓取全部更早的邮件',
    mailNever: new RegExp(String.raw`^${zhLike("Fetch all earlier mail: every earlier thread's title, people and date is read in the background, so new mail always comes first").source} — ${zhLike('about {n} threads a day, at the {units} vendor units a minute this account gives the background', { as: { n: '53,731', units: '750' } }).source}$`),
    mailOrder: zhLike("The older mail's list is ordered by when each thread began; a thread's messages are fetched when you open it. It goes on in the background, also after a restart, until you stop it; nothing is deleted.", { whole: true }),
    mailCovers: zhLike("It fetches what this account's Mailbox setting covers: {what}. To fetch more, widen that setting in this account's settings; a change applies from the next page, and nothing already kept is removed.", { whole: true, as: { what: '收件箱' } }),
    mailOn: new RegExp(String.raw`^正在抓取更早的邮件 — ${zhLike('{n} threads kept', { as: { n: '4,096' } }).source} · ${zhLike('about {n} threads a day, at the {units} vendor units a minute this account gives the background', { as: { n: '53,731', units: '750' } }).source}$`),
    mailUnread: zhLike('{n} threads could not be read so far', { whole: true, as: { n: '3' } }),
    mailFull: new RegExp(String.raw`^抓取更早的邮件已结束：归档最多存 16,384 批，现已存满——没有丢弃任何内容 — ${zhLike('{n} threads kept', { as: { n: '2,048' } }).source}$`),
    mailDone: new RegExp(String.raw`^更早的邮件已全部列出 — ${zhLike('{n} threads kept', { as: { n: '2,147' } }).source}$`), mailDoneUnread: zhLike('{n} threads could not be read — a new fetch lists them again', { whole: true, as: { n: '2' } }),   // r9523
    mailFetched: zhLike("It fetched what this account's Mailbox setting covers: {what}. To fetch more, widen that setting, then fetch again — a new fetch skips what is kept.", { whole: true, as: { what: '收件箱' } }),
    mailFailed: new RegExp(String.raw`^抓取更早的邮件已结束：无法继续 — ${zhLike('{n} threads kept', { as: { n: '300' } }).source}$`),
    mailNow: zhLike("A new fetch takes what this account's Mailbox setting covers now: {what}; to fetch more, widen that setting first — what is kept is skipped.", { whole: true, as: { what: '全部邮件（不含垃圾邮件和已删除）' } }),
    mailUnknown: /^不知道这个账号对应哪个邮箱，因此无法保存它更早的邮件——请重新登录它。$/, foreign: /^这个账号抓取更早消息的记录是这个版本读不懂的格式——原样保留，不会抓取任何消息。$/,
    signin: new RegExp(String.raw`^抓取更早的消息已暂停 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 登录已过期——请在这个账号上重新登录$`),
    vault: new RegExp(String.raw`^抓取更早的消息已暂停 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 保险库已锁定$`),
    off: new RegExp(String.raw`^抓取更早的消息已暂停 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 已禁用$`),
    boundedon: new RegExp(String.raw`^抓取更早的消息已暂停 — ${zhLike('{done} of {all} conversations done, {n} messages fetched', { as: { all: '12', done: '3', n: '420' } }).source}.* — 本实例的保存有上限$`) },
};
const judge = (S, lang, label) => {
  const w = W[lang], C = S.cards, one = (id) => C[id] || { lines: [] };
  const line0 = (id) => one(id).lines[0] || '';
  const rows = [
    ['slack:never', w.never, 'start'], ['slack:run', w.run, 'stop'], ['slack:wait', w.wait, 'stop'], ['slack:held', w.held, 'stop'],
    ['slack:stopped', w.stopped[0], 'start'], ['slack:done', w.done, 'start'], ['slack:early', w.early, 'start'], ['slack:full', w.full, 'start'],
    ['slack:bounded', w.bounded, null], ['slack:foreign', w.foreign, null], ['agents:a', w.made, null],
    ['gmail:a', w.mailNever, 'start', w.mailStart], ['gmail:on', w.mailOn, 'stop'], ['gmail:full', w.mailFull, null], ['gmail:unknown', w.mailUnknown, null],   // B-5ab4 unit 3, C4c
    ['gmail:done', w.mailDone, 'start', w.mailStart], ['gmail:failed', w.mailFailed, 'start', w.mailStart],   // r9523: after an end, the press with its words
    ['slack:signin', w.signin, 'stop'], ['slack:vault', w.vault, 'stop'], ['slack:off', w.off, 'stop'],   // r7863 (1): on, not connected — its hold's words and its Stop
    ['slack:boundedon', w.boundedon, 'stop'],   // r7958 (2): on, the hub since bounded — its Stop
  ];
  const bad = rows.filter(([id, re, verb, word]) => !(re.test(line0(id)) && one(id).verb === verb && one(id).shown && (verb ? one(id).btn === (word || (verb === 'stop' ? w.stop : w.start)) : one(id).btn === null)));
  ok(bad.length === 0, `${label} ① every card says its walk in its own words, with ONE switch where a walk can run and none where it cannot (${rows.length} cards)`, JSON.stringify(bad.map(([id]) => [id, one(id)])));
  ok(w.stopped[1].test(one('slack:stopped').lines[1] || '') && one('slack:bounded').lines.length === 1 && one('agents:a').lines.length === 1 && one('gmail:unknown').lines.length === 1, `${label} ① a stopped walk says the logs' size under it; bounded, agents and the mail account whose identity is not known say ONE line`, JSON.stringify([one('slack:stopped'), one('slack:bounded').lines, one('agents:a').lines, one('gmail:a').lines]));
  const ga = one('gmail:a').lines, go = one('gmail:on').lines;
  ok(ga.length === 3 && w.mailCovers.test(ga[1]) && w.mailOrder.test(ga[2]) && go.length === 4 && w.mailUnread.test(go[1]) && w.mailCovers.test(go[2]) && w.mailOrder.test(go[3]), `${label} ① the mail account says WHICH MAIL (its own Mailbox setting, how to fetch more — r9469), «ordered by when each thread began» and that it goes on until stopped, also after a restart, under its first words and while it fetches; the threads that could not be read so far`, JSON.stringify({ ga, go }));
  const gd = one('gmail:done').lines, gf = one('gmail:failed').lines;
  ok(gd.length === 4 && w.mailDoneUnread.test(gd[1]) && w.mailFetched.test(gd[2]) && w.mailOrder.test(gd[3]) && gf.length === 2 && w.mailNow.test(gf[1]) && ![...gd, ...gf].some((x) => /next page|下一页/.test(x)),
    `${label} ① AFTER AN END (主开发 r9523): the done card names what it fetched (the setting it listed under) and that a new fetch takes more once that setting is widened; the end that offers its press names what that press fetches NOW — no «next page» after an end`, JSON.stringify({ gd, gf }));
  ok(!/^正在抓取|^Fetching earlier messages —/.test(line0('slack:held')), `${label} ① the HOLD never reads «fetching» (主开发 r7394 (1)): «${line0('slack:held')}»`, line0('slack:held'));
  const all = Object.values(C).flatMap((c) => c.lines);
  ok(all.length >= 13 && !all.some((x) => /%/.test(x)), `${label} ① no line words a percentage (r6571)`, JSON.stringify(all));
  ok(S.sw <= S.vw && Object.values(C).every((c) => c.right <= S.vw && c.btnRight <= S.vw), `${label} nothing wider than the screen (${S.sw} ≤ ${S.vw})`, JSON.stringify({ vw: S.vw, sw: S.sw }));
};

for (const lang of ['en', 'zh']) {
  console.log(`§1 desk (1100 px, ${lang}, light): every scene's card`);
  const d = await page(1100, 900, `b=after.js&lang=${lang}`);
  judge(await d.ev(CARDS), lang, `desk ${lang}`);
  await d.shot(`desk-${lang}.png`);
  if (lang === 'en') {
    console.log('§2 the switch presses the walk\'s own route — start on the never-started card, stop on the fetching one');
    posts.length = 0;
    await d.ev(`(() => { document.querySelector('.chan-account[data-adapter="slack:never"] [data-chan-walk-verb]').click(); return 1; })()`);
    for (let i = 0; i < 20 && posts.length < 1; i++) await sleep(100);
    await d.ev(`(() => { document.querySelector('.chan-account[data-adapter="slack:run"] [data-chan-walk-verb]').click(); return 1; })()`);
    for (let i = 0; i < 20 && posts.length < 2; i++) await sleep(100);
    await d.ev(`(() => { document.querySelector('.chan-account[data-adapter="gmail:a"] [data-chan-walk-verb]').click(); return 1; })()`);
    for (let i = 0; i < 20 && posts.length < 3; i++) await sleep(100);
    ok(JSON.stringify(posts) === JSON.stringify([['POST', '/api/channels/slack%3Anever/walk'], ['POST', '/api/channels/slack%3Arun/walk/stop'], ['POST', '/api/channels/gmail%3Aa/walk']]), '② «Fetch all earlier messages» posts the account\'s walk; «Stop» posts its stop; the mail account\'s «Fetch all earlier mail» posts ITS walk — no other write', JSON.stringify(posts));
  }
  d.close();
  console.log(`§1 phone (390 px, ${lang}): the same cards, stacked`);
  const ph = await page(390, 844, `b=after.js&lang=${lang}&w=100%25`);
  const P = await ph.ev(CARDS);
  judge(P, lang, `phone ${lang}`);
  const verbs = Object.values(P.cards).filter((c) => c.verb);
  ok(verbs.length === 16 && verbs.every((c) => c.btnH >= 36), `phone ${lang} ① every switch is a 36 px target (${verbs.map((c) => c.btnH).join(' ')})`, JSON.stringify(verbs));
  await ph.shot(`phone-${lang}.png`);
  ph.close();
}

console.log('§3 CONTROL: the bundle rebuilt without the walk\'s lines');
if (fs.existsSync(path.join(dir, 'nowalk.js'))) {
  const c = await page(1100, 900, 'b=nowalk.js&lang=en');
  const X = await c.ev(CARDS);
  const n = Object.values(X.cards).filter((k) => k.lines.length === 0 && !k.verb).length;
  ok(n === adapters.length, `CONTROL: without them no card says its walk (${n} of ${adapters.length} silent) — leg ① would be red`, JSON.stringify(X.cards['slack:held']));
  c.close();
}
if (fs.existsSync(path.join(dir, 'connonly.js'))) {
  const c = await page(1100, 900, 'b=connonly.js&lang=en');
  const X = await c.ev(CARDS);
  const silent = ['slack:signin', 'slack:vault', 'slack:off'].filter((id) => X.cards[id] && X.cards[id].lines.length === 0 && !X.cards[id].verb);
  ok(silent.length === 3 && X.cards['slack:run'].verb === 'stop', `CONTROL (r7958): the cure's first form — the walk on a connected card only — leaves the three held walks unsaid and without a Stop (${silent.length} of 3 silent) — leg ① would be red`, JSON.stringify(silent));
  c.close();
}

console.log('§4 B-f37d C5 unit C\'s second follow (主开发 r9879 (5), (3)): the older mail\'s words ON THE CARD — not read yet, cannot be read now; the count «N+»; no «no conversations yet» over an archive');
{
  // three accounts with an older-mail archive (the digest's own shapes): one not read (2 hot rows), one whose read failed (2 hot rows),
  // one whose mail is ALL in its archive (no hot row). The not-read cards' pages are HELD by the stub (the card is read before any
  // answer: by order, never a race); the failed card's page is answered as the hub answers it (r10017 (R3): 200, the state «failed»)
  const ARCH = [
    acct('mail:unread', 'gmail', 'Mail not read', { walkKind: null, walkWhy: 'all-mail-later', archive: { state: 'unread' } }),
    acct('mail:failed', 'gmail', 'Mail failed', { walkKind: null, walkWhy: 'all-mail-later', archive: { state: 'failed', code: 'archive-unreadable' } }),
    acct('mail:allold', 'gmail', 'Mail all older', { walkKind: null, walkWhy: 'all-mail-later', archive: { state: 'unread' } }),
  ];
  const ARCH_READ = `(() => { const out = {}; for (const s of document.querySelectorAll('.chan-account[data-adapter]')) { const c = s.querySelector('.chan-sec-count'), n = s.querySelector('.chan-list-note'); out[s.dataset.adapter] = { count: c ? c.textContent.trim() : null, note: n ? n.textContent.trim() : null, hint: !!s.querySelector('.chan-sec-empty') }; } return out; })()`;
  const scene = async (b) => {
    adapters = ARCH; convs = [...rowsOf('mail:unread', 2), ...rowsOf('mail:failed', 2)];
    const p = await page(1100, 900, `b=${b}&lang=en`);
    // the page's own facts: the failed card says its refusal (its end asked), the not-read ones asked their held pages
    let X = null;
    for (let i = 0; i < 40; i++) { X = await p.ev(ARCH_READ); if (X['mail:failed'] && /cannot be read now/.test(X['mail:failed'].note || '') && heldRes.length >= 2) break; await sleep(150); }
    if (b === 'after.js') await p.shot('desk-en-older-mail.png');
    p.close();
    for (const r of heldRes.splice(0)) { try { r.writeHead(200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify({ rows: [], next: null, total: 0 })); } catch {} }
    adapters = SCENES; convs = SCENES.flatMap((a) => rowsOf(a.id, 2));
    return X;
  };
  const X = await scene('after.js');
  const u = X['mail:unread'] || {}, f = X['mail:failed'] || {}, o = X['mail:allold'] || {};
  ok(u.count === '2+' && /^Older mail is not read yet — it is read when this list reaches its end$/.test(u.note || '') && !u.hint,
    `④ an archive not read: the card says «${u.note}», its count «${u.count}» — never the whole`, u);
  ok(f.count === '2+' && /^The older mail of this account cannot be read now$/.test(f.note || '') && !f.hint,
    `④ a read that failed: the card says «${f.note}», its count «${f.count}»`, f);
  ok(o.count === '0+' && /^Older mail is not read yet/.test(o.note || '') && !o.hint,
    `④ an account whose mail is all in its archive: its count «${o.count}», the not-read words «${o.note}», and no «No conversations yet» (${o.hint})`, o);
  if (fs.existsSync(path.join(dir, 'nonote.js'))) { const Y = await scene('nonote.js'); ok(!(Y['mail:unread'] || {}).note, `CONTROL (the card without its not-read words): the not-read card says nothing of its older mail («${(Y['mail:unread'] || {}).note}») — ④ would be red`, Y['mail:unread']); }
  if (fs.existsSync(path.join(dir, 'hint.js'))) { const Y = await scene('hint.js'); ok((Y['mail:allold'] || {}).hint === true, `CONTROL (the old hint unguarded): the all-older card says «No conversations yet» over its archive — ④ would be red`, Y['mail:allold']); }
}
report();
