#!/usr/bin/env node
// test-handover-claimed-words — A HAND-OVER PASSES BY WHAT ANOTHER ANSWER HOLDS (主开发 r15703, lane bl-fleet; the law of src/turn-carry.js).
// Words told by an answer whose confirm is still to come are CLAIMED (`ho: 'carry'`): the typed turn's own drains passed them by, a hand-over
// took them all the same — the agent read one message twice and one more turn was billed. FAST, in-process: the REAL routes (the answer, its
// confirm), the REAL deliverer, jobs engine, hand-over view and resume line over scratch folders; each file through a writer of its own, so a
// KILL is a kill. The bound of a claim (five minutes) is ended as its own timer ends it; the looks of thirty seconds are run by hand.
//   ① the order «told by an answer, then a hand-over», for a message of the list and for a job's notice, on each road — the press, the automatic
//     one after a turn, the one of a resumed conversation: nothing is posted, no unit is asked of the spend gate, the strip still counts it, the
//     answer's mark stands. CONFIRMED: told once, no unit. LOST (nobody confirmed it): the words are free and handed once, one unit. THE HUB
//     KILLED in between: the same. RED, each road and store: the release's list of what a hand-over takes — told again, one unit too many
//   ② a parked delivery an answer holds: not taken, and handed once when that answer is lost (its RED: the park's own filter cut)
//   ③ what is free beside it goes, alone, under one unit; the press and the strip say how many stay; the owed wake of a job's notice leaves the
//     held one too — and comes back for it once that answer is lost, once
//   ④ a road that goes by itself COMES BACK for what it left: the automatic one, the owed one (all of it held), the wake of an ended
//     conversation; refused by name, it is not asked again. REDS: each ends there — nobody hands the words over
//   ⑤ the mark of the answer stays its own: a press meanwhile frees nothing, and the sender is told that the words had gone out once
//   ⑥ a resumed conversation: a peer's wake is taken with the held words left out; at its last door, words the resumed session's own answer
//     carries are not posted again, no failure is said, its window says what it was resumed for, and its job's log that it was; that answer
//     lost: handed once. REDS: the wake refused; a failure said on a window where nothing failed; a window that says nothing; «was not resumed» in the job's log; nobody comes back
//   ⑦ coming back costs nothing it should not (the unit's second read): a frame the agent hands back is not posted again while another word is
//     looked after, by the look or after a press, nor once an answer has told it; a frame that may have landed is not posted again; the word a frame
//     comes back for fits it first, what does not fit rides the next prompt; a press on its way ends neither the looks nor a turn's end's care; looks that have stepped out are
//     brought forward; only what a road passed by is come back for, never what a later answer holds; a conversation
//     that runs and takes no post is looked at twelve times, not for ever. REDS: each rule cut
//   ⑧ the join with the spend ledger (B-574d): a hand-over refused only because the gate cannot judge yet is asked again at that hold's lift —
//     and what an answer holds is left to it there too, and come back for: the automatic one, a look for what was left, a look for a job's
//     notice (also when that notice has gone by the lift), a start that answered after its bound (that answer lost, or confirmed before the
//     lift; or a turn's end hands the word over at that very lift, or fails to). TWO LIFTS IN A ROW with the same words left: each look asks
//     the gate as any other, and one lost answer gives ONE post, never one a lift. A look held beside a notice the agent handed
//     back leaves that notice's own quiet standing, and a late start whose message is taken back in that wait hands nothing over (主开发 r16751). REDS: each half cut
// Run: node scripts/test-handover-claimed-words.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { roomyDoors } from './lib/door-budget.mjs';
import { parkLanding } from './lib/park-landing.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('hoclaimed');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const SP = 'src/server/stash-handover.js', WP = 'src/server/delivery-wake.js';
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js')), SH = require(path.join(REPO, SP)), DWO = require(path.join(REPO, WP));
const RL = require(path.join(REPO, 'src/server/resume-line.js')), AR = require(path.join(REPO, 'src/agent-routes.js')), TC = require(path.join(REPO, 'src/turn-carry.js'));
const SG = require(path.join(REPO, 'src/server/spend-guard.js'));   // the lift of a hold that refused (noteGateFree)
const JM_MODEL = require(path.join(REPO, 'src/job-model.js')), { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const SWM = require(path.join(REPO, 'src/store-writer.js')), STAND = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(ROOT, 'stand'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** a FACT waited for, never a margin; the bound is a scene that did not form, by name */
const until = async (fact, what, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) throw new Error(`NOT FORMED: ${what}`); await sleep(2); } };
const readJson = (dir, f) => { try { return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { return null; } };

const CID = 'eeeeeeee-0000-4000-8000-000000000001', WID = 'w-beta', TOKEN = 'vsst_' + 'beta-claimed';
const MIN = 60e3, PAGE = { 'sec-fetch-site': 'same-origin' };
let seq = 0;
const dirOf = (tag) => { const d = path.join(ROOT, `${tag}-${++seq}`); fs.mkdirSync(path.join(d, 'jobs'), { recursive: true }); return d; };

/** ONE HUB PROCESS over `dir`: `S` / `W` = the hand-over view and the resume's start (the REAL ones, or a red copy); `c` = the clock two processes share */
function hub(dir, { S = SH, W = DWO, J = JobManager, c = { now: Date.now() }, bound = null, slow = 0 } = {}) {   // `bound`: the resume line's bound of one start, ms; `slow`: a machine whose timers run this much late, ms
  c.timers = []; let near = 0;   // the looks of under a second that are armed and have not begun
  const writer = roomyDoors(SWM.create({ workerPath: STAND.path, log: { warn() { }, log() { }, error() { } } }), STAND);
  const sessions = new Map(), inbox = new Set(), posts = [], units = [], logs = [], later = [], wakes = [], windowLines = [], gate = { refuse: false, unjudged: false, misses: false, unsure: null, hold: null, held: false }, groups = { pending: 0 };
  const log = (...a) => logs.push(a.join(' '));
  const retryClock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + ms, fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  const deliver = DELIVER.create({
    dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock, log, renderBatch: AR.renderMsgStash, writer,
    peerMsg: { findPeer: (cid) => (inbox.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { if (gate.hold) { gate.held = true; await gate.hold; } if (gate.unsure) { posts.push(text); return { ok: false, reason: gate.unsure, phase: 'write', transient: true, elapsedMs: 5000 }; } if (gate.misses) return { ok: false, reason: 'timeout', phase: 'connect', transient: true, elapsedMs: 5000 }; posts.push(text); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: ({ reason }) => { units.push(reason); if (gate.unjudged) return { ok: false, why: 'ledger-unwritten', reason: 'the record of turns nobody typed is not on disk yet', identity: { key: 'slot-1', name: 'Personal' } }; return gate.refuse ? { ok: false, why: 'hour-cap', reason: 'the hour is spent', identity: { key: 'slot-1', name: 'Personal' }, limits: { perIdentityHour: 1 } } : { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: `h${units.length}` } }; },
    noteSpend: () => { }, releaseSpend: () => { },
  });
  const jm = new J({ dataDir: path.join(dir, 'jobs'), writer, log, broadcast: () => { }, notifyUser: () => { } });
  jm.init(); for (const t of jm._timers || []) { clearInterval(t); clearTimeout(t); } jm._timers = [];
  const ge = { reportsForTurn: (cid, { preview = false } = {}) => (preview ? { pending: Array.from({ length: groups.pending }, (_, i) => ({ group: 'g-1', name: 'a made-up group', n: i })), text: '', marks: [] } : { text: '', marks: [] }) };
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => jm, getGroups: () => ge, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, handoverLandMs: 2000, writer, log: { log, warn: log }, now: () => c.now, dataDir: dir,
    schedule: (fn, ms) => { if (ms < 1000) { near++; const t = setTimeout(() => { near--; fn(); }, ms + slow); t.unref?.(); return t; } later.push({ fn, ms }); return null; } });   // its own looks of a second and more: kept, run by `looks`
  deliver.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
  deliver.registerOwedWake('test-claimed', { render: () => ({ text: '', kind: 'peer', fromName: 'a stand-in' }), fell: () => true, cancelled: () => { } });
  deliver.onRetry((ev, cid, e, x) => { if (ev !== 'wake') return; wakes.push({ outcome: x.outcome, code: x.code, why: x.why }); jm._onRetryEvent(ev, cid, e, x); });   // the job's log hears a wake's end as in the hub
  const routes = {}, on = (verb) => (p, h) => { routes[`${verb} ${p}`] = h; };
  const app = { get: on('GET'), post: on('POST'), put() { }, delete() { }, use() { } };
  AR.setupAgentRoutes({ app, activeSessions: sessions, tasks: { groupsForSession: () => [], _persistRescueLine: () => '', backlogNudgeFor: () => '' },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { }, dropNotices() { } }, SessionStatusManager: { renderNotices: () => '', renderNotice: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver, getGroups: () => null });
  view.register(app);
  const call = (route, { headers = {}, body = {}, params = {} } = {}) => new Promise((resolve, reject) => {
    const l = console.log, w = console.warn; console.log = console.warn = log;
    let code = 200; const res = { json: (o) => resolve({ status: code, ...(o || {}) }), status: (x) => { code = x; return res; }, setHeader() { } };
    try { Promise.resolve(routes[route]({ headers, body, params, query: {} }, res)).catch(reject); } catch (e) { reject(e); } finally { console.log = l; console.warn = w; }
  });
  const H = { dir, c, deliver, view, jm, sessions, inbox, posts, units, logs, later, wakes, windowLines, gate, groups, reopens: 0, atReopen: async () => { } };
  H.goLive = (more = {}) => { const s = { claudeSessionId: CID, backendSessionId: CID, name: 'beta', mode: 'chat', backend: 'claude', agentToken: TOKEN, cwd: ROOT, _isStreaming: false, _toolsIntroSeen: true, _mgrIntroSeen: true, ...more }; sessions.set(WID, s); inbox.add(CID); return s; };
  H.ends = () => { sessions.delete(WID); inbox.delete(CID); };
  /** the turn's own answer: what the REAL prompt route tells the agent, its marks waiting for the confirm */
  H.answer = () => call('GET /api/agent/prompt-context', { headers: { authorization: `Bearer ${TOKEN}`, 'x-vibespace-confirm': '1' } });
  H.confirm = (delivery) => call(`POST ${TC.CONFIRM_ROUTE}`, { headers: { authorization: `Bearer ${TOKEN}` }, body: { delivery } });
  H.press = () => call('POST /api/sessions/:id/stash/hand-over', { headers: PAGE, params: { id: WID } });
  H.landed = async () => { await deliver.whenStashOnDisk({ timeoutMs: 8000 }); await deliver.whenRetryOnDisk({ timeoutMs: 8000 }); await jm.whenNotifsLanded({ timeoutMs: 8000 }); await new Promise((r) => setImmediate(r)); };
  /** nothing is armed for now and nothing is on its way (主开发 r18945: a count read right behind a lift asked neither, and a slow machine had not begun the look yet: a look, once begun, is in flight in the same step) */
  H.quiet = () => until(() => near === 0 && view.inFlightCount() === 0, 'the looks armed for now have begun, and the hand-overs in flight are over').then(H.landed);
  H.looks = async () => { const n = later.length; for (const t of later.splice(0)) await t.fn(); await sleep(5); await H.quiet(); return n; };
  H.advance = async (ms) => { const to = c.now + ms; for (;;) { c.timers.sort((a, b) => a.at - b.at); const t = c.timers[0]; if (!t || t.at > to) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await sleep(2); await parkLanding(deliver, path.join(dir, 'msg-retry.json'), writer); } c.now = to; await sleep(2); await H.quiet(); };
  H.turnEnds = async () => { await deliver.noteTurnEnd(sessions.get(WID)); await H.quiet(); };
  H.strip = () => { const s = sessions.get(WID); const f = s ? view.summaryFor(s) : null; return s ? (f ? f.count : 0) : ((view.waitingAll()[CID] || {}).n || 0); };
  // the REAL resume line and start; the reopen is a stand-in session that comes up
  const orch = W.create({
    resumeLine: RL.createResumeLine({ start: (e) => e.payload.run(e), log, ...(bound ? { startBoundMs: bound } : {}) }), getStashHandover: () => view, now: () => c.now, log, sleep: () => Promise.resolve(),
    seams: {
      keyOf: () => ({ sessionKey: 'claude:' + CID }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), noteResumed: (sid, line) => { windowLines.push(line); },
      factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: c.now - MIN, endedBy: null, accountId: null }),
      reopen: async () => { H.reopens++; H.goLive(); await H.atReopen(); return { ok: true, sessionId: WID }; },
      markPosting: (cid) => deliver.markEndedPosting(cid), markResumed: (cid, f) => deliver.markEndedResumed(cid, f), inboxOf: (cid) => ({ open: inbox.has(cid) }), noteLateWake: (cid, e, x) => deliver.noteLateWake(cid, e, x), forgetLateStart: (cid, e) => deliver.forgetLateStart(cid, e),
    },
    spendGuard: { authorize: () => ({ ok: true }) }, identityOf: () => ({ key: 'slot-1', name: 'Personal' }), quotaVerdictFor: () => ({ usable: true }), usageCacheKeyFor: () => 'k-1', jobGrantOf: () => ({ granted: false, by: null }),
  });
  deliver.registerEndedWake((cid, e) => orch.onEndedWake(cid, e));
  H.owed = () => deliver.endedEntries(CID).length;
  H.kill = () => { try { writer.stop(); } catch { /* ends */ } for (const t of c.timers.splice(0)) void t; };   // nothing it still owes lands after
  return H;
}
/** the three stores, one word each: how it is put there, and the mark it carries now */
const STORES = {
  message: { put: (H, w, more = {}) => { H.deliver.stashFor(CID, { source: 'agent', kind: 'peer', fromName: 'alpha', text: w, ...more }); }, all: (H) => H.deliver.stashEntries(CID), file: (dir) => (readJson(dir, 'msg-stash.json') || {})[CID] || [] },
  notice: { put: (H, w, more = {}) => { const q = H.jm.pendingNotifs.get(CID) || []; q.push({ jobId: 'jb-' + w.toLowerCase(), jobName: 'nightly', text: w, ts: Date.now() + q.length, urgency: 'low', ...more }); H.jm.pendingNotifs.set(CID, q); H.jm._saveNotifs(); }, all: (H) => H.jm.pendingNotifs.get(CID) || [], file: (dir) => (readJson(path.join(dir, 'jobs'), 'job-notifications.json') || {})[CID] || [] },
};
const oneOf = (list, w) => list.find((e) => e && String(e.text || '').includes(w)) || null;
const times = (list, w) => list.filter((t) => String(t).includes(w)).length;
/** the answer nobody confirmed, at its bound: the claim book's own end (its timer is five minutes) */
const lost = (session) => { for (const p of Object.values(session._carry || {})) p.claims.end('bound'); };
/** each road: `go` asks for its hand-over once (again after the words were freed); `again` = whatever this road still does by itself afterwards;
 *  `back` = the reason of the look that comes back for what it left */
const ROADS = {
  press: { reason: 'stash-handover', go: (H) => H.press(), again: async () => { } },
  turn: { reason: 'stash-retry', back: 'stash-reachable', go: async (H) => { H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); return null; }, again: (H) => H.looks() },
  resumed: { reason: 'job-notification', go: async (H) => { if (!H.owed() && !H.sessions.has(WID)) H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', meta: { jobId: 'jb-nightly', jobName: 'nightly' } }); await H.advance(3 * MIN); return null; }, again: (H) => H.advance(3 * MIN) },
};
/** ONE SCENE: the word is told by an answer; the road asks; the answer ends as `end` says; the road asks again */
async function scene({ road, store, end, S = SH, W = DWO }) {
  const T = STORES[store], R = ROADS[road], word = 'WORD-ONE', dir = dirOf(`${road}-${store}-${end}`), c = { now: Date.now() };
  let H = hub(dir, { S, W, c });
  const all = [H];
  try {
    const s = H.goLive(); T.put(H, word);
    const a = await H.answer(), mark = (oneOf(T.all(H), word) || {}).ho;
    if (!String(a.context || '').includes(word) || !a.delivery || mark !== 'carry') throw new Error(`NOT FORMED: the answer tells the word and holds it (${road}, ${store}): ${JSON.stringify({ mark, delivery: !!a.delivery })}`);
    if (road === 'resumed') H.ends();
    const strip0 = H.strip(), r = await R.go(H); await H.quiet();
    const during = { posts: H.posts.length, units: H.units.length, mark: (oneOf(T.all(H), word) || {}).ho || null, strip: H.strip() === strip0 && strip0 === 1, code: r ? `${r.status}/${r.code}/${r.claimed}` : null, tells: JSON.stringify(r || {}).includes(word), reopens: H.reopens, owed: H.owed() };
    if (end === 'confirmed') { const k = await H.confirm(a.delivery); if (k.status !== 200) throw new Error(`NOT FORMED: the confirm is taken: ${JSON.stringify(k)}`); }
    if (end === 'lost') lost(s);
    if (end === 'killed') {
      await H.landed(); const onDisk = (oneOf(T.file(dir), word) || {}).ho;
      if (onDisk !== mark && during.posts === 0) throw new Error(`NOT FORMED: the claim is in the file at the kill (${onDisk})`);
      H.kill(); TC._newProcess(); H = hub(dir, { S, W, c }); all.push(H); if (road !== 'resumed') H.goLive();
    }
    if (road === 'turn' && end !== 'killed') await R.again(H); else await R.go(H);   // the armed one looks again by itself; a restart loses an arm (the next prompt arms it)
    await H.quiet();
    const posts = () => all.reduce((n, h) => n + times(h.posts, word), 0), units = () => all.flatMap((h) => h.units);
    const after = { posts: posts(), units: units().join(), left: T.all(H).length };
    await R.again(H); await R.go(H); if (H.sessions.has(WID)) await H.turnEnds(); await R.again(H); await H.quiet();
    return { during, after, end: { posts: posts(), units: units().join(), left: T.all(H).length }, told: 1 + posts(), journal: all.reduce((n, h) => n + times(h.logs, word), 0), wakes: all.flatMap((h) => h.wakes).map((w) => w.outcome).join() };
  } finally { for (const h of all) { try { h.deliver.closeRetries(); } catch { /* ends */ } h.kill(); } TC._newProcess(); }
}
const run = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name}: ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 3).join(' ')); } };

const FREE = 'free = (e) => !!e && !e.ho;', FREE_X = 'free = (e) => !!e;';   // the release: a hand-over takes a claimed word too
const AGAIN = '    const again = !!r && (r.ok || r.code === \'in_flight\') && comeBack(cid, passed);';   // the automatic one's own come-back
const TAKES_ALL = copyOf(SP, [[FREE, FREE_X]], 'a hand-over takes what an answer holds');
const NAMES = { press: 'the press', turn: 'the automatic one after a turn', resumed: 'the one of a resumed conversation' }, WHAT = { message: 'a message of the list', notice: 'a job\'s notice' };

console.log('① told by an answer, then a hand-over: each road, both stores');
for (const road of ['press', 'turn', 'resumed']) for (const store of ['message', 'notice']) {
  const held = (d) => d.posts === 0 && d.units === 0 && d.mark === 'carry' && d.strip && d.reopens === 0 && (road !== 'press' || d.code === '409/in_flight/1') && !d.tells && d.owed === (road === 'resumed' ? 1 : 0);
  const once = (x, reason) => x.posts === 1 && x.units === reason && x.left === 0;
  if (road !== 'resumed') await run(`${road}, ${store}, confirmed`, async () => {   // an ended conversation confirms nothing: its words' own turn is over
    const x = await scene({ road, store, end: 'confirmed' });
    ok(held(x.during) && x.end.posts === 0 && x.end.units === '' && x.end.left === 0 && x.told === 1 && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: held by the answer — nothing posted, no unit asked, the strip as it was; CONFIRMED: told once, no unit`, x);
  });
  await run(`${road}, ${store}, lost`, async () => {
    const x = await scene({ road, store, end: 'lost' });
    ok(held(x.during) && once(x.after, ROADS[road].back || ROADS[road].reason) && once(x.end, ROADS[road].back || ROADS[road].reason) && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: the answer LOST — the words are free and handed ONCE, one unit (${ROADS[road].back || ROADS[road].reason})`, x);
  });
  await run(`${road}, ${store}, killed`, async () => {
    const x = await scene({ road, store, end: 'killed' });
    ok(held(x.during) && once(x.after, ROADS[road].reason) && once(x.end, ROADS[road].reason) && x.journal === 0, `${NAMES[road]}, ${WHAT[store]}: the hub KILLED before the confirm — the next one frees the words and hands them ONCE, one unit`, x);
  });
  await run(`${road}, ${store}, red`, async () => {
    const x = await scene({ road, store, end: road === 'resumed' ? 'lost' : 'confirmed', S: TAKES_ALL });
    ok(x.during.posts === 1 && x.during.units === 1 && x.during.mark !== 'carry' && x.told === 2, `RED CONTROL (${NAMES[road]}, ${WHAT[store]}: the release's list of what it takes): told twice, one unit billed while the answer was on its way`, x);
  });
}

await run('① the refusal', async () => {
  const red = (await scene({ road: 'press', store: 'message', end: 'confirmed', S: copyOf(SP, [["}, 'passed', { value: passed });", "}, 'passed', { value: passed, enumerable: true });"]], 'the refusal carries what it passed by') })).during;
  ok(red.tells && red.posts === 0 && red.code === '409/in_flight/1', 'RED CONTROL (the refusal carries what it passed by): the page is sent the waiting words themselves with the press\'s answer', red);
});

await run('① the journal', async () => {
  const red = await scene({ road: 'turn', store: 'message', end: 'confirmed', S: copyOf(SP, [[AGAIN, `${AGAIN} for (const e of passed) log.log?.(\`[stash] left for later: \${e.text}\`);`]], 'the journal names the words passed by') });
  ok(red.end.posts === 0 && red.journal > 0, 'the scenes above: no journal line holds a waiting word; RED CONTROL (a line that names what was passed by): it does', { journal: red.journal });
});

console.log('② a parked delivery an answer holds');
await run('② the park', async () => {
  const go = async (S) => {
    const H = hub(dirOf('park'), { S });
    try {
      const s = H.goLive(); H.gate.misses = true;
      await H.deliver.deliverToConversation(CID, 'WORD-PARKED', { kind: 'peer', spendReason: 'peer-message', fromName: 'alpha', retry: { producer: 'test-claimed', meta: {} } });
      H.gate.misses = false; await H.landed(); H.units.length = 0;
      const a = await H.answer(), at = H.deliver.retryPeek(CID)[0] || {};
      if (!String(a.context || '').includes('WORD-PARKED') || at.ho !== 'carry') throw new Error(`NOT FORMED: the answer tells the parked words and holds them: ${JSON.stringify({ ho: at.ho || null, n: H.deliver.retryPeek(CID).length })}`);
      const r = await H.press(); await H.quiet();
      const during = { posts: H.posts.length, units: H.units.length, code: `${r.code}/${r.claimed}`, mark: (H.deliver.retryPeek(CID)[0] || {}).ho || null };
      lost(s); const r2 = await H.press(); await H.quiet(); await H.advance(90 * MIN);
      return { during, second: r2.ok === true, posts: times(H.posts, 'WORD-PARKED'), left: H.deliver.retryPeek(CID).length };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [["d.retryEntries(cid).filter((e) => e && !e.ho) : [];", 'd.retryEntries(cid).filter((e) => !!e) : [];']], 'a held parked entry is taken'));
  ok(x.during.posts === 0 && x.during.units === 0 && x.during.code === 'in_flight/1' && x.during.mark === 'carry' && x.second && x.posts === 1 && x.left === 0, 'held: nothing posted, no unit; the answer lost: handed once, and it has left the park', x);
  ok(red.during.posts === 1 && red.during.mark !== 'carry', 'RED CONTROL (the park\'s own filter cut): posted beside the answer that tells it', red);
});

console.log('③ what is free beside it goes, alone');
await run('③ a free word beside a held one', async () => {
  const go = async (S) => {
    const H = hub(dirOf('beside'), { S });
    try {
      H.goLive(); STORES.message.put(H, 'HELD-MSG'); STORES.notice.put(H, 'HELD-JOB'); const a = await H.answer();
      if (!/HELD-MSG/.test(a.context) || !/HELD-JOB/.test(a.context)) throw new Error('NOT FORMED: the answer tells both');
      STORES.message.put(H, 'FREE-MSG'); STORES.notice.put(H, 'FREE-JOB');
      const strip = H.view.summaryFor(H.sessions.get(WID)), r = await H.press(); await H.quiet(); const during = H.posts.join('\n');
      const k = await H.confirm(a.delivery); await H.turnEnds(); await H.looks();
      return { delivered: r.delivered, free: /FREE-MSG/.test(during) && /FREE-JOB/.test(during), held: /HELD-/.test(during), units: H.units.join(), posts: H.posts.length, left: STORES.message.all(H).length + STORES.notice.all(H).length, k: k.status, count: strip.count, says: `${strip.held}/${r.held}` };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(TAKES_ALL), mum = await go(copyOf(SP, [['heldOf(free) + (free.length || both.jobs.some((n) => !n.ho) ? claimed : 0)', 'heldOf(list)'], ['pm.rest.length + passed.length;', 'pm.rest.length;']], 'what stays is not said'));
  ok(x.free && !x.held && x.delivered === 2 && x.units === 'stash-handover' && x.posts === 1 && x.left === 0 && x.k === 200, 'two free ones beside two held ones: one frame with the free ones alone, one unit; the confirm takes the others', x);
  ok(x.count === 4 && x.says === '2/2', 'the strip counts all four, and says as the press does that two stay', x);
  ok(mum.count === 4 && mum.says === '0/0', 'RED CONTROL (the counts before the two readers): two stay and nobody says so', mum);
  ok(red.held && red.delivered === 4, 'RED CONTROL (the release\'s list): the frame repeats the two the answer had told', red);
});
/** the answer holds HELD; FREE comes later and is free; the road goes; the answer ends as `end` says; only what the road does by itself follows */
async function beside({ road, end, S = SH }) {
  const H = hub(dirOf(`beside-${road}-${end}`), { S }), T = road === 'owed' ? STORES.notice : STORES.message, more = road === 'owed' ? { held: { kind: 'not-running' } } : {};
  try {
    const s = H.goLive(); T.put(H, 'WORD-HELD', more); const a = await H.answer();
    if ((oneOf(T.all(H), 'WORD-HELD') || {}).ho !== 'carry') throw new Error('NOT FORMED: the answer holds the first word');
    T.put(H, 'WORD-FREE', more);
    if (road === 'owed') { H.strip(); await H.looks(); } else { H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); }
    const text = H.posts.join('\n'), first = { free: times([text], 'WORD-FREE'), held: times([text], 'WORD-HELD'), units: H.units.join() };
    H.c.now += MIN; await H.looks(); const waits = H.posts.length;   // still held: a look posts nothing
    if (end === 'confirmed') await H.confirm(a.delivery); else lost(s);
    for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
    return { first, waits, free: times(H.posts, 'WORD-FREE'), held: times(H.posts, 'WORD-HELD'), posts: H.posts.length, units: H.units.join(), left: T.all(H).length, looks: H.later.length };
  } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
}
for (const [road, reason, cut] of [['owed', 'stash-reachable', ['        if (!next && more) next = [WAKE_BUSY_STEP, null];', '']], ['turn', 'stash-retry', [AGAIN, '    const again = false;']]]) await run(`③ beside, ${road}`, async () => {
  const what = road === 'owed' ? 'the wake owed for a job\'s notice' : 'the automatic one after a turn';
  const sure = await beside({ road, end: 'confirmed' }), gone = await beside({ road, end: 'lost' });
  const alone = (x) => x.first.free === 1 && x.first.held === 0 && x.first.units === reason && x.waits === 1;
  ok(alone(sure) && sure.posts === 1 && sure.units === reason && sure.left === 0 && sure.looks === 0, `${what} hands over the free one and leaves the one an answer holds; CONFIRMED: one unit, and no look is left`, sure);
  ok(alone(gone) && gone.free === 1 && gone.held === 1 && gone.units === `${reason},stash-reachable` && gone.left === 0 && gone.looks === 0, `${what}, the answer LOST: it comes back for the word it left — each word handed once`, gone);
  const red = await beside({ road, end: 'confirmed', S: TAKES_ALL }), ends = await beside({ road, end: 'lost', S: copyOf(SP, [cut], 'nobody comes back for it') });
  ok(red.first.free === 1 && red.first.held === 1, `RED CONTROL (${what}, the release's list): it repeats the one the answer had told`, red);
  ok(ends.free === 1 && ends.held === 0 && ends.left === 1, `RED CONTROL (${what}, its come-back cut): the word it left waits for a prompt nobody types`, ends);
});

console.log('④ nobody may type there: a road that goes by itself comes back');
await run('④ the armed one', async () => {
  const x = await scene({ road: 'turn', store: 'message', end: 'lost', S: copyOf(SP, [[AGAIN, '    const again = false;']], 'the armed hand-over ends at a held word') });
  ok(x.during.posts === 0 && x.after.posts === 0 && x.after.left === 1, 'RED CONTROL (it does not come back for a held word): the answer lost, and no look is left — the words wait for a prompt nobody types', x);
});
await run('④ the owed one', async () => {
  const x = await scene({ road: 'resumed', store: 'message', end: 'lost', W: copyOf(WP, [["    if (!claim.ok && claim.claimed) return { ok: false, outcome: 'held', code: 'claimed',", "    if (false) return { ok: false, outcome: 'held', code: 'claimed',"]], 'a held word ends the wake') });
  ok(x.during.posts === 0 && x.during.owed === 0 && x.wakes.startsWith('failed'), 'RED CONTROL (a held word ends the wake): it is told «failed» and leaves the park while the words still wait', x);
});

await run('④ the owed one, all of it held', async () => {
  const go = async (S) => {
    const H = hub(dirOf('owedheld'), { S });
    try {
      const s = H.goLive(); STORES.notice.put(H, 'WORD-OWED', { held: { kind: 'not-running' } }); H.strip();   // the live session is seen: the chain is armed
      const armed = H.later.length; await H.answer(); if ((oneOf(STORES.notice.all(H), 'WORD-OWED') || {}).ho !== 'carry' || armed !== 1) throw new Error(`NOT FORMED: a chain is armed and an answer holds what it is owed for (${armed})`);
      await H.looks(); const during = H.posts.length; lost(s);   // from here on nothing asks for the session's facts
      for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
      return { during, posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [['      if (!dueOf(cid).length && leave(cid, owedHeld(cid).filter((n) => n.ho === CLAIM_TAG).filter(pastQuiet(cid)))) { next = [WAKE_BUSY_STEP, null]; return; }', '      ']], 'the chain ends at a held notice'));
  ok(x.during === 0 && x.posts === 1 && x.units === 'stash-reachable' && x.left === 0, 'the wake owed for a job\'s notice, held by an answer that is lost: its chain goes on by itself, one unit', x);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (the chain ends at a held notice): the notice waits until something else asks for the session\'s facts', red);
});
await run('④ refused by name', async () => {
  const go = async (S) => {
    const H = hub(dirOf('refused'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); lost(s);
      H.gate.refuse = true; await H.looks(); const asked = H.units.join(), posts0 = H.posts.length; H.gate.refuse = false;
      if (asked !== 'stash-reachable' || posts0) throw new Error(`NOT FORMED: the look that comes back is refused by the spend gate (${asked}, ${posts0})`);
      STORES.notice.put(H, 'WORD-NEW', { held: { kind: 'not-running' } }); H.strip(); const n = H.later.length; H.jm.drainNotifs(CID); await H.looks();   // a later chain whose own notice has left by another road
      return { n, posts: H.posts.length, units: H.units.join() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [[" if (why !== 'handed' && why !== 'held') leftTo.delete(cid);", '']], 'a refused word stays asked for'));
  ok(x.n === 1 && x.posts === 0 && x.units === 'stash-reachable', 'refused by the spend gate: a later look asks nothing for it (it rides the next prompt)', x);
  ok(red.posts === 1, 'RED CONTROL (what was refused stays asked for): a later look posts it, one more unit', red);
});

console.log('⑤ the answer\'s mark stays its own');
await run('⑤ a press meanwhile', async () => {
  const go = async (S) => {
    const H = hub(dirOf('mark'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-REF', { ref: 'm-1' }); await H.answer(); H.gate.refuse = true;
      await H.press(); await H.quiet(); const mark = (oneOf(STORES.message.all(H), 'WORD-REF') || {}).ho || null;
      lost(s); return { mark, out: (oneOf(STORES.message.all(H), 'WORD-REF') || {}).wentOut === true };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(TAKES_ALL);
  ok(x.mark === 'carry' && x.out, 'a press while an answer holds the words: they stay held, and once the answer is lost their sender is told that they had gone out', x);
  ok(red.mark === null && !red.out, 'RED CONTROL (the release\'s list, the spend gate refusing): the refused hand-over frees words that are on their way, and hides that they went out', red);
});

console.log('⑥ a conversation being resumed');
const peerWake = (H) => H.deliver.parkEndedWake(CID, { producer: 'groups', spendReason: 'peer-message', kind: 'peer', fromName: 'gamma', cardText: 'come back to this', sender: 'gamma', meta: { gid: 'g-1', at: 1 } });
await run('⑥ a peer\'s wake', async () => {
  const go = async (S) => {
    const H = hub(dirOf('peer'), { S });
    try {
      const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); H.ends(); H.groups.pending = 1; peerWake(H);
      await H.advance(3 * MIN);
      const now = { reopens: H.reopens, posts: H.posts.length, said: times(H.posts, 'WORD-HELD'), units: H.units.join(), mark: (oneOf(STORES.message.all(H), 'WORD-HELD') || {}).ho || null, wakes: H.wakes.map((w) => w.outcome).join() };
      lost(s); for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); }
      return { ...now, later: times(H.posts, 'WORD-HELD'), all: H.units.join() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(SH), red = await go(copyOf(SP, [["(prep.code === 'nothing_waiting' || prep.claimed) && bare", "prep.code === 'nothing_waiting' && bare"]], 'a held word refuses a peer\'s wake'));
  ok(x.reopens === 1 && x.posts === 1 && x.said === 0 && x.units === 'peer-message' && x.mark === 'carry' && x.wakes === 'delivered', 'a peer wakes it while an answer of its last run holds another word: it is resumed for the peer, one unit, the held word not in the frame', x);
  ok(x.later === 1 && x.all === 'peer-message,stash-reachable', 'that answer lost: the word left out of the frame is handed once', x);
  ok(red.reopens === 0 && red.posts === 0, 'RED CONTROL (a held word refuses the claim): the peer\'s wake waits for words that are not its own', red);
  const ends = await go(copyOf(SP, [['      if (out.ok) comeBack(here(), prep.passed);', '      ']], 'nobody comes back for what the frame left out'));
  ok(ends.posts === 1 && ends.later === 0, 'RED CONTROL (its come-back cut): the word left out waits for a prompt nobody types', ends);
});
await run('⑥ the last door', async () => {
  const go = async ({ S = SH, W = DWO, J = JobManager, gone = false } = {}) => {
    const H = hub(dirOf('door'), { S, W, J });
    try {
      H.goLive(); H.ends(); H.groups.pending = 1; peerWake(H); let formed = false, live = null;
      H.jm.jobs.set('jb-late', { id: 'jb-late', name: 'late', notifyLog: [] });   // a job's result rides the same wake: its log hears the end
      H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · late', meta: { jobId: 'jb-late', jobName: 'late' } });
      H.atReopen = async () => { live = H.sessions.get(WID); if (gone) { H.groups.pending = 0; formed = true; return; } STORES.message.put(H, 'WORD-LATE'); H.groups.pending = 0; const a = await H.answer(); formed = String(a.context || '').includes('WORD-LATE') && (oneOf(STORES.message.all(H), 'WORD-LATE') || {}).ho === 'carry'; };   // the group's message has left by another road (taken back, or read elsewhere); its own first answer holds what came meanwhile
      await H.advance(3 * MIN);
      if (!formed) throw new Error('NOT FORMED: the resumed session\'s own answer tells the late words');
      return { reopens: H.reopens, posts: H.posts.length, units: H.units.length, wakes: H.wakes.map((w) => `${w.outcome}/${w.code}`).join(), refused: H.windowLines.filter((l) => l && l.refused).length, window: H.windowLines.map((l) => l && l.key).join(), log: ((H.jm.jobs.get('jb-late').notifyLog || []).filter((l) => l.lane === 'wake').pop() || {}).reason, ...await (async () => { lost(live); for (let i = 0; i < 3; i++) { H.c.now += MIN; await H.looks(); } return { later: times(H.posts, 'WORD-LATE'), all: H.units.join() }; })() };
    } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
  };
  const x = await go(), said = await go({ W: copyOf(WP, [["    if (ho && ho.code === 'in_flight') return { ok: true, outcome: 'running', code: 'claimed',", "    if (false) return { ok: true, outcome: 'running', code: 'claimed',"]], 'the last door says a failure') }), twice = await go({ S: TAKES_ALL });
  const RESUMED = 'resumed its ended owner to deliver this', oldLog = await go({ J: copyOf('src/jobs.js', [["resumed = delivered || (extra.outcome === 'running' && (extra.code === 'claimed' || extra.code === 'nothing_waiting'));", 'resumed = delivered;']], 'the job log says it was not resumed').JobManager });
  const goneLog = await go({ gone: true, J: copyOf('src/jobs.js', [[" || extra.code === 'nothing_waiting'", '']], 'the job log of a wake whose words are gone').JobManager });
  const ends = await go({ S: copyOf(SP, [['        if (since.claimed) comeBack(here(), since.passed);', '        ']], 'the last door ends for good') });
  ok(x.reopens === 1 && x.posts === 0 && x.units === 0 && x.wakes === 'running/claimed' && x.refused === 0, 'the resumed session\'s own answer carries what waited: nothing is posted, no unit, no failure said', x);
  ok(x.log === RESUMED && /was not resumed/.test(String(oldLog.log)), 'the log of a job on that wake says it was resumed; RED CONTROL (the log\'s rule before the two readers): «was not resumed», of a conversation that runs', { log: x.log, old: oldLog.log });
  const SEEN = 'Resumed {when} to deliver: {what}', empty = await go({ gone: true }), mute = copyOf(WP, [["    if (ho && (ho.code === 'nothing_waiting' || ho.code === 'in_flight')) seen();", '    ']], 'the last door says nothing'), un = await go({ W: mute }), unE = await go({ W: mute, gone: true });
  ok(x.window === SEEN && empty.wakes === 'running/nothing_waiting' && empty.window === SEEN && empty.posts === 0, 'its window says what VibeSpace resumed it for, whether an answer carries the words or nothing waits any more', { x: x.window, empty });
  ok(empty.log === RESUMED && /was not resumed/.test(String(goneLog.log)), 'nothing waits any more: that log says it was resumed all the same; RED CONTROL (a word told alone counts): «was not resumed»', { log: empty.log, red: goneLog.log });
  ok(un.window === '' && unE.window === '', 'RED CONTROL (the last door says nothing): it runs, and nothing on its window says why', { un: un.window, unE: unE.window });
  ok(x.later === 1 && x.all === 'stash-reachable', 'its own answer lost: what it carried is handed once, one unit', x);
  ok(ends.posts === 0 && ends.later === 0, 'RED CONTROL (the last door ends for good): nobody hands it over', ends);
  ok(said.posts === 0 && said.refused === 1 && said.wakes.startsWith('failed'), 'RED CONTROL (the last door\'s line cut): its window says a hand-over failed where nothing did', said);
  ok(twice.posts === 1 && twice.units === 1, 'RED CONTROL (the release\'s list): the words its own answer carries are posted again, billed', twice);
});

console.log('⑦ what coming back must not cost');
const OWED = { held: { kind: 'not-running' } }, STAYS_LEFT = ['if (!passed.includes(e) && (e.ho === id || !heldBefore(e, w))) set.delete(e); }', 'if (false) set.delete(e); }'];
/** one scene over a hub of its own; `minutes(n)`: n looks, a minute apart, each after the strip asked for the session's facts */
const over = async (tag, S, fn, more = {}) => {
  const H = hub(dirOf(tag), { S, ...more });
  try { return await fn(H, async (n) => { for (let i = 0; i < n; i++) { H.c.now += MIN; H.strip(); await H.looks(); } }, (fact, what) => { if (!fact) throw new Error(`NOT FORMED: ${what}`); }); } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
};
/** a message told by an answer, passed by at the turn's end (the chain that comes back stands), then that answer lost */
const leftAlone = async (H, form) => { const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.later.length === 1 && H.posts.length === 0, 'the held word is passed by and looked after'); lost(s); };
await run('⑦ handed back', async () => {
  const go = (S) => over('back', S, async (H, minutes, form) => {
    H.goLive(); STORES.notice.put(H, 'WORD-HELD', OWED); const a = await H.answer(); STORES.notice.put(H, 'WORD-FREE', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && times(H.posts, 'WORD-FREE') === 1 && times(H.posts, 'WORD-HELD') === 0, 'the free notice is posted, the held one passed by');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its notice waits again');
    await minutes(3); const held = H.posts.length; await H.confirm(a.delivery); await minutes(3);
    return { held, posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length, looks: H.later.length };
  });
  const x = await go(SH), again = await go(copyOf(SP, [['const owed = owedOf(cid).filter(pastQuiet(cid));', 'const owed = owedOf(cid);']], 'a look takes a notice handed back')), after = await go(copyOf(SP, [['if (!owedOf(cid).length && !owedHeld(cid).length) wakeQuiet.delete(cid);', 'wakeQuiet.delete(cid);']], 'the end of the looks forgets that it was handed back'));
  ok(x.held === 1 && x.posts === 1 && x.units === 'stash-reachable' && x.left === 1 && x.looks === 0, 'a frame handed back while another notice is looked after: not posted again, then or after the confirm; one unit, it rides the next prompt', x);
  ok(again.held > 1, 'RED CONTROL (a look takes what was handed back): posted again while the other one is held, billed', again);
  ok(after.held === 1 && after.posts === 2, 'RED CONTROL (the looks end and forget it): posted again once the other one is confirmed', after);
});
await run('⑦ handed back after a press', async () => {
  const go = (S) => over('backpress', S, async (H, minutes, form) => {
    await leftAlone(H, form); const r = await H.press(); await H.quiet(); form(r.ok === true && H.posts.length === 1, 'the press hands the freed word over');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its word waits again');
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [STAYS_LEFT], 'a word handed over stays left'));
  ok(x.posts === 1 && x.units === 'stash-handover' && x.left === 1, 'a press hands over the word that was left, and the agent hands it back: no look posts it again', x);
  ok(red.posts === 2, 'RED CONTROL (what was handed over stays left): the next look posts it again, billed', red);
});
await run('⑦ a press on its way at a look', async () => {
  const go = (S) => over('inflight', S, async (H, minutes, form) => {
    await leftAlone(H, form); let open; H.gate.hold = new Promise((r) => { open = r; }); H.gate.misses = true;
    const p = H.press(); await until(() => H.gate.held, 'the press\'s post is on its way'); H.c.now += MIN;
    const mark = String((oneOf(STORES.message.all(H), 'WORD-LEFT') || {}).ho || ''); for (const t of H.later.splice(0)) await t.fn();
    open(); H.gate.hold = null; const r = await p; await H.quiet(); H.gate.misses = false; form(mark.startsWith('ho-') && r.code === 'unreachable' && H.posts.length === 0, `the look came while the press held the word, and the press failed (${mark.slice(0, 3)}, ${r.code})`);
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    return leftOf(cid).length > 0;', '    return leftOf(cid).some((e) => e.ho === CLAIM_TAG);']], 'only an answer\'s claim keeps the looks'));
  ok(x.posts === 1 && x.units === 'stash-handover,stash-reachable' && x.left === 0, 'a look while a press is on its way, and the press fails: the looks go on, the word is handed once', x);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (only an answer\'s claim keeps the looks): they end at the press, and the word waits for a prompt nobody types', red);
});
await run('⑦ a frame that may have landed', async () => {
  const MAYBE = "if (r && (r.ok || r.unanswered || (r.phase === 'write' && r.reason === 'timeout'))) stillLeft(";
  const go = (S, reason = 'timeout') => over('unsure', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unsure = reason; const r = await H.press(); await H.quiet(); H.gate.unsure = null; form(r.code === 'unreachable' && H.posts.length === 1, `the press's frame is on the wire, and no answer comes (${r.code})`);
    await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[MAYBE, 'if (r && r.ok) stillLeft(']], 'a written frame reads as never sent'));
  ok(x.posts === 1 && x.units === 'stash-handover' && x.left === 1, 'a press writes the frame and hears no answer: it may have landed, no look posts it again, it rides the next prompt', x);
  ok(red.posts === 2, 'RED CONTROL (a written frame reads as never sent): the next look posts it again, billed', red);
  const closed = await go(SH, 'socket closed before the frame was written'), any = await go(copyOf(SP, [[MAYBE, "if (r && (r.ok || r.unanswered || r.phase === 'write')) stillLeft("]], 'any failure of the write reads as landed'), 'socket closed before the frame was written');
  ok(closed.posts === 2 && closed.left === 0, 'the socket closes in the middle of the write: nothing landed, the next look hands the word over', closed);
  ok(any.posts === 1 && any.left === 1, 'RED CONTROL (any failure of the write reads as landed): the word waits for a prompt nobody types', any);
});
await run('⑦ handed back, then told by the next answer', async () => {
  const go = (S) => over('backtold', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.notice.put(H, 'WORD-HELD', OWED); const a = await H.answer(); STORES.notice.put(H, 'WORD-FREE', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the free notice is posted and handed back');
    await H.confirm(a.delivery); await H.answer(); form((oneOf(STORES.notice.all(H), 'WORD-FREE') || {}).ho === 'carry' && H.later.length === 1, 'the next answer tells it, and a look is still to come');
    H.c.now += MIN; await H.looks(); lost(s); await minutes(3); return { posts: H.posts.length, units: H.units.join(), left: STORES.notice.all(H).length };
  });
  const x = await go(SH), taken = await go(copyOf(SP, [['.filter((n) => n.ho === CLAIM_TAG).filter(pastQuiet(cid))', '.filter((n) => n.ho === CLAIM_TAG)']], 'a look takes on what was handed back')), forgot = await go(copyOf(SP, [[' && !owedHeld(cid).length) wakeQuiet', ') wakeQuiet']], 'a held notice reads as none owed'));
  ok(x.posts === 1 && x.units === 'stash-reachable' && x.left === 1, 'a notice handed back, then told by an answer that is lost: not posted again, it rides the next prompt', x);
  ok(taken.posts === 2, 'RED CONTROL (a look takes on what was handed back once an answer holds it): posted again, billed', taken);
  ok(forgot.posts === 2, 'RED CONTROL (held reads as «none is owed», and the looks\' end forgets the hand-back): posted again, billed', forgot);
});
await run('⑦ a turn that ends while a press is on its way', async () => {
  const go = (S) => over('turnpress', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    let open; H.gate.hold = new Promise((r) => { open = r; }); const p = H.press(); await until(() => H.gate.held, 'the press\'s post is on its way');
    const t = H.turnEnds(); await until(() => H.logs.some((l) => l.includes('the armed hand-over after the turn end was not made')), 'the turn ends, and its automatic hand-over meets the press');
    open(); H.gate.hold = null; const r = await p; await t; form(r.ok === true && H.posts.length === 1 && times(H.posts, 'WORD-HELD') === 0, 'the press hands over the free word alone'); lost(s); await minutes(3);
    return { posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    if (cur && passed) passed.push(...(cur.passed || []));', '    ']], 'what the running one passed by is nobody\'s'));
  ok(x.posts === 2 && x.held === 1 && x.units === 'stash-handover,stash-reachable' && x.left === 0, 'a press takes the free word and passes the held one by, the turn ends meanwhile: its road comes back for the held one, once', x);
  ok(red.posts === 1 && red.left === 1, 'RED CONTROL (the automatic one gives up at the press): the held word waits for a prompt nobody types', red);
});
await run('⑦ looks that had stepped out', async () => {
  const go = (S) => over('sooner', S, async (H, minutes, form) => {
    const s = H.goLive(); H.inbox.delete(CID); STORES.notice.put(H, 'WORD-OWED', OWED); H.strip(); for (let i = 0; i < 6; i++) { H.c.now += MIN; await H.looks(); }
    form(H.later.length === 1 && H.later[0].ms === 600000, `the agent takes no message: the looks have stepped out (${H.later.map((t) => t.ms)})`);
    H.inbox.add(CID); STORES.message.put(H, 'WORD-HELD'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.posts.length === 0, 'an answer holds both at the turn\'s end');
    const soon = Math.min(...H.later.map((t) => t.ms)); lost(s); await minutes(3); return { soon, posts: H.posts.length, both: times(H.posts, 'WORD-OWED') === 1 && times(H.posts, 'WORD-HELD') === 1, units: H.units.join(), looks: H.later.length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['    if (cur && rec.at >= cur.at) {', '    if (cur) {']], 'the look that stands is never brought forward'));
  ok(x.soon === 30000 && x.posts === 1 && x.both && x.units === 'stash-reachable' && x.looks === 0, 'the looks for a notice had stepped out to ten minutes; the agent is back, and what its answer holds is looked at in thirty seconds: one frame, one unit', x);
  ok(red.soon === 600000, 'RED CONTROL (the look that stands is never brought forward): ten minutes', red);
});
await run('⑦ past a frame\'s budget', async () => {
  const go = (S) => over('rest', S, async (H, minutes, form) => {
    await leftAlone(H, form); for (let i = 0; i < 3; i++) H.deliver.stashFor(CID, { source: 'agent', kind: 'notification', fromName: 'delta', text: `BIG-${i} ${'x'.repeat(5000)}` });
    H.c.now += MIN; await H.looks(); form(H.posts.length === 1 && !!oneOf(STORES.message.all(H), 'BIG-0'), 'newer long ones do not all fit the frame'); await minutes(3);
    return { posts: H.posts.length, units: H.units.join(), carried: times(H.posts, 'WORD-LEFT'), waits: STORES.message.all(H).length };
  });
  const LAST = ['if (left) msg.sort((a, b) => left.has(a) - left.has(b));', ''], x = await go(SH), out = await go(copyOf(SP, [LAST], 'the newest first, whatever it came for')), red = await go(copyOf(SP, [LAST, STAYS_LEFT], 'the rest of a frame is come back for'));
  ok(x.posts === 1 && x.units === 'stash-reachable' && x.carried === 1 && x.waits > 0, 'the frame that comes back for a word carries it, whatever is newer; what fell past its budget rides the next prompt, no second frame', x);
  ok(out.posts === 1 && out.carried === 0, 'RED CONTROL (the newest first): a billed frame without the word it came for', out);
  ok(red.posts === 2, 'RED CONTROL (the rest is come back for): one more unit', red);
});
await run('⑦ a new notice beside words left', async () => {
  const go = (S) => over('newowed', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.inbox.delete(CID); for (let i = 0; i < 6; i++) { H.c.now += MIN; await H.looks(); }
    form(H.later.length === 1 && H.later[0].ms === 600000 && H.posts.length === 0, `the agent takes no message: the looks have stepped out (${H.later.map((t) => t.ms)})`);
    H.inbox.add(CID); STORES.notice.put(H, 'WORD-NEW', OWED); H.strip(); const soon = Math.min(...H.later.map((t) => t.ms)); await minutes(3);
    return { soon, posts: H.posts.length, both: times(H.posts, 'WORD-NEW') === 1 && times(H.posts, 'WORD-LEFT') === 1, units: H.units.join(), looks: H.later.length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['(wakeChains.has(cid) && !wakeChains.get(cid).left)) return false;', 'wakeChains.has(cid)) return false;']], 'words left alone hold up a new notice'));
  ok(x.soon === 5000 && x.posts === 1 && x.both && x.units === 'stash-reachable' && x.looks === 0, 'the looks for a word left alone have stepped out to ten minutes; a new notice is looked at in five seconds, one frame with both, one unit', x);
  ok(red.soon === 600000, 'RED CONTROL (any chain holds a new one up): the new notice waits ten minutes', red);
});
await run('⑦ a post that fails every time', async () => {
  const ENDS = "        if (n >= WAKE_MISS_MAX) { log.log?.(`[stash] ${cid}: ${n} looks in a row", ANEW = 'was && was.at === at ? was.n + 1 : 1';
  const looks = async (H, n) => { for (let i = 0; i < n; i++) { H.c.now += 10 * MIN; H.strip(); await H.looks(); } return H.units.length; };
  const go = (S, { word = 'owed', newer = 0 } = {}) => over('never', S, async (H, minutes, form) => {
    if (word === 'left') await leftAlone(H, form); else { H.goLive(); STORES.notice.put(H, 'WORD-NEVER', OWED); }
    H.gate.misses = true; if (newer) { const n = await looks(H, newer); form(n === newer, `each look so far tried (${n})`); STORES.notice.put(H, 'WORD-NEWER', OWED); }
    const tried = await looks(H, 40), over40 = H.later.length; H.gate.misses = false; await looks(H, 3); const alone = H.posts.length;
    STORES.notice.put(H, 'WORD-NEXT', OWED); await looks(H, 3);
    return { tried, over40, alone, posts: H.posts.length, told: times(H.posts, 'WORD-NEXT'), said: H.logs.filter((l) => l.includes('looks in a row could not hand')).length };
  });
  const x = await go(SH), left = await go(SH, { word: 'left' }), newer = await go(SH, { newer: 11 });
  const red = await go(copyOf(SP, [[ENDS, ENDS.replace('n >= WAKE_MISS_MAX', 'false')]], 'the looks have no end')), old = await go(copyOf(SP, [[ANEW, 'was ? was.n + 1 : 1']], 'a newer notice has the older one\'s count'), { newer: 11 });
  const ended = (r, n) => r.tried === n && r.over40 === 0 && r.alone === 0 && r.said === 1;
  ok(ended(x, 12) && ended(left, 12), 'a conversation that runs and takes no post: twelve looks, then none, said once in the journal; the words ride its next prompt', { x, left });
  ok(x.posts === 1 && x.told === 1, 'a newer notice asks anew, and is handed over', x);
  ok(ended(newer, 23), 'a newer notice that comes at the eleventh look has twelve looks of its own', newer);
  ok(red.tried === 40 && red.over40 === 1, 'RED CONTROL (the bound cut): every look tries again, without end', red);
  ok(old.tried === 12, 'RED CONTROL (one count for all): the newer notice has one look', old);
});
await run('⑦ a clear while a hand-over is being saved', async () => {
  const MORE = '      for (const e of prep.passed || []) if (!passed.includes(e)) passed.push(e);';
  const go = (S) => over('cleared', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    const onDisk = H.deliver.whenStashOnDisk; let open, waits = 0; const hold = new Promise((r) => { open = r; });
    H.deliver.whenStashOnDisk = async (o) => { if (!waits++) await hold; return onDisk(o); };
    const p = H.turnEnds(); await until(() => waits > 0, 'the automatic one waits for its claim to be on disk');
    STORES.message.put(H, 'WORD-HELD'); await H.answer(); form((oneOf(STORES.message.all(H), 'WORD-HELD') || {}).ho === 'carry', 'an answer tells a word that came meanwhile');
    oneOf(STORES.message.all(H), 'WORD-FREE').text = 'WORD-FREE, after a clear'; open(); await p;   // a clear rewrites the waiting entry in place: the frame is made anew, by a second take
    form(H.posts.length === 1 && times(H.posts, 'after a clear') === 1 && times(H.posts, 'WORD-HELD') === 0, 'the frame says the words as they stand, without the held one'); lost(s); await minutes(3);
    return { posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[MORE, '      ']], 'what the second take passed by is told to nobody'));
  ok(x.held === 1 && x.posts === 2 && x.units === 'stash-retry,stash-reachable' && x.left === 0, 'a frame made anew after a clear: the word its SECOND take passed by is come back for too, once', x);
  ok(red.held === 0 && red.left === 1, 'RED CONTROL (what the second take passed by is told to nobody): it waits for a prompt nobody types', red);
});
await run('⑦ only what was passed by', async () => {
  const go = (S) => over('passed', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); const a = await H.answer(); STORES.message.put(H, 'WORD-FREE'); H.deliver.armStashHandover(CID, 'inline-cap');
    let open; H.gate.hold = new Promise((r) => { open = r; }); const p = H.turnEnds(); await until(() => H.gate.held, 'the automatic one\'s post is on its way');
    const k = await H.confirm(a.delivery); STORES.message.put(H, 'WORD-LATER'); const b = await H.answer(); form(k.status === 200 && (oneOf(STORES.message.all(H), 'WORD-LATER') || {}).ho === 'carry' && !!b.delivery, 'the first answer is confirmed, and the next one tells a word that came meanwhile');
    open(); H.gate.hold = null; await p; form(H.posts.length === 1 && times(H.posts, 'WORD-FREE') === 1, 'the free word is handed over'); lost(s); await minutes(3);
    return { posts: H.posts.length, later: times(H.posts, 'WORD-LATER'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [[AGAIN, AGAIN.replace('passed', 'allWaiting(cid).msg.filter((e) => e.ho === CLAIM_TAG)')]], 'whatever an answer holds now is come back for'));
  ok(x.posts === 1 && x.later === 0 && x.units === 'stash-retry' && x.left === 1, 'a word a later answer holds was passed by by nobody: that answer lost, it rides the next prompt, no unit', x);
  ok(red.later === 1 && red.units === 'stash-retry,stash-reachable', 'RED CONTROL (whatever an answer holds now is come back for): one more unit for it', red);
});

console.log('⑧ the spend gate cannot judge yet (its record\'s own write), and words left to another answer');
/** the hold that refused lifts: said to every listener as the guard says it, after its own call; a look armed for now has run and ended before this answers */
const lift = async (H, judged = true) => { H.gate.unjudged = !judged; SG.noteGateFree(['ledger-unwritten']); await new Promise((r) => setImmediate(r)); await H.quiet(); };
await run('⑧ after a turn', async () => {
  const go = (S) => over('heldturn', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.message.put(H, 'WORD-FREE');
    H.deliver.armStashHandover(CID, 'inline-cap'); H.gate.unjudged = true; await H.turnEnds();
    form(H.units.join() === 'stash-retry' && H.posts.length === 0 && H.later.length === 0, `the automatic one is refused by a gate that cannot judge, and no look stands (${H.units.join()}, ${H.later.length})`);
    await lift(H); const first = `${times(H.posts, 'WORD-FREE')}/${times(H.posts, 'WORD-HELD')}`;
    lost(s); await minutes(3); return { first, posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [["isHeldWhy(r.why)) {   // B-574d: the gate could not judge", "isHeldWhy(r.why) && false) {   // B-574d: the gate could not judge"]], 'the automatic one is not asked again at the lift'));
  ok(x.first === '1/0' && x.held === 1 && x.posts === 2 && x.units === 'stash-retry,stash-retry,stash-reachable' && x.left === 0, 'the automatic one, held: at the lift the free word goes, the one an answer holds is passed by and come back for once that answer is lost — each posted once', x);
  ok(red.first === '0/0' && red.posts === 0 && red.left === 2, 'RED CONTROL (not asked again at the lift): both words wait for a prompt nobody types', red);
});
await run('⑧ a look for what was left', async () => {
  const go = (S) => over('heldleft', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look that comes back is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    await lift(H); await minutes(2); return { posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const x = await go(SH), drops = await go(copyOf(SP, [["if (why !== 'handed' && why !== 'held') leftTo.delete(cid);", "if (why !== 'handed') leftTo.delete(cid);"]], 'a held look lets go of what was left')), deaf = await go(copyOf(SP, [[' else if (leftOf(c).length || owedHeld(c).some((n) => n.ho === CLAIM_TAG)) armWake(c, 0, 0, true); }', ' }']], 'the lift looks for owed notices alone'));
  ok(x.posts === 1 && x.units === 'stash-reachable,stash-reachable' && x.left === 0, 'the look for words an answer had held, itself held: asked once more at the lift, handed once', x);
  ok(drops.posts === 0 && drops.left === 1 && deaf.posts === 0 && deaf.left === 1, 'RED CONTROLS (a held look lets go of them; the lift looks for owed notices alone): they wait for a prompt nobody types', { drops, deaf });
});
await run('⑧ two lifts in a row, the same words left (主开发 r16356)', async () => {
  const go = (S, first) => over('twolifts', S, async (H, minutes, form) => {
    await leftAlone(H, form); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look that comes back is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    if (first === 'held') await lift(H, false); else { H.gate.unsure = 'timeout'; await lift(H); H.gate.unsure = null; }
    const one = `${H.posts.length}/${STORES.message.all(H).length}`; H.gate.unjudged = true; await minutes(1);
    await lift(H); await minutes(3); return { one, posts: H.posts.length, units: H.units.join(), left: STORES.message.all(H).length };
  });
  const again = await go(SH, 'held'), x = await go(SH, 'unanswered'), red = await go(copyOf(SP, [["if (r && (r.ok || r.unanswered || (r.phase === 'write' && r.reason === 'timeout'))) stillLeft(", 'if (r && r.ok) stillLeft('], ["if (r && r.code === 'unreachable' && r.unanswered === true) {", 'if (false) {']], 'a frame written at a lift reads as never sent'), 'unanswered');
  ok(again.one === '0/1' && again.posts === 1 && again.units === 'stash-reachable,stash-reachable,stash-reachable' && again.left === 0, 'the first lift finds a gate that cannot judge again: its look asks and is held, the second lift\'s hands the word over — one post, and each look passed the spend decision', again);
  ok(x.one === '1/1' && x.posts === 1 && x.units === 'stash-reachable,stash-reachable' && x.left === 1, 'the first lift\'s frame is written and gets no answer: the word waits still, and the next hold and its lift post nothing — one lost answer, one post, two asks', x);
  ok(red.one === '1/1' && red.posts === 2, 'RED CONTROL (a frame written at a lift reads as never sent): one post a lift, each billed', red);
});
await run('⑧ a look for a job\'s notice, beside a word an answer holds', async () => {
  const go = (S, { gone = false, slow = 0 } = {}) => over('heldowed', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-HELD'); await H.answer(); STORES.notice.put(H, 'WORD-OWED', OWED); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable' && H.posts.length === 0 && H.later.length === 0, `the look for the notice is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    if (gone) { H.jm.drainNotifs(CID); form(STORES.notice.all(H).length === 0, 'the notice leaves by another road before the lift'); }
    await lift(H); const first = `${times(H.posts, 'WORD-OWED')}/${times(H.posts, 'WORD-HELD')}`; lost(s); await minutes(3);
    return { first, posts: H.posts.length, held: times(H.posts, 'WORD-HELD'), units: H.units.join(), left: STORES.message.all(H).length + STORES.notice.all(H).length };
  }, { slow });
  const x = await go(SH), late = await go(SH, { slow: 60 }), gone = await go(SH, { gone: true }), red = await go(copyOf(SP, [['leave(cid, passed); quietUntilLift(', 'quietUntilLift(']], 'a held look forgets what it passed by'), { gone: true });
  ok(x.first === '1/0' && x.held === 1 && x.posts === 2 && x.units === 'stash-reachable,stash-reachable,stash-reachable' && x.left === 0, 'the notice goes at the lift, alone; the word beside it is come back for once its answer is lost — each posted once', x);
  ok(JSON.stringify(late) === JSON.stringify(x), '…and the same is read on a machine whose timers run 60 ms late (red on a hosted one, r18945: the count behind the lift was taken before the look had begun)', late);
  ok(gone.first === '0/0' && gone.held === 1 && gone.posts === 1 && gone.units === 'stash-reachable,stash-reachable' && gone.left === 0, 'the notice gone by the lift: the word it had passed by is looked for all the same, handed once', gone);
  ok(red.posts === 0 && red.left === 1, 'RED CONTROL (a held look forgets what it passed by): the word waits for a prompt nobody types', red);
});
await run('⑧ a look held beside a notice the agent handed back (主开发 r16751)', async () => {
  const go = (S) => over('heldback', S, async (H, minutes, form) => {
    const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); STORES.notice.put(H, 'WORD-BACK', OWED); H.strip(); await H.looks();
    form(H.posts.length === 1 && times(H.posts, 'WORD-BACK') === 1 && times(H.posts, 'WORD-LEFT') === 0, 'the notice is posted, the word an answer holds passed by');
    form(H.view.restoreHandedOver(CID, H.posts[0], { kind: 'notification' }) === 1, 'the agent hands the frame back, and its notice waits again');
    lost(s); H.gate.unjudged = true; await minutes(1);
    form(H.units.join() === 'stash-reachable,stash-reachable' && H.posts.length === 1 && H.later.length === 0, `the look for the word left is refused by a gate that cannot judge (${H.units.join()}, ${H.later.length})`);
    H.deliver.drainStash(CID); form(STORES.message.all(H).length === 0 && STORES.notice.all(H).length === 1, 'that word leaves by another road before the lift');
    await lift(H); await minutes(3); const back = H.posts.length, asked = H.units.length; STORES.notice.put(H, 'WORD-NEW', { ...OWED, ts: Date.now() + 1000 }); H.strip(); await H.looks();
    return { back, asked, fresh: times(H.posts, 'WORD-NEW'), left: STORES.notice.all(H).length };
  });
  const x = await go(SH), red = await go(copyOf(SP, [['if (q.before) wakeQuiet.set(c, q.before); else wakeQuiet.delete(c);', 'wakeQuiet.delete(c);']], 'the lift forgets that it was handed back'));
  ok(x.back === 1 && x.asked === 2 && x.fresh === 1 && x.left === 0, 'the hold keeps the quiet it came upon: the notice handed back is not posted again at the lift, nothing is asked for it; a newer notice goes all the same', x);
  ok(red.back === 2, 'RED CONTROL (the lift forgets that it was handed back): the same notice is posted once more, billed', red);
});
await run('⑧ a late start whose message is taken back in that wait (主开发 r16751)', async () => {
  const go = (W) => over('lateback', SH, async (H, minutes, form) => {
    let open; const slow = new Promise((r) => { open = r; }); H.goLive(); H.ends(); STORES.message.put(H, 'WORD-OTHER'); H.atReopen = () => slow; H.gate.unjudged = true;
    H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', meta: { jobId: 'jb-nightly', jobName: 'nightly' } });
    const p = H.advance(3 * MIN); await until(() => H.wakes.length === 1, 'the line gave that start up at its bound'); open(); await p;
    await until(() => H.units.length === 1, 'the late start\'s hand-over is asked for'); await H.quiet();
    form(H.posts.length === 0 && H.deliver.withdrawOwed(CID, 'jobs', () => 'end') === 1, 'it is refused by a gate that cannot judge, and its message is taken back while it waits');
    await lift(H); await until(() => H.logs.some((l) => l.includes('its sender had taken the message back') || l.includes('after the line\'s bound, and then: delivered')), 'the late start has ended'); await H.quiet();
    return { posts: H.posts.length, units: H.units.join(), window: H.windowLines.length, left: STORES.message.all(H).length };
  }, { W, bound: 40 });
  const x = await go(DWO), red = await go(copyOf(WP, [['      if (entry.withdrawn) return takenBack;', '      ']], 'the late start does not look again'));
  ok(x.posts === 0 && x.units === 'job-notification' && x.window === 0 && x.left === 1, 'taken back while the late start waits for the lift: no frame, nothing asked again, no word on its window of a delivery; what else waits rides the next prompt, as where it is taken back before the first ask', x);
  ok(red.posts === 1 && red.units === 'job-notification,job-notification', 'RED CONTROL (it does not look again): a turn is booked for a message that was taken back', red);
});
await run('⑧ a start that answered after its bound', async () => {
  const go = ({ S = SH, W = DWO, meanwhile = 'told' } = {}) => over('heldlate', S, async (H, minutes, form) => {
    let open; const slow = new Promise((r) => { open = r; }); H.goLive(); H.ends(); STORES.message.put(H, 'WORD-OWN'); H.atReopen = () => slow; H.gate.unjudged = true;
    H.deliver.parkEndedWake(CID, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', meta: { jobId: 'jb-nightly', jobName: 'nightly' } });
    H.jm.jobs.set('jb-nightly', { id: 'jb-nightly', name: 'nightly', notifyLog: [] });   // its log hears both ends
    const p = H.advance(3 * MIN); await until(() => H.wakes.length === 1, 'the line gave that start up at its bound'); open(); await p;
    await until(() => H.units.length === 1, 'the late start\'s hand-over is asked for'); await H.quiet(); const live = H.sessions.get(WID);
    form(H.posts.length === 0 && H.wakes.length === 1 && !!live, `it is refused by a gate that cannot judge, and waits (${H.wakes.map((w) => w.outcome).join()})`);
    const turn = meanwhile.startsWith('turn'); if (turn) { H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.units.join() === 'job-notification,stash-retry' && H.posts.length === 0, `a turn ends there, and its own hand-over waits for the same lift (${H.units.join()})`); }
    const a = turn ? null : await H.answer(); if (a) form(String(a.context || '').includes('WORD-OWN') && (oneOf(STORES.message.all(H), 'WORD-OWN') || {}).ho === 'carry', 'the resumed session\'s own answer tells the word meanwhile');
    if (meanwhile === 'confirmed') { const k = await H.confirm(a.delivery); form(k.status === 200 && STORES.message.all(H).length === 0, `that answer is confirmed before the lift (${k.status})`); }
    H.gate.misses = meanwhile === 'turnfails'; await lift(H); await until(() => H.wakes.length === 2, 'the late start has ended'); H.gate.misses = false; const now = { posts: H.posts.length, end: H.wakes[1].outcome, log: ((H.jm.jobs.get('jb-nightly').notifyLog || []).filter((l) => l.lane === 'wake').pop() || {}).reason, window: H.windowLines.map((l) => l && l.key).join(), refused: H.windowLines.filter((l) => l && l.refused).length };
    lost(live); await minutes(3); return { ...now, later: times(H.posts, 'WORD-OWN'), units: H.units.join(), left: STORES.message.all(H).length };
  }, { W, bound: 40 });
  const TOLD = "      if (anew.code === 'in_flight' || (anew.code === 'nothing_waiting' && !Number(anew.kept))) { ho = anew; break; }", RESUMED = 'resumed its ended owner to deliver this';
  const x = await go(), mute = await go({ W: copyOf(WP, [[TOLD, '      ']], 'the lift reads a held word as a wake set aside') }), ends = await go({ S: copyOf(SP, [['    if (!prep.ok && prep.claimed && back) comeBack(cid, prep.passed);', '    ']], 'the late start comes back for nothing') });
  ok(x.posts === 0 && x.end === 'running' && x.window === 'Resumed {when} to deliver: {what}' && x.refused === 0, 'a start that answered after its bound, held, and its own answer told the word before the lift: no frame, its window says what it was resumed for', x);
  ok(x.later === 1 && x.units === 'job-notification,stash-reachable' && x.left === 0, 'that answer lost: the word is handed once', x);
  ok(mute.window === '' && mute.end !== 'running', 'RED CONTROL (read as a wake set aside): it runs, and nothing on its window says why', mute);
  const y = await go({ meanwhile: 'confirmed' }), dumb = await go({ meanwhile: 'confirmed', W: copyOf(WP, [[TOLD, "      if (anew.code === 'in_flight') { ho = anew; break; }"]], 'a word told and confirmed reads as a wake refused') });
  ok(y.posts === 0 && y.end === 'running' && y.window === 'Resumed {when} to deliver: {what}' && y.refused === 0 && y.later === 0 && y.units === 'job-notification' && y.left === 0 && x.log === RESUMED && y.log === RESUMED, 'that answer confirmed before the lift: no frame, no unit, its window and its job\'s log say what it was resumed for', y);
  ok(dumb.window === '' && dumb.end === 'refused', 'RED CONTROL (told and confirmed reads as refused): it runs, and nothing on its window says why', dumb);
  const t = await go({ meanwhile: 'turn' }), beside = await go({ meanwhile: 'turn', W: copyOf(WP, [[TOLD, "      if (anew.claimed || (anew.code === 'nothing_waiting' && !Number(anew.kept))) { ho = anew; break; }"]], 'a hand-over on its way reads as a failure') });
  ok(t.posts === 1 && t.later === 1 && t.units === 'job-notification,stash-retry,stash-retry' && t.left === 0 && t.end === 'running' && t.window === 'Resumed {when} to deliver: {what}' && t.refused === 0 && t.log === RESUMED, 'a turn\'s end hands the word over at that very lift: one frame, and the late start\'s end is «it runs», on its window and in its job\'s log', t);
  ok(beside.posts === 1 && beside.end === 'failed' && beside.window === '' && /was not resumed/.test(String(beside.log)), 'RED CONTROL (a hand-over on its way reads as a failure): «was not resumed», of a conversation that runs and has the word', beside);
  const f = await go({ meanwhile: 'turnfails' }), alone = await go({ meanwhile: 'turnfails', S: copyOf(SP, [['.filter((e) => e.ho === cur.id)', '.filter(() => false)']], 'what the other hand-over carries is its own affair') });
  ok(f.posts === 0 && f.end === 'running' && f.later === 1 && f.units === 'job-notification,stash-retry,stash-retry,stash-reachable' && f.left === 0, 'that turn\'s end cannot post it: the late start comes back for the word, handed once', f);
  ok(alone.posts === 0 && alone.later === 0 && alone.left === 1, 'RED CONTROL (what the other hand-over carries is its own affair): the word waits for a prompt nobody types', alone);
  ok(ends.posts === 0 && ends.later === 0 && ends.left === 1, 'RED CONTROL (it comes back for nothing): the word waits for a prompt nobody types', ends);
});

report();
