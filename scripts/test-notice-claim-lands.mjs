#!/usr/bin/env node
// test-notice-claim-lands — B-574d (主开发 r17823, lane lg-store-writes): THE WAITING NOTICES OF BACKGROUND WORK ARE WRITTEN OFF THE HUB'S LOOP,
// and what must not go before the disk has them waits for that landing there. A notice OWED A WAKE is told (by a prompt's answer) or posted (by a
// hand-over) once its claim is on the disk: a start takes a claimed notice for one that may have been read and wakes nobody for it; without the claim a
// kill right behind the answer wakes the conversation for it again, a billed turn. FAST, in-process: the REAL routes, jobs engine, deliverer and
// hand-over view over scratch folders, each hub with a writer of its own whose thread holds job-notifications.json; the view's looks are run by hand.
//   ① a prompt's answer, and a session's start: it waits for the claim off the loop, a second at most, whatever comes in it, only where a notice is owed a wake, and says what the words are by then
//   ② THE HUB KILLED right behind that answer: the next start posts nothing. RED: without the wait it posts again, one unit
//   ③ a hand-over that holds such a notice posts nothing before the claim is on the disk, and once it is, once; any other goes on at the bound, as the
//     messages do, and says so; a file held unread owes nothing
//   ④ the disk does not take it for hours: the look comes back past its twelfth time, after an hour For you says it once, as an item of its own, and the storage's answer posts it once;
//     that item goes with the first claims the disk takes, whatever the post then answers, and is said again where the conversation goes on under another id
//   ⑤ what may come between: whose call it is and the reads before the claim, all in one clock; the Context read again behind the wait, a notice that comes during it, a hub that ends in it, a refused write, a copy whose original is still in the park,
//     a second prompt, a notice the answer has no room for, a read that throws
// Run: node scripts/test-notice-claim-lands.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker();
const ROOT = scratchDir('noticeclaim');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const AP = 'src/agent-routes.js', SP = 'src/server/stash-handover.js', JP = 'src/jobs.js', WP = 'src/server/jobs-wiring.js';
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js')), SH = require(path.join(REPO, SP)), AR = require(path.join(REPO, AP)), TC = require(path.join(REPO, 'src/turn-carry.js'));
const JM_MODEL = require(path.join(REPO, 'src/job-model.js')), { JobManager } = require(path.join(REPO, JP)), JW = require(path.join(REPO, WP));
const SWM = require(path.join(REPO, 'src/store-writer.js')), STANDS = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs'));
const asModule = (rel, code) => { const abs = path.join(REPO, rel); const m = new Module(abs, null); m.filename = abs; m.paths = Module._nodeModulePaths(path.dirname(abs)); m._compile(code, abs); return m.exports; };
const copyOf = (rel, edits, name) => { let code = fs.readFileSync(path.join(REPO, rel), 'utf8'); for (const [a, b] of edits) code = anchored(code, a, b, name); return asModule(rel, code); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fact, what, boundMs = 8000) => { const end = Date.now() + boundMs; for (;;) { if (fact()) return true; if (Date.now() >= end) throw new Error(`NOT FORMED: ${what}`); await sleep(2); } };

const CID = 'eeeeeeee-0000-4000-8000-000000000057', WID = 'w-gamma', TOKEN = 'vsst_' + 'gamma-notice', NOTES = 'job-notifications.json';
const MIN = 60e3, OWED = { held: { kind: 'rate-floor' } }, RIDES = { held: { kind: 'spend-cap' } };
const rowsOf = (dir) => { try { return JSON.parse(fs.readFileSync(path.join(dir, 'jobs', NOTES), 'utf8'))[CID] || []; } catch { return []; } };
// the answer's bound is the product's own in the one leg about it; elsewhere a loaded machine's landing gets room (the hold itself is lifted by a fact)
const BOUND = 'const OWED_CLAIM_MS = 1000;', ROOMY = [BOUND, 'const OWED_CLAIM_MS = 20000;'];
const ROUTES = copyOf(AP, [ROOMY], 'the answer\'s bound');
// …and the legs that ask whether all of it stays inside ONE bound have one of a second and a half, and look 0.4 s behind it
const WIDER = [BOUND, 'const OWED_CLAIM_MS = 1500;'], ROUTES_WIDER = copyOf(AP, [WIDER], 'a bound of a second and a half'), LANDS_LATE_MS = 600;
// …and those that ask what one call's waits leave each other have a short clock for the whole call: the machine's, or, where the call brings one, THE SCENE'S OWN
const WHOLE_MS = 600, CLOCK = [['const TURN_WAITS_MS = OWED_CLAIM_MS + 1800;', 'const TURN_WAITS_MS = ' + WHOLE_MS + ';'], ['function waitLeft(req) { if', 'function waitLeft(req) { const performance = req.clock || globalThis.performance; if']];
const ROUTES_SHORT = copyOf(AP, CLOCK, 'a short clock for the whole call');
// THE FIRST WAIT OF BOTH DOORS, whose call it is (src/server/window-standing.js): placed here, for the calls alone that bring a clock, a third of it long; any other call has none, as before
const WSM = require(path.join(REPO, 'src/server/window-standing.js')), heardOnce = new WeakSet();
WSM.install({ ...WSM.NONE, heard: (req, res, route) => { if (!req.clock || heardOnce.has(req)) return false; heardOnce.add(req); req.clock.third().then(() => route(req, res)); return true; } });
const PLACED = 'a throw of this suite'; process.on('unhandledRejection', (e) => { if (!e || e.message !== PLACED) throw e; });   // (the red copies that catch nothing)
let seq = 0;

/** ONE HUB PROCESS over `dir`. `A` / `S` / `J` = the routes, the hand-over view, the jobs engine (the REAL ones, or a red copy); `claimLandMs`: a hand-over's bound for its claim; `sigs`: the Context
 *  read (tasks.readSignatures); `member`: who is in a Task Group (tasks.membershipRead); `groups`: the agent groups' engine; `rescue`: bytes the answer keeps free for a line; `spendNo`: how many asks the spend gate refuses first */
function hub(dir, { A = ROUTES, S = SH, J = JobManager, claimLandMs = 8000, graceMs = undefined, sigs = null, member = null, groups = null, rescue = '', spendNo = 0 } = {}) {   // `graceMs`: a third of it bounds a wait on the loop (the one copy that makes one)
  const c = { now: Date.now() }, stand = STANDS.make(path.join(dir, `ctl-${++seq}`));
  const writer = SWM.create({ workerPath: stand.path, log: { warn() { }, log() { }, error() { } }, ...(graceMs ? { graceMs } : {}) }), sessions = new Map(), inbox = new Set(), posts = [], units = [], logs = [], later = [], filed = [], shut = [], log = (...a) => logs.push(a.join(' '));
  let flushes = 0; const flush = writer.flushSync; writer.flushSync = function (names, o) { if ((names || []).some((f) => path.basename(String(f)) === NOTES)) flushes++; return flush.call(this, names, o); };
  const deliver = DELIVER.create({
    dataDir: dir, activeSessions: sessions, serverSetting: () => undefined, retryClock: { now: () => c.now, setTimeout: () => ({}), clearTimeout() { } }, log, renderBatch: AR.renderMsgStash, writer,
    peerMsg: { findPeer: (cid) => (inbox.has(cid) ? { name: cid, socketPath: '/dev/null', pid: process.pid } : null), postToPeer: async (peer, text) => { posts.push({ text, stamped: rowsOf(dir).filter((n) => n.ho).length }); return { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true,
    authorizeSpend: ({ reason }) => { if (spendNo-- > 0) return { ok: false, why: 'hour-cap', reason: 'the hour is full', limits: { perIdentityHour: 1 } }; units.push(reason); return { ok: true, identity: { key: 'slot-1', name: 'Personal' }, hold: { id: `h${units.length}` } }; }, noteSpend: () => { }, releaseSpend: () => { },
  });
  const jm = new J({ dataDir: path.join(dir, 'jobs'), writer, log, broadcast: () => { }, notifyUser: () => { }, noticeWakeWaiting: (o) => { filed.push(o); return `ut-${filed.length}`; }, resolveWakeWaiting: () => { shut.push('nothing waits'); return 1; }, resolveWakeUnsaved: () => { shut.push('the disk took it'); return 1; } });
  jm.init(); for (const t of jm._timers || []) { clearInterval(t); clearTimeout(t); } jm._timers = [];
  let marks = null; const follow = deliver.followWith; deliver.followWith = (m) => { marks = m; return follow(m); };
  const view = S.create({ activeSessions: sessions, getDeliver: () => deliver, getJobs: () => jm, getGroups: () => null, broadcastSessions: () => { }, renderMsgStash: AR.renderMsgStash, renderNotifStash: JM_MODEL.renderNotifStash, debounceMs: 5, handoverLandMs: 2000, claimLandMs, writer, log: { log, warn: log }, now: () => c.now, dataDir: dir,
    schedule: (fn, ms) => { if (ms < 1000) { const t = setTimeout(fn, ms); t.unref?.(); return t; } later.push({ fn, ms }); return null; } });   // its own looks of a second and more: kept, run by `look`
  const routes = {}, on = (verb) => (p, h) => { routes[`${verb} ${p}`] = h; }, app = { get: on('GET'), post: on('POST'), put() { }, delete() { }, use() { } };
  A.setupAgentRoutes({ app, activeSessions: sessions, tasks: { groupsForSession: () => [], ...(sigs ? { readSignatures: (g, o) => sigs(H, o || {}) } : {}), ...(member ? { membershipRead: (a, o) => member(H, o || {}) } : {}), _persistRescueLine: () => rescue, backlogNudgeFor: () => '' },
    sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { }, dropNotices() { } }, SessionStatusManager: { renderNotices: () => '', renderNotice: () => '' },
    userTodos: {}, sessionStatusKey: (s) => 'claude:' + s.claudeSessionId, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, deliver, getGroups: () => groups });
  view.register(app);
  const call = (route, { headers = {}, body = {}, params = {}, clock } = {}) => new Promise((resolve, reject) => {
    const l = console.log, w = console.warn; console.log = console.warn = log;
    let code = 200; const res = { json: (o) => resolve({ status: code, ...(o || {}) }), status: (x) => { code = x; return res; }, setHeader() { } };
    try { Promise.resolve(routes[route]({ headers, body, params, query: {}, clock }, res)).catch(reject); } catch (e) { reject(e); } finally { console.log = l; console.warn = w; }
  });
  const H = { dir, c, stand, W: writer, jm, view, deliver, posts, units, logs, later, filed, shut, inbox, marks: () => marks, flushes: () => flushes, refusals: () => spendNo, refuse: (n) => { spendNo = n; }, session: () => sessions.get(WID) };
  H.goLive = () => { sessions.set(WID, { claudeSessionId: CID, backendSessionId: CID, name: 'gamma', mode: 'chat', backend: 'claude', agentToken: TOKEN, cwd: ROOT, _isStreaming: false, _toolsIntroSeen: true, _mgrIntroSeen: true }); inbox.add(CID); };
  /** the one hub with a short grace (`graceMs`) gives its engine a third of it to have its lock on the disk; where a loaded machine takes longer the engine is read-only until the lock lands, and a claim of it is no claim: it has started first */
  H.started = async () => { if (jm.ready && !jm.readOnly) return; await until(() => jm.ready && !jm.readOnly, 'the engine has its lock and has read its files'); for (const t of jm._timers || []) { clearInterval(t); clearTimeout(t); } jm._timers = []; };
  H.put = async (w, more) => { await H.started(); const q = jm.pendingNotifs.get(CID) || []; q.push({ jobId: 'jb-' + w.toLowerCase(), jobName: 'nightly', text: w, ts: c.now, urgency: 'low', ...more }); jm.pendingNotifs.set(CID, q); jm._saveNotifs(); await H.landed(); };
  H.landed = async () => { if (!(await jm.whenNotifsLanded({ timeoutMs: 8000 })).landed) throw new Error('NOT FORMED: a healthy disk takes the notices'); await new Promise((r) => setImmediate(r)); };
  H.answer = (clock) => call('GET /api/agent/prompt-context', { headers: { authorization: `Bearer ${TOKEN}`, 'x-vibespace-confirm': '1' }, clock });
  H.begin = (clock) => call('GET /api/agent/task-context', { headers: { authorization: `Bearer ${TOKEN}`, 'x-vibespace-confirm': '1' }, clock });   // a session's start: a resume
  H.press = () => call('POST /api/sessions/:id/stash/hand-over', { headers: { 'sec-fetch-site': 'same-origin' }, params: { id: WID } });
  /** PLACED: the notices' file held on the writer's thread until `let` */
  H.hold = () => { stand.clearApplied(NOTES); stand.holdUntil(NOTES); };
  H.let = () => { stand.unhold(NOTES); };
  H.quiet = () => until(() => view.inFlightCount() === 0, 'the hand-overs in flight are over');
  H.summary = () => { view.summaryFor(sessions.get(WID)); };   // (the strip's own read arms the looks for what is owed a wake)
  /** the looks that stand, each at its own hour */
  H.look = async () => { const l = later.splice(0); if (l.length) c.now += Math.max(...l.map((t) => t.ms)); for (const t of l) await t.fn(); await sleep(3); await H.quiet(); return l.length; };
  H.kill = () => { try { writer.stop(); } catch { /* ends */ } try { deliver.closeRetries(); } catch { /* ends */ } };   // nothing it still owes lands after
  return H;
}
const count = (t, w) => String(t || '').split(w).length - 1;
const dirOf = () => { const d = path.join(ROOT, `h-${++seq}`); fs.mkdirSync(path.join(d, 'jobs'), { recursive: true }); return d; };
/** one scene over one folder; every hub it makes ends with it */
async function on(fn) { const dir = dirOf(), all = [], mk = (o) => { const H = hub(dir, o); all.push(H); return H; }; try { return await fn(mk, dir); } finally { for (const H of all) { H.let(); H.kill(); } TC._newProcess(); } }

const SCENES = {
  // the notice's claim is held; its words change meanwhile (a clear); the storage answers; the hub is killed right behind the answer and starts again
  answer: (o = {}, start = false) => on(async (mk) => {
    const H = mk(o); H.goLive(); await H.put('WORD-ONE', OWED);
    H.hold(); let a = null, turns = 0; const clock = setInterval(() => { turns++; }, 5), p = (start ? H.begin() : H.answer()).then((x) => { a = x; });
    await until(() => a || H.stand.applied(NOTES).includes('hold'), 'the claim met the hold'); await sleep(40);
    const r = { early: !!a, turns, flushes: H.flushes() };
    if (!a) { H.jm.pendingNotifs.get(CID)[0].text = 'WORD-NOW'; H.let(); }
    await p; clearInterval(clock);
    r.file = rowsOf(H.dir).map((n) => n.ho).join(); r.now = count(a.context, 'WORD-NOW'); r.old = count(a.context, 'WORD-ONE'); r.mark = H.jm.pendingNotifs.get(CID)[0].ho; r.delivery = !!a.delivery;
    H.kill(); TC._newProcess(); const N = mk({ ...o, claimLandMs: 8000 }); N.goLive(); N.summary(); for (let i = 0; i < 4; i++) await N.look();
    r.next = { posts: N.posts.length, units: N.units.length, waits: (N.jm.pendingNotifs.get(CID) || []).length };
    return r;
  }),
  // past the product's own bound the prompt goes on
  bound: () => on(async (mk) => {
    const H = mk({ A: AR }); H.goLive(); await H.put('WORD-ONE', OWED); H.hold();
    let waited = false; const t = setTimeout(() => { waited = true; }, 900), a = await H.answer(); clearTimeout(t); return { waited, told: count(a.context, 'WORD-ONE'), held: H.stand.applied(NOTES).join(), onDisk: rowsOf(H.dir).some((n) => n.ho), flushes: H.flushes() };
  }),
  // the Context read was too old by the end of the wait, and is asked again: behind it the claim must still stand. Placed: once that read is over the disk takes nothing more
  sigs: (o = {}) => on(async (mk) => {
    let asked = 0; const H = mk({ ...o, sigs: (h) => (++asked !== 2 ? null : (async () => { await new Promise((r) => setImmediate(r)); await h.landed(); h.hold(); })()) });
    H.goLive(); await H.put('WORD-ONE', OWED); let file = null; const a = await H.answer().then((x) => { file = rowsOf(H.dir).map((n) => n.ho).join(); return x; }); return { asked, file, told: count(a.context, 'WORD-ONE') };
  }),
  // a second one comes while the first one's claim is held
  newcomer: (o = {}) => on(async (mk) => {
    const H = mk(o); H.goLive(); await H.put('WORD-ONE', OWED); H.hold();
    let file = null; const p = H.answer().then((x) => { file = rowsOf(H.dir).map((n) => n.ho).join(); return x; });
    await until(() => H.stand.applied(NOTES).includes('hold') || file !== null, 'the claim met the hold'); H.jm.pendingNotifs.get(CID).push({ jobId: 'jb-two', jobName: 'nightly', text: 'WORD-TWO', ts: H.c.now, urgency: 'low', ...OWED }); H.jm._saveNotifs(); H.let();
    const a = await p; return { file, told: [count(a.context, 'WORD-ONE'), count(a.context, 'WORD-TWO')] };
  }),
  // the hub is told to end while an answer waits (the exit's order: its first pass, the engine's end, its last pass): that answer is not given
  stop: (o = {}) => on(async (mk) => {
    const H = mk(o); H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); const p = H.answer(); await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold');
    H.let(); H.W.beginExit(); H.W.exitFlush({ only: 'rank0' }); H.jm.shutdown(); H.W.exitFlush(); const file = rowsOf(H.dir).map((n) => n.ho || 'free').join(); H.kill(); await Promise.race([p.catch(() => { }), sleep(50)]);
    TC._newProcess(); const N = mk({ ...o, claimLandMs: 8000 }); N.goLive(); N.summary(); for (let i = 0; i < 4 && !N.posts.length; i++) await N.look();
    return { file, posts: N.posts.length, units: N.units.length };
  }),
  // the storage refuses the claim's write by name
  code: (o = {}) => on(async (mk) => {
    const H = mk({ ...o }); H.goLive(); await H.put('WORD-ONE', OWED); H.stand.failOn(NOTES, true); const a = await H.press(); await H.quiet();
    return { status: a.status, posts: H.posts.length, said: H.logs.filter((l) => /of job results/.test(l)).map((l) => (/of job results (.*?) — nothing is posted/.exec(l) || [])[1]).join() };
  }),
  // a copy taken from the park a moment ago, owed no wake: its original leaves the park at its landing, and would post by itself after a kill
  park: (o = {}) => on(async (mk) => {
    const H = mk({ ...o, claimLandMs: 150 }); H.goLive(); H.hold(); let left = false; const item = H.jm._stashNotif(CID, { id: 'jb-one', name: 'nightly', state: 'exited', owner: { conversation: { id: CID } } }, { what: 'WORD-ONE' }, 'the hour is full', { ...RIDES, park: 'rt-1' });
    H.jm._taken(item).ride(() => { left = true; }); const a = await H.press(); await H.quiet(); const r = { code: a.status === 200 ? 200 : `${a.status}/${a.code}`, first: H.posts.length, before: left };
    H.let(); await H.landed(); for (let k = 0; k < 60 && !H.posts.length; k++) { await H.press(); await H.quiet(); } return { ...r, left, posts: H.posts.length };
  }),
  // a window whose next conversation has not begun: its start tells nothing that waits, and so it claims nothing and waits for nothing
  next: (o = {}) => on(async (mk) => {
    const H = mk(o); H.goLive(); H.session()._nextWaits = true; await H.put('WORD-ONE', OWED); H.hold();
    let a = null; const p = H.begin().then((x) => { a = x; }); await until(() => a, 'answered at once', 1500).catch(() => { }); const early = !!a, mark = H.jm.pendingNotifs.get(CID)[0].ho || 'free'; H.let(); await p;
    return { early, mark, told: count(a.context, 'WORD-ONE') };
  }),
  // a second prompt of the conversation, another device's, while the first one's claim is held
  second: (o = {}) => on(async (mk) => {
    const H = mk(o); H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); const p = H.answer(); await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold');
    let b = null; const q = H.answer().then((x) => { b = x; }); await until(() => b, 'answered at once', 1500).catch(() => { }); const early = !!b; H.let(); const a = await p; await q;
    return { early, told: [count(a.context, 'WORD-ONE'), count(b.context, 'WORD-ONE')] };
  }),
  // the answer has no room for it: it was claimed, and is not told; the hub is killed behind that answer
  leftOut: (o = {}) => on(async (mk) => {
    const H = mk({ ...o, rescue: 'x'.repeat(9300) }); H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); const p = H.answer(); await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold'); H.let();
    const a = await p; await H.landed(); const r = { told: count(a.context, 'WORD-ONE'), file: rowsOf(H.dir).map((n) => n.ho || 'free').join() };
    H.kill(); TC._newProcess(); const N = mk({ ...o, claimLandMs: 8000 }); N.goLive(); N.summary(); for (let i = 0; i < 4 && !N.posts.length; i++) await N.look(); return { ...r, posts: N.posts.length };
  }),
  // the storage refuses the claim's write by name, at a prompt
  codePrompt: (o = {}) => on(async (mk) => {
    const H = mk({ A: ROUTES_WIDER, ...o }); H.goLive(); await H.put('WORD-ONE', OWED); H.stand.failOn(NOTES, true); let late = false; const t = setTimeout(() => { late = true; }, 1100), a = await H.answer(); clearTimeout(t);
    return { late, refused: H.stand.applied(NOTES).includes('fail'), told: count(a.context, 'WORD-ONE') };
  }),
  // the claim lands late, and a second notice has come by then, whose own claim is held
  oneBound: (o = {}) => on(async (mk) => {
    const H = mk({ A: ROUTES_WIDER, ...o }); H.goLive(); await H.put('WORD-ONE', OWED); const first = H.jm.landsFirst.bind(H.jm); let asks = 0; H.jm.landsFirst = (...a) => { if (++asks === 2) H.hold(); return first(...a); }; H.hold();
    const wait = H.jm.whenClaimOnDisk.bind(H.jm), given = []; H.jm.whenClaimOnDisk = (x) => { given.push(x.timeoutMs); return wait(x); };   // what each claim is given, by the product's own reckoning: never how long it took here (a machine that stood past the bound gives no second one, and rightly)
    const p = H.answer(); await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold'); await sleep(LANDS_LATE_MS);
    H.jm.pendingNotifs.get(CID).push({ jobId: 'jb-two', jobName: 'nightly', text: 'WORD-TWO', ts: H.c.now, urgency: 'low', ...OWED }); H.jm._saveNotifs(); H.let();
    const a = await p; return { given, asks, told: [count(a.context, 'WORD-ONE'), count(a.context, 'WORD-TWO')] };
  }),
  // the claim lands late, and both reads asked again behind it meet a folder that does not answer (each waits for its bound, as theirs do)
  reads: (o = {}) => on(async (mk) => {
    const got = [], slow = (name, own) => { let n = 0; return (_h, { boundMs = own }) => { if (++n !== 2) return null; got.push(`${name} ${boundMs === own ? 'its own' : 'what is left'}`); return sleep(boundMs); }; };
    const H = mk({ A: ROUTES_WIDER, member: slow('members', 700), sigs: slow('context', 700), ...o }); H.goLive(); await H.put('WORD-ONE', OWED); H.hold();
    const p = H.answer(); await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold'); await sleep(LANDS_LATE_MS); H.let();
    const a = await p; return { got: got.join(), told: count(a.context, 'WORD-ONE') };
  }),
  // the waits before the claim take most of what one call may wait for (WHOLE_MS), whose call it is a third, who is a member another: what is given, the claim and the groups' logs, is what they left, so each may
  // wait until the clock's end, not past it. THAT CLOCK STANDS STILL BUT FOR THOSE TWO WAITS: by the machine's own a loaded one's two thirds came to more than the whole, and the product's right answer (nothing is left) read as a fault
  whole: (o = {}, start = false) => on(async (mk) => {
    let t = 0, n = 0, claimTill = null, logsTill = null; const clock = { now: () => t, third: async () => { await null; t += WHOLE_MS / 3; return null; } };
    const H = mk({ A: ROUTES_SHORT, member: () => (++n === 1 ? clock.third() : null), groups: { post: async () => ({ ok: false }), logsReady: (_c, ms) => { logsTill = t + ms; return null; }, reportsForTurn: () => ({ text: '', marks: [] }) }, ...o }), claim = H.jm.claimOwed.bind(H.jm); H.jm.claimOwed = (c, w, x) => { claimTill = t + x.timeoutMs; return claim(c, w, x); };
    H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); const a = await (start ? H.begin(clock) : H.answer(clock)); H.let(); return { waited: t, claimTill, logsTill, told: count(a.context, 'WORD-ONE') };
  }),
  // a read whose own bound does not come: who is a member, or the Context read
  stuck: (o = {}, which = 'member') => on(async (mk) => {
    let n = 0; const H = mk({ A: ROUTES_SHORT, [which]: () => (++n === 1 ? new Promise(() => { }) : null), ...o }); H.goLive(); await H.put('WORD-ONE', OWED);
    let a = null; H.answer().then((x) => { a = x; }); await until(() => a, 'answered all the same', 1500).catch(() => { }); return { asked: n > 0, answered: !!a, told: a ? count(a.context, 'WORD-ONE') : 0 };
  }),
  // what throws behind the wait: one of the two reads, or the wait itself
  throws: (o = {}, where = 'members') => on(async (mk) => {
    const at = (name) => { let n = 0; return () => { if (++n === 2 && where === name) throw new Error(PLACED); return null; }; }, H = mk({ member: at('members'), sigs: at('context'), ...o }); H.goLive(); await H.put('WORD-ONE', OWED);
    if (where === 'wait') H.jm.whenClaimOnDisk = async () => { throw new Error(PLACED); };
    let a = null; H.answer().then((x) => { a = x; }); await until(() => a, 'answered all the same', 1500).catch(() => { }); return { answered: !!a, told: a ? count(a.context, 'WORD-ONE') : 0, delivery: !!(a && a.delivery) };
  }),
  // two that no wake is owed for: nothing to wait for
  rides: (o = {}) => on(async (mk) => {
    const H = mk(o); H.goLive(); await H.put('WORD-CAP', RIDES); await H.put('WORD-FACT', { ...OWED, noWake: true }); H.hold();
    let a = null; const p = H.answer().then((x) => { a = x; }); await until(() => a, 'answered at once', 1500).catch(() => { }); const early = !!a; H.let(); await p;
    return { early, told: [count(a.context, 'WORD-CAP'), count(a.context, 'WORD-FACT')] };
  }),
  // a press over a held claim, and again once the storage has answered; `more`: which notice
  press: (o = {}, more = OWED) => on(async (mk) => {
    const H = mk({ ...o, claimLandMs: 150 }); H.goLive(); await H.put('WORD-ONE', more);
    H.hold(); let turns = 0; const clock = setInterval(() => { turns++; }, 5), a = await H.press(); clearInterval(clock); await H.quiet();
    const r = { first: { code: a.status === 200 ? 200 : `${a.status}/${a.code}`, posts: H.posts.length, units: H.units.length, free: (H.jm.pendingNotifs.get(CID) || []).filter((n) => !n.ho).length, turns, said: H.logs.filter((l) => /of job results.*(?:the post goes on|nothing is posted)/.test(l)).map((l) => /the post goes on|nothing is posted/.exec(l)[0]).join() } };
    await until(() => H.stand.applied(NOTES).includes('hold'), 'the claim met the hold'); H.let(); await H.landed();
    for (let k = 0; k < 60 && !H.posts.length; k++) { await H.press(); await H.quiet(); }   // a loaded machine may miss the claim's 150 ms: the press again, as a person's
    await H.landed(); return { ...r, posts: H.posts.length, stamped: (H.posts[0] || {}).stamped, left: (H.jm.pendingNotifs.get(CID) || []).length, flushes: H.flushes() };
  }),
  // the notices' file could not be read at the start: a claim of what came since is in memory alone
  unread: (o = {}) => on(async (mk) => {
    const H = mk({ ...o, claimLandMs: 150 }); H.goLive(); await H.put('WORD-ONE', OWED); H.jm._notifsWait = () => true; H.hold();   // THE STAND-IN: the hold's own answer
    const a = await H.press(); await H.quiet(); return { status: a.status, posts: H.posts.length };
  }),
  // the disk takes nothing: the looks go on by themselves, sixteen of them, more than an hour in all; it takes the notices again; then it takes none a second time, as long
  // `turn`: the road of a turn's end alone, for the wake's own chain has ended (the spend gate refused it once)
  refused: (o = {}, turn = false) => on(async (mk) => {
    const H = mk({ claimLandMs: 40, spendNo: turn ? 1 : 0, ...o }), arm = async () => { if (!turn) { H.summary(); return; } H.deliver.armStashHandover(CID, 'inline-cap'); await H.deliver.noteTurnEnd(H.session()); await H.quiet(); };
    H.goLive(); await H.put('WORD-ONE', OWED); if (turn) { H.summary(); for (let i = 0; i < 60 && H.refusals() > 0; i++) await H.look(); if (H.refusals() > 0) throw new Error('NOT FORMED: the gate refuses the wake once, and its chain ends'); await H.landed(); H.c.now += 31 * MIN; } H.hold(); await arm();   // (31 minutes: a look of that chain may miss its 40 ms on a loaded machine, which begins the hour's count. The product ends it as that claim lands; the copy that has no such end lets it go after half an hour without one, so what follows is counted from its own first refusal in both)
    // (what For you says is counted from here: on a crowded machine the looks above may miss their 40 ms for more than an hour of this clock, and it says that, rightly)
    const t0 = H.c.now, had = H.filed.length, said = () => H.filed.slice(had), r = { hour: null, looks: 0 };
    for (let i = 0; i < 16; i++) { if (!(await H.look())) break; r.looks++; if (said().length && r.hour === null) r.hour = Math.round((H.c.now - t0) / MIN); }
    Object.assign(r, { posts: H.posts.length, units: H.units.length, filed: said().map((f) => f.unsaved === true), over: Math.round((H.c.now - t0) / MIN) });
    H.let(); await H.landed(); for (let i = 0; i < 60 && !H.posts.length; i++) if (!(await H.look())) break;   // (a loaded machine may miss the claim's 40 ms: the next look, as in life)
    r.after = { posts: H.posts.length, stamped: (H.posts[0] || {}).stamped, units: H.units.length }; await H.landed();
    H.c.now += 2 * MIN; await H.put('WORD-TWO', OWED); H.hold(); await arm(); for (let i = 0; i < 16; i++) if (!(await H.look())) break;
    r.second = said().length; return r;
  }),
  // an hour of it was said; then the disk takes the claim, and the spend gate refuses that post
  took: (o = {}) => on(async (mk) => {
    const H = mk({ claimLandMs: 40, ...o }); H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); H.summary(); for (let i = 0; i < 16 && !H.filed.length; i++) if (!(await H.look())) break;
    const r = { said: H.filed.length, before: H.shut.length }; H.refuse(1e6); H.let(); await H.landed(); for (let i = 0; i < 60 && !H.shut.length; i++) if (!(await H.look())) break;
    return { ...r, shut: H.shut.join(), posts: H.posts.length, waits: (H.jm.pendingNotifs.get(CID) || []).filter((n) => !n.ho).length };
  }),
  // forty minutes of it; then the conversation is resumed for a wake, and that hand-over goes; then as long again
  resumed: (o = {}) => on(async (mk) => {
    const H = mk({ claimLandMs: 40, ...o }), spell = async () => { const t0 = H.c.now; H.hold(); H.summary(); for (let i = 0; i < 16 && H.c.now - t0 < 36 * MIN; i++) if (!(await H.look())) break; const over = Math.round((H.c.now - t0) / MIN); H.let(); await H.landed(); return over; };
    H.goLive(); await H.put('WORD-ONE', OWED); const first = await spell(); let went = null; for (let i = 0; i < 60 && !(went && went.ok); i++) { const c = H.view.claimForWake(CID); went = c.ok ? await H.view.handOverWake(CID, c, { reason: 'job-notification' }) : c; await H.quiet(); }
    await H.landed(); const posts = H.posts.length; H.c.now += 2 * MIN; await H.put('WORD-TWO', OWED); const again = await spell(); return { went: went.ok, posts, first, again, said: H.filed.length };
  }),
  // an hour of it was said; then the conversation goes on under another id, and the disk refuses still
  renamed: (o = {}) => on(async (mk) => {
    const H = mk({ claimLandMs: 40, ...o }), NEXT = 'eeeeeeee-0000-4000-8000-000000000058'; H.goLive(); await H.put('WORD-ONE', OWED); H.hold(); H.summary(); for (let i = 0; i < 16 && !H.filed.length; i++) if (!(await H.look())) break;
    const s = H.session(); s.claudeSessionId = s.backendSessionId = NEXT; H.inbox.add(NEXT); H.jm.setNames((list) => list.map((x) => (x.id === CID ? { id: NEXT, at: H.c.now } : x))); H.jm.followNames(); for (const w of H.marks().waiting()) if (w.cid === CID) w.went(NEXT);
    if (!(H.jm.pendingNotifs.get(NEXT) || []).length) throw new Error('NOT FORMED: the notice goes on under the new id');
    for (let i = 0; i < 3; i++) if (!(await H.look())) break; return { said: H.filed.map((f) => (f.cid === CID ? 'the earlier id' : f.cid === NEXT ? 'the new id' : f.cid)).join(), shut: H.shut.join(), posts: H.posts.length };
  }),
};
const ROWS = [
  ['waits', 'answer', '① a prompt whose answer tells a notice owed a wake: nothing is answered while the disk holds its claim, and the loop turns meanwhile, nothing flushed on it', (r) => !r.early && r.turns > 0 && r.flushes === 0],
  ['stamped', 'answer', '…the claim is on the disk before the answer goes', (r) => r.file === 'carry' && r.mark === 'carry' && r.delivery],
  ['words', 'answer', '…and it tells the words as they are by then (one cleared meanwhile), once', (r) => r.now === 1 && r.old === 0],
  ['killed', 'answer', '② THE HUB KILLED right behind that answer: the next start wakes nobody for it, no unit; it waits for the next prompt', (r) => r.next.posts === 0 && r.next.units === 0 && r.next.waits === 1],
  ['start', 'start', '① a session\'s start tells what waits as a prompt does, and waits for the claim as it does: killed right behind it, nobody is woken for it', (r) => !r.early && r.flushes === 0 && r.file === 'carry' && r.now === 1 && r.next.posts === 0 && r.next.waits === 1],
  ['next', 'next', '① …but not the start of a window\'s next conversation, which tells nothing that waits: answered at once, nothing claimed', (r) => r.early && r.mark === 'free' && r.told === 0],
  ['bound', 'bound', '① past a second the prompt goes on, told all the same', (r) => r.held === 'hold' && r.waited && !r.onDisk && r.told === 1 && r.flushes === 0],
  ['rides', 'rides', '① one that is owed no wake holds up nothing: a kill tells it again with a prompt, free', (r) => r.early && r.told.join() === '1,1'],
  ['press', 'press', '③ a hand-over that holds one posts NOTHING while its claim is not on the disk: the press is told by name, no unit, the notice free again; the loop turned meanwhile', (r) => r.first.code === '503/claim_not_saved' && r.first.posts === 0 && r.first.units === 0 && r.first.free === 1 && r.first.turns > 0 && r.first.said === 'nothing is posted'],
  ['press-once', 'press', '…and posts it once, behind its claim, when the storage has answered', (r) => r.posts === 1 && r.stamped === 1 && r.left === 0 && r.flushes === 0],
  ['goes-on', 'pressRides', '③ one that is owed no wake is posted at the bound, and the journal says so', (r) => r.first.code === 200 && r.first.posts === 1 && r.first.said === 'the post goes on' && r.posts === 1],
  ['unread', 'unread', '③ a file that could not be read holds no claim: the post goes', (r) => r.status === 200 && r.posts === 1],
  ['sigs', 'sigs', '⑤ the Context read asked again behind the wait: the claim stands until the answer goes, and is on the disk then', (r) => r.asked === 2 && r.file === 'carry' && r.told === 1],
  ['newcomer', 'newcomer', '⑤ one that comes during the wait is claimed and waited for as well: both are on the disk before the answer tells them', (r) => r.file === 'carry,carry' && r.told.join() === '1,1'],
  ['one-bound', 'oneBound', '⑤ …all within the one bound: a newcomer that is claimed late gets what is left of it', (r) => r.given.slice(1).every((ms) => ms <= r.given[0] - LANDS_LATE_MS / 2) && r.told.join() === '1,1'],
  ['reads', 'reads', '⑤ …and so do the two reads that are asked again: folders that do not answer hold the prompt no longer', (r) => r.got === 'members what is left,context what is left' && r.told === 1],
  ['whole', 'whole', '⑤ …nor does all that a prompt waits for one behind the other, whose call it is first: the claim is given what the waits before it left, and the prompt has its context', (r) => r.waited === 2 * WHOLE_MS / 3 && r.claimTill === WHOLE_MS && r.told === 1],
  ['wholeStart', 'wholeStart', '…a session\'s start as well', (r) => r.waited === 2 * WHOLE_MS / 3 && r.claimTill === WHOLE_MS && r.told === 1],
  ['whole-logs', 'whole', '…and the groups\' logs are given what is left of it too', (r) => r.logsTill === WHOLE_MS],
  ...['stuckMember', 'stuckContext'].map((s) => [s, s, `⑤ ${s === 'stuckMember' ? 'who is a member' : 'the Context read'} does not come back at all: the prompt goes on at the end of that clock, and tells the notice`, (r) => r.asked && r.answered && r.told === 1]),
  ...['throws', 'throwsContext', 'throwsWait'].map((s) => [s, s, `⑤ ${s === 'throws' ? 'who is a member' : s === 'throwsContext' ? 'the Context read' : 'the wait itself'} throws behind the wait: the prompt is answered all the same, and tells it once`, (r) => r.answered && r.told === 1 && r.delivery]),
  ['second', 'second', '⑤ a second prompt during the wait does not wait and does not tell it; the first one does, once', (r) => r.early && r.told.join() === '1,0'],
  ['left-out', 'leftOut', '⑤ one that the answer has no room for is free again, on the disk too: the hub killed behind that answer, the next start wakes the conversation for it', (r) => r.told === 0 && r.file === 'free' && r.posts === 1],
  ['code-prompt', 'codePrompt', '⑤ a claim the storage refuses holds a prompt until the refusal, not for the second', (r) => r.refused && !r.late && r.told === 1],
  ['stop', 'stop', '⑤ THE HUB ENDS while an answer waits: the claim is given back with the exit, and the next start wakes the conversation for it, once', (r) => r.file === 'free' && r.posts === 1 && r.units === 1],
  ['code', 'code', '⑤ a claim the storage refuses is said as refused, by its code, at the refusal', (r) => r.status === 503 && r.posts === 0 && r.said === 'could not be written (EIO)'],
  ['park', 'park', '⑤ a copy whose original still lies in the park is not posted before its claim is on the disk, though no wake is owed for it; once it is there the original has left, and it is posted once', (r) => r.code === '503/claim_not_saved' && r.first === 0 && !r.before && r.left && r.posts === 1],
  ...['refused', 'refusedTurn'].flatMap((s) => [
    [`${s}-looks`, s, `④ THE DISK DOES NOT TAKE IT FOR HOURS${s === 'refused' ? '' : ' (the hand-over after a turn\'s end)'}: nothing is posted and nothing charged, and the look comes back, past its twelfth time`, (r) => r.looks === 16 && r.over > 60 && r.posts === 0 && r.units === 0],
    [`${s}-said`, s, '…after an hour For you says it, once', (r) => r.filed.length === 1 && r.filed[0] === true && r.hour >= 60 && r.hour <= 80],
    [`${s}-once`, s, '…and it is posted once the disk takes it again, one unit, behind its claim', (r) => r.after.posts === 1 && r.after.units === 1 && r.after.stamped === 1],
    [`${s}-again`, s, '…a second stretch as long after that is said anew', (r) => r.second === 2],
  ]),
  ['took', 'took', '④ the first claim that the disk takes ends what For you says, though the spend gate refuses that post: the notice waits on', (r) => r.said === 1 && r.before === 0 && r.shut === 'the disk took it' && r.posts === 0 && r.waits === 1],
  ['resumed', 'resumed', '④ a hand-over that goes as the conversation is resumed ends the hour\'s count too: what is refused before it and after it is not added up', (r) => r.went && r.posts === 1 && r.first < 60 && r.again < 60 && r.first + r.again > 60 && r.said === 0],
  ['renamed', 'renamed', '④ the conversation goes on under another id while the disk refuses: the item of the earlier one is closed, and the next refusal says it of the new one', (r) => r.said === 'the earlier id,the new id' && r.shut.includes('nothing waits') && r.posts === 0],
];
SCENES.pressRides = (o) => SCENES.press(o, RIDES); SCENES.refusedTurn = (o) => SCENES.refused(o, true); SCENES.start = (o) => SCENES.answer(o, true); SCENES.wholeStart = (o) => SCENES.whole(o, true); SCENES.stuckMember = (o) => SCENES.stuck(o); SCENES.stuckContext = (o) => SCENES.stuck(o, 'sigs'); SCENES.throwsContext = (o) => SCENES.throws(o, 'context'); SCENES.throwsWait = (o) => SCENES.throws(o, 'wait');
const redsOf = (s, r) => ROWS.filter(([, x, , f]) => x === s && !f(r)).map(([k]) => k);
const attempt = async (s, o) => { try { return await SCENES[s](o); } catch (e) { return { threw: (e && e.message) || String(e) }; } };

// side by side: each scene has a disk of its own and waits off the loop
const REAL = Object.fromEntries(await Promise.all(Object.keys(SCENES).map(async (s) => [s, await attempt(s)])));
for (const [, s, n, f] of ROWS) ok(!REAL[s].threw && f(REAL[s]), n, REAL[s]);

// THE FOR-YOU ITEM (the real wiring over a list that keeps its items): its sentence is the one a press gets, in the reader's language, and it is an item of its own
const cards = (W) => {
  const dir = dirOf(), list = [], held = { yes: false, waits: [] }, noApp = { get() { }, post() { }, put() { }, delete() { }, patch() { }, use() { } }, of = (id) => list.find((i) => i.id === id);
  const w = W.create({ app: noApp, dataDir: dir, broadcastAll: () => { }, log: () => { }, serverSetting: () => undefined, taskGroups: null, activeSessions: new Map(), deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'none' }) },
    userTodos: { filerKey: () => null, snapshot: () => ({ open: [], resolved: [] }), idsWhere: (f) => list.filter(f).map((i) => i.id), add: (key, it) => { const x = { ...it, id: `ut-${list.length + 1}`, status: 'open', createdAt: 100 }; list.push(x); return x; }, get: of, setStatus: (id, st, by) => { of(id).status = st; of(id).resolvedBy = by; }, isHeldUnread: () => held.yes, whenRead: (fn) => { held.waits.push(fn); } } });
  const file = (o) => w.jm.d.noticeWakeWaiting({ cid: CID, since: 1, ...o }), words = (id) => of(id).i18n, r = {};
  const away = file({}), saves = file({ unsaved: true }); r.two = away !== saves; r.held = words(saves); r.away = words(away); r.again = file({ unsaved: true }) === saves;
  r.closed = w.jm.d.resolveWakeWaiting(CID); r.open = list.filter((i) => i.status === 'open').length;
  list.splice(0); const gone = file({}); of(gone).status = 'dismissed'; r.aside = file({ unsaved: true }) !== gone;
  // the disk took a claim: that item alone goes; refused again, it is filed anew; set aside by a person, it is not
  list.splice(0); const stays = file({}), one = file({ unsaved: true }); r.took = [w.jm.d.resolveWakeUnsaved(CID), of(stays).status, of(one).status].join(); const two = file({ unsaved: true }); r.anew = two !== one; of(two).status = 'dismissed'; of(two).resolvedBy = 'user'; r.kept = file({ unsaved: true }) === two;
  // For you is not read yet: what the disk refused is filed at its read, unless it took since
  list.splice(0); w.jm.wakeOwed = () => [{ ts: 1, held: { kind: 'rate-floor' } }]; held.yes = true; const read = () => { held.yes = false; for (const fn of held.waits.splice(0)) fn(); const n = list.length; list.splice(0); held.yes = true; return n; };
  w.jm.sayWakeWaiting(CID, { unsaved: true }); const refuses = read(); w.jm.sayWakeWaiting(CID, { unsaved: true }); w.jm.diskTook(CID); r.atRead = [refuses, read()].join();
  try { w.shutdown(); } catch { /* never read its files */ } return r;
};
{
  const r = cards(JW), key = r.held.text.key, word = fs.readFileSync(path.join(REPO, 'src/stash-summary.js'), 'utf8').includes(key), dicts = ['zh', 'ja'].every((l) => fs.readFileSync(path.join(REPO, `src/lib/i18n-${l}.js`), 'utf8').includes(`"${key}": "`));
  ok(/could not save the hand-over to disk in time, so nothing was sent; the notices keep waiting$/.test(key) && word && dicts && r.held.detail === undefined && /this conversation was not running when they came$/.test(r.away.text.key), '④ the item says it in the words a press gets, with their zh and ja; one for a conversation that is away keeps its own', r);
  const own = (x) => [x.two, x.again, x.aside, x.closed, x.open].join(), red = cards(copyOf(WP, [["`${unsaved ? 'jobs-wake-unsaved' : 'jobs-wake-waiting'}:${cid}`", '`jobs-wake-waiting:${cid}`']], 'one item'));
  ok(own(r) === 'true,true,true,2,0' && own(red) === 'false,true,false,1,0', '④ …and stands beside an older one of that conversation, open or set aside; once at a time, and both close together. RED (one item for both, a copy): the older one swallows it', [own(r), own(red)]);
}

{
  const own = (x) => [x.took, x.anew, x.kept, x.atRead].join(), r = own(cards(JW)), any = own(cards(copyOf(WP, [[" && !(unsaved && i.resolvedBy === 'agent')));", '));']], 'closed for good'))), late = own(cards(copyOf(WP, [['(unsaved ? jm.diskRefuses(cid) : n.held.kind', '(unsaved || n.held.kind']], 'filed late')));
  ok(r === '1,open,done,true,true,1,0' && any === '1,open,done,false,true,1,0' && late === '1,open,done,true,true,1,1', '④ the disk takes a claim: that item alone is done; refused again it is filed anew, but not where a person set it aside, nor at a late read of For you where the disk has taken one since. RED, each a copy: closed once it is never said again; filed at the read though it is over', [r, any, late]);
}

console.log('RED COPIES: each line of the change taken out, over the scenes it governs');
const J = (edits, name, more = {}) => ({ J: copyOf(JP, edits, name).JobManager, ...more }), S = (edits, name) => ({ S: copyOf(SP, edits, name) });
const REFUSED = "      if (r && r.code === 'claim_not_saved') { heldByDisk(cid); next = [step + 1, null]; return; }", UNREACH = "      if (r && r.code === 'unreachable') {\n        const was";
const WAITED_OUT = ['    const L = await this._landsIn(this.notifsFile, timeoutMs)', '    const L = await this.whenNotifsLanded({ timeoutMs }).then((x) => ({ ok: x.landed, failed: [this._writer().whyNotDurable(this.notifsFile)].find((w) => w && w.why === \'failed\') }))'];
// one copy for the scenes of one fault (each scene meets one of its lines alone)
const once = (make) => { let made = null; return () => made || (made = make()); };
const OWN_SECOND = once(() => copyOf(AP, [...CLOCK, ['const bound = Math.min(OWED_CLAIM_MS, waitLeft(req)), end', 'const bound = OWED_CLAIM_MS, end']], 'a second of its own'));
const LATE_CLOCK = once(() => copyOf(AP, [...CLOCK, ["  waitLeft(req);   // …as at a session's start\n", ''], ["  waitLeft(req);   // the one clock of this call: it begins before the first of its waits, the next line's\n", '']], 'a late clock'));
const OWN_BOUNDS = once(() => copyOf(AP, [...CLOCK, ['Math.min(GROUP_LOGS_MS, waitLeft(req))', 'GROUP_LOGS_MS'], ...['memberRead', 'turnRead'].map((m) => [`  ${m}.add(req);\n  within(p, waitLeft(req), null).then(`, `  ${m}.add(req);\n  p.then(`])], 'bounds of their own'));
const COPIES = [
  ['the answer does not wait for the claim', () => ({ A: copyOf(AP, [ROOMY, ['  if (owedClaimed.has(req)) return false;\n', '  return false;\n']], 'no wait') }), 'answer', ['waits', 'stamped', 'words', 'killed']],
  ['the engine answers before the landing', () => J([['const { landed } = await this.whenClaimOnDisk({ timeoutMs: Math.max(0, end - monoNow()) });', 'const landed = true;']], 'no landing'), 'answer', ['waits', 'stamped', 'words', 'killed']],
  ['the answer composed before the Context read is asked again', () => ({ A: copyOf(AP, [ROOMY, ['    again(() => readMembership(req, res, sigs, s, id, left()), sigs);\n', '    tell(() => route(req, res));\n']], 'reads inside') }), 'sigs', ['sigs']],
  ['one that comes during the wait not waited for', () => J([['if (!landed || monoNow() >= end || !take()) return { landed, tell };', 'return { landed, tell };']], 'one wait'), 'newcomer', ['newcomer']],
  ['the claim left standing at the end', () => J([['    for (const giveBack of this._owedClaims || []) giveBack();', '']], 'left standing'), 'stop', ['stop']],
  ['a refusal waited out like a slow storage', () => J([WAITED_OUT], 'waited out', { claimLandMs: 300 }), 'code', ['code']],
  ['the park\'s original forgotten', () => J([['const owed = new Set(this.wakeOwed(cid, { claimed })), U = this._unlanded;', 'const owed = new Set(this.wakeOwed(cid, { claimed })), U = null;']], 'forgotten'), 'park', ['park']],
  ['every notice waited for', () => J([['const more = this.landsFirst(cid);', 'const more = (this.pendingNotifs.get(cid) || []).filter((n) => !n.ho);']], 'all'), 'rides', ['rides']],
  ['the notices written on the loop (the release)', () => J([["    if (!this._notifsUrgent()) return { ok: false, why: 'the store writer did not take it' };\n", "    this._notifsUrgent(); return this._onDisk(this.notifsFile, 'the notifications');\n"]], 'sync', { graceMs: 1500 }), 'press', ['press-once'], true],
  ['the post does not wait for a notice owed a wake', () => S([['    if (parked && (jobsOn.landed || !waking.length)) return null;\n', '    if (parked) return null;\n']], 'posts'), 'press', ['press', 'press-once']],
  ['every hand-over of a notice held back', () => S([['    if (parked && (jobsOn.landed || !waking.length)) return null;\n', '    if (parked && jobsOn.landed) return null;\n']], 'none posts'), 'pressRides', ['goes-on']],
  ['a file held unread read as not on the disk', () => J([['    if (this.readOnly || this._notifsWait()) return { landed: true, why: null };\n', '    if (this.readOnly) return { landed: true, why: null };\n']], 'unread'), 'unread', ['unread']],
  ['a refusal counted as a miss (twelve, and the look ends)', () => S([[REFUSED, "      if (r && r.code === 'claim_not_saved') heldByDisk(cid);"], [UNREACH, UNREACH.replace("r.code === 'unreachable'", "(r.code === 'unreachable' || r.code === 'claim_not_saved')")], ["(r.code === 'unreachable' || r.code === 'in_flight')) {", "(r.code === 'unreachable' || r.code === 'in_flight' || r.code === 'claim_not_saved')) {"]], 'twelve'), 'refused', ['refused-looks', 'refused-once', 'refused-again']],
  ['nobody told', () => S([['if (h.said || t - h.at < DISK_SAY_MS) return;', 'return;']], 'silent'), 'refused', ['refused-said', 'refused-again']],
  ['told at every look', () => S([['if (h.said || t - h.at < DISK_SAY_MS) return;', 'if (t - h.at < DISK_SAY_MS) return;']], 'every look'), 'refused', ['refused-said', 'refused-again']],
  ...[['refused', ['refused-again']], ['refusedTurn', ['refusedTurn-again']], ['took', ['took']], ['resumed', ['resumed']]].map(([s, want]) => [`claims on the disk do not end the spell (${s})`, () => S([['    if (ok && jobsOn.landed && parked && prep.releases.length) diskTook(nowOf(cid, prep.at));', '']], 'one spell'), s, want]),
  ['the mark goes on as said', () => S([['if (spell) spell.said = false;', '']], 'said for good'), 'renamed', ['renamed']],
  ['a session\'s start does not wait', () => ({ A: copyOf(AP, [ROOMY, ['    if (!start && claimOwedFirst(req, res, taskContextRoute, s, id)) return;', '']], 'start') }), 'start', ['start']],
  ['every start waits', () => ({ A: copyOf(AP, [ROOMY, ['    if (!start && claimOwedFirst(', '    if (claimOwedFirst(']], 'every start') }), 'next', ['next']],
  ['each newcomer with a bound of its own', () => J([['this.whenClaimOnDisk({ timeoutMs: Math.max(0, end - monoNow()) })', 'this.whenClaimOnDisk({ timeoutMs })'], ['if (!landed || monoNow() >= end || !take())', 'if (!landed || !take())']], 'fresh'), 'oneBound', ['one-bound']],
  ...[['whole', 'a prompt'], ['wholeStart', 'a session\'s start']].flatMap(([s, w]) => [[`the claim of ${w} with a second of its own`, () => ({ A: OWN_SECOND() }), s, [s]], [`the clock of ${w} begins behind the first wait`, () => ({ A: LATE_CLOCK() }), s, s === 'whole' ? ['whole', 'whole-logs'] : [s]]]),
  ...[['whole', 'the groups\' logs', ['whole-logs']], ['stuckMember', 'who is a member', ['stuckMember']], ['stuckContext', 'the Context read', ['stuckContext']]].map(([s, w, want]) => [`${w}: waited for by a bound of its own alone`, () => ({ A: OWN_BOUNDS() }), s, want]),
  ['the two reads with their own bounds', () => ({ A: copyOf(AP, [WIDER, ['left = () => ({ boundMs: Math.max(0, end - performance.now()) });', 'left = () => ({});']], 'own bounds') }), 'reads', ['reads']],
  ...['throws', 'throwsContext'].map((s) => [`a throw caught by nobody (${s})`, () => ({ A: copyOf(AP, [ROOMY, ['try { waits = read(); } catch (err) {', 'waits = read(); if (waits === null) { const err = waits;']], 'uncaught') }), s, [s]]),
  ['a wait that breaks off with its throw', () => J([['} } catch (e) { this.d.log(`[jobs] ${cid}: the wait for a claim broke off', '} } catch (e) { if (e) throw e; this.d.log(`[jobs] ${cid}: the wait for a claim broke off']], 'broke off'), 'throwsWait', ['throwsWait']],
  ['a second prompt takes what the first has claimed', () => J([['    if (!take()) return null;\n', '    if (!take()) mine.push(...this.landsFirst(cid, { claimed: true }));\n']], 'takes'), 'second', ['second']],
  ['what is left out free in memory alone', () => J([['try { return fn(); } finally { const left', 'const r = fn(); return r; { const left']], 'memory alone'), 'leftOut', ['left-out']],
  ['a refusal waited out at a prompt', () => J([WAITED_OUT], 'waited out at a prompt'), 'codePrompt', ['code-prompt']],
  ['the hand-over after a turn\'s end says nothing', () => S([[' m.n++; heldByDisk(cid);\n', ' m.n++;\n']], 'turn silent'), 'refusedTurn', ['refusedTurn-said', 'refusedTurn-again']],
];
const judged = async ([name, make, s, want]) => { let o; try { o = make(); } catch (e) { return ok(false, `RED CONTROL «${name}»: its copy could not be made`, e.message); } const r = await attempt(s, o), got = r.threw ? [r.threw] : redsOf(s, r); return ok(JSON.stringify([...got].sort()) === JSON.stringify([...want].sort()), `RED CONTROL «${name}»: exactly ${want.join(', ')} go red`, { got, r }); };
for (const c of COPIES.filter((x) => x[4])) await judged(c);   // the one that holds the loop runs alone
await Promise.all(COPIES.filter((x) => !x[4]).map(judged));
report();
