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
//   ⑦ a channel's message while the archived group's folder is being read: the wake is kept and lands by itself when the read says «not of it»,
//     never when it is; a hit that waits is not tidied away
//   ⑧ an ENDED conversation of an archived group, and an automation key that reaches: left out, never «of no group»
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
const SERVER = text('server.js'), WIRING = text('src/server/mounts-plugins-wiring.js'), ROUTES = text('src/routes/browser.js');
/** the piece of `of` from `head` to the first `tail` after it, both in it; `head` stands once */
function cut(of, head, tail, what) {
  const at = of.indexOf(head), end = at < 0 ? -1 : of.indexOf(tail, at + head.length);
  if (at < 0 || of.indexOf(head, at + 1) >= 0 || end < 0) throw new Error(`NOT FORMED: ${what} stands once in the hub's text (${at < 0 ? 'its head is gone' : end < 0 ? 'its end is gone' : 'its head stands twice'})`);
  return of.slice(at, end + tail.length);
}
/** what server.js hands the door whose membership reader is named `word`: its `groupsOf` and `lineageOf`, as fields */
function handedTo(word) {
  const at = SERVER.indexOf(`tasks.groupIdsForGrant(a, '${word}')`), head = SERVER.lastIndexOf('groupsOf: (s, id) =>', at), tail = '.inherited', end = SERVER.indexOf(tail, at);
  const got = at < 0 || head < 0 || end < 0 ? '' : SERVER.slice(head, end + tail.length);
  if (!got || got.split('groupsOf:').length !== 2 || got.split('lineageOf:').length !== 2) throw new Error(`NOT FORMED: server.js hands the ${word} door its groups and the groups above them`);
  return `{ ${got} }`;
}
/** the hub's readers over THIS group store and THESE conversations */
const hubOver = (tasks, activeSessions) => new Function('tasks', 'activeSessions', 'require', 'sameToken', `
  const getTasks = () => tasks, grantBindings = null;
  ${cut(SERVER, 'function sessionStatusKey(session, id) {\n', '\n}\n', 'the key a conversation has in the group store')}
  ${cut(WIRING, 'const grantMemberIds = (tasks, a, reader) =>', '\n', 'the one membership reader of the wiring')}
  ${cut(WIRING, 'const conversationKeysIn = (activeSessions, bindings) =>', '\n};\n', 'how a browser key finds its conversation')}
  ${cut(WIRING, 'const vaultUseFacts = (caller) => {\n', '\n};\n', 'what the vault is told of a caller')}
  ${cut(WIRING, 'const automationGroupsRead = (s, id) =>', '\n', 'the groups an automation key\'s door reads')}
  ${cut(WIRING, 'const automationGroupsStrict = (s, id) =>', '\n', 'the same, for the conversation acted on')}
  ${cut(WIRING, 'const sessionCallerOf = (token) =>', '} return null; };', 'the caller of an automation key')}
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
  const loginFacts = (f) => { ${cut(ROUTES, '    const facts = { conversationKeys: Array.isArray(f.conversationKeys)', '\n', 'what a saved login\'s fill is judged by')} return facts; };
  return { sessionStatusKey, vaultUseFacts, sessionCallerOf, reach, keeper, loginFacts: (id) => loginFacts(sessionFacts(id)),
    exit: ${handedTo('exit')}, window: ${handedTo('window')}, connection: ${handedTo('connection')} };`)(tasks, activeSessions, createRequire(path.join(REPO, 'src/server/mounts-plugins-wiring.js')), src('pairing-token.js').sameToken);

// ── THE SCENE ────────────────────────────────────────────────────────────────
// P above C. ME is of C and of an open group that nobody archives; OTHER of the open group alone; MATE of C alone; ASKER of none.
const PEOPLE = { me: 'w1', other: 'w2', mate: 'w3', asker: 'w4' };
const session = (n, word) => ({ claudeSessionId: `conv-${word}`, backendSessionId: `conv-${word}`, backend: 'claude', name: `Conversation ${word}`, agentToken: `vsst_${word}`, _browserKey: `bk-0000a00${n}`, mode: 'chat' });
const activeSessions = new Map([['w1', session(1, 'me')], ['w2', session(2, 'other')], ['w3', session(3, 'mate')], ['w4', session(4, 'asker')]]);
const conv = (id) => activeSessions.get(id).claudeSessionId;
const grants = GS.install(GS.create({ memory: true }));   // installed: the message list reads the hub's one store
/** the hub's reader of file facts; ⑥ and ⑦ hold its answers back */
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
const connections = src('server/connection-door.js').create({ activeSessions, getStore: () => ({ readable: () => true, get: (id) => ({ id, label: 'Gate', lastReading: null }) }), getGrants: () => grants, serverSetting: (k) => k === 'connections.cliLogins', env: {}, log: quiet, ...hub.connection });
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
/** what the wiring knows of a conversation that ended: its own function, as it stands in `W` */
const endedOver = (W) => new Function('getTasks', 'persistenceRouter', `${cut(W, 'function endedKeyOf(target) {\n', '\n}\n', 'what the hub knows of an ended conversation')}\nreturn endedKeyOf;`)(() => tasks, null);
const shelf = [], automationOf = (dir, deadOf) => src('server/automation-engine.js').create({ dataDir: sub(dir), vault, grants, groupNameOf: nameOf, verbs: src('server/conversation-ops.js').automationVerbs({ activeSessions, ...hub.reach, deadOf, archive: (k) => { shelf.push(k); return { ok: true }; }, ops: { conversationStatus: () => ({ ok: true, state: 'idle' }) } }) });
const automation = automationOf('keys', endedOver(WIRING));
/** a key of its own for each row: `subjects` may use it, `more` = how far it reaches, whom each leaves out */
function keyFor(name, subjects, more, scope = STATUS, engine = automation) {
  const k = engine.mint({ name, scopes: [scope], limits: LIMITS, by: 'user' }); if (!k.ok) throw new Error(`the key is made: ${k.code}`);
  const { reachExcept = null, ...grant } = more, a = engine.grant(k.key.id, subjects, { by: 'user', ...grant }); if (!a.ok) throw new Error(`the key is given: ${a.code} ${a.why || a.error || ''}`);
  if (reachExcept) { const x = engine.setExcept(a.added[0].id, { reachExcept }); if (!x.ok) throw new Error(`the key's reach leaves out: ${x.code} ${x.why || x.error || ''}`); }
  return k.key.id;
}
const GONE = AbortSignal.abort();   // the caller does not wait for a card: a key that is not given answers at once
const useKey = async (key, by, target) => said(await automation.use({ caller: hub.sessionCallerOf(activeSessions.get(by).agentToken), verb: STATUS, args: { target: conv(target) }, want: key, signal: GONE }));
const FEED = 'fake-poll', ROOM = 'fake-poll-ops';
const channels = src('server/channels-engine.js').create({ dataDir: sub('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast() { }, log: quiet, grants, serverSetting: () => undefined, channelsHeldRetry: { firstMs: 5, maxMs: 10 },
  userTodos: { add: () => ({ id: 't' }), get: () => null, setStatus() { } }, deliver: { async deliverToConversation() { return { ok: true, lane: 'message' }; }, stashFor() { } }, liveSessions: roster.build, lineageOf: hub.exit.lineageOf });
ends.push(() => channels.stop());
await channels.pass(FEED, { force: true }); await channels.refresh(FEED, ROOM); await channels.pass(FEED, { force: true });
const watchers = src('server/channels-grants.js').create({ grants });
const routes = {}, keepRoute = (verb) => (p, ...h) => { routes[`${verb} ${p}`] = h[h.length - 1]; };
src('agent-routes.js').setupAgentRoutes({ app: { get: keepRoute('GET'), post: keepRoute('POST'), put() { }, patch() { }, delete() { }, use() { } }, activeSessions, tasks, sessionStatusKey: hub.sessionStatusKey, serverSetting: () => undefined, integrationEnabled: () => true,
  sessionStatus: { consumeNotices: () => [], pendingNotices: () => [], get: () => null, rekey() { } }, SessionStatusManager: { renderNotices: () => '' }, userTodos: {}, scheduleCtxSync() { }, remoteCtxBaseFor: () => null, readUserState: () => ({}), getJobs: () => null, deliver: null, getChannels: () => channels });
/** one request of the conversation `by` at an agent route → { status, body } */
const request = (route, by, query = {}) => new Promise((resolve, reject) => {
  const res = { statusCode: 200, on() { }, setHeader() { }, status(n) { res.statusCode = n; return res; }, json(body) { resolve({ status: res.statusCode, body }); return res; } };
  Promise.resolve().then(() => routes[route]({ headers: { authorization: `Bearer ${activeSessions.get(by).agentToken}` }, query, body: null, on() { } }, res)).catch(reject);
});
const peersOf = async (by) => { const r = await request('GET /api/agent/msg/peers', by); if (!Array.isArray(r.body && r.body.peers)) throw new Error(`the message list answers: ${r.status}`); return r.body.peers.map((p) => p.name); };

let key = null;
const OUTSIDE = 'a parent never opens a group to outsiders: this door reads own groups alone';
const UNHANDED = 'an open gap, as old as the release: this door is handed no group above, so one that is left out does not keep out the conversations of the groups under it (named in docs/kb-features.md)';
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
  // the resource is a group, and only its own row opens it: «but C» is the open group shown to all but C's, «to C» is C shown itself
  'group-visibility': {
    hides: true, notYet: { butP: UNHANDED, toP: OUTSIDE },
    form: (s) => { put('group-visibility', OPEN, s.key === 'butC' ? { to: [{ ...g(OPEN), level: 'visible' }], except: s.except } : {}); put('group-visibility', C, s.key === 'toC' ? { to: [{ ...g(C), level: 'visible' }] } : {}); },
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
ok(cells === Object.keys(DOORS).length * SHAPES.length * STATES.length - skipped.length * STATES.length && skipped.length === 2, `② ${cells} cells asked at ${Object.keys(DOORS).length} doors; ${skipped.length} rows are no row of their door`, skipped);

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
  const row = (id, name) => ({ key: name, words: name, to: [everyone], except: [g(id)] }), shapeFor = (door, id, name) => (door === 'group-visibility' ? { ...row(id, name), key: 'butC' } : row(id, name));
  const held = [], open = [], beside = [], then = [];
  for (const [door, d] of Object.entries(DOORS)) {
    try {
      d.form(shapeFor(door, FAR, 'far')); const me = await d.ask(PEOPLE.me), other = await d.ask(PEOPLE.other);
      if (d.hides ? me !== HIDES : !/^\? .*(unread|cannot be read|could not be read)/.test(me)) held.push(`${door}: ${me}`);
      if (other !== IN) beside.push(`${door}: ${other}`);
      d.form(shapeFor(door, QUIET, 'quiet')); const free = await d.ask(PEOPLE.me); if (free !== IN) open.push(`${door}: ${free}`);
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
  const DEAFX = exitOf(M6.load('src/exit-proxy.js', anchored(text('src/exit-proxy.js'), ' else if (GM.stillReading(groupIds)) unread = true;', '', 'an exit does not know the word'), 'exit-deaf')), out6 = lent(exit), redx = lent(DEAFX); DEAFX.rejudgeAll('conversation-ended', { goneSessions: [PEOPLE.other] });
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
  for (const [door, d] of Object.entries(DOORS)) { try { d.form(shapeFor(door, FAR, 'far, read')); const me = await d.ask(PEOPLE.me); if (me !== (d.hides ? HIDES : OUT)) then.push(`${door}: ${me}`); } catch (e) { then.push(`NOT FORMED, ${door}: ${String(e && e.message)}`); } }
  ok(then.length === 0, `⑥ the folder read: left out at each door, and the ${Object.keys(DOORS).length - mute} that give a reason say so`, then);
  put('browser-profile', PROFILE, OF_FAR); const ended = exit.rejudgeAll('task-groups'), gone = kept6.k.rejudgeAll('task-groups-changed');
  ok(ended.stopped.map((e) => e.sessionId).join() === PEOPLE.me && exit._unreadSince.size === 0 && gone.detached.map((x) => x.browserKey).join() === bk && gone.undecided.length === 0, '⑥ …and the read ends what was held on it: the exit, its clock, the browser; the other conversation keeps its exit', { ended: ended.stopped, clocks: exit._unreadSince.size, gone });
  exit.rejudgeAll('conversation-ended', { goneSessions: [PEOPLE.other] });
}

// ── ⑦ ────────────────────────────────────────────────────────────────────────
{
  const { createChannelRegistry } = src('channels/index.js'), FAKE = src('channels/fake.js'), { UserTodoManager } = src('user-todos.js'), M7 = mutantCopies('archived-wakes', REPO), ENGINE = 'src/server/channels-engine.js', ROSTER = 'src/server/roster-pass.js', LOOK = '(x.groupsUnread || x.groupsReading)';
  let nth = 0;
  /** «all agents but the crew» are woken by one room, and the crew is ARCHIVED; a message comes while the crew's folder is being read, and then it is
   *  read. `member`: the crew's folder is the one the conversation works in (else the folder of that name beside the notes is, which the row means
   *  first). `tidy`: a hit of the conversation waits in the room, and the watch is saved again while the folder is being read */
  const wakes = async (member, { ROS = src('server/roster-pass.js'), ENG = src('server/channels-engine.js'), tidy = false } = {}) => {
    const dir = sub(`wake${++nth}`), at = (...p) => { const d = path.join(dir, ...p); fs.mkdirSync(d, { recursive: true }); return d; }, home = at('home'), notes = at('notes'), slow = diskOf(); if (!member) at('notes', 'crew');
    const live = new Map([['w5', { ...session(5, 'far'), cwd: at('home', 'crew', 'x') }], ['w6', { ...session(6, 'near'), cwd: at('elsewhere') }]]), own = GS.create({ memory: true }), woken = [], lines = [], took = (l) => lines.push(String(l));
    let eng = null; const tg = new TG.TaskGroupManager({ dataDir: at('data'), homeDir: home, grants: own, mirrorFs: () => slow, onChange: () => { if (eng) eng.membershipChanged(); } }); tg._syncTaskMd = () => { };
    const people = ROS.sessionRoster({ sessions: () => live, tasks: () => tg, addressableId, statusKey: hub.sessionStatusKey }), listOf = () => tg.memberIds({ sessionKey: 'claude:conv-far', cwd: live.get('w5').cwd }), t0 = Date.now(), day = Math.floor(t0 / 864e5) * 864e5 + 6e4, now = () => day + (Date.now() - t0);
    people.build(); await tg._mfacts.settled(); slow.held = [];   // where each works is read; then the crew is made, and archived
    const CREW = tg.create({ title: 'Crew', ctx: [{ path: notes, tags: ['notes'] }, { path: 'crew', tags: ['discover'] }] }).id, registry = createChannelRegistry(); tg.update(CREW, { archived: true }); registry.register(FAKE.makeFakeAdapter({ kind: FEED, receive: 'poll', sendAs: ['user'], now }));
    eng = ENG.create({ dataDir: at('channels'), env: { VIBESPACE_CHANNELS_FAKE: '1' }, registry, grants: own, broadcast() { }, userTodos: new UserTodoManager({ dataDir: at('todos'), now }), now, log: { log: took, warn: took, error: took }, liveSessions: people.build,
      deliver: { deliverToConversation: async (cid) => { woken.push(cid); return { ok: true, lane: 'message' }; }, stashFor: () => ({ stored: true }) }, lineageOf: (ids) => tg.grantGroupsOf(ids).inherited });
    try {
      const all = { kind: 'everyone' }, counts = () => ['conv-far', 'conv-near'].map((c) => woken.filter((x) => x === c).length).join(), save = () => eng.setGrain(FEED, { kind: 'conversation', convId: ROOM }, { access: [{ principal: all, authority: 'draft' }], watchers: [{ principal: all, delivery: 'wake', notify: 'wake' }], watchExcept: [g(CREW)] });
      await eng.pass(FEED, { force: true });
      const set = await save(), got = eng.messages(FEED, ROOM, { limit: 1 }), last = (got.records || got).slice(-1), rec = eng.adapterRecords().adapters.find((r) => r.id === FEED), reading = GM.stillReading(listOf()) && !listOf().unread;
      if (!set.ok || last.length !== 1 || !slow.held.length || !reading) throw new Error(`NOT FORMED: one room wakes everyone but the crew, which is archived and whose folder is being read: ${JSON.stringify([set, last.length, slow.held.length, reading]).slice(0, 400)}`);
      if (tidy) {
        const ix = eng.store.index, waits = () => ((ix.peek(`${FEED}/${ROOM}`) || {}).pending || []).filter((p) => p && p.for === 'everyone:*>conv-far').length;
        await ix.update(() => { ix.entry(FEED, ROOM).pending = [{ record: last[0], why: [], at: now(), road: 'wake', for: 'everyone:*>conv-far' }]; }); if (waits() !== 1) throw new Error('NOT FORMED: a hit of the conversation waits in the room');
        const again = await save(); if (!again.ok) throw new Error(`NOT FORMED: the watch is saved again (${again.code})`); return { waits: waits() };
      }
      await eng.onFresh(rec, ROOM, last, { origin: 'test' }); await eng.settleWakes();
      const then = counts(), kept = lines.filter((l) => /a wake judged on «still reading» for conv-far — KEPT/.test(l)).length;
      for (const go of slow.held.splice(0)) go(); slow.held = null;
      for (let k = 0; k < 12; k++) { people.build(); await tg._mfacts.settled(); for (let i = 0; i < 3; i++) await new Promise((r) => setImmediate(r)); await eng.settleWakes(); }
      if (GM.stillReading(listOf()) || listOf().includes(GM.markOut(CREW)) !== member) throw new Error(`NOT FORMED: the crew's folder is read, and the conversation is ${member ? '' : 'not '}of it (${listOf()})`);
      const after = counts(); await eng.heldPass(); await eng.settleWakes();
      return { then, kept, after, twice: counts() };
    } finally { await eng.stop(); }
  };
  const free = await wakes(false), member = await wakes(true), IS = (r, then, kept, after) => r.then === then && r.kept === kept && r.after === after && r.twice === after;
  ok(IS(free, '0,1', 1, '1,1'), '⑦ «all agents but the crew», the crew archived and its folder being read: the conversation that may be of it is not woken, its wake is kept and that is said once; everybody else is woken; the folder read, it is not of the crew, and the wake reaches it by itself, once', free);
  ok(IS(member, '0,1', 1, '0,1'), '⑦ …the folder read, and it is of the archived crew: it is never woken', member);
  const FROM = [
    ['the roster does not say the word', { ROS: M7.load(ROSTER, anchored(text(ROSTER), '...(stillReading(groups) ? { groupsReading: true } : {})', '', 'the roster is silent'), 'roster-silent') }],
    ['the engine asks the living groups alone who is still being read', { ENG: M7.load(ENGINE, anchored(text(ENGINE), `some((x) => x && ${LOOK}`, 'some((x) => x && x.groupsUnread', 'who is still being read'), 'unread-now') }],
    ['…or whose wake a message is', { ENG: M7.load(ENGINE, anchored(text(ENGINE), `filter((x) => x && x.cid && ${LOOK}`, 'filter((x) => x && x.cid && x.groupsUnread', 'whose wake it is'), 'audience') }],
  ];
  for (const [words, more] of FROM) { const r = await wakes(false, more); ok(IS(r, '0,1', 0, '0,1'), `⑦ RED (${words}): the wake is lost, for a conversation that is not of the crew`, r); }
  const kept7 = await wakes(false, { tidy: true }), WIPES = await wakes(false, { tidy: true, ENG: M7.load(ENGINE, anchored(engineSource(REPO), `unreadCids = new Set((liveSessions() || []).filter((x) => x && x.cid && ${LOOK})`, 'unreadCids = new Set((liveSessions() || []).filter((x) => x && x.cid && x.groupsUnread)', 'who waits'), 'tidied') });
  ok(kept7.waits === 1 && WIPES.waits === 0, '⑦ a hit that waits for the conversation, and the watch saved again meanwhile: it waits on; RED (the living groups alone): tidied away as nobody\'s', { kept: kept7, red: WIPES });
}

// ── ⑧ ────────────────────────────────────────────────────────────────────────
{
  archive([]); for (const [id, cid] of [[C, 'conv-past'], [OPEN, 'conv-far-past']]) tasks.bind(id, `claude:${cid}`);
  const SHELVE = 'conversations.archive', but = ['reach', ['session:conv-asker'], { reach: 'instance', reachExcept: [g(C)] }], to = ['the group alone', ['session:conv-asker'], { reach: { taskGroups: [C] } }];
  const asked = async (engine, key, target) => said(await engine.use({ caller: hub.sessionCallerOf(activeSessions.get(PEOPLE.asker).agentToken), verb: SHELVE, args: { target }, want: key, signal: GONE }));
  /** what a key that leaves the group out, and one that reaches the group alone, may do with the ended conversation of the group, and with one of another */
  const both = async (engine) => { const x = keyFor(...but, SHELVE, engine), y = keyFor(...to, SHELVE, engine), all = async () => [await asked(engine, x, 'conv-past'), await asked(engine, y, 'conv-past'), await asked(engine, x, 'conv-far-past')].join(' · '); archive([]); const living = await all(); archive([C]); const shut = await all(); archive([]); return { living, shut }; };
  const real = await both(automation), BLIND = await both(automationOf('keys-red', endedOver(anchored(WIRING, 'groups = tasks ? [...tasks.memberIds({ sessionKey })] : [];', 'groups = tasks ? tasks.groupsForSession({ sessionKey }).map((x) => x.id) : [];', 'an ended conversation is asked by its living groups alone'))));
  ok(real.living === [OUT, IN, IN].join(' · ') && real.shut === [OUT, NO, IN].join(' · '), '⑧ an ended conversation of the group: a key that reaches all but the group never reaches it, archived or not; a key given the group reaches it while the group lives; one of another group is reached', real);
  ok(BLIND.living === real.living && BLIND.shut === [IN, NO, IN].join(' · '), '⑧ RED (its living groups alone): the archive hands the ended conversation to a key that leaves its group out', BLIND);
  ok(shelf.length > 0 && shelf.every((k) => k === 'claude:conv-past' || k === 'claude:conv-far-past'), '⑧ …and what it reached is what it was asked for', shelf);
  for (const [id, cid] of [[C, 'conv-past'], [OPEN, 'conv-far-past']]) tasks.unbind(id, `claude:${cid}`);
}

for (const end of ends) { try { await end(); } catch (e) { ok(false, 'each engine ends', String(e && e.message)); } }
report();
