#!/usr/bin/env node
// test-conversation-resume.mjs — the manager design's piece 4 (主开发 2026-11-17): THE VERB conversations.resume. An automation key
// resumes an ENDED conversation within its reach the way a person's Resume press does — the page's own resume road run headless
// (src/server/inbox-reopen.js reopen, through the hub's one line, src/server/resume-line.js) — and NOTHING is sent into it and
// NOTHING is billed. A resume nobody pressed must not start a turn nobody pressed (主开发 02:23Z): from the conversation's KEPT RECORD
// it refuses by name an active goal, a CLI timer mark, and — on a harness whose resume continues a goal by itself — a goal the
// record cannot speak for. In-process: the REAL conversation-ops verbs and seam, the REAL inbox-reopen, the REAL line and the REAL
// spend guard on this run's scratch data; the create case is a stand-in that starts a fake CLI and records every input frame it
// is handed. No hub, no real CLI, no billed turn.
//   ① END, THEN RESUME — live again; the fake CLI received ZERO input frames; the spend ledger has NO new row.
//      CONTROL: one conversations.open in the same world adds ONE automation-open row (the probe sees a billed create).
//      RED CONTROL: a mutant copy of the resume road whose create carries a first message ⇒ the fake CLI receives it.
//   ② refused by name, nothing created: not ended · out of reach · not found · archived · a harness or a window that needs a page
//      (RED CONTROL: the same record in a chat window resumes)
//   ③ THE KEPT RECORD: goal_active · timer_marked · goal_unknown on a harness that continues a goal by itself — RED CONTROL: that
//      harness's row read as 'nothing' resumes the same record; Claude's row resumes an unknown goal; the real capability rows
//   ④ THE LINE IN THE VERB: the third waits (queued, its place) and starts when one ENDED; the eleventh waiting resume of one key ⇒
//      line_full with the count; the same conversation twice ⇒ one create; a person's resume racing it ⇒ `already`; a create
//      that answers an error ⇒ resume_failed with its own words; the line starts only once the boot ADOPTED the live sessions
//      (CONTROL: no gate ⇒ the create runs at once)
//   ⑤ the kept-record facts (keptFacts) over a record and its wrapper's sidecar
//   ⑦ THE RECORD OF THE LAST END, READ (主开发 14:51Z: piece 3 WRITES it, piece 4 reads and judges) — records in the contract's shape
//      read back through a REAL boot-restore's keptRecordOf: codex with a stated none and a queue READ empty resumes; an active goal,
//      a terminal window, a read queue with two, an unstated goal are refused by name; a queue the record does not say was read is
//      refused on a row that runs one by itself (queue_unknown — RED: the same record with queueRead resumes) and not on claude; a
//      restart's sidecar counts its queue only with the read's mark
//   ⑧ the new-harness checklist asks every descriptor's capability row for resumeContinues (RED: the codex row without it)
//   ⑥ the wiring: the line's road and boot gate, the harness rows, the scope row (not billed), the CLI verb, and no spend in the verb's road
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const { ok, counts } = checker();   // B-119d: THE ONE checker (scripts/lib/check.mjs) — a condition is a boolean, a name a string, else it throws
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const OPS = require(path.join(REPO, 'src/server/conversation-ops.js'));
const IR = require(path.join(REPO, 'src/server/inbox-reopen.js'));
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
const SG = require(path.join(REPO, 'src/server/spend-guard.js'));
const { capsOf } = require(path.join(REPO, 'src/backend-caps.js'));
const { harnessRowOf } = require(path.join(REPO, 'src/resume-line.js'));
const DIR = scratch('conv-resume');
fs.mkdirSync(DIR, { recursive: true });

// the open spec's tables for the ONE billed control (a conversations.open of claude) — not a list of every harness
const TABLES = { backends: ['claude'], chatBackends: ['claude'], byBackend: {
  claude: { models: ['opus'], modelFree: true, efforts: ['high'], effortFree: true, permissionModes: ['auto', 'bypassPermissions', 'plan', 'acceptEdits'], permissionBuiltIn: 'default' } } };
const CHAT = { goal: 'none', queue: 0, timerMark: null, mode: 'chat', cwd: '/w/proj', hostId: null, kept: true };   // a goal stated none, a queue READ empty

/** THE SPEND LEDGER as the real guard keeps it: every stamp (the instance's, each identity's, the attended presses) + the disk copy */
const ledger = (W) => { const b = W.guard.snapshot().budget; return { instance: b.instance.length, identities: Object.values(b.identities).reduce((n, a) => n + a.length, 0), attended: (b.attended || []).length, reasons: b.instance.map((s) => s.reason) }; };
const rows = (L) => L.instance + L.identities + L.attended;

/** The key's judge of the mode a resume comes back in (the engine's reopenMode; its laws and reds: test-automation-key-resume): this key allows the built-in one. */
const judgeMode = async () => ({ ok: true, mode: 'default' });

let nW = 0;
/** One world: the real verbs, seam, reopen road, line and spend guard; `answer` = what the stand-in create answers. */
function world({ ir = IR, facts = {}, archived = [], reachable = null, rowOf = (b) => harnessRowOf(capsOf(b)), answer = 'created', hold = false, ready = null, layouts = null, opsMod = OPS, wentOn = null, listedRow = null, askAway = null, reachBy = null, rowHost = undefined, archive = null } = {}) {
  const dataDir = path.join(DIR, 'w' + (++nW));
  fs.mkdirSync(dataDir, { recursive: true });
  const W = { dataDir, creates: [], cli: new Map(), activeSessions: new Map(), ended: new Map(), gates: [] };
  W.guard = SG.create({ dataDir });
  let seq = 0;
  // THE STAND-IN CREATE CASE (src/ws-create.js handleCreate's contract): it starts a fake CLI on the conversation (a resume keeps
  // its id) and hands it a first input frame only when the create message carries one (`initialPrompt` — ws-create's field)
  W.handleCreate = async (ws, data) => {
    W.creates.push({ data, ws });
    if (hold) await new Promise((r) => W.gates.push(r));
    if (answer === 'already') { const old = [...W.activeSessions.keys()].find((k) => W.activeSessions.get(k).backendSessionId === data.resumeId); ws.send(JSON.stringify({ type: 'error', code: 'resume-already-live', existingId: old, reqId: data.reqId, message: 'already live' })); return; }
    if (answer === 'error') { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, message: 'Account error: the account cannot serve' })); return; }
    if (answer === 'runs there') { const no = require(path.join(REPO, 'src/resume-line.js')).attachRefusal(ws, 'box-9'); if (no) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...no })); return; } }   // (anybody else goes on with it: a session)
    if (answer === 'nobody could look') { const { endsNone, lookUnread } = require(path.join(REPO, 'src/resume-line.js')); if (endsNone(ws)) { ws.send(JSON.stringify({ type: 'error', reqId: data.reqId, ...lookUnread('box-9') })); return; } }   // (row B-de11)
    const id = 'sess-' + (++seq);
    const conv = data.resume ? data.resumeId : 'new-' + seq;
    const cli = { inputs: [] };
    if (data.initialPrompt) cli.inputs.push(data.initialPrompt);
    W.cli.set(id, cli);
    W.activeSessions.set(id, { name: data.sessionName || null, cwd: data.cwd, mode: data.mode, backend: data.backend || 'claude', backendSessionId: conv, claudeSessionId: conv, clients: new Map([[ws, {}]]), write: (d) => cli.inputs.push(d) });
    ws.send(JSON.stringify({ type: 'created', sessionId: id, name: data.sessionName || null, reqId: data.reqId }));
  };
  W.endSession = async (d, o) => { const had = W.activeSessions.delete(d.sessionId); o.reply({ type: 'killed', sessionId: d.sessionId, ok: had }); };
  W.ops = opsMod.forDeps({ handleCreate: W.handleCreate, spendGuard: W.guard, activeSessions: W.activeSessions, endSession: W.endSession, specTables: () => TABLES,
    getSessionKey: (s) => (s.backendSessionId ? `${s.backend || 'claude'}:${s.backendSessionId}` : ''), WS_OPEN: 1 });
  W.reopen = ir.create({ getOpenConversation: () => W.ops.openConversation, activeSessions: W.activeSessions, discover: async (key) => { let r = null; try { r = listedRow && (await listedRow(key)).row; } catch { } return { cwd: '/w/proj', sessionKey: key, hostId: rowHost !== undefined ? rowHost : (r && (r.hostId || r.host)) || (facts[key] || {}).hostId || undefined }; },   // (`rowHost`: the machine that the reopen's own row names, where it is not the record's)
    defaultsFor: () => ({ permission: 'default', extraArgs: '' }), log: () => { } });
  W.line = RL.createResumeLine({ start: RL.startThrough({ reopen: (item, o) => W.reopen.reopen(item, o) }), ready, log: () => { } });
  W.verbs = opsMod.automationVerbs({ activeSessions: W.activeSessions, ops: W.ops, waitMs: 0, resumeLine: W.line, resumeFactsOf: (k) => ([...W.activeSessions.values()].some((s) => `${s.backend || 'claude'}:${s.backendSessionId}` === k) ? RL.keptFacts(null) : facts[k] || null),   // (the hub deletes the record of an end once its conversation runs again: src/server/boot-restore.js stoppedSessions)
   
    isArchived: (k) => archived.includes(k), resumeRowOf: rowOf, deadOf: (t) => W.ended.get(t) || null, wentOn, ...(archive ? { archive } : {}), ...(askAway ? { askAway } : {}), ...(listedRow ? { listedRow } : {}),
    ...(layouts ? { rowDesktopOf: (k) => require(path.join(REPO, 'src/resume-line.js')).rowDesktopOf(layouts, k) } : {}) });
  W.ctx = (keyId = 'ak1') => ({ caller: { conversationId: 'mgr-1', sessionKey: 'claude:mgr-1', groups: [] }, keyId, reopenMode: judgeMode,
    reach: reachBy || ((t) => (!reachable || reachable.includes(t.conversationId)) ? { ok: true } : { ok: false, code: 'not_granted', why: 'the key does not reach that conversation' }) });
  W.resume = (target, keyId) => W.verbs['conversations.resume']({ target }, W.ctx(keyId));
  /** an ENDED conversation the stores still name (the real deadOf reads user-state + the Task Groups) */
  W.endedOne = (key, name = null) => { const id = key.slice(key.indexOf(':') + 1); W.ended.set(key, { conversationId: id, sessionKey: key, name, groups: [] }); return key; };
  W.inputs = () => [...W.cli.values()].reduce((n, c) => n + c.inputs.length, 0);
  W.release = async () => { for (let k = 0; k < 40 && W.gates.length; k++) { W.gates.shift()(); await tick(1); } };
  return W;
}

console.log('— ① END, THEN RESUME: live again, nothing sent, nothing billed');
{
  const W = world({ facts: { 'claude:c-1': CHAT } });
  // a person's conversation, live: the page's own create (the ws case), then the key ENDS it (conversations.end)
  await W.ops.openConversation({ type: 'create', backend: 'claude', mode: 'chat', cwd: '/w/proj', resume: true, resumeId: 'c-1', cols: 120, rows: 30 }, { kind: 'human', actBy: 'human:me' }, { ws: IR.headlessCreator('human:me'), attachedSessions: new Set() });
  const live0 = [...W.activeSessions.values()].some((s) => s.backendSessionId === 'c-1');
  // a person's Terminate through the end seam (the agent's end verb now asks piece 3's facts first — not this leg's subject)
  const liveId = [...W.activeSessions].find(([, x]) => x.backendSessionId === 'c-1')[0];
  const answers = [];
  await W.ops.endConversation({ sessionId: liveId }, { kind: 'human', actBy: 'human:me' }, { reply: (m) => answers.push(m) });
  W.endedOne('claude:c-1', 'the build worker');
  const gone = ![...W.activeSessions.values()].some((s) => s.backendSessionId === 'c-1');
  ok(!!live0 && !!gone && answers.some((m) => m && m.ok), `the conversation was live, then a person ended it (${JSON.stringify(answers)})`);
  const before = ledger(W), inputs0 = W.inputs(), creates0 = W.creates.length;
  const r = await W.resume('claude:c-1');
  const s = r.sessionId ? W.activeSessions.get(r.sessionId) : null;
  const made = W.creates[creates0];
  ok(!!r.ok && !!s && s.backendSessionId === 'c-1' && W.creates.length === creates0 + 1, `① resumed: LIVE AGAIN as ${r.sessionId} on the same conversation (c-1), one create`, r);
  ok(!!made && made.data.resume === true && made.data.resumeId === 'c-1' && made.data.mode === 'chat' && made.data.cwd === '/w/proj' && !made.data.initialPrompt, '① the create is the page\'s own resume of c-1 (the resume road\'s message, no first message)', made && made.data);
  ok(!!made && made.ws._headless === true && made.ws._actBy === 'system:automation-ak1' && !s.clients.has(made.ws), '① …from a HEADLESS creator naming the key, which left the session the moment it answered', made && { h: made.ws._headless, by: made.ws._actBy });
  ok(!!made && made.ws._byKey === true, '① …which says that a KEY starts this run (主开发 r16359: its restart lays none of the instance\'s extra arguments)', made && made.ws._byKey);
  const after = ledger(W);
  ok(W.inputs() === inputs0 && W.cli.get(r.sessionId).inputs.length === 0, `① the fake CLI received ZERO input frames (${W.cli.get(r.sessionId).inputs.length})`);
  ok(rows(after) === rows(before), `① the spend ledger has NO new row (${rows(before)} → ${rows(after)})`, { before, after });
  ok(r.link === 'vibespace://conversation/claude:c-1' && r.desktop === null && /nothing was sent to it/.test(r.note) && /background tasks it had started ended with its process/.test(r.note) && !/timer|cron/.test(r.note) && r.target === 'c-1', '① the answer: the link, desktop null (no row on this hub), the note (what ended with the process, nothing sent — no promise about CLI timers)', r);
  // CONTROL: one billed create in the same world — the probe sees it
  const o = await W.verbs['conversations.open']({ cwd: '/w/proj', backend: 'claude', mode: 'chat', name: 'a worker' }, W.ctx());
  const ctl = ledger(W);
  ok(!!o.ok && rows(ctl) === rows(after) + 2 && ctl.instance === after.instance + 1 && ctl.reasons[ctl.reasons.length - 1] === 'automation-open', `① CONTROL: one conversations.open in the same world adds ONE automation-open row (instance ${after.instance} → ${ctl.instance}, the key's ${after.identities} → ${ctl.identities})`, { o, ctl });
  W.guard.flush();
  await tick(50);
  let disk = null; try { disk = JSON.parse(fs.readFileSync(path.join(W.dataDir, 'spend-budget.json'), 'utf8')); } catch { disk = null; }
  ok(!!disk && !!disk.budget && disk.budget.instance.length === 1 && disk.budget.instance[0].reason === 'automation-open', '① …and on disk the ledger holds exactly that one row — none from the resume', disk && disk.budget);
}
{
  // RED CONTROL: the road with a first message (a mutant copy of the PURE resume message; the ORCH copy reads it) ⇒ the probe sees it
  const M = mutantCopies('conv-resume', REPO);
  const pure = fs.readFileSync(path.join(REPO, 'src/inbox-reopen.js'), 'utf8'), orch = fs.readFileSync(path.join(REPO, 'src/server/inbox-reopen.js'), 'utf8');
  const patched = anchored(pure, 'resume: true, resumeId: conv.id,', "resume: true, resumeId: conv.id, initialPrompt: 'continue',", 'first-message');
  ok(patched !== pure, '① (the first-message patch applied)');
  const pureCopy = M.write('src/inbox-reopen.js', patched, 'first-message');
  const orchCopy = anchored(orch, "require('../inbox-reopen.js')", `require(${JSON.stringify(pureCopy)})`, 'the inbox-reopen ORCH reads the patched copy');
  ok(orchCopy !== orch, '① (the ORCH copy rewired to the patched message)');
  const W = world({ ir: require(M.write('src/server/inbox-reopen.js', orchCopy, 'first-message')), facts: { 'claude:c-2': CHAT } });
  W.endedOne('claude:c-2');
  const r = await W.resume('claude:c-2');
  ok(!!r.ok && W.inputs() === 1, `① RED CONTROL: a road whose create carries a first message — the fake CLI received ${W.inputs()} input frame (the leg's zero would be red)`, r);
  // RED CONTROL: the verb without that word ⇒ its creator does not say who starts it
  const OPSrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf8'), wordless = require(M.write('src/server/conversation-ops.js', anchored(OPSrc, ', byKey: true, yet: asked,', ', yet: asked,', 'the verb without the word'), 'no-key-word'));
  const Wk = world({ opsMod: wordless, facts: { 'claude:c-3': CHAT } });
  Wk.endedOne('claude:c-3');
  const rk = await Wk.resume('claude:c-3');
  ok(!!rk.ok && Wk.creates.length === 1 && Wk.creates[0].ws._byKey !== true, '① RED CONTROL: a verb that does not hand the word on — the run a key resumed is recorded as a person\'s', { r: rk, byKey: Wk.creates[0] && Wk.creates[0].ws._byKey });
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 3, label: '① ' })) ok(!!c.pass, c.name, c.detail);
}

console.log('— ①b ENDED BY THE HUB, for it spent on by use behind its stop (src/server/team-pay.js): a person\'s Resume brings it back');
{
  const W = world({ facts: { 'claude:c-9': CHAT } }), page = () => W.ops.openConversation({ type: 'create', backend: 'claude', mode: 'chat', cwd: '/w/proj', resume: true, resumeId: 'c-9', cols: 120, rows: 30 }, { kind: 'human', actBy: 'human:me' }, { ws: IR.headlessCreator('human:me'), attachedSessions: new Set() }), idOf = () => ([...W.activeSessions].find(([, x]) => x.backendSessionId === 'c-9') || [])[0];
  await page(); const first = idOf(), end = await W.ops.endConversation({ sessionId: first, webuiId: first }, { kind: 'team', team: 'T-1', title: 'Harbour', sessionKey: null, name: 'VibeSpace' }), gone = !idOf(); W.endedOne('claude:c-9', 'the build worker');
  await page(); const again = idOf(), made = W.creates[W.creates.length - 1].data; ok(!!first && end.ok === true && gone && !!again && again !== first && made.resume === true && made.resumeId === 'c-9' && !made.initialPrompt && W.inputs() === 0, '①b it was ended, and the person\'s Resume has it live again on the same conversation, with nothing sent into it', { end, again, made });
}

console.log('— ② REFUSED BY NAME, nothing created');
{
  const W = world({ facts: { 'claude:t-1': { ...CHAT, mode: 'terminal' }, 'claude:t-2': CHAT, 'shell:sh-1': { ...CHAT }, 'claude:a-1': CHAT } , archived: ['claude:a-1'] });
  await W.ops.openConversation({ type: 'create', backend: 'claude', mode: 'chat', cwd: '/w/proj', resume: true, resumeId: 'live-1', cols: 120, rows: 30 }, { kind: 'human', actBy: 'human:me' }, { ws: IR.headlessCreator('human:me'), attachedSessions: new Set() });
  const c0 = W.creates.length;
  const live = await W.resume('claude:live-1');
  ok(!live.ok && live.code === 'not_ended' && /message it instead \(its link is in this answer\)/.test(live.why) && !!live.sessionId && live.link === 'vibespace://conversation/claude:live-1', '② a conversation that is running ⇒ not_ended (its id and link named)', live);
  const nf = await W.resume('claude:nobody');
  ok(!nf.ok && nf.code === 'not_found', '② a conversation neither live nor ended here ⇒ not_found', nf);
  W.endedOne('claude:a-1');
  const ar = await W.resume('claude:a-1');
  ok(!ar.ok && ar.code === 'archived' && /un-archiving it is the person/.test(ar.why), '② archived ⇒ archived (un-archiving is the person\'s)', ar);
  W.endedOne('shell:sh-1');
  const sh = await W.resume('shell:sh-1');
  ok(!sh.ok && sh.code === 'needs_a_page' && /no chat road/.test(sh.why), '② a harness with no chat road (the shell) ⇒ needs_a_page', sh);
  W.endedOne('claude:t-1');
  const tm = await W.resume('claude:t-1');
  ok(!tm.ok && tm.code === 'needs_a_page' && /terminal window/.test(tm.why), '② a conversation that ran in a TERMINAL window ⇒ needs_a_page (the headless road starts chat only)', tm);
  ok(W.creates.length === c0, `② …none of them created anything (${W.creates.length - c0})`);
  W.endedOne('claude:t-2');
  const tc = await W.resume('claude:t-2');
  ok(!!tc.ok && W.creates.length === c0 + 1, '② RED CONTROL: the same record in a CHAT window resumes (one create) — the refusal is the window\'s doing', tc);
  const R = world({ facts: { 'claude:r-1': CHAT }, reachable: ['someone-else'] });
  R.endedOne('claude:r-1');
  const rr = await R.resume('claude:r-1');
  ok(!rr.ok && rr.code === 'not_granted' && R.creates.length === 0, '② out of the key\'s reach ⇒ not_granted, nothing created', rr);
}

console.log('— ③ THE KEPT RECORD: a resume nobody pressed starts no turn nobody pressed');
{
  const facts = { 'claude:g-1': { ...CHAT, goal: 'active' }, 'claude:m-1': { ...CHAT, timerMark: true }, 'codex:u-1': { ...CHAT, goal: 'unknown' }, 'claude:u-2': { ...CHAT, goal: 'unknown' }, 'codex:n-1': CHAT };
  const W = world({ facts });
  for (const k of Object.keys(facts)) W.endedOne(k);
  const g = await W.resume('claude:g-1'), m = await W.resume('claude:m-1'), u = await W.resume('codex:u-1');
  ok(!g.ok && g.code === 'goal_active' && /continue its goal — a billed turn/.test(g.why), '③ an ACTIVE goal in the kept record ⇒ goal_active', g);
  ok(!m.ok && m.code === 'timer_marked' && /CLI timer/.test(m.why), '③ a CLI timer mark ⇒ timer_marked (its own code)', m);
  ok(!u.ok && u.code === 'goal_unknown' && /continues an active goal by itself/.test(u.why), '③ codex (its resume continues a goal by itself) with a goal the record cannot speak for ⇒ goal_unknown', u);
  ok(W.creates.length === 0, `③ …none of the three created anything (${W.creates.length})`);
  const u2 = await W.resume('claude:u-2'), n1 = await W.resume('codex:n-1');
  ok(!!u2.ok && !!n1.ok && W.creates.length === 2, '③ Claude (read to start nothing on a resume) with an unknown goal, and codex with NO goal: both resumed', { u2, n1 });
  // RED CONTROL: codex's row read as 'nothing' — the same unknown-goal record resumes: the refusal is the row's doing
  const R = world({ facts, rowOf: (b) => (b === 'codex' ? { resumeContinues: 'nothing', headless: true } : harnessRowOf(capsOf(b))) });
  R.endedOne('codex:u-1');
  const ru = await R.resume('codex:u-1');
  ok(!!ru.ok && R.creates.length === 1, '③ RED CONTROL: codex\'s row read as \'nothing\' — the same record RESUMES (one create)', ru);
  const rowsNow = Object.fromEntries(['claude', 'codex', 'opencode', 'antigravity', 'shell', 'no-such-harness'].map((b) => [b, harnessRowOf(capsOf(b))]));
  ok(rowsNow.claude.resumeContinues === 'nothing' && rowsNow.codex.resumeContinues === 'goal' && rowsNow.opencode.resumeContinues === 'nothing' && rowsNow.antigravity.resumeContinues === 'nothing'
    && !!rowsNow.claude.headless && !!rowsNow.codex.headless && !!rowsNow.opencode.headless && !!rowsNow.antigravity.headless && rowsNow.shell.headless === false
    && rowsNow['no-such-harness'].resumeContinues === 'unread' && rowsNow['no-such-harness'].headless === false
    && rowsNow.claude.midSession === true && rowsNow.codex.midSession === true && rowsNow.antigravity.midSession === true && rowsNow.opencode.midSession === false && rowsNow.shell.midSession === false && rowsNow['no-such-harness'].midSession === false,
  '③ the declared rows (src/backend-caps.js): claude/opencode/antigravity \'nothing\', codex \'goal\'; the shell and an undeclared harness have no headless road; a message mid-session reaches claude/codex/antigravity, never opencode or the shell (piece 7 reads it: 主开发 2026-11-20 04:07Z)', rowsNow);
  const V = require(path.join(REPO, 'src/resume-line.js')).resumeVerdict;
  ok(['unread', undefined, 'maybe'].every((rc) => V({ goal: 'none', mode: 'chat' }, { resumeContinues: rc, headless: true }).code === 'harness_unread') && V({ goal: 'unknown', mode: 'chat' }, { resumeContinues: 'unread', headless: true }).code === 'harness_unread',
    '③ a row that declares NEITHER value is refused whatever the goal says — harness_unread, even with a stated none (the cure round\'s must 1)');
}

console.log('— ④ THE LINE IN THE VERB');
{
  const W = world({ facts: { 'claude:q-0': CHAT, 'claude:q-1': CHAT, 'claude:q-2': CHAT }, hold: true });
  for (const k of ['claude:q-0', 'claude:q-1', 'claude:q-2']) W.endedOne(k);
  const p0 = W.resume('claude:q-0'), p1 = W.resume('claude:q-1');
  const third = await W.resume('claude:q-2');
  await tick(2);
  ok(!!third.ok && third.queued === true && third.position === 1 && W.creates.length === 2 && third.link === 'vibespace://conversation/claude:q-2', `④ two start, the third is answered at once: queued, place ${third.position} — ${W.creates.length} creates in flight`, third);
  W.gates.shift()();
  await tick(5);
  ok(W.creates.length === 3, `④ one start ENDED ⇒ the third starts (${W.creates.length} creates)`);
  await W.release();
  const [a0, a1] = await Promise.all([p0, p1]);
  await tick(5);
  ok(!!a0.ok && !!a1.ok && [...W.activeSessions.values()].filter((s) => /^q-/.test(s.backendSessionId)).length === 3, '④ …and all three are live');
}
{
  const keys = Array.from({ length: 14 }, (_, k) => 'claude:f-' + k);
  const W = world({ facts: Object.fromEntries(keys.map((k) => [k, CHAT])), hold: true });
  for (const k of keys) W.endedOne(k);
  const answers = [];
  for (const k of keys.slice(0, 12)) answers.push(await Promise.race([W.resume(k), tick(5).then(() => 'started')]));
  const eleventh = await W.resume(keys[12]);
  const other = await W.resume(keys[13], 'ak2');
  ok(answers.filter((a) => a === 'started').length === 2 && answers.filter((a) => a && a.queued).length === 10 && !eleventh.ok && eleventh.code === 'line_full' && eleventh.count === 10 && /^10 of this key's resumes wait their turn — ask again once one of them has started \(conversations status names it live\)$/.test(eleventh.why),
    `④ one key: two running, ten waiting — its eleventh waiting resume ⇒ ${eleventh.code} with the count ${eleventh.count}`, eleventh);
  ok(!!other.ok && !!other.queued && other.position === 11, `④ …another key is not refused (its place ${other.position})`, other);
  await W.release();
}
{
  const W = world({ facts: { 'claude:j-1': CHAT }, hold: true });
  W.endedOne('claude:j-1');
  const a = W.resume('claude:j-1', 'ak1'), b = W.resume('claude:j-1', 'ak2');
  await tick(2);
  await W.release();
  const [ra, rb] = await Promise.all([a, b]);
  ok(!!ra.ok && !!rb.ok && ra.sessionId === rb.sessionId && W.creates.length === 1, `④ the same conversation asked by two keys at once ⇒ ONE create, both answered with ${ra.sessionId}`, { ra, rb });
}
{
  // the stand-in answers resume-already-live naming the person's session (its backendSessionId the conversation's, as ws-create finds it)
  const P = world({ facts: { 'claude:k-3': CHAT }, answer: 'already', hold: true });
  P.endedOne('claude:k-3');
  const pending = P.resume('claude:k-3');
  await tick(2);
  P.activeSessions.set('sess-person', { backend: 'claude', backendSessionId: 'k-3', clients: new Map() });   // the person's press won the race
  await P.release();
  const pr = await pending;
  ok(!!pr.ok && pr.already === true && pr.sessionId === 'sess-person' && P.creates.length === 1, '④ a person\'s Resume racing the verb ⇒ ONE session: the verb answers `already` with the person\'s', pr);
}
{
  const W = world({ facts: { 'claude:e-1': CHAT }, answer: 'error' });
  W.endedOne('claude:e-1');
  const r = await W.resume('claude:e-1');
  ok(!r.ok && r.code === 'resume_failed' && r.why === 'Account error: the account cannot serve — a person can resume it from its window', '④ a create that answers an error ⇒ resume_failed with the create\'s own reason by name, and the door', r);
  const Wt = world({ facts: { 'claude:e-9': CHAT }, answer: 'runs there' }); Wt.endedOne('claude:e-9'); const rt = await Wt.resume('claude:e-9');
  ok(!rt.ok && rt.code === 'still_runs_there' && rt.why === 'its program still runs on box-9, in a permission mode nobody has read, so nothing was started and nothing attached — a person can resume it from its window' && !Wt.activeSessions.size, '④ a create that finds the conversation\'s program still running on a paired machine ⇒ still_runs_there, in its own words and with the door (the mark is on the creator the verb\'s road makes)', rt);
  const OPF = 'src/server/conversation-ops.js', mutely = async (opsMod) => { const Wm = world({ facts: { 'claude:e-8': CHAT }, answer: 'nobody could look', ...(opsMod ? { opsMod } : {}) }); Wm.endedOne('claude:e-8'); const r = await Wm.resume('claude:e-8'); return { ok: r.ok, code: r.code, why: r.why, open: Wm.activeSessions.size }; };
  const rm = await mutely(), rmRed = await mutely(mutantCopies('conv-resume-mute', REPO).load(OPF, anchored(fs.readFileSync(path.join(REPO, OPF), 'utf8'), "require('../resume-line.js').STILL_RUNS, require('../resume-line.js').LOOK_UNREAD, ", "require('../resume-line.js').STILL_RUNS, ", 'that code is not told'), 'mute-untold'));
  ok(!rm.ok && rm.code === 'store_unread' && /^whether another program runs this conversation on box-9 could not be looked at just now, so nothing was ended and nothing started: ask again in a moment — /.test(rm.why) && rm.open === 0 && rmRed.code === 'resume_failed', '④ …and where its machine did not say whether another program runs it ⇒ store_unread, the code by which an agent asks again (row B-de11; RED: told as a start that failed)', { rm, rmRed });
  // a person's reply that meets such a start on its way: refused, it is; the reply asks for itself and goes on with that program
  const meets = async (ir) => { const J = world({ ...(ir ? { ir } : {}), facts: { 'claude:e-7': CHAT }, answer: 'runs there', hold: true }); J.endedOne('claude:e-7'); const key = J.resume('claude:e-7'); for (let k = 0; k < 40 && !J.gates.length; k++) await tick(1); const reply = J.reopen.reopen({ sessionKey: 'claude:e-7', cwd: '/w/proj' }, { by: 'human:me' }), one = J.creates.length; let open = true; const both = Promise.all([key, reply]).finally(() => { open = false; }); for (let k = 0; k < 200 && open; k++) await J.release().then(() => tick(1)); const [a, b] = await both; return `${one} start(s) as it asks; the automation: ${a.ok ? 'resumed' : a.code}; the reply: ${b.ok ? 'goes on' : b.code || b.why}; ${J.creates.length} start(s), ${J.activeSessions.size} session(s)`; };
  const IRF = 'src/server/inbox-reopen.js', met = await meets(), metRed = await meets(mutantCopies('conv-resume-meets', REPO).load(IRF, anchored(fs.readFileSync(path.join(REPO, IRF), 'utf8'), "if (inflight.has(key) && byKey !== true) return", 'if (false) return', 'the reply takes the answer of the start it met'), 'takes-that-answer'));
  ok(met === '1 start(s) as it asks; the automation: still_runs_there; the reply: goes on; 2 start(s), 1 session(s)' && metRed === '1 start(s) as it asks; the automation: still_runs_there; the reply: still_runs_there; 1 start(s), 0 session(s)', '④ a person\'s reply that meets an automation\'s start refused beside a running program asks for itself and goes on with it (RED: it takes the refusal of the start it met)', { met, metRed });
}
{
  let adopted;
  const gate = new Promise((r) => { adopted = r; });
  const W = world({ facts: { 'claude:b-1': CHAT }, ready: gate });
  W.endedOne('claude:b-1');
  const r = await W.resume('claude:b-1');
  await tick(5);
  ok(!!r.ok && r.queued === true && r.position === 1 && W.creates.length === 0, '④ before the boot ADOPTED the live sessions the line starts nothing (queued, place 1, no create)', r);
  adopted();
  await tick(10);
  ok(W.creates.length === 1 && [...W.activeSessions.values()].some((s) => s.backendSessionId === 'b-1'), '④ …the boot adopted them ⇒ the waiting resume starts');
  const C = world({ facts: { 'claude:b-2': CHAT } });
  C.endedOne('claude:b-2');
  const rc = await C.resume('claude:b-2');
  ok(!!rc.ok && !rc.queued && C.creates.length === 1, '④ CONTROL: with no boot gate the same resume starts at once');
}

{
  // the answer names the desktop of the row that shows it (the hub's layouts, read only)
  const W = world({ facts: { 'claude:d-1': CHAT }, layouts: { desktopMeta: [{ id: 'desk-2', name: 'Desk 2' }], desktops: { 'desk-2': { autoSave: { windows: [{ winId: 'e-1', type: 'chat', backend: 'claude', backendSessionId: 'd-1' }] } } } } });
  W.endedOne('claude:d-1');
  const r = await W.resume('claude:d-1');
  ok(!!r.ok && !!r.desktop && r.desktop.id === 'desk-2' && r.desktop.name === 'Desk 2', '④ the answer names the desktop of the conversation\'s row ({id, name}); with no row it is null (①)', r.desktop);
}

console.log('— ⑤ THE KEPT-RECORD FACTS');
{
  const kf = RL.keptFacts, nameOf = RL.sidecarNameOf;
  const meta = { backend: 'claude', cwd: '/w/p', mode: 'chat', webuiSessionId: 'sess-7-1' };
  const k = (o = {}) => ({ sockFile: 'cw-7-1', meta: { ...meta, ...o } });
  ok(kf(null).goal === 'unknown' && kf(null).kept === false && kf(null).mode === null && nameOf(null) === null, '⑤ no kept record ⇒ goal unknown, mode unknown (never «none»), no sidecar to read');
  ok(nameOf(k()) === 'sess-7-1' && kf(k(), { goal: 'ship it', goalStatus: 'active' }).goal === 'active', '⑤ the wrapper\'s active goal ⇒ active (its sidecar named by the meta\'s webui id)');
  ok(['complete', 'paused', 'cleared'].every((st) => kf(k(), { goal: null, goalStatus: st }).goal === 'none') && kf(k(), { goal: null, goalStatus: null }).goal === 'none', '⑤ a goal STATED complete / paused / cleared, or stated absent (the keys held, null) ⇒ none');
  ok(kf(k(), { mode: 'chat' }).goal === 'unknown' && kf(k(), { mode: 'chat', streaming: false }).goal === 'unknown', '⑤ «NO GOAL STATED» IS NOT «NO GOAL»: a sidecar that never names a goal (its goal read failed, the wrapper died first) ⇒ unknown (must 1)');
  ok(kf(k(), { queue: [{}, {}], queueReadAt: 1793499999000 }).queue === 2 && kf(k(), { queue: [], queueReadAt: 1793499999000 }).queue === 0 && kf(k(), { queue: [] }).queue === null && kf(k(), {}).queue === null && kf(k(), { queue: [{}, { held: 'mode' }], queueReadAt: 1793499999000 }).queue === 1,
    '⑤ the thread queue a sidecar states only with the wrapper\'s READ mark (queueReadAt): its length, without the rows that waited with the wrapper (B-b79a: they ended with it); an empty list never read, or none ⇒ null (主开发 14:51Z)');
  ok(kf(k(), { goal: 'x', goalStatus: 'usageLimited' }).goal === 'unknown' && kf(k(), null).goal === 'unknown', '⑤ a status it cannot judge, or no sidecar ⇒ unknown');
  ok(kf(k(), { goal: 'x' }).goal === 'active', '⑤ a goal with no status (an older wrapper) ⇒ active');
  ok(kf(k({ cliTimerMark: true }), {}).timerMark === true && kf(k(), {}).timerMark === null, '⑤ the CLI timer mark is the record\'s one-way mark');
  const legacy = { sockFile: 'cw-9-2.orphan', meta: { cwd: '/w' } };
  ok(nameOf(legacy) === 'sess-9-2' && kf(legacy, { mode: 'chat' }).mode === 'chat' && kf({ sockFile: 'cw-9', meta: { cwd: '/w' } }, {}).mode === 'terminal', '⑤ no webui id in the meta ⇒ sess-<n> of cw-<n>; the mode the wrapper\'s chat, else the meta\'s (default terminal)');
  ok(nameOf(k({ webuiSessionId: '../../etc/x' })) === null && nameOf(k({ webuiSessionId: 'a/b' })) === null, '⑤ a webui id that is not a plain file name names no sidecar (never read)');
}

console.log('— ⑦ THE RECORD OF THE LAST END, READ (a real boot-restore; the record in the contract\'s shape — piece 3 writes it)');
{
  const BRm = require(path.join(REPO, 'src/server/boot-restore.js'));
  const quietly = async (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await fn(); } finally { console.log = l; console.warn = w; } };
  let nE = 0;
  // r6075: a conversation's transcript where its harness's own locate finds it, under the suite's OWN home (scratch.mjs re-homed it:
  // refused by name anywhere else) — a codex rollout «…-<thread>.jsonl» under ~/.codex/sessions, a claude «<id>.jsonl» under
  // ~/.claude/projects. Nothing reads its lines here: the resume verb's facts are the kept record's and its sidecar's
  const HOME7 = String(process.env.HOME || '');
  const homeIsScratch = /^\/(?:tmp|var\/tmp)\//.test(HOME7 + '/') && !!HOME7;
  if (!homeIsScratch) ok(false, `⑦ harness: the suite's HOME is a scratch home before a transcript is planted in it (it is ${JSON.stringify(HOME7)})`);
  const plantTranscript = (backend, cid) => {
    if (!homeIsScratch) return;
    if (backend === 'codex') { const d = path.join(HOME7, '.codex', 'sessions', '2026', '11', '29'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `rollout-2026-11-29T00-00-00-${cid}.jsonl`), JSON.stringify({ type: 'session_meta', payload: { id: cid, cwd: '/w/proj' } }) + '\n'); }
    else { const d = path.join(HOME7, '.claude', 'projects', '-w-proj'); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, `${cid}.jsonl`), JSON.stringify({ type: 'user', sessionId: cid, cwd: '/w/proj' }) + '\n'); }
  };
  const readerWorld = () => {
    const d = path.join(DIR, 'rd' + (++nE)), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
    for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
    const activeSessions = new Map(), creates = [];
    const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
      readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    const road = { kept: br.keptRecordOf };
    const readJson = async (f) => JSON.parse(await fs.promises.readFile(f, 'utf8'));
    let n = 0;
    // THE RECORD'S CONTRACT (主开发 14:51Z): an end's record — reason «ended», endedBy, the time, endFacts {goalStated, goalStatus,
    // queueRead, queueCount}, the mode, the folder, the machine — kept where a restart keeps its own (<sock>.json.stopped)
    // r6075 (lane lg-remote-hardening): AND ITS TRANSCRIPT, as a person's conversation has one — the boot's own chain (loadKept →
    // locateOrDrop, one record at a time, off the loop) DELETES a record whose harness proves no transcript is here (nothing
    // to resume), so a record with none was read only if the read beat that delete: 5edd5b665's gate read thr-a's record null in its
    // UTC zone (the drop landed first — placed at will below). `transcript: false` = the release's scene (a sentinel, a red control)
    const ended = (backend, cid, endFacts, { mode = 'chat', transcript = true } = {}) => {
      const sock = `cw-${++n}-1793500000000`, file = path.join(META, sock + '.json.stopped');
      if (transcript) plantTranscript(backend, cid);
      fs.writeFileSync(file, JSON.stringify({ backend, backendSessionId: cid, mode, cwd: '/w/proj', host: null, name: 'conv ' + n, webuiSessionId: `sess-${n}-1793500000000`,
        status: 'stopped', stoppedAt: 1793500000000 + n, stopReason: 'ended', endedBy: { kind: 'person', id: null, name: null }, endFacts }));
      return file;
    };
    // a restart's record: its wrapper's sidecar beside it (the boot's own road)
    const restarted = (backend, cid, sidecar) => {
      const sock = `cw-${++n}-1793500000000`, id = `sess-${n}-1793500000000`;
      plantTranscript(backend, cid);   // 主开发 r16662: the boot's chain asks for a restart's copy too
      fs.writeFileSync(path.join(META, sock + '.json.stopped'), JSON.stringify({ backend, backendSessionId: cid, mode: 'chat', cwd: '/w/proj', webuiSessionId: id, status: 'stopped', stoppedAt: 1793500000000 + n, stopReason: 'dead-socket-at-boot' }));
      fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify(sidecar));
    };
    const handleCreate = async (ws, data) => { creates.push(data); const id = 'sess-live-' + creates.length; activeSessions.set(id, { backend: data.backend || 'claude', backendSessionId: data.resumeId, clients: new Map([[ws, {}]]) }); ws.send(JSON.stringify({ type: 'created', sessionId: id, reqId: data.reqId })); };
    const ops = OPS.forDeps({ handleCreate, activeSessions, specTables: () => TABLES, getSessionKey: (x) => (x.backendSessionId ? `${x.backend || 'claude'}:${x.backendSessionId}` : ''), WS_OPEN: 1 });
    const reopen = IR.create({ getOpenConversation: () => ops.openConversation, activeSessions, discover: async (key) => ({ cwd: '/w/proj', sessionKey: key }), defaultsFor: () => ({ permission: 'default', extraArgs: '' }), log: () => { } });
    const line = RL.createResumeLine({ start: RL.startThrough({ reopen: (i, o) => reopen.reopen(i, o) }), log: () => { } });
    const verbs = OPS.automationVerbs({ activeSessions, ops, waitMs: 0, resumeLine: line, resumeFactsOf: RL.factsReaderOver({ buffersDir: BUF, road, readJson }),
      resumeRowOf: (b) => harnessRowOf(capsOf(b)), deadOf: (t) => { const k = String(t), i = k.indexOf(':'); return { conversationId: k.slice(i + 1), sessionKey: k, name: null, groups: [] }; } });
    const ctx = { caller: { conversationId: 'mgr-1', sessionKey: 'claude:mgr-1', groups: [] }, keyId: 'ak1', reach: () => ({ ok: true }), reopenMode: judgeMode };
    return { creates, ended, restarted, resume: (key) => verbs['conversations.resume']({ target: key }, ctx), kept: (key) => br.keptRecordOf(key) };
  };
  const E = readerWorld();
  const NONE_READ = { goalStated: true, goalStatus: null, queueRead: true, queueCount: 0 };
  E.ended('codex', 'thr-a', NONE_READ);
  E.ended('codex', 'thr-b', { ...NONE_READ, goalStatus: 'active' });
  E.ended('claude', 'c0de0000-0000-4000-8000-00000000000c', { goalStated: false, goalStatus: null, queueRead: false, queueCount: null }, { mode: 'terminal' });
  E.ended('codex', 'thr-q', { ...NONE_READ, queueCount: 2 });
  E.ended('codex', 'thr-u', { ...NONE_READ, queueRead: false, queueCount: 0 });   // the wrapper's empty list before any read: no fact
  E.ended('codex', 'thr-g', { goalStated: false, goalStatus: null, queueRead: true, queueCount: 0 });
  E.ended('claude', 'c0de0000-0000-4000-8000-0000000000c1', { goalStated: false, goalStatus: null, queueRead: false, queueCount: null });
  const ka = await E.kept('codex:thr-a');
  ok(!!ka && ka.meta.stopReason === 'ended' && ka.meta.endFacts.queueRead === true, '⑦ an end\'s record in the contract\'s shape is read back through boot-restore\'s own reader (keptRecordOf)', ka && ka.meta);
  const ra = await E.resume('codex:thr-a');
  ok(!!ra.ok && E.creates.length === 1 && E.creates[0].resumeId === 'thr-a', '⑦ codex whose end STATED no goal and a queue READ empty: resumed', ra);
  const rb = await E.resume('codex:thr-b');
  ok(!rb.ok && rb.code === 'goal_active', '⑦ codex whose end stated an ACTIVE goal: refused goal_active', rb);
  const rc = await E.resume('claude:c0de0000-0000-4000-8000-00000000000c');
  ok(!rc.ok && rc.code === 'needs_a_page' && /terminal window/.test(rc.why), '⑦ a conversation that ended in a TERMINAL window: refused needs_a_page', rc);
  const rq = await E.resume('codex:thr-q');
  ok(!rq.ok && rq.code === 'queue_kept' && /^2 messages still wait in its thread's queue/.test(rq.why), '⑦ a queue READ with two in it: refused queue_kept (2)', rq);
  const ru = await E.resume('codex:thr-u');
  ok(!ru.ok && ru.code === 'queue_unknown' && /does not say its thread's queue was read/.test(ru.why), '⑦ codex whose record does NOT say its queue was read (the wrapper\'s empty list before any read): refused queue_unknown — the same record with queueRead true resumed (thr-a)', ru);
  const rg = await E.resume('codex:thr-g');
  ok(!rg.ok && rg.code === 'goal_unknown', '⑦ codex whose end did not state its goal: refused goal_unknown', rg);
  const rcl = await E.resume('claude:c0de0000-0000-4000-8000-0000000000c1');
  ok(!!rcl.ok, '⑦ claude (read to start nothing on a resume) with neither its goal nor its queue stated: resumed — an unread queue refuses only a row that runs one by itself', rcl);
  // PLACED AT WILL (r6075): the window 5edd5b665's UTC first try met — the leg's read against boot-restore's own chain. The read is HELD
  // until the chain has acted: the boot's load started (a read of no conversation), then the meta file of a record with NO transcript
  // GONE (the chain dropped it — the witness; not gone within 10 s ⇒ the stall did not form: a red by name, r5874). THE RELEASE's SCENE
  // (the read record has no transcript): it is that record, and the held read answers null (RED CONTROL). THIS SCENE (its transcript
  // there, a sentinel without one): the sentinel dropped, the read record read back whole — whatever the chain's order
  const heldRead = async (W, key, gone) => { await W.kept('codex:no-such-thread'); const t0 = Date.now(); while (fs.existsSync(gone) && Date.now() - t0 < 10000) await tick(20); return { formed: !fs.existsSync(gone), rec: await W.kept(key) }; };
  {
    const R = readerWorld(), rf = R.ended('codex', 'thr-ra', NONE_READ, { transcript: false });
    const hr = await quietly(() => heldRead(R, 'codex:thr-ra', rf));
    if (!hr.formed) ok(false, '⑦ PLACED: the stall did not form — the chain left the record with no transcript in place for 10 s, so the release\'s read is not judged (r5874: a red by name)', hr);
    else ok(hr.rec === null, '⑦ RED CONTROL (the release\'s scene, placed at will): the read held until the chain dropped the ended record of a conversation with no transcript answers null — 5edd5b665\'s UTC first try, made at will', hr);
    const S = readerWorld(), sa = S.ended('codex', 'thr-sa', NONE_READ), sz = S.ended('codex', 'thr-sz', NONE_READ, { transcript: false });
    const hs = await quietly(() => heldRead(S, 'codex:thr-sa', sz));
    if (!hs.formed) ok(false, '⑦ PLACED: the stall did not form — the chain left the sentinel (no transcript) in place for 10 s (r5874: a red by name)', hs);
    else ok(!!hs.rec && hs.rec.meta.stopReason === 'ended' && hs.rec.meta.endFacts.queueRead === true && fs.existsSync(sa),
      '⑦ PLACED (the same stall, this scene): the chain ran in the window (the sentinel with no transcript dropped) and the record of a conversation whose transcript is here is read back whole, its file kept', { formed: hs.formed, rec: hs.rec && hs.rec.meta });
  }
  // THE ONE SHARED LEG (主开发 15:19Z — the same bytes in piece 3's suite): a sidecar holding a goal and NO status, through piece 3's
  // REAL writer (boot-restore endFactsBefore + keepEnded) ⇒ the record's goalStatus says active ⇒ the verdict refuses on codex
  {
    const d = path.join(DIR, 'shared'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets');
    for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
    const activeSessions = new Map();
    const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
      readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    const SHARED_BYTES = JSON.stringify({ mode: 'chat', goal: 'ship the lane' });   // a goal held, no status
    fs.writeFileSync(path.join(BUF, 'sess-7-1793600000000.json'), SHARED_BYTES);
    const session = { backend: 'codex', backendSessionId: 'thr-shared', mode: 'chat', cwd: '/w/proj', host: null };
    const facts = await br.endFactsBefore(session, 'sess-7-1793600000000');
    await quietly(() => br.keepEnded('cw-7-1793600000000', { backend: 'codex', backendSessionId: 'thr-shared', mode: 'chat', cwd: '/w/proj', webuiSessionId: 'sess-7-1793600000000' }, { kind: 'person', actorId: null, name: null }, facts));
    const rec = await br.keptRecordOf('codex:thr-shared');
    const F = RL.keptFacts(rec, null);
    const v = require(path.join(REPO, 'src/resume-line.js')).resumeVerdict({ ...F, archived: false }, harnessRowOf(capsOf('codex')));
    ok(facts.goalStated === true && !!rec && rec.meta.endFacts.goalStatus === 'active' && F.goal === 'active' && !v.ok && v.code === 'goal_active',
      '⑦ THE SHARED LEG: a sidecar holding a goal and no status ⇒ piece 3\'s writer keeps goalStatus active ⇒ this reader reads ACTIVE ⇒ refused goal_active on codex', { facts, endFacts: rec && rec.meta.endFacts, F: F.goal, v });
  }
  // WHAT IT WAS OPENED WITH (主开发 r16227 (4)): the real record writer and reader, a restart's rebuild, and the create's own look
  {
    const d = path.join(DIR, 'opened'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers'), SOCK = path.join(d, 'sockets'); for (const x of [META, BUF, SOCK]) fs.mkdirSync(x, { recursive: true });
    const br = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '', activeSessions: new Map(), sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
      readSessionMeta: () => ({}), writeSessionMeta: () => { }, deleteSessionMeta: () => { }, broadcastToSession: () => { }, broadcastActiveSessions: () => { }, refreshWebuiPids: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { } });
    const FACT = { named: '', is: 'build' }, WSF = 'src/ws-create.js', wsSrc = fs.readFileSync(path.join(REPO, WSF), 'utf8'), OLD = '(k && k.meta && k.meta.openedMode) || null', wsRed = wsSrc.split(OLD);
    const live = (id, fact) => ({ backend: 'codex', backendSessionId: id, mode: 'chat', cwd: '/w/proj', host: null, _permissionMode: 'build', _openedMode: fact });
    const keep = (n, id, fact) => quietly(() => br.keepEnded(`cw-${n}-1793700000000`, BRm.keptMetaOfSession(live(id, fact), `sess-${n}-1793700000000`), { kind: 'person', actorId: null, name: null }, null));
    plantTranscript('codex', 'thr-opened'); plantTranscript('codex', 'thr-older'); await keep(8, 'thr-opened', FACT); await keep(9, 'thr-older', undefined);
    const asked = async (mod) => { const one = (id, sessions = []) => mod.openedModeOf({ backend: 'codex', id, activeSessions: new Map(sessions.map((s, i) => [`s-${i}`, s])) }); return JSON.stringify([await one('thr-opened'), await one('thr-older'), await one('thr-nobody'), await one('thr-opened', [live('thr-opened', { named: 'plan', is: null })]), await one('thr-opened', [live('thr-else', { named: 'plan', is: null })])]); };
    const now = await asked(require(path.join(REPO, WSF))), red = wsRed.length === 2 ? await asked(mutantCopies('conv-opened', REPO).load(WSF, wsRed.join('null'), 'record-unread')) : 'NO ANCHOR';
    const facts = ['thr-opened', 'thr-older'].map(async (id) => RL.keptFacts(await br.keptRecordOf(`codex:${id}`), null).openedIn), kf2 = await Promise.all(facts), kfMoved = RL.keptFacts({ sockFile: 'cw-1-1', meta: { permissionMode: 'plan', openedMode: FACT } }, null).openedIn;
    ok(now === JSON.stringify([FACT, null, null, { named: 'plan', is: null }, FACT]) && red === JSON.stringify([null, null, null, { named: 'plan', is: null }, null]), '⑦ what a conversation was opened with: from its live session, else from its ended record as the real writer kept it; an older record and an unknown id say nothing (RED: the record unread, a resume after its end knows no opening)', { now, red });
    // a restart while the question was open: opened with none named, switched, the hub down before it heard either, and only then the start's own record
    const P = require(path.join(REPO, 'src/resume-line.js')), BRF = 'src/server/boot-restore.js', brSrc = fs.readFileSync(path.join(REPO, BRF), 'utf8'), lift = (src) => { const m = /\nfunction sessionFromMeta\(meta, transportFacts\) \{[\s\S]*?\n\}\n/.exec(src); return m ? new Function('os', 'poolPinFromMeta', 'restoreMarks', 'BUILD_VERSION', 'restoredForkSource', `${m[0]}\nreturn sessionFromMeta;`)(os, () => null, () => ({}), '0', () => null) : null; };
    const back = (make, fact) => (make ? make({ backend: 'antigravity', openedMode: fact }, {})._openedMode : 'NO FUNCTION'), after = (make) => { const f = P.openedSaid(back(make, { named: '', is: null }), 'bypassPermissions', true); return P.openedIn(f, 'bypassPermissions'); };
    const CLOSED = "typeof meta.openedMode.is !== 'string' ? { ...meta.openedMode, is: '' } :", brRed = brSrc.split(CLOSED), was = lift(brSrc), kept5 = [FACT, { named: 'plan', is: null }, { named: null, is: null, unsaid: true }, null].map((f) => JSON.stringify(back(was, f)) === JSON.stringify(f)), restRed = brRed.length === 2 ? after(lift(brRed.join('false ? null :'))) : 'NO ANCHOR';
    ok(after(was) === '' && kept5.every(Boolean) && restRed === 'bypassPermissions', '⑦ a restart closes a question still open, and changes no other opening (RED: a mode picked while the hub was down passes for the opening\'s own word)', { now: after(was), kept5, restRed });
    const dumb = P.openedSaid({ named: '', is: 'build', unsaid: true }, '', false), said = P.openedSaid({ named: '', is: 'build', unsaid: true }, 'build', false);
    ok(dumb.unsaid === true && said.unsaid === undefined && said.is === 'build', '⑦ a change that names no mode does not say which one it is in', { dumb, said });
    ok(JSON.stringify([kf2, kfMoved]) === '[["build",""],""]', '⑦ the kept facts say the opening\'s own word only where the record names the opening and the mode is still that one', { kf2, kfMoved });
  }
  // a RESTART's record: the wrapper's sidecar states its queue only with the read's mark (queueReadAt)
  const R = readerWorld();
  R.restarted('codex', 'thr-r1', { mode: 'chat', goal: null, goalStatus: null, queue: [] });
  R.restarted('codex', 'thr-r2', { mode: 'chat', goal: null, goalStatus: null, queue: [], queueReadAt: 1793499999000 });
  const r1 = await R.resume('codex:thr-r1'), r2 = await R.resume('codex:thr-r2');
  ok(!r1.ok && r1.code === 'queue_unknown' && !!r2.ok, '⑦ a restart\'s record: a sidecar whose empty queue was never READ ⇒ queue_unknown; with the wrapper\'s read mark (queueReadAt) ⇒ resumed', { r1, r2 });
}

console.log('— ⑧ THE NEW-HARNESS CHECKLIST ASKS FOR THE ROW');
{
  const HF = await import(path.join(REPO, 'scripts/harness-fences.mjs'));
  const kind = HF.ROW_KINDS.find((k) => k.kind === 'resume-continues');
  const caps = fs.readFileSync(path.join(REPO, 'src/backend-caps.js'), 'utf8');
  const ctx = (text) => ({ read: (rel) => (rel === 'src/backend-caps.js' ? text : null), builtin: ['claude', 'codex'] });
  const stripped = caps.replace("    resumeContinues: 'goal',\n", '');
  ok(!!kind && kind.check({ id: 'codex', label: 'Codex' }, ctx(caps)).length === 0 && kind.check({ id: 'claude', label: 'Claude' }, ctx(caps)).length === 0, '⑧ the row kind «resume-continues»: the declared rows answer nothing to add');
  ok(stripped !== caps && kind.check({ id: 'codex', label: 'Codex' }, ctx(stripped)).length === 1 && /resumeContinues: 'nothing' \| 'goal'/.test(kind.check({ id: 'codex', label: 'Codex' }, ctx(stripped))[0].row), '⑧ RED CONTROL: the codex row without its declaration ⇒ the checklist names the row to add');
}

console.log('— ⑨ IT WENT ON UNDER ANOTHER ID (row B-0b2c): the one the key names is not started beside it');
{
  // the wakes' own question (src/server/delivery-wake.js wentOnOver); `says` = what the list of those changes answers at the nth ask: the verb asks, and the reopen once more right before the create
  const WAKE = require(path.join(REPO, 'src/server/delivery-wake.js')), OPSF = 'src/server/conversation-ops.js', MR = mutantCopies('conv-renamed', REPO), opsBy = (tag, ...cuts) => MR.load(OPSF, cuts.reduce((t, [a, b]) => anchored(t, a, b, tag), fs.readFileSync(path.join(REPO, OPSF), 'utf8')), tag);
  const ITSELF = (l) => l.map((q) => ({ id: q.id, at: q.at })), OTHER = (l) => l.map((q) => ({ id: 'c-2', at: q.at + 1 })), LATE = (l, n) => (n > 1 ? OTHER : ITSELF)(l), MAYBE = (l) => l.map((q) => ({ id: q.id, at: q.at, maybe: [q.id, 'c-2'] }));
  const go = async (says, opsMod = OPS, facts = CHAT, seams = {}, wake = WAKE, listedRow = null) => { let n = 0; const W = world({ facts: { 'claude:c-1': facts }, opsMod, listedRow, rowHost: seams.rowHost, askAway: seams.askAway || null, wentOn: wake.wentOnOver({ namesNow: (l) => says(l, ++n), ...seams }, () => { }) }); W.endedOne('claude:c-1', 'the build worker'); const r = await W.resume('claude:c-1'); return { is: `${r.ok ? 'started' : r.code}, creates: ${W.creates.length}`, why: r.why || '' }; };
  const g = [await go(ITSELF), await go(OTHER), await go(LATE), await go(() => null), await go(MAYBE)];
  ok(JSON.stringify(g.map((x) => x.is)) === JSON.stringify(['started, creates: 1', 'id_changed, creates: 0', 'id_changed, creates: 0', 'names_unread, creates: 0', 'id_not_shown, creates: 0']), '⑨ a person resumed it since and it has another id: the key\'s resume starts nothing and says so by name, also where that comes between the ask and the create, where it cannot be asked just then, and where the list does not show it; one that is called as it was is resumed', g);
  ok(/conversations list names it by the id it has now/.test(g[1].why) && g[2].why === g[1].why && /ask again/.test(g[3].why), '⑨ …and the answer says what to do next', g.map((x) => x.why));
  const FIRST = ['      let no = called();\n', '      let no = null;\n'], LAST = ['else mine = null; }, still: (at) => { const n = goneOn(at);', 'else mine = null; }, still: () => { const n = null;'], r = [await go(OTHER, opsBy('never-asked', FIRST, LAST)), await go(LATE, opsBy('asked-once', LAST))];
  ok(r.every((x) => x.is === 'started, creates: 1'), '⑨ RED twice, never asked, and asked at the verb alone: the earlier id is started beside the one that carries the conversation', r);
  // no end of it on record: it ended long ago, or the record went as another window showed its id. Any change since counts then
  const BARE = { ...CHAT, kept: false }, KEPT = 'facts && facts.kept ? facts : { kept: true, stoppedAt: wrote, hostId: where }', b = [await go(OTHER, OPS, BARE), await go(ITSELF, OPS, BARE)], br = await go(OTHER, opsBy('kept-alone', [KEPT, 'facts || {}']), BARE);
  ok(b.map((x) => x.is).join(' / ') === 'id_changed, creates: 0 / started, creates: 1' && br.is === 'started, creates: 1', '⑨ …no end of it on record: asked all the same, and one that is called as it was is resumed (RED, asked by a kept record alone: started beside the one that goes on)', { b, br });
  // …and it was opened again since, as a conversation of its own: what was written last in it, by the list's row, is younger than the change. Older than that, or a list that names no time or does not answer: it is the one that went on
  const T2 = 5000, SINCE = (l) => l.map((q) => (q.at > T2 ? { id: q.id, at: q.at } : { id: 'c-2', at: T2 })), wroteAt = (startedAt, answered = true) => async () => ({ answered, row: startedAt === null ? null : { cwd: '/w/proj', startedAt } }), own = (listedRow, opsMod = OPS, says = SINCE) => go(says, opsMod, BARE, {}, WAKE, listedRow);
  const o9 = [await own(wroteAt(T2 + 1)), await own(wroteAt(T2 - 1)), await own(wroteAt(undefined)), await own(wroteAt(null, false)), await own(async () => { throw new Error('the list broke off'); }), await own(wroteAt(T2 + 1), OPS, (l, n) => (n > 2 ? OTHER(l) : SINCE(l)))], oR = [await own(wroteAt(T2 + 1), opsBy('its-last-word-unread', ['if (wrote || where) no = called(); }', '}'])), await own(wroteAt(T2 - 1), opsBy('any-last-word', ['{ kept: true, stoppedAt: wrote,', '{ kept: true, stoppedAt: wrote && 9e15,']))];
  ok(o9.map((x) => x.is).join(' / ') === ['started, creates: 1', ...Array(5).fill('id_changed, creates: 0')].join(' / '), '⑨ …it had gone on, and that id was opened again as a conversation of its own, which left no record of its end: what was written last in it is younger than the change, and it is resumed; one written to before it went on alone, or no time to tell by: refused; and so where it goes on once more before the create', o9);
  ok(oR[0].is === 'id_changed, creates: 0' && oR[1].is === 'started, creates: 1', '⑨ RED (that time not asked): refused for good, and the list names it by that very id; RED (any time will do): the earlier id is started beside the one that goes on', oR);
  // …OR IT MAY RUN STILL, on a paired machine that has not answered, or that said so: the wiring's own seams, `at` = the machine its record names, `seen` = this hub saw it end since, `says` = what that machine answers once it is asked
  const WAKEF = 'src/server/delivery-wake.js', wired = /\n  runsAway: (\(cid, hostId\) => \{ .+? \}),   \/\/ row B-0b2c/.exec(fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8')), asksIt = /\n  askAway: (async \(cid, o\) => \{ .+? \}),   \/\/ row B-7c5e/.exec(fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8')), THERE = { ...CHAT, hostId: 'm-1' };
  const away = (at, seen = false, says = null, why = 'silent') => { if (!wired || !asksIt) throw new Error('NOT FORMED: the wiring\'s seams'); const asked = [], roads = () => ({ mayRunAt: (cid, on) => (cid === 'c-1' && at && at !== (on || '') ? { host: at, why } : null), askAwaited: async (cid, o) => { asked.push(`${cid} for ${(o && o.hostId) || 'here'}`); if (says === 'ended') at = null; if (says === 'throws') throw new Error('the line broke off'); if (says === 'never') await new Promise(() => { }); } }), runsAway = new Function('require', 'endSeen', `return ${wired[1]};`)(roads, () => seen); return { asked, runsAway, askAway: new Function('require', 'deliveryWakeSeams', `return ${asksIt[1]};`)(roads, { runsAway }) }; };
  const a = [await go(ITSELF, OPS, CHAT, away('m-1')), await go(ITSELF, OPS, THERE, away('m-1')), await go(ITSELF, OPS, CHAT, away('m-1', true)), await go(ITSELF, OPS, CHAT, away(null))], ar = await go(ITSELF, OPS, CHAT, away('m-1'), MR.load(WAKEF, anchored(fs.readFileSync(path.join(REPO, WAKEF), 'utf8'), "typeof seams.runsAway === 'function' &&", 'null &&', 'never-asked-away'), 'never-asked-away'));
  ok(a.map((x) => x.is).join(' / ') === 'still_runs_there, creates: 0 / started, creates: 1 / started, creates: 1 / started, creates: 1' && ar.is === 'started, creates: 1' && /it may still run on a paired machine: nothing has said yet that it ended there/.test(a[0].why) && /the user, who can resume it from its card in the sidebar/.test(a[0].why) && !/has not answered/.test(a[0].why), '⑨ it may still run on a machine that has not answered, or that said so: nothing is started here beside it, and the answer is true of both and says who can; a start on that very machine asks it itself; one this hub saw end is resumed (RED, not asked: a second program on it)', { a, ar });
  // row B-7c5e: …a machine that was removed from VibeSpace can say nothing more, and a window of this hub whose socket cannot be looked at is on no paired machine: each in words of its own
  const HERE1 = { runsAway: () => ({ host: '', why: null }), askAway: async () => { } }, wo = [await go(ITSELF, OPS, CHAT, away('m-1', false, null, 'gone')), await go(ITSELF, OPS, CHAT, HERE1)], woR = await go(ITSELF, opsBy('one-way-on-for-all', ['AWAYS[no.away] || AWAY', 'AWAY']), CHAT, HERE1);
  ok(wo.every((x) => x.is === 'still_runs_there, creates: 0') && /on a machine that was removed from VibeSpace; tell the user, .* can be asked no more/.test(wo[0].why) && /it may still run here: .*; tell the user, who can stop that window/.test(wo[1].why) && !/paired machine/.test(wo.map((x) => x.why).join()) && /only once that machine says/.test(woR.why), '⑨ …held as well where that machine was removed from VibeSpace, or where a window of this hub cannot be looked at, and the answer says which, and the way on (RED, one way on for all: told to wait for the word of a machine that is none)', { wo, woR });
  // row B-7c5e: …and with no end of it on record nothing says which machine the start would be on, till the list's row does: held for a run on any machine, and where that row names the very machine it goes there, which asks it itself
  const rowOn = (row, answered = true) => async () => ({ answered, row: row && { cwd: '/w/proj', ...row } }), bare = (listedRow, opsMod = OPS, seams = away('m-1')) => go(ITSELF, opsMod, BARE, seams, WAKE, listedRow), HELD = 'still_runs_there, creates: 0', UNTOLD = 'store_unread, creates: 0', RUN = 'started, creates: 1';
  const n = [await bare(rowOn({ hostId: null })), await bare(rowOn({ hostId: 'm-2' })), await bare(rowOn(null, false)), await bare(async () => { throw new Error('the list broke off'); }), await bare(rowOn({ hostId: 'm-1' })), await bare(rowOn({ host: 'm-1', startedAt: T2 })), await bare(rowOn({ hostId: null }), OPS, away('m-1', true)), await bare(rowOn({ hostId: null }), OPS, away(null))];
  const nr = [await bare(rowOn({ hostId: null }), opsBy('no-machine-told', ['stoppedAt: wrote, hostId: where }', 'stoppedAt: wrote }'], LAST)), await bare(rowOn({ hostId: 'm-1' }), opsBy('its-machine-unread', ['where = r.hostId || r.host || null; }', 'where = null; }'])), await bare(rowOn(null, false), opsBy('the-list-taken-as-read', ['if (no && no.away === true && unlisted)', 'if (false)']))];
  ok(n.map((x) => x.is).join(' / ') === [HELD, HELD, UNTOLD, UNTOLD, RUN, RUN, RUN, RUN].join(' / ') && nr[0].is === RUN && nr[1].is === HELD && nr[2].is === HELD && [n[2], n[3]].every((x) => /could not be read — ask again once it is read/.test(x.why)), '⑨ …the same where no end of it is on record (a key that opened it itself): the list\'s row says where it would start; on another machine than the one it may run on nothing starts; where the list does not answer nothing does either, and the answer says that it is the list, to be asked again; on that very machine, or once this hub saw it end, it does (RED, no machine told: a second program beside it; RED, the row\'s machine unread: refused on its own machine too; RED, that list taken as read: told «it may still run there», whichever machine the start would be on)', { n, nr });
  // …and the record may name another machine than the start will be on (a home that several share: the reopen goes by the conversation's own row). The last word before the create is asked for the machine of the create; what may run it is asked meanwhile, for the next time
  const elsewhere = async (opsMod = OPS, ir = IR) => { const s = away('m-1'), W = world({ facts: { 'claude:c-1': THERE }, opsMod, ir, rowHost: null, askAway: s.askAway, wentOn: WAKE.wentOnOver({ namesNow: ITSELF, runsAway: s.runsAway }, () => { }) }); W.endedOne('claude:c-1', 'the build worker'); const r = await W.resume('claude:c-1'); return `${r.ok ? 'started' : r.code}, creates: ${W.creates.length}; asked: ${s.asked.join(' + ') || 'nobody'}`; };
  const IRF = 'src/server/inbox-reopen.js', untoldIR = MR.load(IRF, anchored(fs.readFileSync(path.join(REPO, IRF), 'utf8'), 'still({ hostId: spec.data.hostId || null })', 'still()', 'the start-s machine is not said'), 'the-start-s-machine-untold');
  const el = await elsewhere(), elR = [await elsewhere(OPS, untoldIR), await elsewhere(opsBy('its-machine-unheard', ['still: (at) => { const n = goneOn(at);', 'still: (at) => { const n = goneOn();']))];
  ok(el === `${HELD}; asked: c-1 for here` && elR.every((x) => x === `${RUN}; asked: nobody`), '⑨ …where its record names the machine that may run it, and the start would be on another one, by the conversation\'s own row: held at the last word before the create, and that machine is asked (RED twice, that word not told where the start is, or not hearing it: a second program beside the run)', { el, elR });
  // …the starts that have such a last word say so by having it; the one that has none is a person's reply in For you, and its create asks in its place (src/ws-create.js)
  const marks = async (ir, still) => { let got = 'no create'; const road = ir.create({ activeSessions: new Map(), discover: async () => ({ cwd: '/w/proj', name: 'n' }), log() { }, keptOf: async () => null, getOpenConversation: () => async (_spec, _by, o) => { got = o.ws._forReply === true; } }); const l = console.log, w = console.warn; console.log = console.warn = () => { }; try { await road.reopen({ sessionKey: 'claude:c-1', cwd: '/w/proj' }, still ? { by: 'k', still: () => null } : {}); } finally { console.log = l; console.warn = w; } return got; };
  const ma = [await marks(IR, false), await marks(IR, true)], maR = await marks(MR.load(IRF, anchored(fs.readFileSync(path.join(REPO, IRF), 'utf8'), ", typeof still !== 'function', ", ', false, ', 'nobody says whose start it is'), 'whose-start-it-is-untold'), false);
  ok(ma.join() === 'true,false' && maR === false, '⑨ …a reply in For you starts with nobody\'s last word before it, and says so to the create, a key\'s resume and a wake do not (RED, not said: the create takes it for a start of the hub itself)', { ma, maR });
  // …AND THAT MACHINE IS ASKED THEN, for the machine the start would be on, by the kept record or by the list's row: one that says it has ended there holds nobody back; a silence, or a line that breaks off, holds as before; a start on that very machine asks nothing here
  const asks = async (says, facts, listedRow = null, opsMod = OPS) => { const s = away('m-1', false, says); return `${(await go(ITSELF, opsMod, facts, s, WAKE, listedRow)).is}; asked: ${s.asked.join(' + ') || 'nobody'}`; }, HERE = 'c-1 for here';
  const q = [await asks('ended', CHAT), await asks(null, CHAT), await asks('throws', CHAT), await asks('ended', THERE), await asks('ended', BARE, rowOn({ hostId: 'm-2' })), await asks('ended', BARE, rowOn({ hostId: 'm-1' }))], qr = await asks('ended', CHAT, null, opsBy('its-machine-is-not-asked', ["if (no && no.away && typeof askAway === 'function')", 'if (false)']));
  ok(q.join(' / ') === [`${RUN}; asked: ${HERE}`, `${HELD}; asked: ${HERE}`, `${HELD}; asked: ${HERE}`, `${RUN}; asked: nobody`, `${RUN}; asked: c-1 for m-2`, `${RUN}; asked: nobody`].join(' / ') && qr === `${HELD}; asked: nobody`, '⑨ …that machine is asked once a key wants the conversation: it has ended there, and it is resumed; no answer, or a line that breaks off: held as before; a start on that very machine asks nobody here (RED, not asked: refused for a run that is over)', { q, qr });
  // …AND ONE THAT WAITED IN THE LINE (row B-5418): its turn comes later, and by then it may run on such a machine. That one is asked at its turn too, and waited for: what it says then decides, as at the first asking
  const waited = async (says, opsMod = OPS) => { const s = away('m-1', false, says); let since = false; const W = world({ facts: { 'claude:q-0': CHAT, 'claude:q-1': CHAT, 'claude:c-1': CHAT }, hold: true, opsMod, askAway: s.askAway, wentOn: WAKE.wentOnOver({ namesNow: ITSELF, runsAway: (...x) => (since ? s.runsAway(...x) : null) }, () => { }) });
    for (const k of ['claude:q-0', 'claude:q-1', 'claude:c-1']) W.endedOne(k);
    const first = [W.resume('claude:q-0'), W.resume('claude:q-1')], r = await W.resume('claude:c-1'); await tick(2); since = true; W.gates.shift()(); await tick(8);
    const is = `${r.queued === true ? 'queued' : 'not queued'}, then ${W.creates.some((c) => c.data.resumeId === 'c-1') ? 'started' : 'held'}; asked: ${s.asked.join(' + ') || 'nobody'}`; await W.release(); await Promise.all(first); return is; };
  const wa = [await waited('ended'), await waited(null)], waR = await waited('ended', opsBy('its-machine-unasked-at-its-turn', ['const went = await goneNow(),', 'const went = goneOn(),']));
  ok(wa.join(' / ') === `queued, then started; asked: ${HERE} / queued, then held; asked: ${HERE}` && waR === 'queued, then held; asked: nobody', '⑨ …one that waited in the line has that machine asked at its turn: it has ended there, and it starts; no answer, and nothing is started (RED, not asked at its turn: refused for a run that is over)', { wa, waR });
  // …AND A KEY THAT REACHES IT BY A TASK GROUP: while it may run still nothing says which groups it is in (the hub's own mark, `running`), so its machine is asked before the reach is judged, and what it says then is judged
  const byGroup = async (says, opsMod = OPS, verb = 'resume') => { const s = away('m-1', false, says), IN = { conversationId: 'c-1', sessionKey: 'claude:c-1', name: 'the build worker', groups: ['g-1'], inherited: [] }; let W = null; const judged = [], put = [];
    const askAway = async (cid, o) => { await s.askAway(cid, o); if (!s.runsAway(cid, null)) W.ended.set('claude:c-1', IN); };
    W = world({ facts: { 'claude:c-1': CHAT }, opsMod, askAway, archive: (k) => { put.push(k); return { ok: true }; }, wentOn: WAKE.wentOnOver({ namesNow: ITSELF, runsAway: s.runsAway }, () => { }), reachBy: (q) => { judged.push(q.groupsUnreadable ? 'unknown' : (q.groups || []).join('+') || 'none'); return q.groupsUnreadable ? { ok: false, code: 'groups_unreadable', why: 'its Task Groups are not known' } : (q.groups || []).includes('g-1') ? { ok: true } : { ok: false, code: 'not_granted', why: 'not reached' }; } });
    W.ended.set('claude:c-1', { ...IN, groups: [], inherited: null, groupsUnreadable: true, folderUnknown: 'running' }); const r = await W.verbs[`conversations.${verb}`]({ target: 'claude:c-1' }, W.ctx()); return `${r.ok ? (verb === 'archive' ? 'archived' : 'started') : r.code}, ${verb === 'archive' ? `put: ${put.join() || 'nothing'}` : `creates: ${W.creates.length}`}; asked: ${s.asked.join(' + ') || 'nobody'}; judged: ${judged.join(', ')}`; };
  const bg = [await byGroup('ended'), await byGroup(null), await byGroup('throws')], bgr = await byGroup('ended', opsBy('its-groups-first', ["d.folderUnknown === 'running' && typeof askAway === 'function'", 'false']));
  ok(bg[0] === `${RUN}; asked: ${HERE}; judged: unknown, g-1` && [bg[1], bg[2]].every((x) => x === `groups_unreadable, creates: 0; asked: ${HERE}; judged: unknown, unknown`) && bgr === 'groups_unreadable, creates: 0; asked: nobody; judged: unknown', '⑨ a key that reaches it by a Task Group: the machine it may run on is asked before the reach is judged; it has ended there, its groups are known, and it is resumed; no answer, or a line that breaks off: refused as before (RED, not asked: refused for a run that is over, for good)', { bg, bgr });
  // …and a key's ARCHIVE of it, by the same road: refused with «try again», which nothing would ever have made true
  const ba = [await byGroup('ended', OPS, 'archive'), await byGroup(null, OPS, 'archive'), await byGroup('throws', OPS, 'archive')], bar = await byGroup('ended', opsBy('its-archive-asks-nobody', ["if (d && d.conversationId && d.folderUnknown === 'running') d = (await heardFirst(args.target, d, reach, seen)).d; hit =", 'hit =']), 'archive');
  ok(ba[0] === `archived, put: claude:c-1; asked: ${HERE}; judged: unknown, g-1, g-1` && [ba[1], ba[2]].every((x) => x === `groups_unreadable, put: nothing; asked: ${HERE}; judged: unknown, unknown, unknown`) && bar === 'groups_unreadable, put: nothing; asked: nobody; judged: unknown', '⑨ …a key\'s archive of it asks that machine too, before the reach is judged: it has ended there, and it is archived; no answer, or a line that breaks off: refused, and nothing is archived (RED, not asked: refused for good for a run that is over)', { ba, bar });
  // …EACH WAIT FOR THAT MACHINE HAS ITS END, a key's (its resume, its archive) and a person's: an ask that nobody ever answers holds the start or the verb no longer than that, and what was known before it stands
  const NEVER = away('m-1', false, 'never'), KEY_SHORT = ['AWAY_WAIT_MS = 35 * 1000', 'AWAY_WAIT_MS = 5'], short = opsBy('a-short-wait', KEY_SHORT, ['ms = 8000, ask = true', 'ms = 5, ask = true']), unbound = opsBy('no-bound', ['soon(Promise.resolve().then(() => askAway(cid, { hostId })).catch(() => null), AWAY_WAIT_MS)', 'Promise.resolve().then(() => askAway(cid, { hostId })).catch(() => null)'], ['soon(Promise.resolve().then(() => D().askAway(cid, { hostId, by, press })).catch(() => null), ms)', 'Promise.resolve().then(() => D().askAway(cid, { hostId, by, press })).catch(() => null)']);
  const person = async (mod) => JSON.stringify(await mod.forDeps({ runsAway: NEVER.runsAway, askAway: NEVER.askAway }).runsElsewhere('c-1', { press: true })), three = (mod) => [async () => (await go(ITSELF, mod, CHAT, NEVER)).is, () => byGroup('never', mod, 'archive'), () => person(mod)], ends = (p) => Promise.race([p, new Promise((r) => setTimeout(() => r('no end of it'), 60))]);   // (raced for the red copy alone: the other one is awaited to its end)
  const nv = [], nvR = []; for (const f of three(short)) nv.push(await f()); for (const f of three(unbound)) nvR.push(await ends(f()));
  ok(nv.join(' / ') === `${HELD} / groups_unreadable, put: nothing; asked: ${HERE}; judged: unknown, unknown, unknown / ${JSON.stringify({ host: 'm-1', why: 'silent' })}` && nvR.every((x) => x === 'no end of it'), '⑨ …that machine never answers: a key\'s resume and its archive are refused at the end of their wait, and a person\'s start is told at the end of theirs that it may run there (RED three times, no end to the wait: nobody is answered)', { nv, nvR });
  for (const c of copiesCensus(MR.files, MR.dir, REPO, { minCopies: 4, label: '⑨ ' })) ok(!!c.pass, c.name, c.detail);
}

console.log('— ⑥ THE WIRING');
{
  const wiring = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const srv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(/const startResume = RL\.startThrough\(\{ get reopen\(\) \{ return typeof resumeRoad\.reopen === 'function' \? reopenRoads : null; \} \}\);/.test(wiring) && /const reopenRoads = \(item, o\) => \(item && item\.hostId && !remoteSettled \? /.test(wiring) && /RL\.createResumeLine\(\{ start: \(e\) => \(e\.payload && typeof e\.payload\.run === 'function' \? e\.payload\.run\(e\) : startResume\(e\)\), ready: new Promise\(\(r\) => \{ adoptedNow = r; \}\)/.test(wiring), 'the hub\'s line: started through the road (a delivery\'s owed wake by its own start — the manager design\'s piece 7), gated on the boot\'s adoption — its reopen through the two roads\' one gate (a REMOTE resume waits for the re-adoption of the machines\' left-running conversations: test-hosts-held-census §10 drives it)');
  ok(/const resumeRowOf = \(backend\) => RL_PURE\.harnessRowOf\(require\('\.\.\/backend-caps\.js'\)\.capsOf\(backend\)\);/.test(wiring) && /^    resumeRowOf,$/m.test(wiring) && /resumeLine, resumeFactsOf, askAway: \(cid, o\) => deliveryWakeSeams\.askAway\(cid, o\), wentOn: endedGoesOn,/.test(wiring) && /const resumeFactsOf = RL\.factsReaderOver\(\{ buffersDir: BUFFERS_DIR, road: resumeRoad, readJson: readDataJson \}\);/.test(wiring), 'the verb reads the declared rows, the kept-record facts (the module\'s own reader) and the one line');
  const opsSrc = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf8'), brSrc = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const orch = fs.readFileSync(path.join(REPO, 'src/server/resume-line.js'), 'utf8');
  const resumeBody = opsSrc.slice(opsSrc.indexOf("'conversations.resume': async"), opsSrc.indexOf("'groups.invite': async"));
  const p4Wiring = wiring.slice(wiring.indexOf("// THE MANAGER DESIGN'S PIECE 4 — the hub's ONE LINE"), wiring.indexOf("const automation = require('./automation-engine.js').create("));
  ok(!/keepEnded|consumeKept|endKeeper|writeFile|rename\(/.test(orch + resumeBody + p4Wiring) && /async function keepEnded\(/.test(brSrc) && /async function keptRecordOf\(key\)/.test(brSrc),
    'ONE WRITER (主开发 14:51Z): piece 4\'s own code writes no end record and consumes none — boot-restore carries piece 3\'s writer (keepEnded) and piece 4\'s READER (keptRecordOf)');
  // MUST 5: the line opens when the keepers' 8 s re-adoption has SETTLED — resolved or thrown alike — never right after the restore
  // the B-f276 stores chain meets it (lane bl-jobs, the move onto the .413 tip): a HELD hosts.json — the re-adoption waits for the list's
  // read, and the line opens at once (nothing waits on a list that may stay held; a remote resume meets the same hold, refused by name)
  const iReadopt = srv.indexOf("setTimeout(() => { const go = () => Promise.resolve().then(() => readoptOrphanKeeperSessions()).catch((e) => console.warn('[readopt] failed:', e.message)).finally(() => { _arRestoreSettled = true; if (resumeRoad) resumeRoad.adoptedRemote(); }); const keep = () => hosts.whenRead(go, 'the re-adoption of remote sessions left running', 'boot:readopt', { onLetGo: () => { console.warn('[readopt] the re-adoption keeps its place in the waits for hosts.json (it runs at the read; remote resumes are refused until it settles)'); keep(); } }); const held = !!(hosts.held && hosts.held() && hosts.whenRead); (held ? (keep(), Promise.resolve()) : go()).finally(() => { if (resumeRoad) resumeRoad.adopted(); }); }, 8000);");
  ok(iReadopt > 0 && (srv.match(/resumeRoad\.adopted\(\)/g) || []).length === 1, 'server.js: the line opens once the keepers\' sessions are adopted too — in the re-adoption\'s finally (a throw opens it as well), nowhere else (must 5); a held machines list opens the LOCAL road at once — a REMOTE resume waits for the re-adoption to settle on every road (the wiring\'s one gate: adoptedRemote(), reached once, in the re-adoption\'s own finally; test-hosts-held-census §10 drives it)');
  ok(/^const inboxReopen = require\('\.\/src\/server\/inbox-reopen\.js'\)\.create\([^\n]*\}\); if \(resumeRoad\) Object\.assign\(resumeRoad, \{ reopen: \(item, o\) => inboxReopen\.reopen\(item, o\), kept: keptRecordOf \}\);/m.test(srv) && (srv.match(/Object\.assign\(resumeRoad,/g) || []).length === 1 && /probeSockets, probeFacts, stoppedSessions, keepEnded, endFactsBefore, keptRecordOf, consumeKeptOf, \/\/ stoppedSessions/.test(srv),
    'server.js: the road is inbox-reopen\'s reopen, bound once right where inbox-reopen is made; the kept record\'s reader is boot-restore\'s OWN instance (its map lives inside create)');
  ok(/rowDesktopOf: \(key\) => \{ let lay = null; try \{ lay = persistenceRouter && typeof persistenceRouter\.readLayouts === 'function' \? persistenceRouter\.readLayouts\(\) : null; \} catch \(e\) \{ if \(!\(e && e\.code === 'store_unread'\)\) throw e; \}[^\n]*? const d = RL_PURE\.rowDesktopOf\(lay, key\); return d \? \{ id: d\.id, name: d\.name == null \? null : require\('\.\.\/peer-text\.js'\)\.toAgentText\(d\.name, \{ kind: 'line', max: 200 \}\) \} : null; \}/.test(wiring)
    && /router\.readLayouts = \(\) => readLayouts\(\);/.test(fs.readFileSync(path.join(REPO, 'src/routes/persistence.js'), 'utf8')), 'the answer\'s desktop reads the hub\'s layouts (the persistence router\'s reader, read only; the desktops held ⇒ no desktop named — B-225b)');
  const K = require(path.join(REPO, 'src/automation-keys.js'));
  const row = (K.SCOPES || []).find((x) => x && (x.verb === 'conversations.resume' || x.id === 'conversations.resume')) || (K.SCOPES && K.SCOPES['conversations.resume']);
  ok(!!row && row.billed === false, 'the scope row: conversations.resume, not billed', row);
  const ops = fs.readFileSync(path.join(REPO, 'src/server/conversation-ops.js'), 'utf8');
  const body = ops.slice(ops.indexOf("'conversations.resume': async"), ops.indexOf("'groups.invite': async"));
  const ir = fs.readFileSync(path.join(REPO, 'src/server/inbox-reopen.js'), 'utf8');
  const CODES = ['not_ended', 'archived', 'needs_a_page', 'goal_active', 'timer_marked', 'goal_unknown', 'line_full', 'resume_failed', 'permission_not_allowed', 'still_runs_there', 'id_changed', 'id_not_shown', 'names_unread'];
  const route = fs.readFileSync(path.join(REPO, 'src/routes/automation.js'), 'utf8');
  ok(CODES.every((c) => Number.isInteger(K.CODES[c]) && new RegExp(`\\b${c}: '`).test(route)) && K.CODES.line_full === 429 && K.CODES.resume_failed === 503 && K.CODES.goal_active === 409 && K.CODES.id_changed === 409 && K.CODES.names_unread === 503,
    'every refusal of the verb has its status at the door (409 · line_full 429 · resume_failed 503) and its words', CODES.map((c) => [c, K.CODES[c]]));
  const CLI = require(path.join(REPO, 'data/bin/vibespace-api'));
  const t1 = CLI.typed(['conversations', 'resume', 'claude:c-1']), t2 = CLI.typed(['conversations', 'resume']);
  ok(t1.verb === 'conversations.resume' && t1.args.target === 'claude:c-1' && /takes <target>/.test(t2.error || '') && /vibespace-api conversations resume <target> .*nothing is sent, nothing billed/.test(CLI.USAGE)
    && ['not_ended', 'archived', 'needs_a_page', 'goal_active', 'timer_marked', 'goal_unknown', 'line_full', 'permission_not_allowed', 'still_runs_there', 'id_changed', 'id_not_shown', 'names_unread'].every((c) => CLI.USAGE.includes(c)), 'the CLI: `vibespace-api conversations resume <target>`, its usage naming every refusal', { t1, t2 });
  ok(body.length > 200 && !/spendGuard|authorize\(|noteSpend/.test(body) && /await open\(spec\.data, \{ kind: 'human'/.test(ir), 'no spend in the verb\'s road: the handler asks no guard, the reopen opens as a person\'s create (no spend reason added)');
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
