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
//      its record stays till its end, which a later start may meet.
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
const alive = (id) => { if (id.bootId !== BOOT) return false; const r = row(id.pid); return r && r.start === Number(id.starttime) ? (r.silent ? null : true) : false; };
Object.assign(PI, {
  hasProc: () => true, bootIdOf: () => BOOT, keptOut: () => [], hubShapedIn: () => false, keptByChain: () => false, hubChain: () => ({ pids: new Set([process.pid]) }),
  statRest: (p) => { const r = row(p); if (!r) return null; const s = new Array(20).fill('0'); s[0] = r.unread ? 'D' : 'S'; s[1] = String(r.ppid); s[19] = String(r.start); return s; },
  starttimeOf: (p) => (row(p) ? row(p).start : null), commOf: (p) => (row(p) ? row(p).comm : null), pgidOf: (p) => (row(p) ? row(p).pgid : 0), stateOf: (p) => (row(p) ? (row(p).ended ? 'Z' : 'S') : null),
  aliveIdentity: alive, membersOf: () => Object.assign([], { scan: { scanned: M.size, total: M.size, cut: false } }),
  treeOf: (roots) => Object.assign([...M].filter(([p]) => under(p, [].concat(roots).map(Number))).map(([pid, r]) => ({ pid, starttime: r.start, bootId: BOOT, comm: r.comm, pgid: r.pgid, ppid: r.ppid })), { cut: false, pruned: 0 }),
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
  return { jm, logs, told };
}
let seq = 0;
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
  h.jm.init();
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
    die: () => { w.dead = `${dd}-dead`; fs.cpSync(dd, w.dead, { recursive: true }); fs.rmSync(path.join(w.dead, 'jobs.lock'), { force: true }); } };
  return w;
}
/** THE NEXT START over a copy of what the hub before it left (`dead`, else its folder as it stands), without its lock; `edit`: what else became of it meanwhile */
async function restart(w, { JM = REAL, edit = null, passes = 0 } = {}) {
  const dd = path.join(D, `r${++seq}`);
  fs.cpSync(w.dead || w.dd, dd, { recursive: true }); fs.rmSync(path.join(dd, 'jobs.lock'), { force: true });
  const file = path.join(dd, 'jobs.json'), recs = JSON.parse(fs.readFileSync(file, 'utf8')), ctl = path.join(dd, 'job-logs', w.id, String(w.at));
  recs[0].runs[0].log = path.join(ctl, 'current.log');
  if (edit) edit(recs[0].runs[0], ctl);
  fs.writeFileSync(file, JSON.stringify(recs));
  const s0 = sent.length, h = hub(JM, dd);
  h.jm.init();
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
  const o = await first(), hold = heldWriter(); o.jm.d.writer = hold.W; o.force();
  const kr = saved(o.rec()); o.die(); M.delete(o.W); M.delete(o.A); M.delete(o.U);
  const ro = await restart(o, { edit: (run, ctl) => { run.killRec = kr; wrote({ code: 0, signal: null })(run, ctl); } });
  ok(ro.state === 'done' && ro.cause === 'ok' && !ro.words && ro.rec === undefined, 'IT ENDED BY ITSELF before any signal went: its own end stands — never the record\'s word alone', facts(ro));
  // …and one that memory ended before any signal went, killed by the kernel: memory's, never «stopped by force»
  const rm = await restart(o, { edit: (run, ctl) => { run.killRec = kr; wrote({ code: null, signal: 'SIGKILL', memory: { cause: 'oom-bound' } })(run, ctl); } });
  ok(rm.cause === 'oom-bound' && !rm.words, 'MEMORY ENDED IT before any signal went: its own cause, no word of a stop', facts(rm));
  hold.answer(true); bye(w, r, red, o, ro, rm);
}
{
  // the machine restarted too; and a machine that names no boot (no process file system): the record says whose end it was there as well
  const UNVERIFIED = without([['    if (stamp && !stamp.bootId && !this._killWas(run)) { job.state = \'unverified\'; this._touch(job, { what: \'unverified after restart — resolve in the panel\' }); return; }   // B-dc30', '    if (stamp && !stamp.bootId) { job.state = \'unverified\'; this._touch(job, { what: \'unverified after restart — resolve in the panel\' }); return; }   // RED', 'no boot named: the record not asked']], 'unverified');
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
  M.delete(N); bye(w, r, red, r2, g, s, z, q, c);
}

{
  // on the scope rung the reap of an ended run's scope follows the look: what it clears leaves the row
  let clear = null; const cleared = new Promise((res) => { clear = () => res(true); });
  class Scoped extends REAL { _runScope() { return { unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }; } _reapOnce() { return cleared; } }
  const w = await first(); w.force(); await w.answered(); w.die();
  const r = await restart(w, { JM: Scoped, edit: (run) => { run.killRec.cut = true; } }), before = r.words;
  ok(/seen when VibeSpace started again$/.test(before) && /not all of it was looked at: more may be left\. This look ended nothing \(the scope of an ended run is cleared after it, as ever\)/.test(r.log()), 'its scope still to be cleared: the look says what stands, and that the clearing comes after it; a list read in part says so', { before, log: r.log().slice(-500) });
  M.delete(w.U); clear(); await until(() => r.run.forced !== before, 2000);
  ok(/^stopped by force: its owner forced its stop/.test(r.run.forced) && !/left running/.test(r.run.forced), 'ITS SCOPE CLEARED: the row no longer says that anything is left', { forced: r.run.forced });
  bye(w, r);
}

console.log('§3 THE RECORD: before the signal, and gone with the kill\'s last word');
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
    const h = heldWriter(), w = await first({ JM, plain: true, out: true }); await w.jm._askShapes([w.A, w.B], Date.now() + 5000);
    w.jm.d.writer = h.W; w.force(); await sleep(15);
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
  // the ordinary stop: the act's last word first, its run's end judged after
  const KEPT = without([['    this._killOver(run);\n    // B-cac2', '    /* RED: the record not asked at its end */\n    // B-cac2', 'a run\'s end without its record\'s']], 'kept');
  const plainly = async (JM) => { const w = await first({ JM }); w.force(); await w.answered(); w.lastWord(); await until(() => !w.rec() || !w.rec()._out); const held = !!w.rec(); await w.judged(); await new Promise((r) => w.jm.persisted(r)); const out = { held, disk: !!JSON.parse(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))[0].runs[0].killRec }; bye(w); return out; };
  const g = await plainly(REAL), red = await plainly(KEPT);
  ok(g.held && !g.disk, 'THE LAST WORD FIRST, ITS END JUDGED AFTER: kept till that end, then gone', g);
  ok(red.disk, 'RED (its end does not ask, in a copy): the record stays on an ended run', red);
}
{
  // on the cgroup rung the kill is the scope's: the same record, before it, and the same judge after
  const w = await first(), h = heldWriter(); let asked = 0;
  w.jm._runScope = () => ({ unit: 'vibespace-made-up.scope', dir: '/nowhere/made-up.scope' }); w.jm._killScope = async () => { asked++; M.delete(w.A); return 'killed'; };
  w.jm.d.writer = h.W; w.force(); await sleep(15);
  const before = asked; h.answer(true); await until(() => !!(w.rec() && w.rec().went)); await new Promise((r) => w.jm.persisted(r));
  const rec = saved(w.rec()); w.die(); M.delete(w.W);
  const r = await restart(w);
  ok(before === 0 && asked === 1 && rec.what === 'its scope was killed' && r.cause === 'interrupted' && /its owner forced its stop — its scope was killed/.test(r.words), 'A SCOPE\'s KILL: its record first, then the kill; after a restart its end is the stop\'s too', { before, asked, what: rec.what, ...facts(r) });
  bye(w, r);
}

console.log('§4 THE START\'s LOOK');
{
  // the record landed and the signal never went: the job runs on, and the start says so — it kills nothing, then or at its passes
  const FLAGS = without([['    run.forced = what;\n    this._killSays(job, what);\n', '    job._stopRequested = true; job._stopForce = true; run.forced = what;   /* RED: the stop\'s flags put back */\n    this._killSays(job, what);\n', 'a start that puts the flags back']], 'flags-back');
  const w = await first(), h = heldWriter(); w.jm.d.writer = h.W; w.force(); await until(() => /"killRec"/.test(fs.readFileSync(path.join(w.dd, 'jobs.json'), 'utf8'))); w.die();
  const r = await restart(w, { passes: 3 });
  ok(r.state === 'up' && !r.run.endedAt && /^not stopped whole: its owner forced its stop — VibeSpace restarted before its kill was known to have gone, and it still runs: stop it again$/.test(r.words) && r.signals.length === 0 && M.has(w.W), `A KILL THAT NEVER WENT: «${r.words}» — and nothing is ended by the start or its passes`, facts(r));
  ok(r.told.length === 1 && /NOT stopped: its owner forced its stop, but VibeSpace restarted/.test(r.told[0].text) && !r.told[0].wakes && r.disk.killRec.stood === true, 'its owner is told that it still runs; the record stays till it ends', { told: r.told, rec: r.disk.killRec });
  // a second start meets it standing: nothing is said twice; one that meets it gone — the machine restarted — never says «start it again»
  const r2 = await restart(r, { passes: 1 });
  ok(r2.words === r.words && r2.told.length === 0 && r2.lines() === 1 && r2.signals.length === 0, 'A SECOND START, it still stands: nothing judged or told again', { ...facts(r2), lines: r2.lines() });
  const was = BOOT; BOOT = 'boot-made-up-2'; const r3 = await restart(r2); BOOT = was;
  ok(r3.cause === 'env-restart' && r3.told.length === 1 && /the machine restarted while it ran\) — its owner had forced its stop before that, and it had run on: leave it stopped unless its owner asks for it/.test(r3.told[0].text) && !/start it again/.test(r3.told[0].text) && !r3.words && r3.rec === undefined, 'A THIRD, it is gone with the machine: it had run on, so the machine ended it — and nobody is asked to start it again', facts(r3));
  // it ran on and this life ends it, by its time limit: this life's word, not the old stop's
  const lim = await restart(r); lim.job._timedOut = true;
  fs.writeFileSync(path.join(lim.dd, 'job-logs', w.id, String(w.at), 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: 143, signal: null, stop: 'engine' }));
  const W0 = row(w.W); M.delete(w.W); await until(async () => { if (!lim.run.endedAt) await lim.jm._sweep(); return !!lim.run.endedAt; }); M.set(w.W, W0);
  ok(lim.run.cause === 'timeout' && !lim.run.forced, 'IT RAN ON TO ITS TIME LIMIT: a time limit\'s end, never the old stop\'s', { cause: lim.run.cause, forced: lim.run.forced });
  // its own end, by its own record: judged as it ended, the start's word gone
  fs.writeFileSync(path.join(r.dd, 'job-logs', w.id, String(w.at), 'exit.json'), JSON.stringify({ endedAt: Date.now(), memory: null, code: 0, signal: null }));
  const own = await restart({ ...r, dead: null }, { edit: () => { M.delete(w.W); } });
  ok(own.state === 'done' && own.cause === 'ok' && !own.words && own.rec === undefined, 'IT RAN ON AND ENDED BY ITSELF: judged as it ended, no word of the stop left on it', facts(own));
  M.delete(w.A); M.delete(w.U);
  const f = await first(), hf = heldWriter(); f.jm.d.writer = hf.W; f.force(); await until(() => /"killRec"/.test(fs.readFileSync(path.join(f.dd, 'jobs.json'), 'utf8'))); f.die();
  const red = await restart(f, { JM: FLAGS, passes: 3 }); await until(() => sent.some((s) => s.sig === 'SIGKILL' && s.pid === f.W), 2000);
  ok(sent.some((s) => s.sig === 'SIGKILL' && s.pid === f.W), 'RED (the stop\'s flags put back by the start, in a copy): its next pass kills — a second kill nobody pressed', { signals: sent.slice(-4) });
  h.answer(true); hf.answer(true); bye(w, r, r2, r3, lim, own, f, red);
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
  const kept = l.run.killRec && l.run.killRec.by; M.delete(o.W); M.delete(o.A); M.delete(o.U);
  const l2 = await restart(l);
  await until(async () => { if (!l.run.endedAt) await l.jm._sweep(); return !!l.run.endedAt; });
  ok(kept === 'force' && l.run.cause === 'interrupted' && l2.cause === 'interrupted', 'A TIME LIMIT\'s KILL AFTER IT, in the next life: the end is its owner\'s stop all the same, in that life and at the start after', { kept, cause: l.run.cause, after: facts(l2) });
  bye(o, l, l2);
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
  const was = BOOT; BOOT = 'boot-made-up-2';
  const b = await restart(w); BOOT = was;
  ok(/^stopped by force: its owner forced its stop — /.test(b.words) && b.rec === undefined, 'A RECORD OF ANOTHER BOOT: all of it ended with the machine', facts(b));
  bye(w, r, red, a, n, t, b);
}

clearInterval(awake);
for (const r of copiesCensus(MC.files, MC.dir, ROOT, { minCopies: 12, label: 'kill-restart ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
