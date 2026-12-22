#!/usr/bin/env node
// ci-step-bound — THE TIER'S OWN BOUND, FROM OUTSIDE THE LAUNCHER (主开发 r14874 (3) / r14884, lane bl-ci, 2026-12-21).
// The release's own hosted run (50869461005) lost heavy 7/8 to the runner's 60-min cut with its suite step still in progress: no
// reading notice at 30 min, no stop at 57, no upload — every timer of the in-process stop (scripts/ci.mjs jobDeadlineOf, r9742
// (10)) rides the launcher's own event loop, and that loop was held or the process gone; the platform serves no log of a cut job,
// so nothing said what ran. This file is the ONE text the workflow's suite steps run and the leg (scripts/test-ci-step-bound.mjs)
// runs:   node scripts/ci-step-bound.mjs --job <the workflow's job id> -- <command…>
// It runs <command> as its child, in a process group the child leads, and cuts it from OUTSIDE at the job's instants (ci.mjs
// outsideBoundOf — for the heavy shards' 60: the in-process stop 57:00 and its SIGKILL 57:30 · the outside cut 58:00, its SIGKILL
// 58:30, this wrapper's own end 59:00 at the latest · the runner's cut 60:00; the upload after it keeps a minute). At the cut,
// BEFORE its signal, it names what ran: the suites alive under the launcher by the test file's name alone (never a command line),
// and the reading file's last line — or that the file is EMPTY — in an annotation and in the file the job uploads.
// IT NEVER TURNS A RED GREEN: its exit is the command's own for every end of the command's (its code; a signal as 128 + its number)
// and 124, «CUT BY THE TIER'S OWN BOUND», at the bound, whatever the command exits on the cut. IT NEVER RUNS UNBOUNDED: a start
// mark (VS_CI_JOB_T0, written by the job's first step) that is missing, not a number, or not a start of this job (in the future,
// or older than the job's bound), and a job whose bound the workflow does not state, REFUSE by name (exit 2) before anything runs.
// WHAT IT SIGNALS (Node's manual, child_process.spawn options.detached — the same text in Node 22 and 24, the runner's majors):
// «On non-Windows platforms, if options.detached is set to true, the child process will be made the leader of a new process group
// and session.» — and process.kill with a negative pid is kill(2)'s «If pid is less than -1, then sig is sent to every process in
// the process group whose ID is -pid.» So a signal reaches the child and what stayed in ITS group — a group this wrapper made —
// never the job's shell, never another group (a hub a suite started detached keeps its own; the runner ends it with the job).
// A signal the runner sends THIS step (a cancel) is handed to that group: the wrapper is never a wall around the command.
// The child's output passes through this process, so the step ends when it does, whatever a grandchild still holds open.
// THE ENVIRONMENT IT HANDS ON IS THE STEP'S OWN, WHOLE (主开发 r15123): it loads scripts/scratch.mjs through ci.mjs, and that module gives
// every main file of scripts/ a home and a BUILT environment of its own — so this file is a row of its NOT_REHOMED, as ci.mjs is.
// Without the row (hosted run 50957914090) the tier runner lost 75 names and the PATH the pin step's claude stands on: the record
// oracle red, and the run's one real turn never ran, in a green job. No lane read it: a test machine's home is a temp folder.
// It lives on the workflow's road alone: no machine of ours runs it outside the leg.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { workflowJobBoundAt, outsideBoundOf, shardReadingPathOf, STEP_BOUND_KILL_MS } from './ci.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CUT_CODE = 124;
export const REFUSED_CODE = 2;
export const CUT_WORDS = 'CUT BY THE TIER\'S OWN BOUND';
export const NAMING_MS = 10000;   // the naming's own bound: the cut's SIGTERM waits for it this long at most
/** the cut's file in a job that keeps no reading file (the fast job's failure upload takes `fail-logs/*.log`; test-ci-gate §2i) */
export const stepCutName = (sha) => `${sha ? String(sha).slice(0, 8) : 'nosha'}.step-cut.log`;
/** the jobs it stands in: inProcess = the command stops itself before the bound (ci.mjs --heavy), so the cut stands after that stop */
export const JOBS = Object.freeze({
  'heavy-shards': { inProcess: true, folder: path.join('data', 'ci-heavy'), keepsMark: true },   // ci.mjs reads the mark (its own stop), then drops it
  fast: { inProcess: false, folder: path.join('data', 'ci-fast'), keepsMark: false },            // no stop of its own; no suite is handed the job's start
});

/** PURE: the arguments → { job, cmd } or { refusal } */
export function argsOf(argv) {
  const k = argv.indexOf('--'), head = k < 0 ? argv : argv.slice(0, k), cmd = k < 0 ? [] : argv.slice(k + 1);
  const j = head.indexOf('--job'), job = j >= 0 ? head[j + 1] : null;
  if (!job || !Object.hasOwn(JOBS, job)) return { refusal: `--job names no job this wrapper stands in (${Object.keys(JOBS).join(', ')}) — got «${job || ''}»` };
  if (!cmd.length) return { refusal: 'no command after --' };
  return { job, cmd };
}
/** PURE: the start mark at `nowMs` with the job's bound → { t0 } (epoch seconds) or { refusal } — missing, not a whole number, in
 *  the future, or older than the bound itself (the runner would have cut that job already) */
export function startMarkOf(v, nowMs, boundMin) {
  if (v === undefined || v === null || String(v).trim() === '') return { refusal: 'the job\'s start mark VS_CI_JOB_T0 is missing' };
  const s = String(v).trim();
  if (!/^[1-9][0-9]{0,11}$/.test(s)) return { refusal: `the job's start mark VS_CI_JOB_T0 is not a number («${s.slice(0, 40)}»)` };
  const t0 = Number(s), ageMs = nowMs - t0 * 1000;
  if (ageMs < -60000) return { refusal: `the job's start mark VS_CI_JOB_T0 (${s}) is ${Math.round(-ageMs / 1000)} s in the future — not a start of this job` };
  if (boundMin > 0 && ageMs > boundMin * 60000) return { refusal: `the job's start mark VS_CI_JOB_T0 (${s}) is older than the job's bound of ${boundMin} min — not a start of this job` };
  return { t0 };
}
/** PURE: a child's /proc cmdline (NUL-separated) → its word at the cut: the test file it runs (test-….mjs), else its program's
 *  file name («the program git»), a node program with its script's file name («the program node (npm-cli.js)» — the build) —
 *  never the command line itself, never an argument but that one file name */
export function childWord(cmdline) {
  const argv = String(cmdline || '').split('\0').filter(Boolean);
  for (const x of argv) { const m = /(?:^|\/)(test-[\w.-]+\.mjs)$/.exec(x); if (m) return m[1]; }
  const clean = (s) => path.basename(s).replace(/[^\w.+-]/g, '').slice(0, 40);
  const prog = argv.length ? clean(argv[0]) : '';
  if (!prog) return null;
  const script = prog === 'node' ? argv.slice(1).find((x) => !x.startsWith('-') && /\.[cm]?js$/.test(x)) : null;
  return script ? `the program node (${clean(script)})` : `the program ${prog}`;
}
/** PURE: the cut's one line */
export function cutLineOf({ job, atMin, boundMin, alive = [], reading = null, last = '', unnamed = false }) {
  const said = unnamed ? 'no forty-hex GITHUB_SHA, so the reading file cannot be named'
    : reading === null ? 'this job keeps no reading file'
    : last ? `the reading file's last line «${String(last).slice(0, 600)}»`
      : 'the reading file is EMPTY — the launcher wrote no reading line (held, or gone, before its plan)';
  return `${CUT_WORDS} — ${job} at ${atMin.toFixed(2)} min of its job (its bound ${boundMin} min): alive under the launcher ${alive.length ? alive.join(', ') : 'nothing'}; ${said}`;
}
const within = (p, ms) => Promise.race([p, new Promise((res) => { const t = setTimeout(() => res(null), ms); t.unref(); })]);
/** what is alive under the launcher `pid`: each of ITS children's word (childWord) — the suites by their test file, sorted, then
 *  any other program — read through /proc/<pid>/task/<tid>/children and each child's cmdline alone (the launcher's own children,
 *  never another process); asynchronous, so a process held on a dead mount never holds this loop */
async function aliveUnder(pid) {
  const kids = new Set();
  for (const t of await fs.promises.readdir(`/proc/${pid}/task`).catch(() => [])) {
    const s = await fs.promises.readFile(`/proc/${pid}/task/${t}/children`, 'utf8').catch(() => '');
    for (const c of s.split(/\s+/).filter(Boolean).map(Number)) if (c > 0) kids.add(c);
  }
  const words = [];
  for (const c of kids) { const w = childWord(await fs.promises.readFile(`/proc/${c}/cmdline`, 'utf8').catch(() => '')); if (w) words.push(w); }
  return [...words.filter((w) => !w.startsWith('the program ')).sort(), ...words.filter((w) => w.startsWith('the program ')).sort()];
}
const lastLineOf = async (f) => { const t = await fs.promises.readFile(f, 'utf8').catch(() => ''); const ls = t.split('\n').filter((l) => l.trim()); return ls.length ? ls[ls.length - 1] : ''; };
const annotate = (s) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');

async function main() {
  const refuse = (why) => {
    console.log(`::error title=ci-step-bound::REFUSED — ${annotate(why)}: no bound can be set, nothing ran`);
    console.error(`[ci-step-bound] REFUSED — ${why}: nothing ran`);
    process.exit(REFUSED_CODE);
  };
  const a = argsOf(process.argv.slice(2));
  if (a.refusal) refuse(a.refusal);
  let wf = '';
  try { wf = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'ci.yml'), 'utf8'); } catch { }
  const boundMin = workflowJobBoundAt(wf, a.job);
  if (!(boundMin > 0)) refuse(`the workflow states no bound (timeout-minutes) for the job «${a.job}»`);
  const mark = startMarkOf(process.env.VS_CI_JOB_T0, Date.now(), boundMin);
  if (mark.refusal) refuse(mark.refusal);
  const job = JOBS[a.job], b = outsideBoundOf({ t0: mark.t0, boundMin, inProcess: job.inProcess });
  if (Date.now() >= b.outsideAtMs) refuse(`the job's start mark VS_CI_JOB_T0 (${mark.t0}) is past this job's own cut (${((b.outsideAtMs - b.t0Ms) / 60000).toFixed(2)} min of its ${boundMin}) — no room to run and be cut by its instants`);
  const dir = process.env.VS_CI_STEP_BOUND_DIR ? path.resolve(process.env.VS_CI_STEP_BOUND_DIR) : path.join(REPO, job.folder);   // the leg's scratch folder; the job's upload folder otherwise
  const sha = /^[0-9a-f]{40}$/.test(String(process.env.GITHUB_SHA || '').trim()) ? String(process.env.GITHUB_SHA).trim() : '';   // forty hex, else «nosha»
  const reading = job.inProcess && sha ? shardReadingPathOf(sha, dir) : null;
  const unnamed = job.inProcess && !sha;   // a job that keeps a reading file, with no sha to name it by
  const cutFile = reading || path.join(dir, 'fail-logs', stepCutName(sha));
  const minOf = (ms) => (ms - b.t0Ms) / 60000;
  console.log(`[ci-step-bound] ${a.job}: its bound ${boundMin} min from the job's start ${new Date(b.t0Ms).toISOString()} — ${job.inProcess ? `the step's own stop at ${minOf(b.stopAtMs).toFixed(2)} min, its last act at ${minOf(b.stopKillAtMs).toFixed(2)}; ` : ''}the outside cut at ${minOf(b.outsideAtMs).toFixed(2)} min, its SIGKILL at ${minOf(b.outsideKillAtMs).toFixed(2)}, this step's end at ${minOf(b.endAtMs).toFixed(2)} at the latest; the runner's cut at ${minOf(b.limitAtMs).toFixed(2)}`);

  const env = { ...process.env };
  if (!job.keepsMark) delete env.VS_CI_JOB_T0;
  delete env.VS_CI_STEP_BOUND_DIR;
  let child = null, cut = false, ended = false, named = Promise.resolve();
  // the group the child leads, ONLY while its leader is unreaped (`ended` is set in the exit event, before any later timer or signal):
  // after that its number is nobody's to signal from here — what a cut leader leaves is the runner's, at the job's end
  const group = (sig) => { if (!child || !child.pid || ended) return; try { process.kill(-child.pid, sig); } catch { } };
  // the three handlers stand BEFORE the spawn (r14906): a cancel the runner sends at any instant from here is handed to the group
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => group(sig));
  // its OWN output's error (a closed pipe) never ends it: its timers stay, the cut still comes — and the child's stream that fed it
  // is DRAINED to nowhere from then on (r14915 (8)), so the child never blocks on a full pipe until the cut
  const broken = { stdout: false, stderr: false };
  const drain = (k) => { if (!child) return; try { child[k].unpipe(process[k]); } catch { } child[k].resume(); };
  for (const k of ['stdout', 'stderr']) process[k].on('error', () => { broken[k] = true; drain(k); });
  try { child = spawn(a.cmd[0], a.cmd.slice(1), { stdio: ['inherit', 'pipe', 'pipe'], detached: true, env }); } catch (e) { console.error(`[ci-step-bound] the command did not start: ${e.message}`); process.exit(127); }
  for (const k of ['stdout', 'stderr']) { if (broken[k]) drain(k); else child[k].pipe(process[k]); }
  const timers = [];
  const at = (ms, fn) => { const t = setTimeout(fn, Math.max(0, ms - Date.now())); timers.push(t); return t; };
  const finish = (code) => { for (const t of timers) clearTimeout(t); process.exit(code); };
  at(b.outsideAtMs, () => {
    if (ended) return;
    cut = true;
    at(b.outsideKillAtMs, () => group('SIGKILL'));
    at(b.endAtMs, () => { console.error(`[ci-step-bound] the group outlived its SIGKILL by ${STEP_BOUND_KILL_MS / 1000} s — this step ends here (${CUT_CODE})`); finish(CUT_CODE); });
    // THE NAMING, before the signal — the step's end waits for it (each read is bounded: at most NAMING_MS + 4 s)
    named = (async () => {
      const alive = child.pid ? (await within(aliveUnder(child.pid), NAMING_MS)) : [];
      const last = reading ? (await within(lastLineOf(reading), 2000)) : '';
      const line = cutLineOf({ job: a.job, atMin: minOf(Date.now()), boundMin, alive: ended ? ['(the launcher itself had ended)'] : alive || ['(the naming passed its bound)'], reading, unnamed, last: last === null ? '(the file could not be read within 2 s)' : last });
      process.stdout.write(`\n::error title=ci-step-bound::${annotate(line)}\n`);   // on a line of its own, whatever the child's last write left open
      console.error(`\n[ci-step-bound] ${line}`);
      await within(fs.promises.mkdir(path.dirname(cutFile), { recursive: true }).then(() => fs.promises.appendFile(cutFile, `${new Date().toISOString()} ${line}\n`)).catch(() => {}), 2000);
      group('SIGTERM');
    })();
  });
  child.on('error', (e) => { if (ended) return; ended = true; console.error(`[ci-step-bound] the command did not start: ${e.message}`); finish(127); });
  child.on('exit', (code, signal) => {
    if (ended) return;
    ended = true;
    for (const t of timers) clearTimeout(t);
    const status = cut ? CUT_CODE : signal ? 128 + (os.constants.signals[signal] || 0) : code === null ? 1 : code;
    if (cut) console.error(`[ci-step-bound] ${CUT_WORDS}: this step ends ${CUT_CODE}`);
    else if (signal) console.error(`[ci-step-bound] the command ended on ${signal} — ${status}`);
    // its output first (a grandchild holding the pipes open is waited on 5 s at most), and a cut's naming (bounded on its own)
    let left = 3;
    const one = () => { if (--left === 0) finish(status); };
    child.stdout.once('close', one); child.stderr.once('close', one);
    if (child.stdout.closed) one();
    if (child.stderr.closed) one();
    named.then(one, one);
    setTimeout(() => named.then(() => finish(status), () => finish(status)), 5000).unref();
  });
}
const realOf = (f) => { try { return fs.realpathSync(f); } catch { return path.resolve(f); } };
if (process.argv[1] && realOf(fileURLToPath(import.meta.url)) === realOf(process.argv[1])) await main();
