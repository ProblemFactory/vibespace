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

// the clock's landing waits (r10615) and the control's planted writer: ONE text of the law in scripts/lib/park-landing.mjs (主开发 r10825),
// imported here and handed on (this module's suites import them from here, as before)
import { PARK_LANDING_MS, SWG, landingStats, parkLanding, parkSettled, stampsHanded, HOLD_MS, heldParkWriter, SPELL_OPENS, SPELL_ENDS, spellWatch, spellLanding, spellStats } from './park-landing.mjs';
export { PARK_LANDING_MS, SWG, landingStats, parkLanding, parkSettled, stampsHanded, HOLD_MS, heldParkWriter, SPELL_OPENS, SPELL_ENDS, spellWatch, spellLanding, spellStats };
/** THE SHORT SETTLE OF A LEG (behind a notice, a broadcast, a turn's end, a look of the chain). A hand-over writes its claim, posts behind that landing, and says it is done behind the next one, all on the store writer's thread, so a
 *  number of milliseconds is no fact: on a loaded machine the write came later than the look. It ends once the writer owes nothing AND has landed nothing for a whole wait AND no read of a file is on its way: what is owed then is waited for,
 *  and a wait begins anew behind it, 6 ms, for the view gathers its news for 5. A file that cannot be written is waited for once */
const SW1 = require(path.join(REPO, 'src/store-writer.js')).storeWriter(), givenUp = new Set(), landedSoFar = () => SW1.stats().reduce((n, s) => n + s.writes, 0), reading = () => process.getActiveResourcesInfo().some((k) => k.startsWith('FSReq'));
export const settle = async (ms) => {
  for (let wait = ms, was = landedSoFar(), i = 0; i < 200; i++, wait = Math.min(ms, 6)) {
    await sleep(wait);
    const owes = SW1.stats().filter((s) => (s.dirty || s.inflight) && !givenUp.has(s.file)).map((s) => s.file), now = landedSoFar();
    if (!owes.length && now === was && !reading()) return;
    was = now;
    if (owes.length && !(await SW1.whenDurable(owes, { timeoutMs: 5000 }))) for (const f of owes) if (SW1.pending(f)) givenUp.add(f);
  }
};
/** a rig: a stub registry dir (the REAL findPeer over it), a scripted post, a live-session map, a recording guard,
 *  a manual clock for the park's timers (`Deliver`: a patched copy of the deliverer, a red control's) */
export function rig(name, { dataDir = null, pid = process.pid, now0 = 1_700_000_000_000, writer = null, Deliver = CD } = {}) {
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
  async function advance(ms, { landings = true } = {}) { const until = now + ms; while (true) { const due = timers.filter((t) => !t.dead && !t.fired && t.at <= until).sort((a, b) => a.at - b.at)[0]; if (!due) break; now = Math.max(now, due.at); due.fired = true; await due.fn(); if (typeof landings === 'function') await landings(); else if (landings) await parkLanding(deliver, path.join(dir, 'msg-retry.json'), writer); await sleep(0); } now = until; }   // r10615: never past the park's write in flight (landings: false = the old form, the control's)
  let holdSeq = 0, refuse = null, throwAuth = false;
  const deliver = Deliver.create({ dataDir: dir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (c) => PM.findPeer(c, reg), postToPeer: async (p, text, o) => { const r = await answer(p, text, o); if (r.ok) posts.push(text); return r; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (req) => { if (throwAuth) throw new Error('guard down'); authorized.push(req.reason); if (refuse) return { ok: false, why: refuse, detail: refuse + ' reached', retryAfter: 60000, identity: { key: 'acct', name: 'Work' }, limits: { perIdentityHour: 30 } }; return { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'h' + (++holdSeq), reason: req.reason }; },
    noteSpend: (rec) => ledger.push({ reason: rec.reason, hold: rec.hold }), releaseSpend: (rec) => releases.push(rec.hold),
    emitPeerCard: (c, card) => cards.push(card), log: (...a) => logs.push(a.join(' ')), retryClock: clock, ...(writer ? { writer } : {}) });
  deliver.onRetry((ev, c, entry, extra) => { events.push({ ev, cid: c, id: entry.id, extra }); if (ev === 'fell') return false; });
  return { dir, reg, cid, session, sessions, deliver, posts, ledger, releases, authorized, cards, logs, events, clock, advance, timers, setAnswer: (fn) => { answer = fn; }, setRefuse: (w) => { refuse = w; }, setThrow: (b) => { throwAuth = b; }, now: () => now, setNow: (t) => { now = t; }, pid, sockPath };   // setNow (verify r4): the wall clock steps
}
export const NOTIFY = (R, extra = {}) => R.deliver.deliverToConversation(R.cid, 'Background Work · dc-watch finished: 3 new threads', { fromName: 'Background Work · dc-watch', kind: 'notification', spendReason: 'job-notification', retry: { producer: 'test', meta: { jobId: 'jb-1' } }, ...extra });

export function ownerRig(name, { dataDir = null, pid = process.pid, mode = 'chat', clockAt = null, writer = null, Deliver = CD, HandOver = SH, Jobs = JobManager } = {}) {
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
    R.deliver = Deliver.create({ dataDir: dir, activeSessions: R.sessions, serverSetting: () => undefined,
      peerMsg: { findPeer: (c) => PM.findPeer(c, reg), postToPeer: async (p, text) => { R.calls.push(text); if (R.cids.some((c) => R.deliver.retryPeek(c).some((e) => e.inflight))) R.parkCalls++; const r = await answerFor(text, p)(text); if (r.ok) R.posts.push(text); return r; }, postChannelEvent: async () => ({ ok: false }) },
      authorizeSpend: (req) => { if (R.throwAuth) throw new Error('guard down'); R.authorized.push(req.reason); if (R.refuse) return { ok: false, why: R.refuse, detail: R.refuse + ' reached', retryAfter: 60000, identity: { key: 'acct', name: 'Work' }, limits: { perIdentityHour: 30 } }; return { ok: true, identity: { key: 'acct', name: 'Work' }, hold: 'h' + (++holdSeq), reason: req.reason }; },
      noteSpend: (rec) => R.ledger.push({ reason: rec.reason, hold: rec.hold }), releaseSpend: (rec) => R.releases.push(rec.hold),
      emitPeerCard: (c, card) => R.cards.push(card), log: (...a) => R.logs.push(a.join(' ')), retryClock: R.clock, renderBatch: AR.renderMsgStash, onStashChange: () => { }, ...(writer ? { writer } : {}) });
    R.deliver.onRetry((ev, c, e, x) => { R.events.push({ ev, cid: c, id: e.id, extra: x }); return false; });
    R.jm = new Jobs({ dataDir: dir, log: (...a) => R.logs.push(a.join(' ')), broadcast: (t, p) => R.broadcasts.push({ t, p }), notifyUser: (it) => R.foryou.push(it), onStash: () => { },
      deliverToConversation: (c, text, opts) => R.deliver.deliverToConversation(c, text, opts), onRetry: (fn) => R.deliver.onRetry(fn), peerReachable: (c) => R.deliver.peerReachable(c) });
    if (R.job) R.jm.jobs.set(R.job.id, R.job);
    R.view = HandOver.create({ activeSessions: R.sessions, getDeliver: () => R.deliver, getJobs: () => R.jm, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, log: { log: (...a) => R.logs.push(a.join(' ')), warn: (...a) => R.logs.push('WARN ' + a.join(' ')) }, now: () => now, schedule: (fn, ms) => R.clock.setTimeout(fn, ms) });
    return R.deliver;
  };
  R.job = { id: 'jb-aaaa1111', kind: 'task', name: 'dc-discussion-watch', state: 'done', terminalAt: Date.now() - 1000, owner: { conversation: { id: cid } }, access: { view: 'all', control: 'session' }, runs: [] };
  R.mk();
  /** a job notification through the REAL engine (the jobs floor cleared between fires unless told otherwise — a floored one is its own scenario) */
  R.notify = async (what, { keepFloor = false, job = null } = {}) => { R.jm._notifyOwner(job || R.job, { what, at: Date.now() }); await settle(8); if (!keepFloor) R.jm._notifyRate.delete(cid); };
  R.turnEnd = async () => { R.session._isStreaming = false; await R.deliver.noteTurnEnd(R.session); await settle(8); };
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
