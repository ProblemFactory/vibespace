#!/usr/bin/env node
// scripts/test-conversation-facts-wrapper.mjs — THE WRAPPER KEEPS THE CONVERSATION'S FACTS (lane conversation-facts, majordomo
// piece 2; 主开发's ruling 2026-11-17, road A). MEASURED FIRST: after a hub restart with no page, 0 of 12 idle chat fixtures
// read known for background tasks, timers and idle age — the hub held them in memory only. The wrapper reads every record
// from its CLI's first line and outlives every restart, so it keeps them (src/conversation-facts.js factsStep, memory only,
// per record) and writes them with the sidecar writes it already makes — never a write per record.
// On the REAL data/bin/chat-wrapper.js over the stand-in CLI (scripts/fixtures/claude-stand-in-cli.cjs — BGSET- / BGEMPTY- /
// WAKE- / BURST- / BGWAIT-): the sidecar's facts after a plain turn, a background set, an emptied set, a fired wakeup; the writes
// counted over a burst of 2000 records (RED CONTROL: a copy that writes per record); the minute flush under a scaled clock
// (scripts/fixtures/clock-scale.cjs); a failed sidecar write never stops it.
//   C  主开发's condition on treeUsage's synchronous child walk: no single synchronous stretch of conversations.list holds the loop for
//      50 ms at 84 conversations × 15 processes (a stand-in process table), RED at a 60 ms block.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { stopWrapper, scratch } from './scratch.mjs';
import { checker } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const CF = require(path.join(REPO, 'src/conversation-facts.js'));
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const ad = new ClaudeCodeAdapter({ buffersDir: os.tmpdir() });
const WRAPPER = path.join(REPO, 'data/bin/chat-wrapper.js');
const STAND_IN = path.join(REPO, 'scripts/fixtures/claude-stand-in-cli.cjs');
const CLOCK = path.join(REPO, 'scripts/fixtures/clock-scale.cjs');
const ROOT = scratch('conversation-facts-wrapper');
fs.mkdirSync(ROOT, { recursive: true });
const atExit = [];
const cleanup = () => { for (const f of atExit.splice(0)) { try { f(); } catch { } } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const { ok, counts } = checker();   // B-119d: THE ONE checker (scripts/lib/check.mjs) — a condition is a boolean, a name a string, else it throws
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await f()) return true; await sleep(30); } return !!(await f()); };

// ── B · the REAL wrapper ────────────────────────────────────────────────────────────────────────────────────────────────
console.log('B · the REAL data/bin/chat-wrapper.js over the stand-in CLI');
/** A preload that counts the wrapper's sidecar writes (each one is a rename onto the meta file) — test-only. */
const COUNTER = path.join(ROOT, 'count-meta-writes.cjs');
fs.writeFileSync(COUNTER, "'use strict';\nconst fs = require('fs');\nconst meta = process.argv[3], out = process.env.META_WRITES_FILE;\nconst real = fs.renameSync;\nfs.renameSync = function renameSync(a, b) { const r = real.apply(fs, arguments); if (out && b === meta) { try { fs.appendFileSync(out, Date.now() + '\\n'); } catch { } } return r; };\n");
async function boot(label, { wrapper = WRAPPER, clock = 0, program = STAND_IN } = {}) {
  const dir = fs.mkdtempSync(path.join(ROOT, label + '-'));
  const writes = path.join(dir, 'writes.txt');
  const argv = ['-r', COUNTER, ...(clock ? ['-r', CLOCK] : []), wrapper, path.join(dir, 's.buf'), path.join(dir, 's.json'), process.execPath, program];
  const w = spawn(process.execPath, argv, { stdio: ['pipe', 'pipe', 'pipe'], env: { PATH: process.env.PATH, HOME: dir, META_WRITES_FILE: writes, STAND_IN_LONG_MS: '200', ...(clock ? { CLOCK_SCALE: String(clock) } : {}) } });
  atExit.push(() => { try { w.kill('SIGKILL'); } catch { } });
  const recs = []; let lb = '';
  w.stdout.setEncoding('utf8');
  w.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) >= 0) { const l = lb.slice(0, i); lb = lb.slice(i + 1); try { const r = JSON.parse(l); r.__at = Date.now(); recs.push(r); } catch { } } });
  w.stderr.on('data', () => { });
  let n = 0;
  const h = {
    dir, w, recs,
    say: (text) => w.stdin.write(ad.formatChatInput(text, 'm' + (++n)).stdinPayload + '\n'),
    results: () => recs.filter((r) => r.type === 'result').length,
    meta: () => { try { return JSON.parse(fs.readFileSync(path.join(dir, 's.json'), 'utf8')); } catch { return null; } },
    writes: () => { try { return fs.readFileSync(writes, 'utf8').trim().split('\n').filter(Boolean).map(Number); } catch { return []; } },
    turn: async (text) => { const r0 = h.results(); h.say(text); return until(() => h.results() > r0, 10000); },
    stop: () => stopWrapper(w, { dir }),
  };
  await until(() => h.meta() !== null, 5000);
  return h;
}
{
  // A CHAT THAT IS CLEARED (row B-8656): with the clear's own line the goal and the steps of the conversation before go from the sidecar, and it says when; what is set behind that line stands
  const A = 'c1ea0000-0000-4000-8000-00000000000a', B = 'c1ea0000-0000-4000-8000-00000000000b', program = path.join(ROOT, 'clears.cjs');
  const out = (n) => { const id = n < 2 ? A : B, line = (o) => ({ session_id: id, uuid: `c1ea0000-0000-4000-9000-00000000000${n}`, ...o }), goal = (condition) => line({ type: 'attachment', attachment: { type: 'goal_status', met: false, condition } }), end = line({ type: 'result', subtype: 'success', is_error: false, num_turns: 1, result: '', total_cost_usd: n });
    return n === 1 ? [goal('mend the pier'), line({ type: 'assistant', message: { id: 'm1', role: 'assistant', model: 'claude-opus-4-1', content: [{ type: 'tool_use', id: 't1', name: 'TodoWrite', input: { todos: [{ content: 'planks', status: 'in_progress', activeForm: 'planks' }] } }] } }), end] : n === 2 ? [{ ...line({}), type: 'conversation_reset', session_id: A, new_conversation_id: B, trigger: 'clear' }, end] : [goal('paint it'), end]; };
  fs.writeFileSync(program, `const lines = ${JSON.stringify({ 1: out(1), 2: out(2), 3: out(3) })}; let n = 0, b = ''; const put = (o) => process.stdout.write(JSON.stringify(o) + '\\n'); process.stdin.on('data', (d) => { b += d; let i; while ((i = b.indexOf('\\n')) >= 0) { const l = b.slice(0, i); b = b.slice(i + 1); let r = null; try { r = JSON.parse(l); } catch { } if (r && r.type === 'user') for (const o of lines[++n] || []) put(o); } });`);
  const c = await boot('clears', { program }), side = () => { const m = c.meta() || {}; return [m.goal || null, (m.todos || []).length, Number(m.clearedAt) > 0]; }, reads = async (want) => { await until(() => JSON.stringify(side()) === JSON.stringify(want), 5000); return side(); };
  await c.turn('one'); const had = await reads(['mend the pier', 1, false]); await c.turn('two'); const gone = await reads([null, 0, true]); await c.turn('three'); const next = await reads(['paint it', 0, true]);
  ok(JSON.stringify([had, gone, next]) === JSON.stringify([['mend the pier', 1, false], [null, 0, true], ['paint it', 0, true]]), 'a clear\'s line on its program\'s stream: the goal and the steps go from the sidecar, with the moment; a goal of the next conversation stands', { had, gone, next });
  await c.stop();
}
{
  const h = await boot('facts');
  const m0 = h.meta();
  ok(!!m0 && !!m0.caps && m0.caps.facts === CF.FACTS_VERSION && !!m0.facts && m0.facts.fromStart === true && m0.facts.bg === null && m0.facts.cli === null && Array.isArray(m0.facts.tools), 'at its start the sidecar advertises caps.facts and holds a tracker read from the CLI\'s first line', m0 && { caps: m0.caps, facts: m0.facts });
  ok(!!(await h.turn('hello')), 'a plain turn answers');
  ok(!!(await until(() => { const f = h.meta()?.facts; return f && f.bg === null && f.cli === '2.1.312'; }, 3000)) && Array.isArray(CF.trackedFacts(CF.factsFromSidecar(h.meta().facts), { keeps: { background: true, timers: true, lastRecordAt: true }, turn: 'idle' }).background), 'after a plain turn the sidecar RECORDS the version the CLI stated and no set seen (observations only) — the HUB judges the measured build\'s silence as known-empty (the empty set (the CLI\'s init named a level-publishing version)', h.meta()?.facts);
  const lastRec = h.recs.filter((r) => r.type !== '_stdin_ack').at(-1).__at;
  ok(!!(await until(() => { const f = h.meta()?.facts; return f && Math.abs(f.at - lastRec) < 400; }, 3000)), 'the sidecar\'s record time is the turn\'s last record (written with the turn-end write)', { at: h.meta()?.facts?.at, lastRec });
  await h.turn('BGSET- start it');
  ok(!!(await until(() => h.meta()?.facts?.bg?.length === 1 && h.meta().facts.bg[0].description === 'a dev server', 3000)), 'a background set: the sidecar holds it (id, type, description)', h.meta()?.facts);
  await h.turn('BGEMPTY- it ended');
  ok(!!(await until(() => Array.isArray(h.meta()?.facts?.bg) && h.meta().facts.bg.length === 0, 3000)), 'the set went empty: the sidecar says so', h.meta()?.facts);
  ok(h.meta()?.facts?.wake === false, 'no wakeup recorded yet');
  await h.turn('WAKE- a fired loop wakeup');
  ok(!!(await until(() => h.meta()?.facts?.wake === true, 3000)), 'a fired wakeup: the one-way mark the record states is in the sidecar', h.meta()?.facts);
  const back = CF.trackedFacts(CF.factsFromSidecar(h.meta().facts), { keeps: { background: true, timers: true, lastRecordAt: true }, turn: 'idle' });
  ok(Array.isArray(back.background) && back.timersWhy === CF.WHY.timerSet && Number.isFinite(back.idleSince), 'what a restarted hub reads from this sidecar: the set known, timers «it set a CLI timer», an idle age', back);
  // round two, answer 1 (+ round three): the task records AS SEEN and the background ask, kept by the REAL wrapper; the hub subtracts.
  // The stand-in follows 主开发's measured order on 2.1.322: the set names the shell BEFORE its start; at the end the outcomes, THEN the set empty.
  const K3 = { keeps: { background: true, timers: true, lastRecordAt: true }, turn: 'idle' };
  await h.turn('BGSHELL- a dev server in the background');
  ok(!!(await until(() => { const f = h.meta()?.facts; return f && Array.isArray(f.bgStarted) && f.bgStarted.length === 1 && f.bgStarted[0].kind === 'local_bash' && Array.isArray(f.bgStarted[0].seen) && Array.isArray(f.bgAsk) && f.bgAsk.includes('Bash'); }, 3000)),
    'a shell asked to run in the background: the sidecar holds its start (the kind as stated, its later kinds nested) and the ask', h.meta()?.facts);
  const mid = CF.trackedFacts(CF.factsFromSidecar(h.meta().facts), K3);
  ok(Array.isArray(mid.background) && mid.background.length === 1, 'what a restarted hub reads while it runs: the set names it — busy, known', mid);
  await h.turn('BGDONE- it ended');
  ok(!!(await until(() => { const t = (h.meta()?.facts?.bgStarted || [])[0]; return t && t.seen.includes('task_updated:completed') && t.seen.includes('task_notification:completed') && Array.isArray(h.meta().facts.bg) && h.meta().facts.bg.length === 0; }, 3000)),
    'its outcomes: the sidecar holds them as stated, nested in the task, and the set published empty', h.meta()?.facts);
  const sh = CF.trackedFacts(CF.factsFromSidecar(h.meta().facts), K3);
  ok(Array.isArray(sh.background) && sh.background.length === 0, 'what a restarted hub reads after it ended: known-empty — a background shell is a measured kind (2.1.322) and its outcomes are seen', sh);
  await h.stop();
}
{
  // A HELPER THAT WAITS FOR ITS OWN HELPERS (row B-939e; declared by Claude Code 2.1.335, seen in no run): its marked notification is no end.
  // The sidecar keeps its task and says that it waits — what a restarted hub reads — until the task starts again or is killed
  const K = { keeps: { background: true, timers: true, lastRecordAt: true }, turn: 'idle' }, CALL = 'toolu_stand_in_wait';
  const walk = async (label, more) => {
    const h = await boot(label, more), seen = {};
    for (const t of ['BGWAIT', 'BGAGAIN', 'BGMARK', 'BGKILL']) {
      await h.turn(t + '- the helper');
      const word = t === 'BGKILL' ? 'task_updated:killed' : 'task_started', want = { BGWAIT: 0, BGAGAIN: 1, BGMARK: 0, BGKILL: 0 }[t];
      await until(() => { const f = h.meta()?.facts; return !!f && Array.isArray(f.bg) && f.bg.length === want && (f.bgStarted || []).length === 1 && (t !== 'BGKILL' || f.bgStarted[0].seen.includes(word)); }, 3000);
      await sleep(700);   // …and the turn's own sidecar write behind it
      const m = h.meta() || {}, task = (m.tasks || {})[CALL], b = CF.trackedFacts(CF.factsFromSidecar(m.facts), K).background;
      seen[t] = `${task ? task.status + (task.waits === true ? ' waits' : '') : 'none'} | ${Array.isArray(b) ? b.map((x) => x.id).join() || 'nothing' : 'not known'}`;
    }
    await h.stop();
    return seen;
  };
  const got = await walk('waits');
  ok(got.BGWAIT === 'running waits | wait-stand-in-1', 'B-939e a helper that finished a turn and waits for its own: the sidecar keeps the task, says that it waits, and the conversation still has work', got);
  ok(got.BGAGAIN === 'running | wait-stand-in-1' && got.BGMARK === 'running waits | wait-stand-in-1', 'B-939e …it goes on (a start ends the wait), and waits once more', got);
  ok(got.BGKILL === 'none | nothing', 'B-939e …killed while it waits, by a patch that names the task alone: the task is gone and nothing is left to do', got);
  // RED CONTROL: a wrapper that drops the task at any notification, as released
  const wrapSrc = fs.readFileSync(WRAPPER, 'utf8'), KEEP = "      if (t) t.waits = true; else delete meta.tasks[msg.tool_use_id];\n";
  ok(wrapSrc.split(KEEP).length === 2, 'the wrapper\'s rule for a waiting helper is in it once (the mutation anchor)');
  const old = await walk('waits-red', { wrapper: mutantCopies('conversation-facts-waits-wrapper', REPO).write('data/bin/chat-wrapper.js', wrapSrc.replace(KEEP, '      delete meta.tasks[msg.tool_use_id];\n'), 'drops-the-waiting') });
  ok(old.BGWAIT === 'none | wait-stand-in-1' && old.BGMARK === 'none | wait-stand-in-1', 'B-939e CONTROL a wrapper that drops the task at the marked notification: its list forgets the helper — the legs above would be red', old);
}
{
  // THE HUB'S BOOT reads the observations ONLY from the wrapper it adopts, PROVEN FROM THAT PROCESS'S STAT ALONE (round two,
  // must 1 — src/server/boot-restore.js → CF.adoptionProof over proc-identity birthReading; B-03af: the wrapper's OWN birth in
  // its sidecar — pidStart + pidBoot — judged in one clock, the kernel's start ticks; the same reads here, on the REAL wrapper)
  const h = await boot('adopt');
  await h.turn('hello');
  await until(() => h.meta()?.facts?.cli === '2.1.312', 3000);
  const meta = h.meta();
  const PI = require(path.join(REPO, 'src/proc-identity.js'));
  const proofOf = (m) => { const p = m && Number.isInteger(m.pid) ? m.pid : 0; return CF.adoptionProof(m, p > 1 ? PI.birthReading(p, { start: m.pidStart, boot: m.pidBoot }) : null); };
  const proof = proofOf(meta);
  const got = CF.factsAtAdoption(meta, proof.pid, proof.why);
  ok(meta.pid === h.w.pid && proof.pid === h.w.pid && got.fromStart === true && got.cli === '2.1.312', 'a hub booting over this sidecar ADOPTS its observations: the pid it names is the live wrapper, alive and born before its file', { pid: meta.pid, wrapper: h.w.pid, proof, got });
  ok(meta.pidStart === PI.startToken(h.w.pid) && meta.pidBoot === PI.bootToken() && PI.birthReading(meta.pid, { start: meta.pidStart, boot: meta.pidBoot }).verdict === 'same',
    'B-03af the real wrapper\'s sidecar carries ITS OWN birth (start ticks in startToken\'s form + the boot id): the adoption is judged in one clock', { pidStart: meta.pidStart, pidBoot: meta.pidBoot });
  const noObs = { ...meta }; delete noObs.facts;
  const young = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { stdio: 'ignore' });
  await sleep(100);
  const recycled = { ...meta, pid: young.pid, startedAt: Date.now() - 30000 };   // a file born 30 s BEFORE the process its pid names: a recycled pid's shape (its birth is the wrapper's: another process)
  const olderShape = { ...recycled }; delete olderShape.pidStart; delete olderShape.pidBoot;   // the same file from an OLDER wrapper (no birth)
  const po = proofOf(olderShape);
  const pr = proofOf(recycled);
  const gone = new Promise((r) => young.once('exit', r)); young.kill(); await gone;
  ok(CF.factsAtAdoption(noObs, proofOf(noObs).pid).old === true && pr.pid === -1 && /another process/.test(pr.why) && CF.factsAtAdoption(recycled, pr.pid, pr.why).old === true && po.pid === -1 && /could not be proven/.test(po.why),
    'CONTROL a sidecar without observations reads «old wrapper»; one whose pid names another process (its birth differs) is not adopted, nor an older one whose pid started after its file (could not be proven)', { pr, po });
  // the boot site's source pin lives in the FAST suite (test-conversation-facts §E — round w57qbqw4n: pins belong there)
  await h.stop();
}
{
  // THE STAMP COSTS NOTHING PER RECORD: the writes over a burst of 2000 records
  const burst = async (h) => { await h.turn('hello'); await sleep(900); const w0 = h.writes().length; const ok1 = await h.turn('BURST- go'); await sleep(900); return { ok: ok1, writes: h.writes().length - w0, records: h.recs.filter((r) => r.type === 'assistant').length }; };
  const h = await boot('burst');
  const b = await burst(h);
  ok(!!b.ok && b.records >= 2000 && b.writes >= 1 && b.writes <= 4, `a turn of 2000 records costs ${b.writes} sidecar write(s) — the turn's own (≤ 4), never one per record`, b);
  await h.stop();
  // RED CONTROL: a copy whose step writes per record — it forgets what it wrote last, for persistMeta writes nothing where nothing in it changed (row B-f955)
  const MUT = mutantCopies('conversation-facts-wrapper', REPO);
  const src = fs.readFileSync(WRAPPER, 'utf8');
  const NEEDLE = '  if (changed) { scheduleMeta(); return; }';
  ok(src.split(NEEDLE).length === 2, 'the wrapper\'s write rule is in it once (the mutation anchor)');
  const red = MUT.write('data/bin/chat-wrapper.js', src.replace(NEEDLE, "  metaText = ''; persistMeta(); return;"), 'write-per-record');
  const hr = await boot('burst-red', { wrapper: red });
  const br = await burst(hr);
  ok(!!br.ok && br.writes >= 1000, `CONTROL a wrapper that writes per record: ${br.writes} writes over the same burst — the leg above would be red`, br);
  await hr.stop();
}
{
  // the record time rides the next write — or, when nothing wrote for a minute, ONE write then (a scaled clock: 1 min = 1 s)
  const h = await boot('flush', { clock: 60 });
  await h.turn('hello');
  await sleep(1600);   // the turn's writes and its scaled minute's flush have run
  const w0 = h.writes().length;
  const t = await h.turn('BGSET- once'); // one change write (debounced with the turn's own: 500 ms, under a second — not scaled)
  await sleep(800);
  const w1 = h.writes().length;
  await sleep(2600);   // two scaled minutes with no record: at most one flush, then nothing (the flush re-arms only on a record)
  const w2 = h.writes().length;
  ok(!!t && w1 - w0 >= 1 && w2 - w1 <= 1, `after a turn, the minute flush writes at most once (${w2 - w1}) and then nothing while no record comes`, { w0, w1, w2 });
  const lastRec = h.recs.filter((r) => r.type !== '_stdin_ack').at(-1).__at;
  ok(Math.abs((h.meta()?.facts?.at || 0) - lastRec) < 400, 'the sidecar ends on the last record\'s time', { at: h.meta()?.facts?.at, lastRec });
  await h.stop();
}
{
  // a failed sidecar write never stops the wrapper — and the PREMISE that a write really failed is checked
  if (typeof process.getuid === 'function' && process.getuid() === 0) console.log('  ○ SKIP the refused-write leg — running as root, a 0555 folder refuses nothing');
  else {
    const h = await boot('rofs');
    await h.turn('hello');
    await sleep(700);
    const w0 = h.writes().length, m0 = JSON.stringify(h.meta());
    let answered = false, answered2 = false, alive = false, w1 = w0, unchanged = false;
    fs.chmodSync(h.dir, 0o555);
    try {
      answered = await h.turn('BGSET- while the folder refuses writes');
      await sleep(800);
      alive = h.w.exitCode === null && h.w.signalCode === null;
      answered2 = await h.turn('hello again');
      await sleep(800);
      w1 = h.writes().length; unchanged = JSON.stringify(h.meta()) === m0;
    } finally { fs.chmodSync(h.dir, 0o755); }
    ok(w1 === w0 && !!unchanged, 'PREMISE the folder really refused: no sidecar write landed (the rename counter and the file unchanged) though the set changed', { w0, w1, unchanged });
    ok(!!answered && !!answered2 && !!alive, 'with its sidecar folder refusing writes, the wrapper keeps answering turns (a failed write is caught)', { answered, answered2, alive });
    await h.stop();
  }
}

// ── C · THE LIST'S LONGEST SYNCHRONOUS STRETCH (moved here from the fast suite: a fast suite holds no wall-clock bound) ──
console.log('C · the list\'s longest synchronous stretch over a stand-in process table');
const COL = require(path.join(REPO, 'src/server/conversation-facts.js'));
const KEEPS = { sidecarFacts: { background: true, timers: true, lastRecordAt: true } };
const KEY_A0 = 'claude:e2e00000-0000-4000-8000-0000000000a1', KEY_B = 'claude:e2e00000-0000-4000-8000-0000000000b2', KEY_T = 'claude:e2e00000-0000-4000-8000-0000000000c3';
function fakeChat(name, step = []) { const st = CF.factsFresh(); for (const [rec, at] of step) CF.factsStep(st, rec, at); return { backend: 'claude', mode: 'chat', name, cwd: '/tmp', _convFacts: st }; }
const known = { capsOf: () => KEEPS, turnOf: () => 'idle', turnKnown: (s) => s.mode === 'chat', heldOf: () => 0, asksOf: () => [], goalOf: () => 'none', continueOf: () => ({ armed: false }),
  jobsOf: () => ({ running: 0, schedules: 0, nextFireAt: null, items: [] }), waitingOf: () => ({ notices: 0 }), handoverOf: () => false, browserOf: () => null,
  desktopOf: () => ({ desktop: { id: 'd1', name: 'Main' }, window: true }), desktops: () => [{ id: 'd1', name: 'Main' }], machineMem: async () => ({ memTotal: 64e9, memAvailable: 20e9 }), memOf: async () => 2e9 };
{
  // THE CHILD WALK (主开发 2026-11-17 (b)): treeUsage still reads the process table synchronously — accepted while NO single
  // synchronous stretch of the list holds the loop for 50 ms, at 84 conversations with trees of fifteen processes (a stand-in table)
  const { monitorEventLoopDelay } = await import('node:perf_hooks');
  const BF = require(path.join(REPO, 'src/browser-facts.js')), CI = require(path.join(REPO, 'src/cli-identity.js'));
  const FAKE = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-cfx-proc-'));
  fs.mkdirSync(path.join(FAKE, 'self'));
  const selfStat = fs.readFileSync('/proc/self/stat', 'utf8'), selfStatus = fs.readFileSync('/proc/self/status', 'utf8');
  let selfSmaps = ''; try { selfSmaps = fs.readFileSync('/proc/self/smaps_rollup', 'utf8'); } catch { }
  const put = (pid, kids) => {
    const d = path.join(FAKE, String(pid)); fs.mkdirSync(path.join(d, 'task', String(pid)), { recursive: true });
    fs.writeFileSync(path.join(d, 'task', String(pid), 'children'), kids.join(' ') + (kids.length ? ' ' : ''));
    fs.writeFileSync(path.join(d, 'stat'), selfStat.replace(/^\d+/, String(pid))); fs.writeFileSync(path.join(d, 'status'), selfStatus);
    fs.writeFileSync(path.join(d, 'smaps_rollup'), selfSmaps); fs.writeFileSync(path.join(d, 'cmdline'), 'node\0stand-in\0');
  };
  const sessions = new Map(), keys = new Map();
  for (let t = 0; t < 84; t++) {
    const r0 = 200000 + t * 100;   // root → 2 children → 6 grandchildren each = 15 processes
    put(r0, [r0 + 1, r0 + 2]); put(r0 + 1, [3, 4, 5, 6, 7, 8].map((k) => r0 + k)); put(r0 + 2, [9, 10, 11, 12, 13, 14].map((k) => r0 + k));
    for (let k = 3; k <= 14; k++) put(r0 + k, []);
    const s = { ...fakeChat('T' + t), _childPid: r0 }; sessions.set('sess-' + t, s); keys.set(s, 'claude:e2e00000-0000-4000-8000-' + String(t).padStart(12, '0'));
  }
  const tree = (block = null) => (pid) => BF.treeUsage(pid, { readChildren: (p) => { if (block && p === block) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 60); return CI.readChildPids(p, { procRoot: FAKE }); }, procRoot: FAKE });
  const longest = async (treeUsage) => {
    const S = COL.sourcesFrom({ treeUsage });
    const h = monitorEventLoopDelay({ resolution: 1 }); h.enable();
    const r = await COL.create({ activeSessions: sessions, keyOf: (s) => keys.get(s), ...known, memOf: S.memOf, passMs: 60000 }).list();
    await sleep(5); h.disable();
    return { ms: Math.round(h.max / 1e5) / 10, known: r.conversations.filter((c) => Number.isFinite(c.memBytes)).length, pids: 0, pass: r.pass.ms };
  };
  const m1 = await longest(tree());
  ok(m1.known === 84 && m1.ms < 50, `EVIDENCE (a wall-clock reading, the heavy suite only): 84 conversations × 15 processes — every tree measured, and the longest synchronous stretch of the list is ${m1.ms} ms (< 50; the pass took ${m1.pass} ms)`, m1);
  const m2 = await longest(tree(200500));
  ok(m2.ms >= 50, `CONTROL a tree whose walk blocks 60 ms in one stretch: the same instrument reads ${m2.ms} ms — the leg above would be red`, m2);
  fs.rmSync(FAKE, { recursive: true, force: true });
}

console.log(`\n${counts.pass} passed, ${counts.fail} failed`);
process.exit(counts.fail ? 1 : 0);
