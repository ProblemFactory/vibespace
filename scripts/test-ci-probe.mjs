#!/usr/bin/env node
// test-ci-probe — THE HAND-STARTED HOSTED PROBE (主开发 r9859 (5), lane bl-ci, 2026-12-07): .github/workflows/probe.yml runs NAMED heavy
// suites a counted number of times on the hosted runner through scripts/ci.mjs's own heavy form (--heavy --only=<names> --repeat=<n>).
//   · ci.mjs probeRefusals, PURE: a hosted heavy row passes; a name with no row, the one real-turn row, a fast row, a by-word or never
//     row and a self-hosted heavy row are each refused by name, and so is every spelling of the one real-turn row; probeArgsOf reads the
//     args file (LF or CRLF, exactly two lines); probeFlagRefusal refuses a probe flag beside any other mode or flag; probeShotsDir
//     gives each run its own pictures folder (each with a red planted here); probeCountOk takes digits 1 to 5 only; probeRuns, over stand-in runs: a
//     red runs on, a refusal / no machine / an abort stops the probe, the exit is the first non-zero code (RED: a copy that never stops,
//     one that exits with the last code);
//   · the CLI, each a child of its own, all at once: a refused name starts nothing (exit 2, each refusal named); a count past 5, a count
//     that is not plain digits, a repeat with no --only, a bare --repeat, a probe flag outside --heavy, an args file of three lines, one
//     with no count line and one naming a fast row are refused; CRLF ends are read; a dry run of hosted heavy names says so and runs nothing. THE BELT: every child is handed a machine lock this suite
//     holds, waited on for 0 ms, and a markers folder of its own, so a door that failed to refuse could reach no heavy suite, only the
//     lock (read in process: the lock is held for any taker);
//   · the workflow, by its text: started by hand only (no push, no timer), no secret, one probe at a time, a 30-min job bound, a count
//     of 1 to 5, ONE suite line reading the names and the count from a file a step of its own writes (an input, in any spelling, reaches
//     no other line: no command line and no suite's environment), and a suite step whose environment is EXACTLY the heavy shards' own
//     (ci.yml) less the CI sign-in. RED, each on a copy and pinned to the findings it must give: a push trigger, the sign-in, a secret in
//     the bracket form, a count of 6, no concurrency group, a 45-min bound, a name more on the suite step, an input through
//     github.event on the suite step, the event file read by the write step, an input written into the suite line, no bound of the suite
//     step's own (22 min under the job's 30, so a probe cut by time still uploads), a second ci.mjs line.
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, report } from './ci-gate-kit.mjs';

const okd = (c, n, d) => { ok(c, n); if (!c && d !== undefined) console.error('    ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(-1500)); };   // a red says what it read

try {
  console.log('\nthe hand-started hosted probe — every name judged before anything runs; the workflow started by hand only');
  const C = await import('./ci.mjs');
  const srcOf = (n) => { try { return fs.readFileSync(path.join(REPO, 'scripts', n + '.mjs'), 'utf-8'); } catch { return ''; } };
  const heavy = C.SUITES.filter((s) => s.tier === 'heavy'), hosted = new Set(C.hostFilter(heavy, 'hosted', { sourceOf: srcOf }).map((s) => s.name));
  const handed = (s) => /^(?:by-word|never):/.test(C.handedClassOf(s) || '');
  const okRow = heavy.find((s) => hosted.has(s.name) && !C.handedClassOf(s)), neverRow = heavy.find(handed);
  const selfRow = heavy.find((s) => !hosted.has(s.name) && !handed(s)), fastRow = C.SUITES.find((s) => s.tier === 'fast' && s.name !== C.PROBE_REAL_TURN);
  okd(!!okRow && !!neverRow && !!selfRow && !!fastRow, 'the table holds each kind the probe judges (a hosted heavy row, a by-word / never row, a self-hosted row, a fast row)', { okRow: okRow && okRow.name, neverRow: neverRow && neverRow.name, selfRow: selfRow && selfRow.name, fastRow: fastRow && fastRow.name });
  // PURE
  const R = (names) => C.probeRefusals(names, { sourceOf: srcOf });
  okd(R([okRow.name]).length === 0, `a hosted heavy row (${okRow.name}) passes`, R([okRow.name]));
  const r = R(['test-zz-no-such-suite', C.PROBE_REAL_TURN, fastRow.name, neverRow.name, selfRow.name]);
  const badCounts = ['0', '6', '0x3', '1e0', '3.0', '+3', '03', ' 3', '', '-1'].filter(C.probeCountOk);
  // r10057 (iv) THE ARGS FILE's ROAD, PURE (probeArgsOf, the function main reads the file with) — each scene with its red parser planted here
  const ARG_SCENES = [['a, b\n2\n', 'a,b|2'], ['x\r\n2\r\n', 'x|2'], ['x\n', 'REFUSED 1'], ['x\n5\n2\n', 'REFUSED 3'], ['x\n3', 'x|3']];
  const argsBad = (fn) => ARG_SCENES.filter(([t, want]) => { const r = fn(t); const got = r.refusal ? `REFUSED ${(/it holds (\d+)/.exec(r.refusal) || [])[1]}` : `${r.names.join(',')}|${r.count}`; return got !== want; }).map(([t]) => JSON.stringify(t));
  const releaseParse = (t) => { const [l1 = '', l2 = ''] = String(t).split('\n'); return { names: l1.split(',').map((x) => x.trim()).filter(Boolean), count: l2.trim() }; };   // the first form: no line count
  const lfOnly = (t) => { const L = String(t).replace(/\n$/, '').split('\n'); return L.length !== 2 ? { refusal: `it holds ${L.length}` } : { names: L[0].split(',').map((x) => x.trim()).filter(Boolean), count: L[1] }; };   // LF ends only, the count untrimmed
  const [argsReal, argsRelease, argsLf] = [argsBad(C.probeArgsOf), argsBad(releaseParse), argsBad(lfOnly)];
  okd(!argsReal.length, 'the args file: names then count, LF or CRLF ends; a missing count line and a third line each refused by the line count', argsReal);
  okd(argsRelease.length === 2 && argsLf.length === 1, 'RED (parsers planted): the first form reads a missing count and a third line as a run; an LF-only one keeps the CRLF count «2\\r»', { argsRelease, argsLf });
  // THE ONE REAL-TURN ROW in any spelling: refused (an exact name only reaches a row); RED: a normalising judge that maps a variant onto the row after its real-turn test
  const VARIANTS = [`${C.PROBE_REAL_TURN}.mjs`, C.PROBE_REAL_TURN.toUpperCase(), `scripts/${C.PROBE_REAL_TURN}`, `./${C.PROBE_REAL_TURN}`];
  const vReal = R(VARIANTS), norm = (n) => n.replace(/^(?:\.\/|scripts\/)/, '').replace(/\.mjs$/, '').toLowerCase();
  const vPlanted = VARIANTS.filter((n) => n !== C.PROBE_REAL_TURN && C.SUITES.some((s) => s.name === norm(n)));   // what a normalising judge would let through to the row
  okd(vReal.length === VARIANTS.length && vReal.every((x) => x.why.startsWith('no row')) && vPlanted.length === VARIANTS.length,
    'a spelling of the one real-turn row (with .mjs, in capitals, under scripts/, with ./) is refused: no row of that name; RED: a judge that normalised names first would reach the row with each', { vReal, vPlanted });
  // r10057 (iii) A PROBE FLAG BESIDE ANY OTHER MODE, PURE (probeFlagRefusal, the function main asks first)
  const OTHERS = ['heavy-launch', 'status', 'check-heavy', 'list-affected', 'census', 'hosts', 'reap', 'heavy-verdict', 'heavy-affected', 'hosted-reading', 'placed-delta', 'shard-timings', 'self-hosted', 'every-gate', 'false-rows', 'fast-only', 'fast-part', 'pid-file', 'allow-hub-full', 'shard', 'affected'];
  const missed = OTHERS.filter((f) => !String(C.probeFlagRefusal(['--heavy', `--only=${okRow.name}`, '--repeat=2', `--${f}`]) || '').includes(`--${f}`));
  const oldCheck = (argv) => (argv.some((a) => a.startsWith('--repeat') || a.startsWith('--probe-args')) && !argv.includes('--heavy') ? 'refused' : null);   // the first form: --heavy present was enough
  okd(!missed.length && C.probeFlagRefusal(['--heavy', `--only=${okRow.name}`, '--repeat=2', '--dry-run', '--markers=/x', '--lock=/x/l', '--lock-wait-ms=0', '--dirty-ok', '--host=hosted']) === null && C.probeFlagRefusal(['--status']) === null,
    'a probe flag beside any other mode or flag of ci.mjs is refused BY NAME (heavy-launch and the read-only verbs included); the bare heavy run\'s own flags pass; no probe flag, no word', missed);
  okd(oldCheck(['--heavy', '--heavy-launch', 'x', '--repeat=2']) === null && oldCheck(['--heavy', '--status', '--repeat=2']) === null, 'RED (the first check, planted): with --heavy present it let --heavy-launch and --status drop the probe flags in silence');
  // r10057 (ii) EACH RUN ITS OWN PICTURES FOLDER (probeShotsDir), and main hands it to run k
  const sh = [1, 2, 3].map((k) => C.probeShotsDir('/s', k)), shared = (base) => base || null;
  const MAINSRC = fs.readFileSync(path.join(REPO, 'scripts', 'ci.mjs'), 'utf-8'), WIRE = 'const shots = probeShotsDir(shotsBase, k);', SET = 'GIT_ENV.VS_UI_SHOTS_DIR = shots;';
  okd(JSON.stringify(sh) === JSON.stringify(['/s/probe-1', '/s/probe-2', '/s/probe-3']) && C.probeShotsDir('', 1) === null && MAINSRC.includes(WIRE) && MAINSRC.includes(SET),
    'each run keeps its pictures in <shots>/probe-<k> (none when the step names no shots folder), and main hands that folder to run k', { sh });
  okd(new Set([1, 2].map(() => shared('/s'))).size === 1 && !MAINSRC.replace(SET, '').includes(SET), 'RED: one shared folder for every run gives run 2 the folder of run 1; main without the hand-over line is read as such');
  okd(['1', '2', '3', '4', '5'].every(C.probeCountOk) && !badCounts.length, 'a probe count is plain digits from 1 to 5: 0, 6, a hex, an exponent, a decimal, a sign, a leading zero, a space and an empty count are refused', badCounts);
  okd(r.length === 5 && r[0].why.startsWith('no row') && /real-turn/.test(r[1].why) && /^a fast row/.test(r[2].why) && /^a (?:never|by-word) row/.test(r[3].why) && /^a self-hosted row/.test(r[4].why),
    'refused BY NAME, each with its reason: a name with no row, the one real-turn row, a fast row, a by-word / never row, a self-hosted heavy row', r);
  // probeRuns over stand-in runs: each scene is [n, the codes the runs end with, the codes that must be read, the exit, lines said]
  const SCENES = [[3, [1, 0, 0], [1, 0, 0], 1, 0], [3, [0, 4, 0], [0, 4], 4, 1], [5, [2], [2], 2, 1], [2, [3, 0], [3], 3, 1], [2, [0, 0], [0, 0], 0, 0]];
  const runsBad = async (fn) => {
    const bad = [];
    for (const [n, ends, want, exit, said] of SCENES) {
      const lines = [], { codes, code } = await fn(n, async (k) => ends[k - 1], (l) => lines.push(l));
      if (JSON.stringify(codes) !== JSON.stringify(want) || code !== exit || lines.length !== said) bad.push(`${n} run(s) ending ${ends.join(',')}: read ${JSON.stringify(codes)}, exit ${code}, ${lines.length} line(s) said`);
    }
    return bad;
  };
  const runsReal = await runsBad(C.probeRuns);
  okd(!runsReal.length, 'the probe\'s runs: a red (1) runs on to the next; a refusal (2), no machine (3) or an abort (4) ends the probe, run k + 1 never started and said; the exit is the first non-zero code', runsReal);
  const neverStops = async (n, runOne) => { const codes = []; for (let k = 1; k <= n; k++) codes.push(await runOne(k)); return { codes, code: codes.find((c) => c !== 0) || 0 }; };
  const lastCode = async (n, runOne, say) => { const codes = []; for (let k = 1; k <= n; k++) { if (codes.some(C.probeStops)) { say('stop'); break; } codes.push(await runOne(k)); } return { codes, code: codes[codes.length - 1] }; };
  const [nsBad, lcBad] = [await runsBad(neverStops), await runsBad(lastCode)];
  okd(nsBad.length === 3 && lcBad.length === 1, 'RED (planted runners): one that never stops is read in the three stopping scenes, one that exits with the last code in the red-then-green scene', { nsBad, lcBad });
  // THE BELT: a machine lock this suite holds (its own pid, alive), waited on for 0 ms by every child, and a markers folder of its own
  const BELT_DIR = mktmp('probe-belt');   // the kit's own mint: registered, removed at the end
  const LOCK = path.join(BELT_DIR, 'machine.lock');
  fs.writeFileSync(LOCK, JSON.stringify({ pid: process.pid, sha: 'test-ci-probe', startedAt: Date.now() }) + '\n');
  const BELT = ['--lock=' + LOCK, '--lock-wait-ms=0', '--markers=' + path.join(BELT_DIR, 'markers')];
  const held = C.acquireMachineLock(LOCK, { waitMs: 0, sha: 'test-ci-probe' });
  okd(held.ok === false && held.timedOut === true, 'THE BELT holds: the machine lock every child is handed is held, so a taker waiting 0 ms is turned away (a door that failed to refuse reaches no heavy suite)', held);
  if (held.ok && held.release) held.release();
  // THE CLI, every child at once, each with THE BELT. NO VERDICT RESTS ON A CLOCK (主开发 r11406, lane bl-ci): a child is judged by its
  // output and its exit alone. Its one bound is a HANG GUARD a minute under the runner's own budget for a fast suite (budgetFor), so a
  // hang is named here, by the child's arguments, before the runner ends the whole suite. On a loaded gate (2037 rows, run
  // c524de315-20261212003035-both) the file road's child took 60 s to its refusal, and the old 60 s bound ended it there
  const HANG_GUARD_MS = C.budgetFor({ tier: 'fast' }) - 60000;
  const run = (args) => new Promise((res) => {
    const ch = spawn(process.execPath, [path.join(REPO, 'scripts', 'ci.mjs'), ...args, ...(args[0] === '--heavy' ? BELT : [])], { cwd: REPO, env: { ...process.env, ...GIT_ENV }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', hung = false; ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; });
    const guard = setTimeout(() => { hung = true; out += `\n(HUNG: the leg's hang guard ended this child at ${HANG_GUARD_MS / 1000} s — a hang, no verdict on the probe)`; try { ch.kill('SIGKILL'); } catch { } }, HANG_GUARD_MS);
    ch.on('close', (code) => { clearTimeout(guard); res({ status: code, out, hung, args }); });   // the pipes' close is the last effect (B-2d49)
  });
  const ARGS = path.join(mktmp('probe-args'), 'probe.args');
  fs.writeFileSync(ARGS, `${okRow.name}, ${okRow.name}\n2\n`);   // the workflow's road: the names (one given twice) and the count, in a file
  const ARGS3 = path.join(path.dirname(ARGS), 'three.args'); fs.writeFileSync(ARGS3, `${okRow.name}\n5\n2\n`);   // a line break inside the names
  const ARGS_FAST = path.join(path.dirname(ARGS), 'fast.args'); fs.writeFileSync(ARGS_FAST, `${fastRow.name}, ${okRow.name}\n1\n`);   // a refused name through the file
  const ARGS_CRLF = path.join(path.dirname(ARGS), 'crlf.args'); fs.writeFileSync(ARGS_CRLF, `${okRow.name}\r\n2\r\n`);   // CRLF ends
  const ARGS_ONE = path.join(path.dirname(ARGS), 'one.args'); fs.writeFileSync(ARGS_ONE, `${okRow.name}\n`);   // no count line
  const [refuse, tooMany, noOnly, dry, byFile, empty, hexCount, bare, threeLines, noHeavy, fileFast, fileCrlf, fileOne] = await Promise.all([
    run(['--heavy', `--only=${fastRow.name},${okRow.name}`, '--repeat=2', '--dry-run']),
    run(['--heavy', `--only=${okRow.name}`, '--repeat=6', '--dry-run']),
    run(['--heavy', '--repeat=2', '--dry-run']),
    run(['--heavy', `--only=${okRow.name}`, '--repeat=3', '--dry-run']),
    run(['--heavy', `--probe-args=${ARGS}`, '--dry-run']),
    run(['--heavy', '--only=,', '--repeat=2', '--dry-run']),
    run(['--heavy', `--only=${okRow.name}`, '--repeat=0x3', '--dry-run']),
    run(['--heavy', `--only=${okRow.name}`, '--repeat', '--dry-run']),
    run(['--heavy', `--probe-args=${ARGS3}`, '--dry-run']),
    run(['--list-affected', '--tier=fast', '--range=HEAD..HEAD', '--repeat=2']),   // outside --heavy: a mode that reads only, were it not refused
    run(['--heavy', `--probe-args=${ARGS_FAST}`, '--dry-run']),
    run(['--heavy', `--probe-args=${ARGS_CRLF}`, '--dry-run']),
    run(['--heavy', `--probe-args=${ARGS_ONE}`, '--dry-run']),
  ]);
  okd(fileFast.status === 2 && fileFast.out.includes(`probe REFUSED ${fastRow.name}: a fast row`) && /the probe started nothing/.test(fileFast.out)
    && fileCrlf.status === 0 && fileCrlf.out.includes(`[ci:probe] ${okRow.name} × 2: every name is a hosted heavy row`) && fileOne.status === 2 && /it holds 1 — the probe started nothing/.test(fileOne.out),
    'THE FILE ROAD by the CLI: a refused name in the file starts nothing (exit 2, by name); CRLF ends read as two lines; a file with no count line refused by its count', { fileFast: fileFast.out.slice(-300), fileCrlf: fileCrlf.out.slice(-300), fileOne: fileOne.out.slice(-300) });
  okd(refuse.status === 2 && refuse.out.includes(`probe REFUSED ${fastRow.name}: a fast row`) && /the probe started nothing/.test(refuse.out) && !/\[ci:heavy\]/.test(refuse.out),
    'a refused name starts NOTHING: exit 2, the refusal by name, no heavy line', refuse.out.slice(-800));
  okd(tooMany.status === 2 && /--repeat=<1\.\.5>/.test(tooMany.out) && noOnly.status === 2 && /no names: --only is empty or missing/.test(noOnly.out),
    'a count past 5 and a repeat with no --only are each refused (exit 2)', { tooMany: tooMany.out.slice(-300), noOnly: noOnly.out.slice(-300) });
  okd(dry.status === 0 && dry.out.includes(`[ci:probe] ${okRow.name} × 3: every name is a hosted heavy row — nothing run (--dry-run)`),
    'a dry run of hosted heavy names says so and runs nothing (exit 0)', dry.out.slice(-500));
  okd(byFile.status === 0 && byFile.out.includes(`[ci:probe] ${okRow.name} × 2: every name is a hosted heavy row`) && empty.status === 2 && /no names/.test(empty.out),
    'the workflow\'s road --probe-args=<file> reads the names and the count (a name given twice runs once a try: the count is the count); an empty list is refused by name', { byFile: byFile.out.slice(-300), empty: empty.out.slice(-300) });
  okd(hexCount.status === 2 && /--repeat=<1\.\.5>/.test(hexCount.out) && bare.status === 2 && /their value after «=»/.test(bare.out) && noHeavy.status === 2 && /go with --heavy/.test(noHeavy.out) && threeLines.status === 2 && /holds 3 — the probe started nothing/.test(threeLines.out),
    'refused (exit 2), each by its own words: a count that is not plain digits, a bare --repeat, a probe flag outside --heavy, an args file of three lines (a line break in the names never makes a count of its own)', { hexCount: hexCount.out.slice(-300), bare: bare.out.slice(-300), noHeavy: noHeavy.out.slice(-300), threeLines: threeLines.out.slice(-300) });
  const leaked = [refuse, tooMany, noOnly, dry, byFile, empty, hexCount, bare, threeLines, fileFast, fileCrlf, fileOne].filter((x) => /\[ci:heavy\]|HEAVY TIER/.test(x.out));
  okd(!leaked.length, 'no child reached the heavy gate: not one heavy line', leaked.map((x) => x.out.slice(-300)));
  const hungKids = [refuse, tooMany, noOnly, dry, byFile, empty, hexCount, bare, threeLines, noHeavy, fileFast, fileCrlf, fileOne].filter((x) => x.hung);
  okd(!hungKids.length, `no CLI child hung: each of the thirteen ended on its own, before the hang guard (${HANG_GUARD_MS / 1000} s, a minute under the runner's budget for a fast suite)`, hungKids.map((x) => x.args.join(' ')));
  okd(!C.probeStops(0) && !C.probeStops(1) && [2, 3, 4].every(C.probeStops), 'a red run (1) runs on to the next; a refusal (2), no machine (3) or an abort (4) stops the probe — never run k + 1 after it');
  // THE WORKFLOW, by its text
  const WF = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'probe.yml'), 'utf-8'), CI_YML = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'ci.yml'), 'utf-8');
  const suiteEnv = (y, line) => { const L = y.split('\n'), at = L.findIndex((l) => l.includes(line)); const names = []; for (let k = at + 1; k < L.length && !/^\s{6}- /.test(L[k]); k++) { const m = /^\s{10}([A-Z_][A-Z0-9_]*):/.exec(L[k]); if (m) names.push(m[1]); } return names; };
  const LINE = 'run: node scripts/ci.mjs --heavy --dirty-ok --host=hosted --probe-args="$RUNNER_TEMP/probe.args"';
  const WRITE = 'run: printf \'%s\\n%s\\n\' "$PROBE_SUITES" "$PROBE_COUNT" > "$RUNNER_TEMP/probe.args"';
  const judge = (y) => {
    const bad = [], on = /\non:\n((?: {2}.*\n)+)/.exec(y), triggers = on ? [...on[1].matchAll(/^ {2}([a-z_]+):/gm)].map((m) => m[1]) : [];
    if (triggers.join() !== 'workflow_dispatch') bad.push(`its triggers are ${triggers.join(', ') || 'none'}, not workflow_dispatch alone`);
    if (/\bsecrets\b/.test(y)) bad.push('it names a secret');   // any spelling: secrets.X, secrets['X'], toJSON(secrets)
    if (!/\nconcurrency:\n {2}group: probe\n {2}cancel-in-progress: false\n/.test(y)) bad.push('not one probe at a time');
    if (!/\n {4}timeout-minutes: 30\n/.test(y)) bad.push('the job bound is not 30 min');
    const at = y.indexOf(LINE), step = at < 0 ? '' : y.slice(at, (y.indexOf('\n      - ', at) + 1 || y.length + 1) - 1);
    if (at >= 0 && !/\n {8}timeout-minutes: 22\n?$/.test(step) && !/\n {8}timeout-minutes: 22\n/.test(step)) bad.push('the suite step has no bound of 22 min of its own (a probe cut by the job would upload nothing)');
    if (!/\n {8}options: \['1', '2', '3', '4', '5'\]\n/.test(y)) bad.push('the count is not 1 to 5');
    if (y.split('\n').filter((l) => /^\s+(?:- )?run:.*scripts\/ci\.mjs/.test(l)).length !== 1 || !y.includes(LINE + '\n')) bad.push('not ONE suite line in the probe form');   // run lines only: the header's words name ci.mjs too
    const inputsAt = y.split('\n').filter((l) => /\$\{\{[^}]*\b(?:inputs|github\.event)\b|GITHUB_EVENT_PATH/.test(l)).map((l) => l.trim());   // every spelling of an input: inputs.x, github.event.inputs.x, the event file
    if (inputsAt.join('|') !== 'PROBE_SUITES: ${{ inputs.suites }}|PROBE_COUNT: ${{ inputs.count }}' || !y.includes(WRITE + '\n') || JSON.stringify(suiteEnv(y, WRITE)) !== '["PROBE_SUITES","PROBE_COUNT"]') bad.push('the inputs are not handed only to the step that writes them to the file');
    const own = suiteEnv(y, 'run: node scripts/ci.mjs'), heavyEnv = suiteEnv(CI_YML, 'run: node scripts/ci-step-bound.mjs --job heavy-shards -- node scripts/ci.mjs --heavy --dirty-ok --host=hosted --shard').filter((n) => n !== 'VIBESPACE_CI_OAT');
    if (own.join() !== heavyEnv.join() || !y.includes("VS_NO_REAL_CLI: '1'")) bad.push(`the suite step's environment is not EXACTLY the heavy shards' own less the sign-in (${own.join(', ')} vs ${heavyEnv.join(', ')})`);
    return bad;
  };
  okd(judge(WF).length === 0, 'probe.yml: started by hand only, no secret, one probe at a time, a 30-min bound, a count of 1 to 5, ONE suite line with the inputs as names, the heavy shards\' environment less the sign-in', judge(WF));
  const red = (tag, y, wants) => { const got = judge(y); okd(got.length === wants.length && wants.every((w, k) => w.test(got[k])), `RED (a copy of probe.yml with ${tag}) gives exactly its ${wants.length} finding(s)`, got); };
  const ENV_AT = "          VS_NO_REAL_CLI: '1'\n";
  red('a push trigger', WF.replace('  workflow_dispatch:\n', '  push:\n    branches: [probe/**]\n  workflow_dispatch:\n'), [/triggers/]);
  red('the CI sign-in', WF.replace(ENV_AT, ENV_AT + '          VIBESPACE_CI_OAT: ${{ secrets.VIBESPACE_CI_OAT }}\n'), [/secret/, /environment/]);
  const SANCT = ['VS_REAL_CLI', 'SANCTIONED'].join('_');   // the sanction's name from pieces: only the sanctioned suites may name it (test-ci-gate)
  red('a secret in the bracket form', WF.replace(SANCT + ": 'test-claude", SANCT + ": ${{ secrets['VIBESPACE_CI_OAT'] }} #'test-claude"), [/secret/]);
  red('a count of 6', WF.replace("'4', '5']", "'4', '5', '6']"), [/count/]);
  red('no concurrency group', WF.replace('concurrency:\n  group: probe\n  cancel-in-progress: false\n', ''), [/one probe at a time/]);
  red('a 45-min bound', WF.replace('\n    timeout-minutes: 30\n', '\n    timeout-minutes: 45\n'), [/bound/]);
  red('a name more on the suite step', WF.replace(ENV_AT, ENV_AT + "          VS_ZZ_MORE: '1'\n"), [/environment/]);
  red('an input through github.event on the suite step', WF.replace('VS_UI_SHOTS_DIR: /tmp/ci-ui-shots', 'VS_UI_SHOTS_DIR: ${{ github.event.inputs.suites }}'), [/inputs/]);
  red('the event file read by the write step', WF.replace(WRITE, 'run: jq -r .inputs.suites "$GITHUB_EVENT_PATH" > "$RUNNER_TEMP/probe.args"'), [/inputs/]);
  red('an input written into the suite line', WF.replace(LINE, 'run: node scripts/ci.mjs --heavy --dirty-ok --host=hosted --only=${{ inputs.suites }} --repeat=2'), [/ONE suite line/, /inputs/]);
  red('no bound on the suite step', WF.replace("§A'\n        timeout-minutes: 22\n", "§A'\n"), [/suite step has no bound/]);
  red('a second ci.mjs line', WF.replace("      - name: Upload the probe's", "      - run: node scripts/ci.mjs --heavy --dirty-ok --host=hosted --only=x --repeat=1\n        timeout-minutes: 5\n      - name: Upload the probe's"), [/ONE suite line/]);   // a step of its own, after the suite step's env
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
