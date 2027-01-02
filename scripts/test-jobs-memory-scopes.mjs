#!/usr/bin/env node
// THE MEMORY BOUND OF A BACKGROUND JOB (lane jobs-memory-bound, F6 of B-7f9e) — the HEAVY half: every leg here spawns REAL
// processes (the real engine + the real data/bin wrapper, a scratch dataDir per leg) and most of them REAL user-systemd scopes,
// so by the tier rule (B-f4cb) it is a heavy suite (acceptance round 6 split it from scripts/test-jobs-memory.mjs, which keeps
// the PURE and in-process rows). EVERY NAME IT CLAIMS IS ITS OWN RUN'S: a scope is `jobs-memory-bound-test-<pid>-…`, and the
// leak row and the cleanup touch that prefix alone (round 5's machine-wide prefix let two copies at once kill each other's live
// scopes and count them as leaks — 5 of 10 runs red under overlap).
//   §3 REAL  the wrapper PROVES the rung before the job runs and ENFORCES it: ① the cgroup rung (a scope of the user systemd,
//            where one answers — SKIP said elsewhere); ② the rlimit rung (forced) under THIS node; ③ a systemd-run that refuses
//            OOMPolicy (< 253) and ④ one that never answers ⇒ the job runs ONCE on the next rung; ⑤ a manager < 253; ⑥ the
//            instance's cap; ⑦ a stop ENDS THE JOB (a job deaf to SIGTERM, a wrapper killed alone); ⑧ a refused rung's timer;
//            ⑨ the cap is what CONTAINS the scope; ⑪ a stop's grace is its own; ⑫ what a job leaves running (the ruling);
//            ⑬ a replay awaits its predecessor's reap; ⑭ one flag, one meaning; ROUND 6: ㉑ a kill timer belongs to its run;
//            ㉒ a stop drains the group the way an end does (a pod's rung); ㉓ the record says what it could not see (setsid);
//            ㉔ the clear scans the group at clear time; ㉕ the keeper is known by its PID; ㉖ a record past its bound says so;
//            ㉗ a boot's reap past its bound is retried (a real scope); ㉘ a kept scope's stop under a held read SIGTERMs blind;
//            ㉙ every start of a service waits for what is pending; ROUND 7: ⑭ driven by STATE (the wrapper's own «stop:» line,
//            a 1 s grace — never a sleep); ㉟ a stop's intent written before its signal; ROUND 8: ㊱ A STOP HAS ONE CLOCK (at
//            the production ratio — the wrapper's grace = the engine's, 0.4 s, 2 s and 10 s at once: the wrapper's end comes
//            before the engine's kill step); ㊶ who signalled whom (a wrapper signalled alone, an intent nobody delivered);
//            ㊷ UNKNOWN blocks a spawn (a live service whose pid.json the next boot can never read); ROUND 9: ㊸ a main that
//            LEFT the wrapper's group (setsid) hears the engine's stop from the wrapper; ㊹ ONE SIGNAL PER PID PER STOP STEP (a
//            main whose cleanup a second signal cuts: the wrapper signalled alone, the engine's stop — the pod's rung and the
//            cgroup rung); ROUND 10: ㊺ A STOP GOES ONCE (Stop pressed twice; an agent's SIGINT, then the person's Stop; a Stop
//            while the wrapper drains what an ended task left; a SIGTERM to the wrapper then — both rungs); ㊻ THE MAIN IS THE
//            HANDLE the wrapper spawned (a reaped main's pid, held by another process since, is never signalled); ROUND 10c:
//            ㊱ at 0.1 s too — what got less than the full grace is counted OF WHAT IT LEFT, never more than it left; ROUND 11:
//            ㊾ A STOP HEARD IS A STOP HEARD — what got less than the full grace is what was KILLED that no SIGTERM reached (the
//            stop step's or the drain's): a helper the drain SIGTERMs, ended at once, is not counted; an escapee killed with no
//            SIGTERM ever is; ROUND 12: KILLED WITHOUT ITS GRACE — ㊾ late-killed: SIGTERMed by the drain once the grace is up
//            and killed in that pass is counted (the termed table names each SIGTERM's pass); ㊱ asserts 0 ≤ short ≤ n, never the
//            count a fork race decides. BY STATE, NEVER BY THE BOX'S SPEED (the .364 CI mirror red twice at load ~4; one
//            core at 25 % here): ㊶ ㊻ the job ends on the leg's word after its intent; ㊺ ㊻ a cleanup ends on the leg's word after
//            the second stop (the wrapper's own «stop:» line); ㉓ ㉔ ㉖ the stop's clear awaited (the engine's own promise); ⑪ the
//            exit record says «by its own hand» (no 0.6 s ceiling) — a wait's cap is a hang guard, never a verdict
//            B-e212 (主开发 r8001 / r8008): ㊿ WHAT A PROCESS THAT HEARD THE STOP STARTS IS ITS OWN WORK IN THE GRACE — the old
//            member's outside date writes its mark; a new worker runs to the close and no longer; a placed-missed process and
//            its child keep the release's rule; a cleanup script's own command is spared (reds: the release's drain, a time
//            rule, no passing down); ㊾ D and ㊱ say the spared clause (never «short» of what had the grace)
//   §4 REAL  the park law through the engine's own doors (a boot replay counts like a run; a restart resets it — a service, a cron)
//   §5 REAL  the boot's judge over a fake cgroup (the instance's OOM count rose; a rolling update; a SIGKILL from outside)
// RED on ef0012b5 (round 5): ㉑ the new run killed at the first stop's grace, labelled; ㉒ the deaf member survived the stop,
// unsaid; ㉓ nothing said, nothing kept; ㉔ the late child ran on; ㉕ the impostor taken for the keeper; ㉖ 6 of 70 survived; ㉗ the
// boot's reap dropped; ㉘ no SIGTERM, «10 s after its SIGTERM» said; ㉙ started beside the old scope. RED on 336761e5 (round 6):
// ⑭ waits for a «stop:» line no wrapper writes; ㉟ kept, no `cleared`; ㊱ the escapee's SIGTERM and SIGKILL 17 ms apart; its own
// copy of ⑭ (a 50 ms sleep into a 0.15 s window) red in 4 of 5 pairs started 0.25 s apart. RED on e7147b71 (round 7): ㊱ at 2 s
// and 10 s the engine killed the wrapper mid-drain (no exit.json, the escapee alive); ㊶ the helper never heard a SIGTERM (killed
// at the grace under words claiming one); ㊷ a second run beside the live one. RED on 887e8d66 = 4ef7e9494 (round 8, shipped in
// 2.369.363): ㊸ the setsid main never heard a SIGTERM — SIGKILLed at the grace under «did not end on SIGTERM»; ㊹ the main
// signalled twice — the pod's rung, a wrapper signalled alone (its forward, then its group loop 13 ms later); the cgroup rung,
// the engine's own stop and a SIGINT to the wrapper (the group's signal, then the scope's) — code 143 mid-cleanup. RED on
// 8ad58d8b (round 9, the hotfix's first cut): ㊺ a second signal on both rungs — the second press, the person's Stop after an
// agent's SIGINT, a Stop while a task's leftover drained (the engine's group signal again); a SIGTERM to the wrapper then, on
// the cgroup rung (the drain's `systemctl kill` unrecorded) — code 143 mid-cleanup; ㊻ the holder of the reaped main's pid
// SIGTERMed (+0.5 s), recorded «mainBy wrapper». RED on 63a311ad0 (round 10, the hotfix's second cut): ㊱ «short 4» of n 3 —
// `short` judged by 10 % of the grace over every SIGTERM of the run: the escapee the stop step reached 30–60 ms in and its
// first child (ended before the drain) counted; at 0.1 s always (10 ms), at 0.4 s once the scan passes 40 ms (115/2 here, 56
// ms). Earlier rounds: the report.
// Load: each job allocates ≤ 512 MB once (most far less, the cgroup legs stop at 256 MB), no busy loop; the legs run at once
// (the longest: ㊱'s 10 s grace — the production one — about 11 s); scratch dataDirs under os.tmpdir(), one per leg.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { anchored } from './scratch.mjs';
import { stopScenes } from './lib/stop-scenes.mjs';
import { heldEnds } from './lib/held-ends.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const M = require('../src/job-model.js');
const { JobManager, WRAPPER_PROTO } = require('../src/jobs.js');   // lane vault-job-road: the wrapper is called with the server's own protocol
const L = await import(new URL('../src/lib/jobs-layout.js', import.meta.url));
// the wrapper's PURE judges: a require() with no ctl dir on argv (an older wrapper has none — and would exit: not required)
const WRAPPER_SRC = fs.readFileSync(path.join(REPO, 'data/bin/job-wrapper.js'), 'utf8');
// r8881 (the master run of 2.369.434): the drain's scan says its OWN word as a «stop:» line — one it could not read twice, one still
// ending, a scan cut at its bound (B-d8f4 r2215 / r4302) — never an outcome (r5663, ㊶); and the wrapper's look line, where a placed
// copy reads a named process as inside an exec
const SCAN_WORD = /^\[job-wrapper\] stop: its scan for what left its group (could not read \d+ process(es)? |met \d+ process(es)? of ours still ending|read only part of the processes)/;
const WRAPPER_LOOK_AT = "  const look = (e, r, second) => {\n    const v = envOf('/proc', e, r);";
const JW = (() => { if (!/module\.exports = \{ allocationRefused/.test(WRAPPER_SRC)) return {}; const argv = process.argv.splice(2); try { return require('../data/bin/job-wrapper.js'); } finally { process.argv.push(...argv); } })();
let pass = 0, fail = 0, skip = 0;
const ok = (c, n, e) => { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 25) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch { } await sleep(step); } return false; };
const read = (f) => { try { return fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { return ''; } };
const readJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const fn = (name) => (typeof M[name] === 'function' ? M[name] : () => ({})); // the base has none of these: its rows go RED, never a throw
const LF = (name) => (typeof L[name] === 'function' ? L[name] : () => '');
const WF = (name) => (typeof JW[name] === 'function' ? JW[name] : () => ({}));
const act = (E, m, ...a) => (typeof E[m] === 'function' ? E[m](...a) : {}); // an engine door the base lacks answers nothing
const MiB = 1024 * 1024;


// ── the real engine over scratch dataDirs (one per leg), the worktree's REAL wrapper copied in (as test-jobs-engine does).
// The REAL legs are independent (a dataDir, a lock and engines of their own) and run AT ONCE; their rows print in order.
const PREFIX = `jobs-memory-bound-test-${process.pid}`; // THIS run's scopes are named so — and none outlives it (asserted at the end); never another run's
const said = [], logs = [], engines = [], dirs = [];
const owner = { conversation: { backend: 'claude', id: 'conv-M' }, sessionId: 'sess-M', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const caller = { conversationId: 'conv-M', sessionId: 'sess-M', sessionCreatedAt: 1, groups: new Set() };
const scratch = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-jobs-mem-'));
  fs.mkdirSync(path.join(d, 'bin'), { recursive: true });
  fs.copyFileSync(path.join(REPO, 'data/bin/job-wrapper.js'), path.join(d, 'bin', 'job-wrapper.js'));
  dirs.push(d);
  return d;
};
// r4341 (主开发: the 2.369.419 mirror, red-then-green on Node 24 — «a service on a rung without a scope keeps it too: its stop stops it» read
// stopped false): THE FORCED-STOP FAMILY's FACT (scripts/lib/stop-scenes.mjs, line 975). A read after a stop or a run's end waits until each
// process is GONE or QUIET (asleep, no signal pending, not exiting), its stop's own answer (its journal line, its exit record, an empty
// scope) waited for FIRST. Never a fixed span, never a short bound read as «false». Every wait is generous (20 s) and its expiry is a NAMED
// line in `expired`, judged by one HARNESS leg at the end
const SS = stopScenes({ D: scratch(), mine: [], ROOT: REPO }), PI = require(path.join(REPO, 'src/proc-identity.js'));
// B-a2fc (主开发 r15612): AN END THAT WAS NOT SENT IS A RED OF ITS OWN, by name. What a run left, or a scene ends itself, is ended by the
// identity read WHEN ITS NUMBER WAS FIRST SEEN (its start with it), never by the number at the end; one gone by then has none and needs no end
const { endOwn, endKnown, endLed } = heldEnds((name, answer) => ok(false, name, answer));
const endSeen = (id, what) => (id ? endKnown(id, what) : null);
const settled = async (pids, what) => { for (const p of pids) { const id = Number(p) > 1 ? PI.identityOf(Number(p)) : null; if (id) await SS.settleOn(id, `${what} (pid ${p})`); } };
const goneAll = async (pids, what) => { await settled(pids, what); return pids.every((p) => !alive(p)); };
const fact = async (fn, what, ms = 20000) => { if (await until(fn, ms, 10)) return true; SS.expired.push(`${what}: not met in ${ms / 1000} s`); return false; };
/** the number a process wrote of itself into a file, 0 until it stands there: what writes such a file, a shell's `>` or node, makes it first and writes behind that, so one that is there may be empty for an instant */
const pidIn = (f) => { try { return Number(fs.readFileSync(f, 'utf8')) || 0; } catch { return 0; } };
// row B-1ec1 slice A (主开发 r14247): a boot's replay of a job whose last run's records are not answered is PENDING (the deferred road awaits
// them): what the boot DECIDED for each job — started or refused — awaited before a leg reads it (job._starting: the pending start)
const booted = async (E) => { for (const j of E.jobs.values()) while (j._starting) await j._starting; return E; };
// a FAKE tool in a leg's <dataDir>/bin — first on the job's PATH (the engine puts it there), so the wrapper meets it
const fake = (dir, name, body) => fs.writeFileSync(path.join(dir, 'bin', name), `#!/bin/sh\n${body}\n`, { mode: 0o755 });
const realOf = (cmd) => String(spawnSync('sh', ['-c', `command -v ${cmd}`], { encoding: 'utf8' }).stdout || '').trim();
// 主开发 r11874 (1) (the 2.369.443 hosted proof, run 49182826779: ㊿L (G-b) red on a first try — the clear's walk cut at the members
// scan's 250 ms bound among the runner's ~392 processes, 35 unread; a cut walk proves nothing, so the record stayed and no end was said):
// A STAND-IN PROCESS ROOT HOLDING THE SCENE's OWN PROCESSES AMONG OTHERS THAT ARE NOT ITS OWN, rebuilt before each walk — each a link to
// its real /proc entry. The scene's own: the numbers its own files name (K, C, D: re-parented away from this suite once the job's main
// ends, so named, never searched for); the others: every other process this suite started (its descendants by the parent chain — the
// starters, the other scenes' wrappers, the walks' children). Only stat lines are read to build it (world-readable): never another
// process's environ. The walk judges by its mark and its group among them, as on /proc — and is never cut by the machine's others.
// WHAT STANDS ABOVE THE SCENE's OWN IS IN IT TOO, up to the first process or this one: the walk judges a row by the shape of each process
// above it, read afresh. Where a user's service manager takes K over, a root without it answered nothing for it; the clear's first answer
// was as old as its grace by the late walk, so what stood there «could not be judged» — on such a machine alone, at each run
const procParent = (p) => { try { const s = fs.readFileSync(`/proc/${p}/stat`, 'utf8'); return Number(s.slice(s.lastIndexOf(')') + 2).split(' ')[1]) || 0; } catch { return 0; } };
const suiteTree = () => {
  const parent = new Map();
  for (const e of fs.readdirSync('/proc')) if (/^\d+$/.test(e)) { const pp = procParent(e); if (pp) parent.set(Number(e), pp); }
  const out = new Set();
  for (const p of parent.keys()) { let q = parent.get(p), hop = 0; while (q > 1 && hop++ < 64) { if (q === process.pid) { out.add(p); break; } q = parent.get(q) || 0; } }
  return out;
};
const worldRoot = (dir, own) => {
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const mine = own.map(Number).filter((p) => p > 1), all = new Set([...suiteTree(), ...mine]);
  for (const p of mine) for (let q = procParent(p), hop = 0; q > 1 && q !== process.pid && hop < 64; q = procParent(q), hop++) all.add(q);
  for (const p of all) { try { fs.symlinkSync(`/proc/${p}`, path.join(dir, String(p))); } catch { } }
  return all.size;
};
// THE INSTANCE every leg runs on unless it names its own: no memory.max (a host that caps nothing) — the suite's own cgroup
// may carry one (env.sh's scope: 24 GiB), and the cap would then lower an owner's 0; leg ⑥ names an 8 GiB instance
const NO_LIMIT = (() => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-jobs-mem-nolimit-')); fs.writeFileSync(path.join(d, 'memory.max'), 'max\n'); dirs.push(d); return d; })();
const engineIn = (dir, JM = JobManager) => (extra = {}) => {   // JM: a control's copy of the engine (r8131 (l))
  const E = new JM({ dataDir: dir, broadcast: () => { }, notifyUser: (n) => said.push({ ...n, text: String(n.words.key).replace(/\{(\w+)\}/g, (m, k) => (n.words.params && n.words.params[k] !== undefined ? String(n.words.params[k]) : m)), i18n: { text: n.words } }), log: (...a) => logs.push(a.join(' ')), memoryUnitPrefix: PREFIX, memoryLimitDir: NO_LIMIT, ...extra });
  E.init();
  for (const t of E._timers) clearInterval(t); // the suite drives the sweep itself (no 5 s tick)
  E._timers = [];
  engines.push(E);
  return E;
};
// (r183's class, the hosted red of ci/prep414c: under the store writer (lane lg-store-writes U4) a save is OWED until it lands, and its
// bytes are made AT the landing — the shutdown's landing wrote this helper's own flip below, so the next engine read every service
// «not wanted» and replayed nothing. The store lands HERE as the engine left it (what the hub's stop writes), THEN the flip — the
// helper's device so that its backoff timers find nothing to restart — never reaches the disk)
const stopEngine = (E) => { { const r = E._writer().flushSync([E.file, E.notifsFile]); if (r.deferred || (r.left && r.left.length)) throw new Error(`the engine's store did not land before its stop: ${JSON.stringify(r.left)}`); } for (const j of E.jobs.values()) j.desiredUp = false; E.shutdown(); }; // its backoff timers find nothing to restart
// THE DEATH (主开发 r215 — a death or boot scene leaves on disk ONLY what a hub that dies would leave; a teardown never changes a record a
// later write can still carry): the scene's save LANDS (the hub died after it — the bytes the next boot reads), then the engine dies
// with NO shutdown: read-only (no later write of it can land anything), its intervals ended (a dead process runs none), its services'
// wish quieted in memory only (never written: read-only). Its lock stays as a dead hub leaves it (this process's pid — the next engine
// takes it). The next engine proves the replay with trigger boot over the dead one's bytes
const dieEngine = (E) => {
  E._save();
  { const r = E._writer().flushSync([E.file, E.notifsFile]); if (r.deferred || (r.left && r.left.length)) throw new Error(`the scene's save did not land before the death: ${JSON.stringify(r.left)}`); }
  E.readOnly = true; for (const t of E._timers || []) clearInterval(t);
  for (const j of E.jobs.values()) j.desiredUp = false;
};
const ctlOf = (j) => path.dirname(j.runs[j.runs.length - 1].log);
// the run is over when its exit record exists AND its wrapper is gone (it writes exit.json, then exits — a sweep between the
// two sees it alive and judges nothing; the engine's own 5 s tick would judge it next)
// row B-1ec1 slice A (主开发 r14247): «its wrapper gone» read as the doors read a record — a record NOT ANSWERED yet is no answer (each
// look asks it again), never «not alive»: the waits below returned while a wrapper still drained, before the pass could end its run.
// An answered absent (no stamp) reads gone, as the base read it
const goneOf = (E, j) => { const run = j && j.runs && j.runs[j.runs.length - 1], a = run ? E._recKept(j, run, 'pid.json') : null; if (a && a.state === 'unreadable' && a.waiting) return false; return !E._verifyAlive(E._readStamp(j)); };
const settle = async (E, j, ms = 8000) => { const done = await until(() => fs.existsSync(path.join(ctlOf(j), 'exit.json')) && goneOf(E, j), ms, 10); await E._sweep(); await lineLanded(j); return done; };   // 主开发 r11096 MUST B: the end's last line lands off the loop — waited on as a fact
// a run is RUNNING its job once the wrapper proved the bound (bound.json confirmed — the go was said) and is alive
const running = (E, j, ms = 4000) => until(() => { const b = readJson(path.join(ctlOf(j), 'bound.json')); return b && b.confirmed && E._verifyAlive(E._readStamp(j)); }, ms, 10);
// the instance restarts under a run: its whole group SIGKILLed at once — no exit record (as under memory.oom.group)
const killGroup = async (E, j) => { const st = (await E.pressReady(j), E._readStamp(j)); /* row B-1ec1 slice A (主开发 r14247): the stamp read as the doors read it — a record not read yet killed nothing */ if (st && st.pid) PI.signalIdentity(st, 'SIGKILL', { group: true }); return until(() => !E._verifyAlive(st), 3000, 10); };   // B-a2fc (r12477 / r12633): by the engine's stamp, the choke point's group form — a leader gone gets nothing
const lastRun = (j) => j.runs[j.runs.length - 1] || {};
// 主开发 r11096 MUST B: a run's end keeps its last line when its read LANDS (off the loop, never awaited by the sweep) — every leg that
// reads it waits on THAT FACT, bounded (the line kept, or its «not read» words; a run that does not end terminal keeps none)
const lineLanded = (j, ms = 4000) => until(() => { const r = lastRun(j); return !r.endedAt || r.lastLine != null || !!r.lastLineNot || !['failed', 'done', 'interrupted', 'missed'].includes(j.state); }, ms, 5);
const NODE = process.execPath;
// round 11 (主开发): THE SUITE'S FLOOR — the probe its heavy pin was calibrated with: graceful jobs' exit under the suite's own
// kind of load — FLOOR_PAR nodes at once, each whose SIGTERM cleanup is a FIXED piece of work (FLOOR_WORK iterations), from the
// SIGTERM to its exit; a round's number = its slowest, the median of 3 rounds, before any leg runs. Slower than FLOOR_MS, the box
// is below the calibrated pin: the RATIO rows (a wall-clock bound on how FAST something happens — a named debt: their order form
// is the fix) are SKIPPED BY NAME, the number printed; the ORDER rows (before the engine's kill step, after the grace) run
// everywhere — never a false red, never a silent pass
const FLOOR_MS = 110, FLOOR_WORK = 5e7, FLOOR_PAR = 4; // calibrated 2026-10-30: unpinned 83 ms (the ratio rows green in every run); three cores (the pin that reproduces the runner's 7 reds) 133–156 ms — the ratio rows green at load 7, red at load 13 with the probe at 144; two cores 170 ms (red)
const FLOOR = await (async () => {
  const one = () => new Promise((res) => {
    let t0 = 0;
    const c = spawn(NODE, ['-e', `process.on('SIGTERM',()=>{let x=0;for(let i=0;i<${FLOOR_WORK};i++)x+=Math.sqrt(i);process.exit(x>0?0:1)});process.stdout.write('r');setInterval(()=>{},1e5)`], { stdio: ['ignore', 'pipe', 'ignore'] });
    c.stdout.once('data', () => { t0 = Date.now(); endOwn(c, 'a probe child of the floor', 'SIGTERM'); }); // our own child, by its handle
    c.on('exit', () => res(Date.now() - t0));
  });
  const rounds = []; for (let i = 0; i < 3; i++) rounds.push(Math.max(...await Promise.all(Array.from({ length: FLOOR_PAR }, one))));
  const med = [...rounds].sort((a, b) => a - b)[1];
  return { ms: med, all: rounds, slow: med > FLOOR_MS };
})();
console.log(`[floor] ${FLOOR_PAR} graceful jobs' exit at once (${FLOOR_WORK} iterations of cleanup each): ${FLOOR.ms} ms (rounds ${FLOOR.all.join(', ')}) — the calibrated floor ${FLOOR_MS} ms: ${FLOOR.slow ? 'SLOWER — the ratio rows are skipped by name' : 'the ratio rows run'}`);
const ratioRow = (ok, name, cond, words, e) => {
  if (FLOOR.slow) { skip++; ok.say(`  - SKIP ${name} — a wall-clock RATIO: this box's graceful exits took ${FLOOR.ms} ms, past the calibrated floor ${FLOOR_MS} ms (a debt: its order form is the fix)`); return; }
  ok(cond, words, e);
};
const GROW = 'const b=Buffer.alloc(512*1024*1024,1); console.log("survived", b.length)';                     // touches 512 MB (the cgroup legs stop it at 256)
const RESERVE = 'const a=Buffer.allocUnsafe(512*1024*1024), b=Buffer.allocUnsafe(512*1024*1024); console.log("survived", a.length + b.length)'; // maps 1 GB, touches ~0 (RLIMIT_DATA counts the mapping)
const HOLD = 'const b=Buffer.alloc(96*1024*1024,1); setInterval(()=>b[0]++, 60000)'; // ~110 MB anon, held
// RESERVE — or, while the flag file exists, sleep (a run the instance's restart cuts)
const SWITCH = (flag) => `if (require('fs').existsSync(${JSON.stringify(flag)})) setInterval(() => {}, 60000); else { ${RESERVE} }`;
// 主开发 r12301 / r12302 (row B-0bb2's scope rung, lane bl-jobs): THE SCOPE RUNG ON A TEST MACHINE. Its bus is a NAMED KNOB of this one
// row, never a default: VS_SCOPE_RUNG_RUNTIME (the `VS_` names are carried by the built environment, src/home-verdict.js ENV_ROWS), handed
// by the kit for this row alone, each time under 主开发's named pair. It must be /run/user/<this process's own uid> — the bus is never
// another user's — and only then are XDG_RUNTIME_DIR and DBUS_SESSION_BUS_ADDRESS set from it, after scratch's built environment (which
// carries neither). Unset, the probe below meets no bus and every cgroup leg skips by name, as before
const knobOf = (v, uid) => {   // PURE: the knob's value against this process's own uid
  if (v === undefined || v === '') return { set: false };
  const own = Number.isInteger(uid) && uid >= 0 ? `/run/user/${uid}` : null;
  if (!own || v !== own) return { set: false, refused: 'VS_SCOPE_RUNG_RUNTIME is not this process\'s own runtime folder (/run/user/<its own uid>): the bus is never another user\'s' };
  return { set: true, xdg: v, bus: `unix:path=${v}/bus` };
};
const RUNG_KNOB = knobOf(process.env.VS_SCOPE_RUNG_RUNTIME, typeof process.getuid === 'function' ? process.getuid() : -1);
if (RUNG_KNOB.set) { process.env.XDG_RUNTIME_DIR = RUNG_KNOB.xdg; process.env.DBUS_SESSION_BUS_ADDRESS = RUNG_KNOB.bus; }
const RUNG_PROBE = (() => { const r = spawnSync('systemctl', ['--user', 'show', '-p', 'ControlGroup', '--value'], { encoding: 'utf8', timeout: 3000 }); const cg = r.status === 0 ? String(r.stdout).trim() : ''; try { return !!cg && /\bmemory\b/.test(fs.readFileSync(`/sys/fs/cgroup${cg}/cgroup.controllers`, 'utf8')); } catch { return false; } })();
// THE FENCE (r12302), read before the first scope — PURE over what was read, every clause a refusal with its words:
// (a) never as root; (b) the user manager's own unit list read FIRST: a unit named vibespace* (a hub's service, a job's scope), or a
//     service whose ExecStart runs a hub's server.js — a hub's own manager is never a test's. The name alone misses a hub installed
//     under another unit name, so each service's ExecStart is read too (one bounded `show` of them all); a server.js it runs is a hub's
//     entry. A test's own unit (a scripts/test-*.mjs) is not; (c) any of those reads unanswered, failed, timed out or answering no unit
//     at all ⇒ refused (an unread reply refuses); (d) the manager's Version read (the version branch the legs judge is the one it names);
//     (e) the SYSTEM manager's OOMPolicy of user@<uid>.service must say continue — the user manager goes on after a kill inside it; any
//     other word, or none read ⇒ refused; (f) THE PRESSURE KILLER (r12374, the standing law for anything that asks a real service manager;
//     the same reads as row B-0bb2's scope-commands measure; r12376 tightened it): systemd-oomd RUNNING in any of its words refuses,
//     WHATEVER the system manager's ManagedOOMMemoryPressure of user@<uid>.service says — the killer ends eligible descendants of ANY
//     monitored ancestor, so a rule on a slice above that unit reaches these scopes though its own reads auto, and the cgroup legs grow
//     memory on purpose; inactive (or failed: not running) passes; its word unread refuses. The unit's rule is read and said, never judged;
// (g) 主开发 r12499: THE SUITE NEVER RUNS BESIDE ANOTHER OF ITSELF — a unit of its own name form under ANOTHER number standing at its start
//     (jobs-memory-bound-test-<another pid>-…: a launcher's earlier start, or a second copy) refuses by name: a second start reads the manager
//     anew like a first, and meets a first start's scopes only if that start was ended before its own end could stop them
const HUB_EXEC = /(^|[\s/=])server\.js(\s|;|$)/;
const rungFence = ({ uid, list, shows, version, system, oomd, self }) => {
  const unread = (r) => !r || !!r.error || r.status !== 0;
  const why = (r) => (!r ? 'not asked' : r.error ? `${r.error.code || r.error.message || r.error}` : `exit ${r.status}`);
  if (uid === 0) return { ok: false, clause: 'a', why: 'never as root (uid 0)' };
  if (unread(list)) return { ok: false, clause: 'c', why: `the user manager's unit list was not read (${why(list)}): an unread reply refuses` };
  const units = String(list.stdout || '').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean);
  if (!units.length) return { ok: false, clause: 'c', why: 'the user manager\'s unit list answered no unit at all: an unread reply refuses' };
  const named = units.filter((u) => /^vibespace/i.test(u));
  if (named.length) return { ok: false, clause: 'b', why: `a hub's unit stands in this manager (${named.slice(0, 3).join(', ')}${named.length > 3 ? ` and ${named.length - 3} more` : ''}): a hub's own manager is never a test's` };
  const others = units.filter((u) => { const m = /^jobs-memory-bound-test-(\d+)-/.exec(u); return !!m && Number(m[1]) !== Number(self); });
  if (others.length) return { ok: false, clause: 'g', why: `another run of this suite stands in this manager (${others.slice(0, 3).join(', ')}${others.length > 3 ? ` and ${others.length - 3} more` : ''}): it never runs beside another of itself` };
  if (unread(shows)) return { ok: false, clause: 'c', why: `its services' ExecStart was not read (${why(shows)}): an unread reply refuses` };
  const hubs = String(shows.stdout || '').split(/\n\s*\n/).map((b) => ({ id: (b.match(/^Id=(.*)$/m) || [])[1] || '?', exec: (b.match(/^ExecStart=(.*)$/m) || [])[1] || '' })).filter((s) => HUB_EXEC.test(s.exec));
  if (hubs.length) return { ok: false, clause: 'b', why: `a service of this manager runs a hub's server.js (${hubs.slice(0, 3).map((s) => s.id).join(', ')}): a hub's own manager is never a test's` };
  const ver = String(version && !unread(version) ? version.stdout : '').trim();
  if (!/^\d+/.test(ver)) return { ok: false, clause: 'd', why: `the manager's Version was not read (${unread(version) ? why(version) : 'no number answered'})` };
  const props = Object.fromEntries(String(system && !unread(system) ? system.stdout : '').split('\n').map((l) => l.match(/^(\w+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
  const pol = props.OOMPolicy || '';
  if (pol !== 'continue') return { ok: false, clause: 'e', why: `the system manager's OOMPolicy of user@<uid>.service says «${pol || (unread(system) ? `nothing read: ${why(system)}` : 'nothing')}», not continue: a kill inside a scope could stop the user manager itself` };
  const killer = String(oomd && !oomd.error ? oomd.stdout || '' : '').trim(), rule = props.ManagedOOMMemoryPressure || '';
  if (!killer) return { ok: false, clause: 'f', why: `whether the pressure killer (systemd-oomd) is active was not read (${oomd && oomd.error ? why(oomd) : 'no word answered'})` };
  if (!/^(inactive|failed)$/.test(killer)) return { ok: false, clause: 'f', why: `the pressure killer (systemd-oomd) is «${killer}», not stopped — it ends descendants of any slice it watches, whatever the user manager's own unit says (its rule there: ${rule || 'unread'}): the cgroup legs grow memory on purpose and never run beside it` };
  return { ok: true, version: ver, units: units.length, killer, rule: rule || 'unread' };
};
const readFence = () => {
  const ask = (args) => spawnSync('systemctl', args, { encoding: 'utf8', timeout: 3000 });
  const uid = typeof process.getuid === 'function' ? process.getuid() : -1;
  const list = ask(['--user', 'list-units', '--all', '--no-legend', '--plain']);
  const services = list.status === 0 ? String(list.stdout || '').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter((u) => /\.service$/.test(u)) : [];
  const shows = services.length ? ask(['--user', 'show', '-p', 'Id,ExecStart', ...services]) : { status: 0, stdout: '' };
  return { uid, self: process.pid, list, shows, version: ask(['--user', 'show', '-p', 'Version', '--value']), system: ask(['show', `user@${uid}.service`, '-p', 'OOMPolicy', '-p', 'ManagedOOMMemoryPressure']), oomd: ask(['is-active', 'systemd-oomd']) };
};
const FENCE = RUNG_PROBE ? rungFence(readFence()) : null;
const userSystemd = !!(RUNG_PROBE && FENCE && FENCE.ok);
// a REFUSED manager is never reached by any leg: the bus names leave this run's environment, so no wrapper's systemd-run (it asks
// on the job's own environment) meets it — every leg runs as on a host with no user systemd
if (FENCE && !FENCE.ok) { delete process.env.XDG_RUNTIME_DIR; delete process.env.DBUS_SESSION_BUS_ADDRESS; }
const NO_RUNG = RUNG_KNOB.refused ? `the knob refused (${RUNG_KNOB.refused})` : FENCE && !FENCE.ok ? `the fence refused this host's user manager — (${FENCE.clause}) ${FENCE.why}` : 'no user systemd with a memory controller answers here (a fleet pod, a CI runner, a test machine whose bus was not handed)';
console.log(`[scope rung] ${RUNG_KNOB.set ? 'the knob VS_SCOPE_RUNG_RUNTIME handed this process its own bus' : 'no knob (VS_SCOPE_RUNG_RUNTIME unset): the environment as built'} · ${userSystemd ? `the fence PASSED (manager ${FENCE.version}, ${FENCE.units} units read, none a hub's; the system manager's OOMPolicy of its user manager: continue; the pressure killer ${FENCE.killer}, its rule there ${FENCE.rule}) — the cgroup legs RUN, every scope named ${PREFIX}-…` : `the cgroup legs SKIP by name: ${NO_RUNG}`}`);
// the fake-manager legs need only a cgroup v2 root with a memory controller (the fake says the user systemd sits at «/») and prlimit
const fakeable = (() => { try { return /\bmemory\b/.test(fs.readFileSync('/sys/fs/cgroup/cgroup.controllers', 'utf8')) && !!realOf('prlimit'); } catch { return false; } })();
const FAKE_CTL_259 = 'case "$*" in\n  *"-p ControlGroup"*) echo /;;\n  *"-p Version"*) echo 259.5;;\n  *--version*) echo "systemd 259 (259.5)";;\n  *) exit 1;;\nesac';
const REFUSE_OOMPOLICY = 'for a in "$@"; do case "$a" in OOMPolicy=*) echo "Unknown assignment: $a" >&2; exit 1;; esac; done';
const fakeCgroup = (dir, { anonMb = 150, fileMb = 40, currentMb = 190, maxMb = 200 } = {}) => { // the container's cgroup as the wrapper reads it
  const cg = path.join(dir, 'fake-cgroup');
  fs.mkdirSync(cg);
  fs.writeFileSync(path.join(cg, 'memory.max'), maxMb ? String(maxMb * MiB) : 'max'); fs.writeFileSync(path.join(cg, 'memory.current'), String(currentMb * MiB));
  fs.writeFileSync(path.join(cg, 'memory.stat'), `anon ${anonMb * MiB}\nfile ${fileMb * MiB}\nkernel 1048576\n`); fs.writeFileSync(path.join(cg, 'memory.events'), 'low 0\nhigh 0\nmax 0\noom 0\noom_kill 0\noom_group_kill 0\n');
  return cg;
};
// a scope's processes NOW, read off the REAL manager by its unit (its ControlGroup) — [] once it is empty or gone; and the
// suite's own kill of a scope it made (a RED run's leftover never outlives the suite)
const CTL = realOf('systemctl') || 'systemctl';
const scopeProcs = (u) => { if (!u) return []; const r = spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value', u], { encoding: 'utf8', timeout: 3000 }); const cg = String(r.stdout || '').trim(); if (!cg) return []; try { return fs.readFileSync(`/sys/fs/cgroup${cg}/cgroup.procs`, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
const killScopeOf = (u) => { if (u && u.startsWith(PREFIX)) { spawnSync(CTL, ['--user', 'kill', '--signal=KILL', u], { timeout: 3000 }); spawnSync(CTL, ['--user', 'reset-failed', u], { timeout: 3000 }); } };
const FAKE_CTL_252 = (ctl) => `case "$*" in *"-p Version"*) echo 252.33-1~deb12u1; exit 0;; *--version*) echo "systemd 252 (252.33-1~deb12u1)"; exit 0;; esac\nexec ${ctl} "$@"`;
// the suite's OWN walk of what a scope shares with this process (independent of the wrapper's): the common ancestors
const sharedOf = (a, b) => { const pa = a.split('/').filter(Boolean), pb = b.split('/').filter(Boolean); let n = 0; while (n < pa.length && n < pb.length && pa[n] === pb[n]) n++; return Array.from({ length: n + 1 }, (_, i) => '/' + pa.slice(0, n - i).join('/')); };
const selfCgroup = (() => { try { return (fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => l.startsWith('0::')) || '0::/').slice(3) || '/'; } catch { return '/'; } })();
const bumpGroupKill = (cg) => { const p = path.join(cg, 'memory.events'), t = fs.readFileSync(p, 'utf8'); fs.writeFileSync(p, t.replace(/^oom_group_kill (\d+)$/m, (_, n) => `oom_group_kill ${Number(n) + 1}`)); };
const legs = [];
const leg = (title, body) => legs.push({ title, body, rows: [] });
// 主开发 r8951 (the train's hosted run 47510785866, red on both tries): THE LEGS THAT JUDGE A PRODUCT BOUND RUN APART FROM THE CROWD.
// Every leg runs at once (one Promise.all); the train added ㊿ (B-e212: ten engines on a 2 s grace) and ㊿L ((l): six on a 3 s grace)
// beside the 39 the release ran. On the hosted runner that crowd's own wrappers, walks and /proc reads starved five legs whose verdict
// rides a bound the product sets — the engine's kill step a second past the grace (㉟, ㊱: the wrapper killed mid-drain, no exit.json),
// the end scan's 250 ms (㉓: the placed child never read, no `left`) and the clear's walk answering whole (⑫ (d), ㉔: a cut walk
// stamps the record and says no line). They run second, at once among themselves — five of the release's own legs, which the hosted
// runner read green inside the release's crowd, now with none of the other 36 beside them; every head names exactly one leg (a renamed
// one would rejoin the crowd unseen)
const APART = ['§3 REAL ⑫ ', '§3 REAL ㉓ ', '§3 REAL ㉔ ', '§3 REAL ㉟ ', '§3 REAL ㊱ '];
const apart = (g) => APART.some((h) => g.title.startsWith(h));
// 主开发 r13501 (1) / r13503 (4): THE CLEARS RUN APART TOO, ONE LEG AT A TIME — the legs whose verdict is a clear's (its words, its record
// cleared) walk the process table under membersOf's own 250 ms bound; beside the crowd's scenes that fill that table (㊿'s twelve, ㉖'s
// seventy) a four-core runner's walk was cut (2.369.447's second candidate, its hosted proof, both tries: ㉖, G-b, G-c and G-c's red).
// After the crowd, before the bounded group, each alone; ㊿L's six scenes stay at once inside it (the one crowd left: the measure decides)
const CLEARS = ['§3 REAL ㉒ ', '§3 REAL ㉖ ', '§3 REAL ㉘ ', '§3 REAL ㊾ ', '§3 REAL ㊿L '];
const clears = (g) => CLEARS.some((h) => g.title.startsWith(h));
// r11874 (2)(b): a MEASURE reads QUIET — ALONE, after the crowd and the bounded legs, nothing beside it
const ALONE = ['§3m '];
const alone = (g) => ALONE.some((h) => g.title.startsWith(h));

// r12302: THE FENCE's OWN LEG — PURE, on every host (no manager is asked here): the knob is this process's own bus or nothing; each clause
// of the fence refuses with its words; a manager that passes them all is the rung's (its positive control: a test row's own service runs
// a scripts/test-*.mjs from a vibespace folder — not a hub); a refused manager is never reached; and this host's reading is said
leg('§2 THE SCOPE RUNG\'s FENCE (r12302) — the knob is this process\'s own bus or nothing; every clause refuses with its words', async (ok) => {
  const R = (stdout, status = 0, error) => ({ stdout, status, error });
  const LIST = 'init.scope loaded active running System and Service Manager\nbasic.target loaded active active Basic System\ndbus.service loaded active running D-Bus User Message Bus\nrow-a1b2.service loaded active running a test row\n';
  const SHOWS = 'Id=dbus.service\nExecStart={ path=/usr/bin/dbus-broker-launch ; argv[]=/usr/bin/dbus-broker-launch --scope user ; ignore_errors=no }\n\nId=row-a1b2.service\nExecStart={ path=/usr/bin/node ; argv[]=/usr/bin/node /opt/vibespace/scripts/test-jobs-memory-scopes.mjs ; ignore_errors=no }\n';
  const SYS = (pol, rule) => R(`OOMPolicy=${pol}\nManagedOOMMemoryPressure=${rule}\n`);
  const good = { uid: 1001, self: 777, list: R(LIST), shows: R(SHOWS), version: R('259.5\n'), system: SYS('continue', 'auto'), oomd: R('inactive\n', 3) };
  const k0 = knobOf(undefined, 1001), k1 = knobOf('/run/user/1001', 1001), k2 = knobOf('/run/user/1002', 1001), k3 = knobOf('/run/user/1001/../1002', 1001);
  ok(!k0.set && !k0.refused, '(knob) unset: nothing handed, nothing refused — the environment as built', k0);
  ok(k1.set && k1.xdg === '/run/user/1001' && k1.bus === 'unix:path=/run/user/1001/bus', '(knob) its own runtime folder: the two bus names are set from it', k1);
  ok(!k2.set && /never another user/.test(k2.refused || '') && !k3.set && /never another user/.test(k3.refused || ''), '(knob) another user\'s folder, or a path that leaves its own: refused by name, nothing set', { k2, k3 });
  const g = rungFence(good);
  ok(g.ok === true && g.version === '259.5' && g.units === 4 && g.killer === 'inactive', '(fence) a manager that passes every clause is the rung\'s — a test row\'s own service (a scripts/test-*.mjs under a vibespace folder) is not a hub', g);
  const cases = [
    ['a', { uid: 0 }, /never as root/],
    ['b', { list: R(LIST + 'vibespace.service loaded active running a hub\n') }, /a hub's unit stands in this manager \(vibespace\.service\)/],
    ['b', { list: R(LIST + 'vibespace-job-4242.scope loaded active running a job\n') }, /\(vibespace-job-4242\.scope\)/],
    ['b', { shows: R(SHOWS + '\nId=notes.service\nExecStart={ path=/usr/bin/node ; argv[]=/usr/bin/node /srv/notes/server.js ; ignore_errors=no }\n') }, /runs a hub's server\.js \(notes\.service\)/],
    ['g', { list: R(LIST + 'jobs-memory-bound-test-4242-jb-a1b2-1.scope loaded active running a scope of another run\n') }, /another run of this suite stands in this manager \(jobs-memory-bound-test-4242-jb-a1b2-1\.scope\): it never runs beside another of itself/],
    ['c', { list: R('', 1) }, /unit list was not read \(exit 1\)/],
    ['c', { list: R('', null, Object.assign(new Error('spawnSync systemctl ETIMEDOUT'), { code: 'ETIMEDOUT' })) }, /unit list was not read \(ETIMEDOUT\)/],
    ['c', { list: R('\n') }, /answered no unit at all/],
    ['c', { shows: R('', 1) }, /ExecStart was not read \(exit 1\)/],
    ['d', { version: R('', 1) }, /Version was not read \(exit 1\)/],
    ['d', { version: R('\n') }, /no number answered/],
    ['e', { system: SYS('stop', 'auto') }, /says «stop», not continue/],
    ['e', { system: R('', 1) }, /nothing read: exit 1/],
    ['f', { oomd: R('active\n'), system: SYS('continue', 'kill') }, /systemd-oomd\) is «active», not stopped .*its rule there: kill/],
    ['f', { oomd: R('active\n'), system: SYS('continue', 'auto') }, /systemd-oomd\) is «active», not stopped .*its rule there: auto/],
    ['f', { oomd: R('activating\n', 3) }, /is «activating», not stopped/],
    ['f', { oomd: R('', null, Object.assign(new Error('spawnSync systemctl ETIMEDOUT'), { code: 'ETIMEDOUT' })) }, /pressure killer \(systemd-oomd\) is active was not read \(ETIMEDOUT\)/],
    ['f', { oomd: R('\n', 4) }, /is active was not read \(no word answered\)/],
  ];
  for (const [clause, o, words] of cases) { const r = rungFence({ ...good, ...o }); ok(r.ok === false && r.clause === clause && words.test(r.why), `(fence ${clause}) refused with its words — ${r.why}`, r); }
  const idle = rungFence({ ...good, oomd: R('inactive\n', 3), system: SYS('continue', 'kill') }), down = rungFence({ ...good, oomd: R('failed\n', 3) }), norule = rungFence({ ...good, system: R('OOMPolicy=continue\n') });
  const mine777 = rungFence({ ...good, list: R(LIST + 'jobs-memory-bound-test-777-jb-a1b2-1.scope loaded active running its own scope\n') });
  ok(mine777.ok === true, '(fence g) a unit of THIS run\'s own number (its own prefix) is never «another run»: it passes', mine777);
  ok(idle.ok === true && idle.rule === 'kill' && down.ok === true && norule.ok === true && norule.rule === 'unread', '(fence f) the pressure killer NOT RUNNING (inactive, failed) passes whatever the unit\'s rule says, the rule said and never judged (kill, or unread)', { idle, down, norule });
  if (FENCE && !FENCE.ok) ok(!process.env.XDG_RUNTIME_DIR && !process.env.DBUS_SESSION_BUS_ADDRESS, '(fence) this host\'s manager was REFUSED: the bus names left this run\'s environment — no leg reaches it');
  ok.say(`  · this host: ${!RUNG_PROBE ? 'no user manager answered the probe — the fence was not asked' : FENCE.ok ? `the fence passed (manager ${FENCE.version})` : `the fence refused (${FENCE.clause})`}`);
});

leg('§3 REAL ① the cgroup rung — proven before the job runs, the bound enforced, the end named', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the cgroup rung: ${NO_RUNG} — the rlimit rung (②) is this host\'s`); return; }
  const A = engineIn(scratch())();
  const r = A.create({ kind: 'task', name: 'grow', cmd: { argv: [NODE, '-e', GROW] }, memoryMb: 256, owner }, caller);
  const j = A.jobs.get(r.job && r.job.id);
  ok(!!j && lastRun(j).memoryMb === 256, 'cgroup: a job created with memory 256 runs asking 256 MB', r.error);
  // a stop is still a stop: the scope holds the job, the engine's group kill still reaches it (started beside the first)
  const r2 = A.create({ kind: 'task', name: 'sleeper', cmd: { argv: ['sleep', '30'] }, memoryMb: 256, owner }, caller);
  const j2 = A.jobs.get(r2.job && r2.job.id);
  await settle(A, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {};
  ok(run.cause === 'oom-bound' && j.state === 'failed', `cgroup: 256 MB bound, a 512 MB Buffer ⇒ the job ends oom-bound, failed (base: grows to 512 MB, exit 0)`, { cause: run.cause, state: j.state, exit: run.exit });
  ok(run.memoryBound && run.memoryBound.by === 'cgroup' && run.memoryBound.mb === 256, 'cgroup: the run carries the rung it MEASURED — {mb 256, by cgroup, why}', run.memoryBound);
  ok(ex.memory && ex.memory.confirmed === true && ex.memory.maxBytes === 256 * MiB && /oom-kill/.test(ex.memory.how || ''), 'cgroup: the wrapper read the scope\'s memory.max (256 MiB) back off the child before the go, and the scope\'s Result oom-kill ended it', ex.memory);
  ok(A.events.some((e) => e.jobId === j.id && /stopped: used more than 256 MB/.test(e.what || '')) && logs.some((l) => l.includes(j.id) && /stopped: used more than 256 MB/.test(l)), 'cgroup: the job\'s journal and the server\'s log name the end «stopped: used more than 256 MB»');
  ok(/stopped: used more than 256 MB/.test(run.lastLine || ''), 'cgroup: the card\'s last line names it too (the wrapper\'s exit line)', run.lastLine);
  const snap = A.snapshot(j);
  ok(LF('memoryChip')(snap, (k) => k) === '256 MB · cgroup' && snap.memorySource === 'job', 'cgroup: the snapshot gives the card «256 MB · cgroup» (its own bound)', { chip: LF('memoryChip')(snap, (k) => k), src: snap.memorySource });
  ok(await fact(() => { const b = readJson(path.join(ctlOf(j2), 'bound.json')); return b && b.confirmed; }, 'cgroup: bound.json confirmed while it runs'), 'cgroup: a running job\'s rung is confirmed while it runs (bound.json)');
  await A._sweep();
  ok(lastRun(j2).memoryBound && lastRun(j2).memoryBound.by === 'cgroup' && LF('memoryChip')(A.snapshot(j2), (k) => k) === '256 MB · cgroup', 'cgroup: the card says «256 MB · cgroup» WHILE it runs');
  (await A.pressReady(j2), A.stop(j2));
  await settle(A, j2);
  ok(lastRun(j2).cause === 'interrupted', 'cgroup: the owner\'s stop reaches the scoped job and stays a stop (never named a memory end)', lastRun(j2).cause);
  stopEngine(A);
});

leg('§3 REAL ①b B-f494 — a LOWERED job\'s REAL scope carries CPUWeight=33 where weights decide among its siblings', async (ok) => {
  // ONE lowered job on the cgroup rung (the real priority verdict, the setting at its default) and ONE unlowered beside it; the
  // weight read back off the REAL user manager (the unit's CPUWeight) and off the kernel (the scope's own cpu.weight). Where cpu is
  // NOT enabled among the scope's siblings (the parent's cgroup.subtree_control: app.slice, or the manager's own group without
  // one) the unit asks none by its law — that case is SKIPPED BY NAME here (test-jobs-memory pins its rows)
  if (!userSystemd) { skip++; ok.say(`  - SKIP the weighted scope: ${NO_RUNG}`); return; }
  const um = String(spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value'], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim();
  const JWM = (() => { const argv = process.argv.splice(2); try { return require('../data/bin/job-wrapper.js'); } finally { process.argv.push(...argv); } })();   // the wrapper as a module (no argv: it exports its helpers)
  if (typeof JWM.siblingsSubtreeOf !== 'function') { ok(false, 'B-f494: the wrapper exports siblingsSubtreeOf (the read this leg judges by)'); return; }
  const sub = JWM.siblingsSubtreeOf('/sys/fs/cgroup', um);
  if (!/\bcpu\b/.test(sub)) { skip++; ok.say(`  - SKIP the weighted scope: cpu is not enabled among the scope's siblings here (their subtree: «${sub.trim()}») — the unit asks no weight there, by its law`); return; }
  const SP = require('../src/server/spawn-priority.js');
  const pri = SP.priorityFor({ serverSetting: () => undefined, log: { warn() { } } });
  if (!pri.priority) { skip++; ok.say(`  - SKIP the weighted scope: no start is lowered here (${pri.fact && pri.fact.why}) — no weight is asked`); return; }
  const L = engineIn(scratch())({ spawnPriority: () => pri }), U = engineIn(scratch())();
  const jl = L.jobs.get((L.create({ kind: 'task', name: 'weighed', cmd: { argv: ['sleep', '30'] }, memoryMb: 256, owner }, caller).job || {}).id);
  const ju = U.jobs.get((U.create({ kind: 'task', name: 'unweighed', cmd: { argv: ['sleep', '30'] }, memoryMb: 256, owner }, caller).job || {}).id);
  const upL = await running(L, jl), upU = await running(U, ju);
  const bl = readJson(path.join(ctlOf(jl), 'bound.json')) || {}, bu = readJson(path.join(ctlOf(ju), 'bound.json')) || {};
  const prop = (u) => (u ? String(spawnSync(CTL, ['--user', 'show', '-p', 'CPUWeight', '--value', u], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim() : null);
  const kernel = (u) => { if (!u) return null; const cg = String(spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value', u], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim(); try { return cg ? fs.readFileSync(`/sys/fs/cgroup${cg}/cpu.weight`, 'utf8').trim() : null; } catch { return null; } };
  const got = { lowered: { unit: bl.unit, prop: prop(bl.unit), kernel: kernel(bl.unit) }, unlowered: { unit: bu.unit, prop: prop(bu.unit), kernel: kernel(bu.unit) } };
  ok(upL && upU && got.lowered.prop === '33' && got.lowered.kernel === '33',
    `B-f494: the lowered job's REAL scope carries CPUWeight=${got.lowered.prop} (the manager) and cpu.weight ${got.lowered.kernel} (the kernel) — nice +5's share of 100`, got);
  ok(upU && got.unlowered.prop !== '33' && got.unlowered.kernel !== '33',
    `B-f494 CONTROL: an unlowered job's scope beside it asks none (CPUWeight «${got.unlowered.prop}», cpu.weight ${got.unlowered.kernel}) — the weight is the lowered start's alone`, got);
  (await L.pressReady(jl), L.stop(jl)); (await U.pressReady(ju), U.stop(ju));
  await settle(L, jl); await settle(U, ju);
  stopEngine(L); stopEngine(U);
});

leg(`§3 REAL ② the rlimit rung (forced — the pod's: no user systemd there) under THIS node (${process.version})`, async (ok) => {
  const B = engineIn(scratch())({ memoryRungs: ['rlimit-data'] });
  const r = B.create({ kind: 'task', name: 'reserve', cmd: { argv: [NODE, '-e', RESERVE] }, memoryMb: 1024, owner }, caller);
  const j = B.jobs.get(r.job && r.job.id);
  // the size the creator gave rides the run; an agent's 0 is refused at create, the user's is not (started beside the first)
  ok(/owner/.test(B.create({ kind: 'task', name: 'zero', cmd: { argv: ['true'] }, memoryMb: '0', owner }, caller).error || '') && /at least 256 MB/.test(B.create({ kind: 'task', name: 'tiny', cmd: { argv: ['true'] }, memoryMb: '512k', owner }, caller).error || ''), 'create: an agent\'s memory 0 (unbounded) and its 512k are refused by name');
  const u = B.create({ kind: 'task', name: 'user-zero', cmd: { argv: ['true'] }, memoryMb: '0', owner: { ...owner, createdBy: 'user' } }, { isUser: true, groups: new Set() });
  const ju = B.jobs.get(u.job && u.job.id);
  await settle(B, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {};
  ok(run.cause === 'oom-bound' && j.state === 'failed', `rlimit: 1 GB bound, 1 GB of Buffers ⇒ RLIMIT_DATA refuses, the end is oom-bound under node ${process.version} (base: exit 0; 0259f1ea under 24.22: error)`, { cause: run.cause, exit: run.exit, how: ex.memory && ex.memory.how });
  ok(run.memoryBound && run.memoryBound.by === 'rlimit-data' && ex.memory && ex.memory.confirmed === true && ex.memory.maxBytes === 1024 * MiB, 'rlimit: the rung rlimit-data, its limit read back off the child (/proc/<pid>/limits) before the go', ex.memory);
  ok(/RLIMIT_DATA/.test((ex.memory && ex.memory.how) || '') && /stopped: used more than 1 GB/.test(run.lastLine || ''), `rlimit: named by the job's last words (${(ex.memory && ex.memory.how) || 'none'}), the card's line «stopped: used more than 1 GB»`, run.lastLine);
  if (ju) await settle(B, ju);
  ok(ju && lastRun(ju).memoryBound && lastRun(ju).memoryBound.by === 'none' && /owner set 0/.test(lastRun(ju).memoryBound.why) && LF('memoryChip')(B.snapshot(ju), (k) => k) === 'unbounded — set by the owner', 'create: the user\'s 0 runs unbounded — said, never silent');
  const set = act(B, 'setMemory', ju || {}, '8G', { byUser: false });
  const evs = B.events.length, again = act(B, 'setMemory', ju || {}, '8192', { byUser: false });
  ok(set.ok && set.memoryMb === 8192 && set.memorySource === 'job' && again.ok && again.unchanged === true && B.events.length === evs, 'properties: the bound changes (8G ⇒ 8192, its own); the same value again changes nothing and writes nothing (no event)', again);
  ok(act(B, 'setMemory', ju, 'inherit').memorySource === 'default', 'properties: «inherit» goes back to the ladder');
  stopEngine(B);
});

leg('§3 REAL ③ a manager that refuses OOMPolicy= (systemd < 253: «Unknown assignment») — the job runs ONCE on the next rung', async (ok) => {
  if (!fakeable) { skip++; ok.say('  - SKIP the refused-rung leg: no cgroup v2 memory controller or no prlimit here'); return; }
  const dir = scratch();
  fake(dir, 'systemctl', FAKE_CTL_259);
  fake(dir, 'systemd-run', `${REFUSE_OOMPOLICY}\necho "fake systemd-run: not this call" >&2; exit 1`);
  const E = engineIn(dir)();
  const j = E.jobs.get((E.create({ kind: 'task', name: 'refused', cmd: { argv: ['sh', '-c', 'echo ran-once'] }, memoryMb: 1024, owner }, caller).job || {}).id);
  await settle(E, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {}, log = fs.readFileSync(run.log, 'utf8');
  ok(run.cause === 'ok' && (log.match(/ran-once/g) || []).length === 1, 'refused: the job RAN, exactly once, and ended ok (0259f1ea: never ran — exit 1)', { cause: run.cause, exit: run.exit, log: log.slice(-200) });
  ok(ex.memory && ex.memory.by === 'rlimit-data' && ex.memory.confirmed === true && /^systemd-run refused: Unknown assignment: OOMPolicy=stop/.test(ex.memory.why || ''), 'refused: the rung is rlimit-data, proven, and its why says «systemd-run refused: Unknown assignment: OOMPolicy=stop» (0259f1ea: by cgroup)', ex.memory);
  ok(/\[job-wrapper\] the cgroup rung did not hold the job — systemd-run refused/.test(log), 'refused: the job\'s log says the cgroup rung did not hold it, and why');
  stopEngine(E);
});

leg('§3 REAL ④ a manager that never answers — the wait is bounded, the job runs ONCE on the next rung', async (ok) => {
  if (!fakeable) { skip++; ok.say('  - SKIP the silent-manager leg: no cgroup v2 memory controller or no prlimit here'); return; }
  const dir = scratch();
  fake(dir, 'systemctl', FAKE_CTL_259);
  fake(dir, 'systemd-run', 'exec sleep 5'); // a D-Bus call that hangs (the wrapper's wait: 3 s; the engine's test seam: 0.3 s)
  const E = engineIn(dir)({ memorySample: { gateMs: 300 } });
  const t0 = Date.now();
  const j = E.jobs.get((E.create({ kind: 'task', name: 'silent', cmd: { argv: ['sh', '-c', 'echo ran-once'] }, memoryMb: 1024, owner }, caller).job || {}).id);
  await settle(E, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {}, log = fs.readFileSync(run.log, 'utf8');
  ok(run.cause === 'ok' && (log.match(/ran-once/g) || []).length === 1 && Date.now() - t0 >= 300, 'silent: the job ran exactly once, after the bounded wait (0259f1ea: never ran — the wrapper waits on the hung systemd-run)', { cause: run.cause, ms: Date.now() - t0 });
  ok(ex.memory && ex.memory.by === 'rlimit-data' && ex.memory.confirmed === true && /systemd-run did not answer in 0\.3 s/.test(ex.memory.why || ''), 'silent: rlimit-data, proven, «systemd-run did not answer in 0.3 s» in its why', ex.memory);
  stopEngine(E);
});

leg('§3 REAL ⑤ a manager < 253 — the scope WITHOUT OOMPolicy=, the end read from the scope\'s own memory.events', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the < 253 leg: ${NO_RUNG}`); return; }
  const dir = scratch(), ctl = realOf('systemctl'), run0 = realOf('systemd-run');
  // a 252 manager: its Version says so, its systemd-run refuses OOMPolicy= (the real one, under this 259, runs the scope with
  // OOMPolicy=continue — a scope with no OOM policy of its own, as before 253: the kernel's kill is the only end)
  fake(dir, 'systemctl', `case "$*" in *"-p Version"*) echo 252.33-1~deb12u1; exit 0;; *--version*) echo "systemd 252 (252.33-1~deb12u1)"; exit 0;; esac\nexec ${ctl} "$@"`);
  fake(dir, 'systemd-run', `${REFUSE_OOMPOLICY}\nexec ${run0} -p OOMPolicy=continue "$@"`);
  const E = engineIn(dir)();
  const j = E.jobs.get((E.create({ kind: 'task', name: 'grow-252', cmd: { argv: [NODE, '-e', GROW] }, memoryMb: 256, owner }, caller).job || {}).id);
  await settle(E, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {};
  ok(run.cause === 'oom-bound' && j.state === 'failed', '< 253: 256 MB bound, a 512 MB Buffer ⇒ oom-bound (0259f1ea: OOMPolicy refused — exit 1, error)', { cause: run.cause, exit: run.exit });
  ok(ex.memory && ex.memory.by === 'cgroup' && ex.memory.confirmed === true && ex.memory.maxBytes === 256 * MiB && /systemd 252 has no OOMPolicy for a scope/.test(ex.memory.why || '') && /memory\.events: oom [1-9]\d*, oom_kill [1-9]\d* \(at MemoryMax\)/.test(ex.memory.how || ''), '< 253: the scope held it (memory.max read back), its why says 252 has no OOMPolicy, its end is the scope\'s own memory.events (oom ≥ 1 — the kernel may count a second while its victim dies — oom_kill ≥ 1)', ex.memory);
  stopEngine(E);
});

leg('§3 REAL ⑥ the instance\'s cap — a 16 GB job on an instance whose memory.max is 8 GiB runs at 6 GiB, and says so', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the cap leg: no prlimit here'); return; }
  const dir = scratch(), lim = path.join(dir, 'instance-cgroup');
  fs.mkdirSync(lim); fs.writeFileSync(path.join(lim, 'memory.max'), String(8 * 1024 * MiB)); // the pod's own memory.max: 8 GiB
  const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memoryLimitDir: lim });
  const j = E.jobs.get((E.create({ kind: 'task', name: 'big', cmd: { argv: ['sh', '-c', 'echo capped-run'] }, memoryMb: '16G', owner }, caller).job || {}).id);
  await settle(E, j);
  const run = lastRun(j), ex = readJson(path.join(ctlOf(j), 'exit.json')) || {};
  ok(run.memoryMb === 6144 && run.memoryAskedMb === 16384 && run.memoryCap && run.memoryCap.limitMb === 8192 && run.memoryCap.hubMb === 2048, 'cap: the run asked 16 GB and runs at 6 GiB — both numbers and the cap on its record (8a2727c8: 16 GB)', { memoryMb: run.memoryMb, asked: run.memoryAskedMb, cap: run.memoryCap });
  ok(run.cause === 'ok' && ex.memory && ex.memory.by === 'rlimit-data' && ex.memory.mb === 6144 && ex.memory.maxBytes === 6144 * MiB, 'cap: the wrapper held it at the EFFECTIVE bound — RLIMIT_DATA 6 GiB read back off the child', ex.memory);
  const snap = E.snapshot(j), words = LF('memoryChip')(snap, (k, p) => (p ? k.replace(/\{(\w+)\}/g, (_, x) => p[x]) : k));
  ok(snap.memoryMb === 6144 && snap.memoryAskedMb === 16384 && words === '6 GB · rlimit · capped by the instance’s 8 GB limit', 'cap: the card says «6 GB · rlimit · capped by the instance’s 8 GB limit»', { words, snap: { mb: snap.memoryMb, asked: snap.memoryAskedMb, cap: snap.memoryCap } });
  // the engine's own read, without the seam: the tightest memory.max of its cgroup and every ancestor (here, whatever this
  // host gives the suite — env.sh's scope carries 24 GiB, a CI runner none) equals the suite's own walk of /proc/self/cgroup
  const own = (() => { let mb = null; const rel = (fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => l.startsWith('0::')) || '0::/').slice(3); const parts = rel.split('/').filter(Boolean);
    for (let i = parts.length; i >= 0; i--) { try { const v = fs.readFileSync(path.join('/sys/fs/cgroup', ...parts.slice(0, i), 'memory.max'), 'utf8').trim(); if (/^\d+$/.test(v)) mb = Math.min(mb === null ? Infinity : mb, Math.floor(Number(v) / MiB)); } catch { } } return mb; })();
  const H = engineIn(scratch())({ memoryLimitDir: undefined });
  // round 5: the engine's answer AS IT STATES IT — {mb: null, of: null} on a host with no limit (b8d2a3a0's row turned the null
  // into {} through a method round 4 removed: red on every uncapped host — a CI runner, this box's plain shell)
  const hubRead = act(H, '_instanceLimit');
  ok(hubRead && hubRead.mb === own && (own === null ? hubRead.of === null : typeof hubRead.of === 'string'), `cap: the engine reads its own cgroup's tightest memory.max (here ${own === null ? 'none — no cap' : own + ' MB'})`, hubRead);
  stopEngine(H);
  const four = act(E, 'setMemory', j, '4G'), back = act(E, 'setMemory', j, '16G');
  ok(four.memoryMb === 4096 && !four.memoryCap && back.memoryMb === 6144 && back.memoryAskedMb === 16384 && back.memoryCap && back.memoryCap.limitMb === 8192 && E.events.some((e) => e.jobId === j.id && /capped by the instance's 8 GB limit \(asked 16 GB\)/.test(e.what || '')), 'cap: the properties / CLI take the ASKED value and answer the effective one (4G stays 4 GB; 16G ⇒ 6 GB, capped, said in the journal)', { four, back });
  stopEngine(E);
});

leg('§3 REAL ⑦ a stop ENDS THE JOB, never just its holder — systemd < 253 (a fake 252 over the real manager), a job deaf to SIGTERM', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the stop legs: ${NO_RUNG}`); return; }
  const dir = scratch(), ctl = realOf('systemctl'), run0 = realOf('systemd-run');
  fake(dir, 'systemctl', FAKE_CTL_252(ctl));
  fake(dir, 'systemd-run', `${REFUSE_OOMPOLICY}\nexec ${run0} -p OOMPolicy=continue "$@"`);
  const DEAF = ['sh', '-c', 'trap "" TERM; exec sleep 9'];
  // ⓐ the owner's stop: SIGTERM to the wrapper's group — the job ignores it; the scope's drain bound (10 s) is the engine's
  // test seam here, 0.3 s
  const deaf = async () => {
    const E = engineIn(dir)({ memorySample: { stopMs: 300 } });
    const j = E.jobs.get((E.create({ kind: 'task', name: 'deaf', cmd: { argv: DEAF }, memoryMb: 256, owner }, caller).job || {}).id);
    const up = await running(E, j), b = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    const before = scopeProcs(b.unit);
    (await E.pressReady(j), E.stop(j));
    await fact(() => goneOf(E, j), '(deaf) its wrapper\'s end after the stop');
    const atEnd = scopeProcs(b.unit);
    await E._sweep(); // the engine's own tick: a requested stop's kill step (222f7f5d: gated on the wrapper's life — it is gone)
    await fact(() => !scopeProcs(b.unit).length, '(deaf) its scope empty after the engine\'s step');
    await lineLanded(j);
    return { E, j, up, b, before, atEnd, after: scopeProcs(b.unit), ex: readJson(path.join(ctlOf(j), 'exit.json')) || {}, run: lastRun(j) };
  };
  // ⓑ the engine's kill step never hangs on the wrapper's life: a wrapper killed ALONE (its job left in its scope — the real
  // manager, ≥ 253) — the owner's stop is said to the scope, and the sweep reaps what an ended run left there
  const orphan = async () => {
    const E = engineIn(scratch())();
    const k = E.jobs.get((E.create({ kind: 'task', name: 'orphan', cmd: { argv: DEAF }, memoryMb: 256, owner }, caller).job || {}).id);
    const up = await running(E, k), b = readJson(path.join(ctlOf(k), 'bound.json')) || {};
    endKnown((await E.pressReady(k), E._readStamp(k)), 'the wrapper of «orphan», alone'); // by its stamp — not its group
    await fact(() => goneOf(E, k), '(orphan) its wrapper killed alone');
    const orphaned = scopeProcs(b.unit);
    (await E.pressReady(k), E.stop(k));
    // THE TICKS, as the hub makes them (row B-1ec1 slice B): the Stop itself asks for the exit record, BEFORE a pass has proven the wrapper
    // gone; the pass right behind it meets that read, which is no answer («judged by a later pass»), and the next one judges the end
    let passes = 0; while (!lastRun(k).endedAt && passes < 3) { passes++; await E._sweep(); }
    await fact(() => !scopeProcs(b.unit).length && !!lastRun(k).forced, '(orphan) its scope empty and the force said'); // (round 6: the reap goes on beside the judgment)
    return { E, k, up, b, orphaned, passes, left: scopeProcs(b.unit) };
  };
  const [A, B] = await Promise.all([deaf(), orphan()]);
  ok(A.up && A.b.by === 'cgroup' && /systemd 252/.test(A.b.why || '') && A.before.length >= 1, `deaf: it runs in its scope on the < 253 rung (cgroup.procs before the stop: [${A.before.join(' ')}])`, A.b);
  ok(!A.atEnd.length && !A.after.length, `deaf: the stop ENDED the job — its scope's cgroup.procs when its wrapper ended: [${A.atEnd.join(' ')}], after the engine's step: [${A.after.join(' ')}] (222f7f5d: the holder died at once, the wrapper left, «sleep 9» stayed)`, { atEnd: A.atEnd, after: A.after });
  ok(A.ex.signal === 'SIGKILL' && A.ex.stop === 'SIGTERM' && /^stopped by force: it did not end on SIGTERM in 0\.3 s — its scope was killed$/.test(A.run.forced || ''), `deaf: exit.json names the job's OWN end (signal ${A.ex.signal}), the stop (${A.ex.stop}); the run «${A.run.forced || 'no force'}» — the wrapper's kill or the engine's, whichever lands first, in the same words (222f7f5d: the holder's SIGTERM, no force)`, { ex: A.ex, forced: A.run.forced });
  ok(A.run.cause === 'interrupted' && /stopped by force/.test(A.run.forced || '') && /stopped by force/.test(A.run.lastLine || '') && A.E.events.some((e) => e.jobId === A.j.id && /stopped by force/.test(e.what || '')), 'deaf: the run stays a stop (interrupted) and says «stopped by force» — its record, its last line, its journal', { cause: A.run.cause, forced: A.run.forced, lastLine: A.run.lastLine });
  ok(B.up && B.orphaned.length >= 1 && !B.left.length && /^stopped by force: its wrapper was gone and its scope still held 1 process — its scope was killed$/.test(lastRun(B.k).forced || ''), `a wrapper gone, its job not (cgroup.procs: [${B.orphaned.join(' ')}]) — the engine's step reached the SCOPE: [${B.left.join(' ')}], said on the run (222f7f5d: nothing reached it)`, { orphaned: B.orphaned, left: B.left, forced: lastRun(B.k).forced });
  ok(!!lastRun(B.k).endedAt && B.passes >= 1 && B.passes <= 2, `…and its end is judged by the Stop's own pass or the tick behind it, never later (pass ${B.passes})`, { passes: B.passes, endedAt: lastRun(B.k).endedAt || null });
  for (const u of [A.b.unit, B.b.unit]) killScopeOf(u); // a RED run's orphans never outlive the suite
  stopEngine(A.E); stopEngine(B.E);
});

leg('§3 REAL ⑧ a timer belongs to its rung — a refused rung\'s proof never judges the next rung\'s child', async (ok) => {
  if (!fakeable) { skip++; ok.say('  - SKIP the late-refusal leg: no cgroup v2 memory controller or no prlimit here'); return; }
  const dir = scratch(), pl = realOf('prlimit');
  fake(dir, 'systemctl', FAKE_CTL_259);
  fake(dir, 'systemd-run', 'sleep 0.25; echo "Unknown assignment: OOMPolicy=stop" >&2; exit 1'); // refused LATE in its window
  fake(dir, 'prlimit', `sleep 0.2; exec ${pl} "$@"`); // the next rung: slow but sound — it proves well inside ITS OWN window
  const E = engineIn(dir)({ memorySample: { gateMs: 400 } });
  const j = E.jobs.get((E.create({ kind: 'task', name: 'late', cmd: { argv: ['sh', '-c', 'echo ran-once'] }, memoryMb: 1024, owner }, caller).job || {}).id);
  await settle(E, j);
  const ex = readJson(path.join(ctlOf(j), 'exit.json')) || {}, m = ex.memory || {}, log = fs.readFileSync(lastRun(j).log, 'utf8');
  ok(m.by === 'rlimit-data' && m.confirmed === true && m.why === 'systemd-run refused: Unknown assignment: OOMPolicy=stop — RLIMIT_DATA on the job instead' && (log.match(/ran-once/g) || []).length === 1, `late refusal: the next rung proves in its own window — ${m.by}, «${m.why}» (222f7f5d: the refused rung's timer judged prlimit by ITS deadline — by none, «prlimit did not answer»)`, m);
  stopEngine(E);
});

leg('§3 REAL ⑨ the cap is the limit that CONTAINS the job — a scope beside the hub is not inside the hub\'s own limit; a slice it shares is', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the containment leg: ${NO_RUNG}`); return; }
  // where this host puts a user scope (the manager's app.slice), and what that shares with this process — the suite's own walk
  const um = String(spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value'], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim();
  const shared = sharedOf(`${um}/app.slice/x.scope`, selfCgroup);
  const realLim = shared.map((d) => { try { const v = fs.readFileSync(path.join('/sys/fs/cgroup', d, 'memory.max'), 'utf8').trim(); return /^\d+$/.test(v) ? Math.floor(Number(v) / MiB) : null; } catch { return null; } }).filter((v) => v !== null).sort((x, y) => x - y)[0] ?? null;
  const want = realLim ? Math.min(16384, M.instanceCapOf(realLim).capMb) : 16384;
  // (a) the HUB's own cgroup holds 8 GiB (the seam stands for it — env.sh's scope, the hub's unit); a 16 GB job on the cgroup
  // rung lives in a scope BESIDE the hub: that limit does not contain it, nothing lowers it (the rlimit rung, inside the hub,
  // still is — leg ⑥)
  const dir = scratch(), lim = path.join(dir, 'hub-cgroup');
  fs.mkdirSync(lim); fs.writeFileSync(path.join(lim, 'memory.max'), String(8 * 1024 * MiB));
  const E = engineIn(dir)({ memoryLimitDir: lim });
  const j = E.jobs.get((E.create({ kind: 'task', name: 'beside', cmd: { argv: ['sh', '-c', 'echo beside'] }, memoryMb: '16G', owner }, caller).job || {}).id);
  await settle(E, j);
  const bj = (readJson(path.join(ctlOf(j), 'exit.json')) || {}).memory || {}, rj = lastRun(j);
  ok(bj.by === 'cgroup' && bj.mb === want && bj.maxBytes === want * MiB && rj.memoryMb === want && (realLim ? !!rj.memoryCap : !rj.memoryCap), `beside: a 16 GB job whose hub holds 8 GiB runs at ${want} MB on the cgroup rung — its scope's memory.max read back ${bj.maxBytes}; the hub's own limit does not contain it (222f7f5d: 6 GiB, «capped by the instance's 8 GB»)`, { by: bj.by, mb: bj.mb, cap: rj.memoryCap });
  // (b) a limit the scope SHARES with the hub (a fake tree of memory.max files — the seam `limitRoot`; this host's real
  // user.slice holds the production hub and is never touched): 32 GiB there ⇒ a 48 GB job runs at 24 GiB, and the record
  // names WHICH limit
  const top = shared[shared.length - 2] || '/', base = top.split('/').filter(Boolean).pop() || '';
  const name = top === '/' ? 'instance' : /^user(-\d+)?\.slice$/.test(base) ? 'user slice' : base;
  const tree = path.join(dir, 'cgroup-tree');
  fs.mkdirSync(path.join(tree, top), { recursive: true }); fs.writeFileSync(path.join(tree, top, 'memory.max'), String(32 * 1024 * MiB));
  const F = engineIn(scratch())({ memorySample: { limitRoot: tree } });
  const k = F.jobs.get((F.create({ kind: 'task', name: 'shared', cmd: { argv: ['sh', '-c', 'echo shared'] }, memoryMb: '48G', owner }, caller).job || {}).id);
  await settle(F, k);
  const bk = (readJson(path.join(ctlOf(k), 'exit.json')) || {}).memory || {}, rk = lastRun(k);
  const tr = (key, p) => (p ? key.replace(/\{(\w+)\}/g, (_, x) => p[x]) : key), words = LF('memoryChip')(F.snapshot(k), tr);
  ok(bk.by === 'cgroup' && bk.mb === 24576 && bk.maxBytes === 24576 * MiB && rk.memoryMb === 24576 && rk.memoryAskedMb === 49152 && rk.memoryCap && rk.memoryCap.limitMb === 32768 && rk.memoryCap.of === name,
    `shared: ${top} at 32 GiB ⇒ a 48 GB job's scope is set to 24 GiB before the go (read back ${bk.maxBytes}); the run names the limit — «${name}» (222f7f5d: 48 GiB, nothing read off the scope)`, { by: bk.by, mb: bk.mb, cap: rk.memoryCap });
  const capName = name === 'instance' ? 'the instance’s' : name === 'user slice' ? 'the user slice’s' : `${name}’s`;
  const set64 = act(F, 'setMemory', k, '64G');
  ok(words === `24 GB · cgroup · capped by ${capName} 32 GB limit` && set64.memoryMb === 24576 && set64.memoryCap && set64.memoryCap.of === name && F.events.some((e) => e.jobId === k.id && e.what && e.what.includes(`capped by ${capName.replace('’', "'")} 32 GB limit (asked 64 GB)`)),
    `shared: the card says «${words}»; the next run's words follow what contains this host's scopes (a 64G ⇒ 24 GB, the journal names the limit)`, { words, set64 });
  stopEngine(E); stopEngine(F);
});

leg('§4 REAL — the park law through the engine\'s doors (a boot replay counts exactly like a run)', async (ok) => {
  const engine = engineIn(scratch());
  const C1 = engine({ memoryRungs: ['rlimit-data'] });
  const r = C1.create({ kind: 'service', name: 'hog-svc', cmd: { argv: [NODE, '-e', RESERVE] }, memoryMb: 1024, owner }, caller);
  const id = r.job && r.job.id;
  let j = C1.jobs.get(id);
  await settle(C1, j);
  ok(lastRun(j).cause === 'oom-bound' && (j.supervise || {}).oomEnds === 1 && j.state === 'down' && !(j.supervise || {}).parkedAt, 'service: its first oom-bound end counts 1 — down, not parked', { cause: lastRun(j).cause, sup: j.supervise, state: j.state });
  ok(C1.events.some((e) => e.jobId === id && /stopped: used more than 1 GB — 1 more out-of-memory end parks it/.test(e.what || '')), 'service: the journal names the end and what the next one does');
  dieEngine(C1);
  const C2 = engine({ memoryRungs: ['rlimit-data'] }); // THE BOOT: the replay starts the desiredUp service (base: forever)
  await booted(C2);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = C2.jobs.get(id);
  ok(lastRun(j).trigger === 'boot', 'boot: the replay starts it again (trigger boot)', lastRun(j).trigger);
  await settle(C2, j);
  const parkWords = 'parked: out of memory twice — raise its bound or fix the job';
  ok(lastRun(j).cause === 'oom-bound' && j.supervise.parkedAt && j.supervise.parkedFor === 'memory' && j.state === 'failed', 'boot: the REPLAY\'s oom-bound end is the second ⇒ parked by name (base: restarted again)', { cause: lastRun(j).cause, sup: j.supervise, state: j.state });
  ok(said.some((n) => n.jobId === id && /parked — out of memory twice\. Raise its bound/.test(n.text) && n.i18n && n.i18n.text && /parked — out of memory twice/.test(n.i18n.text.key)) && C2.events.some((e) => e.jobId === id && e.what.includes(parkWords)), 'park: said to the owner in For you (worded per device) and in the job\'s journal');
  ok(LF('memoryEndWords')(C2.snapshot(j), (k) => k) === parkWords, 'park: the card says «parked: out of memory twice — raise its bound or fix the job»');
  const runs = j.runs.length;
  dieEngine(C2);
  const C3 = engine({ memoryRungs: ['rlimit-data'] }); // the next boot leaves a parked job alone
  await booted(C3);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = C3.jobs.get(id);
  ok(j.runs.length === runs && j.state === 'failed', 'park: the next boot does NOT replay it (not restarted until the owner acts)', { runs: j.runs.length, was: runs, state: j.state });
  ok((await C3.pressReady(j), C3.start(j)).ok && lastRun(j).trigger === 'manual' && !j.supervise.oomEnds, 'park: the owner\'s start runs it again, counting afresh');
  await settle(C3, j);
  ok(lastRun(j).cause === 'oom-bound' && j.supervise.oomEnds === 1 && !j.supervise.parkedAt, 'park: after the owner acted, one more end is 1 of 2 — not parked yet', j.supervise);
  stopEngine(C3);
});

leg('§4 REAL ⓑ a non-memory end resets — oom → a restart → oom is NOT two in a row (a service)', async (ok) => {
  const dir = scratch(), engine = engineIn(dir), flag = path.join(dir, 'sleep-instead');
  const deps = { memoryRungs: ['rlimit-data'] };
  const E1 = engine(deps);
  const id = (E1.create({ kind: 'service', name: 'svc-reset', cmd: { argv: [NODE, '-e', SWITCH(flag)] }, memoryMb: 1024, owner }, caller).job || {}).id;
  let j = E1.jobs.get(id);
  await settle(E1, j);
  ok(lastRun(j).cause === 'oom-bound' && (j.supervise || {}).oomEnds === 1, 'reset (service): run 1 ends oom-bound — 1 of 2', { cause: lastRun(j).cause, sup: j.supervise });
  fs.writeFileSync(flag, ''); dieEngine(E1);
  const E2 = engine(deps); // the boot replays it — this run sleeps, and the instance restarts under it
  await booted(E2);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = E2.jobs.get(id);
  ok(await running(E2, j) && await killGroup(E2, j), 'reset (service): run 2 runs, and the instance restarts under it (its group killed, no exit record)');
  dieEngine(E2); fs.rmSync(flag, { force: true });
  const E3 = engine(deps); // the boot judges run 2 env-restart — then replays run 3 (an oom again)
  await booted(E3);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = E3.jobs.get(id);
  const cut = j.runs[j.runs.length - 2] || {};
  ok(cut.cause === 'env-restart' && !(j.supervise || {}).oomEnds, 'reset (service): the boot ends run 2 env-restart and the count RESETS (0259f1ea: the run left open, still 1)', { cause: cut.cause, sup: j.supervise });
  await settle(E3, j);
  ok(lastRun(j).cause === 'oom-bound' && (j.supervise || {}).oomEnds === 1 && !(j.supervise || {}).parkedAt && j.state === 'down', 'reset (service): run 3 ends oom-bound — 1 of 2, NOT parked (0259f1ea: parked)', { cause: lastRun(j).cause, sup: j.supervise, state: j.state });
  stopEngine(E3);
});

leg('§4 REAL ⓒ the same for a cron — fire 1 oom, fire 2 cut by a restart, fire 3 oom ⇒ still enabled', async (ok) => {
  const dir = scratch(), engine = engineIn(dir), flag = path.join(dir, 'sleep-instead');
  const deps = { memoryRungs: ['rlimit-data'] };
  const E1 = engine(deps);
  const cid = (E1.create({ kind: 'cron', name: 'cron-reset', schedule: { at: Date.now() + 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: [NODE, '-e', SWITCH(flag)] }, memoryMb: 1024 } }, owner }, caller).job || {}).id;
  const kidOf = (E) => [...E.jobs.values()].find((x) => x.cronParent === cid);
  let cron = E1.jobs.get(cid);
  E1._fireCron(cron, 'schedule');
  let kid = kidOf(E1);
  await settle(E1, kid);
  ok(lastRun(kid).cause === 'oom-bound' && (kid.supervise || {}).oomEnds === 1, 'reset (cron): fire 1 ends oom-bound — its child counts 1', { cause: lastRun(kid).cause, sup: kid.supervise });
  fs.writeFileSync(flag, '');
  E1._fireCron(cron, 'schedule');
  kid = kidOf(E1);
  ok(await running(E1, kid) && await killGroup(E1, kid), 'reset (cron): fire 2 runs, and the instance restarts under it');
  dieEngine(E1); fs.rmSync(flag, { force: true });
  const E2 = engine(deps);
  await booted(E2);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  cron = E2.jobs.get(cid); kid = kidOf(E2);
  ok(lastRun(kid).cause === 'env-restart' && !(kid.supervise || {}).oomEnds, 'reset (cron): the boot ends fire 2 env-restart — the count RESETS (0259f1ea: still 1)', { cause: lastRun(kid).cause, sup: kid.supervise });
  E2._fireCron(cron, 'schedule');
  kid = kidOf(E2);
  await settle(E2, kid);
  ok(lastRun(kid).cause === 'oom-bound' && (kid.supervise || {}).oomEnds === 1 && cron.desiredUp !== false && cron.state !== 'failed' && !(cron.supervise || {}).parkedFor, 'reset (cron): fire 3 ends oom-bound — 1 of 2, the cron stays ENABLED (0259f1ea: parked, disabled)', { cause: lastRun(kid).cause, sup: kid.supervise, cron: { desiredUp: cron.desiredUp, state: cron.state } });
  stopEngine(E2);
});

leg('§5 REAL ⓐ the boot\'s judge: the instance\'s OOM count ROSE and the job held most of its anon (memory.oom.group took the wrapper too)', async (ok) => {
  const dir = scratch(), engine = engineIn(dir), cg = fakeCgroup(dir); // the container's cgroup: 150 of 200 MiB anon, 40 MiB of cache
  const deps = { memoryRungs: ['rlimit-data'], memorySample: { sampleDir: cg, sampleMs: 50 } };
  const D1 = engine(deps);
  const id = (D1.create({ kind: 'service', name: 'pod-killer', cmd: { argv: [NODE, '-e', HOLD] }, owner }, caller).job || {}).id;
  const cycle = async (E, n) => {
    const j = E.jobs.get(id);
    const seen = await fact(() => { const p = readJson(path.join(ctlOf(j), 'pressure.json')); return p && (p.jobAnonMb >= 90 || p.jobMb >= 100); }, `pressure ${n}: pressure.json sampled`);
    ok(seen, `pressure ${n}: the wrapper samples the instance's anon and the job's share (pressure.json)`);
    bumpGroupKill(cg); // the container's own OOM kill — memory.oom.group: every process of it at once
    await killGroup(E, j);
    ok(!fs.existsSync(path.join(ctlOf(j), 'exit.json')), `pressure ${n}: no exit record survives (as under memory.oom.group)`);
    dieEngine(E);
  };
  await cycle(D1, 1);
  const D2 = engine(deps);
  await booted(D2);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  let j = D2.jobs.get(id);
  const prev = j.runs[j.runs.length - 2] || {}, mj = prev.memoryJudge || {};
  ok(prev.cause === 'oom' && mj.jobAnonMb >= 90 && mj.anonMb === 150 && mj.limitMb === 200 && mj.oomKills === 1 && /OOM-killed/.test(mj.why || ''), 'boot 1: the run that died with the instance is judged `oom` — its count rose, the job held most of the anon; the numbers and the reason ride the run', { cause: prev.cause, mj });
  ok(j.supervise.oomEnds === 1 && lastRun(j).trigger === 'boot', 'boot 1: counted 1 of 2 — the replay runs it once more', { sup: j.supervise, trigger: lastRun(j).trigger });
  await cycle(D2, 2);
  const D3 = engine(deps);
  await booted(D3);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = D3.jobs.get(id);
  ok(lastRun(j).cause === 'oom' && j.supervise.parkedFor === 'memory' && j.state === 'failed', 'boot 2: the second death with the instance ⇒ parked by name (base: replayed every boot — 638 times in 74 h)', { cause: lastRun(j).cause, sup: j.supervise, state: j.state });
  const n = j.runs.length;
  stopEngine(D3);
  const D4 = engine(deps);
  await booted(D4);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  ok(D4.jobs.get(id).runs.length === n && D4.jobs.get(id).state === 'failed' && !D4._verifyAlive((await D4.pressReady(D4.jobs.get(id)), D4._readStamp(D4.jobs.get(id)))), 'boot 3: a parked job is not replayed (failed, nothing alive)', { runs: D4.jobs.get(id).runs.length, was: n, state: D4.jobs.get(id).state });
  stopEngine(D4);
});

leg('§5 REAL ⓑ a rolling update of a pod full of cache — no OOM kill ⇒ env-restart, never counted (page cache is not pressure)', async (ok) => {
  const dir = scratch(), engine = engineIn(dir), cg = fakeCgroup(dir); // memory.current at 95 % of the limit: what round 1 called «full»
  const deps = { memoryRungs: ['rlimit-data'], memorySample: { sampleDir: cg, sampleMs: 50 } };
  const R1 = engine(deps);
  const id = (R1.create({ kind: 'service', name: 'healthy-svc', cmd: { argv: [NODE, '-e', HOLD] }, owner }, caller).job || {}).id;
  let j = R1.jobs.get(id);
  ok(await fact(() => { const p = readJson(path.join(ctlOf(j), 'pressure.json')); return p && (p.jobAnonMb >= 90 || p.jobMb >= 100); }, 'rolling: pressure.json sampled'), 'rolling: the wrapper samples the instance (95 % of its limit in use)');
  await killGroup(R1, j); // the update's restart: no OOM kill in the instance's count
  dieEngine(R1);
  const R2 = engine(deps);
  await booted(R2);   // row B-1ec1 slice A (主开发 r14247): a start whose last run's records are not answered is PENDING — what this boot decided, awaited before it is read
  j = R2.jobs.get(id);
  const prev = j.runs[j.runs.length - 2] || {};
  ok(prev.cause === 'env-restart' && !(j.supervise || {}).oomEnds && /no OOM kill/.test((prev.memoryJudge || {}).why || '') && lastRun(j).trigger === 'boot', 'rolling: the boot judges it env-restart — not counted, its reason in the record, the replay runs it (0259f1ea: oom, counted 1)', { cause: prev.cause, sup: j.supervise, judge: prev.memoryJudge });
  stopEngine(R2);
});

leg('§5 REAL ⓒ a SIGKILL from outside is never named an OOM off the hub\'s whole-subtree counter', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the outside-kill leg: no prlimit here'); return; }
  const dir = scratch(), cg = fakeCgroup(dir, { maxMb: 0 }); // the hub's cgroup (no limit — no sample) whose oom_kill another process raises
  const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { sampleDir: cg, sampleMs: 50 } });
  const j = E.jobs.get((E.create({ kind: 'task', name: 'killed-outside', cmd: { argv: [NODE, '-e', 'setInterval(() => {}, 60000)'] }, memoryMb: 1024, owner }, caller).job || {}).id);
  ok(await running(E, j), 'outside: the job runs');
  const st = (await E.pressReady(j), E._readStamp(j)), kid = PI.identityOf((fs.readFileSync(`/proc/${st.pid}/task/${st.pid}/children`, 'utf8').trim().split(/\s+/))[0]);
  fs.writeFileSync(path.join(cg, 'memory.events'), 'low 0\nhigh 0\nmax 0\noom 1\noom_kill 3\noom_group_kill 0\n'); // something ELSE of the hub's was OOM-killed meanwhile
  endKnown(kid, 'the job of «killed-outside»');
  await settle(E, j);
  const ex = readJson(path.join(ctlOf(j), 'exit.json')) || {};
  ok(lastRun(j).cause === 'error' && !(ex.memory || {}).cause, 'outside: the job SIGKILLed from outside ends an error — not «killed: out of memory» off the hub\'s counter (0259f1ea: oom)', { cause: lastRun(j).cause, memory: ex.memory });
  stopEngine(E);
});

// ── ROUND 5 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const BOOT = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { return ''; } })();
const procState = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return s.slice(s.lastIndexOf(')') + 2)[0]; } catch { return ''; } };
const alive = (pid) => !!pid && !['', 'Z', 'X'].includes(procState(pid));
const procsOfCg = (cg) => { try { return fs.readFileSync(`/sys/fs/cgroup${cg}/cgroup.procs`, 'utf8').split('\n').filter(Boolean); } catch { return []; } };
// B-a2fc, THE GROUP END (主开发 r12477 / r12633 — road (a), a PRODUCT-spawned group): a run's group is signalled ONLY by the engine's own
// record of its spawn — the stamp (pid.json, the product's own record written at the spawn: pid, kernel start, boot; never a start
// read later) — through the product's ONE choke point's group form, PI.signalIdentity(stamp, sig, { group: true }): the stamp judged
// and the group signalled in one synchronous run (src/proc-identity.js signalIdentity); a leader that is gone gets NOTHING. What the
// run LEFT ends ONLY through the run's OWN scope — its bound.json names a unit THIS run made (PREFIX) whose cgroup ends in that name
// (the engine's own _runScope check): each pid of its cgroup.procs read there by identity, the group read again beside each signal
// and the identity judged again at it (the M3 measure's signalIn). No scope of its own (a pod's rung): the UNDER-KILL is NAMED in this
// suite's output (`what`; null = the caller counts it and names it once). → { ok, why, scoped }
const endRun = (st, b, what, say = console.log) => {
  const r = st && st.pid ? PI.signalIdentity(st, 'SIGKILL', { group: true }) : { ok: false, why: 'no stamp' };
  if (!r.ok && st && st.pid && r.why !== 'gone' && r.why !== 'pid-recycled') ok(false, `END NOT SENT: SIGKILL to the group of ${what || `a run whose wrapper was ${st.pid}`} — ${r.why}`, r);   // r15612: a refusal is no «gone»
  const unit = String((b && b.unit) || ''), cg = b && b.by === 'cgroup' && typeof b.cgroup === 'string' ? b.cgroup : '';
  const scoped = unit.startsWith(PREFIX) && !!cg && !cg.includes('..') && cg.endsWith(`/${unit}`);
  if (scoped) {
    const ids = procsOfCg(cg).map(Number).filter((q) => Number.isInteger(q) && q > 1 && q !== process.pid).map((q) => PI.identityOf(q)).filter(Boolean);
    for (const id of ids) if (procsOfCg(cg).includes(String(id.pid))) endKnown(id, `a process in the scope ${unit}`);   // still in ITS scope, read again beside the signal
  } else if (what) say(r.ok
    ? `  · UNDER-KILL, named (r12477 (ii)): ${what} — its group signalled by its stamp; its run has no scope of its own, so a process that left the group is not signalled by this end`
    : `  · UNDER-KILL, named (r12477 (ii)): ${what} — its leader is gone (${r.why}), so nothing is sent to its group, and its run has no scope of its own: a process the group left is not signalled by this end`);
  return { ok: !!r.ok, why: r.why || null, scoped };
};
const deadPid = () => Number(String(spawnSync('sh', ['-c', 'echo $$'], { encoding: 'utf8' }).stdout).trim());
const exitOf = (j) => path.join(ctlOf(j), 'exit.json');
const leftPids = (j) => ((/left ([\d ]+)/.exec(fs.readFileSync(lastRun(j).log, 'utf8')) || [])[1] || '').trim().split(/\s+/).filter(Boolean).map(Number);
const journal = (E, j, re) => E.events.some((e) => e.jobId === j.id && re.test(e.what || ''));
// 主开发 r13501 (2) / r13503 (6): A CUT WALK IS SAID BY NAME — a clear's walk of the process table (membersOf, its own 250 ms bound) that did
// not reach every process answers «could not check N of M processes»: where such a leg crosses, its cross says the scene was not formed,
// with N and M (still red, placed at a glance); where it holds, it is judged as before
const CUT_RE = /could not check (\d+) of (\d+) processes/;
const cutIn = (...texts) => { for (const t of texts) { const m = CUT_RE.exec(typeof t === 'string' ? t : JSON.stringify(t || '')); if (m) return { n: Number(m[1]), m: Number(m[2]) }; } return null; };
const jobWords = (E, j) => E.events.filter((e) => e.jobId === j.id).map((e) => e.what || '').join('\n');
const runLogOf = (j) => { try { return fs.readFileSync(lastRun(j).log, 'utf8'); } catch { return ''; } };
const judgedUncut = (ok, c, what, cond, words, detail) => ok(cond, !cond && c ? `NOT FORMED: THE WALK WAS CUT (${c.n} of ${c.m}) — ${what}: the clear's walk of the process table did not reach ${c.n} of its ${c.m} processes inside its 250 ms bound, so its words and its record are the cut's, not the scene's (主开发 r13501 (2)) — the leg's own words: ${words}` : words, detail);
// a run a hub left behind, written by hand (the reviewer's df2 shape): its wrapper gone (a dead pid stamp), its bound naming a scope
const deadRun = (dir, job, b, exit) => {
  const ctl = path.join(dir, 'job-logs', job.id, String(job.runs[0].startedAt));
  fs.mkdirSync(ctl, { recursive: true });
  job.runs[0].log = path.join(ctl, 'current.log');
  fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: deadPid(), starttime: 1, bootId: BOOT, startedAt: job.runs[0].startedAt }));
  fs.writeFileSync(path.join(ctl, 'bound.json'), JSON.stringify(b));
  if (exit) fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify(exit));
  return job;
};

leg('§3 REAL ⑪ a stop\'s GRACE is the stop\'s own — a tick never cuts it short, and a force says its bound (a rung without a scope: a pod\'s)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the grace leg: no prlimit here'); return; }
  const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 600 } }); // the grace (10 s) is the seam here: 0.6 s
  const g = E.jobs.get(E.create({ kind: 'task', name: 'graceful', cmd: { argv: [NODE, '-e', "process.on('SIGTERM', () => setTimeout(() => process.exit(0), 150)); console.log('ready'); setInterval(() => {}, 1e5)"] }, memoryMb: 1024, owner }, caller).job.id);
  const d = E.jobs.get(E.create({ kind: 'task', name: 'deaf-pod', cmd: { argv: ['sh', '-c', 'trap "" TERM; echo ready; exec sleep 9'] }, memoryMb: 1024, owner }, caller).job.id);
  const ready = (j) => { try { return fs.readFileSync(lastRun(j).log, 'utf8').includes('ready'); } catch { return false; } };
  await fact(() => ready(g) && ready(d), 'the job\'s «ready» before the leg acts (wait 1 of 10)');
  const stamps = [(await E.pressReady(g), E._readStamp(g)), (await E.pressReady(d), E._readStamp(d))], t0 = Date.now(), goneAt = [0, 0], esc = [];
  const e0 = E._escalate.bind(E);
  E._escalate = (...a) => { esc.push(Date.now() - t0); return e0(...a); }; // every kill step the engine takes, and when
  (await E.pressReady(g), E.stop(g)); (await E.pressReady(d), E.stop(d));
  // r13197 (b): WHEN THE STOP's INTENT REACHES THE DISK — its stop.json beside pid.json, read every 5 ms from the press (the bound it is
  // judged against is the engine's own, 2 s by default): the figure printed, never judged
  const intentFile = path.join(ctlOf(g), 'stop.json'); let landAt = 0;
  const landWatch = until(() => { if (!landAt && fs.existsSync(intentFile)) landAt = Date.now() - t0; return !!landAt; }, 10000, 5);
  await sleep(30);
  await E._sweep(); // a tick 30 ms after the stop (b8d2a3a0: its kill step — SIGKILL at once)
  const atTick = esc.length;
  await until(() => { stamps.forEach((s, i) => { if (!goneAt[i] && !E._verifyAlive(s)) goneAt[i] = Date.now() - t0; }); return goneAt.every(Boolean); }, 30000, 5); // a hang guard, never a verdict
  await E._sweep();
  await landWatch;
  const gx = readJson(exitOf(g)) || {}, dr = lastRun(d), gi = lastRun(g)._stopIntent || {};
  ok.say(`  · r13197 (b) THE STOP's INTENT ON DISK ${landAt ? `${landAt} ms` : 'not within 10 s'} after the press — the engine's record: landed ${gi.landed}`);
  // 主开发 r11118: BY THE FACT, ON ANY DISK — the engine's own record of its intent: landed before its signal ⇒ the wrapper took it
  // (stopBy engine); signalled at its bound with none on disk ⇒ the end's named word (intent-late), or «signal» when it never landed
  // r13197 (1): AT A MISSED BOUND THE WORD's ROAD (b5c2bb01c): the engine writes its word in memory, then signals the group — the wrapper
  // takes it (stopBy engine, stopWord true), as r11118's PAST THE BOUND leg reads; with no word (no memory place) the two older words
  const gWant = gi.landed === false ? (gx.stopWord === true ? ['engine'] : ['intent-late', 'signal']) : ['engine'];
  ok(atTick === 0, `a tick 30 ms after the stop kills nothing — the engine took no kill step in their grace (b8d2a3a0: the tick's kill step SIGKILLed them at once)`, { atTick, esc });
  ok(gx.code === 0 && !gx.signal && !gx.forced && !lastRun(g).forced && gWant.includes(gx.stopBy), `a job that ends gracefully gets to (its intent ${gi.landed === false ? 'NOT landed before its signal: the bound' : 'landed before its signal'}, stopBy ${gx.stopBy}): exit 0 by its own hand, nothing «by force» — its exit record says so (round 11: never «gone in < 0.6 s», a ceiling the runner's load crossed: 916 ms, its record the same)`, { gx, goneAt });
  ok(goneAt[1] >= 590 && dr.cause === 'interrupted' && dr.forced === 'stopped by force: it did not end on SIGTERM in 0.6 s — its process group was killed' && journal(E, d, /stopped by force: it did not end on SIGTERM in 0\.6 s/), `a job deaf to SIGTERM is killed when its grace is out (${goneAt[1]} ms) and its end says the bound: «${dr.forced || 'nothing'}» (b8d2a3a0: at the tick, nothing said on a rung without a scope)`, { goneAt, forced: dr.forced });
  stopEngine(E);
});

leg('§3 REAL 主开发 r11118 WHO STOPPED, ON ANY DISK — the stop\'s intent placed LATE by a stand-in writer (inside the bound; past it; its bytes made long before its signal): the engine\'s stop is never «a signal»; at the bound its WORD in memory names it (r12417) and its main hears ONE SIGTERM — on a hub with no memory place its late intent names it (intent-late), the main told twice (the control)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the placed landings: no prlimit here (the rlimit-data rung)'); return; }
  // the main notes its SIGTERM and ends on the leg's word (f.release), never on a timer — its end comes after what the leg places
  const GRACE = (f) => `const fs=require('fs'),f=${JSON.stringify(f)};process.on('SIGTERM',()=>{fs.appendFileSync(f,'SIGTERM\\n');const go=()=>fs.existsSync(f+'.release')?process.exit(0):setTimeout(go,10);go()});console.log('ready');setInterval(()=>{},1e5)`;
  // 主开发 r11140 S6: BY PLACEMENT, NO WALL TIME — the stand-in writer lands stop.json on the LEG's word (`land`), each road by its facts:
  //  inside: landed at once, the engine's bound a hang guard (30 s) — the landing comes first by order;
  //  past:   landed once the engine's own record says its bound answered «not landed» AND the wrapper's stop line is in the log (its
  //          read done) — then the main ends (its end record's wait meets the intent);
  //  stale:  its bytes made at the press, landed once they are 2.5 s old (a floor, never a margin: later only makes them staler)
  // r20221: TWO EQUAL SIGNALS ARE ONE where the second comes before the process has run to hear the first (the kernel keeps one pending of a
  // kind, never a queue). Who is told twice is counted only if it heard the first: this wrapper, before its read, waits for that fact
  const HEARD_FIRST = (f) => anchored(WRAPPER_SRC, '  const s = stopIntent(), v = intentVerdict(s, intentMe(), takenIntents);', `  { const F = ${JSON.stringify(f)}, end = Date.now() + 20000; while (Date.now() < end && !(fs.existsSync(F) && fs.statSync(F).size)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); }\n  const s = stopIntent(), v = intentVerdict(s, intentMe(), takenIntents);`, 'the main heard the first');
  const one = async (tag, { road, wrapperSrc = null, noWord = false }) => {
    const dir = scratch(), f = path.join(dir, 'main.signals');
    if (noWord && !wrapperSrc) wrapperSrc = HEARD_FIRST(f);
    if (wrapperSrc) { fs.mkdirSync(path.join(dir, 'bin'), { recursive: true }); fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), wrapperSrc); }   // a control's wrapper
    const early = road === 'stale', E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 3000 }, stopIntentMs: road === 'past' ? 300 : 30000, ...(noWord ? { stopWordRoot: null } : {}) });   // noWord: a hub with no memory place (r12417 R6: the group as before)
    let land = null, madeAt = 0; const landing = new Promise((r) => { land = r; });
    const W = E._writer(), late = Object.create(W), isStop = (file) => /[/\\]stop\.json$/.test(String(file));
    late.dirty = (file, o) => { if (!isStop(file)) return W.dirty(file, o); const bytes = early ? o.produce() : null; madeAt = Date.now(); landing.then(() => W.dirty(file, { ...o, produce: early ? () => bytes : o.produce })); };
    late.durable = (file, o = {}) => { if (!isStop(file)) return W.durable(file, o); let said = false; const answer = (v) => { if (said) return; said = true; if (o.answer) o.answer(v); }; const tb = setTimeout(() => answer(false), o.timeoutMs); landing.then(() => W.durable(file, { timeoutMs: o.timeoutMs, answer: (v) => { clearTimeout(tb); answer(v); } })); };
    E._writer = () => late;
    const j = E.jobs.get(E.create({ kind: 'task', name: `placed-${tag}`, cmd: { argv: [NODE, '-e', GRACE(f)] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => { try { return fs.readFileSync(lastRun(j).log, 'utf8').includes('ready'); } catch { return false; } }, `(${tag}) the job's «ready» before the leg acts`);
    const st = (await E.pressReady(j), E._readStamp(j)), stopFile = path.join(ctlOf(j), 'stop.json');
    const stopLine = () => { try { return /\[job-wrapper\] stop: SIG[A-Z]+ — /.test(fs.readFileSync(lastRun(j).log, 'utf8')); } catch { return false; } };
    (await E.pressReady(j), E.stop(j));
    if (road === 'inside') land();
    else if (road === 'past') { await until(() => { const si = lastRun(j)._stopIntent; return !!si && si.landed === false && stopLine(); }, 30000, 5); land(); }
    else { await until(() => madeAt > 0 && Date.now() - madeAt >= 2500, 30000, 20); land(); }
    await until(() => fs.existsSync(stopFile) && stopLine(), 30000, 5);   // the intent ON DISK and the wrapper's read done — then the main ends
    fs.writeFileSync(f + '.release', '');
    await until(() => fs.existsSync(exitOf(j)) && !alive(st.pid), 30000, 10);   // a hang guard, never a verdict
    const ex = readJson(exitOf(j)) || {}, si = lastRun(j)._stopIntent || {};
    const heard = (() => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } })();
    stopEngine(E);   // r11118 R4: the leg signals nothing itself (its job ended by the stop under test; the hang guard above is no verdict)
    return { tag, landed: si.landed, stopBy: ex.stopBy || null, mainBy: ex.mainBy || null, code: ex.code, heard };
  };
  const [inside, past, pastNoWord, stale] = await Promise.all([one('inside', { road: 'inside' }), one('past', { road: 'past' }), one('past-noword', { road: 'past', noWord: true }), one('stale', { road: 'stale' })]);
  ok(inside.landed === true && inside.stopBy === 'engine' && inside.code === 0 && inside.heard === 1, 'INSIDE THE BOUND (placed: landed before the bound by order) — the signal leaves at its landing, the wrapper takes it (stopBy engine), the main hears ONE SIGTERM', inside);
  // 主开发 r12408 / r12417 (the stop at its bound): the named cell of row B-0635 — the main told TWICE past the bound — CURED: the group's
  // signal at the bound carries the stop's WORD in memory, written before it; the wrapper takes it (stopBy engine), the main hears ONE
  ok(past.landed === false && past.stopBy === 'engine' && past.mainBy === 'engine' && past.code === 0 && past.heard === 1, 'PAST THE BOUND (placed: landed after the engine\'s bound answered «not landed» and after the wrapper\'s read) — the GROUP signalled at the bound WITH THE STOP\'s WORD in memory (r12417): the wrapper took it as the engine\'s, the main heard ONE SIGTERM — the named cell of row B-0635, cured', past);
  ok(pastNoWord.landed === false && pastNoWord.stopBy === 'intent-late' && pastNoWord.mainBy === 'wrapper' && pastNoWord.heard === 2, 'CONTROL (the same road on a hub with NO memory place — r12417 R6, the group as before): no intent on disk at the read, the end names it intent-late, and the main heard it TWICE — the cell as the base has it', pastNoWord);
  ok(stale.landed === true && stale.stopBy === 'engine' && stale.heard === 1, 'THE STALE ROAD (placed: its bytes 2.5 s old or more at their landing, inside the bound) — still the engine\'s: no clock decides', stale);
  // RED: the release's judgement (its handler's 2 s clock), in a copy of the wrapper — the stale road reads «a signal»
  const RELEASE = anchored(WRAPPER_SRC, "  const s = stopIntent(), v = intentVerdict(s, intentMe(), takenIntents);", "  const s = stopIntent(), v = { id: 'release', engine: !!s && Date.now() - s.at <= 2000, old: true };   // the release's clock", 'the release\'s clock in the handler');
  const red = await one('stale-release', { road: 'stale', wrapperSrc: RELEASE });
  ok(red.stopBy !== 'engine' && red.mainBy === 'wrapper', `RED (the release's clock, a copy of the wrapper): the same stale road — the engine's own stop is NOT taken as the engine's at its signal (stopBy ${red.stopBy}; the wrapper signals its main itself, which heard ${red.heard} SIGTERM)`, red);
});

leg('§3 REAL 主开发 r11165 (unit A, THE JUDGE ONLY) THE TABLE — the BASE\'s delivery (the group at the landing and at the bound; the wrapper alone where it already stops itself or the hub stands in its group) × where the intent lands × its kind: the REAL wrapper (a copy whose read the leg HOLDS — no wall time), the leg in the engine\'s place (its signal through the identity door; its intent placed by hand) — who tells the main and a row of its group, how many times, stopBy, the words; ONE cell told twice, NAMED (unit B\'s); with S3 and its red', async (ok) => {
  // EVERY PROCESS OF THE JOB: the main and a ROW OF ITS GROUP (its child, the same group), each noting every signal it hears; the main
  // says «ready» once its row is up (the row's own mark, never a sleep)
  const KID = (f2, after) => `const fs=require('fs'),f=${JSON.stringify(f2)};for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{fs.appendFileSync(f,s+'\\n');setTimeout(()=>process.exit(0),${after})});fs.writeFileSync(f+'.up','');setInterval(()=>{},1e5)`;
  const PROG = (f, after = 150, kid = null, f2 = null) => `const fs=require('fs'),f=${JSON.stringify(f)};for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{fs.appendFileSync(f,s+'\\n');setTimeout(()=>process.exit(0),${after})});${kid ? `require('child_process').spawn(process.execPath,[${JSON.stringify(kid)}],{stdio:'ignore'});const up=()=>fs.existsSync(${JSON.stringify(f2 + '.up')})?console.log('ready'):setTimeout(up,10);up();` : "console.log('ready');"}setInterval(()=>{},1e5)`;
  const HOLD_AT = '  const s = stopIntent(), v = intentVerdict(s, intentMe(), takenIntents);';   // r11256: the handler's first line
  const held = (src) => anchored(src, HOLD_AT, `  { const H = process.env.LEG_HOLD; if (H) { fs.writeFileSync(H + '.held', ''); while (!fs.existsSync(H + '.go')) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10); } }\n${HOLD_AT}`, 'the leg holds the wrapper\'s read');
  const NEW = held(WRAPPER_SRC);
  // S3's red, a CHANGED COPY of the product: this tip called a stop pressed during its own «intent-late»
  // r11256: the sender of this engine's intents (the leg) by its identity; a process that is gone (a child that has ended), by its own
  const SELF = (() => { const me = PI.identityOf(process.pid) || {}; return [process.pid, Number(me.starttime) || 0]; })();
  const GONE = await (async () => { const c = spawn(NODE, ['-e', 'setTimeout(() => {}, 300)'], { stdio: 'ignore' }), ended = new Promise((r) => c.on('exit', r)); await until(() => !!PI.identityOf(c.pid), 5000, 2); const id = PI.identityOf(c.pid) || {}; await ended; return [c.pid, Number(id.starttime) || 1]; })();   // its identity read while it lives, then it ends
  // S2's red, a CHANGED COPY of the product: this tip took an intent that does not stand as the engine's (its grace from its old stamp)
  const TIP_S2 = held(anchored(WRAPPER_SRC, "  if (engine && !v.old) { const st = intentStands(s, senderStartOf); if (!st.stands) { takenIntents.add(v.id); engine = false; why = st.why; } }\n", '', 'the tip\'s standing intent'));
  const TIP_S3 = held(anchored(WRAPPER_SRC, "    if (vl.engine && sl.during) { takenIntents.add(vl.id); return false; }   // S3: a later stop, pressed during ours — never «intent-late»\n", '', 'the tip\'s intent-late of a later stop'));
  const cell = async ({ reach, land, kind, src = NEW, tag, at = null, after = 1200 }) => {   // the main's own cleanup after its SIGTERM: alive through the leg's hold and the read
    const dir = scratch(), ctl = path.join(dir, 'ctl'), f = path.join(dir, 'main.signals'), f2 = path.join(dir, 'row.signals'), kid = path.join(dir, 'row.js'), H = path.join(dir, 'hold'); fs.mkdirSync(ctl); fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
    fs.writeFileSync(kid, KID(f2, after));
    fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), src);
    const specPath = path.join(ctl, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify({ argv: [NODE, '-e', PROG(f, after, kid, f2)], cwd: dir, env: { PATH: process.env.PATH, VIBESPACE_JOB_ID: `jb-table-${tag}` }, kind: 'task', memory: { mb: 0, askedMb: 0, rungs: [], stopMs: 3000 } }));
    const w = spawn(NODE, [path.join(dir, 'bin', 'job-wrapper.js'), ctl, specPath, '--proto=' + WRAPPER_PROTO], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_SKIP_AGENT_HOOKS: '1', LEG_HOLD: H } });
    let wEnd = false; w.on('exit', () => { wEnd = true; });
    const logOf = () => { try { return fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { return ''; } };
    await until(() => fs.existsSync(path.join(ctl, 'pid.json')) && logOf().includes('ready'), 30000, 10);
    const st = readJson(path.join(ctl, 'pid.json')) || {}, wid = PI.identityOf(w.pid);
    // the intent as each engine writes it: this one's (its run and wrapper; `alone` where it signals the wrapper alone, with `during` or `hub`), an OLDER engine's (no run: alone or not)
    // r11256: this engine's intent names its SENDER (the leg, standing in the engine: it stands); `noWrapper` an intent handed before
    // the wrapper stood (road one); `goneSender` one whose sender is a process that is gone (road two)
    const intent = () => { const base = { sig: 'SIGTERM', at: at != null ? at : Date.now() }; const own = { id: `leg-${tag}`, run: path.basename(ctl), wrapper: [Number(st.pid) || 0, Number(st.starttime) || 0], sender: SELF };
      const x = kind === 'noWrapper' ? { ...base, id: `leg-${tag}`, run: path.basename(ctl), sender: SELF } : kind === 'goneSender' ? { ...base, ...own, sender: GONE } : kind === 'old' ? base : kind === 'oldAlone' ? { ...base, alone: true } : kind === 'plain' ? { ...base, ...own } : { ...base, ...own, alone: true, ...(kind === 'during' ? { during: true } : {}), ...(kind === 'hub' ? { hub: true } : {}) };
      fs.writeFileSync(path.join(ctl, 'stop.json'), JSON.stringify(x)); };
    const signal = () => PI.signalIdentity(wid, 'SIGTERM', reach === 'group' ? { group: true } : {});   // the identity door: the wrapper alone, or its group
    if (land === 'before') intent();
    signal();
    await until(() => fs.existsSync(H + '.held'), 30000, 5);   // the wrapper heard it — held BEFORE its read
    if (land === 'between') intent();
    // r20221: the group was told: its main and its row have heard it before the wrapper reads on, or a second signal of its own would be one with the first
    const count = (x) => { try { return fs.readFileSync(x, 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } };
    if (reach === 'group') await until(() => count(f) > 0 && count(f2) > 0, 30000, 2);
    fs.writeFileSync(H + '.go', '');                         // its read
    await until(() => /\[job-wrapper\] stop: SIG[A-Z]+ — /.test(logOf()), 30000, 5);   // its own stop line: the read is done
    if (land === 'after' || land === 'during-wait') intent();   // after the read, before the end (the end record's wait finds it)
    await until(() => wEnd, 30000, 10);   // a hang guard, never a verdict
    const ex = readJson(path.join(ctl, 'exit.json')) || {}, line = (logOf().match(/\[job-wrapper\] stop: SIG[A-Z]+ — [^\n]*/) || [''])[0];
    const heard = count(f), rowHeard = count(f2);
    if (!wEnd) endLed(wid, `the wrapper of the table's row ${tag}`);   // it and what it leads, by identity (never on a green road)
    return { tag, reach, land, kind, stopBy: ex.stopBy || null, mainBy: ex.mainBy || null, heard, rowHeard, forced: ex.forced || null, code: ex.code, line };
  };
  // THE TABLE, as data: [reach, the intent lands, its kind] → [how many times the main hears the stop, mainBy, stopBy, the words]
  const GROUP = /the engine signalled its process group/, ALONE = /already stopping what its job left/, BARE = /a signal with no stop intent of the engine on disk — the wrapper signals its group/, HUB = /the VibeSpace hub runs in its process group \(started inside the job\) — the engine signalled the wrapper alone/;
  const TABLE = [
    // the group at the landing (before the read) and at the bound (the intent landing between the signal and the read): the kernel told
    // every process at the engine's signal; an intent of the engine at the read truly means the group was told — the wrapper adds nothing
    ['group', 'before', 'plain', 1, 'engine', 'engine', GROUP], ['group', 'between', 'plain', 1, 'engine', 'engine', GROUP],
    // THE NAMED CELL (unit B's, row B-0635): the group signalled at the bound, NO intent on disk at the wrapper's read — the wrapper's
    // «signal» road signals its group again: told TWICE, as the base is today (the release wrote its intent before its signal)
    ['group', 'after', 'plain', 2, 'wrapper', 'intent-late', BARE], ['group', 'never', 'plain', 2, 'wrapper', 'signal', BARE],
    // the wrapper alone where the base has it: already stopping (the engine read its stopping record: `during`), or the hub in its group
    ['alone', 'before', 'during', 1, 'wrapper', 'alone', ALONE], ['alone', 'between', 'during', 1, 'wrapper', 'alone', ALONE],
    ['alone', 'before', 'hub', 1, 'wrapper', 'alone-hub', HUB], ['alone', 'between', 'hub', 1, 'wrapper', 'alone-hub', HUB],
    // an OLDER engine's intent (it names no run, S4): its group signal, or the wrapper alone where it said `alone`
    ['group', 'before', 'old', 1, 'engine', 'engine', GROUP], ['group', 'between', 'old', 1, 'engine', 'engine', GROUP],
    ['alone', 'between', 'oldAlone', 1, 'wrapper', 'alone', ALONE], ['group', 'never', 'old', 2, 'wrapper', 'signal', BARE],
  ];
  const R = await Promise.all(TABLE.map(([reach, land, kind], i) => cell({ reach, land, kind, tag: `t${i}` })));
  TABLE.forEach(([reach, land, kind, n, mainBy, stopBy, words], i) => { const r = R[i];
    ok(r.heard === n && r.rowHeard === n && r.mainBy === mainBy && r.stopBy === stopBy && words.test(r.line) && r.code === 0 && !r.forced, `THE TABLE — the signal to ${reach === 'group' ? 'the group' : 'the wrapper alone'}, the intent ${land === 'never' ? 'never landing' : `landing ${land} ${land === 'after' ? 'the read' : land === 'between' ? 'the signal and the read' : 'the signal'}`}, ${kind}: the main heard the stop ${r.heard} time(s), from ${r.mainBy}, the row of its group ${r.rowHeard} — stopBy ${r.stopBy} («${r.line.replace(/^.*\(/, '').slice(0, 90)}»)`, r); });
  // THE RED BY PLACEMENT: the lined tip's bound (dee9289af — its one signal to the WRAPPER ALONE, a non-alone intent landing between that
  // signal and the read) under this judge: the main told by NOBODY — why this unit's bound signals the group, as the base (r11165)
  const red = await cell({ reach: 'alone', land: 'between', kind: 'plain', tag: 'red-tip' });
  ok(red.heard === 0 && red.mainBy === 'engine', `RED (the lined tip's bound, placed): the wrapper alone, a non-alone intent landing between its signal and its read — the main told by NOBODY (heard ${red.heard}), marked «engine», its end ${red.forced ? `«${red.forced}»` : `code ${red.code}`} — so the bound signals the group`, red);
  // r11255 / r11256 S2: AN INTENT THAT DOES NOT STAND NEVER DATES THE GRACE AND NEVER STANDS FOR A TELLING — its intent 5 s old, a 3 s grace
  const old5 = Date.now() - 5000;
  // ROAD ONE: a first intent handed before the wrapper stood (no wrapper in it) stands on disk when the group is signalled (the second's bound)
  const r1g = await cell({ reach: 'group', land: 'before', kind: 'noWrapper', tag: 'road1', at: old5, after: 400 }), r1r = await cell({ reach: 'group', land: 'before', kind: 'noWrapper', tag: 'road1-red', at: old5, after: 400, src: TIP_S2 });
  const c1 = { heard2: r1g.heard === 2, rowHeard2: r1g.rowHeard === 2, code0: r1g.code === 0, notForced: !r1g.forced, stopBySignal: r1g.stopBy === 'signal', wordsNoWrapper: /names no wrapper/.test(r1g.line) };   // r11275: each clause by name
  ok(Object.values(c1).every(Boolean), `ROAD ONE: the first intent (no wrapper) stands for no telling — the signal road: the job heard its stop (twice: the named limit), had its WHOLE grace and ended by its own hand; the words true — clauses ${JSON.stringify(c1)}`, r1g);
  ok(!!r1r.forced, `RED (this tip, a copy): the first intent taken as the engine's — its grace counted from its old stamp, the job killed «${r1r.forced || ''}»`, r1r);
  // ROAD TWO: the hub gone hard between its intent's landing and its signal; then a bare signal to the wrapper alone
  const r2g = await cell({ reach: 'alone', land: 'before', kind: 'goneSender', tag: 'road2', at: old5, after: 400 }), r2r = await cell({ reach: 'alone', land: 'before', kind: 'goneSender', tag: 'road2-red', at: old5, after: 400, src: TIP_S2 });
  const c2 = { heard1: r2g.heard === 1, rowHeard1: r2g.rowHeard === 1, code0: r2g.code === 0, notForced: !r2g.forced, stopBySignal: r2g.stopBy === 'signal', wordsSenderGone: /hub that wrote the intent on disk is gone/.test(r2g.line) };   // r11275: each clause by name
  ok(Object.values(c2).every(Boolean), `ROAD TWO: the intent's sender is gone — the signal road: the job told ONCE by the wrapper, its whole grace, its own end; the words true — clauses ${JSON.stringify(c2)}`, r2g);
  ok(r2r.heard === 0 && !!r2r.forced, `RED (this tip, a copy): the intent of a gone sender stands for a telling — the main marked told, told by NOBODY (heard ${r2r.heard}), killed «${r2r.forced || ''}»`, r2r);
  // S3: «intent-late» ONLY WHERE TRUE — a bare signal began the stop; a person's Stop lands DURING the end record's wait (the engine read the
  // wrapper's stopping record: `during`) — the end says a signal, never «its intent reached the disk after its signal»
  const s3 = await cell({ reach: 'alone', land: 'during-wait', kind: 'during', tag: 's3' }), s3r = await cell({ reach: 'alone', land: 'during-wait', kind: 'during', tag: 's3-red', src: TIP_S3 });
  ok(s3.stopBy === 'signal' && s3.heard === 1, 'S3: a Stop pressed during the wrapper\'s own stop is a later stop — the end keeps «signal», never intent-late', s3);
  ok(s3r.stopBy === 'intent-late', 'RED (this tip, a copy): the later stop is called «intent-late»', s3r);
});


leg('§3 REAL 主开发 r11165 THE TABLE ON THE SCOPE RUNG — one cell: the engine\'s Stop of a job in its own scope (the cgroup rung), its intent landing before its signal — the main hears it ONCE, from the engine\'s signal (mainBy engine, stopBy engine)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the scope rung\'s cell: ${NO_RUNG}`); return; }
  const dir = scratch(), f = path.join(dir, 'main.signals'), prog = path.join(dir, 'main.js');
  // the main notes every signal it hears and ends on the leg's word (f.release), never on a timer
  fs.writeFileSync(prog, `const fs=require('fs'),f=${JSON.stringify(f)};for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{fs.appendFileSync(f,s+'\\n');const go=()=>fs.existsSync(f+'.release')?process.exit(0):setTimeout(go,10);go()});console.log('ready');setInterval(()=>{},1e5)`);
  const E = engineIn(dir)({ memoryRungs: ['cgroup'], memorySample: { stopMs: 10000 } });
  const j = E.jobs.get(E.create({ kind: 'task', name: 'scope-cell', cmd: { argv: [NODE, prog] }, memoryMb: 1024, owner }, caller).job.id);
  await until(() => { try { return fs.readFileSync(lastRun(j).log, 'utf8').includes('ready'); } catch { return false; } }, 30000, 10);
  const st = (await E.pressReady(j), E._readStamp(j)), b = readJson(path.join(ctlOf(j), 'bound.json')) || {};
  const stopLine = () => { try { return /\[job-wrapper\] stop: SIG[A-Z]+ — /.test(fs.readFileSync(lastRun(j).log, 'utf8')); } catch { return false; } };
  (await E.pressReady(j), E.stop(j));
  await until(() => { const si = lastRun(j)._stopIntent; return !!si && si.landed !== null && stopLine(); }, 30000, 5);   // the engine's signal left, the wrapper read it
  fs.writeFileSync(f + '.release', '');
  await until(() => fs.existsSync(exitOf(j)) && !alive(st.pid), 30000, 10);   // hang guards, never a verdict
  const ex = readJson(exitOf(j)) || {}, heard = (() => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).length; } catch { return 0; } })();
  const si = lastRun(j)._stopIntent || {};
  if (E._verifyAlive(st)) endLed(st, 'the wrapper of «scope-cell»');   // it and what it leads, by its stamp (test-pid-identity's ratchet)
  killScopeOf(b.unit);
  stopEngine(E);
  ok(b.by === 'cgroup' && si.landed === true && heard === 1 && ex.stopBy === 'engine' && ex.mainBy === 'engine' && ex.code === 0, `the scope rung (${b.by || 'none'}): the intent landed before the signal, the main heard the stop ${heard} time(s) — stopBy ${ex.stopBy}, mainBy ${ex.mainBy}, code ${ex.code}`, { by: b.by, landed: si.landed, heard, stopBy: ex.stopBy, mainBy: ex.mainBy, code: ex.code });
});

leg('§3 REAL 主开发 r11140 S1 / r11165 THE END RECORD IS NEVER LOST TO ITS OWN WAIT — a job deaf to the stop, its intent never landing (a stand-in writer that never lands), a 0.6 s grace: the wrapper writes its end record FIRST, then looks for a late intent', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP S1: no prlimit here (the rlimit-data rung)'); return; }
  const one = async (tag, wrapperSrc = null) => {
    const dir = scratch();
    if (wrapperSrc) { fs.mkdirSync(path.join(dir, 'bin'), { recursive: true }); fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), wrapperSrc); }
    // r12417: S1 is the SIGNAL road's (a stop heard with no intent): formed by construction on a hub with no memory place — with the stop's
    // word the bound is the engine's road (test-stop-rung §15), and its end record waits for nothing
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 600 }, stopWordRoot: null });
    const W = E._writer(), late = Object.create(W), isStop = (file) => /[/\\]stop\.json$/.test(String(file));
    late.dirty = (file, o) => (isStop(file) ? undefined : W.dirty(file, o));   // stop.json never reaches the writer: it never lands
    late.durable = (file, o = {}) => { if (!isStop(file)) return W.durable(file, o); const t = setTimeout(() => { if (o.answer) o.answer(false); }, o.timeoutMs); if (t.unref) t.unref(); };
    E._writer = () => late;
    const j = E.jobs.get(E.create({ kind: 'task', name: `deaf-${tag}`, cmd: { argv: ['sh', '-c', 'trap "" TERM; echo ready; exec sleep 30'] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => { try { return fs.readFileSync(lastRun(j).log, 'utf8').includes('ready'); } catch { return false; } }, `(S1 ${tag}) the job's «ready» before the leg acts`);
    const st = (await E.pressReady(j), E._readStamp(j));
    (await E.pressReady(j), E.stop(j));
    await until(() => !alive(st.pid), 30000, 10); await E._sweep(); await until(() => !E._verifyAlive(st), 30000, 10);   // hang guards
    const ex = readJson(exitOf(j));
    stopEngine(E);
    return { tag, written: !!ex, stopBy: ex && ex.stopBy, forced: ex && ex.forced };
  };
  // RED: the lined tip's form (dee9289af) in a copy — its wait FIRST (3 s, unbounded by the engine's step), then the record
  const TIP_S1 = anchored(anchored(WRAPPER_SRC, "  writeExit(rec);\n  if (await intentLate()) { drainOwn('end'); writeExit({ ...rec, stopBy }); }\n", "  await intentLate(); writeExit({ ...rec, stopBy });   // the lined tip: the wait first, then the record\n", 'the tip\'s order'),
    '  const until = Math.min(Date.now() + INTENT_LATE_MS, (stopAt || Date.now()) + stopMs + 1000 - KILL_STEP_MARGIN_MS);', '  const until = Date.now() + INTENT_LATE_MS;   // the lined tip: 3 s', 'the tip\'s wait');
  const [g, r] = await Promise.all([one('g'), one('red', TIP_S1)]);
  ok(g.written && g.stopBy === 'signal' && !!g.forced, 'S1: the deaf job\'s end record is WRITTEN (stopBy signal, its kill said) — written before the wait, which can never lose it', g);
  ok(!r.written, 'RED (the lined tip\'s form, a copy: the wait first, 3 s past the engine\'s kill step, then the record): NO end record — the wrapper was killed waiting', r);
});

leg('§3 REAL ⑫ what a job LEAVES running (the ruling of 2026-10-27): a task\'s is stopped and said at once; a service keeps its own until it stops or starts again', async (ok) => {
  const NOHUP = ['sh', '-c', 'nohup sleep 30 >/dev/null 2>&1 & echo "left $!"'];
  const TWO = ['sh', '-c', 'nohup sleep 30 >/dev/null 2>&1 & a=$!; (trap "" TERM; exec sleep 30) >/dev/null 2>&1 & echo "left $a $!"'];
  const gone = (pids, ms = 2000) => until(() => pids.every((p) => !alive(p)), ms, 10);
  const tasks = [];
  // (a) a TASK that nohups a sleeper, in its scope (the cgroup rung): stopped at once (SIGTERM — no force), said
  if (userSystemd) tasks.push((async () => {
    const E = engineIn(scratch())({ memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind: 'task', name: 'nohup-task', cmd: { argv: NOHUP }, memoryMb: 256, owner }, caller).job.id);
    await settle(E, j);
    await lineLanded(j);
    const ex = readJson(exitOf(j)) || {}, pids = leftPids(j), left = pids.map((p) => PI.identityOf(p)), b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, run = lastRun(j), snap = E.snapshot(j);
    const out = { E, j, ex, pids, run, snap, b, gone: await goneAll(pids, '(a) the task\'s sleeper at its run\'s end'), procs: procsOfCg(b.cgroup) };
    for (const id of left) endSeen(id, 'a sleeper of «nohup-task»');
    killScopeOf(b.unit);
    return ['a', out];
  })());
  // (b) a SERVICE that nohups a sleeper (restart never — it stays desired up): kept past the drain bound; its stop stops it
  if (userSystemd) tasks.push((async () => {
    const E = engineIn(scratch())({ memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind: 'service', name: 'nohup-svc', cmd: { argv: NOHUP }, restart: 'never', memoryMb: 256, owner }, caller).job.id);
    await settle(E, j);
    const ex = readJson(exitOf(j)) || {}, pid = leftPids(j)[0], left = PI.identityOf(pid), b = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    await settled([pid], '(b) the service\'s sleeper at its run\'s end'); // r4341: the drain has answered (its exit record) — read on the fact: a task's would be gone, a service's is quiet
    const kept = alive(pid);
    (await E.pressReady(j), E.stop(j));
    const answered = await fact(() => journal(E, j, /stopped what its last run left running \(1 process\)/), '(b) its stop\'s journal line'); // r4341: the stop's answer first
    await settled([pid], '(b) the kept sleeper after its stop');
    const stopped = answered && !alive(pid);
    endSeen(left, 'the sleeper of «nohup-svc»');
    killScopeOf(b.unit);
    return ['b', { E, j, ex, kept, stopped, pid }];
  })());
  // (b2) the owner's START of such a service: what its last run kept is stopped FIRST — the old scope empty at the new spawn
  if (userSystemd) tasks.push((async () => {
    const E = engineIn(scratch())({ memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind: 'service', name: 'nohup-svc-again', cmd: { argv: NOHUP }, restart: 'never', memoryMb: 256, owner }, caller).job.id);
    await settle(E, j);
    const pid1 = leftPids(j)[0], left1 = PI.identityOf(pid1), b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, first = lastRun(j).startedAt;
    let atSpawn = null;
    const sp = E._spawn.bind(E);
    E._spawn = (job, trig) => { if (atSpawn === null) atSpawn = procsOfCg(b.cgroup); return sp(job, trig); };
    const st = (await E.pressReady(j), E.start(j));
    await until(() => lastRun(j).startedAt !== first, 3000, 10);
    E._spawn = sp;
    const firstGone = !alive(pid1);
    await settle(E, j);
    const pid2 = leftPids(j)[0], left2 = PI.identityOf(pid2), b2 = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    (await E.pressReady(j), E.stop(j));
    await gone([pid2], 1500);
    for (const id of [left1, left2]) endSeen(id, 'a sleeper of «nohup-svc-again»');
    killScopeOf(b.unit); killScopeOf(b2.unit);
    return ['b2', { E, j, st, atSpawn, firstGone }];
  })());
  // (c) a TASK on a rung WITHOUT a scope (a pod's): what it left in its process group — one deaf to SIGTERM — is stopped, by force
  if (realOf('prlimit')) tasks.push((async () => {
    const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind: 'task', name: 'two-left-pod', cmd: { argv: TWO }, memoryMb: 1024, owner }, caller).job.id);
    await settle(E, j);
    const st = (await E.pressReady(j), E._readStamp(j));
    const ex = readJson(exitOf(j)) || {}, pids = leftPids(j);
    await lineLanded(j);
    const out = { E, j, ex, pids, gone: await goneAll(pids, '(c) the pod task\'s leftovers at its run\'s end'), run: lastRun(j) };
    endRun(st, null, '(c) the pod task two-left-pod', ok.say); // a RED run's leftovers never outlive the suite — its group by the stamp only (B-a2fc)
    return ['c', out];
  })());
  // (d) a SERVICE on a rung without a scope: kept, named by identity; its stop stops it
  if (realOf('prlimit')) tasks.push((async () => {
    const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind: 'service', name: 'nohup-svc-pod', cmd: { argv: NOHUP }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await settle(E, j); // (it ends at once: no `running` to wait for)
    const st = (await E.pressReady(j), E._readStamp(j)), ex = readJson(exitOf(j)) || {}, pid = leftPids(j)[0];
    await settled([pid], '(d) the pod service\'s sleeper at its run\'s end'); // r4341: the drain has answered — read on the fact, never after 250 ms
    const kept = alive(pid);
    (await E.pressReady(j), E.stop(j));
    const answered = await fact(() => journal(E, j, /stopped what its last run left running/), '(d) its stop\'s journal line'); // r4341 (THE MIRROR's RED): the stop's answer first
    await settled([pid], '(d) the kept sleeper after its stop');
    const stopped = answered && !alive(pid);
    endRun(st, null, '(d) the pod service nohup-svc-pod', ok.say);
    return ['d', { E, j, ex, pid, kept, stopped }];
  })());
  // r4341 THE RACE, PLACED (no clock): scene d with the clear's walk HELD by the leg (the engine's markWalk seam). The stop's SIGTERM lands at
  // once (the clear signals what it recorded before it walks); its journal line only when the walk answers. The RELEASE's read (gone in
  // 1.5 s, then the line in 0.5 s) is taken while the walk is held: «stopped» false — the mirror's red, at will. Released by the leg, the
  // NEW read (the stop's answer first, then the process on its fact) reads it stopped
  if (realOf('prlimit')) tasks.push((async () => {
    let release = null; const held = new Promise((r) => { release = r; });
    const ANSWER = { started: true, code: 0, signal: null, stdout: JSON.stringify({ rows: [], scan: { scanned: 1, total: 1, unreadable: 0, others: 0, ending: 0, cut: false } }) + '\n', stderr: '' };
    const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 }, markWalk: { runImpl: () => held.then(() => ANSWER) } });
    const j = E.jobs.get(E.create({ kind: 'service', name: 'nohup-svc-pod-held', cmd: { argv: NOHUP }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await settle(E, j);
    const st = (await E.pressReady(j), E._readStamp(j)), pid = leftPids(j)[0];
    await settled([pid], '(d, held) the pod service\'s sleeper at its run\'s end');
    (await E.pressReady(j), E.stop(j));
    const oldRead = await gone([pid], 1500) && await until(() => journal(E, j, /stopped what its last run left running/), 500, 10); // the release's wait, taken while the walk is held
    release();
    const answered = await fact(() => journal(E, j, /stopped what its last run left running/), '(d, held) its stop\'s journal line after the release');
    await settled([pid], '(d, held) the kept sleeper after its stop');
    const newRead = answered && !alive(pid);
    endRun(st, null, '(d, held) the pod service nohup-svc-pod-held', ok.say);
    return ['dh', { E, j, pid, oldRead, newRead }];
  })());
  const R = Object.fromEntries(await Promise.all(tasks));
  const TASK_WORDS = 'the job left 1 process running — it was stopped; to keep a daemon, run it as a service job';
  if (R.a) {
    const { E, j, ex, pids, run, snap } = R.a;
    ok(ex.left && ex.left.n === 1 && !ex.left.force && !ex.left.kept && ex.scopeEmpty === true && R.a.gone && !R.a.procs.length, `a task's nohup'd sleeper: stopped at its end by SIGTERM (no force), the end written on an EMPTY scope (cgroup.procs [${R.a.procs.join(' ')}]) — b8d2a3a0: waited out the bound, killed by force, said in generic words`, { left: ex.left, scopeEmpty: ex.scopeEmpty, pids });
    ok((run.lastLine || '').endsWith(TASK_WORDS) && journal(E, j, new RegExp(`done exit=0 ok .* — ${TASK_WORDS.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)) && snap.run.endWords === TASK_WORDS && snap.run.left && snap.run.left.n === 1,
      `said where the job is: its last line, its journal («${TASK_WORDS}»), show / poll and the card (run.left)`, { lastLine: run.lastLine, endWords: snap.run.endWords });
  }
  if (R.b) {
    const { E, j, ex } = R.b;
    ok(ex.left && ex.left.n === 1 && ex.left.kept === true && ex.scopeEmpty === false && R.b.kept && journal(E, j, /it left 1 process running — kept: a service's own until it is stopped or started again/), 'a SERVICE keeps what its run left: its sleeper still runs past the drain bound, said «kept» (b8d2a3a0: killed by force like a task\'s)', { left: ex.left, kept: R.b.kept });
    ok(R.b.stopped, 'its stop stops what its last run kept, said', R.b.pid);
  }
  if (R.b2) {
    const { E, j } = R.b2;
    ok(R.b2.st.ok && Array.isArray(R.b2.atSpawn) && !R.b2.atSpawn.length && R.b2.firstGone && journal(E, j, /stopped what its last run left running \(1 process\)/), `its next start stops what it kept FIRST — the old scope at the new run's spawn: [${(R.b2.atSpawn || []).join(' ')}] — then runs (b8d2a3a0: nothing was kept to stop)`, { atSpawn: R.b2.atSpawn, st: R.b2.st });
  }
  if (R.c) {
    const { E, j, ex, run } = R.c;
    const W2 = 'the job left 2 processes running — they were stopped by force; to keep a daemon, run it as a service job';
    ok(ex.left && ex.left.n === 2 && ex.left.force === true && R.c.gone && /^stopped by force: 1 process it left was still running 0\.15 s after its SIGTERM — killed$/.test(ex.forced || '') && journal(E, j, new RegExp(W2)) && (run.lastLine || '').endsWith(W2),
      `a rung WITHOUT a scope (a pod's): what the task left in its process group is stopped too — the sleeper by SIGTERM, the deaf one by force — and said (b8d2a3a0: both survived, nothing said)`, { left: ex.left, forced: ex.forced, gone: R.c.gone });
  }
  if (R.d) {
    const { E, j, ex } = R.d;
    ok(ex.left && ex.left.kept === true && Array.isArray(ex.left.pids) && ex.left.pids.some((p) => p[0] === R.d.pid) && R.d.kept && R.d.stopped && journal(E, j, /stopped what its last run left running \(1 process\)/), 'a service on a rung without a scope keeps it too — named by identity (pid, start); its stop stops it (b8d2a3a0: kept for ever, its stop reached nothing)', { left: ex.left, kept: R.d.kept, stopped: R.d.stopped });
  }
  if (R.dh) ok(R.dh.oldRead === false && R.dh.newRead === true, 'r4341 THE RACE, PLACED (the clear\'s walk held by the leg, no clock): the release\'s read (gone in 1.5 s, then the journal line in 0.5 s) reads the stop as NOT stopped while its walk is held — the mirror\'s red at will; the new read (the stop\'s answer first, then the process on its fact) reads it stopped once the walk answers', { oldRead: R.dh.oldRead, newRead: R.dh.newRead });
  if (!R.a && !R.c) { skip++; ok.say('  - SKIP the leftovers legs: neither a user systemd nor prlimit here'); }
  for (const r of Object.values(R)) stopEngine(r.E);
});

leg('§3 REAL ⑬ a service\'s REPLAY awaits the reap of its predecessor\'s scope — never a run started beside what still holds its port', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the replay leg: ${NO_RUNG}`); return; }
  const dir = scratch(), unit = `${PREFIX}-old-${process.pid}`;
  const old = spawn(realOf('systemd-run'), ['--user', '--scope', '--quiet', `--unit=${unit}`, '--', 'sleep', '60'], { detached: true, stdio: 'ignore' });
  old.unref();
  await until(() => scopeProcs(`${unit}.scope`).length === 1, 3000, 10);
  const cg = String(spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value', `${unit}.scope`], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim();
  // the record a hub left: the service up, its wrapper gone, its bound naming the old scope (its job still in it), no exit record
  const startedAt = Date.now() - 60000;
  const job = deadRun(dir, { id: 'jb-replay01', name: 'replayed', kind: 'service', cmd: { argv: ['sleep', '30'] }, state: 'up', desiredUp: true, restart: 'always', memoryMb: 256, supervise: { consecutiveFails: 0, parkedAt: null }, owner, access: { view: 'group', control: 'session' }, runs: [{ startedAt, trigger: 'manual' }], createdAt: startedAt },
    { by: 'cgroup', mb: 256, askedMb: 256, confirmed: true, maxBytes: 256 * MiB, unit: `${unit}.scope`, cgroup: cg }, null);
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify([job]));
  const E = new JobManager({ dataDir: dir, broadcast: () => { }, notifyUser: (n) => said.push({ ...n, text: String(n.words.key).replace(/\{(\w+)\}/g, (m, k) => (n.words.params && n.words.params[k] !== undefined ? String(n.words.params[k]) : m)), i18n: { text: n.words } }), log: (...a) => logs.push(a.join(' ')), memoryUnitPrefix: PREFIX, memoryLimitDir: NO_LIMIT });
  let atSpawn = null;
  const sp = E._spawn.bind(E);
  E._spawn = (j, trig) => { if (atSpawn === null) atSpawn = procsOfCg(cg); return sp(j, trig); };
  E.init();
  for (const t of E._timers) clearInterval(t);
  E._timers = []; engines.push(E);
  const j = E.jobs.get(job.id);
  await until(() => lastRun(j).startedAt !== startedAt, 3000, 10);
  ok(Array.isArray(atSpawn) && !atSpawn.length && lastRun(j).trigger === 'boot' && journal(E, j, /stopped by force: its wrapper was gone and its scope still held 1 process — its scope was killed/),
    `the boot replays the service once its predecessor's scope is EMPTY — oldScopeProcsAtSpawn ${atSpawn ? atSpawn.length : '?'} (b8d2a3a0: 1 — the new run started while the old job held its port)`, { atSpawn, trigger: lastRun(j).trigger });
  await running(E, j);
  (await E.pressReady(j), E.stop(j));
  await until(() => goneOf(E, j), 2000, 10);
  killScopeOf(`${unit}.scope`);
  stopEngine(E);
});

leg('§3 REAL ⑭ one flag, one meaning — a job SIGKILLed ALONE mid-stop killed no scope: what it left is still drained, the end written on an empty scope, its words say which kill (round 7: driven by STATE — the kill lands once the wrapper is SEEN holding the stop, inside its grace — round 11: the production 10 s, never a 1 s window; 336761e5 slept 50 ms into a 0.15 s window: red under a second copy 0.25 s apart, 5 of 5)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the two-facts leg: ${NO_RUNG}`); return; }
  const one = async (argv, procs) => {
    // round 11: the PRODUCTION grace — the kill lands after the wrapper's own «stop:» line and INSIDE the grace by state, never a
    // 1 s window the box's speed decides (two cores: the line came 1030 ms after the stop, the grace's own kill first — red)
    const E = engineIn(scratch())({ memorySample: { stopMs: 10000 } });
    E._graceMs = () => 60000; // this leg reads the WRAPPER's drain: the engine's own kill step stays out of its window
    const j = E.jobs.get(E.create({ kind: 'task', name: 'killed-alone', cmd: { argv }, memoryMb: 256, owner }, caller).job.id);
    await running(E, j);
    const b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, st = (await E.pressReady(j), E._readStamp(j));
    await until(() => procsOfCg(b.cgroup).length >= procs, 30000, 5); // the job and what it started, in its scope
    const main = PI.identityOf(fs.readFileSync(`/proc/${st.pid}/task/${st.pid}/children`, 'utf8').trim().split(/\s+/)[0]);
    const t0 = Date.now();
    (await E.pressReady(j), E.stop(j));
    const heard = await until(() => fs.readFileSync(lastRun(j).log, 'utf8').includes('[job-wrapper] stop: SIGTERM'), 30000, 5); // the wrapper HOLDS the stop — its own line
    const gap = Date.now() - t0;
    endKnown(main, 'the job of «killed-alone»'); // an agent's kill -9 of the job alone, mid-stop
    let atExit = null;
    await until(() => { if (fs.existsSync(exitOf(j))) { atExit = procsOfCg(b.cgroup); return true; } return false; }, 30000, 5); // hang guards, never a verdict
    const ex = readJson(exitOf(j)) || {};
    killScopeOf(b.unit);
    await until(() => !E._verifyAlive(st), 2000, 10);
    stopEngine(E);
    return { ex, atExit: atExit || ['?'], gap, heard };
  };
  const [A, B] = await Promise.all([one(['sh', '-c', 'trap "" TERM; (exec sleep 60) & exec sleep 60'], 2), one(['sh', '-c', 'trap "" TERM; exec sleep 60'], 1)]); // round 11: outlives the 10 s grace
  ok(A.heard && A.ex.signal === 'SIGKILL' && A.ex.scopeEmpty === true && !A.atExit.length && A.ex.forced === 'stopped by force: 1 process was still in its scope 10 s after the stop — its scope was killed',
    `its child deaf to the stop is still drained — the end written on an EMPTY scope (cgroup.procs at exit.json: [${A.atExit.join(' ')}]), «${A.ex.forced || 'no force'}»; the kill ${A.gap} ms after the stop, once the wrapper said it holds it (b8d2a3a0: written while the child ran, «it did not end on SIGTERM — its scope was killed»)`, { ex: A.ex, atExit: A.atExit, gap: A.gap, heard: A.heard });
  ok(B.heard && B.ex.signal === 'SIGKILL' && !B.ex.forced && B.ex.scopeEmpty === true && !B.atExit.length, `nothing left: no «by force» — we killed nothing (the kill ${B.gap} ms after the stop; b8d2a3a0: «${'it did not end on SIGTERM — its scope was killed'}» for a kill that was not ours)`, { ex: B.ex, gap: B.gap });
});


// ── ROUND 6 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
const GATE_KEEP_SRC = ((/^const GATE_KEEP = '(.*)';$/m.exec(WRAPPER_SRC) || [])[1] || '').replace(/\\'/g, "'"); // the tree's own keeper text
const ready = (j) => { try { return fs.readFileSync(lastRun(j).log, 'utf8').includes('ready'); } catch { return false; } };
const ended = (E, j, ms = 3000) => until(() => fs.existsSync(exitOf(j)) && goneOf(E, j), ms, 10);

leg('§3 REAL ㉑ A KILL TIMER BELONGS TO ITS RUN — a service stopped, ended on its SIGTERM and started again at once: the first stop\'s kill step never reaches the new run (a pod\'s rung)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the stale-timer leg: no prlimit here'); return; }
  const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 300 } }); // the grace (10 s) is the seam: 0.3 s
  const j = E.jobs.get(E.create({ kind: 'service', name: 'web', cmd: { argv: ['sh', '-c', 'echo ready; exec sleep 30'] }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
  await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 2 of 10)');
  const t0 = Date.now();
  (await E.pressReady(j), E.stop(j));
  await ended(E, j);
  await E._sweep(); // judged: down
  const st = (await E.pressReady(j), E.start(j)), second = lastRun(j);
  await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 3 of 10)');
  const stamp2 = (await E.pressReady(j), E._readStamp(j)), startedIn = Date.now() - t0;
  await sleep(Math.max(0, 1600 - (Date.now() - t0))); // past the first stop's grace AND the engine's backstop a second later
  await E._sweep();
  ok(st.ok && E._verifyAlive(stamp2) && lastRun(j) === second && !second.endedAt && !second.forced && !logs.some((l) => l.includes(j.id) && /stopped by force/.test(l)),
    `the new run (started ${startedIn} ms after the stop) still runs past the first stop's grace — no SIGKILL, no «stopped by force» on a run nobody stopped (ef0012b5: killed at 0.3 s, cause error, «it did not end on SIGTERM in 0.3 s — its process group was killed»; b8d2a3a0: killed at 10 s, unsaid)`, { alive: E._verifyAlive(stamp2), cause: second.cause, forced: second.forced });
  (await E.pressReady(j), E.stop(j)); await ended(E, j); await E._sweep();
  stopEngine(E);
});

leg('§3 REAL ㉒ A STOP DRAINS THE GROUP THE WAY AN END DOES — a pod\'s rung: the job ends on its SIGTERM, a member of its group deaf to it is killed at the grace and said (task and service)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the pod-stop leg: no prlimit here'); return; }
  const DEAF = ['sh', '-c', '(trap "" TERM; exec sleep 30) >/dev/null 2>&1 & echo "left $!"; echo ready; exec sleep 30'];
  // 主开发 r11378 / r11379: THIS LEG JUDGES THE WRAPPER's OWN END (its exit record, its words), so the engine's backstop (the grace plus
  // one second: 1.3 s here) is a HANG GUARD in it and the leg waits for that end by its fact. On a runner whose scan for what left the
  // group runs to its 250 ms bound (a stop's drain makes it three times), the backstop met the wrapper before its end (the 442 hosted
  // proof, at load 2). The backstop itself is judged where it is the subject (㉑'s new run, the wedged wrappers). `backstopMs` 0 = the
  // red below: the race the runner met, placed
  // 主开发 r13548: THE RED's EARLY INSTANT FORMED BY ORDER — its wrapper copy HOLDS at the top of its end (its main gone, before its drain
  // and its record) until the engine's backstop (0 ms) meets it there: never a race against the wrapper's own speed. The hold's 10 s is a
  // hang guard: run out (the backstop never came), it marks so and the red is NOT FORMED, by name
  const END_AT = 'async function ended(code, signal) {\n  if (exited) return;\n  exited = true;\n';
  const heldEnd = (dir) => anchored(WRAPPER_SRC, END_AT, `${END_AT}  { const H = ${JSON.stringify(path.join(dir, 'end-held'))}; try { fs.writeFileSync(H, ''); } catch { } const g = new Int32Array(new SharedArrayBuffer(4)); for (let i = 0; i < 1000; i++) Atomics.wait(g, 0, 0, 10); try { fs.writeFileSync(H + '-out', ''); } catch { } }   /* ㉒ RED (r13548): held until the backstop meets it */\n`, '㉒ red: the wrapper held at its end until the backstop');
  const one = async (kind, { backstopMs = 30000, held = false } = {}) => {
    const dir = scratch();
    if (held) fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), heldEnd(dir));
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 300 } });
    E._killStepMs = () => backstopMs;
    const j = E.jobs.get(E.create({ kind, name: `deaf-left-${kind}`, cmd: { argv: DEAF }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 4 of 10)');
    const pid = leftPids(j)[0], left = PI.identityOf(pid), st = (await E.pressReady(j), E._readStamp(j));
    (await E.pressReady(j), E.stop(j));
    // r13197 (2): the wrapper's END as a named fact (the r4341 harness says an expiry), never a silent 3 s wait — on the loaded runner the
    // intent's 2 s bound, the grace and three cut scans ran past it; the red (backstop 0) ends its wrapper before any record: as before
    if (backstopMs) await fact(() => fs.existsSync(exitOf(j)) && goneOf(E, j), `㉒ the pod ${kind}: its wrapper's end (its exit record written, its process gone)`); else await ended(E, j);
    const survived = alive(pid); // the moment the wrapper is gone — nothing else will reach it after this
    await E._sweep();
    await lineLanded(j);
    const out = { E, j, kind, pid, survived, ex: readJson(exitOf(j)) || {}, run: lastRun(j), snap: E.snapshot(j) };
    out.walkCut = cutIn(jobWords(E, j), runLogOf(j), out.ex.left);   // r13501 (2): the clear's walk cut, said by name
    out.held = held && fs.existsSync(path.join(dir, 'end-held')); out.heldOut = held && fs.existsSync(path.join(dir, 'end-held-out'));   // r13548: the order's own facts
    endRun(st, null, `㉒ the pod ${kind} deaf-left-${kind}`, ok.say); endSeen(left, `the deaf member of «deaf-left-${kind}»`); // a RED run's survivor never outlives the suite (its group: by the stamp only, B-a2fc)
    return out;
  };
  const [T, S, Rb] = await Promise.all([one('task'), one('service'), one('task', { backstopMs: 0, held: true })]);
  judgedUncut(ok, T.walkCut, '㉒ the task', !T.survived && T.ex.stop === 'SIGTERM' && T.ex.left && T.ex.left.n === 1 && T.ex.left.force === true && T.run.cause === 'interrupted' && T.snap.run.endWords === 'the job left 1 process running — it was stopped by force; to keep a daemon, run it as a service job' && journal(T.E, T.j, /it was stopped by force; to keep a daemon/),
    `a task: the deaf member is gone when its wrapper ends — exit.json left ${JSON.stringify(T.ex.left)}, «${T.snap.run.endWords}» (ef0012b5 and b8d2a3a0: it survived the stop for ever, no left, no forced)`, { survived: T.survived, left: T.ex.left, forced: T.ex.forced });
  judgedUncut(ok, S.walkCut, '㉒ the service', !S.survived && S.ex.left && S.ex.left.kept === true && S.ex.left.cleared > 0 && /^it left 1 process running — stopped at \d\d:\d\d$/.test(S.snap.run.endWords || '') && S.j.state === 'down',
    `a service: what it kept is its own, stopped WITH it — recorded the way an end records it (kept, by identity) and «${S.snap.run.endWords}» (ef0012b5: it survived, unsaid)`, { survived: S.survived, left: S.ex.left, end: S.snap.run.endWords });
  if (Rb.heldOut) ok(false, 'NOT FORMED — ㉒ RED (主开发 r13548): its wrapper held at its end for its whole 10 s and the engine\'s backstop never met it there — nothing of the red is judged', { held: Rb.held, heldOut: Rb.heldOut, left: Rb.ex.left, end: Rb.snap.run.endWords });
  else ok(!Rb.ex.left && /^stopped by force: it did not end on SIGTERM in 0\.3 s — its process group was killed$/.test(Rb.snap.run.endWords || ''),
    `RED (the engine's backstop at a placed early instant — the race the 442 runner met): the wrapper ended by the engine's group kill before its own end, no left in its exit record, the engine's words «${Rb.snap.run.endWords}»`, { left: Rb.ex.left, end: Rb.snap.run.endWords });
  stopEngine(T.E); stopEngine(S.E); stopEngine(Rb.E);
});

leg('§3 REAL ㉓ THE RECORD SAYS WHAT IT COULD NOT SEE — a process that left the job\'s group (setsid) on a pod\'s rung: a task\'s said, not stopped; a service keeps it and its stop stops it', async (ok) => {
  if (!realOf('prlimit') || !realOf('setsid')) { skip++; ok.say('  - SKIP the setsid leg: no prlimit or setsid here'); return; }
  // B-c865 (the .391 sighting: this pair red once, green on retry): the scene's main ended the moment it had STARTED its child, and
  // `setsid` runs in that child — on a loaded runner the main could end while the child was still IN the job's group, which the end
  // then rightly stops as a member (no escape to find, not alive at the end). The main now ends only once its child's session is
  // its own (/proc/<pid>/stat field 6 = its pid: setsid has happened — a fact, bounded at 5 s) and echoes that session; the leg
  // judges it. ESC_LATE is the stall IN the window (the child's setsid 0.4 s late): the old scene ends inside it, the new one after it
  // r8881 (the master run of 2.369.434, its second try red here — «left undefined», the child alive and in its own session): `setsid`
  // calls setsid() and THEN execs its command; the main ended between the two, inside the child's exec of `sleep`, where its environ
  // and cmdline read empty — the window the end's scan reads as «could not read» (said, never a row: no `left`). The fact is one step
  // further now: the child's session is its own AND its exec is done (its cmdline reads `sleep`), bounded as before at 5 s
  const SESSION_WAIT = 'c=$!; i=0; while { [ "$(cut -d" " -f6 /proc/$c/stat 2>/dev/null)" != "$c" ] || [ "$(head -c 6 /proc/$c/cmdline 2>/dev/null | tr "\\0" " ")" != "sleep " ]; } && [ $i -lt 500 ]; do sleep 0.01; i=$((i+1)); done; echo "left $c sid $(cut -d" " -f6 /proc/$c/stat 2>/dev/null)"';
  const SESSION_WAIT_OLD = 'c=$!; i=0; while [ "$(cut -d" " -f6 /proc/$c/stat 2>/dev/null)" != "$c" ] && [ $i -lt 500 ]; do sleep 0.01; i=$((i+1)); done; echo "left $c sid $(cut -d" " -f6 /proc/$c/stat 2>/dev/null)"';
  const ESC = ['sh', '-c', 'setsid sleep 30 >/dev/null 2>&1 </dev/null & ' + SESSION_WAIT];
  const ESC_LATE = ['sh', '-c', '(sleep 0.4; exec setsid sleep 30) >/dev/null 2>&1 </dev/null & ' + SESSION_WAIT];
  const ESC_LATE_OLD = ['sh', '-c', '(sleep 0.4; exec setsid sleep 30) >/dev/null 2>&1 </dev/null & echo "left $!"']; // the scene as it was, the stall placed in its window
  const sidOf = (j) => Number((/left \d+ sid (\d+)/.exec(fs.readFileSync(lastRun(j).log, 'utf8')) || [])[1] || 0);
  const one = async (kind, argv = ESC, tag = '', dir = scratch()) => {
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 } });
    const j = E.jobs.get(E.create({ kind, name: `escaped-${kind}${tag}`, cmd: { argv }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await settle(E, j);
    const pid = leftPids(j)[0], left = PI.identityOf(pid), sid = sidOf(j), ex = readJson(exitOf(j)) || {}, snap = E.snapshot(j), run = lastRun(j);
    const aliveAtEnd = alive(pid);
    let stopped = null;
    if (kind === 'service') { (await E.pressReady(j), E.stop(j)); await (E._clearing && E._clearing.get(lastRun(j))); stopped = !alive(pid) && journal(E, j, /stopped what its last run left running \(1 process\)/); } // round 11: the stop's clear, awaited — never a 1.5 s window
    endSeen(left, `the escapee of «escaped-${kind}${tag}»`); // (the suite's own: never outlives it)
    return { E, j, pid, sid, ex, snap, run, aliveAtEnd, stopped };
  };
  // r8881 THE OLD WAIT, PLACED: the child held between setsid() and its exec (it blocks opening a FIFO — no load, no signal), and a
  // wrapper copy whose scan reads THAT child (its pid file) as inside an exec until it IS `sleep 30` — the kernel's exec window, placed.
  // The old wait (the session only) ends inside it; this wait waits for the exec. The hold is given at once to this wait's child, and
  // to the old wait's only after its run's end
  const placedEsc = async (wait, old) => {
    const dir = scratch(), pf = path.join(dir, 'child.pid'), fifo = path.join(dir, 'hold.fifo'), child = path.join(dir, 'child.sh');
    if (spawnSync('mkfifo', [fifo]).status !== 0) return null;
    fs.writeFileSync(child, `echo $$ > ${pf}\nexec setsid sh -c 'read x < ${fifo}; exec sleep 30'\n`);
    fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), anchored(WRAPPER_SRC, WRAPPER_LOOK_AT, `  const look = (e, r, second) => {\n    const v = (() => { try { if (Number(fs.readFileSync(${JSON.stringify(pf)}, 'utf8')) !== Number(e)) return false; return !fs.readFileSync('/proc/' + e + '/cmdline', 'latin1').startsWith('sleep\\u000030\\u0000'); } catch { return false; } })() ? { unread: 'exec' } : envOf('/proc', e, r);`, 'r8881: the end scan reads the held child as inside an exec'));
    const give = () => until(() => { try { const fd = fs.openSync(fifo, fs.constants.O_WRONLY | fs.constants.O_NONBLOCK); fs.writeSync(fd, '\n'); fs.closeSync(fd); return true; } catch { return false; } }, 5000, 10);
    const given = old ? null : give();
    const r = await one('task', ['sh', '-c', `sh ${child} >/dev/null 2>&1 </dev/null & ${wait}`], old ? '-placed-old' : '-placed', dir);
    if (given) await given;   // the old wait's child is held to its run's end — `one` then ends it (its pid, the scene's own)
    const cpid = (() => { try { return Number(fs.readFileSync(pf, 'utf8')) || 0; } catch { return 0; } })(), cid = cpid ? PI.identityOf(cpid) : null;
    endSeen(cid, `the held child of ${old ? 'the old wait' : 'the wait'}`); // the suite's own child, by its identity
    return { ...r, cpid, scanWords: (fs.readFileSync(r.run.log, 'utf8').match(/\[job-wrapper\] stop: [^\n]*/g) || []).filter((l) => SCAN_WORD.test(l)) };
  };
  const [T, S, TL, TO, TP, OP] = await Promise.all([one('task'), one('service'), one('task', ESC_LATE, '-late'), one('task', ESC_LATE_OLD, '-late-old'), realOf('mkfifo') ? placedEsc(SESSION_WAIT, false) : null, realOf('mkfifo') ? placedEsc(SESSION_WAIT_OLD, true) : null]);
  const W = '1 process left its group — not stopped; run it as a service job';
  const taskGreen = (t) => !!(t.ex.left && t.ex.left.n === 0 && t.ex.left.escaped === 1 && t.aliveAtEnd && t.snap.run.endWords === W && (t.run.lastLine || '').endsWith(W) && journal(t.E, t.j, new RegExp(W)));
  ok(T.sid === T.pid && S.sid === S.pid, `B-c865: the scene's child had LEFT the job's group before its main ended — its session is its own (task: pid ${T.pid}, session ${T.sid}; service: pid ${S.pid}, session ${S.sid})`, { T: [T.pid, T.sid], S: [S.pid, S.sid] });
  ok(taskGreen(T),
    `a task: what left its group is found by the job's mark in its environ and SAID — «${T.snap.run.endWords}», left ${JSON.stringify(T.ex.left)}, alive at the end ${T.aliveAtEnd} (ef0012b5: nothing — the record could not see it and said nothing)`, { left: T.ex.left, end: T.snap.run.endWords });
  ok(S.ex.left && S.ex.left.kept === true && S.ex.left.escaped === 1 && S.ex.left.pids && S.ex.left.pids.some((p) => p[0] === S.pid) && S.stopped,
    `a service keeps it with the rest (by identity — «${S.snap.run && S.snap.run.endWords}», left ${JSON.stringify(S.ex.left)}) and its stop stops it, said ${S.stopped} (ef0012b5: never kept, its stop never reached it)`, { left: S.ex.left, stopped: S.stopped });
  // B-c865: THE STALL IN THE WINDOW — the child's setsid 0.4 s late. The scene that waits for the session is green with it; the scene as
  // it was (its main ends at once) ends INSIDE the window: its child is still a member, stopped with the group — the .391 red, by a
  // stall, never by load
  ok(TL.sid === TL.pid && taskGreen(TL), `B-c865: with the child's setsid 0.4 s late, the scene that waits for the session is still judged right — session ${TL.sid} of pid ${TL.pid}, left ${JSON.stringify(TL.ex.left)}, alive at the end ${TL.aliveAtEnd}`, { left: TL.ex.left, sid: TL.sid });
  ok(!taskGreen(TO) && TO.ex.left && TO.ex.left.escaped !== 1, `CONTROL (B-c865): the scene as it was, the same 0.4 s late setsid — its main ended while the child was still in the group: left ${JSON.stringify(TO.ex.left)}, alive at the end ${TO.aliveAtEnd} (the runner's red, reproduced by a stall)`, { left: TO.ex.left, alive: TO.aliveAtEnd });
  // THE OLD WAIT, PLACED (r8881): the plant in force is read in the product's own words (the end's scan could not read 1 process) — else a
  // NAMED SKIP; the old wait's run then keeps no `left` (the master run's second try, at will) and this wait's is judged right
  if (!TP || !OP) { skip++; ok.say('  - SKIP the placed exec window (r8881): no mkfifo here'); }
  else if (!OP.scanWords.some((l) => /could not read \d+ process/.test(l))) { skip++; ok.say(`  - SKIP the placed exec window (r8881): the plant was not in force — its scan said no «could not read 1 process» (${JSON.stringify(OP.scanWords).slice(0, 200)})`); }
  else {
    ok(OP.sid === OP.cpid && !OP.ex.left && !taskGreen(OP), `PLACED (r8881): the OLD wait (the session only), the child held inside its exec window — its main ended there: the end's scan said «${OP.scanWords[0].slice(0, 80)}» and kept no row — left ${JSON.stringify(OP.ex.left)} (the master run's second try, at will)`, { left: OP.ex.left, sid: OP.sid, child: OP.cpid });
    ok(TP.sid === TP.cpid && taskGreen(TP), `…and THIS wait, in the same placed window, waits for the exec: «${TP.snap.run.endWords}», left ${JSON.stringify(TP.ex.left)}`, { left: TP.ex.left, sid: TP.sid, child: TP.cpid });
  }
  stopEngine(T.E); stopEngine(S.E); stopEngine(TL.E); stopEngine(TO.E); if (TP) stopEngine(TP.E); if (OP) stopEngine(OP.E);
});

leg('§3 REAL ㉔ THE CLEAR SCANS THE GROUP AT CLEAR TIME — a kept process that forks after its run\'s record: its stop stops the child too (a pod\'s rung)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the fork-after-record leg: no prlimit here'); return; }
  const dir = scratch(), late = path.join(dir, 'late.pid');
  const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 } });
  const FORK = ['sh', '-c', `(sleep 0.3; sleep 30 & echo $! > ${late}; wait) >/dev/null 2>&1 </dev/null & echo "left $!"`];
  const j = E.jobs.get(E.create({ kind: 'service', name: 'forks-later', cmd: { argv: FORK }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
  await settle(E, j);
  const parent = leftPids(j)[0], parentId = PI.identityOf(parent), ex = readJson(exitOf(j)) || {};
  await until(() => fs.existsSync(late) && Number(fs.readFileSync(late, 'utf8')) > 1, 30000, 10); // a hang guard, never a verdict
  const child = Number(fs.readFileSync(late, 'utf8')), childId = PI.identityOf(child);
  const recordedChild = ((ex.left && ex.left.pids) || []).some((p) => p[0] === child);
  (await E.pressReady(j), E.stop(j));
  await (E._clearing && E._clearing.get(lastRun(j))); // round 11: the stop's clear, awaited — never a 1.5 s window
  const gone = !alive(parent) && !alive(child) && journal(E, j, /stopped what its last run left running/);
  for (const id of [parentId, childId]) endSeen(id, 'a process of «forks-later»');
  ok(!recordedChild && gone && journal(E, j, /stopped what its last run left running \(\d+ process(es)?\)/), `the child forked after the record (pid ${child}, not in its rows) is stopped with its parent — the group is read again at clear time (ef0012b5: the recorded list alone — the child ran on, unsaid)`, { recordedChild, gone, child: alive(child) });
  stopEngine(E);
});

leg('§3 REAL ㉕ THE KEEPER IS KNOWN BY ITS PID — a child of the job\'s carrying the gate\'s exact command line is what the job left, never the keeper (< 253: a fake 252 over the real manager)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the keeper-identity leg: ${NO_RUNG}`); return; }
  const dir = scratch(), ctl = realOf('systemctl'), run0 = realOf('systemd-run');
  fake(dir, 'systemctl', FAKE_CTL_252(ctl));
  fake(dir, 'systemd-run', `${REFUSE_OOMPOLICY}\nexec ${run0} -p OOMPolicy=continue "$@"`);
  const E = engineIn(dir)({ memorySample: { stopMs: 150 } });
  // an impostor: `sh -c <the gate's keeper text> sh`, its fd 3 a fifo it holds both ends of — it waits in `read` for ever
  const IMP = ['sh', '-c', 'f=$(mktemp -u); mkfifo "$f"; sh -c "$1" sh 3<>"$f" & echo "left $!"; sleep 0.1; rm -f "$f"', 'sh', GATE_KEEP_SRC];
  const j = E.jobs.get(E.create({ kind: 'task', name: 'impostor', cmd: { argv: IMP }, memoryMb: 256, owner }, caller).job.id);
  await settle(E, j);
  const ex = readJson(exitOf(j)) || {}, run = lastRun(j), b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, imp = leftPids(j)[0], impId = PI.identityOf(imp);
  ok(b.by === 'cgroup' && /systemd 252/.test(b.why || '') && GATE_KEEP_SRC && ex.left && ex.left.n === 1 && !ex.forced && !alive(imp) && ex.scopeEmpty === true && (run.lastLine || '').endsWith('the job left 1 process running — it was stopped; to keep a daemon, run it as a service job'),
    `the impostor is what the job LEFT — stopped by its SIGTERM and said; no «after the stop» for an end with no stop (ef0012b5: taken for the keeper by its command line, then «${'1 process was still in its scope 0.15 s after the stop — its scope was killed'}»)`, { left: ex.left, forced: ex.forced, lastLine: run.lastLine });
  endSeen(impId, 'the impostor');
  killScopeOf(b.unit);
  stopEngine(E);
});

leg('§3 REAL ㉖ A RECORD PAST ITS BOUND SAYS SO — a service that leaves 70 processes on a pod\'s rung: «64 of 70 recorded», and its stop stops all 70', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the 70-process leg: no prlimit here'); return; }
  const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 150 } });
  const MANY = ['sh', '-c', 'i=0; while [ $i -lt 70 ]; do sleep 30 >/dev/null 2>&1 </dev/null & i=$((i+1)); done; echo ready'];
  const j = E.jobs.get(E.create({ kind: 'service', name: 'seventy', cmd: { argv: MANY }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
  await settle(E, j);
  const ex = readJson(exitOf(j)) || {}, pg = (await E.pressReady(j), E._readStamp(j)).pid, snap = E.snapshot(j);
  const inGroup = () => fs.readdirSync('/proc').filter((e) => /^\d+$/.test(e)).filter((e) => { try { const s = fs.readFileSync(`/proc/${e}/stat`, 'utf8'); const r = s.slice(s.lastIndexOf(')') + 2).split(' '); return Number(r[2]) === pg && r[0] !== 'Z'; } catch { return false; } });
  const kept = inGroup(), keptIds = kept.map((p) => PI.identityOf(p)), before = kept.length;   // each by its identity while the group is theirs
  (await E.pressReady(j), E.stop(j));
  await (E._clearing && E._clearing.get(lastRun(j))); // round 11: the stop's clear, awaited — never a 2 s window
  const n = inGroup().length, gone = !n && journal(E, j, /stopped what its last run left running/), walkCut = cutIn(jobWords(E, j), runLogOf(j));   // r13501 (2)
  for (const id of keptIds) endSeen(id, 'a sleeper of «seventy»');
  ok(ex.left && ex.left.n === 70 && ex.left.pids.length === 64 && ex.left.recorded === 64 && /\(64 of 70 recorded\)$/.test(snap.run.endWords || ''), `the record names 64 of the 70 it left, and says so — «${snap.run.endWords}» (ef0012b5: «it left 70 processes running — kept…», 64 named, the rest unsaid)`, ex.left && { n: ex.left.n, pids: ex.left.pids.length, recorded: ex.left.recorded });
  judgedUncut(ok, walkCut, '㉖ the seventy', before === 70 && gone && journal(E, j, /stopped what its last run left running \(70 processes\)/), `its stop stops all ${before} (the group read at clear time): ${n} left (ef0012b5: 6 survived)`, { before, after: n });
  stopEngine(E);
});

leg('§3 REAL ㉗ A REAP THAT DID NOT FINISH IS ALWAYS RETRIED — the boot meets a busy threadpool (this scope\'s read AND kill held past their bound): a later tick reaps a real scope, said', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the boot-reap leg: ${NO_RUNG}`); return; }
  const dir = scratch(), unit = `${PREFIX}-boot-${process.pid}`;
  const old = spawn(realOf('systemd-run'), ['--user', '--scope', '--quiet', `--unit=${unit}`, '--', 'sleep', '60'], { detached: true, stdio: 'ignore' });
  old.unref();
  await until(() => scopeProcs(`${unit}.scope`).length === 1, 3000, 10);
  const cg = String(spawnSync(CTL, ['--user', 'show', '-p', 'ControlGroup', '--value', `${unit}.scope`], { encoding: 'utf8', timeout: 3000 }).stdout || '').trim();
  const startedAt = Date.now() - 60000;
  const job = deadRun(dir, { id: 'jb-bootrp01', name: 'boot-reaped', kind: 'task', cmd: { argv: ['sleep', '30'] }, state: 'up', memoryMb: 256, owner, access: { view: 'group', control: 'session' }, runs: [{ startedAt, trigger: 'manual' }], createdAt: startedAt },
    { by: 'cgroup', mb: 256, askedMb: 256, confirmed: true, maxBytes: 256 * MiB, unit: `${unit}.scope`, cgroup: cg }, { code: 0, signal: null, endedAt: Date.now() - 30000 });
  fs.writeFileSync(path.join(dir, 'jobs.json'), JSON.stringify([job]));
  const rr = fs.promises.readFile, rw = fs.promises.writeFile;
  let held = true, release = null;
  const gate = new Promise((r) => { release = r; }); // this scope's reads and writes wait here until the threadpool is free again
  fs.promises.readFile = function (p, ...a) { return String(p).includes(unit) && held ? gate.then(() => rr.call(fs.promises, p, ...a)) : rr.call(fs.promises, p, ...a); };
  fs.promises.writeFile = function (p, ...a) { return String(p).includes(unit) && held ? gate.then(() => rw.call(fs.promises, p, ...a)) : rw.call(fs.promises, p, ...a); };
  let atBoot = null, procsAt = [];
  try {
    const E = new JobManager({ dataDir: dir, broadcast: () => { }, notifyUser: (n) => said.push({ ...n, text: String(n.words.key).replace(/\{(\w+)\}/g, (m, k) => (n.words.params && n.words.params[k] !== undefined ? String(n.words.params[k]) : m)), i18n: { text: n.words } }), log: (...a) => logs.push(a.join(' ')), memoryUnitPrefix: PREFIX, memoryLimitDir: NO_LIMIT, reapReadMs: 50 });
    E.init(); for (const t of E._timers) clearInterval(t); E._timers = []; engines.push(E);
    const j = E.jobs.get(job.id);
    await until(() => E._reapLater.size === 1, 2000, 5); // its read and its kill past their bound (0.05 s each): enqueued
    atBoot = { pending: E._reapLater.size, state: j.state, procs: procsOfCg(cg).length };
    held = false; release(); // the threadpool is free again — the held read answers; 主开发 r9134: an unread list wrote no kill at the boot, a later tick kills on what it lists, said
    for (let i = 0; i < 3; i++) { await E._sweep(); await sleep(100); } // later ticks
    procsAt = procsOfCg(cg);
    ok(atBoot.pending === 1 && atBoot.state === 'done' && !procsAt.length && /^stopped by force: its wrapper was gone and its scope (still held 1 process|did not answer a read in 0\.05 s) — its scope was killed$/.test(j.runs[0].forced || '') && journal(E, j, /its scope was killed/),
      `the boot judged it (${atBoot.state}) and its reap, past the bound, ENQUEUED ITSELF (${atBoot.pending}); a later tick reaped the real scope: [${procsAt.join(' ')}] — «${j.runs[0].forced || 'nothing'}» (ef0012b5: dropped — the scope kept its process after three ticks, nothing said; b8d2a3a0 waited for the read)`, { atBoot, after: procsAt, forced: j.runs[0].forced });
    stopEngine(E);
  } finally {
    fs.promises.readFile = rr; fs.promises.writeFile = rw;
    killScopeOf(`${unit}.scope`);
  }
});

// 主开发 r12415 / r12417 (the scope rung's first run, d02f4d509-20261215060853-box: these two legs red, never run in a gate before): THE
// UNREAD SCOPE's ROAD SINCE r9134 / r9178 — the release's own: an ENDED run's scope whose list stays unread is killed BLIND only once
// UNREAD_KILL_MS (60 s) is past its first unread pass; the clear's force on it writes NO kill — said «not stopped by force», HANDED to the
// reap, whose pass past the bound kills it and settles the clear's record. The legs expected the October law (a blind kill at once) and
// waited 20 s. They now run that road at the product's own small-bound seam (unreadKillMs), each beside a copy whose bound never comes
const UNREAD_NEVER = (() => { const src = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8'); return mutantCopies('scope-unread', REPO).load('src/jobs.js', anchored(src, 'if (!ended || unreadMs < (this.d.unreadKillMs ?? UNREAD_KILL_MS)) {', 'if (true) {   /* RED: the unread bound never comes */', 'r12417 red: the unread bound never comes'), 'unread-never').JobManager; })();
leg('§3 REAL ㉘ A KEPT SCOPE\'S STOP UNDER A READ PAST ITS BOUND — SIGTERM blind to what the run recorded, the grace, then the force: an unread list writes no kill at once (r9134 / r9178) — handed to the reap, killed blind past its bound, the record settled; the words say which (choice 4: a service\'s kept processes get their grace)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the blind-SIGTERM leg: ${NO_RUNG}`); return; }
  const UNREAD_MS = 1500;   // the bound, from the force's own first unread read (past the 0.3 s grace): the clear's force meets it unpassed
  const OWED = /what its last run left running \(\d+ process(?:es)?\) was not stopped by force — its list .*: its scope is not killed now; it is read again/;
  const BLIND = /^stopped by force: its wrapper was gone and its scope .* — its list could not be read for \d+ s: its scope was killed all the same/;
  const scene = async (JM, waitMs) => {
    const dir = scratch(), flag = path.join(dir, 'got-term');
    const E = engineIn(dir, JM)({ memorySample: { stopMs: 300 }, unreadKillMs: UNREAD_MS });
    // the kept process HEARS the SIGTERM (its mark) and stands on: its scope still holds it when the bound is past (a scope that emptied is
    // removed by its manager, and its kill then meets no scope — a different road, the reap's «gone»)
    const KEPT = ['sh', '-c', `(trap 'echo term > ${flag}' TERM; while :; do sleep 0.2; done) >/dev/null 2>&1 </dev/null & echo "left $!"`];
    const j = E.jobs.get(E.create({ kind: 'service', name: 'kept-db', cmd: { argv: KEPT }, restart: 'never', memoryMb: 256, owner }, caller).job.id);
    await settle(E, j);
    const ex = readJson(exitOf(j)) || {}, b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, oldDir = path.join('/sys/fs/cgroup', b.cgroup || '/nowhere'), pid = leftPids(j)[0], kept = PI.identityOf(pid);
    const real = E._scopeProcs.bind(E);
    E._scopeProcs = (sc) => (sc.dir === oldDir ? Promise.resolve(null) : real(sc)); // this scope's read: past its bound, every time
    (await E.pressReady(j), E.stop(j));
    // the clear's own line first (its force wrote no kill); then the tick's reap passes, each the sweep's own, until the bound is past
    const t0 = Date.now(), wordsOf = (re) => (E.events.filter((e) => e.jobId === j.id && re.test(e.what || ''))[0] || {}).what || '';
    let owed = '', blindWords = '';
    while (Date.now() - t0 < waitMs) {
      owed = owed || wordsOf(OWED);
      if (owed) { await E._sweep(); blindWords = wordsOf(BLIND); if (blindWords) break; }
      await sleep(150);
    }
    const l = lastRun(j).left || {};
    const out = { term: fs.existsSync(flag), owed, blind: blindWords, cleared: !!l.cleared, left: ex.left, keptGone: !alive(pid) };
    E._scopeProcs = real;
    endSeen(kept, 'the kept process of «kept-db»');
    killScopeOf(b.unit);
    const walkCut = cutIn(jobWords(E, j), runLogOf(j), ex.left);   // r13501 (2)
    stopEngine(E);
    return { ex, pid, out, walkCut };
  };
  const s = await scene(JobManager, UNREAD_MS + 8000);
  judgedUncut(ok, s.walkCut, '㉘ the kept scope', s.ex.left && s.ex.left.kept === true && Array.isArray(s.ex.left.pids) && s.ex.left.pids.some((p) => p[0] === s.pid) && s.out.term && !!s.out.owed && !!s.out.blind && s.out.cleared && s.out.keptGone,
    `the kept process got its SIGTERM blind (its scope never answered a read) and stood on; the clear's force wrote no kill and said so — «${s.out.owed}»; the reap past the bound killed the scope blind — «${s.out.blind}» — and settled the record (ef0012b5: no SIGTERM, killed at once; the October law: killed blind at the force)`, s.out);
  const red = await scene(UNREAD_NEVER, UNREAD_MS + 3000);
  judgedUncut(ok, red.walkCut, '㉘ RED', !!red.out.owed && !red.out.blind && !red.out.cleared, '㉘ RED: a copy whose unread bound never comes — the clear says «not stopped by force» and the reap never kills: no blind kill said, the record not settled (the leg reads it)', red.out);
});

leg('§3 REAL ㉙ EVERY START OF A SERVICE WAITS FOR WHAT IS PENDING — the owner\'s start after a dead wrapper\'s reap was deferred never starts beside its old scope (an unread old scope: killed blind inside the start\'s wait once its bound is past, r9134)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the manual-start leg: ${NO_RUNG}`); return; }
  const UNREAD_MS = 100;   // under the start's wait (the grace, 0.3 s), from the old scope's first unread pass
  const scene = async (JM) => {
    const E = engineIn(scratch(), JM)({ memorySample: { stopMs: 300 }, unreadKillMs: UNREAD_MS });
    const j = E.jobs.get(E.create({ kind: 'service', name: 'svc', cmd: { argv: ['sleep', '60'] }, restart: 'never', memoryMb: 256, owner }, caller).job.id);
    await running(E, j);
    const b1 = readJson(path.join(ctlOf(j), 'bound.json')) || {}, oldDir = path.join('/sys/fs/cgroup', b1.cgroup || '/nowhere');
    const real = E._scopeProcs.bind(E);
    E._scopeProcs = (sc) => (sc.dir === oldDir ? Promise.resolve(null) : real(sc)); // the old scope's read: past its bound
    const st = (await E.pressReady(j), E._readStamp(j)); endKnown(st, 'the wrapper of «svc», alone'); // the wrapper alone dies; its job stays in its scope
    await fact(() => !E._verifyAlive(st), '(the old scope\'s read past its bound) the wrapper killed alone');
    await E._sweep();
    let atSpawn = null;
    const sp = E._spawn.bind(E);
    E._spawn = (job, trig) => { if (atSpawn === null) atSpawn = procsOfCg(b1.cgroup); return sp(job, trig); };
    const r = (await E.pressReady(j), E.start(j));
    const sync = atSpawn !== null;
    await fact(() => atSpawn !== null, '(the old scope\'s read past its bound) the new spawn');
    E._spawn = sp; E._scopeProcs = real;
    const b2 = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    await running(E, j);
    (await E.pressReady(j), E.stop(j)); await ended(E, j); await E._sweep();
    for (const u of [b1.unit, b2.unit]) killScopeOf(u);
    stopEngine(E);
    return { answer: r, sync, atSpawn };
  };
  const s = await scene(JobManager);
  ok(s.answer.ok && !s.sync && Array.isArray(s.atSpawn) && !s.atSpawn.length, `the start waited for the old scope (its read never answered — killed blind inside the start's wait once its bound was past, its own run's): [${(s.atSpawn || []).join(' ')}] at the new spawn (ef0012b5: spawned at once, beside it — both scopes held a sleep)`, s);
  const red = await scene(UNREAD_NEVER);
  ok(Array.isArray(red.atSpawn) && red.atSpawn.length > 0, `㉙ RED: a copy whose unread bound never comes — its start runs past the grace BESIDE the old scope: [${(red.atSpawn || []).join(' ')}] at the new spawn (the leg reads it)`, red);
});

// ── ROUND 7 ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
leg('§3 REAL ㉟ A STOP\'S INTENT IS WRITTEN BEFORE ITS SIGNAL — a pod\'s service whose job ends on its SIGTERM before the wrapper\'s own handler runs (the job\'s signal first, the wrapper\'s 0.1 s later): what it left is still stopped with it and said (336761e5: kept, no `cleared` — ㉒ in 1 pair of 12)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the stop-intent leg: no prlimit here'); return; }
  const DEAF = ['sh', '-c', '(trap "" TERM; exec sleep 30) >/dev/null 2>&1 & echo "left $!"; echo ready; exec sleep 30'];
  const E = engineIn(scratch())({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 300 } });
  const j = E.jobs.get(E.create({ kind: 'service', name: 'intent', cmd: { argv: DEAF }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
  await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 5 of 10)');
  const pid = leftPids(j)[0], left = PI.identityOf(pid), st = (await E.pressReady(j), E._readStamp(j));
  const main = PI.identityOf(fs.readFileSync(`/proc/${st.pid}/task/${st.pid}/children`, 'utf8').trim().split(/\s+/)[0]);
  // THE RACE, made certain: the engine's SIGTERM reaches the job first, the wrapper's group 0.1 s later — the wrapper handles its
  // child's end before its own handler runs (the order a busy box gives at random)
  const kg = E._killGroup.bind(E);
  E._killGroup = (jj, sig, ...args) => { if (jj !== j || sig !== 'SIGTERM') return kg(jj, sig, ...args); endKnown(main, 'the main of «intent»', 'SIGTERM'); setTimeout(() => kg(jj, sig, ...args), 100); return true; };   // B-6eab: every argument passed on (the train's word, the act's options with its onDone)
  (await E.pressReady(j), E.stop(j));
  await ended(E, j);
  const survived = alive(pid), ex = readJson(exitOf(j)) || {};
  await E._sweep();
  const snap = E.snapshot(j);
  ok(!survived && ex.stop === 'SIGTERM' && ex.left && ex.left.kept === true && ex.left.cleared > 0 && /^it left 1 process running — stopped at \d\d:\d\d$/.test(snap.run.endWords || '') && j.state === 'down',
    `the wrapper knew the stop from its intent: what the service left is stopped WITH it at the grace — exit.json left ${JSON.stringify(ex.left && { ...ex.left, pids: undefined })}, «${snap.run.endWords}» (336761e5: kept, no cleared — «kept» until the engine's own clear a tick and a grace later)`, { survived, stop: ex.stop, left: ex.left, end: snap.run.endWords });
  endRun(st, null, '㉟ the pod service intent', ok.say); endSeen(left, 'the kept process of «intent»');
  stopEngine(E);
});

leg('§3 REAL ㊱ A STOP HAS ONE CLOCK — a pod\'s service whose main is deaf to the stop and whose setsid process forks again on its SIGTERM, at the PRODUCTION ratio (the wrapper\'s grace IS the engine\'s, its kill step a second later — no override; 0.1 s, 0.4 s, 2 s and 10 s at once): the setsid process hears the stop with the main, what it forks after gets only what is LEFT of the grace, and what was KILLED that no SIGTERM reached is said — of what it LEFT, never more than it left (round 11: 1 of the 3 — the child the drain SIGTERMed heard the stop; the one forked on that SIGTERM never heard one) — and the wrapper ends — exit.json written, all of it dead — before the engine\'s kill step (e7147b71: a fresh grace at the drain ran to twice the grace, the engine killed the wrapper mid-drain — no exit.json, the escapee alive for ever; 336761e5: SIGTERM and SIGKILL back to back; 63a311ad0: «short» judged by a clock — 10 % of the grace — over every SIGTERM of the run: the escapee our scan reached 30–60 ms into a 0.1 s or 0.4 s grace and its first child, ended before the drain, counted — «short 4» of n 3, the cut of 2.369.364; be5813c43: 2 — the drain\'s SIGTERM not counted as heard)', async (ok) => {
  if (!realOf('prlimit') || !realOf('setsid')) { skip++; ok.say('  - SKIP the one-clock leg: no prlimit or setsid here'); return; }
  const one = async (grace) => {
    const dir = scratch(), termF = path.join(dir, 'esc.term'), pidF = path.join(dir, 'esc.pid');
    // the escapee starts BEFORE the main ignores TERM (a signal ignored on entry cannot be trapped); it notes its first SIGTERM and forks on; its number stands once it can hear.
    // THE NOTE IS ITS SHELL's OWN WRITE (r7920's form, ㊶ above): a builtin redirection, the file's own time the SIGTERM's — a `date` child
    // (the form before) is a process the drain can reach: the read of 0a48e5f6c (its first try) met it still running at every close, its
    // note never written (termIn read as minus the leg's own clock at four graces at once)
    const ESC = `setsid sh -c 'trap "[ -e ${termF} ] || : > ${termF}" TERM; echo $$ > ${pidF}; while :; do sleep 30 & wait $!; done' >/dev/null 2>&1 </dev/null &`;
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: grace } }); // ONE grace: the wrapper's and the engine's
    const j = E.jobs.get(E.create({ kind: 'service', name: `deaf-main-${grace}`, cmd: { argv: ['sh', '-c', `${ESC} trap "" TERM; echo ready; exec sleep 60`] }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j) && pidIn(pidF) > 1, 'the job\'s «ready» and the escapee\'s own number before the leg acts (wait 6 of 10)');
    const esc = pidIn(pidF), escId = PI.identityOf(esc), st = (await E.pressReady(j), E._readStamp(j)), step = E._killStepMs();   // row B-1ec1 slice A (主开发 r14247): from this scene on, a stamp read and a press AS THE DOORS MAKE THEM — the run's two records awaited first (pressReady), never «not read yet»
    // round 11: THE ORDER, BY EVENTS — the engine's kill step (its SIGKILL to the wrapper's group) reaching the wrapper ALIVE
    // before its exit record exists (e7147b71's red: killed mid-drain) — never the leg's poll of when it SAW the record (under
    // load a poll lags: 1198 ms seen against a 1.1 s step, the record already whole)
    let cut = null;
    const kg = E._killGroup.bind(E);
    E._killGroup = (jj, sig, ...args) => { if (jj === j && sig === 'SIGKILL' && !cut) cut = { alive: alive(st.pid), exit: fs.existsSync(exitOf(j)) }; return kg(jj, sig, ...args); };   // B-6eab: every argument passed on (the train's word, the act's options with its onDone)
    const t0 = Date.now();
    (await E.pressReady(j), E.stop(j));
    let deadAt = 0, exitAt = 0, goneAt = 0;
    while (Date.now() - t0 < grace + 3000) { // the sweep ticks (the engine's ladder) — until the wrapper is gone and the kill step passed
      await sleep(Math.min(250, grace / 4));
      if (!deadAt && !alive(esc)) deadAt = Date.now();
      if (!exitAt && fs.existsSync(exitOf(j))) exitAt = Date.now();
      if (!goneAt && !alive(st.pid)) goneAt = Date.now();
      await E._sweep();
      if (goneAt && Date.now() - t0 > step + 300) break;
    }
    const terms = (() => { try { return [Math.round(fs.statSync(termF).mtimeMs)]; } catch { return []; } })();   // the note's own write time: the escapee's first SIGTERM
    const ex = readJson(exitOf(j)) || {}, snap = E.snapshot(j), escAlive = alive(esc);
    endSeen(escId, `the escapee of «deaf-main-${grace}»`); endRun(st, null, `the pod service deaf-main-${grace}`, ok.say);
    stopEngine(E);
    return { grace, step, cutByEngine: !!(cut && cut.alive && !cut.exit), termIn: terms.length ? terms[0] - t0 : -1, deadIn: deadAt ? deadAt - t0 : -1, exitIn: exitAt ? exitAt - t0 : -1, goneIn: goneAt ? goneAt - t0 : -1, escAlive, stopBy: ex.stopBy || null, left: ex.left ? { ...ex.left, pids: undefined } : null, end: (snap.run && snap.run.endWords) || '' };
  };
  for (const r of await Promise.all([100, 400, 2000, 10000].map(one))) {
    ok(r.exitIn > 0 && r.goneIn > 0 && !r.cutByEngine && !r.escAlive && r.termIn >= 0 && r.deadIn >= r.grace * 0.9 && r.stopBy === 'engine' && !!r.left && r.left.cleared > 0 && r.left.escaped >= 1 && (r.left.short || 0) >= 0 && (r.left.short || 0) <= r.left.n && new RegExp(`it left ${r.left.n} processes running — stopped at \\d\\d:\\d\\d${r.left.short ? ` \\(${r.left.short} process${r.left.short === 1 ? '' : 'es'} got less than the full grace\\)` : ''}${r.left.spared ? ` \\(${r.left.spared} left to finish within the grace${r.left.sparedEnded ? `; ${r.left.sparedEnded} ended at the grace's close` : ''}\\)` : ''}$`).test(r.end),   // B-e212: what the escapee forked on its SIGTERM is spared — said, never «short»
      `grace ${r.grace / 1000} s, the engine's kill step at ${r.step / 1000} s: the escapee's SIGTERM ${r.termIn} ms after the stop (with the main), its end ${r.deadIn} ms; exit.json seen at ${r.exitIn} ms, the wrapper gone (seen) at ${r.goneIn} ms — the engine's kill step never reached it alive before its record (by order: ${r.cutByEngine ? 'CUT' : 'never cut'}); all of it stopped and said — ${r.left ? `short ${r.left.short || 0} of n ${r.left.n}` : 'no record'} (round 12: 0 ≤ short ≤ n, the words naming that count — the count itself is a fork race: the escapee's sh forks its next sleep, or not, between the drain's SIGTERM and its SIGKILL); «${r.end}» (e7147b71 at 2 s and 10 s: no exit.json, the escapee alive at the end; 63a311ad0: «short 4» of n 3 — at 0.1 s always, at 0.4 s once the scan passes 40 ms)`, r);
    ratioRow(ok, `㊱ at ${r.grace / 1000} s: the escapee's SIGTERM < 300 ms after the stop`, r.termIn >= 0 && r.termIn < 300, `grace ${r.grace / 1000} s: the escapee heard the stop WITH the main — its SIGTERM ${r.termIn} ms after it (< 300 ms: a wall-clock ratio)`, r);
  }
});

leg('§3 REAL ㊾ A STOP HEARD IS A STOP HEARD — what got less than the full grace is what was KILLED that NO step reached with SIGTERM (the stop step\'s or the drain\'s — one table, keyed pid:start): a pod\'s task and service whose main, on the stop, starts a helper once the stop step is over and ends — the drain SIGTERMs the helper, it ends at once — say none, at the production 10 s grace; a pod\'s service whose helper, deaf to the stop, starts an escapee during the drain — killed at the grace, never a SIGTERM — says 1 (be5813c43: the drain\'s SIGTERM not counted as heard — «1 process got less than the full grace» on a stop that cut nothing, 9.5 s of its grace left)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the stop-heard leg: no prlimit here'); return; }
  const js = (dir, name, body) => { const f = path.join(dir, name); fs.writeFileSync(f, body); return f; };
  const ours = (pid, dir) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'latin1').includes(dir); } catch { return false; } };
  const termsIn = (f, t0) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => Number(l) - t0); } catch { return []; } };
  const one = async (how) => { // late-task / late-service: the drain's SIGTERM ends the helper at once; deaf: an escapee started during the drain; late-killed: the helper first SIGTERMed once the grace is up
    const dir = scratch(), grace = 10000, kind = how === 'late-task' || how === 'late-killed' ? 'task' : 'service', go = path.join(dir, 'go'); // the production grace
    const hPid = path.join(dir, 'helper.pid'), hTerm = path.join(dir, 'helper.term'), xPid = path.join(dir, 'esc.pid'), xTerm = path.join(dir, 'esc.term');
    // each notes every SIGTERM it hears (ms). The escapee: its own session (outside the group, the job's mark in its environ), never
    // ends on one. The helper: the late one ends on it; the deaf one starts the escapee HALF the grace after it, while the drain
    // waits on it — seconds past the drain's own scans, seconds before its kill (0.6 s: under load the drain's first scan ran at
    // 0.7 s and found it — SIGTERMed, rightly not counted)
    const X = js(dir, 'esc.js', `const fs=require('fs');process.on('SIGTERM',()=>fs.appendFileSync(${JSON.stringify(xTerm)},Date.now()+'\\n'));fs.writeFileSync(${JSON.stringify(xPid)},String(process.pid));setInterval(()=>{},1e5);`);
    const H = js(dir, 'helper.js', `const fs=require('fs');process.on('SIGTERM',()=>{fs.appendFileSync(${JSON.stringify(hTerm)},Date.now()+'\\n');${how === 'deaf' ? `setTimeout(()=>require('child_process').spawn(process.execPath,[${JSON.stringify(X)}],{detached:true,stdio:'ignore'}).unref(),${grace / 2})` : how === 'late-killed' ? '' : 'process.exit(0)'}});fs.writeFileSync(${JSON.stringify(hPid)},String(process.pid));setInterval(()=>{},1e5);`);
    // late: the main's TERM trap starts the helper once the stop step is OVER (the leg's go, given at the wrapper's own «stop:»
    // line — written after its group scan: never a 0.3 s guess), waits for its handler (the pid file) and ends — what it left is
    // first seen at the drain; deaf: the helper runs from the start, the main ends on the stop
    // round 12, late-killed: a node main DEAF to the stop starts the helper once the stop step is over (the same go) and runs on —
    // the wrapper kills it at the grace; the helper (it notes its SIGTERM, never ends on one) is first SIGTERMed by the drain with
    // the grace UP and killed in that same pass — no grace between (never a sleep child: one that dies on the SIGTERM before its
    // SIGKILL, or not, would make the count a race)
    const M = how === 'late-killed' ? js(dir, 'main.js', `const fs=require('fs');let once=false;process.on('SIGTERM',()=>{if(once)return;once=true;const g=setInterval(()=>{if(!fs.existsSync(${JSON.stringify(go)}))return;clearInterval(g);require('child_process').spawn(process.execPath,[${JSON.stringify(H)}],{stdio:'ignore'})},20)});console.log('ready');setInterval(()=>{},1e5);`) : '';
    const argv = how === 'late-killed' ? [NODE, M] : how === 'deaf' ? ['sh', '-c', `${NODE} ${H} & echo ready; exec sleep 60`]
      : ['sh', '-c', `trap 'while [ ! -e ${go} ]; do sleep 0.02; done; ${NODE} ${H} & while [ ! -s ${hPid} ]; do sleep 0.02; done; exit 0' TERM; echo ready; sleep 60 & wait $!`];
    // 主开发 r12408 / r12425 (ix): THE SCENE's ROAD IS FORMED — the engine's road (its intent ON DISK before its signal), never the disk's
    // speed: the intent's bound 30 s (the hosted red's runner missed the 2 s bound and the helper heard the stop twice; the bound's own road,
    // the stop's word, is test-stop-rung §15's)
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: grace }, stopIntentMs: 30000 }); // ONE grace: the wrapper's and the engine's
    const j = E.jobs.get(E.create({ kind, name: `heard-${how}`, cmd: { argv }, memoryMb: 1024, ...(kind === 'service' ? { restart: 'never' } : {}), owner }, caller).job.id);
    await fact(() => ready(j) && (how !== 'deaf' || pidIn(hPid) > 0), 'the job\'s «ready» before the leg acts (wait 7 of 10)');
    const st = (await E.pressReady(j), E._readStamp(j)), t0 = Date.now();
    (await E.pressReady(j), E.stop(j));
    if (how !== 'deaf') { await until(() => /\[job-wrapper\] stop: /.test(fs.readFileSync(lastRun(j).log, 'utf8')), 30000, 5); fs.writeFileSync(go, ''); }
    await until(async () => { await E._sweep(); return fs.existsSync(exitOf(j)) && !alive(st.pid); }, grace + 30000, 50); // the sweep ticks (the engine's ladder); a hang guard
    await E._sweep();
    const h = pidIn(hPid), x = pidIn(xPid), ex = readJson(exitOf(j)) || {}, snap = E.snapshot(j);
    const r = { how, grace, helperTerms: termsIn(hTerm, t0), helperAlive: alive(h), escTerms: termsIn(xTerm, t0), esc: x, escAlive: alive(x), forced: ex.forced || null, left: ex.left ? { ...ex.left, pids: undefined } : null, end: (snap.run && snap.run.endWords) || '' };
    for (const p of [h, x]) { const id = PI.identityOf(p); if (id && ours(p, dir)) endKnown(id, `a leftover of «heard-${how}»`); } // a RED run's leftover: ours by its command line, read after its identity
    r.walkCut = cutIn(jobWords(E, j), runLogOf(j), ex.left);   // r13501 (2)
    endRun(st, null, `the pod ${kind} heard-${how}`, ok.say);
    stopEngine(E);
    return r;
  };
  const [T, S, D, K] = await Promise.all(['late-task', 'late-service', 'deaf', 'late-killed'].map(one));
  for (const r of [T, S]) {
    judgedUncut(ok, r.walkCut, `㊾ ${r.how}`, r.helperTerms.length === 1 && !r.helperAlive && !r.forced && !!r.left && r.left.n === 1 && !r.left.short && !r.left.force && !/less than the full grace/.test(r.end)
      && (r.how === 'late-task' ? /the job left 1 process running — it was stopped; to keep a daemon, run it as a service job$/ : /it left 1 process running — stopped at \d\d:\d\d$/).test(r.end),
      `a ${r.how === 'late-task' ? 'task' : 'service'}, grace ${r.grace / 1000} s: its helper, started after the stop step and first seen at the drain, heard the drain's SIGTERM (${r.helperTerms[0]} ms after the stop) and ended on it — no «short»: «${r.end}» (be5813c43: «1 process got less than the full grace»)`, r);
  }
  judgedUncut(ok, D.walkCut, '㊾ deaf', D.helperTerms.length === 1 && D.esc > 0 && !D.escTerms.length && !D.escAlive && !!D.left && D.left.n === 2 && !D.left.short && D.left.spared === 1 && D.left.sparedEnded === 1 && D.left.cleared > 0 && /it left 2 processes running — stopped at \d\d:\d\d \(1 left to finish within the grace; 1 ended at the grace's close\)$/.test(D.end),
    `a service, grace ${D.grace / 1000} s: its deaf helper heard the stop ONCE (${D.helperTerms[0]} ms — the stop step's; the drain's refused); the escapee it started during the drain, born of a process that heard the stop, is its own work in the grace (B-e212): never a SIGTERM, killed at the grace's close — said «left to finish within the grace; 1 ended at the grace's close», never «short»: «${D.end}»`, D);
  // round 12: KILLED WITHOUT ITS GRACE — SIGTERMed in the kill pass (r11 took any drain SIGTERM for heard: never said)
  judgedUncut(ok, K.walkCut, '㊾ late-killed', K.helperTerms.length <= 1 && !K.helperAlive && /did not end on SIGTERM in 10 s/.test(K.forced || '') && !!K.left && K.left.n === 1 && K.left.force === true && K.left.short === 1
    && /the job left 1 process running — it was stopped by force \(1 process got less than the full grace\); to keep a daemon, run it as a service job$/.test(K.end),
    `a task, grace ${K.grace / 1000} s, its main deaf (killed at the grace): its helper, started after the stop step, was first SIGTERMed by the drain with the grace UP and killed in the same pass (its handler ${K.helperTerms.length ? `noted it ${K.helperTerms[0]} ms after the stop` : 'never ran before the SIGKILL'} — the SIGKILL straight after, so either is the product's) — counted: «${K.end}» (c48fba1f5: no «short» — the drain's SIGTERM taken for heard)`, K);
});

leg('§3 REAL ㊿ B-e212 (主开发 r8001 / r8008): WHAT A PROCESS THAT HEARD THE STOP STARTS IS ITS OWN WORK IN THE GRACE — a pod\'s rung (the group: rlimit-data), its wrapper signalled alone, a 2 s grace, the drain asked by the leg once the scene stands: (A) the old member\'s outside `date`, behind a cleanup the drain\'s listing holds (it waits for the leg\'s word, given once the drain is seen — a fact, r8125 (i)), now WRITES its mark; (B) a NEW worker its end handler forks runs to the grace\'s close and no longer — killed there, said «left to finish within the grace; 1 ended at the grace\'s close», never «short»; (C) a process there before the stop that the stop step did not reach (placed) and the child it starts after the stop both hear their FIRST SIGTERM at the drain, as today; (D) a cleanup script\'s own command is spared too; (E, r8125 (h)) a worker the spared worker forks AFTER the drain is spared by the close itself — each with its red copy (A and B: the release\'s drain; C: a drain that spares by a time; D: one that does not pass it down; E: a close without its own spare)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the B-e212 leg: no prlimit here'); return; }
  const grace = 4000, J = JSON.stringify;   // r13197 (3)(4): ROOM — 2 s ran out on the loaded runner before a scene's own steps (a late drain)
  const RELEASE = (src) => anchored(src, '  const spared = stopping ? sparedOf(left, { parentOf: parents, heard: landed }) : new Set();\n', '  const spared = new Set();   /* the release\'s drain: nothing spared */\n', 'the release\'s drain');
  const PARENT_BLOCK = "      const pr = byPid.get(Number(parentOf.get(Number(r[0]))));\n      if (!pr) continue;\n      const pk = `${pr[0]}:${pr[1]}`;\n      if (heard(pk) || spared.has(pk)) { spared.add(k); grew = true; }\n";
  const BY_TIME = (src) => anchored(src, PARENT_BLOCK, "      { let mx = 0; for (const [tk, tv] of termed) if (tv && tv.ok) mx = Math.max(mx, Number(String(tk).split(':')[1]) || 0); if (mx > 0 && Number(r[1]) >= mx) { spared.add(k); grew = true; } }   /* PLACED: a time rule, «born after the stop» */\n", 'a drain that spares by a time');
  const NO_CLOSE = (src) => anchored(src, '    if (stopping) for (const k of closeSpared(passes, { heard: (q) => landed(q) || spared.has(q) })) spared.add(k);', '    if (false) { }   /* RED: the close spares nothing of its own */', 'a close without its own spare');
  const NO_PASS = (src) => anchored(src, '      if (heard(pk) || spared.has(pk)) { spared.add(k); grew = true; }\n', '      if (heard(pk)) { spared.add(k); grew = true; }\n', 'a drain that does not pass it down');
  // 主开发 r14772 (E): THE CLOSE HELD FOR THE LEG's WORD — the copy's kill pass waits for a file the leg writes only once the second
  // worker's number stands, so «forked before the close's first listing» is an order the leg made, never a time it read after it (a
  // bound of its own: never a wrapper held for good)
  const HOLD = (src, f) => anchored(src, "  const killed = new Set(), passes = [];   // r8125 (h): the close's rounds, kept for the spare across them\n", `  { const h0 = Date.now(); while (!fs.existsSync(${J(f)}) && Date.now() - h0 < 60000) await nap(25); }   /* PLACED (r14772): the close waits for the leg's word */\n  const killed = new Set(), passes = [];   // r8125 (h): the close's rounds, kept for the spare across them\n`, 'the close held for the leg\'s word');
  const MISS = (src, f) => anchored(src, "  for (const p of rows) termOnce(p); // what the engine's signal did not reach", `  for (const p of rows) if (String(p[0]) !== (() => { try { return fs.readFileSync(${J(f)}, 'utf8').trim(); } catch { return ''; } })()) termOnce(p); /* PLACED: the stop step misses the named process */ // what the engine's signal did not reach`, 'the stop step misses one named process');
  const lines = (f) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
  const put = (dir, name, body) => { const f = path.join(dir, name); fs.writeFileSync(f, body); return f; };
  const one = async (scene, form) => {
    const dir = scratch(), f = (n) => path.join(dir, n), go = f('go'), go2 = f('go2'), go3 = f('go3');
    // the worker (node): notes every SIGTERM it hears; D's ends by itself 1 s after it starts (its mark first), and on a SIGTERM at once
    // the worker (node): notes every SIGTERM it hears; D's ends by itself on the leg's word (its mark first — a fact, r8125 (i)); E's forks
    // a second worker on that word, AFTER the drain listed it (r8125 (h): the close's own spare)
    // r13197 (4): E's second worker a SHELL whose FIRST act is its pid (a fresh node did not write it before the close on the loaded runner)
    // 主开发 r14772 (E) — run 50803377467's hosted try (spared 2, sparedEnded 2, short 1): that worker's own loop forked a sleep every 50 ms,
    // and one was born between a round of the close's listing and its kill — re-parented when its starter was killed, read in the next
    // round under another parent: counted «got less than the full grace» (true: it got none — the limit, named in the kb). Now the worker
    // FORKS ONCE, before its pid: its trap set, its one child started, THEN its number — so when its number stands, everything it will
    // ever start stands with it, and nothing of the scene is born inside the close (its child's number kept: the scene ends it by identity)
    const W2 = put(dir, 'worker2.sh', `trap 'date +%s%N >> ${f('w2.term')}' TERM\nsleep 600 & s=$!\necho $s > ${f('w2c.pid')}\necho $$ > ${f('w2.pid')}\nwhile kill -0 $s 2>/dev/null; do wait $s; done\n`);
    const W = put(dir, 'worker.js', `const fs=require('fs');process.on('SIGTERM',()=>{fs.appendFileSync(${J(f('w.term'))},Date.now()+'\\n');${scene === 'D' ? 'process.exit(1);' : ''}});fs.writeFileSync(${J(f('w.pid'))},String(process.pid));${scene === 'D' ? `const g=setInterval(()=>{if(!fs.existsSync(${J(go3)}))return;clearInterval(g);fs.writeFileSync(${J(f('w.done'))},'1');process.exit(0)},20);` : scene === 'E' ? `const g=setInterval(()=>{if(!fs.existsSync(${J(go3)}))return;clearInterval(g);require('child_process').spawn('sh',[${J(W2)}],{stdio:'ignore'})},20);` : ''}setInterval(()=>{},1e5);`);
    // r13155: C's slow twin (Cs) — a worker whose SIGTERM handler stands only 0.5 s after it starts (its own pid file written after it):
    // the gap the hosted job's load opened on its own, formed at will
    const W_SLOW = put(dir, 'worker-slow.js', `const fs=require('fs');setTimeout(()=>{process.on('SIGTERM',()=>fs.appendFileSync(${J(f('w.term'))},Date.now()+'\\n'));fs.writeFileSync(${J(f('w.pid'))},String(process.pid));},500);setInterval(()=>{},1e5);`);
    const CLEAN = put(dir, 'cleanup.sh', `"${NODE}" "${W}"\n`);
    // the member's END HANDLER, run when it hears the stop: A — the old member's outside date, behind a one-second command (its pid
    // said first); B — a NEW worker, waited on; D — a cleanup script whose own command is the worker
    const TRAP = scene === 'A' ? `( while [ ! -e ${go3} ]; do sleep 0.05; done ) & c=$!; echo $c > ${f('c.pid')}; wait $c && date +%s%N > ${f('m.term')}; exit 0`
      : scene === 'B' || scene === 'E' ? `"${NODE}" "${W}" & echo $! > ${f('c.pid')}; wait; exit 0`
        : `sh ${CLEAN}; exit 0`;
    const MEMBER = put(dir, 'member.sh', `trap '${TRAP}' TERM\necho $$ > ${f('m.pid')}\nwhile :; do sleep 0.1 & wait $!; done\n`);   // (its number stands once it can hear)
    // C: a process there BEFORE the stop that the stop step does not reach (placed: the copy's stop skips its pid); after the stop,
    // on the leg's word, it starts the worker and waits on it
    const isC = scene === 'C' || scene === 'Cs';
    const P = put(dir, 'p.sh', `echo $$ > ${f('p.pid')}\nwhile [ ! -e ${go2} ]; do sleep 0.05; done\n"${NODE}" "${scene === 'Cs' ? W_SLOW : W}" & echo $! > ${f('c.pid')}\nwait\n`);
    let src = isC ? MISS(WRAPPER_SRC, f('p.pid')) : WRAPPER_SRC;
    if (form === 'red') src = scene === 'C' ? BY_TIME(src) : scene === 'D' ? NO_PASS(src) : scene === 'E' ? NO_CLOSE(src) : RELEASE(src);
    if (scene === 'E') src = HOLD(src, f('hold'));   // r14772 (E): both copies — the red differs from the cure by its close's spare alone
    fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), src);
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: grace } });
    // the main starts the member (or P) BEFORE it ignores TERM, then waits for the leg's word: the drain comes when IT ends — once
    // the scene stands (never a clock)
    const main = `sh ${isC ? P : MEMBER} & trap "" TERM; echo ready; while [ ! -e ${go} ]; do sleep 0.02; done`;
    const j = E.jobs.get(E.create({ kind: 'task', name: `spared-${scene}-${form}`, cmd: { argv: ['sh', '-c', main] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j) && pidIn(f(isC ? 'p.pid' : 'm.pid')) > 1, `B-e212 ${scene} ${form}: the job's «ready» and its member`);
    const st = (await E.pressReady(j), E._readStamp(j));
    PI.signalIdentity(st, 'SIGTERM');   // the wrapper ALONE, by its identity (pid AND start, read again at the signal)
    await fact(() => /\[job-wrapper\] stop: /.test(fs.readFileSync(lastRun(j).log, 'utf8')), `B-e212 ${scene} ${form}: the wrapper's own «stop:» line`);
    if (isC) fs.writeFileSync(go2, '');
    const kid = scene === 'D' ? 'w.pid' : 'c.pid';
    // r13155 (2.369.445's hosted first-try red, placed): where that process IS the worker (B, C, E), the scene forms only once the worker's
    // OWN pid file names it — written after its SIGTERM handler stands. The shell's number for it (c.pid) stands before node has loaded;
    // a drain in that gap meets the default action (killed, no note). `old` is the wait before it, kept for Cs's red alone
    const worker = scene === 'B' || isC || scene === 'E';
    const formed = await fact(() => alive(pidIn(f(kid))) && (!worker || form === 'old' || alive(pidIn(f('w.pid')))), `B-e212 ${scene} ${form}: the process the end handler started, alive${worker && form !== 'old' ? ' — its SIGTERM handler set (its own pid file)' : ''}`);
    fs.writeFileSync(go, '');   // the main ends: the drain lists what is left
    // r8125 (i): the end handler's work waits for the leg's word, given once the drain is SEEN — its spare line in the job's log, or
    // (the release) the cleanup gone, ended by the drain's signal: never a window of time
    const logNow = () => { try { return fs.readFileSync(lastRun(j).log, 'utf8'); } catch { return ''; } };
    const drained = await fact(() => /left to finish within the grace/.test(logNow()) || lines(f('w.term')).length > 0 || !alive(pidIn(f(kid))), `B-e212 ${scene} ${form}: the drain seen (its spare line, the worker's SIGTERM, or the cleanup ended)`);
    fs.writeFileSync(go3, '');
    // 主开发 r14772 (E): THE CLOSE IS ASKED ONLY AFTER THE SECOND WORKER's NUMBER STANDS — the held close gets the leg's word here, on every
    // road (one whose worker never stood is NOT FORMED by name below; its close is let go all the same). The worker's one child is read by
    // identity at the word (ended by it at the scene's end, whatever the road)
    const w2AtWord = scene === 'E' && await fact(() => alive(pidIn(f('w2.pid'))) || !alive(pidIn(f('w.pid'))), `B-e212 E ${form}: the second worker, forked after the drain`) && alive(pidIn(f('w2.pid')));
    const w2c = w2AtWord ? PI.identityOf(pidIn(f('w2c.pid'))) : null;
    if (scene === 'E') fs.writeFileSync(f('hold'), '');
    await until(async () => { await E._sweep(); return fs.existsSync(exitOf(j)) && !alive(st.pid); }, grace + 30000, 50);   // a hang guard
    await E._sweep();
    const w = pidIn(f('w.pid')), ex = readJson(exitOf(j)) || {}, snap = E.snapshot(j), log = (() => { try { return fs.readFileSync(lastRun(j).log, 'utf8'); } catch { return ''; } })();
    const w2 = pidIn(f('w2.pid'));
    const r = { scene, form, formed: formed && drained, w2: w2 > 1, w2AtWord, w2Terms: lines(f('w2.term')).length, mark: lines(f('m.term')).length > 0, wTerms: lines(f('w.term')).length, wDone: fs.existsSync(f('w.done')), wAlive: alive(w), left: ex.left ? { ...ex.left, pids: undefined } : null, end: (snap.run && snap.run.endWords) || '', said: /\[job-wrapper\] stop: \d+ process(es)? started by what heard the stop (is|are) left to finish within the grace/.test(log) };
    for (const p of [w, w2, pidIn(f('p.pid')), pidIn(f('m.pid'))]) if (p && alive(p)) { let id = null; try { id = PI.identityOf(p); if (!fs.readFileSync(`/proc/${p}/cmdline`, 'latin1').includes(dir)) id = null; } catch { id = null; } endSeen(id, `a leftover of B-e212 ${scene} ${form}`); }   // a RED run's leftover: ours by its command line, ended by its identity
    endSeen(w2c, `the second worker's child, B-e212 ${scene} ${form}`);   // the second worker's one child, by the identity read at the word (ended at the close on every green road)
    endKnown(st, `the wrapper of B-e212 ${scene} ${form}`);   // by its identity (gone already on every green road)
    stopEngine(E);
    return r;
  };
  const runs = await Promise.all([...['A', 'B', 'C', 'D', 'E'].flatMap((s) => ['cure', 'red'].map((form) => one(s, form))), one('Cs', 'cure'), one('Cs', 'old')]);
  const R = (s, form) => runs.find((x) => x.scene === s && x.form === form);
  const [A, Ar, B, Br, C, Cr, D, Dr, E5, E5r, Cs, Cso] = [R('A', 'cure'), R('A', 'red'), R('B', 'cure'), R('B', 'red'), R('C', 'cure'), R('C', 'red'), R('D', 'cure'), R('D', 'red'), R('E', 'cure'), R('E', 'red'), R('Cs', 'cure'), R('Cs', 'old')];
  ok(runs.every((x) => x.formed), 'PLANT (each scene, each copy): the wrapper signalled alone said its «stop:», the process the end handler started stood alive, THEN the main ended — the drain listed it', runs.map((x) => `${x.scene} ${x.form} ${x.formed}`));
  ok(A.mark && A.said, `(A) THE OLD MEMBER WRITES ITS MARK: its one-second cleanup, listed under the member that heard the stop, is left to finish within the grace, and the outside date after it writes — the job's log says «left to finish within the grace»`, A);
  ok(Ar.formed && !Ar.mark, '(A) RED (the release\'s drain): the cleanup hears its first SIGTERM at the drain, the date never runs — no mark (the train\'s hosted red, formed at will)', Ar);
  ok(B.wTerms === 0 && !B.wAlive && !!B.left && B.left.spared >= 1 && B.left.sparedEnded >= 1 && B.left.force === true && !B.left.short && /\(\d+ left to finish within the grace; \d+ ended at the grace's close\)/.test(B.end) && !/less than the full grace/.test(B.end),
    `(B) A NEW WORKER the end handler forks runs to the grace's close and NO LONGER: never a SIGTERM, killed at the close — the record ${J(B.left)}, «${B.end}»`, B);
  ok(Br.formed && Br.wTerms >= 1, '(B) RED (the release\'s drain): the worker hears a SIGTERM at the drain', Br);
  ok(C.wTerms >= 1, '(C) NOT SPARED: a process there before the stop that the stop step did not reach (placed) starts a child after the stop — that child hears its FIRST SIGTERM at the drain, as today (its parent never heard the stop)', C);
  if (!Cr.said) { skip++; ok.say('  - NOT FORMED (C) RED (r13197 (3)): its copy\'s drain came after the grace\'s close (no spare line said) — the control is not judged on this run'); } else ok(Cr.formed && Cr.wTerms === 0, '(C) RED (a drain that spares by a time, «born after the stop»): that child is spared, no SIGTERM — the law «never by a time» bites', Cr);
  ok(Cs.formed && Cs.wTerms >= 1, '(C) r13155 THE SCENE FORMS ON THE WORKER\'s OWN WORD: a worker whose SIGTERM handler stands 0.5 s after its start (placed) — the leg waits for its own pid file (written after the handler), and the drain\'s first SIGTERM is HEARD (noted)', Cs);
  ok(Cso.formed && Cso.wTerms === 0 && !Cso.wAlive, 'RED (the wait before it — the shell\'s number alone — in that scene): the drain\'s SIGTERM meets the worker before its handler: killed by the default action, no note (2.369.445\'s hosted first-try red, formed at will)', Cso);
  ok(D.wDone && D.wTerms === 0, '(D) A CLEANUP SCRIPT\'S OWN COMMAND, listed under the spared script, is spared too: it finished its work (its mark) and heard no SIGTERM', D);
  // 主开发 r14783 (1): FORMED BY CONSTRUCTION, so a scene that did not form is the scene's fault — RED BY ITS NAME, on the leg and on its red
  // control alike (r13197 (4)'s skip stood only while the scene could not be formed); the skip counter is not moved by it
  if (!E5.w2AtWord) ok(false, 'NOT FORMED (E) (r13197 (4), r14772): the second worker\'s number did not stand when the leg gave the held close its word (its starter ended first) — the scene is not judged on this run', E5); else ok(E5.w2AtWord && E5.w2Terms === 0 && !!E5.left && E5.left.spared >= 2 && E5.left.sparedEnded >= 2 && !E5.left.short, `(E) r8125 (h): the worker the spared worker forked AFTER the drain — its number standing before the close was asked (the leg held the close for it, r14772) — is the close's own spare: never a SIGTERM, ended at the close, counted «left to finish within the grace», never «short»: the record ${J(E5.left)}`, E5);
  if (!E5r.w2AtWord) ok(false, 'NOT FORMED (E) RED (r13197 (4), r14772): the second worker\'s number did not stand when the leg gave the held close its word (its starter ended first) — the control is not judged on this run', E5r); else ok(E5r.formed && E5r.w2AtWord && !!E5r.left && E5r.left.short >= 1, '(E) RED (a close without its own spare, held for the same word): that worker is counted «got less than the full grace» (the law above bites)', E5r);
  ok(Dr.formed && Dr.wTerms >= 1 && !Dr.wDone, '(D) RED (no passing down): the script\'s own command hears a SIGTERM at the drain and its work is cut', Dr);
});

leg('§3 REAL ㊿L B-e212\'s SECOND ROAD (主开发 r8131 (l), its cure r8458): THE ENGINE\'s CLEAR of a service\'s kept processes — a service leaves K behind; at its stop the clear SIGTERMs K and K\'s end handler starts a cleanup C. On the group road the first walk is taken BEFORE the soft signal, so C (born after it) is never told to end in the grace: (G-a) C finishes its work (its mark) on the leg\'s word — RED, a clear that signals before its first walk (formed by a fact: that walk waits until C stands): the walk lists C and SIGTERMs it; (G-b) C still runs at the deadline and has started D: the late walk lists C and D under K, spared, and the hard end meets both from THAT listing — RED, a copy whose hard end is not aimed at the spared: they outlive the clear. (G-c, 主开发 r8777) a kill the leg withholds from C: the clear waits its bound (1 s) and says «1 not stopped», the record stamped, not cleared — RED, the release\'s hard end, never awaited: «stopped», cleared. On the scope road (where a manager answers) C is spared by the poll; OWED TO THE BOX on a machine without one', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the clear-spare leg: no prlimit here'); return; }
  const MCm = mutantCopies('e212l-heavy', REPO), JSRC = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const SIGNAL_FIRST = MCm.load('src/jobs.js', anchored(JSRC, "{ const all = await scan(); await shaped([...recorded, ...all].map((id) => id.pid)); const hubs0 = this._hubTest(ownW), found = all.filter((id) => !hubs0(id.pid)); for (const id of [...recorded, ...found]) seenK.add(keyOf(id)); until = now() + grace; term(recorded); term(found); }", "await shaped(recorded.map((id) => id.pid)); term(recorded); { const f2 = await scan(); await shaped(f2.map((id) => id.pid)); term(f2); }   /* RED: a clear that signals before its first walk (B-6eab: its shapes asked, as the tip's) */", '㊿L red: a clear that signals before its first walk')).JobManager;
  const NO_WAIT = MCm.load('src/jobs.js', anchored(JSRC, "      if (standing.length) {\n        force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL');\n        // 主开发 r8777: the hard end AWAITS the end it sent — the scope road's form (its kill confirmed within reapConfirmMs, 1 s): alive\n        // checks only, 50 ms apart; what still stands after it is «not stopped», never said stopped, and the record is not cleared\n        // r8803 (b): a process whose identity could not be read is kept as «not read», never taken as stopped — ONE read of each per pass,\n        // the last pass's verdicts the ones said (r7941: one act, one read)\n        const t1 = now() + (this.d.reapConfirmMs ?? 1000), look = (xs) => xs.map((x) => ({ id: x.id, v: PI.aliveIdentity(x.id) })).filter((x) => x.v !== false);\n        let still = look(standing.map((id) => ({ id })));\n        while (still.length && now() < t1) { await pause(50); still = look(still); }\n        notStopped = still.filter((x) => x.v === true).length; notRead = still.length - notStopped;\n        for (const x of still) sparedEnd.delete(keyOf(x.id));   // r8803: «ended at the grace's close» counts only what ended\n      }\n", "      if (standing.length) { force = true; for (const id of standing) PI.signalIdentity(id, 'SIGKILL'); }   /* RED: the release's hard end — the end it sent never awaited */\n", '㊿L red: the hard end not awaited')).JobManager;
  const ESCAPE = MCm.load('src/jobs.js', anchored(JSRC, '      const standing = [...sent.values(), ...spared.values()].filter(alive);\n', '      const standing = [...sent.values()].filter(alive);   /* RED: the hard end not aimed at the spared */\n', '㊿L red: the spared outlive the clear')).JobManager;
  const sparedSeen = new Set(), orig = PI.clearPoll, origSig = PI.signalIdentity, heardBy = new Set(), killedBy = new Set(), withholdC = new Set();
  PI.clearPoll = (...a) => { const r = orig(...a); for (const p of r.spare) sparedSeen.add(p); return r; };   // the leg's witness of the poll's own decision (the scope road)
  // G-c (主开发 r8777): a SIGKILL the leg WITHHOLDS — to the C of a scene that asks it (its pid file read at the signal's moment): a real
  // process the hard end met and could not end; the leg ends it itself afterwards, by the identity it read
  PI.signalIdentity = (id, sig, ...rest) => { if (sig === 'SIGKILL' && [...withholdC].some((cf) => pidIn(cf) === Number(id.pid))) return { ok: false, why: 'withheld by the leg' }; const r = origSig(id, sig, ...rest); if (sig === 'SIGTERM' && r && r.ok) heardBy.add(Number(id.pid)); if (sig === 'SIGKILL' && r && r.ok) killedBy.add(Number(id.pid)); return r; };   // the leg's witness of who HEARD a soft signal and whom the hard end MET — every signal passes on as asked
  // K: its end handler starts C (which notes any SIGTERM it hears) and waits on it. C: G-a / scope — its work waits for the leg's word,
  // then its mark; G-b — it starts D at once and runs on (it never finishes in the grace)
  const scene = async (tag, road, JM, finishes, withhold = false) => {
    const dir = scratch(), f = (n) => path.join(dir, n), go = f('go'), K = f('k.sh'), C = f('c.sh');
    if (withhold) withholdC.add(f('c.pid'));
    fs.writeFileSync(C, finishes ? `trap 'echo T >> ${f('c.term')}' TERM\nwhile [ ! -e ${go} ]; do sleep 0.05; done\ndate +%s%N > ${f('mark')}\n` : `trap 'echo T >> ${f('c.term')}' TERM\nsleep 300 & echo $! > ${f('d.pid')}\nwhile :; do sleep 0.05; done\n`);
    fs.writeFileSync(K, `trap 'sh ${C} & c=$!; echo $c > ${f('c.pid')}; wait $c; exit 0' TERM\necho $$ > ${f('k.pid')}\nwhile :; do sleep 0.1 & wait $!; done\n`);
    const ROOT = f('proc-root');   // r11874 (1): the walk's stand-in root — the scene's own processes among the suite's others
    const E = engineIn(dir, JM)({ ...(road === 'group' ? { memoryRungs: ['rlimit-data'] } : {}), memorySample: { stopMs: 3000 }, markWalk: { procRoot: ROOT } });
    // r8477 (6), FORMED BY A FACT: a walk that comes after K heard (a clear that signals first) waits until C stands — never a race of
    // C's start against the walk; the cure's first walk comes before any signal and waits for nothing
    let walks = 0; const wm = E._walkMarked.bind(E);
    // r13719: the hold counts the MARK walk alone — a shapes-only ask (B-6eab: the kill road's shapes, asked through this same door) passes
    // through, never counted, so a clear that asks its recorded shapes first still meets the hold at its walk; every argument handed on
    E._walkMarked = async (o, ...rest) => { if (o && o.shapesOnly) return wm(o, ...rest); if (!walks && heardBy.has(pidIn(f('k.pid')))) await fact(() => pidIn(f('c.pid')) > 1, `㊿L ${tag}: C stands before the walk that follows K's soft signal`); worldRoot(ROOT, [pidIn(f('k.pid')), pidIn(f('c.pid')), pidIn(f('d.pid'))]); const r = await wm(o, ...rest); walks++; return r; };
    const j = E.jobs.get(E.create({ kind: 'service', name: `clear-${tag}`, cmd: { argv: ['sh', '-c', `sh ${K} >/dev/null 2>&1 </dev/null & echo "left $!"`] }, restart: 'never', memoryMb: 1024, owner }, caller).job.id);
    await settle(E, j); await fact(() => pidIn(f('k.pid')) > 1, `㊿L ${tag}: K stands, and can hear`);
    const kept = !!(readJson(exitOf(j)) || {}).left, ids = { k: PI.identityOf(pidIn(f('k.pid'))) };   // each identity read when first seen (the kill law: never a pid read late)
    (await E.pressReady(j), E.stop(j));
    const clearing = E._clearing && E._clearing.get(lastRun(j));
    // FORMED BY FACTS (r8458 (f)): C started by K's end handler, and — the group road — the first walk done; the scope road — the poll's
    // own decision seen for C
    const formed = await fact(() => pidIn(f('c.pid')) > 1 && (road === 'group' ? walks >= 1 : sparedSeen.has(pidIn(f('c.pid')))) && (finishes || pidIn(f('d.pid')) > 1), `㊿L ${tag}: C started, and the clear's listing past it`);
    ids.c = PI.identityOf(pidIn(f('c.pid'))); ids.d = pidIn(f('d.pid')) > 1 ? PI.identityOf(pidIn(f('d.pid'))) : null;
    if (finishes) fs.writeFileSync(go, '');
    await clearing;
    // 主开发 r8777: the ENGINE awaits the end its hard end sent (at most 1 s) — read at once when the clear returns (the leg's own bounded
    // wait of 44071522e is gone: what the hard end MET is the witness above, its end the engine's)
    const up = (id) => !!id && PI.aliveIdentity(id) === true, met = (id) => !!id && killedBy.has(Number(id.pid)), left = lastRun(j).left || {};
    const r = { tag, road, kept, formed, mark: fs.existsSync(f('mark')), cHeard: fs.existsSync(f('c.term')), cMet: met(ids.c), dMet: met(ids.d), cAlive: up(ids.c), dAlive: up(ids.d), cleared: !!left.cleared, cut: left.cut ? String(left.cut.why) : null, notStoppedSaid: journal(E, j, /^stopped \d+ of the \d+ processes its last run left running .*; not stopped: 1 still standing 1 s after its SIGKILL/), neverStoppedWhole: !journal(E, j, /^stopped what its last run left running/), said: journal(E, j, /stopped what its last run left running \(\d+ process(es)?\).*\(\d+ left to finish within the grace/), saidEnd: journal(E, j, /\(\d+ left to finish within the grace; \d+ ended at the grace's close\)/) };
    withholdC.delete(f('c.pid'));   // the withheld kill given back: the leg ends what it made
    for (const [n, id] of Object.entries(ids)) endSeen(id, `${n} of ㊿L ${tag}`);   // ours, each by the identity read when it was first seen
    r.walkCut = cutIn(r.cut, jobWords(E, j), runLogOf(j));   // r13501 (2): the clear's walk cut, said by name
    stopEngine(E);
    return r;
  };
  try {
    const [Ga, GaR, Gb, GbR, Gc, GcR] = await Promise.all([scene('ga', 'group', JobManager, true), scene('ga-red', 'group', SIGNAL_FIRST, true), scene('gb', 'group', JobManager, false), scene('gb-red', 'group', ESCAPE, false), scene('gc', 'group', JobManager, false, true), scene('gc-red', 'group', NO_WAIT, false, true)]);
    judgedUncut(ok, Ga.walkCut, '㊿L G-a', Ga.kept && Ga.formed && Ga.mark && !Ga.cHeard, '(G-a) the group road: the first walk is taken BEFORE the soft signal, so C — born of K\'s end handler after it — is never told to end in the grace: its work done (its mark), no SIGTERM heard', Ga);
    judgedUncut(ok, GaR.walkCut, '㊿L G-a RED', GaR.formed && GaR.cHeard, '(G-a) RED (a clear that signals before its first walk — its walk waits until C stands, so the order alone decides): the walk lists C and SIGTERMs it at once — its cleanup is cut (the law above bites)', GaR);
    judgedUncut(ok, Gb.walkCut, '㊿L G-b', Gb.kept && Gb.formed && !Gb.cHeard && Gb.cMet && Gb.dMet && !Gb.cAlive && !Gb.dAlive && Gb.saidEnd && Gb.cleared && !Gb.notStoppedSaid, '(G-b) NOTHING ESCAPES THE DEADLINE: C still runs at the deadline and has started D — the late walk lists both under K, spared (never a soft signal), and the hard end meets both from THAT listing (its SIGKILL landed on each, by identity); both gone the instant the clear returns (it awaited the end it sent — r8777), the record cleared; the clear\'s line says «left to finish within the grace; … ended at the grace\'s close»', Gb);
    judgedUncut(ok, GbR.walkCut, '㊿L G-b RED', GbR.formed && !GbR.cMet && !GbR.dMet && (GbR.cAlive || GbR.dAlive), '(G-b) RED (a hard end not aimed at the spared): no SIGKILL meets C or D, and they outlive the clear (the law above bites)', GbR);
    judgedUncut(ok, Gc.walkCut, '㊿L G-c', Gc.kept && Gc.formed && !Gc.cHeard && !Gc.cMet && Gc.cAlive && Gc.dMet && !Gc.dAlive && !Gc.cleared && Gc.cut === 'not stopped: 1 still standing 1 s after its SIGKILL' && Gc.notStoppedSaid && Gc.neverStoppedWhole, '(G-c) WHAT THE HARD END COULD NOT END IS «NOT STOPPED» (主开发 r8777; its words r8803): C\'s SIGKILL withheld by the leg, so C stands — the clear waits its bound (1 s, alive checks only) and counts APART: «stopped K of the N processes … ; not stopped: 1 still standing 1 s after its SIGKILL», never «stopped what its last run left running», and stamps the record instead of clearing it (the next start held); D, met, gone', Gc);
    judgedUncut(ok, GcR.walkCut, '㊿L G-c RED', GcR.formed && GcR.cAlive && GcR.cleared && !GcR.cut && !GcR.notStoppedSaid, '(G-c) RED (the hard end not awaited — the release\'s form): C still stands, yet the record is cleared and the line says it stopped (the law above bites)', GcR);
    if (!userSystemd) ok.say(`  - OWED TO THE BOX: the scope road (the cgroup rung) needs a user systemd with a memory controller — ${NO_RUNG}; its fast legs are test-jobs-memory §1c (the engine driven through its seams, both roads, with their reds)`);
    else { const S = await scene('scope', 'scope', JobManager, true); ok(S.kept && S.formed && S.mark && !S.cHeard && S.said, 'the scope road (the cgroup rung): the poll listed C under K whose SIGTERM landed — C spared, its work done, said', S); }
  } finally { PI.clearPoll = orig; PI.signalIdentity = origSig; }
});

leg('§3m THE MEMBERS SCAN\'s COST (主开发 r11874 (2)(b)), read ALONE after every other leg: src/proc-identity.js membersOf — the walk\'s own scan — over a STAND-IN process root of 400, 2000 and 5000 entries (a file tree: no process started for it, no load made), each entry a stat line, a 3 KB environ without the mark, a status and an empty children list; its time read WHOLE (no bound) beside the product\'s own bound, 250 ms (MEMBERS_MS)', async (ok) => {
  const T = scratch(), N = [400, 2000, 5000], MAX = N[N.length - 1];
  const env = Array.from({ length: 48 }, (_, i) => `NAME_${String(i).padStart(2, '0')}=${'v'.repeat(56)}`).join('\0') + '\0';   // ~3 KB, no mark
  for (let i = 0; i < MAX; i++) {
    const pid = 100000 + i, d = path.join(T, String(pid));
    fs.mkdirSync(path.join(d, 'task', String(pid)), { recursive: true });
    fs.writeFileSync(path.join(d, 'stat'), `${pid} (p${i}) S 1 ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${200000 + i} 1000000 100 18446744073709551615 0 0 0 0 0 0 0 0 0 0 0 0 17 0 0 0 0 0 0\n`);
    fs.writeFileSync(path.join(d, 'environ'), env);
    fs.writeFileSync(path.join(d, 'status'), `Name:\tp${i}\nUid:\t${process.getuid ? process.getuid() : 0}\t0\t0\t0\n`);
    fs.writeFileSync(path.join(d, 'task', String(pid), 'children'), '');
  }
  const read = [];
  for (const n of N) {
    const t0 = process.hrtime.bigint();
    const rows = PI.membersOf({ mark: 'VIBESPACE_JOB_ID=jb-none', since: 0, pgid: 0, first: [], maxRows: n, maxMs: 1e9 }, { procRoot: T });
    const ms = Number(process.hrtime.bigint() - t0) / 1e6, sc = rows.scan || {};
    read.push({ n, ms: Math.round(ms * 10) / 10, scanned: sc.scanned, cut: sc.cut, members: rows.length });
    ok.say(`    membersOf over ${n} entries (of a ${MAX}-entry root): ${Math.round(ms * 10) / 10} ms whole — ${ms <= 250 ? 'within' : 'PAST'} the product's 250 ms bound (${Math.round(ms / 250 * 100)} % of it)`);
  }
  ok(read.every((r) => r.scanned === r.n && r.members === 0), `r11874 (2)(b) THE SCAN READ WHOLE at each size (no bound handed, no member — the mark is no entry's): ${read.map((r) => `${r.n}: ${r.ms} ms`).join(' · ')}`, read);
  fs.rmSync(T, { recursive: true, force: true });
});

leg('§3 REAL ㊶ WHO SIGNALLED WHOM — a pod\'s task whose helper ends cleanly on SIGTERM: its WRAPPER signalled alone (an agent\'s `kill <wrapper pid>`) sends the SIGTERM on to its group; the engine\'s intent with no signal after it (a stop nobody delivered) is delivered by the wrapper; exit.json and the job\'s log say who (e7147b71: the members marked «sent SIGTERM», nothing sent — killed at the grace under words claiming a SIGTERM)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the who-signalled leg: no prlimit here'); return; }
  // r5663 THE PLACED UNREAD (the first-try red of the 2.369.423 hosted proof, placed): the drain's scan for what left the job's group reads
  // EVERY process started after the wrapper outside its group; one it cannot read twice (inside an exec's window — a sibling scene's
  // `sleep 0.1` on a busy runner) is SAID by the product's honest word. Placed here: a wrapper copy whose scan reads ONE named neighbour —
  // a `sleep` the leg starts after the wrapper, outside its group — as inside an exec, both reads; no stall of the clock, no load
  const LOOK_AT = "  const look = (e, r, second) => {\n    const v = envOf('/proc', e, r);";
  const one = async (how, { placeUnread = false } = {}) => {
    const dir = scratch(), termF = path.join(dir, 'member.term'), pidF = path.join(dir, 'member.pid'), go = path.join(dir, 'end');
    const placedF = path.join(dir, 'placed.unread');
    if (placeUnread) fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), anchored(WRAPPER_SRC, LOOK_AT, `  const look = (e, r, second) => {\n    const v = (() => { try { return Number(fs.readFileSync(${JSON.stringify(placedF)}, 'utf8')) === Number(e); } catch { return false; } })() ? { unread: 'exec' } : envOf('/proc', e, r);`, 'r5663: the drain scan meets a placed unreadable process'));
    // 主开发 r7920 (the train's hosted first-try red, placed by reading): the member's mark was written by `date`, a CHILD its trap forks
    // after the stop — a new process of the group that the drain rightly gives its first SIGTERM («what our SIGTERM reaches only now
    // hears it now»), so the mark could die unwritten while the member, which DID hear, ended cleanly («heard false, gone in 298 ms»).
    // Now: the trap is set BEFORE the pid is written (a pid read means the handler stands), its mark is the shell's BUILTIN echo (no
    // child, nothing a drain reaches), and the time heard is the mark file's own write time, read after the member's exit
    const MEMBER = `sh -c 'trap "echo heard > ${termF}; exit 0" TERM; echo $$ > ${pidF}; while :; do sleep 0.1; done' &`;
    // round 11: the job ends ON THE LEG'S WORD, after its intent (it ended at 0.5 s on its own: the runner's load wrote the intent
    // after that end — the member SIGTERMed by the end's drain −260 ms «after» the intent, stopBy null: red)
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 2000 } });
    // (race: the intent near the job's own end at 0.5 s, the order NOT the leg's — the record names one of two outcomes. The PLACED race
    // ends on the leg's word, so its neighbour stands before the end's scan by order: at 0.5 s of its own the job can be over before the
    // neighbour is started, on a busy runner, and the control skips itself — it did in the hosted runs of 2.369.463)
    const j = E.jobs.get(E.create({ kind: 'task', name: `who-${how}`, cmd: { argv: ['sh', '-c', `${MEMBER} echo ready; ${how === 'alone' ? 'exec sleep 30' : how === 'race' && !placeUnread ? 'sleep 0.5' : `while [ ! -e ${go} ]; do sleep 0.02; done`}`] }, memoryMb: 1024, owner }, caller).job.id);
    const pidOf = () => { try { const t = fs.readFileSync(pidF, 'utf8'); return /^\d+\s*$/.test(t) ? Number(t) : 0; } catch { return 0; } };
    const formed = await until(() => ready(j) && pidOf() > 0, 30000, 10);   // FORMED: the member stands with its trap set
    const member = pidOf(), memberId = PI.identityOf(member), st = (await E.pressReady(j), E._readStamp(j));
    // the placed neighbour: started AFTER the wrapper (its start ≥ the stamp's), its own group — what the scan reads env by env
    const neighbour = placeUnread ? spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }) : null;
    if (neighbour) { neighbour.unref(); fs.writeFileSync(placedF, String(neighbour.pid)); }
    const t0 = Date.now();
    if (how === 'alone') { endKnown(st, `the wrapper of «who-${how}», alone`, 'SIGTERM'); } // the wrapper ALONE, by its stamp — never its group
    else { if (!placeUnread) fs.writeFileSync(path.join(ctlOf(j), 'stop.json'), JSON.stringify({ sig: 'SIGTERM', at: t0, id: `leg-${t0}`, run: path.basename(ctlOf(j)) })); fs.writeFileSync(go, ''); } // the engine's intent; its signal never left — then the job ends (r5663: the placed scene writes none — its outcome is B, the hosted red's)
    let goneAt = 0;
    await until(() => { if (!alive(member)) { goneAt = Date.now(); return true; } return false; }, 30000, 5); // hang guards, never a verdict
    await until(() => fs.existsSync(exitOf(j)) && !alive(st.pid), 30000, 10);
    const termAt = (() => { try { return fs.readFileSync(termF, 'utf8').trim() === 'heard' ? Math.round(fs.statSync(termF).mtimeMs) : 0; } catch { return 0; } })();   // the mark's own write time, read after the exit
    const logText = fs.readFileSync(lastRun(j).log, 'utf8'), ex = readJson(exitOf(j)) || {}, said = (logText.match(/\[job-wrapper\] stop: [^\n]*/) || [''])[0];
    const saids = logText.match(/\[job-wrapper\] stop: [^\n]*/g) || [];   // r5663: EVERY stop line, in order (the race's judge reads them all)
    if (neighbour) endOwn(neighbour, `the placed neighbour of «who-${how}»`);
    endSeen(memberId, `the member of «who-${how}»`); endRun(st, null, `the pod task who-${how}`, ok.say);
    stopEngine(E);
    return { how, placed: placeUnread, formed, heard: termAt > 0, heardIn: termAt ? termAt - t0 : -1, goneIn: goneAt ? goneAt - t0 : -1, stopBy: ex.stopBy || null, left: ex.left || null, forced: ex.forced || null, said, saids, code: ex.code };
  };
  const [A, I, R, P] = await Promise.all([one('alone'), one('intent'), one('race'), one('race', { placeUnread: true })]);
  // r7920: A SCENE THAT DID NOT FORM SAYS SO, as its own line — never a verdict over a member that never stood with its trap set
  for (const x of [A, I, R, P]) if (!x.formed) ok(false, `NOT FORMED — the ${x.how}${x.placed ? ' (placed)' : ''} scene: its member never stood with its trap set (no pid in its file in 30 s) — nothing of it is judged`, x);
  if (A.formed) ok(A.heardIn >= 0 && A.goneIn >= 0 && A.stopBy === 'signal' && !A.forced && !(A.left && A.left.force) && /\(a signal with no stop intent of the engine on disk — the wrapper signals its group\)$/.test(A.said),
    `the wrapper signalled alone: its helper heard SIGTERM (${A.heardIn} ms after) and ended cleanly — «${A.said}», stopBy ${A.stopBy}, nothing by force (e7147b71: no SIGTERM ever, killed at the grace — «… after its SIGTERM — killed»)`, A);
  if (I.formed) ok(I.heardIn >= 0 && I.stopBy === 'intent' && !I.forced && !(I.left && I.left.force) && /\(the engine's stop had not reached the wrapper when its job ended — the wrapper signals what is left; its main process had already ended\)$/.test(I.said),
    `an intent with no signal after it: the wrapper delivers it — the helper heard SIGTERM ${I.heardIn} ms after the intent (the job ended on the leg's word, after it; a signal waited for ≤ 0.5 s), stopBy ${I.stopBy}; round 10: its main had ended — said, never signalled by pid (e7147b71: marked, never sent — killed at the grace)`, I);
  // round 11 (主开发): A STOP RACING THE END NAMES ONE OF TWO OUTCOMES, whichever came first — the wrapper found the intent at the
  // job's end (stopBy intent, said) or the job ended on its own first (its end's drain SIGTERMed the helper, no stop recorded);
  // either way the helper heard a SIGTERM and nothing was by force
  // r5663: THE END's SCAN HAS ITS OWN WORD — the drain reads what left the job's group among every process started after its wrapper; one
  // it cannot read twice, one still ending, a scan cut at its bound are SAID by the product (B-d8f4 r2215 / r4302: «unknown», never a
  // silent «not carrying»). Those lines are the scan's, not an outcome: either outcome may carry them. Every OTHER stop line is judged
  const INTENT_LINE = /\(the engine's stop had not reached the wrapper when its job ended — the wrapper signals what is left; its main process had already ended\)$/;
  const SCAN_WORD = /^\[job-wrapper\] stop: its scan for what left its group (could not read \d+ process(es)? |met \d+ process(es)? of ours still ending|read only part of the processes)/;
  const outcomeOf = (x) => {
    const own = x.saids.filter((l) => !SCAN_WORD.test(l)), scanWords = x.saids.filter((l) => SCAN_WORD.test(l));
    const a = x.stopBy === 'intent' && own.length >= 1 && INTENT_LINE.test(own[0]);
    const b = !x.stopBy && !own.length && x.code === 0;
    return { a, b, scanWords, words: a ? 'the wrapper found the intent at the end and delivered it' : b ? 'the job ended on its own first (no stop recorded; its end drained the helper)' : 'NEITHER' };
  };
  const RO = outcomeOf(R);
  if (R.formed) ok((RO.a || RO.b) && R.heard && !R.forced && !(R.left && R.left.force),
    `a Stop racing the job's own end names ONE of two outcomes — ${RO.words}${RO.scanWords.length ? ` (its end's scan said its own word: «${RO.scanWords[0].slice(0, 120)}»)` : ''} — the helper heard a SIGTERM, nothing by force`, R);
  // THE PLACEMENT (r5663), law 1: the plant in force is read in the product's own words — the scan said it could not read
  // a process (a busy runner may add one of its own to the count); else a NAMED SKIP. Its job ends with no intent written
  // (outcome B, the hosted red's, by construction). Then the RELEASE's judge (no
  // stop line at all for B) reads NEITHER over a scene whose outcome is right — the hosted first-try red, made at will — and THIS judge
  // names the outcome, the scan's word beside it
  const PO = outcomeOf(P);
  const plantIn = PO.scanWords.some((l) => /could not read \d+ process/.test(l));
  if (!P.formed) { /* said above, NOT FORMED */ } else if (!plantIn) { skip++; ok.say(`  - SKIP the placed-unread race (r5663): the plant was not in force — its scan said no «could not read 1 process» (${JSON.stringify(P.saids).slice(0, 200)})`); }
  else {
    const releaseB = !P.stopBy && !P.said && P.code === 0, releaseA = P.stopBy === 'intent' && INTENT_LINE.test(P.said);
    ok(!releaseA && !releaseB, `PLACED (r5663): the race's end scan met an unreadable process (in force: «${PO.scanWords[0].slice(0, 90)}») — the RELEASE's judge reads NEITHER over it (the hosted first-try red, at will)`, P);
    ok((PO.a || PO.b) && P.heard && !P.forced && !(P.left && P.left.force), `…and THIS judge names its outcome — ${PO.words}, the scan's word beside it; the helper heard a SIGTERM, nothing by force`, P);
  }
});

leg('§3 REAL ㊷ UNKNOWN BLOCKS A SPAWN — a live service on the cgroup rung whose pid.json the next boot can never read: its replay never starts beside it, said, ONE For-you notice; its scope keeps its process (e7147b71: «did not answer» of a scope that answered — two wrappers, two scopes)', async (ok) => {
  if (!userSystemd) { skip++; ok.say(`  - SKIP the unknown-blocks leg: ${NO_RUNG}`); return; }
  const dir = scratch(), mk = () => engineIn(dir)({ reapReadMs: 50, reapTries: 3, reapConfirmMs: 50, memorySample: { stopMs: 500 } });
  const E = mk();
  const j = E.jobs.get(E.create({ kind: 'service', name: 'live-unread', cmd: { argv: ['sh', '-c', 'echo ready; exec sleep 60'] }, memoryMb: 256, restart: 'never', owner }, caller).job.id);
  await running(E, j);
  const b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, st = (await E.pressReady(j), E._readStamp(j)), pj = path.join(ctlOf(j), 'pid.json');
  E.shutdown(); // the hub goes; the service runs on
  fs.renameSync(pj, pj + '.away'); // the next boot cannot read it — and never will
  const E2 = mk(), j2 = E2.jobs.get(j.id);
  for (let i = 0; i < 12; i++) { await E2._sweep(); await sleep(100); }
  const notes = said.filter((n) => n.jobId === j.id && /cannot prove the previous run is gone/.test(n.text || '')), procs = procsOfCg(b.cgroup);
  const words = E2.events.filter((e) => e.jobId === j.id && /^cannot prove the previous run is gone \(pid\.json unreadable\) — not restarted; if it is gone: systemctl --user kill --signal=KILL /.test(e.what || '')).length;
  ok(j2.runs.length === 1 && E2._verifyAlive(st) && procs.length >= 1 && words === 1 && notes.length === 1 && !E2.events.some((e) => e.jobId === j.id && /did not answer/.test(e.what || '')),
    `the live run stays the only one (runs ${j2.runs.length}, its wrapper alive, its scope ${procs.length} process${procs.length === 1 ? '' : 'es'}); said once, ONE notice (e7147b71: a second run, trigger boot — two scopes)`, { runs: j2.runs.length, procs, words, notes: notes.length });
  endRun(st, b, 'the scope service live-unread', ok.say);
  killScopeOf(b.unit);
  stopEngine(E2);
});

leg('§3 REAL ㊸ A SIGNAL GOES TO A PROVEN IDENTITY — a pod\'s task whose MAIN left the wrapper\'s process group (`setsid` execs in place): the engine\'s stop signals the wrapper\'s group, the wrapper finds its main outside it and signals it itself; it ends cleanly, the record names the sender (887e8d66: the main never heard a SIGTERM — SIGKILLed at the grace under «did not end on SIGTERM», none sent)', async (ok) => {
  if (!realOf('prlimit') || !realOf('setsid')) { skip++; ok.say('  - SKIP the setsid-main leg: no prlimit or setsid here'); return; }
  // 主开发 r12564: ㊸ IN ITS ORDER FORM — the named debt (docs/changelog-engineering.md: «the order form is the fix … ㊸: already proven by
  // mainBy wrapper and a clean end»); its wall-clock ratio (< 1 s after the press) stood at 84–94 % of its bound in quiet runs and read
  // 1139 ms at load 6. THE FACT IN ORDER, no wall-clock bound: the wrapper TOLD its main (its stopping record — markStopping, written in
  // onStop before any signal of its own), THEN the main HEARD it (its own trap's write), both on the one file clock of this scratch
  // folder; THEN it ended BY ITS OWN HAND before the grace's end (code 0, no signal: the wrapper's grace timer writes `forced` and kills a
  // main still standing). ITS RED, the same scene with a copy whose wrapper never tells a main outside its group by either road (termMain,
  // and the escapees' termOnce): 887e8d66's form — nothing heard, the grace ends it. THE ROAD (主开发 r12568, where the stop at its intent's
  // bound meets this row): the exit record names it (stopWord: the engine's word in memory at a missed bound, r12417). On the WORD's road the
  // wrapper's own stopping record lands on disk AFTER its last telling by design (r12436: nothing synchronous on the data disk before the
  // tellings), so «told before heard» cannot be read from it there: the order is SKIPPED BY NAME on that road, never judged as a time;
  // every other fact of the row is judged on both roads, each with its own words
  const NEVER_TOLD = anchored(anchored(WRAPPER_SRC,
    'const termMain = (p, sig) => { if (termed.has(termKey(p)) || !mainLive()) return false;',
    'const termMain = (p, sig) => { return false; /* ㊸ RED: a main outside the group is never told */ if (termed.has(termKey(p)) || !mainLive()) return false;', '㊸ red: termMain'),
    "const termOnce = (p, pass = 'stop') => { if (termed.has(termKey(p)) || !same(p)) return false;",
    "const termOnce = (p, pass = 'stop') => { if (child && p[0] === child.pid) return false; /* ㊸ RED: nor on the escapees' road */ if (termed.has(termKey(p)) || !same(p)) return false;", '㊸ red: termOnce');
  const mtimeOf = (f) => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } };
  const scene = async (wrapperSrc) => {
    const dir = scratch(), termF = path.join(dir, 'main.term');
    if (wrapperSrc) fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), wrapperSrc);   // the red's wrapper
    const E = engineIn(dir)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 2000 } });
    const j = E.jobs.get(E.create({ kind: 'task', name: 'setsid-main', cmd: { argv: ['setsid', 'sh', '-c', `trap ': > ${termF}; exit 0' TERM; echo ready; while :; do sleep 0.1; done`] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 8 of 10)');
    const st = (await E.pressReady(j), E._readStamp(j)), main = Number((() => { try { return fs.readFileSync(`/proc/${st.pid}/task/${st.pid}/children`, 'utf8').trim().split(/\s+/)[0]; } catch { return 0; } })());
    const mainId = PI.identityOf(main), mainPgrp = (() => { try { const t = fs.readFileSync(`/proc/${main}/stat`, 'utf8'); return Number(t.slice(t.lastIndexOf(')') + 2).split(' ')[2]); } catch { return 0; } })();
    const t0 = Date.now();
    (await E.pressReady(j), E.stop(j));
    await fact(() => fs.existsSync(exitOf(j)) && !alive(st.pid), 'the job\'s end after its stop (termAt)');
    const heardAt = mtimeOf(termF);   // the main's own builtin write, its time the SIGTERM's (r7920's form: never a `date` child the drain can reach)
    const toldAt = mtimeOf(path.join(ctlOf(j), 'stopping.json')), told = (readJson(path.join(ctlOf(j), 'stopping.json')) || {}).by || null;
    const ex = readJson(exitOf(j)) || {}, said = (fs.readFileSync(lastRun(j).log, 'utf8').match(/\[job-wrapper\] stop: [^\n]*/) || [''])[0];
    endSeen(mainId, 'the main of «setsid-main»');
    stopEngine(E);
    return { main, mainPgrp, wrapper: st.pid, formed: main > 0 && mainPgrp === main, heardIn: heardAt ? Math.round(heardAt) - t0 : -1, told, toldAt, heardAt, road: ex.stopWord === true ? 'word' : 'disk', code: ex.code, signal: ex.signal, stopBy: ex.stopBy, mainBy: ex.mainBy, forced: ex.forced || null, said };
  };
  const [R, C] = await Promise.all([scene(null), scene(NEVER_TOLD)]);
  const SAID = { disk: /\(the engine signalled its process group; its main process had left that group — the wrapper signals it\)$/, word: /\(the engine signalled its process group at its intent's bound — its word in memory said so; its main process had left that group — the wrapper signals it\)$/ };
  ok(R.formed && R.heardIn >= 0 && R.code === 0 && !R.signal && !R.forced && R.stopBy === 'engine' && R.mainBy === 'wrapper' && SAID[R.road].test(R.said),
    `its main (its own group ${R.mainPgrp}, the wrapper's ${R.wrapper}) heard SIGTERM ${R.heardIn} ms after the stop (a measure, never judged), the ${R.road}'s road, and ended cleanly — code ${R.code}, stopBy ${R.stopBy}, mainBy ${R.mainBy}: «${R.said}» (887e8d66: never heard — SIGKILL at 2 s, «did not end on SIGTERM»)`, R);
  const inOrder = (x) => x.formed && x.told === 'engine' && x.toldAt > 0 && x.heardAt > 0 && x.toldAt <= x.heardAt && x.code === 0 && !x.signal && !x.forced;
  if (R.road === 'word') { skip++; ok.say(`  - SKIP ㊸ IN ORDER on the word's road (r12568): this stop's intent missed its bound and the wrapper took the engine's word in memory — its stopping record lands on disk after its last telling by design (r12436), so the order is not on disk on this road; every other fact above judged`); }
  else ok(inOrder(R), `㊸ IN ORDER (r12564, the disk's road, no wall-clock bound): the wrapper TOLD its main (its stopping record, by the ${R.told}'s stop, written before its signal), THEN the main HEARD it (its own trap's write, on the same file clock), THEN it ended BY ITS OWN HAND before the grace's end (code ${R.code}, no force, no signal)`, R);
  ok(C.formed && !inOrder(C) && !C.heardAt && !!C.forced && C.code !== 0, `RED (887e8d66's form — a copy whose wrapper never tells a main outside its group, by neither road): its main heard nothing and the grace ended it — «${C.forced}»`, C);
});

leg('§3 REAL ㊹ ONE SIGNAL PER PID PER STOP STEP — a main that cleans up 0.3 s on its first signal and dies on a second: a wrapper signalled alone (SIGINT, SIGTERM) and the engine\'s own stop, on the pod\'s rung and the cgroup rung — each main hears ONE signal and ends cleanly (887e8d66: the pod\'s rung signalled alone — the forward, then the group loop 13 ms later; the cgroup rung — the group\'s signal, then the scope\'s: code 143 mid-cleanup)', async (ok) => {
  const rungs = [...(realOf('prlimit') ? ['rlimit-data'] : []), ...(userSystemd ? ['cgroup'] : [])];
  if (!rungs.length) { skip++; ok.say('  - SKIP the one-signal leg: neither prlimit nor a user systemd here'); return; }
  const SIGMAIN = (f) => `const fs=require('fs'),f=${JSON.stringify(f)},log=(s)=>fs.appendFileSync(f,Date.now()+' '+s+'\\n');let g=false;for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{log(s);if(g){log('hard-exit');process.exit(143)}g=true;setTimeout(()=>{log('graceful-exit');process.exit(0)},300)});console.log('ready');setInterval(()=>{},1000)`;
  const one = async (rung, how) => {
    const dir = scratch(), f = path.join(dir, 'main.signals'), calls = path.join(dir, 'systemctl.calls');
    // the scope rung: a FAKE manager over the real one (the job's PATH meets it first) — every call the wrapper makes logged, then
    // passed through: the stop step's delivery is pinned by what the wrapper ASKED, not only by what the main lived to hear
    if (rung === 'cgroup') fake(dir, 'systemctl', `printf '%s\\n' "$*" >> ${calls}\nexec ${CTL} "$@"`);
    const E = engineIn(dir)({ memoryRungs: [rung], memorySample: { stopMs: 2000 } });
    const j = E.jobs.get(E.create({ kind: 'task', name: `one-${how}`, cmd: { argv: [NODE, '-e', SIGMAIN(f)] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j), 'the job\'s «ready» before the leg acts (wait 9 of 10)');
    const st = (await E.pressReady(j), E._readStamp(j)), b = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    if (how === 'engine') (await E.pressReady(j), E.stop(j)); else endKnown(st, `the wrapper of «one-${how}», alone`, how); // the engine's stop — or the wrapper ALONE
    await fact(() => fs.existsSync(exitOf(j)) && !alive(st.pid), `(${rung}, ${how}) the job's end after its stop`);
    const heard = (() => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split(' ')[1]); } catch { return []; } })();
    const ex = readJson(exitOf(j)) || {};
    const scopeKills = (() => { try { return fs.readFileSync(calls, 'utf8').split('\n').filter((l) => /^--user kill --signal=SIG(TERM|INT|HUP) /.test(l)).length; } catch { return 0; } })();
    endRun(st, b, `the ${rung} task one-${how}`, ok.say);
    killScopeOf(b.unit);
    stopEngine(E);
    return { rung: b.by || rung, how, heard: heard.join(','), code: ex.code, stopBy: ex.stopBy || null, mainBy: ex.mainBy || null, scopeKills };
  };
  const R = await Promise.all(rungs.flatMap((r) => (r === 'cgroup' ? ['engine', 'SIGINT'] : ['SIGINT', 'SIGTERM', 'engine']).map((how) => one(r, how))));
  for (const r of R) {
    const sig = r.how === 'engine' ? 'SIGTERM' : r.how;
    ok(r.heard === `${sig},graceful-exit` && r.code === 0 && r.stopBy === (r.how === 'engine' ? 'engine' : 'signal') && r.mainBy === (r.how === 'engine' ? 'engine' : 'wrapper') && !r.scopeKills,
      `${r.rung}, ${r.how === 'engine' ? "the engine's stop" : `${r.how} to the wrapper alone`}: its main heard ${r.heard} — code ${r.code}, stopBy ${r.stopBy}, mainBy ${r.mainBy}${r.rung === 'cgroup' ? `; the scope-wide kill asked of the manager at the stop step: ${r.scopeKills}` : ''} (887e8d66: ${r.rung === 'cgroup' ? `${sig} twice, 3 ms apart — the scope's \`systemctl --user kill --signal=${sig}\` after the group's` : r.how === 'engine' ? 'one (the control)' : `${sig}, then SIGTERM 13 ms later`}${r.rung === 'rlimit-data' && r.how === 'engine' ? '' : ' — code 143 mid-cleanup'})`, r);
  }
});

leg('§3 REAL ㊹c B-c134 A STOP ENDS THE WHOLE TREE, ONE SIGNAL A PROCESS — a child the job started with setsid env -i (outside its group, without its mark) cleans up 0.3 s on its first signal and dies on a second: the engine\'s stop, on the pod\'s rung and the cgroup rung — it hears ONE SIGTERM, ends gracefully, nothing of it is left', async () => {
  const rungs = [...(realOf('prlimit') ? ['rlimit-data'] : []), ...(userSystemd ? ['cgroup'] : [])];
  if (!rungs.length) { skip++; ok.say('  - SKIP the tree leg: neither prlimit nor a user systemd here'); return; }
  const SIGKID = (f, pf) => `const fs=require('fs'),f=${JSON.stringify(f)},log=(s)=>fs.appendFileSync(f,Date.now()+' '+s+'\\n');let g=false;for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{log(s);if(g){log('hard-exit');process.exit(143)}g=true;setTimeout(()=>{log('graceful-exit');process.exit(0)},300)});fs.writeFileSync(${JSON.stringify(pf)},String(process.pid));setInterval(()=>{},1000);`;   // r4408: its pid written AFTER its handlers — the leg's own fact that the child is ready for the stop
  const one = async (rung) => {
    const dir = scratch(), f = path.join(dir, 'tree.signals'), pf = path.join(dir, 'tree.pid'), kid = path.join(dir, 'kid.js');
    fs.writeFileSync(kid, SIGKID(f, pf));
    const E = engineIn(dir)({ memoryRungs: [rung], memorySample: { stopMs: 2000 } });
    const j = E.jobs.get(E.create({ kind: 'task', name: `tree-${rung}`, cmd: { argv: ['sh', '-c', `setsid env -i ${NODE} ${kid} & wait`] }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => pidIn(pf) > 1, '(㊹c) the setsid child up — its pid written after its handlers');   // r4408 (box row 824): this job prints no «ready» — the old wait expired silently after 6 s and went on; the fact is the child's own pid file
    const st = (await E.pressReady(j), E._readStamp(j)), b = readJson(path.join(ctlOf(j), 'bound.json')) || {};
    const kp = pidIn(pf), kidId = PI.identityOf(kp);
    (await E.pressReady(j), E.stop(j));
    await fact(() => fs.existsSync(exitOf(j)) && !alive(st.pid), `(㊹c ${rung}) the job's end after its stop`);
    await fact(() => !alive(kp), `(㊹c ${rung}) the setsid child's own end`); // r4341: it cleans up 0.3 s after its signal (quiet, but ending by itself) — its END is the fact
    const heard = (() => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => l.split(' ')[1]); } catch { return []; } })();
    const left = alive(kp);
    endSeen(kidId, `the setsid child of «tree-${rung}»`);
    endRun(st, b, `the ${rung} task tree-${rung}`, ok.say);
    killScopeOf(b.unit);
    stopEngine(E);
    return { rung: b.by || rung, heard: heard.join(','), left };
  };
  for (const r of await Promise.all(rungs.map(one))) ok(r.heard === 'SIGTERM,graceful-exit' && !r.left, `${r.rung}: the setsid env -i child heard ${r.heard || 'nothing'} and ${r.left ? 'is STILL RUNNING' : 'ended'} — one SIGTERM from the wrapper's one table, a graceful end (B-c134)`, r);
});

leg('§3 REAL ㊺ A STOP GOES ONCE — a process that cleans up 0.3 s on its first signal and dies on a second: Stop pressed twice (the second press says «already stopping»); an agent\'s SIGINT to the wrapper, then the person\'s Stop; a Stop while the wrapper drains what an ended task left (the engine signals the wrapper ALONE — its stopping.json); a SIGTERM to the wrapper then — the pod\'s rung and the cgroup rung, the scope rung behind a logging systemctl (8ad58d8b: the engine\'s group signal again, and the drain\'s scope kill unrecorded — code 143 mid-cleanup)', async (ok) => {
  const rungs = [...(realOf('prlimit') ? ['rlimit-data'] : []), ...(userSystemd ? ['cgroup'] : [])];
  if (!rungs.length) { skip++; ok.say('  - SKIP the stop-goes-once leg: neither prlimit nor a user systemd here'); return; }
  const SIGPROC = (f) => `const fs=require('fs'),f=${JSON.stringify(f)},log=(s)=>fs.appendFileSync(f,Date.now()+' '+s+'\\n');let g=false;for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>{log(s);if(g){log('hard-exit');process.exit(143)}g=true;setInterval(()=>{if(fs.existsSync(f+'.release')){log('graceful-exit');process.exit(0)}},10)});console.log('ready');setInterval(()=>{},1000)`;
  const one = async (rung, how, { stall = 0, release = 'wrapper' } = {}) => {
    const dir = scratch(), f = path.join(dir, 'proc.signals'), calls = path.join(dir, 'systemctl.calls'), prog = path.join(dir, 'proc.js');
    fs.writeFileSync(prog, SIGPROC(f));
    // B-c865 control: a wrapper slow to handle its stop (a stall IN the window — never load): its handler runs `stall` ms late
    if (stall) fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), anchored(WRAPPER_SRC, 'function onStop(sig, at, by) {\n  if (stopping) return;\n', `function onStop(sig, at, by) {\n  if (stopping) return;\n  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${Number(stall)});\n`, 'B-c865 control: a wrapper slow to handle its stop'));
    if (rung === 'cgroup') fake(dir, 'systemctl', `printf '%s\\n' "$*" >> ${calls}\nexec ${CTL} "$@"`);
    // round 11: ITS CLEANUP ENDS ON THE LEG'S WORD (f.release), never 0.3 s after its signal — the second stop lands while it
    // provably cleans up (the runner's load sent it after the cleanup: the wrapper gone, the leg's own kill threw ESRCH); the
    // production grace, out of the leg's reach
    const E = engineIn(dir)({ memoryRungs: [rung], memorySample: { stopMs: 10000 } });
    const drain = how.startsWith('drain'); // the main ends at 0.4 s leaving the process; the wrapper's drain SIGTERMs it
    const argv = drain ? ['sh', '-c', `(exec ${NODE} ${prog}) & sleep 0.4; exit 0`] : [NODE, prog];
    const j = E.jobs.get(E.create({ kind: 'task', name: `once-${how}`, cmd: { argv }, memoryMb: 1024, owner }, caller).job.id);
    await until(() => ready(j), 30000, 10);
    const st = (await E.pressReady(j), E._readStamp(j)), b = readJson(path.join(ctlOf(j), 'bound.json')) || {}, heard = () => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(' ')[1]); } catch { return []; } };
    const stopLines = () => { try { return (fs.readFileSync(lastRun(j).log, 'utf8').match(/\[job-wrapper\] stop: /g) || []).length; } catch { return 0; } };
    const handled = () => { try { return (fs.readFileSync(lastRun(j).log, 'utf8').match(/\[job-wrapper\] stop: SIG[A-Z]+ — /g) || []).length; } catch { return 0; } };   // the handler's own line for a signal it heard
    const wrapperOnly = (sig) => { endKnown(st, `the wrapper of «once-${how}», alone`, sig); }; // the wrapper ALONE, its identity proven (it waits on the cleanup)
    let second = null;
    // B-c865 (red on master .371 / .388, green on retry): the cleanup is released once the WRAPPER has handled the stop (its own
    // «stop:» line), never the moment the main heard the group's signal — on a loaded runner the wrapper's handler ran after the
    // main had ended: its main read gone (mainBy null, .371), its scope already removed and the manager's kill asked of it (.388);
    // the main heard ONE SIGTERM and ended 0 every time (`release: 'main'` = the leg's old order, the control's)
    if (how === 'twice') { (await E.pressReady(j), E.stop(j)); await until(() => heard().length && (release === 'main' || stopLines() > 0), 30000, 5); second = (await E.pressReady(j), E.stop(j)); } // the second press: the engine's answer, nothing sent
    else if (how === 'agent-person') { wrapperOnly('SIGINT'); await until(() => heard().length, 30000, 5); (await E.pressReady(j), E.stop(j)); await sleep(500); } // the engine signals the wrapper alone; a stop already heard writes no line — a floor for its handler, never a ceiling
    else { await until(() => heard().length, 30000, 5); if (how === 'drain-engine') (await E.pressReady(j), E.stop(j)); else wrapperOnly('SIGTERM'); await until(() => handled() > 0 && (how !== 'drain-engine' || (lastRun(j)._stopIntent && lastRun(j)._stopIntent.landed !== null)), 30000, 5); }   // 主开发 r11118: BY THE FACT — the engine's signal LEFT (its record) and the wrapper's own line for THAT signal (a drain's scan prints «stop:» lines of its own: on a slow disk the leg released on one of them, and the job ended before the late signal) // mid-cleanup; the wrapper's own «stop:» line — it heard the second stop
    fs.writeFileSync(f + '.release', ''); // the cleanup ends
    await until(() => fs.existsSync(exitOf(j)) && !alive(st.pid), 30000, 10); // hang guards, never a verdict
    const ex = readJson(exitOf(j)) || {};
    const scopeKills = (() => { try { return fs.readFileSync(calls, 'utf8').split('\n').filter((l) => /^--user kill --signal=SIG(TERM|INT|HUP) /.test(l)).length; } catch { return 0; } })();
    endRun(st, b, `the ${rung} job of the stop-goes-once leg (${how})`, ok.say);
    killScopeOf(b.unit);
    stopEngine(E);
    return { rung: b.by || rung, how, heard: heard().join(','), code: ex.code, stopBy: ex.stopBy || null, mainBy: ex.mainBy || null, scopeKills, already: second && second.already, landed: (lastRun(j)._stopIntent || {}).landed };
  };
  const R = await Promise.all(rungs.flatMap((r) => ['twice', 'agent-person', 'drain-engine', 'drain-alone'].map((how) => one(r, how))));
  const want = { twice: ['SIGTERM', 'engine', 'engine'], 'agent-person': ['SIGINT', 'signal', 'wrapper'], 'drain-engine': ['SIGTERM', 'alone', 'ended'], 'drain-alone': ['SIGTERM', 'signal', 'ended'] };
  { // B-c865: THE SAME STOP WITH A WRAPPER 0.6 s LATE TO HANDLE IT — the leg's order holds (green); the old order is the runner's red
    const rc = rungs[rungs.length - 1]; // the cgroup rung where there is one (its scope is what the .388 red asked to kill)
    const [slowNew, slowOld] = await Promise.all([one(rc, 'twice', { stall: 600 }), one(rc, 'twice', { stall: 600, release: 'main' })]);
    ok(slowNew.heard === 'SIGTERM,graceful-exit' && slowNew.code === 0 && slowNew.stopBy === 'engine' && slowNew.mainBy === 'engine' && !slowNew.scopeKills,
      `B-c865: ${slowNew.rung}, Stop pressed twice with a wrapper 0.6 s late to handle it — the release waits for its «stop:» line: heard ${slowNew.heard}, mainBy ${slowNew.mainBy}, scope-wide kills ${slowNew.scopeKills}`, slowNew);
    ok(slowOld.heard === 'SIGTERM,graceful-exit' && slowOld.code === 0 && (slowOld.mainBy !== 'engine' || slowOld.scopeKills > 0),
      `CONTROL (B-c865): the leg's OLD order (released the moment the main heard the signal) against that slow wrapper is the runner's red — the main ended before the wrapper read it: mainBy ${slowOld.mainBy}, scope-wide kills ${slowOld.scopeKills}; still ONE SIGTERM, code 0 (no second signal in the product)`, slowOld);
  }
  for (const r of R) {
    // r13197 (5) / 主开发 r13200 (1): a Stop inside the drain whose intent MISSED its bound (the loaded runner) — the alone road: its late
    // intent, met by the end record's wait, names the end late (r11118: «during» is a stop's own, never the drain's); met by none, «signal»
    const [sig, by0, main] = want[r.how], bys = r.how === 'drain-engine' && r.landed === false ? ['intent-late', 'signal'] : [by0];
    ok(r.heard === `${sig},graceful-exit` && r.code === 0 && bys.includes(r.stopBy) && r.mainBy === main && !r.scopeKills && (r.how !== 'twice' || /^already stopping \(\d+ s left\)$/.test(r.already || '')),
      `${r.rung}, ${{ twice: 'Stop pressed twice', 'agent-person': "an agent's SIGINT, then the person's Stop", 'drain-engine': 'a Stop while it drained what the task left', 'drain-alone': 'a SIGTERM to the wrapper while it drained' }[r.how]}: heard ${r.heard} — code ${r.code}, stopBy ${r.stopBy}, mainBy ${r.mainBy}${r.already ? `, the second press «${r.already}»` : ''}${r.rung === 'cgroup' ? `; scope-wide kills asked: ${r.scopeKills}` : ''} (8ad58d8b: ${sig}, then SIGTERM — code 143 mid-cleanup)`, r);
  }
});

leg('§3 REAL 主开发 r13200 «DURING» IS A STOP\'s OWN, NEVER THE DRAIN\'s — the person\'s Stop with its intent placed LATE by a stand-in writer (its 0.3 s bound missed; the intent landed once the end record is written, inside its wait): (L1) pressed while the wrapper DRAINS what an ended task left — the engine signals the wrapper alone and the end names the stop late (intent-late, r11118), never «signal»; (L2) pressed during the wrapper\'s OWN stop (an agent\'s SIGTERM to it first) — a later stop, refused as today (S3: «signal»)', async (ok) => {
  if (!realOf('prlimit')) { skip++; ok.say('  - SKIP the «during» legs: no prlimit here (the rlimit-data rung)'); return; }
  const MCd = mutantCopies('r13200-during', REPO), JSRC = fs.readFileSync(path.join(REPO, 'src/jobs.js'), 'utf8');
  const OWN_AT = "const ownStopping = sjA.state === 'data' && !(sjA.value && sjA.value.by === 'drain');";
  // L1's red: the base's form («during» from any stopping record that reads, the drain's too); L2's red: never «during» (S3 never reached)
  const ANY_RECORD = MCd.load('src/jobs.js', anchored(JSRC, OWN_AT, "const ownStopping = sjA.state === 'data';   /* RED: the drain's record too (the base's form) */", 'r13200 red: «during» from any stopping record'), 'during-any').JobManager;
  const NEVER = MCd.load('src/jobs.js', anchored(JSRC, OWN_AT, 'const ownStopping = false;   /* RED: never «during» */', 'r13200 red: never «during»'), 'during-never').JobManager;
  // the job's process: notes every signal it hears, says «ready» in the job's log once it listens (ready(j) reads that word), ends 0 on the
  // leg's word (f.release) — never on a timer
  const PROC = (f) => `const fs=require('fs'),f=${JSON.stringify(f)};for(const s of ['SIGINT','SIGTERM','SIGHUP'])process.on(s,()=>fs.appendFileSync(f,s+'\\n'));fs.writeFileSync(f+'.up','');console.log('ready');setInterval(()=>{if(fs.existsSync(f+'.release'))process.exit(0)},10)`;
  const scene = async (tag, how, JM = JobManager) => {
    const dir = scratch(), f = path.join(dir, 'proc.signals'), prog = path.join(dir, 'proc.js'), drain = how === 'drain';
    fs.writeFileSync(prog, PROC(f));
    const E = engineIn(dir, JM)({ memoryRungs: ['rlimit-data'], memorySample: { stopMs: 60000 }, stopIntentMs: 300 });   // the L2 unit (主开发 r14365): a 60 s grace — the wrapper's stopAt clamp never binds its late wait
    // the r11118 leg's stand-in writer: stop.json held until the leg's word, its bound answering «not landed» first (no wall time decides)
    let land = null; const landing = new Promise((r) => { land = r; });
    const W = E._writer(), late = Object.create(W), isStop = (file) => /[/\\]stop\.json$/.test(String(file)), held = [];
    late.dirty = (file, o) => { if (!isStop(file)) return W.dirty(file, o); held.push([file, o]); landing.then(() => W.dirty(file, o)); };
    // the L2 unit (主开发 r14365): FORMED BY CONSTRUCTION — at the leg's word each held stop.json is written AT ONCE from its own produce()
    // (tmp + rename): the intent stands on disk within the leg's own step after the end record, never at the real writer's landing on its
    // thread (the first try of 2.369.451's own run: the wrapper had read it and ended before the leg's poll saw it); the real writer's write
    // follows with the same bytes
    const landNow = () => { for (const [file, o] of held) { const tmp = `${file}.leg-${process.pid}`; fs.writeFileSync(tmp, o.produce()); fs.renameSync(tmp, file); } land(); };
    late.durable = (file, o = {}) => { if (!isStop(file)) return W.durable(file, o); let said = false; const answer = (v) => { if (said) return; said = true; if (o.answer) o.answer(v); }; const tb = setTimeout(() => answer(false), o.timeoutMs); landing.then(() => W.durable(file, { timeoutMs: o.timeoutMs, answer: (v) => { clearTimeout(tb); answer(v); } })); };
    E._writer = () => late;
    // L1: the main ends at 0.4 s leaving the process in its group — the wrapper's drain SIGTERMs it (its stopping record: «drain»);
    // L2: the process IS the main
    const argv = drain ? ['sh', '-c', `(exec ${NODE} ${prog}) & sleep 0.4; exit 0`] : [NODE, prog];
    const j = E.jobs.get(E.create({ kind: 'task', name: `during-${tag}`, cmd: { argv }, memoryMb: 1024, owner }, caller).job.id);
    await fact(() => ready(j) && fs.existsSync(f + '.up'), `r13200 (${tag}): the job's «ready» and its process up`);
    const st = (await E.pressReady(j), E._readStamp(j)), ctl = ctlOf(j), stopFile = path.join(ctl, 'stop.json'), b = readJson(path.join(ctl, 'bound.json')) || {};
    const heard = () => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
    const logOf = () => { try { return fs.readFileSync(lastRun(j).log, 'utf8'); } catch { return ''; } };
    const stoppingBy = () => (readJson(path.join(ctl, 'stopping.json')) || {}).by || null;
    if (!drain) PI.signalIdentity(st, 'SIGTERM');   // L2: an agent's SIGTERM to the wrapper alone, by its identity (pid and start, read again at the signal) — ITS OWN stop
    // THE SCENE STANDS: the process heard its first SIGTERM (the drain's, or the wrapper's own stop's) and the stopping record says whose
    const stood = await fact(() => heard().length >= 1 && stoppingBy() === (drain ? 'drain' : 'signal'), `r13200 (${tag}): the wrapper's stopping record (${drain ? 'its drain' : 'its own stop'}) and the process told`);
    (await E.pressReady(j), E.stop(j));
    // its bound missed (the writer holds it): the engine's own record says «not landed» — its signal to the wrapper alone left at that answer
    await fact(() => { const si = lastRun(j)._stopIntent; return !!si && si.landed === false; }, `r13200 (${tag}): the intent's bound answered «not landed»`);
    if (drain) await fact(() => /\[job-wrapper\] stop: SIG[A-Z]+ — /.test(logOf()), `r13200 (${tag}): the wrapper's own stop line (the bare signal heard)`);
    const line = (logOf().match(/\[job-wrapper\] stop: SIG[A-Z]+ — [^\n]*/) || [''])[0];
    fs.writeFileSync(f + '.release', '');   // the process ends: the wrapper's end writes its record FIRST, then waits for a late intent (at most 3 s)
    await fact(() => fs.existsSync(exitOf(j)), `r13200 (${tag}): the end record written (its wait begun)`);
    const endSeen = Date.now(), first = (readJson(exitOf(j)) || {}).stopBy || null;
    landNow();   // the late intent ON DISK, inside the end record's wait (written in this step)
    const gap = Date.now() - endSeen, onDisk = fs.existsSync(stopFile), inWait = onDisk && alive(st.pid);   // the wrapper still waiting when the intent stood on disk: its late wait is the product's 3 s clock
    await fact(() => !alive(st.pid), `r13200 (${tag}): the wrapper's end`);
    const ex = readJson(exitOf(j)) || {}, x = readJson(stopFile) || {}, si = lastRun(j)._stopIntent || {};
    endRun(st, b, `the «during» leg's job (${tag})`, ok.say);
    killScopeOf(b.unit);
    stopEngine(E);
    return { tag, stood, landed: si.landed, alone: x.alone === true, during: x.during === true, bare: /a signal with no stop intent of the engine on disk/.test(line), first, inWait, gap, stopBy: ex.stopBy || null, code: ex.code, heard: heard().join(',') };
  };
  const [L1, L1r, L2, L2r] = await Promise.all([scene('drain', 'drain'), scene('drain-red', 'drain', ANY_RECORD), scene('own', 'own'), scene('own-red', 'own', NEVER)]);
  // the scene FORMED: its stopping record stood, the bound missed, the engine signalled the wrapper ALONE, the wrapper heard a bare signal,
  // its end record said «signal» first and the late intent stood on disk while the wrapper still waited — else NOT FORMED, a FAILED check
  // by name. The L2 unit (主开发 r14365): every step of it is an order the leg makes but one — the wrapper's late wait is the product's own
  // clock (3 s from its end record): a scene whose step came past it is NOT FORMED by the machine's speed, its measured gap said
  const judged = (x, name, verdict, words) => {
    const formed = x.stood && x.landed === false && x.alone && x.bare && x.first === 'signal' && x.inWait;
    if (!formed) { ok(false, `NOT FORMED ${name} (r13200, 主开发 r14365): ${x.inWait === false && x.stood && x.landed === false && x.alone && x.bare && x.first === 'signal' ? `the wrapper's late wait is the product's clock (3 s from its end record) and this step came past it — the end record seen, the intent on disk ${x.gap} ms later: the machine's speed` : 'a step of the leg\'s own order did not stand (named in its facts)'} — nothing of it is judged`, x); return; }
    ok(verdict(x), words, x);
  };
  judged(L1, '(L1)', (x) => !x.during && x.stopBy === 'intent-late' && x.code === 0 && x.heard === 'SIGTERM', '(L1) A STOP PRESSED WHILE THE WRAPPER DRAINS IS THE STOP: the engine read the DRAIN\'s stopping record — the wrapper signalled alone, the intent NOT marked «during»; it missed its bound and landed inside the end record\'s wait — the end names it late (intent-late, r11118), the process told ONCE (by the drain), its own end (code 0)');
  judged(L1r, '(L1) RED', (x) => x.during && x.stopBy === 'signal', 'RED (the base\'s form, a copy: «during» from ANY stopping record, the drain\'s too): the same Stop\'s late intent refused by S3 — the end says «signal» for a stop the engine made');
  judged(L2, '(L2)', (x) => x.during && x.stopBy === 'signal' && x.code === 0 && x.heard === 'SIGTERM', '(L2) S3 KEPT — A STOP PRESSED DURING THE WRAPPER\'s OWN STOP is a later stop: the engine read the wrapper\'s own stopping record (an agent\'s SIGTERM to it) — the intent marked «during», its late intent refused: the end keeps «signal», the process told ONCE (by the wrapper\'s own stop)');
  judged(L2r, '(L2) RED', (x) => !x.during && x.stopBy === 'intent-late', 'RED (a copy that never marks «during»): the later stop\'s late intent names the end — «intent-late» for a stop the agent began');
});

leg('§3 REAL ㊻ THE MAIN IS THE HANDLE THE WRAPPER SPAWNED — once its main is reaped, a stop never reads its pid again: a Stop that races the job\'s own end (the intent, no signal) and a SIGTERM to the wrapper while it drains — the reaped pid made to look reused by a held process (a preload answers /proc/<pid>/stat with the holder\'s, and points a kill of that pid at it); the holder hears nothing, the record says the main had already ended (8ad58d8b: the holder SIGTERMed +0.5 s after the reap, «mainBy wrapper»)', async (ok) => {
  const PRE = `const cp=require('child_process'),fs=require('fs'),LOG=process.env.REUSE_LOG,HOLDER=Number(process.env.REUSE_HOLDER);let main=null,reaped=0;const log=(s)=>{try{fs.appendFileSync(LOG,s+'\\n')}catch{}};
const oS=cp.spawn;cp.spawn=function(...a){const c=oS.apply(this,a);if(!main){main=c;c.on('exit',()=>{reaped=Date.now();log('main-exit '+c.pid)})}return c};
const oR=fs.readFileSync;fs.readFileSync=function(p,...r){if(main&&reaped&&p==='/proc/'+main.pid+'/stat'){log('read-reaped');return oR.call(fs,'/proc/'+HOLDER+'/stat',...r)}return oR.call(fs,p,...r)};
const oK=process.kill;process.kill=function(pid,sig){if(main&&reaped&&pid===main.pid){log('kill-reaped '+sig);return oK.call(process,HOLDER,sig)}return oK.call(process,pid,sig)};`;
  // r8881 (the master run of 2.369.434, its first try red here): the drain's own scan said its word («met 1 process of ours still
  // ending …») as a «stop:» line BEFORE the SIGTERM's; this leg waited for ANY «stop:» line and judged the FIRST — the scan's. Now it
  // waits for the stop's OWN line (a fact, bounded) and judges it; the scan's word is said beside it. THE OLD JUDGE, PLACED: a wrapper
  // copy whose drain scan reads ONE named neighbour as inside an exec (both reads) says «could not read 1 process» first — its main
  // ends on the leg's go once the neighbour stands (a hold: no load, no signal sent to place it)
  const stopLines = (t) => t.match(/\[job-wrapper\] stop: [^\n]*/g) || [];
  const one = async (how, { placeUnread = false } = {}) => {
    const dir = scratch(), ctl = path.join(dir, 'ctl'), pre = path.join(dir, 'reuse.cjs'), logF = path.join(dir, 'reuse.log'); fs.mkdirSync(ctl); fs.writeFileSync(pre, PRE);
    const placedF = path.join(dir, 'placed.unread'), go = path.join(dir, 'go');
    if (placeUnread) fs.writeFileSync(path.join(dir, 'bin', 'job-wrapper.js'), anchored(WRAPPER_SRC, WRAPPER_LOOK_AT, `  const look = (e, r, second) => {\n    const v = (() => { try { return Number(fs.readFileSync(${JSON.stringify(placedF)}, 'utf8')) === Number(e); } catch { return false; } })() ? { unread: 'exec' } : envOf('/proc', e, r);`, 'r8881: the drain scan meets a placed unreadable neighbour'));
    const holder = spawn('sleep', ['30'], { stdio: 'ignore' }); let heard = null; holder.on('exit', (c, sg) => { heard = sg || `code ${c}`; });
    // round 11: BY STATE — the main ends on the leg's word after the intent (it ended at 0.4 s on its own: the runner's load wrote
    // the intent after the wrapper was gone — no stop at all, red); the deaf leftover ends on the leg's word after the wrapper's
    // own «stop:» line (the production grace, out of the leg's reach)
    const rel = path.join(dir, 'release');
    // (race: the intent 0.15 s after the spawn, the main's own end at 0.4 s — the order NOT the leg's)
    const argv = how === 'intent' ? ['sh', '-c', `while [ ! -e ${rel} ]; do sleep 0.02; done`] : how === 'race' ? ['sh', '-c', 'sleep 0.4'] : ['sh', '-c', `(trap "" TERM; while [ ! -e ${rel} ]; do sleep 0.05; done) & ${placeUnread ? `while [ ! -e ${go} ]; do sleep 0.02; done` : 'sleep 0.2'}; exit 0`];
    const specPath = path.join(ctl, 'spec.json');
    fs.writeFileSync(specPath, JSON.stringify({ argv, cwd: dir, env: { PATH: process.env.PATH, VIBESPACE_JOB_ID: `jb-reuse-${how}` }, kind: 'task', memory: { mb: 0, askedMb: 0, rungs: [], stopMs: 10000 } }));
    const w = spawn(NODE, ['-r', pre, path.join(dir, 'bin', 'job-wrapper.js'), ctl, specPath, '--proto=' + WRAPPER_PROTO], { detached: true, stdio: 'ignore', env: { PATH: process.env.PATH, HOME: dir, VIBESPACE_SKIP_AGENT_HOOKS: '1', REUSE_LOG: logF, REUSE_HOLDER: String(holder.pid) } }), wid = PI.identityOf(w.pid);
    let wEnd = false; w.on('exit', () => { wEnd = true; });
    const logOf = () => { try { return fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { return ''; } };
    // the placed neighbour: started AFTER the main's stamp (its start ≥ it), its own group — what the drain scan reads env by env; then the go
    let neighbour = null;
    if (placeUnread) { await until(() => fs.existsSync(path.join(ctl, 'pid.json')), 30000, 10); neighbour = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); neighbour.unref(); fs.writeFileSync(placedF, String(neighbour.pid)); fs.writeFileSync(go, ''); }
    if (how === 'race') { await sleep(150); fs.writeFileSync(path.join(ctl, 'stop.json'), JSON.stringify({ sig: 'SIGTERM', at: Date.now(), id: 'leg-race', run: path.basename(ctl) })); }   // r11118: an intent names its run
    else if (how === 'intent') { await until(() => fs.existsSync(path.join(ctl, 'pid.json')), 30000, 10); fs.writeFileSync(path.join(ctl, 'stop.json'), JSON.stringify({ sig: 'SIGTERM', at: Date.now(), id: 'leg-intent', run: path.basename(ctl) })); } // the engine's intent (r11118: naming its run); its group signal never comes
    else { await until(() => { try { return fs.readFileSync(logF, 'utf8').includes('main-exit'); } catch { return false; } }, 30000, 10); if (!wEnd) endOwn(w, `the wrapper of ㊻ ${how}`, 'SIGTERM'); await until(() => stopLines(logOf()).some((l) => !SCAN_WORD.test(l)), 30000, 5); } // while it drains the deaf leftover (the wrapper by its handle); its OWN «stop:» line — never the scan's word
    fs.writeFileSync(rel, ''); // the job ends (intent) / the leftover ends (drain)
    await until(() => wEnd, 30000, 10); await sleep(100); // hang guard, never a verdict
    const ex = readJson(path.join(ctl, 'exit.json')) || {}, all = stopLines(logOf()), line = all.find((l) => !SCAN_WORD.test(l)) || '', first = all[0] || '', scanWords = all.filter((l) => SCAN_WORD.test(l));
    const pl = (() => { try { return fs.readFileSync(logF, 'utf8').trim().split('\n'); } catch { return []; } })();
    if (!heard) endOwn(holder, `the holder of ㊻ ${how}`); // ours, by its handle
    if (neighbour) endOwn(neighbour, `the neighbour of ㊻ ${how}`); // ours, by its handle
    if (!wEnd) endLed(wid, `the wrapper of ㊻ ${how}`);   // it and what it leads (never on a green road)
    return { how, placed: placeUnread, holderHeard: heard, mainBy: ex.mainBy || null, stopBy: ex.stopBy || null, line, first, scanWords, kills: pl.filter((l) => l.startsWith('kill-reaped')), reads: pl.filter((l) => l === 'read-reaped').length };
  };
  const R46 = await Promise.all([one('intent'), one('drain'), one('race'), one('drain', { placeUnread: true })]);
  for (const r of R46) {
    // race (主开发, round 11): ONE of two outcomes — the wrapper found the intent at the end (mainBy ended, said) or the job ended first
    // (no stop at all) — and in both the reaped pid is never read nor signalled
    const named = r.how !== 'race' ? r.mainBy === 'ended' && /its main process had already ended\)$/.test(r.line) : (r.mainBy === 'ended' && r.stopBy === 'intent' && /its main process had already ended\)$/.test(r.line)) || (!r.mainBy && !r.stopBy && !r.line);
    ok(!r.holderHeard && !r.kills.length && !r.reads && named,
      `${r.how === 'intent' ? 'a Stop the job\'s end finds (the intent, then the end)' : r.how === 'race' ? `a Stop racing the job\'s own end (${r.stopBy ? 'the wrapper found the intent at the end' : 'the job ended first — no stop'})` : r.placed ? 'a SIGTERM to the wrapper while it drained, the scan\'s word placed first (r8881)' : 'a SIGTERM to the wrapper while it drained'}: the reaped main's pid never read nor signalled — the holder heard ${r.holderHeard || 'nothing'}, mainBy ${r.mainBy}, «${r.line}»${r.scanWords.length ? ` (its scan's own word beside it: «${r.scanWords[0].slice(0, 100)}»)` : ''} (8ad58d8b: the holder SIGTERMed, «mainBy wrapper»)`, r);
  }
  // THE OLD JUDGE, PLACED (r8881): the plant in force is read in the product's own words — else a NAMED SKIP; then the old judge (the first
  // «stop:» line) reads the scan's word and goes red over a scene whose stop is right — the master run's first try, at will
  const P46 = R46[3], plant46 = P46.scanWords.some((l) => /could not read \d+ process/.test(l));
  if (!plant46) { skip++; ok.say(`  - SKIP the placed drain (r8881): the plant was not in force — its scan said no «could not read 1 process» (${JSON.stringify(P46.scanWords).slice(0, 200)})`); }
  else ok(SCAN_WORD.test(P46.first) && !/its main process had already ended\)$/.test(P46.first) && /its main process had already ended\)$/.test(P46.line), `PLACED (r8881): the drain's scan said its own word first («${P46.first.slice(0, 90)}») — the OLD judge (the first «stop:» line) reads it and goes red; this judge reads the stop's own line «${P46.line.slice(0, 110)}»`, P46);
});

try {
  const runLeg = async (g) => {
    const rec = (c, n, e) => g.rows.push(['row', c, n, e]);
    rec.say = (line) => g.rows.push(['say', line]);
    try { await g.body(rec); } catch (e) { g.rows.push(['row', false, `${g.title.slice(0, 14)}: the leg threw`, String(e && e.stack || e).slice(0, 400)]); }
  };
  const t0 = Date.now();
  await Promise.all(legs.filter((g) => !apart(g) && !alone(g) && !clears(g)).map(runLeg));   // THE CROWD — every leg judged by an order or a fact
  const t1 = Date.now(), tC = [];
  for (const g of legs.filter(clears)) { const s0 = Date.now(); await runLeg(g); tC.push([g.title.replace('§3 REAL ', '').split(' ')[0], Date.now() - s0]); }   // r13503: THE CLEARS, one at a time
  const t1c = Date.now();
  await Promise.all(legs.filter(apart).map(runLeg));   // r8951: THE BOUNDED, after the crowd and the clears — never beside the crowd
  const t1b = Date.now();
  for (const g of legs.filter(alone)) await runLeg(g);   // r11874 (2)(b): THE MEASURE, last and alone
  const t2 = Date.now();
  console.log(`  §T the suite's groups: the crowd ${t1 - t0} ms · THE CLEARS one at a time ${t1c - t1} ms (${tC.map(([h, ms]) => `${h} ${ms}`).join(', ')}) · the bounded ${t1b - t1c} ms · the measure ${t2 - t1b} ms`);
  for (const g of legs) { console.log(g.title); for (const [k, a, b, c] of g.rows) if (k === 'say') console.log(a); else ok(a, b, c); }
  { const heads = APART.map((h) => [h.trim(), legs.filter((g) => g.title.startsWith(h)).length]); ok(heads.every(([, n]) => n === 1), `r8951 THE BOUNDED LEGS RUN APART: ${heads.map(([h]) => h.replace('§3 REAL ', '')).join(' ')} ran after the crowd and the clears, at once among themselves (${t1b - t1c} ms), the other ${legs.filter((g) => !apart(g) && !alone(g) && !clears(g)).length} legs at once before them (${t1 - t0} ms) — each head names exactly one leg`, heads); }
  { const heads = CLEARS.map((h) => [h.trim(), legs.filter((g) => g.title.startsWith(h)).length]); ok(heads.every(([, n]) => n === 1), `r13503 THE CLEARS RUN APART, ONE LEG AT A TIME (a four-core runner's walk of the process table beside the crowd's scenes was cut): ${tC.map(([h, ms]) => `${h} ${ms} ms`).join(' · ')} — ${t1c - t1} ms in all, after the crowd, before the bounded group; ㊿L's six scenes at once inside it (the one crowd left) — each head names exactly one leg`, heads); }
  ok(!SS.expired.length, 'r4341 HARNESS: every wait after a stop or a run\'s end met its fact inside its bound — a process read gone or quiet, the stop\'s answer first; an expiry is NAMED here, never read silently', SS.expired);
} finally {
  // nothing this suite started outlives it — a live job group (a RED run on a base that replays blind) is killed by its stamp, through
  // endRun (B-a2fc: the choke point's group form, then the run's own scope); a leader gone gets nothing — the runs with no scope of
  // their own are COUNTED and the under-kill named in one line
  { let under = 0; for (const E of engines) for (const j of E.jobs.values()) { try { const r = endRun(E._readStamp(j), readJson(path.join(ctlOf(j), 'bound.json')) || {}, null); if (!r.scoped) under++; } catch { } } if (under) console.log(`  · UNDER-KILL, named (r12477 (ii)), at the suite's end: ${under} run(s) with no scope of their own — each group by its stamp only (a leader gone gets nothing), so a process a group left outside it is not signalled here`); }
  // THIS run's scopes only (round 6): another copy's — a lane's fast tier, a reviewer's — are never listed, counted nor killed
  const left = spawnSync('systemctl', ['--user', 'list-units', '--all', '--no-legend', '--plain', `${PREFIX}-*`], { encoding: 'utf8', timeout: 3000 });
  if (userSystemd) ok(left.status === 0 && !String(left.stdout || '').trim(), `no scope this run made (${PREFIX}-*) outlives it (failed ones are reset by the wrapper that read them)`, String(left.stdout || '').trim());
  for (const l of String(left.stdout || '').split('\n')) killScopeOf(l.trim().split(/\s+/)[0]); // said above, then gone — never left running
  // r12302 (7) NOTHING LEFT BEYOND THE PREFIX: the fence read no vibespace* unit before the first scope and the row runs alone, so a
  // vibespace-job-* unit now would be one of this run's wrappers that named its scope by its own pid — a red, named; it is never
  // stopped here (only a unit this run's prefix names is), the kit's own «what stands after it» reads it
  if (userSystemd) {
    const vj = spawnSync('systemctl', ['--user', 'list-units', '--all', '--no-legend', '--plain', 'vibespace-job-*'], { encoding: 'utf8', timeout: 3000 });
    const names = String(vj.stdout || '').split('\n').map((l) => l.trim().split(/\s+/)[0]).filter(Boolean);
    ok(vj.status === 0 && !names.length, 'r12302 NOTHING LEFT: no vibespace-job-* unit stands after the run (the fence read none before its first scope)', vj.status === 0 ? names : `the list was not read (exit ${vj.status})`);
  }
  for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
}

console.log(`\n${pass} passed, ${fail} failed${skip ? `, ${skip} skipped (said above)` : ''}`);
process.exit(fail ? 1 : 0);
