#!/usr/bin/env node
// test-ci-gate-hang — a PART of THE RELEASE GATE'S OWN GATE (scripts/test-ci-gate.mjs: its head says what the gate guards and why).
// lane fast-tier-ratchet (2026-10-20) split the one 37 s process into seven ≤ 10 s suites, every section's text unchanged;
// the shared kit is scripts/ci-gate-kit.mjs. This part: §11 a hang leaves a report (scripts/hang-report.mjs).
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { SUITES, EXCLUDED, censusFindings, listSuiteFiles, heavyBlocker, machineGlobalFixtures, defaultLockPath, killedFromOutside, OUTSIDE_SIGNALS, scratchOrphans, judgeScratch, liveScratchPaths, SCRATCH_ROOT_RE, REAP_NAMES, reapReport, reapByHand, scratchRootsOf, ROOT_ENV, argvScratchRoots, PRODUCT_ROOT_RE, FAST_DISQUALIFIERS, FAST_MAX_MS, fastRuleFindings, FAST_SUM_CAP_MS } from './ci.mjs';
import { pathToFileURL } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { GIT_REDIRECTORS, gitEnvFrom } from './git-env.mjs';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, makeRepo, commit, STUB_SLICE, stubGateRepo, writeMarker, report } from './ci-gate-kit.mjs'; // the shared kit (lane fast-tier-ratchet: the gate is seven ≤ 10 s parts)

try {

// ── §11 A HANG LEAVES A REPORT (lane ci-hang-report, 2026-10-15) ─────────
// rel280's mirror: test-cache-bounds hung 300 s twice on the hosted runner and
// the ✗ row was ONE stdout line (`§1 PURE cache-bounds`, load 4.8→0.2). Every
// suite a tier spawns now runs with Node's diagnostic report armed on SIGUSR2;
// at the budget the runner ASKS (≤ 2 s for a complete file in the run's
// fail-log dir), THEN SIGTERMs, and the ✗ row names the file + its digest.
// Planted suites under a 3 s budget, run at once (one wall for all of them):
// an idle hang (a read nobody answers on a unix socket, an interval, a worker
// stuck in Atomics.wait), the same on a Node without --report-exclude-env, a
// main thread blocked synchronously (no report can come), a worker blocked in a
// syscall (the report stops part-way — since r6085 ASKED AT ITS FACT, the worker seen inside its syscall, beside the old
// form under the budget with a stall placed as its red control), and the OLD path (no `hang`) as control.
console.log('\n§11 a hang leaves a report (scripts/hang-report.mjs)');
{
  const HR = await import('./hang-report.mjs');
  const { runSuiteAsync } = await import('./ci.mjs');
  // token SHAPES, built at runtime (GitHub push protection refuses the literals): what a report must never carry
  const SHAPES = [['sk', 'ant'].join('-'), 'xo' + 'xb-', 'vs' + 'st_', 'jb' + 't_'];
  const planted = SHAPES.map((x, i) => x + 'planted' + i + 'Q'.repeat(24)).join(' ');
  const FX = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'hang-report.sample.json'), 'utf-8'));

  // PURE: the name, the flags, the digest over a real report's shape (the fixture: the planted hang below, trimmed)
  ok(HR.hangReportName('abcdef01', 'test-x', 2) === 'abcdef01.test-x.2.hang.json', 'the report is named like the fail log: <sha8>.<suite>.<try>.hang.json');
  const all = new Set(['--report-on-signal', '--report-signal', '--report-directory', '--report-filename', '--report-exclude-env', '--report-exclude-network']);
  const a1 = HR.hangReportArgv({ dir: '/d', filename: 'f.json', flags: all });
  ok(a1.armed && a1.envExcluded && a1.argv.join(' ') === '--report-on-signal --report-signal=SIGUSR2 --report-directory=/d --report-filename=f.json --report-exclude-env --report-exclude-network',
    `armed: ${a1.argv.join(' ')}`);
  const a20 = HR.hangReportArgv({ dir: '/d', filename: 'f.json', flags: new Set([...all].filter((f) => f !== '--report-exclude-env')) });
  ok(a20.armed && !a20.envExcluded && !a20.argv.includes('--report-exclude-env'), 'a Node without --report-exclude-env (< 22.13: the README floor is 18) is still armed — the tier strips the env from the file instead');
  ok(!HR.hangReportArgv({ dir: '/d', filename: 'f.json', flags: new Set() }).armed && !HR.hangReportArgv({ filename: 'f.json', flags: all }).armed, 'no --report-on-signal (or no dir) ⇒ not armed, no flags: the old kill');
  const own = HR.hangReportArgv({ dir: '/d', filename: 'f.json' });
  ok(own.armed, `this Node (${process.version}) arms it from its own flag list${own.envExcluded ? ', env left out by the flag' : ', env stripped after the fact'}`);
  const dg = HR.hangDigest(FX, { root: '/ROOT' });
  ok(dg.length <= HR.HANG_MAX_LINES && dg.some((l) => /JS main: idle at the signal/.test(l)), `the fixture's digest: the main thread idle at the signal (a signal-asked report has no main JS stack when the loop waits) — ${dg.length} lines`);
  ok(dg.some((l) => /JS worker \d+: at waitForever · scripts\/test-planted-hang\.mjs:\d+$/.test(l)) && dg.some((l) => /^\s*\[hang\]\s+at stuckFold · scripts\/test-planted-hang\.mjs:\d+/.test(l)),
    'a stuck worker\'s frames, top first, as fn · file:line under the run root');
  ok(dg.some((l) => /handles holding the loop: .*timer ×1.*pipe ×\d/.test(l) && /workers ×1/.test(l)) && dg.some((l) => /cpu user \d+\.\d\d s · sys \d+\.\d\d s · maxRSS \d+ MB/.test(l)),
    'the handles holding the loop (timer, pipe, the worker) and the resource usage');
  ok(dg.some((l) => /pipe ×\d \([^)]*→ scripts\/test-planted-hang\.sock/.test(l)), 'a unix-socket pipe names its peer (under the run root)');
  console.log(dg.map((l) => '      ' + l).join('\n'));
  // the line budget: 20 frames and a crowd of handles still make ≤ 12 lines, ≤ 8 frames, node:internal dropped
  const many = { javascriptStack: { stack: [...Array.from({ length: 20 }, (_, i) => `at f${i} (/ROOT/src/x.js:${i + 1}:2)`), 'at runMain (node:internal/modules/run_main:1:1)'] },
    libuv: Array.from({ length: 30 }, (_, i) => ({ type: i % 2 ? 'tcp' : 'pipe', is_active: true, is_referenced: true, fd: i, localEndpoint: i % 2 ? { ip4: '192.0.2.1', port: 4000 + i } : null, remoteEndpoint: i % 2 ? { ip4: '192.0.2.2', port: 5000 + i } : null })),
    resourceUsage: { userCpuSeconds: 1.5, kernelCpuSeconds: 0.25, maxRss: 104857600 }, workers: [] };
  const dm = HR.hangDigest(many, { root: '/ROOT', snapshot: { threads: [{ main: true, comm: 'MainThread', state: 'R', wchan: '0' }], children: [{ pid: 7, comm: 'sleep', state: 'S', wchan: 'hrtimer_nanosleep' }] } });
  const frameLines = dm.filter((l) => /\bat f\d+ · src\/x\.js:\d+/.test(l));
  ok(dm.length <= 12 && frameLines.length === 8 && /JS main: at f0 · src\/x\.js:1$/.test(frameLines[0]) && !dm.some((l) => /node:internal\/modules/.test(l)),
    `the line budget: ${dm.length} lines, ${frameLines.length} frames (top first), node:internal frames left out`);
  ok(dm.some((l) => /tcp ×15 \(192\.0\.2\.1:4001 → 192\.0\.2\.2:5001, .*\+12\)/.test(l)) && dm.some((l) => /threads at the deadline: main R/.test(l)) && dm.some((l) => /children: 7 sleep S hrtimer_nanosleep/.test(l)),
    'a socket names its peer (3 shown, the rest counted); /proc\'s threads + children ride along');
  ok(HR.threadsLine({ threads: [{ main: true, comm: 'MainThread', state: 'S', wchan: 'ep_poll' }, { comm: 'V8Worker', state: 'S', wchan: 'futex_do_wait' }, { comm: 'V8Worker', state: 'S', wchan: 'futex_do_wait' }, { comm: 'WorkerThread', state: 'S', wchan: 'wait_for_partner' }] })
    === 'main S ep_poll · WorkerThread S wait_for_partner — +2 idle helpers', 'threadsLine: the main thread first, V8\'s idle helpers counted not listed');
  // a PARTIAL file (the writer stopped for a worker that never answered): whole sections kept, the handles before the cut too
  const text = JSON.stringify(FX, null, 2) + '\n', inUv = text.indexOf('"type": "pipe"');
  const pp = HR.parseReport(text.slice(0, inUv + 20));
  ok(pp.partial && pp.cutIn === 'libuv' && pp.report && pp.report.resourceUsage && Array.isArray(pp.report.libuv) && pp.report.libuv.length >= 1 && pp.report.libuv.length < FX.libuv.length,
    `a report cut inside "libuv" keeps the sections before it and ${pp.report && pp.report.libuv ? pp.report.libuv.length : 0} whole handles of ${FX.libuv.length}`);
  ok(/report PARTIAL \(\d+ bytes, cut in "libuv"\)/.test(HR.hangDigest(text.slice(0, inUv + 20), { bytes: inUv + 20 })[0]), 'the digest says PARTIAL, how much, and where it stopped');
  ok(HR.parseReport(text.slice(0, 40)).report === null && /no report to read/.test(HR.hangDigest(text.slice(0, 40))[0]), 'a file cut inside its header is no report — said so, never a crash');
  // the env: stripped from a whole report, cut off a partial one
  const withEnv = JSON.stringify({ ...FX, workers: FX.workers.map((w) => ({ ...w, environmentVariables: { VS_PLANTED_TOKENS: planted } })), environmentVariables: { VS_PLANTED_TOKENS: planted } }, null, 2);
  ok(!HR.withoutEnv(withEnv).includes('environmentVariables') && !HR.withoutEnv(withEnv).includes(SHAPES[0]) && JSON.parse(HR.withoutEnv(withEnv)).libuv.length === FX.libuv.length && JSON.parse(HR.withoutEnv(withEnv)).workers.length === FX.workers.length,
    'withoutEnv: a whole report loses environmentVariables — its own AND each worker sub-report\'s copy — and nothing else');
  ok(!HR.withoutEnv(withEnv.slice(0, withEnv.length - 10)).includes(SHAPES[0]), 'withoutEnv: a text that does not parse is cut before the key');

  // REAL: five planted suites under a 3 s budget and two asked at their fact, at once
  const root = mktmp('hang'), hangDir = path.join(root, 'fail-logs'), sha = 'abcdef0123456789';
  fs.mkdirSync(path.join(root, 'scripts'), { recursive: true });
  const IDLE = (name) => `import { Worker, isMainThread } from 'node:worker_threads';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
function waitForever() { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0); }
function stuckFold() { waitForever(); }
if (!isMainThread) stuckFold();
else {
  process.env.VS_PLANTED_TOKENS = ${JSON.stringify(planted)};
  const sock = path.join(path.dirname(fileURLToPath(import.meta.url)), ${JSON.stringify(name + '.sock')});
  try { fs.unlinkSync(sock); } catch { }
  net.createServer((c) => c.on('data', () => {})).listen(sock, () => { net.connect(sock).on('data', () => {}); });
  setInterval(() => {}, 1000);
  new Worker(new URL(import.meta.url));
  console.log('§1 planted: a read nobody answers + an interval + a stuck worker');
}
`;
  const SYNC = `function blockMain() { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0); }
console.log('§1 planted: the main thread blocked in a synchronous call');
blockMain();
`;
  // THE PARTIAL SCENE, ASKED AT ITS FACT (主开发 r6085, lane bl-ci, 2026-11-29). Its old form raced the row's fixed 3 s budget against
  // the worker's way to its block: the kit read it red once in 76 tries (run e945eec02-20261129003546-both, load 62) — the report came
  // out WHOLE, «WorkerThread S ep_poll · main S ep_poll»: the worker was still idle in its own loop (an ES module loads in steps) and
  // ANSWERED the report. Placed at will by a stall in that window (an await before the block): the same line, every time. A worker
  // answers from anywhere but a syscall (a busy loop, an Atomics.wait and an await each answered, measured). So the scene is now asked
  // at its FACT: the worker's child, started from INSIDE its spawnSync, writes a marker; the leg waits for it (a counted ceiling, a named
  // red past it) and asks with the runner's own deadline (askThenKill on the runner's arming), never at a time.
  const PARTIAL_OF = (marker, stallMs = 0) => `import { Worker, isMainThread } from 'node:worker_threads';
import { spawnSync } from 'node:child_process';
function readsStorage() { spawnSync(process.execPath, ['-e', "const fs = require('node:fs'), f = process.argv[1], t0 = Date.now(); fs.writeFileSync(f, ''); setInterval(() => { if (!fs.existsSync(f) || Date.now() - t0 > 30000) process.exit(0); }, 50)", ${JSON.stringify(marker)}]); }
if (!isMainThread) { ${stallMs ? `await new Promise((r) => setTimeout(r, ${stallMs})); ` : ''}readsStorage(); }
else { setInterval(() => {}, 1000); new Worker(new URL(import.meta.url)); console.log('§1 planted: a worker blocked in a syscall'); }
`;
  // the worker's child HOLDS its spawnSync until the leg releases it (the marker removed; a 30 s backstop only for a leg that never
  // releases): the scene ends at the leg's release, not at the child's clock
  const STALL_MS = 3200;   // the stall placed in the worker's way to its block: past the old form's 3 s budget
  const CONTROL_STALL_MS = 30000;   // the old form's control: its worker idle in its loop far past the budget (the row ends at its 3 s budget)
  const plant = { 'test-planted-hang': IDLE('test-planted-hang'), 'test-planted-hang20': IDLE('test-planted-hang20'), 'test-planted-sync': SYNC, 'test-planted-partial-old': PARTIAL_OF(path.join(root, 'partial-old.formed'), CONTROL_STALL_MS), 'test-planted-old': IDLE('test-planted-old') };
  for (const [n, src] of Object.entries(plant)) fs.writeFileSync(path.join(root, 'scripts', n + '.mjs'), src);
  const row = (name) => ({ name, tier: 'fast', budgetMs: 3000 });
  // THE EXIT NOTE (lane nl-mounts, 主开发 r7088 / r7420 (4) / r7426): a suite that prints ALL PASS and calls process.exit(0) while a
  // worker is blocked in a FIFO's open — the exit waits for that worker for ever (no JS runs: no report). It exits at its FACT (a
  // thread of its own waits in wait_for_partner, /proc). A FORK the suite starts inherits the exec arguments (the writer's --require
  // too) and exits with a live worker — it writes NOTHING (its parent is the suite, not the runner). Each scene is ASKED AT ITS FACT
  // (the r6085 form, askAtExit below): spawned with the runner's own arming, its fact waited for (a counted ceiling), then the
  // runner's own deadline (askThenKill) and readHangReport — never against a fixed bound
  const fifoOk = spawnSync('mkfifo', [path.join(root, 'scripts', 'exit.fifo')]).status === 0 && spawnSync('mkfifo', [path.join(root, 'scripts', 'exit-old.fifo')]).status === 0;
  const EXIT_PLANT = (fifo) => `import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
const fifo = path.join(path.dirname(fileURLToPath(import.meta.url)), ${JSON.stringify(fifo)});
const w = new Worker("require('node:fs').openSync(require('node:worker_threads').workerData, 'r')", { eval: true, workerData: fifo });
const blocked = () => { try { return fs.readdirSync('/proc/self/task').some((t) => { try { return fs.readFileSync('/proc/self/task/' + t + '/wchan', 'utf8').includes('wait_for_partner'); } catch { return false; } }); } catch { return false; } };
const t0 = Date.now();
const tick = () => { if (blocked() || Date.now() - t0 > 15000) { console.log('§1 planted: ALL PASS, then exit with a worker blocked in a FIFO open (' + (blocked() ? 'blocked' : 'NOT blocked') + ')'); process.exit(0); } else setTimeout(tick, 20); };
w.on('online', tick);
`;
  const FORK_PLANT = `import { fork } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const c = fork(path.join(path.dirname(fileURLToPath(import.meta.url)), 'exit-fork-child.cjs'));
c.on('exit', (code) => { console.log('§1 planted: the fork ended (' + code + ')'); });
setInterval(() => {}, 1000);
`;
  fs.writeFileSync(path.join(root, 'scripts', 'exit-fork-child.cjs'), "const { Worker } = require('node:worker_threads');\nnew Worker('setInterval(() => {}, 1000)', { eval: true });\nsetTimeout(() => process.exit(7), 200);\n");
  for (const [n, src] of Object.entries({ 'test-planted-exit': EXIT_PLANT('exit.fifo'), 'test-planted-exit-old': EXIT_PLANT('exit-old.fifo'), 'test-planted-exit-fork': FORK_PLANT, 'test-planted-exit-fork-red': FORK_PLANT })) fs.writeFileSync(path.join(root, 'scripts', n + '.mjs'), src);
  const NOTE_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'lib', 'exit-note.cjs'), 'utf-8'), PPID_LINE = '  if (!own || process.ppid !== Number(own[1])) return;';
  const redWriter = path.join(root, 'red-writer', `.exit-note.${process.pid}.cjs`);   // RED: the writer with no parent check (a copy)
  fs.mkdirSync(path.dirname(redWriter), { recursive: true }); fs.writeFileSync(redWriter, NOTE_SRC.includes(PPID_LINE) ? NOTE_SRC.replace(PPID_LINE, '  if (!own) return;') : '');
  const noteOf = (name) => path.join(hangDir, HR.exitNoteName(HR.hangReportName('abcdef01', name, 1)));
  // the runner's arming and its ask, at the scene's FACT: `fact(out, hr)` over the plant's stdout so far (≤ 20 s, counted — past it a
  // named red, and the ask still ends the plant)
  const askAtExit = async (name, note, fact) => {
    const filename = HR.hangReportName('abcdef01', name, 1), hr = { dir: hangDir, file: path.join(hangDir, filename), ...HR.hangReportArgv({ dir: hangDir, filename, note }) };
    let child, out = '', spawnError = null;
    try { child = spawn(process.execPath, [...hr.argv, path.join(root, 'scripts', name + '.mjs')], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'], env: { PATH: process.env.PATH } }); }
    catch (e) { return { formedMs: null, out, rep: null, why: `did not start (${e && (e.code || e.message)})` }; }
    child.on('error', (e) => { spawnError = e; });
    child.stdout.on('data', (d) => { out += d; });
    const t0 = Date.now(), ceilingMs = 20000, gone = () => child.exitCode !== null || child.signalCode !== null || !!spawnError;
    let formedMs = null;
    while (formedMs === null && !gone() && Date.now() - t0 < ceilingMs) { if (fact(out, hr)) formedMs = Date.now() - t0; else await new Promise((r) => setTimeout(r, 25)); }
    const seen = HR.askThenKill(child, hr);
    await seen.done;
    if (!spawnError && child.exitCode === null && child.signalCode === null) await new Promise((r) => child.once('exit', r));
    return { formedMs, ceilingMs, out, noteFile: hr.noteFile, rep: HR.readHangReport(seen, { root, envExcluded: hr.envExcluded }) };
  };
  const flags20 = new Set([...process.allowedNodeEnvironmentFlags].filter((f) => f !== '--report-exclude-env'));
  // asked AT ITS FACT: the planted suite spawned with the runner's own arming (hangReportName at try 2, hangReportArgv), its marker waited
  // for (≤ 20 s, counted), then the runner's own deadline (askThenKill) — a ceiling passed is a named red, and the ask still ends the suite
  const askAtFact = async (name, stallMs) => {
    const marker = path.join(root, name + '.formed'), ceilingMs = 20000;
    fs.writeFileSync(path.join(root, 'scripts', name + '.mjs'), PARTIAL_OF(marker, stallMs));
    const filename = HR.hangReportName('abcdef01', name, 2), hr = { dir: hangDir, file: path.join(hangDir, filename), ...HR.hangReportArgv({ dir: hangDir, filename }) };
    // (a stand-in for the runner's spawn: the runner's arming and its ask, the plant's env PATH only — the gate's egress reader carries
    // itself in, as a runner's plant runs with a reader of its own)
    let child, spawnError = null;
    try { child = spawn(process.execPath, [...hr.argv, path.join(root, 'scripts', name + '.mjs')], { cwd: root, stdio: 'ignore', env: { PATH: process.env.PATH } }); }
    catch (e) { return { formedMs: null, ceilingMs, diedEarly: `the plant did not start (${e && (e.code || e.message)})`, armed: !!hr.armed, asked: false, waitedMs: null, signal: null, rep: null }; }
    child.on('error', (e) => { spawnError = e; });
    const t0 = Date.now(), gone = () => child.exitCode !== null || child.signalCode !== null || !!spawnError;
    let formedMs = null;
    while (formedMs === null && !gone() && Date.now() - t0 < ceilingMs) { if (fs.existsSync(marker)) formedMs = Date.now() - t0; else await new Promise((r) => setTimeout(r, 25)); }
    const diedEarly = gone() ? `the plant ended first (${spawnError ? spawnError.code || spawnError.message : child.signalCode || 'exit ' + child.exitCode})` : '';
    const seen = HR.askThenKill(child, hr);
    await seen.done;
    if (!spawnError && child.exitCode === null && child.signalCode === null) await new Promise((r) => child.once('exit', r));
    try { fs.rmSync(marker, { force: true }); } catch { }   // the release: the worker's child leaves its spawnSync now (its 30 s backstop unused)
    return { formedMs, ceilingMs, diedEarly, armed: !!hr.armed, asked: !!seen.asked, waitedMs: seen.waitedMs, signal: child.signalCode, rep: HR.readHangReport(seen, { root, envExcluded: hr.envExcluded }) };
  };
  const [hang, h20, sync, old, partOld, atFact, lateFact, exitN, exitOld, forkN, forkRed] = await Promise.all([
    runSuiteAsync(row('test-planted-hang'), { root, sha, lane: 1, hang: { dir: hangDir, attempt: 1 } }),
    runSuiteAsync(row('test-planted-hang20'), { root, sha, lane: 2, hang: { dir: hangDir, attempt: 1, flags: flags20 } }),
    runSuiteAsync(row('test-planted-sync'), { root, sha, lane: 3, hang: { dir: hangDir, attempt: 1 } }),
    runSuiteAsync(row('test-planted-old'), { root, sha, lane: 5 }),
    runSuiteAsync(row('test-planted-partial-old'), { root, sha, lane: 4, hang: { dir: hangDir, attempt: 2 } }),   // the OLD form, the stall placed
    askAtFact('test-planted-partial', 0),
    askAtFact('test-planted-partial-late', STALL_MS),
    askAtExit('test-planted-exit', true, (out, hr) => !!hr.noteFile && fs.existsSync(hr.noteFile)),   // the note written = the exit reached
    askAtExit('test-planted-exit-old', false, (out) => out.includes('then exit with')),   // RED: the runner without the writer (its exit follows that line in the same turn)
    askAtExit('test-planted-exit-fork', true, (out) => out.includes('the fork ended')),
    askAtExit('test-planted-exit-fork-red', redWriter, (out) => out.includes('the fork ended')),   // RED: a writer with no parent check
  ]);
  try { fs.rmSync(path.join(root, 'partial-old.formed'), { force: true }); } catch { }   // the control's worker never reached its child; said, never left
  const file = path.join(hangDir, 'abcdef01.test-planted-hang.1.hang.json');
  const head = hang.lines[0].split('\n').filter(Boolean);
  console.log(head.map((l) => '      ' + l).join('\n'));
  ok(!hang.ok && /ETIMEDOUT, SIGTERM\)/.test(head[0]) && head[0].endsWith(` — hang report: ${file}`) && hang.hangReport === file && fs.existsSync(file),
    'a timed-out suite\'s ✗ line names its report — <run fail-log dir>/<sha8>.<suite>.<try>.hang.json — and the file is there');
  ok(head.some((l) => /JS worker \d+: at waitForever · scripts\/test-planted-hang\.mjs:\d+/.test(l)) && head.some((l) => /handles holding the loop: .*timer ×1.*pipe ×\d/.test(l)) && head.length - 1 <= 12,
    `…and its digest under it: the stuck worker's frames, the pipe + the timer holding the loop (${head.length - 1} lines)`);
  ok(/\[hang\] JS worker/.test(hang.full || '') && hang.lines[1].includes('§1 planted') && !/\[hang\]/.test(hang.lines[1] + hang.lines[2]),
    'the digest is in the whole output (the fail log) too, and lines[1]/[2] stay the stdout tail / stderr the rerun ledger reads');
  const f20 = path.join(hangDir, 'abcdef01.test-planted-hang20.1.hang.json'), t20 = fs.existsSync(f20) ? fs.readFileSync(f20, 'utf-8') : '';
  ok(h20.lines[0].includes(`hang report: ${f20}`) && t20 && !('environmentVariables' in JSON.parse(t20)) && !t20.includes(SHAPES[0]),
    'a Node without --report-exclude-env: the report is written WITH the env, then stripped by the tier before anyone reads it');
  ok(/ — no hang report \(asked with SIGUSR2, nothing written in \d+ ms\)/.test(sync.lines[0]) && /\[hang\] no report to read — the JS thread never answered/.test(sync.lines[0]) && /threads at the deadline: main S/.test(sync.lines[0]),
    `a main thread blocked synchronously answers nothing — the row says so and /proc names the wait (${(sync.lines[0].match(/threads at the deadline: [^\n]*/) || [''])[0]})`);
  const namesThreads = (() => { try { return fs.readFileSync(`/proc/self/task/${process.pid}/comm`, 'utf-8').trim() === 'MainThread'; } catch { return false; } })(); // Node 24 names its threads, 20 / 22 do not
  const said = (x) => (x.rep ? x.rep.head + '\n' + x.rep.lines.join('\n') : '');
  const threadsOf = (s) => (s.match(/threads at the deadline: [^\n]*/) || [''])[0];
  // ASKED, PROVED: the plant was armed, asked, never answered a whole report in the ask's whole wait, and ended by the ask's SIGTERM
  const partialRead = (x, name) => x.formedMs !== null && x.armed && x.asked && x.waitedMs >= HR.HANG_WAIT_MS - 100 && x.signal === 'SIGTERM' && new RegExp(`abcdef01\\.${name}\\.2\\.hang\\.json|no hang report`).test(said(x)) && /report PARTIAL|no report to read/.test(said(x))
    && /threads at the deadline: main S/.test(said(x)) && (!namesThreads || /threads at the deadline: [^\n]*WorkerThread S/.test(said(x)));
  ok(partialRead(atFact, 'test-planted-partial'),
    `a worker blocked in a syscall stops the report part-way (the try-2 name) and /proc names the worker's wait — asked AT ITS FACT by the runner's arming and ask (a stand-in for its spawn), the worker's child running after ${atFact.formedMs === null ? `NOTHING in ${atFact.ceilingMs} ms (the scene never formed${atFact.diedEarly ? ': ' + atFact.diedEarly : ''})` : atFact.formedMs + ' ms'}; asked ${atFact.asked}, waited ${atFact.waitedMs} ms, ended by ${atFact.signal} (${threadsOf(said(atFact))})`);
  ok(partialRead(lateFact, 'test-planted-partial-late') && lateFact.formedMs >= STALL_MS,
    `THE PLACED STALL (主开发 r6085: the kit's one red in 76, placed at will): ${STALL_MS} ms placed in the worker's way to its block, past the old form's 3 s budget — asked at its fact the scene still reads PARTIAL (its child ran after ${lateFact.formedMs === null ? 'NOTHING' + (lateFact.diedEarly ? ': ' + lateFact.diedEarly : '') : lateFact.formedMs + ' ms'}; waited ${lateFact.waitedMs} ms, ended by ${lateFact.signal})`);
  ok(/abcdef01\.test-planted-partial-old\.2\.hang\.json/.test(partOld.lines[0]) && !/report PARTIAL|no report to read/.test(partOld.lines[0]) && /workers ×1/.test(partOld.lines[0]),
    `CONTROL (RED) of the placed stall: the OLD form — the row's fixed 3 s budget, the worker idle in its loop before its block (${CONTROL_STALL_MS} ms) — reads a WHOLE report naming the worker: it answered (${threadsOf(partOld.lines[0])})`);
  ok(!old.ok && /ETIMEDOUT, SIGTERM\)/.test(old.lines[0]) && old.lines[0].trim().split('\n').length === 1 && !/hang report|\[hang\]/.test(old.lines.join('\n')) && !fs.readdirSync(hangDir).some((f) => f.includes('test-planted-old')),
    'CONTROL (RED): the old path (no `hang`) — one ✗ line, no report, no digest: the hang is the stdout tail and nothing else');
  // THE EXIT NOTE's legs
  const sayOf = (x) => (x && x.rep ? x.rep.head + '\n' + x.rep.lines.join('\n') : '');
  const exitHead = exitN.rep ? exitN.rep.head : '', noteText = (() => { try { return fs.readFileSync(noteOf('test-planted-exit'), 'utf-8'); } catch { return ''; } })();
  const note = (() => { try { return JSON.parse(noteText); } catch { return null; } })();
  const workerAtExit = !!note && Array.isArray(note.threads) && note.threads.some((t) => !t.main && t.state === 'S') && note.threads.some((t) => t.main);
  console.log('      ' + exitHead);
  ok(fifoOk && exitN.formedMs !== null && exitN.out.includes('ALL PASS, then exit') && exitN.out.includes('(blocked)')
    && /^ — no hang report \(asked with SIGUSR2, [^)]*\); it reached its exit \(code 0\) -?\d+\.\d s before the bound — its threads there: main [RSD]/.test(exitHead) && exitHead.includes(`exit note: ${noteOf('test-planted-exit')}`)
    && workerAtExit && /threads at the deadline: [^\n]*wait_for_partner/.test(sayOf(exitN)),
    `THE EXIT NOTE (asked at its fact: the note written after ${exitN.formedMs} ms): a suite held in its exit by a worker blocked in a FIFO open answers no report — the ✗ line says it REACHED its exit (code 0), its threads there (the main thread and a waiting one), and /proc names the worker's wait (${(sayOf(exitN).match(/threads at the deadline: [^\n]*/) || [''])[0]})`, sayOf(exitN));
  ok(!!note && JSON.stringify(Object.keys(note).sort()) === JSON.stringify(['at', 'code', 'held', 'threads']) && note.code === 0 && Array.isArray(note.threads) && note.threads.length > 1 && !noteText.includes(root) && !noteText.includes(REPO) && !/env|argv|cwd|PATH|HOME/i.test(Object.keys(note).join()),
    `the note holds the time, the exit code, the handles by kind and the threads (${note && note.threads.length}) — nothing of the environment, the arguments or the working folder (no path in it)`, note);
  ok(fifoOk && exitOld.formedMs !== null && exitOld.out.includes('(blocked)') && /^ — no hang report \(/.test(exitOld.rep ? exitOld.rep.head : '') && !/it reached its exit/.test(sayOf(exitOld)) && !fs.existsSync(noteOf('test-planted-exit-old')),
    'RED (the runner without the writer — `note: false`): the same suite\'s ✗ line says «no hang report» and nothing more', exitOld.rep && exitOld.rep.head);
  ok(forkN.formedMs !== null && forkN.out.includes('the fork ended (7)') && !fs.existsSync(noteOf('test-planted-exit-fork')) && /^ — hang report: /.test(forkN.rep ? forkN.rep.head : ''),
    'A FORK THAT INHERITS THE EXEC ARGUMENTS WRITES NOTHING: the suite\'s fork ended (7) with a live worker under the inherited --require — no note (its parent is the suite, not the runner); the suite itself, held idle, answered its report', forkN.rep && forkN.rep.head);
  const redNote = (() => { try { return JSON.parse(fs.readFileSync(noteOf('test-planted-exit-fork-red'), 'utf-8')); } catch { return null; } })();
  ok(NOTE_SRC.includes(PPID_LINE) && forkRed.formedMs !== null && !!redNote && redNote.code === 7,
    `RED (a writer with no parent check, a copy): the fork wrote the suite's note — code ${redNote && redNote.code}, a process the runner never started`);
  // a normal end leaves no note (the runner's finish), and the pruner judges the note's name
  const greenNote = noteOf('test-planted-green');
  fs.writeFileSync(path.join(root, 'scripts', 'test-planted-green.mjs'), "console.log('ALL PASS');\n");
  const green = await runSuiteAsync({ name: 'test-planted-green', tier: 'fast', budgetMs: 20000 }, { root, sha, lane: 10, hang: { dir: hangDir, attempt: 1 } });   // it ends at once: the bound is never its clock
  const CI_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(green.ok && !fs.existsSync(greenNote) && fs.existsSync(path.join(hangDir, `.exit-note.${process.pid}.cjs`))
    && CI_SRC.includes("if (!asked && hr.noteFile) { try { fs.rmSync(hr.noteFile, { force: true }); } catch { } }") && (CI_SRC.match(/const FAIL_LOG_NAME = [^;]+;/) || [''])[0].includes('|exit-note\\.\\d+\\.json)'),
    'a NORMAL end leaves no exit note (the runner removes it at its finish: the writer had written one at the exit); the pruner\'s name rule judges the note\'s name; the runner\'s copy of the writer stands in its fail-log folder');
  // THE CENSUS: no report the tier leaves carries an environment or a token shape; the control proves the census can see one
  const reports = fs.readdirSync(hangDir).filter((f) => f.endsWith('.hang.json'));
  const leaks = reports.filter((f) => { const t = fs.readFileSync(path.join(hangDir, f), 'utf-8'); return SHAPES.some((x) => t.includes(x)) || /"environmentVariables": \{\s*"/.test(t); });
  ok(reports.length >= 3 && !leaks.length, `CENSUS: ${reports.length} reports (${reports.join(', ')}), none with an environment or a ${SHAPES.length}-shape token${leaks.length ? ' — LEAK: ' + leaks.join(', ') : ''}`);
  const rawDir = path.join(root, 'raw');
  const raw = spawn(process.execPath, ['--report-on-signal', '--report-signal=SIGUSR2', `--report-directory=${rawDir}`, '--report-filename=raw.json', path.join(root, 'scripts', 'test-planted-old.mjs')], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
  await new Promise((res) => { raw.stdout.on('data', res); setTimeout(res, 5000); });
  fs.mkdirSync(rawDir, { recursive: true });
  raw.kill('SIGUSR2');
  let rawText = '';
  for (let i = 0; i < 100 && !/\}\s*$/.test(rawText); i++) { await new Promise((res) => setTimeout(res, 50)); try { rawText = fs.readFileSync(path.join(rawDir, 'raw.json'), 'utf-8'); } catch { } }
  raw.kill('SIGKILL');
  ok(SHAPES.every((x) => rawText.includes(x)), 'CONTROL (RED): the same suite reported WITHOUT --report-exclude-env carries the planted token shapes — the census reads what it claims to');
  // WIRING: both tiers arm every suite, the heavy one per try, into the run's fail-log dir
  const CI = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8');
  ok(/const hangDir = fastFailDir\(\);/.test(CI) && /\n {6}run: \(s, \{ lane, attempt = 1 \}\) => runSuiteAsync\(s, \{ root: runRoot, absentIsSkip: !!isolate, sha, lane, inflight, hang: \{ dir: hangDir, attempt \} \}\),/.test(CI),
    'WIRING: the fast tier arms every suite (its reports in its own fail-log dir, data/ci-fast/fail-logs — beside a red suite\'s whole output)');
  ok(/runSuiteAsync\(s, \{ root: runRoot, absentIsSkip: !!isolate, sha, lane, inflight, hang: \{ dir: path\.join\(d, 'fail-logs'\), attempt: 1 \} \}\)/.test(CI) && /runSuiteAsync\(s, \{ root: runRoot, sha, lane, inflight, hang: \{ dir: path\.join\(d, 'fail-logs'\), attempt: 2 \} \}\)/.test(CI),
    'WIRING: the heavy tier arms try 1 and the in-row retry (try 2) into <markers>/fail-logs — hub, hosted, the AIDev batch (ci-remote copies fail-logs back)');
  ok(CI.includes("const hangFile = hang && hang.dir ? hangReportName(shortSha(sha), s.name, hang.attempt) : '';") && CI.includes("const hr = hangFile ? { dir: hang.dir, file: path.join(hang.dir, hangFile), ...hangReportArgv({ dir: hang.dir, filename: hangFile, flags: hang.flags, note: hang.note === undefined ? true : hang.note }) } : { argv: [], armed: false };")
    && CI.includes('if (hr.armed) asked = askThenKill(child, hr);') && CI.includes('const hl = asked ? readHangReport(asked, { root, envExcluded: hr.envExcluded }) : null'),
    'WIRING (r6085): runSuiteAsync\'s deadline is made of the functions the partial scene is asked by — its arming (hangReportName at the try, hangReportArgv), askThenKill, and readHangReport for the ✗ line (the scene\'s own spawn is a stand-in; the ✗ line\'s composition is read by the other rows)');
}
  // ── §12 A RETRY BESIDE ITS FIRST TRY's HELD PROCESSES (主开发 r7527 / r7531, lane bl-ci — the 2.369.429 candidate's hosted proof:
  //     a heavy suite's try one left two browsers in an uninterruptible wait, try two ran BESIDE them, «red twice» by the ledger)
  console.log('\n§12 a retry beside its first try\'s held processes (the helper hands them by pid and start; the runner reads them again, bounded)');
  {
    const CIm = await import('./ci.mjs');
    const P = mktmp('held-proc');   // a fake /proc: <pid>/stat with the start in its 22nd field
    const put = (pid, start) => { fs.mkdirSync(path.join(P, String(pid)), { recursive: true }); fs.writeFileSync(path.join(P, String(pid), 'stat'), `${pid} (chrome) D 1 1 1 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0 0`); };
    const rm = (pid) => fs.rmSync(path.join(P, String(pid)), { recursive: true, force: true });
    const hf = path.join(P, 'abcdef01.test-x.1.held.json');
    fs.writeFileSync(hf, [JSON.stringify({ pid: 3311, starttime: 900, comm: 'chrome' }), JSON.stringify({ pid: 3311, starttime: 900, comm: 'chrome' }), 'junk', JSON.stringify({ pid: 3430, starttime: 901, comm: 'chrome' })].join('\n') + '\n');
    const rows = CIm.readHeld(hf);
    ok(rows.length === 2 && rows[0].pid === 3311 && rows[1].pid === 3430 && CIm.readHeld(path.join(P, 'none.held.json')).length === 0 && CIm.heldFileOf('/x/abc.s.2.hang.json') === '/x/abc.s.2.held.json' && CIm.heldFileOf('') === '',
      '§12 the handed rows are read once each (a junk line and a twin dropped); no file, nothing; the file stands beside the try\'s hang report');
    const sleeps = [];
    const sleepFake = (onSleep) => async (ms) => { sleeps.push(ms); if (sleeps.length > 100) throw new Error('UNBOUNDED: past 100 sleeps'); if (onSleep) onSleep(sleeps.length); };
    rm(3311); rm(3430); sleeps.length = 0;
    const a = await CIm.heldBefore(rows, { procRoot: P, sleep: sleepFake() });
    ok(a.handed === 2 && a.still.length === 0 && a.gone === 2 && a.waitedMs === 0 && sleeps.length === 0, '§12 GONE: no stat for either pid — the retry runs at once, nothing waited', a);
    put(3311, 555); put(3430, 556); sleeps.length = 0;
    const b = await CIm.heldBefore(rows, { procRoot: P, sleep: sleepFake() });
    ok(b.still.length === 0 && b.gone === 2 && sleeps.length === 0, '§12 a pid held by ANOTHER start reads gone: the identity is the pid AND its start, read again', b);
    put(3311, 900); put(3430, 901); sleeps.length = 0;
    const c = await CIm.heldBefore(rows, { procRoot: P, sleep: sleepFake((n) => { if (n === 4) { rm(3311); rm(3430); } }) });
    ok(c.still.length === 0 && c.gone === 2 && c.waitedMs === 4000 && sleeps.every((ms) => ms === CIm.HELD_EVERY_MS), '§12 still held, then gone inside the bound: waited 4 s, one look a second', c);
    put(3311, 900); put(3430, 901); sleeps.length = 0;
    const d = await CIm.heldBefore(rows, { procRoot: P, sleep: sleepFake() });
    ok(d.still.length === 2 && d.waitedMs === CIm.HELD_WAIT_MS && sleeps.length === CIm.HELD_WAIT_MS / CIm.HELD_EVERY_MS, '§12 still held past the bound: waited exactly HELD_WAIT_MS, then the retry runs BESIDE them (nothing signalled)', { waitedMs: d.waitedMs, looks: sleeps.length });
    rm(3311); rm(3430); fs.mkdirSync(path.join(P, '3311', 'stat'), { recursive: true });   // a stat that cannot be read as a file
    sleeps.length = 0;
    const e = await CIm.heldBefore([rows[0]], { procRoot: P, sleep: sleepFake() });
    ok(e.unreadable.length === 1 && e.still.length === 0 && e.gone === 0 && e.waitedMs === 0, '§12 an unreadable stat is said apart and never waited on', e);
    rm(3311);
    // REDS: the real module with one line reverted (a mutant copy), the same scenes
    const CI_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf8');
    const MCH = mutantCopies('ci-held', REPO);
    const mut = async (tag, from, to) => { if (CI_SRC.split(from).length !== 2) throw new Error('§12 control patch no longer applies: ' + from.slice(0, 60)); return import(pathToFileURL(MCH.write('scripts/ci.mjs', CI_SRC.replace(from, to), tag, { esm: true })).href); };
    const byPid = await mut('held-by-pid', 'else if (s && s.start === x.starttime) still.push({ ...x, state: s.state });', 'else if (s) still.push({ ...x, state: s.state });');
    put(3311, 555); sleeps.length = 0;
    const bR = await byPid.heldBefore([rows[0]], { procRoot: P, waitMs: 3000, sleep: sleepFake() });
    ok(bR.still.length === 1, 'RED «judged by pid alone»: a pid reused by another start reads as still held', bR);
    const unb = await mut('held-unbounded', 'while (still.length && waitedMs < waitMs) {', 'while (still.length) {');
    put(3311, 900); sleeps.length = 0; let thrown = '';
    try { await unb.heldBefore([rows[0]], { procRoot: P, sleep: sleepFake() }); } catch (x) { thrown = String(x && x.message); }
    ok(/UNBOUNDED/.test(thrown), 'RED «an unbounded wait»: the same still-held pid is looked at past 100 sleeps', thrown);
    rm(3311);
    // THE WORDS: the retry's own line, the ledger's record and its said line
    const W = CIm.heldSaid('test-x', d);
    ok(W.length === 1 && /test-x: its retry runs BESIDE 2 process\(es\) left unjudged at its first try's end: pid 3311 \(chrome, state D\), pid 3430 \(chrome, state D\) — waited 30 s \(nothing signalled\)/.test(W[0])
      && /the 2 process\(es\) left unjudged at its first try's end went after 4 s/.test(CIm.heldSaid('test-x', c)[0]) && CIm.heldSaid('test-x', null).length === 0 && CIm.heldSaid('test-x', { handed: 0, still: [], gone: 0, unreadable: [], waitedMs: 0 }).length === 0,
      '§12 the retry\'s own line names them by pid and name (or says they went); nothing handed, nothing said', W);
    const DOOR_LINE = '  · the door (scripts/cdp-page-target.mjs): no page target on its DevTools port after 40 asks 250 ms apart (11590 ms after its spawn) — it last saw: the endpoint did not answer (ECONNREFUSED) — chrome 3311 LIVED in state D, an uninterruptible wait: the machine held it — the run had already judged 1 leg(s), so the suite keeps its own verdict (the door ends nothing)';
    ok(JSON.stringify(CIm.machineHeldOf(DOOR_LINE)) === '{"judged":1}' && CIm.machineHeldOf('SKIP: test-x ran nothing — PRECONDITION NOT MET') === null && CIm.machineHeldOf(DOOR_LINE.replace('the machine held it', 'it ended')) === null,
      '§12 the door\'s note read to its own count (the hosted line, verbatim); RED: a line of another shape is no held machine');
    const DOOR_SRC = fs.readFileSync(path.join(REPO, 'scripts', 'cdp-page-target.mjs'), 'utf8');
    ok(DOOR_SRC.includes("', an uninterruptible wait: the machine held it'") && DOOR_SRC.includes('the run had already judged ${judged} leg(s)'),
      '§12 the door still writes the words the runner reads (scripts/cdp-page-target.mjs lawOf): its note is a contract');
    // the door's note is read from the WHOLE output (a long suite's note falls out of its last lines)
    const first = { ok: false, ms: 13000, load: [1.6, 1.8], lines: ['', 'the last lines\n', ''], full: 'the start\n' + DOOR_LINE + '\n' + 'x\n'.repeat(200) }, again = { ok: false, ms: 720000, load: [1.8, 1.7], lines: [''] };
    const rec = CIm.rerunRecord({ sha: 'abcdef01', suite: 'test-x', lane: 1, first, again, held: d, at: 1, host: 'h' });
    const said = CIm.rerunSaid('ci:heavy', 'test-x', first, again, '/x/reruns.jsonl', d);
    ok(rec.first.machineHeld && rec.first.machineHeld.judged === 1 && rec.beside.length === 2 && rec.beside[0].comm === 'chrome' && rec.beside[0].state === 'D' && rec.heldWaitMs === CIm.HELD_WAIT_MS && rec.heldUnreadable === 0
      && /RERUN LEDGER test-x: red \(load 1\.6→1\.8\) — try one: the machine held its browser after 1 leg\(s\) → red again \(load 1\.8→1\.7\) — try two ran BESIDE 2 process\(es\) left unjudged at try one's end: pid 3311 \(chrome, state D\), pid 3430 \(chrome, state D\) — \/x\/reruns\.jsonl$/.test(said),
      '§12 THE LEDGER says what the two tries were: try one stopped by a held machine after the door\'s count, try two run BESIDE its held processes, by name', { rec, said });
    const bare = { ...first, lines: [''], full: 'no note here' }, said0 = CIm.rerunSaid('ci:heavy', 'test-x', bare, again, '/x/r', null), rec0 = CIm.rerunRecord({ sha: 'a', suite: 't', lane: 1, first: bare, again });
    ok(!/BESIDE|machine held/.test(said0) && !('beside' in rec0) && !('machineHeld' in rec0.first), '§12 an older helper or a suite without the door (nothing handed, no note): the ledger claims nothing either way', { said0 });
    // THE WIRING, pinned (the read of r7531: no leg reached the helper's default or the two sites): the helper hands its own env over
    // the real /proc; both tiers read what try one left before the retry and ask again whether to retry after a wait
    const HB_SRC2 = fs.readFileSync(path.join(REPO, 'scripts', 'hub-boot.mjs'), 'utf8');
    ok(HB_SRC2.includes("held = procRoot === '/proc' ? process.env : null") && HB_SRC2.includes('if (held) heldNote(stuck, { procRoot, env: held });')
      && CI_SRC.split('? await heldBefore(').length === 3 && CI_SRC.split('held: heldNow }').length === 3
      && CI_SRC.includes("if (heldNow && heldNow.waitedMs && stoppedBy) log(") && CI_SRC.includes('if (heldNow && heldNow.waitedMs) { abandonedWhy = abandoned();'),
      '§12 THE WIRING: the helper hands its own env over the real /proc; both tiers read what try one left before the retry, hand it to the ledger, and ask again (stopped / abandoned) after a wait');
    // THE RUNNER CARRIES THEM: a planted suite writes its held row beside the hang report it was handed; an older run's file is gone first
    const root2 = mktmp('held-run'), hd2 = path.join(root2, 'fail-logs'), sha2 = 'abcdef0123456789';
    fs.mkdirSync(path.join(root2, 'scripts'), { recursive: true }); fs.mkdirSync(hd2, { recursive: true });
    fs.writeFileSync(path.join(root2, 'scripts', 'test-held-plant.mjs'), "import fs from 'node:fs';\nconst f = String(process.env.VIBESPACE_SUITE_HANG_REPORT || '').replace(/\\.hang\\.json$/, '.held.json');\nif (f) fs.appendFileSync(f, JSON.stringify({ pid: 424242, starttime: 7, comm: 'chrome' }) + '\\n');\nconsole.log('  ✗ a planted red');\nprocess.exit(1);\n");
    const stale = CIm.heldFileOf(path.join(hd2, 'abcdef01.test-held-plant.1.hang.json'));
    fs.writeFileSync(stale, JSON.stringify({ pid: 1, starttime: 1, comm: 'old' }) + '\n');
    const ran = await CIm.runSuiteAsync({ name: 'test-held-plant', tier: 'heavy', budgetMs: 20000 }, { root: root2, sha: sha2, lane: 1, hang: { dir: hd2, attempt: 1 } });
    ok(!ran.ok && Array.isArray(ran.held) && ran.held.length === 1 && ran.held[0].pid === 424242 && ran.held[0].starttime === 7,
      '§12 THE RUNNER CARRIES the try\'s handed rows on its result (runSuiteAsync), and an older run\'s file for the same try is gone before the suite starts', ran.held);
  }
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
