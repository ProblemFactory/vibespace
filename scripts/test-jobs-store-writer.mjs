#!/usr/bin/env node
// test-jobs-store-writer — THE JOBS STORE'S SAVE THROUGH THE STORE WRITER (lane lg-store-writes, B-0248 U4; B-574d's jobs slice and its
// follows), over the REAL engine: jobs.json and job-notifications.json are never written on the main thread at a change; what an act answers
// before its landing, a start that waits for the disk and what becomes of it, one answer, one count, one clock. Out of test-jobs-triage, word
// for word with its mark §U4 (lane bl-jobs, 2026-12-22, 主开发 r15728: that suite still read 12210 ms alone and quiet without the archive's
// scenes, run baa621109-20261222212354-box; the quick tier's bound is ten seconds). A scratch dataDir a scene, one clock taken at start.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { trackedFiles } from './tracked-files.mjs';   // 主开发 r10206: the readers' search lists files by git (test-architecture §96)
import { heldEnds } from './lib/held-ends.mjs';
import { armWatchdog } from './suite-watchdog.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require(path.join(ROOT, 'src/jobs.js'));
const M = require(path.join(ROOT, 'src/job-model.js'));
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)) : '')); } };
const { endKnown } = heldEnds((n, e) => ok(false, n, e));
const H = 3600e3, D = 86400e3;
const T0 = Date.now(); // the ONE clock; everything below is relative to it
const dirs = [];
const mkDir = (name) => { const d = scratch(name); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(path.join(d, 'bin'), { recursive: true }); dirs.push(d); return d; };
const cleanup = () => { for (const d of dirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
// THE LOOP IS HELD, as a hub's sockets hold it (in test-jobs-triage a sleeping child held it): the engine's own timers keep no process alive;
// the suite's own clock names the scene a hang stands in
setInterval(() => { }, 30e3); armWatchdog({ capMs: 120e3 });
const SWu4 = require(path.join(ROOT, 'src/store-writer.js'));
const policy = { doneAfterHours: 24, failedAfterDays: 7 };

console.log('§U4 lane lg-store-writes (B-0248): THE STORE\'S SAVE GOES THROUGH THE STORE WRITER — jobs.json and job-notifications.json are never written on the main thread at a change');
{
  const ACC = { view: 'all', control: 'all' };
  const seedRec = (id) => ({ id, kind: 'task', name: 'u4 ' + id.slice(-2), state: 'done', owner: {}, access: ACC, runs: [{ startedAt: T0 - H - 1000, endedAt: T0 - H, exit: 0 }], createdAt: T0 - H - 1000 });   // ended an hour ago: never archived by the boot sweep's 24 h policy, however slow the box
  /** a store writer stand-in: it lands NOTHING until told (land / flushSync), records every hand-off */
  const standIn = ({ autoLand = false } = {}) => {
    const r = { dirties: [], durables: [], flushes: [], owed: new Map(), exitAt: null };
    r.dirty = (f, o) => { r.dirties.push({ f: path.basename(f), name: o.name, rank: o.rank, urgent: !!o.urgent, dirMode: o.dirMode, exclusive: !!o.exclusive, mode: o.mode, answers: !!o.answers, produce: o.produce }); r.owed.set(f, o); };
    r.removals = []; r.waitingRemovals = [];
    r.removeNow = (x) => { try { fs.unlinkSync(x.file); x.done = { removed: true, why: null }; } catch (e) { x.done = { removed: false, why: e && e.code === 'ENOENT' ? 'absent' : String((e && e.code) || e) }; } };
    r.removeAfter = (f, o = {}) => { const x = { file: f, after: o.after || [] }; r.removals.push({ f: path.basename(f), after: x.after.map((y) => path.basename(y)) }); if (x.after.some((y) => r.owed.has(y))) r.waitingRemovals.push(x); else r.removeNow(x); return Promise.resolve(x.done || { removed: false, why: 'waiting' }); };   // 主开发 r9665: feature two — recorded, and done as the writer does it
    r.forgets = []; r.forget = (f) => { r.forgets.push(path.basename(f)); r.owed.delete(f); const st = r.steps.get(f) || []; r.steps.delete(f); for (const step of st) { try { step(); } catch { } } };   // 主开发 r10007 (R1): as the real writer's forget — every step riding the file RUNS (as landed)
    r.durable = (f) => { r.durables.push(path.basename(f)); return Promise.resolve(true); };
    // the writer's synchronous answer road (the U4/U5 cure): records what it was asked, answers `r.answer` IN PLACE
    r.answer = true; r.waits = [];
    r.whenDurable = (files, o, ans) => { r.waits.push({ files: files.map((f) => path.basename(f)), timeoutMs: o && o.timeoutMs }); const v = r.answer; if (ans) ans(v); return Promise.resolve(v); };
    r.pending = (f) => r.owed.has(f);
    // 主开发 r9737 (B-574d unit 2): as the writer — a store asking dirMode gets its folder; a step riding a file's landing runs at it
    r.steps = new Map();
    r.autoLand = autoLand;   // B-574d family (4) (主开发 r11620): a disk that answers at once — a step riding an owed store lands it in place
    r.afterLanding = (f, step) => { if (!r.owed.has(f)) { try { step(); } catch { } return Promise.resolve({ landed: true }); } if (!r.steps.has(f)) r.steps.set(f, []); r.steps.get(f).push(step); if (r.autoLand) r.flushSync([f]); return Promise.resolve({ landed: !r.owed.has(f) }); };
    r.flushSync = (files) => { r.flushes.push(files.map((f) => path.basename(f)).join('+')); for (const f of files) { const o = r.owed.get(f); if (!o) continue; if (o.dirMode != null) fs.mkdirSync(path.dirname(f), { recursive: true, mode: o.dirMode }); fs.writeFileSync(f, o.produce()); r.owed.delete(f); if (o.onWritten) o.onWritten(true, null); const st = r.steps.get(f) || []; r.steps.delete(f); for (const step of st) { try { step(); } catch { } } } for (const x of r.waitingRemovals.splice(0)) { if (x.after.some((y) => r.owed.has(y))) r.waitingRemovals.push(x); else r.removeNow(x); } return { written: files, left: [] }; };
    r.land = () => r.flushSync([...r.owed.keys()]);
    r.exitStartedAt = () => r.exitAt;
    return r;
  };
  const scene = (JMod, tag) => {
    const d = mkDir('jobs-triage-u4-' + tag), F = path.join(d, 'jobs.json');
    fs.writeFileSync(F, JSON.stringify([seedRec('jb-0248a401')]));
    const rec = standIn();
    const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: rec });
    J.init();
    const before = fs.readFileSync(F, 'utf-8');
    const job = J.jobs.get('jb-0248a401');
    job.name = 'u4 renamed'; J._touch(job); J._save();   // a direct save (an act)
    return { d, F, rec, J, job, unchanged: fs.readFileSync(F, 'utf-8') === before };
  };
  const a = scene({ JobManager }, 'moved');
  const acts = a.rec.dirties.slice();
  ok(gateOf(a.unchanged) && gateOf(acts.some((x) => x.f === 'jobs.json' && x.name === 'jobs.write' && x.rank === 0)) && gateOf(acts.some((x) => x.f === 'job-notifications.json' && x.name === 'jobs-notifs.write' && x.rank === 0))
    && gateOf(acts.every((x) => x.urgent)) && a.rec.durables.length === 0,
    'U4: a direct save (an act) hands jobs.json and job-notifications.json to the writer by name, rank 0 + URGENT (the writer\'s own flag — the U4/U5 cure: no durable() timer asked at a save) — the file is NOT written on the main thread at the change', { unchanged: a.unchanged, acts, durables: a.rec.durables });
  a.rec.dirties.length = 0; a.rec.durables.length = 0;
  a.J._dirty = true; a.J._save({ paced: true });   // the 2 s tick
  ok(a.rec.dirties.length === 2 && gateOf(a.rec.dirties.every((x) => x.rank === undefined && !x.urgent)) && a.rec.durables.length === 0, 'U4: the 2 s tick hands both files PACED — no rank, not urgent, no durable()', a.rec.dirties);
  // THE CENSUS CURE (主开发 19:44Z, the last hunt's findings 1 and 2): A NOTICE STASHED ANYWHERE MARKS ITS STORE URGENT AT THE STASH —
  // a stashed notice (here: the 2 s tick's paced hand-off already owed) makes job-notifications.json the writer's NEXT write (rank 0,
  // urgent): never left to the paced tick (a kill before it lost the only copy). RED (anchored): the stash without its mark
  const stashMark = (JMod, tag) => {
    const sc = scene(JMod, 'stash-' + tag);
    sc.rec.dirties.length = 0;
    sc.J._stashNotif('cid-stash01', sc.job, { what: 'its end', at: Date.now() }, 'a stand-in rate floor');
    const marks = sc.rec.dirties.filter((x) => x.f === 'job-notifications.json');
    try { sc.J.shutdown(); } catch { }
    return { marks, urgent: marks.some((x) => x.rank === 0 && x.urgent && x.name === 'jobs-notifs.write') };
  };
  const sm = stashMark({ JobManager }, 'real');
  ok(verdictOf(sm.urgent), 'THE CENSUS CURE (findings 1, 2): a notice STASHED marks job-notifications.json urgent AT THE STASH (rank 0) — the writer\'s next write, never the paced tick\'s', sm.marks);
  const MJS = mutantCopies('jobs-stash-urgent', ROOT);
  const smx = stashMark(MJS.load('src/jobs.js', anchored(fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), '    this._notifsUrgent();   // THE STASH MARKS ITS STORE URGENT', '    // MUTANT: no urgent mark   // THE STASH MARKS ITS STORE URGENT', 'the stash marks its store'), 'stash-unmarked'), 'mut');
  ok(!smx.urgent, 'CONTROL (a stash without its urgent mark, in a copy): nothing hands the notices to the writer at the stash — red', smx.marks);
  for (const rr of copiesCensus(MJS.files, MJS.dir, ROOT, { minCopies: 1, label: 'stash-urgent ' })) ok(verdictOf(rr.pass), rr.name + (rr.pass ? '' : ' — ' + rr.detail));
  const bytes = JSON.parse(a.rec.owed.get(a.F).produce());
  ok(bytes.length === 1 && bytes[0].name === 'u4 renamed' && !JSON.stringify(bytes).includes('"_'), 'U4: the bytes are the records when the write is due — a later change rides the same write, runtime-only `_` keys never persisted', bytes);
  // a new engine in the same process while the writes are owed: its load lands them first
  const flushes0 = a.rec.flushes.length;
  // (the first engine stays up — a suite's restart in the same process)
  const B = new JobManager({ dataDir: a.d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: a.rec });
  B._load();
  ok(a.rec.flushes.length === flushes0 + 1 && a.rec.flushes[flushes0] === 'jobs.json+job-notifications.json' && gateOf(B.jobs.get('jb-0248a401')) && B.jobs.get('jb-0248a401').name === 'u4 renamed', 'U4: an engine made AGAIN while the store is owed lands exactly those two files first, then reads them', { flushes: a.rec.flushes });
  // the hub's exit: the store lands at the writer's exit flush — the lock goes only once jobs.json holds it
  a.J._touch(a.job); a.J._save({ paced: true });
  a.rec.exitAt = 1;
  a.J.shutdown();
  const lockAtExit = fs.existsSync(a.J.lockFile);
  a.rec.land();
  const lockAfter = fs.existsSync(a.J.lockFile);
  ok(gateOf(lockAtExit) && !lockAfter, 'U4: at the hub\'s exit the lock stays until jobs.json has landed (the writer\'s exit flush), then it goes', { lockAtExit, lockAfter });
  // a shutdown OUTSIDE the hub's exit (a suite's engine): the store lands now, then the lock goes
  const c = scene({ JobManager }, 'down');
  c.J.shutdown();
  ok(!c.rec.pending(c.F) && JSON.parse(fs.readFileSync(c.F, 'utf-8'))[0].name === 'u4 renamed' && !fs.existsSync(c.J.lockFile), 'U4: a shutdown outside the hub\'s exit lands the store at once (the next engine reads it), then removes the lock', { lock: fs.existsSync(c.J.lockFile) });
  let done = false; const p = c.J.persisted().then((v) => { done = v; }); await p;
  ok(done === true, 'U4: persisted() — what an act\'s route waits on — resolves with the writer\'s answer for both files (the real writer\'s whenDurable: test-store-writer-r4 ⑨ (c))');
  c.rec.answer = false;
  const notSaved = await c.J.persisted();
  ok(notSaved === false, 'U4: persisted() answers FALSE when a write did not land (the route says notOnDisk — the act stays applied in memory)');
  // the U4/U5 cure: the route's answer rides the writer's SYNCHRONOUS road (called in place, never a microtask later — the
  // hub's exit leaves in its flush's own run), for BOTH files, bounded UNDER the CLI's write budget (a stalled mount answers
  // «notOnDisk» before the command gives up — never a reset that makes an agent repeat a create)
  const BUDGET_W = require(path.join(ROOT, 'src/cli-call.js')).BUDGETS.write;
  let inPlace = null; c.J.persisted((v) => { inPlace = v; });
  ok(inPlace === false && c.rec.waits.length >= 3 && verdictOf(c.rec.waits.every((w) => w.files.join('+') === 'jobs.json+job-notifications.json' && w.timeoutMs > 0 && w.timeoutMs < BUDGET_W)),
    `U4 cure: persisted(answer) answers IN PLACE through the writer's whenDurable — both files, bounded under the CLI's ${BUDGET_W / 1000} s write budget (src/cli-call.js)`, c.rec.waits);
  // a CLAIM (a hand-over's stamp) is HANDED at once, the loop waits for none of it (B-574d); what must not go before it asks the
  // writer off the loop, for that one file and inside its own bound (whenClaimOnDisk) — the exactly-once law (verify r2)
  const k = scene({ JobManager }, 'claim');
  k.J.pendingNotifs.set('conv-u4', [{ jobId: 'jb-0248a401', what: 'done', at: T0 }]);
  const flushesK = k.rec.flushes.length, waitsK = k.rec.waits.length;
  k.J.claimNotifs('conv-u4', k.J.pendingNotifs.get('conv-u4'), 'ho-u4');
  const handedK = k.rec.pending(path.join(k.d, 'job-notifications.json')) && k.rec.flushes.length === flushesK;
  const saysK = await k.J.whenClaimOnDisk({ timeoutMs: 1234 }), askedK = k.rec.waits.slice(waitsK);
  k.rec.answer = false; const notK = await k.J.whenClaimOnDisk({ timeoutMs: 1234 }); k.rec.answer = true;
  k.rec.land();
  const claimedOnDisk = (() => { try { return (JSON.parse(fs.readFileSync(path.join(k.d, 'job-notifications.json'), 'utf-8'))['conv-u4'] || [])[0].ho === 'ho-u4'; } catch { return false; } })();
  ok(verdictOf(handedK) && saysK.landed === true && notK.landed === false && gateOf(askedK.length === 1 && askedK[0].files.join('+') === 'job-notifications.json' && askedK[0].timeoutMs === 1234) && gateOf(claimedOnDisk), 'U4: a notifications CLAIM is handed at once and the main thread waits for none of it; whoever must not go before it hears from the writer whether its one file is on disk, inside its own bound', { handedK, saysK, notK, askedK, claimedOnDisk });
  k.J.shutdown();
  // 主开发 r9737 (B-574d unit 2) — A START's ONE WAIT, its stall PLACED (a stand-in writer that holds jobs.json), never load. The
  // release refused a start whose record missed the bound (the U4/U5 cure). THE LAW NOW: AT THE BOUND THE START IS TOLD THE TRUTH —
  // «waiting for the disk», no child, no throw, its run marked — and its child is spawned ONCE at its spec's landing (the record
  // first, then the spec); the hub STOPPING refuses it by name (nothing of it reaches the disk). Each red: the release's code (a copy
  // refusing at the bound), and a copy spawning before the landing. The engine's own lock lands (the stall is the start's)
  const stalled = (how) => {
    const r = standIn(), landing = r.flushSync;
    r.unstall = () => { r.flushSync = landing; };   // the storage answers again: the next flush lands (each store's onWritten, the steps riding it)
    // the writer's word on what it has IN FLIGHT: jobs.json's write, held (no write of it landed) — the «same write» test
    r.stats = () => [...r.owed.keys()].map((f) => ({ file: f, name: r.owed.get(f).name, inflight: path.basename(f) === 'jobs.json', writes: 0 }));
    r.flushSync = (files) => { if (files.every((f) => path.basename(f) === 'jobs.lock')) return landing(files); r.flushes.push(files.map((f) => path.basename(f)).join('+')); return how === 'deferred' ? { written: [], left: [], deferred: true } : { written: [], left: files.map((f) => ({ file: f, name: 'jobs.write', why: 'its write was still held by the storage at the bound (30.0 s)' })) }; };
    return r;
  };
  const landAll = (rec) => { rec.unstall(); for (let i = 0; i < 4 && rec.owed.size; i++) rec.land(); };
  // B-574d family (4) (主开发 r11620): a start waits on nothing — its answer (the run's ONE answer) is AWAITED: at its bound (these engines'
  // bound is 0 ms: «waiting for the disk» the next turn), at its spawn, or at an ender; `ms` bounds a red copy that never answers
  const answerOf = (J, job, ms = 1000) => Promise.race([J.startAnswer(job, 0), new Promise((r) => setTimeout(() => r(null), ms))]);
  // the ONE end of these scenes: the wrapper the scene's own start asked for, by the number AND start its starter answered (the run keeps both, B-a2fc);
  // a process with no such answer is not signalled and reddens
  const killKid = (job) => { const run = ((job && job.runs) || []).filter((r) => r.startPid).pop(), pid = run ? run.startPid : job && job.proc && job.proc.pid; if (pid) endKnown({ pid, starttime: run ? run.startStarttime ?? null : null }, 'a started job\'s wrapper'); };
  const wordsOf = (J, job) => (J.events.filter((e) => e.jobId === job.id).pop() || {}).what || '';
  const spawnScene = async (JMod, tag, rec, { stop = false } = {}) => {
    const d = mkDir('jobs-triage-u4-spawn-' + tag), F = path.join(d, 'jobs.json');
    fs.writeFileSync(F, JSON.stringify([{ ...seedRec('jb-0248a402'), cmd: { argv: ['/bin/true'], cwd: d }, ack: 1234 }]));
    const said = [];
    const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...x) => said.push(x.join(' ')), archivePolicy: () => policy, writer: rec, startBoundMs: stop ? 60000 : 0 });
    J.init();
    const job = J.jobs.get('jb-0248a402'), runs0 = (job.runs || []).length;
    let threw = null; try { J._spawn(job, 'manual'); } catch (e) { threw = e.message; }
    if (stop) J.shutdown();   // the hub stopping while the start waits within its bound (the exit's hand-over)
    const a = threw ? null : await answerOf(J, job);
    if (!threw && a && a.error) threw = a.error;   // a refusal is now the start's answer, no longer a throw
    const last = (job.runs || [])[job.runs.length - 1];
    return { J, job, threw, answer: a, state: job.state, proc: job.proc || null, spawned: !!(last && last.spawnedAt), diskWait: !!(last && last.diskWait), runs: (job.runs || []).length - runs0, said: said.filter((l) => /waiting for the disk|the run's intent/.test(l)), ack: job.ack, words: wordsOf(J, job) };
  };
  const jsrcSp = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const MCsp = mutantCopies('jobs-triage-u4-spawn', ROOT);
  // the release's code: a start whose record misses the bound is REFUSED (never run by itself later: a person's start fails)
  const Release = MCsp.load('src/jobs.js', anchored(jsrcSp, "    run.diskWait = true; run._waitsHere = true;", "    job.runs.pop(); job.state = trigger === 'manual' || !stateBefore || stateBefore === 'starting' ? 'failed' : stateBefore; this._touch(job, { what: `not started (${trigger}): its run could not be recorded on disk first — no process was started`, alarm: true }); this._save(); throw Object.assign(new Error(`not started (${trigger}): its run could not be recorded on disk first — no process was started`), { code: 'EVSNOTONDISK' });\n", 'the release: a start refused at the bound'), 'release-refuses');
  // a copy spawning BEFORE the landing (the check gone: a child over a record and a spec the disk does not hold)
  const First = MCsp.load('src/jobs.js', anchored(jsrcSp, "    const landed = () => { if (!run.cancelled) this._spawnLanded(job, run, go, trigger); };\n", "    const landed = () => { if (!run.cancelled) this._spawnLanded(job, run, go, trigger); }; go();   /* RED: the child before the landing */\n", 'the landing before the child'), 'spawned-first');
  const heldLeg = async (JMod, tag) => {
    const rec = stalled('held'), sc = await spawnScene(JMod, tag, rec);
    const waited = { threw: sc.threw, state: sc.state, proc: sc.proc, spawned: sc.spawned, diskWait: sc.diskWait, runs: sc.runs, words: sc.words, said: sc.said.length };
    landAll(rec);
    await sc.J.startAnswer(sc.job, 0);
    const out = { waited, state: sc.job.state, proc: sc.job.proc || null, runs: (sc.job.runs || []).length, spawned: (sc.job.runs || []).filter((r) => r.spawnedAt).length };
    killKid(sc.job);
    sc.J.shutdown();
    return out;
  };
  const hl = await heldLeg({ JobManager }, 'held');
  ok(!hl.waited.threw && hl.waited.state === 'starting' && !hl.waited.proc && !hl.waited.spawned && hl.waited.diskWait && hl.waited.runs === 1 && hl.waited.said === 1 && gateOf(/^waiting for the disk: its run is not on disk yet \(its write was still held by the storage at the bound \(\d+\.\d s\)\) — it starts once, when the storage answers$/.test(hl.waited.words)) && hl.state === 'up' && !!hl.proc && hl.spawned === 1,
    'r9737 (b): AT THE BOUND THE START IS TOLD THE TRUTH — «waiting for the disk» (no child, no throw, its run marked, the wait said once) — and its child is spawned ONCE at its spec\'s landing (the record\'s first)', hl);
  const hr = await heldLeg(Release, 'held-release');
  ok(!!hr.waited.threw && hr.state !== 'up' && !hr.proc, 'RED (the release\'s code): the start refused at the bound — and nothing starts it at the landing (the law above bites)', hr);
  const hf = await heldLeg(First, 'held-first');
  ok(hf.waited.spawned, 'RED (spawned first): a child asked over a record and a spec the disk does not hold yet (the law above bites)', hf);
  {
    const s1 = await spawnScene({ JobManager }, 'deferred', stalled('held'), { stop: true });
    ok(gateOf(/^not started \(manual\): its run could not be recorded on disk first/.test(s1.threw || '')) && gateOf(/start it again once the storage answers$/.test(s1.threw || '')) && s1.state === 'failed' && !s1.proc && s1.runs === 0 && s1.ack === 1234,
      'r9737: the hub STOPPING (deferred to the exit\'s flush) ⇒ the start REFUSED by name and its door («start it again»), the record failed, its run taken back (nothing of it reaches the disk), its ack untouched, said once', { threw: s1.threw, state: s1.state, proc: s1.proc, runs: s1.runs, said: s1.said });
    s1.J.shutdown();
  }
  // a cron fire at the bound: its child WAITS for the disk (said), the schedule moves to its NEXT slot — the next tick fires nothing again
  // (no second child, no second wait). RED: the release's code (the fire refused: its child failed)
  const cronScene = async (JMod, tag) => {
    const d = mkDir('jobs-triage-u4-cron-' + tag), F = path.join(d, 'jobs.json'), rec = stalled('held');
    const due = Date.now() - 1000;
    fs.writeFileSync(F, JSON.stringify([{ id: 'jb-0248a403', kind: 'cron', name: 'u4 cron', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: d } } }, nextFireAt: due, runs: [], createdAt: T0 - H }]));
    const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: rec, startBoundMs: 0 });
    J.init();   // its first cron tick begins inside init: the fire, at the bound
    for (let i = 0; i < 400 && J._tickWaits; i++) await new Promise((r) => setTimeout(r, 5));   // …and ends behind its wait: a tick asked before that would do nothing, whatever the slot says
    const cron = J.jobs.get('jb-0248a403'), child = [...J.jobs.values()].find((x) => x.cronParent === 'jb-0248a403') || null;
    return { J, rec, cron, child, due, next: cron.nextFireAt };
  };
  const c1 = await cronScene({ JobManager }, 'cure');
  const flushesAfterFire = c1.rec.flushes.length;
  await c1.J._cronTick();
  const kids1 = [...c1.J.jobs.values()].filter((x) => x.cronParent === 'jb-0248a403').length, cw = c1.child && (c1.child.runs || [])[c1.child.runs.length - 1];
  const tickFlushes = c1.rec.flushes.slice(flushesAfterFire);
  ok(gateOf(c1.child) && c1.child.state === 'starting' && !!(cw && cw.diskWait) && !c1.child.proc && c1.next > Date.now() && !tickFlushes.some((x) => /spec\./.test(x)) && kids1 === 1,
    'r9737: a cron fire at the bound ⇒ its child WAITS for the disk (no process, said); the schedule moves to its NEXT slot — the next tick fires nothing again (no second child, no spec of a second start; the tick\'s own held slot may ask its record again, as the release does)', { child: c1.child && c1.child.state, diskWait: cw && cw.diskWait, next: c1.next, due: c1.due, tickFlushes, kids: kids1 });
  c1.J.shutdown();
  const c2 = await cronScene(Release, 'release');
  ok(!!c2.child && c2.child.state === 'failed', 'RED (the release\'s code): the fire at the bound is refused — its child failed (the law above bites)', { child: c2.child && c2.child.state });
  c2.J.shutdown();
  {
    // a supervised service's boot replay at the bound WAITS for the disk; a person's Start meanwhile is told the same — never «already
    // running», never a second run, never a second wait. RED: the release's code (the replay refused, the service down)
    const svcScene = (JMod, tag) => {
      const d = mkDir('jobs-triage-u4-svc-' + tag), F = path.join(d, 'jobs.json'), rec = stalled('held');
      fs.writeFileSync(F, JSON.stringify([{ id: 'jb-0248a404', kind: 'service', name: 'u4 svc', state: 'down', desiredUp: true, owner: {}, access: ACC, cmd: { argv: ['/bin/true'], cwd: d }, runs: [], supervise: { consecutiveFails: 0, parkedAt: null }, createdAt: T0 - H }]));
      const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: rec, startBoundMs: 0 });
      J.init();   // the boot's replay of a 'down' service, at the bound
      const svc = J.jobs.get('jb-0248a404'), st1 = svc.state, f1 = rec.flushes.length;
      const r2 = J.start(svc);
      const out = { st1, r2, runs: (svc.runs || []).length, flushes: rec.flushes.length - f1, state: svc.state };
      J.shutdown();
      return out;
    };
    const v1 = svcScene({ JobManager }, 'cure');
    ok(v1.st1 === 'starting' && !!v1.r2 && v1.r2.pending === true && gateOf(/^waiting for the disk(: | — )/.test(v1.r2.words || '')) && v1.runs === 1 && v1.flushes === 0,
      'r9737: a service\'s boot replay at the bound WAITS for the disk; a person\'s Start meanwhile is told the same (pending, «waiting for the disk») — no second run, no second wait', v1);
    const v2 = svcScene(Release, 'release');
    ok(v2.st1 === 'down', 'RED (the release\'s code): the replay refused at the bound — the service stays down (the law above bites)', v2);
  }
  // the replay that waited STARTS ONCE at the landing; its words name the wait. RED: the release's code (its words «not started»)
  const backScene = async (JMod, tag) => {
    const d = mkDir('jobs-triage-u4-back-' + tag), F = path.join(d, 'jobs.json'), rec = stalled('held'), said = [];
    fs.writeFileSync(F, JSON.stringify([{ id: 'jb-0248a405', kind: 'service', name: 'u4 back', state: 'down', desiredUp: true, owner: {}, access: ACC, cmd: { argv: ['/bin/true'], cwd: d }, runs: [], supervise: { consecutiveFails: 0, parkedAt: null }, createdAt: T0 - H }]));
    const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...x) => said.push(x.join(' ')), archivePolicy: () => policy, writer: rec, startBoundMs: 0 });
    J.init();   // the boot's replay: at the bound (the store held)
    const svc = J.jobs.get('jb-0248a405'), st1 = svc.state;
    await answerOf(J, svc); const words = wordsOf(J, svc);
    landAll(rec);   // the storage answers: the record lands, then the spec
    await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r));
    await J.startAnswer(svc, 0);   // the start is ASKED of the starter at the landing — its answer is the fact
    return { J, st1, words, state: svc.state, proc: svc.proc || null, runs: svc.runs, spawned: (svc.runs || []).filter((r) => r.spawnedAt).length };
  };
  const b1 = await backScene({ JobManager }, 'cure');
  ok(b1.st1 === 'starting' && gateOf(/^waiting for the disk: its run is not on disk yet \(.*\) — it starts once, when the storage answers$/.test(b1.words)) && b1.state === 'up' && !!b1.proc && b1.spawned === 1,
    'r9737: a service whose boot replay waited for the disk says so — and IS started, once, at the landing', { st1: b1.st1, words: b1.words, state: b1.state, proc: b1.proc, spawned: b1.spawned });
  killKid(b1);
  b1.J.shutdown();
  const b2 = await backScene(Release, 'release');
  ok(!/^waiting for the disk: /.test(b2.words), 'RED (the release\'s code): the replay refused at the bound, its words «not started» (the law above bites)', { words: b2.words, state: b2.state });
  killKid(b2);
  b2.J.shutdown();
  // a refused ONE-SHOT's words name its door (the hub stopping: a one-time schedule does not come back by itself — schedule it again)
  {
    const d = mkDir('jobs-triage-u4-at'), F = path.join(d, 'jobs.json'), rec = stalled('held');
    fs.writeFileSync(F, JSON.stringify([{ id: 'jb-0248a406', kind: 'cron', name: 'u4 at', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { at: Date.now() - 1000 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: d } } }, nextFireAt: Date.now() - 1000, runs: [], createdAt: T0 - H }]));
    const J = new JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: rec, startBoundMs: 60000 });
    J.init();
    J.shutdown();   // the hub stopping while the fire's child waits within its bound: refused by name, its schedule's road
    const cron = J.jobs.get('jb-0248a406'), words = wordsOf(J, cron);
    ok(cron.state === 'failed' && cron.desiredUp === false && verdictOf(/a one-time schedule does not come back by itself: schedule it again \(vibespace-job run … --at "\+5m", or a new time\) if it still matters$/.test(words)),
      'r9737: a ONE-SHOT refused (the hub stopping) is parked and its words name the door — schedule it again (vibespace-job run … --at)', { state: cron.state, desiredUp: cron.desiredUp, words });
  }
  // ── 主开发 r9665 / r9737 — B-574d's jobs slice, UNIT 2's own laws, each with its red (the release's road where it differs) ──
  const JSU2 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8'), MCu2 = mutantCopies('jobs-triage-u2', ROOT);
  const u2copy = (from, to, why, tag) => MCu2.load('src/jobs.js', anchored(JSU2, from, to, why), tag);
  const u2world = (tag, seed) => { const d = mkDir('jobs-triage-u2-' + tag); fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(seed(d))); return d; };
  const u2task = (id) => (d) => [{ ...seedRec(id), cmd: { argv: ['/bin/true'], cwd: d } }];
  const u2engine = (JMod, d, rec, said = [], deps = {}) => { const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...x) => said.push(x.join(' ')), archivePolicy: () => policy, writer: rec, startBoundMs: 0, ...deps }); J.init(); return J; };
  {
    // (1) LANDED INSIDE THE BOUND: the record and the spec in the ONE wait — the child now; the spec ONE store of the writer (an exclusive
    // create 0600 in its run folder made exactly 0700, on the answer lane), its bytes (the call token) DROPPED once landed. REDS: a copy
    // without the folder's mode (the release made it on the loop); a copy that keeps the token in memory after the landing
    const landedScene = async (JMod, tag) => {
      const d = u2world('landed-' + tag, u2task('jb-0574d201')), rec = standIn({ autoLand: true }), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d201');
      let threw = null; try { J._spawn(job, 'manual'); } catch (e) { threw = e.message; }
      const run = job.runs[job.runs.length - 1], sp = rec.dirties.find((x) => x.name === 'jobs-spec.write') || null;
      const out = { threw, spawned: !!run.spawnedAt, diskWait: !!run.diskWait, spec: sp && { f: sp.f, dirMode: sp.dirMode, exclusive: sp.exclusive, mode: sp.mode, answers: sp.answers }, tokenAfter: sp ? sp.produce() : 'no spec store', specFile: sp ? fs.existsSync(path.join(J._ctlDir(job, run.startedAt), sp.f)) : false };
      await J.startAnswer(job, 0); killKid(job); J.shutdown();
      return out;
    };
    const l1 = await landedScene({ JobManager }, 'cure');
    ok(!l1.threw && l1.spawned && !l1.diskWait && !!l1.spec && /^spec\.\d+\.json$/.test(l1.spec.f) && l1.spec.dirMode === 0o700 && l1.spec.exclusive && l1.spec.mode === 0o600 && l1.spec.answers && l1.specFile && l1.tokenAfter === null,
      'r9665 (4) / r9737 (a): LANDED INSIDE THE ONE WAIT — the child at once; the spec is ONE store of the writer (exclusive 0600, its run folder made EXACTLY 0700 by the writer, the answer lane), on disk before the child, its bytes (the call token) dropped once landed', l1);
    const l2 = await landedScene(u2copy("dirMode: 0o700, exclusive: true,", 'exclusive: true,', 'the spec\'s folder mode', 'no-dirmode'), 'red-dirmode');
    ok(!!l2.spec && l2.spec.dirMode !== 0o700, 'RED (no folder mode — the release made the folder on the loop, then chmod): the spec\'s store asks no exact folder (the law above bites)', l2.spec);
    const l3 = await landedScene(u2copy("      if (ok) { st.bytes = null; run._specLanded = true;", '      if (ok) { run._specLanded = true;', 'the token dropped at the landing', 'keeps-token'), 'red-token');
    ok(typeof l3.tokenAfter === 'string' && l3.tokenAfter.includes('jbt_'), 'RED (the bytes kept): the call token stays in the hub\'s memory after its spec landed (the law above bites)', { kept: typeof l3.tokenAfter === 'string' });
  }
  {
    // (2) REFUSED: a name already at the spec path — the writer's exclusive create refuses it (EEXIST, for good): the start REFUSED BY
    // NAME, nothing written over, never run later. RED: a copy whose start waits on (the refusal taken for a held write)
    const refusedScene = async (JMod, tag) => {
      const d = u2world('refused-' + tag, u2task('jb-0574d202')), rec = standIn({ autoLand: true }), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d202');
      const landing = rec.flushSync;
      rec.whyNotDurable = (f) => (/spec\./.test(path.basename(f)) ? { why: 'failed', code: 'EEXIST' } : null);
      rec.flushSync = (files) => { const sp = files.filter((f) => /spec\./.test(path.basename(f))); if (!sp.length) return landing(files); for (const f of sp) { const o = rec.owed.get(f); rec.owed.delete(f); if (o && o.onWritten) o.onWritten(false, Object.assign(new Error('EEXIST: file already exists'), { code: 'EEXIST' })); } return { written: [], left: sp.map((f) => ({ file: f, name: 'jobs-spec.write', why: 'the write failed (EEXIST; 0 attempts)' })) }; };
      const runs0 = (job.runs || []).length;
      let threw = null; try { J._spawn(job, 'manual'); } catch (e) { threw = e.message; }
      { const a = await answerOf(J, job, 300); if (!threw && a && a.error) threw = a.error; }   // the refusal is the start's answer (r11620)
      const out = { threw, state: job.state, runs: (job.runs || []).length - runs0, spawned: (job.runs || []).some((r) => r.spawnedAt), forgot: rec.forgets.slice() };
      rec.flushSync = landing; rec.land(); await new Promise((r) => setImmediate(r));
      out.later = (job.runs || []).some((r) => r.spawnedAt);
      J.shutdown();
      return out;
    };
    const f1 = await refusedScene({ JobManager }, 'cure');
    ok(gateOf(/^not started \(manual\): its spec could not be written \(EEXIST: a file of its name was already there — not ours to write over\) — no process was started; start it again once the storage answers$/.test(f1.threw || '')) && f1.state === 'failed' && f1.runs === 0 && !f1.spawned && !f1.later && f1.forgot.some((x) => /^spec\./.test(x)),
      'r9665 / r9737 (b): A SPEC THE WRITER REFUSES FOR GOOD (EEXIST) ⇒ the start REFUSED BY NAME, its run taken back, its store forgotten — and it never runs later', f1);
    const f2 = await refusedScene(u2copy("    if (run._answer && !run._answer.done) { this._takenBack(job, run, `its spec could not be written (${this._specRefusal(specPath, { why: (err && err.code) || '' }) || (err && (err.code || err.name)) || 'refused'})`); return; }   // r11620: within its bound — refused by name, its record as it was (U4/U5); r14809: these words reach the owner conversation and a press an agent can make — the code, else the name\n", '', 'the spec\'s refusal read within the bound', 'no-refusal'), 'red');
    ok(f2.runs === 1 && !/start it again once the storage answers$/.test(f2.threw || ''), 'RED (the refusal within the bound not read, in a copy): the run is NOT taken back — the record not as it was, the press not told its door (the law above bites)', f2);
  }
  {
    // (3) A STOP IN BETWEEN — (a) the hub's own stop: a start still waiting is taken back BEFORE the exit's flush (its run gone from the
    // record, its spec forgotten, said); (b) a HARD KILL: its record's mark (diskWait) on disk — the next boot says it NOT STARTED by name,
    // removes its spec, starts nothing. REDS: the release's road (nothing takes it back; the boot's old words)
    const stopScene = async (JMod, tag) => {
      const d = u2world('stop-' + tag, u2task('jb-0574d203')), rec = stalled('held'), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d203'), runs0 = (job.runs || []).length;
      try { J._spawn(job, 'manual'); } catch { }
      await answerOf(J, job);   // past its bound («waiting for the disk»)
      J.shutdown();
      return { runs: (job.runs || []).length - runs0, state: job.state, words: wordsOf(J, job), forgot: rec.forgets.slice() };
    };
    const s1 = await stopScene({ JobManager }, 'cure');
    ok(s1.runs === 0 && s1.state === 'done' && gateOf(/^not started \(manual\): the hub stopped while its start waited for the disk — no process was started; start it again$/.test(s1.words)),
      'r9737 (c): THE HUB STOPPING while a start waits — taken back before the exit\'s flush (no run of it in the record, the record as it was, nothing of it on disk), said with its door', s1);
    const s2 = await stopScene(u2copy("    this._waitingStartsEnd();   // 主开发 r9737 (B-574d unit 2, line 7): a start still WAITING FOR THE DISK is taken back BEFORE the exit's flush\n", '', 'the waiting starts taken back at the stop', 'no-take-back'), 'red');
    ok(s2.runs === 1, 'RED (the release\'s road: nothing takes it back) — the waiting run stays in the record the exit writes (the law above bites)', s2);
    const killScene = async (JMod, tag) => {
      const d = u2world('kill-' + tag, u2task('jb-0574d204')), rec = stalled('held'), A = u2engine({ JobManager }, d, rec), job = A.jobs.get('jb-0574d204');
      try { A._spawn(job, 'manual'); } catch { }
      const run = job.runs[job.runs.length - 1], specPath = path.join(A._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`);
      rec.unstall(); rec.flushSync([A.file]);   // the record lands WITH its mark — then the hub is KILLED (no stop): its spec stands on disk
      fs.mkdirSync(path.dirname(specPath), { recursive: true }); fs.writeFileSync(specPath, '{"a made-up spec":true}');
      for (const t of A._timers || []) { clearInterval(t); clearTimeout(t); }
      const rec2 = standIn(), B = u2engine(JMod, d, rec2), jb = B.jobs.get('jb-0574d204'), rb = jb.runs[jb.runs.length - 1];
      const out = { startFailed: rb.startFailed || null, diskWait: !!rb.diskWait, spawned: (jb.runs || []).some((r) => r.spawnedAt), runs: jb.runs.length, removed: rec2.removals.some((x) => x.f === path.basename(specPath) && !x.after.length), unconfirmed: rb.unconfirmed === true, snapUnconfirmed: !!(B.snapshot(jb).run || {}).unconfirmed };
      B.shutdown();
      return out;
    };
    const k1 = await killScene({ JobManager }, 'cure');
    ok(k1.startFailed === 'the hub stopped while its start waited for the disk — no process record of it was found: it was not confirmed started' && !k1.diskWait && !k1.spawned && k1.runs === 2 && k1.removed,
      'r9737 (c): A HARD KILL between the bound and the landing — the next boot judges the start by its record\'s mark: NOT STARTED by name, its spec removed on the writer\'s thread, nothing started (never twice)', k1);
    const k2 = await killScene(u2copy("run.startFailed = run.diskWait ? 'the hub stopped while its start waited for the disk — no process record of it was found: it was not confirmed started' : 'the hub restarted before its start was answered';   /* r12779 s3: only what is known (its starter may have been asked in the spawn's one write) */ if (run.diskWait) run.notSpawned = true; delete run.diskWait;", "run.startFailed = 'the hub restarted before its start was answered';", 'the boot\'s judge of a waited start', 'release-boot'), 'red');
    ok(k2.startFailed !== 'the hub stopped while its start waited for the disk — no process record of it was found: it was not confirmed started', 'RED (the release\'s boot): the start said «restarted before its start was answered» — never that it waited for the disk (the law above bites)', k2);
    // 主开发 r12818 c5: NO DOOR SAYS «not started» FOR A RUN THE BOOT COULD NOT CONFIRM — the judge marks it (unconfirmed), the snapshot
    // carries it, and its slot in the panel's history row and in the command's clock words stays a DASH (no new word). RED: the mark cut
    const kp = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf8'), kc = fs.readFileSync(path.join(ROOT, 'data/bin/vibespace-job'), 'utf8');
    const rowDash = kp.includes("(run.ranFrom ? durationMark(run.endedAt - run.ranFrom) : run.unconfirmed ? '—' : t('not started'))"), cliDash = kc.includes("r.endedAt && !r.ranFrom ? (r.unconfirmed ? '—' : 'not started') : '—'");
    ok(k1.unconfirmed && k1.snapUnconfirmed && rowDash && cliDash, 'r12818 c5: a run the boot ended NOT CONFIRMED is marked so; the snapshot carries it; the panel\'s history row and the command\'s clock words show a dash for it, never «not started»', { unconfirmed: k1.unconfirmed, snap: k1.snapUnconfirmed, rowDash, cliDash });
    const k3 = await killScene(u2copy("if (run.diskWait) run.unconfirmed = true;   /* 主开发 r12818 c5:", "/* RED: the mark cut */ if (false) run.unconfirmed = true;   /* 主开发 r12818 c5:", 'r12818 c5: the not-confirmed mark', 'unconfirmed-cut'), 'c5-red');
    ok(!k3.unconfirmed && !k3.snapUnconfirmed && /not confirmed started/.test(k3.startFailed || ''), 'RED (the mark cut, in a copy): the run\'s own words say «not confirmed started» while its history row would say «not started» — the law above bites', k3);
  }
  {
    // (4) THE BOOT's LOCK at its bound HOLDS read-only — nothing loaded, every door by name — and loads at the lock's landing. RED: the
    // release's road (the lock written on the loop: the engine ready at once, whatever the storage)
    const lockScene = async (JMod, tag) => {
      const d = u2world('lock-' + tag, u2task('jb-0574d205')), rec = standIn(), landing = rec.flushSync;
      let held = true;
      rec.flushSync = (files) => (held && files.some((f) => path.basename(f) === 'jobs.lock') ? { written: [], left: files.map((f) => ({ file: f, name: 'jobs-lock.write', why: 'its write was still held by the storage at the bound (30.0 s)' })) } : landing(files));
      const J = u2engine(JMod, d, rec);
      const during = { ready: !!J.ready, readOnly: !!J.readOnly, jobs: J.jobs.size, words: J.lockHeldWords(), reason: J.heldReason() };
      held = false; rec.land();
      for (const end = Date.now() + 5000; !J.ready && Date.now() < end;) await new Promise((r) => setTimeout(r, 5));   // row B-1ec1 slice E: the start at the landing reads off the loop — waited for on its fact
      const after = { ready: !!J.ready, readOnly: !!J.readOnly, jobs: J.jobs.size, words: J.lockHeldWords() };
      J.shutdown();
      return { during, after };
    };
    const h1 = await lockScene({ JobManager }, 'cure');
    ok(!h1.during.ready && h1.during.readOnly && h1.during.jobs === 0 && gateOf(/^Background Work's lock \(jobs\.lock in VibeSpace's data folder\) is not on disk yet \(its write was still held by the storage at the bound \(30\.0 s\)\) — this VibeSpace starts no job and changes no record until it lands; it lands by itself when the storage answers$/.test(h1.during.words || '')) && h1.during.reason === 'its lock is not on disk yet' && h1.after.ready && !h1.after.readOnly && h1.after.jobs === 1 && h1.after.words === null,
      'r9737 (d): THE BOOT\'s LOCK past its bound — the engine HOLDS read-only (nothing loaded, every door by name), and loads at the lock\'s landing', h1);
    const h2 = await lockScene(u2copy("    const on = this._lockOnDisk();\n    return on.ok ? true : { state: 'landing', why: on.why, mine };", '    return true;', 'the lock\'s one wait', 'release-lock'), 'red');
    ok(h2.during.ready, 'RED (the release\'s road: the lock taken without its landing) — the engine loads and writes while its lock is not on disk (the law above bites)', h2.during);
  }
  {
    // (5) THE CLOCKS COUNT FROM THE SPAWN: a run's clock is its spawnedAt, never its stamp (a start that waited for the disk loses no time);
    // a run still waiting has none; a run an older release recorded keeps its stamp. Both readers ride it (the time limit, the bounded look).
    // RED: a copy counting from the stamp
    const S = (JMod) => JMod.spawnOf, T = 1_800_000_000_000;
    const clocks = (f) => ({ waited: f({ startedAt: T - 10000, spawnedAt: T - 1000 }), waiting: f({ startedAt: T, diskWait: true }), older: f({ startedAt: T - 5000 }) });
    const c1 = clocks(S({ spawnOf: require('../src/jobs.js').spawnOf }));
    ok(c1.waited === T - 1000 && c1.waiting === null && c1.older === T - 5000 && /spawnOf\(run\) > 0 && now\(\) - spawnOf\(run\) > \(this\.d\.startLookMs \|\| START_LOOK_MS\)/.test(JSU2) && /spawnOf\(run\) > 0 && now\(\) - spawnOf\(run\) > job\.timeoutMs/.test(JSU2),
      'r9665 (5): A RUN\'s CLOCK IS ITS SPAWN — a start that waited 9 s for the disk counts from its spawn; a waiting run has no clock; an older record keeps its stamp; the time limit and the bounded look read it', c1);
    const c2 = clocks(u2copy("const spawnOf = (run) => M.ranFromOf(run);", 'const spawnOf = (run) => (!run ? null : Number(run.startedAt) || null);', 'a run\'s clock', 'stamp-clock').spawnOf);
    ok(c2.waited === T - 10000, 'RED (the stamp\'s clock — the release\'s): the 9 s the start waited come off its time limit (the law above bites)', c2);
  }
  {
    // (6) ON THE WRITER's THREAD: a failed spawn's spec removed by the writer (feature two, no «after»); the engine lock removed AFTER
    // jobs.json and its notifications land. REDS: the release's roads (each unlinked on the loop)
    const remScene = async (JMod, tag) => {
      const d = u2world('rem-' + tag, u2task('jb-0574d206')), rec = standIn({ autoLand: true }), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d206');
      J._askStart = () => { throw new Error('a made-up starter refusal'); };
      let threw = null; try { J._spawn(job, 'manual'); } catch (e) { threw = e.message; }
      { const a = await answerOf(J, job, 300); if (!threw && a && a.error) threw = a.error; }
      const spec = rec.removals.filter((x) => /^spec\./.test(x.f) && !x.after.length).length;
      J.shutdown();
      return { threw, spec, lock: rec.removals.filter((x) => x.f === 'jobs.lock').map((x) => x.after.join('+')) };
    };
    const r1 = await remScene({ JobManager }, 'cure');
    ok(gateOf(/a made-up starter refusal/.test(r1.threw || '')) && r1.spec === 1 && r1.lock.length === 1 && r1.lock[0] === 'jobs.json+job-notifications.json',
      'r9665 (4) (6): a FAILED SPAWN\'s spec is removed on the writer\'s thread (no «after»); at the engine\'s stop the LOCK is removed by the writer AFTER jobs.json and its notifications land — never on the loop', r1);
    const r2 = await remScene(u2copy("    } catch (e) { this._removeSpec(specPath); if (frame) frame.fill(0); throw e; }", "    } catch (e) { try { fs.unlinkSync(specPath); } catch { } if (frame) frame.fill(0); throw e; }", 'the failed spawn\'s removal', 'release-unlink'), 'red');
    ok(r2.spec === 0, 'RED (the release\'s road: the spec unlinked on the loop) — no removal asked of the writer (the law above bites)', r2);
    const r3 = await remScene(u2copy("    if (W && typeof W.removeAfter === 'function') { W.removeAfter(this.lockFile,", "    if (W) { try { fs.unlinkSync(this.lockFile); } catch { } return; } if (W && typeof W.removeAfter === 'function') { W.removeAfter(this.lockFile,", 'the lock\'s removal', 'release-lock-unlink'), 'red-lock');
    ok(r3.lock.length === 0, 'RED (the release\'s road: the lock unlinked on the loop) — removed before the store\'s landing could be awaited (the law above bites)', r3);
  }
  {
    // r10513 §4 / r10524 — THE CONTRACT WITH THE WRITER (B-574d unit two's train form, 主开发 r10678): the engine names in removeAfter's
    // «after» only the stores it HANDED the writer in this life. An engine whose job notifications never changed: the lock is GONE after
    // the hub's exit. On the REAL store writer (its own thread), in the hub's exit order (beginExit, the rank-0 pass, the engine's
    // shutdown, the last pass — server.js). The scene's witness: what the engine handed the writer (its notifications never).
    // RED: the form before the contract (both names, always) — the writer refuses a name it keeps no store of: the lock stays
    const exitScene = async (JMod, tag) => {
      const d = u2world('exit-' + tag, u2task('jb-0574d2c1'));
      const w = SWu4.create({ log: { warn() { }, log() { }, error() { } }, graceMs: 5000 }), handed = [], dirty0 = w.dirty;
      w.dirty = (f, o) => { handed.push(path.basename(f)); return dirty0(f, o); };   // a witness only: the writer's own door runs
      const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: () => { }, archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 } });
      const lock = path.join(d, 'jobs.lock');
      let gone = null;
      try {
        J.init();
        J._save({ storeOnly: true });   // jobs.json changed in this life; its notifications never
        w.beginExit(); w.exitFlush({ only: 'rank0' });
        J.shutdown();
        w.exitFlush({ debtMs: 0 });
        gone = !fs.existsSync(lock);
      } finally { try { w.stop(); } catch { } }
      return { handed: [...new Set(handed)], ready: !!J.ready, gone };
    };
    const c1 = await exitScene({ JobManager }, 'cure');
    ok(gateOf(c1.ready && c1.handed.includes('jobs.json') && !c1.handed.includes('job-notifications.json')) && c1.gone === true,
      'r10513 §4 / r10524 THE CONTRACT: an engine whose notifications never changed in this life names only what it handed the writer — on the real writer, in the hub\'s exit order, the lock is GONE after the exit', c1);
    const c2 = await exitScene(u2copy("    const after = [this.file, this.notifsFile].filter((f) => this._handed && this._handed.has(f));\n", "    const after = [this.file, this.notifsFile];\n", 'the lock\'s «after»: both names, always', 'after-both'), 'red');
    ok(gateOf(c2.ready && !c2.handed.includes('job-notifications.json')) && c2.gone === false, 'RED (the form before the contract: both names always) — the writer refuses a name it keeps no store of, and the lock STAYS after the exit (the law above bites)', c2);
  }
  {
    // row B-1ec1 SLICE D (主开发 r15137) — THE NOTE STILL OWED AT THE HUB'S EXIT IS THE WRITER'S: a jobs file could not be read and the
    // remover's child had not written its note when the hub stopped. The engine HANDS the note to the store writer; its own thread makes no
    // call that names it. On the REAL store writer, in the hub's exit order (beginExit, the rank-0 pass, the engine's shutdown, the last
    // pass — server.js); the debt is placed as a failed read leaves it. Four laws, each with its red: (a) not on the loop, and BEFORE the
    // exit's own write of jobs.json; (b) a note that stands is kept byte for byte; (c) a refused note is said once, jobs.json is still
    // written and the lock stays; (d) outside an exit it is on disk when shutdown() returns
    const NOTE = '.corrupt-unread', OWED = { store: { error: 'EIO', at: T0 }, archive: { error: 'EACCES', at: T0 + 1 } }, FILE_OF = { store: 'jobs.json', archive: 'jobs-archive.json' };
    const bodyOf = (side) => JSON.stringify({ store: FILE_OF[side], error: OWED[side].error, at: OWED[side].at });
    // every fs function of THIS thread that is handed a name ending in the note's (the writer's thread has its own fs)
    const callsNaming = (run) => {
      const real = {}, seen = [];
      for (const k of Object.keys(fs)) { if (!/^[a-z]/.test(k) || k === 'promises' || typeof fs[k] !== 'function') continue; real[k] = fs[k]; fs[k] = Object.assign(function (...a) { if (a.some((x) => typeof x === 'string' && x.includes(NOTE))) seen.push(k); return real[k].apply(this, a); }, real[k]); }
      try { run(); } finally { for (const k of Object.keys(real)) fs[k] = real[k]; }
      return seen;
    };
    const noteScene = async (JMod, tag, { sides = ['store'], exit = true, stands = null, workerPath = null } = {}) => {
      const d = u2world('note-' + tag, u2task('jb-0574d2e1')), said = [], fileOf = (side) => path.join(d, FILE_OF[side] + NOTE), read = (f) => { try { return fs.readFileSync(f, 'utf8'); } catch { return null; } };
      const w = SWu4.create({ log: { warn() { }, log() { }, error() { } }, graceMs: 5000, ...(workerPath ? { workerPath } : {}) });
      const J = new JMod.JobManager({ dataDir: d, broadcast: () => { }, notifyUser: () => ({ ok: true }), log: (...x) => said.push(x.join(' ')), archivePolicy: () => policy, writer: w, logsSweep: { bootDelayMs: 3600e3 } });
      const out = {};
      try {
        J.init(); out.ready = !!J.ready;
        for (const side of sides) J._logsNoteOwed[side] = { ...OWED[side] };
        if (stands != null) fs.writeFileSync(fileOf('store'), stands);
        if (exit) { w.beginExit(); w.exitFlush({ only: 'rank0' }); }
        J._save({ storeOnly: true, paced: true });   // the exit's own write of jobs.json, owed BEFORE the note is handed
        out.sized = (w.stats().find((x) => x.file === J.file) || {}).bytes;   // 0: never written in this life, so its size puts it behind nothing
        let last = null;
        out.onLoop = callsNaming(() => { J.shutdown(); if (exit) last = w.exitFlush({ debtMs: 0 }); });
        out.bodies = sides.map((side) => read(fileOf(side)));
        out.owed = sides.filter((side) => J._logsNoteOwed[side]);
        out.lock = fs.existsSync(path.join(d, 'jobs.lock'));
        out.order = last && last.all ? last.all.written.filter((n) => /^jobs(-unread-note)?\.write$/.test(n)) : null;
        out.names = fs.readdirSync(d).filter((n) => n.includes('.corrupt-')).sort();
        await new Promise((r) => setImmediate(r));   // the lock's answer is a promise's
        out.said = said.filter((l) => /could not be read|the engine lock stays/.test(l));
      } finally { try { w.stop(); } catch { } }
      return out;
    };
    const HAND = "        W.dirty(file, { name: 'jobs-unread-note.write', rank: 0, ownOnly: true, produce: () => ({ append: JSON.stringify({ store: base, error: o.error, at: o.at }) }), onWritten: answered });\n        (this._notesHanded || (this._notesHanded = [])).push(file);\n";
    const WAIT = "        if (!(typeof W.exitStartedAt === 'function' && W.exitStartedAt() != null)) this._onDisk(file, 'the note of a store that could not be read');\n";
    // (a) both files' notes, before jobs.json, no temp beside them, the lock gone after them
    const a1 = await noteScene({ JobManager }, 'cure', { sides: ['store', 'archive'] });
    ok(gateOf(a1.ready) && gateOf(a1.sized === 0) && a1.onLoop.length === 0 && a1.bodies[0] === bodyOf('store') && a1.bodies[1] === bodyOf('archive') && a1.order.join() === 'jobs-unread-note.write,jobs-unread-note.write,jobs.write'
      && a1.names.join() === 'jobs-archive.json.corrupt-unread,jobs.json.corrupt-unread' && a1.owed.length === 0 && a1.lock === false && a1.said.length === 2 && verdictOf(a1.said.every((l) => /^\[jobs\] (store|archive) could not be read \((EIO|EACCES)\) — its note \S+\.corrupt-unread was written at the exit; it holds the job-logs clean-up until a person moves it$/.test(l))),
      'row B-1ec1 slice D (a): a note still owed at the hub\'s exit is WRITTEN BY THE STORE WRITER — no call of this thread names it, it is on disk BEFORE the exit\'s own write of jobs.json, nothing else is left beside it, and the engine\'s lock goes after it', a1);
    const a2 = await noteScene(u2copy(HAND + WAIT, "        fs.writeFileSync(file, JSON.stringify({ store: base, error: o.error, at: o.at }), { flag: 'wx' }); answered(true);\n", 'the note handed to the writer', 'note-on-loop'), 'red-loop');
    ok(gateOf(a2.ready) && gateOf(a2.bodies[0] === bodyOf('store')) && a2.onLoop[0] === 'writeFileSync', 'RED (the form before slice D: one exclusive write on this thread) — the same note, and the loop makes the call that names it (the law above bites)', a2);
    const a3 = await noteScene(u2copy('rank: 0, ownOnly: true', 'ownOnly: true', 'the note\'s rank', 'note-no-rank'), 'red-rank');
    ok(gateOf(a3.ready) && gateOf(a3.sized === 0) && a3.order.join() === 'jobs.write,jobs-unread-note.write', 'RED (the note not of the first rank) — jobs.json is written BEFORE the note that says it was not read (the order bites)', a3);
    // (b) a note that stands
    const STANDS = JSON.stringify({ store: 'jobs.json', error: 'ESTALE', at: T0 - H });
    const b1 = await noteScene({ JobManager }, 'stands', { stands: STANDS });
    ok(gateOf(b1.ready) && b1.bodies[0] === STANDS && b1.owed.length === 0 && b1.onLoop.length === 0 && b1.lock === false && b1.names.join() === 'jobs.json.corrupt-unread' && b1.said.length === 1 && verdictOf(/^\[jobs\] store could not be read \(EIO\) — the note jobs\.json\.corrupt-unread already stands and holds the job-logs clean-up until a person moves it$/.test(b1.said[0] || '')),
      'row B-1ec1 slice D (b): a note that already STANDS is kept byte for byte (the first failure keeps its moment), the debt ends and the journal says so', b1);
    const b2 = await noteScene(u2copy('rank: 0, ownOnly: true', 'rank: 0', 'the note\'s exclusive create', 'note-not-own'), 'red-stands', { stands: STANDS });
    ok(gateOf(b2.ready) && b2.bodies[0] === STANDS + bodyOf('store'), 'RED (not its own file only) — a second body is written behind the standing note\'s, and neither can be read (the law above bites)', b2);
    // (c) a note the storage refuses: the writer's own thread over a placed fs (store-writer-worker serve)
    const REFUSER = path.join(mkDir('jobs-triage-u2-note-refuser'), 'refuser.cjs');
    fs.writeFileSync(REFUSER, `'use strict';
const { parentPort, workerData } = require('worker_threads'), FS = require('fs');
const W = require(${JSON.stringify(path.join(ROOT, 'src/store-writer-worker.js'))});
const refuse = Object.create(FS);
refuse.openSync = (f, ...a) => { if (String(f).endsWith('.corrupt-unread')) throw Object.assign(new Error('EROFS: a placed refusal'), { code: 'EROFS' }); return FS.openSync(f, ...a); };
W.serve(parentPort, workerData && workerData.sab ? new Int32Array(workerData.sab) : null, refuse);
`);
    const n1 = await noteScene({ JobManager }, 'refused', { workerPath: REFUSER });
    ok(gateOf(n1.ready) && n1.bodies[0] === null && n1.owed.join() === 'store' && n1.order.join() === 'jobs.write' && n1.lock === true && n1.said.length === 2 && verdictOf(/^\[jobs\] store could not be read \(EIO\) and its note could not be written at the exit either \(EROFS\) — the next start cannot know those records were unread$/.test(n1.said[0] || '')) && verdictOf(/^\[jobs\] the engine lock stays \(its stores did not land at the exit\)/.test(n1.said[1] || '')),
      'row B-1ec1 slice D (c): a note the storage REFUSES is said once by its code, jobs.json is still written, and the engine\'s lock STAYS (the next start finds its pid dead and takes it)', n1);
    const n2 = await noteScene(u2copy('    if (this._notesHanded) after.push(...this._notesHanded);', '    ', 'the lock\'s «after»: the note', 'note-not-after'), 'red-refused', { workerPath: REFUSER });
    ok(gateOf(n2.ready) && gateOf(n2.bodies[0] === null) && n2.lock === false, 'RED (the lock\'s removal does not name the note) — the lock goes while the note is still owed (the law above bites)', n2);
    // (d) an engine ended in a process that lives on
    const d1 = await noteScene({ JobManager }, 'no-exit', { exit: false });
    ok(gateOf(d1.ready) && d1.bodies[0] === bodyOf('store') && d1.owed.length === 0 && d1.onLoop.length === 0, 'row B-1ec1 slice D (d): OUTSIDE an exit the note is on disk when shutdown() returns — this thread waits for the writer\'s one write, and makes no call that names it', d1);
    const d2 = await noteScene(u2copy(WAIT, '', 'the wait outside an exit', 'note-no-wait'), 'red-no-exit', { exit: false });
    ok(gateOf(d2.ready) && d2.bodies[0] === null && d2.owed.join() === 'store', 'RED (no wait outside an exit) — shutdown() returns with the note still owed (the law above bites)', d2);
  }
  // ── 主开发 r10007 — unit 2's FOLLOW (the full round wf_65a04cfc-2db): two musts, four required, three of money and the machine ──
  // the spec's write HELD by the storage (the record lands): what a start waiting on its spec meets; unstall = the storage answers
  const u2stallSpec = (rec) => {
    const landing = rec.flushSync; let hold = true;
    rec.flushSync = (files) => {
      const sp = hold ? files.filter((f) => /spec\./.test(path.basename(f))) : [];
      if (!sp.length) return landing(files);
      const rest = files.filter((f) => !sp.includes(f)), res = rest.length ? landing(rest) : { written: [], left: [] };
      rec.flushes.push(sp.map((f) => path.basename(f)).join('+'));
      return { written: res.written || [], left: [...(res.left || []), ...sp.map((f) => ({ file: f, name: 'jobs-spec.write', why: 'its write was still held by the storage at the bound (30.0 s)' }))] };
    };
    rec.unstall = () => { hold = false; };
    return rec;
  };
  const u2read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const childOf = async (J, job) => { await J.startAnswer(job, 0); return { spawned: (job.runs || []).filter((r) => r.spawnedAt).length, state: job.state }; };
  {
    // MUST ONE: A RESTART OF A START WAITING FOR THE DISK has nothing to stop — answered as the start it is («waiting for the disk»), and
    // the start runs ONCE at the landing. RED: the tip's code (stopped, told «it starts again when the stop ends», nothing ever starts)
    const restartScene = async (JMod, tag) => {
      const d = u2world('restart-' + tag, u2task('jb-0574d211')), rec = stalled('held'), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d211');
      try { J._spawn(job, 'manual'); } catch { }
      await answerOf(J, job);   // the restart comes once the start was told «waiting for the disk»
      const r = J.restart(job);
      landAll(rec);
      const c = await childOf(J, job); killKid(job); J.shutdown();
      return { answer: { code: r.code || null, pending: !!r.pending, words: String(r.words || '').slice(0, 60) }, spawned: c.spawned, state: c.state };
    };
    const a1 = await restartScene({ JobManager }, 'cure');
    ok(a1.answer.code === 'waiting-disk' && a1.answer.pending && /^waiting for the disk: /.test(a1.answer.words) && a1.spawned === 1, 'r10007 MUST ONE: A RESTART of a start that waits for the disk is told the wait («waiting for the disk», the start it asked for already on its way) — and the start runs ONCE at the landing', a1);
    const a2 = await restartScene(u2copy("    if (this._waitsForDisk(run)) return this.start(job, { caller });\n    if (!this._runLive(job, run)) return this.start(job, { caller });", "    if (!this._runLive(job, run)) return this.start(job, { caller });", 'the restart of a waiting start', 'release-restart'), 'red');
    ok(a2.spawned === 0 && /starts again when the stop ends/.test(a2.answer.words), 'RED (the tip\'s code): the restart stops the waiting start, says it starts again when the stop ends — and nothing starts (the law above bites)', a2);
  }
  {
    // MUST TWO: A CREATE AT THE BOUND is answered «created, not started yet: waiting for the disk» — the same words and code as a start.
    // RED: the tip's code (the create answered as started)
    const createScene = (JMod, tag) => {
      const d = u2world('create-' + tag, () => []), rec = stalled('held'), J = u2engine(JMod, d, rec);
      const r = J.create({ kind: 'task', name: 'made-up create', cmd: { argv: ['/bin/true'], cwd: d }, owner: {} }, { isUser: true });
      const out = { code: r.code || null, pending: !!r.pending, words: String(r.words || '').slice(0, 60), state: r.job && r.job.state, error: r.error || null };
      J.shutdown();
      return out;
    };
    const c1 = createScene({ JobManager }, 'cure');
    ok(!c1.error && c1.code === 'waiting-disk' && c1.pending && /^waiting for the disk(: | — )/.test(c1.words), 'r10007 MUST TWO: A CREATE AT THE DISK\'s BOUND answers created and NOT started — «waiting for the disk», the code every door reads', c1);
    const c2 = createScene(u2copy('    return { job: this.snapshot(job, { author: true }), renamed, ...this._startReply(job) };', '    return { job: this.snapshot(job, { author: true }), renamed };', 'the create\'s answer', 'release-create'), 'red');
    ok(!c2.error && !c2.code && !c2.pending, 'RED (the tip\'s code): the create is answered as started while no child exists (the law above bites)', c2);
    // THE DOORS THAT CAN START A JOB, each a READER of the wait's code — a search of the tree, with its control: the agent's create (its
    // act spreads the engine's answer whole), the panel's create route, the command's run, restart and start, the panel's create and buttons
    const DOORS = [
      ['src/agent-routes.js', "...(r.code === 'waiting-disk' ? { pending: true, code: r.code, words: r.words } : {})", 'the agent\'s create answer'],
      ['src/server/jobs-wiring.js', "...(r.code === 'waiting-disk' ? { pending: true, code: r.code, words: r.words } : {})", 'the panel\'s create answer'],
      ['data/bin/vibespace-job', "else if (r.code === 'waiting-disk') console.log(`created ${j.id} (${j.kind} ${j.name})${renamed} — not started yet: ${r.words}`);", 'the command\'s run'],
      ['data/bin/vibespace-job', "console.log(r.code === 'waiting-disk' ? `not started yet: ${r.words}` :", 'the command\'s restart'],
      ['src/lib/jobs-panel.js', "    if (r?.code === 'waiting-disk') showToast(t('Not started yet: waiting for the disk — it starts once, when the storage answers.'));", 'the panel\'s create'],
      ['src/lib/jobs-panel.js', "  if (!r?.error && r?.code === 'waiting-disk') showToast(t('Not started yet: waiting for the disk — it starts once, when the storage answers.'));", 'the panel\'s buttons (start, restart)'],
    ];
    const missing = (texts) => DOORS.filter(([rel, needle]) => !(texts[rel] || '').includes(needle)).map(([, , what]) => what);
    const texts = Object.fromEntries([...new Set(DOORS.map((x) => x[0]))].map((rel) => [rel, u2read(rel)]));
    const readersOfCode = Object.keys(texts).filter((rel) => texts[rel].includes("'waiting-disk'"));
    ok(missing(texts).length === 0 && readersOfCode.length === 4, `r10007 MUST TWO: EVERY DOOR THAT CAN START A JOB tells the wait — ${DOORS.length} readers found by a search of the tree (${DOORS.map((x) => x[2]).join(', ')})`, { missing: missing(texts), readersOfCode });
    const planted = { ...texts, 'src/server/jobs-wiring.js': texts['src/server/jobs-wiring.js'].replace(DOORS[1][1], '') };
    ok(missing(planted).join() === 'the panel\'s create answer', 'CONTROL (a door that drops the wait, planted): the search names it', missing(planted));
  }
  {
    // R1: A STOP A PERSON ASKED IS NEVER UNDONE BY A LATE LANDING, NEVER TWICE — a start waiting on its spec (the record landed), a Stop,
    // then the storage answers (the writer's forget runs every step riding the spec, as landed): no child. The same with a removal.
    // REDS: the Stop's own branch out (the release's stop); the landing's guards out (its cancel and the last-run check — two belts of one
    // law: a copy without one still holds by the other, so the red takes both)
    const stopLandScene = async (JMod, tag, how) => {
      const d = u2world('stopland-' + tag, u2task('jb-0574d212')), rec = u2stallSpec(standIn({ autoLand: true })), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d212');
      try { J._spawn(job, 'manual'); } catch { }
      const waited = !!(job.runs[job.runs.length - 1] || {}).diskWait;
      if (how === 'stop') J.stop(job); else J.rm(job, { stop: true });
      const words = wordsOf(J, job);
      landAll(rec);
      const c = await childOf(J, job); killKid(job); J.shutdown();
      return { waited, spawned: c.spawned, state: c.state, gone: !J.jobs.has('jb-0574d212'), words };
    };
    const NO_STOP_BRANCH = u2copy("    if (this._waitsForDisk(run)) { this._waitedNotStarted(job, run, 'stopped while it waited for the disk'); this._touch(job); this._save(); return { ok: true, hadProc: false }; }", '', 'the Stop of a waiting start', 'release-stop');
    const NO_GUARDS = MCu2.load('src/jobs.js', anchored(anchored(JSU2, "    if (!this._specLive(job, run)) { this._removeSpec(specPath); this._answerEnd(run, { error: 'not started: it was no longer its job\\'s start when its spec landed — no process was started', code: 'not-started' }); return; }\n    run._spawned = true;", '    run._spawned = true;', 'the landing\'s last-run check'), "    const landed = () => { if (!run.cancelled) this._spawnLanded(job, run, go, trigger); };", '    const landed = () => { this._spawnLanded(job, run, go, trigger); };', 'the landing\'s cancel'), 'landing-unguarded');
    const s1 = await stopLandScene({ JobManager }, 'stop', 'stop');
    ok(s1.waited && s1.spawned === 0 && s1.state !== 'starting' && /^not started: stopped while it waited for the disk — no process was started$/.test(s1.words), 'r10007 R1: a STOP of a start waiting on its spec, the storage answering after it (every step riding the spec run, as the writer\'s forget runs them) — NO child, never twice, said «not started»', s1);
    const s1r = await stopLandScene({ JobManager }, 'rm', 'rm');
    ok(s1r.waited && s1r.spawned === 0 && s1r.gone, 'r10007 R1: a REMOVAL of a start waiting on its spec, the storage answering after it — NO child', s1r);
    const s2 = await stopLandScene(NO_STOP_BRANCH, 'red-stop', 'stop');
    ok(s2.spawned === 1, 'RED (the release\'s stop — no branch for a waiting start): the landing starts the child after the person\'s Stop (the law above bites)', s2);
    const s3 = await stopLandScene(NO_GUARDS, 'red-guards', 'stop');
    ok(s3.spawned === 1, 'RED (the landing unguarded — its cancel and its last-run check out): a child after the Stop (the law above bites)', s3);
    const s3r = await stopLandScene(NO_GUARDS, 'red-guards-rm', 'rm');
    ok(s3r.spawned === 1, 'RED (the landing unguarded): a child of a REMOVED job at the landing (the law above bites)', s3r);
  }
  {
    // R2: THE HUB STOPPING refuses a start by name — its red again: a copy that takes the stopping case for a wait
    const s1 = await spawnScene(u2copy("      if (run._answer && !run._answer.done) { this._takenBack(job, run, 'its run could not be recorded on disk first (the hub is stopping)'); continue; }   // r11620: within its bound — refused by name, as before the cure\n", '', 'the stopping refusal within the bound', 'no-stopping'), 'deferred-red', stalled('held'), { stop: true });
    ok(!s1.threw, 'RED (the hub stopping taken for a wait): no refusal by name — the press told nothing the exit\'s flush keeps (the law of the deferred leg above bites)', { threw: s1.threw, diskWait: s1.diskWait });
  }
  {
    // R3: A SPEC REFUSED FOR GOOD AFTER THE BOUND (the writer's later try meets a name not ours: EEXIST): the failed start SAID, its run
    // ended, no child at any later landing. RED: the late refusal not read (the start waits on, told nothing — a wait that never ends)
    const lateScene = async (JMod, tag) => {
      const d = u2world('late-' + tag, u2task('jb-0574d213')), rec = u2stallSpec(standIn({ autoLand: true })), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d213');
      try { J._spawn(job, 'manual'); } catch { }
      await answerOf(J, job);   // AFTER the bound («waiting for the disk»): the refusal comes later
      const waited = !!(job.runs[job.runs.length - 1] || {}).diskWait;
      const sp = [...rec.owed.keys()].find((f) => /spec\./.test(path.basename(f))), o = sp && rec.owed.get(sp);
      if (o && o.onWritten) o.onWritten(false, Object.assign(new Error('EEXIST: file already exists'), { code: 'EEXIST' }));
      if (sp) rec.owed.delete(sp);   // refused for good: the writer never lands it
      landAll(rec);
      const c = await childOf(J, job), ended = !!(job.runs[job.runs.length - 1] || {}).endedAt, words = wordsOf(J, job);   // read BEFORE the engine's end (its stop takes a waiting start back)
      killKid(job); J.shutdown();
      return { waited, spawned: c.spawned, state: c.state, ended, words };
    };
    const l1 = await lateScene({ JobManager }, 'cure');
    ok(l1.waited && l1.spawned === 0 && l1.state === 'failed' && l1.ended && /its spec could not be written \(a file of its name was already there — not ours to write over\) — it waited for the disk and is NOT started$/.test(l1.words), 'r10007 R3: A SPEC REFUSED FOR GOOD AFTER THE BOUND — the failed start said by name, its run ended, no child at the later landing', l1);
    const l2 = await lateScene(u2copy("      if (SPEC_REFUSED.has(code) && run.diskWait && !run.cancelled && !run.endedAt) this._specRefusedLater(job, run, specPath, err);", '', 'the late refusal', 'no-late'), 'red');
    ok(l2.state === 'starting' && !l2.ended && !/its spec could not be written/.test(l2.words), 'RED (the late refusal not read): the start waits on, told nothing — a wait that never ends (the law above bites)', l2);
    const l3 = await lateScene(u2copy("    const live = this._specLive(job, run, true);   // 主开发 r10007 (R3)", "    run.cancelled = true; const live = this._specLive(job, run, true);   // 主开发 r10007 (R3)", 'the tip\'s order', 'cancel-first'), 'red-order');
    ok(l3.state === 'starting' && !l3.ended, 'RED (the tip\'s order: cancelled before its liveness is read): the failed start never said, its run never ended (the law above bites)', l3);
  }
  {
    // R4: WHILE THE LOCK's HOLD STANDS every door answers by name — a create, a start, a stop refused with the hold's own words; a schedule
    // already due fires ONCE after the landing. RED: the doors' generic «read-only» words (no cause)
    const holdScene = async (JMod, tag) => {
      const d = u2world('hold-' + tag, (dd) => [{ id: 'jb-0574d214', kind: 'cron', name: 'u2 due', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() - 1000, runs: [], createdAt: T0 - H }]);
      const rec = standIn(), landing = rec.flushSync; let held = true;
      rec.flushSync = (files) => (held && files.some((f) => path.basename(f) === 'jobs.lock') ? { written: [], left: files.map((f) => ({ file: f, name: 'jobs-lock.write', why: 'its write was still held by the storage at the bound (30.0 s)' })) } : landing(files));
      const J = u2engine(JMod, d, rec), stand = { id: 'jb-0574d214', kind: 'cron', runs: [] };
      const cr = J.create({ kind: 'task', name: 'made-up', cmd: { argv: ['/bin/true'], cwd: d }, owner: {} }, null), st = J.stop(stand), sa = J.start(stand);
      held = false; rec.land();
      for (const end = Date.now() + 5000; !J.ready && Date.now() < end;) await new Promise((r) => setTimeout(r, 5));   // row B-1ec1 slice E: the start at the landing reads off the loop
      await J._cronTick().catch(() => { });
      const kids = [...J.jobs.values()].filter((x) => x.cronParent === 'jb-0574d214');
      for (const k of kids) { await J.startAnswer(k, 0); killKid(k); }
      J.shutdown();
      return { create: String(cr.error || ''), stop: String((st && st.error) || ''), start: String((sa && sa.error) || ''), kids: kids.length };
    };
    const HELD_RE = /^Background Work's lock \(jobs\.lock in VibeSpace's data folder\) is not on disk yet \(its write was still held by the storage at the bound \(30\.0 s\)\)/;
    const h1 = await holdScene({ JobManager }, 'cure');
    ok(HELD_RE.test(h1.create) && HELD_RE.test(h1.stop) && HELD_RE.test(h1.start) && h1.kids === 1, 'r10007 R4: WHILE THE LOCK\'s HOLD STANDS a create, a start and a stop are refused by the hold\'s own words (its cause); a schedule already due fires ONCE after the landing', h1);
    const h2 = await holdScene(u2copy("  _roWords() { return this.lockHeldWords() || 'registry is read-only in this process'; }", "  _roWords() { return 'registry is read-only in this process'; }", 'the doors\' words', 'generic-ro'), 'red');
    ok(h2.stop === 'registry is read-only in this process' && h2.start === h2.stop, 'RED (the doors\' generic words): a stop and a start told «read-only», no cause (the law above bites)', h2);
  }
  {
    // m1: REMOVING A SCHEDULE cancels its child's start that waits for the disk (never a turn nobody keeps); m2: a NEWER FIRE ends the
    // child's earlier waiting run «not started» (never a run with no end). REDS: each line out
    const cronWait = async (JMod, tag, act) => {
      const d = u2world('cronwait-' + tag, (dd) => [{ id: 'jb-0574d215', kind: 'cron', name: 'u2 cron', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() - 1000, runs: [], createdAt: T0 - H }]);
      const rec = stalled('held'), J = u2engine(JMod, d, rec), cron = J.jobs.get('jb-0574d215');   // its first tick inside init: the fire, at the bound
      const child = [...J.jobs.values()].find((x) => x.cronParent === 'jb-0574d215') || null;
      const waited = !!(child && (child.runs[child.runs.length - 1] || {}).diskWait);
      let out;
      if (act === 'stop') { J.stop(cron); landAll(rec); const c = child ? await childOf(J, child) : { spawned: 0 }; out = { waited, spawned: c.spawned, ended: !!(child && child.runs[0] && child.runs[0].endedAt), words: child ? wordsOf(J, child) : '' }; }
      else if (act === 'rm') { J.rm(cron); landAll(rec); const c = child ? await childOf(J, child) : { spawned: 0 }; out = { waited, spawned: c.spawned, ended: !!(child && child.runs[0] && child.runs[0].endedAt) }; }
      else { let threw = null; if (child) await (J._recAwait([[child, child.runs[child.runs.length - 1], 'pid.json']]) || null);   /* row B-1ec1 slice A (主开发 r14210 should 3): the fire as the tick makes it — its previous run's record awaited first */ try { J._fireCron(cron, 'cron'); } catch (e) { threw = e.message; } const r0 = (child && child.runs[child.runs.length - 2]) || {}; out = { waited, threw, runs: child ? child.runs.length : 0, first: { ended: !!r0.endedAt, cause: r0.cause || null, diskWait: !!r0.diskWait } }; }
      killKid(child); J.shutdown();
      return out;
    };
    const m1 = await cronWait({ JobManager }, 'rm', 'rm');
    ok(m1.waited && m1.spawned === 0 && m1.ended, 'r10007 m1: REMOVING A SCHEDULE while its child waits for the disk — the child\'s start ended not started, no child at the landing', m1);
    const m1r = await cronWait(u2copy("    if (job.kind === 'cron') this._endDiskWaits(job, 'removed');", '    // (the removal ends no waiting child)', 'the removed schedule\'s waiting child', 'no-m1'), 'rm-red', 'rm');
    ok(m1r.spawned === 1, 'RED (the schedule removed, its waiting child not cancelled): a child at the landing — a turn nobody keeps (the law above bites)', m1r);
    const m2 = await cronWait({ JobManager }, 'again', 'again');
    ok(m2.waited && !m2.threw && m2.runs === 2 && m2.first.ended && m2.first.cause === 'not-started' && !m2.first.diskWait, 'r10007 m2: A NEWER FIRE while the child\'s earlier run waits for the disk — the earlier run ENDED not started (never a run with no end)', m2);
    const m2r = await cronWait(u2copy("    { const prev = job.runs && job.runs[job.runs.length - 1]; if (this._waitsForDisk(prev)) this._waitedNotStarted(job, prev, 'a newer start replaced it while it waited for the disk'); }", '', 'the replaced waiting run', 'no-m2'), 'again-red', 'again');
    ok(m2r.runs === 2 && !m2r.first.ended, 'RED (the replaced run left): a waiting run with no end in the history (the law above bites)', m2r);
  }
  {
    // m3: A START WAITING FOR THE DISK counts in the memory budget from its ask (a second start is judged beside it). RED: the tip's code
    // (the waiting start unmeasured: the verdict not judged — every waiting start passes, and they all land together)
    const budgetScene = async (JMod, tag) => {
      const d = u2world('budget-' + tag, (dd) => [{ ...seedRec('jb-0574d216'), cmd: { argv: ['/bin/true'], cwd: dd }, memoryMb: 1500 }, { ...seedRec('jb-0574d217'), cmd: { argv: ['/bin/true'], cwd: dd }, memoryMb: 1500 }]);
      const rec = stalled('held'), J = u2engine(JMod, d, rec);
      J._instanceLimit = () => ({ mb: 16384, why: 'a made-up limit' });
      const A = J.jobs.get('jb-0574d216'), B = J.jobs.get('jb-0574d217');
      try { J._spawn(A, 'manual'); } catch { }
      await answerOf(J, A);   // B-574d family (4): the verdict read once its bound answered (within it the start is not measured yet, as at the base)
      const waited = !!(A.runs[A.runs.length - 1] || {}).diskWait;
      const v = J._budgetVerdict(B, M.memoryMbOf(B, J._memoryCtx({ hub: true })), null);
      J.shutdown();
      return { waited, judged: !!v.judged, holders: (v.holders || []).map((h) => `${h.id}:${h.mb}`), why: v.why || null };
    };
    const b1 = await budgetScene({ JobManager }, 'cure');
    ok(b1.waited && b1.judged && b1.holders.some((h) => h.startsWith('jb-0574d216:')), 'r10007 m3: A START WAITING FOR THE DISK holds its ask in the memory budget — a second start is judged beside it', b1);
    const b2 = await budgetScene(u2copy('    if (this._waitsForDisk(run)) {\n', '    if (false) {\n', 'a waiting start\'s use', 'no-m3'), 'red');
    ok(b2.waited && !b2.judged, 'RED (the tip\'s code): the waiting start unmeasured — the verdict not judged, every waiting start passes (the law above bites)', b2);
  }
  {
    // WHAT A PERSON READS: the snapshot carries the spawn and the wait; the card, the history row, the command's «up» and the agent's words
    // read the spawn (a wait for the disk is no running time); the address check's grace counts from the spawn. RED: the stamp's clock
    const clockScene = (JMod, tag) => {
      const d = u2world('clock-' + tag, u2task('jb-0574d218')), J = u2engine(JMod, d, standIn()), job = J.jobs.get('jb-0574d218');
      const asked = Date.now() - 600e3, spawned = Date.now() - 5000;
      job.state = 'up'; job.runs = [{ startedAt: asked, spawnedAt: spawned, trigger: 'manual', ask: 'started' }];
      const sn = J.snapshot(job), age = J._ageHint(job), graceFrom = J._runStartOf(job);
      job.runs = [{ startedAt: Date.now(), trigger: 'manual', ask: 'asked', diskWait: true, _waitsHere: true }]; job.state = 'starting';   // r12779 A3: a start of THIS life (its runtime flag)
      const sw = J.snapshot(job);
      J.shutdown();
      return { snapSpawn: sn.run.spawnedAt === spawned, age, graceFromSpawn: graceFrom === spawned, waitSaid: sw.run.diskWait === true };
    };
    const k1 = clockScene({ JobManager }, 'cure');
    const cli = u2read('data/bin/vibespace-job'), panel = u2read('src/lib/jobs-panel.js'), ar = u2read('src/agent-routes.js');
    const readers = { cli: cli.includes('const t0 = run.ranFrom;') && cli.includes("run.diskWait && !run.endedAt ? ' waiting for the disk'"), card: panel.includes("if (run.diskWait && !run.endedAt) bits.push(t('waiting for the disk'));") && panel.includes('durationMark(Date.now() - run.ranFrom)'), agent: ar.includes('runStartedAt: v.run && v.run.ranFrom') };
    ok(k1.snapSpawn && k1.age === '0m' && k1.graceFromSpawn && k1.waitSaid && readers.cli && readers.card && readers.agent, 'r10007: «up for», the address check\'s grace and every reader a person meets count from the SPAWN (the snapshot carries it); a run that waits for the disk says so (the card, the command, the agent\'s words)', { ...k1, readers });
    const k2 = clockScene(u2copy("  _runStartOf(job) { const r = (job.runs || [])[(job.runs || []).length - 1]; return (r && (spawnOf(r) || Number(r.startedAt))) || 0; }", "  _runStartOf(job) { const r = (job.runs || [])[(job.runs || []).length - 1]; return (r && Number(r.startedAt)) || 0; }", 'the grace\'s clock', 'stamp-clock'), 'red');
    ok(!k2.graceFromSpawn, 'RED (the stamp\'s clock): the address check\'s grace counts the wait for the disk as running time (the law above bites)', k2);
  }
  // ── 主开发 r10129 — unit 2's SECOND FOLLOW: one answer, one count, one clock (each check in ONE place, a census keeping it there) ──
  {
    // MUST A: A SERVICE's START, and a RESTART of a service that is down, that waits for the disk is told so — never «started» — and ONE
    // child appears at the landing. RED: the tip's code (the service road answered «started» before any look at the wait)
    const svcSeed = (id) => (dd) => [{ id, kind: 'service', name: 'u2 svc ' + id.slice(-2), state: 'down', desiredUp: false, restart: 'never', owner: {}, access: ACC, cmd: { argv: ['/bin/true'], cwd: dd }, runs: [], createdAt: T0 - H - 1000 }];   // down, never run (a last run with no exit record would defer its start: _pending)
    const svcScene = async (JMod, tag, how) => {
      const d = u2world('svc-' + tag, svcSeed('jb-0574d221')), rec = stalled('held'), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d221');
      const r = how === 'restart' ? J.restart(job) : J.start(job);
      landAll(rec);
      const c = await childOf(J, job); killKid(job); J.shutdown();
      return { how, answer: { ok: !!r.ok, code: r.code || null, pending: !!r.pending, error: r.error || null, words: String(r.words || '').slice(0, 40) }, spawned: c.spawned };
    };
    const SVC_TIP = u2copy("      if (['up', 'starting'].includes(job.state)) return this._startReply(job);", "      if (['up', 'starting'].includes(job.state)) return { ok: true };", 'the service road\'s answer', 'svc-tip');
    for (const how of ['start', 'restart']) {
      const a1 = await svcScene({ JobManager }, how, how);
      ok(a1.answer.code === 'waiting-disk' && a1.answer.pending && !a1.answer.error && /^waiting for the disk(: | — )/.test(a1.answer.words) && a1.spawned === 1, `r10129 MUST A: a SERVICE's ${how === 'start' ? 'Start' : 'Restart (it is down)'} at the disk's bound is told the wait («waiting for the disk», its code) — never «started» — and ONE child appears at the landing`, a1);
      const a2 = await svcScene(SVC_TIP, how + '-tip', how);
      ok(a2.answer.ok && !a2.answer.code && !a2.answer.pending, `RED (the tip's code): the service's ${how} answered «started» while no child exists (the law above bites)`, a2);
    }
    // THE ONE ANSWER's CENSUS: start, restart and create build NO answer by hand — every ok they return is _startReply's. CONTROL: a
    // planted hand-made return is named
    const handMade = (src) => ['  create(spec, caller) {', '  restart(job, { caller = null } = {}) {', '  start(job, { caller = null } = {}) {'].flatMap((sig) => {
      const i = src.indexOf(sig), j = i < 0 ? -1 : src.indexOf('\n  }\n', i);
      if (i < 0 || j < 0) return [`${sig.trim()}: not found`];
      const code = src.slice(i, j).split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...code.matchAll(/ok:\s*true|_waitAnswer\(|pending:\s*true|'waiting-disk'/g)].map((m) => `${sig.trim().split('(')[0]}: ${m[0]}`);
    });
    const JS_NOW = u2read('src/jobs.js');
    ok(handMade(JS_NOW).length === 0 && JS_NOW.includes('  _startReply(job, { stopWords = null, after = null } = {}) {'), 'r10129 MUST A: EVERY ok answer of start, restart and create is made by ONE function (_startReply, from the job as it stands) — none built by hand at a return (a census of the three)', handMade(JS_NOW));
    const plantedA = JS_NOW.replace("      if (['up', 'starting'].includes(job.state)) return this._startReply(job);", "      if (['up', 'starting'].includes(job.state)) return { ok: true };");
    ok(handMade(plantedA).join() === 'start: ok: true', 'CONTROL (a hand-made answer planted in start): the census names it', handMade(plantedA));
  }
  {
    // MUST B: WHAT A JOB COUNTS IN THE BUDGET is read in ONE place — a job measured in an EARLIER run, whose start now waits for the disk,
    // counts its ask: a second start is judged beside it, and the status line shows its ask (never «unmeasured»). RED: the tip's order
    // (the old reading first: the verdict «unmeasured», every start passes and all land together)
    const measuredScene = async (JMod, tag) => {
      const d = u2world('measured-' + tag, (dd) => [{ ...seedRec('jb-0574d222'), cmd: { argv: ['/bin/true'], cwd: dd }, memoryMb: 1500 }, { ...seedRec('jb-0574d223'), cmd: { argv: ['/bin/true'], cwd: dd }, memoryMb: 1500 }]);
      const rec = stalled('held'), J = u2engine(JMod, d, rec);
      J._instanceLimit = () => ({ mb: 16384, why: 'a made-up limit' });
      const A = J.jobs.get('jb-0574d222'), B = J.jobs.get('jb-0574d223');
      A._use = { mb: 900, at: Date.now() - 3600e3 };   // a reading of its EARLIER run (the sampler's only write; nothing clears it)
      try { J._spawn(A, 'manual'); } catch { }
      await answerOf(J, A);   // B-574d family (4): the verdict read once its bound answered (within it the start is not measured yet, as at the base)
      const waited = !!(A.runs[A.runs.length - 1] || {}).diskWait;
      const v = J._budgetVerdict(B, M.memoryMbOf(B, J._memoryCtx({ hub: true })), null), facts = J._budgetFacts();
      J.shutdown();
      return { waited, judged: !!v.judged, holders: (v.holders || []).map((h) => `${h.id}:${h.mb}`), why: v.why || null, facts };
    };
    const g1 = await measuredScene({ JobManager }, 'cure');
    ok(g1.waited && g1.judged && g1.holders.some((h) => h === 'jb-0574d222:1500') && g1.facts && !g1.facts.unmeasured && g1.facts.usedMb === 1500, 'r10129 MUST B: a job MEASURED IN AN EARLIER RUN whose start now waits for the disk counts its ASK (the one accessor): a second start is judged beside it; the status line shows the ask, never «unmeasured»', g1);
    const g2 = await measuredScene(u2copy('    if (this._waitsForDisk(run)) {\n', '    if (j._use) return j._use;   // the tip\'s order: an old reading first\n    if (this._waitsForDisk(run)) {\n', 'the accessor\'s order', 'tip-order'), 'red');
    ok(g2.waited && !g2.judged && g2.why === 'unmeasured', 'RED (the tip\'s order: the old reading first): the verdict «unmeasured» — the second start passes unjudged (the law above bites)', g2);
    // (s1) A BOOT REPLAY is never refused by a guess: the waiting asks beside it are left out of its verdict (a slow disk refuses no
    // replay a fast one would start); a person's start is judged beside them. RED: the waiting asks counted for a boot replay
    const bootScene = async (JMod, tag) => {
      const d = u2world('bootv-' + tag, (dd) => ['jb-0574d224', 'jb-0574d225', 'jb-0574d226'].map((id) => ({ ...seedRec(id), cmd: { argv: ['/bin/true'], cwd: dd } })));
      const rec = stalled('held'), J = u2engine(JMod, d, rec);
      J._instanceLimit = () => ({ mb: 16384, why: 'a made-up limit' });
      for (const id of ['jb-0574d224', 'jb-0574d225']) { try { J._spawn(J.jobs.get(id), 'manual'); } catch { } }
      for (const id of ['jb-0574d224', 'jb-0574d225']) await answerOf(J, J.jobs.get(id));   // B-574d family (4): the verdict read once its bound answered (within it the start is not measured yet, as at the base)
      const C = J.jobs.get('jb-0574d226'), mem = M.memoryMbOf(C, J._memoryCtx({ hub: true }));
      const vb = J._budgetVerdict(C, mem, null, 'boot'), vm = J._budgetVerdict(C, mem, null, 'manual');
      J.shutdown();
      return { bootHolders: (vb.holders || []).length, bootRefused: !!vb.refused, manualJudged: !!vm.judged, manualHolders: (vm.holders || []).length };
    };
    const v1 = await bootScene({ JobManager }, 'cure');
    ok(v1.bootHolders === 0 && !v1.bootRefused && v1.manualJudged && v1.manualHolders === 2, 'r10129 (s1): a BOOT REPLAY beside two starts waiting for the disk is NOT judged by their asks (never refused by a guess — the gate\'s comment holds); a person\'s start is judged beside them', v1);
    const v2 = await bootScene(u2copy("    if (trigger === 'boot') { for (let k = running.length - 1; k >= 0; k--) if (running[k].use && running[k].use.waiting) running.splice(k, 1); }\n", '', 'the boot replay\'s verdict', 'boot-counted'), 'red');
    ok(v2.bootHolders === 2, 'RED (the waiting asks counted for a boot replay): a slow disk alone judges — and can refuse — a replay (the law above bites)', v2);
  }
  {
    // R5: STOPPING A SCHEDULE while its child's start waits for the disk ends that start (the ender the removal uses): no child at the
    // landing. RED: the Stop's ender out (a child after the person stopped its schedule)
    const cronStop = async (JMod, tag) => {
      const d = u2world('cronstop-' + tag, (dd) => [{ id: 'jb-0574d227', kind: 'cron', name: 'u2 cron stop', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() - 1000, runs: [], createdAt: T0 - H }]);
      const rec = stalled('held'), J = u2engine(JMod, d, rec), cron = J.jobs.get('jb-0574d227');
      const child = [...J.jobs.values()].find((x) => x.cronParent === 'jb-0574d227') || null;
      const waited = !!(child && (child.runs[child.runs.length - 1] || {}).diskWait);
      J.stop(cron); landAll(rec);
      const c = child ? await childOf(J, child) : { spawned: 0 }, words = child ? wordsOf(J, child) : '';
      killKid(child); J.shutdown();
      return { waited, spawned: c.spawned, words };
    };
    const t1 = await cronStop({ JobManager }, 'cure');
    ok(t1.waited && t1.spawned === 0 && /^not started: its schedule was stopped while it waited for the disk — no process was started$/.test(t1.words), 'r10129 R5: STOPPING A SCHEDULE while its child\'s start waits for the disk ends that start, said — no child at the landing (the removal\'s own ender)', t1);
    const t2 = await cronStop(u2copy("    if (job.kind === 'cron') this._endDiskWaits(job, 'stopped');", '    // (the Stop ends no waiting child)', 'the Stop\'s ender', 'no-r5'), 'red');
    ok(t2.spawned === 1, 'RED (the Stop\'s ender out): a child at the landing after the person stopped its schedule (the law above bites)', t2);
  }
  {
    // R6: NO SPAWN, NO TIME — a run's clock is ONE rule (src/job-model.js ranFromOf): its spawn; none while it waits, none for a run that
    // ended without a spawn (a Stop while it waited); an older release's run keeps its stamp. Every reader takes it (the snapshot's and
    // both run lists' ranFrom; the card, the history row, the command, the agent's runStartedAt). RED: the ended run left unmarked
    const model = [M.ranFromOf({ startedAt: 100, spawnedAt: 150 }), M.ranFromOf({ startedAt: 100, diskWait: true }), M.ranFromOf({ startedAt: 100, endedAt: 200, notSpawned: true }), M.ranFromOf({ startedAt: 100, endedAt: 200 })];
    ok(model.join() === '150,,,100', 'r10129 R6: the ONE rule — a spawned run its spawn, a waiting run none, a run ended without a spawn none, an older release\'s run its stamp', model);
    const noTimeScene = async (JMod, tag) => {
      const d = u2world('notime-' + tag, u2task('jb-0574d228')), rec = u2stallSpec(standIn({ autoLand: true })), J = u2engine(JMod, d, rec), job = J.jobs.get('jb-0574d228');
      try { J._spawn(job, 'manual'); } catch { }
      const waiting = J.snapshot(job).run;
      J.stop(job);
      const ended = J.snapshot(job).run, raw = job.runs[job.runs.length - 1];
      landAll(rec); await J.startAnswer(job, 0); killKid(job); J.shutdown();
      return { waitingFrom: waiting.ranFrom, endedFrom: ended.ranFrom, cause: ended.cause, startedAt: raw.startedAt, notSpawned: !!raw.notSpawned };
    };
    const n1 = await noTimeScene({ JobManager }, 'cure');
    ok(n1.waitingFrom === null && n1.endedFrom === null && n1.cause === 'not-started' && n1.notSpawned, 'r10129 R6: a run waiting for the disk, then stopped — its snapshot carries NO clock while it waits and none once it ended not started', n1);
    const n2 = await noTimeScene(u2copy("    delete run.diskWait; run.notSpawned = true; run.endedAt = now(); run.cause = 'not-started'; run.startFailed = why;   // r10129 (R6)", "    delete run.diskWait; run.endedAt = now(); run.cause = 'not-started'; run.startFailed = why;   // r10129 (R6)", 'the never-spawned mark', 'no-mark'), 'red');
    ok(n2.endedFrom === n2.startedAt, 'RED (the ended run left unmarked): its wait reads as running time — the clock from the ask (the law above bites)', n2);
    const CLOCKS = [
      ['src/jobs.js', 'const spawnOf = (run) => M.ranFromOf(run);', 'the engine\'s clocks'],
      ['src/jobs.js', 'ranFrom: spawnOf(run),', 'the snapshot'],
      ['src/server/jobs-wiring.js', 'ranFrom: M.ranFromOf(r), endedAt:', 'the panel\'s run list'],
      ['src/server/jobs-wiring.js', '.map((r) => Object.assign({}, r, { ranFrom: M.ranFromOf(r) }))', 'the panel\'s whole runs'],
      ['src/lib/jobs-panel.js', 'else if (run.ranFrom && !run.endedAt) bits.push(durationMark(Date.now() - run.ranFrom));', 'the card'],
      ['src/lib/jobs-panel.js', "(run.ranFrom ? durationMark(run.endedAt - run.ranFrom) : run.unconfirmed ? '—' : t('not started'))", 'the history row'],   // r12818 c5: a run not confirmed shows a dash
      ['data/bin/vibespace-job', 'const t0 = run.ranFrom;', 'the command'],
      ['src/agent-routes.js', 'runStartedAt: v.run && v.run.ranFrom }', 'the agent\'s words'],
    ];
    const clockTexts = Object.fromEntries([...new Set(CLOCKS.map((x) => x[0]))].map((rel) => [rel, u2read(rel)]));
    const clockMissing = (texts) => CLOCKS.filter(([rel, needle]) => !(texts[rel] || '').includes(needle)).map(([, , what]) => what);
    ok(clockMissing(clockTexts).length === 0, `r10129 R6: EVERY READER takes the run's ONE clock (${CLOCKS.map((x) => x[2]).join(', ')})`, clockMissing(clockTexts));
    const plantedC = { ...clockTexts, 'data/bin/vibespace-job': clockTexts['data/bin/vibespace-job'].replace('const t0 = run.ranFrom;', 'const t0 = run.spawnedAt || run.startedAt;') };
    ok(clockMissing(plantedC).join() === 'the command', 'CONTROL (a reader of its own clock planted in the command): the search names it', clockMissing(plantedC));
    // 主开发 r10206: THE COMMAND's «last run» LINES (show, and a grant's read) say the run's clock in the HUB's words, or its absence —
    // «waiting for the disk», «not started» — never an instant the command formats itself. RED: the tip's lines (atWords over the ask's
    // moment: a waiting run printed as an ISO instant)
    const cliNow = clockTexts['data/bin/vibespace-job'];
    const fnOf = (name) => { const m = cliNow.match(new RegExp('^const ' + name + ' = .*$', 'm')); return m ? new Function(m[0] + '\nreturn ' + name + ';')() : null; };
    const runClockWords = fnOf('runClockWords'), atWordsTip = fnOf('atWords');
    const said = runClockWords ? [runClockWords({ run: { startedAt: 100, diskWait: true, ranFrom: null } }), runClockWords({ run: { startedAt: 100, endedAt: 200, ranFrom: null, cause: 'not-started' } }), runClockWords({ run: { startedAt: 100, ranFrom: 150 }, when: { runStartedAt: '2026-12-08 07:00 PT' } })] : [];
    const lastRunLines = (cliNow.match(/last run: \$\{runClockWords\(j\)\}/g) || []).length;
    ok(said.join('|') === 'waiting for the disk|not started|2026-12-08 07:00 PT' && lastRunLines === 2 && !/atWords\([^)]*'runStartedAt'/.test(cliNow), 'r10206: the command\'s two «last run» lines say the run\'s clock in the hub\'s words, or its absence (waiting for the disk / not started) — never an instant formatted there', { said, lastRunLines });
    const ask = Date.UTC(2026, 11, 8, 10), tipSays = atWordsTip ? atWordsTip({ run: { startedAt: ask, diskWait: true } }, 'runStartedAt', ask) : '';
    ok(tipSays === '2026-12-08T10:00:00.000Z', 'RED (the tip\'s lines — atWords over the ask\'s moment): a run waiting for the disk printed as an instant the command formats itself (the law above bites)', tipSays);
    // …AND NO READER COMPUTES A CLOCK OF ITS OWN (a negative search over src/lib, data/bin and the agent's routes): a start-or-ask
    // fallback, a duration from a run's ask, an instant of a run's start from its ask. CONTROL: a planted one is named by its file
    const OWN_CLOCK = [/spawnedAt\s*\|\|/, /(?:Date\.now\(\)|\bendedAt)\s*-\s*\(?\s*[\w.?]*\brun\.startedAt\b/, /atWords\([^)]*'runStartedAt'/];
    const readerFiles = [...trackedFiles(ROOT, 'src/lib').filter((f) => f.endsWith('.js')), ...trackedFiles(ROOT, 'data/bin'), 'src/agent-routes.js'];   // git's own list (§96): a built bundle is no source
    const ownClocks = (textOf) => readerFiles.flatMap((rel) => { const t = textOf(rel); return OWN_CLOCK.some((rx) => rx.test(t)) ? [rel] : []; });
    const readerText = (rel) => { try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch { return ''; } };
    ok(readerFiles.length > 50 && ownClocks(readerText).length === 0, `r10206: NO READER computes a run's clock of its own — ${readerFiles.length} files of src/lib, data/bin and the agent's routes searched (a start-or-ask fallback, a duration or an instant from the ask)`, ownClocks(readerText));
    ok(ownClocks((rel) => (rel === 'src/lib/jobs-panel.js' ? readerText(rel) + '\nconst t0 = run.spawnedAt || run.startedAt;\n' : readerText(rel))).join() === 'src/lib/jobs-panel.js', 'CONTROL (a reader of its own clock planted in the panel): the search names it');
    // 主开发 r10206 (4): BOTH CREATE DOORS forward the wait the one answer carries — a disk wait (its code and words) and a wait for its
    // values or its storage (state waiting, its words). CONTROL: a door that drops the second is named
    const CREATE_DOORS = [['src/agent-routes.js', 'the agent\'s create'], ['src/server/jobs-wiring.js', 'the panel\'s create']];
    const FWD = "...(r.state === 'waiting' ? { state: r.state, waitFor: r.waitFor, after: r.after } : {})";
    const dropped = (textOf) => CREATE_DOORS.filter(([rel]) => !textOf(rel).includes(FWD)).map(([, what]) => what);
    ok(dropped(readerText).length === 0, 'r10206 (4): both create doors forward a wait for its values or its storage (state, its words) beside the disk\'s code', dropped(readerText));
    ok(dropped((rel) => (rel === 'src/server/jobs-wiring.js' ? readerText(rel).replace(FWD, '') : readerText(rel))).join() === 'the panel\'s create', 'CONTROL (a create door that drops the wait, planted): named');
  }
  // RED CONTROL: the change removed — the old synchronous save (the writer bypassed)
  const jsrcU4 = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
  const aU4 = "  _writer() { return this.d.writer || require('./store-writer.js').storeWriter(); }";
  const SyncJ = mutantCopies('jobs-triage-u4', ROOT).load('src/jobs.js', anchored(jsrcU4, aU4, "  _writer() { return { dirty: (f, o) => fs.writeFileSync(f, o.produce()), durable: async () => true, pending: () => false, flushSync: () => ({ written: [], left: [] }), exitStartedAt: () => null }; }"), 'sync-save');
  const r = scene(SyncJ, 'red');
  ok(!r.unchanged, 'U4 CONTROL: the old synchronous save (the writer bypassed, a mutant copy) ⇒ jobs.json is written on the main thread at the change — the first check above would be red');
  r.J.shutdown();
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
