#!/usr/bin/env node
// test-job-logs-sweep-heavy — lane job-logs-sweep (round 3 §9: the REAL-PROCESS legs — the remover's child processes, the real job
// wrapper, hubs SIGKILLed; the PURE verdict and the static census are scripts/test-job-logs-sweep.mjs, fast) — (2026-11-12, found by the data-move rehearsal): A RUN THE HUB FORGOT STILL OWNED
// A DIRECTORY FOR EVER. A job's record keeps its last 20 runs (src/jobs.js _spawn); the directory of a run it drops stayed in
// data/job-logs/<id>/<runTs>/ for ever — the 14-day gc ages a TASK, and a scheduled job fires ONE child task for ever (the
// owner's hub: 123 523 entries, 16 696 run dirs past the retention that no record lists). THE LAW (src/job-logs-sweep.js):
// what no record lists leaves 14 days after its newest file; never a live run, never a listed one; paced, said twice; every
// removal under job-logs off the main thread (the remover's worker). FAST: the real JobManager, the real cron fire road and
// the real data/bin/job-wrapper.js in a scratch dir, seeded trees for the catch-up. Each pin is red on the release by name.
//   P1 a cron fired 30× · P2 a dropped run alive past the retention · P3 a job removed with a run alive · P4 the catch-up
//   over 5 000 seeded dropped runs (paced, off the loop, said twice) · P5 a restart in the middle · the rules (age = newest
//   file, skeleton, reap-held, archive) · the five removers through the worker (the ✕ answered after the disk) · the PURE
//   verdict + its mutant copies · the static census of jobs.js.
import './scratch.mjs';
process.env.VIBESPACE_JOBS_GRACE_MS = '1000';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { verdictOf, gateOf } from './lib/check.mjs';
import { heldEnds } from './lib/held-ends.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
let LS = null; try { LS = require(path.join(ROOT, 'src/job-logs-sweep.js')); } catch { /* the release: no remover — its legs are red by name */ }

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
// B-a2fc (主开发 r15612): an end that was not sent is a red of its own, by name
const { endOwn } = heldEnds((name, answer) => ok(false, name, answer));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000, step = 10) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await sleep(step); } return false; };
const DAY = 864e5;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-jls-'));
const engines = [], kids = [];
const caller = { conversationId: 'conv-L', sessionId: 'sess-L', sessionCreatedAt: 1, groups: new Set(['T-l']) };
const owner = { conversation: { backend: 'claude', id: 'conv-L' }, sessionId: 'sess-L', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: ['T-l'] };
const mkDir = (name) => { const dir = path.join(tmp, name); fs.mkdirSync(path.join(dir, 'bin'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), path.join(dir, 'bin', 'job-wrapper.js')); return dir; };
const boot = (dir, sweep = {}, extra = {}) => {
  const logs = [], items = [];
  const jm = new JobManager({ dataDir: dir, broadcast() { }, notifyUser(n) { items.push(n); return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), memoryRungs: [], logsSweep: { bootDelayMs: 3600e3, restFactor: 1, ...sweep }, ...extra });   // restFactor 1: the suite's pace (the product rests 10× a pass — §P pins it)
  jm.init(); engines.push(jm);
  return { jm, logs, items };
};
const settle = async (jm) => { if (typeof jm.logsSettled === 'function') await jm.logsSettled(); };
// THE LAW's pass at a clock (the release has none: its hourly gc, which removes no dropped run, stands in — red by name)
const sweepAt = async (jm, at) => { if (typeof jm.sweepLogs === 'function') await jm.sweepLogs({ now: at }); else await jm._gc({ now: at }); await settle(jm); };
// (主开发 r233: the gc's whole-dir removal of the records it removed RIDES their removal's LANDING — lane lg-store-writes, the moved2
// cure 2: a kill first brings the record back WITH its logs. So the road waits for WHAT HAPPENED: the jobs store landed through its
// door (the one synchronous flush runs the step that hands the remover the ids), THEN the remover's work settled — under load the
// landing came after the old wait, which then waited on a removal not yet asked. A write left owed is said by name)
const landJobs = (jm) => { if (jm.readOnly) return; const r = require('../src/store-writer.js').storeWriter().flushSync([jm.file, jm.notifsFile]); if (r.deferred || (r.left && r.left.length)) console.log(`    (the jobs store did not land here — a held store's write stays owed, as the product keeps it: ${JSON.stringify(r.left).slice(0, 300)})`); };   // (never a throw: a held store's gc must still never throw — H5d; the leg after it is the red by name)
const gcAt = async (jm, at) => { await jm._gc({ now: at }); landJobs(jm); await settle(jm); };   // THE HOURLY ROAD with its clock
// B-0248 step 3: the ✕ of an archived row LANDS LATER — its archive write rides the store writer, and its log folder goes to the remover AT
// THAT LANDING (_rmLanded). The routes ask logsGone INSIDE rmArchived's answer — the same run as the landing's step that armed it — and so
// does every leg here: `gone` is THAT promise (r2001: asked later — this helper's first form polled the answer — a removal that had
// settled read the map's default; the box's three held legs). goneOf(rmLanded(…)) → what logsGone answered, the route's own read
const rmLanded = async (jm, id, ms = 20000) => { let land = null, gone = null; const r = jm.rmArchived(id, (x) => { land = x; if (x && x.ok) gone = jm.logsGone(id); }); if (!r || !r.ok) return r; await until(() => land !== null, ms, 5); return { ...r, landed: land, gone }; };
const goneOf = async (p) => { const x = await p; return (x && x.gone ? await x.gone : null) || { notAsked: true, rm: x || null }; };
const T0 = Date.now(); const lap = (name) => console.log(`${name}  (+${Date.now() - T0} ms)`);
// the store's English fill (src/user-todos.js fillWords): an INSTANT param a UTC stamp, a WORDS param its own key filled (K10, .399)
const fill = (w) => String(w.key).replace(/\{(\w+)\}/g, (m, k) => { const v = w.params ? w.params[k] : undefined; return v === undefined ? m : v && typeof v === 'object' ? (typeof v.key === 'string' ? fill(v) : Number.isFinite(v.at) ? new Date(v.at).toISOString().slice(0, 16).replace('T', ' ') + ' UTC' : m) : String(v); });
const W8w = () => require(path.join(ROOT, 'src/store-writer.js'));
// A SLOW STORAGE (the owner's data/ is a network mount): the REAL worker, every rmSync made to cost SLOW_MS on the thread that
// calls it — the worker's thread in the product's shape, the main thread in the control's
const SLOW_MS = 0.2;
const slowWorker = path.join(tmp, 'slow-storage-worker.cjs');
fs.writeFileSync(slowWorker, `const fs = require('fs'); const rm = fs.rmSync; fs.rmSync = function (...a) { const t = performance.now() + ${SLOW_MS}; while (performance.now() < t) { } return rm.apply(this, a); };\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
// 主开发 r6349 (lane bl-jobs; a first-try red in the train's hosted proof, «worst delay 67.6 ms (< 60 ms)», placed by reading): the
// loop's worst delay reads WHATEVER holds the loop — the suite's own polling (a readdirSync + sort of up to 5 020 names every 10 ms)
// and the collector's pauses on the same thread — so a number on a shared runner is not the fact the leg is for. THE FACT, judged
// now: every removal of the catch-up made in a CHILD, counted by the process that made it — the same slow worker, and each child
// writes { pid, n } at its exit into the scene's mark folder; the hub's own process makes none. The delay is said, never judged
const countWorker = (marks) => { fs.mkdirSync(marks, { recursive: true }); const f = path.join(tmp, `count-worker-${path.basename(marks)}.cjs`); fs.writeFileSync(f, `const fs = require('fs'); const rm = fs.rmSync; let n = 0; fs.rmSync = function (...a) { const t = performance.now() + ${SLOW_MS}; while (performance.now() < t) { } n++; return rm.apply(this, a); };\nprocess.on('exit', () => { try { fs.writeFileSync(${JSON.stringify(marks)} + '/' + process.pid + '.json', JSON.stringify({ pid: process.pid, n })); } catch { } });\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`); return f; };
const childRemovals = (marks) => { let n = 0, kids = 0, hub = 0; for (const f of (() => { try { return fs.readdirSync(marks); } catch { return []; } })()) { try { const m = JSON.parse(fs.readFileSync(path.join(marks, f), 'utf8')); kids++; n += m.n || 0; if (m.pid === process.pid) hub++; } catch { } } return { n, kids, hub }; };
const offTheLoop = (gone, k) => k.n === gone && k.kids >= 1 && k.hub === 0;   // every removal made in a child, none by the hub's process
const runsOn = (dir, id) => { try { return fs.readdirSync(path.join(dir, 'job-logs', id)).filter((n) => /^\d+$/.test(n)).sort((a, b) => a - b); } catch { return []; } };
const has = (...p) => fs.existsSync(path.join(...p));
const stampOf = (pid) => { const id = PI.identityOf(pid); return { ...id, argvHash: 'x', startedAt: Date.now() }; };
const deadStamp = () => ({ pid: 4194301, starttime: 1, bootId: 'another-boot-of-this-machine', startedAt: 1 });   // no process: another boot
const seedRun = (dir, id, ts, { stamp = deadStamp(), ageMs = null, files = ['current.log'] } = {}) => {
  const d = path.join(dir, 'job-logs', id, String(ts)); fs.mkdirSync(d, { recursive: true });
  if (stamp) fs.writeFileSync(path.join(d, 'pid.json'), JSON.stringify(stamp));
  for (const f of files) fs.writeFileSync(path.join(d, f), 'line\n');
  if (ageMs != null) { const t = (Date.now() - ageMs) / 1000; for (const f of fs.readdirSync(d)) fs.utimesSync(path.join(d, f), t, t); }
  return d;
};
// round 4: a CHILD that cannot write a store's note while the gate file is there (the storage refuses it) — the hub's own fs is untouched
const WORKER = path.join(ROOT, 'src/job-logs-sweep-worker.js');
const noteGate = path.join(tmp, 'note-gate'), noteRefuser = path.join(tmp, 'note-refusing-child.cjs');
fs.writeFileSync(noteRefuser, `const fs = require('fs'); const wf = fs.writeFileSync; fs.writeFileSync = function (f, ...a) { if (/\\.corrupt-unread$/.test(String(f)) && fs.existsSync(${JSON.stringify(noteGate)})) throw Object.assign(new Error('EROFS: read-only file system'), { code: 'EROFS' }); return wf.call(this, f, ...a); };\nrequire(${JSON.stringify(WORKER)});\n`);
/** a records read that fails on THIS thread while fn runs (EIO; the stat fails too unless `stat`; with `noNote` a note write fails here
 *  too — the storage refuses it from both sides, as round 3's tree wrote it on this thread) — the remover's child has its own fs */
const unreadDuring = (file, fn, { stat = false, noNote = false } = {}) => {
  const rf = fs.readFileSync, ex = fs.existsSync, wf = fs.writeFileSync;
  fs.readFileSync = function (f, ...a) { if (String(f) === file) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf.call(this, f, ...a); };
  if (!stat) fs.existsSync = function (f, ...a) { if (String(f) === file) return false; return ex.call(this, f, ...a); };
  if (noNote) fs.writeFileSync = function (f, ...a) { if (/corrupt-unread/.test(String(f))) throw Object.assign(new Error('EROFS: read-only file system'), { code: 'EROFS' }); return wf.call(this, f, ...a); };
  try { return fn(); } finally { fs.readFileSync = rf; fs.existsSync = ex; fs.writeFileSync = wf; }
};
// row B-1ec1 slice A (主开发 r14283): the same window around an ASYNC act — closed only when the act has ended (the first pass's archive
// is read inside a pass that awaits its records)
// row B-1ec1 slice C (its gate's red): after the boot's first turn the archive's FIRST read goes off the loop through fs.promises.readFile
// (src/jobs.js _archiveAsk) — the window stands on that road too, for the same file
const unreadDuringAsync = async (file, fn, { stat = false, noNote = false } = {}) => {
  const rf = fs.readFileSync, ex = fs.existsSync, wf = fs.writeFileSync, rpf = fs.promises.readFile;
  fs.readFileSync = function (f, ...a) { if (String(f) === file) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf.call(this, f, ...a); };
  fs.promises.readFile = function (f, ...a) { if (String(f) === file) return Promise.reject(Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' })); return rpf.call(this, f, ...a); };
  if (!stat) fs.existsSync = function (f, ...a) { if (String(f) === file) return false; return ex.call(this, f, ...a); };
  if (noNote) fs.writeFileSync = function (f, ...a) { if (/corrupt-unread/.test(String(f))) throw Object.assign(new Error('EROFS: read-only file system'), { code: 'EROFS' }); return wf.call(this, f, ...a); };
  try { return await fn(); } finally { fs.readFileSync = rf; fs.existsSync = ex; fs.writeFileSync = wf; fs.promises.readFile = rpf; }
};
/** every fs call THIS thread makes on a path under `dir` while fn runs: [name, basename] */
const callsDuring = (dir, fn) => {
  const calls = [], names = ['readFileSync', 'existsSync', 'readdirSync', 'writeFileSync', 'renameSync', 'copyFileSync', 'statSync', 'lstatSync', 'openSync'], orig = {};
  for (const n of names) { orig[n] = fs[n]; fs[n] = function (f, ...a) { if (String(f).startsWith(dir)) calls.push([n, path.basename(String(f))]); return orig[n].call(this, f, ...a); }; }
  try { fn(); } finally { for (const n of names) fs[n] = orig[n]; }
  return calls;
};
const wrapperOf = (dir, id, ts) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'job-logs', id, String(ts), 'pid.json'), 'utf8')); } catch { return null; } };
/** end a run's wrapper and its group — by its stamp (pid and start, read again at the signal) and only after its cmdline names THIS scratch
 *  dir's wrapper (never a pid taken on trust). true = sent: every caller asserts it, so an end that was not sent is that check's red */
const endWrapper = (stamp, ctl) => {
  let cmd = ''; try { cmd = fs.readFileSync(`/proc/${stamp.pid}/cmdline`, 'utf8'); } catch { return false; }
  if (!(stamp.pid > 1 && cmd.includes('job-wrapper.js') && cmd.includes(ctl) && PI.aliveIdentity(stamp) === true)) return false;
  return PI.signalIdentity(stamp, 'SIGKILL', { group: true }).ok;
};

try {
  // ── P1 A SCHEDULED JOB THAT FIRED 30 TIMES (the real fire road: ONE child reused, the real wrapper) ───────────────────
  lap('P1 a cron fired 30 times');
  const d1 = mkDir('p1'); const { jm: J1 } = boot(d1);
  const r1 = J1.create({ kind: 'cron', name: 'every-15-min', schedule: { at: Date.now() + 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'echo fired'] } } }, owner }, caller);
  // fired in three waves of ten (the cron's singleRun off — runs may overlap, as the product allows): the real fire road, ONE
  // child reused, a real wrapper per run; each wave waited to its end, the 5 s tick asked now
  const cron = J1.jobs.get(r1.job.id); cron.schedule = { everyMs: 900e3 }; cron.singleRun = false;
  let child = null; const fired = [];
  for (let wave = 0; wave < 3; wave++) {
    const these = [];
    for (let i = 0; i < 10; i++) {
      const t = Date.now(); while (Date.now() === t || fired.includes(Date.now())) await sleep(1);
      J1._fireCron(cron, 'cron');
      child = child || [...J1.jobs.values()].find((x) => x.cronParent === cron.id);
      const run = child.runs[child.runs.length - 1]; fired.push(run.startedAt); these.push(run.startedAt);
      // B-574d family (4): a fire's child spawns at its spec's landing, and a newer start REPLACES a run still waiting (said, never run):
      // each fire waits for its own spawn, as the loop did inside the fire before
      await until(() => !!(run._spawned || run.endedAt), 5000, 5);
    }
    await until(() => these.every((ts) => has(d1, 'job-logs', child.id, String(ts), 'exit.json')), 15000, 5);
    await until(() => { const r = child.runs[child.runs.length - 1], k = J1._recKept(child, r, 'pid.json'); return !(k && k.state === 'unreadable' && k.waiting) && !J1._verifyAlive(J1._readStamp(child)); }, 5000, 5);   // row B-1ec1 slice A: a record not answered yet is no «gone»
    await J1._sweep();
  }
  const listed1 = child.runs.map((r) => String(r.startedAt)), dropped1 = fired.slice(0, 10).map(String);
  ok(child.runs.length === 20 && runsOn(d1, child.id).length === 30 && verdictOf(dropped1.every((t) => !listed1.includes(t))), 'the child holds its last 20 runs; 30 run dirs on disk (10 dropped by the record)', `${child.runs.length} listed, ${runsOn(d1, child.id).length} on disk`);
  await sweepAt(J1, Date.now());
  ok(runsOn(d1, child.id).length === 30, 'inside the retention nothing is removed (a dropped run is kept 14 days)');
  await sweepAt(J1, Date.now() + 15 * DAY);
  const left1 = runsOn(d1, child.id);
  ok(verdictOf(dropped1.every((t) => !left1.includes(t))), 'past the retention the 10 runs the record dropped are GONE', `${left1.filter((t) => dropped1.includes(t)).length} of 10 still on disk`);
  ok(verdictOf(listed1.every((t) => left1.includes(t))), 'the 20 runs the record lists stay');
  ok(verdictOf(/fired/.test(J1.snapshot(child, { tail: 5, logRead: await J1.logTailOf(child, { tail: 5 }) }).logTail || '')), 'the job\'s page still serves its last run\'s log');   // 主开发 r11096 MUST B: the tail read off the loop first, as the routes do

  // ── P2 A DROPPED RUN STILL ALIVE PAST THE RETENTION ────────────────────────────────────────────────────────────────────
  lap('P2 a dropped run alive past the retention');
  const live = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(live);
  await until(() => PI.identityOf(live.pid) != null, 3000);
  const liveTs = fired[0] - 5000, liveDir = seedRun(d1, child.id, liveTs, { stamp: stampOf(live.pid) });
  const badTs = fired[0] - 6000, badDir = seedRun(d1, child.id, badTs, { stamp: null }); fs.writeFileSync(path.join(badDir, 'pid.json'), '{"pid": 12');
  await sweepAt(J1, Date.now() + 15 * DAY);
  ok(verdictOf(has(liveDir)), 'a run no record lists whose wrapper LIVES stays past the retention');
  ok(!has(badDir), 'round 3 §5: a run whose stamp cannot be read, and that no running process\'s argv names, GOES (no clock — its one writer, the wrapper, is not running)');
  endOwn(live, 'the live run of P2'); await until(() => PI.aliveIdentity(stampOf(live.pid) || { pid: live.pid, starttime: -1 }) !== true, 3000);
  await sleep(50);
  await sweepAt(J1, Date.now() + 15 * DAY);
  ok(!has(liveDir), '…and goes once its process has ended');

  // ── P3 A JOB REMOVED WITH A RUN ALIVE ──────────────────────────────────────────────────────────────────────────────────
  lap('P3 a job removed with a run alive');
  const r3 = J1.create({ kind: 'task', name: 'long-one', cmd: { argv: ['sleep', '60'] }, owner }, caller);
  const j3 = J1.jobs.get(r3.job.id);
  await until(() => j3.runs && j3.runs.length && J1._verifyAlive(J1._readStamp(j3)), 10000);
  const ts3 = j3.runs[0].startedAt, ctl3 = path.join(d1, 'job-logs', j3.id, String(ts3));
  ok(gateOf(J1.rm(j3, { orphan: true }).ok) && !J1.jobs.has(j3.id), 'rm --orphan: the record is gone while its run lives');
  await sweepAt(J1, Date.now() + 15 * DAY);
  ok(verdictOf(has(ctl3)), 'the removed job\'s live run dir stays past the retention');
  const w3 = wrapperOf(d1, j3.id, ts3);
  ok(gateOf(w3) && verdictOf(endWrapper(w3, ctl3)), 'its wrapper ended (cmdline checked: this scratch dir\'s job-wrapper.js)');
  await until(() => PI.aliveIdentity(w3) !== true, 5000); await sleep(50);
  await sweepAt(J1, Date.now() + 15 * DAY);
  ok(!has(ctl3) && !has(d1, 'job-logs', j3.id), '…once it ended: past the retention its run dir AND the job dir no record names are gone');

  // ── THE REAL WRAPPER (round 3 §5): an unreadable stamp of a run whose REAL wrapper runs — kept while it runs (its argv names the
  // run dir for its whole life: it never sets a title), gone after it ends ─────────────────────────────────────────────────
  {
    const r5 = J1.create({ kind: 'task', name: 'real-wrapper', cmd: { argv: ['sleep', '60'] }, owner }, caller);
    const j5 = J1.jobs.get(r5.job.id);
    await until(() => j5.runs && j5.runs.length && J1._verifyAlive(J1._readStamp(j5)), 10000);
    const ts5 = j5.runs[0].startedAt, ctl5 = path.join(d1, 'job-logs', j5.id, String(ts5)), w5 = wrapperOf(d1, j5.id, ts5);
    fs.writeFileSync(path.join(ctl5, 'pid.json'), '{ torn');   // a stamp that cannot be read
    J1.rm(j5, { orphan: true });
    const wl = typeof J1._logsWhole === 'function' ? await J1._logsWhole([j5.id]) : {};   // the release has no remover: red by name below
    ok(gateOf(has(ctl5)) && (wl.keptWhy || {})[j5.id] === 'unjudgeable', 'THE REAL WRAPPER: its stamp torn, its record removed — a whole-dir verdict KEEPS the run while that wrapper runs (its argv names the run dir)');
    ok(gateOf(w5) && verdictOf(endWrapper(w5, ctl5)), 'its wrapper ended (cmdline checked)');
    await until(() => PI.aliveIdentity(w5) !== true, 5000); await sleep(50);
    if (typeof J1._logsWhole === 'function') await J1._logsWhole([j5.id]);
    ok(!has(ctl5), '…and once it ended, nothing names the run dir: the same verdict removes it');
  }
  // ── THE RULES ON DISK ──────────────────────────────────────────────────────────────────────────────────────────────────
  lap('§R the rules on disk');
  const longTs = Date.now() - 20 * DAY, longDir = seedRun(d1, child.id, longTs, { ageMs: 2 * DAY });
  const oldTs = Date.now() - 21 * DAY, oldDir = seedRun(d1, child.id, oldTs, { ageMs: 20 * DAY });
  const emptyTs = Date.now() - 22 * DAY, emptyDir = path.join(d1, 'job-logs', child.id, String(emptyTs)); fs.mkdirSync(emptyDir);
  const heldTs = Date.now() - 23 * DAY, heldDir = seedRun(d1, child.id, heldTs, { ageMs: 23 * DAY });
  J1._reapLater.set({ startedAt: heldTs }, { job: child, tries: 0 });
  fs.mkdirSync(path.join(d1, 'job-logs', child.id, 'notes'), { recursive: true });
  await sweepAt(J1, Date.now());
  ok(verdictOf(has(longDir)), 'a run that started 20 days ago but wrote 2 days ago stays (its age is its newest file — the owner\'s 10 long runs)');
  ok(!has(oldDir) && !has(emptyDir), 'a dropped run whose newest file is 20 days old goes; an EMPTY run dir is aged by its start');
  ok(verdictOf(has(heldDir)), 'a dropped run the hub holds a reap for stays');
  ok(verdictOf(has(d1, 'job-logs', child.id, 'notes')), 'an entry of another name in a job dir is never the sweep\'s');
  const svc = 'jb-5e7f1ce0'; J1.jobs.set(svc, { id: svc, kind: 'service', name: 'a-service', state: 'up', desiredUp: true, owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - 3 * DAY }] });
  const svcDropped = seedRun(d1, svc, Date.now() - 30 * DAY, { ageMs: 25 * DAY }), svcListed = seedRun(d1, svc, Date.now() - 3 * DAY, { stamp: null });
  await gcAt(J1, Date.now());
  ok(!has(svcDropped) && gateOf(has(svcListed)) && verdictOf(J1.jobs.has(svc)), 'THE HOURLY ROAD (the real clock): the gc runs the law\'s pass — a service\'s run its record dropped 25 days ago is gone, its listed run and its record stay');

  // ── THE FIVE REMOVERS: their verdicts theirs, the removal off the main thread ─────────────────────────────────────────
  lap('§W the removers through the worker');
  const arcId = 'jb-a1c0ffee';
  J1.archive = [{ id: arcId, kind: 'task', name: 'archived-one', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - 2 * DAY, endedAt: Date.now() - 2 * DAY }], archivedAt: Date.now() - DAY, archivedWhy: 'done' }, ...(J1.archive || [])];
  J1._writeArchive(J1.archive);
  const arcRun = seedRun(d1, arcId, Date.now() - 2 * DAY);
  // B-d24c (the .404 readings unit's hosted heavy shard, both tries: ok=true there=false): «the dir still there» right after the
  // call asserted an ORDER between two threads — the worker had already removed it. What is judged now is what the MAIN THREAD
  // DID during the ✕: every synchronous fs removal it called is recorded (none may touch the run's dir); the worker's removal is the next leg's
  const mainRm = [], FSRM = ['rmSync', 'rmdirSync', 'unlinkSync'], realRm = Object.fromEntries(FSRM.map((k) => [k, fs[k]]));
  for (const k of FSRM) fs[k] = function (p, ...a) { mainRm.push(String(p)); return realRm[k].call(this, p, ...a); };
  let rmA = null;
  try { rmA = await rmLanded(J1, arcId); } finally { Object.assign(fs, realRm); }   // the stub stays until the landing: its step (the dir handed to the worker) is the ✕'s too
  const byMain = mainRm.filter((p) => p === arcRun || p.startsWith(arcRun + path.sep) || p === path.dirname(arcRun));
  ok(gateOf(rmA) && gateOf(rmA.ok) && gateOf(rmA.landed) && gateOf(rmA.landed.ok) && !byMain.length, 'the ✕ answers its record\'s removal with no removal on the main thread — none of its fs removals touched the run\'s dir', `ok=${rmA && rmA.ok} landed=${JSON.stringify(rmA && rmA.landed)} main-thread removals there: ${JSON.stringify(byMain)}`);
  const gA = rmA && rmA.gone ? await rmA.gone : { notAsked: true };
  ok(typeof J1.logsGone === 'function' && gA.gone === true && !has(d1, 'job-logs', arcId), '…and logsGone() resolves once the remover\'s worker has removed it (the routes answer the person then)', gA);
  // a whole-dir verdict never takes a live run: the gc's leg (a) over a done task past 14 days with a live stray run
  const gcT = 'jb-9c0de0aa', live2 = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(live2);
  await until(() => PI.identityOf(live2.pid) != null, 3000);
  J1.jobs.set(gcT, { id: gcT, kind: 'task', name: 'done-long-ago', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - 30 * DAY, endedAt: Date.now() - 30 * DAY, exit: 0 }] });
  const gcDead = seedRun(d1, gcT, Date.now() - 30 * DAY), gcLive = seedRun(d1, gcT, Date.now() - 40 * DAY, { stamp: stampOf(live2.pid) });
  await gcAt(J1, Date.now());
  ok(!J1.jobs.has(gcT) && !has(gcDead) && verdictOf(has(gcLive)), 'the gc\'s leg (a): record gone, its finished run removed by the worker, a run whose wrapper lives kept');
  endOwn(live2, 'the live run of the gc leg'); await until(() => PI.aliveIdentity(stampOf(live2.pid) || { pid: live2.pid, starttime: -1 }) !== true, 3000); await sleep(50);
  await sweepAt(J1, Date.now() + 15 * DAY);
  ok(!has(gcLive) && !has(d1, 'job-logs', gcT), 'WHO REMOVES WHAT A WHOLE-DIR VERDICT LEFT: the law\'s pass — once that run ended and its newest file aged past the retention, its dir and the job dir no record names are gone');
  // a whole-dir removal the storage did not take (HELD) is owed: re-sent before the next pass
  if (typeof J1._logsRemover === 'function') {
  const realRm = J1._logsRemover(), arc3 = 'jb-a3c0ffee';
  J1._writeArchive([{ id: arc3, kind: 'task', name: 'archived-three', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - DAY, endedAt: Date.now() - DAY }], archivedAt: Date.now(), archivedWhy: 'done' }]);
  const arc3Run = seedRun(d1, arc3, Date.now() - DAY);
  J1._logsRm = { whole: async () => ({ error: 'held', held: true, gone: [] }), sweep: (...a) => realRm.sweep(...a), settled: () => realRm.settled(), busy: () => realRm.busy(), held: () => true, stop() { } };
  const gone3 = await goneOf(rmLanded(J1, arc3));
  ok(gateOf(gone3) && gone3.pending === true && gateOf(has(arc3Run)) && gateOf(J1._logsOwed) && verdictOf(J1._logsOwed.has(arc3)), 'a ✕ the remover could not do (HELD): answered false (the routes say logsPending), its dir owed', { gone3, dir: has(arc3Run), owed: !!(J1._logsOwed && J1._logsOwed.has(arc3)) });
  J1._logsRm = realRm; await sweepAt(J1, Date.now());
  ok(!has(d1, 'job-logs', arc3) && !J1._logsOwed.has(arc3), '…and the next pass re-sends it first: gone, nothing owed');
  } else ok(false, 'a ✕ the remover could not do is owed and re-sent (no remover on this tree)');
  // the ARCHIVE the hub has not loaded is read by the worker (never _loadArchive's synchronous read on the main thread)
  const arc2 = 'jb-a2c0ffee', arc2Ts = Date.now() - 20 * DAY;
  fs.writeFileSync(path.join(d1, 'jobs-archive.json'), JSON.stringify([{ id: arc2, kind: 'task', name: 'archived-two', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: arc2Ts, endedAt: arc2Ts + 1000 }], archivedAt: Date.now() - DAY, archivedWhy: 'done' }]));
  const arc2Run = seedRun(d1, arc2, arc2Ts, { ageMs: 20 * DAY }), arc2Dropped = seedRun(d1, arc2, arc2Ts - DAY, { ageMs: 21 * DAY });
  // row B-1ec1 slice C (主开发 r14702 (3), its gate's red): after the boot's first turn an archive not loaded is NOT READ YET — the pass
  // removes NOTHING and asks it OFF the loop; once that read answers (its own promise: a fact), the next pass's walk keeps the run it lists
  // and removes the run it dropped. Still never _loadArchive's synchronous read on the main thread: the file's synchronous reads counted
  J1.archive = null;
  const arcF = path.join(d1, 'jobs-archive.json'), rfa = fs.readFileSync; let syncArc = 0, heldFirst = null;
  fs.readFileSync = function (f, ...a) { if (String(f) === arcF) syncArc++; return rfa.call(this, f, ...a); };
  try {
    await sweepAt(J1, Date.now());
    heldFirst = has(arc2Run) && has(arc2Dropped);
    { const w = typeof J1.archiveRead === 'function' ? J1.archiveRead() : null; if (w) await w; }
    await sweepAt(J1, Date.now());
  } finally { fs.readFileSync = rfa; }
  ok(gateOf(heldFirst) && syncArc === 0 && gateOf(!!J1.archive) && gateOf(has(arc2Run)) && !has(arc2Dropped), 'an archive the hub has not loaded is NOT READ YET (row B-1ec1 slice C): the first pass removes nothing and asks it off the loop; at its answer the next pass keeps its listed run and removes its dropped run — and the main thread read it synchronously never', { heldFirst, syncArc, loaded: !!J1.archive });
  // …and one that cannot be read. The leg above LOADED the archive (the engine then judges by its own copy and never looks at the file), so it
  // is taken back to «not loaded» first: a pass before the read, the read's own torn answer awaited, a pass after it
  J1.archive = null;
  fs.writeFileSync(path.join(d1, 'jobs-archive.json'), '[{ torn');
  const orphanOld = seedRun(d1, 'jb-0e1a0001', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
  await sweepAt(J1, Date.now());
  const tornFirst = has(orphanOld);
  { const w = typeof J1.archiveRead === 'function' ? J1.archiveRead() : null; if (w) await w; }
  await sweepAt(J1, Date.now());
  const tornAside = fs.readdirSync(d1).filter((n) => /^jobs-archive\.json\.corrupt-\d+$/.test(n)).length;
  ok(gateOf(tornFirst) && tornAside === 1 && verdictOf(has(orphanOld)), 'an archive that cannot be read removes NOTHING (a record it names could be lost), before its read answers and after it answered torn (its bytes set aside)', { tornFirst, tornAside });
  fs.writeFileSync(path.join(d1, 'jobs-archive.json'), '[]');
  // A WEDGED CHILD: a storage call that never returns is an uninterruptible wait not even SIGKILL ends (a child cannot model it
  // on a local disk — a FIFO's open IS interruptible): B-323e — a stand-in for THE STARTER's run (the remover's one road) whose
  // child is killed at its bound and does not end. The batch times out ⇒ no second child beside it, the remover is HELD (said
  // once), and goes on once that child has ended (the starter's onLateExit)
  if (LS) {
    let started = 0, answer = false; const late = [];
    const standIn = (c, a, o) => { started++; const i = a.indexOf('--request'); if (i > 0) { try { fs.unlinkSync(path.join(a[2], a[i + 1])); } catch { } }
      if (!answer) { late.push(o.onLateExit); return Promise.resolve({ started: true, timedOut: true, code: null, signal: 'SIGKILL', stdout: '', stderr: '' }); }
      return Promise.resolve({ started: true, code: 0, signal: null, stdout: JSON.stringify({ removed: 0, entries: 0, more: false }) + '\n', stderr: '' }); };
    const alive = setInterval(() => { }, 50);   // a stand-in run holds no handle — the real starter's pipe keeps the loop up
    const said = [], R = LS.createRemover({ logsDir: path.join(tmp, 'nowhere'), log: (l) => said.push(l), timeoutMs: 150, wedgedMs: 300, runImpl: standIn });
    const a1 = await R.sweep({ keep: {}, cutoff: 0, max: 1, orphanDir: tmp });
    const a2 = await R.sweep({ keep: {}, cutoff: 0, max: 1, orphanDir: tmp });
    ok(gateOf(a1.error) && !a1.held && gateOf(/has not ended/.test(a1.partialUnknown || '')) && gateOf(a2.held) && started === 1 && verdictOf(R.held()), `a sweep past its timeout answers its timeout (never repeated; its count «unknown» while its child has not ended); its child is killed and does not end ⇒ HELD — the next batch answers at once and NO second child is started (${started} started)`);
    ok(said.filter((l) => /HELD/.test(l)).length === 1, 'the hold is said ONCE', said);
    answer = true; if (late[0]) late[0]();
    const a3 = await R.sweep({ keep: {}, cutoff: 0, max: 1, orphanDir: tmp });
    ok(!R.held() && !a3.error && started === 2 && verdictOf(said.some((l) => /has ended — removals go on/.test(l))), 'once the wedged child ends the remover goes on (a new child answers), and says so');
    R.stop(); clearInterval(alive);
  } else ok(false, 'a wedged child holds the remover (no remover on this tree)');
  // THE HUB'S EXIT NEVER WAITS FOR THE REMOVER (round 2): a process whose remover child is blocked in a storage call (a FIFO's
  // open that never returns) exits at once — a process exit joins its threads, never its children; the child goes when its call does
  // (B-323e: one batch a child through the starter — the starter ends it when the hub's pipe closes)
  if (LS) {
    const fifoX = path.join(tmp, 'exit.fifo'); execFileSync('mkfifo', [fifoX]);
    const blockF = path.join(tmp, 'block-child.cjs');
    const markX = path.join(tmp, 'exit-child-at-fifo');   // r1283 (7): the child's own mark, written just before it opens the FIFO
    fs.writeFileSync(blockF, `const fs = require('fs'); fs.writeFileSync(${JSON.stringify(markX)}, String(process.pid)); fs.openSync(${JSON.stringify(fifoX)}, 'r'); process.stdout.write(JSON.stringify({ removed: 0, more: false }) + '\\n');\n`);   // B-323e: a one-batch child, blocked at its start
    const hubF = path.join(tmp, 'exiting-hub.cjs');
    fs.writeFileSync(hubF, `const LS = require(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep.js'))}); const R = LS.createRemover({ logsDir: ${JSON.stringify(path.join(tmp, 'exit-logs'))}, workerPath: ${JSON.stringify(blockF)} });\nR.sweep({ keep: {}, cutoff: 0, max: 1 }); const fs = require('fs'); const w = setInterval(() => { if (!fs.existsSync(${JSON.stringify(markX)})) return; clearInterval(w); setTimeout(() => { R.stop(); const t = Date.now(); process.on('exit', () => process.stderr.write('EXIT ' + (Date.now() - t) + '\\n')); process.exit(0); }, 50); }, 10);   // r1283 (7): it stops once its child is AT the FIFO (its mark), never after a fixed wait\n`);
    const t0 = Date.now();
    const r = await new Promise((resolve) => { const c = spawn(process.execPath, [hubF], { stdio: ['ignore', 'ignore', 'pipe'] }); let err = ''; c.stderr.on('data', (d) => { err += d; }); const k = setTimeout(() => endOwn(c, 'a hub that did not end in 6 s'), 6000); c.on('exit', (code, sig) => { clearTimeout(k); resolve({ code, sig, err, ms: Date.now() - t0 }); }); });
    // B-323e (the fresh read's weak leg): the hub's exit closes the starter's pipe and the starter ends the children it holds — no
    // reader is left on the FIFO (ENXIO); one still there is released here and the leg says so
    await sleep(300);
    let readerLeft = null; try { const fd = fs.openSync(fifoX, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); fs.closeSync(fd); readerLeft = true; } catch (e) { readerLeft = e && e.code === 'ENXIO' ? false : null; }
    ok(gateOf(fs.existsSync(markX)) && readerLeft === false, `B-323e: …and the starter ended the child blocked in its storage call once the hub's pipe closed (it reached the FIFO: ${fs.existsSync(markX)}; no reader left on its FIFO${readerLeft ? ' — ONE WAS: it outlived its hub' : ''})`);
    ok(r.code === 0 && !r.sig && verdictOf(/EXIT \d+/.test(r.err)), `THE HUB'S EXIT NEVER WAITS FOR THE REMOVER: with its child blocked in a storage call, the process exits BY ITSELF (code ${r.code}${r.sig ? ', killed by the leg\'s 6 s backstop — it waited' : ''}; a thread there holds the exit until the backstop)`);
  }

  // ── §G THE GUARDS, EACH DRIVEN (round 2 §2: nine mutants left the suite green while a deletion changed) ───────────────
  lap('§G the guards');
  if (LS) {
    const g = path.join(tmp, 'guards'), GL = path.join(g, 'job-logs'), out = path.join(tmp, 'outside');
    fs.mkdirSync(GL, { recursive: true }); fs.mkdirSync(out, { recursive: true });
    const OLD = Date.now() - 40 * DAY, age = (p, ms) => { const t = (Date.now() - ms) / 1000; fs.utimesSync(p, t, t); };
    const canary = (name) => { const c = path.join(out, name), r = path.join(c, String(OLD)); fs.mkdirSync(r, { recursive: true }); fs.writeFileSync(path.join(r, 'pid.json'), JSON.stringify(deadStamp())); fs.writeFileSync(path.join(c, 'person.txt'), 'mine'); for (const f of [path.join(r, 'pid.json'), path.join(c, 'person.txt')]) age(f, 40 * DAY); return c; };
    const intact = (c) => has(c, 'person.txt') && has(c, String(OLD), 'pid.json');
    const seedAt = (dir, files = { 'pid.json': JSON.stringify(deadStamp()), 'current.log': 'x\n' }) => { fs.mkdirSync(dir, { recursive: true }); for (const [f, b] of Object.entries(files)) { fs.writeFileSync(path.join(dir, f), b); age(path.join(dir, f), 30 * DAY); } return dir; };
    const R = LS.createRemover({ logsDir: GL, procRoot: path.join(tmp, 'no-proc-here') });   // /proc unreadable ⇒ no evidence: an unjudgeable stamp is KEPT (§5)
    // 1. links: a linked job dir under the sweep; a linked run dir inside an unnamed job dir — the canaries outside stay whole
    const c1 = canary('c1'), c2 = canary('c2');
    fs.symlinkSync(c1, path.join(GL, 'jb-11110001'));
    fs.mkdirSync(path.join(GL, 'jb-11110002')); fs.symlinkSync(path.join(c2, String(OLD)), path.join(GL, 'jb-11110002', String(OLD + 1))); { const t = (Date.now() - 30 * DAY) / 1000; fs.lutimesSync(path.join(GL, 'jb-11110002', String(OLD + 1)), t, t); }
    // 2. names that are not the sweep's, aged 30 days
    const bk = seedAt(path.join(GL, 'backup', String(OLD))); fs.mkdirSync(path.join(GL, 'lost+found')); age(path.join(GL, 'lost+found'), 30 * DAY);
    const hexRun = seedAt(path.join(GL, 'jb-11110003', '0x10')), expRun = seedAt(path.join(GL, 'jb-11110003', '1e3'));
    // 3. stamps that cannot be judged — and a dead run sorted AFTER the null stamp (a stamp of any shape never stops the walk)
    const J5 = path.join(GL, 'jb-11110005'), stampFile = path.join(out, 'dead-stamp.json'); fs.writeFileSync(stampFile, JSON.stringify(deadStamp()));
    const stDir = seedAt(path.join(J5, String(OLD + 1)), { 'current.log': 'x\n' }); fs.mkdirSync(path.join(stDir, 'pid.json')); age(path.join(stDir, 'pid.json'), 30 * DAY);
    const stLink = seedAt(path.join(J5, String(OLD + 2)), { 'current.log': 'x\n' }); fs.symlinkSync(stampFile, path.join(stLink, 'pid.json')); { const t = (Date.now() - 30 * DAY) / 1000; fs.lutimesSync(path.join(stLink, 'pid.json'), t, t); }   // old ENTRIES: only the stamp's judge decides
    const stObj = seedAt(path.join(J5, String(OLD + 3)), { 'pid.json': '{}', 'current.log': 'x\n' });
    const stNull = seedAt(path.join(J5, String(OLD + 4)), { 'pid.json': 'null', 'current.log': 'x\n' });
    const deadAfter = seedAt(path.join(J5, String(OLD + 5)));
    const stNoStart = seedAt(path.join(J5, String(OLD + 6)), { 'pid.json': JSON.stringify({ pid: process.pid }), 'current.log': 'x\n' });
    const stPid1 = seedAt(path.join(J5, String(OLD + 7)), { 'pid.json': JSON.stringify({ pid: 1 }), 'current.log': 'x\n' });
    // 4. a run whose only young file sits two levels down
    const nested = seedAt(path.join(GL, 'jb-11110006', String(OLD))); fs.mkdirSync(path.join(nested, 'a', 'b'), { recursive: true }); fs.writeFileSync(path.join(nested, 'a', 'b', 'young.txt'), 'now'); age(path.join(nested, 'a'), 30 * DAY);
    // 5. a YOUNG empty unnamed job dir (a spawn between its two mkdirs) and an old empty NAMED one
    fs.mkdirSync(path.join(GL, 'jb-11110007')); fs.mkdirSync(path.join(GL, 'jb-11110008')); age(path.join(GL, 'jb-11110008'), 30 * DAY);
    const gAns = await R.sweep({ keep: { named: ['jb-11110008'], listed: [], skeleton: [], held: [] }, cutoff: Date.now() - 14 * DAY, max: 1000 });
    ok(!gAns.error && gateOf(intact(c1)) && verdictOf((() => { try { return fs.lstatSync(path.join(GL, 'jb-11110001')).isSymbolicLink(); } catch { return false; } })()), 'a job dir that is a LINK is never walked: the canary outside the tree is whole, the link stays');
    const isLink = (p) => { try { return fs.lstatSync(p).isSymbolicLink(); } catch { return false; } };
    ok(gateOf(intact(c2)) && verdictOf(isLink(path.join(GL, 'jb-11110002', String(OLD + 1)))), 'a run dir that is a LINK is never the sweep\'s: the link stays, the canary it points at is whole');
    ok(gateOf(has(bk)) && gateOf(has(GL, 'lost+found')) && gateOf(has(hexRun)) && verdictOf(has(expRun)), 'names that are not the sweep\'s stay at 30 days: backup/<ts>, lost+found, 0x10 and 1e3 inside a job dir');
    ok(gateOf(has(stDir)) && gateOf(has(stLink)) && gateOf(has(stObj)) && gateOf(has(stNull)) && gateOf(has(stNoStart)) && verdictOf(has(stPid1)), 'stamps that cannot be judged keep their run: a directory, a link to a dead stamp (never followed), {}, null, a pid without a start time, pid 1');
    ok(!has(deadAfter), 'a dead run sorted AFTER the null stamp is removed in the same pass (a stamp of any shape never stops the walk)');
    ok(verdictOf(has(nested)), 'a run whose only young file is two levels down stays (its newest entry is its age, at any depth)');
    ok(gateOf(has(GL, 'jb-11110007')) && verdictOf(has(GL, 'jb-11110008')), 'a young empty unnamed job dir stays (a spawn between its mkdirs); an empty job dir a record names stays');
    // 6. whole() ALONE over a link (its own guard — a second door out of the tree) and over a job dir holding a run link
    const c3 = canary('c3'), c4 = canary('c4');
    fs.symlinkSync(c3, path.join(GL, 'jb-11110009'));
    fs.mkdirSync(path.join(GL, 'jb-1111000a')); fs.symlinkSync(path.join(c4, String(OLD)), path.join(GL, 'jb-1111000a', String(OLD)));
    const wAns = await R.whole(['jb-11110009', 'jb-1111000a']);
    ok(gateOf(intact(c3)) && !fs.existsSync(path.join(GL, 'jb-11110009')) && verdictOf((wAns.gone || []).includes('jb-11110009')), 'whole() over a job dir that is a LINK unlinks the link alone (as the release did) — the canary outside is whole, the id is gone');
    ok(gateOf(intact(c4)) && !has(GL, 'jb-1111000a'), 'whole() over a job dir holding a run LINK unlinks the link alone — its target stays whole');
    // 7. «KEPT UNTIL EVIDENCE», NO CLOCK (round 3 §5): an unjudgeable stamp's run is removed only when NO running process's argv
    // names its run dir (the wrapper, its one writer, by the trailing components job-logs/<id>/<runTs>); a stamp that says THIS boot
    // is never evidence of an end; /proc unreadable ⇒ kept; another instance's wrapper of the same id + stamp keeps ours
    const GE = path.join(g, 'evidence', 'job-logs'), JE = path.join(GE, 'jb-1111000e'); fs.mkdirSync(JE, { recursive: true });   // a data dir's own job-logs/ (the argv is matched by job-logs/<id>/<runTs>)
    const evNamed = seedAt(path.join(JE, String(OLD + 1)), { 'pid.json': '{}', 'current.log': 'x\n' });
    const evStranger = seedAt(path.join(JE, String(OLD + 2)), { 'pid.json': '{}', 'current.log': 'x\n' });
    const evNone = seedAt(path.join(JE, String(OLD + 3)), { 'pid.json': '{}', 'current.log': 'x\n' });
    const evThisBoot = seedAt(path.join(JE, String(OLD + 4)), { 'pid.json': JSON.stringify({ pid: process.pid, bootId: PI.bootIdOf() }), 'current.log': 'x\n' });   // no starttime: unknown identity — but THIS boot
    const holdArgv = (p) => { const c = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', p], { stdio: 'ignore' }); kids.push(c); return c; };
    const nm = holdArgv(evNamed + '/spec.' + (OLD + 1) + '.json');   // the wrapper's own second argument: <ctlDir>/spec.<runTs>.json
    const st2 = holdArgv('/elsewhere/a-copied/data/job-logs/jb-1111000e/' + (OLD + 2));   // ANOTHER instance's wrapper, the same id + stamp
    await until(() => { try { return fs.readFileSync(`/proc/${st2.pid}/cmdline`, 'latin1').includes('jb-1111000e'); } catch { return false; } }, 3000, 10);
    const RE = LS.createRemover({ logsDir: GE });
    await RE.sweep({ keep: { named: [], listed: [], skeleton: [], held: [] }, cutoff: Date.now() + 1, max: 100 });
    ok(gateOf(has(evNamed)) && !has(evNone), 'KEPT UNTIL EVIDENCE, NO CLOCK: an unjudgeable stamp\'s run named by a running process\'s argv is KEPT; with no process naming it, it goes');
    ok(verdictOf(has(evStranger)), 'the stranger\'s side: another instance\'s wrapper with the same job id and run stamp (a copied data dir) KEEPS our run — the safe side');
    ok(verdictOf(has(evThisBoot)), 'a stamp that says THIS boot (its boot id) is never evidence of an end, even with no process naming it');
    endOwn(nm, 'the process that names the run'); endOwn(st2, 'the process of another instance'); await until(() => { try { fs.statSync('/proc/' + nm.pid); return false; } catch { return true; } }, 3000, 10);
    const JW2 = path.join(GE, 'jb-1111000f'); const wObj = seedAt(path.join(JW2, String(OLD)), { 'pid.json': '{}', 'current.log': 'x\n' });
    const wAns2 = await RE.whole(['jb-1111000f']);
    ok(!has(JW2) && verdictOf((wAns2.gone || []).includes('jb-1111000f')), '…and a whole-dir verdict takes such a run too when nothing names it (the release removed it; round 1 kept it for ever)');
    const RX = LS.createRemover({ logsDir: GE, procRoot: path.join(tmp, 'no-proc-here') });
    const evNoProc = seedAt(path.join(JE, String(OLD + 5)), { 'pid.json': '{}', 'current.log': 'x\n' });
    await RX.sweep({ keep: { named: [], listed: [], skeleton: [], held: [] }, cutoff: Date.now() + 1, max: 100 });
    ok(verdictOf(has(evNoProc)), 'THE SAFE SIDE, PINNED: a /proc that cannot be listed is no evidence — the unjudgeable run is KEPT');
    RX.stop();
    RE.stop();
    R.stop();
  } else ok(false, 'the guards are driven (no remover on this tree)');


  // ── §H «NO RECORD NAMES IT» IS A FACT THE HUB HOLDS (round 2 law 1): a set-aside or unread record store holds the pass ──
  lap('§H the held fact');
  {
    const W = require(path.join(ROOT, 'src/store-writer.js'));
    const tornArchive = (dir, id, ts) => fs.writeFileSync(path.join(dir, 'jobs-archive.json'), `[{"id":"${id}","kind":"task","runs":[{"startedAt":${ts}`);
    const setAsides = (dir) => fs.readdirSync(dir).filter((n) => /\.corrupt-/.test(n));
    const heldItems = (items) => items.filter((n) => n && n.fact === 'records-held');
    // H1 THE HOURLY ROAD: the gc's own leg loads the torn archive first (the product sets it aside), then the law's pass
    const h1 = mkDir('h1'); const a1Ts = Date.now() - 20 * DAY; tornArchive(h1, 'jb-a4c0ffee', a1Ts);
    const h1Listed = seedRun(h1, 'jb-a4c0ffee', a1Ts, { ageMs: 20 * DAY }), h1Orphan = seedRun(h1, 'jb-0e1a0002', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH1, logs: LH1, items: IH1 } = boot(h1);
    await gcAt(JH1, Date.now()); await gcAt(JH1, Date.now());
    ok(setAsides(h1).length === 1 && gateOf(has(h1Listed)) && verdictOf(has(h1Orphan)), 'THE HOURLY ROAD: the gc sets the torn archive aside, and its law\'s pass removes NOTHING (the set-aside bytes could name any run)', { setAside: setAsides(h1), listed: has(h1Listed), orphan: has(h1Orphan) });
    ok(LH1.filter((l) => /job-logs clean-up HELD: jobs-archive\.json\.corrupt-\d+ in the data dir/.test(l)).length === 1, 'the hold is said ONCE in the journal over two passes');
    ok(heldItems(IH1).length === 1 && gateOf(/could not be read/.test(heldItems(IH1)[0].words.key)) && verdictOf(/jobs-archive\.json\.corrupt-\d+$/.test(heldItems(IH1)[0].words.params.file)), 'ONE For-you item, filed at the set-aside: «Job records in <file> could not be read» first, the clean-up second');
    // H2 ANY LOAD FIRST: one archive list (the panel, an agent route) before a pass
    const h2 = mkDir('h2'); tornArchive(h2, 'jb-a5c0ffee', a1Ts);
    const h2Listed = seedRun(h2, 'jb-a5c0ffee', a1Ts, { ageMs: 20 * DAY }), h2Orphan = seedRun(h2, 'jb-0e1a0003', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH2 } = boot(h2);
    JH2.archivedList(); await sweepAt(JH2, Date.now());
    ok(gateOf(has(h2Listed)) && verdictOf(has(h2Orphan)), 'A LIST FIRST, THEN A PASS: nothing removed');
    // H3 PASS, THEN GC: the first pass refuses the torn file, the gc in the same process sets it aside — still nothing
    const h3 = mkDir('h3'); tornArchive(h3, 'jb-a6c0ffee', a1Ts);
    const h3Listed = seedRun(h3, 'jb-a6c0ffee', a1Ts, { ageMs: 20 * DAY }), h3Orphan = seedRun(h3, 'jb-0e1a0004', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH3 } = boot(h3);
    await sweepAt(JH3, Date.now()); const afterPass = has(h3Listed) && has(h3Orphan);
    await gcAt(JH3, Date.now());
    ok(gateOf(afterPass) && gateOf(has(h3Listed)) && gateOf(has(h3Orphan)) && setAsides(h3).length === 1, 'A PASS, THEN THE GC: the pass refuses the torn file, the gc sets it aside, and its pass removes nothing');
    // H4 THE STORE, ACROSS A RESTART: a torn jobs.json (a live service listing a 20-day-old run) → skeletons at boot 1, WRITTEN
    // BACK (B-ef97; the release kept them in memory only and boot 2 loaded an empty store) → boot 2 lists them; its boot pass
    // removes nothing while the set-aside file is there; moved ⇒ resumes (a skeleton's own dir stays: a record names it)
    const h4 = mkDir('h4'); const s4Ts = Date.now() - 20 * DAY;
    fs.writeFileSync(path.join(h4, 'jobs.json'), `[{"id":"jb-5e7f1ce4","kind":"service","state":"up","runs":[{"startedAt":${s4Ts}},{"startedAt":${Date.now()}`);
    const h4Run = seedRun(h4, 'jb-5e7f1ce4', s4Ts, { ageMs: 20 * DAY });
    const { jm: A4, items: IA4 } = boot(h4);
    if (A4._logsStateP) await A4._logsStateP;
    await W.storeWriter().durable(path.join(h4, 'jobs-logs-sweep.json'));
    const scItems = IA4.filter((n) => n && n.fact === 'store-corrupt');
    ok(scItems.length === 1 && gateOf(/old job logs are not cleaned up until that file is moved or deleted/.test(scItems[0].words.key)) && verdictOf(/jobs\.json\.corrupt-\d+$/.test(scItems[0].words.params.file)), 'ONE CAUSE, ONE ITEM: the torn store\'s own For-you item names the set-aside file and says the clean-up holds');
    A4.shutdown();
    const h4Orphan = seedRun(h4, 'jb-0e1a0004', Date.now() - 30 * DAY, { ageMs: 30 * DAY });   // after boot 1: no skeleton names it
    const { jm: B4, logs: LB4, items: IB4 } = boot(h4, { bootDelayMs: 20 });
    await until(() => B4._logsState && B4._logsState.last || LB4.some((l) => /HELD/.test(l)), 5000, 10); await settle(B4);
    ok(B4.jobs.size === 1 && !!(LS && LS.isSkeleton(B4.jobs.get('jb-5e7f1ce4'))) && gateOf(has(h4Run)) && gateOf(has(h4Orphan)) && verdictOf(LB4.some((l) => /job-logs clean-up HELD: jobs\.json\.corrupt-\d+/.test(l))), 'AFTER A RESTART the skeletons are still listed (B-ef97: written back at boot 1) — and the boot pass removes NOTHING: the set-aside file is the fact, on disk', { jobs: B4.jobs.size, run: has(h4Run) });
    ok(heldItems(IB4).length === 0 && IB4.filter((n) => n && n.fact === 'store-corrupt').length === 0, '…and nothing is said twice across the restart (the file\'s item is «said» in the record, written durably)');
    const moved = path.join(tmp, 'moved-by-a-person'); fs.mkdirSync(moved, { recursive: true });
    for (const f of setAsides(h4)) fs.renameSync(path.join(h4, f), path.join(moved, f));
    await sweepAt(B4, Date.now());
    ok(gateOf(has(h4Run)) && !has(h4Orphan) && verdictOf(LB4.some((l) => /job-logs clean-up resumes/.test(l))), 'the file MOVED by a person lifts the hold by itself: the next pass removes what no record lists, and says it resumes');
    // H5 A PARSED ARCHIVE THAT IS NOT A LIST: set aside like a torn one (the release read it as [] and kept no bytes) — held
    const h5 = mkDir('h5'); fs.writeFileSync(path.join(h5, 'jobs-archive.json'), '{"records":[]}');
    const h5Orphan = seedRun(h5, 'jb-0e1a0005', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH5 } = boot(h5);
    await sweepAt(JH5, Date.now()); const h5Worker = has(h5Orphan);
    JH5._loadArchive(); await sweepAt(JH5, Date.now());
    ok(gateOf(h5Worker) && setAsides(h5).length === 1 && verdictOf(has(h5Orphan)), 'an archive that parses to a non-list: the worker refuses it, the load sets it aside (bytes kept), the pass removes nothing');
    const h5b = mkDir('h5b'); fs.writeFileSync(path.join(h5b, 'jobs-archive.json'), '"not a list"');
    const h5bOrphan = seedRun(h5b, 'jb-0e1a0015', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH5b } = boot(h5b); await sweepAt(JH5b, Date.now());
    ok(verdictOf(has(h5bOrphan)), 'the worker refuses an archive that parses to a non-list even when it iterates (a JSON string) — nothing removed');
    // H5c READ FIRST, THEN ASK WHETHER ANYTHING WAS SET ASIDE (round 3 §2): the child's archive read is held open until the main
    // thread sets the torn archive aside (a list) — or sets it aside AND writes a fresh one in the same call (the archive sweep)
    for (const scene of ['race', 'race-write']) {
      const hr = mkDir('h-' + scene), fl = path.join(tmp, 'flags-' + scene); fs.mkdirSync(fl, { recursive: true });
      const aTs = Date.now() - 25 * DAY, AF2 = path.join(hr, 'jobs-archive.json');
      const full = JSON.stringify([{ id: 'jb-a8ace001', kind: 'task', name: 'arc', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: aTs, endedAt: aTs + 9e3 }], archivedAt: Date.now() - DAY, archivedWhy: 'done' }]);
      fs.writeFileSync(AF2, full.slice(0, full.length - 11));   // torn
      const listedR = seedRun(hr, 'jb-a8ace001', aTs, { ageMs: 24 * DAY }), orphanR = seedRun(hr, 'jb-0e1a00a8', Date.now() - 40 * DAY, { ageMs: 39 * DAY });
      if (scene === 'race-write') fs.writeFileSync(path.join(hr, 'jobs.json'), JSON.stringify([{ id: 'jb-d0e00001', kind: 'task', name: 'due', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - 3 * DAY, endedAt: Date.now() - 3 * DAY, exit: 0 }] }]));
      const blockW = path.join(tmp, 'block-archive-' + scene + '.cjs');
      fs.writeFileSync(blockW, `const fs = require('fs'); const rf = fs.readFileSync; const sab = new Int32Array(new SharedArrayBuffer(4));\nfs.readFileSync = function (p, ...a) { if (String(p) === ${JSON.stringify(AF2)} && !fs.existsSync(${JSON.stringify(path.join(fl, 'go'))})) { rf.call(fs, '/proc/self/stat'); fs.writeFileSync(${JSON.stringify(path.join(fl, 'at-read'))}, '1'); const t = Date.now() + 8000; while (!fs.existsSync(${JSON.stringify(path.join(fl, 'go'))}) && Date.now() < t) Atomics.wait(sab, 0, 0, 10); } return rf.call(this, p, ...a); };\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
      let doneH = 1e5;   // nothing is due at the boot: the set-aside (+ fresh write) happens only at the leg's own call
      const { jm: JR, logs: LR } = boot(hr, { workerPath: blockW }, { archivePolicy: () => ({ doneAfterHours: doneH, failedAfterDays: 7 }) });
      const asideAtBoot = fs.readdirSync(hr).some((n) => /\.corrupt-/.test(n));
      if (typeof JR.sweepLogs !== 'function') { ok(false, `${scene}: the set-aside is asked after the reads (no law on this tree)`); continue; }
      JR.archive = null;   // the boot did not load it: the child reads the file
      const passP = JR.sweepLogs({ why: 'tick' });
      await until(() => has(fl, 'at-read'), 8000, 5);
      if (scene === 'race') JR.archivedList(); else { doneH = 24; await until(() => !!JR._turned, 2000, 5); await (JR.archiveRead() || null); await (JR.archiveReady({ now: Date.now() }) || null); JR.archiveSweep({ now: Date.now(), why: 'tick' }); }   // the set-aside (+ a fresh write) while the child reads (row B-1ec1 slice A: the due record's process record read first, as the pass reads it; slice C, 主开发 r16173: the archive's own first read before it, one not read yet refuses every sweep)
      fs.writeFileSync(path.join(fl, 'go'), '1');
      await passP; await settle(JR);
      if (scene === 'race-write') await W8w().storeWriter().durable(AF2);   // B-0248 step 3: the fresh archive write lands on the store writer (later than the call)
      ok(!asideAtBoot && gateOf(has(listedR)) && gateOf(has(orphanR)) && gateOf(LR.some((l) => /job-logs clean-up HELD: jobs-archive\.json\.corrupt-/.test(l))) && (scene === 'race' || verdictOf(fs.existsSync(AF2))), `READ FIRST, THEN ASK (${scene}): a set-aside made while the child read${scene === 'race-write' ? ' — and a fresh archive written in the same call' : ''} holds the pass; nothing removed`);
    }
    // H5d A RECORD THAT CANNOT BE READ HOLDS, IT NEVER THROWS THE PASS (round 3 §3): `runs` as an object, a number, a string —
    // in the store and in the archive; the hourly gc completes its other work (a done task past 14 days collected beside them)
    {
      const hu = mkDir('h5d'); const uTs = Date.now() - 30 * DAY;
      const rec = (id, runs, extra = {}) => ({ id, kind: 'task', name: id, state: 'done', owner, access: { view: 'all', control: 'session' }, runs, ...extra });
      fs.writeFileSync(path.join(hu, 'jobs.json'), JSON.stringify([rec('jb-0b1ec701', { a: { startedAt: uTs } }), rec('jb-0b1ec702', 7), rec('jb-d0e5d0e5', [{ startedAt: uTs - 1000, endedAt: Date.now() - 15 * DAY, exit: 0 }])]));
      fs.writeFileSync(path.join(hu, 'jobs-archive.json'), JSON.stringify([rec('jb-0b1ec703', 'not runs', { archivedAt: Date.now() - DAY, archivedWhy: 'done' })]));
      const u1 = seedRun(hu, 'jb-0b1ec701', uTs, { ageMs: 30 * DAY }), u2 = seedRun(hu, 'jb-0b1ec702', uTs, { ageMs: 30 * DAY }), u3 = seedRun(hu, 'jb-0b1ec703', uTs, { ageMs: 30 * DAY }), gcDone = seedRun(hu, 'jb-d0e5d0e5', uTs - 1000, { ageMs: 15 * DAY });
      const { jm: JU, logs: LU } = boot(hu);
      let threw = null; try { await gcAt(JU, Date.now()); await gcAt(JU, Date.now()); } catch (e) { threw = e; }
      ok(!threw && gateOf(has(u1)) && gateOf(has(u2)) && verdictOf(has(u3)), 'A RECORD THAT CANNOT BE READ HOLDS: `runs` as an object, a number, a string (store and archive) — every dir of that job is kept, and the gc never throws');
      ok(!JU.jobs.has('jb-d0e5d0e5') && !has(gcDone), '…and the hourly gc completes its OTHER work beside them (a done task past 14 days collected)');
      ok(verdictOf(['jb-0b1ec701', 'jb-0b1ec702', 'jb-0b1ec703'].every((id) => LU.filter((l) => l.includes(`the record ${id} lists its runs in a shape that cannot be read`)).length === 1)), 'each such record is said ONCE in the journal, by its id');
    }
    // H6 A READ THAT FAILED WITH NO SET-ASIDE (a stand-in in code: EIO on the read, the rename refused) — this process holds,
    // and the next pass reads the file again in the worker: a read that succeeds keeps its records by itself
    const h6 = mkDir('h6'); const a6Ts = Date.now() - 20 * DAY;
    fs.writeFileSync(path.join(h6, 'jobs-archive.json'), JSON.stringify([{ id: 'jb-a7c0ffee', kind: 'task', state: 'done', runs: [{ startedAt: a6Ts, endedAt: a6Ts + 1 }] }]));
    const h6Listed = seedRun(h6, 'jb-a7c0ffee', a6Ts, { ageMs: 20 * DAY }), h6Orphan = seedRun(h6, 'jb-0e1a0006', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: JH6, logs: LH6 } = boot(h6);
    const AF = path.join(h6, 'jobs-archive.json'), rf = fs.readFileSync, rn = fs.renameSync;
    fs.readFileSync = function (f, ...a) { if (String(f) === AF) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf.call(this, f, ...a); };
    fs.renameSync = function (f, ...a) { if (String(f) === AF) throw Object.assign(new Error('EIO: i/o error, rename'), { code: 'EIO' }); return rn.call(this, f, ...a); };
    let calls6 = []; try { calls6 = callsDuring(h6, () => { JH6.archive = null; JH6._loadArchive(); }); } finally { fs.readFileSync = rf; fs.renameSync = rn; }
    const heldAtOnce6 = !!(JH6._logsNoteOwed && JH6._logsNoteOwed.archive);
    if (JH6._logsNoteP) await JH6._logsNoteP;
    const notes6 = () => fs.readdirSync(h6).filter((n) => /corrupt-unread/.test(n));
    ok(gateOf(JH6._logsUnread) && JH6._logsUnread.archive === 'EIO' && gateOf(heldAtOnce6) && notes6().length === 1 && notes6()[0] === 'jobs-archive.json.corrupt-unread' && JH6.archive.length === 0, 'round 4 §1 + §2: an EIO read whose set-aside also failed HOLDS this process before the load returns, and the remover\'s child writes the archive\'s ONE note `jobs-archive.json.corrupt-unread`');
    ok(calls6.map((c) => c[0]).join() === 'readFileSync', `round 4 §3 + B-f276: the failed load on the MAIN THREAD makes its read alone — no existsSync, no rename of bytes it could not read (the release set the live archive aside here), no listing, no note write (${calls6.map((c) => c[0]).join(', ')})`);
    const w6 = JH6._writeArchive([]);   // THE HUB'S OWN OVERWRITE (the boot sweep, any save) — B-f276: refused while the archive is unread
    ok(gateOf(w6) && w6.ok === false && gateOf(/could not be read \(EIO\) — it is not written over until a read answers/.test(w6.error)) && verdictOf(fs.readFileSync(AF, 'utf8').includes('jb-a7c0ffee')), 'B-f276: the hub\'s own write over the unread archive is REFUSED — the file keeps its records', w6);
    await sweepAt(JH6, Date.now()); await sweepAt(JH6, Date.now());
    ok(gateOf(has(h6Listed)) && verdictOf(has(h6Orphan)), 'THE HOLD HAS A FILE: a read now SUCCEEDS — and the pass still removes NOTHING (the note holds it)');
    fs.writeFileSync(AF, JSON.stringify([{ id: 'jb-a7c0ffee', kind: 'task', state: 'done', runs: [{ startedAt: a6Ts, endedAt: a6Ts + 1 }] }]));   // a person restores the records…
    for (const n of notes6()) fs.renameSync(path.join(h6, n), path.join(tmp, n + '.h6'));   // …and moves the note
    await sweepAt(JH6, Date.now());
    ok(gateOf(has(h6Listed)) && !has(h6Orphan), 'lifted ONLY by a person moving the note: the file\'s records (re-read by the child, memory holds none) keep their run, a run no record names goes');
    ok(LH6.filter((l) => /archive could not be read: EACCES/.test(l)).length <= 1, 'the same failure is said once, not every pass');
    // H6b THE RESTART ROAD (round 3 §1): an EIO at boot leaves a note; the hub's own overwrite; a NEW engine loads the hub-written
    // file cleanly — its boot pass removes nothing (the note is on disk), for the archive and for the store
    for (const which of ['archive', 'store']) {
      const hr = mkDir('h6b-' + which), rT = Date.now() - 20 * DAY;
      const SF2 = path.join(hr, which === 'archive' ? 'jobs-archive.json' : 'jobs.json');
      fs.writeFileSync(SF2, JSON.stringify([{ id: 'jb-4e5ta' + (which === 'archive' ? 'a01' : 's01'), kind: which === 'archive' ? 'task' : 'service', state: which === 'archive' ? 'done' : 'up', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: rT, endedAt: rT + 1 }], ...(which === 'archive' ? { archivedAt: Date.now() - DAY, archivedWhy: 'done' } : {}) }]));
      const rRun = seedRun(hr, 'jb-4e5ta' + (which === 'archive' ? 'a01' : 's01'), rT, { ageMs: 20 * DAY });
      const ex = fs.existsSync, rf2 = fs.readFileSync;
      fs.readFileSync = function (f, ...a) { if (String(f) === SF2) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf2.call(this, f, ...a); };
      fs.existsSync = function (f, ...a) { if (String(f) === SF2) return false; return ex.call(this, f, ...a); };
      let J1r; try { J1r = boot(hr).jm; if (which === 'archive') { J1r.archive = null; J1r._loadArchive(); } } finally { fs.readFileSync = rf2; fs.existsSync = ex; }
      if (which === 'archive') J1r._writeArchive([]); else { J1r._dirty = true; J1r._save(); }   // the hub's own overwrite: its empty list
      J1r.shutdown();
      const { jm: J2r, logs: L2r } = boot(hr, { bootDelayMs: 20 });
      await until(() => L2r.some((l) => /job-logs clean-up HELD/.test(l)), 5000, 10); await settle(J2r);
      ok(gateOf(has(rRun)) && verdictOf(L2r.some((l) => new RegExp('HELD: ' + path.basename(SF2).replace(/\./g, '\\.') + '\\.corrupt-unread\\b').test(l))), `THE RESTART ROAD (${which}): the next engine loads the hub-written file cleanly, and its boot pass removes NOTHING — the note on disk holds it`);
    }
    // H6c THE ARCHIVE'S RENAME ALONE FAILS (no second fault): a torn archive whose set-aside rename is refused — its bytes are COPIED
    // aside, the copy holds the pass, the item names the copy (a name, never a path)
    {
      const ha = mkDir('h6c'); const AF3 = path.join(ha, 'jobs-archive.json'); fs.writeFileSync(AF3, '[{"id":"jb-a8c0ffe9","runs":[{"startedAt":1');
      const haRun = seedRun(ha, 'jb-0e1a00c9', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      const { jm: JA, items: IA } = boot(ha);
      const rn2 = fs.renameSync; fs.renameSync = function (f, ...a) { if (String(f) === AF3) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn2.call(this, f, ...a); };
      try { JA.archive = null; JA._loadArchive(); } finally { fs.renameSync = rn2; }
      await sweepAt(JA, Date.now());
      const copies = fs.readdirSync(ha).filter((n) => /^jobs-archive\.json\.corrupt-\d+$/.test(n));
      const it6 = IA.find((n) => n && n.fact === 'records-held');
      ok(copies.length === 1 && fs.readFileSync(path.join(ha, copies[0]), 'utf8') === fs.readFileSync(AF3, 'utf8') && gateOf(has(haRun)) && gateOf(it6) && it6.words.params.file === copies[0], 'THE ARCHIVE\'S RENAME ALONE FAILS: its bytes are COPIED aside, the copy holds the pass, and the item names the copy (a name, never a path)');
    }
    // H6d THREE RESTARTS THROUGH ONE TRANSIENT READ FAILURE: one note, one item; the words stay true once the store reads again
    {
      const h3x = mkDir('h6d'); const SF3 = path.join(h3x, 'jobs-archive.json'); fs.writeFileSync(SF3, '[]');
      const allItems = [];
      for (let k = 0; k < 3; k++) {
        const ex = fs.existsSync, rf3 = fs.readFileSync;
        fs.readFileSync = function (f, ...a) { if (String(f) === SF3) throw Object.assign(new Error('ETIMEDOUT'), { code: 'ETIMEDOUT' }); return rf3.call(this, f, ...a); };
        fs.existsSync = function (f, ...a) { if (String(f) === SF3) return false; return ex.call(this, f, ...a); };
        let Jk, Ik; try { const b = boot(h3x); Jk = b.jm; Ik = b.items; Jk.archive = null; Jk._loadArchive(); } finally { fs.readFileSync = rf3; fs.existsSync = ex; }
        if (Jk._logsNoteP) await Jk._logsNoteP; await sweepAt(Jk, Date.now());
        if (Jk._logsStateP) await Jk._logsStateP; await sleep(700);   // the For-you store's own write (500 ms debounce) lands before «said»
        await W8w().storeWriter().durable(path.join(h3x, 'jobs-logs-sweep.json'));
        allItems.push(...Ik.filter((n) => n && /^records-unread/.test(n.fact))); Jk.shutdown();
      }
      const notes = fs.readdirSync(h3x).filter((n) => /corrupt-unread/.test(n));
      const w3 = allItems[0] ? fill(allItems[0].words) : '';
      ok(notes.length === 1 && allItems.length === 1 && gateOf(/could not be read \(\d{4}-\d\d-\d\d \d\d:\d\d UTC: the storage did not answer in time \(ETIMEDOUT\)\)/.test(w3)) && gateOf(Number.isFinite(allItems[0].words.params.when.at)) && gateOf(/removed 14 days after their newest file/.test(w3)) && !/when VibeSpace started/.test(w3) && gateOf(/if the Jobs panel lists fewer jobs than before, the file may already have been written over: keep the note until it is restored/.test(w3)) && !/\//.test(allItems[0].words.params.note), `THREE RESTARTS THROUGH ONE TRANSIENT FAILURE: ONE note (${notes.length}), ONE item (${allItems.length}) — its words say WHEN it failed (a later load too, never «when VibeSpace started») and what a person can SEE after the hub's own write («fewer jobs … keep the note until it is restored»), a name not a path`);
    }
    // H6e «SAID» ONLY AFTER THE FOR-YOU STORE HAS WRITTEN THE ITEM: a restart before that tells again (twice at worst, never never)
    {
      const hw = mkDir('h6e'); fs.writeFileSync(path.join(hw, 'jobs.json.corrupt-123'), 'torn bytes');
      let release = null; const written = new Promise((r) => { release = r; });
      const logsW = [], itemsW = [];
      const JW = new JobManager({ dataDir: hw, broadcast() { }, log: (...a) => logsW.push(a.join(' ')), memoryRungs: [], logsSweep: { bootDelayMs: 3600e3, restFactor: 1 }, notifyUser(n) { itemsW.push(n); return { ok: true, written: () => written }; } });
      JW.init(); engines.push(JW);
      await sweepAt(JW, Date.now()); await W8w().storeWriter().durable(path.join(hw, 'jobs-logs-sweep.json'));
      let before = null; try { before = JSON.parse(fs.readFileSync(path.join(hw, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
      release(true); await sleep(30); if (JW._logsStateP) await JW._logsStateP; await W8w().storeWriter().durable(path.join(hw, 'jobs-logs-sweep.json'));
      let after = null; try { after = JSON.parse(fs.readFileSync(path.join(hw, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
      ok(itemsW.length === 1 && gateOf(before) && !(before.heldSaid || []).includes('jobs.json.corrupt-123') && gateOf(after) && verdictOf((after.heldSaid || []).includes('jobs.json.corrupt-123')), '«SAID» ONLY AFTER THE FOR-YOU STORE HAS WRITTEN THE ITEM: before its write the record holds no «said», after it, it does (a crash between tells twice, never never)');
    }
    // H6f THE STORE'S RENAME FAILS: its bytes are copied aside and its item names the COPY — never the live jobs.json
    {
      const hs = mkDir('h6f'); const SF4 = path.join(hs, 'jobs.json'); fs.writeFileSync(SF4, '[{"id":"jb-5e7f1cef","kind":"service","runs":[{"startedAt":1');
      const rn4 = fs.renameSync; fs.renameSync = function (f, ...a) { if (String(f) === SF4) throw Object.assign(new Error('EBUSY'), { code: 'EBUSY' }); return rn4.call(this, f, ...a); };
      let IS; try { IS = boot(hs).items; } finally { fs.renameSync = rn4; }
      const sc6 = IS.find((n) => n && n.fact === 'store-corrupt'); const copy = fs.readdirSync(hs).find((n) => /^jobs\.json\.corrupt-\d+$/.test(n));
      ok(gateOf(sc6) && gateOf(copy) && sc6.words.params.file === copy && sc6.words.params.file !== 'jobs.json' && !/\//.test(sc6.words.params.file), 'THE WORDS NEVER TELL THE OWNER TO DELETE A LIVE STORE: a failed rename copies the bytes aside and the item names the copy, never jobs.json');
    }
    // H6g EVEN THE NOTE CANNOT BE WRITTEN (the archive, loaded later): THIS PROCESS HOLDS — after the hub's own write too (round 4 §1:
    // round 3's fallback only re-read the file, and the read then succeeded on the hub's empty list)
    {
      const hn = mkDir('h6g'); const SF5 = path.join(hn, 'jobs-archive.json'), gT = Date.now() - 20 * DAY;
      fs.writeFileSync(SF5, JSON.stringify([{ id: 'jb-a7c0ffe9', kind: 'task', state: 'done', runs: [{ startedAt: gT, endedAt: gT + 1 }] }]));
      const hnListed = seedRun(hn, 'jb-a7c0ffe9', gT, { ageMs: 20 * DAY }), hnOrphan = seedRun(hn, 'jb-0e1a00e9', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      fs.writeFileSync(noteGate, '1');
      const { jm: JN, items: IN, logs: LN } = boot(hn, { workerPath: noteRefuser });
      unreadDuring(SF5, () => { JN.archive = null; JN._loadArchive(); }, { noNote: true });
      JN._writeArchive([]);   // THE HUB'S OWN WRITE: its empty list over the unread archive — a read of it now succeeds
      await sweepAt(JN, Date.now()); await gcAt(JN, Date.now());
      ok(gateOf(has(hnListed)) && gateOf(has(hnOrphan)) && IN.filter((n) => n && n.fact === 'records-unread-unnoted').length === 1 && !fs.readdirSync(hn).some((n) => /corrupt-unread/.test(n)) && verdictOf(LN.some((l) => /HELD: jobs-archive\.json could not be read and no note of it is on disk/.test(l))), 'EVEN THE NOTE CANNOT BE WRITTEN: after the hub\'s own write the pass and the hourly gc remove NOTHING — not the run the unread archive listed, not a dir no record names — and the item says no note could be written (once)');
      fs.unlinkSync(noteGate); JN.shutdown();
    }
    // H7 THE STORE READ FAILED WITH NO SET-ASIDE: a stand-in EIO at boot whose stat failed too (nothing to set aside, no
    // skeletons) — the worker reads the store at the pass
    const h7 = mkDir('h7'); const s7Ts = Date.now() - 20 * DAY;
    fs.writeFileSync(path.join(h7, 'jobs.json'), JSON.stringify([{ id: 'jb-5e7f1ce7', kind: 'service', state: 'up', desiredUp: true, owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: s7Ts }] }]));
    const h7Listed = seedRun(h7, 'jb-5e7f1ce7', s7Ts, { ageMs: 20 * DAY }), h7Orphan = seedRun(h7, 'jb-0e1a0007', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const SF = path.join(h7, 'jobs.json');
    const ex = fs.existsSync;
    fs.readFileSync = function (f, ...a) { if (String(f) === SF) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return rf.call(this, f, ...a); };
    fs.existsSync = function (f, ...a) { if (String(f) === SF) return false; return ex.call(this, f, ...a); };
    let JH7; try { JH7 = boot(h7).jm; } finally { fs.readFileSync = rf; fs.existsSync = ex; }
    await sweepAt(JH7, Date.now());
    if (JH7._logsNoteP) await JH7._logsNoteP;
    const notes7 = () => fs.readdirSync(h7).filter((n) => n === 'jobs.json.corrupt-unread');
    ok(gateOf(JH7._logsUnread) && JH7._logsUnread.store === 'EIO' && JH7.jobs.size === 0 && notes7().length === 1 && gateOf(has(h7Listed)) && verdictOf(has(h7Orphan)), 'a STORE read that failed at boot with nothing to set aside (the stat failed too): a NOTE on disk, and the pass removes nothing');
    for (const n of notes7()) fs.renameSync(path.join(h7, n), path.join(tmp, n + '.h7'));
    await sweepAt(JH7, Date.now());
    ok(gateOf(has(h7Listed)) && !has(h7Orphan), '…the note moved by a person: the child reads the store (memory holds no record of it) — its listed run stays, a run no record names goes');
  }


  // ── §N4 ROUND 4: «THIS PROCESS HOLDS» HOLDS; ONE NOTE PER STORE, WHATEVER THE DIRECTORY SAYS ─────────────────────────────
  lap('§N4 round 4: the hold that has no file holds; one note per store');
  if (LS) {
    const acc = { view: 'all', control: 'session' };
    // N1 THE STORE ROAD: the read and the stat fail at boot, and the child cannot write the note — THIS PROCESS HOLDS, before any write
    // and after the hub's own; the note is tried again before each pass and holds from the moment it lands, also across a restart
    {
      const n1 = mkDir('n1'); const SF = path.join(n1, 'jobs.json'), svT = Date.now() - 25 * DAY;
      fs.writeFileSync(SF, JSON.stringify([{ id: 'jb-5e7f1c01', kind: 'service', state: 'up', desiredUp: false, owner, access: acc, runs: [{ startedAt: svT, endedAt: svT + 1 }] }]));
      const svOld = seedRun(n1, 'jb-5e7f1c01', svT, { ageMs: 25 * DAY }), orphan = seedRun(n1, 'jb-0e1a0b01', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      const owedT = seedRun(n1, 'jb-0e1a0b0d', Date.now() - DAY);   // a whole-dir removal owed from before (young: the clean-up itself would keep it)
      fs.writeFileSync(noteGate, '1');
      const b = unreadDuring(SF, () => boot(n1, { workerPath: noteRefuser }), { noNote: true }), J = b.jm;
      const owedOf = (j, w) => !!(j._logsNoteOwed && j._logsNoteOwed[w]);   // round 3's tree has no such hold: red by name, never thrown
      const heldAtOnce = owedOf(J, 'store');
      if (J._logsOwed) J._logsOwed.add('jb-0e1a0b0d');
      const p1 = await J.sweepLogs({ now: Date.now() }); await settle(J);
      ok(gateOf(heldAtOnce) && gateOf(p1) && p1.heldBy === 'unread-unnoted' && gateOf(has(svOld)) && gateOf(has(orphan)) && verdictOf(has(owedT)), 'round 4 §1 «THIS PROCESS HOLDS» HOLDS (the store): its read, its stat and its note all failed — pass 1, BEFORE any write, removes nothing (no unnamed dir, no owed removal): HELD before the owed re-send and the walk', p1);
      J._dirty = true; J._save();   // THE HUB'S OWN WRITE: its empty list over the unread store — a read of it now succeeds
      await sweepAt(J, Date.now()); await gcAt(J, Date.now());
      ok(gateOf(has(svOld)) && gateOf(has(orphan)) && verdictOf(has(owedT)), '…AFTER the hub\'s own write the pass and the hourly gc still remove nothing — not the run the unread store listed, not a dir no record names');
      const un = b.items.filter((n) => n && n.fact === 'records-unread-unnoted');
      ok(un.length === 1 && gateOf(/could not be read \(\d{4}-\d\d-\d\d \d\d:\d\d UTC: a read or write error \(EIO\)\), and no note of it could be written yet/.test(fill(un[0].words))) && b.logs.filter((l) => /job-logs clean-up HELD: jobs\.json could not be read and no note of it is on disk/.test(l)).length === 1, 'its item says so ONCE (the failure\'s moment, never «when VibeSpace started»), and the journal\'s HELD line once');
      J._writeArchive([{ id: 'jb-a8c0ffb1', kind: 'task', name: 'x', state: 'done', owner, access: acc, runs: [{ startedAt: Date.now() - DAY, endedAt: Date.now() - DAY }], archivedAt: Date.now(), archivedWhy: 'done' }]);
      seedRun(n1, 'jb-a8c0ffb1', Date.now() - DAY); const gB = await goneOf(rmLanded(J, 'jb-a8c0ffb1'));
      ok(gB.gone === true && !has(n1, 'job-logs', 'jb-a8c0ffb1'), '…while the ✕ (a removal a person asks for) still removes its logs: the hold is the pass\'s');
      fs.unlinkSync(noteGate);   // THE STORAGE IS BACK
      await sweepAt(J, Date.now());
      ok(gateOf(has(n1, 'jobs.json.corrupt-unread')) && !owedOf(J, 'store') && b.items.filter((n) => n && n.fact === 'records-unread').length === 1 && gateOf(has(svOld)) && verdictOf(has(orphan)), 'the note is tried again before each pass: once the storage takes it, `jobs.json.corrupt-unread` is on disk, its item filed once, and the NOTE holds the pass');
      J.shutdown();
      const { jm: J2, logs: L2 } = boot(n1, { bootDelayMs: 20 });
      await until(() => L2.some((l) => /job-logs clean-up HELD: jobs\.json\.corrupt-unread\b/.test(l)), 5000, 10); await settle(J2);
      ok(gateOf(has(svOld)) && verdictOf(has(orphan)), '…and after a restart (the store reads cleanly now — the hub wrote it) the note on disk holds the next engine\'s boot pass');
      J2.shutdown();
    }
    // N2 THE ARCHIVE ROAD AT BOOT: the boot's own archive sweep would write over the unread archive INSIDE init (the release did;
    // B-f276 refuses it) — the FIRST boot pass holds. Row B-1ec1 slice A (主开发 r14283): the boot reads no archive for housekeeping —
    // its archive is the FIRST PASS's: the unread window spans that pass and the clean-up's boot pass (driven here, its timer far)
    {
      const n2 = mkDir('n2'); const AF = path.join(n2, 'jobs-archive.json'), arT = Date.now() - 20 * DAY, dT = Date.now() - 3 * DAY;
      fs.writeFileSync(AF, JSON.stringify([{ id: 'jb-a7c0ffb2', kind: 'task', name: 'old', state: 'done', owner, access: acc, runs: [{ startedAt: arT, endedAt: arT + 1, exit: 0 }], archivedAt: Date.now() - 10 * DAY, archivedWhy: 'done' }]));
      fs.writeFileSync(path.join(n2, 'jobs.json'), JSON.stringify([{ id: 'jb-d0e00b02', kind: 'task', name: 'done-q', state: 'done', owner, access: acc, createdAt: dT, runs: [{ startedAt: dT, endedAt: dT + 1000, exit: 0 }] }]));
      const arOld = seedRun(n2, 'jb-a7c0ffb2', arT, { ageMs: 20 * DAY }), orphan2 = seedRun(n2, 'jb-0e1a0b02', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      fs.writeFileSync(noteGate, '1');
      const b2 = await unreadDuringAsync(AF, async () => { const b = boot(n2, { bootDelayMs: 3600e3, workerPath: noteRefuser }, { archivePolicy: () => ({ doneAfterHours: 24, failedAfterDays: 7 }) }); await b.jm._sweep(); await b.jm.sweepLogs({ why: 'boot' }); return b; }, { noNote: true });
      await until(() => b2.logs.some((l) => /job-logs clean-up HELD/.test(l)), 5000, 10); await settle(b2.jm);
      let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(AF, 'utf8')); } catch { }
      ok(gateOf(Array.isArray(onDisk)) && gateOf(onDisk.some((r) => r.id === 'jb-a7c0ffb2')) && !onDisk.some((r) => r.id === 'jb-d0e00b02') && gateOf(b2.jm.jobs.has('jb-d0e00b02')) && gateOf(has(arOld)) && verdictOf(has(orphan2)), 'round 4 §1 (the archive) + B-f276 (row B-1ec1 slice A: at the first pass): the archive sweep does NOT write over the unread archive INSIDE init (its record stays in the store; the release wrote over it) — and the FIRST boot pass removes nothing (not the run the unread archive listed, not an unnamed dir)', { onDisk: onDisk && onDisk.map((r) => r.id) });
      await gcAt(b2.jm, Date.now());
      ok(gateOf(has(arOld)) && verdictOf(has(orphan2)), '…nor does the hourly gc');
      fs.unlinkSync(noteGate); b2.jm.shutdown();
    }
    // N3 THE EXIT ROAD: a note still owed at the hub's exit is written by the exit itself (one O_EXCL write) — the next engine holds
    {
      const n3 = mkDir('n3'); const SF = path.join(n3, 'jobs.json'); fs.writeFileSync(SF, '[]');
      const orphan3 = seedRun(n3, 'jb-0e1a0b03', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      fs.writeFileSync(noteGate, '1');
      const b3 = unreadDuring(SF, () => boot(n3, { workerPath: noteRefuser }), { noNote: true });
      if (b3.jm._logsNoteP) await b3.jm._logsNoteP;   // the child refused it
      const owedAtExit = !!(b3.jm._logsNoteOwed && b3.jm._logsNoteOwed.store) && !has(n3, 'jobs.json.corrupt-unread');
      b3.jm._dirty = true; b3.jm.shutdown();   // THE EXIT: the note first, then the hub's own write of the store
      fs.unlinkSync(noteGate);
      const { jm: J3b, logs: L3b, items: I3b } = boot(n3, { bootDelayMs: 20 });
      await until(() => L3b.some((l) => /job-logs clean-up HELD: jobs\.json\.corrupt-unread\b/.test(l)), 5000, 10); await settle(J3b);
      ok(gateOf(owedAtExit) && gateOf(has(n3, 'jobs.json.corrupt-unread')) && gateOf(has(orphan3)) && verdictOf(I3b.some((n) => n && n.fact === 'records-unread')), 'round 4 §1: a note still OWED at the hub\'s exit is written by the exit itself — the next engine (its store read cleanly) is held by it and files its item');
      J3b.shutdown();
    }
    // N4 ONE NOTE PER STORE, WHATEVER THE DIRECTORY SAYS (round 4 §2) — REAL modes, no stand-in: the store a link to itself (the read
    // ELOOPs, the stat fails), the data dir unlistable (0300) during each boot; three boots, then a person moves the note while the
    // store is STILL unreadable
    {
      const n4 = mkDir('n4'); fs.symlinkSync('jobs.json', path.join(n4, 'jobs.json'));
      const orphan4 = seedRun(n4, 'jb-0e1a0b04', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      const all4 = []; let unlistable = false;
      const bootClosed = async () => {
        fs.chmodSync(n4, 0o300); let b;
        try { try { fs.readdirSync(n4); } catch (e) { unlistable = e.code === 'EACCES'; } b = boot(n4); if (b.jm._logsNoteP) await b.jm._logsNoteP; } finally { fs.chmodSync(n4, 0o700); }
        await sweepAt(b.jm, Date.now()); await sleep(30);
        await W8w().storeWriter().durable(path.join(n4, 'jobs-logs-sweep.json'));
        all4.push(...b.items.filter((n) => n && /^records-unread/.test(n.fact))); b.jm.shutdown();
      };
      for (let k = 0; k < 3; k++) await bootClosed();
      const notes4 = () => fs.readdirSync(n4).filter((n) => /corrupt-unread/.test(n));
      ok(gateOf(unlistable) && notes4().join() === 'jobs.json.corrupt-unread' && all4.length === 1 && all4[0].fact === 'records-unread' && verdictOf(has(orphan4)), `round 4 §2 ONE NOTE PER STORE, WHATEVER THE DIRECTORY SAYS (real modes: the store a link to itself, the data dir unlistable at each boot): three boots, ${notes4().length} note, ${all4.length} item — «a note already stands» files nothing`);
      try { fs.renameSync(path.join(n4, 'jobs.json.corrupt-unread'), path.join(tmp, 'n4-note-moved')); } catch { /* round 3's tree wrote other names: red by name above */ }   // a person moves it — the store is STILL unreadable
      await bootClosed();
      ok(notes4().length === 1 && all4.length === 2 && verdictOf(has(orphan4)), '…a person moves the note while the store still cannot be read: the next boot writes it again and tells again (a new failure, a new moment)');
    }
    // N5 A PERSON'S FILE THAT MERELY STARTS LIKE THE NOTE (round 4 §3) swallows nothing, and moving it lifts nothing
    {
      const n5 = mkDir('n5'); const SF = path.join(n5, 'jobs.json'); fs.writeFileSync(SF, '[]');
      fs.writeFileSync(path.join(n5, 'jobs.json.corrupt-unread-mine.txt'), 'a person\'s own notes');
      const orphan5 = seedRun(n5, 'jb-0e1a0b05', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
      const b5 = unreadDuring(SF, () => boot(n5)); if (b5.jm._logsNoteP) await b5.jm._logsNoteP;
      await sweepAt(b5.jm, Date.now());
      const ru5 = b5.items.filter((n) => n && n.fact === 'records-unread'), so5 = b5.items.filter((n) => n && n.fact === 'set-aside-other');
      ok(gateOf(has(n5, 'jobs.json.corrupt-unread')) && ru5.length === 1 && so5.length === 1 && so5[0].words.params.file === 'jobs.json.corrupt-unread-mine.txt' && verdictOf(has(orphan5)), 'round 4 §3: a person\'s file that merely STARTS like the note swallows nothing — the real failure writes ITS note and files its item; the person\'s file gets its own true words');
      fs.renameSync(path.join(n5, 'jobs.json.corrupt-unread-mine.txt'), path.join(tmp, 'n5-mine'));   // the person moves THEIR file, as its item says
      b5.jm._dirty = true; b5.jm._save(); await sweepAt(b5.jm, Date.now());
      ok(verdictOf(has(orphan5)), '…and moving it lifts nothing: the note still holds the pass');
      b5.jm.shutdown();
    }
    // N6 A READ-ONLY ENGINE (a second server against a live lock) writes nothing into the live engine's data dir (round 4 §3)
    {
      const n6 = mkDir('n6'); const SF = path.join(n6, 'jobs.json');
      // THE LIVE ENGINE is another process (a stand-in holding the lock by its pid and start time — the lock's own test)
      const holder = spawn('sleep', ['30'], { stdio: 'ignore' }); kids.push(holder); await until(() => !!PI.identityOf(holder.pid), 2000, 10);
      fs.writeFileSync(path.join(n6, 'jobs.lock'), JSON.stringify({ pid: holder.pid, starttime: PI.identityOf(holder.pid).starttime, at: Date.now() }));
      fs.writeFileSync(SF, '[{"id":"jb-70rn0006","runs":[{"startedAt":1');   // torn bytes the read-only engine reads (the release renamed them aside even here)
      const ro1 = boot(n6);
      const ro2 = unreadDuring(SF, () => boot(n6));
      await sleep(150);
      const left6 = fs.readdirSync(n6).filter((n) => /\.corrupt-/.test(n));
      ok(gateOf(ro1.jm.readOnly) && gateOf(ro2.jm.readOnly) && left6.length === 0 && gateOf(fs.readFileSync(SF, 'utf8').startsWith('[{"id":"jb-70rn0006"')) && !ro1.items.length && !ro2.items.length && !(ro2.jm._logsNoteOwed && ro2.jm._logsNoteOwed.store) && ro1.logs.concat(ro2.logs).filter((l) => /a read-only engine: nothing is set aside, noted or filed from it/.test(l)).length === 2, 'round 4 §3: a READ-ONLY engine whose read fails (torn bytes; an EIO) says it in its own log and writes NOTHING — no set-aside, no copy, no note, no item', { left6, items: ro1.items.length + ro2.items.length });
      ro1.jm.shutdown(); ro2.jm.shutdown(); endOwn(holder, 'the live engine\'s stand-in');
    }
    // N8 (round 4 acceptance) AN ENGINE WHOSE INIT FAILED holds no record set it can trust (here its lock could not be taken, so its
  // store was never read): a direct pass and the hourly gc refuse — the run its unread store lists and an unnamed dir both stay
  {
    const n8 = mkDir('n8'), lT = Date.now() - 20 * DAY;
    fs.writeFileSync(path.join(n8, 'jobs.json'), JSON.stringify([{ id: 'jb-5e7f1c08', kind: 'service', state: 'up', desiredUp: false, owner, access: acc, runs: [{ startedAt: lT, endedAt: lT + 1 }] }]));
    const listed8 = seedRun(n8, 'jb-5e7f1c08', lT, { ageMs: 20 * DAY }), orphan8 = seedRun(n8, 'jb-0e1a0b08', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const logs8 = [], J8 = new JobManager({ dataDir: n8, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs8.push(a.join(' ')), memoryRungs: [], logsSweep: { bootDelayMs: 3600e3, restFactor: 1 } });
    J8._takeLock = () => { throw new Error('stand-in: the lock could not be taken'); };   // init fails BEFORE the store is read
    J8.init(); engines.push(J8);
    const a8 = await J8.sweepLogs({ now: Date.now() }); await gcAt(J8, Date.now()); await settle(J8);
    ok(!J8.ready && gateOf(J8.initError) && J8.jobs.size === 0 && gateOf(a8) && a8.skipped === 'init-failed' && gateOf(has(listed8)) && verdictOf(has(orphan8)), 'round 4 acceptance: an engine whose INIT FAILED (its store never read) — a direct pass and the hourly gc refuse: the run its store lists and a dir no record names both stay', a8);
    J8.shutdown();
  }
  // N7 PAUSED, AND THE NOTE NOT WRITTEN: the paused road asks for the note too (the fact must reach the disk before a restart),
    // and while it is not written the owed re-send waits as the pass's does
    {
      const n7 = mkDir('n7'); const SF = path.join(n7, 'jobs.json'); fs.writeFileSync(SF, '[]');
      const owed7 = seedRun(n7, 'jb-0e1a0b7d', Date.now() - DAY);
      fs.writeFileSync(noteGate, '1');
      const b7 = unreadDuring(SF, () => boot(n7, { workerPath: noteRefuser }, { logsSweepOn: () => false }), { noNote: true });
      if (b7.jm._logsOwed) b7.jm._logsOwed.add('jb-0e1a0b7d');
      await gcAt(b7.jm, Date.now());
      const keptWhilePaused = has(owed7);
      fs.unlinkSync(noteGate); await gcAt(b7.jm, Date.now());
      ok(gateOf(keptWhilePaused) && gateOf(has(n7, 'jobs.json.corrupt-unread')) && !has(owed7), 'round 4 §1 PAUSED: while the note is not on disk the paused road re-sends no owed removal either; once the storage takes it, the paused hourly tick writes the note — and only then the owed ✕ goes');
      b7.jm.shutdown();
    }
  } else ok(false, 'round 4: the hold that has no file (no remover on this tree)');


  // ── §P THE PACE FOLLOWS THE STORAGE, AND A PERSON CAN STOP IT (round 2 law 3) ─────────────────────────────────────────
  lap('§P pace and pause');
  {
    const seedOld = (dir, n, { youngEvery = 0 } = {}) => {
      fs.mkdirSync(path.join(dir, 'job-logs'), { recursive: true });
      const base = Date.now() - 50 * DAY;
      for (let i = 0; i < n; i++) { const young = youngEvery && i % youngEvery === 0; seedRun(dir, 'jb-0ld00001', base + i * 1000, { ageMs: young ? DAY : 30 * DAY }); }
    };
    // a. the rest after a pass is ≥ 10 × that pass's own time (the product's factor), never only the gap
    const pa = mkDir('pa'); seedOld(pa, 600);
    const ansA = [];
    const { jm: PA } = boot(pa, { max: 200, gapMs: 20, restFactor: 10, workerPath: slowWorker });
    if (typeof PA.sweepLogs === 'function') { const oa = PA.sweepLogs.bind(PA); PA.sweepLogs = (o) => { const pr = oa(o); pr.then((a) => ansA.push(a)); return pr; }; await PA.sweepLogs({ why: 'boot' }); }   // the release has no pass: red by name below
    ok(gateOf(ansA[0]) && ansA[0].removed === 200 && PA._logsRestMs >= Math.max(20, 10 * ansA[0].ms) && ansA[0].ms >= 40, `A SLOW PASS EARNS A LONGER REST: a pass of ${ansA[0] && ansA[0].ms} ms rests ${PA._logsRestMs} ms (≥ 10× its own time, ≥ the gap)`);
    PA.shutdown();
    // b. the count BY NAME reconciles: 600 runs started > 14 days ago, 60 of them young by their newest file — start 600, done 540 + 60 kept
    const pb = mkDir('pb'); seedOld(pb, 600, { youngEvery: 10 });
    const { jm: PB, logs: LPB } = boot(pb, { max: 200, gapMs: 15, bootDelayMs: 20 });
    await until(() => PB._logsState && PB._logsState.last && !PB._logsState.catchUp && LPB.some((l) => /catch-up done/.test(l)), typeof PB.sweepLogs === 'function' ? 15000 : 1000, 10);
    const jb = LPB.filter((l) => /job-logs catch-up/.test(l));
    ok(jb.length === 2 && gateOf(/catch-up: 600 run dir\(s\) that started more than 14 days ago/.test(jb[0])) && verdictOf(/done: 540 run dir\(s\) removed .*; 60 kept \(young by their newest file/.test(jb[1])), 'THE COUNT IS BY NAME and the done line names the same run dirs: 600 at the start = 540 removed + 60 kept (young by their newest file)', jb);
    // c. a cut SWEEP batch is never repeated before its rest; a cut WHOLE-dir batch is retried once (its caller's verdict)
    if (LS) {
      const slowF = path.join(tmp, 'slow-answer-child.cjs');
      fs.writeFileSync(slowF, "setTimeout(() => process.stdout.write(JSON.stringify({ removed: 0, entries: 0, more: false, gone: [] }) + '\\n'), 3000);\n");   // B-323e: a one-batch child that answers late
      let started = 0; const CSc = require(path.join(ROOT, 'src/server/child-starter.js')); const saidC = [];
      const R = LS.createRemover({ logsDir: path.join(tmp, 'nowhere2'), log: (l) => saidC.push(l), timeoutMs: 150, wedgedMs: 2000, workerPath: slowF, runImpl: (c, a, o) => { if (a[5] === 'sweep' || a[5] === 'whole') started++; return CSc.childStarter().run(c, a, o); } });   // B-323e: THE STARTER's run, its sweep / whole starts counted
      const cut = await R.sweep({ keep: {}, cutoff: 0, max: 1, orphanDir: tmp }); const sweepStarts = started;
      await until(() => !R.held(), 3000);
      const w = await R.whole(['jb-12340001']);
      ok(gateOf(cut.error) && gateOf(/no answer in/.test(cut.error)) && sweepStarts === 1, `A CUT SWEEP IS NOT REPEATED at once: one child, one timeout, answered («${cut.error}») — the pass's rest comes next`);
      ok(gateOf(w.error) && started === 3, `…while a cut WHOLE-dir batch (a caller's verdict) is retried once (${started - sweepStarts} children)`);
      const fl = saidC.filter((l) => /remover: a (?:sweep|whole) batch failed/.test(l));   // B-323e: the cut sweep's count read (a count batch) fails here too — its own line
      ok(fl.length === 3 && gateOf(/a sweep batch failed .* — not repeated before the pass's rest$/.test(fl[0])) && gateOf(/a whole batch failed .* — queued again$/.test(fl[1])) && !/queued again/.test(fl[2]), 'round 4 §3: the journal says «queued again» only for the whole-dir batch that IS queued again — the cut sweep\'s line says it waits for its pass\'s rest', fl);
      R.stop();
    }
    // c2. the REAL worker's progress: a pass over a slow storage (1 ms a removal) cut at its timeout answers what it removed so far
    if (LS) {
      const slow1 = path.join(tmp, 'slow1-worker.cjs');
      fs.writeFileSync(slow1, `const fs = require('fs'); const rm = fs.rmSync; fs.rmSync = function (...a) { const t = performance.now() + 1; while (performance.now() < t) { } return rm.apply(this, a); };\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
      const pc = path.join(tmp, 'pc'); fs.mkdirSync(path.join(pc, 'job-logs'), { recursive: true });
      const base = Date.now() - 50 * DAY; for (let i = 0; i < 600; i++) seedRun(pc, 'jb-0ld0000c', base + i * 1000, { ageMs: 30 * DAY });
      const R2 = LS.createRemover({ logsDir: path.join(pc, 'job-logs'), timeoutMs: 350, wedgedMs: 2000, workerPath: slow1 });
      const cutAns = await R2.sweep({ keep: { named: ['jb-0ld0000c'], listed: [], skeleton: [], held: [] }, cutoff: Date.now() - 14 * DAY, max: 1000, orphanDir: pc });   // B-323e: its count file in the data dir
      const goneOnDisk = 600 - runsOn(pc, 'jb-0ld0000c').length;
      ok(gateOf(cutAns.error) && gateOf(cutAns.partial) && cutAns.partial.removed >= 1 && cutAns.partial.removed <= goneOnDisk && goneOnDisk - cutAns.partial.removed <= 3, `the REAL remover's progress: a pass cut at its timeout answers what it removed so far, never more (${cutAns.partial && cutAns.partial.removed} said, ${goneOnDisk} gone — B-323e: its count file, rewritten after every removal and read once its child ended; a kill between a removal and its write may lag one)`);
      R2.stop();
    }
    // d. a pass cut at its timeout RESTS (≥ 5 min, ≥ 10× its timeout) and keeps the count of what it removed before it was ended
    if (typeof PB._logsRemover === 'function') {
      const pd = mkDir('pd'); const { jm: PD, logs: LPD } = boot(pd, { timeoutMs: 1000, restFactor: 10 });
      PD._logsState = { catchUp: { startedAt: Date.now(), counted: 900, removed: 0, entries: 0, jobDirs: 0, passes: 1 }, last: null, heldSaid: [] };
      const real = PD._logsRemover(); PD._logsRm = { ...real, sweep: async () => ({ error: 'no answer in 1 s', partial: { removed: 3, entries: 9, jobDirs: 0 } }), whole: (...a) => real.whole(...a), settled: () => real.settled(), busy: () => real.busy(), held: () => false, stop: () => real.stop() };
      await PD.sweepLogs({ why: 'catch-up' });
      ok(PD._logsRestMs >= 300000 && PD._logsRestMs >= 10 * 1000 && PD._logsState.catchUp.removed === 3 && verdictOf(LPD.some((l) => /3 run dir\(s\) were removed before it was ended/.test(l))), `A CUT PASS RESTS (${PD._logsRestMs} ms) and keeps the count of what it removed before it was ended (3)`);
      clearTimeout(PD._logsGapT); PD._logsGapT = null; PD._logsRm = real;
    } else ok(false, 'a cut pass rests and keeps its count (no law on this tree)');
    // e. THE PAUSE: the setting off — the boot pass, the hourly one and an open catch-up remove nothing (said once); the removals a
    // record or a person asks for still run; on again ⇒ the next hourly pass resumes
    const pe = mkDir('pe'); let on = false;
    const peRun = seedRun(pe, 'jb-0e1a00e1', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: PE, logs: LPE } = boot(pe, { bootDelayMs: 20 }, { logsSweepOn: () => on });
    await sleep(120); await sweepAt(PE, Date.now()); await gcAt(PE, Date.now());
    ok(gateOf(has(peRun)) && LPE.filter((l) => /job-logs clean-up paused by the setting jobs\.logsSweep/.test(l)).length === 1, 'PAUSED (the setting off): the boot pass, a direct pass and the hourly gc remove nothing — said ONCE');
    const peArc = 'jb-a8c0ffee'; PE._writeArchive([{ id: peArc, kind: 'task', name: 'arch', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - DAY, endedAt: Date.now() - DAY }], archivedAt: Date.now(), archivedWhy: 'done' }]);
    seedRun(pe, peArc, Date.now() - DAY); const gP = await goneOf(rmLanded(PE, peArc));
    ok(typeof PE.logsGone === 'function' && gP.gone === true && !has(pe, 'job-logs', peArc), '…while the ✕ (a removal a person asks for) still removes its logs', gP);
    // round 3 §7: A PERSON'S REMOVAL IS NOT PAUSED — a ✕ the storage held, owed, is finished by the next hourly gc while paused
    if (typeof PE._logsRemover === 'function') {
      const realE = PE._logsRemover(); PE._logsRm = { ...realE, whole: async () => ({ error: 'held', held: true, gone: [] }), state: (...a) => realE.state(...a), sweep: (...a) => realE.sweep(...a), forget: (...a) => realE.forget(...a), settled: () => realE.settled(), busy: () => realE.busy(), held: () => true, stop: () => realE.stop() };
      PE._writeArchive([{ id: 'jb-a8c0ffe7', kind: 'task', name: 'arch7', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - DAY, endedAt: Date.now() - DAY }], archivedAt: Date.now(), archivedWhy: 'done' }]);
      const owed7 = seedRun(pe, 'jb-a8c0ffe7', Date.now() - DAY); const v7 = await goneOf(rmLanded(PE, 'jb-a8c0ffe7'));
      PE._logsRm = realE; await gcAt(PE, Date.now());
      ok(gateOf(v7.pending) && !has(owed7) && !PE._logsOwed.has('jb-a8c0ffe7') && verdictOf(has(peRun)), 'A PERSON\'S REMOVAL IS NOT PAUSED: a held ✕, owed, is finished by the next hourly gc while the clean-up stays paused (the clean-up\'s own run dir is still kept)', { v7, dir: has(owed7), owed: PE._logsOwed.has('jb-a8c0ffe7'), kept: has(peRun) });
    } else ok(false, 'a person\'s removal is not paused (no remover on this tree)');
    on = true; await gcAt(PE, Date.now());
    ok(!has(peRun), 'turned ON again: the next hourly pass resumes and removes');
  }


  // ── §4 THE SMALLER LAWS (round 2 §4) ───────────────────────────────────────────────────────────────────────────────────
  lap('§4 the smaller laws');
  {
    const W = require(path.join(ROOT, 'src/store-writer.js'));
    // a. THE VERDICT IS TAKEN WHEN THE REMOVAL RUNS: a whole-dir removal queued behind a slow pass; a live record names its id again
    const q = mkDir('q4'); fs.mkdirSync(path.join(q, 'job-logs'), { recursive: true });
    const qb = Date.now() - 50 * DAY; for (let i = 0; i < 1500; i++) seedRun(q, 'jb-0ld0000d', qb + i * 1000, { ageMs: 30 * DAY });
    const { jm: Q } = boot(q, { max: 2000, workerPath: slowWorker });
    if (typeof Q.sweepLogs === 'function') {
      const passP = Q.sweepLogs({ why: 'tick' }); await sleep(30);
      const wholeP = Q._logsWhole(['jb-4e5ed001']);
      const nt = Date.now() - 20 * DAY; Q.jobs.set('jb-4e5ed001', { id: 'jb-4e5ed001', kind: 'task', name: 'named-again', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: nt }, { startedAt: nt + 1000 }] });
      const n1 = seedRun(q, 'jb-4e5ed001', nt), n2 = seedRun(q, 'jb-4e5ed001', nt + 1000);
      const [, wAns] = await Promise.all([passP, wholeP]);
      ok(gateOf(has(n1)) && gateOf(has(n2)) && (wAns.keptWhy || {})['jb-4e5ed001'] === 'named', 'THE VERDICT IS TAKEN WHEN THE REMOVAL RUNS: a live record naming the id again by then keeps both of its runs (the batch says «named»)');
    } else ok(false, 'the verdict is taken when the removal runs (no remover on this tree)');
    // b. THE ✕'S PROMISE IS TRUE OR NOT MADE: a run still running / a run whose stamp cannot be judged ⇒ «kept», with why
    const x = mkDir('x4'); const { jm: X } = boot(x, { procRoot: path.join(tmp, 'no-proc-here') });
    if (typeof X.logsGone === 'function') {
      const liveX = spawn('sleep', ['60'], { stdio: 'ignore' }); kids.push(liveX); await until(() => PI.identityOf(liveX.pid) != null, 3000);
      const rec = (id) => ({ id, kind: 'task', name: id, state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [{ startedAt: Date.now() - 2 * DAY, endedAt: Date.now() - 2 * DAY }], archivedAt: Date.now(), archivedWhy: 'done' });
      X._writeArchive([rec('jb-a9c0ffe1'), rec('jb-a9c0ffe2')]);
      seedRun(x, 'jb-a9c0ffe1', Date.now() - 2 * DAY, { stamp: stampOf(liveX.pid) });
      { const d2 = seedRun(x, 'jb-a9c0ffe2', Date.now() - 2 * DAY, { stamp: null, files: ['current.log'] }); fs.writeFileSync(path.join(d2, 'pid.json'), '{}'); }
      const [v1, v2] = await Promise.all([goneOf(rmLanded(X, 'jb-a9c0ffe1')), goneOf(rmLanded(X, 'jb-a9c0ffe2'))]);   // both handed in this order, then both landings; each read inside its answer
      ok(v1.kept === 'running' && v2.kept === 'unjudgeable', `THE ✕ SAYS WHAT STAYS AND WHY: a run still running ⇒ «${v1.kept}», a stamp that cannot be judged ⇒ «${v2.kept}» (never «still being deleted» for a dir that will not go)`, { v1, v2 });
      endOwn(liveX, 'the live run of the ✕ leg');
      // what is OWED survives a restart: a HELD ✕ → the record keeps it durably → a new engine's first pass removes it
      const real = X._logsRemover(); X._logsRm = { ...real, whole: async () => ({ error: 'held', held: true, gone: [] }), sweep: (...a) => real.sweep(...a), state: (...a) => real.state(...a), settled: () => real.settled(), busy: () => real.busy(), held: () => true, stop: () => real.stop() };
      X._writeArchive([rec('jb-a9c0ffe3')]); const owedRun = seedRun(x, 'jb-a9c0ffe3', Date.now() - DAY);
      const v3 = await goneOf(rmLanded(X, 'jb-a9c0ffe3'));
      if (X._logsStateP) await X._logsStateP;
      await W.storeWriter().durable(path.join(x, 'jobs-logs-sweep.json'));
      let rec3 = null; try { rec3 = JSON.parse(fs.readFileSync(path.join(x, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
      ok(gateOf(v3.pending) && gateOf(rec3) && verdictOf((rec3.owed || []).includes('jb-a9c0ffe3')), 'a ✕ the storage held is OWED in the record, on disk (the «still being deleted» promise survives a restart)', { v3, owed: rec3 && rec3.owed });
      X._logsRm = real; X.shutdown();
      const { jm: X2 } = boot(x, { bootDelayMs: 20 });
      // B-d24c: the dir goes on the worker's thread BEFORE the main thread reads the worker's answer and clears what is owed —
      // wait on BOTH facts the leg states (the .404 hosted shard read the first and not yet the second, both tries)
      await until(() => !has(owedRun) && !X2._logsOwed.has('jb-a9c0ffe3'), 5000, 10);
      ok(!has(owedRun) && !X2._logsOwed.has('jb-a9c0ffe3'), '…and the next engine\'s first pass removes it: nothing owed is forgotten by a restart');
      // past the cap: said ONCE
      const { jm: X3, logs: LX3 } = boot(mkDir('x4b'));
      const realX3 = X3._logsRemover(); X3._logsRm = { ...realX3, whole: async () => ({ error: 'held', held: true, gone: [] }), state: (...a) => realX3.state(...a), settled: () => realX3.settled(), busy: () => false, held: () => true, stop: () => realX3.stop() };
      const many = Array.from({ length: 5003 }, (_, i) => 'jb-' + (0x50000000 + i).toString(16));
      await X3._logsWhole(many); await X3._logsWhole(['jb-6ffffff1', 'jb-6ffffff2']);
      ok(X3._logsOwed.size === 5000 && LX3.filter((l) => /more than 5000 whole-dir removals are owed/.test(l)).length === 1, 'past 5 000 owed removals the rest are not kept — and that is SAID once (never dropped without a word)');
      X3._logsRm = realX3;
    } else ok(false, 'the ✕ says what stays and why (no remover on this tree)');
    // d. THE CATCH-UP RECORD: on disk at the open; an odd shape adopts nothing and throws nowhere
    const c4 = mkDir('c4'); fs.mkdirSync(path.join(c4, 'job-logs'), { recursive: true });
    const cb = Date.now() - 50 * DAY; for (let i = 0; i < 30; i++) seedRun(c4, 'jb-0ld0000e', cb + i * 1000, { ageMs: 30 * DAY });
    fs.writeFileSync(path.join(c4, 'jobs-logs-sweep.json'), JSON.stringify({ catchUp: { startedAt: 'yesterday', counted: 'x' }, last: null }));
    const { jm: C4, logs: LC4 } = boot(c4, { max: 10, gapMs: 3600e3 });
    if (typeof C4.sweepLogs === 'function') {
      let threw = null; try { await C4.sweepLogs({ why: 'boot' }); } catch (e) { threw = e; }
      let onDisk = null; try { onDisk = JSON.parse(fs.readFileSync(path.join(c4, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
      ok(!threw && gateOf(LC4.some((l) => /job-logs catch-up: 30 run dir\(s\)/.test(l))) && gateOf(onDisk) && gateOf(onDisk.catchUp) && onDisk.catchUp.counted === 30, 'a catch-up record of an odd shape adopts nothing and throws nowhere — a new catch-up opens, and its record is ON DISK when the opening pass answers (a restart resumes it)');
    } else ok(false, 'the catch-up record is durable at the open (no law on this tree)');
    // g. «resumes» is said after a restart too: the hold is in the record
    const r4 = mkDir('r4'); fs.writeFileSync(path.join(r4, 'jobs-archive.json'), '[{ torn');
    const { jm: R4a } = boot(r4); R4a._loadArchive(); await sweepAt(R4a, Date.now());
    if (typeof R4a.sweepLogs === 'function') {
      await W.storeWriter().durable(path.join(r4, 'jobs-logs-sweep.json')); R4a.shutdown();
      const mv = path.join(tmp, 'moved-r4'); fs.mkdirSync(mv, { recursive: true });
      for (const f of fs.readdirSync(r4).filter((n) => /\.corrupt-/.test(n))) fs.renameSync(path.join(r4, f), path.join(mv, f));
      const { jm: R4b, logs: LR4b } = boot(r4, { bootDelayMs: 20 });
      await until(() => LR4b.some((l) => /job-logs clean-up resumes/.test(l)), 5000, 10);
      ok(verdictOf(LR4b.some((l) => /job-logs clean-up resumes: no set-aside job record file is left in the data dir \(held by jobs-archive\.json\.corrupt-\d+\)/.test(l))), '«resumes» is said where a person reads the journal even when the file was moved across a restart (the hold is in the record)');
    } else ok(false, '«resumes» after a restart (no law on this tree)');
  }


  // ── §O NO REMOVER OUTLIVES ITS HUB (round 2 note 1) — real processes: a hub SIGKILLed while its child is mid-batch ───────
  lap('§O no remover outlives its hub');
  if (LS) {
    const slow15 = path.join(tmp, 'slow15-child.cjs');
    fs.writeFileSync(slow15, `const fs = require('fs'); const rm = fs.rmSync; fs.rmSync = function (...a) { const t = performance.now() + 15; while (performance.now() < t) { } return rm.apply(this, a); };\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
    const o5 = mkDir('o5'); fs.mkdirSync(path.join(o5, 'job-logs'), { recursive: true });
    const ob = Date.now() - 50 * DAY; for (let i = 0; i < 60; i++) seedRun(o5, 'jb-0ld0000f', ob + i * 1000, { ageMs: 30 * DAY });
    fs.writeFileSync(path.join(o5, 'jobs.json'), JSON.stringify([{ id: 'jb-0ld0000f', kind: 'task', name: 'often run', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [] }]));
    const hubS = path.join(tmp, 'a-hub.cjs');
    fs.writeFileSync(hubS, `const { JobManager } = require(${JSON.stringify(path.join(ROOT, 'src/jobs.js'))});\nconst jm = new JobManager({ dataDir: ${JSON.stringify(o5)}, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => process.stdout.write(a.join(' ') + '\\n'), memoryRungs: [], logsSweep: { max: 20, gapMs: 30, restFactor: 1, bootDelayMs: 20, workerPath: ${JSON.stringify(slow15)} } });\njm.init(); setInterval(() => { }, 1000);\n`);
    const left = () => runsOn(o5, 'jb-0ld0000f').length;
    const hub = spawn(process.execPath, [hubS], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(hub);
    let out = ''; hub.stdout.on('data', (d) => { out += d; });
    const mid = await until(() => /catch-up: 60 run dir/.test(out) && left() <= 37 && left() >= 22, 15000, 2);   // pass 1 counted + recorded, pass 2 mid-way
    endOwn(hub, 'the hub ended in the middle of a batch');
    const atKill = left();
    const orphanFile = () => fs.readdirSync(o5).find((n) => n.startsWith(LS.ORPHAN_PREFIX) && n.endsWith('.json'));
    await until(() => !!orphanFile(), 5000, 5);   // the child's own evidence that it stopped
    await sleep(60); const afterStop = left();
    let orphan = null; try { orphan = JSON.parse(fs.readFileSync(path.join(o5, orphanFile()), 'utf8')); } catch { }
    ok(gateOf(mid) && gateOf(orphan) && afterStop >= atKill - 1, `NO REMOVER OUTLIVES ITS HUB: SIGKILLed mid-batch, its child stops within one run dir (${atKill} left at the kill, ${afterStop} once it stopped) and leaves what it removed (${orphan && orphan.removed})`, { mid, atKill, afterStop });
    const { jm: N5, logs: LN5 } = boot(o5, { max: 20, gapMs: 15, bootDelayMs: 20 });
    await until(() => left() === 0 && N5._logsState && !N5._logsState.catchUp && LN5.some((l) => /catch-up done/.test(l)), 15000, 10);
    const done5 = LN5.find((l) => /catch-up done/.test(l)) || '';
    ok(gateOf(/catch-up done: 60 run dir\(s\) removed/.test(done5)) && gateOf(LN5.some((l) => /a remover whose hub ended removed \d+ run dir\(s\) before it stopped — counted in the catch-up/.test(l))) && !fs.readdirSync(o5).some((n) => n.startsWith(LS.ORPHAN_PREFIX) && n.endsWith('.json') && !((N5._logsState && N5._logsState.orphansCounted) || []).includes(n)), 'the NEXT engine counts what the orphan removed exactly once: the catch-up\'s done line says all 60, and the orphan\'s file is forgotten after its count is on disk (B-323e: only the engine\'s own last count file is left, named in its record — its next pass forgets it)', { done5 });
  } else ok(false, 'no remover outlives its hub (no remover on this tree)');
  // THE CHILD KNOWS ITS HUB BY WHAT THE HUB TELLS IT (round 3 §4): the hub is killed THE MOMENT its child's pid appears (said
  // once its batch message is written), while the child is still starting (a stand-in delays its start 400 ms) — the child,
  // reading its batch from a hub already gone, must never run it. B-323e: the batch is handed in its arguments or its request file
  // and the child is the starter's — it writes its pid first; the hub's end makes the starter end it, or it refuses at its start
  if (LS) {
    const o7 = mkDir('o7'); fs.mkdirSync(path.join(o7, 'job-logs'), { recursive: true });
    const b7 = Date.now() - 50 * DAY; for (let i = 0; i < 20; i++) seedRun(o7, 'jb-0ld00011', b7 + i * 1000, { ageMs: 30 * DAY });
    const lateChild = path.join(tmp, 'late-start-child.cjs');
    const walked = path.join(tmp, 'o7-walked'), pid7 = path.join(tmp, 'o7-child.pid');
    fs.writeFileSync(lateChild, `const fs = require('fs'); fs.writeFileSync(${JSON.stringify(pid7)}, String(process.pid)); const rd = fs.readdirSync; fs.readdirSync = function (p, ...a) { if (String(p) === ${JSON.stringify(path.join(o7, 'job-logs'))}) fs.writeFileSync(${JSON.stringify(walked)}, '1'); return rd.call(this, p, ...a); };\nconst sab = new Int32Array(new SharedArrayBuffer(4)); Atomics.wait(sab, 0, 0, 400);   // a slow start: the hub dies meanwhile\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
    const hub7 = path.join(tmp, 'hub7.cjs');
    fs.writeFileSync(hub7, `const fs = require('fs'); const LS = require(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep.js'))});\nconst R = LS.createRemover({ logsDir: ${JSON.stringify(path.join(o7, 'job-logs'))}, workerPath: ${JSON.stringify(lateChild)} });\nR.sweep({ keep: { named: [], listed: [], skeleton: [], held: [] }, cutoff: Date.now(), max: 100, orphanDir: ${JSON.stringify(o7)} });\nconst t = setInterval(() => { let p = ''; try { p = fs.readFileSync(${JSON.stringify(pid7)}, 'utf8'); } catch { } if (p) { clearInterval(t); process.stdout.write('CHILD ' + p + '\\n'); } }, 5);   // the child is born (its batch handed) and still starting\nsetInterval(() => { }, 1000);\n`);
    const h7 = spawn(process.execPath, [hub7], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(h7);
    let o7out = ''; const childPid = await new Promise((resolve) => { const k = setTimeout(() => resolve(0), 8000); h7.stdout.on('data', (d) => { o7out += d; const m = /CHILD (\d+)/.exec(o7out); if (m) { clearTimeout(k); endOwn(h7, 'the hub ended as its child appeared'); resolve(Number(m[1])); } }); });
    const gone = await until(() => { try { fs.statSync('/proc/' + childPid); return false; } catch { return true; } }, 8000, 10);   // the child's own end
    const left7 = runsOn(o7, 'jb-0ld00011').length;
    ok(childPid > 0 && gateOf(gone) && left7 === 20 && !fs.readdirSync(o7).some((n) => n.startsWith(LS.ORPHAN_PREFIX)) && !fs.existsSync(walked), `THE CHILD KNOWS ITS HUB BY WHAT THE HUB TELLS IT: its hub killed the moment the child appeared, the child refused to START the batch (it never listed job-logs) and ended (${20 - left7} of 20 removed)`);
  }
  // a restart BETWEEN the count and the forget: the orphan's name is in the record, its file still there — never counted twice
  if (LS) {
    const o6 = mkDir('o6'); fs.mkdirSync(path.join(o6, 'job-logs'), { recursive: true });
    const b6 = Date.now() - 50 * DAY; for (let i = 0; i < 5; i++) seedRun(o6, 'jb-0ld00010', b6 + i * 1000, { ageMs: 30 * DAY });
    const oname = LS.ORPHAN_PREFIX + '424242-7.json';
    fs.writeFileSync(path.join(o6, oname), JSON.stringify({ removed: 3, entries: 9, jobDirs: 0, at: Date.now() }));
    fs.writeFileSync(path.join(o6, 'jobs-logs-sweep.json'), JSON.stringify({ catchUp: { startedAt: Date.now() - 3600e3, counted: 10, removed: 5, entries: 15, jobDirs: 0, passes: 2 }, last: null, heldSaid: [], owed: [], heldNow: [], orphansCounted: [oname] }));
    const { jm: N6, logs: LN6 } = boot(o6, { max: 20, gapMs: 15, bootDelayMs: 20 });
    await until(() => LN6.some((l) => /catch-up done/.test(l)), 10000, 10);
    ok(gateOf(LN6.some((l) => /catch-up done: 10 run dir\(s\) removed/.test(l))) && !fs.existsSync(path.join(o6, oname)), 'a restart between an orphan\'s count and its forget: its name in the record keeps it from being counted twice (done: 5 + 5 = 10), and its file is forgotten', LN6.filter((l) => /job-logs/.test(l)));
  }
  // round 4 §3 (a survivor pinned): A BATCH FROM A HUB ALREADY GONE IS NEVER STARTED, WHATEVER ITS OP — the hub killed the moment its
  // child appears (its batch message written), the child starting 400 ms late: a whole-dir batch, the record read, a forget, a note
  if (LS) {
    const late14 = path.join(tmp, 'late14-child.cjs');
    const pid14 = path.join(tmp, 'g14-child.pid');
    fs.writeFileSync(late14, `require('fs').writeFileSync(${JSON.stringify(pid14)}, String(process.pid)); const sab = new Int32Array(new SharedArrayBuffer(4)); Atomics.wait(sab, 0, 0, 400);   // a slow start: the hub dies meanwhile\nrequire(${JSON.stringify(WORKER)});\n`);
    const hub14 = path.join(tmp, 'hub14.cjs');
    fs.writeFileSync(hub14, `const fs = require('fs'); const LS = require(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep.js'))});\nconst [logsDir, op, args] = JSON.parse(process.argv[2]);\nconst R = LS.createRemover({ logsDir, workerPath: ${JSON.stringify(late14)} });\nif (typeof R[op] === 'function') R[op](...args);\nconst t = setInterval(() => { let p = ''; try { p = fs.readFileSync(${JSON.stringify(pid14)}, 'utf8'); } catch { } if (p) { clearInterval(t); process.stdout.write('CHILD ' + p + '\\n'); } }, 5);   // B-323e: the child is born (its batch handed) and still starting\nsetInterval(() => { }, 1000);\n`);
    const goneAtFork = async (logsDir, op, args) => {
      try { fs.unlinkSync(pid14); } catch { }   // B-323e: each child writes its own pid
      const h = spawn(process.execPath, [hub14, JSON.stringify([logsDir, op, args])], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(h);
      let o = ''; const pid = await new Promise((resolve) => { const k = setTimeout(() => { endOwn(h, 'a hub whose child never appeared'); resolve(0); }, 8000); h.stdout.on('data', (d) => { o += d; const m = /CHILD (\d+)/.exec(o); if (m) { clearTimeout(k); endOwn(h, 'the hub ended at the fork'); resolve(Number(m[1])); } }); });
      return pid > 0 && await until(() => { try { fs.statSync('/proc/' + pid); return false; } catch { return true; } }, 8000, 10);
    };
    const g14 = mkDir('g14'); const L14 = path.join(g14, 'job-logs'); fs.mkdirSync(L14, { recursive: true });
    fs.writeFileSync(path.join(tmp, 'g14-target'), 'kept'); fs.symlinkSync(path.join(tmp, 'g14-target'), path.join(L14, 'jb-11dc0014')); fs.mkdirSync(path.join(L14, 'jb-e0000014'));
    const torn14 = path.join(g14, 'jobs-logs-sweep.json'); fs.writeFileSync(torn14, '{ torn'); fs.writeFileSync(path.join(g14, LS.ORPHAN_PREFIX + '1-1.json.tmp'), '{');
    fs.writeFileSync(path.join(g14, LS.ORPHAN_PREFIX + '9-9.json'), JSON.stringify({ removed: 1, entries: 1, jobDirs: 0 }));
    const e1 = await goneAtFork(L14, 'whole', [['jb-11dc0014', 'jb-e0000014']]);
    const e2 = await goneAtFork(L14, 'state', [torn14, g14]);
    const e3 = await goneAtFork(L14, 'forget', [g14, [LS.ORPHAN_PREFIX + '9-9.json']]);
    const e4 = await goneAtFork(L14, 'note', [g14, [{ name: 'jobs.json.corrupt-unread', body: {} }]]);
    let lk = false; try { lk = fs.lstatSync(path.join(L14, 'jb-11dc0014')).isSymbolicLink(); } catch { }
    ok(gateOf(e1) && gateOf(e2) && gateOf(e3) && gateOf(e4) && gateOf(lk) && gateOf(has(L14, 'jb-e0000014')) && fs.readFileSync(torn14, 'utf8') === '{ torn' && gateOf(has(g14, LS.ORPHAN_PREFIX + '1-1.json.tmp')) && gateOf(has(g14, LS.ORPHAN_PREFIX + '9-9.json')) && !has(g14, 'jobs.json.corrupt-unread'), 'round 4 §3: a batch from a hub already gone is never started, WHATEVER its op — a whole-dir batch (a link and an empty job dir untouched), the record read (a torn record not renamed, a cut count kept), a forget, a note', { e1, e2, e3, e4, lk });
  }
  // round 4 §3: A STOP ON THE HUB'S REAL EXIT KEEPS THE IN-FLIGHT BATCH'S COUNT — a child-process hub that exits the way server.js
  // shutdownNow does (beginExit, the rank-0 flush, the jobs engine's shutdown, the last exitFlush, process.exit) mid-batch
  if (LS) {
    const slowX = path.join(tmp, 'slowX-child.cjs');
    fs.writeFileSync(slowX, `const fs = require('fs'); const rm = fs.rmSync; fs.rmSync = function (...a) { const t = performance.now() + 15; while (performance.now() < t) { } return rm.apply(this, a); };\nrequire(${JSON.stringify(WORKER)});\n`);
    const x9 = mkDir('x9'); fs.mkdirSync(path.join(x9, 'job-logs'), { recursive: true });
    const xb = Date.now() - 50 * DAY; for (let i = 0; i < 60; i++) seedRun(x9, 'jb-0ld0b009', xb + i * 1000, { ageMs: 30 * DAY });
    fs.writeFileSync(path.join(x9, 'jobs.json'), JSON.stringify([{ id: 'jb-0ld0b009', kind: 'task', name: 'often run', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: [] }]));
    const hubX = path.join(tmp, 'exiting-hub-x9.cjs');
    fs.writeFileSync(hubX, `const { JobManager } = require(${JSON.stringify(path.join(ROOT, 'src/jobs.js'))}); const SW = require(${JSON.stringify(path.join(ROOT, 'src/store-writer.js'))}).storeWriter();\nconst jm = new JobManager({ dataDir: ${JSON.stringify(x9)}, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => process.stdout.write(a.join(' ') + '\\n'), memoryRungs: [], logsSweep: { max: 20, gapMs: 30, restFactor: 1, bootDelayMs: 20, workerPath: ${JSON.stringify(slowX)} } });\njm.init(); setInterval(() => { }, 1000);\nprocess.on('SIGTERM', () => { try { SW.beginExit(); SW.exitFlush({ only: 'rank0' }); } catch { } jm.shutdown(); try { SW.exitFlush({ debtMs: 0 }); } catch { } process.exit(0); });   // THE EXIT'S ORDER (server.js shutdownNow)\n`);
    const leftX = () => runsOn(x9, 'jb-0ld0b009').length;
    const hx = spawn(process.execPath, [hubX], { stdio: ['ignore', 'pipe', 'ignore'] }); kids.push(hx);
    let outX = ''; hx.stdout.on('data', (d) => { outX += d; });
    const midX = await until(() => /catch-up: 60 run dir/.test(outX) && leftX() <= 34 && leftX() >= 24, 15000, 2);   // pass 1 recorded; pass 2 at least six removals in
    const exitedX = new Promise((r) => hx.once('exit', r)); endOwn(hx, 'the hub told to stop', 'SIGTERM'); await Promise.race([exitedX, sleep(8000)]);
    await sleep(80);
    let recX = null; try { recX = JSON.parse(fs.readFileSync(path.join(x9, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
    const goneX = 60 - leftX();
    // B-323e: the in-flight batch's count rides ITS COUNT FILE (its name not in the record — the next engine counts it once)
    const inflightX = fs.readdirSync(x9).filter((n) => LS.COUNT_NAME.test(n) && !((recX && recX.orphansCounted) || []).includes(n)).reduce((s, n) => { try { return s + (Number(JSON.parse(fs.readFileSync(path.join(x9, n), 'utf8')).removed) || 0); } catch { return s; } }, 0);
    const keptX = recX && recX.catchUp ? recX.catchUp.removed + inflightX : -1;
    ok(gateOf(midX) && gateOf(recX) && gateOf(recX.catchUp) && keptX >= goneX - 1 && keptX <= goneX, `round 4 §3: a stop on the hub's REAL exit road keeps the in-flight batch's count — the record the exit flushed says ${recX && recX.catchUp && recX.catchUp.removed}, the in-flight batch's count file ${inflightX} (B-323e: counted once by the next engine), ${goneX} are gone (a kill between a removal and its write may lag one)`, { midX, catchUp: recX && recX.catchUp, inflightX });
  }
  // round 4 §3 (a survivor pinned): what a ✕ owed BEFORE A RESTART is re-sent while the clean-up is PAUSED — the record read first
  if (LS) {
    const p13 = mkDir('p13');
    const owedR = seedRun(p13, 'jb-a8c0ff13', Date.now() - DAY), cand13 = seedRun(p13, 'jb-0e1a0b13', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    fs.writeFileSync(path.join(p13, 'jobs-logs-sweep.json'), JSON.stringify({ catchUp: null, last: null, heldSaid: [], owed: ['jb-a8c0ff13'], heldNow: [], orphansCounted: [] }));
    const { jm: P13 } = boot(p13, { bootDelayMs: 20 }, { logsSweepOn: () => false });
    await until(() => !has(owedR), 5000, 10); await settle(P13); await gcAt(P13, Date.now());
    ok(!has(owedR) && verdictOf(has(cand13)), 'round 4 §3: a ✕ owed BEFORE A RESTART is finished by the next engine while the clean-up is PAUSED (its record read first) — the clean-up\'s own candidate stays');
    P13.shutdown();
  }
  // round 4 (NOT ASKED, a reader's side note): the For-you store answers «written» when its flush finds memory already on disk too
  {
    const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
    const ut = fs.mkdtempSync(path.join(tmp, 'ut-')); const U = new UserTodoManager({ dataDir: ut, onChange() { } });
    U.flush(); U._dirty = true;   // nothing changed since the last write: memory IS on disk
    const w = typeof U.whenWritten === 'function' ? U.whenWritten() : null; U.flush();   // the release has no whenWritten: red by name
    const answered = !!w && await Promise.race([w.then(() => true), sleep(500).then(() => false)]);
    ok(verdictOf(answered), 'the For-you store\'s whenWritten is answered when its flush finds memory unchanged (a «said» never waits for an unrelated later write)');
    try { U.stop && U.stop(); } catch { }
  }
  // (B-323e: the IDLE leg is gone — no warm child exists to linger; r1283 (7): its «nothing pending» check could not fail)


  // ── §8 THE SMALL THINGS (round 3 §8) ───────────────────────────────────────────────────────────────────────────────────
  lap('§8 the small things');
  if (LS) {
    const W8 = require(path.join(ROOT, 'src/store-writer.js'));
    // a. the start line is said only once the record holding the open catch-up is ON DISK
    const s8 = mkDir('s8'); fs.mkdirSync(path.join(s8, 'job-logs'), { recursive: true });
    const sb = Date.now() - 50 * DAY; for (let i = 0; i < 30; i++) seedRun(s8, 'jb-0ld00012', sb + i * 1000, { ageMs: 30 * DAY });
    let onDiskAtStart = null; const logs8 = [];
    const J8 = new JobManager({ dataDir: s8, broadcast() { }, notifyUser() { return { ok: true }; }, memoryRungs: [], logsSweep: { bootDelayMs: 3600e3, restFactor: 1, max: 10, gapMs: 3600e3 },
      log: (...a) => { const l = a.join(' '); logs8.push(l); if (/job-logs catch-up: 30 run dir/.test(l)) { try { onDiskAtStart = JSON.parse(fs.readFileSync(path.join(s8, 'jobs-logs-sweep.json'), 'utf8')); } catch { onDiskAtStart = false; } } } });
    J8.init(); engines.push(J8); await J8.sweepLogs({ why: 'boot' });
    ok(gateOf(onDiskAtStart) && gateOf(onDiskAtStart.catchUp) && onDiskAtStart.catchUp.counted === 30, 'the catch-up\'s start line is said only once its record is ON DISK (a kill between never says it twice)');
    ok(gateOf(onDiskAtStart) && gateOf(onDiskAtStart.catchUp) && onDiskAtStart.catchUp.removed === 10 && onDiskAtStart.catchUp.passes === 1, `round 4 §3: the record on disk AT the start line already holds the opening pass (removed ${onDiskAtStart && onDiskAtStart.catchUp && onDiskAtStart.catchUp.removed} of 10, passes ${onDiskAtStart && onDiskAtStart.catchUp && onDiskAtStart.catchUp.passes}) — a kill right after it leaves the done line whole`);
    // b. a batch ended by a STOP keeps its count (progress after every removal)
    const slow8 = path.join(tmp, 'slow8-child.cjs');
    fs.writeFileSync(slow8, `const fs = require('fs'); const rm = fs.rmSync; fs.rmSync = function (...a) { const t = performance.now() + 15; while (performance.now() < t) { } return rm.apply(this, a); };\nrequire(${JSON.stringify(path.join(ROOT, 'src/job-logs-sweep-worker.js'))});\n`);
    const t8 = mkDir('t8'); fs.mkdirSync(path.join(t8, 'job-logs'), { recursive: true });
    const tb = Date.now() - 50 * DAY; for (let i = 0; i < 40; i++) seedRun(t8, 'jb-0ld00013', tb + i * 1000, { ageMs: 30 * DAY });
    const { jm: T8 } = boot(t8, { max: 10, gapMs: 20, workerPath: slow8 });
    T8.sweepLogs({ why: 'boot' });
    await until(() => T8._logsState && T8._logsState.catchUp && T8._logsState.catchUp.passes >= 1 && runsOn(t8, 'jb-0ld00013').length <= 27, 10000, 2);   // mid the second pass
    T8.shutdown(); await settle(T8); await sleep(50);
    // B-323e: an in-process stop does not end the in-flight child (the starter holds it; the hub's exit ends it) — its own end is
    // waited for, and its count rides its count file (its name not in the record: the next engine counts it once)
    await until(() => require(path.join(ROOT, 'src/server/child-starter.js')).childStarter().stats().pending === 0, 10000, 5);
    await W8.storeWriter().durable(path.join(t8, 'jobs-logs-sweep.json'));
    let r8 = null; try { r8 = JSON.parse(fs.readFileSync(path.join(t8, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
    const gone8 = 40 - runsOn(t8, 'jb-0ld00013').length;
    const inflight8 = fs.readdirSync(t8).filter((n) => LS.COUNT_NAME.test(n) && !((r8 && r8.orphansCounted) || []).includes(n)).reduce((s, n) => { try { return s + (Number(JSON.parse(fs.readFileSync(path.join(t8, n), 'utf8')).removed) || 0); } catch { return s; } }, 0);
    const kept8 = r8 && r8.catchUp ? r8.catchUp.removed + inflight8 : -1;
    ok(kept8 >= gone8 - 1 && kept8 <= gone8, `a batch ended by a STOP keeps its count: the record says ${r8 && r8.catchUp && r8.catchUp.removed}, the in-flight batch's count file ${inflight8}, ${gone8} gone (a kill between a removal and its write may lag one)`);
    // c. a catch-up record that cannot be READ makes the pass wait (said once, nothing removed, nothing overwritten); one that does not
    // PARSE is set aside and a fresh one starts
    const c8 = mkDir('c8'); fs.mkdirSync(path.join(c8, 'jobs-logs-sweep.json'));   // a directory in its place: EISDIR
    const c8Run = seedRun(c8, 'jb-0e1a00c8', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: C8, logs: LC8, items: IC8 } = boot(c8);
    await sweepAt(C8, Date.now()); await sweepAt(C8, Date.now());
    ok(gateOf(has(c8Run)) && gateOf(fs.statSync(path.join(c8, 'jobs-logs-sweep.json')).isDirectory()) && LC8.filter((l) => /the catch-up record could not be read/.test(l)).length === 1, 'a catch-up record that cannot be READ (a directory in its place): the pass WAITS — nothing removed, nothing overwritten, said once');
    const ic8 = IC8.filter((n) => n && n.fact === 'sweep-record-unread');
    ok(gateOf(LC8.some((l) => /the catch-up record could not be read: EISDIR — nothing removed; the clean-up waits until jobs-logs-sweep\.json can be read or is moved away/.test(l))) && ic8.length === 1 && ic8[0].words.params.file === 'jobs-logs-sweep.json' && gateOf(ic8[0].words.params.error) && ic8[0].words.params.error.key === 'a folder in its place (EISDIR)', 'round 4 §3: the journal names the cause (EISDIR) and the file, and ONE For-you item says what waits and what to move (over two passes)', { items: ic8.length });
    const d8 = mkDir('d8'); fs.writeFileSync(path.join(d8, 'jobs-logs-sweep.json'), '{ "catchUp": { torn');
    const d8Run = seedRun(d8, 'jb-0e1a00d8', Date.now() - 30 * DAY, { ageMs: 30 * DAY });
    const { jm: D8, logs: LD8 } = boot(d8); await sweepAt(D8, Date.now());
    ok(!has(d8Run) && gateOf(fs.readdirSync(d8).some((n) => /^jobs-logs-sweep\.json\.corrupt-\d+$/.test(n))) && verdictOf(LD8.some((l) => /the catch-up record did not parse — set aside as/.test(l))), 'a catch-up record that does not PARSE is set aside (said) and a fresh one starts — the pass goes on');
    // d. the orphan files: a cut write's .tmp is forgotten (said: its count is lost); a count that is not a remover's is never taken
    // verbatim; the forget comes only AFTER the record holding the count is on disk
    const e8 = mkDir('e8'); fs.mkdirSync(path.join(e8, 'job-logs'), { recursive: true });
    const eb = Date.now() - 50 * DAY; for (let i = 0; i < 4; i++) seedRun(e8, 'jb-0ld00014', eb + i * 1000, { ageMs: 30 * DAY });
    fs.writeFileSync(path.join(e8, LS.ORPHAN_PREFIX + '11-1.json.tmp'), '{"removed": 4');
    fs.writeFileSync(path.join(e8, LS.ORPHAN_PREFIX + '12-1.json'), JSON.stringify({ removed: -5, entries: 'lots' }));
    fs.writeFileSync(path.join(e8, LS.ORPHAN_PREFIX + '13-1.json'), JSON.stringify({ removed: 2, entries: 6, jobDirs: 0 }));
    fs.writeFileSync(path.join(e8, 'jobs-logs-sweep.json'), JSON.stringify({ catchUp: { startedAt: Date.now() - 3600e3, counted: 10, removed: 4, entries: 12, jobDirs: 0, passes: 1 }, last: null, heldSaid: [], owed: [], heldNow: [], orphansCounted: [] }));
    const { jm: E8, logs: LE8 } = boot(e8, { max: 20, gapMs: 15 });
    let recAtForget = null; const realF = E8._logsRemover(); const of = realF.forget; realF.forget = (dir, names) => { try { recAtForget = JSON.parse(fs.readFileSync(path.join(e8, 'jobs-logs-sweep.json'), 'utf8')); } catch { } return of(dir, names); };
    await E8.sweepLogs({ why: 'boot' }); await settle(E8);
    ok(gateOf(LE8.some((l) => /count file was cut while it was written \(jobs-remover-orphan-11-1\.json\.tmp\)/.test(l))) && gateOf(LE8.some((l) => /jobs-remover-orphan-12-1\.json does not hold a remover's count/.test(l))) && !fs.readdirSync(e8).some((n) => n.startsWith(LS.ORPHAN_PREFIX) && !((E8._logsState && E8._logsState.orphansCounted) || []).includes(n)), 'an orphan\'s cut write (.tmp) is forgotten and said; a count that is not a whole number of a batch is never taken verbatim (said, forgotten)');
    ok(gateOf(recAtForget) && gateOf((recAtForget.orphansCounted || []).includes(LS.ORPHAN_PREFIX + '13-1.json')) && gateOf(recAtForget.catchUp) && recAtForget.catchUp.removed >= 6, 'an orphan\'s file is FORGOTTEN only once the record holding its count is on disk (read from the disk at the forget)');
    // e. a set-aside-named file a PERSON made: its item says only what is true of it
    const f8 = mkDir('f8'); fs.writeFileSync(path.join(f8, 'jobs.json.corrupt-backup'), 'a person\'s copy');
    const { jm: F8, items: IF8 } = boot(f8); await sweepAt(F8, Date.now());
    const it8 = IF8.find((n) => n && n.fact === 'set-aside-other');
    ok(gateOf(it8) && it8.words.params.file === 'jobs.json.corrupt-backup' && gateOf(/named like a set-aside job record file/.test(it8.words.key)) && !IF8.some((n) => n && n.fact === 'records-held'), 'a set-aside-named file a PERSON made holds the clean-up with true words («named like a set-aside job record file — move it away if you do not need it»), never «unreadable job records»');
  } else ok(false, 'the small things (no remover on this tree)');

  // ── P4 THE CATCH-UP over 5 000 seeded dropped runs ─────────────────────────────────────────────────────────────────────
  lap('P4 the catch-up');
  const seedTree = (dir, n) => {
    const id = 'jb-5eed0001', listed = [];
    for (let i = 0; i < 20; i++) listed.push({ startedAt: Date.now() - DAY + i * 1000, endedAt: Date.now() - DAY + i * 1000 + 500, exit: 0, trigger: 'cron' });
    fs.mkdirSync(path.join(dir, 'job-logs'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify([
      { id: 'jb-5eedc404', kind: 'cron', name: 'often', state: 'scheduled', schedule: { everyMs: 900e3 }, nextFireAt: Date.now() + 3600e3, action: { type: 'notify', text: 'x' }, owner, access: { view: 'all', control: 'session' }, runs: [] },
      { id, kind: 'task', name: 'often run', cronParent: 'jb-5eedc404', state: 'done', owner, access: { view: 'all', control: 'session' }, runs: listed }]));
    for (const r of listed) seedRun(dir, id, r.startedAt);
    const base = Date.now() - 60 * DAY;
    for (let i = 0; i < n; i++) seedRun(dir, id, base + i * 900e3 % (40 * DAY) + i, { ageMs: 30 * DAY });
    return { id, listed: listed.map((r) => String(r.startedAt)) };
  };
  const d4 = mkDir('p4'); const t4 = seedTree(d4, 5000);
  ok(runsOn(d4, t4.id).length === 5020, 'seeded: 5 000 dropped runs (30 days old) + 20 listed');
  const answers4 = [], h = monitorEventLoopDelay({ resolution: 5 });
  const marks4 = path.join(tmp, 'marks-p4');
  const { jm: J4, logs: L4 } = boot(d4, { max: 500, gapMs: 25, bootDelayMs: 20, workerPath: countWorker(marks4) });
  const law = typeof J4.sweepLogs === 'function';
  if (typeof J4.sweepLogs === 'function') { const orig = J4.sweepLogs.bind(J4); J4.sweepLogs = (o) => { const p = orig(o); p.then((a) => answers4.push({ at: Date.now(), ...a })); return p; }; }
  h.enable();
  // B-323e (the box run at 32894265a): the done line is said once its record is ON DISK (the fresh read's find 7) — after `catchUp` is null — so the
  // wait is for the LINE and the pass's own end, never the record's field alone (it read the journal one durable write early: 9 answers, no done line)
  // r6349: the product's own done line FIRST, the folder read only after it (the poll no longer holds the loop it measures)
  const done4 = await until(() => J4._logsState && !J4._logsState.catchUp && (!law || (L4.some((l) => /catch-up done/.test(l)) && !J4._logsPassP)) && runsOn(d4, t4.id).length === 20, law ? 30000 : 1500, 10);
  h.disable();
  const worstMs = h.max / 1e6;
  ok(verdictOf(done4), 'the hub catches up BY ITSELF: the 5 000 dropped runs are gone, the 20 listed stay', `${runsOn(d4, t4.id).length} left`);
  ok(verdictOf(t4.listed.every((t) => has(d4, 'job-logs', t4.id, t))), 'nothing a record lists was touched');
  const real4 = answers4.filter((a) => !a.skipped && !a.error);
  // round 3 §9: a COUNT, never a pace — every pass it answered removed ≤ 500, and the product's own done line says ≥ 10 passes
  const passesSaid = (() => { const m = /— (\d+) pass\(es\) since/.exec(L4.find((l) => /catch-up done/.test(l)) || ''); return m ? Number(m[1]) : 0; })();
  ok(real4.length >= 1 && gateOf(real4.every((a) => a.removed <= 500)) && passesSaid >= 10, `PACED: at most 500 a pass (${real4.map((a) => a.removed).join(' ')}), ${passesSaid} passes said by the done line for 5 000`);
  ok(typeof J4._logsRestMs === 'number' && J4._logsRestMs >= 25, `each rest armed is at least the gap (${J4._logsRestMs} ms here; 30 s in the product) — the armed value, not a clock`);
  const kids4 = childRemovals(marks4);
  ok(gateOf(done4) && gateOf(offTheLoop(5000, kids4)) && kids4.kids >= 10, `OFF THE LOOP (a slow storage: ${SLOW_MS} ms a removal): every one of the 5 000 removals was made in a child — ${kids4.n} counted by ${kids4.kids} child process(es), ${kids4.hub} by the hub's own (the loop's worst delay over the catch-up read ${worstMs.toFixed(1)} ms: said, never judged — a pass of 500 on the loop is ≥ ${500 * SLOW_MS} ms of removals)`, kids4);
  const jl4 = L4.filter((l) => /job-logs/.test(l));
  ok(jl4.length === 2 && gateOf(/catch-up: 5,000 run dir\(s\) that started more than 14 days ago and no record lists — removing at most 500 per pass off the main thread, resting at least 25 ms/.test(jl4[0])) && verdictOf(/catch-up done: 5,000 run dir\(s\) removed \(15,000 entries\) and 0 job dir\(s\) no record names; 0 kept .* — \d+ pass\(es\)/.test(jl4[1])), 'SAID TWICE: once at the start with the count, once when done with the total — nothing in between', jl4);
  // CONTROL: ONE pass of the same removals ON the main thread (the release's shape: a synchronous rm per dir), the same slow
  // storage — the loop is held past the bound
  {
    const dc = mkDir('p4c'); const tc = seedTree(dc, 500); const hc = monitorEventLoopDelay({ resolution: 5 }); hc.enable();
    await sleep(20);
    for (const r of runsOn(dc, tc.id)) if (!tc.listed.includes(r)) { const t = performance.now() + SLOW_MS; while (performance.now() < t) { } fs.rmSync(path.join(dc, 'job-logs', tc.id, r), { recursive: true, force: true }); }
    await sleep(20); hc.disable();
    const goneC = 500 - runsOn(dc, tc.id).filter((r) => !tc.listed.includes(r)).length;
    ok(goneC === 500 && !offTheLoop(goneC, childRemovals(path.join(tmp, 'marks-p4c'))), `CONTROL: one pass of the same removals on the main thread (the release's shape) — ${goneC} gone, none made by a child: the fact reads it ON the loop (it held the loop ${(hc.max / 1e6).toFixed(0)} ms)`);
  }
  // THE RED's ROAD (r6349), FORMED AT WILL (no load, no signal): a stall of 80 ms the SUITE places on the loop inside a catch-up —
  // the loop's worst delay reads it (the release's «< 60» red on it) while every removal was made in a child
  {
    const df = mkDir('p4f'), mf = path.join(tmp, 'marks-p4f'); const tf = seedTree(df, 1000); const hf = monitorEventLoopDelay({ resolution: 5 });
    const { jm: JF, logs: LF } = boot(df, { max: 500, gapMs: 25, bootDelayMs: 20, workerPath: countWorker(mf) });
    const lawF = typeof JF.sweepLogs === 'function'; let stalled = false;
    if (lawF) { const orig = JF.sweepLogs.bind(JF); JF.sweepLogs = (o) => { const p = orig(o); p.then(() => { if (!stalled) { stalled = true; const t = performance.now() + 80; while (performance.now() < t) { } } }); return p; }; }
    hf.enable();
    const doneF = await until(() => JF._logsState && !JF._logsState.catchUp && (!lawF || (LF.some((l) => /catch-up done/.test(l)) && !JF._logsPassP)) && runsOn(df, tf.id).length === 20, lawF ? 20000 : 1500, 10);
    hf.disable();
    const kf = childRemovals(mf), wf = hf.max / 1e6;
    ok(gateOf(doneF) && gateOf(stalled) && wf >= 80 && verdictOf(offTheLoop(1000, kf)), `FORMED AT WILL: a stall of 80 ms the suite placed on the loop inside a catch-up reads as its worst delay (${wf.toFixed(1)} ms — the release's «< 60» red on it) while every removal was made in a child (${kf.n} by ${kf.kids}, ${kf.hub} by the hub): the number reads whatever holds the loop, the count reads the removals`, { kf, wf, doneF, stalled });
  }

  // ── P5 A RESTART IN THE MIDDLE OF THE CATCH-UP ─────────────────────────────────────────────────────────────────────────
  lap('P5 a restart in the middle');
  const d5 = mkDir('p5'); const t5 = seedTree(d5, 5000);
  const { jm: A, logs: LA } = boot(d5, { max: 500, gapMs: 60, bootDelayMs: 20 });
  const mid = await until(() => A._logsState && A._logsState.catchUp && A._logsState.catchUp.passes >= 3, typeof A.sweepLogs === 'function' ? 20000 : 1500, 5);
  A.shutdown();
  if (mid) await require(path.join(ROOT, 'src/store-writer.js')).storeWriter().durable(A.logsSweepFile);
  const leftAtRestart = runsOn(d5, t5.id).length - 20;
  ok(gateOf(mid) && leftAtRestart > 0 && leftAtRestart < 5000, `the first engine stopped mid catch-up (${5000 - leftAtRestart} removed, ${leftAtRestart} left)`);
  const { jm: B, logs: LB } = boot(d5, { max: 500, gapMs: 25, bootDelayMs: 20 });
  const done5 = await until(() => runsOn(d5, t5.id).length === 20 && B._logsState && !B._logsState.catchUp && (typeof B.sweepLogs !== 'function' || (LB.some((l) => /catch-up done/.test(l)) && !B._logsPassP)), typeof B.sweepLogs === 'function' ? 20000 : 1500, 10);   // the done line, said once its record is on disk (as P4's wait)
  const jlA = LA.filter((l) => /job-logs/.test(l)), jlB = LB.filter((l) => /job-logs/.test(l));
  ok(verdictOf(done5), 'the restarted hub resumes by itself and finishes');
  ok(jlA.length === 1 && gateOf(/catch-up: 5,000/.test(jlA[0])) && jlB.length === 1 && verdictOf(/catch-up done: 5,000 run dir\(s\) removed/.test(jlB[0])), 'said twice across the restart: the start once (the first engine), the done once with the WHOLE total (the second)', { A: jlA, B: jlB });
  ok(verdictOf(t5.listed.every((t) => has(d5, 'job-logs', t5.id, t))), 'nothing a record lists was touched across the restart');
  let rec5 = null; try { rec5 = JSON.parse(fs.readFileSync(path.join(d5, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
  await require(path.join(ROOT, 'src/store-writer.js')).storeWriter().durable(path.join(d5, 'jobs-logs-sweep.json'));
  try { rec5 = JSON.parse(fs.readFileSync(path.join(d5, 'jobs-logs-sweep.json'), 'utf8')); } catch { }
  ok(gateOf(rec5) && rec5.catchUp === null && gateOf(rec5.last) && rec5.last.more === false, 'the catch-up\'s record (through the store writer) closes: catchUp null');
  // a pass that FAILS inside an open catch-up never stalls it: the retry is re-armed (5 min in the product)
  if (typeof B.sweepLogs === 'function') {
    B._logsState.catchUp = { startedAt: Date.now(), counted: 1, countedEntries: 1, removed: 0, entries: 0, passes: 0 };
    const realRm5 = B._logsRemover(); B._logsRm = { ...realRm5, sweep: async () => ({ error: 'held', held: true }), whole: (...a) => realRm5.whole(...a), settled: () => realRm5.settled(), busy: () => realRm5.busy(), held: () => true, stop: () => realRm5.stop() };
    if (B._logsGapT) { clearTimeout(B._logsGapT); B._logsGapT = null; }
    await B.sweepLogs({ why: 'catch-up' });
    ok(!!B._logsGapT && verdictOf(B._logsState.catchUp), 'a failed pass inside an open catch-up re-arms its retry (the catch-up never stalls)');
    clearTimeout(B._logsGapT); B._logsGapT = null; B._logsRm = realRm5;
    await B._gc();
    ok(!B._logsState.catchUp || !!B._logsGapT, '…and with no timer armed, the hourly gc picks the catch-up up itself');
  } else ok(false, 'a failed pass never stalls a catch-up (no law on this tree)');

  // ── a SKELETON registry keeps everything; a READ-ONLY engine removes nothing ──────────────────────────────────────────
  lap('§K skeleton + read-only');
  const d6 = mkDir('p6'); fs.writeFileSync(path.join(d6, 'jobs.json'), '{ not json');
  const skRun = seedRun(d6, 'jb-5ce1e7a1', Date.now() - 40 * DAY, { ageMs: 40 * DAY });
  const { jm: K } = boot(d6);
  ok(gateOf(K.jobs.has('jb-5ce1e7a1')) && K.jobs.get('jb-5ce1e7a1').state === 'unverified', 'a corrupt store recovers a skeleton from the job dir');
  await sweepAt(K, Date.now() + 15 * DAY);
  ok(verdictOf(has(skRun)), 'the skeleton\'s run dir stays (its empty run list is not «lists nothing»)');
  const ro = Object.assign(Object.create(JobManager.prototype), { readOnly: true, d: { log() { } } });
  const roAns = typeof ro.sweepLogs === 'function' ? await ro.sweepLogs() : null;
  ok(gateOf(roAns) && roAns.skipped === 'read-only', 'a read-only engine runs no pass');
} catch (e) {
  fail++; console.error('  ✗ the suite threw — ' + (e && e.stack || e));
} finally {
  for (const k of kids) endOwn(k, 'a child of this suite');   // one whose exit is in needs none
  for (const jm of engines) { try { jm.shutdown(); } catch { } for (const t of jm._timers || []) clearInterval(t); }
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
}
console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} — ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
