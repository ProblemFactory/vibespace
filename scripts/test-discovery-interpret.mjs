#!/usr/bin/env node
// R5 step 2 — the discovery fact-line INTERPRETATION is ONE shared function
// (discovery-facts.interpretDiscoveryLines), so the device can compute its
// own claims (discovery.v2) with the byte-identical logic the server ran
// centrally. This pins the extraction: a golden fixture of LOCK/J/H/N/T/C/HC/K
// lines → the exact session-card set, covering the claim algorithm's tricky
// cases (resumed session via tail-id, N-parallel-in-one-cwd, lock-with-no-
// jsonl, stopped transcript, codex rollout, keeper adoption).
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { interpretDiscoveryLines, pidLooksClaude, listOpenCodexRolloutPaths, listOpenRolloutPathsViaLsof, isCliProcess, LSOF_BUDGET_MS } = require(REPO + '/src/discovery-facts.js');
const { cliIdentityShellFns } = require(REPO + '/src/cli-identity.js');
const { claimJsonls } = require(REPO + '/src/session-store.js');

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? '\n    ' + e : '')); } };

const run = (lines) => interpretDiscoveryLines(lines.join('\n'), { hostId: 'host-x', hostName: 'BoxX', claimJsonls });

// ── case 1: a running lock over its own transcript (exact-id claim) ──
{
  const proj = '/HOME/.claude/projects/-home-u-proj';
  const A = 'aaaaaaaa-1111-2222-3333-444444444444';
  const s = run([
    `LOCK {"pid":1001,"sessionId":"${A}","cwd":"/home/u/proj","startedAt":1700000000}`,
    `J 1700000100.5 5000 ${proj}/${A}.jsonl`,
    `H ${proj}/${A}.jsonl\t"cwd":"/home/u/proj"`,
    `N ${proj}/${A}.jsonl\t{"type":"user","message":{"role":"user","content":"first real question"}}`,
    `T ${proj}/${A}.jsonl\t${A},`,
  ]);
  ok(s.length === 1 && s[0].sessionId === A && s[0].status === 'remote-running' && s[0].pid === 1001, 'running lock → one running card with pid');
  ok(s[0].host === 'host-x' && s[0].hostName === 'BoxX', 'host descriptor injected as parameters');
}

// ── case 2: a RESUMED session — lock id ≠ filename, current id in the tail ──
{
  const proj = '/HOME/.claude/projects/-home-u-work';
  const ORIG = 'bbbbbbbb-1111-2222-3333-444444444444';
  const CUR = 'cccccccc-9999-8888-7777-666666666666';
  const s = run([
    `LOCK {"pid":2002,"sessionId":"${CUR}","cwd":"/home/u/work","startedAt":1700000000}`,
    `J 1700000200 8000 ${proj}/${ORIG}.jsonl`, // filename keeps the ORIGINAL id
    `T ${proj}/${ORIG}.jsonl\t${ORIG},${CUR},`, // tail carries the current writer last
  ]);
  ok(s.length === 1 && s[0].sessionId === ORIG && s[0].status === 'remote-running', 'resumed session claims its ORIGINAL-named transcript via the tail id (not stolen, not doubled)');
}

// ── case 3: two parallel sessions in ONE cwd — no mtime mis-attribution ──
{
  const proj = '/HOME/.claude/projects/-home-u-multi';
  const P = 'dddddddd-0000-0000-0000-000000000001';
  const Q = 'eeeeeeee-0000-0000-0000-000000000002';
  const s = run([
    `LOCK {"pid":3003,"sessionId":"${P}","cwd":"/home/u/multi","startedAt":1700000000}`,
    `LOCK {"pid":3004,"sessionId":"${Q}","cwd":"/home/u/multi","startedAt":1700000000}`,
    `J 1700000300 100 ${proj}/${P}.jsonl`,
    `J 1700000400 100 ${proj}/${Q}.jsonl`,
    `T ${proj}/${P}.jsonl\t${P},`,
    `T ${proj}/${Q}.jsonl\t${Q},`,
  ]);
  const ids = s.map((x) => x.sessionId).sort();
  ok(s.length === 2 && ids[0] === P && ids[1] === Q && verdictOf(s.every((x) => x.status === 'remote-running')), 'two locks in one cwd each claim their OWN transcript (the N-parallel incident)');
}

// ── case 4: a lock with no flushed transcript yet → listed by its own id ──
{
  const F = 'ffffffff-0000-0000-0000-000000000003';
  const s = run([`LOCK {"pid":4004,"sessionId":"${F}","cwd":"/home/u/fresh","startedAt":1700000500}`]);
  ok(s.length === 1 && s[0].sessionId === F && s[0].status === 'remote-running' && s[0].cwd === '/home/u/fresh', 'brand-new lock with no jsonl → listed by its own id (never dropped/stealing)');
}

// ── case 5: a stopped transcript (no lock) → resumable STOPPED card + name ──
{
  const proj = '/HOME/.claude/projects/-home-u-old';
  const S = '99999999-0000-0000-0000-000000000004';
  const s = run([
    `J 1699999999 3000 ${proj}/${S}.jsonl`,
    `H ${proj}/${S}.jsonl\t"cwd":"/home/u/old"`,
    `N ${proj}/${S}.jsonl\t{"type":"user","message":{"role":"user","content":"an old session about migrations"}}`,
  ]);
  ok(s.length === 1 && s[0].sessionId === S && s[0].status === 'remote-stopped' && s[0].cwd === '/home/u/old', 'unclaimed transcript → stopped card with cwd');
  ok(s[0].name === 'an old session about migrations', 'name taken from the first real user message (shared naming rule)');
}

// ── case 6: codex rollout → resumable stopped codex card ──
{
  const T = '11111111-2222-3333-4444-555555555555';
  const rp = `/HOME/.codex/sessions/2026/08/11/rollout-2026-08-11T00-00-00-${T}.jsonl`;
  const s = run([
    `C 1700001000 4000 ${rp}`,
    `HC ${rp}\t"cwd":"/home/u/cx"`,
  ]);
  ok(s.length === 1 && s[0].sessionId === T && s[0].backend === 'codex' && s[0].status === 'remote-stopped' && s[0].cwd === '/home/u/cx', 'codex rollout → resumable stopped codex card');
}

// ── case 7: keeper meta adopts a running session (keeperSid on the card) ──
{
  const proj = '/HOME/.claude/projects/-home-u-keep';
  const K = '22222222-3333-4444-5555-666666666666';
  const s = run([
    `LOCK {"pid":5005,"sessionId":"${K}","cwd":"/home/u/keep","startedAt":1700002000}`,
    `J 1700002100 200 ${proj}/${K}.jsonl`,
    `T ${proj}/${K}.jsonl\t${K},`,
    `K sess-9\t{"claudeSessionId":"${K}","childPid":5006}`,
  ]);
  ok(s.length === 1 && s[0].keeperSid === 'sess-9', 'a live keeper meta attaches its sid to the running card (reattach-not-respawn)');
}

// ── 8. THE PROCESS-IDENTITY TWIN (B-3185 r3) ──────────────────────────────
// Discovery does not only interpret LINES; it also answers "is this pid the
// agent CLI" — for the lock scan's PID-reuse guard (pidLooksClaude, the device
// snapshot's liveness label) and for the codex CO lines (an open rollout fd IS
// the running thread). The writer sweep asks that same question in POSIX shell
// on this machine, on ssh hosts and on dialed devices, and B-3185 replaced the
// substring rule with an EXECUTABLE test THERE while this side kept
// `cmdline.includes('claude')` for two more rounds. One rule now
// (src/cli-identity.js); this section drives the JS spelling and the shell
// spelling over the same live processes and demands the same verdict.
if (fs.existsSync('/proc/self')) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-ident-'));
  const proj = path.join(home, '.claude', 'projects', '-w');
  fs.mkdirSync(proj, { recursive: true });
  const jsonl = path.join(proj, 'ident-rid.jsonl');
  fs.writeFileSync(jsonl, '{}\n');
  const codexDir = path.join(home, '.codex', 'sessions', '2026', '09', '06');
  fs.mkdirSync(codexDir, { recursive: true });
  const rollout = path.join(codexDir, 'rollout-2026-09-06T10-00-00-11111111-2222-4333-8444-555555555555.jsonl');
  fs.writeFileSync(rollout, '{}\n');
  fs.mkdirSync(path.join(home, 'bin'), { recursive: true });
  const claudeBin = path.join(home, 'bin', 'claude');
  const codexBin = path.join(home, 'bin', 'codex');
  fs.symlinkSync(process.execPath, claudeBin);
  fs.symlinkSync(process.execPath, codexBin);
  // The fixtures live until the suite KILLS them (line ~312), not for a fixed
  // 60 s: `lsof +D` walks every process's fd table and measured 11.8 s per call
  // on this box (~3,900 processes), and the suite runs it six times — the
  // fixtures were dead before the parity matrix ran (2.369.76 push: three
  // asserts red, "exactly the two real CLIs answer YES" saw every row false).
  // 10 min is a backstop against a crashed suite, never the lifetime.
  const idle = 'setTimeout(() => {}, 600000)';
  // holds `file` on fd 0, so an INHERITED-fd shape is reproducible too
  const holder = (cmd, file, argvTail = []) => {
    const fd = fs.openSync(file, 'r');
    const p = spawn(cmd, ['-e', idle, ...argvTail], { stdio: [fd, 'ignore', 'ignore'] });
    fs.closeSync(fd);
    return p;
  };
  const realClaude = holder(claudeBin, jsonl);
  const realCodex = holder(codexBin, rollout);
  // the shapes the retired rule called "the CLI": a reader, and a wrapper /
  // dtach master that carries the CLI's path as ARGUMENTS while holding an
  // inherited transcript fd
  const readerTail = spawn('tail', ['-f', jsonl], { stdio: 'ignore' });
  const wrapper = holder(process.execPath, rollout, [codexBin, 'resume', '11111111-2222-4333-8444-555555555555', claudeBin]);
  // …and the shape that only the NO-/proc rung can be fooled by: a process
  // whose NAME merely contains `codex`. lsof's COMMAND field is `comm` — the
  // exec'd file's name, truncated, and prctl-settable by the process itself —
  // so the retired `/codex/.test(cmd)` substring said YES to a keeper, a
  // renamed dtach master, `codexd`, anything. A COPY of /bin/sh (not a symlink:
  // node renames its own comm, and /bin/sleep may be a multi-call binary that
  // dispatches on argv[0]); it blocks on an empty stdin pipe, so no child.
  const keeperBin = path.join(home, 'bin', 'codex-keeper');
  fs.copyFileSync(fs.realpathSync('/bin/sh'), keeperBin);
  fs.chmodSync(keeperBin, 0o755);
  const keeperFd = fs.openSync(rollout, 'r');
  const keeper = spawn(keeperBin, ['-c', 'read x'], { stdio: ['pipe', 'ignore', 'ignore', keeperFd] });
  fs.closeSync(keeperFd);
  const holdsIt = (pid, target) => {
    try { return fs.readdirSync(`/proc/${pid}/fd`).some((f) => { try { return fs.readlinkSync(`/proc/${pid}/fd/${f}`) === target; } catch { return false; } }); }
    catch { return false; }
  };
  const t0 = Date.now();
  while (!(holdsIt(realCodex.pid, rollout) && holdsIt(wrapper.pid, rollout) && holdsIt(keeper.pid, rollout) && holdsIt(readerTail.pid, jsonl)) && Date.now() - t0 < 15000) {
    execFileSync('sleep', ['0.05']);
  }

  // wiring — the rule has one home and both sides take it from there
  const facts = fs.readFileSync(REPO + '/src/discovery-facts.js', 'utf8');
  ok(gateOf(/require\('\.\/cli-identity'\)/.test(facts)) && verdictOf(/return isCliProcess\(pid, 'claude'\)/.test(facts)),
    'WIRING: discovery-facts takes "is this pid the CLI" from the shared module (pidLooksClaude delegates)');
  ok(gateOf(/isCliProcess\(pid, 'codex'\)/.test(facts)) && !/isCodexCommandLine/.test(facts),
    'WIRING: the open-rollout scan asks the same predicate — the whole-argv codex regex is gone');

  // the PID-reuse guard, functionally
  ok(pidLooksClaude(realClaude.pid) === true,
    'pidLooksClaude: a real `<prefix>/bin/claude` process IS claude (the narrowing did not break detection)');
  ok(gateOf(holdsIt(readerTail.pid, jsonl)) && pidLooksClaude(readerTail.pid) === false,
    '…and a `tail -f <HOME>/.claude/projects/<id>.jsonl` reader is NOT — even though it holds the transcript open');
  const retiredRule = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf-8').includes('claude'); } catch { return false; } };
  ok(retiredRule(readerTail.pid) === true && retiredRule(wrapper.pid) === true,
    'NEGATIVE CONTROL: the RETIRED rule (`cmdline.includes(\'claude\')`) says YES to BOTH — a recycled lock pid on either would have read as a phantom "running" session');

  // the codex CO lines, functionally
  const open = listOpenCodexRolloutPaths({ sessionsDir: path.join(home, '.codex', 'sessions') });
  ok(verdictOf(open.includes(rollout)),
    'listOpenCodexRolloutPaths: a real codex holder of the rollout IS reported (positive control — the scan reached it)');
  ok(gateOf(holdsIt(wrapper.pid, rollout)) && !isCliProcess(wrapper.pid, 'codex'),
    'a wrapper/dtach-master that merely NAMES the codex binary in its arguments — while holding the rollout fd — is not the codex CLI, so a dead thread stops reading RUNNING');

  // ── THE NO-/proc RUNG (r3): the branch no test could reach ────────────────
  // listOpenCodexRolloutPaths has a second body for machines without /proc
  // (macOS/BSD ssh hosts). Being unreachable is how it kept TWO defects the
  // rest of B-3185 had already retired elsewhere:
  //   · the LOOSE identity — it asked lsof's COMMAND field (`/codex/.test(cmd)`
  //     = comm, matched as a substring), while the shell twin has always run
  //     `lsof -t … | vs_is_cli "$pid" codex`;
  //   · `execFileSync`, which THROWS on a non-zero exit — and `lsof +D <dir>`
  //     exits 1 whenever any file under the tree has no open instance, i.e.
  //     almost always. The catch turned that into `[]` = "no codex thread is
  //     running", so the rung could only ever degrade (B-3185's "a path that
  //     always fails is a path that was never written"). A shell never had this
  //     bug because it consumes lsof's STDOUT and ignores its status.
  // lsof exists on Linux too, so the rung is EXPORTED and driven here.
  const haveLsof = (() => { try { execFileSync('sh', ['-c', 'command -v lsof'], { stdio: 'ignore' }); return true; } catch { return false; } })();
  if (!haveLsof) console.log('  · lsof absent — the no-/proc rung legs below are vacuous here');
  const codexRoot = path.join(home, '.codex', 'sessions');
  const viaLsof = haveLsof ? listOpenRolloutPathsViaLsof(codexRoot) : [];
  // An lsof that could not answer inside the product's budget (a loaded box:
  // the 2.369.75 gate ran 74 suites on a 3,900-process machine) is UNKNOWN,
  // marked on the array — not evidence about holders. The legs below are
  // about lsof's ANSWER, so they SKIP with that evidence instead of reading a
  // timeout as "no holders" (the very degrade the product no longer commits).
  const lsofUnknown = !!(viaLsof && viaLsof.unknown);
  if (lsofUnknown) console.log(`  ⚠ SKIP: lsof could not answer within ${LSOF_BUDGET_MS} ms on this box (${viaLsof.unknown}) — the no-/proc rung legs are not evidence this round`);
  // "INSTALLED" IS NOT "ANSWERED" (2026-09-09, found by the fast tier going red
  // on an unrelated branch). Four asserts below already ask `haveLsofAnswer`,
  // but three asked `haveLsof` while still CALLING lsof — so on a busy box the
  // SKIP above announced "the no-/proc rung legs are not evidence this round"
  // and then those three ran anyway: one went RED (the pre-r3 IDENTITY control,
  // which needs lsof to REPORT something) and two passed VACUOUSLY (both assert
  // an EMPTY list, which a timed-out lsof also returns). Measured on this box:
  // 4371 processes, six lsof calls at ~22 s each against a 20 s budget ⇒ the
  // whole fast tier RED; with the budget raised to 180 s for one run, lsof
  // answers, no SKIP is printed, and all three run and pass — so they are live
  // where they can be, and silent where the suite has already said it is blind.
  const haveLsofAnswer = haveLsof && !lsofUnknown;
  ok(!haveLsofAnswer || verdictOf(viaLsof.includes(rollout)),
    'the no-/proc rung REACHES the real codex holder (positive control — an empty answer would make every assert below pass)', JSON.stringify(viaLsof));
  ok(!haveLsof || (gateOf(holdsIt(keeper.pid, rollout)) && !isCliProcess(keeper.pid, 'codex')),
    'the `codex-keeper` fixture holds the rollout open and is NOT the codex CLI (the shape the loose rule confuses)');
  // THE MEASURED FACT the status fix rests on: lsof answers correctly on STDOUT
  // and exits non-zero — the product consumes stdout and IGNORES both the exit
  // status and stderr. It deliberately does NOT assert an empty stderr: lsof
  // stats every entry in the mount table during startup (independent of `+D`)
  // and warns to stderr about any it cannot stat — a docker overlayfs mount, a
  // stale NFS handle, an autofs point — none of which is an error signal and
  // none of which the product reads. (A machine with docker overlay mounts made
  // this leg's old `!stderr.trim()` clause a false RED — 2.369.71 gate.)
  const rawLsof = haveLsof ? spawnSync('lsof', ['-Fpn', '+D', codexRoot], { encoding: 'utf-8', maxBuffer: 8 * 1024 * 1024 }) : null;
  ok(!haveLsofAnswer || (rawLsof.status !== 0 && verdictOf(rawLsof.stdout.includes(rollout))),
    '`lsof +D` reports the holder CORRECTLY on stdout and still exits non-zero (its status is not an error signal — stderr warnings about unstat-able mounts are ignored, as the product ignores them)',
    JSON.stringify({ status: rawLsof && rawLsof.status, stderrLen: rawLsof && String(rawLsof.stderr || '').length }));
  // …and the product's own reader is PROVEN indifferent to that stderr: it read
  // the same tree correctly above (viaLsof.includes(rollout)) on this very box.
  ok(!haveLsofAnswer || verdictOf(viaLsof.includes(rollout)),
    'the product reader (listOpenRolloutPathsViaLsof) returns the holder even when lsof warned on stderr — stderr is not consumed');
  // NEGATIVE CONTROL #1 — the pre-r3 EXIT-STATUS handling with the SHIPPED
  // identity: `execFileSync` throws on that status and the catch eats it.
  const preR3StatusViaLsof = (root) => {
    try {
      const output = execFileSync('lsof', ['-Fpn', '+D', root], { encoding: 'utf-8', timeout: LSOF_BUDGET_MS, maxBuffer: 8 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] });
      const set = new Set();
      let cli = false;
      for (const line of output.split('\n')) {
        if (line.startsWith('p')) { cli = isCliProcess(line.slice(1).trim(), 'codex'); continue; }
        if (!cli || !line.startsWith('n')) continue;
        const fp = line.slice(1).trim();
        if (/^rollout-.*\.jsonl(?:\.zst)?$/i.test(path.basename(fp))) set.add(fp);
      }
      return [...set];
    } catch { return []; }
  };
  ok(!haveLsofAnswer || preR3StatusViaLsof(codexRoot).length === 0,
    'NEGATIVE CONTROL: with `execFileSync` (the pre-r3 spelling) the SAME fixtures yield NOTHING — the macOS/BSD codex liveness fact was a degradation path that could only degrade');
  // NEGATIVE CONTROL #2 — the pre-r3 IDENTITY (`-Fpcn`, the `c` line,
  // `/codex/.test(cmd)`) over stdout that IS read, so the two controls isolate
  // one defect each. Driven against a tree the real CLI does not touch, so the
  // verdict is about WHO was credited, not about what was found.
  const preR3IdentityViaLsof = (root) => {
    const r = spawnSync('lsof', ['-Fpcn', '+D', root], { encoding: 'utf-8', timeout: LSOF_BUDGET_MS, maxBuffer: 8 * 1024 * 1024 });
    const set = new Set();
    let cmd = '';
    for (const line of String(r.stdout || '').split('\n')) {
      if (line.startsWith('c')) { cmd = line.slice(1); continue; }
      if (!line.startsWith('n')) continue;
      const fp = line.slice(1).trim();
      if (!/codex/.test(cmd) || !/^rollout-.*\.jsonl(?:\.zst)?$/i.test(path.basename(fp))) continue;
      set.add(fp);
    }
    return [...set];
  };
  const keeperOnlyRoot = path.join(home, 'keeper-only');
  fs.mkdirSync(keeperOnlyRoot, { recursive: true });
  const keeperRollout = path.join(keeperOnlyRoot, 'rollout-2026-09-06T11-00-00-99999999-8888-4777-8666-555555555555.jsonl');
  fs.writeFileSync(keeperRollout, '{}\n');
  const keeperFd2 = fs.openSync(keeperRollout, 'r');
  const keeper2 = spawn(keeperBin, ['-c', 'read x'], { stdio: ['pipe', 'ignore', 'ignore', keeperFd2] });
  fs.closeSync(keeperFd2);
  const t1 = Date.now();
  while (!holdsIt(keeper2.pid, keeperRollout) && Date.now() - t1 < 15000) execFileSync('sleep', ['0.05']);
  ok(!haveLsofAnswer || verdictOf(preR3IdentityViaLsof(keeperOnlyRoot).includes(keeperRollout)),
    'NEGATIVE CONTROL: the pre-r3 IDENTITY reports a rollout held ONLY by `codex-keeper` — lsof\'s COMMAND field is a substring test over comm');
  ok(!haveLsofAnswer || listOpenRolloutPathsViaLsof(keeperOnlyRoot).length === 0,
    '…and the shipped rung reports NOTHING for it: the same predicate as /proc and as the shell (a stopped thread stops reading RUNNING on macOS too)',
    JSON.stringify(haveLsof ? listOpenRolloutPathsViaLsof(keeperOnlyRoot) : []));
  ok(!haveLsofAnswer || JSON.stringify([...viaLsof].sort()) === JSON.stringify([...listOpenCodexRolloutPaths({ sessionsDir: codexRoot })].sort()),
    'PARITY: the /proc rung and the no-/proc rung return the SAME set for the same fixtures (the two bodies are one rule)',
    JSON.stringify({ lsof: viaLsof, proc: open }));

  // PARITY with the shell spelling, on the very same pids
  const shellSays = (pid, name) => {
    try { execFileSync('sh', ['-c', `${cliIdentityShellFns()}\nvs_is_cli "$1" ${name}`, 'sh', String(pid)], { timeout: 20000 }); return true; }
    catch { return false; }
  };
  const rows = [];
  for (const [label, pid] of [['real-claude', realClaude.pid], ['real-codex', realCodex.pid], ['reader-tail', readerTail.pid], ['wrapper', wrapper.pid], ['codex-keeper', keeper.pid], ['this-suite', process.pid]]) {
    for (const nm of ['claude', 'codex']) rows.push({ label, nm, js: isCliProcess(pid, nm), sh: shellSays(pid, nm) });
  }
  const bad = rows.filter((r) => r.js !== r.sh);
  ok(bad.length === 0, `PARITY: the discovery (JS) and sweep (shell) spellings agree on all ${rows.length} (pid × CLI name) pairs`, JSON.stringify(bad));
  ok(rows.filter((r) => r.sh).length === 2 && rows.filter((r) => !r.sh).length === 10,
    'the parity matrix is not vacuous: exactly the two real CLIs answer YES on both sides', JSON.stringify(rows.map((r) => [r.label, r.nm, r.sh])));

  for (const p of [realClaude, realCodex, readerTail, wrapper, keeper, keeper2]) { try { p.kill('SIGKILL'); } catch { } }
  fs.rmSync(home, { recursive: true, force: true });
} else { console.log('  · SKIP the process-identity twin: /proc absent'); }

// ── B-7e2d (主开发 r11452 / r11456): A CONVERSATION'S OWN THREAD, BY ITS PROCESS — real stand-in processes only (a `codex`
// symlink to node is the CLI by argv[0]; a node «wrapper» spawns it), the product's own walk (discovery-facts
// listOpenCodexRolloutHolders), judgement (codex-session-store ownThreadOf / ownedThreads / assembleCodexThreads) and capture
// (armCodexWitness over a stand-in clock). No real codex. ──
if (fs.existsSync('/proc/self')) {
  console.log('B-7e2d: a terminal codex conversation\'s own thread, by its process');
  const D7 = require(REPO + '/src/discovery-facts.js');
  const CS = require(REPO + '/src/codex-session-store.js');
  const WF = require(REPO + '/src/server/wrapper-files.js');   // the wrapper's birth: its sidecar read OFF the loop by the existing reader (readSidecarFacts)
  const home7 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-b7e2d-'));
  const sess7 = path.join(home7, '.codex', 'sessions'), day7 = path.join(sess7, '2026', '12', '12');
  fs.mkdirSync(day7, { recursive: true });
  fs.mkdirSync(path.join(home7, 'bin'), { recursive: true });
  const codex7 = path.join(home7, 'bin', 'codex');
  fs.symlinkSync(process.execPath, codex7);
  const FOLDER = '/work/a-folder-many-share';
  const tid = (n) => `7e2d0000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  const rp = (n) => path.join(day7, `rollout-2026-12-12T08-00-${String(n).padStart(2, '0')}-${tid(n)}.jsonl`);
  const meta = (n, kind) => ({ id: tid(n), cwd: FOLDER, timestamp: '2026-12-12T08:00:00Z', ...(kind === 'subagent' ? { thread_source: 'subagent', source: { subagent: { thread_spawn: { parent_thread_id: tid(3), depth: 1 } } } } : { source: 'cli' }) });
  const write = (n, kind = 'primary') => { fs.writeFileSync(rp(n), JSON.stringify({ type: 'session_meta', payload: meta(n, kind) }) + '\n'); return rp(n); };
  const boot7 = (() => { try { return fs.readFileSync('/proc/sys/kernel/random/boot_id', 'utf8').trim(); } catch { return ''; } })();
  const birth = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); return 'l' + s.slice(s.lastIndexOf(')') + 2).split(' ')[19]; } catch { return ''; } };
  const sleep7 = (ms) => new Promise((r) => setTimeout(r, ms));
  // a stand-in WRAPPER: once its go-file appears it opens each listed rollout and spawns a stand-in CODEX holding them (fd 3…)
  const WRAP = "const fs=require('fs'),{spawn}=require('child_process');const [go,codex,...files]=process.argv.slice(1);const t=setInterval(()=>{if(!fs.existsSync(go))return;clearInterval(t);const fds=files.map((f)=>fs.openSync(f,'r'));spawn(codex,['-e','setTimeout(()=>{},600000)'],{stdio:['ignore','ignore','ignore',...fds]});},50);setTimeout(()=>{},600000);";
  const procs7 = [];
  const wrapper = (name, files) => { const go = path.join(home7, 'go-' + name); const p = spawn(process.execPath, ['-e', WRAP, go, codex7, ...files], { stdio: 'ignore' }); procs7.push(p); return { p, go, name }; };
  const sidecarOf = async (w) => { let b = ''; for (let i = 0; i < 200 && !(b = birth(w.p.pid)); i++) await sleep7(25); const f = path.join(home7, w.name + '.json'); fs.writeFileSync(f, JSON.stringify({ pid: w.p.pid, pidStart: b, pidBoot: boot7 })); return f; };
  const walk = () => D7.listOpenCodexRolloutHolders({ sessionsDir: sess7 });
  const heldUntil = async (ids) => { const t0 = Date.now(); let h = []; while (Date.now() - t0 < 15000) { h = walk() || []; if (ids.every((t) => h.some((x) => x.threadId === t))) return h; await sleep7(50); } return h; };
  // a stand-in clock for the capture's schedule: timers run in order of their time; every try's promise chain is let settle
  const clockOf = () => { const c = { t: 0, q: [] };
    c.now = () => c.t; c.schedule = (fn, ms) => { const e = { at: c.t + ms, fn }; c.q.push(e); return { unref() { } }; };
    c.runUntil = async (T) => { for (;;) { c.q.sort((a, b) => a.at - b.at); const e = c.q[0]; if (!e || e.at > T) break; c.q.shift(); c.t = e.at; e.fn(); for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)); } c.t = Math.max(c.t, T); };
    return c; };
  try {
    // ① THE LATE ROLLOUT (tonight's shape): the capture is armed at the create; ninety seconds pass with no rollout (codex writes it
    //    at the FIRST PROMPT); then the CLI writes it and holds it — adopted at the next try, by its own process; one journal line at
    //    the minute, one at the adoption, the two ids only
    const wA = wrapper('A', [rp(1)]), sideA = await sidecarOf(wA);
    // the birth read ONCE, before the scene (the capture keeps it once found): the stand-in clock steps only on settled promises, and a
    // real file read inside a step would let the clock run past it with no timer armed (the reader itself is read in H1 below)
    const birthA0 = CS.birthOfSidecar(await WF.readSidecarFacts(home7, 'A', null));
    let cache = null; const holdersA = async () => cache || (cache = walk());   // the product keeps its walk 10 s: a stale answer here, renewed at the prompt
    const runScene = async ({ schedule, holders } = {}) => {
      const c = clockOf(), s = { backend: 'codex', mode: 'terminal' }, act = new Map([['wA', s]]), logs = [];
      let adopted = null;
      CS.armCodexWitness({ id: 'wA', session: s, activeSessions: act, wrapperOf: () => birthA0, onAdopt: (t) => { adopted = t; s.backendSessionId = t; return true; },   // F6: the adoption answers true (false = refused)
        holdersAsync: holders ? holders(c) : holdersA, log: (l) => logs.push(l), schedule: schedule ? schedule(c) : c.schedule, now: c.now });
      return { c, s, logs, got: () => adopted };
    };
    const A = await runScene();
    await A.c.runUntil(90000);
    const before = { adopted: A.got(), witness: A.s._codexWitness, waits: A.logs.filter((l) => /a minute in/.test(l)).length, why: CS.codexIdWhy(A.s) };
    if (!fs.existsSync(rp(1))) write(1);
    fs.writeFileSync(wA.go, '');
    await heldUntil([tid(1)]);
    cache = null;
    await A.c.runUntil(A.c.t + 31000);
    const adoptLines = A.logs.filter((l) => /adopted/.test(l));
    ok(before.adopted === null && before.witness === 'waiting' && before.waits === 1 && before.why === CS.CID_NOT_MATCHED && A.got() === tid(1) && A.s._codexWitness === undefined
       && adoptLines.length === 1 && adoptLines[0].includes(tid(1)) && adoptLines[0].includes('wA') && !A.logs.some((l) => l.includes(home7) || l.includes(FOLDER)),
      `B-7e2d ①: a rollout written 90 s after the create (the first prompt) is ADOPTED by the conversation's own process — the capture still armed at 90 s, ONE line at the minute, ONE at the adoption (the two ids, no name, no path); meanwhile the refusal says «not matched yet» (${JSON.stringify({ before, got: A.got(), logs: A.logs })})`);
    // RED: the release's bound — forty tries, 1.5 s apart, then nothing — over the same walk, blind until the first prompt at 90 s
    //      (A's rollout is held by now: the walk answers nothing before the clock reaches it)
    { let tries = 0; const R = await runScene({ schedule: (c) => (fn) => (tries++ < 40 ? c.schedule(fn, 1500) : null), holders: (c) => async () => (c.t >= 90000 ? walk() : []) });
      await R.c.runUntil(90000); await R.c.runUntil(R.c.t + 600000);
      ok(R.got() === null, `RED (the release's bound — forty tries 1.5 s apart, then nothing): the same conversation never learns its id (${tries} tries)`); }
    // ② TWO CONVERSATIONS AND A STRANGER IN ONE FOLDER, a sub-agent's rollout and a CLI holding two of its own: each adopts ITS OWN
    write(2); write(3); write(4, 'subagent'); write(5); write(6); write(7);
    const wB = wrapper('B', [rp(2)]), wC = wrapper('C', [rp(3), rp(4)]), wE = wrapper('E', [rp(5), rp(6)]);
    const sideB = await sidecarOf(wB), sideC = await sidecarOf(wC), sideE = await sidecarOf(wE);
    for (const w of [wB, wC, wE]) fs.writeFileSync(w.go, '');
    const sfd = fs.openSync(rp(7), 'r'); const stranger = spawn(codex7, ['-e', 'setTimeout(()=>{},600000)'], { stdio: ['ignore', 'ignore', 'ignore', sfd] }); fs.closeSync(sfd); procs7.push(stranger);
    const H = await heldUntil([tid(1), tid(2), tid(3), tid(4), tid(5), tid(6), tid(7)]);
    const birth7 = async (name) => CS.birthOfSidecar(await WF.readSidecarFacts(home7, name, null));   // off the loop (主开发 r11466), the existing reader
    const bA = await birth7('A'), bB = await birth7('B'), bC = await birth7('C'), bE = await birth7('E');
    ok(!!bA && bA.pid === wA.p.pid && /^l\d+$/.test(bA.start) && bA.boot === boot7 && [sideA, sideB, sideC, sideE].every((f) => fs.existsSync(f)), 'B-7e2d (H1): the wrapper\'s birth comes from its own sidecar through the existing off-loop reader (src/server/wrapper-files.js readSidecarFacts): its number, its start token, its boot');
    const v = { A: CS.ownThreadOf(bA, H), B: CS.ownThreadOf(bB, H), C: CS.ownThreadOf(bC, H), E: CS.ownThreadOf(bE, H) };
    const kinds = Object.fromEntries(H.map((h) => [h.threadId.slice(-1), h.kind]));
    ok(v.A.threadId === tid(1) && v.B.threadId === tid(2) && v.C.threadId === tid(3) && !v.E.threadId && JSON.stringify((v.E.ambiguous || []).sort()) === JSON.stringify([tid(5), tid(6)])
       && kinds['4'] === 'subagent' && kinds['7'] === 'primary' && !Object.values(v).some((x) => x.threadId === tid(7)),
      `B-7e2d ②: two conversations and a stranger in ONE folder — each adopts the thread its OWN process holds (A, B); beside a sub-agent's rollout the one that is no sub-agent's by its own head (C); a CLI holding two of its own adopts NOTHING (E: which is the conversation's cannot be told); the stranger's thread is nobody's (${JSON.stringify({ v, kinds })})`);
    ok(H.every((h) => h.boot === boot7 && /^l\d+$/.test(h.start) && Array.isArray(h.chain) && h.chain.length >= 1 && h.chain.every((a) => /^l\d+$/.test(a.start))) && D7.listOpenCodexRolloutPaths({ sessionsDir: sess7 }).length === new Set(H.map((h) => h.path)).size,
      'B-7e2d (H1, H10): every holder carries its identity (the birth token, the boot) and its ancestors with theirs — the walk holds exactly the rollouts the open-rollout walk holds (one predicate, one filter)');
    // H1 (主开发 r11466): THE IDENTITY BRACKETS THE FACT — a holder whose start differs between the read BEFORE its fd links and the
    //    read AFTER carries no row (a number that changed hands between the reads never carries another process's rollout)
    const victim = H.find((h) => h.threadId === tid(2)).pid;
    const realStat = (pid) => { try { const s = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const r = s.slice(s.lastIndexOf(')') + 2).split(' '); return r[19] ? { ppid: Number(r[1]) || 0, start: 'l' + r[19] } : null; } catch { return null; } };
    const flipper = () => { const seen = new Map(); const f = (pid) => { const st = realStat(pid); if (Number(pid) !== victim || !st) return st; const k = (seen.get(Number(pid)) || 0) + 1; seen.set(Number(pid), k); return k === 2 ? { ...st, start: 'l' + (Number(st.start.slice(1)) + 7) } : st; }; f.seen = seen; return f; };
    const flipA = flipper(), Hb = D7.listOpenCodexRolloutHolders({ sessionsDir: sess7, statOf: flipA });
    const dfSrc = fs.readFileSync(REPO + '/src/discovery-facts.js', 'utf8');
    const cut7 = (src, from, end) => { const a = src.indexOf(from), b = src.indexOf(end, a); return src.slice(a, b + end.length); };
    const holdersSrc = (src) => cut7(src, 'function walkCodexRolloutFds(', '\n  return true;\n}\n') + cut7(src, 'const HOLDER_HEAD_BYTES = ', '\n  return out;\n}\n');
    const PIreq = (id) => (id === './proc-identity' ? require(REPO + '/src/proc-identity.js') : require(id));
    const liftHolders = (src, tidOf = D7.codexThreadIdOf) => new Function('fs', 'path', 'require', 'isCliProcess', 'readHeadText', 'classifyCodexThread', 'codexThreadIdOf', 'CODEX_ROLLOUT_RE', 'isCodexId', holdersSrc(src) + '\nreturn listOpenCodexRolloutHolders;')(fs, path, PIreq, D7.isCliProcess, D7.readHeadText, D7.classifyCodexThread, tidOf, D7.CODEX_ROLLOUT_RE, D7.isCodexId);
    const unbracketed = liftHolders(dfSrc.replace('      if (!me || me.start !== first.start) return;\n', '      if (!me) return;\n'));
    const flipB = flipper(), Hr = unbracketed({ sessionsDir: sess7, statOf: flipB });
    ok(flipA.seen.get(victim) === 2 && !Hb.some((h) => h.pid === victim) && Hb.some((h) => h.threadId === tid(3)) && Hr.some((h) => h.pid === victim && h.threadId === tid(2)),
      `B-7e2d (H1, 主开发 r11466): the holder's identity brackets its open files — a start that differs between the read before its fd links and the read after drops that process's rows (B's), the others stand; RED (the start read only after): the row stands under a number that changed hands (${JSON.stringify({ reads: flipA.seen.get(victim), kept: Hb.length, red: Hr.filter((h) => h.pid === victim).length })})`);
    // H1: A REUSED NUMBER ADOPTS NOTHING — the wrapper's pid with another start
    const forged = { ...bB, start: 'l' + (Number(bB.start.slice(1)) + 1) };
    const csSrc = fs.readFileSync(REPO + '/src/codex-session-store.js', 'utf8');
    // B-7e2d (主开发 r14696): ownThreadOf MOVED to src/discovery-facts.js (the hub's witness and the device's op judge with the ONE
    // function) — lifted from there; the store keeps no copy (D1 below)
    const liftOwn = (src) => new Function(src.slice(src.indexOf('const birthTicks = '), src.indexOf("/** B-7e2d (主开发 r14696): THE DEVICE's ANSWER")) + '\nreturn ownThreadOf;')();
    const pidOnly = liftOwn(dfSrc.replace('&& a.start === w.start)', ')'));
    ok(!CS.ownThreadOf(forged, H).threadId && pidOnly(forged, H).threadId === tid(2), 'B-7e2d (H1): a wrapper\'s number with another start adopts NOTHING — RED (a lineage by the number alone): the forged record takes B\'s thread');
    const anyKind = liftOwn(dfSrc.replace("mine.filter((h) => h.kind === 'primary')", 'mine.filter((h) => true)'));
    ok(JSON.stringify((anyKind(bC, H).ambiguous || []).sort()) === JSON.stringify([tid(3), tid(4)]), 'B-7e2d (H2): RED (the kind not read): C\'s sub-agent rollout cannot be told from its own — nothing adopted, though its own head says which');
    // RED: the release's folder-and-time picker (src/codex-thread-pick.js pickCodexThreadCandidate, lifted and run) gives A a NEIGHBOUR's thread
    const ctp = fs.readFileSync(REPO + '/src/codex-thread-pick.js', 'utf8');
    const pickSrc = ctp.slice(ctp.indexOf('function normalizeComparablePath(pathLib, value) {'), ctp.indexOf('module.exports = {'));
    const listing = [1, 2, 3, 5, 6, 7].map((n) => ({ backendSessionId: tid(n), sessionId: tid(n), cwd: FOLDER, startedAt: n === 1 ? 90000 : 1000 + n }));
    const pick = new Function('listCodexThreads', 'spawnOf', pickSrc + '\nreturn pickCodexThreadCandidate;')(() => listing, () => ({ threadBaseline() { } }));
    const picked = pick({ activeSessions: new Map(), webuiSessionId: 'wA', cwd: FOLDER, createdAt: 1, baselineThreadIds: null, pathLib: path });
    ok(!!picked && picked.backendSessionId !== tid(1), `RED (the release's picker, by folder and time): conversation A, created first in a folder many share, is given ${picked && picked.backendSessionId} — a neighbour's thread, never its own`);
    // ③ THE OPEN THREAD OF A HUB CONVERSATION IS NEVER «EXTERNAL» — before its id is known the listing emits no row for it (F1: the
    //    roster's row is the conversation's one row); the stranger's still reads external
    const metas = [2, 7].map((n) => ({ threadId: tid(n), cwd: FOLDER, updatedAt: 1000 + n, name: 'thread ' + n, agentKind: 'primary' }));
    const live = new Map([['wB', { backend: 'codex', mode: 'terminal', name: 'B', _ownWrapper: bB }]]);
    const open = new Set(H.map((h) => h.threadId));
    const rows = CS.assembleCodexThreads({ metas, mergedThreadIds: [] }, { activeSessions: live, openThreadIds: open, owned: CS.ownedThreads(live, H) });
    const rowOf = (rs, n) => rs.find((r) => r.backendSessionId === tid(n)) || {};
    ok(!rows.some((r) => r.backendSessionId === tid(2)) && rowOf(rows, 7).status === 'external',
      `B-7e2d ③ (F1, 主开发 r11503): the thread B's own process holds emits NO listing row before B's id is known — never an External twin, never a second row; the stranger's reads external (${JSON.stringify(rows.map((r) => [r.backendSessionId.slice(-1), r.status, r.webuiId]))})`);
    const rows0 = CS.assembleCodexThreads({ metas, mergedThreadIds: [] }, { activeSessions: live, openThreadIds: open });
    ok(rowOf(rows0, 2).status === 'external', 'RED (the release\'s listing, no witness): conversation B\'s own open thread is drawn EXTERNAL — the conversation «stands twice»');
    const why = (s) => CS.codexIdWhy(s);
    const ar = fs.readFileSync(REPO + '/src/agent-routes.js', 'utf8'), wc = fs.readFileSync(REPO + '/src/ws-create.js', 'utf8');
    // ── 主开发 r11503, THE FOLLOW (F1–F8) ──
    // F1 (MUST) ON THE PAGE: the roster's row of conversation B (keyed by its window — no thread id yet) and the listing's rows through the
    //    page's REAL merge (src/lib/sidebar.js _merge, lifted): ONE row, the conversation's, its window its own. RED: the unit's listing
    //    (B's own thread drawn «live» with B's window) — two rows, the listing's twin with no window (a press on it attaches nothing)
    const sbSrc = fs.readFileSync(REPO + '/src/lib/sidebar.js', 'utf8'), CALLED = PIreq(REPO + '/src/session-name.js');   // (row B-333c: what a row is called, which the merge asks)
    const mergeSrc = sbSrc.slice(sbSrc.indexOf('  _merge() {'), sbSrc.indexOf('\n    this._allSessions = unified;\n  }\n') + '\n    this._allSessions = unified;\n  }\n'.length);
    const Merge = new Function('getSessionKey', 'liveSessionFacts', 'accountBound', 'isSignInRow', 'namedRow', 'rowTitle', `return class { ${mergeSrc} }`)((s) => `${s.backend || 'claude'}:${s.backendSessionId || s.sessionId}`, () => ({}), () => false, () => false, CALLED.namedRow, CALLED.rowTitle);
    const rosterB = [{ id: 'wB', backend: 'codex', backendSessionId: null, claudeSessionId: null, name: 'B', mode: 'terminal', cwd: FOLDER, createdAt: 1 }];
    const merged = (listingRows) => { const m = new Merge(); m._systemSessions = listingRows; m._webuiSessions = rosterB; m._merge(); return m._allSessions; };
    // the unit's listing row of B's own thread: its `active` was the owner's { id, session } — the same row an adopted conversation's thread gets
    const unitRow = rowOf(CS.assembleCodexThreads({ metas, mergedThreadIds: [] }, { activeSessions: new Map([['wB', { ...live.get('wB'), backendSessionId: tid(2) }]]), openThreadIds: open }), 2);
    const pageNow = merged(rows);
    const pageUnit = merged([unitRow, rowOf(rows, 7)]);
    const ofB = (list) => list.filter((r) => r.webuiId === 'wB' || r.backendSessionId === tid(2));
    ok(unitRow.status === 'live' && unitRow.webuiId === 'wB' && ofB(pageNow).length === 1 && ofB(pageNow)[0].webuiId === 'wB' && ofB(pageUnit).length === 2 && ofB(pageUnit).some((r) => r.backendSessionId === tid(2) && !r.webuiId),
      `B-7e2d F1 (MUST, 主开发 r11503): through the page's own merge conversation B is ONE row, its own window — RED (the unit's listing): two rows, the twin opening nothing (${JSON.stringify({ now: ofB(pageNow).map((r) => [r.webuiId, r.backendSessionId && r.backendSessionId.slice(-1)]), unit: ofB(pageUnit).map((r) => [r.webuiId, r.backendSessionId && r.backendSessionId.slice(-1)]) })})`);
    // F2 (MUST) THE SENTENCE TRUE WHERE IT IS REACHED: a conversation on another machine is told no restart's promise; the restart sentence
    //    names no «Terminate and Resume». RED: the unit's words (another machine told «a hub restart matches it again»)
    const liftWhy = (src) => new Function(src.slice(src.indexOf('const CID_NOT_MATCHED = '), src.indexOf('\n}\n', src.indexOf('function codexIdWhy(')) + 3) + '\nreturn codexIdWhy;')();
    const unitWhy = liftWhy(csSrc.replace("  if (session.host && session._codexCaptureEnded) return CID_ELSEWHERE;   // F2: another machine — nothing on this hub reaches its file; S2 (主开发 r11625): said once its picker ENDED (while it tries — a shared home can match — «not matched yet»)\n", ''));
    ok(why({ backend: 'codex', mode: 'terminal', host: 'h1', _codexCaptureEnded: true }) === CS.CID_ELSEWHERE && why({ backend: 'codex', mode: 'terminal', host: 'h1', _codexPicking: true }) === CS.CID_NOT_MATCHED
       && !/restart|Terminate|Resume/.test(CS.CID_ELSEWHERE) && !/Terminate|Resume/.test(CS.CID_NOT_MATCHABLE) && /restart/.test(unitWhy({ backend: 'codex', mode: 'terminal', host: 'h1', _codexCaptureEnded: true }) || ''),
      'B-7e2d F2 (MUST): a terminal conversation on another machine is told this hub cannot match it (and what does: chat mode names its id) — never a restart, which skips it; RED (the unit): «a hub restart matches it again» told there');
    // F3 THE RESTORE ARMS THE SAME WITNESS: src/server/boot-restore.js's own recapture (lifted, its adoption body with it) over a restored
    //    local terminal conversation with no id — armed, not the picker; its rollout written a minute after the restart is ADOPTED by its
    //    own process, the record written and the roster told. RED: the release's five tries (the witness taken out) — never adopted
    const brSrc = fs.readFileSync(REPO + '/src/server/boot-restore.js', 'utf8');
    const recapSrc = brSrc.slice(brSrc.indexOf("  // B-7e2d (主开发 r11503): ONE adoption body for the restore's two roads"), brSrc.indexOf('\n  return recaptureIds;\n}\nconst recaptureIds = idRecapture();\n'));
    const NAMES_OF = require(REPO + '/src/server/called.js');   // what a conversation is called: its one writer, which both adoption bodies name at their files' heads (row B-333c)
    const STANDS = { current: () => ({ firstId() { }, follows() { } }) };   // (what a terminal was left out of goes over to its first id: test-codex-front ⑧; asked before the id is set: F4, below)
    const liftRestore = (src, deps) => new Function('activeSessions', 'writeSessionMeta', 'readSessionMeta', 'broadcastActiveSessions', 'pickCodexThreadCandidate', 'path', 'BUFFERS_DIR', 'require', 'setTimeout', 'patchSessionMeta', 'CALLED', src + '\nreturn { recaptureIds, adoptRestoredThread };')(
      deps.act, deps.write, () => ({}), deps.bcast, deps.pick, path, home7, deps.req, deps.setTimeout || setTimeout, null, NAMES_OF);   // the train's form: patchSessionMeta (r10208) — none here, so the one-read write the restore keeps for a caller with no patch
    write(9);   // the rollout exists on disk; its CLI holds it only after the restart's first prompt (go)
    const wR = wrapper('R', [rp(9)]); await sidecarOf(wR);
    const restoreScene = async (src) => {
      const c = clockOf(), logs = [], writes = [], picks = [];
      let bc = 0, holdersCache = null;
      const sR = { backend: 'codex', mode: 'terminal', sockName: 'sR', socketPath: null, cwd: FOLDER, createdAt: 1, name: 'R' };
      const act = new Map([['R', sR]]);
      const CSshim = { ...CS, armCodexWitness: (o) => CS.armCodexWitness({ ...o, holdersAsync: async () => holdersCache || (holdersCache = walk()), schedule: c.schedule, now: c.now, log: (l) => logs.push(l) }) };
      const req = (id) => (id === '../codex-session-store' ? CSshim : id === './wrapper-files.js' ? WF : id === './sent-record.js' ? { adoptFor() { } } : id === './window-standing.js' ? STANDS : id === '../watch-door.js' ? require(REPO + '/src/watch-door.js') : require(id));
      const R = liftRestore(src, { act, write: (sock, rec) => writes.push([sock, rec.backendSessionId]), bcast: () => { bc++; }, pick: () => { picks.push(1); return null; }, req, setTimeout: (fn) => { fn(); return 0; } });
      R.recaptureIds(5, 'R');
      for (let i = 0; i < 40 && !sR._ownWrapper && !picks.length; i++) { await c.runUntil(c.t + 2000); await sleep7(25); }   // its birth read once, off the loop (the real reader)
      await c.runUntil(60000);
      const before = { id: sR.backendSessionId || null, why: CS.codexIdWhy(sR) };
      return { c, sR, logs, writes, picks, bcast: () => bc, before, refresh: () => { holdersCache = null; } };
    };
    const RS = await restoreScene(recapSrc);
    fs.writeFileSync(wR.go, '');
    await heldUntil([tid(9)]);
    RS.refresh(); await RS.c.runUntil(RS.c.t + 31000);
    ok(RS.picks.length === 0 && RS.before.id === null && RS.before.why === CS.CID_NOT_MATCHED && RS.sR.backendSessionId === tid(9) && JSON.stringify(RS.writes) === JSON.stringify([['sR', tid(9)]]) && RS.bcast() === 1,
      `B-7e2d F3: at the restore a local terminal conversation with no id is ARMED with its own process's witness (no try of the picker), told «not matched yet» meanwhile; its rollout written a minute after the restart is adopted — the record written, the roster told (${JSON.stringify({ before: RS.before, id: RS.sR.backendSessionId, writes: RS.writes, picks: RS.picks.length })})`);
    const fiveTries = recapSrc.slice(0, recapSrc.indexOf('        if (!byPicker && CS.captureRoadOf(')) + recapSrc.slice(recapSrc.indexOf('          continue;\n        }\n', recapSrc.indexOf('        if (!byPicker && CS.captureRoadOf(')) + '          continue;\n        }\n'.length);
    const RR = await restoreScene(fiveTries);
    RR.refresh(); await RR.c.runUntil(RR.c.t + 600000);
    ok(RR.picks.length === 5 && !RR.sR.backendSessionId && RR.sR._codexCaptureEnded === true, `RED (the release's five tries at the restore): the picker tried ${RR.picks.length} times and stopped; the conversation never learns its id`);
    // F4 ONE THREAD, ONE CONVERSATION: the adoption body (the create's, src/ws-create.js adoptCodexThread, lifted and driven) writes the
    //    record whole, files the early sends, clears the picker's mark and tells the roster — and REFUSES a thread another live conversation
    //    holds, said by ids; the restore's body refuses it too; the picker skips a thread another waiting conversation's own process holds
    const wcSrc = fs.readFileSync(REPO + '/src/ws-create.js', 'utf8');
    const adoptSrc = wcSrc.slice(wcSrc.indexOf('          const adoptCodexThread = (threadId, matched) => {'), wcSrc.indexOf('\n          };\n', wcSrc.indexOf('          const adoptCodexThread = (threadId, matched) => {')) + '\n          };\n'.length);
    const adoptScene = (act, sess, sid) => { const out = { writes: [], bcast: 0, filed: 0, first: [], follows: [], lines: [] };
      const fn = new Function('session', 'id', 'sockName', 'sessionMode', 'activeSessions', 'writeSessionMeta', 'readSessionMeta', 'broadcastActiveSessions', 'require', 'console', 'CALLED', adoptSrc + '\nreturn adoptCodexThread;')(
        sess, sid, 'sock-' + sid, 'terminal', act, (s, rec, o) => out.writes.push([s, rec.backendSessionId, rec.webuiSessionId, rec.mode, !!(o && o.whole)]), () => ({}), () => { out.bcast++; },
        (m) => (m === './server/sent-record.js' ? { adoptFor() { out.filed++; } } : m === './server/window-standing.js' ? { current: () => ({ firstId: (w, x, t) => out.first.push([w, t, x.backendSessionId || null]), follows: (w, x) => out.follows.push([w, x.backendSessionId || null]) }) } : require(m)), { log: (l) => out.lines.push(l) }, NAMES_OF);
      return { fn, out }; };
    const s1 = { backend: 'codex', mode: 'terminal', _codexPicking: true, createdAt: 1, name: 'one' }, sOther = { backend: 'codex', mode: 'terminal', backendSessionId: 'T-HELD' };
    const act4 = new Map([['w1', s1], ['w2', sOther]]);
    const A1 = adoptScene(act4, s1, 'w1'), ok1 = A1.fn('T-NEW', { name: 'its first prompt', cwd: FOLDER });
    const s3 = { backend: 'codex', mode: 'terminal' }; act4.set('w3', s3);
    const A3 = adoptScene(act4, s3, 'w3'), ok3 = A3.fn('T-HELD', null);
    const restoreRefuse = liftRestore(recapSrc, { act: act4, write: () => { }, bcast: () => { }, pick: () => null, req: (id) => (id === './sent-record.js' ? { adoptFor() { } } : id === './window-standing.js' ? STANDS : require(id)) }).adoptRestoredThread('w3', s3, 'T-HELD', null);
    const s9 = { backend: 'codex', mode: 'terminal' }, first9 = [], follows9 = [], ok9 = liftRestore(recapSrc, { act: new Map([['w9', s9]]), write: () => { }, bcast: () => { }, pick: () => null, req: (id) => (id === './sent-record.js' ? { adoptFor() { } } : id === './window-standing.js' ? { current: () => ({ firstId: (w, x, t) => first9.push([w, t, x.backendSessionId || null]), follows: (w, x) => follows9.push([w, x.backendSessionId || null]) }) } : require(id)) }).adoptRestoredThread('w9', s9, 'T-9', null);
    ok(ok1 === true && s1.backendSessionId === 'T-NEW' && s1.name === 'its first prompt' && !('_codexPicking' in s1) && JSON.stringify(A1.out.writes) === JSON.stringify([['sock-w1', 'T-NEW', 'w1', 'terminal', true]]) && A1.out.bcast === 1 && A1.out.filed === 1 && JSON.stringify([A1.out.first, A3.out.first]) === JSON.stringify([[['w1', 'T-NEW', null]], []]) && ok9 === true && s9.backendSessionId === 'T-9' && JSON.stringify(first9) === JSON.stringify([['w9', 'T-9', null]]) && JSON.stringify([A1.out.follows, A3.out.follows, follows9]) === JSON.stringify([[['w1', 'T-NEW']], [], [['w9', 'T-9']]])
       && ok3 === false && !s3.backendSessionId && A3.out.writes.length === 0 && A3.out.bcast === 0 && A3.out.lines.length === 1 && A3.out.lines[0].includes('T-HELD') && A3.out.lines[0].includes('w2') && restoreRefuse === false,
      `B-7e2d F4 + the adoption body: adopted — the record written whole (its id, its window, its mode), the early sends filed, the picker's mark cleared, the roster told once, and what its terminal was left out of asked for BEFORE it answers to that id, by either body, and from then on the window is followed, once, with that id (row B-9a0f); a thread ANOTHER live conversation holds is refused by both bodies, one journal line by ids, nothing written (${JSON.stringify({ A1: A1.out, A3: A3.out })})`);
    const pickF4 = (owned) => new Function('listCodexThreads', 'spawnOf', 'require', pickSrc + '\nreturn pickCodexThreadCandidate;')(() => [{ backendSessionId: 'T-OWNED', sessionId: 'T-OWNED', cwd: FOLDER, startedAt: 1001 }, { backendSessionId: 'T-FREE', sessionId: 'T-FREE', cwd: FOLDER, startedAt: 5000 }],
      () => ({ threadBaseline() { } }), (m) => (m === './codex-session-store' ? { ownedThreadIds: () => new Set(owned) } : require(m)))({ activeSessions: new Map(), webuiSessionId: 'wY', cwd: FOLDER, createdAt: 1, baselineThreadIds: null, pathLib: path });
    ok((pickF4(['T-OWNED']) || {}).backendSessionId === 'T-FREE' && (pickF4([]) || {}).backendSessionId === 'T-OWNED',
      'B-7e2d F4: the picker never takes a thread another waiting conversation\'s own process holds — RED (no such skip): it takes it (the closest in time)');
    // row B-9a0f: A WINDOW THAT WAS NOBODY AS THE HUB STARTED WAITS FOR NO FIRST ID: it had one, and what its program runs now is asked by that law. Beside it one that never had an id, which is armed
    const armedOf = (src) => { const armed = [], sess = (more) => ({ backend: 'codex', mode: 'terminal', createdAt: 1, ...more }), act = new Map([['nobody', sess({ _nobody: { was: 'T-A', named: 'T-OLD', left: true, why: 'older' } })], ['fresh', sess({})]]);
      liftRestore(src, { act, write: () => { }, bcast: () => { }, pick: () => null, req: (id) => (id === '../codex-session-store' ? { ...CS, captureRoadOf: () => 'witness', armCodexWitness: (o) => { armed.push(o.id); return true; } } : id === './window-standing.js' ? STANDS : require(/^\.\.?\//.test(id) ? path.join(REPO, 'src/server', id) : id)) }).recaptureIds(1); return armed; };   // (what it asks by its own place is found from there)
    const NOBODY_LINE = recapSrc.split('\n').filter((l) => l.startsWith('        if (s._nobody) continue;')), armedNow = armedOf(recapSrc), armedRed = NOBODY_LINE.length === 1 ? armedOf(recapSrc.replace(NOBODY_LINE[0] + '\n', '')) : [];
    ok(JSON.stringify(armedNow) === JSON.stringify(['fresh']) && JSON.stringify(armedRed) === JSON.stringify(['nobody', 'fresh']), `a terminal that was nobody as the hub started is armed for no first id (RED: it is, and would take the older conversation in front for its own): ${JSON.stringify({ armedNow, armedRed })}`);
    // F5 A HEAD IS READ ONCE FOR THE LIFE OF ITS HOLDER: two walks, the second reads no head; RED (the head read at every walk)
    const countHeads = (src) => { let n = 0; const f = new Function('fs', 'path', 'require', 'isCliProcess', 'readHeadText', 'classifyCodexThread', 'codexThreadIdOf', 'CODEX_ROLLOUT_RE', 'isCodexId', holdersSrc(src) + '\nreturn listOpenCodexRolloutHolders;')(fs, path, PIreq, D7.isCliProcess, (fp, b) => { n++; return D7.readHeadText(fp, b); }, D7.classifyCodexThread, D7.codexThreadIdOf, D7.CODEX_ROLLOUT_RE, D7.isCodexId);
      const a = f({ sessionsDir: sess7 }), first = n; const b = f({ sessionsDir: sess7 }); return { first, second: n - first, same: JSON.stringify(a.map((h) => [h.threadId, h.kind]).sort()) === JSON.stringify(b.map((h) => [h.threadId, h.kind]).sort()) }; };
    const heads = countHeads(dfSrc), headsRed = countHeads(dfSrc.replace("    if (kept.has(key)) { seen.set(key, kept.get(key)); return kept.get(key); }\n", ''));
    ok(heads.first >= 7 && heads.second === 0 && heads.same && headsRed.second === headsRed.first, `B-7e2d F5: a rollout's head is read once for the life of its holder — the second walk reads none, its answer the same (${JSON.stringify(heads)}); RED (the head at every walk): ${JSON.stringify(headsRed)}`);
    // F7 A HOP BEGAN NO LATER THAN THE PROCESS UNDER IT: a stranger's parent number read as a YOUNGER process under B's wrapper (a number
    //    reused between the reads) ends the chain there — the stranger's thread is never B's; RED (no comparison): it passes through B's wrapper
    const S7 = H.find((h) => h.threadId === tid(7)).pid, X7 = 4194300;
    const young = (pid) => { if (Number(pid) === S7) { const st = realStat(pid); return st && { ...st, ppid: X7 }; } if (Number(pid) === X7) { const sS = realStat(S7); return sS && { ppid: wB.p.pid, start: 'l' + (Number(sS.start.slice(1)) + 50) }; } return realStat(pid); };
    const Hy = liftHolders(dfSrc)({ sessionsDir: sess7, statOf: young }), HyRed = liftHolders(dfSrc.replace("        if (!st || Number(st.start.slice(1)) > Number(String(under).slice(1))) break;\n", '        if (!st) break;\n'))({ sessionsDir: sess7, statOf: young });
    const chain7 = (hs) => (hs.find((h) => h.threadId === tid(7)) || {}).chain || null;
    ok(Array.isArray(chain7(Hy)) && chain7(Hy).length === 0 && CS.ownThreadOf(bB, Hy).threadId === tid(2) && chain7(HyRed).some((a) => a.pid === wB.p.pid) && !!CS.ownThreadOf(bB, HyRed).ambiguous,
      `B-7e2d F7: a parent younger than its child ends the chain — the stranger's thread is nobody's, B keeps its own; RED (no comparison): the chain passes through B's wrapper and B's own thread can no longer be told (${JSON.stringify({ chain: chain7(Hy), red: (chain7(HyRed) || []).length })})`);
    // F6 + THE CAPTURE's LIFE: a thrown adoption keeps the capture armed (said once by its name, never its message) and the next try adopts;
    //    a refused thread is not asked again; the capture ends when the conversation leaves the live list; THE PACE; THE ROAD (driven)
    const W6 = { pid: 4242, start: 'l100', boot: 'b6' }, H6 = [{ threadId: 'T6', pid: 4243, start: 'l200', boot: 'b6', chain: [{ pid: 4242, start: 'l100' }], kind: 'primary' }];
    const lifeScene = (onAdopt, { leave = false } = {}) => { const c = clockOf(), s = { backend: 'codex', mode: 'terminal' }, act = new Map([['w6', s]]), logs = [];
      CS.armCodexWitness({ id: 'w6', session: s, activeSessions: act, wrapperOf: () => W6, onAdopt: (tt) => onAdopt(tt, s), holdersAsync: async () => H6, log: (l) => logs.push(l), schedule: c.schedule, now: c.now });
      return { c, s, act, logs }; };
    let throws = 1;
    const L6 = lifeScene((tt, s) => { if (throws-- > 0) throw new Error('EACCES: /home/someone/secret path'); s.backendSessionId = tt; return true; });
    await L6.c.runUntil(2000); const mid = { witness: L6.s._codexWitness, logs: L6.logs.slice() }; await L6.c.runUntil(10000);
    let asked = 0; const LR = lifeScene(() => { asked++; return false; }); await LR.c.runUntil(600000);
    const LL = lifeScene(() => false); await LL.c.runUntil(4000); LL.act.delete('w6'); await LL.c.runUntil(60000);
    const D = [0, 14, 15, 44, 45, 400].map((k) => CS.witnessDelay(k));
    ok(mid.witness === 'waiting' && mid.logs.length === 1 && /adoption failed \(Error\)/.test(mid.logs[0]) && !mid.logs[0].includes('secret') && L6.s.backendSessionId === 'T6' && L6.logs.filter((l) => /adopted/.test(l)).length === 1
       && asked === 1 && LR.s._codexWitness === 'waiting' && LL.c.q.length === 0 && LL.s._codexWitness === undefined && JSON.stringify(D) === JSON.stringify([2000, 2000, 5000, 5000, 30000, 30000])
       && CS.captureRoadOf({ mode: 'chat' }) === null && CS.captureRoadOf({ mode: 'terminal', host: 'h1' }) === 'picker' && CS.captureRoadOf({ mode: 'terminal' }) === 'witness' && CS.captureRoadOf({ mode: 'terminal', backendSessionId: 'x' }) === null,
      `B-7e2d F6 + the capture's life: a thrown adoption keeps it armed, said once by its name (no message, no path), the next try adopts; a refused thread asked once; it ends when the conversation leaves the live list (no timer left); the pace 2 s → 5 s → 30 s; THE ROAD, driven: chat none, another machine the picker, a local terminal the witness (${JSON.stringify({ mid, asked, D })})`);
    // THE WORKER's OP on the main thread answers «not known» (null), never the walk on the loop
    const TW7 = require(REPO + '/src/transcript-worker.js');
    ok(TW7.runOp('codexRolloutHolders', {}).result === null, 'B-7e2d: the transcript worker\'s codexRolloutHolders op on the main thread answers null (not known) — the holders walk never runs on the loop');
    // THE HOUR-LATE FIRST PROMPT: the capture still armed after an hour, adopted at the next try once the CLI holds its rollout
    write(11); const wH = wrapper('H', [rp(11)]); await sidecarOf(wH);
    const birthH = CS.birthOfSidecar(await WF.readSidecarFacts(home7, 'H', null));
    { const c = clockOf(), s = { backend: 'codex', mode: 'terminal' }, act = new Map([['wH', s]]); let cacheH = null, got = null;
      CS.armCodexWitness({ id: 'wH', session: s, activeSessions: act, wrapperOf: () => birthH, onAdopt: (tt) => { got = tt; s.backendSessionId = tt; return true; }, holdersAsync: async () => cacheH || (cacheH = walk()), log: () => { }, schedule: c.schedule, now: c.now });
      await c.runUntil(3600000); const armed = s._codexWitness;
      fs.writeFileSync(wH.go, ''); await heldUntil([tid(11)]); cacheH = null; await c.runUntil(c.t + 31000);
      ok(armed === 'waiting' && got === tid(11), `B-7e2d: a first prompt AN HOUR after the create — still armed at the hour, adopted at the next try (${JSON.stringify({ armed, got })})`); }
    // ── 主开发 r11625, THE SECOND FOLLOW (M1, S2 to S7) ──
    // M1: A SIDECAR THAT IS THERE AND RECORDS NO BIRTH (a wrapper older than the birth's record) — at the restore the release's road runs
    //    at once: the picker's five tries, «not matched yet» while they try, the true way out once spent; the sidecar read by its id alone
    //    (S3: no socket path). RED (30427c9c6: the birth alone asked): the witness waits for ever — no try, «not matched yet» for good
    fs.writeFileSync(path.join(home7, 'N.json'), JSON.stringify({ pid: 4242, streaming: false }));
    const noBirthScene = async (src) => { const c = clockOf(), q = [], picks = [], paths = [];
      const sN = { backend: 'codex', mode: 'terminal', sockName: 'sN', socketPath: path.join(home7, 'no-such.sock'), cwd: FOLDER, createdAt: 1, name: 'N' }, act = new Map([['N', sN]]);
      const CSshim = { ...CS, armCodexWitness: (o) => CS.armCodexWitness({ ...o, holdersAsync: async () => [], schedule: c.schedule, now: c.now, log: () => { } }) };
      const req = (m) => (m === '../codex-session-store' ? CSshim : m === './wrapper-files.js' ? { readSidecarFacts: (b, i, sp) => { paths.push(sp); return WF.readSidecarFacts(b, i, sp); } } : m === './sent-record.js' ? { adoptFor() { } } : m === './window-standing.js' ? STANDS : m === '../watch-door.js' ? require(REPO + '/src/watch-door.js') : require(m));
      const R = liftRestore(src, { act, write: () => { }, bcast: () => { }, pick: () => { picks.push(CS.codexIdWhy(sN)); return null; }, req, setTimeout: (fn) => { q.push(fn); return 0; } });
      R.recaptureIds(5, 'N');
      for (let i = 0; i < 40 && !picks.length && !sN._ownWrapper; i++) { await c.runUntil(c.t + 2000); await sleep7(25); }
      await c.runUntil(c.t + 60000);
      while (q.length) q.shift()();
      return { picks, ended: !!sN._codexCaptureEnded, why: CS.codexIdWhy(sN), witness: sN._codexWitness || null, paths };
    };
    const NB = await noBirthScene(recapSrc), NBred = await noBirthScene(recapSrc.replace('.then(CS.sidecarBirthOf)', '.then(CS.birthOfSidecar)'));
    ok(NB.picks.length === 5 && NB.picks.every((w) => w === CS.CID_NOT_MATCHED) && NB.ended && NB.why === CS.CID_NOT_MATCHABLE && NB.witness === null && NB.paths.length >= 1 && NB.paths.every((x) => x === null),
      `B-7e2d M1 (主开发 r11625): a restored conversation whose sidecar records a number and NO birth takes the release's road at once — the picker's five tries, «not matched yet» while each tries, the true way out once spent; the sidecar read by its id alone (S3) (${JSON.stringify({ picks: NB.picks.length, ended: NB.ended, witness: NB.witness, paths: NB.paths })})`);
    ok(NBred.picks.length === 0 && NBred.witness === 'waiting' && NBred.why === CS.CID_NOT_MATCHED, `RED (30427c9c6 — the birth alone asked): the witness waits for ever, no try of the picker, «not matched yet» for its whole life (${JSON.stringify({ picks: NBred.picks.length, witness: NBred.witness })})`);
    // S2 + S4: THE RESTORE's MARK OF A CONVERSATION ON ANOTHER MACHINE, driven — a restored one is marked at once and told «cannot match»;
    //    one whose create's picker still tries is left to it, «not matched yet» while it tries. RED (S4's skip taken out): the trying one is marked ended
    const hostScene = (src) => { const hR = { backend: 'codex', mode: 'terminal', host: 'h1', cwd: FOLDER, createdAt: 1 }, hC = { backend: 'codex', mode: 'terminal', host: 'h1', cwd: FOLDER, createdAt: 2, _codexPicking: true };
      const R = liftRestore(src, { act: new Map([['hR', hR], ['hC', hC]]), write: () => { }, bcast: () => { }, pick: () => null, req: (m) => (m === './sent-record.js' ? { adoptFor() { } } : m === './window-standing.js' ? STANDS : require(m)), setTimeout: () => 0 });
      R.recaptureIds(5); return { restored: CS.codexIdWhy(hR), creating: CS.codexIdWhy(hC), creatingEnded: !!hC._codexCaptureEnded }; };
    const HS = hostScene(recapSrc), HSred = hostScene(recapSrc.replace("        if ((s._codexPicking && !restorePicks.has(id)) || s._codexWitness === 'waiting') continue;", ''));
    ok(HS.restored === CS.CID_ELSEWHERE && HS.creating === CS.CID_NOT_MATCHED && !HS.creatingEnded, `B-7e2d S2 + S4: at the restore a conversation on another machine is marked at once and told it cannot be matched here; one whose create's picker still tries is never swept — «not matched yet» while it tries (${JSON.stringify(HS)})`);
    ok(HSred.creatingEnded && HSred.creating === CS.CID_ELSEWHERE, `RED (S4's skip taken out): the restore's pass marks a create's still-trying capture ended (${JSON.stringify(HSred)})`);
    // S6: AN ADOPTION THAT THROWS AFTER THE ID IS SET still ends the witness with its ONE adoption line and its broadcast. RED (the
    //    follow's catch): the line never said, no page told — the witness ends in silence at its next step
    const NMs = require('module');
    const compileStore = (src) => { const filename = path.join(REPO, 'src/codex-session-store.js'); const m = new NMs(filename, null); m.filename = filename; m.paths = NMs._nodeModulePaths(path.dirname(filename)); m._compile(src, filename); return m.exports; };
    const throwAfterId = async (CSm) => { const c = clockOf(), s = { backend: 'codex', mode: 'terminal' }, act = new Map([['w8', s]]), logs = []; let told = 0;
      CSm.armCodexWitness({ id: 'w8', session: s, activeSessions: act, wrapperOf: () => W6, onAdopt: (tt) => { s.backendSessionId = tt; throw new Error('the record write threw'); }, announce: () => { told++; }, holdersAsync: async () => H6, log: (l) => logs.push(l), schedule: c.schedule, now: c.now });
      await c.runUntil(10000);
      return { witness: s._codexWitness || null, adopted: logs.filter((l) => /adopted/.test(l)).length, failed: logs.filter((l) => /adoption failed/.test(l)).length, told, timers: c.q.length }; };
    const S6 = await throwAfterId(CS), S6red = await throwAfterId(compileStore(csSrc.split('\n').filter((l) => !l.includes('// S6 (主开发 r11625)')).join('\n')));
    ok(S6.witness === null && S6.adopted === 1 && S6.failed === 0 && S6.told === 1 && S6.timers === 0, `B-7e2d S6: an adoption that throws after the id is set ends the witness with its ONE adoption line and its broadcast (${JSON.stringify(S6)})`);
    ok(S6red.adopted === 0 && S6red.told === 0, `RED (the follow's catch): the line never said, no page told (${JSON.stringify(S6red)})`);
    // ── 主开发 r11628 (S1 of r11625, the train's own unit): F4's LAW AT THE PICK — ONE THREAD, ONE CONVERSATION ──
    // (a) THE LAW (codex-session-store pickStands over a stand-in walk): no local conversation waiting for its witness — the pick stands at
    //     once, no walk asked (the picker's road as it was); one waiting — the walk asked is one that began AT the pick or later, and the pick
    //     stands only when that walk shows the thread held by no waiting conversation's own process; a waiting one whose wrapper is not read
    //     yet, or a walk not known — not on this try; a conversation on another machine is no witness's
    const W1 = { backend: 'codex', mode: 'terminal', _codexWitness: 'waiting', _ownWrapper: { pid: 4100, start: 'l500', boot: 'b' } };
    const heldAs = (t) => [{ threadId: t, pid: 4101, start: 'l600', boot: 'b', kind: 'primary', chain: [{ pid: 4101, start: 'l600' }, { pid: 4100, start: 'l500' }] }];
    const askedS1 = [];
    const stands = (act, t, holders) => CS.pickStands(act, 'P', t, 777, async (since) => { askedS1.push(since); return holders; });
    const law = [await stands(new Map([['P', {}]]), 'T-A', heldAs('T-A')), await stands(new Map([['P', {}], ['W', W1]]), 'T-A', heldAs('T-A')),
      await stands(new Map([['P', {}], ['W', W1]]), 'T-A', heldAs('T-B')), await stands(new Map([['P', {}], ['W', { ...W1, _ownWrapper: null }]]), 'T-A', heldAs('T-B')),
      await stands(new Map([['P', {}], ['W', W1]]), 'T-A', null), await stands(new Map([['P', {}], ['W', { ...W1, host: 'h1' }]]), 'T-A', heldAs('T-A'))];
    ok(JSON.stringify(law) === JSON.stringify([true, false, true, true, false, true]) && askedS1.length === 4 && askedS1.every((x) => x === 777),
      `B-7e2d S1 (主开发 r11628) + S2 (r11742): the pick stands at once with none waiting; with a local conversation waiting it stands only on a walk that began at the pick (${JSON.stringify(askedS1)}) and shows the thread held by no waiting conversation's own process; a waiter whose wrapper is not read refuses only a thread some process holds (here none does: it stands); a walk not known: not this try; another machine's: no witness's (${JSON.stringify(law)})`);
    // (b) THE RESTORE's OWN PASS (the restore, lifted): a CHAT conversation restored with no id, first in the roster, whose picker is handed
    //     the new thread of a local TERMINAL conversation restored beside it — that thread is held by the terminal one's own process. The
    //     pick waits for a walk that began after it: the terminal one adopts its own thread, the chat one never takes it. RED (the train
    //     form's pick, adopted at once): the chat one takes it at the first pass, and the terminal one's own adoption is refused for good
    write(21); const wQ = wrapper('Q', [rp(21)]); await sidecarOf(wQ); fs.writeFileSync(wQ.go, ''); await heldUntil([tid(21)]);
    const PICK_S1_AT = recapSrc.indexOf("            // S1 (主开发 r11628): ONE THREAD, ONE CONVERSATION AT THE PICK");
    const PICK_S1 = recapSrc.slice(PICK_S1_AT, recapSrc.indexOf('\n', recapSrc.indexOf("            }).catch(() => { });", PICK_S1_AT)) + 1);
    const pickAtOnce = recapSrc.replace(PICK_S1, "            if (adoptRestoredThread(id, s, matched.backendSessionId || matched.sessionId || null, matched)) broadcastActiveSessions();\n");
    const road1 = async (src) => { const c = clockOf();
      const sC = { backend: 'codex', mode: 'chat', sockName: 'sC', cwd: FOLDER, createdAt: 1, name: 'C' }, sQ = { backend: 'codex', mode: 'terminal', sockName: 'sQ', socketPath: null, cwd: FOLDER, createdAt: 1, name: 'Q' };
      const act = new Map([['C', sC], ['Q', sQ]]);
      const CSshim = { ...CS, armCodexWitness: (o) => CS.armCodexWitness({ ...o, holdersAsync: async () => walk(), schedule: c.schedule, now: c.now, log: () => { } }), pickStands: (a, e, t2) => CS.pickStands(a, e, t2, Date.now(), async () => walk()) };
      const req = (m) => (m === '../codex-session-store' ? CSshim : m === './wrapper-files.js' ? WF : m === './sent-record.js' ? { adoptFor() { } } : m === './window-standing.js' ? STANDS : m === '../watch-door.js' ? require(REPO + '/src/watch-door.js') : require(m));
      const R = liftRestore(src, { act, write: () => { }, bcast: () => { }, pick: () => ({ backendSessionId: tid(21), sessionId: tid(21), startedAt: Date.now(), cwd: FOLDER, name: 'Q' }), req, setTimeout: (fn, ms) => { c.schedule(fn, ms); return 0; } });
      R.recaptureIds(5);
      for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r));
      const firstPass = sC.backendSessionId || null;
      for (let i = 0; i < 60 && !sQ.backendSessionId; i++) { await c.runUntil(c.t + 2000); await sleep7(25); }
      await c.runUntil(c.t + 30000);
      return { firstPass, C: sC.backendSessionId || null, Q: sQ.backendSessionId || null }; };
    const R1 = await road1(recapSrc), R1red = await road1(pickAtOnce);
    ok(R1.firstPass === null && R1.C === null && R1.Q === tid(21), `B-7e2d S1: at the restore's own pass a chat conversation's picker handed a waiting terminal conversation's new thread does not take it; the terminal one adopts its own (${JSON.stringify(R1)})`);
    ok(R1red.firstPass === tid(21) && R1red.Q === null, `RED (the train form's pick, adopted at once): the chat conversation takes the terminal one's thread at the first pass, and the terminal one never learns its id (${JSON.stringify(R1red)})`);
    // (c) BETWEEN TWO WALKS (the create's picker, src/ws-create.js startCodexPicker, lifted): a conversation on ANOTHER machine with the same
    //     folder is handed a thread a local waiting conversation's own process began to hold after the last kept walk. It is never adopted;
    //     the picker's forty tries end. RED (the train form's: adopted at once)
    write(22); const wL = wrapper('L2', [rp(22)]); await sidecarOf(wL); fs.writeFileSync(wL.go, ''); await heldUntil([tid(22)]);
    const birthL = CS.birthOfSidecar(await WF.readSidecarFacts(home7, 'L2', null));
    const pickerSrc = wcSrc.slice(wcSrc.indexOf('          const startCodexPicker = () => {'), wcSrc.indexOf('\n          };\n', wcSrc.indexOf('          const startCodexPicker = () => {')) + '\n          };\n'.length);
    const PICKER_S1 = pickerSrc.slice(pickerSrc.indexOf('              if (matched) {   // S1 (主开发 r11628)'), pickerSrc.indexOf('                return;\n              }\n') + '                return;\n              }\n'.length);
    const road2 = async (src) => { const c = clockOf(), picks = [];
      const sH = { backend: 'codex', mode: 'terminal', host: 'h1', cwd: FOLDER, createdAt: 1 }, sL = { backend: 'codex', mode: 'terminal', cwd: FOLDER, _codexWitness: 'waiting', _ownWrapper: birthL };
      const act = new Map([['H', sH], ['L', sL]]);
      const store = { ...CS, pickStands: (a, e, t2) => CS.pickStands(a, e, t2, Date.now(), async () => walk()) };
      const start = new Function('session', 'id', 'activeSessions', 'pickCodexThreadCandidate', 'path', 'adoptCodexThread', 'codexStore', 'setTimeout', src + '\nreturn startCodexPicker;')(
        sH, 'H', act, () => { picks.push(1); return { backendSessionId: tid(22), sessionId: tid(22), cwd: FOLDER }; }, path, (t) => { sH.backendSessionId = t; return true; }, store, (fn, ms) => { c.schedule(fn, ms); return 0; });
      start();
      await c.runUntil(c.t + 1600); for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
      const firstTry = sH.backendSessionId || null;
      await c.runUntil(c.t + 70000);
      return { firstTry, id: sH.backendSessionId || null, picks: picks.length, ended: !!sH._codexCaptureEnded }; };
    const R2 = await road2(pickerSrc), R2red = await road2(pickerSrc.replace(PICKER_S1, "              if (matched && adoptCodexThread(matched.backendSessionId || matched.sessionId || null, matched)) return;\n"));
    ok(R2.firstTry === null && R2.id === null && R2.picks === 40 && R2.ended, `B-7e2d S1: between two walks a conversation on another machine with the same folder is never handed a thread a local waiting conversation's own process holds — its forty tries end (${JSON.stringify(R2)})`);
    ok(R2red.firstTry === tid(22), `RED (the train form's: adopted at once): the conversation on the other machine takes the local one's thread at its first try (${JSON.stringify(R2red)})`);
    // ── 主开发 r11740 (S1's SHORT round, record 3933): ITS TINY FOLLOW ──
    // F3 + F1: THE WALK SINCE THE PICK, ITSELF (codex-session-store's walk block, lifted over a stand-in worker, a stand-in steady clock and a
    //   stand-in wall clock): a kept walk begun at the pick is reused; one begun before is not; ONE new walk serves two waiters after an older
    //   one in flight has ended; a walk that failed answers «not known»; and with the WALL clock set back while a walk is in flight, a pick
    //   made after it began still waits for a new walk (the steady clock). REDS: the walk in flight taken whatever its start; the wall clock
    const CSsrc = fs.readFileSync(REPO + '/src/codex-session-store.js', 'utf8');
    const walkBlock = CSsrc.slice(CSsrc.indexOf('let _holdersCache = null;'), CSsrc.indexOf('const keptHolders = '));
    const settle7 = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
    const liftWalk = (src, clk, calls, pend) => new Function('transcriptWorkerCall', 'performance', 'Date', src + '\nreturn { holdersWalkSince, steadyNow };')(
      () => { calls.push(clk.t); return new Promise((r) => pend.push(r)); }, { now: () => clk.t }, { now: () => clk.wall });
    const walkScene = async (src) => { const clk = { t: 0, wall: 5000 }, calls = [], pend = [], answer = (v) => { const r = pend.shift(); if (r) r(v); };
      const W = liftWalk(src, clk, calls, pend);
      clk.t = 100; const p1 = W.holdersWalkSince(100); await settle7(); answer(['h1']); const r1 = await p1;
      const p2 = W.holdersWalkSince(100); await settle7(); const reused = calls.length === 1; const r2 = await p2;
      clk.t = 200; const p3 = W.holdersWalkSince(150); await settle7(); const fresh = calls.length; answer(['h3']); const r3 = await p3;
      clk.t = 300; const older = W.holdersWalkSince(300); clk.t = 310; const a = W.holdersWalkSince(305), b = W.holdersWalkSince(305);
      await settle7(); const whileOlder = calls.length; answer(['old']); await settle7(); const afterOlder = calls.length;
      answer(['new']); const [ra, rb] = await Promise.all([a, b]); await older;
      clk.t = 400; const pf = W.holdersWalkSince(400); await settle7(); answer('not an array'); const rf = await pf;
      return { r1, reused, r2, fresh, r3, whileOlder, afterOlder, ra, rb, rf }; };
    // F1: the WALL clock set back an hour while a walk is in flight — a pick made after that walk began still waits for a new one
    const wallScene = async (src) => { const clk = { t: 500, wall: 5000 }, calls = [], pend = [], answer = (v) => { const r = pend.shift(); if (r) r(v); };
      const W = liftWalk(src, clk, calls, pend);
      const flying = W.holdersWalkSince(W.steadyNow()); await settle7();
      clk.t = 520; clk.wall = 5000 - 3600000; const pick = W.holdersWalkSince(W.steadyNow()); await settle7(); const atPick = calls.length;
      answer(['before the pick']); await settle7(); answer(['after the pick']); const rp = await pick; await flying;
      return { atPick, rp }; };
    const WS7 = await walkScene(walkBlock), WL7 = await wallScene(walkBlock);
    const WS7red = await walkScene(walkBlock.replace('  if (_holdersInflight && _holdersInflightAt >= t) return _holdersInflight;\n  if (_holdersInflight) return _holdersInflight.then(() => holdersWalkSince(t), () => holdersWalkSince(t));\n', '  if (_holdersInflight) return _holdersInflight;\n'));
    const WL7red = await wallScene(walkBlock.replace('const steadyNow = () => performance.now();', 'const steadyNow = () => Date.now();'));
    ok(JSON.stringify(WS7) === JSON.stringify({ r1: ['h1'], reused: true, r2: ['h1'], fresh: 2, r3: ['h3'], whileOlder: 3, afterOlder: 4, ra: ['new'], rb: ['new'], rf: null })
       && JSON.stringify(WL7) === JSON.stringify({ atPick: 1, rp: ['after the pick'] }),
      `B-7e2d S1 follow F3 + F1 (主开发 r11740): the walk since the pick — a kept walk begun at the pick reused, one begun before not; ONE new walk for two waiters after the older ended; a failed walk «not known»; with the wall clock set back an hour, a pick made after a walk began still waits for a new one (${JSON.stringify({ WS7, WL7 })})`);
    ok(JSON.stringify(WS7red.ra) === JSON.stringify(['old']) && JSON.stringify(WL7red.rp) === JSON.stringify(['before the pick']),
      `RED (the walk in flight taken whatever its start; the wall clock): a walk begun BEFORE the pick judges it (${JSON.stringify({ red: WS7red.ra, wall: WL7red.rp })})`);
    // F2: A THROW IN THE CREATE's ADOPTION IS A NO — the next try comes (the create's picker, lifted; none waiting, so the pick stands at once;
    //   the adoption throws once, then lands). RED (the answer's chain with no catch): the tries end at the throw, no id
    const throwScene = async (src) => { const c = clockOf(), picks = []; let n = 0;
      const sT = { backend: 'codex', mode: 'terminal', host: 'h1', cwd: FOLDER, createdAt: 1 }, act = new Map([['T', sT]]);
      const start = new Function('session', 'id', 'activeSessions', 'pickCodexThreadCandidate', 'path', 'adoptCodexThread', 'codexStore', 'setTimeout', src + '\nreturn startCodexPicker;')(
        sT, 'T', act, () => { picks.push(1); return { backendSessionId: tid(23), sessionId: tid(23), cwd: FOLDER }; }, path,
        (t) => { if (++n === 1) throw new Error('a write failed'); sT.backendSessionId = t; return true; }, CS, (fn, ms) => { c.schedule(fn, ms); return 0; });
      start(); await c.runUntil(c.t + 10000); for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
      return { id: sT.backendSessionId || null, picks: picks.length, adoptions: n }; };
    const swallow7 = () => { };   // the red's own chain has no catch: its rejection is the train form's, kept from ending this suite
    process.on('unhandledRejection', swallow7);
    const F2 = await throwScene(pickerSrc), F2red = await throwScene(pickerSrc.replace("                  try { adopted = ok && activeSessions.has(id) && adoptCodexThread(tid, matched) === true; } catch { adopted = false; }", '                  adopted = ok && activeSessions.has(id) && adoptCodexThread(tid, matched) === true;'));
    await settle7(); process.off('unhandledRejection', swallow7);
    ok(F2.id === tid(23) && F2.picks === 2 && F2.adoptions === 2, `B-7e2d S1 follow F2: a throw in the create's adoption is a no — the next try comes and adopts (${JSON.stringify(F2)})`);
    ok(F2red.id === null && F2red.picks === 1, `RED (no catch): the tries end at the throw, the conversation never learns its id (${JSON.stringify(F2red)})`);
    // ── 主开发 r11742 (row B-7e2d's S2): AN UNREAD WAITER REFUSES ONLY A PICK WHOSE THREAD SOME PROCESS OF THIS MACHINE HOLDS ──
    // (a) the law over a stand-in walk, a waiter whose wrapper is not read: a thread no process holds — stands; a thread a process holds
    //     (any process) — not yes; no walk known — not yes
    const U1 = { backend: 'codex', mode: 'terminal', _codexWitness: 'waiting' };
    const heldByStranger = (t) => [{ threadId: t, pid: 4201, start: 'l700', boot: 'b', kind: 'primary', chain: [{ pid: 4201, start: 'l700' }] }];
    const unreadLaw = [await stands(new Map([['P', {}], ['U', U1]]), 'T-A', heldByStranger('T-B')), await stands(new Map([['P', {}], ['U', U1]]), 'T-A', heldByStranger('T-A')),
      await stands(new Map([['P', {}], ['U', U1]]), 'T-A', null)];
    ok(JSON.stringify(unreadLaw) === JSON.stringify([true, false, false]),
      `B-7e2d S2 (主开发 r11742): a waiter whose wrapper is not read — a thread no process holds stands (a living conversation holds its own open); one a process holds: not yes; no walk known: not yes (${JSON.stringify(unreadLaw)})`);
    // (b) THE CREATE's PICKER (lifted) with its pickStands lifted: a conversation on ANOTHER machine with the same folder is handed a thread
    //     whose rollout is on disk and held by NO process, while a local conversation waits with its wrapper never read — adopted at its
    //     first try. RED (S1's refusal: any unread waiter refuses every pick): its forty tries end with no id
    write(24);   // the rollout written, no process holding it
    const stSrc = CSsrc.slice(CSsrc.indexOf('function pickStands('), CSsrc.indexOf("\n/** THE ONE DECISION of a new codex conversation's id road"));
    const liftStands = (src) => new Function('ownThreadOf', 'holdersWalkSince', 'steadyNow', src + '\nreturn pickStands;')(CS.ownThreadOf, async () => walk(), () => performance.now());
    const s2Scene = async (src) => { const c = clockOf(), picks = [];
      const sH = { backend: 'codex', mode: 'terminal', host: 'h1', cwd: FOLDER, createdAt: 1 }, sU = { backend: 'codex', mode: 'terminal', cwd: FOLDER, _codexWitness: 'waiting' };
      const act = new Map([['H', sH], ['U', sU]]);
      const start = new Function('session', 'id', 'activeSessions', 'pickCodexThreadCandidate', 'path', 'adoptCodexThread', 'codexStore', 'setTimeout', pickerSrc + '\nreturn startCodexPicker;')(
        sH, 'H', act, () => { picks.push(1); return { backendSessionId: tid(24), sessionId: tid(24), cwd: FOLDER }; }, path, (t) => { sH.backendSessionId = t; return true; }, { ...CS, pickStands: liftStands(src) }, (fn, ms) => { c.schedule(fn, ms); return 0; });
      start(); await c.runUntil(c.t + 1600); for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r));
      const firstTry = sH.backendSessionId || null;
      await c.runUntil(c.t + 70000);
      return { firstTry, id: sH.backendSessionId || null, picks: picks.length, ended: !!sH._codexCaptureEnded }; };
    const S2s = await s2Scene(stSrc), S2red = await s2Scene(stSrc.replace('      if (waiting.some(([, s]) => !s._ownWrapper) && holders.some((h) => h && h.threadId === threadId)) return false;', '      if (waiting.some(([, s]) => !s._ownWrapper)) return false;'));
    ok(S2s.firstTry === tid(24) && S2s.picks === 1 && !S2s.ended, `B-7e2d S2: a thread no process holds is taken by the picker at its first try though a local conversation waits with its wrapper never read (${JSON.stringify(S2s)})`);
    ok(S2red.id === null && S2red.picks === 40 && S2red.ended, `RED (S1's refusal: an unread waiter refuses every pick): the conversation on the other machine ends its forty tries with no id (${JSON.stringify(S2red)})`);
    // ── 主开发 r11810 (row B-7e2d's S3): NOT KNOWN IS NEVER NONE, IN THE WALK ITSELF ──
    // F1: the holders walk (src/discovery-facts.js walkCodexRolloutFds + listOpenCodexRolloutHolders, lifted over a stand-in /proc: two Codex
    //     processes — 501 holds T-A and is read; 502 holds T-B, its open files per the case) beside a waiter whose wrapper is not read, and a
    //     pick of T-B. (a) the process list not readable: the walk null, the pick not yes. (b) 502 of the hub's own user, its open files not
    //     readable: the walk null, not yes. (c) 502 of ANOTHER user, not readable: the walk known (T-A only), as before. (d) 502 gone between
    //     the reads: the walk known. (e) 502's end has begun (EACCES, though it is ours): its stat ended, or without memory, or another
    //     process's by now: gone, the walk known; a stat that shows it alive: not known. REDS: the list's «false» ignored (an empty walk: the pick stands); today's skip of our own unreadable
    //     process (T-B absent: the pick stands)
    const DFsrc = fs.readFileSync(REPO + '/src/discovery-facts.js', 'utf8');
    const holdersSrc3 = DFsrc.slice(DFsrc.indexOf('/** THE ONE fd WALK OF THE CODEX CLIs'), DFsrc.indexOf('\n}\n', DFsrc.indexOf('function listOpenCodexRolloutHolders(')) + 3);
    const roS3 = (t) => `/S3/sessions/rollout-2026-12-13T00-00-00-${t}.jsonl`;
    const TA3 = '7e2d0000-0000-4000-8000-0000000000a1', TB3 = '7e2d0000-0000-4000-8000-0000000000b2';
    const fakeProc3 = ({ listErr = null, fdErr = null, owner502 = 1000 } = {}) => {
      const err = (code) => Object.assign(new Error(code), { code });
      return {
        readdirSync: (q, o) => { if (q === '/proc') { if (listErr) throw err(listErr); return o && o.withFileTypes ? ['501', '502'].map((name) => ({ name, isDirectory: () => true })) : ['501', '502']; }
          if (q === '/proc/501/fd') return ['3']; if (q === '/proc/502/fd') { if (fdErr) throw err(fdErr); return ['3']; } throw err('ENOENT'); },
        readlinkSync: (q) => (q === '/proc/501/fd/3' ? roS3(TA3) : q === '/proc/502/fd/3' ? roS3(TB3) : ''),
        statSync: (q) => { if (q === '/proc/501') return { uid: 1000 }; if (q === '/proc/502' && fdErr !== 'ENOENT') return { uid: owner502 }; throw err('ENOENT'); },
      }; };
    const rest3 = (state, mem, start = '1') => Object.assign(Array(40).fill('7'), { 0: state, 19: start, 20: mem }), LIVE3 = rest3('S', '4096');   // proc-identity statRest's fields
    const liftHolders3 = (src, fsx, rest = LIVE3) => new Function('fs', 'path', 'require', 'process', 'isCliProcess', 'classifyCodexThread', 'readHeadText', src + '\nreturn listOpenCodexRolloutHolders;')(
      fsx, path, (m) => (m === './proc-identity' ? { hasProc: () => true, bootToken: () => 'b', statRest: () => rest } : m === './cli-identity' ? { procUid: (pid) => { try { return fsx.statSync(`/proc/${pid}`).uid; } catch { return null; } } } : require(m)), { platform: 'linux', getuid: () => 1000 }, (pid, k) => k === 'codex', D7.classifyCodexThread, () => '');
    const S3U = { backend: 'codex', mode: 'terminal', _codexWitness: 'waiting' };   // a waiter whose wrapper is not read
    const s3walk = async (src, io) => { const rows = liftHolders3(src, fakeProc3(io), io.rest)({ sessionsDir: '/S3/sessions', statOf: () => ({ ppid: 1, start: 'l1' }) });
      const pick = await CS.pickStands(new Map([['P', {}], ['U', S3U]]), 'P', TB3, 0, async () => rows);
      return { rows: rows === null ? null : rows.map((r) => (r.threadId === TA3 ? 'A' : r.threadId === TB3 ? 'B' : '?')).join(''), pick }; };
    const S3all = [await s3walk(holdersSrc3, {}), await s3walk(holdersSrc3, { listErr: 'EACCES' }), await s3walk(holdersSrc3, { fdErr: 'EACCES' }), await s3walk(holdersSrc3, { fdErr: 'EACCES', owner502: 0 }), await s3walk(holdersSrc3, { fdErr: 'ENOENT' })];
    ok(JSON.stringify(S3all) === JSON.stringify([{ rows: 'AB', pick: false }, { rows: null, pick: false }, { rows: null, pick: false }, { rows: 'A', pick: true }, { rows: 'A', pick: true }]),
      `B-7e2d S3 F1 (主开发 r11810): not known is never none — the process list not read, or our own Codex process's open files not read: the walk NOT KNOWN, the pick beside an unread waiter not yes; another user's unreadable process skipped and one gone between the reads gone: the walk known, as before (${JSON.stringify(S3all)})`);
    const S3end = []; for (const rest of [rest3('Z', '0'), rest3('X', '0'), rest3('R', '0'), null, rest3('S', '4096', '2'), rest3('R', '4096')]) S3end.push(await s3walk(holdersSrc3, { fdErr: 'EACCES', rest }));
    const S3endRed = await s3walk(holdersSrc3.replace('      if (ended(pid, first)) return;\n', ''), { fdErr: 'EACCES', rest: rest3('R', '0') });
    ok(S3end.slice(0, 5).every((r) => r.rows === 'A' && r.pick === true) && S3end[5].rows === null && S3end[5].pick === false,
      `B-7e2d S3 F1 (主开发 r18318): a Codex process of our own whose end has begun — its open files are root's by then — is gone, the walk of the others stands; one that is alive and not readable keeps the walk not known (${JSON.stringify(S3end)})`);
    ok(S3endRed.rows === null && S3endRed.pick === false, `RED (nobody asks whether it ended): one Codex that is just ending makes the whole walk not known (${JSON.stringify(S3endRed)})`);
    const S3aRed = await s3walk(holdersSrc3.replace('  if (listed === false || unknown) return null;', '  if (unknown) return null;'), { listErr: 'EACCES' });
    const S3bRed = await s3walk(holdersSrc3.replace('      if (myUid === null || uid === myUid) unknown = true;\n', ''), { fdErr: 'EACCES' });
    ok(JSON.stringify(S3aRed) === JSON.stringify({ rows: '', pick: true }) && JSON.stringify(S3bRed) === JSON.stringify({ rows: 'A', pick: true }),
      `RED (the list's «false» ignored; our own unreadable process skipped): an empty walk, a walk without T-B — the pick beside an unread waiter STANDS (${JSON.stringify({ S3aRed, S3bRed })})`);
    // F3: ON THE REAL WALK's ROW — a real stand-in process (the suite's own wrapper helper) holds tid(25); beside a waiter whose wrapper is
    //     not read, a pick of tid(25): refused. RED (S2's refusal of a held thread taken out): it stands
    write(25); const wL3 = wrapper('L3', [rp(25)]); await sidecarOf(wL3); fs.writeFileSync(wL3.go, ''); await heldUntil([tid(25)]);
    const realPick = (src) => liftStands(src)(new Map([['P', {}], ['U', S3U]]), 'P', tid(25));
    const F3s = await realPick(stSrc), F3red = await realPick(stSrc.replace('      if (waiting.some(([, s]) => !s._ownWrapper) && holders.some((h) => h && h.threadId === threadId)) return false;', ''));
    ok(F3s === false && F3red === true, `B-7e2d S3 F3: on the REAL walk's row — a thread a real process holds, beside a waiter whose wrapper is not read: the pick refused. RED (S2's refusal taken out): it stands (${JSON.stringify({ F3s, F3red })})`);
    // ④ THE REFUSAL'S WORDS, BY THE MODE AND THE STATE (H8), and the wiring (H3, H4)
    ok(why({ backend: 'codex', mode: 'terminal', _codexWitness: 'waiting' }) === CS.CID_NOT_MATCHED && why({ backend: 'codex', mode: 'terminal', _codexPicking: true }) === CS.CID_NOT_MATCHED
       && why({ backend: 'codex', mode: 'terminal', _codexCaptureEnded: true }) === CS.CID_NOT_MATCHABLE && why({ backend: 'codex', mode: 'chat', _codexCaptureEnded: true }) === null
       && why({ backend: 'codex', mode: 'terminal' }) === null && why({ backend: 'codex', mode: 'terminal', backendSessionId: 'x', _codexWitness: 'waiting' }) === null
       && !/first turn/.test(CS.CID_NOT_MATCHED + CS.CID_NOT_MATCHABLE) && /why: codexIdWhyOf\(s\) \|\| NO_CID_YET/.test(ar),
      'B-7e2d (H8): a terminal codex conversation\'s refusal says what is true — not matched yet while its capture runs; the true way out once a capture with no witness ended; never «after its first turn» (its turns name no id); chat, a conversation with its id, and one no codex capture marked keep their own sentence');
    ok(/const codexRoad = codexStore \? codexStore\.captureRoadOf\(\{ mode: sessionMode, host: session\.host, backendSessionId: session\.backendSessionId \}\) : null;/.test(wc)
       && /if \(codexRoad === 'witness'\) \{/.test(wc) && /\} else if \(codexRoad === 'picker'\) startCodexPicker\(\);/.test(wc) && (wc.match(/pickCodexThreadCandidate\(\{/g) || []).length === 1
       && /readSidecarFacts\(BUFFERS_DIR, id, null\)\.then\(codexStore\.sidecarBirthOf\)/.test(wc) && /onNoBirth: startCodexPicker, announce: broadcastActiveSessions, watch: require\('\.\/watch-door\.js'\)\.watch, tells: /.test(wc) && /onNoBirth: startCodexPicker, announce: broadcastActiveSessions \}\);/.test(wc)
       && /codexStore\.pickStands\(activeSessions, id, tid\)\.then\(\(ok\) => \{\n\s*if \(session\.backendSessionId\) \{ delete session\._codexPicking; return; \}[^\n]*\n\s*let adopted = false;\n\s*try \{ adopted = ok && activeSessions\.has\(id\) && adoptCodexThread\(tid, matched\) === true; \} catch \{ adopted = false; \}[^\n]*\n\s*if \(adopted\) return;/.test(wc),
      'B-7e2d (H3, H4): the create arms the WITNESS for a local terminal conversation where a process file system can be read; the folder-and-time picker runs only where none can (a remote host, no procfs); CHAT MODE never guesses (its stream names its thread)');
    // ── B-7e2d (主开发 r14696): A TERMINAL CODEX CONVERSATION ON A PAIRED MACHINE — its device judges with the SAME function (moved, not
    //    copied) from the root it recorded at the terminal's open; the hub's witness asks it by the conversation's id alone. Stand-ins
    //    only: the suite's own stand-in codex (node under that name), planted rollouts, a stand-in device and clock. No real codex. ──
    // (D1, the move's pin, and D8, the wiring's, live in the FAST suite test-sysinfo-op §4g — r14710 (5))
    // D2: A TERMINAL THAT EXEC'D ITS CLI (the dial road: the root the device recorded IS the CLI — the same number, the same start)
    write(41);
    const fd41 = fs.openSync(rp(41), 'r'); const root41 = spawn(codex7, ['-e', 'setTimeout(()=>{},600000)'], { stdio: ['ignore', 'ignore', 'ignore', fd41] }); fs.closeSync(fd41); procs7.push(root41);
    let b41 = ''; for (let i = 0; i < 200 && !(b41 = birth(root41.pid)); i++) await sleep7(25);
    const H41 = await heldUntil([tid(41)]), rootB = { pid: root41.pid, start: b41, boot: boot7 };
    const chainOnly = liftOwn(dfSrc.replace("\n      || (Number(h.pid) === Number(w.pid) && h.start === w.start))   // r14696: the root itself (a terminal that exec'd its CLI)", ')'));
    const v41 = D7.ownThreadOf(rootB, H41), r41 = chainOnly(rootB, H41);
    ok(v41.threadId === tid(41) && !r41.threadId && !D7.ownThreadOf({ ...rootB, start: 'l' + (Number(b41.slice(1)) + 1) }, H41).threadId,
      `B-7e2d r14696 (D2): a holder that IS the root — a terminal that exec'd its CLI, the dial road — is its own (its number AND its start); the same number with another start adopts nothing. RED (the release's match, the chain alone): nothing (${JSON.stringify({ v41, r41 })})`);
    // D3: THE DEVICE's ANSWER (ownCodexThread) — the real walk over the planted rollouts, and each state by a stand-in walk
    const oc = (b, holders, procfs = true) => D7.ownCodexThread({ birth: b, listHolders: () => holders, procfs });
    const D3 = { real: D7.ownCodexThread({ birth: rootB, sessionsDir: sess7 }), own: oc(rootB, H41), none: oc(rootB, []), walkUnread: oc(rootB, null), noBirth: oc(null, H41),
      noProc: oc(rootB, H41, false), amb: oc(bE, H), sibling: oc(bB, H41) };
    ok(D3.real.state === 'own' && D3.real.threadId === tid(41) && D3.real.kind === 'primary' && D3.own.threadId === tid(41) && D3.none.state === 'none' && D3.walkUnread.state === 'unread'
       && D3.noBirth.state === 'unread' && D3.noProc.state === 'no-procfs' && D3.amb.state === 'ambiguous' && !('threadId' in D3.amb) && D3.sibling.threadId !== tid(41),
      `B-7e2d r14696 (D3): the device's answer — its own thread on the REAL walk; a walk not read and a birth not read answer UNREAD, never none; no process file system says so; two primaries: ambiguous, no ids; another conversation's root takes NOT this one's (${JSON.stringify(D3)})`);
    // B-437e unit 1 A (主开发 r15093 (2)): A CONVERSATION TAKEN BACK in Codex's own terminal goes on in rollout-<ts>-<threadId>_<file id>.jsonl:
    // its holder reads as that conversation's, running and its own, by the FIRST id; the file's own id is nobody's
    const back42 = rp(42).replace(/\.jsonl$/, `_${tid(43)}.jsonl`); fs.writeFileSync(back42, JSON.stringify({ type: 'session_meta', payload: meta(42, 'primary') }) + '\n');
    const fd42 = fs.openSync(back42, 'r'); const root42 = spawn(codex7, ['-e', 'setTimeout(()=>{},600000)'], { stdio: ['ignore', 'ignore', 'ignore', fd42] }); fs.closeSync(fd42); procs7.push(root42);
    let b42 = ''; for (let i = 0; i < 200 && !(b42 = birth(root42.pid)); i++) await sleep7(25);
    const H42 = await heldUntil([tid(42)]), birth42 = { pid: root42.pid, start: b42, boot: boot7 }, own42 = D7.ownCodexThread({ birth: birth42, sessionsDir: sess7 }), open42 = D7.listOpenCodexRolloutPaths({ sessionsDir: sess7 }).includes(back42);
    const relRule = (fp) => (/rollout-.*-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.jsonl(?:\.zst)?$/i.exec(String(fp)) || [])[1] || null, own42red = D7.ownCodexThread({ birth: birth42, sessionsDir: sess7, listHolders: liftHolders(dfSrc, relRule) });
    ok(open42 && H42.filter((h) => h.path === back42).length === 1 && H42.find((h) => h.path === back42).kind === 'primary' && !H42.some((h) => h.threadId === tid(43)) && own42.state === 'own' && own42.threadId === tid(42) && own42red.state === 'none',
      `B-437e: a conversation taken back — the holder of the file it goes on in reads as running and as that conversation's own thread, by the name's first id, never by the file's own. RED (the release's name rule): nothing is held (${JSON.stringify({ open42, own42, own42red })})`);
    // D4: WHAT CROSSES THE LINK — a state, an id of the rollout name's form, its kind; nothing else
    const A4 = D7.ownThreadAnswerOf;
    const D4 = [A4({ state: 'own', threadId: tid(41), kind: 'primary', path: rp(41), pid: 9 }), A4({ state: 'own', threadId: '../etc/x' }), A4({ state: 'weird' }), A4(null), A4({ state: 'none', threadId: tid(41) }), A4({ state: 'own', threadId: tid(41), kind: 'primary', openedAt: 1700000000000 }), A4({ state: 'own', threadId: tid(41), kind: 'primary', openedAt: 'x' }), A4({ state: 'none', openedAt: 1700000000000 })];
    ok(JSON.stringify(D4) === JSON.stringify([{ state: 'own', threadId: tid(41), kind: 'primary', openedAt: null }, { state: 'unread', openedAt: null }, { state: 'unread', openedAt: null }, { state: 'unread', openedAt: null }, { state: 'none', openedAt: null }, { state: 'own', threadId: tid(41), kind: 'primary', openedAt: 1700000000000 }, { state: 'own', threadId: tid(41), kind: 'primary', openedAt: null }, { state: 'none', openedAt: 1700000000000 }]),
      `B-7e2d r14696 (D4): what crosses the link is a state, beside every state when this machine opened the terminal (rounds 572 and 612; null: it did not), and for its own thread the id and the kind — no path, no other number; an id of another form or a line not understood: unread (${JSON.stringify(D4)})`);
    // D5: THE ROOT's BIRTH, read OFF the loop at the open — the same token the suite reads, under this boot
    const rb5 = await D7.rootBirthAsync(root41.pid), rbBad = await D7.rootBirthAsync(root41.pid, { read: async () => 'not a stat line' }), rbOne = await D7.rootBirthAsync(1);
    ok(!!rb5 && rb5.pid === root41.pid && rb5.start === b41 && rb5.boot === boot7 && rbBad === null && rbOne === null,
      `B-7e2d r14696 (D5): the root's birth read off the loop is its number, its start (the token the walk reads) and this boot; a line not understood or no real number: none (${JSON.stringify({ rb5, rbBad, rbOne })})`);
    // D6: THE HUB's ASK (deviceOwnThreadAsk) — by the conversation's id alone, one at a time, at most one in its gap; each answer mapped
    const askOf = (answer) => { const t = { v: 0 }, calls = []; const dev = { codexOwnThread: (sid) => { calls.push(sid); return typeof answer === 'function' ? answer() : Promise.resolve(answer); } };
      return { t, calls, ask: CS.deviceOwnThreadAsk({ deviceOf: () => dev, sid: 'dial-s1', now: () => t.v }) }; };
    const step6 = async (o) => { const r = await o.ask(); o.t.v += 6000; return r; };
    const aOwn = askOf({ state: 'own', threadId: tid(41), kind: 'primary' }), aOld = askOf(() => Promise.reject(Object.assign(new Error('daemon lacks codex-own-thread (capabilities gate)'), { code: 'host_needs_daemon' })));
    const aNoProc = askOf({ state: 'no-procfs' }), aHeld = askOf({ state: 'not-held' }), aUnread = askOf({ state: 'unread' }), aNone = askOf({ state: 'none' }), aAmb = askOf({ state: 'ambiguous' });
    const D6 = { own: await step6(aOwn), old: await step6(aOld), noProc: await step6(aNoProc), unread: await step6(aUnread), none: await step6(aNone), amb: await step6(aAmb), held: [], unreadRun: [], noLinkRun: [] };
    // r14710 (3): NOT YET THAT MAY NEVER END — not held, unread, no link — counted: NOT_YET_ASKS in a row ⇒ the release's road ONCE; the
    // asks go on behind it, and an own answer that comes later still adopts
    let heldAnswer = { state: 'not-held' }; const aHeld2 = askOf(() => Promise.resolve(heldAnswer));
    for (let i = 0; i < CS.NOT_YET_ASKS + 1; i++) D6.held.push(await step6(aHeld2));
    heldAnswer = { state: 'own', threadId: tid(41), kind: 'primary' }; const lateOwn6 = await step6(aHeld2);
    for (let i = 0; i < CS.NOT_YET_ASKS; i++) D6.unreadRun.push(await step6(aUnread));
    const tNL = { v: 0 }, noLink = CS.deviceOwnThreadAsk({ deviceOf: () => null, sid: 'dial-s1', now: () => tNL.v });
    for (let i = 0; i < CS.NOT_YET_ASKS; i++) { D6.noLinkRun.push(noLink()); tNL.v += 6000; }
    const aAmbRun = askOf({ state: 'ambiguous' }), ambRun = [];   // r14722 (b): two primary threads for good — counted as unread is
    for (let i = 0; i < CS.NOT_YET_ASKS; i++) ambRun.push(await step6(aAmbRun));
    const mixed = askOf(() => Promise.resolve(mixed.next.shift() || { state: 'none' })); mixed.next = [{ state: 'not-held' }, { state: 'not-held' }, { state: 'none' }, { state: 'not-held' }, { state: 'not-held' }, { state: 'not-held' }, { state: 'not-held' }];
    const mixedRun = []; for (let i = 0; i < 7; i++) mixedRun.push(await step6(mixed));
    const gap = askOf({ state: 'none' }); await gap.ask(); await gap.ask();   // the second within its gap: not asked
    let release = null; const slow = askOf(() => new Promise((r) => { release = r; })); const p1 = slow.ask(); slow.t.v += 6000; const second = await slow.ask(); release({ state: 'none' }); await p1;
    const quiet = (xs) => xs.every((x) => JSON.stringify(x) === '{}');
    ok(D6.own.threadId === tid(41) && aOwn.calls.join() === 'dial-s1' && D6.old.noRoad === true && D6.noProc.noRoad === true && JSON.stringify(D6.none) === '{}' && Array.isArray(D6.amb.ambiguous)
       && quiet(D6.held.slice(0, 5)) && D6.held[5].fallback === true && JSON.stringify(D6.held[6]) === '{}' && lateOwn6.threadId === tid(41)
       && quiet([D6.unread, ...D6.unreadRun.slice(0, 4)]) && D6.unreadRun[4].fallback === true
       && quiet(D6.noLinkRun.slice(0, 5)) && D6.noLinkRun[5].fallback === true && quiet(mixedRun)
       && ambRun.slice(0, 5).every((x) => Array.isArray(x.ambiguous)) && ambRun[5].fallback === true
       && gap.calls.length === 1 && slow.calls.length === 1 && JSON.stringify(second) === '{}',
      `B-7e2d r14710 (3) (D6): the hub asks by the conversation's id alone — its own thread adopted; an agent without the op or a machine with no process file system: the release's road at once; none: not yet, never counted (its rollout does not exist yet); NOT HELD, UNREAD, NO LINK and (r14722 (b)) AMBIGUOUS counted — six in a row: the release's road ONCE, the asks going on behind it (a later own answer adopts); a run broken by a real answer starts again; one ask in flight and one in its gap (${JSON.stringify(D6)})`);
    // D7: THE WITNESS ON THE DEVICE's ANSWER — a hosted terminal conversation adopts its thread (its words «not matched yet» while it waits);
    //     an agent without the op: the picker's road (onNoBirth), the capture ended. RED (the release's witness — no device judge): never
    const sceneD = async (store, ownAsync) => { const c = clockOf(), s = { backend: 'codex', mode: 'terminal', host: 'dev-1', _agentdSession: true }, act = new Map([['wD', s]]), logs = [];
      let adopted = null, picker = 0;
      store.armCodexWitness({ id: 'wD', session: s, activeSessions: act, wrapperOf: () => null, ownAsync, onAdopt: (t) => { adopted = t; s.backendSessionId = t; return true; }, onNoBirth: () => { picker++; },
        log: (l) => logs.push(l), schedule: c.schedule, now: c.now });
      const whyWaiting = store.codexIdWhy(s);
      await c.runUntil(20000);
      return { adopted, picker, whyWaiting, witness: s._codexWitness, adoptLines: logs.filter((l) => /adopted/.test(l)).length }; };
    let nD = 0; const lateOwn = () => (++nD < 3 ? Promise.resolve({}) : Promise.resolve({ threadId: tid(41) }));
    const D7a = await sceneD(CS, lateOwn), D7b = await sceneD(CS, () => Promise.resolve({ noRoad: true }));
    // r14710 (3): the bounded «not yet» — the release's road starts ONCE (its picker), the «waiting» mark goes (its words the release's),
    // the asks go on behind it and a later own answer still adopts
    const seqF = [{ fallback: true }, {}, { threadId: tid(41) }]; let whyAfterFallback = 'unread';
    const D7f = await (async () => { const c = clockOf(), s = { backend: 'codex', mode: 'terminal', host: 'dev-1', _agentdSession: true }, act = new Map([['wF', s]]); let adopted = null, picker = 0;
      CS.armCodexWitness({ id: 'wF', session: s, activeSessions: act, wrapperOf: () => null, ownAsync: () => Promise.resolve(seqF.shift() || {}), onAdopt: (t) => { adopted = t; s.backendSessionId = t; return true; },
        onNoBirth: () => { picker++; whyAfterFallback = String(s._codexWitness); }, log: () => { }, schedule: c.schedule, now: c.now });
      await c.runUntil(20000); return { adopted, picker, whyAfterFallback, witness: s._codexWitness }; })();
    // r14722 (a): ONE PICKER A CONVERSATION — a no-road answer after the fallback ends the capture and starts no second picker. RED (the
    // guard cut): a second picker beside the first
    const sceneN = async (store) => { const seqN = [{ fallback: true }, {}, { noRoad: true }]; const c = clockOf(), s = { backend: 'codex', mode: 'terminal', host: 'dev-1', _agentdSession: true }, act = new Map([['wN', s]]); let picker = 0;
      store.armCodexWitness({ id: 'wN', session: s, activeSessions: act, wrapperOf: () => null, ownAsync: () => Promise.resolve(seqN.shift() || {}), onAdopt: () => true, onNoBirth: () => { picker++; }, log: () => { }, schedule: c.schedule, now: c.now });
      await c.runUntil(20000); return { picker }; };
    const D7n = await sceneN(CS), D7nRed = await sceneN(compileStore(csSrc.replace("if (!roadTaken && typeof onNoBirth === 'function') onNoBirth(); return; }   // r14722 (a): one picker a conversation", "if (typeof onNoBirth === 'function') onNoBirth(); return; }")));
    const CSnoDevice = compileStore(csSrc.replace("    if (typeof ownAsync === 'function') {   // r14696: the device judges where its facts live\n", '    if (false) {\n'));
    nD = 0; const D7r = await sceneD(CSnoDevice, lateOwn);
    ok(D7a.adopted === tid(41) && D7a.whyWaiting === CS.CID_NOT_MATCHED && D7a.witness === undefined && D7a.adoptLines === 1 && D7b.picker === 1 && D7b.adopted === null && D7b.witness === undefined
       && D7f.picker === 1 && D7f.whyAfterFallback === 'undefined' && D7f.adopted === tid(41) && D7f.witness === undefined && D7n.picker === 1 && D7nRed.picker === 2
       && D7r.adopted === null && D7r.witness === 'waiting',
      `B-7e2d r14696 / r14710 (3) (D7): a hosted terminal conversation adopts the thread its device answers — «not matched yet» while it waits, ONE adoption line; an agent without the op: the picker's road, the capture ended; a «not yet» run: the release's road ONCE with no «waiting» mark left, and the device's later own answer still adopted; a no-road answer after the fallback starts NO second picker (r14722 (a); RED, its guard cut: two). RED (the release's witness, no device judge): it waits forever (${JSON.stringify({ D7a, D7b, D7f, D7n, D7nRed, D7r })})`);
  } finally {
    const PI7 = require(REPO + '/src/proc-identity.js');   // the stand-in codex children are grandchildren: ended through an identity, never a bare number
    const last = walk() || [];
    for (const h of last) if (String(h.path).startsWith(sess7)) { try { PI7.signalIdentity({ pid: h.pid, starttime: Number(String(h.start).slice(1)), bootId: h.boot }, 'SIGKILL'); } catch { } }
    for (const p of procs7) { try { p.kill('SIGKILL'); } catch { } }
    try { fs.rmSync(home7, { recursive: true, force: true }); } catch { }
  }
}

console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
