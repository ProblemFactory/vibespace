#!/usr/bin/env node
// test-job-start-starter — B-91aa's REMAINDER (lane bl-jobs, 主开发 r4525 / r4591): A JOB'S START NO LONGER FORKS THE HUB'S MAIN
// PROCESS. Every child the hub starts is a fork of a 4.5–5 GB process whose main thread waits until the child execs; the first unit
// moved the timer sites to THE STARTER (src/server/child-starter.js + child-starter-proc.js). A job's wrapper is now one of its
// DETACHED starts (its own session; no log — the wrapper writes its own; its env the wrapper's builder with the job's mark admitted
// by name). A VAULT job alone keeps the hub's own start (its values ride the hub's pipe on fd 3 — r4591 (A)), COUNTED.
//   ① THE COUNT: a task, a service and a lowered task each start 0 programs from the main process (the starter answers each; the
//      answered pid IS the wrapper's own stamp's); RED the release's road (the starter line cut) ⇒ one main-process start each
//   ② A JOB STARTED THROUGH THE STARTER SURVIVES THE STARTER'S END (its pipe closed: it ends by itself) AND A HUB RESTART (a second
//      engine over the same folder adopts it by its stamp); RED a starter that holds its detached child ⇒ the wrapper dies with it —
//      its END awaited as a fact within a bound (r6779); ②b THE PLACED STALL: that kill landing late read «outlived» by the old clock
//   ③ THE KILL LAW: a stop signals the job's own pid BY ITS STAMP — never the pid an answer named (placed: a decoy of ours under that
//      pid); RED a stop that signals the answered pid ⇒ the decoy dies
//   ④ A START THE STARTER CANNOT DO IS A FAILED START, SAID — never a guess, never a silent «starting»: a placed start error, a placed
//      silence («may have started», looked at late) and no starter at all («was not started», no wait) each fail the run in words true
//      to the case («spawn failed: …» to the presser), the spec file gone; RED the failure's road cut ⇒ the job stays «starting»
//   ⑤ A LATE WRAPPER (its stamp appears after its start was failed — placed) is STOPPED BY ITS OWN STAMP, said; RED the late look cut
//   ⑥ THE BOUNDED LOOK (r4591 (3)): a wrapper that wrote NO pid record within the look's bound (placed: a wrapper that exits at once)
//      is a FAILED START, said; RED the release's gap (the look cut) ⇒ the run stays «up» with no process
//   ⑦ ONLY A VAULT JOB takes the hub's own road: its start is ONE main-process start and the starter's `directJobs` counts it (the
//      hourly line's vault-direct-starts); a job without values counts nothing there
//   ⑧ THE MARK: the wrapper the starter started carries VIBESPACE_JOB_ID=<its id> in its own env, and no secret of the hub's env;
//      RED a starter without the job's mark ⇒ the mark gone (the hub's walks would never find the job's processes)
//   ⑨ A BOOT OVER A START NEVER ANSWERED (r4683 (d)): the next hub's boot removes that run's spec before it judges the run (off the
//      loop) and looks at it late; RED the boot's step cut ⇒ the spec stays readable, nothing looks
//   ⑩ THE MARK ON DISK BEFORE THE ASK (r4767), on the supervised restart road (no save of its own after the spawn): a kill placed in
//      the reply window (the folder as it stands on disk, booted by a fresh engine) — the mark there, the spec dropped, the run looked at
//      late; RED cfaed91bd's form (the mark after the intent's save) ⇒ no mark on disk, nothing dropped
// FAST, in-process: the real engine, the real wrapper over scratch data folders, the real starter (small node children); every
// process is this suite's own child, ended at exit by identity.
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
const D = scratch('job-start-starter'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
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
const MJ = mutantCopies('job-start-starter', ROOT);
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

// ════════ ① THE COUNT ════════
console.log('① a job\'s start starts no program from the main process — the starter does');
{
  let lower = false;
  const pri = { spawnPriority: () => ({ priority: lower && NICE ? { nice: NICE, by: 5 } : null }) };
  const scene = async (Mod, tag) => {
    const jm = engine(Mod, folder('count-' + tag), pri), out = [];
    for (const [kind, low] of [['task', false], ['service', false], ['task', true]]) {
      lower = low;
      const q0 = S.stats().requests;
      const { n, r } = await counting(() => made(jm, { kind, name: `cnt-${kind}${low ? '-low' : ''}`, cmd: { argv: ['sleep', '30'] } }));
      const st = r.job ? await stampOf(jm, r.job) : null, run = lastRun(r.job);
      out.push({ kind, low, n, asked: S.stats().requests - q0, answer: r.a, state: r.job && r.job.state, ask: run && run.ask, startPid: run && run.startPid, stampPid: st && Number(st.pid), same: !!(st && run && run.startPid === Number(st.pid) && (run.startStarttime === undefined || run.startStarttime === Number(st.starttime))) });
    }
    lower = false;
    return out;
  };
  const now = await scene(JM, 'now');
  ok(now.length === 3 && now.every((x) => x.n === 0 && x.asked === 1 && x.answer && x.answer.ok === true && x.state === 'up' && x.ask === 'started' && x.same),
    `① a task, a service and a lowered task (${NICE ? 'nice -n 5' : 'no nice on this machine: unlowered'}): ${now.map((x) => x.n).join(' / ')} programs started from the main process, ${now.map((x) => x.asked).join(' / ')} asked of the starter — each answered with its wrapper's pid, the SAME pid and birth as the wrapper's own stamp`, now);
  const ASK = "      if (!vj) { this._askStart(job, argv, specPath, trigger); return; }";
  const Rel = MJ.load('src/jobs.js', anchored(JSRC, ASK + "   // B-91aa's remainder: THE STARTER starts it (below) — a VAULT job alone keeps this road (its values ride fd 3: r4591 (A))\n", '', 'the starter road cut'), 'release-road');
  const red = await scene(Rel, 'red');
  ok(red.length === 3 && red.every((x) => x.n === 1 && x.asked === 0), `RED (the release's road: the starter line cut): ${red.map((x) => x.n).join(' / ')} main-process starts — one a job start`, red);
}

// ════════ ② IT SURVIVES THE STARTER'S END AND A HUB RESTART ════════
console.log('② a job started through the starter outlives the starter and a hub restart');
{
  const scene = async (starter, tag, { awaitEnd = false } = {}) => {
    CS.setChildStarter(starter);
    await starter.run(process.execPath, ['-e', '0'], { timeoutMs: 10000 });
    const dd = folder('survive-' + tag), jm = engine(JM, dd);
    const { job } = await made(jm, { kind: 'task', name: 'outlive-' + tag, cmd: { argv: ['sleep', '30'] } });   // a task: a boot never replays it (nothing restarted beside the leg)
    const st = await stampOf(jm, job);
    let kids = []; if (st) await until(() => (kids = childIdsOf(st.pid)).length > 0, 3000);
    for (const k of kids) mine.push({ ...k, group: false });   // the job's command: ended by its identity at the exit, whoever ends its wrapper
    const sp = starter._proc(); starter.closePipe();
    const ended = await until(() => sp.exitCode !== null || sp.signalCode !== null, 5000);
    await sleep(100);
    const at100 = !!st && PI.aliveIdentity(st) === true;   // THE OLD READ: a clock after the starter's exit — it read a kill still landing as «outlived» (r6774 / r6779)
    const outlived = awaitEnd ? !!st && !(await endedWithin(st, END_BOUND_MS)) : at100;   // a RED scene: the wrapper's END awaited as a fact, in a bound that can be true; the good scene: its adoption below is the later fact
    jm.shutdown(); await until(() => !fs.existsSync(jm.lockFile), 5000);
    const j2 = engine(JM, dd), job2 = j2.jobs.get(job.id), st2 = job2 && j2._readStamp(job2);
    const adopted = !!job2 && job2.state === 'up' && !!st2 && j2._verifyAlive(st2) && Number(st2.pid) === Number(st && st.pid);
    j2.shutdown();
    return { ended, endCode: sp.exitCode, endSignal: sp.signalCode, at100, outlived, adopted, kids: kids.length };
  };
  const good = await scene(CS.createChildStarter(), 'now');
  ok(good.ended && good.endCode === 0 && !good.endSignal && good.outlived && good.adopted, '② the starter\'s pipe closed: it ends by itself (code 0, no signal) — the job\'s wrapper runs on, and a second engine over the same folder (a hub restart) adopts it by its own stamp', good);
  const HELD = "  c.on('error', (e) => { if (said) return; said = true; no(e); });\n";
  const HELD_SRC = anchored(PSRC, HELD, "  held.set(id, c);   /* MUTANT: a detached child HELD */\n" + HELD, 'red-detach-held');
  const heldScript = MJ.write('src/server/child-starter-proc.js', HELD_SRC, 'held');
  const red = await scene(CS.createChildStarter({ script: heldScript }), 'red', { awaitEnd: true });
  ok(red.ended && !red.outlived && !red.adopted, 'RED (a starter that holds its detached child): the starter\'s end kills the job\'s wrapper', red);
  // ②b r6779 — THE PLACED STALL (the placement of 0fb45f410-20261130231351-both's UTC red, {ended, code 0, outlived, not adopted}): the
  // held copy's bye leaves its kill to a detached helper that signals each held child BY ITS IDENTITY `ms` after the bye — the kill
  // LANDS LATE. The old read (100 ms after the starter's exit) sees the wrapper alive; the wrapper's END, awaited, is read. Its PREMISE
  // is a fact, no clock: the old read saw the wrapper ALIVE (the kill had not landed yet) — a scene not formed is asked again with a
  // doubled stall, at most three tries, and the last one not formed is this suite's red BY ITS NAME (r6219)
  const BYE = "  for (const c of held.values()) { try { c.kill('SIGKILL'); } catch { } endOwnGroup(c); }";
  const lateBye = (ms) => "  { const PIP = require.resolve('../proc-identity.js'), ids = [...held.values()].map((c) => ({ pid: c.pid, starttime: require('../proc-identity.js').starttimeOf(c.pid) })).filter((x) => x.starttime != null);   /* MUTANT: the kill LANDS LATE */\n"
    + "    const k = require('child_process').spawn(process.execPath, ['-e', `setTimeout(() => { const PI = require(${JSON.stringify(PIP)}); for (const id of ${JSON.stringify(ids)}) { try { PI.signalIdentity(id, 'SIGKILL'); } catch { } } }, " + ms + ");`], { detached: true, stdio: 'ignore' }); k.unref(); }";
  let late = null;
  for (let k = 1, ms = LATE_MS; k <= 3; k++, ms *= 2) {
    const z = await scene(CS.createChildStarter({ script: MJ.write('src/server/child-starter-proc.js', anchored(HELD_SRC, BYE, lateBye(ms), 'the kill lands late'), 'held-late-' + k) }), 'late' + k, { awaitEnd: true });
    late = { ...z, lateMs: ms, tries: k, formed: z.at100 === true };
    if (late.formed) break;
  }
  ok(late.formed && late.ended && late.endCode === 0 && !late.outlived && !late.adopted,
    late.formed ? `②b THE PLACED STALL (r6779, try ${late.tries} of 3): the held child's kill lands ${late.lateMs} ms after the bye — the OLD read, 100 ms after the starter's exit, saw the wrapper ALIVE (a clock: the UTC red's reading); its END awaited within ${END_BOUND_MS} ms reads it ended`
      : `THE SCENE «②b the kill lands late» DID NOT FORM in ${late.tries} tries (its premise — the old read saw the wrapper alive, the kill not landed yet; the last stall ${late.lateMs} ms): the suite's own red, its last reading`, late);
  ok(await endedWithin(PI.identityOf(process.pid), 200) === false, 'CONTROL (r6779): the bounded wait on a LIVE process reads it alive at its bound — the red\'s measure still reads a wrapper that survives');
  ok(good.kids >= 1 && red.kids >= 1, '② the job\'s own command under each wrapper is recorded by its identity before the starter ends — the red copy kills the wrapper alone, and its orphan is this suite\'s to end at its exit (the kit\'s leftovers read it alive after the suite, 11-26)', { good: good.kids, red: red.kids });
  CS.setChildStarter(S);
}

// ════════ ③ THE KILL LAW ════════
console.log('③ a stop signals the job\'s own pid by its stamp — never the pid an answer named');
{
  const scene = async (Mod, tag) => {
    const jm = engine(Mod, folder('kill-' + tag));
    const { job } = await made(jm, { kind: 'service', name: 'kill-' + tag, cmd: { argv: ['sleep', '30'] } });
    const st = await stampOf(jm, job);
    const decoy = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); decoy.unref();
    await until(() => !!PI.identityOf(decoy.pid), 2000);
    const did = PI.identityOf(decoy.pid); mine.push({ ...did, group: true });
    job.proc = { pid: decoy.pid }; lastRun(job).startPid = decoy.pid;   // PLACED: an answer that named a pid the job did not start
    jm.stop(job);
    await until(() => !st || PI.aliveIdentity(st) !== true || PI.aliveIdentity(did) !== true, 5000);   // the FACT either way: the wrapper's end or the decoy's
    await sleep(100);
    const out = { wrapperEnded: !st || PI.aliveIdentity(st) !== true, decoyAlive: PI.aliveIdentity(did) === true };
    jm.shutdown();
    return out;
  };
  const good = await scene(JM, 'now');
  ok(good.wrapperEnded && good.decoyAlive, '③ the stop reached the wrapper BY ITS STAMP; the decoy under the answered pid lives', good);
  const KG = "    return PI.signalIdentity(stamp, sig, { group: !inGroup, what: `job ${job.id}`, ...this._actRead(stamp) }).ok; // the group, else its leader\n";
  const Bad = MJ.load('src/jobs.js', anchored(JSRC, KG, "    return PI.signalIdentity(PI.identityOf(Number(job.proc && job.proc.pid)) || stamp, sig, { group: !inGroup, what: `job ${job.id}` }).ok;   /* MUTANT: the answered pid */\n", 'red-answered-pid'), 'answered-pid');
  const red = await scene(Bad, 'red');
  ok(!red.decoyAlive, 'RED (a stop that signals the pid the answer named): the decoy — a process the job did not start — is killed', red);
}

// ════════ ④ A START THE STARTER CANNOT DO ════════
console.log('④ a start error or a starter\'s silence is a FAILED START, said in today\'s words');
const fakeStarter = (answer) => ({ run: () => Promise.resolve(answer), stats: () => ({}), noteDirect() { } });
const failScene = async (Mod, tag, answer) => {
  CS.setChildStarter(fakeStarter(answer));
  const jm = engine(Mod, folder('fail-' + tag));
  const { job, a } = await made(jm, { kind: 'task', name: 'fail-' + tag, cmd: { argv: ['sleep', '30'] } });
  const run = lastRun(job), ctl = jm._ctlDir(job, run.startedAt);
  const specsNow = () => { try { return fs.readdirSync(ctl).filter((f) => /^spec\./.test(f)); } catch { return []; } };
  await until(() => !specsNow().length, 3000);   // its removal is OFF the loop: the wait is on the fact
  const specs = specsNow();
  CS.setChildStarter(S);
  return { jm, job, run, a, state: job.state, cause: run.cause, specs, said: LOGS.filter((l) => l.includes(job.id) && /not started \(manual\)/.test(l)) };
};
{
  const err = await failScene(JM, 'err', { started: false, error: 'ENOENT' });
  ok(err.a && err.a.error === 'spawn failed: its wrapper could not be started (ENOENT)' && err.state === 'failed' && err.cause === 'start_failed' && !err.specs.length && err.said.length === 1,
    '④ a placed start error: the presser answered «spawn failed: its wrapper could not be started (ENOENT)», the job failed, its run ended (start_failed), said once, its spec file gone', { a: err.a, state: err.state, cause: err.cause, specs: err.specs, said: err.said });
  err.jm.shutdown();
  const unk = await failScene(JM, 'unknown', { unknown: true });
  ok(unk.a && /^spawn failed: the starter gave no answer within 15 s — its wrapper may have started: if it shows up, it is stopped by its own stamp$/.test(unk.a.error || '') && unk.state === 'failed' && !unk.specs.length && unk.said.length === 1 && unk.jm._lateStarts && unk.jm._lateStarts.size === 1,
    '④ a placed silence (a reply lost after its bound): a failed start whose words say the TRUTH — its wrapper may have started, and if it shows up it is stopped by its own stamp (looked at late); the spec file gone (a wrapper that starts after finds none)', { a: unk.a, state: unk.state, specs: unk.specs });
  // r4683 (a): NO STARTER AT ALL (it could not be started — the request was never sent): no wait was had and nothing started — said so
  const nos = await failScene(JM, 'no-starter', { unknown: true, why: 'no starter' });
  ok(nos.a && nos.a.error === 'spawn failed: the starter could not be started — its wrapper was not started' && nos.state === 'failed' && !nos.specs.length && !(nos.jm._lateStarts && nos.jm._lateStarts.size),
    '④ no starter at all: «the starter could not be started — its wrapper was not started» (no 15 s wait was had; nothing to look at late)', { a: nos.a, state: nos.state });
  nos.jm.shutdown();
  const NOS = ": noStarter ? 'the starter could not be started — its wrapper was not started'";
  const NoNos = MJ.load('src/jobs.js', anchored(JSRC, NOS, ": false ? 'the starter could not be started — its wrapper was not started'", 'red-no-starter-words'), 'no-starter-words');
  const nosR = await failScene(NoNos, 'no-starter-red', { unknown: true, why: 'no starter' });
  ok(!!nosR.a && nosR.a.error !== 'spawn failed: the starter could not be started — its wrapper was not started' && /may have started/.test(nosR.a.error || ''), 'RED (the no-starter case cut, r4767): «no starter at all» told as a lost reply — a wait and a start that never were', { a: nosR.a });
  nosR.jm.shutdown();
  // ⑤ A LATE WRAPPER of that failed start: its own stamp appears in its own run folder (placed: a process of ours, its identity written as
  // the wrapper writes it) — the next sweep stops it BY THAT STAMP, said; RED the late look cut
  console.log('⑤ a wrapper that shows up after its start was failed is stopped by its own stamp');
  const lateScene = async (jm, job, run, boundMs = 3000) => {
    const late = spawn('sleep', ['30'], { detached: true, stdio: 'ignore' }); late.unref();
    await until(() => !!PI.identityOf(late.pid), 2000);
    const id = PI.identityOf(late.pid); mine.push({ ...id, group: true });
    fs.writeFileSync(path.join(jm._ctlDir(job, run.startedAt), 'pid.json'), JSON.stringify({ ...id, startedAt: Date.now() }));
    await jm._sweep();
    const stopped = await until(() => PI.aliveIdentity(id) !== true, boundMs);   // the sweep's signal is sent in its own pass: a short bound on the red copy
    return { stopped, said: LOGS.filter((l) => l.includes(job.id) && /its wrapper started after its start was failed/.test(l)).length };   // the late look's OWN sentence (a lost reply's failure words name the stamp too)
  };
  const lt = await lateScene(unk.jm, unk.job, unk.run);
  ok(lt.stopped && lt.said === 1, '⑤ the late wrapper is stopped by its own stamp, said once', lt);
  unk.jm.shutdown();
  const LATE = "    try { await this._lateSweep(L); } catch (e) { this.d.log('[jobs] the late-start look failed:', e.message); }   // B-91aa's remainder\n";
  const NoLate = MJ.load('src/jobs.js', anchored(JSRC, LATE, '', 'red-no-late-look'), 'no-late');
  const unk2 = await failScene(NoLate, 'unknown-red', { unknown: true });
  const lt2 = await lateScene(unk2.jm, unk2.job, unk2.run, 400);
  ok(!lt2.stopped && lt2.said === 0, 'RED (the late look cut): the late wrapper runs on, a job no record holds', lt2);
  unk2.jm.shutdown();
  const FAILED = "    if (live && ['starting', 'up'].includes(job.state)) this._failedStart(job, run, trigger, why);\n";
  const Silent = MJ.load('src/jobs.js', anchored(JSRC, FAILED, '', 'red-silent-starting'), 'silent');
  const sil = await failScene(Silent, 'err-red', { started: false, error: 'ENOENT' });
  ok(sil.state === 'starting' && !sil.said.length, 'RED (the failure\'s road cut): the job stays «starting», nothing said — the silent start r4591 (2) forbids', { state: sil.state });
  sil.jm.shutdown();
}

// ════════ ⑥ THE BOUNDED LOOK ════════
console.log('⑥ a wrapper that wrote no pid record within the look\'s bound is a failed start (the release left it «up»)');
{
  const LOOK = 250;
  const scene = async (Mod, tag) => {
    const jm = engine(Mod, folder('look-' + tag, 'process.exit(0);\n'), { startLookMs: LOOK });   // PLACED: a wrapper that ends before its first act
    const { job, a } = await made(jm, { kind: 'task', name: 'look-' + tag, cmd: { argv: ['sleep', '30'] } });
    const upFirst = job.state === 'up' && !!(a && a.ok);
    await sleep(LOOK + 150);
    await jm._sweep();
    const out = { upFirst, state: job.state, cause: lastRun(job).cause, said: LOGS.filter((l) => l.includes(job.id) && /wrote no pid record within 250 ms/.test(l)).length };
    jm.shutdown();
    return out;
  };
  const good = await scene(JM, 'now');
  ok(good.upFirst && good.state === 'failed' && good.cause === 'start_failed' && good.said === 1, '⑥ started (the starter answered its pid), no pid record within the bound ⇒ a failed start, said once', good);
  const LOOKLINE = "      if (!stamp && run && !run.endedAt && !run._stamped && run.ask && run.ask !== 'asked'";
  const Gap = MJ.load('src/jobs.js', anchored(JSRC, LOOKLINE, "      if (false && !stamp && run && !run.endedAt && !run._stamped && run.ask && run.ask !== 'asked'", 'red-release-gap'), 'release-gap');
  const red = await scene(Gap, 'red');
  ok(red.upFirst && red.state === 'up' && !red.said, 'RED (the release\'s gap: the look cut): the run stays «up» with no process of it', red);
}

// ════════ ⑦ ONLY A VAULT JOB TAKES THE HUB'S OWN ROAD ════════
console.log('⑦ only a vault job is started from the main process — counted');
{
  const door = { gate: () => ({ go: true, plan: [{ name: 'K', fd: 3, env: 'K_FD' }] }), payload: () => ({ ok: true, frame: Buffer.from('a stand-in frame') }), noteUses() { } };
  const jm = engine(JM, folder('vault'), { vaultJob: door });
  const d0 = S.stats().directJobs;
  const { job } = await made(jm, { kind: 'task', name: 'plain', cmd: { argv: ['sleep', '30'] } });
  await stampOf(jm, job);
  const plainDirect = S.stats().directJobs - d0;   // a job without values: nothing on the hub's road
  job.vault = [{ name: 'K', ref: 'vault://k' }];   // the same job, now with values (the gate's door answers them)
  const d1 = S.stats().directJobs;
  const { n } = await counting(async () => { jm._spawn(job, 'manual'); await jm.startAnswer(job, 0); });   // B-574d family (4): its spawn at its spec's landing (a vault job's answer settles at it)
  const vaultDirect = S.stats().directJobs - d1;
  const id7 = job.proc && PI.identityOf(Number(job.proc.pid)); if (id7) mine.push({ ...id7, group: true });   // the direct child (its wrapper refuses a stand-in frame and ends): this suite's to end
  ok(plainDirect === 0 && n === 1 && vaultDirect === 1 && lastRun(job).ask === 'direct', `⑦ a job without values: ${plainDirect} on the hub's road; a VAULT job's start: ${n} main-process start, counted ${vaultDirect} in the starter's directJobs (the hourly line's vault-direct-starts)`, { n, plainDirect, vaultDirect, ask: lastRun(job).ask, child: !!id7 });
  jm.shutdown();
}

// ════════ ⑧ THE MARK ════════
console.log('⑧ the wrapper the starter started carries the job\'s mark, and no secret of the hub\'s env');
{
  const scene = async (starter, tag) => {
    CS.setChildStarter(starter);
    const jm = engine(JM, folder('mark-' + tag));
    const { job } = await made(jm, { kind: 'service', name: 'mark-' + tag, cmd: { argv: ['sleep', '30'] } });
    const st = await stampOf(jm, job);
    let env = ''; try { env = fs.readFileSync(`/proc/${st.pid}/environ`, 'utf8'); } catch { }
    const names = env.split('\0').filter(Boolean);
    const out = { mark: names.includes(`VIBESPACE_JOB_ID=${job.id}`), secret: names.some((l) => l.startsWith(SEC_NAME + '=') || l.includes(SEC_VAL)), stamped: !!st };
    jm.shutdown(); CS.setChildStarter(S);
    return out;
  };
  const good = await scene(S, 'now');
  ok(good.stamped && good.mark && !good.secret, '⑧ the wrapper\'s own env carries VIBESPACE_JOB_ID=<its id> (admitted by name on the job road) and no secret of the hub\'s env', good);
  const MARK = "wholeOf(o.env, o.detach && o.detach.job ? JOB_MARKS : !!o.session)";
  const NoMark = MJ.load('src/server/child-starter.js', anchored(CSRC, MARK, 'wholeOf(o.env, !!o.session)', 'red-no-job-mark'), 'no-mark');
  const S8 = NoMark.createChildStarter();
  const red = await scene(S8, 'red');
  try { S8.closePipe(); } catch { }
  ok(red.stamped && !red.mark, 'RED (a starter without the job\'s mark): the wrapper\'s env lacks VIBESPACE_JOB_ID — the hub\'s walks would never find the job\'s processes', red);
}

// ════════ ⑨ A BOOT OVER A START NEVER ANSWERED (r4683 (d)) ════════
console.log('⑨ a hub that ended between a start\'s ask and its answer: the next boot removes its spec before it judges the run, and looks late');
{
  const scene = async (Mod, tag) => {
    CS.setChildStarter({ run: () => new Promise(() => { }), stats: () => ({}), noteDirect() { } });   // PLACED: an ask the hub never hears answered
    const dd = folder('boot-ask-' + tag), j1 = engine(JM, dd);
    const { r } = await (async () => { const r0 = j1.create({ kind: 'task', name: 'boot-ask-' + tag, cmd: { argv: ['sleep', '30'] }, owner: OWNER }, CALLER); return { r: r0 }; })();
    await until(() => { const j = j1.jobs.get(r.job.id), rr = j && lastRun(j); return !!(rr && rr._spawned); }, 5000);   // B-574d family (4): the starter is asked at its spec's landing
    const job = j1.jobs.get(r.job.id), run = lastRun(job), ctl = j1._ctlDir(job, run.startedAt), spec = path.join(ctl, `spec.${run.startedAt}.json`);
    const asked = run.ask === 'asked' && fs.existsSync(spec);
    j1.shutdown(); await until(() => !fs.existsSync(j1.lockFile), 5000);
    CS.setChildStarter(S);
    const j2 = engine(Mod, dd);
    const gone = await until(() => !fs.existsSync(spec), tag === 'red' ? 500 : 3000);
    const looked = !!(j2._lateStarts && j2._lateStarts.has(ctl));
    j2.shutdown();
    return { asked, gone, looked };
  };
  const good = await scene(JM, 'now');
  ok(good.asked && good.gone && good.looked, '⑨ the next boot removes the spec of a start asked and never stamped BEFORE it judges the run (off the loop), and looks at that run late — no wrapper starts from it after the boot\'s read', good);
  const BOOT = "    if (run && (run.ask === 'asked' || run.diskWait) && !stamp && !this.readOnly) {";   // B-574d unit 2 (主开发 r9737 (c)): a start that waited for the disk is judged by the same step   // (B-f276 the stamp unit: the boot's adoption of one job is one helper now, _bootAdoptOne)
  const NoBoot = MJ.load('src/jobs.js', anchored(JSRC, BOOT, "    if (false) {", 'red-boot-keeps-spec'), 'boot-keeps-spec');
  const red = await scene(NoBoot, 'red');
  ok(red.asked && !red.gone && !red.looked, 'RED (the boot\'s step cut): the spec stays readable after the boot and nothing looks late at that run', red);
}

// ════════ ⑩ THE «ASKED» MARK IS ON DISK BEFORE THE STARTER IS ASKED — the supervised restart road (r4767) ════════
console.log('⑩ a supervised restart: the run\'s «asked» mark is on disk before the starter is asked — a hub killed in the reply window leaves it');
{
  const scene = async (Mod, tag) => {
    const dd = folder('restart-ask-' + tag), id = 'jb-91aa0e0' + (tag === 'red' ? '2' : '1');
    fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([{ id, kind: 'service', name: 'restart-ask-' + tag, state: 'down', desiredUp: false, owner: {}, access: { view: 'all', control: 'all' }, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [], supervise: { consecutiveFails: 0, parkedAt: null }, createdAt: Date.now() - 3600000 }]));
    CS.setChildStarter({ run: () => new Promise(() => { }), stats: () => ({}), noteDirect() { } });   // PLACED: the reply window held open
    const j1 = engine(Mod, dd), job = j1.jobs.get(id);
    if (job) { try { j1._startAfter(job, 'restart-policy', () => true); } catch { } }   // the supervised restart road (no save of its own after the spawn)
    await until(() => { const rr = job && lastRun(job); return !!(rr && rr._spawned); }, 5000);   // B-574d family (4): the starter is asked at its spec's landing (its record landed before)
    const run = job && lastRun(job), ctl = run ? j1._ctlDir(job, run.startedAt) : '', spec = run ? path.join(ctl, `spec.${run.startedAt}.json`) : '';
    // THE KILL, placed in the window: the data folder AS IT STANDS ON DISK now (no later save: the engine's timers are cleared) — copied
    // without the lock, and a fresh engine boots over the copy, as the next hub would
    let onDisk = null; try { const rec = JSON.parse(fs.readFileSync(path.join(dd, 'jobs.json'), 'utf8')).find((r) => r.id === id); onDisk = rec && rec.runs && rec.runs.length ? rec.runs[rec.runs.length - 1].ask || null : null; } catch { }
    const dd2 = dd + '-after-kill';
    fs.cpSync(dd, dd2, { recursive: true, filter: (s) => path.basename(s) !== 'jobs.lock' });
    CS.setChildStarter(S);
    const spec2 = spec ? spec.replace(dd, dd2) : '';
    const j2 = engine(JM, dd2);
    const dropped = !!spec2 && await until(() => !fs.existsSync(spec2), tag === 'red' ? 500 : 3000);
    const looked = !!(ctl && j2._lateStarts && j2._lateStarts.has(ctl.replace(dd, dd2)));
    j2.shutdown(); j1.shutdown();
    return { asked: !!run && !!spec, onDisk, dropped, looked };
  };
  const good = await scene(JM, 'now');
  ok(good.asked && good.onDisk === 'asked' && good.dropped && good.looked, '⑩ a SUPERVISED RESTART asked of the starter: its run\'s «asked» mark is ON DISK before the ask (in the intent\'s own save); a hub killed in the reply window — the next boot drops the run\'s spec and looks at it late', good);
  const PUSH = "    job.runs.push({ startedAt: runTs, trigger, ask: vj ? 'direct' : 'asked', log:";
  // B-574d family (4): the intent's save carries TWO marks now (its «asked» and its disk-wait mark, either one judged by the next boot) —
  // the red takes both off (the mark set after the intent's save)
  const Late = MJ.load('src/jobs.js', anchored(anchored(anchored(JSRC, PUSH, "    job.runs.push({ startedAt: runTs, trigger, log:", 'red-mark-late'), '    run.diskWait = true; run._waitsHere = true;', '', 'red-mark-late: the disk-wait mark'), '    try { go(); this._save({ storeOnly: true }); }', '    try { go(); }', 'red-mark-late: no write after the spawn (r12779 A2 off)'), 'mark-late');
  const red = await scene(Late, 'red');
  ok(red.asked && red.onDisk === null && !red.dropped && !red.looked, 'RED (cfaed91bd\'s form: the mark set after the intent\'s save): on disk the run carries NO mark — the next boot drops nothing and looks nothing late (a slow wrapper could run beside the replayed run, unheld)', red);
}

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
  // R1 PAST THE BOUND: told «waiting for the disk» at the bound (the same words as before the cure), ONE child at the later landing
  const pastG = await heldStart(JM, 'past', { deps: { startBoundMs: 0 }, between: async ({ answer }) => { await until4(() => answer.done, 2000); return { at: answer.v }; } });
  ok(!!pastG.mid && !!pastG.mid.at && pastG.mid.at.waiting === 'disk' && /^waiting for the disk: its run is not on disk yet \(its write was still held by the storage at the bound \(\d+\.\d s\)\) — it starts once, when the storage answers$/.test(pastG.mid.at.words || '') && pastG.spawned === 1, 'R1 THE BOUND KEPT: a start whose record is still held at its bound is told «waiting for the disk» (the words a slow disk gave before) — and ONE child at the later landing', pastG);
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
  // ── 主开发 r12779 A1–A4 (M-A): A RUN THE BOOT ADOPTS IS A STARTED RUN. A held-then-landed start of a service (the REAL starter, a
  // `sleep 30` job): its spawn's own write (the mark's clearing, A2's next write) HELD on the writer's thread and the engine DROPPED there —
  // no paced save, no exit's flush, its lock released as a killed hub's (the mark stays on disk: the hard kill's window, formed) — then a
  // FRESH engine over the same folder with the wrapper alive: it adopts the run; a press is answered as for a running job, the hub's stop
  // keeps the run, and a Stop SIGNALS it (its wrapper ends by it). RED: the tip's form (no clearing at the adoption; every reader takes a
  // mark read from disk for a start waiting in this life)
  {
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
      const onDisk = await until4(() => { try { const r = JSON.parse(fs.readFileSync(path.join(w.d, 'jobs.json'), 'utf8')).find((x) => x.id === id); const run = r && r.runs[r.runs.length - 1]; return !!run && !run.diskWait && Number(run.spawnedAt) > 0; } catch { return false; } }, 1500);
      const press = jb ? B.start(jb) : {};
      if (jb) B._waitingStartsEnd();   // the hub's stop's road (the exit's hand-over)
      const kept = !!jb && jb.runs.includes(rb) && !rb.endedAt;
      const stop = jb ? B.stop(jb) : null;
      const signalled = !!st && await endedWithin(st, END_BOUND_MS);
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
report();
