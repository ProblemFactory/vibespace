#!/usr/bin/env node
// test-record-clear-stores — "CLEAR CONTENT…" over the FIVE REAL STORES (2026-09-28, the
// owner's ask). A scratch data dir, the real TaskGroupManager / UserTodoManager /
// SessionStatusManager / JobManager (through the real jobs wiring) / channel store + groups
// engine, the real ORCH entry point (src/server/record-clear.js), the owner's routes and the
// agent's verbs (src/agent-routes.js) over a fake express, and the REAL data/bin CLIs against
// a tiny stub server. Every leg plants ONE marker string — the "unrelated mailbox" content —
// and proves it is gone from the record AND from every place the text was derived into:
//   §1 ACTIVITY  ids minted + backfilled; the owner's batch clear through the door (one save,
//      one broadcast); id/time/author/position kept; TASK.md in the context folder, the
//      injected context (single + multi group), the diff snapshot (`_groupSnap`) and a diff
//      from a pre-clear snapshot carry no marker (and no "New activity"); the real
//      task-context route; the agent's `progress-redact` (own ✓ · another's 403 · a pending
//      fork 409 · a job token 403 · unknown 404 · the owner routes refuse an agent token);
//      the REAL `vibespace-task` CLI (progress echoes the id, show prints it, progress-redact)
//   §2 FOR-YOU   open + resolved items (the snapshot's 300-char preview), the file on disk,
//      restoreDetails forgets the old whole text, a re-file never reopens a cleared item, the
//      agent's `{clear}` (own ✓ · a helper's ask under its key 403 · another's 403), the REAL
//      `vibespace-ask clear`
//   §3 STATUS    the history entry by (key, at), the CURRENT record, the queued override notice
//      (rendered into the agent's next turn), the history route names its key
//   §4 JOBS      a cron family in the registry + a run in the ARCHIVE, the event ring, the held
//      stash, the spill file, the job's For-you items (the cascade), the snapshot's log tail,
//      the digest + updates injected to viewers, both files on disk; the ARCHIVE-FIRST order
//      (a failed archive write changes nothing)
//   §5 GROUP MESSAGES  the replacement record appended (the ORIGINAL line stays on disk — no
//      roll exists), the index, read + paging (a page that does not reach the replacement),
//      unread unchanged, the next-turn report, lastText, the broadcast's `cleared`, the audit
//      row without words; an agent's own vs another's; a page of 50 stays 50 under 60 clears
//   §6 THE JOURNAL  every [clear] line carries ids and counts, never a word of the marker
//   §7 wiring pins (the five surfaces, the routes, the doors)
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawnSync, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch, freePort, landingWriter, anchored } from './scratch.mjs';
import './lib/door-budget.mjs';   // r15177: the deliverer's doors read a landing inside 500 ms — room on a loaded machine
import { mutantCopies, copiesCensus } from './mutant-copy.mjs'; // the verify-r1 controls: a store's door with its pre-fix rule, outside the checkout
import { verdictOf, gateOf } from './lib/check.mjs';
import * as acorn from 'acorn';   // §3d: the page's own sayNotOnDisk, taken whole from src/lib/utils.js
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RC = require(path.join(ROOT, 'src/record-clear.js'));
const { TaskGroupManager } = require(path.join(ROOT, 'src/task-groups.js'));
const { UserTodoManager } = require(path.join(ROOT, 'src/user-todos.js'));
const { SessionStatusManager } = require(path.join(ROOT, 'src/session-status.js'));
const jobsWiring = require(path.join(ROOT, 'src/server/jobs-wiring.js'));
const { createChannelStore } = require(path.join(ROOT, 'src/channel-store.js'));
const GE = require(path.join(ROOT, 'src/server/groups-engine.js'));
const G = require(path.join(ROOT, 'src/channel-groups.js'));
const ORCH = require(path.join(ROOT, 'src/server/record-clear.js'));
const jobModel = require(path.join(ROOT, 'src/job-model.js'));
const MUT = mutantCopies('record-clear-stores', ROOT);
const { registerRecordClearRoutes } = require(path.join(ROOT, 'src/routes/records-clear.js'));
const { setupAgentRoutes } = require(path.join(ROOT, 'src/agent-routes.js'));
const L = await import(pathToFileURL(path.join(ROOT, 'src/lib/user-todos-layout.js')).href);

let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 600) : '')); } };
const J = JSON.stringify;
// 主开发 r9287 (B-574d unit 1 (f)): a clear's rewrite of the drained history lands through the store writer, whose thread and pace
// keep nothing alive — a top-level wait on it holds the loop itself (an unref'd landing ended the run «unsettled top-level await», rc 13)
const landed = async (p) => { const keep = setInterval(() => { }, 1000); try { return await p; } finally { clearInterval(keep); } };
const MARK = 'FINANCE-MAILBOX-7f3a'; // the planted "unrelated mailbox" words — must vanish everywhere
const has = (x) => (typeof x === 'string' ? x : J(x) || '').includes(MARK);
const CT = RC.CLEARED_TEXT;

const DIR = scratch('record-clear-stores');
fs.rmSync(DIR, { recursive: true, force: true });
const DATA = path.join(DIR, 'data'); const CTX = path.join(DIR, 'ctx'); const CTX2 = path.join(DIR, 'ctx2');
for (const d of [DATA, CTX, CTX2, path.join(DATA, 'bin')]) fs.mkdirSync(d, { recursive: true });
// THE BARE MANAGER — stated ONCE (bl-jobs, the train's red at dcb435719, 主开发 11:48Z: a manager made from the prototype with a
// handful of fields lacked the unread marks clearJobs reads). It is a REAL construction without its init: the constructor makes
// fields only (no file, no timer, no child), so the manager carries EVERY field the constructor gives — the next one it gains needs
// no edit here — and a drive replaces only what it lists (its deps view `d`, its records, the writers it stubs)
const bareManager = (Mod, fields = {}) => Object.assign(new Mod.JobManager({ dataDir: DATA, broadcast() { }, log() { } }), fields);
const cleanup = () => { try { fs.rmSync(DIR, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

const ME_CID = 'a11ce000-0000-4000-8000-00000000a001', OTHER_CID = 'b0b00000-0000-4000-8000-00000000b002';
const ME = 'claude:' + ME_CID, OTHER = 'claude:' + OTHER_CID;
const journal = [];
const log = (...a) => journal.push(a.map(String).join(' '));

/** a route registry standing in for express */
function fakeApp() {
  const routes = new Map();
  const reg = (m) => (p, h) => routes.set(m + ' ' + p, h);
  const app = { get: reg('GET'), post: reg('POST'), patch: reg('PATCH'), delete: reg('DELETE'), use() { } };
  const call = (m, p, { params = {}, query = {}, body = {}, headers = {} } = {}) => new Promise((resolve) => {
    const h = routes.get(m + ' ' + p);
    if (!h) return resolve({ status: 404, body: { error: 'no route ' + m + ' ' + p } });
    const res = { _status: 200, status(c) { this._status = c; return this; }, json(o) { resolve({ status: this._status, body: o }); return this; } };
    Promise.resolve().then(() => h({ params, query, body, headers }, res)).catch((e) => resolve({ status: 500, body: { error: e.message } }));
  });
  return { app, call, routes };
}

// ── the five stores ──
// a LEGACY task-groups.json (entries with no ids) — the constructor backfills them once (the Context table's rows as the
// one migration of lane task-group-context left them: the old contextDir kept beside its 记笔记 row)
const T0 = Date.now() - 3600e3;
fs.writeFileSync(path.join(DATA, 'task-groups.json'), J({ version: 1, tasks: {
  'T-260928-work': { id: 'T-260928-work', title: '工作', kind: 'task', archived: false, attention: null, objective: 'ship the release', backlog: [], sessions: [ME, OTHER], folders: [], contextDir: CTX, ctx: [{ path: CTX, note: '', tell: 'names', tags: ['notes'], share: null }], color: null, createdAt: T0, updatedAt: T0, contentUpdatedAt: T0, injectContext: true,
    progress: [
      { at: T0 + 1000, note: 'legacy entry one', session: OTHER },
      { at: T0 + 2000, note: 'legacy entry two', session: null },
    ] },
  'T-260928-side': { id: 'T-260928-side', title: 'side', kind: 'task', archived: false, attention: null, objective: '', backlog: [], sessions: [ME], folders: [], contextDir: CTX2, ctx: [{ path: CTX2, note: '', tell: 'names', tags: ['notes'], share: null }], color: null, createdAt: T0 + 1, updatedAt: T0, contentUpdatedAt: T0, injectContext: true, progress: [] },
} }, null, 2));
let tasksBroadcasts = 0;
const tasks = new TaskGroupManager({ dataDir: DATA, onChange: () => { tasksBroadcasts++; } });
let todosBroadcasts = 0, lastTodos = null;
const userTodos = new UserTodoManager({ dataDir: DATA, onChange: (s) => { todosBroadcasts++; lastTodos = s; }, expirySweepMs: 0 });
let statusBroadcasts = 0, lastStatusExtra = null;
const sessionStatus = new SessionStatusManager({ dataDir: DATA, onChange: (st, extra) => { statusBroadcasts++; lastStatusExtra = extra || null; } });
const jobsBroadcasts = [];

// Background Work: a cron family (parent + one run in the registry, one run archived), a held stash, a spill file, a run log
const JT = Date.now() - 60e3;
const jobOwner = { conversation: { id: ME_CID }, sessionId: 'cw-me', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: ['T-260928-work'] };
const PARENT = 'jb-0000aa01', CHILD = 'jb-0000aa02', ARCHIVED = 'jb-0000aa03', FOREIGN = 'jb-0000bb01';
const jobRec = (id, x) => ({ id, kind: 'task', name: 'job', note: '', cmd: { argv: ['sh', '-c', 'true'], cwd: DIR }, envFrom: [], restart: 'on-failure', health: null, ports: [], publish: false, singleInstance: true, timeoutMs: null, untilOutput: null, stdinOpen: false, notifyUser: false, notifyOk: false, schedule: null, catchUp: 'once', action: null, context: null, interaction: { pending: null, answers: [] }, owner: jobOwner, access: { view: 'group', control: 'session' }, stopWithOwner: false, desiredUp: false, state: 'done', proc: null, supervise: { consecutiveFails: 0, parkedAt: null }, runs: [], createdAt: JT, ...x });
const run = (startedAt, lastLine) => ({ startedAt, trigger: 'cron', log: path.join(DATA, 'job-logs', 'x', String(startedAt), 'current.log'), endedAt: startedAt + 1000, exit: 0, cause: 'exit', lastLine });
fs.writeFileSync(path.join(DATA, 'jobs.json'), J([
  jobRec(PARENT, { kind: 'cron', name: `mail digest ${MARK}`, note: `reads ${MARK}`, context: { payload: `watch ${MARK} for invoices` }, schedule: { cron: '0 9 * * *' }, action: { type: 'notify', text: `new mail in ${MARK}` }, state: 'down', desiredUp: false, progress: `read 3 mails of ${MARK}`, lastNotify: { ts: JT, lane: 'stash', ok: true, reason: `unreachable ${MARK}` }, notifyLog: [{ ts: JT, lane: 'stash', ok: false, reason: `not reachable ${MARK}`, to: 'a11ce000' }] }),
  jobRec(CHILD, { name: `mail digest ${MARK} run`, cronParent: PARENT, runs: [run(JT, `Subject: ${MARK} invoices`)], ack: { by: 'user-opened', at: JT } }),
  jobRec(FOREIGN, { name: 'someone else\'s job', owner: { ...jobOwner, conversation: { id: OTHER_CID } }, runs: [run(JT, 'fine')], ack: { by: 'user-opened', at: JT } }),
]));
fs.writeFileSync(path.join(DATA, 'jobs-archive.json'), J([jobRec(ARCHIVED, { name: `mail digest ${MARK} run`, cronParent: PARENT, runs: [run(JT - 86400e3, `Subject: ${MARK} old`)], archivedAt: JT, archivedWhy: 'done' })]));
fs.writeFileSync(path.join(DATA, 'job-notifications.json'), J({ [ME_CID]: [
  { jobId: PARENT, jobName: `mail digest ${MARK}`, text: `announced: ${MARK} arrived`, ts: JT, urgency: 'low', held: { kind: 'rate-floor' } },
  // verify r1: a `--notify` cron's held notification carries the action's OWN text as `text` (jobs.js _notifyOwner(job, {what: a.text || job.name}))
  { jobId: PARENT, jobName: `mail digest ${MARK}`, text: `new mail in ${MARK}`, ts: JT + 1, urgency: 'low', held: { kind: 'not-reachable' } },
] }));
fs.mkdirSync(path.join(DATA, 'job-notifications-read'), { recursive: true });
const SPILL = path.join(DATA, 'job-notifications-read', ME_CID + '.md');
fs.writeFileSync(SPILL, `\n## drained 2026-09-28T00:00:00.000Z\n- 2026-09-28T00:00:00.000Z ${PARENT} mail digest ${MARK}: announced: ${MARK}\n- 2026-09-28T00:00:01.000Z ${FOREIGN} someone else's job: done\n`);
const childLog = path.join(DATA, 'job-logs', CHILD, String(JT));
fs.mkdirSync(childLog, { recursive: true });
fs.writeFileSync(path.join(childLog, 'current.log'), `line one\nSubject: ${MARK} invoices\n`);
const JOBS_APP = fakeApp();   // the person's own routes of the jobs
const J_W = jobsWiring.create({
  app: JOBS_APP.app, dataDir: DATA, broadcastAll: (m) => jobsBroadcasts.push(m), userTodos, log,
  serverSetting: () => undefined, taskGroups: tasks, activeSessions: new Map(),
  deliver: { peerReachable: () => false, deliverToConversation: async () => ({ ok: false, reason: 'no lane' }) },
});
await J_W.initAfterListen();   // row B-1ec1 slice E: the start reads off the loop — its promise
const jm = J_W.jm;

// agent groups
const gStore = createChannelStore({ dir: path.join(DATA, 'channels') });
const gBroadcasts = [];
let gt = Date.now() - 600e3;
const roster = [{ cid: ME_CID, name: 'me', groups: ['tg'], reachability: null }, { cid: OTHER_CID, name: 'other', groups: ['tg'], reachability: null }];
const groups = GE.create({ store: gStore, deliver: { deliverToConversation: async () => ({ ok: false, reason: 'test' }) }, broadcast: (m) => gBroadcasts.push(m), now: () => (gt += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });

// the ONE entry point + the owner's routes + the agent's verbs
const recordClear = ORCH.create({ tasks, userTodos, sessionStatus, getJobs: () => jm, getGroups: () => groups, log });
const OWNER_APP = fakeApp();
registerRecordClearRoutes(OWNER_APP.app, { recordClear });
const AG = fakeApp();
const sessMe = { agentToken: 'vsst_me', backend: 'claude', backendSessionId: ME_CID, claudeSessionId: ME_CID, cwd: DIR, name: 'me' };
const sessOther = { agentToken: 'vsst_other', backend: 'claude', backendSessionId: OTHER_CID, claudeSessionId: OTHER_CID, cwd: DIR, name: 'other' };
const sessFork = { agentToken: 'vsst_fork', backend: 'claude', backendSessionId: ME_CID, claudeSessionId: ME_CID, cwd: DIR, name: 'fork of me', _forkRequested: true };
const activeSessions = new Map([['cw-me', sessMe], ['cw-other', sessOther], ['cw-fork', sessFork]]);
const sessionStatusKey = (s, id) => { const b = s && (s.backendSessionId || s.claudeSessionId); return b ? `${s.backend || 'claude'}:${b}` : `webui:${id}`; };
setupAgentRoutes({
  app: AG.app, activeSessions, tasks, sessionStatus, SessionStatusManager, userTodos, sessionStatusKey,
  serverSetting: () => undefined, scheduleCtxSync: () => {}, remoteCtxBaseFor: () => null, readUserState: () => ({}),
  getJobs: () => jm, getRecordClear: () => recordClear,
});
const asAgent = (tok) => ({ authorization: 'Bearer ' + tok });
const W = 'T-260928-work';

// ── §1 ACTIVITY ──
console.log('§1 the Task Group Activity log');
{
  const legacy = tasks.get(W).progress;
  ok(legacy.length === 2 && gateOf(legacy.every((p) => /^P-[0-9a-f]{6}$/.test(p.id))) && legacy[0].id !== legacy[1].id, 'a legacy entry with no id gets its stable P- id once at load (the backlog-id precedent)', legacy);
  // the reload below is a SECOND manager over the same store and context folder: its constructor regenerates every TASK.md on its
  // own mirror, through the same temp name (a hub builds ONE manager). The live manager's boot copy lands BEFORE it is built, and its
  // own copy lands before the planted entries — else the two copies race and the live one's marker copy can land holding older bytes
  await tasks.mirrorIdle();
  const again = new TaskGroupManager({ dataDir: DATA, onChange: () => {} });
  ok(J(again.get(W).progress.map((p) => p.id)) === J(legacy.map((p) => p.id)), '…persisted: a reload keeps the same ids');
  await again.mirrorIdle();
  // the planted entries: three by THIS agent (one with the marker only in its detail), one by another, one from the UI
  tasks.addProgress(W, { note: `filed the ${MARK} thread`, detail: `From: cfo@example.com\n${MARK} body`, session: ME });
  tasks.addProgress(W, { note: 'routine work', detail: `mentions ${MARK} in passing`, session: ME });
  tasks.addProgress(W, { note: `summary of ${MARK}`, session: OTHER });
  tasks.addProgress(W, { note: `owner note about ${MARK}`, session: null });
  tasks.addProgress(W, { note: 'an unrelated entry', session: ME });
  tasks.addProgress('T-260928-side', { note: `side group ${MARK}`, session: ME });
  const prog = tasks.get(W).progress;
  ok(gateOf(prog.every((p) => /^P-[0-9a-f]{6}$/.test(p.id))) && new Set(prog.map((p) => p.id)).size === prog.length, 'addProgress mints a unique P- id for every new entry');
  await tasks.mirrorIdle();   // lane cli-call-timeouts: TASK.md is mirrored OFF the store write (queued, bounded) — wait for the copy to land
  const md0 = fs.readFileSync(path.join(CTX, '.vibespace', 'TASK.md'), 'utf8');
  ok(verdictOf(has(md0)), 'setup: TASK.md in the context folder carries the marker before the clear');
  // a session's injection snapshot taken BEFORE the clear (what `_groupSnap` holds)
  const snapBefore = tasks.snapshotForDiff(W);
  const tc0 = await AG.call('GET', '/api/agent/task-context', { headers: asAgent('vsst_me') });
  ok(tc0.status === 200 && verdictOf(has(tc0.body.context)), 'setup: the real task-context route injects the marker before the clear', tc0.status);
  ok(!has(sessMe._groupSnap || {}), 'the injection\'s cached snapshot (`_groupSnap`) never holds activity words at all (lastProgressAt only)', sessMe._groupSnap);

  // THE OWNER clears every entry the Find box matches (the window's batch)
  const hits = prog.filter((p) => has(p.note) || has(p.detail));
  const before = { broadcasts: tasksBroadcasts, order: prog.map((p) => p.id), meta: prog.map((p) => [p.id, p.at, p.session]) };
  const r = await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: hits.map((p) => ({ kind: 'activity', groupId: W, id: p.id })) } });
  ok(r.status === 200 && gateOf(r.body.ok) && r.body.cleared === hits.length && !r.body.refused.length && !r.body.unknown.length, `the owner's batch clears all ${hits.length} entries Find matches (one request)`, r.body);
  ok(tasksBroadcasts === before.broadcasts + 1, 'ONE tasks-updated broadcast for the whole batch (one atomic save)', tasksBroadcasts - before.broadcasts);
  const after = tasks.get(W).progress;
  ok(J(after.map((p) => [p.id, p.at, p.session])) === J(before.meta), 'every entry keeps its id, its time, its author and its POSITION');
  ok(verdictOf(after.filter((p) => hits.some((h) => h.id === p.id)).every((p) => p.note === CT && !p.detail && p.clearedBy === 'owner' && Number.isFinite(p.clearedAt))), 'a cleared entry reads the ONE sentence, its detail is gone, clearedAt + clearedBy owner');
  ok(gateOf(after.find((p) => p.note === 'an unrelated entry')) && !after.find((p) => p.note === 'an unrelated entry').clearedAt, 'an entry nobody named is untouched');
  ok(!has(after), 'the Task Group\'s activity no longer carries the marker anywhere');
  const onDisk = fs.readFileSync(path.join(DATA, 'task-groups.json'), 'utf8');
  ok(!onDisk.includes(`filed the ${MARK}`) && !onDisk.includes(`summary of ${MARK}`) && verdictOf(onDisk.includes(`side group ${MARK}`)), 'data/task-groups.json on disk: the cleared entries\' words are gone (the other group\'s own entry is not this group\'s)');
  await tasks.mirrorIdle();
  const md1 = fs.readFileSync(path.join(CTX, '.vibespace', 'TASK.md'), 'utf8');
  ok(!has(md1) && verdictOf(md1.includes(CT)), 'TASK.md (the context folder\'s mirror) is regenerated through the same save: the sentence, no marker');
  ok(!has(tasks.renderTaskMd(tasks.get(W))) && !has(tasks.renderContext(W, { sessionKey: ME })), 'renderTaskMd + renderContext (the injected single-group context) carry no marker');
  const multi = tasks.renderMultiContext([W, 'T-260928-side'], { sessionKey: ME });
  ok(!multi.includes(`summary of ${MARK}`) && !multi.includes(`filed the ${MARK}`) && verdictOf(multi.includes(CT)), 'renderMultiContext (a session in two groups) shows the sentence, never the cleared words');
  const diff = tasks.diffChanges(W, snapBefore, { sessionKey: ME });
  ok(gateOf(diff) && !diff.lines.length && !has(diff), 'a diff from the PRE-clear snapshot has no lines: a clear is not news to a member agent (no "New activity"), and carries no marker', diff);
  ok(!has(tasks.snapshotForDiff(W)) && tasks.snapshotForDiff(W).lastProgressAt === snapBefore.lastProgressAt, 'the recomputed diff snapshot carries no marker and the same lastProgressAt');
  const tc1 = await AG.call('GET', '/api/agent/task-context', { headers: asAgent('vsst_me') });
  ok(tc1.status === 200 && !tc1.body.context.includes(`filed the ${MARK}`) && !tc1.body.context.includes(`summary of ${MARK}`) && verdictOf(tc1.body.context.includes(CT)), 'the real task-context route after the clear: the sentence, never the cleared words');
  ok(!has(sessMe._groupSnap || {}), '…and the session\'s `_groupSnap` it recomputed carries none');
  const pc = await AG.call('GET', '/api/agent/prompt-context', { headers: asAgent('vsst_me'), query: {} });
  ok(pc.status === 200 && !J(pc.body).includes(`filed the ${MARK}`) && !J(pc.body).includes(`summary of ${MARK}`), 'the per-turn prompt-context injection after the clear carries none of the cleared words', pc.status);
  const show = await AG.call('GET', '/api/agent/task', { headers: asAgent('vsst_me'), query: { group: W } });
  ok(show.status === 200 && !show.body.task.progress.some((p) => has(p.note)) && verdictOf(show.body.task.progress.some((p) => p.note === CT)), '`vibespace-task show` (GET /api/agent/task) reads the sentence');
  ok((await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'activity', groupId: W, id: hits[0].id } })).body.already === 1, 'a second clear of the same entry is an idempotent "already"');
  ok((await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'activity', groupId: W, id: 'P-ffffff' } })).status === 404, 'an unknown entry id is 404 not_found');
  ok((await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'activity', groupId: 'T-nope', id: hits[0].id } })).status === 404, 'an unknown Task Group is 404 not_found');
  for (const tok of ['vsst_me', 'jbt_x']) {
    const a = await OWNER_APP.call('POST', '/api/records/clear', { headers: asAgent(tok), body: { kind: 'activity', groupId: W, id: hits[0].id } });
    const b = await OWNER_APP.call('POST', '/api/records/clear-many', { headers: asAgent(tok), body: { items: [{ kind: 'activity', groupId: W, id: hits[0].id }] } });
    ok(a.status === 403 && a.body.code === 'agent_forbidden' && b.status === 403 && b.body.code === 'agent_forbidden', `the owner's routes refuse a ${tok.slice(0, 5)} token by name (403 agent_forbidden)`, [a.body, b.body]);
  }
  ok((await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: [] } })).body.code === 'bad_items' && (await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: Array.from({ length: 201 }, (_, k) => ({ kind: 'todo', id: 'ut-' + k })) } })).body.code === 'too_many', 'an empty batch is bad_items; 201 records is too_many');

  // THE AGENT'S OWN VERB
  const tick = () => new Promise((r) => setTimeout(r, 3)); // distinct milliseconds — an entry named by its time must be the only one of it
  tasks.addProgress(W, { note: `agent wrote ${MARK} again`, session: ME }); await tick();
  tasks.addProgress(W, { note: `agent wrote ${MARK} by time`, session: ME }); await tick();
  tasks.addProgress(W, { note: `the other agent wrote ${MARK}`, session: OTHER }); await tick();
  const p3 = tasks.get(W).progress.slice(-3);
  const mine = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: p3[0].id, group: W } });
  ok(mine.status === 200 && mine.body.cleared === 1 && tasks.get(W).progress.find((p) => p.id === p3[0].id).clearedBy === ME, 'an agent clears ITS OWN entry by id; clearedBy = its session key', mine.body);
  const byAt = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: String(p3[1].at), group: W } });
  ok(byAt.status === 200 && byAt.body.cleared === 1, '…and by the entry\'s time in ms', byAt.body);
  const foreign = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: p3[2].id, group: W } });
  ok(foreign.status === 403 && foreign.body.code === 'not_yours' && verdictOf(has(tasks.get(W).progress.find((p) => p.id === p3[2].id).note)), 'ANOTHER session\'s entry is refused by name (403 not_yours) and stays as it was', foreign.body);
  const fork = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_fork'), body: { ref: p3[2].id, group: W } });
  const fork2 = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_fork'), body: { ref: before.order[before.order.length - 1], group: W } });
  ok(fork.status === 409 && fork.body.code === 'pending_fork' && fork2.status === 409 && fork2.body.code === 'pending_fork', 'a FORK still borrowing its parent\'s id is refused by name (409 pending_fork) — even for an entry its parent wrote', [fork.body, fork2.body]);
  const job = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('jbt_abc'), body: { ref: p3[2].id, group: W } });
  ok(job.status === 403 && job.body.code === 'job_token', 'a job token is refused by name (403 job_token) before anything is read', job.body);
  // A CODEX FORK (verify r3 on the merged tree, reproduced): `_forkRequested` stays true for the life of a codex fork
  // (the wrapper_meta adoption never clears it), so the caller must read the fact off the live fields — master's ONE
  // predicate `liveForkPending` — or a fork that adopted its own thread long ago is refused `pending_fork` for ever
  {
    const { liveForkPending } = require(path.join(ROOT, 'src/claude-lock-capture.js'));
    const adopted = { agentToken: 'vsst_cxfork', backend: 'codex', backendSessionId: 'thr-own', claudeSessionId: null, cwd: DIR, name: 'codex fork (adopted)', _forkRequested: true, _forkSourceId: 'thr-parent', forkedFrom: ['thr-parent'] };
    const pending = { agentToken: 'vsst_cxpend', backend: 'codex', backendSessionId: 'thr-parent', claudeSessionId: null, cwd: DIR, name: 'codex fork (pending)', _forkRequested: true, _forkSourceId: 'thr-parent', forkedFrom: [] };
    ok(!liveForkPending(adopted) && verdictOf(liveForkPending(pending)), 'setup: master\'s predicate says the adopted codex fork is its own, the pending one still borrows');
    activeSessions.set('cw-cxfork', adopted); activeSessions.set('cw-cxpend', pending);
    tasks.bind(W, 'codex:thr-own'); tasks.bind(W, 'codex:thr-parent');
    tasks.addProgress(W, { note: `codex fork wrote ${MARK}`, session: 'codex:thr-own' }); await tick();
    tasks.addProgress(W, { note: `codex parent wrote ${MARK}`, session: 'codex:thr-parent' }); await tick();
    const own = tasks.get(W).progress.slice(-2)[0], parents = tasks.get(W).progress.slice(-1)[0];
    const r1 = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_cxfork'), body: { ref: own.id, group: W } });
    ok(r1.status === 200 && r1.body.cleared === 1 && tasks.get(W).progress.find((p) => p.id === own.id).note === CT, 'a codex fork that adopted its own thread clears ITS OWN entry (200) — the raw flag would have said pending_fork for ever', r1.body);
    const r2 = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_cxpend'), body: { ref: parents.id, group: W } });
    ok(r2.status === 409 && r2.body.code === 'pending_fork' && verdictOf(has(parents.note)), 'a codex fork still on its parent\'s thread is refused pending_fork (its key is its parent\'s) and the parent\'s entry stays', r2.body);
    const AR_REL = 'src/agent-routes.js', AR_SRC = fs.readFileSync(path.join(ROOT, AR_REL), 'utf8');
    const NEW_FORK = 'conversationId: addressableId(s), pendingFork: liveForkPending(s) };';
    ok(AR_SRC.split(NEW_FORK).length === 2, 'the caller reads the fork fact through the ONE predicate, once (the control swaps exactly it)');
    const PRE = MUT.load(AR_REL, AR_SRC.replace(NEW_FORK, 'conversationId: s.claudeSessionId || s.backendSessionId || null, pendingFork: !!s._forkRequested };'), 'raw-fork-flag');
    const AG2 = fakeApp();
    PRE.setupAgentRoutes({ app: AG2.app, activeSessions, tasks, sessionStatus, SessionStatusManager, userTodos, sessionStatusKey, serverSetting: () => undefined, scheduleCtxSync: () => {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, getRecordClear: () => recordClear });
    tasks.addProgress(W, { note: `codex fork wrote ${MARK} again`, session: 'codex:thr-own' }); await tick();
    const own2 = tasks.get(W).progress.slice(-1)[0];
    const c = await AG2.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_cxfork'), body: { ref: own2.id, group: W } });
    ok(c.status === 409 && c.body.code === 'pending_fork' && verdictOf(has(own2.note)), 'NEGATIVE CONTROL: the raw `_forkRequested` caller refuses the adopted codex fork\'s own entry as pending_fork', c.body);
    await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_cxfork'), body: { ref: own2.id, group: W } });
  }
  // two entries in ONE millisecond: a time names neither — refused by name, the id works
  const twin = tasks.get(W);
  const at0 = Date.now();
  tasks.addProgress(W, { note: `twin one ${MARK}`, session: ME }); tasks.addProgress(W, { note: `twin two ${MARK}`, session: ME });
  const twins = twin.progress.slice(-2); twins[0].at = at0; twins[1].at = at0;
  const amb = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: String(at0), group: W } });
  ok(amb.status === 409 && amb.body.code === 'ambiguous' && verdictOf(twins.every((p) => has(p.note))), 'two entries of ONE millisecond: the time is refused by name (409 ambiguous), nothing cleared', amb.body);
  for (const p of twins) await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: p.id, group: W } });
  ok(verdictOf(twins.every((p) => p.note === CT)), '…their ids clear each one');
  const unknown = await AG.call('POST', '/api/agent/task/progress-redact', { headers: asAgent('vsst_me'), body: { ref: 'P-000000', group: W } });
  ok(unknown.status === 404 && unknown.body.code === 'not_found', 'an unknown id is 404 not_found', unknown.body);
  const added = await AG.call('POST', '/api/agent/task-progress', { headers: asAgent('vsst_me'), body: { note: 'echo me', group: W } });
  ok(added.status === 200 && gateOf(added.body.entry) && gateOf(/^P-[0-9a-f]{6}$/.test(added.body.entry.id)) && added.body.entry.note === 'echo me', 'task-progress answers with the entry it wrote (its id is what progress-redact names)', added.body);
}

// ── the REAL CLIs against a stub server that forwards to the same route handlers ──
async function stubServer(appObj) {
  const port = await freePort();
  const srv = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (d) => { raw += d; });
    req.on('end', async () => {
      const u = new URL(req.url, 'http://x');
      const query = Object.fromEntries(u.searchParams);
      let body = {};
      try { body = raw ? JSON.parse(raw) : {}; } catch { }
      const r = await appObj.call(req.method, u.pathname, { query, body, headers: { authorization: req.headers.authorization || '' } });
      res.writeHead(r.status, { 'Content-Type': 'application/json' });
      res.end(J(r.body));
    });
  });
  await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${port}`, close: () => new Promise((r) => srv.close(r)) };
}
const runCli = (bin, args, api, tok) => new Promise((resolve) => {
  execFile(process.execPath, [path.join(ROOT, 'data/bin', bin), ...args], { env: { PATH: process.env.PATH, VIBESPACE_API: api, VIBESPACE_SESSION_TOKEN: tok }, timeout: 20000 }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, out: String(stdout), err: String(stderr) }));
});
{
  console.log('§1b the REAL vibespace-task CLI');
  const S = await stubServer(AG);
  try {
    const p = await runCli('vibespace-task', ['--group', W, 'progress', `cli wrote ${MARK}`], S.url, 'vsst_me');
    const id = (/\[(P-[0-9a-f]{6})\]/.exec(p.out) || [])[1];
    ok(p.code === 0 && !!id, '`progress` echoes the new entry\'s id ("progress recorded as [P-…]")', p.out + p.err);
    const sh = await runCli('vibespace-task', ['--group', W, 'show'], S.url, 'vsst_me');
    ok(sh.code === 0 && gateOf(sh.out.includes(`[${id}]`)) && !sh.out.includes(`[${tasks.get(W).progress.find((x) => x.session === OTHER && !x.clearedAt).id}]`), '`show` prints the id of the caller\'s OWN entries only', sh.out.slice(-600));
    const rd = await runCli('vibespace-task', ['--group', W, 'progress-redact', id], S.url, 'vsst_me');
    ok(rd.code === 0 && gateOf(/cleared/.test(rd.out)) && tasks.get(W).progress.find((x) => x.id === id).note === CT, '`progress-redact <id>` clears it and says so', rd.out + rd.err);
    const other = tasks.get(W).progress.find((x) => x.session === OTHER && !x.clearedAt);
    const rf = await runCli('vibespace-task', ['--group', W, 'progress-redact', other.id], S.url, 'vsst_me');
    ok(rf.code === 1 && verdictOf(/only what its own session wrote/.test(rf.err)), 'another session\'s entry: exit 1 with the refusal\'s sentence', rf.err);
    const help = await runCli('vibespace-task', ['--help'], S.url, 'vsst_me');
    ok(gateOf(/progress-redact <P-id>/.test(help.out)) && verdictOf(/\[cleared at the user's request\]/.test(help.out)), 'the usage names progress-redact and the sentence', help.out.slice(0, 200));
    const man = fs.readFileSync(path.join(ROOT, 'docs/agent/task-manual.md'), 'utf8');
    ok(verdictOf(/progress-redact/.test(man)), 'docs/agent/task-manual.md documents progress-redact');
  } finally { await S.close(); }
}

// ── §2 FOR-YOU ──
console.log('§2 For-you items');
{
  const LONG = `${MARK} ` + 'x'.repeat(900);
  const mineItem = userTodos.add(ME, { text: `Forward the ${MARK} thread?`, detail: LONG, origin: 'agent', options: ['Yes', 'No'] });
  const resolved = userTodos.add(ME, { text: `Old question about ${MARK}`, detail: LONG, origin: 'agent' });
  userTodos.setStatus(resolved.id, 'done');
  userTodos.resolveByReply(mineItem.id, `no — and ${MARK} is not ours`);
  const helper = userTodos.add(ME, { text: 'A helper needs permission', origin: 'agent', action: { type: 'helper-ask', requestId: 'r-1' } });
  const othersItem = userTodos.add(OTHER, { text: `the other agent asks about ${MARK}`, origin: 'agent' });
  const snap0 = userTodos.snapshot();
  const prevRes = snap0.resolved.find((i) => i.id === resolved.id);
  ok(gateOf(prevRes) && gateOf(prevRes.detailTruncated) && verdictOf(has(prevRes.detail)), 'setup: the snapshot previews the resolved item\'s detail (300 chars, with the marker)');
  const fullById = new Map([[resolved.id, LONG], [mineItem.id, LONG]]); // what a client kept whole
  const n0 = todosBroadcasts;
  const r = await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: [{ kind: 'todo', id: mineItem.id }, { kind: 'todo', id: resolved.id }] } });
  ok(r.status === 200 && r.body.cleared === 2 && todosBroadcasts === n0 + 1, 'the owner clears an open and a resolved item: one save, ONE user-todos-updated broadcast', r.body);
  const s1 = lastTodos;
  const o = [...s1.open, ...s1.resolved].find((i) => i.id === mineItem.id), rr = s1.resolved.find((i) => i.id === resolved.id);
  ok(o.text === CT && o.detail === null && o.options === null && o.reply === null && o.status === 'done' && o.resolvedBy === 'reply' && o.createdAt === mineItem.createdAt, 'the item: the sentence, no detail, no chips, no reply — its status, time and resolver kept', o);
  ok(gateOf(rr) && rr.text === CT && !rr.detailTruncated && rr.detail === null, 'the RESOLVED item\'s 300-char preview is gone with its detail', rr);
  ok(!has(s1.open.concat(s1.resolved).filter((i) => i.id !== othersItem.id)), '…every copy the broadcast carries of the cleared items is clean');
  const rd = L.restoreDetails(s1, fullById);
  ok(!has([...rd.todos.open, ...rd.todos.resolved].filter((i) => i.id !== othersItem.id)) && !rd.fullById.has(resolved.id) && !rd.fullById.has(mineItem.id), 'restoreDetails: a whole detail a client kept is NOT put back into a cleared item, and the client\'s map forgets it');
  userTodos.flush();
  const disk = fs.readFileSync(path.join(DATA, 'user-todos.json'), 'utf8');
  ok(!disk.includes(`Forward the ${MARK}`) && !disk.includes(LONG.slice(0, 40) + 'x'.repeat(10)) || !J(JSON.parse(disk).items.filter((i) => i.id === mineItem.id || i.id === resolved.id)).includes(MARK), 'data/user-todos.json on disk: the cleared items hold no marker');
  const refile = userTodos.add(ME, { text: CT, origin: 'agent' });
  ok(refile.id !== mineItem.id && !refile.existing, 'filing a text equal to the sentence never re-opens a cleared item (a cleared item is not a re-file\'s match)');
  const mine2 = userTodos.add(ME, { text: `agent item ${MARK}`, origin: 'agent' });
  const own = await AG.call('POST', '/api/agent/user-todo', { headers: asAgent('vsst_me'), body: { clear: mine2.id } });
  ok(own.status === 200 && own.body.cleared === 1 && userTodos.get(mine2.id).clearedBy === ME, 'an agent clears an item it filed itself (`{clear:id}` — vibespace-ask clear); clearedBy = its session key', own.body);
  const hlp = await AG.call('POST', '/api/agent/user-todo', { headers: asAgent('vsst_me'), body: { clear: helper.id } });
  ok(hlp.status === 403 && hlp.body.code === 'not_yours' && !userTodos.get(helper.id).clearedAt, 'a HELPER\'S PERMISSION ASK filed under its key by the server is not its own (403 not_yours)', hlp.body);
  const oth = await AG.call('POST', '/api/agent/user-todo', { headers: asAgent('vsst_me'), body: { clear: othersItem.id } });
  ok(oth.status === 403 && oth.body.code === 'not_yours', 'another session\'s item is refused by name', oth.body);
  const S = await stubServer(AG);
  try {
    const x = userTodos.add(ME, { text: `cli item ${MARK}`, origin: 'agent' });
    const c = await runCli('vibespace-ask', ['clear', x.id], S.url, 'vsst_me');
    ok(c.code === 0 && gateOf(/cleared/.test(c.out)) && userTodos.get(x.id).text === CT, 'the REAL `vibespace-ask clear <id>`', c.out + c.err);
    const h = await runCli('vibespace-ask', ['--help'], S.url, 'vsst_me');
    ok(verdictOf(/vibespace-ask clear <id>/.test(h.out)), 'its usage names the verb');
  } finally { await S.close(); }
}

// ── §3 STATUS ──
console.log('§3 session-status history');
{
  const tick = () => new Promise((r) => setTimeout(r, 3));
  sessionStatus.setByAgent(ME, { state: 'blocked', reason: `waiting on ${MARK}`, detail: `the ${MARK} mail says …` }); await tick();
  sessionStatus.setByUser(ME, { state: 'working', urgency: 'normal' }); await tick(); // an override: the notice quotes the agent's reason
  sessionStatus.setByAgent(ME, { state: 'blocked', reason: `still ${MARK}`, detail: `the ${MARK} mail again` }); await tick();
  const hist = sessionStatus.history(ME);
  const targets = hist.filter((h) => has(h.reason));
  ok(targets.length === 2 && gateOf(has(sessionStatus.get(ME))) && verdictOf(sessionStatus.pendingNotices(ME).some((n) => has(n.agent && n.agent.reason))), 'setup: two history entries, the current record and a queued override notice carry the marker');
  const hr = await AG.call('GET', '/api/session-status/history', { query: { sessionKey: `${ME},webui:cw-me` } });
  ok(hr.body.key === ME && hr.body.history.length === hist.length, 'the history route names the key its entries sit under (a clear addresses an entry by key + time)', hr.body.key);
  const n0 = statusBroadcasts;
  const r = await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: targets.map((h) => ({ kind: 'status', sessionKey: ME, id: String(h.at) })) } });
  ok(r.status === 200 && r.body.cleared === 2 && statusBroadcasts === n0 + 1, 'the owner clears both entries by (key, at): one save, ONE session-status-updated broadcast', r.body);
  // verify r5 (reproduced in chrome): the broadcast NAMES what the clear touched — ids only — because its statuses map can be
  // exactly what every client already holds (a cleared entry that is not the current status), which a client's change guard drops
  // lane task-group-fanout: + `sync` (the frame's place in the order: {removed, epoch, base, seq}) — numbers and keys, no word
  ok(gateOf(lastStatusExtra) && J(lastStatusExtra.cleared) === J([{ key: ME, ats: targets.map((h) => h.at) }]) && J(Object.keys(lastStatusExtra).sort()) === J(['cleared', 'sync']) && lastStatusExtra.sync.seq === lastStatusExtra.sync.base + 1 && !has(lastStatusExtra), 'the broadcast carries `cleared: [{key, ats}]` (ids only — no word): the entries it touched, whatever the current record did', lastStatusExtra);
  const h2 = sessionStatus.history(ME);
  ok(!has(h2) && h2.filter((h) => h.clearedAt).length === 2 && h2.length === hist.length && J(h2.map((h) => [h.state, h.at, h.setBy])) === J(hist.map((h) => [h.state, h.at, h.setBy])), 'the history keeps every entry, its state, time and setter; the words are the sentence');
  ok(!has(sessionStatus.get(ME)) && sessionStatus.get(ME).reason === CT && verdictOf(sessionStatus.get(ME).clearedAt), 'the CURRENT record (the card chips, "Now", vibespace-msg list) no longer says it');
  const rendered = SessionStatusManager.renderNotices(sessionStatus.pendingNotices(ME));
  ok(!has(rendered) && verdictOf(rendered.includes(CT)), 'the queued override notice — injected into the agent\'s next turn — quotes the sentence, never the words', rendered.slice(0, 200));
  sessionStatus.flush();
  ok(!fs.readFileSync(path.join(DATA, 'session-status.json'), 'utf8').includes(MARK), 'data/session-status.json on disk holds no marker');
  ok((await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'status', sessionKey: ME, id: '123' } })).status === 404, 'an entry at an unknown time is 404');
  // verify r1: an entry set with `--detail` and NO reason (`vibespace-status blocked --detail "…"`) — the
  // history entry was cleared, the CURRENT record kept its detail (the "Now" row's expander, GET /api/session-status)
  sessionStatus.setByAgent(ME, { state: 'blocked', detail: `only a detail: ${MARK}` }); await tick();
  const dOnly = sessionStatus.history(ME).find((h) => !h.reason && has(h.detail));
  ok(gateOf(dOnly) && gateOf(has(sessionStatus.get(ME).detail)) && !sessionStatus.get(ME).reason, 'setup: a detail-only entry; the current record repeats its detail and has no reason');
  const rd = await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'status', sessionKey: ME, id: String(dOnly.at) } });
  const cur = sessionStatus.get(ME);
  ok(rd.status === 200 && rd.body.cleared === 1 && !has(cur) && cur.detail === null && gateOf(cur.clearedAt) && cur.state === 'blocked', 'a detail-only entry: the CURRENT record\'s detail goes with it (its reason OR its detail repeats the entry — verify r1)', cur);
  // NEGATIVE CONTROL: the door with the reason-only match (the pre-fix rule) leaves the current detail
  const SS_REL = 'src/session-status.js', SS_SRC = fs.readFileSync(path.join(ROOT, SS_REL), 'utf8');
  const NEW_RULE = "if (rec && ((oldReason && rec.reason === oldReason) || (oldDetail && rec.detail === oldDetail))) applyClear(rec, { kind: 'status', by, at });";
  const OLD_RULE = "if (rec && oldReason && rec.reason === oldReason && (!oldDetail || !rec.detail || rec.detail === oldDetail)) applyClear(rec, { kind: 'status', by, at });";
  ok(SS_SRC.split(NEW_RULE).length === 2, 'the current-record match is present once (the control swaps exactly it)');
  const PRE = MUT.load(SS_REL, anchored(SS_SRC, NEW_RULE, OLD_RULE, 'reason-only-match'), 'reason-only-match');
  const preDir = path.join(DIR, 'status-pre'); fs.mkdirSync(preDir, { recursive: true });
  const pre = new PRE.SessionStatusManager({ dataDir: preDir, onChange: () => {} });
  pre.setByAgent(ME, { state: 'blocked', detail: `only a detail: ${MARK}` });
  const preAt = pre.history(ME)[0].at;
  const preOut = pre.clearHistory(ME, [preAt], { by: 'owner', at: Date.now() });
  ok(preOut.cleared.length === 1 && !has(pre.history(ME)) && verdictOf(has(pre.get(ME).detail)), 'NEGATIVE CONTROL: with the reason-only match the history entry is cleared but the CURRENT record keeps the marker — the leg above would go red', pre.get(ME));
}

// ── §3b verify r4 (time and order): a clear is ON DISK before the owner is told ──
// The For-you and status stores persist through a 500 ms debounce flushed on SIGTERM only; the door answered from memory
// and a SIGKILL / OOM inside the window brought the words back at the next boot (the route had said "cleared", the
// dialog "cannot be undone"). B-574d family (4), S-small (主开发 r12116): the clear's write is the store writer's, off the hub's
// loop, and its broadcast and its answer RIDE ITS LANDING — the leg reads the file at the broadcast instant and at the answer,
// and boots fresh managers over the bytes the answer saw (= the next boot after a SIGKILL right then).
console.log('§3b a clear is on disk before its broadcast and its answer (For-you + status, verify r4; B-574d S-small: both ride the landing)');
{
  const UT_REL = 'src/user-todos.js', UT_SRC = fs.readFileSync(path.join(ROOT, UT_REL), 'utf8');
  const SS_REL = 'src/session-status.js', SS_SRC = fs.readFileSync(path.join(ROOT, SS_REL), 'utf8');
  // the status door's broadcast names what it cleared since verify r5 (`_notify({ cleared })`) — the landing rule is the same
  const NEW_WRITE = 'if (out.cleared.length) { this._save(); for (const id of out.cleared) this._clearSeq.set(id, this._changes); this._rideClear(() => this._notify(), landed, press); }';
  const OLD_WRITE = 'if (out.cleared.length) { this._save(); this._notify(); if (landed) landed(true); }';
  const NEW_WRITE_SS = 'if (out.cleared.length) { this._save(); this._rideClear(() => this._notify([key], { cleared: [{ key, ats: out.cleared.slice() }] }), landed, press); }';   // lane task-group-fanout: + the key it touched
  const OLD_WRITE_SS = 'if (out.cleared.length) { this._save(); this._notify([key], { cleared: [{ key, ats: out.cleared.slice() }] }); if (landed) landed(true); }';
  const drive = async (UTM, SSM, tag) => {
    const dir = path.join(DATA, 'durable-' + tag), killed = path.join(DATA, 'durable-' + tag + '-killed');
    for (const d of [dir, killed]) fs.mkdirSync(d, { recursive: true });
    const read = (base) => fs.readFileSync(path.join(dir, base), 'utf8');
    const kill = (base) => fs.copyFileSync(path.join(dir, base), path.join(killed, base));   // the bytes the next boot reads after a SIGKILL at this instant
    const r = {};
    let armed = false;
    const ut = new UTM.UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => { if (armed) r.todoDiskAtBroadcast = read('user-todos.json'); } });
    const it = ut.add(ME, { text: `the ${MARK} thread`, detail: `${MARK} detail`, origin: 'agent' });
    ut.flush();   // the item is on disk, as the add's own debounce would have left it
    armed = true;
    r.todoOk = await landed(new Promise((z) => { r.todo = ut.clearItems([it.id], { by: 'owner', landed: (ok) => { r.todoDisk = read('user-todos.json'); kill('user-todos.json'); z(ok); } }); }));
    const ss = new SSM.SessionStatusManager({ dataDir: dir, onChange: () => { if (armed) r.statusDiskAtBroadcast = read('session-status.json'); } });
    armed = false;
    ss.setByAgent(ME, { state: 'blocked', reason: `waiting on ${MARK}` });
    ss.flush();
    armed = true;
    const at = ss.history(ME)[0].at;
    r.statusOk = await landed(new Promise((z) => { r.status = ss.clearHistory(ME, [at], { by: 'owner', landed: (ok) => { r.statusDisk = read('session-status.json'); kill('session-status.json'); z(ok); } }); }));
    // the next boot after a SIGKILL right at each answer: fresh managers over the bytes the answers saw, no flush in between
    const ut2 = new UTM.UserTodoManager({ dataDir: killed, onChange: () => {}, expirySweepMs: 0 });
    const ss2 = new SSM.SessionStatusManager({ dataDir: killed, onChange: () => {} });
    r.todoAfterKill = ut2.get(it.id);
    r.statusAfterKill = ss2.history(ME)[0];
    if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); }   // B-0248: the list's write is the store writer's: its producer now gives nothing
    try { ut2.stop(); } catch { }
    return r;
  };
  const real = await drive({ UserTodoManager }, { SessionStatusManager }, 'real');
  ok(real.todoOk === true && real.todo.cleared.length === 1 && real.todoDiskAtBroadcast !== undefined && !has(real.todoDiskAtBroadcast) && !has(real.todoDisk),
    'For-you: the clear\'s broadcast and its answer come once data/user-todos.json holds no marker (each read at its instant)', real.todoDisk.slice(0, 200));
  ok(gateOf(real.todoAfterKill) && real.todoAfterKill.text === CT && real.todoAfterKill.detail === null && verdictOf(real.todoAfterKill.clearedAt), 'For-you: a SIGKILL right at the answer — the next boot reads the sentence, never the words', real.todoAfterKill);
  ok(real.statusOk === true && real.status.cleared.length === 1 && real.statusDiskAtBroadcast !== undefined && !has(real.statusDiskAtBroadcast) && !has(real.statusDisk),
    'status: the clear\'s broadcast and its answer come once data/session-status.json holds no marker (each read at its instant)', real.statusDisk.slice(0, 200));
  ok(gateOf(real.statusAfterKill) && real.statusAfterKill.reason === CT && verdictOf(real.statusAfterKill.clearedAt), 'status: a SIGKILL right at the answer — the next boot reads the sentence', real.statusAfterKill);
  ok(UT_SRC.split(NEW_WRITE).length === 2 && SS_SRC.split(NEW_WRITE_SS).length === 2, 'each door rides its landing once (the control swaps exactly it)');
  // NEGATIVE CONTROL: the door with the debounced write only (the pre-r4 rule: broadcast and answer at once) — the words are on disk at both and come back
  const PRE_UT = MUT.load(UT_REL, anchored(UT_SRC, NEW_WRITE, OLD_WRITE, 'todo-clear-debounced'), 'todo-clear-debounced');
  const PRE_SS = MUT.load(SS_REL, anchored(SS_SRC, NEW_WRITE_SS, OLD_WRITE_SS, 'status-clear-debounced'), 'status-clear-debounced');
  const pre = await drive(PRE_UT, PRE_SS, 'pre');
  ok(gateOf(has(pre.todoDiskAtBroadcast)) && gateOf(has(pre.todoDisk)) && gateOf(has(pre.todoAfterKill)) && gateOf(has(pre.statusDisk)) && verdictOf(has(pre.statusAfterKill)),
    'NEGATIVE CONTROL: with the debounced write only, both files still hold the marker when the door broadcasts and answers, and a kill brings the words back — the legs above would go red', { todo: pre.todoAfterKill && pre.todoAfterKill.text, status: pre.statusAfterKill && pre.statusAfterKill.reason });
}

// ── §3c B-574d family (4), S-small (主开发 r12116): THE CLEAR NEVER HOLDS THE HUB's LOOP FOR THE DISK ──
// Through the clear's ONE door (src/server/record-clear.js clear, the owner's route's call) over the REAL store writer on a stand-in
// thread whose write of the store's file is HELD (a fact the leg places, never a clock): (A) while held the loop turns (an
// immediate started before the press fires), nothing is told — no broadcast, no answer — and memory is already cleared; released,
// the broadcast runs ONCE and then the answer comes, the file without the words at both. (B) Held past the bound — the writer's
// synchronous bound, a third of the 600 ms grace: 200 ms, the wait the old synchronous flush had —: the answer says «not on disk
// yet» (notOnDisk, the clear's words for its other stores since U4/U5), the broadcast waits for the landing and runs once there.
// (C) The same clear pressed twice while held (a second page): both answered once after the landing, the second «already», ONE
// broadcast. (D) The hub's stop while held: both answers inside the exit's flush. (R) RED: the old synchronous flush planted back
// answers BEFORE the loop turns — it held the loop's turn for the writer's bound.
console.log('§3c the clear off the loop: the writer held — the loop turns, nothing told; released — one broadcast, then the answer (For-you + status)');
{
  const SWm = require(path.join(ROOT, 'src/store-writer.js'));
  const SAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(DIR, 'stand-3c'));
  const QUIET = { log() { }, warn() { }, error() { }, info() { } };
  // the REAL writer, its thread writing through the stand-in: (A), (C), (D) over a bound no leg reaches (a third of a 30 s grace: 10 s),
  // judged on the landing alone; (B) and (R) over writers of a 600 ms grace (200 ms: the bound itself is their fact)
  const W = SWm.create({ log: QUIET, workerPath: SAND.path, durableMs: 60000, graceMs: 30000 });
  const SANDB = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(DIR, 'stand-3c-b'));
  const WB = SWm.create({ log: QUIET, workerPath: SANDB.path, durableMs: 60000, graceMs: 600 });
  const realSW = SWm.storeWriter;
  SWm.storeWriter = () => W;   // the status store asks the process's writer at each write: this one while the section runs (put back below)
  const sleep = (ms) => new Promise((z) => setTimeout(z, ms));
  const waitFor = async (pred, ms, what) => { const t0 = Date.now(); while (!pred()) { if (Date.now() - t0 > ms) throw new Error(`the harness waited ${ms} ms for ${what} — it never came`); await sleep(5); } };
  const inflight = (f) => W.stats().some((x) => x.file === f && x.inflight);
  const PLANTS = new Map();
  globalThis.__rcsPlantRead = (n) => { PLANTS.set(n, (PLANTS.get(n) || 0) + 1); };
  const PLANT = (n) => ` globalThis.__rcsPlantRead && globalThis.__rcsPlantRead(${J(n)});`;
  const redIf = (inForce, witness, cond, words, detail) => { if (inForce) return ok(cond, words, detail); console.log(`  ⊘ SKIP: ${words} — NOT JUDGED: its plant was not read in the window (${witness}; 主开发 r5135 law 1)`); return true; };
  const OWNER_C = { role: 'owner' };
  const made = [];   // every For-you store made here: its keep-alive let go at the end
  let n3c = 0;
  /** a world over the writer `Wx`: three For-you items and three status entries, each with its own words, all landed */
  const world = async (UTM, SSM, Wx) => {
    const settledX = (f) => waitFor(() => !Wx.laneHeld(f) && !Wx.stats().some((x) => x.file === f && x.inflight) && !Wx.pending(f), 10000, `the setup write of ${path.basename(f)} to land`);
    const d = path.join(DATA, '3c-' + (++n3c)); fs.mkdirSync(d, { recursive: true });
    const w = { d, told: { todo: 0, status: 0 }, F: { todo: path.join(d, 'user-todos.json'), status: path.join(d, 'session-status.json') } };
    w.ut = new UTM.UserTodoManager({ dataDir: d, expirySweepMs: 0, writer: Wx, onChange: () => { w.told.todo++; } }); made.push(w.ut);
    w.ss = new SSM.SessionStatusManager({ dataDir: d, onChange: () => { w.told.status++; } });
    w.rc = ORCH.create({ userTodos: w.ut, sessionStatus: w.ss, log: () => { } });
    w.items = [1, 2, 3].map((k) => w.ut.add(ME, { text: `item ${k} on ${MARK}`, origin: 'agent' }).id);
    for (const k of [1, 2, 3]) { w.ss.setByAgent(ME, { state: 'blocked', reason: `wait ${k} on ${MARK}` }); await sleep(3); }
    const hist = w.ss.history(ME).filter((h) => has(h.reason));
    w.ats = hist.map((h) => h.at);
    w.words = { todo: [1, 2, 3].map((k) => `item ${k} on ${MARK}`), status: hist.map((h) => h.reason) };
    await Wx.durable(w.F.todo); await Wx.durable(w.F.status);
    await settledX(w.F.todo); await settledX(w.F.status);
    return w;
  };
  const itemOf = (w, kind, k) => (kind === 'todo' ? { kind: 'todo', id: w.items[k] } : { kind: 'status', sessionKey: ME, id: String(w.ats[k]) });
  const gone = (w, kind, k) => (kind === 'todo' ? w.ut.get(w.items[k]).text === CT : w.ss.history(ME).find((h) => h.at === w.ats[k]).reason === CT);
  const onDiskStill = (w, kind, k) => fs.readFileSync(w.F[kind], 'utf8').includes(w.words[kind][k]);
  /** ONE press through the clear's door; what it was told and when: the answer, the broadcasts and the file at the answer, and whether the loop had turned */
  const press = (w, kind, k) => {
    const p = { answers: [], told0: w.told[kind], turned: false };
    setImmediate(() => { p.turned = true; });   // started BEFORE the press: it fires at the loop's next turn
    w.rc.clear(itemOf(w, kind, k), { caller: OWNER_C, answer: (r) => { p.answers.push(r); if (p.answers.length === 1) { p.turnedAtAnswer = p.turned; p.toldAtAnswer = w.told[kind] - p.told0; p.stillOnDiskAtAnswer = onDiskStill(w, kind, k); } } }).catch(() => { });
    return p;
  };
  const base = (kind) => (kind === 'todo' ? 'user-todos.json' : 'session-status.json');
  try {
    const w = await world({ UserTodoManager }, { SessionStatusManager }, W);
    for (const kind of ['todo', 'status']) {
      const B = base(kind), F = w.F[kind];
      // (A) held → the loop turns, nothing told → released → one broadcast, then the answer
      SAND.holdUntil(B);
      const a = press(w, kind, 0);
      await waitFor(() => inflight(F), 5000, `${B}: the clear's write held on the stand-in thread`);
      await sleep(10);
      const whileHeld = { answers: a.answers.length, turned: a.turned, told: w.told[kind] - a.told0, cleared: gone(w, kind, 0), stillOnDisk: onDiskStill(w, kind, 0) };
      SAND.unhold(B);
      await waitFor(() => a.answers.length === 1, 5000, `${B}: the answer after the landing`);
      await sleep(20);
      const r0 = a.answers[0] || {};
      console.log(`    (A) ${kind}: ${J({ whileHeld, answer: r0, toldAtAnswer: a.toldAtAnswer, stillOnDiskAtAnswer: a.stillOnDiskAtAnswer, told: w.told[kind] - a.told0, answers: a.answers.length })}`);
      ok(whileHeld.answers === 0 && whileHeld.turned === true && whileHeld.told === 0 && whileHeld.cleared === true && whileHeld.stillOnDisk === true,
        `(A) ${kind}: while the writer holds the clear's write the hub's LOOP TURNS, the clear is made in memory, and nothing is told yet — no broadcast, no answer`, whileHeld);
      ok(r0.ok === true && r0.cleared === 1 && r0.notOnDisk === undefined && a.toldAtAnswer === 1 && a.stillOnDiskAtAnswer === false && a.answers.length === 1 && w.told[kind] - a.told0 === 1,
        `(A) ${kind}: released — it lands; the broadcast runs ONCE and then the answer «cleared» comes ONCE, the file without the words at both`, { r0, toldAtAnswer: a.toldAtAnswer });
      // (C) the same clear twice while held (a second page): both answered once after the landing — the second «already» — and ONE broadcast
      SAND.holdUntil(B);
      const c1 = press(w, kind, 2);
      await waitFor(() => inflight(F), 5000, `${B}: the third clear's write held`);
      const c2 = press(w, kind, 2);
      await sleep(10);
      const heldTwice = { first: c1.answers.length, second: c2.answers.length, told: w.told[kind] - c1.told0 };
      SAND.unhold(B);
      await waitFor(() => c1.answers.length === 1 && c2.answers.length === 1, 5000, `${B}: both answers after the landing`);
      await sleep(20);
      console.log(`    (C) ${kind}: ${J({ heldTwice, first: c1.answers[0], second: c2.answers[0], told: w.told[kind] - c1.told0 })}`);
      ok(heldTwice.first === 0 && heldTwice.second === 0 && heldTwice.told === 0 && c1.answers.length === 1 && c2.answers.length === 1 && c1.answers[0].cleared === 1 && c2.answers[0].ok === true && c2.answers[0].cleared === 0 && c2.answers[0].already === 1 && c2.stillOnDiskAtAnswer === false && w.told[kind] - c1.told0 === 1,
        `(C) ${kind}: the same clear pressed twice while held — neither is answered before the landing (the second never says «already» over words still on disk); after it each is answered ONCE, ONE broadcast`, heldTwice);
    }
    // (B) over the 600 ms writer: its bound (200 ms) is the leg's fact
    SWm.storeWriter = () => WB;
    const wb = await world({ UserTodoManager }, { SessionStatusManager }, WB);
    const inflightB = (f) => WB.stats().some((x) => x.file === f && x.inflight);
    for (const kind of ['todo', 'status']) {
      const B = base(kind), F = wb.F[kind];
      // (B) held past the bound → «not on disk yet», the broadcast rides the later landing
      SANDB.holdUntil(B);
      const b = press(wb, kind, 1);
      await waitFor(() => inflightB(F), 5000, `${B}: the second clear's write held`);
      await waitFor(() => b.answers.length === 1, 5000, `${B}: the answer at the bound`);
      const atBound = { answer: b.answers[0], told: wb.told[kind] - b.told0, turned: b.turnedAtAnswer, stillOnDisk: onDiskStill(wb, kind, 1) };
      SANDB.unhold(B);
      await waitFor(() => wb.told[kind] - b.told0 === 1, 5000, `${B}: the broadcast at the later landing`);
      await sleep(20);
      console.log(`    (B) ${kind}: ${J({ atBound, told: wb.told[kind] - b.told0, answers: b.answers.length })}`);
      ok(gateOf(atBound.answer) && atBound.answer.ok === true && atBound.answer.notOnDisk === true && atBound.told === 0 && atBound.turned === true && atBound.stillOnDisk === true,
        `(B) ${kind}: held past the bound (the old synchronous flush's, 200 ms here) — the answer says the clear is NOT ON DISK YET (notOnDisk), no broadcast before the landing`, atBound);
      ok(wb.told[kind] - b.told0 === 1 && b.answers.length === 1 && onDiskStill(wb, kind, 1) === false, `(B) ${kind}: when it lands the broadcast runs ONCE (riding the landing), and no second answer`, { told: wb.told[kind] - b.told0, answers: b.answers.length });
    }
    SWm.storeWriter = () => W;
    // (D) the hub's stop while both writes are owed: the answers go out INSIDE the exit's flush (server.js exits in that run)
    {
      const w2 = await world({ UserTodoManager }, { SessionStatusManager }, W);
      SAND.holdUntil('user-todos.json');
      const dT = press(w2, 'todo', 0), dS = press(w2, 'status', 0);
      await waitFor(() => inflight(w2.F.todo), 5000, 'user-todos.json: the clear\'s write held at the stop');
      await sleep(10);
      const before = { todo: dT.answers.length, status: dS.answers.length };
      W.beginExit();
      SAND.unhold('user-todos.json');
      W.exitFlush();
      const inside = { todo: dT.answers.length, status: dS.answers.length, todoOk: (dT.answers[0] || {}).ok, statusOk: (dS.answers[0] || {}).ok, notOnDisk: [(dT.answers[0] || {}).notOnDisk, (dS.answers[0] || {}).notOnDisk], told: [w2.told.todo - dT.told0, w2.told.status - dS.told0], stillOnDisk: [dT.stillOnDiskAtAnswer, dS.stillOnDiskAtAnswer] };
      console.log(`    (D) ${J({ before, inside })}`);
      ok(before.todo === 0 && before.status === 0 && inside.todo === 1 && inside.status === 1 && inside.todoOk === true && inside.statusOk === true && inside.notOnDisk[0] === undefined && inside.notOnDisk[1] === undefined && inside.told[0] === 1 && inside.told[1] === 1 && inside.stillOnDisk[0] === false && inside.stillOnDisk[1] === false,
        '(D) the hub stops while the clears\' writes are owed: the exit\'s flush lands them and BOTH answers «cleared» go out INSIDE it (a .then would never run there), each after its one broadcast', inside);
    }
  } finally { SWm.storeWriter = realSW; try { W.stop(); } catch { } try { WB.stop(); } catch { } }
  // (R) RED: the old synchronous flush planted back — over a fresh writer (the one above has exited)
  {
    const SAND2 = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(DIR, 'stand-3c-red'));
    const W2 = SWm.create({ log: QUIET, workerPath: SAND2.path, durableMs: 60000, graceMs: 600 });
    SWm.storeWriter = () => W2;
    try {
      const UT_SRC = fs.readFileSync(path.join(ROOT, 'src/user-todos.js'), 'utf8'), SS_SRC = fs.readFileSync(path.join(ROOT, 'src/session-status.js'), 'utf8');
      const RUT = MUT.load('src/user-todos.js', anchored(UT_SRC, 'if (out.cleared.length) { this._save(); for (const id of out.cleared) this._clearSeq.set(id, this._changes); this._rideClear(() => this._notify(), landed, press); }', 'if (out.cleared.length) {' + PLANT('T') + ' this._save(); this.flush(); this._notify(); if (landed) landed(true); }', 'rcs-3c-todo-old-wait'), 'rcs-3c-todo-old-wait');
      const RSS = MUT.load('src/session-status.js', anchored(SS_SRC, 'if (out.cleared.length) { this._save(); this._rideClear(() => this._notify([key], { cleared: [{ key, ats: out.cleared.slice() }] }), landed, press); }', 'if (out.cleared.length) {' + PLANT('S') + ' this._save(); this.flush(); this._notify([key], { cleared: [{ key, ats: out.cleared.slice() }] }); if (landed) landed(true); }', 'rcs-3c-status-old-wait'), 'rcs-3c-status-old-wait');
      const wr = await world(RUT, RSS, W2);
      for (const [kind, tag] of [['todo', 'T'], ['status', 'S']]) {
        const B = base(kind);
        PLANTS.clear(); SAND2.clearApplied(B);
        SAND2.holdUntil(B);
        const p = press(wr, kind, 0);
        await waitFor(() => p.answers.length === 1, 5000, `the red ${kind} clear's answer`);
        const facts = { answer: p.answers[0], turnedAtAnswer: p.turnedAtAnswer, stillOnDiskAtAnswer: p.stillOnDiskAtAnswer, plantRead: PLANTS.get(tag) || 0, applied: SAND2.applied(B) };
        SAND2.unhold(B);
        await waitFor(() => !W2.stats().some((y) => y.inflight) && !W2.laneHeld(wr.F[kind]), 5000, `the red ${kind} write to finish before the next scene`);
        console.log(`    (R) ${kind}: ${J(facts)}`);
        redIf(facts.plantRead > 0 && facts.applied.includes('hold'), `the planted wait read ${facts.plantRead}×, the stand-in's hold applied ${facts.applied.filter((x) => x === 'hold').length}×`,
          facts.turnedAtAnswer === false,
          `RED CONTROL (R) ${kind}: the old synchronous flush planted back answers BEFORE the hub's loop turns while the writer holds the write — it held the loop's turn for the writer's bound (the legs above would go red)`, facts);
      }
    } finally { SWm.storeWriter = realSW; try { W2.stop(); } catch { } for (const m of made) { try { m._letGo(); } catch { } } }
  }
}

// ── §3d B-0621's follow (主开发 r12898 (2), (6)): A CLEAR THAT CHANGED NOTHING WAITS FOR NOTHING; THE WORDS OF A CLEAR NOT ON DISK ──
console.log('§3d a clear that changed nothing waits for nothing; a For-you clear not on disk — the page\'s and the CLI\'s words, then a restart');
{
  const RC_REL = 'src/server/record-clear.js', RC_SRC = fs.readFileSync(path.join(ROOT, RC_REL), 'utf8');
  const refusing = (answer) => { if (answer) answer(false); return Promise.resolve(false); };   // an unrelated stuck write: every landing asked answers false
  const said = (lines) => lines.some((l) => /not on disk yet/.test(l));
  const nothing = async (M, tag) => {
    // a For-you clear of an item already cleared, and a Task Group's clear of an entry already cleared — each store's landing refusing
    const dir = path.join(DATA, 'b0621n-' + tag); fs.mkdirSync(dir, { recursive: true });
    const ut = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {} });
    const it = ut.add(ME, { text: `the ${MARK} thread`, origin: 'agent' }); ut.clearItems([it.id], { by: 'owner' }); ut.flush();
    ut.persisted = refusing;
    const tasksStand = { clearProgress: (g, ids) => ({ cleared: [], already: ids.slice(), unknown: [], refused: [] }), persisted: refusing };
    const jobsStand = { ready: true, clearJobs: (ids) => ({ cleared: [], already: ids.slice(), unknown: [], refused: [] }), persisted: refusing };   // r12949 (a): the job branch too
    const lines = [], rc = M.create({ userTodos: ut, tasks: tasksStand, getJobs: () => jobsStand, log: (...a) => lines.push(a.join(' ')) });
    const todo = await rc.clear({ kind: 'todo', id: it.id }, { caller: { role: 'owner' } });
    const act = await rc.clear({ kind: 'activity', id: 'P-b06210', groupId: 'T-261216-b0621' }, { caller: { role: 'owner' } });
    const job = await rc.clear({ kind: 'job', id: 'jb-0000b6210' }, { caller: { role: 'owner' } });
    if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); }
    return { todo, act, job, lines };
  };
  const r = await nothing(ORCH, 'real');
  ok(r.todo.ok === true && r.todo.cleared === 0 && r.todo.already === 1 && !r.todo.notOnDisk && r.act.ok === true && r.act.cleared === 0 && r.act.already === 1 && !r.act.notOnDisk && r.job.ok === true && r.job.cleared === 0 && r.job.already === 1 && !r.job.notOnDisk && verdictOf(!said(r.lines)),
    'B-0621 follow (2) and its second follow (r12949 (a)): a For-you clear, a Task Group\'s clear and a job\'s clear that changed NOTHING (each id already cleared) wait for nothing — no «not on disk» though every store\'s landing is stuck', r);
  // the train form (主开发 r13479): the For-you half rides the list's own landing (B-574d S-small) — its press that changed nothing is
  // §3e's (by the item, each side with its red); this red plants the Task Group and the job halves
  const MARKED = MUT.load(RC_REL, anchored(RC_SRC,
    "      return r && Array.isArray(r.cleared) && r.cleared.length ? { ...r, store: 'tasks' } : r;", "      return { ...r, store: 'tasks' };", 'the Task Groups marked always').replace("      if (r.cleared.length) r.store = 'jobs';", "      r.store = 'jobs';"), 'clear-marks-unchanged');
  const red = await nothing(MARKED, 'red');
  ok(red.act.notOnDisk === true && verdictOf(red.job.notOnDisk === true && said(red.lines)),
    'RED (a store marked touched whatever was cleared): the Task Group\'s and the job\'s presses that changed nothing wait for the stuck writes and say «not on disk yet»', red);

  // (6) THE WORDS: the storage REFUSES the list's write (the real writer on a stand-in thread); the answer's mark read through the
  // page's own sayNotOnDisk (taken whole from src/lib/utils.js, its toast and t stood in) and the CLI's own notOnDiskLine — each names a
  // restart; then the hub ends before the storage answers and a new list on the same folder holds the item's words again
  const STAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')), SWm = require(path.join(ROOT, 'src/store-writer.js'));
  const dir = path.join(DATA, 'b0621-words'); fs.mkdirSync(dir, { recursive: true });
  // 主开发 r13922: this writer's grace is STATED (600 ms: its bound 200 ms, as §3e r13534 (3)'s). With the default grace (90 s, the
  // service manager's) its bound was 30 s, and the clear, its write refused at every try, answered only there — 30 of this suite's
  // 35 s, in every tier. The leg judges the words, never the bound's length
  const S = STAND.make(dir + '-stand'), W = SWm.create({ log: { log() { }, info() { }, warn() { }, error() { } }, workerPath: S.path, graceMs: 600 });
  const ut = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {}, writer: W });
  const it = ut.add(ME, { text: `the ${MARK} thread`, detail: `${MARK} detail`, origin: 'agent' });
  // the first landing is AWAITED: flush() gives up at the writer's stated 200 ms, and a loaded machine begins its thread later than that
  if (!await ut.persisted()) throw new Error('the scene\'s first write did not land');   // its words on disk
  S.failOn('user-todos.json', true);   // the storage refuses the list's writes from here
  const lines = [], rc = ORCH.create({ userTodos: ut, log: (...a) => lines.push(a.join(' ')) });
  const out = await rc.clear({ kind: 'todo', id: it.id }, { caller: { role: 'owner' } });
  const UTILS = fs.readFileSync(path.join(ROOT, 'src/lib/utils.js'), 'utf8');
  const fnNode = acorn.parse(UTILS, { ecmaVersion: 'latest', sourceType: 'module' }).body.find((n) => n.type === 'ExportNamedDeclaration' && n.declaration && n.declaration.type === 'FunctionDeclaration' && n.declaration.id.name === 'sayNotOnDisk');
  const toasts = [];
  const sayNotOnDisk = fnNode ? new Function('showToast', 't', `${UTILS.slice(fnNode.declaration.start, fnNode.declaration.end)}\nreturn sayNotOnDisk;`)((text) => toasts.push(String(text)), (s) => s) : null;
  // the bodies the two routes send (src/routes/records-clear.js and src/agent-routes.js clearAsAgent, each from the clear's answer)
  const pageBody = { ok: true, cleared: out.cleared, already: out.already, ...(out.notOnDisk ? { notOnDisk: true } : {}) };
  const cliBody = { success: true, cleared: out.cleared, already: out.already, ...(out.notOnDisk ? { notOnDisk: true } : {}) };
  const page = sayNotOnDisk ? sayNotOnDisk(JSON.parse(JSON.stringify(pageBody))) : null;
  const cli = require(path.join(ROOT, 'src/cli-call.js')).notOnDiskLine(Buffer.from(JSON.stringify(cliBody)), 'vibespace-ask');
  ut._dirty = false; ut._letGo(); W.stop();   // the hub ends before the storage answers: what it owed is gone
  const back = new UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {} });
  const again = back.get(it.id);
  try { back.stop(); } catch { }
  ok(out.ok === true && out.notOnDisk === true && page === true && /a restart before then loses it/.test(toasts[0] || '') && /a restart of the hub before then loses it/.test(cli) && gateOf(again) && has(again.text) && verdictOf(!again.clearedAt),
    'B-0621 follow (6): a For-you clear whose write the storage refuses — the page\'s own words («…a restart before then loses it») and the CLI\'s own line («…a restart of the hub before then loses it»); the hub ends before the storage answers, and a new list on the same folder holds the item\'s words again — the outcome the words covered', { out, toast: toasts[0], cli, again: again && again.text });
}

// ── §3e 主开发 r13479 (C): A FOR-YOU PRESS THAT FINDS ITS ITEMS ALREADY CLEARED, BY THE ITEM — «has landed» by the list's own landing
// order (the count each clear was made at, against the count of the copy that last landed, counted when it was TAKEN), never by two
// wall-clock times. (2) a clear made while a landing is IN FLIGHT, after that landing took its copy: the second press waits for the NEXT
// landing — RED: a copy answered by ANY landing that ends after the clear (what a time compare does). (3) the items' clear LANDED, a later
// unrelated write of the list STUCK: the second press answers at once — RED: S-small's ride for it (waits for the stranger)
console.log('§3e an already-cleared press, by the item: waits for the landing that carries its clear, never for a stranger');
{
  const STAND = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')), SWm = require(path.join(ROOT, 'src/store-writer.js'));
  const UT_REL3 = 'src/user-todos.js', UT_SRC3 = fs.readFileSync(path.join(ROOT, UT_REL3), 'utf8');
  const until3 = async (fn, ms = 8000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await new Promise((z) => setTimeout(z, 5)); } return true; };
  const world = (tag, Mod) => {
    const dir = path.join(DATA, 'r13479-' + tag); fs.mkdirSync(dir, { recursive: true });
    const S = STAND.make(dir + '-stand'), W = SWm.create({ log: { log() { }, info() { }, warn() { }, error() { } }, workerPath: S.path });
    const ut = new Mod.UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {}, writer: W });
    return { dir, S, W, ut, file: path.join(dir, 'user-todos.json') };
  };
  // (2) THE SCENE A TIME COMPARE GETS WRONG
  const inFlight = async (Mod, tag) => {
    const { S, W, ut, file } = world('inflight-' + tag, Mod);
    try {
      const a = ut.add(ME, { text: `the ${MARK} thread`, origin: 'agent' }); ut.flush();
      S.holdUntil('user-todos.json');
      ut.add(ME, { text: 'an unrelated item', origin: 'agent' });
      ut.persisted();   // the writer's next write: its copy TAKEN now (before the clear), held on the thread
      const held = await until3(() => S.applied('user-todos.json').includes('hold'));
      const landedBefore = ut._landedAt;
      let first, second;
      ut.clearItems([a.id], { by: 'owner', landed: (ok) => { first = ok; } });
      ut.clearItems([a.id], { by: 'owner', landed: (ok) => { second = ok; } });   // finds it already cleared: its clear not on disk
      // what the second press holds AT the held landing's own end (read inside its _landTo: the next landing cannot have come between)
      let atFirstLanding = 'no landing'; const land0 = ut._landTo.bind(ut);
      ut._landTo = (n) => { land0(n); if (atFirstLanding === 'no landing' && n > landedBefore) atFirstLanding = second; };
      S.unhold('user-todos.json');
      const firstLanding = await until3(() => atFirstLanding !== 'no landing');   // the held landing (its copy taken before the clear) ends
      await until3(() => second !== undefined);
      await until3(() => !W.pending(file));
      return { held, firstLanding, atFirstLanding, second, first, wordsOnDisk: fs.readFileSync(file, 'utf8').includes(MARK) };
    } finally { if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); } try { W.stop(); } catch { } }
  };
  const r2 = await inFlight({ UserTodoManager }, 'real');
  ok(r2.held && r2.firstLanding && r2.atFirstLanding === undefined && r2.second === true && r2.wordsOnDisk === false,
    '§3e (2): a clear made while a landing is in flight (its copy taken before the clear) — the press that finds it already cleared is NOT answered when that landing ends; it is answered by the next landing, the words gone from disk', r2);
  const TIMED = MUT.load(UT_REL3, anchored(UT_SRC3, '    const waiter = { need, resolve: (ok) => once(ok) };', '    const waiter = { need: 0, resolve: (ok) => once(ok) };', 'any landing answers'), 'r13479-any-landing');
  const r2x = await inFlight(TIMED, 'red');
  ok(r2x.held && r2x.firstLanding && verdictOf(r2x.atFirstLanding === true),
    '§3e (2) RED (answered by ANY landing that ends after the clear — what a wall-clock compare does): the press is told «on disk» by the landing whose copy was taken BEFORE the clear', r2x);
  // (3) THE OTHER SIDE: a stuck stranger never holds a press that changed nothing
  const stranger = async (Mod, tag) => {
    const { S, W, ut, dir } = world('stranger-' + tag, Mod);
    try {
      const a = ut.add(ME, { text: `the ${MARK} thread`, origin: 'agent' }); ut.flush();
      let first; ut.clearItems([a.id], { by: 'owner', landed: (ok) => { first = ok; } });
      const cleared = await until3(() => first !== undefined);   // the items' clear LANDED
      S.holdUntil('user-todos.json');
      ut.add(ME, { text: 'an unrelated item', origin: 'agent' }); ut.persisted();   // a later unrelated write of the list: STUCK
      const stuck = await until3(() => S.applied('user-todos.json').includes('hold'));
      let second; ut.clearItems([a.id], { by: 'owner', landed: (ok) => { second = ok; } });
      const atOnce = second;
      S.unhold('user-todos.json');
      await until3(() => second !== undefined);
      await until3(() => !W.pending(path.join(dir, 'user-todos.json')));
      return { cleared, first, stuck, atOnce, second };
    } finally { if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); } try { W.stop(); } catch { } }
  };
  const r3 = await stranger({ UserTodoManager }, 'real');
  ok(r3.cleared && r3.first === true && r3.stuck && r3.atOnce === true,
    '§3e (3): the items\' clear LANDED and a later unrelated write of the list is STUCK — the press that finds them already cleared is answered AT ONCE (r12898 (2))', r3);
  const SSMALL = MUT.load(UT_REL3, anchored(UT_SRC3, '    else if (landed && out.already.length) this._alreadyLanded(out.already, landed, press);', '    else if (landed && out.already.length) this._rideClear(null, landed);', 'S-small for every already'), 'r13479-ssmall');
  const r3x = await stranger(SSMALL, 'red');
  ok(r3x.stuck && verdictOf(r3x.atOnce === undefined),
    '§3e (3) RED (S-small\'s ride for every already-cleared press): the press that changed nothing waits for the stuck stranger', r3x);

  // ── r13534, the round's follow (batch 295) ──
  // (1) THE COUNT IS SET BEFORE THE RIDE IS ASKED: a ride whose ask THROWS (after the save) still leaves the clear's count standing —
  // a later press finds it and waits; it is never told «already» before the words are on disk. RED: the count set after the ride
  const throwingRide = async (Mod, tag) => {
    const dir = path.join(DATA, 'r13534-ride-' + tag); fs.mkdirSync(dir, { recursive: true });
    let asks = 0;   // a stand-in writer that never lands; its FIRST afterLanding ask throws (later ones wait)
    const W = { graceMs: 600, dirty() { }, pending: () => true, durable: () => new Promise(() => { }), whyNotDurable: () => null,
      afterLanding: () => { if (++asks === 1) throw Object.assign(new Error('a placed throw at the ride\'s ask'), { code: 'EPLACED' }); return new Promise(() => { }); } };
    const ut = new Mod.UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {}, writer: W });
    const a = ut.add(ME, { text: `the ${MARK} thread`, origin: 'agent' });
    let threw = null; try { ut.clearItems([a.id], { by: 'owner', landed: () => { } }); } catch (e) { threw = e.code || e.message; }
    let second; ut.clearItems([a.id], { by: 'owner', landed: (ok) => { second = ok; } });
    if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); }
    return { threw, atOnce: second };
  };
  const t1 = await throwingRide({ UserTodoManager }, 'real');
  ok(t1.threw === 'EPLACED' && t1.atOnce === undefined,
    '§3e r13534 (1): the ride\'s ask THREW after the save — the clear\'s count stands: a later press finds it and waits, never told «already» before the words are on disk', t1);
  const AFTER = MUT.load(UT_REL3, anchored(UT_SRC3,
    'if (out.cleared.length) { this._save(); for (const id of out.cleared) this._clearSeq.set(id, this._changes); this._rideClear(() => this._notify(), landed, press); }',
    'if (out.cleared.length) { this._save(); this._rideClear(() => this._notify(), landed); for (const id of out.cleared) this._clearSeq.set(id, this._changes); }', 'the count set after the ride'), 'r13534-set-after');
  const t1x = await throwingRide(AFTER, 'red');
  ok(t1x.threw === 'EPLACED' && verdictOf(t1x.atOnce === true), '§3e r13534 (1) RED (the count set after the ride): the throw leaves no count — the later press is told «already» at once, its words not on disk', t1x);
  // (2) A PRESS OF VERY MANY IDS never throws after its clear ran: the largest count is a loop, not a spread over the ids
  const many = (Mod) => { const md = path.join(DATA, 'r13534-many'); fs.mkdirSync(md, { recursive: true }); const ut = new Mod.UserTodoManager({ dataDir: md, expirySweepMs: 0, onChange: () => {} });
    const ids = new Array(1000000).fill('ut-none'); let got, threw = null;
    try { ut._alreadyLanded(ids, (ok) => { got = ok; }); } catch (e) { threw = (e && e.name) || String(e); }
    return { got, threw }; };
  const m1 = many({ UserTodoManager });
  ok(m1.threw === null && m1.got === true, '§3e r13534 (2): an already-cleared press of a million ids answers (the largest count by a loop) — nothing thrown', m1);
  const SPREAD = MUT.load(UT_REL3, anchored(UT_SRC3, "    let need = 0; for (const id of ids) { const c = this._clearSeq.get(id) || 0; if (c > need) need = c; }",
    "    const need = Math.max(0, ...ids.map((id) => this._clearSeq.get(id) || 0));", 'the spread'), 'r13534-spread');
  const m1x = many(SPREAD);
  ok(verdictOf(m1x.threw === 'RangeError'), '§3e r13534 (2) RED (the spread over the ids): a press of a million ids throws (RangeError) after its clear ran', m1x);
  // (3) M4's OWN LEG: an already-cleared press whose clear is still OWED reaches the bound — the route says the base's words: «not on disk
  // yet» (notOnDisk; the journal names the For-you list). RED: an already-cleared press answered at once, its clear owed
  const atBound = async (Mod, tag) => {
    const { S, W, ut } = (() => { const dir = path.join(DATA, 'r13534-bound-' + tag); fs.mkdirSync(dir, { recursive: true });
      const S = STAND.make(dir + '-stand'), W = SWm.create({ log: { log() { }, info() { }, warn() { }, error() { } }, workerPath: S.path, graceMs: 600 });
      return { S, W, ut: new Mod.UserTodoManager({ dataDir: dir, expirySweepMs: 0, onChange: () => {}, writer: W }) }; })();
    try {
      const a = ut.add(ME, { text: `the ${MARK} thread`, origin: 'agent' });
      if (!await ut.persisted()) throw new Error('the scene\'s first write did not land');   // awaited, never flush(): that one gives up at the stated 200 ms (as the words' scene above)
      S.holdUntil('user-todos.json');
      let first; ut.clearItems([a.id], { by: 'owner', landed: (ok) => { first = ok; } });   // its clear OWED: the write held
      const lines = [], rc = ORCH.create({ userTodos: ut, log: (...x) => lines.push(x.join(' ')) });
      const out = await rc.clear({ kind: 'todo', id: a.id }, { caller: { role: 'owner' } });   // finds it already cleared; the bound passes
      S.unhold('user-todos.json');
      await until3(() => !W.pending(path.join(path.dirname(ut._file), 'user-todos.json')));
      return { ok: out.ok, already: out.already, notOnDisk: out.notOnDisk === true, said: lines.some((l) => /not on disk yet/.test(l)) };
    } finally { if (typeof ut._letGo === 'function') { ut._dirty = false; ut._letGo(); } try { W.stop(); } catch { } }
  };
  const b1 = await atBound({ UserTodoManager }, 'real');
  ok(b1.already === 1 && b1.notOnDisk === true && b1.said === true,
    '§3e r13534 (3), M4: an already-cleared press whose clear is still owed reaches the ride\'s bound — the clear says the base\'s words «not on disk yet» (notOnDisk; the journal names the list)', b1);
  const NOW = MUT.load(UT_REL3, anchored(UT_SRC3, '    if (need <= this._landedAt) { this._answerClear(landed, true); return; }', '    if (true) { this._answerClear(landed, true); return; }', 'answered at once'), 'r13534-at-once');
  const b1x = await atBound(NOW, 'red');
  ok(verdictOf(b1x.notOnDisk === false), '§3e r13534 (3) RED (every already-cleared press answered at once): «cleared» is said while its clear is still owed', b1x);
  // (4) AN ANSWER THAT THROWS on the already-cleared road is SAID ONCE (the ride's own words, never swallowed). RED: a copy that swallows it
  const thrower = async (Mod) => {
    const said = [], w0 = console.warn; console.warn = (...x) => { said.push(x.join(' ')); };
    const listOf = () => { const td = path.join(DATA, 'r13534-throw-' + Math.random().toString(36).slice(2, 8)); fs.mkdirSync(td, { recursive: true }); return new Mod.UserTodoManager({ dataDir: td, expirySweepMs: 0, onChange: () => {} }); };
    try {
      const MSG_WORDS = 'the words of a caller at ' + ['', 'srv', 'a-folder', 'file'].join('/');   // what a message may carry: never said
      const coded = () => { throw Object.assign(new Error(MSG_WORDS), { code: 'ECALLER' }); };
      const bare = () => { throw new TypeError(MSG_WORDS); };
      const u1 = listOf(); u1._alreadyLanded(['ut-none'], coded); u1._alreadyLanded(['ut-none'], coded);   // twice on one list: said once
      const u2 = listOf(); u2._alreadyLanded(['ut-none'], bare);                                           // no code: its NAME
      const mine = said.filter((l) => /an answer waiting on the For-you list's clear threw/.test(l));
      return { coded: mine.filter((l) => /threw \(ECALLER\)/.test(l)).length, named: mine.filter((l) => /threw \(TypeError\)/.test(l)).length,
        message: mine.some((l) => l.includes('a-folder')), lines: mine.length };
    } finally { console.warn = w0; }
  };
  const a4 = await thrower({ UserTodoManager });
  ok(a4.coded === 1 && a4.named === 1 && a4.message === false && a4.lines === 2,
    '§3e r13534 (4), r13540: an answer that throws on the already-cleared road is SAID once a list, by its CODE (ECALLER), else its NAME (TypeError) — never its message', a4);
  const SWALLOW = MUT.load(UT_REL3, anchored(UT_SRC3, '      if (this._answerThrewSaid) return; this._answerThrewSaid = true;\n', '      return;\n', 'the throw swallowed'), 'r13534-swallow');
  const a4x = await thrower(SWALLOW);
  ok(verdictOf(a4x.lines === 0), '§3e r13534 (4) RED (the throw swallowed): nothing says the caller got no answer', a4x);
  const BYMSG = MUT.load(UT_REL3, anchored(UT_SRC3, '${String((e && e.code) || (e && e.name) || typeof e)}', '${(e && (e.message || e.code)) || e}', 'the message said'), 'r13540-message');
  const a4m = await thrower(BYMSG);
  ok(verdictOf(a4m.message === true), '§3e r13540 RED (the error named by its message): a path and a person\'s words reach the journal', a4m);
}

// ── §3f B-574d (lane lg-store-writes, 主开发 r15056): THE MEMORY OF DELIVERED HAND-OVERS IS WAITED FOR TOO — its write is handed to the store
// writer (its thread), and it holds a copy of held words for a day: a clear that rewrote a record of it answers once THAT file is on disk.
// (1) the write held by the storage: no answer, the words still in the file; released — «cleared», the words gone. (2) refused: the answer says
// «not on disk yet» and the journal names the file; cleared AGAIN while that write is owed it says so again, once it landed it does not.
// (3) a clear that reached no record waits for nothing. (4) the file itself UNREAD: the clear reaches its records at the lift — «not on disk
// yet» meanwhile, the words gone after it. RED: the orchestrator without the memory (what set one first built): «cleared» while the words
// stand in the file; one that waits for a first clear alone; a memory whose hold is not asked
console.log('§3f a clear waits for the memory of delivered hand-overs too: held, then landed; refused — said; nothing of it touched — no wait');
{
  const SHM = require(path.join(ROOT, 'src/server/stash-handover.js')), SWm = require(path.join(ROOT, 'src/store-writer.js'));
  const SF = require(path.join(ROOT, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(DATA, 'stand-3f')), MEMF = SHM.DELIVERED_FILE;
  const until3f = async (fn, ms = 8000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await new Promise((z) => setTimeout(z, 5)); } return true; };
  const world = (tag, handover = true, { O = ORCH, S = SHM, unread = false } = {}) => {
    const dir = path.join(DATA, 'handover-wait-' + tag); fs.mkdirSync(dir, { recursive: true });
    const W = SWm.create({ log: { log() { }, info() { }, warn() { }, error() { } }, workerPath: SF.path, graceMs: 600 });
    fs.writeFileSync(path.join(dir, MEMF), J({ 'ho-wait-0001': { cid: ME_CID, at: Date.now() - 1000, text: `a frame with the ${MARK} sheet (hand-over ho-wait-0001)`, msg: [{ source: 'agent', kind: 'peer', fromName: 'me', text: `the ${MARK} sheet`, ts: Date.now() - 5000, sid: 's-wait-1' }], jobs: [] } }));
    const rd = fs.readFileSync, file3f = path.join(dir, MEMF); if (unread) fs.readFileSync = function (f, ...a) { if (String(f) === file3f) throw Object.assign(new Error('a placed EIO at the read'), { code: 'EIO' }); return rd.call(this, f, ...a); };   // PLACED: the start cannot read the memory
    let view = null; try { view = S.create({ activeSessions: new Map(), getDeliver: () => null, getJobs: () => null, renderMsgStash: () => ({ text: '', shown: [], rest: [] }), renderNotifStash: () => '', log: { log() { }, warn() { } }, dataDir: dir, writer: W }); } finally { fs.readFileSync = rd; }
    const lines = [], groups = { clearMessages: async ({ ids }) => { const mine = ids.filter((id) => id !== 'gone'); if (mine.includes('m-kept')) view.redactDelivered((e) => (e && has(e.text) ? { text: CT } : null), {}); return { ok: true, cleared: mine, already: ids.filter((id) => id === 'gone'), unknown: [], refused: [] }; } };
    const rc = O.create({ getGroups: () => groups, ...(handover ? { getHandover: () => view } : {}), log: (...a) => lines.push(a.join(' ')) });
    const press = (id) => { const p = { out: null }; p.done = rc.clear({ kind: 'group-message', id, groupId: 'g-wait' }, { caller: { role: 'owner' } }).then((x) => { p.out = x; }); return p; };
    return { dir, W, lines, press, view, words: () => has(fs.readFileSync(path.join(dir, MEMF), 'utf8')) };
  };
  const turns = async () => { for (let i = 0; i < 30; i++) await new Promise((z) => setTimeout(z, 1)); };
  const held = async (handover) => {
    const w = world('held-' + handover, handover);
    try {
      SF.clearApplied(MEMF); SF.holdUntil(MEMF);
      const p = w.press('m-kept'); const inForce = await until3f(() => SF.applied(MEMF).includes('hold')); await turns();
      const at = { inForce, answered: !!p.out, words: w.words() };
      SF.unhold(MEMF); await p.done; await until3f(() => !w.words());
      return { ...at, ok: p.out.ok === true && p.out.cleared === 1 && !p.out.notOnDisk, wordsAfter: w.words() };
    } finally { SF.unhold(MEMF); w.W.stop(); }
  };
  const h = await held(true);
  ok(gateOf(h.inForce) && !h.answered && gateOf(h.words) && h.ok && verdictOf(!h.wordsAfter), '§3f (1) the memory\'s write held by its storage: the clear has not answered and the words still stand in its file; released — «cleared», and they are gone', h);
  const hx = await held(false);
  ok(gateOf(hx.inForce) && verdictOf(hx.answered && hx.words), '§3f RED (the orchestrator without the memory): «cleared» is answered while the words still stand in that file', hx);
  const again3f = async (O, tag) => {
    const w = world(tag, true, { O });
    try {
      SF.failOn(MEMF, true);
      const p = w.press('m-kept'); await p.done;
      const q = w.press('gone'); await q.done;   // «or clear it again»: the same item, already cleared, its write still owed
      const o = { first: p.out, lines: w.lines, words: w.words(), again: q.out };
      SF.failOn(MEMF, false); w.W.flushSync(); const l = w.press('gone'); await l.done; return { ...o, landed: l.out, wordsAfter: w.words() };
    } finally { SF.failOn(MEMF, false); w.W.stop(); }
  };
  {
    const a = await again3f(ORCH, 'refused');
    ok(a.first.ok === true && a.first.cleared === 1 && a.first.notOnDisk === true && gateOf(a.words) && verdictOf(a.lines.some((l) => /cleared in memory, the memory of delivered hand-overs not on disk yet/.test(l))), '§3f (2) its write refused: cleared in memory, the answer says «not on disk yet» and the journal names the file', a);
    ok(a.again.ok === true && a.again.already === 1 && a.again.notOnDisk === true && a.landed.already === 1 && verdictOf(!a.landed.notOnDisk && !a.wordsAfter), '§3f (2) cleared AGAIN while that write is owed: «not on disk yet» again; once it landed, no more', a);
    const FIRST = MUT.load('src/server/record-clear.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/record-clear.js'), 'utf8'), "if ((r.cleared.length || r.already.length) && (kind === 'job'", "if (r.cleared.length && (kind === 'job'", 'a first clear alone waits'), '3f-first-clear-alone');
    const ax = await again3f(FIRST, 'refused-red');
    ok(ax.again.already === 1 && verdictOf(!ax.again.notOnDisk && ax.words), '§3f RED (only a first clear waits for the memory): cleared again, the answer is clean while the words still stand in the file', ax);
  }
  {   // (4) the memory's file UNREAD at the start: nothing is written over it, the clear reaches it at the lift
    const unread = async (S, tag) => {
      const w = world(tag, true, { S, unread: true });
      try {
        const p = w.press('m-kept'); await p.done; const at = { out: p.out, words: w.words() };
        await w.view.memoryReadAgain(); const gone = await until3f(() => !w.words()); const q = w.press('gone'); await q.done;
        return { ...at, gone, after: q.out };
      } finally { w.W.stop(); }
    };
    const u = await unread(SHM, 'unread');
    ok(u.out.ok === true && u.out.cleared === 1 && u.out.notOnDisk === true && gateOf(u.words) && gateOf(u.gone) && verdictOf(!u.after.notOnDisk), '§3f (4) the memory\'s file unread: the clear says «not on disk yet» while the words stand there; at the lift they are gone, and a press says so', u);
    const BLIND = MUT.load('src/server/stash-handover.js', anchored(fs.readFileSync(path.join(ROOT, 'src/server/stash-handover.js'), 'utf8'), '(file && clearsHeld.length && memHeld() ? (answer) => answer(false) : ', '(', 'the hold not asked'), '3f-hold-not-asked');
    const ux = await unread(BLIND, 'unread-red');
    ok(ux.out.ok === true && verdictOf(!ux.out.notOnDisk && ux.words), '§3f RED (the hold not asked): «cleared», clean, while the words still stand in a file nobody could read', ux);
  }
  {
    const w = world('untouched');
    try { SF.failOn(MEMF, true); const p = w.press('m-other'); await p.done; ok(p.out.ok === true && p.out.cleared === 1 && verdictOf(!p.out.notOnDisk), '§3f (3) a clear that reached no record of the memory does not wait for its file', p.out); }
    finally { SF.failOn(MEMF, false); w.W.stop(); }
  }
}

// ── §4 JOBS ──
console.log('§4 Background Work');
{
  ok(gateOf(jm.ready) && gateOf(jm.jobs.has(PARENT)) && gateOf(jm.jobs.has(CHILD)) && verdictOf(jm.archivedById(ARCHIVED)), 'setup: the engine loaded a cron family (parent + run) and an ARCHIVED run');
  jm.announce(jm.jobs.get(PARENT), `the ${MARK} digest found 3 mails`);
  ok(verdictOf(jm.events.some((e) => has(e))), 'setup: the viewers\' event ring holds the marker (an announce)');
  // verify r1: the `--notify` cron's own path — _notifyOwner(job, {what: a.text || job.name}) — holds the
  // action's OWN words as the notification's text (no `announced:` prefix); the §1 task-context call
  // drained the seeded stash, so this entry is planted here, through the engine
  jm._notifyOwner(jm.jobs.get(PARENT), { what: jm.jobs.get(PARENT).action.text }); await new Promise((r) => setTimeout(r, 30));
  ok(verdictOf([...(jm.pendingNotifs.get(ME_CID) || [])].some((n) => n.jobId === PARENT && !String(n.text).startsWith('announced:') && has(n.text))), 'setup: a held notification whose text is the notify action\'s own words', jm.pendingNotifs.get(ME_CID));
  // a For-you item the jobs producer filed (the job's name in its words and its label)
  jm._forYou(jm.jobs.get(CHILD), jobModel.forYouCopy(jm.jobs.get(CHILD), 'ask'));   // the engine's ONE door (lane job-notify-user r6: `jm.d.notifyUser` is the STRAY door — it files the stray copy, never the shape)
  const jobItem = [...userTodos.snapshot().open].find((i) => i.jobId === CHILD);
  ok(gateOf(jobItem) && gateOf(has(jobItem.sessionName)) && jobItem.origin === 'jobs', 'setup: a Background Work For-you item names the job (text + label)');
  const viewer = { isUser: false, conversationId: ME_CID, sessionId: 'cw-me', groups: new Set(['T-260928-work']) };
  ok(verdictOf(has(jm.digestFor(viewer, 0))) || verdictOf(has(jm.updatesFor(viewer, 0))), 'setup: the digest / updates injected to a viewer carry the marker');
  // ARCHIVE FIRST: a failed archive write changes nothing anywhere
  const real = jm._writeArchive.bind(jm);
  jm._writeArchive = () => ({ ok: false, error: 'EROFS (planted)' });
  const failed = await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'job', id: PARENT } });
  ok(failed.status === 500 && failed.body.code === 'failed' && gateOf(has(jm.jobs.get(PARENT).name)) && verdictOf(has(jm.archivedById(ARCHIVED))), 'ARCHIVE FIRST: when the archive write fails the clear is refused (500 failed) and NOTHING changed — registry, archive, ring', failed.body);
  jm._writeArchive = real;
  const n0 = jobsBroadcasts.length;
  const r = await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'job', id: PARENT } });
  ok(r.status === 200 && r.body.cleared >= 3, `the owner clears the cron job: the parent, its run in the registry, its run in the ARCHIVE and the job's For-you item (${r.body.cleared})`, r.body);
  const bc = jobsBroadcasts.slice(n0).filter((m) => m.type === 'jobs-updated' && Array.isArray(m.cleared));
  ok(bc.length === 1 && J(bc[0].cleared.slice().sort()) === J([PARENT, CHILD, ARCHIVED].sort()), 'ONE jobs-updated broadcast naming every cleared record', bc.map((m) => m.cleared));
  const P = jm.jobs.get(PARENT), C = jm.jobs.get(CHILD), A = jm.archivedById(ARCHIVED);
  ok(P.name === CT && P.context === null && P.note === null && P.progress === null && P.action.text === CT && P.lastNotify.reason === null && P.notifyLog[0].reason === null && J(P.cmd) === J({ argv: ['sh', '-c', 'true'], cwd: DIR }) && P.clearedBy === 'owner', 'the parent: name/note/context/progress/notify text/delivery reasons cleared; the COMMAND kept');
  ok(C.name === CT && C.runs[0].lastLine === null && C.cronParent === PARENT && A.name === CT && A.runs[0].lastLine === null && A.archivedWhy === 'done', 'its runs — live and archived — lose their names and last log lines, keep the rest');
  ok(!jm.events.some((e) => e.jobId === PARENT && has(e)) && !has(jm.updatesFor(viewer, 0)) && !has(jm.digestFor(viewer, 0)), 'the viewers\' event ring, the updates block and the digest injected to agents carry no marker');
  ok(!has([...jm.pendingNotifs.values()]), 'the conversation\'s held notification stash (drained into its next turn) carries no marker');
  const held = [...jm.pendingNotifs.values()].flat().filter((n) => n.jobId === PARENT);
  ok(held.length === 2 && verdictOf(held.every((n) => n.text === CT && n.jobName === CT)), 'EVERY held notification of the cleared job reads the sentence — the announce AND the notify action\'s own words (verify r1: only the announced prefix was rewritten before)', held);
  const stashText = jobModel.renderNotifStash([...jm.pendingNotifs.get(ME_CID)]);
  ok(!has(stashText) && verdictOf(stashText.includes(CT)), 'the block the owner conversation is injected with on its next turn (renderNotifStash) carries no marker', stashText);
  await landed(jm.spillsSettled());   // 主开发 r9287 (B-574d unit 1 (f)): the clear's rewrite of the history goes through the store writer, off the loop — its landing waited for
  const spill = fs.readFileSync(SPILL, 'utf8');
  ok(!has(spill) && gateOf(spill.includes(`${PARENT} ${CT}`)) && verdictOf(spill.includes(`${FOREIGN} someone else's job: done`)), 'the drained-notification spill file: the job\'s lines keep time + id and lose their words; another job\'s line untouched', spill);
  const snap = await (async () => { const g = fakeApp(); jobsWiring.create; return jm.snapshot(C, { tail: 5, logRead: await jm.logTailOf(C, { tail: 5 }) }); })();   // 主开发 r11096 MUST B: the tail read off the loop first, as the routes do
  ok(snap.logTail === '' && snap.name === CT && gateOf(snap.clearedAt) && !has(snap), 'a cleared job\'s snapshot serves NO log tail (the run\'s log file keeps the process\'s own output, like a transcript)', snap.logTail);
  ok(snap.logWithheld === true, 'verify r2: …and SAYS it withheld it (`logWithheld`) — an empty tail read as "(no log)", as if the run printed nothing', snap);
  {
    // the REAL `vibespace-job` CLI prints the withheld log as withheld (a stub server answering with the engine's own snapshot)
    const port = await freePort();
    const srv = http.createServer(async (req, res) => {
      const u = new URL(req.url, 'http://x');
      const m = /^\/api\/agent\/jobs\/([^/]+)$/.exec(u.pathname);
      const j = m && (jm.jobs.get(decodeURIComponent(m[1])) || jm.archivedById(decodeURIComponent(m[1])));
      const tail = Number(u.searchParams.get('tail')) || 0;
      const lt = j && tail ? await jm.logTailOf(j, { tail }) : null;   // 主开发 r11030 (1): the tail read off the loop BEFORE the snapshot, as the routes do
      res.writeHead(j ? 200 : 404, { 'Content-Type': 'application/json' });
      res.end(J(j ? { job: jm.snapshot(j, { tail, logRead: lt }) } : { error: 'no such job' }));
    });
    await new Promise((r) => srv.listen(port, '127.0.0.1', r));
    const url = `http://127.0.0.1:${port}`;
    const logs = await runCli('vibespace-job', ['logs', CHILD], url, 'vsst_me');
    ok(logs.code === 0 && gateOf(/log withheld — this job's content was cleared/.test(logs.out)) && !/\(no log\)/.test(logs.out) && !has(logs.out), '`vibespace-job logs` on a cleared job: "(log withheld — this job\'s content was cleared …)", never "(no log)", no marker', logs.out + logs.err);
    const poll = await runCli('vibespace-job', ['poll', CHILD], url, 'vsst_me');
    ok(poll.code === 0 && gateOf(/log tail: \(withheld/.test(poll.out)) && !has(poll.out), '`vibespace-job poll` says the tail is withheld too', poll.out + poll.err);
    // a run that STARTED after the clear is new output: served (a cron cleared once keeps its later logs)
    const C2 = jm.jobs.get(CHILD);
    const later = C2.clearedAt + 5;
    const dir2 = path.join(DATA, 'job-logs', CHILD, String(later));
    fs.mkdirSync(dir2, { recursive: true });
    fs.writeFileSync(path.join(dir2, 'current.log'), 'a later run: fresh output\n');
    C2.runs.push({ startedAt: later, trigger: 'cron', log: path.join(dir2, 'current.log'), endedAt: later + 10, exit: 0, cause: 'exit', lastLine: 'fresh output' });
    const snap2 = jm.snapshot(C2, { tail: 5, logRead: await jm.logTailOf(C2, { tail: 5 }) });   // r11030 (1): read off the loop first
    ok(gateOf(/fresh output/.test(snap2.logTail)) && !snap2.logWithheld && !has(snap2), 'a run that started AFTER the clear serves its own log (new words, not the cleared ones)', snap2);
    const logs2 = await runCli('vibespace-job', ['logs', CHILD], url, 'vsst_me');
    ok(logs2.code === 0 && gateOf(/fresh output/.test(logs2.out)) && !/withheld/.test(logs2.out), '…and `vibespace-job logs` prints it', logs2.out + logs2.err);
    // NEGATIVE CONTROL: the pre-fix snapshot rule (any clearedAt ⇒ an empty tail, no flag) — driven on a
    // bare instance of the patched class over the same records: withheld unsaid, and the later run's log hidden
    const JB_REL2 = 'src/jobs.js', JB_SRC2 = fs.readFileSync(path.join(ROOT, JB_REL2), 'utf8');
    const NEW_SNAP = "if (tail && run && coveredByClear(job, run)) { out.logTail = ''; out.logWithheld = true; }";   // r11226: the latest clear, the one rule
    ok(JB_SRC2.split(NEW_SNAP).length === 2, 'the snapshot\'s withheld rule is present once (the control swaps exactly it)');
    const PRE2 = MUT.load(JB_REL2, JB_SRC2.replace(NEW_SNAP, "if (tail && run && job.clearedAt) out.logTail = '';"), 'withheld-unsaid-and-forever');
    const bare2 = bareManager(PRE2, { d: { dataDir: DATA, broadcast() {}, log() {} }, logsDir: path.join(DATA, 'job-logs') });
    const preNew = bare2.snapshot(C2, { tail: 5, logRead: await bare2.logTailOf(C2, { tail: 5 }) }); // the later run is the job's last run here
    const laterRun = C2.runs.pop();
    const preOld = bare2.snapshot(C2, { tail: 5, logRead: await bare2.logTailOf(C2, { tail: 5 }) }); // …and here the run the clear covered is
    C2.runs.push(laterRun);
    ok(preOld.logTail === '' && !preOld.logWithheld && preNew.logTail === '' && !preNew.logWithheld, 'NEGATIVE CONTROL: the pre-fix rule serves an unexplained empty tail and hides the later run\'s log too — the two legs above would go red', { preOld: preOld.logWithheld, preNew: preNew.logTail });
    C2.runs.pop();
    await new Promise((r) => srv.close(r));
  }
  const arc = jm.snapshotArchived(A);
  const liveKeys = Object.keys(jm.snapshot(C)).sort().join(','), arcKeys = Object.keys(arc).filter((k) => !['archived', 'archivedAt', 'archivedWhy'].includes(k)).sort().join(',');
  ok(liveKeys === arcKeys && 'clearedAt' in arc && 'clearedBy' in arc, 'the live and archived snapshots carry the same keys (clearedAt/clearedBy included — test-jobs-triage parity)');
  const cleaned = userTodos.get(jobItem.id);
  ok(cleaned.text === CT && cleaned.sessionName === null && cleaned.jobId === CHILD && cleaned.clearedBy === 'owner', 'THE CASCADE: the job\'s For-you item is cleared too — its words and the job name in its label', cleaned);
  jm._save(); try { require(path.join(ROOT, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }   // lane lg-store-writes U4: the store's bytes are the writer's — landed before the file is read
  ok(!fs.readFileSync(path.join(DATA, 'jobs.json'), 'utf8').includes(MARK) && !fs.readFileSync(path.join(DATA, 'jobs-archive.json'), 'utf8').includes(MARK) && !fs.readFileSync(path.join(DATA, 'job-notifications.json'), 'utf8').includes(MARK), 'data/jobs.json, data/jobs-archive.json and data/job-notifications.json on disk hold no marker');
  const agentJob = await recordClear.clear({ kind: 'job', id: FOREIGN }, { caller: { role: 'agent', keys: [ME], conversationId: ME_CID, by: ME } });
  ok(!agentJob.ok && agentJob.code === 'not_yours', 'through the ONE entry point an agent may not clear another conversation\'s job', agentJob);
  // NEGATIVE CONTROL (verify r1): the door that rewrites only an `announced:` stash text (the pre-fix rule)
  // leaves a `--notify` reminder's words in the stash — driven on a bare instance of the patched class
  const JB_REL = 'src/jobs.js', JB_SRC = fs.readFileSync(path.join(ROOT, JB_REL), 'utf8');
  const NEW_STASH = "        n.jobName = CLEARED_TEXT;\n        n.text = CLEARED_TEXT;\n";
  const OLD_STASH = "        n.jobName = CLEARED_TEXT;\n        if (typeof n.text === 'string' && n.text.startsWith('announced:')) n.text = 'announced: ' + CLEARED_TEXT;\n";
  ok(JB_SRC.split(NEW_STASH).length === 2, 'the stash rewrite is present once (the control swaps exactly it)');
  const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_STASH, OLD_STASH), 'announced-only-stash');
  const bare = (Mod) => {
    const jmx = bareManager(Mod);
    Object.assign(jmx, { d: { broadcast() {}, log() {} }, readOnly: false, jobs: new Map(), events: [], pendingNotifs: new Map(), archive: [], _dirty: false });
    jmx._loadArchive = () => []; jmx._writeArchive = () => ({ ok: true }); jmx._rewriteSpills = () => {}; jmx._save = () => {};
    jmx.jobs.set('jb-0000dd01', jobRec('jb-0000dd01', { name: `reminder ${MARK}`, action: { type: 'notify', text: `check the ${MARK} thread` } }));
    jmx.pendingNotifs.set(ME_CID, [{ jobId: 'jb-0000dd01', jobName: `reminder ${MARK}`, text: `check the ${MARK} thread`, ts: JT, urgency: 'low', held: { kind: 'not-reachable' } }]);
    const out = jmx.clearJobs(['jb-0000dd01'], { by: 'owner', at: Date.now() });
    return { out, stash: jmx.pendingNotifs.get(ME_CID) };
  };
  const realBare = bare(require(path.join(ROOT, JB_REL)));
  { // the bare maker's law (stated once above): it carries every field the constructor gives — the unread marks clearJobs reads among them
    const RM = require(path.join(ROOT, JB_REL)), fresh = new RM.JobManager({ dataDir: DATA, broadcast() { }, log() { } }), b = bareManager(RM), proto = Object.create(RM.JobManager.prototype);
    const own = Object.keys(fresh);
    ok(own.length > 20 && gateOf(own.every((k) => Object.prototype.hasOwnProperty.call(b, k))) && gateOf(b._unread) && b._unread.archive === null, `the bare manager carries every field the constructor gives (${own.length}) — the unread marks clearJobs reads among them`);
    ok(!Object.prototype.hasOwnProperty.call(proto, '_unread'), 'CONTROL (the manager made from the prototype alone, the train\'s red): it has no unread marks — clearJobs threw on them');
  }
  { // B-20b6: the REAL clearJobs with its archive HELD, through the REAL seam — the flag reaches the clear's answer (the dialog says it)
    const RM = require(path.join(ROOT, JB_REL)), b = bareManager(RM);
    Object.assign(b, { d: { broadcast() {}, log() {} }, readOnly: false, ready: true, jobs: new Map(), events: [], pendingNotifs: new Map(), archive: [], _dirty: false });
    b._loadArchive = () => []; b._writeArchive = () => ({ ok: true }); b._rewriteSpills = () => {}; b._save = () => {};
    b._unread.archive = { code: 'EACCES', why: 'the read failed', at: Date.now() };
    b.jobs.set('jb-0000dd02', jobRec('jb-0000dd02', { name: 'nightly report' }));
    const seam = ORCH.create({ getJobs: () => b, log: () => {} });
    const r = await seam.clear({ kind: 'job', id: 'jb-0000dd02' }, { caller: { role: 'owner' } });
    ok(gateOf(r.ok) && r.cleared === 1 && r.archiveUnread === true, 'B-20b6: the REAL clearJobs with its archive held answers through the REAL seam that archived records were not reached (archiveUnread) — the key the dialog reads', r);
  }
  ok(realBare.out.cleared.length === 1 && realBare.stash[0].text === CT, 'the same bare drive on the REAL module: the notify reminder\'s held text is the sentence (the control\'s baseline)', realBare.stash);
  const preBare = bare(PRE);
  ok(preBare.out.cleared.length === 1 && gateOf(has(preBare.stash[0].text)) && preBare.stash[0].jobName === CT, 'NEGATIVE CONTROL: with the announced-only rewrite the held notification keeps the marker (the name went, the words stayed) — the stash leg above would go red', preBare.stash);
}

// ── §4b verify r3 (the reader-census round): six derived copies the walk found still holding words ──
console.log('§4b Background Work — verify r3: the ask panel, a covered run\'s finalize, the spill\'s continuation lines, a second clear, an in-flight stash, the ladder\'s stash');
{
  const JB_REL = 'src/jobs.js', JB_SRC = fs.readFileSync(path.join(ROOT, JB_REL), 'utf8');
  const RCM_REL = 'src/record-clear.js', RCM_SRC = fs.readFileSync(path.join(ROOT, RCM_REL), 'utf8');
  const UT_REL = 'src/user-todos.js', UT_SRC = fs.readFileSync(path.join(ROOT, UT_REL), 'utf8');
  const bareJm = (Mod, extra = {}) => {
    const jmx = bareManager(Mod);
    Object.assign(jmx, { d: { dataDir: DATA, broadcast() {}, log() {}, ...extra }, readOnly: false, jobs: new Map(), events: [], pendingNotifs: new Map(), archive: [], _dirty: false, logsDir: path.join(DATA, 'job-logs'), waiters: new Map(), ansWaiters: new Map() });
    jmx._loadArchive = () => []; jmx._writeArchive = () => ({ ok: true }); jmx._save = () => {};
    return jmx;
  };
  // (a) THE ASK PANEL: a job awaiting the owner's answer to a panel whose words are the mailbox — the panel rode
  // GET /api/jobs/:id (`interaction`) and the answer dialog after a clear (the walk's finding)
  const ASK = 'jb-0000ee01';
  jm.jobs.set(ASK, jobRec(ASK, { name: 'asker', state: 'awaiting-user', interaction: { pending: { panel: { title: `About ${MARK}`, blocks: [{ type: 'markdown', text: `the ${MARK} thread asks: which quarter?` }, { type: 'buttons', options: ['ok'] }] }, version: 1, postedAt: JT, timeoutS: 1800 }, answers: [] } }));
  jm._forYou(jm.jobs.get(ASK), jobModel.forYouCopy(jm.jobs.get(ASK), 'ask'));   // the engine's ONE door (r6)
  const askItem = [...userTodos.snapshot().open].find((i) => i.jobId === ASK);
  ok(!!askItem && verdictOf(has(J(jm.jobs.get(ASK).interaction.pending))), 'setup: a job parked awaiting-user on a panel that carries the marker, and its open For-you ask');
  const ra = await OWNER_APP.call('POST', '/api/records/clear', { body: { kind: 'job', id: ASK } });
  const askJob = jm.jobs.get(ASK), askAfter = userTodos.get(askItem.id);
  ok(ra.status === 200 && askJob.interaction.pending === null && askJob.state === 'up' && !has(J(askJob)), 'the clear withdraws the ASK: `interaction.pending` gone, the job back to `up` (it may ask again), no marker anywhere in the record', { pending: askJob.interaction.pending, state: askJob.state });
  ok(askAfter.status !== 'open' && askAfter.text === CT, 'the ask\'s For-you item is resolved (the question was withdrawn) AND cleared by the cascade', askAfter);
  {
    const NEW_SHAPE = "['interaction.answers', 'empty'], ['interaction.pending', 'drop']]";
    ok(RCM_SRC.split(NEW_SHAPE).length === 2, 'the job shape names the pending panel once (the control swaps exactly it)');
    const PRE = MUT.load(RCM_REL, RCM_SRC.replace(NEW_SHAPE, "['interaction.answers', 'empty']]"), 'panel-kept');
    const rec = jobRec('jb-0000ee02', { name: 'asker2', state: 'awaiting-user', interaction: { pending: { panel: { title: `About ${MARK}`, blocks: [] }, version: 1 }, answers: [] } });
    const r = PRE.applyClear(rec, { kind: 'job', by: 'owner', at: Date.now() });
    ok(gateOf(r.changed) && verdictOf(has(J(rec.interaction.pending))), 'NEGATIVE CONTROL: the pre-r3 shape clears the name and keeps the panel\'s words — the leg above would go red', rec.interaction.pending);
  }
  // (b) a run the clear COVERED that ends after it: its finalize must not re-stamp the withheld log's last line
  const FIN = 'jb-0000ee03';
  const finAt = JT - 5000;
  const finDir = path.join(DATA, 'job-logs', FIN, String(finAt));
  fs.mkdirSync(finDir, { recursive: true });
  fs.writeFileSync(path.join(finDir, 'current.log'), `working\nSubject: ${MARK} salaries\n`);
  const drive = async (Mod) => {
    const jmx = bareJm(Mod, { notifyUser() {} });
    const job = jobRec(FIN, { name: `sync ${MARK}`, state: 'up', runs: [{ startedAt: finAt, trigger: 'manual', log: path.join(finDir, 'current.log') }] });
    jmx.jobs.set(FIN, job);
    jmx._notifyOwner = () => {}; jmx._touch = () => {};
    const out = jmx.clearJobs([FIN], { by: 'owner', at: finAt + 1000 });
    jmx._finalizeRun(job, job.runs[0], { code: null, signal: 'SIGKILL', endedAt: finAt + 2000 }, 'stop');
    // 主开发 r11030 (1): a stop's end keeps its last line when its read (off the loop) lands — waited ON ITS FACT (a read asked has landed,
    // its line kept or said); a road that asks no read goes on at once. 10 s: a hang guard, never a verdict
    const run0 = job.runs[0];
    for (const t0 = Date.now(); run0._lastAsked && run0.lastLine == null && !run0.lastLineNot && Date.now() - t0 < 10000;) await new Promise((r) => setImmediate(r));
    return { out, run: job.runs[0], snap: jmx.snapshot(job, { tail: 5, logRead: await jmx.logTailOf(job, { tail: 5 }) }) };
  };
  const finReal = await drive(require(path.join(ROOT, JB_REL)));
  ok(finReal.out.cleared.length === 1 && gateOf(finReal.run.endedAt) && finReal.run.lastLine === null && finReal.snap.logWithheld === true && !has(finReal.snap), 'a run started before the clear and ended after it (a forced stop: the process\'s own last line) keeps NO last line — the withheld log stays withheld in every snapshot', { run: finReal.run, snap: finReal.snap.run });
  {
    // 主开发 r11030 (1): the rule moved with the last line's read off the loop — _keepLastLine keeps NONE for a run the clear covered
    const NEW_FIN = "    if (coveredByClear(job, run)) { run.lastLine = null; delete run.lastLineNot; return; }\n";   // r11226: the latest clear, the one rule
    ok(JB_SRC.split(NEW_FIN).length === 2, 'the finalize rule is present once (the control swaps exactly it)');
    // the pre-r3 keep has NO clear rule at all: the rule's line above AND MUST A's check at the landing (r11096) — either alone keeps nothing
    const LANDING = "      if (clearMarkOf(job) !== clear0 || coveredByClear(job, run)) return;   // MUST A: cleared while it was out — nothing kept\n";
    ok(JB_SRC.split(LANDING).length === 2, 'the landing\'s clear check is present once (the control removes it with the rule)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_FIN, '').replace(LANDING, ''), 'finalize-restamps');
    const pre = await drive(PRE);
    ok(pre.out.cleared.length === 1 && gateOf(has(pre.run.lastLine)) && verdictOf(has(pre.snap)), 'NEGATIVE CONTROL: the pre-r3 finalize re-publishes the withheld log\'s last line into the snapshot — the leg above would go red', pre.run.lastLine);
  }
  // (c) THE SPILL: a multi-line notification (an announce with newlines) — written on ONE line now; a legacy file's
  // continuation lines go with the entry they belong to
  const SP = 'jb-0000ee04';
  const legacy = path.join(DATA, 'job-notifications-read', 'legacy-cid.md');
  fs.writeFileSync(legacy, `\n## drained 2026-09-28T00:00:00.000Z\n- 2026-09-28T00:00:00.000Z ${SP} digest: announced: first line\nsecond line quotes ${MARK}\nthird line too ${MARK}\n- 2026-09-28T00:00:01.000Z ${FOREIGN} someone else's job: done\n`);
  await landed(jm._rewriteSpills(new Set([SP])));   // r9287: resolves once its rewrite landed
  const legacyAfter = fs.readFileSync(legacy, 'utf8');
  ok(!has(legacyAfter) && gateOf(legacyAfter.includes(`${SP} ${CT}`)) && verdictOf(legacyAfter.includes(`${FOREIGN} someone else's job: done`)), 'a legacy spill entry whose text ran over several lines loses every line of it; the next entry is untouched', legacyAfter);
  const spilled = jm.spillNotifs('one-line-cid', [{ ts: JT, jobId: SP, jobName: 'digest', text: `announced: line one\nline two ${MARK}\nline three` }]);
  await jm._writer().durable(spilled);   // r9287: the drain only queues its block — the store writer appends it
  const spillLines = fs.readFileSync(spilled, 'utf8').split('\n').filter((l) => l.includes(SP));
  ok(spillLines.length === 1 && gateOf(spillLines[0].includes('⏎')) && verdictOf(has(spillLines[0])), 'the spill writes a multi-line notification on ONE line (⏎ marks the breaks), so a later clear\'s line rewrite takes all of it');
  await landed(jm._rewriteSpills(new Set([SP])));
  ok(!has(fs.readFileSync(spilled, 'utf8')), '…and that clear does take it');
  {
    const NEW_SPILL = "if (!m) { if (dropping && l.trim() && !l.startsWith('## ')) return null; dropping = false; return l; }";   // r9287: the rule's line in spillRedact (PURE)
    ok(JB_SRC.split(NEW_SPILL).length === 2, 'the continuation rule is present once (the control swaps exactly it)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_SPILL, 'if (!m) return l;'), 'spill-keeps-continuation');
    fs.writeFileSync(legacy, `- 2026-09-28T00:00:00.000Z ${SP} digest: announced: first line\nsecond line quotes ${MARK}\n`);
    const jmx = bareJm(PRE);
    await landed(jmx._rewriteSpills(new Set([SP])));
    ok(verdictOf(has(fs.readFileSync(legacy, 'utf8'))), 'NEGATIVE CONTROL: the pre-r3 line rewrite keeps the continuation line\'s words — the leg above would go red');
  }
  // (d) A SECOND CLEAR of a job whose record was already cleared (it announced afterwards: the words live in the
  // ring / the stash / the spill, never in the record) still takes those words
  {
    const drive2 = (Mod) => {
      const jmx = bareJm(Mod);
      jmx._rewriteSpills = () => {};
      const job = jobRec('jb-0000ee05', { name: 'watcher' });
      jmx.jobs.set(job.id, job);
      jmx.clearJobs([job.id], { by: 'owner', at: JT });
      jmx.events.push({ ts: JT + 1, jobId: job.id, name: job.name, what: `announced: ${MARK} spotted`, verb: 'poll' });
      jmx.pendingNotifs.set(ME_CID, [{ jobId: job.id, jobName: job.name, text: `announced: ${MARK} spotted`, ts: JT + 1, urgency: 'low', held: { kind: 'not-reachable' } }]);
      const out = jmx.clearJobs([job.id], { by: 'owner', at: JT + 2 });
      return { out, ring: jmx.events, stash: jmx.pendingNotifs.get(ME_CID) };
    };
    const real2 = drive2(require(path.join(ROOT, JB_REL)));
    ok(real2.out.already.length === 1 && !real2.out.cleared.length && !has(real2.ring) && !has(real2.stash), 'a second clear answers `already` for the record and still rewrites the ring + the held stash', { out: real2.out, ring: real2.ring, stash: real2.stash });
    const NEW_EARLY = 'if (!out.cleared.length && !out.already.length) return out;';
    ok(JB_SRC.split(NEW_EARLY).length === 2, 'the early return is present once (the control swaps exactly it)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_EARLY, 'if (!out.cleared.length) return out;'), 'second-clear-skips-copies');
    const pre2 = drive2(PRE);
    ok(pre2.out.already.length === 1 && gateOf(has(pre2.ring)) && verdictOf(has(pre2.stash)), 'NEGATIVE CONTROL: the pre-r3 door returns before the derived copies on `already` — the ring and the stash keep the words', { ring: pre2.ring });
  }
  // (e) a delivery IN FLIGHT when the owner cleared the job stashes afterwards with the words it captured
  {
    const drive3 = (Mod) => {
      const jmx = bareJm(Mod);
      const job = jobRec('jb-0000ee06', { name: 'flight', clearedAt: JT, clearedBy: 'owner' });
      jmx.jobs.set(job.id, job);
      jmx._stashNotif(ME_CID, job, { what: `announced: ${MARK} before`, at: JT - 1 }, 'not reachable');
      jmx._stashNotif(ME_CID, job, { what: `announced: fresh output`, at: JT + 1 }, 'not reachable');
      return jmx.pendingNotifs.get(ME_CID);
    };
    const st = drive3(require(path.join(ROOT, JB_REL)));
    ok(st.length === 2 && st[0].text === CT && st[0].jobName === CT && st[1].text === 'announced: fresh output', 'an event born BEFORE the clear is held as the sentence; one born after keeps its (new) words', st);
    const NEW_STALE = "const stale = job.clearedAt && !((ev && ev.at) > Math.max(job.clearedAt, job.reclearedAt || 0));";
    ok(JB_SRC.split(NEW_STALE).length === 2, 'the stale rule is present once (the control swaps exactly it)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_STALE, 'const stale = false;'), 'in-flight-stash-raw');
    const pre = drive3(PRE);
    ok(verdictOf(has(pre[0].text)), 'NEGATIVE CONTROL: without the rule the in-flight delivery stashes the pre-clear words', pre[0]);
  }
  // (f) THE LADDER'S OWN STASH (data/msg-stash.json): a codex owner conversation's wrapper hands a notification / a
  // group wake it could not queue back to the ladder WHOLE; a clear of the job / the message reaches that file
  {
    const DELIVER = require(path.join(ROOT, 'src/server/conversation-deliver.js'));
    const ldir = path.join(DATA, 'ladder'); fs.mkdirSync(ldir, { recursive: true });
    const ladder = DELIVER.create({ dataDir: ldir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
    ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: `Background Work · ledger ${MARK}`, text: `[Background Work] ledger ${MARK} (jb-0000ee07): announced: ${MARK} found` });
    ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: 'Background Work · other job', text: 'other job: done' });
    const drive4 = (Mod) => {
      const jmx = bareJm(Mod, { redactStash: (match) => ladder.redactStash(match) });
      jmx._rewriteSpills = () => {};
      const job = jobRec('jb-0000ee07', { name: `ledger ${MARK}` });
      jmx.jobs.set(job.id, job);
      return jmx.clearJobs([job.id], { by: 'owner', at: JT });
    };
    const r4 = drive4(require(path.join(ROOT, JB_REL)));
    ladder.flush();
    const onDisk = fs.readFileSync(path.join(ldir, 'msg-stash.json'), 'utf8');
    const q2 = ladder.drainStash('codex-owner');
    ok(r4.cleared.length === 1 && !has(onDisk) && q2.length === 2 && q2[0].text === CT && q2[0].fromName === 'Background Work · ' + CT && q2[1].text === 'other job: done', 'the ladder\'s held entry filed under the cleared job\'s name loses its words (on disk too); another job\'s entry is untouched', q2);
    const NEW_LADDER = 'try { if (this.d.redactStash) this.d.redactStash(';
    ok(JB_SRC.split(NEW_LADDER).length === 2, 'the ladder rewrite is present once (the control removes exactly it)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_LADDER, 'try { if (false) this.d.redactStash('), 'ladder-stash-kept');
    ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: `Background Work · ledger ${MARK}`, text: `announced: ${MARK} again` });
    drive4(PRE);
    ok(verdictOf(has(ladder.drainStash('codex-owner'))), 'NEGATIVE CONTROL: without the rewrite the ladder\'s stash keeps the job\'s words');
    // …and THE NAMES OF WHAT ITS CAP DROPPED (`__dropped`, in the same file, told in the conversation's next injection — B-574d, the small's own
    // read): the 31st entry drops the oldest and its sender's name is noted; a clear of that job takes the name too, a long one as well, and OWES the
    // file by itself (asked before anything else writes it). Two names alike up to the line's 80 characters are noted once
    {
      const DL_REL = 'src/server/conversation-deliver.js', DL_SRC = fs.readFileSync(path.join(ROOT, DL_REL), 'utf8'), { dropLineFor } = require(path.join(ROOT, 'src/agent-routes.js'));
      const drops = (Mod, tag) => {
        const dir = path.join(DATA, 'ladder-drops-' + tag), name = `ledger ${MARK} ${'and more words '.repeat(6).trim()}`; fs.mkdirSync(dir, { recursive: true });
        const l = Mod.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
        for (let i = 0; i < 33; i++) l.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: 'Background Work · ' + (i > 1 ? 'other job' : i ? name + '-2' : name), text: `a made-up notice ${i}`, ts: JT + i });
        const from = () => { const f = l.droppedOf('codex-owner'); return f && f.agent ? f.agent.from : []; }, before = from();
        const jmx = bareJm(require(path.join(ROOT, JB_REL)), { redactStash: (match) => l.redactStash(match) }); jmx._rewriteSpills = () => {};
        jmx.jobs.set('jb-0000ee08', jobRec('jb-0000ee08', { name })); l.flush();   // nothing on its way at the clear
        const cleared = jmx.clearJobs(['jb-0000ee08'], { by: 'owner', at: JT }).cleared.length, owed = typeof l.clearLanding() === 'function'; l.flush();
        return { before, cleared, owed, after: from(), disk: fs.readFileSync(path.join(dir, 'msg-stash.json'), 'utf8'), line: dropLineFor(l, 'codex-owner', { stage: () => {} }) };
      };
      const d = drops(DELIVER, 'real');
      ok(d.before.length === 2 && d.before[0].length > 80 && gateOf(has(d.before)) && d.cleared === 1 && d.owed && J(d.after) === J(['Background Work · ' + CT, 'Background Work · other job']) && verdictOf(!has(d.disk)) && verdictOf(!has(d.line) && d.line.includes(CT)),
        'the cap dropped the cleared job\'s notice before the clear: its noted sender reads the sentence, on disk and in the line its conversation is told, the file owed by the clear itself; another job\'s name stays; two names alike up to 80 characters are one', { before: d.before, owed: d.owed, after: d.after, line: d.line });
      const NOTED = '      if (hit) { a.from = [...new Set(from)]; n++; touched.add(cid); }\n', WHOLE = "|| 'unknown').slice(0, 300); if (a.from.length < 3", ONE = '!a.from.some((x) => String(x).slice(0, 80) === nm.slice(0, 80))';
      ok(DL_SRC.split(NOTED).length === 2 && DL_SRC.split(WHOLE).length === 2 && DL_SRC.split(ONE).length === 2, 'the noted names\' rewrite, their whole length and their one line are present once (the controls change exactly them)');
      const c1 = drops(MUT.load(DL_REL, DL_SRC.replace(NOTED, ''), 'dropped-names-kept'), 'kept');
      ok(c1.cleared === 1 && gateOf(has(c1.before)) && verdictOf(has(c1.disk) && has(c1.line)), 'NEGATIVE CONTROL: the noted names left out, the cleared job\'s name stays on disk and is told to its conversation', c1.line);
      const c2 = drops(MUT.load(DL_REL, DL_SRC.replace(WHOLE, "|| 'unknown').slice(0, 80); if (a.from.length < 3"), 'dropped-names-cut'), 'cut');
      ok(c2.cleared === 1 && gateOf(has(c2.before)) && verdictOf(has(c2.disk)), 'NEGATIVE CONTROL: a name noted cut at 80 characters is not the job\'s name any more — the clear passes it by', c2.after);
      const c3 = drops(MUT.load(DL_REL, DL_SRC.replace(NOTED, NOTED.replace(' n++;', '')), 'dropped-names-not-owed'), 'unowed');
      ok(c3.cleared === 1 && gateOf(has(c3.before)) && verdictOf(!c3.owed && !has(c3.after)), 'NEGATIVE CONTROL: the noted names not counted, the name is gone from memory and the clear owes the file nothing — it would answer with the name on disk', { owed: c3.owed, after: c3.after });
      const c4 = drops(MUT.load(DL_REL, DL_SRC.replace(ONE, '!a.from.includes(nm)'), 'dropped-names-twice'), 'twice');
      ok(verdictOf(c4.before.length === 3), 'NEGATIVE CONTROL: told apart by their whole length, two names the line prints alike take two of its three places', c4.before);
    }
    // …and a GROUP WAKE handed back: every line of the held report that repeats a cleared record's words
    const gStore2 = createChannelStore({ dir: path.join(DATA, 'channels2') });
    let gt2 = Date.now() - 300e3;
    const mkGroups = (Mod) => Mod.create({ store: gStore2, deliver: ladder, broadcast: () => {}, now: () => (gt2 += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
    const g2 = mkGroups(GE);
    const made = await g2.create({ by: G.OWNER, name: 'wake', members: [ME_CID, OTHER_CID], quiet: true, consent: () => ({ ok: true }) });
    const p1 = await g2.post({ group: made.group.id, from: ME_CID, text: `the ${MARK} sheet:   totals   attached` });
    await g2.post({ group: made.group.id, from: ME_CID, text: 'and a plain line' });
    const report = G.reportFor(gStore2.groups.live().groups[made.group.id], gStore2.readTail('groups', made.group.id, { limit: 50 }), OTHER_CID, { budget: 4096, lead: 'You were @mentioned' });
    ok(gateOf(report) && gateOf(has(report.text)) && verdictOf(report.text.includes('and a plain line')), 'setup: a wake report (the text a codex wrapper would hand back) carries the marker');
    ladder.stashFor(OTHER_CID, { source: 'agent', kind: 'peer', fromName: `me · wake`, text: report.text });
    const rc = await g2.clearMessages({ group: made.group.id, ids: [p1.message.vendorId], by: G.OWNER });
    const held = ladder.drainStash(OTHER_CID);
    ok(gateOf(rc.ok) && rc.cleared.length === 1 && held.length === 1 && !has(held[0].text) && gateOf(held[0].text.includes(CT)) && gateOf(held[0].text.includes('and a plain line')) && verdictOf(held[0].text.includes(`(${made.group.id})`)), 'the held report: the cleared record\'s line reads the sentence, the other record\'s line and the head stay', held[0] && held[0].text);
    const GE_REL = 'src/server/groups-engine.js', GE_SRC = fs.readFileSync(path.join(ROOT, GE_REL), 'utf8');
    const NEW_GL = "try { if (deliver && typeof deliver.redactStash === 'function') deliver.redactStash(";
    ok(GE_SRC.split(NEW_GL).length === 2, 'the groups door\'s ladder rewrite is present once (the control removes exactly it)');
    const PRE_G = MUT.load(GE_REL, GE_SRC.replace(NEW_GL, "try { if (false) deliver.redactStash("), 'group-ladder-stash-kept');
    const g3 = mkGroups(PRE_G);
    // the held report is written BEFORE its record is cleared (verify r4: every write is judged against the clears so
    // far — a report written after p1's clear reads the sentence on p1's line at once; this control isolates the DOOR's
    // rewrite of what is already held, so the report carries p3's words and is stashed while p3 is still whole)
    const p3 = await g3.post({ group: made.group.id, from: ME_CID, text: `still ${MARK} here` });
    const report3 = G.reportFor(gStore2.groups.live().groups[made.group.id], gStore2.readTail('groups', made.group.id, { limit: 50 }), OTHER_CID, { budget: 4096, lead: 'You were @mentioned' });
    ladder.stashFor(OTHER_CID, { source: 'agent', kind: 'peer', fromName: `me · wake`, text: report3.text });
    ok(verdictOf(has(ladder.stashEntries(OTHER_CID))), 'setup: a report stashed while its record is whole carries the words');
    await g3.clearMessages({ group: made.group.id, ids: [p3.message.vendorId], by: G.OWNER });
    ok(verdictOf(has(ladder.drainStash(OTHER_CID))), 'NEGATIVE CONTROL: without the rewrite a held report keeps the cleared record\'s words');
    gStore2.close();
  }
  // (f3) THE STASH HAND-OVER'S MEMORY (the lane-redact merge onto 2.369.196; data/stash-handover.json): a delivered
  // hand-over keeps its ORIGINAL entries (the ladder's + the jobs store's) and its frame for 24 h, so a frame the wrapper
  // hands back is restored as itself — a copy of the same words. The ladder's door asks the memory with the SAME match +
  // the jobs door's ids: every original of a cleared job / message reads the sentence, a touched record keeps only its
  // frame's DIGEST (the echo is still recognised and restores the CLEARED originals), a spent record is judged by its frame.
  {
    const DELIVER = require(path.join(ROOT, 'src/server/conversation-deliver.js'));
    const SH_REL = 'src/server/stash-handover.js';
    const SH = require(path.join(ROOT, SH_REL));
    /** the memory's bytes on disk: its writes go through the store writer (B-574d), so what was handed lands before the read */
    const memOnDisk = (dir) => { require(path.join(ROOT, 'src/store-writer.js')).storeWriter().flushSync([path.join(dir, SH.DELIVERED_FILE)]); return fs.readFileSync(path.join(dir, SH.DELIVERED_FILE), 'utf8'); };
    const CD_REL = 'src/server/conversation-deliver.js', CD_SRC = fs.readFileSync(path.join(ROOT, CD_REL), 'utf8');
    const JB_REL3 = 'src/jobs.js', JB_SRC3 = fs.readFileSync(path.join(ROOT, JB_REL3), 'utf8');
    const JOB3 = 'jb-0000ee11';
    const note = (id, words) => ({ jobId: id, jobName: `ledger ${words}`, text: `announced: ${words} totals`, ts: JT - 5e3, urgency: 'low' });
    const frameOf = (id, lines) => `VibeSpace (this workspace, not another agent) reports:\nThe user handed over the ${lines.length} notice(s) that were waiting for your next turn (hand-over ${id}):\n\n${lines.join('\n')}`;
    const seed = (dir) => {
      fs.mkdirSync(dir, { recursive: true });
      const live = frameOf('ho-aaaa-0001', [`- 09-28 10:00 ${JOB3} ledger ${MARK}: announced: ${MARK} totals`, '- 09-28 10:01 jb-0000ee12 other: done']);
      const spent = frameOf('ho-aaaa-0002', [`- 09-28 09:00 ${JOB3} ledger ${MARK}: announced: ${MARK} earlier`]);
      const other = frameOf('ho-aaaa-0003', ['- 09-28 09:30 jb-0000ee12 other: done']);
      fs.writeFileSync(path.join(dir, SH.DELIVERED_FILE), JSON.stringify({
        'ho-aaaa-0001': { cid: ME_CID, at: Date.now() - 1000, text: live, msg: [], jobs: [note(JOB3, MARK), note('jb-0000ee12', 'other')] },
        'ho-aaaa-0002': { cid: ME_CID, at: Date.now() - 2000, text: spent, msg: [], jobs: [], restored: 1 },
        'ho-aaaa-0003': { cid: ME_CID, at: Date.now() - 3000, text: other, msg: [], jobs: [] },
      }));
      return { live, spent, other };
    };
    const drive = (tag, { cdMod = DELIVER, jbMod = require(path.join(ROOT, JB_REL3)) } = {}) => {
      const dir = path.join(DATA, 'handover-' + tag);
      const frames = seed(dir);
      const ladder = cdMod.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
      const restored = [];
      const jmx = bareJm(jbMod, { redactStash: (match, scope) => ladder.redactStash(match, scope) });
      jmx._rewriteSpills = () => {};
      jmx.restoreNotifs = (cid, items) => { restored.push(...items); return items.length; };
      const view = SH.create({ activeSessions: new Map(), getDeliver: () => ladder, getJobs: () => jmx, renderMsgStash: () => ({ text: '', shown: [], rest: [] }), renderNotifStash: () => '', log: { log() {}, warn() {} }, dataDir: dir });
      if (typeof ladder.registerRedactor === 'function') ladder.registerRedactor((match, scope) => view.redactDelivered(match, scope));
      const job = jobRec(JOB3, { name: `ledger ${MARK}` });
      jmx.jobs.set(job.id, job);
      const out = jmx.clearJobs([job.id], { by: 'owner', at: JT });
      const disk = memOnDisk(dir);
      const echo = view.restoreHandedOver(ME_CID, frames.live, {});
      return { out, disk, mem: JSON.parse(disk), echo, restored, frames };
    };
    const r = drive('real');
    ok(r.out.cleared.length === 1 && !has(r.disk), 'a job clear reaches the hand-over memory on disk: no record, original or frame there still carries the cleared job\'s words', r.disk.slice(0, 400));
    ok(!('text' in r.mem['ho-aaaa-0001']) && gateOf(/^[0-9a-f]{64}$/.test(r.mem['ho-aaaa-0001'].textSha)) && r.mem['ho-aaaa-0001'].jobs[0].text === CT && r.mem['ho-aaaa-0001'].jobs[0].jobName === CT && r.mem['ho-aaaa-0001'].jobs[1].text === 'announced: other totals',
      'the live record: its cleared job\'s original reads the sentence, another job\'s original keeps its words, the frame is kept as its DIGEST only', r.mem['ho-aaaa-0001']);
    ok(!('text' in r.mem['ho-aaaa-0002']) && typeof r.mem['ho-aaaa-0002'].textSha === 'string' && typeof r.mem['ho-aaaa-0003'].text === 'string' && r.mem['ho-aaaa-0003'].text === r.frames.other,
      'a SPENT record (originals already restored) is judged by its frame: it names the cleared job, so only its digest stays; an untouched record keeps its exact frame (master\'s rule)');
    ok(r.echo === 2 && r.restored.length === 2 && r.restored[0].text === CT && !has(J(r.restored)),
      'the wrapper handing the frame back still restores it by its digest — as the CLEARED originals, never the words it carried', { echo: r.echo, restored: r.restored });
    // CONTROL ①: the ladder without the holders' pass (the merge as it first built) — the memory keeps the words on disk
    const NEW_PASS = "for (const fn of redactors) { try { fn(match, scope || {}); }";
    ok(CD_SRC.split(NEW_PASS).length === 2, 'the ladder asks its registered holders once (the control removes exactly it)');
    const PRE_CD = MUT.load(CD_REL, CD_SRC.replace(NEW_PASS, "for (const fn of []) { try { fn(match, scope || {}); }"), 'handover-memory-unasked');
    const c1 = drive('ctl-unasked', { cdMod: PRE_CD });
    ok(gateOf(has(c1.disk)) && verdictOf(c1.restored.some((x) => has(x.text))), 'NEGATIVE CONTROL: without the holders\' pass the hand-over memory keeps the cleared job\'s words on disk and a returned frame restores them', c1.disk.slice(0, 200));
    // CONTROL ②: the jobs door without its ids — a ladder match never sees a jobs-store original
    const NEW_SCOPE = ", { jobIds: [...gone] }); } catch (e) { this.d.log('[jobs] ladder stash rewrite failed:'";
    ok(JB_SRC3.split(NEW_SCOPE).length === 2, 'the jobs door names its ids to the ladder once (the control removes exactly it)');
    const PRE_JB = MUT.load(JB_REL3, JB_SRC3.replace(NEW_SCOPE, "); } catch (e) { this.d.log('[jobs] ladder stash rewrite failed:'"), 'handover-no-job-ids');
    const c2 = drive('ctl-no-ids', { jbMod: PRE_JB });
    ok(verdictOf(has(c2.disk)), 'NEGATIVE CONTROL: without the job ids the memory\'s jobs originals keep the words', c2.disk.slice(0, 200));
    // (f3b) A CLEAR RACING A HAND-OVER IN FLIGHT (verify r3 of lane-redact, reproduced): the owner clears while the post
    // is on its way — both doors rewrite the claimed entries in their stores, `redactDelivered` finds no record yet, and
    // the record written after the delivery carried the PRE-CLEAR frame (the words, on disk, for 24 h). Now an entry that
    // reads the sentence when the delivery lands marks the record: its frame is kept as its digest only, the echo still
    // restores the (cleared) originals, and the log says so.
    const SH_SRC = fs.readFileSync(path.join(ROOT, SH_REL), 'utf8');
    const { renderMsgStash } = require(path.join(ROOT, 'src/agent-routes.js'));
    const { renderNotifStash } = require(path.join(ROOT, 'src/job-model.js'));
    // `when`: the clear lands while the POST is on its way ('post'), while the hand-over's CLAIM is waited for ('claim'), or between a resumed
    // conversation's claim and its hand-over, its whole start ('resume'); `beside(ladder)` = what else happens in that same moment
    const race = async (tag, { shMod = SH, when = 'post', beside = null } = {}) => {
      const dir = path.join(DATA, 'handover-race-' + tag); fs.mkdirSync(dir, { recursive: true });
      const ladder = DELIVER.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
      let release; const gate = new Promise((r) => { release = r; });
      let sent = null;   // the frame as the ladder was handed it (the wrapper echoes the HEADED text)
      ladder.deliverToConversation = async (cid, text) => { sent = String(text); await gate; return { ok: true, lane: 'rpc-queue' }; };
      const jmx = bareJm(require(path.join(ROOT, JB_REL3)), { redactStash: (m, sc) => ladder.redactStash(m, sc) });
      jmx._rewriteSpills = () => {};
      jmx.notifsFile = path.join(dir, 'job-notifications.json');   // the REAL claim / drain / restore write it (a bare manager names none: the write would land in the cwd)
      const said = [];
      const s = { backend: 'claude', backendSessionId: ME_CID, _isStreaming: false };
      const view = shMod.create({ activeSessions: new Map([['cw-me', s]]), getDeliver: () => ladder, getJobs: () => jmx, renderMsgStash, renderNotifStash, log: { log: (l) => said.push(String(l)), warn() {} }, dataDir: dir });
      ladder.registerRedactor((m, sc) => view.redactDelivered(m, sc));
      ladder.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
      const JOBR = 'jb-0000ee13';
      jmx.jobs.set(JOBR, jobRec(JOBR, { name: `ledger ${MARK}` }));
      jmx.pendingNotifs.set(ME_CID, [{ jobId: JOBR, jobName: `ledger ${MARK}`, text: `announced: ${MARK} totals`, ts: JT - 5e3, urgency: 'low' }]);
      ladder.stashFor(ME_CID, { source: 'agent', kind: 'notification', fromName: `Background Work · ledger ${MARK}`, text: `[VibeSpace Background Work] task "ledger ${MARK}" (${JOBR}): announced: ${MARK} again.` });
      let landed, asks = 0; const claimed = new Promise((r) => { landed = r; }), onDisk = ladder.whenStashOnDisk;
      if (when === 'claim') ladder.whenStashOnDisk = async (o) => { asks++; await claimed; return onDisk.call(ladder, o); };
      if (when !== 'post') release();
      const claim = when === 'resume' ? view.claimForWake(ME_CID) : null, p = claim ? null : view.handOver('cw-me');
      if (when === 'post') for (let i = 0; i < 1000 && sent === null; i++) await new Promise((r) => setTimeout(r, 5));   // the post IS in flight: its frame handed to the ladder, once the claim is on disk — never a guess of the disk's time
      const early = sent !== null;
      const out = jmx.clearJobs([JOBR], { by: 'owner', at: JT });
      if (beside) beside(ladder);
      landed(); release(); const r = await (claim ? view.handOverWake(ME_CID, claim, { reason: 'job-notification' }) : p);
      const left = { list: ladder.stashEntries(ME_CID).map((e) => e.text), claimed: ladder.claimedCount(ME_CID), jobs: (jmx.pendingNotifs.get(ME_CID) || []).map((n) => ({ text: n.text, ho: n.ho || null })) };
      if (sent === null) return { early, asks, out, r, said, sent, left, view };   // nothing left: no record, no frame to hand back
      const disk = memOnDisk(dir);
      const rec = JSON.parse(disk)[r.id];
      // the wrapper hands the frame back (its `ok:false` echo of the headed text): what comes back?
      const { vibespaceNoticeText } = require(path.join(ROOT, 'src/notification-senders.js'));
      const k = ladder.restoreFrame(ME_CID, vibespaceNoticeText(sent), { kind: 'notification' });
      return { early, asks, out, r, disk, rec, said, sent, left, k, back: ladder.stashEntries(ME_CID), jobsBack: jmx.pendingNotifs.get(ME_CID) || [] };
    };
    const rr = await race('real');
    ok(rr.out.cleared.length === 1 && gateOf(rr.early && rr.r.ok) && rr.r.delivered === 2 && verdictOf(has(rr.sent)), 'setup: the clear landed while the hand-over awaited its post (the frame on its way carried the words); the post then delivered both entries', { early: rr.early, out: rr.out, r: rr.r });
    ok(!has(rr.disk) && !('text' in rr.rec) && gateOf(/^[0-9a-f]{64}$/.test(rr.rec.textSha)) && rr.rec.msg[0].text === CT && rr.rec.jobs[0].text === CT,
      'the record written after the delivery holds NO word: the frame is its digest only, the originals read the sentence', { rec: rr.rec, words: rr.disk.slice(0, 200) });
    ok(verdictOf(rr.said.some((l) => /on its way when a clear reached its entries/.test(l))), 'the log says the hand-over was cleared mid-flight and why the frame is a digest', rr.said);
    ok(rr.k === 2 && rr.back.length === 1 && rr.back[0].text === CT && rr.jobsBack.length === 1 && rr.jobsBack[0].text === CT && !has(rr.back) && !has(rr.jobsBack),
      'the wrapper handing that frame back is still recognised by the digest and restores both originals AS THE SENTENCE', { k: rr.k, back: rr.back, jobsBack: rr.jobsBack });
    {
      const NEW_RACE = 'if (readsCleared(rec.msg, rec.jobs)) {';
      ok(SH_SRC.split(NEW_RACE).length === 2, 'the mid-flight judge is present once (the control swaps exactly it)');
      const PRE_SH = MUT.load(SH_REL, SH_SRC.replace(NEW_RACE, 'if (false) {'), 'handover-race-unjudged');
      const c3 = await race('ctl', { shMod: PRE_SH });
      ok(c3.out.cleared.length === 1 && gateOf(c3.early && has(c3.disk)) && typeof c3.rec.text === 'string' && verdictOf(has(c3.rec.text)), 'NEGATIVE CONTROL: without the judge the record keeps the pre-clear frame with the words on disk', c3.disk.slice(0, 200));
    }
    // (f3b+) NOTHING HAD LEFT YET (B-574d, 主开发 r15177's law at the hand-over's own wait): the clear lands while the claim is still waited for, or
    // while an ended conversation is being started for its hand-over — the frame, rendered when the claim was taken, went out with the words
    // after the person had read «cleared». It is made anew before it leaves; the journal says that, never «on its way»
    {
      const MOVED = 'if (unsaved || !prep || !wordsMoved(prep)) return unsaved;';
      ok(SH_SRC.split(MOVED).length === 2, 'the claim\'s words are read again once (the control removes exactly it)');
      const PRE_MV = MUT.load(SH_REL, SH_SRC.replace(MOVED, 'if (unsaved || !prep || true) return unsaved;'), 'handover-clear-before-post');
      for (const [when, words] of [['claim', 'while the hand-over\'s claim was waited for'], ['resume', 'while an ended conversation was started for its hand-over']]) {
        const w = await race(`before-${when}`, { when }), saidOf = (rx) => w.said.filter((l) => rx.test(l)).length;
        ok(gateOf(!w.early && w.out.cleared.length === 1) && w.r.ok && w.r.delivered === 2 && (when !== 'claim' || w.asks === 2) && verdictOf(!has(w.sent) && w.sent.split(CT).length > 2),
          `a clear ${words}: the frame that leaves says the sentence for both entries and none of the words`, { r: w.r, asks: w.asks, sent: w.sent });
        ok(!has(w.disk) && verdictOf(saidOf(/before its frame left/) === 1 && saidOf(/on its way when a clear reached/) === 0), '…its record holds no word, and the journal says the frame was made anew, never that the words went', w.said);
        const x = await race(`before-${when}-ctl`, { when, shMod: PRE_MV });
        ok(gateOf(x.out.cleared.length === 1 && x.r.ok) && verdictOf(has(x.sent)), `NEGATIVE CONTROL: not read again, the words leave after a clear made ${words}`, String(x.sent).slice(0, 200));
      }
      // THE CLAIM TAKEN AGAIN IS REFUSED (主开发 r15417): between the give-back and the second take the list's file could no longer be read — the
      // hand-over ends with that refusal, by name; nothing leaves, and what waited waits on, claimed by nobody
      {
        const REFUSED = '      if (!next.ok) return { ...next, id };\n', held = { beside: (l) => { l.stashHeld = () => true; } };
        ok(SH_SRC.split(REFUSED).length === 2, 'the second take\'s refusal is read once (the control removes exactly it)');
        const w = await race('retake-refused', { when: 'claim', ...held });
        ok(gateOf(!w.early && w.out.cleared.length === 1 && w.asks === 1) && w.r.ok === false && w.r.code === 'msg_stash_unread' && !!w.r.id && verdictOf(w.sent === null && w.left.list.length === 1 && w.left.claimed === 0 && w.left.jobs.length === 1 && w.left.jobs[0].ho === null),
          'the claim taken again is refused: the press hears that refusal by its name, no frame leaves, both entries wait on, claimed by nobody', { r: w.r, left: w.left, sent: w.sent });
        const x = await race('retake-refused-ctl', { when: 'claim', ...held, shMod: MUT.load(SH_REL, SH_SRC.replace(REFUSED, '      if (!next.ok) return null;\n'), 'handover-retake-unread') });
        ok(gateOf(x.out.cleared.length === 1 && x.r.ok) && verdictOf(has(x.sent)), 'NEGATIVE CONTROL: the refusal unread, the frame of the first take leaves with the words the person had cleared', String(x.sent).slice(0, 200));
      }
      // THE CLAIM GREW (主开发 r15417): a new notice came while the first claim was waited for — the second take holds it too: it rides the frame, is
      // let go with the others, and never goes a second time
      {
        const NEWER = 'a notice that came during the wait', grew = { beside: (l) => { l.stashFor(ME_CID, { source: 'agent', kind: 'notification', fromName: 'Background Work · another', text: NEWER }); } };
        const TAKES = '      Object.assign(prep, next);\n';
        ok(SH_SRC.split(TAKES).length === 2, 'the second take replaces the first once (the control narrows exactly it)');
        const w = await race('retake-grew', { when: 'claim', ...grew });
        ok(gateOf(!w.early && w.out.cleared.length === 1 && w.asks === 2) && w.r.ok && w.r.delivered === 3 && verdictOf(!has(w.sent) && w.sent.split(NEWER).length === 2) && w.left.list.length === 0 && w.left.jobs.length === 0 && w.rec.msg.length === 2,
          'the claim grew between the give-back and the second take: one frame carries all three, each let go once, the record holds the new one too', { r: w.r, asks: w.asks, left: w.left, sent: w.sent });
        const x = await race('retake-grew-ctl', { when: 'claim', ...grew, shMod: MUT.load(SH_REL, SH_SRC.replace(TAKES, '      Object.assign(prep, { text: next.text, n: next.n, words: wordsOf(prep) });\n'), 'handover-retake-text-only') });
        ok(gateOf(x.out.cleared.length === 1 && x.r.ok) && verdictOf(x.sent.includes(NEWER) && x.left.list.includes(NEWER)), 'NEGATIVE CONTROL: the words alone taken anew, the new notice rides the frame and still waits — it would go a second time', { left: x.left });
      }
    }
    // (f3c) A SPENT RECORD WHOSE FRAME CARRIED THE LADDER FORM (verify r3 on the merged tree, reproduced): the frame judge
    // looked for ` <jobId> ` — the jobs-store line form (renderNotifStash) — but a job notification a codex wrapper handed
    // back rides the LADDER as `[VibeSpace Background Work] task "name" (jb-…): …` under `from` 'Background Work · <name>'
    // (renderOwnerNotify + renderMsgStash), where the id stands as `(jb-…):` and `poll jb-….` — never between two spaces.
    // A spent record of such a hand-over kept the job's name AND words on disk after the clear. Now the id is judged as a
    // whole token whatever stands around it.
    {
      const { vibespaceNoticeText } = require(path.join(ROOT, 'src/notification-senders.js'));
      const { renderOwnerNotify } = require(path.join(ROOT, 'src/job-model.js'));   // r6: the engine hands the renderer the name it shows (a renderer never reads a record's) — so does each frame below
      const JOBL = 'jb-0000ee14';
      const spentLadder = (tag, { shMod = SH } = {}) => {
        const dir = path.join(DATA, 'handover-spent-' + tag); fs.mkdirSync(dir, { recursive: true });
        const job = jobRec(JOBL, { name: `ledger ${MARK}` });
        const entry = { source: 'agent', kind: 'notification', fromName: `Background Work · ledger ${MARK}`, text: renderOwnerNotify(job, { what: `announced: ${MARK} totals` }, { name: job.name }), ts: JT - 5e3 };
        const pm = renderMsgStash([entry], { maxEntries: 30, maxBytes: 12 * 1024 });
        const frame = vibespaceNoticeText(`The user handed over the 1 notice(s) that were waiting for your next turn (hand-over ho-spent-${tag}):\n\n${pm.text}`);
        fs.writeFileSync(path.join(dir, SH.DELIVERED_FILE), J({ [`ho-spent-${tag}`]: { cid: ME_CID, at: Date.now() - 1000, text: frame, msg: [], jobs: [], restored: 1 } }));
        const ladder = DELIVER.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
        const jmx = bareJm(require(path.join(ROOT, JB_REL3)), { redactStash: (m, sc) => ladder.redactStash(m, sc) });
        jmx._rewriteSpills = () => {}; jmx.notifsFile = path.join(dir, 'job-notifications.json');
        const view = shMod.create({ activeSessions: new Map(), getDeliver: () => ladder, getJobs: () => jmx, renderMsgStash, renderNotifStash, log: { log() {}, warn() {} }, dataDir: dir });
        ladder.registerRedactor((m, sc) => view.redactDelivered(m, sc));
        jmx.jobs.set(JOBL, job);
        const out = jmx.clearJobs([JOBL], { by: 'owner', at: JT });
        const disk = memOnDisk(dir);
        return { out, frame, disk, rec: JSON.parse(disk)[`ho-spent-${tag}`], echo: view.restoreHandedOver(ME_CID, frame, {}) };
      };
      const sp = spentLadder('real');
      ok(gateOf(has(sp.frame)) && gateOf(/\(jb-0000ee14\):/.test(sp.frame)) && !/ jb-0000ee14 /.test(sp.frame), 'setup: the spent record\'s frame carries the LADDER form of the job\'s notification — the id in parentheses, never between spaces');
      ok(sp.out.cleared.length === 1 && !has(sp.disk) && !('text' in sp.rec) && verdictOf(/^[0-9a-f]{64}$/.test(sp.rec.textSha)), 'the clear reaches a spent record whose frame carried the ladder form: the frame is its digest only, no word on disk', sp.disk.slice(0, 300));
      ok(sp.echo === 1 || sp.echo === -1, 'the echo of that frame is still recognised by the digest (a spent record answers its restored count)', sp.echo);
      const NEW_NAMES = 'else for (const id of ids) if (namesJob(rec.text, id)) { hit = true; break; }';
      ok(SH_SRC.split(NEW_NAMES).length === 2, 'the whole-token judge is present once (the control swaps exactly it)');
      const PRE_SPENT = MUT.load(SH_REL, SH_SRC.replace(NEW_NAMES, "else for (const id of ids) if (rec.text.includes(' ' + id + ' ')) { hit = true; break; }"), 'handover-spent-space-judge');
      const c4 = spentLadder('ctl', { shMod: PRE_SPENT });
      ok(c4.out.cleared.length === 1 && gateOf(has(c4.disk)) && typeof c4.rec.text === 'string', 'NEGATIVE CONTROL: the ` <id> ` judge misses the ladder form — the spent record keeps the job\'s name and words on disk', c4.disk.slice(0, 200));
    }
    // (f3d) THE GROUP-MESSAGE PATH OF THE HAND-OVER MEMORY (the forward-port's own open note): a wake a codex wrapper handed
    // back (the report, one line per record) waits in the ladder's stash, the user hands it over (delivered ⇒ the memory
    // keeps the report as an original + the frame), the owner clears ONE message of it, the wrapper hands the frame back
    // (`ok:false`) — what comes back reads the SENTENCE on that record's line, the other record's line and the head kept.
    // …and (f3e) THE PREVIEW RULE of branch lane-stash-detail (0e324b5f, not on master yet: `previewHead` = the entry's
    // first non-empty line after the ladder's head, cut at 140; a job row's label = `jobName`) over every entry the doors
    // touched here: proven on this tree, so the strip's Details list inherits it when that branch lands.
    {
      const { vibespaceNoticeText } = require(path.join(ROOT, 'src/notification-senders.js'));
      const previewHead = (text) => { const lines = String(text == null ? '' : text).replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean); let i = 0; if (lines.length > 1 && /^VibeSpace \(this workspace, not another agent\) reports:$/.test(lines[0])) i = 1; const first = lines[i] || ''; return first.length > 140 ? first.slice(0, 139) + '…' : first; };
      const GE_REL = 'src/server/groups-engine.js', GE_SRC = fs.readFileSync(path.join(ROOT, GE_REL), 'utf8');
      const groupMemory = async (tag, { geMod = GE } = {}) => {
        const dir = path.join(DATA, 'handover-group-' + tag); fs.mkdirSync(dir, { recursive: true });
        const ladder = DELIVER.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
        const gs = createChannelStore({ dir: path.join(dir, 'channels') });
        let t = Date.now() - 300e3;
        const g = geMod.create({ store: gs, deliver: ladder, broadcast: () => {}, now: () => (t += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
        const made = await g.create({ by: G.OWNER, name: 'wake', members: [ME_CID, OTHER_CID], quiet: true, consent: () => ({ ok: true }) });
        const p1 = await g.post({ group: made.group.id, from: ME_CID, text: `the ${MARK} sheet: totals attached` });
        await g.post({ group: made.group.id, from: ME_CID, text: 'and a plain line' });
        const report = G.reportFor(gs.groups.live().groups[made.group.id], gs.readTail('groups', made.group.id, { limit: 50 }), OTHER_CID, { budget: 4096, lead: 'You were @mentioned' });
        ladder.stashFor(OTHER_CID, { source: 'agent', kind: 'peer', fromName: 'me · wake', text: report.text });   // the wrapper's hand-back of the wake
        // …and a job notification of the same conversation, so both doors' words ride ONE hand-over
        const JOBG = 'jb-0000ee15';
        const jmx = bareJm(require(path.join(ROOT, JB_REL3)), { redactStash: (m, sc) => ladder.redactStash(m, sc) });
        jmx._rewriteSpills = () => {}; jmx.notifsFile = path.join(dir, 'job-notifications.json');
        jmx.jobs.set(JOBG, jobRec(JOBG, { name: `ledger ${MARK}` }));
        jmx.pendingNotifs.set(OTHER_CID, [{ jobId: JOBG, jobName: `ledger ${MARK}`, text: `announced: ${MARK} totals`, ts: JT - 5e3, urgency: 'low' }]);
        let sent = null;
        ladder.deliverToConversation = async (cid, text) => { sent = String(text); return { ok: true, lane: 'rpc-queue' }; };
        const s = { backend: 'codex', backendSessionId: OTHER_CID, _isStreaming: false };
        const view = SH.create({ activeSessions: new Map([['cw-o', s]]), getDeliver: () => ladder, getJobs: () => jmx, renderMsgStash, renderNotifStash, log: { log() {}, warn() {} }, dataDir: dir });
        ladder.registerRedactor((m, sc) => view.redactDelivered(m, sc));
        ladder.registerFrameRestorer((cid, text, meta) => view.restoreHandedOver(cid, text, meta));
        const ho = await view.handOver('cw-o');
        const before = memOnDisk(dir);
        const rc = await g.clearMessages({ group: made.group.id, ids: [p1.message.vendorId], by: G.OWNER });
        const rj = jmx.clearJobs([JOBG], { by: 'owner', at: JT });
        const disk = memOnDisk(dir);
        const k = ladder.restoreFrame(OTHER_CID, vibespaceNoticeText(sent), { kind: 'notification' });
        const back = ladder.stashEntries(OTHER_CID), jobsBack = jmx.pendingNotifs.get(OTHER_CID) || [];
        gs.close();
        return { gid: made.group.id, ho, before, rc, rj, disk, k, back, jobsBack };
      };
      const gm = await groupMemory('real');
      ok(gateOf(gm.ho.ok) && gm.ho.delivered === 2 && verdictOf(has(gm.before)), 'setup: the hand-over delivered the wake report and the job notification; the memory held both with their words');
      ok(gateOf(gm.rc.ok) && gm.rc.cleared.length === 1 && gm.rj.cleared.length === 1 && !has(gm.disk), 'the owner clears the message and the job: no word remains in the memory on disk (the report\'s original line, the job\'s original, both frames)', gm.disk.slice(0, 300));
      const rep = gm.back.find((e) => e.kind === 'peer');
      ok(gm.k === 2 && !!rep && !has(rep.text) && gateOf(rep.text.includes(`- ${CT}`)) && gateOf(rep.text.includes('and a plain line')) && verdictOf(rep.text.includes(`(${gm.gid})`)),
        'the frame handed back restores the report AS THE SENTENCE on the cleared record\'s line — the head and the other record\'s line kept', rep && rep.text);
      ok(gm.jobsBack.length === 1 && gm.jobsBack[0].text === CT && gm.jobsBack[0].jobName === CT, '…and the job notification as the sentence (name and text)', gm.jobsBack);
      // (f3e) the preview rule over every entry the doors touched: no first line carries a word; a job row's label is the sentence
      const previews = [...gm.back.map((e) => ({ kind: 'msg', head: previewHead(e.text), label: e.fromName })), ...gm.jobsBack.map((n) => ({ kind: 'job', head: previewHead(n.text), label: n.jobName }))];
      ok(previews.length === 2 && gateOf(previews.every((p) => !has(p.head) && !has(p.label))) && previews.find((p) => p.kind === 'job').label === CT && previews.find((p) => p.kind === 'job').head === CT && verdictOf(/^You were @mentioned/.test(previews.find((p) => p.kind === 'msg').head)),
        'lane-stash-detail\'s preview rule over the restored entries: a job row reads the sentence (label + head), the report row\'s head is its lead line — no preview carries a word', previews);
      const NEW_GL2 = "try { if (deliver && typeof deliver.redactStash === 'function') deliver.redactStash(";
      ok(GE_SRC.split(NEW_GL2).length === 2, 'the groups door\'s ladder rewrite is present once (the control removes exactly it)');
      const PRE_G2 = MUT.load(GE_REL, GE_SRC.replace(NEW_GL2, "try { if (false) deliver.redactStash("), 'group-memory-unreached');
      const c5 = await groupMemory('ctl', { geMod: PRE_G2 });
      ok(c5.rc.cleared.length === 1 && verdictOf(has(c5.disk)), 'NEGATIVE CONTROL: without the groups door\'s ladder rewrite the memory keeps the report\'s words on disk', c5.disk.slice(0, 200));
      // …and the returned frame restores them only when the SECOND wall is down too (verify r4: a restore is a write, judged
      // by the groups engine's held-entry judge against the group's `cleared` index — stripped from this control's copy)
      const NEW_GJ2 = "if (deliver && typeof deliver.registerStashJudge === 'function') deliver.registerStashJudge(judgeHeldEntry);";
      ok(GE_SRC.split(NEW_GJ2).length === 2, 'the groups engine registers its held-entry judge once (the control removes exactly it)');
      const PRE_G3 = MUT.load(GE_REL, GE_SRC.replace(NEW_GL2, "try { if (false) deliver.redactStash(").replace(NEW_GJ2, 'if (false) deliver.registerStashJudge(judgeHeldEntry);'), 'group-memory-unreached-unjudged');
      const c6 = await groupMemory('ctl2', { geMod: PRE_G3 });
      const repC = c6.back.find((e) => e.kind === 'peer');
      ok(c6.rc.cleared.length === 1 && gateOf(has(c6.disk)) && !!repC && verdictOf(has(repC.text)), 'NEGATIVE CONTROL: without the door\'s rewrite AND the judge, the returned frame restores the report\'s words', repC && repC.text.slice(0, 200));
      const c5rep = c5.back.find((e) => e.kind === 'peer');
      ok(!!c5rep && !has(c5rep.text), 'the judge alone (the door\'s rewrite off) still restores the returned frame as the sentence — the two walls are independent', c5rep && c5rep.text.slice(0, 200));
    }
  }
  // (f4) A FRAME HANDED BACK AFTER THE CLEAR (lane-redact verify r4, reproduced): the clear's `redactStash` rewrites what
  // is QUEUED at that instant — an empty queue when the notification / wake is sitting in the codex wrapper's queue
  // (rpc-queue lane, ok:true). Stop / a queue removal hands the frame back WHOLE (`peer_message_result ok:false`, an
  // unbounded window, past a restart) and the stdout consumers stash it as itself (restoreFrame → 0 → stashFor): the
  // words were back in data/msg-stash.json and in the next turn's injection. Now EVERY entry is judged at its write by
  // the stores that own its words (registerStashJudge): the jobs engine by the job id the frame names + clearedAt, the
  // groups engine by the group the report names + its `cleared` index — store-backed, so a fresh process judges the same.
  {
    const DELIVER = require(path.join(ROOT, 'src/server/conversation-deliver.js'));
    const CD_REL = 'src/server/conversation-deliver.js', CD_SRC = fs.readFileSync(path.join(ROOT, CD_REL), 'utf8');
    const GE_REL = 'src/server/groups-engine.js', GE_SRC = fs.readFileSync(path.join(ROOT, GE_REL), 'utf8');
    const { renderOwnerNotify } = require(path.join(ROOT, 'src/job-model.js'));
    const JOBH = 'jb-0000ee31';
    const handBack = async (tag, { cdMod = DELIVER, jbMod = require(path.join(ROOT, JB_REL)), geMod = GE, restart = false } = {}) => {
      const dir = path.join(DATA, 'handback-' + tag); fs.mkdirSync(dir, { recursive: true });
      const mkLadder = () => cdMod.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
      let ladder = mkLadder();
      let sent = null, sentOpts = null;
      ladder.deliverToConversation = async (cid, text, opts) => { sent = String(text); sentOpts = opts; return { ok: true, lane: 'rpc-queue' }; };   // queued in the wrapper
      const jmx = bareJm(jbMod, { redactStash: (m, sc) => ladder.redactStash(m, sc), deliverToConversation: (c, t, o) => ladder.deliverToConversation(c, t, o) });
      jmx._rewriteSpills = () => {};
      const wire = (ld) => { if (typeof ld.registerStashJudge === 'function' && typeof jmx.judgeHeldEntry === 'function') ld.registerStashJudge((e) => jmx.judgeHeldEntry(e)); };   // as jobs-wiring does
      wire(ladder);
      const job = jobRec(JOBH, { name: `ledger ${MARK}` });
      jmx.jobs.set(job.id, job);
      // T0: the notification is delivered (queued); T1: the owner clears; the ladder's queue was empty
      await ladder.deliverToConversation(ME_CID, renderOwnerNotify(job, { what: `announced: ${MARK} totals` }, { name: job.name }), { fromName: `Background Work · ${job.name}`, kind: 'notification' });
      const jobFrame = sent, jobFrom = sentOpts.fromName;
      const out = jmx.clearJobs([JOBH], { by: 'owner', at: JT });
      // …and the group twin: a wake report queued in a codex member's wrapper, the record cleared
      const gs = createChannelStore({ dir: path.join(dir, 'channels') });
      let gt = Date.now() - 300e3;
      const mk = (ld) => geMod.create({ store: gs, deliver: ld, broadcast: () => {}, now: () => (gt += 1000), roster: () => roster, groupSetting: () => 'none', log: { info() {}, warn() {}, log() {} } });
      let ge = mk(ladder);
      const made = await ge.create({ by: G.OWNER, name: 'wake', members: [ME_CID, OTHER_CID], quiet: true, consent: () => ({ ok: true }) });
      const p1 = await ge.post({ group: made.group.id, from: ME_CID, text: `the ${MARK} sheet: totals attached` });
      await ge.post({ group: made.group.id, from: ME_CID, text: 'and a plain line' });
      const report = G.reportFor(gs.groups.live().groups[made.group.id], gs.readTail('groups', made.group.id, { limit: 50 }), OTHER_CID, { budget: 4096, lead: 'You were @mentioned' });
      sent = null; await ladder.deliverToConversation(OTHER_CID, report.text, { fromName: 'me · wake', kind: 'peer' });
      const wakeFrame = sent;
      const rc = await ge.clearMessages({ group: made.group.id, ids: [p1.message.vendorId], by: G.OWNER });
      const queued = ladder.stashEntries(ME_CID).length + ladder.stashEntries(OTHER_CID).length;
      if (restart) { ladder.flush(); ladder = mkLadder(); wire(ladder); ge = mk(ladder); }   // the codex queue outlives the process: the hand-back lands on a fresh ladder + engine
      // T2 (minutes / hours later): Stop / a queue removal — the consumers' verbatim two steps
      const back = (cid, text, kind, fromName) => { const n = ladder.restoreFrame(cid, text, { kind }) || 0; if (!n) ladder.stashFor(cid, { source: 'agent', kind, fromName, text }); return n; };
      const k1 = back(ME_CID, jobFrame, 'notification', jobFrom);
      const k2 = back(OTHER_CID, wakeFrame, 'peer', 'me · wake');
      // a notification rendered AFTER the clear (the job's name is the sentence now; new output) is handed back too: kept
      sent = null; await ladder.deliverToConversation(ME_CID, renderOwnerNotify(jmx.jobs.get(JOBH), { what: 'announced: fresh output' }, { name: jmx.jobs.get(JOBH).name }), { fromName: `Background Work · ${jmx.jobs.get(JOBH).name}`, kind: 'notification' });
      back(ME_CID, sent, 'notification', `Background Work · ${jmx.jobs.get(JOBH).name}`);
      ladder.flush();
      const disk = fs.readFileSync(path.join(dir, 'msg-stash.json'), 'utf8');
      const r = { out, rc, queued, k1, k2, disk, mine: ladder.stashEntries(ME_CID), theirs: ladder.stashEntries(OTHER_CID), gid: made.group.id, jobFrame, wakeFrame };
      gs.close();
      return r;
    };
    const hb = await handBack('real');
    ok(hb.out.cleared.length === 1 && hb.rc.cleared.length === 1 && hb.queued === 0 && gateOf(has(hb.jobFrame)) && verdictOf(has(hb.wakeFrame)), 'setup: both delivered (queued in the wrapper) with the words, both cleared while the ladder\'s queue was EMPTY');
    ok(hb.k1 === 0 && hb.k2 === 0 && hb.mine.length === 2 && hb.mine[0].text === CT && hb.mine[0].fromName === 'Background Work · ' + CT,
      'the job notification handed back after the clear is held AS THE SENTENCE (text and label) — it named a cleared job and did not read the sentence', hb.mine[0]);
    ok(gateOf(hb.mine[1].text.includes('announced: fresh output')) && verdictOf(hb.mine[1].text.includes(CT)), 'a notification rendered AFTER the clear (its name the sentence, new output) is held as itself', hb.mine[1] && hb.mine[1].text);
    ok(hb.theirs.length === 1 && !has(hb.theirs[0].text) && gateOf(hb.theirs[0].text.includes(`- ${CT}`)) && gateOf(hb.theirs[0].text.includes('and a plain line')) && verdictOf(hb.theirs[0].text.includes(`(${hb.gid})`)),
      'the wake report handed back after the clear: the cleared record\'s line reads the sentence, the other line and the head stay', hb.theirs[0] && hb.theirs[0].text);
    ok(!has(hb.disk), 'no word reached data/msg-stash.json', hb.disk.slice(0, 300));
    const hb2 = await handBack('restart', { restart: true });
    ok(hb2.mine[0].text === CT && !has(hb2.theirs[0].text) && !has(hb2.disk), 'a hand-back that lands on a FRESH process (the wrapper\'s queue outlives a restart) is judged the same — the judges are store-backed', { mine: hb2.mine[0], theirs: hb2.theirs[0] && hb2.theirs[0].text.slice(0, 200) });
    // CONTROL ①: the ladder without the judge at its write — the words come back through the hand-back
    const NEW_JUDGE = 'if (judgeEntry(entry)) log(';
    ok(CD_SRC.split(NEW_JUDGE).length === 2, 'the ladder judges an entry at its write once (the control removes exactly it)');
    const c1 = await handBack('ctl-unjudged', { cdMod: MUT.load(CD_REL, CD_SRC.replace(NEW_JUDGE, 'if (false) log('), 'handback-unjudged') });
    ok(gateOf(has(c1.mine[0])) && gateOf(has(c1.theirs[0].text)) && verdictOf(has(c1.disk)), 'NEGATIVE CONTROL: without the judge at the write, both hand-backs put the cleared words back in the queue and on disk', c1.disk.slice(0, 200));
    // CONTROL ②: the jobs judge blind to `clearedAt` — the job frame comes back with its words, the wake is still judged
    const NEW_JJ = 'if (j && j.clearedAt && (!reads || j.reclearedAt)) { cleared = true; break; }';
    ok(JB_SRC.split(NEW_JJ).length === 2, 'the jobs judge reads clearedAt once (the control blinds exactly it)');
    const c2 = await handBack('ctl-jobs-blind', { jbMod: MUT.load(JB_REL, JB_SRC.replace(NEW_JJ, 'if (false) { cleared = true; break; }'), 'handback-jobs-blind') });
    ok(gateOf(has(c2.mine[0].text)) && !has(c2.theirs[0].text), 'NEGATIVE CONTROL: a jobs judge blind to the clear keeps the job\'s words; the groups judge still takes the wake\'s', c2.mine[0].text.slice(0, 120));
    // CONTROL ③: the groups engine that never registers its judge — the wake comes back with its words
    const NEW_GJ = "if (deliver && typeof deliver.registerStashJudge === 'function') deliver.registerStashJudge(judgeHeldEntry);";
    ok(GE_SRC.split(NEW_GJ).length === 2, 'the groups engine registers its judge once (the control removes exactly it)');
    const c3 = await handBack('ctl-groups-unreg', { geMod: MUT.load(GE_REL, GE_SRC.replace(NEW_GJ, 'if (false) deliver.registerStashJudge(judgeHeldEntry);'), 'handback-groups-unregistered') });
    ok(gateOf(has(c3.theirs[0].text)) && !has(c3.mine[0].text), 'NEGATIVE CONTROL: a groups engine without its judge lets the wake\'s words back; the jobs judge still takes the notification\'s', c3.theirs[0].text.slice(0, 120));
  }
  // (f4b) A JOB CLEARED TWICE (lane-redact verify r4, reproduced): a recurring job keeps announcing after its first clear —
  // what it says BETWEEN the clears reads the sentence as its name yet carries words the second clear takes. f4's judge kept
  // every sentence-reading frame as "new output", and the in-flight rule compared with the FIRST clearedAt (a second clear
  // of an `already` record keeps it): a between-the-clears frame handed back after the second clear, and a delivery of a
  // between-the-clears event in flight during it, came back whole. The door now stamps `reclearedAt` on a record cleared
  // again; the judge fails closed for such a job (the frame carries no time), `stale` compares with the latest clear.
  {
    const DELIVER = require(path.join(ROOT, 'src/server/conversation-deliver.js'));
    const { renderOwnerNotify } = require(path.join(ROOT, 'src/job-model.js'));
    const M2 = 'SECOND-ROUND-9c1d';
    const has2 = (x) => (typeof x === 'string' ? x : J(x) || '').includes(M2);   // the second round's own marker
    const twice = (jbMod) => {
      const dir = path.join(DATA, 'reclear-' + Math.random().toString(36).slice(2, 8)); fs.mkdirSync(dir, { recursive: true });
      const ladder = DELIVER.create({ dataDir: dir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
      let sent = null, sentOpts = null;
      ladder.deliverToConversation = async (cid, text, opts) => { sent = String(text); sentOpts = opts; return { ok: true, lane: 'rpc-queue' }; };
      const jmx = bareJm(jbMod, { redactStash: (m, sc) => ladder.redactStash(m, sc) });
      jmx._rewriteSpills = () => {};
      ladder.registerStashJudge((e) => jmx.judgeHeldEntry(e));
      const job = jobRec('jb-0000ee41', { kind: 'cron', name: `mail digest ${MARK}`, state: 'up' });
      const once = jobRec('jb-0000ee42', { name: `digest ${MARK} once`, state: 'up' });
      jmx.jobs.set(job.id, job); jmx.jobs.set(once.id, once);
      const c1 = jmx.clearJobs([job.id, once.id], { by: 'owner', at: JT });
      // between the clears: the cron announces the mailbox again (queued in the codex wrapper); an event of it is in flight
      return (async () => {
        await ladder.deliverToConversation(ME_CID, renderOwnerNotify(job, { what: `announced: ${M2} — 3 new mails` }, { name: job.name }), { fromName: `Background Work · ${job.name}`, kind: 'notification' });
        const between = { text: sent, from: sentOpts.fromName };
        await ladder.deliverToConversation(ME_CID, renderOwnerNotify(once, { what: 'announced: fresh output' }, { name: once.name }), { fromName: `Background Work · ${once.name}`, kind: 'notification' });
        const onceFrame = { text: sent, from: sentOpts.fromName };
        const c2 = jmx.clearJobs([job.id], { by: 'owner', at: JT + 10 });   // the owner clears the cron AGAIN
        jmx._stashNotif(ME_CID, job, { what: `announced: ${M2} in flight`, at: JT + 5 }, 'not reachable');   // born between the clears, stashed after
        jmx._stashNotif(ME_CID, job, { what: 'announced: after both clears', at: JT + 20 }, 'not reachable');
        for (const f of [between, onceFrame]) { const n = ladder.restoreFrame(ME_CID, f.text, { kind: 'notification' }) || 0; if (!n) ladder.stashFor(ME_CID, { source: 'agent', kind: 'notification', fromName: f.from, text: f.text }); }
        ladder.flush();
        return { c1, c2, rec: jmx.jobs.get(job.id), between: between.text, q: ladder.stashEntries(ME_CID), held: jmx.pendingNotifs.get(ME_CID), disk: fs.readFileSync(path.join(dir, 'msg-stash.json'), 'utf8') };
      })();
    };
    const tw = await twice(require(path.join(ROOT, JB_REL)));
    ok(tw.c1.cleared.length === 2 && tw.c2.already.length === 1 && tw.rec.reclearedAt === JT + 10 && tw.rec.clearedAt === JT && gateOf(has2(tw.between)) && verdictOf(tw.between.includes(CT)),
      'setup: the cron cleared, a between-the-clears frame (its name the sentence, new words) queued, the cron cleared AGAIN (`already`, reclearedAt stamped, clearedAt the first)', { c2: tw.c2, reclearedAt: tw.rec.reclearedAt });
    ok(tw.q.length === 2 && tw.q[0].text === CT && tw.q[0].fromName === 'Background Work · ' + CT && !has2(tw.disk),
      'the between-the-clears frame handed back after the second clear is held as the sentence — nothing of the second round on disk', tw.q[0]);
    ok(verdictOf(tw.q[1].text.includes('announced: fresh output')), 'a job cleared ONCE keeps f4\'s rule: its sentence-reading frame (new output) is held as itself', tw.q[1] && tw.q[1].text);
    ok(tw.held.length === 2 && tw.held[0].text === CT && tw.held[1].text === 'announced: after both clears', 'the in-flight rule compares with the LATEST clear: an event born between the clears is held as the sentence, one born after both keeps its words', tw.held);
    // CONTROLS: the pre-r4 judge (a sentence-reading frame always kept), the door without the stamp (both judges blind)
    const NEW_JJ2 = 'if (j && j.clearedAt && (!reads || j.reclearedAt)) { cleared = true; break; }';
    const NEW_STAMP = 'if (j.clearedAt) { j.reclearedAt = at; liveChanged = true; }';
    ok(JB_SRC.split(NEW_JJ2).length === 2 && JB_SRC.split(NEW_STAMP).length === 2, 'the judge\'s re-clear clause and the stamp are present once (the controls swap exactly them)');
    const k1 = await twice(MUT.load(JB_REL, JB_SRC.replace(NEW_JJ2, 'if (j && j.clearedAt && !reads) { cleared = true; break; }'), 'reclear-judge-keeps-sentence-frames'));
    ok(gateOf(has2(k1.q[0].text)) && gateOf(has2(k1.disk)) && k1.held[0].text === CT, 'NEGATIVE CONTROL: a judge that keeps every sentence-reading frame puts the second round back in the queue and on disk', k1.q[0] && k1.q[0].text.slice(0, 120));
    const k2 = await twice(MUT.load(JB_REL, JB_SRC.replace(NEW_STAMP, 'if (false) { j.reclearedAt = at; liveChanged = true; }'), 'reclear-unstamped'));
    ok(gateOf(has2(k2.q[0].text)) && verdictOf(has2(k2.held[0].text)), 'NEGATIVE CONTROL: without the stamp both late copies of the second round come back whole (the judge and the in-flight rule)', { q: k2.q[0] && k2.q[0].text.slice(0, 80), held: k2.held[0] });
  }
  // (f2) a PUBLISHED service's port forward is labelled with its name — relabelled through the ports door it came from
  {
    // verify r8: `pfId` absent = the forward persisted and restored at boot before the job's next publish set the runtime-only
    // `_pfId` again (an adopted service's +8 s re-publish, a respawn, the await inside _ensurePublish) — found by its LABEL
    const drive5 = (Mod, { pfId = true } = {}) => {
      const labels = [];
      const pf = { list: () => [{ id: 'pf-__local__-8080', hostId: '__local__', remotePort: 8080, label: `service: ledger ${MARK}` }, { id: 'pf-__local__-9090', hostId: '__local__', remotePort: 9090, label: 'service: another job' }], forward: async (h, p, { label }) => { labels.push(`${h}:${p} ${label}`); } };
      const jmx = bareJm(Mod, { getPorts: () => pf });
      jmx._rewriteSpills = () => {};
      const job = jobRec('jb-0000ee10', { kind: 'service', name: `ledger ${MARK}`, state: 'up', publish: true, ports: [8080], ...(pfId ? { _pfId: 'pf-__local__-8080' } : {}) });
      jmx.jobs.set(job.id, job);
      const out = jmx.clearJobs([job.id], { by: 'owner', at: JT });
      return { out, labels };
    };
    const r5 = drive5(require(path.join(ROOT, JB_REL)));
    ok(r5.out.cleared.length === 1 && r5.labels.length === 1 && r5.labels[0] === `__local__:8080 service: ${CT}`, 'a published service\'s forward is relabelled with the sentence through pf.forward (the door that labelled it) — and ONLY its forward (another job\'s stays)', r5.labels);
    const r5b = drive5(require(path.join(ROOT, JB_REL)), { pfId: false });
    ok(r5b.labels.length === 1 && r5b.labels[0] === `__local__:8080 service: ${CT}`, 'verify r8: …found by its LABEL — a forward restored at boot before the job\'s next publish set `_pfId` is relabelled too', r5b.labels);
    const NEW_PF = "if (!svcLabels.has(rec.label)) continue;";
    ok(JB_SRC.split(NEW_PF).length === 2, 'the relabel rule is present once (the control swaps exactly it)');
    const PRE = MUT.load(JB_REL, JB_SRC.replace(NEW_PF, 'continue;'), 'forward-label-kept');
    ok(drive5(PRE).labels.length === 0, 'NEGATIVE CONTROL: without the relabel the forward keeps `service: <the cleared name>`');
    const PRE_PFID = "      for (const rec of (pf && pf.list && pf.list()) || []) {\n          if (!svcLabels.has(rec.label)) continue;";
    ok(JB_SRC.split(PRE_PFID).length === 2, 'the label walk is present once (the r8 control swaps it for the pre-r8 `_pfId` lookup)');
    const PRE8 = MUT.load(JB_REL, JB_SRC.replace(PRE_PFID, "      for (const rec of ((pf && pf.list && pf.list()) || []).filter((f) => liveHits.some((j) => gone.has(j.id) && j._pfId === f.id))) {\n          if (!svcLabels.has(rec.label)) continue;"), 'forward-by-runtime-id');
    ok(drive5(PRE8).labels.length === 1 && drive5(PRE8, { pfId: false }).labels.length === 0, 'NEGATIVE CONTROL (verify r8): the pre-r8 lookup by the runtime-only `_pfId` relabels a live one and misses the forward restored at boot (it keeps `service: <the cleared name>`)');
  }
  // (f2b) THE LABEL DOOR'S PRECISION (lane-redact verify r9, the revert table's second look at r8 ②): job names are not
  // unique — a second, NOT cleared service with the SAME name publishes its own forward (another port, the same label). The
  // label walk relabelled it too: that job's Ports row read the cleared sentence though nobody cleared it (until its next
  // publish). A forward whose port a live job of that name still publishes is that job's — kept; an orphan forward with the
  // cleared name (no live owner) still goes (fail closed).
  {
    const driveSame = (Mod) => {
      const labels = [];
      const pf = { list: () => [
        { id: 'pf-__local__-8080', hostId: '__local__', remotePort: 8080, label: `service: ledger ${MARK}` },
        { id: 'pf-__local__-8181', hostId: '__local__', remotePort: 8181, label: `service: ledger ${MARK}` },
        { id: 'pf-__local__-8282', hostId: '__local__', remotePort: 8282, label: `service: ledger ${MARK}` },
      ], forward: async (h, p, { label }) => { labels.push(`${h}:${p} ${label}`); } };
      const jmx = bareJm(Mod, { getPorts: () => pf });
      jmx._rewriteSpills = () => {};
      const a = jobRec('jb-0000ee11', { kind: 'service', name: `ledger ${MARK}`, state: 'up', publish: true, ports: [8080] });
      const b = jobRec('jb-0000ee12', { kind: 'service', name: `ledger ${MARK}`, state: 'up', publish: true, ports: [8181] });
      jmx.jobs.set(a.id, a); jmx.jobs.set(b.id, b);
      const out = jmx.clearJobs([a.id], { by: 'owner', at: JT });
      return { out, labels: labels.sort(), bName: jmx.jobs.get(b.id).name };
    };
    const rs = driveSame(require(path.join(ROOT, JB_REL)));
    ok(rs.out.cleared.length === 1 && gateOf(has(rs.bName)) && J(rs.labels) === J([`__local__:8080 service: ${CT}`, `__local__:8282 service: ${CT}`]), 'verify r9: the cleared service\'s forward goes, an ORPHAN forward with its name goes (fail closed) — and a second, NOT cleared service of the SAME name keeps its own forward\'s label (its port is its)', rs.labels);
    const NEW_KEEP = 'if (sameNameLive(rec)) continue;';
    ok(JB_SRC.split(NEW_KEEP).length === 2, 'the same-name keep rule is present once (the control drops exactly it)');
    const PREK = MUT.load(JB_REL, JB_SRC.replace(NEW_KEEP, ''), 'forward-label-same-name');
    ok(driveSame(PREK).labels.length === 3, 'NEGATIVE CONTROL (verify r9): the label-only walk relabels the uncleared same-name service\'s forward too');
  }
  // (f2c) THE LADDER STASH DOOR'S PRECISION (lane-redact verify r9, the sibling of (f2b)): the clear rewrites every ladder
  // stash entry FILED UNDER the cleared job's name — a second, NOT cleared job of the same name notifying the same codex
  // conversation had its undelivered notification replaced by the sentence (the agent never received it). An entry names its
  // job by id (`… (jb-…): …`): one naming only jobs that were NOT cleared is theirs — kept; one naming a cleared job, or no
  // job at all, still goes (fail closed).
  {
    const DELIVER = require(path.join(ROOT, 'src/server/conversation-deliver.js'));
    const driveLadder = (Mod) => {
      const ldir = fs.mkdtempSync(path.join(DATA, 'ladder-same-'));
      const ladder = DELIVER.create({ dataDir: ldir, peerMsg: null, getHosts: () => null, getConvIndex: () => null, serverSetting: () => undefined, activeSessions: new Map(), emitPeerCard: () => {}, log: () => {} });
      const FROM = `Background Work · ledger ${MARK}`;
      ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: FROM, text: `[VibeSpace Background Work] task "ledger ${MARK}" (jb-0000ee31): announced: ${MARK} cleared one` });
      ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: FROM, text: `[VibeSpace Background Work] task "ledger ${MARK}" (jb-0000ee32): announced: the other one` });
      ladder.stashFor('codex-owner', { source: 'agent', kind: 'notification', fromName: FROM, text: `announced: ${MARK} with no id` });
      const jmx = bareJm(Mod, { redactStash: (m, sc) => ladder.redactStash(m, sc) });
      jmx._rewriteSpills = () => {};
      jmx.jobs.set('jb-0000ee31', jobRec('jb-0000ee31', { name: `ledger ${MARK}` }));
      jmx.jobs.set('jb-0000ee32', jobRec('jb-0000ee32', { name: `ledger ${MARK}` }));
      jmx.clearJobs(['jb-0000ee31'], { by: 'owner', at: JT });
      return ladder.drainStash('codex-owner').map((e) => e.text);
    };
    const q = driveLadder(require(path.join(ROOT, JB_REL)));
    ok(q.length === 3 && q[0] === CT && gateOf(/\(jb-0000ee32\): announced: the other one$/.test(q[1])) && q[2] === CT, 'verify r9: the cleared job\'s held entry goes, an entry naming no job goes (fail closed) — and a NOT cleared job of the SAME name keeps its undelivered notification', q);
    const NEW_OTHER = ' && !otherJobsOnly(e) ?';
    ok(JB_SRC.split(NEW_OTHER).length === 2, 'the other-jobs keep rule is present once (the control drops exactly it)');
    const PREL = MUT.load(JB_REL, JB_SRC.replace(NEW_OTHER, ' ?'), 'ladder-stash-same-name');
    ok(verdictOf(driveLadder(PREL).every((t) => t === CT)), 'NEGATIVE CONTROL (verify r9): the name-only rule replaces the uncleared same-name job\'s notification with the sentence too');
  }
  // (f5) A JOB'S NAME IN A CHANNEL WITHDRAWAL (lane-redact verify r9, the alias pass): a Background Work job (jbt_) may withdraw
  // its owner conversation's draft; with that conversation NOT running the route built the withdrawing principal as
  // `{kind: 'agent', id: <the conversation>, name: <the JOB's name>}` and the engine stores `withdrawal.by.name` on the
  // outbox proposal (data/channels/outbox — every client's outbox broadcast, GET /api/channels/outbox) — a derived copy of
  // the job's words no door of the job's clear reaches. The job speaks FOR its conversation: the principal carries its id
  // and no name (the engine falls back to the draft's own drafter name).
  {
    const TOK = 'jbt_r9withdraw', WD = 'jb-0000ee20';
    const wj = jobRec(WD, { name: `withdrawer ${MARK}`, tokenHash: require('node:crypto').createHash('sha256').update(TOK).digest('hex') });
    jm.jobs.set(WD, wj);
    const seen = [];
    const stubCh = { listFor: () => [], withdrawProposal: async (a) => { seen.push(a); return { ok: true, proposal: { id: a.proposalId, state: 'withdrawn' } }; } };
    const drive = async (Mod) => {
      const A = fakeApp();
      Mod.setupAgentRoutes({ app: A.app, activeSessions: new Map(), tasks, sessionStatus, SessionStatusManager, userTodos, sessionStatusKey, serverSetting: () => undefined, scheduleCtxSync: () => {}, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jm, getRecordClear: () => recordClear, getChannels: () => stubCh });
      seen.length = 0;
      const r = await A.call('POST', '/api/agent/channels/proposals/:id/withdraw', { params: { id: 'p-r9' }, headers: asAgent(TOK), body: { why: 'wrong thread' } });
      return { r, by: seen[0] && seen[0].by };
    };
    const w = await drive(require(path.join(ROOT, 'src/agent-routes.js')));
    ok(w.r.status === 200 && gateOf(w.by) && w.by.kind === 'agent' && w.by.id === ME_CID && !has(J(w.by)), 'verify r9: a job withdrawing its (not running) owner conversation\'s draft speaks as that conversation — its id, never the job\'s NAME (the engine stores the principal on the outbox proposal: a copy of the job\'s words no clear reaches)', { status: w.r.status, by: w.by && { kind: w.by.kind, id: w.by.id, name: w.by.name } });
    const AR_REL = 'src/agent-routes.js', AR_SRC = fs.readFileSync(path.join(ROOT, AR_REL), 'utf8');
    // its groups and the ones above come from the one reader of a stopped conversation (row B-96a4), by the name it has now
    const NEW_BY = "{ kind: 'agent', id: who.now, name: null, ...stoppedCallerGroups(who) }";
    ok(AR_SRC.split(NEW_BY).length === 2, 'the job caller\'s principal is built once, nameless (the control swaps exactly it)');
    const PRE = MUT.load(AR_REL, AR_SRC.replace(NEW_BY, "{ kind: 'agent', id: require('./task-membership.js').ownerBorn(who.job.owner), name: (who.job && who.job.name) || null, ...stoppedCallerGroups(who) }"), 'withdraw-names-job');
    const c = await drive(PRE);
    ok(c.r.status === 200 && gateOf(c.by) && verdictOf(has(String(c.by.name || ''))), 'NEGATIVE CONTROL (verify r9): the pre-fix route hands the engine the job\'s name as the withdrawing principal\'s', c.by && c.by.name);
    // 主开发 r16197: its owner conversation goes on under another id (src/jobs.js followNames): the job speaks to a channel under the PRESENT one, where the grants went; the pre-fix route names the one it was made under
    jm.jobs.set(WD, { ...wj, owner: { ...jobOwner, conversation: { id: OTHER_CID }, namedAt: 2, was: [ME_CID], wasAt: [2] } });
    const went = await drive(require(path.join(ROOT, 'src/agent-routes.js'))), wentPre = await drive(PRE);
    ok(gateOf(went.r.status === 200 && wentPre.r.status === 200) && went.by.id === OTHER_CID && went.by.name === null && verdictOf(wentPre.by.id === ME_CID), 'a job whose conversation has another id by now withdraws as the present one (RED, the pre-fix route: as an id nobody has, which no grant of a channel names)', { now: went.by && went.by.id, pre: wentPre.by && wentPre.by.id });
    jm.jobs.delete(WD);
  }
  // (g) the job's ask lifecycle closes a CLEARED ask item too (resolveByJob told the ask apart by its words)
  {
    const it = userTodos.add(ME, { i18n: { text: { key: '{name} needs your input', params: { name: 'asker3' } } }, jobId: 'jb-0000ee08', jobFact: 'ask', origin: 'jobs', by: 'agent' });
    userTodos.clearItems([it.id], { by: 'owner' });
    const n = userTodos.resolveByJob('jb-0000ee08');
    ok(n === 1 && userTodos.get(it.id).status === 'done', 'an answered / expired / withdrawn panel resolves the job\'s ask item even after the owner cleared its words', userTodos.get(it.id));
    const NEW_ASK = "if (onlyAsk && !it.clearedAt && it.jobFact !== 'ask') continue;";   // lane job-notify-user r3: the ask is told apart by its FACT
    ok(UT_SRC.split(NEW_ASK).length === 2, 'the ask rule is present once (the control swaps exactly it)');
    // the control is the WORDS rule with no cleared exemption (pre verify-r3): a cleared item says the sentence, never «needs your input»
    const PRE = MUT.load(UT_REL, anchored(UT_SRC, NEW_ASK, "if (onlyAsk && !/needs your input/.test(it.text)) continue;", 'ask-by-words-only'), 'ask-by-words-only');
    const dir = path.join(DATA, 'ut-pre'); fs.mkdirSync(dir, { recursive: true });
    const ut = new PRE.UserTodoManager({ dataDir: dir, onChange: () => {}, expirySweepMs: 0 });
    const it2 = ut.add(ME, { i18n: { text: { key: '{name} needs your input', params: { name: 'asker4' } } }, jobId: 'jb-0000ee09', jobFact: 'ask', origin: 'jobs', by: 'agent' });
    ut.clearItems([it2.id], { by: 'owner' });
    ok(ut.resolveByJob('jb-0000ee09') === 0 && ut.get(it2.id).status === 'open', 'NEGATIVE CONTROL: the pre-r3 rule leaves the cleared ask open forever after the answer');
    try { ut.stop(); } catch { }
  }
  // (h) row B-dffb: WHO REMOVES A JOB SAYS WHAT GOES WITH IT, over the two doors and the real tray. An agent's removal closes the job's question
  // alone (it is moot); what the job told its person stays open until they close it. The person's own removal closes all of it
  {
    const KEY = 'claude:c0c00000-0000-4000-8000-00000000c003', JM_REL = 'src/jobs.js', JM_SRC = fs.readFileSync(path.join(ROOT, JM_REL), 'utf8');
    const FACTS = ['ask', 'end:failed:error', 'parked', 'missed', 'fire'], KEPT = 'end:failed:error parked missed fire';
    const removed = async (id, press) => {
      jm.jobs.set(id, jobRec(id, { state: 'failed', runs: [{ ...run(JT, 'made up'), exit: 1, cause: 'error' }] }));
      const items = FACTS.map((fact) => userTodos.add(KEY, { i18n: { text: { key: '{name} needs your input', params: { name: `${fact} of ${id}` } } }, jobId: id, jobFact: fact, origin: 'jobs', by: 'agent' }));
      const r = await landed(press(id)), t1 = Date.now();
      while (userTodos.get(items[0].id).status === 'open' && Date.now() - t1 < 8000) await landed(new Promise((z) => setTimeout(z, 5)));   // the question closes on both roads: the removal's landing is over
      const open = items.map((i) => userTodos.get(i.id)).filter((i) => i.status === 'open').map((i) => i.jobFact).join(' ');
      userTodos.resolveByJob(id, { onlyAsk: false });   // the next scene's tray starts empty of this one
      return { status: r.status, gone: !jm.jobs.has(id), open };
    };
    const agent = (id) => AG.call('POST', '/api/agent/jobs/:ref/:act', { params: { ref: id, act: 'rm' }, headers: asAgent('vsst_me') });
    const person = (id) => JOBS_APP.call('POST', '/api/jobs/:id/:act', { params: { id, act: 'rm' } });
    const byAgent = await removed('jb-0000ee30', agent), byPerson = await removed('jb-0000ee31', person);
    ok(byAgent.status === 200 && byAgent.gone && byAgent.open === KEPT, 'B-dffb: an agent removes a job: its question closes; its end, its park, its missed time and its reminder stay open for the person', byAgent);
    ok(byPerson.status === 200 && byPerson.gone && byPerson.open === '', 'B-dffb: the person removes one: every item of it closes', byPerson);
    const PRE = MUT.load(JM_REL, anchored(JM_SRC, 'this.d.resolveJobAsk(job.id, { onlyAsk: !byUser })', 'this.d.resolveJobAsk(job.id, { onlyAsk: false })', 'removal-closes-all'), 'removal-closes-all');
    jm.rm = PRE.JobManager.prototype.rm;
    let pre; try { pre = await removed('jb-0000ee32', agent); } finally { delete jm.rm; }
    ok(pre.status === 200 && pre.gone && pre.open === '', 'NEGATIVE CONTROL: the rule before it (in a copy) lets an agent\'s removal take every notice away unread', pre);
  }
}

// ── §5 GROUP MESSAGES ──
console.log('§5 agent-group messages');
{
  const made = await groups.create({ by: G.OWNER, name: 'finance', members: [ME_CID, OTHER_CID], quiet: true, consent: () => ({ ok: true }) });
  ok(verdictOf(made.ok), 'setup: a group of two agents + the owner', made);
  const gid = made.group.id;
  const m1 = await groups.post({ group: gid, from: ME_CID, text: `pasting ${MARK}: the CFO wrote …` });
  const m2 = await groups.post({ group: gid, from: OTHER_CID, text: 'thanks, noted' });
  const m3 = await groups.post({ group: gid, from: ME_CID, text: `and the attachment of ${MARK}` });
  ok(gateOf(m1.ok) && gateOf(m2.ok) && verdictOf(m3.ok), 'setup: three messages (two carry the marker; the newest is one of them)');
  const unreadBefore = groups.list().find((g) => g.id === gid).unread;
  const logPath = gStore.logPath('groups', gid);
  const lines0 = fs.readFileSync(logPath, 'utf8').trim().split('\n').length;
  const nB = gBroadcasts.length;
  const vids = [m1.message.vendorId, m3.message.vendorId];
  const r = await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: vids.map((v) => ({ kind: 'group-message', groupId: gid, id: v })) } });
  ok(r.status === 200 && r.body.cleared === 2, 'the owner clears both messages', r.body);
  const lines = fs.readFileSync(logPath, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  const repl = lines.slice(lines0);
  ok(repl.length === 2 && verdictOf(repl.every((x) => x.raw.kind === 'cleared' && vids.includes(x.raw.of) && x.raw.by === 'owner' && x.text === '' && /^gx-/.test(x.vendorId))), 'the APPEND-ONLY log gains one REPLACEMENT record per clear ({kind:"cleared", of, by}) — nothing rewritten', repl);
  ok(verdictOf(lines.slice(0, lines0).some((x) => has(x.text))), 'THE ORIGINAL LINE STAYS ON DISK: a group log is never rolled or trimmed, so no compaction runs — every reader applies the replacement (documented, not hidden)');
  const gr = gStore.groups.live().groups[gid];
  ok(gateOf(gr.cleared) && gateOf(gr.cleared[m1.message.vendorId]) && gateOf(gr.cleared[m3.message.vendorId]) && gr.lastText === CT && gr.lastCleared === true && gr.lastAt === m3.message.at, 'groups.json: the cleared INDEX, lastText = the sentence (the newest was cleared), lastAt unmoved (a clear is not activity)');
  const read = await groups.readPage({ by: G.OWNER, group: gid, limit: 50 });
  ok(gateOf(read.ok) && !has(read.records) && read.records.filter((x) => x.clearedAt).length === 2 && !read.records.some((x) => x.raw && x.raw.kind === 'cleared') && J(read.records.map((x) => x.vendorId)) === J(lines.slice(0, lines0).map((x) => x.vendorId)), 'read (the owner\'s window, `vibespace-msg read`): the records cleared in place, the replacements never shown, the order kept');
  const page = await groups.readPage({ by: G.OWNER, group: gid, limit: 50, before: m3.message.at });
  ok(gateOf(page.ok) && !has(page.records) && verdictOf(page.records.find((x) => x.vendorId === m1.message.vendorId).clearedAt), 'a PAGE that does not reach the replacement records still shows the clear (the index)');
  const via = await AG.call('GET', '/api/agent/msg/read', { headers: asAgent('vsst_other'), query: { group: gid } });
  ok(via.status === 200 ? !has(via.body) : true, 'the agents\' read route carries no marker', via.status);
  ok(groups.list().find((g) => g.id === gid).unread === unreadBefore, 'the owner\'s unread count is unchanged (a replacement record is not a message)');
  const rep = groups.reportsForTurn(OTHER_CID, { budget: 4096 });
  ok(!has(rep.text) && (rep.text === '' || verdictOf(rep.text.includes(CT))), 'the next-turn report to the other member carries no marker', rep.text.slice(0, 300));
  const bc = gBroadcasts.slice(nB).filter((m) => m.type === 'channel-groups-updated' && Array.isArray(m.cleared));
  ok(bc.length === 1 && bc[0].cleared.length === 2 && gateOf(bc[0].cleared.every((c) => c.groupId === gid && c.record.clearedAt && !has(c.record))) && !has(bc[0].groups), 'ONE broadcast carrying the cleared records (a window patches its rows in place) and the group list without the marker', bc.map((m) => m.cleared));
  const audit = gStore.auditTail({ limit: 20 }).filter((a) => a.kind === 'clear');
  ok(audit.length === 1 && J(audit[0].recordIds.slice().sort()) === J(vids.slice().sort()) && !has(audit[0]), 'the channels audit log gains ONE clear row — ids and who, no words', audit);
  const m4 = await groups.post({ group: gid, from: OTHER_CID, text: `other agent quoting ${MARK}` });
  const own = await recordClear.clear({ kind: 'group-message', groupId: gid, id: m2.message.vendorId }, { caller: { role: 'agent', keys: [OTHER], conversationId: OTHER_CID, by: OTHER } });
  const notOwn = await recordClear.clear({ kind: 'group-message', groupId: gid, id: m4.message.vendorId }, { caller: { role: 'agent', keys: [ME], conversationId: ME_CID, by: ME } });
  ok(gateOf(own.ok) && own.cleared === 1 && !notOwn.ok && notOwn.code === 'not_yours', 'through the ONE entry point an agent clears its own message and is refused another member\'s', [own, notOwn]);
  ok(!(await recordClear.clear({ kind: 'group-message', groupId: gid, id: 'gm-nope' }, { caller: { role: 'owner' } })).ok, 'an unknown vendorId is not_found');
  const lastRec = await groups.post({ group: gid, from: ME_CID, text: 'a new line' });
  ok(gateOf(lastRec.ok) && !gStore.groups.live().groups[gid].lastCleared && gStore.groups.live().groups[gid].lastText === 'a new line', 'a new message takes the last line back (lastCleared goes)');
  // A PAGE OF 50 STAYS 50 under 60 clears (the replacement records never eat a page)
  const big = await groups.create({ by: G.OWNER, name: 'busy', members: [ME_CID, OTHER_CID], quiet: true, consent: () => ({ ok: true }) });
  const bvids = [];
  for (let k = 0; k < 70; k++) { const p = await groups.post({ group: big.group.id, from: ME_CID, text: `m${k} ${MARK}` }); bvids.push(p.message.vendorId); }
  const r60 = await OWNER_APP.call('POST', '/api/records/clear-many', { body: { items: bvids.slice(10).map((v) => ({ kind: 'group-message', groupId: big.group.id, id: v })) } });
  const p50 = await groups.readPage({ by: G.OWNER, group: big.group.id, limit: 50 });
  ok(r60.body.cleared === 60 && p50.records.length === 50 && gateOf(p50.records.every((x) => x.clearedAt)) && verdictOf(p50.records.every((x) => !x.raw || x.raw.kind !== 'cleared')), 'a batch of 60 in one request (the log read once), and the newest page is still FIFTY records, all cleared — no replacement ate a slot', { cleared: r60.body.cleared, n: p50.records.length });
}

// ── §5b A LAYOUT RECORD KEEPS NO RECORD'S WORDS (verify r5, reproduced in chrome by test-record-clear-client) ──
// The Job input window's title names its job; the layout record carried it to data/layouts.json, every rollback point,
// every other client (the relayed layout-sync frame) and GET /api/layouts — a desktop record nobody re-saved after a clear
// kept a cleared job's name on disk and served it. The ONE write choke point (writeLayouts) and the first read keep such a
// window's title as its generic one. The REAL persistence module over its own data dir; a pre-r5 copy is the control.
console.log('§5b a layout record keeps no record\'s words (the Job input window\'s title; verify r5)');
{
  const P_REL = 'src/routes/persistence.js', P_SRC = fs.readFileSync(path.join(ROOT, P_REL), 'utf8');
  const tick = () => new Promise((r) => setImmediate(() => setImmediate(r)));
  const JOBWIN = (winId, title) => ({ winId, type: 'job-interact', title, openSpec: { action: 'openJobInteract', jobId: 'jb-5b000001' } });
  const LOGWIN = (winId) => ({ winId, type: 'task', title: 'census — Log', openSpec: { action: 'openTaskLog', taskId: 'T-x', tab: 'activity' } });
  const drive = async (mod, tag) => {
    const dir = path.join(DATA, 'layouts-' + tag); fs.mkdirSync(dir, { recursive: true });
    // what an older build wrote: a Job input window naming its job on the active desktop AND on another desktop AND in a named preset
    fs.writeFileSync(path.join(dir, 'layouts.json'), J({ current: null, customGrids: [], desktopMeta: [{ id: 'd1', name: 'D1' }, { id: 'd2', name: 'D2' }],
      desktops: { d1: { autoSave: { windows: [JOBWIN('w1', `digest ${MARK} — needs your input`), LOGWIN('w2')] } }, d2: { autoSave: { windows: [JOBWIN('w3', `digest ${MARK} — needs your input`)] } } },
      saved: { mine: { windows: [JOBWIN('w4', `digest ${MARK} — needs your input`)] } } }, null, 2));
    const { router, setup } = mod;
    setup({ writer: landingWriter(), dataDir: dir, wss: { clients: new Set() }, WS_OPEN: 1, getSyncStore: () => null, activeSessions: new Map(), auth: null });
    const r = {};
    const first = router.readLayouts();
    r.read = J(first);
    // THE WS layout-sync PATTERN (ws-handler.js): the record is a SHALLOW copy of the client's state, then written, then the
    // client's state is relayed to every other client — the relayed windows are the objects the choke point saw
    const state = { windows: [JOBWIN('w5', `digest ${MARK} — needs your input`), LOGWIN('w6')] };
    first.desktops.d1.autoSave = { ...state, updatedAt: Date.now() };
    router.writeLayouts(first);
    r.relayed = J({ type: 'layout-sync', desktopId: 'd1', state });
    await tick(); await tick();
    router.flushLayouts();
    r.disk = fs.readFileSync(path.join(dir, 'layouts.json'), 'utf8');
    r.history = (router.listLayoutHistory() || []).map((h) => fs.readFileSync(path.join(dir, 'layout-history', h.id), 'utf8')).join('\n');
    r.historyCount = (router.listLayoutHistory() || []).length;
    r.titles = [...r.disk.matchAll(/"title": "([^"]*)"/g)].map((m) => m[1]);
    return r;
  };
  const PM = require(path.join(ROOT, P_REL));
  const real = await drive(PM, 'real');
  ok(!has(real.read), 'the FIRST READ of a file an older build wrote serves no word — GET /api/layouts reads this (the active desktop, another desktop, a named preset)', real.read.slice(0, 300));
  ok(!has(real.relayed), 'the relayed layout-sync frame (what every other client receives and caches per desktop) carries the generic title', real.relayed);
  ok(!has(real.disk) && real.titles.filter((x) => x === 'Job input').length === 3 && verdictOf(real.titles.includes('census — Log')), 'data/layouts.json on disk: every Job input window keeps the generic title "Job input"; another window\'s title untouched', real.titles);
  ok(real.historyCount >= 1 && !has(real.history), `a rollback point (${real.historyCount}) — here written from the older file on disk, the choke point's disk belt — holds no word`, real.history.slice(0, 200));
  ok(J(PM.WORDLESS_TITLES) === J({ openJobInteract: 'Job input' }) && PM.wordlessTitles({ a: [{ title: 'x', openSpec: { action: 'constructor' } }] }) === 0 && PM.wordlessTitles(null) === 0, 'WORDLESS_TITLES names the one window whose title carries a record\'s words; a prototype key or a non-tree is never touched');
  // NEGATIVE CONTROL: the choke point as it was before r5 (no strip) — the words go to disk, to the relayed frame and to the first read
  const PRE_SRC = P_SRC.replace('    wordlessTitles(data);\n    try {', '    try {').replace("    if (wordlessTitles(_layoutsCache)) { if (_layoutsSaveTimer) clearTimeout(_layoutsSaveTimer); _layoutsSaveTimer = setTimeout(flushLayouts, 500); }\n", '').replace('      wordlessTitles(snap); // a rollback point is a layout record too (the disk belt above may read what an older build wrote)\n', '');
  ok(PRE_SRC !== P_SRC && (PRE_SRC.match(/wordlessTitles\(/g) || []).length === 3, 'the control removes exactly the three calls (the helper stays defined)');
  const pre = await drive(MUT.load(P_REL, PRE_SRC, 'layout-titles-keep-words'), 'pre');
  ok(gateOf(has(pre.read)) && gateOf(has(pre.relayed)) && gateOf(has(pre.disk)) && verdictOf(has(pre.history)), 'NEGATIVE CONTROL: the pre-r5 choke point serves the words on the first read, relays them, writes them to disk and into a rollback point — the legs above would go red', { read: has(pre.read), relayed: has(pre.relayed), disk: has(pre.disk), history: has(pre.history) });
}

// ── §6 THE JOURNAL ──
console.log('§6 the journal');
{
  const lines = journal.filter((l) => l.startsWith('[clear]'));
  const receipts = lines.filter((l) => !/ — FAILED/.test(l));
  ok(receipts.length >= 8 && gateOf(receipts.every((l) => / — \d+ cleared by (owner|claude:|codex:)/.test(l))) && verdictOf(lines.some((l) => / — FAILED/.test(l))), `every clear wrote its journal line (${receipts.length}): the kind, the container, the count, who (the owner, or the agent's session key — claude: / codex:) — and the planted archive failure its FAILED line`, lines.filter((l) => !/ — \d+ cleared by (owner|claude:|codex:)/.test(l)));
  ok(!lines.some(has) && !journal.some((l) => l.startsWith('[clear]') && l.includes(CT)), 'NO journal line carries a word of what was cleared (ids and counts only)', lines.filter(has));
}

// ── §7 WIRING PINS ──
console.log('§7 wiring pins');
{
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  // each line cut at its first `//` OUTSIDE a string (a pin must be satisfied by CODE, never by a
  // trailing note — the 2.369.134 lesson); a scan per line, quotes and escapes tracked
  const cut = (l) => { let q = null; for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; } if (c === '"' || c === "'" || c === '`') q = c; else if (c === '/' && l[i + 1] === '/') return l.slice(0, i); } return l; };
  const strip = (s) => s.split('\n').map(cut).join('\n');
  const server = strip(read('server.js'));
  ok(gateOf(/require\('\.\/src\/server\/record-clear\.js'\)\.create\(\{ tasks, userTodos, sessionStatus, getJobs: jobsWiring\.getJobs, getGroups: \(\) => channelsWiring\.groups, getChannels: \(\) => channelsWiring\.channels, getHandover: \(\) => stashView, getDeliver: \(\) => deliver \}\)/.test(server)) && gateOf(/registerRecordClearRoutes\(app, \{ recordClear \}\)/.test(server)) && verdictOf(/getRecordClear: \(\) => recordClear[, ][^\n]*\}\)/.test(server)), 'server.js builds the ONE entry point over the five stores — and the two copies of held words a clear waits for (the hand-over memory, the messages waiting for conversations: B-574d) — registers the owner routes and hands it to the agent routes');
  const routes = strip(read('src/routes/records-clear.js'));
  ok((routes.match(/if \(isAgentBearer\(req\)\) return fail\(res, RC\.refuse\('agent_forbidden'\)\);/g) || []).length === 2, 'both owner routes refuse an agent token FIRST');
  for (const [f, re] of [
    ['src/task-groups.js', /applyClear\(p, \{ kind: 'activity', by, at \}\)/], ['src/user-todos.js', /applyClear\(item, \{ kind: 'todo', by, at \}\)/],
    ['src/session-status.js', /applyClear\(h, \{ kind: 'status', by, at \}\)/], ['src/jobs.js', /applyClear\(j, \{ kind: 'job', by, at \}\)/],
    ['src/server/groups-engine.js', /const out = RC\.foldClears\(read, g && g\.cleared\)/],
  ]) ok(verdictOf(re.test(strip(read(f)))), `${f}: its door goes through the PURE module`);
  for (const [f, re] of [
    ['src/lib/task-log.js', /clearRecords\(rows\)/], ['src/lib/user-todos-panel.js', /model\.menuFor\(row\.dataset\.id\)/], ['src/lib/inbox-window.js', /model\.menuFor\(id\)/],
    ['src/lib/session-props.js', /kind: 'status', sessionKey: hist\.key/], ['src/lib/jobs-panel.js', /kind: 'job', id: j\.id/], ['src/lib/channel-window.js', /kind: 'group-message', groupId, id: rec\.vendorId/],
  ]) ok(verdictOf(re.test(strip(read(f)))), `${f}: offers "Clear content…" through the ONE client path`);
  const ui = strip(read('src/lib/record-clear-ui.js'));
  ok(gateOf(/createModalShell\(/.test(ui)) && !/\bconfirm\(/.test(ui.replace(/confirmClear|confirm-/g, '')) && verdictOf(/textContent = w \?/.test(ui)), 'the ONE confirm dialog: createModalShell, no native confirm, the record\'s words as TEXT');
}

// ── lane lg-store-writes, the U4/U5 cure: THE CLEAR WAITS ONCE FOR THE STORES IT TOUCHED, ITS ANSWER RIDES THE STORE'S OWN SETTLE ──
// (U5 reader 2's should 2: one wait per container, one after another, cost K writes; reader 3's should 2: nothing tested the
// clear's notOnDisk; 主开发's as-if-must: the answer at the hub's stop — the exit's flush settles the store, the process
// leaves in that run, so the route answers INSIDE the settle, never a microtask later)
console.log('U4/U5 cure: a clear waits ONCE for its stores; its answer goes out inside the store\'s settle, carrying notOnDisk');
{
  const sceneU = async (Routes, route = '/api/records/clear-many') => {
    const waits = []; let settle = null;
    const fakeTasks = { clearProgress: (gid, ids) => ({ cleared: ids.slice(), already: [], unknown: [], refused: [] }), persisted: (answer) => { waits.push('tasks'); settle = answer; return new Promise(() => { }); } };
    const rcU = ORCH.create({ tasks: fakeTasks, log: () => { } });
    const app = { routes: {}, post(p0, h) { this.routes[p0] = h; } };
    Routes.registerRecordClearRoutes(app, { recordClear: rcU });
    let out = null;
    const res = { headersSent: false, status() { return this; }, json(o) { out = o; this.headersSent = true; return this; } };
    const items = ['T-u45-1', 'T-u45-2', 'T-u45-3'].map((g, i) => ({ kind: 'activity', groupId: g, id: 'P-u45' + i }));
    const pr = app.routes[route]({ headers: {}, body: route.endsWith('clear-many') ? { items } : items[0] }, res);
    for (let k = 0; k < 50 && !settle; k++) await new Promise((r) => setImmediate(r));
    const before = out;
    if (settle) settle(false);   // the store's write did not land inside its bound (or the exit left it)
    const inRun = out;           // read in the SAME run as the store's settle — where the hub's exit calls process.exit
    for (let k = 0; k < 5; k++) await new Promise((r) => setImmediate(r));
    return { waits, before, inRun, later: out, pr };
  };
  const u = await sceneU({ registerRecordClearRoutes });
  ok(u.waits.length === 1 && u.before === null, 'a clear-many over THREE Task Groups waits ONCE for the store (never one write per group, one after another) — and is not answered while it is owed', { waits: u.waits, before: u.before });
  ok(gateOf(u.inRun) && u.inRun.ok === true && u.inRun.cleared === 3 && u.inRun.notOnDisk === true, 'its answer goes out INSIDE the store\'s settle (the exit\'s flush answers it before the process leaves) and carries notOnDisk — the page says it', u.inRun);
  const u1 = await sceneU({ registerRecordClearRoutes }, '/api/records/clear');
  ok(u1.waits.length === 1 && u1.before === null && gateOf(u1.inRun) && u1.inRun.ok === true && u1.inRun.cleared === 1 && u1.inRun.notOnDisk === true, 'the ONE-record clear (/api/records/clear) rides the same road: not answered while owed, answered inside the settle with notOnDisk (the route dropped it before the cure)', { waits: u1.waits, before: u1.before, inRun: u1.inRun });
  const RSRC = fs.readFileSync(path.join(ROOT, 'src/routes/records-clear.js'), 'utf8');
  const aNew = "      await recordClear.clearMany(Array.isArray(items) ? items.map(itemOf) : items, { caller: OWNER, answer: (r) => { try {\n        if (!r.ok) return void fail(res, r);\n";
  const iEnd = RSRC.indexOf("      } catch { } } });   // the same road as /api/records/clear (the U4/U5 cure)\n");
  ok(RSRC.split(aNew).length === 2 && iEnd > 0, 'U4/U5 cure ANCHOR: the clear-many route\'s answer on the clear\'s own road');
  const resLine = RSRC.slice(RSRC.indexOf(aNew) + aNew.length, iEnd).trim();
  const oldRoad = RSRC.slice(0, RSRC.indexOf(aNew)) + "      const r = await recordClear.clearMany(Array.isArray(items) ? items.map(itemOf) : items, { caller: OWNER });\n      if (!r.ok) return fail(res, r);\n      " + resLine + "\n" + RSRC.slice(iEnd + "      } catch { } } });   // the same road as /api/records/clear (the U4/U5 cure)\n".length);   // stale-pins: kept — the negative control rebuilds the route as it was before the cure (the await road)
  const v = await sceneU(MUT.load('src/routes/records-clear.js', oldRoad, 'clear-await-road'));
  ok(v.inRun === null && gateOf(v.later) && v.later.notOnDisk === true, 'U4/U5 cure CONTROL: the route on the AWAIT road (a mutant copy) is answered a microtask LATER — not in the settle\'s run: at the hub\'s stop it never answers', { inRun: v.inRun, later: !!v.later });
}

console.log('tree: the patched copies never touch the tree');
for (const r of copiesCensus(MUT.files, MUT.dir, ROOT, { minCopies: 2 })) ok(verdictOf(r.pass), 'tree: ' + r.name, r.pass ? undefined : r.detail);

try { J_W.shutdown(); } catch { }
try { gStore.close(); } catch { }
userTodos.stop();
sessionStatus.flush();
console.log(`\n${fail ? 'FAIL' : 'ALL PASS'} (${pass}${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
