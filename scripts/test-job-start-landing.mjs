#!/usr/bin/env node
// test-job-start-landing — B-574d family (4), THE JOBS DOOR's LANDING (主开发 r12779 A1–A4, s2, s6; r12818 c1, c4): the adopted run
// (no start mark, in memory and on disk), the landing's two tests of «live» (a job that left «starting»: at the record's landing and at
// the spec's), the landing's throw, an old run's landing after a newer start, the budget inside the bound. Split out of
// test-job-start-door by its sections (主开发 r12879: each part under 10 s by a quiet reading); every leg moved word for word, the world
// and its held start standing in both.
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
const until = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
// r6779: a process's END awaited as a fact — true once it no longer runs as that identity (gone, recycled or a zombie), within `ms`
const endedWithin = (identity, ms) => until(() => PI.aliveIdentity(identity) !== true, ms);
const END_BOUND_MS = 10000, LATE_MS = 600;   // the bound can be true (a landed SIGKILL ends a process in ms); the placed stall's first kill delay
const D = scratch('job-start-landing'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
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
const counting = async (fn) => { const s0 = starts; const r = await fn(); return { n: starts - s0, r }; };

const CS = require(path.join(ROOT, 'src/server/child-starter.js'));
const JM = require(path.join(ROOT, 'src/jobs.js'));
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const CSRC = fs.readFileSync(path.join(ROOT, 'src/server/child-starter.js'), 'utf8');
const PSRC = fs.readFileSync(path.join(ROOT, 'src/server/child-starter-proc.js'), 'utf8');
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const MJ = mutantCopies('job-start-landing', ROOT);
const OWNER = { conversation: { backend: 'claude', id: 'conv-jss' }, sessionId: 'sess-jss', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const CALLER = { conversationId: 'conv-jss', sessionId: 'sess-jss', sessionCreatedAt: 1, groups: new Set() };
const LOGS = [];
const folder = (tag, wrapperText = WRAP) => { const dd = path.join(D, tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true }); fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), wrapperText); return dd; };
const depsOf = (dd, extra = {}) => ({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => LOGS.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], ...extra });
const engines = [];
const engine = (Mod, dd, extra) => { const jm = new Mod.JobManager(depsOf(dd, extra)); jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = []; engines.push(jm); return jm; };
const lastRun = (job) => job && job.runs && job.runs[job.runs.length - 1];
/** a job made and started, its press answered as a route answers it (startAnswer since the press) */
async function made(jm, spec) {
  const t0 = Date.now();
  const r = jm.create({ ...spec, owner: OWNER }, CALLER);
  const job = r && r.job ? jm.jobs.get(r.job.id) : null;
  const a = await jm.startAnswer(job, t0);
  return { r, job, a };
}
/** its wrapper's own stamp, alive — then the wrapper (its group) is this suite's to end */
async function stampOf(jm, job, ms = 8000) {
  let st = null;
  await until(() => { st = jm._readStamp(job); return !!st && jm._verifyAlive(st); }, ms);
  if (st && jm._verifyAlive(st)) mine.push({ ...PI.identityOf(Number(st.pid)), group: true });
  return st && jm._verifyAlive(st) ? st : null;
}
const NICE = String(spawnSync('sh', ['-c', 'command -v nice']).stdout || '').trim();
/** the job's OWN command under its wrapper (the wrapper's children), by identity: what a red copy that kills the wrapper ALONE leaves
 *  orphaned — its group's leader gone, the exit's group kill (by the wrapper's identity) refuses it. Recorded here, each is this suite's
 *  to end at its exit one by one (the kit read a `sleep` of this suite alive after it: scene ②'s red, 11-26) */
const childIdsOf = (pid) => { try { return fs.readFileSync(`/proc/${Number(pid)}/task/${Number(pid)}/children`, 'utf8').split(/\s+/).filter((c) => /^\d+$/.test(c)).map((c) => PI.identityOf(Number(c))).filter(Boolean); } catch { return []; } };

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
  const mkWf = () => { const W = SWf.create({ log: { log() { }, warn() { }, error() { } }, workerPath: SANDf.path, durableMs: 1500, graceMs: 600 }); writersF.push(W); return W; };
  const ACC = { view: 'all', control: 'all' }, T0 = Date.now(), H = 3600e3;
  const u2task = (id) => (dd) => [{ id, kind: 'task', name: 'f4 ' + id.slice(-2), state: 'done', owner: OWNER, access: ACC, cmd: { argv: ['/bin/true'], cwd: dd }, runs: [], createdAt: T0 - H }];
  const u2copy = (from, to, why, tag) => MJ.load('src/jobs.js', anchored(JSRC, from, to, why), tag);
  const u2read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
  const killKid = () => { };   // a /bin/true job's wrapper ends by itself
  const f4world = async (JMod, tag, seed, deps = {}) => {
    const d = folder('f4-' + tag), W = mkWf(), owner = [], recs = seed(d);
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
  const heldStart = async (JMod, tag, { between = null, deps = {}, stub = null } = {}) => {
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
    await until4(() => spawnsOf(job) > 0 || !J.jobs.has(job.id) || (job.runs[job.runs.length - 1] || {}).endedAt, 1500);
    await new Promise((r) => setTimeout(r, 50));   // a landing that could still spawn has had its turn
    const out = { threw, returnedIn, during, mid, answer: answer.v, spawned: spawnsOf(job), state: job.state, owner: w.owner.length };
    killKid(job); J.shutdown();
    return out;
  };
  // ── 主开发 r12779 A1–A4 (M-A): A RUN THE BOOT ADOPTS IS A STARTED RUN. A held-then-landed start of a service (the REAL starter, a
  // `sleep 30` job): its spawn's own write (the mark's clearing, A2's next write) HELD on the writer's thread and the engine DROPPED there —
  // no paced save, no exit's flush, its lock released as a killed hub's (the mark stays on disk: the hard kill's window, formed) — then a
T('§F4 r12779 A4 the adopted run (and c4)');
  // FRESH engine over the same folder with the wrapper alive: it adopts the run; a press is answered as for a running job, the hub's stop
  // keeps the run, and a Stop SIGNALS it (its wrapper ends by it). RED: the tip's form (no clearing at the adoption; every reader takes a
  // mark read from disk for a start waiting in this life)
  {
    const ADOPT_END_MS = 2000;   // r12879 (b): the adopt scene's end bound (its red waits it out for a negative)
    const adoptScene = async (JMod, tag, id) => {
      const w = await f4world(JMod, 'adopt-' + tag, (dd) => [{ id, kind: 'service', name: 'fa ' + tag, state: 'down', owner: OWNER, access: ACC, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [], createdAt: T0 - H }]);
      const J = w.J, job = J.jobs.get(id);
      const sr0 = J._spawnRun.bind(J); J._spawnRun = (...a) => { SANDf.holdUntil('jobs.json'); return sr0(...a); };   // the spawn's own write HELD
      try { J._spawn(job, 'manual'); } catch { }
      const st = await stampOf(J, job);
      const markOnDisk = (() => { try { const r = JSON.parse(fs.readFileSync(path.join(w.d, 'jobs.json'), 'utf8')).find((x) => x.id === id); const run = r && r.runs[r.runs.length - 1]; return !!(run && run.diskWait); } catch { return null; } })();
      try { fs.unlinkSync(J.lockFile); } catch { }   // DROPPED: no shutdown (its exit's flush would land the record), its lock gone as a killed hub's
      const B = engine(JMod, w.d), jb = B.jobs.get(id), rb = jb && jb.runs[jb.runs.length - 1];
      const adopted = !!st && !!jb && ['up', 'starting'].includes(jb.state) && !!rb && !rb.endedAt, mark = !!(rb && rb.diskWait);
      // 主开发 r12818 c4: THE LAW's SECOND HALF, ON DISK — the adopting engine's save let through (its writer is not the held one; no paced
      // timer runs in this engine), the store file read: the run WITHOUT the mark, WITH its spawned time
      const onDisk = await until4(() => { try { const r = JSON.parse(fs.readFileSync(path.join(w.d, 'jobs.json'), 'utf8')).find((x) => x.id === id); const run = r && r.runs[r.runs.length - 1]; return !!run && !run.diskWait && Number(run.spawnedAt) > 0; } catch { return false; } }, 600);   // r12879 (b): the cure's write lands in ms; a red's negative seen within 0.6 s
      const press = jb ? B.start(jb) : {};
      if (jb) B._waitingStartsEnd();   // the hub's stop's road (the exit's hand-over)
      const kept = !!jb && jb.runs.includes(rb) && !rb.endedAt;
      const stop = jb ? B.stop(jb) : null;
      const signalled = !!st && await endedWithin(st, ADOPT_END_MS);   // r12879 (b): a signalled sleep ends in ms — the red's «not signalled» seen within 2 s, not 10
      const out = { st: !!st, markOnDisk, adopted, mark, onDisk, press: { error: press.error || null, code: press.code || null }, kept, hadProc: !!(stop && stop.hadProc), signalled };
      B.shutdown(); SANDf.unhold('jobs.json');
      return out;
    };
    const TIPFORM = MJ.load('src/jobs.js', anchored(anchored(JSRC, "      { const run0 = job.runs && job.runs[job.runs.length - 1]; if (run0 && run0.diskWait) { delete run0.diskWait;", "      { const run0 = null; if (run0 && run0.diskWait) { delete run0.diskWait;", 'r12779 red: the adoption keeps the mark'), 'run.diskWait && run._waitsHere && !run._spawned', 'run.diskWait && !run._spawned', 'r12779 red: a mark read from disk taken for a waiting start'), 'fa-tip');
    const ad = await adoptScene(JM, 'cure', 'jb-0574dfa1'), adr = await adoptScene(TIPFORM, 'red', 'jb-0574dfa2');
    const NOSAVE = MJ.load('src/jobs.js', anchored(JSRC, "|| Number(run0.startedAt) || now(); this._save({ storeOnly: true }); } }", "|| Number(run0.startedAt) || now(); } }   /* RED: A1's save cut */", 'r12818 c4: A1\'s save'), 'fc-a1-save');
    const ads = await adoptScene(NOSAVE, 'nosave', 'jb-0574dfa3');
    ok(ad.st && ad.markOnDisk === true && ad.adopted && !ad.mark && /already running/.test(ad.press.error || '') && ad.kept && ad.hadProc && ad.signalled,
      '主开发 r12779 A1–A4 (M-A): A RUN THE BOOT ADOPTS IS A STARTED RUN — its spawn\'s write held and the engine dropped (the mark on disk, formed), a fresh engine adopts the live wrapper and clears the mark: a press is answered «already running», the hub\'s stop keeps the run, a Stop signals it (its wrapper ended)', ad);
    ok(adr.st && adr.markOnDisk === true && adr.adopted && adr.mark && adr.press.code === 'waiting-disk' && !adr.kept && !adr.signalled,
      'RED (the tip\'s form, in a copy: the adoption keeps the mark, a mark read from disk taken for a waiting start): the press told «waiting for the disk», the hub\'s stop drops the run, a Stop signals nothing — the wrapper runs on, named by no record (the law above bites)', adr);
    ok(ad.onDisk === true, 'r12818 c4: THE LAW ON DISK — the adopting engine\'s save let through, the store file holds the run WITHOUT its start mark and WITH its spawned time', { onDisk: ad.onDisk });
    ok(ads.adopted && !ads.mark && ads.onDisk === false, 'RED (A1\'s save cut, in a copy): the mark gone in memory, but the store file still holds it — the next boot would read a start that waits — the law above bites', { adopted: ads.adopted, mark: ads.mark, onDisk: ads.onDisk });
  }
T('§F4 r12779 s2 / c1 / s6 legs');
  // r12779 s2: ONE TEST OF «LIVE», the bound's — a record that lands for a run whose job left «starting» meanwhile (placed here: no producer
  // does that today) ENDS that run BY NAME at the landing. RED: the tip's silent return (the run left waiting: told «waiting» at its bound,
  // never started, never said)
  {
    const left = (between) => async ({ job }) => { job.state = 'up'; return between ? between() : null; };
    const lg = await heldStart(JM, 'left', { between: left() });
    const LEFT_SILENT = u2copy("if (run.cancelled || !this._specLive(job, run, true)) return; if (job.state !== 'starting') { this._landedNotStarting(job, run, specPath); return; }", 'if (run.cancelled || !this._specLive(job, run)) return;', 'the tip\'s silent return', 'fa-left');
    const lgr = await heldStart(LEFT_SILENT, 'leftred', { deps: { startBoundMs: 300 }, between: left() });
    ok(lg.spawned === 0 && !!lg.answer && /^not started: its job left its start \(now up\) before its run was on disk — no process was started$/.test(lg.answer.error || ''), 'r12779 s2: a record landing for a run whose job left «starting» meanwhile ENDS that run BY NAME — no child, the press answered with those words', lg);
    ok(lgr.spawned === 0 && !!lgr.answer && lgr.answer.waiting === 'disk', 'RED (the tip\'s silent return, in a copy): the run is left waiting — the press told «waiting for the disk» at its bound, and nothing ever starts it (the law above bites)', lgr);
  }
  // 主开发 r12818 c1: THE SPEC's LANDING — the spawn's own guard, for a run that is still its job's live last run whose job left «starting»
  // (PLACED: the state moved by hand between the start and its spec's landing; no producer does it today), ENDS that run BY NAME: no
  // child, the one test false. RED: the tip's guard alone (the spec removed, the run left «waiting for the disk» for good)
  {
    const guardScene = async (JMod, tag, id) => {
      const w = await f4world(JMod, 'guard-' + tag, u2task(id)), J = w.J, job = J.jobs.get(id);
      SANDf.holdUntil('jobs.json');
      try { J._spawn(job, 'manual'); } catch { }
      const run = job.runs[job.runs.length - 1];
      job.state = 'up';   // PLACED: its job left «starting» before its spec's landing
      J._spawnRun(job, run, { trigger: 'manual', ctl: J._ctlDir(job, run.startedAt), specPath: specOf(J, job), vj: null, pri: null });
      const out = { spawned: !!run._spawned, ended: !!run.endedAt, words: run.startFailed || '', waits: J._waitsForDisk(run) };
      SANDf.unhold('jobs.json'); await new Promise((r) => setTimeout(r, 50)); J.shutdown();
      return out;
    };
    const NOC1 = u2copy("    if (!this._specLive(job, run) && this._specLive(job, run, true)) { this._landedNotStarting(job, run, specPath); return; }\n", '', 'r12818 c1: the guard\'s end by name', 'fc-c1');
    const gs = await guardScene(JM, 'now', 'jb-0574dfd1'), gsr = await guardScene(NOC1, 'red', 'jb-0574dfd2');
    ok(!gs.spawned && gs.ended && /its job left its start \(now up\)/.test(gs.words) && !gs.waits, 'r12818 c1: THE SPAWN\'s GUARD ends a run that is still its job\'s live last run (its job left «starting») BY NAME — no child, the run no longer «waiting for the disk»', gs);
    ok(!gsr.spawned && !gsr.ended && gsr.waits, 'RED (the tip\'s guard alone, in a copy): the spec removed and the run left «waiting for the disk», never ended — the law above bites', gsr);
  }
  // r12779 s6: THE LANDING's THROW and its words — a spawn that throws at the landing fails the run, said, the press answered with it.
  // RED: a landing whose throw is not caught (the run left «starting», the press told «waiting for the disk» at its bound)
  {
    const thrower = (J) => { J._spawnRun = () => { throw new Error('a planted spawn failure'); }; };
    const tg = await heldStart(JM, 'throw', { stub: thrower });
    const UNCAUGHT = u2copy("    catch (e) {\n      const why = `its start at the disk's landing failed", "    catch (e) {\n      throw e;   /* RED: the landing's throw not caught */\n      const why = `its start at the disk's landing failed", 'the landing\'s throw caught', 'fa-throw');
    const tgr = await heldStart(UNCAUGHT, 'throwred', { deps: { startBoundMs: 300 }, stub: thrower });
    ok(tg.spawned === 0 && tg.state === 'failed' && !!tg.answer && /^not started \(manual\): its start at the disk's landing failed \(a planted spawn failure\)$/.test(tg.answer.error || ''), 'r12779 s6: THE LANDING\'s THROW — the run failed and said, the press answered «not started (manual): its start at the disk\'s landing failed (…)»', tg);
    ok(tgr.state !== 'failed' && !!tgr.answer && tgr.answer.waiting === 'disk', 'RED (the landing\'s throw not caught, in a copy): the run is never failed — the press told «waiting for the disk» for a start that will never come (the law above bites)', tgr);
  }
  // r12779 s6: an OLD RUN's LANDING AFTER A NEWER START REPLACED IT — a fast leg: no old child, ONE child (the newer run's), the newer run
  // unmarked once spawned, the old one ended «a newer start replaced it»
  {
    const rg = await heldStart(JM, 'replace', { between: async ({ J, job }) => { const old = job.runs[job.runs.length - 1]; J._spawn(job, 'manual'); return { old, oldEnded: !!old.endedAt, oldWhy: old.startFailed || null, runs: job.runs.length }; } });
    ok(rg.mid && rg.mid.oldEnded && /a newer start replaced it while it waited for the disk/.test(rg.mid.oldWhy || '') && rg.mid.runs === 2 && rg.spawned === 1 && !rg.mid.old.spawnedAt, 'r12779 s6: AN OLD RUN\'s LANDING AFTER A NEWER START REPLACED IT — the old run ended «a newer start replaced it», never spawned at its landing; ONE child, the newer run\'s', { oldEnded: rg.mid && rg.mid.oldEnded, oldWhy: rg.mid && rg.mid.oldWhy, runs: rg.mid && rg.mid.runs, spawned: rg.spawned });
  }
  // r12779 s6: THE BUDGET's «NOTHING INSIDE THE BOUND» — a start waiting inside its bound counts nothing (as at the base, where it was spawned
  // at once and not measured yet). RED: a copy without that line (its ask counted inside the bound)
  {
    const use = async ({ J, job }) => ({ use: J._budgetUseOf(job) });
    const bg = await heldStart(JM, 'budget', { between: use });
    const BUD_RED = u2copy("      if (run._answer && !run._answer.done) return null;   // B-574d family (4): within its bound — as at the base, where it was spawned at once and not measured yet\n", '', 'nothing inside the bound', 'fa-budget');
    const bgr = await heldStart(BUD_RED, 'budgetred', { between: use });
    ok(!!bg.mid && bg.mid.use === null, 'r12779 s6: THE BUDGET counts NOTHING for a start waiting inside its bound', bg.mid);
    ok(!!bgr.mid && !!bgr.mid.use && bgr.mid.use.waiting === true, 'RED (that line cut, in a copy): the waiting start\'s ask counted inside its bound (the law above bites)', bgr.mid);
  }
  for (const W of writersF) { try { W.stop(); } catch { } }
}


for (const jm of engines) { try { jm.shutdown(); } catch { } }
try { S.closePipe(); } catch { }
T('end'); console.log('§T where the seconds go (ms, each section\'s own): ' + SEC.map(([n, ms]) => `${n} ${ms}`).join(' · '));
report();
