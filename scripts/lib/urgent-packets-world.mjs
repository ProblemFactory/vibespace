// scripts/lib/urgent-packets-world.mjs — THE ONE WORLD of test-urgent-and-packets, test-urgent-packets-line, test-urgent-notices and test-urgent-heard (row B-8c64, lane bl-jobs): one hub over a folder of
// its own, with the real guard, ladder, hand-over, jobs engine, groups engine and watch, and a clock that moves only where a leg moves it (`C.t`; everything here reads Date.now()). As in the product
// (主开发 r19590: a world without these two hid a packet that lost its place): turns nobody typed go ONE AT A TIME on one account, for the guard looks at what the hub knows (`onPicture`), and each turn
// says its word two seconds after its post; and the ledger is written behind the asks, so one that comes before it has landed is held for a moment. No agent program, no server, no network.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratchDir, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import { checker } from './check.mjs';
import { parkLanding } from './park-landing.mjs';   // what the park has at its writer has landed before a leg goes on
const require = createRequire(import.meta.url), REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'), at = (rel) => require(path.join(REPO, rel));
const { ok, report } = checker({ whole: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const A = at('src/spend-authorizer.js'), P = at('src/spend-packets.js'), SG = at('src/server/spend-guard.js'), CD = at('src/server/conversation-deliver.js'), SH = at('src/server/stash-handover.js'), UW = at('src/server/urgent-watch.js'), U = at('src/urgent-model.js');
const KP = at('src/known-picture.js'), RL = at('src/server/resume-line.js'), DWO = at('src/server/delivery-wake.js');
const { JobManager } = at('src/jobs.js'), JM = at('src/job-model.js'), AR = at('src/agent-routes.js'), GE = at('src/server/groups-engine.js'), CG = at('src/channel-groups.js'), SW = at('src/store-writer.js'), { createChannelStore } = at('src/channel-store.js');
const M = mutantCopies('urgent-packets', REPO), src = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const copy = (rel, from, to, why, more = {}) => require(M.write(rel, anchored(src(rel), from, to, why), why.replace(/\W+/g, '-'), more));
/** …with several lines of it changed: [[from, to]…] */
const copyOf = (rel, edits, why) => require(M.write(rel, edits.reduce((s, [from, to]) => anchored(s, from, to, why), src(rel)), why.replace(/\W+/g, '-')));
/** the same file from the same place, unchanged: what a red copy is held against */
const asItIs = (rel) => require(M.write(rel, src(rel), 'as-it-is', { same: true }));
/** a module (the guard's) in every reader's hand is a changed copy for the time of `run` (the guard's lifts are said through that copy, to whoever listens there) */
const inPlace = async (mutant, run, real = SG) => { const was = { ...real }; Object.assign(real, mutant); try { return await run(); } finally { Object.assign(real, was); } };
const quiet = { info() { }, warn() { }, log() { }, error() { } };
// THE SUITE'S OWN CLOCK: everything here reads Date.now(), and it moves only where a leg moves it
const REAL_NOW = Date.now.bind(Date), DAY0 = Date.UTC(2026, 11, 29), C = { t: DAY0 + 6 * HOUR + 9 * MIN }; Date.now = () => C.t;
const hm = (t) => new Date(t).toISOString().slice(11, 16), clock = (h, m) => DAY0 + h * HOUR + m * MIN;
const LIMITS = { perIdentityHour: 200, perIdentityDay: 2000, perInstanceDay: 10000 }, KEY = 'acct-1', WHO = { key: KEY, name: 'Work' };
const caps = (l) => (k) => ({ 'spend.unattendedPerIdentityHour': l.perIdentityHour, 'spend.unattendedPerIdentityDay': l.perIdentityDay, 'spend.unattendedPerInstanceDay': l.perInstanceDay })[k];
/** a day of turns: [[print, n]…], the first of them free again at `first`, then one every `step` */
function used(rows, { first, step = 43 * 1000 }) {
  const all = rows.flatMap(([c, n]) => Array(n).fill(c)), order = all.map((c, i) => [c, (i * 7919) % all.length]).sort((a, b) => a[1] - b[1]).map(([c]) => c);
  const list = order.map((c, i) => ({ at: Math.min(first - DAY + i * step, C.t - HOUR - 1000), reason: 'peer-message', ...(c ? { c } : {}) }));
  return { v: 1, identities: { [KEY]: list }, instance: list.slice(), notices: {}, attended: [] };
}

/** ONE HUB of this suite: the real guard, ladder, hand-over, jobs engine, groups engine and watch over one folder */
let seq = 0;
async function hub(name, { dir = null, todos = null, state = null, limits = LIMITS, convs = 1, mods = {}, notRunning = [], codex = {}, answers = true, word = 2000 } = {}) {   // `codex`: { number of a conversation: what its wrapper serves } · `answers`: false: a wrapper whose word the leg says itself · `word`: how long after its post a turn has ended
  const H = { dir: dir || path.join(scratchDir('urgent-hub'), `${name}-${++seq}`), posts: [], asked: [], logs: [], timers: [], limits: { ...limits }, items: [], off: new Set(notRunning) }; fs.mkdirSync(H.dir, { recursive: true });
  const file = path.join(H.dir, 'spend-budget.json'); if (state && !fs.existsSync(file)) fs.writeFileSync(file, JSON.stringify({ v: 1, seq: 1, budget: state }));
  H.cids = Array.from({ length: convs }, (_, i) => `c0ffee00-0000-4000-8000-${String(i).padStart(12, '0')}`);
  const talk = (i) => ({ claudeSessionId: H.cids[i], backendSessionId: H.cids[i], mode: 'chat', backend: 'claude', name: 'Talk ' + i, _isStreaming: false, pty: {} }); H.frames = [];
  /** …of a Codex: no inbox, a wrapper that takes a frame on its input and says in its own record what it serves. It answers each frame by itself, as a real one does: into the running turn, or behind it */
  const wrapped = (i) => {
    const wid = 'w' + i; fs.mkdirSync(path.join(H.dir, 'session-buffers'), { recursive: true }); fs.writeFileSync(path.join(H.dir, 'session-buffers', wid + '.json'), JSON.stringify({ pid: process.pid, startedAt: C.t, mode: 'chat', backend: 'codex', threadId: H.cids[i], caps: { peerMessage: true, notificationSteer: false, queueVerbs: ['remove', 'steer', 'steer-all'], ...codex[i] } }));   // (what it cannot do it says itself: a list of verbs that names «steer» alone reads as one that steers)
    return { ...talk(i), claudeSessionId: null, backend: 'codex', host: null, socketPath: path.join(H.dir, 'cw-' + wid), _turnStateSeen: true, _turnOpenedAt: C.t - 20 * MIN, _isStreaming: true, pty: { write: (f) => { const m = JSON.parse(String(f)); H.frames.push({ at: C.t, to: H.cids[i], ...m }); if (answers && m.type === 'peer-message') setImmediate(() => H.deliver.settleRpcDelivery(H.cids[i], { ok: true, mode: codex[i].notificationSteer && m.kind === 'notification' ? 'steered' : 'queued', now: C.t })); } } };
  }; H.sessions = new Map(H.cids.map((c, i) => ['w' + i, codex[i] ? wrapped(i) : talk(i)])); for (const c of H.off) H.sessions.delete('w' + H.cids.indexOf(c));
  /** one that did not run runs now: the session list is built, and its row asks what waits there */
  H.runs = async (i) => { H.off.delete(H.cids[i]); const s = talk(i); H.sessions.set('w' + i, s); H.view.summaryFor(s); await H.quiet(); };
  const later = (fn, ms) => { const t = { at: C.t + Math.max(0, ms), fn }; H.timers.push(t); return t; }, never = (t) => { if (t) t.dead = true; };
  const writer = SW.create({ log: quiet, workerPath: 'no-thread-here' }); H.writer = writer;
  const setting = (k) => (k === 'spend.urgentPasses' ? H.passes : caps(H.limits)(k));
  H.guard = SG.create({ dataDir: H.dir, writer, serverSetting: setting, identityOf: () => WHO, onPicture: (facts, how) => KP.known(facts, how), schedule: later, unschedule: never, lockSchedule: () => null, lockUnschedule: () => { }, getUserTodos: () => H.todos, log: (...a) => H.logs.push(a.join(' ')) });
  SG.noteGateWait('ledger-unwritten'); H.guard.flush();   // a hub that was asked already: the first ask of a start books the ledger's places and waits for that landing alone (scripts/lib/ledger-asked.mjs)
  H.todos = todos || { items: [], add(k, o) { const had = o.itemKey && this.items.find((i) => i.itemKey === o.itemKey); if (had) { Object.assign(had, o, { status: 'open' }); return had; } const it = { id: 'ut-' + (this.items.length + 1), sessionKey: k, status: 'open', createdAt: C.t, ...o }; this.items.push(it); return it; }, idsWhere(p) { return this.items.filter(p).map((i) => i.id); }, get(id) { return this.items.find((i) => i.id === id); }, setStatus(id, s, by) { const i = this.get(id); if (i) Object.assign(i, { status: s, resolvedBy: by, resolvedAt: C.t }); }, snapshot() { return { open: this.items.filter((i) => i.status === 'open'), resolved: [] }; } };
  H.answer = async () => ({ ok: true, phase: 'written', elapsedMs: 3 });
  H.deliver = (mods.deliver || CD).create({ dataDir: H.dir, activeSessions: H.sessions, serverSetting: setting, peerMsg: { findPeer: (c) => (H.cids.includes(c) && !H.off.has(c) && !codex[H.cids.indexOf(c)] ? { pid: process.pid, sessionId: c, socketPath: '/made-up/' + c, name: 'Talk' } : null), postToPeer: async (p, text) => { const r = await H.answer(p, text); if (r.ok) { H.posts.push({ at: C.t, to: p.sessionId, text }); const s = [...H.sessions.values()].find((x) => x.claudeSessionId === p.sessionId); if (word !== null) later(() => H.guard.turnSpoke(s), word); } return r; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { const v = H.guard.authorize(q); H.asked.push({ at: C.t, cid: q.cid, reason: q.reason, ok: v.ok, why: v.why || null, loan: v.loan === true }); return v; }, noteSpend: (r) => H.guard.note(r), releaseSpend: (r) => H.guard.release(r), linesUp: (s) => H.guard.linesUp(s), spendStands: (q) => H.guard.yesStands(q), keepSpendHolds: (fn) => H.guard.keepHoldsWhile(fn), reservationState: (rid) => H.guard.reservationState(rid), waitingReservations: () => H.guard.waitingReservations(), renderBatch: AR.renderMsgStash, emitPeerCard: () => { }, log: (...a) => H.logs.push(a.join(' ')), retryClock: { now: () => C.t, setTimeout: later, clearTimeout: never }, onStashChange: () => { try { H.view.changed(); } catch { } } });
  H.watch = (mods.watch || UW).install({ getDeliver: () => H.deliver, getGuard: () => H.guard, getJobs: () => H.jm, getGroups: () => H.groups, getUserTodos: () => H.todos, activeSessions: H.sessions, serverSetting: setting, dataDir: H.dir, now: () => C.t, schedule: later, unschedule: never, log: (l) => H.logs.push(l) });
  Object.assign(UW, { may: (by) => H.watch.may(by), said: (by) => H.watch.said(by), isShown: (id) => H.watch.isShown(id) });   // the ladder, the groups engine and the stash ask the module: that is THIS hub's watch, a changed copy too (else the hub of the leg before answers them)
  H.jm = new (mods.jobs || { JobManager }).JobManager({ dataDir: H.dir, log: (...a) => H.logs.push(a.join(' ')), broadcast: () => { }, notifyUser: () => { }, onStash: () => { try { H.view.changed(); } catch { } }, urgentAsk: (by) => { const v = H.watch.may(by); if (v.ok !== false) H.watch.said(by); return v; }, urgentMay: (by) => H.watch.may(by), urgentShown: (id) => H.watch.isShown(id), parkEndedWake: (c, o) => H.deliver.parkEndedWake(c, o), deliverToConversation: (c, t, o) => H.deliver.deliverToConversation(c, t, o), onRetry: (fn) => H.deliver.onRetry(fn), peerReachable: (c) => H.deliver.peerReachable(c), liveForWake: (c) => H.deliver.liveForWake(c) });
  H.view = (mods.stash || SH).create({ activeSessions: H.sessions, getDeliver: () => H.deliver, getJobs: () => H.jm, broadcastSessions: () => { }, renderMsgStash: (mods.routes || AR).renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 1, log: { log: (l) => H.logs.push(l), warn: (l) => H.logs.push(l) }, now: () => C.t, schedule: later });
  H.store = createChannelStore({ dir: path.join(H.dir, 'channels'), log: quiet });
  H.groups = (mods.groups || GE).create({ store: H.store, dataDir: H.dir, now: () => C.t, paceClock: () => C.t, log: { ...quiet, info: (l) => H.logs.push(l) }, deliver: H.deliver, roster: () => [...H.sessions.values()].map((x) => ({ cid: x.claudeSessionId || x.backendSessionId, name: x.name.replace(' ', '-'), groups: ['tg1'], reachability: null })), groupSetting: () => 'none', userTodos: H.todos });
  if (dir) H.jm._loadNotifs();   // the notices of the run before this one: the engine's own read (its start makes timers and a lock, which nothing here asks)
  H.watch.start();   // as the product does once its engines stand (src/server/jobs-wiring.js)
  H.job = (n = 0) => { const id = `jb-0000000${n}`; if (!H.jm.jobs.get(id)) H.jm.jobs.set(id, { id, kind: 'task', name: 'watch-' + n, state: 'running', owner: { conversation: { id: H.cids[n] } }, access: { view: 'all', control: 'session' }, runs: [], subscribers: [] }); return H.jm.jobs.get(id); };
  /** what is on its way in real time (a landing, a loop turn) comes to its end; the suite's clock stands */
  const turns = async () => { for (let i = 0; i < 3; i++) { await sleep(1); await parkLanding(H.deliver, path.join(H.dir, 'msg-retry.json')); } };
  /** what waits for an ended conversation resumes it: the real line and the real start, over a record that says a restart ended it, and a reopen that opens it here */
  H.resumes = (mod = DWO) => {
    const line = RL.createResumeLine({ start: (e) => e.payload.run(e), log: () => { } }), key = (c) => 'claude:' + c, cidOf = (k) => k.slice(k.indexOf(':') + 1); H.reopened = [];
    const orch = mod.create({ resumeLine: line, getStashHandover: () => H.view, now: () => C.t, sleep: () => Promise.resolve(), log: (...a) => H.logs.push(a.join(' ')), spendGuard: { authorize: (q) => { const v = H.guard.authorize(q); H.asked.push({ at: C.t, cid: q.cid, reason: q.reason, ok: v.ok, why: v.why || null, probe: true }); return v; } }, identityOf: () => WHO, quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => KEY, jobGrantOf: () => ({ granted: false, by: null }),
      seams: { keyOf: (c) => ({ sessionKey: key(c) }), factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/made-up', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: DAY0, endedBy: null, accountId: null }), heldAccountOf: () => null, configAccountOf: () => null, isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }),
        reopen: async (item) => { const c = cidOf(item.sessionKey), i = H.cids.indexOf(c); H.reopened.push({ at: C.t, cid: c }); H.off.delete(c); H.sessions.set('w' + i, talk(i)); return { ok: true, sessionId: 'w' + i }; }, noteResumed: () => { }, markPosting: (c) => H.deliver.markEndedPosting(c), markResumed: (c, f) => H.deliver.markEndedResumed(c, f), inboxOf: () => ({ open: true }), noteLateWake: () => { } } });
    H.deliver.registerEndedWake(Object.assign((c, e) => orch.onEndedWake(c, e), { caseOf: (c) => orch.owedCaseOf(c) }));
  };
  H.quiet = async () => { await turns(); await H.jm.whenNotifsLanded({ timeoutMs: 8000 }); await H.deliver.whenStashOnDisk({ timeoutMs: 8000 }); await writer.durable(file, { timeoutMs: 8000 }); await turns(); };
  H.to = async (t) => { for (;;) { const due = H.timers.filter((x) => !x.dead && !x.done && x.at <= t).sort((a, b) => a.at - b.at)[0]; if (!due) break; C.t = Math.max(C.t, due.at); due.done = true; await due.fn(); await H.quiet(); } C.t = Math.max(C.t, t); };
  H.say = async (text, o = {}, n = 0) => { const r = H.jm.announce(H.job(n), text, o), l = await Promise.race([Promise.all(r.told), sleep(3000).then(() => [])]); await H.quiet(); return U.announceSaid(l[0] || null, { urgent: o.urgent === true, off: r.urgentOff || null }); };
  H.times = (n = 0) => H.posts.filter((p) => p.to === H.cids[n]).map((p) => hm(p.at));
  H.dies = () => { try { SW.storeWriter().flushSync([path.join(H.dir, 'job-notifications.json'), path.join(H.dir, 'msg-retry.json')], { waitedBy: 'the end of a scene' }); } catch { } try { H.deliver.closeRetries(); } catch { } try { H.view.close(); } catch { } H.writer.flushSync([file, path.join(H.dir, 'spend-budget.born.json')], { waitedBy: 'the end of a scene' }); for (const x of H.timers) x.dead = true; try { fs.unlinkSync(path.join(H.dir, 'spend-budget.lock')); } catch { } };
  await H.quiet();
  return H;
}
const busyDay = (H0) => used([[P.printOf('c0ffee00-0000-4000-8000-000000000001'), 1950], [P.printOf('c0ffee00-0000-4000-8000-000000000000'), 30], ['third', 20]], H0 || { first: clock(8, 0) });
const from0609 = () => { C.t = clock(6, 9); };
/** the incident: four announces from 06:09 on, two of them the same words, the limit full until 08:00 */
async function incident(mods = {}, o = {}) {
  from0609(); const H = await hub('incident', { state: busyDay(), convs: 2, mods });
  const said = []; for (const [m, text] of [[9, 'raid on the north base'], [10, 'raid on the north base'], [11, 'the wall is down'], [13, 'two rooms are lost']]) { await H.to(clock(6, m)); said.push(await H.say(text, o)); }
  await H.to(clock(6, 30)); return { H, said };
}
/** a scene that throws is one fault with its place, and the scenes behind it are read all the same; each says how long it took */
const part = async (name, fn) => { console.log(name); const t0 = REAL_NOW(); try { await fn(); } catch (e) { ok(false, `${name}: a scene threw`, String((e && e.stack) || e).split('\n').slice(0, 3).join(' | ')); } console.log(`  (${REAL_NOW() - t0} ms)`); };
const done = () => { Date.now = REAL_NOW; report(); };

export { MIN, HOUR, A, P, SG, CG, U, C, KEY, LIMITS, ok, part, done, src, copy, copyOf, asItIs, inPlace, hm, clock, sleep, SH, UW, CD, KP, used, hub, busyDay, from0609, incident };
