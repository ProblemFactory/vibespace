#!/usr/bin/env node
// test-conversation-ops — THE CONVERSATION VERBS AS SERVER-SIDE SEAMS (lane automation-verbs, design q-046 §2 「动词实现」 /
// §4 L2): the owner's ws frames, the routes and (with L1's engine) an automation key reach the SAME create / rename / bind
// / end / invite through src/server/conversation-ops.js, with WHO asked named on every line.
//   ① PURE src/conversation-spec.js — the closed open spec (the coordinator's own spec passes; every refusal NAMED, a
//      resume / fork / host / extra-args field refused), the caller (`by`), its audit subject, its spend identity
//   ② the seams over fake deps — a ws caller's create is ITS handler with ITS arguments (byte-identical); a caller with no
//      window must be an automation; an automation's open asks the spend guard FIRST (reason automation-open, the key's
//      identity), a refusal spawns nothing; the HEADLESS sink is the new session's first client and leaves it the moment
//      the handler answers; note on success, release on a refusal / a throw; rename / end / bind / invite pass the owner's
//      own arguments through and judge an automation's; two server instances never cross (forDeps)
//   ③ the wiring pins — the three ws cases call the seams, the moved bodies kept their markers, the routes call the seams
//   ④ data/bin/vibespace-api's TYPED verbs (L1's keys / call / audit kept) — argv → ONE POST /api/agent/automation/<verb>
//      with L1's argument names and only the session token; the answer printed as JSON; a refusal exits 1, the lock 3, a
//      usage error 2 with nothing sent
//   ⑤ MUTANTS (patched copies outside the tree): the spend gate moved after the spawn, the sink left attached ⇒ RED
//   ⑥ THE WIRED AUTOMATION VERBS (automationVerbs — L1's engine `verbs`): the door's arguments → the seams; open waits for
//      the conversation id (else pending); a conversation the key OPENED is within its reach, another one needs a grant; bind
//      only into the caller's own Task Group; invite quietly, `pending` before the conversation has an id
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let pass = 0, fail = 0;
const ok = (c, m, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (e !== undefined ? ' — ' + JSON.stringify(e) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const SPEC = require(path.join(ROOT, 'src/conversation-spec.js'));
const OPS = require(path.join(ROOT, 'src/server/conversation-ops.js'));
const TABLES = { backends: ['claude', 'shell'], chatBackends: ['claude'], byBackend: {
  claude: { models: ['opus', 'sonnet'], modelFree: true, efforts: ['low', 'high', 'max'], effortFree: true, permissionModes: ['auto', 'bypassPermissions', 'plan', 'acceptEdits'], permissionBuiltIn: 'default' },
  shell: { models: [], modelFree: true, efforts: [], effortFree: false, permissionModes: [] } } };
const MKWORKER = { backend: 'claude', mode: 'chat', name: 'lane foo', cwd: '/var/tmp/vibespace-lanes', model: 'opus', effort: 'xhigh', permissionMode: 'bypassPermissions', taskId: 'T-260101-example-tasks', accountId: 'pool-000000000100' };
const AUTO = { kind: 'automation', key: 'ak1', keyName: 'dispatch', subject: 'session:c0ffee', cid: 'c0ffee', sessionKey: 'claude:c0ffee' };
const UP = '.'.repeat(2);   // a part of two dots, never written out in a model id: the gate's search of what a suite reads takes such a quoted text for a folder, and «anthropic» with it IS the repository's root (主开发 r15638)

console.log('① PURE src/conversation-spec.js — the closed open spec, the caller, its subject and identity');
{
  const v = SPEC.openSpecVerdict(MKWORKER, TABLES);
  const sorted = (o) => JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
  ok(gateOf(v.ok) && sorted(v.spec) === sorted(MKWORKER), "the coordinator's own worker spec (mkworker.mjs: claude chat opus xhigh bypass, a Task Group, the pool) passes unchanged", v);
  ok(JSON.stringify(SPEC.openSpecVerdict({ cwd: '/x' }, TABLES).spec) === JSON.stringify({ backend: 'claude', mode: 'chat', cwd: '/x' }), 'defaults: backend claude, mode chat');
  const code = (spec) => { const r = SPEC.openSpecVerdict(spec, TABLES); return r.ok ? 'ok' : `${r.code}:${r.field}`; };
  const rows = [
    [{ cwd: '/x', resumeId: 'r' }, 'unknown_field:resumeId'], [{ cwd: '/x', fork: true }, 'unknown_field:fork'], [{ cwd: '/x', hostId: 'h' }, 'unknown_field:hostId'],
    [{ cwd: '/x', extraArgs: ['--x'] }, 'unknown_field:extraArgs'], [{ cwd: '/x', backend: 'gpt' }, 'bad_backend:backend'], [{ cwd: '/x', mode: 'web' }, 'bad_mode:mode'],
    [{ cwd: '/x', backend: 'shell' }, 'bad_mode:mode'], [{ cwd: '/x', backend: 'shell', mode: 'terminal' }, 'ok'], [{ cwd: 'rel/path' }, 'bad_cwd:cwd'], [{}, 'bad_cwd:cwd'],
    [{ cwd: '/x', name: 'n'.repeat(61) }, 'bad_name:name'], [{ cwd: '/x', name: 'n'.repeat(60) }, 'ok'], [{ cwd: '/x', name: 'a‮b' }, 'bad_name:name'], [{ cwd: '/x', name: '   ' }, 'bad_name:name'],
    [{ cwd: '/x', model: 'claude-opus-5-5' }, 'ok'], [{ cwd: '/x', model: 'opus; rm -rf' }, 'bad_model:model'], [{ cwd: '/x', effort: 'ultracode' }, 'ok'], [{ cwd: '/x', effort: 'X H' }, 'bad_effort:effort'],
    [{ cwd: '/x', backend: 'shell', mode: 'terminal', effort: 'high' }, 'bad_effort:effort'], [{ cwd: '/x', permissionMode: 'yolo' }, 'bad_permission_mode:permissionMode'],
    [{ cwd: '/x', permissionMode: 'default' }, 'ok'], [{ cwd: '/x', backend: 'shell', mode: 'terminal', permissionMode: 'default' }, 'bad_permission_mode:permissionMode'],
    [{ cwd: '/x', backend: 'shell', mode: 'terminal', permissionMode: 'plan' }, 'bad_permission_mode:permissionMode'], [{ cwd: '/x', taskId: 'g-1234' }, 'bad_task:taskId'],
    [{ cwd: '/x', accountId: '../etc' }, 'bad_account:accountId'], [null, 'bad_spec:null'],
  ];
  const bad = rows.filter(([s, want]) => code(s) !== want).map(([s, want]) => ({ s, want, got: code(s) }));
  ok(bad.length === 0, `${rows.length} specs, each refusal NAMED by its code and field (a resume / fork / host / extra-args field is not an automation's to ask for)`, bad);
  // THE WORD FOR A HARNESS'S OWN MODE (round 561, 主开发 r16199 (a)), over the REAL tables: taken where its spawn row names one, refused by name elsewhere (the release's answer)
  const REAL = OPS.specTables(), takes = (spec) => REAL.backends.filter((id) => spec.openSpecVerdict({ cwd: '/x', backend: id, mode: 'terminal', permissionMode: 'default' }, REAL).ok).sort().join();
  const moded = REAL.backends.filter((id) => REAL.byBackend[id].permissionModes.length).sort().join();
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const everywhere = mutantCopies('convops-word', ROOT).load('src/conversation-spec.js', editAnchor(read('src/conversation-spec.js'), "...(isStr(row.permissionBuiltIn) && row.permissionBuiltIn ? [row.permissionBuiltIn] : [])", "...(list(row.permissionModes).length ? ['default'] : [])", 'src/conversation-spec.js'), 'word-everywhere');
  ok(REAL.backends.map((id) => `${id}:${REAL.byBackend[id].permissionBuiltInAlso}`).filter((x) => !x.endsWith(':null')).join() === 'claude:manual', 'one harness has another word for its own mode (Claude: «manual»): it is read in a kept record, never offered or taken at an opening');
  ok(takes(SPEC) === 'claude,codex' && takes(everywhere) === moded && moded.split(',').length > 2, "«default» is a mode of Claude and Codex, whose CLIs have a word for it, and of no other harness (RED: taken wherever there is a mode, it reaches wrappers that have none by that name)", { takes: takes(SPEC), red: takes(everywhere), moded });
  const by = (b) => { const r = SPEC.byVerdict(b); return r.ok ? r.by.kind : r.code; };
  ok(by({ kind: 'human', actBy: 'human:abc' }) === 'human' && by({ kind: 'agent', cid: 'c1' }) === 'agent' && by(AUTO) === 'automation' && by({ kind: 'automation', key: 'k' }) === 'bad_by' && by({ kind: 'root' }) === 'bad_by' && by({ kind: 'automation', key: 'k', subject: 'session:x', sessionKey: 'nope' }) === 'bad_by',
    'byVerdict: human / agent / automation (an automation names its key and a session: / group: / external subject; a malformed field is refused)');
  ok(SPEC.actByOf({ kind: 'human', actBy: 'human:abc' }) === 'human:abc' && SPEC.actByOf(AUTO) === 'agent:claude:c0ffee' && SPEC.actByOf({ kind: 'automation', key: 'ak9' }) === 'system:automation-ak9' && SPEC.actByOf({ kind: 'agent', cid: 'c1' }) === 'agent:claude:c1' && SPEC.actByOf({ kind: 'pool', actBy: 'human:abc' }) === 'pool-restart',
    "actByOf: the sign-in's subject, the calling conversation's agent:<sessionKey> (device-acts' spelling), a no-conversation key's system:automation-<id>, the pool's restart its own (B-87fd r5961; never a handle it is handed)");
  ok(JSON.stringify(SPEC.spendIdentityOf(AUTO)) === JSON.stringify({ key: 'automation:ak1', name: 'automation key «dispatch»' }) && SPEC.spendIdentityOf({ kind: 'human' }) === null, 'spendIdentityOf: an automation is charged to its KEY (design §1 summary 7); nobody else here');
  ok(JSON.stringify(SPEC.wireOf(MKWORKER).spawnOriginHint) === JSON.stringify({ model: 'chosen', effort: 'chosen', permission: 'chosen', account: 'chosen', untouched: [] }) && !('spawnOriginHint' in SPEC.wireOf({ backend: 'claude', mode: 'chat', cwd: '/x' })), "wireOf: a chosen model / effort / permission / account says so (the coordinator's spawnOriginHint; r15027: no row of it is a form's untouched prefill), nothing chosen says nothing");
  const tv = (t) => { const r = SPEC.targetVerdict(t); return r.ok ? Object.keys(r.target)[0] : r.code; };
  ok(tv({ webuiId: 'sess-3-17' }) === 'webuiId' && tv({ sessionKey: 'claude:abc' }) === 'sessionKey' && tv({}) === 'bad_target' && tv({ webuiId: 'sess-1', sessionKey: 'claude:x' }) === 'bad_target' && tv({ webuiId: '../x' }) === 'bad_target',
    'targetVerdict: exactly one of webuiId (sess-…) or sessionKey (<backend>:<id>)');
  const mv = SPEC.membersVerdict(['claude:aa11', 'aa11', 'lane foo']);
  ok(gateOf(mv.ok) && JSON.stringify(mv.members) === JSON.stringify(['aa11', 'lane foo']) && SPEC.membersVerdict([]).code === 'bad_member' && SPEC.membersVerdict(Array.from({ length: 21 }, (_, k) => 'm' + k)).code === 'bad_member',
    'membersVerdict: a sessionKey becomes its conversation id (the groups engine resolves ids / names), duplicates fold, 1..20');
  ok(gateOf(SPEC.groupVerdict('g-00000100').ok) && SPEC.groupVerdict('').code === 'bad_group' && verdictOf(SPEC.taskIdVerdict('T-260101-example-tasks').ok), 'groupVerdict / taskIdVerdict');
  ok(!/require\((?!'\.\/model-providers\.js'\))|from '/.test(read('src/conversation-spec.js').replace(/^\s*(\/\/|\*).*$/gm, '')), 'conversation-spec.js imports only the PURE model-providers.js, the one rule for a model\'s name (r15085; PURE — test-architecture PURE row)');
}

/** A fake server: a create handler that registers the creator socket as the session's first client (ws-create line 942). */
function world({ guard = 'allow', create = 'ok', conv = null } = {}) {
  const log = [];
  const activeSessions = new Map();
  const W = { log, activeSessions, sinkSends: 0 };
  W.handleCreate = async (ws, data, attached) => {
    log.push(['create', data.type, data.reqId ? 'reqId' : 'no-reqId', ws._headless ? 'sink' : 'ws', attached instanceof Set]);
    W.lastFrame = data; W.lastSocket = ws;
    if (create === 'throw') throw new Error('spawn exploded');
    if (create === 'error') { ws.send(JSON.stringify({ type: 'error', message: 'Unknown backend "claude".' })); return; }
    if (create === 'silent') return;
    const id = 'sess-9-' + (activeSessions.size + 1);
    const session = { name: data.sessionName || null, cwd: data.cwd, mode: data.mode, backend: data.backend, clients: new Map([[ws, { cols: data.cols, rows: data.rows }]]), claudeSessionId: conv, backendSessionId: conv };   // as src/ws-create.js: the name is the frame's `sessionName` (B-dbba)
    activeSessions.set(id, session);
    ws.send(JSON.stringify({ type: 'created', sessionId: id, name: session.name, cwd: data.cwd, mode: data.mode, reqId: data.reqId, billing: { accountId: data.accountId || null } }));
    W.afterCreatedClients = session.clients.size;
    try { ws.send(JSON.stringify({ type: 'output', data: 'after' })); } catch { } // the session prints: a detached sink must take nothing
  };
  W.spendGuard = {
    authorize: (o) => { log.push(['authorize', o.reason, o.identity && o.identity.key]); return guard === 'allow' ? { ok: true, hold: 'h1' } : { ok: false, why: 'hour-cap', detail: 'automation key ak1 has spent 6 unattended turns this hour (cap 6)', retryAfter: 1234 }; },
    note: (o) => log.push(['note', o.reason, o.hold]), release: (o) => log.push(['release', o.hold]),
  };
  W.getSessionKey = (s) => (s.backendSessionId ? `${s.backend || 'claude'}:${s.backendSessionId}` : '');
  W.renames = []; W.rename = (d) => { W.renames.push(d); for (const [id] of activeSessions) if (id === d.webuiId) return { ok: true, targetId: id, name: String(d.name).trim() }; return { ok: false, code: 'not_found' }; };
  W.ends = []; W.endSession = async (d, o) => { W.ends.push({ d, actBy: o.actBy }); o.reply({ type: 'killed', sessionId: d.sessionId, ok: activeSessions.has(d.sessionId) }); };
  W.tasks = { binds: [], notes: [], bind(id, k) { this.binds.push([id, k]); if (id !== 'T-1-x') throw new Error('task not found'); return { id, sessions: [k] }; }, addProgress(id, p) { this.notes.push([id, p]); } };
  W.ge = { calls: [], invite(o) { this.calls.push(o); return { ok: true, added: o.members }; } };
  W.ops = OPS.forDeps({ handleCreate: W.handleCreate, spendGuard: W.spendGuard, activeSessions, getSessionKey: W.getSessionKey, rename: W.rename, endSession: W.endSession, tasks: W.tasks, groupsEngine: () => W.ge, specTables: () => TABLES, WS_OPEN: 1 });
  return W;
}

console.log('② the seams over fake deps');
{
  const W = world();
  const ws = { _actBy: 'human:abc', send() { } }, att = new Set(), data = { type: 'create', backend: 'claude', mode: 'chat', cwd: '/x', reqId: 'r1', resumeId: 'keep-me' };
  await W.ops.openConversation(data, { kind: 'human', actBy: ws._actBy }, { ws, attachedSessions: att });
  ok(W.lastFrame === data && W.lastSocket === ws && W.log.length === 1 && W.log[0][3] === 'ws', "a ws caller: ITS handler with ITS frame, ITS socket and ITS attached set — no judging, no spend call (the owner's dialog, byte-identical; a resume field is the owner's to send)", W.log);
}
for (const kind of [{ kind: 'human', actBy: 'human:abc' }, { kind: 'agent', cid: 'c1' }]) {
  const W = world();
  const r = await W.ops.openConversation(MKWORKER, kind);
  ok(r.code === 'needs_a_window' && W.log.length === 0, `no window, a ${kind.kind} caller: refused needs_a_window — nothing spawns, nothing is charged (the door is an automation key's)`, r);
}
{
  const W = world();
  const r = await W.ops.openConversation(MKWORKER, AUTO);
  ok(gateOf(r.ok) && gateOf(/^sess-9-/.test(r.sessionId)) && r.pending === true && r.claudeSessionId === null && r.billing.accountId === 'pool-000000000100', 'an automation opens: the ids come back, `pending` until its CLI reports the conversation id', r);
  ok(JSON.stringify(W.log.map((l) => l[0])) === JSON.stringify(['authorize', 'create', 'note']) && W.log[0][1] === 'automation-open' && W.log[0][2] === 'automation:ak1' && W.log[2][2] === 'h1',
    'the spend guard is asked FIRST (reason automation-open, the identity automation:<key>), the create runs, the hold is NOTED', W.log);
  ok(W.lastFrame.type === 'create' && gateOf(W.lastFrame.reqId.startsWith('auto-')) && W.lastFrame.cols === 120 && W.lastFrame.rows === 30 && W.lastFrame.permissionMode === 'bypassPermissions' && W.lastFrame.spawnOriginHint.effort === 'chosen' && !('resumeId' in W.lastFrame) && W.lastFrame.sessionName === MKWORKER.name && !('name' in W.lastFrame),
    "the handler gets the frame the owner's dialog would send for the same choices (a reqId, 120×30, the judged fields only)", W.lastFrame);
  const s = W.activeSessions.get(r.sessionId);
  ok(W.lastSocket._headless === true && W.lastSocket._actBy === 'agent:claude:c0ffee' && W.afterCreatedClients === 0 && s.clients.size === 0,
    "the HEADLESS sink: its device acts name the calling conversation; it left the session's clients the moment `created` arrived (what the session prints next reaches no sink)", { actBy: W.lastSocket._actBy, after: W.afterCreatedClients });
  s.claudeSessionId = s.backendSessionId = 'aa11';
  const st = W.ops.conversationStatus({ webuiId: r.sessionId });
  ok(gateOf(st.ok) && st.sessionKey === 'claude:aa11' && st.pending === false && W.ops.conversationStatus({ webuiId: 'sess-0-0' }).code === 'not_found', 'conversationStatus: the conversation id once reported (pending → claude:<id>); a gone one is not_found', st);
}
{
  const W = world({ guard: 'refuse' });
  const r = await W.ops.openConversation(MKWORKER, AUTO);
  ok(r.code === 'spend_refused' && r.bucket === 'hour-cap' && r.retryAfter === 1234 && W.log.length === 1 && W.log[0][0] === 'authorize', 'a spend refusal: spend_refused NAMING the bucket — the create never ran', r);
}
{
  const W = world({ create: 'error' });
  const r = await W.ops.openConversation(MKWORKER, AUTO);
  ok(r.code === 'create_failed' && gateOf(/Unknown backend/.test(r.why)) && JSON.stringify(W.log.map((l) => l[0])) === JSON.stringify(['authorize', 'create', 'release']), "the handler's first refusal (it carries no reqId) is the answer, by name; the hold is RELEASED, never noted", { r, log: W.log });
}
{
  const W = world({ create: 'throw' });
  let threw = null; try { await W.ops.openConversation(MKWORKER, AUTO); } catch (e) { threw = e.message; }
  const W2 = world({ create: 'silent' });
  const r2 = await W2.ops.openConversation(MKWORKER, AUTO);
  ok((threw === null) && gateOf(W.log.some((l) => l[0] === 'release')) && r2.code === 'no_answer' && verdictOf(W2.log.some((l) => l[0] === 'release')), 'a handler that throws or ends silently: a named refusal (create_threw / no_answer), the hold released', { log: W.log, r2 });
}
{
  const W = world();
  const r1 = await W.ops.openConversation({ ...MKWORKER, resumeId: 'x' }, AUTO);
  const r2 = await W.ops.openConversation(MKWORKER, { kind: 'automation', key: 'ak1' });
  const W3 = world(); const ops3 = OPS.forDeps({ handleCreate: W3.handleCreate, activeSessions: W3.activeSessions, specTables: () => TABLES, spendGuard: undefined });
  const r3 = await ops3.openConversation(MKWORKER, AUTO);
  ok(r1.code === 'unknown_field' && r2.code === 'bad_by' && W.log.length === 0 && r3.code === 'spend_refused' && r3.bucket === 'no-guard' && W3.log.length === 0, 'a refused spec / caller, or no spend guard wired: nothing is charged and nothing spawns (fail closed)', { r1, r2, r3 });
}
{
  const W = world();
  await W.ops.openConversation(MKWORKER, AUTO); const id = [...W.activeSessions.keys()][0];
  const frame = { type: 'rename-session', webuiId: id, name: ' n ' };
  const a = W.ops.renameConversation(frame, frame.name, { kind: 'human', actBy: 'human:abc' });
  ok(W.renames[0] === frame && verdictOf(a.ok), "rename, the owner's frame: the body gets THAT frame object (byte-identical — it reads webuiId / sessionKey / backendSessionId / name)");
  const b = W.ops.renameConversation({ webuiId: id }, '  worker one ', AUTO);
  const c = W.ops.renameConversation({ webuiId: 'sess-0-0' }, 'x', AUTO);
  const d = W.ops.renameConversation({ webuiId: id }, 'n'.repeat(61), AUTO);
  ok(gateOf(b.ok) && W.renames[1].name === 'worker one' && c.code === 'not_found' && d.code === 'bad_name' && W.renames.length === 2, "rename, an automation: the target and the name judged first (trimmed, ≤ 60), a conversation that is not live is named — the body never runs for a refusal", { b, c, d });
  const replies = [];
  await W.ops.endConversation({ type: 'kill', sessionId: id }, { kind: 'human', actBy: 'human:abc' }, { reply: (m) => replies.push(m) });
  ok(W.ends[0].d.type === 'kill' && W.ends[0].actBy === 'human:abc' && replies[0].type === 'killed', "end, the owner's frame: the body gets the frame, the reply and the sign-in's subject (ws._actBy)");
  W.activeSessions.get(id).backendSessionId = 'bb22';
  const e = await W.ops.endConversation({ sessionKey: 'claude:bb22' }, AUTO);
  const f = await W.ops.endConversation({ sessionKey: 'claude:none' }, AUTO);
  ok(gateOf(e.ok) && e.sessionId === id && W.ends[1].d.sessionId === id && W.ends[1].actBy === 'agent:claude:c0ffee' && f.code === 'not_found', "end, an automation: its sessionKey resolved to the live session, the teardown's device acts name the calling conversation; a gone one is not_found", { e, f, actBy: W.ends[1].actBy });
}
{
  const W = world();
  const t = W.ops.bindConversation({ sessionKey: undefined }, 'T-1-x', { kind: 'human' });
  ok(t.id === 'T-1-x' && W.tasks.binds.length === 1 && W.tasks.binds[0][0] === 'T-1-x' && W.tasks.binds[0][1] === undefined && W.tasks.notes.length === 0, "bind, the owner's route: the request's own sessionKey reaches the store as given (an undefined one too — the store's refusal is the answer)", W.tasks.binds);
  let thrown = null; try { W.ops.bindConversation({ sessionKey: 'claude:aa' }, 'T-nope', { kind: 'human' }); } catch (e) { thrown = e.message; }
  ok(thrown === 'task not found', "…and the store's own error surfaces unchanged (the routes map it as before: 404 / 400)");
  await W.ops.openConversation(MKWORKER, AUTO); const id = [...W.activeSessions.keys()][0];
  let pend = null; try { W.ops.bindConversation({ webuiId: id }, 'T-1-x', AUTO); } catch (e) { pend = e.code; }
  W.activeSessions.get(id).backendSessionId = 'cc33'; W.activeSessions.get(id).claudeSessionId = 'cc33';
  W.ops.bindConversation({ webuiId: id }, 'T-1-x', AUTO, { note: '[automation] bound', noteSession: 'claude:c0ffee' });
  ok(pend === 'pending' && JSON.stringify(W.tasks.binds.at(-1)) === JSON.stringify(['T-1-x', 'claude:cc33']) && W.tasks.notes.length === 1 && W.tasks.notes[0][1].session === 'claude:c0ffee', "bind by webui id: `pending` until the conversation reported its id, then its claude:<id>; the caller's note is ONE activity line", W.tasks);
}
{
  const W = world();
  const own = { context: 'ctx', quiet: true, mayWake: 2, consent: 'yes' };
  await W.ops.inviteToGroup('g-1', ['a', 'b'], { kind: 'agent', cid: 'c1' }, { ge: W.ge, ...own });
  ok(JSON.stringify(W.ge.calls[0]) === JSON.stringify({ by: 'c1', group: 'g-1', members: ['a', 'b'], context: 'ctx', quiet: true, mayWake: 2, consent: 'yes' }), "invite, an agent's own route: its engine and options pass through exactly as the route built them (byte-identical)", W.ge.calls[0]);
  const r = await W.ops.inviteToGroup('g-1', ['claude:aa11'], AUTO, { quiet: true });
  const r2 = await W.ops.inviteToGroup('g-1', [], AUTO);
  const r3 = await W.ops.inviteToGroup('g-1', ['x'], { kind: 'automation', key: 'ak1', subject: 'external' });
  ok(gateOf(r.ok) && W.ge.calls[1].by === 'c0ffee' && JSON.stringify(W.ge.calls[1].members) === JSON.stringify(['aa11']) && r2.code === 'bad_member' && r3.code === 'bad_by' && W.ge.calls.length === 2,
    "invite, an automation: the provided engine, the inviter = the calling conversation, a sessionKey member → its id; no member / no conversation behind the key ⇒ refused by name", { r, r2, r3 });
}
{
  const A = world(), B = world();
  await A.ops.openConversation({ type: 'create' }, { kind: 'human' }, { ws: { send() { } }, attachedSessions: new Set() });
  ok(A.log.length === 1 && B.log.length === 0, 'two server instances (forDeps): a socket of one never reaches the other\'s handler');
  const shared = OPS.provide({ zzTest: 1 });
  ok(shared.zzTest === 1 && typeof OPS.openConversation === 'function' && typeof OPS.bindConversation === 'function', 'provide() merges an owner\'s parts into the shared seams (the routes, the automation engine)');
}

console.log('③ the wiring pins');
{
  const wh = read('src/ws-handler.js'), srv = read('server.js'), ar = read('src/agent-routes.js'), tgw = read('src/server/task-groups-wiring.js'); // tgw: the Task Groups' routes, «make room» 2026-11-17: moved whole out of server.js
  ok(gateOf(/case 'create': \{\n\s+await convOps\.openConversation\(data, byOfWs\(ws\), \{ ws, attachedSessions \}\);/.test(wh))
    && gateOf(/case 'rename-session': \{\n\s+convOps\.renameConversation\(data, data\.name, byOfWs\(ws\)\);/.test(wh))
    && verdictOf(/case 'kill': \{\n\s+if \(pressedOnLeft\(data\)\) break;\n\s+await convOps\.endConversation\(data, byOfWs\(ws\), \{ reply: \(m\) => ws\.send\(JSON\.stringify\(m\)\) \}\);/.test(wh)), 'the three ws cases call the seams (create / rename-session / kill)');
  const co = read('src/server/conversation-ops.js');
  const rb = co.slice(co.indexOf('function renameSession(deps, data) {'), co.indexOf('let shared = {};') > co.indexOf('function renameSession(') ? co.indexOf('let shared = {};') : co.indexOf('/** The harness registry'));
  const kb = wh.slice(wh.indexOf('  const endSessionBody = async (data, { reply, actBy, endTree = false, keepFiles = false } = {}) => {'), wh.indexOf('  const byOfWs = '));   // B-c134 cure: + endTree (an end that asks for its background tree); r11718 U2: + keepFiles (a move's end hands the wrapper's files to its judge)
  ok(rb.length > 1500 && gateOf(/if \(trimmedName\) \{ const key = getSessionKey\(session\); if \(key && typeof setCustomName === 'function'\) \{ try \{ setCustomName\(key, trimmedName\);/.test(rb)) && gateOf(/\n  CALLED\.settled\(session, targetId\);/.test(rb)) && gateOf(/if \(!targetId\) return \{ ok: false, code: 'not_found' \};/.test(rb)) && !/\bws\./.test(rb) && !/const trimmedName/.test(wh)
    && verdictOf(/rename: \(data\) => ConversationOps\.renameSession\(\{ activeSessions, setCustomName, writeSessionMeta, readSessionMeta, broadcastActiveSessions, getSessionKey \}, data\),/.test(wh)),
    "the rename body is conversation-ops' renameSession (L1 moved it there whole — its customNames marker kept, no socket in it); the ws handler provides it bound to its ctx as `rename`");
  ok(kb.length > 5000 && !/\bws\./.test(kb) && gateOf(/reply\(\{ type: 'killed', sessionId: requestedKillId, resolvedId: data\.sessionId, ok: true, \.\.\.doubt \}\)/.test(kb)) && gateOf(/by: actBy \|\| 'system:session-end'/.test(kb)) && verdictOf(/data\.sessionId = eid; break/.test(kb)),
    "the kill body: no requester socket left in it (reply / actBy), its stale-id fallback kept verbatim");
  ok(gateOf(/ConversationOps\.provide\(convOpsOwn\);/.test(wh)) && gateOf(/const convOps = ConversationOps\.forDeps\(convOpsOwn\);/.test(wh)) && (wh.match(/^const ConversationOps = require\('\.\/server\/conversation-ops\.js'\);/gm) || []).length === 1
    && [...wh.matchAll(/require\('\.\/server\/conversation-ops\.js'\)(\.\w+)?/g)].every((m) => m[1] === undefined || ['.handPick', '.handLocked'].includes(m[1])), 'ws-handler provides its create / rename / end to the shared seams (one binding; the set-model case, which three suites run on its own, loads the hand change itself) and binds its own instance');
  ok(gateOf(/convOps\.provide\(\{ tasks, spendGuard, membersLanded: \(\) => taskFanout\.flush\(\) \}\);/.test(tgw)) && gateOf(/const task = convOps\.bindConversation\(\{ sessionKey: p\.key \}, req\.params\.id, \{ kind: p\.bearer \? 'agent' : 'human',/.test(tgw)) && !/tasks\.bind\(req\.params\.id/.test(srv + tgw) && verdictOf(/task-groups-wiring\.js'\)\.mountRoutes\(\{[^}\n]*\bspendGuard \}\)/.test(srv)), "server.js: the owner's bind route calls the seam; the task store and THE spend guard are provided (the routes are src/server/task-groups-wiring.js mountRoutes, server.js hands it spendGuard)");
  ok(gateOf(/convOps\.forDeps\(\{ tasks \}\)\.bindConversation\(\{ sessionKey: sk \}, bind\.id,/.test(ar)) && gateOf(/r = await convOps\.inviteToGroup\(b\.group, members, \{ kind: 'agent', cid: c\.cid \}, \{ ge: c\.ge,/.test(ar)) && gateOf(/convOps\.provide\(\{ groupsEngine \}\);/.test(ar)) && !/c\.ge\.invite\(/.test(ar), "agent-routes: the manager's bind and an agent's group invite call the seams; the groups engine is provided");
  ok((read('src/server/conversation-ops.js').match(/\bcreateHeadless\s*\(/g) || []).length === 1, 'conversation-ops holds ONE headless-create call (the spend census row `headless-open` — test-spend-paths)');
}

console.log("④ data/bin/vibespace-api — the typed verbs (L1's keys / call / audit kept)");
{
  const CLI = path.join(ROOT, 'data/bin/vibespace-api');
  const C = require(CLI);
  const v = (argv) => { const r = C.typed(argv); return r.error ? 'ERR' : `${r.verb} ${JSON.stringify(r.args)}${r.key ? ' key=' + r.key : ''}`; };
  ok(v(['conversations', 'open', '--cwd', '/var/tmp/vibespace-lanes', '--name', 'lane foo', '--model', 'opus', '--effort', 'xhigh', '--permission', 'bypassPermissions', '--task', 'T-260101-example-tasks', '--pool', 'pool-000000000100', '--key', 'dispatch'])
    === 'conversations.open {"cwd":"/var/tmp/vibespace-lanes","name":"lane foo","model":"opus","effort":"xhigh","permission":"bypassPermissions","task":"T-260101-example-tasks","pool":"pool-000000000100"} key=dispatch', "conversations open: the flags → the door's own argument names (L1's SCOPES), --key picks a key");
  ok(v(['conversations', 'rename', 'sess-3-17', 'worker one']) === 'conversations.rename {"target":"sess-3-17","name":"worker one"}' && v(['conversations', 'bind', 'claude:aa11', 'T-1-x']) === 'conversations.bind {"target":"claude:aa11","task":"T-1-x"}'
    && v(['conversations', 'end', 'aa11']) === 'conversations.end {"target":"aa11"}' && v(['conversations', 'status', 'sess-3-17']) === 'conversations.status {"target":"sess-3-17"}' && v(['groups', 'invite', 'g-1', 'claude:bb']) === 'groups.invite {"group":"g-1","target":"claude:bb"}',
    'rename / bind / end / status / groups invite: positionals in order (a conversation id, <backend>:<id> or sess-…)');
  ok(verdictOf(['conversations open', 'conversations open --cwd /x stray', 'conversations open --cwd /x --bogus 1', 'conversations rename sess-1 two words', 'groups invite g-1', 'conversations status', 'conversations frob', 'conversations end sess-1 --name x', 'conversations open --cwd /x --cwd /y'].every((a) => v(a.split(' ')) === 'ERR')),
    'a stray word, an unknown or misplaced flag, a missing argument, a flag twice: refused by name');
  const hits = [];
  let mode = 'door';
  const srv = http.createServer((q, s) => {
    let body = ''; q.on('data', (c) => { body += c; }); q.on('end', () => {
      hits.push({ m: q.method, u: q.url, auth: q.headers.authorization, body });
      const J = (st, o) => { s.writeHead(st, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
      if (mode === 'door') return J(200, { ok: true, keyId: 'ak-000000000001', key: 'dispatch', verb: 'conversations.open', result: { ok: true, sessionId: 'sess-5-1', claudeSessionId: null, sessionKey: null, pending: true } });
      if (mode === 'locked') return J(423, { ok: false, code: 'vault_locked', error: 'the vault is locked' });
      return J(429, { ok: false, code: 'spend_refused', bucket: 'hour-cap', error: 'spend_refused: automation key «dispatch» has spent 6 unattended turns this hour (cap 6)' });
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const API = `http://127.0.0.1:${srv.address().port}`;
  const run = (args, env = {}) => new Promise((res) => {
    const c = spawn(process.execPath, [CLI, ...args], { env: { PATH: process.env.PATH, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: 'vsst_test', ...env } });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    c.on('close', (code) => res({ code, out, err }));
  });
  const a = await run(['conversations', 'open', '--cwd', '/x', '--name', 'w', '--key', 'dispatch']);
  let printed = null; try { printed = JSON.parse(a.out); } catch { printed = null; }
  ok(a.code === 0 && gateOf(printed) && printed.sessionId === 'sess-5-1' && printed.pending === true && printed.key === 'dispatch' && hits.length === 1 && hits[0].m === 'POST' && hits[0].u === '/api/agent/automation/conversations.open?key=dispatch' && hits[0].auth === 'Bearer vsst_test' && JSON.parse(hits[0].body).name === 'w',
    "ONE POST to /api/agent/automation/<verb>?key= carrying only the session's own token; the answer printed as JSON (the ids, pending)", { a, hits });
  mode = 'locked'; const b = await run(['conversations', 'end', 'sess-1']);
  mode = 'spend'; const c = await run(['conversations', 'open', '--cwd', '/x']);
  const d = await run(['conversations', 'open', '--cwd', '/x', 'stray']);
  ok(b.code === 3 && gateOf(/vault_locked/.test(b.err)) && c.code === 1 && gateOf(/spend_refused/.test(c.err)) && d.code === 2 && hits.length === 3, "the lock exits 3 (L1's), a refusal names its code (exit 1), a usage error sends NOTHING (exit 2)", { b: b.code, c: c.code, d: d.code, hits: hits.length });
  srv.close();
}

console.log('⑤ MUTANTS (patched copies outside the tree)');
{
  const src = read('src/server/conversation-ops.js');
  const mut = (name, from, to) => {
    const dir = scratch('convops-mut-' + name); // ended at exit (scratch.mjs)
    fs.mkdirSync(path.join(dir, 'src', 'server'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'src/conversation-spec.js'), path.join(dir, 'src/conversation-spec.js'));
    fs.copyFileSync(path.join(ROOT, 'src/task-membership.js'), path.join(dir, 'src/task-membership.js')); // PURE (lane open-task-binds): the birth bind's verdict
    // B-ef83 unit 2's door (主开发 r4696): the module asks THE ONE DOOR for a spend verdict's words, and the door asks the authorizer (PURE)
    // 主开发 r15027: what a run had when it ended is noted here (PURE src/resume-continuity.js reads it off)
    for (const f of ['src/start-ticks.js' /* row B-604a: what a person ticked, as task-membership reads it */, 'src/spend-words.js', 'src/spend-authorizer.js', 'src/model-providers.js' /* the spec's one import (r15085) */, 'src/resume-continuity.js', 'src/session-name.js' /* row B-333c: what a record says that it is called by itself */, 'src/provider-ids.js' /* its one import that is not in here yet (row B-206b) */, 'src/stated-picks.js', 'src/saved-mode.js', 'src/claude-lock-capture.js' /* row B-34bd: whose id a fork shows */, 'src/claude-lock-rule.js' /* row B-8656: its rule */, 'src/server/claude-there.js' /* …and who asks a paired machine by it */, 'src/window-conversation.js' /* row B-8c35: what that one hands on */, 'src/new-session-spec.js' /* PURE, row B-5418: the Task Groups a start names */, 'src/caller-facts.js', 'src/grant-model.js', 'src/window-standing.js', 'src/window-reach.js', 'src/desktop-pin.js' /* row B-f7b2: who a target is, and the names its window carries */]) fs.copyFileSync(path.join(ROOT, f), path.join(dir, f));
    fs.writeFileSync(path.join(dir, 'src/server/spend-guard.js'), `module.exports = require(${JSON.stringify(path.join(ROOT, 'src/server/spend-guard.js'))});\n`);   // B-574d: the wait for the ledger's landing is the tree's own
    for (const f of ['src/server/called.js', 'src/server/who-acts.js', 'src/server/trail.js', 'src/server/mode-notes.js', 'src/trail.js']) fs.writeFileSync(path.join(dir, f), `module.exports = require(${JSON.stringify(path.join(ROOT, f))});\n`);   // the book of decisions: whose start it was
    fs.writeFileSync(path.join(dir, 'src/server/hand-mode.js'), `module.exports = require(${JSON.stringify(path.join(ROOT, 'src/server/hand-mode.js'))});\n`);   // row B-4e07: which of two modes is the stricter
    fs.writeFileSync(path.join(dir, 'src/backend-caps.js'), 'module.exports = { capsOf: () => ({}) };\n'); // the rename body's one import
    // B-0d3e: the anchor judged BY NAME — a moved or doubled anchor is a red row naming it and the file (then «anchor missing»:
    // the mutant's own leg below reds too, nothing crashes)
    const n = src.split(from).length - 1;
    if (n !== 1) { ok(false, `ANCHOR (${name}, src/server/conversation-ops.js): ${JSON.stringify(from).slice(0, 100)} — found ${n} times, one meant: the mutant builds nothing`); return { dir, missing: true }; }
    fs.writeFileSync(path.join(dir, 'src/server/conversation-ops.js'), editAnchor(src, from, to, "src/server/conversation-ops.js"));
    return { dir, M: require(path.join(dir, 'src/server/conversation-ops.js')) };
  };
  const gateLine = "    const askSpend = () => spendGuard.authorize({ reason: 'automation-open', identity, sessionName: v.spec.name || null });\n    const g = await require('./spend-guard.js').askAtLandings(askSpend);\n";   // B-574d: the ask, again at the ledger's landing alone
  const late = mut('late-gate', gateLine + "    if (!g || !g.ok) return refusal(", "    await D().handleCreate({ send() {}, _headless: true }, { type: 'create', cwd: '/early' }, new Set());\n" + gateLine + "    if (!g || !g.ok) return refusal(");
  const detach = mut('no-detach', "try { if (s && s.clients && typeof s.clients.delete === 'function') s.clients.delete(sink); } catch { }", '/* left attached */');
  const runs = [];
  for (const m of [late, detach]) {
    if (m.missing) { runs.push('anchor missing'); continue; }
    const W = world({ guard: 'refuse' });
    const W2 = world();
    const ops = m.M.forDeps({ handleCreate: W.handleCreate, spendGuard: W.spendGuard, activeSessions: W.activeSessions, getSessionKey: W.getSessionKey, specTables: () => TABLES });
    const ops2 = m.M.forDeps({ handleCreate: W2.handleCreate, spendGuard: W2.spendGuard, activeSessions: W2.activeSessions, getSessionKey: W2.getSessionKey, specTables: () => TABLES });
    await ops.openConversation(MKWORKER, AUTO); const r2 = await ops2.openConversation(MKWORKER, AUTO);
    const spawnedOnRefusal = W.log.some((l) => l[0] === 'create');
    const leftAttached = r2.ok && W2.activeSessions.get(r2.sessionId).clients.size === 1;
    runs.push({ spawnedOnRefusal, leftAttached });
  }
  ok(runs[0] && runs[0].spawnedOnRefusal === true && runs[0].leftAttached === false, 'MUTANT: the spend gate after a spawn ⇒ a refused key still spawned (the order leg above is RED for it)', runs[0]);
  ok(runs[1] && runs[1].spawnedOnRefusal === false && runs[1].leftAttached === true, 'MUTANT: the sink never detached ⇒ it stays the session\'s client (the detach leg above is RED for it)', runs[1]);
  // B-4373 unit B cure (主开发 r7105 leg 3): THE ROAD THAT MARKS A CREATE AS NOBODY'S PRESS — an automation's open hands the create
  // `unattended: true` (ws-create's one reader: a pool whose every account is at its limit refuses it by name), set AFTER the spec's
  // own fields, so no spec can unset it; its red: a copy without it hands a frame with no mark
  {
    const W = world(), Wu = world(), Wr = world();
    await W.ops.openConversation(MKWORKER, AUTO);
    const ru = await Wu.ops.openConversation({ ...MKWORKER, unattended: false }, AUTO);
    const noMark = mut('no-unattended', "createHeadless(v.spec, b.by, birthBy, { unattended: true, modeNamed, pick, mayFolder, asksEach, judgedOn })", "createHeadless(v.spec, b.by, birthBy, { modeNamed, pick, mayFolder, asksEach, judgedOn })");   // B-4373 unit C: the mark is named at its caller (the open), so the red drops it THERE — stale-pins: kept (the RED plants back the call without it)
    let red = 'not built';
    if (!noMark.missing) { const ops = noMark.M.forDeps({ handleCreate: Wr.handleCreate, spendGuard: Wr.spendGuard, activeSessions: Wr.activeSessions, getSessionKey: Wr.getSessionKey, specTables: () => TABLES }); await ops.openConversation(MKWORKER, AUTO); red = Wr.lastFrame ? Wr.lastFrame.unattended : 'no frame'; }
    ok(!!W.lastFrame && W.lastFrame.unattended === true, "B-4373 unit B cure (r7105 leg 3): an automation's open hands the create unattended:true — the one place ws-create reads «nobody pressed»", W.lastFrame && W.lastFrame.unattended);
    ok(!ru.ok || (!!Wu.lastFrame && Wu.lastFrame.unattended === true), '…a spec that says unattended:false cannot unset it (refused, or the frame still carries the mark)', { ok: ru.ok, code: ru.code, mark: Wu.lastFrame && Wu.lastFrame.unattended });
    ok(red === undefined, 'RED (leg 3): a copy of conversation-ops without it hands a frame with no mark — ws-create would start the conversation on an account at its limit', red);
    // B-4373 unit C (主开发 r7362 — unit B's should): THE MARK IS NAMED AT ITS CALLER — the headless helper marks nothing by itself (a later
    // caller that is a person's attended road inherits no refusal); the automation key's open names it
    const CO = fs.readFileSync(path.resolve('src/server/conversation-ops.js'), 'utf8');
    ok(CO.includes('  const createHeadless = async (spec, by, birthBy = null, { unattended = false, modeNamed = true, pick = null, mayFolder = false, asksEach = false, judgedOn = null } = {}) => {') && CO.includes('reqId, ...(unattended ? { unattended: true } : {}) };')
      && (CO.match(/createHeadless\(v\.spec, b\.by, birthBy, \{ unattended: true, modeNamed, pick, mayFolder, asksEach, judgedOn \}\)/g) || []).length === 1, 'B-4373 unit C (r7362): «nobody pressed» is named at the automation key\'s open — the headless helper\'s own default marks nothing');
  }
}

console.log('⑥ THE WIRED AUTOMATION VERBS (automationVerbs — the engine\'s `verbs`)');
{
  const W = world({ conv: null });
  const opsW = W.ops;
  const caller = { conversationId: 'c0ffee', sessionKey: 'claude:c0ffee', name: 'coordinator', groups: ['T-1-x'] };
  W.activeSessions.set('sess-0-9', { name: 'coordinator', backend: 'claude', backendSessionId: 'c0ffee', claudeSessionId: 'c0ffee', clients: new Map() });
  W.activeSessions.set('sess-0-8', { name: 'stranger', backend: 'claude', backendSessionId: 'dd44', claudeSessionId: 'dd44', clients: new Map() });
  let ticks = 0;
  // lane end-obeys-verdict (majordomo piece 3): the end verb asks THE verdict over the list builder's row — an idle chat conversation here
  const IDLE_ROW = { turn: 'idle', background: [], heldPrompts: 0, asks: 0, goal: 'none', continue: { armed: false }, timers: 'none-seen', browser: null, handover: false, jobs: { running: 0, schedules: 0, nextFireAt: null, items: [] } };
  const listFacts = { rowOf: () => require(path.join(ROOT, 'src/conversation-facts.js')).shapeRow({ ...IDLE_ROW }) };
  const V = OPS.automationVerbs({ activeSessions: W.activeSessions, groupsOf: () => [], ops: opsW, waitMs: 2000, listFacts, sleep: async () => { ticks++; if (ticks === 3) for (const s of W.activeSessions.values()) if (!s.backendSessionId) { s.backendSessionId = s.claudeSessionId = 'ee55'; } } });
  // the engine's reach (ONE PURE rule — src/automation-keys.js reachVerdict): the caller itself, or what the key OPENED (the engine's
  // store rows stand in here as `opened`; test-automation-keys ⑰ proves the real store across a restart)
  const opened = new Set();
  const reachSelf = (t) => (t.conversationId === 'c0ffee' || opened.has(t.webuiId) || opened.has(t.conversationId) ? { ok: true, by: t.conversationId === 'c0ffee' ? 'self' : 'opener' } : { ok: false, code: 'not_granted', why: 'the key did not open that conversation and its grant reaches only what it opened' });
  const ctx = { caller, keyId: 'ak-000000000001', reach: reachSelf, identity: 'automation:ak-000000000001' };
  const o = await V['conversations.open']({ cwd: '/var/tmp/vibespace-lanes', name: 'worker', model: 'opus', effort: 'xhigh', permission: 'bypassPermissions', task: 'T-1-x', pool: 'pool-000000000101' }, ctx);
  ok(gateOf(o.ok) && o.claudeSessionId === 'ee55' && o.sessionKey === 'claude:ee55' && o.pending === false && ticks === 3 && W.lastFrame.permissionMode === 'bypassPermissions' && W.lastFrame.taskId === 'T-1-x' && W.lastFrame.accountId === 'pool-000000000101' && W.log[0][2] === 'automation:ak-000000000001',
    "open: the door's arguments → the spec (permission → permissionMode, task → taskId, pool → accountId), charged to the key, and it WAITS for the conversation id", { o, ticks });
  const id = o.sessionId;
  opened.add(id);
  OPS.provide({ rename: W.rename }); // the rename verb reaches L1's body through the shared `rename` the ws handler provides
  const st = V['conversations.status']({ target: id }, ctx);
  const rn = V['conversations.rename']({ target: id, name: 'worker one' }, ctx);
  ok(gateOf(st.ok) && st.sessionKey === 'claude:ee55' && gateOf(rn.ok) && rn.target === 'ee55' && W.renames.at(-1).webuiId === id, 'a conversation THIS key opened is within its reach (status, rename) — no grant of its own needed (the engine\'s opened row answers the ONE rule)', { st, rn });
  const other = { ...ctx, keyId: 'ak-000000000002', reach: () => ({ ok: false, code: 'not_granted', why: 'another key' }) };
  ok(V['conversations.rename']({ target: id, name: 'x' }, other).code === 'not_granted' && V['conversations.end']({ target: 'dd44' }, ctx) instanceof Promise, 'another key does not reach it; a stranger conversation needs a grant');
  const strangerEnd = await V['conversations.end']({ target: 'dd44' }, ctx);
  ok(strangerEnd.code === 'not_granted' && !W.ends.some((e) => e.d.sessionId === 'sess-0-8'), 'end on a conversation the key does not reach ⇒ not_granted, nothing ended', strangerEnd);
  // row B-f7b2: a copy whose own conversation nobody can ever tell (a terminal on a paired machine) has its page's name alone: by that it is found, and is the caller's own row in the list
  { const copyM = (tag, a, b) => { const dir = scratch('convops-copy-' + tag); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'conversation-ops.js'); fs.writeFileSync(f, editAnchor(read('src/server/conversation-ops.js'), a, b, 'src/server/conversation-ops.js').replace(/require\('(\.\.?\/[^']+)'\)/g, (m, p) => `require(${JSON.stringify(path.join(ROOT, 'src/server', p))})`)); return require(f); };
    const live = new Map([['sess-0-6', { name: 'copy there', backend: 'claude', mode: 'terminal', host: 'box-1', _forkRequested: true, _forkSourceId: 'dd44', claudeSessionId: 'dd44', backendSessionId: 'dd44', clients: new Map() }], ['sess-0-5', { name: 'its source', backend: 'claude', mode: 'chat', claudeSessionId: 'dd44', backendSessionId: 'dd44', clients: new Map() }]]);
    const rowIn = (id, key) => ({ ...require(path.join(ROOT, 'src/conversation-facts.js')).shapeRow({ ...IDLE_ROW }), id, key, state: 'running', groups: [] }), snap = { conversations: [rowIn('sess-0-6', null), rowIn('sess-0-5', 'claude:dd44')] };
    const by = { caller: { conversationId: 'webui:sess-0-6', sessionKey: 'webui:sess-0-6', name: 'copy there', groups: [] }, keyId: 'ak-000000000001', reach: (t) => ({ ok: t.webuiId === 'sess-0-6', code: 'not_granted', why: 'made up' }), identity: 'automation:ak-000000000001' };
    const ask = async (M) => { const v = M.automationVerbs({ activeSessions: live, ops: { ...opsW, conversationStatus: ({ webuiId }) => ({ ok: live.has(webuiId) }) }, groupsOf: () => [], listFacts: { ...listFacts, list: async () => JSON.parse(JSON.stringify(snap)) } }); const st = v['conversations.status']({ target: 'webui:sess-0-6' }, by), l = await v['conversations.list']({}, by); return [st.ok ? 'found' : st.code, ((l && l.conversations) || []).map((r) => `${r.id}${r.self ? ' self' : ''}`).join() || (l && l.code) || 'none', l && l.beyondReach !== undefined ? l.beyondReach : l && l.beyond].join(' | '); };
    const got = [await ask(OPS), await ask(copyM('unfound', "if (t.startsWith('webui:') && activeSessions.has(t.slice(6))) return", 'if (false) return')), await ask(copyM('no-self', 'const self = r.key ? r.key === selfKey : !!r.id && `webui:${r.id}` === selfKey;', 'const self = !!r.key && r.key === selfKey;'))];
    ok(got[0].startsWith('found | sess-0-6 self |') && got[1].startsWith('not_found | sess-0-6 self |') && got[2].startsWith('found | sess-0-6 |'), 'a copy on a paired machine, known by its page\'s name for good: found by that name, and marked as the caller\'s own in the list, its source\'s row beside it out of its reach. RED: not found by it; its own row unmarked', got); }
  const bd = await V['conversations.bind']({ target: id, task: 'T-1-x' }, ctx);   // async (the deferred-save census): «bound» once the store holds it
  const bdOut = await V['conversations.bind']({ target: id, task: 'T-other' }, ctx);
  ok(gateOf(bd.ok) && JSON.stringify(W.tasks.binds.at(-1)) === JSON.stringify(['T-1-x', 'claude:ee55']) && gateOf(/\[automation\] session ee55 bound by coordinator \(key ak-000000000001\)/.test(W.tasks.notes.at(-1)[1].note)) && bdOut.code === 'not_granted',
    "bind: into the CALLER's own Task Group (one activity line names it and the key); another Task Group ⇒ not_granted", { bd, bdOut });
  const iv = await V['groups.invite']({ group: 'g-1', target: id }, ctx);
  ok(gateOf(iv.ok) && W.ge.calls.at(-1).by === 'c0ffee' && JSON.stringify(W.ge.calls.at(-1).members) === JSON.stringify(['ee55']) && W.ge.calls.at(-1).quiet === true, 'invite: the caller invites the conversation\'s id, QUIETLY (no wake — a billed turn of its own)', W.ge.calls.at(-1));
  W.activeSessions.set('sess-0-7', { name: 'young', backend: 'claude', backendSessionId: null, claudeSessionId: null, clients: new Map() });
  const denied = await V['groups.invite']({ group: 'g-1', target: 'sess-0-7' }, { ...ctx, reach: () => ({ ok: false, code: 'not_granted' }) });
  const young = await V['groups.invite']({ group: 'g-1', target: 'sess-0-7' }, { ...ctx, reach: () => ({ ok: true, by: 'grant' }) });
  ok(denied.code === 'not_granted' && young.code === 'pending' && W.ge.calls.length === 1, 'invite: a conversation the key does not reach ⇒ not_granted; one that has no id yet ⇒ pending — the engine is never asked', { denied, young });
  W.activeSessions.get(id).mode = 'chat';   // lane end-obeys-verdict: an idle CHAT conversation (a terminal one is the person's to end)
  const en = await V['conversations.end']({ target: id }, ctx);
  ok(gateOf(en.ok) && en.target === 'ee55' && W.ends.at(-1).d.sessionId === id && W.ends.at(-1).actBy === 'agent:claude:c0ffee', 'end: the conversation ends, its teardown names the calling conversation', en);
  // ⑥b lane conversations-archive-verb: THE ARCHIVE VERB over the seams — asks_open / resolveAsks, subject_busy / force, end then archive, a dead target, already_archived
  const archived = [], dismissed = [];
  const asks = new Map([['claude:dd44', [{ id: 'ut-1' }, { id: 'ut-2' }]]]);
  const V2 = OPS.automationVerbs({ activeSessions: W.activeSessions, ops: opsW, groupsOf: () => [],
    archive: (k) => { const already = archived.includes(k); if (!already) archived.push(k); return { ok: true, already }; },
    asksOf: (k) => asks.get(k) || [], resolveAsks: (ids, by) => { dismissed.push([ids, by]); asks.delete('claude:dd44'); return { changed: ids, unknown: [] }; },
    turnOf: (s) => s._turn || 'idle',
    // lane end-obeys-verdict: an archive of a LIVE conversation asks the ONE end gate — the list's own row (its turn from the session)
    listFacts: { rowOf: (wid) => { const s = W.activeSessions.get(wid); return require(path.join(ROOT, 'src/conversation-facts.js')).shapeRow({ ...{ state: 'running', turn: 'idle', background: [], heldPrompts: 0, asks: 0, goal: 'none', continue: { armed: false }, timers: 'none-seen', browser: null, handover: false, jobs: { running: 0, schedules: 0, nextFireAt: null, items: [] } }, turn: s && s._turn === 'running' ? 'running' : 'idle' }); } },
    deadOf: (t) => (/^(claude:)?gone1$/.test(t) ? { conversationId: 'gone1', sessionKey: 'claude:gone1', name: 'old worker', groups: ['T-1-x'] } : /^(claude:)?dd44$/.test(t) ? { conversationId: 'dd44', sessionKey: 'claude:dd44', name: 'stranger', groups: [] } : null) });
  const any = { ...ctx, reach: (t) => (t.conversationId === 'nope' ? { ok: false, code: 'not_granted' } : { ok: true, by: 'grant' }) };
  W.activeSessions.get('sess-0-8')._turn = 'running'; W.activeSessions.get('sess-0-8').mode = 'chat';   // a chat conversation (a terminal one is the person's to end)
  const openAsks = await V2['conversations.archive']({ target: 'dd44' }, any);
  ok(openAsks.code === 'asks_open' && JSON.stringify(openAsks.asks) === '["ut-1","ut-2"]' && gateOf(/ut-1, ut-2/.test(openAsks.why)) && openAsks.noticeName === 'stranger' && !dismissed.length && !W.ends.some((e) => e.d.sessionId === 'sess-0-8'),
    'archive: the target\'s OPEN For-you asks refuse it by their ids (asks_open — the memory law) before anything is touched; the refusal names the target', openAsks);
  const busy = await V2['conversations.archive']({ target: 'dd44', resolveAsks: true }, any);
  ok(busy.code === 'subject_busy' && gateOf(busy.busy.some((b) => b.code === 'turn')) && gateOf(asks.has('claude:dd44')) && !dismissed.length, 'a running turn ⇒ subject_busy — the ONE end gate, judged before the asks are dismissed (a refusal changes nothing)', busy);
  const done = await V2['conversations.archive']({ target: 'dd44', resolveAsks: true, force: true }, { ...any, reach: () => ({ ok: true, by: 'opener' }) });   // force: only for a conversation this key opened (the ONE gate)
  ok(gateOf(done.ok) && done.ended === true && done.archived === true && done.already === false && done.sessionKey === 'claude:dd44' && JSON.stringify(done.resolvedAsks) === '["ut-1","ut-2"]' && dismissed[0][1] === 'automation:ak-000000000001' && W.ends.at(-1).d.sessionId === 'sess-0-8' && W.ends.at(-1).actBy === 'agent:claude:c0ffee' && verdictOf(archived.includes('claude:dd44')),
    'archive --resolve-asks --force: the conversation ended (its teardown names the caller), its asks dismissed by the key, then archived — the sidebar\'s own store write, once', done);
  W.activeSessions.delete('sess-0-8');
  const again = await V2['conversations.archive']({ target: 'claude:dd44' }, any);
  ok(again.code === 'already_archived' && archived.filter((k) => k === 'claude:dd44').length === 1, 'a second archive (the conversation gone, its key already listed) ⇒ already_archived', again);
  const dead = await V2['conversations.archive']({ target: 'gone1' }, any);
  ok(gateOf(dead.ok) && dead.ended === false && dead.archived === true && dead.target === 'gone1' && verdictOf(archived.includes('claude:gone1')), 'an ENDED conversation (not live) is archived by the stores\' facts (deadOf: its key, name, Task Groups) — the opener\'s lifecycle outlives the session', dead);
  const reachSeen = [];
  await V2['conversations.archive']({ target: 'claude:gone1' }, { ...ctx, reach: (t) => { reachSeen.push(t); return { ok: false, code: 'not_granted', why: 'no' }; } });
  ok((await V2['conversations.archive']({ target: 'nowhere' }, any)).code === 'not_found' && reachSeen.length === 1 && reachSeen[0].conversationId === 'gone1' && reachSeen[0].webuiId === null && JSON.stringify(reachSeen[0].groups) === '["T-1-x"]',
    'unknown ⇒ not_found; the ONE rule is asked with the dead conversation\'s id and Task Groups (no webui id) — out of reach ⇒ not_granted', reachSeen);
  const noArch = OPS.automationVerbs({ activeSessions: W.activeSessions, ops: opsW });
  ok((await noArch['conversations.archive']({ target: 'c0ffee' }, any)).code === 'not_ready', 'no archive seam wired ⇒ not_ready');
  // ⑥c row B-ce17 (b) (主开发 r16715), THE ARCHIVE'S ORDER: the gates, the end, the open asks read AGAIN, their dismissal, the archived list. The real verb over
  // the real endConversation; the machine's answer, the For-you store and the archived list stand in, and what they hold outlives a hub (`st`)
  {
    const CO = 'src/server/conversation-ops.js', KEY = 'claude:aa11', LIST_FULL = 'made-up words of an error';
    const copyOf = (tag, edits) => { const dir = scratch('convops-order-' + tag); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'conversation-ops.js'); let t = read(CO); for (const [from, to] of edits) t = editAnchor(t, from, to, CO);
      fs.writeFileSync(f, t.replace(/require\('(\.\.?\/[^']+)'\)/g, (m, p) => `require(${JSON.stringify(path.join(ROOT, 'src/server', p))})`)); return require(f); };
    const store = (o = {}) => ({ asks: [], cards: [], archived: [], log: [], unread: false, listUnread: false, stuck: false, full: false, slow: false, owed: false, ended: false, ...o });
    /** a hub over that store; `atEnd(st, its live rows)` runs while the machine is asked and says what the machine answered (nothing: the end is done) */
    const hubOf = (st, { M = OPS, atEnd = () => null, dies = false, verb = 'conversations.archive' } = {}) => {
      const live = new Map(st.ended ? [] : [['sess-r', { name: 'worker', backend: 'claude', backendSessionId: 'aa11', claudeSessionId: 'aa11', mode: 'chat', clients: new Map() }]]);
      const ops = M.forDeps({ activeSessions: live, endSession: async (d, { reply }) => { st.log.push('end'); const a = atEnd(st, live); if (!a || a.ok || a.reason === 'not-found') { live.delete('sess-r'); st.ended = true; } reply({ type: 'killed', sessionId: d.sessionId, resolvedId: d.sessionId, ok: !a, ...a }); } });
      const V = M.automationVerbs({ activeSessions: live, ops, groupsOf: () => [], turnOf: () => 'idle', listFacts,
        isArchived: () => (st.listUnread ? null : st.archived.includes(KEY)), unarchiveOwed: () => st.owed, archive: (k) => { st.log.push('archive'); if (st.full === 'throws') throw Object.assign(new Error('made-up words of an error'), { code: 'MADE_UP' }); if (st.full) return { ok: false, why: LIST_FULL, ...(st.full === true ? {} : { code: st.full }) }; const already = st.archived.includes(k) && !st.owed; if (!st.archived.includes(k)) st.archived.push(k); return { ok: true, already, ...(st.slow ? { landed: Promise.resolve(false) } : {}) }; },
        asksOf: () => { if (dies && st.ended) throw Object.assign(new Error('made-up words of an error'), { code: 'MADE_UP' }); if (st.unread) throw Object.assign(new Error('made-up words of an error'), { code: 'todos-unread' }); return st.asks.map((id) => ({ id })); },
        resolveAsks: (ids) => { st.log.push('dismiss ' + ids.join('+')); if (st.stuck) throw Object.assign(new Error('made-up words of an error'), st.stuck === true ? {} : { code: st.stuck }); const changed = ids.filter((i) => !st.cards.includes(i)); st.asks = st.asks.filter((i) => !changed.includes(i)); return { changed, unknown: [], decisions: ids.filter((i) => st.cards.includes(i)) }; },
        deadOf: (t) => (/^sess-/.test(t) ? null : { conversationId: 'aa11', sessionKey: KEY, name: 'worker', groups: [] }) });
      return async (args = {}) => { try { return await V[verb]({ target: 'aa11', ...args }, any); } catch (e) { return { thrown: e.message }; } };
    };
    // (0) the list of asks cannot be read BEFORE anything is ended: refused by a fixed sentence, never the store's own words (r16865)
    const pre = async (M) => { const st = store({ asks: ['ut-1'], unread: true }), r = await hubOf(st, { M })(); return [r.code, r.ended === true, st.log.length, r.why]; };
    const p0 = await pre(OPS), p0x = await pre(copyOf('store-words', [["why: 'the For you list could not be read, so nothing was ended or archived', noticeName", 'why: e.message, noticeName']]));
    ok(JSON.stringify(p0) === JSON.stringify(['todos-unread', false, 0, 'the For you list could not be read, so nothing was ended or archived']) && p0x[3] === LIST_FULL, 'THE LIST OF ASKS CANNOT BE READ before the end: nothing is ended, said by a fixed sentence; RED (the error\'s message, in a copy): the store\'s own words reach a key\'s holder', { p0, p0x });
    const all = { resolveAsks: true }, told = (r) => (r.thrown ? `thrown: ${r.thrown}` : `${r.ok ? 'archived' : r.code}${r.ended === true ? ' · ended' : ''}${(r.asks || []).length ? ` · ${r.asks.join('+')}` : ''}`), row = (r, st) => [told(r), st.log.join(', '), st.asks.join('+'), st.archived.length].join(' | ');
    const once = async (o, st, args = {}) => { const r = await hubOf(st, o)(args); return { r, row: row(r, st) }; };
    // (1) the machine refuses the end: nothing was dismissed, nothing archived
    const no = () => ({ reason: 'not-confirmed' }), s1 = await once({ atEnd: no }, store({ asks: ['ut-1'] }), all);
    const s1x = await once({ M: copyOf('old-order', [['      let ended = false, went = false, doubt = {}, ', '      if (open.length) resolveAsks(idsOf(open), by);\n      let ended = false, went = false, doubt = {}, ']]), atEnd: no }, store({ asks: ['ut-1'] }), all);
    ok(s1.row === 'not_confirmed | end | ut-1 | 0', 'an end the machine refuses: refused by its name, not said as ended; the open ask stands and nothing is archived', s1.row);
    ok(s1x.row === 'not_confirmed | dismiss ut-1, end |  | 0', 'RED CONTROL (the old order, in a copy): the ask is dismissed, then the end is refused: the owner lost a card of a conversation that runs on', s1x.row);
    // (2) the three names of «ended, not archived», each with the same call again finishing it
    const files = (...ids) => (st) => { st.asks.push(...ids); return null; }, twice = async (o, st, args, mend) => { const a = await once(o, st, args); st.log = []; mend(st); const b = await once({}, st, args); return [a.row, b.row, a.r.why || '']; };
    const unread = await twice({ atEnd: (st) => { st.unread = true; return null; } }, store({ asks: ['ut-1'] }), all, (st) => { st.unread = false; });
    ok(unread[0] === 'todos-unread · ended | end | ut-1 | 0' && unread[1] === 'archived | dismiss ut-1, archive |  | 1' && gateOf(/^the conversation is ended, but not archived \(archive it again as claude:aa11\): the For you list could not be read$/.test(unread[2])), 'THE LIST OF ASKS CANNOT BE READ once it is ended: said as ended and not archived, nothing dismissed; the same call again archives it', unread);
    const late = await twice({ atEnd: files('ut-9') }, store(), {}, (st) => { st.asks = []; });
    ok(late[0] === 'asks_open · ended · ut-9 | end | ut-9 | 0' && late[1] === 'archived | archive |  | 1' && gateOf(/^the conversation is ended, but not archived \(archive it again as claude:aa11\): 1 open For-you ask of that conversation \(ut-9\), filed while it was ended — /.test(late[2])), 'AN ASK FILED WHILE THE MACHINE WAS ASKED, without the word to dismiss: ended and not archived, the ask named; answered, the same call archives it', late);
    const lateAll = await once({ atEnd: files('ut-9') }, store({ asks: ['ut-1'] }), all);
    ok(lateAll.row === 'archived · ended | end, dismiss ut-1+ut-9, archive |  | 1' && lateAll.r.resolvedAsks.join() === 'ut-1,ut-9', '…with that word it is dismissed with the rest', [lateAll.row, lateAll.r.resolvedAsks]);
    const stuck = await twice({ atEnd: (st) => { st.stuck = true; return null; } }, store({ asks: ['ut-1'] }), all, (st) => { st.stuck = false; }), stuckC = await twice({ atEnd: (st) => { st.stuck = 'MADE_UP'; return null; } }, store({ asks: ['ut-1'] }), all, (st) => { st.stuck = false; });
    ok(stuck[0] === 'asks_not_dismissed · ended · ut-1 | end, dismiss ut-1 | ut-1 | 0' && stuck[1] === 'archived | dismiss ut-1, archive |  | 1' && gateOf(/could not be dismissed: an error; ask again once it is closed$/.test(stuck[2])) && gateOf(/could not be dismissed: MADE_UP; ask again/.test(stuckC[2])), 'THE DISMISSAL FAILS: ended and not archived, by its own name, with the error\'s code and never its message; the same call again archives it', [stuck, stuckC[2]]);
    const card = await twice({}, store({ asks: ['ut-1', 'dc-1'], cards: ['dc-1'] }), all, (st) => { st.asks = []; });
    ok(card[0] === 'asks_not_dismissed · ended · dc-1 | end, dismiss ut-1+dc-1 | dc-1 | 0' && card[1] === 'archived | archive |  | 1' && gateOf(/\(dc-1\) could not be dismissed — a decision closes by the owner's own answer alone; ask again/.test(card[2])), 'a decision card is left (the owner\'s own answer alone closes it): ended and not archived over it; once answered, the same call archives it', card);
    const reds = [];
    for (const [tag, from, to, o, st, args] of [
      ['asks-read-once', "        try { open = openAsks(); } catch (e) { if (e && e.code === 'todos-unread') return notYet('todos-unread', 'the For you list could not be read'); throw e; }\n", '', { atEnd: files('ut-9') }, store(), {}],
      ['left-not-judged', "        if (left.length && !listed) return notYet('asks_not_dismissed'", "        if (false) return notYet('asks_not_dismissed'", {}, store({ asks: ['dc-1'], cards: ['dc-1'] }), all],
      ['end-not-said', ', ended: true, sessionKey: f.sessionKey, ...extra', ', ...extra', { atEnd: files('ut-9') }, store(), {}],
    ]) reds.push((await once({ ...o, M: copyOf(tag, [[from, to]]) }, st, args)).row);
    ok(JSON.stringify(reds) === JSON.stringify(['archived · ended | end, archive | ut-9 | 1', 'archived · ended · dc-1 | end, dismiss dc-1, archive | dc-1 | 1', 'asks_open · ut-9 | end | ut-9 | 0']), 'RED CONTROLS (the asks read once; what is left not judged; the end not said): archived over an open ask, archived over an open card, and a refusal that hides that the conversation is ended', reds);
    // (3) the archived list: not readable once it is ended, or not written
    const held = await twice({ atEnd: (st) => { st.listUnread = true; return null; } }, store({ asks: ['ut-1'] }), all, (st) => { st.listUnread = false; }), full = await twice({}, store({ full: true }), {}, (st) => { st.full = false; }), away = await twice({}, store({ full: 'store_unread' }), {}, (st) => { st.full = false; }), broke = await twice({}, store({ full: 'throws' }), {}, (st) => { st.full = false; });
    ok(held[0] === 'store_unread · ended | end | ut-1 | 0' && held[1] === 'archived | dismiss ut-1, archive |  | 1' && full[0] === 'failed · ended | end, archive |  | 0' && full[1] === 'archived | archive |  | 1' && full[2] === `the conversation is ended, but not archived (archive it again as ${KEY}): the archived list could not be written` && away[0] === 'store_unread · ended | end, archive |  | 0' && gateOf(/: the conversation list could not be read — ask again once it is read$/.test(away[2])) && broke[0] === 'failed · ended | end, archive |  | 0' && broke[1] === full[1] && gateOf(/: it broke on the way \(MADE_UP\)$/.test(broke[2])), 'the archived list cannot be read, or does not take the row: ended and not archived, no ask dismissed for a list that cannot follow, said by its code and never in an error\'s words; the same call again finishes it', { held, full, away, broke });
    // (4) it breaks between the end and the dismissal: said as ended, by the error's code. A hub that stops there leaves the same: nothing else was written, and the next hub's same call finishes it
    const cutX = await once({ dies: true, M: copyOf('break-thrown', [["      } catch (e) { return notYet('failed', `it broke", "      } catch (e) { throw e; return notYet('failed', `it broke"]]) }, store({ asks: ['ut-1'] }), all);
    const st4 = store({ asks: ['ut-1'] }), cut = await once({ dies: true }, st4, all); st4.log = []; const next = await once({}, st4, all), more = await once({}, st4, all);
    ok(cut.row === 'failed · ended | end | ut-1 | 0' && cut.r.sessionKey === KEY && gateOf(/: it broke on the way \(MADE_UP\)$/.test(cut.r.why)) && next.row === 'archived | dismiss ut-1, archive |  | 1' && more.r.code === 'already_archived', 'IT BREAKS between the end and the dismissal, or the hub stops there: the ask still open, nothing archived, said as ended with the error\'s code; the same call, to the next hub too, dismisses and archives, once', [cut.row, cut.r.why, next.row, more.r.code]);
    ok(cutX.row === 'thrown: made-up words of an error | end | ut-1 | 0', 'RED CONTROL (left to its caller, in a copy): the caller reads the error\'s message, and not that the conversation is ended', cutX.row);
    // (5) it ended by itself as it was asked: archived as an ended one, and where its machine did not confirm its program is gone, that is told
    const gone = await once({ atEnd: () => ({ reason: 'not-found' }) }, store({ asks: ['ut-1'] }), all), goneU = await once({ atEnd: () => ({ reason: 'not-found', unconfirmed: true }) }, store(), {});
    ok(gone.row === 'archived | end, dismiss ut-1, archive |  | 1' && gone.r.ended === false && gone.r.unconfirmed === undefined && goneU.row === 'archived | end, archive |  | 1' && goneU.r.unconfirmed === true, 'a conversation that ended by itself as its archive was asked is archived (not said as ended by this call); a program not confirmed gone is said', [gone, goneU]);
    // …only where its row is gone: an end that answered nothing this verb knows is told as «not found» too, and its row stands (round 690)
    const odd = () => ({ reason: 'made-up' }), t1 = await once({ atEnd: odd }, store({ asks: ['ut-1'] }), all), t1x = await once({ M: copyOf('row-stands', [['        if (went && (findSession(f.id) || [])[0] === f.s) return', '        if (false) return']]), atEnd: odd }, store({ asks: ['ut-1'] }), all);
    ok(t1.row === 'failed | end | ut-1 | 0' && gateOf(/^the conversation could not be ended: it still runs, so no ask was dismissed and nothing was archived$/.test(t1.r.why)) && t1x.row === 'archived | end, dismiss ut-1, archive |  | 1', 'A «NOT FOUND» OVER A ROW THAT STILL STANDS is a failed end: nothing is dismissed, nothing archived; RED (not looked at, in a copy): a running conversation is archived and its ask dismissed', [t1.row, t1.r.why, t1x.row]);
    // (6) named by its window's id, which names nothing once it is ended: the refusal gives the name that finishes it (the hub's own answer of an ended target, endedKeyOf, knows no window)
    const stW = store(), w1 = await once({ atEnd: files('ut-9') }, stW, { target: 'sess-r' }); stW.log = []; const w2 = await once({}, stW, { target: 'sess-r' }), w3 = await once({}, stW, { target: w1.r.sessionKey }); stW.asks = []; const w4 = await once({}, stW, { target: w1.r.sessionKey });
    ok(w1.row === 'asks_open · ended · ut-9 | end | ut-9 | 0' && w1.r.sessionKey === KEY && gateOf(w1.r.why.includes(KEY)) && w2.r.code === 'not_found' && w3.row === 'asks_open · ended · ut-9 |  | ut-9 | 0' && w3.r.sessionKey === KEY && gateOf(/; then archive it again as claude:aa11$/.test(w3.r.why)) && w4.row === 'archived | archive |  | 1', 'ARCHIVED BY ITS WINDOW\'S ID and left ended: that id names nothing any more; the refusal gives the conversation\'s own name, a call by it says the same while the ask is open, and archives it once answered', [w1.row, w1.r.why, w2.r.code, w3.row, w4.row]);
    // (7) in the archived list already, a decision card still open (the sidebar's 归档 asks for none): never «not archived»
    const was = () => store({ asks: ['dc-1'], cards: ['dc-1'], archived: [KEY], ended: true }), a1 = await once({}, was(), all), a2 = await once({}, was(), {}), a3 = await once({}, { ...was(), ended: false }, all), NOLIST = copyOf('list-not-read', [['      let listed = inList();', '      let listed = false;']]), a1x = await once({ M: NOLIST }, was(), all);
    ok(a1.row === 'already_archived · dc-1 | dismiss dc-1, archive | dc-1 | 1' && a2.row === 'already_archived · dc-1 | archive | dc-1 | 1' && gateOf(/already in the archived list, with 1 open For-you ask of that conversation \(dc-1\)$/.test(a1.r.why)) && a3.row === 'archived · ended · dc-1 | end, dismiss dc-1, archive | dc-1 | 1' && a3.r.already === true, 'A CONVERSATION IN THE ARCHIVED LIST ALREADY, with a card only its owner closes: said as archived already, the card named; one that ran again is ended, and is in the list as before', [a1.row, a1.r.why, a2.row, a3.row]);
    ok(a1x.row === 'asks_not_dismissed · ended · dc-1 | dismiss dc-1 | dc-1 | 1', 'RED CONTROL (the list not looked at, in a copy): «ended, but not archived» of a conversation that is in the list', a1x.row);
    // …one whose un-archive is not on the disk yet is not in it: the archive would write it anew, over the open ask
    const o1 = await once({}, store({ asks: ['ut-1'], archived: [KEY], owed: true, ended: true }), {}), o1x = await once({ M: copyOf('unarchive-unread', [['return a === true ? !unarchiveOwed(f.sessionKey) : a; };', 'return a; };']]) }, store({ asks: ['ut-1'], archived: [KEY], owed: true, ended: true }), {});
    ok(o1.row === 'asks_open · ended · ut-1 |  | ut-1 | 1' && o1x.row === 'archived · ut-1 | archive | ut-1 | 1' && verdictOf(/isArchived: isArchivedKey, unarchiveOwed: unarchiveOwedOf,/.test(read('src/server/mounts-plugins-wiring.js'))), 'TAKEN OUT OF THE LIST a moment ago, which is not on the disk yet: its open ask refuses the archive (the hub hands the verb that word); RED (not looked at, in a copy): the ask is passed over', [o1.row, o1x.row]);
    // (8) somebody starts it again while its end is asked: another run, judged by no gate
    const anew = (gone) => (st, live) => { live.set('sess-n', { name: 'worker', backend: 'claude', backendSessionId: 'aa11', claudeSessionId: 'aa11', mode: 'chat', clients: new Map() }); return gone ? { reason: 'not-found' } : null; };
    const n1 = await once({ atEnd: anew(true) }, store({ asks: ['ut-1'] }), all), n2 = await once({ atEnd: anew(false) }, store({ asks: ['ut-1'] }), all), n1x = await once({ M: copyOf('anew-not-seen', [['        if (anew && anew[0] !== f.s) return', '        if (false) return']]), atEnd: anew(true) }, store({ asks: ['ut-1'] }), all);
    ok(n1.row === 'started_again | end | ut-1 | 0' && n2.row === n1.row && n1.r.sessionKey === KEY, 'STARTED AGAIN while its archive was under way, whether it had ended by itself or by this call: that run stands, its ask too, and nothing is archived', [n1.row, n2.row]);
    ok(n1x.row === 'archived | end, dismiss ut-1, archive |  | 1', 'RED CONTROL (not looked at, in a copy): a running conversation is archived and its ask dismissed', n1x.row);
    // (9) ended with processes that may still run, and a list that is not on the disk yet: said as ended · (10) a done end its machine did not confirm: said so by both verbs
    const left9 = await once({ atEnd: () => ({ reason: 'not-proven-gone', pids: [] }) }, store({ asks: ['ut-1'] }), all), slow = await once({}, store({ slow: true }), {});
    ok(left9.row === 'not_proven_gone · ended | end | ut-1 | 0' && slow.row === 'not-durable · ended | end, archive |  | 1' && [left9, slow].every((x) => x.r.sessionKey === KEY && gateOf(x.r.why.includes(`archive it again as ${KEY}`))), 'ended, with processes not proven gone, or with a list not on the disk yet: each says that it is ended, and its name', [left9.row, slow.row]);
    const DOUBT = () => ({ ok: true, unconfirmed: true }), d1 = await once({ atEnd: DOUBT }, store(), {}), d2 = await once({ atEnd: DOUBT, verb: 'conversations.end' }, store(), {}), d3 = await once({ verb: 'conversations.end' }, store(), {});
    const d4 = await once({ atEnd: DOUBT }, store({ slow: true }), {}), d5 = await once({ atEnd: (st, live) => { anew(false)(st, live); return DOUBT(); } }, store(), {}), d6 = await once({ atEnd: (st) => { st.asks.push('ut-9'); return DOUBT(); } }, store(), {});
    ok([d4, d5, d6].map((x) => x.r.code).join() === 'not-durable,started_again,asks_open' && [d4, d5, d6].every((x) => x.r.unconfirmed === true && gateOf(x.r.why.includes(KEY)) && gateOf(/ \(its machine did not confirm that its program is gone\)$/.test(x.r.why))), '…and so does each refusal that comes after such an end, in its words too', [d4.r, d5.r, d6.r]);
    ok(d1.row === 'archived · ended | end, archive |  | 1' && d1.r.unconfirmed === true && d2.r.ok === true && d2.r.unconfirmed === true && gateOf(/may still run there$/.test(d2.r.why)) && d3.r.ok === true && d3.r.unconfirmed === undefined && d3.r.why === undefined, 'A DONE END whose machine did not confirm that the program is gone: both verbs say it beside «ended»; a confirmed one says nothing more', [d1.r, d2.r, d3.r]);
  }
  OPS.provide(null);
  const W3 = world({ guard: 'refuse' });
  const V3 = OPS.automationVerbs({ activeSessions: W3.activeSessions, ops: W3.ops });
  const rf = await V3['conversations.open']({ cwd: '/x' }, ctx);
  ok(rf.code === 'spend_refused' && rf.bucket === 'hour-cap' && !W3.log.some((l) => l[0] === 'create'), 'open, the ceiling full: spend_refused with its bucket — nothing spawned', rf);
}

console.log('⑦ 主开发 r14916: a harness whose levels its CLI states per model (codex) — the open spec READS them from the catalog the menus read; a level the CLI added opens; not read is refused by name; RED: the static table');
{
  // THE CATALOG, as the hub holds it (the menus' one function, provided by its owner): the join, and one account's own home
  const CAT = { codex: [{ id: '', label: 'Default' }, { id: 'gpt-a', label: 'A', efforts: ['low', 'medium', 'high', 'persistent'] }, { id: 'gpt-b', label: 'B', efforts: ['low', 'medium', 'high'] }] };
  const HOME = { 'acct-own': [{ id: '', label: 'Default' }, { id: 'gpt-c', label: 'C', efforts: ['low', 'deep'] }] };
  let unread = false;
  const homesAsked = [];   // r14923 (1): every home the ops hand the catalog — the leg below judges the REAL code's argument, never the stub's answer alone
  const catalogOf = (h, home) => { homesAsked.push(home); return unread ? [{ id: '', label: 'Default' }] : (home && HOME[home]) || CAT[h] || null; };
  const judge = (M, spec) => { const r = SPEC.openSpecVerdict({ backend: 'codex', mode: 'chat', cwd: '/w', ...spec }, M.specTables()); return r.ok ? 'ok' : `${r.code}: ${r.why}`; };
  OPS.provide({ catalogOf });
  const got = {
    own: judge(OPS, { model: 'gpt-a', effort: 'persistent' }),
    lacks: judge(OPS, { model: 'gpt-b', effort: 'persistent' }),
    dflt: judge(OPS, { effort: 'persistent' }),
    none: judge(OPS, { model: 'gpt-a', effort: 'turbo' }),
    home: judge(OPS, { model: 'gpt-c', effort: 'deep', accountId: 'acct-own' }),
    join: judge(OPS, { model: 'gpt-c', effort: 'deep' }),
  };
  unread = true;
  got.unread = judge(OPS, { model: 'gpt-a', effort: 'persistent' }); got.unreadNoEffort = judge(OPS, { model: 'gpt-a' });
  unread = false;
  OPS.provide({ catalogOf: null });
  got.noSource = judge(OPS, { effort: 'persistent' });
  ok(got.own === 'ok' && got.dflt === 'ok', `A LEVEL THE CLI ADDED OPENS: «persistent» for a model whose own row names it (${got.own}), and for the default model (the menu's union: ${got.dflt})`, got);
  ok(/^effort_not_for_model: «persistent» is not one of gpt-b's efforts \(low, medium, high\)/.test(got.lacks), `a level the model's own row lacks is refused BY NAME by the pair verdict, naming that model's levels (${got.lacks})`, got);
  ok(got.none === 'bad_effort: the effort is one of low, medium, high, persistent', `a word no model's row states: bad_effort names the levels READ (${got.none})`, got);
  ok(got.home === got.join && /^bad_effort: the effort is one of low, medium, high, persistent$/.test(got.join) && homesAsked.length > 0 && homesAsked.every((x) => x === null),
    `THE HUB's LIST DECIDES (r14923 (1)): the ops ask the catalog for NO home (${JSON.stringify([...new Set(homesAsked)])}) — an open naming an account is judged as one naming none (${got.home} / ${got.join}); a home list is keyed by its home, never by an open's account`, { got, homesAsked });
  ok(/^effort_unread: codex's levels are not read yet/.test(got.unread) && /^effort_unread: /.test(got.noSource) && got.unreadNoEffort === 'ok',
    `THE SOURCE NOT READ IS REFUSED BY NAME (${got.unread}) — no catalog handed at all the same (${got.noSource}); an open that asks no level still opens (${got.unreadNoEffort})`, got);
  // RED: a copy whose tables hand the spawn row's STATIC list (the release) — the level the CLI added is refused
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MKC = mutantCopies('convops-levels', ROOT);
  const OF = "    if (ui && ui.effortLevels === 'model-catalog') byBackend[id].effortsOf = (model) => catalogLevels(id, ui, model);\n";
  const RED = MKC.load('src/server/conversation-ops.js', editAnchor(read('src/server/conversation-ops.js'), OF, '', 'src/server/conversation-ops.js'), 'static-levels');
  RED.provide({ catalogOf });
  const red = judge(RED, { model: 'gpt-a', effort: 'persistent' });
  ok(red === 'bad_effort: the effort is one of minimal, low, medium, high, xhigh', `RED (the static table): a level the CLI added is refused (${red})`, red);
}

console.log('⑧ 主开发 r14962 (1): a key\'s limit choices of models are the models the menus read (the one catalog function, asked for no home); not read, the static rows; RED: the static rows always');
{
  const CAT8 = [{ id: '', label: 'Default' }, { id: 'gpt-a', label: 'A' }, { id: 'gpt-new', label: 'New' }];
  let unread8 = false;
  const cat8 = (h, home) => { if (home !== null) throw new Error('a home was handed'); return h === 'codex' ? (unread8 ? [{ id: '', label: 'Default' }] : CAT8) : null; };
  const NAMED8 = { by: 'Claude Code', cli: '2.1.955' }, claude8 = [{ id: '', label: 'Default' }, { id: 'claude-listed', label: 'Listed' }, { id: 'claude-named', label: 'Named', named: NAMED8 }, { id: 'listed-too', label: 'Too', stated: { by: 'Claude Code', cli: '2.1.955', listed: null, n: 0 } }, { id: 'said-alone', label: 'said-alone', unlisted: true, stated: { by: 'Claude Code', cli: '2.1.955', listed: null, n: 1 } }];
  OPS.provide({ catalogOf: (h) => (h === 'claude' ? claude8 : null) });
  const words8 = OPS.limitChoices({}).models.filter((m) => m.backend === 'claude' && m.value !== 'default');
  ok(JSON.stringify(words8) === JSON.stringify([{ backend: 'claude', value: 'claude-listed', label: 'Listed' }, { backend: 'claude', value: 'claude-named', label: 'Named', named: NAMED8 }, { backend: 'claude', value: 'listed-too', label: 'Too' }, { backend: 'claude', value: 'said-alone', label: 'said-alone', named: { ...NAMED8, asked: true } }]), 'a model no list states — NAMED by the build in use (round 422), or stated by its program alone (主开发 r15580: said as «reported by», `asked`) — is offered with whose word it is; a listed one as before', words8);
  const codexModels = (M) => M.limitChoices({}).models.filter((m) => m.backend === 'codex').map((m) => m.value);
  const HS8 = require(path.join(ROOT, 'src/harness-settings.js'));
  const staticRow = ((HS8.rowsOfKind(HS8.HARNESS_SETTINGS.codex, 'spawn').find((r) => r && r.apply && r.apply.via === 'model') || {}).options || []).filter((o) => o && typeof o.value === 'string').map((o) => o.value || 'default');
  const headOf = staticRow.filter((v) => v === 'default');
  OPS.provide({ catalogOf: cat8 });
  const read8 = codexModels(OPS), claudeRead = OPS.limitChoices({}).models.filter((m) => m.backend === 'claude').length;
  unread8 = true; const unread8v = codexModels(OPS); unread8 = false;
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MK8 = mutantCopies('convops-limits', ROOT);
  const LC = '      const read = out === models ? catalogRows(id) : null;';
  const RED8 = MK8.load('src/server/conversation-ops.js', editAnchor(read('src/server/conversation-ops.js'), LC, '      const read = null;', 'src/server/conversation-ops.js'), 'static-model-limits');
  RED8.provide({ catalogOf: cat8 });
  const red8 = codexModels(RED8);
  OPS.provide({ catalogOf: null });
  ok(JSON.stringify(read8) === JSON.stringify([...headOf, 'gpt-a', 'gpt-new']) && claudeRead > 0,
    `A KEY's MODEL CHOICES ARE THE MODELS READ: codex offers the row's own «default» then the catalog's models, a model the CLI added among them (${JSON.stringify(read8)}); a harness whose list is not handed keeps its rows (claude, ${claudeRead})`, { read8, staticRow });
  ok(JSON.stringify(unread8v) === JSON.stringify(staticRow), `NOT READ: the static rows, as today (${JSON.stringify(unread8v)})`, { unread8v, staticRow });
  ok(JSON.stringify(red8) === JSON.stringify(staticRow) && !red8.includes('gpt-new'), `RED (the static rows always): the model the CLI added cannot be chosen (${JSON.stringify(red8)})`, red8);
}

console.log('⑨ 主开发 r15076: every id the limit pickers offer is one a key\'s save takes, OpenCode\'s provider/model ids among them (r15085); RED: the train\'s bytes offer any id, and one refused id refuses the whole save; RED: the .454 follow\'s rule offers no provider/model');
{
  const AK9 = require(path.join(ROOT, 'src/automation-keys.js'));
  const SLASH = 'anthropic/claude-x', NONAME = `anthropic/${UP}/claude-x`, CAT9 = { opencode: [{ id: '', label: 'Default' }, { id: SLASH, label: 'X' }, { id: 'plain-model', label: 'Plain' }, { id: NONAME, label: 'A part names nothing' }], codex: [{ id: '', label: 'Default' }, { id: 'gpt-new', label: 'New' }] };
  const cat9 = (h) => CAT9[h] || null;
  const save = (models, permissionModes = ['default']) => AK9.limitsPlan({ cwdRoots: ['/tmp'], accounts: 'any', permissionModes, models, modes: ['chat'] }, ['conversations.open']);
  const of = (M, b) => M.limitChoices({}).models.filter((m) => m.backend === b).map((m) => m.value);
  const refusedOf = (M) => { const c = M.limitChoices({}); return [...c.models.filter((m) => !save([m.value]).ok).map((m) => `${m.backend} ${m.value}`), ...c.permissionModes.filter((m) => !save(['default'], [m.value]).ok).map((m) => `${m.backend} ${m.value}`)]; };
  OPS.provide({ catalogOf: cat9 });
  const oc9 = of(OPS, 'opencode'), cx9 = of(OPS, 'codex'), refused9 = refusedOf(OPS), counted9 = OPS.limitChoices({}).models.length, together9 = save([...new Set([...oc9, ...cx9])]);
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MK9 = mutantCopies('convops-limit-ids', ROOT), O9 = 'src/server/conversation-ops.js';
  const RED9 = MK9.load(O9, editAnchor(read(O9), " && takes(o.value || 'default')) out.push(", ') out.push(', O9), 'offers-any-id');
  const REL9 = MK9.load(O9, editAnchor(read(O9), 'const takes = out === models ? limitModelOk : limitIdOk;', 'const takes = limitIdOk;', O9), 'offers-no-path');
  RED9.provide({ catalogOf: cat9 }); REL9.provide({ catalogOf: cat9 });
  const redOc9 = of(RED9, 'opencode'), redRefused9 = refusedOf(RED9), redSave9 = save(redOc9), relOc9 = of(REL9, 'opencode');
  OPS.provide({ catalogOf: null });
  ok(counted9 > 3 && refused9.length === 0 && together9.ok === true && oc9.includes('plain-model') && oc9.includes(SLASH) && !oc9.includes(NONAME) && cx9.includes('gpt-new'),
    `WHAT IS OFFERED IS WHAT A SAVE TAKES: each of the ${counted9} model choices and every permission mode passes the key's own rule (OpenCode ${JSON.stringify(oc9)}), one by one and together`, { refused9, together9 });
  ok(redOc9.includes(NONAME) && redRefused9.length === 1 && redRefused9[0] === `opencode ${NONAME}` && redSave9.ok === false && String(redSave9.why).includes(`"${NONAME}" is not a model id`),
    `RED (any id offered): an id with a part of dots only is offered and refused by name, the good ids of the same save with it (${JSON.stringify(redRefused9)})`, { redOc9, redSave9 });
  ok(!relOc9.includes(SLASH) && relOc9.includes('plain-model'), `RED (the .454 follow's rule for a model): the provider/model id is not offered (${JSON.stringify(relOc9)})`, relOc9);
}

console.log('⑩ 主开发 r15085 + r15112: ONE RULE FOR A MODEL\'s NAME — the page\'s door, the whole road a program\'s open takes (the verb\'s own argument row, the open spec, the key\'s limits), the open spec by itself and a key\'s save give one answer to one id; a key limited to one provider\'s model admits that id alone; no id the release takes is newly refused; REDS: the argument row\'s old rule, the open spec\'s old rule, a fence that takes an empty part, no fence, a compare by the last part');
{
  const AKX = require(path.join(ROOT, 'src/automation-keys.js')), MPX = require(path.join(ROOT, 'src/model-providers.js')), HSX = require(path.join(ROOT, 'src/harness-settings.js'));
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const MKX = mutantCopies('convops-model-name', ROOT);
  const REAL = OPS.specTables();
  const openOf = (S, model, backend = 'opencode') => { const r = S.openSpecVerdict({ backend, mode: 'chat', cwd: '/w', model }, REAL); return r.ok ? (r.spec.model === model ? 'yes' : `another text (${r.spec.model})`) : r.code; };
  const saveOf = (A, model) => { const r = A.limitsPlan({ cwdRoots: ['/w'], accounts: 'any', models: [model] }, ['conversations.open']); return r.ok ? (r.limits.models[0] === model ? 'yes' : `another text (${r.limits.models[0]})`) : (String(r.why).includes('is not a model id') ? 'bad_model' : r.code); };
  const pageOf = (P, model) => (P.namedModel(model) === model ? 'yes' : 'bad_model');
  // A PROGRAM's OPEN, THE WHOLE ROAD (r15112): the verb's own argument row, then the open spec, then the key's limits — each handed what the one before it answered
  const limitsOn = (models) => ({ cwdRoots: ['/w'], accounts: 'any', permissionModes: ['default'], models, modes: ['chat'] });
  const roadOf = (A, S, model, limits = limitsOn([model])) => {
    const v0 = A.scopeOf('conversations.open').args({ backend: 'opencode', cwd: '/w', model });
    if (!v0.ok) return String(v0.why).includes('is not a model id') ? 'bad_model' : `${v0.code} at the argument row (${v0.why})`;
    const spec = { mode: 'chat' };
    for (const k of ['backend', 'cwd', 'model']) if (v0.args[k] != null) spec[k] = v0.args[k];
    const o = S.openSpecVerdict(spec, REAL);
    if (!o.ok) return `${o.code} at the open spec`;
    if (spec.model === undefined) return o.spec.model == null ? 'none asked' : `a model nobody asked (${o.spec.model})`;
    const l = A.openLimitsVerdict(limits, o.spec);
    return !l.ok ? l.code : o.spec.model === model ? 'yes' : `another text (${o.spec.model})`;
  };
  const FOLDER = 'custom//models/x', RELATIVE = 'models/x/';   // r15112: an OpenCode custom provider whose model id is a folder · a server started on a relative folder
  const IDS = [
    ['anthropic/claude-x', 'yes'], ['openrouter/anthropic/claude-x', 'yes'], ['qwen/qwen3-coder:free', 'yes'], ['opus', 'yes'], ['opus[1m]', 'yes'], ['anthropic/claude-x[1m]', 'yes'], ['us.anthropic.claude-x-v1:0', 'yes'], ['a/v1..2', 'yes'], ['a/model@2026+x', 'yes'], [`p/${'x'.repeat(126)}`, 'yes'],
    [FOLDER, 'yes'], [RELATIVE, 'yes'], ['anthropic/[1m]', 'yes'],
    ['/claude-x', 'bad_model'], [`anthropic/${UP}/claude-x`, 'bad_model'], ['anthropic/./claude-x', 'bad_model'], [`anthropic/${UP}`, 'bad_model'], [`anthropic/${UP}.`, 'bad_model'], [`anthropic/${UP}[1m]`, 'bad_model'], [`custom//${UP}/x`, 'bad_model'], [`${UP}/claude-x`, 'bad_model'],
    ['anthropic/claude x', 'bad_model'], [' opus', 'bad_model'], ['opus ', 'bad_model'], ['-opus', 'bad_model'], ['--model', 'bad_model'], ['opus;id', 'bad_model'], ['a\nb', 'bad_model'], ['', 'bad_model'], [`p/${'x'.repeat(127)}`, 'bad_model'],
  ];
  const wrong = (S, A, P) => IDS.flatMap(([id, want]) => Object.entries({ page: pageOf(P, id), program: roadOf(A, S, id), open: openOf(S, id), key: saveOf(A, id) }).filter(([door, got]) => got !== (door === 'program' && id === '' ? 'none asked' : want)).map(([door, got]) => `${door} «${id.slice(0, 40)}» ${got}`));
  const w0 = wrong(SPEC, AKX, MPX);
  ok(REAL.byBackend.opencode && REAL.byBackend.opencode.modelFree === true && w0.length === 0 && roadOf(AKX, SPEC, undefined) === 'none asked', `ONE ANSWER AT FOUR DOORS: ${IDS.length} ids (${IDS.filter(([, w]) => w === 'yes').length} names, ${IDS.filter(([, w]) => w !== 'yes').length} refused by name) read alike by the page's door, a program's whole road on a key limited to that id, the open spec and a key's save; an id taken keeps its text; a program that names no model asks none`, w0);
  const long = `p/${'x'.repeat(125)} `, longer = `p/${'x'.repeat(140)}`, whyOf = (r) => String(r.why);   // 128 with a blank at its end · 142
  const refusals = [AKX.scopeOf('conversations.open').args({ cwd: '/w', model: long }), AKX.limitsPlan(limitsOn([long]), ['conversations.open']), AKX.scopeOf('conversations.open').args({ cwd: '/w', model: longer }), AKX.limitsPlan(limitsOn([longer]), ['conversations.open'])];
  ok(refusals.every((r) => r.code === 'bad_args') && refusals.slice(0, 2).every((r) => whyOf(r).includes(`"${long}" is not a model id`)) && refusals.slice(2).every((r) => whyOf(r).includes(`"${longer.slice(0, 128)}…" is not a model id`)),
    `A REFUSED NAME IS SHOWN WHOLE up to the ${MPX.MODEL_NAME_MAX} characters a name may hold, the blank at its end with it, at the argument row and at a key's save; a longer one is cut with a mark`, refusals.map(whyOf));

  // THE KEY THAT NAMES ONE PROVIDER'S MODEL: that id alone, whole — never the same model under another provider, never its bare name
  const ONE = limitsOn(['anthropic/claude-x']);
  const asks = ['anthropic/claude-x', 'openrouter/claude-x', 'openrouter/anthropic/claude-x', 'claude-x', 'anthropic/claude-x-2', 'Anthropic/claude-x', 'anthropic//claude-x', 'anthropic/claude-x/', 'anthropic/claude-x[1m]'];
  const answersOf = (A) => asks.map((model) => roadOf(A, SPEC, model, ONE)), admitsOf = (A) => asks.filter((_, i) => answersOf(A)[i] === 'yes');
  const refusal = AKX.openLimitsVerdict(ONE, { cwd: '/w', model: 'openrouter/claude-x' });
  ok(JSON.stringify(admitsOf(AKX)) === JSON.stringify(['anthropic/claude-x']) && answersOf(AKX).slice(1).every((a) => a === 'model_not_allowed') && refusal.code === 'model_not_allowed' && /the model openrouter\/claude-x is not one of this key's \(anthropic\/claude-x\)/.test(refusal.why),
    `A KEY LIMITED TO ONE PROVIDER's MODEL, by the program's whole road: that id opens and none of the ${asks.length - 1} beside it (another provider's, the bare name, a longer one, another case, one more slash, a mark), each refused by the key's limit (${refusal.why})`, { answers: answersOf(AKX), refusal });

  // NO ID OF TODAY IS NEWLY REFUSED: every model list the tree holds, judged by the release's three rules and by today's
  const J = (f) => JSON.parse(read(f)), CATS = J('scripts/fixtures/provider-models/catalogs.json'), ANSW = J('scripts/fixtures/provider-models/models-answers.json');
  const idsIn = (o, out = []) => { if (Array.isArray(o)) o.forEach((x) => idsIn(x, out)); else if (o && typeof o === 'object') { if (typeof o.id === 'string') out.push(o.id); for (const v of Object.values(o)) idsIn(v, out); } return out; };
  const LISTS = {
    'the harness rows': Object.keys(HSX.HARNESS_SETTINGS).flatMap((h) => HSX.rowsOfKind(HSX.HARNESS_SETTINGS[h], 'spawn').filter((r) => r && r.apply && r.apply.via === 'model').flatMap((r) => (r.options || []).map((o) => o && o.value))),
    'the shipped presets': MPX.SHIPPED.flatMap((p) => p.models.map((m) => m.id)),
    'the harness catalogs (fixture)': idsIn(CATS), 'the providers\' answers (fixture)': idsIn(ANSW),
  };
  const held = Object.values(LISTS).flat().filter((x) => typeof x === 'string' && x);
  const OLD_PAGE = /^[A-Za-z0-9][A-Za-z0-9._:@/+-]*(\[[A-Za-z0-9]+\])?$/, OLD_KEY = /^[A-Za-z0-9][A-Za-z0-9._:\-[\]]{0,79}$/;
  const newly = (ids) => ids.filter((id) => ((OLD_PAGE.test(id) && id.length <= 128) || OLD_KEY.test(id)) && (pageOf(MPX, id) !== 'yes' || roadOf(AKX, SPEC, id) !== 'yes' || openOf(SPEC, id) !== 'yes' || saveOf(AKX, id) !== 'yes'));
  const byList = Object.entries(LISTS).map(([k, v]) => `${k} ${v.filter(Boolean).length}`);
  ok(Object.values(LISTS).every((v) => v.filter(Boolean).length > 3) && newly(held).length === 0 && held.some((x) => x.includes('/')) && newly([FOLDER, RELATIVE]).length === 0 && JSON.stringify(newly([`a/${UP}/b`, 'a[b', 'opus'])) === JSON.stringify([`a/${UP}/b`, 'a[b']),
    `NO ID OF TODAY IS NEWLY REFUSED: ${held.length} ids of the tree's model lists (${byList.join(' · ')}) — none the old rules took is refused now; nor a model id that is a folder (${FOLDER}) nor one a relative folder lists (${RELATIVE}); the check sees one that would be (a/../b, a[b)`, { newly: newly([...held, FOLDER, RELATIVE]), byList });

  // REDS
  const SP = 'src/conversation-spec.js', MPF = 'src/model-providers.js', AKF = 'src/automation-keys.js';
  const oldRow = MKX.load(AKF, editAnchor(read(AKF), "model: (v) => modelArg(v, 'model'),", "model: (v) => idArg(v, 'model', { optional: true }),", AKF), 'old-argument-row');
  const names = IDS.filter(([, want]) => want === 'yes').map(([id]) => id), barred = names.filter((id) => roadOf(oldRow, SPEC, id) !== 'yes');
  ok(barred.includes('anthropic/claude-x') && names.filter((id) => /[/[@+]/.test(id)).every((id) => barred.includes(id)) && !barred.includes('opus') && saveOf(oldRow, 'anthropic/claude-x') === 'yes' && openOf(SPEC, 'anthropic/claude-x') === 'yes' && admitsOf(oldRow).length === 0 && roadOf(oldRow, SPEC, 'opus ', limitsOn(['opus'])) === 'another text (opus)',
    `RED (the argument row's old rule, the unit's first commit): ${barred.length} of ${names.length} names never pass the verb's own row, and the key a person limited to anthropic/claude-x opens nothing at all — the save and the open spec take the id; it also cuts «opus » into another text`, { barred, answers: answersOf(oldRow) });
  const redSpec = MKX.load(SP, editAnchor(read(SP), 'namedModel(s.model) === s.model', '/^[A-Za-z0-9][A-Za-z0-9._:\\-[\\]]{0,79}$/.test(s.model)', SP), 'old-spec-rule');
  ok(openOf(redSpec, 'anthropic/claude-x') === 'bad_model' && openOf(redSpec, 'opus') === 'yes' && roadOf(AKX, redSpec, 'anthropic/claude-x') === 'bad_model at the open spec', 'RED (the open spec\'s old rule): the page opens an OpenCode conversation on anthropic/claude-x, a program is refused bad_model', openOf(redSpec, 'anthropic/claude-x'));
  const wide = MKX.load(MPF, editAnchor(read(MPF), 'const namesNothing = (part) => /^\\.+(', 'const namesNothing = (part) => /^\\.*(', MPF), 'wider-fence');
  const lost = names.filter((id) => pageOf(wide, id) !== 'yes');
  ok(JSON.stringify(lost) === JSON.stringify([FOLDER, RELATIVE, 'anthropic/[1m]']), `RED (the wider fence, an empty part refused too): names the release takes are refused — the folder id ${FOLDER}, the relative one ${RELATIVE} (${lost.join(' · ')})`, lost);
  const noFence = MKX.load(MPF, editAnchor(read(MPF), " && !t.split('/').some(namesNothing) ? t : null;", ' ? t : null;', MPF), 'no-fence');
  const taken = IDS.filter(([id, want]) => want !== 'yes' && pageOf(noFence, id) === 'yes').map(([id]) => id);
  ok(JSON.stringify(taken) === JSON.stringify([`anthropic/${UP}/claude-x`, 'anthropic/./claude-x', `anthropic/${UP}`, `anthropic/${UP}.`, `anthropic/${UP}[1m]`, `custom//${UP}/x`]), `RED (no fence between slashes): ${taken.length} ids with a part of dots only are taken as names (${taken.join(' · ')})`, taken);
  const lastPart = MKX.load(AKF, editAnchor(read(AKF), "if (L.models !== 'any' && !L.models.includes(model))", "if (L.models !== 'any' && !L.models.some((x) => x.split('/').pop() === model.split('/').pop()))", AKF), 'last-part');
  ok(admitsOf(lastPart).includes('openrouter/claude-x') && admitsOf(lastPart).length > 1, `RED (a compare by the last part): the key limited to anthropic's opens another provider's (${admitsOf(lastPart).join(' · ')})`, admitsOf(lastPart));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
