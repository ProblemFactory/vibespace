#!/usr/bin/env node
// THE TIER'S OWN BOUND FROM OUTSIDE (主开发 r14874 (3) / r14884, lane bl-ci, 2026-12-21) — the legs of scripts/ci-step-bound.mjs, the
// ONE file the workflow's suite steps run (test-ci-gate §2t holds the workflow's lines and the instants). Every leg runs THAT file
// over stand-in launchers in a scratch folder, the job's start handed in (VS_CI_JOB_T0) so the job's instants fall seconds from now,
// the bound read from the tree's own ci.yml:
//   · THE CUT — a launcher whose loop is HELD (its SIGTERM handler never runs) with a suite child alive: cut at its instant, named
//     before the signal (the suite by its test file alone, the reading file's last line — its «started» line), ended by the SIGKILL
//     at its instant, the step 124; its RED COPY, the same launcher on today's line (no wrapper), is ended by nothing of the tier's
//     (the leg's own bound ends it, said); a sibling the leg started outside the wrapper's group lives on;
//   · a launcher that exits GREEN on the cut's SIGTERM with an EMPTY reading file: 124 still, and the file named EMPTY;
//   · the fast job's cut: no reading file, the cut line in <sha8>.step-cut.log, and its child never handed the job's start;
//   · THE STATUS forwarded for every end of the command's own (0, 1, 3) and a signal sent to the step (SIGTERM, SIGINT, SIGHUP — the
//     runner's cancel) handed to the group, the command's end on it the step's (143, 130, 129); its RED COPY, a wrapper that
//     swallows the status, reads 0 for a 3;
//   · THE REFUSALS, each by name, exit 2, nothing run: no start mark, one not a number, one in the future, one older than the
//     job's bound, a job it does not stand in, no command; its RED COPY, a wrapper that runs on with no mark, runs the command;
//   · THE ENVIRONMENT (主开发 r15123) — the wrapper handed a home OUTSIDE every temp root (as the hosted runner's is; the machines this
//     runs on have a temp home, so no other leg meets it): its command reads the handed HOME, PATH and names, whole; its RED COPY,
//     the same wrapper beside a scripts/scratch.mjs without its NOT_REHOMED row, hands a built environment.
// Real processes and real signals (a heavy row); every child is bounded by the leg, and the leg's own groups are ended at its close.
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, ok, tmpDirs, mktmp, report } from './ci-gate-kit.mjs';
import { endChild } from './lib/ends-by-identity.mjs';

const okd = (c, n, d) => { ok(c, n); if (!c && d !== undefined) console.error('    ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(-1500).replace(/::/g, ': :')); };   // a red says what it read — never an annotation of its own
const WRAPPER = path.join(REPO, 'scripts/ci-step-bound.mjs');
const SHA = 'c0ffee00' + '1'.repeat(32);
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const groups = [], kids = [];   // the leg's own handles: a group it made (a red copy's, ended as a group), a plain child (the sibling) — ended at the close

try {
  const C = await import('./ci.mjs');
  const W = await import('./ci-step-bound.mjs');
  const yml = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'ci.yml'), 'utf-8');
  const BOUND = { 'heavy-shards': C.workflowJobBoundAt(yml, 'heavy-shards'), fast: C.workflowJobBoundAt(yml, 'fast') };
  okd(BOUND['heavy-shards'] > 0 && BOUND.fast > 0, `the tree's ci.yml states both jobs' bounds (heavy-shards ${BOUND['heavy-shards']}, fast ${BOUND.fast} min)`);
  /** the job's start that puts its outside cut `leadMs` from now: → { t0, b } */
  const startFor = (job, leadMs) => {
    const off = C.outsideBoundOf({ t0: 1, boundMin: BOUND[job], inProcess: W.JOBS[job].inProcess });
    const t0 = Math.floor((Date.now() + leadMs - (off.outsideAtMs - off.t0Ms)) / 1000);
    return { t0, b: C.outsideBoundOf({ t0, boundMin: BOUND[job], inProcess: W.JOBS[job].inProcess }) };
  };

  // the stand-ins, in a scratch folder (each writes what it was handed and a READY line after its handler is set — a pid is no handler)
  const S = mktmp('stepbound'), SS = path.join(S, 'scripts');
  fs.mkdirSync(SS, { recursive: true });
  const put = (name, body) => { fs.writeFileSync(path.join(SS, name), body); return path.join(SS, name); };
  const HEAD = "import fs from 'node:fs';\nimport path from 'node:path';\nimport { spawn } from 'node:child_process';\nconst out = process.argv[2];\nfs.mkdirSync(out, { recursive: true });\nfs.writeFileSync(path.join(out, 'mark'), String(process.env.VS_CI_JOB_T0 ?? 'absent'));\nfs.writeFileSync(path.join(out, 'pid'), String(process.pid));\n";
  const READY = "fs.writeFileSync(path.join(out, 'ready'), String(Date.now()));\n";
  // every stand-in that keeps a loop ends itself once its parent is gone (a leg ended at its own bound leaves nothing behind)
  const ORPHAN = 'const p0 = process.ppid;\nsetInterval(() => { if (process.ppid !== p0) process.exit(0); }, 250);\nsetTimeout(() => {}, 180000);\n';
  put('test-held-one.mjs', ORPHAN);
  const HELD = put('launcher-held.mjs', HEAD
    + "const rf = process.argv[3];\nfs.mkdirSync(path.dirname(rf), { recursive: true });\n"
    + "fs.appendFileSync(rf, `${new Date().toISOString()} the plan, before the build: heavy 7/8 at 0 min of its job: 0 of 1 read; running none; not started 1 — nothing read yet\\n`);\n"
    + "const kid = spawn(process.execPath, [path.join(path.dirname(process.argv[1]), 'test-held-one.mjs')], { stdio: 'ignore' });\n"
    + "fs.writeFileSync(path.join(out, 'kid'), String(kid.pid));\n"
    + "fs.appendFileSync(rf, `${new Date().toISOString()} test-held-one started: heavy 7/8 at 0 min of its job: 0 of 1 read; running test-held-one since 0 s; not started 0 — nothing read yet\\n`);\n"
    + "process.on('SIGTERM', () => {});   // the launcher's own handler: its loop is held, so it never runs\n"
    + READY + "Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, Number(process.argv[4]));   // THE LOOP HELD, for as long as the leg says\n");
  const GREEN_ON_CUT = put('launcher-green-on-cut.mjs', HEAD + "process.on('SIGTERM', () => process.exit(0));\n" + READY + ORPHAN);
  const PLAIN = put('launcher-plain.mjs', HEAD + READY + ORPHAN);
  const EXIT = put('exit-with.mjs', HEAD + "fs.writeFileSync(path.join(out, 'ran'), '1');\nprocess.exit(Number(process.argv[3]));\n");
  const SIBLING = put('sibling.mjs', ORPHAN);
  /** a process gone or a zombie (dead, not yet reaped by whoever took it in) — its own /proc line read, the leg's own descendant */
  const deadOf = (pid) => { if (!alive(pid)) return true; try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'latin1'); return st.slice(st.lastIndexOf(')') + 2, st.lastIndexOf(')') + 3) === 'Z'; } catch { return true; } };

  /** the wrapper (`file`, the tree's by default) over a command, its env handed: → { status, out, startedAt, endedAt } */
  const wrap = (args, env, { file = WRAPPER, boundMs = 90000, onStart = null } = {}) => new Promise((res) => {
    const startedAt = Date.now();
    const ch = spawn(process.execPath, [file, ...args], { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, VS_CI_JOB_T0: '', GITHUB_SHA: SHA, ...env } });
    let out = '', boundHit = false;
    ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; });
    const bound = setTimeout(() => { boundHit = true; try { ch.kill('SIGKILL'); } catch { } }, boundMs);
    if (onStart) onStart(ch);
    ch.on('close', (code, signal) => { clearTimeout(bound); res({ status: code, signal, out: out + (boundHit ? '\n(the leg ended this wrapper at its own bound)' : ''), startedAt, endedAt: Date.now(), boundHit }); });
  });
  const readOr = (f, d = '') => { try { return fs.readFileSync(f, 'utf-8'); } catch { return d; } };
  const cutLineOf = (out) => (/^::error title=ci-step-bound::(.*)$/m.exec(out) || [])[1] || '';
  const cutAtOf = (f) => { const m = /^(\S+) CUT BY/m.exec(readOr(f)); return m ? Date.parse(m[1]) : NaN; };

  console.log('\n§1 the cut: a held launcher is cut at its instant, named, SIGKILLed; its red copy (no wrapper) runs on; a sibling lives on');
  const cutLeg = async (leadMs) => {
    const o = path.join(S, `held-${leadMs}`), red = path.join(S, `held-red-${leadMs}`), dir = path.join(S, `mk-held-${leadMs}`);
    const reading = C.shardReadingPathOf(SHA, dir), redReading = path.join(red, 'reading.log');
    const { t0, b } = startFor('heavy-shards', leadMs);
    const hold = String(leadMs + 45000);   // the wrapped held loop outlasts its cut and its SIGKILL — never the leg
    const redHold = String(leadMs + 120000);   // the red copy holds FAR longer: past the wrapped step's last resort, read there
    const sib = spawn(process.execPath, [SIBLING], { stdio: 'ignore' }); kids.push(sib);
    const redCopy = spawn(process.execPath, [HELD, red, redReading, redHold], { stdio: 'ignore', detached: true, env: { ...process.env, VS_CI_JOB_T0: String(t0) } }); groups.push(redCopy);
    const run = wrap(['--job', 'heavy-shards', '--', process.execPath, HELD, o, reading, hold], { VS_CI_JOB_T0: String(t0), VS_CI_STEP_BOUND_DIR: dir });
    // the red copy is read past the wrapped step's LAST RESORT (its end at the latest): nothing of the tier's ended it
    await sleep(Math.max(0, b.endAtMs - Date.now()) + 2000);
    const redAlive = alive(redCopy.pid);
    const r = await run;
    return { r, o, dir, reading, t0, b, sib, redAlive, redReady: fs.existsSync(path.join(red, 'ready')) };
  };
  // §2's two quick cuts run beside this one (each its own folder and instants); their checks are read after it
  const quickCut = async (job, launcher, tag, leadMs) => {
    const o = path.join(S, `${tag}-${leadMs}`), dir = path.join(S, `mk-${tag}-${leadMs}`), { t0, b } = startFor(job, leadMs);
    const r = await wrap(['--job', job, '--', process.execPath, launcher, o], { VS_CI_JOB_T0: String(t0), VS_CI_STEP_BOUND_DIR: dir });
    return { r, o, dir, t0, b, file: job === 'heavy-shards' ? C.shardReadingPathOf(SHA, dir) : path.join(dir, 'fail-logs', W.stepCutName(SHA)) };
  };
  const twice = async (job, launcher, tag) => { let x = await quickCut(job, launcher, tag, 8000); if (!(Number(readOr(path.join(x.o, 'ready'), 'NaN')) < cutAtOf(x.file))) x = await quickCut(job, launcher, tag, 30000); return x; };
  const EF = Promise.all([twice('heavy-shards', GREEN_ON_CUT, 'green'), twice('fast', PLAIN, 'fast')]);
  let A = await cutLeg(10000);
  const readyBefore = (x) => Number(readOr(path.join(x.o, 'ready'), 'NaN')) < cutAtOf(x.reading);
  if (!readyBefore(A)) { console.log(`  (the held launcher was not ready before its cut on this machine — the leg once more, its cut 30 s out)`); A = await cutLeg(30000); }
  const line = cutLineOf(A.r.out), kidPid = Number(readOr(path.join(A.o, 'kid'), '0'));
  const outsideMin = Math.floor((A.b.outsideAtMs - A.b.t0Ms) / 60000);
  okd(readyBefore(A) && A.r.status === W.CUT_CODE && new RegExp(`^CUT BY THE TIER'S OWN BOUND — heavy-shards at ${outsideMin}\\.\\d\\d min of its job \\(its bound ${BOUND['heavy-shards']} min\\): alive under the launcher test-held-one\\.mjs; the reading file's last line «\\S+ test-held-one started: `).test(line),
    `THE CUT: the held launcher (its SIGTERM handler set, its loop held) is cut at ${outsideMin} min of its job and named BEFORE the signal — the suite alive by its test file alone, the reading file's last line its «started» line — in an annotation; the step ends ${W.CUT_CODE}`, { status: A.r.status, line, out: A.r.out.slice(-1200) });
  okd(!line.includes(S) && !line.includes(process.execPath), 'the cut line names no command line (no path of the scratch folder, no program path)', line);
  const lines = readOr(A.reading).split('\n').filter(Boolean);
  okd(lines.length === 3 && /test-held-one started/.test(lines[1]) && lines[2].includes(line), 'the reading file (the job uploads it) holds the cut line after the launcher\'s own last line', lines);
  // ENDED BY THE SIGKILL, AS FACTS (r14906): the step's last-resort line is absent (it ended with its command, not at its latest end)
  // and the held launcher itself is dead — a SIGKILL that never went out would leave the line and the launcher both
  const launcherPid = Number(readOr(path.join(A.o, 'pid'), '0'));
  okd(!/the group outlived its SIGKILL/.test(A.r.out) && launcherPid > 0 && deadOf(launcherPid) && !A.r.boundHit,
    `the launcher deaf to SIGTERM (its loop held) is ended by the cut's SIGKILL — the step's last-resort line absent, the held launcher dead, never the leg's own bound`,
    { lastResort: /the group outlived its SIGKILL/.test(A.r.out), launcherDead: launcherPid > 0 && deadOf(launcherPid), out: A.r.out.slice(-600) });
  const kidGone = await (async () => { const until = Date.now() + 3000; while (kidPid > 0 && !deadOf(kidPid) && Date.now() < until) await sleep(50); return kidPid > 0 && deadOf(kidPid); })();   // dead: gone, or a zombie not yet reaped
  okd(kidGone && readOr(path.join(A.o, 'mark')) === String(A.t0), 'its suite child (in the group the wrapper made) is gone; the heavy launcher was handed the job\'s start (its own stop reads it)', { kidPid, mark: readOr(path.join(A.o, 'mark')) });
  okd(A.redReady && A.redAlive, 'RED COPY: the same held launcher on today\'s line (no wrapper) is ended by nothing of the tier\'s — alive 2 s past the wrapped step\'s LAST RESORT (its end at the latest); the leg\'s own close ends its group', { redReady: A.redReady, redAlive: A.redAlive });
  okd(alive(A.sib.pid), 'a sibling the leg started outside the wrapper\'s group lives on through the cut (the wrapper signals the group its child leads, never another)');

  console.log('\n§2 the cut names an EMPTY reading file; a launcher green on the cut is no green; the fast job\'s cut keeps its own file');
  const [E, F] = await EF;
  const eLine = cutLineOf(E.r.out), fLine = cutLineOf(F.r.out);
  okd(E.r.status === W.CUT_CODE && /: alive under the launcher nothing; the reading file is EMPTY — the launcher wrote no reading line/.test(eLine) && readOr(E.file).split('\n').filter(Boolean).length === 1,
    `a launcher that exits 0 on the cut's SIGTERM, its reading file empty: the step ends ${W.CUT_CODE} (never a green), the file named EMPTY by the cut line, which is its one line now`, { status: E.r.status, eLine, file: readOr(E.file) });
  okd(F.r.status === W.CUT_CODE && new RegExp(`^CUT BY THE TIER'S OWN BOUND — fast at ${Math.floor((F.b.outsideAtMs - F.b.t0Ms) / 60000)}\\.\\d\\d min of its job \\(its bound ${BOUND.fast} min\\): alive under the launcher nothing; this job keeps no reading file$`).test(fLine)
    && readOr(F.file).includes(fLine) && readOr(path.join(F.o, 'mark')) === 'absent',
    `the fast job (no stop of its own): cut where its stop would stand (${Math.floor((F.b.outsideAtMs - F.b.t0Ms) / 60000)} min), its line in ${SHA.slice(0, 8)}.step-cut.log (the failure upload takes it), its child never handed the job's start`, { status: F.r.status, fLine, mark: readOr(path.join(F.o, 'mark')) });

  console.log('\n§3 the status: every end of the command\'s own is the step\'s; a signal to the step reaches the group; RED: a wrapper that swallows it');
  const far = () => ({ VS_CI_JOB_T0: String(Math.floor(Date.now() / 1000)), VS_CI_STEP_BOUND_DIR: path.join(S, 'mk-far') });
  /** THE STATUS LEG — one predicate, read over the tree's wrapper and over its red copy */
  const endsBy = (file, tag) => Promise.all(['0', '1', '3'].map((how) => wrap(['--job', 'fast', '--', process.execPath, EXIT, path.join(S, `end-${tag}-${how}`), how], far(), { file, boundMs: 30000 })));
  const statusOk = (xs) => JSON.stringify(xs.map((x) => x.status)) === JSON.stringify([0, 1, 3]) && xs.every((x) => !cutLineOf(x.out) && !x.boundHit);
  const ends = await endsBy(WRAPPER, 'tree');
  okd(statusOk(ends),
    'the step\'s status is the command\'s own: 0 → 0, 1 → 1, 3 → 3 — no cut line, ended with its command', ends.map((x) => `${x.status}: ${x.out.slice(-200)}`));
  // a signal sent to the STEP (the runner's cancel) is handed to the group: the command ends ON it (it sets no handler), the step says
  // 128 + its number — through the wrapper's own handle, once the command's READY line is in
  const SIGS = [['SIGTERM', 143], ['SIGINT', 130], ['SIGHUP', 129]];
  const fwd = await Promise.all(SIGS.map(([sig]) => { const fo = path.join(S, `fwd-${sig}`); return wrap(['--job', 'fast', '--', process.execPath, PLAIN, fo], far(), { boundMs: 30000, onStart: (ch) => {
    const t = setInterval(() => { if (fs.existsSync(path.join(fo, 'ready'))) { clearInterval(t); try { ch.kill(sig); } catch { } } }, 50);
    ch.on('close', () => clearInterval(t));
  } }); }));
  okd(fwd.every((x, k) => x.status === SIGS[k][1] && !x.boundHit && new RegExp(`the command ended on ${SIGS[k][0]} — ${SIGS[k][1]}`).test(x.out)),
    `a signal sent to the step is handed to the group and the command's end on it is the step's: ${SIGS.map(([s, n]) => `${s} → ${n}`).join(', ')} (128 + the signal)`, fwd.map((x) => `${x.status}: ${x.out.slice(-300)}`));
  // the RED COPIES: the wrapper's own text, one line changed, beside the tree's ci.mjs (a link) and its workflow (a copy)
  const M = mktmp('stepbound-mut');
  fs.mkdirSync(path.join(M, 'scripts')); fs.mkdirSync(path.join(M, '.github', 'workflows'), { recursive: true });
  fs.symlinkSync(path.join(REPO, 'scripts', 'ci.mjs'), path.join(M, 'scripts', 'ci.mjs'));
  fs.writeFileSync(path.join(M, '.github', 'workflows', 'ci.yml'), yml);
  const SRC = fs.readFileSync(WRAPPER, 'utf-8');
  const mutant = (tag, from, to) => {
    if (SRC.split(from).length !== 2) throw new Error(`the red copy «${tag}»: its anchor is not ONE line of scripts/ci-step-bound.mjs — the mutation would not apply («${from.trim().slice(0, 80)}»)`);
    const f = path.join(M, 'scripts', `ci-step-bound-${tag}.mjs`); fs.writeFileSync(f, SRC.split(from).join(to)); return f;
  };
  const SWALLOW = mutant('swallow', '    const status = cut ? CUT_CODE : signal ? 128 + (os.constants.signals[signal] || 0) : code === null ? 1 : code;', '    const status = 0;');
  const RUNS_ON = mutant('runs-on', '  if (mark.refusal) refuse(mark.refusal);', "  if (mark.refusal) { spawn(a.cmd[0], a.cmd.slice(1), { stdio: 'inherit' }).on('exit', (c) => process.exit(c ?? 1)); return; }");
  const sw = await endsBy(SWALLOW, 'swallow');
  okd(!statusOk(sw) && JSON.stringify(sw.map((x) => x.status)) === '[0,0,0]' && sw.every((x) => /^\[ci-step-bound\] fast: its bound /m.test(x.out)) && fs.existsSync(path.join(S, 'end-swallow-3', 'ran')),
    'RED COPY: a wrapper that swallows the status (it ran, each command ran) ends 1 and 3 as 0 — the status leg\'s own predicate reads it red', sw.map((x) => `${x.status}: ${x.out.slice(-200)}`));

  console.log('\n§4 the refusals: no bound can be set ⇒ exit 2 by name, nothing run; RED: a wrapper that runs on with no mark');
  const now = () => Math.floor(Date.now() / 1000);
  const cases = [
    ['no start mark', ['--job', 'heavy-shards'], { VS_CI_JOB_T0: '' }, /REFUSED — the job's start mark VS_CI_JOB_T0 is missing: nothing ran/],
    ['a start mark that is not a number', ['--job', 'heavy-shards'], { VS_CI_JOB_T0: '17x' }, /REFUSED — the job's start mark VS_CI_JOB_T0 is not a number \(«17x»\)/],
    ['a start mark in the future', ['--job', 'fast'], { VS_CI_JOB_T0: String(now() + 3600) }, /REFUSED — the job's start mark VS_CI_JOB_T0 \(\d+\) is \d+ s in the future/],
    ['a start mark older than the job\'s bound', ['--job', 'heavy-shards'], { VS_CI_JOB_T0: String(now() - (BOUND['heavy-shards'] + 1) * 60) }, /REFUSED — the job's start mark VS_CI_JOB_T0 \(\d+\) is older than the job's bound of \d+ min/],
    ['a job it does not stand in', ['--job', 'heavy'], { VS_CI_JOB_T0: String(now()) }, /REFUSED — --job names no job this wrapper stands in \(heavy-shards, fast\) — got «heavy»/],
    ['a start already past the job\'s own cut', ['--job', 'heavy-shards'], { VS_CI_JOB_T0: String(startFor('heavy-shards', -10000).t0) }, new RegExp(`REFUSED — the job's start mark VS_CI_JOB_T0 \\(\\d+\\) is past this job's own cut \\(${(() => { const o = C.outsideBoundOf({ t0: 1, boundMin: BOUND['heavy-shards'] }); return ((o.outsideAtMs - o.t0Ms) / 60000).toFixed(2).replace('.', '\\.'); })()} min of its ${BOUND['heavy-shards']}\\)`)],
  ];
  /** THE REFUSAL LEG — one predicate a case, read over the tree's wrapper and over its red copy */
  const casesBy = (file, tag) => Promise.all(cases.map(([t, head, env], k) => { const o = path.join(S, `refused-${tag}-${k}`); return wrap([...head, '--', process.execPath, EXIT, o, '0'], env, { file, boundMs: 30000 }).then((r) => ({ tag: t, r, ran: fs.existsSync(path.join(o, 'ran')) })); }));
  const refusedOk = (x, k) => x.r.status === W.REFUSED_CODE && !x.ran && cases[k][3].test(x.r.out) && /^::error title=ci-step-bound::REFUSED — /m.test(x.r.out);
  const refused = await casesBy(WRAPPER, 'tree');
  const noCmd = await wrap(['--job', 'fast'], { VS_CI_JOB_T0: String(now()) }, { boundMs: 30000 });
  const missed = refused.filter((x, k) => !refusedOk(x, k));
  okd(!missed.length && noCmd.status === W.REFUSED_CODE && /REFUSED — no command after --/.test(noCmd.out),
    `each refused by name, exit ${W.REFUSED_CODE}, an annotation, the command never run: ${cases.map(([t]) => t).join(' · ')} · no command`, missed.map((x) => `${x.tag}: ${x.r.status} ran=${x.ran} ${x.r.out.slice(-300)}`));
  const ro = await casesBy(RUNS_ON, 'runs-on');
  const roRed = ro.filter((x, k) => !refusedOk(x, k)), MARK_CASES = cases.slice(0, 4).map(([t]) => t);
  okd(JSON.stringify(roRed.map((x) => x.tag)) === JSON.stringify(MARK_CASES) && roRed.every((x) => x.ran && x.r.status === 0),
    `RED COPY: a wrapper that runs on with no start mark runs the command, unbounded, in each of its mark cases (${MARK_CASES.join(' · ')}) — the refusal leg's own predicate reads each red`, ro.map((x) => `${x.tag}: ${x.r.status} ran=${x.ran}`));
  okd(W.startMarkOf('1800000000', 1800000000 * 1000 + 5000, 60).t0 === 1800000000 && !!W.startMarkOf(' 0', 0, 60).refusal && !!W.startMarkOf('1e9', 1e12, 60).refusal
    && W.childWord('/usr/bin/node\0--require\0/w/hang.cjs\0/w/scripts/test-held-one.mjs\0') === 'test-held-one.mjs' && W.childWord('/usr/bin/git\0-C\0/w\0status\0') === 'the program git'
    && W.childWord('/usr/bin/node\0/usr/lib/node_modules/npm/bin/npm-cli.js\0run\0build\0') === 'the program node (npm-cli.js)'
    && /; no forty-hex GITHUB_SHA, so the reading file cannot be named$/.test(W.cutLineOf({ job: 'heavy-shards', atMin: 58, boundMin: 60, unnamed: true })),
    'PURE: the start mark read as whole epoch seconds (0, 1e9 refused); a child\'s word is its test file, else its program\'s name (a node program with its script\'s file name — the build) — never an argument or a path');

  console.log('\n§5 the environment: handed a home outside every temp root, the wrapper hands its command the step\'s own names, whole; RED: a kit without its row');
  // the hosted runner's shape: a real home, the pin step's folder on PATH, the runner's and the workflow's names. The home is a
  // name outside the temp roots that is never made (nothing here opens it); the values stand for the runner's
  const TOOLS = path.join(S, 'tool-node', 'bin'), OUT_HOME = `/nonexistent-vs-stepbound-${process.pid}`;
  const HANDED = { HOME: OUT_HOME, PATH: [TOOLS, path.dirname(process.execPath), '/usr/bin', '/bin'].join(':'), VS_CLAUDE_BIN: path.join(TOOLS, 'claude'),
    GITHUB_STEP_SUMMARY: path.join(OUT_HOME, 'work', 'step-summary.md'), GITHUB_REF: 'refs/heads/a-ref', RUNNER_TEMP: path.join(OUT_HOME, 'work', 'temp') };
  const NAMES = Object.keys(HANDED);
  const SAYS = put('says-env.mjs', `import fs from 'node:fs';\nfs.writeFileSync(process.argv[2], JSON.stringify(Object.fromEntries(${JSON.stringify(NAMES)}.map((n) => [n, process.env[n] ?? null]))));\n`);
  /** THE ENVIRONMENT LEG — one reading, over the tree's wrapper and over its red copy: → { r, got, changed (the names not as handed) } */
  const envBy = async (file, tag) => {
    const f = path.join(S, `env-${tag}.json`), r = await wrap(['--job', 'fast', '--', process.execPath, SAYS, f], { ...far(), ...HANDED }, { file, boundMs: 30000 });
    const got = JSON.parse(readOr(f, 'null')); return { r, got, changed: got ? NAMES.filter((n) => got[n] !== HANDED[n]) : null };
  };
  const whole = await envBy(WRAPPER, 'tree');
  okd(whole.r.status === 0 && !!whole.changed && whole.changed.length === 0 && !/handed a home outside every temp root/.test(whole.r.out) && !fs.existsSync(OUT_HOME),
    `handed a home outside every temp root, the wrapper hands its command ${NAMES.join(', ')} as they were handed to it — the pin step's folder first on PATH — and is given no home of its own`, { status: whole.r.status, changed: whole.changed, out: whole.r.out.slice(-600) });
  // the RED COPY: a scripts/ folder with the wrapper, ci.mjs and a scratch.mjs WITHOUT the row as files of its own, and links to what those
  // three import by name, read off their own lines (a link runs as the tree's own file: what IT imports stands beside it there)
  const RT = mktmp('stepbound-row'), RS = path.join(RT, 'scripts'), OWN = ['ci-step-bound.mjs', 'ci.mjs', 'scratch.mjs'];
  fs.mkdirSync(RS); fs.mkdirSync(path.join(RT, '.github', 'workflows'), { recursive: true });
  fs.writeFileSync(path.join(RT, '.github', 'workflows', 'ci.yml'), yml);
  fs.symlinkSync(path.join(REPO, 'src'), path.join(RT, 'src')); fs.symlinkSync(path.join(REPO, 'package.json'), path.join(RT, 'package.json'));
  const beside = new Set(OWN.flatMap((e) => [...fs.readFileSync(path.join(REPO, 'scripts', e), 'utf-8').matchAll(/\bfrom '\.\/([\w-]+\.mjs)'/g)].map((m) => m[1])).filter((e) => !OWN.includes(e)));
  for (const e of beside) fs.symlinkSync(path.join(REPO, 'scripts', e), path.join(RS, e));
  for (const e of OWN.slice(0, 2)) fs.copyFileSync(path.join(REPO, 'scripts', e), path.join(RS, e));
  const kit = fs.readFileSync(path.join(REPO, 'scripts', 'scratch.mjs'), 'utf-8').split('\n'), rowAt = kit.map((l, k) => (/^ {2}Object\.freeze\(\{ file: 'ci-step-bound\.mjs', why: /.test(l) ? k : -1)).filter((k) => k >= 0);
  if (rowAt.length !== 1) throw new Error(`the red copy «no row»: the wrapper's NOT_REHOMED row is not ONE line of scripts/scratch.mjs (${rowAt.length}) — the mutation would not apply`);
  fs.writeFileSync(path.join(RS, 'scratch.mjs'), kit.filter((l, k) => k !== rowAt[0]).join('\n'));
  const built = await envBy(path.join(RS, 'ci-step-bound.mjs'), 'no-row');
  okd(built.r.status === 0 && JSON.stringify(built.changed) === JSON.stringify(NAMES) && !String(built.got.PATH).split(':').includes(TOOLS) && built.got.VS_CLAUDE_BIN === null && /^\[scratch\] ci-step-bound\.mjs: handed a home outside every temp root — it runs on its own /m.test(built.r.out),
    'RED COPY: beside a kit without the row the same wrapper runs on a home of its own and hands a BUILT environment — every one of those names changed or gone, the pin step\'s folder off PATH (hosted run 50957914090\'s own line)', { status: built.r.status, changed: built.changed, got: built.got, out: built.r.out.slice(-600) });
} finally {
  for (const k of kids) endChild(k, 'SIGKILL');
  for (const g of groups) endChild(g, 'SIGKILL', { group: true });   // the group its detached spawn made, through the handle (the kill law)
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
}

report();
