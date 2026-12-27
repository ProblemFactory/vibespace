#!/usr/bin/env node
// B-60a0 U2 (主开发 r12985 / r12997 / r13004, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — THE ANTIGRAVITY WRAPPER's PART.
// Gate row `test-agy-jump`, fast. The REAL data/bin/agy-wrapper.js over the fake agy (scripts/fixtures/antigravity-agy), each leg in its
// own folder, the legs side by side; every order is placed by a gate file the leg writes (never a margin of seconds). Antigravity takes
// no message into a running turn, so every level that acts STOPS the running turn and runs the message first, as a new turn:
//   gap  — at the first step close after which nothing of the turn is open (a tool step, a text block, a sub card of the turn), at once
//          where nothing is open (the notice says the stream shows no thinking)
//   now  — at once by the press's own close, the queue KEPT
//   kill — at once by the one kill road (src/jump-kill.js): what the CLI started listed first, the CLI ended by its handle, the listed
//          ones by identity; agy starts again on the same conversation, the message first
// An idle wrapper runs the message as the wake it is. Each law with its RED: a mutant copy of the wrapper (scripts/mutant-copy.mjs).
// THE KILL LAW IN THIS SUITE: a wrapper is ended by its handle (endChild); a process it started is ended only by its identity read while
// the kernel lists it as that wrapper's child (endId) — never a bare number, never a group.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { idOf, endId, endChild, PI } from './lib/ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 900))); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(20); return fn(); };
const kids = [], ids = [];   // ids: identities read while the kernel listed each as a child of a process this suite holds
process.on('exit', () => {
  for (const k of kids) endChild(k, 'SIGKILL');   // by its handle, only while it runs
  for (const id of ids) endId(id, 'SIGKILL');     // only while its start reads the same
});
const kidsOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).map(Number).filter((n) => n > 1); } catch { return []; } };
const hold = (holderPid, pid) => { if (holderPid && kidsOf(holderPid).includes(Number(pid))) { const id = idOf(pid); if (id) { ids.push(id); return id; } } return null; };
const ROOT = scratch('agy-jump');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('agy-jump', REPO);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const WRAPPER = path.join(REPO, 'data/bin/agy-wrapper.js'), AGY = path.join(REPO, 'scripts/fixtures/antigravity-agy');
const env0 = (() => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(VIBESPACE_|ACP_WEBUI_|AGY_|CODEX_WEBUI_|CLAUDE_CODE_|CLAUDE_WEBUI_)/.test(k)) delete e[k]; return { ...e, VIBESPACE_SKIP_AGENT_HOOKS: '1' }; })();
const recOf = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };

/** ONE WRAPPER in its own folder: its records (its stdout), the fake agy's log split by process, its gate files */
function start(tag, { script = WRAPPER, env = {}, args = [] } = {}) {
  const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
  const id = 'sess-' + tag, meta = path.join(d, id + '.json'), buf = path.join(d, id + '.buf'), stub = path.join(d, 'stub.log');
  const k = spawn(process.execPath, [script, buf, meta, AGY, ...args], { cwd: d, stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...env0, HOME: d, AGY_WEBUI_CWD: d, AGY_WEBUI_BACKEND: 'antigravity', AGY_WEBUI_AUTH_GRACE_MS: '400', AGY_WEBUI_END_KILL_MS: '1000', AGY_STUB_LOG: stub, AGY_STUB_STEP_GATE: path.join(d, 'gate'), AGY_STUB_EOF_MARK: path.join(d, 'eof'), ...env } });
  kids.push(k);
  const recs = []; let out = '';
  k.stdout.setEncoding('utf8');
  k.stdout.on('data', (c) => { out += c; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { const r = JSON.parse(l); if (r && r.type === 'acp') recs.push(r); } catch { } } });
  const lines = () => { try { return fs.readFileSync(stub, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { return []; } };
  /** the fake agy's processes in start order: { argv, stdin: [the text of each user line], sigterm, grandchild } */
  const procs = () => { const out2 = []; for (const x of lines()) { if (Array.isArray(x.argv) && x.argv.includes('--version')) continue; if (Array.isArray(x.argv)) out2.push({ argv: x.argv, stdin: [], sigterm: false, grandchild: null }); else if (out2.length) { const p = out2[out2.length - 1]; if (typeof x.stdin === 'string') { try { p.stdin.push(String(JSON.parse(x.stdin).message.content)); } catch { } } if (x.sigterm) p.sigterm = true; if (x.grandchild) p.grandchild = x.grandchild; } } return out2; };   // the boot's `agy --version` is no turn's process
  const w = {
    d, k, recs, meta, procs,
    send: (o) => k.stdin.write(JSON.stringify(o) + '\n'),
    gate: (suffix = '') => fs.writeFileSync(path.join(d, 'gate' + suffix), ''),
    rec: (pred) => recs.find(pred), idx: (pred) => recs.findIndex(pred),
    ready: async () => { const r = await until(() => { const m = recOf(meta); return !!(m && Number(m.childPid) > 1 && recs.some((x) => x.kind === 'session' || x.kind === 'config')); }, 8000); const m = recOf(meta) || {}; hold(k.pid, m.childPid); return r; },
    holdChild: () => { const m = recOf(meta) || {}; return hold(k.pid, m.childPid); },
    end: async () => { endChild(k, 'SIGTERM'); await until(() => k.exitCode !== null || k.signalCode !== null, 6000); },
  };
  return w;
}
const FROM = 'alpha · crew';
const frame = (level, text = 'please look at the build output', jumpId = 'agent-groups:g-00000001:gm-1') => ({ type: 'peer-message', text, fromName: FROM, cardText: null, kind: 'peer', jump: level, jumpId });
const pr = (w) => w.rec((r) => r.kind === 'peer_result' && r.jump);
const jnotice = (w) => w.rec((r) => r.kind === 'notice' && r.noticeKind === 'jump');
/** r13239 (9): THE FENCE — what is asked now is answered after every record the wrapper wrote before it (its stdout keeps the order). The answer carries the question's own number (主开发 r18231): a list of the queue
 *  that was on its way already looks like the answer to a resync, and the scene then read what it was there to wait for too early. `read-permission-rules`: answered at once, on the same road, and it moves nothing */
let fences = 0;
const fence = async (w) => { const requestId = `fence-${++fences}`; w.send({ type: 'read-permission-rules', requestId }); if (!await until(() => w.recs.some((r) => r.kind === 'permission_rules' && r.requestId === requestId), 8000)) throw new Error(`NOT FORMED: the wrapper did not answer ${requestId}`); };
const toolOpen = (r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call';
const results = (w) => w.recs.filter((r) => r.kind === 'jump_result');
/** …and its control, laid out without a wrapper: a list of the queue lands as the fence is asked, then the notice, then the answer. `by`: the fence → was the notice read? */
const laidOut = async (by) => { const recs = [], w = { recs, rec: (p) => recs.find(p), send: (o) => { recs.push({ kind: 'queue_changed' }); setTimeout(() => recs.push({ kind: 'notice', noticeKind: 'jump' }, { kind: 'permission_rules', requestId: o.requestId }), 40); } }; await by(w); return !!jnotice(w); };
const byCount = async (w) => { const lists = () => w.recs.filter((r) => r.kind === 'queue_changed').length, n = lists(); w.send({ type: 'queue-resync' }); await until(() => lists() > n, 3000); };   // (as it was)
const HEAD = (level) => `[jump · ${level} · from ${FROM}: your running turn was stopped; what it did stays]`;
const AGYSRC = read('data/bin/agy-wrapper.js');
const mut = (from, to, tag) => M.write('data/bin/agy-wrapper.js', editAnchor(AGYSRC, from, to, 'data/bin/agy-wrapper.js'), tag);

// ── the legs: each starts its wrapper, places its scene by its gates, returns its facts (asserted below) ──
async function legAdvert(tag, script) {
  const w = start(tag, { script }); await w.ready();
  const m = recOf(w.meta) || {}; await w.end();
  return { levels: m.caps && m.caps.jumpLevels };
}
/** a gap while ONE step is open (`knob`: gatetool | gatetext); full = the gate written and the stop read */
async function legGapOpen(tag, knob, script, full = true) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: `please ${knob} now`, msgId: 'u-1' });
  const opened = knob === 'gatetool' ? (r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call' && r.update.title === 'run_command'
    : (r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'agent_message_chunk' && /Working it out/.test(JSON.stringify(r.update.content));
  await until(() => !!w.rec(opened), 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const answer = pr(w) && pr(w).jump, procsAtAnswer = w.procs().length;
  if (!full) { const n = !!jnotice(w); w.gate(); await w.end(); return { answer, procsAtAnswer, noticeAtAnswer: n }; }
  w.holdChild();
  w.gate();
  await until(() => w.procs().length >= 2 && w.procs()[1].stdin.length >= 1, 8000);
  // B10's read waits for what could follow: the jump's own turn ended and nothing left queued (a re-run would be written before that)
  await until(() => { const m = recOf(w.meta) || {}; return w.recs.filter((r) => r.kind === 'prompt_end').length >= 2 && m.streaming === false && !(m.queue || []).length; }, 8000);
  const closed = knob === 'gatetool' ? (r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call_update' && r.update.status === 'completed'
    : (r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'agent_message_chunk' && /done\./.test(JSON.stringify(r.update.content));
  const facts = { answer, procsAtAnswer, closeAt: w.idx(closed), noticeAt: w.idx((r) => r.kind === 'notice' && r.noticeKind === 'jump'), notice: jnotice(w) && jnotice(w).jump, result: w.rec((r) => r.kind === 'jump_result'), procs: w.procs().map((p) => ({ argv: p.argv.join(' '), stdin: p.stdin.map((s) => s.slice(0, 200)) })) };
  await w.end();
  return facts;
}
/** a gap while only a SUB CARD of the turn is open (a spawn row still looked for: no store here), nothing of the stream open. The notice and the jump_result are TWO records: the scene waits for each (主开发 r18231:
 *  it read the second the moment it had the first, and was red under load); `resultAtNotice` = the second was there already */
async function legGapSub(tag, script) {
  const w = start(tag, { script, env: { AGY_WEBUI_SUB_LOOK_MS: '1000', AGY_WEBUI_SUB_TAIL_MS: '200' } }); await w.ready();
  w.send({ type: 'chat-input', text: 'please start a subagent and then pause between parts', msgId: 'u-1' });
  await until(() => !!w.rec((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'agent_message_chunk' && /First part/.test(JSON.stringify(r.update.content))), 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const answer = pr(w) && pr(w).jump, noticeAtAnswer = !!jnotice(w);
  await until(() => !!jnotice(w), 6000);   // the spawn's look ends (1 s): the sub tail's tick asks the waiting gap again
  const resultAtNotice = results(w).length > 0; fs.writeFileSync(path.join(w.d, 'late'), '');   // (a copy holds its second record back until now)
  if (answer && answer.did === 'waits') await until(() => results(w).length > 0, 6000);   // (a gap that never waited has none: its answer said it)
  const facts = { answer, noticeAtAnswer, resultAtNotice, notice: jnotice(w) && jnotice(w).jump, result: results(w)[0] };
  w.gate(); await w.end();
  return facts;
}
/** a gap while NOTHING is open (the turn held between two steps) */
async function legGapBetween(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please pause between parts', msgId: 'u-1' });
  await until(() => !!w.rec((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'agent_message_chunk' && /First part/.test(JSON.stringify(r.update.content))), 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const facts = { answer: pr(w) && pr(w).jump, notice: jnotice(w) && jnotice(w).jump };
  w.gate(); await w.end();
  return facts;
}
/** two steps open together: no stop at the first close while the second is open */
async function legGapOverlap(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please overlap two steps', msgId: 'u-1' });
  await until(() => w.recs.filter((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call').length >= 2, 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const answer = pr(w) && pr(w).jump;
  const done = () => w.recs.filter((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call_update' && r.update.status === 'completed').length;
  w.gate();
  await until(() => done() >= 1, 5000);
  await fence(w);   // r13239 (9): every record of the first close's own handler comes before the answer to what is asked after it (the green and its red alike)
  const afterFirst = { notice: !!jnotice(w), procs: w.procs().length };
  w.holdChild();
  w.gate('.2');
  await until(() => !!jnotice(w), 5000);
  const facts = { answer, afterFirst, notice: jnotice(w) && jnotice(w).jump, secondCloseAt: w.recs.map((r, i) => [r, i]).filter(([r]) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call_update' && r.update.status === 'completed').map(([, i]) => i)[1], noticeAt: w.idx((r) => r.kind === 'notice' && r.noticeKind === 'jump') };
  await w.end();
  return facts;
}
/** r13239 (8): a gap waiting on a step that ends by a state that is no close (CANCELLED): the turn ends first — «ran-after», once */
async function legRanAfter(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please gatecancel now', msgId: 'u-1' });
  await until(() => !!w.rec(toolOpen), 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const answer = pr(w) && pr(w).jump;
  w.gate();
  await until(() => (w.procs()[0] || { stdin: [] }).stdin.length >= 2, 6000);   // the gap's message runs right after the turn
  await fence(w);
  const facts = { answer, results: results(w).map((r) => r.did), notice: !!jnotice(w), procs: w.procs().map((p) => ({ stdin: p.stdin.map((s) => s.slice(0, 160)) })) };
  await w.end();
  return facts;
}
/** r13239 (8): a Stop, or the wrapper's own exit, while a gap waits: «lost», once, the message handed back — never «ran-after» too */
async function legGapLeft(tag, script, how) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please gatetool now', msgId: 'u-1' });
  await until(() => !!w.rec(toolOpen), 6000);
  w.send(frame('gap'));
  await until(() => !!pr(w), 5000);
  const answer = pr(w) && pr(w).jump;
  if (how === 'stop') {
    w.holdChild();
    w.send({ type: 'interrupt' });
    await until(() => w.recs.some((r) => r.kind === 'peer_result' && r.ok === false), 5000);
    await fence(w);
  } else {
    await w.end();
    await until(() => w.k.stdout.readableEnded, 3000);   // every record the exit wrote is read
  }
  const facts = { answer, results: results(w).map((r) => r.did), back: w.recs.filter((r) => r.kind === 'peer_result' && r.ok === false).map((r) => ({ text: r.text, reason: r.reason })) };
  if (how === 'stop') { w.gate(); await w.end(); }
  return facts;
}
/** r13239 (8): a gap waiting when a «now» arrives: the now's stop serves it too — said «stopped», once */
async function legGapThenNow(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please gatetool now', msgId: 'u-1' });
  await until(() => !!w.rec(toolOpen), 6000);
  w.send(frame('gap', 'the gap first', 'agent-groups:g-00000001:gm-1'));
  await until(() => !!pr(w), 5000);
  w.holdChild();
  w.send(frame('now', 'then a now', 'agent-groups:g-00000001:gm-2'));
  await until(() => w.recs.filter((r) => r.kind === 'peer_result' && r.jump).length >= 2, 5000);
  await until(() => w.procs().length >= 2 && w.procs()[1].stdin.length >= 2, 8000);
  await fence(w);
  const facts = { results: results(w).map((r) => ({ jumpId: r.jumpId, did: r.did })), procs: w.procs().map((p) => ({ stdin: p.stdin.map((s) => s.slice(0, 160)) })) };
  w.gate(); await w.end();
  return facts;
}
/** r13239 (7): two «now» in a row, the second while the first's restart is in flight (the old process slow to exit): arrival order */
async function legTwoNows(tag, script) {
  const w = start(tag, { script, env: { AGY_STUB_EXIT_DELAY_MS: '1500', AGY_WEBUI_END_KILL_MS: '3000' } }); await w.ready();
  w.send({ type: 'chat-input', text: 'please gatetool now', msgId: 'u-1' });
  await until(() => !!w.rec(toolOpen), 6000);
  w.holdChild();
  w.send(frame('now', 'the first now', 'agent-groups:g-00000001:gm-1'));
  await until(() => !!pr(w), 5000);
  const inFlight = w.procs().length === 1;   // the restart in flight: no new process yet
  w.send(frame('now', 'the second now', 'agent-groups:g-00000001:gm-2'));
  await until(() => w.procs().length >= 2 && w.procs()[1].stdin.length >= 2, 9000);
  const facts = { inFlight, second: w.procs()[1] ? w.procs()[1].stdin.map((s) => s.slice(0, 160)) : [] };
  w.gate(); await w.end();
  return facts;
}
/** «now» with a person's line queued behind the running turn: the press's close, the queue kept, the jump first */
async function legNow(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send({ type: 'chat-input', text: 'please gatetool now', msgId: 'u-1' });
  await until(() => !!w.rec((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call'), 6000);
  w.send({ type: 'chat-input', text: 'and a second line please', msgId: 'u-2' });
  await until(() => !!w.rec((r) => r.kind === 'queued_input'), 4000);
  w.holdChild();
  w.send(frame('now'));
  await until(() => !!pr(w), 5000);
  await until(() => w.procs().length >= 2 && w.procs()[1].stdin.length >= 1, 8000);
  await until(() => w.recs.filter((r) => r.kind === 'prompt_end').length >= 2, 5000);   // the stopped turn's end, then the jump's own
  await until(() => w.procs()[1].stdin.length >= 2, 4000);
  const facts = { answer: pr(w) && pr(w).jump, eof: fs.existsSync(path.join(w.d, 'eof')), dropped: !!w.rec((r) => r.kind === 'queue_dropped'), notice: jnotice(w) && jnotice(w).jump, procs: w.procs().map((p) => ({ argv: p.argv.join(' '), stdin: p.stdin.map((s) => s.slice(0, 200)) })) };
  w.gate(); await w.end();
  return facts;
}
/** «kill» on a CLI that ignores SIGTERM and has started a grandchild */
async function legKill(tag, script, deaf = true) {
  const w = start(tag, { script, env: deaf ? { AGY_STUB_TERM_DEAF: '1' } : {} }); await w.ready();
  const conv = () => (w.rec((r) => r.kind === 'session' && r.sessionId) || {}).sessionId || null;
  w.send({ type: 'chat-input', text: 'please descend now', msgId: 'u-1' });
  await until(() => !!w.rec((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call') && w.procs()[0] && w.procs()[0].grandchild, 6000);
  const old = recOf(w.meta) || {}, oldPid = Number(old.childPid), g = w.procs()[0].grandchild;
  const gid = hold(oldPid, g);   // the grandchild's identity, read while the kernel lists it as the old CLI's child
  w.holdChild();
  w.send(frame('kill'));
  await until(() => !!pr(w), 5000);
  await until(() => w.procs().length >= 2 && w.procs()[1].stdin.length >= 1, 8000);
  await until(() => { const m = recOf(w.meta) || {}; return !!(m.cliEnd && Number(m.cliEnd.pid) === oldPid); }, 3000);
  const ce = (recOf(w.meta) || {}).cliEnd || null;
  await until(() => !gid || PI.aliveIdentity(gid) !== true, 2000);   // a zombie or gone reads «not that running process»
  const facts = {
    answer: pr(w) && pr(w).jump, notice: jnotice(w) && jnotice(w).jump, sigterm: w.procs()[0].sigterm, eof: fs.existsSync(path.join(w.d, 'eof')),   // the press's road closes stdin first (its EOF mark); the kill road closes nothing before its signal
    oldEnd: ce && Number(ce.pid) === oldPid ? ce.signal : null,
    grandchildSame: gid ? PI.aliveIdentity(gid) === true : null,
    wrapperRuns: w.k.exitCode === null && w.k.signalCode === null, conv: conv(),
    procs: w.procs().map((p) => ({ argv: p.argv.join(' '), stdin: p.stdin.map((s) => s.slice(0, 200)) })),
  };
  w.gate(); await w.end();
  return facts;
}
/** an idle wrapper: the jump runs as the wake it is, nothing restarted */
async function legIdle(tag, script) {
  const w = start(tag, { script }); await w.ready();
  w.send(frame('now', 'a quick question'));
  await until(() => !!pr(w), 5000);
  await until(() => (w.procs()[0] || { stdin: [] }).stdin.length >= 1, 4000);
  const facts = { answer: pr(w) && pr(w).jump, mode: pr(w) && pr(w).mode, procs: w.procs().map((p) => ({ stdin: p.stdin.map((s) => s.slice(0, 200)) })), notice: !!jnotice(w) };
  await w.end();
  return facts;
}
/** B11 (主开发 r13016 (4)): a jump into a person's line still in its waits — the stand-in agy silent at its start (it stalls before its
 *  init: AGY_STUB_RESTART_STALL_MS with a --conversation), the wrapper's sign-in grace long (AGY_WEBUI_AUTH_GRACE_MS): the line waits */
async function legWaits(tag, script) {
  const w = start(tag, { script, env: { AGY_WEBUI_AUTH_GRACE_MS: '8000', AGY_STUB_RESTART_STALL_MS: '1500' }, args: ['--conversation', '0b11b11b-1111-4000-8000-00000000b011'] });
  await until(() => { const m = recOf(w.meta); return !!(m && Number(m.childPid) > 1); }, 6000);
  w.holdChild();
  w.send({ type: 'chat-input', text: 'first line from the person', msgId: 'u-1' });
  await until(() => !!w.rec((r) => r.kind === 'user' && r.msgId === 'u-1'), 3000);
  const startedBefore = !!w.rec((r) => r.kind === 'prompt_start');   // the line is in its waits: nothing written yet
  w.send(frame('now'));
  await until(() => !!pr(w), 4000);
  await until(() => (w.procs()[0] || { stdin: [] }).stdin.length >= 2, 5000);
  await fence(w);   // what the stand-in read stands in its file, what the wrapper said comes by its stdout: two roads
  const facts = { startedBefore, answer: pr(w) && pr(w).jump, mode: pr(w) && pr(w).mode, stdin: ((w.procs()[0] || {}).stdin || []).map((s) => s.slice(0, 160)), steeredOver: w.recs.filter((r) => r.kind === 'not_written' && r.why === 'steered-over').length, notice: !!jnotice(w) };
  await w.end();
  return facts;
}
/** «now» while a sub card of the turn is open (主开发 r13264, MEASURED on CLI 1.5.32: the sub-agent runs inside the CLI process and ends
 *  with it). The stand-in speaks what the CLI said at the signal: «error: interrupted» on stderr and a result ERROR, then it ends. */
async function legSubsClause(tag, script) {
  const w = start(tag, { script, env: { AGY_STUB_SIGTERM_RESULT: '1' } }); await w.ready();
  w.send({ type: 'chat-input', text: 'please start a subagent then gatetool', msgId: 'u-1' });
  await until(() => w.recs.filter((r) => r.kind === 'update' && r.update && r.update.sessionUpdate === 'tool_call').length >= 2, 6000);
  w.holdChild();
  w.send(frame('now'));
  await until(() => !!jnotice(w), 5000);
  const wlog = () => { try { return fs.readFileSync(path.join(w.d, 'agy-wrapper.log'), 'utf8'); } catch { return ''; } };
  const heard = () => wlog().includes('[stderr] error: interrupted') && wlog().includes("the stopped agy's result ignored (it was asked to stop): ERROR — interrupted");
  await until(() => heard() && w.procs().length >= 2 && w.procs()[1].stdin.length >= 1, 8000);
  await until(() => w.recs.filter((r) => r.kind === 'prompt_end').length >= 2, 5000);   // the stopped turn's end, then the jump's own
  const facts = { notice: jnotice(w) && jnotice(w).jump, text: jnotice(w) && jnotice(w).text, heard: heard(), errors: w.recs.filter((r) => r.kind === 'notice' && r.level === 'error').map((r) => r.text),
    first: String((w.procs()[1] || { stdin: [] }).stdin[0] || '').slice(0, 300), procs: w.procs().length };
  w.gate(); await w.end();
  return facts;
}

try {
  // the red copies, each the one named edit
  const R = {
    noAdvert: mut('peerAsk: true, jumpLevels: JUMP_LEVELS_SERVED, ', 'peerAsk: true, ', 'no-advert'),
    atOnce: mut('    if (waitingGaps.length || open.length || subsN) {', '    if (false) {', 'gap-at-once'),
    toolsOnly: mut("  if (st === 'ACTIVE') { if (!openSteps.has(key) && !closedSteps.has(key)) openSteps.set(key, { kind, since: Date.now() }); return null; }",
      "  if (st === 'ACTIVE') { if (kind === 'tool' && !openSteps.has(key) && !closedSteps.has(key)) openSteps.set(key, { kind, since: Date.now() }); return null; }", 'ledger-tools-only'),
    apart: mut("  for (const g of how === 'close' || how === 'sub' ? [pj, ...served] : served) record('jump_result',", "  for (const g of how === 'close' || how === 'sub' ? [pj, ...served] : served) (function late(...a) { if (fs.existsSync('late')) record(...a); else setTimeout(late, 20, ...a); })('jump_result',", 'result-behind-the-notice'),
    subBlind: mut('    const open = [...openSteps.values()].sort((a, b) => a.since - b.since), subsN = subCardsOpen(mine.id);', '    const open = [...openSteps.values()].sort((a, b) => a.since - b.since), subsN = 0;', 'gap-sub-blind'),
    waitsForNothing: mut("    actJump(pj, 'once');\n    answer('queued', { did: 'stopped' });", "    waitingGaps.push(pj);\n    answer('queued', { did: 'waits', step: null });", 'gap-waits-for-nothing'),
    anyClose: mut('  if (!mine || !mine.dispatched || restarting || openSteps.size || subCardsOpen(mine.id)) return;', '  if (!mine || !mine.dispatched || restarting) return;', 'gap-any-close'),
    stopClear: mut('  placeJump(entry, true);\n  const served =', '  promptQueue.splice(0, promptQueue.length);\n  placeJump(entry, true);\n  const served =', 'now-clears-queue'),
    killFirst: mut('    kill.result = JK.killWithDescendants(old, { PI, log });', "    try { old.kill('SIGKILL'); } catch { }\n    kill.result = { killed: true, listed: 0, ended: 0, stale: 0, refused: 0, noList: false, cut: false };", 'kill-no-descendants'),
    termFirst: mut('  if (kill) {\n    kill.result = JK.killWithDescendants(old, { PI, log });', "  if (false) {\n    kill.result = JK.killWithDescendants(old, { PI, log });", 'kill-press-road'),
    rerun: mut("  stopRunningTurn('jump', pj.entry.id, { now: pj.level === 'now', kill });", "  if (typeof mine.text === 'string') promptQueue.splice(1, 0, { id: 'q-rerun', ts: Date.now(), text: mine.text, opts: {} });\n  stopRunningTurn('jump', pj.entry.id, { now: pj.level === 'now', kill });", 'rerun-stopped-turn'),
    idleRestart: mut('    if (!mine && !restarting && child && !shuttingDown) {   // idle: a turn now, as any peer frame — the level unused', '    if (false) {', 'idle-restarts'),
    // r13264: the base's form — the sub card count read at the act and the clause «may go on by itself» said in the notice
    subsSaid: M.write('data/bin/agy-wrapper.js', [
      ["  const kill = pj.level === 'kill' ? {} : null;\n", "  const subsAtAct = pj.level === 'gap' ? 0 : subCardsOpen(mine.id);\n  const kill = pj.level === 'kill' ? {} : null;\n"],
      ["once: how === 'once', noList: !!(k && k.noList) };", "once: how === 'once', subs: subsAtAct, noList: !!(k && k.noList) };"],
      ['  if (j.noList) parts.push(', "  if (j.subs > 0) parts.push(j.subs === 1 ? '1 sub-agent of the stopped turn may go on by itself.' : `${j.subs} sub-agents of the stopped turn may go on by themselves.`);\n  if (j.noList) parts.push("],
    ].reduce((s, [a, b]) => editAnchor(s, a, b, 'data/bin/agy-wrapper.js'), AGYSRC), 'subs-said'),
    waitsDropped: mut("    if (mine && !mine.dispatched) stopRunningTurn('jump', entry.id);", "    if (mine && !mine.dispatched) markCancelled(mine, 'stop');", 'waits-dropped'),
    noRanAfter: mut('  if (waitingGaps.length && !childEnding && !shuttingDown) gapsRanAfter();', '  if (false) gapsRanAfter();', 'no-ran-after'),
    leftUnsaid: mut('  jumpLeft(entry, why);', '  void 0;', 'left-unsaid'),
    gapUnserved: mut('  const r = actJump(pj, level, { served });', '  const r = actJump(pj, level, { served: [] });', 'gap-unserved-by-now'),
    laterFirst: mut('    placeJump(entry);   // r13239 (7)', '    placeJump(entry, true);   // r13239 (7)', 'later-jump-first'),
  };
  const [adv, advR, tool, toolR, text, textR, sub, subR, subA, betw, betwR, over, overR, now, nowR, kill, killR1, killR2, rerunR, idle, idleR, subsC, subsCR, waits, waitsR, ran, ranR, lStop, lStopR, lExit, lExitR, gNow, gNowR, two, twoR] = await Promise.all([
    legAdvert('advert', WRAPPER), legAdvert('advert-r', R.noAdvert),
    legGapOpen('gap-tool', 'gatetool', WRAPPER), legGapOpen('gap-tool-r', 'gatetool', R.atOnce, false),
    legGapOpen('gap-text', 'gatetext', WRAPPER), legGapOpen('gap-text-r', 'gatetext', R.toolsOnly, false),
    legGapSub('gap-sub', WRAPPER), legGapSub('gap-sub-r', R.subBlind), legGapSub('gap-sub-apart', R.apart),
    legGapBetween('gap-between', WRAPPER), legGapBetween('gap-between-r', R.waitsForNothing),
    legGapOverlap('gap-overlap', WRAPPER), legGapOverlap('gap-overlap-r', R.anyClose),
    legNow('now', WRAPPER), legNow('now-r', R.stopClear),
    legKill('kill', WRAPPER), legKill('kill-r1', R.killFirst), legKill('kill-r2', R.termFirst, false),
    legGapOpen('rerun-r', 'gatetool', R.rerun),
    legIdle('idle', WRAPPER), legIdle('idle-r', R.idleRestart),
    legSubsClause('subs', WRAPPER), legSubsClause('subs-r', R.subsSaid),
    legWaits('waits', WRAPPER), legWaits('waits-r', R.waitsDropped),
    legRanAfter('ran-after', WRAPPER), legRanAfter('ran-after-r', R.noRanAfter),
    legGapLeft('left-stop', WRAPPER, 'stop'), legGapLeft('left-stop-r', R.leftUnsaid, 'stop'),
    legGapLeft('left-exit', WRAPPER, 'exit'), legGapLeft('left-exit-r', R.leftUnsaid, 'exit'),
    legGapThenNow('gap-now', WRAPPER), legGapThenNow('gap-now-r', R.gapUnserved),
    legTwoNows('two-nows', WRAPPER), legTwoNows('two-nows-r', R.laterFirst),
  ]);

  console.log('B1 THE ADVERT — the levels this running process serves, in its own side file');
  ok(JSON.stringify(adv.levels) === '["gap","now","kill"]', 'B1 the side file adverts jumpLevels gap, now, kill', adv);
  ok(advR.levels === undefined, 'B1 RED: a copy without the word adverts none (the hub then serves it as before: test-msg-jump A2)', advR);

  console.log('B2 / B3 GAP WAITS ON AN OPEN STEP — a tool step, a text block — and stops AT its close');
  for (const [g, kind, name] of [[tool, 'tool', 'B2 a tool step'], [text, 'agent_response', 'B3 a text block']]) {
    const second = g.procs && g.procs[1];
    ok(!!g.answer && g.answer.did === 'waits' && g.answer.step && g.answer.step.kind === kind && g.procsAtAnswer === 1, `${name} open: the gap answers «waits», its open step named (${kind}), nothing restarted`, g.answer);
    ok(g.closeAt >= 0 && g.noticeAt > g.closeAt && !!g.notice && g.notice.level === 'gap' && g.notice.once === false && !!g.result && g.result.did === 'stopped', `${name}: the stop came AT the step's close (its own record first), one jump_result «stopped»`, { closeAt: g.closeAt, noticeAt: g.noticeAt, result: g.result });
    ok(!!second && /--conversation/.test(second.argv) && String(second.stdin[0] || '').startsWith(HEAD('gap')) && /Message from alpha · crew:\nplease look at the build output/.test(second.stdin[0] || ''), `${name}: agy started again on the same conversation, the jump FIRST with the agent's line «${HEAD('gap').slice(0, 40)}…»`, g.procs);
    ok(!!second && !second.stdin.some((s) => /please gate(tool|text) now/.test(s)), `${name} (B10): the stopped turn is never run again`, g.procs);
  }
  ok(!!toolR.answer && toolR.answer.did === 'stopped', 'B2 RED: a copy that stops at once answers «stopped» with the step open', toolR);
  ok(!!textR.answer && textR.answer.did === 'stopped', 'B3 RED: a ledger that counts tool steps only stops in the middle of an open text block', textR);
  ok(!!rerunR.procs && !!rerunR.procs[1] && rerunR.procs[1].stdin.some((s) => /please gatetool now/.test(s)), 'B10 RED: a copy that queues the stopped turn again runs it again', rerunR.procs);

  console.log('B4 GAP WAITS ON A SUB CARD OF THE TURN — its end read only from the store (here: a spawn row no store shows, looked for 1 s)');
  ok(!!sub.answer && sub.answer.did === 'waits' && sub.answer.step && sub.answer.step.kind === 'sub-agent' && sub.noticeAtAnswer === false, 'B4 a sub card of the turn open, nothing of the stream: the gap WAITS, the open thing named «sub-agent»', sub);
  ok(!!sub.notice && sub.notice.level === 'gap' && !!sub.result && sub.result.did === 'stopped', 'B4 …and acts once the card\'s look ended (the sub tail\'s tick), one jump_result «stopped»', sub);
  ok(!!subR.answer && subR.answer.did === 'stopped' && !!subR.notice && subR.notice.once === true, 'B4 RED: a ledger blind to sub cards stops at once with the card open', subR);
  ok(!!subA.notice && subA.resultAtNotice === false && !!subA.result && subA.result.did === 'stopped', 'B4 a jump_result that comes well behind its notice is waited for (RED in the same run: read at the notice, it is not there)', subA);
  const own = await laidOut(fence), counted = await laidOut(byCount);
  ok(own === true && counted === false, 'the fence of these scenes ends with its own answer, so what stood before that is read (RED: one that counts the lists of the queue ends with a list that was on its way)', { own, counted });

  console.log('B5 NOTHING OPEN — at once, and the notice says the stream shows no thinking');
  ok(!!betw.answer && betw.answer.did === 'stopped' && !!betw.notice && betw.notice.once === true, 'B5 nothing open when the gap arrives: stopped at once, the notice carries the clause (once)', betw);
  ok(!!betwR.answer && betwR.answer.did === 'waits', 'B5 RED: a copy that waits for a close answers «waits» with nothing open', betwR);

  console.log('B6 ONLY THE CLOSE AFTER WHICH NOTHING IS OPEN');
  ok(!!over.answer && over.answer.did === 'waits' && over.afterFirst.notice === false && over.afterFirst.procs === 1, 'B6 two steps open: the first close stops NOTHING (the second still open)', over);
  ok(over.noticeAt > over.secondCloseAt && over.secondCloseAt >= 0, 'B6 …the stop comes at the second close', over);
  ok(overR.afterFirst.notice === true, 'B6 RED: a copy that stops at any close stops at the first, the second step open', overR);

  console.log('B7 «now» — the press\'s own close, the queue KEPT, the jump first');
  const n2 = now.procs && now.procs[1];
  ok(!!now.answer && now.answer.did === 'stopped' && now.eof === true && now.dropped === false && !!now.notice && now.notice.level === 'now', 'B7 «now»: stopped at once (the old CLI\'s stdin closed: its own EOF mark), no queue dropped', now);
  ok(!!n2 && String(n2.stdin[0] || '').startsWith(HEAD('now')) && /and a second line please/.test(n2.stdin[1] || ''), 'B7 …the jump runs FIRST on the new process, then the person\'s queued line', now.procs);
  const r2 = nowR.procs && nowR.procs[1];
  ok(!r2 || !r2.stdin.some((s) => /and a second line please/.test(s)), 'B7 RED: a copy that takes the Stop\'s clear loses the person\'s queued line', nowR.procs);

  console.log('B8 «kill» — the one kill road: what the CLI started listed first, the CLI by its handle, the listed ones by identity');
  const k2 = kill.procs && kill.procs[1];
  ok(!!kill.answer && kill.answer.did === 'killed' && !!kill.answer.kill && kill.answer.kill.listed >= 1 && kill.answer.kill.ended >= 1 && kill.answer.kill.noList === false, 'B8 «kill»: the grandchild listed BEFORE the signal and ended by identity', kill.answer);
  ok(kill.sigterm === false && kill.eof === false && kill.oldEnd === 'SIGKILL', 'B8 …the CLI that ignores SIGTERM ended by SIGKILL from its handle, no TERM first', { sigterm: kill.sigterm, oldEnd: kill.oldEnd });
  ok(kill.grandchildSame === false && kill.wrapperRuns === true, 'B8 …the grandchild is gone, the wrapper itself lives on (never its own group)', kill);
  ok(!!k2 && new RegExp(`--conversation ${kill.conv}`).test(k2.argv) && String(k2.stdin[0] || '').startsWith(HEAD('kill')) && !!kill.notice && kill.notice.level === 'kill' && kill.notice.noList === false, 'B8 …agy started again on the SAME conversation, the jump first; the notice names the level', kill.procs);
  ok(killR1.grandchildSame === true, 'B8 RED: a copy that ends only the CLI leaves the grandchild running (ended here by its identity at exit)', killR1);
  ok(killR2.eof === true, 'B8 RED: a copy that takes the press\'s road (stdin closed, TERM after 300 ms) is seen by the CLI first as its input\'s end (its EOF mark): no last resort', killR2);

  console.log('B12 AN IDLE WRAPPER — the wake it is, nothing restarted');
  ok(!!idle.answer && idle.answer.did === 'ran' && idle.mode === 'turn' && idle.procs.length === 1 && /Message from alpha · crew:\na quick question/.test((idle.procs[0].stdin[0] || '')) && !String(idle.procs[0].stdin[0] || '').includes('[jump ·') && idle.notice === false, 'B12 no turn running: the message runs as a turn at once, no restart, no notice, no agent line', idle);
  ok(!(idleR.mode === 'turn' && idleR.procs.length === 1 && (idleR.procs[0].stdin || []).length >= 1), 'B12 RED: a copy without the idle road never runs it as the wake it is', idleR);

  console.log('B11 A JUMP INTO A LINE STILL IN ITS WAITS (主开发 r13016 (4)) — the jump first, the line behind it, its words kept and said once');
  ok(waits.startedBefore === false && !!waits.answer && waits.answer.did === 'ran' && waits.notice === false, 'B11 the person\'s line still in its waits (nothing written yet), a «now» arrives: answered «ran» — no turn was running, nothing stopped', waits);
  ok(/^Message from alpha · crew:\nplease look at the build output/.test(waits.stdin[0] || '') && /first line from the person/.test(waits.stdin[1] || '') && waits.steeredOver === 1, 'B11 …the jump is written FIRST, the person\'s line right behind it, its leaving said ONCE (steered-over)', waits);
  ok(!(waitsR.stdin || []).some((s) => /first line from the person/.test(s)), 'B11 RED: a copy that marks the waiting line a Stop never writes it (its words only in the box)', waitsR.stdin);

  console.log('B13 A STOP WITH A SUB-AGENT OPEN (主开发 r13264, MEASURED on CLI 1.5.32: a sub-agent of the stopped turn does not go on) — the notice says nothing of it');
  ok(!!subsC.notice && !('subs' in subsC.notice) && !/sub-agent/i.test(subsC.text || '') && /^Jumped — alpha · crew stopped the running turn/.test(subsC.text || ''), 'B13 «now» with a sub card of the turn open: the receiver\'s notice carries no sub-agent line and no count', subsC);
  ok(subsC.heard === true && subsC.errors.length === 0 && subsC.first.startsWith(HEAD('now')) && /please look at the build output/.test(subsC.first), 'B13 …the stand-in speaks the MEASURED lines at the signal («error: interrupted» on stderr, a result ERROR): read and said nothing (no error notice), the message runs first on the new process', subsC);
  ok(/1 sub-agent of the stopped turn may go on by itself\./.test(subsCR.text || ''), 'B13 RED: the base\'s form (the count read at the act, the clause in the notice) says a sub-agent may go on — the scene had one open', subsCR);

  console.log('B16–B19 主开发 r13239 (7) (8): THE SCENES — each said once by its own word; jumps keep the order of arrival');
  const ranMsg = ran.procs && ran.procs[0] && ran.procs[0].stdin[1];
  ok(!!ran.answer && ran.answer.did === 'waits' && JSON.stringify(ran.results) === '["ran-after"]' && ran.notice === false && ran.procs.length === 1 && /Message from alpha · crew:\nplease look at the build output/.test(ranMsg || ''), 'B16 a gap waiting on a step that ends by no close (CANCELLED): the turn ends first — ONE «ran-after», nothing stopped, the message runs right after it on the same process', ran);
  ok(!ranR.results.includes('ran-after'), 'B16 RED: a copy whose turn end says nothing leaves the waiting gap unsaid', ranR.results);
  for (const [g, name] of [[lStop, 'a Stop'], [lExit, 'the wrapper\'s exit']]) {
    ok(!!g.answer && g.answer.did === 'waits' && JSON.stringify(g.results) === '["lost"]' && g.back.some((b) => b.text === 'please look at the build output'), `B17 ${name} while a gap waits: ONE «lost» (never «ran-after» too), the message handed back with its words`, g);
  }
  ok(!lStopR.results.includes('lost') && !lExitR.results.includes('lost'), 'B17 RED: a copy whose leaving says nothing of the gap never says «lost»', { stop: lStopR.results, exit: lExitR.results });
  const g1 = (gNow.results || []).filter((r) => r.jumpId === 'agent-groups:g-00000001:gm-1');
  ok(g1.length === 1 && g1[0].did === 'stopped', 'B18 a gap waiting when a «now» arrives: the now\'s stop serves it — ONE «stopped» for the gap', gNow.results);
  ok(!(gNowR.results || []).some((r) => r.jumpId === 'agent-groups:g-00000001:gm-1'), 'B18 RED: a copy whose now serves no waiting gap never says the gap at all', gNowR.results);
  ok(two.inFlight === true && String(two.second[0] || '').startsWith(HEAD('now')) && /the first now/.test(two.second[0] || '') && /the second now/.test(two.second[1] || ''), 'B19 two «now» in a row, the second while the first\'s restart is in flight: the first runs first, the second right behind it', two);
  ok(/the second now/.test((twoR.second || [])[0] || ''), 'B19 RED: a copy that places a later jump ahead of every queued one runs the second «now» before the first', twoR);

  console.log('B15 THE RECEIVER\'s WORDS — the wrapper\'s English is the page\'s sentence; each has its zh and ja row');
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const en = (k, p) => String(k).replace(/\{(\w+)\}/g, (_, x) => String((p || {})[x]));
  const pairs = [[tool.notice, null], [betw.notice, null], [kill.notice, null], [subsC.notice, subsC.text]];
  ok(pairs.every(([j]) => !!j), 'B15 four notices read (a gap at its close, a gap at once, a kill, a now with a sub card)', pairs.map(([j]) => j));
  ok(!!subsC.notice && NW.jumpNoticeWords(subsC.notice, en) === subsC.text, 'B15 the page\'s English of a notice is the wrapper\'s own text (the same sentences)', { page: subsC.notice && NW.jumpNoticeWords(subsC.notice, en), wrapper: subsC.text });
  const keysUsed = new Set();
  NW.jumpNoticeWords({ level: 'gap', sender: 's', once: true, subs: 2, noList: true }, (k) => { keysUsed.add(k); return k; });   // r13264: a subs fact a record still carried is said by no sentence
  NW.jumpNoticeWords({ level: 'now', sender: 's', subs: 1 }, (k) => { keysUsed.add(k); return k; });
  NW.jumpNoticeWords({ level: 'kill', sender: 's' }, (k) => { keysUsed.add(k); return k; });
  const zh = read('src/lib/i18n-zh.js'), ja = read('src/lib/i18n-ja.js');
  const missing = [...keysUsed].filter((k) => !zh.includes(JSON.stringify(k) + ':') || !ja.includes(JSON.stringify(k) + ':'));
  ok(keysUsed.size === 5 && missing.length === 0, 'B15 each of the five sentences of the receiver\'s notice has its zh and ja row', { size: keysUsed.size, missing });
  const GONE = ['1 sub-agent of the stopped turn may go on by itself.', '{n} sub-agents of the stopped turn may go on by themselves.'];
  const left = ['data/bin/agy-wrapper.js', 'src/lib/notice-words.js', 'src/lib/i18n-zh.js', 'src/lib/i18n-ja.js'].filter((f) => GONE.some((k) => read(f).includes(k)));
  ok(left.length === 0 && ![...keysUsed].some((k) => GONE.includes(k)), 'B15 r13264: the two sub-agent sentences are gone from the wrapper, the page\'s words and the zh / ja rows', left);
} catch (e) { fail++; console.error('  ✗ threw: ' + (e && e.stack || e)); }

for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1, label: 'red copies: ' })) ok(c.pass === true, c.name, c.detail);
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
