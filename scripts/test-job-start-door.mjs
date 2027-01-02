#!/usr/bin/env node
// test-job-start-door — B-574d family (4), THE JOBS DOOR (主开发 r11357 / r11620), with the full rounds' legs of r12779 (s6's fire) and
// r12818: a start waits on nothing — the run's record handed with its mark, the spec at its landing, ONE child at the spec's landing;
// the bound, the enders, a schedule stopped, no notice on a fire, the reply's start part. Its adopted run and the landing's legs are
// test-job-start-landing. Split out of test-job-start-starter by its sections (主开发 r12879: each part under 10 s by a quiet reading);
// every leg moved word for word.
// FAST, in-process: the real engine, the real wrapper over scratch data folders, the real starter (small node children).
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// r6779: a process's END awaited as a fact — true once it no longer runs as that identity (gone, recycled or a zombie), within `ms`
const D = scratch('job-start-door'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const mine = [];   // every identity this suite made (a wrapper: its group) — ended at exit, by identity
const endMine = () => { for (const m of mine) { try { PI.signalIdentity(m, 'SIGKILL', { group: !!m.group }); } catch { } } };
process.on('exit', () => { endMine(); try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { endMine(); process.exit(1); });
// a secret-shaped name in the hub's env, built at runtime (never a literal in the tree)
const SEC_NAME = ['VS', 'J91AA', 'TO' + 'KEN'].join('_'), SEC_VAL = ['s', 'ek', 'ret'].join('') + '-' + process.pid;
process.env[SEC_NAME] = SEC_VAL;
// THE COUNTER (test-hub-program-starts' own): every async child start of THIS process goes through ChildProcess.prototype.spawn; the
// synchronous forms too — patched BEFORE the engine is required (its bindings are taken at its load)
const CP = require('child_process');
let starts = 0;
const realSpawn = CP.ChildProcess.prototype.spawn;
CP.ChildProcess.prototype.spawn = function (...a) { starts++; return realSpawn.apply(this, a); };
for (const k of ['spawnSync', 'execFileSync', 'execSync']) { const real = CP[k]; CP[k] = function (...a) { starts++; return real.apply(this, a); }; }

const CS = require(path.join(ROOT, 'src/server/child-starter.js'));
const JM = require(path.join(ROOT, 'src/jobs.js'));
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const MJ = mutantCopies('job-start-door', ROOT);
const OWNER = { conversation: { backend: 'claude', id: 'conv-jss' }, sessionId: 'sess-jss', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const CALLER = { conversationId: 'conv-jss', sessionId: 'sess-jss', sessionCreatedAt: 1, groups: new Set() };
const LOGS = [];
const folder = (tag, wrapperText = WRAP) => { const dd = path.join(D, tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true }); fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), wrapperText); return dd; };
const depsOf = (dd, extra = {}) => ({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => LOGS.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], ...extra });
const engines = [];
const engine = (Mod, dd, extra) => { const jm = new Mod.JobManager(depsOf(dd, extra)); jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = []; engines.push(jm); return jm; };
/** a job made and started, its press answered as a route answers it (startAnswer since the press) */
async function made(jm, spec) {
  const t0 = Date.now();
  const r = jm.create({ ...spec, owner: OWNER }, CALLER);
  const job = r && r.job ? jm.jobs.get(r.job.id) : null;
  const a = await jm.startAnswer(job, t0);
  return { r, job, a };
}
/** its wrapper's own stamp, alive — then the wrapper (its group) is this suite's to end */
/** the job's OWN command under its wrapper (the wrapper's children), by identity: what a red copy that kills the wrapper ALONE leaves
 *  orphaned — its group's leader gone, the exit's group kill (by the wrapper's identity) refuses it. Recorded here, each is this suite's
 *  to end at its exit one by one (the kit read a `sleep` of this suite alive after it: scene ②'s red, 11-26) */

const S = CS.createChildStarter(); CS.setChildStarter(S);
await S.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });   // the starter's own start (one, made once) — before any window

// r12875 (a): WHERE THE SECONDS GO — each section's own milliseconds, printed in the suite's output (the quiet reading's list)
const SEC = []; let secAt = Date.now(), secName = 'setup';
const T = (name) => { const t = Date.now(); SEC.push([secName, t - secAt]); secAt = t; secName = name; };
T('§F4 the jobs door: its world and R3 / R2');
console.log('§F4 B-574d family (4), the jobs door (主开发 r11357 / r11620): a start waits on nothing — the writer\'s thread PLANTED');
// ── 主开发 r11357 / r11620 — B-574d FAMILY (4), THE JOBS DOOR: A START WAITS ON NOTHING. The REAL store writer on a stand-in thread whose
// jobs.json write is HELD (scripts/fixtures/store-stand-writer.cjs, lane lg-store-writes's plant: holdUntil — a fact, never a clock).
// R3: the step after the landing (the spawn) never runs before it and runs ONCE after it — also pressed twice while held, and with every
// ender of the interleaving list meanwhile (a Stop, a removal, its schedule stopped, the hub stopping); R1: past the bound the press is
// told «waiting for the disk» (today's words). REDS: the one wait planted back (the loop held); a spawn at the record's landing
{
  const SANDf = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(D, 'f4-stand')), writersF = [], SWf = require(path.join(ROOT, 'src/store-writer.js'));
  const mkWf = (SWm = SWf) => { const W = SWm.create({ log: { log() { }, warn() { }, error() { } }, workerPath: SANDf.path, durableMs: 1500, graceMs: 600 }); writersF.push(W); return W; };   // SWm: a writer copy (r14809's red)
  const ACC = { view: 'all', control: 'all' }, T0 = Date.now(), H = 3600e3;
  const u2task = (id) => (dd) => [{ id, kind: 'task', name: 'f4 ' + id.slice(-2), state: 'done', owner: OWNER, access: ACC, cmd: { argv: ['/bin/true'], cwd: dd }, runs: [], createdAt: T0 - H }];
  const u2copy = (from, to, why, tag) => MJ.load('src/jobs.js', anchored(JSRC, from, to, why), tag);
  const u2read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const killKid = () => { };   // a /bin/true job's wrapper ends by itself
  const f4world = async (JMod, tag, seed, { SWm, ...deps } = {}) => {
    const d = folder('f4-' + tag), W = mkWf(SWm), owner = [], recs = seed(d);
    fs.writeFileSync(path.join(d, 'jobs.json'), JSON.stringify(recs));
    const J = engine(JMod, d, { writer: W, startBoundMs: 60000, ...deps });
    const n0 = J._notifyOwner.bind(J); J._notifyOwner = (job, ev) => { owner.push(job.id); return n0(job, ev); };   // the owner's notices (what the spend guard can count)
    await until4(() => J.ready && J.jobs.size >= recs.length, 5000);   // 主开发 r12818 c2: a scene takes its job only once the engine HOLDS it — and READY (F-G's gate: an EMPTY world's create met an engine held for its lock's late landing: refused «not ready») (under load its store's read can land after the boot returned)
    return { J, W, d, owner };
  };
  const until4 = async (fn, ms = 5000) => { const t = Date.now(); while (Date.now() - t < ms) { if (fn()) return true; await new Promise((r) => setTimeout(r, 10)); } return !!fn(); };
  const spawnsOf = (job) => ((job && job.runs) || []).filter((r) => r.spawnedAt).length;   // r12818 c2: no job yet ⇒ nought (a wait goes on), never a throw
  const settledOf = (p) => { const s = { done: false, v: null }; p.then((v) => { s.done = true; s.v = v; }); return s; };
  const specOf = (J, job) => { const run = job.runs[job.runs.length - 1]; return path.join(J._ctlDir(job, run.startedAt), `spec.${run.startedAt}.json`); };
  // one start of a task, jobs.json HELD on the thread; `between` runs while it is held (an ender, a second press); then the storage answers
  const heldStart = async (JMod, tag, { between = null, deps = {}, stub = null, landMs = 1500 } = {}) => {   // landMs: how long a child behind the storage's answer is waited for (a scene in which none may come waits it out)
    const w = await f4world(JMod, tag, u2task('jb-0574d4' + tag.slice(0, 2).replace(/[^0-9a-f]/g, '0')), deps), J = w.J, job = [...J.jobs.values()][0];
    if (stub) stub(J);
    SANDf.clearApplied('jobs.json'); SANDf.holdUntil('jobs.json');
    let sync = 0; const fs0 = w.W.flushSync; w.W.flushSync = (...a) => { sync++; return fs0.apply(w.W, a); };   // a synchronous wait asked of the writer — the loop held
    let turned = false; setImmediate(() => { turned = true; });
    const p0 = Date.now(); let threw = null;
    try { J._spawn(job, 'manual'); } catch (e) { threw = e.message; }
    const syncAtReturn = sync; w.W.flushSync = fs0;
    const answer = settledOf(J.startAnswer(job, 0)), returnedIn = Date.now() - p0;
    await new Promise((r) => setImmediate(r));
    await until4(() => SANDf.applied('jobs.json').includes('hold'), 3000);   // the record's write reached the thread and is held there
    const during = { syncAtReturn, turned, answered: answer.done, spawned: spawnsOf(job), specOnDisk: job.runs.length ? fs.existsSync(specOf(J, job)) : false, diskWait: !!(job.runs[job.runs.length - 1] || {}).diskWait, held: SANDf.applied('jobs.json').includes('hold') };
    const mid = between ? await between({ J, job, answer }) : null;
    SANDf.unhold('jobs.json');
    await until4(() => answer.done);
    await until4(() => spawnsOf(job) > 0 || !J.jobs.has(job.id) || (job.runs[job.runs.length - 1] || {}).endedAt, landMs);
    await new Promise((r) => setTimeout(r, 50));   // a landing that could still spawn has had its turn
    const out = { threw, returnedIn, during, mid, answer: answer.v, spawned: spawnsOf(job), state: job.state, owner: w.owner.length };
    killKid(job); J.shutdown();
    return out;
  };
  // THE LAW (R3): held — the press returns at once, the loop turns, nothing spawns, no spec on disk before the record; released — ONE spawn,
  // answered by the starter
  const g = await heldStart(JM, 'law');
  ok(!g.threw && g.during.syncAtReturn === 0 && g.during.held && g.during.turned && !g.during.answered && g.during.spawned === 0 && !g.during.specOnDisk && g.during.diskWait && g.spawned === 1 && !!g.answer && !g.answer.error,
    'B-574d family (4) THE JOBS DOOR: with jobs.json\'s write HELD on the writer\'s thread the start returns at once and the loop turns (a timer of the turn fired) — no child, no spec on disk; released, its spec lands and ONE child is spawned, the press answered by the starter', g);
  // RED: the one wait planted back (the record's synchronous flush) — the loop held for the writer's bound (the planted line read, the hold
  // in force: its witness)
  const PLANT = u2copy("    this._ride(this.file, 'the run\\'s intent', () => {", "    globalThis.__f4Plant = (globalThis.__f4Plant || 0) + 1; this._onDisk(this.file, 'the run\\'s intent');   /* RED: the one wait planted back */\n    this._ride(this.file, 'the run\\'s intent', () => {", 'the one wait planted back', 'f4-plant');
  globalThis.__f4Plant = 0;
  const gr = await heldStart(PLANT, 'plant');
  ok(globalThis.__f4Plant === 1 && gr.during.syncAtReturn >= 1 && gr.during.held, `RED (the one wait planted back, in a copy — its line read, the hold in force): the start asked the writer to wait on the hub's loop (${gr.during.syncAtReturn} synchronous flush, ${gr.returnedIn} ms) (the law above bites)`, { plant: globalThis.__f4Plant, sync: gr.during.syncAtReturn, held: gr.during.held });
  // R2 (1) PRESSED TWICE WHILE HELD: one run, both presses answered by its ONE answer
  const twice = await heldStart(JM, 'twice', { between: async ({ J, job, answer }) => { const r2 = J.start(job); const p2 = J.startAnswer(job, Date.now()); return { r2: { code: r2.code || null, error: r2.error || null }, same: p2 === J.startAnswer(job, 0), runs: job.runs.length }; } });
  ok(twice.mid && !twice.mid.r2.error && twice.mid.r2.code === 'waiting-disk' && twice.mid.same && twice.spawned === 1, 'R2 (1) PRESSED TWICE WHILE THE WRITE IS HELD: the second press finds the waiting run and waits for ITS one answer — one run, ONE child', twice);
  // R2 (2) (3) (5) AN ENDER WHILE HELD — a Stop, a removal, the hub stopping: no child at the landing, the press answered with that
  // ender's words; nothing notified to the owner (the spend guard counts nothing: no notice, no run)
  const stopG = await heldStart(JM, 'stop', { between: async ({ J, job }) => { J.stop(job); } });
  ok(stopG.spawned === 0 && !!stopG.answer && /^not started: stopped while it waited for the disk — no process was started$/.test(stopG.answer.error || '') && stopG.owner === 0, 'R2 (2) A STOP WHILE THE WRITE IS HELD: no child at the landing; the press answered «not started: stopped while it waited for the disk»; no notice to the owner', stopG);
  const rmG = await heldStart(JM, 'rm', { between: async ({ J, job }) => { J.rm(job, { stop: true }); } });
  ok(rmG.spawned === 0 && !!rmG.answer && /^not started: removed while it waited for the disk — no process was started$/.test(rmG.answer.error || '') && rmG.owner === 0, 'R2 (3) A REMOVAL WHILE THE WRITE IS HELD: no child at the landing; the press answered «removed while it waited for the disk»', rmG);
  const RM_SILENT = u2copy("    if (this._waitsForDisk(last)) this._waitedNotStarted(job, last, 'removed while it waited for the disk');", '', 'the removal\'s ender', 'f4-rm-silent');
  const rmR = await heldStart(RM_SILENT, 'rmred', { deps: { startBoundMs: 300 }, between: async ({ J, job }) => { J.rm(job, { stop: true }); } });
  // (r11679: the bound always settles — in this copy the press is answered at its bound in the bound's own words, never «removed»)
  ok(rmR.spawned === 0 && !/removed while it waited for the disk/.test((rmR.answer && rmR.answer.error) || ''), 'RED (the removal ends no waiting start, in a copy): the press is never told its job was removed (answered only at its bound, in the bound\'s words) (the law above bites)', rmR.answer);
  // 主开发 r11679 THE BOUND ALWAYS SETTLES (by construction): a copy with the Stop's own word cut — the press is still answered at the bound,
  // «not started» in the run's own words. RED: that copy with the bound's old early return — the press waits past its bound
  const CUT = "    this._answerEnd(run, { error: `not started: ${why} — no process was started`, code: 'not-started' });   // r11620: a press still waiting hears it\n";
  const SILENT = u2copy(CUT, '', 'the Stop\'s word cut', 'f4-silent');
  const OLDBOUND = MJ.load('src/jobs.js', anchored(anchored(JSRC, CUT, '', 'the Stop\'s word cut'), "    if (!a || a.done) return;\n    // 主开发 r11679", "    if (!a || a.done || run._spawned || run.endedAt || run.cancelled) return;   /* RED: the bound's old early return */\n    // 主开发 r11679", 'the bound settles'), 'f4-oldbound');
  const boundScene = async (JMod, tag) => {
    const w = await f4world(JMod, tag, u2task('jb-0574d4b0'), { startBoundMs: 300 }), J = w.J, job = [...J.jobs.values()][0];
    SANDf.holdUntil('jobs.json');
    try { J._spawn(job, 'manual'); } catch { }
    const answer = settledOf(J.startAnswer(job, 0));
    J.stop(job);
    await until4(() => answer.done, 1200);
    const out = { done: answer.done, v: answer.v, ended: !!(job.runs[job.runs.length - 1] || {}).endedAt };
    SANDf.unhold('jobs.json'); await new Promise((r) => setTimeout(r, 50)); J.shutdown();
    return out;
  };
  const bs = await boundScene(SILENT, 'bound'), bsr = await boundScene(OLDBOUND, 'boundred');
  ok(bs.done && /^not started: stopped while it waited for the disk — no process was started$/.test((bs.v && bs.v.error) || '') && bs.ended, 'r11679 THE BOUND ALWAYS SETTLES: with the Stop\'s own word cut (a copy), the press is still answered at its bound — «not started: stopped while it waited for the disk»', bs);
  ok(bsr.ended && !bsr.done, 'RED (the Stop\'s word cut AND the bound\'s old early return, in a copy; its scene formed: the run ended): the press waits past its bound (the law above bites)', bsr);
  const hubG = await heldStart(JM, 'hub', { between: async ({ J, job }) => { J._waitingStartsEnd(); return { runs: job.runs.length, state: job.state }; } });
  ok(hubG.spawned === 0 && !!hubG.answer && hubG.answer.code === 'not-on-disk' && /^not started \(manual\): its run could not be recorded on disk first \(the hub is stopping\) — no process was started; start it again once the storage answers$/.test(hubG.answer.error || ''), 'R2 (5) THE HUB STOPPING WHILE THE WRITE IS HELD (its exit\'s hand-over): taken back by name, as before the cure — no child, the press answered with the refusal (not-on-disk)', hubG);
T('§F4 R1 the bound');
  // R1 PAST THE BOUND: told «waiting for the disk» at the bound (the same words as before the cure), ONE child at the later landing
  const pastG = await heldStart(JM, 'past', { landMs: 20000 /* (the press was answered at its bound, so nothing else is waited for here: 1.5 s were too few where the disk was slow) */, deps: { startBoundMs: 0 }, between: async ({ answer }) => { await until4(() => answer.done, 2000); return { at: answer.v }; } });
  ok(!!pastG.mid && !!pastG.mid.at && pastG.mid.at.waiting === 'disk' && /^waiting for the disk: its run is not on disk yet \(its write was still held by the storage at the bound \(\d+\.\d s\)\) — it starts once, when the storage answers$/.test(pastG.mid.at.words || '') && pastG.spawned === 1, 'R1 THE BOUND KEPT: a start whose record is still held at its bound is told «waiting for the disk» (the words a slow disk gave before) — and ONE child at the later landing', pastG);
  // 主开发 r14809 (the round's must): a start whose record's write FAILS by a coded error (the stand-in's EIO, its message «the storage
  // failed»): at its bound the words reach the job's OWNER CONVERSATION (the events ring), the next start's answer (_waitWords) and the
  // press — every one reads the writer's CODE, never its message. RED: the tip's own line (the writer's message, forPerson, handed in)
  // (the scene stands only where the failure is back before the bound: at 0.4 s it was not, once, on a crowded machine, and the words were rightly those of a write still held. Then it is played once more with a bound of six seconds)
  const failScene = async (...a) => { const o = await failOnce(400, ...a); return /still held by the storage/.test(o.words) ? failOnce(6000, a[0], a[1] + '-again', ...a.slice(2)) : o; };
  const failOnce = async (startBoundMs, JMod, tag, id, SWm) => {
    const w = await f4world(JMod, tag, u2task(id), { startBoundMs, SWm }), J = w.J, job = [...J.jobs.values()][0];
    SANDf.clearApplied('jobs.json'); SANDf.failOn('jobs.json', true);
    try { J._spawn(job, 'manual'); } catch { }
    const answer = settledOf(J.startAnswer(job, 0));
    await until4(() => answer.done, startBoundMs + 3000);
    const run = job.runs[job.runs.length - 1] || {};
    const out = { failed: SANDf.applied('jobs.json').includes('fail'), answered: answer.done, words: String((answer.v && answer.v.words) || ''), wait: String(run._waitWords || ''), ring: (J.events || []).filter((e) => e.jobId === job.id).map((e) => String(e.what || '')).join('\n') };
    SANDf.failOn('jobs.json', false); J.shutdown();
    return out;
  };
  const coded = (x) => /the write failed \(EIO\)/.test(x) && !/the storage failed/.test(x);
  const fg = await failScene(JM, 'fail', 'jb-0574d4f0');
  ok(fg.failed && fg.answered && coded(fg.words) && coded(fg.wait) && coded(fg.ring), 'r14809 THE DISK WAIT\'s WORDS READ THE CODE: a start whose record\'s write failed (EIO, its message «the storage failed») is told at its bound «the write failed (EIO)» — the press\'s answer, the next start\'s wait words and the owner conversation\'s ring hold the code, never the message', fg);
  // the red is 96eacbdb4 WHOLE: its jobs line (the person's word handed in) AND its writer (the field set for a coded failure too —
  // r14810 keeps the field for a codeless failure alone, so the jobs line by itself would read the code)
  const TIPLINE = u2copy("    if (w && w.why === 'failed') return `the write failed (${w.code || 'an error'})`;", "    if (w && w.why === 'failed') return `the write failed (${w.forPerson || w.code || 'an error'})`;", 'the tip\'s person word handed in', 'f4-person');
  const SW96 = MJ.load('src/store-writer.js', anchored(fs.readFileSync(path.join(ROOT, 'src/store-writer.js'), 'utf8'), 'const forPersonOf = (e) => { if (e && e.code) return {}; const m', 'const forPersonOf = (e) => { const m', 'the field for a coded failure too'), 'f4-writer-96');
  const fr = await failScene(TIPLINE, 'failred', 'jb-0574d4f1', SW96);
  ok(fr.failed && /the storage failed/.test(fr.words) && /the storage failed/.test(fr.ring), 'RED (96eacbdb4 whole, in a copy — its jobs line and its writer: the writer\'s message handed in): the press\'s answer and the owner conversation\'s ring read the writer\'s whole message (the law above bites)', fr);
  // R1 THE BOUND IS THE WRITER's OWN — its synchronous bound (a third of its grace), measured on ITS clock: with no seam, a start held is not
  // told «waiting» at once but at that bound. RED: the bound read across two clocks (the writer's monotonic deadline less the engine's
  // Date.now — the tip before this cure): every start told «waiting for the disk» at once
  const syncScene = async (JMod, tag) => {
    const w = await f4world(JMod, tag, u2task('jb-0574d4b1'), { startBoundMs: undefined }), J = w.J, job = [...J.jobs.values()][0];
    SANDf.holdUntil('jobs.json');
    try { J._spawn(job, 'manual'); } catch { }
    const answer = settledOf(J.startAnswer(job, 0));
    await new Promise((r) => setTimeout(r, 60));
    const early = answer.done;
    await until4(() => answer.done, 3000);
    const out = { early, done: answer.done, v: answer.v };
    SANDf.unhold('jobs.json'); await until4(() => spawnsOf(job) > 0, 3000); await new Promise((r) => setTimeout(r, 50)); J.shutdown();
    return out;
  };
  const CLOCKS = MJ.load('src/jobs.js', anchored(anchored(JSRC, "    const syncMs = W0 && typeof W0.flushDeadline === 'function' ? W0.flushDeadline() - W0.flushDeadline(0) : null;", "    const dl = W0 && typeof W0.flushDeadline === 'function' ? W0.flushDeadline() : null;   /* RED: the bound across two clocks */", 'the writer\'s deadline'),
    "this.d.startBoundMs != null ? this.d.startBoundMs : Number.isFinite(syncMs) && syncMs >= 0 ? syncMs : START_BOUND_MS", "this.d.startBoundMs != null ? this.d.startBoundMs : dl != null ? dl - now() : START_BOUND_MS", 'the bound across two clocks'), 'f4-clocks');
  const sy = await syncScene(JM, 'sync'), syr = await syncScene(CLOCKS, 'syncred');
  ok(!sy.early && sy.done && !!sy.v && sy.v.waiting === 'disk', 'R1 THE BOUND IS THE WRITER\'s OWN (its synchronous bound, on its own clock): a start whose record is held is not told «waiting» at once — it is told at that bound', sy);
  ok(syr.early, 'RED (the bound read across two clocks, in a copy — the tip before this cure): every start told «waiting for the disk» at once (the law above bites)', syr);
  // RED: the spawn at the RECORD's landing, before its spec's — the child's spec not on disk when it is asked (its starter's ask, read there)
  const seen = (J) => { const a0 = J._askStart.bind(J); J.__seen = []; J._askStart = (job, argv, specPath, trigger) => { J.__seen.push(fs.existsSync(specPath)); return a0(job, argv, specPath, trigger); }; };
  const EARLY = u2copy("this._specStore(job, run, specPath, specBytes); specBytes = null; this._ride(specPath, 'its spec', landed); });", "this._specStore(job, run, specPath, specBytes); specBytes = null; landed(); });   /* RED: the child at the record's landing */", 'the spawn rides the spec', 'f4-early');
  const early = await (async () => { let J0 = null; const o = await heldStart(EARLY, 'early', { stub: (J) => { seen(J); J0 = J; } }); return { ...o, seen: J0.__seen }; })();
  const okSeen = await (async () => { let J0 = null; await heldStart(JM, 'seen', { stub: (J) => { seen(J); J0 = J; } }); return J0.__seen; })();
  ok(okSeen.length === 1 && okSeen[0] === true, 'R3 THE CHILD AFTER ITS SPEC: the starter is asked once, its spec on disk at that instant', okSeen);
  ok(early.seen.length === 1 && early.seen[0] === false, 'RED (the child at the record\'s landing, in a copy): the starter is asked before its spec is on disk (the law above bites)', early.seen);
T('§F4 R2 (4) a schedule stopped');
  // R2 (4) ITS SCHEDULE STOPPED WHILE A FIRE's CHILD WAITS: the child's start ended, no child at the landing — ONE fire, at most ONE run, no
  // notice to the owner (the spend guard counts a result's notice; none is made)
  {
    const w = await f4world(JM, 'cron', (dd) => [{ id: 'jb-0574d4c1', kind: 'cron', name: 'f4 cron', state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() + 3600e3, runs: [], createdAt: T0 - H }]);
    const J = w.J, cron = J.jobs.get('jb-0574d4c1');
    SANDf.holdUntil('jobs.json');
    cron.nextFireAt = Date.now() - 1000;
    await J._cronTick().catch(() => { });
    const child = [...J.jobs.values()].find((x) => x.cronParent === cron.id) || null, answer = child ? settledOf(J.startAnswer(child, 0)) : { done: false };
    J.stop(cron);
    SANDf.unhold('jobs.json');
    await until4(() => answer.done);
    await new Promise((r) => setTimeout(r, 100));
    const out = { child: !!child, spawned: child ? spawnsOf(child) : -1, runs: child ? child.runs.length : 0, answer: answer.v, owner: w.owner.length };
    if (child) killKid(child); J.shutdown();
    ok(out.child && out.spawned === 0 && out.runs === 1 && /its schedule was stopped while it waited for the disk/.test((out.answer && out.answer.error) || '') && out.owner === 0, 'R2 (4) ITS SCHEDULE STOPPED WHILE ITS FIRE\'s CHILD WAITS: the child\'s start ended «its schedule was stopped», no child at the landing — one fire, one run record, nothing spawned, no notice to the owner', out);
  }
T('§F4 s6 no notice on a fire');
  // r12779 s6: «NO NOTICE TO THE OWNER», DRIVEN ON A SCHEDULE's FIRE (a manual press is never notified, so it can never go red there): a
  // fire's child that waits for the disk, then a Stop of it, or its removal — no child, no notice. RED: a copy whose «not started» ender
  // notifies the owner for a start nobody pressed — the fire's version goes red
  {
    const fireEnder = async (JMod, tag, id, ender) => {
      const w = await f4world(JMod, 'fire-' + tag, (dd) => [{ id, kind: 'cron', name: 'fa fire ' + tag, state: 'scheduled', desiredUp: true, owner: {}, access: ACC, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['/bin/true'], cwd: dd } } }, nextFireAt: Date.now() + 3600e3, runs: [], createdAt: T0 - H }]);
      const J = w.J, cron = J.jobs.get(id);
      SANDf.holdUntil('jobs.json');
      cron.nextFireAt = Date.now() - 1000;
      await J._cronTick().catch(() => { });
      const child = [...J.jobs.values()].find((x) => x.cronParent === cron.id) || null, answer = child ? settledOf(J.startAnswer(child, 0)) : { done: false };
      if (child) ender(J, child);
      SANDf.unhold('jobs.json');
      await until4(() => answer.done);
      await new Promise((r) => setTimeout(r, 100));
      const out = { child: !!child, spawned: child ? spawnsOf(child) : -1, answer: answer.v, owner: w.owner.length };
      J.shutdown();
      return out;
    };
    const fs1 = await fireEnder(JM, 'stop', 'jb-0574dfc1', (J, c) => J.stop(c)), fs2 = await fireEnder(JM, 'rm', 'jb-0574dfc2', (J, c) => J.rm(c, { stop: true }));
    const NOTIFIES = u2copy(CUT, "    if (run.trigger !== 'manual') this._notifyOwner(job, { what: `not started: ${why}` });   /* RED: the ender tells the owner of a start nobody pressed */\n" + CUT, 'the «not started» ender', 'fa-notifies');
    const fsr = await fireEnder(NOTIFIES, 'red', 'jb-0574dfc3', (J, c) => J.stop(c));
    ok(fs1.child && fs1.spawned === 0 && /stopped while it waited for the disk/.test((fs1.answer && fs1.answer.error) || '') && fs1.owner === 0 && fs2.child && fs2.spawned === 0 && /removed while it waited for the disk/.test((fs2.answer && fs2.answer.error) || '') && fs2.owner === 0,
      'r12779 s6: ON A SCHEDULE\'s FIRE (where a notice could be made): its child waiting for the disk, then a Stop of it or its removal — no child, the words said, NO notice to the owner', { fs1, fs2 });
    ok(fsr.child && fsr.owner > 0, 'RED (an ender that notifies a start nobody pressed, in a copy): the fire\'s version counts the notice — the assert can go red here, where a manual press never could (the law above bites)', fsr);
  }
T("§F4 the reply's start part");
  // ROUTE CHANGE (i): THE REPLY's START PART MADE AT THE START's ANSWER (startReplied): a create whose record lands after the press is
  // answered «started» — never «waiting for the disk» made at the press. RED: a copy whose remake keeps the press's words. The two
  // routes call it, and the panel's start keeps the refusal's 503 (a census of their lines)
  {
    const replyScene = async (JMod, tag) => {
      const w = await f4world(JMod, 'reply-' + tag, () => []), J = w.J;
      SANDf.holdUntil('jobs.json');
      const r = J.create({ kind: 'task', name: 'f4 reply', cmd: { argv: ['/bin/true'], cwd: w.d }, owner: OWNER }, CALLER);
      const job = J.jobs.get(r.job.id), atPress = { code: r.code || null };
      SANDf.unhold('jobs.json');
      const sa = await J.startAnswer(job, 0);
      if (sa && !sa.error) J.startReplied(r, job);
      const out = { atPress, after: { code: r.code || null, pending: !!r.pending, ok: !!r.ok }, spawned: spawnsOf(job) };
      killKid(job); J.shutdown();
      return out;
    };
    const rr = await replyScene(JM, 'cure'), rrr = await replyScene(u2copy("    for (const k of r[START_PART] || []) delete r[k];   // r12779 s5: the press's start part, by the keys ITS maker recorded\n    return Object.assign(r, this._startReply(job));", '    return r;   /* RED: the reply made at the press */', 'the reply made at the answer', 'f4-reply'), 'red');
    ok(rr.atPress.code === 'waiting-disk' && rr.after.ok && !rr.after.code && !rr.after.pending && rr.spawned === 1, 'ROUTE CHANGE (i): a create\'s reply is made at its start\'s ANSWER — at the press its record was not on disk («waiting-disk»); once it landed and ONE child started, the reply says started', rr);
    ok(rrr.after.code === 'waiting-disk' && rrr.spawned === 1, 'RED (the reply made at the press, in a copy): the agent told «waiting for the disk» while its job runs (the law above bites)', rrr);
    const ROUTES = [['src/agent-routes.js', 'if (sa) a.jm.startReplied(r, j1);', 'the agent\'s create'], ['src/agent-routes.js', '(sa && a.jm.startReplied(r, job), reply())', 'the agent\'s start and restart'], ['src/server/jobs-wiring.js', 'if (sa) jm.startReplied(r, j1);', 'the panel\'s create'], ['src/server/jobs-wiring.js', "res.status(sa.code === 'not-on-disk' ? 503 : 400).json({ error: sa.error, ...(sa.code === 'not-on-disk' ? { code: 'not-on-disk' } : {}) }) : (sa && jm.startReplied(r, job), reply())", 'the panel\'s start (its refusal\'s 503)']];
    const miss = ROUTES.filter(([rel, needle]) => !u2read(rel).includes(needle)).map((x) => x[2]);
    ok(miss.length === 0, `ROUTE CHANGES (i) and (ii): both routes make the start's reply at its answer, and the panel's start keeps the refusal's 503 (${ROUTES.length} lines read)`, { miss });
  }
  for (const W of writersF) { try { W.stop(); } catch { } }
}


for (const jm of engines) { try { jm.shutdown(); } catch { } }
try { S.closePipe(); } catch { }
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
