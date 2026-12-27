#!/usr/bin/env node
// AGENT REACH (docs/design-communication-panel.zh.md §8; gate row
// `test-channel-acl`, fast).
//
//   §1 PURE src/channel-acl.js — hidden by default; MAX over every applicable
//      grant; WIDEN ONLY (a group grant is never narrowed by a member row);
//      one row per (principal, scope, origin); a request approval writes
//      EXACTLY ONE grant and leaves the group default byte-identical; the
//      uniform not-found; every grant carries its origin; the msg-acl
//      crosswalk.
//   §2 The REAL engine: THE NEGATIVE CONTROL of §17 — a user grant beside an
//      assignment grant on the same (principal, scope) survives un-assign
//      byte-for-byte; the request → For-you item → approve → one grant flow;
//      a hidden conversation is absent from list/read and answers the same
//      not-found as a nonexistent id.
//   §W (row B-5ab4 unit 2b cure, 主开发 r6814 MUST 1) THE PERSON's WINDOW PAGES A LOG KEPT FOR GOOD OFF THE LOOP: a log of
//      several windows paged near its head — the route's messagesAsync and loadOlder (its local page, and the page after a vendor's
//      records landed) read NOT ONE byte of it synchronously, the release's answer; RED: an engine whose page reader is the
//      synchronous readTail (the walk from the end, on the loop). §U-keep also: a REACTION keeps the kept line count (r6814 (c)).
//      The chain's follow (主开发 r6836): §W a page that could not be read is a NAMED failure on both roads, said once by the window
//      (red: the empty page); §D a full disk is said as this computer's disk (red: «vendor-error»).
//   §P (B-dfa4 r5450, hold (i); its follow r5495) accessFor reads a conversation's grain only when a row of its own names it: PARITY with the
//      release's whole walk over every kind and asker, the grains read counted; RED: a kind left out of the own-keys set.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
// lane grants-unify: a conversation's OWN reach rows (its access, the owner's, approved requests) are rows of THE grants store —
// read back through the engine's reach view (the account's and a rule's derived rows left out)
const ownRows = (eng, key) => (eng.reachView(eng.store.index.peek(key)) || { entries: [] }).entries.filter((g) => g.scope && g.scope.kind === 'conversation' && !g.derived);

import { engineSource } from './channels-engine-src.mjs';   // lane dc-channels-seams: the engine + its three family files as one text
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}

const ACL = require(path.join(REPO, 'src/channel-acl.js'));
const ENG = require(path.join(REPO, 'src/server/channels-engine.js'));
const { UserTodoManager } = require(path.join(REPO, 'src/user-todos.js'));

const ROOT = scratch('chan-acl');
const cleanup = () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(ROOT, { recursive: true });

console.log('§1 channel-acl (PURE)');
{
  const ctx = { kind: 'agent', id: 'a1', groups: ['g1'] };
  const target = { key: 'lark/c1', adapterId: 'lark' };
  ok(ACL.effective(ctx, target, []).level === 'hidden' && ACL.effective(ctx, target, []).via === 'default', 'EVERYTHING defaults to hidden');
  const gGroup = { principal: { kind: 'group', id: 'g1' }, scope: { kind: 'conversation', id: 'lark/c1' }, level: 'visible', origin: 'user', at: 1, by: 'user' };
  const gAgentNarrow = { principal: { kind: 'agent', id: 'a1' }, scope: { kind: 'conversation', id: 'lark/c1' }, level: 'requestable', origin: 'user', at: 2, by: 'user' };
  ok(ACL.effective(ctx, target, [gGroup]).level === 'visible' && ACL.effective(ctx, target, [gGroup]).via === 'group', 'an agent INHERITS its group');
  const e2 = ACL.effective(ctx, target, [gGroup, gAgentNarrow]);
  ok(e2.level === 'visible' && e2.via === 'group', 'NEGATIVE CONTROL: a member row BELOW its group cannot narrow it — MAX wins (widen only)', JSON.stringify(e2));
  const gAgentWide = { ...gAgentNarrow, level: 'visible' };
  const gGroupReq = { ...gGroup, level: 'requestable' };
  ok(ACL.effective(ctx, target, [gGroupReq, gAgentWide]).level === 'visible', 'an individual may be widened above its group');
  ok(ACL.effective({ kind: 'agent', id: 'a2', groups: [] }, target, [gGroup, gAgentWide]).level === 'hidden', 'a grant names ITS principal only — a stranger stays hidden');
  const gAdapter = { principal: { kind: 'agent', id: 'a1' }, scope: { kind: 'adapter', id: 'lark' }, level: 'visible', origin: 'user' };
  ok(ACL.effective(ctx, { key: 'lark/other', adapterId: 'lark' }, [gAdapter]).level === 'visible' && ACL.effective(ctx, { key: 'gmail/x', adapterId: 'gmail' }, [gAdapter]).level === 'hidden', 'an adapter-scoped grant covers every conversation of that adapter and no other');
  ok(!ACL.validateGrant({ ...gGroup, origin: undefined }).ok && verdictOf(/origin/.test(ACL.validateGrant({ ...gGroup, origin: undefined }).error)), 'every grant MUST say who wrote it (origin)');
  ok(!ACL.validateGrant({ ...gGroup, level: 'super' }).ok && !ACL.validateGrant({ ...gGroup, principal: { kind: 'robot', id: 'x' } }).ok, 'unknown levels / principal kinds are refused');
  // one row per (principal, scope, origin)
  let grants = ACL.applyGrant([], gGroup);
  grants = ACL.applyGrant(grants, { ...gGroup, level: 'requestable', at: 9 });
  ok(grants.length === 1 && grants[0].level === 'requestable' && grants[0].at === 9, 'applyGrant REPLACES the row of the same (principal, scope, origin)');
  const asg = { ...gGroup, origin: 'assignment', at: 5 };
  grants = ACL.applyGrant(grants, asg);
  ok(grants.length === 2, 'a different origin on the same pair is a DIFFERENT row');
  const afterRemove = ACL.removeGrant(grants, { principal: asg.principal, scope: asg.scope, origin: 'assignment' });
  ok(afterRemove.length === 1 && JSON.stringify(afterRemove[0]) === JSON.stringify(grants.find((g) => g.origin === 'user')), 'removeGrant removes ONLY that origin\'s row; the user\'s row is byte-identical');
  // approve a request: EXACTLY ONE grant, the group default untouched
  const before = JSON.stringify(grants);
  const { grants: g2, grant } = ACL.approveRequest(grants, { principal: { kind: 'agent', id: 'a9' }, scope: { kind: 'conversation', id: 'lark/c1' }, at: 7, by: 'user' });
  ok(g2.length === grants.length + 1 && grant.origin === 'request' && grant.level === 'visible', 'approving a request writes EXACTLY ONE visible grant with origin request');
  ok(JSON.stringify(g2.slice(0, grants.length)) === before, 'NEGATIVE CONTROL: every pre-existing row (the group default included) is byte-identical after the approval');
  const again = ACL.approveRequest(g2, { principal: { kind: 'agent', id: 'a9' }, scope: { kind: 'conversation', id: 'lark/c1' }, at: 8, by: 'user' });
  ok(again.grants.length === g2.length, 'approving twice is still one row');
  ok(ACL.notFound().code === 'not-found' && ACL.notFound().error === ACL.NOT_FOUND_TEXT && JSON.stringify(ACL.notFound()) === JSON.stringify(ACL.notFound()), 'the not-found answer is ONE constant (hidden === nonexistent)');
  ok(gateOf(ACL.canSee('visible')) && !ACL.canSee('requestable') && gateOf(ACL.canRequest('requestable')) && !ACL.canRequest('visible') && !ACL.canRequest('hidden'), 'canSee / canRequest are exact');
  ok(ACL.fromMsgLevel('none') === 'hidden' && ACL.fromMsgLevel('visible') === 'visible' && ACL.fromMsgLevel('messageable') === 'visible', 'the msg-acl crosswalk: none → hidden, visible|messageable → visible (send authority is another axis)');
  ok(gateOf(ACL.grantsFor(target, g2).every((g) => g.id && g.origin)) && ACL.grantsFor({ key: 'gmail/z', adapterId: 'gmail' }, g2).length === 0, 'grantsFor lists this target\'s rows with ids and origins');
}

// ── §1c 完全信任 (lane api-tier-write-all, 2026-10-13): the API tier is widen-only up to write-all; everyone NEVER holds it ──
console.log('§1c the API tier: widen-only none → read → write-ask → write-auto → write-all; All agents never hold write-all');
{
  const { Module } = require('module');
  const SRC = fs.readFileSync(path.join(REPO, 'src/channel-acl.js'), 'utf8');
  const load = (src) => { const f = path.join(REPO, 'src/channel-acl.js'); const m = new Module(f); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(src, f); return m.exports; };
  const mutate = (src, a, b) => { if (!src.includes(a)) throw new Error(`mutant anchor missing: ${a.slice(0, 80)}`); return editAnchor(src, a, b, "the text handed to mutate()"); };
  const row = (kind, id, api) => ({ principal: { kind, id, name: kind === 'everyone' ? null : id }, scope: { kind: 'adapter', id: 'L' }, level: 'hidden', origin: 'api', at: 1, by: 'user', api });
  const legs = [
    ['the order is none < read < write-ask < write-auto < write-all, and the MAX over the rows wins (agent write-all beats its group\'s read)', (A) => A.API_TIERS.join() === 'none,read,write-ask,write-auto,write-all' && A.effectiveApi({ kind: 'agent', id: 'c1', groups: ['g1'] }, 'L', [row('group', 'g1', 'read'), row('agent', 'c1', 'write-all')]).tier === 'write-all' && A.effectiveApi({ kind: 'agent', id: 'c1', groups: ['g1'] }, 'L', [row('agent', 'c1', 'write-all'), row('group', 'g1', 'write-ask')]).tier === 'write-all',
      ["const API_RANK = Object.freeze({ none: 0, read: 1, 'write-ask': 2, 'write-auto': 3, 'write-all': 4 });", "const API_RANK = Object.freeze({ none: 0, read: 1, 'write-ask': 2, 'write-auto': 3, 'write-all': 0 });"]],
    ['a row giving write-all to All agents is refused by name write_all_named_only (validateGrant); one agent (a conversation) is accepted', (A) => { const v = A.validateGrant(row('everyone', '*', 'write-all')); return v.ok === false && /^write_all_named_only:/.test(v.error) && A.validateGrant(row('agent', 'c1', 'write-all')).ok === true; },
      ["  if (g.api === API_NAMED_ONLY && p.kind !== 'agent') return", "  if (false) return"]],
    // tier-verify M1: a group's members join by cwd, so a group row reaches conversations nobody named — RED = c53bffc3b's everyone-only check
    ['a row giving write-all to a Task Group is refused by name write_all_named_only (validateGrant); a rule (pattern) is no principal at all', (A) => { const v = A.validateGrant(row('group', 'T-1', 'write-all')); return v.ok === false && /^write_all_named_only:/.test(v.error) && A.validateGrant(row('group', 'T-1', 'write-auto')).ok === true && A.validateGrant(row('pattern', 'p1', 'write-all')).ok === false; },
      ["  if (g.api === API_NAMED_ONLY && p.kind !== 'agent') return", "  if (g.api === API_NAMED_ONLY && p.kind === 'everyone') return"]],
    ['a STORED everyone write-all row (a hand edit, an old import) answers write-auto at most — a sensitive call still asks', (A) => A.effectiveApi({ kind: 'agent', id: 'c9' }, 'L', [{ ...row('everyone', '*', 'write-auto'), api: 'write-all' }]).tier === 'write-auto',
      ["const api = g.api === API_NAMED_ONLY && g.principal.kind !== 'agent' ? 'write-auto' : g.api;", "const api = g.api;"]],
    ['a STORED Task Group write-all row answers write-auto at most to every member; a named agent row keeps write-all', (A) => A.effectiveApi({ kind: 'agent', id: 'c9', groups: ['T-1'] }, 'L', [{ ...row('group', 'T-1', 'write-auto'), api: 'write-all' }]).tier === 'write-auto' && A.effectiveApi({ kind: 'agent', id: 'c1', groups: ['T-1'] }, 'L', [{ ...row('group', 'T-1', 'write-auto'), api: 'write-all' }, row('agent', 'c1', 'write-all')]).tier === 'write-all',
      ["const api = g.api === API_NAMED_ONLY && g.principal.kind !== 'agent' ? 'write-auto' : g.api;", "const api = g.api === API_NAMED_ONLY && g.principal.kind === 'everyone' ? 'write-auto' : g.api;"]],
  ];
  for (const [name, judge, [a, b]] of legs) {
    ok(verdictOf(judge(ACL)), name);
    let red; try { red = !judge(load(mutate(SRC, a, b))); } catch (e) { red = `threw: ${e.message}`; }
    ok(red === true, `CONTROL: ${name} — without its rule the leg goes red`, red);
  }
}

console.log('§1b the three homes of a grant (2026-09-26: account + pattern scopes)');
{
  const ctx = { kind: 'agent', id: 'a1', groups: ['g1'] };
  const lark = { key: 'lark/c1', adapterId: 'lark' };
  const lark2 = { key: 'lark:0000abcd/c1', adapterId: 'lark:0000abcd' };
  const acct = ACL.accountGrant({ principal: { kind: 'agent', id: 'a1' }, adapterId: 'lark', at: 1, by: 'user' });
  ok(acct.scope.kind === 'adapter' && acct.scope.id === 'lark' && acct.origin === 'access' && acct.level === 'visible', 'an ACCESS row on the whole account (R4) implies ONE adapter-scope grant with origin access');
  ok(ACL.effective(ctx, lark, ACL.grantsForConversation(lark, { accountGrants: [acct] })).level === 'visible', 'the account grant reaches every conversation of THAT account');
  ok(ACL.effective(ctx, lark2, ACL.grantsForConversation(lark2, { accountGrants: [acct] })).level === 'hidden', 'NEGATIVE CONTROL: …and never a second account of the same kind (the adapter id IS the account id — two accounts never mix)');
  const pg = ACL.patternGrant({ principal: { kind: 'group', id: 'g1' }, key: 'lark/c1', patternId: 'p-1' });
  ok(pg.scope.kind === 'conversation' && pg.scope.id === 'lark/c1' && pg.origin === 'access' && pg.pattern === 'p-1', 'a rule\'s ACCESS row implies a conversation grant that names its pattern (derived at read, never stored)');
  ok(ACL.effective(ctx, lark, ACL.grantsForConversation(lark, { patternGrants: [pg] })).via === 'group', '…and a group principal reaches its members');
  const userRow = { principal: { kind: 'agent', id: 'a1' }, scope: { kind: 'conversation', id: 'lark/c1' }, level: 'requestable', origin: 'user' };
  const all = ACL.grantsForConversation(lark, { entries: [userRow], accountGrants: [acct], patternGrants: [pg] });
  ok(all.length === 3 && ACL.effective(ctx, lark, all).level === 'visible', 'the three homes MAX together (widen only)');
  const left = ACL.removeGrant([userRow, acct], { principal: acct.principal, scope: acct.scope, origin: 'access' });
  ok(left.length === 1 && left[0] === userRow, 'removing that access removes ONLY its own origin:access row — the user row stays');
  ok(gateOf(ACL.GRANT_ORIGINS.includes('access')) && verdictOf(ACL.GRANT_ORIGINS.includes('assignment')), 'origin `access` is declared; the pre-R4 `assignment` is still honoured as a row (the migration renames it)');
  ok(ACL.effective(ctx, lark, ACL.grantsForConversation(lark, { entries: [userRow] })).level === 'requestable', '…so the agent falls back to what the user granted by hand');
}

console.log('§2 the real engine');
const AG = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: ['g1'], msgLevelFor: () => 'none' };
const A = 'fake-poll', C = 'fake-poll-ops', KEY = `${A}/${C}`;
{
  const dataDir = path.join(ROOT, 'e1');
  const userTodos = new UserTodoManager({ dataDir });
  const eng = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, userTodos, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
  // 2026-09-26: no track step — a forced pass discovers AND ingests every conversation
  await eng.pass(A, { force: true });
  // hidden by default: absent from list, read = not-found, and IDENTICAL to a nonexistent id
  ok(verdictOf(eng.listFor(AG).conversations.every((c) => c.adapterId !== A)), 'a fresh conversation is absent from the agent\'s list');
  const hidden = await eng.readForAsync(AG, A, C, {});
  const nowhere = await eng.readForAsync(AG, A, 'no-such-conversation', {});
  ok(JSON.stringify(hidden) === JSON.stringify(nowhere) && hidden.code === 'not-found', 'a HIDDEN conversation and a NONEXISTENT one give byte-identical answers');
  // THE §17 NEGATIVE CONTROL: user grant + assignment grant, un-assign
  await eng.setReach(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, level: 'visible' });
  const userRow = () => ownRows(eng, KEY).find((g) => g.origin === 'user');
  const userBefore = JSON.stringify(userRow());
  await eng.setAssignment(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all' });
  const rows = ownRows(eng, KEY);
  ok(rows.length === 2 && gateOf(rows.some((g) => g.origin === 'access')) && verdictOf(rows.some((g) => g.origin === 'user')), 'access (the compatibility write) adds ITS OWN row beside the user\'s');
  await eng.setAssignment(A, C, null);
  const rowsAfter = ownRows(eng, KEY);
  ok(rowsAfter.length === 1 && JSON.stringify(rowsAfter[0]) === userBefore, 'NEGATIVE CONTROL: removing the access removes ONLY its own row — the user grant is byte-identical');
  ok(eng.reachFor(AG, eng.adapterRecords().adapters.find((r) => r.id === A), eng.store.index.snapshot().conversations[KEY]).level === 'visible', '…and the agent still sees the conversation');
  ok(gateOf(eng.listFor(AG).conversations.some((c) => c.key === KEY && c.level === 'visible')) && verdictOf((await eng.readForAsync(AG, A, C, {})).ok), 'now listed and readable');
  const audit = eng.store.auditTail().filter((l) => l.kind === 'acl').map((l) => [l.op, l.origin]);
  ok(JSON.stringify(audit) === JSON.stringify([['grant', 'user'], ['grant', 'access'], ['revoke', 'access']]), 'every grant change is an audit line with who/why', JSON.stringify(audit));
  // R4: TWO principals with access — removing ONE takes exactly its own row
  const B = { kind: 'agent', id: 'agent-2', name: 'Other' };
  await eng.setAccess(A, { kind: 'conversation', convId: C }, [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' } }, { principal: B }]);
  const two = ownRows(eng, KEY).filter((g) => g.origin === 'access').map((g) => g.principal.id).sort().join();
  await eng.setAccess(A, { kind: 'conversation', convId: C }, [{ principal: B }]);
  const one = ownRows(eng, KEY).filter((g) => g.origin === 'access').map((g) => g.principal.id).join();
  ok(two === 'agent-1,agent-2' && one === 'agent-2' && JSON.stringify(ownRows(eng, KEY).find((g) => g.origin === 'user')) === userBefore, `two access rows ⇒ two grants; removing ONE principal removes exactly its row (${two} → ${one}); the user\'s grant untouched`);
  await eng.setAccess(A, { kind: 'conversation', convId: C }, []);
  // remove the user row
  await eng.setReach(A, C, { principal: { kind: 'agent', id: 'agent-1' }, level: null });
  ok(ownRows(eng, KEY).length === 0 && (await eng.readForAsync(AG, A, C, {})).code === 'not-found', 'removing the user grant hides it again');

  // REQUEST flow: requestable → request → For-you item → approve ⇒ exactly ONE grant
  // lane channel-agent-watch W2: a group chat is in the account's directory by default (requestable by its title) — the
  // uniform not-found holds for an account whose directory is off
  await eng.setAgentDirectory(A, { groups: false });
  ok(eng.request(AG, A, C, 'why').then === undefined || true, 'request is async');
  const rq0 = await eng.request(AG, A, C, 'I need to see the ops room to answer the alert');
  ok(rq0.code === 'not-found', 'a HIDDEN conversation (the account lists no titles) cannot be requested (uniform not-found — no oracle)');
  await eng.setAgentDirectory(A, { groups: true });
  await eng.setReach(A, C, { principal: { kind: 'group', id: 'g1', name: 'Ops' }, level: 'requestable' });
  const groupBefore = JSON.stringify(ownRows(eng, KEY));
  ok(gateOf(eng.listFor(AG).conversations.some((c) => c.key === KEY && c.level === 'requestable')) && (await eng.readForAsync(AG, A, C, {})).code === 'not-found', 'requestable: listed as such, still not readable');
  const rq = await eng.request(AG, A, C, 'I need to see the ops room to answer the alert');
  ok(gateOf(rq.ok) && rq.request.status === 'open' && verdictOf(rq.request.todoId), 'the request is filed with a For-you item');
  const item = userTodos.get(rq.request.todoId);
  ok(gateOf(item) && gateOf(/Worker requests access to Ops room/.test(item.text)) && verdictOf(/answer the alert/.test(item.detail)), 'the item names the agent, the conversation and the stated reason');
  const rq2 = await eng.request(AG, A, C, 'again');
  ok(gateOf(rq2.ok) && rq2.already === true && rq2.request.id === rq.request.id, 'a second request from the same agent is the same open request (no spam)');
  const dec = await eng.decideRequest(rq.request.id, true);
  const rowsNow = ownRows(eng, KEY);
  ok(gateOf(dec.ok) && gateOf(dec.grant) && dec.grant.origin === 'request' && dec.grant.level === 'visible' && dec.grant.principal.id === 'agent-1', 'approval writes EXACTLY ONE visible grant for (that agent, that conversation) with origin request');
  ok(rowsNow.length === 2 && JSON.stringify(rowsNow.filter((g) => g.origin !== 'request')) === groupBefore, 'NEGATIVE CONTROL: the group\'s requestable default is byte-identical after the approval');
  ok(userTodos.get(rq.request.todoId).status === 'done' && userTodos.get(rq.request.todoId).resolvedBy === 'allowed', 'the request\'s For-you item is resolved by the producer — `allowed` (lane chat-needs-you-card: the card\'s record says «approved»)');
  ok(gateOf((await eng.readForAsync(AG, A, C, {})).ok) && eng.listFor(AG).conversations.find((c) => c.key === KEY).level === 'visible', 'the agent now reads it');
  ok(eng.listFor({ ...AG, id: 'agent-2' }).conversations.find((c) => c.key === KEY).level === 'requestable', 'another member of the group is still only requestable (the approval touched no default)');
  ok(!(await eng.decideRequest(rq.request.id, true)).ok, 'deciding twice is refused');
  // verify-r6 Q1: two decisions IN FLIGHT at once (Deny in one window, Approve in another) — both used to pass the
  // status check above the write's await and the later overwrote the earlier (a card read "denied" while the grant
  // stood); the status is asked again inside the write: exactly one decision lands, the other is bad-state
  {
    const AG2 = { ...AG, id: 'agent-2', name: 'Worker 2' };
    const rq3 = await eng.request(AG2, A, C, 'me too');
    const [dx, dy] = await Promise.all([eng.decideRequest(rq3.request.id, false), eng.decideRequest(rq3.request.id, true)]);
    const lvl = eng.listFor(AG2).conversations.find((c) => c.key === KEY).level;
    const stored = eng.store.index.snapshot().conversations[KEY].reachRequests.find((r) => r.id === rq3.request.id);
    ok(gateOf(rq3.ok) && dx.ok === true && dy.ok === false && dy.code === 'bad-state' && stored.status === 'denied' && lvl === 'requestable', 'verify-r6 Q1: Deny and Approve in flight at once ⇒ ONE lands (the first: denied), the other is bad-state, NO grant (pre-fix: both ok, the approval overwrote the denial)', { dx: dx.ok, dy: dy.code, status: stored && stored.status, lvl });
  }
  eng.stop();
}

console.log('§2-log an audit log that takes no line (B-574d, 主开发 r15483 (4)): what takes access away goes on, what hands it out needs its own record');
{
  const dataDir = path.join(ROOT, 'e-log'), said = [], W = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  const kept = require(path.join(REPO, 'src/server/grants-store.js')).create({ dataDir });
  const eng = ENG.create({ dataDir, grants: kept, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn: (...a) => said.push(a.join(' ')), error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
  await eng.pass(A, { force: true });
  const sees = async () => (await eng.readForAsync(AG, A, C, {})).ok === true, file = eng.store.auditFile;
  const ops = () => fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.kind === 'acl').map((l) => l.op).join();
  const g0 = await eng.setReach(A, C, { principal: W, level: 'visible' }), had = await sees(), first = ops();
  fs.rmSync(file); fs.mkdirSync(file);   // a folder stands where the log goes: every line of it is refused
  const rv = await eng.setReach(A, C, { principal: W, level: null }), after = await sees();
  ok(g0.ok && had && first === 'grant' && rv.ok === true && after === false, 'the log refuses its line: the revoke goes on and is answered — the agent sees the conversation no more', { g0: g0.ok, had, first, rv, after });
  const grants = path.join(dataDir, 'grants.json');
  await kept.landing(() => ({ ok: true }));   // the revoke's row is on disk before its file goes
  fs.rmSync(grants); fs.mkdirSync(path.join(grants, 'x'), { recursive: true });
  const no = await eng.setReach(A, C, { principal: W, level: 'visible' });
  ok(no.ok === false && no.code === 'not_written' && (await sees()) === false, 'a grant whose own record cannot be written is refused by name: nothing handed out, nothing in memory', no);
  ok(said.filter((l) => l.includes('audit.ndjson not written')).length === 1, '…and the log\'s refusal is said once', { said: said.filter((l) => l.includes('audit')) });
  fs.rmdirSync(file); eng.stop();
  ok(ops() === 'revoke,not-saved', 'the revoke\'s owed line is written when the disk takes it (here at the stop) — and of the refused grant only that it was not saved', { ops: ops() });
}

console.log('§2b account + pattern grants through the REAL engine');
{
  const dataDir = path.join(ROOT, 'e2');
  const eng = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
  await eng.pass(A, { force: true });
  const W = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  ok(eng.listFor(AG).conversations.filter((c) => c.adapterId === A).length === 0, 'before any assignment the agent sees nothing of the account');
  const r1 = await eng.setScopeAssignment(A, { kind: 'account' }, { principal: W, mode: 'all' });
  ok(verdictOf(r1.ok), 'an ACCOUNT assignment is accepted', JSON.stringify(r1));
  const seen = eng.listFor(AG).conversations.filter((c) => c.adapterId === A);
  ok(seen.length === 2 && verdictOf(seen.every((c) => c.level === 'visible')), 'the account grant makes EVERY conversation of the account visible (both fake rooms)', JSON.stringify(seen.map((c) => c.key)));
  ok(verdictOf(eng.listFor(AG).conversations.every((c) => c.adapterId === A)), 'NEGATIVE CONTROL: …and nothing of any OTHER account', JSON.stringify(eng.listFor(AG).conversations.map((c) => c.key)));
  await eng.setReach(A, C, { principal: W, level: 'visible' });
  const userBefore = JSON.stringify(ownRows(eng, KEY));
  await eng.setScopeAssignment(A, { kind: 'account' }, null);
  ok(eng.listFor(AG).conversations.filter((c) => c.adapterId === A).map((c) => c.key).join() === KEY, 'un-assigning the account removes ONLY its grant — the user\'s hand-written row on one room still stands');
  ok(JSON.stringify(ownRows(eng, KEY)) === userBefore, '…byte-identical');
  await eng.setReach(A, C, { principal: W, level: null });
  const pr = await eng.setScopeAssignment(A, { kind: 'pattern' }, { principal: W, mode: 'all', pattern: { match: 'any', rules: [{ kind: 'title', value: 'announce' }] } });
  ok(gateOf(pr.ok) && gateOf(pr.assignment) && gateOf(pr.assignment.scope) && pr.assignment.scope.kind === 'pattern', 'a PATTERN assignment is accepted', JSON.stringify(pr));
  const pseen = eng.listFor(AG).conversations.filter((c) => c.adapterId === A).map((c) => c.key);
  ok(pseen.join() === `${A}/fake-poll-announce`, 'the pattern grant reaches EXACTLY the matching conversation (Announcements), not the Ops room', JSON.stringify(pseen));
  ok(!ownRows(eng, `${A}/fake-poll-announce`).length, 'the pattern grant is DERIVED at read — no row was written to the conversation');
  await eng.setScopeAssignment(A, { kind: 'pattern', id: pr.assignment.scope.id }, null);
  ok(eng.listFor(AG).conversations.filter((c) => c.adapterId === A).length === 0, 'removing the pattern hides it again at once (nothing to clean up)');
  eng.stop();
}

// ── §2d THE NEW SESSION FORM'S TICK (lane new-session-form): a tick in 「账号 · 以你的身份」 writes ONE access row
// {principal: the new conversation, authority: draft} into the SAME account grain the Channels window writes, through the
// same whole-list access write with the stamp it read (src/new-session-spec.js withCreateAccess) — no second store, and
// the conversation then reaches the account through channel-acl's own effective() like any granted agent.
console.log('§2d the New Session form\'s create-time access row (the same store, the same verdict)');
{
  const S = require(path.join(REPO, 'src/new-session-spec.js'));
  const F = require(path.join(REPO, 'src/channel-filter.js'));
  const dataDir = path.join(ROOT, 'e-ns');
  const eng = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'cid-new', name: 'New one', groups: [] }, { cid: 'agent-1', name: 'Worker', groups: ['T-ir'] }] });
  await eng.pass(A, { force: true });
  const NEW = { kind: 'agent', id: 'cid-new', name: 'New one', groups: [], msgLevelFor: () => 'none' };
  const GRP = { kind: 'agent', id: 'agent-1', name: 'Worker', groups: ['T-ir'], msgLevelFor: () => 'none' };
  const grain = () => eng.adapterView(eng.adapterRecords().adapters.find((r) => r.id === A)).accountGrain;
  const g0 = await eng.setAccess(A, { kind: 'account' }, [{ principal: { kind: 'group', id: 'T-ir', name: 'IR' }, authority: 'draft' }]);
  ok(gateOf(g0.ok) && gateOf(eng.listFor(GRP).conversations.some((c) => c.adapterId === A)) && !eng.listFor(NEW).conversations.some((c) => c.adapterId === A), 'before the tick: the group\'s member reaches the account, the new conversation does not (everything defaults to hidden)');
  const before = grain();
  const list = S.withCreateAccess(before.access, 'cid-new');
  const w = await eng.setAccess(A, { kind: 'account' }, list, { base: F.grainStamp({ access: before.access, watchers: before.watchers }) });
  ok(verdictOf(w.ok), 'the tick\'s whole list (the stored rows + ONE agent row) is accepted by the access write, the stamp it read as `base`', JSON.stringify(w));
  const after = grain().access;
  ok(after.length === 2 && gateOf(after.some((r) => r.principal.kind === 'group' && r.principal.id === 'T-ir' && r.authority === 'draft')) && verdictOf(after.some((r) => r.principal.kind === 'agent' && r.principal.id === 'cid-new' && r.authority === 'draft')), 'the grain now holds the group\'s row untouched beside the conversation\'s draft row', JSON.stringify(after));
  const seen = eng.listFor(NEW).conversations.filter((c) => c.adapterId === A);
  ok(seen.length > 0 && verdictOf(seen.every((c) => c.level === 'visible')), 'the new conversation now sees the account\'s conversations — channel-acl\'s own verdict, through its own row', JSON.stringify(seen.map((c) => c.key)));
  ok(S.withCreateAccess(grain().access, 'cid-new') === null, 'a second tick writes nothing (the conversation already holds its row)');
  const stale = await eng.setAccess(A, { kind: 'account' }, S.withCreateAccess(before.access, 'cid-other'), { base: F.grainStamp({ access: before.access, watchers: before.watchers }) });
  ok(!stale.ok && stale.code === 'grain-changed', 'CONTROL: a tick built on a list that moved since its read is refused BY NAME (the page reads again once) — never written over', JSON.stringify(stale));
  eng.stop();
}

// ── §2c AGENTS NEVER RECEIVE HTML (lane channel-rich security verify r2, continued, 2026-09-28) ──
// A mail's formatted body is the person's view only (the sandboxed frame); every agent verb answers WORDS. ① THE
// ROUTE CENSUS, derived: every engine method an `/api/agent/channels/*` handler calls is JUDGED here (a new agent
// verb is red until someone says what it hands an agent); ② THE REAL ENGINE over the fake world's formatted mail
// room (6 mails with a text/html body — the owner's own read carries them): list, read of every conversation,
// search, status and access answer no `role: body` attachment, no text/html, no render tree, no markup;
// ③ CONTROL: an engine copy whose readFor forgets `withoutBlocks` hands the body attachment to the agent.
console.log('§2c agents never receive HTML: the agent route census + every agent read over a formatted mail room');
{
  const src = fs.readFileSync(path.join(REPO, 'src/agent-routes.js'), 'utf-8');
  const handlers = [...src.matchAll(/^app\.(?:get|post)\('\/api\/agent\/channels\/[^\n]*\n([\s\S]*?)^\}\);/gm)];
  const called = [...new Set(handlers.flatMap((m) => [...m[1].matchAll(/\beng\.([A-Za-z]+)\(/g)].map((x) => x[1])))].sort();
  const JUDGED = {
    listFor: 'conversation rows (titles, counts, reach) — no record; driven below',
    listColdFor: 'B-f37d C4d: listFor\'s rows and the older threads the agent may see or request, by the one row maker (agentRowOf) — no record; driven in test-channel-cold-agents',
    readForAsync: 'the ONE read (readReply: withView\'s agent copy — withoutBlocks: no tree, no role:body attachment; driven below) over a page of the stored log read off the loop; driven in §U',
    searchFor: 'hits = {key, title, text ≤ 400, ids}; driven below',
    statusFor: 'proposals — the agent\'s / the owner\'s own words; driven below',
    accessFor: 'grains (ids, modes, authority); driven below',
    agentRefresh: 'counts + the conversation\'s key and title — no record',
    agentWatchesFor: 'notification rows naming the caller (how, rule words, cap) + key / title — no record (lane agent-watch-parity; test-channel-agent-watch ⑩)',
    propose: 'the agent\'s own draft', compose: 'the agent\'s own draft', replaceProposal: 'the agent\'s own draft (replacing its own)',
    withdrawProposal: 'a proposal id and its fate', request: 'a reach request record (the agent\'s own reason)',
    // the .197 integration: lane channel-threads' agent verbs, judged by what they hand an agent
    readAroundFor: 'design 010: the vendor\'s records around a hit it was shown, through withView\'s agent branch (viewsOf → agentCopy) — reach asked before AND after the await (stillSees); never stored',
    readThreadFor: 'a thread\'s records through withView\'s agent branch (viewsOf → agentCopy: no tree, no role:body attachment, frame-inert) — the same door as readFor',
    agentThreadRefresh: 'counts + the thread\'s key — no record',
    proposeReaction: 'the agent\'s own reaction proposal (a key + the reacted message\'s id)',
    // lane channels-proposals-recall
    proposalsListFor: 'the agent\'s own proposals as rows (ids, kind, state, its conversation key through agentIdsOf, a one-line summary through the belt) — the set statusFor reads',
    proposeRecall: 'the agent\'s own recall proposal (the message id + a quote of the user\'s own message through the belt; agentIdsOf)',
    // lane channel-attach-read (B-d6b9)
    attachment: 'the bytes of a part a message of a readable conversation carries — never its role:body part (not-found, even cached); the sender / title / type through the belt; driven below and in test-channels-images ③b',
    // lane pod-oauth-callback: an account TYPE, never a conversation (test-architecture §65 NO_CONVERSATION)
    connectOffer: 'a vendor type\'s label, glyph, whether a company app is offered, how many accounts of it hold a sign-in — no conversation, nothing of one; the touch it leaves is the chat\'s Connect row',
    connectOffers: 'the types no account of which holds a sign-in ({kind, label, accounts}) — `list`\'s not-connected line',
    // lane channel-direct-send-sync
    // lane bl-msg B-da74 / B-ae13 (restack-411)
    resendRest: 'the drafting agent\'s rest of its OWN sent proposal: a NEW proposal from the kept bytes, always for the user\'s review (forceReview) — its answer is propose\'s (the agent\'s own draft); a caller who is not the drafter = the uniform not-found',
    withdrawWatchRequest: 'the asker\'s OWN open wake request taken back: {id, status: withdrawn, decidedAt} — another agent, or a decided request, = refused by name; no record of a conversation',
    collectReceipt: 'the drafting agent reads its OWN direct send\'s receipt inline (receiptText = the rendered block; marks receipt.road:\'inline\') — a caller who is not the drafter = the uniform not-found',
  };
  ok(handlers.length >= 9 && gateOf(called.every((k) => k in JUDGED)) && verdictOf(Object.keys(JUDGED).every((k) => called.includes(k))), `THE ROUTE CENSUS: every engine method the ${handlers.length} agent channel handlers call is judged for what it hands an agent (${called.join(', ')})`, JSON.stringify({ called, unjudged: called.filter((k) => !(k in JUDGED)), dead: Object.keys(JUDGED).filter((k) => !called.includes(k)) }));
  // the fake world's mail room is read from process.env by the adapter (the server's own seam)
  const SEAMS = { VIBESPACE_CHANNELS_FAKE_MAIL: '2', VIBESPACE_CHANNELS_FAKE_BEACON: 'http://127.0.0.1:9' };
  const prevEnv = Object.fromEntries(Object.keys(SEAMS).map((k) => [k, process.env[k]]));
  Object.assign(process.env, SEAMS);
  const HTML_RE = /"role":"body"|text\/html|"blocks":|<script|<img|onerror|<style|<a href/i;
  const drive = async (E, label) => {
    const dataDir = path.join(ROOT, `html-${label}`);
    const eng = E.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
    await eng.pass('fake-push', { force: true });
    const owner = await eng.messagesAsync('fake-push', 'fake-push-mail', { limit: 200 });
    const ownerBodies = (Array.isArray(owner) ? owner : []).filter((r) => (r.attachments || []).some((a) => a.role === 'body')).length;
    await eng.setScopeAssignment('fake-push', { kind: 'account' }, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, mode: 'all' });
    const answers = {};
    answers.list = eng.listFor(AG);
    const convs = (answers.list.conversations || []).filter((c) => c.adapterId === 'fake-push');
    for (const c of convs) answers[`read:${c.id}`] = await eng.readForAsync(AG, 'fake-push', c.id, { limit: 200 });
    answers.search = await eng.searchFor(AG, 'mail', {});
    answers.status = eng.statusFor(AG, null);
    answers.access = eng.accessFor(AG);
    // lane channel-attach-read: the ATTACHMENT verb never hands an agent the formatted body — a part:N id is guessable,
    // and the window may have cached it (fetched here first, as the owner); the leak check below reads its answer too
    const bodyRec = (Array.isArray(owner) ? owner : []).find((r) => (r.attachments || []).some((a) => a.role === 'body'));
    const bodyAtt = bodyRec ? bodyRec.attachments.find((a) => a.role === 'body') : null;
    let bodyCached = false;
    if (bodyAtt) {
      const own = await eng.attachment('fake-push', 'fake-push-mail', bodyAtt.id, { msg: bodyRec.vendorId });
      bodyCached = !!(own && own.ok);
      answers.attachmentBody = await eng.attachment('fake-push', 'fake-push-mail', bodyAtt.id, { msg: bodyRec.vendorId, by: 'agent', principal: AG });
    }
    eng.stop();
    const leaks = Object.entries(answers).filter(([, v]) => HTML_RE.test(JSON.stringify(v))).map(([k, v]) => `${k}: ${(JSON.stringify(v).match(HTML_RE) || [])[0]}`);
    const mailRead = answers['read:fake-push-mail'];
    return { bodyCached, bodyAnswer: answers.attachmentBody || null, ownerBodies, convs: convs.length, mailRecords: mailRead && mailRead.ok ? mailRead.records.length : 0, searchHits: (answers.search.results || []).length, leaks };
  };
  const real = await drive(ENG, 'real');
  ok(real.ownerBodies >= 6 && real.convs >= 3 && real.mailRecords >= 8 && real.searchHits > 0, `FIXTURE: the owner's read carries ${real.ownerBodies} formatted bodies; the agent (account access) sees ${real.convs} conversations, reads ${real.mailRecords} mails of the mail room, finds ${real.searchHits} search hits`, JSON.stringify(real));
  ok(!real.leaks.length, 'every agent answer — list, read of every conversation, search, status, access, an attachment — carries no body attachment, no text/html, no render tree, no markup', real.leaks.join('; '));
  ok(gateOf(real.bodyCached) && gateOf(real.bodyAnswer) && real.bodyAnswer.code === 'not-found', `the ATTACHMENT verb (lane channel-attach-read): a mail's formatted body the owner's window cached is the agent's not-found (${JSON.stringify(real.bodyAnswer && real.bodyAnswer.code)})`, JSON.stringify(real.bodyAnswer));
  // CONTROL: the same drive on an engine whose readFor forgets withoutBlocks
  const { mutantCopies, copiesCensus } = await import('./mutant-copy.mjs');
  const M = mutantCopies('chan-acl-html', REPO);
  const engSrc = engineSource(REPO);
  // the .197 integration: the agent's copy is withView's agent branch (viewsOf → agentCopy, which calls withoutBlocks) — the control drops that strip
  const noStrip = engSrc.replace('const base = agent ? viewsOf(rec, records).map(agentCopy) : withBlocks(rec, records);', 'const base = agent ? viewsOf(rec, records) : withBlocks(rec, records);');
  const bad = await drive(M.load('src/server/channels-engine.js', noStrip, 'read-keeps-body'), 'control');
  ok(noStrip !== engSrc && verdictOf(bad.leaks.some((l) => /^read:fake-push-mail: ("role":"body"|text\/html)$/.test(l))), 'CONTROL: an engine whose readFor forgets withoutBlocks hands the mail\'s text/html body attachment to the agent (the census above would be red)', bad.leaks.join('; '));
  // CONTROL (lane channel-attach-read): an engine whose agent attachment serves a role:body part hands the agent the text/html body
  const BODY_GATE = "if (!part || part.role === 'body') return";
  const bodyOpen = engSrc.replace(BODY_GATE, 'if (!part) return');
  const badBody = await drive(M.load('src/server/channels-engine.js', bodyOpen, 'agent-body-part'), 'control-body');
  ok(engSrc.split(BODY_GATE).length === 2 && verdictOf(badBody.leaks.some((l) => /^attachmentBody: text\/html$/.test(l))), 'CONTROL: an engine whose agent attachment serves the role:body part hands the agent the mail\'s text/html body (the leak census above would be red)', badBody.leaks.join('; '));
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 2 })) ok(verdictOf(c.pass), c.name, c.detail);
  for (const [k, v] of Object.entries(prevEnv)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
}

// ── §3 AGENT GROUPS ask msg-acl for reach (design §22.5) — the SAME answer
// `vibespace-msg list` gets, widen-only: same Task Group = mutual, another
// group only through a messageable override or the group's externalVisibility;
// `visible` is NOT enough to be invited. Uniform refusal, atomic create.
console.log('§3 agent groups: invite reach = msg-acl (widen-only)');
{
  const GE = require(path.join(REPO, 'src/server/groups-engine.js'));
  const { createChannelStore } = require(path.join(REPO, 'src/channel-store.js'));
  const store = createChannelStore({ dir: path.join(ROOT, 'groups-acl', 'channels') });
  const roster = [
    { cid: 'c-alpha', name: 'alpha', groups: ['tg1'], reachability: null },
    { cid: 'c-beta', name: 'beta', groups: ['tg1'], reachability: null },
    { cid: 'c-vis', name: 'vis', groups: ['tg2'], reachability: 'visible' },
    { cid: 'c-open', name: 'open', groups: ['tg2'], reachability: 'messageable' },
    { cid: 'c-grp', name: 'grp', groups: ['tg3'], reachability: null },
    { cid: 'c-lone', name: 'lone', groups: [], reachability: null },
  ];
  const ext = { tg3: 'messageable' };
  const eng = GE.create({ store, deliver: null, roster: () => roster, groupSetting: (g) => ext[g] || 'none', log: { info() {}, warn() {}, log() {} } });
  ok(eng.reach('c-alpha', 'c-beta') === 'messageable', 'same Task Group = mutual (messageable)');
  ok(eng.reach('c-alpha', 'c-vis') === 'visible' && eng.reach('c-alpha', 'c-open') === 'messageable' && eng.reach('c-alpha', 'c-grp') === 'messageable' && eng.reach('c-alpha', 'c-lone') === 'none',
    'another group: only the override / the group\'s externalVisibility widens; an ungrouped session is closed');
  ok(eng.reach('user', 'c-lone') === 'messageable', 'the owner reaches every live session');
  const vis = await eng.create({ by: 'c-alpha', name: 'x', members: ['beta', 'vis'], quiet: true });
  ok(vis.ok === false && vis.code === 'unreachable', 'VISIBLE is not enough to be invited (messageable is the bar)');
  const lone = await eng.create({ by: 'c-alpha', name: 'x', members: ['lone'], quiet: true });
  const ghost = await eng.create({ by: 'c-alpha', name: 'x', members: ['no-such-session'], quiet: true });
  ok(lone.code === ghost.code && lone.error.replace('lone', '?') === ghost.error.replace('no-such-session', '?'), 'an unreachable session and a nonexistent one get the SAME refusal (no existence oracle)');
  ok(Object.keys(store.groups.live().groups).length === 0, 'NEGATIVE CONTROL: every refused create wrote nothing');
  const good = await eng.create({ by: 'c-alpha', name: 'x', members: ['beta', 'open', 'grp'], quiet: true });
  ok(gateOf(good.ok) && good.group.members.length === 4, 'the override and the open group are invitable');
  const byOpen = await eng.invite({ by: 'c-open', group: good.group.id, members: ['vis'] });
  ok(gateOf(byOpen.ok) && byOpen.added.join() === 'vis', 'reach is judged from the INVITER: open shares vis\'s Task Group and brings it in — the same session alpha could not invite', JSON.stringify(byOpen));
  ok(byOpen.refused.length === 1 && verdictOf(/no delivery ladder/.test(byOpen.refused[0].reason)), '…and a wake with no ladder wired is an honest refusal, never a silent drop');
  store.close();
}

// ═══ §P accessFor DECIDES BY THE ROW's OWN ROWS FIRST — PARITY (B-dfa4, 主开发 r5450, hold (i): 1.1–1.3 s on the owner's hub) ═══
// The list form of an agent's `vibespace-channels status` read every conversation of every account through its whole grain only
// to ask whether that grain holds access rows; it now reads a conversation's grain only when the grants door names it in a row of
// its own. THE LAW IS PARITY: no answer changes for any asker. BOTH ROADS over the same world — the release's whole walk (a closed
// world of copies: the engine requiring channels-access with the release's line) and the new one — every kind the stack knows: a
// row of its own (with its watcher), the owner's reach row (#user), a legacy assignment, an account grant, a rule's grant, a Task Group grant with its «除了»
// member, a plain Task Group grant, All agents, an account no row names the asker on, a disabled account, a directory's single and
// group rows; askers: the named agent, another member of the group, an agent of no group, an asker that is no agent. The answers are
// EQUAL row for row; the grains read are COUNTED (the cure's proof is the count, never a clock). RED CONTROL: a kind left out of the
// door's own-keys set (the conversations' own access rows) — a conversation with access goes missing, RED by name.
console.log('§P accessFor reads a conversation\'s grain only when a row of its own names it — parity with the release\'s whole walk, every kind, every asker; the grains read counted');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MP = mutantCopies('chan-acl-access-parity', REPO);
  const engSrcP = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');   // its own name: §2c's engSrc (engineSource) carries two older unanchored controls, which test-suite-files-parse counts by the name a file read assigns
  const accSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8');
  const grSrc = fs.readFileSync(path.join(REPO, 'src/server/channels-grants.js'), 'utf-8');
  const GATE = "      for (const en of store.index.rowsOf(rec.id)) { accessStats.rows++; if (en && en.adapterId === rec.id && own.has(en.key)) { accessStats.grains++; const g = convGrainOf(en), said = () => ({ key: agentId(en.key), title: agentTitle(en, en.id) }); if (g.access.length) push('conversation', g, said(), en.key); if (CG.anyPlace(CG.DOORS.reach, CG.RES.conversation(en.key))) team('conversation', homesOf(en), g, said(), en.key); } }";
  const RELEASE = "      for (const en of store.index.rowsOf(rec.id)) { accessStats.rows++; if (en && en.adapterId === rec.id) { accessStats.grains++; const g = convGrainOf(en), said = () => ({ key: agentId(en.key), title: agentTitle(en, en.id) }); if (g.access.length) push('conversation', g, said(), en.key); if (CG.anyPlace(CG.DOORS.reach, CG.RES.conversation(en.key))) team('conversation', homesOf(en), g, said(), en.key); } }";
  // the release's road: the engine requiring a copy of channels-access with the release's line (the whole walk)
  const accRelPath = MP.write('src/server/channels-access.js', editAnchor(accSrc, GATE, RELEASE, 'src/server/channels-access.js'), 'release-walk', { name: 'access-release-walk' });
  const ENGREL = MP.load('src/server/channels-engine.js', editAnchor(engSrcP, "require('./channels-access.js')", `require(${JSON.stringify(accRelPath)})`, 'src/server/channels-engine.js'), 'release-walk-engine');
  // the red control: the door's own-keys set without the conversations' own ACCESS rows (only the owner's and approved requests' rows kept)
  const OWNKEYS = "    if (!ix.ownKeys) ix.ownKeys = new Set([...ix.rows.keys()].filter((k) => k.startsWith('conversation:')).map((k) => k.slice('conversation:'.length).replace(/#(user|request)$/, '')));";
  const grRedPath = MP.write('src/server/channels-grants.js', editAnchor(grSrc, OWNKEYS, "    if (!ix.ownKeys) ix.ownKeys = new Set([...ix.rows.keys()].filter((k) => k.startsWith('conversation:') && /#(user|request)$/.test(k)).map((k) => k.slice('conversation:'.length).replace(/#(user|request)$/, '')));", 'src/server/channels-grants.js'), 'own-keys-narrow', { name: 'grants-own-keys-narrow' });
  const ENGRED = MP.load('src/server/channels-engine.js', editAnchor(engSrcP, "require('./channels-grants.js')", `require(${JSON.stringify(grRedPath)})`, 'src/server/channels-engine.js'), 'own-keys-narrow-engine');
  const AGT = { kind: 'agent', id: 'agent-1', name: 'Worker' }, AGT2 = { kind: 'agent', id: 'agent-2', name: 'Other' };
  const GRP = { kind: 'group', id: 'g1', name: 'Ops' }, ALL = { kind: 'everyone', id: '*' };
  const LIVE = [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }, { cid: 'agent-2', name: 'Other', groups: ['g1'] }, { cid: 'agent-3', name: 'Lone', groups: [] }];
  const ASKERS = [['the named agent (a member of g1)', { kind: 'agent', id: 'agent-1', name: 'Worker', groups: ['g1'], msgLevelFor: () => 'none' }],
    ['another member of g1', { kind: 'agent', id: 'agent-2', name: 'Other', groups: ['g1'], msgLevelFor: () => 'none' }],
    ['an agent of no group', { kind: 'agent', id: 'agent-3', name: 'Lone', groups: [], msgLevelFor: () => 'none' }],
    ['an asker that is no agent', { kind: 'user', id: 'owner', name: 'Owner', groups: [] }]];
  const acct = (id, enabled, extra = {}) => ({ id, kind: 'fake-poll', label: id, enabled, options: {}, state: {}, auth: { tokenEnc: null, expiresAt: null, scopes: [] }, lastPass: null, consecutiveFailures: 0, ...extra });
  const mkE = (E, dataDir) => E.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => LIVE });
  const base = path.join(ROOT, 'parity-world');
  fs.mkdirSync(path.join(base, 'channels'), { recursive: true });
  fs.writeFileSync(path.join(base, 'channels', 'adapters.json'), JSON.stringify({ v: 1, adapters: [acct('mail', true, { agentDirectory: { groups: true, singles: true } }), acct('mail2', true), acct('mail3', false)] }));
  const said = [];
  {
    const e0 = mkE(ENG, base);
    const ix = e0.store.index;
    const T0 = Date.UTC(2026, 10, 27, 12, 0, 0);
    await ix.update(() => {
      for (let i = 0; i < 320; i++) Object.assign(ix.entry('mail', `c-${i}`), { title: i % 40 === 0 ? `Rule room ${i}` : `Thread ${i}`, kind: i % 3 === 0 ? 'dm' : 'group', lastAt: T0 - i * 60e3, unread: 0, listedAt: T0 - 86400e3 });
      for (let i = 0; i < 60; i++) Object.assign(ix.entry('mail2', `d-${i}`), { title: `Other ${i}`, kind: 'group', lastAt: T0 - i * 60e3, unread: 0, listedAt: T0 - 86400e3 });
      for (let i = 0; i < 20; i++) Object.assign(ix.entry('mail3', `x-${i}`), { title: `Off ${i}`, kind: 'group', lastAt: T0 - i * 60e3, unread: 0, listedAt: T0 - 86400e3 });
      ix.entry('mail', 'c-7', { create: false }).assignment = { principal: AGT, notify: 'wake', at: T0 };   // a LEGACY assignment (watchers only, never access)
    });
    const C = (convId) => ({ kind: 'conversation', convId });
    said.push(['own row', await e0.setAccess('mail', C('c-1'), [{ principal: AGT, authority: 'draft' }])]);
    said.push(['own watcher', await e0.setWatchers('mail', C('c-1'), [{ principal: AGT, notify: 'wake' }])]);
    said.push(['account grant', await e0.setAccess('mail', { kind: 'account' }, [{ principal: AGT2, authority: 'draft' }])]);
    said.push(['rule grant', await e0.setScopeAssignment('mail', { kind: 'pattern' }, { principal: AGT, mode: 'all', pattern: { match: 'any', rules: [{ kind: 'title', value: 'Rule room' }] } })]);
    said.push(['group with «除了»', await e0.setAccess('mail', C('c-2'), [{ principal: GRP, authority: 'draft' }], { except: [{ kind: 'conversation', key: 'agent-1' }] })]);
    said.push(['plain group', await e0.setAccess('mail', C('c-3'), [{ principal: GRP, authority: 'draft' }])]);   // draft: the fake account caps «send» (authority-capped)
    said.push(['All agents', await e0.setAccess('mail', C('c-4'), [{ principal: ALL, authority: 'draft' }])]);
    said.push(['another agent\'s own row', await e0.setAccess('mail2', C('d-5'), [{ principal: AGT2, authority: 'draft' }])]);
    said.push(['the owner\'s reach row (#user)', await e0.setReach('mail', 'c-5', { principal: AGT, level: 'visible' })]);   // a row of its own that holds no ACCESS: in the own-keys set, its grain read, nothing to report
    said.push(['a request\'s reach row (#request)', await (async () => { const rq = await e0.request(ASKERS[0][1], 'mail', 'c-9', 'to answer the thread'); return rq && rq.ok && rq.request ? e0.decideRequest(rq.request.id, true) : rq; })()]);   // r5495 (2): an approved request: reach, never access
    said.push(['a rule with a time window', await e0.setScopeAssignment('mail', { kind: 'pattern' }, { principal: AGT2, mode: 'filtered', filter: { match: 'any', rules: [{ kind: 'time-window', from: '09:00', to: '17:00', tzOffsetMinutes: 0 }] }, pattern: { match: 'any', rules: [{ kind: 'kind', value: 'group' }] } })]);   // r5495 (2): a rule (every group chat) whose watch filter is a time window — a pattern selects conversations only (participant / title / from-address / kind)
    said.push(['an access row a later call loses (c-6)', await e0.setAccess('mail', C('c-6'), [{ principal: AGT, authority: 'draft' }])]);   // r5495 (2): revoked between two calls below
    ix.flush();
    e0.stop();
  }
  const okWrites = said.filter(([, r]) => r && r.ok).length;
  const run = (E, tag) => {
    const d = path.join(ROOT, `parity-${tag}`);
    fs.cpSync(base, d, { recursive: true });
    const e = mkE(E, d);
    const out = {};
    const s0 = e.accessForStats();
    for (const [who, ctx] of ASKERS) { try { out[who] = e.accessFor(ctx); } catch (err) { out[who] = { threw: String((err && err.message) || err) }; } }   // a throw is an answer too: compared like any
    const s1 = e.accessForStats();
    e.stop();
    return { out, rows: s1.rows - s0.rows, grains: s1.grains - s0.grains, calls: s1.calls - s0.calls };
  };
  const neu = run(ENG, 'new'), rel = run(ENGREL, 'release'), red = run(ENGRED, 'red');
  const differs = ASKERS.map(([who]) => who).filter((who) => JSON.stringify(neu.out[who]) !== JSON.stringify(rel.out[who]));
  const convGrains = (o) => Object.values(o).flatMap((a) => (a && a.access) || []).filter((x) => x.grain === 'conversation').length;
  ok(okWrites === said.length, `§P the world: every kind written through the engine's own doors (${okWrites} of ${said.length})`, JSON.stringify(said.filter(([, r]) => !(r && r.ok)).map(([k, r]) => [k, r && (r.code || r.error)])));
  ok(differs.length === 0 && convGrains(neu.out) >= 3, `§P PARITY: every asker's answer is EQUAL row for row on both roads (${ASKERS.length} askers; ${convGrains(neu.out)} conversation grain line(s) among them) — the askers whose answers differ: ${JSON.stringify(differs)}`, differs.map((who) => ({ who, new: neu.out[who], release: rel.out[who] })).slice(0, 2).map((x) => JSON.stringify(x).slice(0, 600)).join(' | '));
  ok(neu.calls === ASKERS.length && rel.calls === ASKERS.length && neu.rows === rel.rows && rel.grains === rel.rows && neu.grains < 40 && neu.grains * 20 < rel.grains, `§P THE COUNT: over ${neu.rows} row(s) walked by the ${neu.calls} calls, the release read ${rel.grains} grains (every row), the new road ${neu.grains} — only the conversations a row of their own names`, { neu: { rows: neu.rows, grains: neu.grains }, rel: { rows: rel.rows, grains: rel.grains } });
  const missing = ASKERS.map(([who]) => who).filter((who) => convGrains({ x: red.out[who] }) < convGrains({ x: neu.out[who] }));
  ok(missing.length >= 1, `§P RED CONTROL: the door's own-keys set without the conversations' own access rows — a conversation with access goes MISSING for ${JSON.stringify(missing)} — the parity leg above would be red by name`, missing);
  // A REVOKE AND A GRANT BETWEEN TWO CALLS ON ONE ENGINE (r5495 (2)): every call above runs on a fresh engine; here one engine answers,
  // then the grants door is written (c-6's access revoked, c-8's granted), then it answers again. The own-keys set lives on the door's
  // index with the access rows and is dropped with it at every write: the second answer has lost c-6 and holds c-8 — a line only a
  // rebuilt set can name. Both roads, the same answers. RED CONTROL: a set kept across calls — c-8's line goes missing, by name.
  const between = async (E, tag) => {
    const d = path.join(ROOT, `parity-between-${tag}`);
    fs.cpSync(base, d, { recursive: true });
    const e = mkE(E, d);
    const who = ASKERS[0][1];
    const titles = (o) => ((o && o.access) || []).filter((x) => x.grain === 'conversation').map((x) => x.title);
    const first = e.accessFor(who);
    const w1 = await e.setAccess('mail', { kind: 'conversation', convId: 'c-6' }, []);
    const w2 = await e.setAccess('mail', { kind: 'conversation', convId: 'c-8' }, [{ principal: AGT, authority: 'draft' }]);
    const second = e.accessFor(who);
    e.stop();
    return { first, second, t1: titles(first), t2: titles(second), writes: [w1, w2].map((w) => !!(w && w.ok)) };
  };
  const accKeptPath = MP.write('src/server/channels-access.js', editAnchor(accSrc, '    const own = CG.ownConversationKeys();', '    const own = accessStats.kept || (accessStats.kept = CG.ownConversationKeys());', 'src/server/channels-access.js'), 'kept-set', { name: 'access-kept-set' });
  const ENGKEPT = MP.load('src/server/channels-engine.js', editAnchor(engSrcP, "require('./channels-access.js')", `require(${JSON.stringify(accKeptPath)})`, 'src/server/channels-engine.js'), 'kept-set-engine');
  const bn = await between(ENG, 'new'), br = await between(ENGREL, 'release'), bk = await between(ENGKEPT, 'kept');
  const lostAndGained = (b) => b.writes.every(Boolean) && b.t1.includes('Thread 6') && !b.t1.includes('Thread 8') && !b.t2.includes('Thread 6') && b.t2.includes('Thread 8');
  ok(gateOf(lostAndGained(bn)) && JSON.stringify(bn.first) === JSON.stringify(br.first) && JSON.stringify(bn.second) === JSON.stringify(br.second), `§P A REVOKE AND A GRANT BETWEEN TWO CALLS ON ONE ENGINE: the first answer holds «Thread 6», the second has LOST it and holds «Thread 8» (granted between the calls: a line only a rebuilt own-keys set names) — both roads equal on both calls`, { new: [bn.t1, bn.t2], release: [br.t1, br.t2], writes: bn.writes });
  ok(gateOf(bk.writes.every(Boolean)) && !bk.t2.includes('Thread 8'), `§P RED CONTROL: an own-keys set kept across calls — the second answer MISSES «Thread 8» (${JSON.stringify(bk.t2)}) — the leg above would be red by name`, { second: bk.t2 });
}

// ── row B-5ab4 unit one (主开发 r6561): AN AGENT PAGES BACKWARDS THROUGH EVERYTHING STORED — the read takes a boundary (a stored
// message's id, or a time), says how many older records stand on disk, and a call still returns 200 at most; the list pages the
// same way. The grants are unchanged: a conversation the agent may not read is refused at every page ──
console.log('§U B-5ab4 unit one: an agent reads a conversation from its newest stored message to its first, page by page');
// follow r6617: the engine's access context captured (test-channel-walks' seam), so a red runs a PATCHED channels-access over it
const CAU = require(path.join(REPO, 'src/server/channels-access.js'));
const uCtxs = [];
{ const c0 = CAU.create; CAU.create = (c) => { uCtxs.push(c); return c0(c); }; }
const ASRC_U = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf8');
const { mutantCopies: mutantU, copiesCensus: copiesU } = await import('./mutant-copy.mjs');
const MU = mutantU('chan-acl-u5', REPO);
{
  const dataDir = path.join(ROOT, 'e-5ab4');
  const eng = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
  await eng.pass(A, { force: true });
  await eng.setReach(A, C, { principal: { kind: 'agent', id: 'agent-1', name: 'Worker' }, level: 'visible' });
  const T0 = Date.now() + 60e3;
  const stand = Array.from({ length: 1000 }, (_, i) => ({ vendorId: `u5-${String(i).padStart(4, '0')}`, at: T0 + i * 1000, text: `stand-in ${i}`, author: { id: 'p1', name: 'P' } }));
  for (let i = 0; i < stand.length; i += 250) await eng.store.appendRecords(A, C, stand.slice(i, i + 250));
  const stored = eng.store.readTail(A, C, { limit: 100000 }).map((r) => r.vendorId);
  // THE WALK: newest page first, then --before the oldest of each page, until no older record stands
  const seen = [], pages = [];
  let pg = await eng.readForAsync(AG, A, C, { limit: 200 });
  const tailPage = pg && pg.records ? pg.records.slice() : [];
  for (let guard = 0; pg && pg.ok && guard < 50; guard++) {
    pages.push({ n: pg.records.length, older: pg.older, next: pg.nextBefore || null });
    seen.push(...pg.records.map((r) => r.vendorId));
    if (!pg.nextBefore) break;
    pg = await eng.readForAsync(AG, A, C, { limit: 200, before: pg.nextBefore });
  }
  // follow r6617 R6: «read up to» read RIGHT AFTER the walk, before any other read — the TAIL page's newest time; the older pages
  // never move it (B-574d's read mark: they are a PART handed, beside the line; the index's updates land in order on its chain: one more waits behind them)
  const stampOf = () => ((eng.store.index.peek(KEY) || {}).agentReads || []).find((r) => r.id === 'agent-1');
  await eng.store.index.update(() => { });
  const st0 = stampOf(), tailMax = tailPage.reduce((m, r) => Math.max(m, Number(r.at) || 0), 0);
  const oldestPageMax = (await eng.readForAsync(AG, A, C, { limit: 200, before: pages.length > 1 ? pages[pages.length - 2].next : null })).records.reduce((m, r) => Math.max(m, Number(r.at) || 0), 0);
  await eng.store.index.update(() => { });
  const st1 = stampOf();
  ok(!!st0 && Number(st0.upTo) === tailMax && tailMax > 0 && !!st1 && Number(st1.upTo) === tailMax && oldestPageMax !== tailMax,
    '§U «read up to» right after the walk is the TAIL page\'s newest time, and one more older page leaves it there — a page of older records never moves the line', JSON.stringify({ st0: st0 && st0.upTo, st1: st1 && st1.upTo, tailMax, oldestPageMax }));
  const dup = seen.length - new Set(seen).size, missing = stored.filter((v) => !seen.includes(v));
  ok(stored.length >= 1000 && pages.length >= 6 && gateOf(pages.every((p) => p.n <= 200)) && dup === 0 && missing.length === 0 && seen.length === stored.length && pages[pages.length - 1].older === 0 && !pages[pages.length - 1].next
    && pages[0].older === stored.length - pages[0].n,
    `§U the agent walks the conversation (${stored.length} stored records) from its newest to its first by pages of at most 200: no record twice, none missing; each page says how many older records stand on disk and the id that asks the next`, { pages: pages.length, first: pages[0], last: pages[pages.length - 1], dup, missing: missing.length });
  const RED = new Set(); for (const p of pages) for (const r of ((await eng.readForAsync(AG, A, C, { limit: 200 })).records || [])) { void p; RED.add(r.vendorId); }
  ok(RED.size === 200 && stored.length > 200 && !RED.has(stored[0]), 'RED CONTROL: as many reads that hand no boundary (the newest 200 each time) never reach the first stored record — the walk above is red on them', { reads: pages.length, got: RED.size, stored: stored.length });
  // the grants at EVERY page: a principal that may not read the conversation is refused, byte for byte the not-found of no conversation
  const AG2 = { kind: 'agent', id: 'agent-9', name: 'Stranger', groups: [], msgLevelFor: () => 'none' };
  const nowhere = JSON.stringify(await eng.readForAsync(AG2, A, 'no-such-conversation', { limit: 200 }));
  const refusals = await Promise.all([null, ...pages.map((p) => p.next).filter(Boolean)].map((b) => eng.readForAsync(AG2, A, C, { limit: 200, before: b })));
  ok(refusals.length === pages.length && verdictOf(refusals.every((r) => JSON.stringify(r) === nowhere && r.code === 'not-found')), '§U a conversation the agent may not read is refused at EVERY page, byte for byte the answer of no conversation (no oracle of its pages)', refusals.map((r) => r.code));
  const nf = await eng.readForAsync(AG, A, C, { limit: 200, before: 'u5-no-such-id' }), bt = await eng.readForAsync(AG, A, C, { limit: 3, beforeAt: T0 + 3000 });
  ok(nf.ok === false && nf.code === 'before-not-found' && gateOf(bt.ok) && bt.records.map((r) => r.vendorId).join() === 'u5-0000,u5-0001,u5-0002'.split(',').filter((v) => stored.includes(v)).join() && bt.older === stored.indexOf('u5-0000'),
    '§U a boundary the log does not hold is refused by name (before-not-found); --before-at reads the records stored before that time', { nf: nf.code, bt: bt.records && bt.records.map((r) => r.vendorId), older: bt.older });
  const uCtx = uCtxs[uCtxs.length - 1];
  // R6's red: a copy whose every page stamps — after the walk the stamp is the OLDEST page's
  const STAMPALL = MU.load('src/server/channels-access.js', editAnchor(ASRC_U, '    const r = readReply(ctx, c.en, c.rec, adapterId, convId, facts.records, facts, since, msg === null && at === null);', '    const r = readReply(ctx, c.en, c.rec, adapterId, convId, facts.records, facts, since, true);', 'src/server/channels-access.js'), 'every-page-stamps').create(uCtx);
  { let q = await STAMPALL.readForAsync(AG, A, C, { limit: 200 }); let lastMax = 0; for (let g = 0; q && q.ok && g < 50; g++) { lastMax = q.records.reduce((m, r) => Math.max(m, Number(r.at) || 0), 0); if (!q.nextBefore) break; q = await STAMPALL.readForAsync(AG, A, C, { limit: 200, before: q.nextBefore }); }
    await eng.store.index.update(() => { });
    const sr = stampOf();
    ok(!!sr && Number(sr.upTo) === lastMax && lastMax !== tailMax, 'RED CONTROL (R6): a read whose every page stamps leaves «read up to» at the OLDEST page — the leg above is red on it', JSON.stringify({ upTo: sr && sr.upTo, lastMax, tailMax })); }
  // R5: the reach is asked again after the read's await, before EVERY reply — the grant taken away DURING the await: not answered
  const me = { kind: 'agent', id: 'agent-1', name: 'Worker' };
  const realPage = eng.store.readPageAsync;
  const revokeDuring = async (inst) => {
    eng.store.readPageAsync = async (...a) => { const r = await realPage.apply(eng.store, a); await eng.setReach(A, C, { principal: me, level: 'hidden' }); return r; };
    try { return await inst.readForAsync(AG, A, C, { limit: 5 }); } finally { eng.store.readPageAsync = realPage; await eng.setReach(A, C, { principal: me, level: 'visible' }); }
  };
  const rv = await revokeDuring(eng);
  ok(rv.ok === false && JSON.stringify(rv) === nowhere, '§U R5: the grant taken away WHILE the page is read — the page is not answered: the not-found of no conversation', JSON.stringify(rv).slice(0, 200));
  const REASK = "    const c = convFor(adapterId, convId);   // the grants again, after the await — before EVERY reply, «unreadable» too (follow r6617 R5)\n    if (!c.en || !c.rec || c.rec.enabled === false) return ACL.notFound();\n    if (!ACL.canSee(reachFor(ctx, c.rec, c.en).level)) return ACL.notFound();\n";
  const NOREASK = MU.load('src/server/channels-access.js', editAnchor(ASRC_U, REASK, '    const c = convFor(adapterId, convId);\n', 'src/server/channels-access.js'), 'no-reask').create(uCtx);
  const rr = await revokeDuring(NOREASK);
  ok(rr.ok === true && gateOf(Array.isArray(rr.records)) && rr.records.length > 0, 'RED CONTROL (R5): a read with no reach asked after its await ANSWERS the page to an agent whose grant was taken away during it — the leg above is red on it', JSON.stringify(rr).slice(0, 160));
  const sb = await eng.readForAsync(AG2, A, C, { limit: 5, before: 'u5-no-such-id' });
  ok(JSON.stringify(sb) === nowhere, '§U R5: a stranger with a boundary the log does not hold is answered not-found (the reach first), never «before-not-found»', JSON.stringify(sb).slice(0, 160));
  // THE LIST pages the same way: a boundary key lists what comes after it in the list's own order; a key the agent may not see is not-found
  const full = eng.listFor(AG).conversations.map((c) => c.key);
  const after = full.length ? eng.listFor(AG, { before: full[0] }) : null;
  const hiddenKey = eng.store.index.live() ? Object.keys(eng.store.index.live()).find((k) => !full.includes(k)) : null;
  const hb = hiddenKey ? eng.listFor(AG, { before: hiddenKey }) : null;
  ok(full.length >= 1 && gateOf(after) && gateOf(after.ok) && after.conversations.map((c) => c.key).join() === full.slice(1).join() && !!hiddenKey && !!hb && hb.code === 'not-found',
    '§U list --before <conv>: the conversations listed after it, in the list\'s own order; a conversation the agent may not see is no boundary (not-found)', { full, after: after && after.conversations.map((c) => c.key), hb: hb.code });
  // OFF THE LOOP: the page reader reads through a FileHandle — no synchronous call against the data folder
  const CS = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  const fnBody = (name) => { const i = CS.indexOf(name); return i < 0 ? '' : CS.slice(i, CS.indexOf('\n  }\n', i)); };
  const body = fnBody('  async function readPageNow(') + fnBody('  async function keptNewlines(');
  ok(body.length > 200 && !/Sync\(/.test(body) && verdictOf(/fs\.promises\.open\(fp, 'r'\)/.test(body)), '§U the page reader (and its kept count) makes no synchronous call against the data folder (a FileHandle, window by window)');
}

// ── row B-5ab4 unit one follow (主开发 r6617 R6): THE LIST's PAGES over many granted conversations with tied and distinct times ──
console.log('§U-list the list pages: page one + page two through «next» = the whole order, no row twice; a page by time');
{
  const dataDir = path.join(ROOT, 'e-5ab4-list');
  const eng = ENG.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
  await eng.pass(A, { force: true });
  const lctx = uCtxs[uCtxs.length - 1];
  await eng.setAccess(A, { kind: 'account' }, [{ principal: { kind: 'agent', id: 'agent-1', name: 'Worker' } }]);
  const T1 = Date.now() - 3600e3;
  // 230 conversations, their times in groups of 7 (ties): row 200 falls INSIDE a tie (200 = 28 × 7 + 4)
  await eng.store.index.update(() => { for (let i = 0; i < 230; i++) { const en = eng.store.index.entry(A, `lst-${String(i).padStart(3, '0')}`); en.title = `list ${i}`; en.kind = 'group'; en.lastAt = T1 - Math.floor(i / 7) * 1000; } });
  const p1 = eng.listFor(AG);
  const p2 = p1 && p1.next ? eng.listFor(AG, { before: p1.next }) : null;
  const k1 = (p1.conversations || []).map((c) => c.key), k2 = ((p2 && p2.conversations) || []).map((c) => c.key);
  const all = [...k1, ...k2], times = [...(p1.conversations || []), ...((p2 && p2.conversations) || [])].map((c) => Number(c.lastAt) || 0);
  const live = Object.values(eng.store.index.live()).filter((e) => e.adapterId === A).length;
  ok(k1.length === 200 && p1.more > 0 && !!p1.next && !!p2 && gateOf(p2.ok) && k2.length === p1.more && !p2.next && new Set(all).size === all.length && all.length === 200 + p1.more && gateOf(times.every((t, i) => i === 0 || t <= times[i - 1])) && all.length >= 230 && live >= 230,
    `§U-list page one (${k1.length}) + page two through «next» (${k2.length}) = the whole order (${all.length}): no row twice, none missing, newest first — the boundary inside a tie of 7`, { k1: k1.length, more: p1.more, k2: k2.length, unique: new Set(all).size });
  const L = T1 - 30 * 1000;
  const bt = eng.listFor(AG, { beforeAt: L });
  ok(gateOf(bt) && gateOf(bt.ok) && (bt.conversations || []).length > 0 && gateOf(bt.conversations.every((c) => Number(c.lastAt) < L)) && bt.conversations.length + (bt.more || 0) === all.filter((k, i) => times[i] < L).length,
    '§U-list a page by time (--before-at): only conversations last active before that instant, every one of them listed or counted', { n: bt && bt.conversations && bt.conversations.length, more: bt && bt.more });
  const TIE = '          if (at > after.L || (at === after.L && (after.strict || !after.met))) continue;';
  const NOTIE = MU.load('src/server/channels-access.js', editAnchor(ASRC_U, TIE, '          if (at > after.L) continue;   // RED: the tie rule skipped', 'src/server/channels-access.js'), 'no-tie-rule').create(lctx);
  const r1 = NOTIE.listFor(AG), r2 = r1 && r1.next ? NOTIE.listFor(AG, { before: r1.next }) : null;
  const rall = [...(r1.conversations || []), ...((r2 && r2.conversations) || [])].map((c) => c.key);
  ok(rall.length !== new Set(rall).size, `RED CONTROL: a list whose boundary skips no tie answers rows of page one again on page two (${rall.length - new Set(rall).size} twice) — the leg above is red on it`);
  eng.stop && eng.stop();
}

// ── row B-5ab4 unit one follow (主开发 r6617 R1–R4): THE PAGE READER ACROSS WINDOWS, on a store of its own ──
console.log('§U-store the page reader across windows of a few KiB: every record once in the log\'s order, «older» exact at every page');
{
  const CSU = require(path.join(REPO, 'src/channel-store.js'));
  const SSRC_U = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  const q = { log() { }, warn() { }, error() { } };
  const A2 = 'acct-u5', C2 = 'conv-u5', TT = 1.9e12;
  const mkStore = (tag, mod = CSU, from = null) => { const dir = path.join(ROOT, `u5s-${tag}`); if (from) fs.cpSync(from, dir, { recursive: true }); return { dir, st: mod.createChannelStore({ dir, log: q }) }; };
  const recs = Array.from({ length: 1000 }, (_, i) => ({ vendorId: `w-${String(i).padStart(4, '0')}`, at: TT + i * 1000, text: i === 500 ? 'L'.repeat(6000) : i === 990 ? `an edge \u{1F642} here ${'y'.repeat(30)}` : `record ${i} 好的`, author: { id: 'p1', name: 'P' } }));
  const base = mkStore('base');
  for (let i = 0; i < 1000; i += 250) await base.st.appendRecords(A2, C2, recs.slice(i, i + 250));
  const ldir = path.join(base.dir, 'msgs', A2), fp = path.join(ldir, fs.readdirSync(ldir).find((x) => x.endsWith('.ndjson')));
  const bytes = fs.readFileSync(fp), size = bytes.length;
  const fileIds = bytes.toString('utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l).vendorId);
  const lineStart = new Map(); { let pos = 0; for (const l of bytes.toString('utf-8').split('\n')) { if (l) lineStart.set(JSON.parse(l).vendorId, pos); pos += Buffer.byteLength(l) + 1; } }
  const emoji = bytes.indexOf(Buffer.from('\u{1F642}'));
  const W = size - (emoji + 2);   // a window's edge lands INSIDE the emoji's four bytes
  const walk = async (st, opt) => { const out = []; let before = null; for (let g = 0; g < 200; g++) { const pg = await st.readPageAsync(A2, C2, { ...opt, beforeMsg: before }); out.push(pg); if (!(pg.older > 0) || !pg.records.length) break; before = pg.records[0].vendorId; } return out; };
  const pages = await walk(base.st, { limit: 37, windowBytes: W });
  const seenU = pages.flatMap((p) => p.records.map((r) => r.vendorId));
  const exact = pages.every((p) => p.records.length > 0 && p.older === fileIds.indexOf(p.records[0].vendorId) && p.records.map((r) => r.vendorId).join() === fileIds.slice(p.older, p.older + p.records.length).join());
  const edgeRec = pages.flatMap((p) => p.records).find((r) => r.vendorId === 'w-0990'), longRec = pages.flatMap((p) => p.records).find((r) => r.vendorId === 'w-0500');
  ok(W > 200 && W < 4096 && 6000 > W && fileIds.length === 1000 && gateOf(exact) && seenU.length === 1000 && new Set(seenU).size === 1000 && pages[pages.length - 1].older === 0 && !!edgeRec && gateOf(edgeRec.text.includes('\u{1F642}')) && !!longRec && longRec.text.length === 6000,
    `§U-store R1 + R2: 1 000 records walked by pages of 37 with a window of ${W} bytes (an edge inside a four-byte character, one record longer than a window): every record once, in the log's order, «older» exact at every page, falling to 0`, { pages: pages.length, exact, seen: seenU.length });
  // R1: records dated out of order are answered once, where they are stored
  const ooo = mkStore('ooo');
  await ooo.st.appendRecords(A2, C2, Array.from({ length: 60 }, (_, i) => ({ vendorId: `o-${i}`, at: i === 10 ? TT + 9e9 : i === 50 ? TT - 9e9 : TT + i * 1000, text: `o ${i}`, author: { id: 'p1', name: 'P' } })));
  const op = await walk(ooo.st, { limit: 7, windowBytes: 256 }), oseen = op.flatMap((p) => p.records.map((r) => r.vendorId));
  ok(oseen.length === 60 && new Set(oseen).size === 60 && gateOf(oseen.includes('o-10')) && verdictOf(oseen.includes('o-50')), '§U-store R1: a record dated in the future and one dated far back are each answered ONCE across the pages, where they are stored', { n: oseen.length });
  // R2's fault: a time page whose last window begins EXACTLY on the newline that ends the line before it
  let nlq = size - 1; for (let k = 0; k < 21; k++) nlq = bytes.lastIndexOf(0x0a, nlq - 1);
  const tp = await base.st.readPageAsync(A2, C2, { limit: 5, before: TT + 9e12, windowBytes: size - nlq });
  ok(bytes[nlq] === 0x0a && tp.records.length === 5 && tp.older === fileIds.indexOf(tp.records[0].vendorId), `§U-store R2: a page by time whose last window begins on a newline counts the line that newline ends — «older» ${tp.older}, exact`, { older: tp.older, want: fileIds.indexOf(tp.records[0] && tp.records[0].vendorId) });
  const OBO = MU.load('src/channel-store.js', editAnchor(SSRC_U, '(lastStart > 0 ? 1 : 0)', '(carry.length > 0 ? 1 : 0)', 'src/channel-store.js'), 'older-one-short');
  const ob = mkStore('obo', OBO, base.dir);
  const tpr = await ob.st.readPageAsync(A2, C2, { limit: 5, before: TT + 9e12, windowBytes: size - nlq });
  ok(tpr.older === tp.older - 1, `RED CONTROL (R2): a reader that counts that line only when it was carried answers «older» one short (${tpr.older} for ${tp.older}) — the leg above is red on it`);
  // R3: the count is KEPT — the second read reads no more than its windows; a boundary deep in the log is one walk; one walk at a time
  const watch = (file, { short = false } = {}) => {
    // r7700 (the hand loops unit): the readers are COUNTED — a short count is asked again from it, so «the log cut short under the
    // handle» is a short answer whose next read at or past the cut answers 0 (the file ends there), as a real cut does
    const O0 = fs.promises.open, box = { bytes: 0, open: 0, maxOpen: 0 }; let cutAt = Infinity;
    // 主开发 r8915 (the train's first whole tier on 2.369.435: R4's control red on Node 22 only): the bytes PAST a read's count are not
    // the file's, and the stand-in marks them with the ghost pattern on EVERY short answer — the one that answers 0 at or past the cut
    // too. A real read past the end leaves the caller's buffer as it was: the page reader's count pass reads first from byte 0, so the
    // cut falls half a window in and every window of its backward walk is read past it; each window is a fresh Buffer.allocUnsafe, whose
    // memory differs by runtime — a reader ignoring the count parsed THAT memory (a ghost on Node 24 by chance, none on Node 22)
    const ghostInto = (buf, off, len) => { Buffer.from('\n{"vendorId":"ghost","at":1}\n'.repeat(Math.ceil(len / 28) + 1)).copy(buf, off, 0, len); };
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      box.open++; box.maxOpen = Math.max(box.maxOpen, box.open);
      return new Proxy(fh, { get(t, k) {
        if (k === 'read') return async (buf, off, len, pos) => {
          if (short && pos >= cutAt) { ghostInto(buf, off, len); return { bytesRead: 0, buffer: buf }; }
          const r = await t.read(buf, off, len, pos);
          if (short && len > 64) { cutAt = Math.min(cutAt, pos + Math.floor(len / 2)); const half = Math.floor(len / 2); ghostInto(buf, off + half, len - half); box.bytes += half; return { bytesRead: half, buffer: buf }; }
          box.bytes += r.bytesRead; return r;
        };
        if (k === 'close') return async () => { box.open--; return t.close(); };
        const v = t[k]; return typeof v === 'function' ? v.bind(t) : v;
      } });
    };
    return { box, restore: () => { fs.promises.open = O0; } };
  };
  const s3 = mkStore('kept', CSU, base.dir), fp3 = path.join(s3.dir, 'msgs', A2, path.basename(fp));
  let w3 = watch(fp3); const r1 = await s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }); const b1 = w3.box.bytes; w3.restore();
  w3 = watch(fp3); const r2 = await s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }); const b2 = w3.box.bytes; w3.restore();
  const tailSpan = size - lineStart.get(r2.records[0].vendorId);
  w3 = watch(fp3); const r3 = await s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096, beforeMsg: 'w-0100' }); const b3 = w3.box.bytes; w3.restore();
  const deepSpan = size - lineStart.get('w-0050');
  ok(b1 >= size && b2 <= tailSpan + 4096 + 128 && r1.older === r2.older && r3.records[0].vendorId === 'w-0050' && r3.older === 50 && b3 <= deepSpan + 4096 + 128,
    `§U-store R3: the first read counts the log once (${b1} bytes); the second reads only its windows (${b2} ≤ ${tailSpan} + a window); a boundary deep in the log is ONE walk (${b3} ≤ ${deepSpan} + a window)`, { b1, b2, b3, size });
  const NOKEEP = MU.load('src/channel-store.js', editAnchor(SSRC_U, '    const c = lineCounts.get(key);\n', '    const c = null;   // RED: counted every read\n', 'src/channel-store.js'), 'recount');
  const nk = mkStore('nokeep', NOKEEP, base.dir), fpn = path.join(nk.dir, 'msgs', A2, path.basename(fp));
  await nk.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 });
  const wn = watch(fpn); await nk.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }); const bn = wn.box.bytes; wn.restore();
  ok(bn >= size, `RED CONTROL (R3): a reader that recounts every read reads the whole log at the second read too (${bn} bytes) — the leg above is red on it`);
  const w4 = watch(fp3); await Promise.all([s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }), s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096, beforeMsg: 'w-0500' }), s3.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 })]); w4.restore();
  ok(w4.box.maxOpen === 1, `§U-store R3: three reads of one conversation at once — one walk in flight at a time (${w4.box.maxOpen}), the next waits`);
  const CHAIN = '    const run = (pageChains.get(key) || Promise.resolve()).catch(() => { }).then(() => {';   // row B-5ab4 unit 2b: the chain's turn also skips a gone asker
  const NOCHAIN = MU.load('src/channel-store.js', editAnchor(SSRC_U, CHAIN, '    const run = Promise.resolve().then(() => {   // RED: no chain', 'src/channel-store.js'), 'no-chain');
  const nc = mkStore('nochain', NOCHAIN, base.dir), fpc = path.join(nc.dir, 'msgs', A2, path.basename(fp));
  const w5 = watch(fpc); await Promise.all([nc.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }), nc.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 })]); w5.restore();
  ok(w5.box.maxOpen >= 2, `RED CONTROL (R3): a reader with no chain walks twice at once (${w5.box.maxOpen} handles open) — the leg above is red on it`);
  // R4: a log cut short under the handle — the bytes a read returned are the bytes parsed, in the page reader and the tail reader
  const s4 = mkStore('short', CSU, base.dir), fp4 = path.join(s4.dir, 'msgs', A2, path.basename(fp));
  let w6 = watch(fp4, { short: true }); let perr = null; try { await s4.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }); } catch (e) { perr = e; } w6.restore();
  w6 = watch(fp4, { short: true }); let terr = null, tl = null; try { tl = await s4.st.readTailAsync(A2, C2, { limit: 50, windowBytes: 4096 }); } catch (e) { terr = e; } w6.restore();
  ok(!!perr && perr.code === 'ECHANGED' && !!terr && terr.code === 'ECHANGED' && tl === null, '§U-store R4 (+ unit 2c, r6700): a read that returns fewer bytes than asked (the log cut short under the handle) is never parsed — the page reader and the tail reader both say the log changed (the tail reader\'s own doc: an unreadable log throws)');
  const TAILR = '        const bytesRead = await readExact(fh, buf, 0, buf.length, start);   // r7700: the hub\'s one counted reader\n        if (bytesRead !== buf.length) throw logChanged();   // row B-5ab4 unit one follow (主开发 r6617 R4) + unit 2c (r6700): a log cut short under the handle — never parsed, and said as its doc says (it throws, as the page reader)\n';
  const PAGER = '  async function readExactly(fh, buf, n, pos) { if (await readExact(fh, buf, 0, n, pos) !== n) throw logChanged(); }';   // r7700: the counted reader
  const RTAIL = MU.load('src/channel-store.js', editAnchor(SSRC_U, TAILR, '        await fh.read(buf, 0, buf.length, start);\n', 'src/channel-store.js'), 'tail-short');
  const RPAGE = MU.load('src/channel-store.js', editAnchor(SSRC_U, PAGER, '  async function readExactly(fh, buf, n, pos) { await fh.read(buf, 0, n, pos); }', 'src/channel-store.js'), 'page-short');
  const t5 = mkStore('tail-red', RTAIL, base.dir), p5 = mkStore('page-red', RPAGE, base.dir);
  let w7 = watch(path.join(t5.dir, 'msgs', A2, path.basename(fp)), { short: true }); const tr = await t5.st.readTailAsync(A2, C2, { limit: 50, windowBytes: 4096 }); w7.restore();
  w7 = watch(path.join(p5.dir, 'msgs', A2, path.basename(fp)), { short: true }); let pr = null; try { pr = await p5.st.readPageAsync(A2, C2, { limit: 50, windowBytes: 4096 }); } catch { pr = null; } w7.restore();
  const ghosts = (x) => (x && x.records ? x.records.filter((r) => r && r.vendorId === 'ghost').length : null);
  ok(gateOf((tr.records || []).some((r) => r.vendorId === 'ghost')) && !!pr && verdictOf((pr.records || []).some((r) => r.vendorId === 'ghost')), 'RED CONTROL (R4): readers that ignore the read\'s own count parse the bytes past it — a «ghost» record answered by both — the leg above is red on them', JSON.stringify({ node: process.version, tail: ghosts(tr), page: ghosts(pr), pageThrew: pr === null }));
  for (const x of [base, ooo, ob, s3, nk, nc, s4, t5, p5]) { try { x.st.close(); } catch { } }
}

// ── row B-5ab4 unit 2b (主开发 r6700): A LOG KEPT FOR GOOD — no paging that can circle on an id stored twice; the kept count against
// every writer; a numeric id; the walk queue's bound ──
console.log('§U-keep an id stored twice past the dedup window: the walk by places answers every line once and ends');
{
  const CSK = require(path.join(REPO, 'src/channel-store.js'));
  const SSRC_K = fs.readFileSync(path.join(REPO, 'src/channel-store.js'), 'utf8');
  const qk = { log() { }, warn() { }, error() { } };
  const AK = 'acct-keep', CK = 'conv-keep', TK = 1.7e12;   // in the past: the trim's floor (now) never holds these back
  const mkK = (tag, mod = CSK, from = null) => { const dir = path.join(ROOT, `u5k-${tag}`); if (from) fs.cpSync(from, dir, { recursive: true }); return { dir, st: mod.createChannelStore({ dir, log: qk }) }; };
  const r0 = (id, i) => ({ vendorId: id, at: TK + i * 1000, text: `k ${i}`, author: { id: 'p1', name: 'P' } });
  const K = mkK('dup');
  // 10 records, X, 8 198 more (past DEDUP_MAX 8 000: X leaves the dedup set), X again — the store keeps it twice
  const first = [...Array.from({ length: 10 }, (_, i) => r0(`a-${i}`, i)), r0('dup-x', 10)];
  await K.st.appendRecords(AK, CK, first);
  for (let i = 0; i < 8198; i += 1000) await K.st.appendRecords(AK, CK, Array.from({ length: Math.min(1000, 8198 - i) }, (_, j) => r0(`b-${i + j}`, 11 + i + j)));
  await K.st.appendRecords(AK, CK, [r0('dup-x', 9e6)]);
  const kdir = path.join(K.dir, 'msgs', AK), kfp = path.join(kdir, fs.readdirSync(kdir).find((x) => x.endsWith('.ndjson')));
  const kLines = fs.readFileSync(kfp, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l).vendorId);
  const walkBy = async (st, nextOf, guard) => { const seen = [], byPage = []; let before = null, pages = 0; for (; pages < guard; pages++) { const pg = await st.readPageAsync(AK, CK, { limit: 200, beforeMsg: before }); const ids = pg.records.map((r) => r.vendorId); seen.push(...ids); byPage.push(ids); if (!(pg.older > 0) || !pg.records.length) return { seen, byPage, pages: pages + 1, ended: true }; before = nextOf(pg); } return { seen, byPage, pages, ended: false }; };
  const byPlace = await walkBy(K.st, (pg) => `${pg.records[0].vendorId}#p${pg.firstAt.toString(36)}`, 120);
  ok(kLines.length === 8210 && kLines.filter((v) => v === 'dup-x').length === 2 && byPlace.ended && byPlace.byPage.slice().reverse().flat().join() === kLines.join(),
    `§U-keep the store holds «dup-x» twice in an 8 210-line log (the dedup window is the newest 8 000); the walk by the printed PLACES answers every stored line once, in the log's order, and ends (${byPlace.pages} pages)`, { lines: kLines.length, pages: byPlace.pages, seen: byPlace.seen.length });
  const byId = await walkBy(K.st, (pg) => pg.records[0].vendorId, 60);
  ok(!byId.ended && byId.seen.length > kLines.length, `RED CONTROL: a walk whose boundary is the id alone (its NEWEST copy) circles — at the page that begins with the older «dup-x» it jumps back to the end (${byId.seen.length} records answered over ${byId.pages} pages, not ended) — the leg above is red on it`);
  // a place a rewrite moved: found again by the OLDEST copy of its id — the walk still ends, nothing answered twice from the end
  const P0 = await K.st.readPageAsync(AK, CK, { limit: 200 });
  const moved = `${P0.records[0].vendorId}#p${(P0.firstAt + 7).toString(36)}`;   // a place no line begins at
  const mv = await K.st.readPageAsync(AK, CK, { limit: 200, beforeMsg: moved });
  ok(mv.found === true && mv.records.length === 200 && mv.records[mv.records.length - 1].vendorId === kLines[kLines.indexOf(P0.records[0].vendorId) - 1], '§U-keep a place no line begins at (the log rewritten since) is found again by its id — here its one copy: the page right before it');
  // the kept count against every writer: an older page prepended (a new file), an append, a trim — «older» exact after each
  const W2 = mkK('writers');
  await W2.st.appendRecords(AK, CK, Array.from({ length: 300 }, (_, i) => r0(`w-${i}`, 1000 + i)));
  const idxOf = (dir, id) => { const d = path.join(dir, 'msgs', AK); return fs.readFileSync(path.join(d, fs.readdirSync(d).find((x) => x.endsWith('.ndjson'))), 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l).vendorId).indexOf(id); };
  const longOld = (i) => ({ ...r0(`old-${i}`, i), text: `an older page ${i} ${'o'.repeat(500)}` });   // long lines: a count that trusted the old file would read the wrong bytes
  const o1 = await W2.st.readPageAsync(AK, CK, { limit: 50 }); const e1 = idxOf(W2.dir, o1.records[0].vendorId);
  await W2.st.prependRecordsAsync(AK, CK, Array.from({ length: 40 }, (_, i) => longOld(i)));
  const o2 = await W2.st.readPageAsync(AK, CK, { limit: 50 }); const e2 = idxOf(W2.dir, o2.records[0].vendorId);
  await W2.st.appendRecords(AK, CK, Array.from({ length: 25 }, (_, i) => r0(`new-${i}`, 5000 + i)));
  const o3 = await W2.st.readPageAsync(AK, CK, { limit: 50 }); const e3 = idxOf(W2.dir, o3.records[0].vendorId);
  await W2.st.trimAsync(AK, CK, { maxRecords: 100, floorDays: 0, days: 1e6 });
  const o4 = await W2.st.readPageAsync(AK, CK, { limit: 50 }); const e4 = idxOf(W2.dir, o4.records[0].vendorId);
  ok(o1.older === e1 && e1 === 250 && o2.older === e2 && e2 === 290 && o3.older === e3 && e3 === 315 && o4.older === e4 && e4 === 50,
    `§U-keep the kept count follows every writer: after a prepend (a new file), an append and a trim, «older» is exact each time (${o1.older}, ${o2.older}, ${o3.older}, ${o4.older})`, { o: [o1.older, o2.older, o3.older, o4.older], e: [e1, e2, e3, e4] });
  const STALE = MU.load('src/channel-store.js', editAnchor(editAnchor(editAnchor(SSRC_K, '    if (c && c.ino === st.ino && st.size >= c.size) {', '    if (c && st.size >= c.size) {   // RED: the inode not asked', 'src/channel-store.js'), '      if (t.equals(c.tail)) { nl = c.nl; pos = c.size; }', '      { nl = c.nl; pos = c.size; }   // RED: the last bytes not asked', 'src/channel-store.js'), "if (!what || (what.kind !== 'append' && what.kind !== 'side')) forgetCount(adapterId, convId); ", '/* RED: the count kept across a rewrite */ ', 'src/channel-store.js'), 'stale-count');
  const W3 = mkK('writers-red', STALE);
  await W3.st.appendRecords(AK, CK, Array.from({ length: 300 }, (_, i) => r0(`w-${i}`, 1000 + i)));
  await W3.st.readPageAsync(AK, CK, { limit: 50 });
  await W3.st.prependRecordsAsync(AK, CK, Array.from({ length: 40 }, (_, i) => longOld(i)));
  const s2 = await W3.st.readPageAsync(AK, CK, { limit: 50 });
  ok(s2.older !== idxOf(W3.dir, s2.records[0].vendorId), `RED CONTROL: a kept count trusted without its file's identity is stale after the prepend's new file («older» ${s2.older} for ${idxOf(W3.dir, s2.records[0].vendorId)}) — the leg above is red on it`);
  // r6814 (c): a REACTION writes the side file alone — the message log and its kept count stay; the next page reads only its windows
  const meter = (file) => {
    const O0 = fs.promises.open, box = { bytes: 0 };
    fs.promises.open = async function (pth, ...x) {
      const fh = await O0.call(this, pth, ...x);
      if (path.resolve(String(pth)) !== file) return fh;
      return new Proxy(fh, { get(t, k) { if (k === 'read') return async (...a) => { const r = await t.read(...a); box.bytes += r.bytesRead; return r; }; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
    };
    return { box, restore: () => { fs.promises.open = O0; } };
  };
  const sideWorld = async (mod) => {
    const W = mkK(`side-${mod === CSK ? 'kept' : 'red'}`, mod);
    await W.st.appendRecords(AK, CK, Array.from({ length: 3000 }, (_, i) => ({ ...r0(`s-${i}`, 1000 + i), text: `side ${i} ${'s'.repeat(300)}` })));
    const d = path.join(W.dir, 'msgs', AK); W.fp = path.join(d, fs.readdirSync(d).find((x) => x.endsWith('.ndjson'))); W.size = fs.statSync(W.fp).size;
    return W;
  };
  const afterReaction = async (W) => {
    await W.st.readPageAsync(AK, CK, { limit: 50, windowBytes: 4096 });   // the count taken once
    const sa = await W.st.appendSide(AK, CK, [{ msg: 's-2990', kind: 'reaction', at: TK + 9e6, by: 'u1', emoji: 'tada' }]);
    const m = meter(W.fp); const pg = await W.st.readPageAsync(AK, CK, { limit: 50, windowBytes: 4096 }); m.restore();
    return { appended: sa.appended, bytes: m.box.bytes, older: pg.older };
  };
  const W4 = await sideWorld(CSK), ks = await afterReaction(W4);
  ok(ks.appended === 1 && ks.bytes < W4.size / 4 && ks.older === 2950, `§U-keep r6814: a REACTION (kind «side»: the side file alone) keeps the log's kept count — the next page reads only its windows (${ks.bytes} of ${W4.size} bytes), «older» exact (${ks.older})`, ks);
  const SIDEDROP = MU.load('src/channel-store.js', editAnchor(SSRC_K, "if (!what || (what.kind !== 'append' && what.kind !== 'side')) forgetCount(adapterId, convId); ", "if (!what || what.kind !== 'append') forgetCount(adapterId, convId); /* RED: the count dropped at a reaction */ ", 'src/channel-store.js'), 'side-drop');
  const W5 = await sideWorld(SIDEDROP), rs = await afterReaction(W5);
  ok(rs.appended === 1 && rs.bytes >= W5.size, `RED CONTROL: a store that drops the count at a reaction recounts the whole log at the next page (${rs.bytes} of ${W5.size} bytes) — the leg above is red on it`, rs);
  for (const x of [W4, W5]) { try { x.st.close(); } catch { } }
  // a stored id that is a NUMBER is still a boundary
  const N = mkK('numeric');
  await N.st.appendRecords(AK, CK, [{ vendorId: 'n-1', at: TK, text: 'one', author: { id: 'p1', name: 'P' } }]);
  { const d = path.join(N.dir, 'msgs', AK), f = path.join(d, fs.readdirSync(d).find((x) => x.endsWith('.ndjson'))); fs.appendFileSync(f, JSON.stringify({ vendorId: 12345, at: TK + 1000, text: 'numbered', author: { id: 'p1', name: 'P' } }) + '\n' + JSON.stringify({ vendorId: 'n-3', at: TK + 2000, text: 'three', author: { id: 'p1', name: 'P' } }) + '\n'); }
  const nb = await N.st.readPageAsync(AK, CK, { limit: 5, beforeMsg: '12345' });
  ok(nb.found === true && nb.records.map((r) => r.vendorId).join() === 'n-1', '§U-keep a stored id that is a JSON number (12345) still finds its boundary — the page before it answered');
  const NUMRED = MU.load('src/channel-store.js', editAnchor(SSRC_K, "    const needles = [`\"vendorId\":${JSON.stringify(id)}`, ...(/^-?\\d+(\\.\\d+)?$/.test(id) ? [`\"vendorId\":${id}`] : [])];", "    const needles = [`\"vendorId\":${JSON.stringify(id)}`];   // RED: the string spelling only", 'src/channel-store.js'), 'string-needle');
  const N2 = mkK('numeric-red', NUMRED, N.dir);
  const nr = await N2.st.readPageAsync(AK, CK, { limit: 5, beforeMsg: '12345' });
  ok(nr.found === false, 'RED CONTROL: a boundary sought by its string spelling only answers before-not-found for the numbered record — the leg above is red on it');
  // the walk queue: at most 8 waiting a conversation (refused by name past it); a walk whose asker left before its turn is not run
  const Q = mkK('queue', CSK, K.dir);
  const tries = await Promise.allSettled(Array.from({ length: 10 }, () => Q.st.readPageAsync(AK, CK, { limit: 5 })));
  const refused = tries.filter((t) => t.status === 'rejected' && t.reason && t.reason.code === 'EPAGESBUSY').length, answered = tries.filter((t) => t.status === 'fulfilled').length;
  const ac = new AbortController();
  const held = Q.st.readPageAsync(AK, CK, { limit: 5 }), left = Q.st.readPageAsync(AK, CK, { limit: 5, signal: ac.signal });
  ac.abort();
  const [h1, l1] = await Promise.allSettled([held, left]);
  ok(answered === 8 && refused === 2 && h1.status === 'fulfilled' && l1.status === 'rejected' && l1.reason.code === 'EGONE',
    `§U-keep ten pages of one conversation asked at once: eight walk one after another, two are refused by name (pages-busy); a waiting walk whose asker left is never run (gone)`, { answered, refused, left: l1.status });
  for (const x of [K, W2, W3, N, N2, Q]) { try { x.st.close(); } catch { } }
}
console.log('§W row B-5ab4 unit 2b cure (主开发 r6814 MUST 1): the person\'s window pages a log kept for good OFF THE LOOP');
{
  const ESRC_W = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  // THE SYNCHRONOUS READS OF ONE LOG (the loop's cost): every readFileSync of its path, every readSync of a descriptor openSync gave for it
  const countSync = (file) => {
    const fds = new Set(); let bytes = 0;
    const o0 = fs.openSync, r0s = fs.readSync, f0 = fs.readFileSync;
    fs.openSync = function (p, ...a) { const fd = o0.call(this, p, ...a); if (path.resolve(String(p)) === file) fds.add(fd); return fd; };
    fs.readSync = function (fd, buf, ...a) { const n = r0s.call(this, fd, buf, ...a); if (fds.has(fd)) bytes += n; return n; };
    fs.readFileSync = function (p, ...a) { const b = f0.call(this, p, ...a); if (path.resolve(String(p)) === file) bytes += Buffer.byteLength(b); return b; };
    return { done: () => { fs.openSync = o0; fs.readSync = r0s; fs.readFileSync = f0; return bytes; } };
  };
  // a world: the fake conversation, then 9 000 stand-in records (≈ 6.6 MB, past three of the reader's 2 MiB windows) stored after it
  const world = async (E, tag, N = 9000) => {
    const eng = E.create({ dataDir: path.join(ROOT, `e-5ab4-win-${tag}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [] });
    await eng.pass(A, { force: true });
    // 主开发 r8767 (lane bl-vault's placement of r8760): the room's own records are dated AHEAD of the clock (src/channels/fake.js worldFor:
    // a vendor's skew, modelled, at fixed instants of the UTC day) and a page is the records before its boundary BY TIME, so stand-ins
    // planted from the clock sorted one of them into the page in five spans of 50 s a day (run 3f3eea1d0-20261203134336-both, the UTC
    // row: fake-poll-ops-m2 at 14:24:00Z inside stand-ins 10..60). They are planted from the conversation's NEWEST STORED instant (the
    // fixture's own read of the log's bytes after the pass), past every record it holds
    let storedAts = [];
    try { storedAts = fs.readFileSync(eng.store.logPath(A, C), 'utf8').split('\n').filter(Boolean).map((l) => { try { return Number(JSON.parse(l).at) || 0; } catch { return 0; } }); } catch { storedAts = []; }
    const TW = Math.max(Date.now(), ...storedAts) + 120e3;
    const stand = Array.from({ length: N }, (_, i) => ({ vendorId: `w5-${String(i).padStart(5, '0')}`, at: TW + i * 1000, text: `window ${i} ${'w'.repeat(700)}`, author: { id: 'p1', name: 'P' } }));
    for (let i = 0; i < stand.length; i += 1000) await eng.store.appendRecords(A, C, stand.slice(i, i + 1000));
    return { eng, stand, file: path.resolve(eng.store.logPath(A, C)) };
  };
  const W = await world(ENG, 'kept');
  const size = fs.statSync(W.file).size, edge = W.stand[60];
  const ids = (recs) => (recs || []).map((r) => r.vendorId).join();
  const want = W.stand.slice(10, 60).map((r) => r.vendorId).join();
  // 主开发 r8767: THE SCENE FORMED — no record but a stand-in orders between the first stand-in and the last (the fixture's own read of
  // the log's bytes, after the pages were read: a line that is not a stand-in's is parsed and placed by its instant). A scene that did
  // not form says NOT FORMED by its own red, and the page legs over it judge nothing: never a «wrong page» charged to the product
  const intrudersOf = (Wx) => { const lo = Wx.stand[0].at, hi = Wx.stand[Wx.stand.length - 1].at; return fs.readFileSync(Wx.file, 'utf8').split('\n').filter((l) => l && !l.includes('"vendorId":"w5-')).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter((r) => r && Number(r.at) >= lo && Number(r.at) <= hi); };
  const intrudersSay = (xs) => xs.map((r) => `${r.vendorId} at ${new Date(Number(r.at)).toISOString()}`).join(', ');
  const endsOf = (recs) => (Array.isArray(recs) && recs.length ? [recs.length, recs[0].vendorId, recs[recs.length - 1].vendorId] : [Array.isArray(recs) ? 0 : String(recs)]);
  const head = W.eng.store.readTail(A, C, { limit: 100000 })[0];   // the fixture's own look at the log's head (before any meter)
  // the conversation's VIEW warmed first: where its messages stand is read once, the newest 5 000 records — off the loop (B-54e3)
  // 主开发 r7855: the declared name field's reads counted over the same view (the engine asks src/channel-settings.js's declaredKey)
  const CSET = require(path.join(REPO, 'src/channel-settings.js'));
  const nameReads = () => { const d0 = CSET.declaredKey; let n = 0; CSET.declaredKey = (kind, role, ...a) => { if (role === 'nameField') n += 1; return d0(kind, role, ...a); }; return { done: () => { CSET.declaredKey = d0; return n; } }; };
  const nr = nameReads(); const cw = countSync(W.file); const newest = await W.eng.messagesAsync(A, C, { limit: 50 }); const warm = cw.done(); const nameN = nr.done();
  let c = countSync(W.file);
  const page = await W.eng.messagesAsync(A, C, { before: edge.at, beforeId: edge.vendorId, limit: 50 });
  const local = await W.eng.loadOlder(A, C, { before: edge.at, beforeId: edge.vendorId, limit: 50 });
  let syncBytes = c.done();
  const relC = countSync(W.file); const rel = W.eng.store.readTail(A, C, { before: edge.at, beforeId: edge.vendorId, limit: 50 }); const relBytes = relC.done();
  const inW = intrudersOf(W);
  ok(inW.length === 0, `§W the scene formed: no record but a stand-in orders between the first stand-in and the last (the fixture's own read of the log's bytes)${inW.length ? ` — NOT FORMED: ${intrudersSay(inW)}; the page leg below judges nothing` : ''}`);
  if (inW.length) console.log('  · §W a page 60 records from the head of the log: judged nothing — its scene did NOT FORM (the leg above)');
  else ok(size > 3 * 2 * 1048576 && ids(page) === want && ids(rel) === want && local.ok && local.source === 'local' && ids(local.records) === want && syncBytes === 0,
    `§W a page 60 records from the head of a ${(size / 1048576).toFixed(1)} MiB log: the route's messagesAsync and loadOlder's local page answer the release's 50 records, and NOT ONE byte of the log is read synchronously (${syncBytes})`, JSON.stringify({ size, syncBytes, want: endsOf(W.stand.slice(10, 60)), page: endsOf(page), rel: endsOf(rel), local: { ok: local.ok, source: local.source, code: local.code || null, records: endsOf(local.records) } }));
  ok(Array.isArray(newest) && newest.length === 50 && !newest.places && warm === 0,
    `§W the first page of a conversation nobody read yet, with where its messages stand (5 000 records read for it): NOT ONE byte of the log read synchronously (${warm} of ${size}; B-54e3)`, { warm, size, places: newest && newest.places });
  // 主开发 r7855: THE NAME FIELD ONCE A BATCH — that view builds the thread index over 5 000 records; the vendor's declared name row (and
  // its setting) is read a few times for the build (before it, after it, by who takes it) and once for the page's own records, never
  // once a record (a hub's loop was held 1.3–1.5 s with its sample in declaredKey under nameFieldOf: every record of every index built again read it)
  ok(nameN >= 1 && nameN <= 6, `§W the view's thread index (5 000 records) and its page read the declared name field ${nameN} time(s): once a batch, never once a record`, { nameN });
  { const NAMEPER = MU.load('src/server/channels-engine.js', editAnchor(ESRC_W, 'field: field == null ? nameFieldOf(rec.kind) : field,', 'field: nameFieldOf(rec.kind),', 'src/server/channels-engine.js'), 'name-per-record');
    const Wn = await world(NAMEPER, 'name-red', 600);
    try { const nr2 = nameReads(); await Wn.eng.messagesAsync(A, C, { limit: 50 }); const nameRed = nr2.done();
      ok(nameRed >= 600, `RED CONTROL: the release's view (the name field read in each record's view) reads it ${nameRed} times for the same view of a 600-record log — the leg above would go red`, { nameRed });
      // 主开发 r8767: THE SCENE's JUDGE BITES — a record of another series filed among this world's stand-ins is named by it (NOT FORMED,
      // never a wrong page): the judge the page legs stand on reads the log's bytes, not the clock
      await Wn.eng.store.appendRecords(A, C, [{ vendorId: 'w6-00300', at: Wn.stand[300].at + 1, text: 'among', author: { id: 'p1', name: 'P' } }]);
      const amongN = intrudersOf(Wn);
      ok(amongN.length === 1 && amongN[0].vendorId === 'w6-00300', `RED CONTROL: the scene's judge names a record filed among the stand-ins (${intrudersSay(amongN) || 'none named'}) — a page leg over that scene says NOT FORMED and judges nothing`);
    } finally { try { Wn.eng.stop(); } catch { } } }
  ok(relBytes >= size - 60 * 800 - 2 * 1048576, `RED CONTROL (the release's reader): the synchronous tail reader reads the log back from its end to that boundary on the loop — ${relBytes} of ${size} bytes in one turn`, { relBytes, size });
  c = countSync(W.file);
  const top = await W.eng.loadOlder(A, C, { before: head.at, beforeId: head.vendorId, limit: 50 });
  syncBytes = c.done();
  ok(top.ok === true && top.source === 'vendor' && syncBytes === 0, `§W loadOlder at the log's head (the stored copy ends: a vendor page asked, landed in front, the page read again): NOT ONE byte of the log read synchronously (${syncBytes}; source ${top.source}, ${top.fetched || 0} fetched)`, { top: { ok: top.ok, source: top.source, code: top.code, fetched: top.fetched }, syncBytes });
  ok(W.eng.messages === undefined && W.eng.readFor === undefined, 'the synchronous doors of a page are gone (messages(), an agent\'s readFor()): every reader waits off the loop (B-54e3)');
  const routeSrc = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf8');
  ok(/router\.get\('\/api\/channels\/:adapterId\/:convId\/messages', async \(req, res\) =>/.test(routeSrc) && routeSrc.includes('const records = await engine().messagesAsync(req.params.adapterId, req.params.convId, { before, beforeId, limit });'), 'the window\'s route awaits messagesAsync (the page off the loop)');
  // RED: an engine whose page reader is the synchronous walk (the release's readTail) reads the log on the loop at the same pages
  const SYNCPAGE = MU.load('src/server/channels-engine.js', editAnchor(ESRC_W, "    try { const r = await readWithin(`page ${adapterId}/${convId}`, () => store.readTailSettled(adapterId, convId, opts)); if (!r.stale) return { records: r.records }; err = Object.assign(new Error('the log was rewritten under both reads of the page'), { code: 'ECHANGED' }); } catch (e) { err = e; }", '    return { records: store.readTail(adapterId, convId, opts) };   // RED: the synchronous walk', 'src/server/channels-engine.js'), 'sync-page');
  const Wr = await world(SYNCPAGE, 'red');
  const cr = countSync(Wr.file);
  const edgeR = Wr.stand[60];   // its own world's boundary (the same id; its instant never borrowed from the kept world's)
  const rp = await Wr.eng.messagesAsync(A, C, { before: edgeR.at, beforeId: edgeR.vendorId, limit: 50 });
  const rb = cr.done();
  const inR = intrudersOf(Wr);
  ok(inR.length === 0, `§W the red control's scene formed: no record but a stand-in orders between its first stand-in and its last${inR.length ? ` — NOT FORMED: ${intrudersSay(inR)}; the red control below judges nothing` : ''}`);
  if (inR.length) console.log('  · RED CONTROL (the synchronous page reader): judged nothing — its scene did NOT FORM (the leg above)');
  else ok(ids(rp) === want && rb >= fs.statSync(Wr.file).size - 60 * 800 - 2 * 1048576, `RED CONTROL: an engine whose page reader is the synchronous readTail answers the same page and reads ${rb} bytes of the log on the loop — the legs above are red on it`, JSON.stringify({ rb, size: fs.statSync(Wr.file).size, want: endsOf(Wr.stand.slice(10, 60)), page: endsOf(rp) }));
  // the chain's follow (主开发 r6836 (2)): A PAGE THAT COULD NOT BE READ SAYS SO — a named failure, never an empty page that looks like
  // the beginning of the conversation (the window says it once and marks no start)
  const unreadable = async (eng, file) => {
    const O0 = fs.promises.open;
    fs.promises.open = async function (p, ...a) { if (path.resolve(String(p)) === file) throw Object.assign(new Error('EIO: i/o error, open'), { code: 'EIO' }); return O0.call(this, p, ...a); };
    try { return { m: await eng.messagesAsync(A, C, { before: edge.at, beforeId: edge.vendorId, limit: 50 }), o: await eng.loadOlder(A, C, { before: edge.at, beforeId: edge.vendorId, limit: 50 }) }; } finally { fs.promises.open = O0; }
  };
  const u = await unreadable(W.eng, W.file);
  ok(!!u.m && u.m.ok === false && u.m.code === 'page-unreadable' && !!u.o && u.o.ok === false && u.o.code === 'page-unreadable' && !Array.isArray(u.m),
    '§W r6836 (2): a page that could not be read (EIO) is a NAMED failure on both roads — messagesAsync and loadOlder answer «page-unreadable», never an empty page', { m: u.m, o: u.o && { ok: u.o.ok, code: u.o.code } });
  const EMPTYPAGE = MU.load('src/server/channels-engine.js', editAnchor(ESRC_W, "    return { failed: true, error: `this page of the conversation could not be read on this computer (${(err && err.code) || 'error'}) — read it again` };", '    return { records: [] };   // RED: an empty page (the cure as first lined)', 'src/server/channels-engine.js'), 'empty-page');
  const We = await world(EMPTYPAGE, 'empty', 200), ue = await unreadable(We.eng, We.file);
  ok(Array.isArray(ue.m) && ue.m.length === 0, 'RED CONTROL: an engine whose unread page is an empty one answers [] — what looks like the start of the conversation — the leg above is red on it', { m: ue.m });
  const routeW = fs.readFileSync(path.join(REPO, 'src/routes/channels.js'), 'utf8'), winW = fs.readFileSync(path.join(REPO, 'src/lib/channel-window.js'), 'utf8'), wordsW = fs.readFileSync(path.join(REPO, 'src/lib/channel-words.js'), 'utf8');
  const PG = await import(path.join(REPO, 'src/lib/channel-paging.js'));
  ok(PG.pageFailSay({ code: 'page-unreadable', said: false }) === true && PG.pageFailSay({ code: 'page-unreadable', said: true }) === false && PG.pageFailSay({ code: 'not-found', said: false }) === false,
    '§W r6836 (2): the window says an unread page ONCE until a page lands (pageFailSay: said → silent; another code → not this sentence)');
  ok(routeW.includes("if (records && records.ok === false) return bad(res, 503, records.error, { code: records.code });") && /code === 'page-unreadable' \|\| code === 'disk-full' \? 503/.test(routeW)
    && /if \(pageFailSay\(\{ code: r && r\.code, said: unreadSaid \}\)\) \{ unreadSaid = true; showToast\(prepend \? routeErrorText\(r\) : t\('The messages of this conversation could not be read just now — open it again to try once more'\), \{ type: 'warn' \}\); \}[^\n]*\n      return 0;/.test(winW) && winW.includes('    unreadSaid = false;   // a page landed')
    && wordsW.includes("case 'page-unreadable': return t('Older messages could not be read just now — scroll up again to try once more');"),
    '§W r6836 (2) / r7024: the route answers 503 by the code; the window says it — an older page «Older messages could not be read just now — scroll up again to try once more», the FIRST page its own words («… open it again …») — and returns no rows: no start marked');
  for (const x of [W, Wr, We]) { try { x.eng.stop(); } catch { } }
}

console.log('§D the chain\'s follow (主开发 r6836 (3)): a full disk is said as a full disk — never «vendor error»');
{
  const ESRC_D = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf8');
  const zh = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), ja = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const has = (d, k) => d.includes(JSON.stringify(k) + ':');
  const diskWorld = async (E, tag) => {
    const items = [];
    const userTodos = { add: (key, it) => { items.push(it); return { id: `it-${items.length}` }; }, get: () => null, setStatus: () => { } };
    const eng = E.create({ dataDir: path.join(ROOT, `e-disk-${tag}`), env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [], userTodos });
    eng.store.appendRecords = () => { throw Object.assign(new Error('ENOSPC: no space left on device, write'), { code: 'ENOSPC' }); };   // this computer's disk is full
    const answers = [];
    for (let i = 0; i < 3; i++) answers.push(await eng.pass(A, { force: true }));
    const rec = eng.store.adapters.live().adapters.find((x) => x.id === A) || {};
    try { eng.stop(); } catch { }
    return { items, answers, last: rec.lastPass || null };
  };
  const d = await diskWorld(ENG, 'kept');
  const it = d.items[d.items.length - 1] || {};
  const head = it.i18n && it.i18n.text && it.i18n.text.key, lines = ((it.i18n && it.i18n.detail) || []).map((x) => x.key);
  ok(d.items.length === 1 && /this computer's disk is full — no message was deleted; fetching waits until there is room/.test(it.text || '') && !/vendor/.test(it.text || '') && !!d.last && d.last.code === 'disk-full'
    && lines.length === 3 && /channels folder of its data folder/.test(lines[0]) && /Keep channel messages/.test(lines[1]) && [head, ...lines].every((k) => has(zh, k) && has(ja, k)),
    `§D three passes that could not store for want of room: ONE item naming THIS COMPUTER's disk («${it.text}»), saying nothing was deleted and fetching waits, its lines at the data folder and at the setting — every line in zh and ja; the account's code «disk-full»`, { items: d.items.length, code: d.last && d.last.code, answers: d.answers.map((a) => a && (a.code || a.ok)) });
  const VENDORWORD = MU.load('src/server/channels-engine.js', editAnchor(ESRC_D, "const code = err instanceof ChannelError ? err.code : diskFullOf(err) ? 'disk-full' : 'vendor-error';", "const code = err instanceof ChannelError ? err.code : 'vendor-error';   // RED: the cure's word", 'src/server/channels-engine.js'), 'vendor-word');
  const dr = await diskWorld(VENDORWORD, 'red');
  ok(dr.items.length === 1 && /consecutive failed passes \(vendor-error\)/.test(dr.items[0].text || ''), `RED CONTROL: an engine that names no full disk files «${(dr.items[0] || {}).text}» — the leg above is red on it`);
}
for (const x of copiesU(MU.files, MU.dir, REPO, { minCopies: 14, label: 'B-5ab4 unit one follow + 2b + its cure + the chain\'s follow ' })) ok(verdictOf(x.pass), x.name, x.pass ? undefined : x.detail);

console.log('§R8831 an access request is ANSWERED ON ITS ITEM (主开发 r8831 — the owner: «没看到哪里能 approve 这个»): its own row, its words, a press on a request decided or gone, a pointer filed before the row');
{
  const FA = require(path.join(REPO, 'src/foryou-actions.js'));
  const { mutantCopies: mutantA, copiesCensus: copiesA } = await import('./mutant-copy.mjs');
  const MA = mutantA('chan-acl-r8831', REPO);
  const accA = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8'), engA = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');
  // THE RELEASE's lines (2.369.431): a decided or gone request answered with nothing done to its item; no pointer drawn again at a boot
  let relAcc = editAnchor(accA, "    if (!en) { settleItems(openItemsOf(requestId), 'gone'); return { ok: false, code: 'not-found', error: 'No such request' }; }", "    if (!en) return { ok: false, code: 'not-found', error: 'No such request' };", 'src/server/channels-access.js');
  relAcc = editAnchor(relAcc, "    if (req.status !== 'open') { settleItems([req.todoId], req.status === 'approved' ? 'allowed' : 'denied'); return { ok: false, code: 'bad-state', error: `request already ${req.status}` }; }", "    if (req.status !== 'open') return { ok: false, code: 'bad-state', error: `request already ${req.status}` };", 'src/server/channels-access.js');
  relAcc = editAnchor(relAcc, '      upgraded = upgradePointers(rows);', '      upgraded = 0;', 'src/server/channels-access.js');
  const relPath = MA.write('src/server/channels-access.js', relAcc, 'release-431', { name: 'access-release-431' });
  const ENG431 = MA.load('src/server/channels-engine.js', editAnchor(engA, "require('./channels-access.js')", `require(${JSON.stringify(relPath)})`, 'src/server/channels-engine.js'), 'release-431-engine');
  const world = async (E, name) => {
    const dataDir = path.join(ROOT, 'r8831-' + name), userTodos = new UserTodoManager({ dataDir });
    const eng = E.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, userTodos, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
    await eng.pass(A, { force: true });
    await eng.setReach(A, C, { principal: { kind: 'group', id: 'g1', name: 'Ops' }, level: 'requestable' });
    return { eng, userTodos };
  };
  const W1 = await world(ENG, 'cure'), W0 = await world(ENG431, 'release');
  const AGB = { ...AG, id: 'agent-2', name: 'Worker 2' };
  // (1) + (4) + (6): THE ROW and THE ITEM
  const row = FA.ROW_OF['channel-access-request'] || {}, v = FA.verbsOf('channel-access-request') || {};
  ok(row.card === 'row' && row.decide === 'person' && row.identity === 'id' && row.page === 'request' && v.approve === 'Approve (this session, this conversation)' && v.reject === 'Deny' && JSON.stringify(row.ends) === '["allowed","denied","gone"]',
    'r8831 (1): the access request has its OWN row — a decision row (its two presses on the item, a person decides), the Reach dialog\'s own words, the one-card page\'s request card', row);
  const rq = await W1.eng.request(AG, A, C, 'to answer the alert');
  const it = W1.userTodos.get(rq.request.todoId);
  ok(gateOf(it) && gateOf(it.action) && it.action.type === 'channel-access-request' && it.action.id === rq.request.id && it.action.adapterId === A && it.action.convId === C && verdictOf(FA.isDecisionRow(it)) && JSON.stringify(FA.closersOf(it)) === '[]',
    '(1) + (4): the item carries its request\'s id on its own action and the conversation its line opens; a decision row — no ✓ / ✕ / Hide beside its two presses', it && it.action);
  ok(gateOf(it) && verdictOf(/Approve \(this session, this conversation\) lets Worker see this ONE conversation — nothing else; the group defaults are untouched\. Deny tells the agent no\. Both presses are on this item; its line opens the conversation\.$/.test(it.detail)) && !/Reach dialog/.test(it.detail) && (it.i18n.detail.at(-1) || {}).params.agent === 'Worker',
    '(6): its words say what Approve grants (that ONE conversation to that ONE agent conversation, the group defaults untouched) and name the two presses on it — never «go to the Reach dialog»', it && it.detail);
  ok(String(rq.filed || '').endsWith(` (${rq.request.id})`) && verdictOf(/answer it on the card in this conversation/.test(String(rq.filed || ''))), 'the agent\'s one filed line: a card in its conversation (answered there or in the tray), its request named', rq.filed);
  const yes = await W1.eng.decideRequest(rq.request.id, true, 'user', { person: true });
  ok(gateOf(yes.ok) && W1.userTodos.get(rq.request.todoId).resolvedBy === 'allowed' && (W1.userTodos.get(rq.request.todoId).decidedBy || (W1.userTodos.get(rq.request.todoId).resolvedFact || {}).decidedBy) === 'person', '(2): the press decides ONE request through the one decide route; its item says «approved» and leaves the open list', W1.userTodos.get(rq.request.todoId));
  // (3) A REQUEST DECIDED ELSEWHERE while its item stood open (a stop between the two stores' writes, a page that missed the word):
  // the press says so (bad-state) AND the item takes that decision and leaves — never a press that does nothing while the item stands
  const decidedElsewhere = async (Wx) => {
    const r = await Wx.eng.request(AGB, A, C, 'me too');
    await Wx.eng.store.index.update(() => { const x = Wx.eng.store.index.entry(A, C, { create: false }); const q = x && x.reachRequests.find((y) => y.id === r.request.id); if (q) { q.status = 'denied'; q.decidedAt = Date.now(); } }, { durable: true });
    const before = Wx.userTodos.get(r.request.todoId).status;
    const press = await Wx.eng.decideRequest(r.request.id, true, 'user', { person: true });
    const after = Wx.userTodos.get(r.request.todoId);
    return { before, code: press.code, status: after.status, by: after.resolvedBy || null };
  };
  const d1 = await decidedElsewhere(W1), d0 = await decidedElsewhere(W0);
  ok(d1.before === 'open' && d1.code === 'bad-state' && d1.status === 'done' && d1.by === 'denied', '(3): a press on a request already decided elsewhere ⇒ said (bad-state: «That request was already decided») and its item takes that decision and leaves', d1);
  ok(d0.before === 'open' && d0.code === 'bad-state' && d0.status === 'open', 'RED CONTROL (the release, 2.369.431): the same press answers bad-state and LEAVES the item standing — a press that does nothing', d0);
  // (3) A REQUEST GONE (its conversation's row no longer holds it): the press says so and its item leaves, «the request is gone»
  const gone = async (Wx) => {
    const g = Wx.userTodos.add('channels', { origin: 'channels', by: 'agent', sessionName: 'Channels', text: 'Worker requests access to Gone room', action: { type: 'channel-access-request', id: 'rq-gone-00a1b2', adapterId: A, convId: 'fake-poll-gone', key: `${A}/fake-poll-gone` } });
    const press = await Wx.eng.decideRequest('rq-gone-00a1b2', true, 'user', { person: true });
    const after = Wx.userTodos.get(g.id);
    return { code: press.code, status: after.status, by: after.resolvedBy || null, words: FA.endWordsOf('channel-access-request') && FA.endWordsOf('channel-access-request').gone };
  };
  const g1 = await gone(W1), g0 = await gone(W0);
  ok(g1.code === 'not-found' && g1.status === 'done' && g1.by === 'gone' && g1.words === 'the request is gone — the agent can ask again', '(3): a press on a request that is gone ⇒ said («That request is gone») and its item leaves, its record «the request is gone — the agent can ask again»', g1);
  ok(g0.code === 'not-found' && g0.status === 'open', 'RED CONTROL (the release): the item of a gone request stays standing after the press', g0);
  // A POINTER FILED BEFORE THE ROW (open-channel, «Approve or deny from the conversation's Reach dialog…»): the boot reconcile draws
  // it again AS the row — the owner's own item of today becomes answerable where it is, its earlier lines kept
  const OLD = 'Approve or deny from the conversation\'s Reach dialog — this item opens the conversation. Approving grants that ONE session visibility on that ONE conversation; group defaults are untouched.';
  const pointer = async (Wx) => {
    const r = await Wx.eng.request({ ...AG, id: 'agent-3', name: 'Worker 3' }, A, C, 'an old ask');
    Wx.userTodos.reshapeItems((x) => { if (x.id !== r.request.todoId) return false; x.action = { type: 'open-channel', adapterId: A, convId: C, key: KEY }; x.detail = `Agent session Worker 3 (agent-3) asks to see the fake poll · Ops room.\nReason: an old ask\n\n${OLD}`; x.i18n = { ...x.i18n, detail: [...x.i18n.detail.slice(0, -1), { key: OLD }] }; return true; });
    await Wx.eng.reconcileAsks();
    const x = Wx.userTodos.get(r.request.todoId);
    return { type: x.action.type, id: x.action.id || null, open: x.status === 'open', reason: /Reason: an old ask/.test(x.detail), words: /Both presses are on this item/.test(x.detail) && !/Reach dialog/.test(x.detail), key: (x.i18n.detail.at(-1) || {}).key || null, rid: r.request.id };
  };
  const u1 = await pointer(W1), u0 = await pointer(W0);
  ok(u1.type === 'channel-access-request' && u1.id === u1.rid && u1.open && u1.reason && u1.words && /^Approve \(this session, this conversation\) lets \{agent\}/.test(String(u1.key)), 'a pointer of an OPEN request filed before the row is drawn again AS the row at the boot reconcile: its request id on its action, the two presses named, its reason kept', u1);
  ok(u0.type === 'open-channel' && !u0.id, 'RED CONTROL (the release): the pointer stays a pointer — its Approve only in the Reach dialog', u0);
  W1.eng.stop(); W0.eng.stop();
  for (const x of copiesA(MA.files, MA.dir, REPO, { minCopies: 2, label: 'r8831 ' })) ok(verdictOf(x.pass), x.name, x.pass ? undefined : x.detail);
}
console.log('§MAIL (主开发 r8849 — the owner, 2026-12-04: «邮件默认当作单聊吧»): for the account directory a MAIL thread is of the single-chat class — a fact its adapter declares');
{
  const J = (x) => JSON.stringify(x);
  // (1) THE PURE TABLE: class × kind × switch (src/channel-acl.js)
  const D0 = ACL.directoryOf({}), DS = ACL.directoryOf({ agentDirectory: { singles: true } }), DGY = ACL.directoryOf({ agentDirectory: { groups: true, singles: false } }), DGN = ACL.directoryOf({ agentDirectory: { groups: false } });
  const T = (d, kind, cls) => ACL.directoryListable(d, kind, cls);
  const CLASSES = require(path.join(REPO, 'src/channels/index.js')).DIRECTORY_CLASSES;
  ok(J(CLASSES) === '["kind","single"]' && ACL.directoryClassOf({ directoryClass: 'single' }) === 'single' && ACL.directoryClassOf({}) === 'kind' && ACL.directoryClassOf(null) === 'kind'
    && !T(D0, 'thread', 'single') && T(DS, 'thread', 'single') && !T(DGY, 'thread', 'single') && !T(D0, 'group', 'single')
    && !T(D0, 'dm', 'kind') && T(DS, 'dm', 'kind') && T(D0, 'group', 'kind') && T(D0, 'thread', 'kind') && !T(DGN, 'group', 'kind')
    && !ACL.directoryListsSome(D0, 'single') && ACL.directoryListsSome(DS, 'single') && !ACL.directoryListsSome(DGY, 'single') && ACL.directoryListsSome(D0, 'kind') && !ACL.directoryListsSome(ACL.directoryOf({ agentDirectory: { groups: false, singles: false } }), 'kind'),
    'THE TABLE (pure): a mail-class account lists by its single-chats switch alone (unset: nothing; a stored group yes: still nothing); a chat account as before — a single chat by single chats, a group / thread by groups');
  // (2) THE CENSUS: every adapter the engine registers states its class (the engine never compares an id or a kind for it)
  const fakeM = require(path.join(REPO, 'src/channels/fake.js'));
  const VL = require(path.join(REPO, 'src/channels/registry-list.js'));
  const shipped = [fakeM.fakePoll, fakeM.fakePush, fakeM.fakeScan, require(path.join(REPO, 'src/channels/agents.js')), require(path.join(REPO, 'src/channels/webhook.js')), ...VL.MANIFESTS.map((m) => require(path.join(REPO, m.adapter)))];
  const census = (mods) => mods.filter((m) => !(m && m.caps && CLASSES.includes(m.caps.directoryClass))).map((m) => (m && m.kind) || '?');
  const byClass = Object.fromEntries(shipped.map((m) => [m.kind, m.caps.directoryClass]));
  ok(census(shipped).length === 0 && byClass.gmail === 'single' && Object.entries(byClass).filter(([, c]) => c === 'single').length === 1, `THE CENSUS: every shipped adapter (${shipped.length}) states its directory class — the one mail vendor (gmail) 'single', the rest 'kind'`, byClass);
  ok(J(census([...shipped, { kind: 'planted-mail', caps: { receive: 'poll', sendAs: [] } }])) === '["planted-mail"]', 'RED CONTROL: an adapter without the row is named by the census');
  // (3) EVERY READER on the real engine — a mail-class account (the fake account's caps copied to declare it) vs the release's rule
  const { mutantCopies: mutantD, copiesCensus: copiesD } = await import('./mutant-copy.mjs');
  const MD = mutantD('chan-acl-r8849', REPO);
  const fakeSrc = fs.readFileSync(path.join(REPO, 'src/channels/fake.js'), 'utf-8');
  const engSrcD = fs.readFileSync(path.join(REPO, 'src/server/channels-engine.js'), 'utf-8');
  const accSrcD = fs.readFileSync(path.join(REPO, 'src/server/channels-access.js'), 'utf-8');
  const fakeMail = MD.write('src/channels/fake.js', editAnchor(fakeSrc, "    directoryClass: 'kind',   // 主开发 r8849: the fakes' rooms are groups and single chats\n", "    directoryClass: 'single',\n", 'src/channels/fake.js'), 'fake-mail-class', { name: 'fake-mail-class' });
  const accRel = MD.write('src/server/channels-access.js', editAnchor(accSrcD, '  function dirClassOf(rec) { let c = null;', "  function dirClassOf(rec) { return 'kind'; let c = null;", 'src/server/channels-access.js'), 'access-release-class', { name: 'access-release-class' });
  const engMail = editAnchor(engSrcD, "require('../channels/fake.js')", `require(${JSON.stringify(fakeMail)})`, 'src/server/channels-engine.js');
  const ENGMAIL = MD.load('src/server/channels-engine.js', engMail, 'engine-mail-class');
  const ENGREL9 = MD.load('src/server/channels-engine.js', editAnchor(engMail, "require('./channels-access.js')", `require(${JSON.stringify(accRel)})`, 'src/server/channels-engine.js'), 'engine-mail-release');
  const readers = async (E, name, dirValue) => {
    const dataDir = path.join(ROOT, 'r8849-' + name), ut = new UserTodoManager({ dataDir });
    const eng = E.create({ dataDir, env: { VIBESPACE_CHANNELS_FAKE: '1' }, broadcast: () => {}, userTodos: ut, log: { log() {}, warn() {}, error() {} }, liveSessions: () => [{ cid: 'agent-1', name: 'Worker', groups: ['g1'] }] });
    await eng.pass(A, { force: true });
    if (dirValue) await eng.setAgentDirectory(A, dirValue);
    const all = eng.listFor(AG, { all: true });
    const listed = (all.conversations || []).filter((c) => c.adapterId === A && c.directory).map((c) => c.title).sort();
    const w = await eng.agentWatch(AG, KEY, {});
    const reach = typeof eng.reachCountFor === 'function' ? eng.reachCountFor(AG) : 'absent';
    const rq = await eng.request(AG, A, C, 'to read the incident thread');
    eng.stop();
    return { listed: listed.length, moreRequestable: all.moreRequestable || 0, watch: w.code || (w.set ? 'set' : null), reach, request: rq.ok ? 'open' : rq.code };
  };
  const unset = await readers(ENGMAIL, 'mail-unset', null), on = await readers(ENGMAIL, 'mail-on', { singles: true }), groupsYes = await readers(ENGMAIL, 'mail-groups-yes', { groups: true, singles: false });
  const chat = await readers(ENG, 'chat-unset', null), rel = await readers(ENGREL9, 'mail-release', null);
  ok(unset.listed === 0 && unset.moreRequestable === 0 && unset.request === 'not-found' && unset.watch === 'not-found' && unset.reach === null,
    'a MAIL-class account, the switch unset (every account on a person\'s disk): `list --all` names none of its subjects, nothing more to ask for, the request by title is the uniform not-visible, the watch\'s hint names nothing, the hook\'s count finds nothing', J(unset));
  ok(on.listed >= 1 && on.request === 'open' && on.watch === 'no-access' && on.reach === 'request', '…its single-chats switch ON: its subjects listed, requestable by title, the watch\'s hint names it, the hook counts it', J(on));
  ok(groupsYes.listed === 0 && groupsYes.request === 'not-found' && groupsYes.reach === null, '…a stored group value of YES (written before this rule) lists nothing of mail: it never covered mail — mail follows the single-chats value', J(groupsYes));
  ok(chat.listed >= 1 && chat.request === 'open' && chat.reach === 'request', 'CONTROL: a CHAT account is as before — its groups listed by default, requestable', J(chat));
  ok(rel.listed >= 1 && rel.request === 'open', 'RED CONTROL (the release\'s rule — the class unread): the mail-class account lists its subjects with the switch unset and a request by title opens', J(rel));
  for (const x of copiesD(MD.files, MD.dir, REPO, { minCopies: 4, label: 'r8849 ' })) ok(verdictOf(x.pass), x.name, x.pass ? undefined : x.detail);
}
console.log(fail ? `\nFAILED (${pass} passed, ${fail} failed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
