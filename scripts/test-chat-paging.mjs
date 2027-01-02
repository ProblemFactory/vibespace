#!/usr/bin/env node
// Chat virtual-scroll paging stability (2026-07-30 user report: "翻页过程中会
// 往上跳一大截，往回翻也会意外跳跃"). Drives a REAL view-only ChatView over a
// synthetic 700-record transcript (with foldable Bash runs, so run-collapse is
// active) in a throwaway worktree server + headless chrome, pages UP then DOWN
// in discrete steps, and measures viewport displacement a user would perceive
// as a jump: (a) the anchor element shifting inside the viewport between our
// scripted steps, (b) scrollTop moving away from where the script put it.
// §4i (E1, 主开发 r7068 / r7081 / r7403 (1)): the seam's causes PICTURED — a failed older page and a failed probe, each its
// cause's own sentence with Retry (never «No earlier messages»), en + zh, desktop 1280 and phone 390 (VS_UI_SHOTS_DIR/history-seam).
// Run: node scripts/test-chat-paging.mjs
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, stillPresser, endRootedProcesses } from './scratch.mjs';
import { writeHugeTranscript } from './huge-transcript-fixture.mjs';
import { judgeGesture, formatGesture, SNAP_SOURCE, RING_SINCE_SOURCE, WHEEL_POINT_SOURCE, JUMP_SLACK_VIEWPORTS, DELIVERY_MIN_FRACTION, PAGE_UP_BAND_PX, historyAbove } from './paging-gesture-rules.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldWalk } from './lib/held-walk.mjs';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p) — §4i's waits
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the starts' own temp folder
import { zhSays, zhLike } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-chat-paging'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const { fixtureLitter } = require('../src/fixture-guard.js');

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const [PORT, CDP_PORT] = await freePorts(2); // per-process (scripts/scratch.mjs) — fixed ports collided across concurrent gates
const wt = scratch('chatpage-smoke');
const CWD = scratch('chatpage-test');
const SID = fixtureSid('1');
const SID2 = fixtureSid('2'); // the FOLD-DOMINATED transcript (inc-mub8xwrb-z57x)
const SID3 = fixtureSid('3'); // the HUGE COMPACT-MODE transcript (inc-mubvu3a4-x8sb) — §1c
// ISOLATED $HOME (2026-09-09). This suite used to write its 42 MB synthetic
// transcript into the developer's REAL ~/.claude/projects, because the server
// it spawns inherited HOME and can only discover what lives under its own
// home. The machine's PRODUCTION instance polls that directory every 5 s: the
// fixture was listed as a stopped "conversation" and its FABRICATED usage
// blocks were ingested into the permanent ledger (measured 2026-09-09: 70,533
// rows for THIS session id, of the instance's 79,533 fabricated rows, claiming
// Fable tokens nobody ever spent). The server
// gets its own home, the fixture goes there, and the census at the end proves
// the real one was untouched.
const fakeHome = scratchHome('chatpage-home', fs);
const PROJ = path.join(fakeHome, '.claude', 'projects', CWD.replace(/[/._]/g, '-'));
const REAL_PROJECTS = path.join(os.homedir(), '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
let failed = 0;
const skipped = [];   // 主开发 r10747 (5): a leg not formed is COUNTED and named in the closing line, never a silent green
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── 1. synthetic transcript: text turns + LONG texts + foldable Bash runs ──
{
  const lines = [];
  let t = Date.now() - 7 * 86400e3;
  const ts = () => new Date((t += 30e3)).toISOString();
  let n = 0;
  const push = (o) => { lines.push(JSON.stringify(o)); };
  // 900 turns with fat tool outputs → ~40MB file: crosses the 32MB
  // registered-tail threshold, so paging up exercises the GAP-SEEK path
  // (slab loads + _trimGapDom) exactly like the huge real-world sessions
  // the report came from.
  const FAT = 'a fat line of tool output that adds real rendered height 0123456789\n';
  for (let turn = 0; turn < 900; turn++) {
    push({ type: 'user', message: { role: 'user', content: `question ${turn}: please do the thing and explain` }, uuid: `u-${n++}`, timestamp: ts() });
    // assistant text of varying length (height variance is what stresses the
    // content-visibility estimates)
    const long = 'line of explanatory prose that wraps around and adds height\n'.repeat(3 + (turn % 9) * 4);
    push({ type: 'assistant', message: { id: `msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `answer ${turn}:\n${long}` }], usage: { input_tokens: 10, output_tokens: 50 } }, uuid: `a-${n++}`, timestamp: ts() });
    // a run of 4 Bash tool calls (foldable by run-collapse)
    for (let b = 0; b < 4; b++) {
      const tid = `toolu_${turn}_${b}`;
      push({ type: 'assistant', message: { id: `msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: `echo step ${turn}.${b}` } }], usage: {} }, uuid: `tu-${n++}`, timestamp: ts() });
      // vary result size wildly (16 lines … 300 lines): estimate-vs-real
      // height skew under content-visibility is the stress being tested
      push({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: `output ${turn}.${b}\n` + FAT.repeat(16 + ((turn + b) % 5) * 70) }] }, uuid: `tr-${n++}`, timestamp: ts() });
    }
    push({ type: 'assistant', message: { id: `msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `turn ${turn} done.` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `af-${n++}`, timestamp: ts() });
  }
  fs.mkdirSync(PROJ, { recursive: true });
  fs.mkdirSync(CWD, { recursive: true });
  fs.writeFileSync(path.join(PROJ, `${SID}.jsonl`), lines.join('\n') + '\n');
  console.log(`  transcript: ${lines.length} records`);
}

// ── 1b. FOLD-DOMINATED transcript (inc-mub8xwrb-z57x, 2.369.129): 1500 consecutive
// Bash pairs with no text between — the shape of a long agent session, which the
// semantic fold renders as a couple of run headers per hundreds of records.
{
  const lines = [];
  let t = Date.now() - 6 * 86400e3;
  const ts = () => new Date((t += 20e3)).toISOString();
  let n = 0;
  const push = (o) => { lines.push(JSON.stringify(o)); };
  push({ type: 'user', message: { role: 'user', content: 'run the whole migration and report' }, uuid: `f-u-${n++}`, timestamp: ts() });
  for (let i = 0; i < 1500; i++) {
    const tid = `toolu_fold_${i}`;
    push({ type: 'assistant', message: { id: `fmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: `echo step ${i}` } }], usage: {} }, uuid: `f-a-${n++}`, timestamp: ts() });
    push({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: `ok ${i}\n` }] }, uuid: `f-r-${n++}`, timestamp: ts() });
    // a one-line status between batches, as real agent sessions have — the fold
    // closes a run at it, so a slab of 40 pairs renders as ONE header + ONE line
    if (i % 40 === 39) push({ type: 'assistant', message: { id: `fmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `batch ${(i + 1) / 40} done.` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `f-t-${n++}`, timestamp: ts() });
  }
  push({ type: 'assistant', message: { id: `fmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'migration done.' }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `f-af-${n++}`, timestamp: ts() });
  fs.writeFileSync(path.join(PROJ, `${SID2}.jsonl`), lines.join('\n') + '\n');
  console.log(`  fold transcript: ${lines.length} records`);
}

// ── 1c. THE HUGE COMPACT-MODE SESSION (inc-mubvu3a4-x8sb, 2026-09-21): the synthetic
// transcript with the SHAPE of the owner's 976 MB / 266,270-line conversation. The
// generator and its shape essay live in scripts/huge-transcript-fixture.mjs — ONE
// implementation, shared with scripts/test-ax-budget.mjs (the accessibility-tree
// measurement leg counts nodes on EXACTLY the shape this suite pages).
const HUGE_TARGET_BYTES = Number(process.env.VS_HUGE_FIXTURE_MB || 48) * 1048576;
{
  const h = await writeHugeTranscript({ file: path.join(PROJ, `${SID3}.jsonl`), sid: SID3, cwd: CWD, targetBytes: HUGE_TARGET_BYTES });
  console.log(`  huge fixture: ${h.lines} lines, ${h.turns} turns, ${h.images} images, ${(h.bytes / 1048576).toFixed(1)} MB (${h.kbPerLine.toFixed(2)} KB/line) in ${h.ms} ms`);
}

// ── 2. throwaway server + chrome ──
try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) {
  execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
}
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });
// UNMINIFIED bundle for the worktree: scrollTop-write stacks must carry real
// function names so each jump can be attributed to its exact call site. Its METAFILE (the build's own list of inputs and outputs) is the
// fact §4f's tail(50) control reads before it copies this client (主开发 r14850 (d)); it changes nothing the build writes
const FIX_CLIENT_META = path.join(wt, 'paging-client-meta.json');
execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css --metafile=paging-client-meta.json', { cwd: wt, stdio: 'ignore' });
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
const FAR_WALK = heldWalk({ dir: SCRUB_TMP, name: 'paging-far-walk', tree: wt, conv: fixtureSid('e4a') });   // §4i (h)'s conversation alone: its older pages drawn by the hub itself while a scene says so
const srv = spawn(process.execPath, [...FAR_WALK.nodeArgs, 'server.js'], { cwd: wt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: 'ignore' });
// B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--window-size=1920,1000', // the owner's width (1920×963): a compact row's wrap width decides the px per card, which is what the §1c shape is about
  '--disable-background-timer-throttling', `--user-data-dir=${scratch('chatpage-chrome')}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
// B-1279 / B-442c (主开发 r12761, slice K3): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
// The two hubs share ONE home (the fixture lives there): the control hub's end is judged over its own worktree root, and the
// home — what either hub started there, the device agent by its birth record — is ended with the main hub's roots at the end.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
const MAIN_ROOTS = () => [wt, fakeHome, CWD, scratch('chatpage-chrome')];
const cleanup = () => {
  endsOf(MAIN_ROOTS());   // first: the main hub's roots (its worktree, the shared home, the sessions' folder, Chrome's profile)
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv.kill('SIGKILL'); } catch {}
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  for (const d of [scratch('chatpage-chrome'), fakeHome, CWD]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
};
process.on('exit', cleanup);
// SIGNALS TOO (2026-09-09): 'exit' does not fire for a default-terminated
// SIGINT/SIGTERM, which is how a Ctrl-C or a runner timeout ends this suite —
// the exact case that left a 42 MB fixture behind for the production instance
// to ingest. The fixture lives under an isolated home now, so a missed cleanup
// is only disk; the handlers keep it from being disk FOREVER.
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
// THE BOOT WAITS (B-1192 — the heavy run's OTHER first-attempt red, `Cannot read
// properties of undefined (reading 'viewSession')`): a fixed 10 s server wait and
// a fixed 24 s page wait fell through under load, the page sat on Chrome's
// connection-refused page (the §4d control's freshly started server had not
// answered yet) and the next eval called window.app.viewSession on it. Both waits
// are deadlines now, the page is re-navigated until the app boots, and a page
// that never boots fails a NAMED check instead of throwing a TypeError.
const serverUp = async (port, ms = 90000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { try { await fetch(`http://127.0.0.1:${port}/api/home`); return true; } catch { await sleep(250); } }
  return false;
};
check('the scratch server answered', verdictOf(await serverUp(PORT)));

const WebSocket = require('ws');
let target = null;
target = await waitPageTarget(CDP_PORT, { polls: 40, everyMs: 250, child: chrome }); // B-fcae: the one waiter (a miss always waits)
const ws = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r) => ws.on('open', r));
let seq = 0; const pend = new Map();
ws.on('message', (d) => {
  const m = JSON.parse(d);
  if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') { try { console.log('[pageEX]', m.params.exceptionDetails?.exception?.description?.slice(0, 250)); } catch {} }
});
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
    while (Date.now() < until) { if (await evaljs('!!(window.app && window.app.ready && window.app.wm && window.app.viewSession)').catch(() => false)) return true; await sleep(50); }   // 主开发 r14850 (b): polled each 50 ms (was 400), its bounds the clocks they were
  }
  check(`${label}: the app booted on the page (${navs} navigation(s) in ${Math.round(ms / 1000)} s)`, false, 'the page never exposed window.app — the legs on it are not run');
  return false;
};
// 主开发 r14850 (b): THE BOOT's OWN FACT in place of a fixed 1.5 s — pageReady reads app.ready's PRESENCE (a promise), never its end; the
// product resolves it after its own 1.5 s timer, the boot check and the layout restore (src/lib/app.js, this.ready). Awaited here, bounded:
// a ready that never ends (the boot check gave up) is SAID and the page goes on, as the fixed sleep went on (test-chat-first-hold's form)
const BOOT_READY_BOUND_MS = 30000;
const bootRestored = async (label) => {
  const ended = await evaljs(`(async () => { const a = window.app; if (!a || !a.ready) return 0; return await Promise.race([Promise.resolve(a.ready).then(() => 1), new Promise((r) => setTimeout(() => r(0), ${BOOT_READY_BOUND_MS}))]); })()`).catch(() => 0);
  if (!ended) console.log(`  ⓘ ${label}: the app's ready (its boot check and layout restore) did not end within ${BOOT_READY_BOUND_MS / 1000} s — the page goes on, as the fixed 1.5 s went on`);
  return ended;
};
await pageReady(PORT, 'boot');
await bootRestored('boot');

// ── 3. open the view-only chat + install the drift recorder ──
const opened = await evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.app.viewSession('${SID}', '${CWD}', 'paging test');
  for (let i = 0; i < 50; i++) {
    const list = document.querySelector('.chat-message-list');
    if (list && list.querySelectorAll('.chat-msg').length > 10) break;
    await sleep(300);
  }
  const list = document.querySelector('.chat-message-list');
  if (!list) return { ok: false };
  await sleep(1200); // initial render + fold settle
  // drift recorder: per-frame topmost-visible element + its viewport offset
  window.__rec = []; window.__marks = []; window.__stWrites = [];
  // forensic interceptor: EVERY programmatic scrollTop write with its caller
  {
    const desc = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop');
    Object.defineProperty(list, 'scrollTop', {
      get() { return desc.get.call(this); },
      set(v) {
        const from = desc.get.call(this);
        const stack = (new Error().stack || '').split(String.fromCharCode(10)).slice(2, 5).map((l) => l.trim()).join(' | ');
        window.__stWrites.push({ t: performance.now(), from: Math.round(from), to: Math.round(v), by: window.__scripted ? 'SCRIPT' : stack.slice(0, 160) });
        desc.set.call(this, v);
      },
    });
  }
  const tick = () => {
    const st = list.scrollTop;
    let el = null;
    for (const c of list.children) { if (c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st) { el = c; break; } }
    window.__rec.push({ t: performance.now(), id: el ? (el.dataset.msgId || el.className.slice(0, 20)) : null, top: el ? el.offsetTop - st : 0, st, sh: list.scrollHeight });
    window.__rafId = requestAnimationFrame(tick);
  };
  tick();
  window.__list = list;
  return { ok: true, n: list.querySelectorAll('.chat-msg').length, sh: list.scrollHeight, st: list.scrollTop };
})()`);
check('view-only chat opened with messages', gateOf(opened?.ok) && opened.n > 10, JSON.stringify(opened));

// one paging step: mark, set scrollTop, wait for loads/folds to settle
const step = async (dir, px, waitMs) => await evaljs(`(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const list = window.__list;
  const before = list.scrollTop;
  const target = ${dir === 'up' ? `Math.max(0, before - ${px})` : `Math.min(list.scrollHeight, before + ${px})`};
  window.__marks.push({ t: performance.now(), set: target, before });
  window.__scripted = true; list.scrollTop = target; window.__scripted = false;
  list.dispatchEvent(new Event('scroll'));
  await sleep(${waitMs});
  return { set: target, settled: list.scrollTop, sh: list.scrollHeight };
})()`);

// wheel-like cadence (small fast ticks) interleaved with big flicks, both ways
const stepsUp = [];
for (let i = 0; i < 90; i++) stepsUp.push(await step('up', i % 9 === 8 ? 1400 : 260, i % 9 === 8 ? 700 : 130));
await sleep(1200);
const stepsDown = [];
for (let i = 0; i < 90; i++) stepsDown.push(await step('down', i % 9 === 8 ? 1400 : 260, i % 9 === 8 ? 700 : 130));

// ── 4. analyze: per-frame anchor displacement between scripted marks ──
const analysis = await evaljs(`(() => {
  cancelAnimationFrame(window.__rafId);
  const rec = window.__rec, marks = window.__marks.map((m) => m.t);
  const jumps = [];
  for (let i = 1; i < rec.length; i++) {
    const a = rec[i - 1], b = rec[i];
    // exclude ONLY the frame pair spanning our own scrollTop write — the
    // earlier ±120ms window swallowed the async load mutations we must watch
    const spansMark = marks.some((mt) => mt >= a.t && mt <= b.t);
    if (spansMark) continue;
    if (a.id && b.id && a.id === b.id && Math.abs(b.top - a.top) > 60) {
      jumps.push({ kind: 'anchor-shift', id: b.id, from: Math.round(a.top), to: Math.round(b.top), st: Math.round(b.st), t: Math.round(b.t) });
    } else if (a.id && b.id && a.id !== b.id && Math.abs(b.st - a.st) > 400) {
      jumps.push({ kind: 'scroll-teleport', dst: Math.round(b.st - a.st), st: Math.round(b.st), t: Math.round(b.t) });
    }
  }
  // attribute: for each jump, the non-script scrollTop writes within ±400ms
  const writes = window.__stWrites;
  for (const j of jumps) {
    j.writes = writes.filter((w) => w.by !== 'SCRIPT' && Math.abs(w.t - j.t) < 400)
      .map((w) => ({ d: Math.round(w.to - w.from), by: w.by, t: Math.round(w.t) })).slice(0, 6);
  }
  return { frames: rec.length, jumps: jumps.slice(0, 14), jumpCount: jumps.length };
})()`);

console.log(`  frames=${analysis.frames} scripted steps=${stepsUp.length + stepsDown.length}`);
if (analysis.jumps.length) console.log('  jumps:', JSON.stringify(analysis.jumps, null, 1).slice(0, 6000));
// settled-vs-set drift on each step (loads may legitimately grow scrollHeight;
// what must NOT happen is the viewport landing far from where the user was)
check('no anchor-shift/teleport jumps while paging', analysis.jumpCount === 0, `${analysis.jumpCount} jumps`);

// ── 4b. THE FOLD-DOMINATED WINDOW (inc-mub8xwrb-z57x, 2.369.129) ─────────────
// The owner paged up through a session of thousands of consecutive tool calls:
// each 50-record extend added a few hundred px, the 600 bound trimmed the bottom
// (the only content on screen), the height collapsed to one viewport and
// scrollTop clamped to 0 — "跳到上面一页的最顶部，跳过了中间内容", 15 extend/trim
// cycles in 25 s and a frozen browser. Now: NO trim while the window is shorter
// than two viewports, and one wheel notch GROWS the window until it is.
// THE PIN BAND, CONSTRUCTED (2.369.167 r1 — the Actions mirror's red on 3207e03b,
// both attempts: `481/1179 1087/629 1391/79 807/0`, the first notch ONE slab and no
// grown landing). The fold window opens at the WM's default 700×500, and its attach
// slab rendered 67 px taller than the list on this box (`system-ui` = Noto Sans) but
// 48 px taller under the runner's DejaVu Sans (measured by forcing it here with
// VS_PAGING_UI_FONT) — inside the pin band, where a window is "at the live tail" at
// EVERY scrollTop. The scroll the
// wheel-up itself produced re-pinned the view the wheel handler had just unpinned,
// and the grow loop, reading the pin, stopped after one 50-record slab and
// re-tailed (`wheelTop repin(we 1539/1539) trimSkipPinned pinnedRetail`,
// reproduced here with the list sized 25 px short of its content: ws 1179 → 629
// → 79 → 0, exactly the runner's sequence). THE PRODUCT FIX: the scroll handler
// never re-pins while an upward page is in flight (`_extendingTop`,
// `repinSkipPageUp`). THE LEG no longer inherits the geometry from the fonts: the
// window is resized so its list is FOLD_BAND px shorter than the rendered content
// (asserted and printed) — the hardest shape, identical on every machine — the
// ORDER is constructed too (each fetch held three frames, so the wheel's own
// scroll is decided while the first slab is in flight), and each notch waits for
// its own landing (the loading span ends), never a fixed sleep. THE CONTROL: a second view in the same band with the new rule neutered
// on the INSTANCE (`_extendingTop` an own accessor that reads false) must re-pin
// and stop after one slab, or the leg proves nothing.
const FOLD_BAND = 25;
console.log(`§4b fold-dominated: one wheel notch = one landing on a full viewport; the bottom is never trimmed while short; the reader never lands on the top of a slab they did not ask for — in the PIN BAND (the list ${FOLD_BAND} px shorter than the rendered attach slab)`);
const FOLD_RUN = (title, { neuter = false, maxNotches = 6, tall = 0, stripKeep = false } = {}) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  window.app.viewSession('${SID2}', '${CWD}', ${JSON.stringify(title)});
  let v = null, w = null;
  for (let i = 0; i < 60; i++) {
    w = [...window.app.wm.windows.values()].find((x) => String(x.title || '').includes(${JSON.stringify(title)}));
    v = (w && window.app.sessions.get(w.id)) || null;
    if (v && v._messageList && v._messageList.querySelectorAll('.chat-msg').length > 10) break;
    await sleep(300);
  }
  if (!v) return { ok: false };
  try { await document.fonts.ready; } catch {}
  await sleep(1500); // initial render + fold settle
  const list = v._messageList;
  const open = { ch: list.clientHeight, sh: list.scrollHeight, rendered: list.querySelectorAll(':scope > .chat-msg').length };
  // THE BAND: resize the window until the list is FOLD_BAND px shorter than the content (heights settle after a resize).
  // BAND 0 (tall > 0, r1b): the list TALL px TALLER than the rendered slab — no scroll range at all. The slab is
  // measured with the list first sized well under it (200 px: its scrollHeight is then the content), then the
  // list is opened to content + TALL.
  let resizes = 0, content = 0;
  if (${tall} > 0) {
    w.element.style.height = (w.element.offsetHeight - list.clientHeight + 200) + 'px'; if (w.onResize) try { w.onResize(); } catch {}
    await sleep(500);
    content = list.scrollHeight;
  }
  for (; resizes < 8; resizes++) {
    const d = (${tall} > 0 ? content + ${tall} : list.scrollHeight - ${FOLD_BAND}) - list.clientHeight;
    if (Math.abs(d) <= 3) break;
    w.element.style.height = (w.element.offsetHeight + d) + 'px'; if (w.onResize) try { w.onResize(); } catch {}
    await sleep(500);
  }
  await sleep(1800); // past the paging gates' 1.5 s structural horizon — a resize is no input
  if (${neuter ? 'true' : 'false'}) Object.defineProperty(v, '_extendingTop', { configurable: true, get: () => false, set: () => {} });
  // the band-0 CONTROL: the pre-r1b accounting on the instance — the loop's keepRest stripped, so a pass consumes the whole carry
  if (${stripKeep ? 'true' : 'false'}) { const a0 = Object.getPrototypeOf(v)._applyWheelCarry; v._applyWheelCarry = function (dir, by) { return a0.call(this, dir, by); }; }
  // THE ORDER, CONSTRUCTED: the wheel's own scroll is decided (next frame, the handler's rAF) while the
  // first slab is still in flight — each fetch is held three frames on the instance. A real server's round
  // trip is longer than a frame (the mirror's was); a loopback one on an idle box can land FIRST, the
  // landing's carried notch moves the reader out of the band, and no scroll ever reaches it (measured: the
  // neutered control stayed unpinned under DejaVu Sans + taskset -c 0,1 without this hold)
  { const f0 = v._fetchMessages; const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    v._fetchMessages = async function (...a) { await frame(); await frame(); await frame(); return f0.apply(this, a); }; }
  const ch = list.clientHeight;
  const out = { ok: true, open, resizes, ws0: v._windowStart, ch, sh0: list.scrollHeight, band: list.scrollHeight - ch, content, tall: content ? ch - content : 0, pin0: !!v._pinned, rendered0: list.querySelectorAll(':scope > .chat-msg').length, notches: [] };
  for (let k = 0; k < ${maxNotches}; k++) {
    if (v._windowStart <= 0) break;
    const mark = (v._traceRing || []).length, t0 = Date.now();
    list.scrollTop = 0; if (v._geomSeen) v._geomSeen.st = 0;   // the page knows of the jump before the notch, as of a person's (主开发 r17669); by hand, for the scroll's own event has to come after the wheel here (THE ORDER, above)
    list.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }));
    // THE NOTCH'S OWN LANDING: the loading span (+ its 300 ms lock) has ended, twice in a row, after a landing
    let quiet = 0;
    while (Date.now() - t0 < 20000) {
      await sleep(250);
      const landed = (v._traceRing || []).slice(mark).some((e) => e.tag === 'extendTop:done');
      quiet = landed && !v._loading ? quiet + 1 : 0;
      if (quiet >= 2) break;
    }
    await sleep(400); // late layout (the fold's debounced pass, the slab reservation's release)
    const tail = (v._traceRing || []).slice(mark);
    const pass1 = tail.find((e) => e.tag === 'extendTop:done') || {};
    out.notches.push({ ms: Date.now() - t0, extends: tail.filter((e) => e.tag === 'extendTop:done').length,
      pass1: { st: pass1.st, sh: pass1.sh, ch: pass1.ch }, carryPx: tail.filter((e) => e.tag === 'wheelCarry' && e.dir === 'up').reduce((a, e) => a + (e.px || 0), 0), carryDrops: tail.filter((e) => e.tag === 'wheelCarry:drop').length, grown: tail.some((e) => e.tag === 'extendTop:grown'), trimBottom: tail.filter((e) => e.tag === 'trimBottom').length, foldCeiling: tail.filter((e) => e.tag === 'foldCeiling').length,
      repins: tail.filter((e) => e.tag === 'repin').length, repinSkips: tail.filter((e) => e.tag === 'repinSkipPageUp').length, pinnedRetail: tail.filter((e) => e.tag === 'pinnedRetail').length,
      st: Math.round(list.scrollTop), sh: list.scrollHeight, ws: v._windowStart, pin: !!v._pinned, rendered: list.querySelectorAll('.chat-msg').length });
  }
  window.app.wm.closeWindow(w.id);
  return out;
})()`;
const fold = await evaljs(FOLD_RUN('fold test'));
console.log('  fold:', JSON.stringify({ ...fold, notches: undefined }));
for (const n of fold?.notches || []) console.log('    notch:', JSON.stringify(n));
check('the fold-dominated view-only chat opened and paged at least twice', !!fold?.ok && fold.notches.length >= 2, JSON.stringify(fold));
// B-1edb (nightly376: the view opened with scrollHeight 0 and NO notch — the legs below read N[0] and the suite died of a
// TypeError mid-run): with no notch the check above is the red, by name, and the legs that need one are not read
if (fold?.ok && Array.isArray(fold.notches) && fold.notches.length) {
  const N = fold.notches, ch = fold.ch;
  check(`the PIN BAND was constructed: the list is ${fold.band} px shorter than the rendered attach slab (${FOLD_BAND} ± 3 — inside the 50 px band where every scrollTop is "at the live tail"), the view pinned at the tail with history above (ws ${fold.ws0}); ${fold.open.rendered} cards opened ${fold.open.sh} px tall in a ${fold.open.ch} px list (${(fold.open.sh / Math.max(1, fold.open.rendered)).toFixed(2)} px per card — the fonts' share of the geometry, printed)`, Math.abs(fold.band - FOLD_BAND) <= 3 && gateOf(fold.pin0) && fold.ws0 > 0, JSON.stringify(fold));
  check(`every notch that still has history above leaves the window ≥ 2 viewports tall (grow by HEIGHT) — (${N.map((n) => n.sh + '/' + n.ws).join(' ')})`, verdictOf(N.every((n) => n.ws === 0 || n.sh >= 2 * ch)), JSON.stringify(N));
  check('the first notch needed more than one slab (the fold makes 50 records a few hundred px) and fired ONE grown landing', N[0].extends > 1 && N[0].grown === true && N[0].extends <= 8, JSON.stringify(N[0]));
  check(`the wheel-up is never overruled by the pin: the band's scroll reached the handler during the first notch's fetch and was SKIPPED (repinSkipPageUp ×${N[0].repinSkips}); no re-pin, no pinned re-tail during any notch`, N[0].repinSkips >= 1 && verdictOf(N.every((n) => n.repins === 0 && n.pinnedRetail === 0 && !n.pin)), JSON.stringify(N));
  check('the bottom is never trimmed while the window is short (a trim there removes the content on screen)', verdictOf(N.every((n) => n.trimBottom === 0 || n.sh >= 2 * ch)), JSON.stringify(N));
  check(`the reader never lands on the very top with history still above (the incident\'s "跳到最顶部") — st per notch: ${N.map((n) => n.st).join(' ')}`, verdictOf(N.every((n) => n.ws === 0 || n.st > 0)), JSON.stringify(N));
  check('no fold ceiling was hit in six notches (the ceiling is the bound, not the routine)', verdictOf(N.every((n) => n.foldCeiling === 0)), JSON.stringify(N));
}
// NEGATIVE CONTROL §4b: the same band, the new rule neutered on the view instance — the notch re-pins
{
  const c = await evaljs(FOLD_RUN('fold control', { neuter: true, maxNotches: 1 }));
  const n = c?.notches?.[0];
  console.log('  fold control:', JSON.stringify({ ...c, notches: undefined }), n ? 'notch: ' + JSON.stringify(n) : '');
  check(`NEGATIVE CONTROL §4b: in the same band (${c?.band} px) with the re-pin gate neutered, the notch's own scroll RE-PINS the view and the grow loop stops after one slab (repins ${n?.repins}, extends ${n?.extends}, grown ${n?.grown}, sh ${n?.sh} vs 2 × ${c?.ch}) — the legs can go red`,
    !!n && Math.abs(c.band - FOLD_BAND) <= 3 && n.repins >= 1 && n.extends === 1 && !n.grown && n.sh < 2 * c.ch, JSON.stringify(c));
}
// §4b BAND 0 (2.369.167 r1b — the verifier's reproduction on r1, identical on 3207e03b): a list TALLER than its
// rendered window has no scroll range, so the grow loop's first passes add history with NO room above the reader
// (their landing clamps at scrollTop 0). The carried notch was consumed at that room-less pass, the loop landed at
// the very bottom, and the landing's own scroll re-pinned the view (`wheelTop{carry:120} extendTop:done{st:0,sh:565}
// … extendTop:grown repin`, no wheelCarry anywhere): the reader's first wheel-up on a tall window over a
// fold-dominated session went nowhere. The height law cannot see it (1327/565 ≥ 2) — the loss is in scrollTop, so
// the leg is asserted on scrollTop. THE CONTROL: the same band-0 view with the loop's keepRest stripped on the
// instance (the pre-r1b accounting — a pass consumes the whole carry) must land at the bottom and re-pin.
const FOLD_TALL = 120, NOTCH_PX = 120;
{
  const b0 = await evaljs(FOLD_RUN('fold band0', { tall: FOLD_TALL, maxNotches: 2 }));
  const n1 = b0?.notches?.[0];
  console.log('  fold band0:', JSON.stringify({ ...b0, notches: undefined }));
  for (const n of b0?.notches || []) console.log('    notch:', JSON.stringify(n));
  const built = (r, n) => !!r?.ok && !!n && Math.abs(r.tall - FOLD_TALL) <= 3 && r.sh0 === r.ch && r.pin0 && r.ws0 > 0 && n.pass1.st === 0 && n.pass1.sh === n.pass1.ch;
  check(`BAND 0 was constructed: the list is ${b0?.tall} px TALLER than the rendered slab (${b0?.content} px; ${FOLD_TALL} ± 3 — no scroll range, sh ${b0?.sh0} = ch ${b0?.ch}), pinned with history above (ws ${b0?.ws0}), and the notch's first pass landed with NO room above the reader (st ${n1?.pass1?.st}, sh ${n1?.pass1?.sh} = ch ${n1?.pass1?.ch})`,
    verdictOf(built(b0, n1)), JSON.stringify(b0));
  if (built(b0, n1)) {
    check(`BAND 0: the whole notch reached the reader across the passes — the room-less first pass kept it (Σ wheelCarry ${n1.carryPx} px = the ${NOTCH_PX} px notch)`, Math.abs(n1.carryPx - NOTCH_PX) <= 1, JSON.stringify(n1));
    check(`BAND 0: the first notch lands ONE NOTCH into history, never at the bottom: st ${n1.st} ≤ (sh ${n1.sh} − ch ${b0.ch}) − ${NOTCH_PX} (+2), no re-pin, not pinned at the notch's end`,
      n1.st <= n1.sh - b0.ch - NOTCH_PX + 2 && n1.repins === 0 && !n1.pin, JSON.stringify(n1));
    check('BAND 0: every notch after it keeps the whole notch too, or ran out of history — no re-pin, never pinned', verdictOf(b0.notches.every((n) => (n.ws === 0 || Math.abs(n.carryPx - NOTCH_PX) <= 1) && n.repins === 0 && !n.pin)), JSON.stringify(b0.notches));
  }
  const c0 = await evaljs(FOLD_RUN('fold band0 control', { tall: FOLD_TALL, maxNotches: 1, stripKeep: true }));
  const cn = c0?.notches?.[0];
  console.log('  fold band0 control:', JSON.stringify({ ...c0, notches: undefined }), cn ? 'notch: ' + JSON.stringify(cn) : '');
  check(`NEGATIVE CONTROL §4b band 0: the same shape (tall ${c0?.tall}, first pass st ${cn?.pass1?.st} / sh ${cn?.pass1?.sh} = ch ${cn?.pass1?.ch}) with keepRest stripped on the instance loses the notch at the room-less pass (Σ wheelCarry ${cn?.carryPx}), lands at the bottom (st ${cn?.st} vs sh − ch ${cn ? cn.sh - c0.ch : '?'}) and RE-PINS (repins ${cn?.repins}, pinned ${cn?.pin}) — the verifier's shape, and the legs can go red`,
    gateOf(built(c0, cn)) && cn.carryPx === 0 && cn.st >= cn.sh - c0.ch - 2 && cn.repins >= 1 && verdictOf(cn.pin), JSON.stringify(c0));
}

// ── 4c. THE HUGE COMPACT-MODE SESSION (inc-mubvu3a4-x8sb, 2026-09-21, owner on
// 2.369.136: "没有办法正确翻页，每次都往回跳转很多，往下又直接跳到底部，还有大量空白").
// The §1c fixture, opened view-only with the live window's content-visibility
// emulated, the list asked to the owner's 790 px (the 1000 px headless workspace yields ~714 — the run prints it), driven by REAL CDP wheel
// gestures at the owner's cadences (one notch / six notches / a 4×700 px
// trackpad fling / a 4 s hold), up then down, the scroll-to-bottom button, up
// again — the same rows scripts/dbg-huge-paging.mjs prints on a copy of the real
// transcript. The per-gesture rules live in scripts/paging-gesture-rules.mjs.
// The reproduction (g1, on the real copy): one 120 px notch walked the window
// 750 messages back and landed on the top of the slab (`trimBottom n:400
// removed:250 sh:2851 sh2:972`, `anchorLost {why:removed}`, `extendTop:done
// anchored:false st:0`, eight grow passes); the first down-fling re-pinned at
// `we 1851 of 3201` and the pinned chain walked to the tail. THE CONTROL below
// re-derives those numbers from a scratch copy with the fix's two rules
// patched out — a leg that cannot go red proves nothing.
console.log('§4c huge compact-mode session: no jump back > 1.5 viewports, no pin / bottom landing before the window reaches the tail, no blank > 25 %, the ring never empty after a page');
const LIST_H = 790;
const CADENCE = { slow: { notches: 1, deltaY: 120, gap: 0, settle: 1500 }, mid: { notches: 6, deltaY: 120, gap: 70, settle: 1500 }, fast: { notches: 4, deltaY: 700, gap: 30, settle: 2000 }, hold: { notches: 40, deltaY: 300, gap: 100, settle: 2400 }, shortHold: { notches: 10, deltaY: 300, gap: 100, settle: 700 }, tail1: { notches: 1, deltaY: 300, gap: 0, settle: 900 }, tail2: { notches: 2, deltaY: 300, gap: 150, settle: 900 }, tail3: { notches: 3, deltaY: 300, gap: 150, settle: 900 } };
// 主开发 r14850 (a): THE OPEN's OWN FACTS in place of its fixed waits — the polls each 50 ms (was 400 ms a poll, 300 polls; its bounds kept as
// the clocks they were: 120 s in all, and the minimap's arm waited 40 s once the rows are in, was «i > 100»), the resize's own frames (a chat
// window has no onResize: its resize is answered by the view's ResizeObserver callbacks, each re-rendering in that frame, no timer), and the
// 2.5 s «initial render + fold + attach fill settle» as two facts in order, BOUNDED by that 2.5 s and SAID when it is reached:
//  (1) THE ATTACH FILL's OWN SCHEDULE ENDED — its two readings come 0.7 s and 1.6 s after the history's load (src/lib/chat-view.js
//      _scheduleAttachFill), counted from the poll that first saw the rows (the load came at or before it) or from a later schedule the
//      view made (its calls noted from the first sight of the view: the note calls the view's own, unchanged);
//  (2) THE VIEW's OWN QUIET (test-chat-first-hold's form, 主开发 r9740 (1)): its trace, the list's height and scroll, its gap bounds and the
//      pictures in view unchanged for VIEW_QUIET_MS over painted frames.
const VIEW_QUIET_MS = 400, OPEN_SETTLE_BOUND_MS = 2500, ATTACH_FILL_MS = 700 + 900;
const VIEW_QUIET = `async (v, list, bound) => { const t0 = performance.now(); let last = null, since = t0;
  for (;;) { await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const L = list.getBoundingClientRect(); let pend = 0;
    for (const i of list.querySelectorAll('img')) { if (i.complete) continue; const r = i.getBoundingClientRect(); if (r.bottom > L.top && r.top < L.bottom) pend++; }
    const sig = (v._traceSeq || 0) + ':' + list.scrollHeight + ':' + Math.round(list.scrollTop) + ':' + JSON.stringify(v._gapBounds || null) + ':' + pend, now = performance.now();
    if (sig !== last) { last = sig; since = now; } else if (!pend && now - since >= ${VIEW_QUIET_MS}) return Math.round(now - t0);
    if (now - t0 >= bound) return -1; } }`;
const OPEN_HUGE = (sid, cwd, title) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  if (!window.app || typeof window.app.viewSession !== 'function') return { ok: false, why: 'no app on this page (see the boot check)' };
  window.app.viewSession(${JSON.stringify(sid)}, ${JSON.stringify(cwd)}, ${JSON.stringify(title)});
  let v = null, w = null, n = 0, armed = false, rowsAt = null;
  const t0 = performance.now();
  for (; performance.now() - t0 < 120000;) {
    // by the view's OWN id — the sidebar renames the window by the first-user-message rule
    const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)});
    v = hit ? hit[1] : null; w = hit ? window.app.wm.windows.get(hit[0]) : null;
    if (v && !v.__vsFillNoted && typeof v._scheduleAttachFill === 'function') { const f0 = v._scheduleAttachFill; v.__vsFillNoted = true; v._scheduleAttachFill = function (...a) { v.__vsFillAt = performance.now(); return f0.apply(this, a); }; }
    n = v && v._messageList ? v._messageList.querySelectorAll('.chat-msg').length : 0;
    if (n > 10 && rowsAt == null) rowsAt = performance.now();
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
  await painted(); await painted();
  const list = v._messageList;
  const d = list.clientHeight - ${LIST_H};
  if (d > 0) { el.style.height = (wr.height - d) + 'px'; if (w.onResize) try { w.onResize(); } catch {} }
  await painted(); await painted();
  // the LIVE window's content-visibility (a read-only viewer runs with it off)
  v._readOnly = false; v._container.classList.remove('chat-no-content-visibility');
  try { await document.fonts.ready; } catch {} // the self-hosted mono faces (fonts.css, font-display: swap) are in before anything is measured
  // initial render + fold + attach fill settle: (1) the attach fill's own schedule ended, (2) the view's own quiet — bounded by the 2.5 s
  const s0 = performance.now(), fillFrom = () => Math.max(rowsAt || 0, v.__vsFillAt || 0);
  while (performance.now() < fillFrom() + ${ATTACH_FILL_MS} + 50 && performance.now() - s0 < ${OPEN_SETTLE_BOUND_MS}) await painted();
  const fillMs = Math.round(performance.now() - s0), left = ${OPEN_SETTLE_BOUND_MS} - (performance.now() - s0);
  const quietMs = left > 0 ? await (${VIEW_QUIET})(v, list, left) : -1;
  const settledMs = quietMs === -1 ? -1 : Math.round(performance.now() - s0);
  // THE VIEW's OWN PAGING GATES OPEN (test-chat-first-hold's gate 1 red at 7202291a9: its holds' first notches read «gapSkip» once the
  // fixed waits were cut): an automatic page is refused for 1.5 s after the view's last structural change (a resume from the open's own
  // hiding stamps one) and through its resume settle (src/lib/chat-view.js _autoPagingBlocked, _applySuspend) — read off the view's own
  // stamps (the verdict itself answers «pinned» first at an open view), bounded by GATES_BOUND_MS and SAID when it is reached
  const g0 = performance.now(), gateWhy = () => (v._suspended ? 'suspended' : Date.now() < (v._resumeSettleUntil || 0) ? 'resume-settle' : Date.now() - (v._lastStructuralAt || 0) < ${PAGING_HORIZON_MS} ? 'settling' : null);
  while (gateWhy() && performance.now() - g0 < ${GATES_BOUND_MS}) await painted();
  const gatesMs = gateWhy() ? -1 : Math.round(performance.now() - g0), gatesWhy = gateWhy();
  window.__v = v; window.__list = list;
  const r = list.getBoundingClientRect();
  return { ok: true, armed, fillMs, settledMs, gatesMs, gatesWhy, n: list.querySelectorAll('.chat-msg').length, ch: list.clientHeight, sh: list.scrollHeight, st: list.scrollTop, ws: v._windowStart, we: v._windowEnd, total: v._total, gap: v._gapBounds, cv: !v._container.classList.contains('chat-no-content-visibility'), compact: v._container.classList.contains('chat-compact'), rect: { x: r.x, y: r.y, w: r.width, h: r.height } };
})()`;
// 主开发 r14850 (c): A SETTLE BY ITS FACTS, for the settles longer than the paging gates' own horizon (the fast and hold cadences' 2.0
// and 2.4 s, the jump's and the scroll button's 2.5 s; the slow and mid settles ARE the horizon and stay fixed). In order: (1) THE GATES'
// HORIZON PASSED — no auto-page starts 1.5 s past the last input (src/lib/chat-view.js _autoPagingBlocked: «no-input»), read off the
// view's own stamp of the last input and never sooner than 1.5 s after the suite's last notch; (2) NO LOAD IN FLIGHT — the snapshot's
// own `loading` (an extend, its lock, or a gap slab: paging-gesture-rules.mjs SNAP_SOURCE); (3) THE VIEW's OWN QUIET. BOUNDED by the
// fixed settle it replaces, counted from where that sleep began, and SAID when the bound is reached (it waited the bound, as the sleep did)
const PAGING_HORIZON_MS = 1500, GATES_BOUND_MS = 3000;   // the gates' horizon (chat-view.js _autoPagingBlocked); the open's bound on its gates
const SETTLE_FACTS = (lastAt, bound) => `(async () => { const v = window.__v, list = window.__list, t0 = performance.now();
  const painted = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const floor = () => Math.max(${Number(lastAt) || 0} + ${PAGING_HORIZON_MS} + 50, (v._lastUserScrollAt || 0) + ${PAGING_HORIZON_MS});
  const loading = () => { const s = v._seekSentinel && v._seekSentinel.isConnected ? v._seekSentinel : null; return !!(v._loading || (s && s._gapLoading)); };
  for (;;) { if (performance.now() - t0 >= ${bound}) return -1; if (Date.now() >= floor() && !loading()) break; await painted(); }
  const left = ${bound} - (performance.now() - t0); if (left <= 0) return -1;
  const q = await (${VIEW_QUIET})(v, list, left); return q === -1 ? -1 : Math.round(performance.now() - t0); })()`;
const settleSaid = (where, bound, ms) => { if (ms === -1) console.log(`  ⓘ ${where}: the settle's facts (the gates' horizon passed, no load in flight, the view's own quiet) did not come within the ${bound} ms the fixed settle was — it waited that bound, as the sleep did`); return ms; };
// a cadence's settle: FIXED where it is no longer than the gates' horizon (slow, mid: the settle IS the horizon), by its FACTS where longer
const settleAfter = async (c, lastAt, where) => { if (c.settle <= PAGING_HORIZON_MS) { await sleep(c.settle); return null; } return settleSaid(where, c.settle, await evaljs(SETTLE_FACTS(lastAt, c.settle))); };
// THE OPEN, SAID: a bound reached is a line of its own (the open waited the fixed sleep's 2.5 s, as the sleep did — never a silent pass)
const openHuge = async (title, where) => {
  const o = await evaljs(OPEN_HUGE(SID3, CWD, title));
  if (o?.ok && o.settledMs === -1) console.log(`  ⓘ ${where}: the open's facts (the attach fill's own schedule ended, then the view's own quiet) did not come within the ${OPEN_SETTLE_BOUND_MS} ms the fixed sleep was — it waited that bound, as the sleep did`);
  if (o?.ok && o.gatesMs === -1) console.log(`  ⓘ ${where}: the view's own paging gates were still shut after ${GATES_BOUND_MS} ms («${o.gatesWhy}») — the open went on at the bound`);
  return o;
};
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
  const opened = await openHuge('huge test ' + label, `[${label}] the open`);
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
    if (dir === 'jump') {
      // a SETUP step, not a judged gesture: the minimap's own jump (jumpToIndex) to a
      // message index — used to reach the start of the registered tail cheaply
      const before = await snap(); const mark = before.ringSeq;
      await evaljs(`(async () => { await window.__v.jumpToIndex(${Number(speed) || 0}); return true; })()`);
      settleSaid(`[${label}] ${name}`, 2500, await evaljs(SETTLE_FACTS(Date.now(), 2500)));   // 主开发 r14850 (c): the settle's facts, bounded by the 2.5 s
      const after = await snap(); const ring = await ringSince(mark);
      console.log(`    ${name.padEnd(14)} jump → idx ${speed}: st ${before.st}→${after.st} ws ${before.ws}→${after.ws} we ${before.we}→${after.we} pin ${before.pin}→${after.pin} gapAbove=${after.gapAbove} gapCursor=${after.gapCursor} ring=${ring.length}`);
      continue;
    }
    if (dir === 'btn') {
      const before = await snap(); const mark = before.ringSeq;
      await evaljs(`(() => { const b = window.__v._scrollBtn; if (b) b.click(); return !!b; })()`);
      settleSaid(`[${label}] ${name}`, 2500, await evaljs(SETTLE_FACTS(Date.now(), 2500)));   // 主开发 r14850 (c): the settle's facts, bounded by the 2.5 s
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
    let lastAt = 0;
    for (let i = 0; i < c.notches; i++) {
      await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: dir === 'up' ? -c.deltaY : c.deltaY }); lastAt = Date.now();
      if (c.gap) await sleep(c.gap);
    }
    await settleAfter(c, lastAt, `[${label}] ${name}`);   // 主开发 r14850 (c): fixed where the settle IS the gates' horizon, by its facts where longer
    const after = await snap(before.topId, before.topOff); const ring = await ringSince(mark);
    const row = { name, dir, speed, wheelPx: c.notches * c.deltaY * (dir === 'up' ? -1 : 1), before, after, ring, pointerMoved: pt.moved ? 1 : 0, wheelFallback: pt.fallback ? 1 : 0, pt };
    row.verdict = judgeGesture(row); rows.push(row);
    const tags = {}; for (const e of ring) tags[e.tag] = (tags[e.tag] || 0) + 1;
    // a page the view's own gate refused is printed by its reason (printed only, never judged)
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
const PLAN = [['up-slow-1', 'up', 'slow'], ['up-slow-2', 'up', 'slow'], ['up-slow-3', 'up', 'slow'], ['up-mid-1', 'up', 'mid'], ['up-mid-2', 'up', 'mid'], ['up-fast-1', 'up', 'fast'], ['up-fast-2', 'up', 'fast'], ['up-fast-3', 'up', 'fast'], ['up-hold', 'up', 'hold'],
  ['down-slow-1', 'down', 'slow'], ['down-slow-2', 'down', 'slow'], ['down-mid-1', 'down', 'mid'], ['down-mid-2', 'down', 'mid'], ['down-fast-1', 'down', 'fast'], ['down-fast-2', 'down', 'fast'], ['down-fast-3', 'down', 'fast'], ['down-hold', 'down', 'hold'],
  ['scroll-btn', 'btn', '-'], ['up2-slow-1', 'up', 'slow'], ['up2-slow-2', 'up', 'slow'], ['up2-mid-1', 'up', 'mid'], ['up2-fast-1', 'up', 'fast'],
  // THE GAP SLAB (verifier r1: the first plan never left the registered tail, so a wheel absorbed inside a
  // loaded gap slab — both directions, a 2,800 px fling moving the card < 110 px — was invisible): a minimap
  // jump to message 0 of the tail, holds up into the seek gap (2,000-line slabs), mid-list gestures INSIDE
  // the slab both ways, then holds back down through the tail (the slab must be dropped when the window
  // leaves message 0, never left above newer cards), and one notch up from there.
  ['gap-jump', 'jump', 0], ['gap-up-hold-1', 'up', 'hold'], ['gap-up-hold-2', 'up', 'hold'],
  ['gap-down-mid-1', 'down', 'mid'], ['gap-down-mid-2', 'down', 'mid'], ['gap-down-fast-1', 'down', 'fast'],
  ['gap-up-mid-1', 'up', 'mid'], ['gap-up-mid-2', 'up', 'mid'], ['gap-up-fast-1', 'up', 'fast'],
  ['gap-down-hold-1', 'down', 'hold'], ['gap-down-hold-2', 'down', 'hold'], ['gap-down-hold-3', 'down', 'hold'], ['gap-tail-up-slow-1', 'up', 'slow']];
// THE ② PROBE — CONSTRUCTED, NOT HOPED FOR (2.369.155; the mirror's red on 0c7f6af0, 3a1b77ca and 89c33c29,
// both attempts each: the combined control's down rows never caught the pin). The rule ② can only go red if a
// SNAPSHOT at settle sees the pin (or the walk to the tail on a short wheel). On the pre-fix copy a mid-history
// repin happened on every mirror run (3-4 `repin we < total` in the ring) but inside a 4×700 px fling whose
// later notches — and the count trim's st-0 landing — unpinned it before the settle, and a ≥ 2-viewport wheel is
// excused from the teleport rule by design; locally the same fling happened to settle pinned. What the rule
// needs is exactly this geometry: a PARTIAL window (we < total), the viewport parked `PROBE_D` px above the DOM's
// bottom — ≥ 50 so the park itself is outside the pin band, < one 120 px notch so the notch MUST cross into it —
// no input inside the paging gates' 1.5 s horizon (so nothing but the notch moves the view), then ONE notch and
// nothing after it. On the pre-fix copy that notch pins in the middle of history and nothing ever unpins it
// (measured: pinned at 1.5 s, 2.5 s, 4 s; 4/4 runs, 3/3 at CPU ×6); on the fix the same notch pages (the
// overshoot carry) and never pins (3/3). The probe runs on BOTH builds — a control whose construction the fix
// fails proves nothing — and its precondition is ASSERTED and printed, never assumed.
const ringSince = (mark) => evaljs(RING_SINCE_SOURCE(mark));
const snap = (topIdBefore = null, topOffBefore = 0) => evaljs(`(${SNAP_SOURCE})(${JSON.stringify(topIdBefore)}, ${topOffBefore})`);
const TELEPORT = (x) => /pinned with the window|re-pinned mid-history|DOM's bottom|teleported to the tail/.test(x);
const PROBE_D = 80;
const PROBE_UPS = [['probe-up-mid', 'mid'], ['probe-up-fast-1', 'fast'], ['probe-up-fast-2', 'fast']];
const pinProbe = async (port, label) => {
  await pageReady(port, 'probe ' + label);
  await bootRestored('probe ' + label);
  const opened = await openHuge('huge probe ' + label, `[${label}] the probe's open`);
  if (!opened?.ok) return { opened };
  // leave the live tail with the product's OWN paging (three real upward gestures)
  for (const [name, speed] of PROBE_UPS) {
    const c = CADENCE[speed];
    const pt = (await evaljs(WHEEL_POINT_SOURCE('up', c.notches * c.deltaY))) || { x: Math.round(opened.rect.x + opened.rect.w / 2), y: Math.round(opened.rect.y + opened.rect.h / 2) };
    let lastAt = 0;
    for (let i = 0; i < c.notches; i++) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: -c.deltaY }); lastAt = Date.now(); if (c.gap) await sleep(c.gap); }
    await settleAfter(c, lastAt, `[${label}] ${name}`);   // 主开发 r14850 (c)
  }
  // PARK: the viewport PROBE_D px above the DOM's bottom, re-parked until the geometry holds (content-visibility
  // resolves heights after a write, so one write can drift); a scripted scrollTop is no user input, so it pages nothing
  let park = null, parks = 0;
  for (; parks < 15; parks++) {
    park = await evaljs(`(async () => { const l = window.__list; l.scrollTop = l.scrollHeight - l.clientHeight - ${PROBE_D}; await new Promise((r) => setTimeout(r, 400)); const a = Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const b = Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); return { a, b }; })()`);
    if (Math.abs(park.a - PROBE_D) <= 4 && park.a === park.b) break;
  }
  await sleep(1600);   // past the gates' 1.5 s user-input horizon, measured from the LAST wheel (the parks are not input)
  const before = await snap(); const mark = before.ringSeq;
  const room = before.sh - before.st - before.ch;
  const pre = { we: before.we, total: before.total, ws: before.ws, room, pin: before.pin, loading: before.loading, tp: before.tp, parks: parks + 1 };
  pre.ok = before.we < before.total && room >= 50 && room < CADENCE.slow.deltaY && !before.pin && !before.loading && !before.tp;
  if (!pre.ok) return { opened, pre };
  const pt = (await evaljs(WHEEL_POINT_SOURCE('down', CADENCE.slow.deltaY))) || { x: Math.round(opened.rect.x + opened.rect.w / 2), y: Math.round(opened.rect.y + opened.rect.h / 2) };
  await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: CADENCE.slow.deltaY });
  await sleep(CADENCE.slow.settle);
  const after = await snap(before.topId, before.topOff); const ring = await ringSince(mark);
  const row = { name: 'pin-probe', dir: 'down', speed: 'slow', wheelPx: CADENCE.slow.deltaY, before, after, ring, pt };
  row.verdict = judgeGesture(row);
  const midRepins = ring.filter((e) => e.tag === 'repin' && e.we < e.total).length;
  const tags = {}; for (const e of ring) tags[e.tag] = (tags[e.tag] || 0) + 1;
  console.log(`  [${label}] ② probe precondition: window ${pre.ws}..${pre.we} of ${pre.total} (${pre.total - pre.we} messages below it), viewport parked ${room} px above the DOM's bottom in ${pre.parks} write(s), pin ${pre.pin}, loading ${pre.loading}`);
  console.log('    ' + formatGesture(row, row.verdict) + '  ring: ' + Object.entries(tags).map(([k, v]) => k + (v > 1 ? '×' + v : '')).join(' '));
  return { opened, pre, row, midRepins };
};
const huge = await runGestures(PLAN, 'fix');
check('the huge fixture opened view-only with the whole-file turn map armed (the seek sentinel installed = the owner\'s tail-mode paging), content-visibility on, compact mode', gateOf(huge.opened?.ok) && gateOf(huge.opened.armed) && gateOf(huge.opened.cv) && verdictOf(huge.opened.compact), JSON.stringify(huge.opened));
if (huge.opened?.ok) {
  const R = huge.rows, ch = huge.opened.ch;
  const paged = R.filter((r) => r.verdict.paged).length;
  const cal = R.map((r) => r.after).filter((a) => a.rendered >= 100).map((a) => (a.sh / a.rendered).toFixed(1));
  console.log(`  list ${ch} px, tail ${huge.opened.total} messages over ${huge.opened.gap?.tailStartLine}..${huge.opened.gap?.totalLines} lines; ${paged} of ${R.length} gestures paged; px per rendered card at ≥100 cards: ${cal.join(' ')} (the owner's window: 150 cards ≈ 972 px = 6.5)`);
  check(`the legs are non-vacuous: at least 10 gestures paged the window (${paged})`, paged >= 10);
  check('the trace ring is non-empty after the first gesture (the seek/extend path leaves evidence)', R[0].ring.length > 0, JSON.stringify(R[0].ring.slice(0, 3)));
  const bad = (pred) => R.filter((r) => r.verdict.reasons.some(pred));
  // (B-3e8b's named bound, the .416 block's plan B, is gone with its cure: gap-up-hold-1 is held to the slack like
  // every gesture again; scripts/test-chat-first-hold.mjs (§4h, moved there) judges the first hold notch by notch)
  const jumps = bad((x) => /further|gone from the DOM|pageUp band/.test(x));
  check(`① no jump back > ${JUMP_SLACK_VIEWPORTS} viewports on any gesture (the reader's card stays where the wheel put it; a notch never lands inside the ${PAGE_UP_BAND_PX} px pageUp band with history — window OR gap — above)`, jumps.length === 0, jumps.map((r) => r.name + ': ' + r.verdict.reasons.join('; ')).join('\n    '));
  const teleports = bad((x) => /pinned with the window|re-pinned mid-history|DOM's bottom|teleported to the tail/.test(x));
  check('② no pin and no bottom landing before the window reaches the live tail (the DOM edge is a paging boundary, not a pin)', teleports.length === 0, teleports.map((r) => r.name + ': ' + r.verdict.reasons.join('; ')).join('\n    '));
  const blanks = bad((x) => /blank|empty below/.test(x));
  check('③ no blank over 25 % of the viewport after any gesture', blanks.length === 0, blanks.map((r) => r.name + ': ' + r.verdict.reasons.join('; ')).join('\n    '));
  const evidence = bad((x) => /recorded nothing/.test(x));
  check('④ every gesture that paged left evidence in the ring', evidence.length === 0, evidence.map((r) => r.name).join(' '));
  const dead = bad((x) => /moved the reader's card only/.test(x));
  check(`⑤ no dead wheel: every mid-list gesture (no edge, no page) moved the reader's card by ≥ ${Math.round(DELIVERY_MIN_FRACTION * 100)} % of the wheel — inside the gap slab too`, dead.length === 0, dead.map((r) => r.name + ': ' + r.verdict.reasons.join('; ')).join('\n    '));
  // the gap legs are NON-VACUOUS: a slab loaded, and gestures ran INSIDE it without paging
  const gapRows = R.filter((r) => r.name.startsWith('gap-'));
  const slabLoaded = gapRows.some((r) => r.ring.some((e) => e.tag === 'gapUp:done'));
  const inSlab = gapRows.filter((r) => r.before.gapCards > 0 && r.after.gapCards > 0 && !r.verdict.paged && (r.dir === 'up' || r.dir === 'down'));
  check(`the gap legs reached the seek slab (gapUp:done in the ring) and ${inSlab.length} gestures ran INSIDE it without paging (≥ 3: ${inSlab.map((r) => r.name).join(' ')})`, gateOf(slabLoaded) && inSlab.length >= 3, JSON.stringify(gapRows.map((r) => [r.name, r.before.gapCards, r.after.gapCards, r.verdict.paged])));
  // a gap slab lives only directly above message 0: never beside a window that left it, never below a tail card
  const stale = R.filter((r) => !r.after.tp && r.after.ws > 0 && r.after.gapCards > 0);
  check('a gap slab never survives the window leaving message 0 (dropped by the top trim; the walk back to the tail leaves no ancient cards above the fresh slab)', stale.length === 0, stale.map((r) => `${r.name}: ws ${r.after.ws} gapCards ${r.after.gapCards}`).join('; '));
  const misordered = R.filter((r) => r.after.gapBelowTail === 1);
  check('a gap card is never BELOW the first tail card (the fresh tail slab lands below the gap history, never above it)', misordered.length === 0, misordered.map((r) => r.name).join(' '));
  check('the top trim dropped the slab when the window left message 0 (gapDrop traced on the way back to the tail)', verdictOf(R.some((r) => r.ring.some((e) => e.tag === 'gapDrop'))), JSON.stringify(R.filter((r) => r.name.startsWith('gap-down-hold')).map((r) => [r.name, r.after.ws, r.after.gapCards])));
  // heights keep settling after a landing (images, fonts, late layout): the anchor hides it from the reader — print the drift so a regression in the ANCHOR is visible
  const drift = R.filter((r) => !r.verdict.paged && (r.dir === 'up' || r.dir === 'down')).map((r) => ({ name: r.name, dsh: r.after.sh - r.before.sh }));
  const maxDrift = drift.reduce((m, d) => Math.max(m, Math.abs(d.dsh)), 0);
  console.log(`  wheel dispatched off the centre line (a card's own scroll box was under it): ${R.filter((r) => r.pointerMoved).length} of ${R.length} gestures; no plain point at all (⑤ not judged): ${R.filter((r) => r.wheelFallback).length}`);
  check('the gap legs found a plain point to wheel over for at least 4 of the mid-slab gestures (⑤ was judged there, not skipped)', inSlab.filter((r) => !r.wheelFallback).length >= 4, JSON.stringify(inSlab.map((r) => [r.name, r.wheelFallback])));
  console.log(`  max |Δsh| on a NON-paging gesture: ${maxDrift} px (${drift.filter((d) => Math.abs(d.dsh) === maxDrift).map((d) => d.name).join(' ') || '-'}; the reserve resolves placeholders once at insert, later drift is absorbed by the anchor)`);
  const allTags = R.flatMap((r) => r.ring);
  check('the count trim never ran: no anchorLost {why:removed}, no extendTop landing anchored:false at scrollTop 0', !allTags.some((e) => e.tag === 'anchorLost' && e.why === 'removed') && !allTags.some((e) => e.tag === 'extendTop:done' && !e.anchored && e.st === 0), JSON.stringify(allTags.filter((e) => e.tag === 'anchorLost').slice(0, 3)));
  check('the pinned auto-follow never ran mid-history: no repin with we < total, no pageDown with pin:1 while the window was partial', !allTags.some((e) => e.tag === 'repin' && e.we < e.total) && !allTags.some((e) => e.tag === 'pageDown' && e.pin === 1 && e.we < e.total), JSON.stringify(allTags.filter((e) => e.tag === 'repin').slice(0, 3)));
  check('the scroll-to-bottom button returns to the live tail and pins there', verdictOf((() => { const b = R.find((r) => r.dir === 'btn'); return b && b.after.we >= b.after.total && b.after.pin === 1; })()), JSON.stringify(R.find((r) => r.dir === 'btn')?.after));
  const grown = allTags.filter((e) => e.tag === 'extendTop:grown').map((e) => e.passes);
  console.log(`  grow passes per landing: ${grown.join(' ') || '(single-pass landings only)'}; trims: ${allTags.filter((e) => e.tag === 'trimBottom').length} bottom / ${allTags.filter((e) => e.tag === 'trimTop').length} top / ${allTags.filter((e) => e.tag === 'trimSkipZone').length} zone-skips; carried notches: ${allTags.filter((e) => e.tag === 'wheelCarry').length}`);
}

// ── 4c'. THE ② PROBE ON THE FIX (the positive half of the constructed control below) ──
{
  const p = await pinProbe(PORT, 'fix');
  check(`② probe on the fix — precondition held: a partial window with the viewport parked ${PROBE_D} px above the DOM's bottom, unpinned, idle (${JSON.stringify(p.pre || p.opened)})`, !!p.pre?.ok, JSON.stringify(p.pre || p.opened));
  if (p.row) check('② probe on the fix: the notch that crosses into the pin band pages instead — no pin, no bottom landing, no walk to the tail, no repin with we < total', !p.row.verdict.reasons.some(TELEPORT) && p.midRepins === 0, p.row.verdict.reasons.join('; ') + ` (repins with we < total: ${p.midRepins})`);
}

// ── 4e. THE RELEASE FRAME (B-1192): a paging slab's fresh-height reservation
// (_reserveFreshHeights) used to come off two frames after the landing wherever
// the card was. A fresh slab card never rendered under content-visibility:auto,
// so it has no remembered size, and the frame its override came off laid it out
// at its lock size — measured on this fixture: a 407 px slab read 10 px and
// scrollTop swung 562 → 168 → 562 inside one page-up landing. Any layout read in
// that frame (the keep zone's _cardPositions, the scroll handler, the pin) saw a
// geometry the reader never did; the heavy tier caught it as a downward gesture
// whose trim took the reader's top card (red on the first attempt of both .160
// integration runs, green on every retry). The leg: page-up landings driven by
// the view's own _extendTop under a synthetic 3-frame main-thread stall starting
// in the landing's frame, a per-rAF logger reading every fresh card's height
// after EVERY rAF callback (the release callback included), judged against the
// settled heights for cards inside the TRIM KEEP ZONE (viewport ± one viewport);
// the reader's card must survive every landing. The control swaps the pre-fix
// two-frame release onto the same view (an own property over the prototype).
// THE 0 px WAS A FLEX SHRINK (ci358-reds): the list is a flex column and a card under content-visibility:auto is
// size-contained (automatic minimum 0), so the release frame's NEW lock was shrunk to nothing — once .chat-msg is
// flex-shrink 0 even the pre-fix release lays no fresh card out off its height (measured: 0 of 11 landings). The control
// therefore restores the pre-fix WORLD — the two-frame release AND the base's shrinkable cards (`flex-shrink: 1`, last in
// the cascade). (主开发 r14850 (f): the pre-fix release ALONE on today's shrink-proof list was run too and only printed — its landings'
// lines, no judgment; a leg that prints and judges nothing is no leg, and it is out.)
// A CARD WHOSE PICTURE IS STILL ON ITS WAY is counted apart, not judged (lane lg-vault-file, E8 unit 11): a prompt's picture has no height
// before it is drawn (89 px, then 298), whatever the release does, and no lock is on that card (its override stands). This scene met one
// once a view's pages were counted in the view's own list: before, its first page down was answered from a list one card shorter
// («total 3784» where the view had opened at 3785), so other cards came. Its reads are printed; the control's cards at 0 and 2 px hold none.
// On a red, the first offending frame's geometry is printed — the evidence.
const RELEASE_LEG = (control, shrink = control) => `(async () => {
  const v = window.__v, list = v._messageList, ch = list.clientHeight;
  if (${shrink}) { const st = document.createElement('style'); st.id = 'cp-shrink-ctl'; st.textContent = '.chat-msg { flex-shrink: 1; }'; document.head.appendChild(st); }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const raf0 = window.requestAnimationFrame;
  const proto = Object.getPrototypeOf(v)._reserveFreshHeights;
  const PRE_FIX = function (els) {
    if (!els?.length || this._readOnly || this._container?.classList.contains('chat-no-content-visibility')) return;
    for (const el of els) el.style.contentVisibility = 'visible';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (this._disposed) return;
      for (const el of els) if (el.style.contentVisibility === 'visible') el.style.contentVisibility = '';
    }));
  };
  const base = ${control} ? PRE_FIX : proto;
  let stalled = 0;
  v._reserveFreshHeights = function (els, o) {
    const r = base.call(this, els, o);
    let n = 3; const spin = () => { const e = performance.now() + 45; while (performance.now() < e); stalled++; if (--n > 0) raf0.call(window, spin); };
    raf0.call(window, spin);
    return r;
  };
  const topCard = () => { const st = list.scrollTop; for (const c of list.children) { if (c.classList.contains('chat-msg') && c.offsetHeight > 0 && c.offsetTop + c.offsetHeight > st) return c; } return null; };
  const out = [];
  // 6 page-up landings (then the product's bottom trim leaves the window short of the tail), then 5
  // page-DOWN landings parked at the DOM's bottom — where the fresh slab lands ON
  // SCREEN, the case the two-frame release re-locked in view
  const plan = ['up', 'up', 'up', 'up', 'up', 'up', 'down', 'down', 'down', 'down', 'down'];
  try {
    for (const dir of plan) {
      if (dir === 'up' && v._windowStart <= 0) continue;
      if (dir === 'down' && v._windowEnd >= v._total) {
        // leave the live tail the way an upward reader does: park at the top, the product's own bottom trim
        list.scrollTop = 0; await sleep(400); v._trimBottom(); await sleep(300);
        if (v._windowEnd >= v._total) continue;
      }
      if (dir === 'down') { list.scrollTop = list.scrollHeight - list.clientHeight; await sleep(700); }
      const old = new Set(list.children);
      const reader = topCard();
      const log = [];
      const snap = () => {
        const st = list.scrollTop;
        const fresh = [];
        for (const c of list.children) if (!old.has(c) && c.classList.contains('chat-msg')) fresh.push({ c, h: c.offsetHeight, top: c.offsetTop - st, cv: c.style.contentVisibility ? 'V' : '.', pic: [...c.querySelectorAll('img')].some((i) => !i.naturalHeight) });
        log.push({ t: Math.round(performance.now()), st: Math.round(st), sh: list.scrollHeight, fresh, readerIn: reader ? reader.isConnected : true, readerAt: reader && reader.isConnected ? Math.round(reader.offsetTop - st) : null });
      };
      window.requestAnimationFrame = (cb) => raf0.call(window, (ts) => { cb(ts); snap(); });
      const ws0 = v._windowStart, we0 = v._windowEnd;
      try { if (dir === 'up') await v._extendTop(); else await v._extendBottom(); await sleep(900); }
      finally { window.requestAnimationFrame = raf0; }
      snap();
      const fin = log[log.length - 1];
      const settled = new Map(fin.fresh.map((f) => [f.c, f.h])), came = new Set(fin.fresh.filter((f) => !f.pic).map((f) => f.c)); // came: its pictures stand there at the end
      let first = null, nBad = 0, nScreen = 0, nPic = 0;
      for (const l of log) {
        const all = l.fresh.filter((f) => settled.has(f.c) && Math.abs(f.h - settled.get(f.c)) > 2 && f.top + f.h > -ch && f.top < 2 * ch), off = all.filter((f) => !f.pic || !came.has(f.c));
        if (all.length > off.length) nPic++;
        if (!off.length) continue;
        nBad++;
        const vis = (f) => f.top + Math.max(f.h, 1) > 0 && f.top < ch; // in THAT frame's geometry: a card whose box (or 0 px line) lies in the viewport
        const onScreen = off.some(vis);
        off.sort((a, b) => vis(b) - vis(a));
        if (onScreen) nScreen++;
        if (!first || (onScreen && !first.onScreen)) first = { t: l.t, st: l.st, sh: l.sh, settledSt: fin.st, settledSh: fin.sh, readerAt: l.readerAt, cv: l.fresh.map((f) => f.cv).join(''), onScreen, cards: off.slice(0, 6).map((f) => ({ top: f.top, h: f.h, settled: settled.get(f.c), cv: f.cv, cls: f.c.className.replace('chat-msg ', '').slice(0, 32) })) };
      }
      out.push({ dir, ws: [ws0, v._windowStart], we: [we0, v._windowEnd], frames: log.length, fresh: fin.fresh.length, nBad, nScreen, nPic, first, readerLost: log.some((l) => !l.readerIn), readerAt: [log[0]?.readerAt, fin.readerAt] });
    }
  } finally { delete v._reserveFreshHeights; window.requestAnimationFrame = raf0; document.getElementById('cp-shrink-ctl')?.remove(); }
  return { ch, stalled, landings: out };
})()`;
const releaseLeg = async (control, shrink = control) => {
  await pageReady(PORT, 'release ' + (control ? 'control' : 'fix'));
  await bootRestored('release ' + (control ? 'control' : 'fix'));
  const opened = await openHuge('huge release ' + (control ? 'control' : 'fix'), `[release ${control ? 'control' : 'fix'}] the open`);
  if (!opened?.ok) return { opened };
  return { opened, ...(await evaljs(RELEASE_LEG(control, shrink))) };
};
console.log('§4e the release frame (B-1192): a paging landing under a 3-frame stall never lays a fresh slab card out ON SCREEN at a height the reader does not see');
{
  const fix = await releaseLeg(false);
  const L = fix.landings || [];
  const line = (tag, l) => `    [${tag}] ${l.dir.padEnd(4)} landing ws ${l.ws[0]}→${l.ws[1]} we ${l.we[0]}→${l.we[1]}: ${l.fresh} fresh cards, ${l.frames} rAF reads, ${l.nScreen} read(s) with a fresh card ON SCREEN off its settled height, ${l.nBad} in the keep zone (informational — off screen, absorbed by scroll anchoring)${l.nPic ? `, ${l.nPic} with a picture still on its way (not judged)` : ''}, reader ${l.readerLost ? 'LOST' : 'kept'}${l.first ? ` — first: st ${l.first.st} (settles at ${l.first.settledSt}), sh ${l.first.sh} (settles at ${l.first.settledSh}), ${JSON.stringify(l.first.cards.slice(0, 2))}` : ''}`;
  for (const l of L) console.log(line('fix', l));
  const up = L.filter((l) => l.dir === 'up'), down = L.filter((l) => l.dir === 'down');
  check(`§4e the leg ran: ≥ 3 page-up and ≥ 2 page-down landings with fresh cards under the stall (${up.length} up, ${down.length} down, ${fix.stalled} stalled frames)`, up.length >= 3 && down.length >= 2 && gateOf(L.every((l) => l.fresh > 0)) && fix.stalled >= 3 * L.length, JSON.stringify(fix.opened || fix).slice(0, 400));
  const bad = L.filter((l) => l.nScreen);
  check('§4e no fresh slab card ON SCREEN is ever laid out at a height other than its settled one — in its release frame or any other (the override comes off only once the card has left the viewport; a picture still on its way is counted apart)', gateOf(L.length) && !bad.length, 'first offending frame (evidence): ' + JSON.stringify(bad[0]?.first));
  check('§4e the reader\'s card survives every landing', gateOf(L.length) && !L.some((l) => l.readerLost), JSON.stringify(L.map((l) => l.readerAt)));
  // THE RULE UNDER IT (ci358-reds): no card of the list may shrink — every .chat-msg computes flex-shrink 0
  const shrinkable = await evaljs(`(() => { const all = [...document.querySelectorAll('.chat-message-list > .chat-msg')]; return { n: all.length, shrink: all.filter((e) => getComputedStyle(e).flexShrink !== '0').length }; })()`);
  check(`§4e every card of the list computes flex-shrink 0 — a flex column never shrinks a size-contained card to nothing (${shrinkable?.shrink} of ${shrinkable?.n} could)`, shrinkable?.n > 0 && shrinkable.shrink === 0, shrinkable);
  const ctl = await releaseLeg(true);
  const C = ctl.landings || [];
  for (const l of C) console.log(line('control: pre-fix release + shrinkable cards', l));
  check(`§4e NEGATIVE CONTROL: the pre-fix world (the two-frame release + cards a flex column may shrink) on the same view lays a fresh card out ON SCREEN off its height (${C.filter((l) => l.nScreen).length} of ${C.length} landings) — the leg sees the defect`, C.length >= 5 && verdictOf(C.some((l) => l.nScreen)), JSON.stringify(ctl.opened || C).slice(0, 400));
}

// ── 4g. THE NOTCH INSIDE THE LOAD LOCK (B-8c25 — this suite's red on the 2.369.195 mirror, passed on retry:
// `up-fast-3: landed at scrollTop 31 (inside the 100 px pageUp band) with 2472 messages and the gap still
// above`). An extend holds `_loading` 300 ms past its landing; a notch in that window that the browser can
// deliver scrolls natively into the scroll handler's pageUp band, the handler (locked) pages nothing, and the
// lift re-checked only the very edge (`scrollTop < 10`, and only for a notch it saw as an edge notch) — the
// reader parked at the top of the slab with history above. A fling's last notch landing in that window is
// timing (the runner's two starved cores); here it is CONSTRUCTED: one real notch from the top edge starts an
// extendTop, the page catches its landing while the lock still holds and puts the view at LOCK_PROBE_ST
// (a write — no input), and ONE real 120 px notch lands it inside the band, off the edge. The CONTROL is the
// same leg with the lift's re-taken decision neutered on the instance (`_lockSkippedPageUp` → false) — the
// pre-fix lift exactly (that predicate is the fix's only new branch). Judged by the judge's own band rule.
const LOCK_PROBE_ST = 170;
const lockProbe = async (control) => {
  const label = control ? 'control' : 'fix';
  await pageReady(PORT, 'lock ' + label);
  await bootRestored('lock ' + label);
  const opened = await openHuge('huge lock ' + label, `[lock ${label}] the open`);
  if (!opened?.ok) return { opened, rows: [] };
  if (control) await evaljs('(() => { window.__v._lockSkippedPageUp = () => false; return 1; })()');
  const pt = (await evaljs(WHEEL_POINT_SOURCE('up', 2400))) || { x: Math.round(opened.rect.x + opened.rect.w / 2), y: Math.round(opened.rect.y + opened.rect.h / 2) };
  const wheel = (dy) => cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: pt.x, y: pt.y, deltaX: 0, deltaY: dy });
  // leave the live tail with the product's own paging (history below AND above the window)
  for (let k = 0; k < 20; k++) { await wheel(-720); await sleep(400); const s = await evaljs('({ we: window.__v._windowEnd, total: window.__v._total })'); if (s.we < s.total) break; }
  const rows = [];
  for (let a = 0; a < 2; a++) {
    await sleep(2000);   // past every paging gate's horizon
    await evaljs('(() => { window.__list.scrollTop = 5; return 1; })()'); await sleep(300);
    const before = await snap(); const mark = before.ringSeq;
    const landing = evaljs(`(async () => { const v = window.__v, l = window.__list; const t0 = performance.now(); let seen = false;
      while (performance.now() - t0 < 5000) { await new Promise((r) => requestAnimationFrame(r)); if (v._extendingTop) seen = true;
        if (seen && !v._extendingTop && v._loading) { const st0 = Math.round(l.scrollTop); l.scrollTop = ${LOCK_PROBE_ST}; window.__lockNotch = null;
          l.addEventListener('wheel', () => { window.__lockNotch = { loading: v._loading ? 1 : 0 }; }, { capture: true, once: true, passive: true });
          return { ok: true, st0, ws: v._windowStart }; } }
      return { ok: false, seen, loading: v._loading ? 1 : 0 }; })()`);
    await wheel(-120);   // the edge notch: starts the extendTop
    const landed = await landing;
    if (!landed?.ok) { rows.push({ landed }); continue; }
    await wheel(-120);   // THE NOTCH INSIDE THE LOCK
    await sleep(2200);
    const after = await snap(); const ring = await ringSince(mark);
    const notch = await evaljs('window.__lockNotch');
    const pre = !!(notch && notch.loading === 1);
    const parked = after.st < PAGE_UP_BAND_PX && historyAbove(after) && !after.loading;
    const tags = {}; for (const e of ring) tags[e.tag] = (tags[e.tag] || 0) + 1;
    rows.push({ landed, pre, parked, after, lockBand: tags.lockBand || 0 });
    console.log(`    [${label} ${a + 1}] landing st ${landed.st0} → view put at ${LOCK_PROBE_ST} inside the lock → one 120 px notch delivered ${pre ? 'WHILE LOCKED' : 'after the lock (precondition missed)'} → settled st ${after.st} ws ${after.ws} loading ${after.loading}: ${parked ? 'PARKED IN THE pageUp BAND with history above' : 'paged on'}  ring: ${Object.entries(tags).filter(([k]) => k !== 'axBand').map(([k, v]) => k + (v > 1 ? '×' + v : '')).join(' ')}`);
  }
  return { opened, rows };
};
console.log('§4g the notch inside the load lock (B-8c25): a real notch that scrolls into the pageUp band while a landing\'s lock holds still pages');
{
  const F = await lockProbe(false);
  const fr = (F.rows || []).filter((r) => r.pre);
  check(`§4g the leg ran on the fix: the notch was delivered inside the lock in ≥ 1 of 2 attempts (${fr.length})`, fr.length >= 1, JSON.stringify(F.opened?.ok ? F.rows.map((r) => r.landed) : F.opened));
  check('§4g on the fix the lift re-takes the skipped decision: the view never parks inside the pageUp band with history above (the extend runs from the lift — `lockBand` in the ring)', fr.length >= 1 && verdictOf(fr.every((r) => !r.parked && r.lockBand >= 1)), JSON.stringify(fr.map((r) => ({ st: r.after.st, ws: r.after.ws, lockBand: r.lockBand }))));
  const C = await lockProbe(true);
  const cr = (C.rows || []).filter((r) => r.pre);
  check(`§4g NEGATIVE CONTROL: with the lift's re-taken decision neutered (the pre-fix lift) the same notch PARKS the reader inside the band with history above (${cr.filter((r) => r.parked).length} of ${cr.length} attempts) — the leg sees the defect`, cr.length >= 1 && verdictOf(cr.some((r) => r.parked)), JSON.stringify(cr.map((r) => ({ st: r.after.st, ws: r.after.ws }))));
}

// ── 4d. THE PRE-FIX CONTROL: the same fixture and gestures on a scratch copy of
// the client whose two rules are patched out — the trim's keep zone (back to
// BY COUNT) and the pin predicate's `windowEnd ≥ total` term. The control must
// REPRODUCE the incident's numbers (a jump back on an upward gesture, a pin or
// bottom landing mid-history on a downward one); a control that passes the
// legs means the legs test nothing. The patch is by exact strings, so a
// refactor of the fix fails here loudly instead of silently unpatching.
// ① is judged on the plan's up rows; ② on the CONSTRUCTED probe (pinProbe,
// 2.369.155) — the plan's down rows settled pinned locally and unpinned on the
// Actions runner, so a ② judged on them was a coin toss, not a control.
console.log('§4d pre-fix control: the same legs on a copy with the keep zone and the pin predicate patched out must reproduce the incident');
{
  const CONTROL_PATCHES = [
    // the trims back to BY COUNT (the zone break removed on both edges)
    ["if (n >= must && pos[i].top < zone.bottom) break;", "/* control: by count */"],
    ["if (n >= must && pos[i].bottom > zone.top) break;", "/* control: by count */"],
    // the grow rule back to the WHOLE window's height (2.369.129) — what let a count trim's collapsed remainder refill and trim again
    ["const short = above < this._messageList.clientHeight;", "const short = this._messageList.scrollHeight < this._messageList.clientHeight * 2;"],
    // the anchor back to the list's first child at the top edge (the seek sentinel in a huge session)
    ["const skip = (c) => runChrome(c) || c._isSeekSentinel;", "const skip = (c) => runChrome(c);"],
    // the pin predicate without windowEnd ≥ total
    ["return !this._teleported && this._windowEnd >= this._total && scrollHeight - scrollTop - clientHeight < 50;", "return !this._teleported && scrollHeight - scrollTop - clientHeight < 50;"],
    // r1's overshoot carry off (the layered-guard rule: a new layer is stripped from the older layer's control —
    // a crossing wheel-down now pages the DOM edge from the wheel handler before the mid-history pin can stick,
    // which masked ② on the control), back to the edge-only carry the g2 control went red with
    ["if (e.deltaY < 0 && (roomUp < 10 || px > roomUp)) {", "if (e.deltaY < 0 && roomUp < 10) {"],
    ["&& (roomDown < 10 || px > roomDown)\n", "&& roomDown < 10\n"], // the condition continues on its next line since 2.369.346 (nothing later ⇒ no carry, inc-mvl02dkn-gop0)
    ["} else if (over > 0 && this._notchGoes() && ", "} else if (false && "],   // …and what a notch leaves over far from the edge (r19125): a layer of the same carry
    ["  _addWheelCarry(dir, px) {", "  _addWheelCarry(dir, px) { px = Math.abs(px) + this._messageList.scrollTop; /* control: the whole notch, edge-only */"],
  ];
  const [CPORT] = await freePorts(1);
  const cwt = scratch('chatpage-control');
  try { execSync(`git worktree remove --force ${cwt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  execSync(`git worktree add --detach ${cwt} HEAD`, { cwd: repo, stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${cwt}/${f} && cp -r ${repo}/${f} ${cwt}/${f}`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(cwt, 'node_modules'));
  const cvPath = path.join(cwt, 'src/lib/chat-view.js');
  let src = fs.readFileSync(cvPath, 'utf8');
  let patched = 0;
  for (const [from, to] of CONTROL_PATCHES) { const k = src.split(from).length - 1; if (k === 1) { src = src.replace(from, to); patched++; } }
  check(`control setup: all ${CONTROL_PATCHES.length} patch anchors found exactly once in the fix (a control that cannot be built proves nothing)`, patched === CONTROL_PATCHES.length, `${patched} patched`);
  fs.writeFileSync(cvPath, src);
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: cwt, stdio: 'ignore' });
  // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
  const csrv = spawn(process.execPath, ['server.js'], { cwd: cwt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(CPORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: 'ignore' });
  const prevCleanup = cleanup;
  const cleanupControl = () => { endsOf([cwt]); try { csrv.kill('SIGKILL'); } catch {} try { execSync(`git worktree remove --force ${cwt}`, { cwd: repo, stdio: 'ignore' }); } catch {} };
  process.on('exit', cleanupControl);
  check('control: the patched copy\'s server answered', verdictOf(await serverUp(CPORT)));
  await pageReady(CPORT, 'control');
  await bootRestored('control');
  const CONTROL_PLAN = [['up-slow-1', 'up', 'slow'], ['up-slow-2', 'up', 'slow'], ['up-mid-1', 'up', 'mid'], ['up-mid-2', 'up', 'mid'], ['up-fast-1', 'up', 'fast'], ['up-fast-2', 'up', 'fast'],
    ['down-mid-1', 'down', 'mid'], ['down-mid-2', 'down', 'mid'], ['down-fast-1', 'down', 'fast'], ['down-fast-2', 'down', 'fast'], ['down-fast-3', 'down', 'fast'], ['down-fast-4', 'down', 'fast']];
  const ctl = await runGestures(CONTROL_PLAN, 'control');
  check('control: the fixture opened on the patched copy', gateOf(ctl.opened?.ok) && verdictOf(ctl.opened.armed), JSON.stringify(ctl.opened));
  if (ctl.opened?.ok) {
    const R = ctl.rows, allTags = R.flatMap((r) => r.ring);
    const jumps = R.filter((r) => r.dir === 'up' && r.verdict.reasons.some((x) => /further|gone from the DOM|pageUp band/.test(x)));
    const countTrims = allTags.filter((e) => e.tag === 'anchorLost' && e.why === 'removed').length + allTags.filter((e) => e.tag === 'extendTop:done' && !e.anchored && e.st === 0).length;
    check(`NEGATIVE CONTROL ①: with the trim back to BY COUNT an upward gesture JUMPS by the rules themselves (${jumps.length} of ${R.filter((r) => r.dir === 'up').length} up gestures violate; anchor-lost / st-0 landings in the ring: ${countTrims}) — the rule can go red`, jumps.length >= 1 && countTrims >= 1, R.filter((r) => r.dir === 'up').map((r) => r.name + ' dev=' + (r.after.topDev == null ? 'gone' : r.after.topDev - (-r.wheelPx)) + ' ws ' + r.before.ws + '→' + r.after.ws).join('\n    '));
    // the plan's own down rows are TIMING-DEPENDENT evidence for ② (the mirror: repins every run, rows that settle
    // unpinned) — printed, never judged; the constructed probe below is the control
    const teleports = R.filter((r) => r.dir === 'down' && r.verdict.reasons.some(TELEPORT));
    console.log(`  (informational) the plan's down rows: ${teleports.length} violate ②; repins with we < total in the plan's ring: ${allTags.filter((e) => e.tag === 'repin' && e.we < e.total).length}`);
  }
  // NEGATIVE CONTROL ② — the constructed probe on the patched copy (see pinProbe)
  const p = await pinProbe(CPORT, 'control');
  check(`NEGATIVE CONTROL ② precondition held: a partial window with the viewport parked ${PROBE_D} px above the DOM's bottom, unpinned, idle (${JSON.stringify(p.pre || p.opened)})`, !!p.pre?.ok, JSON.stringify(p.pre || p.opened));
  if (p.row) check(`NEGATIVE CONTROL ②: without the windowEnd ≥ total term ONE notch across the pin band PINS the view in the middle of history by the rules themselves (${p.row.verdict.reasons.filter(TELEPORT).join('; ') || 'no ② reason'}; repins with we < total in the probe's ring: ${p.midRepins}) — the rule can go red`, gateOf(p.row.verdict.reasons.some(TELEPORT)) && p.midRepins >= 1, formatGesture(p.row, p.row.verdict));
  { // B-1279 / B-442c (主开发 r12761): the control hub's own, ended by identity while it lives (its worktree root), judged
    const first = endsOf([cwt]), again = endsOf([cwt]);
    check(`B-1279: what the control hub started is ended by identity while it lives — the shared end over its worktree named ${first.length} (the control hub ${csrv.pid} ${first.includes(csrv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(csrv.pid) && again.length === 0);
  }
  cleanupControl();
  process.off('exit', cleanupControl);
  void prevCleanup;
}

// ── 4f. FIRST PAINT BY TEXT COUNT (perf lane A, 2.369.167): the attach slab is a
// TEXT window (src/text-window.js), not tail(50). On the §1c fixture, opened
// exactly as §4c opens it, the view must — after attach and BEFORE any gesture —
// hold ≥ minText text cards (or, stopped by the growth budget, more than
// tail(50)), render at least as tall as tail(50) does (it is a superset of it),
// and obey THE RESCUE LAW: a first paint that fills its viewport pages nothing
// before the first gesture; one that does not gets exactly one rescue (autoFill,
// traced at sh ≤ ch). 2.369.167 r1: the lane's "≥ 2 viewports, no rescue" was a
// reading of THIS box's fonts on THIS box's fixture — the mirror measured 1.58
// (its system font sets the one-line cards shorter, and the fixture's tail
// differed: see huge-transcript-fixture.mjs, the stopping point) — a geometry
// the product never promised; the slab is chosen by TEXT, never by px.
// THE CONTROL is a scratch copy whose server keeps tail(50) (the client is the
// fix's): it must fail the text leg, or the legs test nothing.
// First paint (history-render-ms, kept on the view) and the attach frame's
// length (ws.js `__vsAttachFrames`) are printed; the frame is bounded.
console.log('§4f first paint by text count: the §1c attach slab holds ≥ minText text cards, renders at least as tall as tail(50) and obeys the rescue law; the control (server tail(50)) must fail the text leg');
{
  const TW_SRC = fs.readFileSync(path.join(repo, 'src/text-window.js'), 'utf8');
  const { TEXT_WINDOW } = require('../src/text-window.js');
  const FIRST = `(() => {
    const tw = (function () { const module = { exports: {} }; ${TW_SRC}; return module.exports; })();
    const v = window.__v, list = window.__list;
    const byId = new Map((v._messages || []).map((m) => [m.id, m]));
    const cards = [...list.querySelectorAll(':scope > .chat-msg:not(.chat-gap-msg)')];
    const ring = v._traceRing || [];
    const frames = (window.__vsAttachFrames || []).filter((f) => f.sid === v.sessionId);
    return { renderMs: v._lastHistoryRenderMs == null ? null : Math.round(v._lastHistoryRenderMs), n: cards.length, textCards: cards.filter((c) => tw.isTextCard(byId.get(c.dataset.msgId))).length,
      sh: list.scrollHeight, ch: list.clientHeight, autoFill: ring.filter((e) => e.tag === 'autoFill').length, fill: ring.filter((e) => e.tag === 'autoFill').map((e) => ({ sh: e.sh, ch: e.ch })), grown: ring.filter((e) => e.tag === 'extendTop:grown').length,
      extends: ring.filter((e) => e.tag === 'extendTop:done').length, ws: v._windowStart, total: v._total, frame: frames[frames.length - 1] || null, frames: frames.length };
  })()`;
  const firstPaint = async (port, label) => {
    await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/` });
    // 主开发 r14850 (b): polled each 50 ms, its bound the clock it was (60 polls of 400 ms: 24 s); the boot's own fact in place of the 1.5 s
    for (const end = Date.now() + 24000; Date.now() < end;) { if (await evaljs('!!(window.app && window.app.ready && window.app.wm)').catch(() => false)) break; await sleep(50); }
    await bootRestored('first paint ' + label);
    const opened = await openHuge('huge first ' + label, `[${label}] the first paint's open`);
    if (!opened?.ok) return { opened };
    const m = await evaljs(FIRST);
    console.log(`  [${label}] first paint ${m.renderMs} ms; ${m.n} cards (${m.textCards} text) = window ${m.ws}..${m.total}; sh/ch ${m.sh}/${m.ch} = ${(m.sh / m.ch).toFixed(2)}; autoFill ${m.autoFill}, grown ${m.grown}, extends ${m.extends}; attached frame ${m.frame ? (m.frame.len / 1024).toFixed(0) + ' KB / ' + m.frame.n + ' records' : 'NOT SEEN'}`);
    return { opened, m };
  };
  // THE RESCUE LAW (_shortViewNeedsFill / _scheduleAttachFill): no rescue ⇔ the first paint filled its viewport
  const rescueLaw = (m) => m.autoFill === 0 ? (m.sh > m.ch && m.extends === 0 && m.grown === 0) : (m.autoFill === 1 && m.fill[0].sh <= m.fill[0].ch && m.extends >= 1);
  const fix = await firstPaint(PORT, 'fix');
  check('§4f the fix opened the §1c fixture and saw its attached frame', !!fix.m && !!fix.m.frame, JSON.stringify(fix.opened));
  if (fix.m) {
    const m = fix.m;
    check(`§4f …and obeys the rescue law (sh/ch ${m.sh}/${m.ch} = ${(m.sh / m.ch).toFixed(2)}; autoFill ${m.autoFill}${m.fill.length ? ' at ' + m.fill.map((f) => f.sh + '/' + f.ch).join(' ') : ''}; extends ${m.extends}) — a first paint that fills its viewport pages nothing before the first gesture, one that does not gets exactly one rescue`, verdictOf(rescueLaw(m)), JSON.stringify(m));
    check(`§4f the attached frame is bounded: ${(m.frame.len / 1048576).toFixed(2)} MB ≤ 1.9 MB and the slab ≤ maxRecords (${m.frame.n}) (the tight bound — ≤ 128 KiB over tail(50) — is asserted against the control below)`, m.frame.len <= 1.9 * 1048576 && m.frame.n <= TEXT_WINDOW.maxRecords, JSON.stringify(m.frame));
    // the reconnect no-op (2.369.2) with the bigger slab: a SECOND attach of the same conversation (the reconnect
    // re-attach's round trip, sent by hand — the reconnect ladder skips read-only windows, and this view-only
    // window has no live session to re-attach) must ship the SAME slab, and loadHistory must skip the rebuild. It says `seen`, as the
    // page's own ask does of a window somebody looks at
    const re = await evaljs(`(async () => {
      const v = window.__v, mark = v._traceSeq || 0;
      const d = await new Promise((resolve) => {
        const h = (m) => { if (m.type === 'attached' && m.sessionId === v.sessionId) { window.app.ws.offGlobal(h); resolve(m); } };
        window.app.ws.onGlobal(h);
        window.app.ws.send({ type: 'attach', sessionId: v.sessionId, seen: true, viewOnly: true, backend: 'claude', backendSessionId: ${JSON.stringify(SID3)}, claudeSessionId: ${JSON.stringify(SID3)}, cwd: ${JSON.stringify(CWD)} });
        setTimeout(() => { window.app.ws.offGlobal(h); resolve(null); }, 30000);
      });
      if (!d) return { ok: false };
      const cur = v._messages || [];
      const same = d.messages.length === cur.length && d.messages[0]?.id === cur[0]?.id && d.messages[d.messages.length - 1]?.id === cur[cur.length - 1]?.id;
      v.loadHistory(d.messages, d.totalCount, false, { chatStatus: d.chatStatus });
      const ring = (v._traceRing || []).filter((e) => e.seq > mark);
      return { ok: true, n: d.messages.length, total: [d.totalCount, v._total], same, skip: ring.some((e) => e.tag === 'loadHistory:identical-skip') };
    })()`);
    console.log(`  [fix] second attach: ${re.n} records, same slab ${re.same}; identical-skip ${re.skip}`);
    check('§4f a second attach of the same conversation ships the SAME slab (the window is a pure function of the list) and loadHistory skips the rebuild (2.369.2 stays reachable)', gateOf(re.ok) && gateOf(re.same) && re.n === m.frame.n && verdictOf(re.skip), JSON.stringify(re));
    // ── A VIEW COUNTS ITS OWN READ, BY A REAL PAGE (E8 cut (ii) unit 11; 主开发 r16682 (9), lane lg-vault-file; the rule and its reds: test-view-own-read and -asks). The window pages up
    // by the mark its attach handed it. Then the file is another one of the same bytes, as a sync leaves it: the next page is refused by name, the window is drawn anew ONCE, keeps
    // the reader's place where the new cards hold it and says so in a passing line where they do not, and pages on by the mark of its new list
    const at = await evaljs(`(() => {
      const v = window.__v; v._readOnly = true;   // a view it is: the open took it for a running one's look
      const log = window.__own = { asked: [], words: [], mark: v._residentMark || null, laid: [], total: v._total }, fetch0 = window.fetch, say = v._showHistoryStatus, ends = (l) => l.slice(-20).map((m) => m.id);
      window.fetch = async (...a) => { const r = await fetch0(...a), u = new URL(String((a[0] && a[0].url) || a[0]), location.href), rs = u.searchParams.get('rs'); if (u.pathname === '/api/session-messages' && rs && !u.searchParams.get('turnmap')) { const b = await r.clone().json().catch(() => ({})); log.asked.push({ rs, refused: b.refused || null, n: (b.messages || []).length, off: Number(u.searchParams.get('offset')), ends: ends(b.messages || []) }); log.url = log.url || String(u); } return r; };
      // the cards on both sides of the place where the first page met the window's own, in ONE slab of the list the mark names
      window.__seam = async (at) => { const u = new URL(log.url); u.searchParams.set('offset', String(at - 20)); u.searchParams.set('limit', '40'); const b = await (await fetch0(u)).json(); return (b.messages || []).map((m) => m.id); };
      v._showHistoryStatus = function (text, ...x) { log.words.push(String(text)); return say.call(this, text, ...x); };
      // each time the cards are drawn anew: the card at the window's upper edge right before it, and where that very card stands right behind it, before a wheel can come in between (a picture's page and its landing are one go with the draw; the card above it may show in the list's own padding now)
      const edge = (id = null) => { const y = window.__list.getBoundingClientRect().top; for (const c of window.__list.querySelectorAll(':scope > .chat-msg')) { const r = c.getBoundingClientRect(); if (id ? c.dataset.msgId === id : r.height > 0 && r.bottom > y + 1) return { id: c.dataset.msgId, text: c.textContent.trim().slice(0, 160), top: Math.round(r.top - y) }; } return null; };
      const slab = v._layViewSlab; v._layViewSlab = function (m) { const row = { was: edge() }; log.laid.push(row); Promise.resolve().then(() => { row.now = row.was && edge(row.was.id); }); return slab.call(this, m); };
      const b = window.__list.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2), mark: log.mark, ws: v._windowStart, begins: v._messages.slice(0, 20).map((m) => m.id) };
    })()`);
    const ownNow = () => evaljs('(() => { const v = window.__v, o = window.__own; return { asked: o.asked, words: o.words, was: o.mark, mark: v._residentMark || null, laid: o.laid, total: [o.total, v._total], cards: window.__list.querySelectorAll(":scope > .chat-msg").length }; })()');
    const upUntil = async (pred, ms) => { let s = await ownNow(); for (const end = Date.now() + ms; !pred(s) && Date.now() < end; s = await ownNow()) { await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at.x, y: at.y, deltaX: 0, deltaY: -600 }); await sleep(60); } return s; };
    const paged = await upUntil((s) => s.asked.some((x) => x.n > 0), 20000);
    check('§4f a view pages up by the mark its attach handed it, and every page is answered', typeof at.mark === 'string' && at.ws > 0 && paged.asked.length > 0 && paged.asked.every((x) => x.rs === at.mark && x.refused === null && x.n > 0) && paged.laid.length === 0, JSON.stringify({ at, paged }));
    {
      const first = paged.asked.find((x) => x.n > 0) || {}, seam = await evaljs(`window.__seam(${at.ws})`);   // WHICH cards came (主开发 r16867 (S3)), not how many
      check('§4f …and the page is the cards right above the window\'s first one: the ids of both sides of that place are the list\'s own, in one slab, each once', first.off + first.n === at.ws && seam.length === 40 && new Set(seam).size === 40 && JSON.stringify(seam) === JSON.stringify([...(first.ends || []), ...at.begins]), JSON.stringify({ ws: at.ws, off: first.off, n: first.n, page: first.ends, begins: at.begins, seam }));
    }
    { const f = path.join(PROJ, `${SID3}.jsonl`); fs.copyFileSync(f, f + '.new'); fs.renameSync(f + '.new', f); }
    await upUntil((s) => s.mark && s.mark !== at.mark, 30000);   // the wheel goes on: until the new list is there it may ask by the old mark again, and is refused again, unseen
    // …then it rests till the cards are drawn anew. Where the reader's card is not among the newest ones, its page is asked for by the new mark FIRST, and nothing is laid under a wheel that turns (src/lib/chat-picture.js
    // _pictureSwap): a page by that mark is no draw yet. Only what is asked behind the draw is the paging on
    let drew = await ownNow(); for (const end = Date.now() + 20000; !drew.laid.length && Date.now() < end; drew = await ownNow()) await sleep(60);
    const byNew = (l) => l.filter((x) => x.rs !== at.mark), early = byNew(drew.asked).length;
    const on = await upUntil((s) => byNew(s.asked.slice(drew.asked.length)).some((x) => x.n > 0), 20000), refused = on.asked.filter((x) => x.refused), anew = byNew(on.asked), [drawn] = on.laid;
    const lost = on.words.filter((w) => w === 'This window lost its place in the history, so it is drawn again from the newest messages.').length, kept = !!drawn?.was?.id && !!drawn.now && drawn.was.text === drawn.now.text && Math.abs(drawn.was.top - drawn.now.top) <= 2;
    console.log(`  [fix] its own list: ${paged.asked.length} page(s) by the first mark, then ${refused.length} refused («${refused.map((x) => x.refused).join(' ')}»), drawn anew ${on.laid.length} time(s), the reader's card ${kept ? 'stands where it stood' : 'is not where it stood'}, the sentence ${lost} time(s), ${anew.length} page(s) by the new mark, ${early} of them before the draw; ${on.total.join(' -> ')} cards`);
    check('§4f …its file replaced by another of the same bytes: what it asks by the old mark is refused by name, the old cards stand till the new ones are drawn, ONCE, the reader\'s card stands where it stood (src/lib/chat-place.js, -picture.js) OR a passing line says once that the place is lost, and it pages on by the mark of its new list', refused.length > 0 && refused.every((x) => x.refused === 'resident-moved' && x.rs === at.mark) && on.laid.length === 1 && !!drawn?.was?.id && lost === (kept ? 0 : 1) && on.mark !== at.mark && anew.length > early && anew.every((x) => x.rs === on.mark && x.refused === null && x.n > 0)
      && on.total[0] === on.total[1] && on.cards > 10 && !on.words.includes('This history could not be read as this window shows it.'), JSON.stringify(on));
  }
  // THE CONTROL: the fix's client, a server whose attach paths keep tail(50)
  const [TPORT] = await freePorts(1);
  const twt = scratch('chatpage-tail50');
  try { execSync(`git worktree remove --force ${twt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  execSync(`git worktree add --detach ${twt} HEAD`, { cwd: repo, stdio: 'ignore' });
  for (const f of ['src', 'public', 'server.js']) execSync(`rm -rf ${twt}/${f} && cp -r ${repo}/${f} ${twt}/${f}`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(twt, 'node_modules'));
  const TAIL50 = [['src/ws-handler.js', 'session._normalizer.tailWindow(attachWindowOpts(data.slab))', 'session._normalizer.tail(50)'], ['src/ws-handler.js', 'messages: mm.tailWindow(attachWindowOpts(data.slab)), totalCount', 'messages: mm.tail(50), totalCount'], ['src/transcript-service.js', 'const newest = mm.tailWindow();', 'const newest = mm.tail(50);']];
  let tp = 0;
  for (const [f, from, to] of TAIL50) { const fp = path.join(twt, f); const src = fs.readFileSync(fp, 'utf8'); if (src.split(from).length === 2) { fs.writeFileSync(fp, src.replace(from, to)); tp++; } }
  check(`§4f control setup: all ${TAIL50.length} tail(50) anchors found exactly once (a control that cannot be built proves nothing)`, tp === TAIL50.length, `${tp} patched`);
  // 主开发 r14850 (d): THE CONTROL's CLIENT BY A FACT THE SUITE READS HERE, never a comment's say-so. The fix's client build (§2) wrote its
  // own list of inputs and outputs (its esbuild metafile). When none of the patched files is an input of that bundle AND every input
  // outside node_modules (the one shared link) reads byte for byte the same in this copy, the same command over the same inputs would
  // write the same client: the fix's outputs are copied. When the fact fails (a patched file is an input, an input differs or is missing,
  // or the list cannot be read) this copy builds its own client, as before. Either way the road taken is SAID
  {
    const patchedFiles = [...new Set(TAIL50.map(([f]) => f))];
    let meta = null; try { meta = JSON.parse(fs.readFileSync(FIX_CLIENT_META, 'utf8')); } catch { meta = null; }
    const inputs = meta && meta.inputs ? Object.keys(meta.inputs) : null, outputs = meta && meta.outputs ? Object.keys(meta.outputs) : [];
    const inBundle = inputs ? patchedFiles.filter((f) => inputs.includes(f)) : [];
    let nm = ''; try { nm = fs.realpathSync(path.join(repo, 'node_modules')) + path.sep; } catch { nm = ''; }
    const shared = (f) => f.startsWith('node_modules/') || (!!nm && path.resolve(wt, f).startsWith(nm));   // the one shared link, by its name or its real path
    const own = inputs ? inputs.filter((f) => !shared(f)) : [];
    const differ = own.filter((f) => { try { return !fs.readFileSync(path.join(wt, f)).equals(fs.readFileSync(path.join(twt, f))); } catch { return true; } });
    if (inputs && outputs.length && !inBundle.length && !differ.length) {
      for (const o of outputs) { fs.mkdirSync(path.dirname(path.join(twt, o)), { recursive: true }); fs.copyFileSync(path.join(wt, o), path.join(twt, o)); }
      console.log(`  [control tail(50)] its client COPIED from the fix's build (${outputs.join(', ')}): none of the patched files (${patchedFiles.join(', ')}) is an input of that bundle and its ${own.length} inputs outside node_modules read byte for byte the same here (the build's own list: ${inputs.length} inputs)`);
    } else {
      console.log(`  [control tail(50)] its client BUILT here — the copy's fact did not hold: ${!inputs ? 'the fix build\'s list of inputs could not be read' : !outputs.length ? 'that list names no output' : inBundle.length ? 'a patched file is an input of the bundle (' + inBundle.join(', ') + ')' : differ.length + ' input(s) differ here (' + differ.slice(0, 3).join(', ') + ')'}`);
      execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: twt, stdio: 'ignore' });
    }
  }
  // B-1279 hub slice A1 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
  const tsrv = spawn(process.execPath, ['server.js'], { cwd: twt, env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(TPORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1' }, stdio: 'ignore' });
  const cleanupTail = () => { try { tsrv.kill('SIGKILL'); } catch {} try { execSync(`git worktree remove --force ${twt}`, { cwd: repo, stdio: 'ignore' }); } catch {} };
  process.on('exit', cleanupTail);
  for (let i = 0; i < 40; i++) { try { await fetch(`http://127.0.0.1:${TPORT}/api/home`); break; } catch { await sleep(250); } }
  const ctl = await firstPaint(TPORT, 'control tail(50)');
  check('§4f control: the fixture opened on the tail(50) copy', !!ctl.m && !!ctl.m.frame, JSON.stringify(ctl.opened));
  if (ctl.m) {
    const m = ctl.m;
    check(`NEGATIVE CONTROL §4f: tail(50) ships 50 records holding fewer than minText text cards (${m.textCards}) — the text leg can go red`, m.frame.n === 50 && m.textCards < TEXT_WINDOW.minText, JSON.stringify(m));
    check(`§4f control: tail(50) obeys the same rescue law (sh/ch ${(m.sh / m.ch).toFixed(2)}; autoFill ${m.autoFill}) — the law is the client's, whatever the slab`, verdictOf(rescueLaw(m)), JSON.stringify(m));
    if (fix.m) check(`§4f the text window renders at least as tall as tail(50) — it is a superset of it (${fix.m.sh} px vs ${m.sh} px in the same ${m.ch} px list)`, fix.m.sh >= m.sh - 2 && Math.abs(fix.m.ch - m.ch) <= 2, JSON.stringify({ fix: [fix.m.sh, fix.m.ch], ctl: [m.sh, m.ch] }));
    // perf r1: the window is bounded by GROWTH (≤ maxGrowthBytes past the floor), so on a cut whose next
    // records past the budget are heavy it may stop short of minText — it must then still hold MORE text than
    // tail(50) and have paid at most the growth budget over the control's frame (same turnMap, same live facts)
    if (fix.m && fix.m.frame && m.frame) {
      const extra = fix.m.frame.len - m.frame.len;
      check(`§4f the attach slab holds ≥ minText (${TEXT_WINDOW.minText}) text cards, or — stopped by the growth budget — more than tail(50) (${fix.m.textCards} vs ${m.textCards}) for ≤ maxGrowthBytes over the control's frame (+${(extra / 1024).toFixed(0)} KB ≤ ${TEXT_WINDOW.maxGrowthBytes / 1024} KB)`,
        (fix.m.textCards >= TEXT_WINDOW.minText || fix.m.textCards > m.textCards) && extra <= TEXT_WINDOW.maxGrowthBytes * 1.02, JSON.stringify({ fix: fix.m.frame, ctl: m.frame }));
    }
    if (fix.m) console.log(`  first paint fix ${fix.m.renderMs} ms vs control ${m.renderMs} ms; attached frame fix ${(fix.m.frame.len / 1024).toFixed(0)} KB vs control ${(m.frame.len / 1024).toFixed(0)} KB (×${(fix.m.frame.len / m.frame.len).toFixed(1)}); text cards ${fix.m.textCards} vs ${m.textCards}; sh/ch ${(fix.m.sh / fix.m.ch).toFixed(2)} vs ${(m.sh / m.ch).toFixed(2)}; rescue ${fix.m.autoFill}/${m.autoFill}`);
  }
  cleanupTail();
  process.off('exit', cleanupTail);
}

// ── §4i E1 «THE SEAM TELLS THE TRUTH», PICTURED (主开发 r7068 / r7081; r7403 (1): the unit's own scene, its shots with its line).
// A transcript past the 32 MiB tail whose OLDER part is short lines (three older pages of 2000) and whose newest 34 MiB are turns
// with a large tool output (the resident holds few cards: the wheel reaches its top in a few notches). THE PLANTS, said as plants:
// a copy's mode set to 000 — (a) AFTER its window opened (the probe answered; the older page's read fails), (b) BEFORE (the probe's
// read fails) — and put back after. Every step is a real wheel notch or a real press; every wait is a FACT (a row drawn with its
// words, a probe latched or answered, older cards landed). The reds live in the unit's legs (test-history-seam §8, test-history-seam-heavy ④).
// (c) 主开发 r7942: a conversation on a PAIRED MACHINE THAT DOES NOT ANSWER (a dial machine that never dials, added through the hub's
// own door and removed after — said as a plant): its history window says «not loaded» with the machine's cause, never the empty
// sentence (its red: test-history-seam §11). 主开发 r8097 (L1): while a window's «not loaded» line stands over an empty window it
// ALONE speaks — the wheel at the top draws no retry row and says no «No earlier messages», and nothing is probed for it.
// (d) 主开发 r8154 (2): THE ONE END — a transcript that ENDS on a rewound row: its cut is drawn by the window's own (async) load.
// (e) E4 stage 1 (主开发 r8154): an older page's tool call whose result lies on a LATER page (here: inside
// the resident) is drawn WITH its result — the range's cards, as the whole conversion draws them (E1's slab drew it «running…»: its red
// is test-range-identity §13, the slab's copy pending, the range's complete). THE SLAB's RESULTS (主开发 r10436 / r10571): a page
// asked before the walk is home (a slow runner) is E1's slab, which now draws the call WITH
// its result too (its red: test-slab-results §4, the column cut) — (e) reads green on either road.
// (f) 主开发 r8943 (1) / (3), r9089 (5): an older page the hub drew BY ITSELF says so in plain words where it begins — a conversation
// past the walk's budget and a walk still reading (here two such pages) ONCE, and only at a page with a subagent or a workflow that still says it is running (主开发 r18009). THE PLANT, said
// as a plant: the answer's word (`cards`) and one card's running helper set in the page's own fetch (a real pass past 64 MiB or a 10 s walk is not made here); the
// lane's own stopping and the placed late wait are judged in test-range-identity §16. A late page is asked again by itself and put right while it stands, and its sentence goes (主开发 r18016 (2)).
// (g) 主开发 r9089 (6): A CARD DRAWN WHILE ITS CALL RAN, THE RANGE AFTER — the first older page holds the far call «running…», its Input part
// opened; the next older page's range answer carries the range's own copy of that card (THE PLANT, said: the page's fetch adds the copy the
// hub answers for the first page's lines, UNDER THE ID THE PAGE DREW — no road delivers that card again, so the plant names it, as an
// answer fed past its end carries a card the page holds). Both roads draw a finished call WITH its result (主开发 r10571), so the copy a
// person saw «running…» is a page drawn WHILE THE CALL RAN, its result written after (ruling (d)):
// THE SECOND PLANT, said — the FIRST page's answer carries the far call in that state (its call, no result yet; the plant counts it).
// It is replaced IN PLACE — one card, its place, its open part, a short mark — and the
// page above is drawn above the first page's first card (the place to insert taken after the replace).
// (h) E4 stage 2a (主开发 r9280 (4)): A FAR TASK's CLOSE ON AN OLDER PAGE — a background helper launched at the end of the short part
// (its card «⟳ running» after its launch ack) whose <task-notification> comes twelve big turns later, inside the resident: the first
// older page draws it CLOSED, its summary its first line, no «running» chip — the pass's live copy, its state at the file's end
// (RED: test-range-identity §23, stage 1's copy «running»).
console.log('§4i E1: a cause at the top, never a false end — a failed older page says its cause with Retry; a history not loaded says so in its line alone (en + zh, 1280 and 390)');
{
  const shots = process.env.VS_UI_SHOTS_DIR || '';
  const shotDir = shots ? path.join(shots, 'history-seam') : '';
  const SIDA = fixtureSid('e1a'), SIDB = fixtureSid('e1b');
  const FA = path.join(PROJ, `${SIDA}.jsonl`), FB = path.join(PROJ, `${SIDB}.jsonl`);
  {
    let t = Date.now() - 5 * 86400e3, n = 0;
    const ts = () => new Date((t += 10e3)).toISOString();
    const fd = fs.openSync(FA, 'w');
    try {
      const put = (o) => fs.writeSync(fd, JSON.stringify(o) + '\n');
      for (let i = 0; i < 3000; i++) {
        put({ type: 'user', message: { role: 'user', content: `seam question ${i}` }, uuid: `e1-u-${n++}`, timestamp: ts() });
        put({ type: 'assistant', message: { id: `e1msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `seam answer ${i}` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `e1-a-${n++}`, timestamp: ts() });
      }
      const BIG = 'o'.repeat(256 * 1024);   // the tool's whole output (the transcript's own field): bytes on disk, one short card on the page
      for (let i = 3000; fs.fstatSync(fd).size < 34 * 1048576; i++) {
        const tid = `toolu_e1_${i}`;
        put({ type: 'user', message: { role: 'user', content: `seam question ${i}` }, uuid: `e1-u-${n++}`, timestamp: ts() });
        put({ type: 'assistant', message: { id: `e1msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: `echo ${i}` } }], usage: {} }, uuid: `e1-t-${n++}`, timestamp: ts() });
        put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: `ok ${i}` }] }, toolUseResult: { stdout: BIG, stderr: '' }, uuid: `e1-r-${n++}`, timestamp: ts() });
        put({ type: 'assistant', message: { id: `e1msg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `seam answer ${i}` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `e1-a-${n++}`, timestamp: ts() });
      }
    } finally { fs.closeSync(fd); }
    fs.copyFileSync(FA, FB);
    console.log(`  §4i transcript: ${n} records, ${(fs.statSync(FA).size / 1048576).toFixed(1)} MB (two copies)`);
  }
  const SLAB = { en: "Couldn't load earlier messages: this conversation's saved history could not be read", zh: zhSays('Couldn\'t load earlier messages: this conversation\'s saved history could not be read') };
  // …and where the window was drawn again first (its list cannot be found again in a file nobody can read), the ask for the new list's start is the one that fails
  const PROBE = { en: 'Could not check for earlier messages: this conversation\'s saved history could not be read', zh: zhSays('Could not check for earlier messages: this conversation\'s saved history could not be read') };
  const NONE = ['No earlier messages', '没有更早的消息'], RETRY = { en: 'Retry', zh: '重试' };
  // r7885: the window's own load of the unreadable copy says «not loaded» with its cause (src/lib/reader-words.js), never the empty sentence
  const NOTLOADED = { en: "This conversation's saved history could not be read, so it is not loaded (or not all of it). Trying again at ", zh: zhSays("This conversation's saved history could not be read, so it is not loaded (or not all of it). Trying again at {time}.").split('{time}')[0] };
  const EMPTY = ["No messages in this session's transcript yet.", zhSays('No messages in this session\'s transcript yet.')];
  // r7942: a conversation whose machine did not answer — the line and the probe's row in that cause's words
  const UNREACH = { en: 'The machine this conversation runs on did not answer, so its saved history is not loaded. Trying again at ', zh: zhSays('The machine this conversation runs on did not answer, so its saved history is not loaded. Trying again at {time}.').split('{time}')[0] };
  // the view's state, read off the page: its cards, its window, the probe's latch, the status row (its words, its Retry and where it is)
  const STATE = (sid) => `(() => {
    const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)});
    const v = hit ? hit[1] : null; if (!v || !v._messageList) return { open: false };
    const list = v._messageList, lr = list.getBoundingClientRect();
    const st = v._historyStatus && v._historyStatus.isConnected ? v._historyStatus : null, pill = st ? st.querySelector('.chat-system') : null;
    const link = pill ? [...pill.querySelectorAll('span')].find((x) => x.style.cursor === 'pointer') : null, r = link ? link.getBoundingClientRect() : null;
    const lt = lr.top, topCard = [...list.querySelectorAll('.chat-msg')].find((c) => { const r = c.getBoundingClientRect(); return r.bottom > lt + 4 && r.height > 0; });
    return { open: true, win: hit[0], cards: list.querySelectorAll('.chat-msg').length, topText: topCard ? (topCard.textContent || '').trim().slice(0, 60) : null, gapCards: list.querySelectorAll('.chat-msg[data-msg-id^="gap:"]').length,
      nl: v._historyNotLoadedEl && v._historyNotLoadedEl.isConnected ? ((v._historyNotLoadedEl.querySelector('.chat-system') || v._historyNotLoadedEl).textContent || '').trim() : null,
      empty: [...list.querySelectorAll('.chat-system')].some((x) => ${JSON.stringify(EMPTY)}.includes((x.textContent || '').trim())),
      pos: v._posIndicator ? { drawn: !v._posIndicator.classList.contains('hidden') && getComputedStyle(v._posIndicator).visibility !== 'hidden', text: v._posIndicator.textContent } : null,
      overlap: (() => { const a = v._historyNotLoadedEl && v._historyNotLoadedEl.isConnected ? v._historyNotLoadedEl.getBoundingClientRect() : null, b = pill ? pill.getBoundingClientRect() : null; return !!(a && b && a.width && b.width && a.bottom > b.top + 1 && b.bottom > a.top + 1 && a.right > b.left && b.right > a.left); })(),
      said: !!v._noEarlierSaid,
      rewoundCards: list.querySelectorAll('.chat-msg-rewound').length,
      rangeNotes: [...list.querySelectorAll('.chat-range-note')].map((e) => (e.textContent || '').trim()),
      farTask: (() => { const c = list.querySelector('.chat-msg[data-tool-id="toolu_e4task_0001"]'); if (!c) return null; const chip = c.querySelector('.chat-task-status-chip'); return { chip: chip ? (chip.textContent || '').trim() : null, summary: (c.textContent || '').includes('the far helper finished its review'), gap: c.classList.contains('chat-gap-msg') }; })(),
      farTool: (() => { const c = list.querySelector('.chat-msg[data-tool-id="toolu_e4far_0001"]'); return c ? { pending: !!c.querySelector('.chat-tool-output-pending'), result: (c.textContent || '').includes('far result e4'), gap: c.classList.contains('chat-gap-msg') } : null; })(),
      rewindNote: [...list.querySelectorAll('.chat-msg')].map((e) => (e.textContent || '').trim()).find((x) => x.includes('\u21b6')) || null,
      ws: v._windowStart, total: v._total, armed: !!v._gapMinimapActive, probing: !!v._gapMinimapLoading, probeFailed: v._gapProbeFailed ? (v._gapProbeFailed.code || 'no code') : null,
      row: pill ? { text: pill.firstChild && pill.firstChild.nodeType === 3 ? pill.firstChild.textContent : pill.textContent, kind: st.dataset.kind, retry: link ? link.textContent : null, at: r && r.width ? { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) } : null } : null,
      pt: lr.width && lr.height ? { x: Math.round(lr.left + lr.width / 2), y: Math.round(lr.top + Math.min(lr.height / 2, 200)) } : null };
  })()`;
  const until = async (sid, pred, ms, what) => { const end = Date.now() + ms; let s = null; while (Date.now() < end) { try { s = await evaljs(STATE(sid)); } catch { s = null; } if (s && pred(s)) return s; await sleep(50); } return markTimedOut(s, ms, what); };   // 主开发 r14850 (b): read each 50 ms (was 300), its bound the same
  // a person's wheel: one real notch up over the list, then the state read — until the fact comes
  const wheelUntil = async (sid, pred, ms, what) => { const end = Date.now() + ms; let s = null, notches = 0; while (Date.now() < end) { try { s = await evaljs(STATE(sid)); } catch { s = null; } if (s && pred(s)) return { ...s, notches }; if (s && s.pt) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.pt.x, y: s.pt.y }); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: s.pt.x, y: s.pt.y, deltaX: 0, deltaY: -800 }); notches++; } await sleep(250); } return markTimedOut(s, ms, what); };
  // a person's press on a view's Retry, through THE still door (test-still-press: it lands only on a target that stands still)
  const SP = stillPresser({ evalJs: evaljs, cdp });
  const RETRY_OF = (sid) => `JS:(() => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); const v = hit ? hit[1] : null; const st = v && v._historyStatus && v._historyStatus.isConnected ? v._historyStatus : null; return st ? [...st.querySelectorAll('span')].find((x) => x.style.cursor === 'pointer') || null : null; })()`;
  // the view IN FRONT: the phone's home page hidden (it boots over a window on a phone width), the window revealed; on a desktop it
  // fills the workspace (the suite's own staging, OPEN_HUGE's)
  const FRONT = (sid, desk) => `(() => {
    try { window.app.phoneHome?.hide?.(); } catch {}
    const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)});
    const w = hit ? window.app.wm.windows.get(hit[0]) : null; if (!w) return false;
    window.app.wm.revealWindow(w.id);
    if (${desk ? 'true' : 'false'}) { const wsEl = document.getElementById('workspace') || document.querySelector('.workspace'); if (wsEl) { const wr = wsEl.getBoundingClientRect(); const el = w.element; el.style.left = '0px'; el.style.top = '0px'; el.style.width = wr.width + 'px'; el.style.height = wr.height + 'px'; if (w.onResize) try { w.onResize(); } catch {} } }
    return true;
  })()`;
  let langScript = null, desk = true;
  // a page in a language at a width: the app READY (its layout restored), every window it brought back closed — the scene's window is the one drawn
  const stage = async (lang, width, height, mobile) => {
    desk = !mobile;
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (langScript) await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript });
    langScript = (await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` })).result?.identifier || null;
    if (!(await pageReady(PORT, `§4i ${lang} ${width}`))) return false;
    const ready = await evaljs(`Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 20000))])`);
    if (!ready) markTimedOut({ ready: false }, 20000, `§4i ${lang} ${width} (the app ready)`);
    await evaljs(`(() => { for (const id of [...window.app.wm.windows.keys()]) { try { window.app.wm.closeWindow(id); } catch {} } return 1; })()`);
    return true;
  };
  const open = async (sid, title, pred, what) => {
    await evaljs(`(() => { window.app.viewSession(${JSON.stringify(sid)}, ${JSON.stringify(CWD)}, ${JSON.stringify(title)}); return 1; })()`);
    const s = await until(sid, (x) => x.open && !x.probing && pred(x), 90000, what);
    await evaljs(FRONT(sid, desk));
    return s;
  };
  const closeView = (sid) => evaljs(`(() => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); if (hit) window.app.wm.closeWindow(hit[0]); return 1; })()`);
  // a picture of the page AS DRAWN: brought to the front, the splash gone (a fact), the view in front. `reveal` (主开发 r14850 (e)): the
  // picture's own framing — a card scrolled into view and 0.3 s for it — run only when a picture is taken (it served the picture alone;
  // every scene closes its view right after its picture, so a run with no pictures takes none of it)
  const shoot = async (sid, name, reveal = null) => {
    if (!shotDir) return;
    fs.mkdirSync(shotDir, { recursive: true });
    if (reveal) { await evaljs(reveal); await sleep(300); }
    try { await cdp('Page.bringToFront'); } catch {}
    let gone = false; for (const end = Date.now() + 5000; Date.now() < end && !gone;) { try { gone = await evaljs(`!document.getElementById('loading-screen')`); } catch { gone = false; } if (!gone) await sleep(100); }
    if (!gone) markTimedOut({ splash: 'still there' }, 5000, `§4i shoot ${name} (the splash gone)`);
    if (!(await evaljs(FRONT(sid, desk)))) markTimedOut({ window: 'not found' }, 0, `§4i shoot ${name} (the view in front)`);
    await sleep(150);   // one paint after the reveal (the capture reads the composited frame)
    const png = await cdp('Page.captureScreenshot', { format: 'png' });
    if (png.result?.data) fs.writeFileSync(path.join(shotDir, name), Buffer.from(png.result.data, 'base64'));
  };
  let farHost = null;   // (c)'s plant: the machine record, removed in the finally
  // the RED of the seat (E1, seen in the pictures at 4283a057b): the pill put back at the stylesheet's own top — over the line
  const UNSEATED = (sid) => `(() => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); const v = hit ? hit[1] : null; const st = v && v._historyStatus; if (!st) return null; st.classList.remove('chat-history-status-below'); const a = v._historyNotLoadedEl.getBoundingClientRect(), b = st.querySelector('.chat-system').getBoundingClientRect(); const o = a.bottom > b.top + 1 && b.bottom > a.top + 1 && a.right > b.left && b.right > a.left; v._seatHistoryStatus(); return o; })()`;
  // the RED of r8035: the view's row mark taken away — the position pill is drawn under the row
  const POS_UNMARKED = (sid) => `(() => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); const v = hit ? hit[1] : null; if (!v || !v._posIndicator) return null; const c = v._container, had = c.classList.contains('chat-history-row-on'); c.classList.remove('chat-history-row-on'); const p = v._posIndicator, drawn = !p.classList.contains('hidden') && getComputedStyle(p).visibility !== 'hidden'; if (had) c.classList.add('chat-history-row-on'); return drawn; })()`;
  // a PLANT for the seat's scene: the page's own drawer shows a pill while the «not loaded» line stands (no road draws the retry row there now)
  const PLANT_PILL = (sid, on) => `(() => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); const v = hit ? hit[1] : null; if (!v) return 0; if (${on ? 'true' : 'false'}) v._showHistoryStatus('a planted status pill (the seat scene)', { kind: 'info' }); else v._hideHistoryStatus(); return 1; })()`;
  const sayRow = (s) => JSON.stringify(s && { row: s.row, nl: s.nl, empty: s.empty, said: s.said, rewoundCards: s.rewoundCards, rewindNote: s.rewindNote, farTool: s.farTool, farTask: s.farTask, rangeNotes: s.rangeNotes, overlap: s.overlap, pos: s.pos, cards: s.cards, gapCards: s.gapCards, ws: s.ws, total: s.total, armed: s.armed, probeFailed: s.probeFailed, notches: s.notches, timedOut: s.timedOut });
  try {
    // (a) A FAILED OLDER PAGE — en + zh at 1280: the probe answered (a gap, its sentinel), THEN the plant; the wheel up past the
    // resident's top asks for what lies above: it fails and SAYS its cause, with Retry; the plant lifted, Retry lands the older page. (The window's own
    // list cannot be found again in such a file, so its first page up draws it again from what the hub holds, and it is the new start that cannot be had.)
    for (const lang of ['en', 'zh']) {
      if (!(await stage(lang, 1280, 800, false))) continue;
      const o = await open(SIDA, `seam A ${lang}`, (x) => x.cards > 0 && (x.armed || !!x.probeFailed), `§4i (a) ${lang}: the view open and its probe answered`);
      check(`§4i (a) ${lang}: the view opened over the resident (${o && o.cards} cards, window ${o && o.ws}..${o && o.total}) and its probe ANSWERED — a gap, its sentinel installed`, !!o && o.armed && !o.probeFailed, sayRow(o));
      fs.chmodSync(FA, 0o000);   // THE PLANT (a): the transcript made unreadable after the probe answered
      let aFormed = false; try { fs.closeSync(fs.openSync(FA, 'r')); } catch (e) { aFormed = e.code === 'EACCES'; }   // 主开发 r8097 (4): a plant that cannot form is SAID
      if (!aFormed) { skipped.push(`§4i (a) ${lang} NOT FORMED (this runner reads every mode)`); console.log(`  ⊘ SKIP §4i (a) ${lang}: NOT FORMED — this runner reads every mode (the unreadable transcript cannot be planted); (a) is not judged`); fs.chmodSync(FA, 0o600); await closeView(SIDA); continue; }
      const f = await wheelUntil(SIDA, (x) => !!x.row && x.row.kind === 'error', 150000, `§4i (a) ${lang}: the older page's failure said`);
      check(`§4i (a) ${lang}: the wheel up past the resident's top (${f && f.notches} notches) asked for what lies above — the read failed and the row SAYS its cause: «${f && f.row && f.row.text}» with «${f && f.row && f.row.retry}»; no older card drawn`,
        !!f && !!f.row && f.row.text === (f.probeFailed ? PROBE : SLAB)[lang] && f.row.retry === RETRY[lang] && f.ws === 0 && f.gapCards === 0 && !NONE.includes(f.row.text), sayRow(f));
      const posRed = await evaljs(POS_UNMARKED(SIDA));
      check(`§4i (a) ${lang}: while the row shows, the position pill behind it is NOT drawn (主开发 r8035; RED: without the view's row mark it is drawn under the row — ${posRed})`, !!f && !!f.pos && f.pos.drawn === false && posRed === true, sayRow(f));
      await shoot(SIDA, `${lang === 'en' ? 1 : 3}-older-page-failed-${lang}-1280.png`);
      fs.chmodSync(FA, 0o600);   // the plant lifted
      if (lang === 'en') {
        await SP(RETRY_OF(SIDA));
        const g = await until(SIDA, (x) => x.cards > f.cards && !(x.row && x.row.kind === 'error'), 60000, '§4i (a) en: the older page after Retry');
        check(`§4i (a) en: the transcript readable again, a press on Retry LANDS the older page (${f && f.cards} → ${g && g.cards} cards) and the row is gone`, !!g && !!f && g.cards > f.cards && !(g.row && g.row.kind === 'error'), sayRow(g));
        // the picture of the landing: the older page lands ABOVE the reader (anchored) — a person's wheel up shows its turns
        const back = await wheelUntil(SIDA, (x) => /seam (question|answer) 2\d{3}\b/.test(x.topText || ''), 30000, '§4i (a) en: an older turn on screen');
        check(`§4i (a) en: the row gone, the position pill is drawn again («${back && back.pos && back.pos.text}»)`, !!back && !(back.row && back.row.kind === 'error') && !!back.pos && back.pos.drawn === true, sayRow(back));
        await shoot(SIDA, '2-older-page-retried-en-1280.png');
      }
      await closeView(SIDA);
    }
    // (b) A HISTORY NOT LOADED — a copy NEVER read by this hub, made unreadable before its first open: the window's own LOAD says «not
    // loaded» with its cause, never «No messages … yet» (主开发 r7885); the line ALONE speaks (r8097 L1): the wheel up at the window's top
    // draws no retry row and says no «No earlier messages», and nothing is probed for it; a pill the page's own drawer shows meanwhile
    // sits below the line (a PLANT, en 1280); at the end the plant lifted, the window's own re-ask loads the history, which probes
    fs.chmodSync(FB, 0o000);   // THE PLANT (b): the copy made unreadable before it is ever opened
    let bFormed = false; try { fs.closeSync(fs.openSync(FB, 'r')); } catch (e) { bFormed = e.code === 'EACCES'; }   // 主开发 r8097 (4): a plant that cannot form is SAID
    if (!bFormed) { skipped.push('§4i (b) NOT FORMED (this runner reads every mode)'); console.log('  ⊘ SKIP §4i (b): NOT FORMED — this runner reads every mode (the unreadable copy cannot be planted); (b) is not judged'); }
    const SCENES = bFormed ? [['en', 1280, 800, false, '4'], ['zh', 1280, 800, false, '5'], ['en', 390, 844, true, '6'], ['zh', 390, 844, true, '7']] : [];
    for (const [lang, width, height, mobile, no] of SCENES) {
      if (!(await stage(lang, width, height, mobile))) continue;
      const o = await open(SIDB, `seam B ${lang} ${width}`, (x) => typeof x.nl === 'string' || x.empty, `§4i (b) ${lang} ${width}: the window's load said`);
      check(`§4i (b) ${lang} ${width}: the window's LOAD says its history is not loaded, with its cause — «${o && o.nl}» — never «${EMPTY[lang === 'en' ? 0 : 1]}» (主开发 r7885)`, !!o && typeof o.nl === 'string' && o.nl.startsWith(NOTLOADED[lang]) && o.empty === false, sayRow(o));
      const f = await wheelUntil(SIDB, (x) => x.said === true, 60000, `§4i (b) ${lang} ${width}: the top reached and judged`);
      check(`§4i (b) ${lang} ${width}: the wheel up at the window's top (${f && f.notches} notches): the «not loaded» line ALONE speaks (主开发 r8097 L1) — no retry row, no «${NONE[lang === 'en' ? 0 : 1]}», nothing probed for it`,
        !!f && f.said === true && !f.row && f.probeFailed === null && !f.armed && typeof f.nl === 'string', sayRow(f));
      if (no === '4') {   // THE SEAT, measured with a PLANT (the page's own drawer shows a pill while the line stands)
        await evaljs(PLANT_PILL(SIDB, true));
        const sp = await until(SIDB, (x) => !!x.row, 10000, '§4i (b) en 1280: the planted pill drawn');
        const red = await evaljs(UNSEATED(SIDB));
        check(`§4i (b) en 1280: a pill drawn while the «not loaded» line stands sits BELOW it, never over its words (a PLANT; RED: at the stylesheet's own top it covers the line — ${red})`, !!sp && sp.overlap === false && red === true, sayRow(sp));
        await evaljs(PLANT_PILL(SIDB, false));
      }
      await shoot(SIDB, `${no}-not-loaded-${lang}-${width}.png`);
      if (no === '7') {
        fs.chmodSync(FB, 0o600);   // the plant lifted
        const h = await until(SIDB, (x) => x.cards > 10 && x.nl === null && x.empty === false, 180000, '§4i (b): the history loaded by the window\'s own re-ask');
        check(`§4i (b) zh 390: the transcript readable again, the window's own re-ask (its back-off) LOADS the history — ${h && h.cards} cards, the «not loaded» line gone`, !!h && h.cards > 10 && h.nl === null && h.empty === false, sayRow(h));
        const g = await until(SIDB, (x) => x.armed && !x.probeFailed, 60000, '§4i (b): the loaded history probed');
        check('§4i (b) zh 390: the loaded history probes as every load does, and it ANSWERS (a gap, its sentinel installed)', !!g && g.armed && !g.probeFailed, sayRow(g));
        await shoot(SIDB, '8-loaded-after-lift-zh-390.png');
      }
      await closeView(SIDB);
    }
    // (c) 主开发 r7942 — A CONVERSATION ON A PAIRED MACHINE THAT DOES NOT ANSWER: a dial machine that never dials, added through the
    // hub's own door (POST /api/hosts — THE PLANT, said as a plant), the conversation nowhere on this hub. Its history window, opened
    // with that machine named (the stopped row's View), says «not loaded» with the machine's cause — never «No messages … yet»; the
    // line alone speaks (r8097 L1): the wheel at the top draws no row
    const SIDC = fixtureSid('e1c');
    const add = await evaljs(`fetch('/api/hosts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transport: 'dial', deviceId: 'e1-far-box', name: 'far box' }) }).then((r) => r.json()).catch((e) => ({ error: String(e) }))`);
    farHost = add && typeof add.id === 'string' ? add.id : null;
    check(`§4i (c) the plant: a dial machine that never dials, added through the hub's own door (${JSON.stringify(add)})`, typeof farHost === 'string' && farHost.length > 0, JSON.stringify(add));
    const FAR_SCENES = farHost ? [['en', 1280, 800, false, '9'], ['zh', 1280, 800, false, '10'], ['en', 390, 844, true, '11'], ['zh', 390, 844, true, '12']] : [];
    for (const [lang, width, height, mobile, no] of FAR_SCENES) {
      if (!(await stage(lang, width, height, mobile))) continue;
      await evaljs(`(() => { window.app.viewSession(${JSON.stringify(SIDC)}, ${JSON.stringify(CWD)}, ${JSON.stringify(`far ${lang} ${width}`)}, { hostId: ${JSON.stringify(farHost)} }); return 1; })()`);
      const o = await until(SIDC, (x) => x.open && !x.probing && (x.nl !== null || x.empty), 120000, `§4i (c) ${lang} ${width}: the window's load said`);
      await evaljs(FRONT(SIDC, desk));
      check(`§4i (c) ${lang} ${width}: the window's LOAD says its history is not loaded, with the machine's cause — «${o && o.nl}» — never «${EMPTY[lang === 'en' ? 0 : 1]}»`,
        !!o && typeof o.nl === 'string' && o.nl.startsWith(UNREACH[lang]) && o.empty === false, sayRow(o));
      const f = await wheelUntil(SIDC, (x) => x.said === true, 60000, `§4i (c) ${lang} ${width}: the top reached and judged`);
      check(`§4i (c) ${lang} ${width}: the wheel up at the window's top (${f && f.notches} notches): the «not loaded» line ALONE speaks (主开发 r8097 L1) — no retry row, no «${NONE[lang === 'en' ? 0 : 1]}», nothing probed for it`,
        !!f && f.said === true && !f.row && f.probeFailed === null && !f.armed && typeof f.nl === 'string', sayRow(f));
      await shoot(SIDC, `${no}-machine-silent-${lang}-${width}.png`);
      await closeView(SIDC);
    }
    // (d) 主开发 r8154 (2): THE ONE END — a history window over a transcript that ENDS on a rewound row (the CLI's last-prompt
    // `rewound: true` naming the person's second ask, the file's last line). The window's own load runs the async conversion; the cut
    // that row stood for is drawn: the two cards it took back marked, its notice with the count (RED: test-checkpoints' one-end leg —
    // the async road as it was left that tail unmarked)
    const SIDD = fixtureSid('e1d'), FD = path.join(PROJ, `${SIDD}.jsonl`);
    {
      let t = Date.now() - 86400e3;
      const tsd = () => new Date((t += 10e3)).toISOString(), ud = (n) => `e1d00000-0000-4000-8000-${String(n).padStart(12, '0')}`;
      const rows = [
        { type: 'user', uuid: ud(1), timestamp: tsd(), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'first ask' }] } },
        { type: 'assistant', uuid: ud(2), timestamp: tsd(), message: { id: 'msg_e1d2', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'reply one' }] } },
        { type: 'user', uuid: ud(3), timestamp: tsd(), promptSource: 'sdk', message: { role: 'user', content: [{ type: 'text', text: 'second ask' }] } },
        { type: 'assistant', uuid: ud(4), timestamp: tsd(), message: { id: 'msg_e1d4', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: 'reply two' }] } },
        { type: 'last-prompt', lastPrompt: 'second ask', explicit: true, sessionId: SIDD, leafUuid: ud(2), rewound: true, cutUuid: ud(3) },
      ];
      fs.writeFileSync(FD, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');
    }
    const TAKEN = { en: /taken back/, zh: /收回/ };
    for (const [lang, no] of [['en', '13'], ['zh', '14']]) {
      if (!(await stage(lang, 1280, 800, false))) continue;
      const o = await open(SIDD, `rewound tail ${lang}`, (x) => x.cards >= 3, `§4i (d) ${lang}: the window drew its cards`);
      check(`§4i (d) ${lang}: a transcript that ENDS on a rewound row — the cut it stood for is drawn: ${o && o.rewoundCards} cards marked taken back, its notice «${o && o.rewindNote}» (主开发 r8154 (2); RED: test-checkpoints, the async road as it was)`,
        !!o && o.rewoundCards === 2 && typeof o.rewindNote === 'string' && /2/.test(o.rewindNote) && TAKEN[lang].test(o.rewindNote), sayRow(o));
      await shoot(SIDD, `${no}-rewound-tail-${lang}-1280.png`);
      await closeView(SIDD);
    }
    // (e) E4 stage 1: THE RANGE's CARDS — a history window over FA's form (short older turns, then the big tool turns the resident
    // holds), with ONE tool call at the end of the short part whose result comes twelve big turns later, inside the resident. The wheel
    // up past the resident's top asks the first older page: the call is drawn with its result (the pass paired it), never «running…»
    const SIDE = fixtureSid('e4e'), FE = path.join(PROJ, `${SIDE}.jsonl`);
    {
      let t = Date.now() - 4 * 86400e3, n = 0;
      const tse = () => new Date((t += 10e3)).toISOString();
      const fd = fs.openSync(FE, 'w');
      try {
        const put = (o) => fs.writeSync(fd, JSON.stringify(o) + '\n');
        for (let i = 0; i < 1500; i++) {
          put({ type: 'user', message: { role: 'user', content: `range question ${i}` }, uuid: `e4e-u-${n++}`, timestamp: tse() });
          put({ type: 'assistant', message: { id: `e4emsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `range answer ${i}` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `e4e-a-${n++}`, timestamp: tse() });
        }
        put({ type: 'user', message: { role: 'user', content: 'range question: the far call' }, uuid: `e4e-u-${n++}`, timestamp: tse() });
        put({ type: 'assistant', message: { id: `e4emsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_e4far_0001', name: 'Bash', input: { command: 'echo far' } }], usage: {} }, uuid: `e4e-t-${n++}`, timestamp: tse() });
        const BIG = 'o'.repeat(256 * 1024);
        for (let i = 0; fs.fstatSync(fd).size < 34 * 1048576; i++) {
          const tid = `toolu_e4e_${i}`;
          put({ type: 'assistant', message: { id: `e4emsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: `echo ${i}` } }], usage: {} }, uuid: `e4e-t-${n++}`, timestamp: tse() });
          put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: `ok ${i}` }] }, toolUseResult: { stdout: BIG, stderr: '' }, uuid: `e4e-r-${n++}`, timestamp: tse() });
          if (i === 12) put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_e4far_0001', content: 'far result e4' }] }, uuid: `e4e-r-${n++}`, timestamp: tse() });
        }
      } finally { fs.closeSync(fd); }
      // 主开发 r10571 (a): THE RESULT COLUMN on this fixture, measured (src/transcript-folds.js in this process, as the fold worker runs it)
      { const F = require('../src/transcript-folds.js').create(); const ent = F.index(FE), c0 = F.status(FE).counted; F.resLines(FE, []); const st = F.status(FE);
        console.log(`  §4i (e) fixture: ${ent.totalLines} lines, ${(fs.statSync(FE).size / 1048576).toFixed(1)} MB — the result column (THE SLAB's RESULTS): ${st.res && st.res.count} entries to line ${st.res && st.res.to}, ${st.counted - c0} bytes counted in the worker's budget (8 a slot, 64 its frame)`); }
    }
    for (const [lang, no] of [['en', '15'], ['zh', '16']]) {
      if (!(await stage(lang, 1280, 800, false))) continue;
      const o = await open(SIDE, `range cards ${lang}`, (x) => x.cards > 0 && x.armed, `§4i (e) ${lang}: the view open and its probe answered`);
      const f = o ? await wheelUntil(SIDE, (x) => !!x.farTool, 150000, `§4i (e) ${lang}: the far call's card drawn by an older page`) : null;
      check(`§4i (e) ${lang}: an older page's tool call whose result lies inside the resident is drawn WITH its result (${f && f.farTool ? (f.farTool.pending ? 'running…' : f.farTool.result ? 'its result' : 'no result') : 'not drawn'}; an older card: ${f && f.farTool && f.farTool.gap}) — the range's cards when the walk is home, E1's slab WITH its result when not (E4 stage 1; THE SLAB's RESULTS, 主开发 r10571; REDs: test-range-identity §13, test-slab-results §4)`,
        !!f && !!f.farTool && f.farTool.pending === false && f.farTool.result === true && f.farTool.gap === true, sayRow(f));
      await shoot(SIDE, `${no}-range-far-result-${lang}-1280.png`, `(() => { const c = document.querySelector('.chat-msg[data-tool-id="toolu_e4far_0001"]'); if (c) c.scrollIntoView({ block: 'center' }); return 1; })()`);
      await closeView(SIDE);
    }
    // (f) the plain sentence: the answer's word planted in the page's own fetch, with a helper that still runs (every older page: past the budget; the first two only: late, each at its first two asks, then as the whole conversation draws it)
    const SIDF = fixtureSid('e4f'), FF = path.join(PROJ, `${SIDF}.jsonl`); fs.copyFileSync(FA, FF);
    const PLANT = (word, pages, times) => `(() => { if (!window.__vsFetch0) window.__vsFetch0 = window.fetch; const at = [], n = {}; window.fetch = async (u, o) => {
      const r = await window.__vsFetch0(u, o), e = typeof u === 'string' && u.includes('/api/session-history-gap') ? (/[?&]endLine=(\\d+)/.exec(u) || [])[1] : null; if (!e) return r;
      const j = await r.clone().json().catch(() => null); if (!j || !Array.isArray(j.messages)) return r;
      if (!at.includes(e)) at.push(e); n[e] = (n[e] || 0) + 1;
      const by = at.indexOf(e) < ${pages} && n[e] <= ${times}, k = j.messages.findIndex((m) => m && m.role === 'assistant' && !m.taskInfo);
      return new Response(JSON.stringify({ ...j, cards: by ? ${JSON.stringify(word)} : 'range', messages: by ? j.messages.map((m, i) => (i === k ? { ...m, taskInfo: { taskId: 'planted', type: 'agent', status: 'running' } } : m)) : j.messages }), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return 1; })()`;
    const UNPLANT = `(() => { if (window.__vsFetch0) { window.fetch = window.__vsFetch0; window.__vsFetch0 = null; } return 1; })()`;
    const NOTE = { 'over-budget': { en: /too large to draw its older messages as a whole/, zh: zhLike('This conversation is too large to draw its older messages as a whole, so they are drawn page by page: a subagent or workflow whose end is on a later page may show as still running.') }, late: { en: /still being read/, zh: /仍在读取/ } };
    for (const [word, pages, times, nos] of [['over-budget', 1e9, 1e9, { en: '17', zh: '18' }], ['late', 2, 2, { en: '19', zh: '20' }]]) {
      for (const lang of ['en', 'zh']) {
        if (!(await stage(lang, 1280, 800, false))) continue;
        await evaljs(PLANT(word, pages, times));
        try {
          const o = await open(SIDF, `${word} ${lang}`, (x) => x.cards > 0 && x.armed, `§4i (f) ${word} ${lang}: the view open and its probe answered`);
          const f = o ? await wheelUntil(SIDF, (x) => (x.rangeNotes || []).length > 0, 150000, `§4i (f) ${word} ${lang}: the sentence where the older pages begin`) : null;
          const more2 = f ? await wheelUntil(SIDF, (x) => x.cards > f.cards + 50, 60000, `§4i (f) ${word} ${lang}: the next older page`) : null;
          const pic = () => shoot(SIDF, `${nos[lang]}-range-note-${word}-${lang}-1280.png`, `(() => { const n = document.querySelector('.chat-range-note'); if (n) n.scrollIntoView({ block: 'center' }); return 1; })()`);
          if (word === 'late') await pic();   // the two late pages stand, neither put right yet
          const more = more2 ? await wheelUntil(SIDF, (x) => x.cards > more2.cards + 50, 60000, `§4i (f) ${word} ${lang}: one more older page`) : null, at = word === 'late' ? more2 : more;
          check(`§4i (f) ${word} ${lang}: older pages the hub drew by itself, each with a helper that still runs, say so in plain words, ONCE among the drawn pages${word === 'late' ? ' (two such pages planted)' : ''} (${at && at.rangeNotes ? at.rangeNotes.length : 0} sentence(s) after ${at ? at.cards : 0} cards): «${f && f.rangeNotes && f.rangeNotes[0]}» (主开发 r8943 / r9089 (5) / r18009; the word and the helper planted in the page's fetch, said)`,
            !!f && !!at && !!more && at.rangeNotes.length === 1 && at.rangeNotes.every((x) => NOTE[word][lang].test(x)), sayRow(at || f));
          if (word === 'late') { const done = more ? await until(SIDF, (x) => (x.rangeNotes || []).length === 0, 45000, `§4i (f) late ${lang}: the sentence gone once both pages are put right`) : null; check(`§4i (f) late ${lang}: the two pages, asked again by themselves, come as the whole conversation draws them and the sentence goes while they stand (主开发 r18016 (2))`, !!done && done.cards >= more.cards - 1, sayRow(done || more)); }
          else await pic();
          await closeView(SIDF);
        } finally { await evaljs(UNPLANT); }
      }
    }
    // (g) a card drawn while its call ran, the range after: one card replaced in place
    const SIDG = fixtureSid('e4c'), FG = path.join(PROJ, `${SIDG}.jsonl`); fs.copyFileSync(FE, FG);
    // the plant: the 1st older page passes as asked; the 2nd's answer gets the far call's copy the hub answers NOW for the 1st page's lines
    const PLANT_G = `(() => { if (!window.__vsFetch0) window.__vsFetch0 = window.fetch; const g = window.__e4g = { first: null, asked: 0, carried: null }; window.fetch = async (u, o) => {
      if (!(typeof u === 'string' && u.includes('/api/session-history-gap') && /[?&]endLine=/.test(u))) return window.__vsFetch0(u, o);
      g.asked++;
      if (g.asked === 1) {   // THE SECOND PLANT (主开发 r10571 (d)): the first page as drawn while the far call ran — its call, no result yet
        g.first = u; const r1 = await window.__vsFetch0(u, o); const j1 = await r1.clone().json().catch(() => null);
        if (!j1 || !Array.isArray(j1.messages)) return r1;
        g.ran = 0; const ms = j1.messages.map((m) => { const c0 = m && Array.isArray(m.content) ? m.content[0] : null; if (!(c0 && String(m.id).includes('toolu_e4far_0001'))) return m; g.ran++; return { ...m, status: 'pending', toolStatus: null, content: [{ type: 'tool_call', toolCallId: c0.toolCallId, toolName: c0.toolName, input: c0.input }] }; });
        return new Response(JSON.stringify({ ...j1, messages: ms }), { status: r1.status, headers: { 'Content-Type': 'application/json' } });
      }
      const r = await window.__vsFetch0(u, o); if (g.asked !== 2) return r;
      const j = await r.clone().json().catch(() => null), j1 = await window.__vsFetch0(g.first).then((x) => x.json()).catch(() => null);
      const far0 = j1 && Array.isArray(j1.messages) ? j1.messages.find((m) => String(m && m.id).includes('toolu_e4far_0001')) : null;
      // under the id the page DREW: no road delivers that card again, so the plant names it
      const far = far0 && g.heldId ? { ...far0, id: g.heldId } : far0;
      g.carried = { page: j && j.cards, firstLines: j1 && j1.cards, far: far ? far.status || 'no status' : null, heldId: g.heldId || null, rangeId: far0 ? far0.id : null };
      if (!j || !Array.isArray(j.messages) || !far) return r;
      return new Response(JSON.stringify({ ...j, messages: [...j.messages, far] }), { status: r.status, headers: { 'Content-Type': 'application/json' } }); }; return 1; })()`;
    // the person's act on the first copy: its Input part opened; the element, its neighbour and the page's first card noted
    // (its neighbours: the nearest older-page cards before and after it — a runs pass's header between is no card)
    const NEAR = `const near = (el, dir) => { let x = el[dir]; while (x && !(x.dataset && x.dataset.gapId)) x = x[dir]; return x || null; };`;
    const G_NOTE = `(() => { ${NEAR} const c = document.querySelector('.chat-msg[data-tool-id="toolu_e4far_0001"]'); if (!c) return null; const g = window.__e4g || (window.__e4g = {});
      c.__e4old = true; g.heldId = c.dataset.gapId || null; g.prev = near(c, 'previousElementSibling'); g.next = near(c, 'nextElementSibling'); g.firstCard = c.parentNode.querySelector(':scope > .chat-gap-msg[data-line]');
      const d = c.querySelector('details.chat-diff'); if (d) d.open = true;
      c.scrollIntoView({ block: 'center' }); return { input: !!d, prev: !!g.prev, first: !!g.firstCard, ran: g.ran || 0 }; })()`;
    const G_READ = (sid) => `(() => { ${NEAR}
      const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)});
      const v = hit ? hit[1] : null; if (!v || !v._messageList) return { open: false };
      const list = v._messageList, cs = [...list.querySelectorAll('.chat-msg[data-tool-id="toolu_e4far_0001"]')], c = cs[0] || null, g = window.__e4g || {};
      const det = c ? c.querySelector('details.chat-diff') : null, first = g.firstCard || null;
      let p = first && first.isConnected ? first.previousElementSibling : null; while (p && !(p.dataset && p.dataset.line)) p = p.previousElementSibling;
      const lr = list.getBoundingClientRect();
      return { open: true, n: cs.length, pending: c ? !!c.querySelector('.chat-tool-output-pending') : null, result: c ? (c.textContent || '').includes('far result e4') : null,
        replaced: c ? !c.__e4old : null, placeKept: c && g.prev ? near(c, 'previousElementSibling') === g.prev && near(c, 'nextElementSibling') === (g.next || null) : null, inputOpen: det ? det.open : null,
        mark: c && typeof c._gapMark === 'string' ? c._gapMark : null, wholeKept: c ? '_gapSig' in c : null,
        above: p ? { gap: p.classList.contains('chat-gap-msg'), line: Number(p.dataset.line), firstLine: Number(first.dataset.line) } : null,
        asked: g.asked || 0, carried: g.carried || null, cards: list.querySelectorAll('.chat-msg').length,
        pt: lr.width && lr.height ? { x: Math.round(lr.left + lr.width / 2), y: Math.round(lr.top + Math.min(lr.height / 2, 200)) } : null };
    })()`;
    const gWheel = async (sid, pred, ms, what) => { const end = Date.now() + ms; let s = null, notches = 0; while (Date.now() < end) { try { s = await evaljs(G_READ(sid)); } catch { s = null; } if (s && pred(s)) return { ...s, notches }; if (s && s.pt) { await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: s.pt.x, y: s.pt.y }); await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: s.pt.x, y: s.pt.y, deltaX: 0, deltaY: -800 }); notches++; } await sleep(250); } return markTimedOut(s, ms, what); };
    // the hub's own word that its walk has landed (the route's walk=1) — (g)'s new load asks it, and (h)'s (主开发 r13196)
    const G_WALK = (sid) => `(async () => { const hit = [...window.app.sessions.entries()].find(([, cv]) => cv && cv.sessionId === 'view-' + ${JSON.stringify(sid)}); const v = hit ? hit[1] : null; if (!v || typeof v._gapQueryBase !== 'function') return { asked: false }; const r = await fetch('/api/session-history-gap?' + v._gapQueryBase() + '&walk=1' + v._gapSidQ()); const j = await r.json().catch(() => null); return { asked: true, status: r.status, answer: j }; })()`;
    for (const [lang, nos] of [['en', ['21', '23']], ['zh', ['22', '24']]]) {
      if (!(await stage(lang, 1280, 800, false))) continue;
      try {
        const gOpen = async (n) => {
          await evaljs(PLANT_G);
          const o = await open(SIDG, `running then range ${lang}${n > 1 ? ' (load ' + n + ')' : ''}`, (x) => x.cards > 0 && x.armed, `§4i (g) ${lang}: the view open and its probe answered${n > 1 ? ' (load ' + n + ')' : ''}`);
          const f = o ? await wheelUntil(SIDG, (x) => !!x.farTool, 150000, `§4i (g) ${lang}: the far call's card drawn by the first older page${n > 1 ? ' (load ' + n + ')' : ''}`) : null;
          const noted = f ? await evaljs(G_NOTE) : null;
          await sleep(300);
          return { f, noted };
        };
        const gNext = async (s) => {
          const g = s.noted ? await gWheel(SIDG, (x) => x.replaced === true || x.asked >= 3, 150000, `§4i (g) ${lang}: the next older page, the range's copy replacing the first one`) : null;
          await sleep(400);
          return g ? evaljs(G_READ(SIDG)) : null;
        };
        // 主开发 r11665 (2): THE LEG IS FORMED BY A NEW LOAD, NOT LEFT TO THE RUNNER's SPEED — where the next page is not the range's (the walk
        // not home in the page's wait), the hub's own word on its walk is asked (the route's walk=1: it joins a walk in flight), and the scene is LOADED
        // ONCE MORE; only a SECOND such page is not formed by name (G_WALK, above the loop: (h) asks it too)
        let s = await gOpen(1);
        const { f, noted } = s;
        check(`§4i (g) ${lang}: the first older page, answered as drawn WHILE the far call ran (THE SECOND PLANT: ${noted && noted.ran} card in its running state) — the far call «running…» (${f && f.farTool ? (f.farTool.pending ? 'running…' : 'not pending') : 'not drawn'}); its Input part opened (${JSON.stringify(noted)})`,
          !!f && !!f.farTool && f.farTool.pending === true && f.farTool.gap === true && !!noted && noted.input && noted.prev && noted.first && noted.ran === 1, sayRow(f));
        await shoot(SIDG, `${nos[0]}-running-first-${lang}-1280.png`);
        let r = await gNext(s), reloaded = null;
        console.log(`  · §4i (g) ${lang} load 1: the next older page answered «${r && r.carried ? r.carried.page : 'no word'}» (主开发 r13196 (2): the word printed at every load)`);
        if (r && r.carried && r.carried.page !== 'range') {
          const word = r.carried.page;
          const walked = await evaljs(G_WALK(SIDG));
          await closeView(SIDG); await evaljs(UNPLANT);
          s = await gOpen(2);
          r = await gNext(s);
          reloaded = { walked: !!walked && walked.asked === true && walked.status === 200, page: r && r.carried ? r.carried.page : null, runningFirst: !!s.f && !!s.f.farTool && s.f.farTool.pending === true && !!s.noted && s.noted.ran === 1 };
          console.log(`  · §4i (g) ${lang}: the first load answered «${word}» — the hub's walk asked (${JSON.stringify(walked)}), the scene loaded once more: ${JSON.stringify(reloaded)}`);
        }
        const gFormed = !r || (!!r.carried && r.carried.page === 'range');
        if (!gFormed) { skipped.push(`§4i (g) ${lang} NOT FORMED (the next page answered «${r.carried ? r.carried.page : 'no word'}», not the range${reloaded ? ', AGAIN after the hub\'s walk landed and the scene loaded once more' : ''}: the walk was not home)`); console.log(`  ⊘ SKIP §4i (g) ${lang}: NOT FORMED — the next older page was answered «${r.carried ? r.carried.page : 'no word'}», never the range (the walk was not home); the replace is not judged`); }
        else check(`§4i (g) ${lang}: the range after${reloaded ? ' (formed by a NEW LOAD after the hub\'s walk landed: ' + JSON.stringify(reloaded) + ')' : ''} (the copy carried by the plant: ${JSON.stringify(r && r.carried)}) — the far call REPLACED IN PLACE: ${r && r.n} card, a new element ${r && r.replaced}, its place kept ${r && r.placeKept}, its result drawn ${r && r.result} (running… ${r && r.pending}), its Input still open ${r && r.inputOpen}, a short mark «${r && r.mark}» (the whole copy kept: ${r && r.wholeKept}); the page above drawn above the first page's first card (${r && r.above ? `line ${r.above.line} < ${r.above.firstLine}` : 'none'}) (主开发 r9089 (6))`,
          !!r && r.n === 1 && r.replaced === true && r.placeKept === true && r.result === true && r.pending === false && r.inputOpen === true && /^\d+:[0-9a-f]+$/.test(r.mark || '') && r.wholeKept === false
            && !!r.above && r.above.gap === true && r.above.line < r.above.firstLine, JSON.stringify(r));
        await shoot(SIDG, `${nos[1]}-range-after-${lang}-1280.png`, `(() => { const c = document.querySelector('.chat-msg[data-tool-id="toolu_e4far_0001"]'); if (c) c.scrollIntoView({ block: 'center' }); return 1; })()`);
        await closeView(SIDG);
      } finally { await evaljs(UNPLANT); }
    }
    // (h) E4 stage 2a: THE FAR TASK's CLOSE — FE's form, the far call a background helper whose notification lies inside the resident
    const SIDH = fixtureSid('e4a'), FH = path.join(PROJ, `${SIDH}.jsonl`), TASK_DONE = 'the far helper finished its review';
    {
      let t = Date.now() - 3 * 86400e3, n = 0;
      const tsh = () => new Date((t += 10e3)).toISOString();
      const fd = fs.openSync(FH, 'w');
      try {
        const put = (o) => fs.writeSync(fd, JSON.stringify(o) + '\n');
        for (let i = 0; i < 1500; i++) {
          put({ type: 'user', message: { role: 'user', content: `task question ${i}` }, uuid: `e4h-u-${n++}`, timestamp: tsh() });
          put({ type: 'assistant', message: { id: `e4hmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `task answer ${i}` }], usage: { input_tokens: 10, output_tokens: 5 } }, uuid: `e4h-a-${n++}`, timestamp: tsh() });
        }
        put({ type: 'user', message: { role: 'user', content: 'task question: the far helper' }, uuid: `e4h-u-${n++}`, timestamp: tsh() });
        put({ type: 'assistant', message: { id: `e4hmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_e4task_0001', name: 'Agent', input: { description: 'review the draft', prompt: 'Review the draft and report back.', run_in_background: true } }], usage: {} }, uuid: `e4h-t-${n++}`, timestamp: tsh() });
        put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_e4task_0001', content: [{ type: 'text', text: 'Async agent launched successfully.\nagentId: a4e4fa0001 (internal ID - do not mention to user.)' }] }] }, uuid: `e4h-r-${n++}`, timestamp: tsh() });
        const BIG = 'o'.repeat(256 * 1024);
        for (let i = 0; fs.fstatSync(fd).size < 34 * 1048576; i++) {
          const tid = `toolu_e4h_${i}`;
          put({ type: 'assistant', message: { id: `e4hmsg_${n}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: tid, name: 'Bash', input: { command: `echo ${i}` } }], usage: {} }, uuid: `e4h-t-${n++}`, timestamp: tsh() });
          put({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tid, content: `ok ${i}` }] }, toolUseResult: { stdout: BIG, stderr: '' }, uuid: `e4h-r-${n++}`, timestamp: tsh() });
          if (i === 12) put({ type: 'queue-operation', operation: 'enqueue', timestamp: tsh(), sessionId: SIDH, content: `<task-notification>\n<task-id>a4e4fa0001</task-id>\n<tool-use-id>toolu_e4task_0001</tool-use-id>\n<status>completed</status>\n<summary>${TASK_DONE}</summary>\n</task-notification>` });
        }
      } finally { fs.closeSync(fd); }
    }
    // 主开发 r13196: (h) IS FORMED AS (g) IS — the page that drew the helper's card says which road answered it: its answer's cards word,
    // read by a tap in the page's own fetch (the card's page: the first gap answer whose messages hold the helper's call). The chip is
    // judged only where that word is the range's. Where it is not (the walk not home, its lane without a page:
    // each draws the page by itself, a helper whose close lies in the resident «running»), the hub's walk is
    // asked (walk=1: it answers once its walk has landed) and the scene loaded once more; still not the range: NOT FORMED by name — never
    // a red of the product, never a green. The word is printed at every load (r13196 (2): the dry tip and the train tip read side by side)
    // `late`: a page the lane had none for comes as one asked before the walk was home (THE PLANT, said: the word alone)
    const PLANT_H = (late) => `(() => { if (!window.__vsFetch0) window.__vsFetch0 = window.fetch; const h = window.__e4h = { pages: [], drew: null }; window.fetch = async (u, o) => {
      const r = await window.__vsFetch0(u, o);
      if (!(typeof u === 'string' && u.includes('/api/session-history-gap') && /[?&]endLine=/.test(u))) return r;
      const j = await r.clone().json().catch(() => null);
      if (!j || !Array.isArray(j.messages)) return r;
      const word = typeof j.cards === 'string' ? j.cards : 'no word'; h.pages.push(word); if (h.drew === null && j.messages.some((m) => String(m && m.id).includes('toolu_e4task_0001'))) h.drew = word;
      return ${late} && word === 'lane' ? new Response(JSON.stringify({ ...j, cards: 'late' }), { status: r.status, headers: { 'Content-Type': 'application/json' } }) : r; }; return 1; })()`;
    const H_WORD = `(() => { const h = window.__e4h || {}; return { drew: h.drew === undefined ? null : h.drew, pages: (h.pages || []).slice(0, 12) }; })()`;
    const closedOf = (f) => !!f && !!f.farTask && f.farTask.chip === null && f.farTask.summary === true && f.farTask.gap === true;
    const hOpen = async (lang, n, { slab = false, late = false } = {}) => {
      FAR_WALK.alone(slab); await evaljs(PLANT_H(late));   // `slab`: the walk's lane has no page for this conversation (THE PLANT of the control, said): scripts/lib/held-walk.mjs
      const tag = late ? ' (late)' : slab ? ' (the control)' : n > 1 ? ` (load ${n})` : '';
      const o = await open(SIDH, `far task ${lang}${tag}`, (x) => x.cards > 0 && x.armed, `§4i (h) ${lang}: the view open and its probe answered${tag}`);
      const f = o ? await wheelUntil(SIDH, (x) => !!x.farTask, 150000, `§4i (h) ${lang}: the far helper's card drawn by an older page${tag}`) : null;
      const w = await evaljs(H_WORD).catch(() => null);
      console.log(`  · §4i (h) ${lang}${tag || ' load 1'}: the page that drew the helper's card answered «${w ? w.drew : 'no read'}» (the older pages' words in order: ${JSON.stringify(w && w.pages)}; 主开发 r13196 (2))`);
      return { f, word: w ? w.drew : null };
    };
    for (const [lang, no] of [['en', '25'], ['zh', '26']]) {
      if (!(await stage(lang, 1280, 800, false))) continue;
      try {
        let { f, word } = await hOpen(lang, 1), reloaded = null;
        if (f && f.farTask && word !== 'range') {
          const walked = await evaljs(G_WALK(SIDH));
          await closeView(SIDH); await evaljs(UNPLANT);
          ({ f, word } = await hOpen(lang, 2));
          reloaded = { walked: !!walked && walked.asked === true && walked.status === 200, word };
          console.log(`  · §4i (h) ${lang}: the first load's page was not the range's — the hub's walk asked (${JSON.stringify(walked)}), the scene loaded once more: ${JSON.stringify(reloaded)}`);
        }
        if (f && f.farTask && word !== 'range') {
          skipped.push(`§4i (h) ${lang} NOT FORMED (the page that drew the helper's card answered «${word}», not the range${reloaded ? ', AGAIN after the hub\'s walk landed and the scene loaded once more' : ''}: that page is drawn by itself — its chip is not the range's to judge)`);
          console.log(`  ⊘ SKIP §4i (h) ${lang}: NOT FORMED — the page that drew the helper's card was answered «${word}», never the range; the chip is not judged`);
        } else check(`§4i (h) ${lang}: an older page's background helper whose close lies inside the resident is drawn CLOSED (${f && f.farTask ? (f.farTask.chip ? `the chip «${f.farTask.chip}»` : 'no running chip') : 'not drawn'}; its summary its first line: ${f && f.farTask && f.farTask.summary}; an older card: ${f && f.farTask && f.farTask.gap}) — the page that drew it answered «${word}»${reloaded ? ' (formed by a NEW LOAD after the hub\'s walk landed)' : ''} — the pass's live copy (E4 stage 2a, 主开发 r9280 (4); RED: test-range-identity §23, stage 1's copy «running»)`,
          closedOf(f), sayRow(f));
        await shoot(SIDH, `${no}-range-far-task-${lang}-1280.png`, `(() => { const c = document.querySelector('.chat-msg[data-tool-id="toolu_e4task_0001"]'); if (c) c.scrollIntoView({ block: 'center' }); return 1; })()`);
        await closeView(SIDH);
      } finally { await evaljs(UNPLANT); }
    }
    // THE CONTROL (主开发 r13196): THE OLD FORM IS RED BY NAME on a page the slab answered: every older
    // page of it is E1's slab: the helper is drawn «running», and the old form's judgement is false; the new form names that page not the
    // range's and judges nothing on it. AND THE PAGE SAYS SO (主开发 r17789: nothing is missing without a word): a sentence where each such page begins
    if (await stage('en', 1280, 800, false)) {
      try {
        const c = await hOpen('en', 1, { slab: true });
        check(`§4i (h) CONTROL (主开发 r13196): on a page the slab answered («${c.word}»), the OLD form is red by name — the helper ${c.f && c.f.farTask ? (c.f.farTask.chip ? `«${c.f.farTask.chip}»` : 'no running chip') : 'not drawn'} (its summary ${c.f && c.f.farTask && c.f.farTask.summary}) — and the new form does not judge it (its word not the range's)`,
          !!c.f && !!c.f.farTask && !closedOf(c.f) && c.word === 'lane', sayRow(c.f));
        const said = (c.f && c.f.rangeNotes) || [];
        check(`§4i (h) such a page says in plain words that it is drawn by itself and what that leaves open: ${said.length} sentence(s), «${said[0]}»`, said.length >= 1 && said.every((x) => /this page is drawn by itself/.test(x) && /may show as still running/.test(x)), JSON.stringify(said));
        await closeView(SIDH);
      } finally { FAR_WALK.alone(false); await evaljs(UNPLANT); }
    }
    // A PAGE DRAWN BEFORE THE WALK WAS HOME IS PUT RIGHT WHILE IT STANDS ON THE SCREEN (主开发 r18016 (2)): no wheel, no press; the helper's card is drawn anew where it is and the sentence goes
    if (await stage('en', 1280, 800, false)) {
      try {
        const c = await hOpen('en', 1, { slab: true, late: true }), first = c.f;
        FAR_WALK.alone(false);   // the walk comes home
        const now = first && first.farTask ? await until(SIDH, (x) => !!x.farTask && x.farTask.chip === null && (x.rangeNotes || []).length === 0, 45000, '§4i (h) the late page put right while it stands') : null;
        check(`§4i (h) a page drawn before the walk was home: the helper «${first && first.farTask && first.farTask.chip}» with its sentence (${first && (first.rangeNotes || []).length}); the walk home, and nothing pressed or turned, it is drawn closed (the chip ${now && now.farTask ? now.farTask.chip : 'not read'}, its summary ${now && now.farTask && now.farTask.summary}) and the sentence is gone`,
          !!first && !!first.farTask && !!first.farTask.chip && (first.rangeNotes || []).length === 1 && !!now && closedOf(now) && now.cards >= first.cards - 1, sayRow(now || first));
        await closeView(SIDH);
      } finally { FAR_WALK.alone(false); await evaljs(UNPLANT); }
    }
  } finally {
    if (farHost) { try { await evaljs(`fetch('/api/hosts/' + encodeURIComponent(${JSON.stringify(farHost)}), { method: 'DELETE' }).then((r) => r.status).catch(() => 0)`); } catch {} }   // (c)'s plant removed
    for (const f of [FA, FB]) { try { fs.chmodSync(f, 0o600); } catch {} }
    if (langScript) { try { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier: langScript }); } catch {} }
    try { await cdp('Emulation.clearDeviceMetricsOverride'); } catch {}
  }
}

// ── 5. THE REAL HOME IS UNTOUCHED. Not "no new entry at all": this box runs
// many real sessions concurrently and a genuine project dir may appear
// mid-run. What must be impossible is a FIXTURE entry — anything this suite
// (or any suite sharing the convention) could have written. src/fixture-guard.js
// owns the predicate; the sweep suite runs the same one over the whole dir.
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
    gateOf(fs.existsSync(path.join(PROJ, `${SID}.jsonl`))) && fs.statSync(path.join(PROJ, `${SID}.jsonl`)).size > 30e6,
    path.join(PROJ, `${SID}.jsonl`));
}

{ // B-1279 / B-442c (主开发 r12761): what the main hub started — and what either hub started under the shared home — ended by identity while the main hub lives, judged
  const first = endsOf(MAIN_ROOTS()), again = endsOf(MAIN_ROOTS());
  check(`B-1279: what the hub started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${srv.pid} ${first.includes(srv.pid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, first.includes(srv.pid) && again.length === 0);
}
ws.close();
const skipTail = skipped.length ? ` · ${skipped.length} skipped: ${skipped.join('; ')}` : '';   // r10747 (5): the closing line names every leg not formed
console.log(failed === 0 ? `ALL PASS${skipTail}` : `${failed} FAILED${skipTail}`);
process.exit(failed ? 1 : 0);
