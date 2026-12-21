#!/usr/bin/env node
// test-channels-older-mail-chrome — B-f37d C4a (lane hub-loop-stalls, 主开发 r8567 / r8585 / r8624): THE LIST REACHES OLDER MAIL, IN A
// BROWSER. HEAVY: a throwaway worktree's server (the fake accounts, VIBESPACE_CHANNELS_FAKE) and headless chrome; pictures in en and zh.
// THE ARCHIVE COMES BY THE PRODUCT's OWN ROADS through a SUITE-OWNED preload (written in the suite's root, handed to the hub as node's --require
// by hub-boot.mjs startHub): it starts the cold store and lands made-up threads by the store's own land() — NO PRODUCT CODE STARTS THE STORE (the
// units' order, r8393 D3: test-channel-cold-store's order leg holds it). fake-poll: 260 older threads, its read HELD by the suite's
// mark until the first pictures; fake-push: 3 older threads under one mailbox, then the record names another one — the product HOLDS
// them («cannot be read now»).
//   ① the All list while fake-poll's older mail is read: its end row «Older mail is being read…»            picture 1 (en)
//   ② the mark lifted: ONE whole push, the list reads again — older rows in All, the end row «The older mail of this account cannot
//      be read now» (fake-push held); the account card opened from the attention view: its rows wear the pill «older mail»
//                                                                                                          pictures 2, 3 (en), 7, 8 (zh)
//   ③ scrolled into the older mail: All's own end loads itself, page after page — no row twice             picture 4 (en)
//   ④ (C4b) a filter searches older mail — the scenes are ⑦'s
//   ⑤ a stored id (the chat card's door: rows?conv= then openChannel): the archived thread opens as a window, born hot by C3's door
//                                                                                                          picture 6 (en)
//   ⑦ B-f37d C4b (主开发 r8892 line 8, r8898 (3)): THE SEARCH OVER OLDER MAIL, its four sentences — at a desk's width (1400) and a
//      phone's (390), en and zh, each its own picture: «Searching older mail…» (the scan held by the suite's mark), «Many searches are
//      running…» (three more requesters' scans held: the panel's newer query waits its turn), «Older mail further down is searched as
//      you scroll» (the scan's bound placed at nought by the suite's mark), «Part of the older mail could not be searched (1 of n
//      parts)» (one segment's file removed, its folder standing: marked torn and counted). At en/desk the busy turn is held past its
//      bound (PERSON_MS): the page asks again by itself and the search runs once a turn frees (r9038 (a)). And at a desk's width, words
//      nothing matches while fake-push's older mail cannot be read (held): NEVER «No conversation matches» — an account in scope nobody
//      searched leaves the search unfinished (r9038 MUST 1), its own words stand        pictures 10–17 (en), 18–25 (zh), 26 (en), 27 (zh)
// All's rows (.chan-groups .chan-grow) wear no freshness pill, hot or older (the release's look): the pill is the account card's rows'
// (.chan-row) and the thread window's. All's older rows are told by key — the threads the preload landed (ARCHIVED_RE).
// Shots: OLDER_MAIL_SHOTS, else the kit's --shots folder (VS_UI_SHOTS_DIR), else a scratch folder; <n>-<leg>-<lang>.png, the run's words beside them (run.log).
// Requires google-chrome (SKIP without). Run: node scripts/test-channels-older-mail-chrome.mjs
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';   // the suites' one hub boot (§57c)
import { frontState, becameFront, frontShot, bringTab } from './cdp-front-shot.mjs';
import { launchChrome, waitPageTarget } from './cdp-page-target.mjs';   // THE BROWSER DOOR (test-architecture §47h)
import { buildClientBundle } from './client-bundle.mjs';   // 主开发 r1291: the changed client built as the product builds its own
import { checker, verdictOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10985, lane bl-ci): the start's own temp folder
// B-1279 slice (主开发 r10985, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-channels-older-mail-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);

const VNC_ENV = await vncEnv();   // per-run singleton-Desktop names for the server this suite boots (test-architecture §57)
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const TRANSCRIPT = [];
const { ok, report } = checker({ log: (l) => { TRANSCRIPT.push(String(l)); console.log(l); } });
const say = (l) => { TRANSCRIPT.push(String(l)); console.log(l); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = await freePort(), CDP_PORT = await freePort();
const ROOT = mintRoot('older-mail'), wt = path.join(ROOT, 't');   // the hub, its HOME and the browser's HOME in the helper's root (ended with it)
const fakeHome = path.join(ROOT, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const chromeHome = path.join(ROOT, 'chrome-home'); fs.mkdirSync(chromeHome, { recursive: true });
// the pictures outlive the root: OLDER_MAIL_SHOTS, else the kit's --shots folder (VS_UI_SHOTS_DIR, its own subfolder), else a scratch folder
const SHOTS = process.env.OLDER_MAIL_SHOTS ? path.resolve(process.env.OLDER_MAIL_SHOTS) : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'test-channels-older-mail-chrome') : scratch('older-mail-shots');
fs.mkdirSync(SHOTS, { recursive: true });
process.on('exit', () => { try { fs.writeFileSync(path.join(SHOTS, 'run.log'), TRANSCRIPT.join('\n') + '\n'); } catch { } });
const HOLD = path.join(ROOT, 'hold-fake-poll'), DONE = path.join(ROOT, 'seeded'), PRELOAD = path.join(ROOT, 'older-mail-preload.cjs');
const SCANHOLD = path.join(ROOT, 'hold-scan'), OVER = path.join(ROOT, 'scan-bound-nought'), COLDDIR = path.join(ROOT, 'cold-dir');   // C4b's marks

// ── THE SUITE-OWNED PRELOAD: the product's own roads, started by the suite (never by product code) ──
fs.writeFileSync(PRELOAD, `'use strict';
// SUITE-OWNED (scripts/test-channels-older-mail-chrome.mjs): the hub's channels engine gets an archive by the PRODUCT's own roads —
// the cold store started HERE (no product code starts it: the units' order), made-up threads landed by its own land()
const Module = require('module'), path = require('path'), fs = require('fs');
const WT = process.cwd(), ENG = path.join(WT, 'src/server/channels-engine.js');
const HOLD = ${JSON.stringify(HOLD)}, DONE = ${JSON.stringify(DONE)}, SCANHOLD = ${JSON.stringify(SCANHOLD)}, OVER = ${JSON.stringify(OVER)}, COLDDIR = ${JSON.stringify(COLDDIR)};
const sleep = (ms) => new Promise((z) => setTimeout(z, ms));
const orig = Module._load;
let wrapped = false, seeded = false;
Module._load = function (request, parent, isMain) {
  const m = orig.apply(this, arguments);
  if (!wrapped && m && typeof m.create === 'function') {
    let f = null; try { f = Module._resolveFilename(request, parent, isMain); } catch { }
    if (f === ENG) { wrapped = true; const c0 = m.create; m.create = function (...a) { const e = c0.apply(this, a); if (seeded) return e; seeded = true; seed(e, a[0] && a[0].dataDir).catch((err) => { try { fs.writeFileSync(DONE, 'FAILED ' + ((err && err.stack) || err)); } catch { } }); return e; }; }
  }
  return m;
};
async function seed(e, dataDir) {
  const CD = require(path.join(WT, 'src/server/channels-cold-doors.js'));
  const recOf = (id) => e.adapterRecords().adapters.find((r) => r.id === id);
  for (let i = 0; i < 600 && !(recOf('fake-poll') && recOf('fake-push')); i++) await sleep(100);
  const T = Date.now(), OLD = T - 400 * 86400e3;
  await e.store.adapters.update(() => { for (const id of ['fake-poll', 'fake-push']) { const r = e.store.adapters.live().adapters.find((x) => x.id === id); r.identity = { email: id + '@example.invalid' }; r.linkedAt = T - 1000; } });
  e.store.cold.start();
  const th = (i) => ({ id: 'old' + String(i).padStart(4, '0'), title: 'Older thread ' + i, participants: 'userL, userW', lastAt: OLD - i * 3600e3 });
  await e.store.cold.ready('fake-poll', { owner: CD.ownerOf(recOf('fake-poll')), linkedAt: recOf('fake-poll').linkedAt });
  for (let s = 0; s < 5; s++) { await e.store.cold.land('fake-poll', Array.from({ length: 52 }, (_, k) => th(s * 52 + k))); await e.store.cold.settled('fake-poll'); }   // C4b: five segments (a scene tears one)
  fs.writeFileSync(COLDDIR, path.join(dataDir, 'channels', 'fake-poll', 'cold'));
  await e.store.cold.ready('fake-push', { owner: CD.ownerOf(recOf('fake-push')), linkedAt: recOf('fake-push').linkedAt });
  await e.store.cold.land('fake-push', [0, 1, 2].map((i) => ({ ...th(i), id: 'held' + i, title: 'Held thread ' + i })));
  await e.store.cold.settled('fake-push');
  await e.store.adapters.update(() => { const all = e.store.adapters.live().adapters; all.find((x) => x.id === 'fake-poll').archive = { next: 5, rows: 260 }; const p = all.find((x) => x.id === 'fake-push'); p.archive = { next: 1, rows: 3 }; p.identity = { email: 'another-mailbox@example.invalid' }; });
  await e.store.cold.forgetMemory('fake-poll'); await e.store.cold.forgetMemory('fake-push');   // nobody asked yet: the first list KICKS the read
  const real = e.store.cold.ready;
  e.store.cold.ready = async (acct, o) => { while (acct === 'fake-poll' && fs.existsSync(HOLD)) await sleep(100); return real(acct, o); };
  // C4b: THE SEARCH's TWO MARKS — a scan waits while HOLD-SCAN stands (it counts as running: the hub's bound sees it); its bound is
  // placed at nought while SCAN-BOUND-NOUGHT stands (the product's own parameter: the scan stops at its first segment, «over»)
  const realScan = e.store.cold.scanSteps;
  e.store.cold.scanSteps = async (w, q, o = {}) => { while (fs.existsSync(SCANHOLD)) await sleep(100); return realScan(w, q, fs.existsSync(OVER) ? { ...o, boundMs: 0 } : o); };
  fs.writeFileSync(DONE, 'SEEDED');
}
`);
fs.writeFileSync(HOLD, 'held by the suite until its first pictures\n');

// ── throwaway worktree + WORKING-TREE overlay (a pre-commit run tests what is about to ship) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.writeFileSync(path.join(wt, 'src/lib/build-version.js'), `export const BUILD_VERSION = ${JSON.stringify(require(path.join(repo, 'package.json')).version)};\n`);
buildClientBundle({ repo, root: wt, outFile: path.join(wt, 'public/bundle.js') });

const hub = startHub({ root: ROOT, tree: wt, port: PORT, nodeArgs: ['--require', PRELOAD], env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANNELS_FAKE: '1' } });
// B-1279 slice (主开发 r10985, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu',
  '--no-sandbox', '--disable-dev-shm-usage', '--window-size=1400,1000', '--disable-background-timer-throttling', `--user-data-dir=${wt}-chrome`, 'about:blank'], { stdio: 'ignore', env: { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome } });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } });   // the hub, its children and the worktree: the helper's end (mintRoot armed it)

const api = async (u) => { try { const r = await fetch(`http://127.0.0.1:${PORT}${u}`); return { status: r.status, body: await r.json() }; } catch (e) { return { status: 0, body: null, err: String(e && e.message) }; } };
const up = await hub.ready({ ms: 60000 });
ok(verdictOf(up), 'the worktree server booted through hub-boot.mjs (node --require the suite\'s preload)');
let seeded = '';
for (let i = 0; i < 240 && !/^SEEDED|^FAILED/.test(seeded); i++) { try { seeded = fs.readFileSync(DONE, 'utf8'); } catch { } if (!/^SEEDED|^FAILED/.test(seeded)) await sleep(250); }
ok(seeded === 'SEEDED', `the preload landed the archive by the product's own land() (${seeded.slice(0, 300) || 'no answer in 60 s'})`);

// ── CDP: one page, in front; every picture through frontShot ──
const WebSocket = require('ws');
const FS = frontState();
const tgt = await waitPageTarget(CDP_PORT, { child: chrome });   // the door's wait: a browser that never answers is the run's law, said by name
const ws = new WebSocket(tgt.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((res) => ws.on('open', res));
let seq = 0; const pend = new Map();
const PAGE_SAYS = [];   // the page's own errors and warnings, said beside a red leg
ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') PAGE_SAYS.push(`exception: ${String((m.params.exceptionDetails && (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text)) || '').slice(0, 300)}`);
  else if (m.method === 'Runtime.consoleAPICalled' && /error|warning/.test(m.params.type)) PAGE_SAYS.push(`${m.params.type}: ${(m.params.args || []).map((a) => a.value || a.description || '').join(' ').slice(0, 300)}`); });
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const bring = bringTab(CDP_PORT, tgt.id);
becameFront(FS, tgt.id, bring);
await cdp('Runtime.enable'); await cdp('Page.enable');
const evaljs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result && r.result.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result && r.result.result ? r.result.result.value : undefined; };
const shot = async (name) => frontShot(FS, tgt.id, bring, async () => { const { result } = await cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), Buffer.from(result.data, 'base64')); return name; }, { name: `picture ${name}`, say });
let langScript = null;
async function load(lang) {
  if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });   // the onboarding preset (test-architecture §47), its own script
  langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` })).result.identifier;
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  for (let i = 0; i < 160; i++) { try { if (await evaljs("!!(window.app && window.app.wm && window.app.sidebar) && !document.getElementById('loading-screen')")) return true; } catch { } await sleep(250); }   // the splash gone: a picture is of the page
  return false;
}
/** the Channels rail, its All list, then a wait (≤ 40 s) for a condition over the panel → the panel's facts */
// `all`: All's own rows by key (.chan-groups .chan-grow); `older`: those of the landed threads; `pill`: the account cards' rows wearing the pill
const FACTS = `(() => { const p = document.querySelector('.rail-panel-channels'); if (!p) return null; const all = [...p.querySelectorAll('.chan-groups .chan-grow')].map((r) => r.dataset.grow);
  const pill = [...p.querySelectorAll('.chan-row')].filter((r) => { const c = r.querySelector('.chan-chip-tx'); return !!c && c.textContent === OLDER; }).map((r) => r.dataset.conv);
  return { all, older: all.filter((k) => ARCHIVED.test(String(k))), pill, notes: [...p.querySelectorAll('.chan-list-note')].map((n) => n.textContent) }; })()`;
const ARCHIVED_RE = '/^fake-(poll|push)\\/(old|held)\\d+$/';   // the threads the preload landed (th(i) above)
const facts = (olderWord) => evaljs(FACTS.replace('OLDER', () => JSON.stringify(olderWord)).replace('ARCHIVED', () => ARCHIVED_RE));
/** the card's picture, taken from the ATTENTION view: its list pages nothing (from All, the card centred brought All's own end near, All read
 *  its next page above the card and pushed it off the screen before the shot). The view switched, the Accounts part and fake-poll's card
 *  opened (a person's presses — the fold is the person's, kept), its first row wearing the pill centred; `inView` read after a settle */
const openCard = (olderWord) => evaljs(`(async () => { const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const p = document.querySelector('.rail-panel-channels');
  const focus = p && p.querySelector('.chan-view-btn[data-view="focus"]'); if (!focus) return { focus: false };
  focus.click(); await sleep(300);
  const part = p.querySelector('.chan-part[data-part="accounts"]'); if (!part) return { focus: true, part: false };
  if (part.classList.contains('chan-part-collapsed')) part.querySelector('.chan-part-head').click();
  const card = () => p.querySelector('.chan-sec[data-adapter="fake-poll"]');   // a card of an account that is not connectable has no .chan-account
  for (let i = 0; i < 40 && !card(); i++) await sleep(100);
  if (!card()) return { focus: true, part: true, card: false };
  if (card().classList.contains('chan-collapsed')) card().querySelector('.chan-sec-head').click();
  const pillRow = () => [...card().querySelectorAll('.chan-row')].find((r) => { const c = r.querySelector('.chan-chip-tx'); return !!c && c.textContent === ${JSON.stringify(olderWord)} && r.getClientRects().length > 0; });
  for (let i = 0; i < 40; i++) { const row = pillRow();
    if (row) { row.scrollIntoView({ block: 'center' }); await sleep(400); const now = pillRow(), r = now ? now.getBoundingClientRect() : null;
      return { focus: true, part: true, card: true, row: row.dataset.conv, inView: !!r && r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight }; }
    await sleep(100); }
  return { focus: true, part: true, card: true, row: null }; })()`);
/** back on All (its end rows are drawn there only) */
const allView = () => evaljs(`(() => { const b = document.querySelector('.rail-panel-channels .chan-view-btn[data-view="all"]'); if (!b) return false; b.click(); return true; })()`);
async function openAll() { return evaljs(`(async () => { const sb = window.app.sidebar; if (!sb._railEl) return false; sb._railGo('channels'); for (let i = 0; i < 80; i++) { const b = document.querySelector('.rail-panel-channels .chan-view-btn[data-view="all"]'); if (b) { b.click(); return true; } await new Promise((r) => setTimeout(r, 250)); } return false; })()`); }
// 主开发 r13907 (record 4357's law): the suite's ONE named bound — every wait of a fact of the page judges under it; a SETUP step
// (All's read at a switch, r14637) waits under its own ceiling SETUP_MS below, never this one (standing rule r14587 (2))
const WAIT_MS = 40000;
// ③'s FACTS of All's paging (主开发 r13907): the page's own reads of All's rows (/api/channels/rows, view all, no adapter, no words)
// SPIED — how many are in flight and whether each answer named a next page; never changed, but for the red control's CUT (an
// answer with its next page taken out: a list that truly has no end)
const ROWS_SPY = `(() => { if (window.__vsRows) return true; const of = window.fetch.bind(window); const S = window.__vsRows = { inFlight: 0, answers: [], cut: false };
  window.fetch = (u, ...a) => { const s = String(u && u.url || u); if (!/\\/api\\/channels\\/rows\\?/.test(s) || /[?&](adapter|q|who)=/.test(s)) return of(u, ...a);
    S.inFlight++; const t0 = Date.now();
    return of(u, ...a).then(async (r) => { const j = await r.clone().json().catch(() => null); S.answers.push({ more: /beforeAt=/.test(s), next: S.cut ? false : !!(j && j.next), cut: S.cut, status: r.status, code: j && j.error ? String(j.code || 'error').slice(0, 40) : (r.status < 200 || r.status > 299) ? 'http-' + r.status : null, ms: Date.now() - t0 });   /* the answer AS THE PAGE GETS IT (r14637: its status, a refusal's code, its time; r14669 (b): a non-2xx with no error field is a refusal by its status) */
      return S.cut && j ? new Response(JSON.stringify({ ...j, next: null }), { status: r.status, headers: { 'content-type': 'application/json' } }) : r; }, (e) => { S.answers.push({ more: /beforeAt=/.test(s), next: null, cut: S.cut, status: 0, code: 'fetch-failed', ms: Date.now() - t0 }); throw e; }).finally(() => { S.inFlight--; }); };
  return true; })()`;
const ROWS_STATE = `(() => { const S = window.__vsRows; const p = document.querySelector('.rail-panel-channels'); const e = p && p.querySelector('.chan-groups .chan-list-end');
  return { inFlight: S ? S.inFlight : -1, answers: S ? S.answers.length : 0, lastNext: S && S.answers.length ? S.answers[S.answers.length - 1].next : null, end: !!e, busy: !!e && e.classList.contains('chan-row-skeleton'), last: S && S.answers.length ? S.answers[S.answers.length - 1] : null }; })()`;
/** A SETTLED look at All's end, never one look: no read in flight, and either its end drawn and idle (more to read) or, with no end,
 *  the last answer named no next page (read whole, by the server's own word) — under the deadline, else said timed out */
async function settledAll(deadline) { for (;;) { const s = await evaljs(ROWS_STATE).catch(() => null);
  if (s && s.inFlight === 0 && (s.end ? !s.busy : s.lastNext === false)) return { ...s, whole: !s.end };
  if (Date.now() > deadline) return { ...(s || {}), whole: false, timedOut: true }; await sleep(100); } }
/** ③'s road: All's own end scrolled into view, page after page — before and between looks the end SETTLED (above); a scroll's
 *  read awaited as an answer of All (a fact); ends at the oldest row, the list read whole, or a page's deadline. r14669 (a): EACH PAGE's
 *  read has WAIT_MS of its own (the deadline set again at each look) — the road is bounded by its pages (≤ 60 looks), never one 40 s
 *  for the whole road to the oldest row (four to five page reads: a slow runner would read NOT FORMED with the product right) */
async function pageOn(olderWord) { let deadline = Date.now() + WAIT_MS; let s = await settledAll(deadline), r = await facts(olderWord), looks = 0;
  for (; looks < 60 && r && r.older.length < 200 && !s.whole && !s.timedOut && s.end; looks++) {
    deadline = Date.now() + WAIT_MS;   // this page's own bound
    const n0 = s.answers;
    await evaljs(`(() => { const e = document.querySelector('.rail-panel-channels .chan-groups .chan-list-end'); if (e) e.scrollIntoView({ block: 'end' }); return !!e; })()`);   // All's own end brought into view: its sentinel reads the next page
    for (;;) { const a = await evaljs(ROWS_STATE).catch(() => null); if ((a && a.answers > n0) || Date.now() > deadline) break; await sleep(100); }   // that page's read answered (a fact)
    s = await settledAll(deadline); r = await facts(olderWord);
  }
  return { r, s, looks }; }
// 主开发 r14637 (the hosted first try at 2.369.453's dry tip, run 50740081964: ③'s red control timed out before it looked — looks 0,
// answers 0, no end): THE SWITCH TO ALL STARTS ALL's READ (the view button → wantAll → readList), and the spy went in AFTER it, so
// the leg never saw that read — OR the list stood as read (fresh: no read) with no next page, which no wait can change. Now the spy is in
// FIRST, so the read the click starts (synchronously: wantAll → readList → fetch) is seen at once; that read is awaited as a SETUP step
// under its own bound (never WAIT_MS, the scene's — standing rule r14587 (2)) and its answer said (status, a refusal's code, its time).
// No read seen by the spy and no end drawn: NOT FORMED by name at once, saying what was seen, with the rows it held — never a wait
const SETUP_MS = 120000;
async function switchRead(go) {
  await evaljs(ROWS_SPY);
  const n0 = ((await evaljs(ROWS_STATE).catch(() => null)) || {}).answers || 0, t0 = Date.now();
  const went = !!(await go());
  const at = (await evaljs(ROWS_STATE).catch(() => null)) || {};
  const started = (at.inFlight || 0) > 0 || (at.answers || 0) > n0;
  const f = await facts(W.en.older).catch(() => null), held = f ? { all: f.all.length, older: f.older.length } : null;
  if (!went) return { went, started, formed: false, why: 'never started (the view button was not found)', ms: Date.now() - t0, read: null, s: at, held };
  if (!started && !at.end) return { went, started, formed: false, why: 'no read seen by the spy, no end drawn — nothing to page', ms: Date.now() - t0, read: null, s: at, held };   // r14669 (c): the words say what was seen
  // r14669 (d): the setup settles on the SPY's answer (the read answered, in flight none), not on the page applying it; what follows
  // waits on facts — the end drawn idle, or the last answer naming no next page (settledAll), and each page's own read (pageOn)
  const s = await settledAll(Date.now() + SETUP_MS);
  const read = (s.answers || 0) > n0 ? s.last : null;   // the switch's own read (a list loaded and fresh is not read again)
  const why = s.timedOut ? `did not settle inside ${SETUP_MS} ms` : read && read.code ? `was refused (${read.code})` : null;
  return { went, started, formed: !why, why, ms: Date.now() - t0, read, s, held };
}
const notFormed = (where, sw) => `NOT FORMED: ${where} — All at the switch (its setup: the read the click started, bound ${SETUP_MS} ms) ${sw.why} — nothing judged`;
async function waitFor(olderWord, cond, ms = WAIT_MS) { const t0 = Date.now(); let f = null; for (;;) { f = await facts(olderWord); if (f && cond(f)) return { ok: true, f }; if (Date.now() - t0 > ms) return { ok: false, f }; await sleep(250); } }
const W = { en: { older: 'older mail', reading: 'Older mail is being read…', cannot: 'The older mail of this account cannot be read now', searching: 'Searching older mail…', busy: 'Many searches are running — older mail is searched when one ends', over: 'Older mail further down is searched as you scroll', unread: 'Part of the older mail could not be searched', none: 'No conversation matches' } };
const zhRow = (k) => { const line = fs.readFileSync(path.join(repo, 'src/lib/i18n-zh.js'), 'utf8').split('\n').find((x) => x.trim().startsWith(JSON.stringify(k) + ':')); return line ? JSON.parse(line.trim().replace(/^"(?:[^"\\]|\\.)*":\s*/, '').replace(/,\s*(\/\/.*)?$/, '')) : null; };
W.zh = { older: zhRow('older mail'), cannot: zhRow('The older mail of this account cannot be read now'), searching: zhRow('Searching older mail…'), busy: zhRow('Many searches are running — older mail is searched when one ends'), over: zhRow('Older mail further down is searched as you scroll'), unread: (zhRow('Part of the older mail could not be searched ({n} of {m} parts)') || '').split('（')[0], none: (zhRow('No conversation matches "{q}".') || '').split('{q}')[0].replace(/[“"「]$/, '') };
// r9038 (e): an expected word that is EMPTY is a red — «» is in every text, a scene would pass on nothing (a zh row missing or reshaped)
const emptyWords = Object.entries({ ...Object.fromEntries(Object.entries(W.en).map(([k, v]) => ['en.' + k, v])), ...Object.fromEntries(Object.entries(W.zh).map(([k, v]) => ['zh.' + k, v])) }).filter(([, v]) => typeof v !== 'string' || !v.trim()).map(([k]) => k);
const filter = (words) => evaljs(`(() => { const i = document.querySelector('.rail-panel-channels .chan-find-input'); if (!i) return false; i.value = ${JSON.stringify(words)}; i.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);

try {
  ok(emptyWords.length === 0, `every expected word is read and non-empty (en and zh: ${Object.keys(W.en).length} + ${Object.keys(W.zh).length}) — an empty one would be in every text`, emptyWords);
  console.log('① the All list while fake-poll\'s older mail is read: its end row says so');
  ok(verdictOf(await load('en')), 'the page loaded the app (en)');
  ok(verdictOf(await openAll()), 'the Channels rail opened on its All list');
  const r1 = await waitFor(W.en.older, (f) => f.notes.some((n) => n.includes(W.en.reading)));
  const acc1 = await api('/api/channels?scope=accounts');
  const fp1 = acc1.body && acc1.body.adapters ? acc1.body.adapters.find((a) => a.id === 'fake-poll') : null;
  ok(r1.ok && r1.f.older.length === 0 && r1.f.pill.length === 0 && fp1 && fp1.archive && fp1.archive.state === 'pending', `the end row «${W.en.reading}» while the read is held (the account says ${JSON.stringify(fp1 && fp1.archive)}); no older row yet, in All or a card`, r1.f);
  await shot('1-being-read-en');

  console.log('② the mark lifted: ONE whole push — the list reads again, older rows in All; the account card\'s rows wear the pill; fake-push held');
  fs.rmSync(HOLD, { force: true });
  const r2 = await waitFor(W.en.older, (f) => f.older.length >= 20 && f.pill.length >= 1 && f.notes.some((n) => n.includes(W.en.cannot)));
  const acc2 = await api('/api/channels?scope=accounts');
  const fp2 = acc2.body.adapters.find((a) => a.id === 'fake-poll'), fh2 = acc2.body.adapters.find((a) => a.id === 'fake-push');
  ok(r2.ok && fp2.archive && fp2.archive.state === 'ready' && fp2.archive.archived === 260 && fh2.archive && fh2.archive.state === 'held',
    `no reload: ${r2.f && r2.f.older.length} older rows in All, ${r2.f && r2.f.pill.length} rows of the account card with «${W.en.older}», the end row «${W.en.cannot}» (fake-push ${JSON.stringify(fh2.archive)}); fake-poll ${JSON.stringify(fp2.archive)}`, r2.f && { notes: r2.f.notes, older: r2.f.older.length, pill: r2.f.pill.length });
  await shot('2-older-rows-en');
  const c2 = await openCard(W.en.older);
  ok(!!(c2 && c2.row && c2.inView), `the attention view, the Accounts part and fake-poll's card opened (a person's presses): its row ${c2 && c2.row} wears «${W.en.older}», in view at the shot`, c2);
  await shot('3-older-pill-en');
  const sw3 = await switchRead(allView);   // r14637: the spy in first, the switch's own read awaited (its setup)
  ok(sw3.went, 'back on the All list', JSON.stringify({ ms: sw3.ms, started: sw3.started, read: sw3.read, held: sw3.held }));

  console.log('③ scrolled into the older mail: All\'s own end loads itself, page after page, no row twice');
  // 主开发 r13907: pick 6's hosted first try broke at its FIRST look on «no end», which it read as «All is whole»: the leg had just
  // come back to All (the list read again on view) and its read had not answered. Now a SETTLED look before and between looks
  // (settledAll), under WAIT_MS. RED CONTROL first: a list that TRULY has no end (the spy cuts the next page from All's answers,
  // as a server with no more) must read red — whole by the server's word, short of the oldest row — never a wait that passes
  // r14637: the cut goes in only after the switch's own read settled (that read is All's re-read, never cut); a scroll's read that does
  // not answer inside WAIT_MS is NOT FORMED by name, never the control's words over «timed out»
  if (!sw3.formed) ok(false, notFormed('③\'s red control', sw3), JSON.stringify(sw3));
  else {
    await evaljs('window.__vsRows.cut = true');
    const cutRoad = await pageOn(W.en.older);
    if (cutRoad.s.timedOut) ok(false, `NOT FORMED: ③'s red control — a scroll's read of All did not settle inside WAIT_MS (${WAIT_MS} ms) after ${cutRoad.looks} look(s) — nothing judged`, JSON.stringify({ looks: cutRoad.looks, s: cutRoad.s }));
    else ok(!!cutRoad.r && cutRoad.s.whole === true && cutRoad.r.older.length < 200 && !cutRoad.r.older.includes('fake-poll/old0199'), `RED CONTROL (a list that truly has no end — the next page cut from All's answers): the leg reads it whole at ${cutRoad.r && cutRoad.r.older.length} older rows, short of the oldest (its judge below would read it red)`, JSON.stringify({ looks: cutRoad.looks, s: cutRoad.s, setup: { ms: sw3.ms, read: sw3.read } }));
  }
  ok(verdictOf(await load('en')), 'the page loaded again (en) — the cut gone with it');
  const sw4 = await switchRead(openAll);   // the spy in first (the page is new), the switch's own read awaited
  ok(sw4.went, 'the Channels rail opened on its All list again', JSON.stringify({ ms: sw4.ms, started: sw4.started, read: sw4.read, held: sw4.held }));
  const road3 = sw4.formed ? await pageOn(W.en.older) : null, r3 = road3 && road3.r;
  const twice = r3 ? r3.all.length - new Set(r3.all).size : -1;
  if (!sw4.formed) ok(false, notFormed('③\'s road to the oldest row', sw4), JSON.stringify(sw4));
  else if (road3.s.timedOut) ok(false, `NOT FORMED: ③'s road to the oldest row — a scroll's read of All did not settle inside WAIT_MS (${WAIT_MS} ms) after ${road3.looks} look(s), at ${r3 && r3.older.length} older rows — nothing judged`, JSON.stringify({ looks: road3.looks, s: road3.s }));
  else ok(!!r3 && r3.older.length >= 200 && twice === 0 && r3.older.includes('fake-poll/old0199'), `${r3 && r3.older.length} older rows in All read by scrolling its own end (the oldest reached, old0199: ${!!r3 && r3.older.includes('fake-poll/old0199')}), ${r3 && r3.all.length} rows, ${twice} twice`, { first: r3 && r3.all.slice(0, 3), last: r3 && r3.all.slice(-3), page: PAGE_SAYS.slice(-8) });
  await shot('4-scrolled-en');

  console.log('⑤ a stored id: the chat card\'s door (rows?conv=, then openChannel) opens the archived thread as a window');
  const opened = await evaljs(`(async () => { const d = await (await fetch('/api/channels/rows?conv=old0123')).json(); const hit = d && d.rows && d.rows[0]; if (!hit) return { hit: null, d }; window.app.openChannel(hit.adapterId, hit.id);
    for (let i = 0; i < 80; i++) { if ([...document.querySelectorAll('.window')].some((w) => w.textContent.includes('Older thread 123'))) return { hit: { key: hit.key, older: !!hit.older }, open: true }; await new Promise((r) => setTimeout(r, 250)); } return { hit: { key: hit.key }, open: false }; })()`);
  const now5 = await api('/api/channels/rows?key=fake-poll/old0123');
  ok(!!(opened && opened.hit && opened.hit.older && opened.open) && now5.body && now5.body.rows && now5.body.rows.length === 1 && !now5.body.rows[0].older,
    `the stored id found its archived row (older ${opened && opened.hit && opened.hit.older}), its window opened, the thread born hot by the door (now ${now5.body && now5.body.rows ? now5.body.rows.length : 0} hot row)`, opened);
  await shot('6-stored-id-opens-en');

  console.log('⑥ the same in zh: the pill and the end rows in the page\'s language');
  ok(verdictOf(await load('zh')), 'the page loaded the app (zh)');
  ok(verdictOf(await openAll()), 'the Channels rail opened on its All list (zh)');
  const r6 = await waitFor(W.zh.older, (f) => f.older.length >= 20 && f.pill.length >= 1 && f.notes.some((n) => n.includes(W.zh.cannot)));
  ok(r6.ok && !!W.zh.older, `zh: ${r6.f && r6.f.older.length} older rows in All, ${r6.f && r6.f.pill.length} card rows with «${W.zh.older}», the end row «${W.zh.cannot}»`, r6.f && r6.f.notes);
  await shot('7-older-rows-zh');
  const c6 = await openCard(W.zh.older);
  ok(!!(c6 && c6.row && c6.inView), `zh: the attention view, fake-poll's card open (the fold the person chose, kept): its row ${c6 && c6.row} wears «${W.zh.older}», in view at the shot`, c6);
  await shot('8-older-pill-zh');
  ok(verdictOf(await allView()), 'back on the All list (zh)');

  console.log('⑦ C4b: THE SEARCH OVER OLDER MAIL — its four sentences at a desk\'s width and a phone\'s, en and zh');
  const coldDir = fs.readFileSync(COLDDIR, 'utf8');
  /** the panel's end row brought into view (a phone's screen is short), then the picture */
  const shotNote = async (name) => { await evaljs(`(() => { const n = document.querySelector('.rail-panel-channels .chan-list-note'); if (n) n.scrollIntoView({ block: 'center' }); return !!n; })()`); await sleep(300); return shot(name); };
  // words nothing matches FIRST, at a desk's width — before any scene removes a segment's file. r9038 MUST 1: fake-push's older mail
  // cannot be read (held) — an account in scope nobody searched leaves the search unfinished: NEVER «No conversation matches», the
  // account's own words stand (the sentence's «done» is read by test-channel-cold-search ① and its pin). This hub has no group and no
  // attention row: «No groups yet» is drawn with no query only
  let pic = 26;
  for (const lang of ['en', 'zh']) {
    ok(verdictOf(await load(lang)) && verdictOf(await openAll()), `${lang}: the app at a desk's width again`);
    ok(verdictOf(await filter('zzzz-no-such-words')), `${lang}: words nothing matches`);
    // the search settles: its words leave «searching» (at most 40 s), then a breath for the awaited answer's draw
    const none = await evaljs(`(async () => { const p0 = () => document.querySelector('.rail-panel-channels'); for (let i = 0; i < 160; i++) { const t = p0() ? p0().textContent : ''; if (!t.includes(${JSON.stringify(W[lang].searching)}) && t.includes(${JSON.stringify(W[lang].cannot)})) { await new Promise((r) => setTimeout(r, 1500)); const t2 = p0() ? p0().textContent : ''; return { none: t2.includes(${JSON.stringify(W[lang].none)}), settled: true }; } await new Promise((r) => setTimeout(r, 250)); } return { none: (p0() ? p0().textContent : '').includes(${JSON.stringify(W[lang].none)}), settled: false }; })()`);
    const held = await evaljs(`(() => { const p = document.querySelector('.rail-panel-channels'); const t = p ? p.textContent : ''; return { none: t.includes(${JSON.stringify(W[lang].none)}), cannot: t.includes(${JSON.stringify(W[lang].cannot)}), searching: t.includes(${JSON.stringify(W[lang].searching)}) }; })()`);
    ok(!!(none && none.settled && !none.none && held && !held.none && held.cannot && !held.searching), `${lang}: words nothing matches while fake-push's older mail cannot be read — NEVER «${W[lang].none}…» (r9038 MUST 1), «${W[lang].cannot}» stands, nothing searching`, { none, held });
    await shot(`${pic++}-no-match-held-${lang}`);   // pictures 26 (en), 27 (zh)
    await filter('');
  }
  const sizes = [['desk', { width: 1400, height: 1000, deviceScaleFactor: 1, mobile: false }], ['phone', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }]];
  pic = 10; let tear = 1, words = 0;
  for (const lang of ['en', 'zh']) for (const [size, metrics] of sizes) {
    const w = W[lang];
    // a desk: the app and the Channels RAIL's All list. A phone: the page LOADED at a phone's width (its own navigation, no rail) and the
    // phone bar's Channels pressed — the Channels WINDOW, the same panel (test-duo-layout ⑤'s road: #mobile-nav-dest-channels)
    if (size === 'phone') {
      await cdp('Emulation.setDeviceMetricsOverride', metrics);
      ok(verdictOf(await load(lang)), `${lang}: the app at a phone's width`);
      await evaljs(`(async () => { const b = document.getElementById('mobile-nav-dest-channels'); if (!b) return false; b.click(); for (let i = 0; i < 80; i++) { const v = document.querySelector('.rail-panel-channels .chan-view-btn[data-view="all"]'); if (v) { v.click(); await new Promise((r) => setTimeout(r, 300)); return true; } await new Promise((r) => setTimeout(r, 250)); } return false; })()`);
    } else {
      await cdp('Emulation.clearDeviceMetricsOverride');
      ok(verdictOf(await load(lang)) && verdictOf(await openAll()), `${lang}: the app and the Channels rail's All list at a desk's width`);
    }
    const stands = await evaljs(`({ panel: !!document.querySelector('.rail-panel-channels .chan-find-input'), inner: window.innerWidth, screen: screen.width, phoneBar: !!document.getElementById('mobile-nav-dest-channels') })`);   // the layout width is a fact said, not judged
    ok(verdictOf(!!(stands && stands.panel)), `${lang} at a ${size}'s width (${metrics.width} px screen; the page lays out at ${stands && stands.inner} px): the Channels panel and its filter stand`, stands);
    words++;
    try {
    // (1) searching: the scan held by the suite's mark
    fs.writeFileSync(SCANHOLD, 'held by the suite\n');
    ok(verdictOf(await filter(`older thread ${words}`)), `${lang}/${size}: the filter took the words`);
    const s1 = await waitFor(w.older, (f) => f.notes.some((n) => n.includes(w.searching)));
    ok(s1.ok, `${lang}/${size}: «${w.searching}» while the scan runs`, s1.f && s1.f.notes);
    await shotNote(`${pic++}-searching-${size}-${lang}`);
    // (2) busy: three more requesters' scans held (four run), the panel's newer words wait their turn
    for (let k = 0; k < 3; k++) await api(`/api/channels/rows?q=${encodeURIComponent('older thread')}&who=${lang}-${size}-x${k}`);
    ok(verdictOf(await filter(`older thread ${words}0`)), `${lang}/${size}: newer words while four scans run`);
    const s2 = await waitFor(w.older, (f) => f.notes.some((n) => n.includes(w.busy)));
    ok(s2.ok, `${lang}/${size}: «${w.busy}» — the newer words wait their turn`, s2.f && s2.f.notes);
    await shotNote(`${pic++}-busy-${size}-${lang}`);
    // r9038 (a): at en/desk the turn is held PAST ITS BOUND (PERSON_MS 20 s: the waiting scan ends «busy», the page's awaited ask
    // answers «busy») — the page asks again by itself (2 s, doubled), so once a turn frees the search runs with no word typed again
    if (lang === 'en' && size === 'desk') await sleep(24000);
    fs.rmSync(SCANHOLD, { force: true });
    const s2b = await waitFor(w.older, (f) => f.older.length >= 1 && !f.notes.some((n) => n.includes(w.busy) || n.includes(w.searching)));
    ok(s2b.ok, `${lang}/${size}: the mark lifted, the waiting search ran in its turn: ${s2b.f && s2b.f.older.length} older row(s)`, s2b.f && s2b.f.notes);
    // (3) over: the scan's bound placed at nought — it stops at its first segment, the cursor at the time searched down to
    fs.writeFileSync(OVER, 'the scan bound at nought\n');
    ok(verdictOf(await filter(`older thread 25${words}`)), `${lang}/${size}: the filter took the words (the bound at nought)`);
    const s3 = await waitFor(w.older, (f) => f.notes.some((n) => n.includes(w.over)));
    ok(s3.ok, `${lang}/${size}: «${w.over}»`, s3.f && s3.f.notes);
    await shotNote(`${pic++}-over-${size}-${lang}`);
    fs.rmSync(OVER, { force: true });
    // (4) a part not searched: one segment's file removed, its folder standing — marked torn, counted
    const gone = `seg-${String(tear++).padStart(6, '0')}.vsc`;   // the second segment first (the first one stays whole)
    fs.rmSync(path.join(coldDir, gone));
    ok(verdictOf(await filter('older thread 5')), `${lang}/${size}: the filter took the words (${gone} removed; eleven threads match, so every segment is read)`);
    const s4 = await waitFor(w.older, (f) => f.notes.some((n) => n.includes(w.unread)));
    ok(s4.ok && !(s4.f.notes || []).some((n) => n.includes(w.none)), `${lang}/${size}: «${s4.f && (s4.f.notes || []).find((n) => n.includes(w.unread))}» — never «${w.none}»`, s4.f && s4.f.notes);
    await shotNote(`${pic++}-unread-${size}-${lang}`);
    } finally { fs.rmSync(SCANHOLD, { force: true }); fs.rmSync(OVER, { force: true }); }   // a scene that failed never leaves a later search held
  }
  await cdp('Emulation.clearDeviceMetricsOverride');
} catch (e) { ok(false, `the suite itself failed: ${e && e.stack ? e.stack.split('\n').slice(0, 4).join(' · ') : e}`); }
finally { try { ws.close(); } catch { } }
say(`pictures: ${SHOTS}`);
report();
