#!/usr/bin/env node
// test-may-use.mjs — unit «what it may use» (the owner, 2026-11-17: «话说现在似乎没办法根据对话看到它到底有什么channel之类的
// 权限？»): Session Properties shows, for one existing conversation, everything it may use NOW — door by door, BY WHAT, the
// 「除了」 that takes it out said too — through each door's OWN verdict. PURE src/may-use-model.js + ORCH src/server/may-use.js
// + the channel door's lister (src/server/channels-access.js mayUseFor) over a REAL grants store and the REAL channel reader.
// No hub, no browser, no CLI.
//   ① the model: the owner's order (sessions, channels first, browser, vault, keys, exits, windows, built-ins last); the two
//      target doors not shown; the doors' words for «by what» in one spelling; a 「除了」 and «unknown» listed, other refusals
//      not; a long list = NAMED_MAX names + the count; a Terminal with no agent lists no resource
//   ② EVERY ROW A DOOR ADMITS IS IN THE VIEW — RED CONTROL: a patched model that drops one door's rows (a mutant copy) is caught
//   ③ the facts: LIVE (its id, its webui key, its browser key, its Task Groups) · NOT LIVE (the sessions list's row, the durable
//      browser binding, no webui key) · the Task Group store unreadable ⇒ «unknown», every door told · no such conversation
//      ⇒ not_found · a Terminal ⇒ no door asked
//   ④ a door that throws answers its part as unknown, by name; the other parts stand
//   ⑤ the channel door, real: an account granted through a Task Group (its 「除了」 drawn), an account it ticked itself, a rule,
//      a single conversation (access + the owner's row ADD: one answer), a conversation a 「除了」 takes it out of, a
//      notification that wakes it, a raw-API tier — each under its account
//   ⑥ THE COST (主开发's law): 200 000 channel conversation rows and a few hundred grants — the whole answer under BUDGET_MS of
//      the loop, the time PRINTED; the channel part never walks the conversations (a counting index proves it)
//   ⑦ the route: an agent's / a job's bearer is refused human_only (THE person verdict), the page's own request answered
//   ⑨–⑬ CURE r1 (主开发 22:28Z): MUST 1 the door's per-entry rule (an everyone-except-its-group account it ticked is its OWN
//      tick — RED: the whole-row rule), MUST 2 «may request» is its own answer (RED: a lister that drops the level), MUST 3 exits
//      and windows never cut, SHOULD e a 「除了」 said behind three granted rows + sums of the granted only, SHOULD a a stopped
//      conversation from the KEPT rows inside the budget (a sweep only when none; paused said), SHOULD b an untick says why
//   ⑮–⑰ THE MOVE ONTO int411 8cef0006a (the meetings of logic): ⑮ the Task Groups are asked with the conversation's machine, as
//      every door asks since B-df5f (RED: the copy without it); ⑯ the exit lister answers as the door does after B-48a4 (RED: a lister
//      that drops the groups); ⑰ Session Properties holds B-460d's CPU priority row and the «What it may use» section, each once
//   ⑱–⑲ THE HOSTED CURE (主开发 00:53Z): ⑱ the section's ref is made ONCE at the window's scope (a ref made inside render kept the
//      first render's DOM alive — test-record-clear-client's heap leg); ⑲ the asked scroll lands on the section on the page at
//      the frame, the flag cleared only after it (RED: each release form planted back)
//   ⑳–㉑ THE BOX PROOF'S CURE (主开发 04:23Z): ⑳ a group is named from the hub's answer first (a just-made group drew by its id);
//      ㉑ the asked scroll lands after the answer is drawn — the flag held until then, the section's paint asks again (RED each)
//   ⑭ THE RESTACK ONTO 2.369.410: the key lister reads the door's LIVE grants (a once-grant from before a restart is not
//      listed; RED: a lister over the raw store) — the release's B-3190 follow-up made the key door read them
//   ㉒ B-5b8a (主开发 r7479 / r7558): the sign-in notice's «Sign-in credentials» kind is in the view ONLY where the notice applies (the facts'
//      signInNotice: the backend's harness declares the notice's PreToolUse local hook — the REAL harness registry — on this machine,
//      or, B-1bdf unit 2a (主开发 r9179), on a PAIRED machine ONLY from that machine's register receipt) or a sign-in row stands for
//      the conversation: a Codex conversation and a Terminal draw none; a local Claude one draws it (its empty words); a paired
//      Claude one draws it with what its receipt says — on, off («not on there»), unknown (no receipt this hub holds: «not known
//      there»), never on without it; a Codex one a row names draws it with that row (RED: each clause cut)
//   ⑧ THE FORM'S ROWS BYTE FOR BYTE: src/lib/may-use-rows.js renders what the released form's closures rendered (a frozen copy of
//      2.369.407's, scripts/fixtures/may-use/) over the same rows — the lift changed no byte
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? '\n    ' + JSON.stringify(extra).slice(0, 1500) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const M = require(path.join(REPO, 'src/may-use-model.js'));
const MU = require(path.join(REPO, 'src/server/may-use.js'));
const GS = require(path.join(REPO, 'src/server/grants-store.js'));
const ChannelsGrants = require(path.join(REPO, 'src/server/channels-grants.js'));
const ChannelsAccess = require(path.join(REPO, 'src/server/channels-access.js'));

const A = (door, resource, extra) => ({ door, resource, name: resource, ...extra });
console.log('— ① THE MODEL: the owner\'s order, by what, the two target doors not shown, a long list bounded');
{
  const v = M.viewOf({ facts: { live: true, signInNotice: true, groups: [{ id: 'g1', name: 'Lane' }] }, answers: [
    A('exit', 'h1:use', { ok: true, via: 'session' }), A('window', 'w1', { ok: true, via: 'self-open' }), A('browser-profile', 'p1', { ok: true, via: 'task', groupId: 'g1' }),
    A('browser-profile', 'p2', { ok: true, via: 'all' }), A('automation-key-use', 'k1', { ok: false, code: 'excepted', except: { kind: 'group', id: 'g1' } }),
    A('automation-key-use', 'k2', { ok: false, code: 'not_granted' }), A('automation-key-reach', 'r1', { ok: true, via: 'everyone' }), A('group-visibility', 'g1', { ok: true, via: 'everyone' }),
    A('vault-use', 'v:a#value', { ok: false, code: 'groups_unreadable' }), A('window', 'w2', { ok: true, via: 'a-word-nobody-knows' }),
  ] });
  ok(JSON.stringify(v.kinds.map((k) => k.kind)) === JSON.stringify(['sessions', 'channels', 'browser', 'vault', 'keys', 'exits', 'windows', 'signin', 'builtins']), '① the kinds in THE OWNER\'S ORDER: sessions, channels first among the resources, browser, vault, keys, exits, windows, the sign-in notice\'s «Always» (B-1bdf cure r6943 — for a conversation that can meet the notice, B-5b8a: ㉒), the built-ins last', v.kinds.map((k) => k.kind));
  const all = JSON.stringify(v);
  ok(!all.includes('"r1"') && !all.includes('group-visibility') && M.NOT_SHOWN['automation-key-reach'] && M.NOT_SHOWN['group-visibility'], '① the two TARGET doors (a key acting ON it, its group shown to outsiders) are not shown — named in NOT_SHOWN');
  const br = v.kinds.find((k) => k.kind === 'browser');
  ok(br.profiles[0].via === 'group' && br.profiles[0].groupId === 'g1' && br.profiles[1].via === 'everyone', '① «by what» in one spelling: browser-profiles\' task / all ⇒ group (its id) / everyone; its own before a group\'s before everyone\'s', br.profiles);
  const ex = v.kinds.find((k) => k.kind === 'exits').rows[0], wi = v.kinds.find((k) => k.kind === 'windows').rows;
  ok(ex.via === 'self' && wi[0].via === 'self' && wi[1].state === 'unknown', '① exit-reach\'s session and window-reach\'s self-open ⇒ itself; a door word this release does not know is UNKNOWN, never guessed', { ex, wi });
  const keys = v.kinds.find((k) => k.kind === 'keys').rows;
  ok(keys.length === 1 && keys[0].state === 'excepted' && keys[0].except.kind === 'group', '① a 「除了」 is listed (and names the exception); a plain «not granted» is not', keys);
  ok(v.kinds.find((k) => k.kind === 'vault').use[0].state === 'unknown', '① its Task Groups unreadable ⇒ the row says UNKNOWN, never «none»');
  // (windows, exits and — since r5746 unit two — the keys are never cut: ⑪; the bound every cut kind takes is bounded() itself)
  const many = M.bounded(Array.from({ length: 40 }, (_, i) => A('automation-key-use', 'k' + String(i).padStart(2, '0'), { ok: true, via: 'everyone' })).map(M.rowOf).filter(Boolean));
  ok(many.rows.length === M.NAMED_MAX && many.more === 40 - M.NAMED_MAX, `① a list that can run to hundreds: ${M.NAMED_MAX} by name and the COUNT of the rest (no «show more»)`, { n: many.rows.length, more: many.more });
  const sh = M.viewOf({ facts: { noAgent: true }, answers: [A('exit', 'h1:use', { ok: true, via: 'everyone' })] });
  ok(JSON.stringify(sh.kinds.map((k) => k.kind)) === '["sessions","builtins"]' && sh.facts.noAgent, '① a Terminal with no agent: no resource lists (the form\'s one sentence is the page\'s)', sh.kinds.map((k) => k.kind));
}

console.log('— ② EVERY ROW A DOOR ADMITS IS IN THE VIEW — RED CONTROL: a model that drops one door\'s rows');
const BATTERY = [
  A('exit', 'h1:use', { ok: true, via: 'session' }), A('exit', 'h2:run', { ok: true, via: 'group', groupId: 'g1' }), A('window', 'w1', { ok: true, via: 'everyone' }),
  A('browser-profile', 'p1', { ok: true, via: 'conversation' }), A('browser-login', 'l1', { ok: true, via: 'own' }), A('vault-use', 'v1', { ok: true, via: 'group', groupId: 'g1' }),
  A('vault-job', 'j1', { ok: true, via: 'conversation' }), A('automation-key-use', 'k1', { ok: true, via: 'everyone' }),
  A('channel-reach', 'conversation:a1/c1', { ok: true, via: 'conversation', parent: 'account:a1' }), A('channel-watch', 'account:a1', { ok: true, via: 'group', groupId: 'g1', parent: 'account:a1' }),
  A('channel-api', 'a1', { ok: true, via: 'everyone', parent: 'account:a1' }),
];
function omitted(model) {
  const v = model.viewOf({ answers: BATTERY, accounts: [{ id: 'a1', label: 'Inbox', state: 'none' }] });
  const seen = new Set();
  const walk = (x) => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.door && x.resource && x.state === 'ok') seen.add(`${x.door}|${x.resource}`); Object.values(x).forEach(walk); } };
  walk(v.kinds);
  return BATTERY.filter((a) => !seen.has(`${a.door}|${a.resource}`)).map((a) => `${a.door}|${a.resource}`);
}
{
  const miss = omitted(M);
  ok(miss.length === 0, '② every admitted answer of the eleven-row battery (all ten shown doors) is in the view', miss);
  const MC = mutantCopies('may-use', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/may-use-model.js'), 'utf8');
  const patched = editAnchor(src, "if (!a || typeof a !== 'object' || !DOOR_KIND[a.door]) return null;", "if (!a || typeof a !== 'object' || !DOOR_KIND[a.door] || a.door === 'exit') return null;", "src/may-use-model.js");
  ok(patched !== src, '② (the drop patch applied)');
  const copy = require(MC.write('src/may-use-model.js', patched, 'drop-exit'));
  const red = omitted(copy);
  ok(red.length === 2 && red.every((k) => k.startsWith('exit|')), '② RED CONTROL: the patched model that drops the exit door\'s rows is CAUGHT (both exit rows named as omitted)', red);
  for (const r of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 1, label: '② ' })) ok(r.pass, r.name, r.detail);
}

function rig({ sessions = [], stored = [], groupsThrow = false, doors = {}, noAgent = () => false, onGroups = null, groupsAs = null, mod = MU, grants = null } = {}) {
  const activeSessions = new Map(sessions.map((s) => [s.id, s]));
  const seen = [];
  const mk = (name) => ({ [name === 'browser' ? 'admitsFor' : 'mayUseFor']: (f) => { seen.push({ name, f }); return []; } });
  const D = { channels: { mayUseFor: (f) => { seen.push({ name: 'channels', f }); return { accounts: [], answers: [] }; } }, browser: mk('browser'), logins: mk('logins'), vaultUse: mk('vaultUse'), automation: mk('automation'), exits: mk('exits'), windows: mk('windows'), ...doors };
  const mu = mod.create({
    activeSessions, sessionKeyOf: (s, id) => (s.backendSessionId ? `${s.backend}:${s.backendSessionId}` : `webui:${id}`), addressableId: (s) => s.backendSessionId || null,
    storedRow: async (key) => stored.find((r) => r.sessionKey === key) || null,
    groupsOf: (q) => { if (onGroups) onGroups(q); if (groupsThrow) throw new Error('tasks.json unreadable'); if (groupsAs) return groupsAs; return q.sessionKey === 'codex:c1' || q.cwd === '/w/lane' ? [{ id: 'g1', title: 'Lane' }] : []; },
    noAgentOf: noAgent, browserKeyOf: (cid) => (cid === 'c9' ? 'bk-0000beef' : ''), grants, doors: D, log: () => { },
  });
  return { mu, seen };
}
console.log('— ③ THE FACTS: live, not live (its stored facts), unknown groups, no such conversation, a Terminal');
{
  const R = rig({ sessions: [{ id: 'sess-1', backend: 'codex', backendSessionId: 'c1', cwd: '/x', _browserKey: 'bk-00001111' }] });
  const f = (await R.mu.factsOf('codex:c1')).facts;
  ok(f.live && JSON.stringify(f.conversationKeys) === JSON.stringify(['c1', 'webui:sess-1', 'bk-00001111']) && JSON.stringify(f.groupIds) === '["g1"]' && f.groups[0].name === 'Lane',
    '③ LIVE: its conversation id, its webui key, its browser key; its Task Groups by groupsForSession (named)', f);
  const S = rig({ stored: [{ sessionKey: 'claude:c9', backend: 'claude', backendSessionId: 'c9', cwd: '/w/lane', status: 'stopped' }] });
  const g = (await S.mu.factsOf('claude:c9')).facts;
  ok(!g.live && JSON.stringify(g.conversationKeys) === JSON.stringify(['c9', 'bk-0000beef']) && !g.conversationKeys.some((k) => k.startsWith('webui:')) && JSON.stringify(g.groupIds) === '["g1"]',
    '③ NOT LIVE: the sessions list\'s row (its id, its folder ⇒ its group), the durable browser binding, NO webui key', g);
  const U = rig({ sessions: [{ id: 'sess-2', backend: 'claude', backendSessionId: 'c2', cwd: '/x' }], groupsThrow: true });
  const r = await U.mu.viewFor('claude:c2');
  ok(r.ok && r.view.facts.groupsUnknown && U.seen.length === 7 && U.seen.every((x) => (x.f.groupsUnreadable === true)), '③ the Task Group store unreadable ⇒ the facts say UNKNOWN and every one of the seven door listers is told (groupsUnreadable)', U.seen.map((x) => x.name));
  ok((await U.mu.viewFor('claude:nobody')).code === 'not_found', '③ no conversation with that key live or listed ⇒ not_found');
  // row B-96a4: the one group of this conversation is archived: no group is named, and every door judges by its mark
  const GM = require('../src/grant-model.js'), OF = [{ id: 'sess-4', backend: 'claude', backendSessionId: 'c4', cwd: '/x' }], as = () => Object.assign([], { ids: [GM.markOut('g1')] });
  const handed = async (mod) => { const A = rig({ sessions: OF, groupsAs: as(), mod }), v = await A.mu.viewFor('claude:c4'), x = (await A.mu.factsOf('claude:c4')).facts; return { ok: v.ok, named: x.groups.length, ids: x.groupIds, doors: A.seen.filter((s) => JSON.stringify(s.name === 'browser' ? s.f.taskIds : s.f.groupIds) === JSON.stringify([GM.markOut('g1')])).length, of: A.seen.length }; };
  const arch = await handed(MU), MCg = mutantCopies('may-use-archived', REPO), MSRC = fs.readFileSync(path.join(REPO, 'src/server/may-use.js'), 'utf8');
  ok(arch.ok && arch.named === 0 && arch.ids.length === 1 && arch.doors === 7 && arch.of === 7, '③ the one group ARCHIVED: none is named, and each of the seven door listers is handed its mark (an «Except» still holds)', arch);
  const names = await handed(MCg.load('src/server/may-use.js', anchored(MSRC, 'groupIds = Array.isArray(said.ids) ? said.ids.map(str) : groups.map((g) => g.id);', 'groupIds = groups.map((g) => g.id);', 'the doors are handed the living groups alone'), 'names-alone'));
  ok(names.ok && names.doors === 0 && names.ids.length === 0, '③ RED (the named groups alone): the page says a door is open that leaves the archived group out', names);
  const T = rig({ sessions: [{ id: 'sess-3', backend: 'shell', cwd: '/x' }], noAgent: (b) => b === 'shell' });
  const t = await T.mu.viewFor('webui:sess-3');
  ok(t.ok && t.view.facts.noAgent && T.seen.length === 0, '③ a Terminal with no agent: no door is asked at all', T.seen.map((x) => x.name));
}

console.log('— ④ A DOOR THAT THROWS answers its part as unknown, by name; the others stand');
{
  const R = rig({ sessions: [{ id: 'sess-1', backend: 'codex', backendSessionId: 'c1', cwd: '/x' }], doors: {
    exits: { mayUseFor: () => { throw new Error('hosts.json gone'); } }, windows: { mayUseFor: () => [{ door: 'window', resource: 'w1', name: 'Editor', ok: true, via: 'everyone' }] } } });
  const r = await R.mu.viewFor('codex:c1');
  const ex = r.view.kinds.find((k) => k.kind === 'exits'), wi = r.view.kinds.find((k) => k.kind === 'windows');
  ok(r.ok && ex.rows.length === 1 && ex.rows[0].state === 'unknown' && wi.rows[0].name === 'Editor' && r.ms.parts.exits !== undefined, '④ the exits part failed ⇒ ONE unknown row there; the windows part answered as usual; each part timed', { ex, wi, ms: r.ms });
}

/** A REAL channel door over a memory grants store: channels-access with the smallest engine context it reads. */
function channelRig({ conversations = 0, extraConvRows = 0, Access = ChannelsAccess } = {}) {
  const store = GS.create({ memory: true });
  const set = (door, res, to, except = []) => { const w = store.set(door, res, { to, except }, 'user'); if (!w.ok) throw new Error(`${door} ${res}: ${w.code} ${w.error || ''}`); };
  set('channel-reach', 'account:a1', [{ kind: 'group', id: 'g1', authority: 'send' }], [{ kind: 'conversation', key: 'c-left' }]);
  set('channel-reach', 'account:a2', [{ kind: 'conversation', key: 'c1', authority: 'draft' }]);
  set('channel-reach', 'rule:p1', [{ kind: 'everyone' }]);
  set('channel-reach', 'conversation:a2/x1', [{ kind: 'conversation', key: 'c1', authority: 'send' }]);
  set('channel-reach', 'conversation:a2/x1#user', [{ kind: 'group', id: 'g1', level: 'visible' }]);
  set('channel-reach', 'conversation:a1/x2', [{ kind: 'group', id: 'g1' }], [{ kind: 'conversation', key: 'c1' }]);
  set('channel-watch', 'account:a2', [{ kind: 'conversation', key: 'c1' }]);
  set('channel-api', 'a1', [{ kind: 'group', id: 'g1', tier: 'read' }]);
  for (let i = 0; i < extraConvRows; i++) set('channel-reach', `conversation:a1/n${i}`, [{ kind: 'conversation', key: `other-${i % 50}` }, { kind: 'group', id: `gx${i % 7}` }]);
  const live = {};
  for (let i = 0; i < conversations; i++) live[`a1/n${i}`] = { adapterId: 'a1', convId: `n${i}`, title: `Thread ${i}` };
  live['a2/x1'] = { adapterId: 'a2', convId: 'x1', title: 'Billing thread' }; live['a1/x2'] = { adapterId: 'a1', convId: 'x2', title: 'Ops thread' };
  let walked = 0;
  const liveProxy = new Proxy(live, { ownKeys(t) { walked++; return Reflect.ownKeys(t); } });
  const tables = { patternAssignments: { p1: { id: 'p1', adapterId: 'a1', name: 'Invoices rule', access: [], watchers: [] } }, accountAssignments: {} };
  const CG = ChannelsGrants.create({ grants: store });
  const adapters = [{ id: 'a1', kind: 'gmail', label: 'Work mail', enabled: true }, { id: 'a2', kind: 'lark', label: 'Team chat', enabled: true }, { id: 'dlg', kind: 'agents', label: 'Agents' }];
  const registry = { get: (kind) => (kind === 'agents' ? require(path.join(REPO, 'src/channels/agents.js')) : { reach: 'grants' }) };   // the agents module's OWN declaration (listed: false, reach: msg-acl)
  const ctx = { store: { index: { live: () => liveProxy, table: (n) => tables[n] || {}, peek: (k) => live[k] } }, adapterRecords: () => ({ adapters }), registry, humanNameOf: (rec, en) => en.title, CG, log: () => { } };
  const access = Access.create(ctx);
  return { store, access, walkedCount: () => walked };
}
console.log('— ⑤ THE CHANNEL DOOR, REAL: accounts in the form\'s rows, rules, single conversations, notifications, raw API');
{
  const { access } = channelRig();
  const r = access.mayUseFor({ cid: 'c1', conversationKeys: ['c1', 'webui:sess-1'], groupIds: ['g1'], groupsUnreadable: false });
  const a1 = r.accounts.find((a) => a.id === 'a1'), a2 = r.accounts.find((a) => a.id === 'a2');
  ok(r.accounts.length === 2 && !r.accounts.some((a) => a.id === 'dlg'), '⑤ the form\'s own account list: the agents module declares itself unlisted with its own reach — not a tick row (its declaration, never a builtin branch)', r.accounts.map((a) => a.id));
  ok(a1.state === 'granted' && a1.granted && JSON.stringify(a1.groups) === '["g1"]' && a1.authority === 'send' && a1.except.length === 1 && a1.except[0].key === 'c-left',
    '⑤ Work mail: granted THROUGH Task Group g1 (can send) — ticked and locked, its 「除了」 drawn (accountRows\' fields)', a1);
  ok(a2.state === 'own' && a2.own && !a2.granted && a2.authority === 'draft', '⑤ Team chat: its OWN tick (draft only) — the row the form\'s tick writes', a2);
  const byRes = (res) => r.answers.filter((x) => x.resource === res);
  ok(byRes('rule:p1').length === 1 && byRes('rule:p1')[0].ok && byRes('rule:p1')[0].via === 'everyone' && byRes('rule:p1')[0].name === 'Invoices rule' && byRes('rule:p1')[0].parent === 'account:a1',
    '⑤ a rule that admits it (every agent), by its name, under its account', byRes('rule:p1'));
  const x1 = byRes('conversation:a2/x1');
  ok(x1.length === 1 && x1[0].ok && x1[0].via === 'conversation' && x1[0].name === 'Billing thread' && x1[0].detail.authority === 'send', '⑤ a single conversation: its access row and the owner\'s row ADD — ONE answer, its best (its own, can send), named by the conversation', x1);
  const x2 = byRes('conversation:a1/x2');
  ok(x2.length === 1 && !x2[0].ok && x2[0].code === 'excepted' && x2[0].except.key === 'c1', '⑤ a conversation a 「除了」 takes it out of is listed, the exception named', x2);
  const w = r.answers.find((x) => x.door === 'channel-watch'), api = r.answers.find((x) => x.door === 'channel-api');
  ok(w && w.ok && w.parent === 'account:a2' && api && api.ok && api.detail.tier === 'read' && api.via === 'group' && api.parent === 'account:a1', '⑤ the notification that wakes it (Team chat) and its raw-API tier (read, through its Task Group)', { w, api });
  const v = M.viewOf({ answers: r.answers, accounts: r.accounts });
  const ch = v.kinds.find((k) => k.kind === 'channels');
  ok(ch.accounts.length === 2 && ch.accounts[0].account.id === 'a1' && ch.accounts[0].rules.length === 1 && ch.accounts[1].chats.length === 1, '⑤ the view puts each grain under its account', ch.accounts.map((a) => ({ id: a.account.id, rules: a.rules.length, chats: a.chats.length })));
  // row B-f7b2: a copy of c1 that waits for its own conversation, one that nobody can ever tell its own, and one just begun with no id yet, over a rule and a notification for every agent but c1. The door
  // leaves both copies out of the rule with their source; a notification wakes none of the three (the roster knows a conversation by its own id), so none is said to
  const MC5 = mutantCopies('may-use-wakes', REPO), CA = 'src/server/channels-access.js', WAKES = 'const v0 = facts.cid ? CG.watchAdmitsFor(', seen = (Access) => { const R5 = channelRig({ Access }), BUT = { to: [{ kind: 'everyone' }], except: [{ kind: 'conversation', key: 'c1' }] }; for (const [door, res] of [['channel-reach', 'rule:p1'], ['channel-watch', 'account:a1']]) { const s = R5.store.set(door, res, BUT, 'user'); if (!s.ok) throw new Error(`NOT FORMED: ${s.code}`); }
    return [{ cid: 'c2', conversationKeys: ['c2', 'webui:w-2'] }, { cid: 'c1', conversationKeys: ['c1', 'webui:w-1'] }, { cid: '', conversationKeys: ['webui:w-c'], forkOf: 'c1', forkPending: true }, { cid: '', conversationKeys: ['webui:w-p'], forkOf: 'c1', forkPending: false }, { cid: '', conversationKeys: ['webui:w-n'], forkOf: null }].map((f) => { const a = R5.access.mayUseFor({ groupIds: [], groupsUnreadable: false, ...f }).answers, at = (door, res) => { const x = a.find((y) => y.door === door && y.resource === res); return x ? (x.ok ? 'ok' : x.code) : 'none'; }; return `${at('channel-reach', 'rule:p1')}/${at('channel-watch', 'account:a1')}`; }).join(' '); };
  const s5 = seen(), r5 = seen(MC5.load(CA, anchored(fs.readFileSync(path.join(REPO, CA), 'utf8'), WAKES, 'const v0 = cid ? CG.watchAdmitsFor(', 'a page name asked as one the roster knows'), 'watch-by-page-name'));
  ok(s5 === 'ok/ok excepted/excepted excepted/none excepted/none ok/none' && r5 === 'ok/ok excepted/excepted excepted/ok excepted/ok ok/ok', '⑤ a copy is left out of a rule with its source, and no notification is said to wake it, nor one that has no id yet. RED, asked by the page\'s name: «its notifications wake it»', { s5, r5 });
}

console.log('— ⑥ THE COST at the owner\'s size: 200 000 channel conversation rows, a few hundred grants — under BUDGET_MS, PRINTED');
{
  const C = channelRig({ conversations: 200000, extraConvRows: 300 });
  const grantsRows = C.store.health().rows;
  const R = rig({ sessions: [{ id: 'sess-1', backend: 'codex', backendSessionId: 'c1', cwd: '/x' }], doors: { channels: C.access } });
  await R.mu.viewFor('codex:c1');   // warm (the channel door's index is built once per store change)
  const times = [];
  for (let i = 0; i < 7; i++) { const r = await R.mu.viewFor('codex:c1'); times.push(r.ms.total); }
  times.sort((a, b) => a - b);
  const median = times[3];
  console.log(`    the answer for one conversation: median ${median.toFixed(2)} ms of the loop (max ${times[6].toFixed(2)}), ${grantsRows} grant rows, 200 000 channel conversation rows`);
  ok(grantsRows >= 300 && grantsRows <= 400, `⑥ (the store holds a few hundred grants: ${grantsRows})`);
  ok(median < MU.BUDGET_MS, `⑥ the whole answer holds the loop under ${MU.BUDGET_MS} ms (median ${median.toFixed(2)} ms)`, times);
  ok(C.walkedCount() === 0, '⑥ the channel part NEVER walks the conversations (the index\'s key list was asked 0 times — names are looked up per listed row)', { walked: C.walkedCount() });
}

console.log('— ⑦ THE ROUTE: an agent\'s bearer refused human_only (THE person verdict); the page\'s own request answered');
{
  const { personVerdict } = require(path.join(REPO, 'src/routes/vault.js'));
  const R = rig({ sessions: [{ id: 'sess-1', backend: 'codex', backendSessionId: 'c1', cwd: '/x' }] });
  let handler = null, byPost = null;
  R.mu.mount({ get: (p, h) => { if (p === '/api/may-use') handler = h; }, post: (p, h) => { if (p === '/api/may-use/read') byPost = h; } }, { personVerdict });
  const call = async (headers, query) => { let out = null; const res = { status(c) { this.c = c; return this; }, json(b) { out = { code: this.c || 200, body: b }; return this; } }; await handler({ headers, query, socket: {} }, res); return out; };
  const agent = await call({ authorization: 'Bearer vsst_' + 'x'.repeat(20), host: 'h:1' }, { key: 'codex:c1' });
  const job = await call({ authorization: 'Bearer jbt_' + 'y'.repeat(20), host: 'h:1' }, { key: 'codex:c1' });
  ok(agent.code === 403 && agent.body.code === 'human_only' && job.code === 403 && job.body.code === 'human_only' && !JSON.stringify(agent.body).includes('vsst_'), '⑦ an agent\'s session token and a job\'s token: 403 human_only, the bearer never echoed', { agent, job });
  const page = await call({ host: 'h:1', 'sec-fetch-site': 'same-origin' }, { key: 'codex:c1' });
  ok(page.code === 200 && page.body.ok && Array.isArray(page.body.view.kinds), '⑦ the page\'s own request: the view', page && { code: page.code, keys: Object.keys(page.body || {}) });
  const nf = await call({ host: 'h:1', 'sec-fetch-site': 'same-origin' }, { key: 'codex:none' });
  ok(nf.code === 404 && nf.body.code === 'not_found', '⑦ an unknown conversation: 404 not_found');
  // row B-fa62: over plain http the page's GET carries neither header and is nobody's page; its POST carries an Origin, and what it asks for is in the body
  const bare = await call({ host: 'h:1' }, { key: 'codex:c1' });
  const post = async (headers, body, query = {}) => { let out = null; const res = { status(c) { this.c = c; return this; }, json(b) { out = { code: this.c || 200, body: b }; return this; } }; await byPost({ method: 'POST', headers, query, body, socket: {} }, res); return out; };
  const plain = await post({ host: 'h:1', origin: 'http://h:1' }, { key: 'codex:c1' }), inQuery = await post({ host: 'h:1', origin: 'http://h:1' }, {}, { key: 'codex:c1' }), agentPost = await post({ host: 'h:1', origin: 'http://h:1', authorization: 'Bearer vsst_' + 'x'.repeat(20) }, { key: 'codex:c1' }), elsewhere = await post({ host: 'h:1', origin: 'http://elsewhere.example' }, { key: 'codex:c1' });
  ok(bare.code === 403 && bare.body.code === 'cross_site' && plain.code === 200 && Array.isArray(plain.body.view.kinds) && JSON.stringify(plain.body.view) === JSON.stringify(page.body.view) && inQuery.code !== 200 && agentPost.code === 403 && agentPost.body.code === 'human_only' && elsewhere.code === 403 && elsewhere.body.code === 'cross_site',
    '⑦ the page over plain http: its GET is refused cross_site, its POST at /api/may-use/read answers the same view, asked for in the body and not in the address; an agent and another site are refused there too', { bare, plain: plain.code, inQuery: inQuery.code, agentPost, elsewhere });
}

console.log('— ⑧ THE FORM\'S ROWS, BYTE FOR BYTE: the shared renderers draw exactly what the released form\'s closures drew');
{
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const tt = (k, o = {}) => String(k).replace(/\{(\w+)\}/g, (_, n) => (o[n] !== undefined ? String(o[n]) : `{${n}}`));
  const quoted = (names) => names.map((n) => tt('“{name}”', { name: n })).join(', ');
  const base = require(path.join(REPO, 'scripts/fixtures/may-use/form-rows-2.369.407.cjs'))(esc, tt, quoted);
  const src = fs.readFileSync(path.join(REPO, 'src/lib/may-use-rows.js'), 'utf8');
  const body = editAnchor(editAnchor(src, /^import [^\n]*\n/gm, '', "src/lib/may-use-rows.js"), /^export (const|function) /gm, '$1 ', "src/lib/may-use-rows.js");
  ok(!/^import |^export /m.test(body), '⑧ (the module read as plain functions)');
  const now = new Function('escHtml', 't', body + '\nreturn { doorBtn, provRow, accLine, grantedAccountHtml, tickAccountHtml, keyRowHtml };')(esc, tt);
  const RES = [
    { key: 'chan', data: 'data-row="chan"', icon: '<svg/>', name: 'Channels <b>&</b>', what: 'Inbox: read, search, draft', end: base.doorBtn('chan', 'Channels window'), sub: '<i>x</i>', sum: '2 · 1', badge: '<span class="ns-badge todo">1</span>', body: '<p>b</p>' },
    { key: 'vault', cls: 'fact', data: 'data-fact="vault"', icon: '', name: 'Vault "quoted"', what: '', end: '', sum: '' },
    { key: 'builtin', cls: 'locked', icon: '<i/>', name: '3 built-ins', sum: 'always', body: null, sub: '<u>s</u>' },
  ];
  let same = 0, diffs = [];
  for (const r of RES) {
    if (base.prov(r) === now.provRow(r)) same++; else diffs.push(['prov', r.key]);
    for (const open of [true, false]) { if (base.accOf(() => open)(r) === now.accLine(r, open)) same++; else diffs.push(['acc', r.key, open]); }
    if (base.doorBtn(r.key, r.name, 'data-x="1"') === now.doorBtn(r.key, r.name, 'data-x="1"')) same++; else diffs.push(['door', r.key]);
  }
  const ACC = [
    { id: 'gm', kind: 'gmail', vendor: 'gmail', label: 'IR <mail>', granted: true, authority: 'send', everyone: false, groups: ['T-ir', 'T-2'], except: [{ kind: 'conversation', key: 'c-1' }, { kind: 'group', id: 'T-x' }] },
    { id: 'lk', kind: 'lark', vendor: '', label: 'Co "Lark"', granted: true, authority: 'draft', everyone: true, groups: [], except: [] },
    { id: 'sl', kind: 'slack', vendor: 'slack', label: 'Vendor & co', granted: false, authority: null, everyone: false, groups: [], except: [] },
  ];
  const groupNameOf = (id) => 'Group ' + id, exceptName = (p) => 'name of ' + (p.key || p.id);
  const WORDS = ['Written into the channel assignment at create: this conversation · draft only', 'Not assigned to the picked Task Groups — tick to give this conversation (draft only)'];
  for (const r of ACC) {
    if (r.granted) { if (base.granted(r, groupNameOf, exceptName) === now.grantedAccountHtml(r, { groupNameOf, exceptName, quoted })) same++; else diffs.push(['granted', r.id]); }
    else for (const ticked of [true, false]) { if (base.tick(r, ticked) === now.tickAccountHtml(r, { ticked, words: WORDS })) same++; else diffs.push(['tick', r.id, ticked]); }
  }
  ok(diffs.length === 0 && same === 16, `⑧ ${same} renders compared — card rows, accordion lines (open and shut), doors, an account granted through two Task Groups with its 「除了」, one granted to every agent, a tick row on and off: every one byte for byte`, diffs);
  const form = fs.readFileSync(path.join(REPO, 'src/lib/new-session-form.js'), 'utf8');
  ok(/const prov = provRow;/.test(form) && /const acc = \(r\) => accLine\(r, !!this\._ns\.open\[r\.key\]\);/.test(form) && /grantedAccountHtml\(r, \{/.test(form) && /tickAccountHtml\(r, \{ ticked, words: rowWords\.account \}\)/.test(form) && !/const doorBtn = \(door, label/.test(form),   // stale-pins: kept — a deliberate absence check: the form no longer holds the renderer that moved
    '⑧ the form draws through the shared module (no twin left in new-session-form.js)');
  // THE TICKED ROW SAYS WHAT THE HUB WILL DO (row B-604a): an older conversation brought back is offered it, a machine that cannot tell yet is waited for
  const from = form.indexOf('  App.prototype._nsRowWords = function () {'), rowWordsText = form.slice(from, form.indexOf('\n  };', from) + 5);
  const drawn = (text, gives) => { const App = function () { }; new Function('App', 't', text)(App, tt); const w = App.prototype._nsRowWords.call({ _nsBeforeTick: () => ({ gives, next: false }) }), key = { id: 'k1', name: 'Nightly', scopes: [] }, said = (h) => [...h.matchAll(/<span class="ns-pv-via (?:ok|dim)">([^<]*)<\/span>/g)].map((m) => m[1]).join(' | '); return { account: [true, false].map((ticked) => said(now.tickAccountHtml(ACC[2], { ticked, words: w.account }))), key: [true, false].map((ticked) => said(now.keyRowHtml(key, { ticked, words: w.key }))), locked: w.locked }; };
  const [yes, back, there] = ['yes', 'back', 'there'].map((g) => drawn(rowWordsText, g)), NOW = /at create|granted now/;
  ok(from > 0 && NOW.test(yes.account[0]) && NOW.test(yes.key[0]) && NOW.test(yes.locked) && [back, there].every((w) => ![w.account, w.key, w.locked].flat().some((x) => NOW.test(x)) && w.account.concat(w.key).every((x) => x.length > 10)) && /^Offered after the start/.test(back.account[0]) && /^Offered after the start/.test(back.key[0]) && /^Given once it is known/.test(there.account[0]) && /^Given once it is known/.test(there.key[0]), '⑧ the ticked row\'s own words: given at create for a new conversation here; offered after the start for one an argument brings back; given once it is known on another machine; and the locked vault\'s line says «now» in the first alone', { yes, back, there });
  ok(['words: rowWords.account', 'words: rowWords.key', 'escHtml(rowWords.locked)'].every((x) => form.split(x).length === 2) && !/t\('Written into the channel assignment at create/.test(form.slice(0, from) + form.slice(from + rowWordsText.length)), '⑧ (all three places draw with them, and nowhere else is it said)');
  const blind = drawn(anchored(rowWordsText, "if (gives === 'back')", 'if (false)', 'the words without the answer'), 'back');
  ok(NOW.test(blind.account[0]) && NOW.test(blind.key[0]) && NOW.test(blind.locked), '⑧ RED, the words without what the form knows: a row under «not given by itself» says it is given at create', blind);
  // …AND THE FOOT SAYS THE SAME (主开发 r17917): one sentence a state, the word «written» only where a tick is
  const at = form.indexOf('  App.prototype._nsFootSay = function () {'), footText = form.slice(at, form.indexOf('\n  };', at) + 5);
  const footOf = (text, gives) => { const App = function () { }; new Function('App', 't', text)(App, tt); return App.prototype._nsFootSay.call({ _nsBeforeTick: () => ({ gives, next: false }) }); }, STATES = ['yes', 'back', 'there', 'no-id'], WRITTEN = /what you tick here is written into the same permission record/;
  const says = Object.fromEntries(STATES.map((g) => [g, footOf(footText, g)])), OFFERED = /what you tick here is offered after it, not given by itself$/;
  ok(at > 0 && new Set(Object.values(says)).size === 4 && WRITTEN.test(says.yes) && !/once it is known/.test(says.yes) && OFFERED.test(says.back) && !WRITTEN.test(says.back) && WRITTEN.test(says.there) && /once it is known that the conversation began there$/.test(says.there) && !/tick/.test(says['no-id']), '⑧ the foot: a tick is written for a new conversation here; only offered to one an argument brings back; written once it is known on another machine; where nothing can be ticked it speaks of none', says);
  ok(form.split('escHtml(this._nsFootSay())').length === 2 && !WRITTEN.test(form.slice(0, at) + form.slice(at + footText.length)), '⑧ (the form draws that sentence, and says it nowhere else)');
  ok(WRITTEN.test(footOf(anchored(footText, '[this._nsBeforeTick().gives]', '.yes', 'the foot without the answer'), 'back')), '⑧ RED, the foot as the release had it: under «not given by itself» it says that a tick is written');
}

console.log('— ⑨ CURE r1 MUST 1 — THE DOOR\'S RULE, entry by entry: an account shared with every agent EXCEPT a Task Group, the conversation in that group, ticked for it by the owner');
const ACL9 = require(path.join(REPO, 'src/channel-acl.js'));
function sceneRig(accessMod = null) {
  const store = GS.create({ memory: true });
  const set = (door, res, to, except = []) => { const w = store.set(door, res, { to, except }, 'user'); if (!w.ok) throw new Error(`${door} ${res}: ${w.code} ${w.error || ''}`); };
  set('channel-reach', 'account:a1', [{ kind: 'everyone', authority: 'draft' }, { kind: 'conversation', key: 'c1', authority: 'draft' }], [{ kind: 'group', id: 'gL' }]);
  set('channel-reach', 'conversation:a1/r9#user', [{ kind: 'group', id: 'gL', level: 'requestable' }]);
  const CG = ChannelsGrants.create({ grants: store });
  const adapters = [{ id: 'a1', kind: 'gmail', label: 'Shared mail', enabled: true }];
  const live = { 'a1/r9': { adapterId: 'a1', convId: 'r9', title: 'Board thread' } };
  const ctx = { store: { index: { live: () => live, table: () => ({}), peek: (k) => live[k] } }, adapterRecords: () => ({ adapters }), registry: { get: () => ({ reach: 'grants' }) }, humanNameOf: (rec, en) => en.title, CG, log: () => { } };
  return { CG, access: (accessMod || ChannelsAccess).create(ctx) };
}
const FACTS9 = { cid: 'c1', conversationKeys: ['c1'], groupIds: ['gL'], groupsUnreadable: false };
{
  const { CG, access } = sceneRig();
  const r = access.mayUseFor(FACTS9);
  const a1 = r.accounts.find((a) => a.id === 'a1');
  const door = CG.accountGrants('a1').some((g) => ACL9.principalApplies({ kind: 'agent', id: 'c1', groups: ['gL'] }, g) && ACL9.canSee(g.level));
  ok(door === true, '⑨ (the door itself — channel-acl over the account\'s grants, each entry its own 「除了」 — admits the conversation: its OWN entry carries no exception)');
  ok(a1 && a1.state === 'own' && a1.own && !a1.granted, '⑨ the section agrees with the door: the account is its OWN tick (ticked — the everyone grant leaves its group out, its own entry does not)', a1);
  const MC = mutantCopies('may-use-r1', REPO);
  const src = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8');
  const cut = "const accessNamed = (res, at, wider = null) => (cid ? [...CG.accessOf(res), ...(wider ? CG.teamAccess(res, wider, GM.channelThings(at)) : [])].filter((r) => F.rowNames(r, ctx, at)) : []);";
  ok(src.split(cut).length === 2, '⑨ (the door\'s per-entry check is there once)');
  const whole = editAnchor(src, cut, "const accessNamed = (res) => { const r = CG.rowOf(CG.DOORS.reach, res); const v = require('../grant-model.js').admits([{ door: 'channel-reach', resource: res, to: r.to, except: r.except }], RF); return v.ok ? CG.accessOf(res) : []; };", "src/server/channels-access.js");
  const mod = require(MC.write('src/server/channels-access.js', whole, 'whole-row'));
  const red = sceneRig(mod).access.mayUseFor(FACTS9).accounts.find((a) => a.id === 'a1');
  ok(red && red.state === 'excepted', '⑨ RED CONTROL: the whole-row rule (the row\'s 「除了」 applied to the conversation\'s own entry — r0\'s) says «left out», against the door', red);
  console.log('— ⑩ CURE r1 MUST 2 — «MAY REQUEST» IS NOT «MAY SEE»');
  const r9 = r.answers.find((x) => x.resource === 'conversation:a1/r9');
  const g9 = CG.conversationGrants('a1/r9').find((g) => ACL9.principalApplies({ kind: 'agent', id: 'c1', groups: ['gL'] }, g));
  ok(g9 && !ACL9.canSee(g9.level) && ACL9.canRequest(g9.level), '⑩ (the door: its Task Group may only REQUEST «Board thread» — canSee false, canRequest true)');
  ok(r9 && r9.ok && r9.request === true && r9.name === 'Board thread', '⑩ the lister answers it as a REQUEST (its own answer), never as a conversation it may see', r9);
  const v9 = M.viewOf({ answers: r.answers, accounts: r.accounts }).kinds.find((k) => k.kind === 'channels').accounts[0].chats[0];
  ok(v9 && v9.state === 'request', '⑩ the view keeps it apart: state «request» (the page words it «may ask for it»), never «ok»', v9);
  const cutL = "const sees = hits.filter((x) => ACL.canSee(x.level)), asks = hits.filter((x) => ACL.canRequest(x.level));";
  ok(src.split(cutL).length === 2, '⑩ (the level split is there once)');
  const nolevel = require(MC.write('src/server/channels-access.js', editAnchor(src, cutL, 'const sees = hits, asks = [];', "src/server/channels-access.js"), 'no-level'));
  const red9 = sceneRig(nolevel).access.mayUseFor(FACTS9).answers.find((x) => x.resource === 'conversation:a1/r9');
  ok(red9 && red9.ok && !red9.request, '⑩ RED CONTROL: a lister that drops the level lists it as one it may SEE (r0\'s false answer)', red9);
  for (const c of copiesCensus(MC.files, MC.dir, REPO, { minCopies: 2, label: '⑨⑩ ' })) ok(c.pass, c.name, c.detail);
}

console.log('— ⑪ CURE r1 MUST 3 + SHOULD e — no count without a door; a 「除了」 is said even behind three granted rows');
{
  const wins = Array.from({ length: 40 }, (_, i) => A('window', 'w' + String(i).padStart(2, '0'), { ok: true, via: 'everyone' }));
  const exits = Array.from({ length: 12 }, (_, i) => A('exit', `h${i}:use`, { ok: true, via: 'everyone' }));
  const v = M.viewOf({ answers: [...wins, ...exits] });
  const W = v.kinds.find((k) => k.kind === 'windows'), X = v.kinds.find((k) => k.kind === 'exits');
  ok(W.rows.length === 40 && W.more === 0 && W.uncut && X.rows.length === 12 && X.more === 0 && JSON.stringify(M.UNCUT) === '["keys","exits","windows","signin"]',
    '⑪ exits and windows have no window that lists them whole: they are NEVER cut (every row drawn, no «N more» that opens nothing); nor the keys (r5746 unit two: Properties draws EVERY key as a tick, its standing this verdict); nor the sign-in notice\'s «Always» (B-1bdf: one row a kind, each with its Take it back)', { w: W.rows.length, x: X.rows.length });
  const keys = [...Array.from({ length: 5 }, (_, i) => A('automation-key-use', 'k' + i, { ok: true, via: 'everyone' })), A('automation-key-use', 'kx1', { ok: false, code: 'excepted', except: { kind: 'group', id: 'g1' } }), A('automation-key-use', 'kx2', { ok: false, code: 'groups_unreadable' })];
  // (the keys kind is uncut since r5746 unit two — the bound every cut kind takes, bounded(), is judged on the same seven rows)
  const K = M.bounded(keys.map(M.rowOf).filter(Boolean));
  ok(K.rows.length === 5 && K.rows.filter((r) => r.state === 'ok').length === 3 && K.rows.some((r) => r.resource === 'kx1' && r.state === 'excepted') && K.rows.some((r) => r.resource === 'kx2') && K.more === 2 && K.moreOut === 0,
    '⑪ five granted rows and two left out, bounded: three granted by name + BOTH left-out rows said (each standing bounded on its own), the rest of the granted counted', K);
  const KV = M.viewOf({ answers: keys }).kinds.find((k) => k.kind === 'keys');
  ok(KV.uncut === true && KV.rows.length === 7 && KV.more === 0, '⑪ the keys kind in the view: every row (7 of 7), no count — the ticks judge each key by the hub\'s verdict', { n: KV.rows.length, more: KV.more });
  const sec = fs.readFileSync(path.join(REPO, 'src/lib/may-use-section.js'), 'utf8');
  ok(/granted\(br\.profiles\) \+ br\.profilesMore/.test(sec) && /granted\(va\.use\) \+ va\.useMore/.test(sec) && /n: granted\(k\.rows\) \+ \(k\.more \|\| 0\)/.test(sec) && /k\.uncut \? '' : moreOf\(k, door\)/.test(sec),
    '⑪ the sums count the GRANTED rows only (the browser, the vault, the exits, the windows — never a left-out or unknown one); an uncut kind draws no count');
  // a deleted account's rows (its grains left): five left out ⇒ three named + «2 more left out or unknown» — the same three-way count
  const orph = M.viewOf({ answers: Array.from({ length: 5 }, (_, i) => A('channel-reach', `conversation:gone/c${i}`, { ok: false, code: 'excepted', parent: 'account:gone' })), accounts: [] }).kinds.find((k) => k.kind === 'channels').orphans;
  ok(orph.rows.length === 3 && orph.moreOut === 2 && orph.more === 0 && /ch\.orphans\.rows\.map\(\(r\) => line\(r\)\)\.join\(''\) \+ moreOf\(ch\.orphans, /.test(sec),
    '⑪ (cure r1 follow-up) an account removed with five left-out rows: three named and the other two COUNTED — the orphans use the same three-way count (moreOf), never the granted-only one', orph);
  ok(!/if \(!g\) return;|if \(!access\) return;/.test(sec) && /its access list could not be read/.test(sec) && /has no tick of this conversation’s own to take back/.test(sec), '⑬ SHOULD b: an untick that does nothing SAYS why (the access list unreadable; no tick of its own there) — no silent return');
  // row B-96a4: the row is a grid, its first track the box's 16 px — a row with no box keeps that place EMPTY, else its name lies under its own words
  const firstCells = (src) => [...src.matchAll(/<(?:div|label) class="ns-acc[^"]*"[^>]*>(<input |<span><\/span>)?/g)].map((m) => !!m[1]);
  const cells = [...firstCells(fs.readFileSync(path.join(REPO, 'src/lib/may-use-rows.js'), 'utf8')), ...firstCells(sec)], NOCELL = '"><span></span><span class="ns-acc-n"><span class="ns-chan-k">';
  ok(cells.length >= 6 && cells.every(Boolean), `⑪b every row of an account or a key starts with its box, or with the box's place left empty (${cells.length} rows)`, cells);
  ok(sec.split(NOCELL).length === 2 && firstCells(sec.replace(NOCELL, NOCELL.replace('<span></span>', ''))).includes(false), '⑪b RED CONTROL: the left-out account that starts with its name (its form until row B-96a4) is told');
}

console.log('— ⑫ CURE r1 SHOULD a — a STOPPED conversation: the rows the sessions route kept, inside the budget; a sweep only when none; paused said');
{
  const kept = Array.from({ length: 20000 }, (_, i) => ({ sessionKey: `claude:k${i}`, backend: 'claude', backendSessionId: `k${i}`, cwd: `/w/${i % 40}`, status: 'stopped' }));
  let sweeps = 0;
  const mk = (mode) => MU.create({ activeSessions: new Map(), sessionKeyOf: () => '', addressableId: () => null,
    storedRow: (key) => (mode === 'kept' ? kept.find((r) => r.sessionKey === key) || null : mode === 'paused' ? { paused: true } : (sweeps++, Promise.resolve(kept.find((r) => r.sessionKey === key) || null))),
    groupsOf: () => [], noAgentOf: () => false, doors: {}, log: () => { } });
  const times = [];
  for (let i = 0; i < 7; i++) { const r = await mk('kept').viewFor('claude:k19999'); times.push(r.ms.total); if (i === 0) ok(r.ok && !r.view.facts.live && r.ms.facts !== null && r.ms.swept === false, '⑫ a stopped conversation found in the KEPT rows (no sweep): its facts\' own lookup is timed into the answer', r.ms); }
  times.sort((a, b) => a - b);
  console.log(`    a stopped conversation, the last of 20 000 kept rows: median ${times[3].toFixed(2)} ms of the loop (the facts' lookup included)`);
  ok(times[3] < MU.BUDGET_MS, `⑫ inside the budget (median ${times[3].toFixed(2)} ms < ${MU.BUDGET_MS})`, times);
  const sw = await mk('none').viewFor('claude:k5');
  ok(sw.ok && sweeps === 1 && sw.ms.swept === true, '⑫ a sweep runs ONLY when the route kept no rows (once, its wait not counted as the loop\'s)', { sweeps, ms: sw.ms });
  const pa = await mk('paused').viewFor('claude:k5');
  ok(!pa.ok && pa.code === 'list_paused' && /paused/.test(pa.error), '⑫ discovery paused and nothing kept ⇒ said by name (list_paused), never a sweep', pa);
  const wiring = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok(/function storedRowOf\(key\) \{\n  const S = require\('\.\.\/routes\/sessions'\), k = S\.keptRow\(key\);\n  if \(!k\.none\) return k\.row;\n  if \(k\.paused\) return \{ paused: true \};/.test(wiring), '⑫ the wiring reads the sessions route\'s kept facts first (keptRow — real since UNIT A, r12441), paused said, a sweep only before any');
}

// ── UNIT A (主开发 r12441 / r12443, lane nl-mounts): THE KEPT ROWS ARE REAL — the sweep's own reply carries the few facts of each row
// (src/sessions-sweep.js keptFactsOf), the sessions route keeps them in memory where its cache is filled (_noteSweepFacts: the product's own
// fill, its one seam), and may-use's stored row reads them (src/server/mounts-plugins-wiring.js storedRowOf) — legs through the REAL modules
console.log('— UNIT A — the kept rows are real: a stopped, listed conversation found with NO sweep; one in no row «not found», truly');
{
  const RS = require(path.join(REPO, 'src/routes/sessions.js')), SWm = require(path.join(REPO, 'src/sessions-sweep.js')), MPW = require(path.join(REPO, 'src/server/mounts-plugins-wiring.js'));
  const T0 = Date.now() - 3600e3;
  const ROW = (n) => ({ backend: 'other', backendSessionId: `u${n}`, sessionId: `u${n}`, cwd: `/srv/made-up/w${n}`, startedAt: T0 + n * 6e4, status: 'stopped', name: `a made-up stopped conversation ${n}` });
  const PAY = { order: ['other'], offLoop: null, others: { other: [ROW(1), ROW(2)] }, kept: [], bound: [], signInPids: [] };
  const scene = async (SWX) => {
    const out = await SWX.sweepInThread(PAY);
    RS._noteSweepReply(out);   // THE PRODUCT's own handling of a sweep's reply (src/routes/sessions.js, where the cache is filled)
    const mu = MU.create({ activeSessions: new Map(), sessionKeyOf: () => '', addressableId: () => null, storedRow: MPW.storedRowOf, groupsOf: () => [], noAgentOf: () => false, doors: {}, log: () => { } });
    let sweeps = 0; const w0 = RS.warmSessions; RS.warmSessions = () => { sweeps++; return Promise.resolve(); };   // counted: a sweep the read would start
    try {
      const listed = await mu.viewFor('other:u2'), absent = await mu.viewFor('other:u9');
      return { listed: { ok: listed.ok, code: listed.code || null, live: listed.ok ? listed.view.facts.live : null, cid: listed.ok ? listed.view.facts.cid : null, swept: listed.ok ? listed.ms.swept : null }, absent: { ok: absent.ok, code: absent.code || null }, sweeps, facts: Array.isArray(out.facts) ? out.facts.length : null };
    } finally { RS.warmSessions = w0; RS._noteSweepFacts(null); }
  };
  const a = await scene(SWm);
  ok(a.facts === 2 && a.listed.ok === true && a.listed.live === false && a.listed.cid === 'u2' && a.listed.swept === false && a.absent.ok === false && a.absent.code === 'not_found' && a.sweeps === 0,
    'UNIT A (A2): the sweep\'s facts kept by the REAL sessions route — a STOPPED, LISTED conversation is found with NO sweep (its harness\'s own id); one in no row is «not found», truly, with no sweep either', a);
  const MCa = mutantCopies('may-use-kept-facts', REPO), SWSRC = fs.readFileSync(path.join(REPO, 'src/sessions-sweep.js'), 'utf8');
  const cut = MCa.load('src/sessions-sweep.js', anchored(SWSRC, 'const keptFacts = factsEtag && etag === factsEtag ? null : keptFactsOf(sessions);', 'const keptFacts = undefined;', 'UNIT A: the sweep\'s facts cut'), 'no-facts');
  const r = await scene(cut);
  ok(r.listed.ok === false && r.listed.code === 'not_found' && r.sweeps >= 1,
    'UNIT A RED (the source cut — the release\'s state: the cache holds bytes, an etag and a count; its kept-rows read names a field nobody sets): the SAME stopped, listed conversation is told «not found» — after a sweep the read started', r);
  // r12446 (measured on quiet machine 1: 3.54 / 3.65 ms of the loop at 10 000 rows a reply, worst 12.7 — over 2 ms): the facts cross ONLY when
  // the answer changed — the route hands the etag of the facts it holds; the real sweep omits them for that same answer; the route keeps its Map
  {
    RS._noteSweepFacts(null);
    const sweep = (list) => SWm.sweepInThread({ ...PAY, others: { other: list }, factsEtag: RS._keptFactsEtag() });
    const o1 = await sweep([ROW(1), ROW(2)]); RS._noteSweepReply(o1);
    const o2 = await sweep([ROW(1), ROW(2)]); RS._noteSweepReply(o2);
    const keptAfterSame = !!RS.keptRow('other:u2').row;
    const o3 = await sweep([ROW(1), ROW(2), ROW(3)]);   // a changed answer whose reply the route never noted (lost on its way)
    const o4 = await sweep([ROW(1), ROW(2), ROW(3)]); RS._noteSweepReply(o4);
    const r = { first: Array.isArray(o1.facts), same: o2.facts === null && o2.etag === o1.etag, keptAfterSame, changedLost: Array.isArray(o3.facts), resent: Array.isArray(o4.facts), found3: !!RS.keptRow('other:u3').row };
    RS._noteSweepFacts(null);
    ok(r.first && r.same && r.keptAfterSame && r.changedLost && r.resent && r.found3,
      'UNIT A (r12446): the facts cross ONLY when the answer changed — the first reply carries them; the same answer again carries none and the route keeps its Map (the loop pays nothing); a changed answer carries them; one the route never noted is sent again (the route\'s etag is the truth)', r);
    const always = MCa.load('src/sessions-sweep.js', anchored(SWSRC, 'const keptFacts = factsEtag && etag === factsEtag ? null : keptFactsOf(sessions);', 'const keptFacts = keptFactsOf(sessions);', 'r12446: the facts at every reply'), 'every-reply');
    const a1 = await always.sweepInThread({ ...PAY, factsEtag: null }), a2 = await always.sweepInThread({ ...PAY, factsEtag: a1.etag });
    ok(a2.etag === a1.etag && Array.isArray(a2.facts),
      'UNIT A RED (r12446, the facts at every reply): the same answer carries its facts again — the loop rebuilds the Map at every sweep (3.5 ms at 10 000 rows)', { same: a2.etag === a1.etag });
  }
  for (const row of copiesCensus(MCa.files, MCa.dir, REPO, { minCopies: 1 })) ok(row.pass, row.name, row.detail);
  // A1: the size, measured as it crosses from the worker (v8's own serialisation of the facts list); the route keeps the same strings
  const big = (n) => Array.from({ length: n }, (_, i) => { const id = `0c9a1e7e-made-4000-8000-${String(i).padStart(12, '0')}`; return { sessionKey: `claude:${id}`, cwd: `/home/made-up-user/projects/made-up-project-${i % 50}/sub`, backend: 'claude', backendSessionId: id, sessionId: id }; });
  const v8 = require('node:v8'), s1k = v8.serialize(SWm.keptFactsOf(big(1000))).length, s10k = v8.serialize(SWm.keptFactsOf(big(10000))).length;
  ok(s1k < 300 * 1024 && s10k < 3 * 1024 * 1024,
    `UNIT A (A1): the kept facts' size — ${s1k} bytes at 1 000 rows, ${s10k} at 10 000 (serialised as they cross from the worker; bounds 300 KiB / 3 MiB)`, { s1k, s10k });
  // never a page, never another machine, never a log line with a folder: the kept list is read only by keptRow (sessions.js) — its two readers
  const RSS = fs.readFileSync(path.join(REPO, 'src/routes/sessions.js'), 'utf8'), WRS = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const fnBody = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i)); };
  const bodies = [fnBody(RSS, 'function noteSweepFacts(list, etag = null) {'), fnBody(RSS, 'function keptRowOf(key) {'), fnBody(WRS, 'function storedRowOf(key) {')];
  ok((RSS.match(/_keptFacts\b/g) || []).length === 6 && bodies.every((b) => b.length > 0 && !/console\.|\blog\(/.test(b)) && /keptRow: \(key\) => keptRowOf\(key\)/.test(RSS) && /storedRow: storedRowOf,/.test(WRS) && !/keptSessions/.test(RSS + WRS),
    'UNIT A: the kept facts live in sessions.js alone (6 mentions: declared, filled, their etag asked, read), reached only through keptRow; no log line in their fill, their read or the stored row; may-use\'s storedRow IS storedRowOf; the dead keptSessions read is gone');
}

// ── ⑭ THE RESTACK ONTO 2.369.410 (主开发 20:03Z): the release's B-3190 follow-up made the key door judge its LIVE grants
// (pickKey, useVerdict and keysFor read liveGrants(): a once-grant from before a vault lock or a restart is spent). The
// unit's key lister follows the door's own reading — a once-grant from before a restart is not listed as granted.
console.log('— ⑭ THE KEY DOOR, LIVE (restack onto 2.369.410): a once-grant from before a restart is not listed, as the door reads it');
{
  const AENG = require(path.join(REPO, 'src/server/automation-engine.js'));
  const dir14 = scratch('may-use-keys'); fs.mkdirSync(dir14, { recursive: true });
  const secrets = new Map();
  const vault14 = { state: () => 'unlocked', onLock() {}, secretPut: (n, v) => { secrets.set(n, String(v)); return { ok: true }; }, secretGet: (n) => (secrets.has(n) ? { ok: true, value: Buffer.from(secrets.get(n)) } : { ok: false, code: 'not_found' }), secretDrop: (n) => { secrets.delete(n); return { ok: true }; } };
  const LIM = { cwdRoots: ['/tmp'], accounts: 'any', permissionModes: ['default'], models: 'any', modes: ['chat'] };
  const boot = (Mod) => Mod.create({ dataDir: dir14, vault: vault14, now: () => 1795000000000, verbs: {} });
  const F14 = { conversationKeys: ['c14'], groupIds: [], groupsUnreadable: false };
  const listed = (eng) => eng.mayUseFor(F14).filter((r) => r.ok).map((r) => r.name).sort();
  const e1 = boot(AENG);
  const kA = e1.mint({ name: 'always14', scopes: ['conversations.status'], limits: LIM, by: 'user' }), kO = e1.mint({ name: 'once14', scopes: ['conversations.status'], limits: LIM, by: 'user' });
  const gA = kA.ok ? e1.grant(kA.key.id, ['session:c14'], { by: 'user' }) : null, gO = kO.ok ? e1.grant(kO.key.id, ['session:c14'], { by: 'user', mode: 'once' }) : null;
  const before = listed(e1);   // this run's once-grant is live: listed
  const e2 = boot(AENG);   // a restart — boot is a lock: the door counts the unspent once-grant as spent
  const after = listed(e2), door = e2.keysFor({ conversationId: 'c14', groups: [] }).map((k) => k.name).sort();
  ok(!!(gA && gA.ok && gO && gO.ok) && JSON.stringify(before) === '["always14","once14"]' && JSON.stringify(after) === '["always14"]' && JSON.stringify(door) === JSON.stringify(after),
    '⑭ the key lister reads the door\'s LIVE grants: a once-grant from before a restart is not listed as granted — the same keys the door\'s own keysFor lists', { before, after, door });
  // RED CONTROL — it proves its plant first: the walk over liveGrants() is in the lister once, and the copy walks the raw store
  const ENGS = fs.readFileSync(path.join(REPO, 'src/server/automation-engine.js'), 'utf8');
  const LIVE = "      for (const g of liveGrants()) {\n        if (g.keyId !== k.id || g.subject === 'external' || (g.mode === 'once' && g.spentAt)) continue;";
  const STORE = LIVE.replace('for (const g of liveGrants()) {', 'for (const g of db.grants) {');   // stale-pins: kept — the RED control plants the walk the release's key door left
  const planted = ENGS.split(LIVE).length === 2 ? editAnchor(ENGS, LIVE, STORE, "src/server/automation-engine.js") : null;
  ok(!!planted && planted.split(STORE).length === 2 && planted.split(LIVE).length === 1, '⑭ CONTROL plant: the lister\'s walk over liveGrants() stands once in automation-engine.js, and the copy walks the raw store there instead');
  const MC14 = mutantCopies('may-use-keys', REPO);
  const red = planted ? listed(boot(MC14.load('src/server/automation-engine.js', planted, 'keys-store'))) : null;
  ok(!!red && red.includes('once14'), '⑭ RED CONTROL: a lister over the raw store lists the dead once-grant as granted (the door refuses it)', red);
  for (const r of copiesCensus(MC14.files, MC14.dir, REPO, { minCopies: 1, label: '⑭ ' })) ok(r.pass, r.name, r.detail);
}

// ── ⑮–⑰ THE MOVE ONTO THE int411 CHECKPOINT 8cef0006a (主开发 20:45Z): the meetings of logic, each with its leg ──
console.log('— ⑮ B-df5f: the Task Groups are asked with the conversation\'s machine (hostId), as every door asks them');
{
  const S15 = [{ id: 'sess-r', backend: 'codex', backendSessionId: 'cr', cwd: '/w/lane', host: 'm-2' }, { id: 'sess-l', backend: 'codex', backendSessionId: 'cl', cwd: '/w/lane' }];
  const asked = async (mod) => { const qs = []; const R15 = rig({ sessions: S15, onGroups: (q) => qs.push(q), mod }); await R15.mu.factsOf('codex:cr'); const r = qs.length; await R15.mu.factsOf('codex:cl'); return { remote: qs.slice(0, r), local: qs.slice(r) }; };
  const a = await asked(MU);
  ok(a.remote.length > 0 && a.remote.every((q) => q.hostId === 'm-2') && a.local.length > 0 && a.local.every((q) => q.hostId === null),
    '⑮ a conversation of another machine is judged with ITS machine (hostId m-2, its folder resolved there, never by the hub\'s realpath); a local one with none', { remote: a.remote.map((q) => q.hostId), local: a.local.map((q) => q.hostId) });
  const SRC15 = fs.readFileSync(path.join(REPO, 'src/server/may-use.js'), 'utf8');
  const PLANT15 = "hostId: str(s.host || s.hostId) || null, ";
  const planted15 = SRC15.split(PLANT15).length === 2 ? editAnchor(SRC15, PLANT15, '', "src/server/may-use.js") : null;
  ok(!!planted15 && !planted15.includes('hostId: str(s.host'), '⑮ CONTROL plant: the machine fact stands once in may-use.js, and the copy asks without it');
  const MC15 = mutantCopies('may-use-host', REPO);
  const red15 = planted15 ? await asked(MC15.load('src/server/may-use.js', planted15, 'no-host')) : null;
  ok(!!red15 && red15.remote.length > 0 && red15.remote.every((q) => q.hostId === undefined), '⑮ RED CONTROL: the copy asks the remote conversation\'s groups with no machine — the hub would read its folder', red15 && red15.remote.map((q) => q.hostId));
  for (const r of copiesCensus(MC15.files, MC15.dir, REPO, { minCopies: 1, label: '⑮ ' })) ok(r.pass, r.name, r.detail);
}
console.log('— ⑯ B-48a4: the exit lister answers as the door does — the same verdict over the same context, the membership asked when a list names a group');
{
  const { ExitProxyManager: XPM } = require(path.join(REPO, 'src/exit-proxy.js'));
  const ER = require(path.join(REPO, 'src/exit-reach.js'));
  const access16 = { use: { mode: 'only', who: [{ kind: 'group', id: 'g8' }], except: [] }, run: { mode: 'only', who: [{ kind: 'group', id: 'g7' }], except: [] } };
  const host16 = { id: 'm16', name: 'Build box' };
  const self16 = { _hosts: () => [host16], _raw: () => host16, accessOf: () => access16, lentOf: () => access16, groupsOf: () => ['g7'], log: () => { } };
  self16.ctxFor = (...a) => XPM.prototype.ctxFor.apply(self16, a);   // _ctxAgain asks the door's own ctxFor
  const sess16 = { cwd: '/w' };
  const ctx = XPM.prototype.ctxFor.call(self16, sess16, 'sess-16');
  const again = XPM.prototype._ctxAgain.call(self16, sess16, 'sess-16', { groupIds: [] }, access16.run);   // the run list names a group ⇒ asked again
  const door = { use: ER.exitVerdict(access16, 'use', ctx), run: ER.exitVerdict(access16, 'run', again) };
  const lister = (mod) => Object.fromEntries(mod.prototype.mayUseFor.call(self16, { sessionKeys: ctx.sessionKeys, conversationKeys: ctx.conversationKeys, groupIds: ['g7'], groupsUnreadable: false }).map((r) => [r.detail.grant, r]));
  const L = lister(XPM);
  ok(door.run.ok === true && door.run.via === 'group' && door.use.ok === false && !!L.run && L.run.ok === true && L.run.via === 'group' && L.run.groupId === 'g7' && !(L.use && L.use.ok),
    '⑯ the machine whose run list names Task Group g7: the door (its context asked again, B-48a4) and the unit\'s lister both admit run through g7, and neither admits use (g8)', { door: { use: door.use.ok, run: [door.run.ok, door.run.via] }, lister: Object.keys(L) });
  const SRC16 = fs.readFileSync(path.join(REPO, 'src/exit-proxy.js'), 'utf8');
  const PLANT16 = 'groupIds: (facts.groupIds || []).map(String),';   // stale-pins: kept — ⑯'s plant, proven to stand once in exit-proxy.js before the copy drops it
  const planted16 = SRC16.split(PLANT16).length === 2 ? editAnchor(SRC16, PLANT16, 'groupIds: [],', "src/exit-proxy.js") : null;
  ok(!!planted16 && planted16.split(PLANT16).length === 1, '⑯ CONTROL plant: the lister\'s groups stand once in exit-proxy.js, and the copy drops them');
  const MC16 = mutantCopies('may-use-exit', REPO);
  const red16 = planted16 ? lister(MC16.load('src/exit-proxy.js', planted16, 'drop-groups').ExitProxyManager) : null;
  ok(!!red16 && !(red16.run && red16.run.ok), '⑯ RED CONTROL: a lister that drops the groups does not list the run grant the door admits', red16 && Object.keys(red16));
  for (const r of copiesCensus(MC16.files, MC16.dir, REPO, { minCopies: 1, label: '⑯ ' })) ok(r.pass, r.name, r.detail);
}
console.log('— ⑰ B-460d + B-70f9: Session Properties holds the CPU priority row AND the «What it may use» section, each once');
{
  const SP = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  const CPU_ROW = "if (cpuWords) row(idSec, t('CPU priority'), escHtml(cpuWords));", MOUNT = 'if (!winInfo._mayUse) winInfo._mayUse = mountMayUse(';
  const both = (sp) => { const once = (x) => sp.split(x).length === 2;
    return once("import { cpuPriorityWords } from './cpu-priority-words.js';") && once("import { mountMayUse } from './may-use-section.js';") && once(CPU_ROW)
      && once(MOUNT) && once("muSec.classList.add('session-props-may-use');") && sp.indexOf("row(idSec, t('CPU priority')") < sp.indexOf("muSec.classList.add('session-props-may-use')"); };
  ok(both(SP), '⑰ both units stand in Session Properties: the CPU priority row in the identity section (B-460d), the may-use section of its own after it, mounted once per window');
  // RED CONTROLS (主开发 21:35Z: the presence pin had none) — each proves its plant first: the line stands once, the copy lacks it
  const drop = (x) => (SP.split(x).length === 2 ? SP.replace(x, '') : null);
  const noMount = drop(MOUNT), noCpu = drop(CPU_ROW);
  ok(!!noMount && !noMount.includes(MOUNT) && !!noCpu && !noCpu.includes(CPU_ROW), '⑰ CONTROL plants: the section\'s once-per-window mount and B-460d\'s CPU row each stand once in session-props.js, and each copy lacks its line');
  ok(!!noMount && both(noMount) === false, '⑰ RED CONTROL: a Properties without the «What it may use» mount is caught');
  ok(!!noCpu && both(noCpu) === false, '⑰ RED CONTROL: a Properties that lost B-460d\'s CPU priority row is caught');
}

// B-e630 (主开发's ruling 2026-11-18): ONE HOME + THE CONNECT FORM'S FOLD, from the GRANT facts only. A profile whose grant row does
// not open it to this conversation is LISTED (state closed, its «Who can use it» door on the row); the Connect form of a type whose
// capability row says a browser sign-in can stand for it draws its line + door when this conversation cannot use at least one
// profile — never by a profile's name or label
{
  const row = (name, ok, code) => ({ door: 'browser-profile', resource: 'bp-' + name.toLowerCase().replace(/\W+/g, ''), name, ...(ok ? { ok: true, via: 'self' } : { ok: false, code }) });
  const view = (answers, facts = {}) => M.viewOf({ facts: { live: true, ...facts }, answers, accounts: [] });
  const closed = M.rowOf(row('Work', false, 'not_open'));
  ok(closed && closed.state === 'closed' && M.LISTED_REFUSALS.includes('not_open'), 'B-e630 ONE HOME: a profile not open to this conversation (not_open) is a LISTED row, state closed', closed);
  const waits = M.rowOf({ door: 'automation-key-use', resource: 'ag-1', name: 'keeper', ok: false, code: 'fork_pending', detail: { keyId: 'ak-1' } });
  ok(waits && waits.state === 'closed' && waits.code === 'fork_pending' && M.LISTED_REFUSALS.includes('fork_pending'), 'row B-f7b2: a key that a copy may use once its own conversation is known is a LISTED row, state closed, with that word', waits);
  const byPc = ['exit_not_allowed', 'exit_unpaired', 'exit_unread'].map((c) => M.rowOf({ door: 'browser-profile', resource: 'bp-0000000a', name: 'Shop', ok: false, code: c }));
  ok(byPc.every(Boolean) && JSON.stringify(byPc.map((r) => [r.state, r.code])) === JSON.stringify([['closed', 'exit_not_allowed'], ['closed', 'exit_unpaired'], ['unknown', 'exit_unread']]), 'row B-1c15: a browser that goes out by a paired computer is a LISTED row: one that the computer leaves out, one whose computer is not paired any more, and one that cannot be said now', byPc);
  const bOf = (v) => v.kinds.find((k) => k.kind === 'browser');
  const both = bOf(view([row('Mine', true), row('Lark (company login)', false, 'not_open')]));
  ok(both.profiles.map((r) => r.state).join() === 'ok,closed', 'B-e630: the usable profile first, the closed one after it — each by its own name', both.profiles);
  const F = M.browserSignInFold;
  const cases = {
    none: F(true, view([])),
    allUsable: F(true, view([row('Mine', true), row('Lark (company login)', true)])),
    oneClosed: F(true, view([row('Mine', true), row('Work', false, 'not_open')])),
    labelSaysLarkButUsable: F(true, view([row('Lark (company login)', true)])),
    noSuchCaps: F(false, view([row('Work', false, 'not_open')])),
    remote: F(true, view([row('Work', false, 'not_open')], { remote: true })),
    unknownOnly: F(true, view([row('Groups', false, 'groups_unreadable'), row('Odd', false, 'unknown_shape')])),
    leftOut: F(true, view([row('Kept', false, 'excepted')])),
  };
  ok(cases.none === null && cases.allUsable === null && cases.oneClosed && cases.oneClosed.n === 1 && cases.labelSaysLarkButUsable === null && cases.noSuchCaps === null && cases.remote === null && cases.unknownOnly === null && cases.leftOut && cases.leftOut.n === 1,
    'B-e630 THE FOLD: no profile — no line; every profile usable — no line; one it may not use — the line (n 1) whatever its name; a type without browserSignIn, a conversation on another machine, rows only UNKNOWN (a part that failed, groups unreadable) — no line; one left out by an Except — the line', cases);
  // RED: a fold drawn from a profile's LABEL (the ruling's named wrong road) answers the label, not the grant
  const src = fs.readFileSync(path.join(REPO, 'src/may-use-model.js'), 'utf8');
  const cut = '  const n = Number.isFinite(br.profilesNotUsable) ? br.profilesNotUsable : br.profiles.filter(notUsable).length;';
  ok(src.includes(cut), 'control setup (B-e630): the grant count is where the control cuts');
  const MCe = mutantCopies('may-use-e630', REPO);
  const Ml = require(MCe.write('src/may-use-model.js', editAnchor(src, cut, "  const n = br.profiles.filter((r) => /lark|飞书/i.test(String(r.name || ''))).length;", "src/may-use-model.js"), 'by-label'));
  const lab = { closedNoLabel: Ml.browserSignInFold(true, Ml.viewOf({ facts: { live: true }, answers: [row('Work', false, 'not_open')], accounts: [] })), usableWithLabel: Ml.browserSignInFold(true, Ml.viewOf({ facts: { live: true }, answers: [row('Lark (company login)', true)], accounts: [] })) };
  ok(lab.closedNoLabel === null && lab.usableWithLabel && lab.usableWithLabel.n === 1, 'CONTROL (B-e630): a fold drawn from a profile\'s label misses the closed profile named «Work» and offers a door for a usable one named Lark (RED for the leg above)', lab);
  // the wiring: the keeper lists not_open, the contract validates the entry, the three web adapters declare it, the dialog draws the fold
  const keeper = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8'), contract = fs.readFileSync(path.join(REPO, 'src/channels/index.js'), 'utf8');
  const dlg = fs.readFileSync(path.join(REPO, 'src/lib/channel-account-dialogs.js'), 'utf8'), eng = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const declared = ['lark', 'slack', 'gmail'].filter((a) => /\n  browserSignIn: true,/.test(fs.readFileSync(path.join(REPO, `src/channels/${a}.js`), 'utf8')));
  const notLark = ['src/lib/channel-account-dialogs.js', 'src/may-use-model.js'].filter((f) => /['"]lark['"]/.test(fs.readFileSync(path.join(REPO, f), 'utf8')));
  ok(/else if \(v\.code === 'not_owner'\) out\.push\(\{ \.\.\.base, ok: false, code: 'not_open' \}\);/.test(keeper) && /c\.browserSignIn !== undefined && typeof c\.browserSignIn !== 'boolean'/.test(contract)
    && declared.join() === 'lark,slack,gmail' && /browserSignIn: !!m\.caps\.browserSignIn/.test(eng) && /if \(k\.browserSignIn && conversation && conversation\.sessionKey\) fields\.push\(\{ key: `bsi\$\{sfx\}`, type: 'node', node: browserSignInNode\(app, k, conversation, mayUseFacts\), when: is\(k\.kind\) \}\);/.test(dlg) && (dlg.match(/fetchJson\('\/api\/may-use\/read'/g) || []).length === 1
    && /const fold = r && r\.ok \? browserSignInFold\(true, r\.view\) : null;/.test(dlg) && /app\.openSessionProps\(s, \{ section: 'may-use' \}\)/.test(dlg) && !/browser-trace-view/.test(dlg) && /else if \(v\.code === 'not_owner' && \(v\.unknown \|\| !B\.grantRowOf\(p\)\)\) out\.push\(\{ \.\.\.base, ok: false, code: 'unknown_shape' \}\);/.test(keeper) && !notLark.length,
    'B-e630 wiring: the keeper lists a not-open profile (an unreadable row stays unknown); the adapter contract validates browserSignIn and lark / slack / gmail declare it; the kinds carry it; the Connect dialog reads the facts ONCE, draws the fold from them, its door the conversation\'s own What it may use; no generic file names an adapter', { declared, notLark });
  const BP = require(path.join(REPO, 'src/browser-profiles.js'));
  const unread = BP.mayAttach({ id: 'bp-0000e630', label: 'Lark (company login)', grantUse: { unknown: true } }, { browserKey: 'bk-0000e630', conversationKeys: ['claude:e630'] });
  const others = BP.mayAttach({ id: 'bp-0000e631', label: 'Lark (company login)', grantUse: { to: ['claude:someone-else'], except: [] } }, { browserKey: 'bk-0000e630', conversationKeys: ['claude:e630'] });
  ok(unread && unread.code === 'not_owner' && unread.unknown === true && others && others.ok === false && others.code === 'not_owner' && !others.unknown,
    'B-e630: an unreadable «Who can use it» answers not_owner WITH unknown (the keeper says it unknown); a readable row naming others answers not_owner without it (the keeper lists it «not open»)', { unread, others });
  // the cure (主开发 07:51Z): the fold counts PAST the cut, and a closed profile has its own count — never «left out or unknown»
  const unk = ['A', 'B', 'C'].map((n) => row('Unread ' + n, false, 'unknown_shape'));
  const fiveClosed = ['P', 'Q', 'R', 'S', 'T'].map((n) => row('Shut ' + n, false, 'not_open'));
  const fourOut = ['K', 'L', 'M', 'N'].map((n) => row('Kept ' + n, false, 'excepted'));
  const past = {
    unk1: bOf(view([...unk, row('Work', false, 'not_open')])),
    shut5: bOf(view([...unk, ...fiveClosed])),
    out4: bOf(view(fourOut)),
  };
  const fold = { unk1: F(true, view([...unk, row('Work', false, 'not_open')])), shut5: F(true, view([...unk, ...fiveClosed])), out4: F(true, view(fourOut)) };
  const pv = (b) => ({ rows: b.profiles.map((r) => r.state).join(), more: b.profilesMore, moreOut: b.profilesMoreOut, moreClosed: b.profilesMoreClosed, notUsable: b.profilesNotUsable });
  ok(fold.unk1 && fold.unk1.n === 1 && fold.shut5 && fold.shut5.n === 5 && fold.out4 && fold.out4.n === 4,
    'B-e630 cure: the fold counts every profile it may not use, before the cut — three unreadable rows and one closed: n 1; five closed (three drawn): n 5; four taken out (three drawn): n 4', fold);
  ok(pv(past.unk1).rows === 'unknown,unknown,unknown,closed' && past.unk1.profilesMoreOut === 0 && past.unk1.profilesMoreClosed === 0
    && pv(past.shut5).rows === 'unknown,unknown,unknown,closed,closed,closed' && past.shut5.profilesMoreOut === 0 && past.shut5.profilesMoreClosed === 2
    && past.out4.profilesMoreOut === 1 && past.out4.profilesMoreClosed === 0,
    'B-e630 cure: a closed profile stands in its OWN bucket — three unreadable rows never hide it, and the ones past the cut are counted «not open to it», never «left out or unknown»', { unk1: pv(past.unk1), shut5: pv(past.shut5), out4: pv(past.out4) });
  const sec = fs.readFileSync(path.join(REPO, 'src/lib/may-use-section.js'), 'utf8');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  ok(/\(x\.moreClosed \|\| 0\) > 0 \? `<div class="ns-pv-via dim mu-more">\$\{escHtml\(t\('\{n\} more not open to it', \{ n: x\.moreClosed \}\)\)\} \$\{door\}<\/div>`/.test(sec)
    && sec.includes('moreOf({ more: br.profilesMore, moreOut: br.profilesMoreOut, moreClosed: br.profilesMoreClosed }, ') && zh.includes('"{n} more not open to it": "') && ja.includes('"{n} more not open to it": "'),
    'B-e630 cure: the section says the closed ones past the cut by their own words (zh / ja entries), with the browser list\'s own door');
  // RED ×2: a fold that counts only the drawn rows misses the closed past the cut; a bounded() with closed back in the «left out» bucket counts it unknown
  const MCc = mutantCopies('may-use-e630-cure', REPO);
  const Md = require(MCc.write('src/may-use-model.js', editAnchor(src, cut, '  const n = br.profiles.filter(notUsable).length;', "src/may-use-model.js"), 'drawn-only'));
  const drawn = Md.browserSignInFold(true, Md.viewOf({ facts: { live: true }, answers: [...unk, ...fiveClosed], accounts: [] }));
  const oldB = "const ok = s.filter((r) => r.state === 'ok'), ask = s.filter((r) => r.state === 'request'), closed = s.filter((r) => r.state === 'closed');\n  const out = s.filter((r) => r.state !== 'ok' && r.state !== 'request' && r.state !== 'closed');";
  ok(src.includes(oldB), 'control setup (B-e630 cure): the bucket split is where the control cuts');
  const Mo = require(MCc.write('src/may-use-model.js', editAnchor(src, oldB, "const ok = s.filter((r) => r.state === 'ok'), ask = s.filter((r) => r.state === 'request'), closed = [];\n  const out = s.filter((r) => r.state !== 'ok' && r.state !== 'request');", "src/may-use-model.js"), 'one-out-bucket'));
  const oneB = Mo.viewOf({ facts: { live: true }, answers: [...unk, row('Work', false, 'not_open')], accounts: [] }).kinds.find((k) => k.kind === 'browser');
  ok(drawn && drawn.n === 3 && oneB.profilesMoreOut === 1 && !oneB.profiles.some((r) => r.state === 'closed'),
    'CONTROL (B-e630 cure): the drawn-rows fold says 3 of 5; one «left out» bucket hides the closed profile behind three unreadable rows and counts it «left out or unknown» (RED for the two legs above)', { drawn, moreOut: oneB.profilesMoreOut });
  // cure 2 (主开发's read, 08:56Z): EVERY bounded list forwards its closed count, so a door that answers not_open past the cut is
  // counted on its own list (today only the browser keeper answers it)
  const shut5 = (door, res, extra = () => ({})) => Array.from({ length: 5 }, (_, i) => A(door, res(i), { ok: false, code: 'not_open', ...extra(i) }));
  const allShut = (Mx) => {
    const v = Mx.viewOf({ facts: { live: true }, accounts: [{ id: 'a1', label: 'Inbox', state: 'none' }], answers: [
      ...shut5('channel-reach', (i) => `rule:a1/r${i}`, () => ({ parent: 'account:a1' })), ...shut5('channel-reach', (i) => `conversation:a1/c${i}`, () => ({ parent: 'account:a1' })),
      ...shut5('channel-reach', (i) => `conversation:gone/c${i}`, () => ({ parent: 'account:gone' })), ...shut5('browser-login', (i) => `login:l${i}`),
      ...shut5('vault-use', (i) => `entry:e${i}`), ...shut5('vault-job', (i) => `entry:e${i}|job${i}`, (i) => ({ detail: { job: 'j' + i } }))] });
    const kOf = (k) => v.kinds.find((x) => x.kind === k), ch = kOf('channels'), acc = ch.accounts[0], brK = kOf('browser'), vaK = kOf('vault');
    return { rules: acc && acc.rulesMoreClosed, chats: acc && acc.chatsMoreClosed, orphans: ch.orphans.moreClosed, logins: brK.loginsMoreClosed, use: vaK.useMoreClosed, jobs: vaK.jobsMoreClosed };
  };
  const counts = allShut(M);
  ok(Object.values(counts).length === 6 && Object.values(counts).every((n) => n === 2),
    'B-e630 cure 2: five closed rows on EVERY bounded list (channel rules, single chats, a removed account\'s rows, logins, vault use, vault jobs): three named, the other two counted «not open to it» on that list', counts);
  const unforwarded = (secSrc) => (secSrc.match(/moreOf\(\{[^}]*\}/g) || []).filter((c) => /moreOut:/.test(c) && !/moreClosed:/.test(c));
  const calls = (sec.match(/moreOf\(\{[^}]*\}/g) || []).length;
  ok(calls === 6 && unforwarded(sec).length === 0, 'B-e630 cure 2: every list the section counts by hand (rules, chats, profiles, logins, vault use, vault jobs) hands its closed count to moreOf — a census over the section\'s calls', { calls, unforwarded: unforwarded(sec) });
  // RED ×2: a model that forwards no closed count for logins; a section call that drops it
  const fwd = 'loginsMoreOut: logins.moreOut, loginsMoreClosed: logins.moreClosed });';
  ok(src.includes(fwd), 'control setup (B-e630 cure 2): the logins\' forward is where the control cuts');
  const Mf = require(MCc.write('src/may-use-model.js', editAnchor(src, fwd, 'loginsMoreOut: logins.moreOut });', "src/may-use-model.js"), 'logins-unforwarded'));   // stale-pins: kept — the base's line, written back by this RED control
  const secCut = 'moreOf({ more: br.loginsMore, moreOut: br.loginsMoreOut, moreClosed: br.loginsMoreClosed }, ';
  ok(sec.includes(secCut) && allShut(Mf).logins === undefined && unforwarded(sec.replace(secCut, 'moreOf({ more: br.loginsMore, moreOut: br.loginsMoreOut }, ')).length === 1,   // stale-pins: kept — the base's line, written back by this RED control
    'CONTROL (B-e630 cure 2): a model without the logins\' forward counts their closed rows nowhere, and a section call without it is named by the census (RED for the two legs above)');
}

// ── ⑱–⑲ THE HOSTED CURE (主开发 00:53Z): the leak and the scroll in session-props.js; the heavy suites are the proof ──
console.log('— ⑱ the section\'s ref is made once at the WINDOW\'s scope, never inside render (it lives as long as the window)');
{
  const SP = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  const REF = 'const mayUseRef = () => { const x = findSession(); return x ? { sessionKey: refKey, webuiId: x.webuiId || null } : null; };';
  const MOUNT = 'winInfo._mayUse = mountMayUse(app, mayUseRef, { onPainted: onMayUsePainted });';
  const atWindow = (sp) => { const r = sp.indexOf('  const render = () => {'); return r > 0 && sp.split(REF).length === 2 && sp.indexOf(REF) < r && sp.split(MOUNT).length === 2 && sp.indexOf(MOUNT) > r && !/mountMayUse\(app, \(\) =>/.test(sp); };   // stale-pins: kept — the release's form, named on purpose (an absence check / the RED control's plant)
  ok(atWindow(SP), '⑱ mountMayUse is handed mayUseRef, made once beside findSession / refKey before render() — no arrow made inside a render is kept for the window\'s life');
  const OLD = 'winInfo._mayUse = mountMayUse(app, () => { const x = findSession(); return x ? { sessionKey: refKey, webuiId: x.webuiId || null } : null; });';   // stale-pins: kept — the release's form, named on purpose (an absence check / the RED control's plant)
  const planted = anchored(SP, MOUNT, OLD, 'ref-in-render');
  ok(!!planted && planted.includes(OLD) && !planted.includes(MOUNT), '⑱ CONTROL plant: the mount stands once, and the copy makes its ref inside render as the release did');
  ok(!!planted && atWindow(planted) === false, '⑱ RED CONTROL: a ref made inside render (the leak) is caught');
}
console.log('— ⑲ the asked scroll lands on the section ON the page at the frame; the flag is cleared only after it');
{
  const SP = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8');
  const lands = (sp) => { const i = sp.indexOf('const scrollToMayUse = () => requestAnimationFrame(() => {'); if (i < 0) return false; const b = sp.slice(i, sp.indexOf('\n  });', i));
    const q = b.indexOf("body.querySelector('.session-props-may-use')"), c = b.indexOf('sec.isConnected'), sc = b.indexOf('sec.scrollIntoView('), cl = b.indexOf('winInfo._mayUseFocus = false;');
    return q > 0 && c > q && sc > c && cl > sc && sp.split('      if (winInfo._mayUseFocus) scrollToMayUse();\n').length === 2 && !sp.includes('muSec.scrollIntoView('); };   // stale-pins: kept — the release's form, named on purpose (an absence check / the RED control's plant)
  ok(lands(SP), '⑲ the frame callback looks the section up in the body, scrolls it only when connected, and clears the focus flag only after the scroll');
  const NOW = '      if (winInfo._mayUseFocus) scrollToMayUse();\n';   // render's own line (onMayUsePainted holds the same words)
  const OLD = "      if (winInfo._mayUseFocus) { winInfo._mayUseFocus = false; requestAnimationFrame(() => { try { muSec.scrollIntoView({ block: 'start' }); } catch { } }); }\n";   // stale-pins: kept — the release's form, named on purpose (an absence check / the RED control's plant)
  const planted = anchored(SP, NOW, OLD, 'flag-first');
  ok(!!planted && planted.includes(OLD) && !planted.includes(NOW), '⑲ CONTROL plant: the render\'s call stands once, and the copy clears the flag first and scrolls the captured section');
  ok(!!planted && lands(planted) === false, '⑲ RED CONTROL: the release\'s order (the flag cleared before the frame, the captured section scrolled) is caught');
}

// ── ⑳–㉑ THE BOX PROOF'S CURE (主开发 04:23Z, the integrator's runs alone on the box): both moving reds were the product drawing early ──
console.log('— ⑳ a Task Group is named from the HUB\'s answer first (facts.groups), the sidebar\'s list only for a group the answer does not hold');
{
  const SEC = fs.readFileSync(path.join(REPO, 'src/lib/may-use-section.js'), 'utf8');
  const NAME = "const own = view && view.facts && Array.isArray(view.facts.groups) ? view.facts.groups.find((g) => g && String(g.id) === String(id)) : null; if (own && own.name) return String(own.name);";
  const fromAnswer = (s) => s.split(NAME).length === 2 && s.split('groupNameOf(app, r.groupId, st.data)').length === 2 && s.split('groupNameOf(app, p.id, st.data)').length === 2 && s.split('groupNameOf: (id) => groupNameOf(app, id, st.data)').length === 3;   // a granted account and (r5746 unit two) a granted key
  ok(fromAnswer(SEC), '⑳ groupNameOf reads the answer\'s own groups before the sidebar, and every row\'s call hands it the answer (how a row admits, an exception\'s name, a granted account, a granted key)');
  const planted = anchored(SEC, NAME, '', 'sidebar-alone');
  ok(!!planted && !planted.includes(NAME), '⑳ CONTROL plant: the answer-first lookup stands once, and the copy asks the sidebar alone');
  ok(!!planted && fromAnswer(planted) === false, '⑳ RED CONTROL: a section that names a group from the sidebar alone (the box run: a just-made group drawn by its id) is caught');
}
console.log('— ㉑ the asked scroll lands AFTER the answer is drawn: the flag holds until then, and the section\'s paint asks again');
{
  const SP = fs.readFileSync(path.join(REPO, 'src/lib/session-props.js'), 'utf8'), SEC = fs.readFileSync(path.join(REPO, 'src/lib/may-use-section.js'), 'utf8');
  const HOLD = 'if (winInfo._mayUse && winInfo._mayUse.painted()) winInfo._mayUseFocus = false;';
  const ASK = 'const onMayUsePainted = () => { if (winInfo._mayUseFocus) scrollToMayUse(); };';
  const after = (sp, sec) => { const r = sp.indexOf('  const render = () => {'); return r > 0 && sp.split(HOLD).length === 2 && sp.split(ASK).length === 2 && sp.indexOf(ASK) < r
    && sp.split('mountMayUse(app, mayUseRef, { onPainted: onMayUsePainted })').length === 2 && sec.split("    paint();\n    try { if (typeof onPainted === 'function') onPainted(); } catch { }").length === 2 && sec.includes('painted: () => !!(st.data || st.error),'); };
  ok(after(SP, SEC), '㉑ the flag is cleared only once the answer is drawn; the section calls its onPainted after each paint; Properties hands it a window-scope onMayUsePainted that lands the asked scroll');
  const planted = anchored(SP, HOLD, 'winInfo._mayUseFocus = false;', 'clear-at-scroll');
  ok(!!planted && !planted.includes(HOLD), '㉑ CONTROL plant: the held clear stands once, and the copy clears the flag at the first scroll');
  ok(!!planted && after(planted, SEC) === false, '㉑ RED CONTROL: a flag cleared at the first scroll (before the answer is drawn: the box run, the section 63 px down) is caught');
}

// ── ㉒ B-5b8a (主开发 r7479 / r7558): THE «SSH KEYS» KIND ONLY WHERE THE SIGN-IN NOTICE APPLIES, OR A ROW OF IT STANDS ──
console.log('— ㉒ B-5b8a: the sign-in notice\'s «Sign-in credentials» kind only where the notice applies (this machine, a harness carrying its hook) or a row of it stands');
{
  const ORDER_ALL = ['sessions', 'channels', 'browser', 'vault', 'keys', 'exits', 'windows', 'signin', 'builtins'];
  const ORDER_NONE = ['sessions', 'channels', 'browser', 'vault', 'keys', 'exits', 'windows', 'builtins'];   // the same list, 'signin' taken out BY NAME
  const SIGNED = A('sign-in-place', 'ssh', { ok: true, via: 'conversation' });
  const EXCEPTED = A('sign-in-place', 'ssh', { ok: false, code: 'excepted', except: { kind: 'group', id: 'g1' } });
  const kindsOf = (Mod, facts, answers = []) => Mod.viewOf({ facts, answers }).kinds.map((k) => k.kind);
  const model = (Mod) => ({ none: kindsOf(Mod, { live: true }), applies: kindsOf(Mod, { live: true, signInNotice: true }),
    granted: kindsOf(Mod, { live: true }, [SIGNED]), excepted: kindsOf(Mod, { live: true }, [EXCEPTED]) });
  const m = model(M);
  ok(JSON.stringify(m.none) === JSON.stringify(ORDER_NONE) && JSON.stringify(m.applies) === JSON.stringify(ORDER_ALL),
    '㉒ the model: a conversation that cannot meet the notice, no row of it: NO «Sign-in credentials» kind (the order otherwise the owner\'s); one that can: the kind in its place, before the built-ins', m);
  ok(JSON.stringify(m.granted) === JSON.stringify(ORDER_ALL) && JSON.stringify(m.excepted) === JSON.stringify(ORDER_ALL),
    '㉒ the model: a sign-in row that stands for it (granted, or one a 「除了」 takes out — said) draws the kind where the notice does not apply', m);
  // the REAL harness registry decides «can meet the notice»: the facts through the real may-use.js, the backends by their own ids
  const S22 = [{ id: 's-cl', backend: 'claude', backendSessionId: 'cl22', cwd: '/x' }, { id: 's-cx', backend: 'codex', backendSessionId: 'cx22', cwd: '/x' },
    { id: 's-cr', backend: 'claude', backendSessionId: 'cr22', cwd: '/x', host: 'm-2' }, { id: 's-sh', backend: 'shell', cwd: '/x' },
    // B-1bdf unit 2a: paired Claude conversations whose start kept the register's receipt — it landed / it did not
    { id: 's-ron', backend: 'claude', backendSessionId: 'ron22', cwd: '/x', host: 'm-2', _noticeThere: { on: true, why: null } },
    { id: 's-roff', backend: 'claude', backendSessionId: 'roff22', cwd: '/x', host: 'm-3', _noticeThere: { on: false, why: 'could not read ~/.claude/settings.json' } }];
  const ROW22 = { door: 'sign-in-place', resource: 'ssh', to: [{ kind: 'conversation', key: 'cx22' }], except: [] };   // a row naming the CODEX conversation
  const served = async (mod, grantRows = []) => {
    const R22 = rig({ sessions: S22, noAgent: (b) => b === 'shell', mod, grants: () => ({ rowsOfDoor: (d) => (d === 'sign-in-place' ? grantRows : []) }) });
    const out = {};
    for (const [k, key] of [['local', 'claude:cl22'], ['codex', 'codex:cx22'], ['remote', 'claude:cr22'], ['terminal', 'webui:s-sh'], ['on', 'claude:ron22'], ['off', 'claude:roff22']]) {
      const f = (await R22.mu.factsOf(key)).facts, v = (await R22.mu.viewFor(key)).view, sk = v.kinds.find((x) => x.kind === 'signin');
      out[k] = { notice: f.signInNotice, there: f.signInNoticeThere, why: f.signInNoticeWhy, drawn: !!sk, kindThere: sk ? sk.there || null : null, kindWhy: sk ? sk.why || null : null, rows: sk ? sk.rows.map((r) => `${r.resource}:${r.state}`) : null };
    }
    return out;
  };
  const sv = await served(MU), sg = await served(MU, [ROW22]);
  ok(sv.local.notice === true && sv.local.drawn && sv.local.rows.length === 0 && sv.local.there === null && sv.codex.notice === false && !sv.codex.drawn && !sv.terminal.drawn,
    '㉒ through the real may-use.js and the REAL harness registry: a local Claude conversation can meet the notice (the kind drawn, its empty words); a Codex one and a Terminal cannot (no kind)', sv);
  ok(sv.on.notice === true && sv.on.drawn && sv.on.kindThere === 'on' && sv.off.notice === false && sv.off.drawn && sv.off.kindThere === 'off' && sv.off.why === 'could not read ~/.claude/settings.json' && sv.remote.notice === false && sv.remote.drawn && sv.remote.kindThere === 'unknown',
    '㉒ B-1bdf unit 2a: a PAIRED machine\'s Claude conversation says what its machine\'s register receipt says — on (the receipt says the hook landed), off with its why («not on there»), unknown with no receipt this hub holds («not known there») — never on without it', { on: sv.on, off: sv.off, none: sv.remote });
  ok(sv.off.kindWhy === 'could not read ~/.claude/settings.json' && sv.on.kindWhy === null && sv.remote.kindWhy === null, '㉒ its follow (r9243 (5)): «Not on there» carries its reason to the page (the kind\'s why, bounded); «on» and «Not known there» carry none', { off: sv.off.kindWhy, on: sv.on.kindWhy, none: sv.remote.kindWhy });
  ok(sg.codex.notice === false && sg.codex.drawn && JSON.stringify(sg.codex.rows) === '["ssh:ok"]' && sg.remote.kindThere === 'unknown' && JSON.stringify(sg.remote.rows) === '[]',
    '㉒ a sign-in row that names the Codex conversation: drawn there with that row (its Take back), though the notice cannot reach it; the others unchanged', sg);
  // RED CONTROLS: each clause cut once, in its own copy
  const MSRC = fs.readFileSync(path.join(REPO, 'src/may-use-model.js'), 'utf8'), USRC = fs.readFileSync(path.join(REPO, 'src/server/may-use.js'), 'utf8');
  const MC22 = mutantCopies('may-use-signin', REPO);
  const always = MC22.load('src/may-use-model.js', editAnchor(MSRC, "    if (kind === 'signin' && !f.signInNotice && !f.signInNoticeThere && !of('signin').length) continue;\n", '', 'src/may-use-model.js'), 'signin-always');
  const ra = model(always);
  ok(JSON.stringify(ra.none) === JSON.stringify(ORDER_ALL), '㉒ RED CONTROL (the kind always pushed — the release\'s form): a conversation that cannot meet the notice draws the «Sign-in credentials» card with its empty words — red', ra);
  const noGrant = MC22.load('src/may-use-model.js', editAnchor(MSRC, "&& !f.signInNotice && !f.signInNoticeThere && !of('signin').length) continue;", '&& !f.signInNotice && !f.signInNoticeThere) continue;', 'src/may-use-model.js'), 'signin-no-grant');
  const rg = model(noGrant);
  ok(JSON.stringify(rg.granted) === JSON.stringify(ORDER_NONE), '㉒ RED CONTROL (the row clause cut): a standing «Always» on a conversation the notice cannot reach is hidden — nothing to take it back by — red', rg);
  const noRemote = MC22.load('src/server/may-use.js', editAnchor(USRC, '  if (!(s.hostId || s.host)) return { signInNotice: d, signInNoticeThere: null, signInNoticeWhy: null };\n', '  return { signInNotice: d, signInNoticeThere: null, signInNoticeWhy: null };\n', 'src/server/may-use.js'), 'signin-any-machine');
  const rr = await served(noRemote);
  ok(rr.remote.notice === true && rr.remote.drawn && rr.off.notice === true, '㉒ RED CONTROL (the machine clause cut — the descriptor alone, unit 1\'s release form for this machine): a paired machine\'s Claude conversation with no receipt, and one whose receipt says no, are said to meet the notice — red', rr);
  const noWhy = MC22.load('src/server/may-use.js', editAnchor(USRC, "  return r.on === true ? { signInNotice: true,", "  return true ? { signInNotice: true,", 'src/server/may-use.js'), 'signin-receipt-ignored');
  const rw = await served(noWhy);
  ok(rw.off.notice === true && rw.off.kindThere === 'on', '㉒ RED CONTROL (a receipt that says no read as on): the paired conversation whose hook did not land is drawn as guarded — red', rw.off);
  // U3b: a store's «Always» is drawn by its store's own words (src/server/sign-in-notice.js storeNameOf), never its id
  const named = async (mod) => {
    const R = rig({ sessions: S22, noAgent: (b) => b === 'shell', mod, grants: () => ({ rowsOfDoor: (d) => (d === 'sign-in-place' ? [ROW22, { ...ROW22, resource: 'aws' }, { ...ROW22, resource: 'netrc' }, { ...ROW22, resource: 'gpg' }] : []) }) });
    const sk = (await R.mu.viewFor('codex:cx22')).view.kinds.find((x) => x.kind === 'signin');
    return sk ? sk.rows.map((r) => `${r.resource}:${r.name}`).sort() : null;
  };
  const nm = await named(MU);
  ok(JSON.stringify(nm) === JSON.stringify(['aws:AWS', 'gpg:GnuPG', 'netrc:.netrc', 'ssh:SSH']), '㉒ U3b: each store\'s «Always» is drawn by its store\'s own words (SSH, AWS, .netrc, GnuPG), never its id', nm);
  const idName = MC22.load('src/server/may-use.js', editAnchor(USRC, 'name: SIN.storeNameOf(str(row.resource)) };', 'name: str(row.resource) };', 'src/server/may-use.js'), 'signin-id-name');
  const ni = await named(idName);
  ok(JSON.stringify(ni) === JSON.stringify(['aws:aws', 'gpg:gpg', 'netrc:netrc', 'ssh:ssh']), '㉒ RED CONTROL (the row named by its id — U3a\'s form): «aws», «netrc», «gpg» on the page — red', ni);
  // r9920: where the facts say the notice does NOT apply (f.signInNotice false), the kind's words and rows say «not held» — never
  // that a call would otherwise be asked; turned on the FACT, never on a harness's name. RED: today's words (U3b's form)
  const SECW = fs.readFileSync(path.join(REPO, 'src/lib/may-use-section.js'), 'utf8');
  const notHeldOf = (src) => { const at = src.indexOf('const signinHeld = !!f.signInNotice;'); const near = at < 0 ? '' : src.slice(at, at + 1400); return at > 0 && near.includes("t('{store} — allowed on a sign-in notice; this conversation is not held by it'") && near.includes("t(\"What you allowed on a sign-in notice — the notice does not hold this conversation's tool calls\")") && /r\.name = !signinHeld \?/.test(near) && /signinHeld \? t\("What you allowed/.test(near) && !/codex|claude/i.test(near.replace(/a Claude Code conversation[^']*/g, '')); };
  const TODAYW = SECW.replace(/    \/\/ r9920:[\s\S]*?const signinHeld = !!f\.signInNotice;\n/, '').replace(/r\.name = !signinHeld \? t\('\{store\} — allowed on a sign-in notice; this conversation is not held by it', \{ store: r\.name \|\| r\.resource \}\) : /, 'r.name = ').replace(/signinHeld \? (t\("What you allowed on a sign-in notice — its tool calls read that store's credentials without asking"\)) : t\("What you allowed on a sign-in notice — the notice does not hold this conversation's tool calls"\)/, '$1');
  ok(notHeldOf(SECW) && !notHeldOf(TODAYW) && TODAYW !== SECW, '㉒ r9920: where the notice does not apply to the conversation\'s agent (the facts\' signInNotice false), the sign-in kind says «the notice does not hold this conversation\'s tool calls» and each row «… allowed on a sign-in notice; this conversation is not held by it» — turned on the fact, no harness named; RED: today\'s words (a row «Reads your … without asking») fail the pin');
  for (const r of copiesCensus(MC22.files, MC22.dir, REPO, { minCopies: 4, label: '㉒ ' })) ok(r.pass, r.name, r.detail);
}

console.log('— ㉓ WHAT A PERSON KNOWS ONE ROW BY (row B-0848: the list of who is left out there is full): the word its window goes by and the name its own lister gives it, never its id');
{
  const L = 'conv-left-1', SRC = fs.readFileSync(path.join(REPO, 'src/server/may-use.js'), 'utf8'), MC23 = mutantCopies('may-use-names', REPO), asked = [], TIDE = 'secrets:secret:0a1b2c3d4e#secret', out = (door, resource, name, more = {}) => ({ door, resource, name, ok: false, code: 'excepted', ...more });
  const say = (which, rows) => ({ mayUseFor: (f) => { asked.push([which, f.conversationKeys]); return rows; } });
  const doors = { channels: { mayUseFor: (f) => { asked.push(['channels', [f.cid]]); return { accounts: [{ id: 'mail-1', label: 'Harbour post' }, { id: 'mail-2', label: 'mail-2' }], answers: [out('channel-reach', 'rule:r-7', 'Pier invoices'), out('channel-watch', 'conversation:mail-1/c-9', 'Tide tables')] }; } },
    browser: { admitsFor: (f) => { asked.push(['browser', f.conversationKeys]); return [out('browser-profile', 'bp-3fa9', 'Shopping'), out('browser-profile', 'bp-0000', 'bp-0000')]; } }, logins: say('logins', [out('browser-login', 'web-login:https://pier.example.com#ada', 'pier.example.com · ada', { detail: { origin: 'https://pier.example.com', user: 'ada' } })]),
    vaultUse: { ...say('vaultUse', [out('vault-use', TIDE, 'secret:0a1b2c3d4e')]), labelOf: (id) => (id === TIDE ? 'Tide key' : '') }, automation: say('keys', [out('automation-key-use', 'gr-1', 'Night shift', { detail: { keyId: 'ak-1' } }), out('automation-key-use', 'gr-2', 'ak-2', { detail: { keyId: 'ak-2' } })]), exits: say('exits', [out('exit', 'h-9:use', 'Lighthouse')]), windows: say('windows', [out('window', 'app-4', 'Charts')]) };
  const make = (mod) => mod.create({ doors, grants: () => ({ rowsOfDoor: () => [] }), groupTitleOf: (id) => (id === 'tg-1' ? 'Quay' : null) }), mu = make(MU), at = (m, door, resource, left = L) => { const r = m.rowName({ door, resource, left }); return r && [r.kind, r.name]; };
  const ROWS = [['channel-reach', 'account:mail-1', 'Channels', 'Harbour post'], ['channel-reach', 'rule:r-7', 'Channels', 'Pier invoices'], ['channel-reach', 'conversation:mail-1/c-9#user', 'Channels', 'Tide tables'], ['channel-api', 'mail-1', 'Channels', 'Harbour post'], ['browser-profile', 'bp-3fa9', 'Browser', 'Shopping'], ['browser-login', 'https://pier.example.com#ada', 'Browser', 'pier.example.com · ada'],
    ['vault-use', TIDE, 'Vault', 'Tide key'], ['automation-key-use', 'gr-1', 'Automation keys', 'Night shift'], ['automation-key-reach', 'gr-1', 'Automation keys', 'Night shift'], ['exit', 'h-9:run', 'Machines', 'Lighthouse'], ['window', 'app-4', 'Shared windows', 'Charts'], ['group-visibility', 'tg-1', 'Task Groups', 'Quay']];
  const got = ROWS.map(([d, r]) => at(mu, d, r));
  ok(JSON.stringify(got) === JSON.stringify(ROWS.map((r) => r.slice(2))), '㉓ a row of every door that has a name for it: its kind in the words of its own window, and that name', got);
  // no name but the id, or none at all: the kind alone
  const BARE = [['browser-profile', 'bp-0000', 'Browser'], ['channel-reach', 'account:mail-2', 'Channels'], ['automation-key-use', 'gr-2', 'Automation keys'], ['window', 'app-gone', 'Shared windows'], ['channel-api', 'mount:m-1', 'Storage'], ['connection', 'cn-0123456789ab', 'Connections'], ['group-visibility', 'tg-gone', 'Task Groups'], ['browser-login', 'https://pier.example.com#*', 'Browser'], ['vault-use', 'secrets:secret:9f8e7d6c5b#secret', 'Vault']];
  const bare = BARE.map(([d, r]) => at(mu, d, r)), byId = BARE.map(([d, r]) => at(make(require(MC23.write('src/server/may-use.js', editAnchor(SRC, "name: !name || id.endsWith(name) || (hit.detail || {}).keyId === name ? '' : name.slice(0, 200)", 'name: name || res', 'src/server/may-use.js'), 'by-its-id'))), d, r));
  ok(JSON.stringify(bare) === JSON.stringify(BARE.map((r) => [r[2], ''])) && at(mu, 'a-door-nobody-knows', 'x') === null, '㉓ one whose lister has nothing but its id, or that no lister names: its kind alone, never the id', bare);
  const byLister = at(make(require(MC23.write('src/server/may-use.js', editAnchor(SRC, "    if (door === 'vault-use') { const v = ", "    if (door === 'vault-none') { const v = ", 'src/server/may-use.js'), 'vault-by-its-lister'))), 'vault-use', TIDE);
  ok(JSON.stringify(byLister) === JSON.stringify(['Vault', 'secret:0a1b2c3d4e']), '㉓ RED CONTROL (an entry of the vault asked of its lister): the full list is named by the entry\'s inner reference', byLister);
  const VI = require('../src/vault-inventory.js'), seen = [['secret:0a1b2c3d4e', 'Tide key'], ['secret:0a1b2c3d4e', '0a1b2c3d4e'], ['tide-key', ''], ['x'.repeat(200), ''], ['agent:sess-1/early', 'Agent secret · early']].map(([entry, label]) => VI.nameSeen(VI.rowOf('secrets', { entry, field: 'secret', label, bytes: 9 })));
  ok(JSON.stringify(seen) === JSON.stringify(['Tide key', '', '', '', 'Agent secret · early']) && VI.nameSeen(null) === '', '㉓ the Vault window\'s name of an entry, and none where the entry\'s own id stands in its place, whole, by its minted end or cut at 120 characters', seen);
  // (a Task Group's name does not come from that line)
  ok(byId.every((r, i) => r && (r[1] !== '' || ['group-visibility', 'vault-use'].includes(BARE[i][0]))), '㉓ RED CONTROL (the id where there is no name): a person is asked to take an entry off the list of «bp-0000»', byId);
  // one door is asked, for the one who stands on that list
  asked.length = 0; at(mu, 'exit', 'h-9:use'); const one = asked.slice(); asked.length = 0; at(make(require(MC23.write('src/server/may-use.js', editAnchor(SRC, '      if (only && M.DOOR_KIND[door] !== only) return;\n', '', 'src/server/may-use.js'), 'every-door'))), 'exit', 'h-9:use');
  ok(JSON.stringify(one) === JSON.stringify([['exits', [L]]]) && asked.length > 5, '㉓ the lister of that kind alone is asked, about the one who stands on the list (RED CONTROL: every door is, the channels\' too, at each look at such a window)', { one, red: asked.map((a) => a[0]) });
  const ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8'), DW = fs.readFileSync(path.join(REPO, 'src/lib/task-delete-words.js'), 'utf8'), words = Object.entries(M.KIND_NAME);
  ok(M.GROUP_KINDS.every((k) => M.KIND_NAME[k] && DW.includes(`${k}: () => t('${M.KIND_NAME[k]}')`)) && words.every(([, w]) => [ZH, JA].every((d) => d.includes(`"${w}":`) || d.includes(`'${w}':`))), '㉓ the words are the ones a group\'s delete says the kinds by, each with its Chinese and its Japanese', words.filter(([k, w]) => ![ZH, JA].every((d) => d.includes(`"${w}":`) || d.includes(`'${w}':`))));
  for (const r of copiesCensus(MC23.files, MC23.dir, REPO, { minCopies: 3, label: '㉓ ' })) ok(r.pass, r.name, r.detail);
}

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} (${pass} passed, ${fail} failed)`);
process.exit(fail ? 1 : 0);
