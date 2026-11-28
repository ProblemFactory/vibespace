#!/usr/bin/env node
// test-cron-fire-said — B-8228 (lane bl-jobs; agent feedback fb-08aa56bc8c): A DUE FIRE IS DELIVERED, OR ITS skip IS SAID. A daily
// schedule missed its evening fire on a running hub: no journal line at its minute, no catch-up at the next start, delivered hours
// late. The release had four silent places on the cron road — a fire beside its previous run still alive (a bare return), the held
// slot (a fired slot not on disk holds the next fires: a bare return each tick), the notify dedupe (a bare return), a fire that
// threw (a journal line only, nobody told) — and a skipped slot was never caught up: the skip had already moved its next time.
// THE LAW: a due fire is delivered, or its skip is SAID once a stretch in the journal and to the job's owner (an event, and the
// owner's notice with NO wake: a skipped fire is no result, and resuming an ended conversation for it is a billed turn nobody asked
// for); a slot skipped while the hub runs counts as missed for the next start's catch-up (catchUp once): ONE fire at that start.
// Fast, in-process: the REAL JobManager over a scratch data folder, the suite's own clock (a slot's time has come when the leg sets
// it), stand-ins at the engine's own seams (a start that records itself, a previous run that answers alive, a storage that holds,
// a fire that throws), a second engine over the same folder for the next start. Each silent place has its RED: an anchored copy
// of src/jobs.js that puts the release's line back — the rows each copy turns red are judged exactly.
import './scratch.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { JobManager } = require('../src/jobs.js');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('cron-fire-said');
fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

const G = 'T-cron-said-g';
const CID = 'c0ffee00-0000-4000-8000-0000000082a8';
const OWNER = { conversationId: CID, sessionId: 's-own', sessionCreatedAt: 1, groups: new Set([G]) };
const OWN = { conversation: { id: CID }, sessionId: 's-own', sessionCreatedAt: 1, groupsSnapshot: [G] };
// a slot's time of day as the hub says it (its own zone: the suite runs in both)
const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const HOLD = 'held by the storage (a stand-in)';
const FAULT = 'a stand-in fault';
const TASK = { type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'true'] } } };
let runN = 0;

// THE ENGINE: the real JobManager; its stand-ins are set BEFORE init (init's own first tick fires): a start records itself and
// leaves its run open (no process), and every notice to the owner is recorded (its road is test-jobs-addressed's)
function engine(name, JM, before = null) {
  const dir = path.join(TMP, name); fs.mkdirSync(dir, { recursive: true });
  const E = { dir, journal: [], told: [], starts: [] };
  const jm = new JM({ dataDir: dir, broadcast() { }, log: (...a) => E.journal.push(a.join(' ')), notifyUser: () => ({ ok: true }),
    deliverToConversation: async () => ({ ok: true, lane: 'message', peerName: 'x' }), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: () => true });
  jm._spawn = (job, trigger) => { E.starts.push({ id: job.id, trigger }); job.runs = job.runs || []; job.runs.push({ startedAt: Date.now(), trigger }); job.state = 'up'; };
  jm._notifyOwner = (job, ev) => { E.told.push({ id: job.id, what: ev && ev.what, wake: ev && ev.wake }); };
  if (before) before(jm);
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  E.jm = jm;
  return E;
}
const mkCron = (jm, spec) => { const r = jm.create({ kind: 'cron', cmd: { argv: ['sh', '-c', 'true'] }, owner: OWN, access: { view: 'group', control: 'session' }, schedule: { cron: '0 18 * * *' }, ...spec }, OWNER); if (!r.job) throw new Error('create: ' + JSON.stringify(r)); return jm.jobs.get(r.job.id); };
const diskRow = (dir, id) => { try { const a = JSON.parse(fs.readFileSync(path.join(dir, 'jobs.json'), 'utf8')); return (Array.isArray(a) ? a : []).find((j) => j.id === id) || {}; } catch { return {}; } };
// what one stretch of ticks added for one job: its journal lines, ring events, owner notices, starts
const mark = (E) => ({ j: E.journal.length, e: E.jm.events.length, t: E.told.length, s: E.starts.length });
const since = (E, m, id) => ({
  journal: E.journal.slice(m.j).filter((l) => l.includes(id)),
  events: E.jm.events.slice(m.e).filter((e) => e.jobId === id).map((e) => ({ what: e.what, alarm: !!e.alarm })),
  told: E.told.slice(m.t).filter((t) => t.id === id),
  starts: E.starts.slice(m.s),
});
const due = (job) => { job.nextFireAt = Date.now() - 1000; return job.nextFireAt; };   // THE SUITE'S CLOCK: this slot's time has come

// ── THE SCENES (each runs on the real engine and on every red copy) ──
// ALIVE: slot 1 delivered (its run starts and stays open); slot 2 and 3 while that run is still alive; then THE NEXT START
async function aliveScene(JM, { none = false } = {}) {
  const name = `alive-${++runN}`;
  const E1 = engine(name, JM);
  const cron = mkCron(E1.jm, { name: 'evening digest', ...(none ? { catchUp: 'none' } : {}), action: TASK });
  due(cron); await E1.jm._cronTick();
  const child = [...E1.jm.jobs.values()].find((j) => j.cronParent === cron.id);
  E1.jm._verifyAlive = () => true;   // THE STAND-IN: the previous run answers alive (its identity verified)
  const r = { id: cron.id, child: child ? child.id : null, plantStarts: E1.starts.length };
  let m = mark(E1); r.due = due(cron); await E1.jm._cronTick();
  Object.assign(r, since(E1, m, cron.id));
  r.slot = cron.missedSlot ? { ...cron.missedSlot } : null;
  r.disk = diskRow(E1.dir, cron.id).missedSlot || null;
  m = mark(E1); r.due3 = due(cron); await E1.jm._cronTick();
  const s3 = since(E1, m, cron.id);
  r.again = { journal: s3.journal.length, events: s3.events.length, told: s3.told.length, starts: s3.starts.length, n: cron._undelivered ? cron._undelivered.n : 0 };
  r.slot3 = cron.missedSlot ? { ...cron.missedSlot } : null;
  r.next = cron.nextFireAt;
  E1.jm.shutdown();
  if (none) return r;
  // THE NEXT START: a second engine over the same folder; the previous run is gone now (its stamp read for real: no record)
  const E2 = engine(name, JM);
  const c2 = E2.jm.jobs.get(cron.id);
  r.boot = { starts: E2.starts.map((s) => s.trigger), caught: E2.jm.events.filter((e) => e.jobId === cron.id && /^catching up/.test(e.what)).map((e) => e.what), slot: c2 && c2.missedSlot ? c2.missedSlot : null, disk: diskRow(E2.dir, cron.id).missedSlot || null, next: c2 ? c2.nextFireAt : null };
  await E2.jm._cronTick();
  r.boot.after = E2.starts.length;
  E2.jm.shutdown();
  return r;
}
// DUE: one skip while the hub runs, then a start whose regular slot is ALSO due (the hub was down over it): ONE fire
async function dueScene(JM) {
  const name = `due-${++runN}`;
  const E1 = engine(name, JM);
  const cron = mkCron(E1.jm, { name: 'evening digest', action: TASK });
  due(cron); await E1.jm._cronTick();
  E1.jm._verifyAlive = () => true;
  due(cron); await E1.jm._cronTick();
  const kept = !!diskRow(E1.dir, cron.id).missedSlot;
  E1.jm.shutdown();
  // the suite's clock at the load: the next slot passed while the hub was down
  const E2 = engine(name, JM, (jm) => { const l0 = jm._load; jm._load = function (...a) { const out = l0.apply(this, a); const c = this.jobs.get(cron.id); if (c) c.nextFireAt = Date.now() - 1000; return out; }; });
  await E2.jm._cronTick();
  const c2 = E2.jm.jobs.get(cron.id);
  const r = { kept, starts: E2.starts.map((s) => s.trigger), caught: E2.jm.events.filter((e) => e.jobId === cron.id && /^catching up/.test(e.what)).length, slot: c2 && c2.missedSlot ? c2.missedSlot : null };
  E2.jm.shutdown();
  return r;
}
// HELD: slot 1 delivered but not on disk (the stand-in storage holds) ⇒ the next fires are held; slot 2 due over two held ticks; the lift
async function heldScene(JM) {
  const E = engine(`held-${++runN}`, JM);
  const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
  E.jm._onDisk = () => ({ ok: false, why: HOLD });   // THE STAND-IN: the storage does not take the jobs record in time
  due(cron); await E.jm._cronTick();
  const r = { id: cron.id, held: E.jm._cronHeld, plantStarts: E.starts.length };
  const m = mark(E); r.due = due(cron);
  await E.jm._cronTick(); await E.jm._cronTick();
  Object.assign(r, since(E, m, cron.id));
  delete E.jm._onDisk;   // the storage answers again
  const m2 = mark(E); await E.jm._cronTick();
  r.lift = { starts: since(E, m2, cron.id).starts.length, undelivered: cron._undelivered || null };
  E.jm.shutdown();
  return r;
}
// DEDUPE: a notify schedule whose next fire repeats the same reminder within 6 h
async function dedupeScene(JM) {
  const E = engine(`dedupe-${++runN}`, JM);
  const cron = mkCron(E.jm, { name: 'evening note', action: { type: 'notify', text: 'post the digest' } });
  const m0 = mark(E); due(cron); await E.jm._cronTick();
  const r = { id: cron.id, first: since(E, m0, cron.id).told.map((t) => t.wake) };
  const m = mark(E); r.due = due(cron); await E.jm._cronTick();
  Object.assign(r, since(E, m, cron.id));
  r.count = cron._lastNotify ? cron._lastNotify.count : 0;
  E.jm.shutdown();
  return r;
}
// FAILED: a fire that throws (the stand-in), its slot retried by two ticks; then a fire that is delivered
async function failedScene(JM) {
  const E = engine(`failed-${++runN}`, JM);
  const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
  E.jm._fireCron = () => { throw new Error(FAULT); };   // THE STAND-IN: the fire throws
  const m = mark(E); const at = due(cron);
  await E.jm._cronTick(); await E.jm._cronTick();
  const r = { id: cron.id, due: at, ...since(E, m, cron.id), slot: cron.missedSlot ? { ...cron.missedSlot } : null };
  r.faultLines = E.journal.slice(m.j).filter((l) => l === `[jobs] cron fire failed for ${cron.id}: ${FAULT}`).length;
  delete E.jm._fireCron;
  const m2 = mark(E); await E.jm._cronTick();
  r.after = { starts: since(E, m2, cron.id).starts.length, undelivered: cron._undelivered || null, slot: cron.missedSlot || null };
  E.jm.shutdown();
  return r;
}
async function scenes(JM) {
  return { alive: await aliveScene(JM), none: await aliveScene(JM, { none: true }), due: await dueScene(JM), held: await heldScene(JM), dedupe: await dedupeScene(JM), failed: await failedScene(JM) };
}

// ── THE ROWS ──
const aliveWords = (r, after) => `its fire due at ${hhmm(r.due)} was not delivered — its previous run (${r.child}) is still running (one run at a time); ${after}`;
const AFTER_ONCE = 'the next fire tries again; a VibeSpace restart before it catches this one up once';
// the plants' witnesses (law: a control's plant is witnessed, on every engine — else its red would be the plant's)
const PLANTS = [
  ['PLANT the alive scene: slot 1 started its run (the one a stand-in then answers alive for)', (R) => R.alive.plantStarts === 1 && !!R.alive.child && R.none.plantStarts === 1],
  ['PLANT the held scene: slot 1 left the jobs record not on disk — the engine holds the next fires by its own road', (R) => R.held.held === HOLD && R.held.plantStarts === 1],
  ['PLANT the dedupe scene: slot 1 was delivered as the reminder', (R) => same(R.dedupe.first, ['reminder'])],
  ['PLANT the failed scene: the fire threw — the release\'s own journal line, once a tick', (R) => R.failed.faultLines === 2],
];
const ROWS = [
  ['alive-said', 'a fire beside its previous run still alive: ONE journal line at its minute, naming the slot and the run', (R) => same(R.alive.journal, [`[jobs] ${R.alive.id} ${aliveWords(R.alive, AFTER_ONCE)}`])],
  ['alive-event', '…the schedule\'s event, an ALARM (a fire lost, as a missed time is), the same words', (R) => same(R.alive.events, [{ what: aliveWords(R.alive, AFTER_ONCE), alarm: true }])],
  ['alive-told', '…its owner told the same words, with NO wake', (R) => R.alive.told.length === 1 && R.alive.told[0].what === aliveWords(R.alive, AFTER_ONCE) && R.alive.told[0].wake === undefined],
  ['alive-slot', '…no start, and the slot kept as MISSED for the next start — on disk', (R) => R.alive.starts.length === 0 && same(R.alive.slot, { at: R.alive.due, cause: 'alive' }) && same(R.alive.disk, R.alive.slot)],
  ['alive-stretch', '…a second skip of the same stretch says NOTHING more (counted: 2), and keeps its own, later slot', (R) => R.alive.journal.length === 1 && R.alive.again.journal === 0 && R.alive.again.events === 0 && R.alive.again.told === 0 && R.alive.again.starts === 0 && R.alive.again.n === 2 && same(R.alive.slot3, { at: R.alive.due3, cause: 'alive' })],
  ['none-said', 'catch-up «none»: the skip said all the same — and no slot kept', (R) => R.none.journal.length === 1 && R.none.journal[0].endsWith('(one run at a time); the next fire tries again') && R.none.slot === null && R.none.slot3 === null],
  ['restart-caught', 'THE NEXT START: the skipped slot caught up ONCE (a boot fire), said, its slot dropped on disk, the regular next slot as it was', (R) => !!R.alive.boot && same(R.alive.boot.starts, ['boot']) && same(R.alive.boot.caught, [`catching up its fire skipped at ${hhmm(R.alive.due3)} (its previous run was still running) — once, at this start`]) && R.alive.boot.slot === null && R.alive.boot.disk === null && R.alive.boot.next === R.alive.next],
  ['restart-once', '…and the next tick fires nothing more (once a start)', (R) => !!R.alive.boot && R.alive.boot.after === 1],
  ['due-one', 'a skipped slot kept on disk, then a start whose regular slot is due too: ONE fire (the regular one) — no catch-up beside it, the slot dropped', (R) => R.due.kept === true && same(R.due.starts, ['cron']) && R.due.caught === 0 && R.due.slot === null],
  ['held-said', 'a fire due while the slot is HELD: said once over two held ticks — the journal, an event (no alarm: it waits), its owner told with no wake; nothing started', (R) => {
    const w = `its fire due at ${hhmm(R.held.due)} waits — the jobs record is not on disk yet (${HOLD}); it fires once the record lands`;
    return same(R.held.journal, [`[jobs] ${R.held.id} ${w}`]) && same(R.held.events, [{ what: w, alarm: false }]) && R.held.told.length === 1 && R.held.told[0].what === w && R.held.told[0].wake === undefined && R.held.starts.length === 0;
  }],
  ['held-lift', '…at the lift its fire is delivered, and the stretch ends', (R) => R.held.lift.starts === 1 && R.held.lift.undelivered === null],
  ['dedupe-said', 'a notify fire folded into the same reminder within 6 h: said in the journal and as an event (no alarm), NO second notice', (R) => {
    const w = `its fire due at ${hhmm(R.dedupe.due)} was folded into the same reminder sent 0m ago (a repeat within 6 h is not sent again)`;
    return same(R.dedupe.journal, [`[jobs] ${R.dedupe.id} ${w}`]) && same(R.dedupe.events, [{ what: w, alarm: false }]) && R.dedupe.told.length === 0 && R.dedupe.count === 2;
  }],
  ['failed-told', 'a fire that THREW, retried by two ticks: its owner told once (an alarm event + the notice, no wake), the slot kept as missed', (R) => {
    const w = `its fire due at ${hhmm(R.failed.due)} failed — ${FAULT}`;
    return same(R.failed.events, [{ what: w, alarm: true }]) && R.failed.told.length === 1 && R.failed.told[0].what === w && R.failed.told[0].wake === undefined && same(R.failed.slot, { at: R.failed.due, cause: 'failed' });
  }],
  ['failed-ends', '…a delivered fire then ends the stretch and drops the slot', (R) => R.failed.after.starts === 1 && R.failed.after.undelivered === null && R.failed.after.slot === null],
];
const judge = (R) => ({ plants: PLANTS.filter(([, f]) => !f(R)).map(([n]) => n), red: ROWS.filter(([, , f]) => !f(R)).map(([k]) => k) });

// ════════ §1 THE REAL ENGINE ════════
console.log('§1 the real engine — every road of a due fire: delivered, or said');
const REAL = await scenes(JobManager);
for (const [n, f] of PLANTS) ok(f(REAL), n, REAL);
for (const [, n, f] of ROWS) ok(f(REAL), n, REAL);

// ════════ §2 THE RED COPIES — each puts one release line back ════════
console.log('§2 the red copies: each silent place of the release, put back in a copy of src/jobs.js');
const MJ = mutantCopies('cron-fire-said', REPO);
const JSRC = read('src/jobs.js');
const COPIES = [
  ['the alive skip silent (the release\'s bare return)', 'alive-silent', /^ {10}this\._cronNotDelivered\(job, 'alive', .*\n/m, '', ['alive-said', 'alive-event', 'alive-told', 'alive-slot', 'alive-stretch', 'none-said', 'restart-caught', 'restart-once', 'due-one']],
  ['no catch-up of a skipped slot at a start', 'no-catch-up', "if (job.missedSlot && this._catchUpOwed && this._catchUpOwed.delete(job.id) && this._catchUpSkipped(job) === 'fired') {", 'if (false) {', ['restart-caught', 'restart-once']],
  ['a catch-up beside the regular slot due', 'catch-up-beside', "    if (now() >= job.nextFireAt) { this._touch(job); return 'due'; }\n", '', ['due-one']],
  ['the held slot silent (the release\'s bare return)', 'held-silent', 'if (!L0.ok) { this._heldDue(L0.why); return; }', 'if (!L0.ok) return;', ['held-said']],
  ['the dedupe silent (the release\'s bare return)', 'dedupe-silent', /^ {8}this\._cronNotDelivered\(job, 'dedupe', .*\n/m, '', ['dedupe-said']],
  ['a thrown fire told to nobody (the release\'s journal line only)', 'failed-untold', /^ {8}try \{ this\._cronNotDelivered\(job, 'failed', .*\n/m, '', ['failed-told']],
  ['every skip said again (no stretch)', 'no-stretch', 'if (++st.n > 1) { if (marked) this._touch(job); return; }', '++st.n;', ['alive-stretch', 'held-said', 'failed-told']],
  ['the owner woken for a skip (a billed turn)', 'wakes', 'if (tell) this._notifyOwner(job, { what });', "if (tell) this._notifyOwner(job, { what, wake: 'missed' });", ['alive-told', 'held-said', 'failed-told']],
];
for (const [what, tag, from, to, want] of COPIES) {
  let X = null;
  try { X = MJ.load('src/jobs.js', anchored(JSRC, from, to, what), tag); } catch (e) { ok(false, `CONTROL «${what}»: its copy was built`, e.message); continue; }
  const R = await scenes(X.JobManager);
  const j = judge(R);
  ok(j.plants.length === 0, `CONTROL «${what}»: every plant witnessed in the copy`, j.plants);
  ok(same([...j.red].sort(), [...want].sort()), `CONTROL «${what}»: exactly ${want.join(', ')} go red`, j.red);
}
for (const r of copiesCensus(MJ.files, MJ.dir, REPO, { minCopies: COPIES.length, label: 'B-8228 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
