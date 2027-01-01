// team-doors-world: ONE TEAM BEFORE THE REAL DOORS (row B-5418, lane bl-design): the Task Group store, the live conversations, the one store of the grants, and the nine doors whose rows may name a place in a team, each
// with its own engine. Shared by test-team-rights-doors (what a share does at each door), test-team-gives (the verbs that write one) and test-team-uses (what the person sees of it). `flags` = what is wrong with the reading for a while; `world.finish()` = every engine is ended.
import { scratchDir } from './scratch.mjs';   // FIRST (B-ba47)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url), REPO = path.resolve(new URL('..', import.meta.url).pathname), src = (f) => require(path.join(REPO, 'src', f));
const J = JSON.stringify, quiet = { log() { }, info() { }, warn() { }, error() { } };
const ROOT = scratchDir('teamdoors'), sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const GM = src('grant-model.js'), TR = src('team-record.js'), GS = src('server/grants-store.js'), TF = src('server/team-facts.js'), { TaskGroupManager } = src('task-groups.js');

// ── the scene: one team, its lead and two members, and somebody of no team ──────────────────────────────────
const cid = (n) => `${String(n).repeat(8)}-0000-4000-8000-000000000000`, key = (c) => `claude:${c}`, WHO = { lead: cid(1), one: cid(2), two: cid(3), out: cid(4) }, IDS = Object.keys(WHO);
const live = new Map(IDS.map((w, i) => [`w-${w}`, { backend: 'claude', claudeSessionId: WHO[w], backendSessionId: WHO[w], name: `Conversation ${w}`, cwd: `/w/${w}`, mode: 'chat', _browserKey: `bk-0000b00${i}` }]));
const real = process.env.VIBESPACE_TEST_DOORS_ON_DISK === '1' ? GS.create({ dataDir: sub('grants'), log() { } }) : GS.create({ memory: true });   // (on the disk for a suite that reads what the book of decisions says of each door)
/** `blind`: the one store answers the row as it is stored to whoever asks for today's; `unread`: the Task Groups are not read; `deaf`: the lists of a caller without the word of its lead */
const flags = { blind: false, unread: false, deaf: false, atUse: null };   // (atUse: what the one verb of the automation keys does on top of its answer, for a scene in which a key changes something)
/** the one store, as every door has it */
const grants = new Proxy(real, { get: (o, k) => (flags.blind && k === 'heldRows' ? o.rowsFor : flags.blind && k === 'heldFrom' ? (rs) => rs : o[k]) });
const ONE_BOOK = process.env.VIBESPACE_TEST_DOORS_ONE_BOOK === '1';   // (the Task Groups write into the grants' own book of decisions, as in a hub: test-trail-why)
const tasks = new TaskGroupManager({ dataDir: sub('groups'), homeDir: sub('home'), grants, ...(ONE_BOOK ? { trail: real.trail } : {}) }), T = tasks.createTeam({ title: 'Harbour works' }).id;
for (const w of ['lead', 'one', 'two']) tasks.bind(T, key(WHO[w])); tasks.setTeamLead(T, key(WHO.lead));
const statusKey = (s, id) => (s.claudeSessionId ? key(s.claudeSessionId) : `webui:${id}`), READ = new Error('not read');
const store = new Proxy(tasks, { get: (o, k) => (k === 'isHeldUnread' ? () => flags.unread : k === 'unreadRefusal' ? () => 'not read' : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
const groupsOf = (s, id) => { if (flags.unread) throw READ; const ids = tasks.groupIdsForGrant({ sessionKey: statusKey(s, id), cwd: s.cwd }); return flags.deaf ? ids.filter((x) => !x.includes('#not:')) : ids; }, lineageOf = (ids) => { if (flags.unread) throw READ; return tasks.grantGroupsOf(ids).inherited; };
const teamsNow = TF.placesOver({ tasks: () => store, sessions: () => live, statusKey, ended: (tk, c) => ({ groups: tk.memberIds({ sessionKey: key(c) }), inherited: [] }) });
real.setTeams(teamsNow);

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
const keeperOf = (Mod, dir, more = {}) => { const k = Mod.create({ ...more, dataDir: sub(dir), homeDir: sub('home'), env: () => ({ PATH: '/nonexistent', HOME: sub('home') }), log: quiet, tickMs: 3600e3, install: false, grants, groupNameOf: () => 'Harbour works', groupLineageOf: lineageOf,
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
const automation = src('server/automation-engine.js').create({ dataDir: sub('keys'), vault: keyVault, grants, groupNameOf: () => 'Harbour works', verbs: src('server/conversation-ops.js').automationVerbs({ activeSessions: live, ops: { conversationStatus: () => { if (flags.atUse) flags.atUse(); return { ok: true, state: 'idle' }; } }, groupsOf, lineageOf }) });
const minted = (name) => { const k = automation.mint({ name, scopes: [STATUS], limits: { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, by: 'user' }); if (!k.ok) throw new Error(`the key is made: ${k.code} ${k.why || ''}`); return k.key.id; };
const given = (key, w, more = {}) => { const a = automation.grant(key, [w === 'post' ? `post:${T}` : `session:${WHO[w]}`], { by: 'user', reach: 'instance', ...more }); if (!a.ok) throw new Error(`the key is given: ${a.code} ${a.why || ''}`); return a.added.length ? a.added[0].id : null; };
const caller = (w) => { const p = person(w); return { conversationId: p.cid, sessionKey: key(p.cid), name: p.name, live: true, groups: p.groups, inherited: p.inherited, ...(p.groupsUnread ? { groupsUnreadable: true } : {}) }; };
const uses = async (w, k) => { const r = await automation.use({ caller: caller(w), verb: STATUS, args: { target: WHO.out }, want: k, signal: NOW_GONE }); return r.ok ? IN : r.code === 'groups_unreadable' ? WAIT : /^(?:not_granted|caller_gone)$/.test(r.code) ? NO : `? ${r.code} ${r.why || ''}`; };
const KEY = minted('Night runs'), HELD_BY = given(KEY, 'post'); let outs = null;
// a vault entry: the real writer that marks each member of a row, and the verdict of a run
const SECRET = 'secrets:secret:abc1234567#secret', API = 'api.example.com', MORE = 'files.example.com', U = src('vault-use-grant.js'), VUG = src('server/vault-use-grants.js'), clock = { ahead: 0 }, later = () => Date.now() + clock.ahead, sealed = VUG.create({ grants: () => grants, vault: keyVault, now: later, log() { } });   // (`clock.ahead`: how far the vault's clock is ahead, for a scene in which an hour goes by)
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
/** a row as a scene wants it, whole: a place in a team that it held before, or whom it left out, leaves by its name, as no other write takes one away */
const lays = (door, res, to, except = []) => { const was = real.rowsFor(door, res)[0] || { to: [], except: [] }, r = real.set(door, res, { to, except, removePlaces: was.to.map(GM.principalKey), removeExcept: was.except.map(GM.principalKey) }); if (!r.ok) throw new Error(`the row of ${door} ${res} is refused: ${r.code} ${r.error}`); };
const put = (d, to) => { if (d.put) return d.put(to); const [door, res, more] = d.row; lays(door, res, to.map((e) => ({ ...e, ...(more || {}) }))); };
const places = (d) => (real.rowsFor(d.row[0], d.row[1])[0] || { to: [] }).to.filter(GM.ofTeam).map(GM.principalKey), BOTH = [post, share('one', 'lead')].map(GM.principalKey);
/** …and a row with nobody in it: the door's own «nobody», and whoever has it through a team by the name of the place (a key's grant goes whole) */
const clears = async (d) => { await d.none(); const [door, res] = d.row; if (!places(d).length || door === 'automation-key-use') return; if (door === 'vault-use') sealed.drop(SECRET); else lays(door, res, []); };
const finish = async () => { for (const e of ends) await e(); };
export { REPO, src, quiet, flags, finish, ROOT, sub, GM, TR, cid, key, WHO, IDS, live, real, grants, tasks, store, teamsNow, T, statusKey, groupsOf, lineageOf, post, share, conv, TEAM, keeps, lets, IN, NO, WAIT, said, ends, exit, windows, LINK, connections, PROFILE, bk, keeperOf, keeper, SITE, login, logins, loginAsk, FEED, OPS, NEWS, channels, asker, reads, keyVault, automation, minted, given, caller, uses, KEY, HELD_BY, SECRET, API, MORE, U, sealed, facts, runs, seals, saves, clock, later, DOORS, asked, is, lays, put, places, clears, BOTH };
