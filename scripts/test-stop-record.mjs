#!/usr/bin/env node
// test-stop-record — B-1217 (lane bl-jobs, 主开发 r5932): THE STOP's FIRST REACH IS THE JOB's OWN TREE, KEPT AS IT RUNS. On the group rung
// (no scope lists what a job started) the job wrapper walks its own tree on a pace and keeps each member's identity in memory; at a
// stop the recorded members still alive — the same pid AND start — outside the job's group are signalled beside the walk at the stop.
// A process that left the tree by a double fork AFTER one pace, and dropped the job's environment (no mark for the machine's scan to
// find), is ended by the stop through the record alone. The machine's scan stays the LAST LOOK. What a stop could not look at — a record
// past its rows, a walk cut at its bound, a cut last look — rides the exit record (`reach`) to the run's own line and the journal,
// never an alarm, one sentence a cause (en / zh / ja).
// Fast, real processes: the REAL engine (memoryRungs: [] — the group rung) over a COPY of the real wrapper in a scratch data folder,
// its record's pace placed at 100 ms (the copy's one anchored line; the product's is 2 s) so a scene takes a second. Each law with
// its RED, an anchored copy.
// §5 (B-25a2, 主开发 r7981): what a record walk keeps out is judged from its LISTING — the decision pure on the wrapper as a module,
// and the probe's hold scene as a fast leg on the stand-in table (made-up hubs and children, the table's `adopt`), each with its red.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';
import { endId } from './lib/ends-by-identity.mjs';   // 2.369.426's kill law in a suite: a pid AND its start, read again at the signal

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
// 主开发 r9007 (2) / r9236 (lane bl-jobs — the split, in lane bl-ci's form of record 3257): the RED CONTROLS whose RUNS cost a second or more
// each (§1's three record scenes, §2's two words scenes — measured ALONE by probe 9be78996e, run 9be78996e-20261206011808-both) run in
// the heavy twin scripts/test-stop-record-reds.mjs (STOP_RECORD_REDS=1, this whole file), guarded where they stand, never re-indented;
// every law keeps its GREEN leg here, and the reds that run side by side or compiled (§5, §6, §7) stay
const REDS = process.env.STOP_RECORD_REDS === '1';
const toTwin = (what) => console.log(`  RED (${what}): run by the heavy twin test-stop-record-reds (r9236)`);
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const M = require('../src/job-model.js');
const { JobManager } = require('../src/jobs.js');
const PI = require('../src/proc-identity.js');
const L = await import(pathToFileURL(path.join(ROOT, 'src/lib/jobs-layout.js')).href);
const ZH = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default;
const JA = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-ja.js')).href)).default;
const D = scratch('stop-record'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });   // removed at the exit, AFTER the scenes' processes (r8930 (b), below)
// THE STAND-IN FOR THE MACHINE's PROCESS TABLE (主开发 r7673): this suite walks NO machine table and opens nothing it did not make. The
// suite's own process (the engine runs here), each wrapper copy (its header, in run()) and the engine's marked-walk child (this
// environment) read /proc through scripts/fixtures/stop-record/standin-proc.cjs: OUR processes for real (the trees of this suite and of
// each wrapper, and the table's `own`: what the scenes started and set free), two made-up STRANGERS from the table, nothing else
const STANDIN = path.join(ROOT, 'scripts/fixtures/stop-record/standin-proc.cjs'), TABLE = path.join(D, 'standin-table.json'), READS = path.join(D, 'standin-reads.log');
const STAT = (pid, comm) => `${pid} (${comm}) S 1 ${pid} ${pid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${2 ** 40} 0 0`;   // made up: a start past every real one
// 主开发 r7788, THE KILL LAW: a made-up stranger's number is one NO kernel hands out — 2^22 and above (the fixture's NEVER_A_PID_FROM,
// with how that is known); this suite cannot require the fixture before its environment is set, so the same bound is written here
// and §4 holds the two equal
const NEVER_A_PID = 2 ** 22, SA = NEVER_A_PID + 1001, SB = NEVER_A_PID + 1002;
const STRANGERS = [
  { pid: SA, files: { stat: STAT(SA, 'made-up-a'), environ: 'PATH=/usr/bin\0VIBESPACE_JOB_ID=jb-made-up-other\0', cmdline: 'sleep\0' + '300\0' } },
  { pid: SB, files: { stat: STAT(SB, 'made-up-b'), environ: 'HOME=/nowhere\0', cmdline: 'made-up\0' } },
];
const OWN = new Set();
const addOwn = (...pids) => { let more = false; for (const p of pids) if (Number(p) > 1 && !OWN.has(Number(p))) { OWN.add(Number(p)); more = true; } if (more || !fs.existsSync(TABLE)) { const tmp = `${TABLE}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify({ own: [...OWN], strangers: STRANGERS })); fs.renameSync(tmp, TABLE); }   /* r8947 the belt: the table is written WHOLE or not at all — a reader never meets it half-written */ };
addOwn();
Object.assign(process.env, { VS_STANDIN_TABLE: TABLE, VS_STANDIN_ROOT: String(process.pid), VS_STANDIN_LOG: READS, NODE_OPTIONS: `${process.env.NODE_OPTIONS || ''} --require ${STANDIN}`.trim() });
const SI = require(STANDIN);   // installed here too (the env above): the engine's own reads in this process go through it
/** a wrapper copy with the stand-in at its head (the engine builds the wrapper's environment from an allowlist: it is told here) */
const STANDIN_HEAD = `process.env.VS_STANDIN_TABLE = ${JSON.stringify(TABLE)}; process.env.VS_STANDIN_ROOT = ${JSON.stringify(String(process.pid))} + ',' + process.pid; process.env.VS_STANDIN_LOG = ${JSON.stringify(READS)}; require(${JSON.stringify(STANDIN)});   /* the suite's stand-in for the machine's process table (主开发 r7673) */\n`;
const standInCopy = (src) => anchored(src, "const fs = require('fs');\n", "const fs = require('fs');\n" + STANDIN_HEAD, 'the stand-in table at the copy\'s head');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
const WRAP = read('data/bin/job-wrapper.js');
const PACE = (src) => anchored(src, 'const RECORD = { paceMs: 2000,', 'const RECORD = { paceMs: 100,', 'the record at a 100 ms pace (the suite\'s clock)');
const caller = { conversationId: 'conv-rec', sessionId: 'sess-rec', sessionCreatedAt: 1, groups: new Set() };
const owner = { conversation: { backend: 'claude', id: 'conv-rec' }, sessionId: 'sess-rec', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const ours = [];   // identities of the processes the scenes start that may outlive them: ended at the exit, by identity only
const endOurs = () => { for (const id of ours.splice(0)) { try { endId(id, 'SIGKILL'); } catch { } } };
// r8930 (b) (主开发, lane bl-windows — the train's whole tier left 5 of this suite's processes in each zone): ONE exit hook, in this
// order — the scenes' processes are ended WHILE THE STAND-IN STILL SEES THEM (its table lives in D: every read of /proc in this process
// goes through it), and only then is D removed. The release removed D in an EARLIER hook: the stand-in, its table gone, showed none
// of the processes the scenes set free, each end read «gone», and nothing was signalled
process.on('exit', () => { endOurs(); try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });

/** one task on the real engine over the wrapper `src`: started, READY, stopped, its run judged — what it left and what it said */
async function run(src, tag, script, ready) {
  const dd = path.join(D, tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), standInCopy(src));
  const logs = [];
  const J = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
  J.init();
  const r = J.create({ kind: 'task', name: 'rec-' + tag, cmd: { argv: ['sh', '-c', script] }, owner }, caller);
  const job = J.jobs.get(r.job.id);
  const up = await until(async () => { await J._sweep(); const st = J._readStamp(job); if (st && st.pid) addOwn(st.pid); return !!st && J._verifyAlive(st) && fs.existsSync(ready); });   // the wrapper: ours (the table), wherever the engine started it
  const before = Date.now();
  J.stop(job);
  const ended = await until(async () => { await J._sweep(); const run0 = job.runs[job.runs.length - 1]; return !!(run0 && run0.endedAt); }, 15000);
  const run0 = job.runs[job.runs.length - 1] || {};
  const snap = J.snapshot(job);
  let log = ''; try { log = fs.readFileSync(path.join(J._ctlDir(job, run0.startedAt), 'current.log'), 'utf8'); } catch { }
  J.shutdown();
  return { up, ended, ms: Date.now() - before, run: run0, snap, logs, log };
}

// ════════ §1 THE RECORD and ITS KILL LAW ════════
console.log('§1 the record — what left the tree after one pace, without the job\'s environment, is ended by the stop through the record alone; a stranger that took a recorded number is never signalled; what the stop keeps out never enters the record');
// THE WITNESSES (r6110's must): two processes the SUITE starts and holds by identity, outside every job; a copy of the wrapper PLANTS two
// record rows at its stop — A's pid with ANOTHER start (a stranger that took a recorded member's number), B's pid with its TRUE start
// a witness is NOT this suite's child: the engine runs in this process, so this process is «the hub», and what runs under the hub is
// never a stop's (its keep-out, rightly) — a shell starts it in its own session in the background and ends: re-parented away from here
const witness = () => { const out = spawnSync('/bin/sh', ['-c', `setsid "${process.execPath}" -e 'setInterval(() => {}, 1e6)' </dev/null >/dev/null 2>&1 & echo $!`], { encoding: 'utf8' }); const pid = Number(String(out.stdout || '').trim()); if (pid > 1) addOwn(pid); const st = pid > 1 ? Number(PI.starttimeOf(pid)) : 0; const id = { pid, starttime: st, bootId: PI.bootIdOf() }; if (pid > 1) ours.push(id); return id; };
const plant = (src, a, b) => anchored(src, '  for (const r of recordNow()) if (r[2] !== process.pid', `  RECORD.rows.set('plant-a', [${a.pid}, ${a.starttime + 1}, ${a.pid}, 'witness-a']); RECORD.rows.set('plant-b', [${b.pid}, ${b.starttime}, ${b.pid}, 'witness-b']);   /* PLANTED: a stranger with another start; one with its own */\n  for (const r of recordNow()) if (r[2] !== process.pid`, 'the planted record rows');
// THE HUB's SHAPE (r6110 (a)): `node <checkout>/server.js` — the copy's checkout is this suite's scratch folder; the stand-in starts H
// (its own session, no environment) and ends after 0.5 s, so H's chain no longer reaches a hub at the stop
fs.writeFileSync(path.join(D, 'server.js'), "const [h] = process.argv.slice(2); require('child_process').spawn('setsid', ['env', '-i', '/bin/sh', '-c', 'echo $$ > ' + h + '; exec sleep 300'], { stdio: 'ignore' }); setTimeout(() => process.exit(0), 500);\n");
const idOf = (file) => { if (!fs.existsSync(file) || !/^\d+\s*$/.test(fs.readFileSync(file, 'utf8'))) return null; const pid = Number(fs.readFileSync(file, 'utf8').trim()); const st = Number(PI.starttimeOf(pid)); if (!(st > 0)) return null; const id = { pid, starttime: st, bootId: PI.bootIdOf() }; ours.push(id); return id; };
const recordScene = async (srcOf, tag) => {
  const G = path.join(D, `${tag}.g`), H = path.join(D, `${tag}.h`), READY = path.join(D, `${tag}.ready`);
  const A = witness(), B = witness();
  // the job: the hub stand-in in the background (H under it); A-subshell starts G (its own session, NO environment) and ends after 0.5 s
  // (G re-parented out of the tree); then READY
  const script = `"${process.execPath}" "${path.join(D, 'server.js')}" "${H}" & ( setsid env -i /bin/sh -c 'echo $$ > ${G}; exec sleep 300' & sleep 0.5 ); sleep 0.2; : > ${READY}; while :; do sleep 0.1; done`;
  const p = run(srcOf(A, B), tag, script, READY);
  await until(() => fs.existsSync(G) && fs.existsSync(H), 8000);
  addOwn(Number(fs.readFileSync(G, 'utf8').trim()) || 0, Number(fs.readFileSync(H, 'utf8').trim()) || 0);   // ours before they leave the tree
  const g = idOf(G), h = idOf(H);
  const r = await p;
  await sleep(150);
  const alive = (id) => (id ? PI.aliveIdentity(id) === true : null);
  return { ...r, g: !!g, h: !!h, gAlive: alive(g), hAlive: alive(h), aAlive: alive(A), bAlive: alive(B), said: r.log.split('\n').filter((l) => /job-wrapper\] stop/.test(l)).slice(0, 8), states: { a: PI.stateOf(A.pid), b: PI.stateOf(B.pid) }, ab: { a: [A.pid, A.starttime], b: [B.pid, B.starttime] } };
};
const REAL = (a, b) => plant(PACE(WRAP), a, b);
const R1 = await recordScene(REAL, 'rec');
ok(R1.up && R1.ended && R1.g && R1.h, 'PLANT (its witness): the job ran, G left its tree after one pace and the hub stand-in started H (each pid read from its own file), the stop ended the run', { up: R1.up, ended: R1.ended, g: R1.g, h: R1.h });
ok(R1.gAlive === false, 'the stop ENDED G — the record kept it (neither the walk at the stop, G having left the tree, nor the machine\'s scan, no mark, could)', { gAlive: R1.gAlive, log: R1.log.split('\n').filter((l) => /job-wrapper\] stop/.test(l)).slice(0, 6) });
ok(R1.aAlive === true, 'THE KILL LAW (r6110): a record row whose pid a STRANGER now holds — another start — is NEVER signalled: witness A alive with its own start', { aAlive: R1.aAlive, said: R1.said, states: R1.states, ab: R1.ab });
ok(R1.bAlive === false, '…its CONTROL: the same row with the TRUE start is the record\'s, and the stop ends it (witness B)', { bAlive: R1.bAlive, said: R1.said, states: R1.states, ab: R1.ab });
ok(R1.hAlive === true, 'r6110 (a): what the stop keeps out never enters the record — H, started under a hub\'s shape, is LEFT ALONE although its chain no longer reaches the hub at the stop', { hAlive: R1.hAlive });
const R1r = REDS ? await recordScene((a, b) => anchored(plant(PACE(WRAP), a, b), /^ {2}for \(const r of recordNow\(\)\) .*\n/m, '', 'the stop without the record'), 'rec-red') : null;
if (REDS) ok(R1r.g && R1r.gAlive === true, 'RED (the stop without the record — the release\'s reach): G is LEFT RUNNING', { gAlive: R1r.gAlive });
else toTwin('the stop without the record');
const R1k = REDS ? await recordScene((a, b) => anchored(plant(PACE(WRAP), a, b), 'if (now && now[1] === r[1]) out.push(', 'if (now) out.push(', 'the record without its start comparison'), 'rec-nocmp') : null;
if (REDS) ok(R1k.aAlive === false, 'RED (recordNow without its start comparison): the STRANGER is signalled — witness A ended', { aAlive: R1k.aAlive, said: R1k.said, states: R1k.states });
else toTwin('recordNow without its start comparison');
const R1h = REDS ? await recordScene((a, b) => anchored(plant(PACE(WRAP), a, b), ' || keptNow.has(r[0])) continue;', ') continue;', 'the record without the stop\'s keep-out'), 'rec-nokeep') : null;
if (REDS) ok(R1h.h && R1h.hAlive === false, 'RED (the record without the stop\'s keep-out at record time): H, under a hub\'s shape when it was walked, is ENDED at the stop', { hAlive: R1h.hAlive });
else toTwin("the record without the stop's keep-out");
// r8930 (b): THE SCENES' OWN PROCESSES ARE ENDED WHILE THE STAND-IN STILL SEES THEM — a witness set free like the scenes' (re-parented
// away from here, held by identity in `ours`). RED first, the release's exit order: its table gone, the stand-in hides it, its end
// reads it gone and NOTHING is signalled. Then the exit's own end, the table in place: every held process ended by identity
{
  const w = witness(), keep = fs.readFileSync(TABLE, 'utf8');
  fs.rmSync(TABLE); await sleep(60);   // past the stand-in's 40 ms cache: the next read walks again, with no table
  const hidden = endId(w, 'SIGKILL');
  { const tmp = `${TABLE}.${process.pid}.tmp`; fs.writeFileSync(tmp, keep); fs.renameSync(tmp, TABLE); } await sleep(60);   // r9932: written whole (a reader never meets it half written)
  const stillUp = PI.aliveIdentity(w) === true;
  ok(hidden.ok === false && stillUp, 'RED (the release\'s exit order — the scratch folder, the stand-in\'s table in it, removed FIRST): the set-free witness is hidden, its end reads it gone and nothing is signalled — it outlives the suite', { hidden, stillUp });
  const held = ours.length;
  endOurs();
  const gone = await until(() => PI.aliveIdentity(w) === false, 3000);   // not our child: it is gone once it has exited and init has reaped it
  ok(gone && held >= 5 && ours.length === 0, `the exit's end with the table in place: every process the scenes set free (${held} held) is ended by identity — the witness gone`, { held, gone });
  const hooks = process.listeners('exit').map(String);
  ok(hooks.some((h) => h.includes('endOurs()') && h.indexOf('endOurs()') < h.indexOf('fs.rmSync(D')) && !hooks.some((h) => h.includes('fs.rmSync(D') && !h.includes('endOurs()')),
    'ONE exit hook ends the scenes\' processes FIRST and only then removes the scratch folder — no hook removes it alone', hooks.filter((h) => h.includes('fs.rmSync(D')));
}

// ════════ §2 WHAT A STOP COULD NOT LOOK AT — the exit record, the run's own line, the journal (never an alarm) ════════
console.log('§2 what a stop could not look at rides the exit record to the run\'s own line and the journal — one sentence a cause, never an alarm');
const WORDS = anchored(anchored(PACE(WRAP), 'max: 4096,', 'max: 1,', 'a record that holds one'), '    if (Date.now() - t0 > 250) { out.cut = true; break; }', '    if (true) { out.cut = true; break; }   /* PLACED: the last look cut at once */', 'the last look cut at once');
// THE SCENE (主开发 r7532 / r7534): the two members are OUTSIDE the job's group (their own sessions, no environment) and LEAVE ITS TREE
// after the record walked them — a subshell starts them and ends after the job's life (1 s at first: ten paces at the placed 100 ms),
// so they are re-parented out: neither the walk at the stop nor the engine's tree reaches them, ONLY THE RECORD KNEW THEM, and the
// record holds one row — so both stand past it, «2 of the two», with no clock. (The scene before it kept them in the tree: the stop's
// own reach then signalled them and the count, read a moment later, raced that signal — read once red in a UTC zone, b153d5130.)
// THE PREMISE IS WITNESSED: the suite's copy of the wrapper says, at each walk, which pids stand past the record's rows and whether
// that walk was cut; a scene whose last walk before the stop did not hold BOTH members there did not form — asked again with the job's
// life doubled (1, 2, 4, 8 s), at most four tries, the try said; a scene still not formed after its last try is the suite's red BY ITS
// OWN NAME (主开发 r6219), judged by a pure control. FORMED AT WILL below: a record that never walks before the stop — the gate's reading
const WALK_END = '  if (Date.now() - t0 > 2 * RECORD.walkMs) RECORD.skip = true;\n';
const COUNT_SAY = '  if (!scoped() && (RECORD.unseen || RECORD.cut)) sayOwn(';   // the line right after the stop's count (the copy's witness goes before it)
const pidIn = (f) => { try { return Number(fs.readFileSync(f, 'utf8').trim()) || 0; } catch { return 0; } };
const wordsScene = async (src, tag, life = 1, { ignoreTerm = false } = {}) => {
  const READY = path.join(D, `${tag}.ready`), S1 = path.join(D, `${tag}.s1`), S2 = path.join(D, `${tag}.s2`), PAST = path.join(D, `${tag}.past`), COUNTW = path.join(D, `${tag}.count`);
  // r8947 (2) THE LEG NAMES ITS MISS: right after the stop's count, the copy writes what the stand-in saw for each member past the rows
  // (the cached moment the count used — its table read ok / unread / absent, its rows, whether it holds the member — a fresh look, and
  // each member straight from the process table where the fresh look holds it as ours) beside the count itself
  const counted = (x) => anchored(x, COUNT_SAY, `  try { const pf = require('fs'), ids = [...RECORD.over.values()].map((r) => r[0]); pf.writeFileSync(${JSON.stringify(COUNTW)}, JSON.stringify({ unseen: RECORD.unseen, recorded: [...RECORD.over.values()].map((r) => ({ pid: r[0], start: r[1] })), view: typeof pf.__vsStandinView === 'function' ? pf.__vsStandinView(ids) : null })); } catch { }   /* the suite's witness of its count (r8947) */\n` + COUNT_SAY, 'the count says what it saw');
  const seen = counted(anchored(src, WALK_END, WALK_END + `  try { require('fs').writeFileSync(${JSON.stringify(PAST)}, JSON.stringify({ past: [...RECORD.over.values()].map((r) => r[0]), cut: !!RECORD.cut })); } catch { }   /* the suite's witness: who stands past the rows, and whether that walk was cut */\n`, 'the walk says who stands past the record\'s rows'));
  // each member: its own session, no environment (so the machine's scan has no mark either), started by a subshell that ends after the
  // job's life — then the members are re-parented OUT of the tree; `trap` (when asked) makes a member outlive the stop's SIGTERM
  const member = (f) => `setsid env -i /bin/sh -c '${ignoreTerm ? 'trap "" TERM; ' : ''}echo $$ > ${f}; exec sleep 300'`;
  const watch = setInterval(() => { const a = pidIn(S1), b = pidIn(S2); if (a > 1 && b > 1) { addOwn(a, b); clearInterval(watch); } }, 10);   // ours before they leave the tree
  const r = await run(seen, tag, `( ${member(S1)} & ${member(S2)} & sleep ${life} ); sleep 0.3; : > ${READY}; while :; do sleep 0.1; done`, READY);
  clearInterval(watch);
  for (const f of [S1, S2]) idOf(f);   // ours: ended by identity at the suite's end
  let w = { past: [], cut: false }; try { w = JSON.parse(fs.readFileSync(PAST, 'utf8')); } catch { }
  let count = null; try { count = JSON.parse(fs.readFileSync(COUNTW, 'utf8')); } catch { }
  const members = [pidIn(S1), pidIn(S2)].filter((n) => n > 1);
  return { ...r, past: w.past, walkCutSeen: w.cut, met: members.length === 2 && members.every((n) => w.past.includes(n)), life, count };
};
const unformedRec = (z) => `THE SCENE «two members outside the group, a record of one» DID NOT FORM in ${z.tries} tries (not both members past the record's row at its last walk before the stop — the job's life last ${z.life} s): the suite's own red, its last reading (${JSON.stringify(z.past)})`;
let R2 = null; for (let k = 1, life = 1; k <= 4; k++, life *= 2) { R2 = { ...(await wordsScene(WORDS, `words-${k}`, life)), tries: k }; if (R2.met) break; }
ok(/^THE SCENE «two members outside the group, a record of one» DID NOT FORM in 4 tries .*the job's life last 8 s\): the suite's own red, its last reading \(\[\]\)$/.test(unformedRec({ tries: 4, life: 8, past: [] })), 'CONTROL (主开发 r6219): a scene not formed at its last try is the suite\'s red by its own name (the scene, the tries, the last reading)');
if (!R2.met) ok(false, unformedRec(R2), { past: R2.past, reach: R2.run.reach });
const re = R2.run.reach || {};
ok(R2.up && R2.ended, `PLANT: the job ran with three members (a record that holds one) and was stopped — a member past the record's row at its last walk (try ${R2.tries} of 4, the job's life ${R2.life} s)`, { up: R2.up, ended: R2.ended, past: R2.past });
// THE COUNT's LAW is «each once, never once a pace»: the two outside its group past the record's one row, over TEN paces and more (the
// release form would have counted ten or more) — EXACTLY 2: only the record knew them and no reach of the stop signalled them; the
// walk's cut said as the witness saw it at the last walk (true facts, never a clock)
ok(re.unseen === 2 && re.lookCut === true && !!re.walkCut === !!R2.walkCutSeen, `the run's record carries what its stop could not look at — EACH ONCE (r6110 (b)): ${re.unseen} of the two outside its group past the record's one row, over ten paces (never once a pace); the last look cut${re.unseen === 2 ? '' : ` — r8947: THE COUNT SAW ${JSON.stringify(R2.count)}`}`, { reach: re, walkCutSeen: R2.walkCutSeen, count: R2.count });
ok(R2.logs.some((l) => l.includes('its stop could not look at') && l.includes('its stop could not check the whole machine for a process that left it at once')), 'the journal says both, one sentence a cause', R2.logs.filter((l) => /could not/.test(l)));
ok(R2.snap.run && R2.snap.run.reach && R2.snap.run.reach.lookCut === true && R2.snap.run.reach.unseen === re.unseen, 'the snapshot hands the run\'s line its facts', R2.snap.run && R2.snap.run.reach);
ok(/\[job-wrapper\] stop: its stop could not look at 2 processes it started \(its record holds 1\) — they may be left running/.test(R2.log), 'the job\'s own log says the first reach\'s limit', R2.log.split('\n').filter((l) => /could not look/.test(l)));
const noReach = anchored(WORDS, /, \.\.\.\(stopping && \(RECORD\.unseen \|\| RECORD\.cut \|\| LAST_LOOK\.cut \|\| RECORD\.doubtLeft\) \? \{ reach: [^]*?\} : \{\}\)(?=\};)/, '', 'the exit record without its reach');   // r11165: the record is an object first (written, then named)   // r9010: the reach on both rungs
// 主开发 r7534 (c): A MEMBER THE STOP's REACH SIGNALLED IS NEVER COUNTED — a copy whose stop ALSO reaches the members past the rows
// (planted into its tree, as an engine's tree read before its signal would hold them) and members that OUTLIVE a SIGTERM (`trap`): the
// SIGTERM lands, the members stay alive — the count must still say nothing of them (they were looked at); its RED, the count before
// r7534, says «2» of the very processes its stop signalled
const REACH_ANCHOR = '  stopTree = [...keyed.values()].filter((r) => !(judge && judge(r[0])));\n';   // B-25a2 (r8908): the stop's judge by its listing
// its stop's grace PLACED at 1 s in this copy (the members outlive the SIGTERM, so the stop waits its whole grace before it ends them:
// the product's 10 s would cost the fast tier twenty seconds; the count is read before the grace, so the law is the same)
const STOP_LINE = 'const stopMs = asked && Number(asked.stopMs) > 0 ? Math.min(Number(asked.stopMs), 10000) : 10000;';
const REACHED = anchored(anchored(WORDS, REACH_ANCHOR, REACH_ANCHOR + '  stopTree.push(...RECORD.over.values());   /* PLANTED: the stop\'s reach holds the members past the rows */\n', 'the stop reaches the members past the rows'), STOP_LINE, 'const stopMs = 1000;   /* PLACED: a 1 s grace (the suite\'s clock) */', 'the stop\'s grace at 1 s');
let R2s = null; for (let k = 1, life = 1; k <= 4; k++, life *= 2) { R2s = { ...(await wordsScene(REACHED, `words-reached-${k}`, life, { ignoreTerm: true })), tries: k }; if (R2s.met) break; }
if (!R2s.met) ok(false, unformedRec(R2s), { past: R2s.past, reach: R2s.run.reach });
ok(R2s.ended && !((R2s.run.reach || {}).unseen > 0), `r7534 (c): a member past the rows that the stop's reach SIGNALLED is never counted «could not look at» — its SIGTERM landed, it outlived it, the count says nothing of it (try ${R2s.tries})`, { reach: R2s.run.reach, said: R2s.log.split('\n').filter((l) => /could not look/.test(l)) });
const RACED = anchored(REACHED, ' && !landed(termKey(r))', '', 'the count before r7534 (every live member past the rows)');
let R2x = null; if (REDS) for (let k = 1, life = 1; k <= 4; k++, life *= 2) { R2x = { ...(await wordsScene(RACED, `words-raced-${k}`, life, { ignoreTerm: true })), tries: k }; if (R2x.met) break; }
if (REDS) ok(R2x.met && (R2x.run.reach || {}).unseen === 2, 'RED (the count before r7534): it says «could not look at 2» of the very processes its own stop signalled (the leg above bites)', { reach: R2x.run.reach, met: R2x.met });
else toTwin('the count before r7534');
const R2r = REDS ? await wordsScene(noReach, 'words-red') : null;
if (REDS) ok(R2r.ended && !R2r.run.reach, 'RED (the exit record without its reach): the run carries nothing of what its stop could not look at', R2r.run.reach || null);
else toTwin('the exit record without its reach');
// THE RED's ROAD, FORMED AT WILL (no load, no signal): a record that never walks before the stop (its pace placed past the scene) —
// no member past its rows, «0 of the two» with the last look cut: the gate's reading; its witness says «not formed», so no leg judges it
const FROZEN = anchored(WORDS, 'const RECORD = { paceMs: 100,', 'const RECORD = { paceMs: 600000,', 'a record that never walks before the stop');
const R2f = await wordsScene(FROZEN, 'words-frozen');
const ref = R2f.run.reach || {};
ok(R2f.ended && !R2f.met && !(ref.unseen > 0) && ref.lookCut === true && !ref.walkCut, `FORMED AT WILL: a record that never walks before the stop holds no member past its row — ${ref.unseen || 0} of the two, the last look cut (the gate's reading); its witness says «not formed»`, { reach: R2f.run.reach, past: R2f.past });

// ════════ §3 THE WORDS — PURE: the record's shape, the journal's sentence, the person's line in en / zh / ja ════════
console.log('§3 the words — one sentence a cause; the person\'s in en / zh / ja');
ok(M.reachRecord(null) === null && M.reachRecord({}) === null && M.reachRecord({ unseen: 0, walkCut: false }) === null, 'a stop that looked at everything carries no reach');
ok(JSON.stringify(M.reachRecord({ unseen: 3, walkCut: true, lookCut: true, other: 'x' })) === JSON.stringify({ unseen: 3, walkCut: true, lookCut: true }), 'its record keeps the three facts only');
ok(M.reachWords({ unseen: 1 }) === 'its stop could not look at 1 process it started — they may still be running' && M.reachWords({ walkCut: true, lookCut: true }) === 'its stop could not look at every process it started — they may still be running; its stop could not check the whole machine for a process that left it at once', 'the journal\'s sentences', [M.reachWords({ unseen: 1 }), M.reachWords({ walkCut: true, lookCut: true })]);
const tEn = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const KEYS = ['its stop could not look at 1 process it started — it may still be running', 'its stop could not look at {n} processes it started — they may still be running', 'its stop could not look at every process it started — some may still be running', 'its stop could not check the whole machine for a process that left it at once'];
ok(L.runReachWords({ reach: { unseen: 2, lookCut: true } }, tEn) === 'its stop could not look at 2 processes it started — they may still be running · its stop could not check the whole machine for a process that left it at once' && L.runReachWords({ reach: { unseen: 1 } }, tEn) === 'its stop could not look at 1 process it started — it may still be running' && L.runReachWords({ reach: { walkCut: true } }, tEn) === KEYS[2] && L.runReachWords({}, tEn) === '', 'the run\'s own line (the panel): one sentence a cause — one process, two processes (r6110 (d))');
ok((read('src/lib/jobs-panel.js').match(/runReachWords\(run, t\)/g) || []).length === 2, 'the panel WIRES it: the state line and the run\'s row each call runReachWords (a cut call is red here)');
ok(KEYS.every((k) => typeof ZH[k] === 'string' && ZH[k] !== k && typeof JA[k] === 'string' && JA[k] !== k) && ZH[KEYS[1]].includes('{n}') && JA[KEYS[1]].includes('{n}'), 'each sentence has its zh and ja', KEYS.map((k) => [ZH[k], JA[k]]));

// ════════ §4 THE STAND-IN — the suite walked no machine table and opened nothing it did not make (主开发 r7673) ════════
console.log('§4 the stand-in for the machine\'s process table: what this suite read of the machine');
{
  const rows = (() => { try { return fs.readFileSync(READS, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ')); } catch { return []; } })();
  const by = (w) => rows.filter((r) => r[1] === w), readers = new Set(rows.map((r) => r[0]));
  const parent = process.ppid;   // a real process this suite did not make
  ok(rows.length > 0 && by('list').length > 0 && !rows.some((r) => r[1] === 'list' && r[2] === 'machine') && !by('read').some((r) => Number(r[2]) === parent || Number(r[2]) === 1), `every listing of /proc was the stand-in's (${by('list').length}), no read opened a process this suite did not make — its own parent (${parent}) and init never; ${by('refused').length} read(s) refused (asked, never opened)`, { lists: by('list').length, reads: by('read').length, refused: [...new Set(by('refused').map((r) => r[2]))].slice(0, 12) });
  ok(by('table').some((r) => Number(r[2]) === STRANGERS[0].pid) && by('table').every((r) => STRANGERS.some((x) => x.pid === Number(r[2]))), 'the made-up strangers were looked at — answered by the table, never by /proc', { table: by('table').length });
  ok(readers.size >= 2 && [...readers].some((r) => Number(r) !== process.pid), `the stand-in answered beyond this process — the wrapper copies (and the engine's walk child when it ran): ${readers.size} reader(s)`, [...readers].slice(0, 6));
  // THE REAL READER's SHAPE, on OUR OWN child only (by pid and start): the fields the wrapper reads stand in the real line as in the table's
  const own = witness(), real = String(fs.readFileSync(`/proc/${own.pid}/stat`, 'utf8')), cut = (t) => t.slice(t.lastIndexOf(')') + 2).split(' ');
  const r = cut(real), t = cut(STRANGERS[0].files.stat);
  ok(Number(r[19]) === Number(own.starttime) && Number(r[19]) === Number(PI.starttimeOf(own.pid)) && /^[A-Z]$/.test(r[0]) && Number.isInteger(Number(r[2])) && /^[A-Z]$/.test(t[0]) && Number.isInteger(Number(t[2])) && Number(t[19]) > 0, 'the real reader\'s SHAPE read honestly on our own child (pid and start): state, group and start where the wrapper reads them — the table\'s strangers in the same shape', { real: [r[0], r[2], r[19]], table: [t[0], t[2], t[19]] });
  // RED, reading nothing: the stand-in's own decision, asked about a real process this suite did not make — its parent
  const judge = SI.makeJudge({ state: () => ({ own: new Set([process.pid]), strangers: new Map() }) });
  let said = 'opened'; try { judge(`/proc/${parent}/stat`); } catch (e) { said = e.code; }
  const MUT = path.join(D, 'standin-mutant.cjs');
  fs.writeFileSync(MUT, anchored(fs.readFileSync(STANDIN, 'utf8'), '    if (s.own.has(pid)) { log(\'read\', pid, file); return { real: true }; }', '    if (true) { log(\'read\', pid, file); return { real: true }; }', 'a stand-in that opens anything'));
  const loose = require(MUT).makeJudge({ state: () => ({ own: new Set([process.pid]), strangers: new Map() }) });
  ok(said === 'ENOENT' && loose(`/proc/${parent}/stat`).real === true, 'RED (reading nothing): the stand-in REFUSES a process this suite did not make; a copy without its «own» test would open it (the law above bites)', { said });
  // THE CACHE's MOMENT (the gate's first try, both zones): a child born since the last walk is asked FRESH once, never refused —
  // judged by a state whose cached moment lacks the child and whose fresh walk has it (reading nothing)
  const born = NEVER_A_PID + 1003, moment = (fresh) => ({ own: new Set(fresh ? [process.pid, born] : [process.pid]), strangers: new Map() });
  let bornSaid = 'refused'; try { bornSaid = SI.makeJudge({ state: moment })(`/proc/${born}/stat`).real === true ? 'read' : 'other'; } catch { bornSaid = 'refused'; }
  const STALE = path.join(D, 'standin-stale.cjs');
  fs.writeFileSync(STALE, anchored(fs.readFileSync(STANDIN, 'utf8'), '    if (!st && !s.own.has(pid)) { s = state(true); st = s.strangers.get(pid); }\n', '', 'a stand-in that trusts its cached moment'));
  let staleSaid = 'read'; try { require(STALE).makeJudge({ state: moment })(`/proc/${born}/stat`); } catch (e) { staleSaid = e.code; }
  // THE KILL LAW (r7788): every made-up number is one no kernel hands out, and a table's stranger below that bound is never honoured
  ok(SI.NEVER_A_PID_FROM === NEVER_A_PID && [...STRANGERS.map((x) => x.pid), born].every((p) => p >= SI.NEVER_A_PID_FROM) && SI.strangersOf([{ pid: NEVER_A_PID - 3 }]).size === 0 && SI.strangersOf([{ pid: SA }]).get(SA) && SI.strangersOf(null).size === 0, 'THE KILL LAW: every made-up stranger (and the born one) is numbered 2^22 or above — a number no Linux kernel hands out (pid_max is at most 2^22, one past the largest PID) — so no signal of a scene, a copy or a red can reach a real process by it; a table stranger BELOW that bound is never honoured', { strangers: STRANGERS.map((x) => x.pid), born });
  const LOW = path.join(D, 'standin-low.cjs');
  fs.writeFileSync(LOW, anchored(fs.readFileSync(STANDIN, 'utf8'), '.filter((s) => s && Number.isSafeInteger(Number(s.pid)) && Number(s.pid) >= NEVER_A_PID_FROM)', '', 'a stand-in that honours any number'));
  ok(require(LOW).strangersOf([{ pid: NEVER_A_PID - 3 }]).size === 1, 'RED: a copy without the bound honours a stranger numbered below 2^22 — a number a real process on the box can hold (the law above bites)');
  ok(bornSaid === 'read' && staleSaid === 'ENOENT', 'a child born inside the cache\'s moment is asked fresh and read as OUR OWN; RED: a copy that trusts its cached moment refuses it — the first try\'s «H not alive» and its crash (the law above bites)', { bornSaid, staleSaid });
  // r8947 THE BELT (a belt, not a placed cure — the 431 proof's first-try red stays NOT PLACED): a table the stand-in could not PARSE is
  // NOT READ — a process it cannot judge then answers EIO, never «no such file»; an ABSENT table stays the empty answer (the suite's end)
  const unread = (table) => ({ own: new Set([process.pid]), strangers: new Map(), table });
  const said2 = (j, q) => { try { j(`/proc/${q}/stat`); return 'read'; } catch (e) { return e.code; } };
  ok(said2(SI.makeJudge({ state: () => unread('unread') }), parent) === 'EIO' && said2(SI.makeJudge({ state: () => unread('absent') }), parent) === 'ENOENT' && said2(SI.makeJudge({ state: () => unread('ok') }), parent) === 'ENOENT',
    'r8947 the belt (reading nothing): a table the stand-in could not parse makes every process it cannot judge NOT READ (EIO), never «no such file»; an absent or a read table refuses as before');
  // …and the whole road, in a child of this suite: a TORN table (half-written JSON) beside a witness the scenes set free
  const tw = witness(), TORN = path.join(D, 'standin-table-torn.json'), RELEASE = path.join(D, 'standin-release-reader.cjs');
  fs.writeFileSync(TORN, JSON.stringify({ own: [tw.pid], strangers: [] }).slice(0, 12));
  fs.writeFileSync(RELEASE, anchored(fs.readFileSync(STANDIN, 'utf8'), /^ {2}const table = \(\) => \{ let raw;[^\n]*\n/m, "  const table = () => { try { return JSON.parse(rf.call(fs, tablePath, 'utf8')); } catch { return { own: [], strangers: [] }; } };\n", 'the release\'s reader (an empty table on a parse failure)'));
  const readVia = (mod, table) => String(spawnSync(process.execPath, ['-e', `try { require('fs').readFileSync('/proc/${tw.pid}/stat'); console.log('read'); } catch (e) { console.log(e.code); }`], { encoding: 'utf8', env: { PATH: process.env.PATH, VS_STANDIN_TABLE: table, VS_STANDIN_ROOT: String(process.pid), NODE_OPTIONS: `--require ${mod}` } }).stdout || '').trim();
  const tornNow = readVia(STANDIN, TORN), tornRelease = readVia(RELEASE, TORN), absentNow = readVia(STANDIN, path.join(D, 'no-such-table.json'));
  ok(tornNow === 'EIO' && absentNow === 'ENOENT', `r8947 the belt: a set-free process under a TORN table is NOT READ (${tornNow}); under an absent table it is refused as before (${absentNow})`, { tornNow, absentNow });
  ok(tornRelease === 'ENOENT', `RED (the release's reader — an empty table on a parse failure): the same process reads «no such file» (${tornRelease}) — every set-free process hidden at once, the 431 count's «0» by this road`, { tornRelease });
}
// ════════ §5 B-25a2 (主开发 r7981) — WHAT A RECORD WALK KEEPS OUT IS JUDGED FROM ITS LISTING ════════
console.log('§5 B-25a2 (主开发 r7981): what a record walk keeps out is judged from its LISTING — a row listed under a kept process stays kept though that process has gone since; a doubt is left alone; a row kept once in a run is never recorded later in it; nothing else moves');
// THE DECISION, PURE: the tree's wrapper as a module (recordKeepOf) over made-up listings — every number 2^22 or above (the kill law:
// a row of a listing, never a process). Each law with its RED: an anchored copy of the wrapper, loaded the same way
const asModule = (file) => { const argv = process.argv.splice(2); try { return require(file); } finally { process.argv.push(...argv); } };
const koCopy = (src, tag) => { const f = path.join(D, `ko-${tag}`, 'bin', 'job-wrapper.js'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, src); return asModule(f).recordKeepOf; };
const KO = asModule(path.join(ROOT, 'data/bin/job-wrapper.js')).recordKeepOf;
const modCopy = (src, tag) => { const f = path.join(D, `mod-${tag}`, 'bin', 'job-wrapper.js'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, src); return asModule(f); };
const MU = (k) => NEVER_A_PID + 3000 + k;
const [W5, S5, K5, H5, X5, Y5, L5, Z5] = [1, 2, 3, 4, 5, 6, 7, 8].map(MU);
const R5 = (pid, start = 7000) => [pid, start, pid, 'made-up'];
const id5 = (pid, start = 7000) => `${pid}:${start}`;
// the listing (breadth first: a parent before its children, childTreeOf's order): the job's first process S under the wrapper W; a hub
// K and a plain X under S; H under K; Y under X
const LIST5 = [R5(S5), R5(K5), R5(X5), R5(H5), R5(Y5)], UNDER5 = new Map([[S5, W5], [K5, S5], [X5, S5], [H5, K5], [Y5, X5]]);
const decide = (ko, { rows = LIST5, under = UNDER5, kept = new Set(), root = {}, chain = {}, self = {} } = {}) => ko(rows, { under, kept, rootOf: (p) => (p in root ? root[p] : false), chainOf: (p) => !!chain[p], selfOf: (p) => !!self[p] });
const keepOf = (o) => [S5, K5, X5, H5, Y5, L5, Z5].filter((p) => o.keep.has(p)).map((p) => p - NEVER_A_PID);
const l1 = decide(KO, { root: { [K5]: true } });
ok(l1.keep.has(K5) && l1.keep.has(H5) && !l1.keep.has(X5) && !l1.keep.has(Y5) && l1.once.includes(id5(H5)), '(1) A ROW LISTED UNDER A KEPT PROCESS IS KEPT, judged from the listing: H, listed under the hub K, is kept though its fresh chain no longer reaches K (K exited after its own read) — and remembered for the run; the plain X and Y are recorded', { keep: keepOf(l1), once: l1.once.length });
const KO_NOLIST = koCopy(anchored(WRAP, '    if (known || by) {', '    if (known) {', 'the walk without its listing'), 'nolist');
ok(!decide(KO_NOLIST, { root: { [K5]: true } }).keep.has(H5), 'RED (the walk judged by the fresh chain alone, the release\'s judgement): H is RECORDED (the law above bites)');
const ROWS2 = [R5(S5), R5(X5), R5(H5)], UNDER2 = new Map([[S5, W5], [X5, S5], [H5, X5]]);
const l2 = decide(KO, { rows: ROWS2, under: UNDER2, chain: { [H5]: true } });
ok(l2.keep.has(H5) && !l2.keep.has(X5), '(2) WHEN TWO READS DISAGREE THE ROW IS LEFT ALONE, the other way: H listed under a plain X (the listing says «not under a kept process»), its fresh chain reaches one: H kept', { keep: keepOf(l2) });
const KO_NOCHAIN = koCopy(anchored(WRAP, '    if (root === true || chainOf(pid)) {', '    if (root === true) {', 'the walk without the fresh chain'), 'nochain');
ok(!decide(KO_NOCHAIN, { rows: ROWS2, under: UNDER2, chain: { [H5]: true } }).keep.has(H5), 'RED (the walk judged by its listing alone): H is RECORDED although its chain reaches a kept process (the law above bites)');
const l3 = decide(KO, { root: { [K5]: null } });
ok(l3.keep.has(K5) && l3.keep.has(H5) && !l3.keep.has(Y5) && l3.once.includes(id5(K5)) && l3.once.includes(id5(H5)), '(2) A DOUBT IS LEFT ALONE (the hold scene, pure): the hub K exited between the listing and the judgement and its own read cannot be made (null) — K and what is listed under it (H) are kept and remembered; the plain Y is recorded', { keep: keepOf(l3), once: l3.once.length });
const KO_NODOUBT = koCopy(anchored(WRAP, '    if (root === null) {', '    if (false) {', 'a doubt read as «not a hub»'), 'nodoubt');
const l3r = decide(KO_NODOUBT, { root: { [K5]: null } });
ok(!l3r.keep.has(K5) && !l3r.keep.has(H5), 'RED (a doubt read as «not a hub», the release\'s hub test): K and H are RECORDED (the law above bites)', { keep: keepOf(l3r) });
// (3): walk 1 lists H under the standing hub; at walk 2 the hub is gone and H is listed under S; at walk 3 H's pid holds ANOTHER start
const later = (ko) => { const w1 = decide(ko, { root: { [K5]: true } }), kept = new Set(w1.once); const w2 = decide(ko, { rows: [R5(S5), R5(H5), R5(Y5)], under: new Map([[S5, W5], [H5, S5], [Y5, S5]]), kept }); for (const k of w2.once) kept.add(k); const w3 = decide(ko, { rows: [R5(S5), R5(H5, 7001)], under: new Map([[S5, W5], [H5, S5]]), kept }); return { w1, w2, w3 }; };
const l4 = later(KO);
ok(l4.w2.keep.has(H5) && !l4.w2.keep.has(Y5), '(3) KEPT ONCE IN A RUN, NEVER RECORDED LATER IN IT: at a later walk the hub is gone and H is listed under the job\'s first process S, its chain reaching no kept process — still kept (its identity remembered); Y recorded', { keep: keepOf(l4.w2) });
ok(!l4.w3.keep.has(H5), '…a RECYCLED pid with another start is a new process: H\'s pid with another start, under S, is recorded', { keep: keepOf(l4.w3) });
const KO_NOMEM = koCopy(anchored(WRAP, 'known = kept.has(k),', 'known = false,', 'the walk without its memory'), 'nomem');
ok(!later(KO_NOMEM).w2.keep.has(H5), 'RED (the walk without its memory, the release\'s later walk): H, under S now, is RECORDED (the law above bites)');
const KO_PIDONLY = koCopy(anchored(WRAP, 'k = `${r[0]}:${r[1]}`,', 'k = String(r[0]),', 'an identity by its pid alone'), 'pidonly');
ok(later(KO_PIDONLY).w3.keep.has(H5), 'RED (an identity by its pid alone): the recycled pid is KEPT, a new process left out of the record (the law above bites)');
ok(!l1.keep.has(Y5) && !l3.keep.has(Y5) && !l4.w2.keep.has(Y5) && decide(KO).keep.size === 0, 'THE CONTROL: a plain child of the job never under a kept process (Y) is RECORDED as today in every walk above; a listing with no kept process keeps nothing');
const KO_ALL = koCopy(anchored(WRAP, '    if (root === true || chainOf(pid)) {', '    if (true) {', 'a walk that keeps every row'), 'all');
ok(decide(KO_ALL).keep.has(Y5), 'RED (a cure gone too far, every row kept): the plain Y is LEFT OUT of the record (the control bites)');
const ROWS6 = [R5(S5), R5(L5), R5(Z5)], UNDER6 = new Map([[S5, W5], [L5, S5], [Z5, L5]]);
const l6 = decide(KO, { rows: ROWS6, under: UNDER6, self: { [L5]: true } });
ok(l6.keep.has(L5) && !l6.keep.has(Z5) && l6.once.length === 0, '(4) NOTHING ELSE MOVES: the hub\'s own launcher L (r1263 (b)) is kept as itself in that walk only, never remembered; its other child Z is the job\'s and recorded, as the release judges it', { keep: keepOf(l6), once: l6.once.length });
const KO_LPASS = koCopy(anchored(WRAP, '    if (selfOf(pid)) keep.add(pid);', '    if (selfOf(pid)) { keep.add(pid); pass.set(pid, \'root\'); }', 'a launcher that passes its keep-out'), 'lpass');
ok(decide(KO_LPASS, { rows: ROWS6, under: UNDER6, self: { [L5]: true } }).keep.has(Z5), 'RED (a launcher that passes its keep-out to its children): Z is LEFT OUT of the record (the law above bites)');
// r8125 (a): WHAT IS KEPT ON A DOUBT IS NAMED APART — said at the stop when it still stands and no reach signalled it (the real scene below)
ok(l3.doubt.length === 2 && l3.doubt.includes(id5(K5)) && l3.doubt.includes(id5(H5)) && l1.doubt.length === 0 && later(KO).w2.doubt.length === 0, 'r8125 (a): the rows kept on a DOUBT are named apart (K, whose own read could not be made, and H listed under it); a row kept by a root names none', { l3: l3.doubt.length, l1: l1.doubt.length });
// r8125 (c): EACH DOUBT BRANCH, PURE (doubtOf: the stat line read as the process listed?) — gone, ended (a zombie), another start, exiting
// by its flags — each with its red copy; a live row of the same start with no flag is no doubt
{
  const W0 = asModule(path.join(ROOT, 'data/bin/job-wrapper.js')).doubtOf, st = (state, start, flags = 4194560) => { const r = Array(22).fill('0'); r[0] = state; r[6] = String(flags); r[19] = String(start); return r; };
  const cases = { gone: [null, 77], zombie: [st('Z', 77), 77], dead: [st('X', 77), 77], restart: [st('S', 78), 77], exiting: [st('R', 77, 4194560 | 4), 77], live: [st('S', 77), 77] };
  const verdicts = (f) => Object.fromEntries(Object.entries(cases).map(([k, [r, start]]) => [k, typeof f === 'function' ? !!f(r, start) : null]));
  const v = verdicts(W0);
  ok(v.gone && v.zombie && v.dead && v.restart && v.exiting && v.live === false, 'r8125 (c): a doubt is a stat line gone, ended (Z / X), of another start (a recycled pid) or exiting (PF_EXITING in its flags); a live row of the same start with no flag is none', v);
  const noZ = modCopy(anchored(WRAP, "  if (r[0] === 'Z' || r[0] === 'X') return true;   // ended (a zombie)\n", '', 'a doubt that reads no zombie'), 'nozombie').doubtOf;
  const noStart = modCopy(anchored(WRAP, '  if (start && Number(r[19]) !== Number(start)) return true;   // another start: a recycled pid\n', '', 'a doubt that reads no start'), 'nostart').doubtOf;
  const noExit = modCopy(anchored(WRAP, '  return !!(Number(r[6]) & 4);   // exiting: PF_EXITING in its flags\n', '  return false;\n', 'a doubt that reads no exiting flag'), 'noexit').doubtOf;
  ok(!verdicts(noZ).zombie && !verdicts(noStart).restart && !verdicts(noExit).exiting, 'RED (each branch cut in its own copy): an ended hub, a recycled pid and an exiting hub each read «not a hub» — its child would enter the record (the laws above bite)', { zombie: verdicts(noZ).zombie, restart: verdicts(noStart).restart, exiting: verdicts(noExit).exiting });
}

// THE HOLD SCENE ON THE STAND-IN TABLE (the probe's scene, r7951, made a fast leg): the REAL engine over a copy of the tree's wrapper (its
// pace at 100 ms, its grace placed at 300 ms: a made-up member never ends) in its own data folder; the copy reads /proc through the
// stand-in with ITS OWN table — two made-up hubs (K1, K2: `node <checkout>/server.js` by their command lines), under each a made-up child
// (H1, H2), the hubs listed under the job's first process S (the table's `adopt`, made-up numbers only). The control G is REAL: a plain
// child of the job (its own session, no environment) out of the tree after half a second, so only the record reaches it. THE HOLD is
// placed ONCE: the first walk whose listing holds H1 says «held» and waits for the suite's word; the suite takes K1 out of the table (the
// hub exited, H1 re-parented out of the tree) and the copy reads K1 GONE before it judges. Then K2 exits and H2 is re-parented under S
// (a later walk lists it there: law (3)); then H2 leaves the tree; then the stop. RED: the release's walk, the same scene beside it.
const STATP = (pid, comm, ppid, state = 'S', flags = 4194560) => `${pid} (${comm}) ${state} ${ppid} ${pid} ${pid} 0 -1 ${flags} 0 0 0 0 0 0 0 0 20 0 1 0 ${2 ** 40} 0 0`;
const [K1, H1, K2, H2, X1, Y1] = [11, 12, 13, 14, 15, 16].map(MU);
const hubRow = (pid, ppid, kid) => ({ pid, files: { stat: STATP(pid, 'node', ppid), cmdline: `${process.execPath}\0${path.join(D, 'server.js')}\0`, exe: process.execPath, environ: 'HOME=/nowhere\0', [`task/${pid}/children`]: `${kid} ` } });
// r8125 (c), THE COST AS BUILT: a PLAIN lister X caught in its exit instant (PF_EXITING, its command line torn down) and its plain child Y
const xRow = (pid, ppid, kid, exiting) => ({ pid, files: { stat: STATP(pid, 'sh', ppid, exiting ? 'R' : 'S', exiting ? 4194560 | 4 : 4194560), cmdline: exiting ? '' : 'sh\0', ...(exiting ? {} : { exe: '/bin/sh' }), environ: 'HOME=/nowhere\0', [`task/${pid}/children`]: `${kid} ` } });
const kidRow = (pid, ppid) => ({ pid, files: { stat: STATP(pid, 'sleep', ppid), cmdline: 'sleep\0' + '300\0', exe: '/usr/bin/sleep', environ: 'HOME=/nowhere\0', [`task/${pid}/children`]: '' } });
const RELEASE_WALK = (src) => {
  let t = anchored(src, '  const under = new Map();\n', '', 'the release\'s walk keeps no lister');
  t = anchored(t, ', exclude: keptOutHere(), under });', ', exclude: keptOutHere() });', 'the release\'s listing');
  t = anchored(t, /^ {2}\/\/ B-25a2 \(r7981\): judged from the LISTING[^]*?\n {2}for \(const k of doubt\) [^\n]*\n/m, '', 'the release\'s walk: no decision from its listing');
  return anchored(t, ' || keptNow.has(r[0])) continue;', ' || (kt && kt(r[0]))) continue;', 'the release\'s walk: the fresh chain of each row');
};
// r11563 (主开发, lane bl-tests-chrome by a named exception): THE CONTROL's SCENE is G LISTED BY A RECORD WALK in its half second in the
// job's tree (born with the job; its subshell ends at 0.5 s, READY after it). It is read from the scene's own reads log, never from the
// record the leg judges: the walk lists a child from its parent's children file and reads that child's stat at once (childTreeOf), and
// the stand-in logs each real read with the reader's pid — a walker is a process that read its OWN children file (the wrapper's walk
// starts there), never this suite. A product whose record dropped G after listing it is still judged, and red.
const listedByWalk = (logFile, pid) => {
  let rows = []; try { rows = fs.readFileSync(logFile, 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ')); } catch { return false; }
  const walkers = new Set(rows.filter((r) => r[1] === 'read' && r[0] === r[2] && r[3] === `task/${r[0]}/children` && r[0] !== String(process.pid)).map((r) => r[0]));
  return pid > 1 && rows.some((r) => walkers.has(r[0]) && r[1] === 'read' && Number(r[2]) === pid && r[3] === 'stat');
};
const holdScene = async (form, src) => {
  const dd = path.join(D, `b25-${form}`), f = (n) => path.join(dd, n), q = (x) => JSON.stringify(x);
  fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
  const TBL = f('table.json'), LOG = f('reads.log'), SF = f('s.pid'), GF = f('g.pid'), READY = f('ready'), HELD = f('held.json'), GO = f('go'), GONE = f('gone.json'), NOTE = f('walk.json'), SIG = f('signals.log');
  const own = new Set(); let phase = { strangers: [] };
  // 主开发 r9932: THE SCENE's TABLE WRITTEN WHOLE (its temp, then a rename — as addOwn's since r8947): a record walk that read it in the
  // middle of a plain write met an empty table, saw every made-up process gone and its prune dropped H1's and Y's doubts — the hosted
  // first-try red at dadae2f71 (reach null, nothing said), the product judging rightly what it read
  const put = (p) => { if (p) phase = p; const tmp = `${TBL}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify({ own: [...own], ...phase })); fs.renameSync(tmp, TBL); };
  put();
  const head = `process.env.VS_STANDIN_TABLE = ${q(TBL)}; process.env.VS_STANDIN_ROOT = ${q(String(process.pid))} + ',' + process.pid; process.env.VS_STANDIN_LOG = ${q(LOG)}; require(${q(STANDIN)});   /* this scene's own table */\n`;
  let t = anchored(src, "const fs = require('fs');\n", "const fs = require('fs');\n" + head, 'the scene\'s table at the copy\'s head');
  t = anchored(PACE(t), STOP_LINE, 'const stopMs = 300;   /* PLACED: a 300 ms grace (a made-up member never ends) */', 'the stop\'s grace at 300 ms');
  t = anchored(t, '  RECORD.cut = !!tr.cut;\n', `  RECORD.cut = !!tr.cut;\n  try { if (!globalThis.__b25held && tr.rows.some((r) => r[0] === ${H1})) { globalThis.__b25held = true; const w = new Int32Array(new SharedArrayBuffer(4)); fs.writeFileSync(${q(HELD)}, JSON.stringify({ listed: tr.rows.map((r) => r[0]), n: globalThis.__b25n || 0 })); let t1 = Date.now(); while (!fs.existsSync(${q(GO)}) && Date.now() - t1 < 5000) Atomics.wait(w, 0, 0, 10); t1 = Date.now(); while (statOf(${K1}) && Date.now() - t1 < 2000) Atomics.wait(w, 0, 0, 10); fs.writeFileSync(${q(GONE)}, JSON.stringify({ k1Gone: !statOf(${K1}) })); } } catch { }   /* PLACED: the hold, once, between the listing and the keep-out */\n`, 'the placed hold');
  t = anchored(t, '  for (const m of [RECORD.rows, RECORD.over]) for (const [k, r] of m) {', `  try { globalThis.__b25n = (globalThis.__b25n || 0) + 1; const e = globalThis.__b25ever || (globalThis.__b25ever = new Set()); for (const r of [...RECORD.rows.values(), ...RECORD.over.values()]) e.add(r[0]); fs.writeFileSync(${q(NOTE)}, JSON.stringify({ n: globalThis.__b25n, ever: [...e], listed: tr.rows.map((r) => r[0]) })); } catch { }   /* the suite's witness: what ever entered the record, and this walk's listing */\n  for (const m of [RECORD.rows, RECORD.over]) for (const [k, r] of m) {`, 'the walk says what entered the record');
  t = anchored(t, "const termOnce = (p, pass = 'stop') => { if (termed.has(termKey(p)) || !same(p)) return false; ", `const termOnce = (p, pass = 'stop') => { if (termed.has(termKey(p)) || !same(p)) return false; try { fs.appendFileSync(${q(SIG)}, p[0] + ' ' + pass + '\\n'); } catch { } `, 'every signal the stop sends, noted');
  fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), t);
  const jsonOf = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
  const logs = [];
  const E5 = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
  E5.init();
  const script = `echo $$ > ${SF}; ( setsid env -i /bin/sh -c 'echo $$ > ${GF}; exec sleep 300' & sleep 0.5 ); : > ${READY}; while :; do sleep 0.1; done`;
  const job = E5.jobs.get(E5.create({ kind: 'task', name: `b25-${form}`, cmd: { argv: ['sh', '-c', script] }, owner }, caller).job.id);
  const watch = setInterval(() => { const g = pidIn(GF); if (g > 1 && !own.has(g)) { own.add(g); addOwn(g); put(); } }, 10);   // G: ours before it leaves the tree
  const out = { form, up: false, held: null, gone: null, judged: false, laterOk: false, outOk: false, ready: false, listedG: false, gRecorded: false, ended: false, ever: [], sigs: [], g: 0, gAlive: null };
  try {
    out.up = await until(async () => { await E5._sweep(); const st = E5._readStamp(job); if (st && st.pid) addOwn(st.pid); return !!st && E5._verifyAlive(st) && pidIn(SF) > 1; });
    const S = pidIn(SF);
    put({ strangers: [hubRow(K1, S, H1), kidRow(H1, K1), hubRow(K2, S, H2), kidRow(H2, K2), xRow(X1, S, Y1, false), kidRow(Y1, X1)], adopt: { [S]: [K1, K2, X1] } });
    out.held = (await until(() => !!jsonOf(HELD), 5000)) ? jsonOf(HELD) : null;
    put({ strangers: [kidRow(H1, 1), hubRow(K2, S, H2), kidRow(H2, K2), xRow(X1, S, Y1, true), kidRow(Y1, X1)], adopt: { [S]: [K2, X1] } });   // K1 exited: H1 re-parented out of the tree; X in its exit instant
    fs.writeFileSync(GO, '');
    out.gone = (await until(() => !!jsonOf(GONE), 5000)) ? jsonOf(GONE) : null;
    const n0 = out.held ? out.held.n : 0;
    out.judged = await until(() => ((jsonOf(NOTE) || {}).n || 0) > n0, 3000);   // the held walk judged
    put({ strangers: [kidRow(H1, 1), kidRow(H2, S), xRow(X1, S, Y1, true), kidRow(Y1, X1)], adopt: { [S]: [H2, X1] } });   // K2 exited: H2 re-parented under S
    out.laterOk = await until(() => { const w = jsonOf(NOTE); return !!w && w.listed.includes(H2) && !w.listed.includes(K2); }, 3000);   // a later walk LISTED H2 with K2 gone: under S
    put({ strangers: [kidRow(H1, 1), kidRow(H2, 1), kidRow(Y1, 1)], adopt: {} });   // H2 out of the tree, X gone, Y re-parented out: at the stop only the record reaches H1, H2 and Y
    out.outOk = await until(() => { const w = jsonOf(NOTE); return !!w && !w.listed.includes(H2); }, 3000);
    out.ready = await until(() => fs.existsSync(READY) && pidIn(GF) > 1, 5000);
    const gp = pidIn(GF), g = gp > 1 ? { pid: gp, starttime: Number(PI.starttimeOf(gp)), bootId: PI.bootIdOf() } : null;
    if (g) { ours.push(g); out.g = gp; }
    out.listedG = !!g && await until(() => listedByWalk(LOG, gp), 3000);   // r11563: the control's scene — G listed by a record walk in its window (READY: the window closed)
    out.gRecorded = out.listedG && await until(() => { const w = jsonOf(NOTE); return !!w && !!g && w.ever.includes(gp); }, 3000);
    E5.stop(job);
    out.ended = await until(async () => { await E5._sweep(); const r0 = job.runs[job.runs.length - 1]; return !!(r0 && r0.endedAt); }, 15000);
    out.gAlive = g ? PI.aliveIdentity(g) === true : null;
    { const r0 = job.runs[job.runs.length - 1] || {}, ctl = E5._ctlDir(job, r0.startedAt); out.reach = (jsonOf(path.join(ctl, 'exit.json')) || {}).reach || null; out.saidDoubt = (() => { try { return /\[job-wrapper\] stop: 2 processes not stopped: not proven the job's \(listed under one that was ending: pid \d+, \d+\) — they may still be running/.test(fs.readFileSync(path.join(ctl, 'current.log'), 'utf8')); } catch { return false; } })(); }
  } finally { clearInterval(watch); E5.shutdown(); }
  out.ever = (jsonOf(NOTE) || { ever: [] }).ever;
  try { out.sigs = fs.readFileSync(SIG, 'utf8').trim().split('\n').filter(Boolean).map((l) => l.split(' ')).map(([p, w]) => [Number(p), w]); } catch { out.sigs = []; }
  return out;
};
const COUNT_CUT = (src) => anchored(src, '  RECORD.doubtLeft = doubtLeft.length;', '  RECORD.doubtLeft = 0 && doubtLeft.length;', 'a stop that counts no doubt');   // r9010: both rungs, said with its numbers
const [B5, B5r, B5c] = await Promise.all([holdScene('cure', WRAP), holdScene('release', RELEASE_WALK(WRAP)), holdScene('nocount', COUNT_CUT(WRAP))]);
const formed5 = (z) => !!z.held && z.held.listed.includes(K1) && z.held.listed.includes(H1) && !!z.gone && z.gone.k1Gone === true && z.judged && z.laterOk && z.outOk && z.ready;
const sent5 = (z, p) => z.sigs.filter((s) => s[0] === p).map((s) => s[1]);
const made5 = (z) => [K1, H1, K2, H2].filter((p) => z.ever.includes(p) || sent5(z, p).length).map((p) => p - NEVER_A_PID);
const facts5 = (z) => ({ form: z.form, up: z.up, held: z.held && z.held.listed.map((p) => (p >= NEVER_A_PID ? `made-up+${p - NEVER_A_PID}` : 'ours')), gone: z.gone, judged: z.judged, laterOk: z.laterOk, outOk: z.outOk, ready: z.ready, ended: z.ended });
ok(B5.up && B5.ended && formed5(B5) && B5r.up && B5r.ended && formed5(B5r), 'PLANT (its witness, both copies): the first walk that LISTED H1 under the hub K1 held; K1 exited and the copy read it GONE before its judgement; a later walk listed H2 with its hub gone (under the job\'s first process S); then H2 left the tree; the stop ended the run', [facts5(B5), facts5(B5r)]);
ok(formed5(B5) && made5(B5).length === 0, 'THE HOLD SCENE (the probe\'s, a fast leg on the stand-in table): H1, listed under the hub and judged after the hub\'s exit, NEVER entered the record and the stop signalled none of it; H2, kept while its hub stood and listed under S at a later walk, never entered the record either (law (3)); nor either hub', { madeUpInRecordOrSignalled: made5(B5), sigs: B5.sigs.map(([p, w]) => [p >= NEVER_A_PID ? `made-up+${p - NEVER_A_PID}` : 'ours', w]) });
ok(formed5(B5) && B5.held.listed.includes(X1) && B5.held.listed.includes(Y1) && !B5.ever.includes(Y1) && sent5(B5, Y1).length === 0, 'r8125 (c) THE COST AS BUILT, pinned: a PLAIN child Y, listed under a plain lister caught in its exit instant (PF_EXITING), is a doubt — never recorded, and the stop (Y out of the tree since, no mark) does not end it', { yInRecord: B5.ever.includes(Y1), ySent: sent5(B5, Y1) });
ok(!!B5.reach && B5.reach.doubt === 2 && B5.saidDoubt, `r8125 (a): WHAT THE STOP LEFT ALONE ON A DOUBT IS SAID — H1 and Y still stand, no reach signalled them: the run's reach doubt ${B5.reach && B5.reach.doubt}, and the job's log «2 processes not stopped: not proven the job's (listed under one that was ending: pid H1, Y) — they may still be running» (主开发 r8908 (2))`, { reach: B5.reach, said: B5.saidDoubt });
ok(formed5(B5c) && !(B5c.reach && B5c.reach.doubt) && !B5c.saidDoubt && !B5c.ever.includes(Y1), 'RED (a stop that counts no doubt): the same two are left and NOTHING says it (the law above bites)', { reach: B5c.reach, said: B5c.saidDoubt });
// r11563 THE CONTROL's SCENE FORMS, or is said NOT FORMED and formed ONCE more (the suite's own holdScene of the cure's form again, in
// its own folder — no line of it changed); a second miss is a red of the SCENE, worded so. The product's answer on G (recorded, one
// signal, ended) is judged exactly as before wherever a walk listed G. The hosted UTC red at load 48 ({"gRecorded":false,"sent":[],
// "gAlive":true}): no walk listed G in its half second — the product rightly kept no row it never listed.
const gOf = (z) => ({ g: z.g, listedG: z.listedG, gRecorded: z.gRecorded, sent: sent5(z, z.g), gAlive: z.gAlive });
const gVerdict = (z) => (!z.listedG ? 'not formed' : z.gRecorded && z.g > 1 && sent5(z, z.g).length === 1 && z.gAlive === false ? 'green' : 'red');
let G5 = B5;
if (gVerdict(B5) === 'not formed') { console.log(`  · NOT FORMED (the control's scene): no record walk listed G (pid ${B5.g}) in its half second in the job's tree — formed once more`); G5 = await holdScene('cure-g', WRAP); }
if (gVerdict(G5) === 'not formed') ok(false, 'NOT FORMED, twice — the control\'s scene, never the product: no record walk listed G in its half second in the job\'s tree, in either try (the product\'s answer on G is not judged)', [gOf(B5), gOf(G5)]);
else ok(gVerdict(G5) === 'green', `THE CONTROL (real): G, a plain child of the job never under a kept process (its own session, no environment, out of the tree after half a second), was RECORDED and the stop ENDED it, one signal, as today${G5 === B5 ? '' : ' (its scene formed at the second try)'}`, gOf(G5));
{
  // r11563 its controls, PURE: the verdict over a formed scene's facts reads the PRODUCT — G not recorded, signalled twice, or still alive
  // is red — and a scene no walk listed G in reads NOT FORMED, never the product's; the witness reads a WALKER's read of G's stat only
  // (a walker read its own children file), never this suite's own read of G, nor a read by a process that walks nothing
  const gz = { listedG: true, gRecorded: true, g: 4242, sigs: [[4242, 'stop']], gAlive: false };
  const verdicts = [gVerdict(gz), gVerdict({ ...gz, gRecorded: false, sigs: [], gAlive: true }), gVerdict({ ...gz, sigs: [[4242, 'stop'], [4242, 'force']] }), gVerdict({ ...gz, gAlive: true }), gVerdict({ ...gz, listedG: false, gRecorded: false, sigs: [], gAlive: true })];
  const WL = path.join(D, 'listed-by-walk.log'), me = String(process.pid);
  fs.writeFileSync(WL, ['901 read 901 task/901/children', '901 read 902 stat', `${me} read ${me} task/${me}/children`, `${me} read 903 stat`, '905 read 904 stat', '901 refused 906 stat', ''].join('\n'));
  const seen = [902, 903, 904, 906, 907].map((p) => listedByWalk(WL, p));
  ok(verdicts.join() === 'green,red,red,red,not formed' && seen.join() === 'true,false,false,false,false',
    'THE CONTROL\'s VERDICT (r11563): on a formed scene the product is judged — G not recorded, signalled twice or left alive is RED; a scene no walk listed G in is NOT FORMED, never the product\'s; its witness is a walker\'s read of G\'s stat alone (never this suite\'s own read, a read by a process that walks nothing, or a refused one)', { verdicts, seen });
}
ok(formed5(B5r) && B5r.ever.includes(H1) && sent5(B5r, H1).length > 0 && B5r.ever.includes(H2) && sent5(B5r, H2).length > 0, 'RED (the release\'s walk, the same scene): H1 ENTERED the record and the stop SIGNALLED it (the probe\'s race); H2 entered it at the later walk and was signalled too, each a made-up number, so the signal reached nothing (the law above bites)', { madeUpInRecordOrSignalled: made5(B5r) });
{
  const rows = ['cure', 'release', 'nocount', ...(G5 === B5 ? [] : ['cure-g'])].flatMap((form) => { try { return fs.readFileSync(path.join(D, `b25-${form}`, 'reads.log'), 'utf8').split('\n').filter(Boolean).map((l) => l.split(' ')); } catch { return []; } });
  ok(rows.some((r) => r[1] === 'table' && Number(r[2]) === K1) && rows.every((r) => r[1] !== 'read' || Number(r[2]) < NEVER_A_PID) && !rows.some((r) => r[1] === 'read' && (Number(r[2]) === process.ppid || Number(r[2]) === 1)), `the scene's stand-in: every made-up row was answered by its table, never opened; nothing this suite did not make was read (${rows.length} reads, ${rows.filter((r) => r[1] === 'refused').length} refused)`);
  ok(SI.adoptOf({ [S5]: [K1, NEVER_A_PID - 5, MU(99)] }, SI.strangersOf([{ pid: K1 }])).get(S5).join() === String(K1) && SI.adoptOf(null, new Map()).size === 0, 'THE KILL LAW (the table\'s adoption): only a made-up stranger the table holds is ever listed as a child of ours; a number a real process can hold, or one the table does not hold, never');
  const ADOPT = path.join(D, 'standin-adopt-any.cjs');
  fs.writeFileSync(ADOPT, anchored(fs.readFileSync(STANDIN, 'utf8'), '.filter((k) => strangers.has(k))', '', 'a stand-in that adopts any number'));
  ok(require(ADOPT).adoptOf({ [S5]: [NEVER_A_PID - 5] }, new Map()).get(S5).length === 1, 'RED: a copy without the bound adopts a number a real process can hold (the law above bites)');
}

// ════════ §6 B-25a2 (主开发 r8905 / r8908) — THE STOP JUDGES EACH ROW BY THE LISTING THAT NAMED IT ════════
// The ten lines' scene, placed: the REAL engine over a copy of the tree's wrapper whose /proc reads go through ITS OWN stand-in table —
// a made-up hub K3 (`node <checkout>/server.js` by its command line: kept by its SHAPE alone) listed under the job's first process S
// (the table's `adopt`), its made-up child H3 (a hub's conversation). The record never walks before the stop (its pace placed past the
// scene): the stop's own listing is the only one that names H3. THE STALL is placed between the stop's listing and its judge — the
// copy waits on the suite's FILE (never a signal, never load); the suite takes K3 out of the table (the hub exited, H3 re-parented out)
// and the copy reads K3 gone before it judges. THE LAW: H3 is never signalled, and the stop says «1 process not stopped: not proven
// the job's». RED: the train's judge (the fresh chain of each row) signals H3. CONTROL: K3 standing through the judge — H3 kept in both
// forms, nothing said. Every number is made up: a signal reaches nothing (the table's adoption: test-stop-record §5)
console.log('§6 B-25a2 (主开发 r8905 / r8908): the stop judges each row by the LISTING that named it — a hub\'s conversation is never the job\'s, though the hub exits between the stop\'s listing and its judge; a row the stop cannot prove is the job\'s is «not stopped: not proven the job\'s»');
{
  const [K3, H3] = [21, 22].map(MU);
  const JUDGE_RE = /^ {2}\/\/ B-25a2 \(主开发 r8908\): each row judged by the listing that named it[^\n]*\n(?: {2}[^\n]*\n)*? {2}stopTree = \[\.\.\.keyed\.values\(\)\]\.filter\(\(r\) => !\(judge && judge\(r\[0\]\)\)\);\n/m;
  const TRAIN_JUDGE = (src) => anchored(src, JUDGE_RE, '  stopTree = [...keyed.values()].filter((r) => !(kt && kt(r[0])));\n', 'the train\'s stop judge: the fresh chain of each row');
  // THE PLANT IS READ FRESH (the round cure's gate, 6349ca50a-20261205162521-both: three of four copies never formed under load): the stand-in
  // serves its table from a 40 ms cache, so a stop that followed the plant's write inside that window read the table BEFORE the plant — K3
  // never adopted, never listed. These copies require a stand-in whose cache is cut: every read parses the table (the stop's walk bound
  // placed past it below); the plant, then the stop, in that order, by the file
  const STANDIN6 = path.join(D, 'standin-fresh.cjs');
  fs.writeFileSync(STANDIN6, anchored(fs.readFileSync(STANDIN, 'utf8'), '    if (!fresh && cache && Date.now() - cacheAt < 40) return cache;', '    if (!fresh && cache && Date.now() - cacheAt < 0) return cache;', 'the scene\'s stand-in reads its table fresh'));
  const stopHold = async (form, src, { hubStays = false } = {}) => {
    const dd = path.join(D, `b25s-${form}`), f = (n) => path.join(dd, n), q = (x) => JSON.stringify(x);
    fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
    const TBL = f('table.json'), LOG = f('reads.log'), SF = f('s.pid'), HELD = f('held.json'), GO = f('go'), GONE = f('gone.json'), SIG = f('signals.log');
    let phase = { strangers: [] };
    const put = (x) => { if (x) phase = x; const tmp = `${TBL}.${process.pid}.tmp`; fs.writeFileSync(tmp, JSON.stringify({ own: [], ...phase })); fs.renameSync(tmp, TBL); };   // r9932: written whole, as the scene above
    put();
    const head = `process.env.VS_STANDIN_TABLE = ${q(TBL)}; process.env.VS_STANDIN_ROOT = ${q(String(process.pid))} + ',' + process.pid; process.env.VS_STANDIN_LOG = ${q(LOG)}; require(${q(STANDIN6)});   /* this scene's own table, read FRESH at every read (STANDIN6) */\n`;
    let t = anchored(src, "const fs = require('fs');\n", "const fs = require('fs');\n" + head, 'the scene\'s table at the copy\'s head');
    t = anchored(t, 'const RECORD = { paceMs: 2000,', 'const RECORD = { paceMs: 600000,', 'a record that never walks before the stop (the stop\'s listing the only one)');
    t = anchored(t, STOP_LINE, 'const stopMs = 300;   /* PLACED: a 300 ms grace (a made-up member never ends) */', 'the stop\'s grace at 300 ms');
    t = anchored(t, 'exclude: ko, under: treeUnder });', 'exclude: ko, under: treeUnder, maxMs: 5000 });   /* PLACED: the stop\'s one walk unbounded in time (each stand-in read parses its table and logs a line) */', 'the stop\'s walk, its time bound placed past the scene');
    t = anchored(t, '  const kt = keptTest();   // small 3:', `  try { fs.writeFileSync(${q(f('listed.json'))}, JSON.stringify({ keyed: [...keyed.keys()], tree: tree.rows.map((r) => r[0]), cut: !!tree.cut })); } catch { }   /* the stop's listing, its witness */
  try { if ([...keyed.keys()].some((k) => k.startsWith('${H3}:'))) { fs.writeFileSync(${q(HELD)}, JSON.stringify({ keyed: [...keyed.keys()] })); const w = new Int32Array(new SharedArrayBuffer(4)); let t1 = Date.now(); while (!fs.existsSync(${q(GO)}) && Date.now() - t1 < 5000) Atomics.wait(w, 0, 0, 10); t1 = Date.now(); if (fs.readFileSync(${q(GO)}, 'utf8') === 'gone') while (statOf(${K3}) && Date.now() - t1 < 2000) Atomics.wait(w, 0, 0, 10); fs.writeFileSync(${q(GONE)}, JSON.stringify({ k3Gone: !statOf(${K3}) })); } } catch { }   /* PLACED: the stall, once, between the stop's listing and its judge */\n  const kt = keptTest();   // small 3:`, 'the stop held between its listing and its judge — on the suite\'s file, never a signal');
    t = anchored(t, "const termOnce = (p, pass = 'stop') => { if (termed.has(termKey(p)) || !same(p)) return false; ", `const termOnce = (p, pass = 'stop') => { if (termed.has(termKey(p)) || !same(p)) return false; try { fs.appendFileSync(${q(SIG)}, p[0] + ' ' + pass + '\\n'); } catch { } `, 'every signal the stop sends, noted');
    fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), t);
    const jsonOf = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
    const E6 = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: () => { }, apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
    E6.init();
    const job = E6.jobs.get(E6.create({ kind: 'task', name: `b25s-${form}`, cmd: { argv: ['sh', '-c', `trap '' TERM; echo $$ > ${SF}; while :; do sleep 0.1; done`] }, owner }, caller).job.id);   // S deaf to the engine's group signal: it stands while the wrapper walks under it (killed at the grace)
    const out = { form, up: false, held: null, gone: null, ended: false, sigs: [], reach: null, said: false, listed: null };
    try {
      out.up = await until(async () => { await E6._sweep(); const st = E6._readStamp(job); if (st && st.pid) addOwn(st.pid); return !!st && E6._verifyAlive(st) && pidIn(SF) > 1; });
      const S = pidIn(SF);
      put({ strangers: [hubRow(K3, S, H3), kidRow(H3, K3)], adopt: { [S]: [K3] } });
      E6.stop(job);
      out.held = (await until(() => !!jsonOf(HELD), 5000)) ? jsonOf(HELD) : null;
      if (!hubStays) put({ strangers: [kidRow(H3, 1)], adopt: {} });   // K3 exited: H3 re-parented out of the tree, between the listing and the judge
      fs.writeFileSync(GO, hubStays ? 'stays' : 'gone');
      out.gone = (await until(() => !!jsonOf(GONE), 5000)) ? jsonOf(GONE) : null;
      out.ended = await until(async () => { await E6._sweep(); const r0 = job.runs[job.runs.length - 1]; return !!(r0 && r0.endedAt); }, 15000);
      const r0 = job.runs[job.runs.length - 1] || {}, ctl = E6._ctlDir(job, r0.startedAt);
      out.reach = (jsonOf(path.join(ctl, 'exit.json')) || {}).reach || null;
      out.said = (() => { try { return /\[job-wrapper\] stop: 1 process not stopped: not proven the job's \(listed under one that was ending: pid \d+\) — it may still be running/.test(fs.readFileSync(path.join(ctl, 'current.log'), 'utf8')); } catch { return false; } })();
    } finally { E6.shutdown(); }
    out.listed = jsonOf(f('listed.json'));
    try { out.sigs = fs.readFileSync(SIG, 'utf8').trim().split('\n').filter(Boolean).map((l) => Number(l.split(' ')[0])); } catch { out.sigs = []; }
    return out;
  };
  const [C6, R6, K6, KR6] = await Promise.all([stopHold('cure', WRAP), stopHold('train', TRAIN_JUDGE(WRAP)), stopHold('control', WRAP, { hubStays: true }), stopHold('control-train', TRAIN_JUDGE(WRAP), { hubStays: true })]);
  const formed6 = (z, gone) => z.up && z.ended && !!z.held && z.held.keyed.some((k) => k.startsWith(`${K3}:`)) && z.held.keyed.some((k) => k.startsWith(`${H3}:`)) && !!z.gone && z.gone.k3Gone === gone;
  const facts6 = (z) => ({ form: z.form, up: z.up, ended: z.ended, held: !!z.held, gone: z.gone, sigs: z.sigs.map((p) => (p >= NEVER_A_PID ? `made-up+${p - NEVER_A_PID}` : 'ours')), listed: z.listed && { tree: z.listed.tree.map((p) => (p >= NEVER_A_PID ? `made-up+${p - NEVER_A_PID}` : 'ours')), cut: z.listed.cut } });
  ok(formed6(C6, true) && formed6(R6, true) && formed6(K6, false) && formed6(KR6, false), 'PLANT (its witness, all four copies): the stop\'s own listing named K3 and H3 (the record never walked); the stop held between its listing and its judge; K3 exited and the copy read it GONE before judging (the two controls: K3 standing)', [C6, R6, K6, KR6].map(facts6));
  ok(formed6(C6, true) && !C6.sigs.includes(H3) && !C6.sigs.includes(K3) && !!C6.reach && C6.reach.doubt === 1 && C6.said, 'THE LAW (主开发 r8908): H3, listed under the hub K3 and judged after K3\'s exit, is NEVER signalled — kept by the listing that named it (K3\'s own read a doubt) — and the stop says «1 process not stopped: not proven the job\'s (listed under one that was ending) — it may still be running», the run\'s reach doubt 1', { sigs: facts6(C6).sigs, reach: C6.reach, said: C6.said });
  ok(formed6(R6, true) && R6.sigs.includes(H3), 'RED (the train\'s judge — the fresh chain of each row): H3, re-parented when its hub exited, is SIGNALLED — a person\'s conversation ended by another job\'s stop (the law above bites)', { sigs: facts6(R6).sigs });
  ok(formed6(K6, false) && formed6(KR6, false) && !K6.sigs.includes(H3) && !KR6.sigs.includes(H3) && !(K6.reach && K6.reach.doubt) && !K6.said, 'CONTROL: K3 standing through the judge — H3 kept in both forms (its hub\'s by its shape), and nothing new is said on the job\'s row (it was never the job\'s)', { cure: facts6(K6).sigs, train: facts6(KR6).sigs, reach: K6.reach });
  // THE OTHER JUDGES (主开发 r8908 (1)): every wrapper judge that reads after a listing judges by it — the stop's, groupLeft, the scope's rows
  // and drain, the escapee scan; each body calls the listing judge (a census of the text, its red a copy without one)
  const bodyOf = (src, head, next) => { const a = src.indexOf(head), b = src.indexOf(next, a + head.length); return a < 0 || b < 0 ? '' : src.slice(a, b); };
  const JUDGES = [['function onStop(', '\nfunction scopeRows('], ['function scopeRows(', '\nfor (const sig of'], ['async function drainScope(', '\n  if (!rung.policy)'], ['function groupLeft(', '\nconst same = '], ['function escapedOf(', '\nasync function drainGroup(']];
  const census = (src) => JUDGES.filter(([h, n]) => !/\.listing\(/.test(bodyOf(src, h, n))).map(([h]) => h);
  ok(census(WRAP).length === 0, `THE OTHER JUDGES (r8908 (1)): the stop's, the scope's rows, its drain, groupLeft and the escapee scan each judge by their own listing (${JUDGES.length} bodies read)`, census(WRAP));
  const noGroup = anchored(WRAP, "  const judge = kept && kept.listing ? kept.listing(seen) : kept;   // B-25a2: judged by this listing, after it\n", "  const judge = kept;   /* MUTANT: the fresh chain only */\n", 'groupLeft without its listing');
  ok(census(noGroup).join() === 'function groupLeft(', 'RED (groupLeft without its listing judge): the census names it (the law above bites)', census(noGroup));
}
// ════════ §7 B-25a2's round (主开发 r9010) — EVERY JUDGE AFTER A LISTING, DRIVEN ════════
// The wrapper's OWN functions, compiled from its text (as test-stop-tree drives the drain), over a made-up process table: every read
// answered by the table (no machine read), every number 2^22 or above (the kill law), every kill a NOTE (killNow, the manager's kill and
// a write of cgroup.kill are the world's own stubs). Each law with its RED: an anchored copy of the wrapper, compiled the same way
console.log('§7 B-25a2\'s round (主开发 r9010): every judge after a listing judges by it — the cgroup rung\'s END and FORCE (THE MUST), the scope\'s rows, the drain\'s own, the group\'s rows and the escapee scan, each with its red; a hub stays a hub while the stop ends it; what cannot be a hub is never a doubt; the stop\'s own doing by identity; what is left said with its numbers');
const fnOf7 = (src, head) => { const i = src.indexOf(head); if (i < 0) throw new Error('§7: not found: ' + head); for (let k = src.indexOf(') {', i) + 2, d = 0; k < src.length; k++) {   // the BODY's brace (a destructured parameter has its own)
  if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (d === 0) return src.slice(i, k + 1); } } throw new Error('§7: unclosed: ' + head); };
const lineOf7 = (src, head) => { const i = src.indexOf(head); if (i < 0) throw new Error('§7: not found: ' + head); return src.slice(i, src.indexOf('\n', i)); };
const FNS7 = ['function endedIsZ(state) {', 'function statRow(pid) {', 'function startOf(pid) {', 'function listingOf(pids) {', 'function pidsSaid(pids, n) {', 'function shapeAt(pid, start, comm) {', 'function hubShape3(pid, start = 0) {', 'function doubtOf(r, start = 0) {', 'function hubShaped(pid) {', 'function nodeOrUnknown(pid) {', 'function keptByChain(pid, keep, {', 'function hubChain(hub, {', 'function keptTest() {', 'function scopeRows() {', 'function procsOf(dir) {', 'function procsOrNull(dir) {', 'async function forceScope(why) {', 'async function drainScope() {', 'function groupLeft() {', 'function keptAncestors() {', 'function envOf(root, pid, rest) {', 'function endingOf(root, pid, rest) {', 'function escapedOf() {'];
const CONSTS7 = ['const GONE_LIST = new Set(', 'const statOf = (pid) =>', 'const termKey = ([pid, st]) =>', 'const rowOf = (pid) =>', 'const same = ([pid, st]) =>'];
const M7 = (k) => NEVER_A_PID + 7000 + k, W7 = M7(0);   // W7: the made-up wrapper
const ST7 = (pid, comm, ppid, pgid, start, exiting = false) => `${pid} (${comm}) ${exiting ? 'R' : 'S'} ${ppid} ${pgid} ${pgid} 0 -1 ${exiting ? 4194560 | 4 : 4194560} 0 0 0 0 0 0 0 0 20 0 1 0 ${start} 0 0`;
const row7 = (pid, comm, ppid, pgid, start, o = {}) => ({ pid, stat: ST7(pid, comm, ppid, pgid, start, !!o.exiting), cmdline: o.exiting ? '' : (o.cmdline ?? `${comm}\0`), exe: o.exiting ? '' : (o.exe ?? `/usr/bin/${comm}`), cwd: o.cwd ?? '/', environ: o.environ ?? 'HOME=/nowhere\0' });
const hub7 = (pid, ppid, pgid, start, o = {}) => row7(pid, 'node', ppid, pgid, start, { cmdline: '/usr/bin/node\0/co/server.js\0', exe: '/usr/bin/node', ...o });
const world7 = (src, { rows, scope = null, kept = [], termedK = [], killedKs = [], main = null, mark = '', stopping = 'SIGTERM', keeps = false } = {}) => {
  const T = new Map(rows.map((r) => [r.pid, r])), notes = { killNow: [], scopeKill: [], termOnce: [], sayKept: [] };
  const enoent = () => Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
  const fsx = {
    readFileSync: (p) => { p = String(p); if (scope && p === `${scope.dir}/cgroup.procs`) return scope.list.join('\n') + '\n'; const m = /^\/proc\/(\d+)\/(stat|cmdline|environ)$/.exec(p), r = m && T.get(Number(m[1])), f = r && r[m[2]]; if (f === undefined || f === null) throw enoent(); return f; },
    readlinkSync: (p) => { const m = /^\/proc\/(\d+)\/(exe|cwd)$/.exec(String(p)), r = m && T.get(Number(m[1])), f = r && r[m[2]]; if (!f) throw enoent(); return f; },
    readdirSync: (p) => (String(p) === '/proc' ? [...T.keys()].map(String) : []),
    existsSync: () => false, statSync: () => { throw enoent(); }, writeFileSync: (p) => { notes.scopeKill.push(String(p).split('/').pop()); },
  };
  const env = {
    fs: fsx, path, process: { pid: W7, getuid: () => -1 }, RECORD: { kept: new Set(kept), doubt: new Set(), keptMax: 4096 }, HUBSEEN: { hub: new Set(), seen: new Map(), max: 65536 },
    termed: new Map(termedK.map((k) => [k, { at: 0, pass: 'stop', ok: true }])), killedK: new Set(killedKs), child: main ? { pid: main[0] } : null, mainStart: main ? main[1] : 0,
    CHECKOUT: '/co', SERVER_JS: '/co/server.js', scopeDir: scope ? scope.dir : '/nowhere', isKeeper: () => false, keptInScope: () => 0, keptOutHere: () => Object.assign([], { hub: 0 }),
    sayKept: (n) => notes.sayKept.push(n), killNow: (p) => { notes.killNow.push(p[0]); return true; }, scopeKill: async (sig) => { notes.scopeKill.push(sig); return true; }, termOnce: (p) => { notes.termOnce.push(p[0]); return true; },
    scopeTerm: async () => false, stopping, keeps, stamp: { starttime: 0 }, stopAt: 0, stopMs: 1, rung: { policy: true }, keeper: null, keeperSaid: null, mainWasHub: false, nap: async () => { }, stopTree: [], bootId: () => 'b', MARK: mark, MARK_RUN: '',
  };
  const body = `let listUnread = '', forced = '';\n${CONSTS7.map((h) => lineOf7(src, h)).join('\n')}\n${FNS7.map((h) => fnOf7(src, h)).join('\n')}\nreturn { keptTest, scopeRows, forceScope, drainScope, groupLeft, escapedOf, listingOf, pidsSaid, RECORD, HUBSEEN };`;
  return { ...new Function(...Object.keys(env), body)(...Object.values(env)), notes, T };   // eslint-disable-line no-new-func
};
const red7 = (a, b, why) => anchored(WRAP, a, b, why);
const k7 = (pid, start) => `${pid}:${start}`;
// THE SCENE of the must (the round's, no race): a hub the job started ran a conversation H in the job's scope; the stop's listing kept H
// (its identity in RECORD.kept); the hub ended and H was re-parented (its parent now 1, its own group). P: a job process deaf to the stop
const [H7, P7] = [M7(1), M7(2)], SCOPE7 = { dir: '/fake/scope7' };
const mustRows = (withP) => [row7(H7, 'claude', 1, H7, 701), ...(withP ? [row7(P7, 'sleep', W7, W7, 702)] : [])];
{
  const RED_HELD = red7("  const judge = list && kept && kept.listing ? kept.listing(listingOf(list)) : kept;\n  const held = list === null ? keptInScope() : judge ? list.filter((p) => judge(p)).length : 0;", "  const held = list === null ? keptInScope() : kept ? list.filter((p) => kept(p)).length : 0;", 'the force counted by the fresh chain (the train\'s)');
  const RED_END = red7('  const finJudge = !unread && kept && kept.listing ? kept.listing(listingOf(fin)) : kept;', '  const finJudge = kept;', 'the end judged by the fresh chain (the train\'s)');
  const f = world7(WRAP, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)] }); await f.forceScope('it did not end in 0.3 s — its scope was killed');
  const fr = world7(RED_HELD, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)] }); await fr.forceScope('it did not end in 0.3 s — its scope was killed');
  ok(f.notes.killNow.join() === String(P7) && !f.notes.scopeKill.length && f.notes.sayKept.join() === '1', 'THE MUST, its FORCE: a deaf job process ran the grace out beside H (kept by the stop\'s listing, its hub gone, re-parented) — the force counts H held and goes ONE BY ONE: P killed, H never, the scope never killed whole', f.notes);
  ok(fr.notes.scopeKill.includes('SIGKILL') && !fr.notes.killNow.length, 'RED (the force counted by the fresh chain — the train\'s): H\'s chain reaches no hub, nothing held, the WHOLE scope killed — H with it (the law above bites)', fr.notes);
  const e = world7(WRAP, { rows: mustRows(false), scope: { ...SCOPE7, list: [H7] }, kept: [k7(H7, 701)] }), er = world7(RED_END, { rows: mustRows(false), scope: { ...SCOPE7, list: [H7] }, kept: [k7(H7, 701)] });
  const ed = await e.drainScope(), erd = await er.drainScope();
  ok(ed.scopeEmpty === true, 'THE MUST, its END: the job\'s processes gone, H still in the scope — the end judged by its listing writes the scope EMPTY FOR THE JOB (the engine reaps nothing over H)', ed);
  ok(erd.scopeEmpty === false, 'RED (the end judged by the fresh chain — the train\'s): «not empty» — the engine\'s reap would write cgroup.kill over H (the law above bites)', erd);
  // the scope's rows and the drain's own, each with its red: the same H, the same P
  const RED_ROWS = red7('  const judge = kept && kept.listing ? kept.listing(seen) : kept;\n  return ids.filter((l) => !(judge && judge(l))).map(rowOf).filter(Boolean);', '  const judge = kept;\n  return ids.filter((l) => !(judge && judge(l))).map(rowOf).filter(Boolean);', 'the scope\'s rows by the fresh chain');
  const s = world7(WRAP, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)] }).scopeRows(), sr = world7(RED_ROWS, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)] }).scopeRows();
  ok(s.map((r) => r[0]).join() === String(P7) && sr.map((r) => r[0]).includes(H7), 'THE SCOPE\'s ROWS judged by their listing: P only — H, kept once, never a row of the stop; RED (the fresh chain): H a row (the law above bites)', { cure: s.map((r) => r[0] - NEVER_A_PID), red: sr.map((r) => r[0] - NEVER_A_PID) });
  const RED_OWN = red7('own = () => { const ps = procsOf(scopeDir), seen = listingOf(ps); const judge = kept && kept.listing ? kept.listing(seen) : kept; return ps.filter((p) => !(judge && judge(p))); };', 'own = () => { const ps = procsOf(scopeDir); return ps.filter((p) => !(kept && kept(p))); };', 'the drain\'s own by the fresh chain');
  const o = await world7(WRAP, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)], stopping: null }).drainScope(), or = await world7(RED_OWN, { rows: mustRows(true), scope: { ...SCOPE7, list: [H7, P7] }, kept: [k7(H7, 701)], stopping: null }).drainScope();
  ok(o.left && o.left.n === 1 && or.left && or.left.n === 2, `THE DRAIN's OWN judged by its listing: what the run left is P alone (${o.left && o.left.n}); RED (the fresh chain): H counted the job's (${or.left && or.left.n}) (the law above bites)`, { cure: o.left, red: or.left });
}
{
  // the group's rows: H in the job's GROUP (a conversation its hub started there), its hub gone — kept by the stop's listing
  const rows = [row7(H7, 'claude', 1, W7, 701), row7(P7, 'sleep', W7, W7, 702)];
  const RED_GL = red7('  const judge = kept && kept.listing ? kept.listing(seen) : kept;   // B-25a2: judged by this listing, after it', '  const judge = kept;', 'the group\'s rows by the fresh chain');
  const g = world7(WRAP, { rows, kept: [k7(H7, 701)] }).groupLeft(), gr = world7(RED_GL, { rows, kept: [k7(H7, 701)] }).groupLeft();
  ok(g.map((r) => r[0]).join() === String(P7) && gr.map((r) => r[0]).includes(H7), 'THE GROUP\'s ROWS (groupLeft) judged by their listing: P only; RED (the fresh chain): H a row of the drain (the law above bites)', { cure: g.map((r) => r[0] - NEVER_A_PID), red: gr.map((r) => r[0] - NEVER_A_PID) });
  // the escapee scan: H carries the job's mark (its hub was the job's), outside the group, its hub gone — kept by the stop's listing; E a true escapee
  const E7 = M7(3), MARK7 = 'VIBESPACE_JOB_ID=jb-made-up-7', env7 = `HOME=/nowhere\0${MARK7}\0`;
  const er = [row7(H7, 'claude', 1, H7, 701, { environ: env7 }), row7(E7, 'sleep', 1, E7, 703, { environ: env7 })];
  const RED_ESC = red7("  if (kept && kept.listing && out.length) { const lk = kept.listing(seen); for (let i = out.length - 1; i >= 0; i--) if (lk(out[i][0])) { out.parents.delete(out[i][0]); out.splice(i, 1); } }", '', 'the escapee scan without its listing');
  const x = world7(WRAP, { rows: er, kept: [k7(H7, 701)], mark: MARK7 }).escapedOf(), xr = world7(RED_ESC, { rows: er, kept: [k7(H7, 701)], mark: MARK7 }).escapedOf();
  ok(x.map((r) => r[0]).join() === String(E7) && xr.map((r) => r[0]).includes(H7), 'THE ESCAPEE SCAN judged by its listing: the true escapee E only; RED (its listing not read): H an escapee of the job (the law above bites)', { cure: x.map((r) => r[0] - NEVER_A_PID), red: xr.map((r) => r[0] - NEVER_A_PID) });
}
{
  // (a) A HUB IS A HUB EVEN WHILE THE STOP ENDS IT: J, a hub the job's shell started IN THE JOB's GROUP, and its conversation H. The stop's
  // first listing reads J a hub; the engine's group signal reaches J — at the next listing J is in its exit instant (unreadable as a hub)
  // (the second listing judges H2, a conversation J started since — never judged before: H, kept at the first, is kept by the run's memory of
  // H itself, so it cannot show the hub's)
  const J7 = M7(4), H2 = M7(9), rowsUp = [hub7(J7, W7, W7, 710), row7(H7, 'claude', J7, H7, 711)], rowsEnding = [hub7(J7, W7, W7, 710, { exiting: true }), row7(H7, 'claude', J7, H7, 711), row7(H2, 'claude', J7, H2, 712)];
  const twice = (src) => { const w = world7(src, { rows: rowsUp }), first = w.keptTest().listing(w.listingOf([J7, H7]))(H7); for (const r of rowsEnding) w.T.set(r.pid, r); return { first, second: w.keptTest().listing(w.listingOf([J7, H7, H2]))(H2) }; };
  const a = twice(WRAP), ar = twice(red7('  if (HUBSEEN.hub.has(k)) return true;\n', '', 'a hub read again at every listing'));
  ok(a.first && a.second, '(a) A HUB IS A HUB EVEN WHILE THE STOP ENDS IT: J (in the job\'s group, read a hub at the first listing) is in its exit instant at the next — H2, its newer conversation first listed there under it, is still kept', a);
  ok(ar.first && !ar.second, 'RED (the hub read again at every listing): J unreadable and in the job\'s group — the walk passes it, H2 judged the job\'s (the law above bites)', ar);
}
{
  // (b) AN ANCESTOR THAT CANNOT BE A HUB IS NEVER A DOUBT: the job runs `script` (its own session); the stop's cascade ends it (the pty's
  // hangup) — at the judge it is exiting; Q, its child, is the job's
  const S7 = M7(5), Q7 = M7(6), rows = [row7(S7, 'script', W7, S7, 720, { exiting: true }), row7(Q7, 'sleep', S7, S7, 721)];
  const judgeQ = (src) => { const w = world7(src, { rows }); const v = w.keptTest().listing(w.listingOf([S7, Q7]))(Q7); return { kept: v, doubt: [...w.RECORD.doubt].map((k) => Number(k.split(':')[0]) - NEVER_A_PID) }; };
  const b = judgeQ(WRAP), br = judgeQ(red7("  if (known && !/node/i.test(comm)) return false;\n", '', 'a listed command not read'));
  ok(!b.kept && !b.doubt.length, '(b) AN ANCESTOR THAT CANNOT BE A HUB IS NEVER A DOUBT: `script` (listed: not node) caught exiting at the judge — Q under it is the job\'s, stopped', b);
  ok(br.kept && br.doubt.includes(Q7 - NEVER_A_PID), 'RED (the listed command not read): Q kept as a DOUBT, left running (the law above bites)', br);
}
{
  // THE STOP's OWN DOING, each exemption with its red: X a node process caught exiting at the judge (no hub read can be made), R under it
  const X7 = M7(7), R7 = M7(8);
  const scene = (src, { group = false, main = null, termedK = [], killedKs = [] } = {}) => { const w = world7(src, { rows: [row7(X7, 'node', W7, group ? W7 : X7, 730, { exiting: true }), row7(R7, 'sleep', X7, X7, 731)], main, termedK, killedKs }); const v = w.keptTest().listing(w.listingOf([X7, R7]))(R7); return { kept: v, doubt: w.RECORD.doubt.size }; };
  const MAIN = "(child && p === child.pid && (!mainStart || start === mainStart)) || ";
  const cuts = [
    ['the job\'s MAIN, by its identity', { main: [X7, 730] }, red7(MAIN, '', 'no main exemption')],
    ['a member of the job\'s GROUP', { group: true }, red7('Number(lp[2]) === process.pid || ', '', 'no group exemption')],
    ['one this stop SIGNALLED (its table)', { termedK: [k7(X7, 730)] }, red7(' || termed.has(k) || killedK.has(k)', ' || killedK.has(k)', 'no signalled exemption')],
    ['one the drain\'s KILL ended (r9010 (d))', { killedKs: [k7(X7, 730)] }, red7(' || termed.has(k) || killedK.has(k)', ' || termed.has(k)', 'no killed exemption')],
  ];
  for (const [what, o, red] of cuts) { const c = scene(WRAP, o), r = scene(red, o); ok(!c.kept && !c.doubt && r.kept && r.doubt === 1, `THE STOP's OWN DOING — ${what}: X ended by the stop, R under it the job's, stopped; RED (that exemption cut): R kept as a doubt (the law above bites)`, { cure: c, red: r }); }
  const other = scene(WRAP, { main: [X7, 999] }), otherBare = scene(red7(MAIN, '(child && p === child.pid) || ', 'the main by its number'), { main: [X7, 999] });
  ok(other.kept && other.doubt === 1 && !otherBare.kept, '(d) THE MAIN BY ITS IDENTITY: a process holding the main\'s number with another start is NOT the main — R left alone as a doubt; RED (the main by its number): walked past, R stopped (the law above bites)', { cure: other, red: otherBare });
}
{
  // (c) WHAT IS LEFT, SAID WITH ITS NUMBERS: at most eight, then the count of the rest — the job's log, the journal's words, the card
  const w = world7(WRAP, { rows: [] }), ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(M7);
  const said = w.pidsSaid(ten.slice(0, 8), 10), rec = M.reachRecord({ doubt: 10, doubtPids: ten }), two = M.reachRecord({ doubt: 2, doubtPids: [M7(1), M7(2)] });
  ok(said === `pid ${ten.slice(0, 8).join(', ')} and 2 more` && rec.doubtPids.length === 8 && M.reachWords(rec) === `10 processes not stopped: not proven the job's (listed under one that was ending: pid ${ten.slice(0, 8).join(', ')} and 2 more) — they may still be running`, '(c) THE NUMBERS: the job\'s log and the journal name at most eight, then the count of the rest', { said, words: M.reachWords(rec) });
  ok(L.runReachWords({ reach: two }, tEn) === `2 processes not stopped (pid ${M7(1)}, ${M7(2)}): not proven the job's — they may still be running` && L.runReachWords({ reach: rec }, tEn) === `10 processes not stopped (pid ${ten.slice(0, 8).join(', ')} and 2 more): not proven the job's — they may still be running` && L.runReachWords({ reach: { doubt: 2 } }, tEn) === '2 processes not stopped: not proven the job\'s — they may still be running', '(c) THE CARD says them, the rest\'s count «and N more» as the log (r9097 (4); an older record without numbers keeps its words)', { two: L.runReachWords({ reach: two }, tEn) });
  ok(["1 process not stopped (pid {pids}): not proven the job's — it may still be running", "{n} processes not stopped (pid {pids}): not proven the job's — they may still be running", "{n} processes not stopped (pid {pids} and {more} more): not proven the job's — they may still be running"].every((k) => typeof ZH[k] === 'string' && ZH[k].includes('{pids}') && typeof JA[k] === 'string' && JA[k].includes('{pids}')), '(c) zh and ja: both keys, each with its numbers');
}
report();
