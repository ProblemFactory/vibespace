#!/usr/bin/env node
// test-job-stop-sent — 主开发 r15427 / r15478 (lane bl-jobs): A STOP'S CLOCK RUNS FROM A SIGNAL THAT WAS SENT.
// §1 The engine where a machine has no process file system: a stop is asked, its intent lands, and at the moment of the signal the
// machine's process list does not answer — no SIGTERM goes. Then no clock stands and no hard step follows; the stop is OWED, said by name
// on the job's row and in the reply for as long as it stands, tried again by the pass, and its clock begins where the signal lands. The
// same at a time limit, at an until-marker, at a signal the machine refused, and on Linux where a process's stat could not be read.
// Round 464 (主开发 r15508): ONE READ, ONE VERDICT (a stat that fails once and answers at once after is «not known», never «gone»), and a run
// set aside at such a stat is lifted by the pass on Linux too; a forced stop owes its kill by its own words, a refused signal rests between
// its tries, a time limit owed for an hour is told to the job's owner conversation once.
// §2 The wrapper's end of a stop whose sender could not be read (P1): it does not wait for an intent it already read.
// §3 The wrapper told to stop while it still asks this machine for a rung (P3): the main born after the signal hears the stop.
// §1 signals nothing: the process list is an in-memory table of made-up numbers (2^22 and above), the kill itself recorded. §2 and §3 run
// the REAL job wrapper (small children of this suite, held by their handles). FAST, in-process.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { termOwedNote } from '../src/lib/jobs-layout.js';
import { stopWaitsWords } from '../src/lib/value-words.js';
import zh from '../src/lib/i18n-zh.js';
import ja from '../src/lib/i18n-ja.js';
import { inProcessWalker } from './lib/mark-walk-in-process.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PI = require(path.join(ROOT, 'src/proc-identity.js'));
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms, step = 10) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(step); } return !!(await fn()); };
const awake = setInterval(() => { }, 1000);   // the engine's own bounds never hold a process open: this suite waits on them
const D = scratch('test-job-stop-sent'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
const NOWHERE = path.join(D, 'no-proc');   // never made: a machine with no process file system
const WRAP = fs.readFileSync(path.join(ROOT, 'data/bin/job-wrapper.js'), 'utf8');
const JSRC = fs.readFileSync(path.join(ROOT, 'src/jobs.js'), 'utf8');
const { JobManager: REAL } = require(path.join(ROOT, 'src/jobs.js'));
const MJ = mutantCopies('test-job-stop-sent', ROOT);
/** the engine with laws taken out, in a copy: [anchor, what stands there instead, its name] */
const without = (edits, tag) => MJ.load('src/jobs.js', edits.reduce((t, [a, b, why]) => anchored(t, a, b, why), JSRC), tag).JobManager;
require(path.join(ROOT, 'src/server/marked-walk.js')).setRunImpl(inProcessWalker(PI));   // a forced end's walks stay in this process

// ── what this suite started (§2, §3), held by handle: ended by those handles alone, at its exit ──
const held = [];
process.on('exit', () => { for (const c of held) endChild(c, 'SIGKILL', { group: true }); });
const hasEnded = (c) => c.exitCode != null || c.signalCode != null;

// ── THE PROCESS LIST: a table of made-up numbers and this suite's own; it answers, or it does not; every signal is recorded, none made ──
const HUB_AT = 'Tue Dec 22 09:00:00 2026', JOB_AT = 'Tue Dec 22 09:05:00 2026';
let nextPid = 2 ** 22 + 7000;
const rows = new Map([[process.pid, { ppid: 1, pgid: process.pid, stat: 'Sl', lstart: HUB_AT }]]);
const list = { answers: true, asks: 0, silent: 0 };
const sent = [], refusedPids = new Set(), unreadOnce = new Set(), softAsks = new Map();   // softAsks: the SIGTERMs asked for a wrapper, refused or not
const asked = () => { list.asks++; if (!list.answers) list.silent++; return list.answers; };
const NO_ANSWER = { ps: () => ({ ran: false, state: null, lstart: null }), rows: null };
const signalReal = PI.signalIdentity;
PI.readOnce = () => { if (!asked()) return NO_ANSWER; const r = new Map(rows); return { ...PI.fromListing(r), rows: r }; };   // an act's one read
PI.processListing = () => Promise.resolve(asked() ? new Map(rows) : null);   // a pass's
PI.signalIdentity = (id, sig, o = {}) => {
  if (sig === 'SIGTERM') softAsks.set(id.pid, (softAsks.get(id.pid) || 0) + 1);
  if (unreadOnce.delete(id.pid)) return { ok: false, why: 'unknown' };   // the judge's own read failed right at the signal; the next one answers
  return signalReal(id, sig, { ...o, kill: (p, s) => {   // the judge is the product's; the kill itself is a line in `sent`
    const pid = Math.abs(p);
    if (refusedPids.has(pid)) throw Object.assign(new Error('kill EPERM'), { code: 'EPERM' });
    sent.push({ pid, sig: s, at: Date.now() });
  } });
};

const STOP_MS = 100;   // the grace handed to these engines (memorySample.stopMs); the engine's step comes a second after it
const LONG_AGO = 60000;
/** ONE JOB OF THE REAL ENGINE whose wrapper is a row of the table: its record written by hand, its run a minute old. `boot(pid)`: the job is
 *  on disk before the engine starts (its boot meets it), else it is put in after the boot */
async function world(JM, tag, { kind = 'service', job = {}, run = {}, deps = {}, stamp = {}, bound = null, boot = null } = {}) {
  const dd = path.join(D, tag), pid = ++nextPid, id = `jb-st${tag.replace(/[^a-z0-9]/g, '')}`, at = Date.now() - LONG_AGO;
  const ctl = path.join(dd, 'job-logs', id, String(at));
  const kept = { id, kind, name: 'made up ' + tag, state: 'up', desiredUp: kind === 'service', ...(kind === 'service' ? { restart: 'always' } : {}), owner: {}, access: { view: 'all', control: 'all' }, cmd: { argv: ['sleep', '30'], cwd: dd }, runs: [{ startedAt: at, trigger: 'manual', ask: 'asked', spawnedAt: at, log: path.join(ctl, 'current.log'), ...run }], createdAt: at, ...job };
  fs.mkdirSync(ctl, { recursive: true }); fs.writeFileSync(path.join(dd, 'jobs.json'), JSON.stringify(boot ? [kept] : []));
  rows.set(pid, { ppid: process.pid, pgid: pid, stat: 'Ss', lstart: JOB_AT });
  fs.writeFileSync(path.join(ctl, 'pid.json'), JSON.stringify({ pid, starttime: null, lstart: JOB_AT, lform: 'u', bootId: PI.bootIdOf(), startedAt: at, ...stamp }));
  if (bound) fs.writeFileSync(path.join(ctl, 'bound.json'), JSON.stringify(bound));
  const logs = []; let casts = 0;
  const jm = new JM({ dataDir: dd, broadcast() { casts++; }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [], stopWordRoot: null, doorRetryMs: 1, killRecordMs: 0 /* B-dc30: a kill's record asked, never waited for (test-job-kill-restart's to judge) */, memorySample: { stopMs: STOP_MS }, ...deps });
  jm._spawnRun = () => { };   // a start beside it is never made
  jm._idAnswer = { ok: true, how: 'ps' };
  if (boot) boot(pid);
  jm.init();
  if (!boot) jm.jobs.set(id, kept);
  const rec = jm.jobs.get(id), r0 = rec.runs[0], steps = [];
  const esc = jm._escalate; jm._escalate = function (j, scope, why, forRun) { steps.push({ why: why || '', soft: sent.some((s) => s.pid === pid && s.sig === 'SIGTERM') }); return esc.call(this, j, scope, why, forRun); };   // each hard step, and whether a soft one had gone before it
  return {
    jm, job: rec, run: r0, pid, ctl, logs, steps, casts: () => casts,
    /** `fn` runs once the stop's intent is handed: what changes between a stop's own read and its signal */
    atIntent(fn) { const f = jm._stopIntent; let done = false; jm._stopIntent = function (...a) { const r = f.apply(this, a); if (!done) { done = true; fn(); } return r; }; },
    /** no signal of this run waits for its intent any more: it was tried (or the run had none) */
    settled: () => until(() => !r0._termPending, 5000),
    signals: () => sent.filter((s) => s.pid === pid).map((s) => s.sig),
    clock: () => !!rec._termAt,
    late: () => { if (rec._termAt) rec._termAt -= LONG_AGO; },   // time goes by on a clock that stands (none: nothing moves)
    said: (re) => jm.events.filter((e) => e.jobId === id && re.test(e.what)).length,
    row: () => (jm.snapshot(rec).run || {}).termOwed || null,
    softAsks: () => softAsks.get(pid) || 0,
    /** its run's process record, answered before a press */
    ready: async () => { const p = jm.pressReady(rec); if (p) await p; },
    /** passes of the engine until `done` (the pass reads and signals off its own turn) */
    passes: (done, ms = 3000) => until(async () => { if (done()) return true; await jm._sweep(); return done(); }, ms, 3),
    log: () => { try { return fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { return ''; } },
    end: () => { r0.endedAt = Date.now(); r0.exit = 0; rec.state = 'down'; try { jm.shutdown(); } catch { } rows.delete(pid); refusedPids.delete(pid); list.answers = true; },
  };
}
/** a person's press, by its door: the run's records answered first, then the stop, then its reply */
async function press(w, opts) {
  const p = w.jm.pressReady(w.job); if (p) await p;
  const r = w.jm.stop(w.job, opts);
  await new Promise((res) => w.jm.stopIntentAnswer(w.job, r, res));
  return r;
}
const OWED = /no stop signal has been sent/, TRUE_FORCE = /^it did not end on SIGTERM in/;
/** what stands once a signal did not go; then `passes` of the engine's pass with a list that never answers; then the list answers */
async function owedThenSent(w, { passes = 6 } = {}) {
  const out = { tried: list.silent > 0, sentAtFirst: w.signals().length, clock: w.clock(), row: w.row(), said: w.said(OWED) };
  const casts0 = w.casts();
  for (let i = 0; i < passes; i++) { w.late(); await w.jm._sweep(); await sleep(2); }
  out.after = { casts: w.casts() - casts0, sent: w.signals().length, clock: w.clock(), row: w.row(), said: w.said(OWED), steps: w.steps.length };
  list.answers = true;
  w.late();
  await w.jm._sweep(); await w.settled(); await until(() => w.signals().length > 0, 1500);
  out.first = w.signals()[0] || null;
  { const t = sent.find((x) => x.pid === w.pid && x.sig === 'SIGTERM'); out.clockFromSignal = !!t && Number(w.job._termAt) >= t.at; }   // where its clock begins: at the signal, never before
  out.rowGone = w.row() === null;
  w.late(); await w.jm._sweep(); await until(() => w.signals().includes('SIGKILL'), 1500);
  out.signals = w.signals().slice(0, 2);
  out.blind = w.steps.filter((s) => !s.soft).length;   // hard steps with no soft one before them
  out.why = w.steps.length ? w.steps[w.steps.length - 1].why : '';
  return out;
}
const noClock = (o) => o.sentAtFirst === 0 && !o.clock && o.after.sent === 0 && !o.after.clock && o.after.steps === 0;
const thenSent = (o) => o.first === 'SIGTERM' && o.clockFromSignal && o.rowGone && o.signals.join() === 'SIGTERM,SIGKILL' && o.blind === 0 && TRUE_FORCE.test(o.why);
const saidOnce = (o, cause) => !!o.row && o.row.cause === cause && !!o.after.row && o.after.row.tries === o.row.tries + 6 && o.said === 1 && o.after.said === 1 && o.after.casts <= 4;   // six passes: six tries counted, the page told at 2 and at 4 and of the run kept unjudged — once each, however many doors one pass asked; the journal once

// ════════ §1 the engine ════════
/** a person's Stop: the list answers at the press and is silent at its signal */
async function pressScene(JM, tag) {
  const w = await world(JM, tag);
  const silent0 = list.silent;
  w.atIntent(() => { list.answers = false; });
  const r = await press(w);
  const out = { silentAtSignal: list.silent > silent0, hadProc: r.hadProc, waits: r.waits || null, words: String(r.words || ''), signalled: r.intent ? r.intent.signalled !== false : null };
  const again = await press(w);   // pressed once more over a list still silent
  out.again = { waits: again.waits || null, words: String(again.words || ''), already: again.already || '', error: again.error || '' };
  const s = w.jm.start(w.job); out.start = { words: String(s.words || ''), kept: !!w.job._startAfterStop };
  Object.assign(out, await owedThenSent(w));
  out.log = w.log();
  w.end();
  return out;
}
/** a task past its time limit: the limit's own signal does not go */
async function limitScene(JM, tag) {
  const w = await world(JM, tag, { kind: 'task', job: { timeoutMs: 1000 } });
  w.atIntent(() => { list.answers = false; });
  await w.jm._sweep(); await w.settled();
  const out = { timedOut: !!w.job._timedOut, ownWord: w.said(/^its time limit .*no stop signal has been sent/) };
  Object.assign(out, await owedThenSent(w));
  out.timedOutAtLanding = !!w.job._timedOut;
  w.end();
  return out;
}
/** …and one whose limit is met by a list silent from the start: the main door cannot answer */
async function limitDoorScene(JM, tag) {
  const w = await world(JM, tag, { kind: 'task', job: { timeoutMs: 1000 } });
  { const p = w.jm.pressReady(w.job); if (p) await p; }
  list.answers = false;
  await w.jm._sweep(); await sleep(5);
  const out = await owedThenSent(w);
  w.end();
  return out;
}
/** an until-marker seen, its grace over: the completing signal does not go */
async function untilScene(JM, tag) {
  const w = await world(JM, tag, { kind: 'task', job: { untilOutput: 'READY' } });
  { const p = w.jm.pressReady(w.job); if (p) await p; }
  w.atIntent(() => { list.answers = false; });
  w.jm._untilHitDoor(w.job, w.run);
  await until(() => !!w.run._stopIntent, 3000); await w.settled();
  const out = await owedThenSent(w);
  w.end();
  return out;
}
/** the machine refuses the signal itself (EPERM): it is not sent either */
async function refusedScene(JM, tag) {
  const w = await world(JM, tag);
  refusedPids.add(w.pid);
  const r = await press(w);
  const out = { waits: r.waits || null, sent: w.signals().length, clock: w.clock(), row: w.row() };
  refusedPids.delete(w.pid);
  w.late(); await w.jm._sweep(); await w.settled(); await until(() => w.signals().length > 0, 1500);
  out.first = w.signals()[0] || null;
  w.end();
  return out;
}
/** the process PROVEN gone at the signal: nothing is owed, the next pass judges its end as before */
async function goneScene(JM, tag) {
  const w = await world(JM, tag);
  w.atIntent(() => { rows.delete(w.pid); });
  const r = await press(w);
  const out = { waits: r.waits || null, row: w.row(), sent: w.signals().length };
  await w.jm._sweep(); await until(() => !!w.run.endedAt, 2000);
  out.ended = !!w.run.endedAt;
  w.end();
  return out;
}
/** a person's forced stop over an owed one, the list answering again: the way out */
async function forceScene(JM, tag) {
  const w = await world(JM, tag);
  w.atIntent(() => { list.answers = false; });
  await press(w);
  list.answers = true;
  const r = await press(w, { force: true });
  await until(() => w.signals().includes('SIGKILL'), 1500);
  const out = { error: r.error || '', signals: w.signals() };
  w.end();
  return out;
}
/** a job REMOVED with its stop, the list silent at the signal: no row is left, the pass goes on trying */
async function removedScene(JM, tag) {
  const w = await world(JM, tag, { kind: 'task' });
  { const p = w.jm.pressReady(w.job); if (p) await p; }
  w.atIntent(() => { list.answers = false; });
  const r = w.jm.rm(w.job, { stop: true }); await w.settled();
  const out = { error: r.error || '', removed: !w.jm.jobs.has(w.job.id), said: w.said(OWED), words: (w.jm.events.find((e) => e.jobId === w.job.id && OWED.test(e.what)) || {}).what || '' };
  for (let i = 0; i < 3; i++) await w.jm._sweep();
  out.silent = w.signals().length;
  list.answers = true;
  for (let i = 0; i < 4 && !w.signals().length; i++) { await w.jm._sweep(); await until(() => w.signals().length > 0, 60); }
  out.signals = w.signals();
  w.end();
  return out;
}
/** a FORCED stop whose kill does not go: the list answers at the press and is silent when the act has judged the job's tree */
async function forceUnsentScene(JM, tag) {
  const w = await world(JM, tag, { deps: { killActMs: 1500 } });
  const kt = w.jm._killTree; let once = false, during;
  w.jm._killTree = function (...a) { return kt.apply(this, a).then(async (x) => { if (!once) { once = true; await sleep(2); list.answers = false; await w.jm._sweep(); during = w.row(); } return x; }); };   // later than the press's own turn: its one read is over; a pass meets the act still in flight
  const r = await press(w, { force: true });
  const out = { during, waits: r.waits || null, words: String(r.words || ''), sent: w.signals().length, row: w.row() };
  await w.jm._sweep(); out.again = w.row();
  list.answers = true;
  for (let i = 0; i < 4 && !w.signals().length; i++) { await w.jm._sweep(); await until(() => w.signals().length > 0, 60); }
  out.signals = w.signals(); out.rowGone = w.row() === null;
  w.end();
  return out;
}
/** a FORCED stop after a soft signal that LANDED, its kill not going (the list silent when its act has judged the tree) */
async function forceAfterScene(JM, tag) {
  const w = await world(JM, tag, { deps: { killActMs: 1500 } });
  await press(w); await w.settled();
  const out = { soft: w.signals().join(), clock: w.clock() };
  const kt = w.jm._killTree; let once = false;
  w.jm._killTree = function (...a) { return kt.apply(this, a).then(async (x) => { if (!once) { once = true; await sleep(2); list.answers = false; } return x; }); };
  const r = await press(w, { force: true });
  Object.assign(out, { waits: r.waits || null, words: String(r.words || ''), row: w.row(), sent: w.signals().join() });
  list.answers = true;
  await w.passes(() => w.signals().includes('SIGKILL'), 1500);
  Object.assign(out, { signals: w.signals().join(), rowGone: w.row() === null, landed: w.said(/^the forced stop, owed until now: the kill signal was sent/) });
  w.end();
  return out;
}
/** B-54fd: a FORCED stop whose act leaves two it could not judge, counted anew when they were asked about again: the words its run ends with */
async function forceCountScene(JM, tag) {
  const w = await world(JM, tag, { deps: { killActMs: 1500 } }); let act = null;
  w.jm._killTree = async (j, st, o) => { act = o.act; act.walkSent = true; return { n: 0, hubInGroup: false, held: 0, unjudged: 2 }; };
  await w.ready(); w.jm.stop(w.job, { force: true }); await w.job._killAct.p;
  const words = () => (w.job._forced || {}).words || '', out = { signals: w.signals().join(), first: words() };
  act.marked({ unjudged: 0, execd: 0, under: 0 }); out.last = words();
  w.end();
  return out;
}
/** a job in a scope of its own whose wrapper this machine refuses to signal: the soft stop owed, the forced stop's scope kill refused once
 *  (owed, and its reply waits for that answer), then landing at the next pass: nothing is owed any more */
async function scopeForceScene(JM, tag) {
  const w = await world(JM, tag), scope = { unit: 'made-up.scope', dir: path.join(D, 'no-cgroup') }, answers = ['refused', 'killed'];
  await w.ready(); w.jm._runScope = () => scope; w.jm._killScope = async () => { await sleep(5); return answers.shift() || 'killed'; };
  refusedPids.add(w.pid);
  await press(w); const out = { soft: w.row() };
  const r = await press(w, { force: true });
  Object.assign(out, { waits: r.waits || null, words: String(r.words || ''), row: w.row() });
  await w.jm._sweep(); await until(() => w.row() === null, 500);
  Object.assign(out, { over: w.row() === null, landed: w.said(/^the forced stop, owed until now: the kill signal was sent/), left: answers.length });
  await w.jm._sweep(); out.after = w.row();
  w.end();
  return out;
}
/** a FORCED stop of a job in a scope of its own whose kill does not answer inside the reply's bound: what the reply says; then the kill lands */
async function scopeSilentScene(JM, tag) {
  let land; const w = await world(JM, tag, { deps: { killActMs: 30 } }), answer = new Promise((res) => { land = res; });
  await w.ready(); w.jm._runScope = () => ({ unit: 'made-up.scope', dir: path.join(D, 'no-cgroup') }); w.jm._killScope = () => answer;
  const r = await press(w, { force: true }), out = { waits: r.waits || null, kill: r.kill || null };
  land('killed'); await answer; await sleep(2); out.row = w.row(); w.end();
  return out;
}
/** …and one whose scope this machine cannot kill whole (`nokill`: an older kernel): owed by name until the wedge step, whose kill of the
 *  wrapper pays it. Beside it the ladder's own end over such a scope */
async function scopeOldScene(JM, tag) {
  const w = await world(JM, tag, { deps: { wedgeMs: 60000 } }), scope = { unit: 'made-up.scope', dir: path.join(D, 'no-cgroup') };
  await w.ready(); w.jm._runScope = () => scope; w.jm._killScope = async () => 'nokill';
  const r = await press(w, { force: true }), out = { waits: r.waits || null, words: String(r.words || ''), row: w.row(), sent: w.signals().length };
  w.jm.d.wedgeMs = 0; await w.passes(() => w.signals().includes('SIGKILL'), 1500); await until(() => w.row() === null, 500);
  Object.assign(out, { signals: w.signals().join(), rowGone: w.row() === null, landed: w.said(/^the forced stop, owed until now: the kill signal was sent/) });
  w.jm._escalate(w.job, scope, 'it did not end on SIGTERM in 0.1 s', w.run); await until(() => !!w.job._forced, 500); out.end = (w.job._forced || {}).words || '';
  w.end();
  return out;
}
/** a scope's kill that lands while the debt is still the SOFT stop's (this machine refuses its wrapper's signal): paid, in that stop's name */
async function scopeSoftScene(JM, tag) {
  const w = await world(JM, tag), scope = { unit: 'made-up.scope', dir: path.join(D, 'no-cgroup') };
  await w.ready(); w.jm._runScope = () => scope; w.jm._killScope = async () => 'killed'; refusedPids.add(w.pid);
  await press(w); const out = { soft: w.row() };
  w.jm._escalate(w.job, scope, undefined, w.run); await until(() => w.row() === null, 60);
  Object.assign(out, { row: w.row(), landed: w.said(/^the stop, owed until now: the kill signal was sent/) });
  w.end();
  return out;
}
/** WHY a signal did not go is the try's own word: the read right at the signal failed, and the one after it answers */
async function whyScene(JM, tag) {
  const w = await world(JM, tag);
  unreadOnce.add(w.pid);
  const r = await press(w), out = { waits: r.waits || null, row: w.row(), sent: w.signals().length };
  unreadOnce.delete(w.pid); await w.passes(() => w.signals().length > 0, 1500); out.first = w.signals()[0] || null;
  w.end();
  return out;
}
/** «no stop signal could be sent» is marked on a run only where none ever went: one that went, its process gone, the soft step asked again */
async function noneScene(JM, tag) {
  const w = await world(JM, tag);
  await press(w); await w.settled(); const out = { first: w.signals().join() };
  rows.delete(w.pid); delete w.job._termAt;
  out.gone = await until(() => w.jm._actLive(w.jm._readStamp(w.job)) === false, 2000);   // the scene formed: an act keeps its one listing for its loop turn, so a later turn's is the one that lacks it
  w.jm._termRun(w.job, w.run); out.none = !!w.run._termNone; out.row = w.row();
  w.end();
  return out;
}
/** a stop, or a time limit, owed past the owner's bound (`owedTellMs`, nought here): what its owner conversation is told */
async function tellScene(JM, tag, cause) {
  const w = await world(JM, tag, { deps: { owedTellMs: 0 }, ...(cause === 'limit' ? { kind: 'task', job: { timeoutMs: 1000 } } : {}) }), told = [];
  w.jm._notifyOwner = (j, ev) => { told.push(String(ev.what)); };
  w.atIntent(() => { list.answers = false; });
  if (cause === 'limit') await w.jm._sweep(); else await press(w);
  await w.settled(); for (let i = 0; i < 5; i++) await w.jm._sweep();
  const out = { row: w.row(), told, said: w.said(/^it still runs \d+ minutes? after its time limit: /) };
  w.end();
  return out;
}
/** a signal this machine REFUSES, pass after pass: how often it is asked for, by a stop and by a time limit; then a minute later, then a press */
async function restScene(JM, tag, cause) {
  const w = await world(JM, tag, cause === 'limit' ? { kind: 'task', job: { timeoutMs: 1000 } } : {});
  refusedPids.add(w.pid);
  if (cause === 'stop') { await press(w); await w.settled(); }
  const pass = async (n) => { for (let i = 0; i < n; i++) { await w.jm._sweep(); await w.settled(); } return w.softAsks(); }, minute = () => { if (w.run._termOwed) w.run._termOwed.at -= LONG_AGO; };
  const out = { asked: await pass(20), row: w.row(), timedOut: !!w.job._timedOut };
  minute(); out.rested = await pass(5);
  if (cause === 'stop') { const r = await press(w); out.pressed = w.softAsks(); out.waits = r.waits || null; }
  refusedPids.delete(w.pid); minute(); await w.passes(() => w.signals().length > 0, 1500);
  out.first = w.signals()[0] || null;
  w.end();
  return out;
}
/** the pass's step for removed jobs' stops throws: the rest of that pass goes on (another job's end is judged) */
async function guardScene(JM, tag) {
  const w = await world(JM, tag);
  await w.ready(); w.jm._removedStopsAgain = () => { throw Object.assign(new Error('/a/made/up/path'), { code: 'EMADEUP' }); }; rows.delete(w.pid);
  const out = { threw: await w.jm._sweep().then(() => '', (e) => (e && e.message) || 'threw') };
  if (!out.threw) await until(() => !!w.run.endedAt, 2000);
  out.ended = !!w.run.endedAt; out.said = w.logs.filter((l) => /the owed stops of removed jobs could not be tried \(EMADEUP\)$/.test(l)).length;
  w.end();
  return out;
}
/** an until-marker met by a silent list: at its own door (`at: 'door'`: seen, not hit yet), or when its grace has ended (`at: 'end'`) */
async function untilSilentScene(JM, tag, at) {
  const w = await world(JM, tag, { kind: 'task', job: { untilOutput: 'READY' } }), seen = Buffer.from('READY\n');
  await w.ready(); if (at === 'door') list.answers = false;
  w.jm._untilSeen(w.job, w.run, seen, seen.length, 0);
  if (at === 'end') { list.answers = false; await until(() => !!w.run._untilTermOwed || !!w.row(), 3000); }
  const out = { hit: !!w.job._untilHit, row: w.row(), sent: w.signals().length, clock: w.clock() };
  await w.jm._sweep(); out.later = { row: w.row(), sent: w.signals().length, clock: w.clock() };
  list.answers = true;
  await w.passes(() => w.signals().length > 0); out.first = w.signals()[0] || null; out.rowGone = w.row() === null;
  w.end();
  return out;
}
/** a time limit over a run whose PROCESS RECORD has not been read (the data folder does not answer): owed with that reason, then enforced */
async function recordScene(JM, tag) {
  let open; const answers = new Promise((res) => { open = res; });
  const w = await world(JM, tag, { kind: 'task', job: { timeoutMs: 1000 }, deps: { recReadBoundMs: 20, recFs: { readFile: (f, e) => answers.then(() => fs.promises.readFile(f, e)) } } });
  await w.jm._sweep();
  const out = { row: w.row(), clock: w.clock(), timedOut: !!w.job._timedOut, sent: w.signals().length };
  open(); await w.passes(() => w.signals().length > 0); out.first = w.signals()[0] || null; out.rowGone = w.row() === null;
  w.end();
  return out;
}
/** a stop accepted before the run's process record stood, that record then met by a silent list */
async function earlyScene(JM, tag) {
  const w = await world(JM, tag), f = path.join(w.ctl, 'pid.json');
  fs.renameSync(f, f + '.later');
  const r = await press(w);
  const out = { ok: !!r.ok, waits: r.waits || null, atPress: w.row() };
  fs.renameSync(f + '.later', f); list.answers = false;
  for (let i = 0; i < 8 && !w.row(); i++) { await w.jm._sweep(); await sleep(5); }   // the record is read off the loop: a pass or two later
  out.row = w.row(); out.sent = w.signals().length;
  list.answers = true;
  await w.jm._sweep(); await w.settled(); await until(() => w.signals().length > 0, 1500);
  out.first = w.signals()[0] || null;
  w.end();
  return out;
}
/** THE SCOPE KILL's ANSWER: a kill the kernel refused is written again at the next tick, one that landed is said on the run's end */
async function scopeAnswerScene(JM, tag) {
  const w = await world(JM, tag), scope = { unit: 'made-up.scope', dir: path.join(D, 'no-cgroup') }; let writes = 0;
  { const p = w.jm.pressReady(w.job); if (p) await p; }
  w.jm._killScope = async () => (++writes === 1 ? 'refused' : 'killed');
  for (let i = 0; i < 3; i++) { w.jm._escalate(w.job, scope, 'it did not end on SIGTERM in 0.1 s', w.run); await sleep(2); }
  const out = { writes, words: (w.job._forced || {}).words || '' };
  w.end();
  return out;
}
/** LINUX: a folder of made-up process files, never the machine's. A process's entry stands · stands and cannot be read (its stat is a folder: a
 *  lasting fault) · fails at its next read alone (`once`: a full file table, a slot freed the moment after) · or is gone. `inScope`: a job in
 *  a scope of its own */
const failing = new Map(), readReal = fs.readFileSync;
fs.readFileSync = function (f, ...a) {
  const n = typeof f === 'string' ? failing.get(f) : 0;
  if (n) { failing.set(f, n - 1); throw Object.assign(new Error('EMFILE: too many open files (a stand-in)'), { code: 'EMFILE' }); }
  return readReal.call(this, f, ...a);
};
function linux(JM, tag) {
  const root = path.join(D, 'proc-' + tag), cgroups = path.join(D, 'cg-' + tag), mine = [];
  const at = (pid) => path.join(root, String(pid)), clear = (pid) => fs.rmSync(at(pid), { recursive: true, force: true });
  const stand = (pid, ppid, start) => { clear(pid); fs.mkdirSync(at(pid), { recursive: true }); fs.writeFileSync(path.join(at(pid), 'stat'), `${pid} (made-up) S ${ppid} ${pid} ${pid} 0 -1 0 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0 0\n`); };
  fs.mkdirSync(path.join(root, 'sys/kernel/random'), { recursive: true }); fs.writeFileSync(path.join(root, 'sys/kernel/random/boot_id'), 'made-up-boot\n');
  stand(process.pid, 1, 500);
  PI.setProcRoot(root);
  const L = {
    cannotRead: (pid) => { clear(pid); fs.mkdirSync(path.join(at(pid), 'stat'), { recursive: true }); },
    stands: (w) => stand(w.pid, process.pid, 900), unread: (w) => L.cannotRead(w.pid), gone: (w) => clear(w.pid),
    once: (w) => failing.set(path.join(at(w.pid), 'stat'), 1), failed: (w) => failing.get(path.join(at(w.pid), 'stat')) === 0,
    make: async (name, o = {}) => { const w = await world(JM, `${tag}-${name}`, { stamp: { starttime: 900, lstart: undefined, lform: undefined, bootId: 'made-up-boot' }, ...o }); mine.push(w); return w; },
    inScope: async (name, o = {}) => {
      const unit = `made-up-${name}.scope`, dir = path.join(cgroups, unit);
      fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, 'cgroup.kill'), ''); fs.writeFileSync(path.join(dir, 'cgroup.procs'), '');
      const w = await L.make(name, { bound: { by: 'cgroup', unit, cgroup: '/' + unit, mb: 64 }, deps: { cgroupRoot: cgroups }, ...o });
      w.killed = () => fs.readFileSync(path.join(dir, 'cgroup.kill'), 'utf8');
      return w;
    },
    end: () => { for (const w of mine) w.end(); PI.setProcRoot(NOWHERE); },
  };
  return L;
}
/** a person's Stop · a time limit · a Stop whose wrapper is PROVEN gone · a removal with its stop, the stat unread from its stop on, each job in
 *  a scope of its own. No soft signal can go, and no scope is killed under words that say one did */
async function statScene(JM, tag, { wait = true } = {}) {
  const L = linux(JM, tag);
  try {
    const w = await L.inScope('press'), l = await L.inScope('limit', { kind: 'task', job: { timeoutMs: 1000 } }), g = await L.inScope('gone'), x = await L.inScope('rm');
    L.unread(w); L.unread(l); L.stands(x);   // the gone one has no entry at all
    const r = await press(w);
    const out = { waits: r.waits || null, sent: w.signals().length, clock: w.clock(), row: w.row(), scoped: !!w.jm._runScope(w.job, w.run) };
    { const q = w.jm.restart(w.job); out.restart = { words: String(q.words || ''), kept: !!w.job._startAfterStop }; }
    await l.jm._sweep(); out.limit = { row: l.row(), clock: l.clock(), timedOut: !!l.job._timedOut };
    { const q = await press(g); out.gone = { waits: q.waits || null, row: g.row() }; }
    { await x.ready(); const st = x.jm.stop; x.jm.stop = function (...a) { L.unread(x); return st.apply(this, a); }; const q = x.jm.rm(x.job, { stop: true }); out.rm = { error: q.error || '', stopped: !!q.stopped, kept: x.jm.jobs.has(x.job.id) }; }
    if (wait) { await until(() => !!g.killed() && !!g.job._forced, STOP_MS + 1000 + 2000); await sleep(100); }   // past the engine's own step, had one been armed: the gone one's fires, armed after the others'
    out.steps = w.steps.map((s) => s.why); out.killed = w.killed(); Object.assign(out.limit, { steps: l.steps.length, killed: l.killed() });
    out.gone.words = (g.job._forced || {}).words || '';
    await w.jm._sweep(); out.judged = { ended: !!w.run.endedAt, said: w.said(STAT_UNREAD), row: w.row() };
    if (wait) { L.stands(w); await w.jm._sweep(); await w.settled(); await until(() => w.signals().length > 0, 1500); }
    out.first = w.signals()[0] || null;
    return out;
  } finally { L.end(); }
}
const STAT_UNREAD = /could not be judged just now: its entry in this machine's process table could not be read/;
/** M1: a run whose stat cannot be read AT THE BOOT's DOOR, and one whose held process record is lifted over such a stat: set aside, judged by
 *  nobody — then the stat reads (or its process is proven gone), and THE NEXT PASS lifts it: adopted, its time limit in force again */
async function bootScene(JM, tag, { ms = 3000 } = {}) {
  const L = linux(JM, tag), aside = (w) => !!(w.jm._setAside && w.jm._setAside.has(w.job)), LIMIT = { kind: 'task', job: { timeoutMs: 1000 } };
  try {
    const b = await L.make('boot', { ...LIMIT, boot: L.cannotRead }), g = await L.make('lost', { kind: 'task', boot: L.cannotRead }), h = await L.make('held', LIMIT);
    const out = { boot: { aside: aside(b), said: b.said(STAT_UNREAD) }, lost: { aside: aside(g) }, held: {} };
    await b.jm._sweep(); Object.assign(out.boot, { still: aside(b), ended: !!b.run.endedAt, sentUnread: b.signals().length });
    L.stands(b); await b.passes(() => b.signals().length > 0, ms);
    Object.assign(out.boot, { lifted: !aside(b), adopted: b.logs.filter((l) => /^\[jobs\] adopted /.test(l)).length, first: b.signals()[0] || null });
    L.gone(g); await g.passes(() => !!g.run.endedAt, ms); Object.assign(out.lost, { ended: !!g.run.endedAt, lifted: !aside(g) });
    L.unread(h); await h.ready(); h.jm._stampLift(h.job, h.run, JSON.parse(readReal(path.join(h.ctl, 'pid.json'), 'utf8')));
    out.held.aside = aside(h); L.stands(h); await h.passes(() => h.signals().length > 0, ms);
    Object.assign(out.held, { lifted: !aside(h), first: h.signals()[0] || null });
    return out;
  } finally { L.end(); }
}
/** M2: a stat that fails at ONE read and answers the moment after, for a process that runs: at a pass, and at a removal with no stop; beside
 *  them a removal with no stop over a stat that stays unread */
async function onceScene(JM, tag) {
  const L = linux(JM, tag);
  try {
    const p = await L.make('pass'), x = await L.make('rm'), y = await L.make('rmunread'), out = {};
    for (const w of [p, x, y]) { L.stands(w); await w.ready(); }
    L.once(p); await p.jm._sweep(); out.pass = { failed: L.failed(p), ended: !!p.run.endedAt, said: p.said(STAT_UNREAD) };
    L.once(x); { const q = x.jm.rm(x.job); out.rm = { failed: L.failed(x), error: q.error || '', kept: x.jm.jobs.has(x.job.id) }; }
    L.unread(y); { const q = y.jm.rm(y.job); out.rmUnread = { error: q.error || '', kept: y.jm.jobs.has(y.job.id), sent: y.signals().length }; }
    return out;
  } finally { L.end(); }
}
/** 主开发 r15578: A VAULT VALUE TAKEN BACK where there is a process file system — «stopped» is said at the press; where the signal then did not go at
 *  its intent's landing the owner is told once more. That landing is held here (the writer's answer for the first stop.json) and given as the
 *  BOUND gives it. `late`: the stat unread at the landing, then it reads · `went`: the signal goes · `removed`: the job removed before the
 *  landing, then as `late` · `over`: the engine stops before the landing */
async function takenBackScene(JM, tag, roads = ['late', 'went', 'removed', 'over']) {
  const L = linux(JM, tag), out = {};
  try {
    for (const road of roads) {
      const w = await L.make(road, { deps: { stopIntentMs: 4321 } }), told = [], held = [], W = w.jm._writer();
      w.jm._notifyOwner = (j, ev) => { told.push(String(ev.what)); };
      w.jm._writer = () => Object.assign(Object.create(W), { durable: (f, o = {}) => (!held.length && path.basename(f) === 'stop.json' ? (held.push(o), false) : W.durable(f, o)) });
      L.stands(w); await w.ready();
      w.jm.vaultRevoked(w.job.id, 'stopped: its vault value was taken back');
      const rec = w.run._stopIntent, o = out[road] = { told, atPress: told.length, bound: held.map((h) => h.timeoutMs).join(), waiting: rec.waiters.length };
      if (road === 'removed') { w.jm.rm(w.job, { stop: true }); o.removed = !w.jm.jobs.has(w.job.id); }
      if (road === 'over') w.jm.shutdown();
      if (road !== 'went') L.unread(w);
      held[0].answer(false); await sleep(5);
      o.left = rec.waiters.length; o.sent = w.signals().length;
      if (road !== 'late' && road !== 'removed') continue;
      await w.jm._sweep(); await w.jm._sweep(); L.stands(w);
      await w.passes(() => w.signals().length > 0, 1500); await w.jm._sweep();
      o.first = w.signals()[0] || null; o.kept = w.jm._removedStops ? w.jm._removedStops.size : 0;
    }
    return out;
  } finally { L.end(); }
}
/** the other roads that read the same three answers on Linux, each over a stat that cannot be read, then over what it says when it reads: the
 *  look after a failed start (its wrapper runs) · a schedule's fire beside its last run · the archive · the collection (their runs long ended,
 *  the wrapper's number not judged; then proven gone) */
async function roadsScene(JM, tag) {
  const L = linux(JM, tag), out = {}, FAR = Date.now() + 400 * 86400e3;
  try {
    const w = await L.make('late', { kind: 'task', job: { state: 'failed' }, run: { startFailed: 'its start was not confirmed (made up)', endedAt: Date.now() }, deps: { lateLookMs: 1 } });
    L.unread(w); w.jm._lateLook(w.job, w.run); await sleep(5);
    await w.jm._lateSweep(); out.late = { kept: w.jm._lateStarts.size, sent: w.signals().length };
    L.stands(w); await w.jm._lateSweep(); Object.assign(out.late, { first: w.signals()[0] || null, over: !w.jm._lateStarts.size });
    const c = await L.make('fire', { kind: 'task' }), cron = { id: 'jb-stcron', kind: 'cron', name: 'made up cron', state: 'up', desiredUp: true, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['true'] } } }, owner: {}, access: { view: 'all', control: 'all' }, runs: [], createdAt: 1, nextFireAt: Date.now() };
    c.job.cronParent = cron.id; c.jm.jobs.set(cron.id, cron); let started = 0; c.jm._spawn = () => { started++; };
    L.unread(c); await c.ready(); c.jm._fireCron(cron, 'cron');
    out.fire = { started, said: c.jm.events.filter((e) => e.jobId === cron.id && /a fire skipped: its run jb-\S+'s process could not be judged \(its entry in this machine's process table could not be read\)/.test(e.what)).length };
    const a = await L.make('archive', { kind: 'task', job: { state: 'done' } }), k = await L.make('collect', { kind: 'task', job: { state: 'done' } });
    for (const y of [a, k]) { Object.assign(y.run, { endedAt: Date.now() - 1000, exit: 0 }); L.unread(y); }
    // (made in one turn: before the engine's first turn is over nobody can wait for the archive, and its first read then runs beside the records' — whichever was home first decided whether the sweep was refused, r18373)
    const sweepA = async () => { for (let i = 0; i < 1000 && !a.jm._turned; i++) await new Promise((r) => setImmediate(r)); for (const q of [a.jm.archiveRead(), a.jm.archiveReady({ now: FAR })]) if (q) await q; const m = a.jm.archiveSweep({ now: FAR }); return m.failed || (m.handed || m.archived).length; };
    out.archive = { unread: await sweepA() }; await k.jm._gc({ now: FAR }); out.gc = { unread: k.jm.jobs.has(k.job.id) };
    L.gone(a); L.gone(k); out.archive.gone = await sweepA(); await k.jm._gc({ now: FAR }); out.gc.gone = k.jm.jobs.has(k.job.id);
    return out;
  } finally { L.end(); }
}
PI.setProcRoot(NOWHERE);
process.env.VIBESPACE_JOBS_GRACE_MS = '20';   // the until-marker's grace

// ════════ §2, §3 the real wrapper ════════
const REAL_PROC = { procRoot: '/proc' };   // this suite's own seam points nowhere: the wrapper's legs name the machine's
const startOf = (pid) => Number(PI.starttimeOf(pid, REAL_PROC)) || 0;
/** the job's wrapper started by this suite; its job hears SIGTERM and ends. `heard`: only once its wrapper's log says that the wrapper heard it too —
 *  the group's signal ends a job that waits for nothing, and a wrapper with no processor may write that end before it reads its own signal (red at
 *  load 84, 12-24): a scene about a stop that was HEARD is formed by that, never by who came first */
async function wrapperRun(tag, text, { memory, bin = null, heard = false } = {}) {
  const dir = path.join(D, 'w-' + tag), ctl = path.join(dir, 'job-logs', 'jb-w', '1700000000000'), up = path.join(dir, 'up');
  fs.mkdirSync(ctl, { recursive: true, mode: 0o700 });
  const wrapper = path.join(dir, 'job-wrapper.js'), spec = path.join(ctl, 'spec.1.json'), PATH = (bin ? bin + ':' : '') + (process.env.PATH || '/usr/bin:/bin');
  fs.writeFileSync(wrapper, text);
  fs.writeFileSync(spec, JSON.stringify({ argv: ['sh', '-c', `trap '${heard ? `until grep -q "job-wrapper. stop: SIGTERM" "${path.join(ctl, 'current.log')}"; do sleep 0.02; done; ` : ''}exit 0' TERM; echo up > '${up}'; while :; do sleep 0.02; done`], env: { PATH }, cwd: dir, kind: 'task', logCapBytes: 1 << 20, memory }), { mode: 0o600 });
  const w = spawn(process.execPath, [wrapper, ctl, spec, '--proto=3'], { detached: true, stdio: 'ignore', env: { PATH, HOME: D, LANG: 'C' } });
  held.push(w);
  const read = (n) => { try { return JSON.parse(fs.readFileSync(path.join(ctl, n), 'utf8')); } catch { return null; } };
  const intent = (sender, x = {}) => { const st = read('pid.json') || {}, f = path.join(ctl, 'stop.json'); fs.writeFileSync(f + '.tmp', JSON.stringify({ sig: 'SIGTERM', at: Date.now(), id: `1700000000000-${Date.now()}-1`, run: path.basename(ctl), wrapper: [w.pid, Number(st.starttime) || 0], sender, ...x })); fs.renameSync(f + '.tmp', f); };
  return { w, dir, ctl, read, intent, isUp: () => fs.existsSync(up), log: () => { try { return fs.readFileSync(path.join(ctl, 'current.log'), 'utf8'); } catch { return ''; } } };
}
// a wrapper that says whether its end LOOKED for a late intent at all (a mark, never a time), its look `ms` long
const LOOK = '  const until = Math.min(Date.now() + INTENT_LATE_MS,';
const looking = (text, ms) => anchored(anchored(text, 'const INTENT_LATE_MS = 3000;', `const INTENT_LATE_MS = ${ms};`, 'the late intent\'s wait'), LOOK, `  try { fs.writeFileSync(path.join(ctlDir, 'late-looked'), ''); } catch { }\n${LOOK}`, 'the late intent\'s look says itself');
/** P1: the engine of a machine with no process table — its intent on disk names its sender with no start ([pid, 0]) */
async function unreadSenderScene(text, tag, { lateIntent = false } = {}) {
  const s = await wrapperRun(tag, looking(text, lateIntent ? 15000 : 300), { memory: { mb: 0, rungs: [], stopMs: 10000 }, heard: true });
  const out = { up: await until(() => s.isUp() && !!s.read('pid.json'), 15000) };
  if (!lateIntent) s.intent([process.pid, 0]);
  endChild(s.w, 'SIGTERM', { group: true });
  if (lateIntent) { await until(() => !!s.read('exit.json'), 8000); s.intent([process.pid, 0]); }   // it lands after the end record
  await until(() => hasEnded(s.w), 15000);
  const ex = s.read('exit.json');
  out.record = !!ex; out.by = ex && ex.stopBy; out.code = ex && ex.code;
  out.ended = hasEnded(s.w); out.looked = fs.existsSync(path.join(s.ctl, 'late-looked'));
  out.saidUnread = /the intent's sender could not be read/.test(s.log());
  endChild(s.w, 'SIGKILL', { group: true });
  return out;
}
/** P3: the engine's stop reaches the wrapper's group while the wrapper still asks this machine for a rung (a stand-in `systemctl` that
 *  marks its ask and answers when the scene lets it): the job's main is born after that signal */
async function bornAfterScene(text, tag) {
  const bin = path.join(D, 'bin-' + tag), mark = path.join(bin, 'asked'), go = path.join(bin, 'go'), GRACE = 1500;
  fs.mkdirSync(bin, { recursive: true });
  fs.writeFileSync(path.join(bin, 'systemd-run'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  fs.writeFileSync(path.join(bin, 'systemctl'), `#!/bin/sh\ntrap '' TERM\n: > '${mark}'\ni=0; while [ ! -e '${go}' ] && [ $i -lt 100 ]; do i=$((i+1)); sleep 0.02; done\nexit 1\n`, { mode: 0o755 });
  const s = await wrapperRun(tag, text, { memory: { mb: 64, rungs: ['cgroup'], stopMs: GRACE }, bin });
  const out = { asked: await until(() => fs.existsSync(mark) && !!s.read('pid.json'), 15000) };
  s.intent([process.pid, startOf(process.pid)]);
  out.signalled = endChild(s.w, 'SIGTERM', { group: true }).ok; out.unborn = !s.isUp();
  await sleep(30);   // the signal is the wrapper's before its ask is answered
  fs.writeFileSync(go, '');
  await until(() => hasEnded(s.w), GRACE + 6000);
  const ex = s.read('exit.json');
  out.record = !!ex; out.by = ex && ex.stopBy; out.forced = (ex && ex.forced) || ''; out.told = /its main process was only just started — the wrapper signals it/.test(s.log());
  endChild(s.w, 'SIGKILL', { group: true });
  return out;
}

const WRAP_WAITS = anchored(WRAP, "  if (stopWhy === 'sender unread') return false;\n", '', 'the release: the wait for an intent already read');
const WRAP_DEAF = anchored(WRAP, 'const bornNow = !!main && by === \'engine\' && justBorn === child;', 'const bornNow = false;', 'the release: a main born after the signal counts as told');
const wrapperLegs = Promise.all([unreadSenderScene(WRAP, 'unread'), unreadSenderScene(WRAP, 'late', { lateIntent: true }), bornAfterScene(WRAP, 'born'), unreadSenderScene(WRAP_WAITS, 'unreadred'), bornAfterScene(WRAP_DEAF, 'bornred')]);
wrapperLegs.catch(() => { });

console.log('§1 主开发 r15427 P2 — a stop\'s soft signal that did not go: no clock, no hard step, owed by name');
const P = await pressScene(REAL, 'press');
ok(P.silentAtSignal && P.tried && P.sentAtFirst === 0, 'P2 THE SCENE: the machine\'s process list answered at the press and not at the signal — no SIGTERM went', P);
ok(noClock(P), 'P2 A SIGNAL THAT DID NOT GO STARTS NO CLOCK: no stop time stands, no kill step is armed, however many passes go by', P);
ok(P.waits === 'signal' && OWED.test(P.words) && /press Stop again/.test(P.words) && /a forced stop reads that same list/.test(P.words) && /A VibeSpace restart before then forgets this stop/.test(P.words) && P.signalled === false, 'P2 THE REPLY says it: no stop signal has been sent, why, and what a person can do', P);
ok(saidOnce(P, 'stop'), 'P2 THE ROW says it for as long as it stands, with its tries counted — the journal once', P);
ok(P.again.waits === 'signal' && !P.again.already && !P.again.error && OWED.test(P.again.words), 'P2 A SECOND PRESS over a list still silent is answered the same, never «already stopping»', P.again);
ok(P.start.kept && OWED.test(P.start.words), 'P2 A START pressed meanwhile is remembered, and its answer names the owed stop — never «still stopping (n s left)»', P.start);
ok(thenSent(P), 'P2 THE LIST ANSWERS AGAIN: the soft signal goes first, its clock begins there, and only a grace later the hard step — which then says a true word', P);

const L = await limitScene(REAL, 'limit');
ok(noClock(L) && !L.timedOut, 'P2 A TIME LIMIT whose signal did not go: no clock, no hard step, and the task is not yet «timed out»', L);
ok(saidOnce(L, 'limit') && L.ownWord === 1, 'P2 …and it says, once and as its own word, that the time limit could not be enforced; the row keeps it', L);
ok(thenSent(L) && L.timedOutAtLanding, 'P2 …then the limit\'s own signal, its clock, and the hard step after it', L);
const LD = await limitDoorScene(REAL, 'limitdoor');
ok(noClock(LD) && !!LD.row && LD.row.cause === 'limit' && !!LD.after.row && LD.after.row.tries > LD.row.tries, 'P2 A TIME LIMIT met by a list silent from the start: owed by name on the row, never only a line in the log', LD);
ok(thenSent(LD), 'P2 …then enforced when the list answers', LD);
const U = await untilScene(REAL, 'until');
ok(noClock(U) && saidOnce(U, 'until'), 'P2 AN UNTIL-MARKER\'s completing signal that did not go: no clock, no hard step, owed by name', U);
ok(thenSent(U), 'P2 …then sent when the list answers', U);
const E = await refusedScene(REAL, 'refused');
ok(E.waits === 'signal' && E.sent === 0 && !E.clock && !!E.row && E.row.why === 'refused' && E.first === 'SIGTERM', 'P2 A SIGNAL THE MACHINE REFUSED is one not sent: owed with that reason, sent when it can be', E);
const G = await goneScene(REAL, 'gone');
ok(!G.waits && G.row === null && G.sent === 0 && G.ended, 'P2 A PROCESS PROVEN GONE at the signal owes nothing: the next pass judges its end, as before', G);
const F = await forceScene(REAL, 'force');
ok(!F.error && F.signals.join() === 'SIGKILL', 'P2 A FORCED STOP over an owed one goes at once when the list answers: the way out stays', F);
const X = await removedScene(REAL, 'removed');
ok(!X.error && X.removed && X.said === 1 && X.silent === 0 && X.signals[0] === 'SIGTERM', 'P2 A JOB REMOVED WITH ITS STOP whose signal did not go: said, and the pass goes on trying with no row left — its signal goes when the list answers', X);
ok(/VibeSpace goes on trying by itself/.test(X.words) && /no row left to press/.test(X.words) && !/press Stop/.test(X.words), 'r15508 (e) …in words of its own: VibeSpace goes on by itself, and nobody is told to press a row that is gone', X.words);
const FU = await forceUnsentScene(REAL, 'forceunsent');
ok(FU.during === null && FU.waits === 'signal' && FU.sent === 0 && !!FU.row && FU.row.cause === 'force' && /^the forced stop is owed: no kill signal has been sent/.test(FU.words) && !!FU.again && FU.again.tries > FU.row.tries && FU.signals.join() === 'SIGKILL' && FU.rowGone, 'P2 A FORCED STOP whose kill did not go is owed by name too, never answered as stopped, and not before its act has ended; the pass forces it when the list answers', FU);
const FA = await forceAfterScene(REAL, 'forceafter');
ok(FA.soft === 'SIGTERM' && FA.clock && FA.sent === 'SIGTERM' && FA.waits === 'signal' && !!FA.row && FA.row.cause === 'force' && /no kill signal has been sent/.test(FA.words) && /^SIGTERM(,SIGKILL)+$/.test(FA.signals) && FA.rowGone && FA.landed === 1, 'r15508 (b) A FORCED STOP AFTER A SOFT SIGNAL THAT LANDED, its kill not going: owed by its own words, never answered as stopped; the pass kills when the list answers', FA);
const FC = await forceCountScene(REAL, 'forcecount');
ok(FC.signals === 'SIGKILL' && /^not stopped whole: its owner forced its stop — its process group was killed; 2 processes it could not judge are left running /.test(FC.first) && FC.last === 'stopped by force: its owner forced its stop — its process group was killed', 'B-54fd A FORCED STOP WHOSE LEFT ONES WERE ENDED LATE: while they are asked about again the run\'s words say two left running; counted anew, none left, they say «stopped by force»', FC);
const SF = await scopeForceScene(REAL, 'scopeforce');
ok(!!SF.soft && SF.soft.why === 'refused' && SF.waits === 'signal' && !!SF.row && SF.row.cause === 'force' && SF.row.why === 'refused' && /no kill signal has been sent/.test(SF.words), 'r15508 (b) …the same where the kill is its scope\'s and this machine refuses it: the reply waits for that answer', SF);
ok(SF.over && SF.landed === 1 && SF.left === 0 && SF.after === null, 'r15508 (i) THE SCOPE\'S KILL LANDS while a stop is owed: nothing is owed any more, said once', SF);
const SQ = await scopeSilentScene(REAL, 'scopesilent');
ok(!SQ.waits && !!SQ.kill && SQ.kill.pending === true && /its kill is still being judged .* it goes on/.test(SQ.kill.words) && SQ.row === null, 'r15520 (a) ITS SCOPE\'S KILL UNANSWERED at the reply\'s bound: the reply says that it is still being judged, never that the job is stopped', SQ);
const SO = await scopeOldScene(REAL, 'scopeold');
ok(SO.waits === 'signal' && SO.sent === 0 && !!SO.row && SO.row.cause === 'force' && SO.row.why === 'nokill' && /no kill signal has been sent .* in one step \(an older system\)/.test(SO.words) && /^SIGKILL(,SIGKILL)*$/.test(SO.signals) && SO.rowGone && SO.landed === 1, 'r15520 (c) A SCOPE THIS MACHINE CANNOT KILL WHOLE (an older kernel): owed by that reason, until the wedge step kills its wrapper', SO);
ok(/ — its scope could not be killed whole: its wrapper was killed \(still there /.test(SO.end), '…and a run ended that way never says that its scope was killed', SO.end);
const SS = await scopeSoftScene(REAL, 'scopesoft');
ok(!!SS.soft && SS.soft.cause === 'stop' && SS.soft.why === 'refused' && SS.row === null && SS.landed === 1, 'r15520 (f) A SCOPE\'S KILL LANDING ON A SOFT STOP STILL OWED pays it, said once in that stop\'s name', SS);
const WY = await whyScene(REAL, 'why');
ok(WY.waits === 'signal' && WY.sent === 0 && !!WY.row && WY.row.why === 'list' && WY.first === 'SIGTERM', 'r15508 (c) THE REASON IS THE TRY\'S OWN: a read that failed at the signal is said as that, though the next one answers — never «this machine refused»', WY);
const NN = await noneScene(REAL, 'none');
ok(NN.first === 'SIGTERM' && NN.gone && !NN.none && NN.row === null, 'r15508 (d) A RUN WHOSE SIGNAL WENT is never marked as one that none could be sent to', NN);
const TL = await tellScene(REAL, 'telllimit', 'limit'), TS = await tellScene(REAL, 'tellstop', 'stop');
ok(!!TL.row && TL.row.tries > 4 && TL.told.length === 1 && /^it still runs \d+ minutes? after its time limit: its time limit passed and could not be enforced: no stop signal has been sent/.test(TL.told[0]) && TL.said === 1, 'r15508 (f) A TIME LIMIT OWED PAST THE HOUR (a bound of nought here): its owner conversation is told once', TL);
ok(!!TS.row && TS.told.length === 0, 'r15508 (f) …a person\'s own stop owed as long tells nobody else: its row and its reply said it', TS);
const RT = await restScene(REAL, 'rest', 'stop'), RL = await restScene(REAL, 'restlimit', 'limit');
ok(RT.asked === 12 && !!RT.row && RT.row.tries === 12 && RT.rested === 13 && RT.pressed === 14 && RT.waits === 'signal' && RT.first === 'SIGTERM', 'r15508 (g) A SIGNAL THE MACHINE REFUSES is asked for at the first twelve looks, then once a minute; a person\'s press asks at once', RT);
ok(RL.asked === 12 && !!RL.row && RL.row.cause === 'limit' && !RL.timedOut && RL.rested === 13 && RL.first === 'SIGTERM', 'r15508 (g) …a time limit the same: still owed on the row, not «timed out», enforced when the machine lets it', RL);
const GD = await guardScene(REAL, 'guard');
ok(!GD.threw && GD.ended && GD.said === 1, 'r15508 (h) A THROW in the step for removed jobs\' stops is said, by its code, and never ends the pass: the next job\'s end is judged', GD);
const UD = await untilSilentScene(REAL, 'untildoor', 'door'), UE = await untilSilentScene(REAL, 'untilend', 'end');
ok(!UD.hit && !!UD.row && UD.row.cause === 'until' && UD.row.why === 'list' && UD.sent === 0 && !UD.clock && !!UD.later.row && UD.later.sent === 0 && UD.first === 'SIGTERM' && UD.rowGone, 'r15508 (i) AN UNTIL-MARKER met by a silent list at its door: owed by name, no grace begun; completed when the list answers', UD);
ok(UE.hit && !!UE.row && UE.row.cause === 'until' && UE.sent === 0 && !UE.clock && !!UE.later.row && UE.later.sent === 0 && !UE.later.clock && UE.first === 'SIGTERM' && UE.rowGone, 'r15508 (i) …and at its grace\'s end the same: no clock, no hard step, its signal sent when the list answers', UE);
const RR = await recordScene(REAL, 'record');
ok(!!RR.row && RR.row.cause === 'limit' && RR.row.why === 'record' && !RR.clock && !RR.timedOut && RR.sent === 0 && RR.first === 'SIGTERM' && RR.rowGone, 'r15508 (i) A PROCESS RECORD NOT READ is the reason said, and the limit is enforced once it reads', RR);
const EA = await earlyScene(REAL, 'early');
ok(EA.ok && !EA.waits && EA.atPress === null && !!EA.row && EA.row.cause === 'stop' && EA.sent === 0 && EA.first === 'SIGTERM', 'P2 A STOP TAKEN BEFORE THE RUN\'S RECORD STOOD, that record met by a silent list: owed on the row, sent when the list answers', EA);
const S = await statScene(REAL, 'stat');
ok(S.scoped && S.sent === 0 && !S.clock && S.steps.length === 0 && S.killed === '', 'P2 LINUX, a process whose stat could not be read at the press: its scope is not killed a grace later under «it did not end on SIGTERM»', S);
ok(S.waits === 'signal' && !!S.row && S.row.why === 'unread' && S.first === 'SIGTERM', 'P2 …the stop is owed with that reason, and sent when it reads', S);
ok(!!S.limit.row && S.limit.row.cause === 'limit' && !S.limit.clock && !S.limit.timedOut && S.limit.steps === 0 && S.limit.killed === '', 'P2 …a time limit over such a stat the same: no clock, no hard step on its scope, not «timed out»', S.limit);
ok(!S.judged.ended && S.judged.said === 1 && !!S.judged.row, 'P2 …and a pass over that stat KEEPS the run, said: not read is never «gone» (nothing is started beside it)', S.judged);
ok(S.restart.kept && OWED.test(S.restart.words) && /starts again when the stop ends/.test(S.restart.words), 'P2 …a restart names what is owed and is remembered', S.restart);
ok(OWED.test(S.rm.error) && S.rm.kept && !S.rm.stopped, 'P2 …a removal with its stop is refused by name while that stop is owed: the record is kept', S.rm);
ok(!S.gone.waits && S.gone.row === null && /^stopped by force: no stop signal could be sent to its wrapper — its scope was killed$/.test(S.gone.words), 'P2 …where the wrapper is PROVEN gone its scope is still killed a grace later, and the end says that no stop signal was sent', S.gone);
const BT = await bootScene(REAL, 'bootstat');
ok(BT.boot.aside && BT.boot.said === 1 && BT.boot.still && !BT.boot.ended && BT.boot.sentUnread === 0, 'M1 LINUX, a run whose stat cannot be read at the boot\'s door: set aside, said, neither judged nor signalled', BT.boot);
ok(BT.boot.lifted && BT.boot.adopted === 1 && BT.boot.first === 'SIGTERM', 'M1 …THE NEXT PASS LIFTS IT when the stat reads: adopted, and its time limit is in force again', BT.boot);
ok(BT.held.aside && BT.held.lifted && BT.held.first === 'SIGTERM', 'M1 …the same where its held process record was lifted over such a stat', BT.held);
ok(BT.lost.aside && BT.lost.lifted && BT.lost.ended, 'M1 …and one whose process is proven gone when it reads is ended by that pass, never kept for the whole hub life', BT.lost);
const ON = await onceScene(REAL, 'once');
ok(ON.pass.failed && !ON.pass.ended && ON.pass.said === 1, 'M2 ONE READ, ONE VERDICT: a stat that fails at the pass\'s read and answers the moment after is «not known» — the run is kept', ON.pass);
const ENTRY = /could not be judged just now \(its entry in this machine's process table could not be read\)/;   // r15520 (e): the one entry, never «this machine's process list»
ok(ON.rm.failed && ON.rm.kept && ENTRY.test(ON.rm.error) && ON.rmUnread.kept && ENTRY.test(ON.rmUnread.error) && ON.rmUnread.sent === 0, 'M2 …a removal with no stop over such a read, or over a stat that stays unread, is refused by name: a living job\'s record is never dropped', { rm: ON.rm, unread: ON.rmUnread });
const RD = await roadsScene(REAL, 'roads');
ok(RD.late.kept === 1 && RD.late.sent === 0 && RD.late.first === 'SIGTERM' && RD.late.over, 'r15508 (i) LINUX, THE LOOK AFTER A FAILED START over a stat not read stays; the wrapper it finds is stopped when it reads', RD.late);
ok(RD.fire.started === 0 && RD.fire.said === 1, 'r15508 (i) …A SCHEDULE\'S FIRE over its last run\'s unread stat is skipped, said: never a second run beside it', RD.fire);
ok(RD.archive.unread === 0 && RD.archive.gone === 1 && RD.gc.unread && !RD.gc.gone, 'r15508 (i) …THE ARCHIVE and THE COLLECTION keep a record whose process could not be judged, and take it once it is proven gone', { archive: RD.archive, gc: RD.gc });
const TB = await takenBackScene(REAL, 'taken'), STOPPED = /^stopped: its vault value was taken back$/, STILL = /^it still runs: no stop signal has been sent \(its process could not be read just now\); VibeSpace tries again by itself /;
ok(TB.late.atPress === 1 && STOPPED.test(TB.late.told[0]) && TB.late.told.length === 2 && STILL.test(TB.late.told[1]) && TB.late.sent === 0 && TB.late.first === 'SIGTERM', 'r15578 LINUX, A VAULT VALUE TAKEN BACK whose stop\'s signal did not go at its landing: «stopped» said at the press is put right once, the fact first, and the signal goes when the process reads', TB.late);
ok(TB.went.told.length === 1 && STOPPED.test(TB.went.told[0]) && TB.went.sent === 1, 'r15578 …where the signal went nothing more is said', TB.went);
ok(Object.values(TB).every((o) => o.bound === '4321' && o.waiting === 1 && o.left === 0), 'r15578 …the second word waits inside the intent\'s own bound, on that one landing, and nobody waits after it', TB);
ok(TB.removed.removed && TB.removed.told.length === 2 && STILL.test(TB.removed.told[1]) && TB.removed.first === 'SIGTERM' && TB.removed.kept === 0, 'r15578 …the job REMOVED meanwhile: its owner still hears that it runs (no row is left to say it), its signal goes when it can, and nothing of it is kept after', TB.removed);
ok(TB.over.told.length === 1 && TB.over.sent === 0, 'r15578 …the engine STOPPED meanwhile: nothing more is said', TB.over);
const SK = await scopeAnswerScene(REAL, 'scopekill');
ok(SK.writes === 2 && SK.words === 'stopped by force: it did not end on SIGTERM in 0.1 s — its scope was killed', 'THE SCOPE KILL\'S ANSWER IS TAKEN: a refused one is written again at the next tick, a landed one once, and the run\'s end says it', SK);

console.log('§1 RED — each law taken out, in a copy');
const RP = await pressScene(without([["      if (!went && this._termOwe(job, run)) { for (const w of rec.waiters.splice(0)) { try { w(); } catch { } } return; }\n", '', 'the release: a clock for a signal that did not go']], 'red-clock'), 'redclock');
ok(RP.clock && !RP.waits && RP.blind > 0, 'RED (the release\'s landing): the clock stands with no signal sent, the reply says nothing, and the hard step comes with no soft one before it — the laws above bite', RP);
const RW = without([
  ["    if (!o.said.has(o.cause)) {", "    if (true) {", 'said at every try'],
  ["if (!force && job._stopRequested && this._termOwes(r0) && this._runLive(job, r0) && this._hubIsMain(job, r0, { act: true, press: true }) === 'unread') {", "if (false) {", 'a second press refused'],
  ["    if (run0 && run0._termOwed && this._runLive(job, run0)) {", "    if (false) {", 'a start not remembered'],
  ["    if (job._killAct && job._killAct.run === run && !job._killAct.done) return false;", "    ;", 'an act in flight taken for one that did not go'],
], 'red-words');
const RQ = await pressScene(RW, 'redwords'), RG = await forceUnsentScene(RW, 'redflight');
ok(RQ.after.said > 1 && !!RQ.again.error && !RQ.start.kept, 'RED (said at every try · a second press refused · a start not remembered, one copy): the journal hears it each pass, the press meets a refusal, the start is «already running» — the laws above bite', { said: RQ.after.said, again: RQ.again, start: RQ.start });
ok(!!RG.during, 'RED (an act in flight taken for one that did not go, the same copy): the row says «no stop signal has been sent» while the kill is still being judged — the law above bites', RG);
const RO = without([
  ["    if (this.jobs.get(job.id) !== job) { o.removed = true; (this._removedStops || (this._removedStops = new Map())).set(job, run); }", "    ;", 'a removed job forgotten'],
  [" else if (job._stopForce) this._termOwe(job, run);", '', 'a forced stop unsaid'],
  ["(run._termOwed || (job._stopRequested && !job._termAt))) this._termOwe(", "run._termOwed) this._termOwe(", 'an early stop unsaid'],
  ["    })).then((r) => { rec.r = r;", "    })); ((r) => { rec.r = r;", 'the scope kill\'s answer heard by nobody'],
  ["if (waits && !this._unreadStopped) say(true);", "if (waits) say(true);", 'a stopped engine still speaks'],
], 'red-roads');
const RX = await removedScene(RO, 'redremoved'), RF = await forceUnsentScene(RO, 'redforce'), RE = await earlyScene(RO, 'redearly'), RK = await scopeAnswerScene(RO, 'redscope'), RV = await takenBackScene(RO, 'redover', ['over']);
ok(RV.over.told.length === 2, 'RED (a stopped engine still speaks, the same copy): the owner is told by an engine that ended — the law above bites', RV.over);
ok(RX.removed && RX.signals.length === 0, 'RED (a removed job forgotten): its stop is never sent and the process runs on, tracked nowhere — the law above bites', RX);
ok(!RF.waits && RF.sent === 0, 'RED (a forced stop unsaid): nothing was sent and the reply reads as stopped — the law above bites', RF);
ok(RE.row === null, 'RED (an early stop unsaid): the row says nothing of a stop nobody can send — the law above bites', RE);
ok(RK.writes === 1 && RK.words === '', 'RED (the scope kill\'s answer heard by nobody — the release, where it stood in a remark): a refused kill is never written again and the end says nothing — the law above bites', RK);
const RS = await statScene(without([
  ["    if (this._termOwes(run)) return;\n    job._termAt = job._termAt || now();", "    job._termAt = job._termAt || now();", 'a limit\'s clock with no signal'],
  ["    if (alive && stop && this._termOwes(lastRun)) return this._rmWaits(", "    if (false) return this._rmWaits(", 'a record dropped over an owed stop'],
  ["    if (why && run && run._termNone) run._killWhy = why = 'no stop signal could be sent to its wrapper';", '', 'the hard step\'s old words'],
], 'red-stat'), 'redstat');
ok(RS.limit.steps > 0 && RS.limit.killed !== '' && !RS.rm.kept && /it did not end on SIGTERM/.test(RS.gone.words), 'RED (a limit\'s clock · a record dropped · the old words, one copy): the limit\'s scope is killed though no signal went, the removal drops a running job\'s record, and the end claims a SIGTERM — the laws above bite', { limit: RS.limit, rm: RS.rm, gone: RS.gone });
const VERDICT = "{ const v = this._verifyAlive(stamp); if (v === null && run) run._unknownWhy = 'stat'; return v === null ? null : !!v; }", ACT_VERDICT = '{ const v = this._verifyAlive(stamp); return v === null ? null : !!v; }';
const JR = without([[VERDICT, 'return this._verifyAlive(stamp) === true;', 'a stat not read taken for gone'], ["_liftSetAside(L) {\n    if (!this._setAside", "_liftSetAside(L) {\n    if (!L || !L.rows || !this._setAside", 'a set-aside run lifted by a listing alone']], 'red-judge');
const RJ = await statScene(JR, 'redjudge', { wait: false }), RO2 = await roadsScene(JR, 'redroads2');
ok(RJ.judged.ended, 'RED (the release\'s judge): one stat not read and the pass ends a run that lives — the law above bites', RJ.judged);
ok(RO2.late.kept === 0 && RO2.fire.started === 1 && RO2.archive.unread === 1 && !RO2.gc.unread, 'RED (the same copy): the look after a failed start is dropped, the schedule starts a second run, the archive and the collection take the record — the laws above bite', RO2);
const TWICE = "{ if (this._verifyAlive(stamp)) return true; if (PI.judge(stamp).verdict !== 'unknown') return false; ";
const J2 = without([[VERDICT, TWICE + "if (run) run._unknownWhy = 'stat'; return null; }", 'a second read decides (the pass)'], [ACT_VERDICT, TWICE + 'return null; }', 'a second read decides (an act)'],
  ["_liftSetAside(L) {\n    if (!this._setAside", "_liftSetAside(L) {\n    if (!L || !L.rows || !this._setAside", 'a set-aside run lifted by a listing alone'],
  ["_unjudgedWhy() { return this._listingRoad() ?", "_unjudgedWhy() { return true ?", 'the list blamed on Linux']], 'red-second');
const R2 = await onceScene(J2, 'redonce'), RB = await bootScene(J2, 'redboot', { ms: 150 });
ok(R2.pass.failed && R2.pass.ended && R2.rm.failed && !R2.rm.kept && R2.rmUnread.kept, 'RED (the tip round 464 read: a second read that answers is taken for «gone»): the pass ends a run that lives and the removal drops its record — the laws above bite', R2);
ok(/this machine's process list did not answer for it/.test(R2.rmUnread.error), 'RED ((e), the same copy): the removal blames a list no Linux machine was asked for — the law above bites', R2.rmUnread);
ok(RB.boot.aside && !RB.boot.lifted && RB.boot.first === null && RB.held.aside && !RB.held.lifted && RB.lost.aside && !RB.lost.ended, 'RED (that tip: only a listing lifts a set-aside run, the same copy): on Linux nothing ever does — no judge, no time limit, no end — the laws above bite', RB);
const J3 = without([
  ["    const kill = !!job._stopForce;", "    const kill = false;", 'a forced stop owes nothing after a soft signal'],
  ["      const t = run._tryWhy;", "      const t = null;", 'the reason by a later read'],
  ["        why = hm === 'unread' ? this._doorWhy(run) :", "        why = st && this._actLive(st) === true ? 'refused' : hm === 'unread' ? this._doorWhy(run) :", 'a read that answers later taken for a refusal'],
  [" && run._tryWhy === 'gone' && !run._termSent) run._termNone = true;", ") run._termNone = true;", 'none sent, marked over one that went'],
  ["    if (o.cause === 'limit' && !o.told && ", "    if (o.cause === 'limit' && ", 'told at every pass'],
  ["    if (!o || o.why !== 'refused' ||", "    if (true ||", 'no rest between the tries'],
  ["const q = this.vaultStopWaits(job.id, { any: true });", "const q = null;", 'the take-back never put right'],
  ["} else if (counted && (o.tries", "} else if ((o.tries", 'a pass\'s second door tells the page again'],
  ["    try { this._removedStopsAgain(L); } catch (err) { this.d.log(`[jobs] the owed stops of removed jobs could not be tried (${(err && (err.code || err.name)) || 'an error'})`); }", "    this._removedStopsAgain(L);", 'the step with no guard'],
], 'red-smalls');
const S1 = await forceAfterScene(J3, 'redforceafter'), S2 = await whyScene(J3, 'redwhy'), S3 = await noneScene(J3, 'rednone'), S4 = await tellScene(J3, 'redtell', 'limit'), S5 = await restScene(J3, 'redrest', 'stop'), S6 = await guardScene(J3, 'redguard'), S7 = await limitScene(J3, 'redcasts'), S8 = await takenBackScene(J3, 'redtaken', ['late']);
ok(S8.late.told.length === 1 && S8.late.sent === 0, 'RED (the take-back never put right, the same copy): the owner heard «stopped» of a job that runs on, and nothing else — the law above bites', S8.late);
ok(S1.soft === 'SIGTERM' && !S1.waits && S1.row === null, 'RED ((b), one copy of nine laws taken out): the forced kill did not go and the reply reads as stopped — the law above bites', S1);
ok(!!S2.row && S2.row.why === 'refused' && S3.none && S4.told.length > 1 && S5.asked > 12, 'RED ((c), (d), (f), (g), the same copy): a refusal nobody made · «none could be sent» over one that went · told at every pass · asked for at every pass — the laws above bite', { why: S2.row, none: S3.none, told: S4.told.length, asked: S5.asked });
ok(S7.after.row.tries === S7.row.tries + 6 && S7.after.casts > 4, 'RED (a limit is met at two doors of one pass, the same copy): the page is told twice of one count — the law above bites', S7.after);
ok(!!S6.threw && !S6.ended, 'RED ((h), the same copy): one throw there and the pass ends — the law above bites', S6);
const J5 = without([
  ["if (sk.r === undefined) r.kill = { pending: true, words: 'its kill is still being judged (its scope has not answered yet) — it goes on' }; ", '', 'a kill unanswered at the bound unsaid'],
  [" || r === 'nokill')) this._termOwe(", ")) this._termOwe(", 'a scope that cannot be killed whole unsaid'],
  ["['refused', 'unread', 'nokill'].includes(k.r) ? 'its scope could not", "false ? 'its scope could not", 'the wedge step\'s old words'],
  ["if (r === 'killed' || r === 'hub') this._termWent(job, run, false); else if", "if", 'a debt its scope\'s kill never pays'],
  ["(r.unjudged || o.joined || o.late)", "(r.unjudged || o.joined)", 'a run\'s words never made anew'],
], 'red-scope');
const C1 = await scopeSilentScene(J5, 'redsilent'), C2 = await scopeOldScene(J5, 'redold'), C3 = await scopeSoftScene(J5, 'redsoft'), C4 = await forceCountScene(J5, 'redcount');
ok(/left running/.test(C4.last), 'RED (a run\'s words never made anew, the same copy): it ends saying two processes left running that were ended — the law above bites', C4);
ok(!C1.waits && C1.kill === null && !C2.waits && C2.row === null && / — its scope was killed, then its wrapper/.test(C2.end) && !!C3.row && C3.landed === 0, 'RED (r15520 (a), (c), (f), one copy): both replies read as stopped, the end claims a scope killed, and the debt stands over a scope that is dead — the laws above bite', { silent: C1, old: C2, soft: C3 });
const J4 = without([
  [" this._termOwe(job, run, { why: this._doorWhy(run), cause: 'until', pass: true });", '', 'a marker met at an unread door unsaid'],
  [" this._termOwe(job, run, { why: this._doorWhy(run) }); this._hubMainRefusal(", " this._hubMainRefusal(", 'its grace\'s end unsaid'],
  ["=== 'data' ? 'list' : 'record'; }", "=== 'data' ? 'list' : 'list'; }", 'a record not read said as the list'],
], 'red-doors');
const D1 = await untilSilentScene(J4, 'reddoor', 'door'), D2 = await untilSilentScene(J4, 'redend', 'end'), D3 = await recordScene(J4, 'redrecord');
ok(D1.row === null && D2.hit && D2.row === null && !!D3.row && D3.row.why === 'list', 'RED (a marker at an unread door and at its grace\'s end unsaid · a record not read said as the list, one copy): the row is silent, or names the wrong reason — the laws above bite', { door: D1.row, end: D2.row, record: D3.row });

console.log('§1 the words a person reads — the card, the toast, the agent command');
{
  const CAUSES = ['stop', 'force', 'limit', 'until'], WHYS = ['list', 'unread', 'record', 'refused', 'nokill'], keys = new Set();
  const t = (k, v = {}) => { keys.add(k); return k.replace(/\{(\w+)\}/g, (_, n) => String(v[n])); };
  const note = (cause, why, run = {}) => termOwedNote({ id: 'jb-9', run: { termOwed: { cause, why, tries: 3 }, ...run } }, t);
  const all = CAUSES.flatMap((c) => WHYS.map((y) => note(c, y))), short = ['stop', 'force'].map((cause) => termOwedNote({ id: 'jb-9', run: { termOwed: { cause, why: 'list', tries: 3 } } }, t, true));
  ok(new Set(all).size === 20 && all.every((x, i) => (i >= 5 && i < 10 ? /No kill signal has been sent/ : /No stop signal has been sent/).test(x) && /looks so far: 3/.test(x) && x.includes('vibespace-job stop jb-9 --force')) && /no stop signal has been sent \(looks so far: 3\)$/.test(short[0]) && /no kill signal has been sent \(looks so far: 3\)$/.test(short[1]), 'THE CARD says what is owed (a stop, a forced stop, a time limit, a marker), why, how often it was looked at and the way out; the small card the fact and that number', { all: all.slice(0, 2), short });
  ok(all.every((x) => /in the shell of a VibeSpace conversation: vibespace-job stop/.test(x)) && WHYS.every((y) => /A forced stop reads the same list: where it never answers, end the job by hand/.test(note('stop', y)) === (y === 'list')) && CAUSES.every((c) => /A restart of VibeSpace forgets this stop/.test(note(c, 'list')) === (c === 'stop' || c === 'force')), 'r15508 (e) …where that command works, what a forced stop cannot do where the list never answers, and that a restart forgets a person\'s stop (a limit and a marker are met again after one)', all[0]);
  ok(note('stop', 'list', { endedAt: 1 }) === '' && termOwedNote({ id: 'jb-9', run: {} }, t) === '' && termOwedNote({ id: 'jb-9' }, t) === '', '…and nothing where nothing is owed, or the run has ended');
  const lacks = [...keys].filter((k) => !zh[k] || !ja[k]);
  ok(keys.size === 14 && lacks.length === 0, '…each sentence in Chinese and Japanese too', { keys: keys.size, lacks });
  const PANEL = fs.readFileSync(path.join(ROOT, 'src/lib/jobs-panel.js'), 'utf8'), CLI = fs.readFileSync(path.join(ROOT, 'data/bin/vibespace-job'), 'utf8');
  ok(PANEL.includes('const owedNote = termOwedNote(j, t, compact);') && PANEL.includes('on.textContent = owedNote;') && PANEL.includes('{ const w = stopWaitsWords(r, j.id, t); if (w) showToast(w); }'), 'the panel draws it on the card, and a Stop pressed there says it at once');
  const owed = { cause: 'stop', why: 'list', tries: 3 }, W = (a, compact) => stopWaitsWords(a, 'jb-9', t, compact);
  ok(W({ ok: true, waits: 'signal', owed }) === note('stop', 'list') && W({ ok: true, waits: 'signal', owed }, true) === short[0] && /^The stop waits: its process record/.test(W({ ok: true, waits: 'record' })) && [null, { ok: true }, { error: 'made up', waits: 'signal', owed }, { ok: true, waits: 'a code not known' }].every((a) => W(a) === ''), 'what a press says of a stop that waits: the card\'s own sentence, short over several jobs; a record not read its own; nothing where nothing waits, or the press was refused');
  ok(CLI.includes('if (run.termOwed) console.log(`not stopped: ${run.termOwed.words}`);') && CLI.includes('if (j.run && j.run.termOwed) console.log(`not stopped: ${j.run.termOwed.words}`);') && CLI.includes("if (verb === 'stop') console.log(r.waits ? r.words : r.kill ? `${r.kill.pending ? 'not stopped yet' : 'not stopped whole'}: ${r.kill.words}` : ") && CLI.includes("j.run && j.run.termOwed ? ` · not stopped: no ${j.run.termOwed.cause === 'force' ? 'kill' : 'stop'} signal has been sent (show says why)`"), 'the agent command says it in a poll, in show, in a stop\'s answer and in its list');
}

const [A, B, C, AR, CR] = await wrapperLegs;
console.log('§2 主开发 r15427 P1 — the wrapper\'s end where the intent\'s sender could not be read');
ok(A.up && A.record && A.by === 'signal' && A.saidUnread && A.ended && !A.looked, 'P1 AN INTENT ALREADY READ IS NOT LOOKED FOR AGAIN: its sender could not be read, so the stop is the wrapper\'s own, and the wrapper ends with its job (it stood three seconds more)', A);
ok(B.up && B.record && B.looked && B.by === 'intent-late' && B.ended, 'P1 …and where no intent was on disk at the signal it is still looked for: the engine\'s stop, landed late, is named', B);
ok(AR.up && AR.record && AR.by === 'signal' && AR.saidUnread && AR.looked, 'RED (the release\'s end, a copy): the same end looks for an intent it already took — the law above bites', AR);
console.log('§3 主开发 r15427 P3 — the wrapper told to stop before its job was born');
ok(C.asked && C.signalled && C.unborn && C.record && C.by === 'engine', 'P3 THE SCENE: the engine\'s stop reached the wrapper\'s group while it still asked for a rung, before the main was born', C);
ok(C.record && !C.forced && C.told, 'P3 A MAIN BORN AFTER THE SIGNAL HEARS THE STOP: from the wrapper, said so; it ends on it, never by force a grace later', C);
ok(CR.asked && CR.signalled && CR.unborn && CR.record && !!CR.forced && !CR.told, 'RED (the release: it counts as told by the group\'s signal, a copy): nobody told it and it is killed at the grace — the law above bites', CR);

clearInterval(awake); PI.setProcRoot(null);
for (const r of copiesCensus(MJ.files, MJ.dir, ROOT, { minCopies: 9, label: 'stop-sent ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
