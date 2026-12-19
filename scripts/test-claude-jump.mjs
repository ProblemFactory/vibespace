#!/usr/bin/env node
// B-60a0 U3 (主开发 r13948 / r13950, lane card-door-in-chat): A MESSAGE THAT JUMPS THE QUEUE — CLAUDE's CHAT WRAPPER. Gate row
// `test-claude-jump`, fast. The REAL data/bin/chat-wrapper.js over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs, run
// through a small executable in each leg's folder — no real agent program in any leg), each leg in its own folder; the REAL adapter's
// builder for the parity; the REAL ladder (src/server/conversation-deliver.js) and the REAL reader function (claude-stream-json
// noteJumpRecords) for the money. Claude's gap stays its CLI inbox; the wrapper serves:
//   now   the protocol interrupt (the Stop's window, the held queue KEPT, no hold) — the message runs first
//   kill  the CLI ended by the one kill road, a NEW CLI on the same conversation inside the same wrapper — the message first
// THE EIGHT FENCES (r13948) and r13950's three conditions + (a), each a leg with its RED (a mutant copy, scripts/mutant-copy.mjs):
//   P  r13950 (1): ONE PURE BUILDER WITH PARITY — claudeRestartArgs == the builder's resume road, flag for flag, every start shape
//   1  one start, one child · 5 the wrapper's ordinary start · r13950 (3) the new identity everywhere it is recorded
//   2  no continue: the stopped turn's message never re-run, a running goal cleared, the auto-resume core reads no wall
//   3  nothing waits for ever: the killed turn's asks withdrawn, its helpers ended, its turn ended; a «now» the CLI never answers goes back
//   4  what the stopped turn wrote stays (NOT MEASURED said by name)
//   6  the money: the reservation carried ONCE by the jump's turn; a jump that never ran gives its slot back
//   7  a terminal conversation adverts no level · 8 nothing synchronous on the rung; a person's Stop and Steer as before
//   r13950 (2) what changed since the start survives or is said · (a) the message rides the jump frame ALONE
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { idOf, endId, endChild, PI } from './lib/ends-by-identity.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 900) : '')); } };
function editAnchor(text, from, to, file) {
  const n = String(text).split(String(from)).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 110)} — found ${n} times, one meant: the copy is not the control it says`);
  return String(text).replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms) => { const end = Date.now() + ms; while (!fn() && Date.now() < end) await sleep(20); return fn(); };
const kids = [], ids = [];
process.on('exit', () => { for (const k of kids) endChild(k, 'SIGKILL'); for (const id of ids) endId(id, 'SIGKILL'); });
const kidsOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf8').trim().split(/\s+/).map(Number).filter((n) => n > 1); } catch { return []; } };
const hold = (holderPid, pid) => { if (holderPid && kidsOf(holderPid).includes(Number(pid))) { const id = idOf(pid); if (id) { ids.push(id); return id; } } return null; };
const alive = (pid) => Number(pid) > 1 && fs.existsSync(`/proc/${Number(pid)}`);
const ROOT = scratch('claude-jump');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
const M = mutantCopies('claude-jump', REPO);
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const WRAPPER = path.join(REPO, 'data/bin/chat-wrapper.js'), STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
const CWSRC = read('data/bin/chat-wrapper.js');
const mut = (from, to, tag) => M.write('data/bin/chat-wrapper.js', editAnchor(CWSRC, from, to, 'data/bin/chat-wrapper.js'), tag);
const env0 = (() => { const e = { ...process.env }; for (const k of Object.keys(e)) if (/^(VIBESPACE_|CLAUDE_CODE_|CLAUDE_WEBUI_|STAND_IN_|STUB_)/.test(k)) delete e[k]; return { ...e, VIBESPACE_SKIP_AGENT_HOOKS: '1' }; })();
const recOf = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const lines = (f) => { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }); } catch { return []; } };
const SID0 = 'c1a0de00-1111-4222-8333-944455556666';
const START = ['--resume', SID0, '--name', 'jump-leg', '--model', 'model-a', '--permission-mode', 'default'];
const FROM = 'alpha · crew', TEXT = 'please look at the build output';
const HEAD = (level) => `[jump · ${level} · from ${FROM}: your running turn was stopped; what it did stays]`;
const frame = (level, text = TEXT) => ({ type: 'peer-message', text, fromName: FROM, cardText: null, kind: 'peer', jump: level, jumpId: 'agent-groups:g-00000001:gm-1' });
const person = (text, msgId, extra = {}) => ({ type: 'user', message: { role: 'user', content: [{ type: 'text', text }] }, webui_msg_id: msgId, ...extra });

/** ONE WRAPPER in its own folder over the stand-in: its records (its stdout), the stand-in's starts, what each of its processes got */
function start(tag, { script = WRAPPER, env = {}, args = START, metaFile = null, bufFile = null } = {}) {
  const d = path.join(ROOT, tag); fs.mkdirSync(d, { recursive: true });
  const cli = path.join(d, 'stand-in-cli');   // the CLI's command: an executable that runs the stand-in (its argv is the CLI's own list)
  fs.writeFileSync(cli, `#!/bin/sh\nexec '${process.execPath}' '${STAND_IN}' "$@"\n`, { mode: 0o755 });
  const caps = path.join(d, 'cap'); fs.mkdirSync(caps, { recursive: true });
  const meta = metaFile || path.join(d, 's.json'), buf = bufFile || path.join(d, 's.buf');
  const argvLog = path.join(d, 'argv.jsonl'), dlv = path.join(d, 'delivered.jsonl');
  const k = spawn(process.execPath, [script, buf, meta, cli, ...args], { cwd: d, stdio: ['pipe', 'pipe', 'ignore'],
    env: { ...env0, HOME: d, CLAUDE_CODE_EMIT_SESSION_STATE_EVENTS: '1', STAND_IN_ARGV_LOG: argvLog, STAND_IN_CAPTURE_DIR: caps, STAND_IN_DELIVERED: dlv, STAND_IN_MARK: 'env-' + tag, ...env } });
  kids.push(k);
  const recs = []; let out = '';
  k.stdout.setEncoding('utf8');
  k.stdout.on('data', (c) => { out += c; let i; while ((i = out.indexOf('\n')) >= 0) { const l = out.slice(0, i); out = out.slice(i + 1); try { recs.push(JSON.parse(l)); } catch { } } });
  const starts = () => lines(argvLog);
  const capOf = (pid) => lines(path.join(caps, pid + '.jsonl'));
  const w = {
    d, k, recs, meta, buf, starts, capOf, delivered: () => lines(dlv),
    send: (o) => k.stdin.write(JSON.stringify(o) + '\n'),
    rec: (pred) => recs.find(pred), all: (pred) => recs.filter(pred),
    log: () => { try { return fs.readFileSync(path.join(d, 'chat-wrapper.log'), 'utf8'); } catch { return ''; } },
    holdChild: () => { const m = recOf(meta) || {}; return hold(k.pid, m.childPid); },
    /** a person's turn RUNNING: its init said (the CLI's state word before it) */
    running: async (text, msgId = 'm-' + tag) => { const n = recs.filter((r) => r.type === 'system' && r.subtype === 'init').length; w.send(person(text, msgId)); return until(() => recs.filter((r) => r.type === 'system' && r.subtype === 'init').length > n && recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message || {}).includes('working on: ' + text)), 8000); },
    end: async () => { endChild(k, 'SIGTERM'); await until(() => k.exitCode !== null || k.signalCode !== null, 6000); },
  };
  return w;
}
const pr = (w) => w.rec((r) => r.type === 'peer_result' && r.jump);
const back = (w) => w.rec((r) => r.type === 'peer_result' && r.ok === false && !r.mode);
const notice = (w) => w.rec((r) => r.type === 'jump_notice');
const turnText = (w, text) => w.delivered().filter((x) => x.how === 'turn' && x.text === text).length;

// THE SECTIONS — each a scene of its own (its wrappers in their own folders, nothing shared); they RUN side by side in two waves and
// their verdicts are SAID in this order once all have ended (a section's `ok` collects; `ok.note` says a line)
const SECTIONS = [];
const section = (title, fn) => SECTIONS.push([title, fn]);

// ── P · r13950 (1): ONE PURE BUILDER WITH PARITY ──
section('P — the restart\'s list: ONE pure builder, equal flag for flag to the builder\'s own resume road, every start shape', async (ok) => {
  const CT = require(path.join(REPO, 'src/harnesses/claude-transport.js'));
  const AD = require(path.join(REPO, 'src/adapters/claude-code.js'));
  ok(typeof CT.claudeRestartArgs === 'function' && AD.claudeRestartArgs === CT.claudeRestartArgs, 'claudeRestartArgs lives in the claude harness\'s one spelling of its arguments (src/harnesses/claude-transport.js) and the adapter exports THE SAME function beside claudeForkArgs');
  const X = 'a9b8c7d6-0000-4000-8000-0000000000aa', P0 = 'f2b9c1d0-1111-4222-8333-944455556666', AT = 'a1b2c3d4-0000-4000-8000-000000000001';
  const withTransport = (a) => { const out = a.slice(); for (const fl of CT.CHAT_TRANSPORT_ARGS) if (!out.includes(fl[0])) out.push(...fl); return out; };   // as the wrapper's start appends them
  const SHAPES = [];
  for (const mode of ['default', 'acceptEdits', 'plan', 'bypassPermissions', '']) for (const kind of ['new', 'resumed', 'forked', 'forked-at', 'new-worktree', 'forked-worktree']) {
    const base = { cwd: '/w', mode: 'chat', sessionName: 'n-' + kind, model: kind === 'resumed' ? '' : 'model-a', permissionMode: mode || undefined, effort: kind === 'forked' ? 'ultracode' : 'high', extraArgs: kind === 'new' ? ['--verbose', '--settings', '{"x":1}'] : [] };
    const o = kind === 'new' ? base : kind === 'resumed' ? { ...base, resumeId: P0 } : kind === 'forked' ? { ...base, resumeId: P0, fork: true } : kind === 'forked-at' ? { ...base, resumeId: P0, fork: true, forkAt: AT }
      : kind === 'new-worktree' ? { ...base, worktree: true } : { ...base, resumeId: P0, fork: true, worktree: true };
    SHAPES.push({ name: `${kind}/${mode || 'no mode'}`, o });
  }
  const parity = (mod, cut = CT.claudeRestartArgs) => {
    const A = new mod.ClaudeCodeAdapter({ supportsName: true });
    const misses = [];
    for (const { name, o } of SHAPES) {
      const startArgs = withTransport(A.buildSessionArgs(o).args);
      const resume = withTransport(A.buildSessionArgs({ ...o, resumeId: X, fork: false, forkAt: undefined }).args);
      const restart = cut(startArgs, X);
      if (JSON.stringify(restart) !== JSON.stringify(resume)) misses.push({ name, restart, resume });
      // what was relayed since the start and accepted: the model and the mode the hub's resume of the conversation as it stands now would name
      const resume2 = withTransport(A.buildSessionArgs({ ...o, resumeId: X, fork: false, forkAt: undefined, model: 'model-b', permissionMode: 'plan' }).args);
      const restart2 = cut(startArgs, X, { model: 'model-b', permissionMode: 'plan' });
      if (JSON.stringify(restart2) !== JSON.stringify(resume2)) misses.push({ name: name + ' +relayed', restart: restart2, resume: resume2 });
    }
    return misses;
  };
  const real = parity(AD);
  ok(real.length === 0 && SHAPES.length === 30, `PARITY: over ${SHAPES.length} start shapes (new, resumed, forked, forked at a message, new and forked in a worktree — each permission mode and none), the restart's list equals the builder's resume of that conversation flag for flag, and again with a model and a mode relayed since the start`, real.slice(0, 2));
  // RED: the builder GAINS a flag on its resume road that the restart lacks
  const ADSRC = read('src/adapters/claude-code.js');
  const gained = M.load('src/adapters/claude-code.js', editAnchor(ADSRC, "      args.push(CLAUDE_RESUME_FLAG, resumeId);", "      args.push(CLAUDE_RESUME_FLAG, resumeId); if (!options.fork) args.push('--resume-only-flag');", 'src/adapters/claude-code.js'), 'gains');
  const g = parity(gained);
  ok(g.length > 0 && g.every((m) => m.resume.includes('--resume-only-flag') && !m.restart.includes('--resume-only-flag')), 'RED CONTROL (the builder gains a flag on the resume road, in a copy): the parity leg is red on every shape whose start did not resume — the restart lacks it', g.length);
  // RED: a restart that keeps the fork flag (its surgery cut short)
  const keeps = parity(AD, (a, id, now) => CT.claudeRestartArgs(a.filter((x) => x !== '--fork-session'), id, now).concat(a.includes('--fork-session') ? ['--fork-session'] : []));
  ok(keeps.some((m) => m.name.startsWith('forked')), 'RED CONTROL (a restart list that keeps the fork flag): red on the forked shapes', keeps.length);
  ok(CT.claudeRestartArgs(['--verbose'], 'not an id') === null && CT.claudeRestartArgs(['--verbose'], null) === null, 'no conversation id ⇒ no list (a new conversation\'s CLI that never said its id is never restarted on a guess)');
  ok(!/claudeRestartArgs\s*=|function claudeRestartArgs/.test(CWSRC) && /require\(path\.join\(__dirname, '\.\.', '\.\.', 'src', 'harnesses', 'claude-transport\.js'\)\)\.claudeRestartArgs/.test(CWSRC), 'the wrapper types no flag surgery of its own: it calls the one builder (no second spelling)');
});

// ── 1 + 5 + r13950 (2) + (3): KILL — one new CLI, the ordinary start, what was relayed carried, the identity moved ──
async function killScene(tag, { script = WRAPPER } = {}) {
  const w = start(tag, { script, env: { STAND_IN_ANSWER_CONTROLS: '1', STAND_IN_REFUSE_MODES: 'bypassPermissions' } });
  await until(() => w.starts().length >= 1 && (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  const ask = (id, request) => w.send({ type: 'control_request', request_id: id, request });
  ask('r-model', { subtype: 'set_model', model: 'model-b' });
  ask('r-mode', { subtype: 'set_permission_mode', mode: 'plan' });
  ask('r-bypass', { subtype: 'set_permission_mode', mode: 'bypassPermissions' });   // refused by the CLI: never carried
  ask('r-effort', { subtype: 'apply_flag_settings', settings: { effortLevel: 'high', ultracode: false } });
  await until(() => ['r-model', 'r-mode', 'r-bypass', 'r-effort'].every((id) => w.recs.some((r) => r.type === 'control_response' && r.response && r.response.request_id === id)), 8000);
  w.send(person('/add-dir /tmp/elsewhere', 'm-dir'));
  await until(() => w.delivered().some((x) => x.text === '/add-dir /tmp/elsewhere') && w.recs.filter((r) => r.type === 'result').length >= 1, 8000);
  const ran = await w.running('HOLD-K the long thing');
  w.send(frame('kill'));
  const gone = () => w.k.exitCode !== null || w.k.signalCode !== null;   // a copy that ends with its CLI: the decisive fact, never a timeout
  await until(() => gone() || (w.starts().length >= 2 && w.delivered().some((x) => x.how === 'turn' && x.text === `${HEAD('kill')}\n${TEXT}`)), 10000);
  const st = w.starts();
  if (st[1]) hold(w.k.pid, st[1].pid);
  await until(() => gone() || w.recs.some((r) => r.type === 'result' && !r.webui_jump && w.recs.indexOf(r) > w.recs.findIndex((x) => x.type === 'jump_restart')), 6000);
  return { w, ran, st };
}
section('1 / 5 / r13950 (2)(3) — a «kill»: the CLI ended by the one road, ONE new CLI on the same conversation, the message first', async (ok) => {
  const [K0, R1, R2] = await Promise.all([killScene('kill'),
    killScene('kill-red-exit', { script: mut("    if (jumpRestart && jumpRestart.old === me && !shuttingDown) { jumpCloseThen(me, exitCode, signal); return; }", '', 'exit-branch') }),
    killScene('kill-red-relay', { script: mut("  if (resp.subtype !== 'success') return;\n", '', 'relay-success') })]);
  const { w, ran, st } = K0;
  const CT = require(path.join(REPO, 'src/harnesses/claude-transport.js'));
  const m = recOf(w.meta) || {};
  const p = pr(w);
  ok(ran && !!p && p.ok === true && p.mode === 'queued' && p.jump.level === 'kill' && p.jump.did === 'killed' && !!p.jump.kill && p.jump.kill.noList === false, 'the answer: peer_result ok, mode queued (its money waits for the frame\'s turn), did «killed», the kill road\'s count', p);
  ok(st.length === 2 && !alive(st[0].pid) && alive(st[1].pid) && w.k.exitCode === null, 'FENCE 1: ONE start after the kill, ONE child — the ended CLI is gone, the new one runs, the wrapper stays', { starts: st.length, old: alive(st[0] && st[0].pid), now: alive(st[1] && st[1].pid), wrapper: w.k.exitCode });
  const want = CT.claudeRestartArgs(st[0] ? st[0].argv : [], SID0, { model: 'model-b', permissionMode: 'plan' });
  ok(!!st[1] && JSON.stringify(st[1].argv) === JSON.stringify(want) && st[1].argv.includes('plan') && !st[1].argv.includes('bypassPermissions') && st[1].mark === 'env-kill', 'FENCE 5 + r13950 (2): the new CLI\'s list is the one builder\'s (its start list, the conversation id, the model and the mode the CLI ACCEPTED since — never the refused bypass), through the ordinary start (the same environment)', { argv: st[1] && st[1].argv, want });
  const cap = st[1] ? w.capOf(st[1].pid) : [];
  const fi = cap.findIndex((x) => x.type === 'control_request' && x.request && x.request.subtype === 'apply_flag_settings'), ji = cap.findIndex((x) => x.type === 'user');
  ok(fi >= 0 && ji > fi && JSON.stringify(cap[fi].request.settings) === JSON.stringify({ effortLevel: 'high', ultracode: false }) && JSON.stringify(cap[ji].message.content) === JSON.stringify([{ type: 'text', text: `${HEAD('kill')}\n${TEXT}` }]), 'r13950 (2): the flag settings relayed since the start (effort) reach the new CLI as ONE frame BEFORE anything — then the message FIRST, the agent\'s line before its words', cap.slice(0, 3));
  const n = notice(w);
  ok(!!n && n.jump.level === 'kill' && n.jump.sender === FROM && n.jump.cli === 'claude' && JSON.stringify(n.jump.back) === JSON.stringify(['add-dir']) && /Folders added with \/add-dir were not carried/.test(n.text), 'r13950 (2): ONE notice — the level, the sender, Claude Code, and what did not survive by name (a folder added by /add-dir)', n);
  const rr = w.rec((r) => r.type === 'jump_restart');
  ok(!!m.childPid && st[1] && m.childPid === st[1].pid && m.childStart === PI.startTokenOf(st[1].pid).token && m.childExitCode === undefined && !!rr, 'r13950 (3): the side file names the NEW CLI (its number AND its birth), no exit recorded, and the restart is said (the hub moves its own record of the identity)', { childPid: m.childPid, now: st[1] && st[1].pid });
  const rIdx = w.recs.findIndex((r) => r.type === 'result' && r.webui_jump), iIdx = w.recs.findIndex((r) => r.type === 'system' && r.subtype === 'session_state_changed' && r.webui_jump);
  ok(rIdx >= 0 && iIdx > rIdx && w.recs[rIdx].subtype === 'error_during_execution' && w.recs.findIndex((r) => r.type === 'jump_restart') > iIdx, 'FENCE 3: the killed turn ENDS in every reader before the new CLI runs — its result (interrupted), then idle, each marked webui_jump', { rIdx, iIdx });
  ok(fs.readFileSync(w.buf, 'utf8').includes('working on: HOLD-K the long thing') || w.recs.some((r) => r.type === 'assistant' && JSON.stringify(r.message || {}).includes('working on: HOLD-K')), 'FENCE 4: what the stopped turn wrote stays (its words in the conversation\'s record)');
  ok.note('NOT MEASURED (r13948 fence 4, by name): what the REAL Claude Code keeps in its own transcript of a turn ended mid-stream by a SIGKILL (a partly streamed answer, a tool call without its result); whether a resumed CLI restores a goal; whether it keeps a folder /add-dir added; how it takes apply_flag_settings before its first message — this suite reads a stand-in only');
  ok(turnText(w, 'HOLD-K the long thing') === 1 && !w.capOf(st[1] ? st[1].pid : 0).some((x) => x.type === 'user' && JSON.stringify(x).includes('HOLD-K')), 'FENCE 2: the stopped turn\'s message is never run again — not on the old CLI, never handed to the new one');
  await w.end();
  // RED CONTROLS (each a copy of the wrapper)
  const r1 = R1;
  ok(r1.st.length === 1 && r1.w.k.exitCode !== null, 'RED CONTROL (no restart branch at the CLI\'s exit, in a copy): the wrapper ENDS with its CLI — no new process, the message never runs', { starts: r1.st.length, exit: r1.w.k.exitCode });
  await r1.w.end();
  const r2 = R2;
  ok(!!r2.st[1] && r2.st[1].argv.includes('bypassPermissions'), 'RED CONTROL (a relay taken without the CLI\'s success, in a copy): the REFUSED bypass mode reaches the new CLI — a mode the session never had', r2.st[1] && r2.st[1].argv);
  await r2.w.end();
});

// ── NOW — the Stop's window, the held queue kept, no hold; the goal cleared ──
async function nowScene(tag, { script = WRAPPER, goal = false } = {}) {
  const hp = path.join(ROOT, tag + '-helper');
  const w = start(tag, { script, env: { STAND_IN_HELPER_HOLD: hp } });
  await until(() => (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  if (goal) { w.send({ type: 'set-goal', goal: 'ship the release' }); await until(() => w.delivered().some((x) => x.text === '/goal ship the release') && w.recs.filter((r) => r.type === 'result').length >= 1, 8000); }
  const ran = await w.running('BGAGENT-N HOLD-N the long thing');
  w.send(person('the next thing, held', 'm-held'));   // no steer stamp: HELD behind the turn (the strip)
  await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-held'), 6000);
  w.send(frame('now'));
  const jumped = () => w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`);
  // the held frame ran after the message — or (a copy that drops it) the drop was said and the message's own turn ended
  await until(() => w.delivered().some((x) => x.text === 'the next thing, held') || (jumped() && w.recs.some((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.length) && w.recs.filter((r) => r.type === 'result').length >= 2), 10000);
  fs.writeFileSync(hp, 'done');   // the helper ends: the CLI begins a turn of its OWN for its notification
  const lastInitEnded = () => { const i = w.recs.map((r) => r.type === 'system' && r.subtype === 'init').lastIndexOf(true); return i >= 0 && w.recs.slice(i).some((r) => r.type === 'result'); };
  await until(() => w.delivered().some((x) => /task-notification/.test(x.text)) && lastInitEnded(), 10000);
  await sleep(50);
  return { w, ran };
}
section('now — the interrupt and the Stop\'s window, the held queue KEPT, no hold; a running goal is not continued', async (ok) => {
  const [N0, N1, N2, N3] = await Promise.all([nowScene('now', { goal: true }),
    nowScene('now-red-drop', { script: mut('  try { dropHeldForStop({ keep: true }); } finally { handedAfterStop = false; }', '  try { dropHeldForStop(); } finally { handedAfterStop = false; }', 'drop-all') }),
    nowScene('now-red-hold', { script: mut("  sayJump(entry, { back });\n  publishQueue();\n  log(`jump now:", "  sayJump(entry, { back }); noteStopBy(null);\n  publishQueue();\n  log(`jump now:", 'hold') }),
    nowScene('now-red-goal', { script: mut('  const back = goalStopForJump(entry);\n  handedAfterStop = true;', '  const back = [];\n  handedAfterStop = true;', 'goal'), goal: true })]);
  const { w, ran } = N0;
  const p = pr(w);
  ok(ran && !!p && p.mode === 'queued' && p.jump.level === 'now' && p.jump.did === 'stopped', 'the answer: did «stopped», mode queued', p);
  const cap = w.starts()[0] ? w.capOf(w.starts()[0].pid) : [];
  const ii = cap.findIndex((x) => x.type === 'control_request' && x.request && x.request.subtype === 'interrupt' && /^vs-jump-/.test(String(x.request_id)));
  const gi = cap.findIndex((x, i) => i > ii && x.type === 'user' && JSON.stringify(x.message) === JSON.stringify({ role: 'user', content: [{ type: 'text', text: '/goal clear' }] }));
  const ji = cap.findIndex((x) => x.type === 'user' && JSON.stringify(x.message.content) === JSON.stringify([{ type: 'text', text: `${HEAD('now')}\n${TEXT}` }]));
  const hi = cap.findIndex((x) => x.type === 'user' && JSON.stringify(x.message).includes('the next thing, held'));
  ok(ii >= 0 && gi > ii && ji > gi && hi > ji, 'the order the CLI got: the jump\'s own interrupt, then the goal\'s clear, then the message FIRST (the agent\'s line before it), then the held frame', { ii, gi, ji, hi });
  ok(!w.recs.some((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.length) && turnText(w, 'the next thing, held') === 1, 'the held queue is KEPT — nothing put back into the composer, the held frame runs after the message', w.all((r) => r.type === 'queue_dropped'));
  const m = recOf(w.meta) || {};
  const n = notice(w);
  ok(m.goal === null && !!n && n.jump.level === 'now' && JSON.stringify(n.jump.back) === JSON.stringify(['goal']) && /The running goal was cleared/.test(n.text), 'FENCE 2 + r13950 (2): the running goal is cleared before the message (the CLI\'s loop would carry on after it), and the notice says so', { goal: m.goal, n });
  const own = w.recs.filter((r) => r.type === 'result').pop();
  ok(!!own && own.subtype === 'success' && !own.webui_stop_hold, 'NO HOLD: a turn the CLI begins by itself after the jump (a helper\'s end) runs — a jump is not the person\'s Stop', own);
  ok(turnText(w, 'BGAGENT-N HOLD-N the long thing') === 1, 'FENCE 2: the stopped turn\'s message ran once — never again');
  await w.end();
  const r1 = N1;
  ok(r1.w.recs.some((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.some((x) => x.msgId === 'm-held')) && turnText(r1.w, 'the next thing, held') === 0, 'RED CONTROL (the Stop\'s whole drop, in a copy): the held frame is put back and never runs');
  await r1.w.end();
  const r2 = N2;
  const own2 = r2.w.recs.filter((r) => r.type === 'result').pop();
  ok(!!own2 && !!own2.webui_stop_hold, 'RED CONTROL (a jump that opens the Stop\'s hold, in a copy): the turn the CLI begins by itself is interrupted', own2 && own2.webui_stop_hold);
  await r2.w.end();
  const r3 = N3;
  ok(!r3.w.starts()[0] || !r3.w.capOf(r3.w.starts()[0].pid).some((x) => x.type === 'user' && JSON.stringify(x.message).includes('/goal clear')), 'RED CONTROL (no goal clear, in a copy): the CLI never gets /goal clear — its loop would carry on after the message');
  await r3.w.end();
});

// ── 3: nothing waits for ever — the killed turn's asks and helpers; a «now» the CLI never answers ──
async function askScene(tag, { script = WRAPPER } = {}) {
  const w = start(tag, { script });
  await until(() => (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  const ran = await w.running('BGSHELL-A ASK-A the asking turn');
  await until(() => w.recs.some((r) => r.type === 'control_request' && /^ask-/.test(String(r.request_id))), 6000);
  w.send(frame('kill'));
  await until(() => w.starts().length >= 2 && w.recs.some((r) => r.type === 'jump_restart'), 10000);
  const st = w.starts(); if (st[1]) hold(w.k.pid, st[1].pid);
  return { w, ran };
}
section('3 — nothing waits for ever: a kill\'s open ask and helper', async (ok) => {
  const [A0, AR] = await Promise.all([askScene('ask'), askScene('ask-red', { script: mut("  for (const id of openAsks) record('control_cancel_request', { request_id: id, webui_jump: mark });\n", '', 'no-cancel') })]);
  const { w, ran } = A0;
  const askId = (w.rec((r) => r.type === 'control_request' && /^ask-/.test(String(r.request_id))) || {}).request_id;
  const cancel = w.rec((r) => r.type === 'control_cancel_request' && r.request_id === askId);
  const helper = w.rec((r) => r.type === 'system' && r.subtype === 'task_notification' && r.tool_use_id === 'toolu_stand_in_bgsh' && r.status === 'killed');
  ok(ran && !!cancel && !!cancel.webui_jump && !!helper && !!helper.webui_jump, 'the killed CLI\'s open ask is WITHDRAWN on its behalf (control_cancel_request), its helper ENDED (task_notification killed) — each marked', { cancel, helper });
  // THE READER THE PAGE HAS: the real normalizer over every record the wrapper said
  const { MessageManager } = require(path.join(REPO, 'src/message-manager.js'));
  const upTo = (pred) => { const mm = new MessageManager('cj-' + Math.random().toString(36).slice(2)); for (const r of w.recs) { if (pred(r)) break; try { mm.processLive(r); } catch { } } return mm; };
  const before = upTo((r) => r.type === 'control_cancel_request');
  const after = upTo(() => false);
  ok(before.pendingAsks().length === 1 && after.pendingAsks().length === 0, 'through the REAL normalizer: the ask is waiting before the kill, and NOTHING waits after it (the card and its For-you item end)', { before: before.pendingAsks().length, after: after.pendingAsks().length });
  const meta = recOf(w.meta) || {};
  ok(!Object.values(meta.tasks || {}).some((t) => t && t.status === 'running'), 'the wrapper\'s own record lists no helper running after the kill', meta.tasks);
  await w.end();
  const r = AR;
  const mm = new MessageManager('cj-red'); for (const x of r.w.recs) { try { mm.processLive(x); } catch { } }
  ok(mm.pendingAsks().length === 1, 'RED CONTROL (no withdrawal, in a copy): the ask waits for ever — a card nobody can answer', mm.pendingAsks().length);
  await r.w.end();
});
async function deafScene(tag, { script = WRAPPER, personStop = false, redWait = false } = {}) {
  const w = start(tag, { script, env: { STAND_IN_DEAF: '1', CLAUDE_WEBUI_JUMP_STOP_MS: personStop ? '60000' : '300' } });   // the person's Stop: the bound far away (the Stop hands it back, never the bound)
  await until(() => (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  const ran = await w.running('HOLD-D the deaf turn');
  if (personStop) {
    w.send(person('a steer for the running turn', 'm-steer', { webui_steer: true }));
    await until(() => w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed'), 6000);
    w.send(person('held for later', 'm-later'));
    await until(() => w.recs.some((r) => r.type === 'queued_input' && r.msg_id === 'm-later'), 6000);
  }
  w.send(frame('now'));
  await until(() => !!pr(w), 6000);
  if (personStop) w.send({ type: 'control_request', request_id: 'person-stop-1', request: { subtype: 'interrupt' } });
  await until(() => !!back(w), redWait ? 1500 : 6000);   // a copy with no bound: five of its bounds' time, then read
  return { w, ran };
}
section('3 — nothing waits for ever: a «now» its CLI never answers', async (ok) => {
  const [DF0, DFR] = await Promise.all([deafScene('deaf'), deafScene('deaf-red', { redWait: true, script: mut('  jumpAct = { entry, at: Date.now(), ended: false, bound: setTimeout(() => jumpStopBound(entry), JUMP_STOP_BOUND_MS) };', '  jumpAct = { entry, at: Date.now(), ended: false, bound: null };', 'no-bound') })]);
  const { w, ran } = DF0;
  const b = back(w), lost = w.rec((r) => r.type === 'jump_result');
  ok(ran && !!b && b.text === TEXT && b.fromName === FROM && !!lost && lost.did === 'lost' && /did not stop/.test(lost.why), 'a «now» whose interrupt the CLI never answers: past its bound the message GOES BACK (its words, no mode: the hub returns its slot and it rides the next turn), said once (jump_result lost)', { b, lost });
  await w.end();
  const r = DFR;
  ok(!back(r.w), 'RED CONTROL (no bound, in a copy): the message waits behind a turn that never ends — for ever');
  await r.w.end();
});

// ── 8: a person's own Stop and Steer work as before ──
section('8 — a person\'s own Stop and Steer, as before', async (ok) => {
  const { w } = await deafScene('person', { personStop: true });
  const drop = w.rec((r) => r.type === 'queue_dropped' && Array.isArray(r.items) && r.items.some((x) => x.msgId === 'm-later'));
  const b = back(w);
  const why = (w.rec((r) => r.type === 'jump_result') || {}).why;
  ok(w.recs.some((r) => r.type === 'input_handover' && r.state === 'handed') && !!drop && !!b && b.text === TEXT && why === 'a Stop dropped it before it ran', 'the person\'s Steer is handed to the running turn as before; the person\'s Stop drops what is held (their own words back in the composer) and hands the waiting jump BACK to the hub (never the person\'s composer)', { drop: !!drop, b: !!b });
  await w.end();
});

// ── an idle process; the refusals ──
section('idle and refused — the wake it is; a level it does not serve', async (ok) => {
  const w = start('idle');
  await until(() => (recOf(w.meta) || {}).childPid > 1, 8000);
  w.holdChild();
  w.send(frame('now'));
  await until(() => !!pr(w) && w.delivered().some((x) => x.text === TEXT), 6000);
  const p = pr(w);
  ok(!!p && p.mode === 'turn' && p.jump.did === 'ran' && !notice(w), 'an idle wrapper runs the message now as the wake it is (mode turn, did «ran»): no head, no notice — the level unused', p);
  w.send(frame('gap')); w.send({ ...frame('now'), kind: 'notification' }); w.send({ ...frame('now'), jump: undefined });
  await until(() => w.all((r) => r.type === 'peer_result' && r.ok === false).length >= 3, 6000);
  const no = w.all((r) => r.type === 'peer_result' && r.ok === false);
  ok(no.length === 3 && no.every((r) => r.mode === 'undelivered' && r.text === TEXT), 'a gap (Claude\'s CLI inbox carries it), a notification, a frame with no level: each refused with its words back — never a plain message here', no.map((r) => r.reason));
  const caps = (recOf(w.meta) || {}).caps || {};
  ok(JSON.stringify(caps.jumpLevels) === JSON.stringify(['now', 'kill']), 'the advert: this process serves «now» and «kill»', caps.jumpLevels);
  await w.end();
});

// ── 7: a terminal conversation adverts no level; 8: nothing synchronous on the rung; (a) the jump frame ALONE; 6: the money ──
const D0 = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const { noteJumpRecords: NJ0 } = require(path.join(REPO, 'src/server/stdout/claude-stream-json.js'));
const LADDER = 'src/server/conversation-deliver.js';
const LSRC = read(LADDER);
let worlds = 0;
const B = 'b0b0b0b0-2222-4000-8000-000000000002';
/** the REAL ladder over one claude session (`mode`), its side file the caps given (or a REAL wrapper's own); `inbox` = its CLI inbox too */
function ladder({ DELIVER = D0, mode = 'chat', caps = { jumpLevels: ['now', 'kill'] }, inbox = true, pty = null } = {}) {
  const dataDir = path.join(ROOT, 'l' + (++worlds));
  fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
  const s = { claudeSessionId: B, name: 'beta', mode, backend: 'claude', cwd: '/tmp', _isStreaming: true, _turnStateSeen: true, _lastPtyDataAt: Date.now() };   // busy: a chat by its record, a terminal by its output
  const frames = [], posts = [], spends = [], releases = [];
  s.pty = pty || { write: (l) => frames.push(JSON.parse(String(l))) };
  const sessions = new Map([['w-beta', s]]);
  if (caps) fs.writeFileSync(path.join(dataDir, 'session-buffers', 'w-beta.json'), JSON.stringify({ pid: process.pid, startedAt: Date.now(), mode, caps }));
  const deliver = DELIVER.create({
    dataDir, activeSessions: sessions, serverSetting: () => undefined,
    peerMsg: { findPeer: (cid) => (inbox && cid === B ? { name: cid, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); return { ok: true }; } },
    emitPeerCard: () => { },
    authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }),
    noteSpend: (c) => { spends.push(c); }, releaseSpend: (c) => { releases.push(c || {}); },
    getHosts: () => ({}), getConvIndex: () => ({ ownerHost: () => null }),
  });
  return { s, dataDir, deliver, frames, posts, spends, releases };
}
const jumpTo = (L, level = 'now') => L.deliver.deliverToConversation(B, TEXT, { kind: 'peer', jump: level, jumpShared: true, fromName: FROM, jumpId: 'agent-groups:g-00000001:gm-1' });
section('7 / 8 / (a) / 6 — the hub: the chat-jump rung', async (ok) => {
  // 7: a TERMINAL conversation
  const t = ladder({ mode: 'terminal' });
  ok(t.deliver.jumpVerdict(B, 'now').ok === false && t.deliver.jumpVerdict(B, 'kill').code === 'jump-unserved', 'FENCE 7: a terminal Claude conversation adverts no level — «now» and «kill» unserved (even a side file naming levels is not a chat wrapper\'s)', t.deliver.jumpVerdict(B, 'now'));
  ok(!/jumpLevels/.test(read('data/bin/pty-wrapper.js')), 'FENCE 7: the terminal wrapper (data/bin/pty-wrapper.js) adverts no level at all');
  const DT = M.load(LADDER, editAnchor(LSRC, "        if (s.mode !== 'chat' || !s.pty || s.host) continue;   // B-60a0 U3 fence 7: a TERMINAL conversation has no chat wrapper — no level", "        if (!s.pty || s.host) continue;", LADDER), 'terminal');
  const tr = ladder({ DELIVER: DT, mode: 'terminal' });
  ok(tr.deliver.jumpVerdict(B, 'now').ok === true, 'RED CONTROL (the finder without the chat check, in a copy): the terminal conversation is served');
  // (a): ONE frame, never the inbox too
  const a = ladder();
  const ra = await jumpTo(a);
  ok(ra.ok === true && ra.lane === 'chat-jump' && ra.jumpHanded === 'now' && a.frames.length === 1 && a.frames[0].type === 'peer-message' && a.frames[0].jump === 'now' && a.frames[0].text === TEXT && a.posts.length === 0, 'r13950 (a): a Claude conversation with a CLI inbox AND a chat wrapper that serves the level — ONE jump frame, nothing posted to the inbox', { ra, frames: a.frames.length, posts: a.posts.length });
  const DA = M.load(LADDER, editAnchor(LSRC, "        const look = noWake || jumpServed ? null : lookPeer(cid);", "        const look = noWake ? null : lookPeer(cid);", LADDER), 'inbox-too');
  const ax = ladder({ DELIVER: DA });
  const rax = await jumpTo(ax);
  ok(ax.posts.length === 1 && !rax.jumpHanded, 'RED CONTROL (the inbox rung not skipped, in a copy): the inbox takes the message — the level never reaches the wrapper', { posts: ax.posts.length, rax });
  const DB = M.load(LADDER, editAnchor(LSRC, "          return { ok: true, lane: 'chat-jump', kind, steered: false, queued: true, since, peerName: cj.s.name || null, jumpHanded: jumpServed };\n", '', LADDER), 'both');
  const bx = ladder({ DELIVER: DB });
  const rbx = await jumpTo(bx);
  ok(bx.frames.length === 1 && rbx.ok === false, 'RED CONTROL (the rung that does not end at its write, in a copy): the frame is written AND the door refuses — the message would ride the next turn too (both roads)', { frames: bx.frames.length, rbx });
  // 8: nothing synchronous on the rung
  const rung = LSRC.slice(LSRC.indexOf('      const cj = jumpServed ? findChatJumper(cid) : null;'), LSRC.indexOf('      if (jumpServed) return doorRefusal;'));
  const finder = LSRC.slice(LSRC.indexOf('  function findWrapperPeer('), LSRC.indexOf('  function findChatJumper('));
  const syncIn = (t) => /\b\w+Sync\(|\bexecSync\b|\bspawnSync\b/.test(t);
  ok(rung.length > 500 && finder.length > 200 && !syncIn(rung) && !syncIn(finder) && /wrapperCaps\(/.test(finder), 'FENCE 8: the chat-jump rung and its finder make no synchronous call (the caps are the held ones — wrapperCaps; the sent record and the reservation ride their writers)');
  ok(syncIn(rung + "\n fs.readFileSync('/x');"), 'RED CONTROL (a planted synchronous read): the same reader is red');
  // 6: the money — the REAL wrapper behind the REAL ladder, the REAL reader function between them
  const money = async (tag, { NJ = NJ0, deaf = false } = {}) => {
    const dataDir = path.join(ROOT, 'money-' + tag); fs.mkdirSync(path.join(dataDir, 'session-buffers'), { recursive: true });
    const w = start('money-' + tag, { metaFile: path.join(dataDir, 'session-buffers', 'w-beta.json'), bufFile: path.join(dataDir, 'session-buffers', 'w-beta.buf'), env: deaf ? { STAND_IN_DEAF: '1', CLAUDE_WEBUI_JUMP_STOP_MS: '300' } : {}, args: ['--resume', B] });
    await until(() => (recOf(w.meta) || {}).childPid > 1, 8000);
    w.holdChild();
    const ran = await w.running('HOLD-M the long thing');
    const s = { claudeSessionId: B, name: 'beta', mode: 'chat', backend: 'claude', cwd: '/tmp', _isStreaming: true, _turnStateSeen: true, pty: { write: (l) => w.k.stdin.write(l) } };
    const spends = [], releases = [];
    const deliver = D0.create({
      dataDir, activeSessions: new Map([['w-beta', s]]), serverSetting: () => undefined,
      peerMsg: { findPeer: () => null, postToPeer: async () => ({ ok: false }) }, emitPeerCard: () => { },
      authorizeSpend: () => ({ ok: true, identity: { key: 'slot-1' }, hold: { n: 1 } }),
      noteSpend: (c) => { spends.push(c); }, releaseSpend: (c) => { releases.push(c || {}); },
      getHosts: () => ({}), getConvIndex: () => ({ ownerHost: () => null }),
    });
    let fed = w.recs.length;
    const feed = () => { for (; fed < w.recs.length; fed++) NJ(s, 'w-beta', w.recs[fed], deliver, { refreshPids: () => { } }); };
    const r = await jumpTo({ deliver }, 'now');
    await until(() => { feed(); return deaf ? !!back(w) : (w.delivered().some((x) => x.text === `${HEAD('now')}\n${TEXT}`) && w.recs.filter((x) => x.type === 'result').length >= 2); }, 10000);
    await sleep(100); feed();
    return { w, r, spends, releases, deliver, ran };
  };
  const NJSRC = read('src/server/stdout/claude-stream-json.js');
  const NJR = M.load('src/server/stdout/claude-stream-json.js', editAnchor(NJSRC, "    try { if (qcid) deliverRef?.settleRpcDelivery?.(qcid, { ok: msg.ok !== false, mode: msg.mode || null }); } catch (e) { console.warn(`[deliver] ${id}: spend settle failed: ${e.message}`); }\n", '', 'src/server/stdout/claude-stream-json.js'), 'no-settle').noteJumpRecords;
  const [m1, m2, m3] = await Promise.all([money('carried'), money('back', { deaf: true }), money('red', { NJ: NJR })]);
  const res = m1.spends.filter((c) => c.reservation && !c.carried), conv = m1.spends.filter((c) => c.reservation && c.carried);
  ok(m1.ran && m1.r.ok === true && m1.r.jumpHanded === 'now' && res.length === 1 && conv.length === 1 && conv[0].reservation === res[0].reservation && m1.releases.length === 0, 'FENCE 6: the jump that stopped a turn is ONE billed turn — the slot RESERVED at the write, CONVERTED once when the frame\'s turn started (the wrapper\'s answer, its queue and the turn read by the real reader), nothing returned', { spends: m1.spends.map((c) => ({ reservation: c.reservation, carried: !!c.carried })), releases: m1.releases.length });
  await m1.w.end();
  const res2 = m2.spends.filter((c) => c.reservation && !c.carried);
  ok(res2.length === 1 && !m2.spends.some((c) => c.carried) && m2.releases.some((c) => c && c.reservation === res2[0].reservation) && m2.deliver.stashCount(B) === 1, 'FENCE 6: a jump that never ran gives its slot BACK (the reservation returned) and its words ride the next turn (the stash)', { spends: m2.spends.length, releases: m2.releases, stash: m2.deliver.stashCount(B) });
  await m2.w.end();
  ok(!m3.spends.some((c) => c.carried), 'RED CONTROL (the reader without the settle, in a copy): the reservation is never carried — the jump\'s turn would be counted as owed for ever', m3.spends.map((c) => !!c.carried));
  await m3.w.end();
});

// THE RUN: two waves side by side (each wave's wrappers at once), then every verdict said in the sections' order
const said = new Map();
const runOne = async (i) => {
  const [title, fn] = SECTIONS[i];
  const out = [];
  const okc = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok() was handed a ${typeof c} as its condition (arguments swapped, or not a verdict): ${n}`); out.push(['ok', c, n, e]); };
  okc.note = (s) => out.push(['note', s]);
  try { await fn(okc); } catch (e) { out.push(['ok', false, `${title}: the section threw (${(e && e.stack) || e})`]); }
  said.set(i, [title, out]);
};
ok(SECTIONS.length === 8, `eight sections (${SECTIONS.length})`);
for (const wave of [[0, 1, 2, 3], [4, 5, 6, 7]]) await Promise.all(wave.filter((i) => i < SECTIONS.length).map(runOne));
for (let i = 0; i < SECTIONS.length; i++) {
  const [title, out] = said.get(i) || [SECTIONS[i][0], [['ok', false, 'the section never ran']]];
  console.log(title);
  for (const x of out) { if (x[0] === 'note') console.log('  ' + x[1]); else ok(x[1], x[2], x[3]); }
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
