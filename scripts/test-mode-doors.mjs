#!/usr/bin/env node
// test-mode-doors — THE DOORS THAT ASK A CONVERSATION'S PERMISSION MODE (src/mode-reach.js, its table: scripts/test-mode-reach.mjs; the owner 2026-12-23, 主开发 r16807, lane
// bl-storage). A mode that changes nothing, where the program asked nobody: refused by name, with the way on. In this process, over the real routes; no program is started.
//   ① BACKGROUND WORK, by the real routes over the real engine (its spawn a stand-in): run, start, restart, stop and remove, for each program; what goes on all the same (a reminder, list, poll, logs)
//   ①b A JOB RUNS OUTSIDE THE SANDBOX CODEX KEEPS ITS OWN COMMANDS IN: made behind its person's yes to that very job (src/job-shown.js), else refused by name; who and what is not asked
//   ② A PERSON is never asked by it: the panel's own routes, a schedule's fire
//   ③ THE STORAGE DOOR: which command changes something on this machine, by the lists of src/channel-api.js; then the real route over the real orchestrator (a stand-in storage); a call whose answer its tool saves in a file
//   ④ A PAIRED MACHINE: run, pull, push, by the real routes over a stand-in manager
//   ④b A MACHINE WHERE CODEX'S SANDBOX DOES NOT WORK: each of those doors is told so, and refuses nobody behind a person's yes
//   ⑤ WHAT IS STATED OF THE MODE is heard from the program's own records, kept with the conversation, and read back after a restart of the hub; a start says what it did not hand over; Claude's agent that plans by itself inside a turn
//   A new act of a job's route and a new verb of the machine's is red until it asks the mode, or stands here by name as one that starts and ends nothing
//   Each beside a copy of the product without that step (RED)
// Run: node scripts/test-mode-doors.mjs
import { scratchDir, scratchHome, landingWriter, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { noProcessPid } from './lib/no-process.mjs';
import { runWorld } from './live-run-world.mjs';
import { trackedFiles } from './tracked-files.mjs';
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
const ROUTES = 'src/agent-routes.js', WIRING = 'src/server/jobs-wiring.js', EXIT = 'src/server/exit-routes.js', CXR = 'src/server/stdout/codex-events.js', CL = 'src/server/stdout/claude-stream-json.js', ACP = 'src/server/stdout/acp-events.js', BACK = 'src/server/boot-restore.js', REACH_JS = 'src/mode-reach.js';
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

/** the hub's adapters: Codex's holds this machine's check of its sandbox (src/server/cli-env.js writes it there once the check has answered) */
const HUBS = load('src/adapters/index.js').createAdapterRegistry({ claudeCmd: 'claude', codexCmd: 'codex', codexSandboxSupported: true, chatWrapper: '/w/chat', codexChatWrapper: '/w/codex', acpWrapper: '/w/acp', acpCommands: { opencode: '/w/opencode' }, ptyWrapper: '/w/pty', buffersDir: '/b' });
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
    sessionStatusKey: (s) => `${s.backend}:${s.claudeSessionId}`, serverSetting: () => undefined, integrationEnabled: () => true, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getChannels: () => null, adapterRegistry: HUBS, ...parts });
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
  const put = (id, spec, o = {}, cid = CONV) => { const sid = cid === CONV ? 'w-a' : 'w-b', r = jm.create({ kind: 'task', name: id.slice(3), cmd, access: { view: 'all', control: 'all' }, owner: { conversation: { id: cid }, sessionId: sid, sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] }, ...spec }, { conversationId: cid, sessionId: sid, sessionCreatedAt: 1, groups: new Set() });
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
  return { jm, act, make, read, press, dress, spawned, routes: agent.routes };
}
const RUN = { kind: 'task', cmd: { argv: ['true'], cwd: CWD } }, SCHED = { kind: 'cron', schedule: { everyMs: 3600e3 }, action: { type: 'spawn-task', task: { cmd: { argv: ['true'], cwd: CWD } } } }, NOTE = { kind: 'cron', schedule: { everyMs: 3600e3 }, action: { type: 'notify', text: 'look at the build' } };
/** the five presses of a conversation → which of them the mode refused, and which reached the engine */
const five = async (w, as) => { const r = { run: await w.make(as, RUN) }; for (const [v, id] of [['start', 'jb-mine'], ['restart', 'jb-mine'], ['stop', 'jb-svc'], ['rm', 'jb-mine']]) r[v] = await w.act(as, v, id); return r; };
const OUTSIDE = 'mode_keeps_folder', no = (r) => r.status === 403 && r.code === 'mode_changes_nothing' && r.reached === '', refused = (r) => Object.keys(r).filter((k) => no(r[k])).join(), went = (r) => Object.keys(r).filter((k) => r[k].status === 200 && r[k].reached !== '').join();
const J = await jobsWorld(), ALL5 = 'run,start,restart,stop,rm';
{
  const out = {}; for (const [n, as] of Object.entries(NOTHING)) out[n] = await five(J, as);
  ok(Object.keys(out).length === 5 && Object.values(out).every((r) => refused(r) === ALL5), 'where nobody asked and the mode changes nothing, all five are refused by name and the engine is asked for none of them: a restart refused has ended no program', Object.fromEntries(Object.entries(out).map(([n, r]) => [n, `${refused(r)} | ${went(r)}`])));
  const goes = {}; for (const [n, as] of Object.entries(GOES)) goes[n] = await five(J, as);
  // (Codex in a sandbox that writes in its folder: a run that nobody was asked about is not made, ①b)
  const fenced = Object.keys(goes).filter((n) => goes[n].run.code === OUTSIDE);
  ok(same(fenced, ['Codex, default', 'Codex, read only named, its wrapper says it writes']) && Object.entries(goes).every(([n, r]) => refused(r) === '' && went(r) === (fenced.includes(n) ? 'start,restart,stop,rm' : ALL5)), 'where the mode writes, or the program asks for each itself, or no mode is known, all five go as before; Codex\'s own sandbox stands before a new run alone', Object.fromEntries(Object.entries(goes).map(([n, r]) => [n, `${refused(r)} | ${went(r)} | ${r.run.body.error || ''}`])));
  const plan = await five(J, PLAN);
  ok(refused(plan) === 'stop,rm' && went(plan) === 'run,start,restart', 'Claude in Plan: it asks for a run, a start and a restart itself, and a person who said yes is not refused behind it; a stop and a removal it was handed as allowed', { refused: refused(plan), went: went(plan) });
  // …but by its line: a job another conversation made shows the program's check an id alone
  const theirs2 = async (w) => { const o = {}; for (const v of ['start', 'restart']) { const r = await w.act(PLAN, v, 'jb-theirs'); o[v] = no(r) ? 'refused' : `${r.status} ${r.reached}`; } return o; }, plan2 = await theirs2(J);
  const CAPS = 'src/backend-caps.js', REACH = 'src/mode-reach.js', c1 = MUT.write(CAPS, anchored(text(CAPS), "plan: reachRow('nothing', 'seen')", "plan: reachRow('nothing', 'held')", 'plan-asks'), 'plan-asks'), c2 = MUT.write(REACH, anchored(text(REACH), "require('./backend-caps.js')", `require(${JSON.stringify(c1)})`, 'over-plan-asks'), 'over-plan-asks');
  const held2 = await theirs2(await jobsWorld({ AR: copy(ROUTES, "require('./mode-reach.js')", `require(${JSON.stringify(c2)})`, 'plan-asks-routes') }));
  ok(same(plan2, { start: 'refused', restart: 'refused' }) && same(held2, { start: '200 start jb-theirs', restart: '200 restart jb-theirs' }), '…a start and a restart of a job another conversation made are refused there; RED (Plan taken for a mode that asks about each command, in a copy of its row): both go', { plan2, held2 });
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

  // every act the route answers, read from its own branches: asked about, or one of these, which start and end nothing. A new one is in neither
  const QUIET = ['access', 'announce', 'ask', 'memory', 'notify', 'progress', 'propose-wake', 'subscribe', 'unsubscribe', 'wake-grant', 'withdraw'], HEAD = "app.post('/api/agent/jobs/:ref/:act', function jobsAct(";
  const actsOf = (src) => { const i = src.indexOf(HEAD), body = src.slice(i, src.indexOf('\n});\n', i)), lists = [...body.matchAll(/\[([^\]\n]*)\]\.includes\(act\)/g)].flatMap((m) => [...m[1].matchAll(/'([\w-]+)'/g)]); return i < 0 ? [] : [...new Set([...body.matchAll(/\bact === '([\w-]+)'/g), ...body.matchAll(/\bcase '([\w-]+)':/g), ...lists].map((m) => m[1]))].sort(); };
  const strays = async (w, src) => { const out = []; for (const a of actsOf(src)) if (((await w.act(as, a, 'jb-mine')).code === 'mode_changes_nothing') === QUIET.includes(a)) out.push(a); return out; };
  const doorsOf = (routes, at) => Object.keys(routes).filter((k) => !k.startsWith('GET ') && k.includes(` /api/agent/${at}`)).sort(), src = text(ROUTES), acts = actsOf(src), left = await strays(J, src);
  ok(same(left, []) && acts.length === 15 && QUIET.every((a) => acts.includes(a)) && same(doorsOf(J.routes, 'jobs'), ['POST /api/agent/jobs', 'POST /api/agent/jobs/:ref/:act']), 'each act of a job is asked about, or named here as one that starts and ends nothing, and no other road changes a job for an agent', { left, acts, doors: doorsOf(J.routes, 'jobs') });
  const LAST = "    else if (act === 'subscribe') r = a.jm.subscribe(job, a.caller, { filter: req.body?.filter });", more = anchored(src, LAST, `    else if (act === 'pause') r = a.jm.pause(job);\n${LAST}`, 'a new act'), red = await strays(await jobsWorld({ AR: MUT.load(ROUTES, more, 'a-new-act') }), more);
  ok(same(red, ['pause']), 'RED (a new act in a copy of the route, neither asked about nor named): it is named here', red);
  // RED: each step taken out of a copy of the routes
  const CREATE = 'const no = isReminder(spec) || jobSaidYes(a.session, jobShown(b)) ? null : modeRefusal(a.session,', ACT = 'const no = a.selfJob ? null : jobModeRefusal(a, act, job);';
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

console.log('①b a job of a conversation whose program fences its own commands in');
{
  const M = load(REACH_JS), WS = { sandbox: 'workspace-write', approval: 'on-request' }, CX = GOES['Codex, default'], SUB = path.join(CWD, 'sub'); fs.mkdirSync(SUB);
  /** a body as the real tool sends it (scripts/test-jobs-cli-body.mjs holds the reader to that tool) */
  const SENT = (o = {}, when = null) => { const { task = {}, ...top } = o, run = { cmd: { argv: ['sh', '-c', 'npm test'], cwd: CWD }, untilOutput: null, timeoutMs: null, stdinOpen: false, notifyOk: false, restart: 'on-failure', ports: [], publish: false, ...task }, head = { kind: when ? 'cron' : 'task', name: 't1', note: '', context: null, schedule: when, access: { view: 'group', control: 'session' }, notifyUser: false, ...top };
    return when ? { ...head, action: { type: 'spawn-task', task: { ...run, notifyUser: false } } } : { ...head, ...run }; };
  const ev = (type, o) => ({ type: 'event_msg', payload: { type, ...o } }), RUNS = (id, command, cwd = CWD) => ev('exec_command_begin', { call_id: id, command, cwd }), ENDS = (id) => ev('exec_command_end', { call_id: id }), SAYS = (rid, decision) => ({ type: 'server_request_resolved', payload: { id: rid, decision, answers: null } });
  const ASK = (rid, id, command, cwd = CWD, more = {}) => ({ type: 'server_request', payload: { id: rid, method: 'item/commandExecution/requestApproval', params: { threadId: CONV, itemId: id, command, cwd, ...more } } });
  /** Codex shows a line through its shell, quoted in one of two ways */
  const q1 = (l) => `'${l.replace(/'/g, `'"'"'`)}'`, q2 = (l) => `"${l.replace(/[\\"$`]/g, '\\$&')}"`, sh = (l, q = q1) => `/bin/zsh -lc ${q(l)}`, RUN1 = "vibespace-job run 'npm test' --name t1", YES = (line, word = 'accept') => [RUNS('c1', line), ASK(7, 'c1', line), SAYS(7, word)];
  /** a conversation that heard these records */
  const heard = (recs, as = CX, by = M) => { const s = conv(as); for (const r of recs) by.noteCommand(s, r); return { ...as, _cmdYes: s._cmdYes }; };
  const made1 = (r) => (/^create /.test(r.reached) ? 'made' : r.status === 403 && r.reached === '' ? r.code : `${r.status} ${r.code} ${r.reached} ${r.body && r.body.error}`), ask = async (w, as, body = SENT()) => made1(await w.make(as, body)), EVERY = { everyMs: 1800000, jitterPct: 20 };

  const ON_FAILURE = { backend: 'codex', _permissionMode: 'safe-yolo', _modeSaid: { sandbox: 'workspace-write', approval: 'on-failure' } }, NEVER = { backend: 'codex', _permissionMode: 'default', _modeSaid: { sandbox: 'workspace-write', approval: 'never' } }, TURNED = { backend: 'codex', _permissionMode: 'yolo', _modeSaid: { sandbox: 'danger-full-access', approval: 'never', turn: WS } };
  const IN = { 'Codex, default': CX, 'no word of its wrapper yet': { backend: 'codex', _permissionMode: null }, 'Codex, asked when a command fails': ON_FAILURE, 'its approval picked by hand: never': NEVER, 'a wider mode picked while its turn runs': TURNED };
  const inside = {}; for (const [n, as] of Object.entries(IN)) inside[n] = [await ask(J, as), await ask(J, as, SENT({}, EVERY)), await ask(J, as, RUN)].join();
  ok(Object.values(inside).every((x) => x === Array(3).fill(OUTSIDE).join()), 'a job runs outside the sandbox its conversation\'s own commands run in: with nobody asked, neither a job nor a schedule that runs a command is made', inside);
  // who has no such sandbox, or one that does not work here, or was asked already; and a terminal, whose yes nobody hears
  const FREE = { 'Codex, full access': { backend: 'codex', _permissionMode: 'yolo', _modeSaid: { sandbox: 'danger-full-access', approval: 'never' } }, 'Codex, each command asked': { backend: 'codex', _permissionMode: 'default', _modeSaid: { sandbox: 'workspace-write', approval: 'untrusted' } }, 'a Codex terminal': { backend: 'codex', mode: 'terminal', _permissionMode: 'default' }, 'Codex, back in a program whose mode nobody read': { backend: 'codex', _permissionMode: null, _valuesNotKnown: true },
    'Claude, Accept edits': GOES['Claude, Accept edits'], 'Claude, Auto': { backend: 'claude', _permissionMode: 'auto' }, 'OpenCode, Build': { backend: 'opencode', _permissionMode: 'build' }, 'Antigravity, Auto': { backend: 'antigravity', _permissionMode: 'auto', _modeSaid: { mode: 'auto' } } };
  const freeOf = async (w) => { const out = {}; for (const [n, as] of Object.entries(FREE)) out[n] = await ask(w, as); const check = HUBS.get('codex').config; check.codexSandboxSupported = false; try { out['Codex, a machine where its sandbox does not work'] = await ask(w, CX); } finally { check.codexSandboxSupported = true; } return out; }, notMade = (o) => Object.keys(o).filter((n) => o[n] !== 'made'), free = await freeOf(J);
  ok(Object.keys(free).length === 9 && same(notMade(free), []), 'a program with no sandbox of its own runs that very command itself, so its job is made as before; so is Codex\'s where it runs without one, or asks about each command, and a terminal\'s', free);
  // what is not asked, whatever the program
  const KEY = 'TOK=vault://secrets/secret:k1/secret', OWN = `TOK=vault://agent:${CONV}/tok`, card = SENT({ task: { vault: [KEY] } }), cards = [await ask(J, CX, card), await ask(J, CX, SENT({ task: { vault: [KEY] } }, EVERY)), await ask(J, CX, SENT({ task: { vault: [OWN] } }))];
  const others = { reminder: await ask(J, CX, NOTE), person: made1(await J.press(CX, 'POST /api/jobs', { body: { ...RUN, name: 'by-hand-2' } })) };
  ok(same(others, { reminder: 'made', person: 'made' }) && same(cards, ['made', 'made', OUTSIDE]), 'not asked (beside a start and a restart, above, and a schedule that is due, below): a reminder, a person, and a job that names a key its person stored, for the vault\'s own card asks about it and shows its command; a key the agent holds itself brings no card, so that job is asked about', { others, cards });
  // …and it does ask: what goes past for its key holds that key in the engine's own record; a key where the engine reads none, or a job with more than that card tells, does not go past
  const VJ = load('src/vault-job.js'), waits = async (body) => { const r = await J.make(CX, body), j = r.body && r.body.job && J.jm.jobs.get(r.body.job.id); return j ? VJ.refsOf(j).length : made1(r); }, held2 = [await waits(card), await waits(SENT({ task: { vault: [KEY] } }, EVERY))], keyed = (task = {}, o = {}, when = null) => SENT({ ...o, task: { vault: [KEY], ...task } }, when);
  const NO_CARD = [['a key in a shape of body the engine does not read', SENT({ action: { type: 'notify', task: { vault: [KEY] } } })], ['…as a schedule\'s, of a job for now', SENT({ action: { type: 'spawn-task', task: { cmd: { argv: ['true'], cwd: CWD }, vault: [KEY] } } })], ['published', keyed({ publish: true, ports: [8123] })], ['it reads other jobs', keyed({}, { mayRead: 'siblings' })], ['more memory', keyed({}, { memoryMb: '2G' })], ['anyone may press it', keyed({}, { access: { view: 'all', control: 'all' } })], ['an environment of its own', keyed({ cmd: { argv: ['sh', '-c', 'npm test'], cwd: CWD, env: { A: 'b' } } })], ['a schedule\'s run, published', keyed({ publish: true }, {}, EVERY)]];
  const past = async (w) => { const out = []; for (const [n, body] of NO_CARD) { const r = await ask(w, CX, body); if (r !== OUTSIDE) out.push(r === 'made' ? n : `${n}: ${r}`); } return out; }, p0 = await past(J);
  ok(same(held2, [1, 1]) && same(p0, []), 'a job goes past for the vault\'s card only where the engine holds that key for it, and where that card tells the whole of the job', { held2, p0 });

  // THE YES: of the very job the shown line makes
  const S1 = sh(RUN1), at5 = () => ({ at: Date.now() + 300000 });
  const BEHIND = [['as Codex shows it', S1, SENT()], ['its line in double quotes', sh(RUN1, q2), SENT()], ['with no shell around it', RUN1, SENT()], ['from a folder the line goes to', sh(`cd ${SUB} && ${RUN1}`), SENT({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd: SUB } } })], ['with its folder in the line', sh(`${RUN1} --cwd sub`), SENT({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd: SUB } } })],
    ['a command with quotes of its own', sh(`vibespace-job run 'grep "a b" *.txt | wc -l > "$OUT"' --name t1`), SENT({ task: { cmd: { argv: ['sh', '-c', 'grep "a b" *.txt | wc -l > "$OUT"'], cwd: CWD } } })],
    ['a name with a sign that begins a comment elsewhere, and the call\'s own wait', sh("vibespace-job run 'npm test' --name '#42' --call-timeout=30"), SENT({ name: '#42' })],
    ['a schedule', sh(`${RUN1} --every 30m`), SENT({}, EVERY)], ['one by the clock', sh(`${RUN1} --cron '0 9 * * *'`), SENT({}, { cron: '0 9 * * *' })], ['one time, counted from now', sh(`${RUN1} --at +5m`), () => SENT({}, at5())], ['with notes for later, which give it nothing', sh(`${RUN1} --note one --notify on --notify-user`), SENT({ note: 'another', notify: 'on', notifyUser: true, context: { payload: 'x' } })],
    ['a service with all it was given', sh(`${RUN1} --keep-up --restart always --port 8123 --publish --memory 2G`), SENT({ kind: 'service', memoryMb: '2G', task: { restart: 'always', ports: [8123], publish: true } })]];
  const LINK = `${CWD}/sub/..`, LEFT = [['a folder the line went to by another word', `pushd ${SUB}`], ['…inside a condition', `if cd ${SUB}; then true; fi`], ['…in a text it runs', `eval "cd ${SUB}"`], ['…by a word made at run time', `$GO ${SUB}`]].map(([n, step]) => [n, sh(`${step}; ${RUN1}`), SENT()]);
  const OTHERS = [...LEFT, ['a folder that is not written plainly', S1, SENT({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd: LINK } } })], ['another command', S1, SENT({ task: { cmd: { argv: ['sh', '-c', 'npm test; ./more.sh'], cwd: CWD } } })], ['another name', S1, SENT({ name: 't2' })], ['another folder', S1, SENT({ task: { cmd: { argv: ['sh', '-c', 'npm test'], cwd: SUB } } })], ['the same as a schedule', S1, SENT({}, EVERY)], ['another time', sh(`${RUN1} --every 30m`), SENT({}, { everyMs: 60000, jitterPct: 20 })], ['one time, an hour later', sh(`${RUN1} --at +5m`), () => SENT({}, { at: Date.now() + 3900000 })],
    ['kept up', S1, SENT({ kind: 'service' })], ['published', S1, SENT({ task: { publish: true, ports: [8123] } })], ['it reads other jobs', S1, SENT({ mayRead: 'siblings' })], ['a field the tool never sends', S1, SENT({ envFrom: ['HOME'] })], ['no body of the tool\'s at all', S1, RUN],
    ['a script that makes it', sh('./make.sh'), SENT()], ['its name behind another command', sh(`echo ${RUN1}; ./make.sh`), SENT()], ['a word the shell makes at run time', sh('vibespace-job run "$CMD" --name t1'), SENT()], ['a sign the shell leaves', sh('vibespace-job run "rm \\*" --name t1'), SENT({ task: { cmd: { argv: ['sh', '-c', 'rm *'], cwd: CWD } } })]];
  const over = async (w, rows, as = CX) => { const out = {}; for (const [n, line, body] of rows) out[n] = await ask(w, heard(YES(line), as), typeof body === 'function' ? body() : body); return out; }, all = (o, c) => Object.values(o).every((x) => x === c);
  const b0 = await over(J, BEHIND), o0 = await over(J, OTHERS);
  ok(BEHIND.length === 12 && all(b0, 'made'), 'behind a person\'s yes to the line that makes it a job or a schedule is made: its command, its name, its folder, its times and all that gives it more, as they were shown', b0);
  ok(OTHERS.length === 20 && all(o0, OUTSIDE), 'a job that differs in one of them from what the person saw is not made, and neither is one whose words do not stand in the line', o0);
  const LATER = [ENDS('c1'), ev('task_complete', { turn_id: 't1' }), ev('task_started', { turn_id: 't2' })], PEERS = { threadId: 'c0ffee00-0000-4000-8000-00000000f009' };
  const when = { unanswered: [RUNS('c1', S1), ASK(7, 'c1', S1)], no: [RUNS('c1', S1), ASK(7, 'c1', S1), SAYS(7, 'decline')], ended: [...YES(S1), ENDS('c1')], again: [...YES(S1), ...LATER, RUNS('c2', S1)], helper: [ASK(7, 'c9', S1, CWD, PEERS), SAYS(7, 'accept')], kept: [...YES(S1, 'acceptForSession'), ...LATER, RUNS('c2', S1)], keptNotRunning: [...YES(S1, 'acceptForSession'), ...LATER], keptOther: [...YES(S1, 'acceptForSession'), ...LATER, RUNS('c2', sh("vibespace-job run 'npm test' --name t2"))] }, w0 = {};
  for (const [n, recs] of Object.entries(when)) w0[n] = await ask(J, heard(recs), n === 'keptOther' ? SENT({ name: 't2' }) : SENT());
  ok(same(w0, { unanswered: OUTSIDE, no: OUTSIDE, ended: OUTSIDE, again: OUTSIDE, helper: OUTSIDE, kept: 'made', keptNotRunning: OUTSIDE, keptOther: OUTSIDE }), 'a yes counts while its command runs; one for the whole conversation each time that very line runs, for Codex asks nobody about it again; a sub-agent\'s not', w0);
  // a yes for the whole conversation, and the line again where Codex lets nothing out of its sandbox
  const READ_ONLY = { backend: 'codex', _permissionMode: 'read-only', _modeSaid: RO }, SINCE = { ...READ_ONLY, _modeSaid: { ...RO, turn: WS } }, MODES = [READ_ONLY, SINCE, NEVER, TURNED], again = async (by = M) => { const out = []; for (const as of MODES) out.push(await ask(J, heard(when.kept, as, by))); return out; }, a0 = await again(), a1 = await again(copy(REACH_JS, ' && !asksNobody(s)', '', 'kept-in-every-mode'));
  ok(same(a0, ['mode_changes_nothing', 'mode_changes_nothing', OUTSIDE, 'made']) && same(a1, Array(4).fill('made')), 'a yes for the whole conversation ends where its person picks a mode in which nobody is asked: read only, also while a turn runs, or an approval of never; not where a wider one is picked; RED (that mode not looked at, in a copy): the job is made in read only', { a0, a1 });
  const RO_ASKS = { backend: 'codex', _permissionMode: 'default', _modeSaid: { sandbox: 'read-only', approval: 'on-request' } }, shut = [await ask(J, RO_ASKS), await ask(J, heard(YES(S1), RO_ASKS)), await ask(J, heard(YES(S1), RO_ASKS), SENT({ name: 't2' }))];
  ok(same(shut, ['mode_changes_nothing', 'made', 'mode_changes_nothing']), 'in a read-only sandbox whose agent may ask to leave it the same yes stands: that job is made, another is refused as before', shut);

  // THE WORDS
  const HEAD0 = 'Nothing was made. A job runs outside the sandbox your own commands run in, and ', FORM = ' The yes counts where the command they are shown is this very job: vibespace-job run written out in the line itself (in no script, not handed to another command, with no variable and no comment), its command in single quotes, its name and its times as they are, and its folder in full with --cwd.';
  const says = async (as, body = SENT()) => { const r = await J.make(as, body); return r.status === 403 ? r.body.error : `${r.status}`; }, HEAD1 = `${HEAD0}nobody was asked about this one.`, WAY1 = ` Run the same command again and ask to leave the sandbox for it: your person is asked in this chat, and with a yes the job is made.${FORM}`, TELL = ' If nobody is asked, tell your person, who can pick another mode in this chat.';
  const NEXT = 'send a message once this turn has ended, which begins one in the mode picked (one sent before that waits in line and runs in the old mode, and so do the turns of a goal: clear a goal first)', BEGAN = ' This turn began in a mode in which nothing outside its folder is changed without asking; a mode picked while a turn runs counts from the first message sent when none runs any longer.';
  const x = { plain: await says(CX), schedule: await says(CX, SENT({}, EVERY)), never: await says(NEVER), turned: await says(TURNED), turnedNever: await says({ ...TURNED, _modeSaid: { ...TURNED._modeSaid, turn: { ...WS, approval: 'never' } } }), beside: await says(heard(YES(sh('./make.sh')))), helper: await says(heard(when.helper)), both: await says(heard([...when.helper, ...YES(sh('./make.sh'))])) };
  ok(x.plain === HEAD1 + WAY1 + TELL && x.schedule === x.plain && x.never === `${HEAD1} In this mode you cannot ask for that. Tell your person, who can pick another mode in this chat.`, 'the refusal says that nothing was made, why, and the way on: the program\'s own ask, and how the job has to stand in the line that is asked about; where its approval is «never», another mode alone', x);
  ok(x.turned === `${HEAD1}${WAY1}${BEGAN} If nobody is asked, tell your person, who can ${NEXT}.` && x.turnedNever === `${HEAD1} In this mode you cannot ask for that.${BEGAN} Tell your person, who can ${NEXT}.`, 'a turn that began before a wider mode was picked is told which message begins one in it', x);
  ok(x.beside === `${HEAD0}the yes your person gave is not one to this very job.${WAY1}${TELL}` && x.both === x.beside && x.helper === `${HEAD0}a yes to a sub-agent's command does not count here, so run it from this conversation itself.${WAY1}${TELL}`, 'beside a yes that does not reach this job it says so; beside a sub-agent\'s, who has to run it', x);

  // RED: each step out of a copy
  const world = (from, to, tag) => jobsWorld({ AR: copy(ROUTES, from, to, tag) }), over1 = (rel, from, to, tag) => jobsWorld({ AR: copy(ROUTES, `require('./${path.basename(rel)}')`, `require(${JSON.stringify(MUT.write(rel, anchored(text(rel), from, to, tag), tag))})`, `${tag}-routes`) }), SHOWN = 'src/job-shown.js';
  const r1 = await ask(await world(' || (vaultAsks(spec) ? null : jobUnasked(a.session));', ';', 'job-unasked'), CX), r2 = await ask(await world('(vaultAsks(spec) ? null : jobUnasked(a.session))', 'jobUnasked(a.session)', 'card-twice'), CX, card), yesless = await world(' || jobSaidYes(a.session, jobShown(b)) ? null :', ' ? null :', 'yes-unread'), r3 = [await ask(yesless, heard(YES(S1))), await ask(yesless, heard(YES(S1), RO_ASKS))];
  ok(r1 === 'made' && r2 === OUTSIDE && same(r3, [OUTSIDE, 'mode_changes_nothing']), 'RED (nobody asked about; the vault\'s card not looked at; the yes not looked at, in copies): a job is made that nobody was asked about, or one is refused that a person is asked about, or said yes to', { r1, r2, r3 });
  const notHere = (o) => Object.keys(o).filter((n) => o[n] === 'made'), r4 = notHere(await over(await over1(SHOWN, 'return textOf(heldOf(w.body)) === textOf(held);', 'return true;', 'words-unread'), OTHERS)), r5 = notHere(await over(await over1(SHOWN, 'return !!folder && !!at && path.posix.resolve(at) === folder;', 'return true;', 'job-folder-unread'), OTHERS)), r8 = notHere(await over(await over1(REACH_JS, '{ if (made[n] || HOLDS_ANY.includes(first) || words.some((w) => GOES_AWAY.includes(w))) at = null; }', '{ }', 'left-unseen'), OTHERS)), r9 = notHere(await over(await over1(SHOWN, 'path.posix.resolve(at) === folder;', 'path.posix.resolve(at) === path.posix.resolve(folder);', 'folder-by-its-text'), OTHERS));
  ok(['another command', 'another name', 'the same as a schedule', 'another time', 'kept up', 'published', 'it reads other jobs', 'a field the tool never sends'].every((n) => r4.includes(n)) && same(r5, [...LEFT.map((x) => x[0]), 'a folder that is not written plainly', 'another folder']) && same(r8, LEFT.map((x) => x[0])) && same(r9, ['a folder that is not written plainly']), 'RED (the words not held against the job; its folder not; a folder the line left unseen; one written another way than it is, in copies): another job rides on the yes', { r4, r5, r8, r9 });
  const c1 = await past(await over1(SHOWN, 'v = parseVault(run.vault)', 'v = parseVault(taskOf(spec).vault)', 'key-anywhere')), c2 = await past(await over1(SHOWN, ' && onItsCard(spec) && onItsCard(run);', ';', 'card-tells-all'));
  ok(same(c1, NO_CARD.slice(0, 2).map((x) => x[0])) && same(c2, NO_CARD.slice(2).map((x) => x[0])), 'RED (the key read where the engine reads none; what that card does not tell not looked at, in copies): a job is made with nobody asked about it, or about what it has more', { c1, c2 });
  const r6 = notMade(await freeOf(await over1(REACH_JS, 'r = caps && caps.fence === true ?', 'r = caps ?', 'every-program'))), r7 = notMade(await freeOf(await over1(REACH_JS, "const caps = s && s.mode === 'chat' ? capsOf(s.backend).modeReach : null, r = caps && caps.fence", 'const caps = s ? capsOf(s.backend).modeReach : null, r = caps && caps.fence', 'terminal-too')));
  ok(same(r6, ['OpenCode, Build', 'Antigravity, Auto']) && same(r7, ['a Codex terminal']), 'RED (a program without a sandbox asked too; a terminal asked too, in copies): refused with no way on', { r6, r7 });
}

console.log('② a person is never asked by it');
{
  const as = NOTHING['Codex, read only'], post = (act, id) => ['POST /api/jobs/:id/:act', { params: { id, act } }];
  const r = { create: await J.press(as, 'POST /api/jobs', { body: { ...RUN, name: 'by-hand' } }) }; for (const v of ['stop', 'start', 'rm']) r[v] = await J.press(as, ...post(v, 'jb-mine'));
  ok(Object.keys(r).every((k) => r[k].status === 200 && r[k].reached !== ''), 'the panel\'s own routes make, stop, start and remove a job of a conversation that changes nothing', Object.fromEntries(Object.entries(r).map(([k, x]) => [k, `${x.status} ${x.reached} ${(x.body && x.body.error) || ''}`])));
  J.dress(as); J.spawned.length = 0; await hushed(() => J.jm._fireCron(J.jm.jobs.get('jb-sched'), 'cron'));
  ok(J.spawned.length === 1 && J.spawned[0].startsWith('sched'), 'a schedule that is due fires', J.spawned);
  ok([WIRING, 'src/jobs.js'].every((f) => !/mode-reach|job-shown/.test(text(f))), 'neither the panel\'s routes nor the engine (a fire, a restart after a crash, the hub\'s own adoption) reads the mode');
  const STOP = "if (act === 'stop') r = jm.stop(job, { force: !!req.body?.force });", asks = copy(WIRING, STOP, "const no = require('../mode-reach.js').modeRefusal([...activeSessions.values()][0], { command: 'vibespace-job stop' }); if (no) return res.status(403).json(no);\n      " + STOP, 'a-person-asked');
  const w = await jobsWorld({ JW: asks }), red = await w.press(as, ...post('stop', 'jb-mine'));
  ok(no(red), 'RED (the panel\'s Stop asking the mode, in a copy): a person\'s press is refused', red.code);
}

/** the real route over the real orchestrator and one stand-in storage, everything allowed there; `mount:s2` is the same lent by its vendor's own row, answered by a stand-in vendor (`vendor` = the paths it was asked for) */
const storage = async ({ AR = load(ROUTES), Orch = ORCH } = {}) => {
  const e = { rows: [] }, ran = [], vendor = [], looks = [], me = conv({ backend: 'codex' }), ACL = load('src/channel-acl.js'), quiet = { log() { }, info() { }, warn() { }, error() { } };
  Object.assign(e, { apiAccounts: () => [], apiGrants: () => e.rows, apiTierFor: (ctx, cred) => ACL.effectiveApi(ctx, cred, e.rows), apiCredential: () => null, setApiGrants: async (cred, rows) => { e.rows = [...e.rows.filter((g) => g.scope.id !== cred), ...rows]; return { ok: true, rows }; } });
  const mounts = { directStorages: () => [{ mountId: 's1', name: 'Bucket', type: 's3', paced: [], oneAtATime: false }], directRemote: () => 'VS:bucket', directPaceOf: () => ({ flags: [] }), directReadyOf: () => null, unreadWords: () => null,
    oauthClientsFor: () => [{ mountId: 's2', name: 'Bucket' }], oauthApiRows: () => ({ google: load('src/mounts.js').MountManager.OAUTH_API.google }), oauthTokenOf: () => ({ token: { access_token: 'stand-in', expiry: '2099-01-01T00:00:00Z' } }),
    runDirect: async (id, argv, o) => { const x = o.mayStart ? o.mayStart() : null; if (x) return { ok: false, started: false, ...x }; ran.push(argv[0]); return { ok: true, started: true, exitCode: 0, stdout: 'done', stderr: '', bytes: 4, ms: 1 }; } };
  const api = Orch.create({ dataDir: fs.mkdtempSync(path.join(TMP, 'api-')), engine: e, getMounts: () => mounts, downloadPlace: async () => { looks.push(1); return { ok: true }; }, fetchFn: async (url) => { vendor.push(new URL(url).pathname); return new Response('{"name":"r.txt"}', { status: 200, headers: { 'content-type': 'application/json' } }); }, writer: landingWriter(), log: quiet });
  const tier = async (t) => { for (const c of ['mount:s1', 'mount:s2']) await api.setTiers(c, [{ principal: { kind: 'agent', id: CONV, name: 'Agent A', groups: [] }, tier: t }], { by: 'user' }); }, d = agentDoors(AR, new Map([['w-a', me]]), { getChannels: () => ({ listFor: () => ({}), rawApi: api }) });
  await tier('write-all');
  const dress = (as) => { for (const k of Object.keys(me)) delete me[k]; Object.assign(me, conv(as)); }, post = (as, body) => { dress(as); return hushed(() => d.call('POST /api/agent/channels/api', { body })); };
  return { ran, vendor, tier, looks, cards: () => (api.ownerView().proposals || []).length, call: (as, rclone) => post(as, { cred: 'mount:s1', rclone, cwd: CWD }), http: (as, o = {}) => post(as, { cred: 'mount:s2', method: 'GET', path: '/drive/v3/files/f1?alt=media', ...o }),
    wait: (as, id, query = {}) => { dress(as); return hushed(() => d.call('GET /api/agent/channels/api/proposals/:id', { params: { id }, query })); }, kept: (as) => { dress(as); return hushed(() => d.call('GET /api/agent/channels/api/file', { query: { cred: 'mount:s2', id: 'api-000000000001' } })); } };
};
const DOWN = ['copy', 'VS:bucket/r.pdf', './r.pdf'];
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
  const odd = { 'a flag that is not read here before its paths': ['copy', '--no-such', 'VS:b/x', 'VS:b/y'], 'behind them': ['copy', './x', 'VS:b/x', '--no-such'], 'one path missing': ['copy', 'VS:b/x'], 'another remote': ['copy', 'VS:b/x', ':local:/x'], 'a combine': ['copy', 'VS:b/x', ':combine,upstreams="a=/x":a'], backend: ['backend', 'restore', 'VS:b'], archive: ['archive', 'extract', 'VS:b/a.zip', 'VS:b/x'], 'a word nobody lists': ['someNewCommand', 'VS:b/x'] };
  ok(Object.values(odd).every((a) => at(...a) === 'unread'), 'what cannot be told from the words is not taken for «nothing»', Object.fromEntries(Object.entries(odd).map(([k, a]) => [k, at(...a)])));
  const flags = { 'a report file': ['check', 'VS:a', 'VS:b', '--combined', './r.txt'], 'its replaced files kept here': ['sync', 'VS:a', 'VS:b', '--backup-dir', './old'], 'a remote with a store here': ['cat', ':cache:VS:b/x'], 'the same in a wrapped one': ['lsf', ':hasher,remote="VS:b":'], 'a home path': ['copyto', 'VS:b/x', '~/x'], 'a path with a colon': ['copyto', 'VS:b/x', './a:b'], 'its flags before its paths': ['copy', '-P', 'VS:b/x', './x'] };
  ok(Object.values(flags).every((a) => at(...a) === 'writes') && at('check', 'VS:a', 'VS:b', '--combined', '-') === 'nothing' && at('sync', 'VS:a', 'VS:b', '--backup-dir', 'VS:old') === 'nothing', 'a flag or a remote\'s own kind that writes here is a write too', Object.fromEntries(Object.entries(flags).map(([k, a]) => [k, at(...a)])));
  const line = F.rcloneChangesHere(['copy', 'VS:b/x', `./a\n${'y'.repeat(300)}`], 'VS').why;
  ok(line.startsWith('changes «./a yyy') && line.length < 180 && !/\n/.test(line), 'the path is said in one line, with a bound', line);

  const WRITES = [DOWN, ['copyto', 'VS:bucket/r.pdf', './r.pdf'], ['sync', 'VS:bucket/d', './d'], ['mkdir', './d'], ['move', './r.pdf', 'VS:bucket/r.pdf'], ['backend', 'features', 'VS:bucket']], READS = [['lsf', 'VS:bucket'], ['lsjson', 'VS:bucket'], ['cat', 'VS:bucket/r.txt'], ['size', 'VS:bucket'], ['copy', './r.pdf', 'VS:bucket/r.pdf']];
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

  // a call to the storage's vendor: its tool says when it saves the answer in a file (`saves`: data/bin/vibespace-channels api … --out; scripts/test-channel-api-cli.mjs runs the tool itself)
  const H = await storage(), SAVE = { saves: true }, asked = async (list, o) => { const out = {}; for (const [n, as] of list) out[n] = (await H.http(as, o)).code || 'answered'; return out; }, all = (o, c) => Object.values(o).every((x) => x === c), NO6 = [...Object.entries(NOTHING), ['Claude, Plan', PLAN]];
  const saved = await asked(NO6, SAVE), reached = H.vendor.length, plain = await asked(NO6, {}), free = await asked(Object.entries(GOES), SAVE);
  ok(all(saved, 'mode_changes_nothing') && reached === 0 && all(plain, 'answered') && all(free, 'answered') && H.vendor.length === NO6.length + Object.keys(GOES).length, 'in a mode that changes nothing a call whose answer goes into a file is refused before its vendor is asked; the same read without the file is answered; where the mode writes, or the program asks for itself, the file is saved as before', { saved, reached, plain, free, vendor: H.vendor.length });
  const file = await H.http(PLAN, SAVE), says = `${file.status} ${file.body.error}`;
  ok(/^403 Nothing was asked for and nothing was saved: --out keeps the answer in a file\. This conversation is in «Plan only»/.test(says) && /go on without --out: an answer in text comes back in the reply\.$/.test(says), 'the refusal says what was not done, and that the answer can be read without the file', says);
  await H.tier('write-ask'); const NEW = { method: 'POST', path: '/drive/v3/files', body: '{}' }, none = await H.http(PLAN, { ...NEW, ...SAVE }), noCard = H.cards(), filed = await H.http(PLAN, NEW), id = filed.body.proposal && filed.body.proposal.id, out = [];
  for (const [as, q] of [[PLAN, { saves: '1' }], [PLAN, {}], [GOES['Claude, Accept edits'], { saves: '1' }]]) { const r = await H.wait(as, id, q); out.push(r.code || r.status); }
  const waits = (await H.wait(PLAN, id, { saves: '1' })).body.error, up = await H.call(PLAN, ['copy', './r.pdf', 'VS:bucket/r.pdf']), upWait = up.body.proposal && await H.wait(PLAN, up.body.proposal.id, { saves: '1' }), stream = [await H.kept(PLAN), await H.kept(GOES['Claude, Accept edits'])];
  ok(none.code === 'mode_changes_nothing' && noCard === 0 && filed.code === 'api_pending' && same(out, ['mode_changes_nothing', 200, 200]), 'no card is made for a call whose answer would not be saved; the outcome of a card a person answers is asked about in the same way, where it is to be saved', { none: none.code, noCard, filed: filed.code, out });
  ok(/^Nothing was saved: --out keeps the outcome in a file\. Whether that call ran is not said here; do not file it again\. /.test(waits) && waits.endsWith(`Until then run «vibespace-channels api wait ${id}», without --out: it prints the outcome.`) && !/asked for/.test(waits), 'a wait refused never says that nothing ran: a person may have said yes, and the call been made; it names the card, which the tool may not have printed yet', waits);
  ok(up.code === 'api_pending' && !!upWait && upWait.status === 200, 'a card of a storage\'s own command is not asked about: the tool writes no file for its outcome', { filed: up.code, wait: upWait && (upWait.code || upWait.status) });
  ok(stream[0].code === 'mode_changes_nothing' && /^Nothing was saved in your file\. What the hub keeps of that answer \(api-000000000001\) stays kept there, and no command fetches it by its id: once the mode allows it, the read has to be made again\. /.test(stream[0].body.error) && stream[1].code !== 'mode_changes_nothing' && stream[1].status === 404, 'a streamed answer the hub holds is asked about once more where the tool fetches it: the mode may have turned while it came', stream.map((r) => [r.code, r.status]));
  const s4 = await storage({ Orch: copy('src/server/channel-api.js', "input.saves === true && typeof input.modeSays === 'function' ? input.modeSays({ here: 'saves' }) : null;", 'null;', 'the-file-unasked') }), r4 = await s4.http(PLAN, SAVE);
  const s5 = await storage({ AR: copy(ROUTES, "req.query.saves === '1' && r && r.ok && r.proposal.method !== 'RCLONE' ? storageModeRefusal(hit[0], { here: 'outcome', id: r.proposal.id }) : null;", 'null;', 'the-outcome-unasked') }); await s5.tier('write-ask'); const p5 = await s5.http(PLAN, NEW), r5 = await s5.wait(PLAN, p5.body.proposal.id, { saves: '1' });
  ok(r4.status === 200 && s4.vendor.length === 1 && r5.status === 200, 'RED (the file not asked about, at the call and at a card\'s outcome, in copies): the bytes come, and the tool writes them', { call: r4.code || r4.status, outcome: r5.code || r5.status });
}

console.log('④ a paired machine');
let EXITS = null;
{
  const exits = EXITS = (rel = path.join(REPO, EXIT)) => { const ran = [], me = conv({ backend: 'codex' }), active = new Map([['w-a', me]]), d = doors(), jbt = { id: 'jb-poll', kind: 'task', state: 'up', owner: { conversation: { id: CONV } } };
    const did = (v) => async (s, id, machine, x, o) => { ran.push(v); return { ok: true }; }, list = () => [];
    require(rel).create({ app: d.app, rootDir: REPO, AGENT_BIN_DIR: '/stub/bin', adapters: HUBS, activeSessions: active, auth: {}, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll() { }, integrationEnabled: () => true, unpairDialDevice() { }, hosts: { list, get() { throw new Error('host not found'); }, sweepJsonlCache() { }, sweepKeyFiles() { }, keyInfo: () => ({}) },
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
  // every verb that is no read, by the routes themselves: asked about, or this one, which runs nothing (it opens the way for a command the agent runs itself)
  const verbs = async (w) => { const out = {}; for (const k of Object.keys(w.d.routes).filter((x) => !x.startsWith('GET ') && x.includes(' /api/agent/exit/'))) { Object.assign(w.me, conv(NOTHING['Codex, read only'])); out[k.split('/').pop()] = (await hushed(() => w.d.call(k, { body: { machine: 'Box' }, query: { machine: 'Box' } }))).code === 'mode_changes_nothing'; } return out; }, strays = (o) => Object.keys(o).filter((v) => o[v] === ['use'].includes(v));
  const all = await verbs(X), FIRST = "app.post('/api/agent/exit/use', async (req, res) => {", more = await verbs(exits(MUT.write(EXIT, anchored(text(EXIT), FIRST, `app.post('/api/agent/exit/sync', async (req, res) => { if (exitCallerOr401(req, res)) res.json({ ok: true }); });\n${FIRST}`, 'a new verb'), 'a-new-verb')));
  ok(same(Object.keys(all).sort(), ['pull', 'push', 'run', 'use']) && same(strays(all), []) && same(strays(more), ['sync']), 'each verb of a machine is asked about, or named here as one that runs nothing; RED (a new one in a copy of the routes): it is named here', { all, more });
  for (const [v, to] of [['run', "try { modeAsked(e, 'run'); res.json"], ['pull', "try { modeAsked(e, 'pull'); res.json"], ['push', "    modeAsked(e, 'push');\n"]]) {
    const r = await exits(MUT.write(EXIT, anchored(text(EXIT), to, to.replace(`modeAsked(e, '${v}');`, ''), `${v}-unasked`), `${v}-unasked`)).three(NOTHING['Codex, read only']);
    ok(r.ran === v, `RED (${v} not asking, in a copy): it goes to the machine`, r);
  }
}

console.log('④b a machine where Codex\'s sandbox does not work');
{
  // read-only by what its wrapper states, with an approval that lets the agent ask: there a command runs only once a person said yes to it, and that yes stood at the door
  const ASKED = { backend: 'codex', _permissionMode: 'default', _modeSaid: { sandbox: 'read-only', approval: 'on-request' } }, WRITE = [DOWN, ['copyto', 'VS:bucket/r.pdf', './r.pdf']], NO5 = { jobs: ALL5, storage: 'mode_changes_nothing', exit: Array(3).fill('mode_changes_nothing').join() }, GO5 = { jobs: '', storage: 'ran', exit: '200,200,200' };
  const three = async (as, { AR = load(ROUTES), exit = undefined } = {}) => { const w = await storage({ AR }), s = new Set(); for (const a of WRITE) s.add((await w.call(as, a)).code || 'ran'); return { jobs: refused(await five(await jobsWorld({ AR }), as)), storage: [...s].join(), exit: (await EXITS(exit).three(as)).codes }; };
  const check = HUBS.get('codex').config, on = await three(ASKED); check.codexSandboxSupported = false;   // the check answers after the start, and its word counts from there
  const off = await three(ASKED), term = await three({ ...ASKED, mode: 'terminal', _modeSaid: null, _permissionMode: 'read-only' }), far = await three({ ...ASKED, host: 'h1' }), plan = await three({ backend: 'opencode', _permissionMode: 'plan' });
  ok(same(on, NO5) && same(off, GO5), 'at each door the person\'s yes stands: none is refused behind it; where the sandbox works they are, as before', { on, off });
  ok([term, plan].every((r) => same(r, NO5)) && same(far, { ...NO5, storage: 'device_road_later' }), '…a terminal there runs without one and was named read-only, a paired machine\'s sandbox is not this one\'s, and another program has none: refused as before', { term, far, plan });
  const r1 = await three(ASKED, { AR: copy(ROUTES, 'modeDoor(adapterRegistry)', 'modeDoor(null)', 'fence-untold') }), r2 = await three(ASKED, { exit: MUT.write(EXIT, anchored(text(EXIT), 'modeDoor(adapters)', 'modeDoor(null)', 'fence-untold-exit'), 'fence-untold-exit') });
  ok(same(r1, { ...NO5, exit: GO5.exit }) && same(r2, { ...GO5, exit: NO5.exit }), 'RED (the fact not handed over, in a copy of either file of routes): refused behind a person\'s yes', { r1, r2 });
  check.codexSandboxSupported = true;
  const S = text('server.js'), handed = (t) => [/\nsetupAgentRoutes\(\{[^\n]*\badapterRegistry \}\);/, /exit-routes\.js'\)\.create\(\{\n[^\n]*\badapters: adapterRegistry,/].map((re) => re.test(t)).join();
  ok(handed(S) === 'true,true' && handed(anchored(S, ', adapterRegistry });', ' });', 'the hub without it')) === 'false,true', 'the hub hands its adapters to both; RED (left out, in its text): seen', handed(S));
}

console.log('⑤ what is stated of the mode');
{
  const J1 = (x) => JSON.parse(JSON.stringify(x));
  /** a program's records through their real reader, over a kept record of the conversation */
  const feed = (rel, s, more = {}) => { const disk = { rec: { name: 'x', permissionMode: s._permissionMode, modeSaid: s._modeSaid } }; let data = null; const stub = () => { }, pty = { onData(cb) { data = cb; }, onExit: stub, write: stub, kill: stub, resize: stub, pid: noProcessPid(8) };
    Object.assign(s, { sockName: 'cw-mode', buffer: '', forkedFrom: [], _picks: { saved: true } });
    (typeof rel === 'string' ? load(rel) : rel).create({ engine: {}, noteHarnessModels: stub, deliverRef: null, permissionRulesRef: null, ...more }).attach(s, 'w-a', pty, { feedLive: stub, broadcastToSession: stub, broadcastActiveSessions: stub, readSessionMeta: () => disk.rec, writeSessionMeta: (n, m) => { disk.rec = J1(m); return Promise.resolve(true); }, updateSessionTodos: stub, applyTaskToolUpdate: stub, emitTaskListTodos: stub }); s.pty = pty;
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
  const agy2 = conv({ backend: 'antigravity', _permissionMode: null }), A2 = feed(ACP, agy2); await A2.say({ type: 'acp', kind: 'session', ts: 1, modeNamed: 'plan' });
  const agy3 = conv({ backend: 'antigravity', _permissionMode: null }), A3 = feed(copy(ACP, "if (typeof rec.mode !== 'string') { if (saidNew && session.sockName) { try { writeSessionMeta(", "if (typeof rec.mode !== 'string') { if (false) { try { writeSessionMeta(", 'agy-word-alone-unwritten'), agy3); await A3.say({ type: 'acp', kind: 'session', ts: 1, modeNamed: 'plan' });
  const twice = async (s, P) => `${await stopOf({ ...s })}, ${await stopOf({ ...s, _modeSaid: restored(P.disk.rec) })}`, w2 = await twice(agy2, A2), w3 = await twice(agy3, A3);
  ok(w2 === 'mode_changes_nothing, mode_changes_nothing' && w3 === 'mode_changes_nothing, went', '…a record that names it and says no mode of the run\'s is written too; RED (moved in the memory alone, in a copy): a restart of the hub loses it', { w2, w3 });
  // RED: not heard, not written, not read back
  const deafC = conv({ backend: 'codex', _permissionMode: 'default' }), D = feed(copy(CXR, "if (said) { session._modeSaid = said; changed = true; }", '', 'codex-unheard'), deafC); await D.say(meta('read-only', 'never'));
  const drops = conv({ backend: 'codex', _permissionMode: 'default' }), E = feed(copy(CXR, 'modeSaid: session._modeSaid || undefined,', '', 'codex-unwritten'), drops); await E.say(meta('read-only', 'never'));
  const deafA = conv({ backend: 'antigravity', _permissionMode: null }), G = feed(copy(ACP, 'if (!moved && opened === was && !saidNew) return;', 'if (!moved && opened === was) return;', 'agy-unwritten'), deafA); await G.say({ type: 'acp', kind: 'session', ts: 1, mode: '', modeNamed: 'plan' }); await G.say({ type: 'acp', kind: 'config', ts: 2, mode: '', modeNamed: 'accept-edits' });   // stale-pins: kept — the red copy's own line, as it stood before
  const lost = restored({ ...C.disk.rec, modeSaid: RO }, anchored(text(BACK), "_modeSaid: meta.modeSaid && typeof meta.modeSaid === 'object' && !Array.isArray(meta.modeSaid) ? meta.modeSaid : null,", '_modeSaid: null,', 'not-read-back'));
  ok(await stopOf({ ...deafC }) === 'went' && await stopOf({ ...drops }) === 'mode_changes_nothing' && await stopOf({ ...drops, _modeSaid: restored(E.disk.rec) }) === 'went' && lost === null && !same(G.disk.rec.modeSaid, { mode: 'accept-edits' }), 'RED (not heard; not written; not read back; written only as the picked mode moves): a conversation that runs read-only stops a job, or does after a restart', { heard: deafC._modeSaid || null, written: E.disk.rec.modeSaid || null, lost, agy: G.disk.rec.modeSaid || null });
  ok([null, [], 'read-only', 7].every((modeSaid) => restored({ name: 'x', modeSaid }) === null), 'a record that holds no such words reads as nothing said');

  // CLAUDE. `from` = the mode the run is on; its records, and a person's presses, in their order → at each of them a stop of a job and a copy onto this machine, now and after a restart of the hub
  const { pressMode } = load('src/server/press-road.js'), CLAUDE = load('src/adapters/claude-code.js').ClaudeCodeAdapter.prototype, nil = () => { };
  const HUB = { activeSessions: new Map(), CLAUDE_STREAM_TYPES: new Set(['system', 'control_response']), _seenStreamTypes: new Set(), USAGE_SCANNER_PATH: '', checkClaudeGoalStatus: nil, noteModelSeen: nil, sbSeenFirst: () => true, hosts: null, usageHistory: null, engine: new Proxy({ _vsuPending: new Map(), modelsMatch: () => false }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? nil : undefined) }) };
  const SAYS = (mode, o = {}) => ({ type: 'system', subtype: 'status', status: null, permissionMode: mode, session_id: CONV, ...o }), START = (mode) => ({ type: 'system', subtype: 'init', session_id: CONV, cwd: CWD, permissionMode: mode, tools: [] }), PRESS = (mode, subtype = 'success') => ({ press: mode, subtype }), ALLOWED = { allowed: true };   // ALLOWED: a person's yes to the plan, as the answer to its card notes it (src/server/helper-asks.js)
  const NO = 'neither', YES = 'both', both = async (box, s) => { const r = [await stopOf(s), (await box.call(s, DOWN)).code || 'went'].join(); return r === 'mode_changes_nothing,mode_changes_nothing' ? NO : r === 'went,went' ? YES : r; };
  const claude = async (from, acts, { rel = CL, said = null } = {}) => { const s = conv({ backend: 'claude', _permissionMode: from, _modeSaid: said, _normalizer: { processLive: nil, listeners: [] } }), P = feed(rel, s, HUB), box = await storage(), out = [];
    for (const a of acts) { if (a.allowed) s._planAllowed = Date.now(); else if (a.press) { pressMode(s, 'w-a', CLAUDE, a.press); await P.say({ type: 'control_response', response: { subtype: a.subtype, request_id: [...s._pendingModeReqs.keys()].pop() } }); } else await P.say(a);
      const now = await both(box, { ...s }), then = await both(box, conv({ backend: 'claude', _permissionMode: P.disk.rec.permissionMode, _modeSaid: restored(P.disk.rec) })); out.push(now === then ? now : `${now}, after a restart ${then}`); }
    return [...out, s._permissionMode].join(' | '); };
  const PLANS = SAYS('plan'), EDITS = 'acceptEdits', own = { word: await claude(EDITS, [PLANS, SAYS(EDITS)]), start: await claude(EDITS, [PLANS, START(EDITS)]), press: await claude(EDITS, [PLANS, PRESS('default')]), refusedPress: await claude(EDITS, [PLANS, PRESS('bypassPermissions', 'error')]) };
  ok(own.word === 'neither | both | acceptEdits' && own.start === own.word && own.press === 'neither | both | default' && own.refusedPress === 'neither | neither | acceptEdits', 'Claude\'s agent goes into a plan by itself inside a turn: the run stays on its mode, and neither a stop nor a copy onto this machine goes, after a restart of the hub too, until its next word names another mode, its next start, or a press the program confirms (one it refuses changes nothing)', own);
  const other = { never: await claude('bypassPermissions', [PLANS, SAYS('bypassPermissions')]), next: await claude('bypassPermissions', [PLANS, START('plan')]), helper: await claude(EDITS, [SAYS('plan', { parent_tool_use_id: 'toolu_1' }), SAYS('plan', { isSidechain: true })]), asks: await claude(EDITS, [PLANS, SAYS(EDITS)], { said: { oursAsked: true } }) };
  ok(other.never === 'both | both | bypassPermissions' && other.next === 'both | neither | plan' && other.helper === 'both | both | acceptEdits' && other.asks === 'both | both | acceptEdits', '…not where a person chose never to be asked, until a start says the run itself is in Plan; nor for a helper\'s word; and where our commands were not handed over Claude asks for each itself, in its own plan too', other);
  const asksStill = conv({ backend: 'claude', _permissionMode: EDITS, _modeSaid: { oursAsked: true }, _normalizer: { processLive: nil, listeners: [] } }), Q = feed(CL, asksStill, HUB); await Q.say(PLANS); const during = J1(asksStill._modeSaid); await Q.say(SAYS(EDITS));
  ok(same(during, { oursAsked: true, mode: 'plan' }) && same(asksStill._modeSaid, { oursAsked: true }) && same(Q.disk.rec.modeSaid, { oursAsked: true }), 'what its start stated stays beside that word, and after it', { during, now: asksStill._modeSaid, kept: Q.disk.rec.modeSaid });
  // the other ways a run comes into a plan and out of it, at the same doors
  const ways = { press: await claude('default', [PRESS('plan'), START('plan')]), start: await claude(null, [START('plan')]), echo: await claude(EDITS, [PLANS, PRESS('plan'), SAYS(EDITS)]), left: await claude('plan', [START('plan'), ALLOWED, SAYS(EDITS), START(EDITS)]) };
  ok(ways.press === 'neither | neither | plan' && ways.start === 'neither | plan' && ways.echo === 'neither | neither | both | acceptEdits' && ways.left === 'neither | neither | both | both | acceptEdits', 'a person\'s own switch to Plan in the conversation, a start that says it, and the leaving of it once the plan is allowed: the doors follow each', ways);
  const HEARD = "&& saysPlan(session, msg.subtype === 'status' && msg.permissionMode === 'plan' && session._permissionMode !== 'plan' && session._modeAccepted?.mode !== 'plan');", red = async (from, to, tag, acts) => claude(EDITS, acts, { rel: copy(CL, from, to, tag) });
  const deafW = await red(HEARD, '&& false;', 'own-plan-unheard', [PLANS]), forgets = await red('else if (ownPlan && session.sockName) writeSessionMeta(', 'else if (false) writeSessionMeta(', 'own-plan-unwritten', [PLANS]), stands = await red('saysPlan(session, false);   // a person', '// a person', 'own-plan-over-a-press', [PLANS, PRESS('default')]);
  ok(deafW === 'both | acceptEdits' && forgets === 'neither, after a restart both | acceptEdits' && stands === 'neither | neither | default', 'RED (its word not read; not written; standing over a person\'s press, in copies of the parser): a stop and a copy go in its plan, or do after a restart; or a mode a person set does not count', { deafW, forgets, stands });

  // every writer that restates the mode in the conversation's record restates what was said with it: a record not read, or older than the hub's memory, would lose it
  // (the files by git's own list; no record: `data.permissionMode` = what a start hands its adapter, and an assign to `data` = what a fork's start is handed of its source. An assign to any other name counts, and so does what stands behind that one)
  const WRITERS = trackedFiles(REPO, 'src', 'server.js').filter((f) => f.endsWith('.js')).map((f) => [f, text(f)]).filter(([, t]) => /\b(?:write|patch)SessionMeta\b/.test(t)), BESIDE = 'modeSaid: session._modeSaid || undefined', HANDED = /(\bObject\.assign\(data, \{[^;\n]*?)(?<![\w.$])permissionMode: /g;
  const places = (files) => files.flatMap(([f, t]) => t.replace(HANDED, '$1').split(/(?<![\w.$])permissionMode: /).slice(1).filter((x) => !x.startsWith('data.permissionMode,')).map((x) => `${f} ${x.slice(0, 200).includes(BESIDE)}`)), silent = (files) => places(files).filter((x) => x.endsWith(' false'));
  const at = places(WRITERS), cut = silent(WRITERS.map(([f, t]) => [f, f === 'src/server/conversation-ops.js' ? anchored(t, `${BESIDE},`, '', `${f} without it`) : t])), added = silent([...WRITERS, ['src/new-writer.js', 'writeSessionMeta(n, { permissionMode: session._permissionMode || null });']]);
  const MODE = 'permissionMode: session._permissionMode || null', assigns = (to, word) => silent([['src/new-writer.js', `Object.assign(${to}, { name: n, ${MODE}${word} }); writeSessionMeta(n, ${to});`]]).length, NAMES = ['rec', 'session', 'metadata', 'data.rec'];
  const worded = NAMES.map((to) => assigns(to, `, ${BESIDE}`)), wordless = NAMES.map((to) => assigns(to, '')), behind = silent([['src/new-writer.js', `Object.assign(data, { _branch: b, permissionMode: b.mode }); writeSessionMeta(n, { ${MODE} });`]]);
  ok(same(silent(WRITERS), []) && at.length >= 9 && new Set(at).size >= 5 && same(cut, ['src/server/conversation-ops.js false']) && same(added, ['src/new-writer.js false']), 'each place in the source that writes the mode into the record writes what was said beside it; RED (the line taken out of one, a new one without it, in their text): named', { at, cut, added });
  ok(same(worded, [0, 0, 0, 0]) && same(wordless, [1, 1, 1, 1]) && same(behind, ['src/new-writer.js false']), '…what a fork\'s start is handed is no record; RED (a record written by an assign, to any other name, without what was said; one written behind that hand-over): each is found', { worded, wordless, behind });

  // a start of Claude says when it was not handed our commands: then it asks for each itself
  const W = runWorld('mode-doors'), opened = async (settings, tag, more = { permissionMode: 'plan' }) => { const metas = {}, H = W.creator(new Map(), undefined, { harnessSpawnSettings: () => settings, readSessionMeta: (n) => metas[n] || null, writeSessionMeta: (n, m) => { metas[n] = J1(m); return Promise.resolve(true); }});
    const r = await H.create({ type: 'create', backend: 'claude', mode: 'chat', cwd: W.CWD, name: tag, accountId: 'subscription', ...more }); console.log = say; console.warn = console.error = cry; const rec = Object.values(metas).pop() || {};
    return { said: r.session ? r.session._modeSaid : r.errs, kept: rec.modeSaid || null, door: r.session ? await stopOf({ ...PLAN, _modeSaid: r.session._modeSaid }) : null }; };
  const on = await opened({}, 'on'), offS = await opened({ allowAgentTools: false }, 'off');
  ok(on.said === null && on.kept === null && on.door === 'mode_changes_nothing' && same(offS.said, { oursAsked: true }) && same(offS.kept, { oursAsked: true }) && offS.door === 'went', 'a Claude start with our commands handed over states nothing; one without them (the setting off) says so on the session and in its record, and the door leaves the asking to Claude', { on, off: offS });
  // …and the mode a person's own arguments name, where none was picked: nothing else says it, in a terminal least of all
  const byHand = await opened({}, 'by-hand', { extraArgs: '--permission-mode acceptEdits' }), never = await opened({}, 'never', { mode: 'terminal', extraArgs: '--dangerously-skip-permissions' }), both_ = await opened({ allowAgentTools: false }, 'both', { extraArgs: '--permission-mode=plan' }), picked = await opened({}, 'picked', { permissionMode: 'plan', extraArgs: '--permission-mode default' }), none = await opened({}, 'none', {});
  ok([[byHand, { named: 'acceptEdits' }], [never, { named: 'bypassPermissions' }], [both_, { oursAsked: true, named: 'plan' }], [picked, null], [none, null]].every(([x, is]) => same(x.said, is) && same(x.kept, is)), 'a Claude start with no mode picked states the one its own arguments name, a terminal too, on the session and in its record; one that was picked goes before it, and with neither nothing is stated', { byHand, never, both_, picked, none });
}
report();
