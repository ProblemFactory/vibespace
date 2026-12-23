#!/usr/bin/env node
// test-mode-doors — THE DOORS THAT ASK A CONVERSATION'S PERMISSION MODE (src/mode-reach.js, its table: scripts/test-mode-reach.mjs; the owner 2026-12-23, 主开发 r16807, lane
// bl-storage). A mode that changes nothing, where the program asked nobody: refused by name, with the way on. In this process, over the real routes; no program is started.
//   ① BACKGROUND WORK, by the real routes over the real engine (its spawn a stand-in): run, start, restart, stop and remove, for each program; what goes on all the same (a reminder, list, poll, logs)
//   ② A PERSON is never asked by it: the panel's own routes, a schedule's fire
//   ③ THE STORAGE DOOR: which command changes something on this machine, by the lists of src/channel-api.js; then the real route over the real orchestrator (a stand-in storage)
//   ④ A PAIRED MACHINE: run, pull, push, by the real routes over a stand-in manager
//   ⑤ WHAT IS STATED OF THE MODE is heard from the program's own records, kept with the conversation, and read back after a restart of the hub; a start says what it did not hand over
//   Each beside a copy of the product without that step (RED)
// Run: node scripts/test-mode-doors.mjs
import { scratchDir, scratchHome, landingWriter, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { runWorld } from './live-run-world.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), say = console.log.bind(console), cry = console.error.bind(console);
const REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ log: say, err: cry });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), later = () => new Promise((r) => setImmediate(r));
process.env.HOME = scratchHome('mode-doors-home');
const TMP = scratchDir('mode-doors'), MUT = mutantCopies('mode-doors', REPO);
const ROUTES = 'src/agent-routes.js', WIRING = 'src/server/jobs-wiring.js', EXIT = 'src/server/exit-routes.js', CXR = 'src/server/stdout/codex-events.js', ACP = 'src/server/stdout/acp-events.js', BACK = 'src/server/boot-restore.js';
const load = (f) => require(path.join(REPO, f)), F = load('src/channel-api.js'), ORCH = load('src/server/channel-api.js');
const copy = (f, a, b, tag) => MUT.load(f, anchored(text(f), a, b, tag), tag);

// ── the asking conversation: one record, dressed for each scene ──
const CONV = 'c0ffee00-0000-4000-8000-000000004a01', PEER = 'c0ffee00-0000-4000-8000-000000004b02', CWD = path.join(TMP, 'proj');
fs.mkdirSync(CWD);
const conv = (o) => ({ claudeSessionId: CONV, backendSessionId: CONV, name: 'Agent A', mode: 'chat', cwd: CWD, agentToken: 'vsst_mode_a', clients: new Map(), createdAt: 1, ...o });
const RO = { sandbox: 'read-only', approval: 'never' };
/** where nobody asked and the mode changes nothing: every one of them refused */
const NOTHING = { 'Codex, read only': { backend: 'codex', _permissionMode: 'read-only', _modeSaid: RO }, 'Codex, a sandbox picked by hand': { backend: 'codex', _permissionMode: 'default', _toolPick: { sandbox: 'read-only' } },
  'a Codex terminal': { backend: 'codex', mode: 'terminal', _permissionMode: 'read-only' }, 'OpenCode, Plan': { backend: 'opencode', _permissionMode: 'plan' }, 'Antigravity, Plan': { backend: 'antigravity', _permissionMode: 'plan', _modeSaid: { mode: 'plan' } } };
/** nothing is refused by the mode: it writes, or the program asks for itself, or nothing is known */
const GOES = { 'Claude, Accept edits': { backend: 'claude', _permissionMode: 'acceptEdits' }, 'Claude, Plan, our commands not handed over': { backend: 'claude', _permissionMode: 'plan', _modeSaid: { oursAsked: true } }, 'Claude, Allow all': { backend: 'claude', _permissionMode: 'bypassPermissions' },
  'Codex, default': { backend: 'codex', _permissionMode: 'default', _modeSaid: { sandbox: 'workspace-write', approval: 'on-request' } }, 'Codex, read only named, its wrapper says it writes': { backend: 'codex', _permissionMode: 'read-only', _modeSaid: { sandbox: 'workspace-write', approval: 'on-request' } },
  'Codex, read only, each command asked': { backend: 'codex', _permissionMode: 'read-only', _modeSaid: { sandbox: 'read-only', approval: 'untrusted' } }, 'OpenCode, no mode told yet': { backend: 'opencode', _permissionMode: null } };
const PLAN = { backend: 'claude', _permissionMode: 'plan' };

const doors = () => { const routes = {}, put = (m) => (p, ...h) => { routes[`${m} ${p}`] = h[h.length - 1]; };
  const app = { get: put('GET'), post: put('POST'), put: put('PUT'), patch: put('PATCH'), delete: put('DELETE'), use() { }, locals: {} };
  /** one call → { status, body }: `token` null = a person's page */
  const call = (key, { token = 'vsst_mode_a', params = {}, query = {}, body = {} } = {}) => new Promise((resolve, reject) => {
    let status = 200; const res = { writableFinished: true, headersSent: false, on() { return res; }, setHeader() { return res; }, status(c) { status = c; return res; }, json(o) { if (!res.headersSent) { res.headersSent = true; resolve({ status, code: (o && o.code) || null, body: o }); } return res; } };
    Promise.resolve().then(() => routes[key]({ headers: token ? { authorization: 'Bearer ' + token } : {}, params, query, body, readableEnded: true, resume() { } }, res)).catch(reject);
  });
  return { app, call, routes }; };
const agentDoors = (AR, active, parts = {}) => { const d = doors();
  AR.setupAgentRoutes({ app: d.app, activeSessions: active, tasks: { groupsForSession: () => [], grantGroupsOf: () => ({ inherited: [] }), _persistRescueLine: () => '', backlogNudgeFor: () => '', get: () => null }, sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {},
    sessionStatusKey: (s) => `${s.backend}:${s.claudeSessionId}`, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getChannels: () => null, ...parts });
  return d; };
const hushed = async (fn) => { console.log = console.warn = console.error = () => { }; try { return await fn(); } finally { console.log = say; console.warn = console.error = cry; } };

console.log('① Background Work: the conversation\'s own agent');
let made = 0;
const VERBS = ['create', 'start', 'restart', 'stop', 'rm'];
/** one hub: the real engine with its real panel routes, the real agent routes over it, one conversation; `reached` = what the engine was asked to do */
async function jobsWorld({ AR = load(ROUTES), JW = load(WIRING) } = {}) {
  const dir = path.join(TMP, 'jobs-' + (++made)), me = conv({ backend: 'claude' }), active = new Map([['w-a', me]]), person = doors(), reached = [], spawned = [];
  fs.mkdirSync(path.join(dir, 'bin'), { recursive: true });
  const jm = await hushed(() => JW.create({ app: person.app, dataDir: dir, broadcastAll() { }, userTodos: { add() { }, resolveByJob() { return 0; } }, log() { }, serverSetting: () => undefined, taskGroups: null, activeSessions: active,
    deliver: { peerReachable: () => false, liveForWake: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) } }).jm);
  jm._spawn = (job, trigger) => { spawned.push(`${job.name} ${trigger}`); (job.runs ||= []).push({ startedAt: Date.now(), trigger }); job.state = 'up'; };   // before init: nothing is ever started
  await hushed(() => jm.init()); for (const t of jm._timers || []) clearInterval(t);
  Object.assign(jm, { _budgetVerdict: () => ({ refused: false }), pressReady: () => null, startAnswer: async () => null, startReplied() { }, stopIntentAnswer: (j, r, cb) => cb() });
  const cmd = { argv: ['true'], cwd: CWD };
  /** a record as the engine's own create makes it, then given the id and the state a scene names */
  const put = (id, spec, o = {}, cid = CONV) => { const r = jm.create({ kind: 'task', name: id.slice(3), cmd, access: { view: 'all', control: 'all' }, owner: { conversation: { id: cid }, sessionId: 'w-a', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] }, ...spec }, { conversationId: cid, sessionId: 'w-a', sessionCreatedAt: 1, groups: new Set() });
    if (!r.job) throw new Error(`the scene's job was not made: ${r.error}`); const j = jm.jobs.get(r.job.id); jm.jobs.delete(j.id); Object.assign(j, { id }, o); jm.jobs.set(id, j); };
  await hushed(() => { put('jb-mine', {}); put('jb-svc', { kind: 'service' }); put('jb-theirs', {}, {}, PEER);
    // jobs of which nothing runs and which nothing starts, then jobs that read as ended or stopped and may still live: a run's records stand as the engine keeps them (`_rec`)
    let k = 20; const kept = (value) => ({ state: 'data', value }), none = { state: 'missing', final: true }, rec = (pid, exit = kept({ code: 0, scopeEmpty: true })) => ({ 'pid.json': pid, 'exit.json': exit, 'bound.json': none });
    const stamp = (o = {}) => kept({ pid: noProcessPid(k++), bootId: 'another-boot', starttime: 5, ...o }), run = (_rec, o = {}) => ({ runs: [{ startedAt: 1, endedAt: 2, exit: 0, ...o, _rec }] }), svc = { kind: 'service' }, off = { state: 'down', desiredUp: false };
    put('jb-ended', {}, { state: 'done', ...run(rec(stamp())) }); put('jb-down', svc, { ...off, runs: [] }); put('jb-parked', svc, { state: 'failed', supervise: { consecutiveFails: 6, parkedAt: 5 }, ...run(rec(stamp())) });
    put('jb-doubt', {}, { state: 'interrupted', ...run(rec({ state: 'unreadable', code: 'EIO' }, none), { exit: null }) }); put('jb-stands', {}, { state: 'interrupted', ...run(rec(stamp({ stands: true }), none), { exit: null }) });
    put('jb-unread', {}, { state: 'interrupted', ...run(rec(stamp({ stands: null }), none), { exit: null }) }); put('jb-kept', svc, { ...off, ...run(rec(stamp()), { left: { kept: true, n: 1 } }) }); put('jb-back', svc, { state: 'down', desiredUp: true, ...run(rec(stamp())) });
    // …a service refused before it ran, a task whose start never had a process; the same not confirmed; a run still open; a run the end of an update makes again; a schedule for one time that fired, its run over, waiting for the vault, waiting for the disk
    const ONCE = { kind: 'cron', cmd: undefined, schedule: { at: new Date(Date.now() + 3600e3).toISOString() }, action: { type: 'spawn-task', task: { cmd } } }, fired = { state: 'done', desiredUp: true, nextFireAt: null, runs: [] }, child = (id, of, o) => put(id, {}, { cronParent: of, ...o });
    put('jb-refused', svc, { state: 'failed', desiredUp: false, runs: [] }); put('jb-never', {}, { state: 'interrupted', ...run(rec(none, none), { exit: null, notSpawned: true, cause: 'not-started' }) }); put('jb-maybe', {}, { state: 'interrupted', ...run(rec(none, none), { exit: null, notSpawned: true, unconfirmed: true, cause: 'not-started' }) });
    put('jb-open', svc, { ...off, ...run(rec(stamp(), none), { endedAt: null, exit: null }) }); put('jb-owed', {}, { state: 'interrupted', ...run(rec(stamp()), { cause: 'update_window' }) });
    put('jb-fired', ONCE, { ...fired }); child('jb-fired-run', 'jb-fired', { state: 'done', ...run(rec(stamp())) }); put('jb-once', ONCE, { ...fired }); child('jb-once-run', 'jb-once', { state: 'waiting', waitFor: 'vault', runs: [] });
    put('jb-press', svc, { state: 'failed', desiredUp: true, ...run(rec(stamp()), { left: { kept: true, n: 1 } }) });
    put('jb-disk', ONCE, { ...fired }); child('jb-disk-run', 'jb-disk', { state: 'starting', runs: [{ startedAt: 1, diskWait: true, _waitsHere: true }] });
    put('jb-note', { kind: 'cron', cmd: undefined, schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'look at the build' } }); put('jb-sched', { kind: 'cron', cmd: undefined, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd } } }); put('jb-off', { kind: 'cron', cmd: undefined, schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd } } }, { ...off, runs: [] }); });
  { const alive = jm._verifyAlive.bind(jm); jm._verifyAlive = (st) => (st && 'stands' in st ? st.stands : alive(st)); }   // a wrapper that stands, or whose one read did not answer: said here, no process of this suite is one
  for (const f of VERBS) { const real = jm[f].bind(jm); jm[f] = (a, ...rest) => { reached.push(f === 'create' ? `create ${a.kind}` : `${f} ${a.id}`); return f === 'create' ? real(a, ...rest) : { ok: true }; }; }
  const agent = agentDoors(AR, active, { getJobs: () => jm }), dress = (o) => { for (const k of Object.keys(me)) delete me[k]; Object.assign(me, conv(o)); };
  const took = async (fn) => { reached.length = 0; const r = await hushed(fn); return { ...r, reached: reached.join() }; };
  const act = (as, verb, id) => { dress(as); return took(() => agent.call('POST /api/agent/jobs/:ref/:act', { params: { ref: id, act: verb } })); };
  const make = (as, body) => { dress(as); return took(() => agent.call('POST /api/agent/jobs', { body: { name: 'made-' + (++made), ...body } })); };
  const read = (as, key, o) => { dress(as); return took(() => agent.call(key, o)); };
  const press = (as, key, o) => { dress(as); return took(() => person.call(key, { token: null, ...o })); };
  return { jm, act, make, read, press, dress, spawned };
}
const RUN = { kind: 'task', cmd: { argv: ['true'], cwd: CWD } }, SCHED = { kind: 'cron', schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['true'], cwd: CWD } } } }, NOTE = { kind: 'cron', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'look at the build' } };
/** the five presses of a conversation → which of them the mode refused, and which reached the engine */
const five = async (w, as) => { const r = { run: await w.make(as, RUN) }; for (const [v, id] of [['start', 'jb-mine'], ['restart', 'jb-mine'], ['stop', 'jb-svc'], ['rm', 'jb-mine']]) r[v] = await w.act(as, v, id); return r; };
const no = (r) => r.status === 403 && r.code === 'mode_changes_nothing' && r.reached === '', refused = (r) => Object.keys(r).filter((k) => no(r[k])).join(), went = (r) => Object.keys(r).filter((k) => r[k].status === 200 && r[k].reached !== '').join();
const J = await jobsWorld(), ALL5 = 'run,start,restart,stop,rm';
{
  const out = {}; for (const [n, as] of Object.entries(NOTHING)) out[n] = await five(J, as);
  ok(Object.keys(out).length === 5 && Object.values(out).every((r) => refused(r) === ALL5), 'where nobody asked and the mode changes nothing, all five are refused by name and the engine is asked for none of them: a restart refused has ended no program', Object.fromEntries(Object.entries(out).map(([n, r]) => [n, `${refused(r)} | ${went(r)}`])));
  const goes = {}; for (const [n, as] of Object.entries(GOES)) goes[n] = await five(J, as);
  ok(Object.values(goes).every((r) => refused(r) === '' && went(r) === ALL5), 'where the mode writes, or the program asks for each itself, or no mode is known, all five go as before', Object.fromEntries(Object.entries(goes).map(([n, r]) => [n, `${refused(r)} | ${went(r)} | ${r.run.body.error || ''}`])));
  const plan = await five(J, PLAN);
  ok(refused(plan) === 'stop,rm' && went(plan) === 'run,start,restart', 'Claude in Plan: it asks for a run, a start and a restart itself, and a person who said yes is not refused behind it; a stop and a removal it was handed as allowed', { refused: refused(plan), went: went(plan) });
  const w = { run: out['Codex, read only'].run.body.error, stop: plan.stop.body.error, term: out['a Codex terminal'].start.body.error };
  ok(/^The job was not started\. This conversation is in «Read only»/.test(w.run) && /go on with what needs no job\.$/.test(w.run) && /^jb-svc was not stopped; it is as it was\. /.test(w.stop) && /who can stop it in Background Work; or approve your plan/.test(w.stop) && /^jb-mine was not started; it is as it was\. This terminal was started in «Read only»/.test(w.term) && /who can start it in Background Work; or end this terminal and resume the conversation in another mode/.test(w.term), 'each refusal says what was not done, and the way on: the person\'s own Stop, the mode, a terminal\'s resume', w);
  const own = {}; for (const v of ['restart', 'rm']) own[v] = (await J.act(NOTHING['Codex, read only'], v, 'jb-svc')).body.error;
  ok(/^jb-svc was not restarted; .* who can stop and start it in Background Work; or /.test(own.restart) && /^jb-svc was not removed; .* who can remove it in Background Work; or /.test(own.rm), 'a restart and a removal name the person\'s own presses too', own);
  const as = NOTHING['Codex, read only'], sched = await J.make(as, SCHED), theirs = await J.act(as, 'stop', 'jb-theirs');
  ok(no(sched) && /^The schedule was not made\./.test(sched.body.error) && no(theirs), 'a schedule that runs a command is refused at its making, and a stop of another conversation\'s job as well', { sched: sched.body, theirs: theirs.code });
  // what a mode that changes nothing still does
  const note = await J.make(as, NOTE), noteActs = []; for (const v of ['stop', 'start', 'restart', 'rm']) noteActs.push((await J.act(as, v, 'jb-note')).reached);
  ok(note.status === 200 && note.reached === 'create cron' && noteActs.join() === 'stop jb-note,start jb-note,restart jb-note,rm jb-note', 'a reminder runs no command: it is made, and its own verbs go on', { note: note.body && note.body.error, noteActs });
  const list = await J.read(as, 'GET /api/agent/jobs'), poll = await J.read(as, 'GET /api/agent/jobs/:ref', { params: { ref: 'jb-mine' } }), logs = await J.read(as, 'GET /api/agent/jobs/:ref', { params: { ref: 'jb-mine' }, query: { tail: '5' } });
  ok(list.status === 200 && list.body.jobs.some((j) => j.id === 'jb-mine') && poll.status === 200 && logs.status === 200, 'list, poll and logs answer', [list.status, poll.status, logs.status]);
  const ended = [await J.act(as, 'stop', 'jb-ended'), await J.act(as, 'rm', 'jb-ended')], again = await J.act(as, 'start', 'jb-ended');
  ok(ended.every((r) => r.status === 200 && r.reached !== '') && no(again), 'a job that has ended can be cleared away; started again it cannot', { ended: ended.map((r) => r.code), again: again.code });
  const OVER = ['jb-ended', 'jb-down', 'jb-parked', 'jb-off', 'jb-refused', 'jb-never', 'jb-fired', 'jb-fired-run'], LIVES = ['jb-doubt', 'jb-stands', 'jb-unread', 'jb-kept', 'jb-back', 'jb-maybe', 'jb-open', 'jb-owed', 'jb-once', 'jb-once-run', 'jb-disk', 'jb-disk-run', 'jb-press', 'jb-sched', 'jb-svc', 'jb-mine'], went2 = async () => { const out = []; for (const id of [...OVER, ...LIVES]) for (const v of ['stop', 'rm']) if (!no(await J.act(as, v, id))) out.push(`${v} ${id}`); return out; };
  // a person pressed Start on a service that failed: the engine's own start waits, what the last run left already cleared, its records still read (held here); its state still reads «failed»
  let held = null; { const jm = J.jm; jm._clearBefore = (job, r) => { r.left.cleared = Date.now(); return new Promise((done) => { held = done; }); }; try { jm._startAfter(jm.jobs.get('jb-press'), 'manual', () => false); } finally { delete jm._clearBefore; } }
  const over = OVER.flatMap((id) => [`stop ${id}`, `rm ${id}`]), g = await went2(), but = (l, ids) => l.filter((x) => !ids.includes(x.split(' ')[1])), plus = (ids) => [...OVER, ...LIVES].filter((id) => OVER.includes(id) || ids.includes(id)).flatMap((id) => [`stop ${id}`, `rm ${id}`]);
  ok(same(g, over), 'the engine says what ends nothing and cancels nothing: an ended job, a start that never had a process, a service stopped, parked or refused, a schedule stopped or over. Kept from it: a run whose record cannot be read, one whose wrapper stands or was not told, one never confirmed, one still open, a service that left something running, one that comes back by itself, a run an update owes, a schedule whose run waits, a start a person pressed that waits', g);
  const beyond = (o) => Object.fromEntries(Object.entries(o).map(([k, l]) => [k, [...l.filter((x) => !over.includes(x)).map((x) => `+ ${x}`), ...over.filter((x) => !l.includes(x)).map((x) => `- ${x}`)].join()]));   // a red leg's detail: only what differs
  const with2 = async (a, b, tag) => { J.jm.endsNothing = copy('src/jobs.js', a, b, tag).JobManager.prototype.endsNothing; try { return await went2(); } finally { delete J.jm.endsNothing; } };
  const e1 = await with2(' && !this._pending(job, run) && ', ' && ', 'pending-unasked'), e2 = await with2(' && ((proven && this._listingRoad()) || this._verifyAlive(this._readStamp(job)) === false)', '', 'wrapper-unasked'), e3 = await with2('(this._readStamp(job)) === false)', '(this._readStamp(job)) !== true)', 'unread-as-gone');
  ok(same(e1, plus(['jb-doubt', 'jb-kept', 'jb-maybe'])) && same(e2, plus(['jb-stands', 'jb-unread'])) && same(e3, plus(['jb-unread'])), 'RED (what is pending not asked; the wrapper not asked; an unread one taken for gone, in copies of the engine): a stop goes that can end a program', beyond({ e1, e2, e3 }));
  const e4 = await with2("(job.state === 'down' && !job.desiredUp) || ", '', 'stopped-unread'), e5 = await with2("(job.state === 'down' && !job.desiredUp) || ", "job.state === 'down' || ", 'comes-back-unread');
  ok(same(e4, but(over, ['jb-down', 'jb-off'])) && same(e5, plus(['jb-back'])), 'RED (a stopped service not told apart; one that comes back taken for stopped, in copies of the engine): a dead row cannot be cleared, or a living service is ended', beyond({ e4, e5 }));
  const e6 = await with2('(!!run.endedAt && !this._pending', '(!this._pending', 'open-unread'), e7 = await with2(' || this._rerunOwed(job)) return false;', ') return false;', 'owed-unread'), e8 = await with2('(this._waitLive(k) || this._waitsForDisk(last(k)))', 'this._waitsForDisk(last(k))', 'wait-unread'), e9 = await with2('(this._waitLive(k) || this._waitsForDisk(last(k)))', 'this._waitLive(k)', 'disk-unread');
  ok(same(e6, plus(['jb-open'])) && same(e7, plus(['jb-owed'])) && same(e8, plus(['jb-once'])) && same(e9, plus(['jb-disk'])), 'RED (a run still open; a run an update owes; a schedule\'s run that waits for the vault; one that waits for the disk: each not asked, in copies of the engine): a stop goes that cancels it', beyond({ e6, e7, e8, e9 }));
  const e13 = await with2('!gone || job._starting', '!gone', 'press-unread');
  ok(same(e13, plus(['jb-press'])), 'RED (a start that waits not asked, in a copy of the engine): a stop goes that takes a person\'s press back', beyond({ e13 }));
  const e10 = await with2('(proven && !!run.notSpawned) || ', '', 'never-unread'), e11 = await with2('(proven && !!run.notSpawned) || ', '!!run.notSpawned || ', 'never-unproven'), e12 = await with2("job.kind === 'service' && job.state === 'failed')", "job.kind === 'service' && job.state === 'failed' && !!(job.supervise && job.supervise.parkedAt))", 'parked-alone');
  ok(same(e10, but(over, ['jb-never'])) && same(e11, plus(['jb-maybe'])) && same(e12, but(over, ['jb-refused'])), 'RED (a start that never had a process not told apart; taken for one unproven; of the failed services the parked ones alone, in copies of the engine): a dead row cannot be cleared, or a start that may still appear is ended', beyond({ e10, e11, e12 }));
  held(false);   // that start is let go: its last run not proven cleared, nothing is started
  // where a process is read by a listing (no process file system), a proven end asks for none: that read holds the hub's loop
  const reads = (id, road, M2 = J.jm) => { const jm = J.jm, was = [jm._noProcfs, jm._verifyAlive]; let n = 0; jm._noProcfs = road; jm._verifyAlive = (st) => { n++; return was[1](st); }; try { return [M2.endsNothing.call(jm, jm.jobs.get(id)), n].join(); } finally { [jm._noProcfs, jm._verifyAlive] = was; } };
  const asked = [reads('jb-ended', false), reads('jb-ended', true), reads('jb-unread', true)], always = reads('jb-ended', true, copy('src/jobs.js', '(proven && this._listingRoad()) || ', '', 'always-listed').JobManager.prototype);
  ok(same(asked, ['true,1', 'true,0', 'false,1']) && always === 'true,1', 'a proven end is asked no listing, an unproven one is; RED (always read, in a copy of the engine): one is made for it', { asked, always });
  const other = await J.act(as, 'subscribe', 'jb-mine');
  ok(other.code !== 'mode_changes_nothing', 'a verb that starts and ends nothing is not asked about', other.code);

  // RED: each step taken out of a copy of the routes
  const CREATE = 'const no = isReminder(spec) ? null : modeRefusal(a.session,', ACT = 'const no = a.selfJob ? null : jobModeRefusal(a, act, job);';
  const w1 = await jobsWorld({ AR: copy(ROUTES, CREATE, 'const no = true ? null : modeRefusal(a.session,', 'create-unasked') }), r1 = await five(w1, as);
  ok(refused(r1) === 'start,restart,stop,rm' && went(r1) === 'run', 'RED (the create not asked, in a copy): the job is made', { refused: refused(r1), went: went(r1) });
  const w2 = await jobsWorld({ AR: copy(ROUTES, ACT, 'const no = null;', 'acts-unasked') }), r2 = await five(w2, as);
  ok(refused(r2) === 'run' && went(r2) === 'start,restart,stop,rm', 'RED (the four presses not asked, in a copy): a live job is ended, and one is started', { refused: refused(r2), went: went(r2) });
  const w3 = await jobsWorld({ AR: copy(ROUTES, CREATE, 'const no = modeRefusal(a.session,', 'shape-unread') }), r3 = await w3.make(as, NOTE);
  ok(no(r3), 'RED (the mode asked before the shape is read, in a copy): a reminder is refused', r3.code);
  const w4 = await jobsWorld({ AR: copy(ROUTES, '&& a.jm.endsNothing(job) ? null : no;', '&& false ? null : no;', 'ended-refused') }), r4 = await w4.act(as, 'rm', 'jb-ended');
  ok(no(r4), 'RED (an ended job not told apart, in a copy): it cannot be cleared away', r4.code);
  const w5 = await jobsWorld({ AR: copy(ROUTES, 'command: `vibespace-job ${act}`,', "command: 'vibespace-job stop',", 'one-command-for-all') }), r5 = await five(w5, PLAN);
  ok(refused(r5) === 'start,restart,stop,rm', 'RED (each press asked as one command, in a copy): the restart a person said yes to is refused behind them', refused(r5));
}

console.log('② a person is never asked by it');
{
  const as = NOTHING['Codex, read only'], post = (act, id) => ['POST /api/jobs/:id/:act', { params: { id, act } }];
  const r = { create: await J.press(as, 'POST /api/jobs', { body: { ...RUN, name: 'by-hand' } }) }; for (const v of ['stop', 'start', 'rm']) r[v] = await J.press(as, ...post(v, 'jb-mine'));
  ok(Object.keys(r).every((k) => r[k].status === 200 && r[k].reached !== ''), 'the panel\'s own routes make, stop, start and remove a job of a conversation that changes nothing', Object.fromEntries(Object.entries(r).map(([k, x]) => [k, `${x.status} ${x.reached} ${(x.body && x.body.error) || ''}`])));
  J.dress(as); J.spawned.length = 0; await hushed(() => J.jm._fireCron(J.jm.jobs.get('jb-sched'), 'cron'));
  ok(J.spawned.length === 1 && J.spawned[0].startsWith('sched'), 'a schedule that is due fires', J.spawned);
  ok([WIRING, 'src/jobs.js'].every((f) => !/mode-reach/.test(text(f))), 'neither the panel\'s routes nor the engine (a fire, a restart after a crash, the hub\'s own adoption) reads the mode');
  const STOP = "if (act === 'stop') r = jm.stop(job, { force: !!req.body?.force });", asks = copy(WIRING, STOP, "const no = require('../mode-reach.js').modeRefusal([...activeSessions.values()][0], { command: 'vibespace-job stop' }); if (no) return res.status(403).json(no);\n      " + STOP, 'a-person-asked');
  const w = await jobsWorld({ JW: asks }), red = await w.press(as, ...post('stop', 'jb-mine'));
  ok(no(red), 'RED (the panel\'s Stop asking the mode, in a copy): a person\'s press is refused', red.code);
}

console.log('③ a storage: what a command changes on this machine');
{
  // every command of the lists, by a line written the plain way → what it says of this machine
  const LISTS = [...F.RCLONE_READ, ...F.RCLONE_CHANGE, ...F.RCLONE_SENSITIVE], at = (...a) => F.rcloneChangesHere(a, 'VS').here;
  ok(same([...LISTS].sort(), Object.keys(F.RCLONE_CHANGES).sort()) && Object.keys(F.RCLONE_REFUSED).every((c) => at(c) === 'unread'), 'every command the door takes has its row, and no other word has one', LISTS.filter((c) => !Object.hasOwn(F.RCLONE_CHANGES, c)));
  ok(F.RCLONE_READ.every((c) => at(c, 'VS:b/x') === 'nothing' && at(c, './x') === 'nothing'), 'a read changes nothing here, whatever it reads');
  const two = ['copy', 'copyto', 'copyurl', 'move', 'moveto', 'sync'], one = ['mkdir', 'touch', 'cleanup', 'convmv', 'delete', 'deletefile', 'index', 'purge', 'rmdir', 'rmdirs'];
  ok(two.every((c) => at(c, 'VS:b/x', './x') === 'writes') && one.every((c) => at(c, './x') === 'writes') && at('settier', 'Cool', './x') === 'writes' && at('dedupe', './x') === 'writes' && at('dedupe', 'newest', './x') === 'writes' && at('bisync', 'VS:a', 'VS:b') === 'writes', 'onto a place of this machine each of them writes here; bisync keeps its lists here whatever its paths are');
  ok(two.every((c) => at(c, 'VS:b/x', 'VS:b/y') === 'nothing') && one.every((c) => at(c, 'VS:b/x') === 'nothing') && at('settier', 'Cool', 'VS:b/x') === 'nothing' && at('dedupe', 'newest', 'VS:b/x') === 'nothing' && at('link', 'VS:b/x') === 'nothing', 'on the storage itself nothing changes here');
  ok(at('copy', './x', 'VS:b/x') === 'nothing' && at('sync', './d', 'VS:b/d') === 'nothing' && at('move', './x', 'VS:b/x') === 'writes' && at('moveto', './x', 'VS:b/x') === 'writes', 'an upload changes nothing here, unless it takes its source away');
  const odd = { 'its flags before its paths': ['copy', '-P', 'VS:b/x', './x'], 'one path missing': ['copy', 'VS:b/x'], 'another remote': ['copy', 'VS:b/x', ':local:/x'], 'a combine': ['copy', 'VS:b/x', ':combine,upstreams="a=/x":a'], backend: ['backend', 'restore', 'VS:b'], archive: ['archive', 'extract', 'VS:b/a.zip', 'VS:b/x'], 'a word nobody lists': ['someNewCommand', 'VS:b/x'] };
  ok(Object.values(odd).every((a) => at(...a) === 'unread'), 'what cannot be told from the words is not taken for «nothing»', Object.fromEntries(Object.entries(odd).map(([k, a]) => [k, at(...a)])));
  const flags = { 'a report file': ['check', 'VS:a', 'VS:b', '--combined', './r.txt'], 'its replaced files kept here': ['sync', 'VS:a', 'VS:b', '--backup-dir', './old'], 'a remote with a store here': ['cat', ':cache:VS:b/x'], 'the same in a wrapped one': ['lsf', ':hasher,remote="VS:b":'], 'a home path': ['copyto', 'VS:b/x', '~/x'], 'a path with a colon': ['copyto', 'VS:b/x', './a:b'] };
  ok(Object.values(flags).every((a) => at(...a) === 'writes') && at('check', 'VS:a', 'VS:b', '--combined', '-') === 'nothing' && at('sync', 'VS:a', 'VS:b', '--backup-dir', 'VS:old') === 'nothing', 'a flag or a remote\'s own kind that writes here is a write too', Object.fromEntries(Object.entries(flags).map(([k, a]) => [k, at(...a)])));
  const line = F.rcloneChangesHere(['copy', 'VS:b/x', `./a\n${'y'.repeat(300)}`], 'VS').why;
  ok(line.startsWith('changes «./a yyy') && line.length < 180 && !/\n/.test(line), 'the path is said in one line, with a bound', line);

  // the real route over the real orchestrator and one stand-in storage, everything allowed there
  const storage = async ({ AR = load(ROUTES), Orch = ORCH } = {}) => {
    const e = { rows: [] }, ran = [], looks = [], me = conv({ backend: 'codex' }), ACL = load('src/channel-acl.js'), quiet = { log() { }, info() { }, warn() { }, error() { } };
    Object.assign(e, { apiAccounts: () => [], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows), apiCredential: () => null, setApiGrants: async (cred, rows) => { e.rows = [...rows]; return { ok: true, rows }; } });
    const mounts = { directStorages: () => [{ mountId: 's1', name: 'Bucket', type: 's3', paced: [], oneAtATime: false }], directRemote: () => 'VS:bucket', directPaceOf: () => ({ flags: [] }), directReadyOf: () => null, unreadWords: () => null,
      runDirect: async (id, argv, o) => { const x = o.mayStart ? o.mayStart() : null; if (x) return { ok: false, started: false, ...x }; ran.push(argv[0]); return { ok: true, started: true, exitCode: 0, stdout: 'done', stderr: '', bytes: 4, ms: 1 }; } };
    const api = Orch.create({ dataDir: fs.mkdtempSync(path.join(TMP, 'api-')), engine: e, getMounts: () => mounts, downloadPlace: async () => { looks.push(1); return { ok: true }; }, fetchFn: async () => { throw new Error('no vendor on this road'); }, writer: landingWriter(), log: quiet });
    const tier = (t) => api.setTiers('mount:s1', [{ principal: { kind: 'agent', id: CONV, name: 'Agent A', groups: [] }, tier: t }], { by: 'user' }), d = agentDoors(AR, new Map([['w-a', me]]), { getChannels: () => ({ listFor: () => ({}), rawApi: api }) });
    await tier('write-all');
    return { ran, tier, looks, cards: () => (api.ownerView().proposals || []).length, call: (as, rclone) => { for (const k of Object.keys(me)) delete me[k]; Object.assign(me, conv(as)); return hushed(() => d.call('POST /api/agent/channels/api', { body: { cred: 'mount:s1', rclone, cwd: CWD } })); } };
  };
  const DOWN = ['copy', 'VS:bucket/r.pdf', './r.pdf'], WRITES = [DOWN, ['copyto', 'VS:bucket/r.pdf', './r.pdf'], ['sync', 'VS:bucket/d', './d'], ['mkdir', './d'], ['move', './r.pdf', 'VS:bucket/r.pdf'], ['backend', 'features', 'VS:bucket']], READS = [['lsf', 'VS:bucket'], ['lsjson', 'VS:bucket'], ['cat', 'VS:bucket/r.txt'], ['size', 'VS:bucket'], ['copy', './r.pdf', 'VS:bucket/r.pdf']];
  const S = await storage(), codes = async (w, as, list) => { const out = []; for (const a of list) out.push((await w.call(as, a)).code || 'ran'); return out; }, isNo = (l) => l.every((c) => c === 'mode_changes_nothing');
  const nothing = {}; for (const [n, as] of [...Object.entries(NOTHING), ['Claude, Plan', PLAN]]) nothing[n] = await codes(S, as, WRITES);
  ok(Object.keys(nothing).length === 6 && Object.values(nothing).every(isNo) && S.ran.length === 0 && S.looks.length === 0, 'in a mode that changes nothing, Claude\'s Plan too (its rules hand it this tool whole), a command that writes here, or that does not say, is refused before anything is looked at; nothing ran', nothing);
  const reads = {}; for (const [n, as] of [...Object.entries(NOTHING), ['Claude, Plan', PLAN]]) reads[n] = await codes(await storage(), as, READS);
  ok(Object.values(reads).every((l) => l.every((c) => c === 'ran')), '…and there it goes on listing and reading the storage, and an upload is the storage\'s own rules\' to judge', reads);
  const goes = {}, S2 = await storage(); for (const [n, as] of Object.entries(GOES)) goes[n] = (await S2.call(as, DOWN)).code || 'ran';
  ok(Object.values(goes).every((c) => c === 'ran'), 'where the mode writes, or the program asks for itself, the download runs as before', goes);
  const saysOf = async (a) => { const r = await S.call(PLAN, a); return `${r.status} ${r.body.error}`; }, w = await saysOf(DOWN), b = await saysOf(['backend', 'features', 'VS:bucket']);
  ok(/^403 Nothing ran: this command changes «\.\/r\.pdf» on the VibeSpace machine\. This conversation is in «Plan only»/.test(w) && /lsf, lsjson, cat and size read the storage\.$/.test(w) && /this command does more than its first word says, so whether it changes anything on the VibeSpace machine cannot be told\./.test(b), 'the refusal names what would have changed, and what still reads', { w, b });
  await S.tier('write-ask'); const ask = await S.call(PLAN, ['sync', 'VS:bucket/d', './d']), cards = S.cards(); await S.tier('write-all');
  ok(ask.code === 'mode_changes_nothing' && cards === 0, 'where the storage asks a person each time, no card is made for a command that will not run', { code: ask.code, cards });
  const DOOR = "no = at.here !== 'nothing' && typeof input.modeSays === 'function' ? input.modeSays(at) : null;", s1 = await storage({ Orch: copy('src/server/channel-api.js', DOOR, 'no = null;', 'storage-unasked') }), r1 = await codes(s1, PLAN, WRITES);
  ok(r1[0] === 'ran' && s1.ran.includes('copy'), 'RED (the storage door not asking, in a copy): the file is written here', r1);
  const s2 = await storage({ AR: copy(ROUTES, "modeRefusal(s, { command: 'vibespace-channels api',", "modeRefusal(s, { command: 'vibespace-job run',", 'storage-as-a-held-command') }), r2 = await codes(s2, PLAN, WRITES);
  ok(r2[0] === 'ran', 'RED (the storage command taken for one Claude asks about, in a copy): in Plan the file is written here', r2);
  const s3 = await storage({ Orch: copy('src/server/channel-api.js', "at.here !== 'nothing' && typeof", "at.here === 'writes' && typeof", 'not-known-goes') }), r3 = await codes(s3, PLAN, WRITES);
  ok(r3[5] === 'ran' && isNo(r3.slice(0, 5)), 'RED (what is not known let through, in a copy): a command that may write here runs', r3);
}

console.log('④ a paired machine');
{
  const exits = (rel = path.join(REPO, EXIT)) => { const ran = [], me = conv({ backend: 'codex' }), active = new Map([['w-a', me]]), d = doors(), jbt = { id: 'jb-poll', kind: 'task', state: 'up', owner: { conversation: { id: CONV } } };
    const did = (v) => async (s, id, machine, x, o) => { ran.push(v); return { ok: true }; }, list = () => [];
    require(rel).create({ app: d.app, rootDir: REPO, AGENT_BIN_DIR: '/stub/bin', activeSessions: active, auth: {}, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll() { }, integrationEnabled: () => true, unpairDialDevice() { }, hosts: { list, get() { throw new Error('host not found'); }, sweepJsonlCache() { }, sweepKeyFiles() { }, keyInfo: () => ({}) },
      getExitProxy: () => ({ run: did('run'), pull: did('pull'), push: did('push'), listFor: list, runsFor: list }), getMounts: () => null, getPortForwards: () => null, getJobs: () => ({ ready: true, jobs: new Map([[jbt.id, jbt]]), jobByToken: (t) => (t === 'jbt_mode' ? jbt : null), tokenHeldAnswer: () => null, labelOf: (j) => j.id }) });
    const three = async (as, token) => { for (const k of Object.keys(me)) delete me[k]; Object.assign(me, conv(as)); ran.length = 0; const r = []; for (const [v, o] of [['run', { body: { machine: 'Box', cmd: 'id' } }], ['pull', { body: { machine: 'Box', remote: '/tmp/a', local: './a' } }], ['push', { query: { machine: 'Box', remote: '/tmp/a', local: './a', size: '1' } }]]) r.push(await hushed(() => d.call(`POST /api/agent/exit/${v}`, { ...o, ...(token ? { token } : {}) }))); return { codes: r.map((x) => x.code || x.status).join(), ran: ran.join(), errors: r.map((x) => x.body.error) }; };
    return { three, d, me }; };
  const X = exits(), NO3 = Array(3).fill('mode_changes_nothing').join(), out = {}; for (const [n, as] of Object.entries(NOTHING)) out[n] = await X.three(as);
  ok(Object.values(out).every((r) => r.codes === NO3 && r.ran === ''), 'in a mode that changes nothing a run, a pull and a push are refused by name and the machine is not reached', out);
  const e = out['Codex, read only'].errors;
  ok(/^The command was not run\. /.test(e[0]) && /^The file was not brought here\. /.test(e[1]) && /^The file was not sent\. /.test(e[2]) && e.every((x) => /go on with what needs no other machine\.$/.test(x)), 'each says what was not done', e);
  const goes = {}; for (const [n, as] of [...Object.entries(GOES), ['Claude, Plan', PLAN]]) goes[n] = (await X.three(as)).ran;
  ok(Object.values(goes).every((r) => r === 'run,pull,push'), 'where the mode writes, or the program asks for each itself (Claude in every mode that asks), they go as before', goes);
  const job = await X.three(NOTHING['Codex, read only'], 'jbt_mode');
  ok(job.ran === 'run,pull,push', 'a running job\'s own call is the job\'s, started before by somebody who might', job);
  for (const [v, to] of [['run', "try { modeAsked(e, 'run'); res.json"], ['pull', "try { modeAsked(e, 'pull'); res.json"], ['push', "    modeAsked(e, 'push');\n"]]) {
    const r = await exits(MUT.write(EXIT, anchored(text(EXIT), to, to.replace(`modeAsked(e, '${v}');`, ''), `${v}-unasked`), `${v}-unasked`)).three(NOTHING['Codex, read only']);
    ok(r.ran === v, `RED (${v} not asking, in a copy): it goes to the machine`, r);
  }
}

console.log('⑤ what is stated of the mode');
{
  const J1 = (x) => JSON.parse(JSON.stringify(x));
  /** a program's records through their real reader, over a kept record of the conversation */
  const feed = (rel, s) => { const disk = { rec: { name: 'x', permissionMode: s._permissionMode } }; let data = null; const stub = () => { }, pty = { onData(cb) { data = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid(8) };
    Object.assign(s, { sockName: 'cw-mode', buffer: '', forkedFrom: [], _picks: { saved: true } });
    (typeof rel === 'string' ? load(rel) : rel).create({ engine: {}, noteHarnessModels: stub, deliverRef: null, permissionRulesRef: null }).attach(s, 'w-a', pty, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: stub, readSessionMeta: () => disk.rec, writeSessionMeta: (n, m) => { disk.rec = J1(m); return Promise.resolve(true); }, updateSessionTodos: stub });
    return { disk, say: (...recs) => hushed(async () => { for (const r of recs) data(JSON.stringify(r) + '\n'); await later(); }) }; };
  const meta = (sandbox, approvalPolicy, o = {}) => ({ type: 'wrapper_meta', payload: { threadId: CONV, permissionMode: 'default', sandbox, approvalPolicy, ...o } });
  // the restore's own reader of that record, lifted by name
  const back = (src) => { const m = src.match(/\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/); if (!m) throw new Error('the anchor is not in the source: sessionFromMeta'); return new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${m[0]}\nreturn sessionFromMeta;`)(os, () => null, () => ({}), '', () => null); };
  const restored = (rec, src = text(BACK)) => back(src)(rec, { mode: 'chat' })._modeSaid, stopOf = async (s) => (await J.act(s, 'stop', 'jb-svc')).code || 'went';
  const cx = conv({ backend: 'codex', _permissionMode: 'default' }), C = feed(CXR, cx);
  const before = await stopOf({ ...cx }); await C.say(meta('read-only', 'never')); const now = J1(cx._modeSaid), door = await stopOf({ ...cx }), kept = J1(C.disk.rec.modeSaid || null), after = await stopOf({ ...cx, _modeSaid: restored(C.disk.rec) });
  ok(before === 'went' && same(now, RO) && door === 'mode_changes_nothing' && same(kept, RO) && after === 'mode_changes_nothing' && C.disk.rec.permissionMode === 'default', 'Codex: the sandbox its wrapper states decides at the door, whatever mode is named; it is in the conversation\'s record, and a restart of the hub reads it back', { before, now, door, kept, after });
  await C.say({ type: 'wrapper_meta', payload: { threadId: CONV } }); const quiet = J1(cx._modeSaid); await C.say(meta('workspace-write', 'on-request')); const wide = await stopOf({ ...cx, _modeSaid: restored(C.disk.rec) });
  ok(same(quiet, RO) && wide === 'went', 'a record that states no sandbox changes nothing; one that states another is the new word', { quiet, wide });
  const agy = conv({ backend: 'antigravity', _permissionMode: null }), A = feed(ACP, agy);
  await A.say({ type: 'acp', kind: 'session', ts: 1, mode: '', modeNamed: 'plan' }); const a1 = { said: J1(agy._modeSaid), kept: A.disk.rec.modeSaid, door: await stopOf({ ...agy, _modeSaid: restored(A.disk.rec) }) };
  await A.say({ type: 'acp', kind: 'config', ts: 2, mode: '', modeNamed: 'accept-edits' }); const a2 = { said: J1(agy._modeSaid), kept: A.disk.rec.modeSaid, door: await stopOf({ ...agy }) };
  ok(same(a1.said, { mode: 'plan' }) && same(a1.kept, { mode: 'plan' }) && a1.door === 'mode_changes_nothing' && same(a2.said, { mode: 'accept-edits' }) && same(a2.kept, { mode: 'accept-edits' }) && a2.door === 'went', 'Antigravity with no mode picked: the mode it names itself, kept in the same way, each time it names another', { a1, a2 });
  // RED: not heard, not written, not read back
  const deafC = conv({ backend: 'codex', _permissionMode: 'default' }), D = feed(copy(CXR, "if (said && (said.sandbox !== was.sandbox || said.approval !== was.approval)) {", 'if (false) {', 'codex-unheard'), deafC); await D.say(meta('read-only', 'never'));
  const drops = conv({ backend: 'codex', _permissionMode: 'default' }), E = feed(copy(CXR, 'modeSaid: session._modeSaid || undefined,', '', 'codex-unwritten'), drops); await E.say(meta('read-only', 'never'));
  const deafA = conv({ backend: 'antigravity', _permissionMode: null }), G = feed(copy(ACP, 'if (!moved && opened === was && !saidNew) return;', 'if (!moved && opened === was) return;', 'agy-unwritten'), deafA); await G.say({ type: 'acp', kind: 'session', ts: 1, mode: '', modeNamed: 'plan' }); await G.say({ type: 'acp', kind: 'config', ts: 2, mode: '', modeNamed: 'accept-edits' });   // stale-pins: kept — the red copy's own line, as it stood before
  const lost = restored({ ...C.disk.rec, modeSaid: RO }, anchored(text(BACK), "_modeSaid: meta.modeSaid && typeof meta.modeSaid === 'object' && !Array.isArray(meta.modeSaid) ? meta.modeSaid : null,", '_modeSaid: null,', 'not-read-back'));
  ok(await stopOf({ ...deafC }) === 'went' && await stopOf({ ...drops }) === 'mode_changes_nothing' && await stopOf({ ...drops, _modeSaid: restored(E.disk.rec) }) === 'went' && lost === null && !same(G.disk.rec.modeSaid, { mode: 'accept-edits' }), 'RED (not heard; not written; not read back; written only as the picked mode moves): a conversation that runs read-only stops a job, or does after a restart', { heard: deafC._modeSaid || null, written: E.disk.rec.modeSaid || null, lost, agy: G.disk.rec.modeSaid || null });
  ok([null, [], 'read-only', 7].every((modeSaid) => restored({ name: 'x', modeSaid }) === null), 'a record that holds no such words reads as nothing said');

  // every writer that restates the mode in the conversation's record restates what was said with it: a record not read, or older than the hub's memory, would lose it
  const RECORDS = ['src/ws-create.js', 'src/server/conversation-ops.js', 'src/server/stdout/claude-stream-json.js', CXR, ACP], silent = (at = {}) => RECORDS.flatMap((f) => (at[f] ?? text(f)).split('permissionMode: ').slice(1).filter((x) => /^(?:session\._permissionMode \|\| null|m, openedMode)/.test(x)).map((x) => `${f} ${x.slice(0, 200).includes('modeSaid: session._modeSaid || undefined')}`));
  const cutLine = (f) => anchored(text(f), 'modeSaid: session._modeSaid || undefined,', '', `${f} without it`), LONE = RECORDS.slice(1, 3), without = silent(Object.fromEntries(LONE.map((f) => [f, cutLine(f)]))).filter((x) => x.endsWith(' false'));
  ok(silent().length === 7 && silent().every((x) => x.endsWith(' true')) && same(without, LONE.map((f) => `${f} false`)), 'each of the seven places that write the mode into the record writes what was said beside it; RED (the line taken out of two of them, in their text): both named', { places: silent(), without });

  // a start of Claude says when it was not handed our commands: then it asks for each itself
  const W = runWorld('mode-doors'), opened = async (settings, tag) => { const metas = {}, H = W.creator(new Map(), undefined, { harnessSpawnSettings: () => settings, readSessionMeta: (n) => metas[n] || null, writeSessionMeta: (n, m) => { metas[n] = J1(m); return Promise.resolve(true); }});
    const r = await H.create({ type: 'create', backend: 'claude', mode: 'chat', cwd: W.CWD, name: tag, permissionMode: 'plan', accountId: 'subscription' }); console.log = say; console.warn = console.error = cry; const rec = Object.values(metas).pop() || {};
    return { said: r.session ? r.session._modeSaid : r.errs, kept: rec.modeSaid || null, door: r.session ? await stopOf({ ...PLAN, _modeSaid: r.session._modeSaid }) : null }; };
  const on = await opened({}, 'on'), offS = await opened({ allowAgentTools: false }, 'off');
  ok(on.said === null && on.kept === null && on.door === 'mode_changes_nothing' && same(offS.said, { oursAsked: true }) && same(offS.kept, { oursAsked: true }) && offS.door === 'went', 'a Claude start with our commands handed over states nothing; one without them (the setting off) says so on the session and in its record, and the door leaves the asking to Claude', { on, off: offS });
}
report();
