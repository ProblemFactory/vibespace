#!/usr/bin/env node
// Background-task lifecycle from HISTORY (2.368.30, owner on c1206711: "很多
// subagent任务你没识别出来" + "多个workflow像tasks那样收起来"). Ground truth
// from the 602MB field transcript: the task_started/task_progress/
// task_notification SYSTEM subtypes are live-stream-only — the file carries
// ZERO — while the launch ACKs and the <task-notification> USER records are
// all persisted. So the lifecycle must derive from those two, or every resume
// loses every background card. Fixture shapes are copied from the real
// transcript (fixtures-from-real-data law).
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { markTimedOut } from './lib/timed-out.mjs';   // a wait that runs out says so: THE ONE MARK (test-ci-gate §2p)
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { parseBackgroundLaunch } = require(path.join(REPO, 'src/message-manager.js'));
const { createMessageManager } = require(path.join(REPO, 'src/normalizers.js'));

// ── the PURE parser, on real ack shapes ──
const AGENT_ACK = 'Async agent launched successfully. (This tool result is internal metadata — never quote or paste any part of it, including the agentId below, into a user-facing reply.)\nagentId: afebc69a80454c5a0 (internal)';
const p1 = parseBackgroundLaunch('Agent', { description: 'Recon prepaid-mode touchpoints' }, AGENT_ACK);
ok('Agent launch ack → {type agent, id, description} (real transcript shape)', gateOf(p1) && p1.type === 'agent' && p1.id === 'afebc69a80454c5a0' && verdictOf(/Recon/.test(p1.description)), JSON.stringify(p1));
const p2 = parseBackgroundLaunch('Workflow', {}, 'Workflow "review-changes" started in the background.\nRun ID: wf_abc123-def\nUse /workflows to watch.');
ok('Workflow launch ack → {type workflow, id=runId, name}', gateOf(p2) && p2.type === 'workflow' && p2.id === 'wf_abc123-def' && p2.description === 'review-changes', JSON.stringify(p2));
// 2.369.136 (owner: "这个workflow没有展示正确的名称"): a scriptPath launch has no
// input.name and its ack carries the run's description on a "Summary:" line
// (verbatim ack shape from a real launch on 2026-09-21) — that line is the name.
const SCRIPTPATH_ACK = 'Workflow launched in background. Task ID: w6v2xvee7\nSummary: inc-mubu23bd-5vxi: the CLI rate_limit_event type seven_day_overage_included is the PER-MODEL weekly bucket (Fable), not the plan 7d — the capture wrote 86% into the plan lane.\nTranscript dir: /home/u/.claude/projects/x/subagents/workflows/wf_f1347581-5e6\nScript file: /tmp/vs-work/weekly-lanes-wf.js\n(Edit this file with Write/Edit and re-invoke Workflow with {scriptPath: "/tmp/vs-work/weekly-lanes-wf.js"} to iterate without resending the script.)\nRun ID: wf_f1347581-5e6\nTo resume after editing the script: Workflow({scriptPath: "/tmp/vs-work/weekly-lanes-wf.js", resumeFromRunId: "wf_f1347581-5e6"})';
const p2b = parseBackgroundLaunch('Workflow', { scriptPath: '/tmp/vs-work/weekly-lanes-wf.js' }, SCRIPTPATH_ACK);
ok('a scriptPath launch ack → the Summary line names the run: the chip gets the SHORT id-like head, the whole line rides `summary` (never the bare "workflow" placeholder)', gateOf(p2b) && p2b.id === 'wf_f1347581-5e6' && p2b.description === 'inc-mubu23bd-5vxi' && gateOf(p2b.summary.startsWith('inc-mubu23bd-5vxi: the CLI rate_limit_event type')) && p2b.description !== 'workflow', JSON.stringify(p2b));
const { shortWorkflowName } = require('../src/workflow-name.js');
ok('shortWorkflowName: a short name stays whole; a prose description is cut at its first clause or a word boundary ≤ 60 chars; an id-like head wins', shortWorkflowName('fix-weekly-lanes') === 'fix-weekly-lanes' && shortWorkflowName('B-22ba: P8-2 of docs/design-desktop-apps.zh.md — the xpra seamless rung end-to-end (per-window)') === 'B-22ba' && shortWorkflowName('the desktop paste button gets a way out, a workflow chip shows the run name, and the sidebar hides its search') .length <= 61, JSON.stringify([shortWorkflowName('B-22ba: P8-2 of docs — x'), shortWorkflowName('the desktop paste button gets a way out, a workflow chip shows the run name, and the sidebar hides its search')]));
const p2c = parseBackgroundLaunch('Workflow', { script: "export const meta = {\n  name: 'fix-weekly-lanes',\n  description: 'x',\n}\nphase('Build')" }, 'Workflow launched in background. Task ID: t1\nRun ID: wf_inline-1');
ok('an inline script with no Summary line → meta.name', gateOf(p2c) && p2c.description === 'fix-weekly-lanes', JSON.stringify(p2c));
const p2d = parseBackgroundLaunch('Workflow', { scriptPath: '/tmp/vs-work/xpra-p82-wf.js' }, 'Workflow launched in background. Task ID: t2\nRun ID: wf_path-1');
ok('a scriptPath launch with no Summary line → the script basename (pre-fix control: "workflow")', gateOf(p2d) && p2d.description === 'xpra-p82-wf', JSON.stringify(p2d));
const p3 = parseBackgroundLaunch('Bash', { description: 'Watch entry-point PR CI' }, 'Command running in background with ID: b66o53t0o. Output is being written to: /tmp/x.output');
ok('background Bash ack → {type command, id=taskId}', gateOf(p3) && p3.type === 'command' && p3.id === 'b66o53t0o', JSON.stringify(p3));
ok('a FOREGROUND result synthesizes nothing (negative control)', parseBackgroundLaunch('Bash', {}, 'total 12\ndrwxr-x foo') === null && parseBackgroundLaunch('Agent', {}, 'Here is my report: …') === null);

// ── end-to-end through the normalizer, HISTORY conversion (real record shapes) ──
const TU = 'toolu_019W5ktfvTJx9Kmn91CUgDvs';
const hist = [
  { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: TU, name: 'Agent', input: { description: 'Recon prepaid-mode touchpoints', prompt: 'x' } }] } },
  { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: TU, content: [{ type: 'text', text: AGENT_ACK }] }] /* B-63f1: the real shape — a text-block list */ } },
];
const mm = createMessageManager('claude', 'test-hist');
mm.convertHistory(hist);
const toolMsg = mm.messages.find((m) => m.content?.[0]?.toolCallId === TU);
ok('history conversion synthesizes taskInfo running from the ack (no task_started needed)', toolMsg?.taskInfo?.status === 'running' && toolMsg.taskInfo.type === 'agent' && toolMsg.taskInfo.id === 'afebc69a80454c5a0', JSON.stringify(toolMsg?.taskInfo || null));
// the persisted wakeup record closes it — real shape from the transcript
const NOTIF = `<task-notification>\n<task-id>b66o53t0o</task-id>\n<tool-use-id>${TU}</tool-use-id>\n<output-file>/tmp/x.output</output-file>\n<status>completed</status>\n<summary>Background agent "Recon prepaid-mode touchpoints" completed</summary>\n</task-notification>`;
mm.convertHistory([{ type: 'user', message: { role: 'user', content: NOTIF } }]);
ok('the persisted <task-notification> user record closes it (status + summary captured)', toolMsg.taskInfo.status === 'completed' && verdictOf(/Recon prepaid-mode/.test(toolMsg.taskInfo.summary || '')), JSON.stringify(toolMsg.taskInfo));

// Workflow lifecycle end-to-end
const TUW = 'toolu_wf001';
const mm2 = createMessageManager('claude', 'test-wf');
mm2.convertHistory([
  { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: TUW, name: 'Workflow', input: { script: 'export const meta = {}' } }] } },
  { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: TUW, content: 'Workflow "audit" started.\nRun ID: wf_zz9' }] } },
]);
const wfMsg = mm2.messages.find((m) => m.content?.[0]?.toolCallId === TUW);
ok('a Workflow run gets the same lifecycle (running, id=runId → joins the tasks tracker)', wfMsg?.taskInfo?.status === 'running' && wfMsg.taskInfo.type === 'workflow' && wfMsg.taskInfo.id === 'wf_zz9', JSON.stringify(wfMsg?.taskInfo || null));

// ── wiring pins (2.355.0 lesson) ──
const ss = read('src/session-store.js');
ok('session-store taskState scan uses the SAME parser (no twin)', gateOf(/require\('\.\/message-manager\.js'\)/.test(ss)) && verdictOf(/parseBackgroundLaunch\(lu\.name, lu\.input, txt\)/.test(ss)));
ok('phantom cut: a synthesized running task launched BEFORE the current wrapper start is dropped (an OS task cannot outlive the CLI process)', verdictOf(/tk\.status === 'running' && tk\._launchTs && tk\._launchTs < wStart\) delete tasks\[tuid\]/.test(ss)));
ok('…and closes from persisted <task-notification> records with summary', gateOf(/<task-notification>/.test(ss)) && verdictOf(/tasks\[tu\]\.summary = sm\.slice\(0, 200\)/.test(ss)));
const cr = read('src/lib/chat-renderers.js');
// the chip is ONE helper since 2026-09-21 (taskStatusChipHtml: running ⟳ / soft `finished` / err), called by BOTH cards;
// since 2026-09-26 it also takes the server's stalled verdict for a Workflow run (src/workflow-disk.js)
ok('Agent + Workflow cards show the lifecycle chip (the ONE taskStatusChipHtml helper, two call sites) and prefer the completion summary', gateOf(/const taskStatusChipHtml = \(ti, verdict = null\) =>/.test(cr)) && (cr.match(/taskStatusChipHtml\(/g) || []).length === 2 && (cr.match(/chat-task-status-chip/g) || []).length >= 3 && gateOf(/ti\?\.summary/.test(cr)) && verdictOf(/tiW\?\.summary/.test(cr)));
const sb = read('src/lib/chat-status-bar.js');
// lane mask-value-shape (the strip's step two): tasks AND running workflows are ONE «后台» door; its panel lists each run
ok('running workflows are rows of the ONE «后台» door (with the tasks), its press opening the panel', gateOf(/chat-status-wf-row/.test(sb)) && gateOf(/item\.dataset\.wfRun = w\.runId;/.test(sb)) && verdictOf(/taskEl && \(this\._activeTasks\?\.size \|\| this\._bgTasks\?\.length \|\| this\._runningWorkflows\(\)\.length\)/.test(sb)) /* lane Q verify: a stalled run stays tracked, never drawn as running */);
ok('a workflow row opens its run directly (as the single-workflow chip did)', verdictOf(/item\.onclick = \(ev\) => \{ ev\.stopPropagation\(\); dropdown\.remove\(\); this\._onOpenWorkflow\?\.\(w\.runId, w\.name\); \};/.test(sb)));


// ── 2.368.31 (owner: "又开始出现大量已经完成的任务显示成在进行了"): a BUSY
// agent's completions never become idle user records — the transcript shape
// is queue-operation(enqueue/remove) + attachment(queued_command), with the
// notification in `content` / `attachment.prompt` (real shapes, line 174031-
// 174035 of the field transcript; 17 phantom-running reproduced pre-fix, 1
// genuinely-running post-fix). One closer over all three transports.
{
  const TU3 = 'toolu_01TuKzJyPtagbRZj2BJCAXSE';
  const NOTIF3 = `<task-notification>\n<task-id>btxb9zfrd</task-id>\n<tool-use-id>${TU3}</tool-use-id>\n<status>completed</status>\n<summary>Background command "Production build in background" completed (exit code 0)</summary>\n</task-notification>`;
  const mkHist = () => ([
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: TU3, name: 'Bash', input: { command: 'npm run build', run_in_background: true, description: 'Production build in background' } }] } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: TU3, content: 'Command running in background with ID: btxb9zfrd. Output is being written to: /tmp/x.output' }] } },
  ]);
  // transport 1: queue-operation enqueue (completion while BUSY, delivery pending)
  const mq = createMessageManager('claude', 't-q');
  mq.convertHistory([...mkHist(), { type: 'queue-operation', operation: 'enqueue', content: NOTIF3 }]);
  const tmq = mq.messages.find((m) => m.content?.[0]?.toolCallId === TU3);
  ok('a queue-operation record CLOSES the task (completion while the agent was busy)', tmq?.taskInfo?.status === 'completed' && verdictOf(/Production build/.test(tmq.taskInfo.summary || '')), JSON.stringify(tmq?.taskInfo));
  // transport 2: queued_command attachment (the delivered copy)
  const ma = createMessageManager('claude', 't-a');
  ma.convertHistory([...mkHist(), { type: 'attachment', attachment: { type: 'queued_command', prompt: NOTIF3 } }]);
  const tma = ma.messages.find((m) => m.content?.[0]?.toolCallId === TU3);
  ok('a queued_command attachment closes it too…', tma?.taskInfo?.status === 'completed');
  const card = ma.messages.find((m) => m.originKind === 'task-notification');
  ok("…and renders a NOTIFICATION card, never a 'You' bubble of XML (provenance law)", !!card && !card.typed);
  // 2.369.147 r3 (owner: the View Workflow window said "valid runId required"): on a rebuild the ACK is in the
  // transcript and task_started is REPLAYED after it — the replay must MERGE (keep the wf_ run id as runId, the
  // summary, the ack's type), never replace the card's taskInfo with the CLI's short id
  const mr = createMessageManager('claude', 't-merge');
  mr.convertHistory([
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_m1', name: 'Workflow', input: { script: 'x' } }] } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_m1', content: 'Workflow launched in background. Task ID: sh0rt1d\nSummary: B-1: the lane\nRun ID: wf_merge-1' }] } },
  ]);
  mr.replay({ type: 'system', subtype: 'task_started', task_id: 'sh0rt1d', tool_use_id: 'toolu_m1', description: 'B-1', task_type: 'local_workflow', is_backgrounded: true, uuid: 'ms1', session_id: 's' });
  const mc = mr.messages.find((m) => m.content?.[0]?.toolCallId === 'toolu_m1');
  ok('a replayed task_started MERGES into the ack-synthesized card: id = the CLI short id, runId = the ack\'s wf_ id, summary and type kept', mc?.taskInfo?.id === 'sh0rt1d' && mc.taskInfo.runId === 'wf_merge-1' && mc.taskInfo.summary === 'B-1: the lane' && mc.taskInfo.type === 'workflow' && mc.taskInfo.status === 'running', JSON.stringify(mc?.taskInfo));
  // supersede: a Workflow resumed under the same run id closes the original card
  const mw = createMessageManager('claude', 't-w');
  mw.convertHistory([
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_w1', name: 'Workflow', input: { script: 'x' } }] } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_w1', content: 'Run ID: wf_768b7abd-f61' }] } },
    { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_w2', name: 'Workflow', input: { resumeFromRunId: 'wf_768b7abd-f61' } }] } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_w2', content: 'Run ID: wf_768b7abd-f61' }] } },
  ]);
  const w1 = mw.messages.find((m) => m.content?.[0]?.toolCallId === 'toolu_w1');
  const w2 = mw.messages.find((m) => m.content?.[0]?.toolCallId === 'toolu_w2');
  ok('a resume under the SAME run id SUPERSEDES the original launch card (the wf_768b7abd residual)', w1?.taskInfo?.status === 'completed' && w2?.taskInfo?.status === 'running', JSON.stringify([w1?.taskInfo?.status, w2?.taskInfo?.status]));
  // wiring pins
  const ss3 = read('src/session-store.js');
  ok('the scan reads all three notification transports', gateOf(/queue-operation' && typeof msg\.content === 'string'/.test(ss3)) && verdictOf(/attachment' && typeof msg\.attachment\?\.prompt === 'string'/.test(ss3)));
  ok('taskState MERGES wrapper live tasks over scanned history — never fallback (one live entry used to hide the whole set)', verdictOf(/tasks: \{ \.\.\.scanned\.tasks, \.\.\.base\.tasks \}/.test(ss3)));
}


// ── A HELPER THAT WAITS FOR ITS OWN HELPERS (row B-939e; Claude Code 2.1.335 declares it, no run has shown it — the records here are made up) ──
// Its `task_notification` says completed and `waiting_on_agents: true`: it has not ended. The wait is over at the task's next start, its next
// notification (the record or the message) or a `task_updated` that says killed; nothing else, no clock; at the latest the conversation's end.
{
  const CALL = 'toolu_w939', ID = 'agw939';
  const launch = [
    { type: 'assistant', message: { id: 'm-w939', role: 'assistant', content: [{ type: 'tool_use', id: CALL, name: 'Agent', input: { description: 'Survey the docs', prompt: 'x', run_in_background: true } }] } },
    { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: CALL, content: [{ type: 'text', text: `Async agent launched successfully.\nagentId: ${ID} (internal)` }] }] } },
  ];
  const start = { type: 'system', subtype: 'task_started', task_id: ID, tool_use_id: CALL, task_type: 'local_agent', description: 'Survey the docs', is_backgrounded: true };
  const set = (...ids) => ({ type: 'system', subtype: 'background_tasks_changed', tasks: ids.map((x) => ({ task_id: x, task_type: 'local_agent', description: x === ID ? 'Survey the docs' : 'an inner helper' })) });
  const upd = (status) => ({ type: 'system', subtype: 'task_updated', task_id: ID, patch: { status } });
  const note = (extra = {}) => ({ type: 'system', subtype: 'task_notification', task_id: ID, tool_use_id: CALL, status: 'completed', summary: 'two helpers of mine are at work', ...extra });
  const mark = note({ waiting_on_agents: true });
  const notice = { type: 'user', message: { role: 'user', content: `<task-notification>\n<task-id>${ID}</task-id>\n<status>completed</status>\n<summary>Agent "Survey the docs" completed</summary>\n</task-notification>` } };
  const play = (create, recs) => {
    const m = create('claude', 't-w939'), ops = []; m.onOp((o) => ops.push(JSON.parse(JSON.stringify(o))));
    for (const r of [...launch, ...recs]) m.processLive(JSON.parse(JSON.stringify(r)));
    const card = m.messages.find((x) => x.toolCallId === CALL);
    return { m, ops, card, ti: card && card.taskInfo };
  };
  const says = (recs) => { const { ti } = play(createMessageManager, recs); return `${ti.status}${ti.waits ? ' waits' : ''}${ti.endedAt ? ' ended' : ''}${ti.closedBy ? ' by ' + ti.closedBy : ''}`; };
  // the program's own order: the set lets it go, its patch says completed, then the marked word
  const before = [start, set(ID, 'inner1'), set('inner1'), upd('completed'), mark];
  const at = play(createMessageManager, before), lastEdit = at.ops.filter((o) => o.op === 'edit' && o.fields && o.fields.taskInfo).at(-1);
  ok('B-939e THE FINDING: a helper whose notification is marked waiting_on_agents has not ended — its card runs and says it waits, no end is noted on it (also none the level set or its own patch had noted a moment before), its summary is not kept as a result, and the page is told', at.ti.status === 'running' && at.ti.waits === true && at.ti.closedBy === undefined && at.ti.endedAt === undefined && at.ti.summary === undefined && !!lastEdit && lastEdit.fields.taskInfo.waits === true, JSON.stringify(at.ti));
  const holds = { 'the set names others alone': [set('inner1')], 'the set goes empty': [set()], 'a patch says completed': [upd('completed')], 'a patch says failed': [upd('failed')], 'a patch says running': [upd('running')] };
  const held = Object.fromEntries(Object.entries(holds).map(([k, r]) => [k, says([...before, ...r])]));
  ok(`B-939e nothing else ends the wait (${Object.keys(holds).join(' · ')})`, verdictOf(Object.values(held).every((x) => x === 'running waits')), JSON.stringify(held));
  const ends = { 'its next start': [[start], /^running$/], 'a start that names the task alone': [[{ ...start, tool_use_id: undefined }], /^running$/], 'its next notification': [[note()], /^completed ended by notification$/], 'one that says failed': [[note({ status: 'failed' })], /^failed ended by notification$/],
    'one that names the task alone': [[note({ tool_use_id: undefined })], /^completed ended by notification$/], 'the message that carries one': [[notice], /^completed ended by notification$/], 'killed': [[upd('killed')], /^killed ended by task_updated$/], 'a start, then its end': [[start, note()], /^completed ended by notification$/], 'it waits again': [[start, mark], /^running waits$/] };
  const ended = Object.fromEntries(Object.entries(ends).map(([k, [r]]) => [k, says([...before, ...r])]));
  ok(`B-939e what the program says ends it does (${Object.keys(ends).join(' · ')})`, verdictOf(Object.entries(ends).every(([k, [, want]]) => want.test(ended[k]))), JSON.stringify(ended));
  const odd = says([start, note({ status: 'failed', waiting_on_agents: true })]), no = says([start, note({ waiting_on_agents: false })]);
  ok('B-939e the mark beside another status, or a mark that is not true, is no wait: the card ends with the word the record states', odd === 'failed ended by notification' && no === 'completed ended by notification', JSON.stringify({ odd, no }));
  const over = play(createMessageManager, before); over.m.endLateAllows();
  ok('B-939e a helper that never comes back ends with its conversation: «finished», its outcome not reported', over.ti.status === 'finished' && !over.ti.waits && over.ti.endedAt > 0, JSON.stringify(over.ti));
  // it goes on under ANOTHER call (a start names the task and that call): this card is over, the other's runs
  const sent = { type: 'assistant', message: { id: 'm-w939b', role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_w939b', name: 'SendMessage', input: { to: ID } }] } };
  const two = play(createMessageManager, [...before, sent, { ...start, tool_use_id: 'toolu_w939b' }]);
  const other = two.m.messages.find((x) => x.toolCallId === 'toolu_w939b');
  ok('B-939e it goes on under another call: the card that waited is over, the other one runs', two.ti.status === 'completed' && !two.ti.waits && !!other && !!other.taskInfo && other.taskInfo.status === 'running', JSON.stringify([two.ti, other && other.taskInfo]));
  // a question of a helper with no card here stands while that helper only waits
  const asked = (mark2) => { const m = createMessageManager('claude', 't-w939-ask'); m.processLive({ type: 'control_request', request_id: 'req-w939', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'toolu_x', agent_id: 'agfar' } }); m.processLive({ type: 'system', subtype: 'task_notification', task_id: 'agfar', tool_use_id: 'toolu_far', status: 'completed', ...(mark2 ? { waiting_on_agents: true } : {}) }); return m.pendingAsks().length; };
  ok('B-939e a question of a helper whose card is not here stays while it waits, and ends with its real end', asked(true) === 1 && asked(false) === 0, JSON.stringify([asked(true), asked(false)]));
  // A RESTART: the kept records (start, the marked word) are played again over the transcript's launch
  const { taskReplayRecords } = require('../src/normalizers.js');
  const again = createMessageManager('claude', 't-w939-again'); again.convertHistory(JSON.parse(JSON.stringify(launch)));
  for (const r of taskReplayRecords({ [CALL]: { started: start, notification: mark, at: 5 } })) again.replay(r.record, { at: r.at });
  const cardAgain = again.messages.find((x) => x.toolCallId === CALL);
  ok('B-939e after a restart the card still says it waits', cardAgain.taskInfo.status === 'running' && cardAgain.taskInfo.waits === true, JSON.stringify(cardAgain.taskInfo));
  // …and THE HUB WAS DOWN while the program went on: the kept records are old, the history the restart reads is newer — by the stamp of the message
  // that tells an end, or because it is a record of the output ring (the stream's own tail). The kept ones were read at 12:00
  const { rebuildHistory } = require('../src/normalizers.js'), stamped = (r, t) => ({ ...r, timestamp: `2026-12-26T${t}:00.000Z` });
  const early = launch.map((r) => stamped(r, '11:00')), NOON = Date.parse('2026-12-26T12:00:00.000Z');
  const word = (m, call = CALL) => { const x = m.messages.find((y) => y.toolCallId === call).taskInfo; return x ? `${x.status}${x.waits ? ' waits' : ''}` : 'none'; };
  const restarted = async (kept, recs, first = early, { waits, then = [], rebuild = rebuildHistory } = {}) => {
    const s = { backend: 'claude', _webuiId: 't-w939-down', _taskRecords: kept ? { [CALL]: { ...kept, at: NOON } } : {}, _convFacts: { bgStarted: [{ id: ID, kind: 'local_agent', seen: [], ...(waits ? { waits } : {}) }] } };
    await rebuild(s, 't-w939-down', JSON.parse(JSON.stringify([...first, ...recs])));
    for (const r of then) s._normalizer.processLive(JSON.parse(JSON.stringify(r)));
    return word(s._normalizer);
  };
  const table = async (kept, rows, first) => { const out = {}; for (const [k, recs] of Object.entries(rows)) out[k] = await restarted(kept, recs, first); return out; };
  const waited = { started: start, notification: mark }, step = { type: 'system', subtype: 'task_progress', task_id: ID, tool_use_id: CALL, last_tool_name: 'Read' }, ran = { started: start, progress: step };
  const elsewhere = { ...notice, message: { role: 'user', content: notice.message.content.replace('</task-id>', '</task-id>\n<tool-use-id>toolu_w939b</tool-use-id>') } };
  const down = await table(waited, { 'the message that tells its end, later': [stamped(notice, '12:05')], 'one that names another call': [stamped(sent, '12:01'), stamped(elsewhere, '12:05')], 'a second end, later': [stamped(notice, '11:30'), stamped(notice, '12:05')], 'killed behind the mark': [start, mark, upd('killed')], 'its end behind the mark': [start, mark, note({ status: 'failed' })], 'a start behind the mark': [start, mark, start] });
  ok('B-939e a wait that ended while the hub was down is over after the restart: ' + JSON.stringify(down), Object.values(down).join(' · ') === 'completed · completed · completed · killed · failed · running', JSON.stringify(down));
  const still = await table(waited, { 'nothing told': [], 'the mark alone': [start, mark], 'an end told BEFORE the mark was read': [stamped(notice, '11:30')], 'it waits again': [start, mark, start, mark], 'the set lets it go, the mark no longer in the ring': [set('inner1')] });
  ok('B-939e …and it still waits where the history ends it nowhere, or before the mark: ' + JSON.stringify(still), Object.values(still).every((x) => x === 'running waits'), JSON.stringify(still));
  const began = await table(ran, { 'the mark came while the hub was down': before, '…and the set again': [...before, set('inner1')] });
  ok('B-939e a wait that BEGAN while the hub was down is told after the restart: the kept start does not take it away', Object.values(began).every((x) => x === 'running waits'), JSON.stringify(began));
  // ROW B-3e92: any helper that ended while the hub was down — its kept start alone does not make it run again
  const gone = await table(ran, { 'the message that tells its end': [stamped(notice, '12:05')], 'its end in the ring': [start, note({ status: 'failed' })], 'stopped': [start, upd('killed')], 'the set lets it go': [start, set(ID), set()] });
  ok('B-3e92 a helper that ended while the hub was down is over after the restart: ' + JSON.stringify(gone), Object.values(gone).join(' · ') === 'completed · failed · killed · finished', JSON.stringify(gone));
  const inFront = { started: { ...start, is_backgrounded: false } }, answered = [early[0], { type: 'user', timestamp: '2026-12-26T12:05:00.000Z', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: CALL, content: 'The docs are in order.' }] } }];
  const front = [await restarted(inFront, [], answered), await restarted(inFront, [], [early[0]])];
  ok('B-3e92 …so is one in the foreground, whose call has its result; with none yet it runs', front.join(' · ') === 'completed · running', front.join(' · '));
  const runs = await table(ran, { 'nothing told': [], 'its start in the ring': [start], 'the set names it': [start, set(ID)], 'an end told BEFORE the kept start was read': [stamped(notice, '11:30')] });
  ok('B-3e92 …and one the history does not end since then runs on: ' + JSON.stringify(runs), Object.values(runs).every((x) => x === 'running'), JSON.stringify(runs));
  // THE WRAPPER'S FACTS (row B-939e): it was never down and holds more tasks than the forty rows kept here. A rebuild asks them where the ring says
  // nothing of the task — a window shown again is rebuilt too, with no restart
  const facts = async (rebuild) => ({
    'no kept row, the ring past the mark': await restarted(null, [], early, { waits: true, then: [set('inner1')], rebuild }), 'the set let it go, the ring past the mark': await restarted(ran, [set('inner1')], early, { waits: true, rebuild }),
    'its whole wait out of hearing, then killed': await restarted(ran, [], early, { waits: 'killed', rebuild }), '…and the set let it go, its end reported there': await restarted(ran, [set('inner1')], early, { waits: 'failed', rebuild }),
    'killed, out of hearing': await restarted(waited, [], early, { waits: 'killed', rebuild }), 'ended, out of hearing': await restarted(waited, [], early, { waits: 'completed', rebuild }), 'it went on, out of hearing': await restarted(waited, [], early, { waits: 'running', rebuild }),
  });
  const heard = await facts();
  ok('B-939e where the ring says nothing of it, the facts its wrapper kept say whether it waits: ' + JSON.stringify(heard), Object.values(heard).join(' · ') === 'running waits · running waits · killed · failed · killed · completed · running', JSON.stringify(heard));
  const MF = mutantCopies('helper-waits-facts', REPO), unasked = await facts(MF.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'mm.settleWaits((session._convFacts || {}).bgStarted)', 'void 0', 'unasked'), 'facts-unasked').rebuildHistory);
  ok('B-939e RED CONTROL (the facts not asked): the helper that waits reads «finished», one that was killed runs, and the ones that ended or went on wait for good', Object.values(unasked).join(' · ') === 'finished · finished · running · finished · running waits · running waits · running waits', JSON.stringify(unasked));
  // …the ring is the newer word where it says one: the facts are written half a second behind it
  const behind = [await restarted(null, [start, mark, note()], early, { waits: true }), await restarted(null, [start, mark], early, { waits: 'running' })];
  ok('B-939e …and where the ring tells the task itself, its word stands over facts written a moment before', behind.join(' · ') === 'completed · running waits', behind.join(' · '));
  const MR = mutantCopies('kept-records', REPO), blindOf = MR.write('src/message-manager.js', anchored(anchored(read('src/message-manager.js'), '  _toldLater(m) { return this._replayAt != null && ', '  _toldLater(m) { return false && ', 'told'), '    if (this._replayAt == null) return false;\n    const ti = m.taskInfo;\n', '    return false; const ti = m.taskInfo;\n', 'over'), 'kept-blind');
  const { MessageManager: Blind } = require(blindOf);
  const played = (kept, recs) => { const m = new Blind('t-w939-blind'); m.convertHistory(JSON.parse(JSON.stringify([...early, ...recs]))); for (const r of taskReplayRecords({ [CALL]: { ...kept, at: NOON } })) m.replay(r.record, { at: r.at }); return word(m); };
  const reds = [played(waited, [stamped(notice, '12:05')]), played(ran, before), played(ran, [stamped(notice, '12:05')])];
  ok('B-3e92 RED CONTROL (the kept records played over whatever the history tells): the finished helper waits again, the one that waits only runs, and the ended one runs', reds.join(' · ') === 'running waits · running · running', reds.join(' · '));
  // THE STATUS BAR's own list at an attach (session-store's scan of the records)
  const SS = require(path.join(REPO, 'src/session-store.js'));
  const scan = (recs, store = SS) => { const sm = Object.assign(Object.create(store.SessionMessages.prototype), { _all: JSON.parse(JSON.stringify([...launch, ...recs])), _session: {}, _wrapperMeta: null, _ensureParsed() {} }); const x = sm._scanTaskState().tasks[CALL]; return x ? x.status + (x.waits ? ' waits' : '') : 'none'; };
  const scans = [scan([start, mark]), scan([start, mark, start]), scan([start, mark, upd('killed')]), scan([start, mark, note()]), scan([start, note()])];
  ok('B-939e the list a page is handed says the same: waits · runs again · killed · completed · completed', scans.join(' · ') === 'running waits · running · killed · completed · completed', scans.join(' · '));
  // …also where the word names the task and another call, or the task alone
  const byTask = { 'a start under another call': [start, mark, { ...start, tool_use_id: 'toolu_w939b' }], 'that call\'s end': [start, mark, { ...start, tool_use_id: 'toolu_w939b' }, note({ tool_use_id: 'toolu_w939b' })], 'an end that names the task alone': [start, mark, note({ tool_use_id: undefined, status: 'failed' })], 'the message that names the task alone': [start, mark, notice], 'a start that names the task alone': [start, mark, { ...start, tool_use_id: undefined }] };
  const overAll = (store) => Object.values(byTask).map((r) => scan(r, store)).join(' · ');
  ok(`B-939e …and where the word names the task by another call or alone (${Object.keys(byTask).join(' · ')})`, overAll(SS) === 'completed · completed · failed · completed · running', overAll(SS));
  const SSold = mutantCopies('helper-waits-scan', REPO).load('src/session-store.js', anchored(read('src/session-store.js'), '        if (!tk || !tk.waits) continue;\n', '        continue;\n', 'scan-by-call'), 'scan-by-call');
  ok('B-939e RED CONTROL (a scan that ends a wait by its own call alone): the helper stays in the list of what runs, waiting', overAll(SSold) === Array(5).fill('running waits').join(' · '), overAll(SSold));
  // A JUMP'S KILL ends every task: the wrapper's own empty list says so, and no wait stands against it
  const none = { ...set(), webui_jump: { level: 'kill' } }, killedAt = play(createMessageManager, [...before, none]), unlisted = play(createMessageManager, [start, mark, none]);
  const lists = (x) => x.ops.filter((o) => o.op === 'meta' && o.subtype === 'background-tasks').length;
  ok('B-939e a jump\'s kill ends the helper that waits, whatever named it; a program that never listed any task is not said to have listed none', word(killedAt.m) === 'finished' && word(unlisted.m) === 'finished' && lists(killedAt) === 3 && lists(unlisted) === 0, JSON.stringify([killedAt.ti, unlisted.ti, lists(killedAt), lists(unlisted)]));
  // RED: the word unread, as released
  const mmSrc = read('src/message-manager.js'), MW = mutantCopies('helper-waits', REPO);
  const unread = MW.write('src/message-manager.js', anchored(mmSrc, '          if (helperWaits(raw)) this._taskWaits(m, emit);\n          else this._taskEnded(', '          this._taskEnded(', 'unread'), 'waits-unread');
  const { MessageManager: MMOld } = require(unread);
  const old = play((b, id) => new MMOld(id), before);
  ok('B-939e RED CONTROL (the word not read, as released): the card of a helper that waits reads «completed»', old.ti.status === 'completed' && !old.ti.waits, JSON.stringify(old.ti));
  const { MessageManager: MMSet } = require(MW.write('src/message-manager.js', anchored(mmSrc, ' && (!m.taskInfo.waits || raw.webui_jump)) {', ') {', 'set'), 'set-ends-waits'));
  const bySet = play((b, id) => new MMSet(id), [...before, set('inner1')]);
  ok('B-939e RED CONTROL (the set asked for a helper that waits): the next list, which need not name it, closes its card as «finished»', word(bySet.m) === 'finished', JSON.stringify(bySet.ti));
}

// ── WHAT THE HISTORY ONLY GUESSES, AND WHAT CAME AFTER IT WAS READ (rows B-3e92 and B-939e; the shapes are made up by the program's own) ──
{
  const NF = require('../src/normalizers.js'), SS = require(path.join(REPO, 'src/session-store.js')), CF = require(path.join(REPO, 'src/conversation-facts.js'));
  const { MessageManager: MM } = require('../src/message-manager.js'), mmSrc = read('src/message-manager.js'), MG = mutantCopies('history-guess', REPO);
  const at = (r, t) => ({ ...r, timestamp: `2026-12-26T${t}:00.000Z` }), copy = (x) => JSON.parse(JSON.stringify(x)), NOON = Date.parse('2026-12-26T12:00:00.000Z');
  const use = (id, name) => at({ type: 'assistant', message: { id: 'm-' + id, role: 'assistant', content: [{ type: 'tool_use', id, name, input: { description: 'the work' } }] } }, '11:00');
  const called = (id, name, ack) => [use(id, name), at({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: [{ type: 'text', text: ack }] }] } }, '11:00')];
  const sys = (subtype, task_id, tool_use_id, more = {}) => ({ type: 'system', subtype, task_id, tool_use_id, ...more }), start = (id, call, kind, bg = true) => sys('task_started', id, call, { task_type: kind, description: 'the work', is_backgrounded: bg });
  const list = (...ids) => ({ type: 'system', subtype: 'background_tasks_changed', tasks: ids.map((id) => ({ task_id: id, task_type: 'local_workflow', description: 'the work' })) }), KILL = { ...list(), webui_jump: { level: 'kill' } };
  const told = (id, call, status) => `<task-notification>\n<task-id>${id}</task-id>\n<tool-use-id>${call}</tool-use-id>\n<status>${status}</status>\n<summary>the work</summary>\n</task-notification>`;
  const word = (m, call) => { const ti = m.messages.find((y) => y.toolCallId === call).taskInfo; return ti ? `${ti.status}${ti.waits ? ' waits' : ''}${ti.closedBy ? ' by ' + ti.closedBy : ''}` : 'none'; };
  const factsOf = (recs, Mx = CF) => { const st = Mx.factsFresh(); for (const r of recs) Mx.factsStep(st, copy(r), 1); return Mx.factsFromSidecar(copy(st)); };
  /** the real rebuild: `readAt` = when the records' output ring was read (the reader stamps the list it hands on) */
  const rebuilt = async (recs, kept, { facts = null, readAt = 0, N = NF } = {}) => {
    const all = copy(recs); if (readAt) Object.assign(Object.create(SS.SessionMessages.prototype), { _all: all, _whole() { }, _ringAt: readAt }).raw();
    const s = { backend: 'claude', _webuiId: 't-guess', _taskRecords: Object.fromEntries(Object.entries(kept || {}).map(([k, v]) => [k, { ...v, at: NOON }])), _convFacts: facts };
    await N.rebuildHistory(s, 't-guess', all); return s._normalizer;
  };
  const playedBy = (M, recs, kept) => { const m = new M('t-guess-red'); m.convertHistory(copy(recs)); for (const r of NF.taskReplayRecords(Object.fromEntries(Object.entries(kept).map(([k, v]) => [k, { ...v, at: NOON }])))) m.replay(r.record, { at: r.at }); return m; };

  // A WORKFLOW THAT RUNS: its launch answer gives a run id and, on its first line, the short id its records and the program's lists name. The card has
  // both, so a list finds it with its start gone from the ring, kept or not. Where the answer says no short id, the list's close is a guess that
  // the same list takes back: a kept start says whose id that is
  const W = 'toolu_g1', flow = called(W, 'Workflow', 'Workflow launched in background. Task ID: g1flow\nSummary: sweep: every shelf\nRun ID: wf_g1-1');
  const mute = called(W, 'Workflow', 'Workflow launched in background.\nSummary: sweep: every shelf\nRun ID: wf_g1-1'), named = list('g1flow', 'b2shell'), begun = start('g1flow', W, 'local_workflow');
  const step = sys('task_progress', 'g1flow', W, { workflow_progress: [{ type: 'workflow_agent', index: 0, label: 'shelf one', state: 'running' }] }), ran = { [W]: { started: begun, progress: step } };
  const bare = await rebuilt([...flow, named]), onList = await rebuilt([...flow, named], ran), taught = await rebuilt([...mute, named], ran);
  const g1 = { 'nothing kept': word(bare, W), 'its start and progress kept': word(onList, W), 'the list names it no more': word(await rebuilt([...flow, list('b2shell')], ran), W), 'a jump\'s kill, past the ring': word(await rebuilt(flow, null, { facts: factsOf([begun, KILL]) }), W), 'no short id in its answer': word(taught, W), '…and nothing kept': word(await rebuilt([...mute, named]), W) };
  ok('B-3e92 a workflow the last list names runs on after a restart, though its start left the ring: ' + JSON.stringify(g1), Object.values(g1).join(' · ') === 'running · running · finished by level · killed by notification · running · finished by level', JSON.stringify(g1));
  const runIds = [bare, onList].map((m) => (m.backgroundTasks()[0] || {}).runId);
  for (const m of [bare, onList, taught]) m.processLive(copy(list('g1flow')));
  ok('…the next list finds its card by that id, and the status bar\'s row has the run id its window opens by', [bare, onList, taught].every((m) => word(m, W) === 'running') && runIds.join() === 'wf_g1-1,wf_g1-1', JSON.stringify([[bare, onList, taught].map((m) => word(m, W)), runIds]));
  const { MessageManager: Unread } = require(MG.write('src/message-manager.js', anchored(mmSrc, 'if (short) this.taskMsgByTaskId.set(short, existing.id);', '', 'unread'), 'short-id-unread'));
  const unread = word(playedBy(Unread, [...flow, named], {}), W), readIt = word(playedBy(MM, [...flow, named], {}), W);
  ok('B-3e92 RED CONTROL (the short id not read from the launch answer): the list closes the row of the workflow it names', unread === 'finished by level' && readIt === 'running', JSON.stringify([unread, readIt]));
  const { MessageManager: Hard } = require(MG.write('src/message-manager.js', anchored(mmSrc, "(ti.closedBy === 'level' && !this._listed(start.task_id))", "ti.closedBy === 'level'", 'hard'), 'level-is-final'));
  const [hard, soft] = [Hard, MM].map((M) => word(playedBy(M, [...mute, named], { [W]: { started: begun } }), W));
  ok('B-3e92 RED CONTROL (the list\'s close taken as final, no short id in the answer): the workflow that runs reads «finished»', hard === 'finished by level' && soft === 'running', JSON.stringify([hard, soft]));

  // ONE TASK LAUNCHED TWICE, a workflow resumed under its run id and a helper launched again: the later launch took the task over, so the kept start
  // of the first opens its card no more, whether the list names the task or not
  const twice = (id, name, acks) => ['toolu_g0a', 'toolu_g0b'].flatMap((c, i) => called(c, name, acks[i])).concat(list(id));
  const TWICE = { 'a workflow resumed': ['g0flow2', 'Workflow', ['g0flow1', 'g0flow2'].map((t) => `Workflow launched in background. Task ID: ${t}\nRun ID: wf_g0-1`), ['g0flow1', 'g0flow2']], 'a helper launched again': ['g0helper', 'Agent', Array(2).fill('Async agent launched successfully.\nagentId: g0helper (internal)'), ['g0helper', 'g0helper']] };
  const taken = (M) => Object.fromEntries(Object.entries(TWICE).map(([k, [id, name, acks, ids]]) => { const m = playedBy(M, twice(id, name, acks), { toolu_g0a: { started: start(ids[0], 'toolu_g0a', 'local_agent') }, toolu_g0b: { started: start(ids[1], 'toolu_g0b', 'local_agent') } }); return [k, `${word(m, 'toolu_g0a')}, ${word(m, 'toolu_g0b')}`]; }));
  const tookOver = taken(MM), { MessageManager: Untold } = require(MG.write('src/message-manager.js', anchored(mmSrc, '            this._told(prev);', '', 'untold'), 'taken-over-untold')), untold = taken(Untold);
  ok('B-3e92 a launch that a later one took over stays over after a restart, and the later one runs: ' + JSON.stringify(tookOver), Object.values(tookOver).every((x) => x === 'completed, running'), JSON.stringify(tookOver));
  ok('B-3e92 RED CONTROL (the first launch not told as over, as released): both cards of the one task run', Object.values(untold).every((x) => x === 'running, running'), JSON.stringify(untold));

  // THE END OF A HELPER'S EARLIER RUN, told late by its old call: the run that goes on under another call keeps its card, and its question stays
  const H = 'g2helper', A = 'toolu_g2a', B = 'toolu_g2b', runs2 = [...called(A, 'Agent', `Async agent launched successfully.\nagentId: ${H} (internal)`), start(H, A, 'local_agent'), { type: 'queue-operation', operation: 'enqueue', content: told(H, A, 'completed') }, at(use(B, 'SendMessage'), '11:30'), start(H, B, 'local_agent')];
  const LATE = { 'the message': { type: 'attachment', attachment: { type: 'queued_command', prompt: told(H, A, 'completed') } }, 'the record': sys('task_notification', H, A, { status: 'completed' }) };
  const ask = { type: 'control_request', request_id: 'req-g2', request: { subtype: 'can_use_tool', tool_name: 'Bash', input: { command: 'make' }, tool_use_id: 'toolu_g2x', agent_id: H } };
  const late = (M) => Object.fromEntries(Object.entries(LATE).map(([k, r]) => { const m = new M('t-late'); for (const x of [...runs2, r, list(H), ask]) m.processLive(copy(x)); return [k, `${word(m, A).split(' ')[0]}, ${word(m, B).split(' ')[0]}, ${m.pendingAsks().length} asked`]; }));
  const lateNow = late(MM), lateBack = await rebuilt([...runs2, LATE['the message'], list(H)], { [B]: { started: start(H, B, 'local_agent') } });
  ok('B-3e92 an end told late, of a helper\'s earlier run, closes that run\'s card alone, by the message and by the record, and after a restart by the message: ' + JSON.stringify(lateNow), Object.values(lateNow).every((x) => x === 'completed, running, 1 asked') && word(lateBack, B) === 'running', JSON.stringify([lateNow, word(lateBack, B)]));
  const { MessageManager: Every } = require(MG.write('src/message-manager.js', anchored(mmSrc, 'return own && own !== named && (!named || !named.taskInfo || (own.taskInfo && own.taskInfo.waits)) ? [named, own] : [named]; }', 'return own && own !== named ? [named, own] : [named]; }', 'every'), 'every-card'));
  const lateRed = late(Every);
  ok('B-3e92 RED CONTROL (an end closes the task\'s own card, whichever call it names): the helper that works reads «completed», and its question is asked nowhere', Object.values(lateRed).every((x) => x === 'completed, completed, 0 asked'), JSON.stringify(lateRed));

  // SENT ON WHILE THE HUB WAS DOWN: the kept start of the earlier run is all the hub heard. It opens nothing, and takes the helper from no other card
  const sentOn = [...called(A, 'Agent', `Async agent launched successfully.\nagentId: ${H} (internal)`), at({ type: 'user', message: { role: 'user', content: told(H, A, 'completed') } }, '12:05'), at(use(B, 'SendMessage'), '12:06'), start(H, B, 'local_agent')];
  const asks = (M) => { const m = playedBy(M, sentOn, { [A]: { started: start(H, A, 'local_agent') } }); m.processLive(copy(ask)); return `${word(m, A).split(' ')[0]}, ${word(m, B)}, ${m.pendingAsks().length} asked, by ${m.helperCallOf(H)}`; };
  const { MessageManager: Takes } = require(MG.write('src/message-manager.js', anchored(mmSrc, 'if (raw.task_id != null && !(over && own && own !== existing)) {', 'if (raw.task_id != null) {', 'takes'), 'start-takes-the-task'));
  const asked = [MM, Takes].map(asks);
  ok('B-3e92 the question of a helper sent on while the hub was down is asked once after the restart, by the call that runs', asked[0] === `completed, running, 1 asked, by ${B}`, asked[0]);
  ok('B-3e92 RED CONTROL (the kept start of the earlier run takes the task back to its card): the question is asked nowhere', asked[1] === `completed, running, 0 asked, by ${A}`, asked[1]);

  // WHAT THE HUB HEARD AFTER THE RING WAS READ (a shown attach waits a moment between that reading and the rebuild) is newer than any word of the ring
  const C = 'toolu_g3', K = 'g3helper', one = [...called(C, 'Agent', `Async agent launched successfully.\nagentId: ${K} (internal)`), start(K, C, 'local_agent')], mark = sys('task_notification', K, C, { status: 'completed', waiting_on_agents: true });
  const endKept = { [C]: { started: start(K, C, 'local_agent'), notification: sys('task_notification', K, C, { status: 'failed' }) } }, stepKept = { [C]: { started: start(K, C, 'local_agent'), progress: sys('task_progress', K, C) } }, waitsNow = factsOf([start(K, C, 'local_agent'), mark]);
  const between = async (N) => [word(await rebuilt(one, endKept, { readAt: NOON - 100, N }), C), word(await rebuilt([...one, mark], stepKept, { readAt: NOON - 100, facts: waitsNow, N }), C)];
  const gap = await between(NF), before = word(await rebuilt([...one, mark], endKept, { readAt: NOON + 100 }), C);
  ok('B-3e92 an end that came between the ring\'s reading and the rebuild is not passed by; a wait the ring alone told stands by the facts, though a record came in between', gap.join(' · ') === 'failed by notification · running waits', gap.join(' · '));
  ok('B-939e a plain end kept from an earlier run gives way to the mark in a ring read after it', before === 'running waits', before);
  const deaf = await between(MG.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'since: ringAt > 0 && at >= ringAt', 'since: false', 'deaf'), 'ring-always-newest'));
  ok('B-3e92 RED CONTROL (the ring taken as the newest word whenever it was read): the helper that ended in between runs', deaf[0] === 'running', deaf.join(' · '));

  // A MESSAGE THAT TELLS AN END, AND FACTS THAT STILL SAY IT WAITS: the facts stand. The record of that end went through the wrapper as well and would
  // have ended the wait there; so the wait they hold began behind it, and its card may not close over helpers that work
  const both = word(await rebuilt([...one.slice(0, 2), at({ type: 'user', message: { role: 'user', content: told(K, C, 'completed') } }, '12:05')], stepKept, { facts: waitsNow }), C);
  ok('B-939e a message that tells an end takes no wait from the facts: a wait they still hold began behind that end', both === 'running waits', both);

  // A CALL THAT BEGAN IN THE FOREGROUND and was moved to the background later: its answer came with the move, behind what it had printed
  const S = 'toolu_g4', shell = called(S, 'Bash', 'compiling the shelf\nCommand running in background with ID: g4shell. Output is being written to: /tmp/g4.output'), fore = start('g4shell', S, 'local_bash', false), move = { type: 'system', subtype: 'task_updated', task_id: 'g4shell', patch: { is_backgrounded: true } }, foreKept = { [S]: { started: fore } };
  const moves = async (N) => { const out = {}; for (const [k, r] of Object.entries({ moved: [fore, move], 'moved, then ended': [fore, move, sys('task_updated', 'g4shell', undefined, { patch: { status: 'failed' } })], 'never moved': [fore] })) out[k] = word(await rebuilt(shell, foreKept, { facts: factsOf(r), N }), S); return out; };
  const moved = await moves(NF);
  ok('B-3e92 a call moved to the background later runs on after a restart; one that ended since, or never was moved, is over: ' + JSON.stringify(moved), Object.values(moved).join(' · ') === 'running · completed · completed', JSON.stringify(moved));
  const unmoved = await moves(MG.load('src/normalizers.js', anchored(read('src/normalizers.js'), 'taskReplayRecords(replay || session._taskRecords, session._convFacts)', 'taskReplayRecords(replay || session._taskRecords)', 'unmoved'), 'move-unheard'));
  ok('B-3e92 RED CONTROL (its facts not asked): the shell that runs reads «completed»', unmoved.moved === 'completed', JSON.stringify(unmoved));

  // A JUMP'S KILL ended every task of that program: past the list that says so in the ring, a dev server is not drawn as running
  const D = 'toolu_g5', serve = called(D, 'Bash', 'Command running in background with ID: g5serve. Output is being written to: /tmp/g5.output'), up = start('g5serve', D, 'local_bash');
  const killed = async (Mx) => [word(await rebuilt(serve, null, { facts: factsOf([up, KILL], Mx) }), D), word(await rebuilt(serve, { [D]: { started: up } }, { facts: factsOf([up, KILL], Mx) }), D), word(await rebuilt(serve, null, { facts: factsOf([KILL, up], Mx) }), D)];
  const dead = await killed(CF);
  ok('B-939e a dev server that a jump\'s kill ended is over after a restart, its row kept or not; one the next program started runs', dead.join(' · ') === 'killed by notification · killed by notification · running', dead.join(' · '));
  const waitersOnly = await killed(MG.load('src/conversation-facts.js', anchored(read('src/conversation-facts.js'), "if (!t.waits || t.waits === true || t.waits === 'running') {", "if (t.waits === true || t.waits === 'running') {", 'waiters'), 'waiters-only'));
  ok('B-939e RED CONTROL (the kill told of waiting helpers alone): the dev server runs for good', waitersOnly.join(' · ') === 'running · running · running', waitersOnly.join(' · '));

  // THE LIST A PAGE IS HANDED AS IT ATTACHES hears no list of the program's: a row whose card is over takes the card's word
  const recs = [...flow, ran[W].started, list('g1flow'), list(), ...serve, up], live = new MM('t-attach'); for (const r of recs) live.processLive(copy(r));
  const scanned = Object.assign(Object.create(SS.SessionMessages.prototype), { _all: copy(recs), _session: {}, _wrapperMeta: null, _ensureParsed() { } })._scanTaskState(), says = (st) => [W, D].map((c) => (st.tasks[c] || {}).status).join(' · '), handed = live.tasksByCards(scanned);
  ok('B-3e92 a workflow the program\'s list let go is not handed to a page that attaches as running; the row that runs stays; RED (the scan as it is): both run', says(handed) === 'finished · running' && says(scanned) === 'running · running' && handed.todos === scanned.todos, JSON.stringify([says(handed), says(scanned)]));
  const none = { tasks: { [D]: scanned.tasks[D], toolu_elsewhere: { status: 'running' } }, todos: [] };
  ok('…a list with no such row is handed on as it is, a row with no card here too, and no list is no list; the attach asks it', live.tasksByCards(none) === none && live.tasksByCards(null) === null && verdictOf(read('src/ws-handler.js').includes('taskState: session._normalizer?.tasksByCards ? session._normalizer.tasksByCards(sm.taskState()) : sm.taskState(),')), JSON.stringify(live.tasksByCards(none)));
}

// ── A NOTICE WITH NO STATUS IS NEWS OF A TASK THAT GOES ON (beside rows B-939e and B-3e92; the shapes are made up by the program's own rule, read in
// 2.1.335: the ids, a status only where one is given, then what it tells). Read as «completed» it closed the row of a task that runs, for good
// once the history's word stood over the kept start of a restart ──
{
  const { rebuildHistory, taskReplayRecords } = require('../src/normalizers.js'), SS = require(path.join(REPO, 'src/session-store.js'));
  const noticeOf = ({ id, call, status, tells }) => `<task-notification>\n<task-id>${id}</task-id>\n${call ? `<tool-use-id>${call}</tool-use-id>\n` : ''}${status ? `<status>${status}</status>\n` : ''}${tells}\n</task-notification>`;
  const T = {
    'a command that still runs after a while': { call: 'toolu_n1', id: 'n1shell', tool: 'Bash', kind: 'local_bash', ack: 'Command running in background with ID: n1shell. Output is being written to: /tmp/n1.output', tells: '<summary>Background command "watch the build" is still running (this is a check-in, not a completion)</summary>' },
    'a workflow the person paused': { call: 'toolu_n2', id: 'n2flow', tool: 'Workflow', kind: 'local_workflow', ack: 'Workflow launched in background. Task ID: n2flow\nSummary: sweep: every shelf\nRun ID: wf_n2-1', tells: '<summary>Workflow "sweep" was paused by the user</summary>' },
    'a helper resumed': { call: 'toolu_n3', id: 'n3helper', tool: 'Agent', kind: 'local_agent', ack: 'Async agent launched successfully.\nagentId: n3helper (internal)', tells: '<summary>Agent "Survey the docs" was resumed</summary>' },
    'an event of a watch, which quotes an end': { call: 'toolu_n4', id: 'n4watch', tool: 'Monitor', kind: 'local_bash', ack: 'Monitor started (task n4watch).', alone: true, tells: '<summary>Monitor event: "the log"</summary>\n<event>the other run said <status>completed</status></event>' },
  };
  const at = (r, t) => ({ ...r, timestamp: `2026-12-26T${t}:00.000Z` }), copy = (x) => JSON.parse(JSON.stringify(x)), NOON = Date.parse('2026-12-26T12:00:00.000Z');
  const launch = (x) => [at({ type: 'assistant', message: { id: 'm-' + x.id, role: 'assistant', content: [{ type: 'tool_use', id: x.call, name: x.tool, input: { description: 'the work' } }] } }, '11:00'), at({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: x.call, content: [{ type: 'text', text: x.ack }] }] } }, '11:00')];
  const start = (x) => ({ type: 'system', subtype: 'task_started', task_id: x.id, tool_use_id: x.call, task_type: x.kind, description: 'the work', is_backgrounded: true });
  const text = (x, status) => noticeOf({ id: x.id, call: x.alone ? null : x.call, status, tells: x.tells });
  const ROADS = { 'the record that wakes the agent': (c) => ({ type: 'user', origin: { kind: 'task-notification' }, message: { role: 'user', content: c } }), 'the queue': (c) => ({ type: 'queue-operation', operation: 'enqueue', content: c }), 'the queued command': (c) => ({ type: 'attachment', attachment: { type: 'queued_command', prompt: c } }) };
  const word = (m, x) => { const ti = m.messages.find((y) => y.toolCallId === x.call).taskInfo; return ti ? `${ti.status}${ti.closedBy ? ' by ' + ti.closedBy : ''}${ti.endedAt ? ' ended' : ''}` : 'none'; };
  const each = (f) => Object.fromEntries(Object.entries(T).map(([k, x]) => [k, f(x)])), all = (o, w) => Object.values(o).flatMap((v) => (Array.isArray(v) ? v : [v])).every((v) => v === w);
  // LIVE, by each of the three roads: the row runs on, no page is told otherwise; the end that states its status closes it
  const live = (M, status) => each((x) => Object.values(ROADS).map((road) => {
    const m = new M('t-news'), told = []; for (const r of [...launch(x), start(x)]) m.processLive(copy(r));
    m.onOp((o) => { if (o.op === 'edit' && o.fields && o.fields.taskInfo) told.push(o.fields.taskInfo.status); });
    m.processLive(copy(road(text(x, status))));
    return word(m, x) + (told.length ? ', told ' + told.join() : '');
  }));
  const { MessageManager: MM } = require('../src/message-manager.js'), news = live(MM), ends = live(MM, 'failed');
  ok(`a notice with no status ends nothing, by any of its three roads (${Object.keys(T).join(' · ')}): the row runs on and no page is told otherwise`, all(news, 'running'), JSON.stringify(news));
  ok('…and the same notice with a status ends each with that word', all(ends, 'failed by notification ended, told failed'), JSON.stringify(ends));
  // A WORKFLOW THE PERSON PAUSED: its row goes when the program's own list no longer names it, and not a moment before
  const flow = T['a workflow the person paused'], paused = new MM('t-paused'), said = [];
  const list = (...ids) => ({ type: 'system', subtype: 'background_tasks_changed', tasks: ids.map((id) => ({ task_id: id, task_type: 'local_workflow', description: 'the work' })) });
  for (const r of [...launch(flow), start(flow), list(flow.id), ROADS['the record that wakes the agent'](text(flow)), list(flow.id), list()]) { paused.processLive(copy(r)); said.push(word(paused, flow)); }
  ok('a paused workflow stays in the status bar while the program lists it, and goes with the list that does not', said.slice(-3).join(' · ') === 'running · running · finished by level ended', said.join(' · '));
  // A RESTART: the kept start (read at 12:00) is played over a history whose notice came at 12:05
  const again = async (status, then = []) => { const out = {}; for (const [k, x] of Object.entries(T)) { const s = { backend: 'claude', _webuiId: 't-news-again', _taskRecords: { [x.call]: { started: start(x), at: NOON } } }; await rebuildHistory(s, 't-news-again', copy([...launch(x), ...then.map((f) => f(x)), at(ROADS['the queue'](text(x, status)), '12:05')])); out[k] = word(s._normalizer, x); } return out; };
  const rebuilt = await again(), ring = await again(undefined, [start]);
  ok('after a restart it runs on: news in the history is no word that stands over the kept start, whether the start is in the ring as well or not', all(rebuilt, 'running') && all(ring, 'running'), JSON.stringify([rebuilt, ring]));
  const over = await again('completed', [start]);
  ok('…and an end with its status, told behind the start in the ring, is over after the restart', Object.values(over).every((x) => x.startsWith('completed by notification')), JSON.stringify(over));
  // THE STATUS BAR's own list at an attach
  const scan = (store, status) => each((x) => { const sm = Object.assign(Object.create(store.SessionMessages.prototype), { _all: copy([...launch(x), start(x), ROADS['the queued command'](text({ ...x, alone: false }, status))]), _session: {}, _wrapperMeta: null, _ensureParsed() {} }); return (sm._scanTaskState().tasks[x.call] || {}).status; });
  ok('the list a page is handed says the same of a notice that names the call: news leaves the row, a status ends it', all(scan(SS), 'running') && all(scan(SS, 'killed'), 'killed'), JSON.stringify([scan(SS), scan(SS, 'killed')]));
  // RED: a status made up where none is given, as released
  const MN = mutantCopies('notice-no-status', REPO), MADE = ", ...n } = noticeOf(", mmSrc = read('src/message-manager.js'), ssSrc = read('src/session-store.js');
  const { MessageManager: Old } = require(MN.write('src/message-manager.js', anchored(mmSrc, 'const { task, call, status, summary } = noticeOf(contentStr);\n    if (!status) return;\n', `const { task, call, summary${MADE}contentStr), status = n.status || 'completed';\n`, 'made-up'), 'made-up'));
  const oldLive = live(Old), oldAgain = each((x) => { const m = new Old('t-news-old'); m.convertHistory(copy([...launch(x), start(x), at(ROADS['the queue'](text(x)), '12:05')])); for (const r of taskReplayRecords({ [x.call]: { started: start(x), at: NOON } })) m.replay(r.record, { at: r.at }); return word(m, x).split(' ')[0]; });
  ok('RED CONTROL (a missing status read as «completed», as released): every one of them closes live, and stays closed after the restart', all(oldLive, 'completed by notification ended, told completed') && all(oldAgain, 'completed'), JSON.stringify([oldLive, oldAgain]));
  const oldScan = scan(MN.load('src/session-store.js', anchored(ssSrc, 'const { task: tid, call: tu, status, summary: sm } = noticeOf(notifC);', `const { task: tid, call: tu, summary: sm${MADE}notifC), status = n.status || 'completed';`, 'made-up-scan'), 'made-up-scan'));
  ok('RED CONTROL (the same in the list): none of them is left in it as running', all(oldScan, 'completed'), JSON.stringify(oldScan));
}

// ── LIVE WORKFLOW DETAIL (2.369.118): the task_progress tree survives heartbeats, field-wise ──
{
  const { normalizeWorkflowProgress } = require(path.join(REPO, "src/message-manager.js"));
  const TREE = [
    { type: "workflow_phase", index: 0, title: "Scan" }, { type: "workflow_phase", index: 1, title: "Repair" },
    { type: "workflow_agent", index: 0, label: "scan:a", phaseIndex: 0, phaseTitle: "Scan", agentId: "aaa111", model: "claude-fable-5-1", state: "done", startedAt: 1789635311282, attempt: 1, lastToolName: "Grep", lastToolSummary: "grep -n foo", promptPreview: "SECRET PROMPT TEXT ".repeat(40) },
    { type: "workflow_agent", index: 1, label: "repair:<b>x</b>", phaseIndex: 1, phaseTitle: "Repair", agentId: "bbb222", model: "claude-fable-5-1", state: "running", attempt: 2, lastToolName: "Bash", lastToolSummary: "npm test" },
  ];
  const wf = normalizeWorkflowProgress(TREE);
  ok("normalizeWorkflowProgress: phases + agents, prompt preview DROPPED, fields bounded", gateOf(wf) && wf.phases.length === 2 && wf.agents.length === 2 && !("promptPreview" in wf.agents[0]) && wf.agents[1].state === "running" && wf.agents[1].attempt === 2 && wf.agents[0].lastToolSummary === "grep -n foo", JSON.stringify(wf));
  ok("a heartbeat payload (no tree / empty / not an array) normalizes to null so the caller keeps its tree", normalizeWorkflowProgress(undefined) === null && normalizeWorkflowProgress([]) === null && normalizeWorkflowProgress("x") === null && normalizeWorkflowProgress([{ type: "other" }]) === null);
  const big = normalizeWorkflowProgress(Array.from({ length: 260 }, (_, i) => ({ type: "workflow_agent", index: i, label: "L".repeat(500), state: "queued" })));
  ok("agents are capped at 200 and labels at 80 chars", big.agents.length === 200 && big.agents[0].label.length === 80);
  const mm3 = createMessageManager("claude", "test-wf-live");
  mm3.convertHistory([
    { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "toolu_wf_live", name: "Workflow", input: { script: "export const meta = {}" } }] } },
    { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_wf_live", content: "Workflow \"audit\" started.\nRun ID: wf_live1" }] } },
  ]);
  const edits = [];
  mm3.onOp((e) => edits.push(e));
  const liveMsg = mm3.messages.find((m) => m.content?.[0]?.toolCallId === "toolu_wf_live");
  mm3.processLive({ type: "system", subtype: "task_started", task_id: "wf_live1", tool_use_id: "toolu_wf_live", task_type: "local_workflow", description: "audit" });
  ok("the CLI's `local_workflow` task_type is normalized to 'workflow' on the card (2.369.139, inc-muc1hfeg-0qn2: the live re-render gate compared 'local_workflow' with 'workflow' and dropped every task_progress until a reload)", liveMsg?.taskInfo?.type === 'workflow' && verdictOf(edits.some((e) => e.op === 'edit' && e.fields?.taskInfo?.type === 'workflow')), JSON.stringify(liveMsg?.taskInfo));
  mm3.processLive({ type: "system", subtype: "task_progress", task_id: "wf_live1", tool_use_id: "toolu_wf_live", description: "audit", usage: { total_tokens: 1105301, tool_uses: 262, duration_ms: 2122694 }, last_tool_name: "Bash", workflow_progress: TREE });
  ok("a task_progress with the tree lands on taskInfo.workflow + usage", liveMsg?.taskInfo?.workflow?.agents?.length === 2 && liveMsg.taskInfo.usage.totalTokens === 1105301 && liveMsg.taskInfo.usage.toolUses === 262 && liveMsg.taskInfo.lastTool === "Bash", JSON.stringify(liveMsg?.taskInfo));
  mm3.processLive({ type: "system", subtype: "task_progress", task_id: "wf_live1", tool_use_id: "toolu_wf_live", description: "audit", usage: { total_tokens: 1200000, tool_uses: 270, duration_ms: 2200000 } });
  ok("a HEARTBEAT without the tree keeps the tree and refreshes usage (field-wise latest value)", liveMsg.taskInfo.workflow.agents.length === 2 && liveMsg.taskInfo.usage.totalTokens === 1200000, JSON.stringify(liveMsg.taskInfo));
  mm3.processLive({ type: "system", subtype: "task_progress", task_id: "wf_live1", tool_use_id: "toolu_wf_live", description: "audit", workflow_progress: [TREE[0], TREE[1], { ...TREE[2] }, { ...TREE[3], state: "done" }] });
  ok("a later tree REPLACES the held one (running → done)", liveMsg.taskInfo.workflow.agents[1].state === "done");
  // LIVE ORDER (the incident's exact shape): the tool_use streams, task_started lands with the CLI's
  // `local_workflow` BEFORE the tool_result ack, then task_progress carries the tree — every edit op
  // must already say 'workflow' (the client gate) and the ack's runId still registers
  {
    const mm4 = createMessageManager("claude", "test-wf-live");
    const edits4 = []; mm4.onOp((e) => edits4.push(e));
    mm4.processLive({ type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "toolu_wf_order", name: "Workflow", input: { scriptPath: "/tmp/x/lane-wf.js" } }] } });
    mm4.processLive({ type: "system", subtype: "task_started", task_id: "wu9order1", tool_use_id: "toolu_wf_order", task_type: "local_workflow", description: "lane" });
    const cardMsg = mm4.messages.find((m) => m.content?.[0]?.toolCallId === "toolu_wf_order");
    const firstType = edits4.find((e) => e.op === 'edit' && e.fields?.taskInfo)?.fields?.taskInfo?.type;
    ok("live order: task_started before the ack — the first taskInfo edit already carries type 'workflow' (pre-fix: 'local_workflow', the gate dropped it)", firstType === 'workflow' && cardMsg?.taskInfo?.type === 'workflow', JSON.stringify({ firstType, ti: cardMsg?.taskInfo }));
    mm4.processLive({ type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_wf_order", content: "Workflow launched in background. Task ID: wu9order1\nSummary: lane: the thing\nRun ID: wf_order-1" }] } });
    mm4.processLive({ type: "system", subtype: "task_progress", task_id: "wu9order1", tool_use_id: "toolu_wf_order", description: "Build: b1", workflow_progress: TREE });
    ok("…the ack registers the wf_ run id and a later task_progress edit carries the tree with type 'workflow'", cardMsg?.taskInfo?.runId === 'wf_order-1' && cardMsg.taskInfo.type === 'workflow' && cardMsg.taskInfo.workflow?.agents?.length === 2 && verdictOf(edits4.filter((e) => e.fields?.taskInfo?.workflow).every((e) => e.fields.taskInfo.type === 'workflow')), JSON.stringify(cardMsg?.taskInfo).slice(0, 300));
  }
  // REPLAY AFTER A RESTART (2.369.140, inc-muc2fmtt-5jat): the server persists the latest
  // task_started / task_progress (tree kept) / task_notification per task and replays them
  // SILENTLY after the history rebuild — the card gets its tree back with zero ops emitted
  {
    const { taskReplayRecords } = require('../src/normalizers.js');
    const mm5 = createMessageManager("claude", "test-wf-replay");
    mm5.convertHistory([
      { type: "assistant", message: { role: "assistant", content: [{ type: "tool_use", id: "toolu_wf_rep", name: "Workflow", input: { scriptPath: "/tmp/x/lane-wf.js" } }] } },
      { type: "user", message: { role: "user", content: [{ type: "tool_result", tool_use_id: "toolu_wf_rep", content: "Workflow launched in background. Task ID: wu9rep1\nSummary: lane: replay\nRun ID: wf_rep-1" }] } },
    ]);
    const ops5 = []; mm5.onOp((e) => ops5.push(e));
    const persisted = { toolu_wf_rep: { started: { type: "system", subtype: "task_started", task_id: "wu9rep1", tool_use_id: "toolu_wf_rep", task_type: "local_workflow", description: "lane" },
      progress: { type: "system", subtype: "task_progress", task_id: "wu9rep1", tool_use_id: "toolu_wf_rep", description: "Build: b1", usage: { total_tokens: 5, tool_uses: 1, duration_ms: 9 }, workflow_progress: TREE }, at: 1 } };
    const recs = taskReplayRecords(persisted);
    ok("taskReplayRecords orders started → progress (→ notification) per task, each with the task's persisted arrival time `at` (lane Q verify)", recs.length === 2 && recs[0].record.subtype === 'task_started' && recs[1].record.subtype === 'task_progress' && verdictOf(recs.every((r) => r.at === 1)));
    // the tree's clock (lane Q verify, 2026-09-26): a HISTORY conversion stamps nothing (the rebuild converts the
    // stdout ring too — task records with no arrival time, possibly days old) …
    const ringCard = mm5.messages.find((m) => m.content?.[0]?.toolCallId === "toolu_wf_rep");
    ok("a history conversion leaves taskInfo.aliveAt UNSET (no arrival time is known)", gateOf(ringCard?.taskInfo) && ringCard.taskInfo.aliveAt === undefined, ringCard?.taskInfo);
    const AT = Date.now() - 2 * 86400e3;
    for (const r of recs) mm5.replay(r.record, { at: AT });
    const card5 = mm5.messages.find((m) => m.content?.[0]?.toolCallId === "toolu_wf_rep");
    ok("after the silent replay the card carries the tree, type 'workflow', running — and NO op was emitted (a rebuild has no client yet)", card5?.taskInfo?.workflow?.agents?.length === 2 && card5.taskInfo.type === 'workflow' && card5.taskInfo.status === 'running' && ops5.length === 0, JSON.stringify({ ti: card5?.taskInfo, ops: ops5.length }).slice(0, 300));
    ok("…and taskInfo.aliveAt is the RECORD's arrival (two days ago), never the replay's clock — /api/workflow's treeAlive then refuses the tree as proof of life", card5.taskInfo.aliveAt === AT, card5.taskInfo.aliveAt);
    mm5.replay({ type: "system", subtype: "task_notification", task_id: "wu9rep1", tool_use_id: "toolu_wf_rep", status: "completed", summary: "done" });
    ok("a replayed notification closes it (completed) — still silently", card5.taskInfo.status === 'completed' && ops5.length === 0, JSON.stringify(card5.taskInfo).slice(0, 200));
    const before = Date.now();
    mm5.processLive({ type: "system", subtype: "task_progress", task_id: "wu9rep1", tool_use_id: "toolu_wf_rep", description: "Build: b2" });
    ok("a LIVE task_progress (even a tree-less heartbeat) stamps aliveAt with now", card5.taskInfo.aliveAt >= before && card5.taskInfo.aliveAt <= Date.now());
    mm5.replay({ type: "system", subtype: "task_progress", task_id: "wu9rep1", tool_use_id: "toolu_wf_rep", description: "Build: b3" });
    ok("a replay with NO known `at` leaves the stamp alone (unknown is not now)", card5.taskInfo.aliveAt >= before);
  }
  // renderer + wiring pins
  const cr = read("src/lib/chat-renderers.js"), cv = read("src/lib/chat-view.js"), css = read("public/chat.css");
  const sb = read("src/lib/chat-status-bar.js");
  ok("the status bar's single-task chip shows shortWorkflowName(description) (2.369.141: a Workflow's task description is its whole meta.description)", gateOf(/import \{ shortWorkflowName \} from '\.\.\/workflow-name\.js'/.test(sb)) && gateOf(/const tasks = this\._bgTasks\?\.length \? this\._bgTasks\.map\(/.test(sb)) && verdictOf(/shortWorkflowName\(tasks\[0\]\.description\)/.test(sb)));   // (lane mask-value-shape) the «后台» door: the level signal first, its one item's sentence
  ok("chat-renderers renders phases + agent chips (label · state dot · last tool) from taskInfo.workflow, every string escaped; the chip's state AND the tally read the ONE vocabulary mapping (workflowAgentState)", gateOf(/renderWorkflowLive\(ti\)/.test(cr)) && gateOf(/class=\"chat-wf-agent\" data-state=\"\$\{escHtml\(st\)\}\"/.test(cr)) && gateOf(/\$\{escHtml\(a\.label \|\| a\.agentId \|\| \x27\?\x27\)\}/.test(cr)) && gateOf(/\$\{wfLiveHtml\}<details/.test(cr)) && gateOf(/const st = workflowAgentState\(a\.state\);/.test(cr)) && verdictOf(/const states = wf\.agents\.map\(\(a\) => workflowAgentState\(a\.state\)\);/.test(cr)));
    ok("chat-view PATCHES a WORKFLOW tool card in place on its taskInfo edit (inc-mudv05ja-n5rv: _scheduleWorkflowPatch → _patchWorkflowCard, no swap; agent cards excluded — their live line is drawn elsewhere; a card the renderer draws no Workflow result for — pending, error — is left alone); the gate also admits any card that carries the tree", gateOf(/\(fields\.taskInfo\.type === \x27workflow\x27 \|\| fields\.taskInfo\.workflow\) && msg\.role === \x27tool\x27\) \{\n\s*this\._scheduleWorkflowPatch\(id\);/.test(cv)) && verdictOf(/if \(!this\._renderers\.drawsWorkflowCard\(msg\)\) return;/.test(cv)));
  ok("chat.css styles the chips with theme vars (dot by state)", gateOf(/\.chat-wf-agent\[data-state="running"\] \.chat-wf-dot \{ background: var\(--accent\)/.test(css)) && verdictOf(/\.chat-wf-agent\[data-state="error"\] \.chat-wf-dot \{ background: var\(--red/.test(css)));
}

// ── THE LIVE CARD IS PATCHED IN PLACE, NEVER SWAPPED, WHILE THE RUN IS LIVE (inc-mudv05ja-n5rv) ──
// Owner: "the chat window's content flickers as if it refreshes" while a Workflow runs.
// Every `task_progress` (several per second on a multi-agent run) became a taskInfo edit,
// and chat-view re-rendered the WHOLE Workflow card and swapped the element — label, View
// Workflow button, both <details> (an opened Script snapped shut), the phase tree and every
// agent chip re-created, a running chip's infinite pulse restarted. Driven here end to end:
// the REAL normalizer's ops (JSON round-tripped like the websocket) into the REAL
// ChatView._onEditMessage (→ _scheduleWorkflowPatch → _patchWorkflowCard), the REAL
// renderers and the REAL status bar, over a mini DOM that PARSES the renderer's markup (so
// the patched card can be compared to a fresh render). Ported from the parallel lane
// (fix-inc-mudv05ja-card) onto the in-place patcher that shipped, legs adapted to its names.
{
  const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
  const os = await import('node:os');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-wfcard-'));
  // build-version.js is GENERATED by `npm run build` (gitignored) — stubbed so the leg runs on a fresh checkout
  const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
  const TAIL = "\nexport { ChatRenderers } from './chat-renderers.js';\nexport * as renderersModule from './chat-renderers.js';\nexport { ChatStatusBar } from './chat-status-bar.js';\n";
  const bundle = async (name, chatViewSource) => {
    const out = path.join(tmp, name + '.mjs');
    await esbuild.build({ stdin: { contents: chatViewSource + TAIL, resolveDir: path.join(REPO, 'src/lib'), sourcefile: name + '.js', loader: 'js' }, bundle: true, format: 'esm', platform: 'node', target: 'es2022', outfile: out, logLevel: 'error', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
    return out;
  };
  const cvSrc = read('src/lib/chat-view.js');
  // THE NEGATIVE CONTROL: the same ChatView with the taskInfo branch put back to the pre-fix
  // statement VERBATIM (every Workflow taskInfo edit re-renders the card through the swap point)
  const FIXED_BRANCH = /(msg\.role === 'tool'\) \{\n)(\s*)this\._scheduleWorkflowPatch\(id\);\n/;
  const neutered = cvSrc.replace(FIXED_BRANCH, (_, head, ind) => `${head}${ind}const oldEl = this._elements.get(id);\n${ind}if (oldEl) { try { const newEl = this._renderers.renderToolMsg(msg); if (newEl) this._swapMessageEl(oldEl, newEl, id); } catch { /* the status bar already has it */ } }\n`);
  ok('the negative control applies (the fixed branch is found and replaced by the pre-fix statement)', neutered !== cvSrc && verdictOf(neutered.includes("if (oldEl) { try { const newEl = this._renderers.renderToolMsg(msg); if (newEl) this._swapMessageEl(oldEl, newEl, id); } catch")));
  // import BEFORE the fake document exists: the module tree wires DOM-dependent helpers only when one is present
  const fixedMod = await import(await bundle('chat-view-under-test', cvSrc));
  const preFixMod = await import(await bundle('chat-view-pre-fix', neutered));

  // ── THE CLI's OWN WORDS (the renderer's ONE mapping, table-tested before any DOM exists) ──
  {
    const m = fixedMod.renderersModule.workflowAgentState;
    const table = [['start', 'running'], ['progress', 'running'], ['running', 'running'], ['done', 'done'], ['error', 'error'], ['queued', 'queued'], ['skipped', 'skipped'], [undefined, 'queued'], [null, 'queued'], ['', 'queued']];
    const bad = typeof m === 'function' ? table.filter(([i, o]) => m(i) !== o) : table;
    ok("workflowAgentState: the CLI's working words start / progress (and the fixture's running) draw as `running`; done / error / queued / skipped / absent keep their word", typeof m === 'function' && bad.length === 0, JSON.stringify(bad.map(([i, o]) => [i, o, typeof m === 'function' ? m(i) : 'no workflowAgentState export'])));
  }

  // ── the MINI DOM: parse + serialize + a selector subset (incl. `:scope`), templates, and a
  //    WRITE counter that counts mutations of the DOCUMENT (a detached parse is not a write) ──
  const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
  const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENT[e.toLowerCase()] ?? m)));
  const escText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  const W = { writes: 0 }; // every mutation of a node attached to the document
  const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const camel = (a) => a.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  class MNode {
    constructor() { this.parentNode = null; }
    get parentElement() { const p = this.parentNode; return p && p.nodeType === 1 ? p : null; }
    get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === ROOT; }
    get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
    get previousSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) - 1] || null : null; }
    get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) n = n.nextSibling; return n; }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    replaceWith(n) { const p = this.parentNode; if (!p) return; p.insertBefore(n, this); p.removeChild(this); }
    after(n) { const p = this.parentNode; if (p) p.insertBefore(n, this.nextSibling); }
  }
  class MText extends MNode {
    constructor(d) { super(); this.nodeType = 3; this._d = String(d); }
    get data() { return this._d; } set data(v) { this._d = String(v); if (this.isConnected) W.writes++; }
    get nodeValue() { return this._d; } set nodeValue(v) { this.data = v; }
    get textContent() { return this._d; } set textContent(v) { this.data = v; }
    get outerHTML() { return escText(this._d); }
    cloneNode() { return new MText(this._d); }
  }
  const SEL_PART = /(:scope)|([.#])([\w-]+)|\[([\w-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]|^([a-zA-Z*][\w-]*)/g;
  const compound = (s) => { const c = { tag: null, id: null, scope: false, cls: [], attrs: [] }; let m; SEL_PART.lastIndex = 0;
    while ((m = SEL_PART.exec(s))) { if (m[1]) c.scope = true; else if (m[8]) c.tag = m[8].toLowerCase(); else if (m[2] === '.') c.cls.push(m[3]); else if (m[2] === '#') c.id = m[3]; else if (m[4]) c.attrs.push([m[4], m[5] ?? m[6] ?? m[7] ?? null]); }
    return c; };
  const parseSel = (sel) => sel.split(',').map((alt) => { const out = []; let comb = ' ';
    for (const tok of alt.trim().replace(/\s*>\s*/g, ' > ').split(/\s+/)) { if (tok === '>') { comb = '>'; continue; } out.push({ comb, c: compound(tok) }); comb = ' '; }
    return out; });
  const matchC = (el, c, scope) => el.nodeType === 1 && (!c.scope || el === scope) && (!c.tag || c.tag === '*' || el.localName === c.tag) && (!c.id || el.getAttribute('id') === c.id)
    && c.cls.every((k) => el.classList.contains(k)) && c.attrs.every(([a, v]) => (v === null ? el.hasAttribute(a) : el.getAttribute(a) === v));
  const matchChain = (el, chain, scope, i = chain.length - 1) => {
    if (!matchC(el, chain[i].c, scope)) return false;
    if (i === 0) return true;
    if (chain[i].comb === '>') return !!el.parentNode && el.parentNode.nodeType === 1 && matchChain(el.parentNode, chain, scope, i - 1);
    for (let p = el.parentNode; p && p.nodeType === 1; p = p.parentNode) if (matchChain(p, chain, scope, i - 1)) return true;
    return false;
  };
  class MEl extends MNode {
    constructor(tag) {
      super(); this.nodeType = 1; this.localName = String(tag).toLowerCase(); this.tagName = this.localName.toUpperCase(); this.attrs = new Map(); this.childNodes = []; this.style = {};
      const self = this;
      this.dataset = new Proxy({}, {
        get: (_, k) => (typeof k === 'string' ? (self.getAttribute('data-' + kebab(k)) ?? undefined) : undefined),
        set: (_, k, v) => { self.setAttribute('data-' + kebab(k), v); return true; },
        deleteProperty: (_, k) => { self.removeAttribute('data-' + kebab(k)); return true; },
        has: (_, k) => self.hasAttribute('data-' + kebab(String(k))),
        ownKeys: () => [...self.attrs.keys()].filter((a) => a.startsWith('data-')).map(camel),
        getOwnPropertyDescriptor: (_, k) => (self.hasAttribute('data-' + kebab(String(k))) ? { enumerable: true, configurable: true, value: self.getAttribute('data-' + kebab(String(k))) } : undefined),
      });
      const cl = () => (self.getAttribute('class') || '').split(/\s+/).filter(Boolean);
      this.classList = {
        contains: (c) => cl().includes(c),
        add: (...cs) => { const s = cl(); let ch = false; for (const c of cs) if (!s.includes(c)) { s.push(c); ch = true; } if (ch) self.setAttribute('class', s.join(' ')); },
        remove: (...cs) => { const s = cl(); const n = s.filter((c) => !cs.includes(c)); if (n.length !== s.length) self.setAttribute('class', n.join(' ')); },
        toggle: (c, force) => { const has = cl().includes(c); const want = force === undefined ? !has : !!force; if (want && !has) self.classList.add(c); else if (!want && has) self.classList.remove(c); return want; },
      };
    }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    setAttribute(k, v) { this.attrs.set(k, String(v)); if (this.isConnected) W.writes++; }
    removeAttribute(k) { if (this.attrs.delete(k) && this.isConnected) W.writes++; }
    hasAttribute(k) { return this.attrs.has(k); }
    get className() { return this.getAttribute('class') || ''; } set className(v) { this.setAttribute('class', v); }
    get title() { return this.getAttribute('title') || ''; } set title(v) { this.setAttribute('title', v); }
    get id() { return this.getAttribute('id') || ''; } set id(v) { this.setAttribute('id', v); }
    get open() { return this.hasAttribute('open'); } set open(v) { if (v) this.setAttribute('open', ''); else this.removeAttribute('open'); }
    get content() { return this; } // <template>: its parsed children ARE the content here
    get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
    get firstElementChild() { return this.children[0] || null; }
    get firstChild() { return this.childNodes[0] || null; }
    cloneNode(deep) { const c = new MEl(this.localName); for (const [k, v] of this.attrs) c.attrs.set(k, v); if (deep) for (const n of this.childNodes) c.appendChild(n.cloneNode(true)); return c; }
    appendChild(n) { return this.insertBefore(n, null); }
    append(...ns) { for (const n of ns) this.appendChild(typeof n === 'string' ? new MText(n) : n); }
    prepend(...ns) { const f = this.firstChild; for (const n of ns) this.insertBefore(typeof n === 'string' ? new MText(n) : n, f); }
    insertBefore(n, ref) {
      if (n.nodeType === 11) { for (const c of [...n.childNodes]) this.insertBefore(c, ref); return n; }
      if (ref && ref.parentNode !== this) throw new Error('insertBefore: the reference is not a child');
      if (n.parentNode) n.parentNode.removeChild(n);
      const i = ref ? this.childNodes.indexOf(ref) : -1;
      if (i < 0) this.childNodes.push(n); else this.childNodes.splice(i, 0, n);
      n.parentNode = this; if (this.isConnected) W.writes++; return n;
    }
    removeChild(n) { const i = this.childNodes.indexOf(n); if (i < 0) throw new Error('removeChild: not a child'); const conn = this.isConnected; this.childNodes.splice(i, 1); n.parentNode = null; if (conn) W.writes++; return n; }
    get textContent() { return this.childNodes.map((n) => n.textContent).join(''); }
    set textContent(v) { for (const c of [...this.childNodes]) this.removeChild(c); if (v !== '' && v != null) this.appendChild(new MText(v)); }
    get innerHTML() { return this.childNodes.map((n) => n.outerHTML).join(''); }
    set innerHTML(h) { for (const c of [...this.childNodes]) this.removeChild(c); parseInto(this, String(h)); }
    get outerHTML() {
      const a = [...this.attrs].map(([k, v]) => ` ${k}="${escAttr(v)}"`).join('');
      return VOID.has(this.localName) ? `<${this.localName}${a}>` : `<${this.localName}${a}>${this.innerHTML}</${this.localName}>`;
    }
    insertAdjacentHTML(pos, html) {
      const box = new MEl('div'); parseInto(box, String(html));
      const nodes = [...box.childNodes];
      const p = pos.toLowerCase();
      if (p === 'beforeend') for (const n of nodes) this.appendChild(n);
      else if (p === 'afterbegin') { const f = this.firstChild; for (const n of nodes) this.insertBefore(n, f); }
      else if (p === 'beforebegin') for (const n of nodes) this.parentNode.insertBefore(n, this);
      else if (p === 'afterend') { const nx = this.nextSibling; for (const n of nodes) this.parentNode.insertBefore(n, nx); }
    }
    querySelectorAll(sel) { const chains = parseSel(sel), out = []; const walk = (el) => { for (const c of el.children) { if (chains.some((ch) => matchChain(c, ch, this))) out.push(c); walk(c); } }; walk(this); return out; }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    matches(sel) { return parseSel(sel).some((ch) => matchChain(this, ch, this)); }
    closest(sel) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) if (n.matches(sel)) return n; return null; }
    addEventListener() {} removeEventListener() {} focus() {} blur() {}
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  }
  function parseInto(parent, html) {
    const re = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w:-]*)\s*>|<([a-zA-Z][\w:-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>|([^<]+|<)/g;
    const stack = [parent]; let m;
    while ((m = re.exec(html))) {
      const top = stack[stack.length - 1];
      if (m[0].startsWith('<!--')) continue;
      if (m[1]) { const tag = m[1].toLowerCase(); for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName === tag) { stack.length = i; break; } continue; }
      if (m[2]) {
        const el = new MEl(m[2]);
        const ar = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g; let a;
        while ((a = ar.exec(m[3]))) el.attrs.set(a[1], decode(a[2] ?? a[3] ?? a[4] ?? ''));
        top.appendChild(el);
        if (!m[4] && !VOID.has(el.localName)) stack.push(el);
        continue;
      }
      top.appendChild(new MText(decode(m[5])));
    }
  }
  const ROOT = new MEl('html');
  const rafQ = [];
  const flushFrame = () => { const q = rafQ.splice(0); for (const f of q) f(performance.now()); return q.length; };
  const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
  const noop = () => {};
  const g = { document: { createElement: (t) => new MEl(t), createTextNode: (t) => new MText(t), createDocumentFragment: () => { const f = new MEl('#fragment'); f.nodeType = 11; return f; }, getElementById: () => null, body: ROOT, documentElement: ROOT, head: new MEl('head'), addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [], hidden: false },
    requestAnimationFrame: (f) => { rafQ.push(f); return rafQ.length; }, cancelAnimationFrame: noop, addEventListener: noop, removeEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }), getComputedStyle: () => ({ getPropertyValue: () => '' }), innerWidth: 1280, innerHeight: 800,
    location: { origin: 'http://test', href: 'http://test/', hostname: 'test', protocol: 'http:' }, localStorage: { getItem: () => null, setItem: noop, removeItem: noop } };
  for (const [k, v] of Object.entries(g)) { try { Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true }); } catch { } }
  if (!globalThis.window) globalThis.window = globalThis;
  if (!globalThis.CSS) globalThis.CSS = { escape: (s) => String(s).replace(/["\\]/g, '\\$&') };

  // ── the fixture: the REAL live order (tool_use → task_started with the CLI's `local_workflow`
  //    → the launch ack → task_progress), agent states in the CLI's OWN vocabulary
  //    (start / progress / done / error — measured on 8 production buffers: 161 progress,
  //    26 start, 253 done, 56 error, ZERO 'running') ──
  const TUID = 'toolu_wf_blink';
  const agent = (i, label, phaseIndex, state, tool, extra = {}) => ({ type: 'workflow_agent', index: i, label, phaseIndex, phaseTitle: phaseIndex ? 'Verify' : 'Build', agentId: 'ag' + i + 'x'.repeat(8), model: 'claude-fable-5-1', state, startedAt: 1790153970608, attempt: 1, lastToolName: tool, lastToolSummary: tool ? tool.toLowerCase() + ' …' : undefined, ...extra });
  const PHASES = [{ type: 'workflow_phase', index: 0, title: 'Build' }, { type: 'workflow_phase', index: 1, title: 'Verify' }];
  const TOOLS = ['Bash', 'Read', 'Grep', 'Edit'];
  // tick k (0-based) of the 30: agent 1 is STEADY `progress` all along (its chip must stay the
  // SAME node — the one whose pulse a swap restarts); agent 0 finishes at tick 10; agent 2
  // starts at 5 and fails at 25; agent 3 appears at 15 (a new chip, appended in place)
  const treeAt = (k) => [...PHASES,
    agent(0, 'build:core', 0, k < 10 ? 'progress' : 'done', TOOLS[k % 4]),
    agent(1, 'build:<ui>', 0, 'progress', TOOLS[(k + 1) % 4]),
    agent(2, 'verify:regress', 1, k < 5 ? 'start' : k < 25 ? 'progress' : 'error', k < 5 ? undefined : TOOLS[(k + 2) % 4]),
    ...(k >= 15 ? [agent(3, 'verify:money', 1, 'progress', TOOLS[(k + 3) % 4])] : []),
  ];
  const progress = (k) => ({ type: 'system', subtype: 'task_progress', task_id: 'wu9blink1', tool_use_id: TUID, description: 'blink', usage: { total_tokens: 1000 * (k + 1), tool_uses: k + 1, duration_ms: 60000 * (k + 1) }, last_tool_name: TOOLS[k % 4], workflow_progress: treeAt(k) });
  // what a card DRAWS, as the browser paints it (runs of whitespace collapse): the label row,
  // the live tree and the ✓ outcome line — never the reader's <details> open state
  const drawn = (el) => { const tu = el?.querySelector('.chat-tool-use'); if (!tu) return ''; const sums = tu.querySelectorAll(':scope > details.chat-diff > summary.chat-diff-summary');
    return [tu.querySelector(':scope > .chat-tool-label')?.outerHTML || '', tu.querySelector(':scope > .chat-wf-live')?.outerHTML || '', sums[sums.length - 1]?.outerHTML || ''].join('\n').replace(/\s+/g, ' '); };

  const drive = async (mod) => {
    W.writes = 0;
    const list = new MEl('div'); list.className = 'chat-message-list'; ROOT.appendChild(list);
    const renderers = new mod.ChatRenderers({ ws: null, sessionId: 's-wf', app: {}, backend: 'claude', compact: false, messageList: list });
    // the two per-element affordance installers are orthogonal to this path (the _swapMessageEl harness in test-worktree-userchan-ui stubs them the same way)
    renderers.addWrapToggles = () => {}; renderers.addOpenInEditorBtn = () => {};
    const bar = new mod.ChatStatusBar({ send() {} }, 's-wf', { backend: 'claude', getToolMsg: () => null, openSubagentViewer() {}, openInTempEditor() {} });
    bar._pollWorkflows = () => {}; // the ⛭ chip's /api/workflow poll — no server here
    const view = Object.assign(Object.create(mod.ChatView.prototype), {
      sessionId: 's-wf', _messages: [], _elements: new Map(), _renderers: renderers, _statusBar: bar, _messageList: list,
      _loadingHistory: false, _pinned: false, _disposed: false, _runExpanded: new Set(), _runStickyOpen: new Set(), _getSessionIds: () => ({ backend: 'claude' }),
    });
    const r = { view, list, bar, renderers, swaps: 0, patches: 0 };
    const realSwap = view._swapMessageEl;
    view._swapMessageEl = function (...a) { r.swaps++; return realSwap.apply(this, a); };
    const realPatch = view._patchWorkflowCard;
    if (typeof realPatch === 'function') view._patchWorkflowCard = function (...a) { r.patches++; return realPatch.apply(this, a); };
    const mm = createMessageManager('claude', 's-wf');
    mm.onOp((op0) => {
      const op = JSON.parse(JSON.stringify(op0)); // the websocket hop — every edit arrives as a NEW object
      if (op.op === 'create' && op.message?.role === 'tool') {
        view._messages.push(op.message);
        const el = renderers.renderToolMsg(op.message);
        if (el) { el.dataset.msgId = op.message.id; list.appendChild(el); view._elements.set(op.message.id, el); }
      } else if (op.op === 'create' && op.message) view._messages.push(op.message);
      else if (op.op === 'edit') view._onEditMessage(op.id, op.fields);
    });
    r.feed = (raw) => mm.processLive(raw);
    // ONE patch PASS: the patcher's own cadence (one pass per frame, at most one per 150 ms per
    // view) — wait for its timer to fire, then run the frame it queued
    r.pass = async () => { for (let i = 0; i < 40 && view._wfPatchTimer; i++) await sleep(10); if (view._wfPatchTimer) markTimedOut(true, 40 * 10, 'pass (the workflow patch timer done)'); return flushFrame(); };   // a wait that runs out says so (r1372; test-ci-gate §2p)
    r.cardId = () => view._messages.find((m) => m.content?.[0]?.toolCallId === TUID)?.id;
    r.card = () => view._elements.get(r.cardId());
    r.msg = () => view._messages.find((m) => m.id === r.cardId());
    r.fresh = () => r.renderers.renderToolMsg(JSON.parse(JSON.stringify(r.msg())));
    // a chip is found by its LABEL (its first text node) — the one fact both the pre-fix and the fixed markup carry
    r.chip = (label) => [...(r.card()?.querySelectorAll('.chat-wf-agent') || [])].find((c) => c.childNodes.find((n) => n.nodeType === 3)?.data === label) || null;
    await feedLaunch(r);
    return r;
  };
  const feedLaunch = async (r) => {
    r.feed({ type: 'assistant', message: { id: 'msg_wf', role: 'assistant', model: 'claude-fable-5-1', content: [{ type: 'tool_use', id: TUID, name: 'Workflow', input: { scriptPath: '/tmp/x/blink-wf.js' } }] }, uuid: 'a-wf', timestamp: new Date().toISOString() });
    r.feed({ type: 'system', subtype: 'task_started', task_id: 'wu9blink1', tool_use_id: TUID, task_type: 'local_workflow', description: 'blink', is_backgrounded: true });
    await r.pass();
    // the card is still the PENDING tool_call here: a fresh render draws nothing from taskInfo on it
    r.pendingDrawn = drawn(r.card()); r.pendingFresh = drawn(r.fresh()); r.pendingPatches = r.patches;
    r.feed({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: TUID, content: 'Workflow launched in background. Task ID: wu9blink1\nSummary: blink: the live card\nRun ID: wf_blink-1' }] }, uuid: 'r-wf', timestamp: new Date().toISOString() });
    r.feed(progress(0));
    await r.pass();
  };
  const liveOf = (el) => el?.querySelector('.chat-wf-live')?.outerHTML || '';

  const run = async (mod) => {
    const r = await drive(mod);
    const card0 = r.card(), chip1 = r.chip('build:<ui>'), dot1 = chip1?.querySelector('.chat-wf-dot');
    const launch = { chips: card0?.querySelectorAll('.chat-wf-agent').length || 0, runningChip: !!card0?.querySelector('.chat-task-status-chip'), live: liveOf(card0), pendingDrawn: r.pendingDrawn, pendingFresh: r.pendingFresh };
    const barChips0 = r.bar.element.children.slice(), barHtml0 = barChips0.map((el) => el.innerHTML);
    const script = card0?.querySelector('details'); if (script) script.open = true; // the reader opened the Script
    const swaps0 = r.swaps, patches0 = r.patches; let passes = 0;
    for (let k = 1; k <= 30; k++) { r.feed(progress(k)); if (k % 3 === 0) { await r.pass(); passes++; } }
    const after = { card: r.card(), chip1: r.chip('build:<ui>'), swaps: r.swaps - swaps0, passes, patches: r.patches - patches0, launch };
    after.inList = after.card === card0 && card0.parentNode === r.list;
    after.dot1 = after.chip1?.querySelector('.chat-wf-dot');
    after.scriptOpen = !!after.card?.querySelector('details')?.open;
    after.live = liveOf(after.card);
    after.fresh = liveOf(r.fresh());
    after.parity = after.live === after.fresh && after.live !== '';
    after.barSame = r.bar.element.children.length === barChips0.length && r.bar.element.children.every((el, i) => el === barChips0[i] && el.innerHTML === barHtml0[i]);
    after.barKeys = barChips0.map((el) => el.getAttribute('data-chip')).join(',');
    // a no-change update: the same tree again touches nothing (compare before writing)
    r.feed(progress(30)); await r.pass();
    const w0 = W.writes; r.feed(progress(30)); await r.pass();
    after.noChangeWrites = W.writes - w0;
    // the OUTCOME: a terminal notification is applied to the SAME card in ONE pass — the ⟳
    // running chip goes and the card draws exactly what a fresh render of the terminal
    // message draws
    const beforeEnd = r.card(), swapsBeforeEnd = r.swaps, patchesBeforeEnd = r.patches;
    const hadChip = !!beforeEnd?.querySelector('.chat-task-status-chip');
    r.feed({ type: 'system', subtype: 'task_notification', task_id: 'wu9blink1', tool_use_id: TUID, status: 'completed', summary: 'done' });
    await r.pass();
    after.end = { same: r.card() === beforeEnd && r.card()?.parentNode === r.list, swaps: r.swaps - swapsBeforeEnd, patches: r.patches - patchesBeforeEnd,
      chipGone: hadChip && !r.card()?.querySelector('.chat-task-status-chip'), drawn: drawn(r.card()), fresh: drawn(r.fresh()), scriptOpen: !!r.card()?.querySelector('details')?.open };
    return { r, card0, chip1, dot1, after };
  };

  const { r, card0, chip1, dot1, after } = await run(fixedMod);
  ok('the launch renders ONE Workflow card with the live tree (fixture sanity: 3 agents, the ⟳ running chip)', after.launch.chips === 3 && gateOf(after.launch.runningChip) && !!chip1, after.launch.live.slice(0, 200));
  ok('a PENDING Workflow tool_call is left alone by its task_started taskInfo edit — it draws exactly what a fresh render of it draws (no ⟳ chip, no tree: the pending card reads nothing from taskInfo)', r.pendingDrawn !== '' && r.pendingDrawn === r.pendingFresh && !/chat-task-status-chip|chat-wf-live/.test(r.pendingDrawn), `patched: ${r.pendingDrawn.slice(0, 300)}\n      fresh:   ${r.pendingFresh.slice(0, 300)}`);
  ok('(a) 30 task_progress edits leave the card the SAME element, still in the list, with ZERO swaps (pre-fix: one whole-card swap per edit)', gateOf(after.inList) && after.swaps === 0, JSON.stringify({ same: after.card === card0, inList: after.inList, swaps: after.swaps }));
  ok('(b) the chip that stayed live throughout is the SAME node, and so is its dot (an infinite animation restarts only on a new element) — drawn `running` from the CLI\'s `progress`', !!chip1 && after.chip1 === chip1 && after.dot1 === dot1 && chip1.getAttribute('data-state') === 'running', JSON.stringify({ sameChip: after.chip1 === chip1, sameDot: after.dot1 === dot1, state: chip1?.getAttribute('data-state') }));
  ok('(c) the patched tree is EXACTLY what a fresh render of the last edit draws (states, labels, last tools, the new chip, tally, usage)', verdictOf(after.parity), `patched: ${after.live.slice(0, 400)}\n      fresh:   ${after.fresh.slice(0, 400)}`);
  ok("(c) …the CLI's live words (start / progress) draw as the card's `running` — its pulse and the tally's running count exist in production (0 'running' among 496 real agent records)", gateOf(/data-state="done"[^>]*>(?:<[^>]*>)*build:core/.test(after.live)) && gateOf(/data-state="error"/.test(after.live)) && (after.live.match(/data-state="running"/g) || []).length === 2 && verdictOf(/1\/4 · 1 failed · 2 running/.test(after.live)), after.live.slice(0, 600));
  ok('(c) N edits inside one pass ⇒ ONE patch (coalesced per message id, one pass per frame / 150 ms): 30 edits over 10 passes = 10 patches', after.passes === 10 && after.patches === after.passes, JSON.stringify({ patches: after.patches, passes: after.passes }));
  ok('(c) a no-change update touches NOTHING in the document (compare before writing)', after.noChangeWrites === 0, `writes: ${after.noChangeWrites}`);
  ok("(c) the reader's opened Script <details> stays open across the run (a swap re-created it closed)", after.scriptOpen === true);
  ok('(d) the OUTCOME: a terminal task_notification is applied to the SAME card in ONE pass (0 swaps, 1 patch) — the ⟳ running chip is gone, the Script stays open', gateOf(after.end.same) && after.end.swaps === 0 && after.end.patches === 1 && gateOf(after.end.chipGone) && verdictOf(after.end.scriptOpen), JSON.stringify({ ...after.end, drawn: undefined, fresh: undefined }));
  ok('(d) …and the patched card draws exactly what a fresh render of the terminal message draws (the label row without the ⟳ chip, the tree, the ✓ line)', after.end.drawn === after.end.fresh && after.end.drawn !== '' && !/chat-task-status-chip/.test(after.end.drawn), `patched: ${after.end.drawn.slice(0, 500)}\n      fresh:   ${after.end.fresh.slice(0, 500)}`);
  ok(`the status bar side rebuilds nothing per progress: every chip (${after.barKeys}) is the same node with the same markup across the 30 edits (keyed since a3)`, gateOf(after.barSame) && gateOf(/tasks/.test(after.barKeys)) && !/\bwf\b/.test(after.barKeys));   // (lane mask-value-shape) the run rides the ONE «后台» door — no ⛭ chip of its own
  // ── A HELPER THAT WAITS FOR ITS OWN HELPERS, on the page (row B-939e): the REAL view, renderers and status bar over the made-up stream ──
  {
    const p = await drive(fixedMod);
    const HC = 'toolu_hw939', HT = 'aghw939';
    const sys = (subtype, extra) => ({ type: 'system', subtype, task_id: HT, tool_use_id: HC, ...extra });
    p.feed({ type: 'assistant', message: { id: 'm-hw', role: 'assistant', content: [{ type: 'tool_use', id: HC, name: 'Agent', input: { description: 'Survey the docs', prompt: 'x', run_in_background: true } }] } });
    p.feed(sys('task_started', { task_type: 'local_agent', description: 'Survey the docs', is_backgrounded: true }));
    p.feed({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: HC, content: [{ type: 'text', text: `Async agent launched successfully.\nagentId: ${HT} (internal)` }] }] } });
    const redraw = () => { const m = p.view._messages.find((x) => x.toolCallId === HC), was = p.view._elements.get(m.id), el = p.renderers.renderToolMsg(m); el.dataset.msgId = m.id; was.replaceWith(el); p.view._elements.set(m.id, el); };
    redraw();   // the result's own redraw (the view's swap needs a window; the card is the same markup)
    const card = () => p.view._elements.get(p.view._messages.find((x) => x.toolCallId === HC).id);
    const chipOf = () => card().querySelector('.chat-task-status-chip')?.textContent || '', lineOf = () => card().querySelector('.chat-agent-live-count')?.textContent || '';
    const door = () => p.bar.element.querySelector('[data-chip="tasks"]')?.textContent || '';
    p.view._onSubagentMessage(HC, { message: { content: [{ type: 'text', text: 'I start two helpers' }] } });
    p.bar.setBackgroundTasks([{ id: HT, type: 'agent', description: 'Survey the docs' }, { id: 'inner', type: 'agent', description: 'an inner helper' }]);
    const runs = { chip: chipOf(), line: lineOf(), door: door() };
    // the program's order: the set lets it go, its patch says completed — the row falls into «recently finished» — then the marked word
    p.bar.setBackgroundTasks([{ id: 'inner', type: 'agent', description: 'an inner helper' }]);
    p.feed({ type: 'system', subtype: 'task_updated', task_id: HT, patch: { status: 'completed' } });
    const between = { line: lineOf(), done: (p.bar._doneTasks || []).map((x) => x.toolCallId) };
    p.feed(sys('task_notification', { status: 'completed', summary: 'two helpers of mine are at work', waiting_on_agents: true }));
    const waits = { chip: chipOf(), title: card().querySelector('.chat-task-status-chip')?.getAttribute('title') || '', line: lineOf(), door: door(), done: (p.bar._doneTasks || []).map((x) => x.toolCallId), frozen: card().querySelector('.chat-agent-live-status')?.classList.contains('chat-agent-status-done') };
    p.view._onSubagentMessage(HC, { message: { content: [{ type: 'text', text: 'its last record, read a moment late' }] } });
    const late = lineOf();
    p.feed(sys('task_started', { task_type: 'local_agent', description: 'Survey the docs', is_backgrounded: true }));
    const back = { chip: chipOf(), line: lineOf() };
    p.feed(sys('task_notification', { status: 'completed', summary: 'done' }));
    const end = { chip: chipOf(), line: lineOf(), done: (p.bar._doneTasks || []).map((x) => x.toolCallId) };
    ok('B-939e (page) the premise: while it works the chip says running, the line «responding»; its own patch a moment later freezes the line and lays its row under «recently finished»', runs.chip === '⟳ running' && gateOf(/1 messages • responding$/.test(runs.line)) && gateOf(/finished$/.test(between.line)) && between.done.join() === HC, JSON.stringify({ runs, between }));
    ok('B-939e (page) THE FINDING: the marked word opens the card again — the chip and the line say it waits for its own helpers, the chip\'s title that it is not finished, and no row says it finished', waits.chip === '⟳ waits for its own helpers' && gateOf(/It is not finished yet\.$/.test(waits.title)) && gateOf(/1 messages • waits for its own helpers$/.test(waits.line)) && waits.frozen === false && waits.done.length === 0, JSON.stringify(waits));
    ok('B-939e (page) a record of its log that comes a moment late does not say «responding»', verdictOf(/2 messages • waits for its own helpers$/.test(late)), late);
    ok('B-939e (page) the count of what runs is the same while it waits, though the harness\'s own set no longer names it', runs.door !== '' && waits.door === runs.door && verdictOf(/3$/.test(waits.door)), JSON.stringify([runs.door, waits.door]));
    ok('B-939e (page) it goes on: running again, no old word on its line; then its real end', back.chip === '⟳ running' && gateOf(/^2 messages$/.test(back.line)) && end.chip === '' && gateOf(/finished$/.test(end.line)) && end.done.join() === HC, JSON.stringify({ back, end }));
  }
  // XSS: agent-authored strings reach the tree through BOTH paths — a NEW chip / phase is built from the
  // escaped markup, an EXISTING chip's label / tool is replaced in place — and neither parses a tag
  {
    const EVIL = '<img src=x onerror=alert(1)>';
    const msgX = r.msg();
    const tiX = JSON.parse(JSON.stringify(msgX.taskInfo));
    tiX.workflow.agents[0].label = EVIL; tiX.workflow.agents[1].lastToolName = EVIL;
    tiX.workflow.agents.push({ index: 9, label: EVIL, phaseIndex: 7, phaseTitle: EVIL, agentId: 'evil', state: 'progress', lastToolName: EVIL });
    msgX.taskInfo = tiX;
    const chip0 = r.card().querySelector('.chat-wf-agent');
    const w0 = W.writes;
    r.view._patchWorkflowCard(r.cardId());
    const liveX = r.card().querySelector('.chat-wf-live');
    ok('XSS: a hostile label / tool / phase title arriving by patch — in place AND as a new chip / phase — never becomes a tag', W.writes > w0 && !!liveX && liveX.querySelectorAll('img').length === 0 && (liveX.textContent.split(EVIL).length - 1) >= 4 && r.card().querySelector('.chat-wf-agent') === chip0 && liveOf(r.card()) === liveOf(r.fresh()), liveOf(r.card()).slice(0, 300));
  }

  // THE NEGATIVE CONTROL, run through the SAME drive: the pre-fix branch swaps the card on every
  // progress tick — (a) and (b) above must FAIL there, or they measure nothing
  {
    const c = await run(preFixMod);
    ok('NEGATIVE CONTROL (pre-fix branch): the same 30 edits replace the card 30 times and re-create the steady chip and its dot — (a)/(b) fail on the old code, so they measure the fix', c.after.swaps === 30 && !c.after.inList && c.after.chip1 !== c.chip1 && c.after.dot1 !== c.dot1 && c.after.patches === 0, JSON.stringify({ swaps: c.after.swaps, inList: c.after.inList, patches: c.after.patches }));
    ok("NEGATIVE CONTROL: …and the reader's opened Script <details> is shut by the swap (the owner's 'as if it refreshes')", c.after.scriptOpen === false);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
