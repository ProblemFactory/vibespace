#!/usr/bin/env node
// THE RECONNECT STORM (perf lane ⑤b — the THIRD layer of inc-mtndq0vb, 2.369.16,
// userW): after a server restart 19 chat windows re-attached IN THE SAME SECOND,
// the history rebuilds they triggered blocked the server's loop for 4 minutes,
// the heartbeat read its own stall as dead clients and terminated them, and the
// kills queued on those sockets were lost. 2.369.16 fixed the SERVER half
// (time-sliced single-flight rebuilds, a stall-aware heartbeat, acknowledged
// kills); the client still sent all 19 attaches in one tick — 14 of them for
// windows nobody could see (other desktops, tab guests, minimized).
//
// THE FIX UNDER TEST: a SUSPENDED ChatView (any hider of the reason set) takes a
// slot in the App's reconnect queue (src/lib/reconnect-queue.js; delays from the
// PURE `reconnectSlot`: 1500 ms + k·250 ms, capped at 6 s) while a displayed view
// re-attaches at once; un-hiding a queued view attaches it NOW; the heartbeat's
// longest loop gap per round is telemetry metric `srv-loop-gap-ms`.
//
// THE HARNESS (perf chunks C and D measure on it too): a scratch worktree server
// (fake HOME, VIBESPACE_SKIP_AGENT_HOOKS=1, free ports) with 19 LIVE chat sessions
// under the REAL data/bin/chat-wrapper.js driving a stub `claude` (prints its
// stream-json system/init frame for the resumed id, then idles on stdin) over
// §1c-shaped transcripts (scripts/huge-transcript-fixture.mjs, 6 MB each); a
// headless chrome page lays out 5 windows DISPLAYED on the active desktop and 14
// HIDDEN (5 + 5 on two other desktops, 2 tab hosts behind their guests, 2
// minimized) — the hidden ones FIRST in window order, so the unfixed client sends
// their attaches ahead of the visible ones exactly as an arbitrary layout can —
// then drops the socket (`app.ws.ws.close()` via CDP) and measures the storm.
// Server arrival = the `attach-ack` the server sends synchronously on receipt.
//
// CONTROL: the same run against a second scratch worktree whose chat-view has the
// stagger NEUTERED at source level (string-exact marker, asserted) — it must show
// the storm (≥ 15 attaches in one second), or the harness proves nothing.
//
// ASSERTS (fix vs control): (a) attaches-per-second peak at the server ≤ 6;
// (b) the 5 visible windows' attaches are the first five sent at the reconnect and
// their `attached` p95 is ≤ the control's (a ratio — no band);
// (c) the 14 hidden windows' acks spread ≥ 14 × 250 ms past the reconnect and all
// land within the control's last + the slot cap (RECONNECT_CAP_MS); (d) THE STORM'S
// WORK ON THE SERVER'S LOOP (below); (e) a hidden window
// un-hidden 500 ms after the RECONNECT (the socket is still down 500 ms after the
// drop — the reconnect waits 2–3 s — so nothing is queued yet then) attaches
// within one round trip of the un-hide, its slot cancelled; (f) loadHistory
// rebuilds (calls minus identical-skips) ≤ the control's.
// (k) STAGE B (主开发 r7043, the fix's last scene): a HUB RESTART (SIGTERM, the conversations live on in dtach) unloads every
// history; the open page reconnects by itself — each window held off-screen says shown:false and is answered «not_shown» from its
// ring, each displayed one loads; the hub's own srv-jsonl-parse-bytes over the return ≤ the displayed windows' transcripts (none of
// the hidden ones'); one hidden window then shown asks once, loads, and the meter rises by its transcript (the control).
//
// (d) RESTATED (ckpt61 hosted cure, 2.369.412's hosted proof, 主开发 2026-11-19 20:39Z): the block put waits on the
// attach's path, so «the handler's CPU inside the emit» became the receipt's prefix, not the attach — the leg is now judged
// on the WHOLE attach (a second preload meter: every continuation from the receipt to the «attached» send, charged to the
// loop turn it runs in), with a control that it sees the work (the control's Σ ≥ 0.5 µs a KB of the slabs it shipped) and
// the receipt-only meter printed beside it (never judged: a re-attach made synchronous again would make it see the work);
// the sends must spread (≥ 15 distinct turns of 19, ≤ the displayed windows in one turn); the hook is disarmed once the
// measured storm is over. A worker reply's deserialisation is charged to no attach: it can shrink the sum, never hide a
// pile-up. Its history:
// (d) THE STORM'S WORK ON THE SERVER'S LOOP (lane reconnect-storm-band, 2.369.272). It
// used to compare the server's loop-delay max (a 5 ms histogram) to the control's
// + max(25 %, 25 ms): a wall reading with a literal band, and RED wherever the box was
// not the server's alone — 61 vs 31 and 60 vs 25 on the 2-vCPU runner (load < 1: the
// page and the server share two cores, and the fix's window is ~2 × the control's),
// 1207 vs 16 / 1141 vs 307 / 349 vs 126 on the hub beside an integrator's heavy. A
// harness-only meter in the server's preload now stamps every `attach` the server
// handles with the loop TURN it ran in and the CPU its handler spent (thread CPU;
// node < 23.9: process CPU) — a loaded session's re-attach is synchronous from the
// verdict to the send, so that is its whole work on the loop. Measured on the hub:
// the control's 19 landed in ONE turn of 114 ms CPU (loop delay 118 ms); the fix's
// in 15 turns, the costliest the five displayed windows' at 21 ms (Σ 69 ms). (d) =
// the server's own receipts — every re-attach handled, ≤ 5 before the first slot came
// due (RECONNECT_BASE_MS: a hidden window's attach cannot reach it earlier, a stall
// only delays it); the work vs the in-run control — the costliest turn ≤ ½ the
// control's whole storm (what the unfixed client puts in one turn when its frames land
// together, as here; on the runner they arrive spread, so the control's turns are no
// reference); the server's own heartbeat counters — no round tainted by a stall, no
// client terminated (the incident's failure). PRINTED, never judged: the histogram max
// and `srv-loop-gap-ms` (the machine's view), and Σ — the stagger SPREADS the work, it
// does not shrink it: the fix's 19 attaches each pay their own cold start over 4.7 s
// while the control's run hot in one turn (Σ fix / control 0.45 idle, 0.88 beside a
// sibling fast tier).
//
// LIVE TURNS BETWEEN DROPS (perf chunk C, 2.369.167): before each drop every
// transcript grows by a live turn (VS_STORM_APPEND_KB, default 64 KB — what the
// CLI writes while nobody is attached), so each re-attach meets a CHANGED file:
// its chatStatus()/activePendingPermissions() read the transcript SYNC on the
// loop. The harness preload also counts every .jsonl byte the server process
// reads, per thread (a harness-only instrument — the product's own
// `srv-jsonl-parse-bytes` / `srv-jsonl-parse-ms` are printed beside it). (g) fix:
// the main thread reads ≤ 2 × the appended bytes (+ ≤ 16 KiB of probes per session)
// over the storm — the parse cache and the task-event scan each read the new
// bytes once; the unfixed parse cache re-read every whole transcript (19 × 6 MB).
//
// RESUME BY SEQ (perf chunk D, 2.369.167): every `msg` frame carries the
// session's `seq`; a same-epoch re-attach inside the server's op ring gets
// `attached {slab:'held', replay}` — the frames it missed, verbatim — instead of
// a slab + an HTTP catch-up; a capable client whose socket stops draining gets
// ONE `lagged` and resumes by seq. The CONTROL additionally has the resume
// neutered in chat-view (the second string-exact marker), so it is the
// pre-chunk-D client. (h) fix: 0 `attached` frames carry a slab (control 19),
// 0 catch-ups, 0 loadHistory, the bytes on the wire per reconnect printed beside
// the control's; (i) with LIVE RECORDS IN FLIGHT across the drop (the stub CLI
// answers a `VS_BURST` prompt with 12 text / tool_use / tool_result triples over
// ~3 s), every window's cards — ids, order, roles, status, content — equal the
// server normalizer's slab for the same range fetched fresh after the storm
// (printed for the control too: its catch-up fetches missed CREATES only);
// (j) the lagged leg (fix): a CONTROL burst of 64 × 400 KB tool results (paced,
// one per 0.15 s) on a displayed window that drains is never cut (0 ws-lagged, the page socket's queue
// ≤ the limit); then the page's main thread is PAUSED (CDP Debugger.pause) and
// its session emits the same paced tool results until the server cuts ⇒ exactly one
// `ws-lagged` for THAT conversation, the socket's send queue sampled ≤ limit + one frame (a harness
// preload patches ws's send), and after the resume the window equals the server
// within 10 s (2.369.167 r1: the stall is constructed — a network throttle the
// runner's chrome never applied to websocket reads left the queue at 0).
// THE OTHERS SPEAK MEANWHILE (主开发 r17221): the turns that (i) ended in all 19 conversations have their cards' file lines
// read one file after another in the background (src/server/card-lines.js: up to four records a conversation, the last ones some
// twenty seconds after the turns), and on a slow machine they still come when the page stands still. The queue is the SOCKET's, so
// each conversation that speaks past the limit is cut too: at most ONCE each (a cut one is told nothing more until it re-attaches),
// and every one of the 19 windows equals the server afterwards, the file line of each card with it — the very record such a cut
// keeps back. Not left to a machine's pace: two others, one hidden and one displayed, are MADE to speak while the page stands still.
// WHAT THE CONTROL IS NOT (perf r1, the verifier's finding): the control is THIS
// tree with the client's stagger and resume neutered — its server still ships
// this tree's attach slab. Its bytes / p95 are therefore not master's: on the
// 6 MB fixture master (348aa226) ships 12.3 MB per 19-window reconnect with a
// visible attached p95 of 131–167 ms (the verifier's probe, 5 drops), and the
// first cut's control measured 29 MB only because perf 1's 1.5 MB text window
// was on the server. Cite master's numbers for a before/after, this control only
// for "the stagger / the resume is what moved it".
// Run: node scripts/test-reconnect-storm.mjs   (SKIPs without chrome)
import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, fixtureSid, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, endRootedProcesses } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice K2): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's road ends the roots first too (a crash's or a signal's road); every end by a handle it had stays, no pattern.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { writeHugeTranscript } from './huge-transcript-fixture.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE ONE SCRUB of this suite's hub and browser starts
import { hubEnds } from './lib/hub-ends.mjs';   // B-a2fc (主开发 r16016): no end by a folder's name — a stopped hub's agent held before the stop, what still runs READ at the end
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the starts' own temp folder
// B-1279 hub slice A2 (主开发 r11409, lane bl-ci): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR, so the hub and the browser are
// handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-reconnect-storm'); fs.chmodSync(SCRUB_TMP, 0o700);
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
const require = createRequire(import.meta.url);
const WebSocket = require('ws');

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }

const N = 19, N_HIDDEN = 14, N_VISIBLE = 5;
const FIXTURE_MB = Number(process.env.VS_STORM_FIXTURE_MB || 6);
const APPEND_KB = Number(process.env.VS_STORM_APPEND_KB ?? 64);
const CONTROL_MARKER = 'if (q && this._suspended && !this._readOnly && !this._disposed) {';
const CONTROL_SEQ_MARKER = "if (!this._seqPoisoned && this._serverOpSeq != null && typeof this._lastSeq === 'number' && this._seqEpoch) {"; // chunk D: the control never resumes by seq (perf r1: the poisoned-watermark guard is part of the line)
const LAG_LIMIT = 4 * 1048576; // src/op-seq.js LAGGED_LIMIT_BYTES (the production default — no knob)
let passed = 0, failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** (j) WHO WAS CUT (PURE): `cuts` = a leg's cuts, each by its conversation's id → `burst` how often the burst's own was, `others` how many
 *  more were, `twice` which one more than once, `strange` a cut of a conversation that is none of the scene's. `right`: the burst's own
 *  exactly once, any other at most once */
function cutsOf(cuts, ids, burst) {
  const n = new Map(); for (const id of cuts) n.set(id, (n.get(id) || 0) + 1);
  const r = { all: cuts.length, burst: n.get(burst) || 0, others: [...n.keys()].filter((id) => id !== burst).length, twice: [...n].filter(([, k]) => k > 1).map(([id, k]) => `#${ids.indexOf(id)} ${k} times`), strange: [...n.keys()].filter((id) => !ids.includes(id)).length };
  return { ...r, right: r.burst === 1 && r.twice.length === 0 && r.strange === 0 };
}
const until = async (fn, ms, step = 250) => { const end = Date.now() + ms; while (Date.now() < end) { try { if (await fn()) return true; } catch { } await sleep(step); } return false; };

// ── everything this suite starts, so every exit path ends it ──
const procs = new Set(), dirs = new Set(), worktrees = new Set(), hubs = new Set();   // hubs: each variant's ends (lib/hub-ends.mjs)
const cleanup = () => {
  endsOf([...worktrees, ...dirs]);   // B-1279 (r12768, slice K2): the roots first — what the hub started, by identity
  for (const p of procs) { try { p.kill('SIGKILL'); } catch { } }
  for (const h of hubs) h.end();   // B-a2fc: the held agents, then the roots once more, by number and start — no pattern
  for (const wt of worktrees) { try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { } try { fs.rmSync(wt, { recursive: true, force: true }); } catch { } }
  for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

// the REAL home's project list before anything runs — the per-suite census at the end proves no
// fixture landed there (every server here runs under its own scratch HOME)
const REAL_PROJECTS = path.join(process.env.HOME || '', '.claude', 'projects');
const realBefore = (() => { try { return new Set(fs.readdirSync(REAL_PROJECTS)); } catch { return new Set(); } })();
const { fixtureLitter } = require('../src/fixture-guard.js');
const VV = require('../src/lib/view-visibility.js'); // the reconnect slots: RECONNECT_BASE_MS (the first), RECONNECT_CAP_MS (the last)

const SIDS = Array.from({ length: N }, (_, i) => fixtureSid((0x5700 + i).toString(16)));

async function prepareVariant(variant) {
  const wt = scratch(`rstorm-${variant}`);
  const fakeHome = scratchHome(`rstorm-${variant}-home`, fs); dirs.add(fakeHome);
  const home = fakeHome;
  const cwd = scratch(`rstorm-${variant}-cwd`); dirs.add(cwd); fs.mkdirSync(cwd, { recursive: true });
  const stub = scratch(`rstorm-${variant}-claude`); dirs.add(stub);
  // §1c-shaped transcripts, one per conversation, under the ISOLATED home
  const proj = path.join(home, '.claude', 'projects', cwd.replace(/[/._]/g, '-'));
  fs.mkdirSync(proj, { recursive: true });
  for (const sid of SIDS) await writeHugeTranscript({ file: path.join(proj, `${sid}.jsonl`), sid, cwd, targetBytes: FIXTURE_MB * 1048576 });
  // the stub CLI: answers the boot probes, announces a stream-json init for the
  // RESUMED id, then idles on stdin exactly where the real CLI waits for a turn
  fs.writeFileSync(stub, `#!/bin/sh
SID=""; prev=""
for a in "$@"; do
  case "$a" in --version) echo "2.1.274 (Claude Code) stub"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac
  if [ "$prev" = "--resume" ]; then SID="$a"; fi
  prev="$a"
done
[ -n "$SID" ] || SID="${fixtureSid('57ff')}"
printf '%s\\n' "{\\"type\\":\\"system\\",\\"subtype\\":\\"init\\",\\"session_id\\":\\"$SID\\",\\"model\\":\\"claude-fable-5\\",\\"cwd\\":\\"$PWD\\",\\"tools\\":[],\\"permissionMode\\":\\"default\\",\\"claude_code_version\\":\\"2.1.274\\"}"
# chunk D: a prompt carrying VS_BURST is answered by LIVE records over ~3 s (text, then a
# tool_use whose tool_result lands a beat later = a create and an EDIT); VS_BIG_BURST n=<n>
# pace=<s> by up to n tool calls whose results carry 400 KB each, one every <s> seconds (the
# lagged leg) — it stops early the moment the harness creates the STOP file, and reports
# "<round> <emitted>" in the DONE file when the turn's result is out. Any other stdin line is ignored.
R=0
while IFS= read -r line; do
  case "$line" in *VS_BIG_BURST*) N=$(printf '%s' "$line" | sed -n 's/.*VS_BIG_BURST n=\\([0-9][0-9]*\\).*/\\1/p'); [ -n "$N" ] || N=64; PACE=$(printf '%s' "$line" | sed -n 's/.* pace=\\([0-9.][0-9.]*\\).*/\\1/p'); BIG=1 ;; *VS_BURST*) N=12; BIG=0 ;; *) continue ;; esac
  R=$((R+1)); i=0
  while [ $i -lt $N ]; do
    if [ $BIG = 1 ] && [ -e "${stub}.stop" ]; then break; fi
    i=$((i+1))
    if [ $BIG = 1 ]; then
      printf '{"type":"assistant","parent_tool_use_id":null,"session_id":"%s","message":{"id":"msg_big_%s_%s","role":"assistant","model":"claude-fable-5","content":[{"type":"tool_use","id":"toolu_big_%s_%s","name":"Bash","input":{"command":"cat big %s"}}]}}\\n' "$SID" "$R" "$i" "$R" "$i" "$i"
      printf '{"type":"user","parent_tool_use_id":null,"session_id":"%s","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_big_%s_%s","content":"' "$SID" "$R" "$i"
      head -c 400000 /dev/zero | tr '\\0' b
      printf '"}]}}\\n'
      if [ -n "$PACE" ]; then sleep "$PACE"; fi
    else
      printf '{"type":"assistant","parent_tool_use_id":null,"session_id":"%s","message":{"id":"msg_b_%s_%s","role":"assistant","model":"claude-fable-5","content":[{"type":"text","text":"burst %s.%s answer"}]}}\\n' "$SID" "$R" "$i" "$R" "$i"
      printf '{"type":"assistant","parent_tool_use_id":null,"session_id":"%s","message":{"id":"msg_t_%s_%s","role":"assistant","model":"claude-fable-5","content":[{"type":"tool_use","id":"toolu_b_%s_%s","name":"Bash","input":{"command":"ls %s"}}]}}\\n' "$SID" "$R" "$i" "$R" "$i" "$i"
      sleep 0.12
      printf '{"type":"user","parent_tool_use_id":null,"session_id":"%s","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_b_%s_%s","content":"out %s.%s"}]}}\\n' "$SID" "$R" "$i" "$R" "$i"
      sleep 0.12
    fi
  done
  printf '{"type":"result","subtype":"success","session_id":"%s","duration_ms":1,"total_cost_usd":0,"is_error":false}\\n' "$SID"
  if [ $BIG = 1 ]; then printf '%s %s\\n' "$R" "$i" > "${stub}.done"; fi
done
`, { mode: 0o755 });
  dirs.add(stub + '.stop'); dirs.add(stub + '.done');
  // a throwaway worktree with the WORKING TREE overlaid (a pre-commit run tests what is about to ship)
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch { }
  execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' }); worktrees.add(wt);
  for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
  fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
  if (variant === 'control') {
    const f = path.join(wt, 'src/lib/chat-view.js');
    const src = fs.readFileSync(f, 'utf8');
    if (!src.includes(CONTROL_MARKER)) throw new Error('control: the stagger marker is gone from chat-view.js — update CONTROL_MARKER');
    // a RUNTIME marker (esbuild drops comments and folds a bare `false &&`), asserted in the bundle below
    if (!src.includes(CONTROL_SEQ_MARKER)) throw new Error('control: the resume-by-seq marker is gone from chat-view.js — update CONTROL_SEQ_MARKER');
    fs.writeFileSync(f, src.replace(CONTROL_MARKER, "if ((window.__stormControl = 'stagger neutered') && false) {")
      .replace(CONTROL_SEQ_MARKER, "if ((window.__stormControlSeq = 'op-seq neutered') && false) {"));
  }
  // the overlaid src/lib/build-version.js carries the REAL version (= /api/version): a 'test' stamp would
  // make the stale-bundle check reload the tab on connect — and again on the storm's reconnect
  if (!fs.existsSync(path.join(wt, 'src/lib/build-version.js'))) throw new Error('src/lib/build-version.js is missing — run `npm run build` first');
  execSync('npx esbuild src/client.js --bundle --outfile=public/bundle.js --format=iife --platform=browser --target=es2020 --loader:.css=css', { cwd: wt, stdio: 'ignore' });
  const bundle = fs.readFileSync(path.join(wt, 'public/bundle.js'), 'utf8');
  const neutered = bundle.includes('stagger neutered');
  if ((variant === 'control') !== neutered) throw new Error(`${variant}: the bundle ${neutered ? 'IS' : 'is NOT'} neutered`);
  if ((variant === 'control') !== bundle.includes('op-seq neutered')) throw new Error(`${variant}: the bundle's resume-by-seq is ${variant === 'control' ? 'NOT ' : ''}neutered`);
  return { wt, home: fakeHome, cwd, stub, proj };
}

// A LIVE TURN as the CLI writes it while nobody is attached: a prompt, tool calls
// and their results, a closing text — ≈ `kb` KB, uuids minted per (sid, round).
function appendLiveTurn(proj, sid, round, kb) {
  const at = (k) => new Date(Date.UTC(2026, 8, 23, 12, round, k % 60)).toISOString();
  const recs = [{ type: 'user', uuid: `${sid.slice(0, 24)}${String(round).padStart(4, '0')}00000000`, timestamp: at(0), sessionId: sid, message: { role: 'user', content: [{ type: 'text', text: `live turn ${round} 继续` }] } }];
  let bytes = 0, k = 1;
  while (bytes < kb * 1024) {
    const id = `toolu_live_${round}_${k}`;
    const a = { type: 'assistant', uuid: `${sid.slice(0, 24)}${String(round).padStart(4, '0')}${String(k).padStart(8, '0')}`, timestamp: at(k), sessionId: sid, requestId: `req_live_${round}_${k}`, message: { id: `msg_live_${round}_${k}`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'tool_use', id, name: 'Bash', input: { command: `ls ${k}` } }] } };
    const r = { type: 'user', uuid: `${sid.slice(0, 20)}ffff${String(round).padStart(4, '0')}${String(k).padStart(8, '0')}`, timestamp: at(k), sessionId: sid, message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: 'o'.repeat(2000) }] } };
    recs.push(a, r); bytes += JSON.stringify(a).length + JSON.stringify(r).length; k++;
  }
  recs.push({ type: 'assistant', uuid: `${sid.slice(0, 20)}eeee${String(round).padStart(4, '0')}00000000`, timestamp: at(k), sessionId: sid, requestId: `req_live_${round}_end`, message: { id: `msg_live_${round}_end`, role: 'assistant', model: 'claude-fable-5', content: [{ type: 'text', text: `turn ${round} done 完成` }] } });
  const text = recs.map((x) => JSON.stringify(x)).join('\n') + '\n';
  fs.appendFileSync(path.join(proj, `${sid}.jsonl`), text);
  return Buffer.byteLength(text);
}

async function runVariant(variant) {
  console.log(`— ${variant}: preparing (${N} × ${FIXTURE_MB} MB §1c transcripts, worktree, bundle)`);
  const { wt, home: fakeHome, cwd, stub, proj } = await prepareVariant(variant);
  const [PORT, CDP_PORT] = await freePorts(2);
  // A HARNESS-ONLY loop instrument beside the product's metric: `srv-loop-gap-ms` is the heartbeat
  // pulse's view (a 1 s timer's lateness, ≥ 50 ms recorded) — right for Diagnostics, too coarse to
  // tell two sub-50 ms storms apart. perf_hooks.monitorEventLoopDelay (5 ms resolution) logs the
  // max delay per 250 ms into a scratch file; never a production knob, loaded with `node -r`.
  const loopLog = scratch(`rstorm-${variant}-loop`); dirs.add(loopLog);
  const preload = scratch(`rstorm-${variant}-preload`) + '.cjs'; dirs.add(preload);
  fs.writeFileSync(preload, `const { monitorEventLoopDelay } = require('perf_hooks'); const fs = require('fs');
const h = monitorEventLoopDelay({ resolution: 5 }); h.enable();
setInterval(() => { try { fs.appendFileSync(${JSON.stringify(loopLog)}, Date.now() + ' ' + (h.max / 1e6).toFixed(1) + '\\n'); } catch {} h.reset(); }, 250).unref();
`);
  // …and the transcript bytes this process reads, per thread (the preload runs in every
  // worker too): every .jsonl open→read and readFileSync, flushed as '<ms> <thread> <bytes>'
  // lines every 250 ms (readFileSync's own internal reads are not counted twice)
  const jsonlLog = scratch(`rstorm-${variant}-jsonl`); dirs.add(jsonlLog);
  fs.appendFileSync(preload, `{ const wt = require('worker_threads'); const fdPath = new Set(); let acc = 0, inRF = 0;
const o = fs.openSync; fs.openSync = function (p, ...a) { const fd = o.call(this, p, ...a); if (typeof p === 'string' && p.endsWith('.jsonl')) fdPath.add(fd); return fd; };
const c = fs.closeSync; fs.closeSync = function (fd) { fdPath.delete(fd); return c.call(this, fd); };
const rs = fs.readSync; fs.readSync = function (fd, ...a) { const n = rs.call(this, fd, ...a); if (!inRF && fdPath.has(fd)) acc += n; return n; };
const rf = fs.readFileSync; fs.readFileSync = function (p, ...a) { inRF++; let r; try { r = rf.call(this, p, ...a); } finally { inRF--; } if (typeof p === 'string' && p.endsWith('.jsonl')) acc += typeof r === 'string' ? Buffer.byteLength(r) : r.length; return r; };
setInterval(() => { if (acc) { try { fs.appendFileSync(${JSON.stringify(jsonlLog)}, Date.now() + ' ' + wt.threadId + ' ' + acc + '\\n'); } catch {} acc = 0; } }, 250).unref(); }
`);
  // …and (chunk D) the largest send queue any server socket reached per 250 ms, plus the largest
  // single frame sent: ws's own WebSocket.prototype.send wrapped (the server's instance — resolved
  // from the worktree's server.js), main thread only. Harness-only, like the two above.
  const bufLog = scratch(`rstorm-${variant}-buf`); dirs.add(bufLog);
  fs.appendFileSync(preload, `{ const wt = require('worker_threads'); if (wt.isMainThread) { let WS = null; try { WS = require('module').createRequire(process.cwd() + '/server.js')('ws'); } catch {}
if (WS && WS.prototype && typeof WS.prototype.send === 'function') { const s0 = WS.prototype.send; let mx = 0, fr = 0;
let mmx = 0, mfr = 0, pmx = 0;
// a PAGE socket = one that advertised the op-seq capability on an attach (the harness's own control
// socket never does): the queue the cut governs is measured on it alone (the (j) control leg)
const e0 = WS.prototype.emit; WS.prototype.emit = function (ev, data, ...a) { if (ev === 'message' && !this.__opseq && data && data.length < 65536) { try { const t = String(data); if (t.startsWith('{"type":"attach"') && t.includes('"op-seq"')) this.__opseq = true; } catch {} } return e0.call(this, ev, data, ...a); };
WS.prototype.send = function (data, ...a) { const r = s0.call(this, data, ...a); const b = this.bufferedAmount || 0; if (b > mx) mx = b; const n = data && data.length || 0; if (n > fr) fr = n;
  if (this.__opseq && typeof data === 'string' && data.startsWith('{"type":"msg"') && b > pmx) pmx = b;
  // the queue the cut governs, on the sockets it cut: per socket the max right after a stamped msg
  // frame, folded into the logged max once (and from then on) that socket was sent a lagged frame
  if (typeof data === 'string' && data.startsWith('{"type":"msg"')) { if (b > (this.__mmx || 0)) this.__mmx = b; if (n > (this.__mfr || 0)) this.__mfr = n; if (this.__lagged) { if (b > mmx) mmx = b; if (n > mfr) mfr = n; } }
  else if (typeof data === 'string' && data.startsWith('{"type":"lagged"')) { this.__lagged = true; if ((this.__mmx || 0) > mmx) mmx = this.__mmx; if ((this.__mfr || 0) > mfr) mfr = this.__mfr; }
  return r; };
setInterval(() => { if (mx || fr) { try { fs.appendFileSync(${JSON.stringify(bufLog)}, Date.now() + ' ' + mx + ' ' + fr + ' ' + mmx + ' ' + mfr + ' ' + pmx + '\\n'); } catch {} mx = 0; fr = 0; mmx = 0; mfr = 0; pmx = 0; } }, 250).unref(); } } }
`);
  // …and (reconnect-storm-band, .272) THE STORM'S WORK ON THE SERVER'S LOOP, the server's own view of it: every
  // `attach` frame the server handles (ws's emit wrapped, main thread only) is one line '<ms> <turn> <cpu µs>' — the
  // loop TURN it ran in (the attaches handled before the next setImmediate, i.e. one poll phase) and the CPU time the
  // handler spent inside the emit (a loaded session's re-attach is synchronous from the verdict to the send — the
  // 2.369.16 law). CPU time, never a wall reading: a starved or shared box stretches the wall, not the work.
  const attachLog = scratch(`rstorm-${variant}-attach`); dirs.add(attachLog);
  fs.appendFileSync(preload, `{ const wt = require('worker_threads'); if (wt.isMainThread) { let WS = null; try { WS = require('module').createRequire(process.cwd() + '/server.js')('ws'); } catch {}
if (WS && WS.prototype && typeof WS.prototype.emit === 'function') { const cpu = typeof process.threadCpuUsage === 'function' ? () => process.threadCpuUsage() : () => process.cpuUsage();
try { fs.appendFileSync(${JSON.stringify(attachLog)}, '# ' + (typeof process.threadCpuUsage === 'function' ? 'threadCpuUsage' : 'cpuUsage') + '\\n'); } catch {}
let turn = 0, open = false; const e1 = WS.prototype.emit;
WS.prototype.emit = function (ev, data, ...a) { let attach = false; if (ev === 'message' && data && data.length < 65536) { try { attach = /^\\{"type":"attach"[,}]/.test(String(data)); } catch {} }
  if (!attach) return e1.call(this, ev, data, ...a);
  if (!open) { open = true; turn++; setImmediate(() => { open = false; }); }
  const c0 = cpu(); try { return e1.call(this, ev, data, ...a); } finally { const c = cpu(); try { fs.appendFileSync(${JSON.stringify(attachLog)}, Date.now() + ' ' + turn + ' ' + ((c.user - c0.user) + (c.system - c0.system)) + '\\n'); } catch {} } }; } } }
`);
  // …and (ckpt61 hosted cure, 主开发 2026-11-19 20:39Z) THE WHOLE ATTACH, turn by turn. The block put waits on the attach's
  // path (B-299b A2's task-state warm before the join, the paced resume's read off the loop): the emit above now ends at the
  // FIRST wait, so it times the receipt's prefix, not the attach. This meter follows every attach from its receipt to its
  // «attached» send: every async resource made inside the attach's handler — transitively, through each continuation — is
  // TAGGED (async_hooks init), each tagged callback's thread CPU is charged to the loop TURN it runs in (a turn = the work
  // charged before the next check phase: one setImmediate per turn that had attach work — never a spinning loop). Lines:
  // 'W <ms> <turn> <cpu µs> <attaches charged> <attached sends> <receipts>' per turn; 'S <ms> <turn> <cpu µs of that attach>' at
  // each «attached» send. The hook is enabled at the first attach (the boot runs without it); the same meter runs in both
  // variants, so its own cost is in both.
  const wholeLog = scratch(`rstorm-${variant}-whole`); dirs.add(wholeLog);
  // (its reader's small 4) the hook's cost stays OUT of the suite's other timed legs: the suite writes this file once the
  // MEASURED storm (s1) is over; the next attach receipt disables the hook for good (never armed again in this server)
  // lane bl-release (its find, 11-26): the off-file was a FIXED name in the machine's shared /tmp that no run removed — on a reused
  // test machine every run after the first found it and disarmed its meter at the second receipt (the (d) legs read zero turns)
  const wholeOff = scratch(`rstorm-${variant}-whole-off`); dirs.add(wholeOff);
  // 主开发 r4894: A LEFT-OVER FILE OF AN EARLIER RUN CANNOT DISARM THIS RUN's METER — one stands where the old form kept it (the fixed
  // name in the shared temp folder): planted here exclusively when none is there (removed at the end only then), and the meter
  // must still arm in both storms (its red: the fixed name back). Two runs of this form overlapping on one machine: the one that
  // planted the file removes it at its end while the other still runs — harmless (the other read `there` at its own start, and the
  // file is this suite's own, never a person's)
  const OLD_OFF = path.join(path.dirname(wholeLog), `rstorm-${variant}-whole-off`);
  let plantedOld = false; try { fs.writeFileSync(OLD_OFF, 'an earlier run\n', { flag: 'wx' }); plantedOld = true; } catch { }
  if (plantedOld) dirs.add(OLD_OFF);
  const leftover = { at: OLD_OFF, there: fs.existsSync(OLD_OFF), planted: plantedOld, own: wholeOff, ownAbsent: !fs.existsSync(wholeOff) };
  fs.appendFileSync(preload, `{ const wt = require('worker_threads'); if (wt.isMainThread) { let WS = null; try { WS = require('module').createRequire(process.cwd() + '/server.js')('ws'); } catch {}
if (WS && WS.prototype && typeof WS.prototype.emit === 'function') { const ah = require('async_hooks');
const now = typeof process.threadCpuUsage === 'function' ? () => { const c = process.threadCpuUsage(); return c.user + c.system; } : () => { const c = process.cpuUsage(); return c.user + c.system; };
const tag = new Map(), open = new Map(); let cur = null, quiet = false, cid = null, ccur = null, c0 = 0, wturn = 0, wopen = false, acc = new Map(), sent = 0, recv = 0, hook = null, doneLater = null;
const flush = () => { wopen = false; let us = 0; for (const v of acc.values()) us += v; try { fs.appendFileSync(${JSON.stringify(wholeLog)}, 'W ' + Date.now() + ' ' + wturn + ' ' + us + ' ' + acc.size + ' ' + sent + ' ' + recv + '\\n'); } catch {} acc = new Map(); sent = 0; recv = 0; };
const markTurn = () => { if (wopen) return; wopen = true; wturn++; quiet = true; try { setImmediate(flush); } finally { quiet = false; } };
// work is charged ONLY while its attach is open (from its receipt to its «attached» send): what a resource made inside an
// attach does after that send (a worker started lazily, a cache's timer) is not the attach's
const charge = (sid, us) => { if (!open.has(sid)) return; markTurn(); acc.set(sid, (acc.get(sid) || 0) + us); open.set(sid, open.get(sid) + us); };
const done = (sid) => { if (!open.has(sid)) return; try { fs.appendFileSync(${JSON.stringify(wholeLog)}, 'S ' + Date.now() + ' ' + wturn + ' ' + open.get(sid) + '\\n'); } catch {} open.delete(sid); };
let off = false;
const arm = () => { if (hook || off) return; hook = ah.createHook({
  init(id, type, trigger) { try { if (quiet) return; const sid = cur || tag.get(ah.executionAsyncId()) || tag.get(trigger); if (sid) tag.set(id, sid); } catch {} },
  before(id) { try { if (cid !== null) return; const sid = tag.get(id); if (sid && open.has(sid)) { cid = id; ccur = sid; c0 = now(); } } catch {} },
  after(id) { try { if (id !== cid) return; const sid = ccur; cid = null; ccur = null; charge(sid, now() - c0); if (doneLater === sid) { doneLater = null; done(sid); } } catch {} },
  destroy(id) { try { tag.delete(id); } catch {} } }); hook.enable(); };
const e1 = WS.prototype.emit;
WS.prototype.emit = function (ev, data, ...a) { let sid = null; if (ev === 'message' && data && data.length < 65536) { try { const t = String(data); if (/^\\{"type":"attach"[,}]/.test(t)) { const m = /"sessionId":"([^"]+)"/.exec(t); sid = m ? m[1] : 'attach'; } } catch {} }
  if (sid && hook && fs.existsSync(${JSON.stringify(wholeOff)})) { try { hook.disable(); } catch {} hook = null; off = true; open.clear(); tag.clear(); try { fs.appendFileSync(${JSON.stringify(wholeLog)}, 'OFF ' + Date.now() + '\\n'); } catch {} }
  if (!sid || off || cur !== null || cid !== null) return e1.call(this, ev, data, ...a);
  arm(); open.set(sid, 0); markTurn(); recv++; cur = sid; const s0 = now();
  try { return e1.call(this, ev, data, ...a); } finally { cur = null; charge(sid, now() - s0); if (doneLater === sid) { doneLater = null; done(sid); } } };
const sd = WS.prototype.send;
WS.prototype.send = function (data, ...a) { const r = sd.call(this, data, ...a);
  try { if (typeof data === 'string' && data.startsWith('{"type":"attached"')) { const m = /"sessionId":"([^"]+)"/.exec(data.slice(0, 300)); const sid = m && m[1];
    if (sid && open.has(sid)) { markTurn(); sent++; if (cur === sid || ccur === sid) doneLater = sid; else done(sid); } } } catch {}
  return r; }; } } }
`);
  let journal = '';
  // (j): the server's own journal line for a cut is the FIRST sign of it (the telemetry ledger flushes seconds later), and the one that
  // NAMES its conversation (the ledger masks the name): every one is kept, and the burst's own (`cutSid`) stops the burst
  let cutSeenAt = 0, cutSid = null; const cutIds = [];
  const lineReader = () => { let rest = ''; return (d) => { const t = String(d); journal = (journal + t).slice(-20000); const ls = (rest + t).split('\n'); rest = ls.pop().slice(-4000);
    for (const l of ls) { const m = /\[ws\] (\S+): a client stopped draining/.exec(l); if (!m) continue; cutIds.push(m[1]); if (!cutSeenAt && m[1] === cutSid) cutSeenAt = Date.now(); } }; };
  // ONE start of this suite's hub (test-architecture §57c counts the starts outside scripts/hub-boot.mjs): the first, and (k)'s restart
  const bootHub = () => {
    // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the hub starts through THE ONE SCRUB (the train's hub form), TMPDIR this suite's own folder
    const p = spawn(process.execPath, ['-r', preload, 'server.js'], { cwd: wt, stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...driverEnv(process.env), TMPDIR: SCRUB_TMP, ...VNC_ENV, PORT: String(PORT), HOME: fakeHome, CLAUDE_CMD: stub, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '' } });
    procs.add(p); p.stdout.on('data', lineReader()); p.stderr.on('data', lineReader());
    return p;
  };
  const HUB = hubEnds([wt, fakeHome, cwd]); hubs.add(HUB);
  const srv = bootHub();
  const chromeDir = scratch(`rstorm-${variant}-chrome`); dirs.add(chromeDir);
  // B-1279 hub slice A2 (主开发 r11409, lane bl-ci): the browser starts through THE ONE SCRUB, handed this suite's own temp folder
  const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox',
    '--disable-dev-shm-usage', '--window-size=1500,1050', '--disable-background-timer-throttling', `--user-data-dir=${chromeDir}`, 'about:blank'], { stdio: 'ignore', env: driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }) });
  procs.add(chrome);
  const up = await until(async () => (await fetch(`http://127.0.0.1:${PORT}/api/home`)).ok, 60000);
  if (!up) throw new Error(`${variant}: the scratch server never answered\n${journal.slice(-1500)}`);

  // ── 19 LIVE chat sessions through the real create path (stub CLI behind the real wrapper) ──
  const ctl = new WebSocket(`ws://127.0.0.1:${PORT}/ws`);
  const frames = []; ctl.on('message', (d) => { if (d.length > 65536) return; try { frames.push(JSON.parse(String(d))); } catch { } }); // (a big-burst frame is nobody's evidence here)
  await new Promise((r, e) => { ctl.on('open', r); ctl.on('error', e); });
  const ids = [];
  for (let i = 0; i < N; i++) {
    ctl.send(JSON.stringify({ type: 'create', backend: 'claude', mode: 'chat', cwd, resume: true, resumeId: SIDS[i], reqId: 'c' + i, name: 'storm ' + i, cols: 80, rows: 24 }));
    await until(() => frames.some((m) => (m.type === 'created' || m.type === 'error') && m.reqId === 'c' + i), 20000, 100);
    const c = frames.find((m) => m.type === 'created' && m.reqId === 'c' + i);
    if (!c) throw new Error(`${variant}: create ${i} failed: ${JSON.stringify(frames.find((m) => m.reqId === 'c' + i) || frames.slice(-2)).slice(0, 400)}`);
    ids.push(c.sessionId);
  }
  const killAll = async () => {
    for (const id of ids) { try { ctl.send(JSON.stringify({ type: 'kill', sessionId: id })); } catch { } }
    await until(() => ids.every((id) => frames.some((m) => (m.type === 'killed' || m.type === 'exited') && m.sessionId === id)), 10000, 200);
  };

  // ── CDP ──
  let target = null;
  for (let i = 0; i < 80 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json()).find((x) => x.type === 'page'); } catch { } if (!target) await sleep(250); }
  if (!target) throw new Error('chrome never exposed a CDP page target');
  const cdpWs = new WebSocket(target.webSocketDebuggerUrl, { maxPayload: 256 * 1024 * 1024 });
  await new Promise((r) => cdpWs.on('open', r));
  let seq = 0; const pend = new Map(); const pageErrors = []; let debuggerPaused = 0;
  cdpWs.on('message', (d) => {
    const m = JSON.parse(d);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') pageErrors.push(m.params?.exceptionDetails?.exception?.description || m.params?.exceptionDetails?.text || '?');
    if (m.method === 'Debugger.paused' && !debuggerPaused) debuggerPaused = Date.now(); // (j): the freeze landed
  });
  const cdp = (method, params = {}) => new Promise((res) => { const id = ++seq; pend.set(id, res); cdpWs.send(JSON.stringify({ id, method, params })); });
  const ev = async (expr) => {
    const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    return r.result?.result?.value;
  };
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/?cb=${Date.now()}` });
  if (!await until(() => ev('!!(window.app && window.app.ready)'), 30000)) throw new Error('the app never booted');
  await ev('window.app.ready.then(() => true)');

  // ── the layout: 14 hidden FIRST in window order, 5 displayed last ──
  //   0–4 → desktop B · 5–9 → desktop C · 10, 11 = tab hosts behind guests 14, 15 · 12, 13 minimized · 14–18 displayed
  const setup = await ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const ids = ${JSON.stringify(ids)}, cwd = ${JSON.stringify(cwd)};
    const app = window.app, dm = app.desktopManager, wm = app.wm;
    const deskB = dm.createDesktop('B'), deskC = dm.createDesktop('C');
    const wins = [];
    for (let i = 0; i < ids.length; i++) { wins.push(app.attachSession(ids[i], 'storm ' + i, cwd, { mode: 'chat', backend: 'claude' }).id); await sleep(60); }
    const view = (i) => app.sessions.get(wins[i]);
    const t0 = Date.now();
    while (Date.now() - t0 < 240000) {
      if (wins.every((w, i) => view(i) && view(i)._messages && view(i)._messages.length > 0 && view(i)._total > 0)) break;
      await sleep(500);
    }
    const loaded = wins.filter((w, i) => view(i) && view(i)._messages?.length > 0 && view(i)._total > 0).length;
    for (let i = 0; i < 5; i++) dm.moveWindowToDesktop(wins[i], deskB);
    for (let i = 5; i < 10; i++) dm.moveWindowToDesktop(wins[i], deskC);
    wm.createTabChain(wm.windows.get(wins[10]), wm.windows.get(wins[14]));
    wm.createTabChain(wm.windows.get(wins[11]), wm.windows.get(wins[15]));
    wm.minimize(wins[12]); wm.minimize(wins[13]);
    wm.syncHiddenViews?.();
    await sleep(1500);
    // receipt stamps FIRST in the dispatch (before any view's handler runs)
    const S = window.__storm = { sends: [], acks: [], attached: [], conn: [], lh: [], reset: [], catchUp: [] };
    const sidToWin = {}; ids.forEach((s, i) => { sidToWin[s] = i; });
    app.ws.globalHandlers.unshift((m) => {
      if (m.type === 'attach-ack' && m.sessionId in sidToWin) S.acks.push({ i: sidToWin[m.sessionId], t: performance.now(), re: m.progress !== undefined || m.queued !== undefined });
      else if (m.type === 'attached' && m.sessionId in sidToWin) S.attached.push({ i: sidToWin[m.sessionId], t: performance.now() });
    });
    const send0 = app.ws.send.bind(app.ws);
    app.ws.send = (m) => { if (m && m.type === 'attach' && m.sessionId in sidToWin) S.sends.push({ i: sidToWin[m.sessionId], t: performance.now() }); return send0(m); };
    app.ws._stateListeners.unshift((c) => S.conn.push({ c, t: performance.now(), wall: Date.now() })); // FIRST: before any view's handler sends
    // the three ways a re-attach can touch a view's DOM: loadHistory (rebuild or identical-skip), the
    // epoch-changed _fullViewReset, the same-epoch _reattachCatchUp (an HTTP fetch of what was missed)
    const wrap = (v, i, name, bucket) => { const orig = v[name]; if (typeof orig !== 'function') return; v[name] = function (...a) { S[bucket].push({ i, t: performance.now() }); return orig.apply(this, a); }; };
    wins.forEach((w, i) => { const v = view(i); if (!v) return; wrap(v, i, 'loadHistory', 'lh'); wrap(v, i, '_fullViewReset', 'reset'); wrap(v, i, '_reattachCatchUp', 'catchUp'); });
    window.__stormWins = wins;
    const diag = wins.map((w, i) => { const v = view(i); return v ? { n: v._messages?.length, total: v._total, ro: !!v._readOnly, disc: !!v._disconnected } : null; });
    return { loaded, diag, waitedMs: Date.now() - t0, suspended: wins.map((w, i) => !!view(i)?._suspended), reasons: wins.map((w, i) => [...(view(i)?._hiddenReasons || [])].join('+')) };
  })()`);
  check(`${variant}: all ${N} live windows loaded their history (${setup.loaded}/${N}, ${Math.round(setup.waitedMs / 1000)} s)`, setup.loaded === N, JSON.stringify(setup.diag) + '\n' + journal.slice(-800));
  const hiddenIdx = setup.suspended.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
  check(`${variant}: ${N_HIDDEN} windows are SUSPENDED (desktop / tab / minimized) and ${N_VISIBLE} displayed (${setup.reasons.map((r, i) => i + ':' + (r || 'shown')).join(' ')})`,
    hiddenIdx.length === N_HIDDEN && verdictOf(hiddenIdx.every((i) => i < 14)), setup.reasons);

  // quiet: the heartbeat round that covers the storm must not also cover the setup's rebuilds
  await sleep(31000);

  const storm = async ({ unhide = null } = {}) => ev(`(async () => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const S = window.__storm, wins = window.__stormWins, app = window.app;
    for (const k of ['sends', 'acks', 'attached', 'conn', 'lh', 'reset', 'catchUp']) S[k].length = 0;
    const skipsBefore = wins.map((w) => (app.sessions.get(w)?._traceRing || []).filter((e) => e.tag === 'loadHistory:identical-skip').length);
    const tDrop = performance.now(), dropWall = Date.now();
    app.ws.ws.close();
    let t = Date.now(); while (!S.conn.some((c) => c.c) && Date.now() - t < 20000) await sleep(20);
    const conn = S.conn.find((c) => c.c);
    if (!conn) return { error: 'never reconnected' };
    let tUnhide = null;
    if (${unhide == null ? 'false' : 'true'}) {
      while (performance.now() < conn.t + 500) await sleep(5);
      tUnhide = performance.now();
      app.wm.restore(wins[${unhide == null ? 0 : unhide}]);
    }
    t = Date.now();
    while (Date.now() - t < 60000) {
      const got = new Set(S.attached.filter((a) => a.t >= conn.t).map((a) => a.i));
      if (got.size === wins.length) break;
      await sleep(50);
    }
    await sleep(1500);
    const skipsAfter = wins.map((w) => (app.sessions.get(w)?._traceRing || []).filter((e) => e.tag === 'loadHistory:identical-skip').length);
    const queued = wins.map((w) => (app.sessions.get(w)?._traceRing || []).filter((e) => e.tag === 'reconnect:attach' && e.t >= dropWall).map((e) => e.why));
    // chunk D: what each re-attach cost on the wire (src/lib/ws.js's attach-frame ring) and which rung it took
    const sidSet = new Set(${JSON.stringify(ids)});
    const af = (window.__vsAttachFrames || []).filter((f) => f.t >= dropWall && sidSet.has(f.sid));
    const heldTr = wins.map((w) => (app.sessions.get(w)?._traceRing || []).filter((e) => e.tag === 'reattach:held' && e.t >= dropWall));
    const rel = (x) => Math.round(x - conn.t);
    return {
      dropWall, endWall: Date.now(), connWall: conn.wall, reconnectAfterDropMs: Math.round(conn.t - tDrop), unhideAt: tUnhide == null ? null : rel(tUnhide),
      sends: S.sends.filter((s) => s.t >= conn.t).map((s) => ({ i: s.i, t: rel(s.t) })),
      acks: S.acks.filter((a) => a.t >= conn.t && !a.re).map((a) => ({ i: a.i, t: rel(a.t) })),
      attached: S.attached.filter((a) => a.t >= conn.t).map((a) => ({ i: a.i, t: rel(a.t) })),
      lh: S.lh.filter((x) => x.t >= conn.t).length, resets: S.reset.filter((x) => x.t >= conn.t).length, catchUps: S.catchUp.filter((x) => x.t >= conn.t).length,
      skips: skipsAfter.reduce((n, v, i) => n + (v - skipsBefore[i]), 0),
      queued,
      frames: { n: af.length, slab: af.filter((f) => f.slab).length, held: af.filter((f) => f.held).length, bytes: af.reduce((a, f) => a + f.len, 0), slabBytes: af.filter((f) => f.slab).reduce((a, f) => a + f.len, 0), replayOps: af.reduce((a, f) => a + (f.replay || 0), 0) },
      heldApplied: heldTr.reduce((a, t) => a + t.reduce((b, e) => b + (e.applied || 0), 0), 0), heldViews: heldTr.filter((t) => t.length).length,
    };
  })()`);

  const telemetryMetric = (name, fromWall, toWall) => {
    const dir = path.join(wt, 'data', 'telemetry');
    let recs = [];
    try { for (const f of fs.readdirSync(dir)) if (/^events-.*\.ndjson$/.test(f)) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.name === name) recs.push(r); } catch { } } } catch { }
    return recs.filter((r) => r.ts >= fromWall && r.ts <= toWall).map((r) => r.value);
  };
  const telemetryGaps = (fromWall, toWall) => telemetryMetric('srv-loop-gap-ms', fromWall, toWall);
  // r7927 (stage B's round): the ledger read after ITS OWN FLUSH, never after a sleep — the hub's Diagnostics summary door flushes the
  // ledger first (server.js /api/telemetry/summary: telemetry.flush() before it reads), so every row stamped before the ask is on disk
  const ledgerFlushed = async () => { try { await fetch(`http://127.0.0.1:${PORT}/api/telemetry/summary?days=1`, { signal: AbortSignal.timeout(30000) }); } catch { } };
  const telemetryEvents = (name, fromWall, toWall) => {
    const dir = path.join(wt, 'data', 'telemetry'); const recs = [];
    try { for (const f of fs.readdirSync(dir)) if (/^events-.*\.ndjson$/.test(f)) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.name === name && r.ts >= fromWall && r.ts <= toWall) recs.push(r); } catch { } } } catch { }
    return recs;
  };
  const bufSamples = (fromWall, toWall) => {
    // buf/frame = every frame on every socket; msgBuf/msgFrame = on the socket(s) that were sent `lagged`, the queue right after a stamped `msg` frame went out (the frames the cut governs)
    // pageBuf = the largest queue right after a stamped `msg` frame on a PAGE socket (op-seq capable), cut or not
    let buf = 0, frame = 0, msgBuf = 0, msgFrame = 0, pageBuf = 0;
    try { for (const l of fs.readFileSync(bufLog, 'utf8').split('\n')) { const [t, b, f, mb, mf, pb] = l.split(' ').map(Number); if (t >= fromWall && t <= toWall + 250) { if (b > buf) buf = b; if (f > frame) frame = f; if (mb > msgBuf) msgBuf = mb; if (mf > msgFrame) msgFrame = mf; if (pb > pageBuf) pageBuf = pb; } } } catch { }
    return { buf, frame, msgBuf, msgFrame, pageBuf };
  };
  const jsonlReads = (fromWall, toWall) => {
    const out = { main: 0, worker: 0 };
    try { for (const l of fs.readFileSync(jsonlLog, 'utf8').split('\n')) { const [t, th, n] = l.split(' ').map(Number); if (t >= fromWall && t <= toWall + 250) out[th === 0 ? 'main' : 'worker'] += n; } } catch { }
    return out;
  };
  let round = 0;
  const liveTurns = () => { round++; let b = 0; if (APPEND_KB > 0) for (const sid of SIDS) b += appendLiveTurn(proj, sid, round, APPEND_KB); return b; };

  const loopDelay = (fromWall, toWall) => {
    let max = 0;
    try { for (const l of fs.readFileSync(loopLog, 'utf8').split('\n')) { const [t, v] = l.split(' ').map(Number); if (t >= fromWall && t <= toWall + 250 && v > max) max = v; } } catch { }
    return Math.round(max);
  };
  // the attach meter over one storm: per attach its turn + CPU µs ⇒ the count, the receipts before the first slot came due
  // (stamped after the handler: a stall can only make one look later), the costliest turn (attaches, CPU), the sum
  const attachWork = ({ dropWall, endWall, connWall }) => {
    let clock = '?'; const rows = [];
    try { for (const l of fs.readFileSync(attachLog, 'utf8').split('\n')) { if (l.startsWith('# ')) { clock = l.slice(2); continue; } const [t, turn, us] = l.split(' ').map(Number); if (t >= dropWall && t <= endWall) rows.push({ t, turn, us }); } } catch { }
    const turns = new Map(); for (const r of rows) { const x = turns.get(r.turn) || { n: 0, us: 0 }; x.n++; x.us += r.us; turns.set(r.turn, x); }
    const ts = [...turns.values()];
    return { clock, n: rows.length, early: rows.filter((r) => r.t < connWall + VV.RECONNECT_BASE_MS).length, turns: ts.length, sumUs: rows.reduce((a, r) => a + r.us, 0),
      maxTurnN: Math.max(0, ...ts.map((x) => x.n)), maxTurnUs: Math.max(0, ...ts.map((x) => x.us)), perTurn: ts.map((x) => x.n), firstUs: rows.length ? rows[0].us : 0 };
  };
  // THE WHOLE ATTACH over one storm (the meter above): per loop turn the CPU of every attach's work in it — receipts and
  // continuations alike — and the «attached» sends it made; per attach, its whole CPU from receipt to send
  const wholeWork = ({ dropWall, endWall }) => {
    const turns = [], done = [];
    try { for (const l of fs.readFileSync(wholeLog, 'utf8').split('\n')) { const p = l.split(' '); if (p[0] !== 'W' && p[0] !== 'S') continue; const v = p.slice(1).map(Number); if (!(v[0] >= dropWall && v[0] <= endWall)) continue;
      if (p[0] === 'W') turns.push({ t: v[0], turn: v[1], us: v[2], n: v[3], sent: v[4], recv: v[5] }); else done.push({ t: v[0], turn: v[1], us: v[2] }); } } catch { }
    const sends = turns.filter((x) => x.sent > 0);
    return { turns: turns.length, sumUs: turns.reduce((a, x) => a + x.us, 0), maxTurnUs: Math.max(0, ...turns.map((x) => x.us)),
      maxTurnSent: Math.max(0, ...turns.map((x) => x.sent)), sendTurns: sends.length, perTurnSent: sends.map((x) => x.sent), done: done.length,
      doneSumUs: done.reduce((a, x) => a + x.us, 0), firstTurnUs: turns.length ? turns[0].us : 0 };
  };
  const appended = liveTurns();
  await sleep(300); // the preload's 250 ms flush: the append's own reads (none — the harness writes) never land in the window
  const s1 = await storm();
  try { fs.writeFileSync(wholeOff, String(Date.now())); } catch { }   // the measured storm is over: the whole-attach meter disarms at the next receipt
  if (s1.error) throw new Error(`${variant}: ${s1.error}`);
  // the heartbeat ticks every 30 s: wait until the round(s) covering the storm are recorded + flushed
  await sleep(Math.max(0, s1.endWall + 33000 - Date.now()));   // the measured span (its loop gaps), not a wait for the ledger
  await ledgerFlushed();   // r7927: the span's last rows flushed by the ledger's own door before they are read
  const gaps = telemetryGaps(s1.dropWall - 200, s1.endWall + 33000);
  const sum = (xs) => Math.round(xs.reduce((a, b) => a + b, 0) * 10) / 10;
  const result = { leftover, storm: s1, gapMax: gaps.length ? Math.max(...gaps) : 0, gaps, loopMax: loopDelay(s1.dropWall, s1.endWall), work: attachWork(s1), whole: wholeWork(s1),
    // the server's own heartbeat counters over the storm's round(s): a round tainted by a stall > 5 s, a client terminated
    hb: { tainted: telemetryEvents('ws-heartbeat-stall-skip', s1.dropWall - 200, s1.endWall + 33000).length, terminated: telemetryEvents('ws-heartbeat-terminate', s1.dropWall - 200, s1.endWall + 33000).length },
    appended, jsonl: jsonlReads(s1.dropWall, s1.endWall),
    parseBytes: sum(telemetryMetric('srv-jsonl-parse-bytes', s1.dropWall - 200, s1.endWall + 33000)),
    parseMs: sum(telemetryMetric('srv-jsonl-parse-ms', s1.dropWall - 200, s1.endWall + 33000)) };

  if (variant === 'fix') {
    // (e) un-hide a minimized window (slot 3 ⇒ 2250 ms) 500 ms after the reconnect
    liveTurns();
    await sleep(300);
    const s2 = await storm({ unhide: 13 });
    result.unhide = s2;
  }

  // ── (i) chunk D: LIVE RECORDS IN FLIGHT across the drop, then every window vs the server ──
  // THE REFERENCE: the server normalizer's messages for each window's own [start, end), fetched
  // fresh (GET /api/session-messages — a live session answers from its normalizer) AFTER the
  // bursts ended; a window equals it when its cards (id, role, status, toolStatus, content) and
  // their DOM order match exactly.
  // `lines`: the file line of each card too (it comes in a record of its own, after the turn: (j) asks for it, (i) reads once and does not)
  await ev(`(() => { window.__stormDomCheck = async (lines = false) => {
    const app = window.app, wins = window.__stormWins, out = [];
    for (let i = 0; i < wins.length; i++) {
      const v = app.sessions.get(wins[i]);
      if (!v) { out.push({ i, eq: false, why: 'no view' }); continue; }
      const ids = v._getSessionIds();
      const start = v._windowStart, end = v._windowEnd;
      const q = new URLSearchParams({ backend: ids.backend || 'claude', backendSessionId: ids.backendSessionId, cwd: ids.cwd || '', offset: String(start), limit: String(end - start) });
      let d = null; try { d = await (await fetch('/api/session-messages?' + q)).json(); } catch (e) { out.push({ i, eq: false, why: String(e) }); continue; }
      const proj = (m) => JSON.stringify([m.id, m.role, m.status || null, m.toolStatus || null, ...(lines ? [Number.isInteger(m.srcLine) ? m.srcLine : null] : []), m.content]);
      const want = (d.messages || []).map(proj), have = v._messages.map(proj);
      let firstDiff = -1; for (let k = 0; k < Math.max(want.length, have.length); k++) if (want[k] !== have[k]) { firstDiff = k; break; }
      const domIds = [...v._messageList.querySelectorAll(':scope > [data-msg-id]')].map((el) => el.dataset.msgId);
      const elIds = v._messages.filter((m) => v._elements.get(m.id)?.isConnected).map((m) => m.id);
      out.push({ i, eq: firstDiff < 0 && d.total === v._total, domOrder: JSON.stringify(domIds) === JSON.stringify(elIds), n: want.length, total: v._total, srvTotal: d.total, firstDiff,
        diff: firstDiff < 0 ? null : { want: (want[firstDiff] || '').slice(0, 160), have: (have[firstDiff] || '').slice(0, 160) } });
    }
    return out;
  }; return true; })()`);
  const burstAll = () => { for (const id of ids) ctl.send(JSON.stringify({ type: 'chat-input', sessionId: id, text: 'VS_BURST ' + Date.now(), msgId: 'burst-' + id + '-' + Date.now() })); };
  await sleep(1000);
  const tBurst = Date.now();
  burstAll();
  await sleep(150); // the first records are out; the rest are in flight for ~3 s across the drop
  const s3 = await storm();
  await sleep(Math.max(0, tBurst + 3200 + 2000 - Date.now())); // every burst ended (12 × 240 ms) + settle
  result.inflight = { storm: s3, dom: await ev('window.__stormDomCheck()') };

  // ── (j) chunk D, fix only: the LAGGED leg — one displayed window's socket stops draining ──
  // THE STALL IS CONSTRUCTED, NOT HOPED FOR (2.369.167 r1 — the Actions mirror's red on 3207e03b,
  // both attempts: ws-lagged 0, the queue 0). The first cut throttled the page's network with
  // Network.emulateNetworkConditions and fell back to a 15 s busy-wait only after 20 s without a cut:
  // the runner's chrome does not throttle websocket reads, so the page drained the whole 25.6 MB
  // burst at full speed and the busy-wait froze a page whose burst was already over. THE FREEZE:
  // the page's main thread is PAUSED (CDP Debugger.pause, confirmed by its Debugger.paused event)
  // BEFORE the burst — a paused renderer reads nothing from its socket's data pipe, so the kernel
  // buffers fill and the server MUST queue — and resumed only after the server was seen to cut.
  // THE BURST IS BOUNDED BY THE CUT, not by a count: the stub emits 400 KB tool results until the
  // harness creates its STOP file (at most BIG_MAX_FRAMES), so whatever the kernel's socket
  // buffers absorb on a machine (tcp_rmem/tcp_wmem, the browser's pipe), the queue reaches the
  // limit. BOTH BURSTS ARE PACED (one 400 KB frame per BIG_PACE_S): measured, the UNPACED burst is
  // cut on this box with NO stall at all (the server emits faster than the renderer paints 400 KB
  // cards — full CPU and `taskset -c 0` alike) while the runner's page drained it at 0 queue: the old
  // leg was green here by the page's natural lag and red there by its absence. Paced, the freeze is
  // the only difference between the two legs. THE CONTROL runs first: the same paced burst with no
  // freeze on the same page must never be cut — the page's own socket queue printed, 0 ws-lagged —
  // or the freeze proves nothing.
  if (variant === 'fix') {
    const LAG_WIN = 16;
    const lagSid = ids[LAG_WIN];
    cutSid = lagSid; const cutsBefore = cutIds.length;
    const BIG_CONTROL_FRAMES = 64, BIG_MAX_FRAMES = 160, BIG_PACE_S = process.env.VS_STORM_BIG_PACE || '0.15'; // (VS_STORM_BIG_PACE=none: the unpaced burst — a debugging aid, never the gate)
    const STOP = stub + '.stop', DONE = stub + '.done';
    const lagBefore = telemetryEvents('ws-lagged', 0, Date.now() + 1).length;
    const traceLagged = () => ev(`(window.app.sessions.get(window.__stormWins[${LAG_WIN}])?._traceRing || []).filter((e) => e.tag === 'lagged').length`);
    const bigBurst = (n) => {
      try { fs.rmSync(STOP, { force: true }); fs.rmSync(DONE, { force: true }); } catch { }
      const t = Date.now();
      ctl.send(JSON.stringify({ type: 'chat-input', sessionId: lagSid, text: `VS_BIG_BURST n=${n} pace=${BIG_PACE_S} t=${t}`, msgId: 'big-' + t }));
      return t;
    };
    const burstDone = (ms) => until(() => fs.existsSync(DONE), ms, 200);
    const emitted = () => { try { return Number(fs.readFileSync(DONE, 'utf8').trim().split(' ')[1]); } catch { return null; } };
    const settledEq = async (ms) => { let dom = null; const ok = await until(async () => { dom = (await ev('window.__stormDomCheck()'))[LAG_WIN]; return !!(dom && dom.eq && dom.domOrder); }, ms, 500); return { ok, dom }; };

    // ① THE CONTROL: no freeze — the page drains, the cut never fires
    const tracedC0 = await traceLagged();
    const tC = bigBurst(BIG_CONTROL_FRAMES);
    const cDone = await burstDone(90000);
    const cEq = await settledEq(30000);
    await sleep(600);
    result.lagControl = { frames: emitted(), done: cDone, eq: cEq.ok, dom: cEq.dom, lagged: telemetryEvents('ws-lagged', tC - 50, Date.now() + 1).length, traced: (await traceLagged()) - tracedC0, buf: bufSamples(tC - 50, Date.now()), ms: Date.now() - tC };

    // ② THE FREEZE: pause the page's main thread, THEN burst until the server cuts it
    const tracedBefore = await traceLagged();
    await cdp('Debugger.enable');
    debuggerPaused = 0;
    const tPause = Date.now();
    cdp('Debugger.pause'); // not awaited: the reply may wait for the pause to land
    // the pause lands on the page's next statement (the app runs a timer or a frame callback every
    // second); a no-op evaluation is the nudge if nothing ran
    if (!await until(() => debuggerPaused, 1500, 20)) cdp('Runtime.evaluate', { expression: '0' });
    const paused = await until(() => debuggerPaused, 8000, 20);
    const pausedAfterMs = debuggerPaused ? debuggerPaused - tPause : null;
    cutSeenAt = 0;
    const tLag = bigBurst(BIG_MAX_FRAMES);
    // the cut is visible SERVER-side (the page cannot read its frame until it drains): its journal
    // line stops the burst at once, then the telemetry ledger (flushed ≤ 2 s later) is the count
    await until(() => cutSeenAt, 90000, 50);
    const tCut = cutSeenAt || Date.now();
    fs.writeFileSync(STOP, String(tCut)); // the burst ends at the cut (the stub checks between frames)
    // TWO OTHERS SPEAK while the page stands still and the queue is past the limit: a hidden window's conversation and a displayed one's,
    // each a whole small turn of many records (the first is what cuts it, the rest must not cut it again)
    const SPEAK = [3, 15], cutsAll = () => cutIds.slice(cutsBefore);
    if (cutSeenAt) { for (const i of SPEAK) ctl.send(JSON.stringify({ type: 'chat-input', sessionId: ids[i], text: 'VS_BURST ' + Date.now(), msgId: 'other-' + i + '-' + Date.now() })); await until(() => SPEAK.every((i) => cutsAll().includes(ids[i])), 15000, 50); }
    let lagged = [];
    await until(() => { lagged = telemetryEvents('ws-lagged', tLag - 50, Date.now() + 1); return lagged.length > 0; }, 15000, 250);
    const stopped = await burstDone(60000);
    // the queue up to the moment the cut was SEEN (the ledger flushes ≤ 2 s after it): the page is
    // still paused, so no re-attach can have happened — every frame queued here is the burst itself
    const bufAtCut = bufSamples(tLag - 50, tCut);
    await sleep(1000); // more of the burst, if any, is refused, never queued
    const bufMax = bufSamples(tLag - 50, Date.now());
    const frozenMs = Date.now() - (debuggerPaused || tPause);
    await cdp('Debugger.resume');
    const tOpen = Date.now();
    await until(async () => (await ev('document.readyState')) === 'complete', 10000, 250);
    const rec = await settledEq(30000);
    const recoveredMs = rec.ok ? Date.now() - tOpen : null;
    // …and every OTHER window: what a cut kept from one is there after its own re-attach (the lines still come: read until all stand equal)
    let whole = []; const wholeRead = async () => { whole = await ev('window.__stormDomCheck(true)'); return whole.length === N && whole.every((d) => d.eq && d.domOrder); };
    const wholeEq = await until(wholeRead, 45000, 500);
    // THE CONTROL of that reading: one card's file line changed on one page alone is SEEN, there and nowhere else, and only by the reading that asks for lines
    const LINE_WIN = 5, probe = wholeEq ? await ev(`(async () => { const m = window.app.sessions.get(window.__stormWins[${LINE_WIN}])._messages.at(-1), had = Object.prototype.hasOwnProperty.call(m, 'srcLine'), was = m.srcLine; m.srcLine = 987654321;
      try { const bad = (l) => l.filter((d) => !d.eq).map((d) => d.i); return { win: ${LINE_WIN}, withLines: bad(await window.__stormDomCheck(true)), without: bad(await window.__stormDomCheck()) }; } finally { if (had) m.srcLine = was; else delete m.srcLine; } })()`) : null;
    await sleep(1500);
    await cdp('Debugger.disable');
    await ledgerFlushed();   // the ledger's count of the leg is read behind its own flush
    const traced = (await traceLagged()) - tracedBefore;
    const attachFrames = await ev(`(window.__vsAttachFrames || []).filter((f) => f.t >= ${tLag} && f.sid === ${JSON.stringify(lagSid)}).map((f) => ({ t: f.t, len: f.len, slab: f.slab, held: f.held, replay: f.replay }))`);
    result.lagged = { how: paused ? 'debugger-pause' : 'NOT PAUSED', pausedAfterMs, frozenMs, frames: emitted(), stopped, bufAtCut, reattachWhileFrozen: (attachFrames || []).filter((f) => f.t < tOpen).length,
      events: lagged.length, eventsTotal: telemetryEvents('ws-lagged', 0, Date.now() + 1).length - lagBefore, cuts: cutsOf(cutsAll(), ids, lagSid), spoke: SPEAK.map((i) => cutsAll().filter((id) => id === ids[i]).length), wholeEq, wholeBad: whole.filter((d) => !d.eq || !d.domOrder).slice(0, 3), probe, detail: lagged.map((e) => e.detail), cutAfterMs: tCut - tLag, bufMax, recoveredMs, dom: rec.dom, traced,
      attachFrames: (attachFrames || []).map((f) => ({ len: f.len, slab: f.slab, held: f.held, replay: f.replay })) };
  }
  // ── (k) STAGE B (主开发 r7043, the owner's «step four»): A HUB RESTART WITH THE WINDOWS NOT ON SCREEN (fix only, the last scene) ──
  // The hub is stopped (SIGTERM: its stores flushed, the conversations live on in dtach) and started again over the same data: every
  // history is unloaded. The open page reconnects by itself: each window held off-screen re-attaches saying shown:false (beside the
  // page's caps word) and is answered from its output ring alone — «not loaded: not_shown» — while each displayed one loads. Judged:
  // the frames and the answers; the transcript the hub PARSED over the return (its own srv-jsonl-parse-bytes rows — the meter's
  // premises read fast by r7403 (2)'s twin in test-claude-warm-pages) is no more than the displayed windows' own; then ONE hidden
  // window is shown: it asks once, loads, and the meter rises by its transcript (the meter sees a hidden window's load: the control)
  let srvB = null;
  if (variant === 'fix') {
    const TAIL = require(path.join(repo, 'src/adapters/codex.js')).JSONL_TAIL_BYTES;
    const MB = (b) => (b / 1048576).toFixed(1) + ' MB';
    const sizeOf = (i) => { try { return Math.min(fs.statSync(path.join(proj, `${SIDS[i]}.jsonl`)).size, TAIL); } catch { return 0; } };
    const pre = await ev(`(() => { const app = window.app, wins = window.__stormWins, S = window.__storm, sid = ${JSON.stringify(ids)};
      const idx = {}; sid.forEach((s, i) => { idx[s] = i; });
      S.b = { attached: [], sends: [] };
      app.ws.globalHandlers.unshift((m) => { if (m.type === 'attached' && m.sessionId in idx) S.b.attached.push({ i: idx[m.sessionId], cause: m.historyNotLoaded || null, t: Date.now() }); });
      const send1 = app.ws.send.bind(app.ws);
      app.ws.send = (m) => { if (m && m.type === 'attach' && m.sessionId in idx) S.b.sends.push({ i: idx[m.sessionId], shown: m.shown !== false, t: Date.now() }); return send1(m); };
      return wins.map((w) => !!app.sessions.get(w)?._suspended); })()`);
    const hidB = pre.map((s, i) => (s ? i : -1)).filter((i) => i >= 0), shownB = pre.map((s, i) => (s ? -1 : i)).filter((i) => i >= 0);
    const U = hidB.includes(12) ? 12 : hidB[hidB.length - 1];   // the window shown at the end: the minimized one
    // the HUB's own saved layouts, read at three moments (a miss prints them: r7783's storm red, «saved: []» after the reload — did the
    // hub hold the windows before its restart, after it, after the page's reload?): its desktops and each one's saved window count
    const hubLayouts = async () => { try { const d = await (await fetch(`http://127.0.0.1:${PORT}/api/layouts`)).json(); return { meta: (d.desktopMeta || []).map((m) => [String(m.id).slice(-6), m.name]), desks: Object.fromEntries(Object.entries(d.desktops || {}).map(([id, v]) => [String(id).slice(-6), ((v && v.autoSave && v.autoSave.windows) || []).length])), legacy: ((d.autoSave && d.autoSave.windows) || []).length, error: d.error || null }; } catch (e) { return String(e && e.message || e); } };
    // THE RELOAD's PREMISE (its read at 0513e93cf: the hub held NO window of the scene before the restart, 0 on every desktop): the
    // windows were built by script, and the layout's anti-echo guard saves only after a person's input (layout.js _userDirty: a real
    // keydown / pointerdown). One real key (Shift: nothing acts on it), the save asked, and the hub's own layouts read until they hold
    // the scene's windows — the Chinese reload restores only what the hub holds
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 });
    await ev('(() => { window.app.layoutManager.scheduleAutoSave(); return true; })()');
    const heldAll = (L) => L && L.desks && Object.values(L.desks).reduce((n, k) => n + k, 0) >= ids.length;
    const savedB = await until(async () => heldAll(await hubLayouts()), 15000, 250);
    const layBefore = await hubLayouts();
    if (savedB) check(`(k) STAGE B's reload premise formed: after a person's key the page saved its layout and the hub holds the scene's ${ids.length} windows (${JSON.stringify(layBefore && layBefore.desks)})`, true);
    else console.log(`  ⊘ SKIP (k) STAGE B, the page's reload in Chinese: its premise did NOT FORM — the hub held ${JSON.stringify(layBefore)} of the scene's ${ids.length} windows 15 s after a person's key and the save asked; the Chinese half is PARTIAL in this run (r7837: «not formed», never «wrong»)`);
    const tStop = Date.now();
    HUB.before({ HOME: fakeHome }, '(k) the restart');   // B-a2fc: the running hub's agent, held by its birth record before the stop takes its lineage
    try { srv.kill('SIGTERM'); } catch { }
    const exited = await until(() => srv.exitCode !== null || srv.signalCode !== null, 30000, 100);
    procs.delete(srv);
    srvB = bootHub();   // the same start as the first (§57c: one site)
    const upB = await until(async () => { try { return (await fetch(`http://127.0.0.1:${PORT}/api/home`)).ok; } catch { return false; } }, 60000);
    const tUp = Date.now();
    const layAfter = await hubLayouts();
    const back = await until(async () => (await ev(`new Set(window.__storm.b.attached.map((a) => a.i)).size`)) === ids.length, 90000, 500);
    await ledgerFlushed();   // r7927: the ledger flushed by its own door before it is read (was a 2.5 s sleep)
    const got = await ev(`(() => { const S = window.__storm.b, first = {}, sent = {}; for (const a of S.attached) if (!(a.i in first)) first[a.i] = a; for (const s of S.sends) if (!(s.i in sent)) sent[s.i] = s; return { first, sent }; })()`);
    const tBack = Date.now();
    const parsedBack = sum(telemetryMetric('srv-jsonl-parse-bytes', tStop, tBack));
    // r7403 (1) THE PICTURES, by this suite's own shots flag (--shots <dir> or VS_UI_SHOTS_DIR): a window's element, clipped
    const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'reconnect-storm') : null; })();
    const shotOf = async (file, sid) => {
      if (!SHOTS) return null;
      const r = await ev(`(() => { const app = window.app; for (const [id, w] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(sid)} && w.element) { const b = w.element.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; } } return null; })()`);
      if (!r || !(r.w > 0)) { console.log(`    (no picture ${file}: the window is not drawn)`); return null; }
      const onTop = await until(async () => !!(await ev(`(() => { const app = window.app; for (const [id, w] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(sid)} && w.element) { const b = w.element.getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(e && w.element.contains(e)); } } return false; })()`)), 3000, 100);
      if (!onTop) { console.log(`    (no picture ${file}: another window is drawn over this one at its centre — a picture of it would show the other)`); return null; }
      const pic = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
      if (!pic.result || !pic.result.data) return null;
      fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64')); console.log(`    (PNG ${path.join(SHOTS, file)})`);
      return file;
    };
    const tU = Date.now();
    // THE PICTURE's PLANT (said as a plant in the unit's line): the hub's answer to ONE window's shown ask is held 1500 ms in the page
    // (its socket's own message handler, that answer only, once) — so the line «Loading its saved history…» stands for the camera
    const holdAnswer = (sid) => ev(`(() => { const ws = window.app.ws.ws, h = ws.onmessage; let once = 0; ws.onmessage = function (e) { if (!once && typeof e.data === 'string' && e.data.startsWith('{"type":"attached"') && e.data.includes(${JSON.stringify(JSON.stringify(sid))})) { once = 1; setTimeout(() => h.call(ws, e), 1500); return; } return h.call(ws, e); }; return true; })()`);
    const lineOf = (sid) => `(() => { const app = window.app; for (const [id] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(sid)}) { const el = v._historyNotLoadedEl; return el && el.isConnected ? el.textContent.trim() : null; } } return null; })()`;
    const lineSeen = async (sid) => { let t = null; await until(async () => { t = await ev(lineOf(sid)); return !!t; }, 5000, 10); return t; };   // drawn at the show (the hider's sync may run a frame later)
    await holdAnswer(ids[U]);
    await ev(`(() => { window.app.wm.restore(window.__stormWins[${U}]); return true; })()`);
    const lineU = await lineSeen(ids[U]);
    await shotOf('stage-b-shown-line-en.png', ids[U]);
    const loadedU = await until(async () => ev(`(() => { const v = window.app.sessions.get(window.__stormWins[${U}]); const a = window.__storm.b.attached.filter((x) => x.i === ${U}); return !!v && a.length >= 2 && !a[a.length - 1].cause && v._historyNotShown === false && (v._messages || []).length > 0; })()`), 60000, 250);
    await ledgerFlushed();   // r7927: as above (was a 2.5 s sleep)
    const uB = await ev(`(() => { const S = window.__storm.b; return { sends: S.sends.filter((s) => s.i === ${U} && s.t >= ${tU}).map((s) => s.shown), attached: S.attached.filter((a) => a.i === ${U}).map((a) => a.cause) }; })()`);
    await shotOf('stage-b-shown-loaded-en.png', ids[U]);
    // r8031 THE PRESS «Try now» — ITS PICTURES, BY A PLANT (said in the unit's line): a DISPLAYED window (loaded) is handed a WAITING cause
    // by the view's own words road (_sayHistoryNotLoaded: the storage's, its next try two minutes on); its line is pictured with its one
    // press at the desktop width, then with the window narrowed to a phone's width (390 px: the desktop page's window — the phone
    // layout itself is not this suite's), then the plant is taken back (_historyLoadedNow: the re-ask cancelled, the line gone)
    const winOf = (sid) => `(() => { const app = window.app; for (const [id, w] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(sid)}) return { v, w }; } return null; })()`;
    const pressPictures = async (sid, lang) => {
      const planted = await ev(`(() => { const o = ${winOf(sid)}; if (!o) return null; o.v._sayHistoryNotLoaded('storage_unread', { info: { storageHung: true, retryAt: Date.now() + 120000 } }); const el = o.v._historyNotLoadedEl; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'end' }); const b = el && el.querySelector('.chat-history-trynow'); return { line: el ? el.textContent.trim() : null, press: b ? b.textContent : null, presses: el ? el.querySelectorAll('.chat-history-trynow').length : 0 }; })()`);
      const desk = await shotOf(`stage-b-trynow-${lang}-desktop.png`, sid);
      const narrow = await ev(`(() => { const o = ${winOf(sid)}; if (!o || !o.w.element) return null; o.w.element.dataset.vsWidthWas = o.w.element.style.width || ''; o.w.element.style.width = '390px'; return true; })()`);
      const narrowed = !!narrow && await until(async () => (await ev(`(() => { const o = ${winOf(sid)}; return o && o.w.element ? Math.round(o.w.element.getBoundingClientRect().width) : 0; })()`)) <= 392, 5000, 50);
      if (narrowed) await ev(`(() => { const o = ${winOf(sid)}; const el = o && o.v._historyNotLoadedEl; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'end' }); return true; })()`);
      const phoneShot = narrowed ? await shotOf(`stage-b-trynow-${lang}-phone.png`, sid) : null;
      await ev(`(() => { const o = ${winOf(sid)}; if (!o) return false; if (o.w.element) o.w.element.style.width = o.w.element.dataset.vsWidthWas || ''; return true; })()`);
      // THE PRESS PRESSED (r8053): the hub's «ready» to the press's one ask is HELD in the page (its socket's own message handler, that
      // frame only — a plant, said) so the pressed line stands for the camera; then released: the reload lands and the line goes
      await ev(`(() => { const ws = window.app.ws.ws, h = ws.onmessage, held = []; ws.onmessage = function (e) { if (typeof e.data === 'string' && e.data.includes('"history-ready"') && e.data.includes(${JSON.stringify(JSON.stringify(sid))})) { held.push(e); return; } return h.call(this, e); }; window.__vsReadyRelease = () => { ws.onmessage = h; for (const e of held.splice(0)) h.call(ws, e); return true; }; return true; })()`);
      const pressedAt = await ev(`(() => { const o = ${winOf(sid)}; const b = o && o.v._historyNotLoadedEl && o.v._historyNotLoadedEl.querySelector('.chat-history-trynow'); if (!b) return null; b.click(); const el = o.v._historyNotLoadedEl; return { line: el ? el.textContent.trim() : null, presses: el ? el.querySelectorAll('.chat-history-trynow').length : 0, out: !!o.v._historyTryOut }; })()`);
      const pressedShot = pressedAt ? await shotOf(`stage-b-trynow-${lang}-pressed.png`, sid) : null;
      const second = await ev(`(() => { const o = ${winOf(sid)}; return o ? o.v._historyTryNow() : null; })()`);   // a second press asks nothing new
      await ev(`(() => { if (window.__vsReadyRelease) window.__vsReadyRelease(); window.__vsReadyRelease = null; return true; })()`);
      const landed = await until(async () => !!(await ev(`(() => { const o = ${winOf(sid)}; const el = o && o.v._historyNotLoadedEl; return !el || !el.isConnected; })()`)), 15000, 100);
      if (!landed) await ev(`(() => { const o = ${winOf(sid)}; if (o) o.v._historyLoadedNow(); return true; })()`);
      return { planted, desk, narrowed, phoneShot, pressedAt, pressedShot, second, landed };
    };
    const pressEn = await pressPictures(ids[U], 'en');
    check(`(k) r8031: a DISPLAYED window on a waiting cause (a plant: the storage's) draws its «not loaded» line with ONE press «${pressEn.planted && pressEn.planted.press}»; PRESSED, its line says «${pressEn.pressedAt && pressEn.pressedAt.line}» (a second press asks nothing new) and the hub's «ready» lands: the line goes`,
      !!pressEn.planted && pressEn.planted.press === 'Try now' && pressEn.planted.presses === 1 && !!pressEn.pressedAt && pressEn.pressedAt.line === 'Loading its saved history…' && pressEn.pressedAt.presses === 0 && pressEn.pressedAt.out && pressEn.second === false && pressEn.landed, JSON.stringify(pressEn));
    const parsedU = sum(telemetryMetric('srv-jsonl-parse-bytes', tU, Date.now()));
    const shownBytes = shownB.reduce((n, i) => n + sizeOf(i), 0), hiddenBytes = hidB.reduce((n, i) => n + sizeOf(i), 0), uBytes = sizeOf(U);
    result.stageB = { hidden: hidB, shown: shownB, exited, upAfterMs: tUp - tStop, back, causes: Object.fromEntries(Object.entries(got.first).map(([i, a]) => [i, a.cause])), sent: Object.fromEntries(Object.entries(got.sent).map(([i, s]) => [i, s.shown])), parsedBack, shownBytes, hiddenBytes, U, uB, loadedU, parsedU, uBytes };
    check(`(k) STAGE B: the hub restarted (SIGTERM, ${exited ? 'exited' : 'NOT EXITED'}), answered again ${upB ? ((tUp - tStop) / 1000).toFixed(1) + ' s later' : 'NEVER'}, and every window re-attached by itself (${back ? 'all ' + ids.length : 'NOT ALL'})`, exited && upB && back, journal.slice(-800));
    check(`(k) STAGE B: each of the ${hidB.length} windows held off-screen re-attached saying shown:false and was answered «not loaded: not_shown» from its ring; each of the ${shownB.length} displayed ones re-attached shown and was answered with its history`,
      hidB.length >= 10 && hidB.every((i) => got.sent[i] && got.sent[i].shown === false && got.first[i] && got.first[i].cause === 'not_shown') && shownB.every((i) => got.sent[i] && got.sent[i].shown === true && got.first[i] && !got.first[i].cause), JSON.stringify({ causes: result.stageB.causes, sent: result.stageB.sent }));
    check(`(k) STAGE B: the hub parsed ${MB(parsedBack)} of transcript over the return — no more than the ${shownB.length} displayed windows' own (${MB(shownBytes)} × 1.25 + 4 MB) and at least half of it (the displayed ones loaded); none of the ${hidB.length} hidden ones' ${MB(hiddenBytes)}`,
      parsedBack <= shownBytes * 1.25 + 4 * 1048576 && parsedBack >= shownBytes * 0.5);
    check(`(k) STAGE B: window ${U} SHOWN after the return — it asked once (${uB.sends.filter((x) => x).length} shown attach of ${uB.sends.length}), loaded its history (${loadedU ? 'yes' : 'NO'}), and the meter rose by its transcript (${MB(parsedU)} of its ${MB(uBytes)}: the meter sees a hidden window's load)`,
      loadedU && uB.sends.length === 1 && uB.sends[0] === true && parsedU >= uBytes * 0.8 && parsedU <= uBytes * 1.25 + 4 * 1048576, JSON.stringify(uB));
    check(`(k) STAGE B: at the show, before the answer, the window says its line («${lineU}»)`, lineU === 'Loading its saved history…');
    if (savedB) {   // the reload's premise formed (above); else the half is a named SKIP
    // THE PAGE RELOADED IN CHINESE — the restore's own road (src/lib/view-visibility.js restoredHidden, read in a real browser): the tab
    // hosts behind their guests restore with shown:false and are answered not_shown (their histories were never shown since the restart);
    // the windows of the desktops not on screen are not built (no attach); one host brought to its chain's front says its line in
    // Chinese, then loads. The frames are read by a script the page runs before its own (the socket's sends and «attached» heads)
    await ev(`(() => { localStorage.setItem('vibespace.lang', 'zh'); window.__oldPage = 1; return true; })()`);   // the old document carries a mark: the new one does not
    await cdp('Page.reload', {});
    const rebooted = await until(async () => { try { return !!(await ev('!window.__oldPage && !!(window.app && window.app.ready)')); } catch { return false; } }, 60000, 250);
    if (rebooted) await ev('window.app.ready.then(() => true)');
    const layReload = await hubLayouts();
    // the page's restore read as facts (a miss prints them): the desktops, the active one, each saved desktop's window count, the windows drawn
    const restoreFacts = () => ev(`(() => { const app = window.app, dm = app && app.desktopManager; return { href: location.pathname, ready: document.readyState, lang: localStorage.getItem('vibespace.lang'), desktops: dm ? (dm._desktops || []).map((d) => d.name || d.id) : null, active: dm ? String(dm._activeId || '') : null, saved: dm && dm._savedStates ? [...dm._savedStates].map(([id, st]) => [String(id).slice(-6), ((st && st.windows) || []).length]) : null, windows: app && app.wm ? app.wm.windows.size : null, els: document.querySelectorAll('.window').length }; })()`);
    const tabHosts = [10, 11].filter((i) => hidB.includes(i)), otherDesk = hidB.filter((i) => i < 10);
    // the views' OWN facts (chat-view: _restoredHidden = the restore's first attach said shown:false; _historyNotShown = answered not_shown)
    const viewOf = (sid) => `(() => { const app = window.app; for (const [id] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(sid)}) return { win: String(id), restoredHidden: !!v._restoredHidden, notShown: !!v._historyNotShown, asked: !!v._historyShowAsked, suspended: !!v._suspended, reasons: [...(v._hiddenReasons || [])].join('+'), n: (v._messages || []).length }; } return null; })()`;
    const answeredZ = await until(async () => { for (const i of tabHosts) { const f = await ev(viewOf(ids[i])); if (!f || !(f.notShown || f.n > 0)) return false; } return true; }, 60000, 250);
    await sleep(1500);
    const hostsZ = []; for (const i of tabHosts) hostsZ.push(await ev(viewOf(ids[i])));
    const deskZ = []; for (const i of otherDesk) { const f = await ev(viewOf(ids[i])); if (f) deskZ.push(i); }
    const winsZ = await ev(`[...window.app.wm.windows].map(([id, w]) => { const v = window.app.sessions.get(id); return v ? (v.sessionId || '?').slice(-6) + (v._suspended ? ':h' : ':s') : (w.type || 'win'); })`);
    check(`(k) STAGE B, THE PAGE's RESTORE (reloaded in Chinese): each tab host behind its guest (${tabHosts.join(', ')}) restored saying shown:false and was answered not_shown, held by its tab; the ${otherDesk.length} windows of the desktops not on screen were not built`,
      rebooted && answeredZ && tabHosts.length === 2 && hostsZ.every((f) => f && f.restoredHidden && f.notShown && f.suspended && /tab/.test(f.reasons)) && deskZ.length === 0,
      JSON.stringify({ rebooted, answeredZ, hosts: hostsZ, desk: deskZ, windows: winsZ, restore: await restoreFacts().catch((e) => String(e && e.message || e)), hub: { before: layBefore, after: layAfter, reload: layReload } }));
    const Z = tabHosts[0];
    await holdAnswer(ids[Z] || '');
    const tZ = Date.now();
    await ev(`(() => { const app = window.app; for (const [id, w] of app.wm.windows) { const v = app.sessions.get(id); if (v && v.sessionId === ${JSON.stringify(ids[Z] || '')}) { const ch = w._tabChain || (window.app.wm.windows.get(w._tabHostId || '') || {})._tabChain; if (ch) app.wm.switchTab(ch, ch.tabs.map(String).indexOf(String(id))); try { app.wm.focusWindow(id); } catch { } return true; } } return false; })()`);   // raised too: the box's pictures at efe35052c showed window 14 over the host
    const lineZ = await lineSeen(ids[Z] || '');
    await shotOf('stage-b-shown-line-zh.png', ids[Z]);
    const loadedZ = await until(async () => { const f = await ev(viewOf(ids[Z] || '')); return !!f && !f.notShown && f.n > 0; }, 60000, 250);
    await sleep(800);
    await shotOf('stage-b-shown-loaded-zh.png', ids[Z]);
    const fZ = await ev(viewOf(ids[Z] || ''));
    const framesZ = await ev(`(window.__vsAttachFrames || []).filter((f) => f.sid === ${JSON.stringify(ids[Z] || '')} && f.t >= ${tZ}).map((f) => ({ slab: f.slab, n: f.n }))`);
    check(`(k) STAGE B, in Chinese: the host brought to its chain's front said its line («${lineZ}»), asked once (${(framesZ || []).length} answer after the show) and loaded (${loadedZ ? 'yes' : 'NO'})`,
      lineZ === '正在加载保存的历史…' && loadedZ && (framesZ || []).length === 1 && !!fZ && !fZ.suspended, JSON.stringify({ lineZ, framesZ, view: fZ }));
    const pressZh = await pressPictures(ids[Z] || '', 'zh');
    check(`(k) r8031, in Chinese: the displayed window's «not loaded» line carries ONE press «${pressZh.planted && pressZh.planted.press}»; pressed: «${pressZh.pressedAt && pressZh.pressedAt.line}», then the line goes`,
      !!pressZh.planted && pressZh.planted.press === '立即重试' && pressZh.planted.presses === 1 && !!pressZh.pressedAt && pressZh.pressedAt.line === '正在加载保存的历史…' && pressZh.landed, JSON.stringify(pressZh));
    }
    try { await ev(`(() => { localStorage.removeItem('vibespace.lang'); return true; })()`); } catch { }
  }
  result.pageErrors = pageErrors.slice(0, 5);
  await killAll();
  try { ctl.close(); } catch { }
  try { cdpWs.close(); } catch { }
  try { chrome.kill('SIGKILL'); } catch { } procs.delete(chrome);
  { // B-1279 / B-442c (主开发 r12768, slice K2): what the hub started, ended by identity while the hub lives, judged
    const hubPid = (srvB || srv) ? (srvB || srv).pid : null, first = endsOf([wt, fakeHome]), again = endsOf([wt, fakeHome]);
    check(`B-1279: what the hub of this variant started is ended by identity while the hub lives — the shared end over its roots named ${first.length} (the hub ${hubPid} ${first.includes(hubPid) ? 'among them' : 'NOT among them'}), and a second end finds ${again.length} standing`, hubPid != null && first.includes(hubPid) && again.length === 0, JSON.stringify({ first, again }));
  }
  try { srv.kill('SIGKILL'); } catch { } procs.delete(srv);
  if (srvB) { try { srvB.kill('SIGKILL'); } catch { } procs.delete(srvB); }   // (k) STAGE B's restarted hub
  HUB.rest((n, c) => check(`${variant}: ${n}`, c));
  return result;
}

const peakPerSecond = (ts) => { const s = [...ts].sort((a, b) => a - b); let best = 0; for (let i = 0, j = 0; i < s.length; i++) { while (s[i] - s[j] >= 1000) j++; best = Math.max(best, i - j + 1); } return best; };
const p95 = (xs) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.ceil(0.95 * s.length) - 1)] : NaN; };
const firstBy = (rows) => { const m = new Map(); for (const r of rows) if (!m.has(r.i)) m.set(r.i, r.t); return m; };

let fix, control;
try {
  fix = await runVariant('fix');
  if (process.env.VS_STORM_DUMP) fs.writeFileSync(process.env.VS_STORM_DUMP, JSON.stringify(fix)); // debugging aid
  if (process.env.VS_STORM_ONLY === 'fix') { console.log(JSON.stringify(fix).slice(0, 4000)); process.exit(failed ? 1 : 0); } // debugging aid, never the gate
  control = await runVariant('control');
} catch (e) {
  console.error('✗ the harness threw:', e && (e.stack || e.message));
  process.exit(1);
}

const summarize = (name, r) => {
  const acks = firstBy(r.storm.acks), att = firstBy(r.storm.attached);
  const vis = [14, 15, 16, 17, 18], hid = [...Array(14).keys()];
  const out = {
    name, reconnectAfterDropMs: r.storm.reconnectAfterDropMs,
    acked: acks.size, attached: att.size,
    peak: peakPerSecond([...acks.values()]),
    visP95: p95(vis.map((i) => att.get(i)).filter(Number.isFinite)),
    firstSent: [...r.storm.sends].sort((a, b) => a.t - b.t).slice(0, N_VISIBLE).map((x) => x.i),
    hidSpread: Math.max(...hid.map((i) => acks.get(i) ?? -1)),
    hidFirst: Math.min(...hid.map((i) => acks.get(i) ?? 1e9)),
    hidLastAttached: Math.max(...hid.map((i) => att.get(i) ?? -1)),
    rebuilds: r.storm.lh - r.storm.skips + r.storm.resets, lh: r.storm.lh, skips: r.storm.skips, resets: r.storm.resets, catchUps: r.storm.catchUps,
    gapMax: r.gapMax, gaps: r.gaps, loopMax: r.loopMax, work: r.work, whole: r.whole, hb: r.hb,
    appended: r.appended, jsonlMain: r.jsonl.main, jsonlWorker: r.jsonl.worker, parseBytes: r.parseBytes, parseMs: r.parseMs,
    sendsPerWin: [...Array(19).keys()].map((i) => r.storm.sends.filter((s) => s.i === i).length),
    frames: r.storm.frames, heldApplied: r.storm.heldApplied, heldViews: r.storm.heldViews,
    inflight: r.inflight && { frames: r.inflight.storm.frames, lh: r.inflight.storm.lh, catchUps: r.inflight.storm.catchUps, resets: r.inflight.storm.resets, heldApplied: r.inflight.storm.heldApplied,
      eq: r.inflight.dom.filter((d) => d.eq && d.domOrder).length, bad: r.inflight.dom.filter((d) => !(d.eq && d.domOrder)) },
  };
  const fr = out.frames, kb = (b) => (b / 1024).toFixed(1);
  console.log(`  ${name.padEnd(7)} [chunk D] attached frames ${fr.n}: with a slab ${fr.slab} (${kb(fr.slabBytes)} KB), held ${fr.held} (${fr.replayOps} replayed ops, ${out.heldApplied} applied in ${out.heldViews} views) · bytes on the wire for the whole reconnect ${kb(fr.bytes)} KB (${kb(fr.bytes / Math.max(1, fr.n))} KB per window)`);
  if (out.inflight) console.log(`  ${name.padEnd(7)} [chunk D, records in flight] attached with a slab ${out.inflight.frames.slab}, held ${out.inflight.frames.held} (${out.inflight.frames.replayOps} replayed ops, ${out.inflight.heldApplied} applied) · ${kb(out.inflight.frames.bytes)} KB on the wire · loadHistory ${out.inflight.lh}, catch-ups ${out.inflight.catchUps}, full resets ${out.inflight.resets} · windows equal to the server afterwards ${out.inflight.eq}/19${out.inflight.bad.length ? ' — first mismatch: ' + JSON.stringify(out.inflight.bad[0]).slice(0, 400) : ''}`);
  console.log(`  ${name.padEnd(7)} reconnect +${out.reconnectAfterDropMs} ms after the drop · acks ${out.acked}/19 · attached ${out.attached}/19 · peak ${out.peak}/s · visible attached p95 ${out.visP95} ms · hidden acks ${out.hidFirst}…${out.hidSpread} ms, last attached ${out.hidLastAttached} ms · loadHistory ${out.lh} (identical-skip ${out.skips}) + full resets ${out.resets} ⇒ rebuilds ${out.rebuilds}, same-epoch catch-ups ${out.catchUps} · srv-loop-gap-ms max ${out.gapMax || '<50'} [${out.gaps.join(',')}] · loop delay max (5 ms histogram) ${out.loopMax} ms · live turns appended ${(out.appended / 1024).toFixed(0)} KB ⇒ .jsonl bytes read: main ${(out.jsonlMain / 1048576).toFixed(2)} MB, workers ${(out.jsonlWorker / 1048576).toFixed(2)} MB · srv-jsonl-parse-bytes ${(out.parseBytes / 1048576).toFixed(2)} MB · srv-jsonl-parse-ms Σ ${out.parseMs} ms`);
  const w = out.work, msOf = (us) => (us / 1000).toFixed(1);
  console.log(`  ${name.padEnd(7)} [the server's loop] ${w.n} re-attaches handled in ${w.turns} turns [${w.perTurn.join(',')}], ${w.early} before the first slot (+${VV.RECONNECT_BASE_MS} ms) · ${w.clock === 'threadCpuUsage' ? 'thread' : 'process'} CPU in the handlers Σ ${msOf(w.sumUs)} ms, costliest turn ${msOf(w.maxTurnUs)} ms (${w.maxTurnN} attaches) · heartbeat rounds tainted ${out.hb.tainted}, clients terminated ${out.hb.terminated} · the machine's view (printed, never judged): loop delay max ${out.loopMax} ms, srv-loop-gap-ms max ${out.gapMax || '<50'}`);
  return out;
};
console.log('— measurements (ms after the reconnect; server arrival = attach-ack receipt)');
const F = summarize('fix', fix), C = summarize('control', control);

console.log('— asserts');
check(`every window re-attached in both runs (fix ${F.attached}/19, control ${C.attached}/19)`, F.attached === 19 && C.attached === 19);
check(`each window sent exactly ONE attach in the fix storm (${F.sendsPerWin.join('')})`, verdictOf(F.sendsPerWin.every((n) => n === 1)));
check(`CONTROL shows the storm: ≥ 15 attaches in one second at the server (${C.peak}/s) — else the harness proves nothing`, C.peak >= 15);
check(`(a) fix: attaches-per-second peak at the server ≤ 6 (${F.peak}/s; control ${C.peak}/s)`, F.peak <= 6);
check(`(b) fix: the 5 visible windows' attaches were the first five sent at the reconnect (${F.firstSent.join(',')}; the control sent hidden ones first, in window order: ${C.firstSent.join(',')}) and their attached p95 is ≤ the control's — a ratio, no band: ${F.visP95} ≤ ${C.visP95}`,
  F.firstSent.length === N_VISIBLE && gateOf(F.firstSent.every((i) => i >= N_HIDDEN)) && F.visP95 <= C.visP95);
check(`(c) fix: the 14 hidden acks spread ≥ 14 × 250 ms past the reconnect (first ${F.hidFirst}, last ${F.hidSpread})`, F.hidSpread >= 14 * 250 && F.hidFirst >= 1400);
check(`(c) fix: every hidden window attached within the control's last + the slot cap (${F.hidLastAttached} ≤ ${C.hidLastAttached} + ${VV.RECONNECT_CAP_MS})`, F.hidLastAttached <= C.hidLastAttached + VV.RECONNECT_CAP_MS);
const hiddenQueued = fix.storm.queued.slice(0, 14).filter((w) => w.includes('slot')).length;
check(`(c) fix: the 14 hidden windows attached from their queue SLOT (${hiddenQueued}/14) and no displayed one queued`, hiddenQueued === 14 && verdictOf(fix.storm.queued.slice(14).every((w) => w.length === 0)), fix.storm.queued);
// (d) — see the header: counts off the server's own receipts and counters, ratios of its CPU against the in-run control
const ms1 = (us) => (us / 1000).toFixed(1);
check(`(d) fix: rate-limited at the server's own receipts — it handled every re-attach (fix ${F.work.n}/${N}, control ${C.work.n}/${N}), ${F.work.early} of them before the first slot came due at +${VV.RECONNECT_BASE_MS} ms (≤ the ${N_VISIBLE} displayed; control ${C.work.early}), in ${F.work.turns} loop turns [${F.work.perTurn.join(',')}] (control ${C.work.turns} [${C.work.perTurn.join(',')}])`,
  F.work.n === N && C.work.n === N && F.work.early <= N_VISIBLE, { fix: F.work, control: C.work });
// (d) THE STORM'S WHOLE WORK (ckpt61 hosted cure, 主开发 2026-11-19 20:39Z): the receipt-only meter above stops at the
// attach's FIRST wait since the block put waits on its path (B-299b A2's warm, the paced resume's off-loop read) — its 1.9 ms
// «control storm» on the hosted run could not hold the 12 MB of slabs the control shipped. The whole-attach meter (the
// preload's second block) follows each attach from its receipt to its «attached» send, every continuation charged to the
// turn it runs in. ITS CONTROL — it SEES the work: the control's attaches ship their slabs, and building + stringifying +
// sending them costs CPU in proportion to the bytes (JavaScript does not do it faster than 2 GB/s: SEES_US_PER_KB). RED
// CONTROL: the receipt-only meter over the same control storm stays under that floor. THEN the leg is judged for real: the
// fix's costliest turn of whole work ≤ ½ the control's whole storm + the fresh server's first receipt (a one-time cost every
// fresh server pays in its first turn, whatever the storm), and its «attached» sends spread — at most the displayed windows
// in one turn. Were the continuations of many attaches to resume in ONE turn (the 2.369.16 stall back), this is red: the product's
const SEES_US_PER_KB = 0.5;
const ctlKB = C.frames.bytes / 1024, seesUs = ctlKB * SEES_US_PER_KB;
check(`(d) the whole-attach meter SEES the work: the control's whole storm ${ms1(C.whole.sumUs)} ms ≥ ${SEES_US_PER_KB} µs a KB of the ${ctlKB.toFixed(0)} KB its attaches shipped (${ms1(seesUs)} ms); every attach completed (fix ${F.whole.done}/${N}, control ${C.whole.done}/${N}) — beside it, PRINTED, never judged: the receipt-only meter read the same storm at ${ms1(C.work.sumUs)} ms`,
  F.whole.done === N && C.whole.done === N && C.whole.sumUs >= seesUs, { fix: F.whole, control: C.whole, controlKB: Math.round(ctlKB) });
// (its reader's small 2) the receipt-only meter is no control of the leg: a later product whose re-attach is synchronous again
// would make it see the work and turn a «control» red for the wrong reason — it is printed beside the floor above, not judged
check(`(d) fix: the storm never lands on the server's loop in one piece — its costliest turn of WHOLE attach work ${ms1(F.whole.maxTurnUs)} ms ≤ ½ the control's whole storm ${ms1(C.whole.sumUs)} ms + the fresh server's first receipt ${ms1(F.work.firstUs)} ms; its «attached» sends in ${F.whole.sendTurns} distinct turns (≥ ${N - N_VISIBLE + 1} of the ${N} required) [${F.whole.perTurnSent.join(',')}], at most ${F.whole.maxTurnSent} in one (≤ the ${N_VISIBLE} displayed); the control's sends a turn [${C.whole.perTurnSent.join(',')}] (the meter counts a pile-up: printed) — ${F.work.clock === 'threadCpuUsage' ? 'thread' : 'process'} CPU, never a wall reading`,
  F.whole.done === N && F.whole.maxTurnUs <= C.whole.sumUs / 2 + F.work.firstUs && F.whole.maxTurnSent <= N_VISIBLE && F.whole.sendTurns >= N - N_VISIBLE + 1, { fix: F.whole, control: C.whole });
check(`(d) a left-over switch-off file of an earlier run cannot disarm this run's meter: one stands at the old fixed name in the shared temp folder (fix ${fix.leftover?.there}, control ${control.leftover?.there}); each run's own off-file is its own scratch, absent at its start — the meter armed in both storms (fix ${F.whole.done}/${N}, control ${C.whole.done}/${N} attaches completed) (主开发 r4894; its red: the fixed name back)`,
  !!fix.leftover && !!control.leftover && fix.leftover.there === true && control.leftover.there === true && fix.leftover.ownAbsent === true && control.leftover.ownAbsent === true && fix.leftover.own !== fix.leftover.at && control.leftover.own !== control.leftover.at && F.whole.done === N && C.whole.done === N, { fix: fix.leftover, control: control.leftover });
check(`(d) the server's own heartbeat counters over both storms: no round tainted by a stall, no client terminated — the incident's failure (fix ${F.hb.tainted}/${F.hb.terminated}, control ${C.hb.tainted}/${C.hb.terminated})`,
  !F.hb.tainted && !F.hb.terminated && !C.hb.tainted && !C.hb.terminated);
{
  const u = fix.unhide;
  const ack13 = u ? firstBy(u.acks).get(13) : undefined;
  const sends13 = u ? u.sends.filter((s) => s.i === 13) : [];
  check(`(e) un-hidden at +${u?.unhideAt} ms (before its 2250 ms slot): its attach reached the server ${ack13 != null && u.unhideAt != null ? ack13 - u.unhideAt : '?'} ms after the un-hide (≤ 300 ms = one round trip + the loop)`,
    gateOf(u) && ack13 != null && ack13 - u.unhideAt <= 300 && ack13 < 1500, u && { acks: u.acks.filter((a) => a.i === 13), unhideAt: u.unhideAt });
  check(`(e) its slot was cancelled: exactly one attach for it (${sends13.length}), sent by the un-hide (${JSON.stringify(u?.queued?.[13])})`, sends13.length === 1 && (u?.queued?.[13] || []).join() === 'unhide');
}
check(`(f) fix: DOM rebuilds (loadHistory minus identical-skips, plus epoch full resets) ≤ the control's (fix ${F.rebuilds}, control ${C.rebuilds}; identical-skips ${F.skips} vs ${C.skips})`, F.rebuilds <= C.rebuilds && F.skips >= C.skips);
// (chunk D moved the same-epoch rung: the fix resumes by seq — held, no catch-up — while the control,
// resume neutered, is the pre-chunk-D client: every window still takes the catch-up)
check(`(f) control: every window took the same-epoch catch-up (${C.catchUps}); fix: none did (${F.catchUps}) — every window resumed held instead (${F.frames.held}/19)`, C.catchUps === 19 && F.catchUps === 0 && F.frames.held === 19);
// ── chunk D ──
check(`(h) fix: 0 attached frames carry a slab over the storm (control ${C.frames.slab}/19) — ${(F.frames.bytes / 1024).toFixed(1)} KB on the wire vs the control's ${(C.frames.bytes / 1024).toFixed(1)} KB`, F.frames.slab === 0 && C.frames.slab === 19 && F.frames.bytes < C.frames.bytes);
check(`(h) fix: a same-epoch reconnect inside the ring runs NO loadHistory, not even the identical compare (${F.lh}), and no full reset (${F.resets})`, F.lh === 0 && F.resets === 0);
if (F.inflight && C.inflight) {
  check(`(i) fix, records in flight across the drop: all 19 windows equal the server's slab afterwards — ids, order, roles, status, content (${F.inflight.eq}/19; control ${C.inflight.eq}/19)`, F.inflight.eq === 19, F.inflight.bad.slice(0, 2));
  check(`(i) fix: every window resumed held (${F.inflight.frames.held}/19), none took a slab (${F.inflight.frames.slab}), a catch-up (${F.inflight.catchUps}) or a loadHistory (${F.inflight.lh}); the replays carried ${F.inflight.frames.replayOps} ops`, F.inflight.frames.held === 19 && F.inflight.frames.slab === 0 && F.inflight.catchUps === 0 && F.inflight.lh === 0 && F.inflight.frames.replayOps > 0);
}
{
  const L = fix.lagged, K = fix.lagControl;
  if (!L || !K) check('(j) the lagged leg ran (control + freeze)', false);
  else {
    console.log(`  lagged leg, CONTROL (no freeze): ${K.frames} × 400 KB emitted in ${K.ms} ms; the page's own socket queue after any msg frame max ${K.buf.pageBuf} B (limit ${LAG_LIMIT}); any socket ${K.buf.buf} B; ws-lagged ${K.lagged}; the page traced ${K.traced} lagged; equal to the server afterwards ${K.eq}`);
    console.log(`  lagged leg, FREEZE: ${L.how} (landed ${L.pausedAfterMs} ms after the request, held ${L.frozenMs} ms); ${L.frames} × 400 KB emitted before the stop (the burst ends at the cut); ws-lagged ${L.events} (${L.detail.join(' | ')}), cut seen ${L.cutAfterMs} ms after the burst began · server send queue right after a msg frame, max ${L.bufMax.msgBuf} B (limit ${LAG_LIMIT} + largest msg frame ${L.bufMax.msgFrame} B); any frame ${L.bufMax.buf} B · re-attaches while frozen ${L.reattachWhileFrozen} · the page traced ${L.traced} lagged · recovered to the server's state ${L.recoveredMs} ms after the resume · its attach frames after the burst ${JSON.stringify(L.attachFrames)}`);
    check(`(j) control: the same burst on a page that drains is never cut — 0 ws-lagged (${K.lagged}), the page traced none (${K.traced}), its socket's queue after any msg frame stayed ≤ the limit (${K.buf.pageBuf} ≤ ${LAG_LIMIT}), and it equals the server when the burst is done (${K.eq}) — else the freeze below proves nothing`,
      gateOf(K.done) && K.frames === 64 && K.lagged === 0 && K.traced === 0 && K.buf.pageBuf <= LAG_LIMIT && verdictOf(K.eq), JSON.stringify(K).slice(0, 600));
    check(`(j) the freeze was CONSTRUCTED: the page's main thread paused (Debugger.paused ${L.pausedAfterMs} ms after the request) before the burst began, and nothing re-attached while it was frozen (${L.reattachWhileFrozen})`, L.how === 'debugger-pause' && L.reattachWhileFrozen === 0, JSON.stringify(L).slice(0, 600));
    check(`(j) the server cut the burst's conversation exactly ONCE (${L.cuts.burst}) and any other at most once: ${L.cuts.others} of the other ${N - 1} spoke past the limit, the two made to speak a whole turn there among them (${L.spoke.join(' and ')}${L.cuts.twice.length ? `; MORE THAN ONCE: ${L.cuts.twice.join(', ')}` : ''}) — over the whole leg, control included; its ledger holds as many (${L.eventsTotal} of ${L.cuts.all})`, L.cuts.right && L.spoke.length === 2 && L.spoke.every((k) => k === 1) && L.eventsTotal === L.cuts.all, { cuts: L.cuts, spoke: L.spoke, ledger: L.detail });
    {
      const ids = ['a', 'b', 'c'], right = (...cuts) => cutsOf(cuts, ids, 'b').right;
      check('(j) CONTROL of that count, on lists built here: the burst\'s own once is right, others once beside it too; RED: none at all, only others, the burst\'s own twice, another twice, one that is not of the scene',
        right('b') && right('a', 'b', 'c') && !right() && !right('a', 'c') && !right('b', 'b') && !right('b', 'a', 'a') && !right('b', 'x'));
    }
    check(`(j) nobody lost a record: all ${N} windows equal the server afterwards, the file line of every card with it (${L.wholeEq}); CONTROL: one line changed in one window alone is seen there and nowhere else (${JSON.stringify(L.probe && L.probe.withLines)}), and only where lines are asked for (${JSON.stringify(L.probe && L.probe.without)})`,
      L.wholeEq === true && !!L.probe && L.probe.withLines.join() === String(L.probe.win) && L.probe.without.length === 0, { bad: L.wholeBad, probe: L.probe });
    check(`(j) the send queue the cut governs stayed bounded: after any msg frame ≤ limit ${LAG_LIMIT} + one msg frame (${L.bufMax.msgBuf} ≤ ${LAG_LIMIT + L.bufMax.msgFrame}) — never the whole burst (${L.frames} × 400 KB)`, L.bufMax.msgBuf > LAG_LIMIT && L.bufMax.msgBuf <= LAG_LIMIT + L.bufMax.msgFrame && L.bufMax.msgFrame < 1048576);
    check(`(j) the window received exactly one lagged and re-attached (${L.traced}); it equals the server within 10 s of the page resuming (${L.recoveredMs} ms)`, L.traced === 1 && L.recoveredMs != null && L.recoveredMs <= 10000 && gateOf(L.dom?.eq) && verdictOf(L.dom?.domOrder), L.dom);
  }
}
if (APPEND_KB > 0) {
  // TWO readers see each appended byte once per re-attach — the parse cache (chatStatus / pending
  // permissions) and the task-event scan (taskState, incremental by byte cursor since 2.180.1) —
  // plus, per session, the parse cache's two ≤ 4 KiB append-only probes and the 4-byte zstd magic
  // read (measured: exactly 2 × appended + 19 × 8196 bytes) — bounded here at 16 KiB per session
  const bound = 2 * F.appended + N * 16384;
  check(`(g) fix: over the storm the server's MAIN thread read ≤ 2 × the appended transcript bytes + ≤ 16 KiB per session (${(F.jsonlMain / 1048576).toFixed(2)} MB read ≤ ${(bound / 1048576).toFixed(2)} MB; ${(F.appended / 1048576).toFixed(2)} MB appended; the whole transcripts are ${(N * FIXTURE_MB)} MB) — a re-attach re-parses nothing it already holds`, F.jsonlMain <= bound, { main: F.jsonlMain, worker: F.jsonlWorker, appended: F.appended });
  check(`(g) fix: the product's own srv-jsonl-parse-bytes over the storm is stamped and ≤ 2 × the appended bytes (${F.parseBytes} vs ${F.appended})`, F.parseBytes > 0 && F.parseBytes <= 2 * F.appended);
}
{
  const after = (() => { try { return fs.readdirSync(REAL_PROJECTS, { withFileTypes: true }); } catch { return []; } })();
  const added = after.filter((d) => !realBefore.has(d.name))
    .map((d) => ({ name: d.name, mtimeMs: (() => { try { return fs.statSync(path.join(REAL_PROJECTS, d.name)).mtimeMs; } catch { return Date.now(); } })() }));
  const lit = fixtureLitter(added);
  check(`the real ~/.claude/projects gained no fixture entry (${added.length} new from concurrent real sessions, 0 fixtures)`, lit.offenders.length === 0, lit.offenders.slice(0, 3));
}
check(`no page exception in either run (${[...fix.pageErrors, ...control.pageErrors].join(' | ').slice(0, 300)})`, !fix.pageErrors.length && !control.pageErrors.length);

console.log(`\n${failed ? 'FAIL' : 'ALL PASS'} (${passed} passed, ${failed} failed)`);
process.exit(failed ? 1 : 0);
