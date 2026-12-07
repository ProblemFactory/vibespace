#!/usr/bin/env node
// test-ci-shard-deadline — THE SHARD LAW's moving parts (主开发 r9739 / r9742 (7) / (10), lane bl-ci, 2026-12-07), end to end: a hosted
// heavy shard ENDS INSIDE its job's bound by its own word, and the runner-time refresh lowers a time only on two readings. Its pure law
// (the packing by need, the census against the bound) is test-ci-gate-shards §8c; here the CLI runs, each a child of its own, all at once:
//   · the job's deadline, pure, the clock handed in: start / second try / stop, and the running reading's one line;
//   · on stub repositories (the real ci.mjs, a `node -e 0` build, a ci.yml stating the bound, the job's start handed in as VS_CI_JOB_T0):
//     past the stop — no build, no suite, OUT OF TIME (exit 1, red, never green); a PLACED slow suite (its runner time in the stub's own
//     timings file) red with less room than that — not tried again, red by name; the same red with room — tried again; a suite RUNNING at
//     the stop — stopped, OUT OF TIME (never «terminated from outside», ABORTED, exit 4); no job start — no deadline at all;
//   · `--shard-timings <logs> --dry-run`: two readings below a suite's time lower it, said with both; one reading is kept; nothing written.
// The one real wait: the suite in flight is stopped about 4 s after its run starts (the clock cannot be moved under a running child).
import './scratch.mjs';   // FIRST (B-ba47): a NEW suite takes the re-home before any of its code (test-architecture §113)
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
  const stubRun = (tag, { t0 = '', body = null, place = null } = {}) => {
    const stub = stubGateRepo('deadline-' + tag);
    fs.mkdirSync(path.join(stub.root, '.github', 'workflows'), { recursive: true });
    fs.writeFileSync(path.join(stub.root, '.github', 'workflows', 'ci.yml'), 'jobs:\n  heavy-shards:\n    timeout-minutes: 60\n    steps:\n      - run: true\n');
    if (place) { fs.mkdirSync(path.join(stub.root, 'scripts', 'fixtures'), { recursive: true }); fs.writeFileSync(path.join(stub.root, 'scripts', 'fixtures', 'ci-shard-timings.json'), JSON.stringify({ ms: { [STUB_SLICE]: place } }) + '\n'); }
    if (body) fs.writeFileSync(path.join(stub.root, 'scripts', STUB_SLICE + '.mjs'), body);
    git(stub.root, ['add', '-A']); git(stub.root, ['commit', '-q', '-m', 'the deadline stub']);
    const mdir = mktmp('deadline-' + tag + '-m');
    return run([path.join(stub.root, 'scripts', 'ci.mjs'), '--heavy', '--dirty-ok', '--markers=' + mdir, '--only=' + STUB_SLICE, '--lock=' + path.join(mdir, 'lock')],
      { cwd: stub.root, env: { ...GIT_ENV, VS_CI_JOB_T0: typeof t0 === 'function' ? t0() : t0 } }).then((r) => ({ ...r, root: stub.root }));
  };
  const ago = (s) => () => String(Math.floor(Date.now() / 1000) - s);   // the job's start, handed in: that many seconds ago
  const RED = "console.log('  ✗ a planted red'); process.exit(1);\n";
  const RUNNING = "import fs from 'node:fs';\nfs.writeFileSync(new URL('../.started', import.meta.url), String(process.pid));\nsetTimeout(() => {}, 45000);\n";
  // the refresh's CLI on two made-up logs of a real hosted suite (its time halved): --dry-run reads the tree's file and writes nothing
  const tm = C.shardTimings(REPO) || {}, pick = Object.keys(tm).sort().find((n) => tm[n] >= 60000 && C.SUITES.some((s) => s.name === n && s.tier === 'heavy'));
  const tmd = mktmp('shard-refresh'), lg = (k, ms) => { const f = path.join(tmd, `run${k}.log`); fs.writeFileSync(f, `2026-12-07T08:00:00.0000000Z   ✓ ${pick} (${ms}ms) [lane 1] — ALL PASS (3)\n`); return f; };
  const half = Math.round((tm[pick] || 0) / 2), fileBefore = fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'ci-shard-timings.json'), 'utf-8');
  const cli = (args) => run([path.join(REPO, 'scripts', 'ci.mjs'), ...args], { cwd: REPO, env: { ...process.env, ...GIT_ENV } });
  const [late, tight, roomy, inflight, off, two, one] = await Promise.all([
    stubRun('late', { t0: ago(58 * 60) }),                                       // past the stop (3 min of room before the 60)
    stubRun('tight', { t0: ago(10 * 60), body: RED, place: 3600000 }),           // a red placed at 60 min, 47 min left
    stubRun('roomy', { t0: ago(10 * 60), body: RED, place: 1000 }),              // the same red placed at 1 s
    stubRun('inflight', { t0: ago(57 * 60 - 4), body: RUNNING }),               // the stop about 4 s after the start, the suite still running
    stubRun('off', {}),                                                          // no job start handed in
    cli(['--shard-timings', lg(1, half), lg(2, half + 1000), '--dry-run']),
    cli(['--shard-timings', lg(3, half), '--dry-run']),
  ]);
  okd(late.status === 1 && /HEAVY TIER OUT OF TIME/.test(late.out) && new RegExp(`not reached: ${STUB_SLICE}`).test(late.out) && !/npm run build/.test(late.out) && !new RegExp(`[✓✗] ${STUB_SLICE} `).test(late.out) && !/HEAVY (GATE|TIER) GREEN|ABORTED/.test(late.out),
    'past the stop (the job 58 min old, 3 min of room): no build, no suite — OUT OF TIME, exit 1 (red, never green), the suite named «not reached»', late.out.slice(-1500));
  okd(tight.status === 1 && new RegExp(`✗ ${STUB_SLICE}: no room for its second try`).test(tight.out) && !/retrying once/.test(tight.out) && new RegExp(`HEAVY (GATE|TIER) RED for \\w+ in \\d+s — failed: ${STUB_SLICE}`).test(tight.out),
    'a red whose runner time (placed: 60 min) passes the room left (47 min) is NOT tried again — red by name «no room for its second try»', tight.out.slice(-1500));
  okd(/retrying once before calling it red/.test(roomy.out) && !/no room for its second try/.test(roomy.out), 'CONTROL: the same red with room (placed: 1 s) is tried again, as before', roomy.out.slice(-1500));
  const started = fs.existsSync(path.join(inflight.root, '.started'));
  okd(inflight.status === 1 && /HEAVY TIER OUT OF TIME/.test(inflight.out) && !/ABORTED|terminated from outside/.test(inflight.out)
    && (started ? new RegExp(`⊘ ${STUB_SLICE} stopped at the job's deadline — no reading`).test(inflight.out) && new RegExp(`stopped: ${STUB_SLICE}`).test(inflight.out) : new RegExp(`not reached: ${STUB_SLICE}`).test(inflight.out)),
    `a suite RUNNING at the stop (it ${started ? 'had started' : 'had not started yet on this machine — read as not reached'}): stopped, no reading — the run closes OUT OF TIME, exit 1, never ABORTED (exit 4) nor «terminated from outside»`, inflight.out.slice(-1500));
  okd(off.status === 0 && /HEAVY (GATE|TIER) GREEN/.test(off.out) && !/OUT OF TIME|the job's deadline/.test(off.out), 'CONTROL: a run with no job start handed in (off the runner) has no deadline and runs as before', off.out.slice(-1500));
  okd(!!pick && new RegExp(`lowered ${pick}: \\d+ s → \\d+ s on the readings \\d+ s, \\d+ s`).test(two.out) && new RegExp(`kept ${pick} at \\d+ s: 1 reading lower`).test(one.out)
    && /the hosted shards under these times/.test(two.out) && fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'ci-shard-timings.json'), 'utf-8') === fileBefore,
    `--shard-timings <logs> --dry-run: two readings below ${pick}'s time lower it, said with both; one is kept; each shard's need said; the file is not written`, { two: two.out.slice(0, 600), one: one.out.slice(0, 600) });
} finally {
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} }
}

report();
