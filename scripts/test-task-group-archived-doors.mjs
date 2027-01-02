#!/usr/bin/env node
// test-task-group-archived-doors — AN ARCHIVED TASK GROUP AT EVERY DOOR THAT TAKES ONE, AS THE HUB ASKS THEM (row B-96a4, second unit;
// 主开发 r15860, r15950, r15955; lane bl-fleet). test-task-group-archived-out holds the law at the one verdict over the store's own answer.
// Here the answer goes the way it goes in the hub: from the group store through what the hub hands each door (cut from server.js,
// src/server/mounts-plugins-wiring.js and src/routes/browser.js, so a changed line there is what is judged) into the door's own engine or
// route, and the door says who is let in. A door that rebuilds the list of groups by hand, and loses who is left out, is red here alone.
// FAST, in-process: the real group store, one grants store in memory, the real engine of each door. No port, no program, no vendor.
//   ① the table names every door of the model; the ones that take no group hold the reason
//   ② each door × «everyone but the group», «everyone but the group above», «given to the group», «given to the group above» × all living,
//     the member's group archived, the group above archived, out of the archive again: who is let in; and by its name, where the door says one
//   ③ a conversation of none of the two is let in and kept out as the row says, in every one of those states (the control)
//   ④ two conversations whose one common group is archived do not see each other in the message list
//   ⑤ a browser HELD while the group lived: the archive ends the hold where the group was what let it in, and where it leaves out; the notice the
//     conversation gets names the archived group, never the living one above it; a hold the group has no part in stands; a hold a person ends (the
//     list changed, the conversation taken out of a living group) names no archive
//   ⑥ each door for a conversation an archived group MAY hold, its folder not read yet: «everyone but that group» says «not known yet», «everyone
//     but another» lets in, nobody else is held back; the folder read: left out. What such a conversation HOLDS meanwhile stays: its open exit,
//     its browser, each with its own clock, and the read ends them
//   ⑦ …the same for a LIVING group (主开发 r16057): its folder still being read, and its folder behind a mount that does not answer. A row that
//     leaves it out, or the group above it, refuses and says that it is still being read, never «not allowed»; read, it leaves the member out. The
//     list of machines, a command that names no machine, the look after a wait and a key the hub chooses itself say it too
//   ⑧ a wake such a row holds back (it would be billed) is kept, for an archived group and a living one, and judged again by itself when the folder is read: it reaches a conversation that
//     turns out to be of another folder, once, and never the member. Who waits for whose read, and what becomes of the kept ones: test-task-group-reading-kept, -told
//   ⑨ a STOPPED conversation that is of a group by the folder it worked in alone: a key that archives it, resumes it, lets its job wake it, lists it or
//     proposes to end it, and its own job at a channel, are judged by the group and by the group above it; a folder nobody knows, a list of
//     conversations not read yet, or not read because a mount does not answer: refused, and each says which; the group ARCHIVED: left out, and given nothing.
//     A resume asks the list for the row of one that nothing names before it is refused: judged by the folder found, «no such conversation», or «ask again».
//     It asks once, whatever else needs the row; a record that names no folder is still a conversation; a store that throws at that second look is «ask again»
//     A conversation whose id changed (row B-34bd): its job follows the change, a key that names an id asks about the one that has it today; what it is called now not known: said, at a
//     channel and at a key's wake, and nothing is done under the id the job was made under
//     A home several machines share (主开发 r16888): one that RUNS on the other machine is judged by its session; of one that stopped the list and the job's record may name two machines, and it
//     is said only when each place was read, no ask threw, and the list was read since its end. The browser a job of a stopped conversation asks for is lent by the same judge (row B-6596)
//   ⑩ «not found» to a conversation whose own group is still being read, or to its job, says so beside it, the same for every id asked for
//   ⑪ who proposes brings its groups to be asked again (row B-574d: a proposal's files are written off the loop): a conversation taken out of its group, and a
//     job whose conversation is not running, are of no group at the next ask, whatever the request came with
// Run: node scripts/test-task-group-archived-doors.mjs
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { engineSource } from './channels-engine-src.mjs';
import { checker } from './lib/check.mjs';
import { cut, sectionOf } from './lib/reading-wakes-world.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { ok, report } = checker({ whole: true });
const ROOT = scratchDir('grouparchiveddoors');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });
const src = (f) => require(path.join(REPO, 'src', f));
const sub = (n) => { const d = path.join(ROOT, n); fs.mkdirSync(d, { recursive: true }); return d; };
const TG = src('task-groups.js'), GS = src('server/grants-store.js'), GM = src('grant-model.js');
const quiet = { log() { }, info() { }, warn() { }, error() { } };

// ── THE HUB'S OWN LINES ──────────────────────────────────────────────────────
const text = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const section = sectionOf(ok, () => { for (const go of (disk.held || []).splice(0)) go(); disk.held = null; jobsEngine = null; talk = null; src('mount-door.js').register(null); });
const SERVER = text('server.js'), WIRING = text('src/server/mounts-plugins-wiring.js'), ROUTES = text('src/routes/browser.js');
/** what server.js hands the door whose membership reader is named `word`: its `groupsOf` and `lineageOf`, as fields */
function handedTo(word) {
  const at = SERVER.indexOf(`tasks.groupIdsForGrant(a, '${word}')`), head = SERVER.lastIndexOf('groupsOf: (s, id) =>', at), tail = '.inherited', end = SERVER.indexOf(tail, at);
  const got = at < 0 || head < 0 || end < 0 ? '' : SERVER.slice(head, end + tail.length);
  if (!got || got.split('groupsOf:').length !== 2 || got.split('lineageOf:').length !== 2) throw new Error(`NOT FORMED: server.js hands the ${word} door its groups and the groups above them`);
  return `{ ${got} }`;
}
/** the hub's readers over THIS group store and THESE conversations */
const CALLS = { names: (list) => list.map((q) => ({ id: q.id })), live: () => null, ended: () => null };   // (what the caller of a key is asked by long after its call: what a conversation is called now, and its groups, whether it runs or not)
const hubOver = (tasks, activeSessions, routes = ROUTES, wiring = WIRING) => new Function('tasks', 'activeSessions', 'require', 'sameToken', 'CALLS', `
  const openedNamesNow = { owners: (list) => CALLS.names(list) }, liveFactsOf = (cid) => CALLS.live(cid), endedKeyOf = (cid, at) => CALLS.ended(cid, at);
  const getTasks = () => tasks, grantBindings = null, { windowNames, windowKeys, goneOn } = require('../window-standing.js');
  ${cut(SERVER, 'function sessionStatusKey(session, id) {\n', '\n}\n', 'the key a conversation has in the group store')}
  ${cut(WIRING, 'const grantMemberIds = (tasks, a, reader) =>', '\n', 'the one membership reader of the wiring')}
  ${cut(WIRING, 'const conversationKeysIn = (activeSessions, bindings) =>', '\n};\n', 'how a browser key finds its conversation')}
  ${cut(WIRING, 'const vaultUseFacts = (caller) => {\n', '\n};\n', 'what the vault is told of a caller')}
  ${cut(WIRING, 'const automationGroupsRead = (s, id) =>', '\n', 'the groups an automation key\'s door reads')}
  ${cut(WIRING, 'const automationGroupsStrict = (s, id) =>', '\n', 'the same, for the conversation acted on')}
  ${cut(wiring, 'const sessionCallerOf = (token) =>', '} return null; };', 'the caller of an automation key')}
  ${cut(WIRING, '    const taskIdsFor = (s, id) => {\n', '\n    };\n', 'the groups the browser routes read')}
  const reach = { ${cut(WIRING, 'groupsOf: automationGroupsStrict, lineageOf:', '.inherited; }', 'what the automation verbs are handed')} };
  const keeper = { ${cut(WIRING, '      groupLineageOf: (ids) =>', '\n', 'the groups above, for the browser keeper')}
  ${cut(WIRING, '      taskIdsForKey: (bk) => {\n', '\n      },\n', 'the groups of a browser key')}
  ${cut(WIRING, '      conversationKeysForKey: conversationKeysIn(', '\n', 'the conversation of a browser key')}
  ${cut(WIRING, '      groupsNow: (ids) => { const tasks =', '\n', 'the groups as the store decides them now')} };
  const ctx = { activeSessions,
  ${cut(WIRING, '      tasksForSession: (s, id) => taskIdsFor(s, id),\n', '\n', 'what the browser routes are handed: the groups and the groups above')} };
  ${cut(ROUTES, 'const unreadMark = (u) =>', '\n', 'the routes\' unread mark')}
  ${cut(ROUTES, 'function sessionFacts(id) {\n', '\n}\n', 'what the browser routes know of a conversation')}
  ${cut(routes, 'function jobFactsOf(token, { mint = true } = {}) {\n', '\n}\n', '…and of a job of one')}
  const loginFacts = (f) => { ${cut(ROUTES, '    const facts = { conversationKeys: Array.isArray(f.conversationKeys)', '\n', 'what a saved login\'s fill is judged by')} return facts; };
  return { sessionStatusKey, automationGroupsRead, vaultUseFacts, sessionCallerOf, reach, keeper, ctx, jobFactsOf, loginFacts: (id) => loginFacts(sessionFacts(id)),
    exit: ${handedTo('exit')}, window: ${handedTo('window')}, connection: ${handedTo('connection')} };`)(tasks, activeSessions, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')), src('pairing-token.js').sameToken, CALLS);

// ── THE SCENE ────────────────────────────────────────────────────────────────
// P above C. ME is of C and of an open group that nobody archives; OTHER of the open group alone; MATE of C alone; ASKER of none.
const PEOPLE = { me: 'w1', other: 'w2', mate: 'w3', asker: 'w4' };
const session = (n, word) => ({ claudeSessionId: `conv-${word}`, backendSessionId: `conv-${word}`, backend: 'claude', name: `Conversation ${word}`, agentToken: `vsst_${word}`, _browserKey: `bk-0000a00${n}`, mode: 'chat' });
const activeSessions = new Map([['w1', session(1, 'me')], ['w2', session(2, 'other')], ['w3', session(3, 'mate')], ['w4', session(4, 'asker')]]);
const conv = (id) => activeSessions.get(id).claudeSessionId;
const grants = GS.install(GS.create({ memory: true }));   // installed: the message list reads the hub's one store
/** the hub's reader of file facts; the scenes from ⑥ on hold its answers back */
const diskOf = () => { const d = { held: null, call: (op, p) => { const read = async () => { if (op === 'realpath') return { path: await fs.promises.realpath(p.path) }; const st = await fs.promises.stat(p.path); return { isDirectory: st.isDirectory(), isFile: st.isFile() }; }; return d.held && op === 'stat' ? new Promise((yes, no) => d.held.push(() => read().then(yes, no))) : read(); } }; return d; }, disk = diskOf();
const tasks = new TG.TaskGroupManager({ dataDir: sub('groups'), homeDir: sub('home'), grants, mirrorFs: () => disk }); tasks._syncTaskMd = () => { };   // the mirror into a folder is not what is judged
const P = tasks.create({ title: 'All crews' }).id;
const C = tasks.create({ title: 'Night crew', sessions: ['claude:conv-me', 'claude:conv-mate'], parents: [P] }).id;
const OPEN = tasks.create({ title: 'Open crew', sessions: ['claude:conv-me', 'claude:conv-other'] }).id;
const hub = hubOver(tasks, activeSessions);
const nameOf = (id) => tasks.lineageNameOf(id);
const { addressableId } = src('claude-lock-capture.js');
const roster = src('server/roster-pass.js').sessionRoster({ sessions: () => activeSessions, tasks: () => tasks, addressableId, statusKey: hub.sessionStatusKey });   // as server.js calls it

const g = (id) => ({ kind: 'group', id }), everyone = { kind: 'everyone' };
/** the four rows a person can write about the two groups, and whom each lets in: `me` in each state, `other` in all of them */
const IN = 'in', OUT = 'left out', NO = 'not given';
const SHAPES = [
  { key: 'butC', words: 'everyone but the group', to: [everyone], except: [g(C)], me: [OUT, OUT, OUT, OUT], other: IN },
  { key: 'butP', words: 'everyone but the group above', to: [everyone], except: [g(P)], me: [OUT, OUT, OUT, OUT], other: IN },
  { key: 'toC', words: 'given to the group', to: [g(C)], except: [], me: [IN, NO, IN, IN], other: NO },
  { key: 'toP', words: 'given to the group above', to: [g(P)], except: [], me: [IN, NO, NO, IN], other: NO },
];
const STATES = [['all living', []], ['the group archived', [C]], ['the group above archived', [P]], ['out of the archive again', []]];
const archive = (which) => { for (const id of [C, P]) { const want = which.includes(id); if (!!tasks.get(id).archived !== want) tasks.update(id, { archived: want }); } };

/** ONE writer for the rows: what the row left out before is taken off by its name (the store's own rule) */
function put(door, resource, { to = [], except = [] }) {
  const was = grants.rowsFor(door, resource)[0];
  const r = grants.set(door, resource, { to, except, removeExcept: was ? was.except : [] });
  if (!r.ok) throw new Error(`the row of ${door} ${resource} is refused: ${r.code} ${r.error || ''}`);
}
const withField = (shape, more) => ({ to: shape.to.map((e) => ({ ...e, ...more })), except: shape.except });
/** a verdict of the model's form → the word of this suite */
const said = (v) => (v && v.ok ? IN : v && v.code === 'excepted' ? OUT : v && (v.code === 'not_granted' || v.code === 'caller_gone') ? NO : `? ${v && v.code}`);
const thrown = (fn, codes) => { try { fn(); return IN; } catch (e) { return codes[e.code] || `? ${e.code || e.message}`; } };
/** a door that by design does not say why: let in, or not */
const HIDES = 'says no reason';
const hides = (yes) => (yes ? IN : HIDES);

// ── THE DOORS, each with its own engine: `form(shape)` writes the row, `ask(webui id)` goes through the door ─────────────────────────────
const ends = [];
const HOST = { id: 'host-1', name: 'Box', transport: 'ssh' };
const exitOf = (Mod) => new Mod.ExitProxyManager({ hosts: { list: () => [HOST], get: () => HOST }, log: () => { }, grants, groupNameOf: nameOf, sessionsMap: () => activeSessions, timers: { set: () => null, clear() { } }, ...hub.exit }), exit = exitOf(src('exit-proxy.js'));
const APP = { id: 'win-1', label: 'App', state: 'ready', pids: { app: 4242 }, backend: 'vnc-display' };
const windows = src('server/window-targets-engine.js').create({ keeper: { listApps: () => [APP], get: (id) => (id === APP.id ? APP : null), sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, registry: () => [] }, dataDir: sub('windows'), env: () => ({}), activeSessions, bins: { xdotool: null, gdbus: null }, log: quiet, procExe: () => null, grants, wt: { ...src('window-targets.js'), probeA11y: async () => ({ ok: false, apps: 0, why: 'no bus here' }) }, ...hub.window });   // the list asks for a bus: no program is started here
ends.push(async () => { await windows.auditWritten(); windows.shutdown(); });
const LINK = 'cn-0123456789ab';
const connectionsOf = (Mod) => Mod.create({ activeSessions, getStore: () => ({ readable: () => true, get: (id) => ({ id, label: 'Gate', lastReading: null }) }), getGrants: () => grants, serverSetting: (k) => k === 'connections.cliLogins', env: {}, log: quiet, ...hub.connection }), connections = connectionsOf(src('server/connection-door.js'));
const SECRET = 'secrets:secret:abc1234567#secret', SITE = 'https://shop.example.test';
const kept = new Map();
const vault = { state: () => 'unlocked', onLock() { }, contentsChanged() { }, macOf: (label, body) => createHash('sha256').update(`${label}\0${body}`).digest('hex'),
  secretPut: (n, v) => { kept.set(n, String(v)); return { ok: true }; }, secretGet: (n) => (kept.has(n) ? { ok: true, value: Buffer.from(kept.get(n)) } : { ok: false, code: 'not_found' }), secretDrop: (n) => { kept.delete(n); return { ok: true }; },
  secretNames: () => [{ name: `web-login:${SITE}#alice`, kind: 'owner' }] };
const uses = src('server/vault-use-grants.js').create({ grants: () => grants, vault, log: () => { } });
const logins = src('server/browser-logins.js').create({ vault, grants: () => grants, log: () => { }, forYou: { add: () => 'fy-1', resolve() { } } });
const PROFILE = 'bp-0000a001', keeperOf = (Mod, dir, log = quiet) => { const k = Mod.create({ dataDir: sub(dir), homeDir: sub('home'), env: () => ({ PATH: '/nonexistent', HOME: sub('home') }), log, tickMs: 3600e3, install: false, grants, groupNameOf: nameOf, ...hub.keeper }); ends.push(() => k.shutdown()); k.createProfile({ label: 'Team browser' }, { id: PROFILE }); return k; };
const keeper = keeperOf(src('server/browser-keeper.js'), 'browser');
const LIMITS = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] }, STATUS = 'conversations.status';
const automation = src('server/automation-engine.js').create({ dataDir: sub('keys'), vault, grants, groupNameOf: nameOf, verbs: src('server/conversation-ops.js').automationVerbs({ activeSessions, ...hub.reach, ops: { conversationStatus: () => ({ ok: true, state: 'idle' }) } }) });
/** a key of its own for each row: `subjects` may use it, `more` = how far it reaches, whom each leaves out */
function keyFor(name, subjects, more) {
  const k = automation.mint({ name, scopes: [STATUS], limits: LIMITS, by: 'user' }); if (!k.ok) throw new Error(`the key is made: ${k.code}`);
  const { reachExcept = null, ...grant } = more, a = automation.grant(k.key.id, subjects, { by: 'user', ...grant }); if (!a.ok) throw new Error(`the key is given: ${a.code} ${a.why || a.error || ''}`);
  if (reachExcept) { const x = automation.setExcept(a.added[0].id, { reachExcept }); if (!x.ok) throw new Error(`the key's reach leaves out: ${x.code} ${x.why || x.error || ''}`); }
  return k.key.id;
}
const GONE = AbortSignal.abort();   // the caller does not wait for a card: a key that is not given answers at once
const answerOf = (key, by, target) => automation.use({ caller: hub.sessionCallerOf(activeSessions.get(by).agentToken), verb: STATUS, args: { target: conv(target) }, want: key, signal: GONE });
const useKey = async (key, by, target) => said(await answerOf(key, by, target));
const FEED = 'fake-poll', ROOM = 'fake-poll-ops', OTHER = 'fake-poll-announce';
const channels = src('server/channels-engine.js').create({ dataDir: sub('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, channelsHeldRetry: { firstMs: 5, maxMs: 10 },
  userTodos: { add: () => ({ id: 't' }), get: () => null, setStatus() { } }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { } }, liveSessions: roster.build, lineageOf: hub.exit.lineageOf, namesNow: src('server/groups-hold.js').namesNow });   // (what a draft's conversation is called now, as its wiring hands it: by the id it was filed under until a leg sets the list, ⑨)
ends.push(() => channels.stop());
await channels.pass(FEED, { force: true }); await channels.refresh(FEED, ROOM); await channels.pass(FEED, { force: true });
const watchers = src('server/channels-grants.js').create({ grants });
let jobsEngine = null, talk = null;   // a job of a stopped conversation (⑨), and the engine that answers who can be written to (⑩): none before
/** the agent routes of one copy of their file, by «VERB path» */
const routesOf = (Mod) => { const table = {}, keep = (verb) => (p, ...h) => { table[`${verb} ${p}`] = h[h.length - 1]; }; Mod.setupAgentRoutes({ app: { get: keep('GET'), post: keep('POST'), put() { }, patch() { }, delete() { }, use() { } }, activeSessions, tasks, sessionStatusKey: hub.sessionStatusKey, serverSetting: () => undefined, integrationEnabled: () => true,
  sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => jobsEngine, deliver: null, getChannels: () => channels, getGroups: () => talk }); return table; };
const routes = routesOf(src('agent-routes.js'));
/** one request at an agent route by whoever holds `token` → { status, body } */
const send = (route, token, { query = {}, params = {}, body = null, table = routes } = {}) => new Promise((resolve, reject) => {
  const req = { headers: { authorization: `Bearer ${token}` }, query, params, body, on() { } }, res = { req, statusCode: 200, on() { }, setHeader() { }, status(n) { res.statusCode = n; return res; }, json(b) { resolve({ status: res.statusCode, body: b }); return res; } };
  Promise.resolve().then(() => table[route](req, res)).catch(reject);
});
const request = (route, by, query = {}) => send(route, activeSessions.get(by).agentToken, { query });
const peersOf = async (by) => { const r = await request('GET /api/agent/msg/peers', by); if (!Array.isArray(r.body && r.body.peers)) throw new Error(`the message list answers: ${r.status}`); return r.body.peers.map((p) => p.name); };

let key = null;
const OUTSIDE = 'a parent never opens a group to outsiders: this door reads own groups alone';
const DOORS = {
  exit: { form: (s) => put('exit', 'host-1:run', s), ask: (id) => { const j = exit._judge(activeSessions.get(id), id, HOST.id, 'run'); return said(j.verdict || j.refusal); } },
  window: { form: (s) => put('window', APP.id, withField(s, { origin: 'user' })), ask: (id) => thrown(() => windows.fillReach(APP.id, { sessionId: id, session: activeSessions.get(id) }), { excepted: OUT, not_exposed: NO }) },
  connection: { form: (s) => put('connection', LINK, s), ask: (id) => { const v = connections.judge(LINK, { s: activeSessions.get(id), id }); return v.ok ? IN : v.code !== 'not_granted' ? `? ${v.code}` : /excepted/.test(v.error) ? OUT : /not open to/.test(v.error) ? NO : `? ${v.error}`; } },
  'vault-use': {
    form: (s) => { const was = grants.rowsFor('vault-use', SECRET)[0], r = uses.setRow(SECRET, { ...withField(s, { hosts: ['api.example.com'] }), removeExcept: was ? was.except.map((e) => GM.principalKey(e)) : [] }, { reauthed: true }); if (!r.ok) throw new Error(`the vault's row is refused: ${r.code} ${r.error || ''}`); },
    ask: (id) => said(uses.verdictFor(SECRET, hub.vaultUseFacts({ conversationId: conv(id) }), { hosts: ['api.example.com'], destinationKnown: true })),
  },
  'automation-key-use': { form: (s) => { key = keyFor(`use ${s.key}`, s.to.map((e) => (e.kind === 'group' ? `group:${e.id}` : 'everyone:*')), { except: s.except }); }, ask: (id) => useKey(key, id, id) },
  'automation-key-reach': { form: (s) => { key = keyFor(`reach ${s.key}`, ['session:conv-asker'], s.except.length ? { reach: 'instance', reachExcept: s.except } : { reach: { taskGroups: s.to.map((e) => e.id) } }); }, ask: (id) => useKey(key, PEOPLE.asker, id) },
  'browser-profile': { form: (s) => put('browser-profile', PROFILE, s), ask: (id) => thrown(() => keeper.setPin(activeSessions.get(id)._browserKey, PROFILE, { by: 'agent' }), { excepted: OUT, not_owner: NO }) },
  'browser-login': { form: (s) => put('browser-login', `${SITE}#*`, s), ask: (id) => said(logins.mayUseFor(hub.loginFacts(id))[0] || { ok: false, code: 'not_granted' }) },   // a login that is not given is not listed
  'channel-reach': { hides: true, form: (s) => put('channel-reach', `account:${FEED}`, withField(s, { authority: 'send' })), ask: async (id) => { const r = await request('GET /api/agent/channels/read', id, { conv: `${FEED}/${ROOM}` }); return r.status === 200 && r.body.ok === true ? IN : r.status === 404 ? HIDES : `? ${r.status} ${r.body && r.body.code}`; } },
  'channel-watch': { form: (s) => put('channel-watch', `account:${FEED}`, s), ask: (id) => { const e = roster.build().find((x) => x.webuiId === id); return said(watchers.watchAdmitsFor(`account:${FEED}`, { cid: e.cid, groups: e.groups, inherited: e.inherited, groupsUnreadable: e.groupsUnread === true })); } },
  'channel-api': { hides: true, form: (s) => put('channel-api', 'mail-1', withField(s, { tier: 'read' })), ask: (id) => hides(channels.apiTierFor({ kind: 'agent', id: conv(id), groups: [] }, 'mail-1').tier === 'read') },
  // the resource is a group, and only its own row opens it: «but C» and «but P» are the open group shown to all but theirs, «to C» is C shown itself
  'group-visibility': {
    hides: true, notYet: { toP: OUTSIDE },
    form: (s) => { put('group-visibility', OPEN, s.except.length ? { to: [{ ...g(OPEN), level: 'visible' }], except: s.except } : {}); put('group-visibility', C, s.key === 'toC' ? { to: [{ ...g(C), level: 'visible' }] } : {}); },
    ask: async (id) => hides((await peersOf(PEOPLE.asker)).includes(activeSessions.get(id).name)),
  },
};
const NO_GROUP = { 'vault-job': 'a job\'s approval names one conversation', 'sign-in-place': '«Always for this conversation» names one conversation' };
const named = [...Object.keys(DOORS), ...Object.keys(NO_GROUP)].sort();
ok(JSON.stringify(named) === JSON.stringify([...GM.DOORS].sort()), `① the table names every door of the model: ${Object.keys(DOORS).length} that take a Task Group, ${Object.keys(NO_GROUP).length} that name conversations only`, { missing: GM.DOORS.filter((d) => !named.includes(d)), unknown: named.filter((d) => !GM.DOORS.includes(d)) });

// ── ② ③ ──────────────────────────────────────────────────────────────────────
let cells = 0; const skipped = [];
for (const [door, d] of Object.entries(DOORS)) {
  const wrong = [], control = [];
  for (const s of SHAPES) {
    if (d.notYet && d.notYet[s.key]) { skipped.push(`${door}, ${s.words}: ${d.notYet[s.key]}`); continue; }
    try {
      archive([]); d.form(s);
      for (let i = 0; i < STATES.length; i++) {
        archive(STATES[i][1]);
        const as = (w) => (d.hides && w !== IN ? HIDES : w), me = await d.ask(PEOPLE.me), other = await d.ask(PEOPLE.other);
        cells++;
        if (me !== as(s.me[i])) wrong.push(`${s.words}, ${STATES[i][0]}: ${me}, and it is «${as(s.me[i])}»`);
        if (other !== as(s.other)) control.push(`${s.words}, ${STATES[i][0]}: ${other}, and it is «${as(s.other)}»`);
      }
    } catch (e) { wrong.push(`NOT FORMED, ${s.words}: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`); }
  }
  ok(wrong.length === 0, `② ${door}: a member of the group is let in and left out as the law says, archived or not`, wrong);
  ok(control.length === 0, `③ ${door}: a conversation of neither group is judged by the row alone`, control);
}
ok(cells === Object.keys(DOORS).length * SHAPES.length * STATES.length - skipped.length * STATES.length && skipped.length === 1, `② ${cells} cells asked at ${Object.keys(DOORS).length} doors; ${skipped.length} row is no row of its door`, skipped);

// ── ④ ────────────────────────────────────────────────────────────────────────
{
  put('group-visibility', OPEN, {}); put('group-visibility', C, {});
  const seen = async (which) => { archive(which); return [(await peersOf(PEOPLE.mate)).includes('Conversation me'), (await peersOf(PEOPLE.me)).includes('Conversation mate')]; };
  const living = await seen([]); if (!living.every(Boolean)) throw new Error('NOT FORMED: two conversations of one living group see each other in the message list');
  const dead = await seen([C]);
  ok(dead.every((x) => x === false), '④ two conversations whose one common group is archived do not see each other: a group that leaves out joins nobody', { 'the mate sees the member': dead[0], 'the member sees the mate': dead[1] });
  ok((await seen([])).every(Boolean), '④ …and see each other again when it is out of the archive');
}

// ── ⑤ ────────────────────────────────────────────────────────────────────────
{
  const { tellBrowserEnded } = src('server/task-groups-wiring.js'), { renderProfileChangeNotice } = src('browser-profiles.js');
  const key = (w) => activeSessions.get(PEOPLE[w])._browserKey, holders = (k) => k._reg().leases.filter((l) => l.profileId === PROFILE).map((l) => Object.keys(PEOPLE).find((w) => key(w) === l.browserKey)).sort();
  /** the list says `row`, `who` hold the browser while `before` are archived; then `after` are, and the keeper judges as it does when a group changed */
  const judged = (row, who, after, before = [], { act = () => { }, changed = null, why = null, k = keeper } = {}) => {
    archive(before); put('browser-profile', PROFILE, row);
    const reg = k._reg(); reg.leases = reg.leases.filter((l) => l.profileId !== PROFILE);
    for (const w of who) reg.leases.push({ profileId: PROFILE, browserKey: key(w), sessionId: PEOPLE[w], targetId: null, since: 1, input: 'agent', viewers: 0, carrierLostAt: null });
    archive(after); act(); const r = why ? k.rejudgeLeases(PROFILE, why) : k.rejudgeAll('task-groups-changed', { changed }), notices = [];
    tellBrowserEnded(r.detached, { activeSessions, sessionStatusKey: hub.sessionStatusKey, sessionStatus: () => ({ pushNotice: (k, n) => notices.push([k, renderProfileChangeNotice(n)]) }) });
    return { stand: holders(k), undecided: r.undecided, told: notices.map(([k]) => k).sort(), byArchive: notices.filter(([, t]) => t.includes(`(the Task Group "${nameOf(C)}" is archived)`)).length, byPerson: notices.filter(([, t]) => t.includes('(by user)')).length };
  };
  const both = ['mate', 'me'], keysOf = (l) => l.map((w) => `claude:${conv(PEOPLE[w])}`).sort(), is = (r, stand, ended, how) => JSON.stringify([r.stand, r.undecided, r.told, r.byArchive, r.byPerson]) === JSON.stringify([stand, [], keysOf(ended), how === 'archive' ? ended.length : 0, how === 'person' ? ended.length : 0]);
  const lives = judged({ to: [g(C)] }, both, []); if (!is(lives, both, [])) throw new Error(`NOT FORMED: while the group lives its two conversations keep the browser (${JSON.stringify(lives)})`);
  const given = judged({ to: [g(C)] }, both, [C]);
  ok(is(given, [], both, 'archive'), '⑤ a browser given to the group: the archive ends both holds, and each notice names the archived group', given);
  const other = judged({ to: [g(C), g(OPEN)] }, both, [C]);
  ok(is(other, ['me'], ['mate'], 'archive'), '⑤ the conversation that is also of a living group on the list keeps it', other);
  const gap = judged({ to: [everyone], except: [g(C)] }, ['me', 'other'], [C], [C]);
  ok(is(gap, ['other'], ['me'], 'archive'), '⑤ a hold the archive had let in on an older release: it ends at the first change of a group, the notice names the archived group; a conversation of another group keeps its own', gap);
  const out = judged({ to: [everyone], except: [g(C)] }, ['me'], []);
  ok(is(out, [], ['me'], 'person'), '⑤ the same list while the group lives: the notice says a person changed it, and no word of an archive', out);
  const upper = judged({ to: [g(P)] }, both, [C], [], { changed: [C] });
  ok(is(upper, [], both, 'archive'), '⑤ a browser given to the living group above: the notice names the group that is archived, never the one that lives', upper);
  const saved = judged({ to: [everyone], except: [g(C)] }, ['me'], [C], [C], { why: 'narrowed' });
  ok(is(saved, [], ['me'], 'person'), '⑤ the person saves a list that leaves the archived group out: it is the person\'s change, whatever is archived', saved);
  const kicked = () => judged({ to: [g(C), g(OPEN)] }, ['me'], [C], [C], { act: () => tasks.unbind(OPEN, 'claude:conv-me'), changed: [OPEN] }), leave = kicked(); tasks.bind(OPEN, 'claude:conv-me');
  ok(is(leave, [], ['me'], 'person'), '⑤ the conversation taken out of the living group that gave it: a person did it; the group archived long before is not named', leave);
  const KEEPER = text('src/server/browser-keeper.js'), LOUD = mutantCopies('archived-doors', REPO).load('src/server/browser-keeper.js', anchored(KEEPER, 'const recent = (x) => !Array.isArray(changed) || !changed.length || changed.includes(x),', 'const recent = () => true,', 'any archived group on the list is blamed'), 'blames');
  const red = judged({ to: [g(C), g(OPEN)] }, ['me'], [C], [C], { act: () => tasks.unbind(OPEN, 'claude:conv-me'), changed: [OPEN], k: keeperOf(LOUD, 'browser-red') }); tasks.bind(OPEN, 'claude:conv-me');
  ok(is(red, [], ['me'], 'archive'), '⑤ RED (what changed is not asked): the notice blames an archive for what a person did', red);
  archive([]);
}

/** «everyone but this one group» */
const row = (id, name) => ({ key: name, words: name, to: [everyone], except: [g(id)] });
/** a door's word for «not known yet» (a door that says no reason to anybody says none here too) */
const unknown = (w, d) => (d.hides ? w === HIDES : /^\? .*(unread|cannot be read|could not be read|still being read)/.test(w));
// ── ⑥ ────────────────────────────────────────────────────────────────────────
{
  archive([]); disk.held = [];
  const FAR = tasks.create({ title: 'Far crew', ctx: [{ path: 'far', tags: ['discover'] }] }).id, QUIET = tasks.create({ title: 'Quiet crew', folders: [path.join(ROOT, 'quiet')] }).id;
  for (const id of [FAR, QUIET]) tasks.update(id, { archived: true });
  activeSessions.get(PEOPLE.me).cwd = path.join(sub('home/far'), 'x'); fs.mkdirSync(activeSessions.get(PEOPLE.me).cwd); activeSessions.get(PEOPLE.other).cwd = sub('beside');
  const factsOf = (w) => ({ sessionKey: `claude:${conv(PEOPLE[w])}`, cwd: activeSessions.get(PEOPLE[w]).cwd }), listOf = (w) => tasks.grantGroupsOf(tasks.memberIds(factsOf(w))).ids;
  /** the reads that are asked now have landed (one that is held on the disk never lands by itself), and what the store does at a landed read is done */
  const folderOf = (w) => ['realpath', activeSessions.get(PEOPLE[w]).cwd], landed = async (keys) => { await tasks._mfacts.wait(keys, 60e3); for (let k = 0; k < 3; k++) await new Promise((r) => setImmediate(r)); };
  listOf('me'); listOf('other'); await landed([folderOf('me'), folderOf('other')]);
  if (!GM.stillReading(listOf('me')) || GM.stillReading(listOf('other'))) throw new Error(`NOT FORMED: the folder of one archived group is still being read, for the conversation that works where it could be (${listOf('me')} / ${listOf('other')})`);
  const held = [], open = [], beside = [], then = [];
  for (const [door, d] of Object.entries(DOORS)) {
    try {
      d.form(row(FAR, 'far')); const me = await d.ask(PEOPLE.me), other = await d.ask(PEOPLE.other);
      if (!unknown(me, d)) held.push(`${door}: ${me}`);
      if (other !== IN) beside.push(`${door}: ${other}`);
      d.form(row(QUIET, 'quiet')); const free = await d.ask(PEOPLE.me); if (free !== IN) open.push(`${door}: ${free}`);
    } catch (e) { held.push(`NOT FORMED, ${door}: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`); }
  }
  const mute = Object.values(DOORS).filter((x) => x.hides).length;
  ok(held.length === 0 && mute === 3, `⑥ «everyone but the group that is still being read»: not let in at any of ${Object.keys(DOORS).length} doors; ${Object.keys(DOORS).length - mute} say that it is not known yet, ${mute} give no reason to anybody`, held);
  ok(open.length === 0, '⑥ «everyone but another archived group»: let in, as if nothing were being read', open);
  ok(beside.length === 0, '⑥ a conversation of another folder is let in at each door', beside);
  const listFor = async (id) => { DOORS.window.form(row(id, 'list')); const r = await windows.list({ sessionId: PEOPLE.me, session: activeSessions.get(PEOPLE.me) }); return [r.targets.length, r.reachUnreadable, /may be shared with you/.test(r.note)]; };
  const unread = await listFor(FAR), plain = await listFor(QUIET);
  ok(JSON.stringify([unread, plain]) === '[[0,1,true],[1,0,false]]', '⑥ the list of windows says that one may be shared and is not known yet, never that none is', { unread, plain });
  // what the conversation HOLDS meanwhile: its open exit and its browser stay, each by its own clock; a judge that does not know the word ends them now, or never
  const M6 = mutantCopies('archived-held', REPO), OF_FAR = { to: [everyone], except: [g(FAR)] }, bk = activeSessions.get(PEOPLE.me)._browserKey, holdersOf = (k) => k._reg().leases.filter((l) => l.profileId === PROFILE).map((l) => l.browserKey).join();
  const lent = (x) => { x._live.set(HOST.id, { server: { close() { } }, sockets: new Set(), users: new Set([PEOPLE.me, PEOPLE.other]), creds: new Map(), bySession: new Map() }); const r = x.rejudgeAll('task-groups'); return { users: [...(x._live.get(HOST.id) || { users: [] }).users].join(), ended: r.stopped.map((e) => e.sessionId).join(), clocks: [...x._unreadSince.keys()].map((k) => k.split('\u0000')[1]).join() }; };
  const holds = (k, audited) => { const reg = k._reg(); reg.leases = reg.leases.filter((l) => l.profileId !== PROFILE); reg.leases.push({ profileId: PROFILE, browserKey: bk, sessionId: PEOPLE.me, targetId: null, since: 1, input: 'agent', viewers: 0, carrierLostAt: null }); const n0 = audited.length, r = k.rejudgeAll('task-groups-changed'); return { stands: holdersOf(k) === bk, undecided: r.undecided.join() === bk, clock: audited.slice(n0).filter((l) => l.includes('Task Groups could not be read')).length }; };
  const heardBy = (Mod, dir) => { const lines = [], k = keeperOf(Mod, dir, { ...quiet, log: (l) => lines.push(String(l)) }); return { k, lines }; };
  put('exit', `${HOST.id}:use`, OF_FAR);
  const DEAFX = exitOf(M6.load('src/exit-proxy.js', anchored(text('src/exit-proxy.js'), '(f.unread ? { unread: true } : {})', '(f.unread && f.groupsUnreadable ? { unread: true } : {})', 'an exit does not know the word'), 'exit-deaf')), out6 = lent(exit), redx = lent(DEAFX); DEAFX.rejudgeAll('conversation-ended', { goneSessions: [PEOPLE.other] });
  ok(out6.users === 'w1,w2' && out6.ended === '' && out6.clocks === 'w1', '⑥ an open exit: the conversation whose archived group is still being read keeps it, with a clock of its own; the other one keeps it and needs none', out6);
  ok(redx.users === 'w2' && redx.ended === 'w1', '⑥ RED (the exit does not know the word): the hub restarts, a group changes, and the exit ends before its folder was read once', redx);
  put('browser-profile', PROFILE, {});   // two more keepers are made below: each writes the row a new profile is born with
  const kept6 = heardBy(src('server/browser-keeper.js'), 'browser-held'), deaf6 = heardBy(M6.load('src/server/browser-keeper.js', anchored(text('src/server/browser-keeper.js'), "(lineRead && lineRead.unreadable) || GM.stillReading(g.ids)))", "(lineRead && lineRead.unreadable)))", 'a hold on that word has no clock'), 'keeper-deaf'), 'browser-deaf');
  put('browser-profile', PROFILE, OF_FAR); const keeps6 = holds(kept6.k, kept6.lines), redk = holds(deaf6.k, deaf6.lines);
  ok(keeps6.stands && keeps6.undecided && keeps6.clock === 1, '⑥ a held browser: undecided, kept, and its clock starts', keeps6);
  ok(redk.stands && redk.undecided && redk.clock === 0, '⑥ RED (no clock for that word): the hold stands for as long as the folder does not answer, with nothing that bounds it', redk);
  for (const go of disk.held.splice(0)) go(); disk.held = null;
  for (let k = 0; k < 12 && GM.stillReading(listOf('me')); k++) { await tasks._mfacts.settled(); await landed([]); }   // one folder read can ask for the next
  if (!listOf('me').includes(GM.markOut(FAR))) throw new Error(`NOT FORMED: the folder is read, and the conversation is of the archived group (${listOf('me')})`);
  for (const [door, d] of Object.entries(DOORS)) { try { d.form(row(FAR, 'far, read')); const me = await d.ask(PEOPLE.me); if (me !== (d.hides ? HIDES : OUT)) then.push(`${door}: ${me}`); } catch (e) { then.push(`NOT FORMED, ${door}: ${String(e && e.message)}`); } }
  ok(then.length === 0, `⑥ the folder read: left out at each door, and the ${Object.keys(DOORS).length - mute} that give a reason say so`, then);
  put('browser-profile', PROFILE, OF_FAR); const ended = exit.rejudgeAll('task-groups'), gone = kept6.k.rejudgeAll('task-groups-changed');
  ok(ended.stopped.map((e) => e.sessionId).join() === PEOPLE.me && exit._unreadSince.size === 0 && gone.detached.map((x) => x.browserKey).join() === bk && gone.undecided.length === 0, '⑥ …and the read ends what was held on it: the exit, its clock, the browser; the other conversation keeps its exit', { ended: ended.stopped, clocks: exit._unreadSince.size, gone });
  exit.rejudgeAll('conversation-ended', { goneSessions: [PEOPLE.other] });
}

// ── ⑦ ────────────────────────────────────────────────────────────────────────
{
  const BL = src('browser-login.js'), E = src('exit-reach.js'), DOOR = src('mount-door.js'), message = (fn) => { try { fn(); return ''; } catch (e) { return String(e && e.message); } };
  /** what a door SAYS to who is refused (as its own route or command prints it); a door with none is named with why */
  const SAYS = {
    exit: (id) => { const j = exit._judge(activeSessions.get(id), id, HOST.id, 'run'); return E.refusalText(j.verdict.code, { machine: HOST.name, grant: 'run', lineage: E.lineageOfVerdict(j.verdict, nameOf) }); },
    window: (id) => message(() => windows.fillReach(APP.id, { sessionId: id, session: activeSessions.get(id) })),
    connection: (id) => connections.judge(LINK, { s: activeSessions.get(id), id }).error,
    'automation-key-use': async (id) => (await answerOf(key, id, id)).why, 'automation-key-reach': async (id) => (await answerOf(key, PEOPLE.asker, id)).why,
    'browser-profile': (id) => message(() => keeper.setPin(activeSessions.get(id)._browserKey, PROFILE, { by: 'agent' })),
    'browser-login': (id) => BL.fillVerdict({ tabOrigin: SITE, spec: { ok: true, origin: SITE, user: 'alice', field: 'password' }, entries: logins.names(), grantRows: (r) => grants.rowsFor('browser-login', r), facts: hub.loginFacts(id) }).error,
  };
  const NO_WORDS = { 'vault-use': 'no standing approval is used: the person is asked for this run', 'channel-watch': 'no conversation asks here: a wake is kept' };
  const silent = Object.keys(DOORS).filter((d) => !SAYS[d] && !DOORS[d].hides);
  ok(JSON.stringify(silent.sort()) === JSON.stringify(Object.keys(NO_WORDS).sort()), `⑦ ${Object.keys(SAYS).length} doors say why; ${silent.length} have nobody to say it to`, { silent, NO_WORDS });
  const me = PEOPLE.me, other = PEOPLE.other, listOf = (w) => tasks.memberIds({ sessionKey: `claude:${conv(PEOPLE[w])}`, cwd: activeSessions.get(PEOPLE[w]).cwd }), at = (w, dir) => { fs.mkdirSync(dir, { recursive: true }); activeSessions.get(PEOPLE[w]).cwd = dir; };
  const settled = async () => { for (let k = 0; k < 4; k++) { listOf('me'); listOf('other'); await tasks._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); } };
  /** each door asked about `who` with the row «everyone but this group» → { door: 'word' }, and what it says where it is not known */
  let turn = 0;
  const asked = async (id, who) => {
    const got = {}, words = {}, but = row(id, `but ${nameOf(id)} ${++turn}`);   // a name of its own: a key is made for each
    for (const [door, d] of Object.entries(DOORS)) { try { d.form(but); got[door] = await d.ask(who); if (SAYS[door] && got[door] !== IN) words[door] = String(await SAYS[door](who)); } catch (e) { got[door] = `NOT FORMED: ${String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')}`; } }
    return { got, words };
  };
  const isNot = (r, want) => Object.entries(r.got).filter(([door, w]) => !want(w, DOORS[door])).map(([door, w]) => `${door}: ${w}`), isIn = (w) => w === IN, isOut = (w, d) => w === (d.hides ? HIDES : OUT);
  const unsaid = (r, re, but = []) => Object.keys(SAYS).filter((d) => !but.includes(d) && !re.test(r.words[d] || '')).map((d) => `${d}: ${r.words[d]}`), READING = /still being read/, NOT_ALLOWED = /not open to|not yours|not granted|left out|excepted/;

  // (a) STILL BEING READ: the read of the group's folder is on its way
  archive([]); disk.held = [];
  const TOP = tasks.create({ title: 'Upper crew' }).id, NEAR = tasks.create({ title: 'Near crew', parents: [TOP], ctx: [{ path: 'near', tags: ['discover'] }] }).id;
  at('me', path.join(ROOT, 'home', 'near', 'x')); listOf('me'); await tasks._mfacts.wait([['realpath', activeSessions.get(me).cwd]], 60e3);
  const first = listOf('me'); if (!first.unread || !first.includes(GM.markReading(NEAR))) throw new Error(`NOT FORMED: the folder of a living group is still being read, for the conversation that works where it could be (${JSON.stringify([...first])}, ${first.unread})`);
  const own = await asked(NEAR, me), above = await asked(TOP, me);
  ok(isNot(own, unknown).length === 0 && isNot(above, unknown).length === 0, `⑦ a living group whose folder is still being read: a row that leaves it out, or the group above it, lets the conversation in at none of ${Object.keys(DOORS).length} doors`, { own: isNot(own, unknown), above: isNot(above, unknown) });
  // the reach of a key asks a reader that hands no part of a list (its words are the whole list's: «could not be read just now … try again in a moment»)
  const WHOLE = ['automation-key-reach'];
  ok(unsaid(own, READING, WHOLE).length === 0 && unsaid(above, READING, WHOLE).length === 0 && /could not be read just now.*try again in a moment/.test(own.words[WHOLE[0]]), '⑦ …and each that gives a reason says that a group is still being read', { own: unsaid(own, READING, WHOLE), above: unsaid(above, READING, WHOLE), reach: own.words[WHOLE[0]] });
  const shut = (...asks) => asks.flatMap((r) => Object.entries(r.words)).filter(([, w]) => NOT_ALLOWED.test(w)), no = shut(own, above);
  ok(no.length === 0, '⑦ …none of them reads as «not allowed», the group left out or the one above it', no);
  {
    const LD = mutantCopies('living-doors', REPO), CFF = 'src/caller-facts.js', short = LD.write(CFF, anchored(text(CFF), "if ((!groupsUnreadable || groupIds.length) && typeof lineageOf === 'function')", "if (!groupsUnreadable && typeof lineageOf === 'function')", 'a list still being read is never asked for the groups above'), 'short'), SHORT = LD.load('src/exit-proxy.js', anchored(text('src/exit-proxy.js'), "require('./caller-facts.js')", `require(${JSON.stringify(short)})`, 'the exit by that builder'), 'short');   // row B-f7b2: the one builder asks for them
    put('exit', 'host-1:run', row(TOP, 'above')); const x = new SHORT.ExitProxyManager({ hosts: { list: () => [HOST], get: () => HOST }, log: () => { }, grants, groupNameOf: nameOf, ...hub.exit }), v = x._judge(activeSessions.get(me), me, HOST.id, 'run').verdict;
    ok(v.code === 'groups_unreadable' && !READING.test(E.lineageOfVerdict(v, nameOf)), '⑦ RED (the groups above are not asked for a list still being read): the refusal says the whole list could not be read', { code: v.code, words: E.lineageOfVerdict(v, nameOf) });
  }
  // a login's Fill, asked for one that stands: an account named, none named, nothing stored on the site. Each of the three refusals asks for its own words
  {
    const LF = 'src/browser-login.js', M0 = mutantCopies('living-logins', REPO), AT = { named: ['alice', logins.names(), 'gm'], 'none named': ['', logins.names(), 'deny'], 'nothing stored': ['', [], 'gmSite'] };
    put('browser-login', `${SITE}#*`, row(NEAR, 'near logins'));
    const fill = (S, [user, entries]) => { const v = S.fillVerdict({ tabOrigin: SITE, spec: { ok: true, origin: SITE, user, field: 'password' }, entries, grantRows: (r) => grants.rowsFor('browser-login', r), facts: hub.loginFacts(me) }); return `${v.grant} ${v.error}`; };
    const told = Object.values(AT).map((x) => fill(BL, x)), RED = Object.entries(AT).map(([k, x]) => fill(M0.load(LF, anchored(text(LF), `leftWordsOf(${x[2]}, nameOf, facts)`, `GM.archivedWords(${x[2]}, nameOf)`, `${k}: an archived group alone is named`), `fill-${x[2]}`), x));
    ok(told.length === 3 && told.every((w) => /^groups_unreadable /.test(w) && READING.test(w)), '⑦ a login\'s Fill, an account named, none named and nothing stored on the site: each refusal says that a group is still being read', told);
    ok(RED.every((w) => /^groups_unreadable /.test(w) && !READING.test(w)), '⑦ RED (each of the three asks for an archived group\'s name alone): it says that the whole list could not be read', RED);
  }
  // a connection keeps nothing and nobody is woken for it: its words say what to do, and only where a read decides
  const M7 = mutantCopies('living-roads', REPO), CONN = 'src/server/connection-door.js', TAIL = ' — nothing waits here for that: call again in a moment; if it repeats, tell the user', linkSays = (from, to, why) => { put('connection', LINK, row(NEAR, 'near')); return (from ? connectionsOf(M7.load(CONN, anchored(text(CONN), from, to, why), 'conn')) : connections).judge(LINK, { s: activeSessions.get(me), id: me }); };
  const link = linkSays(), CURT = linkSays(TAIL, '', 'nothing is said of what to do'), DEAF = linkSays("not_granted', v.code === 'groups_unreadable' ?", "not_granted', false ?", 'the cause is not asked'); put('connection', LINK, { to: [{ kind: 'conversation', key: conv(PEOPLE.mate) }] }); if (!listOf('other').unread) throw new Error('NOT FORMED: the other one\'s list is being read as well'); const plain = connections.judge(LINK, { s: activeSessions.get(other), id: other });
  ok(link.code === 'not_granted' && READING.test(link.error) && link.error.endsWith(TAIL) && plain.code === 'not_granted' && !plain.error.includes('call again'), '⑦ a connection says to call again in a moment, as nothing waits for the read there; where it is given to another conversation no read decides, and it says no such thing', { link, plain });
  ok(!CURT.error.includes('call again'), '⑦ RED (its own words not there, as it was): the agent is told that what waits is judged again, and nothing waits', CURT);
  ok(NOT_ALLOWED.test(DEAF.error) && !READING.test(DEAF.error), '⑦ RED (the door does not ask why): «still being read» reads as «not allowed»', DEAF);
  // the roads beside a door's own question
  const PROXY = 'src/exit-proxy.js', exitOf = (Mod, more = {}) => new Mod.ExitProxyManager({ hosts: { list: () => [HOST], get: () => HOST }, log: () => { }, grants, groupNameOf: nameOf, ...hub.exit, ...more });
  const machines = (who, x = exit, id = NEAR) => { for (const verb of ['use', 'run']) put('exit', `host-1:${verb}`, row(id, nameOf(id))); const s = activeSessions.get(who), L = x.listFor(s, who), j = x._judge(s, who, '', 'run'); return { listed: L.length, unread: String(L.unread || ''), code: j.refusal ? j.refusal.code : IN, says: j.refusal ? E.refusalText(j.refusal.code, { grant: 'run', ...j.refusal }) : '' }; };
  const mine = machines(me);
  ok(mine.listed === 0 && READING.test(mine.unread) && mine.code === 'groups_unreadable' && READING.test(mine.says) && !(mine.says + mine.unread).includes(HOST.name), '⑦ the list of machines, and a command that names none: a group is still being read, never «no machine is open to you»; the machine is not named', mine);
  // …and that word reaches the agent: it rides the list as a property a copy of the list drops, so the agent's own road is asked for it
  const ROAD = 'src/server/exit-routes.js', roadOf = async (Mod) => { const table = {}, app = new Proxy({}, { get: (_, verb) => (p, ...h) => { table[`${String(verb).toUpperCase()} ${p}`] = h[h.length - 1]; } }); Mod.create({ app, activeSessions, hosts: {}, getExitProxy: () => exit }); return JSON.parse(JSON.stringify((await send('GET /api/agent/exit', activeSessions.get(me).agentToken, { table })).body)); };
  const heard = await roadOf(src('server/exit-routes.js')), UNHEARD = await roadOf(M7.load(ROAD, anchored(text(ROAD), 'res.json({ exits, ...(exits.unread ? { unread: exits.unread } : {}) });', 'res.json({ exits });', 'the word stays on the list'), 'unheard'));
  ok(Array.isArray(heard.exits) && heard.exits.length === 0 && READING.test(heard.unread) && !heard.unread.includes(HOST.name) && Array.isArray(UNHEARD.exits) && UNHEARD.unread === undefined, '⑦ …the agent\'s own road answers with that word beside the empty list; RED (left on the list): the answer is an empty list', { heard, UNHEARD });
  // a job of that conversation, at the browser's own routes: the group above the one still being read is asked for it too
  const JOBS7 = { ready: true, jobByToken: (t) => (t === 'jbt_one' ? { id: 'job-1', name: 'Nightly', state: 'up', owner: { conversation: { id: conv(me) } } } : null) }, jobKnows = (H) => { H.ctx.getJobs = () => JOBS7; const f = H.jobFactsOf('jbt_one', { mint: false }); if (f.refusal) throw new Error(`NOT FORMED: the job's facts (${JSON.stringify(f.refusal)})`); return { near: f.taskIds.includes(GM.markReading(NEAR)), above: f.inheritedTaskIds.some((x) => String(x).startsWith(TOP)), whole: !f.groupsUnreadable }; };
  const job7 = jobKnows(hub), JOB7 = jobKnows(hubOver(tasks, activeSessions, anchored(ROUTES, "let inheritedTaskIds = [];   // lane lg-group-parents U3b\n  if ((!groupsUnreadable || taskIds.length) &&", "let inheritedTaskIds = [];   // lane lg-group-parents U3b\n  if (!groupsUnreadable &&", 'a job\'s list still being read is not asked for the groups above')));
  ok(job7.near && job7.above && !job7.whole && JOB7.near && !JOB7.above, '⑦ a job of the conversation: its facts hold the group still being read and the one above it; RED (not asked, as it was): not the one above', { job7, JOB7 });
  const MUTE = machines(me, exitOf(M7.load(PROXY, anchored(text(PROXY), "find((x) => x.code === 'groups_unreadable'); return v ?", "find((x) => x.code === 'groups_unreadable'); return false && v ?", 'what could not be judged is left out in silence'), 'mute')));
  ok(MUTE.unread === '' && MUTE.code === 'no_exits', '⑦ RED (left out in silence, as it was): no machine is open to it', MUTE);
  /** the first look finds no group; by the look after the wait one is still being read */
  const cards = [], later = async (verb, Mod = src('exit-proxy.js')) => {
    cards.length = 0; let held = []; const x = exitOf(Mod, { groupsOf: () => held, lineageOf: () => [] }), turn = () => { held = [GM.markReading(NEAR)]; }, s = activeSessions.get(me);
    x._card = (s0, machine, rec) => { cards.push(rec.outcome); return true; }; x._stillLive = () => { turn(); return true; }; x._forward = async () => { turn(); return { localPort: 1 }; }; put('exit', `host-1:${verb}`, row(NEAR, 'near'));
    try { await (verb === 'run' ? x.run(s, me, HOST.id, 'true') : x.use(s, me, HOST.id)); return IN; } catch (e) { return `${e.code}: ${e.message}`; }
  };
  const looks = [await later('run'), await later('use')], again = /^groups_unreadable: .*still being read/;
  ok(looks.every((w) => again.test(w)), '⑦ a group that begins to be read while a command, or the network, is being got ready: refused at the look after it, with why', looks);
  const TERSE = M7.load(PROXY, anchored(anchored(text(PROXY), ', cmd, lineage: E.lineageOfVerdict(again, this.groupNameOf) }); }', ', cmd }); }', 'the look after the ask says no cause'), "lineage: goneU ? '' : E.lineageOfVerdict(againU, this.groupNameOf) });", '});', 'the look after the forward says no cause'), 'terse'), terse = [await later('run', TERSE), await later('use', TERSE)];
  ok(terse.every((w) => /^groups_unreadable: /.test(w) && !again.test(w)), '⑦ RED (the look after a wait says no cause, as it was): the whole list could not be read', terse);
  // …and the chat gets no card «not granted» for it: nobody took the right away
  const CARD = "if (again.code !== 'groups_unreadable') card({ outcome: 'not_granted', cmd });"; await later('run'); const shown = cards.join(); await later('run', M7.load(PROXY, anchored(text(PROXY), CARD, "card({ outcome: 'not_granted', cmd });", 'a card whatever the cause'), 'carded')); const CARDED = cards.join();
  ok(shown === '' && CARDED === 'not_granted' && text(PROXY).split("refusedNamed(again.code, again.code === 'groups_unreadable' ? null : 'not_granted', again)").length === 2, '⑦ …and no card in the chat says «not granted» (a file\'s look after its wait goes by the same word); RED: it does', { shown, CARDED });
  const picked = async (Mod, dir) => {
    const own = Mod.create({ dataDir: sub(dir), vault, grants: GS.create({ memory: true }), groupNameOf: nameOf, verbs: { [STATUS]: async () => ({ ok: true }) } });
    for (const n of ['one', 'two']) { const k = own.mint({ name: `${dir} ${n}`, scopes: [STATUS], limits: LIMITS, by: 'user' }), a = k.ok && own.grant(k.key.id, ['everyone:*'], { by: 'user', except: [g(NEAR)] }); if (!a || !a.ok) throw new Error(`NOT FORMED: two keys for everyone but the group: ${JSON.stringify([k, a]).slice(0, 300)}`); }
    const r = await own.use({ caller: hub.sessionCallerOf(activeSessions.get(me).agentToken), verb: STATUS, args: { target: conv(me) }, signal: GONE }); return `${r.code}: ${r.why}`;
  };
  const KEYS = 'src/server/automation-engine.js', chosen = await picked(src('server/automation-engine.js'), 'keys-chosen'), WHOLESALE = await picked(M7.load(KEYS, anchored(text(KEYS), 'GM.unreadWhy(pick.left, ', 'GM.unreadWhy(null, ', 'the cause is not handed on'), 'wholesale'), 'keys-chosen-red');
  ok(/^groups_unreadable: .*still being read.*which key it may use/.test(chosen), '⑦ a use that names no key, two keys for everyone but the group: a group is still being read, so which key it may use is not known', chosen);
  ok(/^groups_unreadable: .*could not be read just now, so which key/.test(WHOLESALE), '⑦ RED (the cause not handed on, as it was): the whole list could not be read', WHOLESALE);
  for (const go of disk.held.splice(0)) go(); disk.held = null; await settled();
  if (listOf('me').unread || !listOf('me').includes(NEAR)) throw new Error(`NOT FORMED: the folder is read, and the conversation is of the living group (${JSON.stringify([...listOf('me')])})`);
  const readOwn = await asked(NEAR, me), readAbove = await asked(TOP, me);
  ok(isNot(readOwn, isOut).length === 0 && isNot(readAbove, isOut).length === 0, '⑦ the folder read: left out at each door, through the group and through the group above it', { own: isNot(readOwn, isOut), above: isNot(readAbove, isOut) });

  // (b) A MOUNT THAT DOES NOT ANSWER: the living answer passes over the row and calls the list whole
  const depot = path.join(ROOT, 'home', 'depot'); at('me', path.join(depot, 'room', 'x')); at('other', sub('beside'));
  DOOR.register({ pathBlocked: (p) => (p === depot || p.startsWith(depot + path.sep) ? depot : false) });
  try {
    const reads = []; const call = disk.call; disk.call = (op, p) => { reads.push(String(p.path)); return call(op, p); };
    const SHUT = tasks.create({ title: 'Shut crew', parents: [TOP], ctx: [{ path: depot, tags: ['notes'] }, { path: 'room', tags: ['discover'] }] }).id, BESIDE = tasks.create({ title: 'Seen crew', ctx: [{ path: 'seen', tags: ['discover'] }] }).id; sub('home/seen');
    await settled();
    const list = listOf('me'); if (list.unread || !list.includes(GM.markReading(SHUT)) || list.includes(SHUT)) throw new Error(`NOT FORMED: a living group behind a mount that does not answer, and no word of the whole list (${JSON.stringify([...list])}, ${list.unread})`);
    const own = await asked(SHUT, me), above = await asked(TOP, me), else1 = await asked(BESIDE, me), else2 = await asked(SHUT, other);
    ok(isNot(own, unknown).length === 0 && isNot(above, unknown).length === 0, '⑦ a living group behind a mount that does not answer: not let in at any door by a row that leaves it, or the group above it, out', { own: isNot(own, unknown), above: isNot(above, unknown) });
    ok(unsaid(own, READING).length === 0 && unsaid(above, READING).length === 0, '⑦ …each door that gives a reason says that a group is still being read', { own: unsaid(own, READING), above: unsaid(above, READING) });
    ok(shut(own, above).length === 0, '⑦ …and none reads as «not allowed»', shut(own, above));
    ok(isNot(else1, isIn).length === 0, '⑦ …«everyone but another group» lets it in at each door, as if nothing were unread', isNot(else1, isIn));
    ok(isNot(else2, isIn).length === 0, '⑦ …a conversation that works elsewhere is let in at each door', isNot(else2, isIn));
    const theirs = machines(other, exit, SHUT), held = machines(me, exit, SHUT);
    ok(theirs.listed === 1 && theirs.unread === '' && theirs.code === IN && held.listed === 0 && READING.test(held.unread), '⑦ …in its list of machines too: its machine, and no word of what is not known; the other one hears that a group is still being read', { theirs, held });
    ok(reads.includes(path.join(ROOT, 'home', 'seen')) && reads.every((p) => p !== depot && !p.startsWith(depot + path.sep)), '⑦ …and nobody asked that mount to learn it (the folder of the other group was read)', reads);
    tasks.livingMarks = () => []; let blind; try { blind = await asked(SHUT, me); } finally { delete tasks.livingMarks; }
    ok(isNot(blind, isIn).length === 0, `⑦ RED (the living answer alone, as it was): the member is let in at all ${Object.keys(DOORS).length} doors that leave its group out`, isNot(blind, isIn));
    disk.call = call;
  } finally { DOOR.register(null); }
}

// ── ⑧ ────────────────────────────────────────────────────────────────────────
await section('⑧', async () => {
  const { createChannelRegistry } = src('channels/index.js'), FAKE = src('channels/fake.js'), { UserTodoManager } = src('user-todos.js'), M8 = mutantCopies('living-wakes', REPO), ENGINE = 'src/server/channels-engine.js', DOOR = src('mount-door.js'), clock = Date.now;
  let nth = 0;
  /** «all agents but the crew» are woken by one room; a message comes while the crew's folder is being read, and then it is read. `member`: the crew's
   *  folder is the one the conversation works in (else the folder of that name beside the notes is, which the row means first). `shelved`: the crew is
   *  ARCHIVED. `tidy`: a hit of the conversation waits in the room, and the watch is saved again while the folder is being read → how many wait then. `mount`: the notes are on
   *  a mount that does not answer; then it answers, which nothing tells the hub: the look at what is kept, half a minute later, finds it (`alone` = the wakes before this scene asks for that folder itself, as it has to where nothing is kept) */
  const wakes = async (member, { T = TG, ROS = src('server/roster-pass.js'), ENG = src('server/channels-engine.js'), shelved = false, tidy = false, mount = false } = {}) => {
    const dir = sub(`wake${++nth}`), at = (...p) => { const d = path.join(dir, ...p); fs.mkdirSync(d, { recursive: true }); return d; }, home = at('home'), notes = at('notes'), slow = diskOf(); if (!member) at('notes', 'crew');
    const live = new Map([['w5', { ...session(5, 'far'), cwd: at('home', 'crew', 'x') }], ['w6', { ...session(6, 'near'), cwd: at('elsewhere') }]]), own = GS.create({ memory: true }), woken = [], lines = [], took = (l) => lines.push(String(l));
    let eng = null; const tg = new T.TaskGroupManager({ dataDir: at('data'), homeDir: home, grants: own, mirrorFs: () => slow, onChange: () => { if (eng) eng.membershipChanged(); } }); tg._syncTaskMd = () => { };
    const people = ROS.sessionRoster({ sessions: () => live, tasks: () => tg, addressableId, statusKey: hub.sessionStatusKey }), far = () => people.build().find((x) => x.cid === 'conv-far') || {}, t0 = Date.now(), day = Math.floor(t0 / 864e5) * 864e5 + 6e4, now = () => day + (Date.now() - t0);
    people.build(); await tg._mfacts.settled(); if (mount) DOOR.register({ pathBlocked: (p) => (p === notes || p.startsWith(notes + path.sep) ? notes : false) }); else slow.held = [];   // where each works is read; then the crew is made
    const CREW = tg.create({ title: 'Crew', ctx: [{ path: notes, tags: ['notes'] }, { path: 'crew', tags: ['discover'] }] }).id, registry = createChannelRegistry(); if (shelved) tg.update(CREW, { archived: true }); registry.register(FAKE.makeFakeAdapter({ kind: FEED, receive: 'poll', sendAs: ['user'], now }));
    eng = ENG.create({ dataDir: at('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, grants: own, broadcast() { }, userTodos: new UserTodoManager({ dataDir: at('todos'), now }), now, log: { log: took, warn: took, error: took }, liveSessions: people.build,
      deliver: { deliverToConversation: async (cid) => { woken.push(cid); return { ok: true, lane: 'message' }; }, stashFor: () => ({ stored: true }) }, lineageOf: (ids) => tg.grantGroupsOf(ids).inherited });
    try {
      const all = { kind: 'everyone' }, counts = () => ['conv-far', 'conv-near'].map((c) => woken.filter((x) => x === c).length).join(), save = () => eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: all, authority: 'draft' }], watchers: [{ principal: all, delivery: 'wake', notify: 'wake' }], watchExcept: [g(CREW)] });
      await eng.pass(FEED, { force: true });
      const set = await save();
      const last = eng.store.readTail(FEED, ROOM, { limit: 1 }).slice(-1), rec = eng.adapterRecords().adapters.find((r) => r.id === FEED), of = { sessionKey: 'claude:conv-far', cwd: live.get('w5').cwd }, unread = shelved ? !tg.groupsForSession(of).unread && tg.memberIds(of).includes(GM.markReading(CREW)) : !!tg.groupsForSession(of).unread;
      if (!set.ok || last.length !== 1 || !(mount || slow.held.length) || !unread) throw new Error(`NOT FORMED: one room wakes everyone but the crew, whose folder is being read: ${JSON.stringify([set, last.length, slow.held, unread]).slice(0, 400)}`);
      if (tidy) {
        const ix = eng.store.index, waits = () => ((ix.peek(`${FEED}/${ROOM}`) || {}).pending || []).filter((p) => p && p.for === 'everyone:*>conv-far').length;
        await ix.update(() => { ix.entry(FEED, ROOM).pending = [{ record: last[0], why: [], at: now(), road: 'wake', for: 'everyone:*>conv-far' }]; }); if (waits() !== 1) throw new Error('NOT FORMED: a hit of the conversation waits in the room');
        const again = await save(); if (!again.ok) throw new Error(`NOT FORMED: the watch is saved again (${again.code})`); return { waits: waits() };
      }
      await eng.onFresh(rec, ROOM, last, { origin: 'test' }); await eng.settleWakes();
      const then = counts(), marked = far().groupsReading === true, kept = lines.filter((l) => /a wake judged on «still reading» for conv-far — KEPT/.test(l)).length;
      let silent = null; if (mount) { DOOR.register(null); Date.now = () => clock() + 31e3; for (let i = 0; i < 9; i++) await new Promise((r) => setImmediate(r)); await eng.settleWakes(); silent = counts(); await eng.heldPass(); }
      for (const go of (slow.held || []).splice(0)) go(); slow.held = null;
      for (let k = 0; k < 12; k++) { if (!mount) people.build(); await tg._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); await eng.settleWakes(); }
      const alone = counts(); if (mount) for (let k = 0; k < 50 && far().groupsReading; k++) { await tg._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); await eng.settleWakes(); }
      const after = counts(); if (far().groupsUnread || far().groupsReading || (far().groups || []).includes(shelved ? GM.markOut(CREW) : CREW) !== member) throw new Error(`NOT FORMED: the crew's folder is read, and the conversation is ${member ? '' : 'not '}of it (${JSON.stringify(far())})`);
      await eng.heldPass(); await eng.settleWakes();
      return { marked, then, kept, silent, alone, after, twice: counts() };
    } finally { if (mount) { DOOR.register(null); Date.now = clock; } await eng.stop(); }
  };
  const outside = await wakes(false), member = await wakes(true);
  ok(outside.marked && outside.then === '0,1' && outside.kept === 1, '⑧ «all agents but the crew», a message while the crew\'s folder is being read: the conversation that may be of it is not woken, its wake is kept and that is said once; everybody else is woken', outside);
  ok(outside.after === '1,1' && outside.twice === '1,1', '⑧ …the folder read, and the conversation is not of it: the wake reaches it by itself, once', outside);
  ok(member.then === '0,1' && member.after === '0,1' && member.twice === '0,1', '⑧ …the folder read, and it is a member: it is never woken', member);
  const BLIND = await wakes(true, { T: M8.load('src/task-groups.js', anchored(text('src/task-groups.js'), '...this.livingMarks(args, gs), ...this.archivedMarks(args)', '...this.archivedMarks(args)', 'the living answer alone'), 'living-answer-alone') });
  ok(BLIND.then === '1,1' && !BLIND.marked, '⑧ RED (the living answer alone, as it was): a member that is left out is woken, and billed, before the folder is read', BLIND);
  const FORGETS = M8.load(ENGINE, anchored(text(ENGINE), '    holdUnreadWake(rec, convId, en, eff, unreadAudience(en), fresh0, owedFor);\n', '', 'a wake held back is not kept'), 'not-kept'), LOST = await wakes(false, { ENG: FORGETS });
  ok(LOST.then === '0,1' && LOST.after === '0,1', '⑧ RED (nothing kept): the conversation of another folder never hears of the message', LOST);
  // the crew ARCHIVED: it gives nothing and still leaves out, so the same wake waits for the same read
  const outShelved = await wakes(false, { shelved: true }), inShelved = await wakes(true, { shelved: true }), SILENT = await wakes(false, { shelved: true, ROS: M8.load('src/server/roster-pass.js', anchored(text('src/server/roster-pass.js'), '...(stillReading(groups) ? { groupsReading: true } : {})', '', 'the roster is silent'), 'roster-silent') });
  ok(outShelved.marked && outShelved.then === '0,1' && outShelved.kept === 1 && outShelved.after === '1,1' && outShelved.twice === '1,1', '⑧ …the crew archived: the wake is kept as well, and reaches the conversation that is not of it by itself, once', outShelved);
  ok(inShelved.then === '0,1' && inShelved.after === '0,1' && inShelved.twice === '0,1', '⑧ …and one that is of the archived crew is never woken', inShelved);
  ok(SILENT.then === '0,1' && SILENT.kept === 0 && SILENT.after === '0,1', '⑧ RED (the roster does not say that a group is still being read): the wake is lost', SILENT);
  // …behind a mount that does not answer: no read ends, so no signal comes when it answers again; the look at what is kept asks anew, and its wake goes out
  const back = await wakes(false, { shelved: true, mount: true }), NEVER = await wakes(false, { shelved: true, mount: true, ENG: FORGETS });
  ok(back.marked && back.then === '0,1' && back.kept === 1 && back.silent === '0,1' && back.alone === '1,1' && back.after === '1,1' && back.twice === '1,1', '⑧ …the crew\'s notes on a mount that does not answer: the wake is kept; the mount answers, and the next look at what is kept brings it, once', back);
  ok(NEVER.then === '0,1' && NEVER.after === '0,1', '⑧ RED (nothing kept): the mount answers, and the conversation never hears of the message', NEVER);
  const rests = await wakes(false, { shelved: true, tidy: true }), WIPES = await wakes(false, { shelved: true, tidy: true, ENG: M8.load(ENGINE, anchored(engineSource(REPO), '!live.has(pk) && !look.keeps(pk)', '!live.has(pk)', 'who waits'), 'tidied') });
  ok(rests.waits === 1 && WIPES.waits === 0, '⑧ a hit that waits for the conversation, and the watch saved again meanwhile: it waits on; RED (who waits for a read is not asked): tidied away as nobody\'s', { rests, WIPES });

});

// ── ⑨ ────────────────────────────────────────────────────────────────────────
await section('⑨', async () => {
  const AK = src('automation-keys.js'), WIRED = src('server/mounts-plugins-wiring.js').endedGroupsOf, SESSIONS = src('routes/sessions.js'), M9 = mutantCopies('stopped-doors', REPO), cid = 'conv-gone', at = (...p) => { const d = path.join(ROOT, 'home', ...p); fs.mkdirSync(d, { recursive: true }); return d; };
  const OPS = 'src/server/conversation-ops.js', WAKE = 'src/server/delivery-wake.js', ROUTE = 'src/agent-routes.js', ENDS = 'src/server/end-proposals.js', HUB = 'src/server/mounts-plugins-wiring.js';
  const ENDED = cut(WIRING, 'function endedKeyOf(target, record = null, { asks = true } = {}) {', '\n}\n', 'what the hub knows of an ended conversation'), KEYED = cut(WIRING, 'keyOf: (cid) => endedKeyOf(', ' })', 'the key of a parked wake'), OWNER = cut(WIRING, 'ownerFactsOf: ({ now, record = null }) =>', ' : null; }', 'what a job\'s wake is judged by');
  const LIVE = cut(WIRING, 'const liveFactsOf = (cid, sid = null) => {', '\n};\n', 'the groups of one that runs'), LISTED = cut(WIRING, 'async function ownerListed({ now }) {', '\n}\n', 'the list as new as an end');
  const ROW = 'endedGroups: (cid, owner) => endedGroupsOf(getTasks && getTasks(), cid, owner)'; if (WIRING.split(ROW).length !== 3) throw new Error('NOT FORMED: the hub hands the list and the proposals one reader of an ended conversation');
  let endedOn = null, endedAs = 'claude', endedAt = null, shutAt = null;   // the machine its kept record names (null: this hub, or none is kept), the harness it is kept under, and when it ended
  let atAsk = null;   // what a read of its kept record brings into memory
  const readers = ({ of = WIRED, owner = OWNER, live = LIVE, listed = LISTED, back = true, ended = ENDED, keyed = KEYED } = {}) => new Function('persistenceRouter', 'getTasks', 'endedGroupsOf', 'activeSessions', 'automationGroupsRead', 'keptOwnerRow', 'ownerKeysOf', 'keptPlaceIn', 'remoteSettled', 'resumeFactsOf', 'require', 'CALLED', `${ended}\n${live}\n${listed}\nreturn { deadOf: endedKeyOf, ${keyed}, ${ROW}, ownerListed, ${owner} };`)(null, () => tasks, of, activeSessions, hub.automationGroupsRead, src('server/mounts-plugins-wiring.js').keptOwnerRow, src('server/mounts-plugins-wiring.js').ownerKeysOf, src('server/mounts-plugins-wiring.js').keptPlaceIn, back, async (k) => (atAsk && atAsk(), endedOn !== null && k === `${endedAs}:${cid}` ? { kept: true, hostId: endedOn, stoppedAt: endedAt } : { kept: false, hostId: null, stoppedAt: null }), createRequire(path.join(REPO, HUB)), src('server/called.js'));
  archive([]); disk.held = null;
  const UP = tasks.create({ title: 'Harbour crews' }).id, YARD = tasks.create({ title: 'Yard crew', parents: [UP], ctx: [{ path: 'yard', tags: ['discover'] }] }).id, LANE = tasks.create({ title: 'Lane crew' }).id, worked = at('yard', 'x');
  /** the list of conversations: it names this one with the folder it worked in, it does not name it, or it was not read yet */
  const listed = (cwd) => SESSIONS._noteSweepFacts([[`claude:${cid}`, cwd, null, 'claude', cid, cid]]), notListed = () => SESSIONS._noteSweepFacts([]), notRead = () => SESSIONS._noteSweepFacts(null);
  const JOBS = new Map([['told', { id: 'told', owner: { conversation: { id: cid }, cwd: worked, hostId: null } }], ['old', { id: 'old', owner: { conversation: { id: cid } } }]]);   // «told»: made since a job records its folder
  jobsEngine = { ready: true, jobByToken: (t) => JOBS.get(String(t).slice(4)) || null };
  put('channel-reach', `account:${FEED}`, { to: [{ ...everyone, authority: 'draft' }] });
  const draft = await channels.propose({ kind: 'agent', id: cid, name: null, groups: [], inheritedGroups: [], msgLevelFor: () => 'none' }, FEED, ROOM, { text: 'a draft of a conversation that stopped', why: 'x' });
  if (!draft.ok || !draft.proposal) throw new Error(`NOT FORMED: a draft that waits: ${JSON.stringify(draft).slice(0, 300)}`);
  const UNREAD = '? groups_unreadable', KEY = ['conversations.archive', 'conversations.resume', 'jobs.wakeGrant'], LIST = 'conversations.list', PROPOSE = 'conversations.propose', JOB = 'its own job at a channel', asker = conv(PEOPLE.asker);
  const listFacts = { list: async () => ({ at: 1, machine: {}, desktops: [], browsers: [], pass: {}, conversations: [{ key: `claude:${cid}`, id: null, name: 'Gone', backend: 'claude', state: 'ended', ended: endedAt ? { at: shutAt || endedAt, by: 'restart' } : null, cwd: record, host: rowOn }] }) };
  let record = null, rowOn = null, inList;   // the folder its kept record names (none: no record was kept); what the list answers when a resume asks it for its row (none: as an unwired hub)
  /** the six roads under one row → { road: [who is let in, what is said] }. The list of archived conversations is not read: a key that reached it stops there, by that name */
  const asked = async (shape, { job = 'told', r = readers(), ops = src('server/conversation-ops.js'), wake = src('server/delivery-wake.js'), props = src('server/end-proposals.js'), table = routes, paper = draft.proposal.id, keptOf = async () => ({ cwd: record, hostId: endedOn, stoppedAt: endedAt, ...(inList ? { kept: record !== null } : {}) }) } = {}) => {
    put('channel-reach', `account:${FEED}`, withField(shape, { authority: 'draft' }));
    const rows = [{ door: 'automation-key-reach', resource: 'ag-1', to: shape.to, except: shape.except }], got = {};
    const ctx = { caller: { conversationId: asker, sessionKey: `claude:${asker}`, name: 'Manager' }, keyId: 'ak-0001', scopes: [], reach: (target) => AK.reachVerdict({ keyId: 'ak-0001', caller: asker, target, reach: 'instance', reachRows: rows, nameOf }) };
    const verbs = { ...ops.automationVerbs({ activeSessions: new Map(), ...hub.reach, deadOf: r.deadOf, endedGroups: r.endedGroups, listFacts, resumeFactsOf: keptOf, ...(inList ? { listedRow: async () => inList } : {}), archive: () => ({ ok: true }), isArchived: () => null }), ...wake.automationVerbs({ jobs: () => ({ ready: true, jobs: JOBS, changeWakeGrants: async () => ({ ok: true, rows: [{ ok: true, changed: true }] }) }), ownerFactsOf: r.ownerFactsOf, ownerListed: r.ownerListed }) };
    for (const verb of KEY) { const v = await verbs[verb](verb === 'jobs.wakeGrant' ? { job, grant: true } : { target: cid }, ctx); got[verb] = [v.code === 'store_unread' ? IN : said(v), String(v.why || '')]; }
    const L = await verbs[LIST]({}, ctx); if (!L.ok || L.conversations.length + L.beyondReach !== 1) throw new Error(`NOT FORMED: the list holds the one conversation: ${JSON.stringify(L).slice(0, 300)}`);
    got[LIST] = [L.conversations.length ? IN : L.groupsUnreadable ? UNREAD : HIDES, String(L.beyondWhy || '')];
    const p = await props.create({ userTodos: {}, listFacts, endedGroups: r.endedGroups, lineageOf: hub.reach.lineageOf }).propose({ targets: [cid], why: 'it is done' }, ctx);
    got[PROPOSE] = [p.code === 'nothing_to_end' ? IN : p.code === 'not_visible' ? HIDES : said(p), String(p.why || '')];
    const v = await send('POST /api/agent/channels/proposals/:id/resend', `jbt_${job}`, { params: { id: paper }, body: {}, table }), code = String((v.body || {}).code);
    got[JOB] = [/^rest-/.test(code) ? IN : code === 'not-found' ? HIDES : `? ${v.status} ${code}`, String((v.body || {}).error || '')];
    return got;
  };
  const words = (r) => Object.values(r).map(([w]) => w).join(' | '), all = (k, shown = k, job = shown) => [k, k, k, shown, shown, job].join(' | '), giveTo = (id) => ({ to: [g(id)], except: [] });
  const settle = async () => { for (let k = 0; k < 4; k++) { readers().deadOf(cid); await tasks._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); } };

  listed(worked); await settle();
  const known = readers().deadOf(cid); if (known.groupsUnreadable || !known.groups.includes(YARD) || !known.inherited.includes(UP)) throw new Error(`NOT FORMED: the stopped conversation is of the group by its folder (${JSON.stringify(known)})`);
  const own = await asked(row(YARD, 'yard')), above = await asked(row(UP, 'harbour')), beside = await asked(row(LANE, 'lane'));
  ok(words(own) === all(OUT, HIDES) && words(above) === all(OUT, HIDES), '⑨ a stopped conversation that is of a group by its folder: «everyone but the group», and «everyone but the group above», leave it out of a key\'s archive, resume, wake, list and proposal, and its own job out of a channel', { own, above });
  ok(words(beside) === all(IN), '⑨ …«everyone but another group»: each of the six goes on', beside);
  const given = await asked(giveTo(YARD)), wide = await asked(giveTo(UP));
  ok(words(given) === all(IN) && words(wide) === all(IN), '⑨ …given to the group, or to the group above: each of the six goes on', { given, wide });
  const hubWith = (was, now, why, tag) => M9.load(HUB, anchored(WIRING, was, now, why), tag).endedGroupsOf;
  const BY_KEY = readers({ of: hubWith('const ids = tasks ? stoppedOwnerTasks(tasks, cid, owner) : [];', 'const ids = tasks ? tasks.memberIds({ sessionKey: `claude:${cid}` }) : [];', 'its groups by its id alone', 'by-key') });
  const NAMELESS = routesOf(M9.load(ROUTE, anchored(text(ROUTE), "id: who.now, name: null, ...stoppedCallerGroups(who) }", "id: who.now, name: null, groups: who.myGroups || [], inheritedGroups: [] }", 'a job of a stopped conversation is in no group'), 'in-no-group'));
  const missed = await asked(row(YARD, 'yard'), { r: BY_KEY, table: NAMELESS });
  ok(words(missed) === all(IN), '⑨ RED (its groups by its id alone, and a job of a stopped conversation in none): the row lets its member in at all six', missed);
  const ROWED = await asked(row(YARD, 'yard'), { ops: M9.load(OPS, anchored(text(OPS), "r.state === 'ended' && cid ? reach(endedTarget(cid, r)) : reach(targetOf(", 'reach(targetOf(', 'a row of the list names no groups'), 'rowed'), props: M9.load(ENDS, anchored(text(ENDS), "r.state === 'ended' && cid ? reach({ conversationId: cid, webuiId: null, ...endedFacts(cid, r), ...require('./groups-hold.js').fact() }) : reach({", 'reach({', 'a row of the list names no groups'), 'rowed') });
  ok(words(ROWED) === [OUT, OUT, OUT, IN, IN, HIDES].join(' | '), '⑨ RED (an ended row judged by the list, which names no groups for it, as it was): the member is listed and proposed', ROWED);

  // the group ARCHIVED: it still leaves its ended conversation out, the group above does too, and what it was given it gives no more
  tasks.update(YARD, { archived: true });
  const LIVING = readers({ of: hubWith('const ids = tasks ? stoppedOwnerTasks(tasks, cid, owner) : [];', "const ids = tasks ? require('../grant-model.js').livingOf(stoppedOwnerTasks(tasks, cid, owner)) : [];", 'its living groups alone', 'living-alone') });
  const shut = await asked(row(YARD, 'yard')), shutAbove = await asked(row(UP, 'harbour')), shutGiven = await asked(giveTo(YARD)), FREED = await asked(row(YARD, 'yard'), { r: LIVING });
  ok(words(shut) === all(OUT, HIDES) && words(shutAbove) === all(OUT, HIDES) && words(shutGiven) === all(NO, HIDES), '⑨ …the group archived: it is left out as before, by the group above too, and a row given to the group lets it in no more', { shut, shutAbove, shutGiven });
  ok([...KEY, LIST, PROPOSE].every((k) => FREED[k][0] === IN) && FREED[JOB][0] === HIDES, '⑨ RED (its living groups alone, at the reader of the five roads of a key): the archive hands the ended conversation to a key that leaves its group out', FREED);
  tasks.update(YARD, { archived: false });

  notListed();
  const gone = await asked(row(YARD, 'yard')), goneBeside = await asked(row(LANE, 'lane'));
  ok(words(gone) === [UNREAD, UNREAD, OUT, UNREAD, UNREAD, HIDES].join(' | ') && words(goneBeside) === [UNREAD, UNREAD, IN, UNREAD, UNREAD, IN].join(' | '), '⑨ the list does not name it any more: its job is judged by the folder the job recorded; a key\'s archive, resume, list and proposal by nothing, and they are refused', { gone, goneBeside });
  const FORGETS = await asked(giveTo(YARD), { r: readers({ owner: anchored(OWNER, 'endedKeyOf(now, record)', 'endedKeyOf(now)', 'what the job recorded is not handed on') }) }), keeps = await asked(giveTo(YARD));
  ok(keeps['jobs.wakeGrant'][0] === IN && FORGETS['jobs.wakeGrant'][0] === UNREAD, '⑨ …RED (what the job recorded is not handed on): a wake given to its own group is refused', { keeps: keeps['jobs.wakeGrant'], FORGETS: FORGETS['jobs.wakeGrant'] });
  record = worked; const ASKS_RECORD = 'if (!far && !(k && k.cwd && d.folderUnknown === true)) return d;';
  const byRecord = await asked(row(YARD, 'yard')), recordBeside = await asked(row(LANE, 'lane')), UNASKED = { ops: M9.load(OPS, anchored(anchored(text(OPS), ASKS_RECORD, 'return d;', 'its kept record is not asked'), 'endedGroups(cid, { cwd: r.cwd || null, hostId: r.host || null, endedAt: (r.ended && r.ended.at) || null })', 'endedGroups(cid)', 'the row\'s folder is not handed on'), 'unasked'), props: M9.load(ENDS, anchored(text(ENDS), 'endedGroups(cid, { cwd: r.cwd || null, hostId: r.host || null, endedAt: (r.ended && r.ended.at) || null })', 'endedGroups(cid)', 'the row\'s folder is not handed on'), 'unasked') };
  const NO_RECORD = await asked(row(LANE, 'lane'), UNASKED); record = null;
  ok(words(byRecord) === all(OUT, HIDES) && words(recordBeside) === all(IN), '⑨ …but its kept record names the folder: each of the six is judged by it', { byRecord, recordBeside });
  ok(words(NO_RECORD) === [UNREAD, UNREAD, IN, UNREAD, UNREAD, IN].join(' | '), '⑨ RED (its kept record is not asked, as it was): archive, resume, list and proposal are refused for a folder that is known', NO_RECORD);
  // …and the MACHINE of an ended row goes with its folder, at the list and at a proposal (主开发 r16888): a folder of the same name on another machine is of that machine's group
  const THERE = tasks.create({ title: 'There crew', ctx: [{ path: `m-2::${worked}`, tags: ['discover'] }] }).id, NO_HOST = 'endedGroups(cid, { cwd: r.cwd || null, hostId: null, endedAt: (r.ended && r.ended.at) || null })', N9 = 'endedGroups(cid, { cwd: r.cwd || null, hostId: r.host || null, endedAt: (r.ended && r.ended.at) || null })', ROW_AT = N9, drops = (f) => M9.load(f, anchored(text(f), ROW_AT, NO_HOST, 'the machine of the row is not handed on'), 'no-host-of-the-row');
  const both2 = async (o) => { record = worked; rowOn = 'm-2'; try { const hub = await asked(row(YARD, 'yard'), o), there = await asked(row(THERE, 'there'), o); return { [LIST]: `${hub[LIST][0]} · ${there[LIST][0]}`, [PROPOSE]: `${hub[PROPOSE][0]} · ${there[PROPOSE][0]}` }; } finally { record = null; rowOn = null; } };
  const rowed = await both2(), ONE = { list: await both2({ ops: drops(OPS) }), propose: await both2({ props: drops(ENDS) }) }, right = `${IN} · ${HIDES}`, wrong = `${HIDES} · ${IN}`; tasks.update(THERE, { archived: true });
  ok(rowed[LIST] === right && rowed[PROPOSE] === right, '⑨ …an ended row of another machine: a key\'s list and a proposal leave it out by the group of that folder there, and not by the group of a folder of the same name here', rowed);
  ok(ONE.list[LIST] === wrong && ONE.list[PROPOSE] === right && ONE.propose[LIST] === right && ONE.propose[PROPOSE] === wrong, '⑨ RED (the row\'s machine not handed on, at the one and at the other): the member of that group is listed, and proposed', ONE);
  // …nor does its record, and a resume asks the list for its row before it is refused (row B-96a4 joined with the release train, 主开发 r16827): a hub no page polls reads its list anew at no other place
  const resumes = async (list, o) => { inList = list; try { return [(await asked(row(YARD, 'yard'), o))[KEY[1]], (await asked(row(LANE, 'lane'), o))[KEY[1]]]; } finally { inList = undefined; } }, its = (r) => r.map(([w]) => w).join(' | ');
  const FRESH = { answered: true, row: { cwd: worked, hostId: null } }, NONE = { answered: true, row: null }, LATE_LIST = { answered: false, row: null }, AT_LIST = "if (v && !v.ok && v.code === 'groups_unreadable' && d.folderUnknown === true) {";
  const found = await resumes(FRESH), nobody = await resumes(NONE), silent = await resumes(LATE_LIST), UNLISTED = { ops: M9.load(OPS, anchored(text(OPS), AT_LIST, 'if (false) {', 'the list is not asked before the refusal'), 'unlisted') }, HUSHED = { ops: M9.load(OPS, anchored(text(OPS), 'if (!l || l.answered !== true) d = { ...d, folderUnknown: false };', 'if (!l) d = { ...d };', 'a list that did not answer is taken for one that names nobody'), 'hushed') };
  ok(its(found) === [OUT, IN].join(' | '), '⑨ …a fresh read of the list names its folder: a key\'s resume is judged by it, left out by its group and let in beside another', found);
  ok(its(nobody) === '? not_found | ? not_found', '⑨ …no record and no row: there is no such conversation, and the key hears that', nobody);
  ok(its(silent) === [UNREAD, UNREAD].join(' | ') && silent.every(([, why]) => /try again in a moment/.test(why) && !/is not known here/.test(why)), '⑨ …the list did not answer in time: refused, and the key hears «try again in a moment»', silent);
  const refused = [await resumes(FRESH, UNLISTED), await resumes(NONE, UNLISTED)], hushed = await resumes(LATE_LIST, HUSHED);
  ok(refused.every((r) => its(r) === [UNREAD, UNREAD].join(' | ')), '⑨ RED (the list is not asked before the refusal): the one no row leaves out is refused too, and an id nobody has is one whose folder is not known', refused);
  ok(its(hushed) === '? not_found | ? not_found', '⑨ RED (a list that did not answer is taken for one that names nobody): the key hears that there is no such conversation', hushed);
  const lost = await asked(row(YARD, 'yard'), { job: 'old' }), says = (r, re, not) => [...KEY, PROPOSE].every((k) => re.test(r[k][1]) && !not.test(r[k][1])), NOWHERE = /the folder the conversation worked in is not known here/, AGAIN = /try again in a moment/, NEITHER = all(UNREAD, UNREAD, HIDES);
  ok(words(lost) === NEITHER && says(lost, NOWHERE, AGAIN) && NOWHERE.test(lost[LIST][1]) && !/until they can be/.test(lost[LIST][1]), '⑨ a folder that is known nowhere: none of the six, and a key hears that the folder is not known, never «try again in a moment»', lost);
  // …what holds that ask (主开发 r16859). `alone` = the resume alone, wired up to the mode it would come back in (`MODE`: it was let in, and stops there by that name): how often the list was asked, `kept` = whether a record of it is kept, which names no folder
  const MODE = "not_ready: this key's limits cannot be judged here", alone = async (list, shape, { kept = false, ops = src('server/conversation-ops.js'), deadOf = readers().deadOf } = {}) => {
    const rows = [{ door: 'automation-key-reach', resource: 'ag-1', to: shape.to, except: shape.except }]; let asks = 0;
    const verb = ops.automationVerbs({ activeSessions: new Map(), ...hub.reach, deadOf, endedGroups: readers().endedGroups, listFacts, resumeFactsOf: async () => ({ cwd: null, hostId: null, kept, goal: 'none', queue: 0, timerMark: null, mode: 'chat' }), listedRow: async () => { asks++; return list; }, isArchived: () => false, resumeRowOf: () => ({ resumeContinues: 'nothing', headless: true }), resumeLine: {} })[KEY[1]];
    const v = await verb({ target: cid }, { caller: { conversationId: asker, sessionKey: `claude:${asker}`, name: 'Manager' }, keyId: 'ak-0001', scopes: [], reach: (target) => AK.reachVerdict({ keyId: 'ak-0001', caller: asker, target, reach: 'instance', reachRows: rows, nameOf }) }).catch((e) => ({ code: 'threw', why: e.message }));
    return { said: `${v.code}: ${v.why}`, asks };
  };
  const OPEN = { to: [everyone], except: [] }, is = (x, re) => re.test(x.said), once = { beside: await alone(FRESH, row(LANE, 'lane')), member: await alone(FRESH, row(YARD, 'yard')), open: await alone(FRESH, OPEN) };
  const TWICE = await alone(FRESH, row(LANE, 'lane'), { ops: M9.load(OPS, anchored(text(OPS), 'const askList = async () => inList || (inList = ', 'const askList = async () => (inList = ', 'each place asks the list for itself'), 'asked-twice') });
  ok(once.beside.said === MODE && once.open.said === MODE && is(once.member, /^excepted: /) && Object.values(once).every((x) => x.asks === 1), '⑨ the list is asked for its row once: by a key that is let in, though the mode it comes back in needs the row too; by one that is refused; and by one no group decides for', once);
  ok(TWICE.said === MODE && TWICE.asks === 3, '⑨ RED (each place asks the list for itself): three times, and each ask may be a sweep', TWICE);
  const bare = await alone(NONE, row(LANE, 'lane'), { kept: true }), BARE = await alone(NONE, row(LANE, 'lane'), { kept: true, ops: M9.load(OPS, anchored(text(OPS), "else if (k && k.kept === false) return { ok: false, code: 'not_found'", "else return { ok: false, code: 'not_found'", 'no row is enough'), 'no-row-is-enough') });
  ok(is(bare, /^groups_unreadable: /) && is(bare, NOWHERE) && is(BARE, /^not_found: /), '⑨ a kept record that names no folder, and no row: refused, its folder is not known; RED (no row is enough): the key hears that there is no such conversation, and there is one', { bare, BARE });
  const theirs = { group: await alone(FRESH, giveTo(YARD)), above: await alone(FRESH, giveTo(UP)), other: await alone(FRESH, giveTo(LANE)) }, UNGIVEN = await alone(FRESH, giveTo(YARD), { ops: M9.load(OPS, anchored(text(OPS), AT_LIST, 'if (false) {', 'the list is not asked before the refusal'), 'ungiven') });
  ok(theirs.group.said === MODE && theirs.above.said === MODE && is(theirs.other, /^not_granted: /) && is(UNGIVEN, /^groups_unreadable: /), '⑨ a key given to one group: the row names a folder of that group, and it is let in, by the group above too; given to another group, it is not; RED (the list is not asked before the refusal): refused by the conversation\'s own group', { theirs, UNGIVEN });
  const AWAY = { answered: true, row: { cwd: worked, host: 'm-2' } }, far = { out: await alone(AWAY, row(YARD, 'yard')), given: await alone(AWAY, giveTo(YARD)) }, HERE = { ops: M9.load(OPS, anchored(text(OPS), 'hostId: l.row.hostId || l.row.host || null }) || d; }', 'hostId: null }) || d; }', 'the row\'s machine is not handed on'), 'no-machine') }, NEAR = { out: await alone(AWAY, row(YARD, 'yard'), HERE), given: await alone(AWAY, giveTo(YARD), HERE) };
  ok(far.out.said === MODE && is(far.given, /^not_granted: /) && is(NEAR.out, /^excepted: /) && NEAR.given.said === MODE, '⑨ the row is of another machine: a folder of the same name there is not the group\'s, so its key does not reach it and its leave-out does not stop it; RED (the machine is not handed on): both the other way round', { far, NEAR });
  const breaks = (target, owner) => { if (owner) throw new Error('the store broke off'); return readers().deadOf(target); }, broke = await alone(FRESH, row(LANE, 'lane'), { deadOf: breaks }), LOOSE = await alone(FRESH, row(LANE, 'lane'), { deadOf: breaks, ops: M9.load(OPS, anchored(anchored(text(OPS), 'else if (l.row) { try { d = deadOf(', 'else if (l.row) { d = deadOf(', 'the second look stands outside a try'), ' || d; } catch { d = { ...d, folderUnknown: false }; } }', ' || d; }', 'the second look stands outside a try'), 'no-try') });
  ok(is(broke, /^groups_unreadable: /) && is(broke, AGAIN) && !is(broke, NOWHERE) && LOOSE.said === 'threw: the store broke off', '⑨ the store throws as it is judged by the folder found: the first reading stands, refused, and the key hears «try again in a moment»; RED (outside a try): it throws, and the key would hear the store\'s own words', { broke, LOOSE });
  const SURE = { ops: M9.load(OPS, anchored(text(OPS), 'const unknownOf = (d) => (d && d.groupsUnreadable === true ?', 'const unknownOf = (d) => (false ?', 'what is not known is not said'), 'sure'), wake: M9.load(WAKE, anchored(text(WAKE), '...(inherited === null || unread ? { groupsUnreadable: true } : {})', '...(inherited === null ? { groupsUnreadable: true } : {})', 'what is not known is not said'), 'sure'),
    props: M9.load(ENDS, anchored(text(ENDS), '...(d.groupsUnreadable || !d.inherited ? { groupsUnreadable: true } : {})', '...{}', 'what is not known is not said'), 'sure'),
    table: routesOf(M9.load(ROUTE, anchored(text(ROUTE), 'inheritedGroups: f.inherited, ...(f.groupsUnreadable ? { groupsUnreadable: true } : {}) };', 'inheritedGroups: f.inherited };', 'what is not known is not said'), 'sure')) };
  const sure = await asked(row(YARD, 'yard'), { job: 'old', ...SURE });
  ok(words(sure) === all(IN), '⑨ RED (what is not known is not said): a member whose folder nobody knows is let in at all six', sure);
  notRead();
  const early = await asked(row(YARD, 'yard'), { job: 'old' }), told = await asked(row(LANE, 'lane')), NOT_YET = /could not be read just now/;
  ok(words(early) === NEITHER && says(early, AGAIN, NOWHERE) && NOT_YET.test(early[LIST][1]) && /until they can be/.test(early[LIST][1]) && words(told) === NEITHER, '⑨ the list of conversations not read yet: none of the six, and a key hears «try again in a moment»; the folder a job recorded is not taken as where the conversation is now', { early, told });
  const TAKEN = await asked(row(LANE, 'lane'), { r: readers({ of: hubWith('!!(ids.partial || ids.unread || ids.keptUnread)', '!!(ids.partial || ids.unread)', 'a list not read is not said', 'taken') }) });
  ok(TAKEN['jobs.wakeGrant'][0] === IN, '⑨ RED (a list not read is not said): the job\'s own record is taken as sure', TAKEN['jobs.wakeGrant']);
  const warm = SESSIONS.keptWarm; SESSIONS.keptWarm = () => 'paused';
  try {
    const PAUSED = /discovery is paused because a storage mount does not answer/, paused = await asked(row(YARD, 'yard'), { job: 'old' });
    ok(words(paused) === NEITHER && says(paused, PAUSED, AGAIN) && says(paused, /asking again will not help until that storage answers/, NOWHERE) && PAUSED.test(paused[LIST][1]), '⑨ …and not read because a storage mount does not answer: none of the six, and a key hears that, and that asking again will not help until it does', paused);
    const HASTY = await asked(row(YARD, 'yard'), { job: 'old', r: readers({ of: hubWith("folderUnknown = ids.keptPaused ? 'paused' : ", 'folderUnknown = ', 'the pause is not handed on', 'hasty') }) });
    ok(words(HASTY) === NEITHER && says(HASTY, AGAIN, PAUSED), '⑨ RED (the pause not handed on): a key hears «try again in a moment» while nothing will read the list', HASTY);
  } finally { SESSIONS.keptWarm = warm; }

  disk.held = []; const late = at('late', 'x'), LATE = tasks.create({ title: 'Late crew', parents: [UP], ctx: [{ path: 'late', tags: ['discover'] }] }).id; listed(late); readers().deadOf(cid); await tasks._mfacts.wait([['realpath', late]], 60e3);
  const first = readers().deadOf(cid); if (!first.groups.includes(GM.markReading(LATE))) throw new Error(`NOT FORMED: the folder of its group is still being read (${JSON.stringify(first)})`);
  const slow = await asked(row(LATE, 'late')), slowAbove = await asked(row(UP, 'harbour')), READING = /still being read/;
  ok(words(slow) === NEITHER && words(slowAbove) === NEITHER && says(slow, READING, NOWHERE) && says(slowAbove, READING, NOWHERE) && READING.test(slow[LIST][1]), '⑨ the folder of its group still being read: none of the six, and a key hears that a group is still being read', { slow, slowAbove });
  for (const go of disk.held.splice(0)) go(); disk.held = null; await settle();
  const read = await asked(row(LATE, 'late')); ok(words(read) === all(OUT, HIDES), '⑨ …read: it is left out', read);

  // the record names another machine than the list's row does: a home several machines share lists every machine's conversation as this hub's, or it came back on this hub since: nobody here knows which
  const AFAR = tasks.create({ title: 'Far crew', ctx: [{ path: `m-2::${worked}`, tags: ['discover'] }] }).id, BOTH = tasks.create({ title: 'Both crew', sessions: [`claude:${cid}`] }).id; JOBS.set('far', { id: 'far', owner: { conversation: { id: cid }, cwd: worked, hostId: 'm-2' } });
  const seen = (host, cwd = worked) => SESSIONS._noteSweepFacts([[`claude:${cid}`, cwd, host, 'claude', cid, cid]]), doors = (r) => `${r['jobs.wakeGrant'][0]} · ${r[JOB][0]}`, whys = new Set();
  const faring = async () => { const got = {}; for (const [k, shape] of Object.entries({ hub: row(YARD, 'yard'), above: row(UP, 'harbour'), far: row(AFAR, 'far'), toHub: giveTo(YARD), toFar: giveTo(AFAR), beside: row(LANE, 'lane'), toBoth: giveTo(BOTH), open: OPEN })) { const r = await asked(shape, { job: 'far' }); got[k] = doors(r); if (r['jobs.wakeGrant'][0] === UNREAD) whys.add(r['jobs.wakeGrant'][1]); } return got; };
  const both = { let: `${IN} · ${IN}`, out: `${OUT} · ${HIDES}`, no: `${NO} · ${HIDES}`, not: `${UNREAD} · ${HIDES}` }, say = (r) => Object.values(r).join(' | ');
  seen('m-2'); await settle(); const agreed = await faring(); seen(null); const split = await faring(), handed = WIRED(tasks, cid, JOBS.get('far').owner);
  ok(say(agreed) === [both.let, both.let, both.out, both.no, both.let, both.let, both.let, both.let].join(' | '), '⑨ a job of a conversation on another machine, and the list names it there: judged by that machine\'s folders, never by a folder of the same name here', agreed);
  ok(say(split) === [both.not, both.not, both.not, both.not, both.not, both.not, both.let, both.let].join(' | '), '⑨ …the list names it on this hub, and the job on the other machine: its groups are not known, so neither «everyone but» a group lets it in nor what was given to the group of one of the two folders; a group that names the conversation itself still counts, and a row that names no group is judged as ever', split);
  ok(whys.size > 0 && [...whys].every((w) => /name two different machines for it/.test(w) && !AGAIN.test(w) && /; the person can still set it on the job's own card$/.test(w)) && JSON.stringify(handed) === JSON.stringify({ groups: [BOTH], inherited: [], groupsUnreadable: true, folderUnknown: 'machines' }), '⑨ …the key hears why, no «try again», and the one way on: the person, on the job\'s own card. No group is handed on with the mark of one still being read: written down in a draft, that mark would be asked again by one of the two places, and taken as sure', { whys: [...whys], handed });
  const HERE_OR_THERE = "there(row.host) !== there(at.hostId) && (far || endedPastList(at))) {", ALIKE = "groups = first.filter((id) => !stillReading([id]) && others.every((l) => l.includes(id))); unread = true;\n        const read = late ? false : Number(at.endedAt) > 0 ? listHolds(at.closedAt || at.endedAt) : true; folderUnknown = read === true ? 'machines' : read; askAnew = !late && read === false;", OWN_PLACE = '...(own.cwd ? [stoppedOwnerGroupIds(tasks, cid, own, M.ownerSince(owner))] : [])';
  const wakes2 = async (rows, job, ...how) => { const got = []; for (const shape of rows) got.push((await asked(shape, { job, ...(how.length ? { r: readers({ of: hubWith(...how) }) } : {}) }))['jobs.wakeGrant'][0]); return got.join(' | '); }, TWO = [row(YARD, 'yard'), row(AFAR, 'far')];
  const BY_RECORD = await wakes2(TWO, 'far', HERE_OR_THERE, 'false) {', 'the row of the list is not asked', 'by-record'), BY_ROW = await wakes2(TWO, 'far', ALIKE, 'groups = [...others[0]];', 'the row alone is taken', 'by-row');
  ok(BY_RECORD === [IN, OUT].join(' | ') && BY_ROW === [OUT, IN].join(' | '), '⑨ RED (one of the two taken as sure): by the machine of the record a key for «everyone but the group» of the folder here reaches its member; by the row, one for «everyone but the group» of the folder there does', { BY_RECORD, BY_ROW });
  // …and the folder the record names on that machine is a third place: a link keeps the name it was opened by, and the list the folder it leads to
  const plain = at('plain', 'x'), linked = path.join(ROOT, 'home', 'linked'), LINKED = tasks.create({ title: 'Linked crew', ctx: [{ path: `m-2::${linked}`, tags: ['discover'] }] }).id; JOBS.set('link', { id: 'link', owner: { conversation: { id: cid }, cwd: linked, hostId: 'm-2' } });
  seen(null, plain); WIRED(tasks, cid); await tasks._mfacts.wait([['realpath', plain]], 60e3); if (WIRED(tasks, cid).groups.join() !== BOTH || WIRED(tasks, cid).groupsUnreadable) throw new Error(`NOT FORMED: the folder the list names is of no group, and was read (${JSON.stringify(WIRED(tasks, cid))})`);
  const third = await wakes2([row(LINKED, 'linked'), OPEN], 'link'), UNASKED_PLACE = await wakes2([row(LINKED, 'linked'), OPEN], 'link', OWN_PLACE, '', 'the folder of the record is not asked', 'no-own-place');
  ok(third === [UNREAD, IN].join(' | ') && UNASKED_PLACE === [IN, IN].join(' | '), '⑨ the folder of the record on its own machine is of a group the other places do not name: not known either; RED (it is not asked): the group\'s member is let in where the group is left out', { third, UNASKED_PLACE });
  JOBS.delete('link'); tasks.update(BOTH, { archived: true }); seen(null); WIRED(tasks, cid, JOBS.get('far').owner); await settle();
  // …ONE THAT RUNS is asked first, by its session (主开发 r16888): on the other machine of the shared home, where its row of the list names no machine for as long as it runs
  const wake = async (shape, { job = 'far', r = readers(), mod = src('server/delivery-wake.js') } = {}) => {
    const rows = [{ door: 'automation-key-reach', resource: 'ag-1', to: shape.to, except: shape.except }], set = [], jobs = { ready: true, jobs: JOBS, changeWakeGrants: async (l) => { set.push(...l); return { ok: true, rows: [{ ok: true, changed: true }] }; } };
    const v = await mod.automationVerbs({ jobs: () => jobs, ownerFactsOf: r.ownerFactsOf, ownerListed: r.ownerListed })['jobs.wakeGrant']({ job, grant: true }, { caller: { conversationId: asker }, keyId: 'ak-0001', reach: (target) => AK.reachVerdict({ keyId: 'ak-0001', caller: asker, target, reach: 'instance', reachRows: rows, nameOf }) });
    if (said(v) === IN !== (set.length === 1)) throw new Error(`NOT FORMED: a wake that is let in is set, and no other (${JSON.stringify(v)})`); return [said(v), String(v.why || ''), Object.keys(v).join()];
  }, five = async (o) => { const got = []; for (const shape of [row(LANE, 'lane'), row(YARD, 'yard'), row(AFAR, 'far'), giveTo(AFAR), giveTo(YARD)]) got.push((await wake(shape, o))[0]); return got.join(' | '); };
  const UNLIVE = { r: readers({ owner: anchored(OWNER, 'const live = liveFactsOf(now, record && record.sessionId); if (live) return live; ', '', 'the one that runs is not looked for') }) }, SILENT = { r: readers({ live: anchored(LIVE, 'inherited: g.unreadable ? null : g.inherited, ...(g.unreadable ? { groupsUnreadable: true } : {}) }', 'inherited: g.inherited }', 'that its groups were not read is not handed on') }) };
  activeSessions.set('w-gone', { ...session(8, 'gone'), cwd: worked, host: 'm-2' }); let afar; const heldAs = tasks._unread;
  try { afar = { now: await five(), RED: await five(UNLIVE) }; tasks._unread = { at: 1, file: 'task-groups.json' }; try { afar.held = await wake(row(LANE, 'lane')); afar.HELD = (await wake(row(YARD, 'yard'), SILENT))[0]; } finally { tasks._unread = heldAs; } } finally { activeSessions.delete('w-gone'); }
  ok(afar.now === [IN, IN, OUT, IN, NO].join(' | '), '⑨ …it runs on the other machine: «everyone but another group» lets its job\'s wake in, «everyone but its group» refuses it, what was given to its group lets it in; a hub folder of the same name says nothing of it', afar);
  ok(afar.RED === Array(5).fill(UNREAD).join(' | '), '⑨ RED (its session is not looked for, as it was): refused by every row that names any group, for as long as it runs', afar.RED);
  // …one id may run twice, on two machines (a shared home): judged by the session the job was made by; a job that names none of the two, by neither, where they are not of the same groups
  JOBS.set('far-2', { id: 'far-2', owner: { ...JOBS.get('far').owner, sessionId: 'w-far' } }); const twice = {}, near2 = { ...session(8, 'gone'), cwd: worked }, FIRST = { r: readers({ live: anchored(LIVE, 'facts.every((f) => said(f) === said(facts[0]))', 'true', 'the first that is found is taken') }) }, WHICH = { r: readers({ live: anchored(LIVE, '(own ? [own] : all)', 'all', 'which of them made the job is not asked') }) };
  try {
    activeSessions.set('w-near', near2); activeSessions.set('w-far', { ...near2, host: 'm-2' });
    twice.named = await five({ job: 'far-2' }); twice.WHICH = await five({ job: 'far-2', ...WHICH }); twice.unnamed = await five(); twice.why = (await wake(row(LANE, 'lane')))[1]; twice.FIRST = await five(FIRST);
    activeSessions.set('w-near', { ...near2, host: 'm-2' }); twice.alike = await five();
    // …and while a group of one of the two is still being read, that is why: «try again in a moment». (An archived one: a living one whose folder is not read leaves the whole list unread, and says it so)
    const slow9 = at('twice9', 'x'); tasks.update(tasks.create({ title: 'Twice crew 9', ctx: [{ path: 'twice9', tags: ['discover'] }] }).id, { archived: true }); disk.held = []; const near9 = { ...near2, cwd: slow9 }, read9 = () => hub.automationGroupsRead(near9, 'w-near').ids; activeSessions.set('w-near', near9);
    read9(); await tasks._mfacts.wait([['realpath', slow9]], 60e3); if (!GM.stillReading(read9()) || hub.automationGroupsRead(near9, 'w-near').unreadable) throw new Error(`NOT FORMED: a group of the one that runs here is still being read, and its list is read (${JSON.stringify(read9())})`);
    twice.slow = await wake(row(LANE, 'lane')); twice.SLOW = await wake(row(LANE, 'lane'), { r: readers({ live: anchored(LIVE, "f.groupsUnreadable || require('../grant-model.js').stillReading(f.groups)", 'f.groupsUnreadable', 'whether a group is still being read is not asked') }) });
    for (const go of disk.held.splice(0)) go(); disk.held = null; await settle();
  } finally { activeSessions.delete('w-near'); activeSessions.delete('w-far'); }
  const NONE5 = Array(5).fill(UNREAD).join(' | '), FAR5 = [IN, IN, OUT, IN, NO].join(' | ');
  ok(twice.named === FAR5 && twice.alike === FAR5 && twice.unnamed === NONE5 && /name two different machines for it/.test(twice.why), '⑨ …it runs twice, here and on the other machine: judged by the session its job was made by; where the job names neither, its groups are not known, and two of the same groups are judged as one', twice);
  ok(twice.WHICH === NONE5 && twice.FIRST === [IN, OUT, IN, NO, IN].join(' | '), '⑨ RED (which of them made the job is not asked): refused; RED (the first that is found is taken): judged by the one here, and a member of the group there is let in where that group is left out', twice); JOBS.delete('far-2');
  ok(twice.slow[0] === UNREAD && AGAIN.test(twice.slow[1]) && !/two different machines/.test(twice.slow[1]) && /two different machines/.test(twice.SLOW[1]), '⑨ …a group of one of the two still being read: the key hears «try again in a moment»; RED (not asked): «two machines», and the read that comes may make them alike', twice);
  ok(afar.held[0] === UNREAD && AGAIN.test(afar.held[1]) && afar.HELD === IN, '⑨ …its groups cannot be read: that is said, as this key\'s other verbs say it of one that runs; RED (not handed on): let in', { held: afar.held, HELD: afar.HELD });
  // …STOPPED: «two machines» is the last word. Its end may be younger than the list, which still has the row of a running one: the list is asked anew, once, and then judged by
  const listAnew = SESSIONS.listAnew, TWO_WORD = /name two different machines for it/; let asks = 0;
  const ENDED_AT = 4242, since9 = [], ends9 = async (on, reads, shapes, o, rowed = null) => { endedOn = on; endedAt = ENDED_AT; SESSIONS.listAnew = async (at) => { asks++; since9.push(at); return reads(); }; const got = []; try { for (const shape of shapes) { asks = 0; seen(rowed); got.push([...(await wake(shape, o)), asks]); } } finally { endedOn = endedAt = null; SESSIONS.listAnew = listAnew; } return got; };
  const NEW = () => { seen('m-2'); return true; }, NOT_IN_TIME = () => false, SHAPES9 = [row(YARD, 'yard'), row(AFAR, 'far'), OPEN], brief = (l) => l.map(([w, , , n]) => `${w} ${n}`).join(' | ');
  const newer = await ends9('m-2', NEW, SHAPES9), tooLate = await ends9('m-2', NOT_IN_TIME, SHAPES9), broke9 = await ends9('m-2', () => { throw new Error('the list broke off'); }, SHAPES9), cameBack = await ends9(null, NEW, SHAPES9);
  ok(brief(newer) === `${IN} 1 | ${OUT} 1 | ${IN} 0` && since9.length === 6 && since9.every((at) => at === ENDED_AT), '⑨ …its end is younger than the list: the list is asked anew, once, for the time of that end, and it is judged by the machine its row has now; a row that names no group never asks', { newer, since9 });
  ok([tooLate, broke9].every((l) => brief(l) === `${UNREAD} 1 | ${UNREAD} 1 | ${IN} 0` && l.slice(0, 2).every(([, why]) => AGAIN.test(why) && !TWO_WORD.test(why))), '⑨ …the list could not be read anew in time, or its read broke off: refused, and the key hears «try again in a moment»', { tooLate, broke9 });
  ok(brief(cameBack) === `${UNREAD} 0 | ${UNREAD} 0 | ${IN} 0` && cameBack.slice(0, 2).every(([, why, keys]) => TWO_WORD.test(why) && !AGAIN.test(why) && keys === 'ok,code,why'), '⑨ …its kept record names no other machine: the list is as new as that, it is not asked, and «two machines» stands; the answer holds the words alone', cameBack);
  const UNASKED9 = await ends9('m-2', NEW, SHAPES9, { mod: M9.load(WAKE, anchored(text(WAKE), "if (j.doubt && typeof ownerListed === 'function') {", 'if (false) {', 'the list is not asked anew'), 'not-asked-anew') }), SETTLED = await ends9('m-2', NOT_IN_TIME, SHAPES9, { mod: M9.load(WAKE, anchored(text(WAKE), 'j = judged(read);', 'j = judged();', 'a read that did not come is taken for the last word'), 'settled-too-soon') });
  const ALWAYS = await ends9(null, NOT_IN_TIME, SHAPES9, { r: readers({ listed: anchored(anchored(LISTED, '!known.unread ? known : kept;', '!known.unread ? known : kept || {};', 'the list is asked whatever the record names'), 'if (!last || there(last.hostId) === there(row && row.host)) return true;', '', 'the list is asked whatever the record names') }) });
  ok(brief(UNASKED9) === `${UNREAD} 0 | ${UNREAD} 0 | ${IN} 0` && UNASKED9.slice(0, 2).every(([, why]) => TWO_WORD.test(why)) && SETTLED.slice(0, 2).every(([, why]) => TWO_WORD.test(why)) && ALWAYS.slice(0, 2).every(([, why, , n]) => AGAIN.test(why) && n === 1), '⑨ RED (not asked anew): refused for two machines, and the next list names one; RED (a read that did not come): the same; RED (asked whatever the record names): «try again», and no read brings an end to it', { UNASKED9, SETTLED, ALWAYS });
  // …its record is looked for under every harness: one that no name, setting or group list knows is «claude:<id>» by its key, and its record is not; a row of a third machine is as old as one of none
  const unnamed9 = async (o) => { endedAs = 'codex'; try { return await ends9('m-2', NEW, SHAPES9, o); } finally { endedAs = 'claude'; } }, kin = await unnamed9(), KIN = await unnamed9({ r: readers({ listed: anchored(LISTED, 'for (const k of ownerKeysOf(now)) {', 'for (const k of [`claude:${now}`]) {', 'its record is looked for by one spelling of its id') }) });
  const moved9 = await ends9('m-2', NEW, SHAPES9, {}, 'm-3'), MOVED9 = await ends9('m-2', NEW, SHAPES9, { r: readers({ listed: anchored(LISTED, 'there(last.hostId) === there(row && row.host)', '(row && row.host)', 'any machine of the row will do') }) }, 'm-3');
  ok([kin, moved9].every((l) => brief(l) === brief(newer)) && [KIN, MOVED9].every((l) => brief(l) === `${UNREAD} 0 | ${UNREAD} 0 | ${IN} 0` && TWO_WORD.test(l[0][1])), '⑨ …kept under another harness than its key says, or listed on a third machine since: the list is asked anew all the same; RED (looked for by one spelling; any machine of the row will do): «two machines», and nothing reads the list', { kin, moved9, KIN, MOVED9 });
  // …nothing reads the list while the hub's discovery is paused: that is said; and after a start one that runs on the other machine is not back yet: «try again in a moment»
  const PAUSED9 = /discovery is paused because a storage mount does not answer[^]*asking again will not help until that storage answers/, rests9 = await ends9('m-2', () => 'paused', SHAPES9), RESTS9 = await ends9('m-2', () => 'paused', SHAPES9, { mod: M9.load(WAKE, anchored(text(WAKE), "f.folderUnknown === 'machines' && read !== true ? read : f.folderUnknown", "f.folderUnknown === 'machines' && read !== true ? false : f.folderUnknown", 'the pause is not handed on'), 'pause-unsaid') });
  const starts9 = await ends9('m-2', NEW, SHAPES9, { r: readers({ back: false }) }), STARTS9 = await ends9(null, NEW, SHAPES9, { r: readers({ back: false, listed: anchored(LISTED, 'if (!remoteSettled) return false;', '', 'whether they are back is not asked') }) });
  ok(brief(rests9) === `${UNREAD} 1 | ${UNREAD} 1 | ${IN} 0` && rests9.slice(0, 2).every(([, why]) => PAUSED9.test(why) && !AGAIN.test(why) && !TWO_WORD.test(why)) && RESTS9.slice(0, 2).every(([, why]) => AGAIN.test(why)), '⑨ …the hub\'s discovery is paused: the key hears that, and that asking again will not help until the storage answers; RED (not handed on): «try again in a moment»', { rests9, RESTS9 });
  ok(brief(starts9) === `${UNREAD} 0 | ${UNREAD} 0 | ${IN} 0` && starts9.slice(0, 2).every(([, why]) => AGAIN.test(why) && !TWO_WORD.test(why)) && STARTS9.slice(0, 2).every(([, why]) => TWO_WORD.test(why)), '⑨ …the conversations left running on the other machines are not back after a start: «try again in a moment»; RED (not asked): «two machines», and it may run there', { starts9, STARTS9 });
  // …THE FOUR DOORS THAT KNOW WHEN IT ENDED (a key's archive and resume by its kept record, the list and a proposal by its row) judge it by the three places too, and say of an older list what it is
  const listHolds = SESSIONS.listHolds, four9 = async (answer, shape, o) => { endedOn = rowOn = 'm-2'; record = worked; endedAt = ENDED_AT; seen(null); const at9 = []; SESSIONS.listHolds = (at) => { at9.push(at); return answer; }; SESSIONS.listAnew = async () => answer; try { return { got: await asked(shape, o), at9 }; } finally { endedOn = rowOn = record = endedAt = null; SESSIONS.listHolds = listHolds; SESSIONS.listAnew = listAnew; } };
  const FOUR9 = [KEY[0], KEY[1], LIST, PROPOSE], of4 = ({ got }) => FOUR9.map((k) => got[k][0]).join(' | '), hear4 = ({ got }, re, not) => FOUR9.every((k) => re.test(got[k][1]) && !not.test(got[k][1])), UN4 = Array(4).fill(UNREAD).join(' | '), OLD9 = /until they can be|try again in a moment/;
  const four = { late: await four9(false, row(AFAR, 'far')), paused: await four9('paused', row(AFAR, 'far')), last: await four9(true, row(AFAR, 'far')), open: await four9(false, OPEN) };
  ok([four.late, four.paused, four.last].every((r) => of4(r) === UN4 && r.at9.length > 0 && r.at9.every((at) => at === ENDED_AT)) && of4(four.open) === Array(4).fill(IN).join(' | '), '⑨ …ended on the other machine, and the list\'s row names none: a key\'s archive, resume, list and proposal do not know its groups either; a row that names no group is judged as ever', four);
  ok(hear4(four.late, OLD9, TWO_WORD) && hear4(four.paused, /discovery is paused/, TWO_WORD) && hear4(four.last, TWO_WORD, AGAIN), '⑨ …and each of the four hears «not read just now» while the list is older than the end, the pause where nothing reads it, and «two machines» only of a list as new as the end', four);
  const DROP9 = [N9, "endedGroups(cid, { cwd: r.cwd || null, hostId: r.host || null })", 'when it ended is not handed on'], UNTOLD9 = { ops: M9.load(OPS, anchored(anchored(text(OPS), ...DROP9), 'hostId: k.hostId || null, endedAt: k.stoppedAt || null, closedAt: k.closedAt || null }', 'hostId: k.hostId || null }', DROP9[2]), 'end-untold'), props: M9.load(ENDS, anchored(text(ENDS), ...DROP9), 'end-untold') };
  const untold = await four9(false, row(AFAR, 'far'), UNTOLD9), BY_LIST = await four9(false, row(AFAR, 'far'), { ops: M9.load(OPS, anchored(text(OPS), ASKS_RECORD, "if (!(k && k.cwd && d.folderUnknown === true)) return d;", 'the machine its record names is not looked at'), 'record-of-no-machine') });
  ok(hear4(untold, TWO_WORD, AGAIN) && of4(BY_LIST) === [IN, IN, UNREAD, UNREAD].join(' | '), '⑨ RED (when it ended is not handed on): «two machines» at all four, and the next list would tell; RED (the machine its kept record names is not looked at): a key archives and resumes a member of the group it leaves out', { untold, BY_LIST });
  const twoLooks = (target, owner) => { if (owner) throw new Error('the store broke off'); return readers().deadOf(target); }, off9 = await four9(false, row(AFAR, 'far'), { r: { ...readers(), deadOf: twoLooks } }), OFF9 = await four9(false, row(AFAR, 'far'), { r: { ...readers(), deadOf: twoLooks }, ops: M9.load(OPS, anchored(text(OPS), 'catch { return far ? untold() : d; }', 'catch { return d; }', 'the first look stands'), 'first-look-stands') });
  ok(of4(off9) === UN4 && [0, 1].every((k) => AGAIN.test(off9.got[KEY[k]][1])) && of4(OFF9) === [IN, IN, UNREAD, UNREAD].join(' | '), '⑨ …the store throws at the second look: the folder of this hub is no answer for one that ended elsewhere, and asking again may tell; RED (the first look stands): archived and resumed by it', { off9, OFF9 });
  const keptOf = async () => { throw new Error('its record broke off'); }, torn9 = await four9(false, row(AFAR, 'far'), { keptOf }), tornOpen = await four9(false, OPEN, { keptOf }), TORN9 = await four9(false, row(AFAR, 'far'), { keptOf, ops: M9.load(OPS, anchored(text(OPS), 'catch { return untold(); }', 'catch { /* none was read */ }', 'a record that could not be read is none'), 'torn-is-none') });
  ok(of4(torn9) === UN4 && [0, 1].every((k) => AGAIN.test(torn9.got[KEY[k]][1])) && of4(tornOpen) === Array(4).fill(IN).join(' | ') && of4(TORN9) === [IN, IN, UNREAD, UNREAD].join(' | '), '⑨ …its kept record cannot be read: whether it ended elsewhere is not known, and a key\'s archive and resume say «try again in a moment»; a row that names no group is judged as ever; RED (taken for no record): archived and resumed by the list\'s row', { torn9, tornOpen, TORN9 });
  const BY_CARD = (act) => new RegExp(`; the person can still ${act} it from its card in the sidebar$`), WAYLESS = await four9(true, row(AFAR, 'far'), { ops: M9.load(OPS, anchored(text(OPS), "v.code === 'groups_unreadable' && ['machines', 'running'].includes(d.folderUnknown) ? `", 'false ? `', 'the way on is not named'), 'no-way-on') });
  ok(['archive', 'resume'].every((act, k) => BY_CARD(act).test(four.last.got[KEY[k]][1]) && ![four.late, four.paused, WAYLESS].some((r) => BY_CARD(act).test(r.got[KEY[k]][1])) && TWO_WORD.test(WAYLESS.got[KEY[k]][1])), '⑨ …where «two machines» is the last word, a key\'s archive and resume name the one way on, the person\'s own, and only there; RED (not named): the refusal ends with no way on', { last: four.last, WAYLESS });
  // …and it comes back live while its kept record is read: it runs, so an archive ends it through the gate or not at all
  const cameLive = async (ops = src('server/conversation-ops.js')) => {
    const live = new Map(), marked = [], rows = [{ door: 'automation-key-reach', resource: 'ag-1', to: OPEN.to, except: OPEN.except }]; seen(null);
    const verbs = ops.automationVerbs({ activeSessions: live, ...hub.reach, deadOf: readers().deadOf, resumeFactsOf: async () => { live.set('sess-back', { backend: 'claude', claudeSessionId: cid, mode: 'terminal', cwd: worked, name: 'Back' }); return { cwd: worked, hostId: null, kept: true }; }, archive: (k) => { marked.push(k); return { ok: true }; }, isArchived: () => false });
    const v = await verbs['conversations.archive']({ target: cid }, { caller: { conversationId: asker, sessionKey: `claude:${asker}`, name: 'Manager' }, keyId: 'ak-0001', scopes: [], reach: (target) => AK.reachVerdict({ keyId: 'ak-0001', caller: asker, target, reach: 'instance', reachRows: rows, nameOf }) });
    if (live.size !== 1) throw new Error('NOT FORMED: it comes back while its record is read'); return `${v.ok ? 'archived' : v.code} ${marked.join()}`;
  };
  const back9 = await cameLive(), ONCE9 = await cameLive(M9.load(OPS, anchored(text(OPS), 'reach, seen)).d; hit = findSession(args.target); }', 'reach, seen)).d; }', 'it is looked for once'), 'looked-for-once'));
  ok(back9 === 'person_only ' && ONCE9 === `archived claude:${cid}`, '⑨ …it comes back live while an archive reads its kept record: it is one that runs, the gate of an end answers, and nothing is archived; RED (looked for once): archived as it runs', { back9, ONCE9 });
  // row B-11fa: WHERE IT LAST WORKED IS SAID BY TWO, its job (or its row) and the record this hub kept of its last end: the later one is asked, from memory
  const BOOT = src('server/boot-restore.js'), keptWas = BOOT.keptPlaceOf, HUB_COPY = (was, now, why, tag) => ({ r: readers({ of: hubWith(was, now, why, tag) }) }), UNKEPT = HUB_COPY('if (kept && !kept.unread && when <= (kept.stoppedAt || 0) && (', 'if (false && (', 'the record of its end is not asked', 'end-not-asked');
  let mayRun9 = () => false, awaited9 = 0; BOOT.mayRunYet = (k) => mayRun9(k); BOOT.awaitedSince = () => awaited9;   // (row B-0b2c: which one this start may still bring back; the keeper made further down restores nothing, so its own word would be «any»; and since when the record it is awaited by stands)
  /** …with that end in memory: `place` = where it ended (`sure`: this hub saw it end, and no later run of it), `{ unread: true }` (the earlier boots' records are not read yet), or a function that says which now */
  const ended9 = async (place, run) => { BOOT.keptPlaceOf = (k) => { const p = typeof place === 'function' ? place() : place; return p && (p.unread || k === `claude:${cid}`) ? p : null; }; try { return await run(); } finally { BOOT.keptPlaceOf = keptWas; } };
  const THERE9 = { cwd: worked, hostId: 'm-2', stoppedAt: ENDED_AT }, HERE9 = { ...THERE9, hostId: null }, SEEN9 = { ...HERE9, sure: true }, job9 = (id, hostId, madeAt, sessionCreatedAt = null) => JOBS.set(id, { id, owner: { conversation: { id: cid }, cwd: worked, hostId, madeAt, sessionCreatedAt } });
  job9('made-here', null, ENDED_AT - 1); job9('made-there', 'm-2', ENDED_AT - 1); job9('made-since', 'm-2', ENDED_AT + 1); job9('undated', 'm-2', null, ENDED_AT + 1);
  const lines9 = (a, b, n) => `${a} ${n} | ${b} ${n} | ${IN} 0`, went = {}, from9 = (o = {}) => ({ job: 'made-here', ...o });
  went.anew = await ended9(THERE9, () => ends9('m-2', NEW, SHAPES9, from9())); went.late = await ended9(THERE9, () => ends9('m-2', NOT_IN_TIME, SHAPES9, from9())); went.RED = await ended9(THERE9, () => ends9('m-2', NEW, SHAPES9, from9(UNKEPT)));
  ok(brief(went.anew) === lines9(IN, OUT, 1) && brief(went.late) === lines9(UNREAD, UNREAD, 1) && went.late.slice(0, 2).every(([, why]) => AGAIN.test(why) && !TWO_WORD.test(why)), '⑨ a job was made while its conversation ran on this hub, and that one ended on the other machine since: a wake asks the list anew, once, and is judged by the groups there; the list not read in time: «try again in a moment»', went);
  ok(brief(went.RED) === lines9(OUT, IN, 0), '⑨ RED (the record of its end is not asked, as it was): until the next sweep the row and the job both say «here», and a key for «everyone but the group there» wakes its member', went.RED);
  // …it ended there by itself, which keeps no record: this hub saw it end, and the row of a shared home names no machine then either
  const itself = async (o) => { SESSIONS.listHolds = () => true; try { return await ended9({ ...THERE9, sure: true }, () => ends9(null, () => true, SHAPES9, from9(o))); } finally { SESSIONS.listHolds = listHolds; } }, alone9 = { now: await itself(), RED: await itself({ r: readers({ listed: anchored(LISTED, 'last = known && !known.unread ? known : kept;', 'last = kept;', 'an end that kept no record asks no list') }) }) };
  ok(brief(alone9.now) === lines9(UNREAD, UNREAD, 1) && alone9.now.slice(0, 2).every(([, why]) => TWO_WORD.test(why)), '⑨ …it ended there by itself, and no record is kept of that: the hub saw it end. The list is asked anew, and where its row still names no machine, two are named for it: neither the group here nor the one there', alone9);
  ok(brief(alone9.RED) === lines9(UNREAD, UNREAD, 0), '⑨ RED (an end that kept no record asks no list): the last word is said over a list from before that end', alone9.RED);
  // …and the end of a start that never found it, written on that record (row B-eccc), moves none of its dates; but the list in hand may still hold the row of that start, so the list is asked to be as new as that one
  const SHUT9 = ENDED_AT + 90000, name9 = (l) => [...new Set(l.map((x) => (x === SHUT9 ? 'the close' : x === ENDED_AT ? 'the run' : String(x))))].join(), shut9 = async (o) => { const held = [], n = since9.length; SESSIONS.listHolds = (x) => { held.push(x); return true; }; try { await ended9({ ...THERE9, closedAt: SHUT9 }, () => ends9(null, () => true, SHAPES9, from9(o))); } finally { SESSIONS.listHolds = listHolds; } return `${name9(held)}; ${name9(since9.slice(n))}`; };
  const shuts = { now: await shut9(), HOLDS: await shut9(HUB_COPY('> 0 ? listHolds(at.closedAt || at.endedAt)', '> 0 ? listHolds(at.endedAt)', 'the list in hand is asked by the run', 'held-by-run')), ANEW: await shut9({ r: readers({ listed: anchored(LISTED, 'last.closedAt || last.stoppedAt', 'last.stoppedAt', 'the list is read anew for the run') }) }) };
  ok(shuts.now === 'the close; the close' && shuts.HOLDS === 'the run; the close' && shuts.ANEW === 'the close; the run', '⑨ …a start that never found that conversation was closed since: whether the list in hand tells enough, and until when it is read anew, go by that close (RED, each by the run\'s own end: a list from between the two is taken for the last word)', shuts);
  // …at each of the six doors, before the list is read again and after
  const six = async (shape, { host = null, place = THERE9, shut = null, ...o } = {}) => { endedOn = 'm-2'; endedAt = ENDED_AT; shutAt = shut; record = worked; seen(host); SESSIONS.listAnew = async () => false; try { return await ended9(place, () => asked(shape, from9(o))); } finally { endedOn = endedAt = record = shutAt = null; SESSIONS.listAnew = listAnew; } };
  const sixes = { there: words(await six(row(AFAR, 'far'))), here: words(await six(row(YARD, 'yard'))), open: words(await six(OPEN)), thereRead: words(await six(row(AFAR, 'far'), { host: 'm-2' })), hereRead: words(await six(row(YARD, 'yard'), { host: 'm-2' })), RED: words(await six(row(AFAR, 'far'), { place: null })) };
  ok(sixes.there === NEITHER && sixes.here === NEITHER && sixes.open === all(IN) && sixes.thereRead === all(OUT, HIDES) && sixes.hereRead === all(IN), '⑨ …so at a key\'s archive, resume, wake, list and proposal, and at its own job\'s channel: not known until the list is read again, and then the groups of the machine it ended on; a row that names no group is judged as ever', sixes);
  ok(sixes.RED === [UNREAD, UNREAD, IN, IN, IN, IN].join(' | '), '⑨ RED (no such record is in memory): the archive and the resume read it by themselves; at the wake, the list, the proposal and the job\'s channel the member is let in', sixes.RED);
  // …and the same where a start that never found it was closed on that record since: the row of the list is dated by that close, and no door judges it by another place for that
  const CLOSED9 = { place: { ...THERE9, sure: true, closedAt: SHUT9 }, shut: SHUT9 }, closed9 = { now: words(await six(row(AFAR, 'far'), CLOSED9)), RED: words(await six(row(AFAR, 'far'), { ...CLOSED9, ...HUB_COPY('if (kept && kept.closedAt && when === kept.closedAt) when = kept.stoppedAt || 0;', '', 'the date of the row is taken for a later run', 'row-by-the-close') })) };
  ok(closed9.now === NEITHER && closed9.RED === NEITHER.split(' | ').map((w, i) => (i === 3 || i === 4 ? IN : w)).join(' | '), '⑨ …a start that never found it was closed since, on that record: the list and the proposal judge it as the other four doors do (RED, the row\'s date taken for a later run: those two let the member in, by the folder here)', closed9);
  // …and whose record is dated a moment behind the end this hub saw: a key's archive and resume ask by that record, and by its close too
  const behind9 = async (o) => { shutAt = SHUT9; try { return name9((await ended9(CLOSED9.place, () => four9(true, row(AFAR, 'far'), from9({ keptOf: async () => ({ cwd: worked, hostId: 'm-2', stoppedAt: ENDED_AT + 5, closedAt: SHUT9 }), ...o })))).at9); } finally { shutAt = null; } };
  const behinds = { now: await behind9(), RED: await behind9({ ops: M9.load(OPS, anchored(text(OPS), ', closedAt: k.closedAt || null }', ' }', 'the close is not handed on'), 'close-untold') }) };
  ok(behinds.now === 'the close' && behinds.RED.split(',').includes(String(ENDED_AT + 5)), '⑨ …and dated a moment behind the end this hub saw: at each door it is by that close that a list is new enough for «two machines» (RED, the close not handed on: at the archive and the resume a list from between the two is)', behinds);
  // …it came back and ended here, and this hub saw that: it agrees with the row, and that place is judged; a job made after that end is the later word, one from before jobs were dated by the start of its session
  const came9 = (job, place = SEEN9, how = {}) => ended9(place, () => ends9(null, NEW, SHAPES9, { job, ...how })), back = { here: await came9('made-there'), since: await came9('made-since'), undated: await came9('undated') };
  back.RED = await came9('made-there', SEEN9, UNKEPT); back.ANY = await came9('made-since', SEEN9, HUB_COPY('&& when <= (kept.stoppedAt || 0) &&', '&&', 'which of the two is later is not asked', 'any-end')); back.UNDATED = await came9('undated', SEEN9, HUB_COPY('at.madeAt || at.endedAt || at.sessionCreatedAt', 'at.madeAt || at.endedAt', 'a job with no date is of any time', 'undated'));
  // …a record kept of an end here, by an earlier start of the hub: it may have run on the other machine since, and ended there by itself, which keeps no record. It is no last word over the machine the job names
  back.kept = await came9('made-there', HERE9); back.KEPT = await came9('made-there', HERE9, HUB_COPY(' && (kept.sure || !there(at.hostId) || there(kept.hostId) === there(at.hostId))) at = {', ') at = {', 'a kept record is the last word', 'kept-is-sure'));
  // …or of an end on a third machine, whose name the list's row took from that same record
  const third9 = (how) => ended9({ ...THERE9, hostId: 'm-3' }, () => ends9('m-3', () => true, SHAPES9, { job: 'made-there', ...how }, 'm-3')), other9 = { now: await third9(), RED: await third9(HUB_COPY('|| !there(at.hostId) || there(kept.hostId) === there(at.hostId))) at = {', '|| !there(at.hostId) || there(kept.hostId))) at = {', 'any other machine is the last word', 'third-is-sure')) };
  ok(brief(other9.now) === lines9(UNREAD, UNREAD, 0) && other9.now.slice(0, 2).every(([, why]) => TWO_WORD.test(why)) && brief(other9.RED) === lines9(IN, IN, 0), '⑨ …a kept record, and the list\'s row after it, name a third machine than its job: it may have run on the job\'s own since, so «two machines» stands; RED (any other machine is the last word): judged there, and the member of the group on the job\'s machine is let in', other9);
  ok(brief(back.here) === lines9(OUT, IN, 0) && brief(back.since) === lines9(UNREAD, UNREAD, 0) && back.since.slice(0, 2).every(([, why]) => TWO_WORD.test(why)), '⑨ a job made on the other machine, and its conversation came back and ended here: the record of that end and the list\'s row agree, and it is judged here; a job made on that machine after that end is the later word, and «two machines» stands', back);
  ok([back.undated, back.kept].every((l) => brief(l) === lines9(UNREAD, UNREAD, 0) && l.slice(0, 2).every(([, why]) => TWO_WORD.test(why))) && [back.UNDATED, back.KEPT].every((l) => brief(l) === lines9(OUT, IN, 0)), '⑨ …a job with no date, made in a session that began after that end; and an end here known by a kept record alone, after which it may have run there again: «two machines» stands; RED (each not asked): a key for «everyone but the group there» wakes its member', back);
  ok(brief(back.RED) === lines9(UNREAD, UNREAD, 0) && brief(back.ANY) === lines9(OUT, IN, 0), '⑨ RED (the record of its end is not asked): «two machines» for good, of one that ended here; RED (which of the two is later is not asked): a job of the other machine is judged here', back);
  // …the same the other way round: it ended here, and the list has the row of when it was on the other machine
  const ownRow = async (rowed, o, holds = null) => { if (holds !== null) SESSIONS.listHolds = () => holds; try { return await ended9(HERE9, () => ends9('local', () => { seen(null); return true; }, SHAPES9, from9(o), rowed)); } finally { SESSIONS.listHolds = listHolds; } };
  const home9 = { anew: await ownRow('m-2'), stands: await ownRow('m-2', {}, true), RED: await ownRow('m-2', HUB_COPY('(far || at.endedAt) ? keptOwnerRow(cid, owner)', 'far ? keptOwnerRow(cid, owner)', 'an end on this hub is not held against the row', 'one-way')), UNHEARD: await ownRow('m-2', { r: readers({ listed: anchored(LISTED, 'there(last.hostId) === there(row && row.host)', "!there(last.hostId) || there(last.hostId) === there(row && row.host)", 'only an end elsewhere asks the list') }) }) };
  ok(brief(home9.anew) === lines9(OUT, IN, 1) && brief(home9.stands) === lines9(IN, OUT, 0), '⑨ …it ended here, and the row is of when it was on the other machine: the list is asked anew, and it is judged here; a list as new as that end is the later word, and its row stands', home9);
  ok(brief(home9.RED) === lines9(IN, OUT, 0) && brief(home9.UNHEARD) === lines9(UNREAD, UNREAD, 0), '⑨ RED (an end on this hub is not held against the row): a key for «everyone but the group here» wakes its member; RED (only an end elsewhere asks the list): refused, and nothing reads it anew', home9);
  // …and a start that never found it was closed here since, on that record: a list from between the two is older than that close, so it is no later word than the record, and is read anew
  const between9 = async (o) => { SESSIONS.listHolds = (x) => x < SHUT9; try { return await ended9({ ...HERE9, closedAt: SHUT9 }, () => ends9('local', () => { seen(null); return true; }, SHAPES9, from9(o), 'm-2')); } finally { SESSIONS.listHolds = listHolds; } }, tween9 = { now: await between9(), RED: await between9(HUB_COPY("listHolds(at.closedAt || at.endedAt) !== true", "listHolds(at.endedAt) !== true", 'the row is held against the run alone', 'past-by-run')) };
  ok(brief(tween9.now) === lines9(OUT, IN, 1) && brief(tween9.RED) === lines9(IN, OUT, 0), '⑨ …and closed here since by a start that never found it, with a list from between the run and that close: the list is asked anew, and it is judged here; RED (held against the run\'s own end alone): that list\'s row stands, and a key for «everyone but the group here» wakes its member', tween9);
  // …this hub saw it end here, and a list newer than that still names the other machine (the record of an earlier end there stands, and gave the row its machine): neither is the last word
  const older9 = async (o) => { SESSIONS.listHolds = () => true; try { return await ended9(SEEN9, () => ends9('local', () => true, SHAPES9, from9(o), 'm-2')); } finally { SESSIONS.listHolds = listHolds; } }, both9 = { now: await older9(), RED: await older9(HUB_COPY("(at.sure === true || require('../routes/sessions').listHolds(at.closedAt || at.endedAt) !== true)", "(require('../routes/sessions').listHolds(at.closedAt || at.endedAt) !== true)", 'a newer list is the last word over an end this hub saw', 'list-over-sure')) };
  ok(brief(both9.now) === lines9(UNREAD, UNREAD, 1) && both9.now.slice(0, 2).every(([, why]) => TWO_WORD.test(why)) && brief(both9.RED) === lines9(IN, OUT, 0), '⑨ …this hub saw it end here, and a newer list still names the other machine, by the record of an earlier end: «two machines», neither group; RED (the newer list is the last word): a key for «everyone but the group here» wakes its member', both9);
  // …and the records of the earlier boots not in memory yet: nothing is sure. A wake reads them, and is judged by what they say
  let read9 = false; const UNREAD9 = { unread: true }, dim9 = { none: await ended9(UNREAD9, () => ends9('m-2', NEW, SHAPES9, from9())), six: await six(row(LANE, 'lane'), { place: UNREAD9, host: 'm-2' }), RED: await ended9(UNREAD9, () => ends9('m-2', NEW, SHAPES9, from9(HUB_COPY('if (kept && kept.unread) {', 'if (false) {', 'that they are not read is not said', 'unread-unsaid')))) };
  atAsk = () => { read9 = true; }; try { dim9.brought = await ended9(() => (read9 ? THERE9 : UNREAD9), () => ends9('m-2', NEW, SHAPES9, from9())); } finally { atAsk = null; }
  ok(brief(dim9.none) === lines9(UNREAD, UNREAD, 1) && dim9.none.slice(0, 2).every(([, why]) => AGAIN.test(why) && !TWO_WORD.test(why)) && words(dim9.six) === NEITHER && says(dim9.six, AGAIN, NOWHERE) && brief(dim9.brought) === lines9(IN, OUT, 1), '⑨ …the records of the earlier boots are not in memory yet: none of the six, and a key hears «try again in a moment»; a wake reads them, and is judged by the machine they name', dim9);
  ok(brief(dim9.RED) === lines9(OUT, IN, 0), '⑨ RED (not said): it is judged by the job\'s own word, and the member of the group there is let in', dim9.RED);
  // row B-0b2c: …AND IS IT A STOPPED ONE AT ALL? After a start one that runs on a paired machine is not back among the live ones until that machine answers. The list and the job still say where it worked before, on this hub
  const runs9 = async (shape, { may = (k) => k === cid, place = null, ...o } = {}) => { mayRun9 = may; try { return await six(shape, { place, keptOf: async () => ({ cwd: worked, hostId: null, stoppedAt: ENDED_AT }), ...o }); } finally { mayRun9 = () => false; } }, RUNS = /has not brought back every conversation that ran/, KEYS5 = [...KEY, LIST, PROPOSE];
  const run9 = { far: await runs9(row(AFAR, 'far')), open: await runs9(OPEN), back: await runs9(row(AFAR, 'far'), { may: () => false }), other: await runs9(row(AFAR, 'far'), { may: (k) => k === 'conv-else' }), seen: await runs9(row(YARD, 'yard'), { place: SEEN9 }), RED: await runs9(row(AFAR, 'far'), HUB_COPY(' && !endSeen(cid)) return { groups: [],', ' && false) return { groups: [],', 'whether it is a stopped one is not asked', 'may-run-unasked')), SEEN: await runs9(row(YARD, 'yard'), { place: SEEN9, ...HUB_COPY(' && !endSeen(cid)) return { groups: [],', ') return { groups: [],', 'that this hub saw it end is not asked', 'end-seen-unasked') }) };
  ok(words(run9.far) === NEITHER && words(run9.open) === all(IN) && says(run9.far, RUNS, NOWHERE) && says(run9.far, AGAIN, TWO_WORD) && RUNS.test(run9.far[LIST][1]), '⑨ …a conversation that this start may still bring back is no stopped one: at each of the six its groups are not known, and a key hears that it may still run and to ask again; a row that names no group is judged as ever', run9);
  ok(words(run9.back) === all(IN) && words(run9.other) === all(IN) && words(run9.seen) === all(OUT, HIDES), '⑨ …once its machine has answered, and for every other conversation, it is judged as a stopped one; and so is one this hub saw end since that start, though its machine never answers', run9);
  ok(KEYS5.every((k) => run9.RED[k][0] === IN) && KEYS5.every((k) => run9.SEEN[k][0] !== run9.seen[k][0]), '⑨ RED (not asked): a key for «everyone but the group there» is let to one that runs there, by the folder it had here; RED (that this hub saw it end is not asked): not known for the hub\'s life', run9);
  const LAID9 = async (at, o = {}) => { awaited9 = at; try { return await runs9(row(YARD, 'yard'), { place: SEEN9, ...o }); } finally { awaited9 = 0; } }, laidBehind9 = { later: await LAID9(ENDED_AT + 1), before: await LAID9(ENDED_AT - 1), RED: await LAID9(ENDED_AT + 1, HUB_COPY('return !(awaitedSince(cid, { dated: true }) >= p.stoppedAt);', 'return true;', 'a later record is not asked for', 'later-record-unasked')) };
  ok(words(laidBehind9.later) === NEITHER && words(laidBehind9.before) === all(OUT, HIDES) && KEYS5.every((k) => laidBehind9.RED[k][0] === laidBehind9.before[k][0]), '⑨ …an end this hub saw, and a record laid behind it (its window here ended while its program went on over there): it may run still; a record from before that end holds nobody back; RED (that record not asked for): judged as a stopped one beside its run', laidBehind9);
  const WAY9 = await runs9(row(AFAR, 'far'), { ops: M9.load(OPS, anchored(text(OPS), "['machines', 'running'].includes(d.folderUnknown)", "d.folderUnknown === 'machines'", 'the way on is not named for one that may run still'), 'no-way-for-running') });
  ok(['archive', 'resume'].every((act, k) => BY_CARD(act).test(run9.far[KEY[k]][1]) && !BY_CARD(act).test(WAY9[KEY[k]][1]) && RUNS.test(WAY9[KEY[k]][1])), '⑨ …and its machine may never answer, so a key\'s archive and resume name the one way on, the person\'s own; RED (not named): the refusal ends with «ask again»', { far: run9.far, WAY9 });
  // row B-7c5e: …and nobody else may want that conversation, so EACH JUDGE OF ONE has the machine it may run on asked beside its answer, and the next ask may be told. A list and a proposal, which read rows, ask nobody; nor does a judge of one that this hub saw end since
  const tells9 = async (shape, o = {}) => { const doors = [], was = BOOT.askAwaited; let door = JOB; BOOT.askAwaited = async (k) => { if (k === cid && !doors.includes(door)) doors.push(door); };
    const at9 = (name, f) => async (...a) => { door = name; try { return await f(...a); } finally { door = JOB; } }, by9 = (mod) => ({ ...mod, automationVerbs: (x) => Object.fromEntries(Object.entries(mod.automationVerbs(x)).map(([k, f]) => [k, typeof f === 'function' ? at9(k, f) : f])) }), PROPS = src('server/end-proposals.js');
    try { await runs9(shape, { ops: by9(src('server/conversation-ops.js')), wake: by9(src('server/delivery-wake.js')), props: { ...PROPS, create: (x) => { const its = PROPS.create(x); return { propose: at9(PROPOSE, (...a) => its.propose(...a)) }; } }, ...o }); } finally { BOOT.askAwaited = was; } return doors.join(' + ') || 'nobody'; };
  const told9 = { now: await tells9(row(AFAR, 'far')), open: await tells9(OPEN), back: await tells9(row(AFAR, 'far'), { may: () => false }), seen: await tells9(row(YARD, 'yard'), { place: SEEN9 }), MUTE: await tells9(row(AFAR, 'far'), HUB_COPY('if (asks && require(', 'if (false && require(', 'the judge of one asks nobody', 'judge-asks-nobody')),
    JOBLESS: await tells9(row(AFAR, 'far'), { table: routesOf(M9.load(ROUTE, anchored(text(ROUTE), 'who.job.owner) || null, { asks: true })', 'who.job.owner) || null)', 'a job of its asks nobody'), 'job-asks-nobody')) }), ROWS: await tells9(row(AFAR, 'far'), HUB_COPY('{ asks = false } = {}', '{ asks = true } = {}', 'a row of a list is asked for too', 'rows-ask')) };
  ok([told9.now, told9.open].every((l) => l === [...KEY, JOB].join(' + ')) && told9.back === 'nobody' && told9.seen === 'nobody', '⑨ …a key\'s archive, resume and wake grant, and its own job at a channel, have the machine asked on which it may run still; the list and the proposal do not; nobody is asked for one that has ended', told9);
  // …THE KEY OF A PARKED WAKE is read once a minute, of all of them in one moment behind a start of the hub: that reading asks nobody. The wake's own line has the machine asked, two at a time, but for the one its start would be on
  const parked9 = (keyed) => { let n = 0; const was = BOOT.askAwaited; BOOT.askAwaited = async () => { n++; }; mayRun9 = (k) => k === cid; try { const r = readers(keyed), k = r.keyOf(cid), asked = n; r.deadOf(cid); return `${k.sessionKey === `claude:${cid}` && k.groupsUnreadable === true} ${asked} ${n}`; } finally { mayRun9 = () => false; BOOT.askAwaited = was; } }, pk9 = parked9({}), pk9R = parked9({ keyed: 'keyOf: endedKeyOf' });
  ok(pk9 === 'true 0 1' && pk9R === 'true 1 2', '⑨ …the key of a parked wake is read with no ask of a machine; a judge of that one conversation has it asked (RED, read as a judge reads it: one ask for each parked wake, all in one moment)', { pk9, pk9R });
  ok(told9.MUTE === JOB && told9.JOBLESS === KEY.join(' + ') && told9.ROWS === [...KEY, LIST, PROPOSE, JOB].join(' + '), '⑨ RED three times (the judge asks nobody; its job\'s door does not say that it judges one; the rows of a list are asked for): «it may still run … ask again», for good, of one that ended there; or an ask of a machine for each row of a list', told9);
  // …at every later start of the hub that old record is awaited anew, and the end that came since is known by its kept record alone: later than the record (boot-restore `ranAt`, `awaitedSince`), it lets the conversation go; earlier, or where the record says no date, it does not
  const past9 = async (since, o = {}, ran = ENDED_AT) => { awaited9 = since; try { return await runs9(row(YARD, 'yard'), { place: { ...HERE9, ranAt: ran }, ...o }); } finally { awaited9 = 0; } }, SINCE9 = 'return since > 0 && p.ranAt > since;';
  const since9b = { later: await past9(ENDED_AT - 1), earlier: await past9(ENDED_AT), undated: await past9(0), unknown: await past9(ENDED_AT - 1, {}, 0), RED: await past9(ENDED_AT - 1, HUB_COPY(SINCE9, 'return false;', 'the kept end is not asked', 'kept-end-unasked')), ANY: await past9(ENDED_AT, HUB_COPY(SINCE9, 'return since > 0;', 'any kept end will do', 'any-kept-end')) };
  ok(words(since9b.later) === all(OUT, HIDES) && [since9b.earlier, since9b.undated, since9b.unknown].every((l) => words(l) === NEITHER && says(l, RUNS, NOWHERE)), '⑨ …it ran again after the record it is awaited by, and that end is kept: judged as a stopped one; an end from before that record, a record with no date, an end nobody can date: it may run still', since9b);
  ok(KEYS5.every((k) => since9b.RED[k][0] !== since9b.later[k][0]) && RUNS.test(since9b.RED[LIST][1]) && KEYS5.every((k) => since9b.ANY[k][0] === since9b.later[k][0]), '⑨ RED (the kept end is not asked, as it was): «it may still run» at every start of the hub, for good; RED (any kept end will do): judged as stopped by an end from before the run that is awaited', since9b);
  // …a key's archive and its resume read them too, each by itself, and are judged by what they say in the same call: here of one that ended on this hub, which the list's row says as well
  const reads9 = async (shape, mod = src('server/conversation-ops.js')) => { let in9 = false; const anew = (v, verb) => async (...a) => { in9 = false; return v[verb](...a); };   // (each verb begins before that read)
    const got = await six(shape, { place: () => (in9 ? HERE9 : UNREAD9), keptOf: async () => { in9 = true; return { cwd: worked, hostId: null, stoppedAt: ENDED_AT }; }, ops: { ...mod, automationVerbs: (o) => { const v = mod.automationVerbs(o); return { ...v, [KEY[0]]: anew(v, KEY[0]), [KEY[1]]: anew(v, KEY[1]) }; } } }); return `${got[KEY[0]][0]} | ${got[KEY[1]][0]}`; };
  const known9 = { of: await reads9(row(YARD, 'yard')), beside: await reads9(row(AFAR, 'far')), RED: await reads9(row(YARD, 'yard'), M9.load(OPS, anchored(text(OPS), 'if (d.askAnew || d.guessed) d = deadOf(target) || d;', 'if (d.guessed) d = deadOf(target) || d;', 'only a guess is asked again'), 'known-not-asked-again')) };
  ok(known9.of === `${OUT} | ${OUT}` && known9.beside === `${IN} | ${IN}` && known9.RED === `${UNREAD} | ${UNREAD}`, '⑨ …a key\'s archive and resume, each by itself, read them and are judged by its groups in the same call; RED (only one whose program is guessed is asked again): «try again in a moment» behind the very read that told', known9);
  // row B-6596: …AND THE BROWSER ITS JOB ASKS FOR is lent by the same judge: the hub's two seams and the door's own lines as they stand, up to the verdict over «everyone but the group» of a profile
  const MPW = src('server/mounts-plugins-wiring.js'), BP = src('browser-profiles.js'), LEND = 'src/routes/browser.js', FACTS9 = cut(ROUTES, 'function jobFactsOf(token,', '\n}\n', 'what the browser\'s door knows of a job');
  const ROAD9 = cut(WIRING, '    const roadOpenFor = (key) =>', '\n', 'may it run still'), LINE9 = cut(WIRING, "      tasksForSession: (s, id) => taskIdsFor(s, id),\n      lineageOf: (ids) =>", '\n', 'the parents, for the browser').split('\n')[1];
  const SEAMS9 = cut(WIRING, "      tasksForConversation: (cid, owner = null, key = '') =>", '\n', 'the groups of a stopped owner, for the browser') + cut(WIRING, '      ownerWhereOf: (cid, owner = null) =>', '\n', 'the machine of a stopped owner, for the browser');
  const WAS9 = { seams: 'tasksForConversation: (cid, owner = null) => { const tasks = getTasks ? getTasks() : null; return tasks ? stoppedOwnerTasks(tasks, cid, owner) : []; }, ownerWhereOf: (cid, owner = null) => stoppedOwnerWhere(cid, owner)' };   // the two seams as they were
  const lent = (shape, { job = 'made-here', of = MPW, seams = SEAMS9, facts = FACTS9, store = tasks, roads, line = LINE9, road = ROAD9 } = {}) => {
    const its = { ...JOBS.get(job), state: 'up' }, key = 'bk-00000009', wired = new Function('getTasks', 'openRoads', 'jobOwnerTasks', 'jobOwnerWhere', 'stoppedOwnerTasks', 'stoppedOwnerWhere', `${road}\nreturn {\n${seams}${seams.endsWith('\n') ? '' : ',\n'}${line}\n};`)(() => store, roads, of.jobOwnerTasks, of.jobOwnerWhere, of.stoppedOwnerTasks, of.stoppedOwnerWhere);
    const f = new Function('ctx', 'STATUS', 'require', `${facts}\nreturn jobFactsOf('jbt_${job}');`)({ activeSessions: new Map(), getJobs: () => ({ ready: true, jobByToken: () => its }), bindingsLookup: () => key, keeper: { jobHandleFor: () => key }, ...wired }, {}, createRequire(path.join(REPO, LEND)));
    if (f.refusal) return [`? ${f.refusal.code}`, f.refusal.error];
    const v = BP.mayAttach({ id: 'bp-9', label: 'Bank', grantUse: { to: shape.to, except: shape.except } }, f); return [v.code === 'groups_unreadable' ? `? ${v.cause || v.code}` : said(v), `${v.error || ''} · ${v.remedy || ''}`];
  };
  /** …where `place` = its last end as this hub knows it, `host` = the machine its row names, `holds` = is the list as new as that end; under SHAPES9 */
  const lends = async (place, host, holds, o = {}) => { seen(host); SESSIONS.listHolds = typeof holds === 'function' ? holds : () => holds; try { return await ended9(place, () => SHAPES9.map((shape) => lent(shape, o)[0]).join(' | ')); } finally { SESSIONS.listHolds = listHolds; } };
  const GONE10 = Array(3).fill('? remote_session').join(' | '), HOME = [OUT, IN, IN].join(' | '), NOT9 = (why) => [`? ${why}`, `? ${why}`, IN].join(' | '), HUB9 = (was, now, why, tag) => ({ of: M9.load(HUB, anchored(WIRING, was, now, why), tag) });
  const left9 = { now: await lends(THERE9, null, false), read: await lends(THERE9, 'm-2', true), RED: await lends(THERE9, null, false, WAS9) };
  ok(left9.now === GONE10 && left9.read === GONE10 && left9.RED === HOME, '⑨ a job made here asks for its browser, and its conversation ended on the other machine since: refused as that machine\'s, before the list is read again and after; RED (the seams as they were): lent by the folder it had here, to a member of the group of the folder there too', left9);
  const home10 = { now: await lends(SEEN9, null, true, { job: 'made-there' }), since: await lends(SEEN9, null, true, { job: 'made-since' }), RED: await lends(SEEN9, null, true, { job: 'made-there', ...WAS9 }) };
  ok(home10.now === HOME && home10.since === GONE10 && home10.RED === GONE10, '⑨ …a job made on the other machine, and its conversation came back and ended here, which this hub saw: judged here; a job made on that machine after that end is that machine\'s; RED (as they were): refused as another machine\'s for good', home10);
  // …after the next start its kept record alone tells of that end, which does not say that nothing ran there after it: refused still, and never as if that machine were known to be the last
  const again10 = async (place, o = {}) => { seen(null); return ended9(place, () => lent(SHAPES9[2], { job: 'made-there', ...o })); }, late10 = { now: await lends(HERE9, null, true, { job: 'made-there' }), two: await again10(HERE9), one: await again10(null), RED: await again10(HERE9, HUB9('return two ? {', 'return false ? {', 'a later end elsewhere is not said', 'two-unsaid')) };
  const NAMES_TWO = /names two machines for where it last worked/, RAN_THERE = /ran on another machine — its browser is that machine's/;
  ok(late10.now === GONE10 && NAMES_TWO.test(late10.two[1]) && /make this job again/.test(late10.two[1]) && !RAN_THERE.test(late10.two[1]) && RAN_THERE.test(late10.one[1]) && !NAMES_TWO.test(late10.one[1]) && RAN_THERE.test(late10.RED[1]), '⑨ …and once that end is known by its kept record alone: refused, and told that two machines are named and what helps; with no later end on record, that it ran on the other one; RED (the later end not said): «it ran on another machine», as if that were known', late10);
  // …after a start it may run still, where this hub has not brought it back yet: on a paired machine that has not answered, or here, its files not read
  const road10 = (done, ...keys) => ({ roads: () => ({ done, keys: new Set(keys), ids: new Set() }) }), its10 = async (o) => lends(HERE9, null, true, o), KEYLESS = { facts: anchored(FACTS9, 'job.owner || null, ownerKey)', 'job.owner || null)', 'the road is asked for nobody') };
  const dim10 = async (o) => { mayRun9 = (k) => k === cid; try { return await its10(o); } finally { mayRun9 = () => false; } }, FOR_LIFE = { road: anchored(ROAD9, 'return openRoads().keys.has(String(key));', 'const r = openRoads(); return !r.done || r.keys.has(String(key));', 'the browser waits for that read for good') };
  const run10 = { waits: await its10(road10(true, 'bk-00000009')), unknown: await dim10(road10(false)), slow: await its10(road10(false)), slowIts: await its10(road10(false, 'bk-00000009')), FOR_LIFE: await its10({ ...road10(false), ...FOR_LIFE }), breaks: await its10({ roads: () => { throw new Error('the roads broke off'); } }), closed: await its10(road10(true, 'bk-0000000a')), RED: await its10({ ...road10(true, 'bk-00000009'), seams: SEAMS9.replace('{ mayRun: roadOpenFor(key) }', '{}') }), KEYLESS: await its10({ ...road10(true, 'bk-00000009'), ...KEYLESS }) };
  ok([run10.waits, run10.unknown, run10.breaks].every((x) => x === NOT9('job_place_unread')) && run10.closed === HOME, '⑨ …its road back among the living is open, or not known: no answer of a stopped one is taken for it, and only a profile that names no group is lent; closed: judged here by its last end', run10);
  ok(run10.slow === HOME && run10.slowIts === NOT9('job_place_unread') && run10.FOR_LIFE === NOT9('job_place_unread'), '⑨ …the records were read only behind their bound: its browser goes by what they name, as a key\'s verbs do; RED (not known until they were read in time): the browser is refused «in a moment» for the hub\'s life', run10);
  ok(SEAMS9.includes('{ mayRun: roadOpenFor(key) }') && run10.RED === HOME && run10.KEYLESS === HOME, '⑨ RED (the road is not asked), RED (asked for no key): while it runs on the other machine, its job is lent the browser by the folder it had here', run10);
  // row B-0b2c: the judge itself asks whether it may run still, by the conversation (a record that names no browser's key); and one that this hub saw end since is a stopped one, though its machine never answers
  mayRun9 = (k) => k === cid; const may10 = { now: await its10(road10(true)) }; mayRun9 = () => false; may10.seen = await lends(SEEN9, null, true, road10(true, 'bk-00000009'));
  awaited9 = ENDED_AT - 1; may10.later = await lends({ ...HERE9, ranAt: ENDED_AT }, null, true, road10(true, 'bk-00000009')); awaited9 = ENDED_AT; may10.earlier = await lends({ ...HERE9, ranAt: ENDED_AT }, null, true, road10(true, 'bk-00000009')); awaited9 = 0;
  may10.RED = await lends(SEEN9, null, true, { ...road10(true, 'bk-00000009'), ...HUB9('const e = mayRun && !endSeen(cid) ?', 'const e = mayRun ?', 'that this hub saw it end is not asked for the browser', 'lent-end-unasked') });
  ok(may10.now === NOT9('job_place_unread') && may10.seen === HOME && may10.later === HOME && may10.earlier === NOT9('job_place_unread') && may10.RED === NOT9('job_place_unread'), '⑨ …the browser is judged so by the conversation too, where no key of its browser is on record; one that ended here since that start, or by its kept end since the record it is awaited by, is judged here; RED (not asked): «in a moment» for the hub\'s life', may10);
  // row B-7c5e: …and this judge has that machine asked as well, also where the road back of its window is open still: a machine that was silent as the hub started is asked by nobody else
  const lentAsks = async (may, place, o) => { let n = 0; const was = BOOT.askAwaited; BOOT.askAwaited = async (k) => { if (k === cid) n++; }; mayRun9 = (k) => may && k === cid; try { await lends(place, null, true, o); return n > 0 ? 'asked' : 'nobody'; } finally { mayRun9 = () => false; BOOT.askAwaited = was; } }, OPEN10 = road10(true, 'bk-00000009'), SHUT10 = road10(true);
  const ask10 = [await lentAsks(true, HERE9, SHUT10), await lentAsks(true, HERE9, OPEN10), await lentAsks(false, HERE9, SHUT10), await lentAsks(true, SEEN9, OPEN10)], askR10 = [await lentAsks(true, HERE9, { ...SHUT10, ...HUB9('endedGroupsOf(tasks, cid, owner, { asks: true });', 'endedGroupsOf(tasks, cid, owner);', 'the browser\'s judge does not say that it judges one', 'lent-asks-nobody') }), await lentAsks(true, HERE9, { ...OPEN10, ...HUB9('if (e.open) askedNow(cid);', '', 'nobody is asked while its road is open', 'open-road-asks-nobody') })];
  ok(ask10.join() === 'asked,asked,nobody,nobody' && askR10.join() === 'nobody,nobody', '⑨ …a job asks for its browser, and its conversation may run still on another machine: that machine is asked, with its road back open or closed; not once it has ended (RED twice, the ask taken out of either: the browser is refused «in a moment» for the hub\'s life)', { ask10, askR10 });
  const two10 = { now: await lends(SEEN9, 'm-2', true), RED: await lends(SEEN9, 'm-2', true, HUB9('return endedPastList(at) ? { ...where, hostId: null }', 'return false ? { ...where, hostId: null }', 'the row is the last word over a later end here', 'row-over-end')) };
  ok(two10.now === NOT9('job_two_machines') && two10.RED === GONE10, '⑨ …this hub saw it end here, and a newer list names the other machine: two machines, and its groups are not known; a profile that names no group is lent; RED (the row is the last word): refused as another machine\'s', two10);
  const HAND = tasks.create({ title: 'Hand crew', sessions: [`claude:${cid}`] }).id; seen('m-2'); SESSIONS.listHolds = () => true;
  try { two10.found = await ended9(SEEN9, () => [row(HAND, 'hand'), giveTo(HAND)].map((shape) => lent(shape)[0]).join(' | ')); } finally { SESSIONS.listHolds = listHolds; tasks.update(HAND, { archived: true }); }
  ok(two10.found === [OUT, IN].join(' | '), '⑨ …and a group that names the conversation itself counts whatever machine it was on: left out by it, and let in by it', two10);
  const wait10 = { older: await lends(HERE9, 'm-2', false), paused: await lends(HERE9, 'm-2', 'paused'), newer: await lends(HERE9, 'm-2', true), dim: await lends(UNREAD9, null, true) };
  const UNSAID = { facts: anchored(FACTS9, 'if (place && !groupsUnreadable) groupsUnreadable = place;', '', 'why its groups are not known is not handed on') };
  wait10.UNSAID = [await lends(UNREAD9, null, true, UNSAID), await lends(HERE9, 'm-2', false, UNSAID)].join(' / '); wait10.RED = await lends(UNREAD9, null, true, WAS9);
  ok(wait10.older === NOT9('job_place_unread') && wait10.paused === NOT9('conversation_list_paused') && wait10.newer === GONE10 && wait10.dim === NOT9('job_place_unread'), '⑨ …it ended here, and the list with the other machine\'s row is older than that: being read; with the hub\'s discovery paused: that is said; a list as new as that end is the later word. The records of the earlier boots not in memory yet: being read', wait10);
  ok(wait10.UNSAID === `${[IN, IN, IN].join(' | ')} / ${[IN, IN, IN].join(' | ')}` && wait10.RED === HOME, '⑨ RED (why is not handed on): «everyone but the group» lets its member in; RED (the seams as they were): judged by the folder here before it is known where it ended', wait10);
  // …and a start that never found it was closed here since: a list from between the two is older than that close, for the browser's own question of the machine too
  const tween10 = async (o) => lends({ ...HERE9, closedAt: SHUT9 }, 'm-2', (x) => x < SHUT9, o); wait10.between = await tween10(); wait10.BETWEEN = await tween10(HUB9('listHolds(at.closedAt || at.endedAt) !== true', 'listHolds(at.endedAt) !== true', 'the row is held against the run alone', 'lent-past-by-run'));
  ok(wait10.between === NOT9('job_place_unread') && wait10.BETWEEN === GONE10, '⑨ …and closed here since by a start that never found it, with a list from between the run and that close: being read; RED (held against the run\'s own end alone): refused as the other machine\'s', { now: wait10.between, RED: wait10.BETWEEN });
  const plain10 = async (o) => (await ended9(null, () => SHAPES9.map((shape) => lent(shape, o)[0]).join(' | '))), warm10 = SESSIONS.keptWarm, list10 = {};
  try { notRead(); for (const [k, says10] of [['unread', null], ['paused', 'paused']]) { SESSIONS.keptWarm = () => says10; list10[k] = await plain10({ job: 'told' }); } } finally { SESSIONS.keptWarm = warm10; }
  notListed(); list10.nowhere = await plain10({ job: 'old' }); listed(worked); list10.known = await plain10({ job: 'told' }); list10.store = await plain10({ job: 'told', store: null });
  // (two say it, the judge and the hub's own line for the parents: the copy has neither)
  list10.STORE = await plain10({ job: 'told', store: null, ...HUB9('inherited = null, unread = !tasks,', 'inherited = null, unread = false,', 'no store is no groups', 'no-store-no-groups'), line: anchored(LINE9, "if (!tasks) throw new Error('the Task Group store is not ready');", 'if (!tasks) return [];', 'no store is no parents') });
  // …an ask of the groups that breaks off while the hub's discovery is paused: nothing reads, and that is said
  const BREAKS = new Proxy({}, { get() { throw new Error('the groups broke off'); } }), broke10 = (of) => { notRead(); SESSIONS.keptWarm = () => 'paused'; try { const l = of.jobOwnerTasks(BREAKS, cid, JOBS.get('told').owner); return [l.length, l.keptUnread === true, l.keptPaused === true].join(); } finally { SESSIONS.keptWarm = warm10; listed(worked); } };
  list10.broke = await ended9(null, () => broke10(MPW)); list10.BROKE = await ended9(null, () => broke10(HUB9("row.paused ? mark('keptUnread', 'keptPaused') :", "false ? mark('keptUnread', 'keptPaused') :", 'the pause is not said', 'pause-unsaid').of));
  ok(list10.broke === '0,true,true' && list10.BROKE === '0,true,false', '⑨ …the ask of its groups breaks off while the hub\'s discovery is paused: the pause is said; RED (not said): «in a moment», and nothing reads', list10);
  ok(['unread', 'paused'].every((k) => list10[k] === [OUT, `? conversation_list_${k}`, IN].join(' | ')) && list10.nowhere === NOT9('job_folder_unknown') && list10.known === HOME, '⑨ …and what that road said before it still says: the list not read, or its reading paused, and only the group its job\'s record tells of is known; a folder nobody recorded; and one whose folder is known is judged by it', list10);
  ok(list10.store === NOT9('groups_unreadable') && list10.STORE === [IN, IN, IN].join(' | '), '⑨ …the Task Groups not there yet, as the hub starts: they cannot be read; RED (no store taken for no groups and no parents): «everyone but the group» lets its member in', list10);
  // …the two new reasons, in words that are true: at a profile, and at a saved login the job fills
  const BL9 = src('browser-login.js'), SITE = 'https://shop.example.test', fills = (cause) => BL9.fillVerdict({ tabOrigin: SITE, spec: BL9.parseVaultFillSpec('shop.example.test/password'), entries: [{ name: `web-login:${SITE}#made_up_user`, origin: SITE, user: 'made_up_user', owner: null }], grantRows: (r) => [{ door: BL9.DOOR, resource: r, ...row(YARD, 'yard') }], facts: { conversationKeys: [cid], groupIds: [], groupsUnreadable: cause }, vaultState: 'unlocked' }).error;
  const told10 = Object.fromEntries(['job_two_machines', 'job_place_unread'].map((cause) => { const r = BP.groupsUnreadableRefusal({ label: 'Bank', cause }); return [cause, [`${r.cause} ${r.error}; ${r.remedy}`, fills(cause)]]; })), SOON = /in a moment/;
  ok(told10.job_two_machines.every((w) => /names two machines for where it last worked/.test(w) && /will not change that/.test(w) && /a conversation that runs on this machine make this job again/.test(w) && !/resume that/.test(w) && !SOON.test(w)) && told10.job_place_unread.every((w) => /still reading where it last worked/.test(w) && SOON.test(w) && /if it repeats, tell the user/.test(w)), '⑨ …the job hears which: two machines, no «again in a moment», and what the person can do; or that it is still being read, and to ask again in a moment. The same at the web logins', told10);
  for (const id of ['made-here', 'made-there', 'made-since', 'undated']) JOBS.delete(id);

  // …WHICH PROGRAM IT IS OF, where no name, setting or group names it: its row of the list, else its kept record. Its record, its archived mark and its start stand under that name
  const NAME9 = 'conv-unnamed', CODEX9 = `codex:${NAME9}`, CLAUDE9 = `claude:${NAME9}`, MINE9 = { cwd: worked, hostId: null, stoppedAt: ENDED_AT };
  /** a key's archive, or its resume, of that one → what is archived (or whose resume rule is read) · whose kept record is read last · how often the list was asked. `onRead`, `onList` = what a read of the record, or of the list, brings into memory */
  const named9 = async ({ memory = null, onRead = null, onList = false, verb = KEY[0], ops = src('server/conversation-ops.js'), r = readers(), answered = true } = {}) => {
    let now = memory, last = null, lists = 0, v = null; const got = []; notListed(); BOOT.keptPlaceOf = (k) => (now && (now.unread || k === CODEX9) ? now : null);
    const verbs = ops.automationVerbs({ activeSessions: new Map(), ...hub.reach, deadOf: r.deadOf, endedGroups: r.endedGroups, listFacts, resumeLine: {}, isArchived: () => false, archive: (k) => { got.push(k); return { ok: true }; }, resumeRowOf: (b) => { got.push(b); return { resumeContinues: 'nothing', headless: true }; },
      resumeFactsOf: async (k) => { last = k; if (onRead) now = onRead; return { kept: k === CODEX9, cwd: null, hostId: null, goal: 'none', queue: 0, timerMark: null, mode: 'chat' }; }, listedRow: async () => { lists++; if (onList) SESSIONS._noteSweepFacts([[CODEX9, worked, null, 'codex', NAME9, NAME9]]); if (answered === null) throw new Error('the list broke off'); return { answered, row: null }; } });
    try { v = await verbs[verb]({ target: NAME9 }, { caller: { conversationId: asker, sessionKey: `claude:${asker}`, name: 'Manager' }, keyId: 'ak-0001', scopes: [], reach: () => ({ ok: true }) }); } finally { BOOT.keptPlaceOf = keptWas; seen(null); }
    return `${got.join()} · ${last} · ${lists}${answered === true ? '' : ` · ${v && v.code} ${/nothing was archived; ask again in a moment$/.test(String(v && v.why))}`}`;
  };
  const prog9 = { memory: await named9({ memory: MINE9 }), read: await named9({ memory: UNREAD9, onRead: MINE9 }), list: await named9({ onList: true }), nobody: await named9(), resume: await named9({ memory: UNREAD9, onRead: MINE9, verb: KEY[1] }) };
  ok(prog9.memory === `${CODEX9} · ${CODEX9} · 0` && prog9.read === `${CODEX9} · ${CODEX9} · 0` && prog9.list === `${CODEX9} · ${CODEX9} · 1` && prog9.resume.startsWith(`codex · ${CODEX9} · `) && prog9.nobody === `${CLAUDE9} · ${CLAUDE9} · 1`, '⑨ a conversation of another program than Claude, which no name, setting or group names: a key archives and resumes it under its own program\'s name, by its kept record (read then, where it was not in memory) or by the list read anew; one that neither names is taken for Claude\'s, as before', prog9);
  const GUESS9 = ['if (!f.s && d.guessed && !(seen.list && seen.list.answered === true)) return {', 'if (false) return {', 'the guess is taken'];
  const AS_WAS = M9.load(OPS, anchored(anchored(anchored(text(OPS), ...GUESS9), 'if (d.askAnew || d.guessed) d = deadOf(target) || d;', '', 'its program is not asked again'), 'if (d.guessed) { try {', 'if (false) { try {', 'its program is not asked again'), 'program-guessed'), NAMELESS9 = { r: readers({ ended: anchored(ENDED, 'if (!backend) { const row = keptOwnerRow(', 'if (false) { const row = keptOwnerRow(', 'neither names its program') }) };
  const PROG9 = { asked: await named9({ memory: UNREAD9, onRead: MINE9, ops: AS_WAS }), named: await named9({ memory: MINE9, ...NAMELESS9 }) };
  ok(PROG9.asked === `${CLAUDE9} · ${CLAUDE9} · 0` && PROG9.named === `${CLAUDE9} · ${CLAUDE9} · 1`, '⑨ RED (not asked again behind the read), RED (neither names its program, as it was): it is archived as one of Claude\'s, and its own kept record is never read', PROG9);
  // …the list did not answer (paused, past its bound, or broke off): which program it is of is not known, and no mark is written under a guessed name
  const mute9 = { late: await named9({ answered: false }), broke: await named9({ answered: null }), named: await named9({ memory: MINE9, answered: false }), RED: await named9({ answered: false, ops: M9.load(OPS, anchored(text(OPS), ...GUESS9), 'guess-archived') }) };
  ok([mute9.late, mute9.broke].every((x) => x === ` · ${CLAUDE9} · 1 · store_unread true`) && mute9.named === `${CODEX9} · ${CODEX9} · 0 · undefined false` && mute9.RED === `${CLAUDE9} · ${CLAUDE9} · 1 · undefined false`, '⑨ …the list does not answer: a key hears that its program is not known just now, and nothing is archived; one its kept record names asks no list; RED (the guess is taken): one of another program is «archived» under Claude\'s name, and stays listed', mute9);
  // …and the start for a delivery that waits asks by the same name: here whether it is archived, which is asked first
  const starts = async (mod = src('server/delivery-wake.js')) => { let now = UNREAD9; const got = []; notListed(); BOOT.keptPlaceOf = (k) => (now.unread || k === CODEX9 ? now : null); try { const w = mod.create({ resumeLine: {}, seams: { keyOf: readers().deadOf, factsOf: async () => { now = MINE9; return {}; }, isArchived: (k) => { got.push(k); return true; } }, log() { } }), r = await w.onEndedWake(NAME9, {}); return `${r.code} ${got.join()}`; } finally { BOOT.keptPlaceOf = keptWas; seen(null); } };
  const start9 = { now: await starts(), RED: await starts(M9.load(WAKE, anchored(text(WAKE), 'if (k && k.guessed) {', 'if (false) {', 'its program is not asked again'), 'wake-guessed')) };
  ok(start9.now === `archived ${CODEX9}` && start9.RED === `archived ${CLAUDE9}`, '⑨ …a delivery that waits for it, right after a start of the hub: its kept record is read, and its mark is looked up under its own program; RED (not asked again): under Claude\'s', start9);
  // …a disk that does not answer: the wait has a bound of its own, for it stands before the line; the wake stays owed. One that breaks off is said by its code in the journal, else by its kind
  const waits9 = async (factsOf, ...cuts) => { const lines = []; notListed(); BOOT.keptPlaceOf = () => UNREAD9; try { const mod = M9.load(WAKE, cuts.reduce((t, [a, b]) => anchored(t, a, b, 'the wait of a wake'), anchored(text(WAKE), 'RECORD_WAIT_MS = 20_000', 'RECORD_WAIT_MS = 20', 'the wait of a wake')), `wake-waits-${cuts.length}`);
    const w = mod.create({ resumeLine: {}, seams: { keyOf: readers().deadOf, factsOf, isArchived: () => true }, log: (l) => lines.push(l) }), end = new Promise((z) => setTimeout(() => z({ outcome: 'no answer' }), 400)), r = await Promise.race([w.onEndedWake(NAME9, {}), end]); return `${r.outcome} ${r.code || ''} · ${lines.map((l) => (/could not be read \((\w+)\)$/.exec(l) || [])[1]).join()}`; } finally { BOOT.keptPlaceOf = keptWas; seen(null); } };
  const hung = () => new Promise(() => { }), wait9 = { hung: await waits9(hung), broke: await waits9(async () => { throw Object.assign(new Error('the read broke off'), { code: 'EIO' }); }), bare: await waits9(async () => { throw new TypeError('a made-up sentence'); }), RED: await waits9(hung, ['await within(seams.factsOf(k.sessionKey), RECORD_WAIT_MS);', 'await seams.factsOf(k.sessionKey);']) };
  ok(wait9.hung === 'held held · NO_ANSWER' && wait9.broke === 'refused archived · EIO' && wait9.bare === 'refused archived · TypeError' && wait9.RED === 'no answer  · ', '⑨ …and where that record does not answer in time the wake stays owed, to be asked again, and no place in the line was taken; a read that breaks off is named in the journal, by its code or by the kind of the error; RED (no bound): it stands in flight with no end', wait9);
  // …and that memory is the hub's own: over a record from an earlier boot it says «not read yet», asks for the read, and then where it ended; and an end it sees itself is the later word at once
  const KEEPER = 'src/server/boot-restore.js', REAL9 = 'claude:conv-real9', keeper = async (Mod, tag, broke = false) => {
    const live = new Map(), from = Date.now(), OPSN = src('server/conversation-ops.js'), record9 = (n, id, host, stoppedAt) => fs.writeFileSync(path.join(in9('meta'), `cw-9-179360000000${n}.json.stopped`), JSON.stringify({ backend: 'claude', backendSessionId: id, claudeSessionId: id, cwd: worked, host, mode: 'chat', name: 'Kept', status: 'stopped', stoppedAt, stopReason: 'ended' }));
    const in9 = (n) => { const d = path.join(ROOT, `kept9-${tag}`, n); fs.mkdirSync(d, { recursive: true }); return d; }, none = () => { }, says9 = console.log;
    record9(0, 'conv-real9', 'm-2', ENDED_AT); record9(1, 'conv-same9', 'm-2', from + 20e3); record9(2, 'conv-next9', 'm-3', from + 600e3);
    Mod.create({ rootDir: path.join(ROOT, `kept9-${tag}`), PORT: 0, BUFFERS_DIR: in9('buffers'), META_DIR: in9('meta'), SOCKETS_DIR: in9('sockets'), DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: live, sessionCounterRef: { value: 0 }, attachToDtach: none, setupSessionPty: none, readSessionMeta: () => ({}), writeSessionMeta: none, deleteSessionMeta: none, broadcastToSession: none, broadcastActiveSessions: none, refreshWebuiPids: none, sbNoteServerOp: none, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: none });
    if (broke) {   // the folder's first listing fails (too many files open): what is asked right behind it, and what an ask of a moment later hears
      const real = fs.promises.readdir, meta = in9('meta'), warns = console.warn, said = []; let n = 0; fs.promises.readdir = async (d, ...a) => { if (d === meta && ++n === 1) throw Object.assign(new Error('too many open files'), { code: 'EMFILE' }); return real.call(fs.promises, d, ...a); };
      console.log = none; console.warn = (l) => said.push(String(l)); try { const one = Mod.keptPlaceOf(REAL9); await Mod.keptRecordOf(REAL9); const two = Mod.keptPlaceOf(REAL9); let p = two; for (let i = 0; i < 60 && p && p.unread; i++) { await new Promise((z) => setTimeout(z, 5)); p = Mod.keptPlaceOf(REAL9); } return [one, two, p, n, said.filter((l) => /could not be listed \(EMFILE\) — read again/.test(l)).length]; } finally { fs.promises.readdir = real; console.log = says9; console.warn = warns; }
    }
    const first = Mod.keptPlaceOf(REAL9); console.log = none; try { await Mod.keptRecordOf(REAL9); } finally { console.log = says9; } const kept = Mod.keptPlaceOf(REAL9);
    // the ends it sees itself: on this hub, behind that record; on the other machine, whose record is dated a moment later, and one that ended once more behind it; and a fork that waits, which shows its source's id
    const ends = (n, id, host, more = {}) => { const one = { backend: 'claude', claudeSessionId: id, cwd: worked, host, mode: 'chat', ...more }; live.set(`sess-9-${n}`, one); OPSN.noteRun(live, `sess-9-${n}`, one); live.delete(`sess-9-${n}`); const p = Mod.keptPlaceOf(`claude:${id}`); return p && [p.hostId, p.sure === true, p.stoppedAt >= from && p.stoppedAt <= Date.now()]; };
    return [JSON.stringify([first, kept, Mod.keptPlaceOf('claude:conv-nobody')]), JSON.stringify([ends(1, 'conv-real9', null), ends(2, 'conv-same9', 'm-2'), ends(3, 'conv-next9', 'm-2'), ends(4, 'conv-source9', 'm-2', { _forkRequested: true, _forkSourceId: 'conv-source9' })])];
  };
  const real9 = { now: await keeper(BOOT, 'now'), RED: await keeper(M9.load(KEEPER, anchored(text(KEEPER), '  if (!keptLoaded) loadKept();\n  return { unread: true };\n', '  return null;\n', 'what is not read yet is none'), 'unread-is-none'), 'red') };
  ok(real9.now[0] === JSON.stringify([UNREAD9, { cwd: worked, hostId: 'm-2', stoppedAt: ENDED_AT, ranAt: ENDED_AT }, null]) && real9.RED[0].startsWith('[null,'), '⑨ …that memory, with the hub\'s own keeper of these records: «not read yet» at first, then the folder, the machine and the time of that end, and none for one it never kept; RED (what is not read yet is none): an end elsewhere is «none is kept»', real9);
  const SOON_KEPT = anchored(text(KEEPER), 'const KEPT_AGAIN_MS = 5000;', 'const KEPT_AGAIN_MS = 20;', 'the time to the next read'), listed9 = { now: await keeper(M9.load(KEEPER, SOON_KEPT, 'listed-again'), 'broke', true), RED: await keeper(M9.load(KEEPER, anchored(SOON_KEPT, '  })().catch(keptAgain);', '  })().catch(() => { });', 'a listing that failed is the last'), 'listed-once'), 'broke-red', true) };
  ok(JSON.stringify(listed9.now) === JSON.stringify([UNREAD9, UNREAD9, { cwd: worked, hostId: 'm-2', stoppedAt: ENDED_AT, ranAt: ENDED_AT }, 2, 1]) && JSON.stringify(listed9.RED) === JSON.stringify([UNREAD9, UNREAD9, UNREAD9, 1, 0]), '⑨ …the first listing of that folder fails: «not read yet», the journal says it once, and a moment later an ask reads it again and is told; RED (as it was): «not read yet» until the hub\'s next start', listed9);
  const saw9 = { UNSEEN: (await keeper(M9.load(KEEPER, anchored(text(KEEPER), 'if (n && (!f ||', 'if (false && (!f ||', 'the ends the hub sees are not asked', 'ends-unseen')), 'unseen'))[1], LATER: (await keeper(M9.load(KEEPER, anchored(text(KEEPER), '<= n.at + SAME_END_MS', '<= n.at', 'the record of an end is taken for a later one', 'end-twice')), 'later'))[1] };
  ok(real9.now[1] === JSON.stringify([[null, true, true], ['m-2', true, true], ['m-3', false, false], null]), '⑨ …an end the hub sees itself is the last word at once, over the record of an earlier one, and over its own, dated a moment later; a record of a later end stands; a fork that waits for its first message ended nobody\'s conversation', real9.now[1]);
  ok(saw9.UNSEEN === JSON.stringify([['m-2', false, false], ['m-2', false, false], ['m-3', false, false], null]) && saw9.LATER === JSON.stringify([[null, true, true], ['m-2', false, false], ['m-3', false, false], null]), '⑨ RED (those ends are not asked): the record of an earlier end is the last word; RED (its record is taken for a later one): an end the hub saw is not sure', saw9);
  // …and that list is ONE (主开发 r17255): the same entry says where the conversation last worked and, machine by machine, which ended chat its unsent words stand under
  const oneList9 = (O) => { const live = new Map(), id = 'conv-one9', run = (k, host, mode, cwd, more = {}) => [k, { backend: 'claude', claudeSessionId: id, cwd, host, mode, ...more }], end = ([k, s], listed = true) => { if (listed) live.set(k, s); O.noteRun(live, k, s); live.delete(k); const p = O.endedPlaceOf(live, `claude:${id}`); return [p ? p.hostId : 'no word', O.lastChatOf(live, 'claude', 'm-2', id), O.lastChatOf(live, 'claude', null, id)]; };
    const early = run('run-a', null, 'chat', worked); return JSON.stringify([end(early), end(run('run-b', 'm-2', 'chat', '/far')), end(run('run-c', 'm-3', 'terminal', '/third')), end(early, false), end(run('run-d', 'm-2', 'chat', '/far', { _valuesNotKnown: true })), end(['cw-e', { claudeSessionId: null, mode: 'terminal', cwd: worked, _metaUnread: { sock: 'cw-e' } }]), end(['cw-f', { claudeSessionId: null, mode: 'terminal', cwd: worked, _metaUnread: { sock: 'cw-f', why: 'files', id: 'run-f', backend: 'claude', conv: id } }]), O.endedPlaceOf(live, `codex:${id}`)]); };
  const OPS9 = 'src/server/conversation-ops.js', ops9 = (was, now, why, tag) => oneList9(M9.load(OPS9, anchored(text(OPS9), was, now, why), tag)), rows9 = (...r) => JSON.stringify([...r, null]), A9 = [null, null, 'run-a'], B9 = ['m-2', 'run-b', 'run-a'], C9 = ['m-3', 'run-b', 'run-a'], D9 = ['m-2', 'run-d', 'run-a'], F9 = ['no word', 'run-d', 'run-a'], list9 = { now: oneList9(src('server/conversation-ops.js')),
    FORGOT: ops9('ends.get(k)?.chats || new Map()', 'new Map()', 'an end keeps nothing of the one before it', 'chats-forgotten'), LATE: ops9('own = session && activeSessions.get(id) === session ? ', 'own = session ? ', 'whoever speaks last is the last end', 'late-word'),
    SKIPPED: ops9('  noteEnd(activeSessions, id, session);', '  if (!runValuesOf(session)) return; noteEnd(activeSessions, id, session);', 'an end is noted only where its values are known', 'values-first'), STANDS: ops9('(unread ? unread.conv : addressableId(session))', '(unread ? null : addressableId(session))', 'an end of which only the conversation is known is none', 'old-word') };
  ok(list9.now === rows9(A9, B9, C9, C9, D9, D9, F9), '⑨ …one list says both: the machine of the last end, a terminal\'s too, and beside it each machine\'s last chat, which a terminal leaves as it is; a run met on another machine, of which nobody knows what it ran with, ended there all the same; the late word of a run that is listed no more is no end; a record nobody could read names no conversation, so nothing moves; a survivor whose files are still being read names its own, and the place noted before it is said no more, each machine\'s last chat is; another program\'s conversation of that id has none', list9.now);
  ok(list9.FORGOT === rows9(A9, ['m-2', 'run-b', null], ['m-3', null, null], ['m-3', null, null], ['m-2', 'run-d', null], ['m-2', 'run-d', null], ['no word', null, null]) && list9.LATE === rows9(A9, B9, C9, [null, 'run-b', 'run-a'], D9, D9, F9), '⑨ RED (an end keeps nothing of the one before it): no chat is found behind a terminal; RED (whoever speaks last is the last end): the place is the one of a run that was replaced', list9);
  ok(list9.SKIPPED === rows9(A9, B9, C9, C9, C9, C9, C9) && list9.STANDS === rows9(A9, B9, C9, C9, D9, D9, D9), '⑨ RED (an end is noted only where its values are known): the machine of the end before it is the last word, and called sure; RED (an end of which only the conversation is known is none): the machine of the end before it is called sure', list9);
  // …and none of the three places is taken as sure where a later one cannot be asked
  const breaksAt = async (n, o) => { let k = 0; const whole = tasks.memberIds; tasks.memberIds = function (...a) { if (++k === n) throw new Error('the store broke off'); return whole.apply(this, a); }; seen(null); try { const r = await wake(row(YARD, 'yard'), o); return [...r, k]; } finally { delete tasks.memberIds; } }, LEFT = { r: readers({ of: hubWith('} catch { groups = []; unread = true; folderUnknown = false; }', '} catch { }', 'the first reading stands', 'first-stands') }) };
  const cuts = [await breaksAt(2), await breaksAt(3)], CUTS = [await breaksAt(2, LEFT), await breaksAt(3, LEFT)];
  ok(cuts.every(([w, why, , k], i) => w === UNREAD && AGAIN.test(why) && !TWO_WORD.test(why) && k === i + 2) && CUTS.every(([w]) => w === IN), '⑨ …the second or the third place cannot be asked: its groups are not known, and the key hears «try again in a moment»; RED (what the first one said stands): a member of the group of this hub\'s folder is let in', { cuts, CUTS });
  // …nor is it «two machines» while one of them is still being read
  disk.held = []; const soon = at('soon9', 'x'), SOON9 = tasks.create({ title: 'Soon crew 9', ctx: [{ path: 'soon9', tags: ['discover'] }] }).id; JOBS.set('soon', { id: 'soon', owner: { conversation: { id: cid }, cwd: soon, hostId: 'm-2' } }); seen(null, soon); WIRED(tasks, cid); await tasks._mfacts.wait([['realpath', soon]], 60e3);
  const slowly = WIRED(tasks, cid); if (!slowly.groups.includes(GM.markReading(SOON9))) throw new Error(`NOT FORMED: the folder of a group of this hub is still being read (${JSON.stringify(slowly)})`);
  const ALL_READ = { r: readers({ of: hubWith("const read = late ? false : ", "const read = ", 'whether all were read is not asked', 'all-read') }) }, halfway = await wake(row(LANE, 'lane'), { job: 'soon' }), HALFWAY = await wake(row(LANE, 'lane'), { job: 'soon', ...ALL_READ }), handed9 = WIRED(tasks, cid, JOBS.get('soon').owner);
  ok(halfway[0] === UNREAD && AGAIN.test(halfway[1]) && !TWO_WORD.test(halfway[1]) && !GM.stillReading(handed9.groups) && handed9.folderUnknown === undefined && TWO_WORD.test(HALFWAY[1]), '⑨ …the folder of one of the places is still being read: the key hears «try again in a moment», and no mark of one group is handed on; RED (not asked): «two machines», and the read that comes would have told', { halfway, HALFWAY, handed9 });
  for (const go of disk.held.splice(0)) go(); disk.held = null; await settle(); for (let k = 0; k < 4; k++) { WIRED(tasks, cid, JOBS.get('soon').owner); await tasks._mfacts.settled(); }
  const readIt = await wake(row(LANE, 'lane'), { job: 'soon' }); ok(readIt[0] === UNREAD && TWO_WORD.test(readIt[1]) && !AGAIN.test(readIt[1]), '⑨ …read, and it is the two machines that differ: that is said now', readIt);
  JOBS.delete('soon'); JOBS.delete('far'); seen(null);

  // row B-34bd beside it: a resume gave the conversation another id, and the old one was opened again since, as a conversation of its own in a group of its own
  const ON = 'conv-on', HOLD = src('server/groups-hold.js'), WAKES = 'jobs.wakeGrant'; put('channel-reach', `account:${FEED}`, { to: [{ ...everyone, authority: 'draft' }] });
  const before9 = await channels.propose({ kind: 'agent', id: cid, name: null, groups: [], inheritedGroups: [], msgLevelFor: () => 'none' }, FEED, ROOM, { text: 'a draft filed before the change', why: 'x' }); if (!before9.ok || !before9.proposal) throw new Error(`NOT FORMED: a draft filed before the change: ${JSON.stringify(before9).slice(0, 300)}`);
  tasks.rekeyConversation(`claude:${cid}`, `claude:${ON}`).tell();
  const OWN = tasks.create({ title: 'Own crew', sessions: [`claude:${cid}`] }).id; JOBS.set('since', { id: 'since', owner: { conversation: { id: cid }, cwd: worked, hostId: null, madeAt: Date.now() + 1e3 } });   // «since»: made after the change, so by the one opened again
  SESSIONS._noteSweepFacts([cid, ON].map((c) => [`claude:${c}`, worked, null, 'claude', c, c])); HOLD.setOwnerNow(src('server/task-groups-wiring.js').ownerIn(tasks, activeSessions));   // as the store's wiring sets it
  try {
    if (tasks.ownerIdNow(cid) !== ON || tasks.ownerIdNow(cid, JOBS.get('since').owner) !== cid) throw new Error(`NOT FORMED: the job made before the change is the one's that went on, the job made after it the old id's (${tasks.ownerIdNow(cid)})`);
    // the job of the one that went on speaks for a draft that one filed under its new id (a draft is its author's by the id it was filed under)
    put('channel-reach', `account:${FEED}`, { to: [{ ...everyone, authority: 'draft' }] });
    const on = await channels.propose({ kind: 'agent', id: ON, name: null, groups: [], inheritedGroups: [], msgLevelFor: () => 'none' }, FEED, ROOM, { text: 'a draft filed under the new id', why: 'x' }); if (!on.ok || !on.proposal) throw new Error(`NOT FORMED: a draft of the one that went on: ${JSON.stringify(on).slice(0, 300)}`);
    const ONS = { paper: on.proposal.id }, today = await asked(row(OWN, 'own'), ONS), since = await asked(row(OWN, 'own'), { job: 'since' });
    ok(words(today) === [OUT, OUT, IN, HIDES, HIDES, IN].join(' | ') && words(since) === all(OUT, HIDES), '⑨ an id that was given on, opened again: a key that names it asks about the conversation that has it today, and is refused by ITS group; the job made before the change goes with the one that went on, the job made after it does not', { today, since });
    const FOLLOWED = await asked(row(OWN, 'own'), { ...ONS, r: readers({ of: hubWith('initialGroupIds: init, madeAt: Number.MAX_SAFE_INTEGER };', 'initialGroupIds: init, madeAt: 0 };', 'an id is followed for whoever asks', 'followed') }) });
    ok(words(FOLLOWED) === all(IN), '⑨ RED (the id followed for whoever asks): the key archives, resumes, lists and proposes a conversation of the group it leaves out', FOLLOWED);
    const itself = { to: [everyone], except: [{ kind: 'conversation', key: ON }] }, KEPT_ID = M9.load(WAKE, anchored(text(WAKE), 'owner = H.ownerNow(top);', 'owner = top.owner.conversation.id;', 'the job\'s conversation by the id it had'), 'kept-id');
    const byName = { told: await asked(itself), since: await asked(itself, { job: 'since' }), RED: await asked(itself, { wake: KEPT_ID }) }, wakes = Object.values(byName).map((r) => r[WAKES][0]);
    ok(wakes.join(' | ') === [OUT, IN, IN].join(' | '), '⑨ …left out by itself, after the change: its job\'s wake is refused, and the wake of the old id\'s is not; RED (asked by the id the job keeps): given', byName);
    // the other way round (row B-aaf5): the draft was filed BEFORE the change, under the id the job's record has too. Both are asked by what the conversation is called now, and they meet
    HOLD.setNames(HOLD.namesOver({ getTasks: () => tasks })); put('channel-reach', `account:${FEED}`, { to: [{ ...everyone, authority: 'draft' }] });   // (the ask for a rest goes by who may see the channel first: nobody is left out here)
    try {
      const door = async (verb, job, table = routes) => { const v = await send(`POST /api/agent/channels/proposals/:id/${verb}`, `jbt_${job}`, { params: { id: before9.proposal.id }, body: {}, table }); return `${v.status} ${(v.body || {}).code || 'done'}`; };
      const AS_KEPT = routesOf(M9.load(ROUTE, anchored(text(ROUTE), "(who.now ? Object.assign({ kind: 'agent', id: who.now, name: null,", "(who.now ? Object.assign({ kind: 'agent', id: who.cid, name: null,", 'the id the job keeps speaks'), 'as-kept')), KEPT = [await door('resend', 'told', AS_KEPT), await door('withdraw', 'told', AS_KEPT)];
      const other = [await door('resend', 'since'), await door('withdraw', 'since')], own9 = [await door('resend', 'told'), await door('withdraw', 'told')];
      ok(own9.join() === '409 rest-not-sent,200 done' && other.join() === '404 not-found,403 not-yours', '⑨ a draft filed before the change: the job made before it may ask for its rest (there is none yet) and takes it back, for the conversation that went on; the job of the old id, opened again, may neither', { own9, other });
      ok(KEPT.join() === '404 not-found,403 not-yours', '⑨ RED (asked by the id the job keeps): its own conversation\'s draft is another\'s to it', KEPT);
    } finally { HOLD.setNames(null); }
    // WHOSE GROUPS A JOB IS JUDGED BY (主开发 r16863): those of the conversation as it is called now, whichever id the job's record names it by: the one of its making («told»), or the
    // new one, written into it since (src/jobs.js followNames: «went»). Never those of the one that bears the id it was made under
    const HAND = tasks.create({ title: 'Hand crew', sessions: [`claude:${ON}`] }).id, moved = tasks.ownersNow([{ id: cid, at: 0 }])[0].at; JOBS.set('went', { id: 'went', owner: { conversation: { id: ON }, cwd: worked, hostId: null, namedAt: moved, was: [cid], wasAt: [moved] } });
    const two = async (shape, o = {}) => { const got = {}; for (const job of ['told', 'went']) { const r = await asked(shape, { ...ONS, ...o, job }); got[job] = `${r[WAKES][0]} · ${r[JOB][0]}`; } return got; }, of = (x, wake, job = wake) => Object.values(x).every((v) => v === `${wake} · ${job}`);
    const BORN = { wake: M9.load(WAKE, anchored(text(WAKE), 'ownerFactsOf({ now: owner, record: top.owner })', "ownerFactsOf({ now: require('../task-membership.js').ownerBorn(top.owner), record: top.owner })", 'its groups by the id the job was made under'), 'by-the-id-of-its-making'), table: routesOf(M9.load(ROUTE, anchored(text(ROUTE), '.endedGroupsOf(tasks, who.now, ', ".endedGroupsOf(tasks, who.job ? require('./task-membership.js').ownerBorn(who.job.owner) : who.cid, ", 'its groups by the id the job was made under'), 'by-the-id-of-its-making')) };
    const strange = { but: await two(row(OWN, 'own')), given: await two(giveTo(OWN)) }, STRANGE = { but: await two(row(OWN, 'own'), BORN), given: await two(giveTo(OWN), BORN) };
    ok(of(strange.but, IN) && of(strange.given, NO, HIDES), '⑨ the id the job was made under is another conversation\'s by now, in a group of its own: that group neither leaves the job out nor lets it in, at a key\'s wake and at a channel', strange);
    ok(of(STRANGE.but, OUT, HIDES) && of(STRANGE.given, IN), '⑨ RED (its groups by the id it was made under): judged by the stranger\'s group, both ways', STRANGE);
    const hand = { but: await two(row(HAND, 'hand')), given: await two(giveTo(HAND)) }, HANDS = { but: await two(row(HAND, 'hand'), BORN), given: await two(giveTo(HAND), BORN) };
    ok(of(hand.but, OUT, HIDES) && of(hand.given, IN), '⑨ …put into a group by hand under its new id, and stopped: that group leaves its job out, and what it was given lets it in', hand);
    ok(of(HANDS.but, IN) && of(HANDS.given, NO, HIDES), '⑨ RED (its groups by the id it was made under): the job of a member is let in where its group is left out', HANDS);
    // …and no list names it any more: its folder is the one its job recorded, for the one that went on as for one that never did
    notListed(); const UNKEPT = { wake: M9.load(WAKE, anchored(text(WAKE), 'record: top.owner })', "record: owner === require('../task-membership.js').ownerBorn(top.owner) ? top.owner : null })", 'the record of one that went on is dropped'), 'record-dropped'), table: routesOf(M9.load(ROUTE, anchored(text(ROUTE), '(who.job && who.job.owner) || null, {', "(who.job && who.now === require('./task-membership.js').ownerBorn(who.job.owner) && who.job.owner) || null, {", 'the record of one that went on is dropped'), 'record-dropped')) };
    const unlisted = { but: await two(row(YARD, 'yard')), given: await two(giveTo(YARD)) }, UNLISTED_ON = await two(giveTo(YARD), UNKEPT); SESSIONS._noteSweepFacts([cid, ON].map((c) => [`claude:${c}`, worked, null, 'claude', c, c]));
    ok(of(unlisted.but, OUT, HIDES) && of(unlisted.given, IN), '⑨ …stopped, and no list names it: judged by the folder its job recorded, left out by the group of that folder, and let in by what that group was given', unlisted);
    ok(of(UNLISTED_ON, UNREAD, HIDES), '⑨ RED (the record of one that went on is dropped): what was given to its own group refuses its job, for a folder the job knows', UNLISTED_ON);
    activeSessions.set('w-on', { ...session(9, 'on'), cwd: worked }); let runs; try { runs = { but: await two(row(HAND, 'hand')), given: await two(giveTo(HAND)), stranger: await two(row(OWN, 'own')) }; } finally { activeSessions.delete('w-on'); }
    ok(of(runs.but, OUT, HIDES) && of(runs.given, IN) && of(runs.stranger, IN), '⑨ …the same while it runs under its new id', runs);
    // what it is called cannot be asked at all (the store's answer throws, and is not held): said, as while the store is held, and nothing is judged or done under the id it was made under
    // (主开发 r16888): the first draft here is of the one that bears that id now
    const UNNAMED = /^which conversation this job belongs to is not known just now/, takeBack = async (table) => { const v = await send('POST /api/agent/channels/proposals/:id/withdraw', 'jbt_told', { params: { id: draft.proposal.id }, body: {}, table }); return [`${v.status} ${(v.body || {}).code || 'taken back'}`, String((v.body || {}).error || '')]; };
    const WAS = { wake: M9.load(WAKE, anchored(text(WAKE), 'unnamed = H.ownerUnread(top),', 'unnamed = H.held() ? H.ownerUnread(top) : null,', 'said only while the store is held'), 'held-alone'), table: routesOf(M9.load(ROUTE, anchored(anchored(text(ROUTE), "const lost = require('./server/groups-hold.js').ownerUnread(job); if (lost) { res.status(lost.status).json({ error: lost.error, code: lost.code }); return null; }   // row B-34bd: whose groups it speaks by", '   // row B-34bd: whose groups it speaks by', 'said only while the store is held'), "(who.now ? Object.assign({ kind: 'agent', id: who.now, name: null,", "(who.cid ? Object.assign({ kind: 'agent', id: who.now || who.cid, name: null,", 'the id of its making speaks'), 'held-alone')) };
    HOLD.setOwnerNow(() => { throw new Error('the store broke off'); }); let dim; try { const r = await asked(OPEN), back = await takeBack(); dim = { wake: r[WAKES], job: r[JOB], back, RED_WAKE: (await asked(OPEN, WAS))[WAKES], RED_BACK: await takeBack(WAS.table) }; } finally { HOLD.setOwnerNow(src('server/task-groups-wiring.js').ownerIn(tasks, activeSessions)); }
    ok(dim.wake[0] === UNREAD && dim.job[0] === '? 503 unavailable' && dim.back[0] === '503 unavailable' && [dim.wake, dim.job, dim.back].every(([, why]) => UNNAMED.test(why)), '⑨ …what it is called cannot be asked: a key\'s wake, its job at a channel and a draft it would take back are refused in one sentence, with nothing done', dim);
    ok(dim.RED_WAKE[0] === NO && dim.RED_BACK[0] === '200 taken back', '⑨ RED (said only while the store is held, as it was): the key hears that it does not reach the job, and the job takes back the draft of the conversation that bears the id it was made under', dim);
    // the list of groups held unread: what the id became is not known, and the key hears that, never «the key does not reach that job»
    HOLD.setOwnerNow(() => null); HOLD.setHeld(() => true); const ask = async (Mod) => { const v = await Mod.automationVerbs({ jobs: () => ({ ready: true, jobs: JOBS }), ownerFactsOf: readers().ownerFactsOf })[WAKES]({ job: 'told', grant: true }, { caller: { conversationId: asker }, keyId: 'ak-0001', reach: () => ({ ok: true }) }); return `${v.code}: ${v.why}`; };
    const dark = await ask(src('server/delivery-wake.js')), DARK = await ask(M9.load(WAKE, anchored(text(WAKE), "if (unnamed) return { ok: false, code: 'groups_unreadable', why: unnamed.error };", '', 'that it is not known is not said'), 'unsaid'));
    ok(/^groups_unreadable: which conversation this job belongs to is not known just now/.test(dark) && /^not_granted: the key does not reach/.test(DARK), '⑨ …the list of groups not read: the key hears that the job\'s conversation is not known just now; RED (not said): «the key does not reach that job»', { dark, DARK });
  } finally { HOLD.setOwnerNow(null); HOLD.setHeld(() => false); }
  notRead(); jobsEngine = null;
});

// ── ⑩ ────────────────────────────────────────────────────────────────────────
await section('⑩', async () => {
  const M10 = mutantCopies('caller-doors', REPO), ROUTE = 'src/agent-routes.js', READING = /may hold your own conversation is still being read.*; ask again in a moment/, ITS_JOB = /may hold the conversation this job belongs to is still being read.*; ask again in a moment/;   // whose group it is, never read as the id's that was asked for
  disk.held = []; const soon = path.join(ROOT, 'home', 'soon', 'x'); fs.mkdirSync(soon, { recursive: true });
  const SOON = tasks.create({ title: 'Soon crew', ctx: [{ path: 'soon', tags: ['discover'] }] }).id, listOf = (w) => tasks.memberIds({ sessionKey: `claude:${conv(PEOPLE[w])}`, cwd: activeSessions.get(PEOPLE[w]).cwd });
  activeSessions.get(PEOPLE.me).cwd = soon; activeSessions.get(PEOPLE.other).cwd = undefined; listOf('me'); await tasks._mfacts.wait([['realpath', soon]], 60e3);
  if (!listOf('me').includes(GM.markReading(SOON)) || GM.stillReading(listOf('other'))) throw new Error(`NOT FORMED: a group of one caller is still being read, none of the other's (${JSON.stringify([listOf('me'), listOf('other')])})`);
  put('channel-reach', `account:${FEED}`, {}); talk = { post() { }, resolveMember: (ref) => ({ ok: false, code: 'unreachable', error: `no agent session "${ref}" you can message` }), resolveTarget: (ref) => ({ ok: false, code: 'unreachable', error: `no agent session "${ref}" you can message` }) };
  /** what a caller hears: a channel that stands and one that does not, a conversation that stands and one that does not */
  const heard = async (who, table = routes) => {
    const token = activeSessions.get(PEOPLE[who]).agentToken, out = [];
    for (const c of [ROOM, 'no-such-room']) out.push(await send('GET /api/agent/channels/read', token, { query: { conv: `${FEED}/${c}` }, table }));
    for (const to of [conv(PEOPLE.mate), 'conv-nobody']) out.push(await send('POST /api/agent/msg/dispatch', token, { body: { to, text: 'a brief' }, table }));
    return out.map((r) => `${r.status} ${r.body && r.body.code}: ${r.body && r.body.error}`);
  };
  const me = await heard('me'), other = await heard('other'), asked2 = [conv(PEOPLE.mate), 'conv-nobody'], unnamed = me.slice(2).map((l, i) => l.split(asked2[i]).join('it'));   // the answer repeats the name that was asked for
  ok(me.every((l) => /^404 /.test(l) && READING.test(l)) && other.every((l) => /^404 /.test(l) && !/being read/.test(l)), '⑩ «not found» to a caller whose own group is still being read says so beside it; to a caller whose groups are read it is the plain word', { me, other });
  ok(me[0] === me[1] && unnamed[0] === unnamed[1] && unnamed[0] !== me[2], '⑩ …and it is the same for one that stands and one that does not, but for the name that was asked for: it tells of the caller alone', me);
  const mute = await heard('me', routesOf(M10.load(ROUTE, anchored(text(ROUTE), 'if (GM.stillReading(who.groups) && !(messages && who.stopped)) return', 'if (false) return', 'nothing is said beside it'), 'mute')));
  ok(mute.every((l) => /^404 /.test(l) && !/being read/.test(l)), '⑩ RED (nothing said beside it): the caller hears «not found» as if it were settled', mute);
  // the other answers that say «not found»: a file, a reaction, a recall; and a job that speaks for the conversation
  const others = async (who) => { const token = activeSessions.get(PEOPLE[who]).agentToken, conv_ = `${FEED}/${ROOM}`, out = []; for (const [route, ask] of [['GET /api/agent/channels/attachment', { query: { conv: conv_, msg: 'm1', id: 'a1' } }], ['POST /api/agent/channels/react', { body: { conv: conv_, msg: 'm1', key: 'rocket', op: 'add' } }], ['POST /api/agent/channels/recall', { body: { conv: conv_, msg: 'm1' } }]]) { const r = await send(route, token, ask); out.push(`${r.status} ${r.body && r.body.code}: ${r.body && r.body.error}`); } return out; };
  const mine = await others('me'), theirs = await others('other');
  ok(mine.every((l) => /^404 /.test(l) && READING.test(l)) && theirs.every((l) => /^404 /.test(l) && !/being read/.test(l)), '⑩ …a file, a reaction and a recall say it too', { mine, theirs });
  const jobAsks = async (who, table = routes) => { jobsEngine = { ready: true, jobByToken: (t) => (t === 'jbt_one' ? { id: 'one', owner: { conversation: { id: conv(PEOPLE[who]) } } } : null) }; const r = await send('POST /api/agent/channels/proposals/:id/resend', 'jbt_one', { params: { id: 'no-such-draft' }, body: {}, table }); jobsEngine = null; return `${r.status} ${r.body && r.body.code}: ${r.body && r.body.error}`; };
  const jobOf = { me: await jobAsks('me'), other: await jobAsks('other'), RED: await jobAsks('me', routesOf(M10.load(ROUTE, anchored(text(ROUTE), 'askedBy.set(res, who); return who;', 'return who;', 'a job is nobody\'s'), 'job-nobody'))) };
  ok(/^404 /.test(jobOf.me) && ITS_JOB.test(jobOf.me) && /^404 /.test(jobOf.other) && !/being read/.test(jobOf.other), '⑩ …and a job hears it by the conversation it speaks for', jobOf); ok(/^404 /.test(jobOf.RED) && !/being read/.test(jobOf.RED), '⑩ RED (a job is nobody\'s): it hears the plain word', jobOf.RED);
  // a job whose conversation is not running: a channel is judged by that conversation's groups, a message by none at all, so asking a message again brings nothing
  const SESSIONS = src('routes/sessions.js'), stoppedAsks = async (cwd, table = routes) => {
    SESSIONS._noteSweepFacts(cwd ? [['claude:conv-ended', cwd, null, 'claude', 'conv-ended', 'conv-ended']] : []); jobsEngine = { ready: true, jobByToken: (t) => (t === 'jbt_two' ? { id: 'two', owner: { conversation: { id: 'conv-ended' } } } : null) };
    const say = (r) => `${r.status} ${r.body && r.body.code}: ${r.body && r.body.error}`;
    try { return { channel: say(await send('POST /api/agent/channels/proposals/:id/resend', 'jbt_two', { params: { id: 'no-such-draft' }, body: {}, table })), message: say(await send('POST /api/agent/msg/send', 'jbt_two', { body: { to: 'conv-nobody', text: 'a word' }, table })) }; } finally { jobsEngine = null; SESSIONS._noteSweepFacts(null); }
  };
  const ended = { reading: await stoppedAsks(soon), lost: await stoppedAsks(null), RED: await stoppedAsks(soon, routesOf(M10.load(ROUTE, anchored(text(ROUTE), 'if (GM.stillReading(who.groups) && !(messages && who.stopped)) return', 'if (GM.stillReading(who.groups)) return', 'a message is taken for a channel'), 'message-as-channel'))) };
  ok(/^404 /.test(ended.reading.channel) && ITS_JOB.test(ended.reading.channel) && /^404 /.test(ended.lost.channel) && /this job's conversation is not running, and the folder the conversation worked in is not known here/.test(ended.lost.channel) && !/again/.test(ended.lost.channel), '⑩ a job whose conversation is not running hears at a channel what is not known: its group still being read, or its folder nowhere named', ended);
  // …and one this start may still bring back is not said to be stopped (row B-0b2c)
  const BOOT10 = src('server/boot-restore.js'), may0 = BOOT10.mayRunYet, away = async (table) => { BOOT10.mayRunYet = (k) => k === 'conv-ended'; try { return (await stoppedAsks(null, table)).channel; } finally { BOOT10.mayRunYet = may0; } };
  const runs10 = { now: await away(routes), RED: await away(routesOf(M10.load(ROUTE, anchored(text(ROUTE), "who.folderUnknown === 'running' ? 'of the conversation this job belongs to:'", "false ? 'of the conversation this job belongs to:'", 'it is said to be stopped'), 'said-stopped'))) };
  ok(/^404 /.test(runs10.now) && /of the conversation this job belongs to: VibeSpace has not brought back every/.test(runs10.now) && !/is not running/.test(runs10.now) && /is not running, and VibeSpace has not brought back/.test(runs10.RED), '⑩ …a job of a conversation that may still run hears that, never that it is stopped; RED (said as of a stopped one)', runs10);
  ok([ended.reading.message, ended.lost.message].every((l) => /^404 /.test(l) && !/being read|ask again|not known/.test(l)) && ITS_JOB.test(ended.RED.message), '⑩ …and at a message the plain word, for no read will let it through there; RED (told to ask again)', ended);
  for (const go of disk.held.splice(0)) go(); disk.held = null;
  for (let k = 0; k < 12 && GM.stillReading(listOf('me')); k++) { await tasks._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); }
  const after = await heard('me'); ok(listOf('me').includes(SOON) && after.every((l) => /^404 /.test(l) && !/being read/.test(l)), '⑩ …the folder read: the plain word again', after);
  talk = null;
});

// ── ⑪ ────────────────────────────────────────────────────────────────────────
await section('⑪', async () => {
  const M11 = mutantCopies('caller-now', REPO), ROUTE = 'src/agent-routes.js', SESSIONS = src('routes/sessions.js'), late = path.join(ROOT, 'home', 'late', 'x'); fs.mkdirSync(late, { recursive: true });
  const LATE = tasks.create({ title: 'Late crew', ctx: [{ path: 'late', tags: ['discover'] }] }).id, KEY = `claude:${conv(PEOPLE.asker)}`, token = activeSessions.get(PEOPLE.asker).agentToken, given = {};
  const inLate = () => tasks.memberIds({ sessionKey: 'claude:conv-late', cwd: late }); inLate(); for (let k = 0; k < 12 && GM.stillReading(inLate()); k++) { await tasks._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); }
  if (!inLate().includes(LATE) || GM.stillReading(inLate())) throw new Error(`NOT FORMED: the stopped conversation is of the group by its folder (${JSON.stringify(inLate())})`);
  /** what the routes of `table` hand the engine as «who proposes» at each of the three verbs, and its groups before and after `leave()` */
  const handed = async (verb, ask, join, leave) => {
    const real = channels[verb]; let by = null; channels[verb] = async (...a) => { by = verb === 'resendRest' ? a[1].ctx : a[0]; return { ok: false, code: 'not-found', error: 'the stand-in' }; };
    try { join(); await ask(); const came = by && by.groups, now = by && typeof by.groupsNow === 'function' ? by.groupsNow : () => ({ groups: by && by.groups }), reach = () => { const as = { ...by, ...now() }; return as.msgLevelFor ? as.msgLevelFor(conv(PEOPLE.mate)) : null; }, before = now().groups, near = reach(); leave(); const x = now(); return { came, before, after: x.groups, unread: x.groupsUnreadable === true, reach: [near, reach()] }; } finally { channels[verb] = real; }
  };
  const roads = async (table) => {
    const MATE = `claude:${conv(PEOPLE.mate)}`; tasks.bind(LATE, MATE);
    const join = () => tasks.bind(LATE, KEY), leave = () => tasks.unbind(LATE, KEY), listed = (rows) => SESSIONS._noteSweepFacts(rows);
    jobsEngine = { ready: true, jobByToken: (t) => (t === 'jbt_late' ? { id: 'late', owner: { conversation: { id: 'conv-late' } } } : null) };
    try {
      return { reply: await handed('propose', () => send('POST /api/agent/channels/reply', token, { body: { conv: `${FEED}/${ROOM}`, text: 'a word' }, table }), join, leave),
        compose: await handed('compose', () => send('POST /api/agent/channels/compose', token, { body: { account: FEED, to: 'a@example.com', text: 'a word' }, table }), join, leave),
        job: await handed('resendRest', () => send('POST /api/agent/channels/proposals/:id/resend', 'jbt_late', { params: { id: 'a-draft' }, body: {}, table }), () => listed([['claude:conv-late', late, null, 'claude', 'conv-late', 'conv-late']]), () => listed([])) };
    } finally { jobsEngine = null; SESSIONS._noteSweepFacts(null); tasks.unbind(LATE, KEY); tasks.unbind(LATE, MATE); }
  };
  const has = (l) => Array.isArray(l) && l.includes(LATE), follows = (x) => has(x.came) && has(x.before) && !has(x.after), keeps = (x) => has(x.came) && has(x.before) && has(x.after);
  const now = await roads(routes);
  ok(follows(now.reply) && follows(now.compose), '⑪ a reply and a new message: a conversation taken out of its Task Group behind the request is of it no more when the engine asks again', now);
  const NEAR = ['messageable', 'none'], REACH = ', ...(p.msgLevelFor ? { msgLevelFor: p.msgLevelFor } : {})', kept = await roads(routesOf(M11.load(ROUTE, anchored(text(ROUTE), REACH, '', 'the reach it came with'), 'reach')));
  ok([now.reply, now.compose].every((x) => x.reach.join() === NEAR.join()) && [kept.reply, kept.compose].every((x) => follows(x) && x.reach.join() === 'messageable,messageable'), '⑪ …and whom it may write to by that group, another conversation of it, it reaches no more; RED (its groups alone are asked again): it does', { now, kept });
  ok(follows(now.job) && now.job.unread, '⑪ …and a job whose conversation is not running: the folder it worked in no longer known, its groups are «not known», never the ones it came with', now.job);
  const LIVE = 'groupsNow: () => groupsOfPrincipal(channelPrincipal(s, id)),', ENDED = ', { groupsNow: () => groupsOfPrincipal(callerChannelPrincipal(who)) }';
  const RED = { live: await roads(routesOf(M11.load(ROUTE, anchored(text(ROUTE), LIVE, '', 'a session brings nothing to ask'), 'live'))), ended: await roads(routesOf(M11.load(ROUTE, anchored(text(ROUTE), ENDED, '', 'a job of a stopped one brings nothing to ask'), 'ended'))) };
  ok(keeps(RED.live.reply) && keeps(RED.live.compose) && follows(RED.live.job) && keeps(RED.ended.job) && follows(RED.ended.reply), '⑪ RED (each brings the groups it came with alone): they stand, whatever became of the membership', RED);
});

// ── the caller of an automation key, asked again long after its call (主开发 r16921) ──
{
  archive([]); const c = hub.sessionCallerOf(activeSessions.get(PEOPLE.mate).agentToken), was = c.again().groups.includes(C); tasks.unbind(C, 'claude:conv-mate'); const by = c.again(); tasks.bind(C, 'claude:conv-mate');
  ok(was && by.conversationId === 'conv-mate' && !by.groups.includes(C) && !by.groupsUnreadable && c.groups.includes(C), 'the caller of a key can be asked again: it is in the groups it is in by then, where what was taken at the call still names the one it has left', { by: by.groups, call: c.groups });
  // …and it is the conversation that asked: its window may show the next one by then, after a «/clear» (主开发 r17863). By what it is called at that time and where it worked at the call, whether it runs elsewhere or not
  const later = (h) => { const s = activeSessions.get(PEOPLE.mate), had = [s.claudeSessionId, s.cwd], asks = [], q = h.sessionCallerOf(s.agentToken), short = (a) => [a.conversationId, a.sessionKey, a.name, a.groups.join(), a.groupsUnreadable === true]; s.claudeSessionId = s.backendSessionId = 'conv-next'; s.cwd = '/elsewhere';
    try { CALLS.names = (list) => { asks.push(...list.map((x) => `${x.id} ${x.at === q.askedAt && x.at > 0}`)); return list.map((x) => ({ id: x.id })); }; CALLS.ended = (cid, at) => { asks.push(`${cid} in ${at.cwd === had[1] ? 'its folder' : at.cwd}`); return { groups: [C], inherited: [P] }; }; const stopped = short(q.again());
      CALLS.live = (cid) => (cid === 'conv-copy' ? { groups: [P], inherited: [] } : null); CALLS.names = (list) => list.map(() => ({ id: 'conv-copy' })); const copy = short(q.again()); CALLS.names = () => null; const unsaid = short(q.again()); return { asks, stopped, copy, unsaid }; }
    finally { s.claudeSessionId = s.backendSessionId = had[0]; s.cwd = had[1]; Object.assign(CALLS, { names: (list) => list.map((x) => ({ id: x.id })), live: () => null, ended: () => null }); } };
  const lt = later(hub), NEXT_ONE = 'conv-next', red = later(hubOver(tasks, activeSessions, ROUTES, anchored(WIRING, "again: () => require('./stored-by.js').askerNow((list) => openedNamesNow.owners(list), asked, facts, (now) => liveFactsOf(now) || endedKeyOf(now, place)) };", 'again: facts };', 'whatever-its-window-shows')));
  ok(JSON.stringify(lt.asks) === JSON.stringify(['conv-mate true', 'conv-mate in its folder']) && JSON.stringify(lt.stopped) === JSON.stringify(['conv-mate', 'claude:conv-mate', 'Conversation mate', C, false]) && JSON.stringify(lt.copy.slice(0, 2).concat(lt.copy.slice(3))) === JSON.stringify(['conv-copy', 'claude:conv-copy', P, false]) && lt.unsaid[0] === 'conv-mate' && lt.unsaid[4] === true, 'its window shows another conversation by then: it is still the one that asked, with its own groups, or the copy a person resumed it as; where nobody can say what it is called now, its groups are not known', lt);
  ok([red.stopped, red.copy, red.unsaid].every((x) => x[0] === NEXT_ONE), 'RED (whatever its window shows): the next conversation, which asked for nothing, stands for it', red);
  // …once it has ended, the groups its window was started in count for it only where that start began it: one brought back there is of none of them by that
  const began = (h, older) => { const s = activeSessions.get(PEOPLE.mate), had = [s.claudeSessionId, s._initialGroupIds, s._begunNot]; let got = null; s._initialGroupIds = [C]; if (older) s._begunNot = { id: 'conv-mate', is: 'older', why: '', groups: [C] };
    try { const q = h.sessionCallerOf(s.agentToken); s.claudeSessionId = s.backendSessionId = NEXT_ONE; CALLS.ended = (cid, at) => { got = at.initialGroupIds; return { groups: [], inherited: [] }; }; q.again(); return [...(got || ['never asked'])].join(); }
    finally { s.claudeSessionId = s.backendSessionId = had[0]; s._initialGroupIds = had[1]; s._begunNot = had[2]; CALLS.ended = () => null; } };
  const bare = hubOver(tasks, activeSessions, ROUTES, anchored(WIRING, "initialGroupIds: require('../claude-lock-capture.js').startGroupsCounted(s), madeAt: asked.at }", 'initialGroupIds: s._initialGroupIds, madeAt: asked.at }', 'its-start-whoever-it-is'));
  ok(began(hub, false) === C && began(hub, true) === '' && began(bare, true) === C, 'one that has ended by then is judged with the groups of its start where that start began it, and an older one that was brought back there without them; RED (the start as it was asked for): the older one is counted in', [began(hub, false), began(hub, true), began(bare, true)]);
}

for (const end of ends) { try { await end(); } catch (e) { ok(false, 'each engine ends', String(e && e.message)); } }
report();
