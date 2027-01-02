#!/usr/bin/env node
// THE CHANNELS PANEL REDRAWS IN PLACE (verify round 4, 2026-09-27; gate row
// `test-channels-panel-redraw`, heavy tier — a real worktree server on a store
// seeded with ONE disabled Lark account of 879 conversations, zero vendor calls,
// headless chrome, the UI in ZH).
//
// Round 3 measured the panel's redraw at 100 ms over 879 rows with "Show all"
// open and judged it LOW. Round 4 measured what that means: `draw()` rebuilt
// EVERY row and replaced the root on EVERY `channels-updated` broadcast — a
// PARTIAL digest naming ONE row cost 90–115 ms of main thread (the JS build
// AND the re-layout of the re-attached 879-row lists), 37 % of the thread and a
// 108 ms p95 frame at four broadcasts a second, a 100 ms hitch per pass during a
// first ingest — and, the rows detached, a click in flight on one was dropped
// (the picker's round-4 lesson). Now the group list, every part, every account
// section and its rows box are KEPT across draws and reconciled (`reconcile`:
// a node already where it belongs is never touched), rows are memoised by key +
// signature: 2–4 ms, 1.7 % of the thread under the same storm.
//
//   ① the panel over 879 conversations, "Show all" open on the first screen and
//     the account card (1 758 rows drawn)
//   ② a WHOLE digest redraw and a PARTIAL digest naming ONE row: < BOUND ms
//     each; the row nodes, the rows box, the group list and the part are the
//     very same elements afterwards
//   ③ twenty broadcasts 250 ms apart: the handler's busy share of the wall
//     < 15 %
//   ④ a TRUSTED click (CDP) on a row with a broadcast between the press and
//     the release still opens its conversation (the row was never detached)
//   ⑤ a collapsed account section stays collapsed across a redraw; a row that
//     left the digest leaves the list
//   ⑥ CONTROL: the scratch copy's bundle rebuilt with `reconcile` replaced by
//     `replaceChildren` (the round-3 draw) — the same partial digest ≥ 4×
//     slower, and the same trusted click across a broadcast LOST
// Two rules of its own scene (主开发 r18055, r18056), each with its red formed at will: the first read waits for the hub's word that its
// index is read (listStands), and what a leg leaves of the folds is laid back whole, and waited for, before the next one (layBack).
// Three more (主开发 r18083, r18085): a press that missed ends its leg there, by name, and what it opened is closed; a page is left with no window in the
// hub's record; the panel is shown by a click only where it is not in sight (a click on the tab shown folds the side bar away).
// Run: node scripts/test-channels-panel-redraw.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, relayBroadcastJs, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 2 (主开发 r11064, lane bl-ci): the start's own temp folder
import { zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 slice 2 (主开发 r11064, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channels-panel-redraw'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv();
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const T0 = Date.now();
const PORT = await freePort(), CDP_PORT = await freePort();
const root = mintRoot('chan-panel-redraw'), wt = path.join(root, 't');
const chromeHome = path.join(root, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });   // rule nine (hub-boot.mjs): the suite's own browser carries a HOME in the root, so the helper ends it before the root goes
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeDir = scratch('chan-panel-redraw-chrome');
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
/** The redraw bound: measured 2–4 ms here after the fix (90–115 before), ×10 slack for a loaded runner. */
const BOUND_MS = 40;
/** (主开发 05:29Z, the fifth hosted run 44676722011: one sample of three over 40 ms on a loaded shard, the product right) a redraw
 *  time is judged by the MEDIAN OF FIVE — every one of the five answered and printed — against BOUND_MS, and NO single sample may
 *  reach the cost before the fix (PRE_FIX_MS): that keeps ② red for the regression it exists to catch. Whole and partial each. */
const PRE_FIX_MS = 90;
const median = (xs) => xs.slice().sort((a, b) => a - b)[(xs.length - 1) >> 1];
const redrawJudged = (xs) => Array.isArray(xs) && xs.length === 5 && xs.every((x) => Number.isFinite(x)) && median(xs) < BOUND_MS && Math.max(...xs) < PRE_FIX_MS;
const N = 879;

execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) { fs.rmSync(path.join(wt, f), { recursive: true, force: true }); fs.cpSync(path.join(repo, f), path.join(wt, f), { recursive: true }); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
const bundle = () => execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
bundle();

// ── the SEED: 879 conversations of one disabled Lark account (the real adapter's toRecord over invented items) ──
const W = (rel) => require(path.join(wt, rel));
const { createChannelStore } = W('src/channel-store.js');
const lark = W('src/channels/lark.js');
const NOW = Date.now(), MIN = 60e3;
const larkItem = (id, at, msg_type, content, extra = {}) => ({ message_id: id, msg_type, create_time: String(at), chat_id: 'oc_x', sender: { id: 'ou_ada', sender_type: 'user' }, body: { content: JSON.stringify(content) }, ...extra });
const names = new Map([['ou_ada', 'Ada']]);
{
  const store = createChannelStore({ dir: path.join(wt, 'data/channels'), log: { log() {}, warn() {}, error() {} } });
  const acct = (id, kind, label, scopes) => ({ id, kind, label, enabled: false, auth: { tokenEnc: null, expiresAt: null, scopes, user: null }, lastPass: null, consecutiveFailures: 0, push: { enabled: false, claimedExclusive: 'unknown', state: null, lastEventAt: null, missRate: 0, demotedAt: null, demotedWhy: null, samples: [] }, scan: null });
  await store.adapters.update((ad) => { ad.adapters.push(acct('lark', 'lark', 'Lark', ['im:message', 'im:chat:readonly'])); });
  const caps = { read: 'yes', sendAs: ['user'], why: null, at: NOW };
  await store.index.update(() => { for (let i = 0; i < N; i++) { const en = store.index.entry('lark', 'oc_' + i); en.title = 'Room ' + i; en.kind = 'group'; en.convCaps = caps; en.lastAt = NOW - i * MIN; en.listedAt = NOW; en.unread = i % 7 === 0 ? 2 : 0; } });
  for (let i = 0; i < N; i++) await store.appendRecords('lark', 'oc_' + i, [lark.toRecord('lark', 'oc_' + i, larkItem('om_' + i, NOW - i * MIN, 'text', { text: 'last message of room ' + i }), { names })]);
  store.index.flush && store.index.flush(); store.close && store.close();
}


// 主开发 r18055 (lane bl-tests-a): THE FIRST READ IS ASKED OF A LIST THAT STANDS. The hub reads its index in steps after its port opened (r12339); until that
// has landed GET /api/channels answers `paused.reading`, no counts and no row: a true answer to a question asked too early. On a slow runner this suite's first
// read fell into it and threw on counts that were not there (2.369.461's candidate, the second try). FORMED AT WILL at every run: this preload keeps the
// read of the index's journal back, the last one before the landing, until the suite has met the reading (listStands) and lets it go
const INDEX_HELD = path.join(root, 'index-held'), HOLD_INDEX = path.join(root, 'hold-index.cjs');
fs.writeFileSync(INDEX_HELD, '');
fs.writeFileSync(HOLD_INDEX, `const fs = require('node:fs'), read = fs.promises.readFile;
fs.promises.readFile = async function (p, ...rest) {
  if (String(p).endsWith('/index-acts.ndjson')) while (fs.existsSync(${J(INDEX_HELD)})) await new Promise((r) => setTimeout(r, 20));
  return read.call(this, p, ...rest);
};
`);
const hub = startHub({ root, tree: wt, port: PORT, nodeArgs: ['--require', HOLD_INDEX], env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
// B-1279 slice 2 (主开发 r11064, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch {}
  for (const d of [chromeDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
const waitServer = () => hub.ready();
ok(verdictOf(await waitServer()), 'the worktree server booted on the seeded store');
const api = async (method, p, body, { ms = 60000 } = {}) => { const r = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, signal: AbortSignal.timeout(ms), headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); let j = {}; try { j = await r.json(); } catch {} return { status: r.status, json: j }; };
/** The list stands: the hub's own word that its index is read (no `paused`, the counts there). While it says `paused.reading` it is asked again, `ms` at most;
 *  a list paused for another reason, or a start that failed, is no wait: it ends at once, its reason kept. `met` = the first answer given while reading. An
 *  ask the hub does not answer is ended too: were it to wait for the landing, the suite, which holds that back until it was answered, would wait on it */
async function listStands({ ms = 60000, onReading = () => {} } = {}) {
  const t0 = Date.now(); let met = null, asked = 0;
  for (;;) {
    const r = await api('GET', '/api/channels', undefined, { ms: 20000 }).catch((e) => ({ status: null, json: {}, error: String((e && e.name) || e) }));
    const d = r.json, p = d.paused || null, reading = (p && p.reading) || null; asked++;
    const said = { asked, after: Date.now() - t0, status: r.status, error: r.error, met, paused: p };
    if (r.status === 200 && !p && d.counts) return { stands: true, first: d, ...said };
    if ((p && !reading) || (reading && reading.failed) || said.after > ms) return { stands: false, first: d, ...said };
    if (reading && !met) { met = { done: reading.done, of: reading.of, counts: d.counts, rows: (d.conversations || []).length }; onReading(); }
    await sleep(100);
  }
}
/** THE SCENE every press on the account's head stands on: its section open by the person's choice, the part Accounts with no choice (it opens folded where
 *  every section in it is folded: lane channels-fold-default; nothing in this account needs the person, so it starts folded) */
const SCENE = { 'acct:lark': false }, SCENE_MS = 15000;
const opened = await api('PATCH', '/api/user-state', { channelsPanelFolds: SCENE });
ok(opened.status === 200, 'the account section is opened by the person (user state)', J(opened));
const WebSocket = require(path.join(repo, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
/** What a press fell on (`hit`: 'the button' where it was `want`'s element, else the name of the row or thing there), and what the page's saves of user state do:
 *  `out` = not answered yet, `opens` = the hub's echoes that came and say the account open, `laid` = the last scene
 *  laid (layBack). `hold` keeps the next save's answer back (the red formed at will). It hears before the panel does: the panel draws in the same turn */
const SAVES = `(() => {
  const S = window.__saves = { out: 0, opens: 0, laid: 0, hold: null, want: null, hit: null }, of = window.fetch;
  window.fetch = (u, o) => {
    const r = of(u, o);
    if (String(u) !== '/api/user-state' || !o || o.method !== 'PATCH') return r;
    const answer = S.hold ? S.hold.then(() => r) : r, end = () => { S.out--; };
    S.out++; S.hold = null; answer.then(end, end);
    return answer;
  };
  window.app.ws.onGlobal((m) => { if (m.type !== 'user-state-updated' || !m.state) return; if ((m.state.channelsPanelFolds || {})['acct:lark'] === false) S.opens++; S.laid = Number(m.state.redrawSceneLaid) || S.laid; });
  document.addEventListener('mousedown', (e) => { const r = e.target.closest('[data-grow], [data-conv]'); S.hit = !S.want || e.target.closest(S.want) ? 'the button' : r ? r.dataset.grow || r.dataset.conv : String(e.target.className || e.target.tagName); }, true);
  return 1;
})()`;
async function newPage() {
  const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' });
  const tg = await r.json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((res) => ws.on('open', res));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  const evaljs = async (expr) => {
    const r2 = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r2.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r2.result.exceptionDetails).slice(0, 900));
    if (!r2.result || !r2.result.result || !('value' in r2.result.result)) throw new Error('no value from page: ' + JSON.stringify(r2).slice(0, 600));
    return r2.result.result.value;
  };
  const load = async () => {
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
    await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
    for (let i = 0; i < 160; i++) { try { if (await evaljs("!!(window.app && window.app.wm && window.app.sidebar && window.app.openChannel) && !document.getElementById('loading-screen')")) { await evaljs(SAVES); return true; } } catch {} await sleep(250); }
    return false;
  };
  return { cdp, evaljs, load, close: () => { try { ws.close(); } catch {} } };
}
const closeWindows = (p) => p.evaljs('(() => { const wm = window.app.wm, ids = [...wm.windows.keys()]; for (const id of ids) wm.closeWindow(id); return ids.length; })()');
/** A PAGE IS LEFT WITH NO WINDOW (主开发 r18085): the hub keeps the desktop of the page that is left, and only where that record holds a window does the next
 *  page come up with the side bar open. One press that missed, and four later pages stood folded away (the lone run of 12-26, 17 red lines) */
async function leave(p) {
  const closed = await closeWindows(p), kept = await recordHolds(0);
  if (closed || kept) ok(kept === 0, `a page is left with no window in the hub's record (${closed} closed here)`, J({ closed, kept }));
  p.close();
}
/** How many windows the hub's record of the desktops holds, waited for until it is `n` (a page saves half a second behind the act), 15 s at most */
async function recordHolds(n) {
  for (const t0 = Date.now(); ; await sleep(100)) {
    const d = (await api('GET', '/api/layouts')).json, held = Object.values(d.desktops || {}).reduce((k, x) => k + ((x && x.autoSave && x.autoSave.windows) || []).length, 0);
    if (held === n || Date.now() - t0 > 15000) return held;
  }
}
/** THE PANEL IN SIGHT: a page comes up on the tab this browser showed last, and a click on the tab shown folds the side bar away, as it is meant to. So it is
 *  clicked only where the panel is not shown, and a panel with no box ends the run by its name: nothing behind it could be read */
const SHOW = `const sb = window.app.sidebar, tab = document.querySelector('[data-rail="channels"], [data-tab="channels"]');
  if (tab && !(sb.isOpen && sb._activeTab === 'channels')) tab.click();
  for (let i = 0; i < 100 && !document.querySelector('.chan-row, .chan-grow'); i++) await new Promise((r) => setTimeout(r, 100));
  { const g = document.querySelector('.chan-groups'); if (!g || !(g.getBoundingClientRect().width > 0)) throw new Error('the Channels panel has no box: side bar open ' + sb.isOpen + ', tab ' + sb._activeTab); }`;

// design 008 (B-3cf8): GET /api/channels is the FIRST READ (the attention rows + each account's newest 30) and every
// other row is paged from /api/channels/rows. The vehicle here is a PARTIAL digest naming EVERY row (a superset of
// the largest real broadcast, PARTIAL_MAX = 200): the panel patches it in place, by key.
const L = await listStands({ onReading: () => fs.rmSync(INDEX_HELD, { force: true }) });
ok(!!L.met && L.met.counts === null && L.met.rows === 0, 'RED FORMED AT WILL (主开发 r18055, the hosted run of 2.369.461\'s candidate): asked while the hub still reads its index, the first read has no counts and no row — the read as it was threw here', J(L.met));
console.log(`    (the hub's list: ${L.met ? `still being read at the first ask (${L.met.done} of ${L.met.of} bytes)` : 'read before the first ask'}; it stands after ${L.after} ms, ${L.asked} ask(s))`);
ok(L.stands, 'the first read waits for the hub\'s own word that the list is read (no pause, the counts there)', J({ asked: L.asked, after: L.after, status: L.status, error: L.error, paused: L.paused }));
if (!L.stands) { console.log(`\nFAILED (${pass} passed, ${fail} failed): no list, so no panel to read`); process.exit(1); }
const first = L.first;
const every = [];
for (let before = null, k = 0; k < 20; k++) {
  const page = (await api('GET', `/api/channels/rows?limit=200${before ? `&beforeAt=${before.lastAt}&beforeKey=${encodeURIComponent(before.key)}` : ''}`)).json;
  every.push(...(page.rows || []));
  if (!page.next) break;
  before = page.next;
}
const digest = { ...first, partial: true, conversations: every };
ok(first.scope === 'first' && !!first.counts && first.counts.all === N && first.conversations.length < 100 && every.length === N, `FIXTURE: the first read holds ${first.conversations && first.conversations.length} rows of ${first.counts && first.counts.all}; the pages hold all ${every.length}`);
const OPEN = `(async () => {
  ${SHOW}
  // the ALL view (the attention list is short by construction) + every list read to its END by scrolling the end into
  // view (design 008: 60 a page in All, 200 in an account; owner 2026-10-03: seamless — no button), and THE ROWS
  // ALREADY DRAWN ARE KEPT across a page append (the same elements)
  const seg = [...document.querySelectorAll('.chan-view-btn')].find((x) => x.getAttribute('aria-pressed') === 'false');
  if (seg) seg.click();
  for (let i = 0; i < 50 && document.querySelectorAll('.chan-grow').length < 30; i++) await new Promise((r) => setTimeout(r, 100));
  const ends = () => [...document.querySelectorAll('.chan-list-end')];
  const buttons = () => [...document.querySelectorAll('button')].filter((x) => /显示更多|Show more/.test(x.textContent));
  let kept = null, clicks = 0;
  for (let k = 0; k < 80; k++) {
    const e = ends()[0]; if (!e) break;
    const before = [...document.querySelectorAll('.chan-grow')], n0 = before.length + document.querySelectorAll('.chan-row').length;
    e.scrollIntoView({ block: 'end' }); clicks++;
    for (let i = 0; i < 60 && document.querySelectorAll('.chan-grow').length + document.querySelectorAll('.chan-row').length === n0; i++) await new Promise((r) => setTimeout(r, 50));
    if (kept === null && before.length) { const after = [...document.querySelectorAll('.chan-grow')]; if (after.length > before.length) kept = before.every((x, i) => after[i] === x); }
  }
  return { grows: document.querySelectorAll('.chan-grow').length, rows: document.querySelectorAll('.chan-row').length, kept, clicks, more: ends().length + buttons().length };
})()`;
/** The measurement, run in the page: identity across a digest naming every row and one naming one, the times, a 250 ms storm. */
const MEASURE = (d) => `(async () => {
  const d = ${J(d)};
  const one = { ...d, partial: true, conversations: d.conversations.slice(0, 1) };
  const fire = (dd) => { ${relayBroadcastJs("{ type: 'channels-updated', digest: dd, partial: !!dd.partial }")} };
  const snap = () => ({ grows: [...document.querySelectorAll('.chan-grow')], rows: [...document.querySelectorAll('.chan-row')], box: document.querySelector('.chan-rows'), list: document.querySelector('.chan-groups'), part: document.querySelector('.chan-part[data-part="accounts"]'), sec: document.querySelector('.chan-sec.chan-account') });
  fire(d); await new Promise((r) => setTimeout(r, 50));
  const s0 = snap();
  // the handler AND the layout it left dirty (a forced read right after — what the next frame pays)
  const ms = (dd) => { const t0 = performance.now(); fire(dd); void document.body.offsetHeight; return performance.now() - t0; };
  const whole = [ms(d), ms(d), ms(d), ms(d), ms(d)];   // five each: the leg judges the median (BOUND_MS) and every sample under PRE_FIX_MS
  const partial = [ms(one), ms(one), ms(one), ms(one), ms(one)];
  const s1 = snap();
  const same = (a, b) => a.length > 0 && a.length === b.length && a.every((x, i) => x === b[i]);
  const gaps = []; let last = performance.now(); let stop = false;
  const tick = () => { const n = performance.now(); gaps.push(n - last); last = n; if (!stop) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  const t0 = performance.now(); let n = 0, busy = 0;
  await new Promise((res) => { const iv = setInterval(() => { const a = performance.now(); fire(n % 2 ? one : d); void document.body.offsetHeight; busy += performance.now() - a; if (++n >= 20) { clearInterval(iv); res(); } }, 250); });
  stop = true;
  const wall = performance.now() - t0;
  return { grows: s0.grows.length, rows: s0.rows.length, whole: whole.map((x) => Math.round(x * 10) / 10), partial: partial.map((x) => Math.round(x * 10) / 10), sameGrows: same(s0.grows, s1.grows), sameRows: same(s0.rows, s1.rows), sameBox: !!s0.box && s0.box === s1.box, sameList: !!s0.list && s0.list === s1.list, samePart: !!s0.part && s0.part === s1.part, sameSec: !!s0.sec && s0.sec === s1.sec, storm: { n, busyMs: Math.round(busy), wallMs: Math.round(wall), share: Math.round(1000 * busy / wall) / 10, longGaps: gaps.filter((g) => g > 50).length, p95: Math.round(gaps.sort((a, b) => a - b)[Math.floor(gaps.length * 0.95)] || 0) } };
})()`;
/** THE ONE PLACE this suite puts the button down and lets it up: a trusted press at a point, its two halves apart, for what happens between them */
async function pressDown(p, pt) {
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
}
const letUp = (p, pt) => p.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: pt.x, y: pt.y, button: 'left', clickCount: 1 });
/** A trusted click on a row with a broadcast between the press and the release: does its window open? */
async function clickAcrossBroadcast(p, d) {
  const pt = await p.evaljs(`(() => { const rows = [...document.querySelectorAll('.chan-row')]; const row = rows[Math.min(5, rows.length - 1)]; row.scrollIntoView({ block: 'center' }); const r = row.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2), conv: row.dataset.conv, wins: window.app.wm.windows ? window.app.wm.windows.size : Object.keys(window.app.wm._windows || {}).length }; })()`);
  await pressDown(p, pt);
  await p.evaljs(`(() => { const d = ${J(d)}; ${relayBroadcastJs("{ type: 'channels-updated', digest: d }")} return 1; })()`);
  await sleep(40);
  await letUp(p, pt);
  await sleep(400);
  const opened = await p.evaljs(`(() => { const n = document.querySelectorAll('.chanwin').length; for (const w of [...(window.app.wm.windows ? window.app.wm.windows.values() : [])]) { if (w.content && w.content.querySelector('.chanwin')) window.app.wm.closeWindow(w.id); } return { chanWindows: n }; })()`);
  return { ...pt, ...opened };
}

// ═══ ① ② ③ the fixed panel ═══
console.log('① ② ③ the panel over 879 conversations: a digest naming every row and one naming one, redrawn in place, the storm');
const p1 = await newPage();
ok(verdictOf(await p1.load()), 'the page loaded');
const O = await p1.evaljs(OPEN);
ok(O.grows >= N && O.rows >= N && O.more === 0, `FIXTURE: every list read to its end by scrolling its end into view — the first screen (${O.grows} rows) and the account card (${O.rows} rows), ${O.clicks} scrolls, no button`, J(O));
ok(O.kept === true, '① design 008: a page append KEEPS every row already drawn (the same elements, the new rows after them)', J(O));
const M = await p1.evaljs(MEASURE(digest));
console.log(`    (measured: whole ${M.whole.join(' / ')} ms (median ${median(M.whole)}) · partial ${M.partial.join(' / ')} ms (median ${median(M.partial)}) · storm ${M.storm.busyMs} ms busy of ${M.storm.wallMs} = ${M.storm.share} %, long frames ${M.storm.longGaps}, p95 ${M.storm.p95} ms)`);
ok(gateOf(redrawJudged(M.whole)) && verdictOf(redrawJudged(M.partial)), `② a partial digest naming EVERY row (design 008: the first read is bounded; a broadcast names changed rows) and one naming ONE row each redraw the 1 758-row panel in < ${BOUND_MS} ms by the median of five, no sample at the pre-fix ${PRE_FIX_MS} ms (whole ${M.whole.join(' / ')} → ${median(M.whole)}, partial ${M.partial.join(' / ')} → ${median(M.partial)} — 90–115 ms before the fix)`, J(M));
ok(gateOf(M.sameGrows) && gateOf(M.sameRows) && gateOf(M.sameBox) && gateOf(M.sameList) && gateOf(M.samePart) && verdictOf(M.sameSec), '② every row, the rows box, the group list, the Accounts part and the account section are the SAME elements after the redraws (kept and reconciled, never rebuilt)', J(M));
ok(M.storm.n === 20 && M.storm.share < 15, `③ twenty broadcasts 250 ms apart keep the handler's share of the main thread under 15 % (${M.storm.share} % — 37 % before the fix)`, J(M.storm));
// ═══ ④ the trusted click across a broadcast ═══
console.log('④ a trusted click on a row with a broadcast between the press and the release');
const C = await clickAcrossBroadcast(p1, digest);
ok(C.chanWindows >= 1, `④ the click on ${C.conv} across a broadcast OPENED its conversation (${C.chanWindows} window) — the row was never detached`, J(C));
// ═══ ⑤ fold state + a row that left ═══
console.log('⑤ a collapsed account stays collapsed across a redraw; a row that left the digest leaves the list');
const F = await p1.evaljs(`(async () => {
  const d = ${J(digest)};
  const fire = (dd) => { ${relayBroadcastJs("{ type: 'channels-updated', digest: dd, partial: !!dd.partial }")} };
  const sec = document.querySelector('.chan-sec.chan-account');
  // lane channels-fold-default: a section with nothing that needs the person starts folded — fold it only if it is open
  if (!sec.classList.contains('chan-collapsed')) sec.querySelector('.chan-sec-head').click();
  const folded0 = sec.classList.contains('chan-collapsed');
  fire(d); await new Promise((r) => setTimeout(r, 50));
  const sec1 = document.querySelector('.chan-sec.chan-account');
  const folded1 = sec1.classList.contains('chan-collapsed');
  sec1.querySelector('.chan-sec-head').click();
  // design 008: a broadcast names CHANGED rows — a conversation leaves the list when the vendor stops listing it
  const gone = { ...d, conversations: d.conversations.filter((c) => c.id === 'oc_3').map((c) => ({ ...c, unlisted: true })) };
  fire(gone); await new Promise((r) => setTimeout(r, 50));
  const left = !document.querySelector('.chan-row[data-conv="lark/oc_3"]') && !document.querySelector('.chan-grow[data-grow$="/oc_3"], .chan-grow[data-grow="oc_3"]');
  const back = document.querySelectorAll('.chan-row').length;
  fire(d); await new Promise((r) => setTimeout(r, 50));
  return { folded0, folded1, same: sec === sec1, left, back, rows: document.querySelectorAll('.chan-row').length };
})()`);
ok(gateOf(F.folded0) && gateOf(F.folded1) && verdictOf(F.same), '⑤ a collapsed account section stays collapsed across a redraw (the same element, its class kept)', J(F));
ok(gateOf(F.left) && F.back === N - 1 && F.rows === N, '⑤ a conversation the vendor stopped listing leaves both lists; listed again, it is back (the lists were read whole: it sorts inside them)', J(F));
// ═══ ⑤b THE SIGNATURE NAMES WHAT THE ROW PRINTS (verify round 5, 2026-09-27) ═══
// round 4 signed `assignment` (the first watcher / access row) but line 3 prints the WHOLE access + watchers lists:
// a second principal granted access never reached the memoised row (reproduced against the live route)
console.log('⑤b a second principal granted access reaches the row\'s line 3 (the memo signature names access + watchers)');
const withAccess = (d, ids) => ({ ...d, partial: true, conversations: d.conversations.filter((c) => c.id === 'oc_5').map((c) => ({ ...c, access: ids.map((id) => ({ principal: { kind: 'group', id, name: id }, authority: 'draft', source: 'conversation' })), watchers: [], assignment: { principal: { kind: 'group', id: ids[0], name: ids[0] }, mode: null, notify: null, digestMinutes: null, dailyWakeCap: null, authority: 'draft', authorityStored: 'draft', authorityClamped: false, authorityWhy: null, authorityWhyCap: null, source: 'conversation', patternId: null, patternLabel: null, hits7d: 0 } })) });
const ACC = await p1.evaljs(`(async () => {
  const d = ${J(digest)};
  const fire = (dd) => { ${relayBroadcastJs("{ type: 'channels-updated', digest: dd, partial: !!dd.partial }")} };
  const line = () => { const r = document.querySelector('.chan-row[data-conv="lark/oc_5"]'); const a = r && r.querySelector('.chan-row-assign'); return a ? a.textContent : null; };
  const row = () => document.querySelector('.chan-row[data-conv="lark/oc_5"]');
  fire(${J(withAccess(digest, ['Alpha']))}); await new Promise((r) => setTimeout(r, 50));
  const one = line(), r1 = row();
  fire(${J(withAccess(digest, ['Alpha', 'Beta']))}); await new Promise((r) => setTimeout(r, 50));
  const two = line(), r2 = row();
  fire(${J(withAccess(digest, ['Alpha', 'Beta', 'Gamma']))}); await new Promise((r) => setTimeout(r, 50));
  const three = line(), r3 = row();
  fire(${J(withAccess(digest, ['Alpha', 'Beta', 'Gamma']))}); await new Promise((r) => setTimeout(r, 50));
  const again = row();
  fire(d); await new Promise((r) => setTimeout(r, 50));
  return { one, two, three, rebuilt: r1 !== r2 && r2 !== r3, kept: r3 === again, after: line() };
})()`);
ok(gateOf(/Alpha/.test(ACC.one || '')) && !/Beta/.test(ACC.one || '') && gateOf(/Alpha/.test(ACC.two || '')) && gateOf(/Beta/.test(ACC.two || '')) && verdictOf(/Gamma/.test(ACC.three || '')), `⑤b line 3 follows the access list — one, two, three principals in turn (the assignment — the FIRST row — never changed; round 4's signature kept "Alpha" for ever): ${J([ACC.one, ACC.two, ACC.three])}`, J(ACC));
ok(gateOf(ACC.rebuilt) && gateOf(ACC.kept) && ACC.after === null, '⑤b …the row is rebuilt when its facts change and KEPT when they do not (the same digest again = the same element); the plain digest takes line 3 away', J(ACC));
// ═══ ⑤c THE ACCOUNT HEAD SURVIVES A BROADCAST TOO (verify round 5) ═══
// the rows were memoised in round 4, but the section HEAD (the fold, ⋯), the grain lines and "Show all" were rebuilt
// per draw — a trusted click on ⋯ across a broadcast opened no menu, a click on the head toggled no fold (reproduced)
console.log('⑤c a trusted click on the account head\'s ⋯ (and on the head itself) across a broadcast lands');
/** The hub's own word, by its form (channels-engine notify([], { full: false })), handed to `list` (the page's handlers) */
const hubWordOf = (d, list) => `{ const said = ${J({ ...d, partial: true, conversations: [] })}; ${relayBroadcastJs("{ type: 'channels-updated', changed: [], changedKeys: [], partial: true, digest: said }", list)} }`;
/** WHAT A LEG LEAVES IS LAID BACK WHOLE before the next one begins, and waited for (主开发 r18055, r18056, lane bl-tests-a). A press on the head folds the
 *  section and draws nothing; until row B-adb0 the part Accounts then folded at the NEXT draw, since every section in it is folded, and there are two roads to one: a word of
 *  the hub (`channels-updated`), and the hub's echo of the page's own save where the save's answer came first. The leg opened its section again by a second
 *  press, which draws nothing either: the part stayed folded, as long as no word came and the second echo met the second save still out (it is passed over
 *  then), and the ⋯ of three legs in a row had no box (2.369.461's candidate, the first try). So: the page's own saves are answered first; then the
 *  HUB is told the scene, as another page of the same person would, and its echo draws it, behind every older echo (`redrawSceneLaid` numbers it); and the
 *  section open, the part open, the ⋯ with a box and no menu are read off the page, frame by frame, SCENE_MS at most. */
let scenes = 0;
const atHead = `(() => { const sec = document.querySelector('.chan-sec.chan-account'), part = document.querySelector('.chan-part[data-part="accounts"]'), more = sec && sec.querySelector('.chan-sec-more'), r = more ? more.getBoundingClientRect() : null; return { secOpen: !!sec && !sec.classList.contains('chan-collapsed'), partOpen: !!part && !part.classList.contains('chan-part-collapsed'), box: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width)] : null, menus: document.querySelectorAll('.context-menu').length }; })()`;
async function layBack(p) {
  const n = ++scenes, t0 = Date.now();
  const frames = (cond) => p.evaljs(`(async () => { const S = window.__saves, t0 = performance.now(); for (;;) { const at = ${atHead}; const there = !!(${cond}); if (there || performance.now() - t0 > ${SCENE_MS}) return { there, out: S.out, laid: S.laid, ...at }; await new Promise((r) => requestAnimationFrame(() => r())); } })()`);
  const quiet = await frames('S.out === 0');
  if (!quiet.there) return { whole: false, why: 'a save of the page was never answered', ...quiet };
  const said = await api('PATCH', '/api/user-state', { channelsPanelFolds: SCENE, redrawSceneLaid: n });
  const s = await frames(`S.laid === ${n} && at.secOpen && at.partOpen && at.box && at.box[2] > 0 && at.menus === 0`);
  return { whole: s.there, n, status: said.status, ms: Date.now() - t0, ...s };
}
/** A trusted click on `sel` with a partial broadcast between the press and the release: what happened? It begins on the whole scene and leaves what it did */
async function clickHeadAcross(p, d, sel, bc, { hideMs = 0, waitBox = true, hubWord = false, asItWas = false } = {}) {
  const scene = await layBack(p);
  if (!scene.whole) return { found: false, scene };   // named: the scene was never whole, nothing pressed
  // 主开发 r17472 (lane bl-tests-a): THE HUB SPEAKS TOO. Its own `channels-updated` carries the count that the HUB holds, and the hub knows nothing of this
  // suite's +1: coming behind the test's broadcast and before the next frame, it puts the count back, as it must (a message that really came is in the hub's
  // count). One such word is due within 5 s of the window that ④ opens (channels-engine clockCensus: a broadcast that soon behind the last count of
  // the tiers arms one more); read once, it came 0.8 s before ⑤d's own. The read as it was asked each frame whether the title is another one: the patch had landed, and it said «not landed» (the hosted run of
  // 2.369.458's candidate, both tries). The panel draws in the broadcast's own turn, so the title is read there, right before the broadcast and right behind
  // it (`count`); a draw that comes later is still waited for, frame by frame. `hubWord` (the red formed at will): the hub's word said right behind the
  // test's, and once before the press; `asItWas`: the read by frames alone
  const TITLE = "((document.querySelector('.chan-sec.chan-account .chan-sec-count') || {}).title || '')";
  const hubSays = hubWordOf(d);
  if (hubWord) await p.evaljs(`(() => { ${hubSays} return 1; })()`);
  // 主开发 r13542 (lane bl-tests-a): THE PRESS WAITS FOR A LAID-OUT BUTTON (placed, never timed). The 2.369.447 release run's first
  // try (heavy 1/7) and the hosted run of 12-16 (job 153109457797: box0 [0,0,0], under DIV, menus 0, sameHead and landed true): the
  // ⋯ read NO box right after scrollIntoView, so the press went to the centre of an empty rect, (0,0), before any broadcast, and no
  // click landed. The press point is now taken only once the button HAS a box and is itself under its centre (frames, bounded
  // 2 s); `waited` / `frames` say how long. Never laid out: the leg names the box and its display chain (a product find if the
  // panel's own redraw is what hides it). `hideMs` (the red formed at will): the button hidden that long at the press;
  // `waitBox: false`: the read as it was (once, at once) — its press point is then only judged, never pressed
  const pt = await p.evaljs(`(async () => { const sel = ${J(sel)}; const e0 = document.querySelector(sel); if (!e0) return null; e0.scrollIntoView({ block: 'center' }); const had = Math.round(e0.getBoundingClientRect().width); if (${J(hideMs)} > 0) { e0.style.display = 'none'; setTimeout(() => { e0.style.display = ''; }, ${J(hideMs)}); } const frame = () => new Promise((res) => requestAnimationFrame(() => res())); const t0 = performance.now(); let frames = 0, e = e0, r = e0.getBoundingClientRect(); const laid = () => { e = document.querySelector(sel); if (!e) return false; r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; const u = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!u && !!u.closest(sel); }; if (${J(waitBox)}) { while (!laid() && performance.now() - t0 < 2000) { await frame(); frames++; } } const isLaid = r.width > 0 && r.height > 0; const chain = []; for (let n = e; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') chain.push(String(n.className || n.tagName) + ':' + cs.display + '/' + cs.visibility); } window.__saves.want = sel; window.__saves.hit = null; window.__m0 = document.querySelectorAll('.context-menu').length; window.__c0 = document.querySelector('.chan-sec.chan-account').classList.contains('chan-collapsed'); window.__h0 = document.querySelector('.chan-sec.chan-account .chan-sec-head'); window.__box0 = [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; window.__t0 = (document.querySelector('.chan-sec.chan-account .chan-sec-count') || {}).title || ''; const x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2); const u0 = document.elementFromPoint(x, y); return { x, y, had, laid: isLaid, waited: Math.round(performance.now() - t0), frames, chain, box: window.__box0, underPress: u0 ? (u0.closest(sel) ? 'the button' : String(u0.className || u0.tagName)) : null }; })()`);
  if (!pt) return { found: false };
  if (!waitBox) { await sleep(hideMs + 100); return { found: true, judgedOnly: true, had: pt.had, laid: pt.laid, chain: pt.chain, pressAt: [pt.x, pt.y], underPress: pt.underPress, box0: pt.box }; }   // the read as it was: its press point judged, never pressed
  if (!pt.laid) return { found: true, laid: false, waited: pt.waited, frames: pt.frames, chain: pt.chain, box0: pt.box };   // never laid out within the bound: named
  await pressDown(p, pt);
  // design 008: the card's unread is the ACCOUNT's kept count (adapters[].scheduler.unread) — an 'unread' broadcast moves it as a message does
  // `bc`: false = no broadcast; true = a partial digest naming ONE row unchanged (round 5); 'unread' = the same row with
  // its unread one more than the last such broadcast said — the head's COUNT title changes ("{n} conversations · {k} unread"), what every message brings (round 6)
  if (bc) { await p.evaljs(`(() => { const d = ${J(d)}; const more = ${J(bc === 'unread')} ? (window.__more = (window.__more || 0) + 1) : 0; const rows = d.conversations.slice(0, 1).map((c) => (more ? { ...c, unread: (Number(c.unread) || 0) + more } : c)); const adapters = (d.adapters || []).map((a) => (more && rows[0] && a.id === rows[0].adapterId && a.scheduler ? { ...a, scheduler: { ...a.scheduler, unread: (Number(a.scheduler.unread) || 0) + more } } : a)); const one = { ...d, adapters, partial: true, conversations: rows }; window.__t1 = ${TITLE}; ${relayBroadcastJs("{ type: 'channels-updated', digest: one, partial: true }")} window.__t2 = ${TITLE}; ${hubWord ? hubSays : ''} return 1; })()`);
    // PLACED, never timed (主开发 r1021): the release waits for the patch to have landed — the count's title changed (an
    // 'unread' broadcast) or one drawn frame (a same-row one) — bounded, said if it never lands
    await p.evaljs(`(async () => { const want = ${J(bc === 'unread')}, asItWas = ${J(asItWas)}, from = asItWas ? window.__t0 : window.__t1; const t0 = Date.now(); const frame = () => new Promise((r) => requestAnimationFrame(() => r())); for (;;) { await frame(); if (!want || (!asItWas && window.__t2 !== window.__t1) || ${TITLE} !== from) { window.__landed = true; break; } if (Date.now() - t0 > 2000) { window.__landed = false; break; } } await frame(); const u = document.elementFromPoint(${pt.x}, ${pt.y}); window.__under = u ? (u.closest(${J(sel)}) ? 'the button' : String(u.className || u.tagName)) : null; return 1; })()`); }
  await letUp(p, pt);
  await sleep(300);
  const back = await p.evaljs(`(() => { const menus = document.querySelectorAll('.context-menu').length - window.__m0; const mm = document.querySelector('.context-menu'); const at = mm ? [Math.round(mm.getBoundingClientRect().left), Math.round(mm.getBoundingClientRect().top)] : null; const sec = document.querySelector('.chan-sec.chan-account'); const toggled = sec.classList.contains('chan-collapsed') !== window.__c0; const sameHead = sec.querySelector('.chan-sec-head') === window.__h0; const b = document.querySelector(${J(sel)}); const r1 = b ? b.getBoundingClientRect() : null; const box1 = r1 ? [Math.round(r1.left), Math.round(r1.top), Math.round(r1.width)] : null; const moved = !!box1 && JSON.stringify(box1) !== JSON.stringify(window.__box0); const landed = window.__landed !== false, count = [window.__t1 || null, window.__t2 || null], stands = ${TITLE}; for (const m of document.querySelectorAll('.context-menu')) m.remove(); return { found: true, hit: window.__saves.hit, menus, at, toggled, sameHead, landed, count, stands, moved, under: window.__under || null, box0: window.__box0, box1 }; })()`);
  if (back.hit !== 'the button') { back.missed = `the press fell on ${back.hit}`; back.closed = await closeWindows(p); }   // …and what it opened there is closed
  return { ...back, laid: pt.laid, waited: pt.waited, frames: pt.frames };
}
/** A LEG WHOSE PRESS DID NOT LAND ENDS THERE, BY NAME: one red line. `at`: the leg compares with the place of the plain click (H0); had that one none, it is not read */
const pressed = (H, leg, { at = false } = {}) => {
  if (at && !(H0.menus === 1 && H0.at)) { console.log(`  · NOT READ: ${leg} — the plain click gave no place to compare with`); return false; }
  const why = H.missed || (!H.found ? `nothing was pressed${H.scene ? ', the scene was not whole' : ''}` : H.laid === false ? 'the button had no box' : null);
  if (why) ok(false, `${leg}: THE LEG ENDS HERE, ${why}`, J(H));
  return !why;
};
const H0 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', false);
const H1 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', true);
const H2 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-name', true);
if (pressed(H0, '⑤c the plain click')) ok(gateOf(H0.found) && H0.menus === 1, 'FIXTURE (⑤c): a plain trusted click on the account head\'s ⋯ opens its menu', J(H0));
if (pressed(H1, '⑤c the ⋯ click across a broadcast', { at: true })) ok(gateOf(H1.found) && H1.menus === 1 && gateOf(H1.sameHead) && J(H1.at) === J(H0.at) && gateOf(H0.at) && H0.at[1] > 20, `⑤c the ⋯ click ACROSS a broadcast opens the menu — the head rebuilt the same is the same element (reconcile keeps an equal node, handlers refreshed), and the menu opens UNDER the button (${J(H1.at)} = the plain click's ${J(H0.at)}; an adopted handler anchored on its fresh, detached button would open it at the corner)`, J([H0, H1]));
if (pressed(H2, '⑤c the head click across a broadcast')) ok(gateOf(H2.found) && gateOf(H2.toggled) && verdictOf(H2.sameHead), '⑤c the head click ACROSS a broadcast toggles the fold', J(H2));
// ⑤d THE HEAD IS A KEPT NODE, PATCHED IN PLACE (verify round 6, 2026-09-27): a broadcast that CHANGES the count's title
// (a conversation's unread +1 — every message a pass brings on a busy account) made round 5's rebuilt head UNEQUAL, so it
// was replaced and a trusted 300 ms press on ⋯ across it was lost (3/3 reproduced; 10 % of presses at a message every
// 3 s, 70 % under the ingest storm). The head is built once per account and patched: the same element, the new title.
// r1021 (主开发, the red-then-green of 2026-11-19 and of the 2.369.414 cure candidate's hosted heavy shard 2/7): the
// broadcast was a RANDOM jump of 1–1000 unread (the count grew 0–3 digits a run: when the name sits at its minimum width
// the ⋯ moves by the count's new digits) and the release came 40 ms after it, TIMED. Now ONE message's +1, the release
// PLACED after the patch landed (the count's title changed, a frame drawn), and the leg says what was under the pointer at
// the release and whether the button moved — a red names its cause
console.log('⑤d a trusted click on ⋯ across a broadcast that CHANGES the head\'s count lands, the title patched in place');
const H4 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', 'unread');
if (pressed(H4, '⑤d the ⋯ click across an unread-changing broadcast', { at: true })) ok(gateOf(H4.found) && gateOf(H4.landed) && H4.menus === 1 && gateOf(H4.sameHead) && J(H4.at) === J(H0.at) && verdictOf(/未读|unread/.test(H4.count?.[1] || '')), `⑤d the ⋯ click across an unread-changing broadcast opens the menu under the button — the SAME head element, its count title now "${H4.count?.[1]}"`, J(H4));
console.log(`  · ⑤d MEASURE (主开发 r13542): the ⋯ had its box ${H4.waited} ms after the scroll (${H4.frames} frame(s)) before the press`);
// 主开发 r13542: THE RED FORMED AT WILL — the ⋯ with NO BOX at the press (hidden 300 ms: the 12-16 run's box0 [0,0,0]). The read as it
// was takes the empty box at once — its press point is judged, never pressed (a real press there could hit another control); the
// read as it is waits for the box, and the same click across the same broadcast opens the menu under the button
const HW = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', 'unread', { hideMs: 300, waitBox: false });
ok(gateOf(HW.judgedOnly) && HW.had > 0 && HW.laid === false && J(HW.box0) === J([0, 0, 0]) && HW.chain.length === 1 && gateOf(/chan-sec-more/.test(HW.chain[0])) && verdictOf(HW.underPress !== 'the button'), 'RED FORMED AT WILL (主开发 r13542, the 447 first try): the ⋯ with no box at the press (hidden itself, nothing round it folded), read at once as the leg was — box [0,0,0], its press point not the button: no click would land', J(HW));
const HN = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', 'unread', { hideMs: 300 });
if (pressed(HN, '⑤d the box-less ⋯', { at: true })) ok(gateOf(HN.found) && gateOf(HN.laid) && gateOf(HN.landed) && HN.menus === 1 && J(HN.at) === J(H0.at) && verdictOf(HN.waited >= 250), `⑤d THE SAME BOX-LESS ⋯, the press as it is now: it waited for the box (${HN.waited} ms) and the click across the broadcast opened the menu under the button`, J(HN));
const H5 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-name', 'unread');
if (pressed(H5, '⑤d the head click across an unread-changing broadcast')) ok(gateOf(H5.found) && gateOf(H5.landed) && gateOf(H5.toggled) && verdictOf(H5.sameHead), '⑤d the head click across an unread-changing broadcast toggles the fold', J(H5));
// 主开发 r17472: THE RED FORMED AT WILL — the hub's own word right behind the test's broadcast, before a frame is drawn. The read as it was (by frames) sees the
// hub's count before and after and says «not landed», with the menu open under the button; the read as it is sees the count go up in the broadcast's own turn.
// Either way the head shows in the end what the hub said last. Each of the two is judged by its own counts and by the number the hub holds, never by another leg's
const HUB_UNREAD = first.adapters.find((a) => a.id === 'lark').scheduler.unread, unreadOf = (title) => Number((/(\d+)\D*$/.exec(String(title || '')) || [])[1]);
const HW1 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', 'unread', { hubWord: true, asItWas: true });
if (pressed(HW1, '⑤d the hub\'s word, read by frames', { at: true })) ok(gateOf(HW1.found) && HW1.landed === false && HW1.menus === 1 && gateOf(HW1.sameHead) && J(HW1.at) === J(H0.at) && unreadOf(HW1.count?.[0]) === HUB_UNREAD && unreadOf(HW1.count?.[1]) > HUB_UNREAD && verdictOf(HW1.stands === HW1.count?.[0]), `RED FORMED AT WILL (主开发 r17472, the hosted run of 12-24): the hub's own word behind the test's broadcast, the title read by frames as the leg was — "${HW1.stands}" at every one of them, «not landed», though the count had gone up ("${HW1.count?.[1]}") and the menu stands under the button`, J(HW1));
const HW2 = await clickHeadAcross(p1, digest, '.chan-sec.chan-account .chan-sec-more', 'unread', { hubWord: true });
if (pressed(HW2, '⑤d the hub\'s word, read in its turn', { at: true })) ok(gateOf(HW2.found) && gateOf(HW2.landed) && HW2.menus === 1 && gateOf(HW2.sameHead) && J(HW2.at) === J(H0.at) && unreadOf(HW2.count?.[0]) === HUB_UNREAD && unreadOf(HW2.count?.[1]) > HUB_UNREAD && verdictOf(HW2.stands === HW2.count?.[0]), `⑤d THE SAME WORD OF THE HUB, the title read in the broadcast's own turn: the count went up ("${HW2.count?.[1]}"), the menu opened under the button, and the head shows what the hub said last ("${HW2.stands}")`, J(HW2));
// 主开发 r18055, r18056: WHAT A LEG LEFT, FORMED AT WILL by each of its two roads alone. The section is folded by its head and opened again by its head, as the legs
// did; between the two comes ONE draw: the hub's word, or the hub's echo of the first save, handed on after that save was answered. The second save's answer
// is kept back until its echo has come (passed over: a save is out), and the hub's own words wait outside: nothing else may draw. Until row B-adb0 (主开发 r18075)
// that draw folded the whole part, and the next leg began there: the section open, the part folded, the ⋯ with no box. The panel now holds the part as the
// page opened it: judged here on both roads; what it was stands in ⑪, on the panel as it was
const foldedAndOpened = (road) => `(async () => {
  const S = window.__saves, ws = window.app.ws, all = ws.globalHandlers, waits = [];
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const until = async (f) => { const t0 = performance.now(); while (!f()) { if (performance.now() - t0 > ${SCENE_MS}) return false; await frame(); } return true; };
  const at = () => ${atHead}, hear = (m) => { for (const h of [...all]) { try { h(m); } catch {} } };
  ws.globalHandlers = [(m) => { if (m.type === 'channels-updated') waits.push(m); else hear(m); }];
  let letGo = () => {};
  try {
    const head = document.querySelector('.chan-sec.chan-account .chan-sec-head'), out = { from: at() };
    head.click(); out.folded = at();
    if (${J(road)} === 'word') ${hubWordOf(digest, 'all')}
    else { out.answered = await until(() => S.out === 0); const state = await (await fetch('/api/user-state')).json(); out.said = (state.channelsPanelFolds || {})['acct:lark']; out.before = at(); hear({ type: 'user-state-updated', state }); }
    out.drawn = at();
    out.quiet1 = await until(() => S.out === 0);   // the first save is answered before the second is made: the hub lands them in this order
    const opens = S.opens; S.hold = new Promise((r) => { letGo = r; });
    head.click(); out.opened = at();
    out.echoed = await until(() => S.opens > opens); out.passedOver = S.out > 0; out.stays = at();
    letGo(); out.quiet = await until(() => S.out === 0); await frame(); out.left = at();
    return out;
  } finally { letGo(); ws.globalHandlers = all; for (const m of waits) hear(m); }
})()`;
const ROADS = [['word', 'a word of the hub between the two presses'], ['echo', 'the first save answered before its echo came, the second echo while the second save was out']];
const partStood = (x) => !!x && x.partOpen, wholeAt = (x) => !!x && x.secOpen && x.partOpen && x.box[2] > 0;
/** the road was gone: the section folded by its head with nothing drawn, the one draw between, the second echo passed over */
const roadGone = (road, from, R) => from.whole && wholeAt(R.from) && !R.folded.secOpen && R.folded.partOpen && (road === 'word' || (R.answered && R.said === true)) && R.quiet1 && R.echoed && R.passedOver && R.quiet;
for (const [road, words] of ROADS) {
  const from = await layBack(p1);
  const R = await p1.evaljs(foldedAndOpened(road));
  ok(roadGone(road, from, R) && partStood(R.drawn) && !R.drawn.secOpen && wholeAt(R.opened) && wholeAt(R.stays) && wholeAt(R.left), `⑤d B-adb0 (${road}): ${words} — the part Accounts stands as the page opened it, and the section opened again has its ⋯ in sight`, J({ from, R }));
}
const scrollerOf = `(() => { for (let n = document.querySelector('.chan-groups').parentElement; n; n = n.parentElement) { const oy = getComputedStyle(n).overflowY; if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n; } return document.scrollingElement; })()`;
/** THE CAUSE OF THE LONE RUNS' TWO REDS, FORMED AT WILL (主开发 r18083, row B-0add): the hub's echo of a saved state makes the side bar render, though nothing in it
 *  changes; the head is scrolled into sight in that very turn, before the render's next frame. Where it stands then, and two frames later */
async function lookInTheEcho(p) {
  const n = ++scenes;
  await p.evaljs(`(async () => {
    const frames = async () => { for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(() => r())); };
    const head = () => document.querySelector('.chan-sec.chan-account .chan-sec-head'), y = () => Math.round(head().getBoundingClientRect().top), place = () => Math.round(${scrollerOf}.scrollTop);
    document.querySelectorAll('.chan-grow')[30].scrollIntoView({ block: 'center' }); await frames();   // well below the top: at the very top a render has no place to write back
    window.__look = new Promise((res) => { const off = window.app.ws.onGlobal((m) => { if (m.type !== 'user-state-updated' || Number((m.state || {}).redrawSceneLaid) !== ${n}) return; if (typeof off === 'function') off();
      queueMicrotask(async () => { const from = place(), before = y(); head().scrollIntoView({ block: 'center' }); const looked = place(), seen = y(), x = Math.round(head().getBoundingClientRect().left + 60); await frames(); res({ from, before, looked, seen, x, at: place(), stands: y() }); }); }); });
    return 1;
  })()`);
  await api('PATCH', '/api/user-state', { channelsPanelFolds: SCENE, redrawSceneLaid: n });
  return p.evaljs(`Promise.race([window.__look, new Promise((r) => setTimeout(() => r({ late: true }), ${SCENE_MS}))])`);
}
const E1 = await lookInTheEcho(p1);
ok(E1.from > 500 && E1.looked - E1.from > 1000 && E1.at === E1.looked && E1.stands === E1.seen, `⑤d the head scrolled into sight in the turn of the hub's echo stands there two frames later (the list's place ${E1.from} → ${E1.looked}, then ${E1.at}; the head at y ${E1.seen}, then ${E1.stands}): a press lands on what was looked at`, J(E1));
const last = await layBack(p1);
ok(verdictOf(last.whole), 'the scene is whole again when the page is left: the later pages read the same folds from the hub', J(last));
await leave(p1);

// ═══ ⑤d SEAMLESS LISTS (owner 2026-10-03: no "Show more" — the list's end loads itself) ═══
console.log('⑤d the lists load as their end comes near: a skeleton row while a page is read, nothing at the end, focus reads on, the range kept across a whole broadcast, a tall screen filled within a bound');
const SEAMLESS = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const of = window.fetch; window.__rowsReads = 0;
  window.fetch = async (u, o) => { if (String(u).includes('/api/channels/rows')) { window.__rowsReads++; if (!/[?&]adapter=/.test(String(u))) window.__allReads = (window.__allReads || 0) + 1; await sleep(Number(window.__hold || 0)); } return of(u, o); };
  ${SHOW}
  const seg = [...document.querySelectorAll('.chan-view-btn')].find((x) => x.getAttribute('aria-pressed') === 'false'); if (seg) seg.click();
  for (let i = 0; i < 80 && document.querySelectorAll('.chan-groups .chan-grow').length < 60; i++) await sleep(100);
  for (let i = 0; i < 150 && (window.__allReads || 0) < (window.__fills || 0); i++) await sleep(100);   // a screen that fills itself: its reads are waited for, then counted once they rest
  await sleep(window.__settle || 300);
  return { grows: document.querySelectorAll('.chan-groups .chan-grow').length, reads: window.__rowsReads, allReads: window.__allReads || 0 };
})()`;
const grows = `document.querySelectorAll('.chan-groups .chan-grow').length`;
const endOf = `document.querySelector('.chan-groups .chan-list-end')`;
{
  const p5 = await newPage();
  await p5.cdp('Emulation.setFocusEmulationEnabled', { enabled: true });   // a background headless page defers focus events
  ok(verdictOf(await p5.load()), 'the page loaded');
  await p5.evaljs(`window.__hold = 600; 1`);
  const s0 = await p5.evaljs(SEAMLESS);
  const S = await p5.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const G = () => ${grows}, E = () => ${endOf};
    const out = { g0: G(), buttons: [...document.querySelectorAll('button')].filter((x) => /显示更多|Show more|显示全部/.test(x.textContent)).length };
    E().scrollIntoView({ block: 'end' });
    let sk = null;   // waited for by its own sight (the page is held 600 ms by the scene), never at a fixed time after the scroll
    for (let i = 0; i < 250 && !sk; i++) { sk = document.querySelector('.chan-groups .chan-list-end.chan-row-skeleton'); if (!sk) await sleep(20); }
    out.skel = sk ? { role: sk.getAttribute('role'), busy: sk.getAttribute('aria-busy'), label: sk.getAttribute('aria-label'), h: Math.round(sk.getBoundingClientRect().height), button: sk.tagName === 'BUTTON' || !!sk.querySelector('button') } : null;
    for (let i = 0; i < 80 && G() <= out.g0; i++) await sleep(50);
    out.g1 = G();
    window.__hold = 0;
    const sc = ${scrollerOf};
    sc.scrollTop = 0; await sleep(400);
    out.g2a = G();
    E().focus({ preventScroll: true });
    for (let i = 0; i < 60 && G() <= out.g2a; i++) await sleep(50);
    out.g2 = G(); out.focusTop = sc.scrollTop;
    for (let k = 0; k < 12 && G() < 270 && E(); k++) { const n = G(); E().scrollIntoView({ block: 'end' }); for (let i = 0; i < 60 && G() === n; i++) await sleep(50); }
    await sleep(300);
    sc.scrollTop = Math.max(0, sc.scrollTop - 600); await sleep(300);
    out.g3 = G(); out.top3 = sc.scrollTop;
    const first = await (await fetch('/api/channels')).json();
    ${relayBroadcastJs("{ type: 'channels-updated', digest: { ...first, partial: false } }")}
    await sleep(150); out.g4mid = G();
    await sleep(2500);
    out.g4 = G(); out.top4 = sc.scrollTop;
    for (let k = 0; k < 40 && E(); k++) { const n = G(); E().scrollIntoView({ block: 'end' }); for (let i = 0; i < 60 && G() === n; i++) await sleep(50); }
    await sleep(300);
    out.gEnd = G(); out.endAtEnd = !!E(); out.skelAtEnd = !!document.querySelector('.chan-groups .chan-row-skeleton');
    return out;
  })()`);
  ok(S.buttons === 0, '⑤d no "Show more" / "Show all" button anywhere in the panel', J(S));
  ok(!!S.skel && S.skel.role === 'status' && S.skel.busy === 'true' && gateOf(zhLike('Loading more conversations…').test(S.skel.label || '')) && S.skel.h >= 20 && !S.skel.button, `⑤d while the next page is read a SKELETON ROW stands at the end (role=status, "${S.skel && S.skel.label}", ${S.skel && S.skel.h} px) — not a button`, J(S.skel));
  ok(S.g0 >= 60 && S.g1 > S.g0, `⑤d the end coming into view reads the next page — row 61 appears (${S.g0} → ${S.g1} rows)`, J(S));
  ok(S.g2 > S.g2a && S.focusTop < 50, `⑤d keyboard / a screen reader: focus reaching the end reads on with no scroll at all (${S.g2a} → ${S.g2} rows, scrollTop ${S.focusTop})`, J(S));
  ok(S.g3 > 200 && S.g4mid >= S.g3 && S.g4 >= S.g3 && Math.abs(S.top4 - S.top3) <= 2, `⑤d a WHOLE broadcast keeps the range read (${S.g3} rows → ${S.g4mid} at once → ${S.g4} after the re-read, past one 200-row page) and the scroll (${S.top3} → ${S.top4} px) — never back to the top`, J(S));
  ok(S.gEnd >= N && !S.endAtEnd && !S.skelAtEnd, `⑤d at the end nothing is drawn after the last row (${S.gEnd} rows)`, J(S));
  await leave(p5);
  // a TALL screen the first page does not fill reads on by itself — within a bound; a resize storm does not chain reads
  const p6 = await newPage();
  await p6.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 3200, deviceScaleFactor: 1, mobile: false });
  ok(verdictOf(await p6.load()), 'the tall page loaded');
  await p6.evaljs(`window.__settle = 3000; window.__fills = 2; 1`);
  const T6 = await p6.evaljs(SEAMLESS);
  for (let k = 0; k < 12; k++) { await p6.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: k % 2 ? 3200 : 500, deviceScaleFactor: 1, mobile: false }); await sleep(120); }
  await sleep(2500);
  const T7 = await p6.evaljs(`(() => ({ grows: ${grows}, reads: window.__rowsReads, allReads: window.__allReads || 0 }))()`);
  ok(T6.grows > 60 && T6.allReads >= 2 && T6.allReads <= 6 && T6.grows < N, `⑤d a 3200 px screen the first page does not fill reads on by itself, within the bound (All: ${T6.allReads} reads ≤ 1 + 5, ${T6.grows} rows of ${N}; every list: ${T6.reads})`, J(T6));
  ok(T7.reads - T6.reads <= 3 && T7.grows < N, `⑤d twelve resizes (maximize / restore) do not chain reads: ${T7.reads - T6.reads} more, ${T7.grows} rows of ${N}`, J([T6, T7]));
  await leave(p6);
}

// ═══ ⑥ CONTROL: the round-3 draw (replaceChildren) — the same measurements ═══
console.log('⑥ CONTROL: the scratch bundle rebuilt with reconcile = replaceChildren (the round-3 draw)');
{
  const rel = 'src/lib/channels-panel.js';
  const src = fs.readFileSync(path.join(wt, rel), 'utf-8');
  const from = `  for (const k of [...kids]) if (!want.has(k)) k.remove();
  for (let i = 0; i < out.length; i++) if (kids[i] !== out[i]) parent.insertBefore(out[i], kids[i] || null);`;
  ok(verdictOf(src.includes(from)), 'CONTROL setup: the in-place reconcile is spelled once');
  fs.writeFileSync(path.join(wt, rel), src.replace(from, '  parent.replaceChildren(...out);'));   // the SCRATCH copy only — never the checkout
  bundle();
  const p2 = await newPage();
  ok(verdictOf(await p2.load()), 'the control page loaded');
  const O2 = await p2.evaljs(OPEN);
  const M2 = await p2.evaljs(MEASURE(digest));
  console.log(`    (control: whole ${M2.whole.join(' / ')} ms · partial ${M2.partial.join(' / ')} ms · storm ${M2.storm.share} %, long frames ${M2.storm.longGaps}, p95 ${M2.storm.p95} ms)`);
  const best = Math.min(...M.partial), worst2 = Math.min(...M2.partial);
  ok(O2.rows >= N && worst2 >= 4 * Math.max(1, best), `CONTROL: with replaceChildren the partial redraw is ≥ 4× slower (${worst2} ms vs ${best} ms) — ② would redden`, J([M.partial, M2.partial]));
  const C2 = await clickAcrossBroadcast(p2, digest);
  ok(C2.chanWindows === 0, `CONTROL: with replaceChildren the same trusted click across a broadcast is LOST (${C2.chanWindows} window opened) — ④ would redden`, J(C2));
  await leave(p2);
}
// ═══ ⑦ CONTROL (round 5): the ROUND-4 panel — reconcile without the equal-node keep, the signature without access ═══
console.log('⑦ CONTROL: the scratch bundle rebuilt as round 4 left it (no equal-node keep; `access` off the signature)');
{
  const rel = 'src/lib/channels-panel.js';
  const src = fs.readFileSync(path.join(repo, rel), 'utf-8');   // the checkout's text (the ⑥ control rewrote the scratch copy)
  const keep = /  \/\/ a fresh node equal to the old one at its index is the old one \(kept, handlers refreshed\)\n  for \(let i = 0; i < out\.length && i < kids\.length; i\+\+\) \{\n[\s\S]*?\n  \}\n(?=  for \(const k of \[\.\.\.kids\]\))/;
  const sigLine = 'conv.assignment, conv.access, conv.watchers, conv.held]);';
  // round 6 keeps the head by KEY (a layer above the equal-node keep): the round-5 shape builds it fresh per draw
  const headKeep = "const h = keep('head:' + a.id, () => {";
  const headFresh = "const h = ((k, make) => make())('head:' + a.id, () => {";
  ok(gateOf(keep.test(src)) && gateOf(src.includes(sigLine)) && verdictOf(src.includes(headKeep)), 'CONTROL setup (round 5): the equal-node keep, the access + watchers signature entries and the round-6 kept head are spelled once');
  fs.writeFileSync(path.join(wt, rel), src.replace(keep, '').replace(sigLine, 'conv.assignment, conv.held]);').replace(headKeep, headFresh));   // the SCRATCH copy only
  bundle();
  const p3 = await newPage();
  ok(verdictOf(await p3.load()), 'the round-4 control page loaded');
  await p3.evaljs(OPEN);
  const ACC3 = await p3.evaljs(`(async () => {
    const fire = (dd) => { ${relayBroadcastJs("{ type: 'channels-updated', digest: dd, partial: !!dd.partial }")} };
    const line = () => { const r = document.querySelector('.chan-row[data-conv="lark/oc_5"]'); const a = r && r.querySelector('.chan-row-assign'); return a ? a.textContent : null; };
    fire(${J(withAccess(digest, ['Alpha']))}); await new Promise((r) => setTimeout(r, 50));
    const one = line();
    fire(${J(withAccess(digest, ['Alpha', 'Beta']))}); await new Promise((r) => setTimeout(r, 50));
    return { one, two: line() };
  })()`);
  ok(gateOf(/Alpha/.test(ACC3.one || '')) && !/Beta/.test(ACC3.two || ''), `CONTROL (round 5): with round 4's signature the row still says "${ACC3.two}" after [Alpha, Beta] was saved — ⑤b would redden`, J(ACC3));
  const H3 = await clickHeadAcross(p3, digest, '.chan-sec.chan-account .chan-sec-more', true);
  if (pressed(H3, 'CONTROL (round 5) the ⋯ click')) ok(gateOf(H3.found) && H3.menus === 0 && !H3.sameHead, 'CONTROL (round 5): without the equal-node keep the ⋯ click across a broadcast opens NO menu (the head was detached) — ⑤c would redden', J(H3));
  await leave(p3);
}
// ═══ ⑧ CONTROL (round 6): the ROUND-5 panel — the equal-node keep present, the head built fresh per draw ═══
console.log('⑧ CONTROL: the scratch bundle rebuilt as round 5 left it (the head fresh per draw, kept only while equal)');
{
  const rel = 'src/lib/channels-panel.js';
  const src = fs.readFileSync(path.join(repo, rel), 'utf-8');
  const headKeep = "const h = keep('head:' + a.id, () => {";
  ok(verdictOf(src.includes(headKeep)), 'CONTROL setup (round 6): the kept head is spelled once');
  fs.writeFileSync(path.join(wt, rel), src.replace(headKeep, "const h = ((k, make) => make())('head:' + a.id, () => {"));   // the SCRATCH copy only
  bundle();
  const p4 = await newPage();
  ok(verdictOf(await p4.load()), 'the round-5 control page loaded');
  await p4.evaljs(OPEN);
  const H6 = await clickHeadAcross(p4, digest, '.chan-sec.chan-account .chan-sec-more', true);
  const H7 = await clickHeadAcross(p4, digest, '.chan-sec.chan-account .chan-sec-more', 'unread');
  if (pressed(H6, 'CONTROL (round 6) setup')) ok(gateOf(H6.found) && H6.menus === 1 && verdictOf(H6.sameHead), 'CONTROL (round 6) setup: round 5\'s own leg still holds on its copy — a same-row broadcast keeps the equal head', J(H6));
  if (pressed(H7, 'CONTROL (round 6) the ⋯ click')) ok(gateOf(H7.found) && H7.menus === 0 && !H7.sameHead, 'CONTROL (round 6): with the head built fresh per draw an unread-changing broadcast REPLACES it and the ⋯ click across it opens NO menu — ⑤d would redden', J(H7));
  await leave(p4);
}

// ═══ ⑨ CONTROL (verify r1): the panel WITHOUT the list's end (no sentinel) — row 61 never appears ═══
console.log('⑨ CONTROL: the scratch bundle rebuilt with endOfList answering null');
{
  const rel = 'src/lib/channels-panel.js';
  const src = fs.readFileSync(path.join(repo, rel), 'utf-8');
  const from = '  function endOfList(name) {\n';
  ok(src.split(from).length === 2, 'CONTROL setup: endOfList is spelled once');
  fs.writeFileSync(path.join(wt, rel), src.replace(from, from + '    return null;   // CONTROL: no sentinel\n'));   // the SCRATCH copy only
  bundle();
  const p9 = await newPage();
  ok(verdictOf(await p9.load()), 'the control page loaded');
  const c0 = await p9.evaljs(SEAMLESS);
  const C9 = await p9.evaljs(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const sc = ${scrollerOf};
    for (let k = 0; k < 8; k++) { sc.scrollTop = sc.scrollHeight; await sleep(400); }
    return { grows: ${grows}, reads: window.__rowsReads };
  })()`);
  ok(c0.grows >= 60 && C9.grows === c0.grows, `CONTROL: without the sentinel the list never reads on — row 61 never appears (${c0.grows} → ${C9.grows} rows after 8 scrolls to the bottom) — ⑤d would redden`, J([c0, C9]));
  await leave(p9);
}

// ═══ ⑩ CONTROL (主开发 r18083): the side bar as it was — its late write of the list's place asks nobody ═══
console.log('⑩ CONTROL: the scratch bundle rebuilt with the side bar\'s late write as it was (the panel the checkout\'s)');
{
  const rel = 'src/lib/sidebar.js', src = fs.readFileSync(path.join(repo, rel), 'utf-8');
  const late = 'if (Math.abs(left - keep) > 2) frame(() => { if (el.scrollTop === left) el.scrollTop = keep; });', stood = 'if (!panel || this.listEl.firstElementChild !== panel) keepPlaces(hosts, keeps);';
  ok(src.split(late).length === 2 && src.split(stood).length === 2, 'CONTROL setup: the late write and the look at a panel that stood are spelled once');
  fs.copyFileSync(path.join(repo, 'src/lib/channels-panel.js'), path.join(wt, 'src/lib/channels-panel.js'));
  fs.writeFileSync(path.join(wt, rel), src.replace(late, 'frame(() => { if (Math.abs(el.scrollTop - keep) > 2) el.scrollTop = keep; });').replace(stood, 'keepPlaces(hosts, keeps);'));   // the SCRATCH copy only
  bundle();
  const p10 = await newPage();
  ok(verdictOf(await p10.load()), 'the control page loaded');
  await p10.evaljs(SEAMLESS);
  await p10.evaljs('window.__hold = 30000; 1');   // the head in sight brings the list's end near: its next page is kept back, it would lay rows above the head
  const E2 = await lookInTheEcho(p10);
  ok(E2.from > 500 && E2.looked - E2.from > 1000 && E2.at === E2.from && E2.stands > E2.seen + 1000, `RED FORMED AT WILL (主开发 r18083, two of three lone runs of 12-26): with the late write as it was the same look is taken back (the list's place ${E2.from} → ${E2.looked}, then ${E2.at} again; the head at y ${E2.seen}, then ${E2.stands}): the press would fall on another row`, J(E2));
  // …and what came of it in that run: pressed where the head was seen, the press falls on a row; its window goes into the hub's record (a page saves what a
  // person's press did, so the press is a trusted one). The page is left without it
  await p10.evaljs(`window.__saves.want = '.chan-sec.chan-account .chan-sec-head'; window.__saves.hit = null; 1`);
  const seenAt = { x: E2.x, y: E2.seen + 8 }; await pressDown(p10, seenAt); await letUp(p10, seenAt);
  const fellOn = await p10.evaljs('window.__saves.hit');
  const held = await recordHolds(1);
  ok(/^lark\/oc_/.test(fellOn || '') && held === 1, `RED FORMED AT WILL: a press where the head was seen falls on a row (${fellOn}) and opens its window, which the hub's record keeps (${held})`, J({ fellOn, held }));
  await leave(p10);
}

// ═══ ⑪ CONTROL (row B-adb0, 主开发 r18055, r18056, r18075): the panel AS IT WAS — the part's default worked out anew at every draw ═══
console.log('⑪ CONTROL: the scratch bundle rebuilt with the part Accounts folding at any draw (as it was): what a leg leaves, and the scene laid back');
{
  const rel = 'src/lib/channels-panel.js';
  const src = fs.readFileSync(path.join(repo, rel), 'utf-8');
  const from = 'accountsPartFold({ held: ACCOUNTS_FOLD, ';
  ok(src.split(from).length === 2, 'CONTROL setup: the part\'s held default is handed over once');
  fs.writeFileSync(path.join(wt, rel), src.replace(from, 'accountsPartFold({ held: null, '));   // the SCRATCH copy only
  fs.copyFileSync(path.join(repo, 'src/lib/sidebar.js'), path.join(wt, 'src/lib/sidebar.js'));   // ⑩'s side bar goes
  bundle();
  const pA = await newPage();
  ok(verdictOf(await pA.load()), 'the panel as it was loaded');
  await pA.evaljs(OPEN);
  const leftFolded = (x) => !!x && x.secOpen && !x.partOpen && x.box[2] === 0;
  for (const [road, words] of ROADS) {
    const whole = await layBack(pA);
    const R = await pA.evaljs(foldedAndOpened(road));
    ok(roadGone(road, whole, R) && !R.drawn.partOpen && leftFolded(R.opened) && leftFolded(R.stays) && leftFolded(R.left), `RED FORMED AT WILL (the hosted run of 2.369.461's candidate): ${words} — the section opened again as the leg did leaves the part folded, the ⋯ with no box`, J({ whole, R }));
    const H = await clickHeadAcross(pA, digest, '.chan-sec.chan-account .chan-sec-more', 'unread');
    if (pressed(H, `⑪ the left-over (${road})`)) ok(gateOf(H.found) && gateOf(H.landed) && H.menus === 1 && gateOf(H.sameHead) && gateOf(H.at) && verdictOf(H.at[1] > 20), `THE SAME LEFT-OVER, laid back whole before the next leg (${road}): its ⋯ click opens the menu under the button`, J(H));
  }
  await leave(pA);
}

console.log(`\n(${Math.round((Date.now() - T0) / 1000)} s)`);
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
