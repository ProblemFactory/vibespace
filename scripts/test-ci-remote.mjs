#!/usr/bin/env node
// scripts/ci-remote.mjs — the second heavy runner (lane heavy-runner-aidev, 2026-10-13). No ssh, no second machine:
//   ① parseArgs: every refusal by name (a bad --shard, --only with --range, no --snapshot, no --host outside --list)
//   ② loadRule: the box's LOAD RULE at its edges (40 / 25 GB)
//   ③ selectSlice over THIS tree's ci.mjs: the n slices of an affected selection PARTITION it (none in two, none in
//     none), the serial group whole in slice 1, longest-first by a marker's timings; an unknown --only name refused
//   ④ the same cut as `ci.mjs --list-affected` (the hub half) — names AND order, over the same marker dir, over the WHOLE tier (no
//     range): THE HAND-OVER of the range and the changed files to the affected set is judged in the heavy twin test-ci-remote-impact only
//   ⑤ runScript: --only=<slice> --sha=<head>, a private HOME / XDG_RUNTIME_DIR / bus (TMPDIR=/tmp: the scratch law),
//     the run id in every child's env, the LOAD RULE printed; the snapshot = a git worktree at the head on the box
//     (the build's censuses read git ls-files), the missing commits as one bundle
//   ⑥ teardownScript for real on this machine: the run's SESSION (its recorded leader and that leader's child), one whose
//     cwd is under the snap and one naming the snap in its argv are killed and named; an unrelated sleeper survives
//     (CONTROLS: a copy keyed on another snap kills nothing of the run; a run record whose start is later than every
//     fixture's judges nothing — B-1279: no process's environment is opened)
//   ⑦ THE DESKTOP BATCH (lane ci-aidev-desktop-batch, q-038 step ①): --batch refusals; the batch LOAD RULE (8 at
//     ≥ 40 GB); the batch = THIS tree's ci.mjs HOSTS self-hosted set (desktop + binary) — and cut by an affected range
//     inside it; a tree with no host rule is refused, never guessed; its run script hands ci.mjs a private env per
//     lane (VIBESPACE_CI_LANE_ROOT) + the serial lane beside the floor suite + the memory line (CONTROL: a non-batch
//     run carries none of it); the box's measured GTK row against the tree's rows (match / no row / disagree / none)
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import './scratch.mjs';   // FIRST (B-ba47 B2): it loads scratch.mjs at run time too (a dynamic import) — the re-home comes before any of its code
import { verdictOf, gateOf } from './lib/check.mjs';
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice three (主开发 r12433): a group only through its record
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const R = await import(path.join(REPO, 'scripts/ci-remote.mjs'));
const CI = await import(path.join(REPO, 'scripts/ci.mjs'));
const throws = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };
const D = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ci-remote-'));
try {
  // ①
  const a = R.parseArgs(['--host', 'aidev', '--snapshot=/t', '--range', 'a..b', '--shard', '2/3', '--lanes=2', '--keep']);
  ok(a.host === 'aidev' && a.snapshot === '/t' && a.range === 'a..b' && a.shard.i === 2 && a.shard.n === 3 && a.lanes === '2' && verdictOf(a.keep), '① parseArgs: both spellings, the shard parsed');
  ok(gateOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--shard', '3/2']), /--shard wants/)) && verdictOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--shard', '0/2']), /--shard wants/)), '① a shard outside 1..n refused');
  ok(verdictOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--range', 'a..b', '--only', 'x']), /do not combine/)), '① --only with --range refused (--only IS the selection)');
  ok(gateOf(throws(() => R.parseArgs(['--host', 'h']), /--snapshot/)) && gateOf(throws(() => R.parseArgs(['--snapshot', '/t']), /--host/)) && verdictOf(R.parseArgs(['--snapshot', '/t', '--list']).list), '① no --snapshot refused; no --host refused unless --list');
  ok(gateOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--lanes', '0']), /--lanes/)) && verdictOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--frob']), /unknown argument/)), '① --lanes 0 and an unknown flag refused');
  // ②
  ok([45, 40, 39, 25, 24, 0].map(R.loadRule).join() === '4,4,2,2,1,1', '② LOAD RULE: ≥ 40 GB ⇒ 4 · ≥ 25 ⇒ 2 · else 1');
  // ③ a selection over a fixed change list (a heavy suite's own file ⇒ it + its importers) and the global input
  const heavy = CI.SUITES.filter((s) => s.tier === 'heavy');
  const changed = ['package.json'];
  const full = R.selectSlice(CI, { tree: REPO, changed, range: 'x..y' });
  ok(full.names.length === heavy.length, '③ a global input selects the whole tier', `${full.names.length}/${heavy.length}`);
  for (const n of [2, 3]) {
    const slices = Array.from({ length: n }, (_, k) => R.selectSlice(CI, { tree: REPO, changed, range: 'x..y', shard: { i: k + 1, n } }));
    const seen = new Map(); let dup = 0;
    slices.forEach((s, k) => s.names.forEach((x) => { if (seen.has(x)) dup++; seen.set(x, k); }));
    ok(dup === 0 && seen.size === full.names.length, `③ ${n} slices partition the selection (${slices.map((s) => s.names.length).join(' + ')} = ${full.names.length})`, `dup ${dup}, union ${seen.size}`);
    const ser = CI.scheduleLanes(heavy, { keepOrder: true, sourceOf: (x) => { try { return fs.readFileSync(path.join(REPO, 'scripts', x + '.mjs'), 'utf-8'); } catch { return ''; } } }).serial.map((s) => s.name);
    ok(ser.length > 0 && verdictOf(ser.every((x) => seen.get(x) === 0)), `③ the serial group (${ser.length}) is whole in slice 1 of ${n}`);
  }
  const md = path.join(D, 'markers'); fs.mkdirSync(md);
  const two = heavy.slice(0, 2).map((s) => s.name);
  // a marker in the box writer's shape (sha, result, failed, endedAt): the timings reader goes through readMarkers, and LAW A
  // (ci-heavy-verdict r4) drops a marker that is not a record of its kind — the int389 cut found this fixture written bare
  fs.writeFileSync(path.join(md, 'abcdef1.green'), JSON.stringify({ sha: 'abcdef1', result: 'green', failed: [], endedAt: 1, timings: [{ name: two[0], ms: 5 }, { name: two[1], ms: 9000 }] }));
  const ord = R.selectSlice(CI, { tree: REPO, only: two, timingDirs: [md] });
  ok(ord.names.join() === [two[1], two[0]].join() && ord.measured === 2, '③ longest-first by the marker\'s timings (9000 ms before 5 ms)');
  const bare = path.join(D, 'markers-bare'); fs.mkdirSync(bare);   // CONTROL: the old bare body — no result, no failed
  fs.writeFileSync(path.join(bare, 'abcdef1.green'), JSON.stringify({ sha: 'abcdef1', endedAt: 1, timings: [{ name: two[0], ms: 5 }, { name: two[1], ms: 9000 }] }));
  const bareOrd = R.selectSlice(CI, { tree: REPO, only: two, timingDirs: [bare] });
  ok(bareOrd.measured === 0, `③ a marker without result / failed gives NO timings (measured ${bareOrd.measured}, the unmeasured order) — this reader obeys LAW A too`);
  const un = R.selectSlice(CI, { tree: REPO, only: two, timingDirs: [] });
  ok(un.names.join() === [two[1], two[0]].join(), '③ unmeasured: late-in-table first (the table runs cheap → expensive)');
  ok(verdictOf(throws(() => R.selectSlice(CI, { tree: REPO, only: ['test-not-a-suite'] }), /not a heavy suite/)), '③ an unknown --only name refused before any rsync');
  // ④ the hub half cuts the same list
  // ④ (B-7e49, 主开发 r4544): the hub half cuts the same list over the WHOLE heavy tier, with NO range — the remote's slicing and order
  // against the hub's, names AND order. The affected set over the real tree (a range and changed files handed to ci.mjs affectedSuites)
  // is judged in the heavy twin test-ci-remote-impact only
  for (const k of [2]) {
    const mine = R.selectSlice(CI, { tree: REPO, shard: { i: k, n: 2 }, timingDirs: [md] });
    const hub = CI.listAffected({ shard: { i: k, n: 2 }, dir: md });
    ok(mine.names.length >= 2 && mine.names.join() === hub.names.join(), `④ slice ${k}/2 of the whole tier = ci.mjs --list-affected's (${mine.names.length} names, same order)`);
    // THE LEG CAN GO RED: a remote slice that takes the WRONG shard, and one that ORDERS by other times, each differ from the hub's list
    const wrongShard = R.selectSlice({ ...CI, shardPlan: (p, n, o) => { const r = CI.shardPlan(p, n, o); return { ...r, shards: [...r.shards].reverse() }; } }, { tree: REPO, shard: { i: k, n: 2 }, timingDirs: [md] });
    const wrongOrder = R.selectSlice({ ...CI, previousTimings: () => Object.fromEntries(heavy.map((s, i) => [s.name, i])) }, { tree: REPO, shard: { i: k, n: 2 }, timingDirs: [md] });
    ok(wrongShard.names.join() !== hub.names.join() && wrongOrder.names.join() !== hub.names.join(), `CONTROL ④ a remote slice that takes the wrong shard, or orders by other times, differs from the hub's list (red)`);
  }
  const cli = spawnSync(process.execPath, [path.join(REPO, 'scripts/ci.mjs'), '--list-affected', '--shard', '2/2', `--markers=${md}`], { encoding: 'utf-8', cwd: REPO });
  const want = CI.listAffected({ shard: { i: 2, n: 2 }, dir: md }).names.join(',');
  ok(cli.status === 0 && cli.stdout.trim() === want && verdictOf(/shard 2\/2/.test(cli.stderr)), '④ the CLI: comma-joined on stdout (an --only value), the reasons on stderr');
  // ⑤
  const rs = R.runScript({ snap: '/var/tmp/vibespace-ci/snap-x', id: 'RID1', names: ['test-a', 'test-b'], head: 'f'.repeat(40), lanes: null });
  ok(gateOf(/--only=test-a,test-b --sha=f{40} --markers="\$S\/markers"/.test(rs)) && verdictOf(/--lock="\$CI\/heavy.lock"/.test(rs)), '⑤ the box runs the tree\'s ci.mjs on the slice, for the head, its own markers + lock');
  ok(gateOf(/HOME="\$S\/home"/.test(rs)) && gateOf(/XDG_RUNTIME_DIR="\$S\/run"/.test(rs)) && gateOf(/TMPDIR=\/tmp /.test(rs)) && gateOf(/chmod 700 "\$S\/run"/.test(rs)) && gateOf(/dbus-run-session --/.test(rs)) && verdictOf(/env -i /.test(rs)), '⑤ a private HOME, runtime dir (0700) and session bus under a clean env; TMPDIR=/tmp (scratch roots are /tmp/vs-*)');
  ok(gateOf(/VIBESPACE_CI_REMOTE_RUN="\$ID"/.test(rs)) && gateOf(/VIBESPACE_SKIP_AGENT_HOOKS=1/.test(rs)) && verdictOf(/VIBESPACE_CI_DIR_SWEEP=off/.test(rs)), '⑤ the run id in every child\'s env; agent hooks + the dir sweep off');
  ok(gateOf(rs.includes('RUNPID=$!; T0=$(date +%s)\necho "$RUNPID $(sed ')) && verdictOf(rs.includes(' > "$S/run.pid"')), '⑤ the run records its session leader and that leader\'s start (run.pid) right after it starts — the teardown\'s record (B-1279)');
  ok(gateOf(/ge 40 \]; then echo 4; elif \[ \$avail -ge 25 \]; then echo 2; else echo 1/.test(rs)) && gateOf(/LOAD RULE/.test(rs)) && verdictOf(/VIBESPACE_CI_LANES=3 \(--lanes\)|lanes=3/.test(R.runScript({ snap: '/s', id: 'i', names: ['t'], head: 'h', lanes: '3' }))), '⑤ the LOAD RULE read on the box and printed; --lanes overrides');
  const src = fs.readFileSync(path.join(REPO, 'scripts/ci-remote.mjs'), 'utf-8');
  ok(gateOf(/'bundle', 'create', '-q', bf, 'HEAD', \.\.\.\(not\.length \? \['--not', \.\.\.not\]/.test(src)) && gateOf(/worktree add -q --detach \$\{sh\(snap \+ '\/tree'\)\} \$\{head\}/.test(src)) && !/'--exclude=\/data/.test(src), '⑤ the box checks out a WORKTREE at the head (the commits it lacks as a bundle) — no node_modules / data/ ever shipped');
  // ⑥ for real: three marked processes + one bystander
  const snap = path.join(D, 'snap'); fs.mkdirSync(path.join(snap, 'tree'), { recursive: true });
  // EVERY ID THE REAL TEARDOWN IS HANDED IS MINTED FOR THIS PROCESS (the coordinator's r626, lane bl-ci, 2026-11-20): the fixture's
  // mark, the teardown's id and the control's other id. Fixed words met when two runs of the suite ran at once on one machine as one
  // user (the integrator's readers at two tips, two seconds apart): one run's teardown ended the other run's marked process.
  const mintRunId = (tag) => `${tag}-${process.pid}-${crypto.randomBytes(6).toString('hex')}`;
  const RUN_ID = mintRunId('ci-remote-run'), OTHER_ID = mintRunId('ci-remote-other');
  const SELF = fs.readFileSync(new URL(import.meta.url), 'utf-8');
  const fixedWords = [['RID', 'T'], ['RID', 'OTHER']].map((w) => `'${w.join('-')}'`);
  ok(mintRunId('x') !== mintRunId('x') && RUN_ID !== OTHER_ID && gateOf(new RegExp(`^ci-remote-run-${process.pid}-[0-9a-f]{12}$`).test(RUN_ID)) && !fixedWords.some((w) => SELF.includes(w)),
    `⑥ every id handed to the REAL teardown is minted for this process (its pid + random bytes; two calls differ: ${RUN_ID}) — no fixed run id stands in the suite, so two runs at once never end each other's processes`);
  // B-1279 (主开发 r8061): the run's own processes are its SESSION — a detached leader (its own session) and its child — named by
  // the record runScript writes (<snap>/run.pid: the leader's pid and start), never by a mark in their environment
  const kids = [
    spawn('bash', ['-c', 'sleep 300 & wait'], { env: { PATH: process.env.PATH }, detached: true, stdio: 'ignore' }),
    spawn('sleep', ['301'], { cwd: path.join(snap, 'tree'), env: { PATH: process.env.PATH }, detached: true, stdio: 'ignore' }),
    spawn('bash', ['-c', 'sleep 302; : ' + snap + '/tree'], { env: { PATH: process.env.PATH }, detached: true, stdio: 'ignore' }),
  ];
  const by = spawn('sleep', ['303'], { env: { PATH: process.env.PATH }, detached: true, stdio: 'ignore' });
  const kidG = kids.map((k) => holdGroup(k)), byG = holdGroup(by);   // r12433: each group's record, in the spawns' own run
  await new Promise((r) => setTimeout(r, 300));
  const alive = (p) => { try { return !/^\d+ \([^)]*\) Z/.test(fs.readFileSync(`/proc/${p}/stat`, 'utf-8')); } catch { return false; } };
  // B-b403 (lane bl-scratch, 2026-11-17): the bash fixture's own `sleep 302` carries no mark of the run (env PATH only, its own
  // argv), so the teardown rightly leaves it — and a pid kill of bash left it to the user manager for five minutes, every run
  const childrenOf = (pid) => { try { return fs.readFileSync(`/proc/${pid}/task/${pid}/children`, 'utf-8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { return []; } };
  { const end = Date.now() + 5000; while (!childrenOf(kids[2].pid).length && Date.now() < end) await new Promise((r) => setTimeout(r, 20)); }   // the condition, not a clock
  const sub = childrenOf(kids[2].pid);
  { const end = Date.now() + 5000; while (!childrenOf(kids[0].pid).length && Date.now() < end) await new Promise((r) => setTimeout(r, 20)); }
  const member = childrenOf(kids[0].pid);   // the session leader's own child: of the run by its session alone
  const startOf = (pid) => { try { const t = fs.readFileSync(`/proc/${pid}/stat`, 'utf-8'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19]; } catch { return null; } };
  const st0 = startOf(kids[0].pid);
  // CONTROL (born since the run): a record whose start is LATER than every fixture's — nothing is judged, nothing ended
  fs.writeFileSync(path.join(snap, 'run.pid'), `${kids[0].pid} ${Number(st0) + 100000}\n`);
  const late = spawnSync('bash', ['-s'], { input: R.teardownScript(snap, RUN_ID, { graceS: 0.3 }), encoding: 'utf-8' });
  ok(gateOf(st0 !== null && member.length === 1) && gateOf([...kids, ...member.map((pid) => ({ pid }))].every((k) => alive(k.pid))) && verdictOf(/no process of the run left/.test(late.stdout)),
    'CONTROL ⑥ a run record whose start is later than every process: the teardown judges none of them (born since the run, or never)', late.stdout.trim().slice(0, 300));
  fs.writeFileSync(path.join(snap, 'run.pid'), `${kids[0].pid} ${st0}\n`);   // the record as runScript writes it
  const ctl = spawnSync('bash', ['-s'], { input: R.teardownScript(path.join(D, 'other'), OTHER_ID), encoding: 'utf-8' });
  ok(gateOf(kids.every((k) => alive(k.pid))) && verdictOf(/no process of the run left/.test(ctl.stdout)), 'CONTROL ⑥ a teardown for another run id + snap kills none of these');
  const td = spawnSync('bash', ['-s'], { input: R.teardownScript(snap, RUN_ID, { graceS: 0.3 }), encoding: 'utf-8' });
  await new Promise((r) => setTimeout(r, 300));
  ok(verdictOf([...kids, ...member.map((pid) => ({ pid }))].every((k) => !alive(k.pid))), '⑥ the run\'s processes are gone (by its session, by cwd, by argv) — the session leader\'s child too', td.stdout.trim().slice(0, 300));
  ok(gateOf(['session', 'cwd', 'argv'].every((w) => td.stdout.includes(`(by ${w})`))) && verdictOf(/4 process\(es\) TERMed/.test(td.stdout)), '⑥ each one named with what tied it to the run');
  ok(verdictOf(alive(by.pid)), '⑥ the bystander survives');
  // B-b403 cure (the readers, 02:39Z), carried by the helper since B-a2fc slice three (主开发 r12433): a GROUP is signalled only through
  // the record holdGroup gave at its spawn — while its leader is not reaped, its group (the leader's own line read first); after the
  // reap, the members its record kept then (the bash fixture's own `sleep 302` among them), each by identity — never a stranger's group
  for (const [k, g] of [...kids.map((k, i) => [k, kidG[i]]), [by, byG]]) { if (g) endGroup(g, 'SIGKILL'); else { try { k.kill('SIGKILL'); } catch { } } }   // no record (said): its own handle
  { const end = Date.now() + 5000; while (sub.some(alive) && Date.now() < end) await new Promise((r) => setTimeout(r, 50)); }
  ok(sub.length === 1 && !sub.some(alive), `⑥ B-b403: the fixtures end with their groups — the bash fixture's own sleep too (${sub.length} child, ${sub.filter(alive).length} alive)`);
  // B-1279 (主开发 r8969): THE SESSION PASS SURVIVES A PROCESS GONE SINCE ITS GLOB. On a loaded machine a process exits between the
  // glob's expansion and its stat's read; an awk handed the file names ends on the first one it cannot open (mawk, the test machines'
  // awk, exits 2), and the run's whole session went unnamed and was left (the train's box zone, load about 30). The pass reads one
  // stream now. Over a stand-in table: a stat that cannot be opened listed first, the run's leader and its child after it, a stranger
  // of another session. (主开发 r9000) A NAME MAY HOLD A LINE BREAK: the stat's second line begins with the name's rest, so a pid read
  // from a line's first field named the number after the break (here the stranger's); the pid is the file's own now, and only a
  // whole number is named. The control that cannot form on a machine says so in the tree's skipped-leg form (the row is partial there).
  {
    const PS = path.join(D, 'proc-standin');
    const putStat = (pid, sid, name = 'sh') => { fs.mkdirSync(path.join(PS, String(pid)), { recursive: true }); fs.writeFileSync(path.join(PS, String(pid), 'stat'), `${pid} (${name}) S 1 ${sid} ${sid} 0 -1 4194560 0 0 0 0 0 0 0 0 20 0 1 0 ${pid}00 0 0\n`); };
    fs.mkdirSync(path.join(PS, '9000'), { recursive: true }); fs.symlinkSync(path.join(PS, 'gone'), path.join(PS, '9000', 'stat'));   // a process gone since the glob
    putStat(9001, 9001); putStat(9002, 9001); putStat(9003, 9003); putStat(9004, 9001, 'x\n9003 y');   // 9004: the run's, its name broken by a line
    const pass = (txt) => spawnSync('bash', ['-c', txt], { encoding: 'utf-8' }).stdout || '';
    const now = pass(R.sessionPass('9001', { proc: PS })), named = now.trim().split('\n').filter(Boolean);
    const was = pass(`awk -v R=9001 '{ s = $0; sub(/^.*\\) /, "", s); split(s, f, " "); if (f[4] == R) { p = FILENAME; sub(/^.*\\/proc-standin\\//, "", p); sub(/\\/stat$/, "", p); print p " session" } }' ${PS}/[0-9]*/stat 2>/dev/null`);
    ok(/^9001 session$/m.test(now) && /^9002 session$/m.test(now) && !/^9003 /m.test(now), '⑥ r8969: the session pass names the run\'s leader and its child though a process listed before them is gone since the glob; a stranger\'s session is not named', now.trim());
    ok(/^9004 session$/m.test(now) && named.length === 3 && named.every((l) => /^[0-9]+ session$/.test(l)), '⑥ r9000: a process whose name holds a line break is named by its own pid (its file\'s), and the number after the break is not; every name a whole number', now.trim());
    const stream = pass(`cat ${PS}/[0-9]*/stat 2>/dev/null | awk -v R=9001 '{ p = $1; s = $0; sub(/^.*\\) /, "", s); split(s, f, " "); if (f[4] == R) print p " session" }'`);
    ok(/^9003 session$/m.test(stream) && !/^9004 /m.test(stream), 'CONTROL ⑥ r9000: the one stream as r8969 read it (the pid its line\'s first field) names the stranger 9003 from the broken name\'s second line, and not 9004', stream.trim());
    const awkIs = (spawnSync('bash', ['-c', '{ awk -W version 2>/dev/null || awk --version 2>/dev/null; } | head -1'], { encoding: 'utf-8' }).stdout || '').trim().slice(0, 60);
    if (!/^9001 session$/m.test(was)) ok(true, `CONTROL ⑥ r8969: the pass as it was (awk handed the names) names no one past the gone process — ${awkIs || 'this awk'} ends on it`);
    else console.log(`  ⊘ SKIP CONTROL ⑥ r8969: this machine's awk (${awkIs || 'unknown'}) skips a file it cannot open — the pass as it was named the session here, so this control judged nothing`);
  }
  // ⑦ the desktop batch
  const b = R.parseArgs(['--host', 'aidev', '--snapshot', '/t', '--batch', 'desktop', '--lanes', '8', '--range', 'a..b']);
  ok(b.batch === 'desktop' && b.lanes === '8' && b.range === 'a..b', '⑦ parseArgs: --batch desktop (with --lanes and an affected --range)');
  ok(gateOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--batch', 'laptop']), /--batch wants desktop/))
    && gateOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--batch', 'desktop', '--only', 'x']), /--batch IS the selection/))
    && verdictOf(throws(() => R.parseArgs(['--host', 'h', '--snapshot', '/t', '--batch', 'desktop', '--shard', '1/2']), /--batch IS the selection/)),
    '⑦ an unknown batch, --batch with --only and --batch with --shard are refused by name');
  ok([45, 40, 39, 25, 24].map((g) => R.loadRule(g, { batch: true })).join() === '8,8,4,4,2' && R.loadRule(45) === 4, '⑦ the batch LOAD RULE: ≥ 40 GB ⇒ 8 · ≥ 25 ⇒ 4 · else 2 (the tier\'s stays 4 / 2 / 1)');
  const srcOf = (n) => { try { return fs.readFileSync(path.join(REPO, 'scripts', n + '.mjs'), 'utf-8'); } catch { return ''; } };
  const self = CI.hostPlan(heavy, { sourceOf: srcOf }).self.map((s) => s.name).sort();
  // B-7e49: ONE batch selection with no box times serves the two legs that read it — it was asked twice by the same call (the
  // default timingDirs IS []), each a fresh host derivation over the tree's 468 sources; bta below keeps the default-argument road
  const bt = R.selectSlice(CI, { tree: REPO, batch: 'desktop', timingDirs: [] });
  ok(self.length > 20 && bt.names.slice().sort().join() === self.join() && verdictOf(/--batch desktop: the \d+ self-hosted/.test(bt.summary)),
    `⑦ the batch IS the tree's self-hosted set (${bt.names.length} of ${heavy.length}: ci.mjs hostPlan .self)`);
  // ⑦'s affected batch (a range and changed files) runs in the heavy twin test-ci-remote-impact (B-7e49, r4544)
  ok(verdictOf(throws(() => R.selectSlice({ SUITES: CI.SUITES }, { tree: REPO, batch: 'desktop' }), /no HOSTS rule/)), 'CONTROL ⑦ a tree whose ci.mjs predates the host rule is refused (never a guessed list)');
  // a suite the box never ran takes the tree's checked-in desktop time (lane xpra-window-split: the giant's new parts)
  const dt = CI.batchTimings(REPO) || {};
  const tabled = bt.names.filter((n) => typeof dt[n] === 'number').sort((a, b) => dt[b] - dt[a] || (a < b ? -1 : 1));
  const btt = bt;   // the same call (above): its answer read again
  const btn = R.selectSlice({ ...CI, batchTimings: () => null }, { tree: REPO, batch: 'desktop', timingDirs: [] });
  ok(tabled.length >= 4 && btt.names.slice(0, tabled.length).join() === tabled.join() && btt.measured === tabled.length,
    `⑦ a batch with no box times starts the suites the tree times (${tabled.length}: ci-shard-timings.json \`desktop\`) longest first`);
  ok(btn.names.slice(0, tabled.length).join() !== tabled.join() && btn.measured === 0 && R.selectSlice(CI, { tree: REPO, only: tabled.slice(0, 2).reverse(), timingDirs: [] }).measured === 0,
    'CONTROL ⑦ without the table they fall to late-in-table order; a non-batch selection never reads it');
  const brs = R.runScript({ snap: '/s', id: 'RID', names: ['test-a'], head: 'h', lanes: null, batch: 'desktop' });
  const nrs = R.runScript({ snap: '/s', id: 'RID', names: ['test-a'], head: 'h', lanes: null });
  ok(gateOf(/VIBESPACE_CI_LANE_ROOT="\$S\/lanes"/.test(brs)) && gateOf(/--serial-overlap=1/.test(brs)) && gateOf(/then echo 8; elif \[ \$avail -ge 25 \]; then echo 4/.test(brs)) && verdictOf(/MemAvailable lowest/.test(brs)),
    '⑦ the batch run script: a private env per lane (VIBESPACE_CI_LANE_ROOT), the serial lane beside the floor suite, the batch LOAD RULE, the memory line');
  ok(!/VIBESPACE_CI_LANE_ROOT|--serial-overlap/.test(nrs) && verdictOf(/then echo 4; elif/.test(nrs)), 'CONTROL ⑦ a non-batch run script carries none of the batch\'s lane env');
  const rows = { '4.22': { calculator: '50.0', calcSize2x: [720, 1232], calcMin2x: [720, 1232], calcButtonBound: true, pushButtonRole: 'button' }, '4.14': { calculator: '46.3', calcSize2x: [720, 1004], calcMin2x: [694, 980], calcButtonBound: false, pushButtonRole: 'push button' } };
  const box = (o) => JSON.stringify({ gtk: '4.14.5', calculator: '46.3', atspi: '2.52.0', calcSize2x: [720, 1004], calcMinFirst2x: [694, 1004], calcMin2x: [694, 980], calcButtonBound: false, pushButtonRole: 'push button', ...o });
  ok(verdictOf(R.gtkRowVerdict(box({}), rows).ok), '⑦ the GTK row: a box measuring what the tree\'s "4.14" row says is accepted');
  ok(!R.gtkRowVerdict(box({ gtk: '4.18.1' }), rows).ok && verdictOf(/NO row[\s\S]*under "4\.18"/.test(R.gtkRowVerdict(box({ gtk: '4.18.1' }), rows).why)), '⑦ a GTK the tree has no row for is refused, naming the row to check in');
  ok(gateOf(/disagrees[\s\S]*calcMin2x/.test(R.gtkRowVerdict(box({ calcMin2x: [694, 1004] }), rows).why)) && gateOf(/pushButtonRole/.test(R.gtkRowVerdict(box({ pushButtonRole: 'button' }), rows).why)) && verdictOf(R.gtkRowVerdict(box({ calcMinFirst2x: [694, 980] }), rows).ok),
    '⑦ a box that measures differently from its row is refused (the field named)');
  ok(!R.gtkRowVerdict('', rows).ok && verdictOf(/ci-provision-aidev\.sh/.test(R.gtkRowVerdict('', rows).why)), '⑦ a box that never measured is refused, naming the provision step');
  const fx = JSON.parse(fs.readFileSync(path.join(REPO, 'scripts', 'fixtures', 'gtk-rows.json'), 'utf-8')).rows;
  ok(gateOf(fx['4.22']) && gateOf(fx['4.14']) && fx['4.22'].calcMin2x.join() === '720,1232' && fx['4.22'].calcButtonBound === true && fx['4.14'].calcMin2x.join() === '694,980' && fx['4.14'].pushButtonRole === 'push button',
    '⑦ the checked-in rows carry the hub (4.22) and AIDev (4.14), as measured inside xpra');
} finally {
  fs.rmSync(D, { recursive: true, force: true });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
