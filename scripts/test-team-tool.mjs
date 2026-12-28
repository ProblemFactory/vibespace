#!/usr/bin/env node
// test-team-tool — WHAT A CONVERSATION HEARS OF ITS PLACE IN A TEAM, AND THE COMMAND IT ACTS WITH (row B-5418, 主开发 r18278 / r18288, lane bl-design; src/team-told.js, src/routes/team-agent.js,
// data/bin/vibespace-team, and the two hook roads of src/agent-routes.js). What an act does is scripts/test-team-acts.mjs' to say.
// In this process, the product's own: the Task Group store on a disk of its own, the acts' word about a place, the hook routes over a table of routes, the command's own run over a stand-in hub.
//   ① the words · ② who is told which place · ③ at every start, and once when it changed · ④ the door takes a conversation's token and what the verb knows · ⑤ the command · ⑥ a whole run of it · ⑦ where a new tool stands
// Run: node scripts/test-team-tool.mjs
import { scratchDir, scratchHome, anchored } from './scratch.mjs';   // FIRST of the lib imports (B-ba47)
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { REPO, J, tick } from './layout-dup-world.mjs';
import { quiet } from './live-run-world.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url), at = (f) => require(path.join(REPO, f)), text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker({ log: console.log.bind(console), err: console.error.bind(console) }), say = console.log.bind(console), same = (a, b) => J(a) === J(b);
process.env.HOME = scratchHome('ttool-home');
const TF = 'src/team-told.js', AF = 'src/agent-routes.js', DF = 'src/routes/team-agent.js', CF = 'data/bin/vibespace-team', SF = 'src/server/team-acts.js';
const TOLD = at(TF), TA = at(SF), TR = at('src/team-record.js'), OPS = at('src/server/conversation-ops.js'), SEEN = at('src/seen-marks.js'), CARRY = at('src/turn-carry.js'), DOOR = at(DF), CLI = require(path.join(REPO, CF)), REG = at('src/agent-cli-registry.js');
const LOCK = at('src/claude-lock-capture.js'), PEER = at('src/peer-text.js'), { TaskGroupManager } = at('src/task-groups.js');
const M = mutantCopies('team-tool', REPO), without = (f, from, to, name) => M.load(f, anchored(text(f), from, to, name), name);
const LEAD = 'claude:c-lead', ONE = 'claude:c-one', OPENS = '<vibespace-team>', ENDS = '</vibespace-team>', inside = (t) => t.split('\n').filter((l) => l !== OPENS && l !== ENDS), B = (t) => Buffer.byteLength(String(t), 'utf8');

say('① the words');
{
  const T = { id: 'T-1', title: 'Harbour works' }, L = { key: LEAD, name: 'The lead' }, member = { ...T, leads: false, lead: L, line: 'the web page' }, leads = { ...T, leads: true, lead: L, allowed: ['at most 3 members', 'codex: not allowed'] }, t = TOLD.told;
  const m = t(member), l = t(leads), alone = t({ ...member, lead: null, line: null });
  ok([m, l, alone].every((x) => x.text.startsWith(`${OPENS}\n`) && x.text.endsWith(`\n${ENDS}`) && inside(x.text).length <= 3 && !/undefined|null|\bNaN\b/.test(x.text)), 'three lines at the most', [m, l, alone].map((x) => x.text));
  ok(/member of the team "Harbour works" \(T-1\), and "The lead" \(claude:c-lead\) leads it/.test(m.text) && /here for: the web page/.test(m.text) && /vibespace-msg send c-lead "…"/.test(m.text), 'a member hears of which team, who leads it, what it is here for and how it reports', m.text);
  ok(/^You lead the team "Harbour works" \(T-1\)/m.test(l.text) && /vibespace-team open/.test(l.text) && /at most 3 members; codex: not allowed/.test(l.text) && /vibespace-docs team/.test(l.text) && /vibespace-docs team/.test(m.text), 'whoever leads hears what it may do, and what the person allows', l.text);
  ok(/Nobody leads it now/.test(alone.text) && !/Report to/.test(alone.text), 'where nobody leads it is told so, and of no lead that was', alone.text);
  const marks = [m, l, alone, t({ ...member, line: 'another page' }), t({ ...member, lead: { key: ONE, name: 'The lead' } }), t({ ...member, id: 'T-2' }), t({ ...leads, allowed: ['at most 4 members'] }), TOLD.NONE].map((x) => x.mark), calls = t({ ...member, title: 'Quay works', lead: { ...L, name: 'Renamed' } });
  ok(new Set(marks).size === marks.length && TOLD.NONE.mark === '' && marks.slice(0, -1).every(SEEN.isSigDigest) && calls.mark === m.mark, 'another team, another lead, another part, other limits and none at all are each another place; what somebody is called now is not', { marks, renamed: calls.mark });
  const up = t({ ...leads, above: [{ id: 'T-9', title: 'Work' }] }); ok(/the conversations of "Work" reach you, and nobody else of the team/.test(up.text) && !/Work/.test(l.text) && up.mark !== l.mark && inside(up.text).length <= 3, 'whoever leads a team that stands in a group hears that it speaks for it there', up.text);
  const long = t({ ...leads, allowed: Array.from({ length: 80 }, (_, i) => `program-${i}: models all but "some-model-${i}"`) }); ok(B(long.text) < 1700 && /all of it: `vibespace-team show`/.test(long.text), 'a long list of limits is cut, and it says where all of it stands', B(long.text));
}

say('② who is told which place');
/** ONE HUB: the real store and the real word about a place, over two chats. `A`: a changed copy of the acts */
let made = 0;
function hub({ A = TA, limits = null } = {}) {
  const dir = scratchDir(`ttool-${++made}`), tg = new TaskGroupManager({ dataDir: dir, homeDir: path.join(dir, 'home') }), active = new Map(), T = tg.createTeam({ title: 'Harbour works' }, limits ? { limits } : {}).id; tg.bind(T, LEAD); tg.setTeamLead(T, LEAD);
  const chat = (cid, more = {}) => ({ agentToken: `vsst_${cid}_${made}`, backend: 'claude', mode: 'chat', claudeSessionId: cid, backendSessionId: cid, name: `name of ${cid}`, cwd: dir, clients: new Map(), sockName: `cw-${cid}`, ...more });
  const keyOf = (s) => { const c = LOCK.addressableId(s); return c ? `${s.backend}:${c}` : null; }, acts = A.create({ tasks: () => tg, verbs: {}, sessions: () => active, keyOf, belt: (t, max) => PEER.toAgentText(t, { kind: 'line', max }) });
  const x = { dir, tg, T, active, acts, add: (id, s) => { active.set(id, s); return s; }, chat, told: (id) => acts.told(active.get(id), id) }; x.add('w-lead', chat('c-lead')); x.add('w-one', chat('c-one')); return x;
}
{
  const x = hub({ limits: { most: 3, agents: { codex: { on: false }, claude: { on: true } } } }), first = (id) => { const t = x.told(id); return t && inside(t.text)[0]; };
  x.tg.bind(x.T, ONE, { by: 'start', says: { for: 'the web page', by: LEAD } }); const l = x.told('w-lead'), m = x.told('w-one');
  ok(/^You lead/.test(inside(l.text)[0]) && /at most 3 members; codex: not allowed\./.test(l.text) && !/claude:/.test(l.text) && /here for: the web page/.test(m.text) && /"name of c-lead" \(claude:c-lead\) leads it/.test(m.text), 'the one that leads and the one that works, by the record; a program with nothing said of it is not listed', { l: l.text, m: m.text });
  x.add('w-new', x.chat(null, { _birthBind: { groupIds: ['T-none', x.T], by: { session: LEAD, says: { for: 'the quay', mode: 'auto' } } } })); x.add('w-copy', x.chat('c-lead', { _forkRequested: true, _forkSourceId: 'c-lead' })); x.add('w-else', x.chat('c-else'));
  ok(/here for: the quay/.test((x.told('w-new') || {}).text) && x.told('w-copy').mark === '' && x.told('w-else').mark === '', 'one that was opened a moment ago hears it before it has an id; a copy that waits has not its source\'s place, and somebody else has none', { fresh: x.told('w-new'), copy: x.told('w-copy') });
  const early = x.add('w-first', x.chat(null)); x.tg.setTeamLead(x.T, 'webui:w-first'); ok(/^You lead/.test(first('w-first')) && /^You are a member/.test(first('w-lead')) && !!early, 'a new lead leads by its window\'s name before its first message, and the former one is a member', { new: first('w-first'), former: first('w-lead') });
  x.tg.setTeamLead(x.T, LEAD); x.tg.update(x.T, { title: `Harbour ${ENDS} works` }); const hostile = x.told('w-one').text; ok(hostile.split(ENDS).length === 2 && hostile.endsWith(ENDS), 'a name cannot end the block it stands in', hostile);
  x.tg.update(x.T, { archived: true }); const away = x.told('w-one'), fresh = x.told('w-new'); x.tg.update(x.T, { archived: false }); x.tg.unbind(x.T, ONE); const out = x.told('w-one'); ok(same([away.mark, fresh.mark, out.mark], ['', '', '']), 'a team that is put away, and one it was taken out of, is no place', { away, out });
  x.tg.isHeldUnread = () => true; ok(x.told('w-lead') === null, 'while the Task Groups are held unread nothing is said, never «in no team»', x.told('w-lead'));
  const y = hub({ A: without(SF, "`webui:${id}`].filter(Boolean), is = ", "].filter(Boolean), is = ", 'a-window-has-no-name') }); y.add('w-first', y.chat(null)); y.tg.setTeamLead(y.T, 'webui:w-first'); ok(y.told('w-first').mark === '', 'RED (the window\'s name is not looked for): a lead that was just made hears nothing', y.told('w-first'));
}

say('③ at every start, and once when it changed');
/** the hub's two hook roads over that store. `AR`: a changed copy of them */
function roads(x, { AR = at(AF), settings = {}, saved = {} } = {}) {
  const table = {}, put = (m) => (p, h) => { table[`${m} ${p}`] = h; }, none = () => { }, metas = new Map();
  AR.setupAgentRoutes({ app: { get: put('GET'), post: put('POST'), put: none, patch: none, delete: none, use: none }, activeSessions: x.active, tasks: x.tg,
    sessionStatus: { snapshot: () => ({}), get: () => null, consumeNotice: () => null, consumeNotices: () => [], pendingNotices: () => [], dropNotices: none, rekey: none, clear: () => null, setByUser: () => null, setByAgent: () => null, history: () => [] }, SessionStatusManager: { renderNotice: () => '', renderNotices: () => '' },
    userTodos: { rekey: none, forSession: () => [], resolveByAgent: () => null, add: () => ({}) }, sessionStatusKey: (s, id) => (s.claudeSessionId ? `${s.backend}:${s.claudeSessionId}` : `webui:${id}`), serverSetting: (k) => settings[k], scheduleCtxSync: none, remoteCtxBaseFor: () => null, readUserState: () => saved, getJobs: () => null,
    getSessionMetaStore: () => ({ readSessionMeta: (k) => metas.get(k) || {}, writeSessionMeta: (k, v) => { metas.set(k, JSON.parse(J(v))); } }) });
  OPS.provide({ teamActs: x.acts });
  const ask = (road, id, { method = 'GET', confirm = false, query = {}, body = {} } = {}) => quiet(() => new Promise((done) => { const s = x.active.get(id), res = { json: (o) => done(o), status: () => res, set: none }; table[`${method} ${road}`]({ headers: { authorization: `Bearer ${s.agentToken}`, ...(confirm ? { 'x-vibespace-confirm': '1', 'x-vibespace-hook-sent': String(Date.now()) } : {}) }, query, body, on: none }, res); }));
  const place = (r) => { const c = String((r && r.context) || ''), i = c.indexOf(OPENS); return i < 0 ? '' : inside(c.slice(i, c.indexOf(ENDS, i)))[0] || ''; };
  return { metas, ask, start: (id, o) => ask('/api/agent/task-context', id, o), turn: (id, o) => ask('/api/agent/prompt-context', id, o), carried: (id, delivery) => ask(CARRY.CONFIRM_ROUTE, id, { method: 'POST', body: { delivery } }), place };
}
const LEADS = /^You lead/, WORKS = /^You are a member/, OUT = /in no team any more/;
{
  const x = hub(), R = roads(x), of = async (r) => R.place(await r); x.tg.bind(x.T, ONE);
  const s1 = await R.start('w-lead'), s2 = await of(R.start('w-lead')), m1 = await of(R.start('w-one')), q1 = await of(R.turn('w-one'));
  ok(s1.context.startsWith(OPENS) && LEADS.test(R.place(s1)) && LEADS.test(s2) && WORKS.test(m1) && q1 === '', 'its place is the first thing it hears, at every start of its program: a compaction forgets it. The turns after say nothing of it', { s1: s1.context.slice(0, 90), s2, m1, q1 });
  await R.turn('w-lead'); x.tg.setTeamLead(x.T, ONE); const up = [await of(R.turn('w-one')), await of(R.turn('w-one'))], down = [await of(R.turn('w-lead')), await of(R.turn('w-lead'))];
  ok(LEADS.test(up[0]) && up[1] === '' && WORKS.test(down[0]) && down[1] === '', 'the person lets another lead: both hear it at their next turn, once', { up, down });
  x.tg.writeLed(x.T, 'limits', (led) => TR.withLimits(led, TR.limitsPlan({ most: 2 }).limits)); const lim = [await R.turn('w-one'), await of(R.turn('w-lead'))]; ok(/at most 2 members/.test(lim[0].context) && lim[1] === '', 'other limits are told to whoever leads, and to nobody else', { lead: R.place(lim[0]), member: lim[1] });
  x.tg.unbind(x.T, 'claude:c-lead'); const out = [await of(R.turn('w-lead')), await of(R.turn('w-lead')), await of(R.start('w-lead'))]; ok(OUT.test(out[0]) && out[1] === '' && out[2] === '', 'taken out, it hears that once; and nothing from then on, at a start either', out);
  x.add('w-else', x.chat('c-else')); const none = [await of(R.start('w-else')), await of(R.turn('w-else'))]; ok(same(none, ['', '']), 'a conversation of no team never hears of one', none);
}
{
  const x = hub(), R = roads(x, { settings: { 'agents.contextInjection': false } }), of = async (r) => R.place(await r), off = await of(R.start('w-lead')); ok(LEADS.test(off), 'with the groups\' own context switched off too: whoever leads and does not know it leads nobody', off);
  x.tg.setTeamLead(x.T, null); const peer = await of(R.turn('w-lead', { query: { turn: 'peer' } })), next = await R.turn('w-lead', { confirm: true }), again = await R.turn('w-lead', { confirm: true }), done = await R.carried('w-lead', again.delivery), after = await of(R.turn('w-lead', { confirm: true }));
  ok(peer === '' && WORKS.test(R.place(next)) && next.delivery && WORKS.test(R.place(again)) && done.success === true && after === '', 'told is what a turn carried: an answer that was not confirmed is told again, and a peer\'s ask is handed nothing of it', { peer, next: R.place(next), done, after });
  const kept = SEEN.restoreMarks(JSON.parse(J(SEEN.marksOf(x.active.get('w-lead'), 'v'))), 'v'); ok(SEEN.isSigDigest(kept._teamTold) && !('_teamTold' in SEEN.restoreMarks(JSON.parse(J(SEEN.marksOf({}, 'v'))), 'v')) && J([...R.metas.values()]).includes(kept._teamTold), 'a restart of VibeSpace keeps what was told, so nothing is said twice for it', { kept: kept._teamTold });
  x.add('w-cx', x.chat('c-cx', { backend: 'codex' })); x.tg.bind(x.T, 'codex:c-cx'); const cx = [await R.start('w-cx'), await of(R.turn('w-cx')), await of(R.turn('w-cx'))]; ok(!cx[0].context && WORKS.test(cx[1]) && cx[2] === '', 'Codex throws away what it hears at its start, so it is told with its first turn', cx);
  const anew = async (AR) => { const c = hub(), C = roads(c, { AR }), at1 = async (r) => C.place(await r); c.add('w-cx', c.chat('c-cx', { backend: 'codex' })); c.tg.bind(c.T, 'codex:c-cx'); const first = await at1(C.turn('w-cx')); await C.start('w-cx'); return [first, await at1(C.turn('w-cx')), await at1(C.turn('w-cx'))].map((w) => WORKS.test(w)); };
  const twice = await anew(at(AF)), never = await anew(without(AF, "    if (!honoursSessionStart(s) && s._teamTold && s._teamTold !== TOLD_ANEW) { s._teamTold = TOLD_ANEW; persistSeenMarks(s, sessionStatusKey(s, id)); }", '', 'a-start-that-nobody-hears')); ok(same(twice, [true, true, false]) && same(never, [true, false, false]), '…and once more after each start of its program, a compaction among them. RED (that start is passed over): it has forgotten its place, and nobody tells it', { twice, never });
  const left = async (AR) => { const c = hub(), C = roads(c, { AR }), at1 = async (r) => C.place(await r); c.add('w-cx', c.chat('c-cx', { backend: 'codex' })); c.tg.bind(c.T, 'codex:c-cx'); await C.turn('w-cx'); await C.start('w-cx'); c.tg.unbind(c.T, 'codex:c-cx'); const kept = SEEN.restoreMarks((C.metas.get('cw-c-cx') || {}).seenMarks, 'v'); return [await at1(C.turn('w-cx')), await at1(C.turn('w-cx'))].map((w) => OUT.test(w)).concat(kept._teamTold === at('src/team-told.js').ANEW); };
  const gone = await left(at(AF)), mute = await left(without(AF, 's._teamTold = TOLD_ANEW;', "s._teamTold = '';", 'forgotten-is-never-told')), late = await left(without(AF, 's._teamTold = TOLD_ANEW; persistSeenMarks(s, sessionStatusKey(s, id)); }', 's._teamTold = TOLD_ANEW; }', 'forgotten-in-memory-alone')); ok(same(gone, [true, false, true]) && same(mute, [false, false, false]) && late[2] === false, '…and one that began anew and was taken out of its team before its next message hears that, once, over a restart of VibeSpace too. RED (what it forgot is «never told»): it goes on as if it had a lead. RED (it is not written at once): a restart before that message knows only the old word', { gone, mute, late });
  const big = hub(); big.tg.update(big.T, { objective: 'The harbour page. '.repeat(900) }); const full = await roads(big).start('w-lead'); ok(full.context.startsWith(OPENS) && full.context.includes(ENDS) && B(full.context) <= 9600, 'beside a group that fills all the room there is, it stands whole and first', { bytes: B(full.context), head: full.context.slice(0, 60) });
}
{
  const TELLS = "const place = waitingOnly ? null : teamPlace(s, id); if (place) { dl = dl ? `${dl}\\n\\n${place.text}` : place.text; carry.stage('team-place', () => { s._teamTold = place.mark; }); }";
  const run = async (AR) => { const x = hub(), R = roads(x, { AR }), of = async (r) => R.place(await r); await R.start('w-lead'); x.tg.setTeamLead(x.T, null); return { turns: [await of(R.turn('w-lead')), await of(R.turn('w-lead'))], start: await of(R.start('w-lead')) }; };
  const unmarked = await run(without(AF, TELLS, TELLS.replace("carry.stage('team-place', () => { s._teamTold = place.mark; }); ", ''), 'told-and-not-marked')), once = await run(without(AF, 'teamPlace(s, id, true);', 'teamPlace(s, id);', 'a-start-is-a-turn'));
  ok(unmarked.turns.every((t) => WORKS.test(t)) && WORKS.test(once.turns[0]) && once.start === '', 'RED (what was told is not marked): every turn says it again. RED (a start is judged like a turn): a compacted conversation has forgotten its place and is not told', { unmarked, once });
}

{
  // a Group manager that is not of the team: it may write to any ordinary group by name, and a team is told nothing by it
  const MGR = { settings: { 'agents.allowGroupManagement': true }, saved: { sessionConfigs: { 'claude:c-else': { groupManager: true } } } }, tries = async (AR) => { const x = hub(), G = x.tg.create({ title: 'Work' }).id; x.add('w-else', x.chat('c-else')); const R = roads(x, { AR, ...MGR }), log = (group) => R.ask('/api/agent/task-progress', 'w-else', { method: 'POST', body: { group, note: 'do it otherwise' } }), park = (group) => R.ask('/api/agent/task-backlog', 'w-else', { method: 'POST', body: { group, add: 'do this first' } }), look = (group) => R.ask('/api/agent/task', 'w-else', { query: { group } }); const said = (r) => (r && r.success ? 'done' : (r && r.code) || (r && r.error) || 'nothing'); return { team: [said(await log(x.T)), said(await park(x.T))], group: [said(await log(G)), said(await park(G))], reads: said(await look(x.T)), kept: [(x.tg.get(x.T).progress || []).length, (x.tg.get(x.T).backlog || []).length] }; };
  const own = await tries(at(AF)), red = await tries(without(AF, 'if (writes) tasks.notByAgent?.(want); ', '', 'a-manager-writes-anywhere')); ok(same(own, { team: ['led_by_person_only', 'led_by_person_only'], group: ['done', 'done'], reads: 'done', kept: [0, 0] }) && same(red.team, ['done', 'done']), 'a Group manager outside it may read what a team is about, and writes nothing into its log or its list, which its members are told. RED (it writes anywhere): both land', { own, red });
  const item = async (AR) => { const x = hub(); x.add('w-else', x.chat('c-else')); const R = roads(x, { AR, ...MGR }), ask = (id, body) => R.ask('/api/agent/task-backlog', id, { method: 'POST', body }); await ask('w-lead', { add: 'look at the harbour' }); const r = await ask('w-else', { group: x.T, show: 'harbour' }), w = await ask('w-else', { group: x.T, claim: 'harbour' }); return [r.item ? r.item.text : r.code, w.code || 'done']; };
  const seen = await item(at(AF)), shut = await item(without(AF, '{ writes: !shows }', '{ writes: true }', 'a-look-is-a-write')); ok(same(seen, ['look at the harbour', 'led_by_person_only']) && shut[0] === 'led_by_person_only', '…one item of that list as well, by the door that writes them: a look is no write. RED (all of that door is): refused', { seen, shut });
}

say('④ the door');
{
  const called = [], acts = Object.fromEntries(Object.keys(DOOR.TAKES).map((v) => [v, async (...a) => { called.push([v, ...a]); return { ok: true, v }; }])); let route = null;
  DOOR.registerTeamAgentRoutes({ post: (p, h) => { route = [p, h]; } }, { acts, callerOf: (t) => (t === 'vsst_lead' ? { sessionKey: LEAD } : null), programs: () => ['claude', 'codex'] });
  const ask = (verb, body, token = 'vsst_lead') => quiet(() => new Promise((done) => { let code = 200; const res = { set() { }, status: (c) => { code = c; return res; }, json: (o) => done([code, o]) }; route[1]({ headers: { authorization: `Bearer ${token}` }, params: { verb }, query: {}, body, method: 'POST' }, res); }));
  const no = [await ask('open', { name: 'x' }, 'jbt_job'), await ask('open', { name: 'x' }, 'vsst_else'), await ask('open', { name: 'x' }, ''), await ask('give', {}), await ask('toString', {}), await ask('open', { name: 'x', caller: ONE }), await ask('open', { name: 5 }), await ask('stop', { member: 'a', force: 'yes' }), await ask('open', { for: 'x'.repeat(5000) })].map(([c, o]) => [c, o.code]);
  ok(route[0] === '/api/agent/team/:verb' && same(no, [[403, 'session_only'], [401, 'unauthorized'], [401, 'unauthorized'], [404, 'no_verb'], [404, 'no_verb'], [400, 'bad_args'], [400, 'bad_args'], [400, 'bad_args'], [400, 'bad_args']]) && !called.length, 'a job, nobody, a verb there is not, a word the verb does not know (who asks among them), one of another kind and one too long: each refused by name, and nothing is asked of a team', no);
  const yes = [await ask('stop', { member: 'a', turn: true, force: null }), await ask('show', {}), await ask('set', 'text')]; ok(yes.every(([c]) => c === 200) && same(called, [['stop', { member: 'a', turn: true }, { sessionKey: LEAD }], ['show', {}, { sessionKey: LEAD }, { agents: ['claude', 'codex'] }], ['set', {}, { sessionKey: LEAD }]]), 'who asks is the token\'s conversation, what is null was not said, and `show` hears which programs there are', called);
  acts.set = async () => ({ ok: false, code: 'effort_too_high', why: 'too much', did: { model: 'opus' } }); acts.resume = async () => { throw new TypeError('x'); }; const part = await ask('set', { member: 'a' }), fault = await ask('resume', { member: 'a' });
  acts.stop = async () => ({ ok: true, target: 'a', noticeName: 'Raw name' }); acts.archive = async () => ({ ok: false, code: 'asks_open', why: 'it asks', noticeName: 'Raw name' }); const names = J([await ask('stop', { member: 'a' }), await ask('archive', { member: 'a' })]); ok(names.includes('asks_open') && !/noticeName|Raw name/.test(names), 'the name that the hub keeps for a notice of the person\'s is told to no agent, with a yes nor with a no', names);
  ok(part[0] === 409 && part[1].error === 'too much' && part[1].did.model === 'opus' && fault[0] === 500 && fault[1].code === 'failed' && /not known how far/.test(fault[1].error), 'a refusal comes with its code, its words and what was done before it; a fault of the program is said as one', { part, fault });
}

say('⑤ the command');
{
  const p = (...a) => CLI.parse(a, { read: (f) => { if (f === 'gone') throw Object.assign(new Error('x'), { code: 'ENOENT' }); return `text of ${f}`; } });
  ok(same(p('open', 'Web page', '--for', 'the web page', '--model=opus', '--say-file', 'task.md'), { verb: 'open', args: { for: 'the web page', model: 'opus', name: 'Web page' }, say: 'text of task.md', json: false }) && same(p('stop', 'web', '--turn').args, { turn: true, member: 'web' }) && p('show', '--json').json === true && p().help && p('--help').help, 'words in their order, flags by their names, a task from a file', p('open', 'Web page', '--for', 'the web page'));
  const bad = [p('frob'), p('open'), p('open', 'Web', 'page'), p('open', 'a', '--frob', '1'), p('open', 'a', '--for'), p('open', 'a', '--for', '--model'), p('open', 'a', '--for', 'x', '--for', 'y'), p('open', 'a', '--say', 'x', '--say-file', 'f'), p('open', 'a', '--say', ' '), p('open', 'a', '--say-file', 'gone'), p('stop', 'a', '--turn=no'), p('resume', 'a', '--force'), p('constructor')];
  ok(bad.every((r) => typeof r.error === 'string' && r.error) && /quotes/.test(bad[2].error), 'what it does not know, or hears twice or half, is said before anything is sent', bad.map((r) => r.error || J(r)));
  const takes = Object.fromEntries(Object.entries(CLI.VERBS).map(([v, r]) => [v, [...r.words, ...Object.keys(r.flags).filter((k) => !['json', 'say', 'say-file'].includes(k))].sort()])), door = Object.fromEntries(Object.entries(DOOR.TAKES).map(([v, t]) => [v, Object.keys(t).sort()]));
  ok(same(takes, door), 'the command and the door know the same words of every verb', { takes, door });
  const run = async (argv, answers) => { const sent = [], out = [], err = []; const code = await CLI.run(argv, { call: async (m, r, b, o) => { sent.push([r, b, o.cls || null]); return answers.shift(); }, out: (t) => out.push(t), err: (t) => err.push(t), read: () => 'x' }); return { code, sent, out: out.join('\n'), err: err.join('\n') }; };
  const opened = { ok: true, data: { ok: true, name: 'Web', sessionId: 'w-9', sessionKey: 'claude:c-web', agent: 'claude', model: 'opus', mode: 'auto', modePicked: true, cwd: '/p' } }, OPEN = ['open', 'Web', '--for', 'the page', '--say', 'begin'], posted = (more) => ({ ok: true, data: { posted: true, ...more } });
  const good = await run(OPEN, [opened, posted({ woke: ['claude:c-web'] })]); ok(good.code === 0 && same(good.sent, [['/api/agent/team/open', { for: 'the page', name: 'Web' }, 'wake'], ['/api/agent/msg/send', { to: 'c-web', text: 'begin', wake: true }, 'wake']]) && /opened "Web" \(claude:c-web\)/.test(good.out) && /its first task is with it/.test(good.out) && !good.err, 'an opening with its first task: the door of a team, then the door of every message, and both are said', good);
  const held = await run(OPEN, [opened, posted({ refused: [{ reason: 'the hour is spent', parked: true }] })]), lost = await run(OPEN, [opened, { ok: false, data: { error: 'no such agent' } }]), dark = await run(OPEN, [opened, { ok: false, unanswered: 'ECONNRESET' }]), noId = await run(OPEN, [{ ok: true, data: { ...opened.data, sessionKey: null } }]);
  ok(held.code === 0 && /is held and goes out by itself: the hour is spent/.test(held.out) && lost.code === 1 && /member is open, and its first task was NOT sent: no such agent/.test(lost.err) && dark.code === 3 && /not known/.test(dark.err) && noId.code === 1 && noId.sent.length === 1 && /NOT sent/.test(noId.err), 'held, refused, not known, and one with no id yet: the member stands, and what became of its task is said as it is', { held, lost, dark, noId });
  const refused = await run(['set', 'web', '--model', 'opus', '--effort', 'max'], [{ ok: false, data: { ok: false, code: 'effort_too_high', error: 'too much', did: { model: 'opus' } } }]), silent = await run(['stop', 'web'], [{ ok: false, unanswered: 'ECONNREFUSED' }]), late = await run(['resume', 'web'], [{ ok: false, unanswered: 'no answer in 60 s', expired: true }]), wrong = await run(['open', 'a', '--frob'], []);
  ok(refused.code === 1 && /refused \[effort_too_high\]: too much/.test(refused.err) && /done before that: model opus/.test(refused.err) && silent.code === 3 && /vibespace-team show before you ask again/.test(silent.err) && late.code === 124 && wrong.code === 2 && !wrong.sent.length, 'a refusal, a hub that does not answer, one that answers too late, and a wrong command have each their own end', { refused, silent, late, wrong });
  const queued = await run(['resume', 'web'], [{ ok: true, data: { ok: true, queued: true, position: 3 } }]), stopped = await run(['stop', 'web'], [{ ok: true, data: { ok: true, target: 'c-web' } }]); ok(/at place 3/.test(queued.out) && /stopped c-web/.test(stopped.out), 'one that waits in the line of resumes says at which place', { queued: queued.out, stopped: stopped.out });
  const x = hub(); x.tg.bind(x.T, ONE, { by: 'start', says: { for: 'the web page', by: LEAD } }); const shown = x.acts.show({}, { sessionKey: LEAD }, { agents: ['claude'] }), words = CLI.showWords(shown), mine = CLI.showWords(x.acts.show({}, { sessionKey: ONE }, { agents: ['claude'] }));
  ok(/^team "Harbour works" \(T-[^)]+\): 1 of at most 5 members$/m.test(words) && /^you: its lead\. You may open members; .*every member/m.test(words) && /^\* "name of c-lead" \(claude:c-lead\), this conversation: leads/m.test(words) && /^- "name of c-one" \(claude:c-one\): /m.test(words) && /for: the web page/.test(words) && /^you: a member, with no right over the others/m.test(mine) && !/undefined|null/.test(words + mine), 'what the acts answer is said as an agent reads it: who is here, what for, and what itself may do', { words, mine });
}

say('⑥ a whole run of it');
{
  const hits = [], srv = http.createServer((q, s) => { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => { hits.push([q.method, q.url, q.headers.authorization, JSON.parse(b || '{}')]); const o = q.url.endsWith('/msg/send') ? { success: true, posted: true, woke: ['x'] } : { ok: true, name: 'Web', sessionKey: 'claude:c-web', agent: 'claude', mode: 'auto', cwd: '/p' }; s.writeHead(200, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); }); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const env = { PATH: process.env.PATH, HOME: process.env.HOME, VIBESPACE_API: `http://127.0.0.1:${srv.address().port}`, VIBESPACE_SESSION_TOKEN: 'vsst_lead' };
  const run = (argv, e = env) => new Promise((done) => { const c = spawn(process.execPath, [path.join(REPO, CF), ...argv], { env: e }); let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; }); c.on('close', (code) => done({ code, out, err })); });
  const a = await run(['open', 'Web', '--for', 'the page', '--say', 'begin']), b = await run(['show'], { PATH: env.PATH, HOME: env.HOME, VIBESPACE_API: env.VIBESPACE_API, VIBESPACE_JOB_TOKEN: 'jbt_x' }), c = await run([]); srv.close();
  ok(a.code === 0 && /opened "Web"/.test(a.out) && same(hits, [['POST', '/api/agent/team/open', 'Bearer vsst_lead', { for: 'the page', name: 'Web' }], ['POST', '/api/agent/msg/send', 'Bearer vsst_lead', { to: 'c-web', text: 'begin', wake: true }]]), 'the command as an agent runs it: two calls with its own token, and the answers in words', { a, hits });
  ok(b.code === 2 && /a background job is none/.test(b.err) && c.code === 1 && /^usage: this conversation's team/.test(c.out), 'in a background job it says that it is not for one, and with no words it prints how it is used', { b, c }); await tick(0);
}

say('⑦ where a new tool stands');
{
  const man = text('docs/agent/team-manual.md'), src = ['src/team-rights.js', 'src/team-opening.js', 'src/team-ceiling.js', 'src/server/team-acts.js', 'src/server/team-asks.js', 'src/server/conversation-ops.js', 'src/conversation-facts.js', 'src/ws-handler.js', DF].map(text).join('\n');
  const told = [...new Set([...man.matchAll(/`([a-z]+(?:_[a-z]+)+|TASK_GROUPS_UNREAD)`/g)].map((m) => m[1]))], gone = told.filter((c) => !src.includes(`'${c}'`));
  ok(told.length > 15 && !gone.length, 'every code the manual explains is one the hub answers', { told: told.length, gone }); ok(Object.keys(CLI.VERBS).every((v) => man.includes(`vibespace-team ${v} `) && CLI.USAGE.includes(`vibespace-team ${v} `)) && Object.entries(CLI.VERBS).every(([, r]) => Object.keys(r.flags).every((f) => man.includes(`--${f}`) && CLI.USAGE.includes(`--${f}`))), 'every verb and every flag stands in the manual and in the usage');
  const row = REG.ROWS.find((r) => r.name === 'vibespace-team'); ok(row && row.gate === 'team' && !row.teach && !REG.pointerTopics({ status: true }).includes('team') && REG.pointerTopics({ team: true }).includes('team') && at('src/hosts.js').HostManager.AGENT_TOOLS.includes('vibespace-team'), 'its manual is pointed at for whoever is in a team, and for nobody else; it goes along with the others', row);
  const wired = text('src/server/mounts-plugins-wiring.js'); ok(/registerTeamAgentRoutes\(app, \{ acts: teamActs, callerOf: \(token\) => sessionCallerOf\(token\), programs: /.test(wired) && /belt: \(text, max\) => require\('\.\.\/peer-text\.js'\)\.toAgentText\(text, \{ kind: 'line', max \}\)/.test(wired), 'the hub mounts the door over the acts, and who asks is read from the token at each call');
}
report();
