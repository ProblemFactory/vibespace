#!/usr/bin/env node
// test-caller-facts.mjs — ONE CALLER IS THE SAME CALLER AT EVERY DOOR (row B-f7b2, 主开发 r16903 (4) / r16908 / r16911, lane bl-design).
// src/caller-facts.js is the one builder of who a conversation is for the grant model. A copy that waits (a fork whose own conversation is not known yet) shows the id of the conversation
// it is made of; some doors took that id for the copy's own name, some did not hear of it. The law: it counts for «left out» alone, never for «let in».
//   ① NOTHING CHANGES for a conversation that has a name of its own, door by door: the facts of today against the reader each door had before (scripts/fixtures/caller-facts-before.mjs),
//      for each kind of conversation × each answer of the Task Groups' store
//   ② the table, door by door: X in `to` and X in `except`, asked by X, by a copy of X that waits, by that copy once its own conversation is known, by a stranger
//   ③ the census: who in src/ judges a caller, by whose facts, and who writes such facts down; a new one has no row and is red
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
scratchDir('caller-facts');
const CF = 'src/caller-facts.js', CD = 'src/server/connection-door.js', EP = 'src/exit-proxy.js', BR = 'src/routes/browser.js', MU = 'src/server/may-use.js', OP = 'src/server/conversation-ops.js';
const GM = R('src/grant-model.js'), A = R('src/automation-keys.js'), E = R('src/exit-reach.js');

/** the five doors, over the tree's own builder or a changed copy of it (`file`) */
function doors(file = null, tag = '') {
  const over = (rel, ask) => (file ? M.load(rel, anchored(read(rel), ask, `require(${JSON.stringify(file)})`, `${tag}: ${rel}`), tag) : R(rel));
  return { CD: over(CD, "require('../caller-facts.js')"), EP: over(EP, "require('./caller-facts.js')").ExitProxyManager, BR: over(BR, "require('../caller-facts.js')"), MU: over(MU, "require('../caller-facts.js')"), OP: over(OP, "require('../caller-facts.js')") };
}
/** …over the builder with one place changed */
const changed = (from, to, tag) => doors(M.write(CF, anchored(read(CF), from, to, tag), tag), tag);
const quiet = async (said, fn) => { const w = console.warn; console.warn = (m) => said.push(String(m)); try { return await fn(); } finally { console.warn = w; } };

/** what each door makes of one conversation: the fields it had before, and what it wrote into the journal */
const NOW = {
  connection: (D, s, id, g) => { const f = D.CD.create({ activeSessions: new Map([[id, s]]), getStore: () => null, getGrants: () => null, ...g }).factsOf(s, id); return [f, []]; },
  exit: (D, s, id, g, o = {}) => { const said = []; return [D.EP.prototype.ctxFor.call({ groupsOf: null, lineageOf: null, ...g, log: (m) => said.push(m) }, s, id, o), said]; },
  browser: async (D, s, id, g) => { const said = []; D.BR.setup({ activeSessions: new Map([[id, s]]), tasksForSession: g.groupsOf, lineageOf: g.lineageOf }); const f = await quiet(said, () => D.BR.sessionFacts(id)); D.BR.setup(null); return [f, said]; },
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
async function differ(D) {
  const out = [], kinds = { ...KINDS, 'a copy that waits': WAITS };
  const same = (door, what, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(`${door} · ${what}`); };
  for (const [kn, s] of Object.entries(kinds)) for (const [gn, g] of Object.entries(GROUPS)) {
    const at = `${kn} · ${gn}`;
    { const was = BEFORE.connection(s, 'w-1', g), [f, said] = NOW.connection(D, s, 'w-1', g); same('a connection', at, [pick(f, was), said], [was, []]); }
    for (const groups of [true, false]) { const log = [], was = BEFORE.exit(s, 'w-1', { ...g, groups, log: (m) => log.push(m) }), [f, said] = NOW.exit(D, s, 'w-1', g, { groups }); same(groups ? 'a machine\'s exit' : 'a machine\'s exit, its groups not asked', at, [f, said], [was, log]); }
    { const log = [], was = BEFORE.browser(s, 'w-1', { ...g, log: (m) => log.push(m) }), [f, said] = await NOW.browser(D, s, 'w-1', g); same('the browser\'s routes', at, [pick(f, was), said], [was, log]); }
  }
  const keyOf = (s, id) => (GM.conversationKeyOf(s, id).startsWith('webui:') ? `webui:${id}` : `${s.backend || 'claude'}:${GM.conversationKeyOf(s, id)}`), { addressableId } = R('src/claude-lock-capture.js');
  const mu = (sessions, row = null) => D.MU.create({ activeSessions: sessions, sessionKeyOf: keyOf, addressableId, storedRow: () => row, noAgentOf: () => false, browserKeyOf: (cid) => (cid === 'c-7' ? 'bk-00000007' : '') });
  for (const [kn, s] of Object.entries(kinds)) { const was = BEFORE.mayUse({ s, id: 'w-1' }, null, keyOf(s, 'w-1')), r = await mu(new Map([['w-1', s]])).factsOf(keyOf(s, 'w-1'), { webuiId: 'w-1' }); same('«What it may use»', kn, pick(r.facts || {}, was), was); }
  for (const [kn, row, key] of [['a stopped one', { backend: 'claude', backendSessionId: 'c-7', cwd: '/w' }, 'claude:c-7'], ['a stopped one with no browser', { backend: 'codex', sessionId: 'th-8' }, 'codex:th-8'], ['a stopped one its row does not name', { cwd: '/w' }, 'claude:c-9']]) { const was = BEFORE.mayUse(null, row, key, (cid) => (cid === 'c-7' ? 'bk-00000007' : '')), r = await mu(new Map(), row).factsOf(key); same('«What it may use»', kn, pick(r.facts || {}, was), was); }
  for (const [kn, s] of Object.entries(kinds)) {
    let t = null; await D.OP.automationVerbs({ activeSessions: new Map([['w-1', s]]), ops: { conversationStatus: () => ({ ok: true }) } })['conversations.status']({ target: 'w-1' }, { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: (x) => { t = x; return { ok: false }; } });
    same('an automation key\'s reach', kn, t && (t.forkOf ? { forkOf: t.forkOf } : {}), BEFORE.target(s));
  }
  return out;
}
{
  const d = await differ(doors()), n = (Object.keys(KINDS).length + 1) * Object.keys(GROUPS).length;
  ok(d.length === 0, `each door hands the model what it handed before, field by field, and says the same in the journal: ${Object.keys(KINDS).length + 1} kinds of conversation × ${n / (Object.keys(KINDS).length + 1)} answers of the Task Groups' store; stopped ones at «What it may use»; a key's targets`, d.slice(0, 6));
  // one place of the builder changed at a time → which doors tell it from before (first word of each)
  const RED = [
    ["{ browser: browserKey }", "{ browser: false }", 'no-browser-key', 'the browser\'s routes,«What it may use»'],
    ["{ browser: browserKey }", "{ browser: true }", 'browser-key-to-all', 'a connection,a machine\'s exit'],
    [".filter((k) => k !== 'webui:');", ".filter((k) => !k.startsWith('webui:') || !own);", 'no-page-beside-an-id', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»'],
    ["windowNames(s, id === undefined || id === null ? '' : id, { browser: browserKey })", "[`webui:${id}`, browserKey && s._browserKey ? s._browserKey : ''].filter(Boolean)", 'a-window-that-went-on-keeps-its-names', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»'],
    ["...(s._nobody ? { nobody: true } : {}),", "", 'nobody-is-not-said', 'a machine\'s exit'],
    ["`${s.backend || 'claude'}:${own}`", "`claude:${own}`", 'always-claude', 'a machine\'s exit,«What it may use»'],
    ["own = addressableId(s)", "own = s.claudeSessionId || s.backendSessionId || null", 'the-shown-id-its-own', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»'],
    ["{ forkPending: true, forkOf: waitingForkOf(s) }", "NO_COPY", 'no-word-of-its-source', 'a connection,a machine\'s exit,the browser\'s routes,«What it may use»,an automation key\'s reach'],
    ["if (said.unread) { groupsUnreadable = true; unread = true; } else", "", 'being-read-taken-for-known', 'a connection,a machine\'s exit,the browser\'s routes'],
    ["else if (GM.stillReading(groupIds)) unread = true;", "", 'an-archived-one-not-waited-for', 'a machine\'s exit'],
    ["} catch (e) { groupIds = []; groupsUnreadable = true; threw('groups', e); }", "} catch { groupIds = []; }", 'a-failed-read-is-none', 'a connection,a machine\'s exit,the browser\'s routes'],
    ["groupsUnreadable = true; threw('lineage', e);", "", 'no-road-is-no-parents', 'a connection,a machine\'s exit,the browser\'s routes'],
    ["if ((!groupsUnreadable || groupIds.length) && typeof lineageOf", "if (!groupsUnreadable && typeof lineageOf", 'no-road-of-a-list-being-read', 'a connection,a machine\'s exit,the browser\'s routes'],
    ["spelled([id, browserKey]), sessionKeys: id ?", "spelled([id]), sessionKeys: id ?", 'a-stopped-one-without-its-browser', '«What it may use»'],
  ];
  for (const [from, to, tag, want] of RED) {
    const got = [...new Set((await differ(changed(from, to, tag))).map((x) => x.split(' · ')[0].replace(', its groups not asked', '')))];
    ok(got.sort().join() === want.split(',').sort().join(), `RED (${tag.replace(/-/g, ' ')}): told apart at ${want.split(',').length === 5 ? 'all five' : want}`, got);
  }
}

console.log('② X IN «MAY USE» AND X IN «EXCEPT», DOOR BY DOOR');
const X = 'c-1', EVERYONE = [{ kind: 'everyone' }], ONLY_X = [{ kind: 'conversation', key: X }];
const WHO = { X: ['w-x', KINDS['a chat']], 'its copy that waits': ['w-c', WAITS], 'that copy, its own conversation known': ['w-c', { ...WAITS, claudeSessionId: 'c-8', backendSessionId: 'c-8', _forkRequested: false }], 'a stranger': ['w-s', { backend: 'claude', claudeSessionId: 'c-6', backendSessionId: 'c-6' }] };
/** a door's own verdict on `s` under one row → 'in' | the refusal's code */
const DOORS = {
  'a connection': (D, s, id, to, except) => { const v = GM.admits([{ door: 'connection', resource: 'cn-0000000000c1', to, except }], NOW.connection(D, s, id, {})[0]); return v.ok ? 'in' : v.code; },
  'a machine\'s exit': (D, s, id, to, except) => { const g = { mode: to === EVERYONE ? 'everyone' : 'only', who: to === EVERYONE ? [] : to, except }, v = E.exitVerdict({ use: g, run: { mode: 'nobody', who: [], except: [] } }, 'use', NOW.exit(D, s, id, {})[0]); return v.ok ? 'in' : v.code; },
  'an automation key\'s reach': async (D, s, id, to, except) => { let v = null; await D.OP.automationVerbs({ activeSessions: new Map([[id, s]]), ops: { conversationStatus: () => ({ ok: true }) } })['conversations.status']({ target: id }, { caller: { conversationId: 'c-x' }, keyId: 'k-1', reach: (t) => { v = A.reachVerdict({ keyId: 'k-1', caller: 'c-x', target: t, reach: 'instance', reachRows: [{ door: 'automation-key-reach', resource: 'ag-1', to, except }] }); return v; } }); return v.ok ? 'in' : v.code; },
};
/** → per door: `<row let in>/<row left out>` for each of WHO, in order */
async function table(D) {
  const out = {};
  for (const [door, ask] of Object.entries(DOORS)) { out[door] = []; for (const [id, s] of Object.values(WHO)) out[door].push(`${await ask(D, s, id, ONLY_X, [])}/${await ask(D, s, id, EVERYONE, ONLY_X)}`); }
  return out;
}
{
  const t = await table(doors()), law = { 'a connection': 'in/excepted,fork_pending/excepted,not_granted/in,not_granted/in', 'a machine\'s exit': 'in/excepted,fork_pending/excepted,not_granted/in,not_granted/in', 'an automation key\'s reach': 'in/excepted,not_granted/excepted,not_granted/in,not_granted/in' };
  ok(Object.keys(t).length === 3 && Object.entries(law).every(([door, want]) => t[door].join() === want), `what X was given is X's alone, and what X is left out of its copy is left out of too, while it waits; with a conversation of its own the copy is anybody (${Object.keys(law).join(' · ')}; a website login: test-vault-seed-login-own ⑦)`, t);
  const [own, dumb] = [await table(changed("own = addressableId(s)", "own = s.claudeSessionId || s.backendSessionId || null", 'table-shown-id')), await table(changed("{ forkPending: true, forkOf: waitingForkOf(s) }", "NO_COPY", 'table-no-source'))];
  ok(own['a connection'][1] === 'in/excepted' && own['a machine\'s exit'][1] === 'in/excepted', 'RED, the id it shows taken for its own: the copy is let in by what its source was given', own);
  ok(Object.values(dumb).every((l) => l[1] === 'not_granted/in'), 'RED, no word of what it is a copy of: everyone but its source is everyone, and the copy too', dumb);
}

console.log('③ WHO JUDGES A CALLER, BY WHOSE FACTS');
{
  // file → [how often it judges (`admits(` / `prepareFacts(` / `hitsOf(`), how often it writes a caller's keys down, where the facts come from]
  const B = 'the builder', ROWS = {
    'src/server/connection-door.js': [1, 0, B], 'src/exit-reach.js': [1, 1, `${B}, by src/exit-proxy.js ctxFor`], 'src/exit-proxy.js': [0, 2, `${B}; what «What it may use» hands`], 'src/server/may-use.js': [1, 3, `${B}; the kept row of one that is stopped`],
    'src/automation-keys.js': [2, 2, 'the reach: the target conversation-ops hands, its source by the builder · the use: the caller\'s own subject'], 'src/server/automation-engine.js': [5, 3, 'the caller as its door resolved it'],
    'src/browser-login.js': [2, 4, 'what its door hands: the fill\'s (src/routes/browser.js, by the builder); the subjects of the person\'s page'], 'src/server/browser-logins.js': [4, 0, 'the same'],
    'src/browser-profiles.js': [2, 4, 'what the keeper and the routes hand; a linked VibeSpace\'s conversation by the name its side states'], 'src/server/browser-keeper.js': [0, 10, 'a caller by its browser key; the record of a request'], 'src/routes/browser.js': [0, 4, B], 'src/server/browser-peer-door.js': [0, 1, 'a linked VibeSpace\'s conversation, by the name its side states'],
    'src/window-reach.js': [1, 1, 'the window engine\'s'], 'src/server/window-targets-engine.js': [1, 4, 'the live session, read there'],
    'src/vault-use-grant.js': [1, 0, 'the run\'s'], 'src/server/vault-run-door.js': [0, 3, 'the caller as its door resolved it'], 'src/server/mounts-plugins-wiring.js': [0, 3, 'the live session, read there'], 'src/vault-job.js': [1, 1, 'a job\'s own record: its owner as it is called now'],
    'src/channel-acl.js': [2, 1, 'one conversation id, as the asker\'s door or the roster holds it'], 'src/channel-filter.js': [7, 6, 'the same'], 'src/server/channels-engine.js': [2, 2, 'the roster\'s members'], 'src/server/channels-grants.js': [2, 2, 'the roster\'s members; the person\'s page'], 'src/server/channels-access.js': [0, 1, 'the person\'s page'],
    'src/server/sign-in-notice.js': [1, 2, 'the asker its route resolved'], 'src/routes/sign-in-notice.js': [0, 2, 'the live session, read there'], 'src/msg-acl.js': [1, 1, 'the conversation written TO, from the roster'],
    'src/server/grants-store.js': [1, 0, 'one principal\'s rows, for the person\'s page'], 'src/server/grants-migration.js': [6, 20, 'written examples, no caller'], 'src/lib/login-grant-model.js': [1, 1, 'a preview on the page, no caller'], 'src/lib/new-session-form.js': [1, 0, 'the same'], 'src/lib/new-session-model.js': [1, 1, 'the same: a conversation that does not exist yet'],
    'src/server/window-fill-engine.js': [0, 2, 'no facts: whose card it is'], 'src/server/browser-handback.js': [0, 1, 'no facts: whose card it is'], 'src/browser-takeover-request.js': [0, 2, 'no facts: whose card it is'],
  };
  const files = trackedFiles(REPO, 'src', 'server.js').filter((f) => f.endsWith('.js') && f !== 'src/grant-model.js' && f !== CF);
  const count = (t, re) => (t.match(re) || []).length, JUDGE = /(?<![\w])(?:admits|prepareFacts|hitsOf)\(/g, WRITE = /\bconversationKeys?:/g, SOURCE = /\bwaitingForkOf\(/g;
  const seen = (textOf = read) => { const o = {}, asks = []; for (const f of files) { const raw = textOf(f); if (!/admits\(|prepareFacts\(|hitsOf\(|conversationKeys?:|waitingForkOf\(/.test(raw)) continue; const t = stripComments(raw), j = count(t, JUDGE), w = count(t, WRITE); if (j || w) o[f] = [j, w]; if (count(t, SOURCE)) asks.push(f); } return { o, asks }; };
  const faults = ({ o, asks }) => [...Object.entries(o).filter(([f, [j, w]]) => !ROWS[f] || ROWS[f][0] !== j || ROWS[f][1] !== w).map(([f, x]) => `${f} ${x.join('/')}`), ...Object.keys(ROWS).filter((f) => !o[f]).map((f) => `${f} gone`), ...asks.map((f) => `${f} asks by itself what a copy is made of`)];
  const s = seen(), f0 = faults(s), judges = Object.values(ROWS).filter((r) => r[0]), sum = judges.reduce((n, r) => n + r[0], 0);
  ok(f0.length === 0 && judges.length === 23, `${sum} calls in ${judges.length} files judge a caller, each in this list with where its facts come from; and no file but the builder asks what a copy is made of`, f0);
  const plus = (rel, line) => (f) => (f === rel ? `${read(f)}\n${line}\n` : read(f));
  const reds = [plus('src/ws-create.js', 'const v = GM.admits(rows, { conversationKey: s.claudeSessionId });'), plus('src/server/connection-door.js', 'const f = { conversationKeys: [s.claudeSessionId] };'), plus('src/exit-proxy.js', 'const of = waitingForkOf(s);'), plus('src/ws-create.js', '// GM.admits(rows, { conversationKey: x }) and waitingForkOf(s), in words')].map((t) => faults(seen(t)).join());
  ok(reds.join(' | ') === 'src/ws-create.js 1/1 | src/server/connection-door.js 1/1 | src/exit-proxy.js asks by itself what a copy is made of | ', 'RED: a new judge, a door that writes its caller\'s keys by itself again, one that asks what a copy is made of; the same in a comment is none', reds);
}
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 60 })) ok(c.pass, c.name, c.detail);
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass})`);
process.exit(fail ? 1 : 0);
