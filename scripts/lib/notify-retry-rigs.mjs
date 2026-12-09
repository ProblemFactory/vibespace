// scripts/lib/notify-retry-rigs.mjs — THE RIGS OF test-notify-retry AND OF ITS FAST SIBLING test-notify-retry-landing (主开发 r10713),
// moved WHOLE out of scripts/test-notify-retry.mjs so both files import them and nothing is copied: the ladder's rig (a stub registry,
// a scripted post, a manual clock for the park's timers), the owner's rig (the REAL jobs engine, deliverer and hand-over over one park),
// the clock's landing waits (r10615), the control's planted writer, and the engine's own readers.
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir } from '../scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PM = require(path.join(REPO, 'src/peer-messaging.js'));
const CD = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const JM_MODEL = require(path.join(REPO, 'src/job-model.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
const AR = require(path.join(REPO, 'src/agent-routes.js'));
const { CLEARED_TEXT: CLEARED } = require(path.join(REPO, 'src/record-clear.js'));
// the rigs' own counter — well above the suite's own rigs' (no conversation id of the two ever meets) — and the owner rigs' folder
let seq = 5000;
export const base = path.join(scratchDir('ntr'), 'owner-rigs'); fs.rmSync(base, { recursive: true, force: true }); fs.mkdirSync(base, { recursive: true });
export const serveSock = (p) => { if (fs.existsSync(p)) return; const s = net.createServer((c) => c.destroy()); s.on('error', () => { }); s.listen(p); s.unref(); };

// 主开发 r10614 / r10615 — THE MANUAL CLOCK NEVER RUNS PAST THE PARK's WRITE IN FLIGHT. A post whose claim stamp did not land within
// its own budget (STAMP_BUDGET_MS, 500 ms) is put back, never posted, and the writer's LANDING sends it at the same instant (主开发 r9100 (a)
// / r9153). Twice in one hour on machine 1 (b1ed254a0-20261209071020-both, leg (d); d43379c2a-20261209070931-both, S31) the park's
// writes took 3 to 10 s, and the rigs' manual clock leapt past a stamp still in flight: the ladder shifted, and S31's turn end
// handed over what the park's own timer had put back. So, after each fired timer, WHILE the park's write is at the writer: its
// landing (the deliverer's own word, whenRetryOnDisk), then the landing's own turns (the spell ends and re-arms its frames at that
// same instant) — under a NAMED bound that says what it saw at it. A fast disk waits for nothing. Where a leg needs the posts too
// (S31's two waits), the posts in flight settled after it (the deliverer's settleRetries), under the same bound.
export const PARK_LANDING_MS = 30000;
export const SWG = () => require(path.join(REPO, 'src/store-writer.js')).storeWriter();
/** 主开发 r10713: the landing waits' own tally — how many fired timers asked, how many found the park's write still at the writer and
 *  waited, and their milliseconds in all (said by each file at its end: what the cure costs, measured, never inferred from silence) */
export const landingStats = { asked: 0, waited: 0, ms: 0 };
export async function parkLanding(deliver, parkFile, writer = null) {
  landingStats.asked++;
  if (!(writer || SWG()).pending(parkFile)) return true;
  landingStats.waited++;
  const t0 = Date.now(), landed = await deliver.whenRetryOnDisk({ timeoutMs: PARK_LANDING_MS });
  for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r));   // the landing's own turn: setImmediate(endStampSpell) runs
  landingStats.ms += Date.now() - t0;
  if (!landed) console.log(`  · the park's write was still in flight at the ${PARK_LANDING_MS / 1000} s bound (${Date.now() - t0} ms after the fired timer): the clock goes on`);
  return landed;
}
export async function parkSettled(deliver, parkFile, writer = null) {
  const landed = await parkLanding(deliver, parkFile, writer), n = await deliver.settleRetries(PARK_LANDING_MS);
  if (n < 0) console.log(`  · ${-n} post(s) of the park still in flight at the ${PARK_LANDING_MS / 1000} s bound`);
  return landed && n >= 0;
}
/** THE CONTROL's PLANTED STALL (主开发 r10615): a writer whose NEXT write of the PARK, once armed (stall()), is held in flight for
 *  `holdMs` (past the stamp's own 500 ms budget) and then lands by itself; every other write of the park lands at once (a disk that
 *  stalls, then serves), every other store through the real writer. The stall a loaded disk made, PLACED, never loaded. */
export const HOLD_MS = 600;
export function heldParkWriter(parkFile, holdMs = HOLD_MS) {
  const real = SWG(), st = { owed: null, armed: false, stalling: false, soon: false, waiters: [], steps: [], held: 0, landed: 0 };
  const land = () => {
    const o = st.owed; if (!o) return; st.owed = null;
    try { fs.writeFileSync(parkFile, o.produce(), { mode: 0o600 }); st.landed++; if (o.onWritten) o.onWritten(true); } catch (e) { if (o.onWritten) o.onWritten(false, e); }
    for (const w of st.waiters.splice(0)) w(true);
    for (const s of st.steps.splice(0)) { try { s(); } catch { } }
  };
  const W = {
    dirty(file, opts) {
      if (file !== parkFile) return real.dirty(file, opts);
      st.owed = opts;
      if (st.armed && !st.stalling) { st.armed = false; st.stalling = true; st.held++; setTimeout(() => { st.stalling = false; land(); }, holdMs); }
      else if (!st.stalling && !st.soon) { st.soon = true; setImmediate(() => { st.soon = false; if (!st.stalling) land(); }); }
    },
    pending(file) { return file === parkFile ? !!st.owed : real.pending(file); },
    durable(file, o = {}) {
      if (file !== parkFile) return real.durable(file, o);
      if (!st.owed) return Promise.resolve(true);
      return new Promise((res) => { const t = setTimeout(() => res(false), Number(o.timeoutMs) || 3000); st.waiters.push((v) => { clearTimeout(t); res(v); }); });
    },
    flushSync(names, o) {
      const rest = (names || []).filter((f) => f !== parkFile), r = rest.length ? real.flushSync(rest, o) : { written: [], left: [], ms: 0 };
      if ((names || []).includes(parkFile) && st.owed && !st.stalling) land();   // a disk that serves: the flush lands it now
      const mine = (names || []).includes(parkFile) && st.owed ? [{ file: parkFile, name: 'msg-retry.write', why: 'held in flight by the control (a planted stall)' }] : [];
      return { ...r, left: [...((r && r.left) || []), ...mine] };
    },
    afterLanding(file, step, o) {
      if (file !== parkFile) return real.afterLanding(file, step, o);
      if (!st.owed) return Promise.resolve({ landed: true, value: step() });
      return new Promise((res) => st.steps.push(() => res({ landed: true, value: step() })));
    },
  };
  return { W, st, stall: () => { st.armed = true; } };
}
/** a rig: a stub registry dir (the REAL findPeer over it), a scripted post, a live-session map, a recording guard,
 *  a manual clock for the park's timers */
export function rig(name, { dataDir = null, pid = process.pid, now0 = 1_700_000_000_000, writer = null } = {}) {
  const dir = dataDir || path.join(scratchDir('ntr'), name);
  fs.mkdirSync(dir, { recursive: true });
  const reg = path.join(dir, 'registry'); fs.mkdirSync(reg, { recursive: true });
  const cid = 'c0ffee00-0000-4000-8000-00000000' + String(seq++).padStart(4, '0');
  const sockPath = path.join(dir, 'inbox.sock');
  fs.writeFileSync(path.join(reg, `${pid}.json`), JSON.stringify({ pid, sessionId: cid, messagingSocketPath: sockPath, name: 'Owner', version: '2.1.281' }));
  serveSock(sockPath);
  const posts = [], ledger = [], releases = [], authorized = [], cards = [], logs = [], events = [];
  let answer = () => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 });
  const session = { claudeSessionId: cid, backendSessionId: cid, mode: 'chat', backend: 'claude', name: 'Owner', _isStreaming: true };
  const sessions = new Map([['w1', session]]);
  // the manual clock: `now` is read by the park, timers fire when the test advances it
  let now = now0; const timers = [];
  const clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn, id: timers.length }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  async function advance(ms, { landings = true } = {}) { const until = now + ms; while (true) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); if (landings) await parkLanding(deliver, path.join(dir, 'msg-retry.json'), writer); await sleep(0); } now = until; }   // r10615: never past the park's write in flight (landings: false = the old form, the control's)
  let holdSeq = 0, refuse = null, throwAuth = false;
  const deliver = CD.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (c) => PM.findPeer(c, reg), postToPeer: async (p, text, o) => { const r = await answer(p, text, o); if (r.ok) posts.push(text); return r; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (req) => { if (throwAuth) throw new Error('guard down'); authorized.push(req.reason); if (refuse) return { ok: false, why: refuse, detail: refuse + ' reached', retryAfter: 60000, identity: { key: 'acct', name: 'Work' }, limits: { perIdentityHour: 30 } }; return { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'h' + (++holdSeq), reason: req.reason }; },
    noteSpend: (rec) => ledger.push({ reason: rec.reason, hold: rec.hold }), releaseSpend: (rec) => releases.push(rec.hold),
    emitPeerCard: (c, card) => cards.push(card), log: (...a) => logs.push(a.join(' ')), retryClock: clock, ...(writer ? { writer } : {}) });
  deliver.onRetry((ev, c, entry, extra) => { events.push({ ev, cid: c, id: entry.id, extra }); if (ev === 'fell') return false; });
  return { dir, reg, cid, session, sessions, deliver, posts, ledger, releases, authorized, cards, logs, events, clock, advance, timers, setAnswer: (fn) => { answer = fn; }, setRefuse: (w) => { refuse = w; }, setThrow: (b) => { throwAuth = b; }, now: () => now, setNow: (t) => { now = t; }, pid, sockPath };   // setNow (verify r4): the wall clock steps
}
export const NOTIFY = (R, extra = {}) => R.deliver.deliverToConversation(R.cid, 'Background Work · dc-watch finished: 3 new threads', { fromName: 'Background Work · dc-watch', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'test', meta: { jobId: 'jb-1' } }, ...extra });

export function ownerRig(name, { dataDir = null, pid = process.pid, mode = 'chat', clockAt = null, writer = null } = {}) {
  const dir = dataDir || path.join(base, name + '-' + (++seq)); fs.mkdirSync(dir, { recursive: true });
  const reg = path.join(dir, 'registry'); fs.mkdirSync(reg, { recursive: true });
  const cid = 'c0ffee00-0000-4000-8000-00000000' + String(seq).padStart(4, '0');
  const regFile = path.join(reg, `${pid}.json`);
  const sockPath = path.join(dir, 'inbox.sock');
  fs.writeFileSync(regFile, JSON.stringify({ pid, sessionId: cid, messagingSocketPath: sockPath, name: 'Owner', version: '2.1.281' }));
  serveSock(sockPath);
  const R = { dir, reg, regFile, cid, cids: [cid], sockPath, posts: [], ledger: [], releases: [], authorized: [], cards: [], logs: [], events: [], foryou: [], broadcasts: [], calls: [], parkCalls: 0 };
  R.answers = new Map();   // text fragment → answer fn
  R.answer = (frag, fn) => R.answers.set(frag, fn);
  R.answerAll = (fn) => { R.answers.clear(); R.answers.set('', fn); };
  const answerFor = (text, p) => { for (const [k, fn] of R.answers) if (k && (text.includes(k) || String(p && p.socketPath || '').includes(k))) return fn; return R.answers.get('') || (() => ({ ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5003 })); };
  R.session = { claudeSessionId: cid, backendSessionId: cid, mode, backend: 'claude', name: 'Owner', _isStreaming: mode === 'chat', _turnStateSeen: mode === 'chat' };
  R.sessions = new Map([['w1', R.session]]);
  // B-3dbd (主开发 r6041): each rig's park clock starts BESIDE the real clock at its own creation (the jobs engine reads Date.now() —
  // the job's end, markAck's instant); it started at ONE instant of the suite (NOW_R4), and S13 held only while S1–S12 ran in a second.
  // `clockAt` = a park clock started elsewhere (the red control's old form)
  let now = clockAt != null ? clockAt : Date.now(); const timers = [];
  R.clock = { now: () => now, setTimeout: (fn, ms) => { const t = { at: now + ms, fn }; timers.push(t); return t; }, clearTimeout: (t) => { if (t) t.dead = true; } };
  R.timers = timers; R.now = () => now; R.setNow = (t) => { now = t; };
  R.parkFile = path.join(dir, 'msg-retry.json'); R.writer = writer;
  R.advance = async (ms, { landings = true } = {}) => { const until = now + ms; while (true) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); if (landings) await parkLanding(R.deliver, R.parkFile, writer); await sleep(0); } now = until; };   // r10615 (landings: false = the old form, the control's)
  let holdSeq = 0; R.refuse = null; R.throwAuth = false;
  R.mk = () => {
    R.deliver = CD.create({ dataDir: dir, activeSessions: R.sessions, serverSetting: () => undefined,
      peerMsg: { findPeer: (c) => PM.findPeer(c, reg), postToPeer: async (p, text) => { R.calls.push(text); if (R.cids.some((c) => R.deliver.retryPeek(c).some((e) => e.inflight))) R.parkCalls++; const r = await answerFor(text, p)(text); if (r.ok) R.posts.push(text); return r; }, postChannelEvent: async () => ({ ok: false }) },
      authorizeSpend: (req) => { if (R.throwAuth) throw new Error('guard down'); R.authorized.push(req.reason); if (R.refuse) return { ok: false, why: R.refuse, detail: R.refuse + ' reached', retryAfter: 60000, identity: { key: 'acct', name: 'Work' }, limits: { perIdentityHour: 30 } }; return { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'h' + (++holdSeq), reason: req.reason }; },
      noteSpend: (rec) => R.ledger.push({ reason: rec.reason, hold: rec.hold }), releaseSpend: (rec) => R.releases.push(rec.hold),
      emitPeerCard: (c, card) => R.cards.push(card), log: (...a) => R.logs.push(a.join(' ')), retryClock: R.clock, renderBatch: AR.renderMsgStash, onStashChange: () => { }, ...(writer ? { writer } : {}) });
    R.deliver.onRetry((ev, c, e, x) => { R.events.push({ ev, cid: c, id: e.id, extra: x }); return false; });
    R.jm = new JobManager({ dataDir: dir, log: (...a) => R.logs.push(a.join(' ')), broadcast: (t, p) => R.broadcasts.push({ t, p }), notifyUser: (it) => R.foryou.push(it), onStash: () => { },
      deliverToConversation: (c, text, opts) => R.deliver.deliverToConversation(c, text, opts), onRetry: (fn) => R.deliver.onRetry(fn), peerReachable: (c) => R.deliver.peerReachable(c) });
    if (R.job) R.jm.jobs.set(R.job.id, R.job);
    R.view = SH.create({ activeSessions: R.sessions, getDeliver: () => R.deliver, getJobs: () => R.jm, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log: (...a) => R.logs.push(a.join(' ')), warn: (...a) => R.logs.push('WARN ' + a.join(' ')) }, now: () => now, schedule: (fn, ms) => R.clock.setTimeout(fn, ms) });
    return R.deliver;
  };
  R.job = { id: 'jb-aaaa1111', kind: 'task', name: 'dc-discussion-watch', state: 'done', terminalAt: Date.now() - 1000, owner: { conversation: { id: cid } }, access: { view: 'all', control: 'session' }, runs: [] };
  R.mk();
  /** a job notification through the REAL engine (the jobs floor cleared between fires unless told otherwise — a floored one is its own scenario) */
  R.notify = async (what, { keepFloor = false, job = null } = {}) => { R.jm._notifyOwner(job || R.job, { what, at: Date.now() }); await sleep(8); if (!keepFloor) R.jm._notifyRate.delete(cid); };
  R.turnEnd = async () => { R.session._isStreaming = false; await R.deliver.noteTurnEnd(R.session); await sleep(8); };
  R.reboot = () => { try { R.deliver.closeRetries(); } catch { } for (const t of timers) t.dead = true; now += 5000; R.mk(); };   // a restart takes seconds (RestartSec=5)
  R.parkId = () => (R.deliver.retryPeek(cid)[0] || {}).id;
  R.file = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'msg-retry.json'), 'utf-8')); } catch { return {}; } };
  return R;
}
export const OK_R4 = () => ({ ok: true, phase: 'written', elapsedMs: 120 });

export function engineState(R, id) {
  const e = R.deliver.retryPeek(R.cid).find((x) => x.id === id);
  if (e) return e.inflight ? 'inflight' : e.ho ? 'claimed' : e.maybeDelivered ? 'maybeDelivered' : String(e.text).includes(CLEARED) ? 'cleared' : 'waiting';
  const fell = R.events.find((x) => x.ev === 'fell' && x.id === id);
  if (fell) return fell.extra.evicted ? 'evicted' : fell.extra.expired ? 'expired' : 'stashed';
  if (R.events.some((x) => x.ev === 'delivered' && x.id === id)) return 'landed';
  return 'vanished';
}
export const parkCharged = (R) => R.ledger.filter((l) => l.reason === 'job-notification').length;
export const parkPosts = (R) => R.parkCalls;
export const eng = (R, id, { minus = 0 } = {}) => ({ state: engineState(R, id), posts: parkPosts(R) - minus, charges: parkCharged(R) - minus });   // minus: an earlier entry of the rig that posted + charged on its own
