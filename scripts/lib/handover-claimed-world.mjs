// scripts/lib/handover-claimed-world.mjs — THE ONE WORLD of test-handover-claimed-words, test-handover-comes-back and test-handover-after-lift (lane bl-ci, 主开发 r18795): the first suite's own
// lines, moved word for word — a hub over a scratch folder (the real routes, deliverer, jobs engine, hand-over view and resume line, each file through a writer of its own), the two stores, the
// three roads, the scene of a word told by an answer, a scene over a hub of its own with its looks, and the word left alone. Each suite has its own scratch root.
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from '../scratch.mjs';
import { checker } from './check.mjs';
import { roomyDoors } from './door-budget.mjs';
import { parkLanding } from './park-landing.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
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
// (a frame that went out is followed by a look at what is left — capOver, for what the park held — and that look forgets what the frame took out of the list: a second road to the same end. NOT_ASKED cuts it, so that a copy without the first shows what the first is for)
const NOT_ASKED = ['if (went ? leftOf(cid).length || pastFrame(cid).length : !due) return;', 'if (went || !due) return;'];
const OWED = { held: { kind: 'not-running' } }, STAYS_LEFT = ['if (!passed.includes(e) && (e.ho === id || !heldBefore(e, w))) set.delete(e); }', 'if (false) set.delete(e); }'];
/** one scene over a hub of its own; `minutes(n)`: n looks, a minute apart, each after the strip asked for the session's facts */
const over = async (tag, S, fn, more = {}) => {
  const H = hub(dirOf(tag), { S, ...more });
  try { return await fn(H, async (n) => { for (let i = 0; i < n; i++) { H.c.now += MIN; H.strip(); await H.looks(); } }, (fact, what) => { if (!fact) throw new Error(`NOT FORMED: ${what}`); }); } finally { H.deliver.closeRetries(); H.kill(); TC._newProcess(); }
};
/** a message told by an answer, passed by at the turn's end (the chain that comes back stands), then that answer lost */
const leftAlone = async (H, form) => { const s = H.goLive(); STORES.message.put(H, 'WORD-LEFT'); await H.answer(); H.deliver.armStashHandover(CID, 'inline-cap'); await H.turnEnds(); form(H.later.length === 1 && H.posts.length === 0, 'the held word is passed by and looked after'); lost(s); };

export { ok, report, SP, WP, SH, DWO, TC, SG, JobManager, copyOf, until, CID, WID, MIN, dirOf, hub, STORES, oneOf, times, lost, ROADS, scene, run, AGAIN, TAKES_ALL, NAMES, WHAT, OWED, STAYS_LEFT, NOT_ASKED, over, leftAlone };
