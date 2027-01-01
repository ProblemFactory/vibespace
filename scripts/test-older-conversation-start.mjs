#!/usr/bin/env node
// A WINDOW OPENED INTO A TASK GROUP BRINGS THE GROUP THE CONVERSATION IT BEGINS, NEVER AN OLDER ONE (row B-16eb, 主开发 r16470 / r16476). A person opens a window in a group and brings
// an old conversation of their own back in it, before the hub has read the window's first id; the hub adopts whatever the program holds then. That conversation was added to the group: whoever a grant lets reach
// the group reached it, and all it was ever told.
// THE LAW: what a start owes its groups is in its session's record, and lands on a conversation only once it is known that this start began it. Four answers: its own (it joins), older (it
// does not; the board says so, with one press that adds it), not known now (the start counts meanwhile, nobody reaches in by it, it is asked again on a clock), cannot be known (the release's rule).
//   ① known at once, by an id that carries its time · ② asked of its machine: the four answers, each kept as it is · ③ while it is being asked · ④ its clock · ⑤ a restart of VibeSpace
//   ⑥ a window somebody put in a group before it had an id (M1) · ⑦ the one-shot repair of the lists, then the first pass (M2) · ⑧ a job's record (M3) · ⑨ the route: a press says so (M4)
//   ⑩ the page answers as the hub does, and says it in one line · ⑪ the live roster · ⑫ a Claude terminal's transcript: what no later look changes; and its FIRST id, which this road reads once (what its program goes on with later is row B-0848's: scripts/test-window-standing.mjs, scripts/test-window-goes-on.mjs)
//   ⑬ a restart goes on with what the start still owed
// The real store, its real routes, the real ops and the page's own functions; every leg beside a copy of the product that lacks that rule, which is red for it.
// Run: node scripts/test-older-conversation-start.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-older-start-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker();
const { TaskGroupManager } = require('../src/task-groups.js');
const { setupAgentRoutes } = require('../src/agent-routes.js');
const TGW = require('../src/server/task-groups-wiring.js');
const MPW = require('../src/server/mounts-plugins-wiring.js');
const ROSTER = require('../src/server/roster-pass.js'), GM = require('../src/grant-model.js');
const LOCK = require('../src/claude-lock-capture.js');
const PURE = require('../src/task-membership.js');
const CODEX = require('../src/codex-session-store.js');
const { spawnGroupIds } = require('../src/new-session-spec.js');
const { ClaudeCodeAdapter } = require('../src/adapters/claude-code.js'), { AgyAdapter } = require('../src/adapters/agy.js');

const CUT = mutantCopies('older-start', REPO), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cutOf = (f, a, b, tag) => CUT.load(f, anchored(text(f), a, b, tag), tag);
const opsWith = (a, b, tag) => cutOf('src/server/conversation-ops.js', a, b, tag), wireWith = (a, b, tag) => cutOf('src/server/task-groups-wiring.js', a, b, tag);
const storeWith = (a, b, tag) => cutOf('src/task-groups.js', a, b, tag).TaskGroupManager;
/** a store over a copy of the pure rules */
const rulesWith = (a, b, tag) => storeWith("require('./task-membership.js')", `require(${JSON.stringify(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), a, b, tag), tag))})`, tag + '-store');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** what the create itself knows of whose conversation its window will show: ws-create's own line, run */
const atCreate = (src) => new Function('data', 'adapter', 'extraArgs', `return ${/^ +_begunNot: (.+),$/m.exec(src)[1]};`), AT_CREATE = atCreate(text('src/ws-create.js'));
/** …and what it writes of that into the window's first record, before anybody asks: its own line, run (round 704) */
const firstOf = (src) => new Function('session', `return {${/^ +(startOwes: session\._birthBind .+),   \/\/ row B-16eb/m.exec(src)[1]}};`), FIRST = firstOf(text('src/ws-create.js'));
/** …and the id a fork has from its store, minted for this create */
const mintedOf = (src) => new Function('forkMinted', `return ${/^ +_begunId: (.+),$/m.exec(src)[1]};`), MINTED = mintedOf(text('src/ws-create.js'));

// ── the forms: a window opened a minute ago, ids that carry their time (a codex thread's) ───────────────────────────────
const OPENED = Date.now() - 60000, DAY = 86400000;
const idAt = (ms, n) => { const h = Math.floor(ms).toString(16).padStart(12, '0'); return `${h.slice(0, 8)}-${h.slice(8)}-7000-8000-${String(n).padStart(12, '0')}`; };
let made = 0; const begunHere = () => idAt(OPENED + 5000, ++made), begunBefore = () => idAt(OPENED - DAY, ++made);
const idOf = (s) => s.backendSessionId || s.claudeSessionId || null;
const keyOf = (s, id) => (idOf(s) ? `${s.backend}:${idOf(s)}` : `webui:${id}`);

/** One world: the real store with the real Task Group routes over it, a stand-in machine, and the conversations as a create makes them. `records`: what their session records hold */
function world(tag, { TG = TaskGroupManager, OPS = null, WIRE = TGW, AR = null, deps = {} } = {}) {
  const root = path.join(ROOT, tag), dataDir = path.join(root, 'data'), cwd = path.join(ROOT, tag + '-elsewhere'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const active = new Map(), routes = {}, records = new Map(), heard = { landed: 0, list: 0, store: 0 }, machine = { linked: true, asked: 0, says: () => ({ state: 'none', openedAt: OPENED }) };
  const tg = new TG({ dataDir, homeDir: path.join(ROOT, tag + '-home'), ...WIRE.memberNames(active, keyOf), onChange: () => { heard.store++; } });
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, patch: (p, h) => { routes['PATCH ' + p] = h; }, delete: (p, h) => { routes['DELETE ' + p] = h; }, put() { }, use() { } };
  const { convOps } = WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: active, sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
  const keep = (s, facts) => { records.set(s.sockName, { ...(records.get(s.sockName) || {}), ...JSON.parse(JSON.stringify(facts)) }); };
  const parts = { tasks: tg, activeSessions: active, getSessionKey: (s) => (idOf(s) ? `${s.backend}:${idOf(s)}` : null), membersLanded: () => { heard.landed++; }, listChanged: () => { heard.list++; ops.settleBirthGroups(); },
    deviceOf: () => (machine.linked ? { codexOwnThread: async (sid) => { machine.asked++; return machine.says(active.get(sid)); } } : null), keepBegun: (s) => keep(s, { begunId: s._begunId }), keepStart: keep };
  convOps.provide(parts); const ops = OPS ? OPS.forDeps(parts) : convOps;
  if (AR) AR({ app, activeSessions: active, tasks: tg,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => { }, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) },
    sessionStatusKey: keyOf, serverSetting: () => undefined, scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null, ...deps });
  const gid = tg.create({ title: 'Harbour works', objective: 'the harbour objective' }).id, other = tg.create({ title: 'Lighthouse', objective: 'the other one' }).id;
  /** a window as ws-create makes one: `into` the groups its form named, `shows` the id its program holds, `resume` the conversation it was opened to go on with */
  const open = (id, { into = [gid], shows = null, resume = null, backend = 'codex', host = null, mode = 'terminal', args = [], make = AT_CREATE, first = FIRST, minted = null, own: mint = MINTED } = {}) => {
    const own = minted || resume || shows, s = { agentToken: 'vsst_' + id, sockName: 'cw-' + id.replace(/^sess-/, ''), backend, backendSessionId: own, claudeSessionId: backend === 'claude' ? own : null, cwd, name: id, host, _agentdSession: !!host, mode, createdAt: OPENED, _initialGroupId: into[0] || null, _initialGroupIds: into,
      _birthBind: into.length ? { groupId: into[0], groupIds: into, by: null } : null, _begunNot: make({ resume: !!(minted || resume), resumeId: minted || resume, fork: !!minted }, backend === 'claude' ? new ClaudeCodeAdapter({}) : null, args), _begunId: mint(minted) };
    active.set(id, s); keep(s, { taskIds: into, backend, createdAt: OPENED, webuiSessionId: id, ...first(s) }); return s;
  };
  /** VibeSpace starts anew: that window from its record alone (boot-restore's own rule, `back`) */
  const again = (id, { back = PURE.startBack } = {}) => {
    const s = active.get(id), kept = JSON.parse(JSON.stringify(records.get(s.sockName))), t = { ...s, _birthBind: null, _begunNot: null, _openedThere: null, _letGoOlder: false, _begunId: kept.begunId || null, _letGoThreads: kept.letGoThreads, _letGoAt: kept.letGoAt, _initialGroupIds: spawnGroupIds({ taskIds: kept.taskIds }) };
    Object.assign(t, back(t, kept)); active.set(id, t); return t;
  };
  const press = (route, req = {}) => new Promise((resolve, reject) => {
    let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; }, setHeader: () => res }, h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
    try { const r = h({ headers: {}, query: {}, params: {}, body: {}, get: () => undefined, ...req }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
  });
  /** the add and the take-out of the page's board, as they are posted for window `id` */
  const post = (what, id, more = {}, { g = gid, by = null } = {}) => press(`POST /api/tasks/:id/${what}`, { params: { id: g }, body: { sessionKey: keyOf(active.get(id), id), webuiId: id, ...more }, headers: by ? { authorization: 'Bearer ' + by.agentToken } : {} });
  const onDisk = () => new Promise((r) => { tg.persisted(() => r()); });
  return { root, dataDir, tg, active, records, heard, machine, ops, press, post, again, open, onDisk, gid, other, recordOf: (id) => records.get(active.get(id).sockName), listed: (id, g = gid) => (tg.get(g).sessions || []).includes(keyOf(active.get(id), id)) };
}
const askOf = (s, id) => ({ sessionKey: keyOf(s, id), cwd: s.cwd, hostId: s.host, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds });
/** is it in, asked of the member index AND of the walk behind it: one answer, or what each of the two says */
const inOf = (w, id, g = w.gid) => { const a = askOf(w.active.get(id), id), i = w.tg.memberIds(a).includes(g), k = w.tg._groupsForSessionWalk(a).some((x) => x.id === g); return i === k ? i : `the index ${i}, the walk ${k}`; };
const markOf = (w, k) => ((w.tg.get(w.gid).left || []).find((m) => m.k === k) || {}).by || null;
/** the answer its machine gives is here, and the pass after it has run */
const answered = async (w, id) => { await w.ops.settleBegun(id, w.active.get(id)); await new Promise((r) => setImmediate(r)); w.ops.settleBirthGroups(); };
/** the pass alone, and what it asked for has come home */
const passed = async (w) => { w.ops.settleBirthGroups(); for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); };
const quietly = async (fn) => { const cw = console.warn, said = []; console.warn = (...a) => { said.push(a.join(' ')); }; try { return await fn(said); } finally { console.warn = cw; } };

// ── ① known at once ─────────────────────────────────────────────────────────────────────────────────────────────────────
async function atOnce(tag, opts = {}) {
  const w = world(tag, opts), old = begunBefore(); w.open('w-own', { shows: begunHere() }); w.open('w-old', { shows: old }); w.open('w-none'); w.open('w-back', { resume: begunBefore() });
  const o = { beforeAnyPass: inOf(w, 'w-back') }; w.ops.settleBirthGroups();
  const s = w.active.get('w-old'); Object.assign(o, { own: [w.listed('w-own'), inOf(w, 'w-own')], old: [w.listed('w-old'), inOf(w, 'w-old')], back: [w.listed('w-back'), inOf(w, 'w-back')], none: inOf(w, 'w-none'), mark: markOf(w, 'codex:' + old), kept: s._begunNot && [s._begunNot.is, s._begunNot.groups.length], owes: ['w-own', 'w-old', 'w-none'].map((id) => !!w.active.get(id)._birthBind), told: w.heard.landed });
  const r = await w.post('bind', 'w-old', { press: true }); w.ops.settleBirthGroups(); o.pressed = [r.code, w.listed('w-old'), inOf(w, 'w-old')];
  return o;
}
{
  const now = await atOnce('at-once'), want = { beforeAnyPass: false, own: [true, true], old: [false, false], back: [false, false], none: true, mark: 'update', kept: ['older', 1], owes: [false, false, true], told: 1, pressed: [200, true, true] };
  ok(same(now, want), '① a window opened in the group: the conversation it begins is added; an older one brought back in it is not, at the list and at every reader, nor is one it was opened to go on with; one with no id yet counts by its start; and a person\'s press adds the older one', { now, want });
  const red = await atOnce('at-once-red', { OPS: opsWith("      if (word === 'older') {\n", '      if (false) {\n', 'whatever-it-shows') });
  ok(red.old[0] === true && red.old[1] === true, '① RED (the start adds whatever its window shows, as before): the older conversation is on the group\'s list', red);
  const red2 = await atOnce('at-once-red-2', { TG: rulesWith("counts: word !== 'older'", 'counts: true', 'every-start-counts') });
  ok(red2.beforeAnyPass === true, '① RED (a start counts whatever its conversation is): one a window was opened to go on with is in before the first pass', red2);
}
{ // a group that lists it already is no news: it keeps its place, and nothing is said of it
  const w = world('listed-already'), old = begunBefore(); w.tg.bind(w.gid, 'codex:' + old); w.open('w-r', { resume: old, into: [w.gid, w.other] }); w.ops.settleBirthGroups();
  ok(w.listed('w-r') && inOf(w, 'w-r') === true && inOf(w, 'w-r', w.other) === false && same(w.active.get('w-r')._begunNot.groups, [w.other]), '① an older conversation the group lists already stays a member; only the group that does not is said', { listed: w.listed('w-r'), other: inOf(w, 'w-r', w.other), kept: w.active.get('w-r')._begunNot });
}
{ // …a start whose extra arguments hold a flag of the program's own that brings a conversation back: known at the create, for a chat too, whose id alone tells nobody
  const claude = new ClaudeCodeAdapter({}), agy = new AgyAdapter({}), back = [['--resume', 'one'], ['--resume=one'], ['-r'], ['-rone'], ['--continue'], ['-c'], ['-pc'], ['--model', 'opus', '--continue'], ['--from-pr', '12'], ['--teleport'], ['--name', '--model', '-c'], ['--model=opus', '-c'], ['--a-flag-of-tomorrow', '-c']], none = [[], undefined, ['--system-prompt', '-c', '--model', 'opus'], ['-n', '-review'], ['--name', '--resume'], ['--append-system-prompt', '-review only'], ['--model', 'opus'], ['--settings', 'a-file'], ['--chrome'], ['--permission-mode', 'plan'], ['--fork-session'], ['--resume-session-at', 'one'], ['--', '--resume', 'one'], ['--verbose', '--', '-c']];
  ok(back.every((a) => claude.bringsBack(a)) && !none.some((a) => claude.bringsBack(a)) && agy.bringsBack(['--conversation', 'one']) && agy.bringsBack(['--continue']) && !agy.bringsBack(['--mode', 'plan']) && !agy.bringsBack(['--', '--continue']) && !agy.bringsBack(undefined), '① each program\'s own flags that bring a conversation back are read from a start\'s extra arguments, in every spelling; the others are not taken for them, nor is the value of a flag known to take one, however it begins, nor text behind the program\'s own separator', { missed: back.filter((a) => !claude.bringsBack(a)), wrong: none.filter((a) => claude.bringsBack(a)) });
  const typed = async (tag, { mode = 'chat', args = ['--resume', 'one'], make = AT_CREATE, back: how } = {}) => {
    const w = world(tag), id = 'w-typed', open = w.open(id, { backend: 'claude', mode, args, make }), early = TGW.earlyIn(w.tg)(open, id), told = TGW.startIn(w.tg, keyOf)(open, id), o = { before: [inOf(w, id), early.started.length, told ? `${told.is} ${told.groups.join() === w.gid}` : 'nothing'] };
    w.ops.settleBirthGroups(); await w.onDisk(); const s = w.again(id, { back: how }); s.claudeSessionId = s.backendSessionId = 'one'; const own = LOCK.begunIdOf(s); w.ops.settleBirthGroups(); await w.onDisk();
    const row = TGW.startIn(w.tg, keyOf)(s, id); Object.assign(o, { in: [w.listed(id), inOf(w, id)], row: row && [row.is, row.groups.length], own, kept: (w.recordOf(id).begunNot || {}).id || null }); s.claudeSessionId = s.backendSessionId = 'the-next'; o.next = LOCK.begunIdOf(s); return o;
  };
  const chat = await typed('typed-chat'), term = await typed('typed-terminal', { mode: 'terminal' }), plain = await typed('typed-nothing', { args: ['--model', 'opus'] }), want = { before: [false, 0, 'older true'], in: [false, false], row: ['older', 1], own: null, kept: 'one', next: 'the-next' };
  ok(same(chat, want) && same({ ...term, next: null }, { ...want, next: null }), '① a chat, and a terminal, started with such a flag: the conversation it brings back is not added, over a restart in between, and the row says so; before its id is here too, and its groups count for nothing then either; what the chat begins after it is its own', { chat, term });
  ok(same(plain, { before: [true, 1, 'nothing'], in: [true, true], row: undefined, own: 'one', kept: null, next: 'the-next' }), '① …and a chat started with other arguments joins as ever (CONTROL)', plain);
  const deaf = await typed('typed-red', { make: atCreate(anchored(text('src/ws-create.js'), "typeof adapter?.bringsBack === 'function' && adapter.bringsBack(extraArgs) ? { id: null", 'false ? { id: null', 'the flags unread')) }), R = require(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), " || raw.id === null && raw.why === 'typed'", '', 'a null id is none'), 'a-null-id-is-none')), lost = await typed('typed-red-2', { back: R.startBack });
  ok(same(deaf.in, [true, true]) && same(lost.in, [true, true]), '① RED (the flags are not read; the record does not keep a start whose id is still to come): the older conversation is on the group\'s list', { deaf, lost });
  // …a person's press on such a window before it shows an id is meant for that very conversation: in, and still in once the id is here (another window's early entry never brings an older one in: ⑥)
  const pressed = async (tag, opts = {}) => { const w = world(tag, opts), id = 'w-press', s = w.open(id, { backend: 'claude', args: ['--continue'] }), row = () => ((opts.WIRE || TGW).startIn(w.tg, keyOf)(s, id) || {}).is || null; w.ops.settleBirthGroups(); const o = [inOf(w, id), row()], r = await w.post('bind', id, { press: true }); w.ops.settleBirthGroups(); o.push(r.code, inOf(w, id), row()); s.claudeSessionId = s.backendSessionId = 'one'; w.ops.settleBirthGroups(); w.ops.settleBirthGroups(); o.push(w.listed(id), inOf(w, id), row()); return o; };
  const meant = await pressed('typed-pressed'), dropped = await pressed('typed-pressed-red', { OPS: opsWith(" || s._begunNot?.id === null, held", ', held', 'an-entry-of-a-typed-one-is-dropped') });
  const untold = await pressed('typed-pressed-red-2', { WIRE: wireWith('!(addressableId(s) || begunNotOf(s))', '!addressableId(s)', 'nothing-is-said-before-an-id') }), mute = require(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), "word === 'asking' || not.id === null ? startGroupsOf(s)", "word === 'asking' ? startGroupsOf(s)", 'no groups before an id'), 'no-groups-before-an-id')).startFact({ _begunNot: { id: null, is: 'older', why: 'typed', groups: [] }, _initialGroupIds: ['g'] }, 'older');
  ok(same(meant, [false, 'older', 200, true, null, true, true, null]) && same(dropped.slice(5), [false, false, 'older']), '① …a window started so says it before it shows an id, for good where it never shows one; one press adds it, and that stands when the id comes (RED: the entry is dropped with the id)', { meant, dropped });
  ok(untold[1] === null && mute === null, '① RED (nothing is said before an id; the row names no group before one): the conversation is out of its group and the board does not say why', { untold, mute });
  // …in no group, too: the first id such a window shows is the one it brought back, and what comes after it is its own
  const alone = async (tag, OPS = null) => { const w = world(tag, { OPS }), id = 'w-alone', s = w.open(id, { into: [], backend: 'claude', mode: 'chat', args: ['--continue'] }), o = []; for (const c of ['one', 'the-next']) { s.claudeSessionId = s.backendSessionId = c; w.ops.settleBirthGroups(); o.push(LOCK.begunIdOf(s)); } await w.onDisk(); return [...o, (w.recordOf(id).begunNot || {}).id || null]; };
  const free = await alone('typed-alone'), stuck = await alone('typed-alone-red', opsWith('if (s && !s._birthBind) firstShown(id, s);', '', 'the-first-one-is-not-written-in'));
  ok(same(free, [null, 'the-next', 'one']) && same(stuck, [null, null, null]), '① such a start in no group: the first conversation it shows is the older one, the next is its own (RED: every later one is taken for an older one)', { free, stuck });
}

// ── ② asked of its machine ──────────────────────────────────────────────────────────────────────────────────────────────
const ownThread = (s, more = {}) => ({ state: 'own', threadId: idOf(s), openedAt: OPENED, ...more });
const ANSWERS = {
  'it holds the thread, begun here': { says: ownThread, want: 'joined' },
  'it names no thread but says when it opened the terminal; begun here': { says: () => ({ state: 'none', openedAt: OPENED }), want: 'joined' },
  'it holds the thread, an older one': { says: ownThread, shows: begunBefore, want: 'older before' },
  'an agent of before that field': { says: (s) => ({ state: 'own', threadId: idOf(s) }), want: 'cannot agent-older' },
  'an agent that has no such question': { says: () => { throw Object.assign(new Error('a stand-in'), { code: 'host_needs_daemon' }); }, want: 'cannot agent-older' },
  'its agent holds no terminal of that name (yet)': { says: () => ({ state: 'not-held', openedAt: null }), want: 'asking' },
  'an id that carries no time': { says: ownThread, shows: () => 'thread-without-a-time', want: 'cannot no-time' },
  'reached with no agent on it': { says: ownThread, agent: false, want: 'cannot no-agent' },
  'its program holds another thread by now': { says: () => ({ state: 'own', threadId: 'another', openedAt: OPENED }), want: 'asking' },
  'its link is down': { says: ownThread, linked: false, want: 'asking' },
};
const JOINED = { listed: true, counted: true, unread: false, owes: false, row: undefined };
const RESULT = { joined: JOINED, older: { listed: false, counted: false, unread: false, owes: false, row: 'older' }, cannot: { ...JOINED, row: 'cannot' }, asking: { listed: false, counted: true, unread: true, owes: true, row: 'asking' } };
async function onMachine(tag, form, opts = {}) {
  return quietly(async (said) => {
    const w = world(tag, opts), id = 'w-far'; w.machine.says = form.says; w.machine.linked = form.linked !== false; const s = w.open(id, { host: 'h1', shows: (form.shows || begunHere)() }); if (form.agent === false) s._agentdSession = false;
    w.ops.settleBirthGroups(); await answered(w, id); const asked = w.machine.asked; await answered(w, id); await answered(w, id); await w.onDisk();
    const ans = w.tg.groupsForSession(askOf(s, id)), row = TGW.startIn(w.tg, keyOf)(s, id), not = s._begunNot, rec = w.recordOf(id);
    const got = { listed: w.listed(id), counted: inOf(w, id), unread: ans.unread === true, owes: !!s._birthBind, row: row && row.is, word: [not ? not.is : s._begunId === idOf(s) ? 'joined' : 'asking', ...(not ? [not.why] : [])].join(' '), kept: same(rec.begunNot || null, not || null) && !!rec.startOwes === !!s._birthBind && (rec.begunId || null) === s._begunId, askedOnce: w.machine.asked === asked, saidOnce: said.filter((l) => l.includes('cannot be known')).length }; w.active.clear(); return got;   // (nothing of it is asked again behind the next legs)
  });
}
{
  let n = 0; for (const [name, form] of Object.entries(ANSWERS)) {
    const got = await onMachine('machine-' + n++, form), kind = form.want.split(' ')[0], want = { ...RESULT[kind], word: form.want, kept: true, askedOnce: true, saidOnce: kind === 'cannot' ? 1 : 0 };
    ok(same(got, want), `② a terminal of a paired machine — ${name}: ${{ joined: 'added', older: 'not added, and the board says so', cannot: 'nothing can tell: added, as before; kept and said once, asked no more', asking: 'not known now: it counts, still being read, and the add stays owed' }[kind]}`, { got, want });
  }
  const forever = await onMachine('machine-red-1', ANSWERS['an agent of before that field'], { OPS: opsWith('if (own === null && kind === null) {', 'if (own === null) {', 'no-answer-is-final') });
  ok(forever.listed === false && forever.owes === true, '② RED (no answer is ever final): behind an older agent the conversation a window began never joins its group', forever);
  const byState = await onMachine('machine-red-2', ANSWERS['it names no thread but says when it opened the terminal; begun here'], { OPS: opsWith("if (a.state === 'own' && a.threadId !== threadId) return null;", "if (a.state !== 'own' || a.threadId !== threadId) return null;", 'only-beside-own') });
  ok(byState.listed === false && byState.owes === true, '② RED (heard only beside «it holds the thread»): on a machine that cannot name a program\'s thread it never joins', byState);
}
{ // an agent that holds no terminal of that name: opened anew a while after a restart, or one that stood when the agent itself was started anew
  const unheld = (tag, opens, opts = {}) => quietly(async () => {
    const w = world(tag, opts), id = 'w-late', s = w.open(id, { host: 'h1', shows: begunBefore() }), at = Date.now, not = () => (s._begunNot ? `${s._begunNot.is} ${s._begunNot.why}` : null); w.machine.says = () => ({ state: 'not-held', openedAt: null });
    try { w.ops.settleBirthGroups(); await answered(w, id); const o = [w.listed(id), not()]; Date.now = () => at() + 3000; await answered(w, id); o.push(w.listed(id)); if (opens) w.machine.says = ownThread; Date.now = () => at() + 80000; await answered(w, id); o.push(w.listed(id), not()); return o; } finally { Date.now = at; }
  });
  const opened = await unheld('unheld', true), never = await unheld('unheld-for-good', false), red = await unheld('unheld-red', true, { OPS: opsWith("if (k === 'not-held') {", "if (k === 'not-held' && (kind = 'not-its-terminal')) {", 'no-such-terminal-is-an-answer') });
  ok(same(opened, [false, null, false, false, 'older before']), '② a machine whose agent holds no terminal of that name yet is asked again: once the terminal is open there, the older conversation in it stays out', opened);
  ok(same(never, [false, null, false, true, 'cannot not-its-terminal']), '② …and after more than a minute of that nothing can tell: added, as before', never);
  ok(red[0] === true && red[4] === 'cannot not-its-terminal', '② RED (the first «no such terminal» is an answer): asked before the terminal is open again, an older conversation joins for good', red);
  // …and that time begins anew where its link was lost in between: it says so once before the link goes, once after it is back
  const relinked = (tag, opts = {}) => quietly(async () => {
    const w = world(tag, opts), id = 'w-relinked', s = w.open(id, { host: 'h1', shows: begunBefore() }), at = Date.now, o = []; w.machine.says = () => ({ state: 'not-held', openedAt: null });
    const look = async (ms) => { Date.now = () => at() + ms; await answered(w, id); o.push(w.listed(id), (s._begunNot || {}).why || null); };
    try { w.ops.settleBirthGroups(); await look(0); w.machine.linked = false; await look(70000); w.machine.linked = true; await look(140000); w.machine.says = ownThread; await look(210000); return o; } finally { Date.now = at; }
  });
  const back = await relinked('relinked'), kept = await relinked('relinked-red', { OPS: opsWith('if (!unheld) ask.unheld = 0;', '', 'the-time-goes-on-without-a-link') });
  ok(same(back, [false, null, false, null, false, null, false, 'before']) && same(kept.slice(4), [true, 'not-its-terminal', true, 'not-its-terminal']), '② …and once its link was lost that time begins anew: an older one still stays out (RED: the time goes on without a link, and the first look after it adds an older one for good)', { back, kept });
}

// ── ③ while it is being asked ───────────────────────────────────────────────────────────────────────────────────────────
const ANOTHER = () => ({ state: 'own', threadId: 'another', openedAt: OPENED });
async function meanwhile(tag, { shows = begunHere, RP = ROSTER, ...opts } = {}) {
  return quietly(async () => {
    const w = world(tag, opts), id = 'w-m'; w.machine.says = ANOTHER; const s = w.open(id, { host: 'h1', shows: shows() }); w.ops.settleBirthGroups(); await answered(w, id);
    const roster = () => { const r = RP.sessionRoster({ sessions: () => w.active, tasks: () => w.tg, addressableId: LOCK.addressableId, statusKey: keyOf }).build().find((x) => x.webuiId === id); return [r.groups.length, r.groupsIn ? GM.livingOf(r.groupsIn).length : 'all', r.groupsUnread === true]; };
    const o = { asking: [...(w.tg.groupsForSession(askOf(s, id)).asking || [])].length, roster: roster() };
    w.machine.says = (x) => new Promise((r) => { setTimeout(() => r(ownThread(x)), 40); });
    const at = Date.now; Date.now = () => at() + 3000; let decided; try { decided = await w.tg.groupsForSessionDecided(askOf(s, id), { boundMs: 4000 }); } finally { Date.now = at; }
    o.decided = [decided.map((g) => g.id === w.gid).join(), decided.unread === true]; await new Promise((r) => setImmediate(r)); o.after = [w.listed(id), ...roster()]; o.heard = w.heard.list > 0; return o;
  });
}
{
  const own = await meanwhile('meanwhile'), old = await meanwhile('meanwhile-older', { shows: begunBefore });
  ok(same(own, { asking: 1, roster: [1, 0, true], decided: ['true', false], after: [true, 1, 'all', false], heard: true }), '③ while it is asked the conversation is told what its group is told, and nobody of the group reaches it; whoever must decide waits for the answer; begun here: it is a member, reached as any other', own);
  ok(same(old, { asking: 1, roster: [1, 0, true], decided: ['', false], after: [false, 0, 'all', false], heard: true }), '③ …and where the answer is «older», whoever waited hears «no member», and it is out', old);
  const reach = await meanwhile('meanwhile-red-1', { RP: cutOf('src/server/roster-pass.js', 'if (ids.asking) into = reachedIn(ids);', '', 'reached-at-once') });
  ok(same(reach.roster, [1, 'all', true]), '③ RED (the roster keeps no such word): while it is asked, any member may write to it', reach);
  const hasty = await meanwhile('meanwhile-red-2', { shows: begunBefore, TG: storeWith('const start = this._startWait(a);', 'const start = null;', 'decides-at-once') });
  ok(same(hasty.decided, ['true', true]), '③ RED (whoever decides does not wait): an older conversation is answered as a member', hasty);
}

// …and who reaches it in meanwhile is judged by the groups its start has settled (row B-96a4, one ground with this row; 主开发 r16916): a group it is still asked about opens it to nobody, and leaves nobody out for
// good: a row that leaves that group out, or one above it, refuses until the answer is here. At both doors: the message engine over the live roster, and an agent's own list of who it may write to
const GS = require('../src/server/grants-store.js'), ENGINE = 'src/server/groups-engine.js', ROUTES = 'src/agent-routes.js', PASS = 'src/server/roster-pass.js';
async function above(tag, { shows: begun = begunBefore, RP = ROSTER, GE = require('../src/server/groups-engine.js'), AR = setupAgentRoutes } = {}) {
  return quietly(async () => {
    const w = world(tag, { AR }), id = 'w-m', rows = GS.store(), over = (g, title) => { const up = w.tg.create({ title }).id; w.tg.update(g, { parents: [up] }); return up; }, OVER_ASKED = over(w.gid, 'Over the harbour'), OVER_SETTLED = over(w.other, 'Over the lighthouse');
    w.machine.says = ANOTHER; const s = w.open(id, { host: 'h1', shows: begun() }), out = w.open('w-outside', { into: [], shows: begunHere() }); w.tg.bind(w.other, keyOf(s, id)); w.ops.settleBirthGroups(); await answered(w, id);
    const roster = () => RP.sessionRoster({ sessions: () => w.active, tasks: () => w.tg, addressableId: LOCK.addressableId, statusKey: keyOf }).build(), is = w.tg.memberIds(askOf(s, id));
    if (!same([...is].sort(), [w.gid, w.other].sort()) || !same(is.asking, [w.gid])) throw new Error(`NOT FORMED: it is in one group, and still asked about in the other: ${JSON.stringify([[...is], is.asking])}`);
    const eng = GE.create({ store: require('../src/channel-store.js').createChannelStore({ dir: path.join(w.root, 'channels') }), deliver: null, roster, groupSetting: (g) => rows.rowsFor('group-visibility', g), log: { info() { }, warn() { }, log() { } } });
    const DOOR = 'group-visibility', put = (g, row) => { const r = rows.set(DOOR, g, row); if (!r.ok) throw new Error(`NOT FORMED: the row of who sees the group: ${JSON.stringify(r)}`); };
    const shows = (g, ...except) => { for (const x of [w.gid, w.other]) put(x, { to: [], except: [], removeExcept: rows.rowsFor(DOOR, x).flatMap((r) => r.except || []) }); put(g, { to: [{ kind: 'group', id: g, level: 'messageable' }], except: except.map((e) => ({ kind: 'group', id: e })) }); };
    const asked = async () => { const r = await w.press('GET /api/agent/msg/peers', { headers: { authorization: 'Bearer ' + out.agentToken } }); if (!Array.isArray(r.out.peers)) throw new Error(`NOT FORMED: the list answers: ${JSON.stringify(r)}`); return `${eng.reach(idOf(out), idOf(s))} ${r.out.peers.some((p) => p.name === id) ? 'listed' : 'not listed'}`; };
    shows(w.other); const o = { open: await asked() }; shows(w.other, OVER_ASKED); o.overAsked = await asked(); shows(w.other, OVER_SETTLED); o.overSettled = await asked(); shows(w.gid); o.byAsked = await asked();
    const reads = w.tg.grantGroupsOf; shows(w.other, OVER_SETTLED); w.tg.grantGroupsOf = () => { throw new Error('the store broke off'); }; try { o.unread = await asked(); } finally { w.tg.grantGroupsOf = reads; }
    // …and the row that leaves out the very group it is asked about: refused as one still being read, by the model's own words; then the answer comes
    shows(w.other, w.gid); o.asked = await asked(); const row = roster().find((r) => r.webuiId === id), v = GM.admits(rows.rowsFor(DOOR, w.other), { conversationKeys: [row.cid], groupIds: row.groupsIn, inheritedGroupIds: row.inherited }); o.why = [v.code, (v.entry || {}).id === w.gid && GM.unreadWhy(v) !== ''];
    w.machine.says = ownThread; const at = Date.now; Date.now = () => at() + 3000; try { await w.tg.groupsForSessionDecided(askOf(s, id), { boundMs: 4000 }); } finally { Date.now = at; } await new Promise((r) => setImmediate(r));
    o.answered = await asked(); shows(w.other, OVER_ASKED); o.answeredAbove = await asked(); return o;
  });
}
{
  const IN = 'messageable listed', OUT = 'none not listed', now = await above('above'), own = await above('above-own', { shows: begunHere }), meanwhileOf = ({ answered: a, answeredAbove: b, ...o }) => o;
  ok(same(meanwhileOf(now), { open: IN, overAsked: OUT, overSettled: OUT, byAsked: OUT, unread: OUT, asked: OUT, why: ['groups_unreadable', true] }) && same(meanwhileOf(own), meanwhileOf(now)), '③ in one group for sure, and still asked about in another: whoever the first one shows it to reaches it; the other shows it to nobody; a row that leaves out the first one\'s parent, the other, or the other\'s parent lets nobody in, and of the other it says «still being read», never «left out»; the groups above cannot be read: nobody', { now, own });
  ok(same([now.answered, now.answeredAbove], [IN, IN]) && same([own.answered, own.answeredAbove], [OUT, OUT]), '③ …and then the answer is here: an older conversation is not of the other group, and is reached; one begun in that window is of it, and stays out', { now, own });
  const none = await above('above-is-not-asked', { GE: cutOf(ENGINE, ', inherited: target.inherited, speaksIn', ', speaksIn', 'above-is-not-asked') }), pass = (a, b, tag) => above(tag, { RP: cutOf(PASS, a, b, tag) }), torn = await pass('tk.grantGroupsOf(groups).inherited : []; } catch { inherited = null; }', 'tk.grantGroupsOf(groups).inherited : []; } catch { }', 'above-torn');
  ok(none.overSettled === 'messageable not listed' && torn.unread === 'messageable not listed', '③ RED (nothing above is read): the group above the settled one leaves nobody out; RED (a read that broke off is «none above»): it is reached', { none, torn });
  const MARKED = 'ids.map((g) => (ids.asking.includes(g) ? markReading(g) : g))', gone = await pass(MARKED, 'ids.filter((g) => !ids.asking.includes(g))', 'the-asked-one-is-dropped'), sure = await pass(MARKED, "ids.map((g) => (ids.asking.includes(g) ? require('../grant-model.js').markOut(g) : g))", 'the-asked-one-is-left-out');
  ok(gone.asked === 'messageable not listed' && sure.why[0] === 'excepted', '③ RED (the group still asked about is dropped from the list): a row that leaves it out lets the conversation be reached meanwhile; RED (it is said as left out): the row\'s «no» sounds final before the answer is here', { gone, sure });
  const route = (a, b, tag) => above(tag, { AR: cutOf(ROUTES, a, b, tag).setupAgentRoutes }), uncut = await route('const groups = reachedIn(groupIdsFor(', 'const groups = Array.from(groupIdsFor(', 'the-row-as-it-is'), lone = await route('get inherited() { try { return tasks.grantGroupsOf(groups).inherited; }', 'get inherited() { try { return []; }', 'the-row-reads-nothing-above');
  const droppedThere = await route('const groups = reachedIn(groupIdsFor(', 'const groups = ((l) => l.filter((g) => !(l.asking || []).includes(g)))(groupIdsFor(', 'the-row-drops-it');
  ok(uncut.byAsked === 'none listed' && lone.overSettled === 'none listed' && droppedThere.asked === 'none listed', '③ RED (the list\'s row holds every group as its own): the one still asked about shows it; RED (the row reads nothing above): the group above the settled one leaves nobody out; RED (the row drops the one still asked about): whoever a row leaves out by it is listed', { uncut, lone, droppedThere });
}

// ── ④ its clock ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const ENDED = ': its window left the live ones before it was known whether its conversation began in it';
/** the ops' own waits held and stepped by hand: only a timer the ops set (by the caller's file) is taken */
async function onItsClock(tag, steps, { linked = true, ends = false, ...opts } = {}) {
  return quietly(async (said) => {
    const real = { set: globalThis.setTimeout, now: Date.now }, waits = []; let at = real.now();
    globalThis.setTimeout = (fn, ms, ...a) => { if (!(ms >= 1000) || !/conversation-ops/.test(new Error().stack.split('\n').slice(2, 3).join())) return real.set(fn, ms, ...a); waits.push({ fn, ms }); return { unref() { } }; };
    Date.now = () => at;
    try {
      const w = world(tag, opts), id = 'w-c'; w.machine.says = ANOTHER; w.machine.linked = linked; const s = w.open(id, { host: 'h1', shows: begunHere() }), late = () => (TGW.startIn(w.tg, keyOf)(s, id) || {}).late === true; w.ops.settleBirthGroups(); await answered(w, id);
      const o = { waits: [], late: [late()] }, step = async () => { const t = waits.shift(); if (!t) return false; o.waits.push(t.ms / 1000); at += t.ms; t.fn(); await answered(w, id); return true; };
      for (let i = 0; i < steps && await step(); i++) o.late.push(late());
      if (ends) { w.active.delete(id); await step(); return { said: said.filter((l) => l.includes(id + ENDED)).length, more: waits.length, owes: !!s._birthBind, listed: (w.tg.get(w.gid).sessions || []).length }; }
      o.list = w.heard.list; w.machine.says = ownThread; w.machine.linked = true; o.next = await step(); o.joined = w.listed(id); return o;
    } finally { globalThis.setTimeout = real.set; Date.now = real.now; }
  });
}
{
  const far = await onItsClock('clock', 5), down = await onItsClock('clock-unlinked', 4, { linked: false }), red = await onItsClock('clock-red', 5, { OPS: opsWith('  function later(id, s, ask) {\n', '  function later(id, s, ask) {\n    return;\n', 'only-when-the-list-moves') });
  ok(same(far, { waits: [2, 5, 15, 60, 300, 300], late: [false, false, true, true, true, true], list: 1, next: true, joined: true }), '④ a group waits for the answer: it is asked after 2, 5, 15, 60 seconds and then every five minutes, said on its row from the third time on (the pages are told once), and joins at the answer', far);
  ok(same(down.waits, [2, 5, 15, 15, 15]) && down.joined === true, '④ a machine whose link is down is looked at every quarter of a minute: nothing is asked of it', down);
  ok(red.waits.length === 0 && red.next === false && red.joined === false, '④ RED (asked only when the list of the live sessions changes): on a quiet hub it is never asked again', red);
  // …and a window that ends while it is asked gives its groups nothing, whichever comes first, the clock's next step or the answer itself: said once in the journal, and nobody asks after it
  const between = await onItsClock('ended', 2, { ends: true }), silent = await onItsClock('ended-red', 2, { ends: true, OPS: opsWith('if (live && live.get(id) !== s) endedAsking(id, s); else if (live', 'if (live && live.get(id) === s', 'an-end-says-nothing') });
  const inFlight = async (tag, put = false) => quietly(async (said) => { const w = world(tag), id = 'w-g'; let tell = null; w.machine.says = () => new Promise((r) => { tell = r; }); const s = w.open(id, { host: 'h1', ...(put ? { into: [] } : { shows: begunHere() }) }); if (put) { await w.post('bind', id, { press: true }); s.backendSessionId = begunHere(); } await passed(w); w.active.delete(id); tell(ownThread(s)); await passed(w); return { said: said.filter((l) => l.includes(id + ENDED)).length, more: 0, owes: !!s._birthBind, listed: (w.tg.get(w.gid).sessions || []).length }; }), late = await inFlight('ended-in-flight'), byHand = await inFlight('ended-in-flight-put', true), once = { said: 1, more: 0, owes: true, listed: 0 };
  ok(same(between, once) && same(late, once) && same(byHand, { ...once, owes: false, listed: 1 }) && silent.said === 0, '④ a window that ends while it is still asked: its start gives its groups nothing, and the journal says so once, met by the next step of its clock or by the answer that comes too late; so is one that somebody had put there by hand, whose entry stays under the ended window\'s name (RED: the end is said nowhere)', { between, late, byHand, silent });
  // the real wiring (src/ws-handler.js, server.js): an answer that lands goes through the session list's one notify point, which runs the birth pass before it tells the pages
  const wired = (ws, srv) => { const own = ws.slice(ws.indexOf('  const convOpsOwn = {'), ws.indexOf('  ConversationOps.provide(convOpsOwn);')), i = srv.indexOf('function broadcastActiveSessions() {'), say = srv.slice(i, srv.indexOf('\n}\n', i)), pass = say.indexOf('convOps.settleBirthGroups();'); return [/^ {4}listChanged: broadcastActiveSessions,/m.test(own), ['deviceOf', 'keepBegun', 'keepStart'].every((k) => new RegExp(`^ {4}${k}: \\(`, 'm').test(own)), pass > 0 && pass < say.indexOf("type: 'active-sessions'")]; };
  const ws = text('src/ws-handler.js'), srv = text('server.js'), real = wired(ws, srv), cut = [wired(anchored(ws, '    listChanged: broadcastActiveSessions,', '', 'the-list-is-not-told'), srv)[0], wired(ws, anchored(srv, 'try { convOps.settleBirthGroups(); } catch { }', '', 'the-list-runs-no-pass'))[2]];
  ok(same(real, [true, true, true]) && same(cut, [false, false]), '④ the server hands these doors: the machine, the two writes, and the list every page hears, whose one notify point runs the pass first (RED: either is dropped)', { real, cut });
}

// ── ⑤ a restart of VibeSpace ────────────────────────────────────────────────────────────────────────────────────────────
/** the release's rule: a session that has its id owes nothing, whatever its record said */
const AS_BEFORE = (s) => ({ _begunNot: null, _birthBind: PURE.birthBindOwed({ ...s, _birthBind: null }) });
async function overARestart(tag, shows, back) {
  return quietly(async () => {
    const w = world(tag), id = 'w-r'; w.machine.says = ANOTHER; w.open(id, { host: 'h1', shows: shows() }); w.ops.settleBirthGroups(); await answered(w, id); await w.onDisk();
    const o = { owed: ((w.recordOf(id).startOwes || {}).groupIds || []).length }; w.machine.says = ownThread; w.again(id, { back }); await passed(w); await w.onDisk(); o.first = [w.listed(id), inOf(w, id)];
    const asked = w.machine.asked; w.again(id, { back }); await passed(w); o.second = [w.listed(id), inOf(w, id)]; o.askedNoMore = w.machine.asked === asked; return o;
  });
}
{
  const own = await overARestart('restart-own', begunHere), old = await overARestart('restart-older', begunBefore), red = await overARestart('restart-red', begunBefore, AS_BEFORE), red2 = await overARestart('restart-red-2', begunHere, AS_BEFORE);
  ok(same(own, { owed: 1, first: [true, true], second: [true, true], askedNoMore: true }), '⑤ VibeSpace starts anew while it is being asked: the add is still owed, and lands once the answer is «begun here»', own);
  ok(same(old, { owed: 1, first: [false, false], second: [false, false], askedNoMore: true }), '⑤ …and an older one stays out over that start and over the next, asked once', old);
  ok(red.first[1] === true && red2.first[0] === false, '⑤ RED (what a start owes is worked out again from its list, as before): the older one counts as a member after the restart, and the one begun here is never on the list', { red, red2 });
  const boot = text('src/server/boot-restore.js'), sites = boot.split('Object.assign(session, startBack(session, meta));').length - 1;
  ok(sites === 3 && !/_birthBind = birthBindOwed\(session\)/.test(boot), '⑤ each of the three roads a session comes back by reads it from the record', { sites });
}
{ // the list lands first, the record after it: a hub that ends between the two owes the add still, and says it again
  const order = async (tag, OPS) => { const w = world(tag, { OPS }), id = 'w-o'; w.open(id, { shows: begunHere() }); w.ops.settleBirthGroups(); const between = !!w.recordOf(id).startOwes; await w.onDisk(); const after = !!w.recordOf(id).startOwes; w.records.get('cw-w-o').startOwes = { groupIds: [w.gid] }; w.again(id); w.ops.settleBirthGroups(); return { between, after, twice: w.tg.get(w.gid).sessions.length }; };
  const now = await order('order'), red = await order('order-red', opsWith("tasks.persisted((saved) => { if (saved !== false) keep(); });", 'keep();', 'the-record-first'));
  ok(same(now, { between: true, after: false, twice: 1 }) && red.between === false, '⑤ the record stops owing an add only once the group\'s list is on disk, and an add said twice is one member (RED: the record goes first, and a hub that ends between the two forgets the add)', { now, red });
}
{ // a record of an older release says nothing of either
  const w = world('older-record'), back = (more) => PURE.startBack({ backend: 'codex', _initialGroupIds: [w.gid], ...more }, {}), has = back({ backendSessionId: begunHere() }), waits = back({ backendSessionId: null });
  ok(has._birthBind === null && has._begunNot === null && !!waits._birthBind && waits._birthBind.groupId === w.gid, '⑤ a record written before this release: a session that has its id owes nothing (it was added, or taken out, long ago), one without an id still owes', { has, waits });
}
/** the hub's own let-go of a terminal's thread (src/server/boot-restore.js), cut from its source, over this world's sessions */
const bootSrc = text('src/server/boot-restore.js'), piece = (from, to) => { const i = bootSrc.indexOf(from), j = i < 0 ? -1 : bootSrc.indexOf(to, i); if (j < 0) throw new Error('boot-restore has no ' + from); return bootSrc.slice(i, j + to.length); };
const letGoIn = (w, owed) => new Function('activeSessions', 'birthBindOwed', 'begunNotOf', 'spawnOf', 'patchSessionMeta', 'recaptureIds', 'require', 'console',
  `${piece('const LET_GO_KEPT', ';')}\n${piece('const letGoPatchOf = ', '});')}\n${piece('function letGoThreadsOf(', '\n}\n')}\n${piece('function letGoThread(id, s, program) {', '\n}\n')}\nreturn letGoThread;`)(
  w.active, owed, LOCK.begunNotOf, () => ({ threadBaseline: () => null }), (sock, patch) => { w.records.set(sock, { ...w.records.get(sock), ...JSON.parse(JSON.stringify(patch)) }); return Promise.resolve(true); }, () => { }, () => ({ byLocks: () => false, letGo() { }, ticksLeft() { }, ticksKept: () => null, current: () => ({ nameAgain: (wid, thread) => (w.namedAgain ||= []).push([wid, thread]) }) }), { log() { } });
async function nextThread(tag, { owed = PURE.birthBindOwed, back, takenOut = false } = {}) {
  const w = world(tag), id = 'w-t', old = begunBefore(); w.open(id, { shows: old }); w.ops.settleBirthGroups(); await w.onDisk(); const o = { older: inOf(w, id) };
  if (takenOut) { await w.post('unbind', id); for (const m of w.tg._state.tasks[w.gid].left) m.at -= 50; }
  letGoIn(w, owed)(id, w.active.get(id), { cmd: 'a-stand-in', args: ['new'] }); w.ops.settleBirthGroups(); o.between = inOf(w, id); const s = w.again(id, { back }); w.ops.settleBirthGroups();
  s.backendSessionId = begunHere(); w.ops.settleBirthGroups(); o.next = [w.listed(id), inOf(w, id)]; o.before = markOf(w, 'codex:' + old); o.again = (w.namedAgain || []).map(([wid, t]) => [wid, t === old]); return o;
}
{
  const now = await nextThread('next-thread'), out = await nextThread('next-thread-out', { takenOut: true });
  ok(same(now, { older: false, between: true, next: [true, true], before: 'update', again: [['w-t', true]] }), '⑤ the terminal then opens a new program, and VibeSpace starts anew: the thread it begins there is added, the older one before it stays out; what that one was left out of is asked for the window\'s name again', now);
  ok(out.between === false && same(out.next, [false, false]), '⑤ …where a person took that terminal out, what it runs next stays out too', out);
  const R2 = require(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), 'Array.isArray(s._letGoThreads) && !s._letGoOlder ?', 'Array.isArray(s._letGoThreads) ?', 'follows the older one'), 'follows-the-older')), red = await nextThread('next-thread-red', { owed: R2.birthBindOwed, back: R2.startBack });
  ok(same(red.next, [false, false]), '⑤ RED (the next thread is judged by the older one before it): the group never took that one, so what the terminal begins is left out', red);
}
{ // row B-fb3d: a paired terminal's program outlives its link and a restart of VibeSpace. The terminal that comes back to it goes out with no id, so its agent answers «no such terminal» from then on: WHEN it was opened
  // is kept from the first answer that said it (the witness of its thread asks from the start, before there is a thread to judge)
  const HELD = () => ({ state: 'not-held', openedAt: null });
  const cameBack = (tag, shows, { restarted = false, back, anew = false, ...opts } = {}) => quietly(async () => {
    const w = world(tag, opts), id = 'w-kept', at = Date.now, ops = w.ops; let s = w.open(id, { host: 'h1' });
    await CODEX.deviceOwnThreadAsk({ deviceOf: () => ({ codexOwnThread: async (sid) => w.machine.says(w.active.get(sid)) }), sid: id, opening: () => ops.openedSince(id, s) })(); w.machine.says = HELD;
    if (restarted) s = w.again(id, { back });
    if (anew) { const had = s._openedThere; s.backendSessionId = begunHere(); letGoIn(w, PURE.birthBindOwed)(id, s, { cmd: 'a-stand-in', args: ['new'] }); return [had, s._openedThere, w.recordOf(id).openedThere]; }
    s.backendSessionId = shows(); const o = [], look = async (ms) => { Date.now = () => at() + ms; await answered(w, id); o.push(w.listed(id), s._begunId === idOf(s) ? 'own' : (s._begunNot || {}).why || null); };
    try { w.ops.settleBirthGroups(); await look(0); await look(80000); return o; } finally { Date.now = at; }
  });
  const own = await cameBack('kept-own', begunHere), old = await cameBack('kept-older', begunBefore), own2 = await cameBack('kept-own-again', begunHere, { restarted: true }), old2 = await cameBack('kept-older-again', begunBefore, { restarted: true });
  ok([own, own2].every((x) => same(x, [true, 'own', true, 'own'])) && [old, old2].every((x) => same(x, [false, 'before', false, 'before'])), '⑤ a paired terminal whose program lived on while its link was lost, and over a restart: its machine holds no terminal of that name any more, and what it said at the start still tells: begun here joins, an older one stays out', { own, old, own2, old2 });
  const red = await cameBack('kept-red', begunBefore, { OPS: opsWith("(a.state === 'not-held' ? Number(kept) || 0 : 0)", '0', 'the-time-is-not-kept') }), noBack = require(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), '_openedThere: Number(m.openedThere) > 0 ? Number(m.openedThere) : null, ', '', 'the time not read back'), 'the-time-not-read-back')).startBack, red2 = await cameBack('kept-red-2', begunBefore, { restarted: true, back: noBack });
  ok([red, red2].every((x) => same(x, [false, null, true, 'not-its-terminal'])), '⑤ RED (the time is not kept; it is not read back from the record): nothing can tell, and the older one joins for good', { red, red2 });
  const anew = await cameBack('kept-anew', null, { anew: true }), stays = bootSrc.includes(' s._begunNot = null; s._openedThere = null;') && bootSrc.includes('begunNot: null, openedThere: null, ticked: ');
  ok(same(anew, [OPENED, null, null]) && stays, '⑤ …and a new program in that terminal has a time of its own: the one before it is forgotten, in the record too', { anew, stays });
}
{ // round 704: a new program ends that time WHATEVER the window shows, also before its first thread, where the let-go goes no further; and an answer that was out by then speaks of the program before it
  const dialIn = (w, src = bootSrc) => { const cut = (from) => { const i = src.indexOf(from), j = i < 0 ? -1 : src.indexOf('\n}\n', i); if (j < 0) throw new Error('boot-restore has no ' + from); return src.slice(i, j + 3); };
    return new Function('activeSessions', 'letGoThread', 'patchSessionMeta', 'broadcastActiveSessions', 'require', `${cut('function forgetOpened(')}${cut('function dialProgramOpened(')}return { dialProgramOpened, forgetOpened };`)(
      w.active, letGoIn(w, PURE.birthBindOwed), (sock, patch) => { w.records.set(sock, { ...w.records.get(sock), ...patch }); return Promise.resolve(true); }, () => { }, (m) => { if (m === './conversation-ops.js') return w.ops; if (m === './window-standing.js') return { current: () => ({ isBack() { } }) }; if (m !== '../codex-session-store') throw new Error('asked for ' + m); return CODEX; }); };
  const NEXT = { cmd: 'a-stand-in', args: ['new'] }, timeOf = (w, id) => [w.active.get(id)._openedThere, w.recordOf(id).openedThere || null];
  const bare = (tag, src) => quietly(async () => {
    const w = world(tag), id = 'w-bare', s = w.open(id, { host: 'h1' }); await CODEX.deviceOwnThreadAsk({ deviceOf: () => ({ codexOwnThread: async () => ({ state: 'none', openedAt: OPENED }) }), sid: id, opening: () => w.ops.openedSince(id, s) })();
    const o = [timeOf(w, id)]; dialIn(w, src).dialProgramOpened(id, NEXT); o.push(timeOf(w, id)); return o;
  });
  const now = await bare('bare'), red = await bare('bare-red', anchored(bootSrc, '  forgetOpened(s, program);\n', '', 'the let-go alone'));
  ok(same(now, [[OPENED, OPENED], [null, null]]), '⑤ a new program in a terminal that shows no thread yet: the time of the one before it is forgotten, in the record too', now);
  ok(same(red, [[OPENED, OPENED], [OPENED, OPENED]]), '⑤ RED (the let-go alone, which goes no further where there is no thread): the time of a program that ended stands for the next', red);
  // …at a restart of VibeSpace, where the program was opened before the window is registered: the record in hand says it too
  const w = world('bare-restored'), s = w.open('w-r', { host: 'h1' }), hand = { patch: {} }, D = dialIn(w), kept = s._openedThere = OPENED; D.forgetOpened(s, null, hand); const none = [s._openedThere, 'openedThere' in hand.patch]; D.forgetOpened(s, NEXT, hand);
  ok(same(none, [kept, false]) && s._openedThere === null && hand.patch.openedThere === null && bootSrc.includes('    forgetOpened(session, dialBridge.openedProgram?.(id), inHand);\n    if (letGoThread(id, session, dialBridge.openedProgram?.(id)) && inHand)'), '⑤ …as at a restart of VibeSpace, for a program opened before the window was registered, in the record in hand; where no program was opened anew it stays', { none, patch: hand.patch });

  const late = (tag, shows, opts) => quietly(async () => {
    const w = world(tag, opts), id = 'w-late', s = w.open(id, { host: 'h1', shows }), tick = () => new Promise((r) => setImmediate(r)); let answer = null; const out = () => new Promise((r) => { answer = r; });
    const asked = shows ? (w.machine.says = out, w.ops.settleBegun(id, s)) : CODEX.deviceOwnThreadAsk({ deviceOf: () => ({ codexOwnThread: out }), sid: id, opening: () => w.ops.openedSince(id, s) })();
    await tick(); dialIn(w).dialProgramOpened(id, NEXT); answer({ state: 'none', openedAt: OPENED }); await asked; await tick(); return [!!answer, ...timeOf(w, id)];
  });
  const noGuard = opsWith('if (programsOpened(s) === then) openedThere(id, s, at);', 'openedThere(id, s, at);', 'a-late-answer-is-heard');
  const lates = [await late('late', null), await late('late-shown', begunHere())], lateReds = [await late('late-red', null, { OPS: noGuard }), await late('late-shown-red', begunHere(), { OPS: noGuard })];
  ok(lates.every((x) => same(x, [true, null, null])), '⑤ an answer that was out when the new program was opened speaks of the one before it: its time is not kept, whoever had asked (the one that waits for a thread, or the one that asks whose conversation it is)', lates);
  ok(lateReds.every((x) => same(x, [true, OPENED, OPENED])), '⑤ RED (every answer is heard): that time stands for the new program', lateReds);
}
{ // round 704: THE FIRST RECORD, written by the create before anybody asks: a restart of VibeSpace in that moment goes on from it
  const facts = { _birthBind: { groupId: 'g', groupIds: ['g'], by: null }, _begunNot: { id: 'x', is: 'older', why: 'resumed', groups: [] }, _begunId: 'y', _openedThere: 7 };
  ok(same(FIRST(facts), { startOwes: facts._birthBind, begunNot: facts._begunNot, begunId: 'y', openedThere: 7 }) && FIRST({}).startOwes === null, '⑤ the first record of a window holds what its start owes, and what is known of whose conversation it shows', FIRST(facts));
  const soon = (tag, first) => quietly(async () => { const w = world(tag), id = 'w-soon'; w.machine.linked = false; w.open(id, { shows: begunHere(), host: 'h1', ...(first ? { first } : {}) }); w.ops.settleBirthGroups(); const o = [w.listed(id)]; w.again(id); w.machine.linked = true; await passed(w); await answered(w, id); o.push(w.listed(id)); return o; });
  const now = await soon('soon'), red = await soon('soon-red', () => ({}));
  ok(same(now, [false, true]), '⑤ …so a conversation begun in a window that was still being asked when VibeSpace started anew joins the group once its machine answers', now);
  ok(same(red, [false, false]), '⑤ RED (the first record says none of it): that conversation is in no group for good', red);
}
{ // round 704: A FORK ITS STORE MINTED for this very create is its own from the start, whatever time its id carries: nothing is asked
  const forked = async (tag, more = {}) => { const w = world(tag), id = 'w-mint', s = w.open(id, { minted: begunBefore(), backend: 'opencode', ...more }); await passed(w); return [w.listed(id), LOCK.begunIdOf(s) === idOf(s), (s._begunNot || {}).is || null, w.recordOf(id).begunId === idOf(s)]; };
  const src = text('src/ws-create.js'), now = await forked('minted'), red = await quietly(() => forked('minted-red', { own: mintedOf(anchored(src, '            _begunId: forkMinted,\n', '            _begunId: null,\n', 'the minted id is not said')) })), red2 = await forked('minted-red-2', { make: atCreate(anchored(src, '_begunNot: data.fork ? null : data.resume', '_begunNot: data.resume', 'a fork is a resume')) });
  ok(same(now, [true, true, null, true]) && src.includes('            data.resumeId = forked.id;\n            forkMinted = forked.id;\n'), '⑤ a fork whose store minted its id for this create joins at once as its own, though that id says an earlier time', now);
  ok(red[1] === false && red[3] === false && red2[0] === false && red2[2] === 'older', '⑤ RED (its id is not said to be its own; a fork is taken for a resume): nothing says it is its own, or it stays out as an older one', { red, red2 });
}

// ── ⑥ put in a group before it had an id (M1) ───────────────────────────────────────────────────────────────────────────
async function early(tag, answer, opts = {}) {
  return quietly(async () => {
    const w = world(tag, opts), id = 'w-e', name = 'webui:w-e', s = w.open(id, { into: [], host: 'h1' }); const put = await w.post('bind', id, { press: true }), o = { put: [put.code, inOf(w, id)] };
    w.machine.says = ANOTHER; s.backendSessionId = (answer === 'own' ? begunHere : begunBefore)(); w.ops.settleBirthGroups(); await answered(w, id);
    const lists = () => [w.tg.get(w.gid).sessions.includes(name), w.listed(id)]; o.asked = [...lists(), inOf(w, id), w.tg.groupsForSession(askOf(s, id)).unread === true];
    w.machine.says = answer === 'cannot' ? (x) => ({ state: 'own', threadId: idOf(x) }) : ownThread; const at = Date.now; Date.now = () => at() + 61000; try { await answered(w, id); } finally { Date.now = at; } await w.onDisk();
    o.then = [...lists(), inOf(w, id)]; o.kept = s._begunNot && [s._begunNot.is, (s._begunNot.put || []).join() === w.gid]; o.recorded = same(w.recordOf(id).begunNot || null, s._begunNot || null); o.row = (TGW.startIn(w.tg, keyOf)(s, id) || {}).put; o.mark = markOf(w, keyOf(s, id));
    const again = await w.post('bind', id, { press: true }); o.pressed = [again.code, w.listed(id), inOf(w, id)]; o.row = !!(o.row && o.row.length); return o;
  });
}
{
  const own = await early('early-own', 'own'), old = await early('early-older', 'older'), red = await early('early-red', 'older', { OPS: opsWith('{ members: moves }', '{ members: true }', 'the-entry-moves') });
  ok(same(own, { put: [200, true], asked: [true, false, true, true], then: [false, true, true], kept: null, recorded: true, row: false, mark: null, pressed: [200, true, true] }), '⑥ a person puts a window in a group before it has an id: the entry stays under the window\'s name while its conversation is asked about, and moves to it once it is known to have begun there', own);
  ok(same(old, { put: [200, true], asked: [true, false, true, true], then: [false, false, false], kept: ['older', true], recorded: true, row: true, mark: null, pressed: [200, true, true] }), '⑥ …an older one is not brought in by it: the entry goes, nobody is marked as taken out, the board says it was put there, and one more press adds it', old);
  ok(red.asked[1] === true && red.then[1] === true, '⑥ RED (the entry moves to whatever the window shows): the older conversation is on the list', red);
  const cannot = await early('early-cannot', 'cannot'), unsaid = await early('early-cannot-red', 'cannot', { OPS: opsWith("const put = moves ? held : tasks.dropEarly(early, { rule: 'not-begun-here' });", "const put = moves ? [] : tasks.dropEarly(early, { rule: 'not-begun-here' });", 'nothing-is-kept-of-it') });
  ok(same(cannot, { put: [200, true], asked: [true, false, true, true], then: [false, true, true], kept: ['cannot', true], recorded: true, row: true, mark: null, pressed: [200, true, true] }) && unsaid.then[1] === true && unsaid.row === false, '⑥ …where nothing can tell (an older agent there) the entry moves, as before, and its row says that it is counted as begun here (RED: it joins, and nothing says that nobody could tell)', { cannot, unsaid });
  const w = world('early-out'), s = w.open('w-x', { shows: null }); await w.post('unbind', 'w-x'); s.backendSessionId = begunBefore(); w.ops.settleBirthGroups();
  ok(inOf(w, 'w-x') === false && markOf(w, keyOf(s, 'w-x')) === 'person' && TGW.startIn(w.tg, keyOf)(s, 'w-x') === undefined, '⑥ a window somebody took out before it had an id: that follows whatever it shows, and nothing is said of its start', { mark: markOf(w, keyOf(s, 'w-x')), row: TGW.startIn(w.tg, keyOf)(s, 'w-x') });
}

// ── ⑦ the repair of the lists, then the first pass (M2) ─────────────────────────────────────────────────────────────────
async function repaired(tag, opts = {}) {
  return quietly(async () => {
    const w = world(tag, opts), log = console.log; w.machine.says = ANOTHER; w.open('sess-a', { shows: begunHere() }); w.open('sess-b', { host: 'h1', shows: begunBefore() }); const was = w.open('sess-c', { shows: begunHere() }), far = w.open('sess-e', { host: 'h1', shows: begunHere() }), dir = path.join(w.dataDir, 'session-meta'); w.open('sess-d', { resume: begunBefore() }); far._begunNot = { id: idOf(far), is: 'cannot', why: 'agent-older', groups: [] }; was._birthBind = null; delete w.recordOf('sess-c').startOwes;   // …made by the release before: the board shows it out
    fs.mkdirSync(dir, { recursive: true }); for (const s of w.active.values()) fs.writeFileSync(path.join(dir, s.sockName + '.json'), JSON.stringify({ ...w.records.get(s.sockName), backendSessionId: idOf(s) }));
    const run = require('../src/server/migrations.js').create({ rootDir: w.root, serverNotice() { }, tasks: w.tg }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names'), ids = ['sess-a', 'sess-b', 'sess-c'], marks = () => ids.map((id) => markOf(w, keyOf(w.active.get(id), id)));
    console.log = () => { }; try { const p = run.run(); w.ops.settleBirthGroups(); await p; } finally { console.log = log; }
    const o = { marks: marks() }; w.ops.settleBirthGroups(); await answered(w, 'sess-b'); o.first = ids.map((id) => [w.listed(id), inOf(w, id)]);
    o.known = ['sess-d', 'sess-e'].map((id) => { const s = w.active.get(id), row = TGW.startIn(w.tg, keyOf)(s, id); return [w.listed(id), inOf(w, id), markOf(w, keyOf(s, id)), row && row.is, !!s._birthBind].join(' '); });
    w.machine.says = ownThread; const at = Date.now; Date.now = () => at() + 61000; try { await answered(w, 'sess-b'); } finally { Date.now = at; } o.then = [w.listed('sess-b'), inOf(w, 'sess-b'), marks()[1]]; return o;
  });
}
{
  const now = await repaired('repair'), red = await repaired('repair-red', { WIRE: wireWith('startsOwed: () => { const owed = new Set();', 'startsOwed: () => { const owed = new Set(); return owed;', 'the-repair-knows-no-debt') });
  ok(same(now, { marks: [null, null, 'update'], first: [[true, true], [false, true], [false, false]], known: ['false false update older false', 'true true  cannot false'], then: [false, false, 'update'] }), '⑦ the one-shot repair of the lists skips a start that its record says still owes the add, and that one alone: the first pass then adds what began there and asks about the rest, and an older one ends out', now);
  ok(red.marks[0] === 'update' && red.first[0][0] === false && red.known[1].startsWith('false false'), '⑦ RED (the repair is told of no debt): it marks the conversation out, and the start\'s own add never lands', red);
}

// ── ⑧ a job's record (M3) ───────────────────────────────────────────────────────────────────────────────────────────────
async function jobsMade(tag, AR = setupAgentRoutes) {
  return quietly(async () => {
    let spec = null; const w = world(tag, { AR, deps: { getJobs: () => ({ ready: true, create: (s) => { spec = s; return { error: 'a stand-in' }; } }) } }), out = {};
    w.machine.says = ANOTHER; w.open('j-own', { shows: begunHere() }); w.open('j-old', { shows: begunBefore() }); w.open('j-ask', { host: 'h1', shows: begunHere() }); w.open('j-none'); const far = w.open('j-cannot', { host: 'h1', shows: begunBefore() }); far._begunNot = { id: idOf(far), is: 'cannot', why: 'agent-older', groups: [] }; w.ops.settleBirthGroups(); await answered(w, 'j-ask');
    for (const [id, s] of w.active) { spec = null; await w.press('POST /api/agent/jobs', { headers: { authorization: 'Bearer ' + s.agentToken }, body: { cmd: { shell: 'true', cwd: s.cwd }, name: 'a job' } }); out[id] = spec ? (spec.owner.initialGroupIds || ['no field']).map((g) => g === w.gid).join() : 'not made'; }
    return out;
  });
}
{
  const now = await jobsMade('jobs'), red = await jobsMade('jobs-red', cutOf('src/agent-routes.js', 'initialGroupIds: startGroupsCounted(a.session),', 'initialGroupIds: a.session._initialGroupIds,', 'the-start-as-it-is').setupAgentRoutes);
  ok(same(now, { 'j-own': 'true', 'j-old': '', 'j-ask': 'true', 'j-none': 'true', 'j-cannot': 'true' }), '⑧ a job made in the window keeps the groups its maker\'s start counts for: none where the window shows an older conversation', now);
  ok(red['j-old'] === 'true', '⑧ RED (the start\'s list as it is): once its maker is stopped, the job of an older conversation is judged in the group', red);
  // …and the records on file, made before that was asked: judged at the read, by an id that carries its time
  const w = world('jobs-on-file'), owner = (id, more = {}) => ({ conversation: { id }, sessionCreatedAt: OPENED, hostId: null, cwd: '/w', initialGroupIds: [w.gid], ...more }), ON_FILE = [['begun here', owner(begunHere()), true], ['older', owner(begunBefore()), false], ['an id with no time', owner('c-no-time'), true], ['another machine\'s', owner(begunBefore(), { hostId: 'h1' }), true]];
  const judged = (M) => ON_FILE.map(([n, o]) => [n, M.stoppedOwnerGroupIds(w.tg, o.conversation.id, { cwd: o.cwd, hostId: o.hostId, initialGroupIds: M.ownerStartGroups(o) }).includes(w.gid)]), read = judged(MPW), old = judged(cutOf('src/server/mounts-plugins-wiring.js', 'Number(owner.startBegan) || owner.sessionCreatedAt) === false ? [] : init;', "Number(owner.startBegan) || owner.sessionCreatedAt) === 'never' ? [] : init;", 'the-record-as-written'));
  // …the one reader every door of a stopped conversation asks (row B-96a4: endedGroupsOf), handed that record whole
  const doors = (M) => ON_FILE.map(([n, o]) => [n, M.endedGroupsOf(w.tg, o.conversation.id, o).groups.includes(w.gid)]), stopped = doors(MPW), LOST = doors(cutOf('src/server/mounts-plugins-wiring.js', 'init = ownerStartGroups(at), when = ', 'init = at.initialGroupIds, when = ', 'its-start-as-written'));
  ok(same(stopped, read) && same(LOST.map(([, is]) => is), [true, true, true, true]), '⑧ …and so a stopped conversation is judged at its own doors: a wake grant, a job\'s channels (RED: its start as the record has it: the older one is in the group there)', { stopped, LOST });
  ok(same(read, ON_FILE.map(([n, , want]) => [n, want])) && old[1][1] === true, '⑧ a job on file whose maker\'s id is from before its window began is judged in no group by that start; an id that says no time, or another machine\'s, stands as written (RED: read as written, the older one\'s job is in)', { read, old });
}

// ── ⑨ the route: a press says so (M4) ───────────────────────────────────────────────────────────────────────────────────
async function posts(tag, opts = {}) {
  return quietly(async () => {
    const w = world(tag, opts), out = {}, said = async (name, id, more, at) => { const r = await w.post('bind', id, more, at); out[name] = [r.code, r.out.code || (r.out.pending ? 'pending' : 'added'), w.listed(id, at && at.g)].join(' '); };
    w.machine.says = ANOTHER; w.open('p-ask', { host: 'h1', shows: begunHere() }); w.open('p-old', { shows: begunBefore() }); w.open('p-old2', { shows: begunBefore() }); w.open('p-out', { shows: begunHere() }); w.open('p-free', { into: [], shows: begunBefore() }); const far = w.open('p-cannot', { host: 'h1', shows: begunBefore() }); far._begunNot = { id: idOf(far), is: 'cannot', why: 'agent-older', groups: [] }; w.ops.settleBirthGroups(); await answered(w, 'p-ask');
    const source = begunHere(), fork = w.open('p-fork', { shows: source }); fork._forkRequested = true; fork._forkSourceId = source;
    await said('a late add, while it is asked', 'p-ask'); await said('a late add of an older one', 'p-old'); await said('…to another group', 'p-old', {}, { g: w.other });
    await w.post('unbind', 'p-out'); await said('a late add of one taken out since', 'p-out'); await said('an add where no start stands', 'p-free'); await said('a late add where nothing can tell', 'p-cannot'); await said('a press on the older one', 'p-old', { press: true }); await said('an agent\'s own add of an older one', 'p-old2', {}, { by: w.active.get('p-out') });
    const more = await w.press('POST /api/tasks/:id/bind', { params: { id: w.other }, body: { sessionKey: 'webui:p-fork', webuiId: 'p-fork', fork: true } }), owes = fork._birthBind.groupIds.length; fork.backendSessionId = begunHere(); fork._forkRequested = false; w.ops.settleBirthGroups(); out['a fork\'s other group'] = [more.code, more.out.pending ? 'pending' : 'added', owes, w.listed('p-fork'), w.listed('p-fork', w.other)].join(' ');
    // …and taken out while it is asked: the start owes that add no more, whatever the answer is
    await w.post('unbind', 'p-ask'); w.machine.says = ownThread; const at = Date.now; Date.now = () => at() + 61000; try { await answered(w, 'p-ask'); } finally { Date.now = at; } out['taken out while it is asked'] = [w.listed('p-ask'), inOf(w, 'p-ask'), !!w.active.get('p-ask')._birthBind].join(' '); return out;
  });
}
{
  const now = await posts('posts'), want = { 'a late add, while it is asked': '200 pending false', 'a late add of an older one': '409 page_older false', '…to another group': '409 page_older false', 'a late add of one taken out since': '409 page_older false', 'an add where no start stands': '200 added true', 'a late add where nothing can tell': '200 added true', 'a press on the older one': '200 added true', 'an agent\'s own add of an older one': '200 added true', 'a fork\'s other group': '200 pending 2 true true', 'taken out while it is asked': 'false false false' };
  ok(same(now, want), '⑨ a post that does not say it is a press is a late add of an older page: while the start owes the group it is the hub\'s own, waited for; where the start has ended it is refused with «reload this page»; a person\'s press, an agent\'s own add and an add where no start stands are taken', { now, want });
  const red = await posts('posts-red', { WIRE: wireWith('said = p.press ? null : startAdd(p, req.params.id);', 'said = null;', 'every-post-is-a-press') });
  ok(red['a late add, while it is asked'] === '200 added true' && red['a late add of an older one'] === '200 added true', '⑨ RED (every post is taken for a press): a page opened before the update adds the older conversation by itself', red);
}

// ── ⑩ the page ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const pageSrc = text('src/lib/sidebar-tasks.js'), filled = (k, p = {}) => k.replace(/\{(\w+)\}/g, (_, n) => String(p[n]));
/** the page's own functions, cut from its source: the names' own block whole, the others by their brackets */
function pageOf(src, sent = []) {
  const cut = (head) => { const i = src.indexOf(`proto.${head}`), j = i < 0 ? -1 : src.indexOf('{', i + `proto.${head}`.length); let d = 0; for (let k = j; k >= 0 && k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return `${head.replace(' = ', ': ')} ${src.slice(j, k + 1)}`; } throw new Error('the page has no ' + head); };
  const block = (from, to) => { const i = src.indexOf(from), j = i < 0 ? -1 : src.indexOf(to, i); if (j < 0) throw new Error('the page has no ' + from); return src.slice(i, j); }, args = { ...PURE, tr: filled, sent, stripCwdHostLabel: (c) => String(c || '') };
  return new Function(...Object.keys(args), `const proto = {};\n${block('const START_CANNOT = {', '\n};')}\n};\n${block('  const leftSets = new WeakMap()', "  /** B-06de: a group's folder rows FOR MEMBERSHIP")}\n${/^  const rowOf = .*$/m.exec(src)[0]}\nreturn Object.assign(proto, { _folderRec: folderOf, ${cut('_memberFolderRecs = function(task)')}, ${cut('_taskBind = function(id, sessionOrKey)')}, _taskApi: (method, url, body) => { sent.push({ url, body }); }, _getSessionStateKey: (s) => (typeof s === 'string' ? s : s.sessionKey), _getLegacySessionId: (s) => (typeof s === 'string' ? '' : s.sessionId || null) });`)(...Object.values(args));
}
const NO_START = 'Nothing can tell whether this conversation began in this window, so the Task Group counts it as begun here.';
async function onThePage(tag, src = pageSrc) {
  return quietly(async () => {
    const w = world(tag), rowOf = (id) => { const s = w.active.get(id); return { webuiId: id, sessionKey: keyOf(s, id), sessionId: idOf(s), cwd: s.cwd, early: TGW.earlyIn(w.tg)(s, id), start: TGW.startIn(w.tg, keyOf)(s, id) }; }, group = () => w.tg.list().find((g) => g.id === w.gid), p = pageOf(src), out = {};
    w.machine.says = (s) => (s === w.active.get('v-old-agent') ? { state: 'own', threadId: idOf(s) } : ANOTHER()); w.open('v-own', { shows: begunHere() }); w.open('v-old', { shows: begunBefore() }); w.open('v-ask', { host: 'h1', shows: begunHere() }); w.open('v-old-agent', { host: 'h1', shows: begunHere() });
    const put = w.open('v-put', { into: [] }); await w.post('bind', 'v-put', { press: true }); put.backendSessionId = begunBefore(); w.open('v-typed', { backend: 'claude', args: ['--continue'] });   // …the last one shows no id
    w.ops.settleBirthGroups(); await answered(w, 'v-ask'); await answered(w, 'v-old-agent');
    for (const id of w.active.keys()) { const r = rowOf(id), l = p._startLineOf(group(), r); out[id] = { hub: inOf(w, id), page: p._membersOf(group(), [r]).get(p._memberKey(r))?.s === r, line: l ? [l.kind, l.text, l.tip || '', l.add || ''].join(' | ') : '', last: p._startedOlder(group(), [r]).length }; }
    const ask = rowOf('v-ask'); out.late = p._startLineOf(group(), { ...ask, start: { ...ask.start, late: true } })?.text; const old = rowOf('v-old'), sent = [], q = pageOf(src, sent); q._taskBind(w.gid, old);
    const r = await w.press('POST /api/tasks/:id/bind', { params: { id: w.gid }, body: sent[0].body }); out.press = [sent[0].body.press, r.code, inOf(w, 'v-old'), p._membersOf(group(), [rowOf('v-old')]).get(old.sessionKey)?.s != null, p._startLineOf(group(), old), rowOf('v-old').start === undefined]; return out;
  });
}
{
  const now = await onThePage('page'), want = { 'v-own': { hub: true, page: true, line: '', last: 0 }, 'v-old': { hub: false, page: false, line: 'older | Started here, not added: this conversation is older than the window |  | Add to Harbour works', last: 1 }, 'v-ask': { hub: true, page: true, line: '', last: 0 }, 'v-old-agent': { hub: true, page: true, line: `cannot | Counted as begun here | ${NO_START} That machine's agent is older; for windows opened after its update this is known. | `, last: 0 },
    'v-put': { hub: false, page: false, line: 'older | Put here before the window showed it, not added: this conversation is older than the window |  | Add to Harbour works', last: 1 }, 'v-typed': { hub: false, page: false, line: 'older | Started here, not added: this conversation is older than the window |  | Add to Harbour works', last: 1 }, late: 'Started here. Checking that this conversation began in this window.', press: [true, 200, true, true, null, true] };
  ok(same(now, want), '⑩ the page counts each of them as the hub does and says it in one line: an older one under the group with the press that adds it (one known older by a flag of its start too, though it shows no id), one being asked only once that takes long, one nothing can tell with the reason; and that press adds it', { now, want });
  const red = await onThePage('page-red', anchored(pageSrc, 'f && startAnswer(f.is).counts ? [', 'f ? [', 'the page counts every start'));
  ok(['v-old', 'v-put'].every((id) => red[id].page === true && red[id].hub === false), '⑩ RED (the page counts every start): the board shows the older conversation in the group while every right says out', red);
  // …added by that press and then taken out: nothing is said of it, though the row still carries the older word
  const after = async (tag, src = pageSrc) => { const w = world(tag), p = pageOf(src), s = w.open('v-was', { shows: begunBefore() }); w.ops.settleBirthGroups(); const r = { webuiId: 'v-was', sessionKey: keyOf(s, 'v-was'), sessionId: idOf(s), cwd: s.cwd, start: TGW.startIn(w.tg, keyOf)(s, 'v-was') }, line = () => (p._startLineOf(w.tg.list().find((g) => g.id === w.gid), r) || {}).kind || null, o = [line()]; await w.post('bind', 'v-was', { press: true }); o.push(line()); await w.post('unbind', 'v-was'); o.push(line()); return o; };
  const gone = await after('taken-out-after'), goneRed = await after('taken-out-after-red', anchored(pageSrc, 'if (this._membership(task, s) || this._takenOutOf(task, s)) return null;', 'if (this._membership(task, s)) return null;', 'taken out is not asked'));
  ok(same(gone, ['older', null, null]) && goneRed[2] === 'older', '⑩ added by that press and taken out again: nothing is said of it (RED: the line and its press are back)', { gone, goneRed });
  // …and a row drawn because its window was looked at is drawn under its group too
  const side = text('src/lib/sidebar.js'), opened = (src) => { const i = src.indexOf('  _openFolderOf(sessionId) {'), got = [], div = { _lazyItems: [{ sessionId: 'one' }], _lazyOpts: { group: 'its group' }, dataset: { lazy: 'far' }, style: {}, appendChild() { } }, el = { querySelector: () => div, classList: { contains: () => false } };
    new Function(`return { ${src.slice(i, src.indexOf('\n  }\n', i) + 4)} };`)()._openFolderOf.call({ _openTeamOf: () => false, listEl: { querySelectorAll: () => [el] }, _buildSessionCard: (s, o) => { got.push((o && o.group) || null); } }, 'one'); return got; };
  const drawn = opened(side), drawnRed = opened(anchored(side, 'this._buildSessionCard(s, sessionsDiv._lazyOpts || {}));   // under its group', 'this._buildSessionCard(s));   // under its group', 'drawn without its group'));
  ok(same(drawn, ['its group']) && same(drawnRed, [null]), '⑩ a row drawn because its window was looked at knows its group, so it says that line too (RED: drawn with no group, it stands there as a member)', { drawn, drawnRed });
  // both lists of the live conversations carry that word; a credential's read of it gets none
  const srv = text('server.js'); let seen = null; { const w = world('told'), s = w.open('v-c', { shows: begunBefore() }); w.ops.settleBirthGroups(); seen = [TGW.startIn(w.tg, keyOf)(s, 'v-c').is, TGW.startIn(w.tg, keyOf)(s, 'v-c', { page: false }) === undefined]; }
  ok(same(seen, ['older', true]) && srv.split(' start: startOf(s, id), ').length === 2 && /setupSessions\(\{ activeSessions,[^\n]* startOf, /.test(srv) && text('src/routes/sessions.js').includes("start: typeof ctx.startOf === 'function' ? ctx.startOf(s, id, { page }) : undefined,"), '⑩ both lists of the live conversations carry it, to a page and to no credential', { seen });
}

// ── ⑪ the live roster is read anew when the answer moves ────────────────────────────────────────────────────────────────
{
  const moved = (tag, RP) => { const w = world(tag), id = 'w-l', s = w.open(id, { shows: null, into: [w.gid] }); s.backendSessionId = 'thread-without-a-time'; const R = RP.sessionRoster({ sessions: () => w.active, tasks: () => w.tg, addressableId: LOCK.addressableId, statusKey: keyOf }), pass = RP.createRosterPass(R.build, { fingerprint: R.fingerprint }), a = pass.sessionOf(idOf(s)).groups.length; s._begunNot = { id: idOf(s), is: 'older', why: 'before', groups: [w.gid] }; return [a, pass.sessionOf(idOf(s)).groups.length]; };   // …inside one synchronous run: nothing else of the roster has moved
  const now = moved('roster', ROSTER), red = moved('roster-red', cutOf('src/server/roster-pass.js', 's.cwd == null ? null : s.cwd, startWord(s), ', 's.cwd == null ? null : s.cwd, ', 'the-answer-is-not-in-it'));
  ok(same(now, [1, 0]) && same(red, [1, 1]), '⑪ the answer is part of what the live roster stands on: it moves, and the roster is read anew (RED: the older one stays in the group for whoever judges by the roster in that run)', { now, red });
}

// ── ⑫ a Claude terminal's transcript ────────────────────────────────────────────────────────────────────────────────────
{
  const SS = require('../src/session-store.js'), look = async (st, more = {}) => { const kinds = [], r = await SS.transcriptBegunSince('c-1', '/w', OPENED, { because: (k) => kinds.push(k), pathOf: () => '/t/c-1.jsonl', hung: () => false, fsp: { stat: async () => { if (!st) throw Object.assign(new Error('gone'), { code: 'ENOENT' }); return st; } }, index: async () => ({ ok: true, has: () => false, at: () => null }), configDir: '', homeConfig: '/h/.claude', ...more }); return `${r} ${kinds.join()}`; };
  const got = [await look({ birthtimeMs: OPENED + 10, ctimeMs: OPENED + 20 }), await look({ birthtimeMs: OPENED - 10, ctimeMs: OPENED + 20 }), await look({ birthtimeMs: 0, ctimeMs: OPENED }), await look({ birthtimeMs: OPENED + 5, ctimeMs: OPENED + 5 }), await look(null), await look(null, { configDir: '/another/.claude' })];
  ok(same(got, ['true ', 'false ', 'null no-birth', 'null birth-moves', 'true ', 'null other-config']), '⑫ its transcript\'s birth tells it; a storage that keeps no birth, and a Claude folder that is not the one looked in, are named as what no later look changes', got);
  // a birth that IS the last change: a file just made looks so once; one that looks so again after a change is on a storage that keeps none
  const twice = (tag, moves) => quietly(async () => { const real = SS.transcriptBegunSince, w = world(tag), id = 'w-j', s = w.open(id, { backend: 'claude', shows: 'c-of-no-time' }), at = Date.now; let n = 0; SS.transcriptBegunSince = async (_c, _d, _s, { because }) => { because('birth-moves', moves ? ++n : 7); return null; };
    try { w.ops.settleBirthGroups(); await answered(w, id); const first = s._begunNot && s._begunNot.why; Date.now = () => at() + 61000; await answered(w, id); return [first, s._begunNot && s._begunNot.why, w.listed(id)]; } finally { SS.transcriptBegunSince = real; Date.now = at; } });
  const moved = await twice('birth-moves', true), still = await twice('birth-stands', false);
  ok(same(moved, [null, 'no-birth', true]) && same(still, [null, null, false]), '⑫ …a birth that moves with the last change is none: known at the second look, and the start counts as before; one that has not moved yet is asked again', { moved, still });
  // WHERE THIS ROAD ENDS (row B-0848). It reads such a terminal's own id once, two seconds after its start (the program's lock has held it since a tenth of a second); the program writes the older one into that same lock when it goes on with it, and this road never reads it again: a window whose program went on is noticed at the program's own next call (src/server/window-standing.js; its legs: test-window-goes-on ⑥)
  const goesOn = await quietly(async () => {
    const real = SS.transcriptBegunSince, w = world('first-id-alone'), id = 'w-first', s = w.open(id, { backend: 'claude' }), due = [], at = Date.now; let holds = 'c-fresh'; SS.transcriptBegunSince = async (cid) => cid === 'c-fresh';
    const look = () => LOCK.armLockCapture({ id, session: s, activeSessions: w.active, attempt: () => holds, onAdopt: (c) => LOCK.adoptCapturedId(s, c), schedule: (fn, ms) => { due.push({ fn, ms }); } }), step = () => { const t = due.shift(); t.fn(); return t.ms; }, now = () => [idOf(s), LOCK.begunWord(s), w.listed(id), inOf(w, id), TGW.startIn(w.tg, keyOf)(s, id) || null];
    try { look(); const o = { readAfter: step() }; await answered(w, id); w.ops.settleBirthGroups(); o.first = now(); holds = 'c-older'; Date.now = () => at() + 3600000; look(); step(); await answered(w, id); o.later = now(); o.wanted = LOCK.lockCaptureWanted(s); o.due = due.length; return o; } finally { SS.transcriptBegunSince = real; Date.now = at; }
  });
  ok(same(goesOn, { readAfter: 2000, first: ['c-fresh', 'own', true, true, null], later: ['c-fresh', 'own', true, true, null], wanted: false, due: 0 }), '⑫ WHERE THIS ROAD ENDS (row B-0848): a terminal whose program goes on with an older conversation after the first look keeps its first id: the hub calls it its own, it stays a member, and its row says nothing', goesOn);
}

// ── ⑬ a restart goes on with what the start still owed ──────────────────────────────────────────────────────────────────
// A restart resumes the conversation in a window of its own and names at most a group that lists it already (src/ws-create.js lays there what the run it names still owed: test-restart-kept-run ⑥). Its window opened AFTER the conversation began, so its own time would call it older
{
  const PLAIN = (w, b) => [w.listed('w-b'), inOf(w, 'w-b'), LOCK.begunWord(b), !!b._birthBind];
  /** `w-a` shows `shows` and ends while its group has no answer yet; `w-b` is its restart. `first` = what happens before that end, `between` = after it */
  const restarted = async (tag, { shows = begunHere(), carried = PURE.startCarried, first = () => { }, between = async () => { }, back, opts = {}, kind = {}, there = null, next = {} } = {}) => {
    const w = world(tag, opts), a = w.open('w-a', { shows, ...kind }); if (there) a._openedThere = there; first(w); const owes = carried(a), key = keyOf(a, 'w-a'); w.active.delete('w-a'); await between(w, key);
    let b = w.open('w-b', { resume: shows, into: [], ...kind, ...next }); b.createdAt = b._startAskedAt = Date.now() + 1000; if (owes) Object.assign(b, PURE.startGoesOn(owes));
    w.records.set(b.sockName, JSON.parse(JSON.stringify({ ...w.records.get(b.sockName), createdAt: b.createdAt, startOwes: b._birthBind, begunNot: b._begunNot || undefined, begunId: b._begunId || undefined, taskIds: b._initialGroupIds })));
    if (back) b = w.again('w-b', { back });
    const waits = inOf(w, 'w-b'); w.ops.settleBirthGroups(); await w.onDisk(); return { w, a, b, owes, waits, now: PLAIN(w, b), row: (TGW.startIn(w.tg, keyOf)(b, 'w-b') || {}).is || null, kept: w.records.get(b.sockName) };
  };
  const own = await restarted('goes-on'), older = await restarted('goes-on-older', { shows: begunBefore() }), lost = await restarted('goes-on-red', { carried: () => null });
  const untimed = await restarted('goes-on-red-2', { carried: (s) => { const c = PURE.startCarried(s); delete c.mark.start; return c; } });
  ok(own.waits === true && same(own.now, [true, true, 'own', false]) && own.kept.startOwes === null && own.kept.begunId === idOf(own.b) && own.b.createdAt !== own.a.createdAt, '⑬ a conversation restarted before the group of its start had it: the start goes on, it counts meanwhile and joins; its record says that it is owed no more, and whose it is', { waits: own.waits, now: own.now, kept: own.kept });
  ok(same(older.now, [false, false, 'older', false]) && older.row === 'older', '⑬ …an older one brought back in that window is not added by its restart either, and its row says so', { now: older.now, row: older.row });
  ok(same(lost.now.slice(0, 2), [false, false]) && same(untimed.now, [false, false, 'older', false]), '⑬ RED (a restart takes nothing along; or the debt without the time of the start that has it): the conversation begun in that very window is in no group', { lost: lost.now, untimed: untimed.now });
  // …what was settled is settled, and who was taken out in between stays out: by a person whatever the time, by an agent of the group judged by the time of the start that owes
  const settled = await restarted('goes-on-settled', { first: (w) => w.ops.settleBirthGroups() }), takeOut = (by) => (w, key) => (by === 'agent' ? w.tg.unbind(w.gid, key, { by }) : w.press('POST /api/tasks/:id/unbind', { params: { id: w.gid }, body: { sessionKey: key } }));
  const person = await restarted('goes-on-out-person', { between: takeOut('person') }), out = await restarted('goes-on-out', { between: takeOut('agent') }), outRed = await restarted('goes-on-out-red', { between: takeOut('agent'), opts: { OPS: opsWith('{ start: first ? first.asked : startAskedAt(s), ', '{ start: startAskedAt(s), ', 'the-time-of-the-restart') } });
  ok(settled.owes === null && same(settled.now.slice(0, 2), [true, true]) && settled.b._birthBind === null && same(person.now.slice(0, 2), [false, false]) && same(out.now.slice(0, 2), [false, false]) && same(outRed.now.slice(0, 2), [true, true]), '⑬ one its group has already owes nothing; one a person or an agent took out between the two runs stays out (RED: judged by the restart\'s own time, the one an agent took out comes back)', { settled: settled.now, person: person.now, out: out.now, outRed: outRed.now });
  // …over a restart of VibeSpace too: the times stand in the record beside the debt
  const over = await restarted('goes-on-over', { back: PURE.startBack }), cutPure = require(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), ", ...(raw.start && typeof raw.start === 'object' ? { start: startKept(raw.start) } : {})", '', 'the record drops the times'), 'the-record-drops-the-times'));
  const overRed = await restarted('goes-on-over-red', { back: cutPure.startBack });
  ok(same(over.now, [true, true, 'own', false]) && same(overRed.now.slice(0, 3), [false, false, 'older']), '⑬ …and over a restart of VibeSpace (RED: its record drops those times)', { over: over.now, overRed: overRed.now });
  // …a Claude terminal's transcript is asked by the first start's time; a paired machine's terminal goes by the time that machine gave, and one that never gave it takes nothing along: nothing could tell it later
  const SS = require('../src/session-store.js'), real = SS.transcriptBegunSince, asked = []; SS.transcriptBegunSince = async (_c, _d, since) => { asked.push(since); return since <= OPENED; };
  try { const c = await restarted('goes-on-claude', { shows: 'c-of-no-time', kind: { backend: 'claude' } }); await answered(c.w, 'w-b'); ok(same(asked, [OPENED]) && same(PLAIN(c.w, c.b), [true, true, 'own', false]), '⑬ …a Claude terminal: its transcript is asked by the time of the start that owes', { asked, now: PLAIN(c.w, c.b) }); } finally { SS.transcriptBegunSince = real; }
  const paired = await restarted('goes-on-paired', { kind: { host: 'h1' }, there: OPENED }), mute = await restarted('goes-on-paired-mute', { kind: { host: 'h1' } });
  ok(same(paired.now, [true, true, 'own', false]) && paired.w.machine.asked === 0 && mute.owes === null, '⑬ …a paired machine\'s terminal by the time that machine gave, asking it nothing; one that never gave it takes nothing along', { paired: paired.now, asked: paired.w.machine.asked, mute: mute.owes });
  // …a TERMINAL's start opened again as a CHAT (a message to a conversation that ended does so): what a chat shows is its start's own, but that start was a terminal's, where a person can bring an older one back. The kind of the first window goes along with its times; and a chat's start is its own in whatever window it goes on
  const byThisWindow = CUT.write('src/claude-lock-capture.js', anchored(text('src/claude-lock-capture.js'), "if (first ? first.chat : session.mode === 'chat')", "if (session.mode === 'chat')", 'the kind of this window'), 'the-kind-of-this-window'), BY_IT = opsWith("transcriptBegan } = require('../claude-lock-capture.js')", `transcriptBegan } = require(${JSON.stringify(byThisWindow)})`, 'judged-by-this-window');
  const CHAT = { next: { mode: 'chat' } }, woken = [await restarted('goes-on-chat', { ...CHAT }), await restarted('goes-on-chat-older', { ...CHAT, shows: begunBefore() }), await restarted('goes-on-chat-older-over', { ...CHAT, shows: begunBefore(), back: PURE.startBack })];
  const wokenRed = await restarted('goes-on-chat-red', { ...CHAT, shows: begunBefore(), opts: { OPS: BY_IT } });
  ok(same(woken.map((x) => x.now), [[true, true, 'own', false], [false, false, 'older', false], [false, false, 'older', false]]), '⑬ …a terminal\'s start opened again as a chat is judged as the terminal\'s it was: its own conversation joins, an older one brought back there does not, over a restart of VibeSpace too', woken.map((x) => x.now));
  ok(wokenRed.w.listed('w-b') === true, '⑬ RED (judged by the kind of the window it goes on in): the older one joins the group', wokenRed.now);
  const fromChat = await restarted('goes-on-from-chat', { shows: 'c-of-no-time', kind: { backend: 'claude', mode: 'chat' }, next: { mode: 'terminal' } });
  ok(same(fromChat.now, [true, true, 'own', false]), '⑬ …and a chat\'s start is its own in a terminal too: nothing is asked', fromChat.now);
  // …the debt of a terminal whose thread was let go: a group somebody took THAT one out of afterwards still takes the next one, by the moment it was let go, which goes along
  const nextOf = (opts = {}) => { const next = begunHere(), old = begunHere(); return restarted('goes-on-next' + (opts.OPS ? '-red' : ''), { shows: next, opts, first: (w) => {
    const a = w.active.get('w-a'); a.backendSessionId = old; w.ops.settleBirthGroups(); if (!w.listed('w-a')) throw new Error('NOT FORMED: its first thread is in the group');
    letGoIn(w, PURE.birthBindOwed)('w-a', a, { cmd: 'a-stand-in', args: ['new'] }); a._letGoAt -= 50; w.tg.unbind(w.gid, 'codex:' + old, { by: 'person' }); a.backendSessionId = next; if (!a._birthBind || !a._birthBind.follows) throw new Error('NOT FORMED: the debt follows the thread let go');
  } }); };
  const after = await nextOf(), afterRed = await nextOf({ OPS: opsWith('first ? first.letGo : s._letGoAt', 's._letGoAt', 'when-it-was-let-go-is-lost') });
  ok(same(after.now, [true, true, 'own', false]) && afterRed.w.listed('w-b') === false, '⑬ …a terminal\'s next thread, restarted before its group had it: the group takes it though somebody took the thread before it out since (RED: when that one was let go is not known, and the group lets the next one go)', { after: after.now, afterRed: afterRed.now });
  // …and the journal does not say that its groups do not have it while its restart goes on with that. (Counted by the scene, its window named after it: one of an earlier scene that the clock asks again says its own in the same moment)
  const inFlight = (tag, goes, settles = false, opts = {}) => quietly(async (said) => { const w = world(tag, opts), id = 'w-' + tag; let tell = null; w.machine.says = () => new Promise((r) => { tell = r; }); const a = w.open(id, { host: 'h1', shows: begunHere() }); await passed(w); a._openedThere = OPENED; const owes = PURE.startCarried(a); w.active.delete(id);
    if (goes) Object.assign(w.open('w-b', { host: 'h1', resume: idOf(a), into: [] }), PURE.startGoesOn(owes)); if (settles) { w.ops.settleBirthGroups(); await w.onDisk(); if (w.active.get('w-b')._birthBind) throw new Error('the scene does not form: the restart has not settled it'); } tell({ state: 'own', threadId: idOf(a), openedAt: OPENED }); for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); return said.filter((l) => l.includes(id + ENDED)).length; });
  const quietNow = await inFlight('goes-on-said', true), saidAlone = await inFlight('goes-on-said-red', false), settledFirst = await inFlight('goes-on-said-settled', true, true), settledRed = await inFlight('goes-on-said-settled-red', true, true, { OPS: opsWith("(!!(x._birthBind && x._birthBind.start) || (!!owed && owed.every((g) => (x._initialGroupIds || []).includes(g))))", '!!(x._birthBind && x._birthBind.start)', 'only-while-it-owes') });
  ok(quietNow === 0 && saidAlone === 1 && settledFirst === 0 && settledRed === 1, '⑬ …the journal says nothing of that end while its restart goes on with the debt, nor once that restart is in its groups (CONTROL: an end with no restart is said. RED, quiet only while it is owed: «do not have it» of a conversation they have)', { quietNow, saidAlone, settledFirst, settledRed });
  // …BEFORE that restart is there (a page sends it a moment after the end, and its create waits for more), the line says only what stays true: that they do not have it NOW. It goes by the note of that end, which is what a restart is handed; and a group somebody had put the window in by hand is said in every case, for no restart takes that entry along
  const NOTES = require('../src/server/conversation-ops.js'), gap = (tag, { there = OPENED, put = false, before = false, OPS = null } = {}) => quietly(async (said) => {
    const w = world(tag, { OPS }), id = 'w-' + tag, notes = OPS || NOTES, ticks = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); }; let tell = null; w.machine.says = () => new Promise((r) => { tell = r; });
    const a = w.open(id, { host: 'h1', shows: put ? null : begunHere() }); if (put) { await w.post('bind', id, { press: true }, { g: w.other }); a.backendSessionId = begunHere(); } await passed(w); a._openedThere = there;
    notes.noteRun(w.active, id, a); w.active.delete(id); const { owes } = notes.runOf(w.active, id), restart = () => { Object.assign(w.open('w-b', { host: 'h1', resume: idOf(a), into: [] }), owes ? PURE.startGoesOn(owes) : {}); };
    if (before) restart(); tell({ state: 'own', threadId: idOf(a), openedAt: OPENED }); await ticks(); const lines = said.filter((l) => l.includes(id + ENDED)).map((l) => l.split(ENDED + ': the Task Groups it ')[1]); if (!before) restart(); w.ops.settleBirthGroups(); await w.onDisk(); return [...lines, w.listed('w-b')];
  });
  const STARTED = 'was started in', PUT = 'was put in before it showed its id', NOT = ' do not have it; a person can add the conversation', NOW = ' do not have it now; a restart of it goes on with those it was started in, else a person can add the conversation';
  const opens = await gap('goes-on-gap'), carriesNone = await gap('goes-on-gap-mute', { there: null }), both = await gap('goes-on-gap-put', { put: true }), byHand = await gap('goes-on-put', { put: true, before: true });
  ok(same(opens, [STARTED + NOW, true]) && same(carriesNone, [STARTED + NOT, false]), '⑬ …an answer that comes after the window\'s end and before its restart is there: the groups do not have it NOW, and that restart goes on with them, as it then does; a run whose note owes nothing (its machine gave the time only with that late answer) is said as ever, and stays out', { opens, carriesNone });
  ok(same(both, [`${STARTED} or ${PUT}${NOW}`, true]) && same(byHand, [PUT + NOT, true]), '⑬ …a group somebody had put the window in by hand is named too, also while the restart goes on with the debt: that one stays without it', { both, byHand });
  const flatly = await gap('goes-on-gap-red', { OPS: opsWith("${goesOn ? ' now; a restart of it goes on with those it was started in, else' : ';'}", ';', 'said-for-good') }), byWindow = await gap('goes-on-gap-mute-red', { there: null, OPS: opsWith('goesOn = owed && !!(runOf(D().activeSessions, id) || {}).owes;', "goesOn = owed && !!require('../task-membership.js').startCarried(s);", 'judged-by-the-window') }), hushed = await gap('goes-on-put-red', { put: true, before: true, OPS: opsWith('if (owed || put) console.warn(', 'if (owed) console.warn(', 'the-press-is-not-said') });
  ok(same(flatly, [STARTED + NOT, true]) && same(byWindow, [STARTED + NOW, false]) && same(hushed, [true]), '⑬ RED (said for good: «do not have it» of a conversation that joins a moment later; judged by the window and not by its note: a restart is promised that brings nothing; the entry made by hand is not looked at: nobody hears that that group stays without it)', { flatly, byWindow, hushed });
  // …and a job the restarted window makes while the debt stands keeps the groups it was made in once its maker is stopped: its record holds the first start's time beside the window's own
  const jobOf = (tag, { shows = begunHere(), AR = setupAgentRoutes, M = MPW } = {}) => quietly(async () => {
    let spec = null; const w = world(tag, { AR, deps: { getJobs: () => ({ ready: true, create: (s) => { spec = s; return { error: 'a stand-in' }; } }) } }), make = async (id, s) => { spec = null; await w.press('POST /api/agent/jobs', { headers: { authorization: 'Bearer ' + s.agentToken }, body: { cmd: { shell: 'true', cwd: s.cwd }, name: 'a job' } }); if (!spec) throw new Error('the scene does not form: no job was made in ' + id); const o = JSON.parse(JSON.stringify(spec.owner)); return [o.startBegan || null, M.ownerStartGroups(o).includes(w.gid)]; };
    const a = w.open('w-a', { shows }), first = await make('w-a', a), owes = PURE.startCarried(a); w.active.delete('w-a'); const b = w.open('w-b', { resume: shows, into: [] }); b.createdAt = b._startAskedAt = Date.now() + 1000; Object.assign(b, PURE.startGoesOn(owes)); return [...first, ...await make('w-b', b)];
  });
  const itsJob = await jobOf('goes-on-job'), olderJob = await jobOf('goes-on-job-older', { shows: begunBefore() });
  const unsaid = await jobOf('goes-on-job-red', { AR: cutOf('src/agent-routes.js', '      ...(startBeganThen(a.session) ? { startBegan: startBeganThen(a.session) } : {}),', '', 'the-job-does-not-say-since-when').setupAgentRoutes }), unread = await jobOf('goes-on-job-red-2', { M: cutOf('src/server/mounts-plugins-wiring.js', 'Number(owner.startBegan) || owner.sessionCreatedAt', 'owner.sessionCreatedAt', 'since-when-is-not-read') });
  ok(same(itsJob, [null, true, OPENED, true]) && same(olderJob, [null, false, OPENED, false]), '⑬ …a job made in the restarted window while its group is still owed the conversation is judged in that group as one made in the first window is; that of an older conversation in neither', { itsJob, olderJob });
  ok(same(unsaid, [null, true, null, false]) && same(unread, [null, true, OPENED, false]), '⑬ RED (the job does not say since when, or nobody reads it): by the restarted window\'s own time its maker is an older conversation, and the job is in no group', { unsaid, unread });
}

report();
