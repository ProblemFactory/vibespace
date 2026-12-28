#!/usr/bin/env node
// test-ci-shard-deadline — THE SHARD LAW's moving parts (主开发 r9739 / r9742 (7) / (10), lane bl-ci, 2026-12-07), end to end: a hosted
// heavy shard ENDS INSIDE its job's bound by its own word, and the runner-time refresh lowers a time only on two readings. Its pure law
// (the packing by need, the census against the bound) is test-ci-gate-hosts §8c; here the CLI runs, each a child of its own, all at once:
//   · the job's deadline, pure, the clock handed in: start / second try / stop, and the running reading's one line;
//   · on stub repositories (the real ci.mjs, a `node -e 0` build, a ci.yml stating the bound, the job's start handed in as VS_CI_JOB_T0):
//     past the stop — no build, no suite, OUT OF TIME (exit 1, red, never green); a PLACED slow suite (its runner time in the stub's own
//     timings file) red with less room than that — not tried again, red by name; the same red with room — tried again, and its suite is
//     handed no job start (the step alone reads it); a suite RUNNING at the stop — stopped, OUT OF TIME (never «terminated from outside»,
//     ABORTED, exit 4; RED: a copy of ci.mjs without the guard reads ABORTED); one that exits 0 on the stop — no reading, never a green; a
//     build in flight at the stop — stopped, no red of its own; no job start — no deadline at all;
//   · `--shard-timings <logs> --dry-run`: two readings below a suite's time lower it, said with both; one reading is kept; a red try is
//     no reading; one try read in two logs counts once; nothing written. THE WRITER itself, on a stub repository: its sources first,
//     the older ones kept, the desktop block kept, the names sorted, a name that is no heavy row dropped (said), a lowering and a rise.
//     THE FAST ROWS (r15059): the same call fills the `fast` block from the fast jobs' logs — a row's median over its green first tries,
//     each job's own; a row no log read keeps its figure. RED: the release's writer (a copy) drops the block at a heavy refresh.
// The real waits: what runs at the stop is stopped about 4 s after its run starts (the clock cannot be moved under a running child). A
// leg whose child had not started by then (a loaded machine) is run once more with 15 s; not started twice is RED, never a pass.
import { anchored } from './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { REPO, GIT_ENV, ok, tmpDirs, mktmp, git, STUB_SLICE, stubGateRepo, report } from './ci-gate-kit.mjs';

const okd = (c, n, d) => { ok(c, n); if (!c && d !== undefined) console.error('    ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(-1500)); };   // a red says what it read

try {
  console.log('\nthe job\'s deadline — the step stops before the runner cuts it: no new suite past the stop, no second try without room, OUT OF TIME is red');
  const C = await import('./ci.mjs');
  // PURE, the clock handed in (never a real wait)
  const dl = C.jobDeadlineOf({ t0: 1000, boundMin: 60 }), at = (min) => 1000e3 + min * 60000;
  okd(!!dl && dl.stopAtMs === at(60) - C.HEAVY_DEADLINE_ROOM_MS && C.jobDeadlineOf({ t0: '', boundMin: 60 }) === null && C.jobDeadlineOf({ t0: 1000, boundMin: null }) === null,
    `the deadline: the job's start (VS_CI_JOB_T0) + its bound − ${C.HEAVY_DEADLINE_ROOM_MS / 60000} min for the upload; no start or no bound ⇒ none (a run off the runner)`);
  const a = C.deadlineSays(dl, at(30), 10 * 60000), b = C.deadlineSays(dl, at(50), 10 * 60000), c = C.deadlineSays(dl, at(57));
  okd(a.start && a.again && b.start && !b.again && !c.start && C.deadlineSays(null, at(99), 1e9).again,
    'at 30 min a red of 10 min is tried again; at 50 min it is not (7 min left); at 57 min no suite starts; with no deadline, always');
  const line = C.shardReadingLine({ job: 'heavy 4/8', nowMs: at(41), t0Ms: 1000e3, total: 69, done: [{ name: 'test-a', ms: 12000, tries: 1, ok: true }, { name: 'test-c', ms: 850000, tries: 2, ok: false }], running: [{ name: 'test-b', at: at(39) }] });
  okd(line === 'heavy 4/8 at 41 min of its job: 2 of 69 read (1 red); running test-b since 120 s; not started 66 — test-a 12 s, test-c 850 s×2 ✗',
    'the running reading: what ran (each suite\'s seconds, its try, a red), what runs since when, what has not started', line);

  // every child at once — each a node of its own, bounded (a child that outlives 90 s is ended and reads red)
  const run = (args, opts) => new Promise((res) => {
    const ch = spawn(process.execPath, args, { ...opts, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    ch.stdout.on('data', (d) => { out += d; }); ch.stderr.on('data', (d) => { out += d; });
    const bound = setTimeout(() => { out += '\n(the leg ended this child at its own bound)'; try { ch.kill('SIGKILL'); } catch { } }, 90000);
    ch.on('close', (code) => { clearTimeout(bound); res({ status: code, out }); });   // the pipes' close is the last effect (B-2d49)
  });
  // THE STEP on a stub repository: a ci.yml stating the bound, the stub suite (green / red / running), a PLACED runner time
  const stubRun = (tag, { t0 = '', body = null, place = null, mutate = null, build = null } = {}) => {
    const stub = stubGateRepo('deadline-' + tag);
    if (mutate) { const f = path.join(stub.root, 'scripts', 'ci.mjs'); fs.writeFileSync(f, mutate(fs.readFileSync(f, 'utf-8'))); }
    if (build) fs.writeFileSync(path.join(stub.root, 'package.json'), JSON.stringify({ name: 'x', version: '0.0.0', private: true, scripts: { build } }) + '\n');
    fs.mkdirSync(path.join(stub.root, '.github', 'workflows'), { recursive: true });
    fs.writeFileSync(path.join(stub.root, '.github', 'workflows', 'ci.yml'), 'jobs:\n  heavy-shards:\n    timeout-minutes: 60\n    steps:\n      - run: true\n');
    if (place) { fs.mkdirSync(path.join(stub.root, 'scripts', 'fixtures'), { recursive: true }); fs.writeFileSync(path.join(stub.root, 'scripts', 'fixtures', 'ci-shard-timings.json'), JSON.stringify({ ms: { [STUB_SLICE]: place } }) + '\n'); }
    if (body) fs.writeFileSync(path.join(stub.root, 'scripts', STUB_SLICE + '.mjs'), body);
    git(stub.root, ['add', '-A']); git(stub.root, ['commit', '-q', '-m', 'the deadline stub']);
    const mdir = mktmp('deadline-' + tag + '-m');
    return run([path.join(stub.root, 'scripts', 'ci.mjs'), '--heavy', '--dirty-ok', '--markers=' + mdir, '--only=' + STUB_SLICE, '--lock=' + path.join(mdir, 'lock')],
      { cwd: stub.root, env: { ...GIT_ENV, VS_CI_JOB_T0: typeof t0 === 'function' ? t0() : t0 } }).then((r) => ({ ...r, root: stub.root, mdir }));
  };
  // r14906: the step's READING FILE (its own lines — the plan before the build, the build, each suite's start and end) → its lines
  const readingOf = (x) => { const fl = path.join(x.mdir, 'fail-logs'); let f = []; try { f = fs.readdirSync(fl).filter((n) => n.endsWith('.shard-reading.log')); } catch { } return f.length === 1 ? fs.readFileSync(path.join(fl, f[0]), 'utf-8').split('\n').filter(Boolean) : []; };
  const STARTED = 'reading.running.set(lane, { name: s.name, at: Date.now() }); readingWrite(`${s.name} started`);';
  const NO_STARTED = (t) => t.replace(STARTED, 'reading.running.set(lane, { name: s.name, at: Date.now() });');   // RED: the reading file before r14884 (5)
  const ago = (s) => () => String(Math.floor(Date.now() / 1000) - s);   // the job's start, handed in: that many seconds ago
  const RED = "console.log('  ✗ a planted red'); process.exit(1);\n";
  const RED_T0 = "import fs from 'node:fs';\nfs.writeFileSync(new URL('../.t0', import.meta.url), String(process.env.VS_CI_JOB_T0 ?? 'absent'));\n" + RED;   // what job start its suite was handed
  const RUNNING = "import fs from 'node:fs';\nfs.writeFileSync(new URL('../.started', import.meta.url), String(process.pid));\nsetTimeout(() => {}, 45000);\n";
  const GREEN_ON_STOP = "import fs from 'node:fs';\nfs.writeFileSync(new URL('../.started', import.meta.url), String(process.pid));\nprocess.on('SIGTERM', () => { console.log('ALL PASS (1)'); process.exit(0); });\nsetTimeout(() => {}, 45000);\n";
  const SLOW_BUILD = 'node -e "require(\'fs\').writeFileSync(\'.started\', \'1\'); setTimeout(() => {}, 20000)"';   // a build still running at the stop
  const GUARD = '&& !signalled && !deadlineStopAt) signalled =', NO_GUARD = (t) => t.replace(GUARD, '&& !signalled) signalled =');   // RED: the stop's own SIGTERM read as an outside kill
  // the refresh's CLI on two made-up logs of a real hosted suite (its time halved): --dry-run reads the tree's file and writes nothing
  const tm = C.shardTimings(REPO) || {}, pick = Object.keys(tm).sort().find((n) => tm[n] >= 60000 && C.SUITES.some((s) => s.name === n && s.tier === 'heavy'));
  const tmd = mktmp('shard-refresh'), lg = (k, ms) => { const f = path.join(tmd, `run${k}.log`); fs.writeFileSync(f, `2026-12-07T08:00:00.0000000Z   ✓ ${pick} (${ms}ms) [lane 1] — ALL PASS (3)\n`); return f; };
  const half = Math.round((tm[pick] || 0) / 2), fileBefore = fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'ci-shard-timings.json'), 'utf-8');
  const cli = (args) => run([path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, env: { ...process.env, ...GIT_ENV } });
  const lgRed = (k, ms) => { const f = path.join(tmd, `red${k}.log`); fs.writeFileSync(f, `2026-12-07T08:00:00.0000000Z   ✗ ${pick} FAILED (${ms}ms) [lane 1]\n`); return f; };
  const pick2 = C.SUITES.filter((s) => s.tier === 'heavy' && s.name !== pick).map((s) => s.name).sort()[0];
  const lg2 = (k, ms) => { const f = path.join(tmd, `run${k}.log`); fs.writeFileSync(f, `2026-12-07T08:00:00.0000000Z   ✓ ${pick2} (${ms}ms) [lane 2] — ALL PASS (1)\n`); return f; };
  const writer = stubGateRepo('refresh-writer'), WFILE = path.join(writer.root, 'scripts', 'fixtures', 'ci-shard-timings.json');
  fs.mkdirSync(path.dirname(WFILE), { recursive: true });
  // THE FAST ROWS (主开发 r15059): the same call fills the `fast` block — a row no log reads (f0), one read in three jobs (f1), one red at its first try in a job (f2)
  const [f0, f1, f2] = C.SUITES.filter((s) => s.tier === 'fast').map((s) => s.name), T = (s) => `2026-12-22T01:00:${s}.0000000Z `;
  const WAS = JSON.stringify({ about: 'x', sources: ['an older source'], ms: { [pick]: tm[pick], [pick2]: 1000, 'test-zz-no-such-row': 5000 }, fast: { about: 'y', sources: ['an older fast source'], ms: { [f0]: 1234, [f1]: 9999, 'test-zz-no-fast-row': 5 } }, desktop: { 'test-zz-desk': 7 } }, null, 1) + '\n';
  fs.writeFileSync(WFILE, WAS);
  const flog = (k, ...lines) => { const f = path.join(tmd, `fast${k}.log`); fs.writeFileSync(f, lines.join('\n') + '\n'); return f; };
  const F1 = flog(1, `${T('01')}  ✓ ${f1} (100ms) [lane 1] — ALL PASS (3)`, `${T('02')}✗ ${f2} FAILED (40ms) [lane 2]`, `${T('03')}  ✓ ${f2} (50ms) [lane 2] — ALL PASS (1)`);   // one job's own log: no job name in it
  const F2 = flog(2, `fast 1/2\tthe suites\t${T('04')}  ✓ ${f1} (300ms) [lane 1]`, `fast 1/2 node 24\tthe suites\t${T('05')}  ✓ ${f1} (500ms) [lane 1]`,    // a whole run's log: a line names its job
    `fast 1/2\tthe suites\t${T('06')}  ✓ ${f2} (90ms) [lane 1]`, `fast 1/2 node 24\tthe suites\t${T('07')}  ✓ ${f2} (70ms) [lane 1]`);
  const F3 = flog(3, `${T('04')}  ✓ ${f1} (300ms) [lane 1]`);                                                                    // …and one of its jobs handed in again
  const dropper = stubGateRepo('refresh-drops-fast'), DFILE = path.join(dropper.root, 'scripts', 'fixtures', 'ci-shard-timings.json');
  fs.mkdirSync(path.dirname(DFILE), { recursive: true }); fs.writeFileSync(DFILE, WAS);
  { const f = path.join(dropper.root, 'scripts', 'ci.mjs'); fs.writeFileSync(f, anchored(fs.readFileSync(f, 'utf-8'), 'ms, ...fast, ...(was.desktop', 'ms, ...(was.desktop', 'the release writer: no fast block')); }
  const inflightWave = (k, margin) => Promise.all([
    stubRun(`inflight${k}`, { t0: ago(57 * 60 - margin), body: RUNNING }),                       // the stop `margin` s after the start, the suite still running
    stubRun(`noguard${k}`, { t0: ago(57 * 60 - margin), body: RUNNING, mutate: NO_GUARD }),      // RED: the same, on a ci.mjs without the guard
    stubRun(`greenstop${k}`, { t0: ago(57 * 60 - margin), body: GREEN_ON_STOP }),                // a suite that exits 0 on the stop
    stubRun(`buildstop${k}`, { t0: ago(57 * 60 - margin), build: SLOW_BUILD }),                  // a build still running at the stop
  ]);
  const [late, tight, roomy, wave1, off, two, one, reds, twice, wrote, said, saidRed, dropped] = await Promise.all([
    stubRun('late', { t0: ago(58 * 60) }),                                       // past the stop (3 min of room before the 60)
    stubRun('tight', { t0: ago(10 * 60), body: RED, place: 3600000 }),           // a red placed at 60 min, 47 min left
    stubRun('roomy', { t0: ago(10 * 60), body: RED_T0, place: 1000 }),           // the same red placed at 1 s
    inflightWave(1, 4),
    stubRun('off', {}),                                                          // no job start handed in
    cli(['--shard-timings', lg(1, half), lg(2, half + 1000), F2, '--dry-run']),
    cli(['--shard-timings', lg(3, half), '--dry-run']),
    cli(['--shard-timings', lgRed(1, half), lgRed(2, half + 1000), '--dry-run']),   // two RED tries below its time: no reading
    cli(['--shard-timings', lg(4, half), lg(4, half), '--dry-run']),               // ONE try handed in twice: one reading
    run([path.join(writer.root, 'scripts', 'ci.mjs'), '--shard-timings', lg(5, half), lg(6, half + 1000), lg2(7, 2000), F1, F2, F3], { cwd: writer.root, env: { ...process.env, ...GIT_ENV } }),
    stubRun('said', { t0: ago(10 * 60) }),                                       // r14906: a green run's reading file, its own lines
    stubRun('said-red', { t0: ago(10 * 60), mutate: NO_STARTED }),                // RED: the same, on a ci.mjs with no «started» line
    run([path.join(dropper.root, 'scripts', 'ci.mjs'), '--shard-timings', lg2(8, 2000)], { cwd: dropper.root, env: { ...process.env, ...GIT_ENV } }),   // RED: a heavy refresh by the release's writer
  ]);
  { // THE READING FILE'S OWN LINES (主开发 r14884 (5) / r14906): the plan before the build, the build, the suite's start, its end — in
    // that order — so an outside cut reads where the launcher was; RED: a ci.mjs without the «started» line leaves a cut blind to a
    // suite that runs
    const at = (ls, re) => ls.findIndex((l) => re.test(l)), L = readingOf(said), R = readingOf(saidRed);
    const order = (ls) => [/ the plan, before the build: /, / the build (?:done|not done): /, new RegExp(` ${STUB_SLICE} started: `), new RegExp(` ${STUB_SLICE} ended: `)].map((re) => at(ls, re));
    const o = order(L), oR = order(R);
    okd(o.every((k) => k >= 0) && o.every((k, i) => i === 0 || k > o[i - 1]),
      `the reading file holds the plan before the build, the build, ${STUB_SLICE} started, ${STUB_SLICE} ended — in that order`, L);
    okd(oR[0] >= 0 && oR[2] < 0 && oR[3] >= 0, `RED COPY (no «started» line): the same run's reading file says the suite only once it ENDED — the leg above reads it red`, R); }
  // what runs at the stop: a leg whose child had not started at the stop is run once more with 15 s — not started twice is RED
  const startedIn = (x) => fs.existsSync(path.join(x.root, '.started'));
  let wave = wave1, tries = 1;
  if (!wave.every(startedIn)) { console.log(`  · the stop came before ${wave.filter((x) => !startedIn(x)).length} child(ren) of 4 had started (a loaded machine): run once more with 15 s`); wave = await inflightWave(2, 15); tries = 2; }
  okd(wave.every(startedIn), `every child running at the stop had started before it (${tries === 1 ? 'at the first wave, 4 s' : 'at the second wave, 15 s'}) — never read as «not reached» in place of the stop`, wave.map((x) => `${x.root}: ${startedIn(x)}`));
  const [inflight, noguard, greenstop, buildstop] = wave;
  okd(late.status === 1 && /HEAVY TIER OUT OF TIME/.test(late.out) && new RegExp(`not reached: ${STUB_SLICE}`).test(late.out) && !/npm run build/.test(late.out) && !new RegExp(`[✓✗] ${STUB_SLICE} `).test(late.out) && !/HEAVY (GATE|TIER) GREEN|ABORTED/.test(late.out),
    'past the stop (the job 58 min old, 3 min of room): no build, no suite — OUT OF TIME, exit 1 (red, never green), the suite named «not reached»', late.out.slice(-1500));
  okd(tight.status === 1 && new RegExp(`✗ ${STUB_SLICE}: no room for its second try`).test(tight.out) && !/retrying once/.test(tight.out) && new RegExp(`HEAVY (GATE|TIER) RED for \\w+ in \\d+s — failed: ${STUB_SLICE}`).test(tight.out),
    'a red whose runner time (placed: 60 min) passes the room left (47 min) is NOT tried again — red by name «no room for its second try»', tight.out.slice(-1500));
  okd(/retrying once before calling it red/.test(roomy.out) && !/no room for its second try/.test(roomy.out), 'CONTROL: the same red with room (placed: 1 s) is tried again, as before', roomy.out.slice(-1500));
  const t0Seen = (() => { try { return fs.readFileSync(path.join(roomy.root, '.t0'), 'utf-8'); } catch { return null; } })();
  okd(t0Seen === 'absent' && /the job's deadline: its bound of 60 min/.test(roomy.out), 'the job\'s start is read by the step alone: the step said its deadline, and its suite was handed no VS_CI_JOB_T0 (a nested ci.mjs would take this job\'s deadline)', { t0Seen });
  okd(inflight.status === 1 && /HEAVY TIER OUT OF TIME/.test(inflight.out) && !/ABORTED|terminated from outside/.test(inflight.out)
    && new RegExp(`⊘ ${STUB_SLICE} stopped at the job's deadline — no reading`).test(inflight.out) && new RegExp(`stopped: ${STUB_SLICE}`).test(inflight.out),
    'a suite RUNNING at the stop: stopped, no reading — the run closes OUT OF TIME, exit 1, never ABORTED (exit 4) nor «terminated from outside»', inflight.out.slice(-1500));
  okd(noguard.status === 4 || /ABORTED|terminated from outside/.test(noguard.out), 'RED (a copy of ci.mjs without the !deadlineStopAt guard): the stop\'s own SIGTERM is read as an outside kill — ABORTED', noguard.out.slice(-800));
  okd(greenstop.status === 1 && new RegExp(`⊘ ${STUB_SLICE} stopped at the job's deadline — no reading \\(it exited green on the stop: no green it earned\\)`).test(greenstop.out) && /HEAVY TIER OUT OF TIME/.test(greenstop.out),
    'a suite that exits 0 on the stop is no green: stopped, no reading, OUT OF TIME', greenstop.out.slice(-1500));
  okd(buildstop.status === 1 && /HEAVY TIER OUT OF TIME/.test(buildstop.out) && !/failed: [^\n]*npm run build/.test(buildstop.out) && new RegExp(`not reached: ${STUB_SLICE}`).test(buildstop.out) && !/ABORTED|terminated from outside/.test(buildstop.out),
    'a build RUNNING at the stop: stopped, no red of its own — OUT OF TIME, its suite not reached', buildstop.out.slice(-1500));
  okd(off.status === 0 && /HEAVY (GATE|TIER) GREEN/.test(off.out) && !/OUT OF TIME|the job's deadline/.test(off.out), 'CONTROL: a run with no job start handed in (off the runner) has no deadline and runs as before', off.out.slice(-1500));
  okd(!!pick && new RegExp(`lowered ${pick}: \\d+ s → \\d+ s on the readings \\d+ s, \\d+ s`).test(two.out) && new RegExp(`kept ${pick} at \\d+ s: 1 reading lower`).test(one.out)
    && /the hosted shards under these times/.test(two.out) && fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'ci-shard-timings.json'), 'utf-8') === fileBefore,
    `--shard-timings <logs> --dry-run: two readings below ${pick}'s time lower it, said with both; one is kept; each shard's need said; the file is not written`, { two: two.out.slice(0, 600), one: one.out.slice(0, 600) });
  okd(/--shard-timings: 0 heavy suites read in 2 log\(s\)/.test(reds.out) && !new RegExp(`lowered ${pick}`).test(reds.out) && new RegExp(`kept ${pick} at \\d+ s: 1 reading lower`).test(twice.out) && !new RegExp(`lowered ${pick}`).test(twice.out),
    `a RED try is no reading (two red tries below ${pick}'s time lower nothing); ONE try handed in twice is one reading (kept, never lowered)`, { reds: reds.out.slice(0, 400), twice: twice.out.slice(0, 400) });
  const W = (() => { try { return JSON.parse(fs.readFileSync(WFILE, 'utf-8')); } catch { return null; } })();
  const wk = W && W.ms ? Object.keys(W.ms) : [];
  okd(wrote.status === 0 && !!W && W.sources[0] === 'refreshed by --shard-timings (the two-readings law, r9742): run5.log, run6.log, run7.log, fast1.log, fast2.log, fast3.log' && W.sources[1] === 'an older source'
    && JSON.stringify(wk) === JSON.stringify([pick, pick2].sort()) && W.ms[pick] === half + 1000 && W.ms[pick2] === 2000 && JSON.stringify(W.desktop) === '{"test-zz-desk":7}'
    && /dropped 1 name\(s\) that are no heavy row of this tree: test-zz-no-such-row/.test(wrote.out),
    `THE WRITER (no --dry-run, on a stub repository): its sources first and the older kept; ${pick} lowered on two readings, ${pick2} raised on one; the names sorted; a name that is no heavy row dropped and said; the desktop block kept`, { out: wrote.out.slice(0, 800), W });
  okd(!!W && !!W.fast && JSON.stringify(W.fast.ms) === JSON.stringify(Object.fromEntries([[f0, 1234], [f1, 300], [f2, 80]].sort((a, b) => (a[0] < b[0] ? -1 : 1))))
    && W.fast.sources.length === 2 && W.fast.sources[1] === 'an older fast source' && /the fast rows: 2 read \(5 green first tries; a row's figure is their median\), 3 of \d+ with a figure/.test(wrote.out) && /dropped 1 name\(s\) that are no fast row of this tree: test-zz-no-fast-row/.test(wrote.out),
    `THE WRITER fills the fast block: ${f1} read green at the first try in three jobs takes their median (300 ms, down from 9999), ${f2} red at its first try in one job and green in two takes the two's (80 ms), ${f0} read by no log keeps its figure; a name that is no fast row dropped and said`, { out: wrote.out.slice(0, 1500), fast: W && W.fast });
  const Dr = (() => { try { return JSON.parse(fs.readFileSync(DFILE, 'utf-8')); } catch { return null; } })();
  okd(dropped.status === 0 && !!Dr && Dr.ms[pick2] === 2000 && !('fast' in Dr) && !!Dr.desktop, 'RED (the release\'s writer, a copy): a heavy refresh writes its file and the fast block is GONE from it', { out: dropped.out.slice(0, 600), keys: Dr && Object.keys(Dr) });
  okd(/the fast rows: 2 read \(4 green first tries/.test(two.out) && /the hosted fast parts under these figures: the cut's own loads \d+(?: \/ \d+)+ s, [^\n]* packed by \d+ hosted medians and \d+ stated times/.test(two.out)
    && /\n {2}fast 1\/(\d+): need [\d.]+ of [\d.]+ min on the slowest machine seen [^\n]*(?:\n[^\n]*)*?\n {2}room over the \1 parts: \d+ s of quick suites more/.test(two.out),
    '--dry-run says the hosted fast parts\' own loads under the figures it would write, each part\'s need by THE QUICK LAW and the room left', two.out.slice(-900));
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
