#!/usr/bin/env node
// test-team-rights-doors — A SHARE IN A TEAM, AT THE REAL DOORS (row B-5418, 主开发 r18278 (4), lane bl-design): the Task Group store, the live conversations, the one store of the grants, and each door's own engine with its own judge.
// The reading itself, and its laws, are test-grant-held's; here is that a door asks it, at every verdict, and that its own Save loses nothing.
//   ① the table names every door whose rows may name a place in a team (grant-model TEAM_DOORS), each asked by its own verdict
//   ② whoever leads now, and whom it shares with; another leads, one leaves, the team is put away: the same row, no write of it
//   ③ RED, every door: over a store that answers the row as stored instead, nobody of the team is let in: a place is no name, and a share that nobody worked out is «not known»
//   ④ a Save by the door's own road, silent on the team, loses none of it; «nobody» takes it all; one goes by its name
//   ⑤ a list as it holds today, handed to a door's own Save, is refused by the writer
//   ⑥ while who is in what cannot be read, a door says so, and does not say «no»
//   ⑦ a browser that somebody HOLDS by its place in the team goes when another leads, and a browser shared in a team is nobody's own
//   ⑧ one login shared by somebody who may use every login of its site: that login, and no other one
//   ⑩ an automation key: a share stands in the row of whoever shares it, with that grant's mode and reach, and goes with it
//   ⑪ a vault entry: the seal is looked at before anything is worked out; hosts and ends only get narrower; an hour's leave is one conversation's; a use is counted for the place
//   ⑫ NOT FOR THIS ONE, at every door: the team has the thing by its group's own entry and by a share, and the member it is kept from has neither, until the word is taken back; RED: a door whose list of that member does not say it
//   ⑨ the chats: one of them shared by whoever has the whole account, by a rule too; what is said of one chat is what holds there; sending with nobody asked, and a watch, go the same way
// Run: node scripts/test-team-rights-doors.mjs
import { scratchDir, anchored } from './scratch.mjs';   // FIRST (B-ba47): the re-home before any of this suite's code
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), src = (f) => require(path.join(REPO, 'src', f));
const { ok, report } = checker(), J = JSON.stringify, same = (a, b) => J(a) === J(b), quiet = { log() { }, info() { }, warn() { }, error() { } };
const ROOT = scratchDir('teamrights'), sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const GM = src('grant-model.js'), TR = src('team-record.js'), GS = src('server/grants-store.js'), TF = src('server/team-facts.js'), { TaskGroupManager } = src('task-groups.js');

// ── the scene: one team, its lead and two members, and somebody of no team ──────────────────────────────────
const cid = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, key = (c) => `claude:${c}`, WHO = { lead: cid(1), one: cid(2), two: cid(3), out: cid(4) }, IDS = Object.keys(WHO);
const live = new Map(IDS.map((w, i) => [`w-${w}`, { backend: 'claude', claudeSessionId: WHO[w], backendSessionId: WHO[w], name: `Conversation ${w}`, cwd: `/w/${w}`, mode: 'chat', _browserKey: `bk-0000b00${i}` }]));
const real = GS.create({ memory: true }); let blind = false, unread = false, deaf = false;
/** the one store, as every door has it; `blind`: one that answers the row as it is stored to whoever asks for today's (③) */
const grants = new Proxy(real, { get: (o, k) => (blind && k === 'heldRows' ? o.rowsFor : blind && k === 'heldOfDoor' ? o.rowsOfDoor : blind && k === 'heldFrom' ? (rs) => rs : o[k]) });
const tasks = new TaskGroupManager({ dataDir: sub('groups'), homeDir: sub('home'), grants }), T = tasks.createTeam({ title: 'Harbour works' }).id;
for (const w of ['lead', 'one', 'two']) tasks.bind(T, key(WHO[w])); tasks.setTeamLead(T, key(WHO.lead));
const statusKey = (s, id) => (s.claudeSessionId ? key(s.claudeSessionId) : `webui:${id}`), READ = new Error('not read');
const store = new Proxy(tasks, { get: (o, k) => (k === 'isHeldUnread' ? () => unread : k === 'unreadRefusal' ? () => 'not read' : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
/** `deaf`: the lists of a caller without the word of its lead (⑫, red) */
const groupsOf = (s, id) => { if (unread) throw READ; const ids = tasks.groupIdsForGrant({ sessionKey: statusKey(s, id), cwd: s.cwd }); return deaf ? ids.filter((x) => !x.includes('#not:')) : ids; }, lineageOf = (ids) => { if (unread) throw READ; return tasks.grantGroupsOf(ids).inherited; };
real.setTeams(TF.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended: (tk, c) => ({ groups: tk.memberIds({ sessionKey: key(c) }), inherited: [] }) }));

const post = { kind: 'post', team: T }, share = (to, from) => ({ kind: 'member', team: T, key: WHO[to], from: WHO[from] }), conv = (w) => ({ kind: 'conversation', key: WHO[w] }), TEAM = { kind: 'group', id: T };
/** the lead's word on one member: that thing is not for it, and is again */
const keeps = (what, w = 'one') => tasks.writeLed(T, 'a trial', (l) => TR.withNot(l, key(WHO[w]), what)), lets = (what, w = 'one') => tasks.writeLed(T, 'a trial', (l) => TR.withoutNot(l, key(WHO[w]), what));
const IN = 'in', NO = 'no', WAIT = 'not known now', said = (v) => (v && v.ok ? IN : v && v.code === 'not_granted' ? NO : v && v.code === 'groups_unreadable' ? WAIT : `? ${v && v.code}`), thrown = (fn, codes) => { try { fn(); return IN; } catch (e) { return codes[e.code] || `? ${e.code || e.message}`; } };

// ── the doors: `row` = [door, resource, what each entry carries], `ask` = its own verdict, `save` = its own Save that names `out` and nothing of the team, `none` = «nobody» by it, `held` = its Save handed today's list ──
const ends = [], HOST = { id: 'host-1', name: 'Box', transport: 'ssh' }, hosts = { list: () => [HOST], get: () => HOST, setExitAccess: (id, exit) => { HOST.exit = exit; } };
const X = src('exit-reach.js'), exit = new (src('exit-proxy.js').ExitProxyManager)({ hosts, log() { }, grants, groupNameOf: () => '', sessionsMap: () => live, timers: { set: () => null, clear() { } }, groupsOf, lineageOf });
const APP = { id: 'win-1', label: 'App', state: 'ready', pids: { app: 4242 }, backend: 'vnc-display' }, R = src('window-reach.js');
const windows = src('server/window-targets-engine.js').create({ keeper: { listApps: () => [APP], get: (id) => (id === APP.id ? APP : null), sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, registry: () => [] }, dataDir: sub('windows'), env: () => ({}), activeSessions: live,
  bins: { xdotool: null, gdbus: null }, log: quiet, procExe: () => null, grants, wt: { ...src('window-targets.js'), probeA11y: async () => ({ ok: false, apps: 0, why: 'no bus here' }) }, groupsOf, lineageOf });
ends.push(async () => { await windows.auditWritten(); windows.shutdown(); });
const LINK = 'cn-0123456789ab', connections = src('server/connection-door.js').create({ activeSessions: live, getStore: () => ({ readable: () => true, get: (id) => ({ id, label: 'Gate', lastReading: null }) }), getGrants: () => grants, serverSetting: (k) => k === 'connections.cliLogins', env: {}, log: quiet, groupsOf, lineageOf });
const B = src('browser-profiles.js'), PROFILE = 'bp-0000a001', bk = (w) => live.get(`w-${w}`)._browserKey, byKey = (k) => [...live].find(([, s]) => s._browserKey === k);
const keeperOf = (Mod, dir) => { const k = Mod.create({ dataDir: sub(dir), homeDir: sub('home'), env: () => ({ PATH: '/nonexistent', HOME: sub('home') }), log: quiet, tickMs: 3600e3, install: false, grants, groupNameOf: () => 'Harbour works', groupLineageOf: lineageOf,
  taskIdsForKey: (k) => { const hit = byKey(k); try { return { ids: hit ? groupsOf(hit[1], hit[0]) : [], unreadable: false }; } catch { return { ids: [], unreadable: true }; } }, conversationKeysForKey: (k) => { const hit = byKey(k); return { keys: hit ? [hit[1].claudeSessionId] : [], live: !!hit }; }, browserKeyForConversation: (c) => { const s = [...live.values()].find((x) => x.claudeSessionId === c); return s ? s._browserKey : null; } });
  ends.push(() => k.shutdown()); k.createProfile({ label: 'Team browser' }, { id: PROFILE }); return k; }, keeper = keeperOf(src('server/browser-keeper.js'), 'browser');
const SITE = 'https://shop.example.test', login = (u) => `web-login:${SITE}#${u}`, kept = new Map(), vault = { state: () => 'unlocked', onLock() { }, contentsChanged() { }, secretNames: () => ['alice', 'bob'].map((u) => ({ name: login(u), kind: 'owner' })),
  secretPut: (n, v) => { kept.set(n, String(v)); return { ok: true }; }, secretGet: (n) => (kept.has(n) ? { ok: true, value: Buffer.from(kept.get(n)) } : { ok: false, code: 'not_found' }), secretDrop: (n) => { kept.delete(n); return { ok: true }; } };
const logins = src('server/browser-logins.js').create({ vault, grants: () => grants, log() { }, forYou: { add: () => 'fy-1', resolve() { } } });
const loginAsk = (w, user = 'alice') => { const { id, s } = as(w), facts = { conversationKeys: [s.claudeSessionId], groupIds: [], inheritedGroupIds: [] }; try { facts.groupIds = groupsOf(s, id); facts.inheritedGroupIds = lineageOf(facts.groupIds); } catch { facts.groupsUnreadable = true; } return said(logins.mayUseFor(facts).find((x) => x.detail.user === user) || { ok: false, code: 'not_granted' }); };   // (a login that is not given is not listed)
const as = (w) => { const id = `w-${w}`; return { id, sessionId: id, s: live.get(id), session: live.get(id) }; };
// the chats: the real engine over the built-in stand-in of an account. A chat that one may not see is not there, so «not known now» is the same words as «no» (hides)
const FEED = 'fake-poll', OPS = 'fake-poll-ops', NEWS = 'fake-poll-announce', person = (w) => { const { id, s } = as(w), at = { groups: [], inherited: [] }; try { at.groups = groupsOf(s, id); at.inherited = lineageOf(at.groups); } catch { at.groupsUnread = true; } return { webuiId: id, cid: WHO[w], name: s.name, ...at }; };
const channels = src('server/channels-engine.js').create({ dataDir: sub('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, userTodos: { add: () => ({ id: 't' }), get: () => null, setStatus() { }, resolve() { } }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { } }, liveSessions: () => IDS.map(person), lineageOf });
ends.push(() => channels.stop()); await channels.pass(FEED, { force: true }); await channels.refresh(FEED, OPS); await channels.pass(FEED, { force: true });
const asker = (w) => { const p = person(w); return { kind: 'agent', id: p.cid, name: p.name, groups: p.groups, inheritedGroups: p.inherited, ...(p.groupsUnread ? { groupsUnreadable: true } : {}), msgLevelFor: () => 'none' }; }, reads = async (w, room = OPS) => { const r = await channels.readForAsync(asker(w), FEED, room, {}); return r.ok ? IN : r.code === 'not-found' ? NO : `? ${r.code}`; };
// the automation keys: the real engine over the real rows. A key's grant is a record of its own with one row, so whom it is shared with stands in that row, and a grant to somebody else is another one
const STATUS = 'conversations.status', keyVault = { ...vault, macOf: (label, body) => createHash('sha256').update(`${label}\0${body}`).digest('hex') }, NOW_GONE = AbortSignal.abort();
const automation = src('server/automation-engine.js').create({ dataDir: sub('keys'), vault: keyVault, grants, groupNameOf: () => 'Harbour works', verbs: src('server/conversation-ops.js').automationVerbs({ activeSessions: live, ops: { conversationStatus: () => ({ ok: true, state: 'idle' }) }, groupsOf, lineageOf }) });
const minted = (name) => { const k = automation.mint({ name, scopes: [STATUS], limits: { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, by: 'user' }); if (!k.ok) throw new Error(`the key is made: ${k.code} ${k.why || ''}`); return k.key.id; };
const given = (key, w, more = {}) => { const a = automation.grant(key, [w === 'post' ? `post:${T}` : `session:${WHO[w]}`], { by: 'user', reach: 'instance', ...more }); if (!a.ok) throw new Error(`the key is given: ${a.code} ${a.why || ''}`); return a.added.length ? a.added[0].id : null; };
const caller = (w) => { const p = person(w); return { conversationId: p.cid, sessionKey: key(p.cid), name: p.name, live: true, groups: p.groups, inherited: p.inherited, ...(p.groupsUnread ? { groupsUnreadable: true } : {}) }; };
const uses = async (w, k) => { const r = await automation.use({ caller: caller(w), verb: STATUS, args: { target: WHO.out }, want: k, signal: NOW_GONE }); return r.ok ? IN : r.code === 'groups_unreadable' ? WAIT : /^(?:not_granted|caller_gone)$/.test(r.code) ? NO : `? ${r.code} ${r.why || ''}`; };
const KEY = minted('Night runs'), HELD_BY = given(KEY, 'post'); let outs = null;
// a vault entry: the real writer that marks each member of a row, and the verdict of a run
const SECRET = 'secrets:secret:abc1234567#secret', API = 'api.example.com', MORE = 'files.example.com', U = src('vault-use-grant.js'), VUG = src('server/vault-use-grants.js'), sealed = VUG.create({ grants: () => grants, vault: keyVault, log() { } });
const facts = (w) => { const p = person(w); return { conversationKeys: [p.cid], groupIds: p.groups, inheritedGroupIds: p.inherited, groupsUnreadable: p.groupsUnread === true }; }, runs = (w, host = API, S = sealed) => S.verdictFor(SECRET, facts(w), { hosts: [host], destinationKnown: true });
const seals = (e, more = {}) => { const r = sealed.addMember(SECRET, e, { hosts: [API], source: 'owner', ...more }); if (!r.ok) throw new Error(`the vault's row is refused: ${r.code} ${r.error || ''}`); return r; }, saves = (to, more = {}) => sealed.setRow(SECRET, { to: to.map((e) => ({ ...e, hosts: [API] })), except: [], ...more }, { reauthed: true });
const DOORS = {
  connection: {
    row: ['connection', LINK], ask: (w) => { const v = connections.judge(LINK, as(w)); return v.ok ? IN : /cannot be read right now/.test(v.error) ? WAIT : v.code === 'not_granted' ? NO : `? ${v.code}`; },
    word: () => connections.judge(LINK, as('one')).error.includes(GM.KEPT_WORDS),
    save: () => real.set('connection', LINK, { to: [conv('out')], except: [] }), none: () => real.set('connection', LINK, { to: [], except: [] }), held: () => real.set('connection', LINK, { to: real.heldRows('connection', LINK)[0].to, except: [] }),
  },
  exit: {
    row: ['exit', 'host-1:run'], ask: (w) => { const j = exit._judge(live.get(`w-${w}`), `w-${w}`, HOST.id, 'run'); return said(j.verdict || j.refusal); },
    word: () => X.lineageOfVerdict(exit._judge(live.get('w-one'), 'w-one', HOST.id, 'run').verdict, () => '').includes(GM.KEPT_WORDS),
    save: () => exit.setAccess(HOST.id, { run: { mode: 'only', who: [conv('out')] }, base: exit.view(HOST.id).base }), none: () => exit.setAccess(HOST.id, { run: { mode: 'nobody' }, base: exit.view(HOST.id).base }),
    held: () => real.setMany(X.exitRows(exit.lent(HOST.id), HOST.id)),
    also: () => { const s = exit.view(HOST.id); return s.access.run.who.length === 0 && s.access.run.mode === 'only' && !J(s).includes('worked'); },
  },
  window: {
    row: ['window', APP.id, { origin: 'user' }], ask: (w) => thrown(() => windows.fillReach(APP.id, as(w)), { not_exposed: NO, reach_unreadable: WAIT }),
    word: () => { try { windows.fillReach(APP.id, as('one')); return false; } catch (e) { return e.message.includes(GM.KEPT_WORDS); } },
    save: () => windows.grantReach(APP.id, { kind: 'session', id: WHO.out }), none: () => real.set('window', APP.id, { to: [], except: [] }),
    held: () => real.set('window', APP.id, { ...R.rowOfRecord(R.recordOfRows(APP.id, 'auto', real.heldRows('window', APP.id))) }),
  },
  'browser-profile': {
    row: ['browser-profile', PROFILE], ask: (w) => thrown(() => keeper.setPin(bk(w), PROFILE, { by: 'agent' }), { not_owner: NO, groups_unreadable: WAIT }),
    save: () => keeper.updateProfile(PROFILE, { use: { mode: 'only', who: [{ kind: 'session', key: bk('out') }] }, base: B.useStamp(keeper.profile(PROFILE)) }, { knownKeys: [bk('out')] }), none: () => real.set('browser-profile', PROFILE, { to: [], except: [] }),
    held: () => real.set('browser-profile', PROFILE, { to: B.judgedRowsOf(keeper.profile(PROFILE))[0].to, except: [] }),
    also: () => { const p = keeper.profile(PROFILE), U = B.whoMayUse(p); return U.mode === 'only' && U.who.length === 0 && U.team === true && B.grantRowOf(p).to.length === 0 && !J(B.publicProfileView(p)).includes('worked'); },
  },
  'browser-login': {
    row: ['browser-login', `${SITE}#alice`], ask: (w) => loginAsk(w), save: () => logins.grant(login('alice'), 'this-account', `session:${WHO.out}`), none: () => real.set('browser-login', `${SITE}#alice`, { to: [], except: [] }),
    held: () => real.set('browser-login', `${SITE}#alice`, { to: real.heldRows('browser-login', `${SITE}#alice`)[0].to, except: [] }),
  },
  'channel-reach': {
    hides: true, row: ['channel-reach', `account:${FEED}`, { level: 'visible', authority: 'draft' }], ask: (w) => reads(w), save: () => channels.setAccess(FEED, { kind: 'account' }, [{ principal: { kind: 'agent', id: WHO.out }, authority: 'draft' }]), none: () => real.set('channel-reach', `account:${FEED}`, { to: [], except: [] }),
    held: () => real.set('channel-reach', `account:${FEED}`, { to: real.heldRows('channel-reach', `account:${FEED}`)[0].to, except: [] }),
  },
  'channel-api': {
    row: ['channel-api', FEED, { tier: 'read' }], ask: (w) => { const t = channels.apiTierFor(asker(w), FEED); return t.tier === 'read' ? IN : t.waits ? WAIT : t.tier === 'none' ? NO : `? ${t.tier}`; }, save: () => channels.setApiGrants(FEED, [src('channel-api.js').apiGrant({ principal: { kind: 'agent', id: WHO.out }, cred: FEED, tier: 'read' })]), none: () => real.set('channel-api', FEED, { to: [], except: [] }),
    held: () => real.set('channel-api', FEED, { to: real.heldRows('channel-api', FEED)[0].to, except: [] }),
    also: () => channels.apiGrants().length === 0 && channels.apiJudged().length === 2,
  },
  'automation-key-use': {
    row: ['automation-key-use', HELD_BY], thing: src('automation-keys.js').keyThing(KEY)[0], ask: (w) => uses(w, KEY), save: () => { outs = given(KEY, 'out'); return automation.setExcept(HELD_BY, { except: [] }); }, none: async () => { await automation.ungrant(HELD_BY); if (outs) await automation.ungrant(outs); },
    held: () => real.set('automation-key-use', HELD_BY, { to: real.heldRows('automation-key-use', HELD_BY)[0].to, except: [] }), also: () => { const l = automation.list().keys.find((k) => k.id === KEY); return !!l && l.grants.length === 0 && !J(automation.list()).includes('worked'); },
  },
  'vault-use': {
    row: ['vault-use', SECRET], word: () => runs('one').kept === true, ask: (w) => said(runs(w)), put: (to) => { sealed.drop(SECRET); for (const e of to) seals(e); }, save: () => saves([conv('out')]), none: () => saves([]), takes: (to, k) => saves(to, { removePlaces: [k] }),
    held: () => real.set('vault-use', SECRET, { to: real.heldFrom(sealed.rowsOf(SECRET), { meet: U.meetShare })[0].to, except: [] }), also: () => { const p = sealed.publicFor(SECRET); return p.to.length === 0 && !p.unverified && !J(p).includes('worked'); },
  },
};
const asked = async (d) => { const out = {}; for (const w of IDS) out[w] = await d.ask(w); return out; }, is = (lead, one, two, out = NO) => ({ lead, one, two, out });
const put = (d, to) => { if (d.put) return d.put(to); const [door, res, more] = d.row, r = real.set(door, res, { to: to.map((e) => ({ ...e, ...(more || {}) })), except: [] }); if (!r.ok) throw new Error(`the row of ${door} is refused: ${r.code} ${r.error}`); };
const places = (d) => (real.rowsFor(d.row[0], d.row[1])[0] || { to: [] }).to.filter(GM.ofTeam).map(GM.principalKey), BOTH = [post, share('one', 'lead')].map(GM.principalKey);

console.log('① the table');
ok(same(Object.keys(DOORS).sort(), [...GM.TEAM_DOORS].sort()), `every door that takes a place in a team is asked here: ${Object.keys(DOORS).join(', ')}`, { table: Object.keys(DOORS), model: GM.TEAM_DOORS });

for (const [name, d] of Object.entries(DOORS)) {
  console.log(`— ${name}`);
  // ⑫ not for this one: the group's own entry lets the whole team in, and one of them shares it besides
  const thing = d.thing || { door: d.row[0], resource: d.row[1] }, other = { ...thing, resource: `${thing.resource}0` }, all3 = is(IN, IN, IN), walk = [];
  put(d, [TEAM, share('one', 'lead')]); walk.push(await asked(d)); keeps(other); walk.push(await asked(d)); lets(other); keeps(thing); const barred = await asked(d), word = d.word ? d.word() : true;
  deaf = true; const loose = await d.ask('one'); deaf = false; put(d, [TEAM, conv('one')]); walk.push(await asked(d)); put(d, [TEAM, share('one', 'lead')]); lets(thing); walk.push(await asked(d));
  ok(same(barred, is(IN, NO, IN)) && word && walk.every((x) => same(x, all3)), `⑫ ${name}: the lead keeps it from one member, and neither the team's own entry nor a share lets that one in${d.word ? ', and the refusal says who keeps it' : ''}; another thing, the person's own word for that one, and the lead's word taken back do`, { barred, word, walk });
  ok(loose === IN, `⑫ RED, ${name} (that member's list does not say it): it is let in by the team`, loose);
  put(d, [post, share('one', 'lead')]); const stored = J(real.rowsFor(d.row[0], d.row[1])), got = [], want = [];
  const step = async (words, w) => { got.push([words, await asked(d)]); want.push([words, w]); };
  await step('as it is given', is(IN, IN, NO));
  tasks.setTeamLead(T, key(WHO.two)); await step('another leads', is(NO, NO, IN));
  tasks.setTeamLead(T, key(WHO.lead)); tasks.unbind(T, key(WHO.one), { by: 'person' }); await step('the member left', is(IN, NO, NO)); tasks.bind(T, key(WHO.one), { by: 'person' });
  tasks.update(T, { archived: true }); await step('the team is put away', is(NO, NO, NO)); tasks.update(T, { archived: false }); await step('and brought back', is(IN, IN, NO));
  ok(same(got, want) && J(real.rowsFor(d.row[0], d.row[1])) === stored, `② ${name}: whoever leads now and the one it shares with, five times over one row that nobody wrote again`, got.filter((g, i) => !same(g, want[i])));
  blind = true; const dark = await asked(d); blind = false; ok(same(dark, is(NO, d.hides ? NO : WAIT, NO)), `③ RED, ${name} (it judges the row as it is stored): the lead is let in by nothing, and of the member it cannot say`, dark);
  if (d.also) ok(d.also(), `${name}: its page reads the row as stored, and no line of it is a person of the team`);
  const s = await d.save(), after = places(d); ok((!s || s.ok !== false) && same(after.sort(), [...BOTH].sort()) && same(await asked(d), is(IN, IN, NO, IN)), `④ ${name}: a Save that adds one and says nothing of the team keeps both, and all three are let in`, { s, after, now: await asked(d) });
  const h = await d.held(); ok(h && h.ok === false && h.code === 'worked_out', `⑤ ${name}: today's list handed to its own Save is refused by the writer`, h);
  unread = true; const wait = [await d.ask('lead'), await d.ask('one'), await d.ask('out')]; unread = false; ok(same(wait, d.hides ? [NO, NO, IN] : [WAIT, WAIT, IN]), `⑥ ${name}: while nobody can read who is in what: ${d.hides ? 'no such chat, as for everybody it is hidden from' : '«not known»'}, and whoever is named by the person goes on`, wait);
  if (d.takes) d.takes([conv('out')], BOTH[0]); else real.set(d.row[0], d.row[1], { to: [conv('out')].map((e) => ({ ...e, ...(d.row[2] || {}) })), except: [], removePlaces: [BOTH[0]] }); ok(same(places(d), [BOTH[1]]) && same(await asked(d), is(NO, NO, NO, IN)), `④ ${name}: the place of whoever leads goes by its name; the share stays, and gives nothing now`, places(d));
  await d.none(); ok(!places(d).length && same(await asked(d), is(NO, NO, NO)), `④ ${name}: «nobody» is nobody, the team with it`, places(d));
}
console.log('⑦ a browser that is held');
{
  const lease = (k, w) => k._reg().leases.push({ profileId: PROFILE, browserKey: bk(w), sessionId: WHO[w], targetId: null, since: 1, input: 'agent', viewers: 0, carrierLostAt: null }), holders = (k) => k._reg().leases.filter((l) => l.profileId === PROFILE).map((l) => IDS.find((w) => bk(w) === l.browserKey)).sort();
  const scene = (k) => { const reg = k._reg(); reg.leases = reg.leases.filter((l) => l.profileId !== PROFILE); tasks.setTeamLead(T, key(WHO.lead)); put(DOORS['browser-profile'], [post, share('one', 'lead'), conv('out')]); for (const w of ['lead', 'one', 'out']) lease(k, w); const before = holders(k); k.rejudgeAll('task-groups-changed', { changed: [T] }); const same0 = holders(k); tasks.setTeamLead(T, key(WHO.two)); const r = k.rejudgeAll('task-groups-changed', { changed: [T] }); return { before, same0, after: holders(k), told: r.detached.map((d) => IDS.find((w) => bk(w) === d.browserKey)).sort() }; };
  const got = scene(keeper); ok(same(got, { before: ['lead', 'one', 'out'], same0: ['lead', 'one', 'out'], after: ['out'], told: ['lead', 'one'] }), '⑦ another leads: whoever had it by its place, and by a share of that one, lose it at once and are told; whoever has it by the person\'s word keeps it', got);
  const KF = 'src/server/browser-keeper.js', red = scene(keeperOf(mutantCopies('team-doors', REPO).load(KF, anchored(fs.readFileSync(path.join(REPO, KF), 'utf8'), 'if (!row || !(p.grantUse.places || [...row.to, ...row.except]', 'if (!row || !([...row.to, ...row.except]', 'only a Task Group is looked at'), 'no-team'), 'browser-red')); ok(same(red.after, ['lead', 'one', 'out']), 'RED (only a list that names a Task Group is looked through again): they go on in it', red);
  const own = (use) => src('browser-stuck.js').siteResetOwn({ use, me: bk('lead'), others: 0 }), to = (l) => { put(DOORS['browser-profile'], l); return own(B.whoMayUse(keeper.profile(PROFILE))); };
  tasks.setTeamLead(T, key(WHO.lead)); ok(to([conv('lead')]) === true && to([conv('lead'), share('one', 'lead')]) === false, '⑦ what it has kept of a site is its own to clear while nobody else may use the browser; shared in the team it is not');
}
console.log('⑧ one login of a site');
{
  const setAt = (res, to) => { const r = real.set('browser-login', res, { to, except: [] }); if (!r.ok) throw new Error(`${res}: ${r.code}`); }, users = (w) => ['alice', 'bob'].map((u) => loginAsk(w, u)).join(' ');
  setAt(`${SITE}#*`, [conv('lead')]); setAt(`${SITE}#alice`, [share('one', 'lead')]);
  const shared = [users('lead'), users('one')], first = real.heldRows; let near; real.heldRows = (d, r) => first(d, r); try { near = users('one'); } finally { real.heldRows = first; }
  setAt(`${SITE}#*`, [conv('out')]); const taken = users('one');
  ok(same(shared, ['in in', 'in no']) && taken === 'no no', '⑧ the lead may use every login of the site and shares one of them: that one and no other; the site is taken from the lead, and it is gone', { shared, taken });
  ok(near === 'no no', '⑧ RED (only the login\'s own row is asked whether the lead has it): the share gives nothing', near);
  setAt(`${SITE}#alice`, [post, conv('one')]); const u = logins.ungrant(`${SITE}#alice`, GM.principalKey(post)); ok(u.ok && !places(DOORS['browser-login']).length && loginAsk('one') === IN, '⑧ the line of whoever leads is taken away by its name at the login\'s own door, and the other line stays', { u, left: places(DOORS['browser-login']) });
}
console.log('⑨ one chat of an account');
{
  const at = (res, to) => { const r = real.set('channel-reach', res, { to: to.map((e) => ({ level: 'visible', authority: 'draft', ...e })), except: [] }); if (!r.ok) throw new Error(`${res}: ${r.code} ${r.error}`); }, ACCOUNT = `account:${FEED}`, CHAT = `conversation:${FEED}/${OPS}`, both = async (w) => `${await reads(w)} ${await reads(w, NEWS)}`;
  const send = { authority: 'send' }, how = (w) => { const c = channels.listFor(asker(w)).conversations.find((x) => x.key === `${FEED}/${OPS}`); return c ? c.authority : NO; }, sent = async (w) => { const r = await channels.propose(asker(w), FEED, OPS, { text: `a word of ${w}`, why: 'x' }); return r.proposal ? r.proposal.state : `? ${r.code}`; };
  at(ACCOUNT, [{ ...conv('lead'), ...send }]); at(CHAT, [{ ...share('one', 'lead'), ...send }]);
  ok(same([await both('lead'), await both('one'), await both('two')], ['in in', 'in no', 'no no']), '⑨ whoever has the whole account shares one chat of it: that one, and no other', [await both('lead'), await both('one'), await both('two')]);
  const first = real.heldRows; real.heldRows = (d, r) => first(d, r); let near; try { near = await both('one'); } finally { real.heldRows = first; } ok(near === 'no no', '⑨ RED (only the chat\'s own row is asked whether the giver has it): the share gives nothing', near);
  const asLead = [how('lead'), await sent('lead')], asOne = [how('one'), await sent('one')]; at(CHAT, [share('one', 'lead')]); const drafts = [how('one'), await sent('one')];
  ok(asLead[0] === 'send' && same(asOne, asLead) && drafts[0] === 'draft' && drafts[1] !== asOne[1], '⑨ a share that lets it send sends as its giver does, with nobody asked; one that says «draft» waits for the person', { asLead, asOne, drafts });
  at(CHAT, [conv('lead'), { ...share('one', 'lead'), ...send }]); ok(how('lead') === 'draft' && how('one') === 'draft', '⑨ the giver may send all over the account and only draft in this chat: so does whom it shares this chat with', { lead: how('lead'), one: how('one') });
  at(CHAT, [{ ...conv('lead'), ...send }, { ...share('one', 'lead'), ...send }, conv('one')]); ok(how('one') === 'draft', '⑨ the person\'s own line for the member, «draft», stands before what is shared with it', how('one'));
  const rule = await channels.setGrain(FEED, { kind: 'pattern' }, { pattern: { match: 'any', rules: [{ kind: 'title', value: 'Ops' }] }, access: [] }), RULE = `rule:${rule.grain && rule.grain.id}`; if (!rule.ok || !rule.grain) throw new Error(`NOT FORMED: a rule: ${J(rule).slice(0, 300)}`);
  at(CHAT, []); at(RULE, [post]); at(ACCOUNT, [conv('out')]); const byRule = [await both('lead'), await both('one'), await both('out')]; tasks.setTeamLead(T, key(WHO.two)); const next = [await both('lead'), await both('two')]; tasks.setTeamLead(T, key(WHO.lead));
  ok(same(byRule, ['in no', 'no no', 'in in']) && same(next, ['no no', 'in no']), '⑨ a rule that names whoever leads: the chats it matches, and the next lead has them at once', { byRule, next });
  // ⑫ the team has the account, and its lead keeps one chat of it, or the account, from one member
  at(RULE, []); at(ACCOUNT, [TEAM]); const ONE_CHAT = { door: 'channel-reach', resource: CHAT }, WHOLE = { door: 'channel-reach', resource: ACCOUNT }, RAW = DOORS['channel-api'], three = async () => [await both('lead'), await both('one'), await both('two'), await RAW.ask('one')], rooms = (w) => channels.listFor(asker(w)).conversations.map((c) => c.key);
  put(RAW, [TEAM]); const free = await three(); keeps(ONE_CHAT); const less = await three(), list = rooms('one'), doors = [await sent('one'), (await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] })).code]; lets(ONE_CHAT); keeps(WHOLE); const none = await three(), quiet0 = rooms('one'); lets(WHOLE); await RAW.none();
  ok(same(free, ['in in', 'in in', 'in in', IN]) && same(less, ['in in', 'no in', 'in in', IN]) && !list.includes(`${FEED}/${OPS}`) && list.includes(`${FEED}/${NEWS}`) && same(doors, ['? not-found', 'not-found']), '⑫ one chat of the account is kept from a member: that one is not there for it, to read, to list, to answer or to be told of, and the others are', { free, less, list, doors });
  ok(same(none, ['in in', 'no no', 'in in', NO]) && !quiet0.some((k) => k.startsWith(`${FEED}/`)), '⑫ the account is kept from it: none of its chats, and no raw road to them', { none, quiet0 });
  at(ACCOUNT, [conv('lead'), share('one', 'lead')]); const w = await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] }), listed = () => J(channels.accessFor(asker('one'))).includes(FEED);
  ok(w.ok && listed(), '⑨ the member sets its own notification there, and its list of what it may read names the account', w);
  tasks.setTeamLead(T, key(WHO.two)); tasks.unbind(T, key(WHO.lead), { by: 'person' }); const off = await channels.agentWatch(asker('one'), `${FEED}/${OPS}`, { delivery: 'next-turn', keywords: [] }), seen = listed(); tasks.bind(T, key(WHO.lead), { by: 'person' }); tasks.setTeamLead(T, key(WHO.lead));
  ok(off.ok === false && off.code === 'not-found' && !seen, '⑨ its giver leaves the team: no such chat, and no word of the account', off);
}
console.log('⑩ an automation key');
{
  const k = minted('Day runs'), own = given(k, 'lead'), row = () => real.rowsFor('automation-key-use', own)[0], add = (e) => real.set('automation-key-use', own, { to: [...row().to, e], except: [] }), four = async () => { const o = {}; for (const w of IDS) o[w] = await uses(w, k); return o; };
  const alone = await four(), put1 = add(share('one', 'lead')), both = await four(), via = automation.keysFor(caller('one')).filter((x) => x.id === k).map((x) => [x.via.length, x.via[0].mode, x.reach]);
  ok(put1.ok && same(alone, is(IN, NO, NO)) && same(both, is(IN, IN, NO)) && same(via, [[1, 'always', 'instance']]), '⑩ the lead has the key by its own name and shares it: the member uses it as the lead does, by the same grant, its mode and its reach', { alone, both, via });
  const A = src('automation-keys.js'), rows = automation.list().keys.find((x) => x.id === k).grants; ok(rows.length === 1 && rows[0].subject === `session:${WHO.lead}`, '⑩ the list of the key names whom the person gave it to, and no share as somebody given it', rows);
  const g = { id: own, keyId: k, mode: 'always', use: row(), today: () => real.heldRows('automation-key-use', own) }, admits = (x) => GM.admits(A.useRowsOf(A.grantOf(x)), { conversationKeys: [WHO.one], groupIds: [T], inheritedGroupIds: [] }).code || IN; ok(admits(g) === IN && admits({ ...g, today: null }) === 'groups_unreadable', '⑩ RED (the grant judged as it is stored): the member is not let in, and it is not known', [admits(g), admits({ ...g, today: null })]);
  tasks.setTeamLead(T, key(WHO.two)); const led = await four(); tasks.setTeamLead(T, key(WHO.lead)); ok(same(led, is(IN, IN, NO)), '⑩ another leads: whom the person gave it to by name keeps it, and so does whom that one shares it with', led);
  const u = await automation.ungrant(own), after = await four(); ok(u.ok && !row() && same(after, is(NO, NO, NO)), '⑩ the person takes the key from the lead: the share goes with it', { u, after });
  const cut = GM.withoutGroup({ door: 'automation-key-use', resource: own, to: [{ kind: 'group', id: 'G-1' }, share('one', 'lead')], except: [] }, 'G-1', 'to'); ok(cut.row === null && cut.gone === 1, '⑩ a Task Group that had the key is deleted: no row is left of a share alone', cut);
}
console.log('⑪ a vault entry');
{
  const all = (host) => ({ lead: said(runs('lead', host)), one: said(runs('one', host)) }), at = (r) => (r.ok ? IN : r.code), idOf = (e) => U.grantIdOf(SECRET, GM.principalKey(e)), S1 = share('one', 'lead'), LATE = Date.now() + 864e5;
  sealed.drop(SECRET); seals(conv('lead'), { hosts: [API, MORE] }); seals(S1); ok(at(runs('one')) === IN && at(runs('one', MORE)) === 'outside_hosts' && at(runs('lead', MORE)) === IN, '⑪ the lead may use it for two hosts and shares one: that one and no other', [runs('one').code, runs('one', MORE).code]);
  seals(S1, { hosts: [MORE] }); seals(conv('lead'), { hosts: [API], until: LATE }); const ends1 = Object.fromEntries(U.scopesOf(runs('one').entry).map((s) => [s.host, s.until])); ok(ends1[API] === LATE && ends1[MORE] === null, '⑪ the lead has one host until tomorrow, and shared it with no end: the share ends then too', ends1);
  const ids = [runs('one').id, runs('lead').id]; ok(same(ids, [idOf(S1), idOf(conv('lead'))]), '⑪ a use is counted for the line of the row it went by', ids);
  sealed.drop(SECRET); seals(post); const [a] = [runs('lead').id]; tasks.setTeamLead(T, key(WHO.two)); const b = runs('two').id; tasks.setTeamLead(T, key(WHO.lead)); ok(a === idOf(post) && a === b, '⑪ what is given to whoever leads is counted as one, whoever led then', [a, b]);
  // an hour in which any run goes
  sealed.drop(SECRET); sealed.addMember(SECRET, conv('lead'), { window: Date.now() + 18e5, source: 'card' }); seals(S1); const hour = [at(runs('lead', 'any.example.com')), at(runs('one')), sealed.addMember(SECRET, post, { window: Date.now() + 18e5, source: 'card' }).code, sealed.addMember(SECRET, share('two', 'lead'), { window: Date.now() + 18e5, source: 'card' }).code];
  ok(hour[0] === IN && hour[1] === 'not_granted' && hour.slice(2).every((c) => c === 'bad_principal'), '⑪ an hour in which any run goes is that one conversation\'s: no share passes it on, and no place in a team can be given one', hour);
  // the seal: a share that somebody wrote into the store by itself
  sealed.drop(SECRET); seals(conv('lead')); const [row] = real.rowsFor('vault-use', SECRET), forged = { ...S1, scopes: [{ host: API, source: 'owner' }], mac: '0'.repeat(64) }, w = real.set('vault-use', SECRET, { to: [...row.to, forged], except: [] });
  const RED = U.useVerdict(real.heldFrom(real.rowsFor('vault-use', SECRET), { meet: U.meetShare }), facts('one'), { hosts: [API], destinationKnown: true, now: Date.now() });
  ok(w.ok && at(runs('lead')) === IN && at(runs('one')) === 'not_granted' && RED.ok, '⑪ a share with no mark of the vault gives nothing. RED (worked out before the marks are looked at): it lets the member in', { w: w.code, lead: at(runs('lead')), one: at(runs('one')), RED: at(RED) });
  const kept = saves([conv('lead')]), left = real.rowsFor('vault-use', SECRET)[0].to.map(GM.principalKey); ok(kept.ok && same(left, [GM.principalKey(conv('lead'))]), '⑪ …and the next Save leaves it out: the vault marks nothing that it did not mark before', left);
  // an entry that another conversation stored: what a card allowed opens it to nobody else, by a share neither
  sealed.drop(SECRET); seals(conv('lead'), { source: 'card' }); seals(S1); const mine = (w, s) => sealed.heldBy(facts(w), { shared: () => s }).length; ok(mine('one', false) === 1 && mine('one', true) === 0 && mine('lead', true) === 0, '⑪ what a run\'s card allowed the lead opens no entry of another conversation, for the member no more than for the lead', [mine('one', false), mine('one', true), mine('lead', true)]);
  const r = sealed.revoke(SECRET, GM.principalKey(S1)); ok(r.ok && r.removed && !places(DOORS['vault-use']).length && same(all(API), { lead: IN, one: NO }), '⑪ a share is taken back by its name', { r, now: all(API) });
  seals(S1); sealed.revoke(SECRET, GM.principalKey(conv('lead'))); ok(same(all(API), { lead: NO, one: NO }), '⑪ the person takes it from the lead: whom it was shared with has it no more', all(API));
}
for (const e of ends) await e();
report();
