#!/usr/bin/env node
// test-job-kill-restart — row B-dc30 (主开发 r16764 / r16768, lane bl-jobs): A KILL THAT WENT IS KNOWN TO THE NEXT START.
// A forced stop signals what it could judge and asks about the rest again for up to three seconds; who asked for it, and what was left, lived
// in the hub's memory alone. A hub that restarted meanwhile (1) told the owner of a task a person had stopped by force «the machine restarted
// while it ran — start it again if it still matters», and (2) kept «left running for now» on an ended run's row for good.
//   §1 the run was not judged when the hub went: its end is the stop's, in its own words — a task, a service, the ladder's kill, a time limit,
//      a marker's, a press that joined another kill, a wrapper that wrote its end record under the kill, the machine restarted too, a machine
//      that names no boot; an end of its own, or of want of memory, before any signal stays its own.
//   §2 the run was judged: its row says what stands at the start, never «for now»; its log gets the line it never had.
//   §3 the record: on disk before the signal; a disk that does not answer holds no stop; a landing answered inside the hub's exit sends no half
//      of a kill; numbers alone in it; gone with the kill's last word.
//   §4 the start's look: once; another boot; an entry or a record that cannot be read; a kill that never went; a wrapper that stands though killed —
//      its record stays till its end, which a later start may meet; all looks of a start, or of a lift, inside one allowance.
//   §5 a run the start had set aside, stopped by force before it was judged (a machine that names no boot too); the late judge; want of memory; a
//      service; the ladder's kill; a limit's.
//   §6 a stop that needed no kill (its SIGTERM went, the hub restarted inside its grace): that stop's end, by its end record or, the machine
//      restarted too, by the run's own mark; a time limit's and a marker's stay theirs; a signal of nobody known stays a failure; a job that had
//      ended by itself before its stop was heard ended so, in one life as in two.
// The hub that died is an engine left alone, its folder copied as it stood on disk at that instant; the next start is a second engine over the
// copy. Every process is a row of a table of made-up numbers (2^22 and above); a signal takes a row out and is written down, none is made.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { inProcessWalker } from './lib/mark-walk-in-process.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 3) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return !!(await fn()); };
const awake = setInterval(() => { }, 1000);   // the engine's own timers hold no process open: this suite waits on them
const D = scratch('test-job-kill-restart'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const { JobManager: REAL } = require(path.join(ROOT, 'src/jobs.js'));
const { storeWriter } = require(path.join(ROOT, 'src/store-writer.js'));
const MC = mutantCopies('test-job-kill-restart', ROOT);
/** the engine with a law taken out, in a copy: [what stands in the product, what stands there instead, its name] */
const without = (edits, tag) => MC.load('src/jobs.js', edits.reduce((t, [a, b, why]) => anchored(t, a, b, why), JSRC), tag).JobManager;

// ── THE MACHINE: a table; `unread`: a process whose shape is never read (in uninterruptible sleep); `stays`: killed, and it stands all the same ──
const M = new Map(), sent = [];
let BOOT = 'boot-made-up-1', next = 2 ** 22 + 21000;
const born = (o = {}) => { const pid = ++next; M.set(pid, { start: pid % 1000 + 5, ppid: 1, pgid: pid, comm: 'made-up', ...o }); return pid; };
const row = (p) => M.get(Number(p)), under = (p, roots) => { for (let q = row(p), hop = 0; q && hop < 16; q = row(q.ppid), hop++) if (roots.includes(q.ppid)) return true; return false; };
const alive = (id) => { if (id.bootId !== BOOT) return false; const r = row(id.pid); if (r && r.slow) for (const t = performance.now(); performance.now() - t < r.slow;); return r && r.start === Number(id.starttime) ? (r.silent ? null : true) : false; };
Object.assign(PI, {
  hasProc: () => true, bootIdOf: () => BOOT, keptOut: () => [], hubShapedIn: () => false, keptByChain: () => false, hubChain: () => ({ pids: new Set([process.pid]) }),
  statRest: (p) => { const r = row(p); if (!r) return null; const s = new Array(20).fill('0'); s[0] = r.unread ? 'D' : 'S'; s[1] = String(r.ppid); s[19] = String(r.start); return s; },
  starttimeOf: (p) => (row(p) ? row(p).start : null), commOf: (p) => (row(p) ? row(p).comm : null), pgidOf: (p) => (row(p) ? row(p).pgid : 0), stateOf: (p) => (row(p) ? (row(p).ended ? 'Z' : 'S') : null),
  aliveIdentity: alive, membersOf: () => Object.assign([], { scan: { scanned: M.size, total: M.size, cut: false } }),
  treeOf: (roots) => Object.assign([...M].filter(([p]) => under(p, [].concat(roots).map(Number))).map(([pid, r]) => ({ pid, starttime: r.start, bootId: BOOT, comm: r.comm, pgid: r.pgid, ppid: r.ppid })), { cut: false, pruned: 0 }),
  childTreeOf: (root) => ({ rows: [...M].filter(([p]) => under(p, [Number(root)])).map(([pid, r]) => [pid, r.start, r.pgid, r.comm]), cut: false, pruned: 0 }),
  signalIdentity: (id, sig, o = {}) => {
    const v = alive(id);
    if (v !== true) return { ok: false, why: v === null ? 'unknown' : 'gone' };
    sent.push({ pid: Number(id.pid), sig, group: !!o.group });
    if (sig === 'SIGKILL') for (const [p, r] of [...M]) if ((p === Number(id.pid) || (o.group && r.pgid === Number(id.pid))) && !r.stays) M.delete(p);
    return { ok: true };
  },
});
require(path.join(ROOT, 'src/server/marked-walk.js')).setRunImpl(inProcessWalker(PI));
const kills = (...pids) => sent.filter((s) => s.sig === 'SIGKILL' && pids.includes(s.pid)).length;

/** A HUB over the folder `dd`: its notices to the owner conversation, its journal */
function hub(JM, dd, deps = {}) {
  const logs = [], told = [];
  const jm = new JM({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], stopWordRoot: null,
    deliverToConversation: (cid, text, o) => { told.push({ text, wakes: !(o && o.noWake) }); return Promise.resolve({ ok: true }); }, ...deps });
  jm._spawnRun = () => { }; jm._startAfter = () => { };   // no start beside it is ever made
  // …nor a pass of its own (the five-second one is its first timer): every hub here reads ONE table, so a hub kept as the next start's ground would judge its run while a leg has it gone
  return { jm, logs, told, up: () => { jm.init(); clearInterval(jm._timers[0]); } };
}
let seq = 0;
/** a hub's folder as it stands on disk. That hub still writes: the temp its writer is about to rename is never named by the copy (it was, on an empty machine: gone between the list and the read) — nor its lock */
const copyOf = (from, to) => fs.cpSync(from, to, { recursive: true, filter: (f) => !/\.tmp(-|$)|^jobs\.lock/.test(path.basename(f)) });
const saved = (o) => JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));   // a record as the engine writes it
/** THE FIRST HUB, a job of its own up: its wrapper W, a member A it judges, a member U whose shape is never read (its child V too, `kid`), a
 *  member B that left the group (`out`). What its kill leaves is asked about again for as long as this suite wants (`lastWord` answers) */
async function first({ kind = 'task', JM = REAL, kid = false, plain = false, out = false } = {}) {
  const n = ++seq, dd = path.join(D, `h${n}`), id = `jb-6b11${String(n).padStart(4, '0')}`, at = Date.now() - 60000, ctl = path.join(dd, 'job-logs', id, String(at));
  const W = born({ comm: 'node' }), A = born({ ppid: W, pgid: W, comm: 'made-up-a' }), U = plain ? 0 : born({ ppid: W, pgid: W, comm: 'made-up-u', unread: true }), V = kid ? born({ ppid: U, pgid: W, comm: 'made-up-v', unread: true }) : 0, B = out ? born({ ppid: W, comm: 'made-up-b' }) : 0;
  fs.mkdirSync(ctl, { recursive: true });
  fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify([{ id, kind, name: `made up ${n}`, state: 'up', desiredUp: kind === 'service', ...(kind === 'service' ? { restart: 'always' } : {}), owner: { conversation: { id: 'conv-made-up' } }, access: { view: 'all', control: 'all' }, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [{ startedAt: at, trigger: 'manual', ask: 'asked', spawnedAt: at, log: path.join(ctl, 'current.log') }], createdAt: at }]));
  fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid: W, starttime: row(W).start, bootId: BOOT, startedAt: at }));
  const h = hub(JM, dd, { killActMs: 60000 });
  let last = null; const word = new Promise((r) => { last = r; }); h.jm._askLeft = () => word;
  h.up();
  const job = h.jm.jobs.get(id), run = job.runs[0];
  await h.jm.pressReady(job);
  const w = { ...h, dd, id, at, W, A, U, V, B, job, run, rec: () => run.killRec, dead: null,
    force: () => h.jm.stop(job, { force: true }),
    /** the kill answered for the first time, and that is on disk: from here on what it left is only asked about again */
    answered: async () => { await until(() => !!(job._killAct && job._killAct.done)); await new Promise((r) => h.jm.persisted(r)); },
    /** its run's end judged, as the pass does — and on disk */
    judged: async () => { await until(async () => { if (!run.endedAt) await h.jm._sweep(); return !!run.endedAt; }); await new Promise((r) => h.jm.persisted(r)); },
    /** what the asking again ends with: U is there still */
    lastWord: () => last({ left: [{ pid: U, starttime: row(U).start, comm: 'made-up-u', why: 'unread' }], ended: [], refused: [], hubs: new Set(), odd: new Set(), cut: false }),
    /** THE HUB DIES NOW: its folder as it stands on disk, kept — each start after it is over a copy of that */
    die: () => { w.dead = `${dd}-dead`; copyOf(dd, w.dead); h.jm.shutdown(); for (const t of job._killSteps || []) clearTimeout(t); } };   // …nor does its kill step, eleven seconds on, reach the table
  return w;
}
/** THE NEXT START over a copy of what the hub before it left (`dead`, else its folder as it stands), without its lock; `edit`: what else became of it meanwhile */
async function restart(w, { JM = REAL, edit = null, passes = 0 } = {}) {
  const dd = path.join(D, `r${++seq}`);
  copyOf(w.dead || w.dd, dd);
  const file = path.join(dd, 'jobs.json'), recs = JSON.parse(fs.readFileSync(file, 'utf8')), ctl = path.join(dd, 'job-logs', w.id, String(w.at));
  recs[0].runs[0].log = path.join(ctl, 'current.log');
  if (edit) edit(recs[0].runs[0], ctl, recs[0], recs);
  fs.writeFileSync(file, JSON.stringify(recs));
  const s0 = sent.length, h = hub(JM, dd);
  h.up();
  const job = h.jm.jobs.get(w.id), run = job.runs[0];
  await until(() => !job.runs[0]._lateLift, 3000);
  for (let i = 0; i < passes; i++) await h.jm._sweep();
  await new Promise((r) => h.jm.persisted(r)); await sleep(20);   // what is told rides the record's landing
  const out = { ...h, dd, id: w.id, at: w.at, W: w.W, job, run, state: job.state, cause: run.cause || '', words: run.forced || '', rec: run.killRec, signals: sent.slice(s0),
    disk: JSON.parse(fs.readFileSync(file, 'utf8'))[0].runs[0], log: () => { try { return fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { return ''; } }, lines: () => (out.log().match(/\[jobs\] stop: VibeSpace restarted/g) || []).length };
  await until(() => !(h.jm._runLogRoad && h.jm._runLogRoad.size), 2000);
  return out;
}
const bye = (...hs) => { for (const h of hs) { h.jm.shutdown(); for (const p of [h.W, h.A, h.U, h.V, h.B]) M.delete(p); } };
const START_AGAIN = /start it again|the machine restarted/;
const facts = (r) => ({ state: r.state, cause: r.cause, words: r.words, told: r.told.map((t) => t.text.split('\n')[0]), signals: r.signals.length });

console.log('§1 THE RUN WAS NOT JUDGED WHEN THE HUB WENT: its end is the stop\'s');
{
  const NO_JUDGE = without([['    const kw = ends ? this._killWas(run) : null, ranOn', '    const kw = null /* RED: the record not asked */, ranOn', 'the start\'s judge without the record']], 'no-judge');
  const w = await first(); w.force(); await w.answered(); w.die();
  const facts0 = { ended: !!w.run.endedAt, wrapper: M.has(w.W), left: M.has(w.U) };
  const r = await restart(w), red = await restart(w, { JM: NO_JUDGE });
  ok(!facts0.ended && !facts0.wrapper && facts0.left, 'the scene: the kill went (the wrapper gone, one process left asked about), the run\'s end not judged', facts0);
  ok(r.state === 'interrupted' && r.cause === 'interrupted' && /^not stopped whole: its owner forced its stop — its (process group|wrapper) was killed.*; 1 process it could not judge is left running \(.*\) — seen when VibeSpace started again$/.test(r.words) && !/for now/.test(r.words), `A TASK STOPPED BY FORCE: interrupted, by its owner's stop, and what still stands said — «${r.words}»`, facts(r));
  ok(r.told.length === 1 && /its owner forced its stop \(VibeSpace restarted meanwhile\); 1 process it started still runs: see its log/.test(r.told[0].text) && !START_AGAIN.test(r.told[0].text) && !r.told[0].wakes, 'its owner is told what it was — never to start it again, and no turn is started for it', { told: r.told });
  ok(red.cause === 'env-restart' && red.told.length === 1 && START_AGAIN.test(red.told[0].text), 'RED (the record not asked, in a copy): «the machine restarted while it ran — start it again if it still matters», over a stop a person forced', facts(red));
  ok(r.signals.length === 0 && M.has(w.U), 'the start ended nothing', r.signals);
  ok(r.lines() === 1 && new RegExp(`made-up-u ${w.U}\\b`).test(r.log()) && /by its number, if it is yours and no VibeSpace hub/.test(r.log()), 'the line its log never got: which still runs, by name and number, and what a person can do', r.log().slice(-600));
  ok(r.logs.some((l) => /a kill the last hub did not see the end of — it had named 1, standing now: 1 /.test(l)) && !r.logs.some((l) => l.includes('made-up-u')), 'the hub\'s own journal has the counts alone, no process by its name', r.logs.filter((l) => /last hub/.test(l)));
  bye(w, r, red);
}
{
  const w = await first({ plain: true }); w.force(); await w.answered(); w.die();
  const r = await restart(w);
  ok(r.cause === 'interrupted' && r.words === 'stopped by force: its owner forced its stop — its process group was killed' && r.told.length === 1 && !START_AGAIN.test(r.told[0].text), 'nothing was left: «stopped by force», nothing more', facts(r));
  bye(w, r);
}
{
  const w = await first({ kind: 'service' }); w.force(); await w.answered(); w.die();
  const r = await restart(w);
  ok(r.state === 'down' && r.cause === 'interrupted' && /^not stopped whole: its owner forced its stop/.test(r.words) && r.told.length === 0 && !r.job.desiredUp, 'A SERVICE: down by its owner\'s stop, its words with it; nobody is told, as ever', facts(r));
  bye(w, r);
}
{
  // the ladder's kill: a stop's SIGTERM not heard, and a time limit's — each by its own reason, judged as the hub that made it would have
  const w = await first(); w.job._stopRequested = true; w.jm._escalate(w.job, null, 'it did not end on SIGTERM in 10 s', w.run); await w.answered(); w.die();
  const r = await restart(w);
  ok(r.cause === 'interrupted' && /^not stopped whole: it did not end on SIGTERM in 10 s — /.test(r.words) && /killed at the end of its grace/.test(r.told[0].text) && !START_AGAIN.test(r.told[0].text), 'THE LADDER\'s KILL after a stop: its own reason, its owner told so', facts(r));
  const l = await first(); l.job._timedOut = true; l.jm._escalate(l.job, null, 'it did not end on SIGTERM in 10 s', l.run); await l.answered(); l.die();
  const rl = await restart(l);
  ok(rl.state === 'failed' && rl.cause === 'timeout' && rl.told.length === 1 && /timeout/.test(rl.told[0].text) && !START_AGAIN.test(rl.told[0].text), 'A TIME LIMIT\'s KILL stays a time limit\'s (it read «the machine restarted»)', facts(rl));
  bye(w, r, l, rl);
}
{
  // its wrapper lived long enough to write its end record (a scope's kill): a SIGKILL's end is the stop's; an end of its own is its own
  const NO_FLAGS = without([['    const kj = this._killJudged(job, run, exit);', '    const kj = null;   /* RED */', 'the one judge without the record']], 'no-flags');
  const wrote = (rec) => (run, ctl) => fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, ...rec }));
  const w = await first(); w.force(); await w.answered(); w.die();
  const r = await restart(w, { edit: wrote({ code: null, signal: 'SIGKILL' }) }), red = await restart(w, { JM: NO_FLAGS, edit: wrote({ code: null, signal: 'SIGKILL' }) });
  ok(r.cause === 'interrupted' && r.told.length === 1 && /its owner forced its stop/.test(r.told[0].text), 'AN END RECORD OF THE KILL: interrupted, by its owner\'s stop', facts(r));
  ok(red.state === 'failed' && red.told.length === 1 && /failed/.test(red.told[0].text), 'RED (the one judge without the record, in a copy): «failed», told to the owner as a failure', facts(red));
  const o = await first(), hold = holdDisk(o); o.force();
  const kr = saved(o.rec()); o.die(); M.delete(o.W); M.delete(o.A); M.delete(o.U);
  const ro = await restart(o, { edit: (run, ctl) => { run.killRec = kr; wrote({ code: 0, signal: null })(run, ctl); } });
  ok(ro.state === 'done' && ro.cause === 'ok' && !ro.words && ro.rec === undefined, 'IT ENDED BY ITSELF before any signal went: its own end stands — never the record\'s word alone', facts(ro));
  // …and one that memory ended before any signal went, killed by the kernel: memory's, never «stopped by force»
  const rm = await restart(o, { edit: (run, ctl) => { run.killRec = kr; wrote({ code: null, signal: 'SIGKILL', memory: { cause: 'oom-bound' } })(run, ctl); } });
  const NO_MEMORY = without([["(!!end && !starved && (end.signal === 'SIGKILL' || end.code === 137))", "(!!end && (end.signal === 'SIGKILL' || end.code === 137)) /* RED */", 'want of memory before any signal']], 'no-memory');
  const mr = await restart(o, { JM: NO_MEMORY, edit: (run, ctl) => { run.killRec = kr; wrote({ code: null, signal: 'SIGKILL', memory: { cause: 'oom-bound' } })(run, ctl); } });
  ok(rm.cause === 'oom-bound' && !rm.words, 'MEMORY ENDED IT before any signal went: its own cause, no word of a stop', facts(rm));
  ok(!!mr.words && /its owner forced its stop/.test(mr.words), 'RED (want of memory not told apart, in a copy): a stop\'s words on an end the memory made', facts(mr));
  hold.answer(true); bye(w, r, red, o, ro, rm, mr);
}
{
  // the machine restarted too; and a machine that names no boot (no process file system): the record says whose end it was there as well
  const UNVERIFIED = without([['    if (stamp && !stamp.bootId && !this._stopKnown(job, run)) { job.state = \'unverified\'; this._touch(job, { what: \'unverified after restart — resolve in the panel\' }); return; }   // B-dc30', '    if (stamp && !stamp.bootId) { job.state = \'unverified\'; this._touch(job, { what: \'unverified after restart — resolve in the panel\' }); return; }   // RED', 'no boot named: the record not asked']], 'unverified');
  const w = await first(); w.force(); await w.answered(); w.die();
  const was = BOOT; BOOT = 'boot-made-up-2';
  const r = await restart(w);
  ok(r.cause === 'interrupted' && /^stopped by force: its owner forced its stop — /.test(r.words) && r.told.length === 1 && !START_AGAIN.test(r.told[0].text) && !/still run/.test(r.told[0].text), 'THE MACHINE RESTARTED TOO: still its owner\'s stop, nothing left of it', facts(r));
  BOOT = '';
  const bare = (run, ctl) => { const p = path.join(ctl, 'pid.json'); fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p, 'utf8')), bootId: '' })); run.killRec.boot = ''; };
  const n = await restart(w, { edit: bare }), red = await restart(w, { JM: UNVERIFIED, edit: bare }); BOOT = was;
  ok(n.state === 'interrupted' && /^not stopped whole: its owner forced its stop/.test(n.words) && n.rec === undefined, 'A MACHINE THAT NAMES NO BOOT: its end is the stop\'s there too', facts(n));
  ok(red.state === 'unverified' && !!red.rec, 'RED (the record not asked there, in a copy): «unverified after restart», the record for good', { ...facts(red), rec: !!red.rec });
  bye(w, r, n, red);
}
{
  // a person's press JOINS a kill in flight — a time limit's, on the scope rung: it is that person's from then on, and no later rung unmakes that
  const NOT_JOINED = without([["{ this._killWhose(job, run); return true; } // its kill in flight or landed", "return true; // RED: its kill in flight or landed", 'the joined press not noted']], 'not-joined');
  const joined = async (JM) => {
    const w = await first({ JM }), scope = { unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }; w.jm._runScope = () => scope; w.jm._killScope = () => new Promise(() => { });
    w.job._timedOut = true; w.jm._escalate(w.job, scope, 'it did not end on SIGTERM in 10 s', w.run); await until(() => !!w.rec());
    const by0 = w.rec().by; w.force(); w.jm._escalate(w.job, scope, 'it did not end on SIGTERM in 10 s', w.run);
    const by = w.rec().by; await new Promise((r) => w.jm.persisted(r)); w.die(); for (const p of [w.W, w.A, w.U]) M.delete(p);
    const r = await restart(w); bye(w, r); return { by0, by, ...facts(r) };
  };
  const g = await joined(REAL), red = await joined(NOT_JOINED);
  ok(g.by0 === 'limit' && g.by === 'force' && g.cause === 'interrupted' && /^ended: its owner forced its stop — VibeSpace restarted before its kill was known to have gone$/.test(g.words), 'A PRESS THAT JOINED A TIME LIMIT\'s KILL: after a restart it is that person\'s stop', g);
  ok(red.by === 'limit' && red.cause === 'timeout', 'RED (the joined press not noted, in a copy): told as a time limit\'s end', red);
  const u = await first(); u.job._untilHit = true; u.jm._escalate(u.job, null, 'it did not end on SIGTERM in 10 s', u.run); await u.answered(); u.die();
  const ru = await restart(u);
  ok(ru.state === 'done' && ru.cause === 'ok(until-output)' && !ru.told.some((t) => START_AGAIN.test(t.text)), 'A MARKER\'s END stays a marker\'s', facts(ru));
  bye(u, ru);
}

console.log('§2 THE RUN WAS JUDGED: its row says what stands now');
{
  const NO_LOOK = without([['      try { if (this._killAtStart(job)) looked = true; }', '      try { /* RED: no look at the start */ }', 'the start without its look']], 'no-look');
  const w = await first(); w.force(); await w.answered(); await w.judged(); w.die();
  const row0 = w.run.forced;
  const r = await restart(w), red = await restart(w, { JM: NO_LOOK });
  ok(/left running for now .* — asked about again$/.test(row0) && !!w.rec() && w.rec().left.length === 1, `the scene: the row's words while it is asked about — «${row0}»`, { row0, rec: w.rec() });
  ok(/^not stopped whole: its owner forced its stop — .*; 1 process it could not judge is left running \(its shape could not be read: never killed blind\) — seen when VibeSpace started again$/.test(r.words) && r.told.length === 0, `STILL THERE: «${r.words}»`, facts(r));
  ok(/for now/.test(red.words) && /for now/.test(red.disk.forced), 'RED (no look at the start, in a copy): «left running for now», for good', facts(red));
  ok(r.lines() === 1 && r.log().includes(`made-up-u ${w.U}`) && r.rec === undefined && r.disk.killRec === undefined && r.disk.forced === r.words, 'the line in its log; the words and the record\'s removal on disk together', { log: r.log().slice(-400), disk: r.disk.forced });
  // …and a second start finds none
  const r2 = await restart(r);
  ok(r2.words === r.words && r2.lines() === 1 && !r2.logs.some((l) => /last hub/.test(l)), 'TWO STARTS IN A ROW: the second judges nothing again (the same words, no second line)', { words: r2.words, lines: r2.lines() });
  // it ended between the two hubs: the row no longer says that anything was left
  const u = row(w.U); M.delete(w.U);
  const g = await restart(w);
  ok(g.words === 'stopped by force: its owner forced its stop — its wrapper was killed (its process group held a process the group\'s signal may not reach)' && /it had named 1 process: none still runs/.test(g.log()) && !/by its number/.test(g.log()), `GONE BY THEN: «${g.words}»`, { words: g.words, log: g.log().slice(-300) });
  M.set(w.U, { ...u, start: u.start + 1 });
  const s = await restart(w);
  ok(/^stopped by force/.test(s.words) && s.signals.length === 0, 'its number ANOTHER process by then (another start): gone, never said to run', facts(s));
  M.set(w.U, { ...u, ended: true });
  const z = await restart(w);
  ok(/^stopped by force/.test(z.words), 'ENDED, and only waiting for its parent to ask: not said to run', facts(z));
  M.set(w.U, { ...u, silent: true });
  const q = await restart(w);
  ok(/^not stopped whole.*1 process/.test(q.words), 'NOT READ at the look: counted as left, never as ended', facts(q));
  M.set(w.U, u); const N = born({ ppid: w.U, pgid: w.W, comm: 'made-up-n' });
  const c = await restart(w);
  ok(/; 2 processes it could not judge are left running \(.*1 first seen since the last ask/.test(c.words) && c.log().includes(`made-up-n ${N}`), 'what it started since is counted and named too', { words: c.words, log: c.log().slice(-400) });
  M.delete(N);
  const ZOMBIE = without([["!== false && PI.stateOf(m.pid) !== 'Z'", '!== false /* RED */', 'a process that ended and waits']], 'zombie'), SURE = without([["!== false && PI.stateOf(m.pid) !== 'Z'", "=== true /* RED */ && PI.stateOf(m.pid) !== 'Z'", 'a process not read']], 'sure');
  M.set(w.U, { ...u, ended: true }); const zr = await restart(w, { JM: ZOMBIE });
  M.set(w.U, { ...u, silent: true }); const qr = await restart(w, { JM: SURE });
  ok(/^not stopped whole/.test(zr.words), 'RED (its state not asked, in a copy): a process that has ended said to run', { words: zr.words });
  ok(/^stopped by force/.test(qr.words), 'RED (only what answers counted, in a copy): «stopped by force» over a process nobody could read', { words: qr.words });
  M.set(w.U, u); bye(w, r, red, r2, g, s, z, q, c, zr, qr);
}

{
  // on the scope rung the reap of an ended run's scope follows the look: what it clears leaves the row
  let clear = null; const cleared = new Promise((res) => { clear = () => res(true); });
  class Scoped extends REAL { _runScope() { return { unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }; } _reapOnce() { return cleared; } }
  const w = await first(); w.force(); await w.answered(); w.die();
  const STALE = without([['this._killReaped(job, run); this._reapLater', '/* RED */ this._reapLater', 'the count after the clearing']], 'stale'); class ScopedRed extends STALE { _runScope() { return { unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }; } _reapOnce() { return cleared; } }
  const r = await restart(w, { JM: Scoped, edit: (run) => { run.killRec.cut = true; } }), before = r.words, rs = await restart(w, { JM: ScopedRed });
  ok(/seen when VibeSpace started again$/.test(before) && /not all of it was looked at: more may be left\. This look ended nothing \(the scope of an ended run is cleared after it, as ever\)/.test(r.log()), 'its scope still to be cleared: the look says what stands, and that the clearing comes after it; a list read in part says so', { before, log: r.log().slice(-500) });
  M.delete(w.U); clear(); await until(() => r.run.forced !== before, 2000);
  ok(/^stopped by force: its owner forced its stop/.test(r.run.forced) && !/left running/.test(r.run.forced), 'ITS SCOPE CLEARED: the row no longer says that anything is left', { forced: r.run.forced });
  ok(/left running/.test(rs.run.forced), 'RED (not counted anew after the clearing, in a copy): «left running», for good', { forced: rs.run.forced });
  // a run judged before the hub went: this start asks no clearing for it, and says none
  const e = await first(); e.force(); await e.answered(); await e.judged(); e.die();
  const re = await restart(e, { JM: Scoped });
  ok(re.lines() === 1 && !/is cleared after it/.test(re.log()), 'its end judged before the hub went: no clearing is asked at this start, and none is promised', { log: re.log().slice(-400) });
  bye(w, r, rs, e, re);
}

console.log('§3 THE RECORD: before the signal, and gone with the kill\'s last word');
/** …the disk of a hub that dies with its kill's record not answered: ITS OWN BOUND OUT OF REACH — left alone, it would reach it and kill by itself, and
 *  every hub here shares one table and one list of signals */
function holdDisk(w, ms = 60000) { const h = heldWriter(); w.jm.d.writer = h.W; w.jm.d.killRecordMs = ms; return h; }
/** the real writer, whose landings of jobs.json answer a kill when this suite says so (the bytes go to the disk all the same); `why`: they fail */
function heldWriter({ why = null } = {}) {
  const R = storeWriter(), owed = [];
  const W = Object.create(R);
  W.durable = (file, o = {}) => { if (!/jobs\.json$/.test(file) || !o.answer) return R.durable(file, o); owed.push(o); if (why) setTimeout(() => o.answer(false), 5); return new Promise(() => { }); };
  if (why) W.whyNotDurable = () => why;
  return { W, answer: (v) => { for (const o of owed.splice(0)) o.answer(v); } };
}
{
  const NO_WAIT = without([['      const ms = this.d.killRecordMs ?? KILL_RECORD_MS, W', '      const ms = 0 /* RED: asked, never waited for */, W', 'the signal without its wait']], 'no-wait');
  const order = async (JM) => {   // A in the group, B outside it, both judged before the press: a kill of them asks nothing and could go at once
    const w = await first({ JM, plain: true, out: true }); await w.jm._askShapes([w.A, w.B], Date.now() + 5000);
    const h = holdDisk(w); w.force(); await sleep(15);
    const before = kills(w.W, w.B), left = w.rec().left.map((e) => e[0]);
    h.answer(true); const inside = kills(w.W, w.B); await until(() => !!(w.job._killAct && w.job._killAct.done));
    const out = { before, inside, after: kills(w.W, w.B), left: left.includes(w.A) && left.includes(w.B) && left.length === 2 }; bye(w); return out;
  };
  const g = await order(REAL), red = await order(NO_WAIT);
  ok(g.before === 0 && g.left && g.after === 2, 'THE RECORD BEFORE THE SIGNAL: nothing is signalled until its landing answers — it names what stood under the wrapper', g);
  ok(red.before > 0, 'RED (the wait cut, in a copy): signalled with its record nowhere', red);
  ok(g.inside === 0, 'a landing answered inside the hub\'s exit (one synchronous run) sends nothing in it: never half a kill', g);
  const HALF = without([['      if (waited) setImmediate(() => go(over)); else go(over);', '      go(over);   /* RED: at once, inside the landing\'s own turn */', 'the signal inside the landing']], 'half');
  const half = await order(HALF);
  ok(half.inside === 1 && half.after === 2, 'RED (signalled inside the landing, in a copy): what left the group killed there, the group\'s own signal still to come — half a kill, had the process ended with that turn', half);
}
{
  // a disk that refuses, and a writer that never answers: the stop goes, the log says what a restart now may not know
  const HELD = without([['      bound = setTimeout(() => once(late), ms);', '      /* RED: no bound of its own */', 'the wait without its bound']], 'held');
  const slow = async (why, JM = REAL) => {
    const h = heldWriter({ why }), w = await first({ JM }); w.jm.d.writer = h.W; w.jm.d.killRecordMs = 40; w.force();
    const at0 = kills(w.W); await until(() => !!(w.job._killAct && w.job._killAct.done), JM === REAL ? 8000 : 400); await until(() => !(w.jm._runLogRoad && w.jm._runLogRoad.size));
    const out = { at0, gone: !M.has(w.W), log: (() => { try { return fs.readFileSync(w.run.log, 'utf8'); } catch { return ''; } })() }; h.answer(true); await until(() => !M.has(w.W)); bye(w); return out;
  };
  const no = await slow({ why: 'failed', code: 'EIO' }), never = await slow(null), red = await slow(null, HELD), COST = /a VibeSpace that restarts before the kill is over may not know of it/;
  ok(no.gone && /its kill's record could not be written \(EIO\) — it is signalled all the same/.test(no.log) && COST.test(no.log), 'THE WRITE REFUSED: the stop goes all the same, and the run\'s log says what that costs', no);
  ok(never.at0 === 0 && never.gone && /its kill's record did not reach the disk in 0\.04 s — it is signalled all the same/.test(never.log) && COST.test(never.log), 'NEVER ANSWERED: waited for as long as the bound says, then the stop goes', never);
  ok(!red.gone, 'RED (no bound of its own, in a copy): a writer that never answers holds a person\'s stop', { gone: red.gone });
}
{
  const w = await first(); w.force(); await w.answered();
  const disk = JSON.parse(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))[0].runs[0].killRec;
  ok(!!disk && disk.went === true && disk.by === 'force' && JSON.stringify(disk.left) === JSON.stringify([[w.U, row(w.U).start, 'unread']]) && !/made-up-[uab]|"node"/.test(JSON.stringify(disk)), 'WHAT IT HOLDS once the kill answered: whose it was, that it went, what it left by number and start — no process by its name', disk);
  await w.judged();
  const during = !!w.rec();
  w.lastWord(); await until(() => !w.rec());
  await new Promise((r) => w.jm.persisted(r));
  const end = JSON.parse(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))[0].runs[0];
  ok(during && end.killRec === undefined && !/for now/.test(end.forced) && /1 process it could not judge is left running/.test(end.forced), 'GONE WITH THE KILL\'s LAST WORD: kept while what it left is asked about, then taken away — the row its last answer\'s', { during, forced: end.forced });
  const r = await restart(w);
  ok(r.words === end.forced && r.lines() === 0, 'a start after that finds none: nothing judged, nothing written', { words: r.words, lines: r.lines() });
  bye(w, r);
}
{
  // a wrapper that cannot be ended: the pass kills it again and again — the jobs file is written for the first answer, not for each
  const EACH = without([['    if (k && s !== k._kept) {', '    if (k) {   /* RED: at every answer */', 'the record written for nothing']], 'each-answer');
  const writes = async (JM) => {
    const w = await first({ JM, plain: true }), R = storeWriter(), W = Object.create(R); let n = 0; row(w.W).stays = true;
    W.dirty = (file, o) => { if (/jobs\.json$/.test(file)) n++; return R.dirty(file, o); }; w.jm.d.writer = W;
    const again = async () => { const act = w.job._killAct; await w.jm._sweep(); await until(() => w.job._killAct !== act && w.job._killAct.done, 2000); await w.jm.markWalksSettled(); };
    w.force(); await w.answered(); await w.jm.markWalksSettled(); await again(); const once = n, k0 = kills(w.W);
    for (let i = 0; i < 3; i++) await again();
    const out = { once, more: n - once, again: kills(w.W) - k0 }; bye(w); return out;
  };
  const g = await writes(REAL), red = await writes(EACH);
  ok(g.once > 0 && g.again === 3 && g.more === 0, 'A KILL TRIED AGAIN over a wrapper that cannot be ended writes nothing: its record says what it said', g);
  ok(red.again === 3 && red.more >= 3, 'RED (written at every answer, in a copy): the whole jobs file at every pass, for as long as it stands', red);
}
{
  // the other two roads past the record: the jobs file not read yet, and an exception while the record is made
  const odd = async (dress) => { const w = await first({ plain: true }); dress(w); w.jm._escalate(w.job, null, undefined, w.run); const gone = await until(() => !M.has(w.W), 3000); await until(() => !(w.jm._runLogRoad && w.jm._runLogRoad.size)); const log = (() => { try { return fs.readFileSync(w.run.log, 'utf8'); } catch { return ''; } })(); w.jm._unread.store = null; bye(w); return { gone, log }; };
  const early = await odd((w) => { w.jm._unread.store = { code: 'EMADEUP' }; }), thrown = await odd((w) => { w.jm._killWhose = () => { throw Object.assign(new Error('made up'), { code: 'EMADEUP' }); }; });
  ok(early.gone && /its kill's record could not be kept: the jobs file has not been read yet — it is signalled all the same/.test(early.log), 'THE JOBS FILE NOT READ YET: the kill goes, and the log says that its record was not kept', early);
  ok(thrown.gone && /its kill's record could not be kept \(EMADEUP\) — it is signalled all the same/.test(thrown.log), 'AN EXCEPTION while the record is made: the kill goes, its code said', thrown);
  // …and more under the wrapper than a record names
  const w = await first({ plain: true }), h = holdDisk(w), kids = Array.from({ length: 300 }, () => born({ ppid: w.W, pgid: w.W, comm: 'made-up-c' })); w.force();
  ok(w.rec().left.length === 256 && w.rec().cut === true, 'MORE THAN IT NAMES: the first 256, and that it is not all', { left: w.rec().left.length, cut: w.rec().cut });
  for (const p of [...kids, w.W, w.A]) M.delete(p);
  h.answer(true); bye(w);
}
{
  // the ordinary stop: the act's last word first, its run's end judged after
  const KEPT = without([['    this._killOver(run);\n    // B-cac2', '    /* RED: the record not asked at its end */\n    // B-cac2', 'a run\'s end without its record\'s']], 'kept');
  const plainly = async (JM) => { const w = await first({ JM }); w.force(); await w.answered(); w.lastWord(); await until(() => !w.rec() || !w.rec()._out); const held = !!w.rec(); await w.judged(); await new Promise((r) => w.jm.persisted(r)); const out = { held, disk: !!JSON.parse(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))[0].runs[0].killRec }; bye(w); return out; };
  const g = await plainly(REAL), red = await plainly(KEPT);
  ok(g.held && !g.disk, 'THE LAST WORD FIRST, ITS END JUDGED AFTER: kept till that end, then gone', g);
  ok(red.disk, 'RED (its end does not ask, in a copy): the record stays on an ended run', red);
}
{
  // on the cgroup rung the kill is the scope's: the same record, before it, and the same judge after
  const w = await first(), h = holdDisk(w); let asked = 0;
  w.jm._runScope = () => ({ unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }); w.jm._killScope = async () => { asked++; M.delete(w.A); return 'killed'; };
  w.force(); await sleep(15);
  const before = asked, at = Date.now(); h.answer(true); await until(() => !!(w.rec() && w.rec().went)); await new Promise((r) => w.jm.persisted(r));
  const rec = saved(w.rec()), rung = w.job._scopeKilled.at; w.die(); M.delete(w.W);
  const r = await restart(w);
  ok(rung >= at, 'the next rung of the ladder counts its step from the kill, not from the press that waited for its record', { rung, at });
  ok(before === 0 && asked === 1 && rec.what === 'its scope was killed' && r.cause === 'interrupted' && /its owner forced its stop — its scope was killed/.test(r.words), 'A SCOPE\'s KILL: its record first, then the kill; after a restart its end is the stop\'s too', { before, asked, what: rec.what, ...facts(r) });
  bye(w, r);
}

/** a hub that died with its kill's record on disk and its signal never sent (`press`: whose kill; else a person's forced one) */
async function neverWent({ press = null, ...o } = {}) {
  const w = await first(o); w.disk = holdDisk(w); if (press) press(w); else w.force();
  await until(() => /"killRec"/.test(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))); w.die(); return w;
}
const boot2 = async (fn) => { const was = BOOT; BOOT = 'boot-made-up-2'; try { return await fn(); } finally { BOOT = was; } };   // the machine restarted: another boot
const endsAs = (h, rec) => fs.writeFileSync(path.join(h.dd, 'job-logs', h.id, String(h.at), 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: null, signal: null, ...rec }));   // its wrapper's end record
const judgedBy = async (h, ...gone) => { for (const p of gone) M.delete(p); await until(async () => { if (!h.run.endedAt) await h.jm._sweep(); return !!h.run.endedAt; }); await new Promise((r) => h.jm.persisted(r)); await sleep(20); };   // …its end, by the pass of the hub it lives under
const toldAs = (h) => h.told.map((t) => `${t.wakes ? 'WAKES ' : ''}${t.text.split('\n')[0]}`);

console.log('§4 THE START\'s LOOK');
{
  // the record landed and the signal never went: the job runs on, and the start says so — it kills nothing, then or at its passes
  const FLAGS = without([['    run.forced = what;\n    this._killSays(job, what);\n', '    job._stopRequested = true; job._stopForce = true; run.forced = what;   /* RED: the stop\'s flags put back */\n    this._killSays(job, what);\n', 'a start that puts the flags back']], 'flags-back');
  const w = await neverWent();
  const r = await restart(w, { passes: 3 });
  ok(r.state === 'up' && !r.run.endedAt && /^not stopped whole: its owner forced its stop — VibeSpace restarted before its kill was known to have gone, and it still runs: stop it again$/.test(r.words) && r.signals.length === 0 && M.has(w.W), `A KILL THAT NEVER WENT: «${r.words}» — and nothing is ended by the start or its passes`, facts(r));
  ok(r.told.length === 1 && /NOT stopped: its owner forced its stop, but VibeSpace restarted/.test(r.told[0].text) && !r.told[0].wakes && r.disk.killRec.stood === true, 'its owner is told that it still runs; the record stays till it ends', { told: r.told, rec: r.disk.killRec });
  // a second start meets it standing: nothing is said twice; one that meets it gone — the machine restarted — never says «start it again»
  const r2 = await restart(r, { passes: 1 });
  ok(r2.words === r.words && r2.told.length === 0 && r2.lines() === 1 && r2.signals.length === 0, 'A SECOND START, it still stands: nothing judged or told again', { ...facts(r2), lines: r2.lines() });
  const r3 = await boot2(() => restart(r2)), ASKS = without([["ranOn ? { what: `interrupted (the machine restarted while it ran) — ${ranOn}", "false ? { what: `interrupted (the machine restarted while it ran) — ${ranOn}", 'the end of a run that ran on through a kill']], 'ran-on'), r3red = await boot2(() => restart(r2, { JM: ASKS }));
  ok(r3.cause === 'env-restart' && r3.told.length === 1 && /the machine restarted while it ran\) — it had been stopped by force before that, and it had run on: this notice is no reason to start it again/.test(r3.told[0].text) && !r3.told[0].wakes && !r3.words && r3.rec === undefined, 'A THIRD, it is gone with the machine: it had run on, so the machine ended it — said without a turn, and nobody is asked to start it again', { ...facts(r3), told: toldAs(r3) });
  ok(r3red.told.length === 1 && r3red.told[0].wakes && /start it again if it still matters/.test(r3red.told[0].text), 'RED (told as any interrupted task, in a copy): a turn started for «start it again if it still matters»', toldAs(r3red));
  r3red.jm.shutdown();
  // it ran on and this life ends it, by its time limit: this life's word, not the old stop's
  const lim = await restart(r); lim.job._timedOut = true;
  fs.writeFileSync(path.join(lim.dd, 'job-logs', w.id, String(w.at), 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: 143, signal: null, stop: 'engine' }));
  const W0 = row(w.W); M.delete(w.W); await until(async () => { if (!lim.run.endedAt) await lim.jm._sweep(); return !!lim.run.endedAt; }); M.set(w.W, W0);
  ok(lim.run.cause === 'timeout' && !lim.run.forced, 'IT RAN ON TO ITS TIME LIMIT: a time limit\'s end, never the old stop\'s', { cause: lim.run.cause, forced: lim.run.forced });
  // its kill had gone after all, the answer lost with the hub: its wrapper writes a kill's end seconds after the owner was told that it still runs
  const RAN_ON = without([['(!went && (!persons || ', '(!went && (true || ', 'a stood run\'s end by a kill\'s record']], 'went-after-all');
  const late = async (JM, rec) => { const x = await restart(r, { JM }); if (rec) endsAs(x, rec); await judgedBy(x, w.W); M.set(w.W, W0); bye({ jm: x.jm }); return x; };
  const gone = await late(REAL, { signal: 'SIGKILL' }), soft = await late(REAL, { code: 143, stop: 'SIGTERM', stopBy: 'engine' }), bare = await late(REAL, null), goneRed = await late(RAN_ON, { signal: 'SIGKILL' });
  ok([gone, soft, bare].every((x) => x.job.state === 'interrupted' && x.run.cause === 'interrupted' && x.told.length === 1 && /ended: its owner forced its stop \(VibeSpace restarted meanwhile\)/.test(x.told[0].text) && !x.told[0].wakes && x.run.killRec === undefined), 'ITS KILL HAD GONE AFTER ALL (a kill\'s end record, a stop\'s, or none: its wrapper killed): that person\'s stop, told without a turn', [gone, soft, bare].map((x) => ({ state: x.job.state, cause: x.run.cause, forced: x.run.forced, told: toldAs(x) })));
  ok(goneRed.job.state === 'failed' && goneRed.told.length === 1 && goneRed.told[0].wakes, 'RED (its own record believed alone, in a copy): «failed», and a turn started for it', { state: goneRed.job.state, told: toldAs(goneRed) });
  // …but a stop its wrapper never heard from the engine — a signal of nobody known, an old intent found beside a main that failed by itself hours later — is not that stop's answer
  const UNHEARD_TOO = without([[" && (!stood || this._stopHeard(end));", '; /* RED */', 'a stop nobody heard, on a run that ran on']], 'ran-on-unheard');
  const nobody = await late(REAL, { code: 1, stop: 'SIGTERM', stopBy: 'signal' }), found = await late(REAL, { code: 1, stop: 'SIGTERM', stopBy: 'intent', mainBy: 'ended' }), nobodyRed = await late(UNHEARD_TOO, { code: 1, stop: 'SIGTERM', stopBy: 'signal' });
  ok([nobody, found].every((x) => x.job.state === 'failed' && x.run.cause === 'error' && !x.run.forced && x.told.length === 1 && x.told[0].wakes), 'IT RAN ON, and its end names a stop NOBODY HEARD: its own failure, told as ever', [nobody, found].map((x) => ({ state: x.job.state, cause: x.run.cause, forced: x.run.forced, told: toldAs(x) })));
  ok(nobodyRed.job.state === 'interrupted' && nobodyRed.told.length === 1 && !nobodyRed.told[0].wakes, 'RED (any stop of its record believed, in a copy): the job\'s own failure told as that forced stop, without a turn', { state: nobodyRed.job.state, told: toldAs(nobodyRed) });
  // its own end, by its own record: judged as it ended, the start's word gone
  fs.writeFileSync(path.join(r.dd, 'job-logs', w.id, String(w.at), 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: 0, signal: null }));
  const own = await restart({ ...r, dead: null }, { edit: () => { M.delete(w.W); } });
  ok(own.state === 'done' && own.cause === 'ok' && !own.words && own.rec === undefined, 'IT RAN ON AND ENDED BY ITSELF: judged as it ended, no word of the stop left on it', facts(own));
  M.delete(w.A); M.delete(w.U);
  // …the red hub's signals alone: nothing else here may send one (the hub that died has its bound out of reach), and the same scene over the product sends none
  const f = await neverWent(), killsSince = (n) => sent.slice(n).filter((s) => s.sig === 'SIGKILL' && s.pid === f.W).length;
  const g0 = sent.length, good = await restart(f, { passes: 3 }); await sleep(60); const none = killsSince(g0);
  const s0 = sent.length, red = await restart(f, { JM: FLAGS, passes: 3 }); await until(() => killsSince(s0) > 0, 2000);
  ok(none === 0 && killsSince(s0) > 0, 'RED (the stop\'s flags put back by the start, in a copy): its next pass kills — a second kill nobody pressed; over the product, the same start and passes send none', { product: none, red: sent.slice(s0) });
  w.disk.answer(true); f.disk.answer(true); bye(w, r, r2, r3, lim, own, f, good, red);
}
{
  // the kill went and the wrapper stands all the same (in uninterruptible sleep): adopted, not killed again; its end is that kill's, whichever start meets it
  const FORGETS = without([['    run.killRec = Object.assign(k, { stood: true', '    delete run.killRec; ({}).x = Object.assign(k, { stood: true   /* RED: the record taken away while it stands */', 'a run that stands, its record gone']], 'forgets');
  const w = await first(); row(w.W).stays = true; w.force(); await w.answered(); w.die();
  const r = await restart(w, { passes: 2 }), red1 = await restart(w, { JM: FORGETS });
  const stood = { state: r.state, words: r.words, signals: r.signals.length };
  M.delete(w.W); M.delete(w.A); M.delete(w.U);
  const later = await restart(r), red = await restart(red1, { JM: FORGETS });
  await until(async () => { if (!r.run.endedAt) await r.jm._sweep(); return !!r.run.endedAt; });
  ok(stood.state === 'up' && /its kill went, and its wrapper still stood when VibeSpace restarted: stop it again if it stays$/.test(stood.words) && stood.signals === 0, 'KILLED, AND ITS WRAPPER STANDS: said, and not killed again by the start or its passes', stood);
  ok(r.job.state === 'interrupted' && r.run.cause === 'interrupted' && /^stopped by force: its owner forced its stop/.test(r.run.forced) && !r.told.some((t) => /failed/.test(t.text) || START_AGAIN.test(t.text)) && r.lines() === 1, 'its end, met by this hub, is that stop\'s — never «failed»; no second line in its log', { state: r.job.state, cause: r.run.cause, forced: r.run.forced, told: r.told, lines: r.lines() });
  ok(later.cause === 'interrupted' && /^stopped by force: its owner forced its stop/.test(later.words) && !later.told.some((t) => START_AGAIN.test(t.text)), 'ITS END MET BY THE START AFTER: that stop\'s too', facts(later));
  ok(red.cause === 'env-restart' && red.told.some((t) => START_AGAIN.test(t.text)) && /stop it again if it stays/.test(red.words), 'RED (its record taken away while it stands, in a copy): «start it again» at the second start, and «stop it again» on an ended run for good', facts(red));
  bye(w, r, red1, later, red);
  // …its time limit passes while it stands, and the ladder kills it too: the end stays its owner's, whose kill went first
  const o = await first(); row(o.W).stays = true; o.force(); await o.answered(); o.die();
  const l = await restart(o); l.job._timedOut = true; l.jm._escalate(l.job, null, 'it did not end on SIGTERM in 10 s', l.run); await until(() => !!(l.job._killAct && l.job._killAct.done)); await new Promise((x) => l.jm.persisted(x));
  const NOT_FIRST = without([['    const first = !kj && !job._stopRequested ? (this._killMine(run) || {}).first : null;', '    const first = null;   /* RED */', 'the earlier life\'s kill at the end']], 'not-first');
  const lr = await restart(o, { JM: NOT_FIRST }); lr.job._timedOut = true; lr.jm._escalate(lr.job, null, 'it did not end on SIGTERM in 10 s', lr.run); await until(() => !!(lr.job._killAct && lr.job._killAct.done));
  const kept = l.run.killRec && l.run.killRec.by; M.delete(o.W); M.delete(o.A); M.delete(o.U);
  await judgedBy(lr);
  const l2 = await restart(l);
  await until(async () => { if (!l.run.endedAt) await l.jm._sweep(); return !!l.run.endedAt; });
  await new Promise((x) => l.jm.persisted(x)); await sleep(20);
  ok(kept === 'force' && l.run.cause === 'interrupted' && l2.cause === 'interrupted', 'A TIME LIMIT\'s KILL AFTER IT, in the next life: the end is its owner\'s stop all the same, in that life and at the start after', { kept, cause: l.run.cause, after: facts(l2) });
  ok(l.told.length === 1 && /stopped: its owner forced its stop before VibeSpace restarted, and it has ended now/.test(l.told[0].text) && !l.told[0].wakes, '…and its owner hears that end, without a turn', toldAs(l));
  ok(lr.run.cause === 'timeout' && lr.told.some((t) => /timeout/.test(t.text)), 'RED (the earlier life\'s kill not asked at the end, in a copy): a time limit\'s end, over a stop a person had forced', { cause: lr.run.cause, told: toldAs(lr) });
  bye(o, l, l2, lr);
}
{
  const w = await first({ kid: true }); w.force(); await w.answered(); await w.judged(); w.die();
  const ENDED = without([['      if (!(Number.isInteger(pid) && pid > 1 && Number(starttime) > 0)) { out.bad++; continue; }\n', '      if (!(Number.isInteger(pid) && pid > 1 && Number(starttime) > 0)) continue;   /* RED: skipped */\n', 'an entry not read, skipped']], 'torn-skipped');
  const tear = (run) => { run.killRec.left = [['torn'], ...run.killRec.left.slice(1)]; }, alone = (run) => { run.killRec.left = [['torn']]; };
  const r = await restart(w, { edit: tear }), red = await restart(w, { JM: ENDED, edit: alone }), a = await restart(w, { edit: alone });
  ok(/; 2 processes it had listed still run \(1 of 2 named by an entry that could not be read\)$/.test(r.words) && /^not stopped whole/.test(a.words), `AN ENTRY THAT CANNOT BE READ is counted as left: «${r.words}»`, { torn: r.words, alone: a.words });
  ok(/^stopped by force/.test(red.words), 'RED (such an entry skipped, in a copy): «stopped by force» over what nobody looked at', { words: red.words });
  const n = await restart(w, { edit: (run) => { run.killRec.left = 'torn'; } }), t = await restart(w, { edit: (run) => { run.killRec = 'torn'; delete run.forced; } });
  ok(/^not stopped whole: .*; what it left is not known \(its record could not be read\): it may still run$/.test(n.words) && /^not stopped whole: its kill was asked — .*it may still run$/.test(t.words) && t.rec === undefined, 'A RECORD THAT CANNOT BE READ: what it left is not known, never «ended»', { left: n.words, whole: t.words });
  const WHOLE = without([['    if (!Array.isArray(k.left)) return { ...out, unread: true };', '    if (!Array.isArray(k.left)) return { ...out };   /* RED */', 'a record that is none']], 'torn-none'), nr = await restart(w, { JM: WHOLE, edit: (run) => { run.killRec.left = 'torn'; } });
  ok(/^stopped by force/.test(nr.words), 'RED (a record not read taken for an empty one, in a copy): «stopped by force» over what is not known', { words: nr.words });
  const SAME = without([['    if (k.boot && mine && k.boot !== mine) return { ...out, cut: false };', '    /* RED: any boot is this one */', 'a record of another boot']], 'any-boot');
  const b = await boot2(() => restart(w, { edit: tear })), br = await boot2(() => restart(w, { JM: SAME, edit: tear }));
  ok(/^stopped by force: its owner forced its stop — /.test(b.words) && b.rec === undefined, 'A RECORD OF ANOTHER BOOT: all of it ended with the machine, an entry that cannot be read too', facts(b));
  ok(/^not stopped whole/.test(br.words), 'RED (its boot not asked, in a copy): something said to run that ended with the machine', { words: br.words });
  // its two caps: more entries than it keeps, more processes than it lists the children of
  const many = await restart(w, { edit: (run) => { run.killRec.left = Array.from({ length: 300 }, (_, i) => [2 ** 22 + 900000 + i, 7, 'unread']); } });
  ok(/; 44 processes it had listed still run \(44 of 44 named by an entry that could not be read\)$/.test(many.words), 'MORE THAN IT KEEPS: 256 looked at, the 44 beyond counted as left', { words: many.words });
  const crowd = Array.from({ length: 33 }, () => born({ comm: 'made-up-c' })), wide = await restart(w, { edit: (run) => { run.killRec.left = crowd.map((p) => [p, row(p).start, 'unread']); } });
  ok(/; 33 processes it could not judge are left running/.test(wide.words) && /and 25 more/.test(wide.log()) && /not all of it was looked at: more may be left/.test(wide.log()), 'MORE THAN IT LISTS THE CHILDREN OF: every one counted, and the log says that more may be left', { words: wide.words, log: wide.log().slice(-300) });
  for (const p of crowd) M.delete(p);
  bye(w, r, red, a, n, t, nr, b, br, many, wide);
}
{
  // ALL LOOKS OF ONE START TOGETHER have one allowance: a first that takes it all leaves the next what it names as left, never as ended
  const OWN = without([['_looksTogether(each) { this._looksMs = KILL_LOOK_MS;', '_looksTogether(each) {   /* RED: an allowance for each */', 'one allowance for all looks']], 'own-allowance');
  const w = await first(); w.force(); await w.answered(); await w.judged(); w.die(); row(w.U).slow = 130;
  const two = (run, ctl, rec) => { const more = JSON.parse(JSON.stringify(run)); more.startedAt += 1000; more.killRec.left = [[2 ** 22 + 950000, 7, 'unread']]; rec.runs.push(more); };
  const r = await restart(w, { edit: two }), red = await restart(w, { JM: OWN, edit: two });
  ok(/could not judge is left running/.test(r.words) && /; 1 process it had listed may still run \(1 of 1 not read in time\)$/.test(r.job.runs[1].forced) && /1 not read in the time a start gives this look: counted as left/.test(r.log()), 'ONE ALLOWANCE FOR ALL LOOKS OF A START: what was not looked at in time counts as left, and the log says so', { first: r.words, second: r.job.runs[1].forced, log: r.log().slice(-500) });
  ok(/^stopped by force/.test(red.job.runs[1].forced), 'RED (an allowance for each, in a copy): every run with a record holds the start as long again', { second: red.job.runs[1].forced });
  delete row(w.U).slow; bye(w, r, red);
  // …A LIFT's TOO: two jobs whose wrappers stand though killed, both set aside by that start (not read) and met in one loop by the next pass
  const ALONE = without([['    this._looksTogether(() => {   // B-dc30: one allowance for the looks of all it lifts here', '    ((f) => f())(() => {   /* RED */', 'a lift\'s one allowance']], 'lift-alone');
  const a = await first(), b = await first(); for (const x of [a, b]) { row(x.W).stays = true; x.force(); await x.answered(); x.die(); }
  const lift = async (JM) => {
    for (const x of [a, b]) row(x.W).silent = true;
    let at2 = '';
    const x = await restart(a, { JM, edit: (run, ctl, rec, recs) => { const dir = path.join(path.dirname(path.dirname(ctl)), b.id), other = JSON.parse(fs.readFileSync(path.join(b.dead, 'jobs.json'), 'utf8'))[0]; copyOf(path.join(b.dead, 'job-logs', b.id), dir); at2 = other.runs[0].log = path.join(dir, String(b.at), 'current.log'); recs.push(other); } });
    const set = x.jm._setAside ? x.jm._setAside.size : 0; for (const y of [a, b]) delete row(y.W).silent; row(a.U).slow = 130;
    await until(async () => { await x.jm._sweep(); return !x.jm._setAside.size; }); delete row(a.U).slow; await until(() => !(x.jm._runLogRoad && x.jm._runLogRoad.size), 2000);
    const out = { set, states: [...x.jm.jobs.values()].map((j) => j.state), stood: [...x.jm.jobs.values()].map((j) => !!(j.runs[0].killRec || {}).stood), late: /not read in the time a start gives this look: counted as left/.test(fs.readFileSync(at2, 'utf8')) }; bye({ jm: x.jm }); return out;
  };
  const both = await lift(REAL), each = await lift(ALONE);
  ok(both.set === 2 && both.stood.every(Boolean) && both.late, 'ONE ALLOWANCE FOR ALL LOOKS OF A LIFT: the first took it all, what the next names counts as left', both);
  ok(each.set === 2 && each.stood.every(Boolean) && !each.late, 'RED (an allowance for each it lifts, in a copy): every run set aside holds the pass as long again', each);
  bye(a, b);
}

console.log('§5 THE OTHER JUDGES, AND WHOSE KILL IT WAS');
{
  // P1: a run the start had set aside (its process not read), stopped by force before its lift: this life's own stop — the judge without an end record knows it
  const LATE = without([['    if (ends && (km || job._stopRequested || (', '    if (false && ends && (km || job._stopRequested || (', 'a stop of this life at the start\'s judge']], 'late-door');
  const aside = async (JM, boot = BOOT) => {
    const was = BOOT; BOOT = boot;
    const w = await first({ plain: true }); w.die(); row(w.W).silent = true;
    const r = await restart(w, { JM }), set = !!(r.jm._setAside && r.jm._setAside.has(r.job)); delete row(w.W).silent; await r.jm.pressReady(r.job);
    r.jm.stop(r.job, { force: true }); await until(() => !!(r.job._killAct && r.job._killAct.done)); await r.jm.markWalksSettled(); await until(async () => { if (!r.run.endedAt && r.job.state !== 'unverified') await r.jm._sweep(); return !!r.run.endedAt || r.job.state === 'unverified'; }); await new Promise((x) => r.jm.persisted(x)); await sleep(20);
    const out = { set, gone: !M.has(w.W), state: r.job.state, cause: r.run.cause, forced: r.run.forced, rec: !!r.run.killRec, told: toldAs(r) }; bye(w, r); BOOT = was; return out;
  };
  const g = await aside(REAL), red = await aside(LATE);
  ok(g.set && g.gone && g.cause === 'interrupted' && g.told.length === 0 && !g.rec, 'SET ASIDE AT THE START, STOPPED BY FORCE, THEN LIFTED: its owner\'s stop, nobody told to start it again, no record left', g);
  ok(red.cause === 'env-restart' && red.told.length === 1 && /^WAKES .*start it again if it still matters/.test(red.told[0]), 'RED (only an earlier life\'s record asked, in a copy): «start it again if it still matters», with a turn, over a stop forced a moment before', red);
  const EARLIER = without([['return !!(job._stopRequested || (run && (run.killRec || run.softBy)));', 'return !!(run && (this._killWas(run) || run.softBy));   /* RED */', 'a stop of this life, no boot named']], 'earlier-alone');
  const bare = await aside(REAL, ''), bareRed = await aside(EARLIER, '');
  ok(bare.set && bare.gone && bare.state === 'interrupted' && bare.told.length === 0 && !bare.rec, '…A MACHINE THAT NAMES NO BOOT: that stop\'s end there too', bare);
  ok(bareRed.state === 'unverified' && bareRed.rec, 'RED (only an earlier life\'s stop asked there, in a copy): «unverified», its record kept', bareRed);
}
{
  // the late judge — a run the start met with its end record not readable, judged at the lift — asks the record too, where the machine names no boot as well
  const LATE_BOOT = without([['    else if (stamp && !stamp.bootId && !this._stopKnown(job, run)) {', '    else if (stamp && !stamp.bootId) {   /* RED */', 'the late judge, no boot named']], 'late-boot');
  const w = await first(); w.force(); await w.answered(); w.die();
  const lifted = async (JM, boot) => {
    const was = BOOT; BOOT = boot;
    const r = await restart(w, { JM, edit: (run, ctl) => { fs.mkdirSync(path.join(ctl, 'exit.json')); const p = path.join(ctl, 'pid.json'); fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p, 'utf8')), bootId: boot })); run.killRec.boot = boot; } });
    const held = !r.run.endedAt && !!r.rec; r.jm._bootJudgeLate(r.job, r.run, { pid: w.W, starttime: 7, bootId: boot }, null, null); BOOT = was;
    await new Promise((x) => r.jm.persisted(x)); await sleep(20);
    const out = { held, state: r.job.state, cause: r.run.cause, forced: r.run.forced, rec: !!r.run.killRec, told: toldAs(r) }; bye(r); return out;
  };
  const g = await lifted(REAL, BOOT), bare = await lifted(REAL, ''), red = await lifted(LATE_BOOT, '');
  ok([g, bare].every((x) => x.held && x.state === 'interrupted' && x.cause === 'interrupted' && /its owner forced its stop/.test(x.forced) && !x.rec && !x.told.some((t) => START_AGAIN.test(t))), 'THE LATE JUDGE: that stop\'s end too, with a boot named and with none', { g, bare });
  ok(red.state === 'unverified' && red.rec, 'RED (the record not asked there, in a copy): «unverified», the record kept', red);
  bye(w);
}
{
  // want of memory, measured by the start itself (no end record): it stays that end where no signal is known to have gone, and is the stop's where one went
  const oom = { cause: 'oom', at: Date.now(), jobAnonMb: 900, anonMb: 1000, fileMb: 1, usedMb: 1000, limitMb: 1024 }; class Starved extends REAL { _bootEndOf() { return { ...oom }; } }
  const EVEN = without([["    if (kw && !ranOn && !(v.cause === 'oom' && kw.went !== true)) {", '    if (kw && !ranOn) {   /* RED */', 'want of memory at the start\'s judge']], 'even-memory'); class StarvedRed extends EVEN { _bootEndOf() { return { ...oom }; } }
  const n = await neverWent(); for (const p of [n.W, n.A, n.U]) M.delete(p);
  const w = await first(); w.force(); await w.answered(); w.die();
  const r = await restart(n, { JM: Starved }), red = await restart(n, { JM: StarvedRed }), went = await restart(w, { JM: Starved });
  ok(r.cause === 'oom' && r.state === 'failed' && !r.words && r.rec === undefined, 'WANT OF MEMORY, no signal known to have gone: its own end', facts(r));
  ok(went.cause === 'interrupted' && /its owner forced its stop/.test(went.words), '…a kill that went: that stop\'s', facts(went));
  ok(red.cause === 'interrupted', 'RED (the kill\'s record alone believed, in a copy): a stop\'s end over a want of memory', facts(red));
  n.disk.answer(true); bye(n, w, r, red, went);
}
{
  // A SERVICE whose wrapper stands though killed; one whose kill never went and that ran on
  const w = await first({ kind: 'service' }); row(w.W).stays = true; w.force(); await w.answered(); w.die();
  const r = await restart(w, { passes: 2 }), stood = { state: r.state, words: r.words, signals: r.signals.length }; await judgedBy(r, w.W, w.A, w.U);
  ok(stood.state === 'up' && /its kill went, and its wrapper still stood when VibeSpace restarted/.test(stood.words) && stood.signals === 0 && r.job.state === 'down' && !r.job.desiredUp && r.run.cause === 'interrupted' && /^stopped by force: its owner forced its stop/.test(r.run.forced) && r.told.length === 0, 'A SERVICE THAT STANDS THOUGH KILLED: said, not killed again; its end is that stop\'s, and it stays down', { stood, state: r.job.state, cause: r.run.cause, forced: r.run.forced, told: toldAs(r) });
  const n = await neverWent({ kind: 'service' }), n1 = await restart(n, { passes: 1 }), n2 = await boot2(() => restart(n1));
  ok(n1.state === 'up' && /and it still runs: stop it again$/.test(n1.words) && n1.told.length === 0 && n2.state === 'down' && !n2.job.desiredUp && n2.cause === 'env-restart' && !n2.words && n2.told.length === 0 && n2.rec === undefined, 'A SERVICE THAT RAN ON, gone with the machine: down, not wanted up, the start\'s word gone with it', { first: facts(n1), then: facts(n2) });
  n.disk.answer(true); bye(w, r, n, n1, n2);
}
{
  // the ladder's kill after a plain stop, not known to have gone — and what is said of its end
  const ladder = (flag) => (w) => { w.job[flag] = true; w.jm._escalate(w.job, null, 'it did not end on SIGTERM in 10 s', w.run); };
  const w = await neverWent({ press: ladder('_stopRequested') }), r = await restart(w, { passes: 1 }), r2 = await boot2(() => restart(r));
  ok(r.state === 'up' && r.signals.length === 0 && r.told.length === 1 && /NOT stopped: it was asked to stop, but VibeSpace restarted before its kill was known to have gone — it still runs/.test(r.told[0].text) && !r.told[0].wakes, 'THE LADDER\'s KILL THAT NEVER WENT, after a plain stop: its owner is told that it still runs', { ...facts(r), told: toldAs(r) });
  ok(r2.cause === 'env-restart' && r2.told.length === 1 && /it had been stopped before that, and it had run on: this notice is no reason to start it again/.test(r2.told[0].text) && !r2.told[0].wakes, '…and gone with the machine later: stopped before, had run on, no reason to start it again', toldAs(r2));
  // a time limit's and a marker's: this life judges those again, so the record goes and nothing is said
  const SAID = without([['    if (!went && !own) { delete run.killRec; this._save(); return; }', '    /* RED */', 'a limit\'s kill that never went']], 'limit-said');
  const l = await neverWent({ press: ladder('_timedOut') }), u = await neverWent({ press: ladder('_untilHit') }), rl = await restart(l), ru = await restart(u), red = await restart(l, { JM: SAID });
  ok([rl, ru].every((x) => x.state === 'up' && !x.words && x.told.length === 0 && x.rec === undefined && x.disk.killRec === undefined), 'A TIME LIMIT\'s OR A MARKER\'s KILL THAT NEVER WENT: its record dropped, nothing said — it is judged again as ever', { limit: facts(rl), marker: facts(ru) });
  ok(!!red.words && !!red.rec, 'RED (kept and said like a person\'s, in a copy): «stop it again» over a run nobody stopped', facts(red));
  for (const x of [w, l, u]) x.disk.answer(true); bye(w, r, r2, l, u, rl, ru, red);
}

console.log('§6 A STOP THAT NEEDED NO KILL: its hub restarted inside the grace');
const due = (flag) => (w) => { w.job[flag] = true; w.jm._termDue(w.job, w.run); };   // a time limit's signal, a marker's
const marked = async (w, by) => { await until(() => new RegExp(`"softBy": ?"${by}"`).test(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))); };   // the signal went, and whose it was is on disk
const ended = (rec) => (run, ctl) => fs.writeFileSync(path.join(ctl, 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: 143, signal: null, ...rec }));
const HEARD = { stop: 'SIGTERM', stopBy: 'engine' }, UNHEARD = { stop: 'SIGTERM', stopBy: 'intent' }, QUIET = /stopped: it was asked to stop \(VibeSpace restarted meanwhile\)/;
const seen = (r) => ({ state: r.job.state, cause: r.run.cause, words: r.run.forced, softBy: r.run.softBy, told: toldAs(r), signals: (r.signals || []).length });
const quietStop = (r) => r.job.state === 'interrupted' && r.run.cause === 'interrupted' && r.told.length === 1 && QUIET.test(r.told[0].text) && !r.told[0].wakes && !r.run.forced;
const nextOver = async (w, o) => { const W0 = row(w.W); M.delete(w.W); try { return await restart(w, o); } finally { M.set(w.W, W0); } };   // the next start, its run ended meanwhile
{
  const NO_SOFT = without([['    const softEnd = this._softJudged(job, run, exit);', '    const softEnd = \'\';   /* RED */', 'a soft stop\'s own end record not asked']], 'no-soft');
  const NO_MACHINE = without([['(km || job._stopRequested || (run.softBy && (!kw || ranOn) && job.kind === \'task\'))', '(km || job._stopRequested) /* RED */', 'a soft stop, the machine restarted']], 'no-machine');
  const w = await first({ plain: true }), s0 = sent.length; w.jm.stop(w.job); await marked(w, 'stop'); const went = sent.slice(s0); w.die();
  const r = await nextOver(w, { edit: ended(HEARD) }), clean = await nextOver(w, { edit: ended({ code: 0, ...HEARD }) }), unheard = await nextOver(w, { edit: ended(UNHEARD) }), red = await nextOver(w, { JM: NO_SOFT, edit: ended(HEARD) });
  ok(went.length === 1 && went[0].sig === 'SIGTERM' && [r, clean, unheard].every((x) => quietStop(x) && x.signals.length === 0 && x.disk.softBy === undefined), 'A PLAIN STOP, its run ended by it while no hub ran (with a code of its own, cleanly, or met by its wrapper on disk alone): that stop\'s end, told without a turn; its mark gone', { went, ended: seen(r), cleanly: seen(clean), unheard: seen(unheard) });
  ok(red.job.state === 'failed' && red.told.length === 1 && red.told[0].wakes, 'RED (its end record\'s word not asked, in a copy): «failed», and a turn started for it, over a stop somebody pressed', seen(red));
  // the machine restarted inside the grace: no end record at all — and a machine that names no boot
  const m = await boot2(() => restart(w)), mred = await boot2(() => restart(w, { JM: NO_MACHINE }));
  ok(quietStop(m) && !START_AGAIN.test(m.told[0].text) && m.disk.softBy === undefined, 'THE MACHINE RESTARTED INSIDE THE GRACE: its owner\'s stop too, never «start it again»', seen(m));
  ok(mred.run.cause === 'env-restart' && mred.told.length === 1 && mred.told[0].wakes && START_AGAIN.test(mred.told[0].text), 'RED (its mark not asked there, in a copy): «start it again if it still matters», with a turn, over a stop somebody pressed', seen(mred));
  const was = BOOT; BOOT = ''; const bare = await nextOver(w, { edit: (run, ctl) => { const p = path.join(ctl, 'pid.json'); fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p, 'utf8')), bootId: '' })); } }); BOOT = was;
  ok(quietStop(bare), 'A MACHINE THAT NAMES NO BOOT: that stop\'s end there too, never «unverified»', seen(bare));
  // …an end of its own stays its own, a want of memory a want of memory
  const own = await nextOver(w, { edit: ended({ code: 0 }) }), mem = await nextOver(w, { edit: ended({ code: 137, memory: { cause: 'oom-bound' } }) });
  const oom = { cause: 'oom', at: Date.now(), jobAnonMb: 900, anonMb: 1000, fileMb: 1, usedMb: 1000, limitMb: 1024 }; class Starved extends REAL { _bootEndOf() { return { ...oom }; } }
  const starved = await nextOver(w, { JM: Starved });
  ok(own.job.state === 'done' && own.run.cause === 'ok' && mem.run.cause === 'oom-bound' && starved.run.cause === 'oom' && [own, mem, starved].every((x) => x.run.softBy === undefined), 'IT HAD ENDED BY ITSELF, or for want of memory: its own end, the mark gone with it', { own: seen(own), mem: seen(mem), starved: seen(starved) });
  // still in its grace at the next start: adopted, sent nothing, judged by this life as that stop's — its time limit passing meanwhile changes nothing
  const LIMIT_WINS = without([["if (job._stopRequested || job._untilHit || (job._timedOut && mark !== 'stop')) return '';", "if (job._stopRequested || job._untilHit || job._timedOut) return '';   /* RED */", 'a time limit over an earlier life\'s stop']], 'limit-wins');
  const inGrace = async (JM, limit) => {
    const x = await restart(w, { JM, passes: 1 }), at = seen(x); if (limit) { const n0 = sent.length; due('_timedOut')(x); await until(() => sent.length > n0); await new Promise((q) => x.jm.persisted(q)); }
    const mark = x.run.softBy, W0 = row(w.W); endsAs(x, { code: 143, ...HEARD }); await judgedBy(x, w.W); M.set(w.W, W0); for (const t of x.job._killSteps || []) clearTimeout(t); bye({ jm: x.jm }); return { x, at, mark };
  };
  const up = await inGrace(REAL, false), lim = await inGrace(REAL, true), limRed = await inGrace(LIMIT_WINS, true);
  ok(up.at.state === 'up' && up.at.softBy === 'stop' && up.at.signals === 0 && up.at.told.length === 0 && quietStop(up.x), 'STILL IN ITS GRACE AT THE NEXT START: sent nothing, and its end is that stop\'s', { at: up.at, end: seen(up.x) });
  ok(lim.mark === 'stop' && quietStop(lim.x), '…ITS TIME LIMIT PASSING IN THAT LIFE: still its owner\'s stop, as in one life', { mark: lim.mark, end: seen(lim.x) });
  ok(limRed.x.run.cause === 'timeout', 'RED (this life\'s limit first, in a copy): a time limit\'s end over a stop somebody pressed', seen(limRed.x));
  bye(w, r, clean, unheard, red, m, mred, bare, own, mem, starved);
}
{
  // a service; a time limit; a marker: each its own
  const dead = (w) => { w.die(); M.delete(w.W); M.delete(w.A); };
  const s = await first({ plain: true, kind: 'service' }); s.jm.stop(s.job); await marked(s, 'stop'); dead(s);
  const l = await first({ plain: true }); due('_timedOut')(l); await marked(l, 'limit'); dead(l);
  const u = await first({ plain: true }); due('_untilHit')(u); await marked(u, 'until'); dead(u);
  const rs = await restart(s, { edit: ended(HEARD) }), rl = await restart(l, { edit: ended(HEARD) }), lb = await boot2(() => restart(l)), ru = await restart(u, { edit: ended(HEARD) }), sb = await boot2(() => restart(s));
  ok(rs.job.state === 'down' && rs.run.cause === 'interrupted' && rs.told.length === 0 && !rs.job.desiredUp && sb.job.state === 'down' && sb.told.length === 0 && sb.run.softBy === undefined, 'A SERVICE: down by that stop, nobody told, as ever', { by: seen(rs), machine: seen(sb) });
  ok([rl, lb].every((x) => x.job.state === 'failed' && x.run.cause === 'timeout' && x.told.length === 1 && /timeout/.test(x.told[0].text) && !START_AGAIN.test(x.told[0].text)) && ru.job.state === 'done' && ru.run.cause === 'ok(until-output)', 'A TIME LIMIT\'s SIGNAL stays a time limit\'s (the machine restarted too), A MARKER\'s a marker\'s', { limit: seen(rl), machine: seen(lb), marker: seen(ru) });
  // a person's stop pressed inside a time limit's grace is that person's
  const NOT_NOTED = without([['      if (run._termSent) this._softNoted(job, run);   // B-dc30', '      /* RED */   // B-dc30', 'a press inside the grace']], 'not-noted');
  const pressed = async (JM) => { const w = await first({ plain: true, JM }); due('_timedOut')(w); await marked(w, 'limit'); const said = w.jm.stop(w.job); await new Promise((x) => w.jm.persisted(x)); dead(w); const x = await restart(w, { edit: ended(HEARD) }), out = { already: !!said.already, quiet: quietStop(x), ...seen(x) }; bye(w, x); return out; };
  const g = await pressed(REAL), gred = await pressed(NOT_NOTED);
  ok(g.already && g.quiet, 'A STOP PRESSED INSIDE A TIME LIMIT\'s GRACE (nothing sent again): that person\'s stop at the next start', g);
  ok(gred.cause === 'timeout', 'RED (the press not noted, in a copy): told as a time limit\'s end', gred);
  bye(s, l, u, rs, rl, lb, ru, sb);
}
{
  // NO MARK (it was lost with the hub, or no signal ever went): only a stop the wrapper HEARD from the engine is one
  const ANYBODY = without([["['engine', 'alone', 'alone-hub', 'intent-late'].includes(exit.stopBy)", "exit.stopBy !== 'intent' /* RED */", 'a signal of nobody known']], 'anybody');
  const FOUND = without([["['engine', 'alone', 'alone-hub', 'intent-late'].includes(exit.stopBy)", "exit.stopBy !== 'signal' /* RED */", 'a stop nobody heard']], 'found');
  const MARKED = without([['(this._stopHeard(exit) && !job.untilOutput)', 'this._stopHeard(exit) /* RED */', 'a marker\'s signal, its mark lost']], 'marker-lost');
  const n = await first({ plain: true }); n.die(); M.delete(n.W); M.delete(n.A);
  const by = (stopBy, o = {}) => restart(n, { ...o, edit: (run, ctl, rec) => { if (o.limit) rec.timeoutMs = 1000; if (o.marker) rec.untilOutput = 'made up'; ended({ stop: 'SIGTERM', stopBy, ...(o.code === undefined ? {} : { code: o.code }) })(run, ctl); } });
  const heard = [await by('engine'), await by('alone'), await by('alone-hub'), await by('intent-late')], sig = await by('signal'), sred = await by('signal', { JM: ANYBODY });
  ok(heard.every((x) => x.job.state === 'interrupted' && x.told.length === 1 && /stopped: VibeSpace had sent it a stop \(VibeSpace restarted meanwhile\)/.test(x.told[0].text) && !x.told[0].wakes), 'ITS MARK LOST WITH THE HUB, the engine\'s signal heard: a stop, and no more than that is said', heard.map(seen));
  ok(sig.job.state === 'failed' && sig.told.length === 1 && sig.told[0].wakes, 'A SIGNAL WHOSE SENDER NOBODY KNOWS is no stop of ours: a failure, told as ever', seen(sig));
  ok(sred.job.state === 'interrupted', 'RED (any signal taken for ours, in a copy): a failure nobody hears', seen(sred));
  // a stop asked whose signal never went (owed, and forgotten by the restart): its intent is still on disk when the job ends by itself, hours later
  const done = await by('intent', { code: 0 }), failed = await by('intent', { code: 1 }), fred = await by('intent', { JM: FOUND, code: 1 });
  ok(done.job.state === 'done' && done.run.cause === 'ok' && failed.job.state === 'failed' && failed.told.length === 1 && failed.told[0].wakes, 'A STOP NOBODY HEARD, found beside a job that ended by itself: its own end, told as ever', { done: seen(done), failed: seen(failed) });
  ok(fred.job.state === 'interrupted', 'RED (such a one believed, in a copy): the job\'s own failure told as a stop, without a turn', seen(fred));
  const past = await by('engine', { limit: true });
  ok(past.run.cause === 'timeout' && past.told.length === 1 && past.told[0].wakes, '…PAST ITS TIME LIMIT: the limit\'s, told as ever', seen(past));
  // a hub from before the mark leaves none: a task with a marker goes out as a result, its owner waits for it
  const mk = await by('engine', { marker: true }), mkred = await by('engine', { marker: true, JM: MARKED });
  ok(mk.job.state === 'failed' && mk.told.length === 1 && mk.told[0].wakes, 'A TASK WITH A MARKER, no mark left: whose signal it was is not known — its result goes out, as before', seen(mk));
  ok(mkred.job.state === 'interrupted' && !mkred.told.some((t) => t.wakes), 'RED (told as a stop, in a copy): no turn for a result its owner waits for', seen(mkred));
  bye(n, ...heard, sig, sred, done, failed, fred, past, mk, mkred);
}
{
  // ITS MAIN HAD ENDED BY ITSELF, its wrapper ending what it left behind, when the stop came: its own end — in one life, over a restart, by a mark or none, forced too
  const drained = { code: 1, stop: 'SIGTERM', stopBy: 'alone', mainBy: 'ended' }, dead = (w) => { w.die(); M.delete(w.W); M.delete(w.A); };
  const ASKED = without([['const byItself = this._endedItself(exit),', 'const byItself = false,   /* RED */', 'a main that had ended by itself']], 'by-itself');
  const oneLife = async (JM, rec = drained, limit = false) => { const w = await first({ plain: true, JM }); if (limit) due('_timedOut')(w); else w.jm.stop(w.job); await marked(w, limit ? 'limit' : 'stop'); endsAs(w, rec); await judgedBy(w, w.W, w.A); for (const t of w.job._killSteps || []) clearTimeout(t); const out = { ...seen(w), wakes: w.told.some((t) => t.wakes) }; bye(w); return out; };
  const one = await oneLife(REAL), oneRed = await oneLife(ASKED);
  ok(one.state === 'failed' && one.cause === 'error' && one.wakes && one.told.length === 1, 'IT HAD ENDED BY ITSELF, a stop pressed while what it left was ended: its own failure, told as ever', one);
  ok(oneRed.state === 'interrupted' && !oneRed.told.length, 'RED (the wrapper\'s word not asked, in a copy): a stop\'s end, and nobody hears that the job had failed', oneRed);
  const s = await first({ plain: true }); s.jm.stop(s.job); await marked(s, 'stop'); dead(s);
  const l = await first({ plain: true }); due('_timedOut')(l); await marked(l, 'limit'); dead(l);
  const f = await first({ plain: true }); f.force(); await f.answered(); f.die();
  const over = [await restart(s, { edit: ended(drained) }), await restart(s, { edit: ended({ ...drained, stopBy: 'intent' }) }), await restart(l, { edit: ended(drained) }), await restart(f, { edit: ended(drained) })], fine = await restart(s, { edit: ended({ ...drained, code: 0 }) }), red = await restart(s, { JM: ASKED, edit: ended(drained) });
  ok(over.every((x) => x.job.state === 'failed' && x.run.cause === 'error' && x.run.softBy === undefined && x.run.killRec === undefined && x.told.length === 1 && x.told[0].wakes) && fine.job.state === 'done' && fine.run.cause === 'ok', '…OVER A RESTART TOO: a plain stop\'s, one found on disk, a time limit\'s, a forced one\'s', [...over, fine].map(seen));
  ok(/^stopped by force: its owner forced its stop/.test(over[3].run.forced || '') && /failed exit=1 error \(\d+m\) — what it left was stopped by force: its owner forced its stop/.test(over[3].told[0].text), '…a kill that went is still said on its row, and told of what the job had left: one cause for its end', { words: over[3].run.forced, told: over[3].told });
  ok(red.job.state === 'interrupted' && !red.told.some((t) => t.wakes), 'RED (the same copy, over a restart): its failure told as a stop, without a turn', seen(red));
  // …but a main that DIED OF THE STOP: the signal went to the whole group, and its wrapper handled that end before its own signal — its record says «ended» there too
  const ALL_ENDED = without([["return ['alone', 'alone-hub'].includes(exit.stopBy) || (", "return true || (   /* RED */", 'a main its stop ended']], 'all-ended');
  const died = (o, stopBy = 'engine') => ({ code: null, stop: 'SIGTERM', stopBy, mainBy: 'ended', ...o }), ways = [died({ signal: 'SIGTERM' }), died({ code: 143 }), died({ code: 0 }), died({ code: 143 }, 'intent-late'), died({ code: 143 }, 'signal')];
  const here = [], next = []; for (const rec of ways) { here.push(await oneLife(REAL, rec)); next.push(await restart(s, { edit: ended(rec) })); }
  const hereRed = await oneLife(ALL_ENDED, ways[0]), nextRed = await restart(s, { JM: ALL_ENDED, edit: ended(ways[0]) });
  ok(here.every((x) => x.state === 'interrupted' && x.cause === 'interrupted' && !x.told.length), 'ITS MAIN DIED OF THE STOP, that end handled first (by the signal, by 143, cleanly; the intent late, or never on disk): that stop\'s end, nobody told, as ever', here);
  ok(next.every(quietStop), '…over a restart too: that stop\'s, told without a turn', next.map(seen));
  ok(hereRed.state === 'failed' && hereRed.wakes && nextRed.job.state === 'failed' && nextRed.told.some((t) => t.wakes), 'RED (its record\'s «ended» believed alone, in a copy): «failed», and a turn started for it, over a stop somebody pressed', { here: hereRed, next: seen(nextRed) });
  const lim = await oneLife(REAL, ways[0], true), limNext = await restart(l, { edit: ended(ways[0]) }), k = await neverWent({ plain: true }), kr = await restart(k, { edit: (run, ctl) => { M.delete(k.W); M.delete(k.A); ended(ways[0])(run, ctl); } });
  ok(lim.state === 'failed' && lim.cause === 'timeout' && lim.wakes && limNext.job.state === 'failed' && limNext.run.cause === 'timeout' && limNext.told.length === 1 && limNext.told[0].wakes, '…A TIME LIMIT\'s SIGNAL that ended it so: the limit\'s, in one life and over a restart', [lim, seen(limNext)]);
  ok(kr.job.state === 'interrupted' && kr.run.cause === 'interrupted' && kr.told.length === 1 && !kr.told[0].wakes, '…and beside a kill not known to have gone: a stop\'s', seen(kr));
  // a stop found on disk that no signal of was heard: the wrapper waits half a second for one on its way, and one held longer has ended the main all the same
  const HELD = without([["(exit.stopBy === 'intent' && exit.signal !== exit.stop && exit.code !== 143)", "exit.stopBy === 'intent'   /* RED */", 'a signal held past the wait']], 'held-signal');
  const held = [died({ signal: 'SIGTERM' }, 'intent'), died({ code: 143 }, 'intent')], heldHere = [], heldNext = [], heldRed = [];
  for (const rec of held) { heldHere.push(await oneLife(REAL, rec)); heldNext.push(await restart(s, { edit: ended(rec) })); heldRed.push(await oneLife(HELD, rec)); }
  const alone = await oneLife(REAL, died({ signal: 'SIGTERM' }, 'alone'));
  ok(heldHere.every((x) => x.state === 'interrupted' && !x.told.length) && heldNext.every(quietStop), 'NOBODY HEARD THE SIGNAL, and the main ended by the very one a stop sends (or by a shell\'s code for it): that stop\'s, in one life and over a restart', { here: heldHere, next: heldNext.map(seen) });
  ok(heldRed.every((x) => x.state === 'failed' && x.wakes), 'RED (that end not looked at, in a copy): «failed», and a turn started for it', heldRed);
  ok(alone.state === 'failed' && alone.wakes, '…its wrapper signalled ALONE: whatever signal had ended the main, it was not this stop\'s', alone);
  k.disk.answer(true); bye(s, l, f, ...over, fine, red, ...next, nextRed, limNext, k, kr, ...heldNext);
}
{
  // a stop whose signal did not go, or has not gone yet, leaves no mark
  const o = await first({ plain: true }); row(o.W).silent = true; const before = sent.length; o.jm.stop(o.job); await sleep(60);
  const p = await first({ plain: true }), W = Object.create(storeWriter()); W.durable = () => new Promise(() => { }); p.jm.d.writer = W; due('_timedOut')(p); const again = p.jm.stop(p.job);
  ok(o.run.softBy === undefined && p.run.softBy === undefined && !!again.already && sent.length === before, 'A STOP WHOSE SIGNAL DID NOT GO, or waits for its disk (pressed again meanwhile), leaves no mark', { owed: o.run.softBy, waits: p.run.softBy, again, sent: sent.slice(before) });
  delete row(o.W).silent; for (const x of [o, p]) x.die();
  // it ran on past a forced stop that never went; what a later life sent it goes before that old stop, the machine restarted too
  const OLD = without([[" || ['limit', 'until'].includes(run.softBy)));", ")); /* RED */", 'a later life\'s limit over an old stop']], 'old-stop'), OVER = without([['(run.softBy && (!kw || ranOn) && ', '(run.softBy && !kw && ', 'a later life\'s signal, the machine restarted']], 'over-old');
  const k = await neverWent({ plain: true }), k1 = await restart(k); due('_timedOut')(k1); await marked(k1, 'limit'); M.delete(k.W); M.delete(k.A);
  const k2 = await restart(k1, { edit: ended(HEARD) }), kred = await restart(k1, { JM: OLD, edit: ended(HEARD) }), kb = await boot2(() => restart(k1)), kbred = await boot2(() => restart(k1, { JM: OVER }));
  ok([k2, kb].every((x) => x.run.cause === 'timeout' && !x.run.forced && x.run.killRec === undefined && x.told.length === 1 && x.told[0].wakes), 'IT RAN ON, and a later life\'s time limit ended it as that hub restarted (by its end record, or the machine restarted too): the limit\'s end, told as ever', { record: seen(k2), machine: seen(kb) });
  ok(kred.run.cause === 'interrupted' && /forced its stop/.test(toldAs(kred).join()), 'RED (the newer signal not asked, in a copy): the old stop\'s words', seen(kred));
  ok(kbred.run.cause === 'env-restart' && !kbred.told.some((t) => t.wakes), 'RED (nor asked where the machine restarted, in a copy): the limit\'s failure starts no turn', seen(kbred));
  // a time limit's kill that went over a wrapper that stands; a person's stop in the next life, the hub gone again
  const y = await first({ plain: true }); row(y.W).stays = true; y.job._timedOut = true; y.jm._escalate(y.job, null, 'it did not end on SIGTERM in 10 s', y.run); await y.answered(); y.die();
  const y1 = await restart(y); y1.jm.stop(y1.job); await marked(y1, 'stop'); M.delete(y.W); M.delete(y.A);
  const y2 = await restart(y1, { edit: ended(HEARD) });
  ok(quietStop(y2), 'A LIMIT\'s KILL IT OUTLIVED, THEN A PERSON\'s STOP in the next life: that person\'s', seen(y2));
  for (const x of [k1, y1]) for (const t of x.job._killSteps || []) clearTimeout(t);
  k.disk.answer(true); bye(o, p, k, k1, k2, kred, kb, kbred, y, y1, y2);
}

clearInterval(awake);
for (const r of copiesCensus(MC.files, MC.dir, ROOT, { minCopies: 42, label: 'kill-restart ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
