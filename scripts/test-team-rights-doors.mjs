#!/usr/bin/env node
// test-team-rights-doors — A SHARE IN A TEAM, AT THE REAL DOORS (row B-5418, 主开发 r18278 (4), lane bl-design): the Task Group store, the live conversations, the one store of the grants, and each door's own engine with its own judge.
// The reading itself, and its laws, are test-grant-held's; here is that a door asks it, at every verdict, and that its own Save loses nothing.
//   ① the table names every door whose rows may name a place in a team (grant-model TEAM_DOORS), each asked by its own verdict
//   ② whoever leads now, and whom it shares with; another leads, one leaves, the team is put away: the same row, no write of it
//   ③ RED, every door: over a store that answers the row as stored instead, nobody of the team is let in
//   ④ a Save by the door's own road, silent on the team, loses none of it; «nobody» takes it all; one goes by its name
//   ⑤ a list as it holds today, handed to a door's own Save, is refused by the writer
//   ⑥ while who is in what cannot be read, a door says so, and does not say «no»
// Run: node scripts/test-team-rights-doors.mjs
import { scratchDir } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), src = (f) => require(path.join(REPO, 'src', f));
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), quiet = { log() { }, info() { }, warn() { }, error() { } };
const ROOT = scratchDir('teamrights'), sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const GM = src('grant-model.js'), GS = src('server/grants-store.js'), TF = src('server/team-facts.js'), { TaskGroupManager } = src('task-groups.js');

// ── the scene: one team, its lead and two members, and somebody of no team ──────────────────────────────────
const cid = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, key = (c) => `claude:${c}`, WHO = { lead: cid(1), one: cid(2), two: cid(3), out: cid(4) }, IDS = Object.keys(WHO);
const live = new Map(IDS.map((w, i) => [`w-${w}`, { backend: 'claude', claudeSessionId: WHO[w], backendSessionId: WHO[w], name: `Conversation ${w}`, cwd: `/w/${w}`, mode: 'chat', _browserKey: `bk-0000b00${i}` }]));
const real = GS.create({ memory: true }); let blind = false, unread = false;
/** the one store, as every door has it; `blind`: one that answers the row as it is stored to whoever asks for today's (③) */
const grants = new Proxy(real, { get: (o, k) => (blind && k === 'heldRows' ? o.rowsFor : blind && k === 'heldOfDoor' ? o.rowsOfDoor : o[k]) });
const tasks = new TaskGroupManager({ dataDir: sub('groups'), homeDir: sub('home'), grants }), T = tasks.createTeam({ title: 'Harbour works' }).id;
for (const w of ['lead', 'one', 'two']) tasks.bind(T, key(WHO[w])); tasks.setTeamLead(T, key(WHO.lead));
const statusKey = (s, id) => (s.claudeSessionId ? key(s.claudeSessionId) : `webui:${id}`), READ = new Error('not read');
const store = new Proxy(tasks, { get: (o, k) => (k === 'isHeldUnread' ? () => unread : k === 'unreadRefusal' ? () => 'not read' : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
const groupsOf = (s, id) => { if (unread) throw READ; return tasks.groupIdsForGrant({ sessionKey: statusKey(s, id), cwd: s.cwd }); }, lineageOf = (ids) => { if (unread) throw READ; return tasks.grantGroupsOf(ids).inherited; };
real.setTeams(TF.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended: (tk, c) => ({ groups: tk.memberIds({ sessionKey: key(c) }), inherited: [] }) }));

const post = { kind: 'post', team: T }, share = (to, from) => ({ kind: 'member', team: T, key: WHO[to], from: WHO[from] }), conv = (w) => ({ kind: 'conversation', key: WHO[w] });
const IN = 'in', NO = 'no', WAIT = 'not known now', said = (v) => (v && v.ok ? IN : v && v.code === 'not_granted' ? NO : v && v.code === 'groups_unreadable' ? WAIT : `? ${v && v.code}`), thrown = (fn, codes) => { try { fn(); return IN; } catch (e) { return codes[e.code] || `? ${e.code || e.message}`; } };

// ── the doors: `row` = [door, resource, what each entry carries], `ask` = its own verdict, `save` = its own Save that names `out` and nothing of the team, `none` = «nobody» by it, `held` = its Save handed today's list ──
const ends = [], HOST = { id: 'host-1', name: 'Box', transport: 'ssh' }, hosts = { list: () => [HOST], get: () => HOST, setExitAccess: (id, exit) => { HOST.exit = exit; } };
const X = src('exit-reach.js'), exit = new (src('exit-proxy.js').ExitProxyManager)({ hosts, log() { }, grants, groupNameOf: () => '', sessionsMap: () => live, timers: { set: () => null, clear() { } }, groupsOf, lineageOf });
const APP = { id: 'win-1', label: 'App', state: 'ready', pids: { app: 4242 }, backend: 'vnc-display' }, R = src('window-reach.js');
const windows = src('server/window-targets-engine.js').create({ keeper: { listApps: () => [APP], get: (id) => (id === APP.id ? APP : null), sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, registry: () => [] }, dataDir: sub('windows'), env: () => ({}), activeSessions: live,
  bins: { xdotool: null, gdbus: null }, log: quiet, procExe: () => null, grants, wt: { ...src('window-targets.js'), probeA11y: async () => ({ ok: false, apps: 0, why: 'no bus here' }) }, groupsOf, lineageOf });
ends.push(async () => { await windows.auditWritten(); windows.shutdown(); });
const LINK = 'cn-0123456789ab', connections = src('server/connection-door.js').create({ activeSessions: live, getStore: () => ({ readable: () => true, get: (id) => ({ id, label: 'Gate', lastReading: null }) }), getGrants: () => grants, serverSetting: (k) => k === 'connections.cliLogins', env: {}, log: quiet, groupsOf, lineageOf });
const as = (w) => { const id = `w-${w}`; return { id, sessionId: id, s: live.get(id), session: live.get(id) }; };
const DOORS = {
  connection: {
    row: ['connection', LINK], ask: (w) => { const v = connections.judge(LINK, as(w)); return v.ok ? IN : /cannot be read right now/.test(v.error) ? WAIT : v.code === 'not_granted' ? NO : `? ${v.code}`; },
    save: () => real.set('connection', LINK, { to: [conv('out')], except: [] }), none: () => real.set('connection', LINK, { to: [], except: [] }), held: () => real.set('connection', LINK, { to: real.heldRows('connection', LINK)[0].to, except: [] }),
  },
  exit: {
    row: ['exit', 'host-1:run'], ask: (w) => { const j = exit._judge(live.get(`w-${w}`), `w-${w}`, HOST.id, 'run'); return said(j.verdict || j.refusal); },
    save: () => exit.setAccess(HOST.id, { run: { mode: 'only', who: [conv('out')] }, base: exit.view(HOST.id).base }), none: () => exit.setAccess(HOST.id, { run: { mode: 'nobody' }, base: exit.view(HOST.id).base }),
    held: () => real.setMany(X.exitRows(exit.lent(HOST.id), HOST.id)),
    also: () => { const s = exit.view(HOST.id); return s.access.run.who.length === 0 && s.access.run.mode === 'only' && !J(s).includes('worked'); },
  },
  window: {
    row: ['window', APP.id, { origin: 'user' }], ask: (w) => thrown(() => windows.fillReach(APP.id, as(w)), { not_exposed: NO, reach_unreadable: WAIT }),
    save: () => windows.grantReach(APP.id, { kind: 'session', id: WHO.out }), none: () => real.set('window', APP.id, { to: [], except: [] }),
    held: () => real.set('window', APP.id, { ...R.rowOfRecord(R.recordOfRows(APP.id, 'auto', real.heldRows('window', APP.id))) }),
  },
};
const asked = async (d) => { const out = {}; for (const w of IDS) out[w] = await d.ask(w); return out; }, is = (lead, one, two, out = NO) => ({ lead, one, two, out });
const put = (d, to) => { const [door, res, more] = d.row, r = real.set(door, res, { to: to.map((e) => ({ ...e, ...(more || {}) })), except: [] }); if (!r.ok) throw new Error(`the row of ${door} is refused: ${r.code} ${r.error}`); };
const places = (d) => (real.rowsFor(d.row[0], d.row[1])[0] || { to: [] }).to.filter(GM.ofTeam).map(GM.principalKey), BOTH = [post, share('one', 'lead')].map(GM.principalKey);

console.log('① the table');
ok(same(Object.keys(DOORS).sort(), [...GM.TEAM_DOORS].sort()), `every door that takes a place in a team is asked here: ${Object.keys(DOORS).join(', ')}`, { table: Object.keys(DOORS), model: GM.TEAM_DOORS });

for (const [name, d] of Object.entries(DOORS)) {
  console.log(`— ${name}`);
  put(d, [post, share('one', 'lead')]); const stored = J(real.rowsFor(d.row[0], d.row[1])), got = [], want = [];
  const step = async (words, w) => { got.push([words, await asked(d)]); want.push([words, w]); };
  await step('as it is given', is(IN, IN, NO));
  tasks.setTeamLead(T, key(WHO.two)); await step('another leads', is(NO, NO, IN));
  tasks.setTeamLead(T, key(WHO.lead)); tasks.unbind(T, key(WHO.one), { by: 'person' }); await step('the member left', is(IN, NO, NO)); tasks.bind(T, key(WHO.one), { by: 'person' });
  tasks.update(T, { archived: true }); await step('the team is put away', is(NO, NO, NO)); tasks.update(T, { archived: false }); await step('and brought back', is(IN, IN, NO));
  ok(same(got, want) && J(real.rowsFor(d.row[0], d.row[1])) === stored, `② ${name}: whoever leads now and the one it shares with, five times over one row that nobody wrote again`, got.filter((g, i) => !same(g, want[i])));
  blind = true; const dark = await asked(d); blind = false; ok(same(dark, is(NO, NO, NO)), `③ RED, ${name} (it judges the row as it is stored): the lead and the member are let in by nothing`, dark);
  if (d.also) ok(d.also(), `${name}: its page reads the row as stored, and no line of it is a person of the team`);
  const s = await d.save(), after = places(d); ok((!s || s.ok !== false) && same(after.sort(), [...BOTH].sort()) && same(await asked(d), is(IN, IN, NO, IN)), `④ ${name}: a Save that adds one and says nothing of the team keeps both, and all three are let in`, { s, after, now: await asked(d) });
  const h = await d.held(); ok(h && h.ok === false && h.code === 'worked_out', `⑤ ${name}: today's list handed to its own Save is refused by the writer`, h);
  unread = true; const wait = [await d.ask('lead'), await d.ask('one'), await d.ask('out')]; unread = false; ok(same(wait, [WAIT, WAIT, IN]), `⑥ ${name}: while nobody can read who is in what: «not known», and whoever is named by the person goes on`, wait);
  real.set(d.row[0], d.row[1], { to: [conv('out')].map((e) => ({ ...e, ...(d.row[2] || {}) })), except: [], removePlaces: [BOTH[0]] }); ok(same(places(d), [BOTH[1]]) && same(await asked(d), is(NO, NO, NO, IN)), `④ ${name}: the place of whoever leads goes by its name; the share stays, and gives nothing now`, places(d));
  await d.none(); ok(!places(d).length && same(await asked(d), is(NO, NO, NO)), `④ ${name}: «nobody» is nobody, the team with it`, places(d));
}
for (const e of ends) await e();
report();
