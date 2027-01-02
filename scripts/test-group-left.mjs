#!/usr/bin/env node
// LEAVING A TASK GROUP IS REAL (row B-34bd). A conversation STARTED in a Task Group carries that group on its own session
// (`_initialGroupIds`, in its session's record), beside the group's own member list: the store counts both, so that a
// conversation belongs from its first turn, before it has an id of its own to be listed by. «Remove from group» wrote the
// member list alone: the person's board showed the conversation out, and every reader went on counting it in.
// THE LAW: once a person has taken a conversation out of a group, no reader counts it in — the context it is sent, the
// group's log and backlog, who may write to it and to whom it may write, every grant given to the group (a browser profile,
// a channel, a vault entry, an automation key, a machine's exit, a window, a connection), its jobs; nor after a restart.
//   ① the scene forms: two conversations started in the group (their start's group bound through the one writer once they have
//     an id), one of them stays; a third added by a person. The other started one and the added one are taken out by the person's own road, the route the page calls.
//   ② what reaches a person or an agent, through the REAL routes over the REAL store: the hooks' context, the group's log
//     (written, read), the peers each way, the conversation's own «what may it use», the live roster the channels judge by.
//   ③ EVERY READER BY ITS OWN WORDS: each place of src/ and server.js that hands a conversation's start group to the store
//     is cut out of the source by its own brackets and asked, with these conversations in it. A new one is read the day it
//     is written; a place that names the start group in any other way needs a row that says why (the census).
//   ④ the job a stopped conversation left (judged by the start group its record keeps), and the next start of VibeSpace.
//   ⑤ the ways out beside that route: the members written whole.
//   ⑥ what must not be lost with the cure: a start's group before the conversation has an id, and where its bind never
//     landed; and a person who adds it again.
// THE CURE'S OWN LAWS (主开发 r15842), each beside a copy of the product that lacks it and is red for that:
//   ⑦ every road out writes who took it out (a person, an agent, the archive) · ⑧ who may put it back: a person whom anybody took
//     out, an agent nobody a person took out (one row or the whole list), a start's own late add nobody a person took out, nor anybody taken out since that
//     start (a resume from a page that has not heard of the removal is one) · ⑨ the mark moves with the
//     members at an id change, and a job left under the old id is judged by it, whichever came first, the change or the removal · ⑩ what was done before it had an id · ⑪ a terminal
//     whose machine opened a new program · ⑫ the bound · ⑬ a member by its folder, and the page · ⑭ a backup read back ·
//   ⑮ a fork, which carries its source's id until it has its own: whoever took the source out decided about the source; and the page's doors go by the row
//     that was pressed (the board, the group's window, a window's menu, Properties for the fork's whole life, a drop, a press on a fork that has ended
//     meanwhile); a waiting fork is a row beside its source, whose status and badge are its own; the list that holds a landed id goes out first · ⑯ one name for each conversation, however it is written · ⑰ the archive's
//     mark goes with the archive; a start asked before the press · ⑱ what a start asks before its session stands, by the conversation's name.
// THE LISTS WRITTEN BEFORE (主开发 r15938): ⑲ the one-shot migration: a list says what the board showed before it, nobody the board showed as
//   out comes in by it (but one whose resume gave it a new id before the lists followed one: nobody took it out); the restore and the passes that run
//   beside it, the owners of stopped jobs; through the store and over the file alone, run twice. THE ONE QUESTION (主开发 r15951): ⑳ isMemberOf, asked by the index, by
//   the walk and for a group the two leave out («taken out, then the group archived»).
// Each answer is asked of the member index AND of the walk behind it (inOf).
// CONTROL in every leg: the conversation a person ADDED is out at every reader after the same press, so a red is the start
// group's and nothing else's.
// Run: node scripts/test-group-left.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-group-left-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker();
const { TaskGroupManager } = require('../src/task-groups.js');
const { setupAgentRoutes } = require('../src/agent-routes.js');
const TGW = require('../src/server/task-groups-wiring.js');
const { sessionRoster } = require('../src/server/roster-pass.js');
const { stoppedOwnerGroupIds } = require('../src/server/mounts-plugins-wiring.js');
const { spawnGroupIds } = require('../src/new-session-spec.js');
const PURE = require('../src/task-membership.js');

const TITLE = 'Harbour works', OBJECTIVE = 'the harbour objective, told to its members';
const keyOf = (s, id) => (s.claudeSessionId || s.backendSessionId ? `${s.backend}:${s.claudeSessionId || s.backendSessionId}` : `webui:${id}`);
const idOf = (s) => s.claudeSessionId || s.backendSessionId || null;
/** its window's own start began it: what the hub has asked and keeps of such a one (`_begunId`; a terminal's transcript, a machine's agent), here of whatever id it has. Not copied by a spread: said again of a copy */
const begunHere = (s) => Object.defineProperty(s, '_begunId', { get() { return idOf(this); }, set() { }, enumerable: false, configurable: true });

/** One world: the real store, the real Task Group routes and agent routes on a stand-in app, and the conversations. */
function world(tag, { TG = TaskGroupManager, OPS = null, WIRE = TGW, AR = setupAgentRoutes, names = TGW.memberNames, manager = false, landed = null, deps = {} } = {}) {
  const dataDir = path.join(ROOT, tag), cwd = path.join(ROOT, tag + '-elsewhere'); fs.mkdirSync(dataDir, { recursive: true }); fs.mkdirSync(cwd, { recursive: true });
  const told = [], active = new Map(), routes = {}, tg = new TG({ dataDir, homeDir: path.join(ROOT, tag + '-home'), ...names(active, keyOf), onChange: (ch) => { told.push(...((ch && ch.ids) || [])); } });
  const app = { get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; }, patch: (p, h) => { routes['PATCH ' + p] = h; }, delete: (p, h) => { routes['DELETE ' + p] = h; }, put() { }, use() { } };
  const { convOps } = WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}) }, activeSessions: active, sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
  const getSessionKey = (s) => (idOf(s) ? `${s.backend}:${idOf(s)}` : null); convOps.provide({ activeSessions: active, getSessionKey });
  const ops = (OPS || convOps).forDeps({ tasks: tg, activeSessions: active, getSessionKey, membersLanded: landed ? () => landed(tg) : undefined });   // this world's own (`OPS`: a copy)
  AR({ app, activeSessions: active, tasks: tg,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => { }, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' },
    userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) },
    ...(manager ? { readUserState: () => ({ sessionConfigs: { 'claude:c-mgr': { groupManager: true } } }) } : {}),
    sessionStatusKey: keyOf, serverSetting: (k) => (manager && k === 'agents.allowGroupManagement' ? true : undefined), scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null, ...deps });
  const g = tg.create({ title: TITLE, objective: OBJECTIVE });
  /** a conversation of this hub, its folder in no group; `into`: the groups its start named */
  // (row B-16eb: each conversation here BEGAN in its window, under whatever id it has at the moment; those that did not have a suite of their own, test-older-conversation-start)
  const conv = (id, name, { into = [], own = `c-${id}` } = {}) => { const s = { agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: own, backendSessionId: own, cwd, name, host: null, mode: 'terminal', createdAt: 1, _initialGroupId: into[0] || null, _initialGroupIds: into }; if (into.length) s._birthBind = { groupId: into[0], groupIds: into, by: null }; begunHere(s); active.set(id, s); return s; };
  const press = (route, req = {}) => new Promise((resolve, reject) => {
    let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; }, setHeader: () => res };
    const h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
    try { const r = h({ headers: {}, query: {}, params: {}, body: {}, get: () => undefined, ...req }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
  });
  const as = (s, route, req = {}) => press(route, { ...req, headers: { authorization: 'Bearer ' + s.agentToken } });
  const mgr = manager ? conv('mgr', 'The manager') : null;
  /** a fork that still carries its source's id: what its row, and every ask, shows of it until its first input */
  const forkOf = (src, id, into = []) => { const f = conv(id, `A fork of ${src.name}`, { into, own: idOf(src) }); f._forkRequested = true; f._forkSourceId = idOf(src); f.forkedFrom = []; return f; };
  return { tg, dataDir, active, press, as, conv, forkOf, convOps, ops, mgr, told, gid: g.id, listed: (s, id) => (tg.get(g.id).sessions || []).includes(keyOf(s, id)) };
}

// ── ③'s reader: every object literal that hands a start group, cut by its own brackets ──────────────────────────────────
const inside = (t, open) => { let d = 0, q = null; for (let k = open; k < t.length; k++) { const ch = t[k];
  if (q) { if (ch === '\\') { k++; continue; } if (ch === q) q = null; continue; }
  if (ch === "'" || ch === '"' || ch === '`') { q = ch; continue; }
  if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return t.slice(open, k + 1); } } return null; };
const comment = (t, i) => { const from = t.lastIndexOf('\n', i) + 1, head = t.slice(from, i); return /^\s*(?:\/\/|\*|\/\*)/.test(head) || head.includes('//'); };
const srcFiles = fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).map((f) => `src/${String(f).split(path.sep).join('/')}`).filter((f) => f.endsWith('.js')).concat('server.js').sort();
/** → [{ at: 'file:line', text, own }] — `own`: it names a session's own field; and the lines of a file that name one outside any such literal */
function handsOf(file, t) {
  const hands = [], spans = [];
  for (let i = t.indexOf('initialGroupId'); i >= 0; i = t.indexOf('initialGroupId', i + 1)) {
    if (!/[\s,{]/.test(t[i - 1] || ' ') || comment(t, i) || spans.some(([a, b]) => i > a && i < b)) continue;
    let open = -1; for (let k = i, d = 0; k >= 0 && k > i - 1200; k--) { if (t[k] === '}') d++; else if (t[k] === '{') { if (d === 0) { open = k; break; } d--; } }
    const lit = open < 0 ? null : inside(t, open);
    if (!lit || !/^\{\s*(?:\.\.\.groupName, )?(?:sessionKey|cwd)\b/.test(lit) || /=>|\bif \(|;/.test(lit)) continue;   // the facts a membership ask takes (`groupName`: the conversation's own name, where a start resumes one); a function's body or its own parameter list is none
    spans.push([open, open + lit.length]); hands.push({ at: `${file}:${t.slice(0, open).split('\n').length}`, text: lit, own: lit.includes('._initialGroupId') });
  }
  const rest = [];
  let n = 0, at = 0; for (const line of t.split('\n')) { n++; for (const m of line.matchAll(/\b_?initialGroupIds?\b/g)) { const i = at + m.index; if (!spans.some(([a, b]) => i > a && i < b) && !comment(t, i)) { rest.push(n); break; } } at += line.length + 1; }
  return { hands, rest };
}
/** the facts a reader's own words make of a conversation */
const factsBy = (text, s, id) => {
  const hit = Object.assign([id, s], s), scope = { s, session: s, t: s, x: s, hit, id, start: false, sessionId: id, tid: id, key: keyOf(s, id), groupKey: keyOf(s, id), live: { id }, tasks: null, sessionStatusKey: keyOf, statusKey: keyOf, sessionKeyOf: keyOf, str: (v) => (v === undefined || v === null ? '' : String(v)) };
  return new Function(...Object.keys(scope), 'return (' + text + ')')(...Object.values(scope));
};

// ── ① the scene ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const W = world('one'), { tg, gid, as, press, active, convOps } = W;
const started = W.conv('w-started', 'Started here', { into: [gid] }), added = W.conv('w-added', 'Added later'), stays = W.conv('w-stays', 'Stays', { into: [gid] });
const WHO = [['w-started', started], ['w-added', added]];
convOps.settleBirthGroups();
await press('POST /api/tasks/:id/bind', { params: { id: gid }, body: { sessionKey: keyOf(added, 'w-added'), press: true } });
const wasIn = WHO.map(([id, s]) => W.listed(s, id));

/** what each reader of ② says of one conversation → { name: counted in? } */
const may = require('../src/server/may-use.js').create({ activeSessions: active, sessionKeyOf: keyOf, addressableId: idOf, groupsOf: (a) => tg.groupsForSession(a), lineageOf: () => [], noAgentOf: () => false, browserKeyOf: () => '', grants: () => null, doors: {} });
async function readers(s, id) {
  delete s._groupSeenAt; delete s._ctxSig; delete s._groupSnap; delete s._ctxSeen;   // each ask is this conversation's first
  const first = await as(s, 'GET /api/agent/task-context'), turn = (delete s._groupSeenAt, delete s._ctxSig, delete s._groupSnap, await as(s, 'GET /api/agent/prompt-context'));
  const lines = () => (tg.get(gid).progress || []).length, n0 = lines(), wrote = await as(s, 'POST /api/agent/task-progress', { body: { note: `a line of ${id}`, group: gid } });
  const log = await as(s, 'GET /api/tasks/:id/progress', { params: { id: gid } }), shown = await as(s, 'GET /api/agent/task', { query: { group: gid } });
  const reach = async (a, b) => ((await as(a, 'GET /api/agent/msg/peers')).out.peers || []).some((p) => p.conversationId === idOf(b) && p.level === 'messageable');
  const use = await may.factsOf(keyOf(s, id), { webuiId: id }), roster = sessionRoster({ sessions: () => active, tasks: () => tg, addressableId: idOf, statusKey: keyOf }).build().find((r) => r.webuiId === id);
  return { 'the context at its start': String(first.out.context || '').includes(OBJECTIVE), 'the context of a turn': String(turn.out.context || '').includes(OBJECTIVE),
    'a line written into the group\'s log': wrote.code === 200 && lines() === n0 + 1, 'the group\'s log read': log.code === 200, 'the group and its backlog shown': shown.code === 200,
    'it may write to a member': await reach(s, stays), 'a member may write to it': await reach(stays, s),
    'what it may use, as the person reads it': !!(use.ok && use.facts.groupIds.includes(gid)), 'the live roster the channels judge by': !!(roster && roster.groups.includes(gid)) };
}
const all = (o, v) => Object.keys(o).length === 9 && Object.values(o).every((x) => x === v), still = (o) => Object.keys(o).filter((k) => o[k]);
const before = {}; for (const [id, s] of WHO) before[id] = await readers(s, id);
const out = []; for (const [id, s] of WHO) out.push(await press('POST /api/tasks/:id/unbind', { params: { id: gid }, body: { sessionKey: keyOf(s, id) } }));
ok(wasIn.every((x) => x === true) && out.every((r) => r.code === 200 && r.out.success === true) && WHO.every(([id, s]) => !W.listed(s, id)) && W.listed(stays, 'w-stays') && all(before['w-started'], true) && all(before['w-added'], true),
  '① the scene: one started in the group and one added are members at every reader; the person\'s press takes both off the group\'s list, and a third stays', { wasIn, codes: out.map((r) => r.code), before });

// ── ② what reaches a person or an agent ─────────────────────────────────────────────────────────────────────────────────
const after = {}; for (const [id, s] of WHO) after[id] = await readers(s, id);
ok(all(after['w-added'], false), '② CONTROL: the one a person had added is out at each of these readers', { still: still(after['w-added']) });
for (const k of Object.keys(after['w-started'])) ok(after['w-started'][k] === false, `② the one that was started in the group, taken out: ${k} — not counted in`, { counted: after['w-started'][k] });

// ── ③ every reader by its own words ─────────────────────────────────────────────────────────────────────────────────────
// A place that hands no session of its own: the start itself (the groups the person picks are the ones it joins), and a
// hand-on of what a caller named here handed.
// Each row says HOW MANY PLACES of its file it speaks for (主开发 r16098 (h): counted by the file, a new reader beside an old one passed).
const HANDS_ON = {
  'src/ws-create.js': [7, 'the start itself: the groups the person picked (one of them a start whose disk did not answer: B-d63b)'],
  'src/server/mounts-plugins-wiring.js': [12, 'hand-ons of a caller\'s facts (the keeper\'s create, «what may it use») and of the start groups a job\'s record keeps (④; for the doors that judge an ended conversation too: endedGroupsOf), and of those that count for whoever asked for a resume, for when it has ended by the resume\'s turn'],
};
// …and the lines that name the field outside such a hand-on
const NAMES_IT = {
  'src/agent-routes.js': [1, 'a job\'s record takes its owner\'s start groups at its making (④ judges it)'],
  'src/browser-profiles.js': [2, 'the facts of a start kept in the browser registry, where its group\'s number of browsers could not be read then: asked again of the store as they are'],
  'src/server/boot-restore.js': [4, 'the record read back at a start of VibeSpace (④)'],
  'src/server/card-lines.js': [2, 'the field\'s row: which records follow an id change'],
  'src/server/migrations.js': [1, 'the one-shot repair of the lists: a job\'s record of its owner\'s start groups (⑲)'],
  'src/server/mounts-plugins-wiring.js': [5, 'which of the groups it IS in names a report: found in the store\'s answer first'],
  'src/server/roster-pass.js': [1, 'the fingerprint of what the roster read'],
  'src/server/session-stdout.js': [1, 'the session\'s record written'],
  'src/session-schema.js': [2, 'the field\'s own row, and its plural\'s'],
  'src/session-sides.js': [4, 'the table of whose each field is, the record\'s names of it, and what an older conversation has in each: words alone, nobody is counted in by it'],
  'src/server/task-groups-wiring.js': [2, 'whose start list an ask brought: a fork that has no id of its own yet (⑮)'],
  'src/task-membership.js': [2, 'the bind a start still owes (birthBindOwed): judged by the thread let go, never over a person who took it out; what a page is told of one that has no id yet (earlyFact, ⑮); and the start a restart goes on with (startGoesOn)'],
  'src/resume-continuity.js': [1, 'a run read back from its kept record, for its restart: the groups of its start, for what that still owes them'],
  'src/server/conversation-ops.js': [1, 'whether a restart went on with what the start of an ended window owed: a line of the journal'],
  'src/window-standing.js': [3, 'which groups a window\'s start gave, told apart from those somebody put its last conversation in by hand: for the sentence that says so, nobody is counted in by it; and what such a window was opened with, for its Restart (two lines): the groups that start is given again'],
  'src/ws-create.js': [4, 'the start itself, and the session\'s record written'],
};
/** …and the lines that go by a group's member list ALONE: each would leave out one that is in by its start or its folder. READ BY NAME: a list is seen where the variable that
 *  holds the group is spelled as it is today (g, t, task, group; behind tasks, taskGroups or tm any), so a reader that calls it otherwise, or takes the list out first, is not in
 *  this count */
const BY_THE_LIST = {
  'server.js': [1, 'which group a reopened conversation is started into again: one it is on the list of'],
  'src/agent-routes.js': [1, 'how many conversations the group lists, told to a «Group manager»'],
  'src/server/jobs-wiring.js': [1, 'a stopped conversation as a reader of jobs: by its key alone; its folder and its start are not known there, so it is shown less, never more'],
  'src/server/member-holds.js': [1, 'who of a team is on hold: who is in a team is on its list, and nobody is by a folder'],
  'src/server/migrations.js': [3, 'the one-shot repairs of the lists themselves'],
  'src/server/mounts-plugins-wiring.js': [1, 'which program a bare id belongs to: the name a list holds it by'],
  'src/server/team-acts.js': [4, 'whom a team has: its places, the ones it still owes among them, for the person as they open one in it, and in whose window the person picked the mode by hand. Who is in a team is on its list, and nobody is by a folder; one opened there and not on it yet is counted beside'],
  'src/server/team-approvals.js': [1, 'by which right whoever leads a team answers for a member: its own place on the list of that team; who is in a team is on its list, and nobody is by a folder'],
  'src/server/why.js': [1, 'where a right comes from: the id of whoever shared it is known, and its team\'s list says of which agent program that conversation is; who is of a team is on its list alone'],
  'src/server/team-accounts.js': [1, 'which accounts the running ones of a team draw on: who is in a team is on its list, and nobody is by a folder'],
  'src/server/team-pay.js': [1, 'who of a team waits until the person gives more for an account billed by use: who is in a team is on its list, and nobody is by a folder'],
  'src/server/pay-card.js': [1, 'under whom the item of a team stands that has no lead: the first of its list'],
  'src/server/team-day.js': [3, 'what a team used today, and who of it waits for the next day: who is in a team is on its list, and nobody is by a folder'],
  'src/server/team-at-once.js': [2, 'how many of a team are at work at the same time, and who of it waits: who is in a team is on its list, and nobody is by a folder'],
  'src/server/team-values.js': [3, 'whom a team has, for what its layers let each of them have: who is in a team is on its list, and nobody is by a folder'],
  'src/server/team-labels.js': [1, 'whom a team has, for who stands under which of its labels and who may be put there: who is in a team is on its list, and nobody is by a folder'],
  'src/server/team-facts.js': [2, 'whom a team has, for its rooms and for what its members may use: who is in a team is on its list, and nobody is by a folder; one without an id yet is told apart on the same line'],
  'src/server/team-questions.js': [1, 'the verdict where a question of a member goes, now and as it waits: who is in a team is on its list, and nobody is by a folder'],
  'src/task-delta.js': [2, 'the page\'s copy of the list, one change taken over'],
  'src/trail-groups.js': [3, 'the book of decisions: what changed in the list itself since the last save; the marks and the folders are lines of their own there, and nobody is counted in by it'],
  'src/team-record.js': [1, 'whether a conversation is on hold in any team, for a word to everybody: who is in a team is on its list, and nobody is by a folder'],
};
const LISTED = /\b(?:g|t|task|group)\.sessions\b|\b(?:tasks|taskGroups|tm)\b.*\.sessions\b/;
/** the census over the files as they are, or as `edit(file, text)` gives them → { own, on, names, lists } */
const SRC = new Map(srcFiles.map((f) => [f, fs.readFileSync(path.join(REPO, f), 'utf8')]).filter(([, t]) => t.includes('initialGroupId') || t.includes('.sessions')));
function census(edit = (_f, t) => t) {
  const own = [], on = {}, names = {}, lists = {};
  for (const [f, text0] of SRC) { const t = edit(f, text0), theirs = f === 'src/task-groups.js' || f.startsWith('src/lib/');
    if (!theirs && f !== 'src/task-membership.js') { let at = 0; for (const line of t.split('\n')) { const m = LISTED.exec(line); if (m && !comment(t, at + m.index)) lists[f] = (lists[f] || 0) + 1; at += line.length + 1; } }
    if (!t.includes('initialGroupId')) continue; const r = handsOf(f, t);
    for (const h of r.hands) if (h.own) own.push(h); else if (!theirs) on[f] = (on[f] || 0) + 1;
    if (r.rest.length && !theirs) names[f] = r.rest; }
  return { own, on, names, lists };
}
const { own, on, names, lists } = census(), counted = (o) => JSON.stringify(Object.entries(o).map(([f, n]) => [f, Array.isArray(n) ? n.length : n]).sort()), stated = (rows) => JSON.stringify(Object.entries(rows).map(([f, [n]]) => [f, n]).sort());
const asked = own.map((h) => { try { const ask = (s, id) => tg.memberIds(factsBy(h.text, s, id)).includes(gid); return { at: h.at, stays: ask(stays, 'w-stays'), added: ask(added, 'w-added'), started: ask(started, 'w-started') }; } catch (e) { return { at: h.at, threw: String(e && e.message) }; } });
console.log(`  ③ ${asked.length} places hand a conversation's own start group to the store:\n${asked.map((a) => `     ${a.at} — ${a.threw ? 'THREW ' + a.threw : a.started ? 'the one taken out is COUNTED IN' : 'out'}`).join('\n')}`);
ok(asked.length >= 25 && asked.every((a) => !a.threw && a.stays === true && a.added === false), `③ each of the ${asked.length} places, asked in its own words, counts the member in and the one added and taken out not (CONTROL)`, asked.filter((a) => a.threw || a.stays !== true || a.added !== false));
ok(asked.every((a) => a.started === false), '③ …and none of them counts in the one that was started in the group and taken out', { countedInAt: asked.filter((a) => a.started !== false).map((a) => a.at) });
ok(counted(on) === stated(HANDS_ON), '③ THE CENSUS: every place that hands on a start group that is no session\'s own is counted in its file\'s row', { found: on });
ok(counted(names) === stated(NAMES_IT), '③ THE CENSUS: every line that names the start group in any other way is counted in its file\'s row, and no row is without one', { found: names });
ok(counted(lists) === stated(BY_THE_LIST), '③ THE CENSUS: every line that goes by a group\'s member list alone is counted in its file\'s row, with what it is for', { found: lists });
{ const AT = 'src/server/jobs-wiring.js', PLANTED = { on: "const g1 = tasks.memberIds({ sessionKey: k, initialGroupIds: into });", names: 'const n1 = s._initialGroupIds.length;', lists: 'const l1 = taskGroups.list().filter((x) => x.sessions.includes(k));' };
  const red = Object.entries(PLANTED).map(([what, line]) => { const c = census((f, t) => (f === AT || f === 'src/server/mounts-plugins-wiring.js' ? `${t}\n${line}\n` : t)); return [what, counted(c.on) !== stated(HANDS_ON), counted(c.names) !== stated(NAMES_IT), counted(c.lists) !== stated(BY_THE_LIST)]; });
  ok(JSON.stringify(red) === '[["on",true,false,false],["names",false,true,false],["lists",false,false,true]]', '③ RED: one more reader planted in a file that has its row, of each of the three kinds: that census is red, and no other', { red }); }

// ── ④ the job a stopped conversation left, and the next start ───────────────────────────────────────────────────────────
const jobOf = (s) => stoppedOwnerGroupIds(tg, idOf(s), { cwd: s.cwd, hostId: null, initialGroupIds: [...s._initialGroupIds] }).includes(gid);
ok(jobOf(stays) === true && jobOf(added) === false, '④ CONTROL: a job of a stopped conversation is judged in the group of the one that stays, not of the one added and taken out', { stays: jobOf(stays), added: jobOf(added) });
ok(jobOf(started) === false, '④ a job the started one left, once it is stopped: not judged in the group it was taken out of', { counted: jobOf(started) });
await new Promise((r) => (typeof tg.persisted === 'function' ? tg.persisted(() => r()) : r()));
const next = new TaskGroupManager({ dataDir: W.dataDir, homeDir: path.join(ROOT, 'one-home'), onChange: () => { } });
const back = (s) => { const meta = JSON.parse(JSON.stringify({ taskId: s._initialGroupId, taskIds: s._initialGroupIds.length ? s._initialGroupIds : undefined })); return { ...s, _initialGroupId: meta.taskId || null, _initialGroupIds: spawnGroupIds(meta) }; };   // as the record is written and read back
const afterStart = (s, id) => next.groupsForSession({ sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null, initialGroupId: back(s)._initialGroupId, initialGroupIds: back(s)._initialGroupIds }).some((g) => g.id === gid);
ok(afterStart(stays, 'w-stays') === true && afterStart(added, 'w-added') === false, '④ CONTROL: after the next start of VibeSpace the one that stays is in, the one added and taken out is not', { stays: afterStart(stays, 'w-stays'), added: afterStart(added, 'w-added') });
ok(afterStart(started, 'w-started') === false, '④ …and the started one, taken out, does not come back with the next start', { counted: afterStart(started, 'w-started') });

// ── ⑤ the members written whole ─────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world('two'), a = w.conv('p-started', 'Started here', { into: [w.gid] }), b = w.conv('p-stays', 'Stays'); w.convOps.settleBirthGroups(); w.tg.bind(w.gid, keyOf(b, 'p-stays'));
  const inIt = (s, id) => w.tg.memberIds({ sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }).includes(w.gid);
  const formed = inIt(a, 'p-started') && w.listed(a, 'p-started');
  const r = await w.press('PATCH /api/tasks/:id', { params: { id: w.gid }, body: { sessions: [keyOf(b, 'p-stays')] } });
  ok(formed && r.code === 200 && !w.listed(a, 'p-started') && inIt(b, 'p-stays') === true, '⑤ the scene: the members written whole without the started one', { formed, code: r.code });
  ok(inIt(a, 'p-started') === false, '⑤ …it is not counted in', { counted: inIt(a, 'p-started') });
}

// ── ⑥ what the cure must keep ───────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world('three'), ask = (s, id) => w.tg.memberIds({ sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds }).includes(w.gid);
  const noId = w.conv('k-first', 'No id yet', { into: [w.gid], own: null }), unbound = w.conv('k-unbound', 'Its bind never landed', { into: [w.gid] }); unbound._birthBind = null;
  ok(!w.listed(noId, 'k-first') && ask(noId, 'k-first') === true && !w.listed(unbound, 'k-unbound') && ask(unbound, 'k-unbound') === true, '⑥ a conversation started in the group belongs before it has an id of its own, and where its bind never landed: nobody took it out', { noId: ask(noId, 'k-first'), unbound: ask(unbound, 'k-unbound') });
  const again = w.conv('k-again', 'Taken out, added again', { into: [w.gid] }); w.convOps.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(again, 'k-again')); w.tg.bind(w.gid, keyOf(again, 'k-again'));
  ok(w.listed(again, 'k-again') && ask(again, 'k-again') === true, '⑥ a person who adds it again has it in the group again', { counted: ask(again, 'k-again') });
}

// ── the cure's own laws (主开发 r15842): each with a red copy that lacks it ─────────────────────────────────────────────
const { mutantCopies } = await import('./mutant-copy.mjs');
const { anchored } = await import('./scratch.mjs');
const CUT = mutantCopies('group-left', REPO), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const storeWith = (a, b, tag) => CUT.load('src/task-groups.js', anchored(text('src/task-groups.js'), a, b, tag), tag).TaskGroupManager;
/** a store over a copy of the pure rules */
const rulesWith = (a, b, tag) => storeWith("require('./task-membership.js')", `require(${JSON.stringify(CUT.write('src/task-membership.js', anchored(text('src/task-membership.js'), a, b, tag), tag))})`, tag + '-store');
const opsWith = (a, b, tag) => CUT.load('src/server/conversation-ops.js', anchored(text('src/server/conversation-ops.js'), a, b, tag), tag);
const markOf = (w, k) => (w.tg.get(w.gid).left || []).find((m) => m.k === k || (m.was || []).includes(k)) || null;
/** asked of the member index AND of the walk behind it: one answer, or what each of the two says */
const inOf = (w, s, id, more = {}) => { const a = { sessionKey: keyOf(s, id), cwd: s.cwd, hostId: s.host, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds, ...more }; const i = w.tg.memberIds(a).includes(w.gid), k = w.tg._groupsForSessionWalk(a).some((g) => g.id === w.gid); return i === k ? i : `the index ${i}, the walk ${k}`; };
const unbindBy = (w, key, by) => (by === 'archive' ? w.tg.unbindKeys([key], { by }) : w.tg.unbind(w.gid, key, { by }));

// ── ⑦ every road out writes who did it ──────────────────────────────────────────────────────────────────────────────────
const WHOLE = 'the members written whole', at = (w, key, more = {}) => ({ params: { id: w.gid }, body: { sessionKey: key, ...more } });
const ROADS = [
  ['a person\'s «Remove from group»', 'person', (w, key) => w.press('POST /api/tasks/:id/unbind', at(w, key))],
  ['the same route, asked with an agent\'s token', 'agent', (w, key) => w.as(w.mgr, 'POST /api/tasks/:id/unbind', at(w, key))],
  ['a conversation the person named «Group manager»', 'agent', (w, key) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { unbind: { id: w.gid, sessionKey: key } } })],
  [WHOLE, 'person', (w, key) => w.press('PATCH /api/tasks/:id', { params: { id: w.gid }, body: { sessions: w.tg.get(w.gid).sessions.filter((k) => k !== key) } })],
  ['set aside (archived), no longer running', 'archive', (w, key) => { w.tg.noteArchived([]); w.tg.noteArchived([key]); return { code: 200 }; }],
];
async function roadsOf(tag, opts = {}) {
  const w = world(tag, { ...opts, manager: true }), rows = [];
  for (const [name, by, act] of ROADS) {
    const id = `r${rows.length}`, s = w.conv(id, `Road ${rows.length}`, { into: [w.gid] }); w.ops.settleBirthGroups();
    const was = w.listed(s, id) && inOf(w, s, id) === true; w.told.length = 0;
    const r = await act(w, keyOf(s, id)), row = { road: name, was, code: r.code, out: inOf(w, s, id) === false, by: (markOf(w, keyOf(s, id)) || {}).by || null, told: w.told.includes(w.gid) };
    if (by !== 'archive' && name !== WHOLE) {   // …and one that was started there and never got onto the list
      const u = w.conv(id + 'u', 'Never listed', { into: [w.gid] }); u._birthBind = null; const formed = inOf(w, u, id + 'u') === true;
      await act(w, keyOf(u, id + 'u')); row.neverListed = formed && inOf(w, u, id + 'u') === false && (markOf(w, keyOf(u, id + 'u')) || {}).by === by;
    }
    rows.push({ ...row, good: was && r.code === 200 && row.out && row.by === by && row.told && row.neverListed !== false });
  }
  return rows;
}
{
  const rows = await roadsOf('roads');
  for (const r of rows) ok(r.good === true, `⑦ ${r.road}: out for the index and for the walk, with who took it out, and the group's listeners told`, r);
  const red = await roadsOf('roads-red', { TG: storeWith('const left = !dryRun && (ids || r.gone.length) ? leftWith(', 'const left = false ? leftWith(', 'no-mark') });
  ok(red.filter((r) => r.good !== true).length === 4 && red.filter((r) => r.road !== WHOLE).every((r) => r.was && r.out === false), '⑦ RED (a store whose one unbind writer marks nobody): four of the five roads leave the one started there counted in', red);
  // (④'s own red: a store that marks nobody, asked by the job a stopped one left and by the next start of VibeSpace)
  const NO_MARK = storeWith('const left = !dryRun && (ids || r.gone.length) ? leftWith(', 'const left = false ? leftWith(', 'no-mark-4'), w = world('next-red', { TG: NO_MARK }), s = w.conv('n1', 'Started here', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(s, 'n1')); await w.tg.persisted();
  const job4 = stoppedOwnerGroupIds(w.tg, idOf(s), { cwd: s.cwd, hostId: null, initialGroupIds: [w.gid] }).includes(w.gid), next4 = new NO_MARK({ dataDir: w.dataDir, homeDir: path.join(ROOT, 'next-red-home'), onChange: () => { } }).groupsForSession({ sessionKey: keyOf(s, 'n1'), cwd: s.cwd, hostId: null, initialGroupId: w.gid, initialGroupIds: [w.gid] }).some((g) => g.id === w.gid);
  ok(!w.listed(s, 'n1') && job4 === true && next4 === true, '④ RED (the same store): the job it left is judged in the group, and the next start brings it back', { job4, next4 });
}

// ── ⑧ who may put it back ───────────────────────────────────────────────────────────────────────────────────────────────
const LATE = { person: 'held', agent: 'held', archive: 'held' }, NOT_OVER_A_PERSON = { person: 'taken_out', agent: 'in', archive: 'in' };
const settleNow = (w, s, by, createdAt) => { s.createdAt = createdAt; s._birthBind = { groupId: w.gid, groupIds: [w.gid], by }; w.ops.settleBirthGroups(); return { code: 200 }; };
/** the automation door: the real route and the real verb; between them, in the engine's place, the one call it makes once a key is granted */
const byAutomation = (w, id, ROUTE = require('../src/routes/automation.js')) => new Promise((resolve, reject) => {
  const doors = {}, caller = { sessionKey: 'claude:c-key', conversationId: 'c-key', name: 'a made-up automation', groups: [w.gid] }, verbs = require('../src/server/conversation-ops.js').automationVerbs({ activeSessions: w.active, ops: w.ops });
  ROUTE.registerAutomationRoutes({ get() { }, delete() { }, post: (p, h) => { doors[p] = h; } }, { callerOf: () => caller, engine: { use: ({ verb, args }) => verbs[verb](args, { caller, keyId: 'k1', reach: () => ({ ok: true, by: 'instance' }) }) } });
  let code = 200; const res = { set() { }, on() { }, status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; } };
  Promise.resolve(doors['/api/agent/automation/:verb']({ headers: { authorization: 'Bearer vsst_c-key' }, params: { verb: 'conversations.bind' }, query: {}, body: { target: id, task: w.gid } }, res)).catch(reject);
});
const AN_AUTOMATION = { key: 'k1', name: 'a made-up automation', session: null }, LATER = () => Date.now() + 3600000;
const BACK = [
  ['a person adds it', (w, s, id) => w.press('POST /api/tasks/:id/bind', at(w, keyOf(s, id), { press: true })), { person: 'in', agent: 'in', archive: 'in' }],
  ['the same route, asked with an agent\'s token', (w, s, id) => w.as(w.mgr, 'POST /api/tasks/:id/bind', at(w, keyOf(s, id))), NOT_OVER_A_PERSON],
  ['a conversation the person named «Group manager» adds it', (w, s, id) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { bind: { id: w.gid, sessionKey: keyOf(s, id) } } }), NOT_OVER_A_PERSON],
  ['an automation\'s key adds it, by its own door', (w, s, id) => byAutomation(w, id), NOT_OVER_A_PERSON],
  ['the add its own start still owed, that start being older than the press', (w, s) => settleNow(w, s, null, 1), LATE],
  ['the same add, made by a page of an older release that started it', (w, s, id) => { s.createdAt = 1; return w.press('POST /api/tasks/:id/bind', at(w, keyOf(s, id), { start: id })); }, { person: 'page_older', agent: 'page_older', archive: 'page_older' }],
  ['an agent\'s token writes the whole member list back, with it', (w, s, id) => w.as(w.mgr, 'PATCH /api/tasks/:id', { params: { id: w.gid }, body: { sessions: [...w.tg.get(w.gid).sessions, keyOf(s, id)] } }), NOT_OVER_A_PERSON],
  ['a person resumes it later, from a page whose own list still names the group', (w, s) => settleNow(w, s, null, LATER()), { person: 'held', agent: 'in', archive: 'in' }],
  ['an automation starts it in the group, later', (w, s) => settleNow(w, s, AN_AUTOMATION, LATER()), { person: 'held', agent: 'in', archive: 'in' }],
];
async function backOf(tag, opts = {}) {
  const w = world(tag, { ...opts, manager: true }), rows = [];
  for (const [name, act, want] of BACK) for (const by of ['person', 'agent', 'archive']) {
    const id = `b${rows.length}`, s = w.conv(id, `Back ${rows.length}`, { into: [w.gid] }); w.ops.settleBirthGroups(); unbindBy(w, keyOf(s, id), by);
    const formed = inOf(w, s, id) === false && (markOf(w, keyOf(s, id)) || {}).by === by, r = await act(w, s, id), listed = w.listed(s, id), mark = !!markOf(w, keyOf(s, id)), counted = inOf(w, s, id);
    const said = listed && counted === true && !mark ? 'in' : !listed && counted === false && mark ? (r.out && r.out.code) || (r.code === 200 ? 'held' : `${r.code}`) : `${JSON.stringify({ listed, counted, mark })}`;
    rows.push({ name, by, formed, said, want: want[by] });
  }
  return rows;
}
const wrong = (rows) => rows.filter((r) => !r.formed || r.said !== r.want).map((r) => `${r.name} · taken out by ${r.by}: ${r.said}, not ${r.want}`);
{
  const rows = await backOf('back');
  for (const [name, , want] of BACK) { const mine = rows.filter((r) => r.name === name); ok(mine.length === 3 && wrong(mine).length === 0, `⑧ ${name}: taken out by a person ⇒ ${want.person}, by an agent ⇒ ${want.agent}, set aside ⇒ ${want.archive}`, wrong(mine)); }
  const anyAgent = wrong(await backOf('back-red-1', { TG: rulesWith("by === 'agent' ? m.by !== 'person'", "by === 'agent' ? true", 'an-agent-undoes') }));
  ok(anyAgent.length === 4 && anyAgent.every((l) => l.includes('taken out by person: in')), '⑧ RED (an agent\'s add lifts every mark): the token, its whole member list, the «Group manager» and the automation each put back whom a person took out', anyAgent);
  const list = wrong(await backOf('back-red-3', { TG: storeWith("    if (back.held.length) throw takenOut('person');\n", '', 'a-list-undoes') }));
  ok(list.length === 1 && list[0].startsWith('an agent\'s token writes the whole member list back, with it · taken out by person: '), '⑧ RED (a whole list taken as it was sent): an agent\'s token puts back whom a person took out', list);
  const older = wrong(await backOf('back-red-4', { TG: rulesWith("by === 'start' ? older(m) && m.by !== 'person'", "by === 'start' ? older(m)", 'a-resume-undoes') }));
  ok(older.length === 2 && older.every((l) => /, (?:later|from a page whose own list still names the group) · taken out by person: in/.test(l)), '⑧ RED (a start that lifts a person\'s older mark): the resume from a page that has not heard of the removal puts the conversation back', older);
  const anyStart = wrong(await backOf('back-red-2', { TG: rulesWith("by === 'start' ? older(m) && m.by !== 'person'", "by === 'start' ? true", 'any-start-undoes') })).filter((l) => !older.includes(l));
  ok(anyStart.length === 3 && anyStart.every((l) => /still owed/.test(l)), '⑧ RED (a start\'s own add lifts every mark): the add that lands late undoes the press made after that start', anyStart);
}

{
  const w = world('door'), s = w.conv('d1', 'Taken out by a person', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(s, 'd1'));
  const said = (r) => r.code === 409 && r.out.ok === false && r.out.code === 'taken_out' && /^that conversation was taken out of the Task Group: a person took this conversation out/.test(r.out.error);
  const r = await byAutomation(w, 'd1'); ok(said(r) && !w.listed(s, 'd1'), '⑧ the automation door says it by its name and in words: 409, taken_out, who took it out', r);
  const route = text('src/routes/automation.js'), red = await byAutomation(w, 'd1', CUT.load('src/routes/automation.js', anchored(anchored(route, 'const STATUS = Object.freeze({ ...A.CODES,', 'const STATUS = Object.freeze({ ...A.CODES, taken_out: undefined,', 'no status'), "  taken_out: 'that conversation was taken out of the Task Group',", '', 'no words'), 'door-without-a-name'));
  ok(!said(red) && red.code === 400, '⑧ RED (a door that does not know the name): 400 and a bare code', red);
}

// ── ⑨ the mark moves with the members at an id change, and the job left under the old id is judged by it ────────────────
function idChange(tag, { TG, jobs = stoppedOwnerGroupIds } = {}) {
  const w = world(tag, { TG }), s = w.conv('i1', 'Changes its id', { into: [w.gid] }), m = w.conv('i2', 'A member that changes its id', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(s, 'i1'));
  const job = (cid) => jobs(w.tg, cid, { cwd: s.cwd, hostId: null, initialGroupIds: [w.gid] }).includes(w.gid);
  const formed = inOf(w, s, 'i1') === false && w.listed(m, 'i2'); let left = null;
  for (const [c, id] of [[s, 'i1'], [m, 'i2']]) { const from = keyOf(c, id); c.claudeSessionId = c.backendSessionId = `c-${id}-copy`; const r = w.tg.rekeyConversation(from, keyOf(c, id)); r.tell(); if (c === s) left = r.left; }
  const fork = w.conv('i3', 'Its fork', { into: [w.gid] });
  return { formed, moved: left, now: inOf(w, s, 'i1'), jobOld: job('c-i1'), jobNew: job('c-i1-copy'), member: inOf(w, m, 'i2'), memberJob: job('c-i2-copy'), fork: inOf(w, fork, 'i3') };
}
{
  const want = { formed: true, moved: 1, now: false, jobOld: false, jobNew: false, member: true, memberJob: true, fork: true }, r = idChange('ids');
  ok(JSON.stringify(r) === JSON.stringify(want), '⑨ an id change moves the mark: out under the new id, and so is a job it left under either id; a member stays one, a fork is a conversation of its own', r);
  const red = idChange('ids-red', { TG: storeWith('else if (Array.isArray(t.left) && !(Array.isArray(t.sessions) && t.sessions.includes(to))) {', 'else if (false) {', 'mark-stays') });
  ok(red.formed && red.now === true && red.jobNew === true, '⑨ RED (the members move, the mark does not): the conversation is back in the group with its new id', red);
  // THE CHANGE FIRST, THE REMOVAL SECOND (主开发 r16098 (1)): a listed member has no mark to carry the id it had, and a job made under that id asks by it for good.
  // The job says when its owner's session began: 0 = before any change here, AFTERWARDS = the old id opened again since
  const AFTERWARDS = Date.now() + 3600e3, BY_NAME = 'const now = keys.map((k) => laterName(this._state.later, k, since))', jobOfOwner = (w, s, cid, since = 0, gid = w.gid) => stoppedOwnerGroupIds(w.tg, cid, { cwd: s.cwd, hostId: null, initialGroupIds: [w.gid] }, since).includes(gid);
  const byItsOldId = (tag) => storeWith(BY_NAME, 'const now = keys', tag), anyTime = (tag) => storeWith(BY_NAME, 'const now = keys.map((k) => laterName(this._state.later, k))', tag);
  const LATER_OUT = [['a person\'s press', (w, k) => w.press('POST /api/tasks/:id/unbind', { params: { id: w.gid }, body: { sessionKey: k } })], ['the members written whole', (w, k) => w.press('PATCH /api/tasks/:id', { params: { id: w.gid }, body: { sessions: w.tg.get(w.gid).sessions.filter((x) => x !== k) } })]];
  const changedFirst = async (tag, act, TG) => { const w = world(tag, { TG }), s = w.conv('o1', 'Changes its id twice', { into: [w.gid] }), n = w.conv('o2', 'Changes it too', { into: [w.gid] }); w.ops.settleBirthGroups();
    const job = (cid, since) => (jobOfOwner(w, s, cid, since) ? 'in' : 'out'), ids = (l) => l.map((x) => job(x)).join(), FIRST = ['c-o1', 'c-o1-b', 'c-o1-c'];
    const to = (c, id, own) => { const from = keyOf(c, id); c.claudeSessionId = c.backendSessionId = own; w.tg.rekeyConversation(from, keyOf(c, id)).tell(); };
    to(s, 'o1', 'c-o1-b'); to(s, 'o1', 'c-o1-c'); to(n, 'o2', 'c-o2-b'); const again = w.conv('o3', 'The first one of it, opened again', { own: 'c-o2', into: [w.gid] }); w.ops.settleBirthGroups();   // the id n had is a running conversation's own now, and a member
    const o = { before: ids(FIRST) }; await act(w, keyOf(s, 'o1')); await act(w, keyOf(n, 'o2')); o.after = ids(FIRST); o.itsNow = job('c-o2-b'); o.another = inOf(w, again, 'o3') && w.listed(again, 'o3') ? 'in' : 'out'; o.jobBefore = job('c-o2'); o.jobSince = job('c-o2', AFTERWARDS);
    await new Promise((r) => w.tg.persisted(() => r())); const next = new (TG || TaskGroupManager)({ dataDir: w.dataDir, homeDir: path.join(ROOT, tag + '-next'), onChange() { } }); o.nextStart = jobOfOwner({ tg: next, gid: w.gid }, s, 'c-o1') ? 'in' : 'out';
    w.tg.bind(w.gid, keyOf(s, 'o1')); o.back = ids(FIRST); return JSON.stringify(o); };
  const RIGHT = '{"before":"in,in,in","after":"out,out,out","itsNow":"out","another":"in","jobBefore":"out","jobSince":"in","nextStart":"out","back":"in,in,in"}', FORGOTTEN = RIGHT.replace('"out,out,out"', '"in,in,out"').replace('"jobBefore":"out"', '"jobBefore":"in"').replace('"nextStart":"out"', '"nextStart":"in"');
  for (const [i, [how, act]] of LATER_OUT.entries()) { const now = await changedFirst('changed-first-' + i, act), red2 = await changedFirst('changed-first-red-' + i, act, byItsOldId('an-owner-by-its-old-id'));
    ok(now === RIGHT && red2 === FORGOTTEN, `⑨ an id changed twice, and THEN taken out (${how}): a job made under any of its ids is out, also after a restart, until a person adds it again; the first id of another, opened again since as a conversation of its own, is a member still, and so is a job it made, while the job made under that id before is out (RED, a job's owner asked by the id the job holds: the jobs made before keep the group)`, { now, red: red2 }); }
  { const timeless = await changedFirst('changed-first-red-t', LATER_OUT[0][1], anyTime('an-owner-at-any-time')); ok(timeless === RIGHT.replace('"jobSince":"in"', '"jobSince":"out"'), '⑨ RED (the time of the change unread): a job of the old id opened again goes with the conversation that left it, and loses its group', { timeless }); }
  { const metOut = (w) => { const a = w.conv('p1', 'A member with a job', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, 'claude:c-out2'); w.tg.rekeyConversation(keyOf(a, 'p1'), 'claude:c-out2').tell(); return [w.listed(a, 'p1'), jobOfOwner(w, a, 'c-p1')]; };
    const now = metOut(world('met-names')), red3 = metOut(world('met-names-red', { TG: byItsOldId('an-owner-by-its-old-id') }));
    ok(JSON.stringify([now, red3]) === '[[false,false],[false,true]]', '⑨ …and a member whose new id a person had taken out before: the job made under the id it had goes with it (RED: it keeps the group)', { now, red3 }); }
  // …an old id opened again: the one that went on from it and this one are two conversations, and each job goes with the one that made it — what a press takes from one, and what a group gives the other
  { const both = (tag, TG) => { const w = world(tag, { TG }), a = w.conv('q1', 'Changes its id', { into: [w.gid] }); w.ops.settleBirthGroups(); const from = keyOf(a, 'q1'); a.claudeSessionId = a.backendSessionId = 'c-q1-b'; w.tg.rekeyConversation(from, keyOf(a, 'q1')).tell(); const o = w.conv('q2', 'The old one again', { own: 'c-q1', into: [w.gid] }); w.ops.settleBirthGroups();
      const h = w.tg.create({ title: 'One it was added to' }).id, job = (since, gid) => jobOfOwner(w, o, 'c-q1', since, gid); w.tg.bind(h, keyOf(a, 'q1')); const r = [inOf(w, o, 'q2'), job(0), job(AFTERWARDS), job(0, h), job(AFTERWARDS, h)]; w.tg.unbind(w.gid, keyOf(o, 'q2')); return [...r, inOf(w, o, 'q2'), inOf(w, a, 'q1'), job(0), job(AFTERWARDS)].join(); };
    const now = both('old-again'), red4 = both('old-again-red', byItsOldId('an-owner-by-its-old-id')), red5 = both('old-again-red-t', anyTime('an-owner-at-any-time'));
    ok(now === 'true,true,true,true,false,false,true,true,false' && red4 === 'true,true,true,false,false,false,true,false,false' && red5 === 'true,true,true,true,true,false,true,true,true', '⑨ …an old id opened again and then itself taken out: the job of before keeps what the one that went on has, a job made since has nothing of the other\'s groups and goes with the press (RED, by the id alone: the job of before loses both; RED, the time unread: the job made since has a group its conversation is not in, and keeps the one it was taken out of)', { now, red4, red5 }); }
  // …and WHILE IT RUNS: a door that takes a job's own token lends it its owner's LIVE session, found by the name the conversation has now (groups-hold ownerNow, set by the
  // store's wiring): the old id, opened again, runs beside the one that went on, and its groups are not that job's. Asked of a real door (connection-door callerOf)
  const GH = require('../src/server/groups-hold.js'), CD = require('../src/server/connection-door.js'), lent = (tag, { TG, names = (w) => TGW.ownerIn(w.tg, w.active) } = {}) => {
    const w = world(tag, { TG }), n = w.conv('l1', 'Went on', { into: [w.gid] }); w.ops.settleBirthGroups(); const from = keyOf(n, 'l1'); n.claudeSessionId = n.backendSessionId = 'c-l1-b'; w.tg.rekeyConversation(from, keyOf(n, 'l1')).tell();
    w.conv('l2', 'Its old id, opened again', { own: 'c-l1', into: [w.gid] });
    const JOBS = { jbt_before: { id: 'j-before', state: 'up', owner: { conversation: { id: 'c-l1' }, sessionCreatedAt: 1 } }, jbt_since: { id: 'j-since', state: 'up', owner: { conversation: { id: 'c-l1' }, sessionCreatedAt: 1, madeAt: AFTERWARDS } } };   // the second one's session began before the change, on another machine; the job was made after it
    const door = CD.create({ activeSessions: w.active, getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }) }), at = (t) => { const r = door.callerOf({ headers: { authorization: 'Bearer ' + t } }); return r.id || r.code; };
    GH.setOwnerNow(names && names(w)); try { const both = [at('jbt_before'), at('jbt_since')]; w.active.delete('l1'); return [...both, at('jbt_before'), at('jbt_since')].join(); } finally { GH.setOwnerNow(null); } };
  { const now = lent('live-doors'), byId = lent('live-doors-red', { names: null }), noTime = lent('live-doors-red-t', { TG: anyTime('an-owner-at-any-time') }), threw = lent('live-doors-threw', { names: () => () => { throw new Error('a stand-in'); } });
    ok(now === 'l1,l2,owner_not_running,l2' && threw === 'unavailable,unavailable,unavailable,unavailable' && text('src/server/task-groups-wiring.js').includes("  require('./groups-hold.js').setOwnerNow(ownerIn(tasks, activeSessions));"), '⑨ a running job is lent the live session of the conversation that made it, by the name that one has now: never its old id opened again, also when that one runs alone; a job made since is that one\'s own; an answer that throws names nobody, and the door says that it is not known (its RED: test-task-group-archived-doors ⑨)', { now, threw });
    ok(byId === 'l2,l2,l2,l2' && noTime === 'l1,l1,owner_not_running,owner_not_running', '⑨ RED (the id the job keeps, asked as it is): a job of the one that went on is lent the groups of its old id opened again; RED (the time unread): a job of the old id opened again goes with the one that left it', { byId, noTime }); }
  // …and WHILE THE GROUPS CANNOT BE READ (the store reads EMPTY then) nobody knows what an old id became: a door lends a job the very session it was made in, while that one
  // still carries the id, and of any other owner says it is not known. An exit that is open stays: the read again judges it
  { const { ExitProxyManager } = require('../src/exit-proxy.js'), dir = path.join(ROOT, 'unread'); fs.mkdirSync(path.join(dir, 'task-groups.json'), { recursive: true });   // its path is a folder: the read fails, the store is held
    const tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, 'unread-home'), onChange() { }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600000, maxMs: 3600000 } });
    const live = (own, createdAt) => ({ backend: 'claude', claudeSessionId: own, backendSessionId: own, createdAt, name: own }), act = new Map([['u1', live('c-u-b', 1)], ['u2', live('c-u', 5)], ['u3', live('c-u3', 7)]]);   // u1 went on from c-u; u2 is c-u opened again
    const by = (id, sessionId, sessionCreatedAt) => ({ id: `j-${sessionId}-${sessionCreatedAt}`, state: 'up', owner: { conversation: { id }, sessionId, sessionCreatedAt } }), JOBS = { jbt_1: by('c-u', 'u1', 1), jbt_2: by('c-u', 'u2', 5), jbt_3: by('c-u3', 'u3', 7), jbt_4: by('c-u3', 'u3', 6), jbt_5: { id: 'j-none', state: 'up', owner: {} } };
    const door = CD.create({ activeSessions: act, getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }) }), at = (t) => { const r = door.callerOf({ headers: { authorization: 'Bearer ' + t } }); return r.id || `${r.code} ${r.httpStatus || ''}`.trim(); };
    const through = (WIRE, EXIT = ExitProxyManager) => { GH.setHeld(() => tg.isHeldUnread()); GH.setOwnerNow(WIRE.ownerIn(tg, act)); try { return [Object.keys(JOBS).map(at).join(), ['jbt_1', 'jbt_3'].map((t) => EXIT.prototype._ownerStill.call({ _jobOf: () => JOBS[t] }, JOBS[t].id, act.get('u2'))).join()]; } finally { GH.setHeld(null); GH.setOwnerNow(null); } };
    const none = at('jbt_5'), now = through(TGW), red9 = through(CUT.load('src/server/task-groups-wiring.js', anchored(text('src/server/task-groups-wiring.js'), 'if (!tasks.isHeldUnread() && !tasks.isRepairing()) return tasks.ownerIdNow(cid, owner);', 'return tasks.ownerIdNow(cid, owner);', 'the unread store asked'), 'the-unread-store-asked'));
    const red10 = through(TGW, CUT.load('src/exit-proxy.js', anchored(text('src/exit-proxy.js'), 'if (!cid && (H.held() || H.learning())) return true;', '', 'an open exit through a hold'), 'an-open-exit-through-a-hold').ExitProxyManager);
    ok(tg.isHeldUnread() === true && now.join(' | ') === `unavailable 503,u2,u3,unavailable 503,${none} | true,false` && none.startsWith('job_no_owner'), '⑨ while the groups cannot be read, a job is lent only the very session it was made in; of any other the door says that its conversation is not known just now, and an exit that is open stays', { now, none });
    ok(red9[0].startsWith('u2,u2,u3,u3') && red10[1] === 'false,false', '⑨ RED (the unread store asked all the same): the job of the one that went on is lent its old id opened again; RED (an exit that takes «not known» for «another\'s»): what is open closes', { red9, red10 }); }
  // …and WHILE THE REPAIR OF THE FIRST START AFTER AN UPDATE STILL LEARNS THE IDS (主开发 r16889): the store reads, and an old id is in it as if nothing had become of it. Opened again since, it was
  // lent for the one that went on. Not known then, in words of its own; what is open stays, and is judged again as the repair ends, whether or not a list moved by it
  { const { ExitProxyManager } = require('../src/exit-proxy.js'), HOLD = 'src/server/groups-hold.js', WIRING = 'src/server/task-groups-wiring.js', cutAt = (f, a, b, tag) => CUT.load(f, anchored(text(f), a, b, tag), tag.replace(/ /g, '-')), live = (own, createdAt) => ({ backend: 'claude', claudeSessionId: own, backendSessionId: own, createdAt, name: own });
    const by = (id, sessionId, sessionCreatedAt) => ({ id: `j-${sessionId}-${sessionCreatedAt}`, state: 'up', owner: { conversation: { id }, sessionId, sessionCreatedAt } }), JOBS = { jbt_1: by('c-e', 'e1', 1), jbt_2: by('c-e', 'e2', 5), jbt_3: by('c-e3', 'e3', 7), jbt_4: by('c-e3', 'e3', 6) };
    const learns = async (tag, { WIRE = TGW, EXIT = ExitProxyManager, TG = TaskGroupManager, HC = GH } = {}) => { const act = new Map([['e1', live('c-e-b', 1)], ['e2', live('c-e', 5)], ['e3', live('c-e3', 7)]]), dir = path.join(ROOT, tag), told = []; fs.mkdirSync(dir, { recursive: true });   // e1 went on from c-e under an earlier version; e2 is c-e opened again
      let all = null; const tg = new TG({ dataDir: dir, homeDir: path.join(ROOT, tag + '-home'), onChange() { if (all) told.push(all()); } }), door = CD.create({ activeSessions: act, getJobs: () => ({ ready: true, jobByToken: (t) => JOBS[t] || null }) });
      const at = (t) => { const r = door.callerOf({ headers: { authorization: 'Bearer ' + t } }); return r.id || `${r.code} ${r.httpStatus || ''}`.trim(); }, open = (id) => EXIT.prototype._ownerStill.call({ _jobOf: () => JOBS.jbt_1 }, JOBS.jbt_1.id, act.get(id));
      for (const H of new Set([GH, HC])) { H.setHeld(() => tg.isHeldUnread()); H.setLearning(() => tg.isRepairing()); H.setOwnerNow(WIRE.ownerIn(tg, act)); } all = () => `${Object.keys(JOBS).map(at)} | ${open('e1')},${open('e2')}`;
      try { const o = [all()]; tg.repairStarts(); o.push(all()); const no = HC.ownerUnread(JOBS.jbt_1); told.length = 0; await tg.repairMemberNames({ records: [{ id: 'e1', key: 'claude:c-e-b', at: 3, borrowed: false, was: ['c-e'], groups: [] }, { id: 'e2', key: 'claude:c-e', at: 5, borrowed: false, was: [], groups: [] }] }); o.push(all()); return { o, told: [...told], says: no && no.error, after: HC.ownerUnread(JOBS.jbt_1) }; }
      finally { for (const H of new Set([GH, HC])) { H.setHeld(null); H.setLearning(null); H.setOwnerNow(null); } } };
    const now = await learns('learning'), GROUND = 'e2,e2,e3,e3 | false,true', WAITS = 'unavailable 503,e2,e3,unavailable 503 | true,true', KNOWN = 'e1,e2,e3,e3 | true,false';
    ok(JSON.stringify(now.o) === JSON.stringify([GROUND, WAITS, KNOWN]) && /once goes through what it kept/.test(now.says) && !/could not be read/.test(now.says) && now.after === null, '⑨ while the first start after an update still learns the ids that changed before it, a job is lent only the very session it was made in, and of any other the door says that its conversation is not known just now, in words of its own; the repair ends, and each job has the conversation that made it', now);
    ok(now.told.length === 1 && now.told[0] === KNOWN, '⑨ …the end of the repair is told, though no list moved by it: what stayed open meanwhile is judged again, by the names it learned', now.told);
    const blind = await learns('learning-red', { WIRE: cutAt(WIRING, 'if (!tasks.isHeldUnread() && !tasks.isRepairing()) return', 'if (!tasks.isHeldUnread()) return', 'the repair unasked') }), closes = await learns('learning-red-exit', { EXIT: cutAt('src/exit-proxy.js', 'if (!cid && (H.held() || H.learning())) return true;', 'if (!cid && H.held()) return true;', 'an open exit through a repair').ExitProxyManager });
    ok(blind.o[1] === GROUND && closes.o[1].endsWith('| false,false'), '⑨ RED (the repair not asked about): a job of the one that went on is lent the groups of its old id opened again; RED (an exit that waits for the store alone): what is open closes', { blind: blind.o, closes: closes.o });
    const mute = await learns('learning-red-words', { HC: cutAt(HOLD, '!held() && learning() ? OWNER_LEARNING : OWNER_UNREAD', 'OWNER_UNREAD', 'a silent repair') }), untold = await learns('learning-red-end', { TG: cutAt('src/task-groups.js', 'for (const fn of owed) this.whenWhole(fn); this._notify([]); }', 'for (const fn of owed) this.whenWhole(fn); }', 'an end nobody hears of').TaskGroupManager });
    ok(/could not be read/.test(mute.says || '') && untold.told.length === 0 && text(WIRING).includes("  require('./groups-hold.js').setLearning(() => tasks.isRepairing());"), '⑨ RED (the cause unsaid): the one refusal speaks of a list that could not be read, and names no end; RED (the end untold): what stayed open is not judged again; and the store\'s wiring hands the question over', { mute: mute.says, untold: untold.told }); }
  // …and EVERY door that takes a job's token says so (主开发 r16197 (b)), the message tool's too: told of no groups there, a job would take that for the answer. (The exit's
  // door: test-exit-job ⑨; the browser's: test-jobs-browser)
  const standIn = () => { const doors = {}, app = Object.fromEntries(['get', 'post', 'patch', 'put', 'delete', 'use'].map((m) => [m, (p, ...h) => { doors[`${m.toUpperCase()} ${p}`] = h[h.length - 1]; }]));
    return { app, ask: (r, req) => new Promise((resolve) => { let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o }); return res; }, set() { } }; doors[r](req, res); }) }; };
  const cutOf = (f, tag, ...pairs) => CUT.load(f, pairs.reduce((t, [a, b]) => anchored(t, a, b, tag), text(f)), tag), LOST = ' if (lost) { res.status(lost.status).json({ error: lost.error, code: lost.code }); return null; }';
  const ownRed = cutOf('src/agent-routes.js', 'doors-that-say-nothing', [`${LOST}   // row B-34bd: whose groups it speaks by`, '   // row B-34bd: whose groups it speaks by'], [`${LOST}\n    const cid = require('./server/groups-hold.js').ownerNow(job);`, "\n    const cid = require('./server/groups-hold.js').ownerNow(job);"], [' madeAt: Date.now(),', '']).setupAgentRoutes;
  { const heldAt = async (tag, { AR, DESIGN = require('../src/routes/design.js'), REPORTS = require('../src/routes/feedback.js') } = {}) => {
      const JOB = { id: 'j-h', state: 'up', owner: { conversation: { id: 'c-h1' }, sessionId: 'h1', sessionCreatedAt: 1 } }, getJobs = () => ({ ready: true, jobByToken: (t) => (t === 'jbt_h' ? JOB : null) }), auth = { headers: { authorization: 'Bearer jbt_h' }, query: {}, params: {} };
      const w = world(tag, { AR, deps: { getJobs, getPublishedPages: () => ({ list: () => [], remove() { } }) } }), { app, ask } = standIn(); w.conv('h1', 'Went on', { own: 'c-h1-b' }); w.conv('h2', 'Its old id, opened again', { own: 'c-h1' });
      DESIGN.registerDesignRoutes(app, { design: { list: () => [], agentRow: (d) => d, pageOf: () => null }, activeSessions: w.active, getJobs }); REPORTS.registerFeedbackRoutes(app, { store: { mine: () => [] }, activeSessions: w.active, getJobs });
      const all = async () => { const o = []; for (const r of ['GET /api/agent/msg/peers', 'GET /api/agent/pages']) o.push(await w.press(r, auth)); for (const r of ['GET /api/agent/designs', 'GET /api/agent/feedback/mine']) o.push(await ask(r, auth)); return o.map((r) => `${r.code} ${r.out.code || 'answered'}`).join(); };
      GH.setHeld(() => w.tg.isHeldUnread()); GH.setOwnerNow(TGW.ownerIn(w.tg, w.active)); try { const whole = await all(); w.tg._unread = { at: 1, file: 'task-groups.json' }; return [whole, await all()]; } finally { w.tg._unread = null; GH.setHeld(null); GH.setOwnerNow(null); } };
    const now = await heldAt('held-doors'), red = await heldAt('held-doors-red', { AR: ownRed, DESIGN: cutOf('src/routes/design.js', 'a-silent-design-door', [LOST, '']), REPORTS: cutOf('src/routes/feedback.js', 'a-silent-report-door', [LOST, '']) }), four = (x) => [x, x, x, x].join();
    ok(JSON.stringify(now) === JSON.stringify([four('200 answered'), four('503 unavailable')]) && red[0] === now[0] && red[1].split(',').length === 4 && !red[1].includes('503 unavailable'), '⑨ while the groups cannot be read, each door that takes a job\'s token says that its conversation is not known just now: the message tool\'s, the pages\', the designs\', the reports\' (RED, each without its word: the job is answered as if its conversation were in no group and had nothing)', { now, red }); }
  // …and WHAT IS ITS OWNER'S OWN: the pages it may list and take down, the designs, the reports it filed — by the name that conversation has now, asked over the real routes
  { const spoke = [], STANDS = { g1: { 'c-m1': 5 } }, stands = (ids, g, runs) => ids.find((x) => (x.until === Infinity || !runs(x.id)) && (g ? [STANDS[g]] : Object.values(STANDS)).some((m) => m[x.id] <= x.until)), mineOf = async (tag, { again = false, AR, DESIGN = require('../src/routes/design.js'), REPORTS = require('../src/routes/feedback.js'), owner = { conversation: { id: 'c-m1' }, sessionCreatedAt: 1 } } = {}) => {
      const PAGES = [['pgaaaaaaaaaa', 'c-m1-b'], ['pgbbbbbbbbbb', 'c-m1']].map(([id, conversationId]) => ({ id, conversationId, name: id, srcKey: `local:/x/${id}` })), gone = [], JOB = { id: 'j-m', state: 'up', owner }, getJobs = () => ({ ready: true, jobByToken: (t) => (t === 'jbt_m' ? JOB : null) });
      const list = ({ sessionId, conversationId } = {}) => PAGES.filter((p) => (!sessionId && !conversationId) || p.conversationId === conversationId), w = world(tag, { AR, deps: { getJobs, getPublishedPages: () => ({ list, remove: (id) => { gone.push(id); return { ok: true }; } }), getGroups: () => ({ reportsForTurn: () => ({ pending: [] }), listFor: (cid) => Object.keys(STANDS).filter((g) => STANDS[g][cid]).map((id) => ({ id, name: id, members: [] })), standsAs: (ids, g) => (stands(ids, g, (id) => [...w.active.values()].some((s) => s.claudeSessionId === id)) || { id: null }).id,   // the engine's own rule: test-groups-follow-conversation
        readPage: async ({ by, group }) => { spoke.push(`${group} ${by}`); return { ok: false, code: 'not-found', error: '' }; }, resolveTarget: (to) => ({ ok: true, kind: 'group', group: { id: to } }), post: async ({ from, group }) => { spoke.push(`>${group} ${from}`); return { ok: false, code: 'not-member', error: '' }; } }) } }), n = w.conv('m1', 'Went on', { into: [w.gid] }); w.ops.settleBirthGroups();
      const from = keyOf(n, 'm1'); n.claudeSessionId = n.backendSessionId = 'c-m1-b'; w.tg.rekeyConversation(from, keyOf(n, 'm1')).tell(); w.conv('m2', 'Its old id, opened again', { own: 'c-m1' }); w.active.delete('m1');
      const { app, ask } = standIn(); let asked = null;
      DESIGN.registerDesignRoutes(app, { design: { list, agentRow: (d) => d, pageOf: () => null }, activeSessions: w.active, getJobs }); REPORTS.registerFeedbackRoutes(app, { store: { mine: (ids) => { asked = ids; return []; } }, activeSessions: w.active, getJobs });
      const auth = { headers: { authorization: 'Bearer jbt_m' }, query: {}, params: {} };
      GH.setOwnerNow(TGW.ownerIn(w.tg, w.active)); try {
        const pages = await w.press('GET /api/agent/pages', auth), down = await w.press('POST /api/agent/pages/unpublish', { ...auth, body: { ref: 'pgbbbbbbbbbb' } }), designs = await ask('GET /api/agent/designs', auth); await ask('GET /api/agent/feedback/mine', auth); spoke.length = 0; if (!again) w.active.delete('m2'); const its = (await w.press('GET /api/agent/msg/groups', auth)).out.groups.map((g) => g.id).join('+'); for (const group of Object.keys(STANDS)) { await w.press('GET /api/agent/msg/read', { ...auth, query: { group } }); await w.press('POST /api/agent/msg/send', { ...auth, body: { to: group, text: 'a word of the job' } }); } spoke.unshift(`in ${its}`);
        return [pages.out.pages.map((p) => p.id).join(), `${down.code} ${gone.join() || '-'}${/got another id is not among them/.test(down.out.error) ? ' said' : ''}`, designs.out.designs.map((d) => d.id).join(), asked && asked[0]].join(' | '); } finally { GH.setOwnerNow(null); } };
    const KEPT = '((job.owner || {}).conversation || {}).id', copy = (f, a2, b2, tag) => CUT.load(f, anchored(text(f), a2, b2, tag), tag), now = await mineOf('own-things');
    const redP = await mineOf('own-things-p', { AR: copy('src/agent-routes.js', "const cid = require('./server/groups-hold.js').ownerNow(job);\n    return { sessionId: null,", `const cid = ${KEPT};\n    return { sessionId: null,`, 'pages by the kept id').setupAgentRoutes }), redD = await mineOf('own-things-d', { DESIGN: copy('src/routes/design.js', 'conversationId: now, host: job', `conversationId: ${KEPT}, host: job`, 'designs by the kept id') }), redF = await mineOf('own-things-f', { REPORTS: copy('src/routes/feedback.js', 'const key = now || ', `const key = ${KEPT} || `, 'reports by the kept id') }), redA = await mineOf('own-things-a', { DESIGN: copy('src/routes/design.js', '...(a.scope ? design.list({ sessionId: a.scope }) : [])', '...design.list(a.scope ? { sessionId: a.scope } : {})', 'the designs of nobody running') });
    const A1 = 'pgaaaaaaaaaa', B1 = 'pgbbbbbbbbbb';
    ok(now === `${A1} | 404 - said | ${A1} | c-m1-b`, '⑨ …a job lists, takes down and reads what its own conversation published and reported under the name it has now, and nothing of its old id opened again', now);
    // …the same once the job's own record names it by its new id (src/jobs.js followNames), and keeps the one it had: what it published under that is named to it; and in each message
    // group it speaks by the id that one has for its conversation (row B-3a0a: they go on with it; where it changed before the hub did so they name the earlier one still)
    { const went = { conversation: { id: 'c-m1-b' }, sessionCreatedAt: 1, namedAt: Date.now() + 1000, was: ['c-m1'], wasAt: [9] }, by1 = spoke.join(), same = await mineOf('own-things-followed', { owner: went }), by2 = spoke.join(), ONE = "require('./task-membership.js').ownerBorn(job.owner)";
      const redR = await mineOf('own-things-r', { owner: went, AR: copy('src/agent-routes.js', `renamed: cid !== ${ONE} }`, 'renamed: false }', 'a page of before').setupAgentRoutes }), by3 = (await mineOf('own-things-m', { owner: went, AR: copy('src/agent-routes.js', 'const cid = ownerInGroups(job.owner, ref);', 'const cid = job.owner.conversation.id;', 'the message groups by the present id').setupAgentRoutes }), spoke.join());
      // one group goes on with it, one names the earlier id still, and one was joined by whoever opened the earlier id again: each is asked for itself
      Object.assign(STANDS, { g1: { 'c-m1-b': 5 }, g2: { 'c-m1': 5 }, g3: { 'c-m1': 50 } }); const each = async (tag, a2, b2, again = false) => { await mineOf(tag, { owner: went, again, ...(a2 ? { AR: copy('src/agent-routes.js', a2, b2, tag).setupAgentRoutes } : {}) }); return spoke.join(); };
      const three = await each('own-things-g'), once = await each('one id for all', 'ge.standsAs(ids, ref)', 'ge.standsAs(ids)'), late = await each('whoever has the old id', 'until: ownerUntil(owner, id) })', 'until: Infinity })'), sent = await each('a send that names no group', "msgCaller(req, res, String(req.body?.to || '').trim() || null)", 'msgCaller(req, res)'), again = await each('the earlier id runs', null, null, true); for (const g of ['g2', 'g3']) delete STANDS[g]; STANDS.g1 = { 'c-m1': 5 };
      const as = (its, ...ids) => [`in ${its}`, ...ids.flatMap((id, i) => [`g${i + 1} ${id[0]}`, `>g${i + 1} ${id[1]}`])].join(), N1 = ['c-m1-b', 'c-m1-b'], O1 = ['c-m1', 'c-m1'];
      ok(three === as('g1+g2', N1, O1, N1) && once === as('g1+g2', N1, N1, N1) && late === as('g1+g2+g3', N1, O1, O1) && sent === as('g1+g2', N1, ['c-m1', 'c-m1-b'], N1), '⑨ each message group is asked for itself: it speaks by the present id where the group went on with it, by the earlier one where that is named still, and is no member where the earlier id joined later: that is another conversation (RED: one id for all of them, the second is lost; the time not asked, it speaks in the third as that other one; a send that does not say to which: it reads the second and may not write there)', { three, once, late, sent });
      ok(again === as('g1', N1, N1, N1), '⑨ …and while another conversation runs under the earlier id, the job neither lists nor speaks in a group by it', again);
      ok(same === now && by1 === 'in g1,g1 c-m1,>g1 c-m1' && by2 === by1, '⑨ a job whose record has followed its conversation has all of that still, and speaks in the message groups it had', { same, by1, by2 });
      ok(redR === now.replace(' said', '') && by3 === 'in g1,g1 c-m1-b,>g1 c-m1-b', '⑨ RED (the ids it had not asked): it is not told why its page is not among them; RED (the present id alone): the message groups that name it by the earlier one are not found', { redR, by3 }); }
    ok(redP === `${B1} | 200 ${B1} | ${A1} | c-m1-b` && redD === `${A1} | 404 - said | ${B1} | c-m1-b` && redF === `${A1} | 404 - said | ${A1} | c-m1`, '⑨ RED (each of the three by the id the job keeps): it takes down another conversation\'s page; it lists its designs; it reads its reports', { redP, redD, redF });
    ok(redA === `${A1} | 404 - said | ${A1},${B1} | c-m1-b`, '⑨ RED (the designs asked for a session that is not there): a job whose conversation is not running is shown every design of this VibeSpace', redA); }
  // …and a job is stamped with WHEN IT WAS MADE at the door that makes it: the session of an old id opened again may have begun before the change (another machine's), and its
  // job is its own still
  { const made = async (tag, AR) => { let spec = null; const w = world(tag, { AR, deps: { getJobs: () => ({ ready: true, create: (s) => { spec = s; return { error: 'a stand-in' }; } }) } }), s = w.conv('k1', 'The old id, opened again'); w.tg.rekeyConversation('claude:c-k1', 'claude:c-k1-b', { at: Date.now() - 1000 }).tell();
      const r = await w.as(s, 'POST /api/agent/jobs', { body: { cmd: 'true', name: 'a job' } }); return `${r.code} ${spec ? w.tg.ownerIdNow('c-k1', spec.owner) : 'not made'}`; };
    const now = await made('made-at'), red = await made('made-at-red', ownRed);
    ok(now === '400 c-k1' && red === '400 c-k1-b', '⑨ a job made after its conversation\'s id had gone on to another one is its maker\'s: the door that makes it keeps when (RED, no such stamp: it goes with the one that went on)', { now, red }); }
  // …and THE BROWSER A STOPPED CONVERSATION LEFT OPEN (主开发 r16197 (e)): its key keeps the id it was bound under, and «who can use it» follows an id change: judged by the name it
  // has now, the kept browser stays its own. A key bound to that id after the change is the old id's, opened again
  { const { conversationKeysIn } = require('../src/server/mounts-plugins-wiring.js'), KEYS_OF = 'src/server/mounts-plugins-wiring.js', w = world('its-browser'), b = require('../src/server/browser-bindings.js').create({ dataDir: w.dataDir, log: { warn() { }, log() { } } });
    const formed = [b.record('c-x1', 'bk-000000a1', { at: 5 }), b.record('c-x2', 'bk-000000a2', { at: 50 })]; w.tg.rekeyConversation('claude:c-x1', 'claude:c-x1-b', { at: 10 }).tell(); w.tg.rekeyConversation('claude:c-x2', 'claude:c-x2-b', { at: 10 }).tell();
    const at = (KEYS) => { const k = KEYS(new Map([['x3', { _browserKey: 'bk-000000a3', claudeSessionId: 'c-x3', backendSessionId: 'c-x3', backend: 'claude' }]]), b), all = () => ['a1', 'a2', 'a3', 'a4'].map((n) => { const r = k(`bk-000000${n}`); return `${r.keys.join('+') || 'nobody'}${r.unread ? ' not read' : ''}`; }).join(' | '); const o = [all()]; const ids = w.tg._ids; w.tg._unread = { at: 1, file: 'task-groups.json' }; w.tg._ids = { called: (l) => l.map(({ id, at }) => ({ id, at })) }; try { o.push(all()); } finally { w.tg._unread = null; w.tg._ids = ids; } return o; };   // (held: the list of the changed ids knows of no change, for they are older than it)
    GH.setHeld(() => w.tg.isHeldUnread()); GH.setOwnerNow(TGW.ownerIn(w.tg, w.active)); let now, redId, redTime, redHeld; try { now = at(conversationKeysIn); redHeld = at(cutOf(KEYS_OF, 'answered-in-a-hold', ["const sure = now && !require('./groups-hold.js').held();", 'const sure = now;']).conversationKeysIn);
      redId = at(cutOf(KEYS_OF, 'the-first-id-bound', ['const now = require(\'./groups-hold.js\').ownerNow({ owner: { conversation: { id: b.conversationId }, madeAt: b.at } });', 'const now = b.conversationId;']).conversationKeysIn); redTime = at(cutOf(KEYS_OF, 'bound-at-any-time', ['{ id: b.conversationId }, madeAt: b.at }', '{ id: b.conversationId } }']).conversationKeysIn); } finally { GH.setHeld(null); GH.setOwnerNow(null); }
    ok(formed.join() === 'true,true' && now[0] === 'c-x1-b | c-x2 | c-x3+webui:x3 | nobody' && now[1] === 'c-x1 not read | c-x2 not read | c-x3+webui:x3 | nobody', '⑨ the browser a stopped conversation left open is judged by the name that one has now, also after its id changed; while the groups cannot be read that name is not known, and it is said', { formed, now });
    ok(redId[0].startsWith('c-x1 |') && redTime[0].startsWith('c-x1-b | c-x2-b |'), '⑨ RED (by the id its key was bound under): no row names it any more, and the browser is let go; RED (the time unread): the old id\'s own browser goes with the one that went on', { redId, redTime });
    ok(redHeld[1].startsWith('c-x1 | c-x2 |'), '⑨ RED (row B-aaf5, answered from the list of the changed ids in a hold, as a job\'s owner is): a binding never follows an id, so a change that is older than that list would let the open browser go', redHeld); }
  // …EVERY such door asks that one answer: by the PLACE where a job's token is taken and by the place where its owner is looked for, each counted by its file. (agent-routes: a
  // job's own rows and the manuals look for no owner, a message and the pages do; the vault's four go by the job's own name and lend no session)
  { const ASKS = { 'src/agent-routes.js': 2, 'src/exit-proxy.js': 3, 'src/routes/browser.js': 1, 'src/routes/design.js': 1, 'src/routes/feedback.js': 1, 'src/server/connection-door.js': 1, 'src/server/delivery-wake.js': 1, 'src/server/exit-routes.js': 1, 'src/server/job-speaks.js': 1, 'src/server/mounts-plugins-wiring.js': 2, 'server.js': 1 };   // (server.js: whose job it is, for the book of decisions; src/server/who-acts.js, which takes the token for it, lets nobody in, and writes «unknown» where that is not known)
    const SAYS = { 'src/agent-routes.js': 2, 'src/routes/browser.js': 1, 'src/routes/design.js': 1, 'src/routes/feedback.js': 1, 'src/server/connection-door.js': 1, 'src/server/delivery-wake.js': 1, 'src/server/exit-routes.js': 1, 'src/server/job-speaks.js': 1 };   // …and says why, where that is not known (an open exit, a stopped one's folder and browser are kept instead)
    const TAKEN = { 'src/agent-routes.js': 4, 'src/routes/browser.js': 1, 'src/routes/design.js': 1, 'src/routes/feedback.js': 1, 'src/routes/vault.js': 4, 'src/server/connection-door.js': 1, 'src/server/exit-routes.js': 1, 'src/server/job-speaks.js': 1, 'src/server/who-acts.js': 1 }, HOLD = 'src/server/groups-hold.js';
    const doorsOf = (edit = (_f, t) => t) => { const asks = {}, taken = {}, says = {}; for (const f of srcFiles) { const t = edit(f, text(f)), n = f === HOLD ? 0 : (t.match(/(?:\bownerNow|groups-hold\.js'\)\.ownersOf)\((?!\))/g) || []).length, k = t.split('.jobByToken(').length - 1, u = f === HOLD ? 0 : (t.match(/\.ownerUnread\((?!\))/g) || []).length; if (n) asks[f] = n; if (k) taken[f] = k; if (u) says[f] = u; } return JSON.stringify([asks, taken, says].map((o) => Object.entries(o).sort())); };
    const WANT = JSON.stringify([ASKS, TAKEN, SAYS].map((o) => Object.entries(o).sort())), is = doorsOf(), more = (file) => doorsOf((f, t) => (f === file ? `${t}\nconst j1 = jm.jobByToken(token);\n` : t));
    const red6 = doorsOf((f, t) => (f === 'src/server/exit-routes.js' ? t.replace("require('./groups-hold.js').ownerNow(job)", 'PRINCIPAL.ownerConversationOf(job)') : t)), red7 = more('src/server/card-lines.js'), red11 = more('src/agent-routes.js'), red13 = doorsOf((f, t) => (f === 'src/agent-routes.js' ? t.replace("const lost = require('./server/groups-hold.js').ownerUnread(job);", 'const lost = null;') : t)), red14 = doorsOf((f, t) => (f === 'src/server/delivery-wake.js' ? t.replace('H.ownerNow(top)', 'keptId(top)') : t));
    ok(is === WANT && red6 !== WANT && red7 !== WANT && red11 !== WANT && red13 !== WANT && red14 !== WANT, '⑨ THE CENSUS: every place that takes a job\'s token, every place that looks for its owner by that answer, and every one that says so where it is not known (RED: one that asks by the kept id again; one more door that takes the token; one more place in a file that has its row; one that says nothing; a wake grant judged by the kept id, whatever the job is called there)', { is, red6, red7, red11, red13, red14 }); }
  // …and a store that hears of the change at its lift is told WHEN it was: a job made in between is not one of the conversation that went on. `idsIn`: the list of the changed ids, as the hub has it (row B-f2a0)
  const idsIn = (dir) => require(path.join(REPO, 'src/server/id-changes-store.js')).create({ dataDir: dir, log() { } });
  { const heard = async (tag, TG = TaskGroupManager) => { const dir = path.join(ROOT, tag), file = path.join(dir, 'task-groups.json'); fs.mkdirSync(file, { recursive: true }); const ids = idsIn(dir);
      const tg = new TG({ dataDir: dir, homeDir: path.join(ROOT, tag + '-home'), onChange() { }, idChanges: ids, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600000, maxMs: 3600000 } });
      TGW.followIdChange({ session: { backend: 'claude' }, oldId: 'c-h1', newId: 'c-h1-b', copy: true }, { activeSessions: new Map(), grants: {}, tasks: tg, changes: ids, keyOf: (s, id) => `claude:${id}`, log() { } }); const made = ids._list().changes[0].at; await new Promise((r) => setTimeout(r, 5));
      fs.rmdirSync(file); fs.writeFileSync(file, JSON.stringify({ version: 1, tasks: {} })); await tg.readAgain(); return [made, ...((tg._state.later || {})['claude:c-h1'] || []).map(([k, at]) => (k === 'claude:c-h1-b' ? at : k))]; };
    const now = await heard('the-time-at-a-lift'), red8 = await heard('the-time-at-a-lift-red', storeWith('{ at: c.at, waiting: c.forks,', '{ waiting: c.forks,', 'the-time-at-a-lift'));
    ok(now.length === 2 && Number.isFinite(now[0]) && now[0] === now[1] && red8.length === 2 && red8[1] > red8[0], '⑨ a change that the store hears of at its lift keeps the time it was made (RED: it takes the lift\'s, and a job made in between goes with the conversation that went on)', { now, red8 }); }
  // …and AT THAT LIFT every such change is in the record before any listener judges by it: an open exit is judged there, and what it closes stays closed
  { const lifted = async (tag, TG = TaskGroupManager) => { const dir = path.join(ROOT, tag), file = path.join(dir, 'task-groups.json'), seen = []; let tg = null; fs.mkdirSync(file, { recursive: true }); const ids = idsIn(dir);
      tg = new TG({ dataDir: dir, homeDir: path.join(ROOT, tag + '-home'), idChanges: ids, onChange() { if (tg) seen.push(['c-v1', 'c-v2'].map((c) => tg.ownerIdNow(c)).join()); }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600000, maxMs: 3600000 } });
      for (const c of ['c-v1', 'c-v2']) TGW.followIdChange({ session: { backend: 'claude' }, oldId: c, newId: `${c}-b`, copy: true }, { activeSessions: new Map(), grants: {}, tasks: tg, changes: ids, keyOf: (s, id) => `claude:${id}`, log() { } });
      const held = tg.isHeldUnread(), toldHeld = seen.length; fs.rmdirSync(file); fs.writeFileSync(file, JSON.stringify({ version: 1, tasks: {} })); const read = await tg.readAgain(); return [held, toldHeld, read, seen[0]].join(' '); };
    const now = await lifted('at-the-lift'), red12 = await lifted('at-the-lift-red', storeWith('const went = !!this._ids && this._followIds().save;', 'const went = false;', 'told-before-the-changes'));
    ok(now === 'true 0 true c-v1-b,c-v2-b' && red12 === 'true 0 true c-v1,c-v2', '⑨ …at the lift both conversations have the name they have now before the first listener is told (RED, the changes not followed as the file reads: an open exit of theirs is judged by the names they had, and closed)', { now, red12 }); }
  // …and so is A SESSION BROUGHT BACK UNDER ANOTHER NAME while the groups cannot be read (主开发 r16197 (d)): its membership has its new name before the first listener is told, once
  { const back = async (tag, { WIRE = TGW } = {}) => { const dir = path.join(ROOT, tag), file = path.join(dir, 'task-groups.json'), seen = []; let tg = null; fs.mkdirSync(file, { recursive: true }); const ids = idsIn(dir);
      tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(ROOT, tag + '-home'), idChanges: ids, onChange() { if (tg) seen.push(`${((tg._state.tasks.g || {}).sessions || []).join()} ${tg.ownerIdNow('c-v3')}`); }, unreadNotice: { say: () => 'n', lift() { }, closeOpen() { } }, unreadRetry: { firstMs: 3600000, maxMs: 3600000 } });
      WIRE.readoptedIn(tg)('sess-v1', 'sess-v2'); TGW.followIdChange({ session: { backend: 'claude' }, oldId: 'c-v3', newId: 'c-v3-b', copy: true }, { activeSessions: new Map(), grants: {}, tasks: tg, changes: ids, keyOf: (s, id) => `claude:${id}`, log() { } }); WIRE.readoptedIn(tg)('sess-w1', 'sess-w2');
      const toldHeld = seen.length; fs.rmdirSync(file); fs.writeFileSync(file, JSON.stringify({ version: 1, tasks: { g: { id: 'g', title: 'A group', sessions: ['webui:sess-v1', 'webui:sess-w1'], createdAt: 1 } } })); const read = await tg.readAgain(); return `${toldHeld} ${read} ${seen[0]}`; };
    const WIRING = 'src/server/task-groups-wiring.js', now = await back('brought-back'), behind = await back('brought-back-red', { WIRE: cutOf(WIRING, 'behind-the-telling', ['if (!untold) r.tell(); }, { first: true });', 'if (!untold) r.tell(); });']) }), tells = await back('brought-back-red-t', { WIRE: cutOf(WIRING, 'tells-at-once', ['if (!untold) r.tell(); }, { first: true });', 'r.tell(); }, { first: true });']) });
    ok(now === '0 true webui:sess-v2,webui:sess-w2 c-v3-b' && behind === '0 true webui:sess-v1,webui:sess-w1 c-v3-b' && tells === '0 true webui:sess-v2,webui:sess-w1 c-v3-b', '⑨ …at the lift the sessions brought back meanwhile are on their list by their new names before the first listener is told (RED, behind the telling: judged once by names no list has; RED, told at its own move: the listeners judge before the other one is on it)', { now, behind, tells }); }
  { const map = {}, go = (f, t, at) => PURE.laterMove(map, f, t, at), at = (k, since) => PURE.laterName(map, k, since), told = [go('claude:a', 'claude:b', 1), go('claude:b', 'claude:c', 2), go('webui:sess-x', 'claude:d', 2), go('claude:a', 'claude:b', 3), go('claude:a', 'claude:a', 3)], first = [at('claude:a', 0), at('claude:a', 1), at('claude:a', 2), at('claude:b', 0), at('claude:q', 0)];
    const back = [go('claude:c', 'claude:a', 4), go('claude:a', 'claude:b', 5)], then = [at('claude:a', 0), at('claude:a', 5), at('claude:a', 6), at('claude:c', 0)], atOnce = {}; PURE.laterMove(atOnce, 'claude:x', 'claude:y', 7); PURE.laterMove(atOnce, 'claude:y', 'claude:x', 7);
    const long = {}; for (let i = 0; i < 60; i++) PURE.laterMove(long, `claude:n${i}`, `claude:n${i + 1}`, i + 1); const many = Object.fromEntries(Array.from({ length: PURE.LATER_MAX + 3 }, (_, i) => [`claude:n${i}`, [['claude:z', i]]])), over = PURE.laterBound(many);
    ok(told.join() === 'true,true,false,false,false' && first.join() === 'claude:c,claude:c,claude:a,claude:c,claude:q' && back.join() === 'true,true' && then.join() === 'claude:b,claude:b,claude:a,claude:b' && PURE.laterName(atOnce, 'claude:x') === 'claude:x' && PURE.laterName(long, 'claude:n0') === 'claude:n60' && over === 3 && !many['claude:n2'] && !!many['claude:n3'],
      '⑨ …the name it has now: the first change after the session began, then the next after that one, sixty of them as well as one; told twice is one change, gone back and on again are two; a circle in one moment ends; a session\'s name is nobody\'s; past the bound the changes of longest ago go', { told, first, back, then, map, over }); }
  // …and what the records say of the changes before this was kept
  { const R = (key, at, was = [], more = {}) => ({ id: 'sess-' + key, key, at, was, groups: [], ...more }), seed = (records, groups, map = null) => { const r = PURE.laterSeed(map, records, groups, 90); return `${JSON.stringify(r.map)} ${r.moved}`; }, N = R('claude:n', 10, ['o']), EDGE = '{"claude:o":[["claude:n",10,90]]}', G1 = (...sessions) => [{ id: 'g', sessions }];
    const got = [seed([N]), seed([N], [], JSON.parse(EDGE)), seed([N, R('claude:o', 20)]), seed([N, R('claude:o', 5)]), seed([N], G1('claude:o')), seed([N], G1('claude:o', 'claude:n')), seed([R('claude:n', 10, ['o'], { groups: ['g'] })], G1('claude:o')), seed([R('claude:n', 10, ['o'], { borrowed: true })]), seed([R('codex:n', 10, ['o'])]), seed([R('claude:n', 95, ['o'])])];
    ok(got.join(' | ') === [`${EDGE} true`, `${EDGE} false`, `${EDGE.replace('90', '20')} true`, '{} false', '{} false', `${EDGE} true`, `${EDGE} true`, '{} false', '{"codex:o":[["codex:n",10,90]]} true', `${EDGE.replace('10,90', '95,95')} true`].join(' | '), '⑨ …read from the records once: the id it was copied from, at its session\'s start, and beside it until when the change must have come: now, or the first later session of the old id; not where a session begun before still has that id (the original lives on), not where a list holds the old id and not the new (a member by itself), not a fork that has no id yet; by its own program; one read from a record always says so, also where the clock stands before that session began', got); }
  // an id that was taken out before, met by a member; and a session of another machine that comes back under a new name before it had an id
  const onto = (tag, TG) => { const w = world(tag, { TG }), a = w.conv('j1', 'A member', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, 'claude:c-out'); const cl = console.log; console.log = () => { }; try { w.tg.rekeyConversation(keyOf(a, 'j1'), 'claude:c-out').tell(); } finally { console.log = cl; } a.claudeSessionId = a.backendSessionId = 'c-out'; return [w.listed(a, 'j1'), inOf(w, a, 'j1'), (markOf(w, 'claude:c-out') || {}).by]; };
  const on1 = onto('onto'), on2 = onto('onto-red', storeWith("stays = by === 'person' || (by === 'agent' && !f.startsWith('webui:'));", 'stays = false;', 'the-list-wins'));
  ok(JSON.stringify(on1) === '[false,false,"person"]' && on2[0] === true, '⑨ a member whose new id is one a person took out before stays out (RED: the id change puts it back)', { on1, on2 });
  // …and whose press it was decides: a mark nobody pressed goes, as at any add; an entry made while the session had no id is itself an add, an agent's press gives way to it
  const met = (tag, from, by, TG) => { const m = world(tag, { TG }); m.tg.bind(m.gid, from); if (by === 'update') m.tg.leaveStart(m.gid, 'claude:c-met'); else { m.tg.bind(m.gid, 'claude:c-met'); unbindBy(m, 'claude:c-met', by); } const formed = (markOf(m, 'claude:c-met') || {}).by === by, cl = console.log; console.log = () => { }; try { m.tg.rekeyConversation(from, 'claude:c-met').tell(); } finally { console.log = cl; } const t = m.tg.get(m.gid); return formed ? `${t.sessions.join() || '-'} ${markOf(m, 'claude:c-met') ? 'marked' : '-'}` : 'not formed'; };
  const MET = [['webui:sess-m', 'update', 'in'], ['webui:sess-m', 'archive', 'in'], ['webui:sess-m', 'agent', 'in'], ['webui:sess-m', 'person', 'out'], ['claude:c-m', 'update', 'in'], ['claude:c-m', 'archive', 'in'], ['claude:c-m', 'agent', 'out'], ['claude:c-m', 'person', 'out']];
  const metNow = MET.map(([from, by], i) => met('met-' + i, from, by)), metWant = MET.map(([, , w1]) => (w1 === 'in' ? 'claude:c-met -' : '- marked')), metRed = met('met-red', 'webui:sess-m', 'update', storeWith("stays = by === 'person' || (by === 'agent' && !f.startsWith('webui:'));", 'stays = !!by;', 'any-mark-holds'));
  ok(JSON.stringify(metNow) === JSON.stringify(metWant) && metRed === '- marked', '⑨ a member that gets an id with a mark on it: a person\'s mark holds, an agent\'s too, but not against one added before it had an id; the archive\'s and the update\'s go (RED: any mark holds, and the person\'s add is lost without a word)', { metNow, metRed });
  { const m = world('met-listed'); m.tg.bind(m.gid, 'claude:c-own'); m.tg.unbind(m.gid, 'webui:sess-o'); const was = m.tg.earlyKeys().size; m.tg.rekeyConversation('webui:sess-o', 'claude:c-own').tell(); ok(was === 1 && m.tg.get(m.gid).sessions.join() === 'claude:c-own' && !markOf(m, 'webui:sess-o') && m.tg.earlyKeys().size === 0, '⑨ a terminal taken out before it had an id, and then a member of its own opened in it: that one is a member still, and the name nobody has is gone', { was, left: m.tg.get(m.gid).left }); }
  const w = world('readopted'), again = TGW.readoptedIn(w.tg); w.tg.bind(w.gid, 'webui:sess-old1'); w.tg.unbind(w.gid, 'webui:sess-old2'); again('sess-old1', 'sess-new1'); again('sess-old2', 'sess-new2');
  ok(JSON.stringify([w.tg.get(w.gid).sessions, w.tg.get(w.gid).left.map((m) => m.k)]) === '[["webui:sess-new1"],["webui:sess-new2"]]' && /activeSessions\.set\(id, session\);[\s\S]{0,400}onReadopted\?\.\(orphanIdOf\(f, meta\), id\)/.test(text('src/server/boot-restore.js')) && text('server.js').includes('  onReadopted: (was, id) => readopted(was, id),') && text('src/server/task-groups-wiring.js').includes('readopted: readoptedIn(tasks) };'), '⑨ a session of another machine brought back under a new name: what was done to it before it had an id of its own follows it', { list: w.tg.get(w.gid).sessions, left: w.tg.get(w.gid).left });
  // …also where the groups cannot be read at that moment: once they are read again
  { const hold = (k, off) => { w.tg.unbind(w.gid, `webui:sess-h${k}`); w.tg._unread = { at: 1, file: 'task-groups.json' }; let threw = null; try { off(`sess-h${k}`, `sess-n${k}`); } catch (e) { threw = e.code || 'threw'; } w.tg._unread = null; for (const fn of [...(w.tg._liftHooks || [])]) { try { fn(); } catch { } } return [threw, !!markOf(w, `webui:sess-n${k}`), !!markOf(w, `webui:sess-h${k}`)]; };
    const now = hold(1, again), red = hold(2, (was, id) => { w.tg.rekeyConversation(`webui:${was}`, `webui:${id}`).tell(); });
    ok(JSON.stringify(now) === '[null,true,false]' && red[0] !== null && red[1] === false, '⑨ …and where the groups cannot be read at that moment, it follows once they are read again (RED: asked once, the mark stays under a name nobody has)', { now, red }); }
  const eachSpelling = CUT.load('src/server/mounts-plugins-wiring.js', anchored(text('src/server/mounts-plugins-wiring.js'), 'ids = grantMemberIds(tasks, { sessionKey: keys[0], alsoKeys: keys.slice(1), cwd: at.cwd,', 'ids = grantMemberIds(tasks, { sessionKey: keys[0], cwd: at.cwd,', 'one spelling asked'), 'one-spelling').stoppedOwnerGroupIds;
  const red2 = idChange('ids-red-2', { jobs: eachSpelling });
  ok(red2.now === false && red2.jobNew === true, '⑨ RED (a stopped owner asked by one spelling of its id): the job is judged in the group its owner was taken out of', red2);
}

// ── ⑩ before it has an id of its own ────────────────────────────────────────────────────────────────────────────────────
async function early(tag, OPS) {
  const w = world(tag, { OPS }), s = w.conv('sess-early', 'Taken out at once', { into: [w.gid], own: null }), t = w.conv('sess-added', 'Added at once', { own: null }), warned = [], cw = console.warn;
  await w.press('POST /api/tasks/:id/unbind', at(w, 'claude:sess-early')); await w.press('POST /api/tasks/:id/bind', at(w, 'claude:sess-added', { press: true }));   // the names a page gives them
  const o = { out: inOf(w, s, 'sess-early'), added: inOf(w, t, 'sess-added') };
  s.claudeSessionId = s.backendSessionId = 'c-early'; t.claudeSessionId = t.backendSessionId = 'c-added';
  console.warn = (...a) => warned.push(a.join(' ')); try { w.ops.settleBirthGroups(); } finally { console.warn = cw; }
  o.outWithId = inOf(w, s, 'sess-early'); o.addedWithId = w.listed(t, 'sess-added') && inOf(w, t, 'sess-added');
  const late = await w.press('POST /api/tasks/:id/bind', at(w, 'claude:c-early', { start: 'sess-early' }));
  o.page = `${late.code} ${late.out.code}`; o.after = inOf(w, s, 'sess-early'); o.names = [...w.tg.earlyKeys()].length; o.said = warned.length;
  return o;
}
{
  const r = await early('early'), want = { out: false, added: true, outWithId: false, addedWithId: true, page: '409 page_older', after: false, names: 0, said: 0 };
  ok(JSON.stringify(r) === JSON.stringify(want), '⑩ taken out (or added) before it has an id of its own: true at once, and still true with its id — the add its start owes finds the press and is no failure, and the late add of a page of an older release is answered with «reload this page»', r);
  const red = await early('early-red', opsWith('try { settleTakenOut(active); }', 'try { void active; }', 'early-names-stay'));
  ok(red.out === false && red.outWithId === true, '⑩ RED (what was done under the early name is not carried to the id): by its start it is in again', red);
}

// ── ⑪ a terminal whose machine opened a new program ─────────────────────────────────────────────────────────────────────
/** the hub's own let-go (src/server/boot-restore.js), cut from its source by its first and last line, over this world's sessions */
const bootSrc = text('src/server/boot-restore.js'), piece = (from, to) => { const i = bootSrc.indexOf(from), j = i < 0 ? -1 : bootSrc.indexOf(to, i); if (j < 0) throw new Error('boot-restore has no ' + from); return bootSrc.slice(i, j + to.length); };
const letGoOver = (active, records) => new Function('activeSessions', 'birthBindOwed', 'begunNotOf', 'spawnOf', 'patchSessionMeta', 'recaptureIds', 'require', 'console',
  `${piece('const LET_GO_KEPT', ';')}\n${piece('const letGoPatchOf = ', '});')}\n${piece('function letGoThreadsOf(', '\n}\n')}\n${piece('function letGoThread(id, s, program) {', '\n}\n')}\nreturn letGoThread;`)(
  active, PURE.birthBindOwed, require('../src/claude-lock-capture.js').begunNotOf, () => ({ threadBaseline: () => null }), (sock, patch) => { records.push({ sock, patch }); return Promise.resolve(true); }, () => { }, () => ({ byLocks: () => false, letGo() { }, ticksLeft() { }, ticksKept: () => null, current: () => ({ nameAgain() { } }) }), { log() { } });
/** the time of it, as the session's record is written (src/server/session-stdout.js) and as the next start of VibeSpace reads it: their own words */
const written = new Function('s', `return ${/\bletGoAt: ([^,\n]+),/.exec(text('src/server/session-stdout.js'))[1]};`), readBack = new Function('meta', `return ${/_letGoAt: ([^\n]*?), \/\//.exec(bootSrc)[1]};`);
const NEW_PROGRAM = { cmd: 'a-stand-in', args: ['resume'] }, NEXT_LEGS = {
  'taken out while its first thread ran': { act: (w) => w.press('POST /api/tasks/:id/unbind', at(w, 'codex:th-a')), when: 'before', next: false },
  'that thread taken out after it was let go': { act: (w) => w.press('POST /api/tasks/:id/unbind', at(w, 'codex:th-a')), when: 'after', next: true },
  'that thread set aside after it was let go': { act: (w) => { w.tg.noteArchived([]); w.tg.noteArchived(['codex:th-a']); }, when: 'after', next: true },
};
async function nextThread(tag, leg, { OPS, TG } = {}) {
  const w = world(tag, { OPS, TG }), records = [], s = w.conv('t1', 'A terminal', { into: [w.gid] }); Object.assign(s, { backend: 'codex', backendSessionId: 'th-a', claudeSessionId: null, sockName: 'cw-t1' }); w.ops.settleBirthGroups(); const formed = w.listed(s, 't1');
  if (leg.when === 'before') { await leg.act(w); for (const m of w.tg.get(w.gid).left) m.at -= 50; }   // by more than a tick of the clock before
  const let1 = letGoOver(w.active, records)('t1', s, NEW_PROGRAM); w.ops.settleBirthGroups(); const between = inOf(w, s, 't1');
  if (leg.when === 'after') { s._letGoAt -= 50; await leg.act(w); }
  // …and VibeSpace starts anew before the new program has an id: a session made from its record
  const kept = JSON.parse(JSON.stringify(records[0].patch)), t = begunHere({ ...s, _letGoThreads: kept.letGoThreads, _letGoAt: readBack(JSON.parse(JSON.stringify({ letGoAt: written(s) }))), _initialGroupIds: [w.gid] }); Object.assign(t, PURE.startBack(t, kept)); w.active.set('t1', t); w.ops.settleBirthGroups();
  t.backendSessionId = 'th-b'; w.ops.settleBirthGroups(); const next = inOf(w, t, 't1'), onList = w.listed(t, 't1'), by = (markOf(w, 'codex:th-b') || {}).by || null, before = inOf(w, { ...t, backendSessionId: 'th-a', _initialGroupIds: [w.gid] }, 't1');
  w.tg.bind(w.gid, 'codex:th-b'); w.ops.settleBirthGroups();
  return { formed: formed && let1 && s.backendSessionId === null && Number.isFinite(kept.letGoAt), between, next, onList, by, addedAgain: inOf(w, t, 't1'), before };
}
{
  const BETWEEN = { before: false, after: true };
  for (const [name, leg] of Object.entries(NEXT_LEGS)) { const r = await nextThread('thread-' + Object.keys(NEXT_LEGS).indexOf(name), leg), want = { formed: true, between: BETWEEN[leg.when], next: leg.next, onList: leg.next, by: leg.next ? null : 'person', addedAgain: true, before: false };
    ok(JSON.stringify(r) === JSON.stringify(want), `⑪ ${name}: what the terminal runs next is ${leg.next ? 'in by its start, also after a restart of VibeSpace: that press was on the thread before' : 'out too, until a person adds it'}; the thread before stays out`, r); }
  const L = NEXT_LEGS, red = await nextThread('thread-red', L['taken out while its first thread ran'], { OPS: opsWith('if (own !== gone) tasks.leftFollows(', 'if (false) tasks.leftFollows(', 'thread-forgets') });
  ok(red.formed && red.between === true && red.by === 'update', '⑪ RED (the mark stays with the thread before): until the new one has an id it is in by the group its terminal was started in, and then a folder or an agent brings it back', red);
  const red2 = await nextThread('thread-red-2', L['that thread taken out after it was let go'], { TG: rulesWith("if (copy && (there || m.by === 'archive' || !(m.at <= copyAt)))", "if (copy && (there || m.by === 'archive'))", 'any-press-follows') });
  ok(red2.formed && red2.next === false, '⑪ RED (every mark follows, whenever it was made): a press on the old conversation takes the new one out', red2);
  // a person puts the terminal back BETWEEN two programs, on its row, before the next one has an id
  const between = async (tag, OPS) => { const w = world(tag, { OPS }), s = w.conv('t2', 'A terminal', { into: [w.gid] }); Object.assign(s, { backend: 'codex', backendSessionId: 'th-a', claudeSessionId: null, sockName: 'cw-t2' }); w.ops.settleBirthGroups(); await w.press('POST /api/tasks/:id/unbind', at(w, 'codex:th-a')); for (const m of w.tg.get(w.gid).left) m.at -= 50;
    letGoOver(w.active, [])('t2', s, NEW_PROGRAM); w.ops.settleBirthGroups(); const o = { out: inOf(w, s, 't2') }; o.code = (await w.press('POST /api/tasks/:id/bind', at(w, 'codex:t2', { webuiId: 't2', press: true }))).code; o.back = inOf(w, s, 't2'); s.backendSessionId = 'th-c'; w.ops.settleBirthGroups(); return { ...o, next: inOf(w, s, 't2'), before: markOf(w, 'codex:th-a') !== null }; };
  const opsSrc = text('src/server/conversation-ops.js'), LOOP = /\n    for \(const early of \[\.\.\.tasks\.earlyKeys\(\)\]\) \{\n[\s\S]*?\n    \}(?=\n)/.exec(opsSrc)[0], FOLLOWED = '\n      LEFT_FOLLOWED.set(s, key);\n    }', late = CUT.load('src/server/conversation-ops.js', anchored(anchored(opsSrc, LOOP, '', 'out of its place'), FOLLOWED, FOLLOWED + LOOP, 'behind the thread before'), 'the-thread-before-first');
  const put = await between('put-back'), putRed = await between('put-back-red', late);
  ok(JSON.stringify(put) === '{"out":false,"code":200,"back":true,"next":true,"before":true}' && putRed.back === true && putRed.next === false, '⑪ a person puts the terminal back between two of its programs: what it runs next is in, the thread before stays out (RED: the marks of the thread before are carried on first, and the press is undone)', { put, putRed });
  const red3 = await nextThread('thread-red-3', L['that thread set aside after it was let go'], { TG: rulesWith("return !!m && (m.by === 'archive' || (Number.isFinite(at) && m.at > at));", 'return false;', 'the-list-alone') });
  ok(red3.formed && red3.onList === false, '⑪ RED (a start that stands by the list alone): the terminal\'s next thread is not written into the group its thread before was set aside from', red3);
}

// ── ⑫ the bound ─────────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const R = require('../src/task-membership.js'), many = (n, by, from) => Array.from({ length: n }, (_, i) => ({ k: `claude:${by}-${i}`, by, at: from + i }));
  const full = R.leftWith(many(R.LEFT_MAX, 'person', 10), ['claude:one-more'], { by: 'person', at: 1e6 }), mixed = R.leftWith([...many(R.LEFT_MAX - 5, 'person', 10), ...many(5, 'agent', 1e5)], ['claude:one-more'], { by: 'person', at: 1e6 }), aside = R.leftWith(many(R.LEFT_ARCHIVED_MAX, 'archive', 10), ['claude:one-more'], { by: 'archive', at: 1e6 });
  ok(full.left.length === R.LEFT_MAX && full.dropped.length === 1 && full.dropped[0].k === 'claude:person-0' && full.left.some((m) => m.k === 'claude:one-more') && mixed.left.length === R.LEFT_MAX && mixed.dropped.length === 1 && mixed.dropped[0].k === 'claude:agent-0' && aside.left.length === R.LEFT_ARCHIVED_MAX && aside.dropped[0].k === 'claude:archive-0',
    `⑫ at most ${R.LEFT_MAX} marks a group, ${R.LEFT_ARCHIVED_MAX} of them of conversations set aside: the weakest goes first, of one strength the oldest, and the newest is always kept`, { full: full.dropped, mixed: mixed.dropped, aside: aside.dropped });
  const E = CUT.load('src/task-membership.js', anchored(text('src/task-membership.js'), 'for (const b of LEFT_BY) { const l = left.filter((m) => m.by === b); drop(', 'for (const b of []) { const l = left.filter((m) => m.by === b); drop(', 'no-bound'), 'no-bound').leftWith(many(R.LEFT_MAX, 'person', 10), ['claude:one-more'], { by: 'person', at: 1e6 });
  ok(E.left.length === R.LEFT_MAX + 1 && E.dropped.length === 0, '⑫ RED (no bound): the list grows with every press', { kept: E.left.length });
  const w = world('bound'), warned = [], cw = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  try { w.tg.unbindKeys(many(R.LEFT_MAX + 3, 'person', 0).map((m) => m.k), { ids: [w.gid], exact: true }); w.tg.unbindKeys(['claude:person-9'], { ids: [w.gid], exact: true }); } finally { console.warn = cw; }
  ok(w.tg.get(w.gid).left.length === R.LEFT_MAX && warned.length === 1 && /\b3 of the conversations taken out of it longest ago\b/.test(warned[0]) && !/claude:/.test(warned[0]), '⑫ the store keeps to it, and says once how many it no longer keeps in mind — a number, no conversation\'s name', { kept: w.tg.get(w.gid).left.length, warned });
}

// ── ⑬ a member by its folder, and the page ──────────────────────────────────────────────────────────────────────────────
const { saysNeeds } = await import('../src/lib/terminal-says-view.js'), { asListed } = await import('../src/lib/team-model.js');   // (the badge counts a terminal that waits by its own word: row B-1c52)
const pageSrc = text('src/lib/sidebar-tasks.js'), { liveForkPending } = require('../src/claude-lock-capture.js');
/** what the hub tells a page of a live conversation that has no id of its own yet: the one word of both its lists (task-groups-wiring earlyIn) */
const earlyOf = (s, id = '', w = null) => TGW.earlyIn(w ? w.tg : { outOfStart: () => false })(s, id);
ok(text('server.js').split(' early: earlyOf(s, id), ').length === 2 && /const \{[^{}]*\bearlyOf\b[^{}]*\} = require\('\.\/src\/server\/task-groups-wiring\.js'\)\.createStore\(/.test(text('server.js')) && /setupSessions\(\{ activeSessions,[^\n]* earlyOf, /.test(text('server.js')), '⑬ both lists of the live conversations, the one every page is sent and the one it reads as it comes up, are handed that one word', {});
/** a live conversation's row on the page */
const liveRow = (s, id, w = null) => ({ sessionKey: idOf(s) ? keyOf(s, id) : `claude:${id}`, sessionId: idOf(s) || id, webuiId: id, cwd: s.cwd, early: earlyOf(s, id, w) });
/** the page's copy of a group, as the hub sends it */
const toldOf = (w) => w.tg.list().find((g) => g.id === w.gid);
/** the page's own functions, cut from its source: the names' own block whole, the others by their brackets */
function pageOf(src, sent = []) {
  const cut = (head) => { const i = src.indexOf(`proto.${head}`), j = i < 0 ? -1 : src.indexOf('{', i + `proto.${head}`.length); let d = 0; for (let k = j; k >= 0 && k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && --d === 0) return `${head.replace(' = ', ': ')} ${src.slice(j, k + 1)}`; } throw new Error('the page has no ' + head); };
  const i = src.indexOf('  const leftSets = new WeakMap()'), j = src.indexOf('  /** B-06de: a group\'s folder rows FOR MEMBERSHIP', i); if (i < 0 || j < 0) throw new Error('the page has no block of names');
  const heads = ['_memberFolderRecs = function(task)', '_getTaskSessionKeys = function(task, allSessions)', '_getSessionTasks = function(sessionOrKey)', '_getSessionTaskGroups = function(s)', '_lostByMachine = function(task, allSessions, withKeys = false)', '_taskBind = function(id, sessionOrKey)', '_taskUnbind = function(id, sessionOrKey)', '_statusKeyOf = function(s)', 'getSessionStatus = function(sessionOrKey)', '_taskAttention = function(task, allSessions, seen = null, drawn = false)'];
  const args = { ...PURE, stripCwdHostLabel: (c) => String(c || '').replace(/^[^:]+: (?=\/)/, ''), sent, saysNeeds, asListed };
  return new Function(...Object.keys(args), `const proto = {};\n${src.slice(i, j)}\n${(/^  const rowOf = .*$/m.exec(src) || ['throw new Error("the page has no rowOf")'])[0]}\nreturn Object.assign(proto, { _folderRec: folderOf, ${heads.map(cut).join(',\n')}, _taskApi: (method, url, body) => { sent.push({ url, body }); }, _getSessionStateKey: (s) => (typeof s === 'string' ? s : s.sessionKey || (s.backend || 'claude') + ':' + (s.backendSessionId || s.claudeSessionId || s.id)), _getLegacySessionId: (s) => (typeof s === 'string' ? '' : s.sessionId || s.backendSessionId || null), _tasks: [] });`)(...Object.values(args));
}
{
  const w = world('folder'), dir = path.join(ROOT, 'folder-row'); fs.mkdirSync(dir, { recursive: true }); w.tg.update(w.gid, { ctx: [{ path: dir, tags: ['discover'] }] });
  const inDir = (id, own) => { const s = w.conv(id, id, own === undefined ? {} : { own }); s.cwd = path.join(dir, id); return s; };
  const gone = inDir('f-gone'), rest = inDir('f-stays'), aside = inDir('f-aside'), first = inDir('sess-first', null);
  for (const [s, id] of [[gone, 'f-gone'], [first, 'sess-first']]) for (let i = 0, p; i < 20 && (p = w.tg.membershipRead({ sessionKey: keyOf(s, id), cwd: s.cwd, hostId: null })); i++) await p;   // the folder is read off the loop
  const formed = [[gone, 'f-gone'], [rest, 'f-stays'], [aside, 'f-aside'], [first, 'sess-first']].map(([s, id]) => inOf(w, s, id));
  await w.press('POST /api/tasks/:id/unbind', at(w, keyOf(gone, 'f-gone'))); await w.press('POST /api/tasks/:id/unbind', at(w, 'claude:sess-first'));
  w.tg.bind(w.gid, keyOf(aside, 'f-aside')); w.tg.noteArchived([]); w.tg.noteArchived([keyOf(aside, 'f-aside')]);
  const rows = [liveRow(gone, 'f-gone'), liveRow(rest, 'f-stays'), liveRow(aside, 'f-aside'), liveRow(first, 'sess-first')];
  const far = { sessionKey: 'claude:c-far', sessionId: 'c-far', host: 'h1', cwd: `h1: ${path.join(dir, 'far')}` };
  const told = w.tg.list().find((g) => g.id === w.gid), store = [inOf(w, gone, 'f-gone'), inOf(w, rest, 'f-stays'), inOf(w, aside, 'f-aside'), inOf(w, first, 'sess-first')];
  const seen = (src, task) => { const p = pageOf(src); p._tasks = [task]; const keys = p._getTaskSessionKeys(task, rows); return { board: rows.map((r) => keys.has(p._memberKey(r))), card: rows.map((r) => p._getSessionTaskGroups(r).length === 1) }; };
  const now = seen(pageSrc, told), want = [false, true, true, false];
  ok(JSON.stringify(formed) === '[true,true,true,true]' && JSON.stringify(store) === JSON.stringify(want), '⑬ a conversation that is in by a folder of the group is taken out too, one without an id yet as well; its neighbour stays, and one set aside is still found by the folder', { formed, store });
  ok(JSON.stringify(now) === JSON.stringify({ board: want, card: want }), '⑬ the page says the same of each, on the board and on the conversation\'s own card', now);
  const bare = seen(anchored(pageSrc, "    if (!Array.isArray(left) || !left.length) return new Map();\n", '    return new Map();\n', 'the page does not read who was taken out'), told);
  ok(bare.board[0] === true && bare.card[0] === true, '⑬ RED (a page that reads its folders alone): the person sees it in the group while every right says out', bare);
  // a team (row B-5418) as the hub sends it: whoever is on its list, and nobody by a folder
  const leads = (src) => { const place = { ...told, led: { lead: null }, sessions: [rows[0].sessionKey], left: [] }, p = pageOf(src); p._tasks = [place]; const keys = p._getTaskSessionKeys(place, rows.slice(0, 3)); return JSON.stringify(rows.slice(0, 3).map((r) => [keys.has(p._memberKey(r)), p._getSessionTaskGroups(r).length === 1])); };
  const mine = leads(pageSrc), byFolder = leads(anchored(pageSrc, 'team: !!(task && task.led), ', '', 'the page does not read the mark of a team'));
  ok(mine === '[[true,true],[false,false],[false,false]]' && byFolder === '[[true,true],[true,true],[true,true]]', '⑬ a team: the page shows whoever is on its list, and nobody by a folder (RED, its mark is not read: everyone in the folder is shown as a member)', { mine, byFolder });
  // the page's other two: one added before it had an id is under its row, not under a name nobody has; and one of another machine that was taken out is no loss of the folder rule
  const p = pageOf(pageSrc), early2 = { ...told, sessions: ['webui:sess-first'], left: [] }; p._tasks = [early2];
  const farAway = (left) => p._lostByMachine({ ...told, left }, [far]).reduce((n, o) => n + o.n, 0);
  ok(JSON.stringify([...p._getTaskSessionKeys(early2, [rows[3]])]) === '["webui:sess-first"]' && p._membersOf(early2, [rows[3]]).get('webui:sess-first').s === rows[3] && p._getSessionTasks(rows[3]).length === 1 && farAway([]) === 1 && farAway(['claude:c-far']) === 0, '⑬ one added before it had an id shows as itself; one on another machine that was taken out is not counted as left behind by the folder', { keys: [...p._getTaskSessionKeys(early2, [rows[3]])], far: [farAway([]), farAway(['claude:c-far'])] });
  // a terminal let go under a release that kept neither a mark nor the time: nothing says who took its thread out, only that the list does not hold it
  const older = (tag, OPS) => { const w = world(tag, { OPS }), s = w.conv('t4', 'A terminal', { into: [w.gid] }); Object.assign(s, { backend: 'codex', backendSessionId: 'th-a', claudeSessionId: null, sockName: 'cw-t4' }); w.ops.settleBirthGroups(); const formed = w.listed(s, 't4'); w.tg.get(w.gid).sessions = []; letGoOver(w.active, [])('t4', s, NEW_PROGRAM); s._letGoAt = null; s.backendSessionId = 'th-d'; w.ops.settleBirthGroups(); return { formed, next: inOf(w, s, 't4'), by: (markOf(w, 'codex:th-d') || {}).by || null, page: pageOf(pageSrc)._membersOf(toldOf(w), [liveRow(s, 't4', w)]).size }; };
  const old1 = older('older'), old2 = older('older-red', opsWith('if (!v.groupIds.includes(g)) { try { D().tasks.leaveStart?.(', 'if (!v.groupIds.includes(g)) { try { void (', 'nobody-says-so'));
  ok(JSON.stringify(old1) === '{"formed":true,"next":false,"by":"update","page":0}' && old2.next === true && old2.page === 0, '⑬ let go under a release that kept no marks, its thread out of the list: what it runs next is out at the hub as on the page (RED: the hub counts it in by its start)', { old1, old2 });
}

// ── ⑭ a backup read back ────────────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world('import'), s = w.conv('m1', 'Started here', { into: [w.gid] }); w.ops.settleBirthGroups(); const key = keyOf(s, 'm1');
  const whole = () => ({ tasks: Object.values(w.tg._state.tasks).map((t) => JSON.parse(JSON.stringify(t))) }), older = whole(), without = whole(); without.tasks.forEach((t) => { t.sessions = []; });
  w.tg.unbind(w.gid, key); const taken = inOf(w, s, 'm1'), quiet = { log: () => { } };
  w.tg.importBundle(JSON.parse(JSON.stringify(without)), quiet); const a = inOf(w, s, 'm1');
  w.tg.importBundle(JSON.parse(JSON.stringify(older)), { ...quiet, bearer: true }); const b = [inOf(w, s, 'm1'), w.listed(s, 'm1')];
  const newer = whole(); w.tg.importBundle(JSON.parse(JSON.stringify(older)), quiet); const c = [inOf(w, s, 'm1'), w.listed(s, 'm1')];
  w.tg.importBundle(newer, quiet); const d = inOf(w, s, 'm1');
  ok(taken === false && a === false && JSON.stringify(b) === '[false,false]' && JSON.stringify(c) === '[true,true]', '⑭ a backup made before the press and read back: one it does not list stays out; one it lists comes back by a person\'s own import, not by an import made with a token', { taken, a, b, c });
  ok(d === false, '⑭ …and a backup made after the press brings the press with it', { counted: d });
  const r = world('import-red', { TG: storeWith('...this._importMembers(raw, this._state.tasks[raw.id], bearer),', 'sessions: Array.isArray(raw.sessions) ? raw.sessions : [],', 'the-bundle-alone') }), q = r.conv('m2', 'Started here', { into: [r.gid] }); r.ops.settleBirthGroups(); r.tg.unbind(r.gid, keyOf(q, 'm2'));
  const theirs = { tasks: Object.values(r.tg._state.tasks).map((t) => { const x = JSON.parse(JSON.stringify(t)); delete x.left; x.sessions = []; return x; }) }; r.tg.importBundle(theirs, quiet);
  ok(inOf(r, q, 'm2') === true, '⑭ RED (an import that takes the members as the backup has them): the conversation is back in the group it was started in', { counted: inOf(r, q, 'm2') });
}

// ── ⑮ a fork that still carries its source's id, pressed on its own row ─────────────────────────────────────────────────
/** what the page sends when a person presses on a row (its own functions), put through the route it names */
async function pressRow(w, verb, row, src = pageSrc) {
  const sent = [], p = pageOf(src, sent); p._tasks = [w.tg.list().find((g) => g.id === w.gid)]; p[verb](w.gid, row);
  const m = /\/api\/tasks\/([^/]+)\/(bind|unbind)$/.exec(sent[0].url); return { ...(await w.press(`POST /api/tasks/:id/${m[2]}`, { params: { id: decodeURIComponent(m[1]) }, body: sent[0].body })), body: sent[0].body };
}
/** the 25 places of ③, each in its own words: how many count it in */
const atPlaces = (w, s, id) => own.filter((h) => w.tg.memberIds(factsBy(h.text, s, id)).includes(w.gid)).length;
async function forks(tag, opts = {}) {
  const w = world(tag, opts), src = w.conv('s1', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups(); const f = w.forkOf(src, 'sess-f1', [w.gid]), f2 = w.forkOf(src, 'sess-f2', [w.gid]); w.ops.settleBirthGroups();
  const o = { formed: inOf(w, src, 's1') === true && inOf(w, f, 'sess-f1') === true && inOf(w, f2, 'sess-f2') === true, code: (await pressRow(w, '_taskUnbind', liveRow(f, 'sess-f1'), opts.page)).code };
  o.source = [w.listed(src, 's1'), inOf(w, src, 's1'), atPlaces(w, src, 's1') === own.length]; o.fork = [inOf(w, f, 'sess-f1'), atPlaces(w, f, 'sess-f1')]; o.other = inOf(w, f2, 'sess-f2');
  const g = toldOf(w), p = pageOf(opts.page || pageSrc), rows = [liveRow(src, 's1'), liveRow(f, 'sess-f1'), liveRow(f2, 'sess-f2')]; p._tasks = [g]; o.page = rows.map((r) => p._getSessionTaskGroups(r).length === 1);
  o.board = [...p._membersOf(g, rows)].map(([name, m]) => `${name} ${m.s ? m.s.webuiId : '-'}`);
  for (const [c, id] of [[f, 'c-f1'], [f2, 'c-f2']]) { c.forkedFrom = [idOf(src)]; c.claudeSessionId = c.backendSessionId = id; } w.ops.settleBirthGroups();
  o.withId = [inOf(w, f, 'sess-f1'), w.listed(f2, 'sess-f2') && inOf(w, f2, 'sess-f2')];
  return o;
}
{
  const want = { formed: true, code: 200, source: [true, true, true], fork: [false, 0], other: true, page: [true, false, true], board: ['claude:c-s1 s1', 'webui:sess-f2 sess-f2'], withId: [false, true] }, r = await forks('forks');
  ok(JSON.stringify(r) === JSON.stringify(want), '⑮ «Remove» on a fork that shows its source\'s id takes the fork out, at the index, the walk and each of ③\'s places, and with the id it gets; its source and another fork stay, and the page draws each row so', r);
  const byName = await forks('forks-red-1', { WIRE: CUT.load('src/server/task-groups-wiring.js', anchored(text('src/server/task-groups-wiring.js'), 'id = live(b.webuiId) ? b.webuiId : bare', 'id = bare', 'the row is not asked'), 'the-name-alone') });
  ok(byName.formed && byName.source[0] === false && byName.source[1] === false, '⑮ RED (a door that goes by the row\'s name alone): the press on the fork took its source out', byName);
  const mute = await forks('forks-red-2', { page: anchored(pageSrc, "/unbind`, { sessionKey, ...rowOf(sessionOrKey) });", "/unbind`, { sessionKey });", 'the page keeps it to itself') });
  ok(mute.formed && mute.source[0] === false, '⑮ RED (a page that does not say which row was pressed): the same', mute);
  const asSource = await forks('forks-red-3', { names: (a, k) => ({ ...TGW.memberNames(a, k), borrowedNameOf: () => null }) });
  ok(asSource.formed && asSource.source[0] === true && asSource.fork[0] === true && asSource.fork[1] === own.length, '⑮ RED (a store that asks a fork by its source\'s name alone): the fork stays counted in at every place', asSource);
  // the other way round: a person took the source out; a tick on its fork's row adds the fork, and the source stays out
  const w = world('fork-added'), src = w.conv('s2', 'Its source', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(src, 's2')); const f = w.forkOf(src, 'sess-f3'), out0 = inOf(w, f, 'sess-f3'), r2 = await pressRow(w, '_taskBind', liveRow(f, 'sess-f3'));
  ok(out0 === false && r2.code === 200 && inOf(w, f, 'sess-f3') === true && inOf(w, src, 's2') === false && (markOf(w, keyOf(src, 's2')) || {}).by === 'person', '⑮ a tick on a fork\'s row adds the fork; its source, whom a person took out, stays out', { out0, code: r2.code, fork: inOf(w, f, 'sess-f3'), source: inOf(w, src, 's2') });
  { const w3 = world('fork-added-red'), s3 = w3.conv('s2', 'Its source', { into: [w3.gid] }); w3.ops.settleBirthGroups(); w3.tg.unbind(w3.gid, keyOf(s3, 's2')); await pressRow(w3, '_taskBind', liveRow(w3.forkOf(s3, 'sess-f3'), 'sess-f3'), anchored(pageSrc, "{ sessionKey, press: true, ...rowOf(sessionOrKey) });", '{ sessionKey, press: true });', 'the tick keeps it to itself'));
    ok(inOf(w3, s3, 's2') === true, '⑮ RED (a tick that does not say which row): the source a person took out is back in', {}); }
  await sourceOut(); await startedHere(); await toldInTime(); await doors(); await ended();
  // …and a fork of a «Group manager» that names nobody names itself
  const itself = async (tag2, opts = {}) => { const m = world(tag2, { ...opts, manager: true }); m.tg.bind(m.gid, keyOf(m.mgr, 'mgr')); const fm = m.forkOf(m.mgr, 'sess-fm', [m.gid]), r3 = await m.as(fm, 'POST /api/agent/group-admin', { body: { unbind: { id: m.gid } } }); return { code: r3.code, manager: m.listed(m.mgr, 'mgr'), fork: inOf(m, fm, 'sess-fm') }; };
  const self = await itself('manager-fork'), selfRed = await itself('manager-fork-red', { AR: CUT.load('src/agent-routes.js', anchored(text('src/agent-routes.js'), 'const sk = String(unbind.sessionKey || memberNameOf(s, id, sessionStatusKey));', 'const sk = String(unbind.sessionKey || key);', 'by the source\'s name'), 'names-its-source').setupAgentRoutes });   // stale-pins: kept — the red control writes the first form back on purpose
  ok(JSON.stringify(self) === '{"code":200,"manager":true,"fork":false}' && selfRed.manager === false, '⑮ a fork of a «Group manager» that takes itself out takes itself out, not the manager (RED: by the name it shows, the manager goes)', { self, selfRed });
}

// (⑮'s own scenes, asked above)
/** a person takes the SOURCE out; its fork, started in the group, waits for its first message */
async function sourceOut() {
  const scene = async (tag, opts = {}) => { const w = world(tag, opts), src = w.conv('s4', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups(); const f = w.forkOf(src, 'sess-f4', [w.gid]), g = w.forkOf(src, 'sess-f5'), formed = inOf(w, f, 'sess-f4') === true && inOf(w, g, 'sess-f5') === true;
    const code = (await pressRow(w, '_taskUnbind', liveRow(src, 's4'), opts.page)).code, task = toldOf(w), p = pageOf(opts.page || pageSrc), rows = [liveRow(src, 's4'), liveRow(f, 'sess-f4'), liveRow(g, 'sess-f5')]; p._tasks = [task];
    return { formed, code, source: inOf(w, src, 's4'), fork: [inOf(w, f, 'sess-f4'), atPlaces(w, f, 'sess-f4') === own.length], byItsPlace: inOf(w, g, 'sess-f5'), page: rows.map((r) => p._getSessionTaskGroups(r).length === 1), board: [...p._getTaskSessionKeys(task, rows)] }; };
  const want = { formed: true, code: 200, source: false, fork: [true, true], byItsPlace: false, page: [false, true, false], board: ['webui:sess-f4'] }, r = await scene('source-out');
  ok(JSON.stringify(r) === JSON.stringify(want), '⑮ «Remove» on the source takes the source out alone: its fork that was started in the group stays in, at the index, the walk, each of ③\'s places and on the page; one that was in by its source\'s place alone goes with that place', r);
  const all2 = "marks: itself ? [own] : [] };", itsSource = 'marks: itself ? [own] : keys };', red = await scene('source-out-red', { TG: rulesWith(all2, itsSource, 'a-fork-is-its-source') });
  ok(red.formed && red.source === false && red.fork[0] === false, '⑮ RED (a fork judged by its source\'s marks): the press on the source took the waiting fork out too', red);
}
/** started in the group, no id yet: the page's row says so */
async function startedHere() {
  const w = world('started-here'), s = w.conv('sess-h1', 'Started here a moment ago', { into: [w.gid], own: null }), row = liveRow(s, 'sess-h1'), see = (src = pageSrc) => { const p = pageOf(src), g = toldOf(w); p._tasks = [g]; return { board: [...p._getTaskSessionKeys(g, [row])], card: p._getSessionTaskGroups(row).length === 1, ticked: p._getSessionTasks(row).length === 1 }; };
  const hub = inOf(w, s, 'sess-h1'), page = see(), red = see(anchored(pageSrc, 'started: started.length ? new Set(started) : null };', 'started: null };', 'the page is not told')), code = (await pressRow(w, '_taskUnbind', row)).code, after = [inOf(w, s, 'sess-h1'), see()];
  ok(hub === true && JSON.stringify(page) === '{"board":["webui:sess-h1"],"card":true,"ticked":true}' && code === 200 && JSON.stringify(after) === '[false,{"board":[],"card":false,"ticked":false}]' && !red.card && red.board.length === 0,
    '⑮ one that was started in the group and has no id yet stands under it on the board, ticked on its card, as every reader of the hub counts it; «Remove» takes it out of both (RED: a page that is not told where it was started draws it outside)', { hub, page, code, after, red });
}
/** what a mark says that a page is not told of; and the moment the id lands */
async function toldInTime() {
  const w = world('told'), s = w.conv('t5', 'A terminal', { into: [] }); Object.assign(s, { backend: 'codex', backendSessionId: 'th-a', claudeSessionId: null, sockName: 'cw-t5', _initialGroupId: w.gid, _initialGroupIds: [w.gid] }); w.tg.leaveStart(w.gid, 'codex:th-a'); for (const m of w.tg.get(w.gid).left) m.at -= 50;
  letGoOver(w.active, [])('t5', s, NEW_PROGRAM); w.ops.settleBirthGroups(); const hub = inOf(w, s, 't5'), size = (row) => pageOf(pageSrc)._membersOf(toldOf(w), [row]).size, page = size(liveRow(s, 't5', w)), red = size(liveRow(s, 't5'));
  ok(hub === false && page === 0 && red === 1 && (markOf(w, 'webui:t5') || {}).by === 'update', '⑮ a terminal out of its start by the update\'s own mark, its next program without an id yet: out at the hub and out on the page (RED: a page told of every start draws it in)', { hub, page, red });
  const saw = [], v = world('landing', { landed: (tg) => saw.push(tg.get(v.gid).sessions.join()) }), n = v.conv('sess-n1', 'Started here', { into: [v.gid], own: null }); v.ops.settleBirthGroups(); const before = saw.length; n.claudeSessionId = n.backendSessionId = 'c-n1'; v.ops.settleBirthGroups(); v.ops.settleBirthGroups();
  const srv = text('server.js'), a = srv.indexOf('function broadcastActiveSessions()'), order = [srv.indexOf('convOps.settleBirthGroups()', a), srv.indexOf("type: 'active-sessions'", a)];
  ok(before === 0 && saw.join('|') === 'claude:c-n1' && a > 0 && order[0] > a && order[1] > order[0] && text('src/server/task-groups-wiring.js').includes('membersLanded: () => taskFanout.flush()'), '⑮ the list that holds a landed id is sent at once, before the session list that names the conversation by it: no moment in which the page draws it outside; a pass that lands nobody sends nothing', { before, saw, order });
}
/** the page's other doors to a row: a window's menu, Properties, the group's window */
async function doors() {
  const w = world('doors'), src = w.conv('s6', 'The source', { into: [w.gid] }), f = w.forkOf(src, 'sess-f6', [w.gid]), rows = [liveRow(src, 's6'), liveRow(f, 'sess-f6')], sidebar = { _allSessions: rows, _getSessionStateKey: (s) => (typeof s === 'string' ? s : s.sessionKey) };
  const bar = text('src/lib/taskbar.js'), menuOf = (t) => new Function('landedAway', `${/export (function sessionForWin\(app, win\) \{[\s\S]*?\n\})/.exec(t)[1]}\nreturn sessionForWin;`)((win) => !!win._forkLanded), winOf = (id) => ({ type: 'chat', _openSpec: { serverId: id, backendSessionId: idOf(src) } });
  const menu = (t) => ['s6', 'sess-f6'].map((id) => (menuOf(t)({ sidebar }, winOf(id)) || {}).webuiId), byId = anchored(bar, '  return (spec.serverId && !landedAway(win) && all.find((s) => s.webuiId === spec.serverId))', '  return (spec.backendSessionId && all.find((s) => s.sessionId === spec.backendSessionId))', 'by the id first');
  const props = text('src/lib/session-props.js'), i = props.indexOf('  const named = typeof sessionRef'), j = props.indexOf('  const s0 = findSession();', i), bar2 = { ...sidebar, _allSessions: rows };
  /** the window's own question «which row is mine», over the list as it is at each ask */
  const open = (t, ref) => new Function('sessionRef', 'sidebar', 'liveIdOf', `${t.slice(i, t.indexOf('  const s0 = findSession();', i))}\nfindSession(); const moved = []; keyMoved = () => moved.push(refKey);\nreturn { row: () => { const x = findSession(); return x ? x.webuiId || x.name : null; }, key: () => refKey, moved };`)(ref, bar2, PURE.liveIdOf);
  const byKey = anchored(props, 'early = !!row && (named || !!sessionRef.early)', 'early = false', 'by the key');
  /** a window on each of the two rows; then the fork ends without a message, or gets its id and ends later; and the window a saved layout opens again */
  const life = (t) => { bar2._allSessions = rows; const w1 = rows.map((r) => open(t, r)), saved = open(t, w1[1].key()), o = { opened: w1.map((x) => x.row()), keys: w1.map((x) => x.key()), saved: saved.row() };
    bar2._allSessions = [rows[0]]; o.ended = w1[1].row(); o.savedEnded = open(t, 'webui:sess-f6').row(); bar2._allSessions = rows; const f2 = open(t, rows[1]);
    bar2._allSessions = [rows[0], { sessionKey: 'claude:c-f6', webuiId: 'sess-f6' }]; o.itsId = [f2.row(), f2.key(), f2.moved.join()]; bar2._allSessions = [rows[0], { sessionKey: 'claude:c-f6', webuiId: null, name: 'the fork, stopped' }]; o.stopped = f2.row();
    const ended = { sessionKey: 'claude:c-s6', webuiId: null, name: 'the source, stopped' }; bar2._allSessions = [rows[1], ended]; o.source = open(t, ended).row(); bar2._allSessions = [rows[1]]; o.sourceGone = open(t, 'claude:c-s6').row(); return o; };
  ok(j > i && JSON.stringify(menu(bar)) === '["s6","sess-f6"]' && JSON.stringify(menu(byId)) === '["s6","s6"]', '⑮ the menu of a fork\'s window is the fork\'s, its source\'s the source\'s (RED: a menu that looks for the id first acts on the source from the fork\'s window)', { now: menu(bar), red: menu(byId) });
  const now = life(props), red = life(byKey), want = { opened: ['s6', 'sess-f6'], keys: ['claude:c-s6', 'webui:sess-f6'], saved: 'sess-f6', ended: null, savedEnded: null, itsId: ['sess-f6', 'claude:c-f6', 'claude:c-f6'], stopped: 'the fork, stopped', source: 'the source, stopped', sourceGone: null }, itsFork = life(anchored(props, 'all.find((x) => !x.early?.fork && keyOf(x) === refKey)', 'all.find((x) => keyOf(x) === refKey)', 'whoever shows the key'));
  ok(JSON.stringify(now) === JSON.stringify(want) && red.ended === 's6' && red.keys[1] === 'claude:c-s6', '⑮ Properties on a fork is the fork\'s for its whole life: a window each; ended before its first message it is known no more, with an id of its own the window goes by that one, saved too (RED: by the key it shows, the window turns into its source\'s and the next tick is the source\'s)', { now, red });
  ok(itsFork.source === 'sess-f6' && itsFork.sourceGone === 'sess-f6', '⑮ …and on a stopped source, its fork waiting, the window is the source\'s, never the fork\'s; a source that is in no list any more is not known (RED: whoever shows the key first)', { now: [now.source, now.sourceGone], red: [itsFork.source, itsFork.sourceGone] });
  ok(/openSpec = \{ action: 'openSessionProps', sessionKey: refKey,/.test(props) && /keyMoved = \(\) => \{ winInfo\._sessionPropsKey = openSpec\.sessionKey = refKey;/.test(props), '⑮ …and the saved window names it as the window does', {});
  // the source stopped, the fork waits: the page's own merge of the hub's list with the live sessions
  const sb = text('src/lib/sidebar.js'), END = '\n    this._allSessions = unified;\n  }\n', mergeOf = (t) => { const a = t.indexOf('  _merge() {'); return new Function('getSessionKey', 'liveSessionFacts', 'accountBound', 'isSignInRow', 'namedRow', 'rowTitle', `return new (class {\n${t.slice(a, t.indexOf(END, a) + END.length)}\n})();`)((s) => `${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`, (s) => ({ early: (s && s.early) || null }), () => false, () => false, require('../src/session-name.js').namedRow, require('../src/session-name.js').rowTitle); };
  const merged = (t, alive) => { const m = mergeOf(t), of = (s, id) => ({ id, backend: 'claude', backendSessionId: idOf(s), claudeSessionId: idOf(s), sessionKey: keyOf(s, id), name: s.name, cwd: s.cwd, early: earlyOf(s, id) }); m._systemSessions = [{ backend: 'claude', sessionId: idOf(src), backendSessionId: idOf(src), sessionKey: keyOf(src, 's6'), name: 'its own title', status: 'stopped', cwd: src.cwd, realCwd: '/its/real/folder' }]; m._webuiSessions = [of(f, 'sess-f6'), ...(alive ? [of(src, 's6')] : [])]; m._merge();
    const g = { ...toldOf(w), sessions: [keyOf(src, 's6')], left: ['webui:sess-f6'] }, p = pageOf(pageSrc); p._tasks = [g]; return { rows: m._allSessions.map((s) => `${s.webuiId || '-'} ${s.name} ${s.realCwd || '-'}`), byItsId: (m._allSessions.find((s) => s.sessionId === idOf(src)) || {}).name, members: [...p._membersOf(g, m._allSessions)].map(([k, x]) => `${k} ${x.s ? x.s.name : '-'}`) }; };
  const laidOver = anchored(sb, 'if (ws.early?.fork) continue;', '', 'laid over its source'), two = [merged(sb, false), merged(sb, true)], twoRed = merged(laidOver, false), ahead = merged(anchored(sb, 'unified.splice(beside + 1, 0, {', 'unified.splice(0, 0, {', 'the fork first'), false);
  ok(JSON.stringify(two) === JSON.stringify([{ rows: ['- its own title /its/real/folder', 'sess-f6 A fork of The source /its/real/folder'], byItsId: 'its own title', members: ['claude:c-s6 its own title'] }, { rows: ['s6 its own title /its/real/folder', 'sess-f6 A fork of The source /its/real/folder'], byItsId: 'its own title', members: ['claude:c-s6 its own title'] }]) && twoRed.rows.length === 1 && twoRed.members.join() === 'claude:c-s6 -' && ahead.byItsId === 'A fork of The source',
    '⑮ a source and its waiting fork are two rows, the source stopped or not: the fork taken out of the group, the source is drawn in it ; whoever looks up the id they share meets the source (RED: laid over its source\'s row, the fork hides the source from the board; put before it, the id is the fork\'s)', { two, twoRed, ahead });
  await dropped(); badge(); windowFollows(); await windowHeld(); await byTheIdTheyShare();
}
/** two rows show one id, a source's and its waiting fork's: who asks by the id means the source, who presses a row means that row */
async function byTheIdTheyShare() {
  const w = world('shared-id'), src = w.conv('sr', 'The source'), f = w.forkOf(src, 'sess-fr'), S = { ...liveRow(src, 'sr'), backendSessionId: idOf(src), name: 'The source' }, F = { ...liveRow(f, 'sess-fr'), backendSessionId: idOf(src), name: 'Its fork' }, stopped = { ...S, webuiId: null, early: null }, life = text('src/lib/session-lifecycle.js');
  // Resume on the stopped source: the page's own look for a live window of it, then the hub's door
  const mine = (t, rows) => (new Function('sidebar', 'targetBackendId', 'backend', `return ${/const match = (\(sidebar\._allSessions \|\| \[\]\)\.find\(s => .*?\));/.exec(t)[1]};`)({ _allSessions: rows }, idOf(src), 'claude') || {}).webuiId || null;
  const forkToo = anchored(life, 's.webuiId && !s.early?.fork);', 's.webuiId);', 'its fork too');
  ok(mine(life, [stopped, F]) === null && mine(life, [S, F]) === 'sr' && mine(forkToo, [stopped, F]) === 'sess-fr', '⑮ Resume on a stopped source whose fork waits looks for the source\'s own window (RED: it goes to the fork\'s)', { now: mine(life, [stopped, F]), red: mine(forkToo, [stopped, F]) });
  const door = async (WC, live) => { const sent = []; try { await WC.createWsCreateHandler({ ctx: { activeSessions: new Map(live), adapterRegistry: { get: () => ({}) } }, noConvoRef: { map: new Map() }, crashLoopRef: { map: new Map() } })({ send: (x) => sent.push(JSON.parse(x)) }, { backend: 'claude', resume: true, resumeId: idOf(src), reqId: 'r1' }, new Map()); } catch { /* a create past the door needs more than this scene has */ } const m = sent[0] || {}; return `${m.code || null} ${m.existingId || (m.i18n && m.i18n.params && m.i18n.params.name) || null}`; };
  const WC = require('../src/ws-create.js'), roads = async (C) => [await door(C, [['sess-fr', f]]), await door(C, [['sess-fr', f], ['sr', src]]), await door(C, [['sr', src], ['sess-fr', f]])];
  const now = await roads(WC), red = await roads(CUT.load('src/ws-create.js', anchored(text('src/ws-create.js'), 'if (liveForkPending(es)) { waits = waits || es; continue; }', '', 'whoever shows the id'), 'a-fork-is-its-source'));
  ok(JSON.stringify(now) === '["resume-fork-waits A fork of The source","resume-already-live sr","resume-already-live sr"]' && red[0] === 'resume-already-live sess-fr' && red[1] === 'resume-already-live sess-fr', '⑮ …and the hub never hands the fork back as the source: refused by name while the fork waits, and a source that runs is handed back itself, whichever came first (RED: the fork is opened in the source\'s name, and a reply meant for the source goes to it)', { now, red });
  // THE QUESTION ASKED FIRST: a resume of the source the hub would refuse closes no window and ends no session, whichever door asks. Each door's own words, over one page
  const cutOf = (t, head, end = '\n  },\n') => { const i = t.indexOf(head); return `${t.slice(i, t.indexOf(end, i))}\n  }`; }, chat = text('src/lib/chat-view.js'), agents = text('src/lib/manage-agents.js'), ASK = "if (!under.length || !under.every((s) => s.early?.fork)) return (terminals && this._terminalHolds?.({ backend, id, hostId, except, quiet, ask, mode, name, cwd, go, no })) || '';", unasked = anchored(life, ASK, "return '';", 'never asked');
  const pageWith = (rows, lifeSrc, wins = [['w-f', 'sess-fr']]) => { const o = { closed: [], ended: [], made: [], said: [], code: null }, sidebar = { _allSessions: rows, getCustomName: () => null, getSessionConfig: () => ({}), _getSessionTasks: () => [] }, spec = { backend: 'claude', backendSessionId: idOf(src) };
    const free = { t: (s, p2) => String(s).replace(/\{(\w+)\}/g, (_, k) => (p2 || {})[k]), showToast: (s) => { o.said.push(s); }, setTimeout: () => 0, window: {}, unknownRowOf: () => null, onlyReadIn: () => false, wayBackOn: () => null, unattendedOpen: () => false, accountBound: () => false, resumeAccountOf: () => null, holdsRestart: () => false, wasGiven: require('../src/session-name.js').wasGiven, ...require('../src/saved-mode.js') }, bind = (body) => new Function(...Object.keys(free), `return ({\n${body}\n});`)(...Object.values(free));
    const page = { sidebar, ws: { onGlobal() { }, offGlobal() { } }, wm: { activeWindowId: null, windows: new Map(wins.map(([w2]) => [w2, { id: w2, _openSpec: spec }])) }, sessions: new Map(wins.map(([w2, id]) => [w2, { sessionId: id }])), settings: { get: () => null }, desktopManager: null, _openStartNow: () => 0, _closeSidebarOnMobile() { }, _pendingResumeWin: () => null, _markResume() { }, _snapshotWinBounds: () => null,
      _focusExistingSession: (id) => { o.shown = id; }, _reopenWin: (w2) => { o.closed.push(w2); return { id: w2, desk: null, place: null }; }, _closeSecondView: (w2) => { o.closed.push(w2); }, killSession: (id) => { o.ended.push(id); }, createSession: (c) => { o.made.push(c.resumeId); return {}; },
      ...bind([/  (_isWaitingFork\(webuiId\) \{.*\}),\n/.exec(lifeSrc)[1], cutOf(lifeSrc, '  _forkHolds({'), cutOf(lifeSrc, '  _wordsUnsent(serverId, words) {'), cutOf(lifeSrc, '  resumeSession(sessionId, cwd, sessionName, {'), cutOf(lifeSrc, '  restartConversationInPlace(sessLike = {}) {')].join(',\n')) };
    return { o, page, bind }; };
  const press = (rows, act, lifeSrc = life, wins) => { const x = pageWith(rows, lifeSrc, wins); try { act(x.page, x); } catch (e) { x.o.threw = e.message; } return x.o; }, WAITS = '“Its fork” was forked from this conversation and still waits', first = (o) => String(o.said[0] || '').slice(0, WAITS.length), quietOf = (o) => !o.closed.length && !o.ended.length && !o.made.length;
  const resume = (page, x) => { page.resumeSession(idOf(src), '/w', 'The source', { backend: 'claude', backendSessionId: idOf(src), onCreateResult: (_ok, m) => { x.o.code = m && m.code; } }); };
  const r0 = press([stopped, F], resume), r1 = press([stopped, F], resume, unasked), r2 = press([stopped], resume, life, [['w-s', 'gone']]), OWNWIN = ' && !this._isWaitingFork?.(term?.sessionId)', r3 = press([stopped, F], resume, anchored(unasked, OWNWIN, '', 'whoever names the id'));
  ok(quietOf(r0) && first(r0) === WAITS && r0.code === 'resume-fork-waits' && r1.closed.length === 0 && r1.made.join() === idOf(src) && r2.closed.join() === 'w-s' && r2.made.join() === idOf(src) && r3.closed.join() === 'w-f',
    '⑮ Resume on a stopped source whose fork waits: said, and nothing asked of the hub nor closed; with no fork its old window is re-opened as before (RED: never asked, the hub is asked for what it refuses; and with the window judged by the id it names, the running fork\'s own window is closed for it)', { now: r0, unasked: r1, plain: r2, byId: r3 });
  const restart = (row) => (page) => { page.restartConversationInPlace(row); }, onFork = press([S, F], restart(F)), onSource = press([S, F], restart(S)), alone = press([S], restart(S)), forkRed = press([S, F], restart(F), anchored(life, 'if (!cid || live.early?.fork) {', 'if (!cid) {', 'the fork restarted')), sourceRed = press([S, F], restart(S), unasked), byIdRed = press([S, F], restart(F), anchored(unasked, '(sessLike.webuiId && all.find((x) => x.webuiId === sessLike.webuiId))', 'null', 'by the id'));
  ok(quietOf(onFork) && /^Nothing to restart/.test(onFork.said[0]) && quietOf(onSource) && first(onSource) === WAITS && alone.ended.join() === 'sr' && forkRed.ended.join() === 'sess-fr' && sourceRed.ended.join() === 'sr' && byIdRed.ended.join() === 'sr',
    '⑮ Restart ends neither a waiting fork (it has nothing of its own to start again) nor a source whose fork waits, and says why; with no fork it ends the session as before (RED: the fork is ended and its source started; the source is ended and not started again; looked up by the id, a press on the fork ends its source)', { onFork, onSource, alone, forkRed: forkRed.ended, sourceRed: sourceRed.ended, byIdRed: byIdRed.ended });
  const perm = (chatSrc, id) => (page, x) => { const view = { sessionId: id, app: page, winInfo: null, _getSessionIds: () => ({ backend: 'claude', backendSessionId: idOf(src), cwd: '/w' }), _persistSessionConfig: () => { x.o.saved = true; }, ...x.bind(cutOf(chatSrc, '  _restartWithPermission(mode) {', '\n  }\n')) }; view._restartWithPermission('plan'); };
  const p0 = press([S, F], perm(chat, 'sess-fr')), p1 = press([S, F], perm(chat, 'sr')), p2 = press([S], perm(chat, 'sr')), p3 = press([S, F], perm(anchored(chat, ' || this.app._isWaitingFork?.(this.sessionId)', '', 'its source\'s id'), 'sess-fr')), p4 = press([S, F], perm(chat, 'sr'), unasked);
  ok([p0, p1].every((o) => quietOf(o) && !o.saved && o.said.length === 1) && first(p1) === WAITS && p2.ended.join() === 'sr' && p2.saved === true && p3.ended.join() === 'sess-fr' && p4.ended.join() === 'sr', '⑮ …nor does a change of permission, on either of the two: nothing is ended and nothing kept (RED: as with Restart)', { p0, p1, p2, p3: p3.ended, p4: p4.ended });
  const pool = (src2, id) => (page, x) => { Object.assign(page, x.bind(cutOf(src2, '  _poolColdRestart(sess, poolId) {'))); page._poolColdRestart({ backend: 'claude', backendSessionId: idOf(src), serverId: id, cwd: '/w' }, 'pool-1'); };
  const c0 = press([S, F], pool(agents, 'sess-fr')), c1 = press([S, F], pool(agents, 'sr')), c2 = press([S], pool(agents, 'sr')), c3 = press([S, F], pool(anchored(agents, 'live?.early?.fork || ', '', 'the fork restarted'), 'sess-fr')), c4 = press([S, F], pool(agents, 'sr'), unasked);
  ok(quietOf(c0) && quietOf(c1) && first(c1) === WAITS && c2.ended.join() === 'sr' && c3.ended.join() === 'sess-fr' && c4.ended.join() === 'sr', '⑮ …nor does a pool that asks a page for a restart (RED: as with Restart)', { c0, c1, c2, c3: c3.ended, c4: c4.ended });
  const bill = (lifeSrc, row) => (page, x) => { const i = lifeSrc.indexOf('    const doSwitch = async (acctVal, label) => {\n'), j = lifeSrc.indexOf('      // B-4373 slice 1a (主开发 r10992 Q4): an ACCOUNT-BOUND', i); x.o.goes = false; x.bind(`run(live, backendSessionId, backend, hostOfSwitch, win, goes) {\n${lifeSrc.slice(i, j)}      goes();\n    };\n    doSwitch();\n  }`).run.call(page, row, idOf(src), 'claude', null, null, () => { x.o.goes = true; }); };
  const b0 = press([S, F], bill(life, F)), b1 = press([S, F], bill(life, S)), b2 = press([S], bill(life, S)), b3 = press([S, F], bill(anchored(life, '!backendSessionId || live?.early)', '!backendSessionId)', 'the fork switched'), F)), b4 = press([S, F], bill(unasked, S), unasked);
  ok(!b0.goes && b0.said.length === 1 && !b1.goes && first(b1) === WAITS && b2.goes && b3.goes && b4.goes, '⑮ …nor does another account picked for either of the two (RED: it goes on to end the one and start the source)', { b0, b1, b2, b3, b4 });
  // …and once the person has answered: a fork made while the question stood open
  const answered = async (lifeSrc) => { const rows = [S], x = pageWith(rows, lifeSrc), i = lifeSrc.indexOf('    const doSwitch = async (acctVal, label) => {\n'); x.page._persistAccountOnCreate = () => null;
    await x.bind(`run(live, backendSessionId, backend, hostOfSwitch, spec, win, showConfirmDialog) {\n${lifeSrc.slice(i, lifeSrc.indexOf('\n    };\n', i))}\n    };\n    return doSwitch('acct-2', 'Two');\n  }`).run.call(x.page, S, idOf(src), 'claude', null, {}, null, async () => { rows.push(F); return true; }); return x.o; };
  const a0 = await answered(life), a1 = await answered(anchored(life, 'if (!ok || held()) return;', 'if (!ok) return;', 'asked once')), MOVE = 'if (!go || held()) return;';
  ok(quietOf(a0) && first(a0) === WAITS && a1.ended.join() === 'sr' && life.split(MOVE).length === 2, '⑮ …nor for a fork made while its question stood open: asked again at the answer, as the move to another account\'s store does (RED: asked once, the source is ended)', { a0, red: a1.ended });
  // the sign-in's «send my message again»: it ends the program that waits signed out, and takes the message
  const resend = (chatSrc, id, live = true) => (page, x) => { const view = { sessionId: id, app: page, ws: page.ws, _signinLive: live, _waitingText: 'hello', winInfo: null, _getSessionIds: () => ({ backend: 'claude', backendSessionId: idOf(src), cwd: '/w' }), ...x.bind(['  _resendHeld() {', '  _afterLiveCli(then) {', '  _resendWaiting(at) {'].map((h) => cutOf(chatSrc, h, '\n  }\n')).join(',\n')) }; view._resendWaiting(0); x.o.text = view._waitingText; };
  const unheld = anchored(chat, '    if (this._resendHeld()) return;\n', '', 'the resend unasked'), s0 = [press([S, F], resend(chat, 'sr')), press([S, F], resend(chat, 'sess-fr')), press([stopped, F], resend(chat, 'gone', false))], s1 = press([S], resend(chat, 'sr')), s2 = [press([S, F], resend(unheld, 'sr')), press([S, F], resend(unheld, 'sess-fr')), press([stopped, F], resend(unheld, 'gone', false))];
  ok(s0.every((o) => quietOf(o) && o.text === 'hello' && o.said.length === 1) && s1.ended.join() === 'sr' && s2[0].ended.join() === 'sr' && s2[1].ended.join() === 'sess-fr' && !s2[2].threw && s2[2].text === '' && s2[2].said.some((w) => w === 'Your message was not sent:\nhello'), '⑮ …nor the message sent again after a sign-in: while a fork waits nothing is ended, and the message stays (RED: the program is ended for a start the hub refuses; the window holds the message no more, and only a notice has its words)', { s0, s1, s2 });
  const RP = await import('../src/lib/resume-pacer.js'), one = await RP.resumeAndWait({ resumeSession: () => ({ row: null, desk: null, forkHolds: 'why' }), _pendingResumeWin: () => null }, { sessionId: idOf(src), cwd: '/w', name: 'The source', opts: {} });
  ok(one.how === 'refused' && one.msg.error === 'why', '⑮ …and «Resume all» counts it among those not resumed, with the reason', one);
  // the lists that go by the id: the one that runs is shown; the stopped source is not taken for running, nor its fork for archived
  const side = text('src/lib/sidebar.js'), wb = text('src/lib/sidebar-workbench.js'), stateSrc = text('src/lib/sidebar-state.js'), method = (src2, head, end, self, ...args) => { const i = src2.indexOf(head), name = /(\w+)\(/.exec(head)[1]; return new Function('document', 'RECENT_MS', 'HISTORY_PAGE', `return ({\n${src2.slice(i, src2.indexOf(end, i))}${end.replace(/,?\n$/, '')}\n});`)({ getElementById: () => null }, 1, 1)[name].apply(self, args); };
  const located = (src2, rows, id) => method(src2, '  _locateFacts(sessionId) {', '\n  }\n', { _allSessions: rows, _listRowFacts: (s) => s.webuiId, _listFilterCtx: () => null }, id);
  const farRows = (src2, rows) => { const p = { _allSessions: rows.map((s) => ({ ...s, status: s.webuiId ? 'live' : 'stopped' })) }, i = src2.indexOf('      const liveIds = new Set();\n      for (const x of this._allSessions || []) {'), j = src2.indexOf('      let list = liveIds.size ?', i); return new Function('sessions', `${src2.slice(i, j)}return liveIds.size;`).call(p, []); };
  const archived = (src2, row) => { const p = {}; new Function('proto', /  proto\.isArchived = function\(sessionOrKey\) \{[\s\S]*?\n  \};/.exec(src2)[0])(p); p._archivedIds = 1; p._stateSetHas = () => true; p._isFolderArchived = () => false; return p.isArchived(row); };
  const l0 = [farRows(wb, [stopped, F]), farRows(wb, [S, F]), archived(stateSrc, F), archived(stateSrc, S)], l1 = [farRows(anchored(wb, "x.status !== 'live' || x.early?.fork", "x.status !== 'live'", 'whoever shows the id'), [stopped, F]), archived(anchored(stateSrc, '!sessionOrKey?.early?.fork && ', '', 'by the key'), F)];
  ok(JSON.stringify(l0) === '[0,1,false,true]' && JSON.stringify(l1) === '[1,true]' && (wb + text('src/lib/session-palette.js')).split(/if \((?:s|x)\.status === 'live' && !(?:s|x)\.early\?\.fork\) \{ const id/).length === 3,
    '⑮ the id a fork shows does not hide another machine\'s stopped conversation; the source archived, its waiting fork stays on the board (RED: hidden; hidden with it)', { l0, l1 });
  // Locate: the pressed card's own row, by the name its command hands
  const NAMED = '(x.early?.fork ? `webui:${x.webuiId}` : x.sessionId) === sessionId', asks = (c) => new Function('c', `return ${/locateSessionInSidebar\((.*)\) \}\);/.exec(text('src/lib/session-card.js'))[1]};`)({ s: c }), cardOf = (s) => { const c = {}; new Function('card', 's', /  card\._sessionId = s\.sessionId;.*\n  card\._forkName = .*\n/.exec(text('src/lib/session-card.js'))[0])(c, s); return c; };
  const drawn = (id) => [F, stopped].map(cardOf).findIndex(new Function('backendSessionId', `return (x) => ${/\.find\(\(x\) => (\(x\._forkName \|\| x\._sessionId\) === backendSessionId)\);/.exec(life)[1]};`)(id)), found = [stopped, F].map((c) => [located(side, [stopped, F], asks(c)), drawn(asks(c))]), byShown = anchored(side, NAMED, 'x.sessionId === sessionId', 'by the shown id');
  ok(JSON.stringify(found) === '[[null,1],["sess-fr",0]]' && located(byShown, [stopped, F], asks(F)).present === false && wb.split(NAMED).length === 2, '⑮ Locate finds the card it was pressed on, the stopped source\'s and its fork\'s (RED: looked for by the shown id, the fork is in no list)', { found, asks: [stopped, F].map(asks) });
  // …and the window in front marks its own card
  const appSrc = text('src/lib/app.js'), FOCUS = 'match.early?.fork ? `webui:${match.webuiId}` : match.sessionId', focused = (t, id) => { const at = []; new Function(`return ({\n${cutOf(t, '  _notifySidebarFocus() {', '\n  }\n')}\n});`)()._notifySidebarFocus.call({ wm: { activeWindowId: 'w-1', windows: new Map() }, sessions: new Map([['w-1', { sessionId: id }]]), sidebar: { _allSessions: [S, F], highlightSession: (x) => at.push(x) } }); return drawn(at[0]); };
  const front = [focused(appSrc, 'sess-fr'), focused(appSrc, 'sr'), focused(anchored(appSrc, FOCUS, 'match.sessionId', 'by the shown id'), 'sess-fr')];
  ok(front.join() === '0,1,1' && text('src/lib/sidebar.js').includes('if ((card._forkName || card._sessionId) === sessionId) {'), '⑮ …and the window in front marks its own card in the list (RED: by the shown id, the source\'s)', { front });
  // a saved window: the fork's is the fork's, and never another's
  const DR = require('../src/lib/desktop-record.js'), row = (id) => ({ winId: 'w-1', type: 'chat', backend: 'claude', backendSessionId: idOf(src), openSpec: { action: 'attachSession', serverId: id, backend: 'claude', backendSessionId: idOf(src) } }), hub = (s, id) => ({ id, backend: 'claude', backendSessionId: idOf(s), early: earlyOf(s, id) });
  // the rows are the REAL route's: a page reads GET /api/active as it puts its windows back (主开发 r16098 (2): the route said nothing of a waiting fork, and these rows were made by hand)
  const ACTIVE = 'src/routes/sessions.js', activeRows = (RS, headers = {}) => { RS.setup({ activeSessions: new Map([['sr', src], ['sess-fr', { ...f, _initialGroupIds: [w.gid] }]]), webuiPids: new Set(), refreshWebuiPids() { }, createSessionMessages: () => [], BUFFERS_DIR: '/nonexistent', PERMISSION_MODES: [], hosts: null, serverSetting: () => null, stoppedSessions: async () => [], earlyOf: TGW.earlyIn(w.tg) }); let body = null;
    RS.router.stack.find((l) => l.route && l.route.path === '/api/active' && l.route.methods.get).route.stack[0].handle({ query: {}, headers }, { json: (o) => { body = o; } }); return JSON.parse(JSON.stringify(body.sessions)); };
  const both = activeRows(require('../' + ACTIVE)), silent = activeRows(CUT.load(ACTIVE, anchored(text(ACTIVE), "        early: typeof ctx.earlyOf === 'function' ? ctx.earlyOf(s, id, { page }) : undefined,", '', 'the route says nothing'), 'active-says-nothing')), byKey = activeRows(require('../' + ACTIVE), { authorization: 'Bearer vsst_x' });
  ok(both.map((r) => `${r.id} ${r.backendSessionId}`).join() === `sr ${idOf(src)},sess-fr ${idOf(src)}` && !both[0].early && JSON.stringify(both[1].early) === JSON.stringify({ fork: true, started: [w.gid] }) && JSON.stringify(byKey[1].early) === '{"fork":true}' && silent.every((r) => !r.early),
    '⑮ the list a page reads as it puts its windows back says which one is a waiting fork, and the groups it was started in; an agent\'s token is told that it waits, and nothing of the groups', { both: both.map((r) => r.early), byKey: byKey.map((r) => r.early) });
  const saved = (D, l = both) => [D.liveSessionOf(row('sess-fr'), l), D.liveSessionOf(row('sr'), [l[1]]), D.liveSessionOf(row('sr'), [l[1], l[0]])].map((s) => (s ? s.id : null)), savedSilent = saved(DR, silent), savedRed = saved(CUT.load('src/lib/desktop-record.js', anchored(text('src/lib/desktop-record.js'), 'forked = (s) => !!(s.early && s.early.fork)', 'forked = (s) => !s', 'whoever shows the id'), 'saved-window-by-id'));
  const desk = text('src/lib/desktop-manager.js'), notIts = (src2) => { const i = src2.indexOf('  threadLetGo(sid, cid) {'); return new Function('letItGo', `return ({\n${src2.slice(i, src2.indexOf('\n  }\n', i))}\n  } });`)(DR.letItGo).threadLetGo.call({ app: { sidebar: { _webuiSessions: both } } }, 'sess-fr', idOf(src)); };
  ok(JSON.stringify(saved(DR)) === '["sess-fr",null,"sr"]' && JSON.stringify(savedRed) === '["sr","sess-fr","sess-fr"]' && savedSilent[1] === 'sess-fr' && notIts(desk) === true && notIts(anchored(desk, '!!s.early?.fork || ', '', 'by the id')) === false, '⑮ a saved window of a waiting fork opens the fork, one of its source never the fork; and a resume of the source does not re-open the fork\'s (RED: by the id they share, each opens the other; over a list that says nothing of the fork, the stopped source\'s window takes it)', { now: saved(DR), red: savedRed, savedSilent });
  const again = (t, live) => (new Function('live', 'backend', 'bsid', `return ${/const alive = (live\.find\([\s\S]*?=== bsid\));/.exec(t)[1]};`)(live, 'claude', idOf(src)) || {}).id || null, r5 = [again(life, [both[1]]), again(life, [both[1], both[0]]), again(anchored(life, 'live.find(s => !s.early?.fork && ', 'live.find(s => ', 'whoever shows the id'), [both[1]])];
  ok(JSON.stringify(r5) === '[null,"sr","sess-fr"]', '⑮ …nor does another device draw the fork in the source\'s window (RED: whoever shows the id)', { r5 });
  // a page follows a resume it did not press: the source's ended window is the source's
  const followed = (t, live) => press([stopped, F], (page, x) => { page.sessions.get('w-s')._readOnly = true; Object.assign(page, x.bind(['  _reopenRowOf(c, sessionId, {', '  _followResumed(sessions) {'].map((h) => cutOf(t, h)).join(',\n')), { _liveConvKeys: new Set(), _attachInRow: (_r, id) => { x.o.attached = id; return null; } }); page._followResumed(live); }, life, [['w-s', 'sr-before']]);
  const f0 = followed(life, [both[1]]), f1 = followed(life, [hub(src, 'sr-2')]), f2 = followed(anchored(life, 'if (cid && s.id && !s.early?.fork) now.set', 'if (cid && s.id) now.set', 'whoever shows the id'), [both[1]]);
  ok(quietOf(f0) && !f0.attached && f1.attached === 'sr-2' && f1.closed.join() === 'w-s' && f2.attached === 'sess-fr', '⑮ a fork made somewhere else does not take the ended window of its source; the source resumed does (RED: whoever shows the id is taken for the source, resumed)', { f0, f1, f2 });
  const reopened = (t) => press([S, F], (page, x) => { Object.assign(page, x.bind(cutOf(t, '  _reopenRowOf(c, sessionId, {'))); page._reopenRowOf({ backend: 'claude', backendSessionId: idOf(src) }, 'sr'); }).closed.join(), kept = [reopened(life), reopened(anchored(life, "      if (this._isWaitingFork?.(term?.sessionId)) continue;", '', 'its window too'))];
  ok(kept[0] === '' && kept[1] === 'w-f', '⑮ …nor does an answer that starts the source again close the fork\'s own window (RED: closed as the source\'s)', { kept });
  // the hub's own look-ups by the id
  const live2 = () => new Map([['sess-fr', f], ['other', { backend: 'claude', claudeSessionId: 'c-x' }]]), { addressableId } = require('../src/claude-lock-capture.js'), slice = (file, re) => re.exec(text(file))[0], CARRY = slice('src/server/unexpected-exit.js', /function liveCarrier\(entry\) \{[\s\S]*?\n\}/), KILL = slice('src/ws-handler.js', /if \(!activeSessions\.has\(data\.sessionId\) && data\.backendSessionId\) \{[\s\S]*?\n    \}/);
  const carrier = (words) => new Function('deps', 'addressableId', `${words}\nreturn liveCarrier({ deadId: 'sr', cid: ${JSON.stringify(idOf(src))} });`)({ activeSessions: live2() }, addressableId), ended = (words) => { const data = { sessionId: 'sr-before', backendSessionId: idOf(src) }; new Function('activeSessions', 'data', 'addressableId', 'ConversationOps', 'requestedKillId', words)(live2(), data, addressableId, { noteRun() { } }, data.sessionId); return data.sessionId; }, renamed = (C2) => { const active = live2(), r = C2.renameSession({ activeSessions: active, setCustomName() { }, writeSessionMeta() { }, readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: (s) => keyOf(s, '') }, { sessionKey: keyOf(src, 'sr'), backendSessionId: idOf(src), name: 'New name' }); return r.code || 'renamed'; }, was = f.name;
  const RAW = '((es.claudeSessionId || es.backendSessionId) === data.backendSessionId)', h0 = [carrier(CARRY), ended(KILL), renamed(require('../src/server/conversation-ops.js')), f.name === was], h1 = [carrier(anchored(CARRY, 'addressableId(s) === entry.cid', '(s.claudeSessionId || s.backendSessionId) === entry.cid', 'whoever shows it')), ended(anchored(KILL, '(addressableId(es) === data.backendSessionId)', RAW, 'whoever shows it')), renamed(CUT.load('src/server/conversation-ops.js', anchored(text('src/server/conversation-ops.js'), '      if (liveForkPending(session)) continue;', '', 'whoever shows it'), 'rename-by-the-shown-id'))]; f.name = was;
  ok(JSON.stringify(h0) === '[null,"sr-before","not_found",true]' && JSON.stringify(h1) === '["sess-fr","sess-fr","renamed"]', '⑮ on the hub, a source that ended is not carried on, ended or renamed in its fork (RED: whoever shows the id: For you says it was started again; the fork is ended; the fork is renamed)', { h0, h1 });
  // a source that ended by itself while its fork waits: no page is asked for a restart the hub refuses, and the item names the fork (主开发 r16098 (d))
  const crashed = (UE, forkComes) => { const items = [], asked = [], L = live2(); let t = 1e6; if (forkComes) L.delete('sess-fr');
    UE.install({ userTodos: { add: (_k, i) => { items.push(`${UE.HEALS.find((o) => UE.TEXTS[o] === i.i18n.text.key) || i.i18n.text.key} ${i.i18n.text.params.fork || '-'}`); return i; } }, sessionKeyFor: (s) => keyOf(s, ''), activeSessions: L, clients: () => [{ readyState: 1, send: (m) => asked.push(m) }], log: { log() { }, warn() { } }, now: () => t, landMs: 50 });
    UE.onExit({ ...src, mode: 'chat' }, 'sr', { code: 1 }, { midTurn: true }); if (forkComes) { L.set('sess-fr', f); t += 60; UE.tick(); } UE.install({}); return `${asked.length} ${items.join()}`; };
  const UEF = 'src/server/unexpected-exit.js', crash0 = [crashed(require('../' + UEF), false), crashed(require('../' + UEF), true)], crash1 = [crashed(CUT.load(UEF, anchored(text(UEF), "if (held) { pending.delete(cid); respawnedAt.delete(cid); file(entry, 'fork-waits', held); continue; }", '', 'asked all the same'), 'a-restart-beside-a-fork'), false), crashed(CUT.load(UEF, anchored(text(UEF), "file(entry, held ? 'fork-waits' : 'failed', held);", "file(entry, 'failed');", 'the reason unsaid'), 'a-restart-that-did-not-work'), true)];
  ok(crash0.join(' · ') === '0 fork-waits A fork of The source · 1 fork-waits A fork of The source' && crash1.join(' · ') === '1  · 1 failed -', '⑮ a source that ended by itself while its fork waits is not asked for, and For you names the fork; one forked while its restart was on the way is told the same (RED: a page is asked for a start the hub refuses; the item says only that it did not work)', { crash0, crash1 });
  // …its one restart is not spent by that: the fork ended and the source resumed, it is restarted when it ends by itself again; and a waiting fork that ends by itself shows the source's id
  const crashes = (UE, ofFork) => { const items = [], asked = [], L = live2(); let t = 1e6;
    UE.install({ userTodos: { add: (k, i) => { items.push(Object.keys(UE.TEXTS).find((o) => UE.TEXTS[o] === i.i18n.text.key) + (k === keyOf(src, 'sr') ? '' : ` ${k}`)); return i; } }, sessionKeyFor: (s) => keyOf(s, ''), activeSessions: L, clients: () => [{ readyState: 1, send: (m) => asked.push(JSON.parse(m).session.serverId) }], log: { log() { }, warn() { } }, now: () => t, landMs: 50 });
    if (ofFork) { L.delete('sess-fr'); UE.onExit({ ...f, mode: 'chat' }, 'sess-fr', { code: 1 }, { midTurn: true }); } else { UE.onExit({ ...src, mode: 'chat' }, 'sr', { code: 1 }, { midTurn: true }); L.delete('sess-fr'); t += 9e5; UE.onExit({ ...src, mode: 'chat' }, 'sr', { code: 1 }, { midTurn: true }); }
    UE.install({}); return `${items.join()}|${asked.join()}`; };
  const spent0 = [crashes(require('../' + UEF), false), crashes(require('../' + UEF), true)], spent1 = [crashes(CUT.load(UEF, anchored(text(UEF), "pending.delete(cid); respawnedAt.delete(cid); file(entry, 'fork-waits', held); continue;", "pending.delete(cid); file(entry, 'fork-waits', held); continue;", 'the restart spent'), 'a-restart-spent-on-nothing'), false), crashes(CUT.load(UEF, anchored(text(UEF), 'const cid = liveForkPending(session) ? null : session.claudeSessionId', 'const cid = session.claudeSessionId', 'by the shown id'), 'the-fork-ended-the-source-restarted'), true)];
  ok(spent0.join(' · ') === 'fork-waits|sr · no-conversation webui:sess-fr|' && spent1.join(' · ') === 'fork-waits,again| · |sess-fr', '⑮ …the restart nobody was asked for is not spent, the source is started again the next time; and a waiting fork that ended by itself is told as one that had no conversation yet, under its own name (RED: «exited again, not restarted», though nothing was; a page is asked to start the source in the fork\'s place)', { spent0, spent1 });
  // …and the refusal a credential is handed says that a fork waits, not which: it may not reach that one. A person's reply reads the name
  const WCF = 'src/ws-create.js', refusedTo = async (C) => { const frames = []; try { await C.createWsCreateHandler({ ctx: { activeSessions: new Map([['sess-fr', f]]), adapterRegistry: { get: () => ({}) } }, noConvoRef: { map: new Map() }, crashLoopRef: { map: new Map() } })({ send: (m) => frames.push(JSON.parse(m)) }, { backend: 'claude', resume: true, resumeId: idOf(src), reqId: 'r1' }, new Map()); } catch { /* as above */ }
    const again = (sock, reqId) => sock.send(JSON.stringify({ ...frames[0], reqId }));
    const auto = await require('../src/server/conversation-ops.js').forDeps({ handleCreate: async (sock, d) => again(sock, d.reqId), activeSessions: new Map(), spendGuard: { authorize: () => ({ ok: true }), note() { }, release() { } } }).openConversation({ backend: 'claude', mode: 'chat', cwd: ROOT }, { kind: 'automation', key: 'ak1', subject: 'session:c0ffee' });
    const reply = await require('../src/server/inbox-reopen.js').create({ getOpenConversation: () => async (_d, _by, o) => again(o.ws), activeSessions: new Map(), discover: async () => ({ cwd: ROOT }), log() { } }).reopen({ sessionKey: keyOf(src, 'sr') }, { by: null });
    return { auto: [auto.code, String(auto.why || auto.error).includes(f.name)], reply: [String(reply.why).includes(f.name), reply.i18n && reply.i18n.params.name] }; };
  const g0 = await refusedTo(require('../' + WCF)), wcText = text(WCF), un = wcText.indexOf("                unnamed: 'a fork of this conversation"), g1 = await refusedTo(CUT.load(WCF, anchored(wcText, wcText.slice(un, wcText.indexOf('\n', un) + 1), '', 'named to all'), 'the-fork-named-to-all'));
  ok(JSON.stringify(g0) === JSON.stringify({ auto: ['resume-fork-waits', false], reply: [false, f.name] }) && g1.auto[1] === true && g1.reply[0] === true, '⑮ …the refusal an automation\'s key and a wake are handed names no fork; a person\'s reply from For you is told which (RED: every one is told its name)', { g0, g1 });
  // an automation key's verbs, the hub's rename and the list a key reads
  const OP = 'src/server/conversation-ops.js', FACTS = 'src/server/conversation-facts.js', acts = async (C2) => {
    const out = [], active = live2(), id = idOf(src), ctx = { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: () => ({ ok: true, by: 'opener' }) };
    const V = C2.automationVerbs({ activeSessions: active, deadOf: (t) => (t === id ? { conversationId: id } : null), archive: (k) => { out.push(`archived ${k}`); return { ok: true }; }, ops: { endConversation: async (t) => { out.push(`ended ${t.webuiId}`); return { ok: true }; }, inviteToGroup: async (_g, ids) => { out.push(`invited ${ids.join()}`); return { ok: true }; } } });
    for (const [verb, target] of [['conversations.archive', id], ['conversations.archive', 'sess-fr'], ['groups.invite', 'sess-fr']]) { const r = await V[verb]({ target, group: 'g', force: true }, ctx); out.push(r.code || 'done'); }
    const hub = C2.forDeps({ activeSessions: active, getSessionKey: (s) => keyOf(s, ''), rename: () => ({ ok: true, targetId: 'sess-fr', name: 'N' }) }), st = hub.conversationStatus({ webuiId: 'sess-fr' }), byKey = hub.renameConversation({ sessionKey: keyOf(src, 'sr') }, 'N', { kind: 'automation' });
    C2.renameSession({ activeSessions: active, setCustomName: (k) => out.push(`${k} named`), writeSessionMeta() { }, readSessionMeta: () => ({}), broadcastActiveSessions() { }, getSessionKey: (s) => keyOf(s, '') }, { webuiId: 'sess-fr', name: 'New name' }); out.push(f.name, byKey.code || 'renamed'); f.name = was; out.push([st.sessionKey, st.claudeSessionId, st.backendSessionId, st.pending].join('/')); return out; };
  const bare = anchored(anchored(anchored(anchored(text(OP), '!liveForkPending(s) && (s.claudeSessionId || s.backendSessionId) || null;', '(s.claudeSessionId || s.backendSessionId) || null;', 'the status by the shown id'), 's && !liveForkPending(s) && (s.backendSessionId', 's && (s.backendSessionId', 'the verbs by the shown id'), '!liveForkPending(s) && D().getSessionKey(s) === target.sessionKey', 'D().getSessionKey(s) === target.sessionKey', 'a key by the shown id'), '  if (liveForkPending(session)) setCustomName = null;', '', 'named by the shown id');
  const v0 = await acts(require('../src/server/conversation-ops.js')), v1 = await acts(CUT.load(OP, bare, 'the-verbs-by-the-shown-id')), ID = keyOf(src, 'sr');
  ok(v0.join(' · ') === `archived ${ID} · done · pending · pending · New name · not_found · ///true` && v1.join(' · ') === `ended sess-fr · archived ${ID} · done · ended sess-fr · archived ${ID} · done · invited ${idOf(src)} · done · ${ID} named · New name · renamed · ${ID}/${idOf(src)}/${idOf(src)}/false`,
    '⑮ an automation key that archives the stopped source ends nothing; the fork is archived, invited or filed under a name only once it has an id of its own, and its status says that this is still to come (RED: by the id they share the fork is ended for its source, and the source archived, invited and renamed for the fork; the status hands the id of the source)', { v0, v1 });
  // a grant that leaves the source out leaves its waiting fork out too, though it has no id to be named by
  const AK = 'src/automation-keys.js', reached = async (A2, left) => { const r = await require('../src/server/conversation-ops.js').automationVerbs({ activeSessions: live2(), ops: { conversationStatus: () => ({ ok: true }) } })['conversations.status']({ target: 'sess-fr' }, { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: (target) => A2.reachVerdict({ keyId: 'k-1', caller: 'c-x', target, reach: 'instance', reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to: [{ kind: 'everyone' }], except: left ? [{ kind: 'conversation', key: idOf(src) }] : [] }] }) }); return r.code || 'done'; };
  const e0 = [await reached(require('../src/automation-keys.js'), false), await reached(require('../src/automation-keys.js'), true)], e1 = await reached(CUT.load(AK, anchored(text(AK), '  if (str(t.forkOf)) facts.forkOf = str(t.forkOf);', '', 'its source not asked'), 'an-exception-by-the-own-name'), true);
  ok(e0.join() === 'done,excepted' && e1 === 'done', '⑮ …and a grant that leaves the source out does not reach it by its fork (RED: judged by the fork\'s own name alone, it does)', { e0, e1 });
  // …the same rule where a conversation asks for itself: a machine's exit, a connection, and «what may it use» (主开发 r16098 (f))
  { const GMF = 'src/grant-model.js', LEFT = [{ kind: 'conversation', key: idOf(src) }], E = require('../src/exit-reach.js'), GM = require(`../${GMF}`), EP = require('../src/exit-proxy.js').ExitProxyManager, CD = require('../src/server/connection-door.js'), open = { use: { mode: 'everyone', who: [], except: LEFT }, run: { mode: 'nobody', who: [], except: [] } }, rows2 = [{ door: 'connection', resource: 'cn-0000000000c1', to: [{ kind: 'everyone' }], except: LEFT }];
    const exitCtx = (P, s, id) => P.prototype.ctxFor.call({ groupsOf: null, lineageOf: null, log() { } }, s, id), connFacts = (D, s, id) => D.create({ activeSessions: live2(), getStore: () => null, getGrants: () => null }).factsOf(s, id), word = (v) => (v.ok ? 'in' : v.code);
    const MU = (M2, s, id, key) => M2.create({ activeSessions: new Map([[id, s]]), sessionKeyOf: keyOf, addressableId, groupsOf: () => [], lineageOf: () => [], noAgentOf: () => false, browserKeyOf: () => '', grants: () => null, doors: {} }).factsOf(key, { webuiId: id });
    const doors = async (P, D, M2, s, id, key) => [word(E.exitVerdict(open, 'use', exitCtx(P, s, id))), word(GM.admits(rows2, connFacts(D, s, id))), (await MU(M2, s, id, key)).facts.forkOf];
    const MUF = 'src/server/may-use.js', EPF = 'src/exit-proxy.js', CDF = 'src/server/connection-door.js', x = w.conv('x5', 'Somebody else'), d0 = await doors(EP, CD, require(`../${MUF}`), f, 'sess-fr', 'webui:sess-fr'), d1 = await doors(EP, CD, require(`../${MUF}`), x, 'x5', keyOf(x, 'x5')); w.active.delete('x5');
    const d2 = await doors(CUT.load(EPF, anchored(text(EPF), '...(f.forkOf ? { forkOf: f.forkOf } : {}), ', '', 'the exit says no source'), 'exit-no-source').ExitProxyManager, CUT.load(CDF, anchored(text(CDF), 'CF.callerFacts(s, id, { groupsOf, lineageOf });', '({ ...CF.callerFacts(s, id, { groupsOf, lineageOf }), forkOf: null });', 'the connection says no source'), 'connection-no-source'), CUT.load(MUF, anchored(text(MUF), 'cid, forkPending, forkOf, browserKey: conversationKeys', 'cid, forkPending, browserKey: conversationKeys', 'may-use says no source'), 'may-use-no-source'), f, 'sess-fr', 'webui:sess-fr');
    const named = GM.admits([{ door: 'exit', resource: 'h:use', to: LEFT, except: [] }], connFacts(CD, f, 'sess-fr'));
    ok(JSON.stringify(d0) === JSON.stringify(['excepted', 'excepted', idOf(src)]) && JSON.stringify(d1) === '["in","in",null]' && JSON.stringify(d2) === '["in","in",null]' && !named.ok, '⑮ …nor may that fork use a machine\'s exit or a connection its source is left out of, and its own «what may it use» says so; what its source is GIVEN by name is not the fork\'s (CONTROL: anyone else is in. RED: judged by its own name alone, it is let through)', { d0, d1, d2, named: named.code }); }
  // …nor does the card that proposes ends tell such a key anything of the fork (the card judges the list's rows itself)
  const proposed = async (C2) => (await C2.automationVerbs({ activeSessions: live2(), proposals: require('../src/server/end-proposals.js').create({ userTodos: { idsWhere: () => [], get: () => null }, lineageOf: () => [], listFacts: { list: async () => ({ conversations: [{ key: null, id: 'sess-fr', name: 'Its fork', groups: [], state: 'idle' }] }) } }) })['conversations.propose']({ targets: ['sess-fr'], why: 'done with it' }, { caller: { conversationId: 'c-x', sessionKey: 'claude:c-x' }, keyId: 'k-1', reach: (target) => require('../src/automation-keys.js').reachVerdict({ keyId: 'k-1', caller: 'c-x', target, reach: 'instance', reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: idOf(src) }] }] }) })).code;
  const q0 = await proposed(require('../src/server/conversation-ops.js')), q1 = await proposed(CUT.load(OP, anchored(text(OP), '{ ...ctx, reach: (t) => ctx.reach({ ...t, ...windowOf(t && t.webuiId) }) }', 'ctx', 'its source not asked'), 'a-proposal-by-the-own-name'));
  ok(q0 === 'not_visible' && q1 === 'no_conversation_id', '⑮ …nor may it propose the end of that fork (RED: judged by the fork\'s own name alone, it is told that the fork has no id yet)', { q0, q1 });
  const named = (D2) => { const L = live2(), S2 = D2.sourcesFrom({ activeSessions: L, userTodos: { forSession: ([k]) => (k === ID ? [{ by: 'agent' }] : []) } }), row = D2.create({ activeSessions: L, ...S2 }).rowOf('sess-fr'); return [row.key, S2.keyOf(src), row.asks]; }, n0 = named(require('../src/server/conversation-facts.js')), n1 = named(CUT.load(FACTS, anchored(text(FACTS), 's && !liveForkPending(s) && (s.backendSessionId', 's && (s.backendSessionId', 'the list by the shown id'), 'the-list-by-the-shown-id'));
  ok(JSON.stringify(n0) === JSON.stringify([null, ID, 0]) && JSON.stringify(n1) === JSON.stringify([ID, ID, 1]), '⑮ …and the list a key reads gives the fork no id until then, and never its source\'s open question (RED: two rows of one id, the question on both)', { n0, n1 });
  const PTM = require('../src/pool-terminal-move.js').refusalLine('fork-waits', { fork: 'Its fork' });
  ok(PTM.params.name === 'Its fork' && PTM.key.startsWith('“{name}” was forked from this conversation'), '⑮ a move of its terminal pressed in For you is refused with the same sentence', PTM);
  // Manage mode: a row marked «terminate»
  const bench = text('src/lib/sidebar-workbench.js'), state = text('src/lib/sidebar-state.js'), i = bench.indexOf('    async _applyManageMarks() {'), apply = new Function('tr', 'showConfirmDialog', 'showToast', 'windowOf', `return ({\n${bench.slice(i, bench.indexOf('\n    },\n', i))}\n} });`)((x) => x, async () => true, () => { }, (await import('../src/lib/resume-pacer.js')).windowOf)._applyManageMarks;
  const marked = async (st) => { const ended = [], p = { _allSessions: [S, F], _getSessionStateKey: (s) => s.sessionKey, _render() { }, app: { killSession: (id) => ended.push(id), killPid() { }, noticeOwnedJobs() { }, updateTaskbar() { } } }; new Function('proto', /  proto\._markKeyOf = .*;/.exec(st)[0])(p); p._manageMarks = new Map([[p._markKeyOf(F), { terminate: true }]]); await apply.call(p); return ended.join(); };
  const oneKey = anchored(state, 's.early?.fork && s.webuiId ? `webui:${s.webuiId}` : this._getSessionStateKey(s)', 'this._getSessionStateKey(s)', 'by the key'), byMark = [await marked(state), await marked(oneKey)];
  ok(i > 0 && JSON.stringify(byMark) === '["sess-fr","sr"]' && /const manageKey = state\._markKeyOf\(s\);/.test(text('src/lib/session-card.js')), '⑮ a waiting fork marked to be ended in Manage mode is the one that ends (RED: marked by the key it shows, its source is ended)', { byMark });
  // the name a job's owner is drawn by; and what is kept by a conversation's id is not offered on the fork's row
  const jobs = text('src/lib/jobs-panel.js'), nameOf = (t) => new Function(`${/function sessionNameMap\(app\) \{[\s\S]*?\n\}/.exec(t)[0]}\nreturn sessionNameMap;`)()({ sidebar: { _allSessions: [S, F] } })[idOf(src)], lastRow = anchored(jobs, 'if (s.backendSessionId && !s.early?.fork)', 'if (s.backendSessionId)', 'the last row');
  ok(nameOf(jobs) === 'The source' && nameOf(lastRow) === 'Its fork', '⑮ a job\'s owner goes by the source\'s name (RED: by its waiting fork\'s)', { now: nameOf(jobs), red: nameOf(lastRow) });
  const card = text('src/lib/session-card.js'), props = text('src/lib/session-props.js'), offered = (t, re) => { const m = re.exec(t); return [F, S].map((s) => (m ? !!new Function('c', 's', `return (${m[1]});`)({ s }, s) : null)); };
  const DOORS = [[card, /if \((.*?)\) sideCol\.appendChild\(archBtn\);/, 'if (!s.early?.fork) sideCol'], [card, /id: 'session\.toggleArchive'.*when: \(c\) => (.*?) \}\);/, 'c.state.toggleArchive(c.s), when: (c) => !c.s.early?.fork'], [props, /if \((.*?)\) \{\n      const mgrSec = section\(/, 'if (!s.early?.fork) {\n      const mgrSec']];
  const there = DOORS.map(([t, re]) => offered(t, re)), always = DOORS.map(([t, re, a]) => offered(anchored(t, a, a.replace(/!(c\.)?s\.early\?\.fork/, 'true'), 'always offered'), re));
  ok(there.every((r) => JSON.stringify(r) === '[false,true]') && always.every((r) => r[0] === true), '⑮ Archive (the card\'s and the menu\'s) and the «Group manager» tick are not offered on a waiting fork\'s row: each would be its source\'s (RED: offered always)', { there, always });
}
/** a card dragged on to a group, by the page's own words at both ends */
async function dropped() {
  const card = text('src/lib/session-card.js'), a = card.indexOf("    e.dataTransfer.setData('application/x-session-id', s.sessionId);"), take = card.slice(a, card.indexOf('    e.dataTransfer.effectAllowed', a)), b = pageSrc.indexOf("      const sessionKey = e.dataTransfer.getData('application/x-session-key');"), end = 'getData(\'application/x-waiting-fork\') } } : sessionId);', drop = pageSrc.slice(b, pageSrc.indexOf(end, b) + end.length);
  const scene = async (tag, words) => { const w = world(tag), src = w.conv('s9', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(src, 's9')); const row = liveRow(w.forkOf(src, 'sess-f9'), 'sess-f9'), d = new Map(), e = { dataTransfer: { setData: (k, v) => d.set(k, String(v)), getData: (k) => d.get(k) || '' } };
    new Function('s', 'e', 'getSessionKey', take)(row, e, (s) => s.sessionKey); w.active.delete('sess-f9'); let ref = null; new Function('e', 'id', 'folderPath', 'folderHost', words).call({ _taskBind: (id, r) => { ref = r; }, _taskAddFolder() { } }, e, w.gid, '', '');
    const r = await pressRow(w, '_taskBind', ref); return { code: r.code, name: r.out.code || null, source: inOf(w, src, 's9') }; };
  const now = await scene('dropped', drop), red = await scene('dropped-red', anchored(drop, ", early: { fork: !!e.dataTransfer.getData('application/x-waiting-fork') } }", ' }', 'the drop keeps it to itself'));
  ok(JSON.stringify(now) === '{"code":409,"name":"row_ended","source":false}' && red.code === 200 && red.source === true, '⑮ a fork dragged on to a group, ended on the way: refused by name (RED: a drop that does not say it is a fork puts its source in, whom a person had taken out)', { now, red });
}
/** the group's ⚠: whom it counts */
function badge() {
  const w = world('badge'), src = w.conv('sa', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(src, 'sa')); const f = w.forkOf(src, 'sess-fa', [w.gid]), rows = [liveRow(src, 'sa'), liveRow(f, 'sess-fa')], g = toldOf(w);
  const app = text('src/lib/app.js'), i = app.indexOf('  getWaitingSessionKeys() {'), blinking = (t, ...ids) => new Function(`return new (class {\n${t.slice(i, t.indexOf('\n  }\n', i) + 5)}\n})();`).call(null).getWaitingSessionKeys.call({ sidebar: { _webuiSessions: rows.map((r) => ({ id: r.webuiId, backend: 'claude', backendSessionId: idOf(src), early: r.early })) }, wm: { windows: new Map(ids.map((id) => [id, { element: { classList: { contains: () => true } }, _openSpec: { backend: 'claude', serverId: id, backendSessionId: idOf(src) } }])) } });
  const seen = (src2, app2, statuses, ...ids) => { const p = pageOf(src2); Object.assign(p, { _sessionStatuses: statuses, _allSessions: rows, app: { getWaitingSessionKeys: () => blinking(app2, ...ids) } }); const a = p._taskAttention(g, rows); return [a.waiting, a.blocked]; };
  const S = { 'claude:c-sa': { state: 'blocked' } }, F = { 'webui:sess-fa': { state: 'blocked' } }, now = [seen(pageSrc, app, S, 'sa'), seen(pageSrc, app, F, 'sess-fa')];
  const red = [seen(anchored(pageSrc, 's && s.early && s.early.fork && liveIdOf(s) ? null : ', '', 'its source\'s status'), app, S, 'sa'), seen(pageSrc, anchored(app, "if (live?.early) { keys.add('webui:' + live.id); continue; }", '', 'its source\'s key'), F, 'sess-fa')];
  ok(JSON.stringify(now) === '[[0,0],[1,0]]' && red[0][1] === 1 && red[1][0] === 0, '⑮ the source taken out, its waiting fork in: the group\'s badge is the fork\'s alone, which waits and is counted once, whatever it said of itself (RED: by the key they share, the source\'s status counts and the fork\'s blink does not)', { now, red });
}
/** the group's own window: who is in it can change with the session list alone */
function windowFollows() {
  const t = text('src/lib/task-detail.js'), i = t.indexOf('  const membersSig = '), j = t.indexOf('  app.ws.onGlobal(onListMsg);', i), w = world('window'), old = w.conv('sb', 'A member', { into: [w.gid] }); w.ops.settleBirthGroups(); const row = liveRow(old, 'sb'), g = toldOf(w), fresh = liveRow(w.conv('sess-fb', 'Started a moment ago', { into: [w.gid], own: null }), 'sess-fb');
  const watch = (src) => { const due = [], drawn = [], sidebar = pageOf(pageSrc); sidebar._allSessions = [row]; const on = new Function('task', 'sidebar', 'state', 'paintTabs', 'renderMembers', 'setTimeout', `let closed = false;\n${src}\nreturn onListMsg;`)(g, sidebar, { tab: 'members' }, () => drawn.push('count'), () => drawn.push('members'), (f) => { due.push(f); return 1; }), settle = () => { for (const f of due.splice(0)) f(); return drawn.splice(0).join(); };
    const o = []; on({ type: 'active-sessions' }); on({ type: 'active-sessions' }); o.push(due.length, settle()); sidebar._allSessions = [row, fresh]; on({ type: 'active-sessions' }); o.push(settle()); on({ type: 'active-sessions' }); o.push(settle()); return o; };
  const now = watch(t.slice(i, j)), red = watch(anchored(t.slice(i, j), "msg.type !== 'active-sessions'", "msg.type !== 'tasks-updated'", 'the groups alone'));
  ok(i > 0 && j > i && JSON.stringify(now) === '[1,"","count,members",""]' && red[2] === '', '⑮ the group\'s own window draws one started in it a moment ago when the session list brings it, and nothing when who is in it did not move (RED: a window that hears the groups alone)', { now, red });
}
/** …and while the groups cannot be read: whatever comes late or is pressed then draws nothing over the window's words and writes nothing, and all of it is drawn when they read again */
async function windowHeld() {
  const { windowVerdict } = require('../src/task-delta.js'), t = text('src/lib/task-detail.js'), HOLD = 'this window stays and fills in when they read again', NOTHING = 'nothing was recorded';
  const cut = (a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`not in the window: ${a}`); return t.slice(i, j); };
  // the real roads; of the two big drawings their first lines, then a stand-in that empties the body and reads the group as they do
  const WIN = cut('  // THE ONE WRITE of ', '  const home = ') + cut('  const setTab = (key) => {', '  winInfo._taskDetailSetTab = setTab;') + cut('  const freshHosts = () => {', '  let previewSeq')
    + cut('  const renderSettings = (to = null) => {', '    // B-292f:') + "    settingsDirty = false; body.innerHTML = ''; body.appendChild({}); S.drawn.push(task.title); };\n"
    + cut('  const renderMembers = () => {', "    body.innerHTML = '';") + "    body.innerHTML = ''; body.appendChild({}); S.drawn.push(task.sessions.length + ' members'); };\n"
    + cut('  const paintFooter = () => {', '  if (task) { paintTabs();') + cut('  const wordsBox = ', '  const unresolvedFill') + anchored(cut('    const titleLine = wordsBox(title, ', '   // B-b589 (r6188'), "'title', task.title,", "'title', (task || {}).title,", 'a window that has no group yet') + '\n' + cut('  let acting = Promise.resolve();', '  const rowAct = ') + '\n' + cut('  const notTaken = new Map();', '  const notTakenWords = ') + cut('    let addWarn = null;', "    if (unresolved.has('+add') ||")
    + cut('  const membersSig = ', '  app.ws.onGlobal(onListMsg);');
  const open = (src, start = {}) => {
    const S = { g: { id: 'g', title: 'One', archived: false, backlog: [], sessions: [] }, held: false, gone: false, members: 1, drawn: [], due: [], sent: [], said: [], ended: 0, ...start };
    const body = { words: '', kids: 0, classList: { toggle() { } }, get innerHTML() { return this.words; }, set innerHTML(v) { const typed = S.typing; S.typing = null; if (typed) Promise.resolve(typed()).catch(() => { S.threw = true; }); this.words = v; this.kids = v ? 1 : 0; }, get children() { return { length: this.kids }; }, querySelector() { return /empty-hint/.test(this.words) ? {} : null; }, appendChild() { this.kids++; } };   // a box in use is left as it is taken away
    const sidebar = { _taskById: () => (S.held || S.gone ? null : S.g), get _tasksLoaded() { return !S.held; }, get _tasksUnread() { return S.held ? { damaged: true } : null; }, _membersOf: () => new Map(Array.from({ length: S.members }, (x, k) => [`k${k}`, { via: null, s: {} }])), _taskUpdate: async (id, p) => { S.sent.push(p); return {}; }, _ctxAct: (id, act) => sidebar._taskUpdate(id, act) };
    const w = new Function('S', 'body', 'sidebar', 'windowVerdict', `let task = sidebar._taskById('g'), held = !task, closed = false, viewer = null, hostsAskedAt = 0, settingsDirty = false;
      const app = { wm: { setTitle() { }, closeWindow() { S.drawn.push('closed'); closed = true; const typed = S.typing; S.typing = null; if (typed) { typed(); S.leave({ relatedTarget: null }); } } } }, winInfo = { id: 1 }, taskId = 'g', TABS = ['settings', 'backlog', 'activity', 'members'], state = { tab: 'settings' }, openSpec = {}, t = (s) => s, escHtml = t, showToast = (s) => { S.said.push(s); };
      const root = { addEventListener: (k, f) => { S.leave = f; } }, footer = { appendChild: (b) => { S.archive = b; } }, document = { createElement: () => ({}) }, afterPointerUp = (f) => f(), setTimeout = (f) => { S.due.push(f); return 1; }, destroyFields = () => { }, overlayLastRuns = () => { }, byRow = new Map();
      const fetchJson = async () => ({ hosts: [{ id: 'm', name: 'paired just now' }] }), mountTaskLog = (a, b, c, o) => { S.drawn.push(o.tab); return { render() { }, destroy() { S.ended++; } }; }, title = { addEventListener() { } }, wordsTyped = new Map(), boundLine = () => ({ el: {}, stops: () => false }), personPut = () => true, left = () => { }, personChange = (el, f) => f, PROSE = 0;
      const rows = [], addKept = false, was = null, addInput = {}, unresolved = new Map(), isRootRow = () => false, TELL_LABEL = { index: () => 'its name' }, makePathField = (el, o) => { S.add = o.onCommit; return { set() { } }; };
      const paintTabs = () => { S.drawn.push(task.backlog.length + ' open'); };
      ${src}
      return { render, setTab, freshHosts, onListMsg, type: () => { title.value = 'Two'; S.typing = title.onchange; settingsDirty = true; }, dirty: () => { settingsDirty = true; } };`)(S, body, sidebar, windowVerdict);
    return { w, S, body };
  };
  const list = ({ w, S }) => { w.onListMsg({ type: 'active-sessions' }); for (const f of S.due.splice(0)) f(); }, G = '    if (held || closed) return;   // held: drawn at the lift (render); closed: a box left as its window goes draws nothing\n', off = (src, head, tag) => anchored(src, head + G, head, tag), T = '0 open';
  const LATE = {
    'a press on a tab': { before: (o) => o.w.setTab('activity'), act: (o) => o.w.setTab('backlog'), late: T, back: 'backlog', ended: 1, red: (s) => anchored(s, 'if (!task || held) {', 'if (!task) {', 'the press draws') },
    'a box left that held a drawing back': { act: (o) => { o.w.dirty(); o.S.leave({ relatedTarget: null }); }, late: '', back: 'One', red: (s) => off(s, '  const renderSettings = (to = null) => {\n', 'the box draws') },
    'the list of machines': { act: (o) => o.w.freshHosts(), late: '', back: 'One', red: (s) => off(s, '  const renderSettings = (to = null) => {\n', 'the machines draw') },
    'a session list': { before: (o) => o.w.setTab('members'), act: (o) => { o.S.members = 2; list(o); }, late: T, back: '0 members', red: (s) => off(s, '  const renderMembers = () => {\n', 'the list draws') },
    'a tab asked for in a window that never had its group': { start: { held: true }, act: (o) => o.w.setTab('backlog'), late: '', back: 'backlog', after: T, red: (s) => anchored(s, 'if (!task || held) { if (task) paintTabs();', 'if (held) { paintTabs();', 'no group yet') },
    'a path typed for a new row': { before: (o) => o.S.add({ path: '/one' }), act: (o) => o.S.add({ path: '/two' }), late: '', back: 'One', said: 1, added: 1, red: (s) => anchored(s, "if (d) showToast(t('Added row", "d = d || {}; if (d) showToast(t('Added row", 'said before it is taken') },
    'Archive': { act: (o) => o.S.archive.onclick(), late: '', back: 'One', said: 1, red: (s) => anchored(s, 'if (held) { showToast(', 'if (false) { showToast(', 'the write goes') },
    'a box still in use as the words come': { before: (o) => o.w.type(), act: () => { }, late: '', back: 'One', said: 1, red: (s) => anchored(s, '    const now = sidebar._taskById(taskId);\n', '    const now = task = sidebar._taskById(taskId);\n', 'the group let go') },
  };
  const tick = () => new Promise((r) => setImmediate(r));
  const scene = async (src, { start, before, act }) => { const o = open(src, start), drawn = () => o.S.drawn.splice(0).join(); o.w.render(); const first = drawn(); if (before) { before(o); await tick(); } drawn(); o.S.sent.length = 0; o.S.held = true; let threw = false; try { o.w.render(); await act(o); await tick(); } catch { threw = true; }
    const r = { first, threw: threw || !!o.S.threw, words: o.body.innerHTML.includes(HOLD), late: drawn(), sent: o.S.sent.length, said: o.S.said.filter((s) => s.includes(NOTHING)).length, added: o.S.said.filter((s) => s.startsWith('Added row')).length }; o.S.held = false; o.w.render(); r.back = drawn(); r.ended = o.S.ended; list(o); r.after = drawn(); return r; };
  const seen = {}, good = [];
  for (const [name, c] of Object.entries(LATE)) {
    const now = await scene(WIN, c), red = await scene(c.red(WIN), c); seen[name] = { now, red };
    good.push(JSON.stringify(now) === JSON.stringify({ first: c.start ? '' : `${T},${T},One`, threw: false, words: true, late: c.late, sent: 0, said: c.said || 0, added: c.added || 0, back: `${T},${T},${c.back}`, ended: c.ended || 0, after: c.after || '' }) && (red.threw || !red.words || red.sent > 0 || red.added > now.added));
  }
  // …and deleted elsewhere while a name is typed: the name goes to the hub, whose refusal says it, and the window that goes draws nothing more
  const gone = async (src) => { const o = open(src); o.w.render(); o.w.type(); o.S.drawn.length = 0; o.S.gone = true; let threw = false; try { o.w.render(); await tick(); } catch { threw = true; } return JSON.stringify([threw, o.S.drawn, o.S.sent, o.S.said]); };
  seen.gone = { now: await gone(WIN), red: await gone(anchored(WIN, '  const renderSettings = (to = null) => {\n' + G, '  const renderSettings = (to = null) => {\n' + G.replace(' || closed', ''), 'drawn as it goes')) };
  ok(seen.gone.now === '[false,["closed"],[{"title":"Two"}],[]]' && seen.gone.red.includes('"closed","One"'), '⑮ a group deleted elsewhere while its name is typed: the window closes and draws nothing more, the name goes to the hub (RED: a drawing in a window that is gone)', seen.gone);
  ok(good.length === 8 && good.every(Boolean), '⑮ the groups cannot be read: a press on a tab (also where the window never had its group) or on Archive, a box left or still in use, a path typed for a new row, the list of machines and a session list leave the window\'s words standing and write nothing (what was pressed or typed is refused in words), and the tab pressed opens when the groups read again (RED: each without its own guard wipes the words, writes, throws, or says a row was added)', seen);
}
/** a press on a fork's row whose session has just ended */
async function ended() {
  const scene = async (tag, opts = {}) => { const w = world(tag, opts), src = w.conv('s7', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups(); const row = liveRow(w.forkOf(src, 'sess-f7', [w.gid]), 'sess-f7'); w.active.delete('sess-f7'); const r = await pressRow(w, '_taskUnbind', row); return { code: r.code, name: r.out.code || null, source: w.listed(src, 's7') && inOf(w, src, 's7'), left: (w.tg.get(w.gid).left || []).length }; };
  const r = await scene('ended'), red = await scene('ended-red', { WIRE: CUT.load('src/server/task-groups-wiring.js', anchored(text('src/server/task-groups-wiring.js'), 'if (b.fork === true && !live(b.webuiId)) throw', 'if (false) throw', 'the name is taken'), 'an-ended-fork-is-its-source') });
  ok(JSON.stringify(r) === '{"code":409,"name":"row_ended","source":true,"left":0}' && red.source === false, '⑮ a press on a fork that ended meanwhile is refused by name, nothing written (RED: by the name it showed, its source goes)', { r, red });
}
/** row B-3a0a: the source goes on under another id while a fork of it waits. Three groups hold the source; the fork's start names the first and owes it the first two, the third its source is in alone */
{
  const scene = (tag, WIRE = TGW, { closed = false, OPS = null } = {}) => {
    const w = world(tag, { OPS }), S = w.conv('s9', 'The source', { into: [w.gid] }); w.ops.settleBirthGroups();
    const gids = [w.gid, ...['The other quay', 'The third quay'].map((title) => w.tg.create({ title, objective: '' }).id)]; for (const g of gids.slice(1)) w.tg.bind(g, keyOf(S, 's9'));
    const F = w.forkOf(S, 'sess-f9', [w.gid]); F._birthBind = { groupId: gids[0], groupIds: gids.slice(0, 2), by: null };
    const at = () => [[S, 's9'], [F, 'sess-f9']].map(([s, id]) => gids.map((gid) => ({ true: 'in', false: 'out' }[inOf({ tg: w.tg, gid }, s, id)] || '?')).join('/')).join(' '), before = at(), old = idOf(S);
    S.claudeSessionId = S.backendSessionId = 'c-s9-b'; WIRE.followIdChange({ session: S, oldId: old, newId: 'c-s9-b', copy: true }, { activeSessions: w.active, grants: { moveConversation: () => ({ ok: true, moved: [] }) }, tasks: w.tg, keyOf: (_s, id) => `claude:${id}`, log() { } });
    const after = at(); w.ops.settleBirthGroups(); if (closed) { w.active.delete('sess-f9'); w.ops.settleBirthGroups(); return w.tg.get(gids[1]).sessions.join(' '); }
    F.claudeSessionId = F.backendSessionId = 'c-f9'; F.forkedFrom = [old]; w.ops.settleBirthGroups(); return { before, after, own: at(), list: w.tg.get(gids[1]).sessions.join(' ') };
  };
  const r = scene('fork-stays'), red = scene('fork-stays-red', CUT.load('src/server/task-groups-wiring.js', anchored(text('src/server/task-groups-wiring.js'), '() => tasks.rekeyConversation(from, to, { at, waiting: forks() }))', '() => tasks.rekeyConversation(from, to, { at }))', 'a move that asks for no waiting fork'), 'a-move-that-asks-for-no-waiting-fork'));
  ok(r.before === 'in/in/in in/in/in' && r.after === 'in/in/in in/in/out' && r.own === r.after && r.list === 'claude:c-s9-b claude:c-f9' && red.after === 'in/in/in in/out/out', '⑮ a source that goes on under another id leaves its waiting fork in every group the fork\'s start owes it, by the fork\'s own name, which its own id takes over (RED: a move that asks for no waiting fork: it is out of the second one until its first message, and whoever that group leaves out would let it in)', { r, red });
  const gone = scene('fork-closed', TGW, { closed: true }), stays = scene('fork-closed-red', TGW, { closed: true, OPS: CUT.load('src/server/conversation-ops.js', anchored(text('src/server/conversation-ops.js'), '{ tasks.dropEarly(early); continue; }', '{ continue; }', 'a closed fork'), 'a-closed-fork-keeps-its-name') });
  ok(gone === 'claude:c-s9-b' && stays === 'claude:c-s9-b webui:sess-f9', '⑮ …and where its window is closed before its first message, its name leaves the list (RED: a member nobody is stands on the board for good)', { gone, stays });
}

// ── ⑯ one conversation, whatever it is called ───────────────────────────────────────────────────────────────────────────
const UUID = '6f1f0a3e-1b2c-4d5e-8f90-a1b2c3d4e5f6';
async function spellings(tag, opts = {}) {
  const o = {};
  for (const [name, spell] of [['its bare id', (id) => `c-${id}`], ['its live session\'s name', (id) => `claude:${id}`], ['another program\'s name', (id) => `codex:c-${id}`]]) {
    const w = world(tag + Object.keys(o).length, { ...opts, manager: true }), id = 'sess-n1', s = w.conv(id, 'Called many things', { into: [w.gid], own: 'c-sess-n1' }), row = {}; w.ops.settleBirthGroups();
    await w.press('POST /api/tasks/:id/unbind', at(w, spell(id))); row.out = inOf(w, s, id) === false && !w.listed(s, id);
    const again = await w.as(w.mgr, 'POST /api/tasks/:id/bind', at(w, spell(id))); row.agent = again.code === 409 && inOf(w, s, id) === false;
    await w.press('POST /api/tasks/:id/bind', at(w, spell(id), { press: true })); row.back = w.listed(s, id) && (w.tg.get(w.gid).left || []).length === 0;
    await w.press('PATCH /api/tasks/:id', { params: { id: w.gid }, body: { sessions: [spell(id)] } }); row.whole = JSON.stringify(w.tg.get(w.gid).sessions) === JSON.stringify([keyOf(s, id)]) && inOf(w, s, id) === true;
    const c = w.tg.create({ title: 'Another', sessions: [spell(id)] }); row.made = JSON.stringify(c.sessions) === JSON.stringify([keyOf(s, id)]);
    o[name] = row;
  }
  const w = world(tag + 'old', opts), key = `claude:${UUID}`; w.tg._state.tasks[w.gid].sessions = [UUID]; await w.press('POST /api/tasks/:id/unbind', at(w, key));   // an older list's entry, its conversation stopped
  o['the bare id of a conversation of Claude Code nobody here has seen'] = { made: JSON.stringify(w.tg.create({ title: 'By a bare id', sessions: [UUID.replace(/^6f/, '7a')] }).sessions) === JSON.stringify([`claude:${UUID.replace(/^6f/, '7a')}`]) };
  o['an older list\'s bare id'] = { gone: w.tg.get(w.gid).sessions.length === 0, mark: (markOf(w, key) || {}).by === 'person' };
  return o;
}
{
  const good = (o) => Object.values(o).every((r) => Object.values(r).every((x) => x === true)), r = await spellings('names');
  ok(good(r), '⑯ a press, an agent\'s add, the members written whole and a new group\'s first members each mean the conversation, by whichever of its names: it leaves, stays out, comes back and stands in the list by its one name', r);
  const red = await spellings('names-red', { TG: storeWith('_named(list) { return memberNames(list, this._nameOf()).list.filter(Boolean); }', '_named(list) { return list.map(String).filter(Boolean); }', 'as-it-was-called') });
  ok(['out', 'agent', 'back', 'whole', 'made'].every((k) => Object.values(red).some((x) => x[k] === false)), '⑯ RED (a list that takes a name as it was called): the hub does not find the member, and a person\'s mark does not meet it', red);
}

// ── ⑰ set aside, and brought back from the archive; a start asked before the press ──────────────────────────────────────
{
  const aside = (tag, TG) => { const w = world(tag, { TG }), s = w.conv('a1', 'Set aside', { into: [w.gid] }), p = w.conv('a2', 'Taken out, then set aside', { into: [w.gid] }), keys = [keyOf(s, 'a1'), keyOf(p, 'a2')]; w.ops.settleBirthGroups(); w.active.clear(); w.tg.unbind(w.gid, keys[1]);
    w.tg.noteArchived([]); w.tg.noteArchived(keys); const o = { setAside: inOf(w, s, 'a1') }; w.tg.noteArchived([]); return { ...o, back: inOf(w, s, 'a1'), byAPerson: inOf(w, p, 'a2') }; };
  const r = aside('aside'), red = aside('aside-red', storeWith('if (Array.isArray(list)) this._liftUnarchived(now, whose, as);', '', 'the-archive-keeps-it'));
  ok(JSON.stringify(r) === '{"setAside":false,"back":true,"byAPerson":false}' && red.back === false, '⑰ one set aside is out of the group it was started in, and in again once it is brought back; one a person took out stays out (RED: a mark the archive never takes back)', { r, red });
  const waited = (tag, OPS) => { const w = world(tag, { OPS }), s = w.conv('q1', 'Its start waited for a place', { into: [w.gid] }), now = Date.now(); s._birthBind = null; w.tg.unbind(w.gid, keyOf(s, 'q1'), { by: 'agent' }); s._startAskedAt = now - 5000; s.createdAt = now + 5000; s._birthBind = { groupId: w.gid, groupIds: [w.gid], by: null }; w.ops.settleBirthGroups(); return w.listed(s, 'q1'); };
  ok(waited('waited') === false && waited('waited-red', opsWith('{ start: first ? first.asked : startAskedAt(s),', '{ start: Number(s.createdAt) || null,', 'when-it-was-made')) === true, '⑰ a start asked before the press and registered after it does not undo the press (RED: judged by when it was registered)', {});
  const made = text('src/ws-create.js'), stamp = made.indexOf('_startAskedAt: (held && held.askedAt) || null,'), taken = made.indexOf('askedAt: Date.now() }'); ok(stamp > 0 && taken > 0 && made.indexOf('_startAskedAt', stamp + 20) === made.lastIndexOf('_startAskedAt') && /const held = \{ release: null, unstarted: null, takeBack: null, linkBack: null, askedAt: Date\.now\(\) \};/.test(made), '⑰ …and the create stamps the time it ARRIVED on the session it registers', { stamp, taken });
}

// ── ⑱ a resumed conversation and the group's defaults ───────────────────────────────────────────────────────────────────
{
  const src = text('src/ws-create.js'), line = (/^\s*const groupName = (.*);$/m.exec(src) || [])[1], nameFor = (data) => new Function('data', 'backend', `return (${line});`)(data, data.backend || 'claude');
  const asks = [...src.matchAll(/\{ (\.\.\.groupName, )?cwd, hostId: data\.hostId \|\| null, initialGroupId: spawnGroups\[0\]/g)];
  const w = world('defaults'), dir = path.join(ROOT, 'defaults-row'); fs.mkdirSync(dir, { recursive: true }); w.tg.update(w.gid, { ctx: [{ path: dir, tags: ['discover'] }] }); const s = w.conv('z1', 'Resumed here'); s.cwd = dir;
  for (let i = 0, p; i < 20 && (p = w.tg.membershipRead({ sessionKey: keyOf(s, 'z1'), cwd: dir, hostId: null })); i++) await p;
  const asked1 = (data) => w.tg.memberIds({ ...nameFor(data), cwd: dir, hostId: null, initialGroupId: null, initialGroupIds: [] }).includes(w.gid), was = asked1({ resume: true, resumeId: 'c-z1' }); w.tg.unbind(w.gid, keyOf(s, 'z1'));
  ok(!!line && asks.length === 7 && asks.every((m) => m[1]) && was === true && asked1({ resume: true, resumeId: 'c-z1' }) === false && asked1({ resume: true, resumeId: 'c-z1', fork: true }) === true && asked1({}) === true,
    '⑱ a conversation a person took out, resumed in a folder of the group, gets none of the group\'s defaults: each of the start\'s seven asks names it (CONTROL: a fork of it and a new one in that folder are in)', { line, asks: asks.length, unnamed: asks.filter((m) => !m[1]).length, was });
}

// ── ⑲ the lists written before this release (主开发 r15938): after the one-shot repair a list says what the board showed before it ──
{
  const G = 'T-old1', H = 'T-old2', P = 'claude:c-person', rec = (sock, o) => [`${sock}.json`, JSON.stringify({ webuiSessionId: 'sess-' + sock.slice(3), backend: 'claude', ...o })];
  const RECORDS = [rec('cw-1-1', { claudeSessionId: 'c-one', taskId: G, taskIds: [G] }), rec('cw-2-2', {}), rec('cw-3-3', { claudeSessionId: 'c-three' }), rec('cw-4-4', { claudeSessionId: 'c-four', backendSessionId: 'c-four', taskId: G }), rec('cw-5-5', { claudeSessionId: 'c-one', forkRequested: true, forkSourceId: 'c-one', taskId: G }),
    rec('cw-6-6', { backend: 'codex', backendSessionId: 'c-six' }), rec('cw-7-7', { taskId: G }), ['cw-8-8.json', '{ torn'],
    ['cw-10-10.json.orphan', JSON.stringify({ webuiSessionId: 'sess-10-10', backend: 'claude', claudeSessionId: 'c-ten', host: 'h1', taskId: G })], ['cw-6-6.json.orphan', JSON.stringify({ webuiSessionId: 'sess-6-6', backend: 'claude', claudeSessionId: 'c-of-an-older-run', taskId: G })]];   // another machine still holds the first; the second is an older record of one that runs
  // in one group: a bare id and the full name of one conversation; a bare id alone (a known one, one by its form, one nobody can name); a session's name while it has no id, one that has
  // an id now, one of a fork, one with no record; the same conversation in by a session's name, and taken out under its own id by the release (which left nothing behind)
  const LIST = [UUID, P, 'c-person', 'claude:c-one', 'c-six', 'nobody', 'claude:sess-2-2', 'claude:sess-3-3', 'claude:sess-5-5', 'claude:sess-9-9', 'webui:sess-6-6'];
  const listsOf = (doc) => JSON.stringify(Object.values(doc.tasks).map((t) => [t.id, t.sessions, t.left || []]));   // (a load of the store fills in more than the lists)
  const store = () => ({ version: 1, tasks: { [G]: { id: G, title: 'Old', createdAt: 1, updatedAt: 1, sessions: LIST, ctx: [], backlog: [], progress: [] }, [H]: { id: H, title: 'By its full name', createdAt: 2, updatedAt: 2, sessions: [`claude:${UUID}`], ctx: [], backlog: [], progress: [] } } });
  const instance = (tag, doc = store(), more = []) => { const root = path.join(ROOT, tag), data = path.join(root, 'data'); fs.mkdirSync(path.join(data, 'session-meta'), { recursive: true }); fs.writeFileSync(path.join(data, 'task-groups.json'), JSON.stringify(doc)); for (const [n, t] of [...RECORDS, ...more]) fs.writeFileSync(path.join(data, 'session-meta', n), t); return { root, data }; };
  const ROWS = [['claude', UUID], ['claude', 'c-person'], ['claude', 'c-one', 'sess-1-1'], ['codex', 'c-six', 'sess-6-6'], ['claude', 'sess-2-2', 'sess-2-2'], ['claude', 'c-three', 'sess-3-3'], ['claude', 'c-four', 'sess-4-4'], ['claude', 'c-one', 'sess-5-5'], ['claude', 'sess-7-7', 'sess-7-7']].map(([b, id, webuiId = null]) => ({ sessionKey: `${b}:${id}`, sessionId: id, webuiId, cwd: '/nowhere' }));
  const board = (task, rows = ROWS) => { const p = pageOf(pageSrc); p._tasks = [task]; return rows.map((r) => p._getSessionTaskGroups(r).length === 1); };
  const sessOf = (r) => { const m = r.webuiId ? JSON.parse(RECORDS.find(([n]) => n === `cw-${r.webuiId.slice(5)}.json`)[1]) : {}, own2 = m.backendSessionId || m.claudeSessionId || (r.webuiId ? null : r.sessionId); return { backend: r.sessionKey.split(':')[0], claudeSessionId: own2, backendSessionId: own2, _begunId: own2, cwd: '/nowhere', host: null, _initialGroupId: m.taskId || null, _initialGroupIds: spawnGroupIds(m), _forkRequested: !!m.forkRequested, _forkSourceId: m.forkSourceId, forkedFrom: [] }; };
  /** the board before, the hub after (the index and the walk), each row; `road`: through the live store, or the file alone */
  const MIGRATION = (rootDir, tasks) => require('../src/server/migrations.js').create({ rootDir, serverNotice() { }, tasks }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names');
  const run = async (tag, { TG = TaskGroupManager, MIG = require('../src/server/migrations.js'), live = true, twice = false } = {}) => {
    const { root, data } = instance(tag), was = board(store().tasks[G]), active = new Map(ROWS.filter((r) => r.webuiId).map((r) => [r.webuiId, sessOf(r)])), make = () => new TG({ dataDir: data, homeDir: path.join(ROOT, tag + '-home'), ...TGW.memberNames(active, keyOf), onChange() { } });
    let tm = live ? make() : null; const go = () => MIG.create({ rootDir: root, serverNotice() { }, tasks: tm }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run(), cl = console.log; console.log = () => { };
    let rep, again = null; try { rep = await go(); if (twice) again = await go(); } finally { console.log = cl; }
    const onDisk = JSON.parse(fs.readFileSync(path.join(data, 'task-groups.json'), 'utf8')).tasks[G]; tm = tm || make();
    const w = { tg: tm, gid: G }, hub = ROWS.map((r) => inOf(w, r.webuiId ? active.get(r.webuiId) : sessOf(r), r.webuiId || r.sessionId)), aside = path.join(data, 'archive', 'task-group-member-names.json');
    return { was, now: board(tm.list().find((g) => g.id === G), ROWS.map((r) => ({ ...r, early: r.webuiId ? earlyOf(sessOf(r)) : null }))), hub, rep, again, list: onDisk.sessions, marks: (onDisk.left || []).map((m) => `${m.k} ${m.by}`), aside: fs.existsSync(aside) ? JSON.parse(fs.readFileSync(aside, 'utf8')) : null, tm, active };
  };
  //          the bare one, the full one, one, codex's bare one, no id yet, has an id now, started and not listed, the fork, started and no id yet
  const SHOWN = [true, true, true, true, true, false, false, true, false], AFTER = SHOWN.map((x, i) => (i === 8 ? true : x));   // the last: its own start brings it, as before: it has no id a list could hold
  const NAMES = [`claude:${UUID}`, P, 'claude:c-one', 'codex:c-six', 'nobody', 'webui:sess-2-2', 'claude:sess-9-9'], GONE = ['claude:sess-3-3', 'claude:sess-5-5', 'webui:sess-6-6'];
  const COUNTS = { groups: 1, named: 4, gone: 3, unnamed: 2, out: 2, followed: 0, records: 8, torn: 1 };
  for (const [road, live] of [['through the live store', true], ['over the file, with no hub', false]]) {
    const r = await run('old-' + live, { live, twice: true }), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    ok(same(r.was, SHOWN) && same(r.now, AFTER) && same(r.hub, AFTER), `⑲ ${road}: a list of every spelling — the board draws each row as before, and the hub says now what the board says (the index and the walk); one started here a moment ago is in on both`, { was: r.was, now: r.now, hub: r.hub });
    ok(same(r.list, NAMES) && same(r.marks, ['claude:c-four update', 'claude:c-ten update']) && same(r.aside, { [G]: GONE }) && same(r.rep, { ...COUNTS, via: live ? 'store' : 'file' }), `⑲ ${road}: each entry by its one name, once; what showed nobody is kept aside, not lost; what nobody can name stays; one started there and not listed is out of that start`, { list: r.list, marks: r.marks, aside: r.aside, rep: r.rep });
    ok(r.again.groups === 0 && r.again.gone === 0, `⑲ ${road}: run again it changes nothing`, r.again);
  }
  // nobody the board showed as out comes in by it, whatever is done next: the one whose session has an id now, by an ordinary write of the whole list
  const r = await run('old-after'); r.tm.update(G, { sessions: [...r.tm.get(G).sessions] }); const three = r.active.get('sess-3-3');
  ok(inOf({ tg: r.tm, gid: G }, three, 'sess-3-3') === false && inOf({ tg: r.tm, gid: G }, r.active.get('sess-4-4'), 'sess-4-4') === false, '⑲ …and the next write of that list brings in neither of the two the board showed as out', {});
  { const c = r.tm.bind(G, 'claude:c-four', { by: 'agent' }); ok(c.sessions.includes('claude:c-four'), '⑲ …while anyone who adds one of them again has it in: no person took it out', {}); }
  const asStart = await run('old-red-1', { TG: rulesWith("m = leftWith(left, [...shownOut], { by: 'update', at })", "m = leftWith(left, [], { by: 'update', at })", 'the-start-is-forgotten') });
  ok(asStart.now[6] === false && asStart.hub[6] === true, '⑲ RED (a repair of the names alone): whoever was taken out before this release is still counted in by its start, while the board shows it out', { now: asStart.now, hub: asStart.hub });
  const allNamed = await run('old-red-2', { TG: rulesWith('if (r && (early ? r.key && !r.borrowed : r.key || r.borrowed)) { gone.push(v); continue; }', 'if (r && r.key) { if (!out.includes(r.key)) out.push(r.key); continue; }', 'every-name-is-a-member') });
  ok(allNamed.was[5] === false && allNamed.now[5] === true, '⑲ RED (a session\'s name read as the id it got since): one the board showed as out comes in', { was: allNamed.was, now: allNamed.now });
  const untouched = instance('old-as-it-is'), tm0 = new TaskGroupManager({ dataDir: untouched.data, homeDir: path.join(ROOT, 'old-as-it-is-home'), onChange() { } }), bareHub = inOf({ tg: tm0, gid: G }, sessOf(ROWS[0]), ROWS[0].sessionId);
  ok(bareHub === false && board(tm0.list().find((g) => g.id === G))[0] === true, '⑲ RED (no repair): a conversation of the old session groups is on the board and nowhere on the hub', { bareHub });
  // the repair reads its records off the loop: whoever is added meanwhile is judged by the list as it is when they are read
  { const { root, data } = instance('old-meanwhile'), tm = new TaskGroupManager({ dataDir: data, homeDir: path.join(ROOT, 'old-meanwhile-home'), onChange() { } }), cl = console.log; console.log = () => { }; try { const p = MIGRATION(root, tm).run(); tm.bind(G, 'claude:c-four'); await p; } finally { console.log = cl; }
    const t = tm.get(G); ok(t.sessions.includes('claude:c-four') && t.left.map((m) => m.k).join() === 'claude:c-ten' && t.sessions.includes(`claude:${UUID}`), '⑲ one a person adds while the records are being read is in, not marked out', { list: t.sessions, left: t.left }); }
  /** the repair over the live store of `inst`, by `MIG` (a copy) → { tm, rep, list, marks }; `at(tm)`: done while it reads */
  const repaired = async (inst, tag, { MIG = require('../src/server/migrations.js'), at = null, active = new Map(), TG = TaskGroupManager, more = {} } = {}) => {
    const tm = new TG({ dataDir: inst.data, homeDir: path.join(ROOT, tag + '-home'), ...TGW.memberNames(active, keyOf), onChange() { } }), cl = console.log; let rep; console.log = () => { };
    try { const p = MIG.create({ rootDir: inst.root, serverNotice() { }, tasks: tm, ...more }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run(); if (at) await at(tm, p); rep = await p; } finally { console.log = cl; }
    const t = tm.get(G); return { tm, rep, list: t.sessions, marks: t.left.map((m) => `${m.k} ${m.by}`) };
  };
  const migWith = (a, b, tag) => CUT.load('src/server/migrations.js', anchored(text('src/server/migrations.js'), a, b, tag), tag);
  // a resume gave a member a new id before the lists followed one: the record names the id it was copied from. A fork of a member is another conversation
  { const more = [rec('cw-21-21', { claudeSessionId: 'c-copy', copiedFrom: ['c-older', 'c-person'], taskId: G }), rec('cw-22-22', { claudeSessionId: 'c-fork', forkRequested: true, forkSourceId: 'c-person', forkedFrom: ['c-person'], taskId: G })];
    const now = await repaired(instance('old-copied', store(), more), 'old-copied'), red = await repaired(instance('old-copied-red', store(), more), 'old-copied-red', { TG: rulesWith("((r.was || []).some((w) => ids.has(w)) ? followed : shownOut).add(r.key)", 'shownOut.add(r.key)', 'its-earlier-id-unread') });
    ok(now.list.includes('claude:c-copy') && now.list.includes(P) && now.rep.followed === 1 && !now.marks.some((m) => m.startsWith('claude:c-copy')) && !now.list.includes('claude:c-fork') && now.marks.includes('claude:c-fork update') && red.marks.includes('claude:c-copy update'),
      '⑲ a member whose resume gave it a new id before the lists followed one is on the list by the id it has; a fork of that member, not listed, is out of its start (RED: nobody took it out, and it is out)', { now, red: red.marks }); }
  // the restore runs beside the repair: a record listed as a running one is another machine's when it is read
  { const read = fs.promises.readFile, moved = async (tag, opts) => { const inst = instance(tag); fs.promises.readFile = async function (f, ...a) { if (String(f).endsWith('cw-4-4.json') && fs.existsSync(f)) fs.renameSync(f, f + '.orphan'); return read.call(fs.promises, f, ...a); }; try { return await repaired(inst, tag, opts); } finally { fs.promises.readFile = read; } };
    const now = await moved('old-moved'), red = await moved('old-moved-red', { MIG: migWith("return t === null && f.endsWith('.json') ? read(f + '.orphan') : t;", 'return t;', 'the-orphan-unread') });
    ok(now.marks.includes('claude:c-four update') && now.rep.records === COUNTS.records && !red.marks.includes('claude:c-four update'), '⑲ a record the restore sets aside for another machine while the repair reads: read under its other name (RED: missed, its conversation stays in a group the board showed it outside of)', { now, red: red.marks }); }
  // the job of a stopped conversation is judged by the groups that one was started in: its own record of them
  { const jobs = [{ id: 'jb-1', owner: { conversation: { id: 'c-stopped' }, initialGroupIds: [G] } }, { id: 'jb-2', owner: { conversation: { id: 'c-six' }, initialGroupIds: [G] } }, { id: 'jb-3', owner: { conversation: { id: 'c-elsewhere' }, initialGroupIds: [] } }, { id: 'jb-4', owner: null }, { id: 'jb-5', owner: { conversation: { id: 'c-replaced' }, initialGroupIds: [G] } }, { id: 'jb-6', owner: { conversation: { id: 'c-before-six' }, initialGroupIds: [G] } }];
    const more = [rec('cw-23-23', { claudeSessionId: 'c-person', copiedFrom: ['c-replaced'], taskId: G }), rec('cw-27-27', { backend: 'codex', backendSessionId: 'c-six', copiedFrom: ['c-before-six'], taskId: G })];   // the member's record says which id it had before
    const withJobs = (tag) => { const inst = instance(tag, store(), more); fs.writeFileSync(path.join(inst.data, 'jobs.json'), JSON.stringify(jobs)); return inst; }, may = (r, cid) => stoppedOwnerGroupIds(r.tm, cid, { cwd: '/nowhere', hostId: null, initialGroupIds: [G] }).includes(G);
    const now = await repaired(withJobs('old-jobs'), 'old-jobs'), red = await repaired(withJobs('old-jobs-red'), 'old-jobs-red', { MIG: migWith('return { records: [...records.values(), ...owners], torn, jobs', 'return { records: [...records.values()], torn, jobs', 'the-jobs-owners-unread') });
    ok(may(now, 'c-stopped') === false && may(now, 'c-six') === true && now.marks.includes('claude:c-stopped update') && !now.marks.some((m) => m.includes('c-six') || m.includes('elsewhere')) && now.rep.records === COUNTS.records + 6 && may(red, 'c-stopped') === true,
      '⑲ the job of a conversation that is stopped and was taken out before this release has nothing of the group; one whose owner is a member keeps it (RED: the owner\'s start still counts for the job)', { marks: now.marks, rep: now.rep, red: may(red, 'c-stopped') });
    const byId = await repaired(withJobs('old-jobs-by-id'), 'old-jobs-by-id', { TG: storeWith('const later = laterSeed(this._state.later, records, all, at), plan', 'const later = { map: null, moved: false }, plan', 'an-earlier-id-is-nobody') }), named = await repaired(withJobs('old-jobs-marked'), 'old-jobs-marked', { TG: rulesWith('const key = laterName(later, nameOf(r.bare) || `claude:${r.bare}`, r.at), c =', 'const key = nameOf(r.bare) || `claude:${r.bare}`, c =', 'a-member-marked') });
    ok(may(now, 'c-replaced') === true && !now.marks.some((m) => m.includes('replaced')) && may(byId, 'c-replaced') === false && byId.marks.includes('claude:c-replaced update') && named.marks.includes('claude:c-replaced update'), '⑲ a job keeps the id its owner had: where the list names that conversation by the id a resume gave it since, the owner is a member and its job keeps the group (RED: the earlier id is on no list, and the job has nothing of the group)', { marks: now.marks, red: byId.marks });
    const claudes = await repaired(withJobs('old-jobs-program'), 'old-jobs-program', { TG: rulesWith("add(w.includes(':') ? w : r.key.slice(0, r.key.indexOf(':') + 1) + w);", ';', 'an-earlier-id-by-claude-s-name') });
    ok(may(now, 'c-before-six') === true && !now.marks.some((m) => m.includes('before-six')) && claudes.marks.includes('claude:c-before-six update'), '⑲ …for every program alike: the earlier id of a Codex conversation is Codex\'s (RED: taken for Claude Code\'s, it is nobody\'s, marked out, and a person is told of a job that lost nothing)', { marks: now.marks, red: claudes.marks });
    const torn = withJobs('old-jobs-torn'); fs.writeFileSync(path.join(torn.data, 'jobs.json'), '[{ torn'); let said = null; try { await repaired(torn, 'old-jobs-torn'); } catch (e) { said = e.code; }
    ok(said === 'migration-input-unread' && listsOf(JSON.parse(fs.readFileSync(path.join(torn.data, 'task-groups.json'), 'utf8'))) === listsOf(store()), '⑲ …and a jobs file that is there and does not read: refused by name, the lists as they were', { said }); }
  // the pass that moves a landed session's entry to its id runs every few seconds: while the repair reads, it waits, for the repair says which entries showed nobody
  { const ran = async (tag, TG) => { const three = sessOf(ROWS[5]), active = new Map([['sess-3-3', three]]), list = { ...store() }; list.tasks[G].sessions = ['webui:sess-3-3', P]; let during = null, ops = null;
      const r = await repaired(instance(tag, list), tag, { active, TG, at: (tm) => { ops = require('../src/server/conversation-ops.js').forDeps({ tasks: tm, activeSessions: active, getSessionKey: (s) => (idOf(s) ? keyOf(s) : null) }); ops.settleBirthGroups(); during = [...tm.get(G).sessions]; } });
      ops.settleBirthGroups(); return { during, list: r.list, end: r.tm.get(G).sessions, gone: r.rep.gone }; };
    const now = await ran('old-settle', TaskGroupManager), red = await ran('old-settle-red', storeWith('isRepairing() { return !!this._repairOwes; }', 'isRepairing() { return false; }', 'nobody-waits'));
    ok(JSON.stringify(now) === JSON.stringify({ during: ['webui:sess-3-3', P], list: [P], end: [P], gone: 1 }) && red.end.includes('claude:c-three'), '⑲ an entry by a session\'s name whose conversation has an id since then showed nobody: the pass over the live sessions waits for the repair, and brings nobody in (RED: a pass that does not wait names it, and it is a member)', { now, red }); }
  // one started a moment before the update has its id while the repair reads, and its start's own add is still to come: that add decides
  { const ran = async (tag, TG) => { const s = { ...sessOf(ROWS[6]), createdAt: Date.now() - 60000, _birthBind: { groupId: G, groupIds: [G], by: null } }, active = new Map([['sess-4-4', s]]), r = await repaired(instance(tag), tag, { active, TG }), marks = r.marks;
      require('../src/server/conversation-ops.js').forDeps({ tasks: r.tm, activeSessions: active, getSessionKey: (x) => (idOf(x) ? keyOf(x) : null) }).settleBirthGroups(); return { marked: marks.includes('claude:c-four update'), listed: r.tm.get(G).sessions.includes('claude:c-four') }; };
    const now = await ran('old-owed', TaskGroupManager), red = await ran('old-owed-red', storeWith('repairedMembers(t, { records, nameOf, at, owed, later: later.map })', 'repairedMembers(t, { records, nameOf, at, later: later.map })', 'nobody-is-owed'));
    ok(JSON.stringify([now, red]) === '[{"marked":false,"listed":true},{"marked":true,"listed":false}]', '⑲ a conversation whose id landed while the repair read, its start\'s own add still to come, gets no mark and is in once that add lands (RED: marked out, its add refused)', { now, red }); }
  // an id that changed before the lists followed one, and only THEN the removal: the record names the id of before, and the job made under it goes with the conversation
  { const from = Date.now(), learned = (t) => (t >= from && t <= Date.now() ? 'then' : t), more = [rec('cw-24-24', { claudeSessionId: 'c-person', copiedFrom: ['c-before'], taskId: G })], ran = async (tag, opts) => { const r = await repaired(instance(tag, store(), more), tag, opts), by = r.tm.ownersNow([{ id: 'c-before', at: 0 }])[0].by || [], job = () => stoppedOwnerGroupIds(r.tm, 'c-before', { cwd: '/nowhere', hostId: null, initialGroupIds: [G] }).includes(G), was = job(); r.tm.unbind(G, P); return [was, job(), by.map(([k, t]) => `${k} ${t}`).join()]; };
    const now = await ran('old-earlier'), red = await ran('old-earlier-red', { TG: storeWith('const later = laterSeed(this._state.later, records, all, at), plan', 'const later = { map: null, moved: false }, plan', 'the-records-unasked') }), byFile = instance('old-earlier-file', store(), more), cl = console.log; console.log = () => { };
    try { await MIGRATION(byFile.root, null).run(); } finally { console.log = cl; } const kept = JSON.parse(fs.readFileSync(path.join(byFile.data, 'task-groups.json'), 'utf8')).later;
    for (const e of Object.values(kept || {}).flat()) e[2] = learned(e[2]);
    ok(JSON.stringify([now, red]) === '[[true,false,"c-person 0"],[true,true,""]]' && JSON.stringify(kept) === '{"claude:c-before":[["claude:c-person",0,"then"]]}', '⑲ a member whose id changed before this release, taken out after it: the job made under the id of before goes with it, for the repair reads that id from the record, and keeps when it learned of it, by either road; the change is told by the earliest it can have come (a record that keeps no time: 0) (RED: it keeps the group)', { now, red, kept }); }
  // an id that changes WHILE the records are read: the record says the old one, and whoever the board showed as out is out by the id it has
  { const ran = (tag, TG) => repaired(instance(tag), tag, { TG, at: (tm) => { tm.rekeyConversation('claude:c-four', 'claude:c-four-b').tell(); } }), now = await ran('old-moves'), red = await ran('old-moves-red', storeWith('for (const [from, to] of this._repairMoved || []) records =', 'for (const [from, to] of []) records =', 'the-moves-unread'));
    const outNow = (r) => !r.tm.memberIds({ sessionKey: 'claude:c-four-b', cwd: '/nowhere', hostId: null, initialGroupIds: [G] }).includes(G);
    ok(now.marks.includes('claude:c-four-b update') && !now.marks.some((m) => m.startsWith('claude:c-four ')) && outNow(now) && red.marks.includes('claude:c-four update') && !outNow(red), '⑲ an id that changes while the records are read: the conversation the board showed as out is out by its new id (RED, judged by the record alone: the mark names the old id, and the conversation is in)', { now: now.marks, red: red.marks }); }
  // the jobs the repair took their group's access from are told ONCE, where a person reads (主开发 r16098 (c))
  { const dir = path.join(ROOT, 'old-told-row'), owner = (id, more = {}) => ({ conversation: { id }, initialGroupIds: [G], ...more }); fs.mkdirSync(path.join(dir, 'in'), { recursive: true });
    const JOBS = [{ id: 'jb-1', name: 'The nightly look', kind: 'cron', state: 'scheduled', owner: owner('c-stopped', { initialGroupIds: [G, H] }) }, { id: 'jb-2', name: 'A run of it', cronParent: 'jb-1', state: 'up', owner: owner('c-stopped') }, { id: 'jb-3', name: 'Long over', kind: 'task', state: 'done', owner: owner('c-stopped') }, { id: 'jb-4', name: 'A member\'s', kind: 'service', state: 'up', owner: owner('c-six') }, { id: 'jb-5', name: 'In by its folder', kind: 'service', state: 'up', owner: owner('c-folder', { cwd: path.join(dir, 'in') }) }, { id: 'jb-6', name: 'Coming back', kind: 'service', state: 'down', desiredUp: true, owner: owner('c-another') }, { id: 'jb-7', name: 'Cut by the update', kind: 'task', state: 'interrupted', runs: [{ cause: 'update_window' }], owner: owner('c-another') }, { id: 'jb-8', name: 'Cut before it', kind: 'task', state: 'interrupted', runs: [{ cause: 'update_window' }, { cause: 'stopped' }], owner: owner('c-another') }];
    const SHAPE = 'gh' + 'p_' + 'Ab1Cd2'.repeat(6), { JobManager } = require('../src/jobs.js'), engineOf = (dataDir) => Object.assign(Object.create(JobManager.prototype), { d: { dataDir, log() { } } });
    const { UserTodoManager } = require('../src/user-todos.js'), list = () => { const d = store(); d.tasks[G].ctx = [{ path: dir, tags: ['discover'] }]; return d; };
    const told = async (tag, jobs, { MIG, held = false, engine = true } = {}) => { const inst = instance(tag, list()); fs.writeFileSync(path.join(inst.data, 'jobs.json'), JSON.stringify(jobs)); const todos = new UserTodoManager({ dataDir: inst.data, expirySweepMs: 0 }), mine = () => todos.itemsWithKeyPrefix('2026-12-task-group-member-names'), o = {}, more = { userTodos: todos, ...(engine ? { jobsEngine: () => engineOf(inst.data) } : {}) };
      try { if (held) { todos._unread = { file: 'user-todos.json', code: 'x', why: 'x', at: 1 }; try { await repaired(inst, tag, { MIG, more }); } catch (e) { o.refused = e.code; } todos._unread = null; }
        await repaired(inst, tag, { MIG, more }); o.first = mine().map((i) => i.text.replace(/^.*: /, '') + ' ' + i.i18n.detail.filter((l) => l.params).map((l) => `${l.params.job} — ${l.params.group}`).join(' / ')).join(' + ');
        for (const i of mine()) todos.setStatus(i.id, 'dismissed', 'user'); await repaired(inst, tag, { MIG, more }); o.again = mine().map((i) => i.status).join(); return o; } finally { try { todos.stop(); } catch { } } };
    const LINE = '3 The nightly look — Old, By its full name / Coming back — Old / Cut by the update — Old', now = await told('old-told', JOBS), none = await told('old-told-none', JOBS.slice(3, 5)), later = await told('old-told-later', JOBS, { held: true });
    const unsaid = await told('old-told-red', JOBS, { MIG: migWith('const jobsOut = live ? await sayJobsOut(tm, jobs) : 0;', 'const jobsOut = 0;', 'nobody-told') }), twice = await told('old-told-red-2', JOBS, { MIG: migWith(' || []).length) return n;', ' || []).length < 0) return n;', 'told-again') });
    ok(JSON.stringify(now) === JSON.stringify({ first: LINE, again: 'dismissed' }) && JSON.stringify(none) === '{"first":"","again":""}' && JSON.stringify(later) === JSON.stringify({ refused: 'todos-unread', first: LINE, again: 'dismissed' }), '⑲ the jobs that lost their group\'s access by the repair are one item in For you, by their own names: each once with all its groups, those that run or will run again, not a member\'s, not one in by its folder; nothing marked, nothing said; closed, it stays closed; For you unread, it is told once it reads', { now, none, later });
    ok(unsaid.first === '' && twice.again === 'open', '⑲ RED: nobody is told; an item the person closed comes back', { unsaid, twice });
    const secret = [{ ...JOBS[5], name: `look ${SHAPE} up` }], masked = await told('old-told-name', secret), byId = await told('old-told-id', secret, { engine: false }), raw = await told('old-told-name-red', secret, { MIG: migWith('String(called(x.job) || x.job.id)', 'String(x.job.name || x.job.id)', 'the-name-as-it-is') });
    ok(masked.first.startsWith('1 look ') && !masked.first.includes(SHAPE.slice(0, 12)) && byId.first === '1 jb-6 — Old' && raw.first.includes(SHAPE), '⑲ …a job is named there as a person reads its name everywhere, through the engine\'s one accessor: what has a secret\'s shape in it is not shown, and with no engine it is named by its id (RED: the name as the file holds it)', { masked, byId, raw: raw.first.length }); }
  // every start's bind waits for the repair: a disk that never answers holds it no longer than the bound, and what it reads later moves nothing (主开发 r16098 (i))
  { const read = fs.promises.readFile, ran = async (tag, { MIG = require('../src/server/migrations.js'), TG = TaskGroupManager, hangs = true } = {}) => { const inst = instance(tag), armed = [], s = { ...sessOf(ROWS[6]), createdAt: Date.now(), _birthBind: { groupId: G, groupIds: [G], by: null } }, active = new Map([['sess-4-4', s]]), o = {}; let go = null, saidBy = null;
      const later = new Promise((r) => { go = r; }), turns = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r)); }, disk = new Promise(() => { }); if (hangs) fs.promises.readFile = async function (f, ...a) { if (String(f).endsWith('cw-1-1.json')) await later; return read.call(fs.promises, f, ...a); };
      const tm = new TG({ dataDir: inst.data, homeDir: path.join(ROOT, tag + '-home'), ...TGW.memberNames(active, keyOf), onChange() { } }), ops = require('../src/server/conversation-ops.js').forDeps({ tasks: tm, activeSessions: active, getSessionKey: (x) => (idOf(x) ? keyOf(x) : null) }), cl = console.log; console.log = () => { }; if (!hangs) tm.persisted = () => disk;
      try { MIG.create({ rootDir: inst.root, serverNotice() { }, tasks: tm, timers: { setTimeout: (fn) => { armed.push(fn); return 1; }, clearTimeout() { } } }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run().catch((e) => { saidBy = e.code; }); ops.settleBirthGroups(); o.waits = !!s._birthBind;
        if (hangs) { for (let i = 0; i < 200 && !armed.length; i++) await new Promise((r) => setImmediate(r)); for (const fn of armed) fn(); await turns(); } else { for (let i = 0; i < 5000 && tm.get(G).sessions[0] === UUID; i++) await new Promise((r) => setTimeout(r, 1)); await turns(); }
        o.bound = tm.get(G).sessions.includes('claude:c-four'); const list = JSON.stringify(tm.get(G).sessions); go(); if (hangs) for (let i = 0; i < 5000 && tm.isRepairing(); i++) await new Promise((r) => setTimeout(r, 1)); await turns(); o.later = JSON.stringify(tm.get(G).sessions) === list; o.said = saidBy; return JSON.stringify(o); } finally { console.log = cl; fs.promises.readFile = read; } };
    const now = await ran('old-hangs'), red = await ran('old-hangs-red', { MIG: migWith("within(sessionNames(), RECORDS_BOUND_MS, 'the reading of the session records')", 'sessionNames()', 'no-bound-on-the-read') });
    ok(now === '{"waits":true,"bound":true,"later":true,"said":"migration-input-unread"}' && JSON.parse(red).bound === false, '⑲ a start\'s bind waits while the repair reads; a disk that never answers is given up on by name, the bind lands, and what comes home later moves nothing (RED, no bound: the bind waits for good)', { now, red });
    const slow = await ran('old-lands', { hangs: false }), slowRed = await ran('old-lands-red', { hangs: false, TG: storeWith('    this.repairEnds();   // the lists say it now', '    // the lists say it now', 'waits-for-the-disk') });
    ok(JSON.parse(slow).bound === true && JSON.parse(slowRed).bound === false, '⑲ …and once the lists are put right the bind lands, before the disk has them (RED: it waits for the disk)', { slow, slowRed }); }
  // …and ITS END IS TOLD ON EVERY ROAD OUT (主开发 r16944), for a job's door says «two minutes at most» meanwhile (⑨): the records cannot be read; the disk never answers and the bound is reached; a step behind
  // the read fails. Each time the door answers again, and what stayed open is judged again, once
  { const GH = require('../src/server/groups-hold.js'), door0 = require('../src/server/connection-door.js'), { ExitProxyManager } = require('../src/exit-proxy.js'), read = fs.promises.readFile, JOB = { id: 'j-out', state: 'up', owner: { conversation: { id: 'c-four' }, sessionId: 'gone', sessionCreatedAt: 1 } }, runs = (own) => ({ backend: 'claude', claudeSessionId: own, backendSessionId: own, createdAt: 9 }), another = runs('c-another'), act = new Map([['s-9', runs('c-four')]]);
    const ends = async (road, tag, MIG = require('../src/server/migrations.js')) => { const inst = instance(tag), armed = [], told = [], cl = console.log; let all = null, said = null;
      const tm = new TaskGroupManager({ dataDir: inst.data, homeDir: path.join(ROOT, tag + '-home'), ...TGW.memberNames(new Map(), keyOf), onChange() { if (all) told.push(all()); } }), door = door0.create({ activeSessions: act, getJobs: () => ({ ready: true, jobByToken: () => JOB }) });
      GH.setHeld(() => tm.isHeldUnread()); GH.setLearning(() => tm.isRepairing()); GH.setOwnerNow(TGW.ownerIn(tm, act)); if (road === 'fails behind it') tm.repairMemberNames = async () => { throw Object.assign(new Error('the suite\'s step that fails'), { code: 'ESTEP' }); };
      const now = () => { const r = door.callerOf({ headers: { authorization: 'Bearer jbt_1' } }); return `${r.id || `${r.code} ${r.httpStatus || ''}`.trim()}, open ${ExitProxyManager.prototype._ownerStill.call({ _jobOf: () => JOB }, JOB.id, another)}`; };
      fs.promises.readFile = async function (f, ...a) { if (String(f).endsWith('cw-1-1.json')) { if (road === 'unread') throw Object.assign(new Error('the suite\'s disk that fails'), { code: 'EIO' }); if (road === 'the bound') await new Promise(() => { }); } return read.call(fs.promises, f, ...a); }; console.log = () => { };
      try { all = now; const run = MIG.create({ rootDir: inst.root, serverNotice() { }, tasks: tm, timers: { setTimeout: (fn) => { armed.push(fn); return 1; }, clearTimeout() { } } }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run().then(() => { said = 'done'; }, (e) => { said = e.code; }), during = now();
        if (road === 'the bound') { for (let i = 0; i < 200 && !armed.length; i++) await new Promise((r) => setImmediate(r)); for (const fn of armed) fn(); } await run; return JSON.stringify({ during, told, after: now(), said }); } finally { console.log = cl; fs.promises.readFile = read; GH.setHeld(null); GH.setLearning(null); GH.setOwnerNow(null); } };
    const LAST = ".finally(() => { if (live && typeof tm.repairEnds === 'function') tm.repairEnds(); })", UNTOLD = migWith(LAST, '', 'its-end-on-one-road-alone'), due = (said) => JSON.stringify({ during: 'unavailable 503, open true', told: ['s-9, open false'], after: 's-9, open false', said }), silent = (said) => JSON.stringify({ during: 'unavailable 503, open true', told: [], after: 'unavailable 503, open true', said }), got = [], red = [];
    for (const [i, road] of ['unread', 'the bound', 'fails behind it'].entries()) { got.push(await ends(road, 'old-end-' + i)); red.push(await ends(road, 'old-end-red-' + i, UNTOLD)); }
    ok(JSON.stringify(got) === JSON.stringify(['migration-input-unread', 'migration-input-unread', 'ESTEP'].map(due)), '⑲ the repair\'s end is told on every road out: records that cannot be read, a disk that never answers (the bound), a step that fails behind the read: a job\'s door answers again, and what stayed open is judged again, once', got);
    ok(JSON.stringify(red) === JSON.stringify(['migration-input-unread', 'migration-input-unread', 'ESTEP'].map(silent)), '⑲ RED (told where the lists were put right alone): on each of the three the door says «two minutes at most» for the hub\'s life, and nobody judges what stayed open', red); }
  // …and what it could not read is not done
  const held = instance('old-unread'); fs.rmSync(path.join(held.data, 'session-meta', 'cw-1-1.json')); fs.mkdirSync(path.join(held.data, 'session-meta', 'cw-1-1.json')); let threw = null;
  try { await require('../src/server/migrations.js').create({ rootDir: held.root, serverNotice() { } }).MIGRATIONS.find((m) => m.id === '2026-12-task-group-member-names').run(); } catch (e) { threw = e.code; }
  ok(threw === 'migration-input-unread' && fs.readFileSync(path.join(held.data, 'task-groups.json'), 'utf8') === JSON.stringify(store()), '⑲ a record that is there and cannot be read: refused by name, the lists as they were, tried again at the next start', { threw });
}

// ── ⑳ the one question, asked by another list (主开发 r15951): taken out, and then the group itself set aside ───────────
{
  const w = world('whole-aside'), s = w.conv('g1', 'Taken out', { into: [w.gid] }), m = w.conv('g2', 'Stays', { into: [w.gid] }); w.ops.settleBirthGroups(); w.tg.unbind(w.gid, keyOf(s, 'g1')); w.tg.update(w.gid, { archived: true });
  const t = w.tg.get(w.gid), g = { id: t.id, sessions: new Set(t.sessions), left: PURE.leftIndex(t.left), dirs: () => [] }, ask = (c, id) => PURE.isMemberOf(g, { keys: [keyOf(c, id)], started: new Set(c._initialGroupIds), cwds: [c.cwd], hostId: null });
  const aside = [inOf(w, s, 'g1'), inOf(w, m, 'g2')], asked2 = [ask(s, 'g1'), ask(m, 'g2')]; w.tg.update(w.gid, { archived: false });
  ok(JSON.stringify([aside, asked2, [inOf(w, s, 'g1'), inOf(w, m, 'g2')]]) === '[[false,false],[false,true],[false,true]]', '⑳ taken out, then the group archived: the index and the walk leave the group out, isMemberOf still says who is of it, and the group brought back has the one member', { aside, asked2 });
  const blind = CUT.load('src/task-membership.js', anchored(text('src/task-membership.js'), 'if (left && !LEFT_START_ONLY.has(left)) return false;\n  if (started && !left) return true;', 'if (started) return true;', 'the marks unread'), 'reads-no-marks').isMemberOf(g, { keys: [keyOf(s, 'g1')], started: new Set(s._initialGroupIds), cwds: [], hostId: null });
  ok(blind === true, '⑳ RED (a question that does not ask who was taken out): the one taken out is of the group again', { blind });
}

report();
