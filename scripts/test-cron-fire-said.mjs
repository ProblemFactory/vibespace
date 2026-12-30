#!/usr/bin/env node
// test-cron-fire-said — B-8228 (lane bl-jobs; agent feedback fb-08aa56bc8c): A DUE FIRE IS DELIVERED, OR ITS skip IS SAID. A daily
// schedule missed its evening fire on a running hub: no journal line at its minute, no catch-up at the next start, delivered hours
// late. The release had four silent places on the cron road — a fire beside its previous run still alive (a bare return), the held
// slot (a fired slot not on disk holds the next fires: a bare return each tick), the notify dedupe (a bare return), a fire that
// threw (a journal line only, nobody told) — and a skipped slot was never caught up: the skip had already moved its next time.
// THE LAW: a due fire is delivered, or its skip is SAID in the journal and to the job's owner (an event, and the owner's notice) —
// ONCE A DAY per job and cause (round r5814, MUST 1: a person is told of a loss once, not at its every return; the rest counted on
// the job's own record; a Stop or a start again begins it anew), by a notice that NEVER STARTS A TURN (MUST 2: `noWake` — it joins a
// running turn or waits in the stash for the next one; driven here through the REAL notifier over a stand-in delivery); a slot
// skipped while the hub runs counts as missed for the next start's catch-up (catchUp once): ONE fire at that start, none when the
// regular slot is due or minutes away.
// Fast, in-process: the REAL JobManager over a scratch data folder, the suite's own clock (a slot's time has come when the leg sets
// it), stand-ins at the engine's own seams (a start that records itself, a previous run that answers alive, a storage that holds,
// a fire that throws), a second engine over the same folder for the next start. Each guarded line has its RED: an anchored copy of
// src/jobs.js that takes it out (or puts the release's line back), run over the scenes that line governs — the rows it turns red
// there judged exactly.
// §3 — B-f576 (主开发 r17004): a one-time schedule whose time is past is never «scheduled» again: its start is refused by name, the record left as it was.
// §4 — B-574d (主开发 r17792): a tick waits for the slot it moved OFF THE LOOP, over a writer thread that holds jobs.json: one tick at a time, no next fire
//      before that slot is on the disk, and what may have changed behind the wait asked again (one stopped, the engine ended). A reminder is said behind its slot,
//      and one that waits for hours says so meanwhile, once, and when it comes the hour it was due (主开发 r17825).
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
const CD = require('../src/server/conversation-deliver.js');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf-8');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TMP = scratch('cron-fire-said');
fs.mkdirSync(TMP, { recursive: true });
process.on('exit', () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { } });

const G = 'T-cron-said-g';
const CID = 'c0ffee00-0000-4000-8000-0000000082a8';
const SUBCID = 'c0ffee00-0000-4000-8000-0000000082b9';
const ENDED = 'c0ffee00-0000-4000-8000-0000000082ca';
const OWNER = { conversationId: CID, sessionId: 's-own', sessionCreatedAt: 1, groups: new Set([G]) };
const OWN = { conversation: { id: CID }, sessionId: 's-own', sessionCreatedAt: 1, groupsSnapshot: [G] };
const OWN_ENDED = { conversation: { id: ENDED }, sessionId: 's-end', sessionCreatedAt: 1, groupsSnapshot: [G] };
// a slot's time of day as the hub says it (its own zone: the suite runs in both)
const hhmm = (ms) => { const d = new Date(ms); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const dueHM = (ms) => { const d = new Date(ms); return d.toDateString() === new Date().toDateString() ? hhmm(ms) : `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${hhmm(ms)}`; };   // (one of another day: its date first)
const HOLD = 'held by the storage (a stand-in)';
const FAULT = 'a stand-in fault';
const DAY_MS = 24 * 3600e3;
const TASK = { type: 'spawn-task', task: { cmd: { argv: ['sh', '-c', 'true'] } } };
const NOTE = { type: 'notify', text: 'post the digest' };
let runN = 0;
const tick = (ms = 5) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 5000) => { const end = Date.now() + ms; while (!f() && Date.now() < end) await tick(); return !!f(); };

// THE ENGINE: the real JobManager; its stand-ins are set BEFORE init (init's own first tick fires): a start records itself and
// leaves its run open (no process); every notice to the owner is recorded — or, `real`, goes through the REAL notifier to a
// stand-in delivery (`deliver`) and a stand-in wake park (`park`)
function engine(name, JM, before = null, { real = false, deliver = null, park = null, writer = null } = {}) {
  const dir = path.join(TMP, name); fs.mkdirSync(dir, { recursive: true });
  const E = { dir, journal: [], told: [], starts: [], filed: [] };
  const jm = new JM({ dataDir: dir, broadcast() { }, log: (...a) => E.journal.push(a.join(' ')), notifyUser: (f) => { E.filed.push({ fact: f.fact, words: f.words }); return { ok: true }; },
    deliverToConversation: deliver || (async () => ({ ok: true, lane: 'message', peerName: 'x' })), groupNotifyFor: () => null, notifyGlobal: () => true, peerReachable: () => true,
    ...(park ? { parkEndedWake: park } : {}), ...(writer ? { writer } : {}) });
  jm._spawn = (job, trigger) => { E.starts.push({ id: job.id, trigger }); job.runs = job.runs || []; job.runs.push({ startedAt: Date.now(), trigger }); job.state = 'up'; };
  if (!real) jm._notifyOwner = (job, ev) => { E.told.push({ id: job.id, what: ev && ev.what, wake: ev && ev.wake, noWake: !!(ev && ev.noWake), belted: !!(ev && ev.agentWhat), ownerOnly: !!(ev && ev.ownerOnly) }); };
  if (before) before(jm);
  jm.init(); for (const t of jm._timers || []) clearInterval(t); jm._timers = [];
  E.jm = jm;
  return E;
}
const mkCron = (jm, spec, owner = OWN) => { const r = jm.create({ kind: 'cron', cmd: { argv: ['sh', '-c', 'true'] }, owner, access: { view: 'group', control: 'session' }, schedule: { everyMs: 6 * 3600e3 }, ...spec }, OWNER); if (!r.job) throw new Error('create: ' + JSON.stringify(r)); return jm.jobs.get(r.job.id); };
const diskRow = (dir, id) => { try { const a = JSON.parse(fs.readFileSync(path.join(dir, 'jobs.json'), 'utf8')); return (Array.isArray(a) ? a : []).find((j) => j.id === id) || {}; } catch { return {}; } };
// what one stretch of ticks added for one job: its journal lines, ring events, owner notices, starts
const mark = (E) => ({ j: E.journal.length, e: E.jm.events.length, t: E.told.length, s: E.starts.length });
const since = (E, m, id) => ({
  journal: E.journal.slice(m.j).filter((l) => l.includes(id)),
  events: E.jm.events.slice(m.e).filter((e) => e.jobId === id).map((e) => ({ what: e.what, alarm: !!e.alarm })),
  told: E.told.slice(m.t).filter((t) => t.id === id),
  starts: E.starts.slice(m.s),
});
// THE SUITE'S CLOCK: this slot's time has come — each slot a distinct instant, later than the last (a skip is counted once a slot);
// the schedule is every six hours, so the next regular slot is never within the catch-up's 15-minute margin by the time of day
let lastDue = 0;
const due = (job) => { lastDue = Math.max(Date.now() - 1000, lastDue + 1); job.nextFireAt = lastDue; return lastDue; };
const alive = (E, yes) => { E.jm._verifyAlive = () => yes; };   // THE STAND-IN: the previous run answers alive (its identity verified) — or not
const aliveWords = (at, child, after) => `its fire due at ${hhmm(at)} was not delivered — its previous run (${child}) is still running (one run at a time); ${after}`;
const AFTER_ONCE = 'the next fire tries again; a VibeSpace restart before it catches this one up once';
const failWords = (at) => `its fire due at ${hhmm(at)} failed — ${FAULT} (the next tick tries it again; a VibeSpace restart before it is delivered catches it up once)`;
// one skip of the alive scene's kind on a fresh engine: slot 1 delivered (its run open), slot 2 beside it alive — the kept slot
async function skipOnce(name, JM, spec = {}) {   // row B-1ec1 slice A (主开发 r14247): the tick AWAITS its fire's previous run's record (a road that can wait) — each tick awaited
  const E1 = engine(name, JM);
  const cron = mkCron(E1.jm, { name: 'evening digest', action: TASK, ...spec });
  due(cron); await E1.jm._cronTick();
  const child = [...E1.jm.jobs.values()].find((j) => j.cronParent === cron.id);
  alive(E1, true);
  const at = due(cron); await E1.jm._cronTick();
  return { E1, cron, child, at, plant: E1.starts.length === 1 && !!child };
}
const bootWith = async (name, JM, before = null) => { const E = engine(name, JM, before); await until(() => !E.jm._tickWaits); return E; };   // the start's own tick waits for what it fired
const catchUps = (E, id) => E.jm.events.filter((e) => e.jobId === id && /^catching up/.test(e.what)).map((e) => e.what);

// ── THE SCENES (the real engine runs them all; each red copy the ones its line governs) ──
const SCENES = {
  // ALIVE: slot 1 delivered; slots 2 and 3 while that run is still alive; then THE NEXT START (that run gone: its stamp read for real)
  async alive(JM) {
    const name = `alive-${++runN}`, { E1, cron, child, at, plant } = await skipOnce(name, JM);
    const m0 = { j: 0, e: 0, t: 0, s: 1 };
    const r = { id: cron.id, child: child ? child.id : null, plant, due: at };
    Object.assign(r, since(E1, m0, cron.id));
    r.journal = r.journal.filter((l) => /was not delivered/.test(l)); r.events = r.events.filter((e) => /was not delivered/.test(e.what)); r.told = r.told.filter((x) => /was not delivered/.test(x.what));
    r.slot = cron.missedSlot ? { ...cron.missedSlot } : null;
    r.disk = diskRow(E1.dir, cron.id).missedSlot || null;
    const m = mark(E1); r.due3 = due(cron); await E1.jm._cronTick();
    const s3 = since(E1, m, cron.id);
    r.again = { journal: s3.journal.length, events: s3.events.length, told: s3.told.length, starts: s3.starts.length, n: cron.skipSaid && cron.skipSaid.alive ? cron.skipSaid.alive.n : 0 };
    r.slot3 = cron.missedSlot ? { ...cron.missedSlot } : null;
    r.next = cron.nextFireAt;
    E1.jm.shutdown();
    const E2 = await bootWith(name, JM);
    const c2 = E2.jm.jobs.get(cron.id);
    r.boot = { starts: E2.starts.map((s) => s.trigger), caught: catchUps(E2, cron.id), slot: c2 && c2.missedSlot ? c2.missedSlot : null, disk: diskRow(E2.dir, cron.id).missedSlot || null, next: c2 ? c2.nextFireAt : null };
    await E2.jm._cronTick();
    r.boot.after = E2.starts.length;
    E2.jm.shutdown();
    return r;
  },
  // catch-up «none»: the skip said all the same, no slot kept
  async none(JM) {
    const { E1, cron, child, at, plant } = await skipOnce(`none-${++runN}`, JM, { catchUp: 'none' });
    const r = { plant, journal: E1.journal.filter((l) => l.includes(cron.id) && /was not delivered/.test(l)), want: `[jobs] ${cron.id} ${aliveWords(at, child && child.id, 'the next fire tries again')}`, slot: cron.missedSlot || null, disk: diskRow(E1.dir, cron.id).missedSlot || null };
    E1.jm.shutdown();
    return r;
  },
  // DUE: one skip kept, then a start whose regular slot is ALSO due (the hub was down over it): ONE fire, the regular one
  async due(JM) {
    const name = `due-${++runN}`, { E1, cron } = await skipOnce(name, JM);
    const kept = !!diskRow(E1.dir, cron.id).missedSlot;
    E1.jm.shutdown();
    const E2 = await bootWith(name, JM, (jm) => { const l0 = jm._load; jm._load = function (...a) { const out = l0.apply(this, a); const c = this.jobs.get(cron.id); if (c) c.nextFireAt = Date.now() - 1000; return out; }; });
    await E2.jm._cronTick();
    const c2 = E2.jm.jobs.get(cron.id);
    const r = { kept, starts: E2.starts.map((s) => s.trigger), caught: catchUps(E2, cron.id).length, slot: c2 && c2.missedSlot ? c2.missedSlot : null };
    E2.jm.shutdown();
    return r;
  },
  // NEAR: one skip kept, then a start five minutes before the regular slot: NO catch-up now (its regular fire is the one)
  async near(JM) {
    const name = `near-${++runN}`, { E1, cron } = await skipOnce(name, JM);
    const kept = !!diskRow(E1.dir, cron.id).missedSlot;
    E1.jm.shutdown();
    let set = false;
    const E2 = await bootWith(name, JM, (jm) => { const l0 = jm._load; jm._load = function (...a) { const out = l0.apply(this, a); const c = this.jobs.get(cron.id); if (c) { c.nextFireAt = Date.now() + 5 * 60e3; set = true; } return out; }; });
    const c2 = E2.jm.jobs.get(cron.id);
    const r = { kept, set, starts: E2.starts.map((s) => s.trigger), caught: catchUps(E2, cron.id).length, slot: c2 && c2.missedSlot ? c2.missedSlot : null };
    E2.jm.shutdown();
    return r;
  },
  // HELD: slot 1 delivered but not on disk (the stand-in storage holds) ⇒ the next fires are held; slot 2 due over two held ticks; the lift
  async held(JM) {
    const E = engine(`held-${++runN}`, JM);
    const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
    E.jm._onDiskAwaited = async () => ({ ok: false, why: HOLD });   // THE STAND-IN: the storage does not take the jobs record in time
    due(cron); await E.jm._cronTick();
    const r = { id: cron.id, held: E.jm._cronHeld, plantStarts: E.starts.length };
    const m = mark(E); r.due = due(cron);
    await E.jm._cronTick(); await E.jm._cronTick();
    Object.assign(r, since(E, m, cron.id));
    // r5935: a held tick at a NEW slot — counted on the record, which is marked changed (no write of its own: the next save carries it)
    E.jm._dirty = false; due(cron); await E.jm._cronTick();
    r.counted = { n: cron.skipSaid && cron.skipSaid.held ? cron.skipSaid.held.n : 0, dirty: E.jm._dirty === true };
    delete E.jm._onDiskAwaited;   // the storage answers again
    const m2 = mark(E); await E.jm._cronTick();
    r.lift = { starts: since(E, m2, cron.id).starts.length };
    E.jm.shutdown();
    return r;
  },
  // HELD MANY (r5935): three schedules of ONE owner due in one hold — their own journal lines and events, ONE owner notice naming them
  async heldMany(JM) {
    const E = engine(`heldmany-${++runN}`, JM);
    const cs = ['digest one', 'digest two', 'digest three'].map((n) => mkCron(E.jm, { name: n, action: TASK }));
    E.jm._onDiskAwaited = async () => ({ ok: false, why: HOLD });
    due(cs[0]); await E.jm._cronTick();   // the first one's slot is not on disk: the next fires are held
    const held = E.jm._cronHeld;
    const m = mark(E); for (const c of cs) due(c);
    await E.jm._cronTick();
    const ids = new Set(cs.map((c) => c.id));
    const r = { held, journal: E.journal.slice(m.j).filter((l) => /waits — the jobs record is not on disk yet/.test(l)).length, events: E.jm.events.slice(m.e).filter((e) => ids.has(e.jobId) && /waits — the jobs record/.test(e.what)).length, told: E.told.slice(m.t).filter((x) => ids.has(x.id)), names: cs.map((c) => c.id) };
    delete E.jm._onDiskAwaited; E.jm.shutdown();
    return r;
  },
  // THE REAL DELIVERY (r5935): conversation-deliver's own ladder under the engine's real notifier — its money gate HELD for the live
  // owner (it cannot judge: another process holds the ledger, a stand-in) and open for an ENDED owner (no session, no inbox: the
  // ladder's own no-wake refusal); a CLI post or a parked retry would be a turn nobody typed
  async ladder(JM, CDm = CD) {
    const dir = path.join(TMP, `cd-${++runN}`); fs.mkdirSync(dir, { recursive: true });
    const posts = [], ledger = [], wakes = [];
    let now0 = Date.now();
    const clock = { now: () => now0, setTimeout: () => ({}), clearTimeout: () => { } };
    const D = CDm.create({ dataDir: dir, activeSessions: new Map(), serverSetting: () => undefined,
      peerMsg: { findPeer: () => null, postToPeer: async (p, text) => { posts.push(text); return { ok: true }; }, postChannelEvent: async () => ({ ok: false }) },
      authorizeSpend: (req) => (req.cid === CID ? { ok: false, why: 'ledger-held-elsewhere', detail: 'another process holds the ledger (a stand-in)' } : { ok: true, hold: 'h' + ledger.length }),
      noteSpend: (rec) => ledger.push(rec), releaseSpend: () => { }, emitPeerCard: () => { }, log: () => { }, retryClock: clock });
    const E = engine(`ladder-${runN}`, JM, null, { real: true, deliver: (cid, text, opts) => D.deliverToConversation(cid, text, opts), park: (cid) => { wakes.push(cid); return { ok: true }; } });
    const a = mkCron(E.jm, { name: 'evening digest', action: TASK }), b = mkCron(E.jm, { name: 'night digest', action: TASK }, OWN_ENDED);
    for (const c of [a, b]) due(c);
    await E.jm._cronTick();
    alive(E, true); for (const c of [a, b]) due(c);
    await E.jm._cronTick(); await tick(30);
    const stashed = (cid) => [...((E.jm.pendingNotifs && E.jm.pendingNotifs.get(cid)) || [])].filter((n) => /was not delivered/.test(String(n.text || ''))).length;
    const r = { parked: D.retryCount(CID) + D.retryCount(ENDED), posts: posts.length, charged: ledger.length, ownerHeld: stashed(CID), endedHeld: stashed(ENDED), wakes: wakes.length };
    E.jm.shutdown();
    return r;
  },
  // DEDUPE: a notify schedule whose next fire repeats the same reminder within 6 h (the two ticks run within a minute: «0m ago»)
  async dedupe(JM) {
    const E = engine(`dedupe-${++runN}`, JM);
    const cron = mkCron(E.jm, { name: 'evening note', action: NOTE });
    const m0 = mark(E); due(cron); await E.jm._cronTick();
    const r = { id: cron.id, first: since(E, m0, cron.id).told.map((x) => x.wake) };
    const m = mark(E); r.due = due(cron); await E.jm._cronTick();
    Object.assign(r, since(E, m, cron.id));
    r.count = cron._lastNotify ? cron._lastNotify.count : 0;
    E.jm.shutdown();
    return r;
  },
  // FAILED (a run schedule, and a notify one): a fire that throws (the stand-in), its slot retried by two ticks; then delivered
  async failed(JM) { return failedOf(JM, TASK); },
  async failedNotify(JM) { return failedOf(JM, NOTE); },
  // CYCLES (MUST 1): delivered and skipped by turns, three times — ONE notice; a day later one more, with the count; a Stop + start again
  async cycles(JM) {
    const E = engine(`cycles-${++runN}`, JM);
    const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
    due(cron); await E.jm._cronTick();
    const child = [...E.jm.jobs.values()].find((j) => j.cronParent === cron.id);
    const sayOf = (s) => ({ journal: s.journal.filter((l) => /was not delivered/.test(l)), events: s.events.filter((e) => /was not delivered/.test(e.what)), told: s.told.filter((x) => /was not delivered/.test(x.what)), starts: s.starts.length });
    const m = mark(E);
    for (let i = 0; i < 3; i++) { alive(E, true); due(cron); await E.jm._cronTick(); alive(E, false); due(cron); await E.jm._cronTick(); }
    const r = { id: cron.id, child: child ? child.id : null, plant: !!child, cyc: sayOf(since(E, m, cron.id)), n: cron.skipSaid && cron.skipSaid.alive ? cron.skipSaid.alive.n : 0 };
    if (cron.skipSaid && cron.skipSaid.alive) cron.skipSaid.alive.at -= DAY_MS + 1000;   // THE SUITE'S CLOCK: a day has passed since that notice
    const m2 = mark(E); alive(E, true); r.dueDay = due(cron); await E.jm._cronTick();
    r.day = sayOf(since(E, m2, cron.id));
    alive(E, false);   // the stand-in off for the act (a Stop reads the schedule's own record: it has none, and must not be read alive)
    E.jm.stop(cron); const stopSaid = cron.skipSaid || null; const st = E.jm.start(cron);   // a person's act on the job (a Stop, then a start again)
    r.act0 = { started: !(st && st.error), stopSaid, said: cron.skipSaid || null };
    alive(E, true);
    const m3 = mark(E); r.dueAct = due(cron); await E.jm._cronTick();
    r.act = sayOf(since(E, m3, cron.id)); r.actN = cron.skipSaid && cron.skipSaid.alive ? cron.skipSaid.alive.n : 0;
    E.jm.shutdown();
    return r;
  },
  // THE REAL NOTIFIER (MUST 2): a skip's notice to a live owner, its subscriber and an ENDED owner, through _notifyOwner → _deliverTo →
  // the stand-in delivery (a call with noWake is refused `no-wake` as the ladder does when no turn runs; one without would open a turn)
  async notifier(JM) {
    const calls = [], wakes = []; let turns = 0;
    const deliver = async (cid, text, opts) => {
      calls.push({ cid, noWake: !!(opts && opts.noWake === true) });
      if (cid === ENDED) return { ok: false, notRunning: true, reason: 'not running (a stand-in)' };
      if (opts && opts.noWake === true) return { ok: false, lane: 'rpc-queue', refused: 'no-wake', reason: 'no turn is running to join — a delivery now would open a billed turn' };
      turns++; return { ok: true, lane: 'message', peerName: 'x' };
    };
    const E = engine(`notifier-${++runN}`, JM, null, { real: true, deliver, park: (cid) => { wakes.push(cid); return { ok: true }; } });
    const a = mkCron(E.jm, { name: 'evening digest', action: TASK }), b = mkCron(E.jm, { name: 'night digest', action: TASK }, OWN_ENDED);
    a.subscribers = [{ conversationId: SUBCID }];   // a subscriber the pull admits (no view source wired: the push delivers as before)
    for (const c of [a, b]) due(c);
    await E.jm._cronTick();
    alive(E, true); for (const c of [a, b]) due(c);
    const c0 = calls.length;
    await E.jm._cronTick(); await tick(20);
    const mine = calls.slice(c0);
    const held = [...((E.jm.pendingNotifs && E.jm.pendingNotifs.get(CID)) || [])].filter((n) => /was not delivered/.test(String(n.text || '')));
    const r = { calls: mine, turns, wakes: wakes.length, held: held.length, roads: new Set(mine.map((x) => x.cid)).size };
    E.jm.shutdown();
    return r;
  },
  // BUDGET: the memory budget refuses the fire's run (the stand-in) — the slot is kept as missed, on disk
  async budget(JM) {
    const E = engine(`budget-${++runN}`, JM);
    const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
    let thrown = 0;
    E.jm._spawn = () => { thrown++; throw Object.assign(new Error('not started: the instance\'s memory budget (a stand-in)'), { code: 'memory-budget' }); };
    const at = due(cron); await E.jm._cronTick();
    const r = { thrown, at, disk: diskRow(E.dir, cron.id).missedSlot || null };
    E.jm.shutdown();
    return r;
  },
  // UNREAD: slot 1 delivered; its run's process record then unreadable (the stand-in) — the release's skip, the slot kept, on disk
  async unread(JM) {
    const E = engine(`unread-${++runN}`, JM);
    const cron = mkCron(E.jm, { name: 'evening digest', action: TASK });
    due(cron); await E.jm._cronTick();
    E.jm._stampAnswer = () => ({ state: 'unknown', code: 'EIO' });
    const at = due(cron); await E.jm._cronTick();
    const r = { at, said: E.journal.filter((l) => l.includes(cron.id) && /a fire skipped: its run .* process record could not be read \(EIO\)/.test(l)).length, disk: diskRow(E.dir, cron.id).missedSlot || null };
    E.jm.shutdown();
    return r;
  },
  // AGAIN: a skip kept, then a person's Stop and start again — no slot owed, and the next start fires nothing for it
  async again(JM) {
    const name = `again-${++runN}`, { E1, cron, plant } = await skipOnce(name, JM);
    const kept = !!cron.missedSlot;
    alive(E1, false);   // the stand-in off for the act (a Stop reads the schedule's own record: it has none)
    E1.jm.stop(cron); const st = E1.jm.start(cron);
    const r = { plant: plant && kept, started: !(st && st.error), slot: cron.missedSlot || null, said: cron.skipSaid || null };
    E1.jm._save(); E1.jm._onDisk(E1.jm.file, 'the suite\'s landing');
    E1.jm.shutdown();
    const E2 = await bootWith(name, JM);
    r.boot = E2.starts.map((s) => s.trigger);
    E2.jm.shutdown();
    return r;
  },
  // GUARD: a skip kept, then the next start's catch-up meets its previous run STILL ALIVE (job runs survive a hub restart) — said, and
  // the slot is not kept again (once a start)
  async guard(JM) {
    const name = `guard-${++runN}`, { E1, cron } = await skipOnce(name, JM);
    E1.jm.shutdown();
    const E2 = await bootWith(name, JM, (jm) => { jm._stampAnswer = () => ({ state: 'data', stamp: { pid: 999999, starttime: 1, bootId: 'stand-in' } }); jm._verifyAlive = () => true; jm._hubIsMain = () => false; });
    const c2 = E2.jm.jobs.get(cron.id);
    for (let i = 0; i < 300 && !catchUps(E2, cron.id).length; i++) await tick(10);   // row B-1ec1 slice A (主开发 r14247): the boot's tick AWAITS its fire's previous run's record first — the scene waits for that tick's catch-up (its fact, bounded)
    // (its alive skip is the same cause the first engine said today: counted on the record, not said again — the law of MUST 1)
    const r = { caught: catchUps(E2, cron.id).length, starts: E2.starts.length, n: c2 && c2.skipSaid && c2.skipSaid.alive ? c2.skipSaid.alive.n : 0, slot: c2 && c2.missedSlot ? c2.missedSlot : null };
    E2.jm.shutdown();
    return r;
  },
  // LANDING: a skip kept, then the next start's catch-up fires while the storage holds (the stand-in) — the next fires are held
  async landing(JM) {
    const name = `landing-${++runN}`, { E1, cron } = await skipOnce(name, JM);
    E1.jm.shutdown();
    const asked = [];
    const E2 = await bootWith(name, JM, (jm) => { jm._onDiskAwaited = async (f, what) => { asked.push(String(what)); return { ok: false, why: HOLD }; }; });
    const r = { starts: E2.starts.map((s) => s.trigger), asked: asked.filter((w) => /catch-ups/.test(w)).length, held: E2.jm._cronHeld || null };
    delete E2.jm._onDiskAwaited; E2.jm.shutdown();
    return r;
  },
};
async function failedOf(JM, action) {
  const E = engine(`failed-${++runN}`, JM);
  const cron = mkCron(E.jm, { name: 'evening digest', action });
  E.jm._fireCron = () => { throw new Error(FAULT); };   // THE STAND-IN: the fire throws
  const m = mark(E); const at = due(cron);
  await E.jm._cronTick(); await E.jm._cronTick();
  const r = { id: cron.id, due: at, ...since(E, m, cron.id), slot: cron.missedSlot ? { ...cron.missedSlot } : null };
  r.faultLines = E.journal.slice(m.j).filter((l) => l === `[jobs] cron fire failed for ${cron.id}: ${FAULT}`).length;
  delete E.jm._fireCron;
  const m2 = mark(E); await E.jm._cronTick();
  const s2 = since(E, m2, cron.id);
  r.after = { starts: s2.starts.length, fired: s2.events.some((e) => e.what === 'cron fired: notify'), slot: cron.missedSlot || null };
  E.jm.shutdown();
  return r;
}
async function scenes(JM, names = Object.keys(SCENES), CDm = CD) { const R = {}; for (const n of names) R[n] = n === 'ladder' ? await SCENES[n](JM, CDm) : await SCENES[n](JM); return R; }

// ── THE ROWS: [key, scene, words, check] ──
const PLANTS = [
  ['alive', 'PLANT the alive scene: slot 1 started its run (the one a stand-in then answers alive for)', (r) => r.plant === true],
  ['held', 'PLANT the held scene: slot 1 left the jobs record not on disk — the engine holds the next fires by its own road', (r) => r.held === HOLD && r.plantStarts === 1],
  ['dedupe', 'PLANT the dedupe scene: slot 1 was delivered as the reminder', (r) => same(r.first, ['reminder'])],
  ['failed', 'PLANT the failed scene: the fire threw — the release\'s own journal line, once a tick', (r) => r.faultLines === 2],
  ['failedNotify', 'PLANT the failed notify scene: the fire threw — the release\'s own journal line, once a tick', (r) => r.faultLines === 2],
  ['cycles', 'PLANT the cycles scene: slot 1 started its run, and a person\'s start again was taken', (r) => r.plant === true && r.act0.started === true],
  ['notifier', 'PLANT the notifier scene: the real notifier asked the stand-in delivery on all three roads (the owner, its subscriber, an ended owner)', (r) => r.roads === 3],
  ['budget', 'PLANT the budget scene: the stand-in budget refused the fire\'s run', (r) => r.thrown === 1],
  ['unread', 'PLANT the unread scene: the release\'s own skip line for an unreadable record', (r) => r.said === 1],
  ['again', 'PLANT the again scene: a slot was kept, then a person\'s start again was taken', (r) => r.plant === true && r.started === true],
  ['guard', 'PLANT the guard scene: the next start tried the catch-up, and it met its previous run alive (no start; the same slot, counted once)', (r) => r.caught === 1 && r.starts === 0 && r.n === 1],
  ['landing', 'PLANT the landing scene: the next start\'s catch-up fired', (r) => same(r.starts, ['boot'])],
  ['near', 'PLANT the near scene: the first engine kept the slot; the second loaded the regular slot five minutes ahead', (r) => r.kept === true && r.set === true],
  ['heldMany', 'PLANT the held-many scene: the first slot not on disk — the engine holds the next fires by its own road', (r) => r.held === HOLD],
];
const ROWS = [
  ['alive-said', 'alive', 'a fire beside its previous run still alive: ONE journal line at its minute, naming the slot and the run', (r) => same(r.journal, [`[jobs] ${r.id} ${aliveWords(r.due, r.child, AFTER_ONCE)}`])],
  ['alive-event', 'alive', '…the schedule\'s event, a PLAIN FACT (the job\'s own setting asks for one run at a time: no alarm), the same words', (r) => same(r.events, [{ what: aliveWords(r.due, r.child, AFTER_ONCE), alarm: false }])],
  ['alive-told', 'alive', '…its owner told the same words by a notice that starts NO turn (noWake), no wake', (r) => r.told.length === 1 && r.told[0].what === aliveWords(r.due, r.child, AFTER_ONCE) && r.told[0].wake === undefined && r.told[0].noWake === true],
  ['alive-slot', 'alive', '…no start, and the slot kept as MISSED for the next start — on disk', (r) => same(r.slot, { at: r.due, cause: 'alive' }) && same(r.disk, r.slot)],
  ['alive-stretch', 'alive', '…a second skip the same day says NOTHING more (counted on the record: 2), and keeps its own, later slot', (r) => r.journal.length === 1 && r.again.journal === 0 && r.again.events === 0 && r.again.told === 0 && r.again.starts === 0 && r.again.n === 2 && same(r.slot3, { at: r.due3, cause: 'alive' })],
  ['restart-caught', 'alive', 'THE NEXT START: the skipped slot caught up ONCE (a boot fire), said, its slot dropped on disk, the regular next slot as it was', (r) => !!r.boot && same(r.boot.starts, ['boot']) && same(r.boot.caught, [`catching up its fire skipped at ${hhmm(r.due3)} (its previous run was still running) — once, at this start`]) && r.boot.slot === null && r.boot.disk === null && r.boot.next === r.next],
  ['restart-once', 'alive', '…and the next tick fires nothing more (once a start)', (r) => !!r.boot && r.boot.after === 1],
  ['none-said', 'none', 'catch-up «none»: the skip said all the same — and no slot kept', (r) => same(r.journal, [r.want]) && r.slot === null && r.disk === null],
  ['due-one', 'due', 'a skipped slot kept on disk, then a start whose regular slot is due too: ONE fire (the regular one) — no catch-up beside it, the slot dropped', (r) => r.kept === true && same(r.starts, ['cron']) && r.caught === 0 && r.slot === null],
  ['near-one', 'near', 'a start five minutes before the regular slot: NO catch-up now (the regular fire is the one) — the slot dropped', (r) => same(r.starts, []) && r.caught === 0 && r.slot === null],
  ['held-said', 'held', 'a fire due while the slot is HELD: said once over two held ticks — the journal, an event (no alarm: it waits), its owner told by a notice that starts no turn; nothing started', (r) => {
    const w = `its fire due at ${dueHM(r.due)} waits — the jobs record is not on disk yet (${HOLD}); it fires once the record lands`;
    return same(r.journal, [`[jobs] ${r.id} ${w}`]) && same(r.events, [{ what: w, alarm: false }]) && r.told.length === 1 && r.told[0].what === w && r.told[0].wake === undefined && r.told[0].noWake === true && r.starts.length === 0;
  }],
  ['held-lift', 'held', '…at the lift its fire is delivered', (r) => r.lift.starts === 1],
  ['held-counted', 'held', '…a held tick at a NEW slot is counted on the record, and the record is marked changed (r5935: no count lost at a stop)', (r) => r.counted.n === 2 && r.counted.dirty === true],
  ['held-one-notice', 'heldMany', 'r5935 — three schedules of one owner due in one hold: each its journal line and event, and ONE owner notice naming the three by id (the owner only; no turn)', (r) => r.journal === 3 && r.events === 3 && r.told.length === 1 && r.told[0].ownerOnly === true && r.told[0].noWake === true && r.told[0].what.startsWith('the fires of 3 of your schedules due meanwhile wait') && r.names.every((n) => r.told[0].what.includes(n))],
  ['ladder-no-park', 'ladder', 'r5935 MUST — over the REAL delivery, its money gate unable to judge (held) and the notice handed a retry by the engine: NOTHING parked, nothing posted, nothing charged — the words in the stash for the owner\'s next turn', (r) => r.parked === 0 && r.posts === 0 && r.charged === 0 && r.ownerHeld === 1],
  ['ladder-ended', 'ladder', '…an ENDED owner, the gate open: the ladder\'s own no-wake refusal (no session, no inbox) — stashed, no wake parked, nothing posted', (r) => r.endedHeld === 1 && r.wakes === 0 && r.posts === 0],
  ['dedupe-said', 'dedupe', 'a notify fire folded into the same reminder within 6 h: said in the journal and as an event (no alarm), NO second notice', (r) => {
    const w = `its fire due at ${hhmm(r.due)} was folded into the same reminder sent 0m ago (a repeat within 6 h is not sent again)`;
    return same(r.journal, [`[jobs] ${r.id} ${w}`]) && same(r.events, [{ what: w, alarm: false }]) && r.told.length === 0 && r.count === 2;
  }],
  ['failed-told', 'failed', 'a fire that THREW, retried by two ticks: told once (an alarm event + a notice that starts no turn, its words BELTED for a subscriber), the slot kept as missed', (r) => same(r.events, [{ what: failWords(r.due), alarm: true }]) && r.told.length === 1 && r.told[0].what === failWords(r.due) && r.told[0].noWake === true && r.told[0].belted === true && same(r.slot, { at: r.due, cause: 'failed' })],
  ['failed-ends', 'failed', '…a delivered run fire then drops the kept slot', (r) => r.after.starts === 1 && r.after.slot === null],
  ['failed-notify-ends', 'failedNotify', 'a NOTIFY fire that threw, then delivered: the kept slot dropped by the notify fire too', (r) => r.after.fired === true && r.after.slot === null],
  ['cycles-once', 'cycles', 'MUST 1 — delivered and skipped by turns, three times: ONE journal line, ONE event (no alarm), ONE notice; the skips counted on the record (3)', (r) => r.cyc.journal.length === 1 && r.cyc.events.length === 1 && r.cyc.events[0].alarm === false && r.cyc.told.length === 1 && r.cyc.starts === 3 && r.n === 3],
  ['cycles-day', 'cycles', '…a day later the next skip is said again, with the count since its last notice', (r) => same(r.day.journal, [`[jobs] ${r.id} ${aliveWords(r.dueDay, r.child, AFTER_ONCE)} — 2 more since its last notice 1d ago, counted on the job`]) && r.day.told.length === 1],
  ['cycles-act', 'cycles', '…a person\'s Stop begins it anew (its start again too): the next skip is said at once (no count carried)', (r) => r.act0.stopSaid === null && r.act0.said === null && same(r.act.journal, [`[jobs] ${r.id} ${aliveWords(r.dueAct, r.child, AFTER_ONCE)}`]) && r.actN === 1],
  ['notifier-no-turn', 'notifier', 'MUST 2 — through the REAL notifier: every road (the live owner, its subscriber, an ended owner) asked with noWake — NO turn opened', (r) => r.calls.length === 3 && r.calls.every((c) => c.noWake === true) && r.turns === 0],
  ['notifier-waits', 'notifier', '…the live owner\'s words wait in the stash for its next turn, and no ended conversation is parked for a wake', (r) => r.held === 1 && r.wakes === 0],
  ['budget-kept', 'budget', 'a fire the memory budget refused: the slot kept as missed — on disk', (r) => same(r.disk, { at: r.at, cause: 'budget' })],
  ['unread-kept', 'unread', 'a fire skipped beside an unreadable run record: the slot kept as missed — on disk', (r) => same(r.disk, { at: r.at, cause: 'unread' })],
  ['again-drop', 'again', 'a person\'s Stop and start again: no slot owed, nothing said kept', (r) => r.slot === null && r.said === null],
  ['again-noboot', 'again', '…and the next start fires nothing for the old slot', (r) => same(r.boot, [])],
  ['guard-once', 'guard', 'a catch-up that met its previous run alive keeps NO slot again (once a start)', (r) => r.slot === null],
  ['landing-held', 'landing', 'a catch-up fired while the storage holds: the start\'s ONE landing asked, the next fires held', (r) => r.asked === 1 && r.held === HOLD],
];
const judge = (R) => ({ plants: PLANTS.filter(([s, , f]) => R[s] && !f(R[s])).map(([, n]) => n), red: ROWS.filter(([, s, , f]) => R[s] && !f(R[s])).map(([k]) => k) });

// ════════ §1 THE REAL ENGINE ════════
console.log('§1 the real engine — every road of a due fire: delivered, or said once a day by a notice that starts no turn');
const REAL = await scenes(JobManager);
for (const [s, n, f] of PLANTS) ok(f(REAL[s]), n, REAL[s]);
for (const [, s, n, f] of ROWS) ok(f(REAL[s]), n, REAL[s]);

// ════════ §2 THE RED COPIES — each takes one guarded line out (or puts the release's back), over the scenes it governs ════════
console.log('§2 the red copies: each guarded line taken out of a copy of src/jobs.js');
const MJ = mutantCopies('cron-fire-said', REPO);
const JSRC = read('src/jobs.js');
const COPIES = [
  ['the alive skip silent (the release\'s bare return)', 'alive-silent', /^ {10}this\._cronNotDelivered\(job, 'alive', .*\n/m, '', ['alive', 'none'], ['alive-said', 'alive-event', 'alive-told', 'alive-slot', 'alive-stretch', 'none-said', 'restart-caught', 'restart-once']],
  ['no catch-up of a skipped slot at a start', 'no-catch-up', '        if (job.missedSlot && this._catchUpOwed && this._catchUpOwed.delete(job.id)) {\n', '        if (false) {\n', ['alive'], ['restart-caught', 'restart-once']],
  ['a catch-up beside the regular slot due', 'catch-up-beside', "    if (now() >= job.nextFireAt - CATCH_UP_NEAR_MS) { this._touch(job); return 'due'; }\n", '', ['due', 'near'], ['due-one', 'near-one']],
  ['no margin before the regular slot', 'no-margin', 'if (now() >= job.nextFireAt - CATCH_UP_NEAR_MS) {', 'if (now() >= job.nextFireAt) {', ['due', 'near'], ['near-one']],
  ['the held slot silent (the release\'s bare return)', 'held-silent', 'if (!L.ok) { this._heldDue(L.why); return false; }', 'if (!L.ok) return false;', ['held'], ['held-said', 'held-counted']],
  ['the dedupe silent (the release\'s bare return)', 'dedupe-silent', /^ {8}this\._cronNotDelivered\(job, 'dedupe', .*\n/m, '', ['dedupe'], ['dedupe-said']],
  ['a thrown fire told to nobody (the release\'s journal line only)', 'failed-untold', /^ {8}try \{ this\._cronNotDelivered\(job, 'failed', .*\n/m, '', ['failed'], ['failed-told']],
  ['every skip said again (no day)', 'no-day', 'if (st && Number.isFinite(st.at) && now() >= st.at && now() - st.at < LOSS_SAY_MS) {', 'if (false) {', ['alive', 'held', 'failed', 'cycles'], ['alive-stretch', 'held-said', 'held-counted', 'failed-told', 'cycles-once', 'cycles-day']],
  ['a delivered fire ends what was said (the first form)', 'delivered-resets', '_cronDelivered(job) { delete job.missedSlot; ', '_cronDelivered(job) { delete job.skipSaid; delete job.missedSlot; ', ['cycles'], ['cycles-once', 'cycles-day']],
  ['a Stop keeps what was said', 'stop-keeps', /^ {4}if \(job\.kind === 'cron'\) delete job\.skipSaid;.*\n/m, '', ['cycles'], ['cycles-act']],
  ['the notice asks a turn (no noWake on the event)', 'notice-turns', 'this._notifyOwner(job, { what: words, noWake: true, ', 'this._notifyOwner(job, { what: words, ', ['alive', 'held', 'failed', 'notifier'], ['alive-told', 'failed-told', 'notifier-no-turn', 'notifier-waits']],
  ['the hold\'s one notice asks a turn', 'held-turns', 'this._notifyOwner(said[0].job, { what: said[0].what, noWake: true });', 'this._notifyOwner(said[0].job, { what: said[0].what });', ['held'], ['held-said']],
  ['the hold\'s grouped notice asks a turn', 'held-many-turns', ', noWake: true, ownerOnly: true });', ', ownerOnly: true });', ['heldMany'], ['held-one-notice']],
  ['the delivery drops noWake', 'deliver-turns', 'noWake: (ev && ev.noWake === true) || undefined, ', '', ['notifier'], ['notifier-no-turn', 'notifier-waits']],
  ['the thrown words unbelted', 'unbelted', "{ slotAt: slot0, catchUp: true, journal: false, alarm: true, belt: true }", '{ slotAt: slot0, catchUp: true, journal: false, alarm: true }', ['failed'], ['failed-told']],
  ['the budget skip keeps no slot', 'budget-unkept', /^ {8}this\._slotMissed\(job, job\.nextFireAt, 'budget'\);.*\n/m, '', ['budget'], ['budget-kept']],
  ['the unread skip keeps no slot', 'unread-unkept', /^ {4}this\._slotMissed\(job, job\.nextFireAt, 'unread'\);.*\n/m, '', ['unread'], ['unread-kept']],
  ['a start again keeps the slot', 'start-keeps', /^ {6}delete job\.missedSlot; delete job\.skipSaid;.*\n/m, '', ['again'], ['again-drop', 'again-noboot']],
  ['a catch-up keeps its slot again', 'remarks', 'if (job._catchingUp || (job.catchUp', 'if ((job.catchUp', ['guard'], ['guard-once']],
  ['the start\'s catch-ups not landed', 'unlanded', /^ {4}if \(owedLanding \|\| tells\.length\) \{.*\n/m, '', ['landing'], ['landing-held']],
  ['the notify fire drops no slot', 'notify-keeps', '      this._cronDelivered(job);   // B-8228\n', '', ['failedNotify'], ['failed-notify-ends']],
  ['each held schedule tells its owner (no one notice a hold)', 'held-each', "if (this._cronNotDelivered(job, 'held', what, { slotAt, tell: false })) {", "if (this._cronNotDelivered(job, 'held', what, { slotAt })) {", ['held', 'heldMany'], ['held-said', 'held-one-notice']],
  ['a counted skip leaves the record unmarked', 'count-unmarked', 'if (counted || marked) this._touch(job);', 'if (marked) this._touch(job);', ['held'], ['held-counted']],
];
// THE DELIVERY's OWN RED (r5935): the release's park — a no-wake call with a retry, its gate held, parked for a retry that posts later
const CDCOPIES = [
  ['the delivery parks a no-wake notice (the release)', 'park-keeps', /^ {4}if \(noWake && opts\.retry\) opts = \{ \.\.\.opts, retry: null \};\n/m, '', ['ladder'], ['ladder-no-park']],
];
for (const [what, tag, from, to, run, want] of COPIES) {
  let X = null;
  try { X = MJ.load('src/jobs.js', anchored(JSRC, from, to, what), tag); } catch (e) { ok(false, `CONTROL «${what}»: its copy was built`, e.message); continue; }
  const R = await scenes(X.JobManager, run);
  const j = judge(R);
  ok(j.plants.length === 0, `CONTROL «${what}»: every plant of its scenes witnessed in the copy`, j.plants);
  ok(same([...j.red].sort(), [...want].sort()), `CONTROL «${what}» (scenes ${run.join(', ')}): exactly ${want.join(', ')} go red`, j.red);
}
const CDSRC = read('src/server/conversation-deliver.js');
for (const [what, tag, from, to, run, want] of CDCOPIES) {
  let X = null;
  try { X = MJ.load('src/server/conversation-deliver.js', anchored(CDSRC, from, to, what), tag); } catch (e) { ok(false, `CONTROL «${what}»: its copy was built`, e.message); continue; }
  const R = await scenes(JobManager, run, X);
  const j = judge(R);
  ok(j.plants.length === 0, `CONTROL «${what}»: every plant of its scenes witnessed`, j.plants);
  ok(same([...j.red].sort(), [...want].sort()), `CONTROL «${what}» (scenes ${run.join(', ')}): exactly ${want.join(', ')} go red`, j.red);
}

// ════════ §3 B-f576 (主开发 r17004) ════════ A ONE-TIME SCHEDULE WHOSE TIME IS PAST HAS NO NEXT ONE. The release's start (a stopped one resumed after
// its time, a missed one, one that had fired) wrote «scheduled» with no next time: it never fired, and nobody was told. The start is refused by name
// and leaves the record as it was; one whose fire is due keeps its slot; none is created past its time; an old «scheduled» one reads as missed
console.log('§3 a one-time schedule whose time is past: never «scheduled» again');
const USER = { isUser: true }, HOUR = 3600e3;
const kept = (job) => JSON.stringify(job, (k, v) => (k.startsWith('_') ? undefined : v));   // the record as the engine writes it
async function onceScene(JM) {
  const E = engine(`once-${++runN}`, JM), { jm } = E, tried = (job, how = 'start', caller = USER) => { const was = kept(job), a = jm[how](job, { caller }); return { code: a.code || '', ok: !!a.ok, error: a.error || '', same: kept(job) === was, state: job.state }; };
  const at = (name, spec = {}) => mkCron(jm, { name, action: TASK, schedule: { at: Date.now() + HOUR }, ...spec }), gone = (job) => { job.schedule.at = Date.now() - 5000; };
  const row = (job) => { const s = jm.snapshot(job); return { next: s.nextFireAt, passed: s.timePassed === true }; };
  const r = {};
  const stopped = at('stopped'); jm.stop(stopped); r.early = { row: row(stopped) }; gone(stopped);
  r.stopped = tried(stopped); r.agent = tried(stopped, 'start', OWNER); r.restart = tried(stopped, 'restart', OWNER); r.row = row(stopped);
  const missed = at('missed', { catchUp: 'none' }); missed.schedule.at = missed.nextFireAt = Date.now() - 300e3;
  const due1 = at('due'); gone(due1); due1.nextFireAt = due1.schedule.at; r.due = { ...tried(due1), row: row(due1) };
  await jm._cronTick();
  r.fired = { was: due1.state, starts: E.starts.length, ...tried(due1) }; r.missed = { was: missed.state, ...tried(missed) };
  jm._dirty = false; const again = jm._cronTick(), dirty = jm._dirty; await again; r.quiet = { dirty, starts: E.starts.length, states: [due1, missed, stopped].map((x) => x.state) };
  // as the release's start left one: «scheduled», wanted up, no next time
  const old = at('old'); gone(old); old.nextFireAt = null; const m = mark(E);
  await jm._cronTick(); r.old = { state: old.state, up: old.desiredUp, next: old.nextFireAt, ...since(E, m, old.id) };
  const every = at('every', { schedule: { everyMs: 6 * HOUR } }); every.nextFireAt = null; await jm._cronTick(); r.every = { state: every.state, next: every.nextFireAt > Date.now() };
  const back = at('back'), when = back.schedule.at; jm.stop(back); r.back = { answer: !!jm.start(back, { caller: USER }).ok, state: back.state, up: back.desiredUp, next: back.nextFireAt === when, row: row(back) };
  const n0 = jm.jobs.size, c = jm.create({ kind: 'cron', cmd: { argv: ['sh', '-c', 'true'] }, owner: OWN, access: { view: 'group', control: 'session' }, name: 'late', action: TASK, schedule: { at: Date.now() - HOUR } }, OWNER);
  r.create = { code: c.code || '', error: c.error || '', made: jm.jobs.size - n0 };
  return r;
}
const REFUSED = (x) => x.code === 'time-passed' && /its one time has passed/.test(x.error) && x.same;
const ONCE = [
  ['start', 'STOPPED, ITS TIME PASSED, STARTED AGAIN — by a person, by an agent, by an agent\'s restart: refused by name, its record left as it was', (r) => [r.stopped, r.agent, r.restart].every(REFUSED) && r.stopped.state === 'down'],
  ['ended', '…one that was missed and one that had fired, the same', (r) => r.missed.was === 'missed' && REFUSED(r.missed) && r.fired.was === 'done' && r.fired.starts === 1 && REFUSED(r.fired)],
  ['due', '…one whose fire is DUE keeps its slot: answered yes, nothing written, fired once at the tick', (r) => r.due.ok && r.due.same && !r.due.row.passed && r.fired.was === 'done' && r.fired.starts === 1],
  ['row', '…its row says so to the page (no next time, its time passed) — not before its time', (r) => r.row.next === null && r.row.passed && !r.early.row.passed],
  ['old', 'ONE THE RELEASE LEFT «scheduled» with no next time: missed at the next tick, said on its row — no notice, no turn', (r) => r.old.state === 'missed' && r.old.up === false && r.old.next === null && r.old.events.length === 1 && r.old.events[0].alarm && /its one time has passed: it will not run/.test(r.old.events[0].what) && !r.old.told.length],
  ['quiet', '…and one that had fired costs no write at every tick', (r) => r.quiet.dirty === false && r.quiet.starts === 1 && same(r.quiet.states, ['done', 'missed', 'down'])],
  ['create', 'NONE IS CREATED PAST ITS TIME: refused by name, nothing made', (r) => r.create.code === 'time-passed' && /already passed/.test(r.create.error) && r.create.made === 0],
  ['still', 'as ever: one stopped and started BEFORE its time waits for it; a repeating one without a next time gets one', (r) => r.back.answer && r.back.state === 'scheduled' && r.back.up === true && r.back.next && !r.back.row.passed && r.every.state === 'scheduled' && r.every.next],
];
const onceRed = (r) => ONCE.filter(([, , f]) => !f(r)).map(([k]) => k);
const onceReal = await onceScene(JobManager);
for (const [, n, f] of ONCE) ok(f(onceReal), n, onceReal);
const ONCE_COPIES = [
  ['a start past its time taken (the release)', 'once-start', "    if (once) return once === 'due' ? this._startReply(job) : {", "    if (false) return once === 'due' ? this._startReply(job) : {", ['start', 'ended', 'due', 'quiet']],
  ['one whose fire is due refused too', 'once-due', "return once === 'due' ? this._startReply(job) : {", 'return {', ['due']],
  ['an old «scheduled» one left so', 'once-old', "          if (over && job.state !== 'scheduled') continue;   // it fired: done\n", '          if (over) continue;\n', ['old']],
  ['no look at the time in the tick (the release)', 'once-tick', 'const over = !!oneTimeOver(job);', 'const over = false;', ['old', 'quiet']],
  ['one created past its time (the release)', 'once-create', "if (oneTimeOver({ kind: 'cron', schedule: spec.schedule })) return {", 'if (false) return {', ['create']],
  ['its row silent', 'once-row', "const over = oneTimeOver(job) === 'over';", 'const over = false;', ['row']],
];
for (const [what, tag, from, to, want] of ONCE_COPIES) {
  let got = null;
  try { got = onceRed(await onceScene(MJ.load('src/jobs.js', anchored(JSRC, from, to, what), tag).JobManager)); } catch (e) { got = [e.message]; }
  ok(same([...got].sort(), [...want].sort()), `CONTROL «${what}»: exactly ${want.join(', ')} go red`, got);
}

// ════════ §4 B-574d (主开发 r17792) ════════ A TICK WAITS FOR ITS SLOT OFF THE LOOP. Behind each fire the slot it moved is on the disk before the next fire (a
// kill in between would fire it twice): the tick waited for that landing on the hub's loop, as long as the storage took. The writer's own thread holds jobs.json here
console.log('§4 a tick waits for the slot it moved off the loop');
const SW = require('../src/store-writer.js'), WRITERS = [];
/** three schedules due (on the disk as well: a slot read there as moved was written), the tick begun and the first one's record held on the writer's thread, or, `refused`, turned away by the storage.
 *  `boundMs`: how long a tick waits for a landing; `specs`: other schedules, one of them with `missed` was skipped while the last hub ran, one with `ago` is due since then; `more`: what the engine is made with beside;
 *  `tickMs`: a short bound for the ticks alone, from behind the engine's own first landings: its lock is written inside the bound too, and a loaded machine is slower than a short one */
async function slotWorld(JM, name, boundMs, { specs = ['first', 'second', 'third'].map((n) => ({ name: n, action: TASK })), refused = false, more = {}, tickMs = 0 } = {}) {
  const STAND = require('./fixtures/store-stand-writer.cjs').make(path.join(TMP, `stand-${++runN}`)), W = SW.create({ log: { log() { }, warn() { }, error() { } }, workerPath: STAND.path, durableMs: 20000, graceMs: boundMs * 3 }); WRITERS.push(W);
  { const warm = path.join(TMP, `warm-${++runN}.json`); W.dirty(warm, { name: 'warm', produce: () => '{}' }); await W.whenDurable([warm]); }   // (its thread runs: the engine's own first write, the lock, is inside `boundMs` then)
  const E = engine(`${name}-${++runN}`, JM, null, { writer: W, ...more }), crons = specs.map(({ missed, ago, ...c }) => mkCron(E.jm, c));
  for (const [i, c] of crons.entries()) if (specs[i].missed) { c.missedSlot = { at: Date.now() - 3600e3, cause: 'alive' }; (E.jm._catchUpOwed || (E.jm._catchUpOwed = new Set())).add(c.id); } else if (specs[i].ago) c.nextFireAt = Date.now() - specs[i].ago; else due(c);
  const slots = crons.map((c, i) => (specs[i].missed ? c.missedSlot.at : c.nextFireAt));   // (a tick moves them as it begins)
  E.jm._save(); await W.whenDurable([E.jm.file, E.jm.notifsFile]); const past = crons.every((c, i) => specs[i].missed || diskRow(E.dir, c.id).nextFireAt === c.nextFireAt);
  if (tickMs) E.jm._writerBound = () => tickMs;
  let flushed = 0, turns = 0, over = false; const flush = W.flushSync; W.flushSync = (...a) => { flushed++; return flush.apply(W, a); };
  STAND.clearApplied('jobs.json'); if (refused) STAND.failOn('jobs.json', true); else STAND.holdUntil('jobs.json');
  const clock = setInterval(() => { turns++; }, 5), ticks = [E.jm._cronTick()]; ticks[0].then(() => { over = true; });
  const held = await until(() => STAND.applied('jobs.json').includes(refused ? 'fail' : 'hold')) && past; await tick(40);
  const fired = () => E.starts.map((s) => crons.findIndex((c) => (E.jm.jobs.get(s.id) || {}).cronParent === c.id)), saidFired = () => E.jm.events.filter((e) => e.what === 'cron fired: notify').length;
  return { E, W, crons, slots, ticks, fired, saidFired, seen: () => ({ held, flushed, turns, over, fired: fired(), told: E.told.map((t) => t.what) }), let: () => { STAND.unhold('jobs.json'); STAND.failOn('jobs.json', false); },
    end: () => { clearInterval(clock); STAND.unhold('jobs.json'); STAND.failOn('jobs.json', false); W.flushSync = flush; E.jm._unreadStopped = false; E.jm.shutdown(); } };
}
const SLOTS = {
  // the storage holds the first one's record; a second tick comes; a person stops the third; the storage answers
  async slot(JM, boundMs = 20000) {
    const w = await slotWorld(JM, 'slot', boundMs), { jm } = w.E, r = {};
    try {
      r.first = w.seen(); w.ticks.push(jm._cronTick()); await tick(20); r.second = w.seen();
      jm.stop(w.crons[2]); w.let(); await Promise.all(w.ticks); r.after = w.seen();
      r.slots = w.crons.slice(0, 2).map((c) => Number(diskRow(w.E.dir, c.id).nextFireAt) > Date.now()); r.heldAfter = jm._cronHeld || null;
    } finally { w.end(); }
    return r;
  },
  // the engine ends while its tick waits (what shutdown() marks)
  async ended(JM) {
    const w = await slotWorld(JM, 'ended', 20000), r = {};
    try { r.first = w.seen(); w.E.jm._unreadStopped = true; w.let(); await Promise.all(w.ticks); r.after = w.seen(); } finally { w.end(); }
    return r;
  },
  // the storage holds it past the bound: every next fire is held and said to wait, and fires once the record lands
  async bound(JM) {
    const w = await slotWorld(JM, 'bound', 20000, { tickMs: 150 }), { jm } = w.E, r = {};
    try {
      await Promise.all(w.ticks); r.first = w.seen(); r.why = jm._cronHeld;
      const m = mark(w.E); await jm._cronTick(); r.waits = since(w.E, m, w.crons[1].id).events.map((e) => e.what); r.second = w.seen();
      w.let(); for (let i = 0; i < 40 && (jm._cronHeld || w.fired().length < 3); i++) await jm._cronTick(); r.after = w.seen(); r.heldAfter = jm._cronHeld || null;
    } finally { w.end(); }
    return r;
  },
  // the storage refuses it, and the next tick comes while the writer waits before it tries again
  async refused(JM) {
    const w = await slotWorld(JM, 'refused', 20000, { refused: true }), { jm } = w.E, r = {};
    try { await Promise.all(w.ticks); r.first = w.seen(); r.why = jm._cronHeld; const m = mark(w.E); jm._writerBound = () => 150; await jm._cronTick(); r.again = since(w.E, m, w.crons[1].id).events.map((e) => e.what); } finally { w.end(); }
    return r;
  },
  // two reminders, one of them caught up from a slot skipped while the last hub ran, and a task behind them
  async note(JM) {
    const w = await slotWorld(JM, 'note', 20000, { specs: [{ name: 'skipped', action: { type: 'notify', text: 'the skipped one' }, missed: true }, { name: 'note', action: NOTE }, { name: 'task', action: TASK }] }), r = {};
    try { r.first = w.seen(); w.let(); await Promise.all(w.ticks); r.after = w.seen(); } finally { w.end(); }
    return r;
  },
  // the start's one catch-up, a reminder, and no other fire: its slot lands with the tick's last save
  async caught(JM, boundMs = 20000) {
    const w = await slotWorld(JM, 'caught', boundMs, { specs: [{ name: 'skipped', action: NOTE, missed: true }] }), r = {};
    try { r.first = w.seen(); w.let(); await Promise.all(w.ticks); r.after = w.seen(); } finally { w.end(); }
    return r;
  },
  // THE STORAGE REFUSES THE SLOT OF A REMINDER THAT HAS FIRED (its next time is moved: no later tick would name it), one that goes to its person as well; two ticks more; the storage takes it again.
  // `spec`: due an hour ago, or caught up at the start (the tick's last wait)
  async late(JM, spec = { ago: 3600e3 }) {
    const w = await slotWorld(JM, 'late', 20000, { refused: true, specs: [{ name: 'note', action: NOTE, notifyUser: true, ...spec }] }), { jm } = w.E, at = w.slots[0], r = {};
    const now = () => ({ told: w.E.told.slice(), saidFired: w.saidFired(), filed: w.E.filed.slice() });
    try {
      await Promise.all(w.ticks); r.due = dueHM(at); r.at = at; r.why = jm._cronHeld; r.first = now(); jm._writerBound = () => 150; for (let i = 0; i < 2; i++) await jm._cronTick(); r.again = now();
      w.let(); await until(() => w.E.told.some((t) => t.wake === 'reminder'), 10000); r.after = now();
    } finally { w.end(); }
    return r;
  },
  async lateCaught(JM) { return SLOTS.late(JM, { missed: true }); },
  // the same beside a second one of the same owner, both caught up at one start: one notice for the two; and one that is removed while the storage has not answered yet
  async lateMany(JM) {
    const w = await slotWorld(JM, 'late-many', 1500, { specs: ['one', 'two', 'gone'].map((name) => ({ name, action: { ...NOTE, text: `note ${name}` }, missed: true })) }), r = {};
    try { w.E.jm.jobs.delete(w.crons[2].id); await Promise.all(w.ticks); r.held = w.seen().held; r.ids = w.crons.map((c) => c.id); r.told = w.E.told.slice(); r.events = w.E.jm.events.filter((e) => /waits — the jobs record/.test(e.what)).map((e) => e.jobId); } finally { w.end(); }
    return r;
  },
  // two reminders on their way: the one is removed, the other one's content is cleared
  async taken(JM) {
    const r = {};
    for (const [k, act] of [['removed', (jm, c) => jm.jobs.delete(c.id)], ['cleared', (jm, c) => { c.clearedAt = Date.now() + 1; }]]) {
      const w = await slotWorld(JM, `taken-${k}`, 20000, { specs: [{ name: 'note', action: NOTE }] });
      try { act(w.E.jm, w.crons[0]); w.let(); await Promise.all(w.ticks); r[k] = w.seen(); } finally { w.end(); }
    }
    return r;
  },
  // the hub stops while a reminder waits for its slot (the REAL notifier), as server.js does, in one turn of the loop: the exit's first pass, the engine's end, its last pass. Once for an owner that
  // runs, and once for one that has ended
  async stops(JM) {
    const r = {};
    for (const [k, runs] of [['running', true], ['ended', false]]) {
      const posts = [], wakes = [], w = await slotWorld(JM, `stops-${k}`, 20000, { specs: [{ name: 'note', action: NOTE }], more: { real: true, deliver: async (cid) => { posts.push(cid); return { ok: true, lane: 'message' }; }, park: (cid, o) => { wakes.push(o && o.meta && o.meta.wake); return { parked: true }; } } }), { jm } = w.E, x = r[k] = {};
      jm.d.peerReachable = () => runs;
      try {
        x.first = { ...w.seen(), posts: posts.length }; w.let(); w.W.beginExit(); w.W.exitFlush({ only: 'rank0' }); jm.shutdown(); w.W.exitFlush(); x.wakes = wakes; x.owed = jm.wakeOwed(CID).length;
        x.slot = Number(diskRow(w.E.dir, w.crons[0].id).nextFireAt) > Date.now();
        try { x.stash = JSON.stringify(JSON.parse(fs.readFileSync(jm.notifsFile, 'utf8'))).split(NOTE.text).length - 1; } catch (e) { x.stash = e.message; }
        await Promise.all(w.ticks); x.posts = posts.length;
        // the next start, over the same folder
        const armed = [], E2 = engine(path.basename(w.E.dir), JM, (j) => { j.d.onStash = (cid) => armed.push(cid); }, { real: true }); x.next = { owed: E2.jm.wakeOwed(CID).map((n) => n.held.kind), armed: armed.includes(CID) }; E2.jm.shutdown();
      } finally { w.end(); }
    }
    return r;
  },
  // the stop has only been signalled (the hub settles for some seconds, its writer goes on): a failure told in that time, its owner ended
  async signalled(JM) {
    const posts = [], w = await slotWorld(JM, 'signalled', 20000, { specs: [{ name: 'note', action: NOTE }], more: { real: true, deliver: async (cid) => { posts.push(cid); return { ok: true, lane: 'message' }; }, park: () => ({ parked: true }) } }), { jm } = w.E, r = {};
    Object.assign(jm.d, { peerReachable: () => false, resolveAwayFailed: () => { } });
    try {
      const job = jm.jobs.get(w.crons[0].id); w.W.noteSignal(); job.state = 'failed'; jm._notifyOwner(job, { what: 'it failed', wake: 'result' }); job.state = 'scheduled';
      r.held = w.seen().held; r.posts = posts.length; r.kinds = (jm.pendingNotifs.get(CID) || []).map((n) => n.held.kind); r.filed = w.E.filed.map((f) => f.fact);
    } finally { w.end(); }
    return r;
  },
  // the start's tick waits for the first one; meanwhile a person stops and starts the one that is owed a catch-up, and a later fire of it is skipped
  async anew(JM) {
    const w = await slotWorld(JM, 'anew', 20000, { specs: [{ name: 'first', action: TASK }, { name: 'skipped', action: TASK, missed: true }] }), { jm } = w.E, c = w.crons[1], r = {};
    try {
      r.first = w.seen(); jm.stop(c); jm.start(c); w.let(); await Promise.all(w.ticks); r.after = w.seen();
      jm._slotMissed(c, Date.now() - 1000, 'alive'); await jm._cronTick(); r.later = w.seen(); r.owed = !!c.missedSlot;
    } finally { w.end(); }
    return r;
  },
};
const SLOT_ROWS = [
  ['off-loop', 'slot', 'THE STORAGE HOLDS THE SLOT A FIRE MOVED: the hub goes on meanwhile, nothing is flushed on its loop', (r) => r.first.held && !r.first.over && r.first.turns > 0 && r.first.flushed === 0 && r.after.flushed === 0],
  ['law', 'slot', '…and the next schedule due is not fired before that slot is on the disk', (r) => r.first.held && same(r.first.fired, [0])],
  ['one-tick', 'slot', '…nor by the tick that comes meanwhile: it does nothing', (r) => same(r.second.fired, [0])],
  ['landed', 'slot', 'the storage answers: the next one fires, one that was stopped meanwhile does not, each slot on the disk', (r) => same(r.after.fired, [0, 1]) && same(r.slots, [true, true]) && r.heldAfter === null],
  ['ended', 'ended', 'the engine ended while its tick waited: nothing more is fired', (r) => r.first.held && same(r.after.fired, [0])],
  ['bound', 'bound', 'HELD PAST THE BOUND: the next fires are held by the writer\'s own words, one due meanwhile is said to wait, nothing flushed on the loop', (r) => /still held by the storage at the bound/.test(String(r.why)) && same(r.first.fired, [0]) && same(r.second.fired, [0]) && r.second.flushed === 0 && r.waits.length === 1 && /waits — the jobs record is not on disk yet/.test(r.waits[0])],
  ['bound-lift', 'bound', '…and each fires once the record lands', (r) => same(r.after.fired, [0, 1, 2]) && r.heldAfter === null],
  ['refused', 'refused', 'THE STORAGE REFUSES IT: the next fires are held by that refusal, named, also while the writer waits before it tries again', (r) => r.first.held && same(r.first.fired, [0]) && r.why === 'the write failed (EIO)' && r.again.length === 1 && r.again[0].includes(`(${r.why})`)],
  ['note', 'note', 'A REMINDER IS SAID BEHIND ITS SLOT (a kill in between would say it twice, a turn each): nothing while the storage holds it, a caught-up one neither', (r) => r.first.held && !r.first.over && same(r.first.told, [])],
  ['note-once', 'note', '…each once as the slot lands, in their order, and the task behind them starts', (r) => r.after.told.length === 2 && r.after.told[0].endsWith('the skipped one') && r.after.told[1] === NOTE.text && same(r.after.fired, [2])],
  ['caught', 'caught', '…and the start\'s one catch-up the same, with no fire behind it, waited for off the loop as well', (r) => r.first.held && !r.first.over && r.after.flushed === 0 && same(r.first.told, []) && r.after.told.length === 1 && r.after.told[0].endsWith(NOTE.text)],
  ...['late', 'lateCaught'].flatMap((s) => [
    [`${s}-said`, s, `A REMINDER WHOSE SLOT THE STORAGE REFUSES says that it waits, the hour it was due and why, by a notice that starts no turn, and says it once${s === 'late' ? '' : ' (one caught up at a start)'}`, (r) => same(r.first.told.map((t) => [t.what, t.noWake]), [[`its reminder due at ${r.due} waits — the jobs record is not on disk yet (the write failed (EIO)); it is said once the record lands`, true]]) && same(r.again.told, r.first.told)],
    [`${s}-fired`, s, '…its row does not say that it fired before it is said', (r) => r.first.saidFired === 0 && r.again.saidFired === 0 && r.after.saidFired === 1],
    [`${s}-words`, s, '…and once the storage takes it, it is said once, with the hour it was due before its words', (r) => same(r.after.told.slice(r.first.told.length).map((t) => [t.what, t.wake]), [[`(was due at ${r.due}) ${NOTE.text}`, 'reminder']])],
    [`${s}-person`, s, '…to its person as well, in a sentence of its own with that time', (r) => r.first.filed.length === 0 && same(r.after.filed.map((f) => [f.fact, f.words.key, f.words.params]), [['fire', '{text} (was due at {when})', { text: NOTE.text, when: { at: r.at } }]])],
  ]),
  ['late-many', 'lateMany', 'two of one owner that wait: one notice names the two, each its own event; one removed meanwhile is not named', (r) => r.held && same(r.events, r.ids.slice(0, 2)) && r.told.length === 1 && r.told[0].noWake && r.told[0].ownerOnly && r.told[0].what.startsWith('the reminders of 2 of your schedules due meanwhile wait — ') && r.told[0].what.endsWith(`: ${r.ids[0]}, ${r.ids[1]}; each is said once the record lands`)],
  ['taken', 'taken', 'a reminder removed, or its content cleared, while its slot is on its way: nothing of it is said', (r) => r.removed.held && r.cleared.held && same(r.removed.told, []) && same(r.cleared.told, [])],
  ['stops', 'stops', 'THE HUB STOPS while a reminder waits: its slot is moved on the disk, and no post is begun that would die with the process: the words are there in its owner\'s stash', (r) => [r.running, r.ended].every((x) => x.first.held && x.first.posts === 0 && x.slot && x.stash === 1 && x.posts === 0)],
  ['stops-wake', 'stops', '…owed a wake, one that has ended is parked for it', (r) => r.running.owed === 1 && same(r.running.wakes, []) && r.ended.owed === 1 && same(r.ended.wakes, ['reminder'])],
  ['stops-next', 'stops', '…and THE NEXT START, a second engine over that folder, reads them back as owed and arms their hand-over', (r) => [r.running, r.ended].every((x) => same(x.next, { owed: ['hub-stopping'], armed: true }))],
  ['signalled', 'signalled', 'a failure told between the stop\'s signal and the exit: no post that may be cut, the words in the stash, and its person told by name, as behind the floor', (r) => r.held && r.posts === 0 && same(r.kinds, ['hub-stopping']) && same(r.filed, ['away-failed'])],
  ['anew', 'anew', 'a schedule stopped and started again while the start\'s tick waits owes no catch-up: one skipped later is kept for the next start', (r) => r.first.held && same(r.after.fired, [0]) && same(r.later.fired, [0]) && r.owed],
];
const slotReds = (R) => SLOT_ROWS.filter(([, s, , f]) => R[s] && !f(R[s])).map(([k]) => k);
// (the scenes run beside each other, each with a disk of its own, for most of their time is a wait for it; the two copies that hold the loop run alone)
const slotReal = Object.fromEntries(await Promise.all(Object.entries(SLOTS).map(async ([k, f]) => [k, await f(JobManager)])));
for (const [, s, n, f] of SLOT_ROWS) ok(f(slotReal[s]), n, slotReal[s]);
const NEXT = "const L = await wait(this._onDiskAwaited(this.file, 'a schedule\\'s next time'));";
const SLOT_COPIES = [
  ['the slot waited for on the loop (the release)', 'slot-flush', NEXT, "const L = this._onDisk(this.file, 'a schedule\\'s next time');", (JM) => SLOTS.slot(JM, 800), 'slot', ['off-loop']],
  ['the last wait on the loop', 'caught-flush', "const L = await wait(this._onDiskAwaited(this.file, 'the start\\'s catch-ups'));", "const L = this._onDisk(this.file, 'the start\\'s catch-ups');", (JM) => SLOTS.caught(JM, 800), 'caught', ['caught']],
  ['the slot not waited for', 'slot-unwaited', NEXT, 'const L = { ok: true };', SLOTS.slot, 'slot', ['off-loop', 'law', 'one-tick', 'landed']],
  ['a second tick beside the one that waits', 'slot-two-ticks', '    if (this.readOnly || this._tickWaits) return;\n', '    if (this.readOnly) return;\n', SLOTS.slot, 'slot', ['one-tick']],
  ['the engine not asked again behind the wait', 'slot-ended', '        if (ended()) return;\n        if (!L.ok)', '        if (!L.ok)', SLOTS.ended, 'ended', ['ended']],
  ['past the bound the next one fired all the same', 'slot-past-bound', '        if (!L.ok) { notLanded(L.why); return; }', '', SLOTS.bound, 'bound', ['bound']],
  ['the hold never lifted', 'slot-no-lift', ' return false; } this._cronHeld = null; return true; };', ' return false; } return true; };', SLOTS.bound, 'bound', ['bound-lift']],
  ['a refusal told as the storage\'s hold', 'slot-refusal', 'failed: [word(), was].find(', 'failed: [word()].find(', SLOTS.refused, 'refused', ['refused']],
  ['a reminder said at its fire', 'note-at-once', 'if (tells) tells.push({ job, slot, gone, say }); else say();', 'say();', SLOTS.note, 'note', ['note']],
  ['a caught-up one said at its fire', 'note-caught-at-once', "this._fireCron(job, 'boot', L, tells);", "this._fireCron(job, 'boot', L);", SLOTS.caught, 'caught', ['caught']],
  ['the last save\'s reminders forgotten', 'note-forgotten', 'if (owedLanding || tells.length) { this._save(); ride();', 'if (owedLanding || tells.length) { this._save();', SLOTS.caught, 'caught', ['caught']],
  ['one said although it was taken away', 'note-taken', '        if (gone()) return;\n', '', SLOTS.taken, 'taken', ['taken']],
  ['a reminder that waits says nothing (the first form)', 'late-silent', ' this._heldDue(why, [...waiting].filter((t) => !t.gone())); };', ' };', SLOTS.late, 'late', ['late-said']],
  ['…at the tick\'s last wait alone', 'late-silent-last', 'if (!L.ok && !ended()) notLanded(L.why); }', "if (!L.ok) this._cronHeld = L.why || 'not on disk'; }", SLOTS.lateCaught, 'lateCaught', ['lateCaught-said']],
  ['one that was removed named all the same', 'late-gone', '[...waiting].filter((t) => !t.gone())', '[...waiting]', SLOTS.lateMany, 'lateMany', ['late-many']],
  ['its row says «fired» at the fire', 'late-fired', '      if (tells) tells.push({ job, slot, gone, say }); else say();\n', "      this._event(job, 'cron fired: notify'); if (tells) tells.push({ job, slot, gone, say }); else say();\n", SLOTS.late, 'late', ['late-fired']],
  ['a late one that does not say so', 'late-plain', 'now() - slot > LATE_SAY_MS', 'false', SLOTS.late, 'late', ['late-words', 'late-person']],
  ['a post begun as the hub stops', 'note-stops', '    if (this._unreadStopped || this.exiting()) {', '    if (this._unreadStopped) {', SLOTS.stops, 'stops', ['stops', 'stops-wake', 'stops-next']],
  ['a word that the next start hands to nobody', 'note-stops-kind', "held: { kind: 'hub-stopping' }", "held: { kind: 'not-reachable' }", SLOTS.stops, 'stops', ['stops-wake', 'stops-next']],
  ['a kind the next start does not know', 'note-stops-owed', "'rate-floor', 'hub-stopping', 'machine-away'];", "'rate-floor', 'machine-away'];", SLOTS.stops, 'stops', ['stops-wake', 'stops-next']],
  ['a failure told as the hub stops names nobody', 'signalled-person', '      if (!subscriber) this._awayFailure(cid, job, ev, this._lastStashed(cid, job));   // B-2566: …and a FAILURE reaches a person by name, as behind the floor\n', '', SLOTS.signalled, 'signalled', ['signalled']],
  ['its catch-up still owed after a start', 'slot-anew', ' this._catchUpOwed?.delete(job.id);', '', SLOTS.anew, 'anew', ['anew']],
];
const slotCopy = async ([what, tag, from, to, run, scene]) => { try { return slotReds({ [scene]: await run(MJ.load('src/jobs.js', anchored(JSRC, from, to, what), tag).JobManager) }); } catch (e) { return [e.message]; } };
const slotGot = [await slotCopy(SLOT_COPIES[0]), await slotCopy(SLOT_COPIES[1]), ...await Promise.all(SLOT_COPIES.slice(2).map(slotCopy))];
for (const [i, [what, , , , , , want]] of SLOT_COPIES.entries()) ok(same([...slotGot[i]].sort(), [...want].sort()), `CONTROL «${what}»: exactly ${want.join(', ')} go red`, slotGot[i]);
for (const W of WRITERS) { try { W.stop(); } catch { } }
for (const r of copiesCensus(MJ.files, MJ.dir, REPO, { minCopies: COPIES.length + CDCOPIES.length + ONCE_COPIES.length + SLOT_COPIES.length, label: 'B-8228 ' })) ok(r.pass === true, r.name + (r.pass ? '' : ' — ' + r.detail));
report();
