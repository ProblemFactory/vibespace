#!/usr/bin/env node
// test-team-borders — WHERE A TEAM ENDS (row B-5418, 主开发 r18278, lane bl-design): who comes into it and who does not leave it by a folder (src/task-membership.js isMemberOf), what it is told of the groups above it
// (src/task-context.js ridesDown), and who speaks across its border (src/msg-acl.js levelFor).
// In this process, the product's own: the Task Group store on a disk of its own, the page's own functions cut from their source, the roster, the agent's list of whom it reaches.
//   ① by a folder nobody comes in, and nobody of it is of the group above · ② the page says the same · ③ what the groups above tell it · ④ its lead speaks for it
// Run: node scripts/test-team-borders.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('tborder-home');
const SF = 'src/task-groups.js', PF = 'src/lib/sidebar-tasks.js', AF = 'src/agent-routes.js', MF = 'src/msg-acl.js', GF = 'src/server/groups-engine.js', DF = 'src/lib/task-detail.js';
const PURE = at('src/task-membership.js'), TC = at('src/task-context.js'), ACL = at(MF), ROSTER = at('src/server/roster-pass.js'), LOCK = at('src/claude-lock-capture.js'), { TaskGroupManager } = at(SF);
const M = mutantCopies('team-borders', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const LEAD = 'claude:c-lead', ONE = 'claude:c-one';

let made = 0;
/** ONE HUB: «Work» finds conversations by the folder `dir`; under it the team, led by c-lead, with c-one. `TG`: a changed copy of the store */
function hub({ TG = TaskGroupManager, onChange = () => { } } = {}) {
  const home = scratchDir(`tborder-${++made}`), dir = fs.realpathSync(scratchDir(`tborder-work-${made}`)), tg = new TG({ dataDir: home, homeDir: path.join(home, 'home'), onChange });
  const W = tg.create({ title: 'Work', ctx: [{ path: dir, tags: ['discover'] }] }).id, T = tg.createTeam({ title: 'Harbour works', parents: [W] }).id; tg.bind(T, LEAD); tg.setTeamLead(T, LEAD); tg.bind(T, ONE);
  const x = { tg, dir, W, T, ask: (key, more = {}) => ({ sessionKey: key, cwd: dir, hostId: null, ...more }),
    /** of which groups a conversation is, by the index and by the walk */
    of: async (key, more) => { const a = x.ask(key, more); for (let i = 0, p; i < 20 && (p = tg.membershipRead(a)); i++) await p; const names = (l) => l.map((t) => t.title).sort().join(' + ') || 'none', by = names(tg.groupsForSession(a)), walk = names(tg._groupsForSessionWalk(a)); return by === walk ? by : `${by} (the walk says ${walk})`; } };
  return x;
}

say('① by a folder');
{
  const x = hub(), { tg, W, T } = x;
  ok(await x.of('claude:c-any') === 'Work', 'a conversation that works in the folder is of the group that finds it there');
  ok(await x.of(ONE) === 'Harbour works' && await x.of(LEAD) === 'Harbour works', 'one of the team that works in the same folder is of the team, and of the group above by the team alone', { one: await x.of(ONE), lead: await x.of(LEAD) });
  ok(await x.of(null, { initialGroupId: T, initialGroupIds: [T] }) === 'Harbour works', '…from its first moment, before it is on the team\'s list');
  tg.bind(W, LEAD); const both = await x.of(LEAD); tg.unbind(W, LEAD); ok(both === 'Harbour works + Work', 'whom the person puts into that group by name is of both', both);
  const Q = tg.create({ title: 'Quay', ctx: [{ path: x.dir, tags: ['discover'] }] }).id; ok(await x.of(ONE) === 'Harbour works + Quay', 'a group that the team does not stand in finds it by its folder as before: nothing comes to it from there by the team');
  tg.update(W, { parents: [Q] }); ok(await x.of(ONE) === 'Harbour works', 'a group two steps above is above it as well', await x.of(ONE)); tg.update(W, { parents: [] });
  tg.update(T, { ctx: [{ path: x.dir, tags: ['discover'] }] }); ok(await x.of('claude:c-any') === 'Quay + Work', 'a folder of the team\'s own table takes nobody in: into a team one comes by being opened there, or by the person', await x.of('claude:c-any'));
  tg.update(T, { parents: [] }); const alone = await x.of(ONE); tg.update(T, { parents: [W] }); const back = await x.of(ONE); ok(alone === 'Harbour works + Quay + Work' && back === 'Harbour works + Quay', 'the team is taken out of the group, and put back: its people are judged by it at once', { alone, back });
  tg.update(T, { archived: true }); const away = await x.of(ONE); ok(away === 'Quay + Work', 'a team that is put away holds nobody back', away); tg.update(T, { archived: false });
}
{
  const told = [], x = hub({ onChange: (c) => told.push(c.ids) }), { tg, W, T } = x, last = (act) => { told.length = 0; act(); return (told[0] || []).includes(W); };
  const named = { put: last(() => tg.bind(T, 'claude:c-new')), back: (tg.update(T, { archived: true }), last(() => tg.update(T, { archived: false }))), words: last(() => tg.update(T, { objective: 'the harbour page' })) };
  ok(named.put && named.back && !named.words, 'who leaves the group above by coming into the team loses at once what that group alone was given: the change names both groups. Other words about the team name the team alone', named);
}
{
  const far = async (TG) => { const x = hub({ TG }); return { one: await x.of(ONE), moved: (x.tg.update(x.T, { parents: [] }), await x.of(ONE)) }; };
  const g = await far(TaskGroupManager), deaf = await far(without(SF, '_teamsUnder(id) { return this.teams().length ?', '_teamsUnder(id) { return false ?', 'nobody-asks-what-is-below').TaskGroupManager), stale = await far(without(SF, 'TR.isTeam(t), t.parents ?? null]', 'TR.isTeam(t)]', 'a-move-changes-nothing').TaskGroupManager);
  ok(same(g, { one: 'Harbour works', moved: 'Harbour works + Work' }) && deaf.one === 'Harbour works + Work', 'RED (nobody asks what stands below): a member is of the group above by its folder, and what the team keeps from it reaches it from there', { g, deaf });
  ok(stale.moved !== g.moved && /the walk says/.test(stale.moved), 'RED (the index does not see that a team was moved): it answers by where the team stood before', stale);
}

say('② the page');
/** the page's own functions over a list of the hub's, cut from their source */
function pageOf(src, tasks) {
  const i = src.indexOf('  const leftSets = new WeakMap()'), j = src.indexOf('  /** B-06de cure (主开发 08:04Z MUST 2)', i); if (i < 0 || j < 0) throw new Error('the page has no block of names');
  const args = { ...PURE, stripCwdHostLabel: (c) => String(c || ''), tr: (k) => k, START_CANNOT: {} };
  return Object.assign(new Function(...Object.keys(args), `const proto = {};\n${src.slice(i, j)}\nreturn proto;`)(...Object.values(args)), { _tasks: tasks, _folderRec: PURE.folderOf, _getSessionStateKey: (s) => s.sessionKey, _getLegacySessionId: (s) => s.sessionId });
}
{
  const x = hub(), row = (key) => ({ sessionKey: key, sessionId: key.slice(7), backend: 'claude', cwd: x.dir }), rows = [row(LEAD), row(ONE), row('claude:c-any')]; for (const r of rows) await x.of(r.sessionKey);
  const list = x.tg.list(), names = (src) => { const p = pageOf(src, list); return Object.fromEntries(list.map((t) => [t.title, [...p._membersOf(t, rows).keys()].sort()])); }, g = names(text(PF)), want = { Work: ['claude:c-any'], 'Harbour works': [LEAD, ONE] };
  ok(['Work', 'Harbour works'].every((n) => same(g[n], [...want[n]].sort())), 'the list draws each under the group that the hub counts it in', g);
  const hubSays = {}; for (const r of rows) hubSays[r.sessionKey] = await x.of(r.sessionKey); ok(rows.every((r) => hubSays[r.sessionKey] === (r.sessionKey === 'claude:c-any' ? 'Work' : 'Harbour works')), '…and the hub says so of each', hubSays);
  const red = names(anchored(text(PF), 'below: () => below || (below = under(task)) };', 'below: () => [] };', 'the-page-does-not-ask')); ok(red.Work.includes(ONE) && red.Work.includes(LEAD), 'RED (the page does not ask what stands below): the same card is drawn twice, in the team and beside it', red);
}

say('③ what the groups above tell it');
{
  const D = fs.realpathSync(scratchDir('tborder-rows')), at2 = (n) => { const p = path.join(D, n); fs.mkdirSync(p, { recursive: true }); return p; }, PLANS = at2('plans'), RULES = at2('rules'), HOUSE = at2('house'), BOOKS = at2('library');
  const x = hub(), { tg, W, T } = x, G = tg.create({ title: 'House' }).id, far = tg.create({ title: 'Library', ctx: [{ path: BOOKS, note: 'the library', share: 'ro', tell: 'note' }] }).id, C = tg.create({ title: 'Plain child', parents: [W] }).id;
  tg.update(W, { parents: [G], ctx: [{ path: PLANS, note: 'the plans', tell: 'note', tags: [] }, { path: RULES, note: 'the rules', tell: 'note', tags: ['notes'], children: true }, { ref: far, note: 'their books' }] }); tg.update(G, { ctx: [{ path: HOUSE, note: 'the house', tell: 'note' }] });
  const paths = (id, m = tg) => m._toldRows(m.get(id)).filter((r) => !r.head && r.row.path).map((r) => r.row.path), t = tg.renderContext(T), c = tg.renderContext(C);
  ok(same(paths(T), [PLANS, RULES, HOUSE]) && same(paths(C), [RULES]), 'a team is told every row of the groups above it; another child group those that are ticked', { team: paths(T), child: paths(C) });
  ok(t.includes(PLANS) && t.includes(HOUSE) && !c.includes(PLANS) && !c.includes(HOUSE) && c.includes(RULES), '…in the very text that a conversation gets', { team: t.length, child: c.length });
  const rows = tg._toldRows(tg.get(T)).filter((r) => !r.head && r.row.path); ok(rows.every((r) => same(r.row.tags, ['readonly']) && r.row.fromParent === true), 'read only, each of them: a team writes nothing of the group above, and its folders take nobody in there', rows.map((r) => r.row));
  ok(!t.includes(BOOKS), 'a table that the group above only takes in from another group stays with that group', t);
  const was = [tg.get(T).contentUpdatedAt || 0, tg.get(C).contentUpdatedAt || 0]; await tick(3); tg.update(W, { ctx: [{ path: PLANS, note: 'other plans', tell: 'note' }] }); ok((tg.get(T).contentUpdatedAt || 0) > was[0] && /other plans/.test(tg.renderContext(T)), 'a row that changes up there is told to the team', { was, now: tg.get(T).contentUpdatedAt });
  const only = hub(); only.tg.update(only.W, { ctx: [{ path: PLANS, note: 'the plans', tell: 'note' }] }); ok(only.tg.renderContext(only.T).includes(PLANS), 'a team with no table of its own has the one above', only.tg.renderContext(only.T).length);
  const y = hub({ TG: without(SF, 'const toTeam = TR.isTeam(t);', 'const toTeam = false;', 'a-team-like-any-child').TaskGroupManager }); y.tg.update(y.W, { ctx: [{ path: PLANS, note: 'the plans', tell: 'note' }, { path: RULES, tell: 'note', children: true }] }); ok(same(paths(y.T, y.tg), [RULES]), 'RED (a team is a child group like any other): it hears of the ticked row alone', paths(y.T, y.tg));
  ok(TC.ridesDown({ path: '/a' }, true) && !TC.ridesDown({ path: '/a' }) && TC.ridesDown({ path: '/a', children: true }) && !TC.ridesDown({ ref: 'T-1' }, true) && !TC.ridesDown(null, true) && text(DF).includes('ridesDown(o, !!task.led)'), 'the group\'s page lists what it is told by the same rule');
}

say('④ its lead speaks for it');
{
  const x = hub(), { tg, W, T } = x, G = tg.create({ title: 'House' }).id; tg.update(W, { parents: [G], ctx: [] }); tg.bind(W, 'claude:c-work'); tg.bind(G, 'claude:c-house');
  const T2 = tg.createTeam({ title: 'Quay works', parents: [W] }).id; tg.bind(T2, 'claude:c-lead2'); tg.setTeamLead(T2, 'claude:c-lead2'); tg.bind(T2, 'claude:c-two'); tg.bind(tg.create({ title: 'Apart' }).id, 'claude:c-apart');
  const ids = ['lead', 'one', 'work', 'house', 'lead2', 'two', 'apart'], active = new Map(ids.map((n) => [`w-${n}`, { agentToken: `vsst_${n}`, backend: 'claude', mode: 'chat', claudeSessionId: `c-${n}`, backendSessionId: `c-${n}`, name: n, cwd: x.dir, clients: new Map(), sockName: `cw-${n}` }]));
  active.set('w-copy', { ...active.get('w-lead'), agentToken: 'vsst_copy', name: 'copy', _forkRequested: true, _forkSourceId: 'c-lead' });
  const roster = () => ROSTER.sessionRoster({ sessions: () => active, tasks: () => tg, addressableId: LOCK.addressableId, statusKey: (s) => `claude:${s.claudeSessionId}` }).build(), none = () => 'none';
  /** whom each reaches, by the rule over the hub's own roster */
  const reach = (A = ACL) => { const all = roster(), out = {}; for (const a of all) out[a.name] = all.filter((b) => b !== a && A.canMessage(A.levelFor(b, a.groups, none, a.speaksIn))).map((b) => b.name).sort().join(' ') || '-'; return out; };
  const g = reach();
  ok(g.lead === 'lead2 one work' && g.work === 'lead lead2' && g.one === 'lead' && g.two === 'lead2' && g.house === '-' && g.apart === '-', 'the lead and the conversations of the group its team stands in write to each other, two teams of one group by their leads; a member talks inside its team; a group further up and one beside it reach nobody', g);
  ok(ids.every((a) => ids.every((b) => a === b || g[a].split(' ').includes(b) === g[b].split(' ').includes(a))), 'both ways: whoever can be written to can answer', g);
  const again = {}; tg.setTeamLead(T, ONE); again.another = reach(); tg.setTeamLead(T, null); again.nobody = reach(); tg.setTeamLead(T, LEAD); tg.update(W, { archived: true }); again.above = reach(); tg.update(W, { archived: false }); tg.update(T, { archived: true }); again.away = reach(); tg.update(T, { archived: false }); again.back = reach();
  ok(again.another.work === 'lead2 one' && again.another.lead === 'one' && again.nobody.work === 'lead2' && again.nobody.one === 'lead' && again.above.lead === 'one' && again.away.lead === '-' && same(again.back, g), 'it goes with the place: another lead, nobody, a group above that is put away, a team that is', again);
  const AR = at(AF), table = {}, put = (m) => (p, h) => { table[`${m} ${p}`] = h; }, stub = () => { }, mount = (A) => A.setupAgentRoutes({ app: { get: put('GET'), post: put('POST'), put: stub, patch: stub, delete: stub, use: stub }, activeSessions: active, tasks: tg,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], dropNotices: stub, rekey: stub, clear: () => null, setByUser: () => null, setByAgent: () => null, history: () => [] }, SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' },
    userTodos: { rekey: stub, forSession: () => [], resolveByAgent: () => null, add: () => ({}) }, sessionStatusKey: (s, id) => (s.claudeSessionId ? `${s.backend}:${s.claudeSessionId}` : `webui:${id}`), serverSetting: () => undefined, scheduleCtxSync: stub, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, getSessionMetaStore: () => ({ readSessionMeta: () => ({}), writeSessionMeta: stub }) });
  const peers = (who) => quiet(() => new Promise((done) => { const res = { json: (o) => done(((o && o.peers) || []).map((p) => p.name).sort().join(' ') || '-'), status: () => res, set: stub }; table['GET /api/agent/msg/peers']({ headers: { authorization: `Bearer vsst_${who}` }, query: {}, body: {}, on: stub }, res); }));
  mount(AR); const heard = {}; for (const n of [...ids, 'copy']) heard[n] = await peers(n);
  ok(ids.every((n) => heard[n] === g[n]), '…and `vibespace-msg list` shows each of them exactly those', heard); ok(!heard.copy.split(' ').includes('work'), 'a copy of the lead that waits for its first message speaks for nobody', heard.copy);
  const red = reach(without(MF, "if (GM.sharesGroup(facts.groupIds, mine) || GM.sharesGroup(its, senderGroups) || GM.sharesGroup(its, mine)) return 'messageable';", '', 'own-groups-alone')); ok(red.lead === 'one' && red.work === '-', 'RED (a shared group of its own is asked for): nobody outside reaches the team at all', red);
  const wide = reach(without(MF, 'const its = target.speaksIn || []', 'const its = target.inherited || []', 'everybody-speaks-for-it')); ok(wide.work.split(' ').includes('one'), 'RED (any group above counts): every member is written to from outside', wide);
  const E = text(GF), S = text(AF); ok(E.includes('speaksIn: target.speaksIn }, sender ? sender.groups || [] : [], groupSetting, sender ? sender.speaksIn || [] : []);') && S.split('_groupExtVis, who.speaksIn)').length === 3 && S.includes("_groupExtVis, copy ? [] : speaksInFor(tasks, cid)) : 'none';"), 'every door of a message asks with both sides: the engine of the message groups, the list, the send without it, a channel\'s asks');
}
report();
