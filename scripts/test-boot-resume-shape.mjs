#!/usr/bin/env node
// B-cd4b — A HUB THAT RESUMES ABOUT 80 CONVERSATIONS AT BOOT, MEASURED (lane bl-loop-a). The field event of 2026-11-05: a
// rebuilt pod went NotReady for about 4 minutes — the sign-in page's GET (every probe of the chart asks it) timed out at
// 5 s while 164 agent processes started; the main thread was busy, not blocked; it recovered alone.
// THE LAW: from the hub's first loop turn to the last resumed conversation, the sign-in page answers within 1 s at every
// 500 ms sample, and no step holds the loop 250 ms or more (the boot law of the tree, test-boot-loop-hold).
// THE PIN (unit 1 of the row: the restore's billing-source backfill read off the loop with no program, the survivors' restore in
// bounded batches — src/server/boot-restore.js): judged on what that unit cures, at N = 80 —
//   ① DEAD under the WHOLE law; ② SURVIVE's W1 (the restore alone: from the first loop turn until its backfill has written back
//   every survivor's billing source, the page held back until then) under the whole law, and the restore's own line (every
//   survivor; its registration pass and each batch under 250 ms). W2 (the page's re-attaches) is REPORTED, not judged here:
//   hold 3 there (the claude transcript warm's one-shot reply) is the row's unit 2, then holds 4 and 5.
//   RED CONTROLS — the release's one synchronous pass planted back into the scratch tree's copy, each a restart judged on its W1:
//   every survivor attached in ONE turn (W1 breaks by a hold the boot trace names «listen»; the restore says one batch); the
//   release's forking backfill, verbatim (W1 breaks by a hold named in the restore file; the restore's batches still bounded).
//   DEAD's law is the same judge over the same clock (its release measure: 567 / 571 ms, the backfill; under the planted backfill
//   alone its hold read 268 ms — too near the law to be a control). CD4B_PAGE=ready = the measure (the page back at ready, as in
//   the field; every hold judged together; no controls).
// The scratch hub: this tree's code in a scratch worktree over production-shaped stores (scripts/boot-shape.mjs), an EMPTY
// scratch home, the tree's stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — no vendor binary) as CLAUDE_CMD, and N
// claude chat conversations over synthetic transcripts of a stated size mix ($CD4B_MIX: «count x MB», …).
//   ① DEAD — a pod rebuild: the hub and every dtach / wrapper / CLI it started are killed; the measured boot retires N dead
//     sockets, then the person's «Resume all» is driven as the page drives it (src/lib/resume-pacer.js: ONE create in
//     flight, the next when the previous one's create has ENDED — the frame src/inbox-reopen.js builds; each created
//     window attaches, as the page's does); $CD4B_PAGES pages press at once (default 1).
//   ② SURVIVE — a hub restart where dtach lives: the N conversations live, each buffer full (the chat wrapper's 500 KB
//     ring, stream-json turns with their result lines); the measured boot re-attaches every one (src/server/boot-restore.js
//     restoreSessions), hears what each one said while no hub ran (row B-5418) and is measured until the last of it was heard. Beside it
//     «cleared-some»: the same, and every eighth of them (ten of the eighty) cleared twice meanwhile, under the same law. And «cleared-all»:
//     every one cleared twice, its clock PRINTED AND NOT JUDGED (see CLEARED, where it is called).
//     STAGE B (主开发 r7043): the page returns with the 8 smallest windows displayed, 4 hidden by an OLDER page (no caps word: loaded
//     as today — the meter's in-run control) and every other one hidden by this page (the caps word + shown:false). Judged: each
//     hidden one answered «not_shown» from its ring; the hub's srv-jsonl-parse-bytes over the return ≤ the displayed and older-page
//     ones' transcripts (× 1.25 + 4 MB) and above the displayed ones' alone (r7403 (2): the meter's premises in test-claude-warm-pages).
// Each measured boot: the hub's loop under a 10 ms preload clock (every gap ≥ 20 ms with its main-thread CPU and run-queue
// wait; its record written by a worker thread, never on the loop it measures — r5864, counted in every boot, the release's
// clock its red) beside an idle same-box control clock; GET /login every 500 ms from a SEPARATE process (its own loop idle) from the
// spawn to the end; the hub's own [loop-hold] lines (holds of a second or more, named) and its boot trace.
// THE ENDS: the hub boots through scripts/hub-boot.mjs (one minted root; the hub and everything carrying its HOME ended by
// identity); this suite signals only its own two clocks. It refuses to start in a container (PID 1 not an init system: a pod
// hosts a person's hub) and below the memory it needs.
import { execSync, spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';
import { writeBootShape } from './boot-shape.mjs';

const require = createRequire(import.meta.url), HEARD = require('../src/heard-marks.js');
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const N = Number(process.env.CD4B_N) || 80;
const MIX = String(process.env.CD4B_MIX || '56x2,16x10,6x40,2x100');
const SHAPES = String(process.env.CD4B_SHAPES || 'dead,survive').split(',').map((s) => s.trim()).filter(Boolean);
const PAGES = Math.max(1, Number(process.env.CD4B_PAGES) || 1);
// THE PAGE'S RETURN at the SURVIVE restart: «held» (the pin) — once the restore's last effect has landed, so the restore is
// judged alone; «ready» (the field's, the measure) — at ready, every hold judged together
const PAGE = process.env.CD4B_PAGE === 'ready' ? 'ready' : 'held';
const REDS = PAGE === 'held' && process.env.CD4B_REDS !== '0';
const SCALE = Number(process.env.BOOT_SHAPE_SCALE) || 1;
const ANSWER_LAW_MS = 1000, SAMPLE_MS = 500, HOLD_LAW_MS = 250, PROBE_TIMEOUT_MS = 5000;
// THE CLOCK LAW IS THE BOX'S (主开发 r965, after the suite's first hosted run: the dead scene held 316 / 323 ms on the Actions runner,
// a machine about 1.7 times slower). The law's number does not move — 250 ms is the owner's, on the hub. On the hosted runner (its own
// mark: GITHUB_ACTIONS=true — never a guess from speed) every scene still runs and every other leg is judged; the loop-hold law prints
// its reading and says by name that it is not judged there: a SKIP line (counted as a skip, never a green). The box's run is the law's proof.
const HOSTED = process.env.GITHUB_ACTIONS === 'true';
const CLOCK = [];   // each scene's longest hold and what the boot trace named it — printed at the end (inside a red run's last 40 lines)
const T_START = Date.now(), END_BY = T_START + (Number(process.env.CD4B_BUDGET_S) || 1080) * 1000;   // the runner's --one deadline is 20 min
const S = JSON.stringify;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const left = () => END_BY - Date.now();
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof n !== 'string') throw new TypeError('check(): the leg name is not a string — a swapped call (scripts/lib/check.mjs)'); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : S(e)).slice(0, 1600) : ''}`); } };

// ── the guard: the machine said, a container or too little memory refused in one line ──
const pid1 = (() => { try { return fs.readFileSync('/proc/1/comm', 'utf8').trim(); } catch { return '?'; } })();
const memAvailGiB = (() => { try { return Number(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch { return 0; } })();
const NEED_GIB = 4 + N * 0.05;
// r6550 (主开发): THE RED-ATTACH SCENE ALONE IS MADE LARGE ENOUGH TO BREAK THE LAW ON THE FASTEST GATE MACHINE — its planted one turn at
// least TWICE the bound there, by arithmetic from the first machine's own readings of that control at N = 80: 218, 262 and 223 ms on three
// first tries, the fastest 2.73 ms a conversation ⇒ N_RED = ⌈2 × 250 ms ÷ 2.73 ms⌉ = 184. The green scenes keep N; the extra
// conversations live for that one scene (made before it, ended after it); the law's number stays the judge   // measured on the first test machine: ~2.8 GiB with the 80 live, ~4.6 GiB at the end (setup → DEAD → SURVIVE → the controls)
const RED_ATTACH_MS_A_CONV = 2.725, N_RED = Math.max(N, Math.ceil((2 * HOLD_LAW_MS) / RED_ATTACH_MS_A_CONV));
const memGiB = () => { try { return Number(/MemAvailable:\s+(\d+)/.exec(fs.readFileSync('/proc/meminfo', 'utf8'))[1]) / 1048576; } catch { return 0; } };
console.log(`machine: ${os.cpus().length} cores (${(os.cpus()[0] || {}).model || '?'}), ${Math.round(os.totalmem() / 2 ** 30)} GiB, ${memAvailGiB.toFixed(1)} GiB available, load ${os.loadavg().map((x) => x.toFixed(1)).join(' ')}, PID 1 «${pid1}», node ${process.version}`);
console.log(`N = ${N} · mix ${MIX} (count x MB of transcript) · shapes ${SHAPES.join(', ')} · pages ${PAGES} · boot-shape scale ${SCALE}`);
if (!['systemd', 'init'].includes(pid1)) { console.log(`REFUSED — PID 1 is «${pid1}», not an init system: a container (a pod hosts a person's hub); this measure runs on the first test machine only`); process.exit(2); }
if (memAvailGiB < NEED_GIB) { console.log(`REFUSED — ${memAvailGiB.toFixed(1)} GiB available, under the ${NEED_GIB.toFixed(1)} GiB this measure needs (4 + N × 0.05)`); process.exit(2); }

// ── ONE minted root (scripts/hub-boot.mjs, the suites' one hub boot): the scratch worktree, the HOME, the clocks' files. The hub
// and everything it starts carry that HOME, and the helper ends them BY IDENTITY at each stop and at the exit; this suite signals
// only its own two clocks, by their handles. The conversations' folders lie OUTSIDE the root (discovery and the usage walk skip a
// «vs-» scratch folder — src/fixture-guard.js — and the boot would read less than the field's): removed by the exit listener
// registered BEFORE the mint (the helper's rule 3) ──
const WORK = path.join(os.tmpdir(), `cd4b-work-${process.pid}`);
process.on('exit', () => { try { fs.rmSync(WORK, { recursive: true, force: true }); } catch { } });
const root = mintRoot('cd4b');
const wt = path.join(root, 'wt'), HOME = path.join(root, 'home'), OUT = path.join(root, 'out'), FIX = path.join(root, 'canonical'), BIN = path.join(root, 'bin');
for (const d of [HOME, OUT, FIX, BIN]) fs.mkdirSync(d, { recursive: true });
let hub = null, ctl = null, smp = null, hubDied = null;
const hubs = {};   // each boot's hub by its tag: its own log (hub.log())

// ── the scratch worktree: this tree's code (the built tree the runner prepared), the shape in its data/ ──
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json', 'data/bin']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
let t0 = Date.now();
const shape = writeBootShape({ dataDir: path.join(wt, 'data'), homeDir: HOME, repoDir: wt, scale: SCALE });
console.log(`  boot shape: ${(shape.bytes / 1e6).toFixed(0)} MB in ${Date.now() - t0} ms`);

// ── N transcripts (claude's JSONL: a turn = a prompt, a Read tool_use, its ~6 KB result, an answer) ──
const POOL = crypto.randomBytes(1 << 16).toString('base64');
const words = (n) => { const i = Math.floor(Math.random() * (POOL.length - n)); return POOL.slice(i, i + n); };
const hex = (n) => crypto.randomBytes(Math.ceil(n / 2)).toString('hex').slice(0, n);
const cwdDir = (cwd) => cwd.replace(/[/._]/g, '-');   // src/session-store.js cwdToProjectDir
function writeTranscript(file, sid, cwd, bytes) {
  const fd = fs.openSync(file, 'w'); let n = 0, parent = null, k = 0; const tBase = Date.now() - 86400e3;
  const rec = (o) => { const u = crypto.randomUUID(); const l = S({ parentUuid: parent, isSidechain: false, userType: 'external', cwd, sessionId: sid, version: '2.1.308', gitBranch: 'main', uuid: u, timestamp: new Date(tBase + (k++) * 1500).toISOString(), ...o }) + '\n'; parent = u; return l; };
  while (n < bytes) {
    const tu = 'toolu_' + hex(24), f = `${cwd}/src/f${k}.js`;
    const chunk = rec({ type: 'user', message: { role: 'user', content: words(300) } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(24), message: { id: 'msg_' + hex(24), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: tu, name: 'Read', input: { file_path: f } }], stop_reason: 'tool_use', usage: { input_tokens: 12, cache_read_input_tokens: 40000, output_tokens: 90 } } })
      + rec({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: tu, content: words(6000) }] }, toolUseResult: { type: 'text', file: { filePath: f, numLines: 120 } } })
      + rec({ type: 'assistant', requestId: 'req_' + hex(24), message: { id: 'msg_' + hex(24), type: 'message', role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: words(900) }], stop_reason: 'end_turn', usage: { input_tokens: 8, cache_read_input_tokens: 46000, output_tokens: 300 } } });
    fs.writeSync(fd, chunk); n += Buffer.byteLength(chunk);
  }
  fs.closeSync(fd); return n;
}
const sizesMB = MIX.split(',').flatMap((p) => { const m = /^\s*(\d+)\s*x\s*([\d.]+)\s*$/.exec(p); return m ? Array(Number(m[1])).fill(Number(m[2])) : []; });
while (sizesMB.length < N) sizesMB.push(sizesMB[0] || 1);
sizesMB.length = N;
// the conversations' folders: WORK, outside the root (above)
const CWDS = Array.from({ length: 8 }, (_, i) => path.join(WORK, `project-${i}`));
const convs = [];
t0 = Date.now(); let tBytes = 0;
for (let i = 0; i < N; i++) {
  const cwd = CWDS[i % CWDS.length], sid = crypto.randomUUID(), dir = path.join(HOME, '.claude', 'projects', cwdDir(cwd));
  fs.mkdirSync(cwd, { recursive: true }); fs.mkdirSync(dir, { recursive: true });
  tBytes += writeTranscript(path.join(dir, sid + '.jsonl'), sid, cwd, sizesMB[i] * 1e6);
  convs.push({ i, sid, cwd, mb: sizesMB[i], name: `conversation ${i + 1}` });
}
console.log(`  ${N} transcripts: ${(tBytes / 1e6).toFixed(0)} MB in ${Date.now() - t0} ms`);

// ── the stand-in as CLAUDE_CMD (answers the boot probes, else the stand-in) ──
const STAND_IN = path.join(repo, 'scripts/fixtures/claude-stand-in-cli.cjs');
const launcher = path.join(BIN, 'claude');
fs.writeFileSync(launcher, `#!/bin/sh\ncase "$1" in --version) echo "2.1.308 (Claude Code) stand-in"; exit 0;; --help) echo "Usage: claude [options]"; exit 0;; esac\nexec ${S(process.execPath)} ${S(STAND_IN)} "$@"\n`, { mode: 0o755 });

// ── the clocks: the hub's (a preload) and the same-box control's ──
const PRELOAD = path.join(OUT, 'clock.cjs');
// r5864 (lane hub-loop-stalls, 主开发 r5938 — the 2.369.424 run's first-try red «/login … worst 1049 ms»): THE CLOCK NEVER WRITES ON THE
// LOOP IT MEASURES. The release's clock wrote and renamed its whole record ON THE HUB's MAIN THREAD every 250 ms; on a runner whose disk
// stalled that write took 435 ms inside the 625 ms hold the worst sample waited through. Now the main thread only MEASURES and posts what
// it measured (its new gaps, a structured clone of a few numbers) to a worker thread every 250 ms; the worker keeps the record and writes
// it (the temp, the rename) off the hub's loop. The record's form is the same ({ origin, first, gaps })
const CLOCK_WORKER = "const { parentPort, workerData } = require('worker_threads'); const fs = require('fs');"
  + " const st = { origin: workerData.origin, first: null, gaps: [] };"
  + " parentPort.on('message', (m) => { if (m && m.first != null) st.first = m.first; for (const g of (m && m.gaps) || []) st.gaps.push(g);"
  + " try { fs.writeFileSync(workerData.out + '.tmp', JSON.stringify(st)); fs.renameSync(workerData.out + '.tmp', workerData.out); } catch { } });";
const CLOCK_TEXT = `if (require('worker_threads').isMainThread) {
const { performance } = require('perf_hooks'); const fs = require('fs'); const { Worker } = require('worker_threads');
const out = process.env.BOOT_GATE_OUT, pend = []; let last = performance.now(), first = null, sentFirst = false;
let sfd = -1; try { sfd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { }
const sb = Buffer.alloc(96), facts = () => { const c = process.threadCpuUsage(); let w = null; if (sfd >= 0) { try { const n = fs.readSync(sfd, sb, 0, 96, 0); w = Number(sb.toString('latin1', 0, n).split(' ')[1]) / 1e6; } catch { } } return { cpu: (c.user + c.system) / 1000, wait: w }; };
let lastF = facts();
setInterval(() => { const t = performance.now(), f = facts(); if (first === null) first = Math.round(t); else if (t - last - 10 >= 20) pend.push({ at: Math.round(last), ms: Math.round(t - last - 10), cpu: Math.round(f.cpu - lastF.cpu), wait: f.wait == null || lastF.wait == null ? null : Math.round(f.wait - lastF.wait) }); last = t; lastF = f; }, 10);
const w = new Worker(${JSON.stringify(CLOCK_WORKER)}, { eval: true, workerData: { out, origin: performance.timeOrigin } }); w.unref();
setInterval(() => { if (pend.length || (first !== null && !sentFirst)) { w.postMessage({ first, gaps: pend.splice(0) }); sentFirst = first !== null; } }, 250).unref();
}
`;
fs.writeFileSync(PRELOAD, CLOCK_TEXT);
// the release's clock, verbatim — THE RED of the clock's own leg (its record written and renamed on the measured loop)
const RELEASE_CLOCK = path.join(OUT, 'clock-release.cjs');
fs.writeFileSync(RELEASE_CLOCK, `if (require('worker_threads').isMainThread) {
const { performance } = require('perf_hooks'); const fs = require('fs');
const out = process.env.BOOT_GATE_OUT, gaps = []; let last = performance.now(), first = null;
let sfd = -1; try { sfd = fs.openSync('/proc/thread-self/schedstat', 'r'); } catch { }
const sb = Buffer.alloc(96), facts = () => { const c = process.threadCpuUsage(); let w = null; if (sfd >= 0) { try { const n = fs.readSync(sfd, sb, 0, 96, 0); w = Number(sb.toString('latin1', 0, n).split(' ')[1]) / 1e6; } catch { } } return { cpu: (c.user + c.system) / 1000, wait: w }; };
let lastF = facts();
setInterval(() => { const t = performance.now(), f = facts(); if (first === null) first = Math.round(t); else if (t - last - 10 >= 20) gaps.push({ at: Math.round(last), ms: Math.round(t - last - 10), cpu: Math.round(f.cpu - lastF.cpu), wait: f.wait == null || lastF.wait == null ? null : Math.round(f.wait - lastF.wait) }); last = t; lastF = f; }, 10);
setInterval(() => { try { fs.writeFileSync(out + '.tmp', JSON.stringify({ origin: performance.timeOrigin, first, gaps })); fs.renameSync(out + '.tmp', out); } catch { } }, 250).unref();
}
`);
// THE COUNTER (the leg's own instrument, loaded before the clock): every write, rename, append or open of the clock's own files
// (BOOT_GATE_OUT and its temp) on the MAIN THREAD counted in a shared integer; a worker of its own writes the count beside the record
// every 250 ms (off the loop, and so it is there under a SIGKILL — the scenes end their hubs so)
const COUNTER_WORKER = "const { workerData } = require('worker_threads'); const fs = require('fs'); const n = new Int32Array(workerData.sab);"
  + " const put = () => { try { fs.writeFileSync(workerData.file, String(Atomics.load(n, 0))); } catch { } }; put(); setInterval(put, 250);";
const COUNTER = path.join(OUT, 'clock-counter.cjs');
fs.writeFileSync(COUNTER, `if (require('worker_threads').isMainThread && process.env.BOOT_GATE_OUT) {
const fs = require('fs'), { Worker } = require('worker_threads');
const out = process.env.BOOT_GATE_OUT, sab = new SharedArrayBuffer(4), n = new Int32Array(sab);
for (const k of ['writeFileSync', 'renameSync', 'appendFileSync', 'openSync']) { const o = fs[k]; fs[k] = function (p, ...a) { if (typeof p === 'string' && p.startsWith(out)) Atomics.add(n, 0, 1); return o.call(this, p, ...a); }; }
new Worker(${JSON.stringify(COUNTER_WORKER)}, { eval: true, workerData: { sab, file: out + '.mainwrites' } }).unref();
}
`);
const mainWritesOf = (out) => { try { return Number(fs.readFileSync(out + '.mainwrites', 'utf8')); } catch { return null; } };
const CONTROL = path.join(OUT, 'control.cjs');
fs.writeFileSync(CONTROL, `const { performance } = require('perf_hooks'); const fs = require('fs');
const out = process.argv[2], gaps = []; let last = performance.now();
setInterval(() => { const t = performance.now(); if (t - last - 10 >= 20) gaps.push({ at: Math.round(performance.timeOrigin + last), ms: Math.round(t - last - 10) }); last = t; }, 10);
const save = () => { try { fs.writeFileSync(out + '.tmp', JSON.stringify({ gaps })); fs.renameSync(out + '.tmp', out); } catch { } };
setInterval(save, 250); process.on('SIGTERM', () => { save(); process.exit(0); });
`);
// THE SIGN-IN SAMPLER: its own process, GET /login every 500 ms on a fixed clock (a slow answer never delays the next ask —
// the chart's probes are independent), each answer's time; a refused connection (no listener yet) is said as such
const SAMPLER = path.join(OUT, 'sampler.cjs');
fs.writeFileSync(SAMPLER, `const http = require('http'); const fs = require('fs');
const [port, out, every] = [Number(process.argv[2]), process.argv[3], Number(process.argv[4])]; const rows = [];
const saves = [];   // r6514: EACH SAVE's TIME (its sibling file): a stalled sampler shows as a pause between two saves
const save = () => { saves.push(Date.now()); try { fs.writeFileSync(out + '.tmp', JSON.stringify(rows)); fs.renameSync(out + '.tmp', out); fs.writeFileSync(out + '.saves.tmp', JSON.stringify(saves)); fs.renameSync(out + '.saves.tmp', out + '.saves'); } catch { } };
const ask = () => { const at = Date.now(), row = { at, ms: null, status: null, err: null }; rows.push(row);
  const req = http.get({ host: '127.0.0.1', port, path: '/login', timeout: 60000, agent: false }, (res) => { row.status = res.statusCode; row.ms = Date.now() - at; res.resume(); });
  req.on('timeout', () => { row.err = 'timeout 60 s'; req.destroy(); }); req.on('error', (e) => { if (row.ms == null) { row.err = e.code || e.message; row.errMs = Date.now() - at; } }); };
ask(); setInterval(ask, every); setInterval(save, 250); process.on('SIGTERM', () => { save(); process.exit(0); });
`);

const [PORT] = await freePorts(1);
const VNC = await vncEnv();
const boot = (tag, clock) => {
  const env = { ...strippedEnv(), ...VNC, HOME, CLAUDE_CMD: launcher, VS_NO_REAL_CLI: '1', VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: '', VIBESPACE_CHANGELOG_FIXTURE_DIR: FIX, BOOT_GATE_OUT: path.join(OUT, `clock-${tag}.json`), ...(clock ? { VIBESPACE_BOOT_TRACE_CPU: '1', VIBESPACE_BOOT_TRACE: '1' } : {}) };   // the CPU sampler + the sync ops kept: each hold's sites (a read, a parse, a start)
  hub = hubs[tag] = startHub({ root, tree: wt, port: PORT, env, nodeArgs: clock ? ['-r', COUNTER, '-r', PRELOAD] : [], log: `hub-${tag}` });
  const me = hub; me.child.once('exit', (code, sig) => { if (hub === me && !me._stopping) { hubDied = { tag, code, sig, at: Date.now() }; console.log(`  THE HUB DIED (${tag}): exit ${code} signal ${sig}`); } });
  return hub;
};
/** The hub stopped through the helper, BY IDENTITY: the hub alone (`hubOnly`, a restart whose conversations outlive it) or with
 *  everything carrying its HOME; then a bounded wait until each signalled process is gone. → how many it signalled. */
const gone = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2)[0] === 'Z'; } catch { return true; } };
const stopHub = async (sig, { hubOnly = false } = {}) => {
  const h = hub; hub = null; if (!h) return 0; h._stopping = true;
  const r = h.stop({ signal: sig, hubOnly }) || {};
  const pids = (r.signalled || []).map((x) => x.pid);
  for (const tEnd = Date.now() + 15000; Date.now() < tEnd && pids.some((p) => !gone(p));) await sleep(100);
  for (const x of r.left || []) console.log(`  left by the helper: pid ${x.pid} (${x.why})`);
  return pids.length;
};
const getJson = async (u) => { try { const r = await fetch(`http://127.0.0.1:${PORT}${u}`, { signal: AbortSignal.timeout(30000) }); return r.ok ? await r.json() : null; } catch { return null; } };
const until = async (fn, ms, step = 250) => { const tEnd = Date.now() + ms; for (;;) { const v = await fn(); if (v || Date.now() > tEnd || hubDied) return v; await sleep(step); } };
const ready = (ms = 180000) => until(async () => { const b = await getJson('/api/boot'); return b && b.phase === 'ready' ? b : null; }, ms);
const readJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
/** r1487 (box row 54: the one-pass copy wrote back 0 of 80 billing sources) — WHEN W1'S END MARKER NEVER COMES, what the scene's hub
 *  said and holds: its log's lines naming the restore, a fence, a catch-up, a thrown turn or the billing source (the last 40); the
 *  metas' billing source by VALUE (the end marker counts 'none' alone); the hub's own live rows' billing (`auth`: read from the
 *  conversation's in-memory source — set but unwritten tells apart from never set); one survivor's buffer file now. Printed only, judged
 *  nothing: the ✗ above is the leg. */
async function saySilentBackfill(tag) {
  const lines = logOf(tag).split('\n').filter((l) => /\[boot-restore\]|fence|catch-up|threw|Error|backfill|billing|apiKeySource|loop-turn|a turn|⏸|could not be read|Found \d+ existing|✗ Dead socket/.test(l));   // r7457 (2) / r7464 (4): + an unread record's two lines (src/server/boot-restore.js «⏸ … LISTED», src/server/session-stdout.js «… could not be read»), the sockets the restore found, a dead socket's line
  console.log(`  W1's end marker never came — the scene's hub log, ${lines.length} line(s) naming the restore, a fence, a catch-up, a throw or the billing source (the last 40):`);
  for (const l of lines.slice(-40)) console.log(`    ${l.slice(0, 300)}`);
  console.log(`  its «✓ Reconnected» lines (one a registered survivor — counted here, not printed: they would push the restore's own lines out of the last 40): ${(logOf(tag).match(/✓ Reconnected: /g) || []).length}`);
  const vals = {}; try { for (const f of fs.readdirSync(META)) { if (!f.endsWith('.json')) continue; const m = readJson(path.join(META, f)); const v = m && 'apiKeySource' in m ? String(m.apiKeySource) : '(absent)'; vals[v] = (vals[v] || 0) + 1; } } catch { }
  console.log(`  the metas' billing source by value: ${S(vals)}`);
  const act = await getJson('/api/active'), rows = ((act && act.sessions) || []).filter((r) => liveIds.has(r.id)), bill = {};
  for (const r of rows) { const a = r.auth, k = a ? `${a.source || '?'}${a.guessed ? ' (guessed)' : ''}` : '(none)'; bill[k] = (bill[k] || 0) + 1; }
  console.log(`  the hub's live rows' billing (auth, from each conversation's in-memory source): ${S(bill)} — ${rows.length} of ${liveIds.size} rows read`);
  const one = [...liveIds][0]; let buf = null; try { buf = fs.readFileSync(path.join(BUF, one + '.buf'), 'utf8'); } catch { }
  console.log(`  one survivor's buffer file now: ${buf == null ? 'none' : `${buf.length} chars, ${buf.split('apiKeySource":"').length - 1} billing record(s), its last line ${S(buf.trimEnd().split('\n').pop().slice(0, 160))}`}`);
}
/** r7457 (2): EVERY CONVERSATION THE RESTORE DID NOT REGISTER, BY ITS ID — the witnessed ids missing from the hub's own live rows
 *  (/api/active), each said with: its process alive or not by number and start AT the restore (read right after ready), its record on
 *  disk and whether it parses, its socket file there or not, its place and its age at the kill, and every hub line that names its
 *  socket or its id. The chat wrappers keep ONE shared log whose lines name no conversation: for one whose process was gone at the
 *  restore, that log's lines from the kill to ready are printed beside it. It SAYS only: every leg judges as before */
async function sayUnregistered(tag, { witness, atRestore, tKill, tReady }) {
  const act = await getJson('/api/active');
  if (!act || !Array.isArray(act.sessions)) { console.log(`  the hub's live rows could not be read (/api/active): the restore's registration is not said by id`); return; }
  const reg = new Set(act.sessions.map((r) => r && r.id));
  const missing = [...liveIds].filter((id) => !reg.has(id));
  if (!missing.length) return;
  const log = logOf(tag).split('\n');
  let wlog = []; try { wlog = fs.readFileSync(path.join(BUF, 'chat-wrapper.log'), 'utf8').split('\n'); } catch { }
  const inWindow = wlog.filter((l) => { const t = Date.parse((/^\[([^\]]+)\]/.exec(l) || [])[1] || ''); return t >= tKill - 5000 && t <= tReady; });
  console.log(`  ${missing.length} of ${liveIds.size} conversation(s) the witness saw alive are NOT in the hub's live rows after the restore (${reg.size} rows):`);
  for (const id of missing) {
    const w = witness.get(id) || {}, r = atRestore.get(id) || {}, mk = madeAt.get(id), sock = r.sock;
    const proc = !(w.pid && w.born) ? 'not judged' : r.now === w.born ? 'ALIVE' : `GONE (${r.now ? `another start ${r.now}` : 'no process'})`;
    const rec = r.metaOnDisk == null ? 'not known (no record named it before the restart)' : !r.metaOnDisk ? 'NOT on disk' : r.metaReads ? 'on disk, parses' : 'on disk, does NOT parse';
    console.log(`    ${id}${sock ? ` (${sock})` : ''}: ${mk ? `${mk.place}, made ${((tKill - mk.at) / 1000).toFixed(1)} s before the kill` : 'its making not recorded'}`);
    console.log(`      AT the restore (right after ready): its wrapper ${w.pid || 'none'} born ${w.born || 'none'} ${proc}; its record ${rec}; its socket file ${r.sockThere == null ? 'not known' : r.sockThere ? 'there' : 'NOT there'}`);
    const recNow = sock && fs.existsSync(path.join(META, sock + '.json')) ? readJson(path.join(META, sock + '.json')) : undefined, scNow = readJson(path.join(BUF, id + '.json'));
    const scPid = scNow && Number(scNow.pid) > 1 ? Number(scNow.pid) : null, scBorn = scNow && typeof scNow.pidStart === 'string' ? scNow.pidStart : null;
    console.log(`      NOW: its socket file ${!sock ? 'not known' : fs.existsSync(path.join(wt, 'data', 'sockets', sock)) ? 'there' : 'NOT there'}; its record ${recNow === undefined ? (sock ? 'NOT on disk' : 'not known') : recNow ? `parses, its fields: ${Object.keys(recNow).join(', ')}` : 'does NOT parse'}; its side file ${scNow ? `pid ${scPid || 'none'} pidStart ${scBorn || 'none'} — the process table now: ${scPid ? (birthNow(scPid) == null ? 'no process' : birthNow(scPid) === scBorn ? 'the same process' : `another start ${birthNow(scPid)}`) : 'not judged'}` : 'none or unparsable'}`);
    const named = log.filter((l) => l.includes(id) || (sock && l.includes(sock)));
    console.log(`      the hub's lines naming it: ${named.length}`);
    for (const l of named.slice(-12)) console.log(`        ${l.slice(0, 300)}`);
    console.log(`      the chat wrappers' log from the kill to ready (ONE log for every wrapper, data/session-buffers/chat-wrapper.log; its lines name no conversation — a «Child exited …» or «wrapper received SIG…» line there is some wrapper's end): ${inWindow.length} line(s), the last ${Math.min(20, inWindow.length)}`);
    for (const l of inWindow.slice(-20)) console.log(`        ${l.slice(0, 300)}`);
  }
}
const logOf = (tag) => (hubs[tag] ? hubs[tag].log() : '');
const startAux = (tag) => {
  const env = { ...strippedEnv(), HOME };   // the helper's rule 9: a process this suite starts carries the HOME in the root
  ctl = spawn(process.execPath, [CONTROL, path.join(OUT, `control-${tag}.json`)], { stdio: 'ignore', env });
  smp = spawn(process.execPath, [SAMPLER, String(PORT), path.join(OUT, `login-${tag}.json`), String(SAMPLE_MS)], { stdio: 'ignore', env });
};
const stopAux = async () => { for (const p of [smp, ctl]) { if (!p) continue; try { p.kill('SIGTERM'); } catch { } await Promise.race([new Promise((r) => (p.exitCode !== null ? r() : p.once('exit', r))), sleep(5000)]); } smp = ctl = null; };

/** A socket to the hub, its frames: a frame over 64 KB (a history page) is never parsed — its type and session read off its head. */
const WebSocket = require('ws');
async function socket() {
  const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`, { maxPayload: 512 * 1024 * 1024 });
  const ends = new Map(), attached = new Map(), errs = [], killed = new Map(); let inFlight = 0;   // killed: each kill frame's answer (r7457 (2))
  ws.on('message', (d) => {
    let m = null;
    if (d.length <= 65536) { try { m = JSON.parse(String(d)); } catch { return; } }
    else { const h = String(d.subarray(0, 400)); const ty = /"type":"([^"]+)"/.exec(h), sid = /"sessionId":"([^"]+)"/.exec(h), hn = /"historyNotLoaded":"([^"]+)"/.exec(String(d.subarray(0, 4000))); m = { type: ty && ty[1], sessionId: sid && sid[1], big: d.length, historyNotLoaded: hn ? hn[1] : null }; }   // STAGE B: an answer's cause stands in its head
    if (!m) return;
    if (m.reqId && (m.type === 'created' || m.type === 'error')) { const f = ends.get(m.reqId); if (f) f(m); }
    if (m.type === 'killed' && m.sessionId) killed.set(m.sessionId, { ok: m.ok === true, reason: m.reason || null, at: Date.now() });
    if (m.type === 'attached' && m.sessionId) { const f = attached.get(m.sessionId); if (f) f(m); }
    else if (m.type === 'error' && m.sessionId && attached.has(m.sessionId)) { errs.push(m); const f = attached.get(m.sessionId); if (f) f(m); }
  });
  await new Promise((r, j) => { ws.on('open', r); ws.on('error', j); });
  ws.on('error', () => { });   // a hub killed under an open socket (the restart shapes) is no fault of the probe's
  ws.on('close', () => { for (const f of [...ends.values(), ...attached.values()]) f({ type: 'closed' }); });   // a dead hub ends every wait at once
  const create = (frame, ms) => new Promise((r) => { if (ws.readyState !== 1) { r({ type: 'closed' }); return; } const t = setTimeout(() => { ends.delete(frame.reqId); r({ type: 'timeout' }); }, ms); ends.set(frame.reqId, (m) => { clearTimeout(t); ends.delete(frame.reqId); r(m); }); ws.send(S(frame)); });
  // the page's slab (src/lib/view-visibility.js attachSlab): the full text window while no other attach of this socket is
  // unanswered, the floor behind one
  const attach = (sessionId, extra = {}) => new Promise((r) => { const slab = inFlight >= 1 ? 'floor' : 'text'; inFlight++; attached.set(sessionId, (m) => { attached.delete(sessionId); inFlight--; r(m); }); if (ws.readyState !== 1) { attached.delete(sessionId); inFlight--; r({ type: 'closed' }); return; } ws.send(S({ type: 'attach', sessionId, slab, ...extra })); });   // STAGE B: `extra` = the page's caps word and its shown:false
  return { ws, create, attach, errs, killed };
}
const resumeFrame = (c, reqId, bulk = false) => ({ type: 'create', backend: 'claude', mode: 'chat', cwd: c.cwd, sessionName: c.name, resume: true, resumeId: c.sid, cols: 120, rows: 30, reqId, ...(bulk ? { bulk: true } : {}) });

/** The sign-in samples over a window [from, to] (absolute ms): answered / worst / over the law / over the probe's 5 s. A
 *  refused connection BEFORE the first answer is the hub not listening yet (the startup probe's span, B-b1f7) and is said
 *  apart; every other sample with no answer counts against the law. */
function samplesOver(rows, from, to) {
  const w = (rows || []).filter((r) => r.at >= from && r.at <= to);
  const firstOk = w.find((r) => r.ms != null);
  const preListen = w.filter((r) => r.ms == null && r.err === 'ECONNREFUSED' && (!firstOk || r.at < firstOk.at));
  const answered = w.filter((r) => r.ms != null), unanswered = w.filter((r) => r.ms == null && !preListen.includes(r));
  const worst = answered.reduce((m, r) => (!m || r.ms > m.ms ? r : m), null);
  return { n: w.length, preListen: preListen.length, answered: answered.length, unanswered: unanswered.map((r) => ({ at: r.at - from, err: r.err })).slice(0, 5), unansweredN: unanswered.length, unansweredRows: unanswered,
    worst: worst ? worst.ms : null, worstAt: worst ? worst.at - from : null, overLaw: answered.filter((r) => r.ms > ANSWER_LAW_MS).length, overProbe: answered.filter((r) => r.ms > PROBE_TIMEOUT_MS).length + unanswered.length };
}
/** The hub clock's gaps in [from, to] (absolute ms), each with the control's stall over it: held = ms − max(run-queue wait, control). */
function holdsOver(clock, control, from, to) {
  if (!clock || clock.first == null) return { ok: false, top: [], maxHeld: null };
  const stall = (at, ms) => ((control && control.gaps) || []).reduce((m, x) => Math.max(m, Math.min(at + ms, x.at + x.ms) - Math.max(at, x.at)), 0);
  const gaps = (clock.gaps || []).map((g) => { const at = clock.origin + g.at; const c = Math.round(stall(at, g.ms)); return { ...g, abs: at, ctl: c, held: Math.max(0, g.ms - Math.max(g.wait || 0, c)) }; }).filter((g) => g.abs >= from && g.abs <= to);
  const top = [...gaps].sort((a, b) => b.held - a.held).slice(0, 6);
  return { ok: true, top, maxHeld: top.length ? top[0].held : 0, over: gaps.filter((g) => g.held >= HOLD_LAW_MS).length, sum: gaps.filter((g) => g.held >= HOLD_LAW_MS).reduce((s, g) => s + g.held, 0) };
}
const holdLines = (tag) => logOf(tag).split('\n').filter((l) => l.includes('[loop-hold]')).map((l) => l.slice(0, 420));
async function report(tag, from, to, marks, { label = tag, judge = 'law', fromFirst = true, plant = null } = {}) {
  const clock = readJson(path.join(OUT, `clock-${tag}.json`)), control = readJson(path.join(OUT, `control-${tag}.json`)), rows = readJson(path.join(OUT, `login-${tag}.json`)) || [];
  const first = fromFirst && clock && clock.first != null ? clock.origin + clock.first : from;   // a window from the first loop turn, or from `from`
  const firstAnswer = rows.find((r) => r.ms != null);
  const s = samplesOver(rows, first, to), h = holdsOver(clock, control, first, to);
  const trace = await getJson('/api/boot-trace?cpu=1');   // the CPU sampler's samples folded ONCE: every hold named by what ran in it
  const steps = trace ? [...(trace.steps || []), ...(trace.spans || [])].filter((x) => (x.ms || 0) >= 100).sort((a, b) => b.ms - a.ms).slice(0, 8).map((x) => `${x.name} ${x.ms} ms`) : [];
  const holdName = (h) => (h && (h.name || ((h.sites || [])[0] || {}).what)) || (h && h.faint && h.faint.length ? `unnamed (faint: ${h.faint.slice(0, 3).map((x) => `${x.ms} ms ${x.what}`).join(', ')})` : 'unnamed');
  // each hold with EVERY site the sampler saw in it, by its milliseconds (where a step's time went: a read, a parse, a fork)
  const siteWords = (h) => (h.sites || []).slice(0, 14).map((x) => `${x.ms != null ? x.ms + ' ms ' : ''}${x.what}`).join(' · ');
  const named = trace && Array.isArray(trace.holds) ? trace.holds.filter((h) => (h.ms || 0) >= 100).sort((x, y) => y.ms - x.ms).slice(0, 8).map((h) => `${h.ms} ms at +${((h.at || 0) / 1000).toFixed(1)} s: ${holdName(h)} — ${siteWords(h) || 'no site'}`) : [];
  console.log(`  ${label}: window ${((to - first) / 1000).toFixed(1)} s from the first loop turn (${marks}); the first /login answer at ${firstAnswer ? ((firstAnswer.at + firstAnswer.ms - first) / 1000).toFixed(1) + ' s' : 'never'}`);
  console.log(`  ${label}: /login — ${s.n} samples, ${s.preListen} refused before the listen, ${s.answered} answered, worst ${s.worst} ms (at +${s.worstAt != null ? (s.worstAt / 1000).toFixed(1) : '?'} s), ${s.overLaw} over ${ANSWER_LAW_MS} ms, ${s.overProbe} over the probe's ${PROBE_TIMEOUT_MS} ms; unanswered ${s.unansweredN} ${s.unansweredN ? S(s.unanswered) : ''}`);
  console.log(`  ${label}: loop — longest hold ${h.maxHeld} ms; ${h.over} gaps held ≥ ${HOLD_LAW_MS} ms (${h.sum} ms in all); the top: ${h.top.map((g) => `+${((g.abs - first) / 1000).toFixed(1)} s ${g.ms} ms (cpu ${g.cpu} · wait ${g.wait} · control ${g.ctl} ⇒ held ${g.held})`).join('; ')}`);
  console.log(`  ${label}: boot trace ≥ 100 ms: ${steps.join(' · ') || 'none'}`);
  CLOCK.push(`${label}: the longest hold ${h.maxHeld} ms${named.length ? ` — the trace's longest named: ${String(named[0]).slice(0, 220)}` : ''}`);
  // THE LISTEN STEP's window (the round's follow): from the listen callback to its last turn's end — server.js runs the restore's
  // registration ('restore') and the rest of the step ('listen-rest') each in a loop turn of its own, the boot trace's steps — and the
  // longest hold in it: the room under the bound, said in numbers (the law above judges every hold of the window)
  if (trace && trace.listenAt != null && clock && clock.first != null) {
    const base = trace.startedAt - trace.startAt, turns = (trace.steps || []).filter((x) => x.name === 'restore' || x.name === 'listen-rest');
    const w0 = base + trace.listenAt, w1 = base + (turns.length ? Math.max(...turns.map((x) => x.at + x.ms)) : trace.listenAt);
    const hw = holdsOver(clock, control, w0 - 2 * 10, w1);   // a hold begins at the clock's tick before it: one tick of slack
    console.log(`  ${label}: the listen step — ${turns.length ? turns.map((x) => `${x.name} ${x.ms} ms`).join(' · ') : 'no turns of its own (one turn)'}; ${Math.round(w1 - w0)} ms from the listen to its last turn's end; the longest hold in it ${hw.maxHeld} ms (${HOLD_LAW_MS - (hw.maxHeld || 0)} ms under the bound)`);
  }
  console.log(`  ${label}: the boot trace's holds ≥ 100 ms, named: ${named.length ? '\n    ' + named.join('\n    ') : 'none'}`);
  const hl = holdLines(tag); console.log(`  ${label}: the hub's [loop-hold] lines: ${hl.length}${hl.length ? '\n    ' + hl.slice(0, 6).join('\n    ') : ''}`);
  // r6514 (主开发): AN UNANSWERED SAMPLE IS JUDGED OVER ITS OWN WAIT — from its ask to its error, else to the sampler's stop (its last
  // save) — by the hub's clock (the longest held gap overlapping the wait), the same-box control (its longest stall over it) and the
  // sampler's own saves (its longest pause between two): the window's clock ends at the window, a wait past it was covered by no reading.
  // AFTER THE WINDOW the suite, in every scene, waits up to 8 s for every sample asked by then to have its answer or its error
  // (asksAnswered), THEN stops the sampler and the control (stopAux), THEN reads (here); the hub is stopped only at the NEXT scene's
  // start. So the last sample races neither stop: unanswered = no reply for 8 s or more, the hub still running
  const saves = readJson(path.join(OUT, `login-${tag}.json.saves`)) || [];
  const stopAt = saves.length ? saves[saves.length - 1] : null;
  const waitOf = (r) => {
    const end = r.errMs != null ? r.at + r.errMs : (stopAt != null ? stopAt : to);
    const ctlStall = (at, ms) => ((control && control.gaps) || []).reduce((m, x) => Math.max(m, Math.min(at + ms, x.at + x.ms) - Math.max(at, x.at)), 0);
    const hub = ((clock && clock.gaps) || []).map((g) => { const abs = clock.origin + g.at; return { abs, ms: g.ms, held: Math.max(0, g.ms - Math.max(g.wait || 0, Math.round(ctlStall(abs, g.ms)))) }; })
      .filter((g) => g.abs <= end && g.abs + g.ms >= r.at).reduce((m, g) => Math.max(m, g.held), 0);
    const ctl = ((control && control.gaps) || []).filter((x) => x.at <= end && x.at + x.ms >= r.at).reduce((m, x) => Math.max(m, x.ms), 0);
    const inWait = saves.filter((x) => x >= r.at && x <= end), pause = inWait.reduce((m, x, i) => (i ? Math.max(m, x - inWait[i - 1]) : m), 0);
    const why = hub >= HOLD_LAW_MS ? 'the hub held its loop' : ctl >= HOLD_LAW_MS ? 'the box stalled (the control)' : pause >= 1000 ? 'the sampler itself paused (its saves)' : 'no reading explains it — the hub free, the box quiet, the sampler saving';
    return { sentAt: Math.round(r.at - first), waitMs: Math.round(end - r.at), endedBy: r.errMs != null ? `its error ${r.err}` : stopAt != null ? 'the sampler\'s stop' : 'the window\'s end (no save time)', hubHeld: hub, control: ctl, samplerPause: pause, why };
  };
  const waits = (s.unansweredRows || []).map(waitOf);
  if (waits.length) console.log(`  ${label}: the unanswered samples, each over ITS OWN wait: ${waits.map((x) => `+${(x.sentAt / 1000).toFixed(1)} s, ${x.waitMs} ms to ${x.endedBy}: the hub held ${x.hubHeld} ms at most · the control ${x.control} ms · the sampler's longest pause ${x.samplerPause} ms ⇒ ${x.why}`).join('; ')}`);
  if (judge === 'law') {
    check(`${label}: THE LAW — /login answered within ${ANSWER_LAW_MS} ms at every ${SAMPLE_MS} ms sample past the listen (worst ${s.worst} ms, N = ${N})${waits.length ? ` — UNANSWERED: ${waits.map((x) => `+${(x.sentAt / 1000).toFixed(1)} s (${x.waitMs} ms, ${x.why})`).join('; ')}` : ''}`, s.overLaw === 0 && s.unansweredN === 0 && s.answered > 0, { ...s, unansweredRows: undefined, waits });
    const lawWords = `${label}: THE LAW — no loop hold ≥ ${HOLD_LAW_MS} ms from the first loop turn (longest ${h.maxHeld} ms, N = ${N})`;
    if (HOSTED) console.log(`  ⊘ SKIP: ${lawWords} — NOT JUDGED on the hosted runner (GITHUB_ACTIONS=true): the clock law is judged on the box only (主开发 r965); its reading is printed`);
    else check(lawWords, h.ok && h.over === 0, h.top);
  } else if (judge === 'red') {
    // TIED TO ITS PLANT: a hold ≥ the law that the boot trace names by the planted code (its step, or the sites its samples stood in)
    const tied = trace && Array.isArray(trace.holds) ? trace.holds.filter((x) => (x.ms || 0) >= HOLD_LAW_MS && !!plant && plant.re.test([x.name || '', ...(x.sites || []).map((y) => y.what), ...(x.faint || []).map((y) => y.what)].join(' · '))) : [];
    const redWords = `${label}: RED as it must be — the law breaks in this window BY ITS PLANT: a loop hold ≥ ${HOLD_LAW_MS} ms named by ${plant ? plant.what : '?'} (${tied.length ? tied.map((x) => `${x.ms} ms: ${holdName(x)}`).join('; ') : 'none'}; the longest hold ${h.maxHeld} ms, N = ${liveIds.size}${liveIds.size !== N ? ` (the green scenes' ${N})` : ''}, ${(h.maxHeld / Math.max(1, liveIds.size)).toFixed(2)} ms a conversation)`;
    // 主开发 r2955 (the candidate's hosted red on Node 22: the release's one pass of 80 survivors held that runner 211–214 ms): a red
    // control's CLOCK is judged where its law is — on the box. On the hosted runner it is the law's named skip, its reading printed,
    // and the control is judged there by what it PLANTS: its structure checks below (the one batch; the release's backfill verbatim,
    // the restore's own batches under the bound) — never by a number of milliseconds a faster machine does not reach
    if (HOSTED) console.log(`  ⊘ SKIP: ${redWords} — NOT JUDGED on the hosted runner (GITHUB_ACTIONS=true): a red control's clock is judged on the box only, as its law (主开发 r2955); its plant is judged by its structure checks`);
    else check(redWords, h.ok && h.over > 0 && tied.length > 0, h.top);
  } else console.log(`  ${label}: reported, not judged in this unit (worst /login ${s.worst} ms, longest hold ${h.maxHeld} ms)`);
  return { s, h };
}

// ── r5864 (主开发 r5938): THE CLOCK's OWN LEG — it never writes on the loop it measures. In a process that loads it (as the hub does),
//    an idle script of 1.4 s: the counter (loaded before it) counts each write / rename / append / open of the clock's files on the MAIN
//    THREAD — 0, and its record is there (written by its worker). RED: the release's clock, verbatim — its record written and renamed on
//    the loop it measures every 250 ms, counted. Every measured boot below is counted the same way (the closing check) ──
{
  const IDLE = path.join(OUT, 'clock-idle.cjs'); fs.writeFileSync(IDLE, "const fs = require('fs'), out = process.env.BOOT_GATE_OUT, t0 = Date.now(); // its own end (a clock's 10 ms interval may hold it): 1.4 s and both files there, or 15 s\n"
    + "setInterval(() => { const t = Date.now() - t0; if ((t >= 1400 && fs.existsSync(out) && fs.existsSync(out + '.mainwrites')) || t >= 15000) process.exit(0); }, 50);\n");
  const probe = (form, tag) => { const out = path.join(OUT, `clock-probe-${tag}.json`); const r = spawnSync(process.execPath, ['-r', COUNTER, '-r', form, IDLE], { env: { PATH: process.env.PATH, HOME, BOOT_GATE_OUT: out }, timeout: 20000 }); return { code: r.status, writes: mainWritesOf(out), rec: readJson(out), err: String(r.stderr || '').slice(-300) }; };
  const cur = probe(PRELOAD, 'cure'), rel = probe(RELEASE_CLOCK, 'release');
  check(`the clock's own leg (r5864): in a process it measures, its record is written OFF that process's loop — ${cur.writes} write(s) of its files on the main thread, its record there (first ${cur.rec && cur.rec.first}, ${cur.rec && Array.isArray(cur.rec.gaps) ? cur.rec.gaps.length : '?'} gaps)`,
    cur.code === 0 && cur.writes === 0 && !!cur.rec && cur.rec.first != null && Array.isArray(cur.rec.gaps) && Number.isFinite(cur.rec.origin), cur);
  check(`CONTROL (the release's clock, verbatim): its record written and renamed ON the loop it measures — ${rel.writes} write(s) of its files on the main thread in 1.4 s — red`, rel.code === 0 && rel.writes >= 3, rel);
}

// ── boot 0 (setup): N conversations resumed live, then the measured shapes ──
console.log(`① setup: ${N} claude chat conversations on the stand-in`);
boot('setup', false);
check('the setup boot answers ready', !!(await ready()));
const live = new Map(), liveIds = new Set();   // liveIds: the server ids of the conversations running NOW (their buffers <id>.buf)
const madeAt = new Map();   // r7457 (2): id → { at, place } — when and where each live conversation was made (said for one the restore did not register)
let lastWitness = new Map();   // r7457 (2): the last restart's witness, id → { id, pid, born } (endLive says a killed one's process by it)
const leftScene = new Set();   // r6806 / r6813 (a): conversations whose OWN process the suite saw gone (by number and start) before a restart
/** a pid's birth now, in the wrapper's own form (src/proc-identity.js startToken: «l» + its start ticks); null when gone or a zombie */
const birthNow = (pid) => { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); const rest = st.slice(st.lastIndexOf(')') + 2).split(' '); return rest[0] === 'Z' ? null : (rest[19] ? 'l' + rest[19] : null); } catch { return null; } };
{
  const c = await socket(); t0 = Date.now(); const refused = [];
  for (const v of convs) {
    if (left() < 600000 || hubDied) break;
    const m = await c.create(resumeFrame(v, 'setup-' + v.i), 120000);
    if (m.type === 'created') { live.set(v.sid, m.sessionId); liveIds.add(m.sessionId); madeAt.set(m.sessionId, { at: Date.now(), place: `the setup's #${v.i}` }); } else refused.push({ i: v.i, type: m.type, code: m.code, message: String(m.message || m.error || '').slice(0, 160) });
  }
  console.log(`  ${live.size} of ${N} created in ${((Date.now() - t0) / 1000).toFixed(1)} s${refused.length ? '; not: ' + S(refused.slice(0, 3)) : ''}`);
  check(`all ${N} conversations created live (the stand-in behind the real chat wrapper)`, live.size === N, refused.slice(0, 3));
  console.log(`  memory: ${memGiB().toFixed(1)} GiB available with the ${live.size} live (${memAvailGiB.toFixed(1)} at the start)`);
  c.ws.close();
}

// ── the waits: each on a named effect, bounded ──
const BUF = path.join(wt, 'data', 'session-buffers'), META = path.join(wt, 'data', 'session-meta');
// r8911 (lane bl-ci): A KILLED CONVERSATION's MISS, SAID BY ID. The hub removes a killed conversation's .buf and .json BEFORE its
// «killed» answer (src/ws-handler.js: removeWrapperFiles, then the answer, in one turn) and no road of the product removes them
// again after it (the attach pty's exit returns on its stale-PTY guard), so a file left after the answer was WRITTEN after the
// removal by the conversation's own wrapper — the 433 proof's first-try red, placed as the session's kill road (the product's).
// The words: the answer's time against the kill frames, each wrapper file left with its age against them, and the process the
// side file names NOW — by its recorded birth alive or gone — so the next red names its road (a live leftover, or a late write)
const missWords = ({ id, dir = BUF, k = null, tSent }) => {
  const at = (ms) => `${ms >= tSent ? '+' : ''}${((ms - tSent) / 1000).toFixed(1)} s`;
  const files = ['buf', 'json', 'receipts'].map((x) => { try { return `.${x} left, written at ${at(fs.statSync(path.join(dir, `${id}.${x}`)).mtimeMs)}`; } catch { return null; } }).filter(Boolean);
  const sc = readJson(path.join(dir, id + '.json')), pid = sc && Number(sc.pid) > 1 ? Number(sc.pid) : null, born = sc && typeof sc.pidStart === 'string' ? sc.pidStart : null;
  const proc = !sc ? 'no side file now, no process named' : !pid ? 'its side file now names no pid' : !born ? `its side file now names pid ${pid} with no birth (${birthNow(pid) ? 'a process of that number lives, not judged its own' : 'no process of that number'})`
    : `its side file now names pid ${pid} born ${born}, ${birthNow(pid) === born ? 'STILL ALIVE' : 'gone'}`;
  return `answer ${k ? `${k.ok ? 'ok' : `NOT ok (${k.reason})`} at ${at(k.at)}` : 'none'}; ${files.length ? files.join(', ') : 'no wrapper file left'}; ${proc} (times against the kill frames)`;
};
// PLANTED (no hub): a miss whose side file names THIS process by its own birth is said STILL ALIVE with each file's age; the same
// number with another birth is said gone; nothing left is said so. RED CONTROL: the leg's words before r8911 fail the same judge
{
  const P = path.join(OUT, 'planted-miss'), id = 'sess-1-1000000000000', tSent = Date.now() - 2000;
  fs.mkdirSync(P, { recursive: true });
  fs.writeFileSync(path.join(P, id + '.buf'), ''); fs.writeFileSync(path.join(P, id + '.json'), S({ pid: process.pid, pidStart: birthNow(process.pid) }));
  const alive = missWords({ id, dir: P, k: { ok: true, at: tSent + 400 }, tSent });
  fs.writeFileSync(path.join(P, id + '.json'), S({ pid: process.pid, pidStart: 'l0' }));
  const gone = missWords({ id, dir: P, k: null, tSent });
  fs.rmSync(path.join(P, id + '.buf')); fs.rmSync(path.join(P, id + '.json'));
  const none = missWords({ id, dir: P, k: { ok: true, at: tSent + 400 }, tSent });
  fs.rmSync(P, { recursive: true, force: true });
  const says = (a, g, n) => /^answer ok at \+0\.4 s; \.buf left, written at \+\d+\.\d s, \.json left, written at \+\d+\.\d s; its side file now names pid \d+ born l\d+, STILL ALIVE /.test(a)
    && /^answer none; \.buf left, .*its side file now names pid \d+ born l0, gone /.test(g) && /; no wrapper file left; no side file now, no process named /.test(n);
  check('PLANTED: a killed conversation\'s miss is said by id — the answer\'s time, each wrapper file left with its age, the process its side file names (alive by its birth, or gone)', !!birthNow(process.pid) && says(alive, gone, none), { alive, gone, none });
  check('RED CONTROL: the words this leg said before r8911 (its kill answered — nothing of the files or the process) fail the same judge', !says('answered', 'NOT answered', 'answered'));
}
/** every live buffer's size read the same twice, 500 ms apart (nothing writes them any more) */
const settled = async (ids, ms = 20000) => {
  const sizes = () => [...ids].map((id) => { try { return fs.statSync(path.join(BUF, id + '.buf')).size; } catch { return -1; } }).join();
  let prev = sizes();
  for (const tEnd = Date.now() + ms; Date.now() < tEnd;) { await sleep(500); const now = sizes(); if (now === prev) return true; prev = now; }
  return false;
};
/** both clocks of this boot have written their first file */
const auxUp = (tag) => until(() => fs.existsSync(path.join(OUT, `control-${tag}.json`)) && fs.existsSync(path.join(OUT, `login-${tag}.json`)), 10000, 50);
/** every sign-in ask made by `by` has its answer (or its error) in the sampler's file */
// r6806: the sampler SAVES every 250 ms — a sample asked in the last interval before `by` is not in its file yet, so the wait also
// waits for a save at or after `by` (its saves' own times, r6514): every sample asked by then is in the file, then answered or erred
const asksAnswered = (tag, by) => until(() => { const rows = readJson(path.join(OUT, `login-${tag}.json`)), saves = readJson(path.join(OUT, `login-${tag}.json.saves`)) || []; return !!rows && saves.length > 0 && saves[saves.length - 1] >= by && rows.filter((r) => r.at <= by).every((r) => r.ms != null || r.err != null); }, 8000, 100);
/** the survivors whose billing source the restore's backfill has written back (its one write: the meta's apiKeySource) */
const billedN = () => { let n = 0; try { for (const f of fs.readdirSync(META)) { if (!f.endsWith('.json')) continue; const m = readJson(path.join(META, f)); if (m && m.apiKeySource === 'none') n++; } } catch { } return n; };
/** each live conversation's own id, by its record · and how many survivors were heard to the end of their files: the digest of the last turn's end that the hub keeps (data/heard-marks.json) is the file's */
const convOf = () => { const m = new Map(); try { for (const f of fs.readdirSync(META)) { if (!f.endsWith('.json')) continue; const r = readJson(path.join(META, f)); if (r && r.webuiSessionId) m.set(r.webuiSessionId, r.claudeSessionId || r.backendSessionId || null); } } catch { } return m; };
const heardN = (ends) => { const { marks = {} } = readJson(path.join(wt, 'data', 'heard-marks.json')) || {}; return [...ends].filter(([id, end]) => liveIds.has(id) && end && marks[id] && marks[id].end === end).length; };
/** every meta's billing source taken out (the hub stopped): a restart's backfill then reads each survivor's again */
const unbill = () => { let n = 0; try { for (const f of fs.readdirSync(META)) { if (!f.endsWith('.json')) continue; const m = readJson(path.join(META, f)); if (m && 'apiKeySource' in m) { delete m.apiKeySource; fs.writeFileSync(path.join(META, f), S(m)); n++; } } } catch { } return n; };
/** the restore's own words (src/server/boot-restore.js drainSurvivorAttaches): how many, the registration pass, the batches */
const RESTORE_RE = /\[boot-restore\] (\d+) survivor\(s\): registered in (\d+) ms; attached in (\d+) batch\(es\) of ≤ (\S+) \((\d+) ms, the longest batch (\d+) ms\)/;
// unit 3's follow (r1050): «registered in N ms» is the wall time across the registration's turns; the bound judges its LONGEST turn
// («; registered in K turns of ≤ 32 (the longest M ms)»; a one-turn registration is its own longest)
const REG_TURNS_RE = /; registered in (\d+) turns of ≤ \d+ \(the longest (\d+) ms\)/;
const restoreLine = (log) => { const m = RESTORE_RE.exec(log); if (!m) return null; const t = REG_TURNS_RE.exec(log); return { line: m[0], n: +m[1], registered: +m[2], batches: +m[3], longest: +m[6], regTurns: t ? +t[1] : 1, regLongest: t ? +t[2] : +m[2] }; };

// ── THE RED CONTROLS' PLANTS: the release's one synchronous pass, written into the scratch tree's copy of the restore (never
// this tree): «one-pass-attach» = every survivor attached in the restore's one turn (the release's inline attach);
// «forking-backfill» = the release's billing-source backfill, verbatim (scripts/fixtures/boot-restore-backfill-release.txt:
// a `sh -c grep … | tail -1` started for every restored conversation in one synchronous loop). A plant whose anchor is gone
// is said and its control is red: a control that cannot be planted proves nothing ──
const RESTORE = path.join(wt, 'src', 'server', 'boot-restore.js');
const GREEN_RESTORE = fs.readFileSync(RESTORE, 'utf8');
// r6494 (the read of this suite at unit 1 of (g)'s tip): «one-pass-attach» is the RELEASE's turn WHOLE — every survivor attached in it AND
// the release's pid read (server.js refreshWebuiPids: every survivor's side file read in a row, in that same turn). Unit 1 of (g) took that
// read off the loop; the attach alone measured 218 ms at N = 80 on its first try (the law 250): the control lost its margin, so its plant
// puts the release's read back in the scratch tree's server.js too (never this tree); plant(null) puts the green file back
const SERVER = path.join(wt, 'server.js'), GREEN_SERVER = fs.readFileSync(SERVER, 'utf8');
const RELEASE_PID_READ = "function refreshWebuiPids() {\n  webuiPids.clear();\n  for (const [id, s] of activeSessions) {\n    try {\n      const metaPath = path.join(BUFFERS_DIR, id + '.json');\n      const meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));\n      if (meta.childPid) {\n        webuiPids.add(meta.childPid);\n        s._childPid = meta.childPid; s._childIdentity = meta.childStart ? require('./src/proc-identity').identityFromToken(meta.childPid, meta.childStart, meta.childBoot) : null; // its birth (B-5ee1); null = a legacy wrapper's meta\n        for (const p of readChildPids(meta.childPid)) webuiPids.add(p);  // claude forks from the node-pty spawn\n      }\n      if (meta.pid) { webuiPids.add(meta.pid); }\n    } catch {}\n  }\n}";   // stale-pins: kept — the release's refreshWebuiPids, verbatim: the one-pass control's second half
const RELEASE_BACKFILL = fs.readFileSync(path.join(repo, 'scripts', 'fixtures', 'boot-restore-backfill-release.txt'), 'utf8');
const BACKFILL_FROM = '  // Backfill billing identity for sessions restored WITHOUT a recorded\n', BACKFILL_TO = '\n  }), backfillMs);\n';   // r6494: the backfill's end since unit 1 of (g) (its callback awaits the pid pass) — the SAME release text planted in its place
const once = (t, x) => t.split(x).length === 2;
const SCENE_ADD = '{"type":"result","subtype":"success","result":"written in the window"}\n{"type":"system","subtype":"session_state_changed","state":"idle"}\n';
const PLANTS = {
  // THE SCENE (round wed0m8jzl — the loop law re-measured): each survivor's ring REWRITTEN inside the window, at its cap — its head cut,
  // two records appended, written whole (tmp + rename) as the wrapper does — a write PLACED just before each attach in the copy
  // (no load made); the catch-up then reads the whole ring and finds the read's end in it. The placed write's own cost is in the
  // batch it measures (an upper bound)
  'rewritten-ring': (t) => { const at = '    const cu = catchUpOf(session._restoreBuf);'; if (!once(t, at)) return null;
    return t.replace(at, `    try { const f = session._restoreBuf && session._restoreBuf.file; if (f) { const fsx = require('fs'); const old = fsx.readFileSync(f); const add = Buffer.from(${S(SCENE_ADD)}); fsx.writeFileSync(f + '.scene', Buffer.concat([old.subarray(Math.min(old.length, add.length + 4096)), add])); fsx.renameSync(f + '.scene', f); } } catch { }   // CD4B SCENE: the placed write\n` + at); },
  'one-pass-attach': (t) => (once(t, 'const ATTACH_BATCH = 8,') ? t.replace('const ATTACH_BATCH = 8,', 'const ATTACH_BATCH = Infinity,') : null),
  'forking-backfill': (t) => { if (!once(t, BACKFILL_FROM)) return null; const i = t.indexOf(BACKFILL_FROM), j = t.indexOf(BACKFILL_TO, i); return j < 0 ? null : t.slice(0, i) + RELEASE_BACKFILL + t.slice(j + BACKFILL_TO.length); },
};
// what names each plant's hold in the boot trace: the one-pass attach runs in the restore's own turn (the listen step's
// 'restore' turn since the round's follow; the attaches' localAttach); the forking backfill's callback is the planted code in
// the restore file
const PLANT_NAMES = {
  'one-pass-attach': { re: /^restore(?: · |$)|session-stdout\.js/, what: 'the restore\'s turn of the listen step (the attaches\' localAttach)' },
  'forking-backfill': { re: null, what: 'the planted backfill\'s own lines in the restore file' },   // its line range is set at the plant (below)
};
const plant = (name) => {
  const t = name ? PLANTS[name](GREEN_RESTORE) : GREEN_RESTORE; if (t == null) return false;
  if (name === 'forking-backfill') {   // the planted block's lines in the copy: a hold is the plant's only if the sampler stood IN them
    const lo = t.slice(0, t.indexOf(BACKFILL_FROM)).split('\n').length, hi = lo + RELEASE_BACKFILL.split('\n').length;
    PLANT_NAMES[name].re = { test: (x) => [...String(x).matchAll(/boot-restore\.js:(\d+)/g)].some((m) => Number(m[1]) >= lo && Number(m[1]) <= hi) };
    PLANT_NAMES[name].what = `the planted backfill's own lines (boot-restore.js:${lo}–${hi} of the copy)`;
  }
  let srv = GREEN_SERVER;
  if (name === 'one-pass-attach') {   // r6494: the release's pid read in the same turn (server.js) — a plant whose anchor is gone is red by name
    const at = 'function refreshWebuiPids() { return webuiPidsPass.refresh(); }';
    if (!once(GREEN_SERVER, at)) return false;
    srv = GREEN_SERVER.replace(at, RELEASE_PID_READ);
  }
  fs.writeFileSync(SERVER, srv);
  fs.writeFileSync(RESTORE, t); return true;
};

// ── ② DEAD — the pod rebuild ──
async function deadShape(tag, { red = null } = {}) {
  const label = red ? `RED ${red} (${tag})` : tag;
  console.log(`② ${label} — the pod rebuild: the hub and every process it started killed; the boot, then «Resume all» (${PAGES} page${PAGES > 1 ? 's' : ''}, one create in flight each)`);
  // r7620 (6): the hard signal through the helper is GRACED since unit B (SIGTERM first, up to 2 s, then the hard end) — the pod
  // rebuild this scene stands for sends SIGTERM first too: the hub, dtach, the wrappers and the device daemon run their shutdown
  // handlers before the restore under test (a TRUE crash would ask the helper for graceMs: 0)
  const n = await stopHub('SIGKILL');
  liveIds.clear();   // every one of them died with its processes
  console.log(`  ended ${n} processes (the hub and every process carrying its HOME: dtach, wrappers, the stand-ins, the device daemon — the helper, by identity)`);
  startAux(tag); await auxUp(tag);
  const tBoot = Date.now(); boot(tag, true);
  const b = await ready();
  const tReady = Date.now();
  check(`${label}: the measured boot answers ready`, !!b);
  // the press: each page resumes its share, one create in flight, the next when the previous one's create has ENDED
  const shares = Array.from({ length: PAGES }, (_, p) => convs.filter((v) => v.i % PAGES === p));
  const ends = [], attaches = [];
  const pages = await Promise.all(shares.map(() => socket()));
  await Promise.all(shares.map(async (share, p) => {
    for (const [k, v] of share.entries()) {
      if (left() < 150000 || hubDied) break;
      const t = Date.now(); const m = await pages[p].create(resumeFrame(v, `r${p}-${v.i}`, k > 0), Math.min(180000, Math.max(10000, left() - 60000)));
      ends.push({ i: v.i, ms: Date.now() - t, type: m.type, code: m.code });
      if (m.type === 'created') { liveIds.add(m.sessionId); madeAt.set(m.sessionId, { at: Date.now(), place: `resumed #${v.i}` }); live.set(v.sid, m.sessionId); const ta = Date.now(); attaches.push(pages[p].attach(m.sessionId).then((a) => ({ i: v.i, ms: Date.now() - ta, type: a.type, at: Date.now() }))); }
    }
  }));
  const tLastCreate = Date.now();
  const att = await Promise.race([Promise.all(attaches), sleep(Math.max(30000, Math.min(360000, left() - 120000))).then(() => null)]);
  const tLastAttach = Date.now();
  const created = ends.filter((e) => e.type === 'created').length;
  const slow = [...ends].sort((a, b2) => b2.ms - a.ms).slice(0, 3);
  console.log(`  ready ${((tReady - tBoot) / 1000).toFixed(1)} s after the spawn; ${created} of ${N} created in ${((tLastCreate - tReady) / 1000).toFixed(1)} s (create ends: median ${ends.map((e) => e.ms).sort((a, b2) => a - b2)[Math.floor(ends.length / 2)]} ms, slowest ${slow.map((e) => `#${e.i} ${e.ms} ms ${e.type}`).join(', ')}); ${att ? att.length + ' attaches answered' : 'attaches NOT all answered'} ${((tLastAttach - tLastCreate) / 1000).toFixed(1)} s after the last create`);
  if (att) { const sa = [...att].sort((a, b2) => b2.ms - a.ms).slice(0, 3); console.log(`  slowest attaches: ${sa.map((a) => `#${a.i} (${convs[a.i].mb} MB) ${a.ms} ms ${a.type}`).join(', ')}`); }
  check(`${label}: all ${N} resumed (created) through the paced road`, created === N, ends.filter((e) => e.type !== 'created').slice(0, 3));
  await asksAnswered(tag, Date.now());
  await stopAux();
  await report(tag, tBoot, tLastAttach, `the spawn → ready → ${created} paced resumes → their attaches`, { label, judge: red ? 'red' : 'law' });
  for (const p of pages) p.ws.close();
}

// ── CLEARED: conversations that went on with another one while no hub ran (a person's /clear, typed in a program that lives on). Each step of a
// window writes the whole of the person's settings, and the steps of all windows are due a second behind the last line that was heard.
//   «cleared-some», JUDGED: every eighth conversation, ten of the eighty, twice each. WHY TEN: a hub is away for seconds to some minutes, and a
//     clear is typed by hand; twenty of them in that while is meant to be well past what one person does (an estimate: no stop was counted).
//   «cleared-all», every one of the eighty twice: its hold and its sign-in page are PRINTED AND NOT JUDGED. It is OWED, in 2027.1.2 (row
//     B-5418): on 2027-01-01 it held the hub for 370 ms once, past the law's 250. The cure is written: each window takes its steps in its turn,
//     one window a turn of the loop («Behind a start each window takes its steps to another conversation in its turn»); with it this scene is
//     judged like the other. That every window holds its last conversation in the end is judged here too ──
const CLEARED_ONE_IN = 8;
async function clearedScenes() {
  for (const scene of ['cleared-some', 'cleared-all']) {
    if (hubDied || left() <= 240000) { if (scene === 'cleared-some') check(`${scene} skipped (${Math.round(left() / 1000)} s left${hubDied ? ', the hub died' : ''})`, false); else console.log(`  ${scene}: not run (${Math.round(left() / 1000)} s left)`); continue; }
    await surviveShape(scene, { scene });
  }
}

// ── ③ SURVIVE — a hub restart where dtach lives ──
async function surviveShape(tag, { red = null, scene = null } = {}) {
  const cleared = scene === 'cleared-some' || scene === 'cleared-all';
  const label = red ? `RED ${red} (${tag})` : scene ? `SCENE ${scene} (${tag})` : tag;
  console.log(`③ ${label} — a hub restart where dtach lives: every buffer full, the boot re-attaches them all; the page returns ${PAGE === 'held' ? 'once the restore\'s last effect landed (W1 = the restore alone)' : 'at ready (the field\'s order)'}`);
  check(`${label}: the live conversations to restore: ${liveIds.size}`, liveIds.size > 0);
  // r6806 / r6813: THE SCENE's PREMISE, THE SUITE's OWN WITNESS TAKEN BEFORE THE HUB GOES DOWN — each live conversation's wrapper by its
  // side file's pid and the birth it recorded (pidStart), against /proc now. A conversation LEAVES the scene only when its own process
  // is gone by that witness (a small runner can lose one: a hosted proof's red-attach scene restored 183 of 184); what the restore's
  // probe says after the restart is the thing under test and excuses nothing. THE FLOOR: the count the law needs — the red-attach
  // scene's, the size at which the release's one pass would hold the loop past the bound (⌈${HOLD_LAW_MS} ÷ ${RED_ATTACH_MS_A_CONV}⌉
  // conversations); every other scene's, the scene as asked. Beneath it the leg is RED by its own name, «the scene did not form»,
  // and nothing of the scene is judged over too few
  const asked = liveIds.size;
  const seenW = [...liveIds].map((id) => { const sc = readJson(path.join(BUF, id + '.json')); const pid = sc && Number(sc.pid) > 1 ? Number(sc.pid) : null, born = sc && typeof sc.pidStart === 'string' ? sc.pidStart : null; return { id, pid, born }; });
  const witness = new Map(seenW.map((w) => [w.id, w])); lastWitness = witness;   // r7457 (2): kept for the restore's own facts below (the witness itself is never moved)
  const goneW = seenW.filter((w) => w.pid && w.born && birthNow(w.pid) !== w.born);
  for (const w of goneW) { liveIds.delete(w.id); leftScene.add(w.id); }
  // r7457 (2): A SIDE FILE THE WITNESS CANNOT JUDGE (none, unparsable, no pid or no birth) IS UNWITNESSED — never counted alive: each
  // one is named, ended by the hub's own kill while this hub is up (its wrapper files gone, as endLive ends an extra) and it leaves the
  // scene by name, so the restore never holds a conversation the scene does not count
  const unW = seenW.filter((w) => !(w.pid && w.born));
  if (unW.length) {
    const c = await socket();
    const tSent = Date.now();   // r8911: a miss is said against the kill frames
    for (const w of unW) { try { c.ws.send(JSON.stringify({ type: 'kill', sessionId: w.id })); } catch { } liveIds.delete(w.id); leftScene.add(w.id); }
    const outW = await until(() => unW.every((w) => c.killed.has(w.id) && !fs.existsSync(path.join(BUF, w.id + '.buf'))), 30000, 250);
    c.ws.close();
    check(`${label}: ${unW.length} UNWITNESSED (a side file the witness cannot judge) left the scene by the hub's own kill, each one's wrapper files gone: ${unW.slice(0, 5).map((w) => `${w.id} (${w.pid ? `pid ${w.pid}` : 'no pid'}, ${w.born ? `born ${w.born}` : 'no birth'}; ${(madeAt.get(w.id) || {}).place || 'its making not recorded'}; its kill ${c.killed.has(w.id) ? (c.killed.get(w.id).ok ? 'answered' : `answered NOT ok (${c.killed.get(w.id).reason})`) : 'NOT answered'}${outW ? '' : `; ${missWords({ id: w.id, k: c.killed.get(w.id) || null, tSent })}`})`).join(', ')}${unW.length > 5 ? `, +${unW.length - 5}` : ''}`, !!outW);
  }
  // r7457 (2): each witnessed conversation's socket name, from its record before the hub goes down (said for one the restore did not register)
  const sockOf = new Map(); try { for (const f of fs.readdirSync(META)) { if (!f.endsWith('.json')) continue; const m = readJson(path.join(META, f)); if (m && m.webuiSessionId && liveIds.has(m.webuiSessionId)) sockOf.set(m.webuiSessionId, f.slice(0, -5)); } } catch { }
  const floor = red === 'one-pass-attach' ? Math.ceil(HOLD_LAW_MS / RED_ATTACH_MS_A_CONV) : asked, formed = liveIds.size >= floor;
  const goneWords = goneW.length ? `; ${goneW.length} gone (${goneW.slice(0, 3).map((w) => `${w.id}: pid ${w.pid}, born ${w.born}, ${birthNow(w.pid) || 'no process'} now`).join('; ')})` : '';
  check(formed ? `${label}: THE SCENE FORMED — ${liveIds.size} of ${asked} conversations alive before the restart (the suite's own witness: each one's process by number and start${goneWords}), its floor ${floor}`
    : `${label}: THE SCENE DID NOT FORM — ${liveIds.size} of ${asked} conversations alive before the restart (the suite's own witness${goneWords}), under its floor ${floor}: nothing of it is judged`, formed);
  const tKill = Date.now();   // r7457 (2): each conversation's age at the kill is said against it
  await stopHub('SIGKILL', { hubOnly: true });   // r7620 (6): graced (SIGTERM first) — the hub's own shutdown runs before the restart
  // every LIVE conversation's buffer filled to the chat wrapper's ring (500 KB) — FOR EVERY RESTART, once the hub has stopped: a
  // page's re-attach makes the wrapper rewrite its buffer from its own memory (the queue's resync), so a buffer planted once is
  // gone by the next restart. Stream-json turns, each init with its billing source and each turn with its result line; written
  // once nothing writes them (the stand-in says nothing until it is asked), so the file stays as written across the restart
  // <id>.buf for EVERY live id: a wrapper the page never attached wrote none yet, and the restore reads that name whether the
  // wrapper made it or not
  // box row 127 (主开发 r1487's re-run): THE WRAPPER'S OWN REWRITE, LEFT TO LAND FIRST. Since the wrapper's hold, a restore's fence rides
  // each wrapper's ring FENCE_KEEP_MS (10 s) and LEAVES it by a whole rewrite of the file — a buffer planted before that rewrite is
  // overwritten by it (the red-attach scene began within 10 s of the ring scene's attaches: its registration read the wrappers' own
  // small rings, 0 of 80 billing sources). So the plant waits until no live buffer holds a fence (each keep ended, its rewrite
  // landed) — bounded, the ones still fenced named
  const fenced = () => [...liveIds].filter((id) => { try { return fs.readFileSync(path.join(BUF, id + '.buf'), 'latin1').includes('"type":"_fence"'); } catch { return false; } });
  { const tF = Date.now(); let still = fenced(); while (still.length && Date.now() - tF < 30000) { await sleep(250); still = fenced(); }
    check(`${label}: every survivor's fence left its ring before the plant (its own rewrite landed${still.length ? ` — ${still.length} STILL FENCED after 30 s: ${still.slice(0, 3).join(', ')}` : `, ${((Date.now() - tF) / 1000).toFixed(1)} s`})`, !still.length); }
  check(`${label}: the live buffers settled (each size read the same twice)`, await settled(liveIds));
  fs.mkdirSync(BUF, { recursive: true });
  const bufs = [...liveIds].map((id) => id + '.buf');
  // each line with its own uuid, as the program writes them: a «running» or an «idle» that is the same to the letter as the turn's before would be taken, by its digest, for the one that was heard (src/heard-marks.js placeIn: the last line of the file, and nothing behind it)
  const one = (o) => S({ ...o, uuid: crypto.randomUUID() });
  const turn = (sid) => [
    one({ type: 'system', subtype: 'session_state_changed', state: 'running', session_id: sid }),
    one({ type: 'system', subtype: 'init', session_id: sid, cwd: CWDS[0], model: 'claude-sonnet-4-5', tools: ['Read', 'Edit', 'Bash'], apiKeySource: 'none' }),
    one({ type: 'assistant', message: { id: 'msg_' + hex(24), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'tool_use', id: 'toolu_' + hex(24), name: 'Read', input: { file_path: '/src/a.js' } }], usage: { input_tokens: 9, output_tokens: 80 } }, session_id: sid }),
    one({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_' + hex(24), content: words(5000) }] }, session_id: sid }),
    one({ type: 'assistant', message: { id: 'msg_' + hex(24), role: 'assistant', model: 'claude-sonnet-4-5', content: [{ type: 'text', text: words(1200) }], usage: { input_tokens: 9, output_tokens: 300 } }, session_id: sid }),
    one({ type: 'result', subtype: 'success', is_error: false, duration_ms: 8000 + Math.floor(Math.random() * 9000), num_turns: 2, result: words(400), session_id: sid, total_cost_usd: 0.05 + Math.random() / 10, usage: { input_tokens: 18, cache_read_input_tokens: 90000, output_tokens: 380 }, modelUsage: { 'claude-sonnet-4-5': { inputTokens: 18, outputTokens: 380, costUSD: 0.07 } } }),
    one({ type: 'system', subtype: 'session_state_changed', state: 'idle', session_id: sid }),
  ].join('\n') + '\n';
  // WHAT IS WRITTEN IS HEARD by the hub that comes (row B-5418), no longer only drawn: so each file is ITS OWN conversation's. Till
  // 2027-01-01 each turn named a conversation of its own, some sixty clears of one window in a few minutes: nobody heard the lines then,
  // and nobody works like that. The law's lines are the same. The scenes beside it (`cleared-some`, `cleared-all`) have the clears a person makes: two in
  // a file, a third and two thirds of the way, each with the program's own line of it
  let filled = 0; const ends = new Map(), holds = new Map(), convs2 = convOf();
  for (const [k, f] of bufs.entries()) {
    const id = f.slice(0, -4), own = convs2.get(id) || crypto.randomUUID(), then = scene === 'cleared-all' || (scene === 'cleared-some' && k % CLEARED_ONE_IN === 0) ? [crypto.randomUUID(), crypto.randomUUID()] : []; let s = '', sid = own;
    while (s.length < 490000) {
      if (then.length && s.length > 490000 * (3 - then.length) / 3) { const next = then.shift(); s += S({ type: 'conversation_reset', session_id: sid, new_conversation_id: next, trigger: 'clear', uuid: crypto.randomUUID(), timestamp: new Date(Date.now() - 600e3).toISOString() }) + '\n'; sid = next; }
      s += turn(sid);
    }
    fs.writeFileSync(path.join(BUF, f), s); filled += s.length; holds.set(id, sid); const ear = HEARD.createEar(); ear.take(scene === 'rewritten-ring' ? s + SCENE_ADD : s); ends.set(id, ear.mark().end);
  }
  console.log(`  ${bufs.length} buffers filled: ${(filled / 1e6).toFixed(1)} MB`);
  console.log(`  ${unbill()} meta(s) without their billing source (the restart's backfill reads each survivor's again)`);
  // THE RELEASE'S BACKFILL HAS WORK ONLY WHERE NOBODY HEARS THE FILES: a turn's first line names its billing source, and a start that hears it knows it before that backfill's three seconds are over. So its scene is the first start behind a release that kept no places (src/server/heard-marks.js): what was said is drawn and not heard
  if (red === 'forking-backfill') fs.rmSync(path.join(wt, 'data', 'heard-marks.json'), { force: true });
  // r7464 (3): THE SECOND LOOK, right before the new hub starts (after the stop and the fill, NEVER after the boot) — what the restore
  // will list: each conversation's socket file in data/sockets, its dtach master holding it (its wrapper's PARENT, whose command line
  // names that socket — the master boot-restore's own retire names) and its wrapper by number and start (the side file judged again).
  // One that fails any of the three LEAVES THE SCENE BY NAME, as the scene's own loss, said with what it showed; one whole here that
  // the restore does not register stays RED (every leg below counts the scene that is left)
  const SOCKS = path.join(wt, 'data', 'sockets');
  const look2 = [...liveIds].map((id) => {
    const sock = sockOf.get(id) || null, sc = readJson(path.join(BUF, id + '.json'));
    const pid = sc && Number(sc.pid) > 1 ? Number(sc.pid) : null, born = sc && typeof sc.pidStart === 'string' ? sc.pidStart : null;
    const sockThere = !!sock && fs.existsSync(path.join(SOCKS, sock)), wrapperSame = !!(pid && born) && birthNow(pid) === born;
    let master = null;
    // its master: the nearest of the wrapper's ancestors (three at most: a nice or a shell between them) whose command line names this socket
    if (wrapperSame && sock) { let at = pid; for (let up = 0; up < 3 && !master; up++) { try { const st = fs.readFileSync(`/proc/${at}/stat`, 'latin1'); at = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); if (!(at > 1)) break; const argv = fs.readFileSync(`/proc/${at}/cmdline`, 'latin1').split('\0'); if (argv.some((a) => a === path.join(SOCKS, sock) || a.endsWith('/' + sock))) master = at; } catch { break; } } }
    return { id, sock, pid, born, sockThere, wrapperSame, master };
  });
  const lost2 = look2.filter((x) => !(x.sockThere && x.wrapperSame && x.master));
  for (const x of lost2) { liveIds.delete(x.id); leftScene.add(x.id); }
  const formed2 = formed && liveIds.size >= floor;
  const lostWords = (x) => { const mk = madeAt.get(x.id); return `${x.id}${x.sock ? ` (${x.sock})` : ' (no record named it)'}: its socket file ${x.sockThere ? 'there' : 'NOT there'}, its wrapper ${x.pid || 'no pid'} ${!(x.pid && x.born) ? 'not judged' : x.wrapperSame ? 'the same' : `GONE (${birthNow(x.pid) || 'no process'} now)`}, its master ${x.master ? `pid ${x.master}` : 'NOT found'}; ${mk ? `${mk.place}, made ${((tKill - mk.at) / 1000).toFixed(1)} s before the kill` : 'its making not recorded'}`; };
  if (formed) check(`${label}: THE SECOND LOOK, right before the new hub starts — ${liveIds.size} of ${look2.length} conversations whole (its socket file, its dtach master holding it, its wrapper by number and start)${lost2.length ? `; ${lost2.length} LEFT THE SCENE, its own loss: ${lost2.slice(0, 5).map(lostWords).join('; ')}${lost2.length > 5 ? `; +${lost2.length - 5}` : ''}` : ''} — its floor ${floor}`, formed2);
  startAux(tag); await auxUp(tag);
  const tBoot = Date.now(); boot(tag, true);
  const b = await ready();
  check(`${label}: the measured boot answers ready`, !!b);
  const tReady = Date.now();
  // r7457 (2): THE RESTORE's OWN MOMENT, read right after ready (only SAID, for one the restore did not register — the witness above is
  // the premise and is never moved): each witnessed conversation's process by number and start, its record, its socket file
  const atRestore = new Map([...liveIds].map((id) => { const w = witness.get(id) || {}, sock = sockOf.get(id) || null, mf = sock ? path.join(META, sock + '.json') : null;
    return [id, { now: w.pid ? birthNow(w.pid) : null, sock, metaOnDisk: mf ? fs.existsSync(mf) : null, metaReads: mf ? !!readJson(mf) : null, sockThere: sock ? fs.existsSync(path.join(SOCKS, sock)) : null }]; }));
  if (!formed2) { await asksAnswered(tag, Date.now()); await stopAux(); return { notFormed: true, n: liveIds.size }; }   // r6813 (b): a scene that did not form is judged on nothing (its red said above)
  let tW1 = null;
  if (PAGE === 'held') {
    // W1 — THE RESTORE ALONE: the restore (the listen callback's pass and its batches) and its backfill, until the backfill has
    // written back every survivor's billing source — the page held back until then (the hub's [loop-hold] words and the boot
    // trace name what ran in it)
    const all = await until(() => billedN() >= liveIds.size, 60000, 100);
    tW1 = Date.now();
    check(`${label}: the backfill wrote back every survivor's billing source (${billedN()} of ${liveIds.size}, ${((tW1 - tReady) / 1000).toFixed(1)} s after ready) — W1 ends`, !!all);
    if (!all) await saySilentBackfill(tag);   // r1487: W1's end marker never came — what the scene's hub said and holds, printed
    if (!red) {   // …and until each one's file was heard to its end (row B-5418): what follows from that is the restore's too
      const whole = await until(() => heardN(ends) >= liveIds.size, 60000, 100); tW1 = Date.now();
      check(`${label}: what each survivor said while no hub ran was heard to its end (${heardN(ends)} of ${liveIds.size}, ${((tW1 - tReady) / 1000).toFixed(1)} s after ready) — W1 goes on till then`, !!whole);
    }
    if (cleared) {
      const on = () => { const now = convOf(); return [...liveIds].filter((id) => now.get(id) === holds.get(id)).length; }, all2 = await until(() => on() >= liveIds.size, 30000, 100); tW1 = Date.now();
      check(`${label}: every window holds the conversation its program went on with last (${on()} of ${liveIds.size}, ${((tW1 - tReady) / 1000).toFixed(1)} s after ready) — W1 goes on till then`, !!all2);
    }
  }
  const rl = restoreLine(logOf(tag));
  console.log(`  the restore's own line: ${rl ? rl.line : 'NONE'}`);
  await sayUnregistered(tag, { witness, atRestore, tKill, tReady });   // r7457 (2): every one the restore did not register, by its id
  if (scene) {   // a green scene: W1 under the whole law, and the restore says every survivor caught up what was written in the window
    await asksAnswered(tag, Date.now());
    await stopAux();
    const caughtN = (() => { const m = rl && / (\d+) caught up what they wrote since the read/.exec(rl.line + (logOf(tag).match(/\[boot-restore\] \d+ survivor\(s\): [^\n]*/) || [''])[0]); return m ? Number(m[1]) : 0; })();
    if (scene === 'cleared-all') console.log(`  ${label}: the longest batch ${rl ? rl.longest : '?'} ms (printed, not judged)`);
    else if (cleared) check(`${label}: each batch stayed under ${HOLD_LAW_MS} ms (the longest ${rl ? rl.longest : '?'} ms)`, !!rl && rl.n === liveIds.size && rl.longest < HOLD_LAW_MS, rl);
    else check(`${label}: the restore caught up EVERY survivor's rewritten ring (${caughtN} of ${liveIds.size}) and each batch stayed under ${HOLD_LAW_MS} ms (the longest ${rl ? rl.longest : '?'} ms, the placed write's own cost in it)`, !!rl && caughtN === liveIds.size && rl.longest < HOLD_LAW_MS, rl);
    await report(tag, tBoot, tW1 || Date.now(), `W1 — the spawn → ready → the restore, ${cleared ? `each file heard, and both clears of ${[...holds].filter(([id, now]) => now !== convs2.get(id)).length} of them` : 'each ring rewritten in the window and caught up'} (${liveIds.size} survivors)${scene === 'cleared-all' ? ' — PRINTED, NOT JUDGED' : ''}`, { label, judge: scene === 'cleared-all' ? 'none' : 'law' });
    return rl;
  }
  if (red) {
    await asksAnswered(tag, Date.now());
    await stopAux();
    await report(tag, tBoot, tW1 || Date.now(), `W1 — the spawn → ready → the restore and its backfill (${liveIds.size} survivors)`, { label, judge: 'red', plant: PLANT_NAMES[red] });
    return rl;
  }
  check(`${label}: the restore says every survivor, its longest registration turn and each batch under ${HOLD_LAW_MS} ms`, !!rl && rl.n === liveIds.size && rl.regLongest < HOLD_LAW_MS && rl.longest < HOLD_LAW_MS, rl);
  // THE PAGE COMES BACK: an open page reconnects and re-attaches every window at once (the floor slab behind the first,
  // src/lib/view-visibility.js attachSlab) — each one's history rebuilt from its buffer and transcript
  // STAGE B (主开发 r7043, the owner's «step four» — a window not on screen gets no transcript byte): THE PAGE COMES BACK WITH MOST OF
  // ITS WINDOWS NOT ON SCREEN. The D_SHOWN smallest conversations displayed; the next O_OLD hidden by an OLDER page (no caps word — the
  // hub never reads its shown:false: today's road, the in-run control that the meter sees a hidden window's load); every other one
  // hidden by this page (the caps word + shown:false: answered from its output ring alone, «not loaded: not_shown»)
  const mbOf = new Map(convs.filter((c) => live.has(c.sid)).map((c) => [live.get(c.sid), c.mb]));   // live: each conversation's CURRENT server id (the DEAD scene's resume re-points it)
  const unsized = [...liveIds].filter((id) => !mbOf.has(id)).length;
  const bySize = [...liveIds].sort((a, b) => (mbOf.get(a) || 0) - (mbOf.get(b) || 0));
  const D_SHOWN = Math.min(8, bySize.length), O_OLD = Math.min(4, Math.max(0, bySize.length - D_SHOWN));
  const roleOf = new Map(bySize.map((id, k) => [id, k < D_SHOWN ? 'shown' : k < D_SHOWN + O_OLD ? 'old' : 'hidden']));
  const frameOf = (id) => (roleOf.get(id) === 'hidden' ? { caps: ['op-seq', 'history-on-show'], shown: false } : roleOf.get(id) === 'old' ? { caps: ['op-seq'], shown: false } : { caps: ['op-seq', 'history-on-show'] });
  const pg = await socket();
  const tA = Date.now();
  const att = await Promise.race([Promise.all([...liveIds].map((id) => pg.attach(id, frameOf(id)).then((a) => ({ id, ms: Date.now() - tA, type: a.type, cause: a.historyNotLoaded || null })))), sleep(Math.max(30000, Math.min(240000, left() - 90000))).then(() => null)]);
  const tLastAttach = Date.now();
  if (att) { const sa = [...att].sort((x, y) => y.ms - x.ms).slice(0, 3); console.log(`  ${att.length} re-attaches answered in ${((tLastAttach - tA) / 1000).toFixed(1)} s (slowest ${sa.map((a) => `${a.ms} ms ${a.type}`).join(', ')})`); }
  check(`${label}: every survivor re-attached by the returning page (${att ? att.filter((a) => a.type === 'attached').length : 0} of ${liveIds.size})`, !!att && att.every((a) => a.type === 'attached'));
  // the window runs past the restore's own timers (the capture at +2 s, the keeper re-adopt at +8 s, the re-probe ladder's first at
  // +10 s): a measured span, not a wait for an effect
  await sleep(Math.max(0, tReady + 25000 - Date.now()));
  pg.ws.close();
  const tEnd = Date.now();
  await asksAnswered(tag, tEnd);
  {   // STAGE B: the answers' causes, and the transcript the hub parsed over the page's return (its own ledger: srv-jsonl-parse-bytes,
      // stamped at every parse — in the transcript worker or on the loop — and flushed by the ledger's own door before it is read)
    const mbSum = (role) => bySize.filter((id) => roleOf.get(id) === role).reduce((n, id) => n + (mbOf.get(id) || 0), 0);
    const hid = (att || []).filter((a) => roleOf.get(a.id) === 'hidden'), seen = (att || []).filter((a) => roleOf.get(a.id) !== 'hidden');
    check(`${label}: STAGE B — every window this page holds off-screen (${hid.length}) was answered «not loaded: not_shown» from its ring; every displayed one and every older page's hidden one (${seen.length}) with its history (${seen.filter((a) => a.cause).length} with a cause)`,
      hid.length > 0 && hid.every((a) => a.type === 'attached' && a.cause === 'not_shown') && seen.length === D_SHOWN + O_OLD && seen.every((a) => a.type === 'attached' && !a.cause), S(hid.filter((a) => a.cause !== 'not_shown').slice(0, 3)));
    await getJson('/api/telemetry/summary?days=1');   // r7927: the ledger read after ITS OWN FLUSH (the Diagnostics summary door flushes it before it reads), never after a sleep
    let parsed = 0, n = 0;
    try { const dir = path.join(wt, 'data', 'telemetry'); for (const f of fs.readdirSync(dir)) if (/^events-.*\.ndjson$/.test(f)) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { if (!l) continue; try { const r = JSON.parse(l); if (r.name === 'srv-jsonl-parse-bytes' && r.ts >= tA && r.ts <= tEnd + 2500) { parsed += Number(r.value) || 0; n++; } } catch { } } } catch { }
    const MBx = (b) => (b / 1e6).toFixed(1) + ' MB', shownB = (mbSum('shown') + mbSum('old')) * 1e6, oldB = mbSum('old') * 1e6;
    const words = `${unsized ? `(${unsized} of the live conversations had no size known — the premise did not hold) ` : ''}the hub parsed ${MBx(parsed)} of transcript in ${n} parses over the page's return — the ${D_SHOWN} displayed and ${O_OLD} older-page windows hold ${MBx(shownB)}, the ${hid.length} hidden ones ${MBx(mbSum('hidden') * 1e6)}`;
    if (PAGE === 'held') check(`${label}: STAGE B — ${words}: no more than the displayed and older-page ones' own (× 1.25 + 4 MB), and more than the displayed ones' alone (the older page's hidden loads were seen by the meter: ≥ half of their ${MBx(oldB)})`,
      unsized === 0 && shownB > 0 && parsed <= shownB * 1.25 + 4e6 && parsed >= mbSum('shown') * 1e6 + oldB * 0.5);
    else console.log(`  STAGE B (printed — the page returned at ready, the restore's own reads in the window): ${words}`);
  }
  const restoredN = (logOf(tag).match(/✓ Reconnected: /g) || []).length;   // boot-restore.js says one line a survivor
  console.log(`  the hub reconnected ${restoredN} of ${liveIds.size}`);
  check(`${label}: the hub REGISTERED every survivor (its «✓ Reconnected» line, said at registration: ${restoredN} of ${liveIds.size}) — the attaches' end is the restore's own line, above`, restoredN === liveIds.size);
  await stopAux();
  if (PAGE === 'held') {
    await report(tag, tBoot, tW1, `W1 — the spawn → ready → the restore and its backfill (${liveIds.size} survivors), the page held`, { label: `${label} W1` });
    // W2 — the page's re-attaches: REPORTED, NOT JUDGED in this unit — hold 3 (the claude transcript warm's one-shot reply,
    // deserialized on the main thread) is unit 2 of this row, then the search index's live flush (hold 4) and the collections
    // (hold 5): each judged here when its unit lands
    await report(tag, tA, tEnd, `W2 — the page's ${liveIds.size} re-attaches → ready + 25 s (reported; judged from unit 2 on)`, { label: `${label} W2`, judge: 'none', fromFirst: false });
  } else await report(tag, tBoot, tEnd, `the spawn → ready (${liveIds.size} survivors restored) → the page's ${liveIds.size} re-attaches → ready + 25 s`, { label });
  return rl;
}

if (SHAPES.includes('dead') && (left() <= 420000 || hubDied)) check(`DEAD skipped (${Math.round(left() / 1000)} s left${hubDied ? ', the hub died' : ''})`, false);
else if (SHAPES.includes('dead')) await deadShape('dead');
if (SHAPES.includes('survive') && (left() <= 240000 || hubDied)) check(`SURVIVE skipped (${Math.round(left() / 1000)} s left${hubDied ? ', the hub died' : ''})`, false);
else if (SHAPES.includes('survive')) { await surviveShape('survive'); if (PAGE === 'held') await clearedScenes(); }
console.log(`  memory: ${memGiB().toFixed(1)} GiB available now (${memAvailGiB.toFixed(1)} at the start; this measure asks ${NEED_GIB.toFixed(1)})`);

// ── ④ THE RED CONTROLS (the pin's; CD4B_PAGE=held): the release's one synchronous pass planted back, each run judged on its window
// alone — the law must BREAK there. Each control differs from the green run above by its plant only ──
if (REDS && SHAPES.includes('survive') && !hubDied && left() > 260000) {
  check('SCENE rewritten-ring: planted (a placed write before each attach in the copy)', plant('rewritten-ring'));
  await surviveShape('ring', { scene: 'rewritten-ring' });
  // r6550: the red-attach scene ALONE at N_RED — its extra conversations made live now (the same road as the setup's: a resume on
  // the stand-in; each buffer is filled to the ring by the scene like every survivor's), ended right after it: the next scenes keep N
  const addLive = async (k) => {
    if (k <= 0) return [];
    const need = k * 0.05 + 1;   // NEED_GIB's own rate a conversation, and one GiB of room
    if (memGiB() < need) { check(`RED one-pass-attach: its scene formed at N = ${N_RED} — ${memGiB().toFixed(1)} GiB available, under the ${need.toFixed(1)} GiB its ${k} extra conversations need`, false); return null; }
    const c = await socket(), out = [], t = Date.now();
    for (let j = 0; j < k; j++) {
      if (hubDied) break;
      const i = N + j, cwd = CWDS[i % CWDS.length], sid = crypto.randomUUID(), dir = path.join(HOME, '.claude', 'projects', cwdDir(cwd));
      fs.mkdirSync(dir, { recursive: true });
      writeTranscript(path.join(dir, sid + '.jsonl'), sid, cwd, 0.5e6);
      const m = await c.create(resumeFrame({ i, sid, cwd, mb: 0.5, name: `extra ${j + 1}` }, 'extra-' + i), 120000);
      if (m.type === 'created') { liveIds.add(m.sessionId); out.push(m.sessionId); madeAt.set(m.sessionId, { at: Date.now(), place: `extra ${j + 1} of ${k}` }); }
    }
    c.ws.close();
    check(`RED one-pass-attach: its scene made large enough — ${out.length} of ${k} extra conversations live (N = ${liveIds.size}, the green scenes' ${N}; ${RED_ATTACH_MS_A_CONV} ms a conversation × ${N_RED} ≥ 2 × ${HOLD_LAW_MS} ms), ${((Date.now() - t) / 1000).toFixed(1)} s`, out.length === k);
    return out;
  };
  const endLive = async (ids) => {
    if (!ids || !ids.length) return;
    const c = await socket();
    const alive = ids.filter((id) => !leftScene.has(id)), left = ids.filter((id) => leftScene.has(id));   // r6806 / r6813 (a): one whose process the suite saw gone before the restart is not the hub's to end
    const tSent = Date.now();
    for (const id of alive) { try { c.ws.send(JSON.stringify({ type: 'kill', sessionId: id })); } catch { } liveIds.delete(id); }
    for (const id of left) for (const ext of ['.buf', '.json', '.receipts']) { try { fs.rmSync(path.join(BUF, id + ext), { force: true }); } catch { } }
    // r7457 (2) mode two, THE BOUND ON THE FACT: the hub removes a killed conversation's .buf and .json IN the kill frame's own handler
    // (src/ws-handler.js: its master signalled, its socket and record removed, removeWrapperFiles, then its «killed» answer). So the wait
    // is for each kill's ANSWER (the handler ran — 30 s, the runner's own pace through the kills), then for the files: 30 s after the frames
    // as before, and never less than 5 s after the last answer. A miss is SAID by id: its answer, its process by the last witness, each file left and its age against the kill frames (one
    // written after the answer is the dying wrapper's own late write, not a removal the hub missed)
    const answered = await until(() => alive.every((id) => c.killed.has(id)), 30000, 100);
    const lastAns = Math.max(tSent, ...alive.map((id) => (c.killed.get(id) || {}).at || 0));
    console.log(`  the hub answered ${alive.filter((id) => c.killed.has(id)).length} of ${alive.length} kills${answered ? `, the last ${((lastAns - tSent) / 1000).toFixed(1)} s after the frames` : ' within 30 s'}`);
    const gone = await until(() => alive.every((id) => !fs.existsSync(path.join(BUF, id + '.buf'))), Math.max(5000, tSent + 30000 - Date.now()), 250);   // the hub's end removes each one's wrapper files
    if (!gone) {
      const still = alive.filter((id) => fs.existsSync(path.join(BUF, id + '.buf')));
      console.log(`  ${still.length} of ${alive.length} killed extra(s) still hold a .buf, each said:`);
      for (const id of still.slice(0, 12)) {
        const k = c.killed.get(id), w = lastWitness.get(id) || {};
        const files = ['buf', 'json', 'receipts'].map((x) => { try { const st = fs.statSync(path.join(BUF, `${id}.${x}`)); return `.${x} written ${((st.mtimeMs - tSent) / 1000).toFixed(1)} s after the frames`; } catch { return null; } }).filter(Boolean);
        console.log(`    ${id}: its kill ${k ? `answered ${k.ok ? 'ok' : `NOT ok (${k.reason})`} at +${((k.at - tSent) / 1000).toFixed(1)} s` : 'NOT answered'}; its process ${w.pid || 'none'} ${w.pid && w.born ? (birthNow(w.pid) === w.born ? 'STILL ALIVE' : 'gone') : 'not judged'}; ${files.join(', ')}`);
      }
      if (still.length > 12) console.log(`    +${still.length - 12}`);
    }
    c.ws.close();
    const greenLeft = [...leftScene].filter((id) => !ids.includes(id)).length;
    check(`RED one-pass-attach: its ${alive.length} extra conversations alive at its restart ended after its scene (each one's wrapper files gone)${left.length ? ` — ${left.length} whose process was gone before it: their files removed by the suite` : ''}; the next scenes restore N = ${liveIds.size}`, !!gone && liveIds.size === N - greenLeft);
  };
  const extras = await addLive(N_RED - liveIds.size);
  check('RED one-pass-attach: planted (the restore\'s ATTACH_BATCH = Infinity + the release\'s pid read in server.js — the release\'s turn whole)', plant('one-pass-attach'));
  const r1 = await surviveShape('red-attach', { red: 'one-pass-attach' });
  if (!(r1 && r1.notFormed)) check('RED one-pass-attach: the restore says it attached every survivor in ONE batch — the release\'s pass', !!r1 && r1.batches === 1 && r1.n === liveIds.size, r1);
  await endLive(extras);
  check('RED forking-backfill: planted (the release\'s backfill, verbatim)', plant('forking-backfill'));
  const r2 = await surviveShape('red-fork', { red: 'forking-backfill' });
  if (!(r2 && r2.notFormed)) check('RED forking-backfill: the restore\'s own registration turns and batches stay under the bound — the break is the backfill\'s', !!r2 && r2.batches > 1 && r2.longest < HOLD_LAW_MS && r2.regLongest < HOLD_LAW_MS, r2);
  plant(null);
} else if (REDS) check(`the red controls skipped (${Math.round(left() / 1000)} s left${hubDied ? ', the hub died' : ''})`, false);
else console.log(`  the red controls: not run (CD4B_PAGE=${PAGE}${process.env.CD4B_REDS === '0' ? ', CD4B_REDS=0' : ''}) — a measure, not the pin`);

await stopHub('SIGTERM');
// r5864: the clock never wrote on the HUB's loop — every measured boot's count (its counter's own file, written off the loop)
{ const counts = fs.readdirSync(OUT).filter((f) => /^clock-.*\.json\.mainwrites$/.test(f) && !/^clock-probe-/.test(f)).map((f) => [f.replace(/^clock-|\.json\.mainwrites$/g, ''), mainWritesOf(path.join(OUT, f.replace(/\.mainwrites$/, '')))]);
  check(`the clock never wrote on the HUB's loop (r5864): ${counts.length} measured boot(s) — ${counts.map(([t, n]) => `${t} ${n}`).join(' · ')}`, counts.length > 0 && counts.every(([, n]) => n === 0), counts); }
console.log(`\nTHE CLOCK, each scene's longest hold and what the boot trace named it${HOSTED ? ' (the hosted runner: printed — the loop-hold law is judged on the box only)' : ''}:${CLOCK.length ? '\n  ' + CLOCK.join('\n  ') : ' none measured'}`);
console.log(`\n${passed} passed, ${failed} failed (${((Date.now() - T_START) / 1000).toFixed(0)} s)`);
process.exit(failed ? 1 : 0);
