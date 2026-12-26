#!/usr/bin/env node
// test-team-store — WHO LEADS A READY-MADE TEAM IS THE PERSON'S WORD ALONE (src/task-groups.js «A READY-MADE TEAM»; 主开发 r16006 / r16113 M1, M3, S2, lane bl-design).
// A team is an ordinary Task Group and a second one, the lead's place: whoever is in it holds the team's automation key. So every road that writes a group's members,
// its folders, its parents or its life is asked here about both, by the REAL store under the REAL routes, and answers BY NAME with nothing written.
//   ① the roads: a person's and an agent's, a key's, a file's and a backup's, each beside an ordinary group where the same act goes through; each guard beside a copy without it
//   ② the starts: a new conversation that names the lead's place is refused whole, before the spend guard and before anything of it; one brought back, or a copy, goes on without it
//   ③ the team's own door: the lead's place is made once, who leads, the take-back, the key, the name that follows, the end
//   ④ who is a member of the lead's place: whoever is on its list, never by a start, by a folder, or as a copy of the lead; an id change; the archive of the lead
//   ⑤ the page's plan of a copy leaves the lead's place out · ⑥ who writes a member list in the store, by name: a new writer is read the day it is written
// Run: node scripts/test-team-store.mjs
import './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { anchored } from './scratch.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-team-store-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
const { ok, report } = checker(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const STORE = 'src/task-groups.js', WIRING = 'src/server/task-groups-wiring.js', AGENT = 'src/agent-routes.js', OPS = 'src/server/conversation-ops.js', CREATE = 'src/ws-create.js', FORKS = 'src/lib/fork-groups.js';
const { TaskGroupManager, TEAM_REFUSALS } = require('../' + STORE), { setupAgentRoutes } = require('../' + AGENT), TGW = require('../' + WIRING), CO = require('../' + OPS);
const MK = mutantCopies('team-store', REPO), without = (file, anchor, to, name) => MK.load(file, anchored(text(file), anchor, to, name), name);

const keyOf = (s, id) => (s.claudeSessionId ? `${s.backend}:${s.claudeSessionId}` : `webui:${id}`), LEAD = 'claude:c-lead', OTHER = 'claude:c-other';
let made = 0;
/** one world: the real store under the real Task Group routes and agent routes on a stand-in app; a team with its lead and its key, and an ordinary group `gid` */
function world({ TG = TaskGroupManager, WIRE = TGW, AR = setupAgentRoutes, lead = LEAD, key = 'ak-team' } = {}) {
  const tag = `w${++made}`, dataDir = path.join(ROOT, tag), cwd = path.join(ROOT, `${tag}-elsewhere`); for (const d of [dataDir, cwd]) fs.mkdirSync(d, { recursive: true });
  const active = new Map(), routes = {}, told = [], tg = new TG({ dataDir, homeDir: path.join(ROOT, `${tag}-home`), ...TGW.memberNames(active, keyOf), onChange: (ch) => { told.push(...((ch && ch.ids) || [])); } });
  const app = Object.fromEntries(['get', 'post', 'patch', 'delete'].map((m) => [m, (p, h) => { routes[`${m.toUpperCase()} ${p}`] = h; }])); Object.assign(app, { put() { }, use() { } });
  const { convOps } = WIRE.mountRoutes({ app, tasks: tg, taskFanout: { mark: () => ({}), flush: async () => true }, activeSessions: active, sameToken: (a, b) => a === b, serverSetting: () => undefined, sessionStatusKey: keyOf, spendGuard: null });
  const getSessionKey = (s) => (s.claudeSessionId ? `${s.backend}:${s.claudeSessionId}` : null); convOps.provide({ activeSessions: active, getSessionKey });
  AR({ app, activeSessions: active, tasks: tg,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], rekey: () => { }, clear: () => null, setByUser: () => null, setByAgent: () => ({ state: 'working' }), history: () => [] },
    SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' }, userTodos: { rekey: () => { }, forSession: () => [], resolveByAgent: () => null, add: () => ({ id: 'x', text: 'q' }) },
    readUserState: () => ({ sessionConfigs: { 'claude:c-mgr': { groupManager: true } } }), sessionStatusKey: keyOf, serverSetting: (k) => (k === 'agents.allowGroupManagement' ? true : undefined), scheduleCtxSync: () => { }, remoteCtxBaseFor: () => null });
  const conv = (id, { into = [], own = `c-${id}`, more = {} } = {}) => { const s = { agentToken: 'vsst_' + id, backend: 'claude', claudeSessionId: own, backendSessionId: own, cwd, name: id, host: null, mode: 'terminal', createdAt: 1, _initialGroupId: into[0] || null, _initialGroupIds: into, ...more }; active.set(id, s); return s; };
  const press = (route, req = {}) => new Promise((resolve, reject) => {
    let code = 200; const res = { status: (c) => { code = c; return res; }, json: (o) => { resolve({ code, out: o || {} }); return res; }, setHeader: () => res }, h = routes[route]; if (!h) { reject(new Error('no route ' + route)); return; }
    try { const r = h({ headers: {}, query: {}, params: {}, body: {}, get: () => undefined, ...req }, res); if (r && typeof r.catch === 'function') r.catch(reject); } catch (e) { reject(e); }
  });
  const T = tg.create({ title: 'Harbour works' }).id, M = tg.makeLeadPlace(T).id, gid = tg.create({ title: 'An ordinary group' }).id;
  if (key) tg.setTeamKey(M, key); if (lead) tg.setLead(M, lead);
  const mgr = conv('mgr'); conv('lead'); conv('other');
  tg.bind(gid, OTHER); tg.bind(T, OTHER);
  /** a file of a group as VibeSpace writes one, that says nothing of a team */
  const file = (id) => { const f = path.join(dataDir, `${id}.md`); fs.writeFileSync(f, `---\nvibespace_task: ${id}\ntitle: From a file\n---\n\n# From a file\n`); return f; };
  return { tg, T, M, gid, active, press, conv, mgr, told, dataDir, file, as: (s, route, req = {}) => press(route, { ...req, headers: { authorization: 'Bearer ' + s.agentToken } }), state: () => JSON.stringify(tg._state.tasks) };
}
const isIn = (w, id, more = {}) => { const s = w.active.get(id), a = { sessionKey: keyOf(s, id), cwd: s.cwd, hostId: s.host, initialGroupId: s._initialGroupId, initialGroupIds: s._initialGroupIds, ...more }, ix = w.tg.memberIds(a).includes(w.M), walk = w.tg._groupsForSessionWalk(a).some((g) => g.id === w.M); return ix === walk ? ix : `the index ${ix}, the walk ${walk}`; };
/** a direct call of the store, answered as a route would be: the refusal's code */
const said = async (fn) => { try { await fn(); return 'done'; } catch (e) { return e.code || e.message; } };

// ── ① the roads ────────────────────────────────────────────────────────────────────────────────────────────────────────
const P = 'team_by_person_only', at = (id, body = {}) => ({ params: { id }, body }), ONLY = (r) => `${r.code} ${r.out.code || '-'}`;
/** [what is done, the act → what was answered, the answer due, the same act on the ordinary group is answered `done` (null: it has no twin there)] */
const ROADS = [
  ['a person adds a conversation to it', (w, id) => w.press('POST /api/tasks/:id/bind', at(id, { sessionKey: 'claude:c-new' })).then(ONLY), `403 ${P}`],
  ['an agent\'s token adds one', (w, id) => w.as(w.mgr, 'POST /api/tasks/:id/bind', at(id, { sessionKey: 'claude:c-new' })).then(ONLY), `403 ${P}`],
  ['a Group manager adds one', (w, id) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { bind: { id, sessionKey: 'claude:c-new' } } }).then(ONLY), `400 ${P}`],
  ['a key adds one', async (w, id) => { const r = await CO.automationVerbs({ activeSessions: w.active })['conversations.bind']({ target: 'c-other', task: id }, { caller: { conversationId: 'c-mgr', sessionKey: 'claude:c-mgr', groups: [id] }, keyId: 'ak-x', reach: () => ({ ok: true, by: 'opener' }) }); return r.ok ? '200 -' : r.code; }, P],
  ['a person takes the lead out as one takes anybody out of a group', (w, id) => w.press('POST /api/tasks/:id/unbind', at(id, { sessionKey: id === w.M ? LEAD : OTHER })).then(ONLY), `403 ${P}`],
  ['an agent\'s token does', (w, id) => w.as(w.mgr, 'POST /api/tasks/:id/unbind', at(id, { sessionKey: id === w.M ? LEAD : OTHER })).then(ONLY), `403 ${P}`],
  ['a Group manager does', (w, id) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { unbind: { id, sessionKey: id === w.M ? LEAD : OTHER } } }).then(ONLY), `400 ${P}`],
  ['its members written whole', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { sessions: ['claude:c-new'] })).then(ONLY), `403 ${P}`],
  ['a folder given to it', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { folders: [{ path: w.dataDir }] })).then(ONLY), '409 team_no_folders'],
  ['a row of its Context', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { ctx: [{ path: w.dataDir, dir: true }] })).then(ONLY), '409 team_no_folders'],
  ['its name', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { title: 'Another name' })).then(ONLY), '409 team_part'],
  ['put away by itself', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { archived: true })).then(ONLY), '409 team_part'],
  ['a parent given to it', (w, id) => w.press('PATCH /api/tasks/:id', at(id, { parents: [w.T] })).then(ONLY), '409 team_part'],
  ['a Group manager renames it', (w, id) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { update: { id, title: 'Another name' } } }).then(ONLY), `400 ${P}`],
  ['named the parent of a group', (w, id) => w.press('PATCH /api/tasks/:id', at(w.T, { parents: [id] })).then(ONLY), '409 team_part'],
  ['named the parent of a new group', (w, id) => w.press('POST /api/tasks', { body: { title: 'New', parents: [id] } }).then(ONLY), '409 team_part'],
  ['deleted by itself', (w, id) => w.press('DELETE /api/tasks/:id', at(id)).then(ONLY), '409 team_part'],
  ['a line in its activity', (w, id) => w.press('POST /api/tasks/:id/progress', at(id, { note: 'done' })).then(ONLY), '409 team_part'],
  ['a file of a group read over it', (w, id) => said(() => w.tg.importFromFile(w.file(id))), 'team_part'],
];
/** …and the team's own group, which is an ordinary one for the rest */
const OF_THE_TEAM = [
  ['the team deleted as a group', (w) => w.press('DELETE /api/tasks/:id', at(w.T)).then(ONLY), '409 team_stands'],
  ['a Group manager puts the team away', (w) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { update: { id: w.T, archived: true } } }).then(ONLY), '400 team_archive_by_person_only'],
  ['an agent\'s token puts it away', (w) => w.as(w.mgr, 'PATCH /api/tasks/:id', at(w.T, { archived: true })).then(ONLY), '403 team_archive_by_person_only'],
  ['a file of a group read over the team', (w) => said(() => w.tg.importFromFile(w.file(w.T))), 'team_stands'],
  ['an agent\'s token takes the lead out of it', (w) => w.as(w.mgr, 'POST /api/tasks/:id/unbind', at(w.T, { sessionKey: 'c-lead' })).then(ONLY), `403 ${P}`],
  ['a Group manager takes the lead out of it', (w) => w.as(w.mgr, 'POST /api/agent/group-admin', { body: { unbind: { id: w.T, sessionKey: LEAD } } }).then(ONLY), `400 ${P}`],
  ['an agent\'s token writes its members without the lead', (w) => w.as(w.mgr, 'PATCH /api/tasks/:id', at(w.T, { sessions: [OTHER] })).then(ONLY), `403 ${P}`],
];
/** every road in a world of its own (an act that goes through must not make room for the next) → { answers, wrote: [the roads that moved the store] } */
async function walk(opts, rows, twin = false) {
  const answers = {}, wrote = [];
  for (const [what, act] of rows) { const w = world(opts), was = w.state(); answers[what] = await act(w, twin ? w.gid : w.M); if (w.state() !== was) wrote.push(what); }
  return { answers, wrote };
}
const due = Object.fromEntries([...ROADS, ...OF_THE_TEAM].map(([what, , want]) => [what, want]));
const now = await walk({}, [...ROADS, ...OF_THE_TEAM]), wrong = Object.keys(due).filter((k) => now.answers[k] !== due[k]);
ok(wrong.length === 0 && now.wrote.length === 0, `① each of the ${ROADS.length} roads to the lead's place, and ${OF_THE_TEAM.length} to its team, is refused by name and writes nothing`, { wrong: wrong.map((k) => [k, now.answers[k], due[k]]), wrote: now.wrote });
const plain = await walk({}, ROADS, true), THROUGH = (k) => ['200 -', 'done'].includes(plain.answers[k]);
ok(ROADS.every(([k]) => THROUGH(k)) && same(plain.wrote, ROADS.map(([k]) => k)), '① CONTROL: each of these acts on an ordinary group goes through and is written', { answers: ROADS.filter(([k]) => !THROUGH(k)).map(([k]) => [k, plain.answers[k]]), silent: ROADS.map(([k]) => k).filter((k) => !plain.wrote.includes(k)) });
{
  const w = world(), r = await w.press('POST /api/tasks/:id/bind', at(w.M, { sessionKey: 'claude:c-new' })), v = await w.as(w.mgr, 'POST /api/tasks/:id/bind', at(w.M, { sessionKey: 'claude:c-new' })), odd = teamTitle('A «team»\nof two lines');
  ok(r.out.teamId === w.T && r.out.error.includes('«Harbour works»') && v.out.error === r.out.error && !/[\n\r]/.test(odd) && Object.keys(TEAM_REFUSALS).every((k) => TEAM_REFUSALS[k].includes('{team}')), '① a refusal names the team, by its id for a page and by its title on one line for an agent', { r, odd });
}
{
  // a page from before the last update posts a fork's other groups one by one: they join what its start still owes (row B-16eb), and the lead's place is owed by no start
  const older = async (WIRE) => { const w = world({ WIRE }), s = w.conv('fork', { own: 'c-src', into: [w.gid], more: { _forkRequested: true, _forkSourceId: 'c-src', _birthBind: { groupId: w.gid, groupIds: [w.gid] } } }), r = [ONLY(await w.press('POST /api/tasks/:id/bind', at(w.T, { sessionKey: 'claude:c-src', webuiId: 'fork' }))), ONLY(await w.press('POST /api/tasks/:id/bind', at(w.M, { sessionKey: 'claude:c-src', webuiId: 'fork' })))]; return [...r, s._birthBind.groupIds.map((g) => (g === w.M ? 'M' : g === w.T ? 'T' : 'the group'))]; };
  const now = await older(TGW), red = await older(without(WIRING, 'if (!s || tasks.teamOf(g)) return null;', 'if (!s) return null;', 'an-older-page-s-fork'));
  ok(same(now, ['200 -', `403 ${P}`, ['the group', 'T']]) && same(red, ['200 -', '200 -', ['the group', 'T', 'M']]), '① an older page adds a fork that still waits: the team\'s own group joins what its start owes, the lead\'s place is refused by name (RED: the hub says it will add it)', { now, red });
}
function teamTitle(title) { const w = world(); w.tg._state.tasks[w.T].title = title; try { w.tg.bind(w.M, 'claude:c-new'); return 'bound'; } catch (e) { return e.message; } }
// a guard taken out: just the roads it stands on open, and no other
const NO = (rest) => `if (false) throw ${rest}`;
const GUARDS = [
  ['the add\'s', STORE, "if (t.team) throw this._teamNo('team_by_person_only', id);   // row B-5418: an ordinary add", NO("this._teamNo('team_by_person_only', id);   // "), ['a person adds a conversation to it', 'an agent\'s token adds one', 'a Group manager adds one', 'a key adds one']],
  ['the take-out\'s', STORE, "if (t.team) throw this._teamNo('team_by_person_only', id);\n", '\n', ['a person takes the lead out as one takes anybody out of a group', 'an agent\'s token does', 'a Group manager does']],
  ['the change\'s', STORE, 'if (t.team) throw this._teamNo(patch.sessions !== undefined', NO('this._teamNo(patch.sessions !== undefined'), ['its members written whole', 'a folder given to it', 'a row of its Context', 'its name', 'put away by itself', 'a parent given to it', 'a Group manager renames it']],
  ['the parents\'', STORE, "      if (this.teamOf(id)) throw this._teamNo('team_part', id);", '', ['named the parent of a group', 'named the parent of a new group']],
  ['the delete\'s', STORE, "if (!team || !this._endsNow(id)) { if (t.team) throw", 'if (false) { if (t.team) throw', ['deleted by itself', 'the team deleted as a group']],
  ['the activity\'s', STORE, "    if (t.team) throw this._teamNo('team_part', id);   // row B-5418: what a team did", '    // ', ['a line in its activity']],
  ['the file\'s', STORE, "    if (existing && existing.team) throw this._teamNo('team_part', id);", '', ['a file of a group read over it']],
  ['the file\'s over the team', STORE, "    if (existing && this.leadPlaceOf(id)) throw this._teamNo('team_stands', id);\n", '\n', ['a file of a group read over the team']],
  ['the archive\'s', STORE, 'if (bearer && patch.archived !== undefined && this.leadPlaceOf(t.id)) throw', 'if (false) throw', ['a Group manager puts the team away', 'an agent\'s token puts it away']],
  ['the lead\'s, in the team\'s own group', STORE, "if (by !== 'person' && this._leads(id, ", 'if (false && this._leads(id, ', ['an agent\'s token takes the lead out of it', 'a Group manager takes the lead out of it']],
  ['the lead\'s, in its members written whole', STORE, 'if (members && bearer && this._leads(', 'if (false && this._leads(', ['an agent\'s token writes its members without the lead']],
  ['«this is an agent»', AGENT, 'tasks.update(update.id, patch, { bearer: true });', 'tasks.update(update.id, patch);', ['a Group manager puts the team away', 'a Group manager renames it']],
];
for (const [name, file, anchor, to, opens] of GUARDS) {
  const C = without(file, anchor, to, `no-guard-${GUARDS.findIndex((g) => g[0] === name)}`), rows = [...ROADS, ...OF_THE_TEAM].filter(([k]) => opens.includes(k)), red = await walk(file === STORE ? { TG: C.TaskGroupManager } : { AR: C.setupAgentRoutes }, rows);
  // (a rename a Group manager asks for is refused either way; without «this is an agent» it is told as the person's own change is)
  const moved = opens.filter((k) => red.answers[k] !== due[k]), went = opens.filter((k) => red.wrote.includes(k));
  ok(rows.length === opens.length && same(moved, opens) && (file === AGENT ? same(went, ['a Group manager puts the team away']) : went.length === opens.length), `① RED: without ${name} guard ${opens.length === 1 ? 'that road goes' : `these ${opens.length} roads go`} through`, { answers: red.answers, wrote: red.wrote });
}
{
  const C = without(WIRING, "if (!e || !Object.prototype.hasOwnProperty.call(require('../task-groups.js').TEAM_REFUSALS, String(e.code))) return false;", 'return false;', 'no-code'), red = await walk({ WIRE: C }, ROADS.slice(0, 1));
  ok(red.answers[ROADS[0][0]] === '400 -', '① RED: a hub that does not know the refusals answers without their code', red.answers);
}
// a backup read back, and a start's own late add
{
  const back = (TG, bearer) => { const w = world({ TG }), items = [{ id: w.M, title: 'Mine', sessions: ['claude:c-new'], team: { of: w.T, key: 'ak-theirs' } }, { id: w.T, title: 'Theirs', sessions: ['claude:c-new', LEAD] }, { id: 'T-brought', title: 'Brought', sessions: ['claude:c-new'], team: { of: w.gid, key: 'ak-theirs' }, parents: [w.M, w.gid] }]; w.tg.importBundle({ tasks: items }, { bearer, log() { } });
    return [w.tg.leadOf(w.T), w.tg.teamOf(w.M) && w.tg.teamOf(w.M).key, w.tg.get(w.T).title, w.tg.teamOf('T-brought'), w.tg.get('T-brought').parents || []].map((x) => (Array.isArray(x) ? x.map((p) => (p === w.gid ? 'the ordinary group' : p === w.M ? 'the lead\'s place' : p)) : x)); };
  const person = back(TaskGroupManager, false), agent = back(TaskGroupManager, true);
  ok(same(person, [LEAD, 'ak-team', 'Theirs', null, ['the ordinary group']]) && same(agent, [LEAD, 'ak-team', 'Harbour works', null, []]), '① a backup writes neither the lead\'s place nor makes one, and names it nobody\'s parent; the team\'s own group a person brings back, an agent does not', { person, agent });
  const over = back(without(STORE, 'if (this.teamOf(raw.id) || (bearer && this.leadPlaceOf(raw.id))) {', 'if (false) {', 'bundle-over').TaskGroupManager, true), heal = back(without(STORE, '|| this.teamOf(p) ||', '||', 'a-parent-healed').TaskGroupManager, false);
  ok(over[0] !== LEAD && over[2] === 'Theirs' && same(heal[4], ['the lead\'s place', 'the ordinary group']), '① RED: read back as any group, the backup takes the lead\'s place from its lead; and a parent it names is the lead\'s place, whose key its children would have', { over, heal });
  const w = world(), s = w.conv('born', { into: [w.M], more: { _birthBind: { groupId: w.M }, _begunId: 'c-born' } }), warn = console.warn, lines = []; console.warn = (...a) => lines.push(a.join(' ')); try { CO.settleBirthGroups(); } finally { console.warn = warn; }
  ok(same(w.tg.get(w.M).sessions, [LEAD]) && !s._birthBind && isIn(w, 'born') === false, '① a conversation whose start named it all the same (a record written by hand) is bound to nothing, and asked once', { sessions: w.tg.get(w.M).sessions, lines });
}

// ── ② the starts ───────────────────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world(), { startGroupsOf } = CO, name = (r) => (r.refused ? r.refused.code : r.names), of = (d) => name(startGroupsOf(d, w.tg)), B = { resume: true, resumeId: 'c-old' };
  const got = [of({ taskId: w.M }), of({ taskIds: [w.gid, w.M] }), of({ ...B, taskIds: [w.gid, w.M] }), of({ fork: true, taskId: w.M }), of({ ...B, taskId: w.M }), of({ resume: true, taskId: w.M }), of({ taskIds: [w.gid, w.T] }), of({}), of(null), of({ taskId: '__proto__' })];
  const FORK = { fork: true, taskId: w.gid, joinIds: [w.M, w.T] }, joins = [FORK, { ...FORK, taskId: w.M }, { ...FORK, joinIds: [w.T] }, { ...B, taskId: w.gid, joinIds: [w.M] }].map(of), alone = without(OPS, 'd.fork && Array.isArray(d.joinIds) ? spawnGroupIds({ taskIds: d.joinIds }) : []', '[]', 'the-first-group-alone').startGroupsOf(FORK, w.tg);
  ok(same(joins, [{ taskId: w.gid, joinIds: [w.T] }, { joinIds: [w.T] }, null, null]) && same(alone.dropped, []), '② the other groups a copy joins are asked about too (RED: the first alone; a field no copy sent is nothing the start reads)', { joins, dropped: alone.dropped });
  ok(same(got, [P, P, { taskIds: [w.gid] }, {}, {}, P, null, null, null, null]), '② a new conversation that names the lead\'s place is refused whole, beside another group too; one brought back or a copy goes on with the groups that are left; «brought back» with no conversation named is a new one', got);
  // through the door every start of a page takes
  const door = async (WC, data) => { const sent = [], log = console.log, lines = []; console.log = (...a) => lines.push(a.join(' ')); try { await WC.createWsCreateHandler({ ctx: { activeSessions: new Map(), adapterRegistry: { get: () => ({}) } }, noConvoRef: { map: new Map() }, crashLoopRef: { map: new Map() } })({ send: (x) => sent.push(JSON.parse(x)) }, data, new Map()); } catch { /* a create past this look needs more than the scene has */ } finally { console.log = log; }
    const no = sent.find((m) => m.code === P); return { no: no ? [no.reqId, no.i18n && no.i18n.params.team, /Nothing was started$/.test(no.message)] : null, names: data.taskIds, said: lines.some((l) => l.includes(`goes on without ${w.M}`)) }; };
  const fresh = () => ({ backend: 'claude', cwd: ROOT, reqId: 'r1', taskIds: [w.gid, w.M] }), WC = require('../' + CREATE), a = await door(WC, fresh()), b = await door(WC, { ...fresh(), ...B }), c = await door(WC, { ...fresh(), fork: true, resume: true, resumeId: 'c-old' });
  ok(same(a.no, ['r1', 'Harbour works', true]) && a.names.length === 2 && b.no === null && same(b.names, [w.gid]) && b.said && c.no === null && same(c.names, [w.gid]) && c.said, '② the door of every start: the new one is refused with the team\'s name, before anything of it; the one brought back and the copy go on without the lead\'s place, and the journal says so', { a, b, c });
  const open1 = text(CREATE), from = open1.indexOf("          { const g = require('./server/conversation-ops.js').startGroupsOf(data);"), to = open1.indexOf('\n', open1.indexOf('            if (g.names) {', from)) + 1, blind = MK.load(CREATE, anchored(open1, open1.slice(from, to), '', 'the door that does not look'), 'a-blind-door'), red = [await door(blind, fresh()), await door(blind, { ...fresh(), ...B })];
  ok(red[0].no === null && red.every((r) => r.names.includes(w.M)), '② RED: a door that does not look starts it in the lead\'s place', red);
  // an automation's opening: refused before the guard is asked, so nothing is counted for it
  const opening = async (C) => { const asked = []; const r = await C.forDeps({ tasks: w.tg, handleCreate: async () => { asked.push('started'); }, activeSessions: new Map(), spendGuard: { authorize: () => { asked.push('the guard'); return { ok: true }; }, note() { }, release() { } } }).openConversation({ backend: 'claude', mode: 'chat', cwd: ROOT, taskId: w.M }, { kind: 'automation', key: 'ak1', subject: 'session:c0ffee' }, { waitMs: 1 }); return [r.code, asked]; };
  const o = await opening(CO), oRed = await opening(without(OPS, '    { const g = startGroupsOf(v.spec, D().tasks); if (g.refused) return refusal(g.refused.code, g.refused.message); }', '', 'the-guard-asked-first'));
  ok(same(o, [P, []]) && oRed[1].includes('the guard'), '② an automation\'s opening that names it is refused before the spend guard is asked (RED: asked first, a start that never comes is counted)', { o, oRed });
}

// ── ③ the team's own door ──────────────────────────────────────────────────────────────────────────────────────────────
{
  const w = world({ lead: null, key: null }), { tg, T, M, gid } = w, L = () => [tg.leadOf(T), tg.get(M).sessions.length];
  ok(same(tg.teamOf(M), { of: T, key: null }) && tg.leadPlaceOf(T) === M && tg.teamOf(T) === null && same(L(), [null, 0]) && tg.get(M).title === 'Harbour works · lead', '③ a team is made with nobody leading it and no key');
  ok(await said(() => tg.makeLeadPlace(T)) === 'team_stands' && await said(() => tg.makeLeadPlace(M)) === 'team_in_team' && await said(() => tg.setLead(gid, LEAD)) === 'team_none' && await said(() => tg.setTeamKey(gid, 'ak')) === 'team_none' && await said(() => tg.dropLeadPlace(T)) === 'team_none', '③ one lead\'s place a team, none in the lead\'s place itself; a group that is no team has no lead, no key and no end of one');
  w.told.length = 0; const first = tg.setLead(M, LEAD);
  ok(same(first, { lead: LEAD, was: null }) && same(L(), [LEAD, 1]) && tg.get(T).sessions.includes(LEAD) && same(tg.teamsLedBy(LEAD), [T]) && [M, T].every((id) => w.told.includes(id)), '③ whoever leads is in the team\'s group too, and both groups\' pages are told', { first, L: L(), told: w.told });
  const second = tg.setLead(M, OTHER), marks = (tg._state.tasks[M].left || []).map((x) => [x.k, x.by]);
  ok(same(second, { lead: OTHER, was: LEAD }) && same(L(), [OTHER, 1]) && same(marks, [[LEAD, 'person']]) && tg.get(T).sessions.includes(LEAD), '③ another lead: one at a time; the one before stays a member of the team, and is marked as taken off by the person', { second, marks });
  const again = tg.setLead(M, LEAD), cleared = (tg._state.tasks[M].left || []).map((x) => x.k), before = w.state(); tg.setLead(M, LEAD);
  ok(again.was === OTHER && same(cleared, [OTHER]) && w.state() === before, '③ made lead again, its mark goes; the same word twice writes nothing', { cleared });
  const T2 = tg.create({ title: 'Quay works' }).id, M2 = tg.makeLeadPlace(T2).id, was2 = w.state();
  ok(await said(() => tg.setLead(M2, LEAD)) === 'leads_already' && await said(() => tg.setLead(M2, 'claude:c-w', { isWorker: (k) => k === 'claude:c-w' })) === 'is_worker' && await said(() => tg.setLead(M2, '')) === 'sessionKey required' && w.state() === was2, '③ a conversation leads one team at most, a team\'s own worker does not lead it, and nothing is written for either');
  tg.setTeamKey(M, 'ak-1'); const kept = tg.setTeamKey(M, 'ak-1'), end = [], ends = async () => { end.push(await said(() => tg.dropLeadPlace(M)), await said(() => tg.remove(T, { team: true })), await said(() => tg.remove(T))); }; await ends(); tg.setTeamKey(M, null); await ends(); const off = tg.setLead(M, null); await ends();
  ok(kept === false && end.length === 9 && end.every((c) => c === 'team_stands') && same(off, { lead: null, was: LEAD }) && same(L(), [null, 0]), '③ neither the lead\'s place nor the team\'s own group goes while the key or the lead stands, nor once both are gone: a team without a lead is still one, until its end is marked; the take-back leaves nobody', { end, off });
  const as = () => [tg.get(M).title, !!tg.get(M).archived, w.told.includes(M)], after = (act) => { w.told.length = 0; act(); return as(); };
  const with_ = [after(() => tg.update(T, { title: 'Harbour and quay' })), after(() => tg.update(T, { archived: true })), after(() => tg.update(T, { archived: false })), after(() => tg.update(T, { objective: 'Something else' }))];
  ok(same(with_, [['Harbour and quay · lead', false, true], ['Harbour and quay · lead', true, true], ['Harbour and quay · lead', false, true], ['Harbour and quay · lead', false, false]]), '③ the lead\'s place is named after its team, and put away and brought back with it; its page is told each time, and of nothing else of the team', with_);
  const brought = (TG) => { const x = world({ TG }); x.tg.importBundle({ tasks: [{ id: x.T, title: 'From the backup', archived: true, sessions: [OTHER, LEAD] }] }, { log() { } }); return [x.tg.get(x.M).title, !!x.tg.get(x.M).archived, x.tg.leadOf(x.T)]; }, back = brought(TaskGroupManager), alone = brought(without(STORE, '      this._placeFollows(this._state.tasks[raw.id]);', '', 'the-place-stays').TaskGroupManager);
  ok(same(back, ['From the backup · lead', true, LEAD]) && same(alone, ['Harbour works · lead', false, LEAD]), '③ …and with a team a person reads back from a backup (RED: left alone, the lead of a team that is put away goes on being told as its lead)', { back, alone });
  // whoever leads is of the team's own group: a person who takes it out there has taken the lead back, whichever road wrote the list; an agent's take-out of another touches nobody's lead
  const outBy = async (TG) => { const r = [], one = async (act) => { const x = world({ TG }); await act(x); r.push([x.tg.leadOf(x.T), (x.tg._state.tasks[x.M].left || []).map((l) => [l.k, l.by]).flat().join(' ')].join(' ')); };
    await one((x) => x.press('POST /api/tasks/:id/unbind', at(x.T, { sessionKey: 'c-lead' }))); await one((x) => x.press('PATCH /api/tasks/:id', at(x.T, { sessions: [OTHER] }))); await one((x) => x.tg.importBundle({ tasks: [{ id: x.T, title: 'Back', sessions: [OTHER] }] }, { log() { } }));
    await one((x) => x.press('POST /api/tasks/:id/unbind', at(x.T, { sessionKey: OTHER }))); await one((x) => x.as(x.mgr, 'POST /api/tasks/:id/unbind', at(x.T, { sessionKey: OTHER }))); await one((x) => x.press('PATCH /api/tasks/:id', at(x.T, { sessions: [LEAD] }))); return r; };
  const gone3 = [` ${LEAD} person`, ` ${LEAD} person`, ` ${LEAD} person`], stay3 = [`${LEAD} `, `${LEAD} `, `${LEAD} `], outs = await outBy(TaskGroupManager), outRed = await outBy(without(STORE, "if (M && this.leadOf(id) && !this._leads(", 'if (false && !this._leads(', 'a-lead-outside').TaskGroupManager);
  ok(same(outs, [...gone3, ...stay3]) && same(outRed, [...stay3, ...stay3]), '③ taken out of the team\'s group by a person (alone, in the members written whole, in a backup read back), it leads no more, and the mark is the person\'s; another one taken out changes nothing (RED: it leads, and holds the key, from outside the team)', { outs, outRed });
  tg.setTeamKey(M2, 'ak-2'); tg.setLead(M2, OTHER); await new Promise((r) => tg.persisted(() => r()));
  const next = new TaskGroupManager({ dataDir: w.dataDir, homeDir: path.join(ROOT, 'next'), onChange() { } });
  ok(same(next.teamOf(M2), { of: T2, key: 'ak-2' }) && next.leadOf(T2) === OTHER && same(next.teamOf(M), { of: T, key: null }), '③ the next start of VibeSpace reads the same');
  // the end: the mark first, and with it nothing goes that still has a lead or a key
  const mark = [tg.placeMade(M), tg.placeMade(M, false), tg.placeMade(M, false), tg.teamOf(M).making === true]; tg.setLead(M, LEAD); await ends(); tg.setLead(M, null); tg.setTeamKey(M, 'ak-1'); await ends(); tg.setTeamKey(M, null);
  const plainDoor = await said(() => tg.remove(T)), own = await said(() => tg.remove(T, { team: true })), left = [await said(() => tg.get(T)), tg.leadPlaceOf(T), tg.teamsInMaking()], last = await said(() => tg.dropLeadPlace(M));
  ok(same(mark, [false, true, false, true]) && end.length === 15 && end.every((c) => c === 'team_stands') && plainDoor === 'team_stands' && own === 'done' && same(left, ['task not found', M, [T]]) && last === 'done' && tg.leadPlaceOf(T) === null && !tg.teamsInMaking().length, '③ a team whose end is marked, with no lead and no key, goes by its own door alone: its group first, then the lead\'s place, which bears the mark until the last', { mark, end, plainDoor, own, left, last });
  // the lead's place cannot go just now: it stays what it was, the mark on it
  const stays = async (TG) => { const x = world({ TG, lead: null, key: null }), go = x.tg._archiveDrop.bind(x.tg); x.tg.placeMade(x.M, false); x.tg._archiveDrop = () => { throw Object.assign(new Error('busy'), { code: 'EBUSY' }); }; const err = await new Promise((r) => { x.tg.dropLeadPlace(x.M, { answer: (e) => r(e ? e.code : 'gone') }); }); x.tg._archiveDrop = go; return [err, x.tg.teamsInMaking().length, x.tg.leadPlaceOf(x.T) === x.M]; };
  const kept2 = await stays(TaskGroupManager), lost = await stays(without(STORE, '    return this.remove(id, { answer, team: true });', '    delete t.team; return this.remove(id, { answer });', 'the-word-goes-first').TaskGroupManager);
  ok(same(kept2, ['TASK_ARCHIVE_KEPT', 1, true]) && same(lost, ['TASK_ARCHIVE_KEPT', 0, false]), '③ a removal that fails leaves the lead\'s place as it stands, and the next start finds it (RED: what it was is forgotten first, and an ordinary group is left that nobody looks for)', { kept2, lost });
  tg.setLead(M2, null); tg.setTeamKey(M2, null); tg.placeMade(M2, false); tg.dropLeadPlace(M2); await new Promise((r) => tg.persisted(() => r()));
  ok(tg.leadPlaceOf(T2) === null && await said(() => tg.get(M2)) === 'task not found' && await said(() => tg.remove(T2)) === 'done', '③ …and a group whose lead\'s place is gone is an ordinary one again, deleted as one');
}

// ── ④ who is a member of the lead's place ──────────────────────────────────────────────────────────────────────────────
{
  const PURE = 'src/task-membership.js', w = world(), started = w.conv('started', { into: [w.M] }), _ = w.conv('copy', { own: 'c-lead', into: [], more: { _forkRequested: true, _forkSourceId: 'c-lead', forkedFrom: [] } }), F = (x) => isIn(w, x);
  for (const id of [w.M, w.gid]) w.tg._state.tasks[id].ctx = [{ path: started.cwd, dir: true, tags: ['discover'] }]; w.tg._save();
  const byStart = F('started'), byFolder = F('other'), copied = F('copy'), elsewhere = w.tg.memberIds({ sessionKey: keyOf(started, 'started'), cwd: started.cwd, hostId: null }).includes(w.gid);
  ok(F('lead') === true && byStart === false && byFolder === false && copied === false && elsewhere === true, '④ the lead is a member by the list; a conversation started in the lead\'s place or standing in a folder of it is none, nor is a copy of the lead that still shows its name (CONTROL: the same folder makes a member of an ordinary group)', { lead: F('lead'), byStart, byFolder, copied, elsewhere });
  const { isMemberOf } = require('../' + PURE), g = (team) => ({ id: 'M', team, sessions: new Set([LEAD]), left: new Map(), dirs: () => [{ path: '/w', recursive: true }] }), asks = [{ keys: [LEAD], own: null }, { keys: [LEAD], own: 'webui:copy' }, { keys: ['claude:c-x'], started: new Set(['M']) }, { keys: ['claude:c-x'], cwds: ['/w'] }], of = (f, t) => asks.map((a) => f(g(t), a));
  const red = MK.load(PURE, anchored(text(PURE), 'if (g.team) return (own ? [own] : keys).some((k) => g.sessions.has(k));', '', 'a group like any'), 'a-group-like-any').isMemberOf;
  ok(same(of(isMemberOf, true), [true, false, false, false]) && of(red, true).filter(Boolean).length > 1, '④ the one question answers so by itself: the list, and a copy that still shows the lead\'s name is not the lead (RED: asked as any group, others hold its key)', { now: of(isMemberOf, true), red: of(red, true), plain: of(isMemberOf, false) });
  w.tg.rekeyConversation(LEAD, 'claude:c-lead-2').tell(); const followed = w.tg.leadOf(w.T);
  ok(followed === 'claude:c-lead-2' && w.tg.leaveStart(w.M, OTHER) === false && !(w.tg._state.tasks[w.M].left || []).some((x) => x.k === OTHER), '④ an id change takes the lead\'s place along, and a terminal that opens another program leaves no mark there', { followed });
  w.tg.unbindKeys(['claude:c-lead-2'], { by: 'archive' }); const gone = [w.tg.leadOf(w.T), (w.tg._state.tasks[w.M].left || []).map((x) => [x.k, x.by]), (w.tg._state.tasks[w.T].left || []).filter((x) => x.k === 'claude:c-lead-2').map((x) => x.by)];
  w.tg.bind(w.T, 'claude:c-lead-2'); const backAgain = w.tg.leadOf(w.T);
  ok(same(gone, [null, [['claude:c-lead-2', 'person']], ['archive']]) && backAgain === null, '④ the archive of the lead takes it off for good: brought back, it is in the team and leads nothing', { gone, backAgain });
  const w2 = world({ TG: without(STORE, "by: t.team ? 'person' : by, at", 'by, at', 'an-archive-mark').TaskGroupManager }); w2.tg.unbindKeys([LEAD], { by: 'archive' });
  ok(same((w2.tg._state.tasks[w2.M].left || []).map((x) => x.by), ['archive']), '④ RED: marked by the archive, the mark is one the bringing back lifts');
}

// ── ⑤ the page's plan of a copy ────────────────────────────────────────────────────────────────────────────────────────
{
  const rows = [{ id: 'T-m', team: { of: 'T-t', key: 'ak' } }, { id: 'T-t' }, { id: 'T-g' }], plan = (await import('../' + FORKS)).forkGroupPlan(rows);
  const red = (await import(pathToFileURL(MK.write(FORKS, anchored(text(FORKS), '(g.archived || g.team)', '(g.archived)', 'every group'), 'every-group', { esm: true })).href)).forkGroupPlan(rows);
  ok(same(plan, { taskId: 'T-t', joinIds: ['T-g'] }) && red.taskId === 'T-m', '⑤ a copy of the lead starts in the team and its other groups, never in the lead\'s place (RED: it names it first, and is refused)', { plan, red });
}

// ── ⑥ who writes a member list ─────────────────────────────────────────────────────────────────────────────────────────
{
  /** the store's own methods that write `sessions`, each with what keeps it off the lead's place */
  const WRITERS = { _migrateGroups: 'the groups of an older release: no team stood then', create: 'a new group is no lead\'s place (makeLeadPlace names nobody)', update: 'refused by name', bind: 'refused by name', unbindKeys: 'takes out alone: the archive\'s road, and it says «person»', setLead: 'THE writer', repairMemberNames: 'renames who is on a list written before the marks, and takes out',
    dropEarly: 'takes out alone: the window it was picked by shows an older conversation, which nobody picked; nobody leads then',
    _importMembers: 'asked past the bundle\'s own look', rekeyConversation: 'the same conversation under its new id', importFromFile: 'refused by name' };
  const lines = text(STORE).split('\n'), found = new Set(), HEAD = /^ {2}(?:async |static )?([A-Za-z_]\w*)\(.*\{\s*(?:\/\/.*)?$/;
  lines.forEach((l, i) => { if (/^\s*(?:\/\/|\*|\/\*)/.test(l) || !/\bsessions = |\bsessions: (?!new Set|\[\.\.\.\()/.test(l) || /\b(?:const|let) sessions = /.test(l)) return; for (let k = i; k >= 0; k--) { const m = HEAD.exec(lines[k]); if (m) { found.add(m[1]); return; } } found.add(`line ${i + 1}`); });
  ok(same([...found].sort(), Object.keys(WRITERS).sort()), '⑥ who writes a group\'s members in the store: each is known by name, with what keeps it off the lead\'s place', { new: [...found].filter((k) => !(k in WRITERS)), gone: Object.keys(WRITERS).filter((k) => !found.has(k)) });
}

// ── ⑦ what the lead's own agent calls without naming a group ────────────────────────────────────────────────────────────
{
  const asLead = async (AR) => { const w = world({ AR }), s = w.active.get('lead'), r = [], n = (id) => (w.tg.get(id).progress || []).length + (w.tg.get(id).backlog || []).length;
    for (const [route, body] of [['POST /api/agent/task-progress', { note: 'the crates are sorted' }], ['POST /api/agent/task-backlog', { add: 'sort the crates' }], ['POST /api/agent/task-progress', { note: 'sorted', group: w.M }], ['POST /api/agent/task-backlog', { add: 'sort them again', group: w.M }]]) r.push(ONLY(await w.as(s, route, { body })));
    w.tg.bind(w.gid, LEAD); const two = await w.as(s, 'POST /api/agent/task-progress', { body: { note: 'which one' } }); return [...r, n(w.T), n(w.M), ONLY(two), two.out.error.includes(w.M)]; };
  const ALL = 'groups.filter((g) => !tasks.teamOf(g.id))', own = await asLead(setupAgentRoutes), red = await asLead(without(AGENT, ALL, 'groups', 'the-place-is-a-choice').setupAgentRoutes);
  ok(same(own, ['200 -', '200 -', '400 team_part', '400 team_part', 2, 0, '400 -', false]) && same(red, ['400 -', '400 -', '400 team_part', '400 team_part', 0, 0, '400 -', true]), '⑦ whoever leads writes into the team without naming it: the lead\'s place is no choice, and takes nothing where it is named; with one more group the choice is between the two it can write in (RED: every call without a group is refused, and names a place that takes nothing)', { own, red });
}
report();
