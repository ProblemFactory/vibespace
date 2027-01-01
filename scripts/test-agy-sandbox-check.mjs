#!/usr/bin/env node
// A MACHINE THAT CANNOT HOLD A HARNESS'S COMMAND SANDBOX IS KNOWN, AND SAID WHEN A COMMAND DIES (lane lg-providers, 主开发 r5749 unit
// two / r5751; the cure of r6244 / r6246 / r6248). The owner's report: on a fleet instance every Antigravity command failed
// («connecting to sandbox server … connection reset by peer») while file reads worked; the coordinator measured a container of that
// kind — user, mount and network namespaces are made, BUT a new /proc in a nested process namespace is refused («mount: /proc:
// permission denied»: the container's own /proc carries masked paths), so the vendor's sandbox, which hides the host's processes,
// cannot stand there while every switch it reads says «available». THE CHECK tries WHAT FAILS (src/machine-probes.js
// nestedProcFact), never a switch; legs with PLANTED answers only — never this machine's own namespaces, never the vendor's program.
//   ① the verdict over planted answers, IN TWO STEPS read by exit codes (r6244): the bare user namespace first, the nested /proc
//      only where it was granted — ok / REFUSED (the nested /proc refused where the user namespace was granted: the release scene,
//      its own words) / USERNS-CLOSED (the first step refused — a host that restricts user namespaces for ordinary programs: NOT
//      refused) / a step transient (unknown) / unshare missing / not Linux / not run under VS_NO_REAL_CLI;
//   ②a THE ARM (r6246 (A)): the real run happens only in a hub or a device agent started as one — unarmed in a suite's process (an
//      in-process create included) nothing runs; the census of the arm's callers (the hub behind its throwaway test, the agent behind
//      its home); RED: a copy armed by default runs the starter in a suite's process;
//   ② a fact of THE MACHINE, kept until the next start, through the hub's starter; AN ANSWER THAT NEVER CAME (r6246 (C)) is asked
//      again no sooner than a pause of 60 s that doubles to 30 min; RED: a copy with no pause runs at every ask;
//   ③ THE HARNESS DECLARES IT (antigravity's `sandbox`: needs / failWords — no default mode, r6248) and the route reads it;
//   ④ THE MACHINE A PARAMETER: a paired machine answers its own fact through the device op `probe-sandbox` (the daemon calls the same
//      function: parity — its real-daemon leg is in scripts/test-sysinfo-op.mjs, r6246 (H)), asked when its link comes up, never of
//      an agent that does not advertise it (raced against a timer: a removed gate is RED, never a hang), a state kept for the link's
//      life, no answer or «unknown» asked again after the pause;
//   ⑤ where the harness is listed (Manage agents' roster) a refused machine says so in the check's words (en/zh/ja), the words
//      escaped; nothing for any other answer, the first step refused included;
//   ⑦ THE CARD: the REAL wrapper over the stand-in agy says ONE card a conversation for the CLI's words on a FAILED command — in its
//      error, in its OUTPUT, or on stderr — never for a command that succeeded and printed them (r6246 (D)); the mark beside the
//      conversation's mode record, temp + rename (r6246 (E)); its recipe only what is known, each with where it comes from (r6248);
//      the machine check's answer for each state, «no answer yet» included; REDS: the tool road cut, the stderr road cut, a match on
//      a succeeded command; (d) THE CLI's OWN MODE WARNING quoted once a conversation: the measured line, a planted reason, who set the
//      mode (the picked one, the extra args, a launcher), the line taken whole — each with its red, each scene's turn counted;
//   ⑧ THE CREATE NEVER WAITS (r6246 (B)): ws-create reads the hub's fact (the peek) or a paired machine's (its link's answer) through a
//      stand-in machine handle — never a promise; the spawn carries the words and the fact; RED: the tip's awaited read;
//   ⑥ RED CONTROLS (patched copies outside the tree).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const { ok, report } = checker();
const ROOT = scratch('agy-sandbox-check');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.env.HOME = ROOT;
const MP = require(path.join(REPO, 'src/machine-probes.js'));
const M = mutantCopies('agy-sandbox-check', REPO);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REFUSED = { code: 1, stderr: 'mount: /proc: permission denied.\n', missing: false, timedOut: false };
const NO_USERNS = { code: 1, stderr: 'unshare: write failed /proc/self/uid_map: Operation not permitted\n', missing: false, timedOut: false };
const BARE = ['--user', '--map-root-user', 'true'], FULL = ['--user', '--map-root-user', '--mount', '--pid', '--fork', '--mount-proc', 'true'];
const isFull = (argv) => argv.includes('--mount-proc');
// THE SCENES, one planted answer a step: the container of the report (the user namespace granted, the nested /proc refused); a host
// whose distribution restricts user namespaces for ordinary programs (every step refused at the uid map)
const CONTAINER = (argv) => (isFull(argv) ? REFUSED : { code: 0, stderr: '' });
const USERNS_SHUT = () => NO_USERNS;
// a home that is NOT under a temp root, never opened — the arm's verdict reads its spelling only (a suite arms its own process only
// beside a PLANTED starter, on the same line: the arm census below holds every such line)
const STAND_IN_HOME = '/home/stand-in';
const starterAnswer = (o) => (o === 'ok' ? { err: null, stdout: '', stderr: '' } : o === 'none' ? { err: Object.assign(new Error('unshare: the starter gave no answer'), { code: null, killed: false }), stdout: '', stderr: '' }
  : { err: Object.assign(new Error('unshare: exit 1'), { code: 1, killed: false }), stdout: '', stderr: o });
const SRC_MP = read('src/machine-probes.js');
const mpCopy = (from, to, name) => M.load('src/machine-probes.js', anchored(SRC_MP, from, to, 'src/machine-probes.js'), name);   // a control's edit judged BY NAME

console.log('① the verdict over planted answers, in two steps');
{
  const runs = [];
  const planted = (answer) => (bin, argv, ms) => { runs.push({ bin, argv, ms }); return Promise.resolve(typeof answer === 'function' ? answer(argv) : answer); };
  const okF = await MP.nestedProcFact({ run: planted({ code: 0, stderr: '' }), platform: 'linux', env: {} });
  const okRuns = runs.splice(0);
  const refF = await MP.nestedProcFact({ run: planted(CONTAINER), platform: 'linux', env: {} });
  const refRuns = runs.splice(0);
  ok(okF.state === 'ok' && refF.state === 'refused' && refF.why === 'mount: /proc: permission denied.' && refF.step === 'nested-proc',
    'ok · REFUSED (the release scene: the user namespace granted, the nested /proc refused) with the machine\'s own words', JSON.stringify({ okF, refF }));
  ok([okRuns, refRuns].every((rs) => rs.length === 2 && rs.every((r) => r.bin === 'unshare' && r.ms === 4000) && JSON.stringify(rs[0].argv) === JSON.stringify(BARE) && JSON.stringify(rs[1].argv) === JSON.stringify(FULL)),
    'TWO steps, each bounded 4 s (both fit the device op\'s 9 s): the bare user namespace (unshare --user --map-root-user true), THEN the nested process namespace that mounts its own /proc — util-linux, never the vendor\'s program', JSON.stringify([okRuns, refRuns]));
  const shut = await MP.nestedProcFact({ run: planted(USERNS_SHUT), platform: 'linux', env: {} });
  const shutRuns = runs.splice(0);
  ok(shut.state === 'userns-closed' && shut.step === 'userns' && shut.why === 'the user namespace is not open here (unshare: write failed /proc/self/uid_map: Operation not permitted)' && shutRuns.length === 1 && JSON.stringify(shutRuns[0].argv) === JSON.stringify(BARE),
    'THE FIRST STEP REFUSED (a host that restricts user namespaces for ordinary programs) is its own state, «userns-closed» with the machine\'s first line — NOT «refused» — and the full command is never run', JSON.stringify({ shut, shutRuns }));
  const shutWords = await MP.nestedProcFact({ run: planted(() => ({ code: 1, stderr: '' })), platform: 'linux', env: {} });
  runs.splice(0);
  ok(shutWords.state === 'userns-closed' && /unshare exited 1/.test(shutWords.why), '…read by the EXIT CODE, never by words (no words at all: still the first step refused)', JSON.stringify(shutWords));
  const slow1 = await MP.nestedProcFact({ run: planted((argv) => (isFull(argv) ? REFUSED : { code: null, stderr: '', timedOut: true })), platform: 'linux', env: {} });
  const slow1Runs = runs.splice(0);
  const slow2 = await MP.nestedProcFact({ run: planted((argv) => (isFull(argv) ? { code: null, stderr: '', timedOut: true } : { code: 0 })), platform: 'linux', env: {} });
  runs.splice(0);
  ok(slow1.state === 'unknown' && /within 4 s/.test(slow1.why) && slow1Runs.length === 1 && slow2.state === 'unknown' && /within 4 s/.test(slow2.why),
    'THE FIRST STEP TRANSIENT (no answer in time) is unknown and the second step is never run; the second step transient is unknown too', JSON.stringify({ slow1, slow2, n: slow1Runs.length }));
  const missF = await MP.nestedProcFact({ run: planted({ code: null, stderr: '', missing: true }), platform: 'linux', env: {} });
  const missRuns = runs.splice(0);
  const macF = await MP.nestedProcFact({ run: planted({ code: 0 }), platform: 'darwin', env: {} });
  const winF = await MP.nestedProcFact({ run: planted({ code: 0 }), platform: 'win32', env: {} });
  ok(missF.state === 'unknown' && /unshare/.test(missF.why) && missRuns.length === 1 && macF.state === 'n/a' && winF.state === 'n/a' && runs.length === 0, 'unshare missing = unknown (one step tried) · not Linux (macOS, Windows) = n/a, nothing run', JSON.stringify({ missF, macF, winF }));
  const none = await MP.nestedProcFact({ platform: 'linux', env: { VS_NO_REAL_CLI: '1' } });
  ok(none.state === 'unknown' && /not checked on a lane or test machine/.test(none.why), 'on a lane or test machine (VS_NO_REAL_CLI) the check NEVER runs: «not checked»', JSON.stringify(none));
  const sig = await MP.nestedProcFact({ run: planted({ code: null, stderr: '' }), platform: 'linux', env: {} });
  const sig2 = await MP.nestedProcFact({ run: planted((argv) => (isFull(argv) ? { code: null, stderr: '' } : { code: 0 })), platform: 'linux', env: {} });
  ok(sig.state === 'unknown' && !('transient' in sig) && sig2.state === 'unknown', 'a run that never reached an answer (the starter failed, a signal, no exit code), at either step, is UNKNOWN — never «refused» nor «userns-closed» (only unshare\'s own exit code says either)', JSON.stringify({ sig, sig2 }));
  MP._nestedProcReset();
}

console.log('②a the arm: the real run only in a hub or a device agent started as one (r6246 (A))');
{
  const arm = (processHome, tmpdir = '/tmp') => MP.sandboxArmFor({ processHome, tmpdir });
  ok(arm(null) === false && arm('') === false && arm('/home/u') === true && arm('/tmpfoo/x') === true && arm('/tmp/vs-rehome-123') === false && arm('/var/tmp/vibespace-lanes/x/.home') === false && arm('/scratch/t/h', '/scratch/t') === false && arm('/tmp') === false,
    'THE ARM\'s VERDICT (PURE) — ONE rule for the hub and the device agent (r6325 (1)): a process on a home under a temp root — a suite\'s or a lane\'s scratch home, the temp variable\'s folder too — is never armed; no home to judge, never', '');
  MP._nestedProcReset();
  let spawned = 0;
  MP.useStarter(() => { spawned++; return Promise.resolve(starterAnswer('ok')); });
  const inProc = await MP.nestedProcFact({ platform: 'linux', env: {} });
  const peek0 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  await sleep(10);
  const peek1 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  const WC = require(path.join(REPO, 'src/ws-create.js'));
  const create = WC.sandboxFactNow(null, undefined);
  ok(spawned === 0 && inProc.state === 'unknown' && /^not checked here: this copy runs on a temporary home or from a linked work tree$/.test(inProc.why) && peek0 === null && peek1 && peek1.state === 'unknown' && create && create.state === 'unknown',
    'UNARMED — a suite\'s process, the switch VS_NO_REAL_CLI unset (the hosted job, the box rows): the check, the route\'s peek and an in-process create run NOTHING — «not checked»', JSON.stringify({ spawned, inProc, peek1, create }));
  MP.useStarter(null); MP._nestedProcReset();
  // THE CENSUS of the arm's callers over the tracked tree: the definition; the hub's line behind its throwaway test (every suite's
  // scratch hub is throwaway — src/server/throwaway-root.js, the ONE test); the agent's line with its own home; and in this suite only
  // a line that plants the starter beside it. Any other caller is RED (a suite's hub or process that could reach the real run).
  const ARM = 'armSandbox' + 'Check(';
  const allowed = (r) => (r.file === 'src/machine-probes.js' && r.text.includes('function ' + ARM))
    || (r.file === 'server.js' && r.text.includes('if (!throwawayRoot) machineProbes.' + ARM + ');'))
    || (r.file === 'src/agentd/agentd.js' && r.text.includes('machineProbes.' + ARM + ');'))
    || (r.file === 'scripts/test-agy-sandbox-check.mjs' && r.text.includes('useStarter('));
  const armCensus = (rows) => ({ bad: rows.filter((r) => !allowed(r)), hub: rows.filter((r) => r.file === 'server.js').length, agent: rows.filter((r) => r.file === 'src/agentd/agentd.js').length });
  const g = spawnSync('git', ['-C', REPO, '-c', 'grep.threads=2', 'grep', '-n', '-F', ARM, '--', 'src', 'server.js', 'data', 'scripts'], { encoding: 'utf8' });
  const rows = String(g.stdout || '').split('\n').filter(Boolean).map((l) => { const m = /^([^:]+):(\d+):(.*)$/.exec(l); return m ? { file: m[1], line: Number(m[2]), text: m[3] } : { file: '?', text: l }; });
  const c = armCensus(rows);
  ok(g.status === 0 && c.bad.length === 0 && c.hub === 1 && c.agent === 1 && rows.length >= 4, `THE ARM's CALLERS (printed): ${rows.map((r) => `${r.file}:${r.line}`).join(' · ')} — the hub behind its throwaway test, the agent behind its home, this suite only beside a planted starter`, JSON.stringify(c.bad));
  const planted1 = armCensus([...rows, { file: 'scripts/test-other.mjs', line: 9, text: 'MP.' + ARM + ');' }, { file: 'server.js', line: 2, text: 'machineProbes.' + ARM + ');' }]);
  ok(planted1.bad.length === 2 && planted1.hub === 2, 'CONTROL: a planted caller (another suite\'s, an unguarded hub line) is judged red by name', JSON.stringify(planted1.bad));
  // r6325 (1): THE HUB's ARM asks its own home by the same rule — a hub a suite starts on a CI runner's PLAIN CLONE (not throwaway, so
  // past its throwaway test) runs on a temp home and is never armed. The hub's line, called as server.js writes it, in THIS process —
  // a suite's, on its scratch home under a temp root (scripts/scratch.mjs): the rule reads the process's own home at the call
  const HUB_LINE = 'if (!throwawayRoot) machineProbes.' + ARM + ');';
  let nh = 0;
  MP._nestedProcReset();
  MP.useStarter(() => { nh++; return Promise.resolve(starterAnswer('ok')); }); const hubArmed = MP.armSandboxCheck();
  const hv = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(read('server.js').includes(HUB_LINE) && /\bfunction armSandboxCheck\(\{ processHome = os\.homedir\(\) \} = \{\}\)/.test(SRC_MP) && hubArmed === false && nh === 0 && /^not checked here/.test(hv.why),
    `THE HUB ON A PLAIN CLONE WITH A TEMP HOME (the hosted job\'s, no switch set): its line, as written, judged by its own home (${os.homedir()}) — never armed, nothing run`, JSON.stringify({ hubArmed, nh, hv }));
  MP.useStarter(null); MP._nestedProcReset();
  const TIPARM = mpCopy('{ _sandboxArmed = sandboxArmFor({ processHome }); return _sandboxArmed; }', '{ _sandboxArmed = true; return _sandboxArmed; }', 'hub-armed-no-home');
  let nt = 0;
  TIPARM.useStarter(() => { nt++; return Promise.resolve(starterAnswer('ok')); }); TIPARM.armSandboxCheck();
  const tv = await TIPARM.nestedProcFact({ platform: 'linux', env: {} });
  ok(nt === 2 && tv.state === 'ok', 'CONTROL hub-armed-no-home (the tip\'s hub line: armed behind its throwaway test alone, its home not asked): on that plain clone the starter runs — the leg above is RED there', JSON.stringify({ nt, tv }));
  // RED: a copy armed by default — the same in-process ask runs the starter in a suite's process
  const ARMED = mpCopy('let _sandboxArmed = false;', 'let _sandboxArmed = true;', 'armed-by-default');
  let spawned2 = 0;
  ARMED.useStarter(() => { spawned2++; return Promise.resolve(starterAnswer('ok')); });
  const r2 = await ARMED.nestedProcFact({ platform: 'linux', env: {} });
  ok(spawned2 === 2 && r2.state === 'ok', 'CONTROL armed-by-default: the in-process ask runs both steps in a suite\'s process — the UNARMED leg is RED there', JSON.stringify({ spawned2, r2 }));
}

console.log('② a fact of the machine, kept until the next start (through the hub\'s starter); an answer that never came is paced (r6246 (C))');
{
  const asks = [];
  MP.useStarter((bin, argv, o) => { asks.push({ bin, argv, o }); return Promise.resolve(isFull(argv) ? starterAnswer('mount: /proc: permission denied.\n') : starterAnswer('ok')); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const a = await MP.nestedProcFact({ platform: 'linux', env: {} }), b = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(a.state === 'refused' && a.why === 'mount: /proc: permission denied.' && b === a && asks.length === 2 && asks.every((x) => x.bin === 'unshare' && x.o.timeout === 4000),
    'the first ask runs the check (its two steps) through the hub\'s starter (never a fork of the hub); every later ask answers the SAME fact, nothing run again', JSON.stringify({ a, asks: asks.length }));
  MP._nestedProcReset();
  MP.useStarter((bin, argv, o) => { asks.push({ bin, argv, o }); return Promise.resolve(isFull(argv) ? starterAnswer('mount: /proc: permission denied.\n') : starterAnswer('ok')); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const c = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(asks.length === 4 && c.state === 'refused', '…a new start (the memo forgotten) checks again, once');
  MP._nestedProcReset();
  let nS = 0;
  MP.useStarter(() => { nS++; return Promise.resolve(starterAnswer(NO_USERNS.stderr)); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const u1 = await MP.nestedProcFact({ platform: 'linux', env: {} }), u2 = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(u1.state === 'userns-closed' && u2 === u1 && nS === 1, '…«userns-closed» is a fact of the machine kept like ok: one step run, every later ask the same answer', JSON.stringify({ u1, nS }));
  MP._nestedProcReset();
  let nM = 0;
  MP.useStarter(() => { nM++; return Promise.resolve({ err: Object.assign(new Error('spawn unshare ENOENT'), { code: 'ENOENT', killed: false }), stdout: '', stderr: '' }); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const m1 = await MP.nestedProcFact({ platform: 'linux', env: {} }), m2 = await MP.nestedProcFact({ platform: 'linux', env: {} });
  ok(m1.state === 'unknown' && /not on this machine/.test(m1.why) && m2 === m1 && nM === 1, '…a MISSING unshare (the starter\'s ENOENT) is a fact of the machine too: kept, not asked again (no program to ask)', JSON.stringify({ m1, nM }));
  MP._nestedProcReset();
  // (C) THE PACE: no answer (the starter gave none) — kept for no one, asked again only after 60 s, then 120 s … never past 30 min
  let n2 = 0, T = 1000000;
  const clock = () => T;
  MP.useStarter(() => { n2++; return Promise.resolve(starterAnswer('none')); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const t1 = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  const t2 = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  const p2 = MP.nestedProcPeek({ platform: 'linux', env: {}, now: clock });
  T += 59000; const t3 = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  T += 2000; const t4 = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  const afterSecond = n2;
  T += 119000; await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  const before120 = n2;
  T += 2000; await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  ok(t1.state === 'unknown' && t1.retryAt === 1000000 + 60000 && t2 === t1 && p2 === t1 && t3 === t1 && n2 === 3 && afterSecond === 2 && before120 === 2 && t4.retryAt === 1061000 + 120000,
    'AN ANSWER THAT NEVER CAME is not asked again at every read: the same answer (its retryAt said) until a pause of 60 s, then 120 s — the route\'s peek reads it too, nothing run', JSON.stringify({ t1, t4, n2, afterSecond, before120 }));
  const pauses = []; let pz = 0; for (let i = 0; i < 8; i++) { pz = MP.nextSandboxPause(pz); pauses.push(pz / 1000); }
  ok(MP.SANDBOX_RETRY_MS === 60000 && MP.SANDBOX_RETRY_MAX_MS === 1800000 && pauses.join(',') === '60,120,240,480,960,1800,1800,1800', `…the pause doubles to its cap: ${pauses.join(' → ')} s`);
  MP.useStarter(() => { n2++; return Promise.resolve(starterAnswer('ok')); });
  T += 1800000; const back = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  T += 1; const kept = await MP.nestedProcFact({ platform: 'linux', env: {}, now: clock });
  ok(back.state === 'ok' && kept === back && !('retryAt' in back), '…once the machine answers, its fact is kept as any other (the pace forgotten)', JSON.stringify(back));
  MP.useStarter(null); MP._nestedProcReset();
  // RED: a copy with no pace — every ask runs again
  const NOPACE = mpCopy('  if (_nestedPaused && !run && now() < _nestedPaused.until) return Promise.resolve(_nestedPaused.answer);\n', '', 'no-pace');
  let n3 = 0;
  NOPACE.useStarter(() => { n3++; return Promise.resolve(starterAnswer('none')); }); NOPACE.armSandboxCheck({ processHome: STAND_IN_HOME });
  await NOPACE.nestedProcFact({ platform: 'linux', env: {}, now: () => 5 }); await NOPACE.nestedProcFact({ platform: 'linux', env: {}, now: () => 6 });
  ok(n3 === 2, 'CONTROL no-pace (the tip: no answer, asked again at once): two reads, two runs — the pace leg is RED there', JSON.stringify({ n3 }));
  // THE PEEK a route and a create use never waits
  let n4 = 0;
  MP.useStarter(() => { n4++; return Promise.resolve(starterAnswer('ok')); }); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const k0 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  await sleep(20);
  const k1 = MP.nestedProcPeek({ platform: 'linux', env: {} });
  ok(k0 === null && k1 && k1.state === 'ok' && n4 === 2, 'the PEEK a route and a create use never waits: null while the check runs (it starts it), the fact once answered — one check (its two steps)', JSON.stringify({ k0, k1, n4 }));
  MP.useStarter(null); MP._nestedProcReset();
  const CS = require(path.join(REPO, 'src/server/child-starter.js'));
  const via = CS.execFileVia({ run: async () => ({ started: true, code: 1, stdout: '', stderr: 'mount: /proc: permission denied.\n' }) });
  const r = await via('unshare', ['true'], { timeout: 5000 });
  ok(r.err && r.err.code === 1 && r.stderr === 'mount: /proc: permission denied.\n', 'the hub\'s starter says a run\'s stderr (the check\'s own words reach the fact)', JSON.stringify({ code: r.err && r.err.code, stderr: r.stderr }));
}

console.log('③ the harness declares it; the route reads the declaration');
{
  const harnesses = require(path.join(REPO, 'src/harnesses'));
  const agy = harnesses.get('antigravity');
  ok(!!agy.sandbox && agy.sandbox.needs === 'nested-proc' && agy.sandbox.failWords === 'connecting to sandbox server' && !('refusedMode' in agy.sandbox) && Object.isFrozen(agy.sandbox),
    'antigravity DECLARES its sandbox (needs nested-proc · the CLI\'s own failing words) — and NO default mode (r6248: what another mode does with the sandbox is not stated by the CLI\'s pages)', JSON.stringify(agy.sandbox));
  const others = harnesses.list().filter((h) => h.id !== 'antigravity' && h.sandbox);
  ok(others.length === 0, 'no other built-in harness declares one today (a declaration, never a vendor\'s name, decides)', others.map((h) => h.id).join(','));
  const route = (planted, installed = true) => new Promise((resolve) => {
    const handlers = {};
    require(path.join(REPO, 'src/server/backend-status-route.js')).create({ app: { get: (p, h) => { handlers[p] = h; } }, machineProbes: { cliFacts: async () => ({ claude: {}, codex: {} }), nestedProcPeek: planted },
      accounts: { list: () => ({ accounts: [] }), held: () => null }, cliCmds: { ids: () => ['antigravity'], check: async () => (installed ? '/stand-in/agy' : null), current: () => (installed ? '/stand-in/agy' : null), census: () => (installed ? { provenance: 'shell' } : { missing: true }) } });
    handlers['/api/backend-status']({ query: {} }, { json: resolve, status: () => ({ json: resolve }) });
  });
  let asked = 0;
  const fact = { state: 'refused', why: 'mount: /proc: permission denied.', at: 1 };
  const out = await route(() => { asked++; return fact; });
  const gone = await route(() => { asked++; return fact; }, false);
  const early = await route(() => null);
  ok(early.antigravity && early.antigravity.sandbox && early.antigravity.sandbox.state === 'checking', 'the route NEVER waits for the check: before its answer the row says «checking»', JSON.stringify(early.antigravity && early.antigravity.sandbox));
  ok(out.antigravity && out.antigravity.sandbox === fact && !(out.claude && out.claude.sandbox) && asked === 1 && gone.antigravity && !('sandbox' in gone.antigravity),
    '/api/backend-status carries the machine\'s fact on the declaring harness\'s row; none on a harness that declares none; none (and no check) where the CLI is not installed', JSON.stringify({ agy: out.antigravity && out.antigravity.sandbox, asked, gone: gone.antigravity }));
}

console.log('④ the machine a parameter: a paired machine answers its own fact (parity), asked when its link comes up');
{
  const AG = read('src/agentd/agentd.js'), CL = read('src/agentd/client.js');
  ok(/if \(msg\.op === 'probe-sandbox'\) \{[^\n]*\n\s*machineProbes\.nestedProcFact\(\)\.then\(/.test(AG) && /'producer-bounds' \/\*[^*]*\*\/, 'probe-sandbox' \/\* lane lg-providers/.test(AG),
    'PARITY: the device daemon answers `probe-sandbox` with the SAME function the hub calls for its own machine (no second ladder), and ADVERTISES it in its hello (its real-daemon leg: scripts/test-sysinfo-op.mjs, r6246 (H))');
  const upAt = CL.indexOf('              resolve(this._conn);\n              try { this.probeSandbox(); } catch { }');   // B-43ba road (i): the hello's tail sits inside openLink
  ok(upAt > 0, 'THE ASK AT LINK-UP (r6246 (B)): the hub asks a paired machine\'s fact right after its link opens — never at a create');
  const DC = require(path.join(REPO, 'src/agentd/client.js'));
  const proto = Object.values(DC).map((v) => v && v.prototype).find((p) => p && p.probeSandbox && p.sandboxFactNow);
  let req = 0;
  const handle = (o) => Object.assign(o, { probeSandbox: proto.probeSandbox, sandboxFactNow: proto.sandboxFactNow });   // a stand-in link: the real methods over a planted hello and request
  const old = handle({ _clock: Date.now, helloInfo: () => ({ capabilities: ['probe'] }), _request: () => { req++; return new Promise(() => { }); } });
  const a0 = proto ? await Promise.race([proto.probeSandbox.call(old), sleep(400).then(() => 'hung')]) : 'no method';
  const a0now = proto ? proto.sandboxFactNow.call(old) : 'no method';
  ok(a0 === null && a0now && a0now.state === 'no-check' && a0now.why === 'its device agent is too old to know the check' && req === 0,
    'an OLDER agent (no `probe-sandbox` in its hello) is never asked — null at once, raced against a timer (a removed gate is RED by name, never a hang); a create reads that NO check is possible there, and why (r6325 (2b)) — never «no answer yet» for good', JSON.stringify({ a0, a0now, req }));
  let T = 1000;
  const info = { capabilities: ['probe', 'probe-sandbox'] };
  const neu = handle({ _clock: () => T, helloInfo: () => info, _request: (m) => { req++; return Promise.resolve({ facts: { state: 'refused', why: 'w', at: 3 }, op: m.op }); } });
  const n0 = proto.sandboxFactNow.call(neu);
  const b1 = await proto.probeSandbox.call(neu), b2 = await proto.probeSandbox.call(neu);
  ok(n0 === null && b1 && b1.facts.state === 'refused' && b2 === b1 && req === 1 && proto.sandboxFactNow.call(neu).state === 'refused' && req === 1,
    'a newer agent is asked ONCE: a create reads null while the answer is on its way (never a wait), then the state, kept for the link\'s life', JSON.stringify({ n0, req }));
  // (C) on the link: no answer (the op timed out) or «unknown» is NOT kept for the link's life — asked again only after the pause
  req = 0; T = 5000;
  let answer = null;
  const flaky = handle({ _clock: () => T, helloInfo: () => info, _request: () => { req++; return answer ? Promise.resolve(answer) : Promise.reject(Object.assign(new Error('timed out'), { code: 'timeout' })); } });
  const f1 = await proto.probeSandbox.call(flaky);
  const f1now = proto.sandboxFactNow.call(flaky);
  T += 59000; proto.sandboxFactNow.call(flaky);
  const before = req;
  answer = { facts: { state: 'unknown', why: 'the check gave no answer within 4 s', at: 9 } };
  T += 2000; proto.sandboxFactNow.call(flaky); await sleep(5);
  const unk = proto.sandboxFactNow.call(flaky), afterUnknown = req;
  T += 119000; proto.sandboxFactNow.call(flaky);
  const stillPaused = req;
  answer = { facts: { state: 'ok', why: 'granted', at: 10 } };
  T += 2000; proto.sandboxFactNow.call(flaky); await sleep(5);
  const okNow = proto.sandboxFactNow.call(flaky); T += 10 * 3600000; proto.sandboxFactNow.call(flaky);
  ok(f1 === null && f1now === null && before === 1 && afterUnknown === 2 && unk && unk.state === 'unknown' && stillPaused === 2 && okNow && okNow.state === 'ok' && req === 3,
    'THE LINK\'s PACE: an op that timed out is not kept — asked again only after 60 s; an «unknown» answer after 120 s more; a state of the machine is then kept, never asked again on that link', JSON.stringify({ before, afterUnknown, stillPaused, req }));
  const ACTS = require(path.join(REPO, 'src/device-acts.js'));
  const CAPS = read('src/agentd/answer-caps.js');
  ok(JSON.stringify(ACTS).includes('"probe-sandbox":"read"') || read('src/device-acts.js').includes("'probe-sandbox': 'read'"), 'the op is classed a READ of the machine (device acts), its answer bounded (answer caps)', CAPS.includes("'probe-sandbox': SMALL") ? '' : 'no answer cap');
  ok(CAPS.includes("'probe-sandbox': SMALL") && read('src/lib/device-acts-dialog.js').includes("'probe-sandbox': 'Read system information'"), '…its words in the device\'s acts dialog are «Read system information»');
}

console.log('⑤ where the harness is listed, a refused machine says so — in the check\'s words, escaped');
{
  const MA = await import(pathToFileURL(path.join(REPO, 'src/lib/manage-agents.js')).href);
  const html = MA.sandboxNoteHtml({ state: 'refused', why: 'mount: /proc: permission denied.' }, 'Antigravity CLI');
  ok(/acct-sandbox-note/.test(html) && /cannot hold Antigravity CLI(&#39;|&apos;|')s command sandbox/.test(html) && /mount: \/proc: permission denied\./.test(html) && !/start|asks before/.test(html),
    'the roster says it in a person\'s words, with the check\'s own — and nothing about a default (none rides it: r6248)', html);
  const evil = MA.sandboxNoteHtml({ state: 'refused', why: '<img src=x onerror=alert(1)>' }, '<b>X</b>');
  ok(evil.includes('&lt;img src=x onerror=alert(1)&gt;') && evil.includes('&lt;b&gt;X&lt;/b&gt;') && !/<img|<b>/.test(evil), '…a machine word holding markup is drawn ESCAPED (the check\'s words and the label)', evil);
  ok(['ok', 'userns-closed', 'unknown', 'n/a', 'checking'].every((s) => MA.sandboxNoteHtml({ state: s, why: 'x' }, 'X') === '') && MA.sandboxNoteHtml(null, 'X') === '', '…and nothing for any other answer — the first step refused («userns-closed») included: no roster alarm (r6244)');
  const K = "This machine cannot hold {cli}'s command sandbox: a nested process namespace cannot mount its own /proc ({why}).";
  ok([read('src/lib/i18n-zh.js'), read('src/lib/i18n-ja.js')].every((d) => d.includes(JSON.stringify(K) + ':')), '…in zh and ja too');
  ok(read('src/lib/manage-agents.js').includes('own: this._ownRows(ctx, be), kept: sandboxNoteHtml(st.sandbox, label) });') && /left\.innerHTML = `<div class="acct-list">[^\n]*<\/div>\$\{kept\}`;/.test(read('src/lib/manage-agents.js')), '…drawn under the roster of the harness, from its own row of /api/backend-status');
}

console.log('⑦ the card: the CLI\'s own words on a FAILED command, once a conversation (the real wrapper, the stand-in agy)');
{
  const WRAPPER = path.join(REPO, 'data/bin/agy-wrapper.js'), STUB = path.join(REPO, 'scripts/fixtures/antigravity-agy');
  const start = ({ dir, env = {}, wrapper = WRAPPER, cli = STUB, args = [] }) => {   // cli / args: the settings row's command and its extra args
    const buf = path.join(dir, 's.buf'), meta = path.join(dir, 's.json');
    const child = spawn(process.execPath, [wrapper, buf, meta, cli, ...args], { env: { ...process.env, HOME: ROOT, AGY_WEBUI_CWD: dir, AGY_WEBUI_BACKEND: 'antigravity', AGY_STUB_LOG: path.join(dir, 'stub.log'), AGY_WEBUI_AUTH_GRACE_MS: '400', ...env }, stdio: ['pipe', 'pipe', 'pipe'] });
    const h = { child, records: [], closed: false };
    let lb = '';
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => { lb += d; let i; while ((i = lb.indexOf('\n')) !== -1) { const l = lb.slice(0, i).trim(); lb = lb.slice(i + 1); if (!l) continue; try { h.records.push(JSON.parse(l)); } catch { } } });
    child.on('close', () => { h.closed = true; });
    h.send = (text) => { try { child.stdin.write(JSON.stringify({ type: 'chat-input', text, msgId: 'm-' + Math.random().toString(36).slice(2) }) + '\n'); } catch { } };
    h.all = (kind, pred = () => true) => h.records.filter((r) => r.type === 'acp' && r.kind === kind && pred(r));
    h.until = async (pred, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(20); } return false; };
    h.stop = async () => { try { child.kill('SIGTERM'); } catch { } const t0 = Date.now(); while (!h.closed && Date.now() - t0 < 2000) await sleep(10); };
    return h;
  };
  const SBX = { AGY_WEBUI_SANDBOX_WORDS: 'connecting to sandbox server', AGY_WEBUI_SANDBOX_FACT: JSON.stringify({ state: 'refused', why: 'mount: /proc: permission denied.' }) };
  const cards = (h) => h.all('notice', (r) => r.noticeKind === 'sandbox-refused');
  const toolDone = (h, status) => h.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === status).length;
  const turns = (h) => h.all('prompt_end').length + h.all('result').length;
  // ONE RUN: start the wrapper, say `text`, wait for the card (or for the turn's end where none is owed), stop
  const once = async ({ tag, env = SBX, text, wrapper, wantCard = true }) => {
    const dir = fs.mkdtempSync(path.join(ROOT, tag + '-'));
    const w = start({ dir, env, wrapper });
    w.send(text);
    if (wantCard) { await w.until(() => cards(w).length >= 1); await w.until(() => turns(w) >= 1, 4000); }   // the card comes BEFORE its tool's record: read both
    else { await w.until(() => turns(w) >= 1); await sleep(150); }
    const out = { dir, cards: cards(w), failed: toolDone(w, 'failed'), completed: toolDone(w, 'completed') };
    await w.stop();
    return out;
  };
  const D1 = fs.mkdtempSync(path.join(ROOT, 'card-'));
  const w1 = start({ dir: D1, env: SBX });
  w1.send('run sandboxfail now');
  const saw = await w1.until(() => cards(w1).length >= 1);
  w1.send('run sandboxfail again');
  await w1.until(() => toolDone(w1, 'failed') >= 2);
  await sleep(200);
  const c = cards(w1);
  const failedUpdates = w1.all('update', (r) => r.update?.sessionUpdate === 'tool_call_update' && r.update?.status === 'failed');
  ok(saw && c.length === 1 && c[0].level === 'error' && failedUpdates.length >= 2 && /Command failed to run: connecting to sandbox server/.test(JSON.stringify(failedUpdates[0])),
    'THE REAL SCENE (r6378 (b): the MEASURED line of CLI 1.5.20 — a step DONE with NO error object, its output\'s head «Command failed to run: connecting to sandbox server: …») ⇒ ONE card (two such commands, one card a conversation), and each tool card closes FAILED (the command never ran)', JSON.stringify({ n: c.length, failed: failedUpdates.length, kinds: w1.records.map((r) => r.kind).slice(-12) }));
  const t0 = (c[0] && c[0].text) || '';
  ok(/^Antigravity could not run that command: its command sandbox failed on this machine \(«connecting to sandbox server»\)\./.test(t0)
    && t0.includes('What is known: the CLI\'s Settings page says its automatic mode «runs terminal commands inside the terminal sandbox by default», and does not say what its other modes do. In a measured run on a machine like this one, the CLI\'s default mode failed the first command, and the agent\'s own second ask ran.')
    && t0.includes('In a measured run on such a machine, the mode “Allow everything, never ask” ran the command at once — every tool is then approved without asking, with this account\'s rights.')
    && t0.includes('Another harness can do the command work here.')
    && t0.endsWith('For whoever runs this machine: The machine check: a user namespace is granted here, but a nested process namespace cannot mount its own /proc (mount: /proc: permission denied.).')
    && !/Accept edits|Plan —|enableTerminalSandbox|Sandbox Mode/.test(t0) && c[0].sandbox && c[0].sandbox.fact && c[0].sandbox.fact.state === 'refused',
    '…the card says ONLY what is known, each with where it comes from (r6248 / r6384): the page\'s own sentence; the measured runs — the default mode failed the first command and the agent\'s own second ask ran; «Allow everything, never ask» ran it at once, its plain cost in the same sentence; another harness; the check\'s answer — never a mode switched or offered as a default, never a setting the page does not explain', t0);
  const conv = (w1.records.find((r) => r.type === 'acp' && r.kind === 'session_created') || w1.records.find((r) => r.sessionId) || {}).sessionId || null;
  await w1.stop();
  const MODES = path.join(D1, 'agy-conversation-modes'), marks = (() => { try { return fs.readdirSync(MODES); } catch { return []; } })();
  const WSRC = read('data/bin/agy-wrapper.js');
  const body = (src) => { const i = src.indexOf('function sandboxFailed(text) {'); return i < 0 ? '' : src.slice(i, src.indexOf('\n}\n', i)); };
  const atomicMark = (src) => { const b = body(src); return b.includes('const tmp = `${mark}.${process.pid}.tmp`;') && b.includes('renameSynced(tmp, mark, ') && !b.includes('fs.writeFileSync(mark'); };
  ok(!!conv && marks.includes(`${conv}.sandbox.json`) && !marks.some((f) => f.endsWith('.tmp')) && atomicMark(WSRC),
    'THE MARK (r6246 (E)): beside the conversation\'s mode record, temp + rename and synced through the wrappers\' one door (renameSynced) — the file there, no temp left', JSON.stringify({ conv, marks }));
  const markBody = body(WSRC), tipMark = WSRC.replace(markBody, markBody.replace('renameSynced(tmp, mark, ', 'fs.writeFileSync(mark, '));
  ok(markBody.length > 0 && tipMark !== WSRC && !atomicMark(tipMark), 'CONTROL: the tip\'s plain write of the mark (inside the card\'s own function) is judged red by the same reading');
  const w2 = start({ dir: D1, env: { ...SBX, ...(conv ? { AGY_WEBUI_RESUME_ID: conv } : {}) } });
  w2.send('run sandboxfail after the resume');
  await w2.until(() => toolDone(w2, 'failed') >= 1);
  await sleep(200);
  ok(!!conv && cards(w2).length === 0, '…a RESUME of the same conversation says nothing new (the mark)', JSON.stringify({ conv, n: cards(w2).length }));
  await w2.stop();
  // THE MACHINE CHECK's ANSWER, each state, in the card's last sentence
  const said = async (tag, fact) => { const r = await once({ tag, env: { ...SBX, AGY_WEBUI_SANDBOX_FACT: fact === null ? '' : JSON.stringify(fact) }, text: 'run sandboxfail' }); return (r.cards[0] && r.cards[0].text) || ''; };
  const [sOk, sUs, sNone, sUnk] = await Promise.all([   // independent conversations, side by side
    said('card-ok', { state: 'ok', why: 'a user namespace was granted and a nested process namespace mounted its own /proc' }),
    said('card-userns', { state: 'userns-closed', why: 'the user namespace is not open here (unshare: write failed /proc/self/uid_map: Operation not permitted)' }),
    said('card-none', null),
    said('card-unk', { state: 'unknown', why: 'unshare (util-linux) is not on this machine: the check could not run' })]);
  const sNo = await said('card-nocheck', { state: 'no-check', why: 'no device agent is linked to this machine, so its check cannot be asked' });
  ok(sOk.endsWith('The machine check: a nested process namespace mounts its own /proc here, so this failure is not the one it checks.')
    && sUs.endsWith('The machine check\'s first step was refused: the user namespace is not open here (unshare: write failed /proc/self/uid_map: Operation not permitted); its nested /proc step was not tried.') && !/CLI's own|cannot hold|cannot mount|agrees/.test(sUs)
    && sNone.endsWith('The machine check has no answer yet.') && sNo.endsWith('No machine check is possible on this machine: no device agent is linked to this machine, so its check cannot be asked.') && sUnk.endsWith('The machine check could not tell (unshare (util-linux) is not on this machine: the check could not run).'),
    '…the check\'s answer for each state: ok · the FIRST step refused (which step, the machine\'s words — no fault named, r6244) · no answer yet (a create hands none: r6246 (B)) · no check possible (r6325 (2b)) · could not tell', JSON.stringify({ sOk, sUs, sNone, sUnk }).slice(0, 900));
  // r6384: THE CARD IN THE READER's LANGUAGE — the page words it from the record's structure (src/lib/notice-words.js sandboxCardWords);
  // the wrapper's English text is the SAME sentence by sentence (held here for every state), and each sentence has its zh and ja rows
  const NW = await import(pathToFileURL(path.join(REPO, 'src/lib/notice-words.js')).href);
  const idT = (k, p) => String(k).replace(/\{(\w+)\}/g, (m, n) => (p && n in p ? String(p[n]) : m));
  const W0 = 'connecting to sandbox server';
  const pairs = [[t0, { state: 'refused', why: 'mount: /proc: permission denied.' }], [sOk, { state: 'ok', why: 'a user namespace was granted and a nested process namespace mounted its own /proc' }],
    [sUs, { state: 'userns-closed', why: 'the user namespace is not open here (unshare: write failed /proc/self/uid_map: Operation not permitted)' }], [sNone, null],
    [sUnk, { state: 'unknown', why: 'unshare (util-linux) is not on this machine: the check could not run' }], [sNo, { state: 'no-check', why: 'no device agent is linked to this machine, so its check cannot be asked' }]];
  const differ = pairs.filter(([txt, fact]) => NW.sandboxCardWords({ words: W0, fact }, idT) !== txt);
  ok(differ.length === 0, 'THE PAGE\'s WORDS ARE THE WRAPPER\'s: for every state the card read in English through the page\'s own wording equals the record\'s text', JSON.stringify(differ.map(([txt, f]) => ({ state: f && f.state, page: NW.sandboxCardWords({ words: W0, fact: f }, idT).slice(-160), wrapper: String(txt).slice(-160) }))));
  const keys = new Set();
  for (const f of [{ state: 'refused' }, { state: 'userns-closed' }, { state: 'ok' }, { state: 'n/a' }, { state: 'no-check' }, { state: 'unknown' }, null]) NW.sandboxCardWords({ words: W0, fact: f }, (k, p) => { keys.add(k); return idT(k, p); });
  const ZH = read('src/lib/i18n-zh.js'), JA = read('src/lib/i18n-ja.js');
  const missing = [...keys].filter((k) => !ZH.includes(JSON.stringify(k) + ':') || !JA.includes(JSON.stringify(k) + ':'));
  ok(keys.size === 13 && missing.length === 0 && read('src/lib/chat-renderers.js').includes("if (msg.noticeKind === 'sandbox-refused' && msg.content?.[0]?.sandbox) {") && read('src/lib/chat-renderers.js').includes('escHtml(sandboxCardWords(msg.content[0].sandbox, t))')
    && read('src/acp-message-manager.js').includes('...(sandbox ? { sandbox } : {})'),
    `…in THREE languages: its ${keys.size} sentences each have their zh and ja rows; the chat draws the card through that wording (escaped) from the structure the message manager carries`, JSON.stringify(missing));
  // r6411 (1): THE HEAD-LINE RULE IS THE COMMAND TOOL's ALONE — a file view whose text quotes the measured line worked: completed, no card
  const view = await once({ tag: 'card-view', text: 'run sandboxview', wantCard: false });
  ok(view.cards.length === 0 && view.completed === 1 && view.failed === 0, '(r6411) a FILE VIEW whose text quotes «Command failed to run: connecting to sandbox server: …» ⇒ the tool completed, NO card (the head line is the command tool\'s own)', JSON.stringify(view));
  // r6384: THE MEASURED Turn 3 — every tool approved at the start («Never ask»): the first command RAN — no failure, no card
  const never = await once({ tag: 'never-ask', env: { ...SBX, AGY_WEBUI_MODE: 'bypassPermissions' }, text: 'run sandboxfail', wantCard: false });
  ok(never.cards.length === 0 && never.completed === 1 && never.failed === 0, '«Never ask» (the stand-in speaks the measured Turn 3: «Command exited with code 0.» at once) ⇒ the command ran, NO card', JSON.stringify(never));
  const noWords = await once({ tag: 'card-nowords', env: {}, text: 'run sandboxfail', wantCard: false });
  ok(noWords.cards.length === 0 && noWords.failed >= 1, '…a harness that declares no sandbox words gets no card (the words are the harness\'s declaration, handed by the hub)');
  // r6246 (D) / r6378 (b): THE MATCH — the words in a step's error, or in the head of an output that says «Command failed to run:», or on
  // stderr; never the print of a command that RAN («Command exited with code N.», then «Command output:» — the measured shape)
  const [errObj, readOk, errLine] = await Promise.all([once({ tag: 'card-err', text: 'run sandboxerr' }), once({ tag: 'card-read', text: 'run sandboxread', wantCard: false }), once({ tag: 'card-stderr', text: 'run sandboxstderr' })]);
  ok(errObj.cards.length === 1 && errObj.failed === 1, '(D) the words in a step\'s ERROR object ⇒ the card', JSON.stringify(errObj));
  ok(readOk.cards.length === 0 && readOk.completed === 1 && readOk.failed === 0, '(D) a command that RAN («Command exited with code 0.») whose own print, after «Command output:», holds even «Command failed to run: connecting to sandbox server» ⇒ no card, the tool completed', JSON.stringify(readOk));
  ok(errLine.cards.length === 1, '(D) the words on stderr alone ⇒ the card (the stderr road, a leg of its own)', JSON.stringify(errLine));
  // r6378 (c): THE STEP's STATE «ERROR» (the MEASURED permission refusal): its tool card closes FAILED with the CLI's words — the
  // release's wrapper closed only a DONE step, and left this one «in progress» for good
  const perm = await once({ tag: 'perm', env: {}, text: 'run permdeny', wantCard: false });
  ok(perm.failed === 1 && perm.completed === 0 && perm.cards.length === 0, '(c) a tool step the CLI ends in state ERROR (a permission refused) ⇒ its card closes FAILED, never left in progress; no sandbox card (the words are not the sandbox\'s)', JSON.stringify(perm));
  // THE REDS, each road its own: wrapper COPIES at <root>/data/bin beside <root>/src → the repo's src (as test-agy-harness-wrappers does)
  fs.mkdirSync(path.join(ROOT, 'data', 'bin'), { recursive: true });
  try { fs.symlinkSync(path.join(REPO, 'src'), path.join(ROOT, 'src')); } catch { }
  const copy = (name, from, to) => { const f = path.join(ROOT, 'data', 'bin', `agy-wrapper-${name}.js`); fs.writeFileSync(f, anchored(WSRC, from, to, `data/bin/agy-wrapper.js (${name})`)); return f; };
  const CALL = '        if (err || failedToRun) sandboxFailed(';
  const noTool = copy('no-tool', CALL, '        if (false) sandboxFailed(');
  const tipReader = copy('tip-reader', CALL, '        if (err) sandboxFailed(err); if (false) sandboxFailed(');
  const noStderr = copy('no-stderr', '  sandboxFailed(line);   // r5751: the same words said on stderr\n', '');
  const anyOut = copy('any-output', CALL, '        sandboxFailed(raw); if (false) sandboxFailed(');
  const doneOnly = copy('done-only', "      if (s.state === 'DONE' || s.state === 'ERROR') {", "      if (s.state === 'DONE') {");
  const anyTool = copy('any-tool', "        const isCommand = name === 'run_command';", '        const isCommand = true;');
  const rv = await once({ tag: 'red-view', text: 'run sandboxview', wrapper: anyTool });
  ok(rv.cards.length === 1 && rv.failed === 1, 'RED CONTROL any-tool (the eighth commit as taken: the head line read for every tool): the file view closes FAILED and raises the card — the (r6411) leg is RED there', JSON.stringify(rv));
  const [r1, r1t, r2, r3, r4] = await Promise.all([once({ tag: 'red-tool', text: 'run sandboxerr', wrapper: noTool, wantCard: false }), once({ tag: 'red-tip', text: 'run sandboxfail', wrapper: tipReader, wantCard: false }),
    once({ tag: 'red-stderr', text: 'run sandboxstderr', wrapper: noStderr, wantCard: false }), once({ tag: 'red-any', text: 'run sandboxread', wrapper: anyOut }), once({ tag: 'red-done', env: {}, text: 'run permdeny', wrapper: doneOnly, wantCard: false })]);
  ok(r1.cards.length === 0 && r1.failed >= 1, 'RED CONTROL (the tool road cut — the release\'s wrapper): the failed command reaches the chat as a failed tool and NOTHING says why — the card leg is RED there', JSON.stringify(r1));
  ok(r1t.cards.length === 0, 'RED CONTROL tip-reader (r6378: the tip read only a step\'s error object): the REAL line — DONE, no error, «Command failed to run: …» — gives NO card — the real-scene leg is RED there', JSON.stringify(r1t));
  ok(r2.cards.length === 0, 'RED CONTROL (the stderr road cut, the tool road kept): the words on stderr say nothing — the stderr leg is RED there', JSON.stringify(r2));
  ok(r3.cards.length === 1, 'RED CONTROL (a match on any output): a command that RAN shows the card — the «no card» leg is RED there', JSON.stringify(r3));
  ok(r4.failed === 0 && r4.completed === 0, 'RED CONTROL done-only (the release: only a DONE step closes): the ERROR step is never closed — its card stays «in progress» — the (c) leg is RED there', JSON.stringify(r4));
  // r6378 (d): THE CLI's OWN «--mode auto is not available for this account; continuing in the default mode.» (MEASURED, on stderr
  // before its init) is said to the person ONCE a conversation, quoted — nothing else changes; a resume of that conversation says nothing
  const AUTO = { AGY_WEBUI_MODE: 'auto', AGY_STUB_AUTO_UNAVAILABLE: '1' };
  const modeNotes = (h) => h.all('notice', (r) => r.noticeKind === 'mode-unavailable');
  const DM = fs.mkdtempSync(path.join(ROOT, 'mode-auto-'));
  const wm = start({ dir: DM, env: AUTO });
  wm.send('hello there');
  await wm.until(() => turns(wm) >= 1);
  wm.send('hello again');
  await wm.until(() => turns(wm) >= 2);
  await sleep(150);
  const mn = modeNotes(wm), mconv = (wm.records.find((r) => r.type === 'acp' && r.kind === 'session_created') || wm.records.find((r) => r.sessionId) || {}).sessionId || null;
  const stubArgs = (() => { try { return fs.readFileSync(path.join(DM, 'stub.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => Array.isArray(x.argv) && x.argv.includes('--input-format')).map((x) => x.argv); } catch { return []; } })();
  ok(mn.length === 1 && mn[0].text === 'Antigravity says: «warning: --mode auto is not available for this account; continuing in the default mode.»' && stubArgs.length >= 1 && stubArgs.every((a) => a[a.indexOf('--mode') + 1] === 'auto'),
    '(d) the CLI\'s own sentence, QUOTED, once a conversation (two turns, one notice) — and the mode the person picked is still what the CLI is handed (nothing rewritten)', JSON.stringify({ notes: mn.map((n) => n.text), stubArgs }));
  await wm.stop();
  const wm2 = start({ dir: DM, env: { ...AUTO, ...(mconv ? { AGY_WEBUI_RESUME_ID: mconv } : {}) } });
  wm2.send('after the resume');
  await wm2.until(() => turns(wm2) >= 1);
  await sleep(150);
  ok(!!mconv && modeNotes(wm2).length === 0, '…a RESUME of that conversation says nothing new (the mark beside its mode record)', JSON.stringify({ mconv, n: modeNotes(wm2).length }));
  await wm2.stop();
  // r6411 (2): ACROSS A RESTART of the child inside ONE conversation (a set-model restarts it; the CLI prints its warning again) — still
  // said once
  const DR = fs.mkdtempSync(path.join(ROOT, 'mode-restart-'));
  const restartScene = async (wrapper) => {
    const dir = fs.mkdtempSync(path.join(DR, 'w-'));
    const w = start({ dir, env: AUTO, wrapper });
    w.send('hello there');
    await w.until(() => turns(w) >= 1);
    try { w.child.stdin.write(JSON.stringify({ type: 'set-model', model: 'gemini-3.8-flash-low' }) + '\n'); } catch { }
    await sleep(300);
    w.send('hello again');
    await w.until(() => turns(w) >= 2);
    await sleep(150);
    const starts = (() => { try { return fs.readFileSync(path.join(dir, 'stub.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((x) => Array.isArray(x.argv) && x.argv.includes('--input-format')).map((x) => x.argv); } catch { return []; } })();
    const r = { notes: modeNotes(w).length, starts: starts.length, auto: starts.every((a) => a[a.indexOf('--mode') + 1] === 'auto') };
    await w.stop();
    return r;
  };
  const rs = await restartScene(undefined);
  ok(rs.starts === 2 && rs.auto && rs.notes === 1, '(r6411) a RESTART of the child inside one conversation (a set-model; the CLI says its warning again at the second start) ⇒ still ONE notice', JSON.stringify(rs));
  const unguarded = copy('mode-warning-unguarded', '  if (modeWarnSaid) return true;\n', '');
  const unguarded2 = path.join(ROOT, 'data', 'bin', 'agy-wrapper-mode-warning-unguarded2.js');
  fs.writeFileSync(unguarded2, anchored(fs.readFileSync(unguarded, 'utf8'), '  if (mark) { try { if (fs.existsSync(mark)) return true; } catch { } keepModeWarnMark(id); }', '  if (mark) keepModeWarnMark(id);', 'data/bin/agy-wrapper.js (mode-warning-unguarded)'));
  const ru = await restartScene(unguarded2);
  ok(ru.starts === 2 && ru.notes === 2, 'RED CONTROL mode-warning-unguarded (no once guard, no mark read): the restart says it TWICE — the restart leg is RED there', JSON.stringify(ru));
  const noWarn = copy('no-mode-warning', '  if (modeUnavailable(line, from || child)) return;', '');
  const DM3 = fs.mkdtempSync(path.join(ROOT, 'mode-auto-red-'));
  const wm3 = start({ dir: DM3, env: AUTO, wrapper: noWarn });
  wm3.send('hello there');
  await wm3.until(() => turns(wm3) >= 1);
  await sleep(150);
  ok(turns(wm3) === 1 && modeNotes(wm3).length === 0, 'RED CONTROL (a copy that never reads the line): the turn ends and the CLI\'s sentence reaches no one — the (d) leg is RED there', JSON.stringify({ turns: turns(wm3), notes: modeNotes(wm3).length }));
  await wm3.stop();
  // B-2063 (主开发 r15087): since 1.5.19 the CLI's warning for a missing terminal sandbox carries its REASON (its changelog; the words not
  // established): a line that begins as the measured one does, about the mode WE sent, is quoted whole and bounded. Every line below but
  // the measured one is this suite's OWN, never seen on the program — each says PLANTED
  const MEASURED = 'warning: --mode auto is not available for this account; continuing in the default mode.';
  const REASON = 'warning: --mode auto cannot run here: PLANTED REASON <b>no terminal sandbox</b>; continuing in the default mode.';
  const OTHER_MODE = 'warning: --mode plan PLANTED, a mode this process was not handed.', OTHER_FLAG = 'warning: --model auto PLANTED, another flag.';
  const LONG = `warning: --mode auto PLANTED ${'x'.repeat(2000)}`;
  const quoted = (l) => `Antigravity says: «${l}»`;
  // a scene is judged only whole: ONE turn ended in it (`turns`), so «nothing was quoted» is never «nothing ran»
  const warned = async (lines, { wrapper, mode = 'auto', cli, args, env = {} } = {}) => {
    const dir = fs.mkdtempSync(path.join(ROOT, 'mode-reason-')), w = start({ dir, env: { AGY_WEBUI_MODE: mode, AGY_STUB_AUTO_UNAVAILABLE: lines.join('\n'), ...env }, wrapper, cli, args });
    w.send('hello there');
    await w.until(() => turns(w) >= 1);
    await sleep(150);
    const r = { turns: turns(w), said: modeNotes(w).map((n) => n.text), cards: cards(w).length, skips: w.all('permission_request').length };
    await w.stop();
    return r;
  };
  const reads = (r, ...want) => r.turns === 1 && JSON.stringify(r.said) === JSON.stringify(want.map(quoted));
  const oneSentence = copy('one-sentence-warning', 'if (!m || !(MODE_MEASURED_RE.test(m[0]) || (modesSentOf.get(from) || []).includes(m[1]))) return false;', 'if (!m || !MODE_MEASURED_RE.test(m[0])) return false;');
  const anyMode = copy('any-mode-warning', 'if (!m || !(MODE_MEASURED_RE.test(m[0]) || (modesSentOf.get(from) || []).includes(m[1]))) return false;', 'if (!m) return false;');
  const [reason, measured, long, redOne, redAny] = await Promise.all([warned([REASON, REASON]), warned([OTHER_FLAG, OTHER_MODE, MEASURED]), warned([LONG]), warned([REASON], { wrapper: oneSentence }), warned([OTHER_FLAG, OTHER_MODE, MEASURED], { wrapper: anyMode })]);
  ok(reads(reason, REASON), 'B-2063: a warning about the mode we sent is quoted WHOLE, its reason with it, as text, once — the reason is this suite\'s own words', JSON.stringify(reason));
  ok(reads(measured, MEASURED), 'B-2063: the line measured on 1.5.20 reads as before; a warning about another flag (--model) or a mode we did not send (--mode plan), said before it, is not quoted', JSON.stringify(measured));
  ok(long.turns === 1 && long.said.length === 1 && long.said[0] === quoted(`${LONG.slice(0, 600)}…`), 'B-2063: a line past the bound is cut at 600 characters and says so (…)', JSON.stringify(long.said.map((x) => x.length)));
  ok(reads(redOne), 'RED CONTROL (the release\'s reader, the ONE measured sentence): the turn ends and a warning that carries its reason reaches no one', JSON.stringify(redOne));
  ok(reads(redAny, OTHER_MODE), 'RED CONTROL (a copy that never asks which mode was sent): the line about --mode plan is quoted, and the true one is lost to the once', JSON.stringify(redAny));
  // WHO SET THE MODE (the review round). The settings row's extra args are on the command line WE start: both spellings are read there.
  // A person's own launcher adds its flags past our sight: the MEASURED sentence is quoted there too, as the release did
  const LAUNCHER = path.join(ROOT, 'agy-launcher.sh');
  fs.writeFileSync(LAUNCHER, `#!/bin/sh\nexec "${process.execPath}" "${STUB}" "$@" --mode auto\n`, { mode: 0o755 });
  const CASED = REASON.replace('--mode auto', '--mode Auto');
  const pickedOnly = copy('picked-mode-only', '  modesSentOf.set(child, modesIn(args));', '  modesSentOf.set(child, state.mode ? [state.mode] : []);');
  const sentOnly = copy('sent-mode-only', 'if (!m || !(MODE_MEASURED_RE.test(m[0]) || ', 'if (!m || !(');
  // THE LINE IS TAKEN: a reason may name the sandbox's own failing words and an approval — no command failed, no step was skipped
  const BOTH = 'warning: --mode auto PLANTED: connecting to sandbox server refused, needs approval; continuing in the default mode.';
  const alsoRead = copy('mode-warning-read-on', '  if (modeUnavailable(line, from || child)) return;', '  modeUnavailable(line, from || child);');
  const [extra, extraEq, launched, taken] = await Promise.all([warned([CASED], { mode: '', args: ['--mode', 'Auto'] }), warned([REASON], { mode: '', cli: LAUNCHER, args: ['--mode=auto'] }), warned([MEASURED], { mode: '', cli: LAUNCHER }), warned([BOTH], { env: SBX })]);
  const [redPicked, redSent, redTaken] = await Promise.all([warned([CASED], { mode: '', args: ['--mode', 'Auto'], wrapper: pickedOnly }), warned([MEASURED], { mode: '', cli: LAUNCHER, wrapper: sentOnly }), warned([BOTH], { env: SBX, wrapper: alsoRead })]);
  ok(reads(extra, CASED) && reads(extraEq, REASON), 'B-2063: a mode that comes only from the settings row\'s extra args («--mode Auto», «--mode=auto») is one WE sent: its warning is quoted', JSON.stringify({ extra, extraEq }));
  ok(reads(redPicked), 'RED CONTROL (a copy that knows only the picked mode): the turn ends and the extra args\' warning reaches no one', JSON.stringify(redPicked));
  ok(reads(launched, MEASURED), 'B-2063: a person\'s own launcher that adds --mode auto itself — the measured sentence is quoted, as in the release', JSON.stringify(launched));
  ok(reads(redSent), 'RED CONTROL (a copy that quotes only for a mode we sent): the turn ends and the launcher\'s warning reaches no one', JSON.stringify(redSent));
  ok(reads(taken, BOTH) && taken.cards === 0 && taken.skips === 0, 'B-2063: a warning whose reason names the sandbox\'s failing words and an approval is that warning alone — no «could not run that command» card, no «skipped» card', JSON.stringify(taken));
  ok(redTaken.turns === 1 && redTaken.cards === 1 && redTaken.skips === 1, 'RED CONTROL (a copy that reads the line on): the same start draws both false cards', JSON.stringify(redTaken));
  ok(!WSRC.includes('sandboxModeNote') && !WSRC.includes('AGY_WEBUI_SANDBOX_MODE_SET') && !read('src/adapters/agy.js').includes('AGY_WEBUI_SANDBOX_MODE_SET'), 'PIECE 3 LEFT THIS UNIT (r6248): no default mode, no note saying one — nothing of it in the wrapper or the adapter');
}

console.log('⑧ the create never waits: the hub\'s fact or a paired machine\'s, read (r6246 (B))');
{
  const WC = require(path.join(REPO, 'src/ws-create.js'));
  const thenable = (x) => !!x && typeof x.then === 'function';
  MP._nestedProcReset();
  // the create reads with the hub's own env: the lanes' switch is lifted for this leg only — the starter is PLANTED, nothing real runs
  const laneSwitch = process.env.VS_NO_REAL_CLI;
  delete process.env.VS_NO_REAL_CLI;
  MP.useStarter(() => sleep(60).then(() => starterAnswer('ok'))); MP.armSandboxCheck({ processHome: STAND_IN_HOME });
  const h0 = WC.sandboxFactNow(null, undefined);
  await sleep(250);
  const h1 = WC.sandboxFactNow(null, undefined);
  if (laneSwitch !== undefined) process.env.VS_NO_REAL_CLI = laneSwitch;
  ok(h0 === null && !thenable(h0) && h1 && h1.state === 'ok', 'THE HUB\'s OWN: a create reads null while the check runs (it never waits — the CLI starts, the card says «no answer yet»), the fact once answered', JSON.stringify({ h0, h1 }));
  MP.useStarter(null); MP._nestedProcReset();
  let asked = 0;
  const dmOf = (facts) => ({ sandboxFactNow: () => { asked++; return facts; } });
  const hosts = (dm) => ({ connectedDevice: (id) => (id === 'h-1' ? dm : null) });
  const p1 = WC.sandboxFactNow(hosts(dmOf({ state: 'refused', why: 'x'.repeat(300), at: 7, extra: 1 })), 'h-1');
  const p2 = WC.sandboxFactNow(hosts(dmOf(null)), 'h-1');
  const p3 = WC.sandboxFactNow(hosts({}), 'h-1');
  const p4 = WC.sandboxFactNow(hosts(dmOf({ state: 'ok' })), 'h-2');
  const p5 = WC.sandboxFactNow({ connectedDevice: () => { throw new Error('boom'); } }, 'h-1');
  ok(p1 && p1.state === 'refused' && p1.why.length === 200 && p1.at === 7 && !('extra' in p1) && p2 === null && p3 === null && p4 && p4.state === 'no-check' && p4.why === 'no device agent is linked to this machine, so its check cannot be asked' && p5 === null && asked === 2 && ![p1, p2, p3, p4, p5].some(thenable),
    'A PAIRED MACHINE (a stand-in machine handle): the answer its link holds, reshaped and bounded — none yet or a throw: null; NO device agent linked (reached by ssh alone, or its link down): no check possible, and why (r6325 (2b)); never a promise', JSON.stringify({ p1, p4, asked }));
  const WCS = read('src/ws-create.js');
  const needle = "const sandboxFact = harness && harness.sandbox && harness.sandbox.needs === 'nested-proc' ? sandboxFactNow(hosts, data.hostId) : null;";
  const at = WCS.indexOf(needle), specAt = WCS.indexOf('const sessionSpec = adapter.buildSessionArgs({', at);
  ok(at > 0 && specAt > at && !/await\s+sandboxFact/.test(WCS) && WCS.includes("sandbox: harness && harness.sandbox ? { words: harness.sandbox.failWords || '', fact: sandboxFact } : null,"),
    'ws-create reads THAT fact (found, before it builds the spawn) and awaits nothing of it; the spawn carries the words and the fact', JSON.stringify({ at, specAt }));
  const { AgyAdapter } = require(path.join(REPO, 'src/adapters/agy.js'));
  const agy = new AgyAdapter({ command: '/stand-in/agy', chatWrapper: '/w.js', harnessId: 'antigravity' });
  const spec = agy.buildSessionArgs({ mode: 'chat', permissionMode: '', sandbox: { words: 'connecting to sandbox server', fact: { state: 'refused', why: 'w' } } });
  const specNone = agy.buildSessionArgs({ mode: 'chat', permissionMode: '', sandbox: { words: 'connecting to sandbox server', fact: null } });
  const spec0 = agy.buildSessionArgs({ mode: 'chat', permissionMode: '' });
  ok(spec.env.AGY_WEBUI_SANDBOX_WORDS === 'connecting to sandbox server' && JSON.parse(spec.env.AGY_WEBUI_SANDBOX_FACT).state === 'refused' && specNone.env.AGY_WEBUI_SANDBOX_FACT === '' && !spec.env.AGY_WEBUI_MODE
    && !('AGY_WEBUI_SANDBOX_WORDS' in spec0.env), 'the chat spawn carries the card\'s words and the machine\'s fact (none: empty — the card says «no answer yet»), never a mode of ours', JSON.stringify(spec.env));
  // RED: the tip's create, which AWAITED the read
  const WSRC0 = read('src/ws-create.js');
  const AWAITS = M.load('src/ws-create.js', anchored(WSRC0, 'function sandboxFactNow(hosts, hostId) {', 'async function sandboxFactNow(hosts, hostId) {', 'src/ws-create.js'), 'create-awaits');
  const red = AWAITS.sandboxFactNow(hosts(dmOf({ state: 'ok' })), 'h-1');
  ok(thenable(red), 'CONTROL create-awaits (the tip\'s awaited read): the create holds a promise to wait on — the «never a promise» leg is RED there');
}

console.log('⑥ red controls (patched copies outside the tree)');
{
  const ANY = mpCopy('  if (a.code === 0) return null;', '  if (true) return null;', 'any-exit-ok');
  const r1 = await ANY.nestedProcFact({ run: () => Promise.resolve(REFUSED), platform: 'linux', env: {} });
  ok(r1.state === 'ok', 'CONTROL any-exit-ok (a check that does not read what failed — like one that reads only a switch): the refused machine reads «ok», so ① is RED there', JSON.stringify(r1));
  const NOGATE = mpCopy("    : !run && env.VS_NO_REAL_CLI === '1' ?", '    : false ?', 'no-lane-gate');
  let asked = 0;
  NOGATE.useStarter(() => { asked++; return Promise.resolve(starterAnswer('ok')); }); NOGATE.armSandboxCheck({ processHome: STAND_IN_HOME });
  const r2 = await NOGATE.nestedProcFact({ platform: 'linux', env: { VS_NO_REAL_CLI: '1' } });
  ok(asked === 2 && r2.state === 'ok', 'CONTROL no-lane-gate (the check run on a lane or test machine): namespaces are made there (both steps), so ①\'s «never runs» leg is RED', JSON.stringify({ asked, r2 }));
  // THE TIP's SINGLE STEP (主开发 r6244 (5)): only the full command, any exit above 0 «refused» — the first-step-refused host
  const ONE = mpCopy('step(USERNS_ARGV).then(', 'Promise.resolve({ code: 0 }).then(', 'single-step');
  const r4 = await ONE.nestedProcFact({ run: () => Promise.resolve(NO_USERNS), platform: 'linux', env: {} });
  ok(r4.state === 'refused', 'CONTROL single-step (the tip\'s verdict: the full command alone): a host whose user namespace itself is refused reads «refused» — the roster would alarm on the most common desktop Linux — so ①\'s «userns-closed» leg is RED there', JSON.stringify(r4));
  for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 7 })) ok(c.pass, c.name, c.detail);
}
MP.useStarter(null); MP._nestedProcReset();
fs.rmSync(ROOT, { recursive: true, force: true });
report();
