#!/usr/bin/env node
// THE FIRST HOLD UP INTO UNLOADED HISTORY, AND THE SETTLE WATCH's LEGS — test-chat-paging's §4h, MOVED TO A SUITE OF ITS OWN
// (主开发 r4333, 2026-11-25: test-chat-paging read 810–900 s a try on the test machine against its 900 s budget and 852 s on the
// hosted runner; one more placed hold would have taken it over). THE SECTION's LINES ARE MOVED VERBATIM (scripts/test-chat-paging.mjs
// at 13ff7060b, its lines 706–1362: the law per notch and its controls, the zooms, the search scenes, the carry with a pending
// change, the runs rebuild, the race, the continuous scroll, the growing row, the card at the edge, the one reader, the stamped
// write, the card replaced above) — nothing loosened, no leg dropped. WHAT THE SECTION STANDS ON is carried beside it: the §1c huge compact-mode fixture (scripts/huge-transcript-fixture.mjs,
// the same call), §4c's gesture driver (LIST_H, CADENCE, OPEN_HUGE, TRIM_WITNESS_SOURCE, runGestures — copied verbatim, §4h's hooks
// in it), the page boot (pageReady, verbatim) and §5's census of the real home (its fixture check reads the §1c file here).
// THE BOOT is the suites' one hub boot (scripts/hub-boot.mjs — test-architecture §57c: a new suite boots no hub outside it, and
// §57b: the helper ends everything the hub started): a minted root holds the worktree and the isolated home with the fixture. The
// hub serves the tree's OWN built client (the heavy tier builds the tree first, ci.mjs --heavy; by hand: `npm run build` first),
// so this suite builds nothing itself (test-ci-gate §2q: no suite builds src/client.js its own way outside its closed list).
// HEAVY: a scratch hub + headless Chrome over raw CDP, the 48 MB fixture, about 30 fresh pages.
// Run: node scripts/test-chat-first-hold.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { writeHugeTranscript } from './huge-transcript-fixture.mjs';
import { judgeGesture, formatGesture, SNAP_SOURCE, RING_SINCE_SOURCE, WHEEL_POINT_SOURCE, JUMP_SLACK_VIEWPORTS } from './paging-gesture-rules.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import vm from 'node:vm';
import { heldWalk } from './lib/held-walk.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): THE ONE SCRUB of this suite's browser start
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice 4 (主开发 r11298, lane bl-ci): the start's own temp folder
// B-1279 slice 4 (主开发 r11298, lane bl-ci): THE START's OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the browser start is
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-first-hold'); fs.chmodSync(SCRUB_TMP, 0o700);
// §4i THE LANDING's MARKS (主开发 r7844, on the probe's table — ae7817822, two tries alike: a wheel read after the slab's write and
// before the first animation frame is seen by the page at the written place, is not scrolled by the browser, and one notch of two is
// lost; a held page never forms that moment, the natural order does): the plant MARKS the landing's write (the view's _applyWheelCarry,
// by 'gapUp:carry') and its first and second animation frames — no hold, nothing of the page's work changed; a wheel's phase is read off
// these marks (WHEEL_RECORD_SRC). `clearMark` (the red control): the product's landing mark cleared at the write — the release's road.
// THE PLANTED WHEEL (主开发 r7911 — said as a plant): with `plant` = { px, x, y } the page itself dispatches one wheel event (deltaY −px)
// on the element under the wheel's point IN THE SAME TASK as the landing's write: read after the write and before the first frame by
// construction — row N's condition (seen by the listener, never scrolled by the browser: an event the page dispatches has no default
// action). The product's paging listener reads it as it reads a real wheel (chat-view.js reads no isTrusted). The real wheel's aimed
// attempts (rows N, Nc) stand beside it as the evidence that the window exists.
const PLANT_MARKS = (clearMark, plant = null) => `(() => { const v = window.__v; if (!v) return false; if (!v.__lnOrig) v.__lnOrig = v._applyWheelCarry;
  const T0 = window.__lnT0 || performance.now(), now = () => Math.round(performance.now() - T0);
  const P = window.__lnPlant = { armed: true, clearMark: ${!!clearMark}, plant: ${JSON.stringify(plant)}, planted: false, held: false, mark: null, frame1: false, frameEnded: false, writeT: null, f1T: null, f2T: null };
  v._applyWheelCarry = function (dir, by, o) { const r = v.__lnOrig.call(this, dir, by, o);
    if (P.armed && by === 'gapUp:carry') { P.armed = false; P.writeT = now(); P.held = true; P.mark = this._landingFrame === true; if (P.clearMark) this._landingFrame = false;
      requestAnimationFrame(() => { P.frame1 = true; P.f1T = now(); requestAnimationFrame(() => { P.frameEnded = true; P.f2T = now(); }); });
      if (P.plant) { const t = document.elementFromPoint(P.plant.x, P.plant.y) || window.__list; P.planted = t.dispatchEvent(new WheelEvent('wheel', { deltaY: -P.plant.px, deltaMode: 0, clientX: P.plant.x, clientY: P.plant.y, bubbles: true, cancelable: true, composed: true })) !== undefined; } }
    return r; };
  return true; })()`;
const UNPLANT_LANDING = '(() => { const v = window.__v; if (v && v.__lnOrig) { delete v._applyWheelCarry; delete v.__lnOrig; } window.__lnPlant = null; return true; })()';
const PLANT_STATE_SRC = '(() => { const P = window.__lnPlant; return P ? { mark: P.mark, planted: P.planted, writeT: P.writeT, f1T: P.f1T, f2T: P.f2T } : null; })()';
const PAGE_NOW_SRC = '(() => Math.round(performance.now() - (window.__lnT0 || 0)))()';   // the page's own clock (the marks' clock) at the release
// §4i's own page sources, each a builder (r7783 (1): every source handed to the page is parsed before anything starts)
const JUMP_TOP_SRC = '(async () => { await window.__v.jumpToIndex(0); return true; })()';
const MARK_SRC = '(() => { const R = window.__v._traceRing || []; return R.length ? R[R.length - 1].seq : 0; })()';
const RING_OF = (mark, tags) => `(window.__v._traceRing || []).filter((e) => e.seq > ${mark} && /^(${tags})/.test(e.tag)).map((e) => ({ tag: e.tag, ...Object.fromEntries(Object.entries(e).filter(([k]) => !['tag', 'seq', 't'].includes(k)).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : v])) }))`;
const WHEEL_RECORD_SRC = `(() => { const list = window.__list; window.__lnWheels = []; const t0 = performance.now(); window.__lnT0 = t0; list.addEventListener('wheel', (e) => { window.__lnWheels.push({ t: Math.round(performance.now() - t0), st: Math.round(list.scrollTop), dy: e.deltaY, lf: window.__lnPlant && window.__lnPlant.held ? !window.__lnPlant.frameEnded : null, ph: window.__lnPlant ? (!window.__lnPlant.held ? 'before-write' : !window.__lnPlant.frame1 ? 'write..f1' : !window.__lnPlant.frameEnded ? 'f1..f2' : 'after-f2') : null }); }, { capture: true, passive: true }); return 1; })()`;
const SAMPLE_AT = (off) => `(() => { const list = window.__list, c = window.__lnCard; return c && c.isConnected ? [Math.round(c.getBoundingClientRect().top - list.getBoundingClientRect().top) - ${off}, Math.round(list.scrollTop), list.scrollHeight] : null; })()`;
const WHEELS_SRC = 'window.__lnWheels || []';
// THE PARSE (r7783 (1)): each source built once, parsed by the runtime's own parser — no page, no browser; one that does not parse
// ends the run here, in its first second, by name (a typing error in a string cost a box row: 4d21455f4, row 2245)
const parsePageSources = (sources, when) => {
  for (const [name, src] of Object.entries(sources)) {
    try { new vm.Script(src, { filename: `page-source:${name}` }); }
    catch (e) { console.log(`  ✗ THE PAGE SOURCE «${name}» DOES NOT PARSE (${when}): ${e.message}`); process.exit(1); }
  }
  console.log(`  [page sources] ${Object.keys(sources).length} parsed ${when}`);
};
parsePageSources({ PLANT_MARKS: PLANT_MARKS(false), PLANT_MARKS_control: PLANT_MARKS(true), PLANT_MARKS_wheel: PLANT_MARKS(false, { px: 300, x: 400, y: 300 }), UNPLANT_LANDING, PLANT_STATE_SRC, PAGE_NOW_SRC, JUMP_TOP_SRC, MARK_SRC,
  RING_OF: RING_OF(7, 'wheelTop|gapUp'), WHEEL_RECORD_SRC, SAMPLE_AT: SAMPLE_AT(36), WHEELS_SRC }, 'at the suite\'s top');
const LONG = process.env.VS_FIRST_HOLD_LONG === '1';   // 主开发 r9740 (2): TWO HEAVY ROWS — this file alone is the SHORT row (every short hold of §4h);
// scripts/test-chat-first-hold-long.mjs sets the switch for the LONG row (the long holds, the search scenes and §4i). Every leg is in one row
const LN_COUNT = { formed: 0, notFormed: 0 };   // §4i: the rows formed and not formed, said in the closing line (r7844)
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port (test-architecture §57 — startHub refuses an env without them)
const require = createRequire(import.meta.url);
const { fixtureLitter } = require('../src/fixture-guard.js');

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs)
const root = mintRoot('chat-first-hold'), wt = path.join(root, 't');
const CWD = scratch('chathold-test'); // the same length as test-chat-paging's scratch cwd: the fixture's records are its records
const SID3 = fixtureSid('3'); // the HUGE COMPACT-MODE transcript (inc-mubvu3a4-x8sb) — test-chat-paging §1c
// ISOLATED $HOME (test-chat-paging's essay, 2026-09-09): the hub discovers only what lives under its own home, so the fixture goes
// there — inside the minted root, which startHub checks and the helper ends — and the census at the end proves the real one untouched.
const fakeHome = path.join(root, 'home'); for (const d of ['.claude/projects', '.claude/sessions', '.config', '.vibespace']) fs.mkdirSync(path.join(fakeHome, d), { recursive: true });
const PROJ = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check(${n}): the condition must be a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(PROJ, { recursive: true });
fs.mkdirSync(CWD, { recursive: true });

// ── THE HUGE COMPACT-MODE SESSION (test-chat-paging §1c, the same generator and the same call) ──
const HUGE_TARGET_BYTES = Number(process.env.VS_HUGE_FIXTURE_MB || 48) * 1048576;
{
  const h = await writeHugeTranscript({ file: path.join(PROJ, `${SID3}.jsonl`), sid: SID3, cwd: CWD, targetBytes: HUGE_TARGET_BYTES });
  console.log(`  huge fixture: ${h.lines} lines, ${h.turns} turns, ${h.images} images, ${(h.bytes / 1048576).toFixed(1)} MB (${h.kbPerLine.toFixed(2)} KB/line) in ${h.ms} ms`);
}

// ── THE HUB AND CHROME (the hub through scripts/hub-boot.mjs; Chrome as test-chat-paging starts it) ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'package.json', 'server.js']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
// THE LIST OF THESE SCENES IS THE TAIL OF 32 MiB (主开发 r19475 switched the newest part on for everybody): what a landing has to give back (§4h (1')) hangs on where the page above meets the list, and at this fixture's tail it meets it inside a stretch of
// steps: 173 px of the reader's card. Where the newest 8 MiB begin there is nothing to give back, the law stood there by itself and its control was red. The list as it opens for everybody is held to the same law once, in the long row, before anything else there (a whole tail in hand is used whatever the switch says)
const NEWEST = 'history.openNewest'; fs.writeFileSync(path.join(wt, 'data', 'settings.json'), JSON.stringify({ [NEWEST]: LONG }));
const WALK = heldWalk({ dir: SCRUB_TMP, name: 'first-hold-walk', tree: wt, conv: SID3 });   // §4j's two kinds of older pages, by construction
const hub = startHub({ root, tree: wt, port: PORT, nodeArgs: WALK.nodeArgs, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1' } });
const chromeDir = scratch('chathold-chrome');
// B-1279 slice 4 (主开发 r11298, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1920,1000', // the owner's width (1920×963): a compact row's wrap width decides the px per card, which is what the §1c shape is about
  '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
process.on('exit', () => { try { chrome.kill('SIGKILL'); } catch { } try { fs.rmSync(chromeDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { } });
// THE BROWSER FIRST, THEN THE FIRST LEG (主开发 r7518 (b) — the 2.369.429 candidate's hosted proof, try one on both Node versions: the
// door found no page target, chrome held in state D by the machine; the hub's leg had already been judged, so the door handed the
// verdict back to the suite and line 73 read a null target — an uncaught TypeError). The page target is asked BEFORE any leg is
// judged, so a miss meets the door's own law whole (scripts/cdp-page-target.mjs lawOf: the browser LIVES — held — ⇒ its named SKIP,
// «PRECONDITION NOT MET», the run ends there; the browser ENDED ⇒ its named ✗ and exit 1); and whatever the door answers, no null
// target is ever read: a miss it handed back is a NAMED red, the run ends judging nothing more
const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
if (!target) {
  check(`the suite's chrome gave a page target on its DevTools port — the door (scripts/cdp-page-target.mjs) gave none: ${waitPageTarget.lastSeen || 'nothing seen'} (its law's line above names the browser's state); no leg of the page is judged`, false);
  process.exit(1);
}
check('the scratch hub answered', await hub.ready({ ms: 90000 }), String(hub.log() || '').slice(-600));
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { console.log('[pageEX]', m.params.exceptionDetails?.exception?.description?.slice(0, 250)); } catch {} }
  if (m.method === 'Fetch.requestPaused') onPaused(m.params);   // B-bc22: the held picture (the only pattern enabled)
});
// B-bc22 (主开发 r5206): THE HELD PICTURE — a request the suite holds through CDP Fetch (the hold IS the plant; the paused request
// is its witness, told to the page) and releases when the page asks (400 ms after the scroll) with a picture of natural size 100 × 258
const HELD = { id: null, url: null };
const HELD_SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="258"><rect width="100" height="258" fill="#888"/></svg>').toString('base64');
const SLAB = { on: false, id: null, url: null, paused: 0 };   // §4i: the gap slab's answer held at the network (its scene arms it)
function onPaused(p) {
  const url = String(p.request?.url || '');
  if (SLAB.on && url.includes('session-history-gap') && /[?&](endLine|before)=/.test(url) && !SLAB.id) { SLAB.id = p.requestId; SLAB.url = url; SLAB.paused++; return; }   // §4i, §4j: the slab's answer, held (asked by its line, or by the id of the window's first card)
  if (!url.includes('vs-bc22-held')) { cdp('Fetch.continueRequest', { requestId: p.requestId }); return; }
  HELD.id = p.requestId; HELD.url = p.request.url;
  evaljs('(() => { const R = window.__ral; if (R) { R.paused = (R.paused || 0) + 1; R.askedAt = R.t0 ? Math.round(performance.now() - R.t0) : -1; } return 1; })()').catch(() => 0);
}
const releaseLoop = () => { let on = true; (async () => { while (on) { await sleep(20); if (!HELD.id || !on) continue;
  if (!(await evaljs('!!(window.__ral && window.__ral.wantRelease)').catch(() => false))) continue;
  const id = HELD.id; HELD.id = null;
  await cdp('Fetch.fulfillRequest', { requestId: id, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'image/svg+xml' }], body: HELD_SVG });
  await evaljs('(() => { const R = window.__ral; if (R) R.releasedAt = Math.round(performance.now() - R.t0); return 1; })()').catch(() => 0); } })();
  return async () => { on = false; if (HELD.id) { const id = HELD.id; HELD.id = null; await cdp('Fetch.failRequest', { requestId: id, errorReason: 'Aborted' }); } }; };
const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); ws.send(JSON.stringify({ id, method, params })); });
const evaljs = async (expr) => {
  const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
await cdp('Runtime.enable');
await cdp('Page.enable');
// every navigation below (pageReady's included) runs with the wizard pre-dismissed (test-architecture §47)
await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
// VS_PAGING_UI_FONT=<family> (a debugging aid, never the gate): the UI's system font forced on every page —
// 'DejaVu Sans' is the Actions runner's fallback for `system-ui` (this box resolves Noto Sans), and with it
// the unfixed §4b reproduces the mirror's `481/1179 1087/629 1391/79 807/0` byte for byte
if (process.env.VS_PAGING_UI_FONT) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = ${JSON.stringify(`body { font-family: ${JSON.stringify(process.env.VS_PAGING_UI_FONT)} !important; }`)}; document.head.appendChild(st); });` });
const pageReady = async (port, label, ms = 150000) => {
  const end = Date.now() + ms; let navs = 0;
  while (Date.now() < end) {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` }); navs++;
    const until = Math.min(end, Date.now() + 30000);
    while (Date.now() < until) { if (await evaljs('!!(window.app && window.app.ready && window.app.wm && window.app.viewSession)').catch(() => false)) return true; await sleep(50); }   // 主开发 r14845 (b): polled each 50 ms (was 400), its bounds the clocks they were
  }
  check(`${label}: the app booted on the page (${navs} navigation(s) in ${Math.round(ms / 1000)} s)`, false, 'the page never exposed window.app — the legs on it are not run');
  return false;
};
// 主开发 r14845 (c): THE BOOT's OWN FACT in place of a fixed 1.5 s — pageReady reads app.ready's PRESENCE (a promise), never its end; the
// product resolves it after its own 1.5 s timer, the boot check and the layout restore (src/lib/app.js, this.ready). Awaited here, bounded:
// a ready that never ends (the boot check gave up) is SAID and the page goes on, as the fixed sleep went on
const BOOT_READY_BOUND_MS = 30000;
const bootRestored = async (label) => {
  const ended = await evaljs(`(async () => { const a = window.app; if (!a || !a.ready) return 0; return await Promise.race([Promise.resolve(a.ready).then(() => 1), new Promise((r) => setTimeout(() => r(0), ${BOOT_READY_BOUND_MS}))]); })()`).catch(() => 0);
  if (!ended) console.log(`  ⓘ ${label}: the app's ready (its boot check and layout restore) did not end within ${BOOT_READY_BOUND_MS / 1000} s — the page goes on, as the fixed 1.5 s went on`);
  return ended;
};
await pageReady(PORT, 'boot');
await bootRestored('boot');

// ── THE GESTURE DRIVER (test-chat-paging §4c's: its constants, the view's open, the trim witness and runGestures — copied verbatim, §4h's hooks in it) ──
const LIST_H = 650;   // A CEILING the window is shrunk to (OPEN_HUGE shrinks only a taller list; a shorter one stays and the geometry check names it). THE SECTION's OWN GEOMETRY (主开发 r4847): the list stands 650 px tall on every machine — the hosted runner's own height, below the kit's (706) and the box's — so no leg reads a distance its machine happens to give (test-chat-paging's §4c keeps the owner's 790)
const CADENCE = { slow: { notches: 1, deltaY: 120, gap: 0, settle: 1500 }, mid: { notches: 6, deltaY: 120, gap: 70, settle: 1500 }, fast: { notches: 4, deltaY: 700, gap: 30, settle: 2000 }, hold: { notches: 40, deltaY: 300, gap: 100, settle: 2400 }, shortHold: { notches: 10, deltaY: 300, gap: 100, settle: 700 }, tail1: { notches: 1, deltaY: 300, gap: 0, settle: 900 }, tail2: { notches: 2, deltaY: 300, gap: 150, settle: 900 }, tail3: { notches: 3, deltaY: 300, gap: 150, settle: 900 } };
// 主开发 r9740 (1): THE VIEW's OWN QUIET, under the bound the fixed sleep was (2.5 s): the view's trace (its ring's counter), the list's
// height and scroll, its gap bounds and the pictures in view unchanged for VIEW_QUIET_MS over painted frames → the ms it waited; the
// bound reached → -1, and the caller SAYS it (it waited the bound, as the sleep did: never a silent pass)
const VIEW_QUIET_MS = 400, VIEW_QUIET_BOUND_MS = 2500;
const VIEW_QUIET = `async (v, list, bound) => { const t0 = performance.now(); let last = null, since = t0;
  for (;;) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const L = list.getBoundingClientRect(); let pend = 0;
    for (const i of list.querySelectorAll('img')) { if (i.complete) continue; const r = i.getBoundingClientRect(); if (r.bottom > L.top && r.top < L.bottom) pend++; }
    const sig = (v._traceSeq || 0) + ':' + list.scrollHeight + ':' + Math.round(list.scrollTop) + ':' + JSON.stringify(v._gapBounds || null) + ':' + pend, now = performance.now();
    if (sig !== last) { last = sig; since = now; } else if (!pend && now - since >= ${VIEW_QUIET_MS}) return Math.round(now - t0);
    if (now - t0 >= bound) return -1; } }`;
const quietSaid = (where, ms) => { if (ms === -1) console.log(`  ⓘ ${where}: the view was not quiet within ${VIEW_QUIET_BOUND_MS} ms — it waited the bound, as the fixed sleep did`); return ms; };
// the view's own paging gates (src/lib/chat-view.js _autoPagingBlocked: 1.5 s after a structural change; the resume settle, 1.2 s + 40 ms)
// — the open answers once they have passed, bounded by GATES_BOUND_MS and SAID when it is reached
const PAGING_HORIZON_MS = 1500, GATES_BOUND_MS = 3000;
const gatesSaid = (where, o) => { if (o && o.ok && o.gatesMs === -1) console.log(`  ⓘ ${where}: the view's own paging gates were still shut after ${GATES_BOUND_MS} ms («${o.gatesWhy}») — the open went on at the bound`); return o; };
const OPEN_HUGE = (sid, cwd, title) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  if (!window.app || typeof window.app.viewSession !== 'function') return { ok: false, why: 'no app on this page (see the boot check)' };
  window.app.viewSession(${JSON.stringify(sid)}, ${JSON.stringify(cwd)}, ${JSON.stringify(title)});
  let v = null, w = null, n = 0, armed = false;
  // 主开发 r14845 (b): polled each 50 ms (was 400 ms a poll, 300 polls) — its bounds kept as the clocks they were: 120 s in all, and the
  // minimap's arm waited 40 s once the rows are in (was «i > 100»)
  const t0 = performance.now();
  for (; performance.now() - t0 < 120000;) {
    // by the view's OWN id — the sidebar renames the window by the first-user-message rule
    const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)});
    v = hit ? hit[1] : null; w = hit ? window.app.wm.windows.get(hit[0]) : null;
    n = v && v._messageList ? v._messageList.querySelectorAll('.chat-msg').length : 0;
    armed = !!(v && v._gapMinimapActive);
    if (n > 10 && armed) break;
    if (n > 10 && performance.now() - t0 > 40000) break;
    await sleep(50);
  }
  if (!v || n <= 10) return { ok: false, n, armed, total: v ? v._total : null };
  const ws = document.getElementById('workspace') || document.querySelector('.workspace');
  const wr = ws.getBoundingClientRect();
  const el = w.element; el.style.left = '0px'; el.style.top = '0px'; el.style.width = wr.width + 'px'; el.style.height = wr.height + 'px';
  if (w.onResize) try { w.onResize(); } catch {}
  // 主开发 r14845 (d): the resize's own frames in place of 0.3 s — a chat window has no onResize; its resize is answered by the view's
  // ResizeObserver callbacks (the status bar's _onSize, the needs cards' rooms), each re-rendering in that frame, no timer
  await painted(); await painted();
  const list = v._messageList;
  const d = list.clientHeight - ${LIST_H};
  if (d > 0) { el.style.height = (wr.height - d) + 'px'; if (w.onResize) try { w.onResize(); } catch {} }
  await painted(); await painted();
  // the LIVE window's content-visibility (a read-only viewer runs with it off)
  v._readOnly = false; v._container.classList.remove('chat-no-content-visibility');
  try { await document.fonts.ready; } catch {} // the self-hosted mono faces (fonts.css, font-display: swap) are in before anything is measured
  const quietMs = await (${VIEW_QUIET})(v, list, ${VIEW_QUIET_BOUND_MS}); // initial render + fold + attach fill settle: the view's own quiet (r9740 (1))
  // THE VIEW's OWN PAGING GATES OPEN (gate 1's red at 7202291a9, run 7202291a9-20261221181010-both — every hold's first notches read
  // «gapSkip», none at the release): an automatic page is refused for 1.5 s after the view's last structural change (a resume from the
  // open's own hiding stamps one) and through its resume settle (src/lib/chat-view.js _autoPagingBlocked, _applySuspend). The polls'
  // overshoot and the 0.6 s this unit cut had covered both by their length; cut, a held first notch fell inside them and asked no slab.
  // Read off the view's own stamps (the verdict itself answers «pinned» first at an open view), bounded, and SAID when the bound is reached
  const g0 = performance.now(), gateWhy = () => (v._suspended ? 'suspended' : Date.now() < (v._resumeSettleUntil || 0) ? 'resume-settle' : Date.now() - (v._lastStructuralAt || 0) < ${PAGING_HORIZON_MS} ? 'settling' : null);
  while (gateWhy() && performance.now() - g0 < ${GATES_BOUND_MS}) await painted();
  const gatesMs = gateWhy() ? -1 : Math.round(performance.now() - g0), gatesWhy = gateWhy();
  window.__v = v; window.__list = list;
  const r = list.getBoundingClientRect();
  return { ok: true, armed, quietMs, gatesMs, gatesWhy, n: list.querySelectorAll('.chat-msg').length, ch: list.clientHeight, sh: list.scrollHeight, st: list.scrollTop, ws: v._windowStart, we: v._windowEnd, total: v._total, gap: v._gapBounds, cv: !v._container.classList.contains('chat-no-content-visibility'), compact: v._container.classList.contains('chat-compact'), rect: { x: r.x, y: r.y, w: r.width, h: r.height } };
})()`;
const TRIM_WITNESS_SOURCE = `(() => {
  const v = window.__v; if (!v || v.__trimWitnessed) return 0;
  const orig = v._trimEdge;
  v._trimEdge = function (side) {
    try {
      const list = this._messageList, id = window.__pgReader;
      const el = id ? list.querySelector(':scope > [data-msg-id="' + CSS.escape(id) + '"]') : null;
      const rec = { side, st: Math.round(list.scrollTop), sh: list.scrollHeight, ch: list.clientHeight, zone: (() => { const z = this._keepZone(); return [Math.round(z.top), Math.round(z.bottom)]; })(), reader: !!el };
      if (el) {
        const els = [...list.querySelectorAll(':scope > .chat-msg:not(.chat-gap-msg)')];
        const i = els.indexOf(el), pos = this._cardPositions(els)[i];
        let zeros = 0; for (let j = Math.max(0, i - 40); j <= i; j++) if (els[j].offsetHeight === 0 && getComputedStyle(els[j]).display !== 'none') zeros++;
        Object.assign(rec, { idx: i, of: els.length, top: el.offsetTop, h: el.offsetHeight, read: pos && [Math.round(pos.top), Math.round(pos.bottom)], cv: el.style.contentVisibility || '-', cis: el.style.containIntrinsicSize || '-', zeroAbove: zeros });
      }
      window.__trimWitness && window.__trimWitness.push(rec);
    } catch (e) { window.__trimWitness && window.__trimWitness.push({ err: String(e).slice(0, 120) }); }
    const n = orig.call(this, side);
    if (window.__trimWitness?.length) window.__trimWitness[window.__trimWitness.length - 1].removed = n;
    return n;
  };
  v.__trimWitnessed = true;
  return 1;
})()`;
const runGestures = async (plan, label) => {
  const opened = await evaljs(OPEN_HUGE(SID3, CWD, 'huge test ' + label));
  if (opened?.ok) { quietSaid(`[${label}] the open`, opened.quietMs); gatesSaid(`[${label}] the open`, opened); }
  console.log(`  [${label}] opened:`, JSON.stringify(opened));
  if (!opened?.ok) return { opened, rows: [] };
  const rect = opened.rect;
  const cx = Math.round(rect.x + rect.w / 2), cy = Math.round(rect.y + rect.h / 2);
  const snap = (topIdBefore = null, topOffBefore = 0) => evaljs(`(${SNAP_SOURCE})(${JSON.stringify(topIdBefore)}, ${topOffBefore})`);
  // by SEQ, never by index: the ring splices 600→400 mid-run and an index mark taken before the splice reads nothing after it (verifier r1)
  const ringSince = (mark) => evaljs(RING_SINCE_SOURCE(mark));
  const rows = [];
  // THE TRIM WITNESS (B-1192): a downward gesture that lost the reader's card
  // failed once per heavy run with nothing but the ring's tag counts to go on.
  // Every trim now records, BEFORE it decides, where the reader's card (the
  // gesture's top card) is and how the trim's own position read places it —
  // printed only on a "gone from the DOM" violation, so the next red carries
  // its geometry. Suite-side, read-only: it never changes a decision.
  await evaljs(TRIM_WITNESS_SOURCE);
  for (const [name, dir, speed] of plan) {
    if (dir === 'eval') { console.log(`    ${name.padEnd(14)} ${JSON.stringify(await evaljs(speed))}`); continue; }   // a SETUP step (§4h's blinded part)
    if (dir === 'jump') {
      // a SETUP step, not a judged gesture: the minimap's own jump (jumpToIndex) to a
      // message index — used to reach the start of the registered tail cheaply
      const before = await snap(); const mark = before.ringSeq;
      await evaljs(`(async () => { await window.__v.jumpToIndex(${Number(speed) || 0}); return true; })()`);
      quietSaid(`[${label}] the jump`, await evaljs(`(${VIEW_QUIET})(window.__v, window.__list, ${VIEW_QUIET_BOUND_MS})`));   // r9740 (1): the view's own quiet
      const after = await snap(); const ring = await ringSince(mark);
      console.log(`    ${name.padEnd(14)} jump → idx ${speed}: st ${before.st}→${after.st} ws ${before.ws}→${after.ws} we ${before.we}→${after.we} pin ${before.pin}→${after.pin} gapAbove=${after.gapAbove} gapCursor=${after.gapCursor} ring=${ring.length}`);
      continue;
    }
    if (dir === 'btn') {
      const before = await snap(); const mark = before.ringSeq;
      await evaljs(`(() => { const b = window.__v._scrollBtn; if (b) b.click(); return !!b; })()`);
      await sleep(2500);
      const after = await snap(before.topId, before.topOff); const ring = await ringSince(mark);
      const row = { name, dir, wheelPx: 0, before, after, ring }; row.verdict = judgeGesture(row); rows.push(row);
      console.log('    ' + formatGesture(row, row.verdict));
      continue;
    }
    const c = CADENCE[speed];
    const before = await snap(); const mark = before.ringSeq;
    await evaljs(`(() => { window.__pgReader = ${JSON.stringify(before.topId)}; window.__trimWitness = []; return 1; })()`);
    // over a PLAIN point of the viewport (never a card's own scroll box — that box would take the notches)
    const pt = (await evaljs(WHEEL_POINT_SOURCE(dir, c.notches * c.deltaY))) || { x: cx, y: cy, moved: 0 };
    const reads = globalThis.__notchReads && name === 'gap-up-hold-1' ? globalThis.__notchReads : null;   // §4h's law, per notch
    if (reads) reads.push(await evaljs(NOTCH_READ));
    if (reads && globalThis.__firstNotchUntil) await evaljs('(() => { const R = window.__ral; if (R) { R.armed = 1; R.landed = 0; R.runs = 0; R.between = []; } const G = window.__grow; if (G) { G.armed = 1; G.landed = 0; } return 1; })()');   // §4h (r3822 / r3898): armed at the hold's start
    // 主开发 r14845 (a): A SCENE THAT ENDS AT ITS OWN WAIT — a scene whose every check reads only what its held first notch fixed (its
    // family sets globalThis.__firstNotchEnds) ends its hold when that wait returns TRUE: no notch 2 to 10, no settle. A wait that ran
    // out its bound keeps the whole hold, as before (every not-formed line reads as it did)
    let sent = 0, endedAtWait = false;
    for (let i = 0; i < c.notches; i++) {
      if (reads && i > 0) reads.push(await evaljs(NOTCH_BEFORE));   // §4h (r4518): the read right before the notch — its own baseline, once the page is quiet
      await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: dir === 'up' ? -c.deltaY : c.deltaY }); sent++;
      if (c.gap) await sleep(c.gap);
      // §4h (主开发 r3822): THE FIRST NOTCH HELD until a placed condition — the race PLACED, never load (law 2)
      let formed = false;
      if (reads && i === 0 && globalThis.__firstNotchUntil) { const t = Date.now() + (globalThis.__firstNotchUntilMs || 4000); while (Date.now() < t) { if (await evaljs(globalThis.__firstNotchUntil)) { formed = true; break; } await sleep(20); } }
      if (reads) reads.push(await evaljs(NOTCH_READ));
      if (formed && globalThis.__firstNotchEnds) { endedAtWait = true; console.log(`    ${name.padEnd(14)} the scene's own wait returned true inside the held first notch: the hold ends there (${sent} of ${c.notches} notches, no settle — 主开发 r14845 (a))`); break; }
    }
    if (!endedAtWait) await sleep(c.settle);
    const after = await snap(before.topId, before.topOff); const ring = await ringSince(mark);
    const row = { name, dir, speed, wheelPx: sent * c.deltaY * (dir === 'up' ? -1 : 1), before, after, ring, pointerMoved: pt.moved ? 1 : 0, wheelFallback: pt.fallback ? 1 : 0, pt };
    row.verdict = judgeGesture(row); rows.push(row);
    const tags = {}; for (const e of ring) tags[e.tag] = (tags[e.tag] || 0) + 1;
    // a page the view's own gate refused is printed by its reason (printed only — gate 1's red at 7202291a9 read «gapSkip» by its tag alone)
    const skips = {}; for (const e of ring) if (e.tag === 'gapSkip') skips[e.why || '?'] = (skips[e.why || '?'] || 0) + 1;
    if (Object.keys(skips).length) tags['gapSkip by its reason: ' + Object.entries(skips).map(([k, v]) => k + (v > 1 ? '×' + v : '')).join(', ')] = 1;
    if (row.verdict.reasons.some((x) => /gone from the DOM/.test(x))) {
      const w = await evaljs('window.__trimWitness || []');
      console.log(`      [evidence] reader ${before.topId} at ${before.topOff}px before the gesture; trims (reader as the trim read it): ${JSON.stringify(w)}`);
      console.log(`      [evidence] ring: ${JSON.stringify(ring.filter((e) => /^(trim|pageDown|pageUp|extend|anchorLost|wheelCarry|gapDrop|scroll$)/.test(e.tag))).slice(0, 3000)}`);
    }
    console.log('    ' + formatGesture(row, row.verdict) + (row.pointerMoved ? '  [pointer moved off a nested scroller]' : '') + (row.wheelFallback ? `  [NO plain point: wheel at the centre over ${pt.under || '?'} — ⑤ not judged; ${pt.boxes} scroll boxes in the list]` : '') + (row.verdict.ok || row.wheelFallback ? '' : `  [wheel at ${pt.x},${pt.y} over ${pt.under || '?'}; scroll boxes in the list: ${pt.boxes ?? '?'}]`) + '  ring: ' + Object.entries(tags).map(([k, v]) => k + (v > 1 ? '×' + v : '')).join(' '));
  }
  return { opened, rows };
};

// ── 4h. THE FIRST HOLD UP INTO UNLOADED HISTORY (主开发 r2251 / r2395; the block's hosted red: gap-up-hold-1 read 1088 px
// against the 1059 px slack). THE LAW: THE CARD A PERSON IS READING STAYS WHERE IT IS WHEN HISTORY ARRIVES OR SETTLES ABOVE
// IT; every notch moves the view exactly its own distance, once. On a FRESH page (no slab row measured yet) the minimap's
// jump to message 0, then the 40-notch hold up into the seek gap, read PER NOTCH: before each notch the card at the viewport's
// top (the reading line) and its offset, after it the same card — in the frame the person saw (after its observers and its
// paint) — moved exactly the notch's distance (NOTCH_TOL_PX). Until the slab lands the notches are carried (the card does
// not move); over those notches and the landing the card moved exactly their sum, once. Rows that grow BELOW the reading line
// move nothing read there and are not counted (the original card's displacement at the hold's end, which counts them, is
// printed and judged by ①'s slack only). Measured before the cure (Chrome 154, the first machine): the range's end at the
// insert +253 px, the slab's rows settling above the reading line +209 / +258 px — some answered by the browser's own scroll
// anchoring, the rest by no one. A CONTROL A PART, on the same build, blinded on the view's instance before the jump:
// (1') no reader read at the insert (_gapReaderCard → null: the carry lands whole); (2) the pair — the settle watch blinded
// (the browser's anchoring alone) and the settle answered beside the browser's anchoring (overflow-anchor left on: answered
// twice): a browser that answers none reddens the first, one that answers all the second; Chrome 154 answers some — both red.
const NOTCH_TOL_PX = 8;   // the law says 0; this is sub-pixel heights and the device pixel scrollTop lands on
// THE LAW's READS (主开发 r4518 / r4599 — kit runs 3ad7e5c76 and e5983338f, try 1 each: −258 px at one notch, a row the notch before
// had brought in taking its real height after the leg's one read, booked against the next notch). THE ONE LAW (r4599), for the landing
// and every notch after it: WHAT THE PERSON HAD ON THE SCREEN BEFORE A NOTCH STANDS STILL while the rows that notch has just brought in
// take their real height; once that is over, the card at the top stands. The product's rule is that law with a clock (the line of
// before the notch for GAP_SETTLE_RECENT_MS, then the view's top), so the leg judges the window AS THE PRODUCT HAS IT:
// · each notch from a read of its own right before it (once the page is QUIET: two frames alike in the list's height and position,
//   every picture in view loaded; bounded, counted when it is not) to its FIRST PAINTED FRAME, on the card read before it;
// · the SETTLE after that, until the read before the next notch, labelled by the time of its height changes from the notch (the leg's
//   own ResizeObserver): inside the window → the card read before the notch stands; after it → the card at the top stands; no change
//   (B-bc22: a settle of a row THAT notch brought in which still owed its first real measure at the notch — a picture not loaded, a
//   row not laid out, read by the leg itself at the notch's own scroll — is inside the window whatever its time: the window is by facts)
//   → the card read before the notch stands (a runs rebuild keeps it, r3822); changes on both sides → one of the two stands, said.
const WINDOW_MS = 150, WINDOW_MARGIN_MS = 15;   // the product's GAP_SETTLE_RECENT_MS (chat-view-seek.js), read with a margin
const QUIET = `async (list) => { const t0 = performance.now(); let prev = null;
  for (;;) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const L = list.getBoundingClientRect(); let pend = 0;
    for (const i of list.querySelectorAll('img')) { if (i.complete) continue; const r = i.getBoundingClientRect(); if (r.bottom > L.top && r.top < L.bottom) pend++; }
    const sig = list.scrollHeight + ':' + Math.round(list.scrollTop);
    if (!pend && sig === prev) return Math.round(performance.now() - t0);
    prev = sig; if (performance.now() - t0 > 3000) return -1; } }`;
const TOP_CARD = `(list, lt) => { for (const c of list.children) { const cl = c.classList; if (c._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer')) continue; const r = c.getBoundingClientRect(); if (r.height > 0 && r.bottom > lt + 0.5) return c; } return null; }`;
// before a notch: the notch before it CLOSED (its card read before it, its settle), then this notch's card read before it and its arm:
// on the notch's own scroll the clock starts; one painted frame later, the notch's own read (that card, and the card now at the top)
const NOTCH_BEFORE = `(async () => {
  const v = window.__v, list = window.__list, waited = await (${QUIET})(list), lt = list.getBoundingClientRect().top;
  const at = (e) => (e && e.isConnected ? e.getBoundingClientRect().top - lt : null);
  const W = window.__law || (window.__law = { last: new WeakMap(), ro: null, period: null, x: null });
  if (!W.ro) W.ro = new ResizeObserver((es) => { const P = W.period; for (const e of es) { const el = e.target, h = el.offsetHeight, was = W.last.get(el); W.last.set(el, h); if (P && P.live && was !== undefined && h !== was) (P.owed && P.owed.has(el) ? P.odts : P.dts).push(Math.round(performance.now() - P.notchAt)); } });
  for (const el of list.children) if (!el._isSeekSentinel && !W.last.has(el)) { W.last.set(el, el.offsetHeight); W.ro.observe(el); }
  const X = W.x, P = W.period;
  const prev = X ? { xAt: X.off, xNow: at(X.el), painted: P ? P.painted : 0, pX: P && P.painted ? P.xAtP : null, tAt: P && P.painted ? P.topAtP : null, tNow: P && P.painted ? at(P.top) : null, paintAt: P ? P.paintAt ?? null : null, dts: P ? P.dts.filter((d) => P.paintAt == null || d > P.paintAt) : [], odts: P ? P.odts.filter((d) => P.paintAt == null || d > P.paintAt) : [] } : null;
  if (P) P.live = 0;
  const top = (${TOP_CARD})(list, lt);
  W.x = top ? { el: top, off: at(top) } : null; W.lineBefore = list.scrollTop;
  window.__notchTop = top;   // the card at the reading line before this notch (the placed legs read it)
  const Q = W.period = { notchAt: 0, painted: 0, live: 0, dts: [], odts: [], owed: null, top: null };
  if (W.arm) list.removeEventListener('scroll', W.arm);
  // read AFTER the frame has rendered (its ResizeObserver answers in): a read inside rAF forces a layout before the frame's answers —
  // a state no eye sees (the kit's de5f3e90b: +418 at the read, −418 in the settle, every try)
  const arm = W.arm = () => { list.removeEventListener('scroll', arm); W.arm = null; Q.notchAt = performance.now(); Q.live = 1;
    // the rows THIS notch brings in (from the card now at the top to the card read before it) that owe their first real measure (B-bc22)
    { const owing = (el) => { if (el.children.length && ![...el.children].some((k) => k.checkVisibility({ contentVisibilityAuto: true }))) return true; for (const im of el.getElementsByTagName('img')) if (!im.complete && !im.closest('details:not([open])')) return true; return false; };
      const lt0 = list.getBoundingClientRect().top, t0 = (${TOP_CARD})(list, lt0), x = W.x && W.x.el; Q.owed = new WeakSet(); Q.owedN = 0;
      if (t0 && x && t0 !== x && (t0.compareDocumentPosition(x) & Node.DOCUMENT_POSITION_FOLLOWING)) for (let el = t0; el && el !== x; el = el.nextElementSibling) if (el.offsetHeight > 0 && owing(el)) { Q.owed.add(el); Q.owedN++; } }
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { const lt2 = list.getBoundingClientRect().top, t2 = (${TOP_CARD})(list, lt2);
      Q.paintAt = Math.round(performance.now() - Q.notchAt); Q.painted = 1; Q.xAtP = W.x && W.x.el.isConnected ? W.x.el.getBoundingClientRect().top - lt2 : null;
      Q.top = t2; Q.topAtP = t2 ? t2.getBoundingClientRect().top - lt2 : null; }, 0))); };
  list.addEventListener('scroll', arm, { passive: true });
  // THE LATE ROW (r4540 / r4599's first case, on the wheel): armed on the coming notch's own scroll; one painted frame after it, the row
  // between the card then at the top and the card read before the notch takes its real height — both cards read on the screen
  const landedNow = (v._traceRing || []).some((e) => e.tag === 'gapUp:done');
  const K = window.__lateRow;
  if (K && K.p1 != null && K.p2 == null && (K.bAfter = (K.bAfter || 0) + 1) >= 2) { K.p2 = K.held && K.held.isConnected ? Math.round(at(K.held)) : null; K.q2 = K.ck && K.ck.isConnected ? Math.round(at(K.ck)) : null; }   // after the NEXT notch (the second read before a notch since the row grew)
  if (K && landedNow && !K.armed && ++K.n >= K.at && top) {
    K.armed = 1; K.held = top;
    // its starting point is read at the PAINTED frame (rAF, then setTimeout 0 — 主开发 r5080), the growth in the next frame
    const once = () => { list.removeEventListener('scroll', once); const t0 = performance.now(); requestAnimationFrame(() => setTimeout(() => {   // the notch painted once
      const lt2 = list.getBoundingClientRect().top, ck = (${TOP_CARD})(list, lt2); let R = null;
      if (ck && ck !== K.held && K.held.isConnected) for (let el = ck.nextElementSibling; el && el !== K.held; el = el.nextElementSibling) { const cl = el.classList; if (cl && cl.contains('chat-msg') && !cl.contains('chat-run-header') && !cl.contains('chat-run-footer') && el.offsetParent !== null && el.offsetHeight >= 8) { R = el; break; } }
      if (!R) { K.misses = (K.misses || 0) + 1; K.why = 'no row between the card now at the top and the card read before the notch (' + K.misses + ' notch(es) tried)'; K.armed = 0; return; }
      K.why = null;
      const seq0 = (v._traceRing || []).length ? v._traceRing[v._traceRing.length - 1].seq : 0, pos = (e) => Math.round(e.getBoundingClientRect().top - list.getBoundingClientRect().top);
      K.ck = ck; K.p0 = pos(K.held); K.q0 = pos(ck);
      requestAnimationFrame(() => {   // the frame of the growth
        if (!K.held.isConnected || !R.isConnected) { K.detached = (K.detached || 0) + 1; K.why = 'the card read before the notch or the row was detached before the growth (' + K.detached + ' time(s))'; K.armed = 0; return; }
        K.dt = Math.round(performance.now() - t0); const h0 = R.offsetHeight;
        const pad = document.createElement('div'); pad.style.height = K.px + 'px'; R.appendChild(pad); K.g = R.offsetHeight - h0;
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { K.p1 = K.held.isConnected ? pos(K.held) : null; K.q1 = ck.isConnected ? pos(ck) : null;
          K.answered = (v._traceRing || []).filter((e) => e.seq > seq0 && e.tag === 'gapUp:settle').map((e) => Math.round(e.px)); }, 0)));
      });
    }, 0)); };
    list.addEventListener('scroll', once, { passive: true });
  }
  return { kind: 'b', prev, st: Math.round(list.scrollTop), sh: list.scrollHeight, landed: landedNow ? 1 : 0, done: (v._traceRing || []).reduce((m, e) => (e.tag === 'gapUp:done' ? e.seq : m), 0), waited };
})()`;
// after a notch: the page made quiet (the law reads the notch at its first painted frame and the settle at the next read before)
const NOTCH_READ = `(async () => {
  if (!window.__law) return await ${NOTCH_BEFORE};   // the hold's first read: the read before its first notch
  const v = window.__v, list = window.__list, waited = await (${QUIET})(list);
  return { kind: 'a', st: Math.round(list.scrollTop), sh: list.scrollHeight, landed: (v._traceRing || []).some((e) => e.tag === 'gapUp:done') ? 1 : 0, waited };
})()`;
const notchLaw = (reads, notchPx, zoomed = false) => {
  const bs = reads.filter((r) => r.kind === 'b'), ns = bs.filter((r) => r.prev).map((r) => {
    const p = r.prev, notch = p.painted ? (p.pX == null || p.xAt == null ? null : p.pX - p.xAt) : (p.xNow == null || p.xAt == null ? null : p.xNow - p.xAt);
    const held = p.painted && p.xNow != null && p.pX != null ? p.xNow - p.pX : (p.painted ? null : 0), top = p.painted && p.tNow != null && p.tAt != null ? p.tNow - p.tAt : (p.painted ? null : 0);
    const ins = p.dts.filter((d) => d <= WINDOW_MS - WINDOW_MARGIN_MS).length, after = p.dts.filter((d) => d >= WINDOW_MS + WINDOW_MARGIN_MS).length, edge = p.dts.length - ins - after;
    const inside = ins + (p.odts || []).length;   // B-bc22: a settle of a row the notch brought in that still owed is inside the window by its facts
    const label = !p.dts.length && !(p.odts || []).length ? 'none' : edge ? 'edge' : inside && after ? 'both' : inside ? 'inside' : 'after';
    const settle = label === 'after' ? top : label === 'edge' || label === 'both' ? [held, top].filter((x) => x != null).reduce((m, x) => (m == null || Math.abs(x) < Math.abs(m) ? x : m), null) : held;
    return { notch, settle, label, held, top, landed: r.landed, painted: p.painted, again: r.done > (bs[bs.indexOf(r) - 1]?.done || 0) };
  });
  const L = ns.findIndex((x) => x.landed);
  if (L < 0) return { ok: false, why: 'no slab landed during the hold', ns };
  // THE LANDING's own settle, before the person's first scroll: the product holds the landing reader's line with no clock (r3898 — the
  // seed), so it is judged on the card read before the carried notches whatever its time
  ns[L].label = 'landing'; ns[L].settle = ns[L].held;
  const lost = ns.filter((x) => x.notch == null || (x.painted && x.settle == null)).length;
  // A LATER LANDING OF THE SAME HOLD (主开发 r17651): since an older page stands folded a hold of 40 notches meets the next page's edge too. What the browser had no
  // room for is given there, so that notch and its settle are ONE sum (-299 at the notch, +300 at the landing: right); a notch counted twice is over it all the same
  const later = ns.slice(L + 1).filter((x) => x.again && x.notch != null && x.settle != null); for (const x of later) { x.notch += x.settle; x.settle = 0; x.label = 'landing'; }
  // THE NOTCH's OWN DISTANCE ON SCREEN: at a chat font size or a UI scale other than 1 a notch moves the view by its px over
  // the zoom, so there the law reads the median of the notches after the landing (every notch moves alike — a per-notch bias
  // under a zoom is then not seen by `worst`; the wheel's unit is pinned by the landing's `carried`) — at zoom 1, the notch's px
  const after = ns.slice(L + 1).map((x) => x.notch).filter((x) => x != null).sort((a, b) => a - b);
  const med = after.length >= 5 ? after[after.length >> 1] : notchPx;
  const np = zoomed && Math.abs(med - notchPx) <= notchPx / 2 ? med : notchPx;   // the median ONLY under a zoom: at 1 the notch is its own px (a uniform per-notch error stays red there)
  // up to the landing: the carried notches land exactly once — on the card read before them, through the landing's own settle
  const carried = ns.slice(0, L + 1).reduce((m, x) => m + (x.notch || 0) + (x.settle || 0), 0) - np * (L + 1);
  const extras = ns.slice(L + 1).map((x) => (x.notch == null ? null : x.notch - np)), settles = ns.slice(L + 1).map((x) => x.settle);
  const worst = extras.concat(settles).reduce((m, x) => (x != null && Math.abs(x) > Math.abs(m) ? x : m), 0);
  const r1 = (xs) => xs.map((x) => (x == null ? 'gone' : Math.round(x)));
  const labels = {}; for (const x of ns) labels[x.label] = (labels[x.label] || 0) + 1;
  const unquiet = reads.filter((r) => r.waited === -1).length, maxWait = reads.reduce((m, r) => Math.max(m, r.waited || 0), 0);
  return { ok: !lost && Math.abs(carried) <= NOTCH_TOL_PX && Math.abs(worst) <= NOTCH_TOL_PX, L, notch: Math.round(np * 10) / 10, carried: Math.round(carried), worst: Math.round(worst), lost, extras: r1(extras), settles: r1(settles), labels, landings: 1 + later.length, unquiet, maxWait };
};
// B-3e8b's remainder (主开发 r3822): A RUNS REBUILD WHILE THE SLAB SETTLES, PLACED. The natural scene (probe 8: the rebuild re-drew
// headers on both sides of its anchor) depends on where each run's slab ends (561 rows in one run, 559 in the next: 27 px or 1 px),
// so the leg places it: once the hold's slab has landed (the first notch held), a 27 px run header stands between the topmost
// element in view and the card being read; once the browser has painted it, a REAL runs rebuild runs — its first act takes every
// header away, its last puts its anchor back. Read directly: how far the rebuild moved the card being read, and the topmost
// element. The control blinds the cure (the rebuild keeps the topmost element, as outside a slab's life).
const RUNS_PLANTED = (control) => `(() => { const v = window.__v; const R = window.__ral = { armed: 0, landed: 0, landedAt: 0, natural: 0, forcing: 0, step: 0, at: 0, control: ${control ? 1 : 0} };
  const tr = v._trace.bind(v); v._trace = (tag, d) => { if (tag === 'gapUp:done' && R.armed && !R.landed) { R.landed = 1; R.landedAt = performance.now(); } return tr(tag, d); };
  // the slab's own first rebuild (debounced, ~200 ms after the landing: it re-draws the headers around the new rows — probe 8) is
  // let run first and counted; the placed rebuild comes after it, so it takes away the planted header and nothing else
  const up = v._updateRuns.bind(v); v._updateRuns = function (...a) { if (R.landed && !R.forcing) R.natural++; return up(...a); };
  // THE PASS's OWN ANCHOR (line 960's follow, r4397 (5): each green proves its product line): what the placed rebuild kept — the
  // settle watch's card (\`read\`) or the release's topmost element — read from the pass itself, never inferred from a distance
  const ra = v._runsAnchor.bind(v); v._runsAnchor = function (l) { const o = ra(l); if (R.forcing) { R.read = !!(o && o.read); R.anchorEl = o ? o.el : null; } return o; };
  return { installed: true }; })()`;
const RUNS_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  if (R.step === 0 && !R.natural && now - R.landedAt < 1500) return false;   // the slab's own first rebuild first (bounded)
  if (R.step === 0) { const st = list.scrollTop, c = window.__notchTop; let t = null;
    for (const el of list.children) { if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue; if (el.offsetTop + el.offsetHeight <= st) continue; t = el; break; }
    if (!t || !c || !c.isConnected || t === c || !(t.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) { R.step = -1; return true; }
    const h = document.createElement('div'); h.className = 'chat-run-header'; h.style.flex = 'none'; h.style.height = '27px'; h.style.minHeight = '27px';   /* flex none: kept at its height in the overflowing column list */ t.after(h);
    R.t = t; R.c = c; R.step = 1; R.at = now; return false; }
  if (R.step === 1) { if (now - R.at < 120) return false;
    if (R.control && v._gapSettle) v._gapSettle.card = () => null;
    const lt = list.getBoundingClientRect().top, c0 = R.c.getBoundingClientRect().top - lt, t0 = R.t.getBoundingClientRect().top - lt;
    R.forcing = 1; v._updateRuns(); R.forcing = 0;
    R.anchorIs = R.anchorEl == null ? 'none' : R.anchorEl === R.c ? 'card' : R.anchorEl === R.t ? 'top' : 'other';
    R.cardMoved = Math.round(R.c.getBoundingClientRect().top - lt - c0); R.topMoved = Math.round(R.t.getBoundingClientRect().top - lt - t0); R.alive = !!v._gapSettleRO;
    R.step = 2; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// B-3e8b's remainder, the second mover (主开发 r3898, placed by probe 10d): A ROW BETWEEN THE VIEWPORT's TOP AND THE CARD BEING READ GROWS
// BEFORE ANY SCROLL (on the hosted runner its picture loaded inside the first notches): once the hold's slab has landed, the first notch
// held, one such row grows 209 px (one picture row, measured); the control starts the watch with no reader card (its line the
// viewport's top, as the release)
const GROW_PLACED = (control) => `(() => { const v = window.__v, list = v._messageList; const G = window.__grow = { armed: 0, landed: 0, row: null, at: 0 };
  const tr = v._trace.bind(v); v._trace = (tag, d) => { if (tag === 'gapUp:done' && G.armed) G.landed = 1; return tr(tag, d); };
  if (${control ? 1 : 0}) { const w = v._watchGapSettle; v._watchGapSettle = function () { return w.call(this, null); }; }
  return { installed: true }; })()`;
const GROW_UNTIL = `(() => { const G = window.__grow; if (!G) return false; G.armed = 1; if (!G.landed) return false;
  if (!G.row) { const list = window.__v._messageList, c = window.__notchTop, st = list.scrollTop;
    if (c && c.isConnected) for (const el of list.children) { if (el === c) break; if (!el.classList.contains('chat-msg') || el.offsetHeight < 20) continue; if (el.offsetTop >= st + 5 && el.offsetTop + el.offsetHeight <= c.offsetTop - 1) { G.row = el; break; } }
    if (!G.row) { G.row = 'none'; return true; }
    const pad = document.createElement('div'); pad.style.height = '209px'; G.row.appendChild(pad); G.at = performance.now(); G.rowAt = Math.round(G.row.offsetTop - st); return false; }
  return G.row === 'none' || performance.now() - G.at > 150; })()`;
// LINE 960's ROUND, its must (主开发 r4273): A CONTINUOUS SCROLL IS ONE BURST, so the watch's card (the one from before it) can lie a
// viewport away when a runs rebuild runs. PLACED: once the hold's slab landed and the slab's own first rebuild ran (the first notch
// held), a drag up of 1200 px (30 steps 16 ms apart: one burst), then — the burst over — a 27 px run header
// painted right under the topmost element in view, and a real rebuild that takes it away. The topmost element in view (what the
// person looks at) must keep its place; the control blinds the in-view test (line 960 as taken: the off-screen card kept).
const FLING_PLANTED = (control) => RUNS_PLANTED(control).replace("return { installed: true }; })()", "R.fling = 1; return { installed: true }; })()");
const FLING_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  if (R.step === 0 && !R.natural && now - R.landedAt < 1500) return false;
  if (R.step === 0) { R.st0 = list.scrollTop; R.lastScroll = now; list.addEventListener('scroll', () => { R.lastScroll = performance.now(); R.scrolls = (R.scrolls || 0) + 1; }, { passive: true });
    // a DRAG of the scroll bar's shape: 30 steps of 40 px, 16 ms apart (a smooth scrollBy was cut short after 277 px by the
    // product's own writes during the settle — measured; a drag is not)
    let k = 0; const step = () => { if (k++ >= 30) return; list.scrollTop = list.scrollTop - 40; setTimeout(step, 16); }; step();
    R.step = 1; R.at = now; return false; }
  if (R.step === 1) { if (now - R.at < 250 || now - R.lastScroll < 150) return false;   // the burst is over (no scroll for 150 ms)
    const st = list.scrollTop, ch = list.clientHeight, c = v._gapSettle && v._gapSettle.card ? v._gapSettle.card() : null; let t = null;
    for (const el of list.children) { if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue; if (el.offsetTop + el.offsetHeight <= st) continue; t = el; break; }
    R.travelled = Math.round(R.st0 - st); R.cardBelow = c && c.isConnected ? Math.round(c.offsetTop - st - ch) : null; R.alive = !!v._gapSettleRO;
    if (!t || !c || R.cardBelow == null || R.cardBelow <= 0) { R.step = -1; R.skip = 1; R.why = !c ? 'the watch had no card after the burst' : !t ? 'no element at the top of the view after the burst' : 'the burst left the card in view: ' + R.cardBelow + ' px below the bottom of the view, the view travelled ' + R.travelled + ' px in ' + (R.scrolls || 0) + ' scroll events'; return true; }   // no scene: the card is not out of view (r9735: said, never a cross)
    const h = document.createElement('div'); h.className = 'chat-run-header'; h.style.flex = 'none'; h.style.height = '27px'; h.style.minHeight = '27px'; t.after(h);
    R.t = t; R.c = c; R.step = 2; R.at = now; return false; }
  if (R.step === 2) { if (now - R.at < 120) return false;
    if (R.control) v._readCardInView = () => true;   // the control: line 960 as taken — the off-screen card kept
    const lt = list.getBoundingClientRect().top, t0 = R.t.getBoundingClientRect().top - lt;
    R.forcing = 1; v._updateRuns(); R.forcing = 0;
    R.anchorIs = R.anchorEl == null ? 'none' : R.anchorEl === R.c ? 'card' : R.anchorEl === R.t ? 'top' : 'other';
    R.topMoved = Math.round(R.t.getBoundingClientRect().top - lt - t0); R.step = 3; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// LINE 960's ROUND, the race its own leg met once (主开发 r4332): A RUNS REBUILD IN THE SAME FRAME AS A NOTCH's SCROLL, BEFORE THE
// WATCH's FRAME HAS RECORDED IT. PLACED: once the hold's slab landed and its own first rebuild ran (the first notch held), a scroll up
// of 200 px (the watch records it: its card is A, the one read before it); a 27 px run header painted between B (the card now at
// the top) and A; then a second scroll up of 200 px and, IN THAT SAME TASK (before any frame), a real rebuild that takes the
// header away. The card read before the latest notch is B: it must keep its place; the control hands the rebuild A (the card from
// before the previous notch — what the watch read before this cure) and B moves by what the rebuild took away.
const RACE_PLANTED = (control) => RUNS_PLANTED(control);
const RACE_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  const topCard = () => { const st = list.scrollTop; for (const el of list.children) { const cl = el.classList; if (el._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer')) continue; if (el.offsetHeight > 0 && el.offsetTop + el.offsetHeight > st) return el; } return null; };
  if (R.step === 0 && !R.natural && now - R.landedAt < 1500) return false;
  if (R.step === 0) { R.A = topCard(); list.scrollTop = list.scrollTop - Math.round(list.clientHeight / 4); R.step = 1; R.at = now; return false; }   // a quarter of the list (r4847: distances from the list's own height)
  if (R.step === 1) { if (now - R.at < 200) return false;
    const B = topCard(), A = R.A;
    if (!A || !B || A === B || !(B.compareDocumentPosition(A) & Node.DOCUMENT_POSITION_FOLLOWING)) { R.step = -1; return true; }   // no scene (named by the leg)
    const h = document.createElement('div'); h.className = 'chat-run-header'; h.style.flex = 'none'; h.style.height = '27px'; h.style.minHeight = '27px'; B.after(h);
    R.B = B; R.step = 2; R.at = now; return false; }
  if (R.step === 2) { if (now - R.at < 150) return false;
    const lt = list.getBoundingClientRect().top;
    list.scrollTop = list.scrollTop - Math.round(list.clientHeight / 4);   // the second notch's scroll …
    const mid = R.B.getBoundingClientRect().top - lt;
    if (R.control && v._gapSettle) { const A = R.A; v._gapSettle.card = () => A; R.aReadable = v._readCardInView(A, list.scrollTop, list.scrollTop + list.clientHeight); }   // the control: the card from before the previous notch (judged only where the product would read it)
    R.forcing = 1; v._updateRuns(); R.forcing = 0;               // … and a rebuild in the same task, before the watch's frame
    R.anchorIs = R.anchorEl == null ? 'none' : R.anchorEl === R.B ? 'B' : R.anchorEl === R.A ? 'A' : 'other';
    R.bMoved = Math.round(R.B.getBoundingClientRect().top - lt - mid); R.alive = !!v._gapSettleRO; R.step = 3; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// LINE 960's FOLLOW (主开发 r4397 (1)): «IN VIEW» MEANS THE CARD BEING READ — its top above the view's lower third. PLACED: once the
// hold's slab landed and its own first rebuild ran (the first notch held), ONE BURST (steps of ≤ 40 px, 16 ms apart, each read
// from where that card stands) carries the card at the view's top — the one the watch names after the burst — to its place — a SLIVER at the view's bottom edge (12 px of it
// showing), or WELL IN VIEW (its top at a quarter of the view); then a 27 px run header painted right under the topmost element,
// and a real rebuild that takes it away. A sliver: the release's rule (the topmost element keeps its place); well in view: the card
// is kept. The control: line 960's rule as taken (any overlap) at the sliver — what the person reads at the top moves.
const EDGE_PLANTED = (control) => RUNS_PLANTED(control);
const EDGE_UNTIL = (kind) => `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now(), ch = list.clientHeight;
  if (R.step === 0 && !R.natural && now - R.landedAt < 1500) return false;
  // the card at the view's top before the burst — the one the watch names after it (a burst's line is where the view was before it)
  if (R.step === 0) { const g0 = v._gapSettle && v._gapReaderCard ? v._gapReaderCard() : null, c = g0 && g0.el;
    if (!c) { R.step = -1; R.skip = 1; R.why = 'no card at the view top before the burst'; return true; }
    R.c = c; R.lastScroll = now; list.addEventListener('scroll', () => { R.lastScroll = performance.now(); }, { passive: true });
    const want = ${kind === 'sliver' ? 'ch - 12' : 'Math.round(ch / 4)'};
    let k = 0; const step = () => { if (k++ >= 60 || !c.isConnected) return; const need = want - (c.offsetTop - list.scrollTop); if (Math.abs(need) < 2) return; list.scrollTop = list.scrollTop - Math.max(-40, Math.min(40, need)); setTimeout(step, 16); }; step();
    R.step = 1; R.at = now; return false; }
  if (R.step === 1) { if (now - R.at < 250 || now - R.lastScroll < 150) return false;   // the burst is over (no scroll for 150 ms)
    const st = list.scrollTop, c = R.c, cw = v._gapSettle && v._gapSettle.card ? v._gapSettle.card() : null; let t = null;
    for (const el of list.children) { if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue; if (el.offsetTop + el.offsetHeight <= st) continue; t = el; break; }
    R.cardAt = c.isConnected ? Math.round(c.offsetTop - st) : null; R.ch = ch; R.same = cw === c; R.alive = !!v._gapSettleRO;
    const placed = R.cardAt != null && (${kind === 'sliver' ? 'R.cardAt >= ch - 24 && R.cardAt < ch' : 'R.cardAt > 0 && R.cardAt < ch / 2 - 20'});
    if (!t || !placed || !R.same || t === c || !(t.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING)) {   // no scene (r10311: said by what it read, never a cross)
      R.step = -1; R.skip = 1;
      R.why = !t ? 'no element at the top of the view after the burst' : !placed ? 'the burst left the card at ' + R.cardAt + ' px of ' + ch + ', not at its edge'
        : !R.same ? 'the watch named another card after the burst (the card at ' + R.cardAt + ' px of ' + ch + ')' : 'the card itself at the top of the view, or above the element there';
      return true; }
    // the header is planted ABOVE the card, and put back AS A RUNS PASS PUTS ITS ANCHOR BACK — a stamped write by what it pushed
    // (the watch's line moves with it): the card stays where the burst left it, whatever the run's geometry (the second form planted
    // it bare: 27 px pushed a 12 px sliver below the view, so neither rule saw it — box row 871, r4503)
    const h = document.createElement('div'); h.className = 'chat-run-header'; h.style.flex = 'none'; h.style.height = '27px'; h.style.minHeight = '27px';
    // …and the topmost element must be that still once the header is in and the list went on by it (the hosted run of 2.369.459: it showed less than those
    // 31 px, stood out of view at the rebuild, and the next one was kept, rightly): else the header goes under the one that will be
    const o0 = c.offsetTop, under = (el) => { for (let n = el.nextElementSibling; n; n = n.nextElementSibling) if (n !== h && !n.classList.contains('chat-run-header') && !n.classList.contains('chat-run-footer') && n.offsetHeight > 0) return n; return null; };
    t.after(h); const pushed = c.offsetTop - o0;
    while (t && t !== c && t.offsetTop + t.offsetHeight <= st + pushed) { t = under(t); if (t && t !== c) t.after(h); }
    if (!t || t === c) { h.remove(); R.step = -1; R.skip = 1; R.why = 'no element above the card stays in view under a header of ' + pushed + ' px'; return true; }
    if (pushed) { v._traceExpect('runsRestore'); list.scrollTop = list.scrollTop + pushed; }
    R.pushed = Math.round(pushed); R.t = t; R.step = 2; R.at = now; return false; }
  if (R.step === 2) { if (now - R.at < 120) return false;
    // THE SCENE AT THE REBUILD, read where the product reads it: the card's own place and the watch still naming it
    const g = v._gapSettle; R.cardAtRebuild = Math.round(R.c.offsetTop - list.scrollTop); R.sameAtRebuild = !!(g && g.card && g.card() === R.c);
    if (!R.sameAtRebuild || !(${kind === 'sliver' ? 'R.cardAtRebuild >= ch - 24 && R.cardAtRebuild < ch' : 'R.cardAtRebuild > 0 && R.cardAtRebuild < ch / 2 - 20'})) { R.step = -1; R.skip = 1; R.why = 'the card left its place before the rebuild (at ' + R.cardAtRebuild + ' px of ' + ch + (R.sameAtRebuild ? '' : '; the watch naming another card') + ')'; return true; }
    if (R.control) v._readCardInView = (el, st, end) => el.offsetTop < end && el.offsetTop + el.offsetHeight > st;   // the control: line 960 as taken (any overlap)
    const lt = list.getBoundingClientRect().top, t0 = R.t.getBoundingClientRect().top - lt, c0 = R.c.getBoundingClientRect().top - lt;
    R.forcing = 1; v._updateRuns(); R.forcing = 0;
    R.anchorIs = R.anchorEl == null ? 'none' : R.anchorEl === R.c ? 'card' : R.anchorEl === R.t ? 'top' : 'other';
    R.topMoved = Math.round(R.t.getBoundingClientRect().top - lt - t0); R.cardMoved = Math.round(R.c.getBoundingClientRect().top - lt - c0); R.step = 3; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// LINE 960's FOLLOW (主开发 r4397 (2)): ONE READER — THE SETTLE's OWN ANSWER READS THE LINE AS THE FRAME WOULD RECORD IT. PLACED BY ITS
// ROWS (主开发 r5098: the scrolls were 200 then 300 px, so where rows fell under them depended on where the content stood — the release's
// mirror started 675 px lower, no whole row came into view and the scene did not form, twice): once the hold's slab landed and its own
// first rebuild ran (the first notch held), the leg takes four rows by identity — A, the card at the top; R2, the row above it; B, the
// row above R2; R1, the row above B — scrolls B to the top (the watch records it, 400 ms), then scrolls R1 just into view and, IN THAT
// SAME TASK (before any frame), R1 (newly in view above the line read before that scroll) grows 150 px and R2 (below that line,
// between B and A) grows 100 px, and the flush a runs pass starts with answers them. A row the leg cannot take, or an identity gone
// between the scrolls (a row detached or drawn again), is a named SKIP read by the leg itself (counted; the leg PARTIAL in that run),
// never a red and never a green. What the PRODUCT can reach is a RED precondition saying what it met (主开发 r5148): the watch ended
// before a scroll (its own end reason, from the trace), or B no longer the card at the top after its wait (B's measured move). The card read before the latest notch (B) keeps its place: only R1 moved it. Before this follow the
// answer read the line from the record (the view's top once the record was old: R1 unanswered, B moved 150; within 150 ms of it,
// the line from before the PREVIOUS notch: R2 answered too, B moved −100). The control hands the answer the view's top.
const LINE_PLANTED = (control) => RUNS_PLANTED(control);
const LINE_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  const topCard = () => { const st = list.scrollTop; for (const el of list.children) { const cl = el.classList; if (el._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer')) continue; if (el.offsetHeight > 0 && el.offsetTop + el.offsetHeight > st) return el; } return null; };
  const isRow = (el) => { const cl = el && el.classList; return !!cl && !el._isSeekSentinel && cl.contains('chat-msg') && !cl.contains('chat-run-header') && !cl.contains('chat-run-footer') && el.offsetParent !== null && el.offsetHeight >= 8; };
  const above = (el) => { for (let e = el ? el.previousElementSibling : null; e; e = e.previousElementSibling) if (isRow(e)) return e; return null; };
  const skip = (why) => { R.step = -1; R.skip = 1; R.why = why; return true; };
  const red = (why) => { R.step = -1; R.why = why; return true; };   // reachable by the product: a PRECONDITION NOT MET, red, saying what it met (r5148)
  const endWhy = () => { const e = (v._traceRing || []).filter((x) => x.tag === 'gapUp:settleEnd').pop(); return e ? String(e.why) : 'no settleEnd in the trace ring'; };
  // THE WATCH's CHECK STANDS IN FRONT OF EVERY SKIP (主开发 r5223): every way the product tears the slab down (its drop, the reset after a
  // jump, a teleport) also ends the watch, so a row gone with a watch the product ended reads RED with its end reason; the named skip is
  // for a redraw under a live watch only. The watch's ceiling (8 s from the insert) is out of reach here: the leg acts about 1.5 s after
  // the landing and again 400 ms later, and the driver gives up after 4 s, so a watch ended here is the product's own end, by its name
  if (R.step === 0 && !R.natural && now - R.landedAt < 1500) return false;
  if (R.step === 0) { if (!v._gapSettle) return red('the watch had ended before the first scroll (its own end: ' + endWhy() + ')');
    const A = topCard(), r2 = above(A), B = above(r2), r1 = above(B);
    if (!A || !r2 || !B || !r1) return skip('fewer than three rows above the card at the top (' + [r2, B, r1].filter(Boolean).length + ')');
    R.L0 = list.scrollTop; R.A = A; R.r2 = r2; R.B = B; R.r1 = r1;
    list.scrollTop = B.offsetTop + Math.min(8, Math.floor(B.offsetHeight / 2)); R.bAt = B.offsetTop - list.scrollTop; R.step = 1; R.at = now; return false; }   // notch 1: B to the top; the watch records it
  if (R.step === 1) { if (now - R.at < 400) return false;
    if (R.dropSlab && !R.dropped) { R.dropped = 1; v._dropGapSlab('leg: the red copy, the slab dropped between the two scrolls'); }   // THE RED COPY's FAULT (r5223), placed
    if (!v._gapSettle) return red('the watch had ended before the second scroll (its own end: ' + endWhy() + ')');
    const L1 = list.scrollTop, B = topCard();
    const gone = ['A', 'r2', 'B', 'r1'].filter((k) => !R[k].isConnected);
    if (gone.length) return skip('an identity is gone under a live watch: ' + gone.join(', ') + ' detached or drawn again between the two scrolls');   // a row re-rendered: the scene is not there to judge
    if (B !== R.B) {   // read once more at the painted frame before calling it red (a late settle in the gap before a frame is not a move: r5080)
      if (!R.reread) { R.reread = 1; requestAnimationFrame(() => setTimeout(() => { R.rereadDone = 1; }, 0)); return false; }
      if (!R.rereadDone) return false;
      return red('the card B is no longer the card at the top after its wait, read at the painted frame: it moved ' + Math.round(R.B.offsetTop - L1 - R.bAt) + ' px in the view (B ' + (isRow(R.B) ? 'shown' : 'folded or hidden') + '; the card at the top is ' + (B ? 'another' : 'none') + ')'); }
    if (above(B) !== R.r1 || above(R.A) !== R.r2 || above(R.r2) !== B) return skip('a row drawn between the four rows taken, or a taken row folded or hidden, under a live watch (their order no longer A, R2, B, R1)');
    list.scrollTop = R.r1.offsetTop - 1; const L2 = list.scrollTop;                       // the second notch's scroll: R1 just into view …
    R.lines = [Math.round(R.L0), Math.round(L1), Math.round(L2)];
    if (!(L2 < L1 && R.r1.offsetTop >= L2 && R.r1.offsetTop + R.r1.offsetHeight <= Math.min(L1, B.offsetTop) && R.r2.offsetTop >= B.offsetTop + B.offsetHeight && R.r2.offsetTop + R.r2.offsetHeight <= R.A.offsetTop))
      return skip('the scroll did not put R1 newly in view above the line, or R2 is not between B and A (lines ' + JSON.stringify(R.lines) + ')');
    const lt = list.getBoundingClientRect().top, mid = B.getBoundingClientRect().top - lt;
    if (R.control) v._gapSettle.line = () => list.scrollTop;                                  // the control: the view's top as the line
    const p1 = document.createElement('div'); p1.style.height = '150px'; R.r1.appendChild(p1);
    const p2 = document.createElement('div'); p2.style.height = '100px'; R.r2.appendChild(p2);
    v._gapSettle.flush();                                                                     // … and the runs pass's first act, in the same task
    R.bMoved = Math.round(B.getBoundingClientRect().top - lt - mid); R.alive = !!v._gapSettleRO; R.step = 3; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// LINE 960's FOLLOW (主开发 r4397 (3)): A STAMPED WRITE WHOSE RE-SEED IS STILL QUEUED IS RECORDED. PLACED: once the hold's slab landed
// and its own first rebuild ran, before any scroll (the first notch held), a stamped 27 px write (a runs pass's put-back: two passes
// in one task) and, in that task, the watch's card read again: the same card (the landing's own). The control writes the same 27 px
// unstamped (a person's move): the card read then is another — the leg sees the difference.
const STAMP_PLANTED = (control) => RUNS_PLANTED(control);
const STAMP_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  if (R.step === 0 && (!R.natural || now - R.landedAt < 600) && now - R.landedAt < 1500) return false;
  if (R.step === 0) { const g = v._gapSettle, st0 = list.scrollTop;
    const c0 = g && g.card ? g.card() : null;
    if (!c0 || st0 < 40) { R.step = -1; R.why = !c0 ? 'no watch card' : 'no room above'; return true; }
    const t0 = v._gapReaderCard ? (v._gapReaderCard(st0) || {}).el : null; R.distinct = !!t0 && t0 !== c0;   // the card a person's move would name is another
    if (!R.distinct) { R.step = -1; R.why = 'the card at the view top is the watch card: the scene cannot tell them apart'; return true; }
    if (!R.control) v._traceExpect('runsRestore');                                           // a stamped write (the control: unstamped) …
    list.scrollTop = st0 - 27;
    const c1 = g.card();                                                                      // … and the card read in the same task
    R.same = c1 === c0; R.wrote = Math.round(list.scrollTop - st0); R.alive = !!v._gapSettleRO; R.step = 3; R.at = now; return false; }
  return R.step < 0 || now - R.at > 120; })()`;
// THE CONTROLS' OWN SCENES, PLACED (主开发 r4514: a control's fault is planted where the product reads it and judged on a fact right
// there; the box read the pair green on pages where no slab row happened to settle — «(2) answered []», row 873):
// · (1') — the first notch is HELD until the slab has landed (so the notch at the top is carried into it, once), then the hold goes on;
// · (2), the pair — inside the held first notch, the row nearest above the view's top grows 150 px: wholly above the reading line,
//   the change the watch answers alone (overflow-anchor none) and the browser's own anchoring answers when the watch is blinded; both
//   at once («twice») move the card read by it. Each judged on its own facts, a named PRECONDITION line when the scene did not form.
const LANDED_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; return !!R.landed && performance.now() - R.landedAt > 300; })()`;
const PAIR_UNTIL = `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now();
  if (!R.pair) { if (now - R.landedAt < 300) return false;
    const st = list.scrollTop; let row = null;
    for (const el of list.children) { const cl = el.classList; if (el._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer') || el.offsetParent === null || el.offsetHeight < 20) continue; if (el.offsetTop + el.offsetHeight <= st - 1) row = el; else break; }
    if (!row) { R.pair = 'none'; return true; }
    const pad = document.createElement('div'); pad.style.height = '150px'; row.appendChild(pad); R.pair = { at: now, rowAt: Math.round(row.offsetTop + row.offsetHeight - 150 - st) }; return false; }
  return R.pair === 'none' || now - R.pair.at > 300; })()`;
// THE STARTING POINT IS THE PAINTED FRAME (row B-3e8b, 主开发 r5080; the proof scratch 35d04565e): every position this scene compares
// is read in a task right after a paint (rAF, then setTimeout 0), as NOTCH_BEFORE reads P, never inside a frame. A read inside the
// frame of the growth forces a layout that already holds a row's late settle landed since the paint, before that frame's
// ResizeObserver answers it: the third hosted run of 2.369.420 read −258 px there once in four tries (the watch answered both rows
// at once, 516) while nothing a person sees moved. kind: 'inside' — the growth one painted frame after the scroll; 'after' — 400 ms
// after it; 'coincide' — as 'inside', and a second row the scroll brought in takes 258 px in the gap between the paint and the frame
// of the growth (that coincidence PLACED, never load); 'stopped' — as 'coincide', the watch stopped at the growth (nothing answers:
// the painted measure's own control). The in-frame starting point of before is kept beside the painted one (hInFrame)
const WINDOW_UNTIL = (kind) => `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now(), top = ${TOP_CARD}, pos = (e) => e.getBoundingClientRect().top - list.getBoundingClientRect().top;
  if (R.step === 0 && (!R.natural || now - R.landedAt < 600) && now - R.landedAt < 1500) return false;
  if (R.step === 0) { const held = top(list, list.getBoundingClientRect().top);
    if (!held || !v._gapSettle) { R.step = -1; R.why = !held ? 'no card at the top' : 'the watch has ended'; return true; }
    R.lineOff = list.scrollTop - held.offsetTop; R.plantReads = 0; R.readsAtGrowth = null;
    // THE CONTROL's PLANT (主开发 r5039): the answer handed the OTHER card's line — inside, the view's top; after, the line of before the
    // scroll, kept as a distance from the card read before it, so it moves with the content as the watch's own line does (a number taken
    // before the scroll went stale on the hosted runner, where the landing's own settles came after it: 0 px, four tries of four). Its
    // WITNESS is a COUNT of the product's reads of the planted line (r5054: a counter, never rounded times): the control is judged only
    // when the product read it at or after the growth. A read of the planted line at or after the growth IS the hand-over of the grown
    // row: the watch reads its line only to answer a change (chat-view-seek.js, answer). A card read before the scroll found detached
    // by the plant (its offsetTop then 0) or at the read is a NAMED precondition, never a silent red (r5054)
    const plant = (g) => { if (!R.control || !g) return; g.line = ${kind === 'after' ? "() => { R.plantReads++; if (!held.isConnected) R.heldGone = 1; return held.offsetTop + R.lineOff; }" : "() => { R.plantReads++; return list.scrollTop; }"}; };
    plant(v._gapSettle);
    const ans = [], tr = v._trace; v._trace = function (tag, d) { if (tag === 'gapUp:settle' && R.step === 2) ans.push(Math.round((d && d.px) || 0)); return tr.apply(this, arguments); };
    const t0 = performance.now(); list.scrollTop = list.scrollTop - Math.round(list.clientHeight * 300 / ${LIST_H}); R.step = 1;
    const pad = (el) => { const p = document.createElement('div'); p.style.height = '258px'; el.appendChild(p); };
    let ck = null, row = null, hP = 0, cP = 0;
    const painted = () => {   // THE PAINTED FRAME before the growth: what the person sees, and the rows the scroll brought in
      ck = top(list, list.getBoundingClientRect().top); const rows = [];
      ${kind === 'after' ? "const owing = (el) => { if (el.children.length && ![...el.children].some((k) => k.checkVisibility({ contentVisibilityAuto: true }))) return 'a row not laid out'; for (const im of el.getElementsByTagName('img')) if (!im.complete && !im.closest('details:not([open])')) return 'a picture not loaded (loading ' + im.loading + ', its lower edge ' + Math.round(im.getBoundingClientRect().bottom - list.getBoundingClientRect().top) + ' px from the top of the view' + (el === ck ? ', in the card at the top)' : ')'); return ''; }; const owed = []; for (let el = ck; el && el !== held; el = el.nextElementSibling) { const w = el.offsetHeight > 0 ? owing(el) : ''; if (w) owed.push(w); } R.owedAtGrowth = owed.length; if (owed.length) { if (performance.now() - t0 < 3000) { requestAnimationFrame(() => setTimeout(painted, 100)); return; } v._trace = tr; R.step = -1; R.skip = 1; R.why = 'the rows the scroll brought in still owe their first real measure 3 s after it (' + owed.length + ' row(s): ' + owed.join('; ') + '): the window by its facts never closed'; return; }   // AFTER THE WINDOW means past the clock AND past the facts of the rows the scroll brought in (B-bc22): the leg waits until those rows owe nothing, read by itself" : ''}
      if (ck && ck !== held && held.isConnected) for (let el = ck.nextElementSibling; el && el !== held; el = el.nextElementSibling) { const cl = el.classList; if (cl && cl.contains('chat-msg') && !cl.contains('chat-run-header') && !cl.contains('chat-run-footer') && el.offsetParent !== null && el.offsetHeight >= 8) rows.push(el); }
      if (!rows.length) { v._trace = tr; R.step = -1; R.why = 'no row the scroll brought in between the card at the top and the card read before it'; return; }
      row = rows[0]; R.between = rows.length; hP = pos(held); cP = pos(ck); R.step = 2;
      ${kind === 'coincide' || kind === 'stopped' ? "pad(rows[rows.length > 1 ? 1 : 0]); R.lateAt = Math.round(performance.now() - t0);   // THE COINCIDENCE: in the gap between this paint and the frame of the growth; nothing read after it" : ''}
      requestAnimationFrame(grow);
    };
    const grow = () => {   // the frame of the growth
      if (!held.isConnected || !ck.isConnected || !row.isConnected) { v._trace = tr; R.step = -1; R.why = 'the card read before the scroll, the card at the top or the row was detached before the growth'; return; }
      ${kind === 'stopped' ? "v._stopGapSettle('leg: the painted measure control'); list.style.overflowAnchor = 'none';   // nothing answers" : ''}
      plant(v._gapSettle); R.readsAtGrowth = R.plantReads;   // the plant placed again where the product reads, at the growth
      R.dt = Math.round(performance.now() - t0); const h0 = pos(held), r0 = row.offsetHeight;   // h0: the in-frame starting point of before
      pad(row); R.g = row.offsetHeight - r0;
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { const live = held.isConnected && ck.isConnected && !R.heldGone;
        R.heldLive = live; R.hMoved = live ? Math.round(pos(held) - hP) : null; R.tMoved = live ? Math.round(pos(ck) - cP) : null; R.hInFrame = live ? Math.round(pos(held) - h0) : null;
        R.alive = !!v._gapSettleRO; R.answered = ans.slice(); R.inForce = R.control ? R.plantReads > R.readsAtGrowth : null; v._trace = tr; R.step = 3; }, 0)));
    };
    ${kind === 'after' ? 'setTimeout(() => requestAnimationFrame(() => setTimeout(painted, 0)), 400);   // well after the window' : 'requestAnimationFrame(() => setTimeout(painted, 0));   // one painted frame after the scroll; the growth in the next frame'}
    return false; }
  return R.step < 0 || R.step === 3; })()`;
// B-bc22 (主开发 r5206): A ROW THE SCROLL BROUGHT IN OWES ITS FIRST REAL MEASURE PAST THE CLOCK, PLACED. Once the slab landed (the
// first notch held), the row right above the card at the top (taken by identity) is given a fact it owes, then the view scrolls up
// 300 px — the row now lies between the view's top and the card read before the scroll — and the fact comes 400 ms later, past the
// product's 150 ms clock. kind: 'picture' — an EAGER <img class="chat-img">, asked for at once, its request HELD by the suite (CDP
// Fetch; the request paused before the scroll is the plant's witness), released with a picture of natural size 100 × 258: a scene
// that always forms; 'lazy' — THE ROW's OWN CASE (主开发 r5267): a lazy picture the browser asks for only BECAUSE the scroll brought
// its row in, formed in its real order: the notch first, then the witness (the request paused AFTER the notch), then the judgement
// (probe 678cbb1f6, Chrome 158: a lazy picture in a row above the list's view is asked for 5–10 ms after the scroll that brings it in,
// never before; until its answer it reads complete false and naturalHeight 0, so the product's owed set holds it); 'skipped' — the
// row held skipped (content-visibility: hidden, 258 px added while hidden), laid out for real at 400 ms; 'never' — an eager picture
// never released (a fact that never comes): the product's line still held at 1 s, and at the watch's own end nothing moves. Every position is read PAINTED (rAF,
// then setTimeout 0). The control (R.control) plants the owed set blinded on the handle (owing → false), its witness the count of
// the product's reads of it from the fact on.
const OWED_UNTIL = (kind) => `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now(), top = ${TOP_CARD}, pos = (e) => e.getBoundingClientRect().top - list.getBoundingClientRect().top;
  const isRow = (el) => { const cl = el && el.classList; return !!cl && !el._isSeekSentinel && cl.contains('chat-msg') && !cl.contains('chat-run-header') && !cl.contains('chat-run-footer') && el.offsetParent !== null && el.offsetHeight >= 8; };
  const above = (el) => { for (let e = el ? el.previousElementSibling : null; e; e = e.previousElementSibling) if (isRow(e)) return e; return null; };
  const painted = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
  const red = (why) => { R.step = -1; R.why = why; return true; }, skip = (why) => { R.step = -1; R.skip = 1; R.why = why; return true; };
  if (R.step === 0 && (!R.natural || now - R.landedAt < 600) && now - R.landedAt < 1500) return false;
  if (R.step === 0) { const held = top(list, list.getBoundingClientRect().top);
    // 'lazy' (主开发 r17688): the empty picture makes its row 18 px taller, and until the watch has answered that, it stands below where the row ended. Under folded
    // pages the row right above ends 6 px over the view: the picture stood 2 px IN the view (16 px over it once answered), was asked for within 23 ms, and the scene
    // never formed. So the nearest row that ends 50 to 260 px over the view (measured at 54: 47 px over it, then 65, and asked for by the scroll alone)
    const foot = (e) => pos(e) + e.offsetHeight, far = (e) => { while (e && foot(e) > -50) e = above(e); return e && foot(e) > -260 ? e : null; }, row = ${kind === 'lazy' ? 'far(above(held))' : 'above(held)'};
    if (!held || !row) return skip(!held ? 'no card at the top' : ${kind === 'lazy' ? "'no row that ends 50 to 260 px over the view'" : "'no row above the card at the top'"});
    if (!v._gapSettle) return red('the watch had ended before the scene');
    R.held = held; R.row = row; R.ans = []; R.plantReads = 0; R.readsAtFact = null;
    const tr = v._trace; v._trace = function (tag, d) { if (tag === 'gapUp:settle' && R.step >= 2 && R.step < 4) R.ans.push(Math.round((d && d.px) || 0)); if (tag === 'gapUp:settleEnd' && R.step >= 2) R.endWhy = String(d && d.why); return tr.apply(this, arguments); };
    R.untrace = () => { v._trace = tr; };
    ${kind === 'skipped'
      ? "row.style.contentVisibility = 'hidden'; const pad = document.createElement('div'); pad.style.height = '258px'; row.appendChild(pad);   // THE PLANT: the row held skipped, 258 px added while skipped"
      : "const img = document.createElement('img'); img.className = 'chat-img'; img.alt = ''; img.loading = '" + (kind === 'lazy' ? 'lazy' : 'eager') + "'; img.addEventListener('load', () => { R.factAt = Math.round(performance.now() - R.t0); }); img.addEventListener('error', () => { R.errAt = Math.round(performance.now() - R.t0); }); img.src = '/vs-bc22-held.svg?' + Math.random().toString(36).slice(2); row.appendChild(img); R.img = img;   // THE PLANT: a picture whose request the suite holds"}
    R.step = 1; R.at = now; return false; }
  if (R.step === 1) {   // the plant in force before the scroll: the request paused (its witness), or the row read skipped
    const owesNow = ${kind === 'skipped' ? "![...R.row.children].some((k) => k.checkVisibility({ contentVisibilityAuto: true }))" : "!!R.img && !R.img.complete"};
    ${kind === 'skipped' ? "if (!owesNow) { if (now - R.at < 2000) return false; return skip('the row did not read skipped by the 2 s deadline before the scroll'); }"
      : kind === 'lazy' ? "if (now - R.at < 600) return false; if (R.paused) return skip('the browser asked for the lazy picture BEFORE the scroll (paused ' + R.paused + '): that is the eager scene, not the lazy one'); if (!owesNow) return skip('the lazy picture read complete before the scroll');"
      : "if (!(R.paused && owesNow)) { if (now - R.at < 2000) return false; return skip('the browser had not asked for the eager picture by the 2 s deadline before the scroll (paused ' + (R.paused || 0) + ' at the deadline; complete ' + (R.img ? R.img.complete : '?') + ')'); }"}
    if (!v._gapSettle) return red('the watch had ended before the scroll (its own end: ' + (R.endWhy || 'before the scene') + ')');
    if (!R.held.isConnected || !R.row.isConnected) return skip('the card at the top or the row was detached or drawn again before the scroll');
    if (R.control) { const g = v._gapSettle; g.owing = () => { R.plantReads++; return false; }; }   // the control: the owed set blinded (its witness: a count of reads)
    R.rowH0 = R.row.offsetHeight; R.pausedAtScroll = R.paused || 0; R.t0 = performance.now(); list.scrollTop = list.scrollTop - 300; R.step = 2;
    painted(() => { R.hP = pos(R.held); R.rowP = R.row.offsetHeight; R.inView = pos(R.row) < pos(R.held) && pos(R.row) + R.row.offsetHeight > -1;   // WHAT THE PERSON SEES after the scroll
      setTimeout(() => {   // THE FACT, 400 ms after the scroll — past the product's clock
        R.readsAtFact = R.plantReads;
        ${kind === 'picture' || kind === 'lazy' ? "R.wantRelease = 1;" : kind === 'skipped' ? "R.factAt = Math.round(performance.now() - R.t0); R.row.style.contentVisibility = '';" : "R.lineHeld = !!v._gapSettle && v._gapSettle.line() > list.scrollTop + 1;"}
      }, ${kind === 'never' ? 1000 : 400}); });
    return false; }
  if (R.step === 2) {
    ${kind === 'never'
      ? `if (R.lineHeld == null || now - R.landedAt < 8300) return false;
    R.step = 3; painted(() => { R.hMid = Math.round(pos(R.held) - R.hP); R.hPre = pos(R.held);
      const tick = document.createElement('div'); tick.style.height = '1px'; R.held.appendChild(tick);   // a size change at the card's own foot (laid out, observed; below the line: no answer moves it): the watch reads its ceiling there
      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { R.endMoved = Math.round(pos(R.held) - R.hPre); R.alive = !!v._gapSettleRO; R.hMoved = Math.round(pos(R.held) - R.hP); R.untrace(); R.step = 4; }, 0))); });
    return false;`
      : `${kind === 'lazy' ? "if (!(R.paused > R.pausedAtScroll)) { if (performance.now() - R.t0 < 2000) return false; return skip('the browser did not ask for the lazy picture within 2 s after the scroll brought its row in (paused ' + (R.paused || 0) + ')'); }" : ''}
    if (R.factAt == null && R.errAt == null) { if (performance.now() - R.t0 < 3000) return false; return skip('the fact never came within 3 s of the scroll (paused ' + (R.paused || 0) + ', released at ' + R.releasedAt + ' ms)'); }
    R.step = 3; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { const live = R.held.isConnected && R.row.isConnected;
      R.heldLive = live; R.hMoved = live ? Math.round(pos(R.held) - R.hP) : null; R.g = live ? R.row.offsetHeight - R.rowP : null; R.alive = !!v._gapSettleRO;
      R.inForce = R.control ? R.plantReads > R.readsAtFact : null; R.untrace(); R.step = 4; }, 0)));
    return false;`}
  }
  return R.step < 0 || R.step === 4; })()`;
// B-bc22's round (主开发 r5413): TWO MORE LEGS. kind 'down' — an eager picture held (it owes), a 300 px scroll up, then 150 ms later the
// person scrolls DOWN 100 px (a new burst: the hold's reason is gone), the picture released 400 ms after the first scroll: its growth is
// answered for where the person IS — the card at the top after the down scroll stands, painted; its control hands the answer the line
// from before the first scroll (kept as a distance from the card read then): that card moves. kind 'paysame' — an eager picture whose
// box is reserved by its size (width 100, height 258), so its load changes no height: the row is paid two frames after its fact with no
// size change; then, the rows the scroll brought in owing nothing by the leg's own read, the card at the top grows 258 px: answered by
// the clock, the card at the top stands; its control holds the owed set (owing → true, its reads counted): the card at the top moves
const OWED2_UNTIL = (kind) => `(() => { const R = window.__ral; if (!R) return false; R.armed = 1; if (!R.landed) return false;
  const v = window.__v, list = v._messageList, now = performance.now(), top = ${TOP_CARD}, pos = (e) => e.getBoundingClientRect().top - list.getBoundingClientRect().top;
  const isRow = (el) => { const cl = el && el.classList; return !!cl && !el._isSeekSentinel && cl.contains('chat-msg') && !cl.contains('chat-run-header') && !cl.contains('chat-run-footer') && el.offsetParent !== null && el.offsetHeight >= 8; };
  const above = (el) => { for (let e = el ? el.previousElementSibling : null; e; e = e.previousElementSibling) if (isRow(e)) return e; return null; };
  const painted = (fn) => requestAnimationFrame(() => setTimeout(fn, 0));
  const red = (why) => { R.step = -1; R.why = why; return true; }, skip = (why) => { R.step = -1; R.skip = 1; R.why = why; return true; };
  const owing = (el) => { if (el.children.length && ![...el.children].some((k) => k.checkVisibility({ contentVisibilityAuto: true }))) return true; for (const im of el.getElementsByTagName('img')) if (!im.complete && !im.closest('details:not([open])')) return true; return false; };
  if (R.step === 0 && (!R.natural || now - R.landedAt < 600) && now - R.landedAt < 1500) return false;
  if (R.step === 0) { const held = top(list, list.getBoundingClientRect().top), row = above(held);
    if (!held || !row) return skip(!held ? 'no card at the top' : 'no row above the card at the top');
    if (!v._gapSettle) return red('the watch had ended before the scene');
    R.held = held; R.row = row; R.ans = []; R.plantReads = 0; R.readsAtFact = null;
    const tr = v._trace; v._trace = function (tag, d) { if (tag === 'gapUp:settle' && R.step >= 2 && R.step < 4) R.ans.push(Math.round((d && d.px) || 0)); return tr.apply(this, arguments); };
    R.untrace = () => { v._trace = tr; };
    const img = document.createElement('img'); img.className = 'chat-img'; img.alt = ''; img.loading = 'eager';${kind === 'paysame' ? " img.width = 100; img.height = 258;   // its box reserved: the load changes no height" : ''}
    img.addEventListener('load', () => { R.factAt = Math.round(performance.now() - R.t0); }); img.addEventListener('error', () => { R.errAt = Math.round(performance.now() - R.t0); });
    img.src = '/vs-bc22-held.svg?' + Math.random().toString(36).slice(2); row.appendChild(img); R.img = img;
    R.step = 1; R.at = now; return false; }
  if (R.step === 1) {   // the plant in force before the scroll: the request paused (its witness)
    if (!(R.paused && R.img && !R.img.complete)) { if (now - R.at < 2000) return false; return skip('the browser had not asked for the eager picture by the 2 s deadline before the scroll (paused ' + (R.paused || 0) + ' at the deadline; complete ' + (R.img ? R.img.complete : '?') + ')'); }
    if (!v._gapSettle) return red('the watch had ended before the scroll (its own end: ' + (R.endWhy || 'before the scene') + ')');
    if (!R.held.isConnected || !R.row.isConnected) return skip('the card at the top or the row was detached or drawn again before the scroll');
    R.lineOff = list.scrollTop - R.held.offsetTop; R.pausedAtScroll = R.paused || 0;
    R.t0 = performance.now(); list.scrollTop = list.scrollTop - 300; R.step = 2;
    painted(() => { R.hP = pos(R.held); R.rowP = R.row.offsetHeight; R.inView = pos(R.row) < pos(R.held) && pos(R.row) + R.row.offsetHeight > -1; R.ck = top(list, list.getBoundingClientRect().top);
      ${kind === 'down' ? `setTimeout(() => { list.scrollTop = list.scrollTop + 100; R.downAt = Math.round(performance.now() - R.t0);   // THE PERSON's MOVE DOWN: a new burst
        painted(() => { R.ckD = top(list, list.getBoundingClientRect().top); R.cD = R.ckD ? pos(R.ckD) : null; R.owingAfterDown = !!v._gapSettle && v._gapSettle.owing();
          if (R.control && v._gapSettle) { const g = v._gapSettle; g.line = () => { R.plantReads++; return R.held.offsetTop + R.lineOff; }; }   // the control: the line from before the first scroll
          R.readsAtFact = R.plantReads; }); }, 150);` : ''}
      setTimeout(() => { R.wantRelease = 1; }, 400); });
    return false; }
  if (R.step === 2) {
    if (R.factAt == null && R.errAt == null) { if (performance.now() - R.t0 < 3000) return false; return skip('the fact never came within 3 s of the scroll (paused ' + (R.paused || 0) + ', released at ' + R.releasedAt + ' ms)'); }
    ${kind === 'down'
      ? "R.step = 3; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { const live = !!R.ckD && R.ckD.isConnected; R.heldLive = live; R.dMoved = live && R.cD != null ? Math.round(pos(R.ckD) - R.cD) : null; R.g = R.row.isConnected ? R.row.offsetHeight - R.rowP : null; R.alive = !!v._gapSettleRO; R.inForce = R.control ? R.plantReads > R.readsAtFact : null; R.untrace(); R.step = 4; }, 0))); return false;"
      : "if (performance.now() - R.t0 - R.factAt < 300) return false;   // two frames and more after the fact\n" +
        "    let owe = 0; if (R.ck && R.held.isConnected) for (let el = R.ck; el && el !== R.held; el = el.nextElementSibling) if (el.offsetHeight > 0 && owing(el)) owe++;\n" +
        "    if (owe) { if (performance.now() - R.t0 - R.factAt < 3000) return false; return skip('the rows the scroll brought in still owe 3 s after the fact (' + owe + ' row(s)): the clock floor did not form'); }\n" +
        "    if (!R.ck || !R.ck.isConnected) return skip('the card at the top was detached or drawn again before its growth');\n" +
        "    R.gLoad = R.row.isConnected ? R.row.offsetHeight - R.rowP : null; R.owingBefore = !!v._gapSettle && v._gapSettle.owing();\n" +
        "    if (R.control && v._gapSettle) { const g = v._gapSettle; g.owing = () => { R.plantReads++; return true; }; }   // the control: the pay never came (owing held true)\n" +
        "    R.readsAtFact = R.plantReads; R.step = 3;\n" +
        "    painted(() => { R.c0 = pos(R.ck); const pd = document.createElement('div'); pd.style.height = '258px'; R.ck.appendChild(pd); R.padAt = Math.round(performance.now() - R.t0);\n" +
        "      requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { R.heldLive = R.ck.isConnected; R.tMoved = R.heldLive ? Math.round(pos(R.ck) - R.c0) : null; R.alive = !!v._gapSettleRO; R.inForce = R.control ? R.plantReads > R.readsAtFact : null; R.untrace(); R.step = 4; }, 0))); });\n" +
        "    return false;"}
  }
  return R.step < 0 || R.step === 4; })()`;
// THE ZOOM UNITS (lane bl-chat-a, 主开发 r5703): a rect is in ZOOMED px, scrollTop in the list's own LAYOUT px (B-3e8b's units fact,
// round r2922). At a chat font size or a UI scale other than 100 % a correction written as a rect difference lands off by (zoom − 1)
// times its distance: a write the product repeats each frame (a jump's landing, a search reveal) converges, its FIRST PAINTED FRAME
// off; a write made once (the needs cards' reader kept across a change of the strip) stays off. Read PAINTED, after the hold (its
// watch stopped by its own door first, so no other answer moves the rows). The keep's scene turns the browser's own anchoring off
// for it: the case _keepReader exists for (the strip changed where anchoring does not carry the reader)
const ZOOM_SCENE = `(async () => {
  const v = window.__v, list = v._messageList, painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const zoom = Number(list.style.zoom || 1) * Number(document.body.style.zoom || 1);
  if (v._gapSettleRO) v._stopGapSettle('leg: the zoom units');
  await painted();
  const mid = () => { const lr = list.getBoundingClientRect(); return lr.top + lr.height / 2; };
  // …and with half a view of cards under it: a row at the list's very end cannot be brought to the middle
  const room = (c) => list.scrollHeight - c.offsetTop > list.clientHeight / 2 + 40;
  const rowBelow = (px) => { const st = list.scrollTop; for (const c of list.children) { const cl = c.classList; if (cl && cl.contains('chat-msg') && !cl.contains('chat-run-header') && c.offsetParent !== null && c.offsetHeight >= 20 && c.offsetTop > st + px) return room(c) ? c : null; } return null; };
  // the reveal's row ABOVE the view when none stands 1800 px below it (the red-first 58d2f3522 at chat font 16 and UI 125 %: after the
  // jump's 1900 px the window held no row that far below — the scene did not form); the last row ending above (view top − px)
  const rowAbove = (px) => { const st = list.scrollTop; let pick = null; for (const c of list.children) { const cl = c.classList; if (cl && cl.contains('chat-msg') && !cl.contains('chat-run-header') && c.offsetParent !== null && c.offsetHeight >= 20 && c.offsetTop + c.offsetHeight < st - px) pick = c; } return pick; };
  const out = { zoom };
  // (a) A JUMP: a row about 1800 layout px below the view's top, landed by the product's own stable jump (its top at the middle;
  //     1800, not 1200 — the round's should on 97b232165: at chat font 16 the release's first frame missed by 25 px, a thin margin)
  { const el = rowBelow(1800); if (!el) out.jumpWhy = 'no row 1800 px below the view';
    else { out.jumpD = Math.round(el.getBoundingClientRect().top - mid()); v._scrollElStable(el); await painted(); out.jump1 = Math.round(el.getBoundingClientRect().top - mid());
      await new Promise((r) => setTimeout(r, 900)); await painted(); out.jumpEnd = Math.round(el.getBoundingClientRect().top - mid()); } }
  // (b) A SEARCH REVEAL: a text range in a row about 1800 px below (or 1200 px above), revealed by the product's own reveal (its top at the middle);
  //     and THE FLASH (主开发 r5808 D): on that first painted frame the overlay the reveal draws stands on its hit (its centre on
  //     the hit's, the hit inside it) — its style px are its own layout px, at a UI scale not 100 % the release drew it off
  { await painted(); const el = rowBelow(1800) || rowAbove(1200), s = v._search;
    let node = null; if (el) { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent.trim().length >= 4 && n.parentElement && n.parentElement.getClientRects().length) { node = n; break; } }
    if (!el || !node || !s || typeof s._scrollToRange !== 'function') out.revealWhy = !el ? 'no row 1800 px below the view, nor 1200 px above it' : !node ? 'no text in that row' : 'no search reveal';
    else { const rg = document.createRange(); rg.setStart(node, 0); rg.setEnd(node, Math.min(4, node.textContent.length));
      out.revealD = Math.round(rg.getBoundingClientRect().top - mid()); s._scrollToRange(rg); await painted(); out.reveal1 = Math.round(rg.getBoundingClientRect().top - mid());
      { const fl = s._flashEl; if (!fl || !fl.isConnected || fl.style.display === 'none') out.flashWhy = !fl || !fl.isConnected ? 'no flash drawn' : 'the flash hidden';
        else { const f = fl.getBoundingClientRect(), h = rg.getBoundingClientRect(); out.flashD = Math.round(Math.max(Math.abs((f.left + f.width / 2) - (h.left + h.width / 2)), Math.abs((f.top + f.height / 2) - (h.top + h.height / 2))));
          out.flashFit = f.left <= h.left + 1 && f.right >= h.right - 1 && f.top <= h.top + 1 && f.bottom >= h.bottom - 1; } }
      await new Promise((r) => setTimeout(r, 900)); await painted(); out.revealEnd = Math.round(rg.getBoundingClientRect().top - mid()); out.revealUnder = Math.round(list.scrollHeight - list.clientHeight - list.scrollTop); } }
  // (e) A REVEAL ACROSS A NESTED BOX (主开发 r5808 A, the search's horizontal axis): a code line in an assistant's row in the view (a hook's
  //     message wraps every pre, chat.css: under folded pages it was the first row met at UI 80 %, and the line overflowed nothing, r17688) — the
  //     product's own tool-card box (.chat-tool-use pre: one line, no wrap, overflow auto) planted at the row's end — and the hit
  //     the first four characters past the box's PAINTED right edge (at a zoom under 1 that is inside its LAYOUT width: the release's
  //     guard set a rect edge against clientWidth, judged it in view and never scrolled). The product's own reveal; on its first
  //     painted frame and at its end the hit stands inside the box's painted width, at the box's middle
  { await painted(); const s = v._search, lr = list.getBoundingClientRect(); let row = null;
    for (const c of list.children) { const cl = c.classList; if (!cl || !cl.contains('chat-msg-assistant') || cl.contains('chat-run-header') || c.offsetParent === null || c.offsetHeight < 20) continue; const r = c.getBoundingClientRect(); if (r.top >= lr.top + 40 && r.top < lr.top + lr.height * 0.75) { row = c; break; } }
    if (!row || !s || typeof s._scrollToRange !== 'function') out.acrossWhy = !row ? 'no row of an assistant in the upper three quarters of the view' : 'no search reveal';
    else {
      const card = document.createElement('div'); card.className = 'chat-tool-use'; const pre = document.createElement('pre');
      pre.textContent = Array.from({ length: 80 }, (_, i) => 'segment' + String(i).padStart(2, '0')).join(' '); card.appendChild(pre); row.appendChild(card); await painted();
      const zb = zoom, er = pre.getBoundingClientRect(), node = pre.firstChild, visRight = er.left + (pre.clientLeft + pre.clientWidth) * zb;
      let rg = null, rc = null;
      if (node && pre.scrollWidth > pre.clientWidth + 4 && getComputedStyle(pre).overflowX === 'auto') for (let i = 0; i + 4 <= node.textContent.length; i++) { const r = document.createRange(); r.setStart(node, i); r.setEnd(node, i + 4); const b = r.getBoundingClientRect(); if (b.width && b.left >= visRight + 1) { rg = r; rc = b; break; } }
      if (!rg) out.acrossWhy = !node ? 'no code line' : pre.scrollWidth <= pre.clientWidth + 4 ? 'the code line does not overflow its box' : 'no characters past the painted edge';
      else {
        out.acrossD = Math.round(rc.left - visRight); out.acrossInLayout = rc.right <= er.left + pre.clientWidth - 4;
        const at = () => { const a = rg.getBoundingClientRect(), e = pre.getBoundingClientRect(), right = e.left + (pre.clientLeft + pre.clientWidth) * zb; return [a.left >= e.left + pre.clientLeft * zb - 1 && a.right <= right + 1, Math.round((a.left + a.width / 2) - (e.left + pre.clientWidth * zb / 2))]; };
        s._scrollToRange(rg); await painted(); [out.across1In, out.across1] = at();
        await new Promise((r) => setTimeout(r, 900)); await painted(); [out.acrossEndIn, out.acrossEnd] = at();
      }
      card.remove(); await painted();
    } }
  // (g) THE MINIMAP's STRIP (主开发 r5808 D): beside the list, its top at the list's top and its height the list's — as it stands
  //     (the product wrote it at its boot and on every resize); its style px are its own layout px, at a UI scale not 100 % the
  //     release scaled its top and height twice
  { const mm = v._chatMinimap, m = mm && mm._minimap;
    if (!m || m.classList.contains('hidden') || !m.getClientRects().length) out.stripWhy = !m ? 'no minimap' : 'the minimap is hidden';
    else { const a = m.getBoundingClientRect(), b = list.getBoundingClientRect(); out.stripTop = Math.round(a.top - b.top); out.stripH = Math.round(a.height - b.height); out.listH = Math.round(b.height); } }
  // (d) THE DOOR (主开发 r5808 B): the view's door divides by the zoom the page paints — the product of the two inline zooms, and
  //     the browser's own currentCSSZoom where it offers one; and a counter-zoom calc() reads as the element's OWN zoom in its
  //     computed style (the branch utils zoomOf takes for a zoom not a plain number — measured here, not assumed)
  { out.doorZ = typeof v._toListPx === 'function' ? Math.round(100000 / v._toListPx(100)) / 1000 : null;
    out.cssZ = typeof list.currentCSSZoom === 'number' ? Math.round(list.currentCSSZoom * 1000) / 1000 : null;
    const d = document.createElement('div'); d.style.zoom = 'calc(1 / var(--ui-scale, 1))'; document.body.appendChild(d);
    out.calcOwn = Math.round(parseFloat(getComputedStyle(d).zoom) * 1000) / 1000; out.calcWant = Math.round(1000 / Number(document.body.style.zoom || 1)) / 1000; d.remove(); }
  // (c) THE NEEDS CARDS' READER KEPT (one write): the reader line read, 200 px added above it, the product's own keep
  { await painted(); const nc = v._needsCards, keep = nc && nc._readerLine ? nc._readerLine() : null;
    let up = keep && keep.el ? keep.el.previousElementSibling : null; while (up && !(up.classList && up.classList.contains('chat-msg') && up.getClientRects().length)) up = up.previousElementSibling;
    if (!keep || !up || typeof nc._keepReader !== 'function') out.keepWhy = !keep ? 'no reader line' : !up ? 'no row above the reader line' : 'no keep';
    else { list.style.overflowAnchor = 'none'; const p = document.createElement('div'); p.style.height = '200px'; up.appendChild(p);
      out.keepD = Math.round(keep.el.getBoundingClientRect().top - keep.top); nc._keepReader(keep); await painted(); out.keep1 = Math.round(keep.el.getBoundingClientRect().top - keep.top); list.style.overflowAnchor = ''; } }
  return out;
})()`;
const withPlant = (blind) => `(${RUNS_PLANTED(false)}, ${blind})`;   // the placed hold's flags (landed, natural) beside the control's own blind
const BLIND = {
  'late row': `(() => { window.__lateRow = { at: 3, px: 258, n: 0 }; return { placed: 'a row taking its height late in the gap of the third notch past the landing' }; })()`,
  'window placed': RUNS_PLANTED(false),
  'window placed, control': RUNS_PLANTED(true),
  'edge placed': EDGE_PLANTED(false),
  'edge placed, control': EDGE_PLANTED(true),
  'line placed': LINE_PLANTED(false),
  'line placed, control': LINE_PLANTED(true),
  'line placed, slab dropped': withPlant(`(() => { window.__ral.dropSlab = 1; return { placed: 'the slab dropped between the two scrolls (the red copy)' }; })()`),
  'stamp placed': STAMP_PLANTED(false),
  'stamp placed, control': STAMP_PLANTED(true),
  'race placed': RACE_PLANTED(false),
  'race placed, control': RACE_PLANTED(true),
  'fling placed': FLING_PLANTED(false),
  'fling placed, control': FLING_PLANTED(true),
  'grow placed': GROW_PLACED(false),
  'grow placed, control': GROW_PLACED(true),
  'runs placed': RUNS_PLANTED(false),
  'runs placed, control': RUNS_PLANTED(true),
  "(1')": withPlant(`(() => { const v = window.__v; v._gapReaderCard = () => null; return { blinded: "(1') no reader read at the insert" }; })()`),
  'the room as told': withPlant(`(() => { window.__v._overNotch = function (dir, px, room) { return this._landingFrame && room >= px ? px : Math.max(0, px - room); }; return { blinded: 'the two readings of the room of 2.369.458' }; })()`),
  '(2) off': withPlant(`(() => { const v = window.__v; v._watchGapSettle = () => { }; return { blinded: '(2) the settle watch: the browser anchoring alone' }; })()`),
  '(2) twice': withPlant(`(() => { const v = window.__v, w = v._watchGapSettle; v._watchGapSettle = function (...a) { const r = w.apply(this, a); this._messageList.style.overflowAnchor = ''; return r; }; return { blinded: '(2) answered beside the browser anchoring' }; })()`),
};
const STORE = (o, set) => `(() => { ${Object.keys(o).map((k) => set ? `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(o[k])});` : `localStorage.removeItem(${JSON.stringify(k)});`).join(' ')} return 1; })()`;
// endAtWait (主开发 r14845 (a)): the scene's family reads only what the held first notch fixed — the hold ends at that wait's TRUE
const firstHold = async (label, blind, { store = null, after = null, cadence = 'hold', endAtWait = false } = {}) => {
  if (store) await evaljs(STORE(store, true));   // a person's own setting, read by the page at its boot (the product's own road)
  globalThis.__firstNotchEnds = endAtWait;
  try { return await firstHoldOn(label, blind, after, cadence); } finally { globalThis.__firstNotchEnds = false; if (store) await evaljs(STORE(store, false)).catch(() => 0); }
};
const firstHoldOn = async (label, blind, after, cadence = 'hold') => {
  if (!(await pageReady(PORT, 'first hold ' + label))) return { label, law: { ok: false, why: 'no page' } };
  await bootRestored('first hold ' + label);
  globalThis.__notchReads = [];
  const r = await runGestures([...(blind ? [['blind ' + blind, 'eval', BLIND[blind]]] : []), ['gap-jump', 'jump', 0], ['gap-up-hold-1', 'up', cadence]], 'first hold ' + label);
  const reads = globalThis.__notchReads; globalThis.__notchReads = null;
  if (reads && r.opened?.ok) reads.push(await evaljs(NOTCH_BEFORE));   // the hold's last notch closed (its settle, with no input after it)
  const afterOut = after && r.opened?.ok ? await evaljs(after) : null;
  const row = (r.rows || []).find((x) => x.name === 'gap-up-hold-1');
  const ring = row ? row.ring : [];
  const n = (tag, by) => ring.filter((e) => e.tag === tag && (by === undefined || e.by === by)).length;
  const zoomNow = r.opened?.ok ? await evaljs('(() => [Number(window.__list.style.zoom || 1), Number(document.body.style.zoom || 1)])()') : null;
  const law = row ? notchLaw(reads, CADENCE.hold.deltaY, !!zoomNow && zoomNow[0] * zoomNow[1] !== 1) : { ok: false, why: 'no row' };
  const out = { label, row, law, gap: r.opened?.gap || null, dev: row && row.after.topDev != null ? Math.round(row.after.topDev + row.wheelPx) : null, slabs: n('gapUp:done'), carries: n('wheelCarry', 'gapUp:carry'),
    reader: ring.filter((e) => e.tag === 'gapUp:reader').map((e) => [e.px, e.rest]), settle: ring.filter((e) => e.tag === 'gapUp:settle').map((e) => e.px), less: ring.filter((e) => e.tag === 'wheelCarry' && e.less).map((e) => [e.px, e.less]),
    kept: ring.filter((e) => e.tag === 'wheelTop').map((e) => [e.st, e.carry]), self: ring.filter((e) => e.tag === 'wheelSelf').map((e) => e.px) };
  console.log(`  [first hold ${label}] per notch: ${law.why || `carried + landing ${law.carried} px (${law.L + 1} notch(es)), then the worst notch or settle ${law.worst} px, ${law.lost} read(s) lost; settles ${JSON.stringify(law.labels)}; ${law.unquiet} read(s) not quiet in 3 s (the longest wait ${law.maxWait} ms)`}; notches ${JSON.stringify(law.extras || [])}; settles ${JSON.stringify(law.settles || [])}`);
  out.after = afterOut; out.zoom = zoomNow; out.ch = r.opened?.ch ?? null;
  if (afterOut) console.log(`  [first hold ${label}] after the hold: ${JSON.stringify(afterOut)}`);
  console.log(`  [first hold ${label}] the original card ${out.dev} px past the wheel at the end (rows growing below the reading line count there); slabs ${out.slabs}, carried landings ${out.carries} ${JSON.stringify(out.less)}; (1') ${JSON.stringify(out.reader)}; (2) answered ${JSON.stringify(out.settle)}; each notch at the edge [px over the list, px kept] ${JSON.stringify(out.kept)}, scrolled by the page in a landing's frame ${JSON.stringify(out.self)}`);
  return out;
};
// THE MOVERS WHILE THE WATCH LIVES (主开发 r2922, round wdvne87yg's two musts): every height change above the reading line
// is answered EXACTLY ONCE — by the watch, or by the mover that made it, never both, never neither. Two movers, each measured
// as a distance of the card at the reading line (read in the frame the person saw): (a) SEARCH OPENS (the runs pass unfolds
// every run and puts its own anchor back) after the person scrolled back down into the registered tail, the slab still in
// the page; (b) A CARD ABOVE THE READING LINE IS REPLACED BY A NEWER VERSION OF ITSELF (_swapMessageEl, a tool result
// landing on it), 200 px taller.
const READ_TOP = `const list = window.__list, lt = () => list.getBoundingClientRect().top, paint = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const topCard = () => { const st = list.scrollTop; for (const c of list.children) { const cl = c.classList; if (c._isSeekSentinel || !cl || !cl.contains('chat-msg') || cl.contains('chat-run-header') || cl.contains('chat-run-footer')) continue; if (c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st + 0.5) return c; } return null; };`;
const BOTH_RULES = `(async () => { ${READ_TOP}
  const v = window.__v, R = window.__ral, ral = R ? { landed: R.landed, step: R.step, cardMoved: R.cardMoved ?? null, topMoved: R.topMoved ?? null, alive: !!R.alive, read: R.read ?? null, anchorIs: R.anchorIs ?? null } : null; await paint();
  const topEl = () => { const st = list.scrollTop; for (const el of list.children) { if (el.classList.contains('chat-run-header') || el.classList.contains('chat-run-footer')) continue; if (el.offsetTop + el.offsetHeight <= st) continue; return el; } return null; };
  const off = (el) => el && el.isConnected && el.offsetParent !== null ? el.getBoundingClientRect().top - lt() : null;
  const rebuild = async (t, c) => { const h = document.createElement('div'); h.className = 'chat-run-header'; h.style.flex = 'none'; h.style.height = '27px'; h.style.minHeight = '27px';   /* flex none: kept at its height in the overflowing column list */ t.after(h); await paint(); await new Promise((r) => setTimeout(r, 120)); await paint();
    const c0 = off(c), t0 = off(t); if (R) R.forcing = 1; v._updateRuns(); if (R) R.forcing = 0; return { card: Math.round(off(c) - c0), top: Math.round(off(t) - t0), read: R ? !!R.read : null }; };
  if (!v._gapSettleRO || !v._gapSettle || !v._gapSettle.card) return { ral, both: { ok: false, why: 'the watch has ended' } };
  const card = v._gapSettle.card(), t1 = topEl();
  if (!card || !t1 || card === t1 || !(t1.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING)) return { ral, both: { ok: false, why: 'the card being read is not below the topmost element' } };
  const inside = await rebuild(t1, card);
  v._stopGapSettle('leg: the watch has ended'); await paint();
  const t2 = topEl(); if (!t2 || t2 === card) return { ral, both: { ok: false, why: 'after the watch: the card is the topmost element', inside } };
  const after = await rebuild(t2, card);
  return { ral, both: { ok: true, inside, after } };
})()`;
const SWAP_ABOVE = `(async () => { ${READ_TOP}
  const v = window.__v; await paint();
  const st = list.scrollTop, top = topCard(); let above = null;
  for (const c of list.children) { if (c === top) break; if (c.classList && c.classList.contains('chat-msg') && c.offsetHeight > 20 && c.offsetTop + c.offsetHeight < st - 40) above = c; }
  if (!top || !above) return { ok: false, why: 'no card wholly above the reading line' };
  const off0 = top.getBoundingClientRect().top - lt(), h0 = above.offsetHeight, alive = !!v._gapSettleRO;
  const neu = above.cloneNode(true), pad = document.createElement('div'); pad.style.height = '200px'; neu.appendChild(pad);
  v._swapMessageEl(above, neu, above.dataset.msgId);
  await paint(); await new Promise((r) => setTimeout(r, 400)); await paint();
  return { ok: true, alive, grew: Math.round(neu.offsetHeight - h0), moved: Math.round((top.getBoundingClientRect().top - lt()) - off0) };
})()`;
// (c) A RELATIVE WRITE IN THE TASK OF A PENDING CHANGE (round wjyz36f09's should, r3265 item 1): a row wholly above the reading
// line grows 150 px and, in the same task, a carried notch lands (the carry measures nothing itself) — the card at the reading
// line moves exactly the carry, the growth answered by the watch first. Its control blinds the watch's flush for that one carry.
const CARRY_SAME_TASK = (blind) => `(async () => { ${READ_TOP}
  const v = window.__v; await paint();
  const st = list.scrollTop, top = topCard(); let above = null;
  for (const c of list.children) { if (c === top) break; if (c.classList && c.classList.contains('chat-msg') && c.offsetHeight > 20 && c.offsetTop + c.offsetHeight < st - 40) above = c; }
  if (!top || !above || !v._gapSettle) return { ok: false, why: 'no watch or no card above', alive: !!v._gapSettle };
  const off0 = top.getBoundingClientRect().top - lt(), keep = v._gapSettle.flush;
  if (${blind ? 1 : 0}) v._gapSettle.flush = () => { };
  const pad = document.createElement('div'); pad.style.height = '150px'; above.appendChild(pad);
  v._addWheelCarry('up', 60); v._applyWheelCarry('up', 'leg:carry');
  if (${blind ? 1 : 0} && v._gapSettle) v._gapSettle.flush = keep;
  await paint(); await new Promise((r) => setTimeout(r, 300)); await paint();
  return { ok: true, alive: true, moved: Math.round((top.getBoundingClientRect().top - lt()) - off0), carry: Math.round(60 * (v._listZoom?.() || 1)) };
})()`;
// THE SEARCH SCENE, ONE PAGE (主开发 r4843 — the hosted proof a7607418e read the scene at 0 of 3 depths on all four tries: the twin page
// stood elsewhere (30356 against 30133, another kind of card at the reading line), 2 px apart (the scrollTops had to be equal), or the
// scene page dropped its slab before the press (the window left message 0 on the 650 px list); on the kit the scene held only by its
// re-read). THE TWIN IS THE SAME PAGE: the scene reads search open and closed WITH the watch, then stops the watch and reads it again
// in the browser's own world — the same card, from where the first turn left it: comparable by construction. THE SCENE's THREE
// PRECONDITIONS are read right before the press (the watch alive, the slab in the page, a run header folded above the reading line),
// each named when it fails; the never-clause is judged only where they held
const SEARCH_OPEN = `(async () => { ${READ_TOP}
  const v = window.__v; await paint();
  const st = list.scrollTop, top = topCard();
  if (!top || !v._search || !v._search._bar) return { ok: false, why: 'no card or no search bar' };
  const alive = !!v._gapSettleRO, gap = list.querySelectorAll(':scope > .chat-gap-msg').length;
  const headersAbove = [...list.querySelectorAll(':scope > .chat-run-header')].filter((h) => h.offsetTop + h.offsetHeight <= st).length;
  const base = { alive, gap, headersAbove, st0: Math.round(st), ws: v._windowStart, we: v._windowEnd, card: (top.className || '').replace(/chat-/g, '').slice(0, 40) };
  if (!alive || !gap || !headersAbove) return { ok: false, why: 'the scene did not hold: ' + [!alive && 'the watch had ended', !gap && 'the slab had been dropped', !headersAbove && 'no run header folded above the reading line'].filter(Boolean).join(', '), ...base };
  const turn = async () => {
    const off0 = top.getBoundingClientRect().top - lt(), s0 = Math.round(list.scrollTop);
    const seq0 = (v._traceRing || []).length ? v._traceRing[v._traceRing.length - 1].seq : 0;
    v._search.open();
    await new Promise((r) => setTimeout(r, 600)); await paint();
    const off1 = top.isConnected ? top.getBoundingClientRect().top - lt() : null;
    v._search._bar.classList.add('hidden'); v._search._clearSearch();
    await new Promise((r) => setTimeout(r, 600)); await paint();
    const off2 = top.isConnected ? top.getBoundingClientRect().top - lt() : null;
    const ring = (v._traceRing || []).filter((e) => e.seq > seq0 && /^(runsRestore|gapUp:|anchor|wheelCarry|stableHeights|extend|trim)/.test(e.tag)).map((e) => e.tag + JSON.stringify(Object.fromEntries(Object.entries(e).filter(([k]) => !['tag', 'seq', 't'].includes(k)))).slice(0, 90));
    return { s0, open: off1 == null ? null : Math.round(off1 - off0), closed: off2 == null ? null : Math.round(off2 - off0), ring: ring.slice(0, 8) };
  };
  const watch = await turn();                                                      // the scene: the watch alive
  watch.aliveAfter = !!v._gapSettleRO;                                             // … and still alive when its turn ended (round we1056578)
  v._stopGapSettle('scene: the browser anchoring alone');                          // the twin: the same page, the same card
  const twin = { gap: list.querySelectorAll(':scope > .chat-gap-msg').length, headersAbove: [...list.querySelectorAll(':scope > .chat-run-header')].filter((h) => h.offsetTop + h.offsetHeight <= list.scrollTop).length };   // the preconditions read again, named
  const browser = await turn();
  return { ok: true, ...base, watch, twin, browser };
})()`;
// the depths: 1, 2 and 3 SLOW notches (120 px) past the scene's own descent — near the slab's end, so the slab stays in the page
Object.assign(CADENCE, { near1: { notches: 1, deltaY: 120, gap: 0, settle: 900 }, near2: { notches: 2, deltaY: 120, gap: 150, settle: 900 }, near3: { notches: 3, deltaY: 120, gap: 150, settle: 900 } });
const searchScene = async (tail) => {
  if (!(await pageReady(PORT, 'search scene ' + tail))) return { tail, ok: false, why: 'no page' };
  await bootRestored('search scene ' + tail);
  // a slab lands (a short hold up), the person comes back down through it and a little into the registered tail
  const r = await runGestures([['gap-jump', 'jump', 0], ['scene-up', 'up', 'shortHold'], ['scene-down', 'down', 'shortHold'], ['scene-' + tail, 'down', tail]], 'search scene ' + tail);
  if (!r.opened?.ok) return { tail, ok: false, why: 'not opened' };
  const o = { tail, ch: r.opened?.ch ?? null, ...(await evaljs(SEARCH_OPEN)) };
  console.log(`  [search scene ${tail}] ${JSON.stringify(o)}`);
  return o;
};
{
  console.log(`§4h the first hold up into unloaded history, per notch: the card at the reading line moves exactly each notch (± ${NOTCH_TOL_PX} px), the carried ones exactly once at the landing (a fresh page); a control a part`);
  if (LONG) {   // THE LONG ROW (r9740 (2)): the fix and its law
  // THE LAW ITSELF, on made reads (each: the notch, its settle, the landings by then): a notch part of which waits for a later landing is one sum; counted twice, lost, or late with no landing it is red
  { const law = (...rows) => notchLaw([{ kind: 'b', landed: 0, done: 0, prev: null }, ...rows.map(([n, s, done]) => ({ kind: 'b', landed: 1, done, prev: { xAt: 0, pX: n, xNow: n + s, tAt: 0, tNow: s, painted: 1, paintAt: 40, dts: [], odts: [] } }))], 300);
    const said = [law([300, 0, 5], [300, 0, 5], [1, 299, 9], [300, 0, 9]), law([300, 0, 5], [300, 284, 9]), law([300, 0, 5], [600, 0, 9]), law([300, 0, 5], [1, 0, 9]), law([300, 0, 5], [1, 299, 5])].map((l) => [l.ok, l.worst, l.landings]);
    check(`§4h THE LAW AT A LATER LANDING (r17651): a notch and what its landing gives are one sum; a notch twice, half lost, or late with no landing is red (${JSON.stringify(said)})`, JSON.stringify(said) === '[[true,0,2],[false,284,2],[false,300,2],[false,-299,2],[false,-299,1]]', JSON.stringify(said)); }
  // THE LIST AS IT OPENS FOR EVERYBODY, from the newest 8 MiB of its file; then the switch is turned, and every other scene stands in the tail of 32 MiB
  const newest = await firstHold('fix, the newest part alone'), turned = await evaljs(`(async () => { app.settings.set('${NEWEST}', false); for (let i = 0; i < 100; i++) { const s = await (await fetch('/api/settings')).json().catch(() => ({})); if ((s.overrides || s)['${NEWEST}'] === false) return true; await new Promise((r) => setTimeout(r, 100)); } return false; })()`);
  const fix = await firstHold('fix');
  check(`§4h THE LIST AS IT OPENS FOR EVERYBODY (from line ${newest.gap?.tailStartLine} of its file, the scenes below from line ${fix.gap?.tailStartLine}): the same law — worst ${newest.law.worst} px, the carried notches ${newest.law.carried} px; what its landing had to give back: ${JSON.stringify(newest.reader)}`, turned === true && newest.gap?.tailStartLine > fix.gap?.tailStartLine && newest.slabs >= 1 && newest.law.ok, JSON.stringify({ turned, gap: newest.gap, law: newest.law }));
  check(`§4h THE SECTION's OWN GEOMETRY (r4847): the list stands ${LIST_H} px tall (it stood ${fix.ch} px) — every distance of the section read at one height on every machine`, fix.ch === LIST_H, JSON.stringify({ ch: fix.ch }));
  check(`§4h the fresh page's first hold reached the seek gap (a slab landed: gapUp:done) and its notches at scrollTop 0 were carried into it (≥ 1 carried landing, at most one a slab: ${fix.carries} over ${fix.slabs})`, fix.slabs >= 1 && fix.carries >= 1 && fix.carries <= fix.slabs, JSON.stringify({ slabs: fix.slabs, carries: fix.carries }));
  check(`§4h THE CARD AT THE READING LINE STAYS WHERE IT IS WHEN HISTORY ARRIVES OR SETTLES ABOVE IT: every notch moved the card read before it exactly its ${CADENCE.hold.deltaY} px, and every settle after a notch left standing what the person had on the screen before it (inside the product's window) or the card at the top (after it) — worst ${fix.law.worst} px, settles ${JSON.stringify(fix.law.labels)} — the carried notches exactly once at the landing (${fix.law.carried} px over ${fix.law.L + 1})`, fix.law.ok, JSON.stringify(fix.law));
  check(`§4h the hold's end inside ①'s slack (${JUMP_SLACK_VIEWPORTS} viewports): the original card ${fix.dev} px past the wheel`, !!fix.row && !fix.row.verdict.reasons.length, fix.row ? fix.row.verdict.reasons.join('; ') : 'no row');
  check(`§4h the scene is one in which the landing had something to give back: the reader's card was put back by ${JSON.stringify(fix.reader.map(([px]) => px))} px (more than ${NOTCH_TOL_PX}) — without it the law above holds by itself, and control (1') below cannot go red`, fix.reader.some(([px]) => Math.abs(px) > NOTCH_TOL_PX), JSON.stringify(fix.reader));
  }
  const heldOn = async (label, blind, until, after) => { globalThis.__firstNotchUntil = until; try { return await firstHold(label, blind, { after }); } finally { globalThis.__firstNotchUntil = null; } };
  const PAIRF = '(() => { const R = window.__ral; return R ? { landed: R.landed, pair: R.pair || null } : null; })()';
  // THE LATE ROW IN A GAP (主开发 r4540 — the kit's −258 px, placed on the product as it is): during the hold, a notch's own scroll arms it;
  // one painted frame after that notch, the row between the card now at the top and the card read before the notch takes its real
  // height (258 px, one picture row). The card at the top is read on the screen before the row grows, after it grew, after the next
  // notch: with no input in the gap, what a person reads at the top does not move
  const LATE = '(() => { const K = window.__lateRow; return K ? { armed: !!K.armed, why: K.why || null, g: K.g ?? null, dt: K.dt ?? null, p0: K.p0 ?? null, p1: K.p1 ?? null, p2: K.p2 ?? null, q0: K.q0 ?? null, q1: K.q1 ?? null, q2: K.q2 ?? null, answered: K.answered || null } : null; })()';
  if (LONG) {   // THE LONG ROW: the late row in a gap
  const lr = await firstHold('a row taking its height late in a gap', 'late row', { after: LATE });
  const lrScene = !!lr.after && lr.after.p0 != null && lr.after.p1 != null && lr.after.g >= 200 && lr.after.dt != null && lr.after.dt <= WINDOW_MS - WINDOW_MARGIN_MS;
  check(`§4h A ROW THE NOTCH BROUGHT IN TAKES ITS HEIGHT INSIDE THE WINDOW, ON THE WHEEL (r4599, the first case): ${lrScene ? '' : 'PRECONDITION NOT MET (' + (lr.after?.why || 'one painted frame after a notch, ' + (lr.after?.dt ?? '?') + ' ms, a row between the card at the top and the card read before the notch grew') + ') — '}what the person had on the screen before the notch stands — the card read before it: before the row grew ${lr.after?.p0} px, after it grew ${lr.after?.p1} px (the watch answered ${JSON.stringify(lr.after?.answered)}), after the next notch ${lr.after?.p2} px; the card a frame old at the top ${lr.after?.q0} / ${lr.after?.q1} / ${lr.after?.q2} px (± ${NOTCH_TOL_PX})`,
    lrScene && Math.abs(lr.after.p1 - lr.after.p0) <= NOTCH_TOL_PX, JSON.stringify({ after: lr.after, law: lr.law }));
  }
  // THE WINDOW's TWO SIDES, PLACED (r4599 (1)): once the slab landed (the first notch held), a scroll up of 300 px; then a row it brought
  // in (between the card now at the top and the card read before the scroll) grows 258 px — ONE PAINTED FRAME after it (inside the
  // product's window: the card read before the scroll stands) or 400 ms after it (after the window: the card at the top stands). Each
  // with its control: the answer handed the OTHER card's line (the view's top inside; the line before the scroll after) — it goes red
  if (!LONG) {   // THE SHORT ROW (r9740 (2)): the window, the owed pictures, the placed runs rebuilds, line 960's legs, the second mover, the zoom units
  // its first placed scene stood third on a fresh hub in the whole suite (the fix and the late row had opened the fixture and read its
  // gap): one short hold first, NOT JUDGED, keeps that footing (the hub's first open and first gap read of the 48 MB fixture)
  await firstHold('the short row\'s first hold (not judged: the hub\'s first open and gap read)', null, { cadence: 'shortHold' });
  const WIN = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, skip: !!R.skip, owedAtGrowth: R.owedAtGrowth ?? null, why: R.why || null, dt: R.dt ?? null, g: R.g ?? null, hMoved: R.hMoved ?? null, tMoved: R.tMoved ?? null, hInFrame: R.hInFrame ?? null, heldLive: R.heldLive ?? null, between: R.between ?? null, lateAt: R.lateAt ?? null, answered: R.answered || null, alive: !!R.alive, inForce: R.inForce ?? null, plantReads: R.plantReads ?? null, readsAfterGrowth: R.readsAtGrowth != null ? R.plantReads - R.readsAtGrowth : null } : null; })()';
  const winHold = async (label, kind, control) => { globalThis.__firstNotchUntil = WINDOW_UNTIL(kind); try { return await firstHold(label, control ? 'window placed, control' : 'window placed', { after: WIN, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; } };
  const wI = await winHold('a row the scroll brought in grows inside the window', 'inside', false), wIc = await winHold('a row the scroll brought in grows inside the window, control', 'inside', true);
  const wX = await winHold('a row the scroll brought in grows inside the window, another took its height in the gap before that frame', 'coincide', false), wXs = await winHold('the same coincidence, the watch stopped at the growth (the painted measure control)', 'stopped', false);
  const wA = await winHold('a row the scroll brought in grows after the window', 'after', false), wAc = await winHold('a row the scroll brought in grows after the window, control', 'after', true);
  const winScene = (h, kind) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.heldLive === true && (kind === 'stopped' ? !h.after.alive : h.after.alive) && h.after.g >= 200 && h.after.dt != null
    && (kind === 'after' ? h.after.dt >= WINDOW_MS + 200 : h.after.dt <= WINDOW_MS - WINDOW_MARGIN_MS) && (kind === 'coincide' || kind === 'stopped' ? h.after.lateAt != null && h.after.lateAt <= h.after.dt : true);
  const wPre = (h, kind) => (winScene(h, kind) ? '' : `PRECONDITION NOT MET (${h.after?.why || (h.after?.heldLive === false ? 'the card read before the scroll or the card at the top was detached before the read' : 'the row grew ' + (h.after?.dt ?? '?') + ' ms after the scroll, the watch alive ' + h.after?.alive)}) — `);
  check(`§4h INSIDE THE WINDOW (r4599): ${wPre(wI, 'inside')}a row the scroll brought in grew ${wI.after?.g} px ${wI.after?.dt} ms after it: the card read before the scroll stands (${wI.after?.hMoved} px as painted; the card at the top ${wI.after?.tMoved} px; read inside the frame of the growth ${wI.after?.hInFrame} px; the watch answered ${JSON.stringify(wI.after?.answered)}; ± ${NOTCH_TOL_PX})`,
    winScene(wI, 'inside') && Math.abs(wI.after.hMoved) <= NOTCH_TOL_PX, JSON.stringify(wI.after));
  // a control is judged on the FACT that its plant was in force at the product's read (its witness); not in force after it was placed
  // again where the product reads = a NAMED SKIP (counted by the gate's skip line) and the leg it guards PARTIAL in this run (r5039)
  const ctlJudge = (h, kind, text, moved, legName) => {
    if (h.after?.skip) { console.log(`  ⊘ SKIP §4h CONTROL (${text}): the scene did not form (${h.after.why}) — the leg ${legName} is PARTIAL in this run`); return; }
    if (winScene(h, kind) && h.after.inForce === false) { console.log(`  ⊘ SKIP §4h CONTROL (${text}): the plant was never read by the product at or after the growth (${h.after.plantReads} read(s), ${h.after.readsAfterGrowth} after it) — the leg ${legName} is PARTIAL in this run`); return; }
    check(`§4h CONTROL: ${wPre(h, kind)}${text} ⇒ ${moved(h)} — the leg can go red (the plant read ${h.after?.readsAfterGrowth ?? '?'} time(s) at or after the growth)`, winScene(h, kind) && h.after.inForce === true && Math.abs(kind === 'inside' ? h.after.hMoved : h.after.tMoved) > NOTCH_TOL_PX, JSON.stringify(h.after));
  };
  ctlJudge(wIc, 'inside', "the answer handed the view's top as its line", (h) => `the card read before the scroll drops (${h.after?.hMoved} px; more than ${NOTCH_TOL_PX})`, 'INSIDE THE WINDOW');
  // THE COINCIDENCE, PLACED (row B-3e8b, 主开发 r5080 — the third hosted run's −258 once in four tries, Node 22 try 2): a second row the
  // scroll brought in takes 258 px in the gap between the paint and the frame of the growth; the watch answers both in that frame (516)
  check(`§4h INSIDE THE WINDOW, A LATE SETTLE IN THE GAP BEFORE THE FRAME OF THE GROWTH (r5080): ${wPre(wX, 'coincide')}a row the scroll brought in grew ${wX.after?.g} px ${wX.after?.dt} ms after it and another took 258 px at ${wX.after?.lateAt} ms, before that frame: what the person sees of the card read before the scroll stands (${wX.after?.hMoved} px painted; the watch answered ${JSON.stringify(wX.after?.answered)}; ± ${NOTCH_TOL_PX})`,
    winScene(wX, 'coincide') && Math.abs(wX.after.hMoved) <= NOTCH_TOL_PX, JSON.stringify(wX.after));
  // THE CONTROL's BAND IS THE SCENE's OWN COUNT (主开发 r5242: the hotfix's mirror read −516 where −258 was pinned; placed by scratch
  // bbef1e86a: a second late settle in the same gap, one hand-over of 774, the painted card at 0): the in-frame starting point is off by
  // EXACTLY what the watch handed in the frame of the growth beyond the block — true on every frame order — and by at least the placed one
  const inFrameExpect = (a) => (a && Array.isArray(a.answered) && a.answered.length ? -(a.answered[0] - a.g) : null);
  check(`§4h CONTROL: ${wPre(wX, 'coincide')}the same card read from the starting point of before, inside the frame of the growth ⇒ it reads every growth that landed in the gap as a move: off by what the watch handed in that frame beyond the block (${wX.after?.hInFrame} px; −(${wX.after?.answered?.[0]} − ${wX.after?.g}) = ${inFrameExpect(wX.after)} ± ${NOTCH_TOL_PX}, at least the placed 258) — the coincidence fell where the hosted run met it; this control rests on the browser's frame order (rAF callbacks before that frame's ResizeObserver delivery: Chrome 154, 157 and 158), a fact of the browser, not of the product`,
    winScene(wX, 'coincide') && inFrameExpect(wX.after) != null && Math.abs(wX.after.hInFrame - inFrameExpect(wX.after)) <= NOTCH_TOL_PX && wX.after.hInFrame <= -258 + NOTCH_TOL_PX, JSON.stringify(wX.after));
  check(`§4h CONTROL: ${wPre(wXs, 'stopped')}the same coincidence, the watch stopped at the growth (the browser's anchoring kept off) ⇒ nothing answers and the painted card read moves by both growths (${wXs.after?.hMoved} px; more than ${NOTCH_TOL_PX}) — the painted measure can go red`,
    winScene(wXs, 'stopped') && wXs.after.hMoved > NOTCH_TOL_PX, JSON.stringify(wXs.after));
  if (wA.after?.skip) console.log(`  ⊘ SKIP §4h AFTER THE WINDOW: the scene did not form (${wA.after.why}) — the leg AFTER THE WINDOW is PARTIAL in this run`);
  else check(`§4h AFTER THE WINDOW (r4599, as the product has it): ${wPre(wA, 'after')}a row the scroll brought in grew ${wA.after?.g} px ${wA.after?.dt} ms after it: the card at the top stands (${wA.after?.tMoved} px as painted; the card read before the scroll ${wA.after?.hMoved} px — the limit: a real height later than the window is answered for the card at the top; ± ${NOTCH_TOL_PX})`,
    winScene(wA, 'after') && Math.abs(wA.after.tMoved) <= NOTCH_TOL_PX, JSON.stringify(wA.after));
  ctlJudge(wAc, 'after', 'the answer handed the line of before the scroll', (h) => `the card at the top moves (${h.after?.tMoved} px; more than ${NOTCH_TOL_PX})`, 'AFTER THE WINDOW');
  // B-bc22 (主开发 r5206): A ROW THE SCROLL BROUGHT IN OWES ITS FIRST REAL MEASURE — the line read before the scroll holds past the clock
  const OWED = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, why: R.why || null, skip: !!R.skip, paused: R.paused || 0, pausedAtScroll: R.pausedAtScroll ?? null, askedAt: R.askedAt ?? null, inView: R.inView ?? null, factAt: R.factAt ?? null, errAt: R.errAt ?? null, releasedAt: R.releasedAt ?? null, g: R.g ?? null, hMoved: R.hMoved ?? null, heldLive: R.heldLive ?? null, answered: R.ans || null, alive: !!R.alive, lineHeld: R.lineHeld ?? null, hMid: R.hMid ?? null, endMoved: R.endMoved ?? null, endWhy: R.endWhy ?? null, inForce: R.inForce ?? null, plantReads: R.plantReads ?? null, readsAfterFact: R.readsAtFact != null ? R.plantReads - R.readsAtFact : null } : null; })()';
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*vs-bc22-held*', requestStage: 'Request' }] });
  const owedHold = async (label, kind, control) => {
    globalThis.__firstNotchUntil = OWED_UNTIL(kind); globalThis.__firstNotchUntilMs = kind === 'never' ? 14000 : 6000; const stop = releaseLoop();
    try { return await firstHold(label, control ? 'window placed, control' : 'window placed', { after: OWED, cadence: 'shortHold', endAtWait: true }); } finally { await stop(); globalThis.__firstNotchUntil = null; globalThis.__firstNotchUntilMs = null; }
  };
  const oP = await owedHold('an eager picture the scroll brought in loads 400 ms after it', 'picture', false), oPc = await owedHold('an eager picture the scroll brought in loads 400 ms after it, control', 'picture', true);
  const oL = await owedHold('a lazy picture the scroll brings in is asked for and loads 400 ms after it', 'lazy', false), oLc = await owedHold('a lazy picture the scroll brings in is asked for and loads 400 ms after it, control', 'lazy', true);
  const oS = await owedHold('a row the scroll brought in is laid out for real 400 ms after it', 'skipped', false), oSc = await owedHold('a row the scroll brought in is laid out for real 400 ms after it, control', 'skipped', true);
  const oN = await owedHold('a picture the scroll brought in never loads', 'never', false);
  const owed2Hold = async (label, kind, control) => {
    globalThis.__firstNotchUntil = OWED2_UNTIL(kind); globalThis.__firstNotchUntilMs = 8000; const stop = releaseLoop();
    try { return await firstHold(label, control ? 'window placed, control' : 'window placed', { after: OWED2, cadence: 'shortHold', endAtWait: true }); } finally { await stop(); globalThis.__firstNotchUntil = null; globalThis.__firstNotchUntilMs = null; }
  };
  const OWED2 = '(() => { const R = window.__ral; return R ? { landed: R.landed, step: R.step, why: R.why || null, skip: !!R.skip, paused: R.paused || 0, inView: R.inView ?? null, factAt: R.factAt ?? null, releasedAt: R.releasedAt ?? null, downAt: R.downAt ?? null, padAt: R.padAt ?? null, g: R.g ?? null, gLoad: R.gLoad ?? null, dMoved: R.dMoved ?? null, tMoved: R.tMoved ?? null, owingAfterDown: R.owingAfterDown ?? null, owingBefore: R.owingBefore ?? null, heldLive: R.heldLive ?? null, answered: R.ans || null, alive: !!R.alive, inForce: R.inForce ?? null, plantReads: R.plantReads ?? null, readsAfterFact: R.readsAtFact != null ? R.plantReads - R.readsAtFact : null } : null; })()';
  const oD = await owed2Hold('an owed picture, then the person scrolls down, then it loads', 'down', false), oDc = await owed2Hold('an owed picture, then the person scrolls down, then it loads, control', 'down', true);
  const oY = await owed2Hold('a picture paid with no size change, then the card at the top grows', 'paysame', false), oYc = await owed2Hold('a picture paid with no size change, then the card at the top grows, control', 'paysame', true);
  await cdp('Fetch.disable');
  const owedScene = (h, kind) => !!h.after && h.after.landed === 1 && h.after.step === 4 && h.after.inView === true && (kind === 'lazy' ? h.after.pausedAtScroll === 0 && h.after.paused >= 1 : true) && (kind === 'never' ? h.after.lineHeld != null : h.after.heldLive === true && h.after.g >= 200 && (h.after.factAt ?? h.after.errAt) >= WINDOW_MS + 200);
  const owedJudge = (h, kind, name, text, ok, legName) => {
    if (h.after?.skip) { console.log(`  ⊘ SKIP §4h ${name}: the scene did not form (${h.after.why}) — the leg ${legName} is PARTIAL in this run`); return; }
    if (h.after?.inForce === false && owedScene(h, kind)) { console.log(`  ⊘ SKIP §4h ${name}: the plant was never read by the product from the fact on (${h.after.plantReads} read(s), ${h.after.readsAfterFact} after it) — the leg ${legName} is PARTIAL in this run`); return; }
    check(`§4h ${name}: ${owedScene(h, kind) ? '' : 'PRECONDITION NOT MET (' + (h.after?.why || 'the row in view between the top and the card read, its fact past the clock') + ') — '}${text}`, owedScene(h, kind) && ok(h.after), JSON.stringify(h.after));
  };
  owedJudge(oP, 'picture', 'AN EAGER PICTURE THE SCROLL BROUGHT IN LOADS PAST THE CLOCK (B-bc22, r5206: asked for before the scroll)', `its request held by the suite (paused ${oP.after?.paused} before the scroll), released at ${oP.after?.releasedAt} ms, loaded at ${oP.after?.factAt} ms, the row ${oP.after?.g} px taller: what the person sees of the card read before the scroll stands (${oP.after?.hMoved} px as painted; the watch answered ${JSON.stringify(oP.after?.answered)}; ± ${NOTCH_TOL_PX})`, (a) => Math.abs(a.hMoved) <= NOTCH_TOL_PX, 'THE PICTURE');
  owedJudge(oPc, 'picture', 'CONTROL', `the owed set blinded (the clock alone) ⇒ the card read before the scroll drops by the picture (${oPc.after?.hMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red (the plant read ${oPc.after?.readsAfterFact ?? '?'} time(s) from the fact on)`, (a) => a.inForce === true && a.hMoved > NOTCH_TOL_PX, 'THE PICTURE');
  owedJudge(oL, 'lazy', 'A LAZY PICTURE THE SCROLL BRINGS IN, ASKED FOR BECAUSE OF IT, LOADS PAST THE CLOCK (B-bc22, r5267: the row named case)', `asked for ${oL.after?.askedAt} ms after the scroll and not before it (paused ${oL.after?.pausedAtScroll} at the scroll, ${oL.after?.paused} at the end), released at ${oL.after?.releasedAt} ms, loaded at ${oL.after?.factAt} ms, the row ${oL.after?.g} px taller: what the person sees of the card read before the scroll stands (${oL.after?.hMoved} px as painted; the watch answered ${JSON.stringify(oL.after?.answered)}; ± ${NOTCH_TOL_PX})`, (a) => Math.abs(a.hMoved) <= NOTCH_TOL_PX, 'THE LAZY PICTURE');
  owedJudge(oLc, 'lazy', 'CONTROL', `the owed set blinded (the clock alone) ⇒ the card read before the scroll drops by the lazy picture (${oLc.after?.hMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red (the plant read ${oLc.after?.readsAfterFact ?? '?'} time(s) from the fact on)`, (a) => a.inForce === true && a.hMoved > NOTCH_TOL_PX, 'THE LAZY PICTURE');
  owedJudge(oS, 'skipped', 'A ROW THE SCROLL BROUGHT IN IS LAID OUT FOR REAL PAST THE CLOCK (B-bc22, r5206)', `held skipped, laid out at ${oS.after?.factAt} ms, ${oS.after?.g} px taller: what the person sees of the card read before the scroll stands (${oS.after?.hMoved} px as painted; the watch answered ${JSON.stringify(oS.after?.answered)}; ± ${NOTCH_TOL_PX})`, (a) => Math.abs(a.hMoved) <= NOTCH_TOL_PX, 'THE ROW LAID OUT LATE');
  owedJudge(oSc, 'skipped', 'CONTROL', `the owed set blinded (the clock alone) ⇒ the card read before the scroll drops by the row (${oSc.after?.hMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red (the plant read ${oSc.after?.readsAfterFact ?? '?'} time(s) from the fact on)`, (a) => a.inForce === true && a.hMoved > NOTCH_TOL_PX, 'THE ROW LAID OUT LATE');
  owedJudge(oN, 'never', 'A PICTURE THAT NEVER LOADS HOLDS THE LINE NO LONGER THAN THE WATCH (B-bc22, r5206 law 1)', `the product's line still the one before the scroll 1 s after it (${oN.after?.lineHeld}); the watch ended by its own ceiling (${oN.after?.endWhy}) and that end moved what the person sees by ${oN.after?.endMoved} px as painted (± ${NOTCH_TOL_PX}; the card read ${oN.after?.hMid} px before the end)`, (a) => a.lineHeld === true && a.endWhy === 'ceiling' && !a.alive && Math.abs(a.endMoved) <= NOTCH_TOL_PX && Math.abs(a.hMid) <= NOTCH_TOL_PX, 'THE PICTURE THAT NEVER LOADS');
  const owed2Scene = (h, kind) => !!h.after && h.after.landed === 1 && h.after.step === 4 && h.after.inView === true && h.after.heldLive === true && (h.after.factAt ?? -1) >= WINDOW_MS + 200
    && (kind === 'down' ? h.after.downAt != null && h.after.downAt < h.after.factAt && h.after.g >= 200 : h.after.gLoad != null && Math.abs(h.after.gLoad) <= 1 && h.after.padAt - h.after.factAt >= 200);
  const owed2Judge = (h, kind, name, text, ok, legName) => {
    if (h.after?.skip) { console.log(`  ⊘ SKIP §4h ${name}: the scene did not form (${h.after.why}) — the leg ${legName} is PARTIAL in this run`); return; }
    if (h.after?.inForce === false && owed2Scene(h, kind)) { console.log(`  ⊘ SKIP §4h ${name}: the plant was never read by the product from the fact on (${h.after.plantReads} read(s), ${h.after.readsAfterFact} after it) — the leg ${legName} is PARTIAL in this run`); return; }
    check(`§4h ${name}: ${owed2Scene(h, kind) ? '' : 'PRECONDITION NOT MET (' + (h.after?.why || 'the scene: the row in view, its fact past the clock, the person moved first / the load changed no height') + ') — '}${text}`, owed2Scene(h, kind) && ok(h.after), JSON.stringify(h.after));
  };
  owed2Judge(oD, 'down', 'AN OWED PICTURE, THEN THE PERSON SCROLLS DOWN, THEN IT LOADS (B-bc22 law 2, r5413): a move of the person ends the hold', `the person scrolled down at ${oD.after?.downAt} ms (the product owing after it: ${oD.after?.owingAfterDown}), the picture loaded at ${oD.after?.factAt} ms, the row ${oD.after?.g} px taller: the card at the top where the person IS stands (${oD.after?.dMoved} px as painted; the watch answered ${JSON.stringify(oD.after?.answered)}; ± ${NOTCH_TOL_PX})`, (a) => Math.abs(a.dMoved) <= NOTCH_TOL_PX, 'THE MOVE DOWN');
  owed2Judge(oDc, 'down', 'CONTROL', `the answer handed the line from before the first scroll ⇒ the card at the top where the person is moves by the picture (${oDc.after?.dMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red (the plant read ${oDc.after?.readsAfterFact ?? '?'} time(s) from the fact on)`, (a) => a.inForce === true && Math.abs(a.dMoved) > NOTCH_TOL_PX, 'THE MOVE DOWN');
  owed2Judge(oY, 'paysame', 'A PICTURE PAID WITH NO SIZE CHANGE (B-bc22, r5413: the pay road two frames after the fact)', `its box reserved, loaded at ${oY.after?.factAt} ms with ${oY.after?.gLoad} px of change; the product owing before the growth: ${oY.after?.owingBefore}; then the card at the top grew 258 px at ${oY.after?.padAt} ms: answered by the clock, it stands (${oY.after?.tMoved} px as painted; the watch answered ${JSON.stringify(oY.after?.answered)}; ± ${NOTCH_TOL_PX})`, (a) => a.owingBefore === false && Math.abs(a.tMoved) <= NOTCH_TOL_PX, 'THE PAY ROAD');
  owed2Judge(oYc, 'paysame', 'CONTROL', `the owed set held (owing → true: the pay never came) ⇒ the card at the top moves by its growth (${oYc.after?.tMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red (the plant read ${oYc.after?.readsAfterFact ?? '?'} time(s) from the fact on)`, (a) => a.inForce === true && Math.abs(a.tMoved) > NOTCH_TOL_PX, 'THE PAY ROAD');
  }
  if (LONG) {   // THE LONG ROW: the controls (1') and (2), the font and scale reads, the search scenes, the carry
  const c1 = await heldOn("control (1')", "(1')", LANDED_UNTIL, PAIRF);
  const c1Scene = c1.slabs >= 1 && c1.carries >= 1 && c1.reader.length === 0 && !!c1.after && c1.after.landed === 1;
  check(`§4h CONTROL (1'): ${c1Scene ? '' : 'PRECONDITION NOT MET (the first notch held until the slab landed, carried into it, no reader read: slabs ' + c1.slabs + ', carried landings ' + c1.carries + ', reader traces ' + c1.reader.length + ') — '}with no reader read at the insert the carried notch lands whole and the card misses at the landing by more than ${NOTCH_TOL_PX} px (${c1.law.carried} px)`, c1Scene && Math.abs(c1.law.carried ?? 0) > NOTCH_TOL_PX, JSON.stringify({ law: c1.law, after: c1.after }));
  // ONE NOTCH, ONCE (主开发 r17651 / r17657): the release's two readings back. The page is told of a notch when the browser may have scrolled it: a scene in which it had not yet, or
  // no later page was met, is no scene of this control (a named skip); the figures of each hold stand in its line above
  const told = await firstHold('control: the room as it stands when the page is told', 'the room as told'), twice = !told.law.why && Math.abs(told.law.worst) > NOTCH_TOL_PX;
  if (!twice && told.law.ok) console.log(`  ⊘ SKIP §4h CONTROL (the room as it stands when the page is told): the scene did not form (${told.law.landings} landing(s); notches at the edge ${JSON.stringify(told.kept)}, in a landing's frame ${JSON.stringify(told.self)}: none came told after its scroll) — the leg is PARTIAL in this run`);
  else check(`§4h CONTROL (the room as it stands when the page is told, as 2.369.458 read it): a notch that had been scrolled is given a second time, wholly or in part (${told.law.worst} px over ${told.law.landings} landings; more than ${NOTCH_TOL_PX}) — the leg can go red`, twice, JSON.stringify(told.law));
  const c2 = await heldOn('control (2) off', '(2) off', PAIR_UNTIL, PAIRF), c3 = await heldOn('control (2) twice', '(2) twice', PAIR_UNTIL, PAIRF);
  const red = (c) => c.slabs >= 1 && !c.law.ok;
  const pairScene = (c) => c.slabs >= 1 && !!c.after && c.after.landed === 1 && !!c.after.pair && typeof c.after.pair === 'object';
  check(`§4h CONTROL (2), the pair: ${pairScene(c2) && pairScene(c3) ? '' : 'PRECONDITION NOT MET (inside the held first notch a row wholly above the view grew 150 px on both pages: ' + JSON.stringify([c2.after?.pair, c3.after?.pair]) + ') — '}the settle watch blinded (no gapUp:settle: ${c2.settle.length === 0}, worst ${c2.law.worst} px) or answered beside the browser's anchoring (its answers ${JSON.stringify(c3.settle)}, worst ${c3.law.worst} px) — at least one misses a notch by more than ${NOTCH_TOL_PX} px (here: ${[red(c2) && 'blinded', red(c3) && 'twice'].filter(Boolean).join(' + ') || 'none'})`, pairScene(c2) && pairScene(c3) && c2.settle.length === 0 && c3.settle.length > 0 && (red(c2) || red(c3)), JSON.stringify({ off: c2.law, twice: c3.law, plant: [c2.after, c3.after] }));
  // MUST 1: A PERSON WITH ANOTHER FONT SIZE OR UI SCALE — the same first hold at a chat font size of 16 (the list's zoom 16/14)
  // and at a UI scale of 125 % (the body's zoom on a desktop): the watch's seed and its compare in one unit
  for (const [label, store] of [['at chat font 16', { termFontSize: '16' }], ['at UI scale 125 %', { 'vibespace.uiScale': '125' }]]) {
    const z = await firstHold(label, null, { store });
    // (1')'s named bound (r2395): a range's shortfall LARGER than the carried notch leaves its rest, as before the cure — read
    // from the landing's own traces (gapUp:reader's rest, wheelCarry's px + less), in layout px, times the zoom on screen
    const zt = z.zoom ? z.zoom[0] * z.zoom[1] : 1, rest = (z.reader[0] || [0, 0])[1] || 0, landed = (z.less[0] || [0, 0]), leftover = Math.max(0, rest - ((landed[0] || 0) + (landed[1] || 0))) * zt;
    const lawZ = !!z.law && !z.law.why && !z.law.lost && Math.abs(z.law.worst) <= NOTCH_TOL_PX && Math.abs(z.law.carried - leftover) <= NOTCH_TOL_PX;
    check(`§4h ${label.toUpperCase()} (the zooms ${JSON.stringify(z.zoom)}): a slab landed and every notch moved the card at the reading line exactly its own distance (${z.law.notch} px on screen; worst ${z.law.worst} px), the carried notches exactly once (${z.law.carried} px; the range's own leftover ${Math.round(leftover)} px)`, z.slabs >= 1 && lawZ && !!z.zoom && (z.zoom[0] !== 1 || z.zoom[1] !== 1), JSON.stringify({ zoom: z.zoom, law: z.law, rest, landed, leftover: Math.round(leftover) }));
  }
  // MUST 2 (a): search opens while the watch lives, tail runs folded above the reading line — each depth ONE page: «exactly once» = the
  // card at the reading line moves with the watch as it moves in the browser's own world on the same page (the runs pass's own restore
  // can move it in both: measured 314 px at one depth, the release's — never the watch's second answer: −4 337 px at the first cure).
  // A depth is read again (a fresh page) only when its scene did not hold, at most SEARCH_TRIES times, each miss named
  const SEARCH_TRIES = 3, scenes = [], tries = [];
  for (const tail of ['near1', 'near2', 'near3']) {
    let x = null, k = 0;
    while (k < SEARCH_TRIES) { k++; x = await searchScene(tail); if (x.ok) break; }
    scenes.push(x); tries.push(k);
  }
  const held = scenes.filter((x) => x && x.ok);
  const once = (x) => x.watch.open != null && x.browser.open != null && Math.abs(x.watch.open - x.browser.open) <= NOTCH_TOL_PX && x.watch.closed != null && x.browser.closed != null && Math.abs(x.watch.closed - x.browser.closed) <= NOTCH_TOL_PX;
  const missed = scenes.filter((x) => !x || !x.ok).map((x) => (x ? x.tail + ': ' + x.why : '?'));
  check(`§4h ONE AUTHORITY, SEARCH OPENS: ${missed.length ? 'PRECONDITION NOT MET at ' + missed.length + ' of ' + scenes.length + ' depths in ' + SEARCH_TRIES + ' tries (' + missed.join('; ') + ') — ' : ''}at ${held.length} of ${scenes.length} depths (tries ${tries.join(' / ')}) the scene held (the watch alive, the slab in the page, run headers folded above the reading line) and the card at the reading line moved with the watch exactly as in the browser's own world on the same page (open / closed — the watch: ${held.map((x) => x.watch.open + ' / ' + x.watch.closed).join(', ') || '-'}; the browser alone: ${held.map((x) => x.browser.open + ' / ' + x.browser.closed).join(', ') || '-'} px; ± ${NOTCH_TOL_PX})`, held.length === scenes.length && held.every(once), JSON.stringify(scenes));   // every depth it names (r4847 (2)): the scene made by construction holds at each, or the depth is a named failing line
  // B-3e8b's search unit (主开发 r3257): THE RUNS PASS's OWN PUT-BACK keeps the card at the reading line when search UNFOLDS
  // the runs above it and when it FOLDS them again — by distance, in both worlds (at 11f016e6c: 314 / 314 px one notch into
  // the tail, the same with the watch stopped: the search bar above the list shifted every row's offsetTop by its height,
  // so the pass anchored on a card already out of sight)
  const stays = (r) => r.open != null && Math.abs(r.open) <= NOTCH_TOL_PX && r.closed != null && Math.abs(r.closed) <= NOTCH_TOL_PX;
  const turns = held.flatMap((x) => [{ tail: x.tail, world: 'watch', ...x.watch }, { tail: x.tail, world: 'alone', ...x.browser }]);
  check(`§4h SEARCH OPENS AND CLOSES WITH RUNS FOLDED ABOVE THE READING LINE: the card at the reading line stays where it was — on open and on close, with the watch and in the browser's own world (${turns.length} turns: ${turns.map((r) => r.tail + (r.world === 'alone' ? '·alone' : '') + ' ' + r.open + ' / ' + r.closed).join(', ')} px; ± ${NOTCH_TOL_PX})`, turns.length >= 2 && turns.every(stays), JSON.stringify(turns));
  // (c): a carry in the task of a pending change, and its control (the watch's flush blinded for that carry)
  const ct = await firstHold('a carry with a pending change', null, { after: CARRY_SAME_TASK(false) }), cc = await firstHold('a carry with a pending change, control', null, { after: CARRY_SAME_TASK(true) });
  check(`§4h ONE AUTHORITY, A CARRY IN THE TASK OF A PENDING CHANGE: ${ct.after?.ok && cc.after?.ok ? '' : 'PRECONDITION NOT MET (' + (ct.after?.why || cc.after?.why || 'no page') + ') — '}a row above the reading line grew 150 px and a ${ct.after?.carry} px carry landed in the same task — the card at the reading line moved exactly the carry (${ct.after?.moved} px; ± ${NOTCH_TOL_PX}); CONTROL, the watch's flush blinded for that carry: it moved ${cc.after?.moved} px (the growth answered by no one)`, !!ct.after?.ok && Math.abs(ct.after.moved - ct.after.carry) <= NOTCH_TOL_PX && !!cc.after?.ok && Math.abs(cc.after.moved - cc.after.carry) > NOTCH_TOL_PX, JSON.stringify({ leg: ct.after, control: cc.after }));
  }
  // MUST 2 (b): a card above the reading line replaced by a newer, taller version of itself while the watch lives
  // B-3e8b's REMAINDER (主开发 r3822, measured by probe 8: the landing is exact; 267 ms later a runs rebuild put ITS anchor, the
  // topmost element, back, and the card being read moved by what the rebuild changed between them — 27 px on the box, 38 px on
  // the hosted runner, where the rebuild ran inside the first notch). THE LAW: while a slab settles above the reader, a runs
  // rebuild keeps THE CARD BEING READ still; outside a slab's life the older rule stands (a fold never moves a scrolled reader:
  // the topmost element keeps its place). THE RACE PLACED: the first notch is held until the slab has landed AND a runs rebuild
  // has run after it; three fresh pages; the control the same with the rebuild's anchor forced to the topmost element.
  if (!LONG) {   // THE SHORT ROW: the placed runs rebuilds, line 960's legs, the second mover, the zoom units
  const RAL = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, cardMoved: R.cardMoved ?? null, topMoved: R.topMoved ?? null, alive: !!R.alive, read: R.read ?? null, anchorIs: R.anchorIs ?? null } : null; })()';
  const placedHold = async (label, control, after = RAL) => {
    globalThis.__firstNotchUntil = RUNS_UNTIL;
    // 主开发 r14845 (a): the page that carries BOTH_RULES keeps its whole hold — its card() comes by the road of the card read before the
    // latest notch (a person's scroll recorded), never the landing's seed it reads before any scroll (chat-view-seek.js, card())
    try { return await firstHold(label, control ? 'runs placed, control' : 'runs placed', { after, cadence: 'shortHold', endAtWait: after !== BOTH_RULES }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const placed = [], placedCtl = [];
  for (let k = 1; k <= 3; k++) placed.push(await placedHold(`a runs rebuild inside the first notch, ${k} of 3`, false, k === 1 ? BOTH_RULES : RAL));
  placedCtl.push(await placedHold('a runs rebuild inside the first notch, control', true));
  const ralOf = (h) => (h.after && h.after.ral) || h.after || null;
  // the scene held: the slab landed, the header stood between the topmost element and the card, the rebuild ran while the watch lived
  const inScene = (h) => { const R = ralOf(h); return !!R && R.landed === 1 && R.step === 2 && R.alive && R.cardMoved != null && R.topMoved != null; };
  check(`§4h A RUNS REBUILD WHILE THE SLAB SETTLES KEEPS THE CARD BEING READ (主开发 r3822, placed: the first notch held until the slab landed; a 27 px run header between the topmost element and the card, then a real rebuild that takes it away; three fresh pages): ${placed.every(inScene) ? '' : 'PRECONDITION NOT MET (the scene on every page) — '}the card moved ${placed.map((h) => ralOf(h)?.cardMoved).join(' / ')} px, the topmost element ${placed.map((h) => ralOf(h)?.topMoved).join(' / ')} px (± ${NOTCH_TOL_PX}); the pass's anchor ${placed.map((h) => ralOf(h)?.anchorIs).join(' / ')}`,
    placed.every(inScene) && placed.every((h) => Math.abs(ralOf(h).cardMoved) <= NOTCH_TOL_PX && Math.abs(ralOf(h).topMoved - ralOf(h).cardMoved) > NOTCH_TOL_PX && ralOf(h).read === true && ralOf(h).anchorIs === 'card'), JSON.stringify(placed.map((h) => ralOf(h))));
  check(`§4h CONTROL: the rebuild keeps the topmost element (the cure blinded) ⇒ the card being read moves by what the rebuild took away between them (${ralOf(placedCtl[0])?.cardMoved} px; more than ${NOTCH_TOL_PX}; the pass's anchor ${ralOf(placedCtl[0])?.anchorIs}) — the leg can go red`,
    inScene(placedCtl[0]) && Math.abs(ralOf(placedCtl[0]).cardMoved) > NOTCH_TOL_PX && ralOf(placedCtl[0]).read === false, JSON.stringify(ralOf(placedCtl[0])));
  // BOTH RULES ON ONE PAGE (r3822 hold 2): the same placed rebuild inside the slab's life keeps the card being read; a moment after
  // the watch has ended it keeps the topmost element (the older rule, untouched)
  const both = placed[0] && placed[0].after && placed[0].after.both;
  check(`§4h BOTH RULES: ${both && both.ok ? '' : 'PRECONDITION NOT MET (' + ((both && both.why) || 'no scene') + ') — '}a rebuild inside the slab's life keeps the card being read (it moved ${both?.inside?.card} px, the topmost element ${both?.inside?.top} px; the pass's anchor the card: ${both?.inside?.read}); the same rebuild after the watch ended keeps the topmost element (it moved ${both?.after?.top} px, the card ${both?.after?.card} px; the card: ${both?.after?.read}; ± ${NOTCH_TOL_PX})`,
    !!both && both.ok && Math.abs(both.inside.card) <= NOTCH_TOL_PX && Math.abs(both.inside.top) > NOTCH_TOL_PX && Math.abs(both.after.top) <= NOTCH_TOL_PX && Math.abs(both.after.card) > NOTCH_TOL_PX
      && both.inside.read === true && both.after.read === false, JSON.stringify(both || null));   // r4397 (5): the pass's own anchor — the card inside, the topmost element after
  // THE RACE (r4332): a rebuild in the same frame as a notch's scroll, before the watch's frame records it — the card read before
  // the latest notch keeps its place (the watch reads the unrecorded move as its frame would)
  const RACE = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, bMoved: R.bMoved ?? null, alive: !!R.alive, read: R.read ?? null, anchorIs: R.anchorIs ?? null, aReadable: R.aReadable ?? null } : null; })()';
  const raceHold = async (label, control) => {
    globalThis.__firstNotchUntil = RACE_UNTIL;
    try { return await firstHold(label, control ? 'race placed, control' : 'race placed', { after: RACE, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const rc = await raceHold('a rebuild in the frame of a notch, before the watch records it', false), rcc = await raceHold('a rebuild in the frame of a notch, before the watch records it, control', true);
  const rcScene = (h) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.alive && h.after.bMoved != null;
  check(`§4h A RUNS REBUILD IN THE FRAME OF A NOTCH, BEFORE THE WATCH RECORDS IT (line 960's race, r4332): ${rcScene(rc) ? '' : 'PRECONDITION NOT MET (two scrolls up inside the watch, a header painted between the two candidate cards, the rebuild in the second scroll\'s task) — '}the card read before the latest notch keeps its place (it moved ${rc.after?.bMoved} px; ± ${NOTCH_TOL_PX}) — the pass's anchor that card (${rc.after?.anchorIs})`,
    rcScene(rc) && Math.abs(rc.after.bMoved) <= NOTCH_TOL_PX && rc.after.read === true && rc.after.anchorIs === 'B', JSON.stringify(rc.after));
  check(`§4h CONTROL: ${rcScene(rcc) && rcc.after.aReadable === true ? '' : 'PRECONDITION NOT MET (the card from before the previous notch still a card the rebuild reads: ' + rcc.after?.aReadable + ') — '}the rebuild handed the card from before the previous notch (the watch before this cure) ⇒ the card read before the latest notch moves by what the rebuild took away (${rcc.after?.bMoved} px; more than ${NOTCH_TOL_PX}; the pass's anchor ${rcc.after?.anchorIs}) — the leg can go red`,
    rcScene(rcc) && rcc.after.aReadable === true && Math.abs(rcc.after.bMoved) > NOTCH_TOL_PX && rcc.after.anchorIs === 'A', JSON.stringify(rcc.after));
  // LINE 960's FOLLOW (r4397 (1)): AT THE EDGE — the watch's card a sliver at the bottom (the release's rule), well in view (kept); the
  // control: any overlap (line 960 as taken) keeps the sliver and moves what the person reads at the top
  const EDGE = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, why: R.why || null, skip: !!R.skip, cardAt: R.cardAt ?? null, ch: R.ch ?? null, same: !!R.same, pushed: R.pushed ?? null, cardAtRebuild: R.cardAtRebuild ?? null, sameAtRebuild: !!R.sameAtRebuild, alive: !!R.alive, read: R.read ?? null, anchorIs: R.anchorIs ?? null, topMoved: R.topMoved ?? null, cardMoved: R.cardMoved ?? null } : null; })()';
  const edgeHold = async (label, kind, control) => {
    globalThis.__firstNotchUntil = EDGE_UNTIL(kind);
    try { return await firstHold(label, control ? 'edge placed, control' : 'edge placed', { after: EDGE, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const eS = await edgeHold('the watch card a sliver at the bottom edge, then a runs rebuild', 'sliver', false), eW = await edgeHold('the watch card well in view, then a runs rebuild', 'well', false), eC = await edgeHold('the watch card a sliver at the bottom edge, then a runs rebuild, control', 'sliver', true);
  const edgeScene = (h) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.alive && h.after.same && h.after.sameAtRebuild;
  // r10311 (the release 2.369.438's own run 48136949879, its first try: the control read step -1, the watch naming another card after
  // the burst — a scene the runner's timing kept from forming, counted a cross): a scene that did not form is a COUNTED named skip,
  // as the fling's (r9735) and §4h's other scenes say it — the burst left the card off its edge, the watch named another card, the
  // card left its place before the rebuild, or the held notch's bound ended after the slab landed; a slab that never landed stays red
  const edgeNotFormed = (h) => (edgeScene(h) ? null : h.after?.skip ? h.after.why || 'its driver gave up' : h.after && h.after.landed === 1 && h.after.step >= 0 && h.after.step < 3 ? `the held first notch's bound ended at step ${h.after.step} of 3, after the slab landed` : null);
  const edgeSkip = (h, name) => { const why = edgeNotFormed(h); if (why) console.log(`  ⊘ SKIP §4h ${name}: the scene did not form (${why}) — the leg LINE 960's FOLLOW AT THE EDGE is PARTIAL in this run`); return !!why; };
  const pre = (h, what) => (edgeScene(h) ? '' : `PRECONDITION NOT MET (${what}; ${h.after?.why || 'the card at ' + (h.after?.cardAt ?? '?') + ' px of ' + (h.after?.ch ?? '?')}; at the rebuild ${h.after?.cardAtRebuild ?? '?'} px, the watch's card ${h.after?.sameAtRebuild ? 'it' : 'another'}) — `);
  if (!edgeSkip(eS, 'THE CARD BEING READ, AT THE EDGE')) check(`§4h THE CARD BEING READ, AT THE EDGE (line 960's follow, r4397 (1)): ${pre(eS, 'the watch card a sliver at the bottom')}the watch's card showing ${eS.after?.ch != null && eS.after?.cardAtRebuild != null ? eS.after.ch - eS.after.cardAtRebuild : '?'} px at the bottom when the rebuild runs is not the one read: the rebuild keeps the topmost element (it moved ${eS.after?.topMoved} px; the pass's anchor ${eS.after?.anchorIs}; ± ${NOTCH_TOL_PX})`,
    edgeScene(eS) && Math.abs(eS.after.topMoved) <= NOTCH_TOL_PX && eS.after.read === false, JSON.stringify(eS.after));
  if (!edgeSkip(eW, '…AND WELL IN VIEW')) check(`§4h …AND WELL IN VIEW: ${pre(eW, 'the watch card at a quarter of the view')}the watch's card at ${eW.after?.cardAtRebuild} px of ${eW.after?.ch} when the rebuild runs is the one read: the rebuild keeps it (it moved ${eW.after?.cardMoved} px, the topmost element ${eW.after?.topMoved}; the pass's anchor ${eW.after?.anchorIs}; ± ${NOTCH_TOL_PX})`,
    edgeScene(eW) && Math.abs(eW.after.cardMoved) <= NOTCH_TOL_PX && Math.abs(eW.after.topMoved) > NOTCH_TOL_PX && eW.after.read === true && eW.after.anchorIs === 'card', JSON.stringify(eW.after));
  if (!edgeSkip(eC, 'CONTROL (any overlap counted)')) check(`§4h CONTROL: ${pre(eC, 'the watch card a sliver at the bottom')}any overlap counted (line 960 as taken) ⇒ the sliver (${eC.after?.ch != null && eC.after?.cardAtRebuild != null ? eC.after.ch - eC.after.cardAtRebuild : '?'} px showing) is kept and what the person reads at the top moves by what the rebuild took away (${eC.after?.topMoved} px; more than ${NOTCH_TOL_PX}; the pass's anchor ${eC.after?.anchorIs}) — the leg can go red`,
    edgeScene(eC) && Math.abs(eC.after.topMoved) > NOTCH_TOL_PX && eC.after.read === true, JSON.stringify(eC.after));
  // LINE 960's FOLLOW (r4397 (2)): ONE READER — the settle's own answer, in the task of a notch the frame has not recorded
  const LN = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, why: R.why || null, skip: !!R.skip, lines: R.lines || null, bMoved: R.bMoved ?? null, alive: !!R.alive } : null; })()';
  const lineHold = async (label, control, blind) => {
    globalThis.__firstNotchUntil = LINE_UNTIL;
    try { return await firstHold(label, blind || (control ? 'line placed, control' : 'line placed'), { after: LN, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const ln = await lineHold('the settle answers in the task of a notch, before the watch records it', false), lnc = await lineHold('the settle answers in the task of a notch, before the watch records it, control', true);
  const lnScene = (h) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.alive && h.after.bMoved != null;
  // a scene the leg's own reads say did not form (a row it could not take, an identity gone between the scrolls) is a NAMED SKIP, counted
  // by the gate's skip line, the leg PARTIAL in that run (主开发 r5098) — never a red for a scene that did not form, never a green
  const lnJudge = (h, name, text, ok) => {
    if (h.after?.skip) { console.log(`  ⊘ SKIP §4h ${name}: the scene did not form (${h.after.why}) — the leg ONE READER is PARTIAL in this run`); return; }
    check(`§4h ${name}: ${lnScene(h) ? '' : 'PRECONDITION NOT MET (' + (h.after?.why || 'two scrolls inside the watch, a row grown on each side of the line read before the second, the flush in its task') + ') — '}${text}`, lnScene(h) && ok(h.after), JSON.stringify(h.after));
  };
  lnJudge(ln, "ONE READER: THE SETTLE's ANSWER IN THE TASK OF A NOTCH, BEFORE THE WATCH RECORDS IT (line 960's follow, r4397 (2))", `the answer reads the line as the frame would record it: the row above it answered, the row below it not — the card read before the latest notch keeps its place (it moved ${ln.after?.bMoved} px; ± ${NOTCH_TOL_PX}; the lines ${JSON.stringify(ln.after?.lines)})`, (a) => Math.abs(a.bMoved) <= NOTCH_TOL_PX);
  lnJudge(lnc, 'CONTROL', `the answer handed the view's top as its line (the record's line once old) ⇒ the row above the line read before the notch goes unanswered and that card moves by it (${lnc.after?.bMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red`, (a) => Math.abs(a.bMoved) > NOTCH_TOL_PX);
  // THE RED COPY (主开发 r5223): the slab dropped by the product's own drop between the two scrolls — the leg reads RED by the watch's end,
  // never a skip (the rows are gone with the watch)
  const lnd = await lineHold('the settle answers in the task of a notch, the slab dropped between the scrolls (the red copy)', false, 'line placed, slab dropped');
  check(`§4h RED COPY: the slab dropped between the two scrolls ⇒ ONE READER reads RED by the watch's own end, not a skip (${lnd.after?.skip ? 'a SKIP: ' : ''}${lnd.after?.why})`,
    !!lnd.after && lnd.after.step === -1 && !lnd.after.skip && /the watch had ended before the second scroll \(its own end: gapDrop\)/.test(String(lnd.after.why)), JSON.stringify(lnd.after));
  // LINE 960's FOLLOW (r4397 (3)): a stamped write whose re-seed is still queued is recorded — the watch's card stays the landing's own
  const SP = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, why: R.why || null, same: R.same ?? null, wrote: R.wrote ?? null, alive: !!R.alive } : null; })()';
  const stampHold = async (label, control) => {
    globalThis.__firstNotchUntil = STAMP_UNTIL;
    try { return await firstHold(label, control ? 'stamp placed, control' : 'stamp placed', { after: SP, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const sp = await stampHold('a stamped write in the task of a runs pass, before its re-seed', false), spc = await stampHold('a stamped write in the task of a runs pass, before its re-seed, control', true);
  const spScene = (h) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.alive && h.after.wrote === -27;
  check(`§4h A STAMPED WRITE NOT YET RE-SEEDED IS RECORDED (line 960's follow, r4397 (3)): ${spScene(sp) ? '' : 'PRECONDITION NOT MET (' + (sp.after?.why || 'a 27 px stamped write inside the watch, before any scroll') + ') — '}the watch's card read in the write's own task is the one read before it (${sp.after?.same})`,
    spScene(sp) && sp.after.same === true, JSON.stringify(sp.after));
  check(`§4h CONTROL: the same 27 px unstamped (a person's move) ⇒ the card read then is another (${spc.after?.same === false ? 'another' : String(spc.after?.same)}) — the leg can tell them apart`,
    spScene(spc) && spc.after.same === false, JSON.stringify(spc.after));
  // LINE 960's MUST (r4273): a continuous scroll (one burst) carries the view a viewport and a half away from the watch's card; a runs
  // rebuild then keeps what the person looks at (the topmost element in view), never the off-screen card
  const FL = '(() => { const R = window.__ral; return R ? { landed: R.landed, natural: R.natural, step: R.step, travelled: R.travelled ?? null, cardBelow: R.cardBelow ?? null, scrolls: R.scrolls || 0, topMoved: R.topMoved ?? null, alive: !!R.alive, read: R.read ?? null, anchorIs: R.anchorIs ?? null, skip: !!R.skip, why: R.why ?? null } : null; })()';
  const flingHold = async (label, control) => {
    // r9735: held up to 8 s (the drag starts 1.5 s after the slab lands, then 30 steps, 150 ms of quiet and two 120 ms steps: the 4 s
    // default left a slow runner's late landing no room — the hosted run 47773300761's first try read «null px»), as the owed scenes are
    globalThis.__firstNotchUntil = FLING_UNTIL; globalThis.__firstNotchUntilMs = 8000;
    try { return await firstHold(label, control ? 'fling placed, control' : 'fling placed', { after: FL, cadence: 'shortHold', endAtWait: true }); } finally { globalThis.__firstNotchUntil = null; globalThis.__firstNotchUntilMs = null; }
  };
  const fl = await flingHold('a continuous scroll away from the card, then a runs rebuild', false), flc = await flingHold('a continuous scroll away from the card, then a runs rebuild, control', true);
  // the scene: the card OUT OF VIEW (below the view's bottom: more than a viewport from its top) when the rebuild runs — measured on
  // the kit, the drag travels ~520 px of its 1200 (the settle's own writes answer part of it), and the card sits ~460 px below the view
  const flScene = (h) => !!h.after && h.after.landed === 1 && h.after.step === 3 && h.after.alive && h.after.cardBelow > 0;
  // r9735 (the hosted run 47773300761's first try: the control read «null px» — its scene did not form, and it was counted a cross):
  // a scene the runner's timing kept from forming — the burst left the card in view, the watch had no card, or the held notch's bound
  // ended after the slab landed — is a COUNTED named skip, as §4h's other scenes say it (never a cross, never a silent green); a slab
  // that never landed inside the bound stays red (the product's)
  const flNotFormed = (h) => (flScene(h) ? null : h.after?.skip ? h.after.why : h.after && h.after.landed === 1 && h.after.step >= 0 && h.after.step < 3 ? `the held first notch's bound (8 s) ended at step ${h.after.step} of 3, after the slab landed` : null);
  const flWhy = flNotFormed(fl), flcWhy = flNotFormed(flc);
  if (flWhy) console.log(`  ⊘ SKIP §4h A CONTINUOUS SCROLL AWAY FROM THE WATCH's CARD: the scene did not form (${flWhy}) — the leg LINE 960's MUST is PARTIAL in this run`);
  else check(`§4h A CONTINUOUS SCROLL AWAY FROM THE WATCH's CARD, THEN A RUNS REBUILD (line 960's must, r4273): ${flScene(fl) ? '' : 'PRECONDITION NOT MET (inside the watch, one burst of ' + (fl.after?.scrolls ?? '?') + ' scroll events left the card out of view: ' + (fl.after?.cardBelow ?? '?') + ' px below it) — '}what the person looks at keeps its place: the topmost element moved ${fl.after?.topMoved} px (the view travelled ${fl.after?.travelled} px in ${fl.after?.scrolls} scroll events, the card ${fl.after?.cardBelow} px below the view; ± ${NOTCH_TOL_PX})`,
    flScene(fl) && Math.abs(fl.after.topMoved) <= NOTCH_TOL_PX && fl.after.read === false, JSON.stringify(fl.after));   // r4397 (5): the release's rule ran (the topmost element)
  if (flcWhy) console.log(`  ⊘ SKIP §4h CONTROL (the in-view test blinded): the scene did not form (${flcWhy}) — the leg LINE 960's MUST is PARTIAL in this run`);
  else check(`§4h CONTROL: the in-view test blinded (line 960 as taken: the off-screen card kept) ⇒ what the person looks at moves by what the rebuild took away (${flc.after?.topMoved} px; more than ${NOTCH_TOL_PX}) — the leg can go red`,
    flScene(flc) && Math.abs(flc.after.topMoved) > NOTCH_TOL_PX && flc.after.read === true, JSON.stringify(flc.after));
  // THE SECOND MOVER (主开发 r3898): a row between the viewport's top and the card being read grows inside the held first notch, before
  // any scroll — the watch answers it (its line is the landing reader card's until the first scroll); at the default size and at a
  // chat font of 16; the control (the watch started with no reader card: the viewport's top as its line) misses by the growth
  const GROWN = '(() => { const G = window.__grow; return G ? { landed: G.landed, row: G.row === "none" ? "none" : !!G.row, rowAt: G.rowAt ?? null } : null; })()';
  const growHold = async (label, control, store = null) => {
    globalThis.__firstNotchUntil = GROW_UNTIL;
    try { return await firstHold(label, control ? 'grow placed, control' : 'grow placed', { store, after: GROWN, cadence: 'shortHold' }); } finally { globalThis.__firstNotchUntil = null; }
  };
  const gr = [await growHold('a row grows between the top and the card inside the first notch', false), await growHold('a row grows between the top and the card inside the first notch, at chat font 16', false, { termFontSize: '16' })];
  const grc = await growHold('a row grows between the top and the card inside the first notch, control', true);
  const grew = (h) => !!h.after && h.after.landed === 1 && h.after.row === true && !!h.law && h.law.L === 0;
  check(`§4h A ROW BETWEEN THE TOP AND THE CARD GROWS BEFORE ANY SCROLL (主开发 r3898): ${gr.every(grew) ? '' : 'PRECONDITION NOT MET (the slab landed and a row between the viewport top and the card grew 209 px inside the held first notch, at both sizes) — '}the card at the reading line moved exactly one notch (carried ${gr.map((h) => h.law.carried).join(' / ')} px at the default size / font 16, the row ${gr.map((h) => h.after?.rowAt).join(' / ')} px below the top; ± ${NOTCH_TOL_PX})`,
    gr.every(grew) && gr.every((h) => h.law.ok), JSON.stringify(gr.map((h) => ({ law: h.law, after: h.after }))));
  check(`§4h CONTROL: the watch started with no reader card (its line the viewport top before any scroll) ⇒ the card misses by the row's growth (carried ${grc.law.carried} px; more than ${NOTCH_TOL_PX}) — the leg can go red`,
    grew(grc) && Math.abs(grc.law.carried ?? 0) > NOTCH_TOL_PX, JSON.stringify({ law: grc.law, after: grc.after }));
  // THE ZOOM UNITS (主开发 r5703 / r5808): at a chat font size of 16 and at a UI scale of 125 % and of 80 %, the corrections land
  // where they say on their FIRST painted frame — a jump, a search reveal (both repeated each frame: their end is printed), a reveal
  // across a nested box (its horizontal axis), the needs cards' kept reader (one write) — and two things drawn from a rect stand on
  // what they show: the search's flash on its hit, the minimap's strip beside the list; the view's door divides by the zoom the page
  // paints. A scene that did not form is a COUNTED named skip (the round's should on 97b232165: «PRECONDITION NOT MET» read red)
  for (const [label, store] of [['at chat font 16', { termFontSize: '16' }], ['at UI scale 125 %', { 'vibespace.uiScale': '125' }], ['at UI scale 80 %', { 'vibespace.uiScale': '80' }]]) {
    const z = await firstHold(`the zoom units ${label}`, null, { store, after: ZOOM_SCENE, cadence: 'shortHold' }), a = z.after || {};
    console.log(`  [the zoom units ${label}] ${JSON.stringify(a)}`);
    const L = label.toUpperCase(), zoomed = Number.isFinite(a.zoom) && Math.abs(a.zoom - 1) > 0.05;
    const leg = (name, why, text, cond) => {
      if (!zoomed || why) { console.log(`  ⊘ SKIP §4h THE ZOOM UNITS ${L}, ${name}: the scene did not form (${!zoomed ? 'the zoom read ' + a.zoom : why}) — the leg is PARTIAL in this run`); return; }
      check(`§4h THE ZOOM UNITS ${L} (zoom ${a.zoom}), ${name}: ${text}`, !!cond, JSON.stringify(a));
    };
    leg('A JUMP', a.jumpWhy || (Math.abs(a.jumpD) < 900 ? `the target only ${a.jumpD} px away` : ''), `its target ${a.jumpD} px from the middle lands there on its first painted frame (${a.jump1} px; its end ${a.jumpEnd} px; ± ${NOTCH_TOL_PX})`,
      Math.abs(a.jump1) <= NOTCH_TOL_PX && Math.abs(a.jumpEnd) <= NOTCH_TOL_PX);
    leg('A SEARCH REVEAL', a.revealWhy || (Math.abs(a.revealD) < 900 ? `the range only ${a.revealD} px away` : ''), `the range ${a.revealD} px from the middle lands there on its first painted frame (${a.reveal1} px; its end ${a.revealEnd} px; ± ${NOTCH_TOL_PX})`,
      Math.abs(a.reveal1) <= NOTCH_TOL_PX && Math.abs(a.revealEnd) <= NOTCH_TOL_PX);
    leg('THE SEARCH FLASH (r5808 D)', a.revealWhy || a.flashWhy || '', `on the reveal's first painted frame the overlay stands on its hit (its centre ${a.flashD} px from the hit's, ± 2; the hit inside it: ${a.flashFit})`,
      a.flashD <= 2 && a.flashFit === true);
    leg('A REVEAL ACROSS A NESTED BOX (r5808 A)', a.acrossWhy || '', `a hit ${a.acrossD} px past the box's painted right edge${a.acrossInLayout ? ' (inside its layout width: the release judged it in view)' : ''} stands inside the box on the first painted frame (${a.across1In}; ${a.across1} px from its middle) and at the end (${a.acrossEndIn}; ${a.acrossEnd} px; ± ${NOTCH_TOL_PX})`,
      a.across1In === true && a.acrossEndIn === true && Math.abs(a.across1) <= NOTCH_TOL_PX && Math.abs(a.acrossEnd) <= NOTCH_TOL_PX);
    leg('THE MINIMAP STRIP (r5808 D)', a.stripWhy || '', `the strip stands beside the list (its top ${a.stripTop} px from the list's, its height ${a.stripH} px from the list's ${a.listH} px; ± 1)`,
      Math.abs(a.stripTop) <= 1 && Math.abs(a.stripH) <= 1);
    leg('THE DOOR (r5808 B)', a.doorZ == null ? 'no door on this tree (the view has no _toListPx)' : '', `the view's door divides by the zoom the page paints (${a.doorZ}; the two inline zooms ${a.zoom}; the browser's own currentCSSZoom ${a.cssZ ?? 'not offered'}), and a counter-zoom calc() reads as the element's own zoom in its computed style (${a.calcOwn}, want ${a.calcWant})`,
      Math.abs(a.doorZ - a.zoom) <= 0.002 && (a.cssZ == null || Math.abs(a.cssZ - a.zoom) <= 0.002) && Math.abs(a.calcOwn - a.calcWant) <= 0.002);
    leg("THE NEEDS CARDS' KEPT READER (one write)", a.keepWhy || (a.keepD < 100 ? `the change above moved the reader line only ${a.keepD} px` : ''), `moved ${a.keepD} px by a change above it, the reader line stands where it was read (${a.keep1} px; ± ${NOTCH_TOL_PX})`,
      Math.abs(a.keep1) <= NOTCH_TOL_PX);
  }
  }
  if (LONG) {   // THE LONG ROW: a card replaced above the reading line
  const sw = await firstHold('a card above replaced', null, { after: SWAP_ABOVE });
  check(`§4h ONE AUTHORITY, A CARD REPLACED ABOVE THE READING LINE: the scene held (the watch alive ${sw.after?.alive}, the card ${sw.after?.grew} px taller) and the card at the reading line stayed (${sw.after?.moved} px; ± ${NOTCH_TOL_PX})`, !!sw.after?.ok && sw.after.alive && sw.after.grew >= 150 && Math.abs(sw.after.moved) <= NOTCH_TOL_PX, JSON.stringify(sw.after));
  }
}

// ── 4i. THE NOTCH AND THE LANDING, THE ORDER PLACED (主开发 r7518 (c) / r7523 — the 2.369.429 candidate's hosted proof, Node 22: the
// landing of the first hold carried ONE notch of the two sent before the page was quiet — its wheelCarry px 18 with less 282, 300 held
// where Node 24 held 600 — and the card moved one notch, not two: a person's wheel notch did nothing). THE SLAB's ANSWER IS HELD AT THE
// NETWORK (CDP Fetch at the Response stage: the hold IS the plant, the paused answer its witness), and the second notch is placed
// against the LANDING's FACT, never against the clock — (before) while the answer is held, the page's handler having taken it; (together)
// sent with the answer's release, one CDP batch; (after) at the landing's own fact (gapUp:done in the page's trace), before the page is
// quiet. THE LAW, every order: the card read before the first notch ends exactly two notches from where it was (± NOTCH_TOL_PX), once
// the page is quiet and the slab's rows have settled. Each scene prints the product's own trace of it (wheelTop, wheelCarry, gapUp).
// the two §4i sources built on the suite's READ_TOP and QUIET (defined in §4h's part): parsed before §4i's first scene
const BEFORE_SRC = `(async () => { ${READ_TOP} await paint(); const c = topCard(); window.__lnCard = c; return c ? { st: Math.round(list.scrollTop), off: Math.round(c.getBoundingClientRect().top - lt()) } : null; })()`;
const END_SRC = `(async () => { ${READ_TOP} await (${QUIET})(list); await paint(); const c = window.__lnCard; return c && c.isConnected ? { st: Math.round(list.scrollTop), off: Math.round(c.getBoundingClientRect().top - lt()) } : null; })()`;
parsePageSources({ BEFORE_SRC, END_SRC }, 'before §4i');
const landingOrder = async (order, { aimMs = null } = {}) => {
  if (!(await pageReady(PORT, 'landing order ' + order))) return { order, ok: false, why: 'no page' };
  await bootRestored('landing order ' + order);
  SLAB.on = true; SLAB.id = null; SLAB.paused = 0;
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*session-history-gap*', requestStage: 'Response' }] });
  const release = async () => { const id = SLAB.id; SLAB.id = null; if (id) await cdp('Fetch.continueRequest', { requestId: id }); return !!id; };
  try {
    const opened = await evaljs(OPEN_HUGE(SID3, CWD, 'huge test landing ' + order));
    if (!opened?.ok) return { order, ok: false, why: 'the page did not open' };
    quietSaid(`[landing ${order}] the open`, opened.quietMs); gatesSaid(`[landing ${order}] the open`, opened);
    await evaljs(JUMP_TOP_SRC); quietSaid(`[landing ${order}] the jump`, await evaljs(`(${VIEW_QUIET})(window.__v, window.__list, ${VIEW_QUIET_BOUND_MS})`));   // the registered tail's start: the gap above it (r9740 (1): the view's own quiet)
    const rect = opened.rect, NOTCH = CADENCE.hold.deltaY;
    const pt = (await evaljs(WHEEL_POINT_SOURCE('up', 2 * NOTCH))) || { x: Math.round(rect.x + rect.w / 2), y: Math.round(rect.y + rect.h / 2) };
    const mark = await evaljs(MARK_SRC);
    const ringOf = (tags) => evaljs(RING_OF(mark, tags));
    const count = async (tag) => (await ringOf(tag)).length;
    const before = await evaljs(BEFORE_SRC);
    if (!before) return { order, ok: false, why: 'no card at the reading line' };
    const wheel = () => cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -NOTCH });
    // THE EVIDENCE: every wheel event the page received, the scrollTop it found there and its PHASE against the landing's marks (a capture
    // listener, passive: it changes nothing), and the card's place sampled after the landing
    await evaljs(WHEEL_RECORD_SRC);
    await evaljs(PLANT_MARKS(order === 'Nc' || order === 'Pc', /^Pc?$/.test(order) ? { px: NOTCH, x: pt.x, y: pt.y } : null));   // the landing's marks from the first notch on — no hold (P, Pc: + the planted wheel)
    const waitFor = async (fn, ms) => { const t = Date.now() + ms; while (Date.now() < t) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
    await wheel();                                                                 // the first notch, at the top: the slab is asked
    const held = await waitFor(() => !!SLAB.id, 10000);                            // THE FACT: its answer is held at the network
    if (!held) return { order, ok: false, why: 'the slab was never asked (no answer held)', ring: await ringOf('wheelTop|gapUp|wheelCarry') };
    const took1 = await count('wheelTop');
    let placed = null, relT = null;
    if (order === 'M0') { await wheel(); placed = await waitFor(async () => (await count('wheelTop')) > took1, 4000); await release(); }   // while the answer is held
    else if (order === 'N' || order === 'Nc') {   // the natural order: the release and the wheel together, or the wheel AIMED at the write the attempt before measured
      relT = await evaljs(PAGE_NOW_SRC);
      if (aimMs == null) { const a = release(), b = wheel(); await Promise.all([a, b]); }
      else { const t = Date.now(); await release(); await sleep(Math.max(0, t + aimMs - Date.now())); await wheel(); }
      placed = true;
    }
    else if (order === 'P' || order === 'Pc') { await release(); placed = true; }   // the second wheel is the plant's, at the write
    else { await release(); placed = await waitFor(async () => (await count('gapUp:done')) > 0, 10000); await wheel(); }   // M3: at the landing's fact
    const landed = await waitFor(async () => (await count('gapUp:done')) > 0, 15000);
    const sampleAt = SAMPLE_AT(before.off);
    const samples = []; const tL = Date.now();
    for (const ms of [0, 50, 150, 400, 1000]) { await sleep(Math.max(0, tL + ms - Date.now())); samples.push([ms, await evaljs(sampleAt)]); }
    await sleep(Math.max(0, tL + CADENCE.hold.settle - Date.now()));
    const end = await evaljs(END_SRC);
    const ring = await ringOf('wheelTop|wheelCarry|wheelSelf|gapUp:reader|gapUp:done|gapUp:carry|gapUp:settle|wheelPending|userNav');
    const wheels = await evaljs(WHEELS_SRC), marks = await evaljs(PLANT_STATE_SRC);
    // the runs pass's own restores after the landing (the 27 px — its own unit, after this one): their moves of the list, taken out of
    // the notch's law and SAID beside it (a restore from F to T moves the read card by F − T)
    const runs = (await ringOf('runsRestore')).map((r) => ({ from: r.from, to: r.to, read: !!r.read }));
    const runsMove = runs.reduce((n, r) => n + (Number.isFinite(r.from) && Number.isFinite(r.to) ? r.from - r.to : 0), 0);
    const moved = end ? end.off - before.off : null;
    const o = { order, aimMs, relT, writeAfter: marks && marks.writeT != null && relT != null ? marks.writeT - relT : null, placed, landed, moved, noteMoved: moved == null ? null : moved - runsMove, runsMove, want: order === 'Nc' || order === 'Pc' ? NOTCH : 2 * NOTCH, phase: wheels[1] ? wheels[1].ph : null, planted: marks ? marks.planted : null, marks, self: ring.filter((r) => r.tag === 'wheelSelf').length, before, end, paused: SLAB.paused, wheels, samples, runs, ring: ring.slice(0, 20) };
    if (!end || placed !== true || !landed) o.why = `the scene did not run whole (placed ${placed}, landed ${landed}, end ${JSON.stringify(end)})`;
    console.log(`  [landing order ${order}] ${JSON.stringify(o)}`);
    return o;
  } finally {
    SLAB.on = false; if (SLAB.id) await release().catch(() => 0);
    await evaljs(UNPLANT_LANDING).catch(() => 0);
    await cdp('Fetch.disable');
  }
};
if (LONG) {   // THE LONG ROW (r9740 (2)): §4i
  console.log('§4i the notch and the landing (主开发 r7844, on the probe\'s table): the card read before the first notch ends exactly two notches from it, a row judged only when its moment FORMED (the second wheel\'s phase against the landing\'s own marks)');
  const ROWS = [
    ['M0', 'before-write', 'the second notch taken while the slab\'s answer was held — carried at the top'],
    ['M3', 'after-f2', 'the second notch at the landing\'s fact — read after its second frame, scrolled from the written place'],
    ['N', 'write..f1', 'the release and the second notch sent together — read after the landing\'s write, before its first frame (the window of the lost notch)'],
    ['Nc', 'write..f1', 'RED CONTROL, the same with the landing\'s mark cleared (the release\'s road): the notch read in the window is LOST'],
    ['P', 'write..f1', 'THE PLANTED WHEEL (a plant, said): the page dispatches the second notch in the landing\'s write task — read in the window on every machine, never scrolled by the browser'],
    ['Pc', 'write..f1', 'RED CONTROL of the plant, the landing\'s mark cleared: the planted notch is LOST'],
  ];
  // N and Nc: up to four attempts each (r7911), a fresh scene each; after the first, the wheel is AIMED at the write the attempt
  // before measured (the page's delay from the release to the landing's write, off its own marks), nudged by the phase it read
  const ATTEMPTS = 4;
  const run = async (order, want) => {
    if (!/^Nc?$/.test(order)) return landingOrder(order);
    let o = null, aim = null, nudge = 1;
    for (let k = 1; k <= ATTEMPTS; k++) {
      o = await landingOrder(order, { aimMs: aim });
      if (o.why || o.phase === want) { if (k > 1) o.attempt = k; return o; }
      console.log(`  · §4i (${order}) attempt ${k} of ${ATTEMPTS} NOT FORMED: the wheel read in «${o.phase}»${aim == null ? ' (sent with the release)' : ` (aimed ${aim} ms after the release)`}; the write came ${o.writeAfter} ms after the release`);
      if (o.phase === 'before-write') nudge += 3; else if (o.phase === 'f1..f2' || o.phase === 'after-f2') nudge -= 3;
      if (Number.isFinite(o.writeAfter)) aim = Math.max(0, o.writeAfter + nudge);
    }
    o.attempts = ATTEMPTS; return o;
  };
  for (const [order, want, words] of ROWS) {
    const o = await run(order, want);
    if (o.why) { check(`§4i THE NOTCH AND THE LANDING (${order}): ${words}`, false, o.why); continue; }
    if (o.phase !== want) { LN_COUNT.notFormed++; console.log(`  ⊘ SKIP §4i (${order}) NOT FORMED${o.attempts ? ` after ${o.attempts} attempts` : ''}: ${words} — the second wheel was read in the phase «${o.phase}», not «${want}» (the landing's marks ${JSON.stringify(o.marks)}); never a pass, never a red`); continue; }
    LN_COUNT.formed++;
    const runsSaid = o.runsMove ? `; the runs pass's own restore after the landing moved it ${o.runsMove} px more (the 27 px: its own unit, after this one)` : '';
    check(`§4i THE NOTCH AND THE LANDING (${order}), FORMED in «${want}»${o.attempt ? ` at attempt ${o.attempt}` : ''}: ${words} — the card read before the first notch moved ${o.noteMoved} px of the ${o.want} (± ${NOTCH_TOL_PX})${order === 'Nc' ? '' : '; no notch lost'}${o.self ? ` (the page scrolled the notch itself ${o.self} time(s))` : ''}${runsSaid}`,
      Math.abs(o.noteMoved - o.want) <= NOTCH_TOL_PX, JSON.stringify({ phase: o.phase, marks: o.marks, moved: o.moved, runs: o.runs, wheels: o.wheels, samples: o.samples, ring: o.ring }));
  }
}

// ── 4j. THE WHEEL HELD AT THE TOP WHILE AN OLDER PAGE IS ON ITS WAY, drawn from one read of the whole conversation AND page by page (E8 unit 8,
// 主开发 r9345 / r16750: the hosted run of the candidate .436 read it, drawn from the whole conversation, twice: five notches of 300 px sent before the first older page came moved
// the card being read 650 px, not 1500). WHY: the wheel's px are kept for the landing, but never more than one viewport of them, a bound
// made for the window's own pages; the range's first page takes longer than the slab the hub draws by itself, so more notches wait for it
// and the rest was dropped. THE LAW: an older page that lands by line gives back every px the wheel asked while it was on its way, up to
// CARRY_VIEWPORTS_WANT viewports; a longer hold stops there. TWO LAWS, EACH READ WHERE IT HOLDS (主开发 r17512 / r17517): (1) the wheel's px are judged IN THE
// LANDING'S OWN TASK, at the mark it writes when it has moved the list; (2) from there on the card at the view's top stays. One sum over both, read
// at the scene's end, was red at 1967 px of 1500 on the first test machine at each try and now and then on the hosted runner (2.369.458), though what is read stood still: the
// card read before the landing lies 1500 px down then, and two pictures over it, UNDER the line a person reads (the last row in the view, +209 px, and the
// first below it, +258 px), took their height 20 to 45 ms after the landing. Was a picture in the browser's memory already, it had its height at the landing and the sum was
// right. Such rows are printed by name and judge nothing here (a place kept for a picture before it is there: row B-f15b). The answer is HELD at the network (as §4i's), so the count of notches that
// wait for it is placed, never raced; one hold more runs with nothing held, for the time a page takes. The page-by-page scenes are
// placed (r17789: no setting chooses): while such a scene runs the walk's lane has no page for this conversation (scripts/lib/held-walk.mjs), and the others begin once the walk is home (主开发 r18016)
const CARRY_VIEWPORTS_WANT = 4;
const GAP_ANSWERS = `(() => { if (window.__gapAnswers) return; window.__gapAnswers = []; const f0 = window.fetch; window.fetch = function (...a) { const t0 = performance.now(), p = f0.apply(this, a); try { const u = String((a[0] && a[0].url) || a[0]); if (/session-history-gap/.test(u) && /[?&](endLine|before)=/.test(u)) p.then((r) => r.clone().json()).then((d) => window.__gapAnswers.push({ cards: d.cards || null, refused: d.refused || d.anchor || null, n: (d.messages || []).length, ms: Math.round(performance.now() - t0) })).catch(() => 0); } catch {} return p; }; })()`;
// WHAT STANDS ON THE SCREEN STAYS (the reading of this unit): the landing gave back more than the view's height, so the card read before it lies
// under the view. A row between the two that takes its height later (a picture, a block of code), seen by no one, moves nothing on the screen.
// GROW_PX are added to such a row; the control answers for the line of that card, as the settle watch did when it was seeded with it
const GROW_PX = 258;
const GROW_BELOW = (control) => `(async () => { ${READ_TOP}
  const g = window.__v._gapSettle, card = window.__lnCard; await paint();
  const top0 = topCard(), foot = list.scrollTop + list.clientHeight, old = card && card.isConnected ? card.offsetTop : null;
  if (!g || !top0 || old == null) return { why: !g ? 'the settle watch had ended before the row grew' : 'no card to read' };
  // a card, never a run's head: steps of an older page stand folded, a head is a line of text whose box lets nothing grow in it, and a rebuild makes it anew
  let row = null; for (const el of list.children) if (el.classList.contains('chat-msg') && el !== top0 && el.offsetHeight > 0 && el.offsetTop > foot && el.offsetTop + el.offsetHeight < old) { row = el; break; }
  if (!row) return { why: 'no row between the view and the card read before the landing' };
  const line = Math.round(g.line() - list.scrollTop); ${control ? 'g.line = () => old;' : ''}
  const at = () => top0.getBoundingClientRect().top - lt(), at0 = at(), h0 = row.offsetHeight, pad = document.createElement('div'); pad.style.height = '${GROW_PX}px'; row.appendChild(pad);
  await paint(); await paint(); await paint();
  return { moved: Math.round(at() - at0), grew: row.offsetHeight - h0, line, under: Math.round(old - foot), alive: !!window.__v._gapSettle }; })()`;
/** what the landing left, read in its own task: how far the card read before it stands from the view's top, the card at the view's top, each row's height and place */
const LANDING_SRC = `(() => { ${READ_TOP}
  const v = window.__v, card = window.__lnCard, L = window.__landing = { off: null }, trace = v._trace, y = (el) => Math.round(el.getBoundingClientRect().top - lt());
  v._trace = function (tag, ...rest) { const r = trace.call(this, tag, ...rest);
    if (tag === 'gapUp:done' && L.off == null && card && card.isConnected) { L.off = y(card); L.el = topCard(); L.top = L.el ? y(L.el) : null; L.rows = [...list.children].filter((el) => !el._isSeekSentinel && el.offsetHeight > 0).map((el) => [el, el.offsetHeight, y(el)]); }
    return r; };
  return true; })()`;
/** …and at the scene's end: the way the card at the view's top went since, and the rows that took another height meanwhile, with their place at the landing */
const LANDED_SRC = `(() => { ${READ_TOP}
  const L = window.__landing, y = (el) => Math.round(el.getBoundingClientRect().top - lt()); if (!L || L.off == null) return null;
  const grew = L.rows.filter(([el, h]) => el.isConnected && el.offsetHeight > 0 && el.offsetHeight !== h).map(([el, h, at]) => ({ by: el.offsetHeight - h, at, foot: at + h, line: at + h <= 0 ? 'over' : 'under', what: (el.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 24) }));
  return { off: L.off, stayed: L.el && L.el.isConnected && L.el.offsetHeight > 0 ? y(L.el) - L.top : null, grew }; })()`;
// THE SECOND LAW, PLACED: a row OVER the view takes OVER_PX of height while the landing settles; the card at the view's top stays. The control: a watch that
// answers for no row (its line above every one of them), put back afterwards
const OVER_PX = 209;
const GROW_OVER = (control) => `(async () => { ${READ_TOP}
  const g = window.__v._gapSettle; await paint(); const top0 = topCard();
  if (!g || !top0) return { why: !g ? 'the settle watch had ended before the row grew' : 'no card at the top of the view' };
  let row = null; for (const el of list.children) { if (el === top0) break; if (el.classList.contains('chat-msg') && el.offsetHeight > 0 && el.offsetTop + el.offsetHeight <= list.scrollTop) row = el; }
  if (!row) return { why: 'no row over the view' };
  const at = () => top0.getBoundingClientRect().top - lt(), at0 = at(), h0 = row.offsetHeight, line = g.line, pad = document.createElement('div'); pad.style.height = '${OVER_PX}px'; ${control ? 'g.line = () => -1e9;' : ''}
  row.appendChild(pad); await paint(); await paint(); await paint(); g.line = line;
  return { moved: Math.round(at() - at0), grew: row.offsetHeight - h0, alive: !!window.__v._gapSettle }; })()`;
/** the first law's control: a landing that keeps back what is past one view, as every landing did before this unit */
const KEEPS_BACK = `(() => { const v = window.__v, apply = v._applyWheelCarry; v._applyWheelCarry = function (...a) { this._wheelCarry = Math.min(this._wheelCarry || 0, this._messageList.clientHeight); return apply.apply(this, a); }; return true; })()`;
parsePageSources({ GAP_ANSWERS, GROW_BELOW: GROW_BELOW(false), GROW_BELOW_control: GROW_BELOW(true), LANDING_SRC, LANDED_SRC, GROW_OVER: GROW_OVER(false), GROW_OVER_control: GROW_OVER(true), KEEPS_BACK }, 'before §4j');
/** `notches` of the hold's own cadence sent at the top, the first older page's answer held until the page took them all (`held`), or not held */
const heldAtTop = async (label, { whole, notches, held = true, blind = null, grow = false }) => {
  const l0 = WALK.lines().length, aloneOf = () => WALK.lines().slice(l0).filter((x) => x.alone).length;
  WALK.alone(!whole);
  if (!(await pageReady(PORT, 'held at the top, ' + label))) return { label, why: 'no page' };
  await bootRestored('held at the top, ' + label);
  await evaljs(GAP_ANSWERS);
  SLAB.on = held; SLAB.id = null; SLAB.paused = 0;
  if (held) await cdp('Fetch.enable', { patterns: [{ urlPattern: '*session-history-gap*', requestStage: 'Response' }] });
  const release = async () => { const id = SLAB.id; SLAB.id = null; if (id) await cdp('Fetch.continueRequest', { requestId: id }); return !!id; };
  try {
    const opened = await evaljs(OPEN_HUGE(SID3, CWD, 'huge test held ' + label));
    if (!opened?.ok) return { label, why: 'the page did not open' };
    const walk = whole ? await WALK.walked(l0) : null;
    if (whole && !walk) return { label, why: `the read of the whole conversation did not come home (${JSON.stringify(WALK.lines().slice(l0))})` };
    quietSaid(`[held ${label}] the open`, opened.quietMs); gatesSaid(`[held ${label}] the open`, opened);
    await evaljs(JUMP_TOP_SRC); quietSaid(`[held ${label}] the jump`, await evaljs(`(${VIEW_QUIET})(window.__v, window.__list, ${VIEW_QUIET_BOUND_MS})`));
    if (blind) await evaljs(blind);
    const rect = opened.rect, NOTCH = CADENCE.hold.deltaY;
    const pt = (await evaljs(WHEEL_POINT_SOURCE('up', notches * NOTCH))) || { x: Math.round(rect.x + rect.w / 2), y: Math.round(rect.y + rect.h / 2) };
    const mark = await evaljs(MARK_SRC), ringOf = (tags) => evaljs(RING_OF(mark, tags)), count = async (tag) => (await ringOf(tag)).length;
    const before = await evaljs(BEFORE_SRC);
    if (!before) return { label, why: 'no card at the reading line' };
    await evaljs(LANDING_SRC);
    const waitFor = async (fn, ms) => { const t = Date.now() + ms; while (Date.now() < t) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
    const room = await evaljs('Math.round(window.__list.scrollTop)');
    for (let i = 0; i < notches; i++) {
      const took = held ? await count('wheelTop') : 0;
      await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -NOTCH });
      if (!held) { await sleep(CADENCE.hold.gap); continue; }
      if (!(await waitFor(async () => (await count('wheelTop')) > took, 4000))) return { label, why: `the page did not take notch ${i + 1} at the top`, ring: await ringOf('wheelTop|gapUp|wheelCarry|gapSkip') };
    }
    const first = held ? await waitFor(() => !!SLAB.id, 10000) : true, url = SLAB.url;
    if (!first) return { label, why: 'the older page was never asked (no answer held)', ring: await ringOf('wheelTop|gapUp|wheelCarry|gapSkip') };
    const landedBefore = await count('gapUp:done');
    if (held) await release();
    const landed = await waitFor(async () => (await count('gapUp:done')) > 0, 15000);
    await sleep(CADENCE.hold.settle);
    const end = await evaljs(END_SRC), land = await evaljs(LANDED_SRC);
    const ring = await ringOf('wheelTop|wheelCarry|wheelSelf|gapUp:reader|gapUp:done|gapUp:settle|atUp|gapSkip');
    const runsMove = (await ringOf('runsRestore')).reduce((n, r) => n + (Number.isFinite(r.from) && Number.isFinite(r.to) ? r.from - r.to : 0), 0);
    const o = { label, whole, notches, asked: notches * NOTCH, ch: opened.ch, room, page: held ? (/[?&]endLine=\d+/.exec(url || '') || [null])[0] : null, landedBefore, landed, gave: land ? land.off - before.off : null, stayed: land ? land.stayed : null, grew: land ? land.grew : null, moved: end ? end.off - before.off - runsMove : null, runsMove,
      waited: ring.filter((e) => e.tag === 'wheelTop').length, carried: ring.filter((e) => e.tag === 'wheelCarry').map((e) => e.px), answers: await evaljs('window.__gapAnswers || []'), walk, alone: aloneOf() };
    if (!end || !landed || !land) o.why = `the scene did not run whole (landed ${landed}, at the landing ${JSON.stringify(land)}, end ${JSON.stringify(end)})`;
    if (grow) o.over = [await evaljs(GROW_OVER(false)), await evaljs(GROW_OVER(true))];
    if (grow) o.grow = [await evaljs(GROW_BELOW(false)), await evaljs(GROW_BELOW(true))];
    console.log(`  [held at the top, ${label}] ${JSON.stringify(o)}`);
    return { ...o, ring };
  } finally {
    SLAB.on = false; if (SLAB.id) await release().catch(() => 0);
    if (held) await cdp('Fetch.disable');
  }
};
if (!LONG) {   // THE SHORT ROW
  console.log(`§4j the wheel held at the top while an older page is on its way: every px asked is given back at its landing, up to ${CARRY_VIEWPORTS_WANT} viewports, with the older pages drawn from one read of the whole conversation and page by page`);
  try {
    // each page of the two kinds is so BY CONSTRUCTION (主开发 r16875 (S4), r18016; scripts/lib/held-walk.mjs): the scene waits for the read of the whole conversation, or its lane has no page. Hoped for,
    // it failed test-ax-budget ④f on a slow hosted runner. A scene that did not form is red by the pages' own words
    const held = WALK.lines().find((x) => x.ready) || null, broke = WALK.lines().find((x) => x.failed) || null;
    if (!held) console.log(`  §4j the suite's preload ${broke ? `failed: ${broke.failed}` : 'wrote no line'}`);
    const off = await heldAtTop('page by page, five notches', { whole: false, notches: 5 }), free = await heldAtTop('from the whole conversation, nothing held', { whole: true, notches: 5, held: false });
    const on = await heldAtTop('from the whole conversation, five notches', { whole: true, notches: 5, grow: true }), long = await heldAtTop('from the whole conversation, twelve notches', { whole: true, notches: 12 });
    const kept = await heldAtTop('page by page, five notches, a landing that keeps back a part', { whole: false, notches: 5, blind: KEEPS_BACK });
    const lawOf = (o) => { const want = Math.min(o.asked - (o.room || 0), CARRY_VIEWPORTS_WANT * (o.ch || 0)) + (o.room || 0); return { want, ok: !o.why && Math.abs(o.gave - want) <= NOTCH_TOL_PX }; };
    const rowsOf = (o) => (o.grew || []).map((g) => `${g.by > 0 ? '+' : ''}${g.by} px ${g.line} the line, ${g.at} to ${g.foot} of the view's ${o.ch} («${g.what}»)`).join(' · ') || 'none';
    check(`§4j THE PREMISE: each scene of the two kinds is what it says (the read of the whole conversation home: ${[on, long].map((o) => (o.walk ? `after ${o.walk.ms} ms` : 'not reached')).join(' · ')}; asks its lane had no page for: ${off.alone}, ${kept.alone}; anything else is a scene NOT FORMED, no word on the wheel), and the hub says for each older page how it was drawn (${JSON.stringify([off, on, long].map((o) => (o.answers || [])[0] || null))}); nothing landed before the notches were in`,
      !off.why && !on.why && !long.why && !!held && off.alone > 0 && kept.alone > 0 && [off, kept].every((o) => o.answers[0]?.cards === 'lane') && [on, long].every((o) => o.answers[0]?.cards === 'range') && [off, on, long].every((o) => o.landedBefore === 0), JSON.stringify([off, on, long, kept].map((o) => ({ why: o.why, page: o.page, alone: o.alone, answers: o.answers, landedBefore: o.landedBefore }))));
    for (const o of [off, on]) check(`§4j ${o.label} (${o.asked} px) sent before the older page came: its landing moved the card being read ${o.gave} px of the ${lawOf(o).want} (± ${NOTCH_TOL_PX}); no px of the wheel is lost`, lawOf(o).ok, JSON.stringify(o));
    check(`§4j ${long.label} (${long.asked} px): the landing gives back ${CARRY_VIEWPORTS_WANT} viewports and no more — ${long.gave} px of the ${lawOf(long).want} (± ${NOTCH_TOL_PX})`, lawOf(long).ok, JSON.stringify(long));
    check(`§4j CONTROL (a landing that keeps back what is past one view, as before this unit): the same five notches move that card ${kept.gave} px, and the leg says so`, !kept.why && !lawOf(kept).ok && Math.abs(kept.gave - kept.ch) <= NOTCH_TOL_PX, JSON.stringify(kept));
    check(`§4j from its landing on the card at the view's top stays where it is, whatever takes its height meanwhile: ${[off, on, long].map((o) => `${o.stayed} px`).join(', ')} (± ${NOTCH_TOL_PX})`, [off, on, long].every((o) => !o.why && o.stayed != null && Math.abs(o.stayed) <= NOTCH_TOL_PX), JSON.stringify([off, on, long].map((o) => ({ label: o.label, stayed: o.stayed, grew: o.grew, why: o.why }))));
    for (const o of [off, on, long]) console.log(`  §4j ${o.label}: rows that took another height after the landing (a report, no verdict): ${rowsOf(o)}; the card read before stood ${o.moved} px down at the end`);
    const [held1, loose] = on.over || [{ why: 'not reached' }, { why: 'not reached' }];
    check(`§4j a row OVER the view grows ${held1.grew} px while the landing settles: the card at the view's top moves ${held1.moved} px`, !held1.why && held1.grew === OVER_PX && held1.alive && Math.abs(held1.moved) <= NOTCH_TOL_PX, JSON.stringify(held1));
    check(`§4j CONTROL (a watch that answers for no row): the same growth moves what is read ${loose.moved} px`, !loose.why && loose.grew === OVER_PX && Math.abs(loose.moved - OVER_PX) <= NOTCH_TOL_PX, JSON.stringify(loose));
    const [still, line] = on.grow || [{ why: 'not reached' }, { why: 'not reached' }];
    check(`§4j after a landing of more than the view's height, a row UNDER the view (the card read before lies ${still.under} px below its foot) grows ${still.grew} px: the card at the top of the view moves ${still.moved} px`, !still.why && still.under > 0 && still.grew === GROW_PX && still.alive && Math.abs(still.moved) <= NOTCH_TOL_PX, JSON.stringify(still));
    check(`§4j CONTROL (the settle watch answers for the line of the card read before): the same growth moves what is on the screen ${line.moved} px`, !line.why && line.grew === GROW_PX && Math.abs(line.moved + GROW_PX) <= NOTCH_TOL_PX, JSON.stringify(line));
    // a report beside the legs, no verdict (主开发 r16875 (S4)): how many notches come before the page is the machine's own speed
    console.log(`  §4j ${free.label}${free.why ? ` (${free.why})` : ''}: ${free.waited} of its notches came before the page (its answer took ${(free.answers || [])[0]?.ms} ms, «${(free.answers || [])[0]?.cards}»), and the card moved ${free.moved} px of the ${free.asked}`);
  } finally { WALK.alone(false); }
}

// ── THE REAL HOME IS UNTOUCHED (test-chat-paging §5's rule, carried with the move): not "no new entry at all" — this box runs
// many real sessions concurrently and a genuine project dir may appear mid-run. What must be impossible is a FIXTURE entry.
// src/fixture-guard.js owns the predicate; the sweep suite runs the same one over the whole dir.
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name))
    .map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new entr${added.length === 1 ? 'y' : 'ies'} from concurrent real sessions, 0 of them fixtures)`,
    lit.offenders.length === 0, JSON.stringify(lit.offenders.slice(0, 3)));
  check('…and this suite\'s OWN project dir is not among them (it lives under the isolated home)',
    !after.some((d) => d.name === path.basename(PROJ)), path.basename(PROJ));
  check('the fixture really was written (the isolation did not just skip the work)',
    fs.existsSync(path.join(PROJ, `${SID3}.jsonl`)) && fs.statSync(path.join(PROJ, `${SID3}.jsonl`)).size > 30e6,
    path.join(PROJ, `${SID3}.jsonl`));
}

ws.close();
const ROW_WORDS = LONG ? `the long row; §4i formed ${LN_COUNT.formed}, not formed ${LN_COUNT.notFormed}` : 'the short row; §4i is the long row\'s';
console.log(failed === 0 ? `ALL PASS (${passed}; ${ROW_WORDS})` : `${failed} FAILED (${ROW_WORDS})`);
process.exit(failed ? 1 : 0);
