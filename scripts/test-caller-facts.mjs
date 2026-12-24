#!/usr/bin/env node
// test-caller-facts.mjs — ONE CALLER IS THE SAME CALLER AT EVERY DOOR (row B-f7b2, 主开发 r16903 (4) / r16908 / r16911, lane bl-design).
// src/caller-facts.js is the one builder of who a conversation is for the grant model. A copy that waits (a fork whose own conversation is not known yet) shows the id of the conversation
// it is made of; some doors took that id for the copy's own name, some did not hear of it. The law: it counts for «left out» alone, never for «let in».
//   ① NOTHING CHANGES for a conversation that has a name of its own, door by door: the facts of today against the reader each door had before (scripts/fixtures/caller-facts-before.mjs),
//      for each kind of conversation × each answer of the Task Groups' store
//   ② the table, door by door: X in `to` and X in `except`, asked by X, by a copy of X that waits (one that shows X's id, one that shows none yet), by that copy once its own
//      conversation is known, by a stranger; what the refusal says to a copy; what a copy holds already; whom a share reaches; a linked VibeSpace, which is not asked for a copy
//   ③ the census: who in src/ judges a caller, by whose facts, and who writes such facts down; a new one has no row and is red
//   ④ where a person picks: such a copy is in no list to pick from and lends its source no name; one a stored row names by its page is
//      drawn as itself; the names beside a stored list
// In-process: the doors' own functions over sessions made up here; no store, no page, no program. A red control stands beside each rule, by a changed copy of the builder under the door.
import { scratchDir, anchored } from './scratch.mjs';   // FIRST of the lib imports (§113)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { trackedFiles } from './tracked-files.mjs';
import { stripComments } from './reach-model.mjs';
import * as BEFORE from './fixtures/caller-facts-before.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), R = (rel) => require(path.join(REPO, rel));
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra === undefined ? '' : ` — ${JSON.stringify(extra).slice(0, 1500)}`}`); } };
const M = mutantCopies('caller-facts', REPO), read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const CF = 'src/caller-facts.js', CD = 'src/server/connection-door.js', EP = 'src/exit-proxy.js', BR = 'src/routes/browser.js', MU = 'src/server/may-use.js', OP = 'src/server/conversation-ops.js',
  WE = 'src/server/window-targets-engine.js', MP = 'src/server/mounts-plugins-wiring.js', KP = 'src/server/browser-keeper.js', SN = 'src/routes/sign-in-notice.js', AR = 'src/agent-routes.js';
const GM = R('src/grant-model.js'), A = R('src/automation-keys.js'), E = R('src/exit-reach.js'), GS = R('src/server/grants-store.js'), SINE = R('src/server/sign-in-notice.js'), ACL = R('src/channel-acl.js'), F = R('src/channel-filter.js'), DIR = scratchDir('caller-facts'), ends = [];
const TOKEN = ['vsst', 'caller-facts'].join('_');

/** the doors, over the tree's own builder or a changed copy of it (`file`) */
function doors(file = null, tag = '') {
  const over = (rel, ask, o) => (file ? M.load(rel, anchored(read(rel), ask, `require(${JSON.stringify(file)})`, `${tag}: ${rel}`, o), tag) : R(rel));
  return { CD: over(CD, "require('../caller-facts.js')"), EP: over(EP, "require('./caller-facts.js')").ExitProxyManager, BR: over(BR, "require('../caller-facts.js')"), MU: over(MU, "require('../caller-facts.js')"), OP: over(OP, "require('../caller-facts.js')"),
    WE: over(WE, "require('../caller-facts.js')"), keysIn: over(MP, "require('../caller-facts.js')", { count: 'any' }).conversationKeysIn, SN: over(SN, "require('../caller-facts.js')"), CF: file ? require(file) : R(CF), tag: tag || 'tree',
    /** the window engine once more, handing out what it makes of a caller */
    WEsays: M.load(WE, anchored(file ? anchored(read(WE), "require('../caller-facts.js')", `require(${JSON.stringify(file)})`, `${tag}: says`) : read(WE), '  const reachOfFacts = (rec, facts) =>', '  log.ctxOf?.(ctxOf);\n  const reachOfFacts = (rec, facts) =>', `${tag}: what it makes of a caller`), `${tag}-says`) };
}
let rigs = 0;
const APPS = ['win-1', 'win-2'].map((id) => ({ id, label: `App ${id}`, state: 'ready', pids: { app: 4242 }, backend: 'vnc-display' }));
/** the window engine `Mod` over two windows and these sessions, nothing of a machine behind it */
function windowsOf(Mod, more) {
  const dataDir = path.join(DIR, `windows-${++rigs}`); fs.mkdirSync(dataDir, { recursive: true });
  const e = Mod.create({ keeper: { listApps: () => APPS, get: (id) => APPS.find((a) => a.id === id) || null, sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, registry: () => [] }, dataDir, env: () => ({}), bins: { xdotool: null, gdbus: null }, procExe: () => null, ...more });
  ends.push(async () => { await e.auditWritten(); e.shutdown(); }); return e;
}
/** THE HUB'S OWN LINES that say who a caller is, where no module hands them out: cut from their files as they stand. `cut` = the piece from `head`, which stands once, to the first `tail` */
const cut = (of, head, tail) => { const at = of.indexOf(head), end = at < 0 ? -1 : of.indexOf(tail, at + head.length); if (end < 0 || of.indexOf(head, at + 1) >= 0) throw new Error(`NOT FORMED: «${head.trim().slice(0, 60)}» stands once in the hub's text, with its end`); return of.slice(at, end + tail.length); };
const HUB = ((wiring) => `const getTasks = () => tasks, getJobs = null, tokenOf = (req) => req.token;
  ${cut(read('server.js'), 'function sessionStatusKey(session, id) {\n', '\n}\n')}
  ${cut(wiring, 'const grantMemberIds = (tasks, a, reader) =>', '\n')}
  ${cut(wiring, 'const vaultUseFacts = (caller) => {\n', '\n};\n')}
  ${cut(wiring, 'const automationGroupsRead = (s, id) =>', '\n')}
  ${cut(wiring, 'const sessionCallerOf = (token) =>', '} return null; };')}
  const { keyNow } = { ${cut(wiring, 'keyNow: (k) => {', 'return null; }')} };
  const { windowScope } = require('../window-standing.js');
  ${cut(read('src/routes/vault.js'), '  function runCallerOf(req) {\n', '\n  }\n')}
  ${cut(read('src/server/vault-run-door.js'), '  const itself = (caller) =>', '\n')}
  const channelPrincipal = ((require) => { const _myGroupIds = (s, id) => [...tasks.memberIds({ sessionKey: sessionStatusKey(s, id) })], _msgEndpoints = () => [], msgAcl = null, _groupExtVis = null;
    ${cut(read(AR), 'function channelPrincipal(s, id) {\n', '\n}\n')} return channelPrincipal; })(requireOfAgents);
  return { runCaller: () => itself(runCallerOf({ token: '${TOKEN}' })), vaultUseFacts, keyCaller: () => sessionCallerOf('${TOKEN}'), keyNow, channelPrincipal };`)(read(MP));
const { sameToken } = R('src/pairing-token.js');
/** …over these conversations and this group store, the builder as this set of doors has it */
const hubOf = (D, activeSessions, tasks = NO_GROUPS) => { const by = (rel) => { const q = createRequire(path.join(REPO, rel)); return (p) => (/(^|\/)caller-facts\.js$/.test(p) ? D.CF : q(p)); }; return new Function('activeSessions', 'tasks', 'require', 'requireOfAgents', 'sameToken', HUB)(activeSessions, tasks, by(MP), by(AR), sameToken); };
/** the group store as those lines ask it, out of one answer of GROUPS */
const storeOf = (g) => (g.groupsOf ? { memberIds: () => { const said = g.groupsOf(), ids = said.map((x) => (x && typeof x === 'object' ? x.id : x)); if (said.unread) Object.defineProperty(ids, 'unread', { value: true, enumerable: false }); return ids; }, grantGroupsOf: (ids) => ({ ids: [...ids], inherited: g.lineageOf([...ids]) }) } : null);
const NO_GROUPS = { memberIds: () => [], grantGroupsOf: () => ({ ids: [], inherited: [] }) };
/** the sign-in notice's two doors over these conversations and this engine: `ask(method, path, request)` → the answer's body */
const signInOf = (D, activeSessions, engine) => { const at = {}; D.SN.register({ post: (p, fn) => { at[`post ${p}`] = fn; }, delete: (p, fn) => { at[`delete ${p}`] = fn; } }, { engine, activeSessions });
  return (method, p, req) => { let out = null; const res = { set: () => res, status: () => res, json: (b) => { out = b; return res; } }; at[`${method} ${p}`]({ headers: {}, body: {}, params: {}, query: {}, ...req }, res); return out; }; };
const BEARER = { authorization: `Bearer ${TOKEN}` }, PAGE = { host: 'hub.example', 'sec-fetch-site': 'same-origin' };
/** …over the builder with one place changed */
const changed = (from, to, tag) => doors(M.write(CF, anchored(read(CF), from, to, tag), tag), tag);
const quiet = async (said, fn) => { const w = console.warn; console.warn = (m) => said.push(String(m)); try { return await fn(); } finally { console.warn = w; } };

/** what each door makes of one conversation: the fields it had before, and what it wrote into the journal */
const NOW = {
  connection: (D, s, id, g) => { const f = D.CD.create({ activeSessions: new Map([[id, s]]), getStore: () => null, getGrants: () => null, ...g }).factsOf(s, id); return [f, []]; },
  exit: (D, s, id, g, o = {}) => { const said = []; return [D.EP.prototype.ctxFor.call({ groupsOf: null, lineageOf: null, ...g, log: (m) => said.push(m) }, s, id, o), said]; },
  browser: async (D, s, id, g) => { const said = []; D.BR.setup({ activeSessions: new Map([[id, s]]), tasksForSession: g.groupsOf, lineageOf: g.lineageOf }); const f = await quiet(said, () => D.BR.sessionFacts(id)); D.BR.setup(null); return [f, said]; },
  window: (() => { const at = new Map(); return (D, s, id, g) => {   // one engine for each set of doors: the groups are handed to it a call at a time
    if (!at.has(D)) { const w = { g: {}, said: [], ctxOf: null }; windowsOf(D.WEsays, { activeSessions: new Map(), grants: GS.create({ memory: true }), groupsOf: (...a) => (w.g.groupsOf ? w.g.groupsOf(...a) : []), lineageOf: (ids) => (w.g.lineageOf ? w.g.lineageOf(ids) : []), log: { log() { }, warn: (m) => w.said.push(String(m)), ctxOf: (f) => { w.ctxOf = f; } } }); at.set(D, w); }
    const w = at.get(D); w.g = g; w.said = []; const { forkOf, ...f } = w.ctxOf({ sessionId: id, session: s }); return [f, w.said, forkOf];
  }; })(),
  byBrowserKey: (D, s, id) => { const { forkOf, ...f } = D.keysIn(new Map([[id, s]]), null)(s._browserKey); return [f, forkOf]; },
};
const pick = (f, like) => Object.fromEntries(Object.keys(like).map((k) => [k, f[k]]));
const BEING_READ = (ids) => { const l = [...ids]; Object.defineProperty(l, 'unread', { value: true, enumerable: false }); return l; };
const thrown = (message, more = {}) => () => { throw Object.assign(new Error(message), more); };

const KINDS = {
  'a chat': { backend: 'claude', mode: 'chat', claudeSessionId: 'c-1', backendSessionId: 'c-1', _browserKey: 'bk-00000001' },
  'a Codex thread': { backend: 'codex', claudeSessionId: null, backendSessionId: 'th-1' },
  'one with no id yet': { backend: 'claude', mode: 'terminal', _browserKey: 'bk-00000002' },
  'one on a paired machine': { backend: 'claude', host: 'h-1', hostId: 'h-1', claudeSessionId: 'c-2', backendSessionId: 'c-2' },
  'one that names no program': { claudeSessionId: 'c-3', backendSessionId: 'c-3' },
  'a copy whose own conversation is known': { backend: 'claude', claudeSessionId: 'c-4', backendSessionId: 'c-4', _forkRequested: false, _forkSourceId: 'c-1', forkedFrom: ['c-1'] },
  'a terminal whose program went on': { backend: 'claude', mode: 'terminal', claudeSessionId: 'c-5', backendSessionId: 'c-5', _letGoThreads: ['c-0'], _browserKey: 'bk-00000005' },
  'a terminal that is nobody': { backend: 'claude', mode: 'terminal', claudeSessionId: null, backendSessionId: null, _nobody: { named: 'c-0' }, _letGoThreads: ['c-0'], _browserKey: 'bk-00000006' },
  'an OpenCode conversation': { backend: 'opencode', claudeSessionId: null, backendSessionId: 'ses_01' },
  'a Codex copy with its own thread': { backend: 'codex', claudeSessionId: null, backendSessionId: 'th-2', _forkRequested: true, _forkSourceId: 'th-1', forkedFrom: ['th-1'] },
};
const WAITS = { backend: 'claude', claudeSessionId: 'c-1', backendSessionId: 'c-1', _forkRequested: true, _forkSourceId: 'c-1', _browserKey: 'bk-0000000c' };
const above = (ids) => ids.filter((x) => x === 'T-1').map(() => 'T-over');
const GROUPS = {
  'no store wired': {},
  'in none': { groupsOf: () => [], lineageOf: above },
  'in two, by their ids': { groupsOf: () => ['T-1', 'T-2'], lineageOf: above },
  'in one, by its row': { groupsOf: () => [{ id: 'T-1', title: 'One' }], lineageOf: above },
  'in an archived one': { groupsOf: () => ['T-2', GM.markOut('T-9')], lineageOf: above },
  'one archived group\'s folder still being read': { groupsOf: () => ['T-2', GM.markReading('T-9')], lineageOf: above },
  'its groups still being read': { groupsOf: () => BEING_READ(['T-1']), lineageOf: above },
  'the store held, said once': { groupsOf: thrown('held', { code: 'TASK_GROUPS_UNREAD', firstOfHold: true }), lineageOf: above },
  'the store held, said already': { groupsOf: thrown('held', { code: 'TASK_GROUPS_UNREAD' }), lineageOf: above },
  'a read that fails': { groupsOf: thrown('no such row'), lineageOf: above },
  'the groups above cannot be read': { groupsOf: () => ['T-1'], lineageOf: thrown('no road') },
};

console.log('① NOTHING CHANGES FOR A CONVERSATION WITH A NAME OF ITS OWN');
/** every kind × every answer, a door at a time → the places where today's facts are not those of before */
async function differ(D, all = KINDS) {
  const out = [], kinds = { ...all, 'a copy that waits': WAITS };
  const same = (door, what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${door} · ${what}`); };
  for (const [kn, s] of Object.entries(kinds)) for (const [gn, g] of Object.entries(GROUPS)) {
    const at = `${kn} · ${gn}`;
    { const was = BEFORE.connection(s, 'w-1', g), [f, said] = NOW.connection(D, s, 'w-1', g); same('a connection', at, [pick(f, was), said], [was, []]); }
    for (const groups of [true, false]) { const log = [], was = BEFORE.exit(s, 'w-1', { ...g, groups, log: (m) => log.push(m) }), [f, said] = NOW.exit(D, s, 'w-1', g, { groups }); same(groups ? 'a machine\'s exit' : 'a machine\'s exit, its groups not asked', at, [f, said], [was, log]); }
    { const log = [], was = BEFORE.browser(s, 'w-1', { ...g, log: (m) => log.push(m) }), [f, said] = await NOW.browser(D, s, 'w-1', g); same('the browser\'s routes', at, [pick(f, was), said], [was, log]); }
    { const log = [], was = BEFORE.window(s, 'w-1', { ...g, log: (m) => log.push(m) }), [f, said] = NOW.window(D, s, 'w-1', g); same('a window', at, [f, said], [was, log]); }
  }
  for (const [kn, s] of Object.entries(kinds)) if (s._browserKey) same('a browser\'s key', kn, NOW.byBrowserKey(D, s, 'w-1')[0], BEFORE.byBrowserKey(s, 'w-1'));
  const keyOf = (s, id) => (GM.conversationKeyOf(s, id).startsWith('webui:') ? `webui:${id}` : `${s.backend || 'claude'}:${GM.conversationKeyOf(s, id)}`), { addressableId } = R('src/claude-lock-capture.js');
  const mu = (sessions, row = null) => D.MU.create({ activeSessions: sessions, sessionKeyOf: keyOf, addressableId, storedRow: () => row, noAgentOf: () => false, browserKeyOf: (cid) => (cid === 'c-7' ? 'bk-00000007' : '') });
  for (const [kn, s] of Object.entries(kinds)) { const was = BEFORE.mayUse({ s, id: 'w-1' }, null, keyOf(s, 'w-1')), r = await mu(new Map([['w-1', s]])).factsOf(keyOf(s, 'w-1'), { webuiId: 'w-1' }); same('«What it may use»', kn, pick(r.facts || {}, was), was); }
  for (const [kn, row, key] of [['a stopped one', { backend: 'claude', backendSessionId: 'c-7', cwd: '/w' }, 'claude:c-7'], ['a stopped one with no browser', { backend: 'codex', sessionId: 'th-8' }, 'codex:th-8'], ['a stopped one its row does not name', { cwd: '/w' }, 'claude:c-9']]) { const was = BEFORE.mayUse(null, row, key, (cid) => (cid === 'c-7' ? 'bk-00000007' : '')), r = await mu(new Map(), row).factsOf(key); same('«What it may use»', kn, pick(r.facts || {}, was), was); }
  for (const [kn, s] of Object.entries(kinds)) {
    let t = null; await D.OP.automationVerbs({ activeSessions: new Map([['w-1', s]]), ops: { conversationStatus: () => ({ ok: true }) } })['conversations.status']({ target: 'w-1' }, { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: (x) => { t = x; return { ok: false }; } });
    same('an automation key\'s reach', kn, t && (t.forkOf ? { forkOf: t.forkOf } : {}), BEFORE.target(s));
  }
  // the doors that took a waiting copy for the conversation it shows: a conversation with a name of its own, or none yet, is told there as it was (what a copy is told: ②)
  const tried = (fn) => { try { return fn(); } catch (e) { return `throws ${e.code || e.message}`; } }, like = (f, was) => (f && typeof f === 'object' && typeof was === 'object' ? pick(f, was) : f);
  for (const [kn, k] of Object.entries(all)) {
    const s = { ...k, agentToken: TOKEN, name: 'One' }, one = new Map([['w-1', s]]);
    for (const [gn, g] of Object.entries(GROUPS)) {
      const at = `${kn} · ${gn}`, tasks = storeOf(g), h = hubOf(D, one, tasks), c = h.runCaller(), who = BEFORE.vaultCaller(s, 'w-1');
      same('a stored value\'s run', at, like(c, who), who);
      if (who.conversationId) { const was = BEFORE.vaultFacts(s, 'w-1', tasks); same('a stored value', at, like(h.vaultUseFacts(c), was), was); }   // one with no id yet is refused before anything is asked
      { const was = BEFORE.keyCaller(s, 'w-1', tasks); same('an automation key', at, like(h.keyCaller(), was), was); }
      if (tasks) { const was = tried(() => BEFORE.channel(s, 'w-1', tasks)); same('a channel', at, like(tried(() => h.channelPrincipal(s, 'w-1')), was), was); }
    }
    const seen = [], h = hubOf(D, one), ask = signInOf(D, one, { verdict: (c) => { seen.push(c); return { decision: 'pass' }; }, revoke: (kind, keys) => { seen.push(keys); return { ok: true }; } }), was = BEFORE.signIn(s, 'w-1');
    ask('post', '/api/agent/sign-in-notice', { headers: BEARER }); same('a sign-in', kn, like(seen[0], was), was);
    for (const c of [was.conversationKey, 'webui:w-1', 'c-77']) { ask('delete', '/api/sign-in-notices/always/:kind', { headers: PAGE, params: { kind: 'ssh' }, query: { conversation: c } }); same('a sign-in', `${kn} · taken back for «${c}»`, [seen.at(-1), h.keyNow(c)], [BEFORE.signInKeys(s, 'w-1', c), BEFORE.signInNow(s, 'w-1', c)]); }
  }
  return out;
}
{
  const d = await differ(doors()), n = (Object.keys(KINDS).length + 1) * Object.keys(GROUPS).length;
  ok(d.length === 0, `each door hands the model what it handed before, field by field, and says the same in the journal: ${Object.keys(KINDS).length + 1} kinds of conversation × ${n / (Object.keys(KINDS).length + 1)} answers of the Task Groups' store; stopped ones at «What it may use»; a key's targets. And, for each kind but a copy that waits: a stored value, an automation key, a channel, the sign-in notice`, d.slice(0, 6));
  // one place of the builder changed at a time → which doors tell it from before (first word of each)
  const RED = [
    ["{ browser: browserKey }", "{ browser: false }", 'no-browser-key', 'the browser\'s routes,«What it may use»'],
    ["{ browser: browserKey }", "{ browser: true }", 'browser-key-to-all', 'a connection,a machine\'s exit,a window,a browser\'s key,a stored value,a sign-in'],
    [".filter((k) => k !== 'webui:');", ".filter((k) => !k.startsWith('webui:') || !own);", 'no-page-beside-an-id', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»,a window,a browser\'s key,a stored value,a sign-in'],
    ["windowNames(s, id === undefined || id === null ? '' : id, { browser: browserKey })", "[`webui:${id}`, browserKey && s._browserKey ? s._browserKey : ''].filter(Boolean)", 'a-window-that-went-on-keeps-its-names', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»,a window,a browser\'s key,a stored value,a sign-in'],
    ["...(s._nobody ? { nobody: true } : {}),", "", 'nobody-is-not-said', 'a machine\'s exit,a window'],
    ["`${s.backend || 'claude'}:${own}`", "`claude:${own}`", 'always-claude', 'a machine\'s exit,«What it may use»,a window,an automation key,a sign-in'],
    ["if (first && !first.startsWith('webui:')) return", "if (false) return", 'nobody-has-a-name', 'an automation key,a channel,a sign-in'],
    ["own = addressableId(s)", "own = s.claudeSessionId || s.backendSessionId || null", 'the-shown-id-its-own', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»,a window,a browser\'s key'],
    ["{ forkPending: true, forkOf: waitingForkOf(s) }", "NO_COPY", 'no-word-of-its-source', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»,an automation key\'s reach'],
    ["if (said.unread) { groupsUnreadable = true; unread = true; } else", "", 'being-read-taken-for-known', 'a connection,a machine\'s exit,the browser\'s routes,a window'],
    ["else if (GM.stillReading(groupIds)) unread = true;", "", 'an-archived-one-not-waited-for', 'a machine\'s exit'],
    ["} catch (e) { groupIds = []; groupsUnreadable = true; threw('groups', e); }", "} catch { groupIds = []; }", 'a-failed-read-is-none', 'a connection,a machine\'s exit,the browser\'s routes,a window'],
    ["groupsUnreadable = true; threw('lineage', e);", "", 'no-road-is-no-parents', 'a connection,a machine\'s exit,the browser\'s routes,a window'],
    ["if ((!groupsUnreadable || groupIds.length) && typeof lineageOf", "if (!groupsUnreadable && typeof lineageOf", 'no-road-of-a-list-being-read', 'a connection,a machine\'s exit,the browser\'s routes,a window'],
    ["spelled([id, browserKey]), sessionKeys: id ?", "spelled([id]), sessionKeys: id ?", 'a-stopped-one-without-its-browser', '«What it may use»'],
  ];
  for (const [from, to, tag, want] of RED) {
    const got = [...new Set((await differ(changed(from, to, tag))).map((x) => x.split(' · ')[0].replace(', its groups not asked', '')))];
    ok(got.sort().join() === want.split(',').sort().join(), `RED (${tag.replace(/-/g, ' ')}): told apart at ${want.split(',').join(', ')}`, got);
  }
}

console.log('② X IN «MAY USE» AND X IN «EXCEPT», DOOR BY DOOR');
const X = 'c-1', EVERYONE = [{ kind: 'everyone' }], ONLY_X = [{ kind: 'conversation', key: X }];
const WHO = { X: ['w-x', KINDS['a chat']], 'its copy that waits': ['w-c', WAITS], 'that copy, its own conversation known': ['w-c', { ...WAITS, claudeSessionId: 'c-8', backendSessionId: 'c-8', _forkRequested: false, _browserKey: 'bk-00000008' }], 'a stranger': ['w-s', { backend: 'claude', claudeSessionId: 'c-6', backendSessionId: 'c-6', _browserKey: 'bk-00000006' }], 'its copy that shows no id yet': ['w-n', { backend: 'codex', claudeSessionId: null, backendSessionId: null, _forkRequested: true, _forkSourceId: 'c-1', _browserKey: 'bk-0000000d' }] };
/** the doors that keep a store of their own, one rig for each set of doors: two browser profiles and two windows, the first of each given to X alone, the second to everyone but X */
const rigOf = (() => { const at = new Map(); return (D, Keeper = R(KP)) => {
  if (at.has(D) && Keeper === R(KP)) return at.get(D);
  const sessions = new Map(Object.values(WHO).map(([id, s], i) => [`${id}${i}`, { ...s, agentToken: `vsst_${id}${i}`, name: Object.keys(WHO)[i] }])), grants = GS.create({ memory: true }), dataDir = path.join(DIR, `browser-${++rigs}`), quiet = { log() { }, info() { }, warn() { }, error() { } };
  fs.mkdirSync(dataDir, { recursive: true });
  const keeper = Keeper.create({ dataDir, homeDir: dataDir, env: () => ({ PATH: '/nonexistent', HOME: dataDir }), log: quiet, tickMs: 3600e3, install: false, grants, conversationKeysForKey: D.keysIn(sessions, null), taskIdsForKey: () => ({ ids: [], live: true }) }); ends.push(() => keeper.shutdown());
  for (const [i, id] of [PROFILE.X, PROFILE.butX].entries()) { keeper.createProfile({ label: `Browser ${i}` }, { id }); const r = grants.set('browser-profile', id, i ? { to: EVERYONE, except: ONLY_X } : { to: ONLY_X, except: [] }); if (!r.ok) throw new Error(`the row is refused: ${r.code}`); }
  for (const [i, a] of APPS.entries()) { const r = grants.set('window', a.id, i ? { to: [{ kind: 'everyone', origin: 'user' }], except: ONLY_X } : { to: [{ ...ONLY_X[0], origin: 'user' }], except: [] }); if (!r.ok) throw new Error(`the row is refused: ${r.code}`); }
  const rig = { sessions, grants, keeper, windows: windowsOf(D.WE, { activeSessions: sessions, grants, log: quiet }), idOf: (s) => [...sessions].find(([, x]) => x._browserKey === s._browserKey && x.claudeSessionId === s.claudeSessionId)[0] };
  if (Keeper === R(KP)) at.set(D, rig); return rig;
}; })();
const PROFILE = { X: 'bp-0000f7b1', butX: 'bp-0000f7b2' };
const refusal = (fn) => { try { fn(); return null; } catch (e) { if (!e.code) throw e; return e; } };
/** one request of the conversation `s` at a browser route of an agent → its answer */
const asked = async (D, rig, s, method, route, body = {}) => {
  const at = D.BR.router.stack.find((l) => l.route && l.route.path === route && l.route.methods[method]).route.stack.at(-1).handle, id = rig.idOf(s);
  return new Promise((yes, no) => { const res = { statusCode: 200, locals: {}, status(n) { res.statusCode = n; return res; }, type() { return res; }, send: (b) => yes(JSON.parse(b)), json: (b) => yes(b) }; D.BR.setup({ activeSessions: rig.sessions, keeper: rig.keeper, tasksForSession: () => [] }); Promise.resolve(at({ headers: { authorization: `Bearer ${rig.sessions.get(id).agentToken}` }, body, query: {}, params: {} }, res)).catch(no); }).finally(() => D.BR.setup(null));
};
/** a door's own verdict on `s` under one row → 'in' | the refusal's code */
const DOORS = {
  'a connection': (D, s, id, to, except) => { const v = GM.admits([{ door: 'connection', resource: 'cn-0000000000c1', to, except }], NOW.connection(D, s, id, {})[0]); return v.ok ? 'in' : v.code; },
  'a machine\'s exit': (D, s, id, to, except) => { const g = { mode: to === EVERYONE ? 'everyone' : 'only', who: to === EVERYONE ? [] : to, except }, v = E.exitVerdict({ use: g, run: { mode: 'nobody', who: [], except: [] } }, 'use', NOW.exit(D, s, id, {})[0]); return v.ok ? 'in' : v.code; },
  'an automation key\'s reach': async (D, s, id, to, except) => { let v = null; await D.OP.automationVerbs({ activeSessions: new Map([[id, s]]), ops: { conversationStatus: () => ({ ok: true }) } })['conversations.status']({ target: id }, { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: (t) => { v = A.reachVerdict({ keyId: 'k-1', caller: 'c-x', target: t, reach: 'instance', reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to, except }] }); return v; } }); return v.ok ? 'in' : v.code; },
  'a browser profile': (D, s, id, to) => { const rig = rigOf(D), no = refusal(() => rig.keeper.setPin(s._browserKey, to === EVERYONE ? PROFILE.butX : PROFILE.X, { by: 'agent' })); return no ? no.code : 'in'; },
  'the browser profiles an agent lists': async (D, s, id, to) => { const l = await asked(D, rigOf(D), s, 'get', '/api/agent/browser/profiles'), u = l.profiles.find((p) => p.id === (to === EVERYONE ? PROFILE.butX : PROFILE.X)).use; return u.you ? 'in' : u.excepted ? 'excepted' : 'not_owner'; },
  'a window': (D, s, id, to) => { const rig = rigOf(D), sid = rig.idOf(s), no = refusal(() => rig.windows.fillReach(APPS[to === EVERYONE ? 1 : 0].id, { sessionId: sid, session: rig.sessions.get(sid) })); return no ? no.code : 'in'; },
};
/** …and of the hub's own lines: `s` alone in the hub, asked with its own token */
const alone = (D, s, id) => hubOf(D, new Map([[id, { ...s, agentToken: TOKEN }]]));
Object.assign(DOORS, {
  'a stored value': (D, s, id, to, except) => { const h = alone(D, s, id), c = h.runCaller(); if (!c.conversationId) return 'unauthorized'; /* as the run door answers one that shows no id at all, before anything is asked */ const v = GM.admits([{ door: 'vault-use', resource: 'secrets:one#secret', to, except }], h.vaultUseFacts(c)); return v.ok ? 'in' : v.code; },
  'a channel': (D, s, id, to, except) => { const c = alone(D, s, id).channelPrincipal(s, id), row = { principal: to === EVERYONE ? { kind: 'everyone', id: '*' } : { kind: 'agent', id: X }, except }, v = F.rowVerdict(row, c); return ACL.principalApplies({ ...c }, row) !== v.ok ? 'two answers' : v.ok ? 'in' : v.code; },
  'the sign-in «Always»': (D, s, id, to, except) => { const g = GS.create({ memory: true }), r = g.set(SINE.DOOR, 'ssh', { to, except }); if (!r.ok) throw new Error(`the row is refused: ${r.code}`); return signInOf(D, new Map([[id, { ...s, agentToken: TOKEN }]]), SINE.create({ grants: () => g, userTodos: { add: () => ({ id: 't-1' }), openItems: () => [] } }))('post', '/api/agent/sign-in-notice', { headers: BEARER, body: { tool: 'Read', kind: 'ssh', file: '~/.ssh/id_one', act: 'read' } }).decision === 'pass' ? 'in' : 'not_allowed'; },
});
/** → per door: `<row let in>/<row left out>` for each of WHO, in order */
async function table(D) {
  const out = {};
  for (const [door, ask] of Object.entries(DOORS)) { out[door] = []; for (const [id, s] of Object.values(WHO)) out[door].push(`${await ask(D, s, id, ONLY_X, [])}/${await ask(D, s, id, EVERYONE, ONLY_X)}`); }
  return out;
}
{
  const T = doors(), t = await table(T), of = (no, waits = no) => ['in/excepted', `${waits}/excepted`, `${no}/in`, `${no}/in`, `${waits}/excepted`].join(), law = { 'a connection': of('not_granted', 'fork_pending'), 'a machine\'s exit': of('not_granted', 'fork_pending'), 'an automation key\'s reach': of('not_granted'), 'a browser profile': of('not_owner'), 'the browser profiles an agent lists': of('not_owner'), 'a window': of('not_exposed'),
    'a stored value': of('not_granted', 'fork_pending').replace(/[^,]*$/, 'unauthorized/unauthorized'), 'a channel': of('not_granted'), 'the sign-in «Always»': of('not_allowed').replaceAll('excepted', 'not_allowed') };
  ok(Object.keys(t).length === 9 && Object.entries(law).every(([door, want]) => t[door].join() === want), `what X was given is X's alone, and what X is left out of its copy is left out of too, while it waits; with a conversation of its own the copy is anybody (${Object.keys(law).join(' · ')}; a website login: test-vault-seed-login-own ⑦)`, t);
  const [own, dumb, unsaid] = [await table(changed("own = addressableId(s)", "own = s.claudeSessionId || s.backendSessionId || null", 'table-shown-id')), await table(changed("{ forkPending: true, forkOf: waitingForkOf(s) }", "NO_COPY", 'table-no-source')), await table(changed("forkOf: waitingForkOf(s) }", "forkOf: s.backendSessionId || s.claudeSessionId || null }", 'table-by-the-shown-id-alone'))];
  ok(Object.keys(own).filter((d) => d !== 'an automation key\'s reach').every((d) => own[d][1].startsWith('in/')), 'RED, the id it shows taken for its own: the copy is let in by what its source was given', own);
  const NAMED = 'a stored value';   // that door answers a copy that shows no id yet by itself, before any row is asked
  ok(Object.entries(dumb).every(([d, l]) => /^not_\w+\/in$/.test(l[1]) && (d === NAMED || /\/in$/.test(l[4]))), 'RED, no word of what it is a copy of: everyone but its source is everyone, and the copy too', dumb);
  ok(Object.entries(unsaid).every(([d, l]) => /\/(?:excepted|not_allowed)$/.test(l[1]) && (d === NAMED || /\/in$/.test(l[4]))), 'RED, the source told by the id it shows alone: a copy that shows none yet is everyone', unsaid);

  // what a door says to a copy, and to nobody else
  const rig = rigOf(T), [, X1] = WHO.X, [, C1] = WHO['its copy that waits'], [, S1] = WHO['a stranger'], [, N1] = WHO['its copy that shows no id yet'], UNTIL = /until this copy's own conversation is known/;
  const pin = (r, s, id) => (refusal(() => r.keeper.setPin(s._browserKey, id, { by: 'agent' })) || {}).message || '', reach = (r, s, i) => { const sid = r.idOf(s); return (refusal(() => r.windows.fillReach(APPS[i].id, { sessionId: sid, session: r.sessions.get(sid) })) || {}).message || ''; };
  const told = [C1, N1].flatMap((s) => [pin(rig, s, PROFILE.X), pin(rig, s, PROFILE.butX), reach(rig, s, 0), reach(rig, s, 1)]), others = [pin(rig, S1, PROFILE.X), pin(rig, X1, PROFILE.butX), reach(rig, S1, 0), reach(rig, X1, 1)];
  ok(told.every((m) => UNTIL.test(m)) && others.every((m) => m && !UNTIL.test(m)), 'a copy that is refused hears why and until when, at the browser and at the window, both where its source was given the thing and where its source is left out; X itself and a stranger hear nothing of a copy', { told, others });
  { const G2 = M.load('src/grant-model.js', anchored(read('src/grant-model.js'), "  if (!forkOf || !v || v.ok !== false) return '';", "  if (!v || v.ok !== false) return '';", 'a-copy-everyone'), 'a-copy-everyone'), no = { ok: false, code: 'not_granted' }; ok(GM.copyWords(no, null) === '' && G2.copyWords(no, null) !== '', 'RED, the words of a copy said to anybody'); }

  // the attach asks by itself, not by the judge the others share; and what a copy holds already goes at the next look
  const attached = async (r, s) => { try { await r.keeper.attach({ profileId: PROFILE.butX, browserKey: s._browserKey, sessionId: r.idOf(s), taskIds: [] }); return 'in'; } catch (e) { return e.code; } };
  const LET_IN = (t) => anchored(t, '    if (!d.ok) {\n      // MEMBERSHIP IS JUDGED', "    if (d.ok) throw namedError('let_in', 'a copy of the keeper: let in, nothing is started');\n    if (!d.ok) {\n      // MEMBERSHIP IS JUDGED", 'the attach stops where it lets in'), KT = read(KP);
  const at = async (K, tag) => { const r = rigOf(T, M.load(KP, LET_IN(K), tag)); return [await attached(r, C1), await attached(r, S1)].join(); };
  const att = await at(KT, 'attach'), attRed = await at(anchored(KT, ', forkOf: linked ? null : forkOfKey(browserKey) });', ' });', 'the attach asks nothing of a copy'), 'attach-red');
  ok(att === 'excepted,let_in' && attRed === 'let_in,let_in', 'an attach leaves the copy out too, and lets a stranger in; RED, an attach that asks nothing of a copy', { att, attRed });
  const held = (r) => { for (const s of [C1, S1]) r.keeper._reg().leases.push({ profileId: PROFILE.butX, browserKey: s._browserKey, sessionId: null, targetId: null, since: Date.now(), input: 'agent', viewers: 0, carrierLostAt: null }); return r.keeper.rejudgeLeases(PROFILE.butX, 'the list changed').detached.map((d) => d.browserKey).join(); };
  const one = held(rig), oneRed = held(rigOf(T, M.load(KP, anchored(KT, 'forkOf: linked ? null : (f && f.forkOf) || forkOfKey(f && f.browserKey), ', '', 'the one judge asks nothing of a copy'), 'judge-red')));
  ok(one === C1._browserKey && oneRed === '', 'a browser the copy holds is let go at the next look at who may use it, a stranger\'s stands; RED, a judge that asks nothing of a copy', { one, oneRed });

  // whom a share reaches, as the person's dialog lists it; and what the person reads of a copy under «What it may use»
  const live = (r) => r.windows.reachOf(APPS[1].id).rows[0].live.map((x) => x.name).sort().join(), names = live(rig), namesRed = live(rigOf(changed("{ forkPending: true, forkOf: waitingForkOf(s) }", "NO_COPY", 'whom-a-share-reaches')));
  ok(names === 'a stranger,that copy, its own conversation known' && namesRed === 'a stranger,its copy that shows no id yet,its copy that waits,that copy, its own conversation known', 'a share with everyone but X names neither X nor its copies among those it reaches; RED, without the source both copies stand there', { names, namesRed });
  const page = (D, r, s) => { const id = r.idOf(s), key = `webui:${id}`, mu = D.MU.create({ activeSessions: r.sessions, sessionKeyOf: (x, i) => `webui:${i}`, addressableId: R('src/claude-lock-capture.js').addressableId, noAgentOf: () => false, doors: { browser: () => r.keeper, windows: () => r.windows } }); return mu.factsOf(key, { webuiId: id }).then((f) => mu.answersOf(f.facts).answers.map((a) => `${a.resource} ${a.ok ? 'in' : a.code}`).sort().join(' · ')); };
  const mine = [await page(T, rig, C1), await page(T, rig, S1)], muRed = M.load(MU, anchored(read(MU), ', forkOf: f.forkOf || null }) : []; });', ' }) : []; });', 'the page hands the browser no source'), 'page-red'), kRed = rigOf(T, M.load(KP, anchored(KT, '|| forkOfKey(f && f.browserKey), ', ', ', 'the judge asks no reader'), 'judge-by-hand'));
  ok(/bp-0000f7b2 excepted/.test(mine[0]) && /win-2 excepted/.test(mine[0]) && !/ in/.test(mine[0]) && /bp-0000f7b2 in/.test(mine[1]) && /win-2 in/.test(mine[1]) && /bp-0000f7b2 in/.test(await page({ MU: muRed }, kRed, C1)), '«What it may use» says of a waiting copy what the doors do: left out where X is; RED, a page that hands the browser no source', mine);

  // a linked VibeSpace judges what it is told, and it is told no source: a copy that waits is marked, and the client asks nobody for it (its leg: test-peer-link-client ③)
  const links = async (D) => { const seen = []; D.BR.setPeerClient({ linkedProfiles: async (c) => { seen.push(c); return []; }, handleOf: () => ({ link: 'pl-1', profile: 'bp-1' }), ask: async (l, w, o) => { seen.push(o.conversation); return { ok: true, out: '' }; } }); try { for (const s of [C1, N1, X1, S1]) { await asked(D, rig, s, 'get', '/api/agent/browser/profiles'); await asked(D, rig, s, 'post', '/api/agent/browser/peer-run', { handle: 'peer:pl-1/bp-1', argv: ['read'] }); } } finally { D.BR.setPeerClient(null); } return seen.map((c) => `${c.key.startsWith('webui:') ? 'page' : c.key}${c.waits ? ' waits' : ''}`).join(); };
  const L = await links(T), Lred = await links({ BR: M.load(BR, anchored(read(BR), ', ...(f.forkPending ? { waits: true } : {}) }; };', ' }; };', 'the copy unmarked'), 'unmarked') });
  ok(L === 'page waits,page waits,page waits,page waits,c-1,c-1,c-6,c-6' && Lred === 'page,page,page,page,c-1,c-1,c-6,c-6', 'both asks of a linked VibeSpace mark a copy that waits, and nobody else; RED, unmarked', { L, Lred });

  // the person picks a browser for such a copy where the conversation it was made from is left out: the pick stands, nothing opens yet, and the page says until when
  const PK = 'src/lib/browser-profile-picker.js', said = new Function('t', `${cut(read(PK), 'export function pinSaid(r, label) {', '\n}\n').replace('export ', '')}\nreturn pinSaid;`)((w, v = {}) => w.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? '')));
  const NEXT = 'the agent’s next browser command opens it', ADDED = 'this conversation was added to the ones that can use it', LATER = 'not until this copy’s own conversation is known', picks = async (D) => {
    const r2 = rigOf(D), one = async (s, id) => { const a = await asked(D, r2, s, 'post', '/api/browser/pin', { sessionId: r2.idOf(s), profile: id }); return said(a, a.pin ? a.pin.label : ''); }, out = [await one(S1, PROFILE.butX), await one(C1, PROFILE.butX), await one(C1, PROFILE.X)];
    const set = r2.grants.set('browser-profile', PROFILE.butX, { to: [{ kind: 'conversation', key: 'c-6' }], except: ONLY_X }); if (!set.ok) throw new Error(`the row is refused: ${set.code}`);
    return [...out, await one(C1, PROFILE.butX), await one(S1, null)].join(' | '); };
  const due = (copy, both) => [`Pinned to Browser 1 — ${NEXT}`, copy, `Pinned to Browser 0 — ${NEXT} · ${ADDED}`, both, 'Unpinned — the agent’s next browser command uses a temporary browser'].join(' | ');
  const p0 = await picks(doors()), p1 = await picks({ ...doors(), BR: M.load(BR, anchored(read(BR), ', ...(waits ? { waits } : {}) };', ' };', 'the pin says nothing of the copy'), 'pin-unsaid') });
  ok(p0 === due(`Pinned: Browser 1 · ${LATER}`, `Pinned: Browser 1 · ${ADDED} · ${LATER}`) && p1 === due(`Pinned to Browser 1 — ${NEXT}`, `Pinned to Browser 1 — ${NEXT} · ${ADDED}`), 'a browser picked for a copy that is left out there with its source: the page says until when, never that the next command opens it; a stranger, and the copy where nobody left its source out, hear what they heard. RED, a pin\'s answer that says nothing of it', { p0, p1 });
}

{
  // what is written down of a copy goes by its page's name while it waits, and a word about X never finds the copy that shows X's id, though it stands first in the list
  const [, X1] = WHO.X, [, C1] = WHO['its copy that waits'], both = new Map([['w-c', { ...C1, agentToken: TOKEN }], ['w-x', X1]]), named = (D) => {
    const h = hubOf(D, both), run = h.runCaller(), key = h.keyCaller(), ch = h.channelPrincipal(both.get('w-c'), 'w-c'), kept = []; signInOf(D, both, { revoke: (k, keys) => { kept.push(...keys); return { ok: true }; } })('delete', '/api/sign-in-notices/always/:kind', { headers: PAGE, params: { kind: 'ssh' }, query: { conversation: X } });
    return [run.conversationId, run.sessionKey, run.conv, key.conversationId, key.sessionKey, ch.id, ch.sessionKey, h.keyNow(X), kept.join('+'), h.vaultUseFacts({ conversationId: X }).conversationKeys.join('+'), h.vaultUseFacts(run).conversationKeys.join('+')].map(String); };
  const now = named(doors()), red = named(changed("own = addressableId(s)", "own = s.claudeSessionId || s.backendSessionId || null", 'named-by-the-shown-id'));
  ok(now.join() === 'webui:w-c,webui:w-c,null,webui:w-c,webui:w-c,webui:w-c,webui:w-c,c-1,c-1+webui:w-x,c-1+webui:w-x,webui:w-c' && red[3] === X && red[5] === X && red[8] === 'c-1+webui:w-c' && red[10] === 'c-1+webui:w-c', 'a run, a key\'s use, a channel\'s ask keep a waiting copy under its page\'s name; an «Always» taken back for X and a stored value\'s facts for X are X\'s, the copy first in the list or not. RED, by the id it shows: a key\'s use and a channel\'s ask in X\'s name, the copy found for X\'s «Always», a stored value asked for with X\'s name beside its own', { now, red });
}

console.log('③ WHO JUDGES A CALLER, BY WHOSE FACTS');
{
  // file → [how often it judges (`admits(` / `prepareFacts(` / `hitsOf(`), how often it writes a caller's keys down, where the facts come from]
  const B = 'the builder', ROWS = {
    'src/server/connection-door.js': [1, 0, B], 'src/exit-reach.js': [1, 1, `${B}, by src/exit-proxy.js ctxFor`], 'src/exit-proxy.js': [0, 2, `${B}; what «What it may use» hands`], 'src/server/may-use.js': [1, 4, `${B}; the kept row of one that is stopped; whom one row of the grants names, for the name a person knows that row by`],
    'src/automation-keys.js': [2, 2, 'the reach: the target conversation-ops hands, its source by the builder · the use: the caller\'s own subject'], 'src/server/automation-engine.js': [5, 3, `the caller as its door resolved it, by ${B}`],
    'src/browser-login.js': [2, 4, 'what its door hands: the fill\'s (src/routes/browser.js, by the builder); the subjects of the person\'s page'], 'src/server/browser-logins.js': [4, 0, 'the same'],
    'src/browser-profiles.js': [2, 4, 'what the keeper and the routes hand; a linked VibeSpace\'s conversation by the name its side states'], 'src/server/browser-keeper.js': [0, 10, `a caller by its browser key: ${B}, by src/server/mounts-plugins-wiring.js conversationKeysIn; the record of a request`], 'src/routes/browser.js': [0, 4, B], 'src/server/browser-peer-door.js': [0, 1, 'a linked VibeSpace\'s conversation, by the name its side states'],
    'src/window-reach.js': [1, 1, 'the window engine\'s'], 'src/server/window-targets-engine.js': [1, 3, B],
    'src/vault-use-grant.js': [1, 0, 'the run\'s'], 'src/server/vault-run-door.js': [0, 3, `the caller as its door resolved it; its names by ${B}`], 'src/server/mounts-plugins-wiring.js': [0, 2, `${B}; one that no live conversation answers to, by the name its door hands`], 'src/vault-job.js': [1, 1, 'a job\'s own record: its owner as it is called now'],
    'src/channel-acl.js': [2, 1, 'one conversation id, as the asker\'s door or the roster holds it'], 'src/channel-filter.js': [9, 8, 'the same'], 'src/server/channels-engine.js': [2, 2, 'the roster\'s members'], 'src/server/channels-grants.js': [2, 2, 'the roster\'s members; the person\'s page'], 'src/server/channels-access.js': [0, 1, 'the person\'s page'],
    'src/server/sign-in-notice.js': [1, 2, `the asker its route resolved, by ${B}`], 'src/routes/sign-in-notice.js': [0, 3, `${B}; of a terminal that is nobody, its window's own word`], 'src/msg-acl.js': [1, 1, 'the conversation written TO, from the roster'],
    'src/server/grants-store.js': [1, 0, 'one principal\'s rows, for the person\'s page'], 'src/server/grants-migration.js': [6, 20, 'written examples, no caller'], 'src/grant-save.js': [3, 6, 'the same: whom an entry of a row names, asked of the row that stood and of the one that is saved'], 'src/lib/login-grant-model.js': [1, 1, 'a preview on the page, no caller'], 'src/lib/new-session-form.js': [1, 0, 'the same'], 'src/lib/new-session-model.js': [1, 1, 'the same: a conversation that does not exist yet'],
    'src/server/window-fill-engine.js': [0, 2, 'no facts: whose card it is'], 'src/server/browser-handback.js': [0, 1, 'no facts: whose card it is'], 'src/browser-takeover-request.js': [0, 2, 'no facts: whose card it is'],
  };
  const files = trackedFiles(REPO, 'src', 'server.js').filter((f) => f.endsWith('.js') && f !== 'src/grant-model.js' && f !== CF);
  const count = (t, re) => (t.match(re) || []).length, JUDGE = /(?<![\w])(?:admits|prepareFacts|hitsOf)\(/g, WRITE = /\bconversationKeys?:/g, SOURCE = /\bwaitingForkOf\(/g;
  const seen = (textOf = read) => { const o = {}, asks = []; for (const f of files) { const raw = textOf(f); if (!/admits\(|prepareFacts\(|hitsOf\(|conversationKeys?:|waitingForkOf\(/.test(raw)) continue; const t = stripComments(raw), j = count(t, JUDGE), w = count(t, WRITE); if (j || w) o[f] = [j, w]; if (count(t, SOURCE)) asks.push(f); } return { o, asks }; };
  const faults = ({ o, asks }) => [...Object.entries(o).filter(([f, [j, w]]) => !ROWS[f] || ROWS[f][0] !== j || ROWS[f][1] !== w).map(([f, x]) => `${f} ${x.join('/')}`), ...Object.keys(ROWS).filter((f) => !o[f]).map((f) => `${f} gone`), ...asks.map((f) => `${f} asks by itself what a copy is made of`)];
  const s = seen(), f0 = faults(s), judges = Object.values(ROWS).filter((r) => r[0]), sum = judges.reduce((n, r) => n + r[0], 0);
  ok(f0.length === 0 && judges.length === 24, `${sum} calls in ${judges.length} files judge a caller, each in this list with where its facts come from; and no file but the builder asks what a copy is made of`, f0);
  const plus = (rel, line) => (f) => (f === rel ? `${read(f)}\n${line}\n` : read(f));
  const reds = [plus('src/ws-create.js', 'const v = GM.admits(rows, { conversationKey: s.claudeSessionId });'), plus('src/server/connection-door.js', 'const f = { conversationKeys: [s.claudeSessionId] };'), plus('src/exit-proxy.js', 'const of = waitingForkOf(s);'), plus('src/ws-create.js', '// GM.admits(rows, { conversationKey: x }) and waitingForkOf(s), in words')].map((t) => faults(seen(t)).join());
  ok(reds.join(' | ') === 'src/ws-create.js 1/1 | src/server/connection-door.js 1/1 | src/exit-proxy.js asks by itself what a copy is made of | ', 'RED: a new judge, a door that writes its caller\'s keys by itself again, one that asks what a copy is made of; the same in a comment is none', reds);
}
console.log('④ WHERE A PERSON PICKS A CONVERSATION');
{
  // a source and its waiting copy (it shows the source's id), beside an ordinary conversation; each list is asked in both orders, and with the source stopped
  const S = { id: 'sess-s', name: 'Source', backend: 'claude', backendSessionId: X, claudeSessionId: X, cwd: '/w/one', status: 'live' }, C = { ...S, id: 'sess-f', name: 'Copy', early: { fork: true, started: [] } }, N = { ...S, id: 'sess-n', name: 'Other', backendSessionId: 'c-n', claudeSessionId: 'c-n' };
  const asRow = (s) => ({ ...s, webuiId: s.id }), appOf = (rows) => ({ sidebar: { _webuiSessions: rows, _allSessions: rows.map(asRow), _tasks: [], _getSessionTaskGroups: () => [] } });
  // …and as the hub holds them: no word of a page's, the fork's own marks
  const held = (rows) => new Map(rows.map((s) => [s.id, { name: s.name, backend: s.backend, claudeSessionId: s.claudeSessionId, backendSessionId: s.backendSessionId, ...(s.early ? { _forkRequested: true, _forkSourceId: X } : {}) }]));
  const PMd = await import('../src/lib/principal-picker-model.js'), BW = await import('../src/lib/browser-who-model.js'), words = (s, v = {}) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
  const PP = 'src/lib/principal-picker.js', FE = 'src/lib/channel-filter-editor.js', RE = 'src/lib/channel-reach-editor.js', GD = 'src/lib/channel-group-dialogs.js', CW = 'src/lib/channel-window.js', BD = 'src/lib/browser-who-dialog.js', BM = 'src/lib/browser-who-model.js', WR = 'src/window-reach.js', GMF = 'src/grant-model.js', XR = 'src/server/exit-routes.js';
  const inPage = (text, names, ...v) => new Function('PM', 't', 'groupTitle', 'archivedNamed', 'principalKindText', 'pkOf', 'EVERYONE_KEY', `${text}\nreturn ${names};`)(PMd, words, (g) => g.title, (n) => n, (k) => k, (p) => `${p.kind}:${p.id}`, 'everyone:*');
  const agents = (rows) => rows.filter((r) => r.kind === 'agent').map((r) => `${words(r.name || '')}=${r.id}`).join(), nameless = (m) => [...m].filter(([k]) => k).map(([k, s]) => `${(s && s.name) || s}=${k}`).join();
  /** each list: its file, how it is read there (→ `name=key,…` as a person is shown them), the piece the row turns on, and that piece as it was */
  const LISTS = {
    'the one list of conversations and groups (channels, connections, the vault, a machine\'s exit)': [PP, (t) => { const f = inPage(cut(t, 'function rosterFromApp(', '\n}\n'), 'rosterFromApp'); return (rows) => agents(f(appOf(rows))); }, 's.early?.fork ? null : s.backendSessionId', 's.backendSessionId'],
    'a channel\'s access': [FE, (t) => { const f = inPage(cut(t, 'function principalChoices(', '\n}\n'), 'principalChoices'); return (rows) => agents(f(appOf(rows))); }, '|| s.early?.fork || out.some(', '|| out.some('],
    'a channel\'s reach': [RE, (t) => { const f = inPage(cut(t, 'function principals(app) {', '\n}\n'), 'principals'); return (rows) => agents(f(appOf(rows))); }, 'if (!cid || s.early?.fork) continue;', 'if (!cid) continue;'],
    'the members of an agent group': [GD, (t) => { const f = inPage(`const of = (app) => { ${cut(t, '  const live = new Map(((app && app.sidebar', '\n')} return live; };`, 'of'); return (rows) => nameless(f(appOf(rows))); }, '.filter((s) => s && !s.early?.fork)', ''],
    'the names in a group\'s window': [CW, (t) => { const f = inPage(`const of = (app) => { ${cut(t, '  const liveNames = () =>', '\n')} return liveNames(); };`, 'of'); return (rows) => nameless(f(appOf(rows))); }, '.filter((s) => s && !s.early?.fork && (s.backendSessionId || s.claudeSessionId)).map((s) => [s.backendSessionId || s.claudeSessionId, s.name', '.filter((s) => s && (s.backendSessionId || s.claudeSessionId)).map((s) => [s.backendSessionId || s.claudeSessionId, s.name'],
    'a member opened from it': [CW, (t) => { const f = new Function('app', 'openSessionOf', 'showToast', 't', `${cut(t, '  const openMember = (cid) => {', '\n  };\n')} return openMember;`); return (rows) => { const got = []; for (const id of [X, 'c-n']) f(appOf(rows), (_, sid) => got.push(`${rows.find((s) => s.id === sid).name}=${id}`), () => { }, words)(id); return got.join(); }; }, '.find((x) => x && !x.early?.fork && ', '.find((x) => x && '],
    'the names of a browser\'s list': [BD, (t) => { const f = inPage(cut(t, 'function nameHelpers(', '\n}\n'), 'nameHelpers'); return (rows) => { const h = f(appOf(rows)); return [X, 'c-n'].map((id) => [id, h.nameOfConversation(id)]).filter(([, n]) => n).map(([id, n]) => `${n}=${id}`).join(); }; }, 'x && !x.early?.fork && (x.sessionId', 'x && (x.sessionId'],
    'who may use a browser': [BM, async (t, tag) => { const m = tag ? await import(M.write(BM, t, tag, { esm: true })) : BW; return (rows) => agents(m.pickerRows({ use: { mode: 'only', who: [] } }, { sessions: rows }).rows); }, '    if (s.early?.fork && !inList && !(', '    if (false && !('],
    'who a window is shared with': [WR, (t, tag) => { const m = tag ? M.load(WR, t, tag) : R(WR); return (rows) => m.pickerModel({ sessions: rows }).sessions.map((s) => `${s.name}=${s.key}`).join(); }, '    if (!row && s.early && s.early.fork) continue;', ''],
    'the subjects of the automation keys and the stored codes': [MP, (t) => (rows) => new Function('activeSessions', 'getTasks', 'automationGroupsRead', 'require', `${cut(t, 'const conversationSubjects = () => {', '\n')}\nreturn conversationSubjects();`)(held(rows), () => null, () => ({ ids: [] }), createRequire(path.join(REPO, MP))).sessions.filter((s) => s.subject.startsWith('session:')).map((s) => `${s.name}=${s.subject.slice(8)}`).join(), "const cid = require('../claude-lock-capture.js').addressableId(s);", 'const cid = s && (s.backendSessionId || s.claudeSessionId);'],
  };
  const TWO = `Source=${X},Other=c-n`, ONE = 'Other=c-n', sorted = (t) => t.split(',').sort().join(), due = [TWO, TWO, ONE].map(sorted).join(' | '), three = (f) => [[S, C, N], [C, S, N], [C, N]].map((rows) => sorted(f(rows))).join(' | ');
  const got = {}, red = {};
  for (const [name, [rel, reader, now, was]] of Object.entries(LISTS)) { got[name] = three(await reader(read(rel))); red[name] = three(await reader(anchored(read(rel), now, was, `④ ${name}`), `list-${Object.keys(red).length}`)); }
  ok(Object.values(got).every((x) => x === due), `a copy that waits is in none of ${Object.keys(LISTS).length} lists and lends its source no name: the source and the other conversation are there in either order, and with the source stopped the other alone`, got);
  ok(Object.values(red).every((x) => /Copy=/.test(x)), 'RED, each list as it read a row before: the copy is there to be picked, or named, and what is given goes to its source', red);
  // one a stored row names already — by its page's name, as a grant asked for by the copy is written — is drawn as itself and can be taken back
  const PAGE_NAME = `webui:${C.id}`, exit = (stored) => agents(inPage(cut(read(PP), 'function rosterFromApp(', '\n}\n'), 'rosterFromApp')(appOf([S, C, { ...N, id: 'sess-0', name: 'No id yet', backendSessionId: null, claudeSessionId: null }, N]), { stored }));
  const share = (Mod) => { const v = Mod.pickerModel({ sessions: [S, C, N], principals: [{ kind: 'session', id: PAGE_NAME }] }); return [v.sessions.filter((s) => s.checked).map((s) => `${s.name}=${s.key}`).join(), v.others.length].join(); };
  const heldByKey = BW.pickerRows({ use: { mode: 'only', who: [{ kind: 'session', key: 'bk-0000000c' }] } }, { sessions: [S, { ...C, browserKey: 'bk-0000000c' }, N] });
  const leftOut = (m) => { const v = m.pickerRows({ use: { mode: 'all', who: [], except: [{ kind: 'session', key: `cid:${PAGE_NAME}` }] } }, { sessions: [S, { ...C, browserKey: 'bk-0000000c' }, N] }); return `${agents(v.rows)} · ${v.exceptSelected.join()} · ${v.exceptExtra.length}`; }, BWred = await import(M.write(BM, anchored(read(BM), ".some((w) => w && w.key === `cid:webui:${s.id}`)", '.some(() => false)', 'one left out is no row'), 'left-out-no-row', { esm: true })), lo = [leftOut(BW), leftOut(BWred)];
  ok(exit([PAGE_NAME]) === `Source=${X},Copy=${PAGE_NAME},Other=c-n` && exit([X]) === TWO && share(R(WR)) === `Copy=${PAGE_NAME},0` && agents(heldByKey.rows) === `Source=${X},Copy=${C.id},Other=c-n` && heldByKey.selected.join() === `session:${C.id}`
    && lo[0] === `Source=${X},Copy=${C.id},Other=c-n · session:${C.id} · 0` && lo[1].endsWith(' · 1'), 'a copy that a list names already is drawn under its own name, and can be taken back: a machine\'s exit, a window\'s share, a browser\'s list, there also among those left out (RED: drawn as one that does not run)', { exit: exit([PAGE_NAME]), share: share(R(WR)), browser: agents(heldByKey.rows), picked: heldByKey.selected, lo });
  // …a machine's exit hands what its lists name, and offers no such copy from an empty one: nothing moves a page's name to the lasting id there but a later save of the same form
  const XD = 'src/lib/exit-access-dialog.js', asksFor = (t, stored) => { const m = /const roster = \(\) => rosterFromApp\(app, (\{[^}]*\})\);/.exec(t); return new Function('stored', `return ${m ? m[1] : '{}'};`)(stored); };
  const x0 = asksFor(read(XD), [PAGE_NAME]), x1 = asksFor(anchored(read(XD), 'rosterFromApp(app, { stored })', 'rosterFromApp(app, {})', 'the exit names nobody'), [PAGE_NAME]);
  ok(exit(x0.stored || []) === `Source=${X},Copy=${PAGE_NAME},Other=c-n` && exit(asksFor(read(XD), []).stored) === TWO && exit(x1.stored || []) === TWO, 'a machine\'s exit draws a waiting copy that its lists name, and offers none; RED, its form hands no names: the copy it names has no row', { is: exit(x0.stored || []), red: exit(x1.stored || []) });
  // …and the names beside a stored list: a row of the source is never drawn with its copy's name, nor as one that runs where the copy alone does
  const WRof = (gm) => (gm ? M.load(WR, anchored(read(WR), "require('./grant-model.js')", `require(${JSON.stringify(gm)})`, 'names by the shown id'), 'names-shown') : R(WR));
  const routes = (t, gm) => (rows) => gm.namesNow([{ kind: 'conversation', key: X, name: 'Kept' }], new Function('app', 'activeSessions', 'exitProxy', 'getTasks', `${cut(t, 'const rosterNow = () => {', '\n};\n')}\nreturn rosterNow();`)({}, held(rows), R(EP).ExitProxyManager.prototype, () => null))[0];
  const named = (gm, wr, t) => [[S, C], [C, S], [C]].map((rows) => [gm.namesNow([{ kind: 'conversation', key: X, name: 'Kept' }], { sessions: rows })[0], wr.principalsNow([{ kind: 'session', id: X, name: 'Kept' }], { sessions: rows })[0], routes(t, gm)(rows)].map((p) => (p.absent ? 'ended' : p.name)).join('+')).join(' ');
  const gmWas = M.write(GMF, anchored(read(GMF), 's && !(s.early && s.early.fork) && (s.backendSessionId', 's && (s.backendSessionId', 'a row\'s key by the shown id'), 'key-shown');
  const n0 = named(GM, R(WR), read(XR)), n1 = named(require(gmWas), WRof(gmWas), anchored(read(XR), "key.startsWith('webui:') ? null : key", 's.backendSessionId || s.claudeSessionId || null', 'the roster by the shown id'));
  ok(n0 === 'Source+Source+Source Source+Source+Source ended+ended+ended', 'a stored row of the source is drawn with the source\'s name in either order, and as ended where its waiting copy alone runs', n0);
  ok(n1 === 'Source+Source+Source Copy+Copy+Copy Copy+Copy+Copy', 'RED, a row\'s key by the id it shows: the copy\'s name on the source\'s row', n1);
}
for (const end of ends) await end();
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 100 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
