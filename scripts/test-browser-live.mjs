#!/usr/bin/env node
// AGENT BROWSER P2 — THE LIVE VIEW (docs/design-agent-browser-v2.md §4.2 /
// §4.4 / §3.7; §9's `test-browser-live` row, heavy tier).
//
//   ① the PURE rules (src/browser-stream.js) over the REAL captured shapes
//      (scripts/fixtures/browser-stream/session-0.32.0.json — one real
//      session, the design's first P2 task): stream-status parsing incl. the
//      "already enabled" exit-1 that is NOT a failure, the target ladder
//      (named > default > only > first > ephemeral > no-browser), the viewer
//      verdicts (config aggregated, input refused TYPED in Watch mode), the
//      per-viewer frame gate, the VNC backpressure numbers, and the DPI
//      helper at zoom 1 / 0.8 / 1.25 (viewport px in, device px out);
//   ② the REAL bridge (src/server/browser-stream.js) on a real http server
//      over a FAKE upstream speaking the fixture: cookie auth only (401 with
//      no cookie, before the upgrade), two viewers on ONE upstream connection
//      (fan-out; a late viewer replayed status/tabs + the last frame), the
//      maxFps sent upstream = the MAX across viewers, an `input_mouse` refused
//      with `watch-mode`, a SLOW viewer gets frames DROPPED while the fast one
//      keeps them, the upstream PAUSED past the high-water mark and RESUMED
//      under the low-water one, the relay torn down when the last viewer
//      leaves, a typed status when the upstream dies, a typed refusal for a
//      remote session / an unknown session / a session with no browser;
//   ③ the WINDOW in headless chrome on a worktree server (a fake claude, a
//      fake agent-browser whose `stream status` names the fake upstream's
//      port): frames drawn, the URL/tabs panes, the switcher strip for a
//      session with TWO attachments (switching reconnects to the other
//      profile's port), the viewer count, the DPI pointer helper at 375×667
//      and under a non-1 `--ui-scale`;
//   ③b LANE H (2026-09-25 — the owner watched an agent's ephemeral browser
//      start and saw nothing): a chat session with NO attachment, its chat
//      window open; the session's first `vibespace-browser open <url>` (the
//      SHIPPED CLI, as the agent) ⇒ within 5 s a `browser-live` window is BORN
//      beside the chat in ONE split chain (silently), streaming THAT browser
//      (EPHEMERAL_REF); the recorder's viewer-less tap files the navigation
//      under data/browser-trace/ephemeral and the tool card's Browser actions
//      row shows its thumbnail; the status chip and the session card say
//      "Agent browser · (ephemeral) <session>"; the browser stopping greys the
//      view (`browser_stopped`, never a relaunch by the view) and its next
//      verb reconnects it. CONTROL: the same server with a keeper copy whose
//      holder rows drop the ephemeral ⇒ no window, no trace, no card chip.
//   ④ lane P verify: the REAL binary + the REAL keeper — a live view of a conversation with no browser
//      yet starts nothing (session info stays inactive; the as-shipped `stream status` spawning a daemon is
//      the live control); then the REAL binary (agent-browser ≥ 0.32 + a chrome): one headless
//      chromium on a scratch profile, the real `stream status --json`, the
//      real bridge, one real JPEG frame at a viewer — SKIPs with evidence;
//   ⑤ lane J (inc-muhgv0fb-9i4u "接管浏览器的时候鼠标操作位置不对"): the REAL
//      rung end to end — a session's own ephemeral browser (headless, and
//      HEADED on its own 2560×1440 Xvfb: the owner's shape) opened by the real
//      `vibespace-browser open`, the live view in chrome as the owner's client
//      (1920×963, DPR 2/1, UI scale 100/125 %, the window 1400×800 and 700×900),
//      Take over, a real click where grid cell (10,5) is DRAWN lands on page
//      (525,275) within 2 px (the page reports it); the CONTROL is the pre-fix
//      belief ("the metadata IS the frame") in a patched copy, through the same
//      socket — 71 px headless, 132 px or dropped headed; then a new tab and a
//      `set viewport` re-read; the leg reaps the daemons it started.
//   ⑥ lane J r2 (the 2026-09-25 naive-user study, three operators: typed text
//      vanished or landed in the CHAT COMPOSER — "tomsmithtomsmith…", a password
//      one Enter from sent — an approval queued before a takeover ran a stale
//      step, a click that reached nothing looked like a frozen picture, the
//      picture sat between dark bands): on the same real rung — the fake claude
//      queues a browser `click` approval at spawn, the FIRST takeover answers it
//      stale (the CLI's stdin receives a deny naming browser_paused) and the
//      chat card says why; the picture's band above measured in PIXELS (0 px;
//      the pre-fix centred CSS as the control: > 100 px); a click on a form
//      input ripples at the page point it reached and the bar echoes it; the
//      chat window is ATTACHED (session-lifecycle's chatView.focus) and its
//      composer focused by hand, then "tomsmith", an IME commit and a paste are
//      typed into the client ⇒ the PAGE's input holds all of it and the
//      composer is empty; the CONTROL is the same client rebuilt with the
//      keyboard owner neutered (one edit, esbuild in the leg's worktree) ⇒ the
//      composer gets "tomsmith" and the page gets nothing.
//   ⑧ THE OWNER'S RULING (2026-09-27, "直接打断所有脚本和agent操作，告知agent发生了打断，
//      交还时提醒它重新运行") on the same real rung: the agent's `snapshot` while
//      the user drives is refused [browser_paused] and goes on the re-run list —
//      the explicit Hand back reminds the agent ONCE ("Re-run what was interrupted:
//      snapshot"); then, the chat window attached, the agent's `wait` is IN FLIGHT
//      when the user takes over: VibeSpace's card shows in the conversation at once
//      ("The user took over your browser; 1 operation was interrupted: wait." —
//      nothing delivered), the command ends [browser_interrupted] and the Hand back
//      reminds "Re-run what was interrupted: wait" once.
//   ⑩ lane browser-shared-profile-freeze (fleet fb-8727ee62fb / fb-0898d92d0a): the REAL keeper + proxy + dialog watch + routes
//      + CLI + driver, ONE owner-shared profile, two conversations: a new tab born busy / with a confirm() never holds the
//      other conversation (≤ 2 s; RED CONTROL: a driver on the RAW url is held); a conversation's own silent page is answered
//      page_busy by name. BROWSER_LIVE_ONLY=freeze runs it alone.
//   ⑪ lane passkey-browse-yourself (the owner 2026-10-30 in «自己浏览», a page at /challenge/pk, «还是没有 passkey 提示»): the
//      REAL keeper (HIS press launches the browser), the REAL dialog watch wired like mounts-plugins-wiring, the REAL bridge with
//      his browsing window's socket: the watch opens at his press (no verb, no window), his window's socket gets the passkey fact
//      (replayed to a late window), his Cancel aborts HIS page only, a headed browser's fact names its display (stubbed w.headed)
//      and the For-you item carries the doors, a socket closed under him re-opens, and the census over the roads (ordinary /
//      takeover = the session row / browse-yourself / attach) is non-null in a ceremony. BROWSER_LIVE_ONLY=pk runs it alone.
//   ③b+ lane agent-window-no-pop (owner incident inc-mvhebl4n-rkvr): the agent browser's twin row — the
//      same lane H world with the person in ANOTHER window of this desk when the
//      agent's browser starts ⇒ no live view, the chat's box unchanged, the chat's
//      taskbar badge; the status-bar chip's "Open live view" opens it + focuses it.
//   ⑭ row B-98ea unit 2c (主开发 r8978, the box leg): A REAL LINKED HOLDER — a hub with sign-in ON and the real agent-browser, the
//      suite playing the other VibeSpace through the product's own doors (the owner's code, the pair, the grant, the linked asks):
//      a FRAME of the holder's tab in the owner's watch (the holder shape), the owner's takeover (the linked side's next command:
//      browser_paused with its two instants), the hand-back with a note (its next answer carries it once, with the owner's words).
// Heavy: chrome + a worktree server + (optionally) a real chromium; free ports,
// per-pid scratch paths only.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, scratchHome, freePort, ONBOARDED_SOURCE, vncEnv, deadPort, CHROME_STORE, CHROME_QUIET, driverArgs, chromeNamesProgram, driverHome, endRootedProcesses, withoutVendorKeys, CSP_REPORTS_ENV } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { idOf, endId, endChild } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { tiedUnder, createHeld, holdBrowserRecords, holdDesktopRecords, holdVncRecord, holdSessionMetas, askDriverDaemon, endHeld, holdSocketDaemons, verdict as endVerdict, ownProcesses, ownEnvOf, boundedStop, armSignalEnd, verdictJudged, SESSION_NAMES, driverEnv, nameRoad, heldTable, driverSocketRoot , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8061 / r8217 / r8222): the run's own facts, ended by identity
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { gitEnvFrom } from './git-env.mjs';
import { launchChrome as doorLaunchChrome, waitPortFile } from './cdp-page-target.mjs'; import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
import { agentDoorEnv } from './lib/agent-door-env.mjs';   // 主开发 r15556: an agent's side comes from the door's answer, never built here
import { envWriteLine, ownEnvLook, lookWords, OWN_NAMES } from './lib/stand-in-env.mjs';   // 主开发 r13186: the stand-in's environment, written whole and taken by its conversation's own names
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const S = require('../src/browser-stream.js');
const BS = require('../src/server/browser-stream.js');
const F = require('../src/browser-facts.js');
const AB_ROW = require('../src/browser-verbs.js').AGENT_BROWSER_CLI, { driverAtLeast: abAtLeast } = require('../src/browser-attach.js');   // the tree's ONE driver version row, never a version typed here (r2876)
const { WebSocket, WebSocketServer } = require('ws');

let pass = 0, fail = 0, skipped = 0;
// 主开发 r9168 (a): A RED's DETAIL that is not a string is printed as its JSON (bounded), never «[object Object]» — a red that hides its
// own evidence is a fault of the suite
const detailOf = (x) => { if (typeof x === 'string') return x; try { const s = JSON.stringify(x, (k, v) => (typeof v === 'bigint' ? String(v) : v)); return s === undefined ? String(x) : s; } catch { return String(x); } };
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra ? '\n    ' + detailOf(extra).slice(0, 2000) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (pred, ms, every = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(every); } return pred(); };
const repo = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const FIX = JSON.parse(fs.readFileSync(path.join(repo, 'scripts/fixtures/browser-stream/session-0.32.0.json'), 'utf8'));
const FRAME = FIX.server_to_client.frame;           // a REAL 0.32.0 frame: a 1280×577 JPEG under a 1280×720 metadata claim (lane J)
const JPEG = FRAME.data;
const ROOT = scratch('browser-live');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
// B-1279 (主开发 r8537 F4 / r8677): every environment the suite hands a program leaves the session's seven names (the helper's
// one scrub, driverEnv) and carries the run's OWN temp folder (TMPDIR: RUN_TMP, B-2241) and runtime folder; a leg that names its own
// runtime folder sets it after
const RUN_TMP = path.join(ROOT, 'tmp'), RUN_XDG = path.join(ROOT, 'xr');
for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
// 主开发 r10213 (c) / r10222 / r10228 (B-1279): EACH START's ENV BYTE FOR BYTE — a start's env with its temp folder NAMED at the start
// (r10130's form: RUN_TMP, declared once above) against the same env as it was, COMPARED AT EVERY START: silent when equal, red with the
// kind and the call when not; the names printed once a kind (no value); the starts compared, a kind, counted in one closing line (done)
const envSaid = new Map(), envUnequal = [], envGained = new Set(), PRODUCT_TMP = new Map();
const envUnequalWords = (kind, call, k, before, after) => (JSON.stringify(before) === JSON.stringify(after) ? '' : `r10228: the ${kind}'s env at its start ${k} (${call}) is NOT byte for byte what it was (every name, every value, their order)`);
const envNamesLeg = (kind, call, before, after) => { const n = (e) => Object.keys(e || {}).join(' '), k = (envSaid.get(kind) || 0) + 1; envSaid.set(kind, k);
  if (k === 1) { console.log(`  · r10222 the ${kind}'s env, names BEFORE: ${n(before)}`); console.log(`  · r10222 the ${kind}'s env, names AFTER:  ${n(after)}`); }
  const red = envUnequalWords(kind, call, k, before, after); if (red) { envUnequal.push(`${kind}: ${call}`); ok(false, red, { before: n(before), after: n(after) }); } };
// 主开发 r10233 (i)'s form: an ask handed an env with NO TMPDIR (leg ⑭'s holder, abEnv14: its scrub names no tmp, the runner's is dropped)
// GAINS exactly one name, TMPDIR = RUN_TMP, at its end — its own kind, said by name, never «equal»
const envGainWords = (kind, call, k, before, after, name, value) => (!Object.prototype.hasOwnProperty.call(before, name) && JSON.stringify(after) === JSON.stringify({ ...before, [name]: value }) ? '' : `r10233: the ${kind}'s env at its start ${k} (${call}) is NOT its env as it was with exactly one name gained (${name}, at its end)`);
const askLeg = (gains, call, before, after) => {
  if (!gains) return envNamesLeg('driver ask', call, before, after);
  const kind = "driver ask (leg ⑭'s holder: no TMPDIR handed)", n = (e) => Object.keys(e || {}).join(' '), k = (envSaid.get(kind) || 0) + 1; envSaid.set(kind, k); envGained.add(kind);
  if (k === 1) { console.log(`  · r10233 the ${kind}'s env, names BEFORE: ${n(before)}`); console.log(`  · r10233 the ${kind}'s env, names AFTER:  ${n(after)} — ONE NAME GAINED: TMPDIR`); }
  const red = envGainWords(kind, call, k, before, after, 'TMPDIR', RUN_TMP); if (red) { envUnequal.push(`${kind}: ${call}`); ok(false, red, { before: n(before), after: n(after) }); } };
const productTmp = (what, v) => { if (!PRODUCT_TMP.has(what)) PRODUCT_TMP.set(what, new Set()); PRODUCT_TMP.get(what).add(String(v)); };   // r10222: the folder the PRODUCT handed, as read
const callOf = (args) => args.map((a) => String(a).replace(/^https?:\/\/127\.0\.0\.1:\d+/, '').replace(/^\/(?:[^/]+\/)*([^/]+)$/, '$1')).join(' ').slice(0, 120);   // the call as said (a page's port, a path's folders dropped)
const procs = new Set();
const worktrees = new Set();
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// ONE held set for the whole run (its verdict): every keeper's records under ROOT (each data folder with a browser-profiles.json —
// the driver's daemon with its group, the browser it recorded, their children: the product's own stop leaves no crash handler — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net); a desktop-apps.json — xpra, its Xvfb and the apps, K4/K6; a vnc.json of this run's display and port; the session metas,
// K7: wrapper, child and the dtach master as the wrapper's parent while it lives), the suite's own children by their handles
// (the worktree hubs with their trees — K5 — the client Chromes, ⑤'s own Xvfb), each named session's daemon by the driver's own
// launch-free answer, the fake driver's daemons by their own «pid start» records. The records are read EVERY SECOND while the
// run lives (a browser a keeper or a leg ends between two reads is held while it lived), again before each leg's own stops, and
// at the end; each leg still ends its own daemons when it ends (reapDaemons), and the end ends what is held by identity, then
// the shared narrowed end over every root of this run; the suite's own verdict line counts what still stands (r8222 (3)).
const sayOnceSet = new Set();
const sayOnce = (m) => { if (!sayOnceSet.has(m)) { sayOnceSet.add(m); console.error(`  ${m}`); } };
const sayErr = (e) => sayOnce(`keeper-record-ends: ${e && e.message}`);
const runHeld = createHeld({ say: sayOnce });
const ROAD = nameRoad(runHeld, "each leg's own stops (the keepers', the display keeper's, the hub's) and the driver's own closes, before the leg's identity end");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
let ranDriver = false;   // B-1279 (主开发 r8537): set where a leg asks the REAL driver of the sessions it ran — a run that then names nothing is red
const EXTRA_ROOTS = [];   // this run's other scratch roots (a short socket root, the scratch homes), as each leg makes them
// 主开发 r9136 (THE LAW, r9130: a gate suite never claims a machine-global name): THE SUITE's OWN END judges every record the keepers
// this suite started wrote — noted each time the run's records are read (holdNow), so a leg's records count even after its own
// folders are gone — by its socket folder's NAME against every root this run named (a name, never a read of the folder it names)
const PROD_SOCK = '/tmp/vs-ab-' + (typeof process.getuid === 'function' ? process.getuid() : 'u');   // the machine's per-uid socket folder: named, never read
const RECORDS_SEEN = new Map();   // '<store>\u0000<profile id>' → { file, profileId, socketDir, launch }
const outsideRoots = (recs, roots) => { const rs = roots.filter(Boolean).map((r) => path.resolve(r)); return recs.filter((x) => { const s = path.resolve(String(x.socketDir)); return !rs.some((r) => s === r || s.startsWith(r + path.sep)); }); };
const noteRecords = (dirs) => { for (const d of dirs) { const f = path.join(d, 'browser-profiles.json'); let m = null; try { m = JSON.parse(fs.readFileSync(f, 'utf8')).browsers; } catch { m = null; }
  if (m && typeof m === 'object') for (const [id, rec] of Object.entries(m)) if (rec && typeof rec === 'object' && rec.socketDir) RECORDS_SEEN.set(f + '\u0000' + id, { file: f, profileId: id, socketDir: String(rec.socketDir), launch: rec.launch || null }); } };
const rootsNow = () => [ROOT, ...EXTRA_ROOTS].filter((r) => fs.existsSync(r));
const holdKid = (c, kind) => { const id = c && Number(c.pid) > 1 && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { runHeld.add(id, kind, 'its handle'); runHeld.addTree(id, kind, 'its handle'); } };
const holdRecorded = (pid, start, kind) => { if (Number(pid) > 1 && start) runHeld.add({ pid: Number(pid), starttime: String(start) }, kind, 'its own «pid start» record'); };
/** the folders under `root` (to `depth`) that hold a keeper's record: a browser store, a desktop store, a VNC record, session metas */
function recordDirsUnder(root, depth = 3) {
  const out = [], SKIP = ['node_modules', '.git', 'src', 'public', 'docs', 'scripts', 'sockets', 'session-meta', 'desktop-apps', 'browser-profiles', 'browser-env'];
  const walk = (d, n) => {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    if (es.some((e) => (e.isFile() && ['browser-profiles.json', 'desktop-apps.json', 'vnc.json'].includes(e.name)) || (e.isDirectory() && e.name === 'session-meta'))) out.push(d);
    if (n > 0) for (const e of es) if (e.isDirectory() && !SKIP.includes(e.name)) walk(path.join(d, e.name), n - 1);
  };
  walk(root, depth);
  return out;
}
const holdNow = () => {
  for (const p of procs) holdKid(p, 'the suite\'s own child');
  const roots = rootsNow(), dirs = recordDirsUnder(ROOT);
  if (!dirs.length) return;
  noteRecords(dirs);   // 主开发 r9136: what the suite's own end judges
  try { holdBrowserRecords(runHeld, roots, dirs.filter((d) => fs.existsSync(path.join(d, 'browser-profiles.json')))); } catch (e) { sayErr(e); }
  try { holdDesktopRecords(runHeld, roots, dirs.filter((d) => fs.existsSync(path.join(d, 'desktop-apps.json')))); } catch (e) { sayErr(e); }
  try { holdVncRecord(runHeld, roots, dirs.filter((d) => fs.existsSync(path.join(d, 'vnc.json'))), { display: VNC_ENV.VIBESPACE_VNC_DISPLAY, port: VNC_ENV.VIBESPACE_VNC_PORT }); } catch (e) { sayErr(e); }
  try { holdSessionMetas(runHeld, roots, dirs.filter((d) => fs.existsSync(path.join(d, 'session-meta')))); } catch (e) { sayErr(e); }
};
const holdTick = setInterval(() => { try { holdNow(); } catch { /* the next tick reads again */ } }, 1000); holdTick.unref();
let endDone = null;
function endAll() {
  clearInterval(holdTick);
  try { holdNow(); } catch { /* best effort */ }
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }   // the hubs and the clients by their handles, after their trees were read
  try { holdNow(); } catch { /* best effort */ }   // what a hub recorded in its last moment, read once more
  let ended = { signalled: [], hard: [] };
  try { holdSocketDaemons(runHeld, { bin: (() => { try { return F.binaryResolver('agent-browser', process.env)() || null; } catch { return null; } })(), env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), roots: rootsNow().filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // B-1279 (主开发 r8679 / r8693): the end asks the driver only where a daemon's own socket stands, before it ends what it holds
  try { ended = endHeld(runHeld); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  for (const r of rootsNow()) { try { endRootedProcesses(r); } catch (e) { console.error(`  the shared end: ${e && e.message}`); } }
  return { ended, v: endVerdict(runHeld) };
}
function cleanup() {
  // ③'s session outlives the SIGKILLed server by design (dtach master + wrapper + the fake claude's `sleep`) — the scratch reaper
  // found them after every run (lane H verify r1): its session meta names them (B-1279, above)
  if (!endDone) endDone = endAll();
  for (const wt of worktrees) { try { execFileSync('git', ['-C', repo, 'worktree', 'remove', '--force', wt], { stdio: 'ignore', timeout: 20000 }); } catch { } }
  fs.rmSync(ROOT, { recursive: true, force: true });
  try { fs.rmSync(fakeHome, { recursive: true, force: true }); } catch { }
  for (const h of extraHomes) { try { fs.rmSync(h, { recursive: true, force: true }); } catch { } }
}
let fakeHome = null;
const extraHomes = [];
process.on('exit', cleanup);
armSignalEnd(() => { cleanup(); return endDone; });   // B-1279 (主开发 r8537): the signals run the same end under the shared road and print its verdict
/** The REAL agent-browser daemons a leg started outlive `close --all` (children gone, the daemon stays — 90 of them were
 *  found alive from earlier runs). B-1279 (主开发 r8061): ended by FACTS the run holds, never a listing that opens every process's
 *  environment — (1) the leg's keeper's OWN records (scripts/lib/keeper-record-ends.mjs: each daemon by its pid and start, tied by
 *  its socket folder under this run's roots), then (2) each session the leg names, by the DRIVER's own word (driverDaemonOf). Each
 *  is signalled with its process group (it leads the group its Chrome is in): SIGTERM, a bounded grace, then SIGKILL — each only
 *  while it is still that process. `sessions` = the pairs that name a session: AGENT_BROWSER_SESSION, and its NAMESPACE / SOCKET_DIR
 *  where the leg's driver ran with them. → the pids signalled */
function reapDaemons({ env = {}, sessions = [], data = [], roots = [ROOT] } = {}) {
  ROAD.ran();   // B-1279 (主开发 r8789): each leg reaps after its own stops
  const h = createHeld({ say: sayOnce });
  const kd = data.filter((d) => fs.existsSync(path.join(d, 'browser-profiles.json')));
  try { if (kd.length) holdBrowserRecords(h, roots, kd); } catch (e) { sayErr(e); }
  let bin = null; try { bin = F.binaryResolver('agent-browser', env)(); } catch { }
  if (bin && sessions.length) ranDriver = true;
  for (const se of sessions) { try { askDriverDaemon(h, { bin, env: { ...env, ...se }, roots, what: `session ${se.AGENT_BROWSER_SESSION}` }); } catch (e) { sayErr(e); } }
  for (const id of h.ids.values()) runHeld.add(id, id.kind, id.from, { group: id.group });   // the run's own verdict counts them too
  const r = endHeld(h, { graceMs: 3000 });   // SIGTERM with each one's group, a bounded grace on the road, SIGKILL — each only while still that process
  return r.signalled.map((x) => x.pid);
}
/** B-1279 (主开发 r8222): HOLD (never end) each named session's daemon with its tree, as the driver names it — read while it lives */
function holdSessions({ env = {}, sessions = [], roots = [ROOT] } = {}) {
  let bin = null; try { bin = F.binaryResolver('agent-browser', env)(); } catch { }
  if (bin && sessions.length) ranDriver = true;
  for (const se of sessions) { try { askDriverDaemon(runHeld, { bin, env: { ...env, ...se }, roots, what: `session ${se.AGENT_BROWSER_SESSION}` }); } catch (e) { sayErr(e); } }
}
/** B-1279 (主开发 r8061): a REAL driver daemon named by the DRIVER's own word — `session info --json` under the session's pairs in the
 *  leg's env (launch-free: the one call that never starts or restarts a daemon, src/browser-verbs.js), taken only when the socket
 *  folder it answers lies under one of this run's own roots by path segments through no link, and the pid's start is no earlier than
 *  this run's own. → its identity, or null (not shown) */
const ME0 = idOf(process.pid);
function driverDaemonOf(env, sessionEnv, roots = [ROOT], gains = false) {   // 主开发 r10213 (c): `gains` — the caller hands an env with NO TMPDIR (leg ⑭'s abEnv14): its ask GAINS that one name
  let bin = null; try { bin = F.binaryResolver('agent-browser', env)(); } catch { }
  if (!bin || !sessionEnv || !sessionEnv.AGENT_BROWSER_SESSION) return null;
  const e = { ...env, ...sessionEnv, AGENT_BROWSER_JSON: '1' };
  askLeg(gains, `session ${sessionEnv.AGENT_BROWSER_SESSION}`, driverEnv(e, { roots }), driverEnv(e, { roots, tmp: RUN_TMP }));   // 主开发 r10228: compared at EACH ask
  let out = ''; try { out = execFileSync(bin, ['session', 'info', '--json'], { env: driverEnv(e, { roots, tmp: RUN_TMP }), encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (x) { out = String((x && x.stdout) || ''); }
  let d = null; try { const j = JSON.parse(String(out).trim().split('\n').pop()); d = j && j.data && typeof j.data === 'object' ? j.data : null; } catch { }
  return ownDaemon(d, roots);
}
/** the identity of the daemon a `session info` answer names — only when its socket folder is one of `roots` (or a folder under one,
 *  through no link) and its start is no earlier than this run's own; else null */
function ownDaemon(d, roots) {
  if (!d || !d.active || !Number.isInteger(d.pid) || d.pid <= 1) return null;
  const sd = String(d.socketDir || '');
  const tied = roots.some((r) => { try { return (path.resolve(sd) === path.resolve(r) && !fs.lstatSync(r).isSymbolicLink()) || tiedUnder(sd, r); } catch { return false; } });
  if (!sd || !tied) return null;
  const id = idOf(d.pid);
  return id && ME0 && Number(id.starttime) >= Number(ME0.starttime) ? id : null;
}
/** B-1279 (主开发 r8537 F2): the sockets the driver's daemons listen on under a socket folder of this run's own
 *  (`<root>/namespaces/<ns>/run/<session>.sock`, src/browser-profiles.js). A daemon carries its socket folder only in its
 *  environment, which no reader opens: its own socket file is the witness. Files of the run's own folder only — never a process */
function socketsUnder(dir, depth = 4) {
  const out = [];
  const walk = (d, n) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { if (e.isSocket()) out.push(path.join(d, e.name)); else if (e.isDirectory() && n > 0) walk(path.join(d, e.name), n - 1); } };
  walk(dir, depth);
  return out;
}
/** still THAT process: the same start, and not a zombie */
function stillThat(id) {
  const now = id && idOf(id.pid);
  if (!now || String(now.starttime) !== String(id.starttime)) return false;
  try { const st = fs.readFileSync(`/proc/${id.pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2).split(' ')[0] !== 'Z'; } catch { return false; }
}
/** the pairs that name each of `names` as a session: under the profile's namespace (a lease on the attach road) AND under its own
 *  name (a spawn's pairs) — asking a session that has no daemon starts nothing */
function leaseSessions(profileNs, names) {
  const out = [];
  for (const n of names) { out.push({ AGENT_BROWSER_SESSION: n, AGENT_BROWSER_NAMESPACE: profileNs }); if (n !== profileNs) out.push({ AGENT_BROWSER_SESSION: n, AGENT_BROWSER_NAMESPACE: n }); }
  return out;
}
/** the data folders under `root` (to `depth`) that hold a keeper's store — its record file, read by keeper-record-ends */
function keeperDataUnder(root, depth = 3) {
  const out = [];
  const walk = (d, n) => {
    let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
    if (es.some((e) => e.isFile() && e.name === 'browser-profiles.json')) out.push(d);
    if (n > 0) for (const e of es) if (e.isDirectory() && !['node_modules', '.git', 'src', 'public', 'docs', 'scripts', 'sockets', 'session-meta'].includes(e.name)) walk(path.join(d, e.name), n - 1);
  };
  walk(root, depth);
  return out;
}
const done = () => {
  // B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
  if (!endDone) {
    endDone = endAll();
    console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
    // B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing);
    // B-1279 (主开发 r8537): unless a real driver ran — a run that then named nothing is red
    const vj = verdictJudged(endDone.v, { ranDriver });
    if (vj.judged) ok(vj.pass, vj.text, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
    // 主开发 r9136: ONE judged line over every hub this suite started — no keeper record names a socket folder outside the run's own
    // roots (a leg that takes the attach road by mistake is red here, not a daemon left on the box)
    { const recs = [...RECORDS_SEEN.values()], out = outsideRoots(recs, [ROOT, ...EXTRA_ROOTS]);
      ok(out.length === 0, `THE SUITE's OWN END (主开发 r9136): no keeper record this suite's run wrote names a socket folder outside the run's own roots — ${recs.length} record(s) read through the run, ${out.length} outside`, out);
      // ITS RED: a record naming a folder under the machine's per-uid socket folder (a name only: nothing made, nothing read)
      const plantedRec = { socketDir: path.join(PROD_SOCK, 'bp-00000000') };
      ok(outsideRoots([plantedRec], [ROOT, ...EXTRA_ROOTS]).length === 1 && outsideRoots([{ socketDir: path.join(ROOT, 'x', 'run') }], [ROOT, ...EXTRA_ROOTS]).length === 0,
        'RED CONTROL: a record naming the machine\'s per-uid socket folder is judged outside the run\'s roots; one under the run\'s root is not', plantedRec); }
    // 主开发 r10228 / r10213 (c): THE COUNT, after the end (every ask too) — every kind named, 0 included (a partial run names fewer)
    { const kinds = [...new Set(['keeper runtime and facts (leg 9)', 'driver call (leg 9: abRun)', 'run helper (leg 10)', 'run helper (leg 12)', 'hub agent CLI (ephemeral legs)', 'runtime exec (ephemeral legs)', 'driver ask', 'driver ask (leg ⑭\'s holder: no TMPDIR handed)', ...envSaid.keys()])];
      ok(envUnequal.length === 0, `r10228 / r10213 (c): each start's env compared at its own start — byte for byte what it was, or (leg ⑭'s holder ask, handed no TMPDIR) exactly one name gained, TMPDIR: ${kinds.map((k) => { const c = envSaid.get(k) || 0; return `${k} ${c} start${c === 1 ? '' : 's'}${envGained.has(k) ? ', each one name gained (TMPDIR)' : ''}`; }).join(', ')}`, envUnequal); }
    { const one = envUnequalWords('run helper (leg 10)', 'planted', 2, { A: '1', TMPDIR: '/r/t' }, { A: '1', TMPDIR: '/r/u' }), order = envUnequalWords('run helper (leg 10)', 'planted', 1, { A: '1', B: '2' }, { B: '2', A: '1' }), same = envUnequalWords('run helper (leg 10)', 'planted', 1, { A: '1', B: '2' }, { A: '1', B: '2' });
      ok(one.includes("the run helper (leg 10)'s env at its start 2 (planted) is NOT") && !!order && same === '', 'r10228 RED: a start whose env differs in one value, or only in the order of its names, is red by its kind and its call; an equal one is silent', { one, order, same }); }
    { const B0 = { A: '1', B: '2' }, gained = envGainWords('driver ask', 'planted', 1, B0, { A: '1', B: '2', TMPDIR: '/r/t' }, 'TMPDIR', '/r/t'), first = envGainWords('driver ask', 'planted', 2, B0, { TMPDIR: '/r/t', A: '1', B: '2' }, 'TMPDIR', '/r/t'),
        two = envGainWords('driver ask', 'planted', 3, B0, { A: '1', B: '2', TMPDIR: '/r/t', C: '3' }, 'TMPDIR', '/r/t'), had = envGainWords('driver ask', 'planted', 4, { ...B0, TMPDIR: '/r/s' }, { ...B0, TMPDIR: '/r/t' }, 'TMPDIR', '/r/t');
      ok(gained === '' && /at its start 2 \(planted\) is NOT its env as it was with exactly one name gained \(TMPDIR, at its end\)/.test(first) && !!two && !!had, 'r10233 RED: an ask whose env gains TMPDIR anywhere but its end, gains a second name, or had a TMPDIR already, is red by its kind and its call; exactly one name gained at the end is silent', { gained, first, two, had }); }
    // 主开发 r10222 (B-1279): WHAT THE JUDGE TAKES ON ITS WORD, THE RUN PROVES — the folder every start names (RUN_TMP) lies under the
    // suite's own root (a scratch folder of the run's own) and IS the folder the product handed, wherever the run read one: the hub's
    // agent env (its TMPDIR, read back from the agent) and the product runtime's exec env
    { const underRoot = (v, d) => { const s = String(v == null ? '' : v); return s === d || s.startsWith(d + '/'); };
      const tmpFaults = (t, root = ROOT, seen = PRODUCT_TMP) => [!underRoot(t, root) && `its temp folder ${t} is not under its root ${root}`, ...[...seen].filter(([, s]) => ![...s].every((v) => v === t)).map(([w, s]) => `${w} handed ${[...s].join(' ')} where the starts name ${t}`)].filter(Boolean);
      ok(tmpFaults(RUN_TMP).length === 0 && fs.existsSync(RUN_TMP), `r10222: the temp folder the suite's starts name (${RUN_TMP}) lies under the suite's own root, a scratch folder of the run's own, and is the folder the product handed — ${[...PRODUCT_TMP].map(([w, s]) => `${w}: ${s.size} read`).join(', ') || 'no product env read in this run'}`, tmpFaults(RUN_TMP));
      const planted = path.join(path.dirname(ROOT), `${path.basename(ROOT)}-elsewhere`, 'tmp'), handed = new Map([['a planted product env', new Set(['/elsewhere/tmp'])]]);
      ok(tmpFaults(planted, ROOT, new Map()).length === 1 && /is not under its root/.test(tmpFaults(planted, ROOT, new Map())[0]) && tmpFaults(RUN_TMP, ROOT, handed).length === 1 && /a planted product env handed \/elsewhere\/tmp/.test(tmpFaults(RUN_TMP, ROOT, handed)[0]), 'r10222 RED: a temp folder planted outside the root fails the leg, and so does a product env that handed another folder', { outside: tmpFaults(planted, ROOT, new Map()), handed: tmpFaults(RUN_TMP, ROOT, handed) }); }
  }
  console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`); process.exit(fail ? 1 : 0); };

// ═══ ⑨ LANE ONE-BROWSER-B1 (design q-026 r1 §2.1 / §3 row B1): THE ATTACH ROAD on a REAL Chrome + a REAL xpra display ═══
// The REAL keeper with the REAL desktop machine half (src/desktop-serve.js → desktop-display's xpra-seamless recipe) as its
// display keeper: `start` opens a display-only session, spawns Google Chrome on it with the attach argv, reads its NEW
// DevToolsActivePort; the REAL driver then runs as the agent (the attach answer's pairs: AGENT_BROWSER_CDP + the config's
// socket root): a LOCAL page opened, `snapshot -i`, stream frames arriving, `navigator.webdriver === false`; an X click
// (xdotool on the SESSION's display — a private viewer attached so xpra maps the window) lands on the page as a trusted
// click while CDP stays live; the stop ends Chrome and its display. CONTROLS: the same Chrome argv WITHOUT
// AutomationControlled ⇒ webdriver true (the flag is load-bearing — the RED control); the DRIVER road on the same box
// (agent-browser launches Chrome itself in its hidden window) ⇒ webdriver true with `browser.automationFlag` off, false
// with it on (the default passes the flag through the config). Private world only: scratch HOME / XDG_RUNTIME_DIR /
// profiles / socket roots, no session bus, the viewer on a pinned high display; every daemon by its keeper's record or the driver's
// own session info (B-1279, 主开发 r8061).
// PNGs: VIBESPACE_B1_PNG_DIR (optional) receives the session display's root and one stream frame.
async function legAttach() {
  console.log('— ⑨ lane one-browser-b1: the keeper spawns a REAL Google Chrome on its own xpra display; the REAL driver attaches');
  const DD = require('../src/desktop-display.js');
  const envBase = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  const realBin = F.binaryResolver('agent-browser', envBase)();
  const binOf = (n) => DD.binOnPath(n, { env: envBase });
  const need = { 'agent-browser': realBin, 'google-chrome': binOf('google-chrome'), xpra: binOf('xpra'), xauth: binOf('xauth'), xdotool: binOf('xdotool'), Xvfb: binOf('Xvfb') };
  const missing = Object.entries(need).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) { skip(`⑨ the attach road's real leg: ${missing.join(', ')} not on this machine`); return; }
  const K9 = require('../src/server/browser-keeper.js');
  const DS9 = require('../src/desktop-serve.js');
  const AT9 = require('../src/browser-attach.js');
  const ATL9 = require('../src/server/browser-attach-launch.js');
  const B9 = require('../src/browser-profiles.js');
  const R9 = path.join(ROOT, 'b1'); const SB = scratch('b1'); EXTRA_ROOTS.push(SB); // the socket root must stay short (≤ 103-byte socket paths; an attach browser's folder carries the VibeSpace's id, row B-3f56: 18 signs at the most)
  for (const d of [R9, SB, path.join(R9, 'home'), path.join(R9, 'xdg'), path.join(R9, 'data'), path.join(R9, 'desk')]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  const env = { ...envBase, HOME: driverHome(path.join(R9, 'home')), XDG_RUNTIME_DIR: path.join(R9, 'xdg') };   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
  for (const k of ['DBUS_SESSION_BUS_ADDRESS', 'DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY']) delete env[k]; // never the owner's bus or display
  const PNG = process.env.VIBESPACE_B1_PNG_DIR || null; if (PNG) fs.mkdirSync(PNG, { recursive: true });
  const hidden = { log() { }, warn() { }, error() { } };
  const sess9 = [];   // B-1279 (主开发 r8061): the sessions this leg's driver ran, each named to the driver itself at the end
  const alive9 = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  const extra = [];
  // the LOCAL page: one full-viewport button that records every click (trusted or not) — never a vendor page
  const page = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><title>B1 attach probe</title><style>html,body{margin:0;height:100%}#big{position:fixed;inset:0;width:100vw;height:100vh;font:32px sans-serif;background:#e8f0ff}</style><button id=big>B1 big button</button><script>window.__b1={n:0,trusted:0};document.getElementById("big").addEventListener("click",(e)=>{window.__b1.n++;if(e.isTrusted)window.__b1.trusted++;document.title="clicked "+window.__b1.n;});</script>'); });
  await new Promise((r) => page.listen(0, '127.0.0.1', r));
  const PAGE = `http://127.0.0.1:${page.address().port}/`;
  const ds = DS9.install({ dataDir: path.join(R9, 'desk'), env: () => env, log: hidden });
  const dk = { facts: (o) => ds.facts(o), launchDisplay: (b) => ds.launchDisplay(b), x11EnvFor: (id) => ds.x11EnvFor(id), stop: (id, o) => ds.stop(id, o), liveRecords: () => ds.liveRecords() };
  const settings = { 'browser.idleTimeoutMs': 600000 };
  // B-8695 (主开发 r4612): the harness's OWN Chrome program, written into this world's folder and first on the KEEPER env's PATH alone
  // (the display, the driver, the viewer and the control's spawn keep `env`): the attach road's Chrome resolves no name off the box,
  // and the keeper's argv is the product's, unchanged
  const NP = chromeNamesProgram(path.join(R9, 'chrome-bin'), env);
  const kenv = driverEnv(NP ? NP.env : env, { roots: [ROOT, SB], tmp: RUN_TMP });   // B-1279 (主开发 r9624 / r9721 / r10213 (c)): its own statement (a census follows a declaration); its temp folder RUN_TMP, named
  envNamesLeg('keeper runtime and facts (leg 9)', 'kenv, made once for both', driverEnv(NP ? NP.env : env, { roots: [ROOT, SB] }), kenv);   // 主开发 r10228: the one env its two starts take
  // (kenv also reaches the keeper's runtime and facts: a driver road that looked up google-chrome there would get the program, and its own
  // DRIVER_NAMES comes after the program's rule — Chrome keeps the last copy of a switch, so the driver's one rule still wins: no conflict)
  const mkK = (o = {}) => K9.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(R9, o.data || 'data'), homeDir: env.HOME, env: () => kenv, serverSetting: (x) => settings[x], runtime: F.createBrowserRuntime({ env: kenv }), facts: F.createBrowserFacts({ env: kenv }), log: hidden, install: false, tickMs: 3600e3, attachSocketBase: SB, ...o.k });
  const abRun = (args, pairsEnv, timeout = 30000) => new Promise((resolve) => { envNamesLeg('driver call (leg 9: abRun)', callOf(args), { ...env, ...pairsEnv }, { ...env, ...pairsEnv, TMPDIR: RUN_TMP }); require('node:child_process').execFile(realBin, args, { env: { ...env, ...pairsEnv, TMPDIR: RUN_TMP }, encoding: 'utf8', timeout }, (err, stdout, stderr) => resolve({ ok: !err, out: String(stdout || '').trim(), err: String(stderr || '').trim() })); });
  const x = (args, xenv, timeout = 10000) => { try { return execFileSync(args[0], args.slice(1), { env: { ...env, ...xenv }, encoding: 'utf8', timeout }).trim(); } catch (e) { return null; } };
  let k = null, viewerX = null, viewer = null;
  try {
    k = mkK({ k: { displaySessions: dk } });
    const p = k.createProfile({ label: 'B1 live' }, { owner: { kind: 'instance', id: null } });
    const t0 = Date.now();
    const v = await k.start(p.id, { why: 'heavy' });
    const startMs = Date.now() - t0;
    const rec = k._reg().browsers[p.id];
    const drec = rec.displaySession ? ds.get(rec.displaySession.id) : null;
    ok(v.state === 'ready' && rec.launch === 'attach' && gateOf(drec) && drec.state === 'ready' && gateOf(DA9.isDisplayForBrowser(drec)) && drec.forBrowser === p.id && drec.backend === 'xpra', `⑨ start: the ATTACH road — a display-only xpra session (${drec && drec.display}, its picture ${drec && drec.sock ? 'at a file' : `on port ${drec && drec.port}`}) and the keeper's own Chrome on it (${startMs} ms)`, JSON.stringify({ state: v.state, launch: rec.launch, why: rec.launchWhy, err: rec.lastError, d: drec && { state: drec.state, err: drec.lastError } }));
    if (!(v.state === 'ready' && rec.launch === 'attach' && drec)) return;
    const argv = fs.readFileSync(`/proc/${rec.pid}/cmdline`, 'utf8').split('\0').filter(Boolean);
    ok(!!NP && rec.executable === NP.program && verdictOf(argv.includes(NP.rule)), `⑨ the attach Chrome came through the harness's Chrome program (B-8695): the keeper ran it (its recorded executable) and the names rule stands on the real Chrome's own command line, the product's argv beside it`, { exe: rec.executable, program: NP && NP.program, ruled: argv.includes(NP && NP.rule) });
    ok(gateOf(AT9.ATTACH_REQUIRED.every((f) => argv.includes(f))) && !argv.some((a) => a.startsWith('--disable-sync')) && gateOf(argv.includes(`--user-data-dir=${p.dir}`)) && verdictOf(/chrome$/.test(argv[0])), `⑨ the REAL Chrome's own command line: every required flag, its profile dir, NO --disable-sync (${path.basename(argv[0])}, ${argv.length} args)`, argv.join(' '));
    ok(gateOf(/^Chrome\/\d+\./.test(rec.cdpBrowser || '')) && rec.cdpPort === Number(fs.readFileSync(path.join(p.dir, 'DevToolsActivePort'), 'utf8').split('\n')[0]) && verdictOf((ownEnvOf({ pid: rec.pid, starttime: rec.starttime }, { what: '⑨: the display the keeper handed its own attach Chrome', values: ['DISPLAY'] }).values || {}).DISPLAY === drec.display), `⑨ its port = the NEW DevToolsActivePort (${rec.cdpPort}); it answers as ${rec.cdpBrowser}; it runs on the session's display`);
    // THE AGENT: the real driver as the shipped CLI runs it — the REAL answer of /resolve for a lease of this browser, laid by the CLI's
    // own rule (scripts/lib/agent-door-env.mjs): never pairs built here (主开发 r15556; box row 3754: the hand-made side lacked the pair)
    const door9 = await agentDoorEnv({ kk: k, profileId: p.id, browserKey: 'bk-0000b901', base: env, home: env.HOME });
    const penv = door9.env || {};
    ok(!!door9.env && gateOf(rec.webmcpOff === true) && verdictOf(penv.AGENT_BROWSER_NO_WEBMCP === '1') && penv.AGENT_BROWSER_CDP === rec.cdpUrl && penv.AGENT_BROWSER_SOCKET_DIR === rec.socketDir, '⑨ row B-4112: this browser was launched with the WebMCP pair (its record says so) and the door answers its agent the same pair, the record\'s own cdp url and socket folder — the drop leg below is not passed by two bare sides', { why: door9.why, stamp: rec.webmcpOff ?? null, agent: penv.AGENT_BROWSER_NO_WEBMCP ?? null });
    if (!door9.env) return;
    sess9.push({ AGENT_BROWSER_SESSION: B9.sessionNameFor('bk-0000b901'), AGENT_BROWSER_NAMESPACE: k.nsOf(p.id), ...(typeof rec.socketDir === 'string' && rec.socketDir.startsWith('/') ? { AGENT_BROWSER_SOCKET_DIR: rec.socketDir } : {}) });
    const o1 = await abRun(['open', PAGE], penv);
    const snap = await abRun(['snapshot', '-i'], penv);
    const wd = await abRun(['eval', 'String(navigator.webdriver)'], penv);
    ok(gateOf(o1.ok) && gateOf(/button "B1 big button" \[ref=e\d+\]/.test(snap.out)) && gateOf(/"?false"?/.test(wd.out)) && !/true/.test(wd.out), `⑨ the agent (the real driver, attached): open a LOCAL page, \`snapshot -i\` names its button with a ref, navigator.webdriver = ${wd.out}`, JSON.stringify({ o1, snap: snap.out.slice(0, 200), wd }));
    // B-1279 (主开发 r8537 F2): the parent's sight, back through the ONE read-only reader (command lines and stat only, never an
    // environment, no signal): every Chrome browser process of this world — each whose command line names the world's own folders
    // (R9, SB), and each that descends from the daemon of a session this leg's driver ran (named by the driver's own word) — is
    // exactly ONE, and it is the keeper's: the driver attached and launched nothing
    const lease9 = driverDaemonOf(env, sess9[0], [ROOT, SB]), d9 = sess9.map((se, i) => (i === 0 ? lease9 : driverDaemonOf(env, se, [ROOT, SB]))).filter(Boolean);
    const seen9 = new Map();
    for (const r of [...ownProcesses({ roots: [ROOT, SB], needle: R9 + '/', without: ' --type=' }), ...ownProcesses({ roots: [ROOT, SB], needle: SB + '/', without: ' --type=' }), ...(d9.length ? ownProcesses({ roots: [ROOT, SB], under: d9.map((d) => d.pid), without: ' --type=' }) : [])]) if (r.comm === 'chrome') seen9.set(r.pid, r);
    const chromes9 = [...seen9.keys()];
    ok(gateOf(lease9) && chromes9.length === 1 && chromes9[0] === rec.pid, `⑨ ONE Chrome in the world — the driver attached, it launched nothing (the one reader: ${chromes9.length} Chrome browser process(es) on this world's folders or under its sessions' daemons; the keeper's is pid ${rec.pid})`, JSON.stringify({ lease9, d9, chromes9 }));
    // THE STREAM: the driver's own stream server under the lease's session, through the keeper's attach call
    const sp = await k._runtime.streamPort(k.nsOf(p.id), { session: B9.sessionNameFor('bk-0000b901'), extraEnv: { AGENT_BROWSER_CDP: rec.cdpUrl, AGENT_BROWSER_IDLE_TIMEOUT_MS: '0' } });
    const frames = []; const drops = [];
    let wsS = null;
    if (sp.ok) {
      wsS = new WebSocket(`ws://127.0.0.1:${sp.port}`);
      wsS.on('message', (m) => { try { const j = JSON.parse(String(m)); if (j && j.type === 'frame') frames.push(j); if (j && j.connected === false) drops.push(j); } catch { } });
      await new Promise((r) => { wsS.once('open', r); wsS.once('error', r); setTimeout(r, 3000); });
      for (const c of ['#ffe0e0', '#e0ffe0', '#e0e0ff']) { await abRun(['eval', `document.getElementById("big").style.background=${JSON.stringify(c)};1`], penv); await sleep(400); }
      await until(() => frames.length >= 2, 4000, 50);
    }
    const stamps = new Set(frames.map((f) => f.metadata && f.metadata.timestamp));
    ok(gateOf(sp.ok) && frames.length >= 2 && stamps.size >= 2, `⑨ stream frames arrive from the attached Chrome (port ${sp.port}: ${frames.length} frames, ${stamps.size} distinct timestamps)`, JSON.stringify({ sp, n: frames.length }));
    // the keeper's own call between the agent's (the view's status, a tab list) names the SAME url + config: the session's
    // connection is never re-launched under the stream (another spelling drops it every call — tools/probe4.sh b/d; the RED CONTROL after the
    // X click is that other spelling)
    await k._runtime.exec(k.nsOf(p.id), ['tab', 'list', '--json'], { session: B9.sessionNameFor('bk-0000b901'), extraEnv: { AGENT_BROWSER_CDP: rec.cdpUrl, AGENT_BROWSER_IDLE_TIMEOUT_MS: '0' } });
    await abRun(['eval', 'document.getElementById("big").style.background="#f0f0f0";1'], penv); await sleep(600);
    ok(drops.length === 0, `⑨ …and the keeper's calls between the agent's never drop the session's connection (${drops.length} "connected: false" on the stream)`, JSON.stringify(drops.slice(0, 2)));
    if (PNG && frames.length) fs.writeFileSync(path.join(PNG, 'b1-stream-frame.jpg'), Buffer.from(frames[frames.length - 1].data, 'base64'));
    // row B-3f56: A COPY OF THIS DATA FOLDER HOLDS THE SAME PROFILE AND THE SAME CONVERSATION. The real driver, asked under the same session and namespace in the folder that the copy names (its own
    // id behind the profile's), is another driver than this conversation's; asked in this one's folder again it is the same: two folders are two drivers, one folder is one
    { const copy = ATL9.ensureSocketDir(AT9.attachSocketDir({ base: SB, uid: process.getuid(), profileId: p.id, hub: 'hcopy234567' })), there = { ...penv, AGENT_BROWSER_SOCKET_DIR: copy.dir }, of = (se) => { const d = driverDaemonOf(env, se, [ROOT, SB]); return d ? `${d.pid}:${d.starttime}` : null; };
      sess9.push({ ...sess9[0], AGENT_BROWSER_SOCKET_DIR: copy.dir }); const here0 = of(sess9[0]), a3 = await abRun(['eval', '1+1'], there), theirs = of(sess9.at(-1)), b3 = await abRun(['eval', '1+1'], penv), here1 = of(sess9[0]);
      ok(gateOf(copy.ok) && gateOf(k.hubSwitch()) && rec.socketDir.endsWith(`-${k.hubSwitch()}`) && gateOf(a3.ok) && gateOf(b3.ok) && gateOf(here0) && verdictOf(!!theirs && theirs !== here0) && here1 === here0, '⑨ row B-3f56: under the folder that a copy of this data folder names, the same conversation\'s session is another driver, and this one\'s stays its own', JSON.stringify({ here0, theirs, here1, dir: rec.socketDir, copy: copy.dir || copy.code, a3, b3 })); }
    // THE X CLICK: a private viewer attaches (xpra maps a window only for a client), xdotool clicks on the SESSION's display
    const VD = [2731, 2733, 2735].find((n) => !fs.existsSync(`/tmp/.X11-unix/X${n}`) && !fs.existsSync(`/tmp/.X${n}-lock`));
    const sx = ds.x11EnvFor(drec.id);
    let clicked = null, wid = null, geo = null;
    if (VD) {
      const vauth = path.join(R9, 'viewer.xauth');
      execFileSync('xauth', ['-f', vauth, 'add', `:${VD}`, '.', crypto.randomBytes(16).toString('hex')], { env, stdio: 'ignore' });
      viewerX = spawn('Xvfb', [`:${VD}`, '-screen', '0', '1600x1000x24', '-nolisten', 'tcp', '-noreset', '-auth', vauth], { env, stdio: 'ignore', detached: true }); extra.push(viewerX);
      await until(() => fs.existsSync(`/tmp/.X11-unix/X${VD}`), 5000, 50);
      viewer = spawn('xpra', ['attach', `socket://${ds.streamTarget(drec.id).sock}`, '--opengl=no', '--splash=no', '--tray=no', '--notifications=no', '--audio=no', '--speaker=disabled', '--microphone=disabled', '--webcam=no', '--mdns=no', '--dbus-control=no', '--clipboard=no'], { env: { ...env, DISPLAY: `:${VD}`, XAUTHORITY: vauth }, stdio: 'ignore', detached: true }); extra.push(viewer);
      const found = await (async () => { for (let i = 0; i < 100; i++) { const w = x(['xdotool', 'search', '--onlyvisible', '--pid', String(rec.pid)], sx); if (w) return w.split('\n').filter(Boolean).pop(); await sleep(150); } return null; })();
      wid = found;
      if (wid) {
        const g = x(['xdotool', 'getwindowgeometry', '--shell', wid], sx) || '';
        geo = Object.fromEntries(g.split('\n').map((l) => l.split('=')).filter((a) => a.length === 2).map(([a, b]) => [a, Number(b)]));
        const cx = Math.round(geo.X + geo.WIDTH / 2), cy = Math.round(geo.Y + geo.HEIGHT * 0.7);
        x(['xdotool', 'mousemove', String(cx), String(cy)], sx); await sleep(150); x(['xdotool', 'click', '1'], sx); await sleep(500);
        const got = await abRun(['eval', 'JSON.stringify(window.__b1)'], penv);
        try { clicked = JSON.parse(JSON.parse(got.out)); } catch { try { clicked = JSON.parse(got.out); } catch { clicked = { raw: got.out }; } }
      }
    }
    const t1 = await abRun(['get', 'title'], penv);
    const fBefore = frames.length;
    await abRun(['eval', 'document.getElementById("big").style.background="#fff0c0";1'], penv);
    await until(() => frames.length > fBefore, 4000, 50);
    if (!VD) skip('⑨ the X click: no free pinned viewer display (:2731/:2733/:2735)');
    else ok(gateOf(wid) && gateOf(clicked) && clicked.n >= 1 && clicked.trusted >= 1 && gateOf(/clicked/.test(t1.out)) && frames.length > fBefore, `⑨ an X click (xdotool on ${drec.display}, window ${wid} ${geo ? geo.WIDTH + '×' + geo.HEIGHT + '+' + geo.X + '+' + geo.Y : ''}) lands on the page as a TRUSTED click — and CDP stays live (title "${t1.out}", a new stream frame after it)`, JSON.stringify({ wid, clicked, t1, frames: frames.length, fBefore }));
    if (PNG) { x(['import', '-window', 'root', path.join(PNG, 'b1-session-display.png')], sx, 15000); if (VD) x(['import', '-window', 'root', path.join(PNG, 'b1-viewer.png')], { DISPLAY: `:${VD}`, XAUTHORITY: path.join(R9, 'viewer.xauth') }, 15000); }
    // RED CONTROL of «never drop» (主开发 r15556 (1), r15792): one agent call on the SAME session, heard by the SAME listener, that names this
    // browser by its PORT, not by the record's url. The driver counts the address as it was spelled in its launch identity (agent-browser
    // 0.38.2 cli/src/native/actions.rs launch_hash, connection_target), so it closes the connection and makes it anew, and the stream says so.
    // The last call on this session: a connection made anew may stand on another tab.
    // NOT the pair of row B-4112, which was the first control here: box row 3787 answered it with no drop. A call that names no switch gets
    // the one the session's daemon was BORN with (handle_launch falls back to the daemon's own environment), and this session's daemon was
    // born of a call with the pair. Its absence bites where the session's FIRST call lacks it (row 3754): there the hub's calls and the
    // agent's name two identities, turn about — test-browser-peer-driver-premise ② plays both
    {
      const d0 = drops.length, byPort = await abRun(['get', 'title'], { ...penv, AGENT_BROWSER_CDP: String(rec.cdpPort) });
      await until(() => drops.length > d0, 4000, 50);
      ok(gateOf(wsS && wsS.readyState === 1) && gateOf(byPort.ok) && verdictOf(drops.length > d0), `⑨ RED CONTROL: one agent call that names this browser by its port, not by the record's url — the session's connection drops (${drops.length - d0} "connected: false")`, JSON.stringify({ byPort, drops: drops.length - d0, listener: wsS && wsS.readyState }));
    }
    try { wsS && wsS.close(); } catch { }
    // RED CONTROL: the same argv WITHOUT AutomationControlled, spawned the same way on the same display ⇒ webdriver true
    {
      const pd = path.join(R9, 'home', 'noac-profile'); fs.mkdirSync(pd, { recursive: true, mode: 0o700 });
      const avc = AT9.attachArgv({ profileDir: pd, quiet: [] }).argv.filter((a) => a !== '--disable-blink-features=AutomationControlled');
      const rc = await ATL9.spawnChrome({ exe: NP ? NP.program : need['google-chrome'], argv: avc, env: { ...env, ...sx }, profileDir: pd, logFile: path.join(R9, 'noac.log') });
      let wd2 = null;
      // B-1279 (主开発 r8537 F5): the control's own Chrome held by its handle, and its driver session «noac» NAMED — held by the driver's
      // own word while its daemon lives and asked again at the leg's end (sess9) — so the end and its verdict count what it started
      const noacSess = { AGENT_BROWSER_SOCKET_DIR: path.join(SB, 'noac'), AGENT_BROWSER_SESSION: 'noac' };
      if (rc.ok) {
        holdKid(rc.child, 'the control Chrome'); sess9.push(noacSess);
        wd2 = await abRun(['--cdp', String(rc.port), 'eval', 'String(navigator.webdriver)'], { ...noacSess, AGENT_BROWSER_IDLE_TIMEOUT_MS: '0' });
        holdSessions({ env, sessions: [noacSess], roots: [ROOT, SB] });
        const cl = await abRun(['close', '--all'], noacSess); if (!cl.ok) sayOnce(`the driver's close --all of session noac failed: ${String(cl.err || cl.out).slice(0, 160)} — the identity end follows`);
        endChild(rc.child, 'SIGTERM');
      }
      ok(gateOf(rc.ok) && gateOf(wd2) && verdictOf(/true/.test(wd2.out)), `⑨ CONTROL (RED): the attach argv minus AutomationControlled ⇒ navigator.webdriver = ${wd2 && wd2.out} (the debugging port alone sets it — the flag is load-bearing)`, JSON.stringify({ rc: { ...rc, child: undefined }, wd2 }));
    }
    // THE STOP: Chrome ended by its identity, the display session with it
    const cpid = rec.pid; const xpid = drec.pids && drec.pids.x;
    holdNow();   // B-1279: the keeper's Chrome and its display, with their children, held while they live
    const svB = await boundedStop(k.stop(p.id, { why: 'user' }), `the keeper's stop of ${p.id}`), sv = svB.ok && svB.value ? svB.value : {};   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    await until(() => !alive9(cpid) && !(xpid && alive9(xpid)), 8000, 100);
    const d2 = ds.get(drec.id);
    ok(sv.state === 'stopped' && !alive9(cpid) && gateOf(d2) && !DA9.isLiveState(d2.state) && !(xpid && alive9(xpid)), `⑨ stop: the Chrome (pid ${cpid}) is gone and its display session ${drec.id} ended (${d2 && d2.state}) — xpra ${xpid} gone`, JSON.stringify({ state: sv.state, chrome: alive9(cpid), d: d2 && d2.state, xpra: xpid && alive9(xpid) }));
    // CONTROL — the DRIVER road on the same box (no display keeper wired ⇒ agent-browser launches Chrome itself)
    for (const [flag, want] of [[false, 'true'], [true, 'false']]) {
      settings['browser.automationFlag'] = flag;
      const k3 = mkK({ data: 'data-driver-' + flag });
      const p3 = k3.createProfile({ label: 'driver ' + flag }, { owner: { kind: 'instance', id: null } });
      let r3 = null, wd3 = null;
      try {
        await k3.start(p3.id, { why: 'heavy' }); r3 = k3._reg().browsers[p3.id];
        const pe3 = S.pairsToEnv(B9.attachedEnvFor({ browserKey: 'bk-0000b9d' + (flag ? '1' : '0'), profileId: p3.id, cdpUrl: r3.cdpUrl }));
        sess9.push({ AGENT_BROWSER_SESSION: pe3.AGENT_BROWSER_SESSION, AGENT_BROWSER_NAMESPACE: pe3.AGENT_BROWSER_NAMESPACE });
        wd3 = await abRun(['eval', 'String(navigator.webdriver)'], pe3);
        holdNow(); await boundedStop(k3.stop(p3.id, { why: 'user' }), `the driver-road keeper's stop of ${p3.id}`);   // B-1279: held while it lives; r8537 F3: the suite's own bound
      } catch (e) { wd3 = { out: 'threw ' + (e && e.message) }; }
      k3.shutdown?.();
      ok(gateOf(r3) && r3.launch === 'driver' && gateOf(wd3) && verdictOf(new RegExp(want).test(wd3.out)), `⑨ CONTROL: the DRIVER road (agent-browser's own launch, ${r3 && r3.launchWhy ? '"' + r3.launchWhy.slice(0, 40) + '…"' : '?'}) with browser.automationFlag ${flag ? 'ON (the default: the flag rides its config)' : 'OFF'} ⇒ navigator.webdriver = ${wd3 && wd3.out}`, JSON.stringify({ launch: r3 && r3.launch, why: r3 && r3.launchWhy, wd3 }));
    }
    delete settings['browser.automationFlag'];
  } catch (e) {
    ok(false, '⑨ the attach road\'s real leg threw', e && (e.stack || e.message));
  } finally {
    holdNow();   // B-1279: before the leg's own stops
    try { k && k.shutdown?.(); } catch { }
    for (const c of extra) holdKid(c, `the leg's own child`);   // B-1279 (主开发 r8537): its Xvfb and viewer held, so the end's hard signal and its verdict reach them
    for (const c of extra.reverse()) endChild(c, 'SIGTERM', { group: true }); // its own spawns, by the handle
    try { for (const r of ds.liveRecords()) await boundedStop(ds.stop(r.id, { why: 'test' }), `the display keeper's stop of ${r.id}`); ds.shutdown?.(); } catch { }   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    await sleep(500);
    reapDaemons({ env, sessions: sess9, data: keeperDataUnder(R9, 1), roots: [ROOT, SB] });   // B-1279: its keepers' records, then the driver's own word
    await new Promise((r) => page.close(() => r()));
    try { fs.rmSync(SB, { recursive: true, force: true }); } catch { }
  }
}
// ═══ ⑩ LANE BROWSER-SHARED-PROFILE-FREEZE (fleet fb-8727ee62fb / fb-0898d92d0a — userW's jarvis-work «freezes for every session
// at once»): ONE STUCK PAGE NEVER HOLDS THE PROFILE'S OTHER CONVERSATIONS, and a silent page is answered by name. MEASURED
// (scripts/measure-shared-profile-freeze.mjs, agent-browser 0.38.2 + Chrome 154): a driver attached to the browser's RAW url
// holds its next command until each NEW tab of the browser answers Page.enable — one tab born busy held three other
// conversations' own-tab `eval` 19.8 s, one born with a confirm() 59.8 s, all at once. The REAL keeper (+ the REAL proxy, the
// REAL dialog watch with the wiring's own tab source, the REAL routes) launches ONE named profile on the hidden-window rung (no
// desktop — the fleet's shape: the driver's own Xvfb); conversations A and B hold it (sharing owner, the default); the shipped
// `vibespace-browser` drives the REAL driver over loopback pages:
//   a  a NEW tab born holding its main thread (anyone's `tab new`, a site's popup, the keeper's blank): B's own-tab `eval`
//      answers within 2 s — RED CONTROL on the same browser: a driver handed the RAW url (the base road's exact env) waits on it;
//   b  a NEW tab born with a confirm(): B answers within 2 s — RED CONTROL: the raw-url driver is still held at 12 s;
//   c  A's OWN page holds its main thread: A's next verb is answered page_busy BY NAME within the bound, its tab named, never
//      handed to the driver; B meanwhile within 2 s; A's `open` of another site then leaves the page at once.
// SKIPs with evidence without the driver / Xvfb. Zero vendor calls; ends every daemon it started (by their session names).
async function legSharedFreeze() {
  console.log('— ⑩ lane browser-shared-profile-freeze: one stuck page never holds the profile\'s other conversations; a silent page is answered page_busy by name');
  const envBase = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && !['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY'].includes(k))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  const realBin = F.binaryResolver('agent-browser', envBase)();
  const DD = require('../src/desktop-display.js');
  const missing = Object.entries({ 'agent-browser': realBin, Xvfb: DD.binOnPath('Xvfb', { env: envBase }) }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) { skip(`⑩ the shared-profile freeze leg: ${missing.join(', ')} not on this machine`); return; }
  const K10 = require('../src/server/browser-keeper.js'), D10 = require('../src/server/browser-dialogs.js'), R10 = require('../src/routes/browser.js'), MED10 = require('../src/server/cdp-mediator.js'), B10 = require('../src/browser-profiles.js'), ST10 = require('../src/browser-stuck.js');
  const express = require('express');
  const RT = path.join(ROOT, 'freeze'), KH = path.join(RT, 'h'), KXD = path.join(RT, 'x'), CWD = path.join(RT, 'cwd');
  for (const d of [path.join(KH, '.agent-browser'), KXD, CWD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  driverHome(KH);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
  const env = { ...envBase, HOME: KH, XDG_RUNTIME_DIR: KXD };
  const HOLD = 8000; // the page's own hold (a heavy page's script; the measurement used 20 s)
  const holds = new Set();
  const pages = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store');
    if (u.pathname === '/born') return res.end(u.searchParams.get('kind') === 'ask' ? '<!doctype html><title>BORN-ASK</title><script>confirm("born with a question")</script><p>asked' : `<!doctype html><title>BORN-SPIN</title><script>{const e=Date.now()+${HOLD};while(Date.now()<e){}}</script><p>spun`);
    if (u.pathname === '/spin') return res.end('<!doctype html><title>SPIN</title><script>window.spin=(ms)=>{setTimeout(()=>{const e=Date.now()+ms;while(Date.now()<e){}},40);return "armed"}</script><p>spin');
    res.end(`<!doctype html><title>${u.searchParams.get('t') || 'LIGHT'}</title><p>light`);
  });
  await new Promise((r) => pages.listen(0, '127.0.0.1', r));
  const SITE = (p) => `http://127.0.0.1:${pages.address().port}${p}`, OTHER = (p) => `http://localhost:${pages.address().port}${p}`;
  const quiet = { log() { }, warn() { }, error() { }, info() { } };
  const KA = 'bk-0000fa01', KB = 'bk-0000fb02', KC = 'bk-0000fc03', TA = 'vsst_bfreeze_a', TB = 'vsst_bfreeze_b';
  const med = MED10.create({ log: quiet });
  const kk = K10.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(RT, 'data'), homeDir: KH, env: () => env, serverSetting: (k) => (k === 'browser.headed' ? 'yes' : undefined), liveKeys: () => new Set([KA, KB]), runtime: F.createBrowserRuntime({ env }), facts: F.createBrowserFacts({ env }), log: quiet, install: false, mediator: med });
  const prof = kk.createProfile({ label: 'Work' }, { owner: { kind: 'instance', id: null } });
  const sessions10 = new Map([['sess-fa', { agentToken: TA, _browserKey: KA, _browserVariant: 'D', _browserEnv: null, name: 'Chat A', cwd: CWD }], ['sess-fb', { agentToken: TB, _browserKey: KB, _browserVariant: 'D', _browserEnv: null, name: 'Chat B', cwd: CWD }]]);
  const dialogs = D10.create({ keeper: kk, log: quiet, leaseCountOf: (pid) => new Set(((kk.list().leases) || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => l.browserKey)).size, holdersOf: () => [] });
  kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
  dialogs.setTabsOf((q) => { try { return kk.holderTabs(q && q.profileId, q && q.browserKey) || []; } catch { return []; } }); // the wiring's own tab source (mounts-plugins-wiring)
  R10.setup({ keeper: kk, activeSessions: sessions10, dialogs, tasksForSession: () => [] });
  const app = express(); app.use(express.json()); app.use(R10.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${srv.address().port}`;
  const PASSWD = path.join(RT, 'passwd.cjs'); fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const run = (bin, args, e, timeoutMs) => new Promise((resolve) => {
    const t0 = Date.now(); let held = false; envNamesLeg('run helper (leg 10)', callOf([path.basename(String(bin)), ...args]), driverEnv(e, { roots: [ROOT] }), driverEnv(e, { roots: [ROOT], tmp: RUN_TMP })); const c = spawn(bin, args, { env: driverEnv(e, { roots: [ROOT], tmp: RUN_TMP }), cwd: CWD });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => { held = true; c.kill('SIGKILL'); }, timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err, ms: Date.now() - t0, held }); });
  });
  const cli = (token) => (args, timeoutMs = 60000) => run(process.execPath, ['--require', PASSWD, path.join(repo, 'data/bin/vibespace-browser'), ...args], { ...env, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: token, VIBESPACE_SESSION_CWD: CWD }, timeoutMs);
  const A = cli(TA), Bc = cli(TB);
  // THE RED CONTROL: the base road's exact env — a lease's pairs over the browser's RAW url (attachedEnvFor before this lane)
  const ctl = (args, timeoutMs) => run(realBin, args, { ...env, ...S.pairsToEnv(B10.attachedEnvFor({ browserKey: KC, profileId: prof.id, cdpUrl: kk.browserOf(prof.id).cdpUrl })) }, timeoutMs);
  let raw = null;
  try {
    await kk.attach({ profileId: prof.id, browserKey: KA, sessionId: 'sess-fa', by: 'user' });
    await kk.attach({ profileId: prof.id, browserKey: KB, sessionId: 'sess-fb', by: 'user' });
    const ra = await A(['open', SITE('/light?t=A')]), rb = await Bc(['open', SITE('/light?t=B')]);
    const rec = kk.browserOf(prof.id);
    if (!rec || !rec.cdpUrl || ra.code !== 0 || rb.code !== 0) { skip(`⑩ the keeper could not launch the browser here: ${JSON.stringify({ a: ra.err.slice(-200), b: rb.err.slice(-200) })}`); return; }
    const scoped = ((kk.list().mediation || {}).grants || []).filter((g) => g.profileId === prof.id && g.mode === M10SCOPE);
    ok(scoped.length === 2 && prof.sharing === 'owner', `⑩ two conversations on ONE owner-shared profile each browse over a url of their own (${scoped.length} scope grants) — never the browser's raw one`, JSON.stringify(kk.list().mediation));
    raw = await new Promise((resolve, reject) => { const ws = new WebSocket(rec.cdpUrl); let id = 0; const wait = new Map(); ws.on('message', (m) => { const j = JSON.parse(String(m)); if (j.id && wait.has(j.id)) { wait.get(j.id)(j); wait.delete(j.id); } }); ws.once('open', () => resolve({ ws, send: (method, params = {}) => new Promise((r) => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => { if (wait.delete(n)) r({ error: { message: 'timeout' } }); }, 10000); }) })); ws.once('error', reject); });
    await ctl(['get', 'title'], 30000); // the control's driver connected BEFORE the births (as every attached conversation is)
    const born = async (kind) => { const c = await raw.send('Target.createTarget', { url: SITE(`/born?kind=${kind}`) }); return c.result && c.result.targetId; };
    // a
    const t1 = await born('spin'); const tb1 = Date.now(); await sleep(300);
    const [b1, c1] = await Promise.all([Bc(['eval', '1+1']), ctl(['eval', '1+1'], HOLD + 8000)]);
    ok(b1.code === 0 && gateOf(/\b2\b/.test(b1.out)) && b1.ms <= 2000, `⑩ a: a NEW tab born holding its main thread ${HOLD / 1000} s — B's own-tab \`eval 1+1\` answers in ${b1.ms} ms (≤ 2 s)`, b1.out + b1.err);
    ok(c1.ms >= HOLD / 2, `⑩ a RED CONTROL: the same eval through a driver on the RAW url (the base road's env) waited ${c1.ms} ms on that tab${c1.held ? ' (still held — killed)' : ''}`, JSON.stringify(c1));
    await sleep(Math.max(0, HOLD + 800 - (Date.now() - tb1))); await raw.send('Target.closeTarget', { targetId: t1 });
    // b
    const t2 = await born('ask'); await sleep(300);
    const [b2, c2] = await Promise.all([Bc(['eval', '2+2']), ctl(['eval', '2+2'], 12000)]);
    ok(b2.code === 0 && gateOf(/\b4\b/.test(b2.out)) && b2.ms <= 2000, `⑩ b: a NEW tab born with a confirm() — B answers in ${b2.ms} ms (≤ 2 s)`, b2.out + b2.err);
    ok(verdictOf(c2.held) || c2.ms >= 10000, `⑩ b RED CONTROL: the raw-url driver is still held at ${c2.ms} ms (measured on the base road: 59.8 s — two 30 s Page.enable tries)`, JSON.stringify(c2));
    await raw.send('Target.closeTarget', { targetId: t2 }); await sleep(500);
    // c
    const ao = await A(['open', SITE('/spin')]);
    // the hold starts AT ONCE through the raw client (fire and forget — a page timer is clamped to ≥ 1 s in a tab not in
    // front, so a page-armed spin may start after the agent's next verb), then the precondition is MEASURED, not assumed:
    // the page answers NOTHING to the raw client's own ask before A's next verb is sent
    const spinTab = await (async () => { const l = await raw.send('Target.getTargets'); return ((l.result && l.result.targetInfos) || []).find((t) => t.type === 'page' && /\/spin$/.test(t.url)) || null; })();
    let held = null;
    if (spinTab) {
      const at = await raw.send('Target.attachToTarget', { targetId: spinTab.targetId, flatten: true }); const sid = at.result && at.result.sessionId;
      if (sid) {
        raw.ws.send(JSON.stringify({ id: 990001, method: 'Runtime.evaluate', params: { expression: `{const e=Date.now()+${HOLD};while(Date.now()<e){}} 'spun'` }, sessionId: sid })); // its answer comes when the hold ends
        await sleep(200);
        const t0p = Date.now();
        const ev = await new Promise((r) => { const tm = setTimeout(() => r({ silent: true }), 1500); raw.ws.on('message', function on(m) { const j = JSON.parse(String(m)); if (j.id === 990002) { clearTimeout(tm); raw.ws.off('message', on); r(j); } }); raw.ws.send(JSON.stringify({ id: 990002, method: 'Runtime.evaluate', params: { expression: '1' }, sessionId: sid })); });
        held = { silent: !!ev.silent, ms: Date.now() - t0p };
      }
    }
    ok(ao.code === 0 && gateOf(spinTab) && gateOf(held) && verdictOf(held.silent), `⑩ c precondition: A's page answers NOTHING to a raw ask within 1.5 s (its main thread held ${HOLD / 1000} s from the raw client)`, JSON.stringify({ open: ao.out.slice(-160) + ao.err.slice(-160), spinTab, held }));
    const [a3, b3] = await Promise.all([A(['eval', '1+1']), (async () => { await sleep(600); return Bc(['eval', '3+3']); })()]);
    ok(a3.code === 1 && gateOf(/\[page_busy\]/.test(a3.err)) && gateOf(/\/spin\) is not answering — it answered nothing in 5 s/.test(a3.out)) && gateOf(/nothing ran: the command was not handed to the browser/.test(a3.out)) && a3.ms <= ST10.PAGE_ANSWER_MS + 3000, `⑩ c: A's OWN page holds its main thread — A's next verb is answered page_busy BY NAME in ${a3.ms} ms (bound ${ST10.PAGE_ANSWER_MS} ms; the page's own hold ${HOLD} ms)`, a3.out + a3.err);
    ok(b3.code === 0 && gateOf(/\b6\b/.test(b3.out)) && b3.ms <= 2000, `⑩ c: …while B answers in ${b3.ms} ms`, b3.out + b3.err);
    const a4 = await A(['open', OTHER('/light?t=A2')]);
    ok(a4.code === 0 && a4.ms <= 3000, `⑩ c: A's \`open\` of another site leaves the busy page at once (${a4.ms} ms — a new page process)`, a4.out + a4.err);
  } catch (e) {
    ok(false, '⑩ the shared-profile freeze leg threw', e && (e.stack || e.message));
  } finally {
    try { raw && raw.ws.close(); } catch { }
    holdNow();   // B-1279: before the leg's own stops
    await boundedStop(kk.stop(prof.id, { why: 'user' }), `the keeper's stop of ${prof.id}`);   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    try { dialogs.shutdown(); kk.shutdown?.(); med.shutdown(); } catch { }
    await new Promise((r) => srv.close(() => r())); await new Promise((r) => pages.close(() => r()));
    reapDaemons({ env, sessions: leaseSessions(`vs-${prof.id}`, [`vs-${KA}`, `vs-${KB}`, `vs-${KC}`, `vs-${prof.id}`]), data: [path.join(RT, 'data')] });
    try { fs.rmSync(RT, { recursive: true, force: true }); } catch { }
  }
}
const M10SCOPE = require('../src/browser-mediation.js').SCOPE_MODE;
// ═══ ⑪ LANE PASSKEY-BROWSE-YOURSELF (the owner 2026-10-30, «自己浏览» on a headed attach-road browser, a page at /challenge/pk,
// «还是没有 passkey 提示» — measured on 43d0f8d2d: no watch on a browser HIS press launched, none when his window connected, his
// key's fact null even when watched, the session row's fact dropped `passkey`). A PAGE WAITING FOR A PASSKEY SAYS SO WHERE THE
// PERSON LOOKS, ON EVERY ROAD: the REAL keeper (headless here — the headed sentence by a stubbed `w.headed` + the attach road's
// display record), the REAL watch wired like mounts-plugins-wiring (holdersOf with his row, holderTabs, the stuck source), the
// REAL bridge with his window's socket (?browse=<key>), a loopback page that starts navigator.credentials.get at load (rpId
// localhost — never a real site). SKIPs by name without the driver.
const PK_ROADS_PAGE = `<!doctype html><title>PK roads</title><p>Verifying it's you — use your passkey</p><script>const ch=new Uint8Array(32);crypto.getRandomValues(ch);window.__pk='pending';navigator.credentials.get({publicKey:{challenge:ch,rpId:'localhost',userVerification:'preferred',timeout:120000}}).then(()=>{window.__pk='ok'},(e)=>{window.__pk=e.name});</script>`;
async function legPasskeyRoads() {
  console.log('— ⑪ lane passkey-browse-yourself: a page waiting for a passkey says so where the person looks — on every road, his own browsing too');
  const envBase = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && !['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY'].includes(k))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  const realBin = F.binaryResolver('agent-browser', envBase)();
  if (!realBin) { skip('⑪ the passkey roads leg: the driver (agent-browser) is not on this machine'); return; }
  const K11 = require('../src/server/browser-keeper.js'), D11 = require('../src/server/browser-dialogs.js'), PK11 = require('../src/browser-passkey.js'), BF11 = require('../src/browser-fact.js');
  const RT = path.join(ROOT, 'pkroads'), KH = path.join(RT, 'h'), KXD = path.join(RT, 'x');
  for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(KH, '.agent-browser', 'config.json'), JSON.stringify({ headed: false, args: driverArgs('--no-sandbox', '--disable-gpu') }));
  const env = { ...envBase, HOME: KH, XDG_RUNTIME_DIR: KXD };
  const quiet = { log() { }, warn() { }, error() { }, info() { } };
  const pages = http.createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(req.url.startsWith('/pk') ? PK_ROADS_PAGE : '<!doctype html><title>plain</title><p>plain'); });
  await new Promise((r) => pages.listen(0, '127.0.0.1', r));
  const PKURL = (n) => `http://localhost:${pages.address().port}/pk?n=${n}`;
  const settings = { 'browser.headed': 'no', 'browser.idleTimeoutMs': 600000 };
  const kk = K11.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(RT, 'data'), homeDir: KH, env: () => env, serverSetting: (x) => settings[x], runtime: F.createBrowserRuntime({ env }), facts: F.createBrowserFacts({ env }), log: quiet, install: false, tickMs: 3600e3 });
  const prof = kk.createProfile({ label: 'Shared (pk roads)' }, { owner: { kind: 'instance', id: null } });
  const PID = prof.id, KA = 'bk-0000d0a1';
  // the keeper as the watch reads it — (d) stubs the attach road's display record on this headless browser
  let stubDisplay = null;
  const kview = { ...kk, browserOf: (id) => { const r = kk.browserOf(id); return r && stubDisplay ? { ...r, displaySession: { id: 'da-0000stub', display: stubDisplay } } : r; } };
  const holdersOf = D11.holdersOfKeeper(kk); // the production composer (mounts-plugins-wiring builds the watch's holdersOf with it — r4: never a copy shaped like it)
  const fy = [];
  const dialogs = D11.create({ keeper: kview, log: quiet, holdersOf, leaseCountOf: (pid) => new Set(holdersOf(pid).map((h) => h.browserKey)).size, forYou: { add: (pid, it) => { fy.push(it); return 'fy-' + fy.length; }, resolve: () => { } }, labelOf: () => prof.label });
  kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
  dialogs.setTabsOf((q) => { try { return kk.holderTabs(q && q.profileId, q && q.browserKey) || []; } catch { return []; } });
  const bs = BS.create({ keeper: kk, activeSessions: new Map(), requestAuthed: () => true, dialogs, log: quiet });
  const srv = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
  srv.on('upgrade', (req, sock, head) => bs.handleUpgrade(req, sock, head));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const watch = () => dialogs._watches.get(PID);
  const untilV = async (pred, ms, every = 50) => { const t0 = Date.now(); for (;;) { const v = await pred(); if (v || Date.now() - t0 >= ms) return v; await sleep(every); } }; // the suite's until() answers true, not the value, and reads a promise as truthy
  const viewer = (key, fresh) => { const recs = []; const ws = new WebSocket(`ws://127.0.0.1:${srv.address().port}/?browse=${key}${fresh ? '&fresh=' + fresh : ''}`); ws.on('message', (m) => { try { recs.push(JSON.parse(String(m))); } catch { } }); return { ws, recs, open: new Promise((r) => { ws.once('open', r); ws.once('error', r); }), pk: () => [...recs].reverse().find((x) => x.type === 'passkey') || null }; };
  const pkOpen = (V) => { const r = V.pk(); return r && r.fact && r.fact.passkey && r.fact.passkey.state === 'passkey_open' ? r : null; };
  // acceptance r1 of the lane: what a page of his reads of its geolocation permission (Chrome's own «prompt» on the person's watch; «denied» once the agent's plan is on)
  const permIn = async (tid) => { const sid = await raw.sidOf(tid); const r = await raw.send('Runtime.evaluate', { expression: "navigator.permissions.query({name:'geolocation'}).then((p)=>p.state)", awaitPromise: true, returnByValue: true }, sid); return r.result && r.result.result ? r.result.result.value : null; };
  async function rawBrowser(url) {
    const ws = new WebSocket(url); await new Promise((r, e) => { ws.once('open', r); ws.once('error', e); });
    let id = 0; const wait = new Map(); ws.on('message', (m) => { const j = JSON.parse(String(m)); if (j.id && wait.has(j.id)) { wait.get(j.id)(j); wait.delete(j.id); } });
    const send = (method, params = {}, sessionId) => new Promise((r) => { const n = ++id; wait.set(n, r); ws.send(JSON.stringify({ id: n, method, params, ...(sessionId ? { sessionId } : {}) })); });
    const sids = new Map();
    const sidOf = async (tid) => { if (!sids.has(tid)) { const a = await send('Target.attachToTarget', { targetId: tid, flatten: true }); sids.set(tid, a.result && a.result.sessionId); } return sids.get(tid); };
    const evalIn = async (tid, expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true }, await sidOf(tid)); return r.result && r.result.result ? r.result.result.value : undefined; };
    return { send, sidOf, evalIn, close: () => { try { ws.close(); } catch { } } };
  }
  let V1 = null, raw = null, key = null;
  try {
    // a  HIS PRESS alone: the keeper's start() + his own tab — the watch opens at `human-start` (no verb, no window)
    const b = await kk.browse(PID);
    key = b.key;
    const w0 = watch(); const own0 = kk.holderTabs(PID, key)[0]; const e0 = w0 && own0 ? w0.targets.get(own0) : null;
    ok(b.how === 'launch' && (kk.browserOf(PID) || {}).startedBy === 'browse yourself' && gateOf(w0) && w0.state === 'open' && gateOf(e0) && gateOf(e0.enabled) && verdictOf(e0.pk.armed), `⑪ a: his press launched the browser and the watch is OPEN before any verb or window — his own tab tracked, enabled, its hook armed`, JSON.stringify({ how: b.how, watch: w0 && w0.state, tab: e0 && { enabled: e0.enabled, armed: e0.pk.armed } }));
    // b  his page in a ceremony ⇒ HIS WINDOW's socket gets the fact; a later window of his gets it replayed
    V1 = viewer(key, b.fresh); await V1.open;
    await untilV(() => V1.recs.some((x) => x.type === 'status' && x.state === 'upstream-open'), 20000, 50);
    await kk.navigateHuman(key, { url: PKURL('b') });
    const got = await untilV(() => pkOpen(V1), PK11.PENDING_SAID_MS + 10000, 50);
    const words = got ? PK11.passkeyWords(got.fact.passkey, null, { headed: got.fact.headed === true, display: got.fact.display || null }) : null;
    ok(!!got && got.fact.passkey.rpId === 'localhost' && gateOf(/^This page is waiting for a passkey \(localhost\)/.test(got.fact.passkey.text)) && gateOf(words) && words.title === 'This page is waiting for a passkey (localhost)' && !!words.cancel, `⑪ b: his page in a ceremony ⇒ HIS WINDOW's socket gets the passkey fact (passkey_open + THE SENTENCE) — the banner reads "${words && words.title}"`, JSON.stringify(V1.recs.filter((x) => x.type === 'passkey').slice(-2)));
    const V2 = viewer(key); await V2.open;
    const late = await untilV(() => pkOpen(V2), 6000, 50);
    ok(!!late && late.fact.passkey.id === (got && got.fact.passkey.id), '⑪ b: a window of his that attaches later gets the same fact replayed', JSON.stringify(V2.recs.filter((x) => x.type === 'passkey')));
    try { V2.ws.close(); } catch { }
    // a2 acceptance r1: HIS watch OBSERVES — the person's mode (only he holds it): his page reads Chrome's own permission, never the
    //    agent plan's «denied» (a raw client ATTACHES to his tab — it creates none, so his driver session's tab stays his)
    raw = await rawBrowser(kk.browserOf(PID).cdpUrl);
    const perm0 = await permIn(kk.holderTabs(PID, key)[0]);
    ok(watch().mode === 'person' && perm0 === 'prompt', `⑪ a2: his own browsing is the PERSON's watch — observation only: his page reads Chrome's own geolocation permission («${perm0}»; the agent's plan decides «denied» ahead)`, JSON.stringify({ mode: watch().mode, perm0 }));
    // d  the headed sentence: a stubbed w.headed + the attach road's display record ⇒ his fact names the display; the For-you doors
    watch().headed = true; stubDisplay = ':97';
    await kk.navigateHuman(key, { url: PKURL('d') });
    const gd = await untilV(() => { const r = pkOpen(V1); return r && r.fact.display ? r : null; }, PK11.PENDING_SAID_MS + 10000, 50);
    const wd = gd ? PK11.passkeyWords(gd.fact.passkey, null, { headed: gd.fact.headed === true, display: gd.fact.display }) : null;
    ok(!!gd && gd.fact.headed === true && gd.fact.display === ':97' && gateOf(wd) && gateOf(/virtual display :97/.test(wd.desktop)) && gateOf(/from Desktop/.test(wd.desktop)) && verdictOf(/passkey register localhost/.test(wd.desktop)), `⑪ d: a headed browser on a virtual display — his fact names :97, the banner names it + Desktop + \`passkey register localhost\``, JSON.stringify({ fact: gd && { headed: gd.fact.headed, display: gd.fact.display }, desktop: wd && wd.desktop }));
    const item = await untilV(() => fy.find((x) => x.i18n && x.i18n.detail && x.i18n.detail[0] && x.i18n.detail[0].key === PK11.DOORS_WORDS), PK11.FOR_YOU_AFTER_MS + 10000, 200);
    ok(!!item && item.i18n.detail[0].params.display === ':97' && verdictOf(/waiting for a passkey \(localhost\)/.test(item.text)), `⑪ d: the For-you item after FOR_YOU_AFTER_MS carries the same doors ("${item ? item.detail.split('\n')[0].slice(0, 80) : 'none'}…")`, JSON.stringify(fy.map((x) => x.i18n)));
    // e  the watch's socket closed under him ⇒ opened again by itself; his next ceremony is said again
    // ready = the watch's own `watched` (emitted once its tabs carry the hook again — `state` is 'open' before that)
    let rewatched = false; const unw = dialogs.onChange((ev) => { if (ev && ev.kind === 'watched' && ev.profileId === PID) rewatched = true; });
    const wOld = watch(); try { wOld.ws.close(); } catch { }
    const re = await untilV(() => { const w = watch(); return !!(w && w !== wOld && w.state === 'open' && rewatched); }, 15000, 50);
    unw();
    await kk.navigateHuman(key, { url: PKURL('e') });
    const ge = await untilV(() => { const r = pkOpen(V1); return r && /n=e|:/.test(String(r.fact.passkey.id)) && r.fact.passkey.id !== (gd && gd.fact.passkey.id) ? r : null; }, PK11.PENDING_SAID_MS + 10000, 50);
    ok(gateOf(re) && !!ge, '⑪ e: the watch\'s socket closed under his browsing ⇒ re-opened by itself (no verb, no window act), and his next ceremony is said in his window again', JSON.stringify({ re, last: V1.pk() }));
    // f  THE CENSUS on one browser in a ceremony — a conversation's own tab beside his (made LAST by a raw client: a target born
    //    outside his driver session moves that session's current tab — his address row would then drive the newcomer)
    await kk.attach({ profileId: PID, browserKey: KA, sessionId: 'sess-pk', by: 'user' });
    const perm1 = await permIn(kk.holderTabs(PID, key)[0]);
    ok(watch().mode === 'agent' && perm1 === 'denied', `⑪ f0: a conversation took the browser (attach) ⇒ the agent's watch — its permission plan is on before its verb runs (his page now reads «${perm1}»)`, JSON.stringify({ mode: watch().mode, perm1 }));
    const ct = await raw.send('Target.createTarget', { url: 'about:blank' }); const ctid = ct.result && ct.result.targetId;
    kk.noteOwnTab(PID, KA, ctid);
    await untilV(() => { const e = watch() && watch().targets.get(ctid); return !!(e && e.pk.armed); }, 10000, 50);
    const csid = await raw.sidOf(ctid);
    await raw.send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }, csid);
    await raw.send('Page.navigate', { url: PKURL('c') }, csid);
    await untilV(() => { const x = dialogs.factFor({ profileId: PID, browserKey: KA, sessionId: 'sess-pk', consume: false }).passkey; return x && x.state === 'passkey_open'; }, PK11.PENDING_SAID_MS + 10000, 50);
    const row = kk.factFor({ browserKey: KA, variant: 'D', pinId: null, active: null, remote: false });
    const census = { ordinary: dialogs.factFor({ profileId: PID, browserKey: KA, sessionId: 'sess-pk', consume: false }).passkey, takeover: row && row.stuck ? row.stuck.passkey : null, 'browse-yourself': (V1.pk() || {}).fact ? V1.pk().fact.passkey : null, attach: dialogs.factFor({ profileId: PID, browserKey: key, consume: false }).passkey };
    const chip = row ? BF11.browserFactWords(row, null) : null;
    ok(gateOf(Object.values(census).every((x) => x && x.state === 'passkey_open')) && gateOf(chip) && chip.stuck === 'page waits for a passkey', `⑪ f: THE CENSUS on one browser in a ceremony — ${Object.entries(census).map(([k, x]) => k + '=' + (x && x.state)).join(', ')}; the takeover's is the conversation's SESSION ROW fact (its chip: "${chip && chip.stuck}")`, JSON.stringify(census));
    // c  his window's Cancel — HIS page only (a named profile's tab, never every tab of the browser)
    V1.ws.send(JSON.stringify({ type: 'passkey-cancel' }));
    const ack = await untilV(() => V1.recs.find((x) => x.type === 'passkey-ack'), 8000, 50);
    const hisTab = kk.holderTabs(PID, key)[0];
    const aborted = await untilV(async () => (await raw.evalIn(hisTab, 'window.__pk')) === 'AbortError', 8000, 100);
    const cleared = await untilV(() => { const r = V1.pk(); return r && r.fact === null; }, 8000, 50);
    const convStill = await raw.evalIn(ctid, 'window.__pk');
    ok(!!(ack && ack.ok) && gateOf(aborted) && gateOf(cleared) && convStill === 'pending', `⑪ c: his window's Cancel ⇒ HIS page's own promise rejects AbortError and his fact clears; the conversation's page still waits (${convStill})`, JSON.stringify({ ack, aborted, cleared, convStill, last: V1.pk() }));
    // g  acceptance r1: the conversation lets go (detach) ⇒ the person's watch again, on the SAME socket — the overrides reset
    const wBefore = watch();
    kk.detach({ profileId: PID, browserKey: KA, by: 'user' });
    const back = await untilV(() => watch() === wBefore && watch().mode === 'person', 5000, 50);
    const perm2 = await untilV(async () => { const p = await permIn(kk.holderTabs(PID, key)[0]); return p === 'prompt' ? p : null; }, 3000, 100);
    ok(!!back && perm2 === 'prompt', `⑪ g: the conversation let go (detach) ⇒ the person's watch again on the SAME socket — the agent's overrides reset (his page reads «${perm2}» again)`, JSON.stringify({ back, mode: watch() && watch().mode, perm2 }));
  } catch (e) {
    ok(false, '⑪ the passkey roads leg threw', e && (e.stack || e.message));
  } finally {
    try { V1 && V1.ws.close(); } catch { }
    try { raw && raw.close(); } catch { }
    holdNow();   // B-1279: before the leg's own stops
    await boundedStop(kk.stop(PID, { why: 'user' }), `the keeper's stop of ${PID}`);   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    try { dialogs.shutdown(); kk.shutdown?.(); } catch { }
    await new Promise((r) => srv.close(() => r())); await new Promise((r) => pages.close(() => r()));
    reapDaemons({ env, sessions: leaseSessions(`vs-${PID}`, [`vs-${PID}`, `vs-${KA}`, ...(key ? [`vs-${key}`] : [])]), data: [path.join(RT, 'data')] });
    try { fs.rmSync(RT, { recursive: true, force: true }); } catch { }
  }
}
// lane passkey-browse-yourself: BROWSER_LIVE_ONLY=pk runs ⑪ alone (the passkey roads' real leg)
// ═══ ⑫ LANE DIGIT-ZERO (主开发 2026-11-17 — the owner's own agent on a web form's native date field: `keyboard type 01072027`
// left it 0227-01-07, four presses for 2027 gave 227, `fill` of an ISO date answered Done over an EMPTY field). WHAT AN AGENT
// TYPES ARRIVES, AND A FILL THAT CANNOT SET A FIELD SAYS SO — on the REAL road: the REAL keeper launching ONE profile HEADED (the
// driver's own Xvfb — the owner's shape), the REAL cdp-mediator, the REAL routes, the shipped `vibespace-browser` driving the REAL
// driver over a loopback form of its own that logs every keydown / input / change it receives:
//   a  the ten digits — keyboard type into a text and a number field, a press of each into a number field: every digit
//      arrives, the zero included (the page's own value and log)
//   b  a native date field — keyboard type 01072027 (the owner's act) refused [field_form] with the form, nothing set; fill
//      2027-01-07 through the field's own setter, read back (the page saw input + change); eight presses 0 1 0 7 2 0 2 7 put a
//      year 2027 in it (the zero arrives by key, never 0227)
//   c  a time field — fill 09:05 set the same way; fill 0905 refused [field_form]
//   d  press Digit0 refused [key_code_name] before anything runs (the page sees no key)
//   e  a file into a frame's file input: `frame <the frame's selector>` → `upload <the input>` → `frame main` puts it there;
//      `upload` of a selector inside a frame, from the main frame, does not reach it (the manual's recipe, both halves)
//   r2 (主开发 23:28Z): the verb's TARGET is judged — a code box that moves the focus to the next, empty box keeps its answer;
//   the date field by its @ref is read through the driver's own value and kind; an empty fill clears; 09:05:00 is 09:05; the
//   owner's keyboard type into a date field is SAID (exit 0); (e) the cost of the read-back measured against the control.
//   RED CONTROL: the same CLI without its read-back (a copy beside its modules) answers «✓ Done» over the EMPTY date field —
//   the release's road.
// SKIPs by name without the driver / Xvfb. Zero vendor calls; ends every daemon it started (by their session names).
const TYPED_FORM = '<!doctype html><meta charset=utf-8><title>TYPED</title><input id=t type=text><input id=n type=number><input id=d type=date aria-label="Due date"><input id=tm type=time>'
  + '<input id=a1 maxlength=1 aria-label="Code one"><input id=a2 maxlength=1 aria-label="Code two">'
  + '<iframe id=f srcdoc="<!doctype html><input id=up type=file>"></iframe><iframe id=f2 srcdoc="<!doctype html><input id=up2 type=file>"></iframe>'
  + '<script>window.__log=[];for(const ev of ["keydown","input","change"])document.addEventListener(ev,(e)=>{window.__log.push([ev,e.target&&e.target.id,e.key===undefined?null:e.key])},true);document.getElementById("a1").addEventListener("input",()=>document.getElementById("a2").focus());</script>';
async function legTypedKinds() {
  console.log('— ⑫ lane digit-zero: what an agent types arrives; a fill that cannot set a field says so — the real keeper, mediator and driver, headed');
  const envBase = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && !['DISPLAY', 'WAYLAND_DISPLAY', 'XDG_SESSION_TYPE', 'DBUS_SESSION_BUS_ADDRESS', 'XAUTHORITY'].includes(k))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  const realBin = F.binaryResolver('agent-browser', envBase)();
  const DD = require('../src/desktop-display.js');
  const missing = Object.entries({ 'agent-browser': realBin, Xvfb: DD.binOnPath('Xvfb', { env: envBase }) }).filter(([, v]) => !v).map(([k]) => k);
  if (missing.length) { skip(`⑫ the typed-kinds leg: ${missing.join(', ')} not on this machine`); return; }
  const K12 = require('../src/server/browser-keeper.js'), D12 = require('../src/server/browser-dialogs.js'), R12 = require('../src/routes/browser.js'), MED12 = require('../src/server/cdp-mediator.js');
  const express = require('express');
  const RT = path.join(ROOT, 'typed'), KH = path.join(RT, 'h'), KXD = path.join(RT, 'x'), CWD = path.join(RT, 'cwd'), CTL = path.join(RT, 'ctl');
  for (const d of [path.join(KH, '.agent-browser'), KXD, CWD, CTL]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  driverHome(KH);   // B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
  const env = { ...envBase, HOME: KH, XDG_RUNTIME_DIR: KXD };
  const pages = http.createServer((req, res) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(TYPED_FORM); });
  await new Promise((r) => pages.listen(0, '127.0.0.1', r));
  const SITE = `http://127.0.0.1:${pages.address().port}/form`;
  const quiet = { log() { }, warn() { }, error() { }, info() { } };
  const KA = 'bk-0000d2a1', TA = 'vsst_btyped_a';
  const med = MED12.create({ log: quiet });
  const kk = K12.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(RT, 'data'), homeDir: KH, env: () => env, serverSetting: (k) => (k === 'browser.headed' ? 'yes' : undefined), liveKeys: () => new Set([KA]), runtime: F.createBrowserRuntime({ env }), facts: F.createBrowserFacts({ env }), log: quiet, install: false, mediator: med });
  const prof = kk.createProfile({ label: 'Typed' }, { owner: { kind: 'instance', id: null } });
  const sessions12 = new Map([['sess-ta', { agentToken: TA, _browserKey: KA, _browserVariant: 'D', _browserEnv: null, name: 'Chat T', cwd: CWD }]]);
  const dialogs = D12.create({ keeper: kk, log: quiet, leaseCountOf: (pid) => new Set(((kk.list().leases) || []).filter((l) => l && l.profileId === pid && l.browserKey).map((l) => l.browserKey)).size, holdersOf: () => [] });
  kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
  dialogs.setTabsOf((q) => { try { return kk.holderTabs(q && q.profileId, q && q.browserKey) || []; } catch { return []; } });
  R12.setup({ keeper: kk, activeSessions: sessions12, dialogs, tasksForSession: () => [] });
  const app = express(); app.use(express.json()); app.use(R12.router);
  const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${srv.address().port}`;
  const PASSWD = path.join(RT, 'passwd.cjs'); fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const run = (bin, args, e, timeoutMs) => new Promise((resolve) => {
    const t0 = Date.now(); envNamesLeg('run helper (leg 12)', callOf([path.basename(String(bin)), ...args]), driverEnv(e, { roots: [ROOT] }), driverEnv(e, { roots: [ROOT], tmp: RUN_TMP })); const c = spawn(bin, args, { env: driverEnv(e, { roots: [ROOT], tmp: RUN_TMP }), cwd: CWD });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => { c.kill('SIGKILL'); }, timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err, ms: Date.now() - t0 }); });
  });
  const cliAt = (cliPath) => (args, timeoutMs = 60000) => run(process.execPath, ['--require', PASSWD, cliPath, ...args], { ...env, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: TA, VIBESPACE_SESSION_CWD: CWD }, timeoutMs);
  const A = cliAt(path.join(repo, 'data/bin/vibespace-browser'));
  // THE RED CONTROL: the shipped CLI without its read-back, beside the modules it loads (a copy outside any checkout)
  const CLI_SRC = fs.readFileSync(path.join(repo, 'data/bin/vibespace-browser'), 'utf8');
  const HOOK = '    if (code === 0 && readPlan && !dialogHit && !loopHit && !shotCut && !passkeyHit && !promptHit) {';
  fs.writeFileSync(path.join(CTL, 'vibespace-browser'), editAnchor(CLI_SRC, HOOK, '    if (false) { // CONTROL: no read-back', "data/bin/vibespace-browser"), { mode: 0o755 });
  for (const [from, to] of [['src/browser-verbs.js', 'vibespace-browser-verbs.js'], ['src/cli-call.js', 'cli-call.js'], ['src/browser-stuck.js', 'vibespace-browser-stuck.js'], ['src/browser-passkey.js', 'vibespace-browser-passkey.js'], ['src/browser-read-back.js', 'vibespace-browser-read-back.js']]) fs.copyFileSync(path.join(repo, from), path.join(CTL, to));
  const Ctl = cliAt(path.join(CTL, 'vibespace-browser'));
  const page = async () => { const r = await A(['eval', 'JSON.stringify({ t: document.querySelector("#t").value, n: document.querySelector("#n").value, d: document.querySelector("#d").value, tm: document.querySelector("#tm").value, a1: document.querySelector("#a1").value, a2: document.querySelector("#a2").value, focused: document.activeElement && document.activeElement.id, up: document.querySelector("#f").contentDocument.querySelector("#up").files.length, up2: document.querySelector("#f2").contentDocument.querySelector("#up2").files.length, log: window.__log })']); try { let v = JSON.parse(String(r.out).trim().split('\n').filter(Boolean).pop()); if (typeof v === 'string') v = JSON.parse(v); return v; } catch { return { raw: r.out + r.err }; } };
  const reset = () => A(['eval', 'for (const e of document.querySelectorAll("input")) e.value = ""; window.__log = []; document.activeElement && document.activeElement.blur(); "reset"']);
  const keysOf = (p, id) => (p.log || []).filter((l) => l[0] === 'keydown' && l[1] === id).map((l) => l[2]);
  try {
    await kk.attach({ profileId: prof.id, browserKey: KA, sessionId: 'sess-ta', by: 'user' });
    const o = await A(['open', SITE]);
    if (o.code !== 0 || !kk.browserOf(prof.id)) { skip(`⑫ the keeper could not launch the browser here: ${(o.out + o.err).slice(-300)}`); return; }
    const DIG = '0123456789';
    // a
    await reset(); await A(['focus', '#t']); let k = await A(['keyboard', 'type', DIG]); let p = await page();
    ok(k.code === 0 && p.t === DIG, `⑫ a: keyboard type ${DIG} into a text field — every digit arrives, the zero included (${JSON.stringify(p.t)})`, k.out + k.err);
    await reset(); await A(['focus', '#n']); k = await A(['keyboard', 'type', DIG]); p = await page();
    ok(k.code === 0 && p.n === DIG, `⑫ a: keyboard type ${DIG} into a number field — every digit arrives (${JSON.stringify(p.n)})`, k.out + k.err);
    await reset(); await A(['focus', '#n']); for (const d of DIG) await A(['press', d]); p = await page();
    ok(p.n === DIG && keysOf(p, 'n').join('') === DIG, `⑫ a: a press of each digit into a number field — ten keys the page saw, the zero first (${JSON.stringify(keysOf(p, 'n'))} → ${JSON.stringify(p.n)})`, JSON.stringify(p));
    // b
    await reset(); await A(['focus', '#d']); k = await A(['keyboard', 'type', '01072027']); p = await page();
    ok(k.code === 0 && gateOf(/\[field_form\]/.test(k.err)) && gateOf(/^note: keyboard type ran, but a date field takes no typed text and holds its value as 2027-01-07/.test(k.out)) && !/Done/.test(k.out) && p.d === '', `⑫ b: the owner's act — keyboard type 01072027 into the focused native date field is SAID [field_form] (exit 0: a bare keyboard type is never refused) with the form — never «Done», nothing set`, JSON.stringify({ k, d: p.d }));
    await reset(); k = await A(['fill', '#d', '2027-01-07']); p = await page();
    ok(k.code === 0 && gateOf(k.out.includes('✓ Done — the date field holds 2027-01-07, set through the field\'s own setter')) && p.d === '2027-01-07' && gateOf((p.log || []).some((l) => l[0] === 'input' && l[1] === 'd')) && verdictOf((p.log || []).some((l) => l[0] === 'change' && l[1] === 'd')), `⑫ b: fill 2027-01-07 sets the date field through its own setter, read back — the page saw input and change (value ${JSON.stringify(p.d)})`, JSON.stringify({ k, p }));
    await reset(); await A(['focus', '#d']); for (const d of '01072027') await A(['press', d]); p = await page();
    ok(gateOf(/^2027-/.test(p.d)) && keysOf(p, 'd').join('') === '01072027', `⑫ b: eight presses 0 1 0 7 2 0 2 7 into the date field — every key arrives and the year is 2027, never 0227 (${JSON.stringify(p.d)})`, JSON.stringify(p));
    // c
    await reset(); k = await A(['fill', '#tm', '09:05']); p = await page();
    ok(k.code === 0 && p.tm === '09:05' && verdictOf(/set through the field's own setter/.test(k.out)), `⑫ c: fill 09:05 sets the time field the same way (${JSON.stringify(p.tm)})`, k.out + k.err);
    await reset(); k = await A(['fill', '#tm', '0905']); p = await page();
    ok(k.code === 1 && gateOf(/\[field_form\]/.test(k.err)) && gateOf(k.out.includes('09:05')) && p.tm === '', '⑫ c: fill 0905 into the time field is refused [field_form] with its form', k.out + k.err);
    await reset(); k = await A(['fill', '#tm', '09:05:00']); p = await page();
    ok(k.code === 0 && gateOf(/set through the field's own setter/.test(k.out)) && (p.tm === '09:05' || p.tm === '09:05:00') && verdictOf(k.out.includes(`holds ${p.tm},`)), `⑫ c: fill 09:05:00 — the time field takes it (this browser keeps ${JSON.stringify(p.tm)}) and the answer names EXACTLY what the field holds: Done`, k.out + k.err);
    await reset(); await A(['fill', '#d', '2027-01-07']); k = await A(['fill', '#d', '']); p = await page();
    ok(k.code === 0 && p.d === '' && !/\[(field_refused|field_form|field_locked|nothing_landed)\]/.test(k.err), `⑫ c: an EMPTY fill leaves the date field EMPTY (${JSON.stringify(p.d)}) and is no refusal — the real driver's own fill clears it, so the read-back finds the field already holding what was asked and the driver's answer stands («cleared» is said only when the setter had to clear)`, k.out + k.err);
    // the must (r2): the TARGET is judged, never what holds the focus after the verb
    await reset(); k = await A(['fill', '#a1', '4']); p = await page();
    ok(typeof p.a1 === 'string' && ((p.a1 === '4' && k.code === 0 && !/nothing_landed|field_differs/.test(k.err)) || (p.a1 === '' && k.code === 1 && verdictOf(/\[nothing_landed\]/.test(k.err)))), `⑫ r2: a code box whose input moves the focus on — the answer agrees with the TARGET, never the focus: #a1 holds ${JSON.stringify(p.a1)} ⇒ ${p.a1 === '4' ? 'Done' : 'the named refusal [nothing_landed]'} (the focus on #${p.focused}; the real driver clears #a1 with an input event, the page moves the focus, and its insertText lands in the FOCUSED box: #a2 holds ${JSON.stringify(p.a2)})`, JSON.stringify({ k, p }));
    const snap = await A(['snapshot', '-i']);
    // the date field by its @ref, in a way THIS Chrome's tree supports: a ref of its own named «Due date» when the tree gives
    // one; else the ref of its Month part (box 3ead32c8c, Chrome on the box: the -i tree gives the date field NO ref of its
    // own — only spinbuttons «Month Month» / «Day Day» / «Year Year» and «Show date picker»); neither ⇒ RED, said plainly
    const refs12 = require('../src/browser-verbs.js').parseSnapshotRefs(snap.out) || [];
    const dueRef = refs12.find((x) => x.name === 'Due date');
    const monthRef = dueRef ? null : refs12.find((x) => x.role === 'spinbutton' && /^Month\b/.test(x.name));
    await reset(); k = dueRef || monthRef ? await A(['fill', (dueRef || monthRef).ref, '2027-01-07']) : { code: -1, out: snap.out.slice(0, 600), err: 'no ref named «Due date» and no Month part' }; p = await page();
    if (dueRef) ok(k.code === 0 && gateOf(/set through the field's own setter/.test(k.out)) && p.d === '2027-01-07', `⑫ r2: fill ${dueRef.ref} (the date field by its own @ref «Due date») — read through the driver's own value and kind, set through its own setter, read back (${JSON.stringify(p.d)})`, JSON.stringify({ k, d: p.d }));
    else if (monthRef) ok(p.d === '2027-01-07' ? k.code === 0 : (k.code !== 0 || verdictOf(/\[read_back_unavailable\]|\[field_[a-z_]+\]|\[nothing_landed\]/.test(k.err))), `⑫ r2: this Chrome gives the date field no @ref of its own — fill ${monthRef.ref} (its Month part, «${monthRef.name}»): the answer agrees with the page, never a bare «Done» over the EMPTY date field (the field holds ${JSON.stringify(p.d)}; exit ${k.code}${(k.err.match(/\[[a-z_]+\]/g) || []).filter((c) => c !== '[default]').map((c) => ' ' + c).join('')})`, JSON.stringify({ k, d: p.d }));
    else ok(false, '⑫ r2: the date field by @ref — this Chrome\'s tree gave NO ref named «Due date» and NO Month part to fill: RED, never a silent skip', snap.out.slice(0, 600));
    // (e) the cost: the same fill with and without the read-back (one more driver run on a text field, two on a date field)
    { const t0 = Date.now(); await A(['fill', '#t', '0123456789']); const withRb = Date.now() - t0; const t1 = Date.now(); await Ctl(['fill', '#t', '0123456789']); const without = Date.now() - t1;
      const t2 = Date.now(); await A(['fill', '#d', '2027-01-07']); const dateRb = Date.now() - t2; const t3 = Date.now(); await Ctl(['fill', '#d', '2027-01-07']); const dateNo = Date.now() - t3;
      ok(withRb > 0 && without > 0, `⑫ (e) the cost, measured: a text fill ${withRb} ms with the read-back, ${without} ms without; a date fill ${dateRb} ms with it (the setter), ${dateNo} ms without (Done over empty)`, { withRb, without, dateRb, dateNo }); }
    // d
    await reset(); await A(['focus', '#t']); k = await A(['press', 'Digit0']); p = await page();
    ok(k.code === 1 && gateOf(/\[key_code_name\]/.test(k.err)) && gateOf(k.err.includes('vibespace-browser press 0')) && p.t === '' && keysOf(p, 't').length === 0, '⑫ d: press Digit0 (a key\'s code) is refused [key_code_name] with `press 0` — before anything runs: the page saw no key', k.out + k.err);
    // e
    const FILE = path.join(CWD, 'frame-upload.txt'); fs.writeFileSync(FILE, 'one file\n');
    const u0 = await A(['upload', '#up2', FILE]); p = await page();
    ok(u0.code !== 0 && p.up2 === 0, `⑫ e: upload of a selector inside a frame, from the main frame, does not reach it (exit ${u0.code}: ${(u0.out + u0.err).trim().split('\n').pop().slice(0, 160)})`, JSON.stringify({ u0, up2: p.up2 }));
    const f1 = await A(['frame', '#f']), u1 = await A(['upload', '#up', FILE]), f0 = await A(['frame', 'main']); p = await page();
    ok(f1.code === 0 && u1.code === 0 && f0.code === 0 && p.up === 1, `⑫ e: frame #f → upload #up <file> → frame main puts the file in the frame's input (${p.up} file)`, JSON.stringify({ f1: f1.out + f1.err, u1: u1.out + u1.err, f0: f0.out + f0.err, up: p.up }));
    // RED CONTROL
    await reset(); k = await Ctl(['fill', '#d', '2027-01-07']); p = await page();
    ok(k.code === 0 && gateOf(/✓ Done/.test(k.out)) && p.d === '', `⑫ RED CONTROL: the CLI without its read-back answers «✓ Done» over the EMPTY date field — the release's road (value ${JSON.stringify(p.d)})`, JSON.stringify({ k, d: p.d }));
  } catch (e) {
    ok(false, '⑫ the typed-kinds leg threw', e && (e.stack || e.message));
  } finally {
    holdNow();   // B-1279: before the leg's own stops
    await boundedStop(kk.stop(prof.id, { why: 'user' }), `the keeper's stop of ${prof.id}`);   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    try { dialogs.shutdown(); kk.shutdown?.(); med.shutdown(); } catch { }
    await new Promise((r) => srv.close(() => r())); await new Promise((r) => pages.close(() => r()));
    reapDaemons({ env, sessions: leaseSessions(`vs-${prof.id}`, [`vs-${KA}`, `vs-${prof.id}`]), data: [path.join(RT, 'data')] });
    try { fs.rmSync(RT, { recursive: true, force: true }); } catch { }
  }
}
if (process.env.BROWSER_LIVE_ONLY === 'typed') { await legTypedKinds(); done(); }
if (process.env.BROWSER_LIVE_ONLY === 'pk') { await legPasskeyRoads(); done(); }
// lane browser-shared-profile-freeze: BROWSER_LIVE_ONLY=freeze runs ⑩ alone (the shared-profile freeze's real leg)
if (process.env.BROWSER_LIVE_ONLY === 'freeze') { await legSharedFreeze(); done(); }
// lane one-browser-b1: BROWSER_LIVE_ONLY=b1 runs ⑨ alone (the attach road's real leg — the other sections need a worktree server)
const DA9 = require('../src/desktop-apps.js');
if (process.env.BROWSER_LIVE_ONLY === 'b1') { await legAttach(); done(); }

// ═══ ① PURE ═══════════════════════════════════════════════════════════════
console.log('— ① the PURE rules over the captured 0.32.0 shapes');
// lane browser-x-in-window (design q-026 r1 §2.1 B2): THE PICTURE SOURCE — the attach road's record (the keeper's Chrome on its
// own display session) is drawn as its own window; every other browser keeps THIS suite's screencast (the bar's two phrases)
{
  const PIC = require('../src/browser-picture.js');
  const x = PIC.pictureSourceOf({ launch: 'attach', state: 'ready', displaySession: { id: 'da-1', display: ':2' } });
  const sc = PIC.pictureSourceOf({ launch: 'driver', state: 'ready', launchWhy: require('../src/browser-attach.js').HIDDEN_WINDOW_WHY });
  ok(x.source === 'x' && x.words === "the browser's own window" && sc.source === 'screencast' && sc.words === "the page's picture — this machine has no display", `the source verdict: the attach road ⇒ "${x.words}", no display ⇒ "${sc.words}"`);
  ok(verdictOf(['driver', 'remote', 'not-running', 'no-display-session'].every((why) => PIC.SOURCE_WORDS[why] && PIC.SOURCE_WORDS[why].startsWith("the page's picture"))), 'every other road says it shows the page\'s picture (the screencast, as before)');
}
{
  const st = S.parseStreamStatus(FIX.cli['stream status --json'].json);
  ok(gateOf(st.ok) && gateOf(st.enabled) && st.port === FIX.cli['stream status --json'].json.data.port, `stream status → enabled with the port (${st.port})`);
  const en = S.parseStreamStatus(FIX.cli['stream enable --json (already enabled)'].json);
  ok(gateOf(en.ok) && gateOf(en.alreadyEnabled) && !en.error, '`stream enable` on an enabled session (exit 1, "already enabled") is NOT a failure');
  const bad = S.parseStreamStatus(FIX.cli['stream status --json (no browser yet, config broken)'].json);
  ok(!bad.ok && verdictOf(/Chrome exited/.test(bad.error)), 'a launch failure inside `stream status` is a failure with the CLI\'s own reason');
  ok(S.streamPlan(st).step === 'ready' && S.streamPlan({ ok: true, enabled: false, port: null }).step === 'enable' && S.streamPlan(bad).step === 'failed', 'streamPlan: ready / enable / failed');
  ok(!S.parseStreamStatus(null).ok && !S.parseStreamStatus({ success: true, data: { enabled: true, port: 70000 } }).enabled, 'no JSON / an impossible port ⇒ not enabled');
  for (const t of ['status', 'tabs', 'frame', 'command', 'result']) ok(S.classifyUpstream(FIX.server_to_client[t]) === (t === 'frame' ? 'frame' : 'ordered'), `fixture ${t} classified ${t === 'frame' ? 'frame (latest-wins)' : 'ordered'}`);
  ok(S.classifyUpstream({ type: 'something-new' }) === 'ordered' && S.classifyUpstream('x') === 'invalid' && S.classifyUpstream({}) === 'invalid', 'an unknown type is relayed ordered (a newer upstream is not silenced); a non-record is invalid');
  ok(FRAME.metadata.deviceWidth === 1280 && FRAME.metadata.deviceHeight === 720 && Buffer.from(JPEG, 'base64').slice(0, 3).toString('hex') === 'ffd8ff' && FRAME.seq === undefined, 'the captured frame is a real JPEG with device dimensions in `metadata` and NO seq (0.32.0)');
  { const js = S.jpegSize(JPEG); ok(gateOf(js) && js.width === 1280 && js.height === 577 && FRAME.metadata.timestamp === 0, `lane J: the captured JPEG itself is ${js && js.width}×${js && js.height} while its metadata claims 1280×720 (timestamp 0 — synthesized by the stream server): the metadata is not the picture`); }
  ok(gateOf(FIX.origin['http://example.com'].startsWith('403')) && FIX.origin.absent === 'accepted' && S.originHeaderFor(39927) === 'http://127.0.0.1:39927', 'origin rule pinned: foreign 403, loopback/absent accepted; the bridge presents a loopback Origin');

  // the target ladder
  const profiles = [{ id: 'bp-00000001', label: 'Work', dir: '/tmp/vs-example/work' }, { id: 'bp-00000002', label: 'Personal', dir: '/tmp/vs-example/personal' }];
  const att = (id, alias, isDefault) => ({ profileId: id, alias, label: profiles.find((p) => p.id === id).label, isDefault });
  const two = { attachments: [att('bp-00000001', 'work', false), att('bp-00000002', 'personal', true)] };
  let t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: two, profileRef: 'work', profiles });
  ok(gateOf(t.ok) && t.kind === 'attachment' && t.chosen === 'named' && t.profileId === 'bp-00000001' && t.ns === 'vs-bp-00000001' && t.sessionName === 'vs-bk-0000000a' && t.dir === '/tmp/vs-example/work', 'a handle names the pane: namespace = the profile\'s, session = the lease\'s tab (vs-<browserKey>)');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: two, profileRef: 'bp-00000001', profiles });
  ok(gateOf(t.ok) && t.chosen === 'named' && t.alias === 'work', 'a profile id names it too');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: two, profiles });
  ok(gateOf(t.ok) && t.chosen === 'default' && t.profileId === 'bp-00000002', 'no handle ⇒ the DEFAULT attachment');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: { attachments: [att('bp-00000001', 'work', false), att('bp-00000002', 'personal', false)] }, profiles });
  ok(gateOf(t.ok) && t.chosen === 'first' && t.profileId === 'bp-00000001', 'two attachments and no default ⇒ the FIRST (a view is not a command: no profile_required for a window)');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: { attachments: [att('bp-00000002', 'personal', false)] }, profiles });
  ok(gateOf(t.ok) && t.chosen === 'only', 'one attachment ⇒ it');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: two, profileRef: 'nope', profiles });
  ok(!t.ok && t.code === 'not_attached' && t.handles.join(',') === 'work,personal [default]', 'an unknown handle ⇒ not_attached listing the handles with the default marked');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: { attachments: [] }, envPairs: ['AGENT_BROWSER_SESSION=vs-bk-0000000a', 'AGENT_BROWSER_NAMESPACE=vs-bk-0000000a', 'AGENT_BROWSER_CONFIG=/tmp/vs-example/cfg.json', 'HOME=/nope'] });
  ok(gateOf(t.ok) && t.kind === 'ephemeral' && t.ns === 'vs-bk-0000000a' && t.envPairs.length === 3 && !t.envPairs.some((p) => p.startsWith('HOME=')), 'no attachment ⇒ the session\'s EPHEMERAL browser under its own AGENT_BROWSER_* pairs (and only those)');
  t = S.streamTargetFor({ browserKey: 'bk-0000000a', set: { attachments: [] }, envPairs: [] });
  ok(!t.ok && t.code === 'no-browser', 'no attachment and no pairs (rung none / integration off) ⇒ no-browser, typed');
  ok(!S.streamTargetFor({ browserKey: '' }).ok && S.streamTargetFor({ browserKey: '' }).code === 'no-key', 'no browser key ⇒ no-key');
  ok(JSON.stringify(S.pairsToEnv(['A=1', 'B=x=y', 'bad'])) === '{"A":"1","B":"x=y"}', 'pairsToEnv keeps the first = only');

  // viewer verdicts
  const vv = (m, o) => S.viewerMessageVerdict(m, o);
  ok(vv({ type: 'config', maxFps: 3 }).kind === 'config' && vv({ type: 'config', maxFps: 3 }).maxFps === 3 && !vv({ type: 'config', maxFps: 3 }).forward, 'config is per-viewer, never forwarded as-is');
  ok(S.clampFps(0) === S.MAX_FPS_CAP && S.clampFps(999) === S.MAX_FPS_CAP && S.clampFps(-1) === S.MAX_FPS_DEFAULT && S.clampFps('x') === S.MAX_FPS_DEFAULT && S.clampFps(0.4) === 1, 'fps clamp: 0 = uncapped ⇒ the cap; garbage ⇒ the default; ≥1');
  ok(S.maxFpsAcross([{ maxFps: 3 }, { maxFps: 20 }, {}]) === 20 && S.maxFpsAcross([]) === S.MAX_FPS_DEFAULT, 'the upstream maxFps is the MAX across viewers (a viewer without one counts the default)');
  const inp = vv({ type: 'input_mouse', x: 1, y: 1 }, { holder: null, viewerId: 7, mode: 'watch' });
  ok(inp.kind === 'input' && !inp.forward && inp.refusal.type === 'refused' && inp.refusal.code === 'watch-mode', 'input in Watch mode ⇒ refused, TYPED watch-mode');
  ok(vv({ type: 'input_keyboard' }, { holder: 3, viewerId: 7, mode: 'takeover' }).refusal.code === 'watch-mode' && vv({ type: 'input_keyboard' }, { holder: 7, viewerId: 7, mode: 'takeover' }).forward === true, 'takeover: forwarded ONLY from the holder (the P3 seam)');
  ok(vv({ type: 'ack', seq: 4 }).kind === 'ack' && vv({ type: 'ping' }).kind === 'ping' && vv({ type: 'weird' }).refusal.code === 'unknown-type' && vv('x').refusal.code === 'bad-message', 'ack consumed, ping local, unknown/bad refused typed');

  // frame gate + backpressure
  const L = S.BACKPRESSURE;
  ok(L.pauseAbove === 8 * 1024 * 1024 && L.resumeBelow === 1024 * 1024, 'the VNC bridge\'s numbers: pause above 8 MiB, resume under 1 MiB');
  ok(gateOf(S.frameGate({ maxFps: 10, lastFrameAt: 0, bufferedAmount: 0 }, 1000)) && !S.frameGate({ maxFps: 10, lastFrameAt: 950, bufferedAmount: 0 }, 1000) && verdictOf(S.frameGate({ maxFps: 10, lastFrameAt: 900, bufferedAmount: 0 }, 1000)), 'a viewer\'s own fps cap gates its frames');
  ok(!S.frameGate({ maxFps: 60, lastFrameAt: 0, bufferedAmount: L.resumeBelow + 1 }, 5000) && verdictOf(S.frameGate({ maxFps: 60, lastFrameAt: 0, bufferedAmount: L.resumeBelow - 1 }, 5000)), 'a viewer with more than the low-water mark still queued gets the frame DROPPED (latest-wins per viewer); under it, sent');
  ok(gateOf(S.backpressureVerdict([0, L.pauseAbove + 1], false).pause) && !S.backpressureVerdict([0, L.pauseAbove - 1], false).pause, 'pause when ANY viewer is over the mark');
  ok(!S.backpressureVerdict([L.resumeBelow + 1, 0], true).resume && verdictOf(S.backpressureVerdict([L.resumeBelow - 1, 0], true).resume), 'resume only when EVERY viewer is under the low-water mark');

  // DPI: viewport px in, device px out — at three zooms
  for (const zoom of [1, 0.8, 1.25]) {
    // an element 640×360 LAYOUT px drawn under body zoom ⇒ its viewport rect is scaled
    const el = { left: 100 * zoom, top: 50 * zoom, width: 640 * zoom, height: 360 * zoom };
    const centre = S.pointerToDevice({ clientX: (100 + 320) * zoom, clientY: (50 + 180) * zoom, elRect: el, frameW: 1280, frameH: 720 });
    ok(gateOf(centre) && centre.x === 640 && centre.y === 360, `zoom ${zoom}: the element's centre maps to the frame's centre (640,360)`);
    const corner = S.pointerToDevice({ clientX: (100 + 640) * zoom, clientY: (50 + 360) * zoom, elRect: el, frameW: 1280, frameH: 720 });
    ok(gateOf(corner) && corner.x === 1280 && corner.y === 720, `zoom ${zoom}: the bottom-right corner maps to (1280,720)`);
  }
  {
    // letterboxing: a 16:9 frame in a 4:3 box is drawn with bars top and bottom
    const el = { left: 0, top: 0, width: 400, height: 300 };
    const r = S.drawnRect(el, 1280, 720);
    ok(Math.round(r.width) === 400 && Math.round(r.height) === 225 && Math.abs(r.top - 37.5) < 0.01 && r.left === 0, 'drawnRect letterboxes (object-fit: contain) — 400×225 with 37.5px bars');
    ok(S.pointerToDevice({ clientX: 200, clientY: 10, elRect: el, frameW: 1280, frameH: 720 }) === null, 'a pointer in the letterbox bar maps to nothing (null), never to a clamped edge');
    ok(S.pointerToDevice({ clientX: 200, clientY: 150, elRect: el, frameW: 1280, frameH: 720 }).y === 360, '…and a pointer in the picture maps through the drawn rect, not the element rect');
  }
  ok(S.liveTitle({ label: 'Work', sessionName: 'refactor' }) === 'Work · refactor' && S.liveTitle({ sessionName: 'x', ephemeralWord: 'eph' }) === 'eph · x', 'the title names the pane\'s profile, then the session');
  const h = S.hello({ viewers: 2, target: t, mode: 'watch' });
  ok(h.type === 'hello' && h.viewers === 2 && h.mode === 'watch' && h.target === null && h.protocol.frames === 'latest-wins', 'hello carries viewers / mode / the target (null for a refused one) / the protocol');
  // NAIVE STUDY 2 (2026-09-25) — the pure halves of findings 2, 3 and 4, each with a mutant-copy control below
  {
    const V = [{ id: 'win-blive-s1', sessionId: 's1', profileRef: S.EPHEMERAL_REF, connected: true }, { id: 'w-x', sessionId: 's2', profileRef: 'work', connected: false }];
    const p1 = S.liveViewPlan({ views: V, sessionId: 's1' }), p2 = S.liveViewPlan({ views: V, sessionId: 's2' }), p3 = S.liveViewPlan({ views: V, sessionId: 's2', profileId: 'personal' }), p4 = S.liveViewPlan({ views: V, sessionId: 's3' }), p5 = S.liveViewPlan({ views: V, sessionId: 's1', syncId: 'restored-7' });
    ok(p1.act === 'focus' && p1.id === 'win-blive-s1' && !p1.switchTo && !p1.reconnect && p2.act === 'focus' && p2.reconnect === true && p3.act === 'focus' && p3.switchTo === 'personal' && !p3.reconnect && p4.act === 'create' && p4.syncId === 'win-blive-s3' && p5.act === 'create' && p5.syncId === 'restored-7', 'finding 2: a MANUAL open FOCUSES the session\'s existing view (switching its pane when another is asked, reconnecting it when down); none ⇒ ONE new window under the auto-bind\'s id win-blive-<session>; a replay\'s own syncId is left alone', JSON.stringify({ p1, p2, p3, p4, p5 }));
    const dig = { browsers: { 'bp-00000001': { state: 'ready' }, 'bp-00000002': { state: 'stopped' } }, ephemerals: [{ browserKey: 'bk-0000000a', state: 'ready' }, { browserKey: 'bk-0000000b', state: 'stopped' }] };
    ok(S.viewTargetRunning({ target: { kind: 'attachment', profileId: 'bp-00000001' }, digest: dig }) === true && S.viewTargetRunning({ target: { kind: 'attachment', profileId: 'bp-00000002' }, digest: dig }) === false && S.viewTargetRunning({ target: { kind: 'ephemeral', ns: 'vs-bk-0000000a' }, digest: dig }) === true && S.viewTargetRunning({ target: { kind: 'ephemeral', ns: 'vs-bk-0000000b' }, digest: dig }) === false && S.viewTargetRunning({ target: null, digest: dig }) === null, 'finding 3: a STOPPED view resumes only when the digest says ITS browser runs again (a view never starts one)');
    const ht = S.hello({ target: S.streamTargetFor({ browserKey: 'bk-0000000a', envPairs: ['AGENT_BROWSER_SESSION=vs-bk-0000000a'], profileRef: S.EPHEMERAL_REF }) });
    ok(gateOf(ht.target) && ht.target.ns === 'vs-bk-0000000a', 'the hello names the target\'s namespace (what a stopped ephemeral view waits for)');
    const ck = S.childRefFor('bk-0000000a.2');
    const tc = S.streamTargetFor({ browserKey: 'bk-0000000a', profileRef: ck, childPairs: ['AGENT_BROWSER_SESSION=vs-bk-0000000a.2', 'AGENT_BROWSER_NAMESPACE=vs-bk-0000000a.2'] });
    ok(gateOf(tc.ok) && tc.kind === 'ephemeral' && tc.child === true && tc.browserKey === 'bk-0000000a.2' && tc.ns === 'vs-bk-0000000a.2' && tc.envPairs.length === 2 && S.streamTargetFor({ browserKey: 'bk-0000000a', profileRef: ck }).code === 'no-browser' && S.streamTargetFor({ browserKey: 'bk-0000000b', profileRef: ck, childPairs: ['AGENT_BROWSER_SESSION=x'] }).code === 'not_attached' && S.childKeyOfRef('~child:bk-0000000a.x') === null, 'finding 4: `~child:<key>` names a SUB-AGENT\'s browser only with its own pairs (the recorder\'s tap); no pairs (a viewer) ⇒ no-browser; another conversation\'s child ⇒ not_attached');
    // controls: the pre-fix rules in patched copies of the PURE module
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MS = mutantCopies('browser-live-pure', repo);
    const ssrc = fs.readFileSync(path.join(repo, 'src/browser-stream.js'), 'utf8');
    const m1 = editAnchor(ssrc, "  if (syncId) return { act: 'create', syncId };", "  return { act: 'create', syncId: syncId || null };", "src/browser-stream.js");
    const m2 = editAnchor(ssrc, "  if (String(profileRef || '').startsWith(CHILD_REF_PREFIX)) {", "  if (false) {", "src/browser-stream.js");
    const S1 = m1 !== ssrc ? MS.load('src/browser-stream.js', m1, 'open-new') : null, S2 = m2 !== ssrc ? MS.load('src/browser-stream.js', m2, 'no-child') : null;
    ok(gateOf(S1) && S1.liveViewPlan({ views: V, sessionId: 's1' }).act === 'create', 'CONTROL: the pre-fix open (every click creates a window) in a patched copy ⇒ the focus leg goes red');
    ok(gateOf(S2) && S2.streamTargetFor({ browserKey: 'bk-0000000a', profileRef: ck, childPairs: ['AGENT_BROWSER_SESSION=vs-bk-0000000a.2'] }).child !== true, 'CONTROL: a copy without the child ref resolves `~child:` to something else (not the helper\'s browser) ⇒ the finding-4 leg goes red');
    const { copiesCensus } = await import('./mutant-copy.mjs');
    for (const r of copiesCensus(MS.files, MS.dir, repo, { minCopies: 2, label: '① naive study 2 ' })) ok(verdictOf(r.pass), r.name + (r.pass ? '' : ' — ' + r.detail));
  }
}

// ═══ ② the REAL bridge over a FAKE upstream ══════════════════════════════
console.log('— ② the real bridge on a real http server, a fake upstream speaking the fixture');
/** A fake agent-browser stream server: the fixture's status + tabs on connect,
 *  then frames on demand (`blast(n, bytes)`) or on a timer; refuses a foreign
 *  Origin with 403 like the real one; records every config it receives. */
async function fakeUpstream({ fps = 0 } = {}) {
  const port = await freePort();
  const configs = [];
  const clients = new Set();
  const wss = new WebSocketServer({ port, host: '127.0.0.1', verifyClient: (info, cb) => { const o = info.origin || ''; if (o && !/^https?:\/\/(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(o)) cb(false, 403, 'Forbidden'); else cb(true); } });
  await new Promise((r) => wss.on('listening', r));
  const frameMsg = (pad = 0) => JSON.stringify({ ...FRAME, data: pad ? JPEG + 'A'.repeat(pad) : JPEG, metadata: { ...FRAME.metadata, timestamp: Date.now() } });
  let timer = null;
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify(FIX.server_to_client.status)); ws.send(JSON.stringify(FIX.server_to_client.tabs));
    ws.send(JSON.stringify({ type: 'url', url: 'https://example.com/first', timestamp: Date.now() }));
    ws.on('message', (d) => { try { const m = JSON.parse(d); if (m.type === 'config') configs.push(m); } catch { } });
    ws.on('close', () => clients.delete(ws));
  });
  if (fps) { timer = setInterval(() => { for (const c of clients) if (c.readyState === 1) c.send(frameMsg()); }, 1000 / fps); }
  return {
    port, configs, clients,
    blast(n, pad = 0) { for (let i = 0; i < n; i++) for (const c of clients) if (c.readyState === 1 && c.bufferedAmount < 64 * 1024 * 1024) c.send(frameMsg(pad)); },
    send(obj) { for (const c of clients) if (c.readyState === 1) c.send(JSON.stringify(obj)); },
    close() { if (timer) clearInterval(timer); for (const c of clients) { try { c.terminate(); } catch { } } return new Promise((r) => wss.close(() => r())); },
  };
}
/** A viewer: the real `ws` client against the bridge, collecting messages. */
function viewer(port, q, { cookie = 'vs=1', pauseAfterOpen = false } = {}) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/api/browser/stream?${q}`, { headers: cookie ? { Cookie: cookie } : {}, maxPayload: 64 * 1024 * 1024 });
  const v = { ws, msgs: [], frames: 0, closed: null, status: null, opened: false };
  ws.on('open', () => { v.opened = true; if (pauseAfterOpen) ws.pause(); });
  ws.on('message', (d) => { try { const m = JSON.parse(d); if (m.type === 'frame') v.frames++; else v.msgs.push(m); } catch { } });
  ws.on('close', (code) => { v.closed = code; });
  ws.on('unexpected-response', (_r, res) => { v.status = res.statusCode; });
  ws.on('error', () => { });
  v.byType = (t) => v.msgs.filter((m) => m.type === t);
  v.until = (pred, ms = 3000) => until(() => pred(v), ms);
  return v;
}
{
  const up = await fakeUpstream();
  const activeSessions = new Map();
  const set = { attachments: [{ profileId: 'bp-00000001', alias: 'work', label: 'Work', isDefault: true }, { profileId: 'bp-00000002', alias: 'personal', label: 'Personal', isDefault: false }] };
  const profiles = [{ id: 'bp-00000001', label: 'Work', dir: path.join(ROOT, 'w') }, { id: 'bp-00000002', label: 'Personal', dir: path.join(ROOT, 'p') }];
  const asked = [];
  const keeper = { setFor: () => set, list: () => ({ profiles }), streamPortFor: async (t) => { asked.push(t); await sleep(30); return t.profileId === 'bp-00000002' ? { ok: false, port: null, code: 'launch_failed', error: 'personal would not launch (fake)' } : { ok: true, port: up.port }; } };
  activeSessions.set('sess-1', { _browserKey: 'bk-0000000a', name: 'one' });
  activeSessions.set('sess-remote', { _browserKey: 'bk-0000000b', host: 'h1' });
  activeSessions.set('sess-nokey', {});
  const LIM = { pauseAbove: 256 * 1024, resumeBelow: 32 * 1024 };
  const bridge = BS.create({ keeper, activeSessions, requestAuthed: (req) => /(^|; )vs=1/.test(String(req.headers.cookie || '')), log: { warn() { }, log() { } }, limits: LIM });
  const srv = http.createServer((_req, res) => { res.statusCode = 404; res.end(); });
  srv.on('upgrade', (req, socket, head) => { if ((req.url || '').split('?')[0] === '/api/browser/stream') bridge.handleUpgrade(req, socket, head); else socket.destroy(); });
  const PORT = await freePort();
  await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));

  // auth first, before the upgrade
  const noCookie = viewer(PORT, 'session=sess-1', { cookie: '' });
  await until(() => noCookie.status !== null || noCookie.closed !== null, 3000);
  ok(noCookie.status === 401 && !noCookie.opened, 'no cookie ⇒ 401 before the upgrade (never a socket that opens then dies)');

  // one viewer
  const a = viewer(PORT, 'session=sess-1');
  await a.until((v) => v.byType('status').some((m) => m.state === 'upstream-open'), 4000);
  const hello = a.byType('hello')[0];
  ok(gateOf(hello) && hello.viewers === 1 && hello.mode === 'watch' && hello.target.kind === 'attachment' && hello.target.profileId === 'bp-00000001' && hello.target.chosen === 'default', 'hello names the default attachment as the target, Watch mode, 1 viewer');
  ok(asked.length === 1 && asked[0].sessionName === 'vs-bk-0000000a' && asked[0].ns === 'vs-bp-00000001', 'the keeper was asked for the port ONCE, under the lease\'s session name in the profile\'s namespace');
  await a.until((v) => v.byType('tabs').length && v.byType('url').length, 3000);
  ok(gateOf(a.byType('status').some((m) => m.connected === true && m.viewportWidth === 1280)) && a.byType('tabs')[0].tabs[0].tabId === 't1' && a.byType('url')[0].url === 'https://example.com/first', 'the upstream status / tabs / url reach the viewer verbatim');
  ok(up.configs.length >= 1 && up.configs[up.configs.length - 1].maxFps === S.MAX_FPS_DEFAULT, `the bridge sent upstream config maxFps = the default (${S.MAX_FPS_DEFAULT}) on open`);
  up.blast(1);
  await a.until((v) => v.frames >= 1, 2000);
  ok(a.frames === 1, 'a frame reaches the viewer');

  // a second viewer on the SAME upstream connection: replay + fan-out
  const b = viewer(PORT, 'session=sess-1&profile=work');
  await b.until((v) => v.frames >= 1 && v.byType('tabs').length, 3000);
  ok(up.clients.size === 1 && asked.length === 1, 'the second viewer shares the ONE upstream connection (no second port ask, no second upstream client)');
  ok(b.frames === 1 && b.byType('tabs').length === 1 && b.byType('url').length === 1 && b.byType('hello')[0].viewers === 2, 'the late viewer is replayed the last status/tabs/url AND the last frame at once; its hello counts 2');
  ok(verdictOf(b.byType('status').some((m) => m.state === 'upstream-open')), 'the late viewer is told the upstream is ALREADY open (2.369.180: lane H\'s recorder taps a relay before any view joins; lane J\'s keyboard ownership reads `connected` off this record)');
  await a.until((v) => v.byType('viewers').some((m) => m.n === 2), 2000);
  ok(verdictOf(a.byType('viewers').some((m) => m.n === 2)), 'the first viewer hears the viewer count rise to 2');
  await sleep(120);                                            // past both viewers' fps gate (default 15 ⇒ 67 ms)
  up.blast(1);
  await until(() => a.frames === 2 && b.frames === 2, 2000);
  ok(a.frames === 2 && b.frames === 2, 'a new frame fans out to both');

  // maxFps: the max across viewers goes upstream
  const before = up.configs.length;
  a.ws.send(JSON.stringify({ type: 'config', maxFps: 30 }));
  await until(() => up.configs.length > before, 2000);
  ok(up.configs[up.configs.length - 1].maxFps === 30, 'viewer A asks 30 ⇒ upstream gets max(30, default 15) = 30');
  const before2 = up.configs.length;
  b.ws.send(JSON.stringify({ type: 'config', maxFps: 5 }));
  await b.until((v) => v.byType('config-ack').length, 2000);
  ok(up.configs.length === before2 && b.byType('config-ack')[0].maxFps === 5, 'viewer B asks 5 ⇒ nothing new upstream (30 is still the max); B is acked its own 5');
  const before3 = up.configs.length;
  a.ws.send(JSON.stringify({ type: 'config', maxFps: 2 }));
  await until(() => up.configs.length > before3, 2000);
  ok(up.configs[up.configs.length - 1].maxFps === 5, 'viewer A drops to 2 ⇒ upstream re-sent max(2, 5) = 5');

  // input refused, typed
  a.ws.send(JSON.stringify({ type: 'input_mouse', x: 1, y: 2, action: 'move' }));
  await a.until((v) => v.byType('refused').length, 2000);
  ok(a.byType('refused')[0].code === 'watch-mode' && a.byType('refused')[0].mode === 'watch', 'input_mouse in Watch mode ⇒ a typed watch-mode refusal to that viewer');
  a.ws.send('not json');
  await a.until((v) => v.byType('refused').length >= 2, 2000);
  ok(a.byType('refused')[1].code === 'bad-message', 'non-JSON ⇒ bad-message, typed');

  // per-viewer drop, THEN upstream backpressure — two mechanisms, two marks.
  // B pauses its socket; the loopback kernel buffers absorb the first few MB
  // before B's server-side bufferedAmount rises at all, so each phase blasts
  // ~50 KB frames every 20 ms (inside nobody's fps gate) until its own
  // condition holds.
  const acks0 = [a, b].map((v) => v.byType('config-ack').length);
  a.ws.send(JSON.stringify({ type: 'config', maxFps: 0 })); b.ws.send(JSON.stringify({ type: 'config', maxFps: 0 }));
  await until(() => [a, b].every((v, i) => v.byType('config-ack').length > acks0[i]), 3000); // B-b122 sweep: the bridge's own config-ack, never a 50 ms nap
  b.ws.pause();
  const aBefore = a.frames;
  // phase 1: B climbs past the LOW-water mark (32 KiB) ⇒ frames are DROPPED for B, A keeps them, nothing pauses.
  // B-b122 sweep (red twice under a pinned load: "B: 0 queued, 1 dropped"): `dropped` has TWO causes — the per-viewer
  // fps gate too (two blasts 20 ms apart can reach the bridge in ONE read on a starved loop, the second inside the
  // 16.7 ms gap) — so the loop waits for the state the assertion is about (B's queue past the mark), THEN counts the
  // drops that happen there; never the counter's first change
  let blasted = 0, bStat = null;
  while (blasted < 800 && !((bStat = bridge.stats()[0]?.viewers.find((v) => v.id === 2)) && bStat.bufferedAmount > LIM.resumeBelow)) { up.blast(1, 40 * 1024); blasted++; await sleep(20); }
  const d0 = bStat ? bStat.dropped : 0;
  for (let i = 0; i < 3; i++) { up.blast(1, 40 * 1024); blasted++; await sleep(20); }
  await until(() => { bStat = bridge.stats()[0]?.viewers.find((v) => v.id === 2); return !!bStat && bStat.dropped > d0; }, 3000);
  const st0 = bridge.stats()[0];
  ok(gateOf(bStat) && bStat.dropped > d0 && bStat.bufferedAmount > LIM.resumeBelow, `the slow viewer gets frames DROPPED once it has more than ${LIM.resumeBelow} bytes queued (B: ${bStat && bStat.bufferedAmount} queued, ${bStat && bStat.dropped - d0} dropped past the mark after ${blasted} frames)`);
  ok(gateOf(st0) && st0.paused === false, 'and the upstream is NOT paused for that — one slow tab does not stall the others');
  ok(a.frames > aBefore, `the fast viewer kept receiving (${a.frames - aBefore} frames) while the slow one was dropped`);
  // phase 2: ORDERED records are never dropped (every viewer must see every
  // one), so a burst of big `console` records is the path a slow viewer's
  // queue really grows on — past the HIGH-water mark ⇒ the upstream PAUSES
  const aCons = a.byType('console').length;
  let st1 = null; blasted = 0;
  while (blasted < 200 && !(st1 = bridge.stats()[0])?.paused) { up.send({ type: 'console', level: 'log', text: 'x'.repeat(64 * 1024), timestamp: Date.now() }); blasted++; await sleep(20); }
  st1 = bridge.stats()[0]; bStat = st1 && st1.viewers.find((v) => v.id === 2);
  ok(gateOf(st1) && st1.paused === true && gateOf(bStat) && bStat.bufferedAmount > LIM.pauseAbove, `the upstream is PAUSED once a viewer buffers past ${LIM.pauseAbove} bytes of ORDERED records (B: ${bStat && bStat.bufferedAmount} after ${blasted} console records)`);
  ok(a.byType('console').length > aCons, 'the fast viewer received the ordered records up to the pause');
  b.ws.resume();
  await until(() => !bridge.stats()[0]?.paused, 6000);
  ok(gateOf(bridge.stats()[0]) && bridge.stats()[0].paused === false, 'the upstream is RESUMED once every viewer drains under the low-water mark');
  up.blast(1);
  await until(() => b.frames > 2, 3000);
  ok(b.frames > 2, 'and frames flow to the slow viewer again');

  // a remote session, an unknown one, a session with no browser, a refused port
  const r1 = viewer(PORT, 'session=sess-remote'); await r1.until((v) => v.closed !== null, 3000);
  ok(r1.byType('status')[0]?.code === 'unsupported-host' && r1.closed === 1008, 'a REMOTE session is refused by name (unsupported-host) with a typed status before the close');
  const r2 = viewer(PORT, 'session=nope'); await r2.until((v) => v.closed !== null, 3000);
  ok(r2.byType('status')[0]?.code === 'not-found', 'an unknown session ⇒ not-found, typed');
  const r3 = viewer(PORT, 'session=sess-nokey'); await r3.until((v) => v.closed !== null, 3000);
  ok(r3.byType('status')[0]?.code === 'no-key', 'a session without a browser key ⇒ no-key, typed');
  const r4 = viewer(PORT, 'session=sess-1&profile=personal'); await r4.until((v) => v.closed !== null, 4000);
  ok(gateOf(r4.byType('status').some((m) => m.code === 'launch_failed' && /would not launch/.test(m.error))) && r4.closed === 1011, 'a target whose browser cannot start ⇒ the keeper\'s own code + reason, then close 1011');
  const r5 = viewer(PORT, 'session=sess-1&profile=nope'); await r5.until((v) => v.closed !== null, 3000);
  ok(r5.byType('status')[0]?.code === 'not_attached' && r5.byType('status')[0].handles.length === 2, 'an unknown handle ⇒ not_attached listing the handles');

  // teardown: the last viewer leaving closes the upstream; the upstream dying tells the viewers
  b.ws.close(); await until(() => a.byType('viewers').some((m) => m.n === 1), 2000);
  ok(gateOf(a.byType('viewers').some((m) => m.n === 1)) && up.clients.size === 1, 'one viewer left ⇒ count 1, the upstream stays');
  a.ws.close(); await until(() => up.clients.size === 0, 3000);
  ok(up.clients.size === 0 && bridge.stats().length === 0, 'the last viewer leaving closes the upstream and forgets the relay');
  const c = viewer(PORT, 'session=sess-1');
  await c.until((v) => v.byType('status').some((m) => m.state === 'upstream-open'), 4000);
  ok(up.clients.size === 1, 'a new viewer reconnects a fresh upstream');
  for (const cl of up.clients) cl.terminate();
  await c.until((v) => v.closed !== null, 3000);
  ok(gateOf(c.byType('status').some((m) => m.state === 'upstream-closed')) && c.closed === 1001, 'the upstream dying ⇒ a typed upstream-closed status, then close 1001');
  // the session ending closes its relays with a reason
  const d = viewer(PORT, 'session=sess-1');
  await d.until((v) => v.byType('status').some((m) => m.state === 'upstream-open'), 4000);
  bridge.closeForSession('sess-1', 'the session ended');
  await d.until((v) => v.closed !== null, 3000);
  ok(gateOf(d.byType('status').some((m) => m.state === 'ended' && /session ended/.test(m.error))) && bridge.viewerCount('sess-1') === 0, 'closeForSession ⇒ every viewer told why, then closed');
  bridge.shutdown();
  await up.close();
  srv.close();
}

/** The fake agent-browser the chrome legs share (③ and ③b): the P1 suites' shape, `stream status --json` naming
 *  the fake upstream of THIS namespace (ports.json), `open` of any url (logged to opens.log — lane H reads it). */
const FAKE_AB_SOURCE = () => `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const PI = require(${JSON.stringify(path.join(repo, 'src', 'proc-identity.js'))}); // 主开发 r5980: the stand-in's daemon by its pid AND start time
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
// verify r1 ⑦ (lane browser-windows): the version is answered BEFORE any state is touched — the keeper's own version probe
// runs this program WITHOUT FAKE_AB_STATE, and a crash here printed node's "v24.12.0" on stderr, which the probe read as the
// CLI's version ⇒ every browser of this fake refused browser_cli_gone (the suite's own red, base and lane)
if (process.argv[2] === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (!st) { process.stderr.write('fake agent-browser: FAKE_AB_STATE is not set\\n'); process.exit(1); }
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (s) => !!(s && PI.aliveIdentity({ pid: s.pid, starttime: s.start }));
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
const ports = JSON.parse(fs.readFileSync(path.join(st, 'ports.json'), 'utf8'));
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = alive(s); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!alive(s)) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, start: PI.starttimeOf(c.pid) }; writeState(s); fs.appendFileSync(path.join(st, 'pids'), c.pid + ' ' + s.start + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'stream' && b === 'status') { fs.appendFileSync(path.join(st, 'stream.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, profile: process.env.AGENT_BROWSER_PROFILE || null }) + '\\n'); const port = ports[ns] || null; if (!port) { out({ success: false, data: null, error: 'fake: no stream for ' + ns }); process.exit(1); } out({ success: true, data: { connected: true, enabled: true, port, screencasting: false } }); process.exit(0); }
if (a === 'stream' && b === 'enable') { out({ success: false, data: null, error: 'Streaming is already enabled for this session' }); process.exit(1); }
if (a === 'close' && b === '--all') { const s = read(); if (s) PI.signalIdentity({ pid: s.pid, starttime: s.start }, 'SIGKILL'); try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed: 1, failed: [], sessions: [] } }); process.exit(0); }
if (a === 'set' && b === 'viewport') { out({ success: true, data: {} }); process.exit(0); } // lane S4: the live view sizes the page to its pane (\`set viewport W H\`) — the fake answers it; its frames keep their size (the view letterboxes, as before)
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`;

// ═══ ②b MULTIVIEW §4 (B-89d0): a HELPER's browser is watchable — a child relay over the fake upstream ═══
console.log('— ②b MULTIVIEW: a helper\'s browser through the real bridge (its OWN pairs, its OWN takeover key, a picture)');
{
  const upKid = await fakeUpstream(), upOwn = await fakeUpstream();
  const bk = 'bk-0000000c', kid = bk + '.1';
  const parentPairs = [`AGENT_BROWSER_SESSION=vs-${bk}`, `AGENT_BROWSER_NAMESPACE=vs-${bk}`];
  const kidPairs = [`AGENT_BROWSER_SESSION=vs-${kid}`, `AGENT_BROWSER_NAMESPACE=vs-${kid}`];
  const asked = [], inputs = [], viewersNoted = [];
  const keeper = {
    setFor: () => ({ attachments: [], children: [{ handle: kid, since: 1 }], handles: [] }), list: () => ({ profiles: [] }),
    pairsForKey: (h) => (h === kid ? kidPairs : null),
    streamPortFor: async (t) => { asked.push(t); return t.kind === 'child' ? { ok: true, port: upKid.port } : t.kind === 'ephemeral' ? { ok: true, port: upOwn.port } : { ok: false, code: 'x', error: 'x' }; },
    takeover: ({ browserKey, profileId, viewerId }) => { inputs.push({ browserKey, profileId, viewerId }); return { ok: true, state: { input: 'user', takenAt: Date.now(), takenBy: { viewerId } } }; },
    noteViewers: (bkey, pid, n) => viewersNoted.push({ bkey, pid, n }),
  };
  const activeSessions = new Map([['sess-k', { _browserKey: bk, _browserEnv: parentPairs, name: 'kids' }]]);
  const bridge = BS.create({ keeper, activeSessions, requestAuthed: () => true, log: { warn() { }, log() { } } });
  const srv = http.createServer((_q, res) => { res.statusCode = 404; res.end(); });
  srv.on('upgrade', (req, socket, head) => bridge.handleUpgrade(req, socket, head));
  const P = await freePort(); await new Promise((r) => srv.listen(P, '127.0.0.1', r));
  const vk = viewer(P, `session=sess-k&profile=${encodeURIComponent(kid)}`);
  await vk.until((v) => v.byType('status').some((m) => m.state === 'upstream-open'), 4000);
  upKid.blast(1);
  await vk.until((v) => v.frames >= 1, 3000);
  const hk = vk.byType('hello')[0];
  ok(gateOf(hk) && gateOf(hk.target) && hk.target.kind === 'child' && hk.target.handle === kid && vk.frames >= 1 && upKid.clients.size === 1 && upOwn.clients.size === 0, 'a viewer asking for the helper\'s handle gets hello kind:"child" and the HELPER\'s picture (its upstream, not the parent\'s)', JSON.stringify(hk && hk.target));
  ok(asked.length === 1 && asked[0].kind === 'child' && asked[0].ns === 'vs-' + kid && !('envPairs' in asked[0]), 'the keeper is asked for the CHILD target (ns vs-<handle>), which carries no pairs of the parent');
  const rel = bridge._relays.get('sess-k|child:' + kid);
  ok(gateOf(rel) && rel.browserKey === kid && JSON.stringify(rel.envPairs) === JSON.stringify(kidPairs), 'the relay answers under the helper\'s OWN recorded pairs, keyed on its handle (never the parent\'s pairs)', rel && JSON.stringify({ bk: rel.browserKey, pairs: rel.envPairs }));
  vk.ws.send(JSON.stringify({ type: 'takeover' }));
  await vk.until((v) => v.byType('mode-ack').length || v.byType('mode').length, 2000);
  ok(inputs.length === 1 && inputs[0].browserKey === kid && inputs[0].profileId === null, 'a takeover of the helper\'s browser asks the keeper under the HELPER\'s key (it pauses the helper — never the parent)', JSON.stringify(inputs));
  ok(verdictOf(viewersNoted.some((x) => x.bkey === kid && x.n === 1)), 'the bridge tells the keeper a live view WATCHES the helper\'s browser (so it is not released under the user)');
  const vo = viewer(P, 'session=sess-k');
  await vo.until((v) => v.byType('status').some((m) => m.state === 'upstream-open'), 4000);
  ok(vo.byType('hello')[0]?.target?.kind === 'ephemeral' && upOwn.clients.size === 1 && bridge._relays.size === 2, 'the parent\'s own browser is a SEPARATE relay beside it (two targets, two upstreams)');
  vk.ws.close(); vo.ws.close();
  await until(() => bridge._relays.size === 0, 3000);
  ok(verdictOf(viewersNoted.some((x) => x.bkey === kid && x.n === 0)), 'the last viewer leaving tells the keeper nobody watches any more');
  bridge.shutdown(); srv.close(); await upKid.close(); await upOwn.close();
}

// ═══ ③ headless chrome: the WINDOW on a worktree server ═══════════════════
// (the boot splash's SOURCE PIN of src/client.js and its text-only CONTROL — integration 2.369.192, B-b122: MOVED to the fast scripts/test-browser-live-pins.mjs — lane lg-text-legs-2, B-94d3: a leg that reads only source text runs in every lane's gate; ⑥'s behavioural negative control stays here)

console.log('— ③ the browser-live window in headless chrome (worktree server, fake claude + fake agent-browser)');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
/**
 * THE ONE CHROME LAUNCH of this suite (lane-mirror-197, 2026-09-29). The three `CONTROL (naive study 2)` legs went red once on
 * the Actions mirror (green on the gate's retry): the control leg's record ended at `chrome: "<dbus noise>"` — the one path that
 * writes it: Chrome's /json showed no page target within 120 × 250 ms. Two orders were possible and neither was named:
 *   (A) `freePort()` → [worktree copy + esbuild --minify rebuild + server boot ≤ 40 s + create + env ≤ 15 s] → Chrome binds the
 *       port it was told — the pick and the bind 20–60 s apart on a runner whose other lane picks ports the same way;
 *   (B) the same window, another process binds that port first ⇒ Chrome's DevTools server never starts on it (or a foreign
 *       server answers /json) ⇒ 30 s of nothing, whatever the CPU.
 * Plus a fixed 30 s budget on a throttled 4-vCPU box. Now Chrome PICKS ITS OWN PORT (`--remote-debugging-port=0`) and says it
 * in `DevToolsActivePort` under its user-data-dir — the port cannot be taken between pick and bind (order B is gone by
 * construction) — the wait reads that file (Chrome's own evidence) and the /json page target behind it, with a deadline scaled
 * to THIS machine (`chromeDeadline`: × the slowest Chrome start seen this run and × the leg's own rebuild time), and the answer
 * carries the start time, the port, an early exit and the stderr TAIL (the head was dbus noise).
 */
let chromeMsSeen = 0;
const chromeDeadline = (rebuildMs = 0) => Math.max(30000, 6 * chromeMsSeen, 4 * (Number(rebuildMs) || 0));
async function launchChrome({ userDataDir, args = [], deadlineMs = 30000, stdio = ['ignore', 'ignore', 'pipe'] } = {}) {
  fs.mkdirSync(userDataDir, { recursive: true });
  const apf = path.join(userDataDir, 'DevToolsActivePort');
  try { fs.unlinkSync(apf); } catch { }
  const proc = doorLaunchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=0', '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', `--user-data-dir=${userDataDir}`, ...args, 'about:blank'], { stdio, env: driverEnv({ ...process.env }, { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG, home: path.join(ROOT, 'chrome-home'), runnerNames: false }) });
  const tail = []; let tailLen = 0;
  if (proc.stderr) proc.stderr.on('data', (d) => { const s = d.toString(); tail.push(s); tailLen += s.length; while (tail.length > 1 && tailLen > 4000) tailLen -= tail.shift().length; });
  let exited = null; proc.on('exit', (code, signal) => { exited = { code, signal }; });
  const t0 = Date.now(); await waitPortFile(userDataDir, { child: proc, polls: Math.ceil(deadlineMs / 250) });
  const stderr = () => tail.join('').slice(-800);
  while (Date.now() - t0 < deadlineMs && !exited) {
    try {
      const port = Number(fs.readFileSync(apf, 'utf8').split('\n')[0]);
      if (port > 0) {
        const target = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
        if (target) { const ms = Date.now() - t0; chromeMsSeen = Math.max(chromeMsSeen, ms); return { proc, port, target, ms, exited: null, stderr }; }
      }
    } catch { }
    await sleep(100);
  }
  return { proc, port: null, target: null, ms: Date.now() - t0, exited, deadlineMs, stderr };
}
let dtachOk = false; try { execFileSync('/usr/bin/which', ['dtach'], { stdio: 'ignore' }); dtachOk = true; } catch { }
if (!CHROME) skip('no chrome/chromium on this box — the window leg needs one');
else if (!dtachOk) skip('dtach is not installed — a local session cannot be created here');
else await (async () => {
  const upA = await fakeUpstream({ fps: 4 }), upB = await fakeUpstream({ fps: 4 });
  // MULTIVIEW: the session's OWN browser and its helper's, each on its own fake upstream
  const upC = await fakeUpstream({ fps: 4 }), upD = await fakeUpstream({ fps: 4 });
  fakeHome = scratchHome('browser-live-home', fs); EXTRA_ROOTS.push(fakeHome);
  const wt = path.join(ROOT, 'wt'); const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
  const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
  // the fake claude: prints the real CLI's first two lines (a hook line + the init frame) then sleeps
  const SID = crypto.randomUUID();
  const hookLine = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID, hook_name: 'SessionStart' });
  const initLine = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID, cwd: ROOT, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  fs.writeFileSync(path.join(BIN, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hookLine}' '${initLine}';; esac\nexec sleep 600\n`, { mode: 0o755 });
  // the fake agent-browser: the P1 suites' shape + `stream status --json` naming the fake upstream of THIS namespace
  fs.writeFileSync(path.join(BIN, 'agent-browser'), FAKE_AB_SOURCE(), { mode: 0o755 });
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt);
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  const baseEnv = driverEnv({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('VIBESPACE_'))), PATH: BIN + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN, 'claude'), FAKE_AB_STATE: AB_STATE }, { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  for (const k of Object.keys(baseEnv)) if (k.startsWith('AGENT_BROWSER_')) delete baseEnv[k];
  let journal = '';
  const PORT = await freePort();   // picked right before the bind (mirror-197: a port held free across a copy + boot is a race)
  const srv = spawn('node', ['server.js'], { cwd: wt, env: { ...baseEnv, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv);
  srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
  const booted = await until(() => journal.includes('Ready.'), 40000, 100);
  if (!ok(verdictOf(booted), 'the worktree server booted', journal.slice(-800))) return;
  const j = async (method, p, body) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
  // two profiles, their fake namespaces → the two fake upstreams
  const work = (await j('POST', '/api/browser/profiles', { label: 'Work' })).json.profile;
  const pers = (await j('POST', '/api/browser/profiles', { label: 'Personal' })).json.profile;
  fs.writeFileSync(path.join(AB_STATE, 'ports.json'), JSON.stringify({ ['vs-' + work.id]: upA.port, ['vs-' + pers.id]: upB.port }));
  // a live session through the real ws create (chat mode: the fake claude's stdout is parsed)
  const wsMain = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
  await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
  wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: ROOT, cols: 80, rows: 24, reqId: 'r1', name: 'live-one' }));
  await until(() => msgs.some((m) => m.type === 'created'), 15000);
  const created = msgs.find((m) => m.type === 'created');
  if (!ok(gateOf(created) && verdictOf(created.sessionId), 'a chat session was created', journal.slice(-600))) return;
  const sessionId = created.sessionId;
  await sleep(1500);
  // MULTIVIEW (design-browser-multiview §2 A1 / §4): BEFORE the attachments, the agent's first page verb records the
  // session's OWN ephemeral browser and a helper mints a child handle and browses in ITS own — through the real agent
  // routes with the session's own token (read from its meta). The conversation's cap is raised to 6 through the real
  // route first (the default 3 would refuse the fourth, by design).
  const metaDir = path.join(wt, 'data', 'session-meta');
  const metaAll = () => { const out = []; try { for (const f of fs.readdirSync(metaDir)) { try { out.push(JSON.parse(fs.readFileSync(path.join(metaDir, f), 'utf8'))); } catch { } } } catch { } return out; };
  // the session's own meta names its webui id + its browser key + its agent token
  const meta = await (async () => { for (let i = 0; i < 40; i++) { const m = metaAll().find((x) => x.agentToken && x.browserKey && (x.webuiId === sessionId || x.id === sessionId || metaAll().length === 1)); if (m) return m; await sleep(150); } return null; })();
  const bk = (meta && meta.browserKey) || created.browserKey;
  if (!meta) console.log('    (debug) session-meta: ' + JSON.stringify(metaAll().map((m) => Object.keys(m).filter((k) => k !== 'agentToken'))).slice(0, 600));
  const TOKEN = meta && meta.agentToken;
  const aj = async (p, body) => { const res = await fetch(`http://127.0.0.1:${PORT}${p}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(body || {}) }); let json = null; try { json = await res.json(); } catch { } return { status: res.status, json }; };
  const KID1 = bk + '.1';
  fs.writeFileSync(path.join(AB_STATE, 'ports.json'), JSON.stringify({ ['vs-' + work.id]: upA.port, ['vs-' + pers.id]: upB.port, ['vs-' + bk]: upC.port, ['vs-' + KID1]: upD.port }));
  const capR = await j('POST', '/api/browser/cap', { sessionId, cap: 6 });
  ok(capR.status === 200 && capR.json.cap === 6 && capR.json.origin === 'conversation', 'MULTIVIEW D4: the conversation\'s own browser cap is raised to 6 through POST /api/browser/cap', JSON.stringify(capR.json).slice(0, 200));
  const own = TOKEN ? await aj('/api/agent/browser/resolve', { argv: ['snapshot'] }) : { status: 0, json: null };
  ok(!!TOKEN && own.status === 200 && own.json.kind === 'ephemeral', 'MULTIVIEW: the agent\'s first page verb records the session\'s OWN browser (kind ephemeral)', JSON.stringify(own.json || meta).slice(0, 300));
  const nc = TOKEN ? await aj('/api/agent/browser/new-child', {}) : { json: null };
  const kidR = TOKEN ? await aj('/api/agent/browser/resolve', { handle: KID1, argv: ['snapshot'] }) : { status: 0, json: null };
  ok(gateOf(nc.json) && nc.json.handle === KID1 && kidR.status === 200 && kidR.json.kind === 'child', 'MULTIVIEW: a helper mints its handle and browses in ITS OWN browser', JSON.stringify(kidR.json || nc.json).slice(0, 300));
  let att = await j('POST', '/api/browser/attach', { sessionId, profile: 'Work' });
  ok(att.status === 200 && verdictOf(att.json.lease), 'attached Work', JSON.stringify(att.json).slice(0, 300));
  att = await j('POST', '/api/browser/attach', { sessionId, profile: 'Personal' });
  ok(att.status === 200 && att.json.attachments.length === 2, 'attached Personal — the session holds TWO attachments');
  try { for (const l of fs.readFileSync(path.join(AB_STATE, 'pids'), 'utf8').trim().split('\n')) { const [pid, start] = l.split(' '); if (Number(pid)) { holdRecorded(pid, start, 'the fake driver\'s daemon'); procs.add({ kill: () => endId({ pid: Number(pid), starttime: start }, 'SIGKILL') }); } } } catch { } // the stand-in's «pid start» lines (主开发 r5980)
  // lane L r5 F1 (b) — THE KEEPER'S FRAME: the server runs from the worktree (its checkout); every daemon its keeper
  // launched (the fake `open`'s detached child, which keeps the cwd it was started in — as the real daemon does) runs
  // in the runtime's private directory, never the checkout (r4: the server's WorkingDirectory, so a relative
  // `pdf ./data/bin/vibespace-hook.mjs` landed in the checkout)
  {
    let dpids = []; try { dpids = fs.readFileSync(path.join(AB_STATE, 'pids'), 'utf8').trim().split('\n').map((l) => Number(l.split(' ')[0])).filter(Boolean); } catch { }
    const cwds = dpids.map((pid) => { try { return fs.readlinkSync(`/proc/${pid}/cwd`); } catch { return null; } });
    const wtReal = fs.realpathSync(wt);
    // B-1279 (fence read wf_627adabf-df7, should): the folder is the HUB's own — under the temp folder the hub was handed (the run's own,
    // TMPDIR: RUN_TMP), never the one this suite's process computes under its own temp folder
    const hubRun = (() => { const b = path.basename(String((F.runDir() || {}).dir || '')); try { return b ? fs.realpathSync(path.join(baseEnv.TMPDIR || os.tmpdir(), b)) : null; } catch { return null; } })();
    ok(dpids.length >= 1 && verdictOf(cwds.every((c) => c && c === hubRun && c !== wtReal && !c.startsWith(wtReal + '/') && !wtReal.startsWith(c + '/'))), `lane L r5 F1(b): the worktree server's KEEPER launched ${dpids.length} daemon(s), each running in the private directory (${[...new Set(cwds)].join(', ')}) — never its checkout ${wtReal}`, JSON.stringify({ dpids, cwds }));
  }
  await j('POST', '/api/browser/pin', { sessionId, profile: 'Work' });
  // pin Work ⇒ the default; the strip shows both

  // headless chrome (its port its own, its readiness its own file — launchChrome)
  const ch = await launchChrome({ userDataDir: path.join(ROOT, 'chrome'), args: ['--window-size=1280,900'] });
  const chrome = ch.proc; procs.add(chrome);
  const target = ch.target;
  if (!ok(!!target, `chrome exposed a CDP page target (DevToolsActivePort ${ch.port}, ${ch.ms} ms)`, JSON.stringify({ ms: ch.ms, exited: ch.exited, stderr: ch.stderr() }))) return;
  const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => cdp.on('open', r));
  let seq = 0; const pend = new Map();
  cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result?.result?.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); // §47: the first-run wizard would cover the chrome on an empty runner
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  const ready = await until(() => false, 0) || await (async () => { for (let i = 0; i < 120; i++) { try { if (await evaluate('!!(window.app && window.app.wm && window.app.sidebar)')) return true; } catch { } await sleep(250); } return false; })();
  if (!ok(verdictOf(ready), 'the app booted in headless chrome')) return;
  await evaluate('window.app.ready');
  await evaluate('window.app.refreshBrowserProfiles()');
  const opened = await evaluate(`(() => { const w = window.app.openBrowserLive({ sessionId: ${JSON.stringify(sessionId)} }); return !!(w && w._browserLive); })()`);
  ok(verdictOf(opened), 'app.openBrowserLive({sessionId}) opens a browser-live window');
  const q = (js) => evaluate(`(() => { const w = [...window.app.wm.windows.values()].find((x) => x.type === 'browser-live'); const L = w && w._browserLive; ${js} })()`);
  const drawn = await (async () => { for (let i = 0; i < 60; i++) { if (await q('return !!(L && L.state().frames >= 1 && L.img().naturalWidth === 1280)')) return true; await sleep(200); } return false; })();
  ok(verdictOf(drawn), 'frames are DRAWN (the <img> decoded the 1280×720 JPEG through the cookie-authed bridge)');
  const st = await q('return L.state()');
  ok(gateOf(st.target) && st.target.profileId === work.id && st.target.chosen === 'default' && st.mode === 'watch', 'the pane shows the DEFAULT (pinned) attachment, Watch mode', JSON.stringify(st).slice(0, 300));
  // lane browser-x-in-window: THE SCREENCAST LEG UNCHANGED — this suite's fake driver (≤ 0.38.1) keeps the driver road, so the
  // picture is the page's frames: no X view mounted, the screencast canvas shown, the badge's tooltip says which picture
  const px = await q("return { x: L.x(), canvas: L.el().querySelector('.browser-live-canvas').style.display, xHost: L.el().querySelector('.browser-live-xpicture').style.display };");
  ok(gateOf(px) && gateOf(px.x) && gateOf(px.x.source) && px.x.source.source === 'screencast' && !px.x.mounted && px.x.wid === null && px.canvas !== 'none' && px.xHost === 'none' && verdictOf(/the page's picture/.test(px.x.badgeTitle || '')), `the SCREENCAST stays this browser's picture (${px && px.x && px.x.source && px.x.source.why}): no X view, the canvas shown, the badge says "${px && px.x && px.x.words}"`, JSON.stringify(px));
  ok(st.url === 'https://example.com/first' && st.tabs.length === 1 && st.tabs[0].tabId === 't1', 'the URL line and the tab list are filled from the stream');
  ok(verdictOf(await q("return L.el().querySelector('.browser-live-url').textContent.includes('example.com/first') && L.el().querySelectorAll('.browser-live-tab').length === 1")), 'the URL pane and the tabs pane render them (text, escaped)');
  // MULTIVIEW §2 A1: the strip lists EVERY browser of the session — two attachments, its own, its helper's
  const stripOk = await (async () => { for (let i = 0; i < 40; i++) { if (await q("return L.el().querySelectorAll('.browser-live-strip-tab').length === 4")) return true; await sleep(150); } return false; })();
  const stripRows = await q("return [...L.el().querySelectorAll('.browser-live-strip-tab')].map((b) => ({ ref: b.dataset.ref, kind: b.dataset.kind, text: b.textContent.trim(), active: b.classList.contains('active') }))");
  ok(gateOf(stripOk) && stripRows.map((r) => r.kind).join() === 'attachment,attachment,ephemeral,child' && gateOf(stripRows[0].active) && gateOf(stripRows[0].text.startsWith('Work')) && gateOf(/^Temp browser/.test(stripRows[2].text)) && gateOf(/Helper 1/.test(stripRows[3].text)) && stripRows[3].ref === KID1, 'MULTIVIEW: the strip shows FOUR tabs — Work (in use, active), Personal, this conversation\'s own browser ("Temp browser" — lane S2: THE fact\'s name, the pin being attached), Helper 1 (no witness from a fake claude ⇒ numbered)', JSON.stringify(stripRows));
  ok(verdictOf(await q("return /\\d\\/6/.test(L.el().querySelector('.browser-live-strip-cap').textContent)")), 'MULTIVIEW D4: the own/cap chip reads N/6 (the conversation\'s raised cap)');
  const title = await q('return w.element.querySelector(".window-title")?.textContent || w.title || ""');
  ok(verdictOf(/Work/.test(title)), `the title names the profile of the pane you are looking at (${JSON.stringify(title).slice(0, 60)})`);
  ok(verdictOf(await q("return getComputedStyle(L.el().querySelector('.browser-live-canvas')).zoom !== undefined")), 'the picture container carries the counter-zoom rule (zoom is a live CSS property)');
  // DPI pointer helper: at ui-scale 1 and 0.8, the image centre maps to the PAGE's centre. The fixture's frame is the
  // real 0.32.0 capture — a 1280×577 JPEG under a 1280×720 metadata claim (lane J: the page is 1280×577; the fake
  // upstream has no CDP to read, so the view maps by the picture 1:1) ⇒ (640, 289), never the claim's (640, 360)
  for (const scale of [1, 0.8]) {
    const r = await q(`document.documentElement.style.setProperty('--ui-scale', '${scale}'); document.body.style.zoom = '${scale}'; const img = L.img(); const rect = img.getBoundingClientRect(); const d = L.drawn(); const p = L.pointerAt({ clientX: d.left + d.width / 2, clientY: d.top + d.height / 2 }); document.body.style.zoom = ''; document.documentElement.style.removeProperty('--ui-scale'); return { p, w: rect.width, g: L.geometry() };`); // lane J r2: the DRAWN picture's centre (top-aligned — no longer the element's centre)
    ok(gateOf(r.p) && r.p.x === 640 && r.p.y === 289 && r.g.source === 'picture', `ui-scale ${scale}: the picture's centre maps to the page's centre (640,289) — the picture's 1280×577, not the metadata's 1280×720 (rect width ${Math.round(r.w)}, geometry ${r.g && r.g.source})`, JSON.stringify(r));
  }
  // a second viewer (a second window in the same page) ⇒ viewer count 2 — opened the way a layout REPLAY / another client's
  // window is (an explicit syncId): a MANUAL open now goes to the session's existing view (naive study 2, finding 2)
  await evaluate(`window.app.openBrowserLive({ sessionId: ${JSON.stringify(sessionId)}, profileId: ${JSON.stringify(work.id)}, syncId: 'win-blive-second-viewer' })`);
  const two = await (async () => { for (let i = 0; i < 40; i++) { if (await q('return L.state().viewers === 2')) return true; await sleep(200); } return false; })();
  ok(gateOf(two) && upA.clients.size === 1, 'a second window on the same target is a second VIEWER on the ONE upstream connection (viewers = 2)');
  // switch the strip to Personal ⇒ reconnects to the other profile's port
  await q("L.el().querySelectorAll('.browser-live-strip-tab')[1].click(); return true;");
  const switched = await (async () => { for (let i = 0; i < 60; i++) { if (await q(`return L.state().target && L.state().target.profileId === ${JSON.stringify(pers.id)} && L.state().frames >= 1`)) return true; await sleep(200); } return false; })();
  ok(gateOf(switched) && upB.clients.size === 1, 'clicking the strip\'s other tab reconnects the SAME window to the other profile\'s stream');
  // MULTIVIEW: the helper's tab shows the HELPER's picture (its own upstream), then back to Personal
  await q(`[...L.el().querySelectorAll('.browser-live-strip-tab')].find((b) => b.dataset.ref === ${JSON.stringify(KID1)}).click(); return true;`);
  const onKid = await (async () => { for (let i = 0; i < 60; i++) { if (await q(`return L.state().target && L.state().target.kind === 'child' && L.state().target.handle === ${JSON.stringify(KID1)} && L.state().frames >= 1`)) return true; await sleep(200); } return false; })();
  ok(gateOf(onKid) && upD.clients.size === 1, 'MULTIVIEW §4: clicking Helper 1 shows the HELPER\'s picture — its own upstream (a helper\'s browser is watchable)');
  await q(`[...L.el().querySelectorAll('.browser-live-strip-tab')].find((b) => b.dataset.profileId === ${JSON.stringify(pers.id)}).click(); return true;`);
  await (async () => { for (let i = 0; i < 60; i++) { if (await q(`return L.state().target && L.state().target.profileId === ${JSON.stringify(pers.id)} && L.state().connected`)) return; await sleep(200); } })();
  // MULTIVIEW §2 (a): a NEW browser mid-TAKEOVER is a new tab at the tail — never a switch of the pane you drive
  await q("L.send({ type: 'takeover' }); return true;");
  const taking = await (async () => { for (let i = 0; i < 40; i++) { if (await q('return L.state().mode === "takeover" && L.state().mine')) return true; await sleep(150); } return false; })();
  ok(verdictOf(taking), 'MULTIVIEW: the user takes over Personal in this window');
  await q('window.__vsWs0 = L.ws(); return true;');
  const nc2 = await aj('/api/agent/browser/new-child', {});
  let kid2 = await aj('/api/agent/browser/resolve', { handle: nc2.json && nc2.json.handle, argv: ['snapshot'] });
  if (kid2.status === 409 && kid2.json && kid2.json.code === 'profile_changed') kid2 = await aj('/api/agent/browser/resolve', { handle: nc2.json && nc2.json.handle, argv: ['snapshot'] }); // the user's attaches moved the set: told once
  ok(gateOf(nc2.json) && nc2.json.handle === bk + '.2' && kid2.status === 200 && kid2.json.kind === 'child', 'MULTIVIEW: meanwhile a SECOND helper starts its own browser', JSON.stringify(kid2.json).slice(0, 200));
  const grew = await (async () => { for (let i = 0; i < 50; i++) { if (await q("return L.el().querySelectorAll('.browser-live-strip-tab').length === 5")) return true; await sleep(150); } return false; })();
  const after = await q(`return { refs: [...L.el().querySelectorAll('.browser-live-strip-tab')].map((b) => b.dataset.ref), target: L.state().target && L.state().target.profileId, mode: L.state().mode, mine: L.state().mine, sameWs: L.ws() === window.__vsWs0, active: L.el().querySelector('.browser-live-strip-tab.active')?.dataset.ref }`);
  ok(gateOf(grew) && after.refs[4] === bk + '.2' && after.target === pers.id && after.active === pers.id && after.mode === 'takeover' && gateOf(after.mine) && verdictOf(after.sameWs), 'MULTIVIEW: the new helper\'s browser is a NEW TAB AT THE TAIL — the pane you drive stays Personal, still yours, on the SAME socket (never switched, never reconnected)', JSON.stringify(after));
  await q("L.send({ type: 'handback' }); return true;");
  await (async () => { for (let i = 0; i < 40; i++) { if (await q('return L.state().mode === "watch"')) return; await sleep(150); } })();
  // lane P verify (finding 1, 2026-09-26): a click on a HOLLOW attachment tab never starts its browser — P2's "viewing a
  // held lease starts it" launched a Chromium nobody asked for. Stop Personal (its row turns hollow), watch Work, click
  // Personal: no `open` reaches the binary, the keeper never asks its stream port, the view reads Released; the next
  // command on it (an attach) starts it and the view picks it up by itself.
  {
    const pidsNow = () => { try { return fs.readFileSync(path.join(AB_STATE, 'pids'), 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } };
    const streamAsks = () => { try { return fs.readFileSync(path.join(AB_STATE, 'stream.log'), 'utf8').trim().split('\n').filter((l) => l.includes('"vs-' + pers.id + '"')).length; } catch { return 0; } };
    await q(`[...L.el().querySelectorAll('.browser-live-strip-tab')].find((b) => b.dataset.profileId === ${JSON.stringify(work.id)}).click(); return true;`);
    await (async () => { for (let i = 0; i < 60; i++) { if (await q(`return L.state().target && L.state().target.profileId === ${JSON.stringify(work.id)} && L.state().connected`)) return; await sleep(200); } })();
    const stopB = await boundedStop(j('POST', `/api/browser/profiles/${pers.id}/stop`), `the hub's stop of ${pers.id}`), stopR = stopB.ok ? stopB.value : { status: null, late: !!stopB.late, error: stopB.error || null };   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
    const hollow = await (async () => { for (let i = 0; i < 50; i++) { const v = await q(`const b = [...L.el().querySelectorAll('.browser-live-strip-tab')].find((x) => x.dataset.profileId === ${JSON.stringify(pers.id)}); return b ? { released: b.classList.contains('state-released'), title: b.title } : null;`); if (v && v.released) return v; await sleep(150); } return null; })();
    ok(stopR.status === 200 && gateOf(hollow) && verdictOf(/Released — the next command starts it again/.test(hollow.title)), 'lane P verify: Personal stopped ⇒ its tab is HOLLOW ("Released — the next command starts it again")', JSON.stringify({ stop: stopR.status, hollow }));
    const p0 = pidsNow(), s0 = streamAsks();
    await q(`[...L.el().querySelectorAll('.browser-live-strip-tab')].find((b) => b.dataset.profileId === ${JSON.stringify(pers.id)}).click(); return true;`);
    const rel = await (async () => { for (let i = 0; i < 50; i++) { const v = await q('const s = L.state(); return { released: s.released, status: s.statusText, profileId: s.target && s.target.profileId };'); if (v && v.released) return v; await sleep(150); } return null; })();
    await sleep(600);
    ok(gateOf(rel) && gateOf(rel.released) && gateOf(/Released — the next command starts it again/.test(rel.status || '')) && pidsNow() === p0 && streamAsks() === s0, 'lane P verify: a CLICK on the hollow attachment tab starts nothing — no `open` reached the binary, no stream port was asked for it, the view reads Released', JSON.stringify({ rel, opens: pidsNow() - p0, asks: streamAsks() - s0 }));
    const re = await j('POST', '/api/browser/attach', { sessionId, profile: 'Personal' });
    try { for (const l of fs.readFileSync(path.join(AB_STATE, 'pids'), 'utf8').trim().split('\n')) { const [pid, start] = l.split(' '); if (Number(pid)) { holdRecorded(pid, start, 'the fake driver\'s daemon'); procs.add({ kill: () => endId({ pid: Number(pid), starttime: start }, 'SIGKILL') }); } } } catch { } // the stand-in's «pid start» lines (主开发 r5980)
    const picked = await (async () => { for (let i = 0; i < 60; i++) { if (await q(`return !L.state().released && L.state().target && L.state().target.profileId === ${JSON.stringify(pers.id)} && L.state().connected`)) return true; await sleep(200); } return false; })();
    ok(re.status === 200 && pidsNow() === p0 + 1 && verdictOf(picked), 'lane P verify: the next command on it (an attach) starts it — ONE open — and the view picks it up by itself', JSON.stringify({ attach: re.status, opens: pidsNow() - p0 }));
  }
  const streamLog = fs.readFileSync(path.join(AB_STATE, 'stream.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  ok(gateOf(streamLog.every((l) => l.session === 'vs-' + created.browserKey || l.session === null || /^vs-bk-/.test(l.session))) && verdictOf(streamLog.some((l) => l.ns === 'vs-' + pers.id)), 'the port was asked under the lease\'s session name in each profile\'s namespace');
  // openSpec replay: the window's spec names the action and the target
  const spec = await q('return w._openSpec || w.openSpec || null');
  ok(gateOf(spec) && spec.action === 'openBrowserLive' && spec.sessionId === sessionId, 'the window carries openSpec {action: openBrowserLive, sessionId} for layout replay', JSON.stringify(spec));
  // 375×667: a PHONE load (metrics set BEFORE the page boots — the window
  // manager lays windows out at boot, an emulation change after the fact
  // re-lays out nothing): the window opens full-screen, the strip fits the
  // viewport and the picture is still drawn
  await send('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/?m=1` });
  const readyM = await (async () => { for (let i = 0; i < 120; i++) { try { if (await evaluate('(async () => { if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]); })()')) return true; } catch { } await sleep(250); } return false; })();
  if (ok(verdictOf(readyM), 'the app booted at 375×667')) {
    await evaluate('window.app.refreshBrowserProfiles()');
    await evaluate(`(() => { const w = window.app.openBrowserLive({ sessionId: ${JSON.stringify(sessionId)} }); return !!(w && w._browserLive); })()`);
    const drawnM = await (async () => { for (let i = 0; i < 60; i++) { if (await q('return !!(L && L.state().frames >= 1 && L.img().getBoundingClientRect().width > 0)')) return true; await sleep(200); } return false; })();
    ok(verdictOf(drawnM), 'at 375×667 the picture is drawn');
    const phoneStrip = await (async () => { for (let i = 0; i < 40; i++) { const v = await q("const s = L.el().querySelector('.browser-live-strip'); const r = s && s.getBoundingClientRect(); const tabs = [...L.el().querySelectorAll('.browser-live-strip-tab')]; const shown = tabs.filter((b) => b.style.display !== 'none'); const more = L.el().querySelector('.browser-live-strip-more'); return { ok: !!r && r.width > 0 && r.right <= 375.5 && tabs.length === 5 && shown.every((b) => b.getBoundingClientRect().right <= r.right + 0.5), shown: shown.length, folded: L.state().stripFolded.length, more: more && more.style.display !== 'none' ? more.textContent : null, current: L.state().currentRef, shownRefs: shown.map((b) => b.dataset.ref) };"); if (v && v.ok && v.folded > 0) return v; await sleep(150); } return null; })();
    ok(gateOf(phoneStrip) && phoneStrip.folded > 0 && phoneStrip.more === '▾+' + phoneStrip.folded && verdictOf(phoneStrip.shownRefs.includes(phoneStrip.current)), 'at 375×667 the five-tab strip FOLDS into ▾+N inside the viewport — the tab you look at stays', JSON.stringify(phoneStrip));
    ok(verdictOf(await q("const bar = L.el().querySelector('.browser-live-bar'); return bar.getBoundingClientRect().right <= 375.5")), 'at 375×667 the bar does not overflow the viewport');
  }
  holdNow();   // B-1279: before the leg's own stops
  try { cdp.close(); } catch { }
  try { chrome.kill('SIGKILL'); } catch { }
  for (const id of [work.id, pers.id]) { const sb = await boundedStop(j('POST', `/api/browser/profiles/${id}/stop`), `the hub's stop of ${id}`); if (sb.ok && sb.value.status !== 200) sayOnce(`the hub's stop of ${id} answered ${sb.value.status} — the identity end follows`); }   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
  try { wsMain.close(); } catch { }
  await upA.close(); await upB.close(); await upC.close(); await upD.close();
  srv.kill('SIGKILL');
})().catch((e) => ok(false, 'the window leg threw', e && (e.stack || e.message)));

// ═══ ③b LANE H: the ephemeral browser shows itself ════════════════════════
/**
 * ONE worktree server + ONE headless chrome page, a chat session with no attachment, the agent's first
 * `vibespace-browser open` — and what the page shows within 5 s. `mutate` patches the WORKTREE's keeper
 * copy (a scratch checkout, never this one) so its holder rows drop the ephemeral: the negative control.
 * Returns the observations; asserts nothing itself (the caller judges both runs).
 */
async function ephemeralLeg({ tag, mutate = false, clientPrefix = false, away = false }) {
  // an ASYNC predicate (a CDP evaluate) — `until` would take the pending promise itself for a yes
  const untilA = async (pred, ms, every = 100) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pred()) return true; await sleep(every); } return !!(await pred()); };
  const obs = { tag };
  const R2 = path.join(ROOT, 'eph-' + tag); fs.mkdirSync(R2, { recursive: true });
  const home = scratchHome('browser-live-eph-' + tag + '-home', fs); extraHomes.push(home); EXTRA_ROOTS.push(home);
  const wt2 = path.join(R2, 'wt'), BIN2 = path.join(R2, 'bin'), AB2 = path.join(R2, 'ab-state');
  fs.mkdirSync(BIN2, { recursive: true }); fs.mkdirSync(AB2, { recursive: true });
  const up = await fakeUpstream({ fps: 4 });
  // a random id like the suite's other legs (③ / ④): this server runs under its own scratch HOME and nothing here writes
  // a transcript, so it is not a fixture CARRIER (test-fixture-isolation (c): a suite that mints the fixture family must be a transcript
  // writer with its own ~/.claude census — lane H's first cut minted one here and that census went red, 2.369.180)
  const SID2 = crypto.randomUUID();
  const hook2 = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID2, hook_name: 'SessionStart' });
  const init2 = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID2, cwd: R2, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  // the fake claude: the real CLI's first two lines, its ENV to a file (the suite runs the agent's CLI with it),
  // then every emit-<pid>-* file the suite writes is printed as the CLI's own stdout (a tool card, its result)
  // (a probe — `--version` — answers and exits; a session lives at most 600 s like ③'s `exec sleep 600`: never a loop that outlives the suite)
  fs.writeFileSync(path.join(BIN2, 'claude'), `#!/bin/sh\ncase " $* " in *" --version "*) echo '2.1.281 (Claude Code)'; exit 0;; esac\ncase " $* " in *" --output-format "*) sleep 1; printf '%s\\n%s\\n' '${hook2}' '${init2}';; esac\n${envWriteLine('$FAKE_AB_STATE', 'claude-env-$$')}\ni=0; while [ $i -lt 3000 ]; do for f in "$FAKE_AB_STATE"/emit-$$-*; do [ -f "$f" ] || continue; cat "$f"; rm -f "$f"; done; sleep 0.2; i=$((i+1)); done\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(BIN2, 'agent-browser'), FAKE_AB_SOURCE(), { mode: 0o755 });
  fs.writeFileSync(path.join(AB2, 'ports.json'), '{}');
  execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt2, 'HEAD'], { stdio: 'ignore' }); worktrees.add(wt2);
  for (const f of ['src', 'public', 'server.js', 'package.json']) { execFileSync('rm', ['-rf', path.join(wt2, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt2, f)]); }
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt2, 'node_modules'));
  if (mutate) {
    const kf = path.join(wt2, 'src/server/browser-keeper.js');
    const src = fs.readFileSync(kf, 'utf8');
    const mut = src.replace('const holders = (leases) => B.holderRows({ leases, profiles: reg.profiles, browsers: reg.browsers, view: leaseView });', 'const holders = (leases) => B.holderRows({ leases, profiles: reg.profiles, browsers: reg.browsers, view: leaseView }).filter((r) => !r.ephemeral);');
    obs.mutated = mut !== src;
    fs.writeFileSync(kf, mut);
  }
  if (clientPrefix) {
    // naive study 2 CONTROL: the PRE-FIX client in this leg's OWN scratch worktree (never the checkout, §51) — a manual open
    // creates a window every time (finding 2) and a stopped browser's view keeps the driving badge (finding 3); bundle rebuilt here
    const cf = path.join(wt2, 'src/lib/browser-live-window.js');
    const csrc = fs.readFileSync(cf, 'utf8');
    const cmut = csrc.replace('  const plan = liveViewPlan({ views, sessionId, profileId, syncId: syncId || null });', "  const plan = { act: 'create', syncId: syncId || null };").replace("        if (m.state === 'error' && m.code === 'browser_stopped') {", '        if (false) {');
    obs.clientMutated = cmut !== csrc && (cmut.match(/if \(false\) \{/g) || []).length >= 1 && cmut.includes("const plan = { act: 'create'");
    fs.writeFileSync(cf, cmut);
    // the rebuild's own evidence: exit 0 AND a bundle written after the mutation — and its wall time, which scales the
    // deadline of the Chrome start that follows it (mirror-197)
    const tb = Date.now(); const bundle = path.join(wt2, 'public/bundle.js'); const sizeBefore = (() => { try { return fs.statSync(bundle).size; } catch { return -1; } })();
    try { execFileSync(path.join(wt2, 'node_modules/.bin/esbuild'), ['src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify'], { cwd: wt2, stdio: 'ignore', timeout: 120000 }); obs.rebuilt = fs.statSync(bundle).mtimeMs >= tb - 1000; } catch (e) { obs.rebuilt = false; obs.rebuildErr = String(e && e.message).slice(0, 300); }
    obs.rebuildMs = Date.now() - tb; obs.bundleBytes = [sizeBefore, (() => { try { return fs.statSync(bundle).size; } catch { return -1; } })()];
  }
  const env2 = driverEnv({ ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('VIBESPACE_'))), PATH: BIN2 + ':' + (process.env.PATH || ''), CLAUDE_CMD: path.join(BIN2, 'claude'), FAKE_AB_STATE: AB2 }, { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
  for (const k of Object.keys(env2)) if (k.startsWith('AGENT_BROWSER_')) delete env2[k];
  let journal2 = '';
  const PORT2 = await freePort();   // picked right before the bind — after the copy and the rebuild (mirror-197)
  const srv2 = spawn('node', ['server.js'], { cwd: wt2, env: { ...env2, ...VNC_ENV, PORT: String(PORT2), HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  procs.add(srv2);
  srv2.stdout.on('data', (d) => { journal2 += d; }); srv2.stderr.on('data', (d) => { journal2 += d; });
  let chrome2 = null, cdp2 = null, wsMain2 = null;
  try {
    obs.booted = await until(() => journal2.includes('Ready.'), 40000, 100);
    if (!obs.booted) { obs.journal = journal2.slice(-800); return obs; }
    wsMain2 = new WebSocket(`ws://127.0.0.1:${PORT2}/ws`);
    const msgs2 = []; wsMain2.on('message', (d) => { try { msgs2.push(JSON.parse(d)); } catch { } });
    await new Promise((r, e) => { wsMain2.on('open', r); wsMain2.on('error', e); });
    wsMain2.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: R2, cols: 80, rows: 24, reqId: 'e1', name: 'eph-one' }));
    await until(() => msgs2.some((m) => m.type === 'created'), 15000);
    const created2 = msgs2.find((m) => m.type === 'created');
    obs.created = !!(created2 && created2.sessionId);
    if (!obs.created) { obs.journal = journal2.slice(-800); return obs; }
    const sid = created2.sessionId;
    obs.sessionId = sid;
    // the agent's environment, off the fake claude (its AGENT_BROWSER_SESSION names this conversation's browser key)
    // 主开发 r13186 (pick 4's box row 3300, the same stand-in): the file that holds THIS conversation's own id and names — the old
    // take read the first file holding two names, so a half-written one (VIBESPACE_API may come last in env's order) or a file
    // mid-read could be taken. The stand-in writes whole (a temporary name, then a rename). A file without them is said.
    const ownLook = () => ownEnvLook(AB2, sid, { match: (f) => f.startsWith('claude-env-'), names: [...OWN_NAMES, 'AGENT_BROWSER_SESSION'], also: (e) => (/^vs-bk-/.test(e.AGENT_BROWSER_SESSION) ? null : 'its AGENT_BROWSER_SESSION not a browser key (vs-bk-…)') });
    await until(() => ownLook().file !== null, 15000, 100);
    const look = ownLook();
    let agentEnv = look.env, claudePid = look.file ? look.file.slice('claude-env-'.length) : null;
    obs.agentEnv = !!agentEnv;
    if (!agentEnv) { obs.envSaid = lookWords(look); obs.journal = journal2.slice(-800); return obs; }
    const bk = agentEnv.AGENT_BROWSER_SESSION.slice(3);
    obs.browserKey = bk;
    fs.writeFileSync(path.join(AB2, 'ports.json'), JSON.stringify({ ['vs-' + bk]: up.port }));
    // headless chrome on the app, the chat window open on the desktop you are looking at — its own port, its own readiness
    // file, a deadline scaled to this machine's measured times (mirror-197)
    const ch2 = await launchChrome({ userDataDir: path.join(R2, 'chrome'), args: ['--window-size=1280,900'], deadlineMs: chromeDeadline(obs.rebuildMs) });
    chrome2 = ch2.proc; procs.add(chrome2);
    obs.chromeMs = ch2.ms; obs.cdpPort = ch2.port;
    const target = ch2.target;
    if (!target) { obs.chrome = { deadlineMs: ch2.deadlineMs, exited: ch2.exited, stderrTail: ch2.stderr() }; return obs; }
    cdp2 = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r) => cdp2.on('open', r));
    let seq2 = 0; const pend2 = new Map();
    cdp2.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend2.has(m.id)) { pend2.get(m.id)(m); pend2.delete(m.id); } });
    const send2 = (method, params = {}) => new Promise((r) => { const id = ++seq2; pend2.set(id, r); cdp2.send(JSON.stringify({ id, method, params })); });
    const ev2 = async (expr) => { const r = await send2('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result?.result?.value; };
    await send2('Page.enable'); await send2('Runtime.enable');
    await send2('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await send2('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await send2('Page.navigate', { url: `http://127.0.0.1:${PORT2}/` });
    obs.appBooted = await (async () => { for (let i = 0; i < 120; i++) { try { if (await ev2('(async () => { if (!window.app || !window.app.ready) return false; return await Promise.race([window.app.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 100))]); })()')) return true; } catch { } await sleep(250); } return false; })();
    if (!obs.appBooted) return obs;
    await ev2('window.app.refreshBrowserProfiles()');
    // the page records every toast it shows (the auto-bind is SILENT: no Undo toast)
    await ev2(`(() => { window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && /toast/.test(n.className || '')) window.__toasts.push(n.textContent || ''); }).observe(document.body, { childList: true, subtree: true }); return true; })()`);
    await ev2(`window.app.attachSession(${JSON.stringify(sid)}, 'eph-one', ${JSON.stringify(R2)}, { mode: 'chat', backend: 'claude' })`);
    const W = (js) => ev2(`(() => { const app = window.app, wm = app.wm; const byType = (t) => [...wm.windows.values()].filter((w) => w.type === t); const chat = () => byType('chat')[0] || null; const live = () => byType('browser-live')[0] || null; ${js} })()`);
    obs.chatUp = await untilA(() => W(`const c = chat(); return !!(c && app.sessions.get(c.id) && app.sessions.get(c.id).sessionId === ${JSON.stringify(sid)});`), 15000, 150);
    if (!obs.chatUp) return obs;
    obs.chatId = await W('return chat().id;');
    obs.liveBefore = await W('return byType("browser-live").length;');
    // lane agent-window-no-pop (inc-mvhebl4n-rkvr): `away` — the person works in ANOTHER window of this desk (the chat SHOWS,
    // not minimized, not active) when the agent's browser starts: nothing may open or move; the chat gets the badge
    if (away) {
      obs.away = await W("const pw = app.wm.createWindow({ title: 'away', type: 'probe' }); window.__awayWin = pw.id; app.wm.focusWindow(pw.id); const c = chat(); return app.wm.activeWindowId === pw.id && !c.isMinimized && !c._hiddenByDesktop;");
      obs.chatBox0 = await W('const r = chat().content.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(",");'); // the chat's PANE (a split keeps the frame, halves the pane)
    }
    // the agent's tool call starts (the card the Browser actions row rides), then the agent runs the SHIPPED CLI
    const emit = (lines) => { const f = path.join(AB2, `emit-${claudePid}-${Date.now()}-${Math.random().toString(16).slice(2)}`); fs.writeFileSync(f + '.part', lines.map((l) => JSON.stringify(l)).join('\n') + '\n'); fs.renameSync(f + '.part', f); };
    const URL1 = 'https://example.com/lane-h-' + tag;
    emit([{ type: 'assistant', message: { id: 'msg_laneh_' + tag, type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_laneh_' + tag, name: 'Bash', input: { command: 'vibespace-browser open ' + URL1, description: 'Open the page' } }], stop_reason: 'tool_use', stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }, parent_tool_use_id: null, session_id: SID2, uuid: crypto.randomUUID() }]);
    await sleep(700);
    const t0 = Date.now();
    const cliRun = await new Promise((resolve) => { const { execFile } = require('child_process'); productTmp("the hub's agent env (its TMPDIR, read back)", (agentEnv || {}).TMPDIR); envNamesLeg('hub agent CLI (ephemeral legs)', `open (${tag})`, driverEnv(agentEnv, { roots: [ROOT] }), driverEnv(agentEnv, { roots: [ROOT], tmp: RUN_TMP })); execFile(process.execPath, [path.join(wt2, 'data/bin/vibespace-browser'), 'open', URL1], { env: driverEnv(agentEnv, { roots: [ROOT], tmp: RUN_TMP }), cwd: R2, encoding: 'utf8', timeout: 30000 }, (err, stdout, stderr) => resolve({ status: err ? (typeof err.code === 'number' ? err.code : null) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') })); });
    obs.cli = { status: cliRun.status, stderr: cliRun.stderr.slice(0, 600) };
    // the stream server mirrors the command the daemon ran (the captured shapes), frames keep flowing (fps 4)
    const cmdId = 'r' + Date.now();
    up.send({ type: 'command', id: cmdId, action: 'navigate', params: { action: 'navigate', url: URL1 }, timestamp: Date.now() });
    await sleep(80);
    up.send({ type: 'result', id: cmdId, action: 'navigate', success: false, data: { url: URL1 }, duration_ms: 40, timestamp: Date.now() });
    up.send({ type: 'url', url: URL1, timestamp: Date.now() });
    // within 5 s of the CLI starting: the live view, born in the chat's chain
    obs.bound = await untilA(() => W(`const l = live(); return !!(l && l._tabChain && l._tabChain.layout === 'split');`), Math.max(500, 5000 - (Date.now() - t0)), 100);
    obs.boundMs = Date.now() - t0;
    if (away) {
      obs.liveAtWait = await W('return byType("browser-live").length;');
      obs.awayAfter = await W(`const c = chat(); const r = c.content.getBoundingClientRect(); const it = document.querySelector('.taskbar-item[data-win-id="' + c.id + '"]'); return { active: app.wm.activeWindowId === window.__awayWin, box: [r.left, r.top, r.width, r.height].map(Math.round).join(','), arrived: c.element.classList.contains('window-arrived'), itemArrived: !!(it && it.classList.contains('arrived')) };`);
    }
    if (obs.bound) {
      obs.chain = await W(`const l = live(), c = chat(); const ch = c._tabChain; return { same: l._tabChain === ch, host: ch.tabs[0], pair: ch.split && ch.split.pair, liveId: l.id, syncId: l.id, target: l._browserLive.state().target, spec: l._openSpec || null };`);
      obs.frames = await untilA(() => W('const l = live(); return !!(l && l._browserLive.state().frames >= 1 && l._browserLive.img().naturalWidth === 1280);'), 10000, 150);
    }
    // naive study 2 (finding 2): the user opens the live view BY HAND — the status-bar chip's "Open live view", twice
    if (!mutate) {
      // the focus starts somewhere ELSE (a probe window outside the chat's chain) — "Open live view" must bring the ONE view forward
      await W("const pw = app.wm.createWindow({ title: 'probe', type: 'probe' }); window.__probeWin = pw.id; return true;");
      const openByHand = async () => {
        await W('app.wm.focusWindow(window.__probeWin); return true;');
        await W("document.querySelector('.chat-status-browser') && document.querySelector('.chat-status-browser').click(); return true;");
        const got = await untilA(() => W("return !!document.querySelector('.chat-status-browser-live');"), 4000, 100);
        if (got) await W("document.querySelector('.chat-status-browser-live').click(); return true;");
        await sleep(400);
        return got;
      };
      obs.menuFound = await openByHand();
      obs.menuFound2 = await openByHand();
      obs.liveAfterOpens = await W('return byType("browser-live").length;');
      // in a split chain the chain's host takes the focus (both panes show): the active window is IN the live view's chain, never the probe
      obs.activeIsLive = await W('const a = app.wm.activeWindowId; return a !== window.__probeWin && byType("browser-live").some((w) => w.id === a || (w._tabChain && w._tabChain.tabs.includes(a)));');
      await W('try { app.wm.closeWindow(window.__probeWin); } catch { } return true;');
    }
    emit([{ type: 'user', message: { role: 'user', content: [{ tool_use_id: 'toolu_laneh_' + tag, type: 'tool_result', content: '{"success":true}', is_error: false }] }, parent_tool_use_id: null, session_id: SID2, uuid: crypto.randomUUID() }]);
    // the recorder's entry on disk (no viewer was needed — it was armed at the start)
    const idx = path.join(wt2, 'data', 'browser-trace', 'ephemeral', 'index.ndjson');
    const readIdx = () => { try { return fs.readFileSync(idx, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
    await until(() => readIdx().length > 0, mutate ? 4000 : 10000, 150);
    obs.entries = readIdx();
    // the tool card's Browser actions row: a thumbnail drawn from the entry's frame
    // the row's thumbnail names the ENTRY's frame (thumbs are loading=lazy — a content-visibility card may not have
    // fetched it yet — so the frame is fetched here from the page, with the page's own cookie, and judged as a JPEG)
    obs.thumb = await untilA(() => W(`const el = document.querySelector('.chat-browser-trace'); return !!(el && [...el.querySelectorAll('img.browser-trace-thumb-img')].some((i) => /\\/api\\/browser\\/actions\\/tr-[0-9a-f]+\\/frame\\/(after|before)$/.test(i.getAttribute('src') || '')));`), mutate ? 4000 : 12000, 250);
    if (obs.thumb) obs.thumbFrame = await ev2(`(async () => { const i = [...document.querySelectorAll('.chat-browser-trace img.browser-trace-thumb-img')][0]; const r = await fetch(i.getAttribute('src')); const b = new Uint8Array(await r.arrayBuffer()); return { src: i.getAttribute('src'), status: r.status, type: r.headers.get('content-type'), magic: b.length > 2 ? b[0].toString(16) + b[1].toString(16) : '', bytes: b.length }; })()`);
    obs.traceRow = await W(`const el = document.querySelector('.chat-browser-trace'); return el ? { text: el.textContent.replace(/\\s+/g, ' ').trim().slice(0, 200), ts: el.dataset.traceTs || null, imgs: [...el.querySelectorAll('img')].map((i) => i.src.replace(location.origin, '')).slice(0, 4) } : null;`);
    obs.rowName = await W(`const r = (app.sidebar._allSessions || []).find((x) => x.webuiId === ${JSON.stringify(sid)}); return r ? (r.webuiName || r.name || '') : null;`);
    // the chips
    await untilA(() => W(`return !!document.querySelector('.chat-status-browser');`), 6000, 200);
    obs.statusChip = await W(`const c = document.querySelector('.chat-status-browser'); return c ? c.textContent.replace(/\\s+/g, ' ').trim() : null;`);
    await untilA(() => W(`return !!document.querySelector('.sess-browser-chip');`), mutate ? 3000 : 12000, 250);
    obs.cardChip = await W(`const c = document.querySelector('.sess-browser-chip'); return c ? c.textContent.replace(/\\s+/g, ' ').trim() : null;`);
    obs.toasts = await ev2('window.__toasts.slice()');
    obs.liveWindows = await W('return byType("browser-live").length;');
    if (!mutate && obs.bound) {
      // the browser STOPS (its daemon and its stream server with it): the view greys by name, and the view never relaunches it
      const eph = (await (await fetch(`http://127.0.0.1:${PORT2}/api/browser/profiles`)).json()).ephemerals.find((e) => e.browserKey === bk);
      await boundedStop(fetch(`http://127.0.0.1:${PORT2}/api/browser/profiles/${eph.profileId}/stop`, { method: 'POST' }), `the hub's stop of ${eph.profileId}`);   // B-1279 (主开发 r8537 F3): the suite's own bound, said when it runs out or fails
      for (const cl of up.clients) cl.terminate();
      const streamAsks = () => { try { return fs.readFileSync(path.join(AB2, 'stream.log'), 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } };
      obs.greyed = await untilA(() => W(`const s = live()._browserLive.state(); return !s.connected && !!s.error && s.error.code === 'browser_stopped';`), 20000, 250);
      obs.greyedText = await W(`const e = live()._browserLive.el().querySelector('.browser-live-status'); return e ? e.textContent : null;`);
      // naive study 2 (finding 3): the stopped view keeps its LAST frame (greyed) and never says anybody drives
      obs.stoppedView = await W(`const L = live()._browserLive, s = L.state(), img = L.img(); return { stopped: s.stopped, badge: s.badge, frameKept: !!img.getAttribute('src') && img.naturalWidth === 1280, rootStopped: L.el().classList.contains('stopped') };`);
      const asksAtGrey = streamAsks();
      obs.daemons = (() => { try { return fs.readFileSync(path.join(AB2, 'vs-' + bk + '.json'), 'utf8'); } catch { return null; } })();
      // its next verb: the holder row returns ⇒ the SAME view reconnects (no second window)
      const again = await new Promise((resolve) => { const { execFile } = require('child_process'); envNamesLeg('hub agent CLI (ephemeral legs)', `open /again (${tag})`, driverEnv(agentEnv, { roots: [ROOT] }), driverEnv(agentEnv, { roots: [ROOT], tmp: RUN_TMP })); execFile(process.execPath, [path.join(wt2, 'data/bin/vibespace-browser'), 'open', URL1 + '/again'], { env: driverEnv(agentEnv, { roots: [ROOT], tmp: RUN_TMP }), cwd: R2, encoding: 'utf8', timeout: 30000 }, (err) => resolve(err ? err.code : 0)); });
      obs.again = again;
      obs.reconnected = await untilA(() => W(`const s = live()._browserLive.state(); return s.connected && byType('browser-live').length === 1;`), 10000, 200);
      obs.resumed = await W(`const s = live()._browserLive.state(); return { stopped: s.stopped, badge: s.badge };`);
      obs.streamAsksGreyToAgain = streamAsks() - asksAtGrey;
    }
    return obs;
  } finally {
    // the fake browser daemons (a `sleep` each, spawned detached by the fake `open`) — every one this leg started
    holdNow();   // B-1279: before the leg's own stops
    try { for (const l of fs.readFileSync(path.join(AB2, 'pids'), 'utf8').trim().split('\n')) { const [pid, start] = l.split(' '); if (Number(pid)) { holdRecorded(pid, start, 'the fake driver\'s daemon'); endId({ pid: Number(pid), starttime: start }, 'SIGKILL'); } } } catch { }
    try { cdp2?.close(); } catch { }
    try { chrome2?.kill('SIGKILL'); } catch { }
    try { wsMain2?.close(); } catch { }
    try { srv2.kill('SIGKILL'); } catch { }
    // the leg's sessions outlive a SIGKILLed server by design (dtach) — a suite ends what it starts. B-1279 (主开发 r8061): the fake
    // browser daemons by their own pid records above (a bare `sleep 600` each — the control leg once leaked one per run, lane H verify
    // r1); the dtach masters by their command and what they run by lineage: the shared narrowed end over this leg's root — never a
    // listing that opens every process's environment
    try { endRootedProcesses(R2); } catch { }
    await up.close();
    obs.journalTail = journal2.split('\n').filter((l) => /\[browser|\[browser-trace\]|browser-live/.test(l)).slice(-12).join('\n');
  }
}
console.log('— ③b lane H: the agent\'s ephemeral browser shows itself (live view beside the chat, the action trace, the chips) — and the control');
if (!CHROME) skip('no chrome/chromium on this box — the lane H leg needs one');
else if (!dtachOk) skip('dtach is not installed — a local session cannot be created here');
else await (async () => {
  const o = await ephemeralLeg({ tag: 'real' });
  if (!ok(gateOf(o.booted) && gateOf(o.created) && gateOf(o.agentEnv) && gateOf(o.appBooted) && verdictOf(o.chatUp), 'lane H: a worktree server, a chat session with NO attachment, its chat window open in headless chrome, the agent\'s env read', JSON.stringify(o).slice(0, 900))) return;
  ok(o.liveBefore === 0 && o.cli.status === 0, 'the agent ran the SHIPPED `vibespace-browser open <url>` — its first browser command (no live view existed before it)', JSON.stringify(o.cli));
  ok(gateOf(o.bound) && o.boundMs <= 5000, `within 5 s a browser-live window appeared, BORN in the chat window's chain as a split (${o.boundMs} ms)`, o.journalTail);
  ok(gateOf(o.chain) && gateOf(o.chain.same) && o.chain.host === o.chatId && gateOf(o.chain.pair) && o.chain.pair[0] === o.chatId && o.chain.pair[1] === o.chain.liveId && o.chain.liveId === 'win-blive-' + o.sessionId, 'ONE chain: [chat, live], the chat the host, the deterministic syncId win-blive-<session>', JSON.stringify(o.chain));
  ok(gateOf(o.chain) && gateOf(o.chain.target) && o.chain.target.kind === 'ephemeral' && gateOf(o.chain.spec) && o.chain.spec.profileId === S.EPHEMERAL_REF, 'the view streams THAT browser: target kind ephemeral, its openSpec names EPHEMERAL_REF (a replay reopens the same pane)', JSON.stringify(o.chain));
  ok(verdictOf(o.frames), 'frames are DRAWN in the bound pane (the fake stream server through the bridge)');
  ok(!(o.toasts || []).some((t) => /Undo|side by side/i.test(t)), 'the auto-bind is SILENT — no Undo / side-by-side toast (split UX: only a user\'s own bind announces)', JSON.stringify(o.toasts));
  const e0 = (o.entries || [])[0];
  ok(gateOf(o.entries) && o.entries.length >= 1 && e0.action === 'navigate' && e0.sessionId === o.sessionId && gateOf(/lane-h-real/.test(JSON.stringify(e0))) && e0.profileId === null, `data/browser-trace/ephemeral holds the navigation (${(o.entries || []).length} entr${(o.entries || []).length === 1 ? 'y' : 'ies'}) — recorded by the viewer-less tap armed at the browser's start`, JSON.stringify(e0).slice(0, 400));
  ok(gateOf(o.thumb) && gateOf(o.thumbFrame) && o.thumbFrame.status === 200 && gateOf(/image\/jpeg/.test(o.thumbFrame.type || '')) && o.thumbFrame.magic === 'ffd8' && gateOf((o.entries || []).some((e) => o.thumbFrame.src.includes('/' + e.id + '/'))) && verdictOf(/1 action/.test((o.traceRow && o.traceRow.text) || '')), `the tool card's Browser actions row shows the entry's thumbnail — "${o.traceRow && o.traceRow.text}", ${o.thumbFrame && o.thumbFrame.src} = ${o.thumbFrame && o.thumbFrame.bytes} bytes of JPEG`, JSON.stringify({ row: o.traceRow, frame: o.thumbFrame }));
  // lane S2 (naive study 2): THE browser fact's words — the conversation's own browser in plain words (the chip sits in
  // that conversation's own status bar / card, so its name is never repeated there; "ephemeral" is gone from these surfaces)
  ok(!!o.rowName && o.statusChip === 'Agent browser · no profile (temporary browser)', `the status-bar chip: "${o.statusChip}" (the session is "${o.rowName}")`);
  ok(!!o.rowName && o.cardChip === 'Agent browser · no profile (temporary browser)', `the session card's chip: "${o.cardChip}"`);
  ok(gateOf(o.greyed) && verdictOf(/^Stopped — its logins are kept\. Resume starts it again; the agent’s next command also does/.test(o.greyedText || '')), // lane browser-resume B: the conversation's own browser is KEPT — the stopped words name Resume (2.369.199 integration)
     `the browser stopped ⇒ the view GREYS by name (browser_stopped: "${String(o.greyedText || '').slice(0, 120)}")`);
  ok(gateOf(o.stoppedView) && o.stoppedView.stopped === true && o.stoppedView.badge === 'Browser stopped' && gateOf(o.stoppedView.frameKept) && verdictOf(o.stoppedView.rootStopped), 'naive study 2 (finding 3): the stopped view keeps its LAST frame (greyed) and the badge says "Browser stopped" — never "Agent is driving" over a blank page as if a new browser had started', JSON.stringify(o.stoppedView));
  ok(gateOf(o.menuFound) && gateOf(o.menuFound2) && o.liveAfterOpens === 1 && verdictOf(o.activeIsLive), `naive study 2 (finding 2): "Open live view" from the status-bar chip, clicked twice, FOCUSES the one live view — ${o.liveAfterOpens} window(s) (every click opened a new one)`, JSON.stringify({ menu: [o.menuFound, o.menuFound2], windows: o.liveAfterOpens, active: o.activeIsLive }));
  ok(o.again === 0 && gateOf(o.reconnected) && gateOf(o.resumed) && o.resumed.stopped === false && o.resumed.badge === 'Agent is driving', 'its next verb restarts it ⇒ the SAME view reconnects (the holder row returned; still one window) and the stopped state clears', JSON.stringify(o.resumed));
  const c = await ephemeralLeg({ tag: 'mut', mutate: true });
  ok(gateOf(c.mutated) && gateOf(c.booted) && gateOf(c.created) && gateOf(c.chatUp) && gateOf(c.cli) && c.cli.status === 0, 'CONTROL: the same world on a server whose keeper copy drops the ephemeral from its holder rows (the pre-lane digest); the agent\'s command still runs', JSON.stringify(c).slice(0, 600));
  ok(!c.bound && c.liveWindows === 0, 'CONTROL: …no live view appears (the auto-bind had no row to open on) — the leg above can go red', JSON.stringify({ bound: c.bound, windows: c.liveWindows }));
  ok((c.entries || []).length === 0 && !c.thumb, 'CONTROL: …and NOTHING is recorded (the recorder arms only on a holder row) — the trace leg can go red', JSON.stringify(c.entries).slice(0, 200));
  ok(!c.cardChip, 'CONTROL: …and the card has no Agent browser chip (browserLive comes from the same rows)', String(c.cardChip));
  const u = await ephemeralLeg({ tag: 'ui', clientPrefix: true });
  ok(gateOf(u.clientMutated) && gateOf(u.rebuilt) && gateOf(u.booted) && gateOf(u.chatUp) && verdictOf(u.bound), `CONTROL (naive study 2): the same world with the PRE-FIX live-view client (a manual open always creates; no stopped state), its bundle rebuilt in the leg's own worktree (rebuild ${u.rebuildMs} ms, chrome up in ${u.chromeMs} ms on DevToolsActivePort ${u.cdpPort}, deadline ${chromeDeadline(u.rebuildMs)} ms)`, JSON.stringify(u).slice(0, 600));
  ok(gateOf(u.menuFound) && u.liveAfterOpens >= 3, `CONTROL: …"Open live view" twice opens ${u.liveAfterOpens} windows (the auto-bound one + one per click) — the finding-2 leg can go red`);
  ok(gateOf(u.stoppedView) && u.stoppedView.badge === 'Agent is driving' && !u.stoppedView.stopped, `CONTROL: …and the stopped browser's view says "${u.stoppedView && u.stoppedView.badge}" — the finding-3 leg can go red`, JSON.stringify(u.stoppedView));
  // lane agent-window-no-pop (owner incident inc-mvhebl4n-rkvr) — THE AGENT BROWSER'S TWIN ROW: the same world, the person in
  // ANOTHER window of this desk when the agent's browser starts (the chat shows, not active) ⇒ no live view, nothing moves,
  // the chat's badge; the status-bar chip's "Open live view" (the person's press) opens it and focuses it
  const q = await ephemeralLeg({ tag: 'away', away: true });
  ok(gateOf(q.booted) && gateOf(q.created) && gateOf(q.appBooted) && gateOf(q.chatUp) && q.away === true && gateOf(q.cli) && q.cli.status === 0, 'agent-window-no-pop: the same world; the chat SHOWS but another window of this desk is the active one; the agent ran `vibespace-browser open`', JSON.stringify(q).slice(0, 600));
  ok(!q.bound && q.liveAtWait === 0, `…NO live view opened within 5 s (lane H's row, the chat active, opened one in ${o.boundMs} ms; the base opened one here too)`, JSON.stringify({ bound: q.bound, live: q.liveAtWait }));
  ok(gateOf(q.awayAfter) && gateOf(q.awayAfter.active) && q.awayAfter.box === q.chatBox0, '…nothing moved: the other window is still the active one, the chat\'s pane keeps its exact box (the base split it in half)', JSON.stringify({ before: q.chatBox0, after: q.awayAfter }));
  ok(gateOf(q.awayAfter) && gateOf(q.awayAfter.arrived) && verdictOf(q.awayAfter.itemArrived), '…the chat\'s taskbar entry carries the badge (the arrived mark)', JSON.stringify(q.awayAfter));
  ok(q.statusChip === 'Agent browser · no profile (temporary browser)', `…the chat's status-bar chip names the browser: "${q.statusChip}"`);
  ok(gateOf(q.menuFound) && q.liveAfterOpens === 1 && verdictOf(q.activeIsLive), '…the person\'s "Open live view" on that chip opens ONE live view and it takes the focus (the human origin)', JSON.stringify({ menu: q.menuFound, windows: q.liveAfterOpens, active: q.activeIsLive }));
})().catch((e) => ok(false, 'the lane H leg threw', e && (e.stack || e.message)));

// ═══ ④ the REAL binary ═══════════════════════════════════════════════════
console.log('— ④ the real agent-browser: one headless chromium, the real stream server, the real bridge');
{
  // the REAL binary, resolved the way the server resolves it (the VibeSpace shim is first on every session's PATH and
  // exits 2 — a bare `agent-browser --version` made this leg SKIP whenever the suite ran inside a VibeSpace session)
  let ver = null; try { const rb = F.binaryResolver('agent-browser', process.env)(); ver = rb ? execFileSync(rb, ['--version'], { env: driverEnv(process.env, { tmp: RUN_TMP, roots: [ROOT], home: path.join(ROOT, 'probe-home'), runnerNames: false }), encoding: 'utf8', timeout: 10000 }).trim() : null; } catch { }   // B-1279 (主开发 r8939 (2)/(3)): through the one scrub, a home under the run's own folder, none of the runner's names
  const CHROME_ANY = CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
  // lane P verify (finding 2, 2026-09-26): the live view of a conversation that has NOT opened its browser yet — the
  // REAL binary, the REAL keeper, no record: `no-browser` (not-started) and `session info` under its pairs still says
  // active:false, no process under its socket dir. CONTROL: the as-shipped `stream status` under the same pairs SPAWNS a
  // background daemon (measured on 0.38.1) — reaped as the driver names it under its own scratch socket dir (B-1279).
  if (ver && abAtLeast(ver, AB_ROW.floor)) await (async () => {   // the tree's floor (r2876), never a version typed here
    const K = require('../src/server/browser-keeper.js');
    const D = path.join(ROOT, 'real-norecord'); fs.mkdirSync(path.join(D, 'sock'), { recursive: true, mode: 0o700 }); fs.mkdirSync(path.join(D, 'data'), { recursive: true });
    const env = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
    const H4a = driverHome(path.join(D, 'home')); env.HOME = H4a; // never the user's ~/.agent-browser; B-8695 follow (r4974 (1)): the driver's line in this home from its first launch
    const ns = 'vs-bk-' + crypto.randomBytes(4).toString('hex');
    const pairs = [`AGENT_BROWSER_SESSION=${ns}`, `AGENT_BROWSER_NAMESPACE=${ns}`, `AGENT_BROWSER_SOCKET_DIR=${path.join(D, 'sock')}`, 'AGENT_BROWSER_IDLE_TIMEOUT_MS=60000'];
    const rt = F.createBrowserRuntime({ env, log: null });
    // B-1279 (主开发 r8061): a daemon under this leg's socket folder, by the DRIVER's own word (its session info under the same pairs,
    // the socket folder it answers under D/sock) — never a listing that opens every process's environment
    const underDIds = async () => { const i = await rt.info(null, { extraEnv: S.pairsToEnv(pairs) }).catch(() => null); const id = ownDaemon(i, [path.join(D, 'sock')]); return id ? [id] : []; };
    const underD = async () => (await underDIds()).map((x) => x.pid);
    const reap = async () => { for (const id of await underDIds()) { runHeld.add(id, 'driver daemon (asked)', `the driver's own session info`, { group: true }); endId(id, 'SIGTERM', { group: true }); } };   // r8537: joined to the run's held set — the end's hard signal and its verdict reach it
    try {
      const keeper = K.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(D, 'data'), homeDir: H4a, env: () => env, runtime: rt, facts: F.createBrowserFacts({ env }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3 });
      const v = await keeper.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: ns, envPairs: pairs });
      await sleep(500);
      const info = await rt.info(null, { extraEnv: S.pairsToEnv(pairs) });
      // B-1279 (主开发 r8537 F2): the parent's sight — besides the driver's own word: no process names the leg's folder in its command
      // line (the one reader), and the leg's socket folder holds no socket (a daemon's own file; the control below shows it sees one)
      const u1 = await underD(), r1 = ownProcesses({ roots: [ROOT], needle: D + '/' }), s1 = socketsUnder(path.join(D, 'sock'));
      ok(!v.ok && v.code === 'no-browser' && v.state === 'not-started' && gateOf(info.ok) && !info.active && u1.length === 0 && r1.length === 0 && s1.length === 0, `lane P verify (REAL ${ver}): a live view of a conversation with no browser yet starts NOTHING — no-browser, \`session info\` active:false, the driver names no daemon under its socket dir, no socket stands there, no process names the leg's folder`, JSON.stringify({ v, active: info.active, procs: u1, reader: r1, sockets: s1 }));
      holdNow(); keeper.shutdown();   // B-1279: held while it lives
      const ctl = await rt.streamPort(null, { extraEnv: S.pairsToEnv(pairs) });
      await sleep(500);
      const info2 = await rt.info(null, { extraEnv: S.pairsToEnv(pairs) });
      const u2 = await underD(), s2 = socketsUnder(path.join(D, 'sock')); ranDriver = true;
      ok(gateOf(info2.active) && u2.length >= 1 && s2.length >= 1, `lane P verify CONTROL (REAL ${ver}): the as-shipped \`stream status\` under the same pairs spawns a background daemon nobody recorded (port ${ctl.port}, pid ${info2.pid}) — the leg above is red on it: the driver names it, and its socket stands in the leg's socket dir`, JSON.stringify({ ctl, active: info2.active, procs: u2, sockets: s2 }));
    } finally {
      await boundedStop(rt.closeAll(null, { extraEnv: S.pairsToEnv(pairs) }), `the driver's close of the no-record leg`);   // r8537: said when it fails
      await sleep(300); await reap();
    }
  })().catch((e) => ok(false, 'the real no-record leg threw', e && (e.stack || e.message)));
  // lane P verify r2 (F2, 2026-09-26): a live view picked up WHILE the keeper's `open` launches the conversation's
  // browser — the REAL binary, the REAL keeper. MEASURED on 0.38.1 (the real keeper, 2 × 2 × 2 runs): the binary
  // SERIALIZES a concurrent `stream status` behind `open`, and what RESTARTS the daemon (`restartedBackground:true`,
  // a new pid carrying the client's idle) is a client whose AGENT_BROWSER_IDLE_TIMEOUT_MS differs from the one the
  // daemon was launched with — the keeper's launch passed the SETTING while every client of that daemon (the
  // agent's verbs, the view) runs under the spawn PAIRS. So the pairs are spawned under 900000 and the setting is
  // now 600000: the view arrives mid-launch, then the agent's own verb runs under its pairs ⇒ neither restarts the
  // daemon, the recorded pid is still THE daemon and carries the idle the launch passed (the pairs'), and
  // `stream status` began after `open` ended. CONTROL: the pre-fix launch (patched copy: the setting) ⇒ the view's
  // `stream status` restarts the daemon the keeper just launched and recorded. Every daemon is reaped by the keeper's own record
  // and as the driver names it under its scratch socket dir (B-1279).
  if (ver && abAtLeast(ver, AB_ROW.floor)) await (async () => {   // the tree's floor (r2876), never a version typed here
    const K0 = require('../src/server/browser-keeper.js');
    const B = require('../src/browser-profiles.js');
    const envBase = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
    const realBin = F.binaryResolver('agent-browser', envBase)();
    if (!realBin) { skip(`${DRIVER.skip} F2 real leg: no real agent-browser binary resolves on PATH (only a shim)`); return; }
    const exeName = path.basename(fs.realpathSync(realBin));
    const MKL = mutantCopies('browser-live-r2', repo);
    const ksrc = fs.readFileSync(path.join(repo, 'src/server/browser-keeper.js'), 'utf8');
    const W2 = '        const launchIdle = B.pairsIdleMs(pairs) ?? idleMs();\n';
    ok(verdictOf(ksrc.includes(W2)), 'F2 real leg setup: the launch\'s pairs idle is found in src/server/browser-keeper.js');
    const run = async (Kmod, tag, pairIdle = 900000) => {
      const D = path.join(ROOT, 'real-r2-' + tag);
      for (const d of ['sock', 'data', 'home']) fs.mkdirSync(path.join(D, d), { recursive: true, mode: 0o700 });
      const env = { ...envBase, HOME: driverHome(path.join(D, 'home')) }; // never the user's ~/.agent-browser; B-8695 follow (r4974 (1)): the driver's line in this home from its first launch (probe row 1024's three temporary-profile Chromes were this leg's)
      const calls = [];
      const { execFile } = require('child_process');
      const rt = F.createBrowserRuntime({ cmd: realBin, env, execFileImpl: (bin, args, opts, cb) => { const c = { args: args.join(' '), begin: Date.now(), end: null, out: '' }; calls.push(c); productTmp("the product runtime's exec env", (opts.env || {}).TMPDIR); envNamesLeg('runtime exec (ephemeral legs)', callOf(args), driverEnv(opts.env, { roots: [ROOT] }), driverEnv(opts.env, { roots: [ROOT], tmp: RUN_TMP })); return execFile(bin, args, { ...opts, env: driverEnv(opts.env, { roots: [ROOT], tmp: RUN_TMP }) }, (err, so, se) => { c.end = Date.now(); c.out = String(so || ''); cb(err, so, se); }); } });
      const KEY = 'bk-' + crypto.randomBytes(4).toString('hex');
      const pairs = [...B.browserEnvFor({ browserKey: KEY, variant: B.VARIANTS.N, idleMs: pairIdle }), `AGENT_BROWSER_SOCKET_DIR=${path.join(D, 'sock')}`];
      // B-1279 (主开发 r8061): the session's daemon by the DRIVER's own word (session info under the spawn pairs, through a runtime that
      // records nothing, its socket folder under D/sock), and the idle it carries read from THAT one process's own environment — never
      // a listing that opens every process's environment
      const rtq = F.createBrowserRuntime({ cmd: realBin, env });
      const underD = async () => { const i = await rtq.info(null, { extraEnv: S.pairsToEnv(pairs) }).catch(() => null); const id = ownDaemon(i, [path.join(D, 'sock')]); if (!id) return []; let exe = ''; try { exe = path.basename(fs.readlinkSync(`/proc/${id.pid}/exe`)); } catch { } const ie = ownEnvOf(id, { what: '④b: the idle the launch handed to the one daemon the driver names', values: ['AGENT_BROWSER_IDLE_TIMEOUT_MS'] }), idle = ie.ok ? ie.values.AGENT_BROWSER_IDLE_TIMEOUT_MS || null : null; return stillThat(id) ? [{ pid: id.pid, exe, idle, id }] : []; };
      const keeper = Kmod.create({ ...socketPlaces(), daemonTable: heldTable(runHeld), dataDir: path.join(D, 'data'), homeDir: env.HOME, env: () => env, runtime: rt, facts: F.createBrowserFacts({ env }), serverSetting: (k) => ({ 'browser.idleTimeoutMs': 600000 })[k], log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3, liveKeys: () => new Set([KEY]) });
      try {
        const pend = keeper.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-r2', envPairs: pairs, sessionName: 'r2' });
        await until(() => calls.some((c) => /^open /.test(c.args)), 15000, 10);
        await sleep(150);
        const mid = (keeper.ephemeralFor(KEY) || {}).state;
        const v = await keeper.streamPortFor({ ok: true, kind: 'ephemeral', sessionName: 'vs-' + KEY, envPairs: pairs });
        let settled = null; try { settled = await pend; } catch (e) { settled = { error: e && e.message }; }
        if (settled && settled.error) return { launchFailed: settled.error };
        // the agent's own next verb — the real binary under the session's spawn pairs
        const verbOut = await new Promise((r) => execFile(realBin, ['open', 'data:text/html,<title>r2</title>', '--json'], { env: { ...env, ...S.pairsToEnv(pairs), AGENT_BROWSER_JSON: '1' }, timeout: 60000, encoding: 'utf8' }, (_e, so, se) => r(String(so || se || ''))));
        await sleep(800);
        const open = calls.find((c) => /^open /.test(c.args));
        const ss = calls.filter((c) => /^stream status/.test(c.args));
        const rec = keeper.browserOf((keeper.ephemeralFor(KEY) || {}).profileId) || {};
        const daemons = (await underD()).filter((p) => p.exe === exeName), sockets = socketsUnder(path.join(D, 'sock'));   // B-1279 (主开发 r8537 F2): each daemon's own socket — a second one shows
        return { mid, v, launchIdle: rec.idleMs, recordedPid: rec.pid, daemons, sockets, ssAfterOpen: ss.length > 0 && ss.every((c) => c.begin >= open.end), ssRestarted: ss.some((c) => /"restartedBackground":\s*true/.test(c.out)), verbRestarted: /"restartedBackground":\s*true/.test(verbOut), order: calls.map((c) => c.args.split(' ').slice(0, 2).join(' ')) };
      } finally {
        holdNow();   // B-1279: the keeper's launch (its record) and its tree, held before its own close
        await boundedStop(rt.closeAll(null, { extraEnv: S.pairsToEnv(pairs) }), `the driver's close of the mid-launch leg`);   // r8537: said when it fails
        keeper.shutdown();
        await sleep(400);
        // B-1279: the keeper's own record of the launch, then the daemon the driver names now (a restarted one in the control)
        reapDaemons({ data: [path.join(D, 'data')] });
        for (const d of await underD()) { runHeld.add(d.id, 'driver daemon (asked)', `the driver's own session info`, { group: true }); endId(d.id, 'SIGKILL', { group: true }); }   // r8537: joined to the run's held set
      }
    };
    const r = await run(K0, 'fix');
    if (r.launchFailed) { skip(`F2 real leg: the real browser did not launch on this box: ${String(r.launchFailed).replace(/\s+/g, ' ').slice(0, 180)}`); return; }
    ok(r.mid === 'starting' && gateOf(r.v.ok) && verdictOf(r.ssAfterOpen), `lane P verify r2 F2 (REAL ${ver}): a view picked up mid-launch asks \`stream status\` only after \`open\` ended (${r.order.join(' → ')})`, JSON.stringify(r));
    ok(!r.ssRestarted && !r.verbRestarted && r.daemons.length === 1 && r.sockets.length === 1 && r.daemons[0].pid === r.recordedPid && r.launchIdle === 900000 && r.daemons[0].idle === '900000', `lane P verify r2 F2 (REAL ${ver}): neither the view's \`stream status\` nor the agent's own verb restarts the daemon (restartedBackground never true) — ONE daemon, the RECORDED pid, carrying the idle the launch passed (the pairs' ${r.launchIdle})`, JSON.stringify(r));
    // the product's DEFAULT shape (the setting unchanged since the spawn: the pairs name the setting's 600000)
    const rd = await run(K0, 'default', 600000);
    if (rd.launchFailed) skip(`F2 real leg (default shape): the real browser did not launch: ${String(rd.launchFailed).slice(0, 160)}`);
    else ok(rd.mid === 'starting' && gateOf(rd.v.ok) && gateOf(rd.ssAfterOpen) && !rd.ssRestarted && !rd.verbRestarted && rd.daemons.length === 1 && rd.sockets.length === 1 && rd.daemons[0].pid === rd.recordedPid && rd.launchIdle === 600000 && rd.daemons[0].idle === '600000', `lane P verify r2 F2 (REAL ${ver}, the default shape): the view mid-launch, then the agent's verb — ONE daemon, the recorded pid, carrying the 600000 the launch passed, never restarted (${rd.order.join(' → ')})`, JSON.stringify(rd));
    if (ksrc.includes(W2)) {
      const rc = await run(MKL.load('src/server/browser-keeper.js', editAnchor(ksrc, W2, '        const launchIdle = idleMs();\n', "src/server/browser-keeper.js"), 'launch-idle-setting'), 'ctl');
      if (rc.launchFailed) skip(`F2 real CONTROL: the real browser did not launch: ${String(rc.launchFailed).slice(0, 160)}`);
      else ok(gateOf(rc.ssRestarted) && !rc.daemons.some((d) => d.pid === rc.recordedPid), `lane P verify r2 F2 CONTROL (REAL ${ver}): the pre-fix launch (the setting, 600000) under pairs naming 900000 — the view's \`stream status\` RESTARTS the daemon the keeper just launched (restartedBackground:true; the recorded pid ${rc.recordedPid} is gone, the survivor carries ${rc.daemons.map((d) => d.idle).join()}) — the leg above is red on it`, JSON.stringify(rc));
    }
    for (const c of copiesCensus(MKL.files, MKL.dir, repo, { label: 'browser-live r2 controls: ' })) ok(verdictOf(c.pass), c.name, c.detail);
  })().catch((e) => ok(false, 'the F2 real leg threw', e && (e.stack || e.message)));
  if (!ver) skip(`${DRIVER.skip} agent-browser is not on PATH`);
  else if (!/\b0\.(3[2-9]|[4-9]\d)\.|\b[1-9]\d*\./.test(ver)) skip(`agent-browser ${ver} is below 0.32 — no stream server`);
  else if (!CHROME_ANY) skip('no chrome on this box for a real headless chromium');
  else await (async () => {
    const D = path.join(ROOT, 'real'); fs.mkdirSync(path.join(D, 'prof'), { recursive: true, mode: 0o700 }); fs.mkdirSync(path.join(D, 'sock'), { recursive: true, mode: 0o700 });
    fs.writeFileSync(path.join(D, 'cfg.json'), JSON.stringify({ headed: false, args: driverArgs('--no-sandbox', '--disable-blink-features=AutomationControlled') }));   // B-8695: a --config file is the driver's line too
    const ns = 'vs-bk-' + crypto.randomBytes(4).toString('hex');
    const env = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
    const extraEnv = { AGENT_BROWSER_CONFIG: path.join(D, 'cfg.json'), AGENT_BROWSER_HEADED: '0', AGENT_BROWSER_SOCKET_DIR: path.join(D, 'sock') };
    const rt = F.createBrowserRuntime({ env, log: null });
    // lane L r5: the config rides the runtime's launch itself (the runtime path is the keeper's — its cwd is what ⑤ below asserts)
    const launched = await rt.launch(ns, { dir: path.join(D, 'prof'), idleMs: 120000, headed: false, url: 'data:text/html,<title>live</title><h1>live</h1>', timeout: 90000, extraEnv });
    // the runtime's launch merges its own pairs; the config must ride too
    const lr = launched.ok ? launched : await new Promise((r) => { const { execFile } = require('child_process'); execFile('agent-browser', ['open', 'data:text/html,<title>live</title><h1>live</h1>'], { env: { ...env, AGENT_BROWSER_SESSION: ns, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_PROFILE: path.join(D, 'prof'), AGENT_BROWSER_IDLE_TIMEOUT_MS: '120000', AGENT_BROWSER_JSON: '1', ...extraEnv }, timeout: 90000, encoding: 'utf8' }, (err, stdout, stderr) => r({ ok: !err, stdout, stderr })); });
    const sessJ = [{ AGENT_BROWSER_SESSION: ns, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SOCKET_DIR: path.join(D, 'sock') }];   // B-1279: the driver names its daemon
    if (!lr.ok) { skip(`the real chromium did not launch here: ${String(lr.stderr || lr.stdout || lr.error || '').slice(0, 200)}`); reapDaemons({ env, sessions: sessJ }); return; }
    holdSessions({ env, sessions: sessJ });   // B-1279: its daemon, its Chrome and that Chrome's children, held while they live
    try {
      // lane L r5 F1 (b): the REAL daemon the runtime launched runs in the runtime's private directory — never the
      // checkout this suite (and, in production, the server) runs from
      {
        const inf = await rt.info(ns, { dir: path.join(D, 'prof'), extraEnv });
        let dcwd = null; try { dcwd = fs.readlinkSync(`/proc/${inf.pid}/cwd`); } catch { }
        const co = fs.realpathSync(repo);
        ok(gateOf(launched.ok) && gateOf(inf.pid) && dcwd === F.runDir().dir && dcwd !== co && !dcwd.startsWith(co + '/') && !co.startsWith(dcwd + '/'), `lane L r5 F1(b): the REAL daemon (pid ${inf.pid}) launched through the runtime runs in ${dcwd} — not the checkout ${co}`, JSON.stringify({ launched: launched.ok, launchErr: String(launched.stderr || launched.error || '').slice(0, 200), pid: inf.pid, dcwd }));
      }
      const port = await rt.streamPort(ns, { dir: path.join(D, 'prof'), session: ns, extraEnv });
      // THE LAUNCH SHAPE IS EVIDENCE (2026-09-21): on a box whose chromium exits before
      // DevToolsActivePort (exit 21 here — the sandbox/driver situation of the machine,
      // not the bridge under test) this leg SKIPs with the vendor's own words, as the
      // ci.mjs row promises; a stream server that answered without a port still FAILS
      if (!port.ok && /exited early|DevToolsActivePort|crash|exit code/i.test(String(port.error || ''))) { skip(`the real stream server's chromium did not launch on this box: ${String(port.error || '').replace(/\s+/g, ' ').slice(0, 180)}`); return; }
      if (!ok(gateOf(port.ok) && verdictOf(port.port), `the real stream port came back (${JSON.stringify(port).slice(0, 120)})`)) return;
      const activeSessions = new Map([['sess-real', { _browserKey: ns.slice(3) }]]);
      const keeper = { setFor: () => ({ attachments: [] }), list: () => ({ profiles: [] }), streamPortFor: async () => ({ ok: true, port: port.port }) };
      // no attachment ⇒ the ephemeral target needs pairs; hand the session its pairs
      activeSessions.get('sess-real')._browserEnv = [`AGENT_BROWSER_SESSION=${ns}`, `AGENT_BROWSER_NAMESPACE=${ns}`];
      const realLines = [];
      const bridge = BS.create({ keeper, activeSessions, requestAuthed: () => true, log: { warn() { }, log: (l) => realLines.push(String(l)) } }); // lane stream-ping: the named close lines are read below
      const srv = http.createServer((_q, res) => { res.statusCode = 404; res.end(); });
      srv.on('upgrade', (req, socket, head) => bridge.handleUpgrade(req, socket, head));
      const P = await freePort(); await new Promise((r) => srv.listen(P, '127.0.0.1', r));
      const v = viewer(P, 'session=sess-real');
      await v.until((x) => x.frames >= 1, 15000);
      ok(v.frames >= 1 && gateOf(v.byType('status').some((m) => m.viewportWidth > 0)) && v.byType('tabs').length >= 1, `a REAL frame, status and tabs reached the viewer through the real bridge (${v.frames} frame(s))`);
      ok(v.byType('hello')[0]?.target?.kind === 'ephemeral', 'the target was the session\'s own (ephemeral) browser');
      // lane H: THE RECORDER over the REAL stream server — a viewer-less-style tap on the session's own ephemeral
      // browser (EPHEMERAL_REF), then a REAL command the daemon runs: its own `command` / `result` mirrors are the
      // trace entry (the owner's first `open` was never recorded)
      {
        const TRC = require('../src/server/browser-trace.js');
        const tdir = path.join(D, 'trace-data'); fs.mkdirSync(tdir, { recursive: true });
        const bk = ns.slice(3);
        const tk = { ...keeper, holdersFor: () => [{ ephemeral: true, child: false, browserKey: bk, sessionId: 'sess-real' }], browserOf: () => null, leasesOn: () => [] };
        const trc = TRC.create({ dataDir: tdir, keeper: tk, bridge, serverSetting: () => undefined, runtime: rt, log: { log() { }, warn() { } }, sweepEveryMs: 0 });
        const armed = await trc.watch({ sessionId: 'sess-real', profileId: null, browserKey: bk });
        ok(verdictOf(armed.ok), 'lane H (real binary): the recorder armed a tap on the session\'s own ephemeral browser (EPHEMERAL_REF)', JSON.stringify(armed));
        const OPEN = 'data:text/html,<title>traced-real</title><h1>traced</h1>';
        const ran = await rt.exec(ns, ['open', OPEN], { dir: path.join(D, 'prof'), session: ns, extraEnv, timeout: 30000 });
        let es = [];
        for (let i = 0; i < 80 && !es.length; i++) { await sleep(100); es = trc.list({ sessionId: 'sess-real', profileId: null }); }
        await trc.whenWritten();   // B-574d: the picture is written by the recorder's lane, off the loop
        const e0 = es[0];
        ok(gateOf(ran.ok) && gateOf(e0) && gateOf(['open', 'navigate'].includes(e0.action)) && gateOf(/traced-real/.test(JSON.stringify(e0))) && gateOf(e0.after) && verdictOf(fs.existsSync(path.join(tdir, 'browser-trace', 'ephemeral', e0.after.file))), `lane H (real binary ${String(ver || '').trim()}): the daemon's own mirror of a REAL \`open\` is RECORDED under browser-trace/ephemeral (action ${e0 && e0.action}, an after-frame on disk)`, JSON.stringify({ ran: ran.ok, stderr: String(ran.stderr || '').slice(0, 200), e0 }).slice(0, 600));
        trc.shutdown();
      }
      // lane stream-ping (browser-windows BL-r5-2): A HALF-OPEN VIEWER on the REAL stream server — a second live view that
      // never answers a ping and reads nothing (autoPong off + its socket paused: what a phone that slept or a proxy that
      // dropped the socket is to the server) is dropped by the production keepalive (20 s ping, two silent rounds) within
      // 40 s, with ONE named close line; the first viewer, which answers its pings, keeps its REAL picture after the drop
      {
        const KA = require('../src/ws-keepalive.js');
        const h = new WebSocket(`ws://127.0.0.1:${P}/api/browser/stream?session=sess-real`, { autoPong: false });
        h.on('error', () => { });
        h.on('open', () => { try { h._socket.pause(); } catch { } });
        await until(() => bridge.viewerCount('sess-real') === 2, 10000);
        const two = bridge.viewerCount('sess-real');
        const t0 = Date.now();
        const gone = await until(() => bridge.viewerCount('sess-real') === 1, 2 * KA.PING_MS + 5000, 200);
        const took = Date.now() - t0;
        const named = realLines.filter((l) => new RegExp(`viewer \\d+ closed \\(no pong for ${2 * KA.PING_MS} ms${KA.NOTHING_ACKED}\\) after \\d+s, code 1006`).test(l));
        ok(two === 2 && gateOf(gone) && took <= 2 * KA.PING_MS + 2000 && named.length === 1, `lane stream-ping (REAL): a half-open viewer is dropped by the production keepalive in ${Math.round(took / 1000)} s (≤ 40 s), the count 2 → ${bridge.viewerCount('sess-real')}, ONE named line`, JSON.stringify({ two, took, named, last: realLines.slice(-3) }));
        const f0 = v.frames;
        await rt.exec(ns, ['open', 'data:text/html,<title>after</title><h1>after the drop</h1>'], { dir: path.join(D, 'prof'), session: ns, extraEnv, timeout: 30000 });
        await v.until((x) => x.frames > f0, 15000);
        ok(v.frames > f0 && v.closed === null, `lane stream-ping (REAL): the viewer that answers its pings keeps its picture after the drop (${v.frames - f0} new frame(s))`);
        try { h.terminate(); } catch { }
      }
      bridge.shutdown(); srv.close();
    } finally {
      // lane H (+ lane L r5): close under the SAME socket root + config the browser was launched with (the daemon lives under extraEnv's socket dir) — without `extraEnv` the close
      // asked another root's daemon and every run leaked this one (and, once the launch worked, its Chrome)
      // lane J: then reap the namespace's daemons, twice: `close --all` may itself start a daemon that registers a beat later
      holdSessions({ env, sessions: sessJ });   // B-1279: once more before its own close
      await boundedStop(rt.closeAll(ns, { dir: path.join(D, 'prof'), extraEnv }), `the driver's close of the runtime leg`);   // r8537: said when it fails
      reapDaemons({ env, sessions: sessJ }); await sleep(600); reapDaemons({ env, sessions: sessJ });
    }
  })().catch((e) => ok(false, 'the real-binary leg threw', e && (e.stack || e.message)));
}

// ═══ ⑤ lane J: TAKEOVER CLICKS LAND WHERE YOU CLICK — the real rung ═══════
// inc-muhgv0fb-9i4u (2026-09-25, owner: "接管浏览器的时候鼠标操作位置不对"): the
// owner took over the agent's ephemeral (rung D, HEADED) browser from a Mac at
// DPR 2 and clicks landed off. Measured cause: 0.32.0's frame metadata and
// status say the CONFIGURED 1280×720; the page is 1280×577 headless and, headed
// on a 2560×1440 screen with no window size, 1265×1277 downscaled into a 713×720
// JPEG — the view letterboxed and scaled by the claim. This leg is the owner's
// path end to end: a worktree server, a session whose spawn pairs name its own
// browser, `vibespace-browser open` (ensureEphemeral → the REAL agent-browser),
// the live view in headless chrome emulated as the owner's client (1920×963,
// DPR 2 and 1, UI scale 100 % and 125 %, the window 1400×800 and 700×900 so the
// picture letterboxes both ways), Take over, a REAL click where grid cell
// (10,5) is DRAWN (the judge's own object-fit arithmetic over the page's own
// innerWidth/innerHeight) — and the page reports where it landed. The CONTROL
// is the pre-fix mapping in a patched copy of src/browser-stream.js fed the
// same inputs the pre-fix window had (the metadata's claim), sent through the
// same socket: the owner's offset, measured. Then a new tab and a resized
// viewport. SKIPs with evidence without chrome / dtach / the real binary / Xvfb.
console.log('— ⑤ lane J: the real rung — a real agent browser (headless and headed), the live view as the owner\'s client, a click on grid cell (10,5)');
await (async () => {
  const REAL_AB = (() => { try { const r = F.binaryResolver('agent-browser', process.env); return r ? r() : null; } catch { return null; } })();
  let abVer = null; if (REAL_AB) { try { abVer = execFileSync(REAL_AB, ['--version'], { env: driverEnv(process.env, { tmp: RUN_TMP, roots: [ROOT], home: path.join(ROOT, 'probe-home'), runnerNames: false }), encoding: 'utf8', timeout: 10000 }).trim(); } catch { } }   // B-1279 (主开发 r8939 (2)/(3)): through the one scrub, a home under the run's own folder, none of the runner's names
  const XVFB = ['/usr/bin/Xvfb', '/usr/local/bin/Xvfb'].find((p) => fs.existsSync(p)) || null;
  const realBrowsers = path.join(os.homedir(), '.agent-browser', 'browsers');
  if (!CHROME) return skip('⑤ no chrome/chromium for the client');
  if (!dtachOk) return skip('⑤ dtach is not installed — a local session cannot be created here');
  if (!REAL_AB || !abVer) return skip(`${DRIVER.skip} ⑤ the real agent-browser is not resolvable here (${REAL_AB || 'only the VibeSpace shim / nothing on PATH'})`);
  if (!/\b0\.(3[2-9]|[4-9]\d)\.|\b[1-9]\d*\./.test(abVer)) return skip(`⑤ agent-browser ${abVer} is below 0.32 — no stream server`);
  // lane fleet-image-2 (the fleet image bakes agent-browser 0.38.1 and no ~/.agent-browser/browsers): with no browser
  // installed under its home, agent-browser launches the system Chrome / Chromium it finds (measured on 0.38.1: the
  // Debian chromium 154 of the fleet image) or answers "Chrome not found" — it never downloads one. The leg links the
  // installed browsers when there are some, else runs on that system browser.
  const installedBrowsers = fs.existsSync(realBrowsers);
  console.log(`  ⑤ the agent's own browser: ${installedBrowsers ? `the one installed under ${realBrowsers}` : 'the system Chrome / Chromium agent-browser finds (no installed browser under ' + realBrowsers + ')'}`);
  const M = mutantCopies('browser-live', repo);
  // THE CONTROL: the pre-fix belief — "the frame's metadata IS the frame" — as ONE edit to frameGeometry in a patched
  // copy of src/browser-stream.js: the claim becomes both the picture (the letterbox) and the page (the scale). The
  // control runs the fixed client's own two calls (frameGeometry → pointerToDevice) through the patched module.
  const SRC = fs.readFileSync(path.join(repo, 'src/browser-stream.js'), 'utf8');
  const S0 = M.load('src/browser-stream.js', editAnchor(SRC, '  const pw = posNum(picW), ph = posNum(picH);\n', '  if (meta && meta.width && meta.height) return { picW: meta.width, picH: meta.height, cssW: meta.width, cssH: meta.height, source: \'metadata\' };\n  const pw = posNum(picW), ph = posNum(picH);\n', "src/browser-stream.js"));
  { const arg = { picW: 713, picH: 720, page: { clientWidth: 1265, clientHeight: 1277 }, meta: { width: 1280, height: 720 } };
    ok(S0.frameGeometry(arg).cssW === 1280 && S0.frameGeometry(arg).picW === 1280 && S.frameGeometry(arg).cssW === 1265 && S.frameGeometry(arg).picW === 713, 'control: the patched copy really believes the metadata (census of the patch: 1280×720 for the picture AND the page)', JSON.stringify([S0.frameGeometry(arg), S.frameGeometry(arg)])); }
  const HOME5 = scratchHome('browser-live-real', fs); EXTRA_ROOTS.push(HOME5);
  const cleanupHome5 = () => { try { fs.rmSync(HOME5, { recursive: true, force: true }); } catch { } };
  process.on('exit', cleanupHome5);
  fs.mkdirSync(path.join(HOME5, '.agent-browser'), { recursive: true });
  if (installedBrowsers) fs.symlinkSync(realBrowsers, path.join(HOME5, '.agent-browser', 'browsers')); // the INSTALLED browser, read-only use; never a download, never the owner's profiles
  const D5 = path.join(ROOT, 'real5'); const BIN5 = path.join(D5, 'bin'); const ENVS = path.join(D5, 'envs'); fs.mkdirSync(BIN5, { recursive: true }); fs.mkdirSync(ENVS, { recursive: true });
  const SID5 = crypto.randomUUID();
  const hook5 = JSON.stringify({ type: 'system', subtype: 'hook_started', session_id: SID5, hook_name: 'SessionStart' });
  const init5 = JSON.stringify({ type: 'system', subtype: 'init', session_id: SID5, cwd: D5, model: 'claude-fable-5', apiKeySource: 'none', tools: [], mcp_servers: [] });
  // the fake claude writes its whole environment (the spawn pairs + the session token) where the suite can read it
  // (a SESSION only: the server's own probes of the CLI get a version line and an exit — a probe that sleeps outlives the suite)
  // lane J r2 (⑥): the agent QUEUES an approval for a browser page command at spawn (a tool_use + the CLI's
  // can_use_tool control_request — the claude stream-json shapes), and everything the server writes to its stdin
  // (the stale deny) is kept as evidence in <pid>.stdin
  const toolUse5 = JSON.stringify({ type: 'assistant', message: { id: 'msg_lj2_click', type: 'message', role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id: 'toolu_lj2_click', name: 'Bash', input: { command: 'vibespace-browser click @e3', description: 'Press the button' } }], stop_reason: null, usage: { input_tokens: 1, output_tokens: 1 } }, parent_tool_use_id: null, session_id: SID5 });
  const ctlReq5 = JSON.stringify({ type: 'control_request', request_id: 'req_lj2_click', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'vibespace-browser click @e3', description: 'Press the button' }, permission_suggestions: [], tool_use_id: 'toolu_lj2_click' } });
  fs.writeFileSync(path.join(BIN5, 'claude'), `#!/bin/sh\ncase " $* " in *" --output-format "*) ${envWriteLine(ENVS)}; sleep 1; printf '%s\\n%s\\n%s\\n%s\\n' '${hook5}' '${init5}' '${toolUse5}' '${ctlReq5}'; exec cat > "${ENVS}/$$.stdin";; esac\necho '2.1.281 (Claude Code)'\n`, { mode: 0o755 });
  // the grid page + the collector: the page reports its own viewport and every mousedown, same-origin (loopback)
  const vps = new Map(), clicks = [], kbds = new Map();
  const vpLog = new Map();   // 主开发 r9242: the page's own window / viewport / screen at load and at every resize, n → [{ k, t, iw, ih, ow, oh, sw, sh, dpr }]
  // B-b122 (the .189 heavy red "the page held 'tomsmit'", 'h' long landed): every report is its OWN fetch, so two in
  // flight ARRIVE in any order and the last ARRIVAL used to win. The page stamps each report (its load's timeOrigin + a
  // per-page count, taken when the report is MADE); a state keeps only the NEWEST, and `same` counts the page reports in
  // a row that carried one value — the form re-says its value every 250 ms, so a typed value is judged once the page SAID
  // it twice (the settle), never on one arrival.
  const STAMP = "const O=performance.timeOrigin;let Q=0;const rep=(p)=>fetch(p+'&o='+O+'&q='+(++Q),{cache:'no-store'}).catch(()=>{});";
  const newest = new Map();
  const fresh = (kind, sp, v) => { const n = sp.get('n'), o = Number(sp.get('o')) || 0, q = Number(sp.get('q')) || 0, k = kind + ':' + n, cur = newest.get(k); if (cur && (o < cur.o || (o === cur.o && q <= cur.q))) return false; newest.set(k, { o, q, v, same: cur && cur.o === o && cur.v === v ? cur.same + 1 : 1, at: Date.now() }); return true; };
  // lane J r2 (⑥): a form page — an input at page (20,20) 300×40 reporting every value it holds, and every mousedown
  const form = (n) => `<!doctype html><title>form ${n}</title><style>html,body{margin:0;background:#fff}</style><input id=u autocomplete=off style="position:absolute;left:20px;top:20px;width:300px;height:40px;font-size:18px;box-sizing:border-box"><script>const N=${JSON.stringify(n)};${STAMP}const u=document.getElementById('u');const kv=()=>rep('/kbd?n='+N+'&v='+encodeURIComponent(u.value));u.addEventListener('input',kv);setInterval(kv,250);addEventListener('mousedown',(e)=>rep('/click?n='+N+'&x='+e.clientX+'&y='+e.clientY));const vp=()=>rep('/vp?n='+N+'&w='+innerWidth+'&h='+innerHeight+'&dpr='+devicePixelRatio);addEventListener('load',vp);addEventListener('resize',vp);setInterval(vp,1500);</script>`;
  const grid = (n) => `<!doctype html><title>grid ${n}</title><style>html,body{margin:0;height:100%;overflow:hidden;background:#fff}body{background-image:linear-gradient(#999 1px,transparent 1px),linear-gradient(90deg,#999 1px,transparent 1px);background-size:50px 50px}</style><script>const N=${JSON.stringify(n)};${STAMP}const vp=()=>rep('/vp?n='+N+'&w='+innerWidth+'&h='+innerHeight+'&dpr='+devicePixelRatio);addEventListener('load',vp);addEventListener('resize',vp);setInterval(vp,1500);const vpx=(k)=>rep('/vpx?n='+N+'&k='+k+'&t='+Math.round(performance.timeOrigin+performance.now())+'&iw='+innerWidth+'&ih='+innerHeight+'&ow='+outerWidth+'&oh='+outerHeight+'&sw='+screen.width+'&sh='+screen.height+'&dpr='+devicePixelRatio);addEventListener('load',()=>vpx('load'));addEventListener('resize',()=>vpx('resize'));addEventListener('mousedown',(e)=>rep('/click?n='+N+'&x='+e.clientX+'&y='+e.clientY));</script>`;
  const col = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/grid') { res.setHeader('Content-Type', 'text/html'); res.end(grid(u.searchParams.get('n') || '')); return; }
    if (u.pathname === '/form') { res.setHeader('Content-Type', 'text/html'); res.end(form(u.searchParams.get('n') || '')); return; }
    if (u.pathname === '/kbd' && fresh('kbd', u.searchParams, u.searchParams.get('v'))) kbds.set(u.searchParams.get('n'), u.searchParams.get('v'));
    if (u.pathname === '/vp' && fresh('vp', u.searchParams, ['w', 'h', 'dpr'].map((k) => u.searchParams.get(k)).join())) vps.set(u.searchParams.get('n'), { w: Number(u.searchParams.get('w')), h: Number(u.searchParams.get('h')), dpr: Number(u.searchParams.get('dpr')), at: Date.now() });
    if (u.pathname === '/vpx') { const n = u.searchParams.get('n'), a = vpLog.get(n) || []; if (a.length < 40) a.push({ k: u.searchParams.get('k'), t: Number(u.searchParams.get('t')) || null, ...Object.fromEntries(['iw', 'ih', 'ow', 'oh', 'sw', 'sh', 'dpr'].map((x) => [x, Number(u.searchParams.get(x))])) }); vpLog.set(n, a); }
    if (u.pathname === '/click') clicks.push({ n: u.searchParams.get('n'), x: Number(u.searchParams.get('x')), y: Number(u.searchParams.get('y')), at: Date.now() });
    res.statusCode = 204; res.end();
  });
  const CP = await freePort(); await new Promise((r) => col.listen(CP, '127.0.0.1', r));
  const procs5 = [];
  const sess5 = [], createdIds = []; let env5 = null;   // B-1279: the sessions' own pairs and the env their driver ran in
  let wsKill = null; // the leg's own ws: its sessions are KILLED through the server before it goes (a dtach session outlives a SIGKILLed server by design)
  let xvfb = null, DISPLAY_N = null;
  const results = [];
  try {
    const wt = path.join(ROOT, 'wt5');
    execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', env: gitEnvFrom(process.env) }); worktrees.add(wt);
    for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
    if (XVFB) {
      // our own X server, 2560×1440 like the owner's screen; Xvfb picks a free display itself (-displayfd) and is ended
      // with SIGTERM so it removes its own lock (a SIGKILL strands /tmp/.X<n>-lock for every later run)
      xvfb = spawn(XVFB, ['-displayfd', '3', '-screen', '0', '2560x1440x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'], env: driverEnv({ ...process.env }, { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG, runnerNames: false }) });
      procs.add({ kill: () => { try { xvfb.kill('SIGTERM'); } catch { } } }); holdKid(xvfb, '⑤\'s own Xvfb');
      const d = await new Promise((res) => { let b = ''; xvfb.stdio[3].on('data', (x) => { b += x; if (/\n/.test(b)) res(b.trim()); }); xvfb.on('exit', () => res(null)); setTimeout(() => res(null), 10000); });
      DISPLAY_N = d && /^\d+$/.test(d) ? Number(d) : null;
    }
    const PATH5 = `${BIN5}:${path.dirname(REAL_AB)}:${path.dirname(process.execPath)}:/usr/bin:/bin`;
    const baseEnv = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k, v]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY')), { roots: [ROOT], tmp: RUN_TMP, xdg: RUN_XDG });
    // B-1279 (主开发 r8061): the daemons' socket root is the run's OWN runtime folder (never the machine's XDG_RUNTIME_DIR), so the
    // keeper's record and the driver's own answer tie each daemon to ROOT by its socket folder's own path
    const XDG5 = path.join(ROOT, 'x5'); fs.mkdirSync(XDG5, { recursive: true, mode: 0o700 });
    Object.assign(baseEnv, { PATH: PATH5, CLAUDE_CMD: path.join(BIN5, 'claude'), HOME: HOME5, XDG_RUNTIME_DIR: XDG5, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' });
    env5 = baseEnv;
    if (DISPLAY_N !== null) baseEnv.DISPLAY = `:${DISPLAY_N}`; else delete baseEnv.DISPLAY;
    const PORT5 = await freePort();
    let journal = '';
    const srv = spawn('node', ['server.js'], { cwd: wt, env: { ...baseEnv, ...VNC_ENV, PORT: String(PORT5), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
    procs.add(srv); procs5.push(srv);
    srv.stdout.on('data', (d) => { journal += d; }); srv.stderr.on('data', (d) => { journal += d; });
    if (!ok(verdictOf(await until(() => journal.includes('Ready.'), 40000, 100)), '⑤ the worktree server booted (real agent-browser on its PATH)', journal.slice(-600))) return;
    // lane S4: ⑤/⑥ judge the LETTERBOX (the picture vs the page — two sizes): the view must not size the page to its pane
    // (`browser.fitPageToView` off = the page keeps its own size, as for a size the agent chose); the fit is judged by
    // scripts/test-browser-live-fit.mjs on the same rung
    { const r = await fetch(`http://127.0.0.1:${PORT5}/api/settings`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'browser.fitPageToView': false }) }); ok(verdictOf(r.ok), '⑤ setup: browser.fitPageToView off for the letterbox legs'); }
    const wsMain = new WebSocket(`ws://127.0.0.1:${PORT5}/ws`);
    const msgs = []; wsMain.on('message', (d) => { try { msgs.push(JSON.parse(d)); } catch { } });
    await new Promise((r, e) => { wsMain.on('open', r); wsMain.on('error', e); });
    wsKill = wsMain;
    // the client: headless chrome as the owner's Mac (1920×963, DPR 2) — its own port, its own readiness file (launchChrome)
    const ch5 = await launchChrome({ userDataDir: path.join(D5, 'client'), args: ['--window-size=1920,1080'], deadlineMs: chromeDeadline() });
    const chrome = ch5.proc; procs.add(chrome); procs5.push(chrome);
    const target = ch5.target;
    if (!ok(!!target, `⑤ the client chrome exposed a page target (DevToolsActivePort ${ch5.port}, ${ch5.ms} ms)`, JSON.stringify({ ms: ch5.ms, exited: ch5.exited, stderr: ch5.stderr() }))) return;
    const cdp = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
    await new Promise((r) => cdp.on('open', r));
    let seq = 0; const pend = new Map();
    cdp.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
    const send = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); cdp.send(JSON.stringify({ id, method, params })); });
    const evaluate = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval threw'); return r.result?.result?.value; };
    const metrics = (dsf) => send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 963, deviceScaleFactor: dsf, mobile: false });
    /** B-b122: wait for the view's OWN receipt of a transition (its `mode` record, its sent count) — never a fixed nap after the send. */
    const untilQ = async (qf, js, ms = 5000, every = 50) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await qf(js)) return true; await sleep(every); } return !!(await qf(js)); };
    await send('Page.enable'); await send('Runtime.enable');
    await send('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    await metrics(2);
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT5}/` });
    const ready = await (async () => { for (let i = 0; i < 160; i++) { try { if (await evaluate('!!(window.app && window.app.wm && window.app.sidebar)')) return true; } catch { } await sleep(250); } return false; })();
    if (!ok(verdictOf(ready), '⑤ the app booted in the client chrome (1920×963, DPR 2)')) return;
    await evaluate('window.app.ready');
    /** ⑥ lane J r2 on the real rung (headless shape): letterbox pixels, input feedback, THE KEYBOARD, the stale card, and the control. */
    const laneJ2 = async ({ q, clickOnce, created, vb, senv }) => {
      const sid = created.sessionId;
      // ── the letterbox, in PIXELS: the band above the picture (the pane at 700×900, DPR 1, UI 100 %) ──
      const band = async () => {
        await metrics(1);
        await evaluate(`(() => { document.body.style.zoom = ''; document.documentElement.style.removeProperty('--ui-scale'); return true; })()`);
        await q(`const el = w.element; w.gridBounds = null; window.app.wm.focusWindow?.(w.id); el.style.left = '24px'; el.style.top = '12px'; el.style.width = '700px'; el.style.height = '900px'; w.onResize && w.onResize(); return true;`);
        await sleep(400);
        const r = await q(`const c = L.el().querySelector('.browser-live-canvas').getBoundingClientRect(); return { x: c.left, y: c.top, w: c.width, h: c.height };`);
        const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
        return evaluate(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,' + ${JSON.stringify(shot.result && shot.result.data || '')}; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const W = c.width, H = c.height; const d = x.getImageData(0, 0, W, H).data; const px = (xx, yy) => { const i = (yy * W + xx) * 4; return [d[i], d[i + 1], d[i + 2]]; }; const cx = Math.floor(W * 0.37); const white = (p) => p[0] > 235 && p[1] > 235 && p[2] > 235; let top = -1, bottom = -1; for (let yy = 0; yy < H; yy++) if (white(px(cx, yy))) { if (top < 0) top = yy; bottom = yy; } return { W, H, top, bottom, above: top, below: bottom < 0 ? H : H - 1 - bottom }; })()`);
        // the page is a white grid (#999 lines every 50 page px); the pane's own background, the focus ring and the
        // bar are not white — so the first and last WHITE rows of one column are the drawn picture's top and bottom
      };
      const b1 = await band();
      ok(gateOf(b1) && b1.top >= 0 && b1.above <= 3 && b1.below > 100, `⑥ the letterbox measured in pixels: the picture starts ${b1 && b1.above} px from the pane's top (a ${b1 && b1.W}×${b1 && b1.H} pane; ${b1 && b1.below} px of spare room all BELOW it, none above)`, JSON.stringify(b1));
      await q(`L.img().style.objectPosition = '50% 50%'; return true;`); // CONTROL: the pre-fix CSS (object-fit's centred default)
      const b0 = await band();
      await q(`L.img().style.objectPosition = ''; return true;`);
      ok(gateOf(b0) && b0.above > 100 && Math.abs(b0.above - b0.below) <= 6, `⑥ control: the pre-fix centred picture measures ${b0 && b0.above} px of band ABOVE and ${b0 && b0.below} below with the same measure (the study's "a third of the pane")`, JSON.stringify(b0));
      // ── a form page; the user takes over and clicks its input ──
      await q('L.send({ type: "handback" }); return true;');
      await untilQ(q, 'return L.state().mode !== "takeover"'); // the handback's own mode record: the agent's `open` is never refused browser_paused by a late one
      const fr0 = await q('return L.state().frames');
      const fo = await vb(['open', `http://127.0.0.1:${CP}/form?n=kb1`]);
      await until(() => vps.has('kb1'), 20000, 100);
      ok(gateOf(fo.ok) && verdictOf(vps.has('kb1')), `⑥ the agent opened a form page (${vps.get('kb1') ? vps.get('kb1').w + '×' + vps.get('kb1').h : 'no report'})`, (fo.stderr || fo.stdout).slice(0, 300));
      await (async () => { for (let i = 0; i < 60; i++) { const g = await q('const g = L.geometry(); return g && { w: g.cssW, h: g.cssH }'); const v = vps.get('kb1'); if (g && v && Math.abs(g.w - v.w) <= 1 && Math.abs(g.h - v.h) <= 1) return; await sleep(150); } })();
      await untilQ(q, `return L.state().frames > ${fr0} && /\\/form\\?n=kb1/.test(L.state().url || '')`, 5000, 100); // a frame drawn after the form page's navigation (the view's own url + frame count)
      await q('L.send({ type: "takeover" }); return true;');
      const mineAgain = await (async () => { for (let i = 0; i < 50; i++) { if (await q('return L.state().mode === "takeover" && L.state().mine && L.ownsKeyboard()')) return true; await sleep(100); } return false; })();
      ok(verdictOf(mineAgain), '⑥ Take over ⇒ this view OWNS the keyboard (the claim, the ring, "Typing goes to the browser")');
      // ⑧ the owner's ruling (2026-09-27): the agent's verb while the user drives is refused — and goes on the handback's re-run list
      const snap8 = await vb(['snapshot'], 30000);
      ok(!snap8.ok && gateOf(/\[browser_paused\]/.test(snap8.stderr)) && verdictOf(/what to re-run/.test(snap8.stderr)), '⑧ the agent\'s `snapshot` while the user drives is refused [browser_paused] (it did not run) — the CLI says the handback names what to re-run', (snap8.stderr || '').slice(0, 400));
      const own0 = await q(`const s = L.state(); return { chip: s.kbdChip, ring: L.el().classList.contains('kbd-owned'), sink: document.activeElement === L.kbd(), text: L.el().querySelector('.browser-live-kbd-chip').textContent };`);
      // verify S2 r3 (r2 F3): this rung is a DIRECT lease (the ephemeral browser's own stream, `via:'stream'`) — the chip claims only what the last delivered receipt proved: "Typing is sent to the browser" (a mediated lease says "goes" — test-browser-identity 5)
      ok(gateOf(own0.chip) && gateOf(own0.ring) && gateOf(own0.sink) && verdictOf(/Typing (is sent|goes) to the browser/.test(own0.text)), `⑥ …the bar says "${own0.text}" (a direct lease: "is sent" — VibeSpace sees its own write, not the page's answer), the picture wears the ring, and focus sits in the view's own sink`, JSON.stringify(own0));
      const sent0 = await q('return L.state().sent');
      const hit = await clickOnce({ dsf: 1, scale: 1, win: [1000, 800], px: 170, py: 40, n: 'kb1' });
      ok(!hit.lost && hit.off <= 2, `⑥ a click on the form's input lands on it (${hit.lost ? 'LOST' : `(${hit.x},${hit.y}), off ${hit.off.toFixed(1)} px`})`);
      const fb = await q(`const s = L.state(); const rp = s.ripples[s.ripples.length - 1] || null; const canvas = L.el().querySelector('.browser-live-canvas'); const cr = canvas.getBoundingClientRect(); const d = L.drawn(); const g = L.geometry(); const exp = { left: (d.left + 170 * d.width / g.cssW - cr.left) * canvas.clientWidth / cr.width, top: (d.top + 40 * d.height / g.cssH - cr.top) * canvas.clientHeight / cr.height }; return { rp, exp, echo: s.echo, sent: s.sent, you: s.youShown, youPt: s.youPt };`);
      ok(gateOf(fb.rp) && Math.abs(fb.rp.x - 170) <= 2 && Math.abs(fb.rp.y - 40) <= 2 && Math.abs(fb.rp.left - fb.exp.left) <= 2 && Math.abs(fb.rp.top - fb.exp.top) <= 2,
        `⑥ the click RIPPLES at the page point it was sent to — (${fb.rp && fb.rp.x},${fb.rp && fb.rp.y}) drawn at (${fb.rp && Math.round(fb.rp.left)},${fb.rp && Math.round(fb.rp.top)}) in the picture, where the page got it`, JSON.stringify(fb));
      ok(fb.sent === sent0 + 1 && gateOf(/^input sent · \d+$/.test(fb.echo || '')) && gateOf(fb.you) && gateOf(fb.youPt) && Math.abs(fb.youPt.x - 170) <= 2, `⑥ …the bar echoes "${fb.echo}" and the "you" marker shows where the page has your pointer`, JSON.stringify(fb));
      // ── the steal: the session's chat window is ATTACHED (session-lifecycle: chatView.focus()), then its composer focused by hand ──
      const composerQ = `const cw = [...window.app.wm.windows.values()].find((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(sid)}); const cv = cw && window.app.sessions.get(cw.id); const ta = cv && cv._chatInput && cv._chatInput._textarea;`;
      const steal = async () => {
        await evaluate(`(() => { const has = [...window.app.wm.windows.values()].some((x) => x.type === 'chat' && window.app.sessions.get(x.id) && window.app.sessions.get(x.id).sessionId === ${JSON.stringify(sid)}); if (!has) window.app.attachSession(${JSON.stringify(sid)}, 'live-hl', ${JSON.stringify(D5)}, { mode: 'chat', backend: 'claude' }); return true; })()`);
        const hasComposer = await (async () => { for (let i = 0; i < 100; i++) { if (await evaluate(`(() => { ${composerQ} return !!ta; })()`)) return true; await sleep(150); } return false; })();
        await sleep(500);
        // the attach path's own call (session-lifecycle.js), then a raw focus on the composer (the ~70 other .focus() sites)
        const after1 = await evaluate(`(() => { ${composerQ} cv.focus(); return { onComposer: document.activeElement === ta, cls: document.activeElement && document.activeElement.className }; })()`);
        const after2 = await evaluate(`(async () => { ${composerQ} ta.focus(); await new Promise((r) => setTimeout(r, 50)); return { onComposer: document.activeElement === ta, cls: document.activeElement && document.activeElement.className }; })()`);
        return { hasComposer, after1, after2 };
      };
      const st1 = await steal();
      ok(verdictOf(st1.hasComposer), '⑥ the session\'s chat window is attached — a live composer exists on the page');
      ok(!st1.after1.onComposer && !st1.after2.onComposer && verdictOf(/browser-live-kbd/.test(st1.after2.cls || '')), `⑥ neither the attach's chatView.focus() nor a raw composer.focus() takes the keyboard while you drive (focus is back in "${st1.after2.cls}")`, JSON.stringify(st1));
      const rc = await q('return L.state().reclaims');
      ok(rc >= 1, `⑥ …the raw focus was RECLAIMED (${rc} reclaim(s)) — the backstop for every focus site the guard does not sit on`);
      // ── type into the CLIENT: real key events, an IME commit, a paste ──
      const typeKeys = async (text) => { for (const ch of text) { const up = ch.toUpperCase(); await send('Input.dispatchKeyEvent', { type: 'keyDown', key: ch, code: 'Key' + up, text: ch, unmodifiedText: ch, windowsVirtualKeyCode: up.charCodeAt(0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: 'Key' + up, windowsVirtualKeyCode: up.charCodeAt(0) }); } };
      /** B-b122: the page SAID `want` in two reports in a row (the newest by the page's own stamp) — or the deadline, naming what it said last. */
      const pageSaid = async (n, want, ms) => { const said = () => { const c = newest.get('kbd:' + n); return !!c && c.v === want && c.same >= 2; }; await until(said, ms, 25); const c = newest.get('kbd:' + n); if (!said()) console.error(`    ⑥ settle: the page's input last said ${JSON.stringify(c ? c.v : null)} (${c ? c.same : 0} report(s) in a row), not ${JSON.stringify(want)}`); return said(); };
      const sentK = await q('return L.state().sent');
      await typeKeys('tomsmith');
      // the settle the assertion is about: the view's own count says the LAST key left it (8 acts), then the page's
      // input says "tomsmith" in two reports in a row — never the first arrival (.189: a stale 'tomsmit' arrived last)
      if (!(await untilQ(q, `return L.state().sent >= ${sentK} + 8`, 8000, 25))) console.error(`    ⑥ settle: the view sent ${(await q('return L.state().sent')) - sentK} of the 8 keys`);
      await pageSaid('kb1', 'tomsmith', 8000);
      const comp1 = await evaluate(`(() => { ${composerQ} return ta ? ta.value : null; })()`);
      ok(kbds.get('kb1') === 'tomsmith' && comp1 === '', `⑥ "tomsmith" typed with the composer attached and focused by hand: the PAGE's input holds "${kbds.get('kb1')}", the chat composer holds ${JSON.stringify(comp1)} — nothing typed while you drive reaches a chat box`);
      await send('Input.imeSetComposition', { text: 'にほん', selectionStart: 3, selectionEnd: 3 }).catch(() => null);
      await send('Input.insertText', { text: '日本' });
      await pageSaid('kb1', 'tomsmith日本', 6000);
      await evaluate(`(() => { const dt = new DataTransfer(); dt.setData('text/plain', '!Pw'); (document.activeElement || document.body).dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); return true; })()`);
      await pageSaid('kb1', 'tomsmith日本!Pw', 6000);
      const comp2 = await evaluate(`(() => { ${composerQ} return ta ? ta.value : null; })()`);
      ok(kbds.get('kb1') === 'tomsmith日本!Pw' && comp2 === '', `⑥ an IME commit ("日本") and a paste ("!Pw") reach the page as TEXT (${JSON.stringify(kbds.get('kb1'))}); the composer is still ${JSON.stringify(comp2)}`);
      const fin = await q('const s = L.state(); return { sent: s.sent, echo: s.echo }');
      ok(fin.sent >= sent0 + 11, `⑥ every act was echoed: ${fin.sent - sent0} input(s) sent since the takeover ("${fin.echo}")`);
      // ── the stale card, where the user looks ──
      const card = await (async () => { for (let i = 0; i < 40; i++) { const c = await evaluate(`(() => { ${composerQ} const el = cw && cw.element.querySelector('.chat-permission-stale'); return el ? el.textContent : null; })()`); if (c) return c; await sleep(150); } return null; })();
      ok(gateOf(card) && gateOf(/Not run — you took over the browser, so this step went stale/.test(card)) && !(await evaluate(`(() => { ${composerQ} return !!(cw && cw.element.querySelector('.chat-perm-allow')); })()`)),
        `⑥ the chat card of the queued click says so — "${card}" — and offers no Allow`);
      // ── CONTROL: the same client with the keyboard owner neutered (one edit, rebuilt here) ⇒ the composer gets it ──
      // integration 2.369.192: a Hand back is waited for by its OWN records — the view's mode record (it left takeover) and the
      // announcer's journal line for it (delivered, or not, with the carrier it chose) — never a fixed nap (was 300 + 900 ms)
      const handedBack = async (j0) => {
        const viewSaid = await untilQ(q, 'return L.state().mode !== "takeover"', 8000, 50);
        const annSaid = await until(() => /\[browser\] handback \(explicit\) for [^\n]*: /.test(journal.slice(j0)), 8000, 50); // every outcome of the announcer logs this head (delivered / not / the carrier)
        if (!viewSaid || !annSaid) console.error(`    ⑧ settle: the Hand back's records — view mode record ${viewSaid ? 'seen' : 'MISSING'}, announcer line ${annSaid ? 'seen' : 'MISSING'}`);
        return viewSaid && annSaid;
      };
      const jHb8 = journal.length;
      await q('L.send({ type: "handback" }); return true;');
      // ⑧ THE HANDBACK REMINDS (the owner's ruling): the explicit Hand back's words end "Re-run what was interrupted: snapshot" — said ONCE
      await handedBack(jHb8);
      const pc8 = senv ? await fetch(senv.VIBESPACE_API + '/api/agent/prompt-context', { headers: { Authorization: 'Bearer ' + senv.VIBESPACE_SESSION_TOKEN } }).then((r) => r.json()).catch((e) => ({ error: e.message })) : { error: 'no session env' };
      const ctx8 = String((pc8 && pc8.context) || '');
      const inCtx8 = (ctx8.match(/Re-run what was interrupted: snapshot/g) || []).length;
      const cards8 = await evaluate(`(() => { ${composerQ} return cw ? [...cw.element.querySelectorAll('.chat-peer-message, .chat-vs-notice')].map((e) => [...e.children].map((c) => c.textContent).join(' ')).filter((t) => /Re-run what was interrupted: snapshot/.test(t)) : []; })()`);
      ok((inCtx8 === 1) || (inCtx8 === 0 && cards8.length === 1), `⑧ the explicit Hand back reminds the agent ONCE: "Re-run what was interrupted: snapshot" — ${inCtx8 ? 'in its next prompt\'s context (the delivery was held: one carrier, the stash)' : cards8.length ? 'delivered into the conversation' : 'NOWHERE'} (context ×${inCtx8}, cards ×${cards8.length})`, ctx8.slice(0, 700));
      // ⑧ a NEW cycle with the chat window attached and loaded (the everyday shape: the chat beside the live view): the agent's
      // `wait` is IN FLIGHT when the user takes over — the card says so in the conversation, the command ends
      // [browser_interrupted], and the handback reminds the agent to re-run it
      const chatMsgs = () => evaluate(`(() => { ${composerQ} return cw ? [...cw.element.querySelectorAll('.chat-peer-message, .chat-vs-notice')].map((e) => [...e.children].map((c) => c.textContent).join(' ').replace(/\\s+/g, ' ')) : null; })()`); // integration 2.369.192: S3 renders VibeSpace's own card as `.chat-vs-notice` ("VibeSpace · <what happened>"), a peer's as `.chat-peer-message`; head and body joined by a space (a folded body is in the DOM)
      const cardsBefore = (await chatMsgs()) || [];
      const wait8 = vb(['wait', '4000'], 60000);
      await sleep(1500);
      await q('L.send({ type: "takeover" }); return true;');
      const took8 = await (async () => { for (let i = 0; i < 50; i++) { if (await q('return L.state().mode === "takeover" && L.state().mine')) return true; await sleep(100); } return false; })();
      // …and the live view's own toast says what the takeover interrupted (the human's words, t()-wrapped — the bundle's English here)
      const toast8 = await (async () => { for (let i = 0; i < 30; i++) { const t = await evaluate(`(() => { const s = document.getElementById('global-toasts'); return s ? s.textContent : ''; })()`); if (/agent operation\(s\) interrupted: wait/.test(t)) return t; await sleep(100); } return null; })();
      ok(!!toast8 && verdictOf(/You took over — 1 agent operation\(s\) interrupted: wait\. The agent waits until you hand back/.test(toast8)), `⑧ the live view's toast names what the takeover interrupted: "${toast8 ? toast8.replace(/\s+/g, ' ').slice(0, 160) : 'none'}"`);
      const tcard8 = await (async () => { for (let i = 0; i < 60; i++) { const c = ((await chatMsgs()) || []).slice(cardsBefore.length).filter((t) => /The user took over your browser; /.test(t)); if (c.length) return c; await sleep(150); } return null; })();
      ok(gateOf(took8) && gateOf(tcard8) && tcard8.length === 1 && gateOf(/The user took over your browser; 1 operation was interrupted: wait\. Wait for the handback, then run it again\./.test(tcard8[0])) && verdictOf(/(^|\s)VibeSpace · The user took over your browser/.test(tcard8[0])), `⑧ the TAKEOVER TELLS: the conversation shows VibeSpace's card at once — "${tcard8 ? tcard8[0].slice(0, 220) : 'none'}" (the agent's \`wait\`, in flight on the trace, named; nothing delivered, no billed turn)`, JSON.stringify(((await chatMsgs()) || []).slice(-4)) + '\n' + (journal || '').split('\n').filter((l) => /\[browser\] .*(takeover|took over)/.test(l)).slice(-3).join('\n'));
      const w8 = await wait8;
      ok(!w8.ok && gateOf(/\[browser_interrupted\]/.test(w8.stderr)) && gateOf(/The user took over your window of this browser — your operation was interrupted/.test(w8.stderr)) && verdictOf(/ran to its end/.test(w8.stderr)), '⑧ the `wait` the takeover caught ends [browser_interrupted] (exit 1): THE sentence, and — the ephemeral browser has no proxy — that it ran to its end while the user drove', (w8.stderr || '').slice(-500));
      const jHb9 = journal.length;
      await q('L.send({ type: "handback" }); return true;');
      const toast9 = await (async () => { for (let i = 0; i < 30; i++) { const t = await evaluate(`(() => { const s = document.getElementById('global-toasts'); return s ? s.textContent : ''; })()`); if (/it was told to re-run: wait/.test(t)) return t; await sleep(100); } return null; })();
      ok(!!toast9 && verdictOf(/Control handed back to the agent — it was told to re-run: wait/.test(toast9)), `⑧ the Hand back's toast says what the agent was told to re-run: "${toast9 ? toast9.replace(/\s+/g, ' ').slice(-120) : 'none'}"`);
      await handedBack(jHb9); // integration 2.369.192: the Hand back's own records, never a 900 ms nap
      const pc9 = await fetch(senv.VIBESPACE_API + '/api/agent/prompt-context', { headers: { Authorization: 'Bearer ' + senv.VIBESPACE_SESSION_TOKEN } }).then((r) => r.json()).catch((e) => ({ error: e.message }));
      const ctx9 = String((pc9 && pc9.context) || '');
      ok((ctx9.match(/Re-run what was interrupted: wait/g) || []).length === 1 && (ctx9.match(/The user handed your browser back to you after/g) || []).length === 1, '⑧ …and its explicit Hand back reminds the agent ONCE: "Re-run what was interrupted: wait" in its next prompt (one carrier — never the stash AND a notice)', ctx9.slice(0, 700));
      const hcard9 = await (async () => { for (let i = 0; i < 40; i++) { const c = ((await chatMsgs()) || []).filter((t) => /Re-run what was interrupted: wait/.test(t)); if (c.length) return c; await sleep(150); } return null; })();
      ok(gateOf(hcard9) && hcard9.length === 1, '⑧ …the words the agent was given show in the conversation once (the held delivery\'s card at the drain)', JSON.stringify(((await chatMsgs()) || []).slice(-3)));
      const KO = path.join(wt, 'src/lib/keyboard-owner.js');
      const koSrc = fs.readFileSync(KO, 'utf8');
      const mark = 'export function keyboardOwner() {\n';
      if (!ok(koSrc.split(mark).length === 2, '⑥ control setup: keyboard-owner.js carries its owner function exactly once')) return;
      fs.copyFileSync(path.join(wt, 'public/bundle.js'), path.join(wt, 'public/bundle.js.lanej2'));
      fs.writeFileSync(KO, koSrc.replace(mark, mark + '  return null; // NEGATIVE CONTROL: nobody owns the keyboard (the pre-fix client)\n'));
      let built = true; try { execFileSync('npx', ['esbuild', 'src/client.js', '--bundle', '--outfile=public/bundle.js', '--format=iife', '--platform=browser', '--target=es2020', '--loader:.css=css', '--minify'], { cwd: wt, stdio: 'ignore', timeout: 120000 }); } catch { built = false; }
      const restore = async () => {
        fs.writeFileSync(KO, koSrc); fs.copyFileSync(path.join(wt, 'public/bundle.js.lanej2'), path.join(wt, 'public/bundle.js')); fs.rmSync(path.join(wt, 'public/bundle.js.lanej2'), { force: true });
        await send('Page.navigate', { url: `http://127.0.0.1:${PORT5}/` });
        for (let i = 0; i < 160; i++) { try { if (await evaluate('!!(window.app && window.app.wm && window.app.sidebar)')) break; } catch { } await sleep(250); }
        try { await evaluate('window.app.ready'); } catch { }
      };
      try {
        if (!ok(verdictOf(built), '⑥ control: the neutered client was rebuilt')) return;
        await send('Page.navigate', { url: `http://127.0.0.1:${PORT5}/` });
        let up = false; for (let i = 0; i < 160 && !up; i++) { try { up = await evaluate('!!(window.app && window.app.wm && window.app.sidebar)'); } catch { } if (!up) await sleep(250); }
        await evaluate('window.app.ready');
        if (!ok(verdictOf(up), '⑥ control: the neutered client booted')) return;
        await evaluate(`(() => { if (![...window.app.wm.windows.values()].some((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(sid)})) window.app.openBrowserLive({ sessionId: ${JSON.stringify(sid)} }); return true; })()`);
        await (async () => { for (let i = 0; i < 100; i++) { if (await q('return !!(L && L.state().frames >= 1 && L.geometry())')) return; await sleep(150); } })();
        await q('L.send({ type: "takeover" }); return true;');
        await (async () => { for (let i = 0; i < 50; i++) { if (await q('return L.state().mode === "takeover" && L.state().mine')) return; await sleep(100); } })();
        const before = kbds.get('kb1');
        const hitC = await clickOnce({ dsf: 1, scale: 1, win: [1000, 800], px: 170, py: 40, n: 'kb1' });
        const stC = await steal();
        const sentC = await q('return L.state().sent');
        await typeKeys('tomsmith');
        const qEnd = (newest.get('kbd:kb1') || { q: 0 }).q;
        // B-b122: the composer's value read the same twice in a row (its settle); the view's own count says no key left it;
        // and the page SPOKE after the last key (a report made after it) with its old value — positive evidence, no window
        const compC = await (async () => { let last = null; const t0 = Date.now(); while (Date.now() - t0 < 8000) { const v = await evaluate(`(() => { ${composerQ} return ta ? ta.value : null; })()`); if (v && v === last) return v; last = v; await sleep(100); } return last; })();
        const spoke = await until(() => (newest.get('kbd:kb1') || { q: 0 }).q > qEnd, 5000, 25);
        const sentAfterC = await q('return L.state().sent');
        ok(!hitC.lost && gateOf(stC.after1.onComposer) && compC === 'tomsmith' && gateOf(spoke) && sentAfterC === sentC && kbds.get('kb1') === before,
          `⑥ NEGATIVE CONTROL (the keyboard owner neutered — the pre-fix client): the attach puts the caret in the composer and "tomsmith" lands in the CHAT COMPOSER (${JSON.stringify(compC)}) while the page keeps ${JSON.stringify(kbds.get('kb1'))} — the study's password-in-the-chat-box`, JSON.stringify({ hitC, stC, compC, page: kbds.get('kb1'), pageSpokeAfter: spoke, viewSent: sentAfterC - sentC }));
        await evaluate(`(() => { ${composerQ} if (ta) { ta.value = ''; ta.dispatchEvent(new Event('input', { bubbles: true })); } return true; })()`); // never sent: cleared in place
        await q('L.send({ type: "handback" }); return true;');
      } finally { await restore(); }
      // back on the real client for what follows (the headed shape)
      await evaluate(`(() => { if (![...window.app.wm.windows.values()].some((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(sid)})) window.app.openBrowserLive({ sessionId: ${JSON.stringify(sid)} }); return true; })()`);
      await (async () => { for (let i = 0; i < 60; i++) { if (await q('return !!(L && L.state().frames >= 1)')) return; await sleep(150); } })();
    };
    // r14496: the claim the RELEASE's headless stream made before any set — src/browser-fit.js's lane J fact «headless 1280×577 frames
    // under a 1280×720 claim» — planted for the headless control where the live claim equals the picture (it then has a miss to show)
    const RELEASE_CLAIM = { width: 1280, height: 720 };
    const SHAPES = [
      { name: 'headless (the default config)', key: 'hl', config: { headed: false, args: '--no-sandbox,--disable-blink-features=AutomationControlled' } },
      { name: 'HEADED on a 2560×1440 screen (the owner\'s shape)', key: 'hd', config: { headed: true, args: '--no-sandbox,--disable-blink-features=AutomationControlled,--ozone-platform=x11' }, needsDisplay: true },
    ];
    for (const shape of SHAPES) {
      if (shape.needsDisplay && DISPLAY_N === null) { skip(`⑤ ${shape.name}: no Xvfb (or no free display) for a headed browser`); continue; }
      fs.writeFileSync(path.join(HOME5, '.agent-browser', 'config.json'), JSON.stringify({ ...shape.config, args: driverArgs(shape.config.args.split(',')) }));
      const envBefore = new Set(fs.readdirSync(ENVS));
      const nCreated = msgs.filter((m) => m.type === 'created').length;
      wsMain.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd: D5, cols: 80, rows: 24, reqId: 'r5-' + shape.key, name: 'live-' + shape.key }));
      await until(() => msgs.filter((m) => m.type === 'created').length > nCreated, 20000);
      const created = msgs.filter((m) => m.type === 'created').length > nCreated ? msgs.filter((m) => m.type === 'created').at(-1) : null;
      if (!ok(gateOf(created) && verdictOf(created.sessionId), `⑤ ${shape.name}: a chat session was created`, journal.slice(-500))) continue;
      createdIds.push(created.sessionId);
      // verify r5 (B-b122 class) and 主开发 r13186 (pick 4's box row 3300): the fake `claude` wrote its env with a shell `env > $$.env`,
      // so the file EXISTED (truncated, empty) before env finished writing it; a mid-write read was `[]` (once seen under load 11).
      // r5's wait for two names could still take a file without VIBESPACE_API, and then fell back to the first new file. Now the
      // stand-in writes whole (a temporary name, then a rename) and the take is the file that holds THIS conversation's own id and
      // names (scripts/lib/stand-in-env.mjs). A file without them is said, never taken.
      const ownLook = () => ownEnvLook(ENVS, created.sessionId, { before: envBefore, names: [...OWN_NAMES, 'AGENT_BROWSER_SESSION'] });
      await until(() => ownLook().file !== null, 15000, 100);
      const look = ownLook();
      if (!ok(look.file !== null, `⑤ ${shape.name}: the conversation's own environment, written whole by its stand-in, taken by its own id and names`, lookWords(look))) continue;
      const envFile = look.file;
      const stdinFile = path.join(ENVS, envFile.replace(/\.env$/, '.stdin')); // lane J r2: what the server wrote to the fake CLI
      const senv = look.env;
      const pairs = Object.fromEntries(Object.entries(senv).filter(([k]) => k.startsWith('AGENT_BROWSER_')));
      if (pairs.AGENT_BROWSER_SESSION) sess5.push(Object.fromEntries(['AGENT_BROWSER_SESSION', 'AGENT_BROWSER_NAMESPACE', 'AGENT_BROWSER_SOCKET_DIR'].filter((x) => pairs[x]).map((x) => [x, pairs[x]])));
      if (!ok(gateOf(pairs.AGENT_BROWSER_SESSION) && gateOf(senv.VIBESPACE_SESSION_TOKEN) && verdictOf(senv.VIBESPACE_API), `⑤ ${shape.name}: the session was spawned with its own browser pairs (rung ${senv.VIBESPACE_BROWSER_VARIANT || '?'})`, JSON.stringify(Object.keys(pairs)))) continue;
      const vb = (args, timeout = 120000) => new Promise((resolve) => { const { execFile } = require('child_process'); execFile(process.execPath, [path.join(wt, 'data/bin/vibespace-browser'), ...args], { env: { ...baseEnv, ...pairs, VIBESPACE_API: senv.VIBESPACE_API, VIBESPACE_SESSION_TOKEN: senv.VIBESPACE_SESSION_TOKEN }, timeout, encoding: 'utf8' }, (err, stdout, stderr) => resolve({ ok: !err, stdout: String(stdout || ''), stderr: String(stderr || ''), code: err && err.code })); });
      const tag = shape.key + '1';
      const opened = await vb(['open', `http://127.0.0.1:${CP}/grid?n=${tag}`]);
      if (!opened.ok && /exited early|DevToolsActivePort|crash|exit code|Missing X server|cannot open display/i.test(opened.stderr + opened.stdout)) { skip(`⑤ ${shape.name}: the real chromium did not launch here: ${(opened.stderr || opened.stdout).replace(/\s+/g, ' ').slice(0, 200)}`); continue; }
      if (!ok(verdictOf(opened.ok), `⑤ ${shape.name}: \`vibespace-browser open\` started the session's own ephemeral browser on the grid page`, (opened.stderr || opened.stdout).slice(0, 400))) continue;
      await until(() => vps.has(tag), 20000, 100);
      const truth = vps.get(tag);
      if (!ok(gateOf(truth) && truth.w > 0, `⑤ ${shape.name}: the page reports its own viewport (${truth ? truth.w + '×' + truth.h + ' @' + truth.dpr : 'none'})`)) continue;
      // the live view
      const opened2 = await evaluate(`(() => { const w = window.app.openBrowserLive({ sessionId: ${JSON.stringify(created.sessionId)} }); w.gridBounds = null; return !!(w && w._browserLive); })()`);
      ok(verdictOf(opened2), `⑤ ${shape.name}: the live view opened`);
      const q = (js) => evaluate(`(() => { const w = [...window.app.wm.windows.values()].filter((x) => x.type === 'browser-live' && x._browserLive && x._browserLive.state().sessionId === ${JSON.stringify(created.sessionId)})[0]; const L = w && w._browserLive; ${js} })()`);
      const live = await (async () => { for (let i = 0; i < 150; i++) { const st = await q('const g = L && L.geometry(); return L ? { frames: L.state().frames, nat: L.img().naturalWidth, src: g && g.source, claim: L.frameClaim ? L.frameClaim() : null } : null'); if (st && st.frames >= 1 && st.nat > 0 && st.src === 'page') { st.at = Date.now(); return st; } await sleep(200); } return markTimedOut(await q('const g = L && L.geometry(); return L ? { frames: L.state().frames, nat: L.img().naturalWidth, src: g && g.source, err: L.state().error } : null'), 150 * 200, '⑤ the frames of the page'); })();   // a wait that runs out says so (主开发 r1141; test-ci-gate §2p)
      if (!ok(gateOf(live) && live.frames >= 1 && live.src === 'page', `⑤ ${shape.name}: frames drawn and the page's own viewport read (geometry source "${live && live.src}")${live && live.timedOut ? ` — THE STATE NEVER CAME: ${live.timedOut}, so this red is that, not a verdict on the product` : ''}`, JSON.stringify(live))) continue;
      const geo0 = await q('return { g: L.geometry(), claim: L.frameClaim() }'), geoAt = Date.now();
      // 主开发 r9242: THE STREAM's SIZE, MEASURED — the driver (README at 0.38.2: AGENT_BROWSER_STREAM_MAX_WIDTH / _MAX_HEIGHT default to
      // «the viewport», and cap the encoded frame) is handed no stream size by the product (no screencast_start, no stream variable, by
      // the code); what it holds as «the viewport» when its screencast starts decides the claim. Printed: the driver line and every
      // AGENT_BROWSER_STREAM_* handed, the claim at the view's first drawn frame and at this read (the suite's clock), the picture, and
      // the page's own window / viewport / screen at load and at every resize (the page's clock) — and the claim's first read set against
      // the page's first resize
      { const cfg5 = { ...shape.config, args: driverArgs(shape.config.args.split(',')) };   // the line this shape's write above made (§47e: the driver line is named only where it is built)
        const streamNames = Object.fromEntries(Object.entries({ ...baseEnv, ...pairs }).filter(([k]) => /^AGENT_BROWSER_STREAM_/.test(k)));
        const log5 = vpLog.get(tag) || [], firstResize = log5.find((x) => x.k === 'resize') || null;
        const order = !live || !live.at ? 'the first frame\'s time not read' : !firstResize ? 'no resize of the page seen' : (live.at < firstResize.t ? `the claim read ${firstResize.t - live.at} ms BEFORE the page's first resize` : `the claim read ${live.at - firstResize.t} ms AFTER the page's first resize`);
        console.log(`    ⑤ ${shape.name} — THE STREAM's SIZE (主开发 r9242): the driver line ${JSON.stringify(cfg5)}; AGENT_BROWSER_STREAM_* handed ${JSON.stringify(streamNames)}; the claim at the view's first drawn frame ${JSON.stringify(live && live.claim)} (at ${live && live.at}), at the geometry read ${JSON.stringify(geo0.claim)} (at ${geoAt}); the picture ${geo0.g.picW}×${geo0.g.picH}; the page's own reports ${JSON.stringify(log5)}; ${order}`); }
      ok(Math.abs(geo0.g.cssW - truth.w) <= 1 && Math.abs(geo0.g.cssH - truth.h) <= 1, `⑤ ${shape.name}: the view's page size ${Math.round(geo0.g.cssW)}×${Math.round(geo0.g.cssH)} IS the page's (${truth.w}×${truth.h}); the picture is ${geo0.g.picW}×${geo0.g.picH}; the stream's metadata claims ${geo0.claim && geo0.claim.width}×${geo0.claim && geo0.claim.height}`);
      shape.picture = `${geo0.g.picW}×${geo0.g.picH}`; shape.page = `${truth.w}×${truth.h}`; shape.claim = geo0.claim ? `${geo0.claim.width}×${geo0.claim.height}` : '?';
      // ⑥: the approval must be QUEUED before the takeover (the study's order) — judged on its terminal signal, never a
      // sleep: the server's own normalizer published the pending card (the creator's socket hears every `msg` op)
      {
        const queued = () => msgs.some((m) => m.type === 'msg' && m.sessionId === created.sessionId && m.op === 'edit' && m.fields && m.fields.permission && m.fields.permission.requestId === 'req_lj2_click' && !m.fields.permission.resolved);
        await until(queued, 15000, 50);
        ok(verdictOf(queued()), `⑥ ${shape.name}: the agent's approval for \`vibespace-browser click @e3\` is pending on the server (its card published) BEFORE the takeover`);
      }
      await q('L.send({ type: "takeover" }); return true;');
      if (!ok(verdictOf(await (async () => { for (let i = 0; i < 50; i++) { if (await q('return L.state().mode === "takeover" && L.state().mine')) return true; await sleep(100); } return false; })()), `⑤ ${shape.name}: Take over — this viewer drives`)) continue;
      {
        // ⑥ lane J r2: the approval the agent queued at spawn (a browser `click`) is answered STALE by this takeover
        const denied = () => { try { return fs.readFileSync(stdinFile, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).find((x) => x && x.type === 'control_response' && x.response && x.response.request_id === 'req_lj2_click') || null; } catch { return null; } };
        await until(() => !!denied(), 8000, 100);
        const d = denied();
        ok(gateOf(d) && d.response.response.behavior === 'deny' && verdictOf(/^browser_paused — the user took over your browser before this step ran, so it did NOT run/.test(d.response.response.message)),
          `⑥ ${shape.name}: the TAKEOVER answered the approval the agent queued before it (vibespace-browser click @e3) — the CLI's stdin received a deny naming browser_paused, never a stale Allow`, d ? JSON.stringify(d).slice(0, 300) : `stdin: ${fs.existsSync(stdinFile) ? JSON.stringify(fs.readFileSync(stdinFile, 'utf8').slice(0, 300)) : 'no file'} · journal: ${journal.split('\n').filter((l) => /approval|stale|took over|handed back/i.test(l)).slice(-6).join(' | ').slice(0, 1500)}`);
      }
      /** One click where page point (px, py) is DRAWN, by the judge's own object-fit arithmetic over the page's reported viewport. */
      const clickOnce = async ({ dsf, scale, win, px = 525, py = 275, n = tag, control = false }) => {
        await metrics(dsf);
        await evaluate(`(() => { document.body.style.zoom = ${scale} === 1 ? '' : '${scale}'; document.documentElement.style.setProperty('--ui-scale', '${scale}'); return true; })()`);
        // the live window at the requested VIEWPORT size (layout px = viewport px / the UI scale)
        await q(`const s = ${scale}; const el = w.element; w.gridBounds = null; window.app.wm.focusWindow?.(w.id); el.style.left = (24 / s) + 'px'; el.style.top = (12 / s) + 'px'; el.style.width = (${win[0]} / s) + 'px'; el.style.height = (${win[1]} / s) + 'px'; w.onResize && w.onResize(); return true;`);
        // B-b122 sweep: the picture's rect is read once it holds still (the same in two reads in a row), never 250 ms after the resize
        { let prev = null; const tR = Date.now(); while (Date.now() - tR < 3000) { await sleep(50); const cur = await q('const r = L.img().getBoundingClientRect(); return [r.left, r.top, r.width, r.height, L.img().naturalWidth, L.img().naturalHeight].join()'); if (cur === prev) break; prev = cur; } }
        const t0 = vps.get(n);
        const g = await q('const r = L.img().getBoundingClientRect(); const op = getComputedStyle(L.img()).objectPosition; return { left: r.left, top: r.top, width: r.width, height: r.height, natW: L.img().naturalWidth, natH: L.img().naturalHeight, claim: L.frameClaim(), page: L.pageReading(), op };');
        const k = Math.min(g.width / g.natW, g.height / g.natH); const dw = g.natW * k, dh = g.natH * k;
        // 主开发 r14496 (the follow of record 4441 — an open with a size takes that size at once, so the headless stream claims its TRUE size,
        // 1280×577, at every rung and the pre-fix mapping had no miss to show: NOT FORMED at every candidate): the headless shape's control
        // is FORMED BY CONSTRUCTION — where the live claim equals the picture, the claim the RELEASE's stream made for this shape
        // (RELEASE_CLAIM) is planted where the old mapping reads it; the fixed mapping is judged on the live picture as before
        const liveSame = !!g.claim && g.claim.width === g.natW && g.claim.height === g.natH;
        const planted = control && shape.key === 'hl' && liveSame;
        const claimUsed = planted ? RELEASE_CLAIM : g.claim;
        // the judge's own object-fit arithmetic over the RENDERED object-position (the browser's computed CSS — never our
        // LIVE_ALIGN constant): lane J r2 top-aligns the picture, so the drawn picture no longer sits in the element's middle
        const frac = (v, room) => (/%$/.test(v) ? parseFloat(v) / 100 : room ? parseFloat(v) / room : 0.5);
        const [opx = '50%', opy = '50%'] = String(g.op || '').split(/\s+/);
        const cx = g.left + (g.width - dw) * frac(opx, g.width - dw) + px * dw / t0.w, cy = g.top + (g.height - dh) * frac(opy, g.height - dh) + py * dh / t0.h;
        const before = clicks.length; let at = null;
        if (!control) {
          // B-b122 (the .190 heavy red: the control's press was LOST): a press is sent only once the point IS the live
          // picture and the view drives — both in two reads in a row. The boot splash (client.js) fades for 300 ms AFTER
          // app.ready, at opacity 0 over everything, and took the press a freshly reloaded client sent in that window.
          let held = 0, seen = null; const tH = Date.now();
          while (held < 2 && Date.now() - tH < 5000) { seen = await q(`const e = document.elementFromPoint(${cx}, ${cy}); return { on: e === L.img(), drives: L.state().mode === 'takeover' && L.state().mine, top: e ? (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.split(' ')[0] : '')) : 'nothing' };`); held = seen && seen.on && seen.drives ? held + 1 : 0; if (held < 2) await sleep(50); }
          if (held < 2) { console.error(`    clickOnce: page (${px},${py}) of "${n}" was never pressable — at (${Math.round(cx)},${Math.round(cy)}) the top element is ${seen && seen.top}, the view ${seen && seen.drives ? 'drives' : 'does not drive'}`); return { lost: true, covered: seen }; }
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: cx, y: cy });
          await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 });
          await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy, button: 'left', clickCount: 1 });
        } else {
          // the PRE-FIX client: the same pointer through the same two calls of the PATCHED module, sent through the same socket
          const g0 = S0.frameGeometry({ picW: g.natW, picH: g.natH, page: g.page, meta: claimUsed });
          const pre = g0 && S0.pointerToDevice({ clientX: cx, clientY: cy, elRect: { left: g.left, top: g.top, width: g.width, height: g.height }, frameW: g0.cssW, frameH: g0.cssH, picW: g0.picW, picH: g0.picH });
          if (!pre) return { dropped: true, claim: claimUsed && `${claimUsed.width}×${claimUsed.height}`, pic: `${g.natW}×${g.natH}`, planted };
          at = pre;
          await q(`L.send(${JSON.stringify(S.mouseRecord({ kind: 'down', pt: pre }))}); L.send(${JSON.stringify(S.mouseRecord({ kind: 'up', pt: pre }))}); return true;`);
        }
        await until(() => clicks.length > before, 4000, 25);
        const c = clicks.slice(before).find((x) => x.n === n);
        // B-094d: the control's press lands where the OLD mapping's own geometry puts it (`at`, from the claim vs the real picture) — its
        // miss is that geometry's, so its bar is too (never a fixed 20 px: one rung's claim-vs-picture miss is 18 px); the claim rides each result
        const pred = at ? { exp: Math.hypot(at.x - px, at.y - py), at: [at.x, at.y], claim: claimUsed && `${claimUsed.width}×${claimUsed.height}`, pic: `${g.natW}×${g.natH}`, planted } : {};
        return c ? { x: c.x, y: c.y, dx: c.x - px, dy: c.y - py, off: Math.hypot(c.x - px, c.y - py), ...pred } : { lost: true, ...pred };
      };
      for (const dsf of [2, 1]) for (const scale of [1, 1.25]) for (const win of [[1400, 800], [700, 900]]) {
        const fixed = await clickOnce({ dsf, scale, win });
        const pre = await clickOnce({ dsf, scale, win, control: true });
        results.push({ kind: 'combo', shape: shape.name, dsf, scale, win: win.join('×'), fixed, pre });
      }
      const mine = results.filter((r) => r.kind === 'combo' && r.shape === shape.name);
      console.log(`    ⑤ ${shape.name}: page ${shape.page}, picture ${shape.picture}, metadata claims ${shape.claim} — click on grid cell (10,5) = page (525,275):\n` + mine.map((r) => `      DSF ${r.dsf} · UI ${Math.round(r.scale * 100)}% · window ${r.win}: FIXED ${r.fixed.lost ? 'LOST' : `(${r.fixed.x},${r.fixed.y}) off ${r.fixed.off.toFixed(1)}px`} · PRE-FIX ${r.pre.dropped ? 'dropped (mapped outside the picture)' : r.pre.lost ? 'LOST' : `(${r.pre.x},${r.pre.y}) off ${r.pre.off.toFixed(0)}px`}`).join('\n'));
      ok(mine.length === 8 && verdictOf(mine.every((r) => !r.fixed.lost && r.fixed.off <= 2)), `⑤ ${shape.name}: at DPR 2/1 × UI scale 100/125 % × a 1400×800 and a 700×900 window, the click lands within 2 px of the drawn grid cell (worst ${Math.max(...mine.map((r) => (r.fixed.lost ? Infinity : r.fixed.off))).toFixed(1)} px)`, JSON.stringify(mine.filter((r) => r.fixed.lost || r.fixed.off > 2)));
      // a rung proves the old mapping wrong when its press DROPS, or lands where the old geometry predicts (within 3 px) and that point is
      // off the cell by more than twice the fixed mapping's 2-px tolerance — the claim-vs-picture ratio's own miss, measured per rung
      const oldWrong = (p) => p.dropped || (!p.lost && p.exp > 4 && Math.abs(p.off - p.exp) <= 3);
      // 主开发 r9188 (2): THE CONTROL NEEDS A MISS TO SHOW — the pre-fix mapping scales by the stream's CLAIM; when the claim equals the
      // picture at every rung (row 2589: the driver's stream sent the page's own 1265×1277 under a claim of the same size, where rows
      // 2581 / 2585 had 713×720 under the configured 1280×720) the old mapping has no miss to show: the control did not form, said
      // in the tree's skipped-leg form, never a red with nothing wrong
      const claimIsPicture = mine.length > 0 && mine.every((r) => !!r.pre.claim && r.pre.claim === r.pre.pic);
      // r14496: the headless control never stays NOT FORMED — its claim is planted (above); one that still equals the picture (the release's
      // claim IS the picture: nothing to plant) is a RED said by name, never a skip; the headed shape's form stands as before
      if (claimIsPicture && shape.key === 'hl') ok(false, `⑤ ${shape.name}: control — NOT FORMED BY CONSTRUCTION: the planted claim (${RELEASE_CLAIM.width}×${RELEASE_CLAIM.height}, the release's) equals the picture at every rung (${[...new Set(mine.map((r) => r.pre.pic))].join(' / ')}) — the PRE-FIX mapping has no miss to show; a red by name, never a skip`, mine.map((r) => r.pre));
      else if (claimIsPicture) skip(`⑤ ${shape.name}: control — NOT FORMED: the stream's claim equals its picture at every rung (${[...new Set(mine.map((r) => r.pre.claim))].join(' / ')}), so the PRE-FIX mapping has no miss to show; the fixed mapping is judged above`);
      else ok(verdictOf(mine.every((r) => oldWrong(r.pre))), `⑤ ${shape.name}: control — the PRE-FIX mapping (the claim ${[...new Set(mine.map((r) => r.pre.claim).filter(Boolean))].join(' / ') || shape.claim}${mine.some((r) => r.pre.planted) ? ' — PLANTED, the release\'s, where the live claim equals the picture (r14496)' : ''} over the picture ${[...new Set(mine.map((r) => r.pre.pic).filter(Boolean))].join(' / ')}) lands where its own geometry puts it — off the cell by that geometry's miss (each rung > 4 px, within 3 px of its prediction) — or drops the click (rungs ${mine.map((r) => (r.pre.dropped ? 'dropped' : r.pre.lost ? 'LOST' : `${r.pre.off.toFixed(0)}≈${r.pre.exp.toFixed(0)}`)).join(', ')})`, JSON.stringify(mine.map((r) => r.pre)));
      if (shape.key === 'hl') {
        // the ephemeral browser's viewport after the agent opens a tab and after it resizes the page
        await q('L.send({ type: "handback" }); return true;');
        await untilQ(q, 'return L.state().mode !== "takeover"'); // the handback's own mode record (an agent verb under a late one is refused browser_paused)
        const tabRes = await vb(['tab', 'new', `http://127.0.0.1:${CP}/grid?n=hl2`]);
        await until(() => vps.has('hl2'), 20000, 100);
        const setRes = tabRes.ok ? await vb(['set', 'viewport', '1000', '700']) : { ok: false };
        await until(() => vps.get('hl2') && vps.get('hl2').w === 1000, 15000, 100);
        const tv = vps.get('hl2');
        const settled = await (async () => { for (let i = 0; i < 100; i++) { const g = await q('const g = L.geometry(); return g && { w: g.cssW, h: g.cssH, src: g.source, nat: L.img().naturalWidth }'); if (g && tv && Math.abs(g.w - tv.w) <= 1 && Math.abs(g.h - tv.h) <= 1 && g.src !== 'picture-stale') return g; await sleep(150); } return null; })();
        ok(gateOf(tabRes.ok) && gateOf(setRes.ok) && gateOf(tv) && tv.w === 1000 && verdictOf(settled), `⑤ a NEW TAB then \`set viewport 1000 700\`: the view re-reads the page (${settled ? Math.round(settled.w) + '×' + Math.round(settled.h) + ' from ' + settled.src : 'no'}; the page says ${tv ? tv.w + '×' + tv.h : '?'})`, JSON.stringify({ tab: tabRes.stderr.slice(0, 200), set: setRes.stderr && setRes.stderr.slice(0, 200) }));
        await q('L.send({ type: "takeover" }); return true;');
        await untilQ(q, 'return L.state().mode === "takeover" && L.state().mine'); // the takeover's own mode record
        const after = await clickOnce({ dsf: 2, scale: 1.25, win: [700, 900], n: 'hl2' });
        results.push({ kind: 'combo-extra', fixed: after });
        ok(!after.lost && after.off <= 2, `⑤ …and a click on grid cell (10,5) of the new tab at its new viewport lands within 2 px (${after.lost ? 'LOST' : `(${after.x},${after.y}) off ${after.off.toFixed(1)} px`})`);
        await laneJ2({ q, clickOnce, created, vb, senv });
        // ⑬ row B-1202 (主开发 r7635): THE VIEW FOLLOWS THE AGENT's TAB, in whatever window it stands. The owner's report: an agent opened its
        // page by the CLI's own `window new`; the view and Take over stood on its FIRST tab while it worked in the new window. On the real
        // driver: the view comes to the new window's tab (its active chip, its address), Take over drives THAT tab (a click lands in its
        // page), and the pictures are taken (before, the view after the move, at the takeover; the view in Chinese on the agent's tab).
        // r7790: then the person watches ANOTHER tab, and the address beside its picture is THAT tab's (r7650 (5)), en + zh, with pictures.
        // THE PLANTS, said: the grid pages are this suite's own local pages; `window new` is the agent's own CLI verb. Written by reading:
        // its first run is the box row's (r7582: the real driver is a door the kit never hands).
        {
          const SH13 = process.env.VS_UI_SHOTS_DIR || null; if (SH13) fs.mkdirSync(SH13, { recursive: true });
          // r8099 (a): the chat window lay over the live view in every picture — each picture first brings the live view's window to the
          // front and is CLIPPED to it (its tab strip, its address line and its picture together); the clip is said with the picture
          const shot13 = async (name) => {
            if (!SH13) return;
            const box = await q('window.app.wm.focusWindow?.(w.id); const r = w.element.getBoundingClientRect(); return { x: Math.max(0, Math.round(r.left)), y: Math.max(0, Math.round(r.top)), width: Math.round(r.width), height: Math.round(r.height) };').catch(() => null);
            await sleep(200);
            const clip = box && box.width > 0 && box.height > 0 ? { ...box, scale: 1 } : null;
            const r = await send('Page.captureScreenshot', clip ? { format: 'png', clip } : { format: 'png' });
            if (r && r.result && r.result.data) { const f = path.join(SH13, name + '.png'); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); console.log(`  · ⑬ picture written: ${f} (${clip ? `the live view's window alone, ${clip.width}×${clip.height} at ${clip.x},${clip.y}` : 'the whole page: the window\'s box was not read'})`); } else console.log(`  · ⑬ picture NOT written (${name})`);
          };
          await q('L.send({ type: "handback" }); return true;');
          await untilQ(q, 'return L.state().mode !== "takeover"');
          await shot13('en-b1202-1-before-window-new');
          const onNew = () => q("const r = ((L.state().tabRow || {}).rows || []).find((x) => x.active); const u = (L.el().querySelector('.browser-live-url') || {}).textContent || ''; return { active: r ? r.title : null, id: r ? String(r.targetId || '').toUpperCase() : null, url: u, mode: L.state().mode };");
          const before13 = await onNew();
          // r7963 / r7964 (box row 2308): on this driver `window new` opens a new window whose ONE tab is BLANK and the driver's active tab
          // (the measure's fact, there headless); an address handed to it is never opened. The agent is TOLD so by its reply (the read-back),
          // and its own NEXT command opens the page — which must land in the new window's tab (law 1, proved here on the X display)
          const wn = await vb(['window', 'new', `http://127.0.0.1:${CP}/grid?n=hlw`]);
          const wnNote = (String(wn.stderr || '').split('\n').find((l) => l.includes('[window_new_blank]')) || '').trim();
          console.log(`  · ⑬ the reply to \`window new <address>\`: ${wnNote ? '«' + wnNote + '»' : 'no line added (the read-back showed the address loaded, or said none)'}`);
          let blank13 = null; { const t0 = Date.now(); while (Date.now() - t0 < 20000) { blank13 = await onNew(); if (blank13 && blank13.id && before13 && blank13.id !== before13.id && (blank13.url === 'about:blank' || blank13.url === '')) break; await sleep(250); } }
          // r8099 (b): the hub's word on the new blank tab — waited for (a fact, ≤ 5 s): before it, the chip says no owner (never «Nobody's»)
          const ownerAt = async (id) => q(`const o = (L.state().tabRow || {}).owners || {}; const r = ((L.state().tabRow || {}).rows || []).find((x) => String(x.targetId || '').toUpperCase() === ${JSON.stringify(String((blank13 && blank13.id) || ''))}); return { word: o[${JSON.stringify(String((blank13 && blank13.id) || ''))}] || null, mark: r ? r.mark : null };`).catch(() => null);
          const tOw = Date.now(); let ow13 = await ownerAt(); while (!(ow13 && ow13.word) && Date.now() - tOw < 5000) { await sleep(100); ow13 = await ownerAt(); }
          console.log(`  · ⑬ the hub's word on the new window's blank tab at its picture: ${ow13 && ow13.word ? `«${ow13.word}» (judged ${Date.now() - tOw} ms after the view came to it), its chip says «${ow13.mark}»` : `NOT JUDGED within 5 s — its chip says «${ow13 && ow13.mark}»`}`);
          await shot13('en-b1202-2-the-new-windows-blank-tab');
          ok(gateOf(wn.ok) && !!blank13 && !!before13 && !!blank13.id && blank13.id !== before13.id && (blank13.url === 'about:blank' || blank13.url === ''),
            `⑬ the agent's \`window new\`: the live view comes to the NEW window's tab, and the address beside its picture is THAT tab's own (${JSON.stringify(blank13 && blank13.url)}) — never the first tab's (${before13 && before13.url}) (r7964: law 7 at a change of the active tab)`, JSON.stringify({ wn: wn.ok ? 'ok' : String(wn.stderr || wn.stdout || '').slice(0, 300), before13, blank13, wnNote }));
          const op13 = await vb(['open', `http://127.0.0.1:${CP}/grid?n=hlw`]);
          const hlw = await until(() => vps.has('hlw'), 20000, 100);
          // r8099 (2): row 2335's red was THIS clause of the suite's own — the active chip's TITLE «grid hlw»; the chip named the page by its
          // address's tail (no page title had reached it), while every fact of the law held. The law is judged by its facts: the SAME tab
          // (its id), its own address beside the picture, the view on it; the chip's title is SAID beside it, never judged here
          let seen13 = null; { const t0 = Date.now(); while (Date.now() - t0 < 20000) { seen13 = await onNew(); if (seen13 && blank13 && seen13.id === blank13.id && /n=hlw/.test(seen13.url)) break; await sleep(250); } }
          await shot13('en-b1202-3-the-view-on-the-new-windows-page');
          const landed13 = !!(seen13 && blank13 && seen13.id === blank13.id);
          console.log(`  · ⑬ the active chip's words after the open: «${seen13 && seen13.active}» (the page's own title is «grid hlw»; said, not judged)`);
          ok(gateOf(op13.ok) && hlw === true && !!seen13 && /n=hlw/.test(seen13.url) && seen13.mode === 'watch' && landed13,
            `⑬ the agent's NEXT command (its own \`open\`) lands IN the new window's tab — the page reported from that tab (${seen13 && seen13.id ? seen13.id.slice(0, 8) : '?'} = the new window's ${blank13 && blank13.id ? blank13.id.slice(0, 8) : '?'}), the view on it (active chip «${seen13 && seen13.active}», address ${seen13 && seen13.url})`, JSON.stringify({ op: op13.ok ? 'ok' : String(op13.stderr || op13.stdout || '').slice(0, 300), hlw, seen13, blank13 }));
          if (hlw === true && landed13) {
            await q('L.send({ type: "takeover" }); return true;');
            await untilQ(q, 'return L.state().mode === "takeover" && L.state().mine');
            const c13 = await clickOnce({ dsf: 1, scale: 1, win: [1400, 800], n: 'hlw' });
            await shot13('en-b1202-4-take-over-on-the-agents-tab');
            ok(!c13.lost && c13.off <= 2, `⑬ Take over drives THAT tab: a click on grid cell (10,5) lands in the new window's page (${c13.lost ? 'LOST' : `(${c13.x},${c13.y}) off ${c13.off.toFixed(1)}`})`, JSON.stringify(c13));
          } else ok(false, '⑬ Take over drives THAT tab: NOT JUDGED — the agent\'s page never stood in the new window\'s tab (the line above)', JSON.stringify({ hlw, landed13 }));
          // the same view in CHINESE (a page's language is its own: a reload), then English again for the rest of the suite
          await q('L.send({ type: "handback" }); return true;');
          await untilQ(q, 'return L.state().mode !== "takeover"');
          // r7790 (主开发; r7650 (5)): THE ADDRESS BESIDE A PICTURE IS THAT PICTURE's TAB's — the person presses ANOTHER tab's chip (the
          // agent's first page, behind the new window): the address line reads THAT tab's own address, never the agent's; pictures en + zh.
          // The tab's address is read from the agent's own `tab list --json` (an oracle beside the view).
          const tl13 = await vb(['tab', 'list', '--json']);
          let other13 = null;
          try { const line = String(tl13.stdout || '').split('\n').map((l) => l.trim()).filter((l) => l.startsWith('{')).pop() || '{}'; const tabs = ((JSON.parse(line).data || {}).tabs) || []; other13 = tabs.find((x) => x && !x.active && x.targetId && /\/grid\?n=/.test(String(x.url || '')) && !/n=hlw/.test(String(x.url || ''))) || null; } catch { other13 = null; }
          const watchOther13 = async () => {
            if (!other13) return null;
            const id = String(other13.targetId).toUpperCase(), want = String(other13.url);
            const pressed = await q(`const c = [...L.el().querySelectorAll('.browser-live-tabchip')].find((x) => String(x.dataset.target || '').toUpperCase() === ${JSON.stringify(id)}); if (c) c.click(); return !!c;`);
            let w = null; const t0 = Date.now();
            while (Date.now() - t0 < 15000) { w = await q("const wa = (L.state().tabRow || {}).watch; return { watch: wa ? String(wa.targetId || '').toUpperCase() : null, url: (L.el().querySelector('.browser-live-url') || {}).textContent || '' };"); if (w && w.watch === id && w.url.includes(want)) break; await sleep(250); } // r8099 (1): «wa» — q's own script already declares «w»
            return { id, want, pressed, ...(w || {}) };
          };
          const followAgain13 = () => q("const a = ((L.state().tabRow || {}).rows || []).find((x) => x.active); const c = a ? [...L.el().querySelectorAll('.browser-live-tabchip')].find((x) => String(x.dataset.target || '') === String(a.targetId)) : null; if (c) c.click(); return !!c;");
          const w13 = await watchOther13();
          await shot13('en-b1202-5-a-watched-tabs-own-address');
          ok(!!other13 && !!w13 && w13.pressed === true && w13.watch === w13.id && w13.url.includes(w13.want) && !/n=hlw/.test(w13.url),
            `⑬ r7650 (5): the person watches ANOTHER tab (its chip): the address beside the picture is THAT tab's own (${w13 && w13.url}), never the agent's`, JSON.stringify({ other13, w13 }));
          await followAgain13();
          const relang = async (lang) => {
            await evaluate(`(() => { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); setTimeout(() => location.reload(), 50); return true; })()`).catch(() => null);
            await sleep(800);
            await until(async () => { try { return !!(await evaluate('!!(window.app && window.app.wm && window.app.sidebar)')); } catch { return false; } }, 60000, 250);
            try { await evaluate('window.app.ready'); } catch { /* the page's own boot */ }
            await evaluate(`(() => { const w = window.app.openBrowserLive({ sessionId: ${JSON.stringify(created.sessionId)} }); return !!(w && w._browserLive); })()`).catch(() => null);
            await until(async () => { try { return !!(await q('return L.state().frames >= 1')); } catch { return false; } }, 30000, 250);
          };
          await relang('zh');
          const zh13 = await onNew();
          await shot13('zh-b1202-the-view-on-the-agents-tab');
          ok(!!zh13 && !!blank13 && zh13.id === blank13.id && /n=hlw/.test(zh13.url), `⑬ zh — the view in Chinese stands on the agent's tab (its active chip ${zh13 && zh13.id ? zh13.id.slice(0, 8) : '?'} = the agent's ${blank13 && blank13.id ? blank13.id.slice(0, 8) : '?'}, «${zh13 && zh13.active}», address ${zh13 && zh13.url})`, JSON.stringify(zh13));
          const wz13 = await watchOther13();
          await shot13('zh-b1202-a-watched-tabs-own-address');
          ok(!!wz13 && wz13.pressed === true && wz13.watch === wz13.id && wz13.url.includes(wz13.want) && !/n=hlw/.test(wz13.url),
            `⑬ zh — the watched tab's own address beside its picture in Chinese too (${wz13 && wz13.url})`, JSON.stringify(wz13));
          await followAgain13();
          await relang('en');
        }
      }
      await q('L.send({ type: "handback" }); return true;');
      await untilQ(q, 'return L.state().mode !== "takeover"');
      await boundedStop(vb(['close'], 30000), `the product CLI's close`);   // r8537: said when it fails
    }
    try { cdp.close(); } catch { }
  } finally {
    holdNow(); if (env5) holdSessions({ env: env5, sessions: sess5, roots: [ROOT, HOME5] });   // B-1279: before the leg's own stops
    if (wsKill && wsKill.readyState === 1) { for (const id of createdIds) { try { wsKill.send(JSON.stringify({ type: 'kill', sessionId: id })); } catch { } } await sleep(1200); try { wsKill.close(); } catch { } }
    for (const p of procs5.reverse()) { try { p.kill('SIGKILL'); } catch { } }
    if (xvfb) { try { xvfb.kill('SIGTERM'); } catch { } await new Promise((r) => { if (xvfb.exitCode !== null || xvfb.signalCode) r(); else { xvfb.once('exit', r); setTimeout(r, 3000); } }); }
    await new Promise((r) => col.close(() => r()));
    // the REAL daemons this leg's sessions started (the keeper launched them, detached) and their browsers (each in its daemon's
    // process group). B-1279 (主开发 r8061): the worktree hub's own keeper records, then each session's daemon as the driver names it
    if (env5) reapDaemons({ env: env5, sessions: sess5, data: [path.join(ROOT, 'wt5', 'data')], roots: [ROOT, HOME5] });
    cleanupHome5();
  }
})().catch((e) => ok(false, '⑤ the real-rung leg threw', e && (e.stack || e.message)));

// ═══ ⑭ ROW B-98ea UNIT 2c (主开发 r8978, THE BOX LEG): A REAL LINKED HOLDER — one hub with sign-in ON (the linked doors refuse a hub
// without one) and the REAL agent-browser; the suite plays the other VibeSpace through the product's own doors (the owner's code, the
// other side's pair with a made secret, the owner's grant to that link, the linked asks with the link's secret). (a) A FRAME of the
// holder's tab in the owner's watch (the holder shape, the owner's own page: Origin + cookie); (b) the owner TAKES OVER — the linked
// conversation's next command answers browser_paused with the takeover's instant and the owning side's own clock; (c) HAND BACK with a
// note — its next command runs and its answer carries the hand-back ONCE, with the owner's words. HEADLESS, BY WORD (主开发 r9121 /
// r9136): the hub's browser is asked headless through the owner's own settings door — the attach road (xpra and Google Chrome on the
// box) puts its sessions in the machine's per-uid socket folder, which no run may claim; the driver road keeps them under the run's own
// runtime folder. The X-road watch (a profile drawn on its own display) stays owed (r8978): this profile draws by the page's own
// picture — named owed in the leg's own words. ═══
async function legLinkedHolder() {
  console.log('— ⑭ row B-98ea unit 2c: a REAL linked holder — its frame in the owner\'s watch, take over, hand back with a note (the linked side told)');
  const REAL_AB = (() => { try { const r = F.binaryResolver('agent-browser', process.env); return r ? r() : null; } catch { return null; } })();
  let abVer = null; if (REAL_AB) { try { abVer = execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 10000, env: driverEnv(process.env, { tmp: RUN_TMP, roots: [ROOT], home: path.join(ROOT, 'probe-home'), runnerNames: false }) }).trim(); } catch { } }   // B-1279 (主开发 r8939 (2)/(3), r9083): the version probe through the one scrub, a home under the run (test-pid-identity's THE SCRUB / ONE HOME)
  if (!REAL_AB || !abVer) return skip(`${DRIVER.skip} ⑭ the real agent-browser is not resolvable here (${REAL_AB || 'nothing on PATH'})`);
  const realBrowsers = path.join(os.homedir(), '.agent-browser', 'browsers');
  // 主开发 r9083 (FOR THIS BLOCK ONLY: §57b and §57d cannot both hold for a suite with one boot through the helper and three outside
  // it — the four hubs onto the one boot are owed after 2.369.436): THE HUB BOOTED AS THE SUITE's THREE OTHERS ARE. Its tree under the
  // run's own ROOT, as before the helper unit (the suite's end reads the keeper's records there and holds what they name by identity);
  // its own scratch root (one of the run's roots: the suite's end asks every socket under it and ends what it holds by identity, then
  // the shared narrowed end) holds its HOME (the driver's own line written: driverHome, §47g); the env the one scrub (the runner's
  // names, the vendor keys and a daemon root never handed), the loopback named, sign-in ON; the per-run singleton-Desktop names (§57)
  const root14 = scratch('bl-holder'), wt = path.join(ROOT, 'wt14'); EXTRA_ROOTS.push(root14);
  // 主开发 r9224 (b): the driver's line carries --no-sandbox, as leg 5's does — the product's own note (browser-profiles' generated
  // config): on this desktop the args are load-bearing, and without that switch the driver's own builds do not start
  const HOME14 = path.join(root14, 'home'); driverHome(HOME14, { args: ['--no-sandbox'] });   // §113: a HOME the census follows to its scratch root; §47g: the driver's line written
  if (fs.existsSync(realBrowsers)) fs.symlinkSync(realBrowsers, path.join(HOME14, '.agent-browser', 'browsers'));   // the installed browser, read-only use
  let hub = null, ws = null, journal14 = '';
  let stop14 = null, PID14 = null, handed14 = '';   // 主开发 r9121: the leg's own stop, its profile, what it handed its hub (read at its end)
  const rec14 = () => { try { const m = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'browser-profiles.json'), 'utf8')).browsers; return m && typeof m === 'object' ? m : {}; } catch { return {}; } };
  const sockRoot14 = (r) => { const s = r && r.socketDir ? driverSocketRoot(r.socketDir, r.ns) : null; return s && [ROOT, root14].some((x) => tiedUnder(s, x)) ? s : null; };
  const sessionsUnder14 = (sr) => { const out = []; let nss = []; try { nss = fs.readdirSync(path.join(sr, 'namespaces'), { withFileTypes: true }); } catch { nss = []; }
    for (const ns of nss) { if (!ns.isDirectory()) continue; let ss = []; try { ss = fs.readdirSync(path.join(sr, 'namespaces', ns.name, 'run'), { withFileTypes: true }); } catch { ss = []; }
      for (const x of ss) if (x.name.endsWith('.sock') && x.isSocket()) out.push({ AGENT_BROWSER_SOCKET_DIR: sr, AGENT_BROWSER_NAMESPACE: ns.name, AGENT_BROWSER_SESSION: x.name.slice(0, -5) }); }
    return out; };
  try {
    execFileSync('git', ['-C', repo, 'worktree', 'add', '--detach', wt, 'HEAD'], { stdio: 'ignore', env: gitEnvFrom(process.env) }); worktrees.add(wt);
    for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) { execFileSync('rm', ['-rf', path.join(wt, f)]); execFileSync('cp', ['-r', path.join(repo, f), path.join(wt, f)]); }
    fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
    const PORT = await freePort(), origin = `http://127.0.0.1:${PORT}`, PASS = 'holder-leg-sign-in-14';
    const env14 = driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [ROOT, root14], tmp: RUN_TMP, xdg: RUN_XDG });
    hub = spawn('node', ['server.js'], { cwd: wt, env: { ...env14, ...VNC_ENV, PATH: `${path.dirname(REAL_AB)}:${path.dirname(process.execPath)}:/usr/bin:/bin`, HOME: HOME14, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: PASS, VIBESPACE_PUBLIC_URL: origin, PORT: String(PORT), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });
    procs.add(hub); handed14 = JSON.stringify({ argv: hub.spawnargs, cwd: wt, env14, VNC_ENV, HOME: HOME14 });
    hub.stdout.on('data', (d) => { journal14 += d; }); hub.stderr.on('data', (d) => { journal14 += d; });
    const up = await until(() => journal14.includes('Ready.'), 40000, 100);
    if (!ok(up, '⑭ the hub booted — sign-in ON, the loopback named, the real agent-browser on its PATH', journal14.slice(-600))) return;
    // the owner signs in (POST /api/login): the vs_token cookie rides every owner ask and the watch's handshake
    const lr = await fetch(`${origin}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ password: PASS }) });
    const cookie = String(lr.headers.get('set-cookie') || '').split(';')[0];
    if (!ok(lr.ok && /^vs_token=/.test(cookie), '⑭ the owner signed in (POST /api/login: the vs_token cookie)', { status: lr.status })) return;
    const owner = async (method, url, body) => { const r = await fetch(origin + url, { method, headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie }, ...(body ? { body: JSON.stringify(body) } : {}) }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, j }; };
    // 主开发 r9130 (THE LAW: A GATE SUITE NEVER CLAIMS A MACHINE-GLOBAL NAME) / r9121 (box row 2581: a driver daemon of this leg stood
    // after the suite): where xpra and Google Chrome stand (the owner's box) the hub's keeper takes the ATTACH road, and that road keeps
    // its sessions in the production per-uid socket folder (<that folder>/<profile id>): a hub is handed no socket base of its own. So
    // the leg asks for a headless browser through the owner's own settings door BEFORE its profile starts: the keeper takes the driver
    // road, whose sockets lie under the run's own short runtime folder (XDG_RUNTIME_DIR under the run's root keeps the path under the
    // limit, so the per-uid fallback is never needed), as the suite's other hubs' do. The leg's claims stand on the page's own picture
    // (the watch on the profile's own display stays owed, r8978)
    const hd14 = await owner('PATCH', '/api/settings', { 'browser.headed': false });
    if (!ok(hd14.status === 200, '⑭ a headless browser asked through the owner\'s own settings door (browser.headed false): the keeper\'s driver road, its sockets under the run\'s own runtime folder', hd14)) return;
    let made = null;
    for (let i = 0; i < 40 && !(made && made.j && made.j.profile); i++) { made = await owner('POST', '/api/browser/profiles', { label: 'work' }); if (!(made.j && made.j.profile)) await sleep(250); }   // asked again while the hub's browser side starts
    const PID = made && made.j && made.j.profile ? made.j.profile.id : null;
    if (!ok(/^bp-[0-9a-f]{8}$/.test(String(PID || '')), `⑭ the owner made the profile "work" (${PID})`, made)) return;
    PID14 = PID; stop14 = () => owner('POST', `/api/browser/profiles/${PID}/stop`);   // the leg's own stop, through the hub's door (its end)
    // THE OTHER VIBESPACE, played by the suite through the product's own doors: the code minted at the owner's door, decoded, paired
    const PLINK = require('../src/peer-link.js');
    const minted = await owner('POST', '/api/peer-link/codes', { name: 'Desk B' });
    const code = minted.j && minted.j.code;
    const dc = code ? PLINK.decodeCode(code, { now: Date.now() }) : { ok: false };
    const secret = PLINK.LINK_SECRET_PREFIX + crypto.randomBytes(32).toString('base64url');
    let pr = null;
    if (dc.ok) { const r = await fetch(`${origin}/api/peer-link/pair`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ v: 1, nonce: dc.n, proof: crypto.createHash('sha256').update(secret).digest('hex'), name: 'Desk A' }) }); let j = null; try { j = await r.json(); } catch { j = null; } pr = { status: r.status, j }; }
    const LINK = pr && pr.j ? pr.j.link : null;
    if (!ok(/^pl-[0-9a-f]{8}$/.test(String(LINK || '')), `⑭ a link made by the product's doors (the owner's code, the other side's pair): ${LINK}`, { minted: minted.status, decoded: dc.ok, pr })) return;
    const use = await owner('GET', `/api/browser/profiles/${PID}/use`);
    const granted = await owner('PATCH', `/api/browser/profiles/${PID}`, { use: { mode: 'only', who: [{ kind: 'peer', peer: LINK, of: 'everyone' }] }, base: use.j ? use.j.base : null });
    if (!ok(granted.status === 200, '⑭ "work" granted to the link (all its conversations)', granted)) return;
    const ask = async (argv) => { const r = await fetch(`${origin}/api/peer-link/ask`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${secret}` }, body: JSON.stringify({ v: 1, ask: 'browser.run', conversation: { key: 'conv-b-14', name: 'Planner' }, profile: PID, argv }) }); let j = null; try { j = await r.json(); } catch { j = null; } return { status: r.status, j }; };
    // the linked conversation's first command: the keeper attaches its holder and starts the profile's browser
    const a1 = await ask(['get', 'title']);
    const links = await owner('GET', '/api/peer-link/links');
    const BK = ((((links.j && links.j.links) || []).find((l) => l.id === LINK) || {}).holders || []).map((h) => h.browserKey)[0] || null;
    if (!ok(a1.status === 200 && !!a1.j && a1.j.ok === true && /^bk-[0-9a-f]{8}$/.test(String(BK || '')), `⑭ the linked conversation's first command ran on the real browser (its holder ${BK})`, { a1, links: links.j })) {
      // 主开发 r9168 (b): AT THIS RED the leg prints its whole evidence — the first command's reply (its status and body), the links'
      // reply, and the last 3000 characters of its hub's own output
      console.error(`    ⑭ the first command's reply, whole: ${JSON.stringify(a1)}`);
      console.error(`    ⑭ the links' reply, whole: ${JSON.stringify(links)}`);
      console.error(`    ⑭ its hub's own output, the last 3000 characters:\n${journal14.slice(-3000)}`);
      // 主开发 r9188 (1b): THE LAUNCH's OWN REASON — a named profile's failed launch writes no journal line; its record keeps it
      // (state, lastError) and the OWNER's own profiles row shows that record: read through the owner's door, never the store.
      // (1a): what the hub's driver home holds of the installed browsers (the link the leg makes when the suite's home has them)
      try { const pr = await owner('GET', '/api/browser/profiles'); const b = pr.j && pr.j.browsers ? pr.j.browsers[PID] || null : null;
        console.error(`    ⑭ the launch's own reason, the owner's profiles row: ${JSON.stringify(b ? { state: b.state, lastError: b.lastError, launch: b.launch || null, launchWhy: b.launchWhy || null, browserChoice: b.browserChoice || null, cli: b.cli || null } : { status: pr.status, browser: null })}`); }
      catch (e) { console.error(`    ⑭ the launch's own reason: the owner's profiles row could not be read (${(e && e.message) || e})`); }
      { const bd = path.join(HOME14, '.agent-browser', 'browsers'); let ls = null, to = null; try { to = fs.readlinkSync(bd); } catch { to = null; } try { ls = fs.readdirSync(bd); } catch (e) { ls = `none (${(e && e.code) || e})`; }
        console.error(`    ⑭ its hub's driver home, the installed browsers: ${JSON.stringify({ at: bd, linkTo: to, builds: ls })}`); }
      // 主开发 r9224 (2): WHAT THE DRIVER ITSELF LEFT BEHIND (the keeper keeps only Node's «Command failed» of a failed launch): the
      // files under the hub's driver home, the run's runtime folder and the keeper's own browser-env folder — names and sizes, the
      // installed builds and the browser profiles skipped, and the last 3000 characters of each log or state file; and the NAMES and
      // byte LENGTHS of what the hub's driver start is handed (values only for paths under the run's roots), the socket path against 103
      { const under = (p) => [ROOT, root14].some((r) => p === r || String(p).startsWith(r + path.sep)), left = [];
        const walk = (d, depth) => { let es = []; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; }
          for (const e of es) { const p = path.join(d, e.name); if (e.isSymbolicLink()) { left.push({ at: p, link: true }); continue; }
            if (e.isDirectory()) { if (depth > 0 && e.name !== 'browsers' && !/^vs-b[pk]-/.test(e.name) && !/^agent-browser-chrome-/.test(e.name)) walk(p, depth - 1); else left.push({ at: p, dir: true, skipped: true }); continue; }
            let size = null; try { size = fs.statSync(p).size; } catch { size = null; } left.push({ at: p, size }); } };
        for (const d of [path.join(HOME14, '.agent-browser'), path.join(RUN_XDG, 'agent-browser'), path.join(wt, 'data', 'browser-env')]) walk(d, 4);
        console.error(`    ⑭ the driver's own files: ${JSON.stringify(left)}`);
        for (const x of left.filter((y) => !y.dir && !y.link && /\.(log|err|out|txt|json)$/.test(y.at) && !/config\.json$|\.vs-browsers\.json$/.test(y.at))) { let txt = ''; try { txt = fs.readFileSync(x.at, 'utf8'); } catch { txt = ''; } console.error(`    ⑭ ${x.at}, its last 3000 characters:\n${txt.slice(-3000)}`); }
        const handed = { HOME: HOME14, XDG_RUNTIME_DIR: RUN_XDG, TMPDIR: RUN_TMP };
        let sk = null; try { sk = require('../src/browser-profiles.js').socketDirDecision({ browserKey: BK || 'bk-00000000', home: HOME14, xdgRuntimeDir: RUN_XDG, socketDir: null, uid: typeof process.getuid === 'function' ? process.getuid() : null }); } catch { sk = null; }
        console.error(`    ⑭ the hub's driver start was handed: ${JSON.stringify(Object.fromEntries(Object.entries(handed).map(([k, v]) => [k, { bytes: Buffer.byteLength(String(v)), ...(under(v) ? { value: v } : {}) }])))}; the socket path ${sk ? `${sk.bytes} bytes against ${sk.max}, the fallback ${sk.needed ? 'NEEDED' : 'not needed'}${under(sk.root) ? `, its root ${sk.root}` : ''}` : 'not read'}`); }
      return;
    }
    // 主开发 r9130: THE DOORS' FORM of test-browser-profiles' leg ⑲, for a hub (a separate process: its own makes are not seen here):
    // its keeper's record for this profile names the driver road and a socket folder under the run's own roots, and nothing of the
    // production per-uid folder (named, never read)
    { const r = rec14()[PID] || null, sr = sockRoot14(r);
      ok(!!r && r.launch === 'driver' && !!sr && !JSON.stringify(r).includes(PROD_SOCK), `⑭ its keeper's record: the driver road, its socket folder under the run's own roots (${sr}), nothing of ${PROD_SOCK}`, r); }
    // (a) THE OWNER's WATCH of that holder: the holder shape on the real bridge, the owner's own page (Origin + cookie, no bearer)
    const got = [];
    ws = new WebSocket(`ws://127.0.0.1:${PORT}/api/browser/stream?holder=${BK}&profile=${PID}`, { headers: { Origin: origin, Cookie: cookie } });
    ws.on('message', (m, isBinary) => { if (isBinary) { got.push({ type: 'binary-frame' }); return; } try { got.push(JSON.parse(String(m))); } catch { /* not a record */ } });
    const opened = await new Promise((r) => { ws.on('open', () => r(true)); ws.on('error', () => r(false)); ws.on('unexpected-response', (_q, res) => r(`refused ${res && res.statusCode}`)); setTimeout(() => r(false), 15000); });
    const hello = await until(() => got.some((m) => m.type === 'hello'), 15000, 50);
    const framed = await until(() => got.some((m) => m.type === 'frame' || m.type === 'binary-frame'), 30000, 50);
    const hm = got.find((m) => m.type === 'hello') || {};
    const frames = got.filter((m) => m.type === 'frame' || m.type === 'binary-frame').length;
    ok(opened === true && hello && hm.linked === true && framed, `⑭ (a) THE FRAME OF A REAL LINKED HOLDER in the owner's watch: the socket opened on the holder shape, its hello says linked, the holder's tab was drawn (${frames} frame(s))`,
      { opened, hello: !!hello, linked: hm.linked, kinds: [...new Set(got.map((m) => m.type))], errors: got.filter((m) => m.type === 'status' && m.state === 'error') });
    if (opened !== true) return;
    // (b) TAKE OVER: the owner drives; the linked conversation's next command answers browser_paused with its two instants
    const n0 = got.length; ws.send(JSON.stringify({ type: 'takeover' }));
    const took = await until(() => got.slice(n0).some((m) => m.type === 'mode-ack' && m.ok), 15000, 50);
    const a2 = await ask(['get', 'title']);
    ok(took && a2.status === 409 && !!a2.j && a2.j.code === 'browser_paused' && Number.isFinite(a2.j.since) && Number.isFinite(a2.j.at) && a2.j.at >= a2.j.since,
      '⑭ (b) the owner TAKES OVER a real linked holder\'s tab; the linked conversation\'s next command answers browser_paused with the takeover\'s instant and the owning side\'s own clock', { took: !!took, a2, refusals: got.slice(n0).filter((m) => m.type === 'refused') });
    // (c) HAND BACK WITH A NOTE: the linked side's next command runs; its answer carries the hand-back ONCE, with the owner's words
    const NOTE = 'the cart is ready — pay now';
    const n1 = got.length; ws.send(JSON.stringify({ type: 'handback', note: NOTE }));
    const back = await until(() => got.slice(n1).some((m) => m.type === 'mode-ack' && m.ok), 15000, 50);
    const a3 = await ask(['get', 'title']), a4 = await ask(['get', 'title']);
    ok(back && a3.status === 200 && !!a3.j && a3.j.ok === true && !!a3.j.handedBack && a3.j.handedBack.text === NOTE && Number.isFinite(a3.j.handedBack.now) && a4.status === 200 && !!a4.j && !a4.j.handedBack,
      '⑭ (c) HAND BACK with a note: the linked conversation\'s next command runs and its answer carries the hand-back ONCE, with the owner\'s words; the one after carries none', { back: !!back, a3: a3.j && a3.j.handedBack, a4: a4.j && a4.j.handedBack });
    console.log('    (⑭ the watch on a profile drawn on its own display — the X road: this leg\'s profile draws by the page\'s own picture; that watch stays owed, as 主开发 r8978 named it)');
  } finally {
    try { if (ws) ws.close(); } catch { /* closed */ }
    // 主开发 r9121 (box row 2581 stood one driver daemon of this leg): THE LEG's OWN STOPS before its identity end, as leg ⑤: (1) what
    // the run holds read once more, and every daemon whose socket stands under its profile's socket folder (the keeper's record names
    // it; taken only under the run's own roots) held by the driver's own launch-free word, by pid and start, before anything stops —
    // asked with the hub's own binary (a client of another version restarts a daemon); (2) the owner's stop of its profile through the
    // hub's door, bounded (the keeper ends its daemon and its browser by its own record); (3) the hub by its handle; (4) its keeper's
    // record and every session of that folder reaped (each by pid and start: SIGTERM with its group, a bounded grace, SIGKILL — each
    // only while still that process); (5) judged: no daemon of that folder stands, and nothing the leg handed its hub or its keeper
    // recorded names the per-uid folder; then (6) the shared narrowed end over the leg's root (record 3168's form)
    holdNow();
    const abEnv14 = driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_')))), { roots: [ROOT, root14] });
    const sr14 = PID14 ? sockRoot14(rec14()[PID14] || null) : null;
    if (sr14) { try { holdSocketDaemons(runHeld, { bin: REAL_AB, env: abEnv14, roots: [sr14] }); } catch (e) { sayErr(e); } }
    if (hub && stop14) { const sb = await boundedStop(stop14(), `the hub's stop of ${PID14}`); if (sb.ok && sb.value.status !== 200) sayOnce(`⑭ the hub's stop of ${PID14} answered ${sb.value.status}`); }
    if (hub) { try { hub.kill('SIGKILL'); } catch { } }
    if (PID14) {
      const sess14 = sr14 ? sessionsUnder14(sr14) : [];
      reapDaemons({ env: abEnv14, sessions: sess14, data: [path.join(wt, 'data')], roots: [ROOT, root14] });
      const left14 = sess14.map((se) => driverDaemonOf(abEnv14, se, [ROOT, root14], true)).filter(Boolean);
      ok(left14.length === 0, `⑭ its own end: the profile stopped through the hub's door, ${sess14.length} session(s) of its socket folder named by the driver's own word and reaped by pid and start — standing after it: ${left14.length}`, left14);
      const named14 = [handed14, JSON.stringify(rec14())].filter((s) => s.includes(PROD_SOCK));
      ok(named14.length === 0, `⑭ no machine-global name claimed (主开发 r9130): nothing the leg handed its hub (argv, folder, environment) and no record its keeper wrote names ${PROD_SOCK}`, named14.map((s) => s.slice(0, 300)));
    }
    try { endRootedProcesses(root14); } catch { }
  }
}

await legSharedFreeze(); // ⑩ lane browser-shared-profile-freeze
await legAttach(); // ⑨ lane one-browser-b1
await legPasskeyRoads(); // ⑪ lane passkey-browse-yourself
await legTypedKinds(); // ⑫ lane digit-zero
await legLinkedHolder(); // ⑭ row B-98ea unit 2c (主开发 r8978): a real linked holder's frame in the owner's watch, take over, hand back
done();
