#!/usr/bin/env node
// test-stop-record — B-1217 (lane bl-jobs, 主开发 r5932): THE STOP's FIRST REACH IS THE JOB's OWN TREE, KEPT AS IT RUNS. On the group rung
// (no scope lists what a job started) the job wrapper walks its own tree on a pace and keeps each member's identity in memory; at a
// stop the recorded members still alive — the same pid AND start — outside the job's group are signalled beside the walk at the stop.
// A process that left the tree by a double fork AFTER one pace, and dropped the job's environment (no mark for the machine's scan to
// find), is ended by the stop through the record alone. The machine's scan stays the LAST LOOK. What a stop could not look at — a record
// past its rows, a walk cut at its bound, a cut last look — rides the exit record (`reach`) to the run's own line and the journal,
// never an alarm, one sentence a cause (en / zh / ja).
// Fast, real processes: the REAL engine (memoryRungs: [] — the group rung) over a COPY of the real wrapper in a scratch data folder,
// its record's pace placed at 200 ms (the copy's one anchored line; the product's is 2 s) so a scene takes a second. Each law with
// its RED, an anchored copy.
import './scratch.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { checker } from './lib/check.mjs';
import { scratch, anchored } from './scratch.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const M = require('../src/job-model.js');
const { JobManager } = require('../src/jobs.js');
const PI = require('../src/proc-identity.js');
const L = await import(pathToFileURL(path.join(ROOT, 'src/lib/jobs-layout.js')).href);
const ZH = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-zh.js')).href)).default;
const JA = (await import(pathToFileURL(path.join(ROOT, 'src/lib/i18n-ja.js')).href)).default;
const D = scratch('stop-record'); fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
process.on('exit', () => { try { fs.rmSync(D, { recursive: true, force: true }); } catch { } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(20); } return !!(await fn()); };
const WRAP = read('data/bin/job-wrapper.js');
const PACE = (src) => anchored(src, 'const RECORD = { paceMs: 2000,', 'const RECORD = { paceMs: 200,', 'the record at a 200 ms pace (the suite\'s clock)');
const caller = { conversationId: 'conv-rec', sessionId: 'sess-rec', sessionCreatedAt: 1, groups: new Set() };
const owner = { conversation: { backend: 'claude', id: 'conv-rec' }, sessionId: 'sess-rec', sessionCreatedAt: 1, createdBy: 'agent', groupsSnapshot: [] };
const ours = [];   // identities of the processes the scenes start that may outlive them: ended at the exit, by identity only
process.on('exit', () => { for (const id of ours) { try { if (PI.aliveIdentity(id) === true) process.kill(id.pid, 'SIGKILL'); } catch { } } });

/** one task on the real engine over the wrapper `src`: started, READY, stopped, its run judged — what it left and what it said */
async function run(src, tag, script, ready) {
  const dd = path.join(D, tag); fs.mkdirSync(path.join(dd, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(dd, 'bin', 'job-wrapper.js'), src);
  const logs = [];
  const J = new JobManager({ dataDir: dd, broadcast() { }, notifyUser() { return { ok: true }; }, log: (...a) => logs.push(a.join(' ')), apiBase: 'http://127.0.0.1:9', memoryRungs: [] });
  J.init();
  const r = J.create({ kind: 'task', name: 'rec-' + tag, cmd: { argv: ['sh', '-c', script] }, owner }, caller);
  const job = J.jobs.get(r.job.id);
  const up = await until(async () => { await J._sweep(); const st = J._readStamp(job); return !!st && J._verifyAlive(st) && fs.existsSync(ready); });
  const before = Date.now();
  J.stop(job);
  const ended = await until(async () => { await J._sweep(); const run0 = job.runs[job.runs.length - 1]; return !!(run0 && run0.endedAt); }, 15000);
  const run0 = job.runs[job.runs.length - 1] || {};
  const snap = J.snapshot(job);
  let log = ''; try { log = fs.readFileSync(path.join(J._ctlDir(job, run0.startedAt), 'current.log'), 'utf8'); } catch { }
  J.shutdown();
  return { up, ended, ms: Date.now() - before, run: run0, snap, logs, log };
}

// ════════ §1 THE RECORD: a double fork that left the tree after one pace, with no environment — ended by the stop ════════
console.log('§1 the record — what left the tree after one pace, without the job\'s environment, is ended by the stop through the record alone');
const recordScene = async (src, tag) => {
  const G = path.join(D, `${tag}.g`), READY = path.join(D, `${tag}.ready`);
  // A: starts G (its own session, NO environment: neither the job's group nor its mark), lives 0.8 s (four paces), ends — G is
  // re-parented out of the tree; then the job says READY and waits
  const script = `( setsid env -i /bin/sh -c 'echo $$ > ${G}; exec sleep 300' & sleep 0.8 ); : > ${READY}; while :; do sleep 0.1; done`;
  const p = run(src, tag, script, READY);
  const gotG = await until(() => fs.existsSync(G) && /^\d+\s*$/.test(fs.readFileSync(G, 'utf8')), 8000);
  const gpid = gotG ? Number(fs.readFileSync(G, 'utf8').trim()) : 0;
  const g = gpid ? { pid: gpid, starttime: PI.starttimeOf ? PI.starttimeOf(gpid) : Number((fs.readFileSync(`/proc/${gpid}/stat`, 'utf8').split(') ')[1] || '').split(' ')[19]), bootId: PI.bootIdOf() } : null;
  if (g) ours.push(g);
  const r = await p;
  await sleep(100);
  return { ...r, g: !!g, gAlive: g ? PI.aliveIdentity(g) === true : null };
};
const R1 = await recordScene(PACE(WRAP), 'rec');
ok(R1.up && R1.ended && R1.g, 'PLANT (its witness): the job ran, G left its tree after one pace (its pid read from its own file), the stop ended the run', { up: R1.up, ended: R1.ended, g: R1.g });
ok(R1.gAlive === false, 'the stop ENDED G — the record kept it (the same pid AND start read again at the signal); neither the walk at the stop (G had left the tree) nor the machine\'s scan (no mark) could', { gAlive: R1.gAlive, log: R1.log.split('\n').filter((l) => /job-wrapper\] stop/.test(l)).slice(0, 6) });
const noRecord = anchored(PACE(WRAP), /^ {2}for \(const r of recordNow\(\)\) .*\n/m, '', 'the stop without the record');
const R1r = await recordScene(noRecord, 'rec-red');
ok(R1r.g && R1r.gAlive === true, 'RED (the stop without the record — the release\'s reach): G is LEFT RUNNING', { gAlive: R1r.gAlive });

// ════════ §2 WHAT A STOP COULD NOT LOOK AT — the exit record, the run's own line, the journal (never an alarm) ════════
console.log('§2 what a stop could not look at rides the exit record to the run\'s own line and the journal — one sentence a cause, never an alarm');
const WORDS = anchored(anchored(PACE(WRAP), 'max: 4096,', 'max: 1,', 'a record that holds one'), '    if (Date.now() - t0 > 250) { out.cut = true; break; }', '    if (true) { out.cut = true; break; }   /* PLACED: the last look cut at once */', 'the last look cut at once');
// the job lives three paces before READY (0.6 s at the placed 200 ms), so its record has walked its three members (one kept, the rest past)
const wordsScene = async (src, tag) => { const READY = path.join(D, `${tag}.ready`); return run(src, tag, `sleep 300 & sleep 300 & sleep 0.6; : > ${READY}; wait`, READY); };
const R2 = await wordsScene(WORDS, 'words');
const re = R2.run.reach || {};
ok(R2.up && R2.ended, 'PLANT: the job ran with three members (a record that holds one) and was stopped', { up: R2.up, ended: R2.ended });
ok(re.unseen >= 1 && re.lookCut === true && !re.walkCut, `the run's record carries what its stop could not look at (${re.unseen} past the record's one row; the last look cut)`, re);
ok(R2.logs.some((l) => l.includes('its stop could not look at') && l.includes('its stop could not check the whole machine for a process that left it at once')), 'the journal says both, one sentence a cause', R2.logs.filter((l) => /could not/.test(l)));
ok(R2.snap.run && R2.snap.run.reach && R2.snap.run.reach.lookCut === true && R2.snap.run.reach.unseen === re.unseen, 'the snapshot hands the run\'s line its facts', R2.snap.run && R2.snap.run.reach);
ok(/\[job-wrapper\] stop: its stop could not look at \d+ process(es)? it started \(its record holds 1\) — they may be left running/.test(R2.log), 'the job\'s own log says the first reach\'s limit', R2.log.split('\n').filter((l) => /could not look/.test(l)));
const noReach = anchored(WORDS, /, \.\.\.\(stopping && !scoped\(\) && \(RECORD\.past \|\| RECORD\.cut \|\| LAST_LOOK\.cut\) \? \{ reach: [^]*?\} : \{\}\)(?=\}\);)/, '', 'the exit record without its reach');
const R2r = await wordsScene(noReach, 'words-red');
ok(R2r.ended && !R2r.run.reach, 'RED (the exit record without its reach): the run carries nothing of what its stop could not look at', R2r.run.reach || null);

// ════════ §3 THE WORDS — PURE: the record's shape, the journal's sentence, the person's line in en / zh / ja ════════
console.log('§3 the words — one sentence a cause; the person\'s in en / zh / ja');
ok(M.reachRecord(null) === null && M.reachRecord({}) === null && M.reachRecord({ unseen: 0, walkCut: false }) === null, 'a stop that looked at everything carries no reach');
ok(JSON.stringify(M.reachRecord({ unseen: 3, walkCut: true, lookCut: true, other: 'x' })) === JSON.stringify({ unseen: 3, walkCut: true, lookCut: true }), 'its record keeps the three facts only');
ok(M.reachWords({ unseen: 1 }) === 'its stop could not look at 1 process it started — they may still be running' && M.reachWords({ walkCut: true, lookCut: true }) === 'its stop could not look at every process it started — they may still be running; its stop could not check the whole machine for a process that left it at once', 'the journal\'s sentences', [M.reachWords({ unseen: 1 }), M.reachWords({ walkCut: true, lookCut: true })]);
const tEn = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] !== undefined ? String(p[k]) : m));
const KEYS = ['its stop could not look at {n} process(es) it started — they may still be running', 'its stop could not look at every process it started — some may still be running', 'its stop could not check the whole machine for a process that left it at once'];
ok(L.runReachWords({ reach: { unseen: 2, lookCut: true } }, tEn) === 'its stop could not look at 2 process(es) it started — they may still be running · its stop could not check the whole machine for a process that left it at once' && L.runReachWords({ reach: { walkCut: true } }, tEn) === KEYS[1] && L.runReachWords({}, tEn) === '', 'the run\'s own line (the panel): one sentence a cause');
ok(KEYS.every((k) => typeof ZH[k] === 'string' && ZH[k] !== k && typeof JA[k] === 'string' && JA[k] !== k) && ZH[KEYS[0]].includes('{n}') && JA[KEYS[0]].includes('{n}'), 'each sentence has its zh and ja', KEYS.map((k) => [ZH[k], JA[k]]));
report();
