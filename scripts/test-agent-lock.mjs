#!/usr/bin/env node
// THE AGENT'S ONE-INSTANCE LOCK (主开发 2026-11-17, found by the pod design's skeptic): the lock file lives in the agent's
// state folder — in a fleet pod the home volume, which outlives the container. A killed container's agent dies without
// its exit handler and the lock keeps its pid; the next container's FRESH process table can hand the new agent THE SAME
// pid, and the agent read its own lock as «a genuine second instance» and refused to start, for good. A lock that names
// THIS process is stale by definition. Each leg starts the REAL agent (src/agentd/agentd.js) in its own scratch root.
// RED control: the release's agent (a mutant without the own-pid test) refuses its own pid.
// §3 B-8475 — A LIVE PID BLOCKS ONLY WHEN IT IS AN AGENT OF THIS ROOT: the next container's fresh pid numbers can give the dead
// agent's pid to another agent there (the hub's own local agent, the default root): the agent of THIS root starts. RED
// control: the checkpoint's agent (no root test) refuses.
// The root is read from /proc as UTF-8: a genuine agent of a non-ASCII root still blocks (RED control: the latin1 read); roots
// compare canonically: a symlinked spelling of this root still blocks (RED control: path.resolve); a lock naming one of the
// agent's own threads is stale (isOwnThread + the agent's line).
// §4 B-8475 — THE IMAGE'S USER BOOT HOOK (scripts/vibespace-agentd-install.sh, its functions run in a real bash): registered
// only where the image's entrypoint runs the hook; once per root right under the hook's `#!` line (at the top of a hook
// without one; a hand-written `exit 0` stays last); a re-install keeps one block; the hook is written THROUGH a symlink with
// its mode kept (a new hook is 0600); only a whole begin…end pair is dropped (a begin without its end is left, and said); a
// hook with nothing to drop is never rewritten; the hook run as the entrypoint runs it starts the agent from its own files
// (a stand-in node) in a clean environment and skips a root without them; a person's hook ending in `wait` returns while the
// agent runs on (the block is a subshell — RED control: the block without it hangs the hook); same_root compares canonically;
// root_of_pid reads a live pid's root by the
// agent's rule, and the take-over and the retire stop only an agent of THAT root; the hub's ssh unpair ships the same
// functions on `bash -s`. RED controls: a registration that writes no block — the container start starts nothing; the
// first tip's drop (to the end of the file) — the owner's lines after a lone begin vanish.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratchDir, endDaemonsAndWait } from './scratch.mjs';   // FIRST of the lib imports (B-a2fc slice C: the stamped root and the birth-record end)
import { mutantCopies } from './mutant-copy.mjs';
import { idOf, endId } from './lib/ends-by-identity.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
let pass = 0, fail = 0;
const ok = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AGENT = 'src/agentd/agentd.js';
const MUT = mutantCopies('agent-lock', REPO);
// B-7e49 (主开发 r9310 / r9355, lane bl-ci): the RED CONTROL whose RUN costs seconds — the block without its subshell, a hook that
// never returns judged by its spawnSync timeout (4.0 s alone) — runs in the heavy twin scripts/test-agent-lock-reds.mjs
// (AGENT_LOCK_REDS=1, this whole file), moved verbatim (guarded, never re-indented); its law keeps its GREEN leg here (a
// person's hook ending in `wait` RETURNS while the agent runs on)
const REDS = process.env.AGENT_LOCK_REDS === '1';
const ANCHOR = (src, a, name) => { if (!src.includes(a)) { console.error(`  ✗ the anchor of the control «${name}» is not in the source`); process.exitCode = 1; return null; } return a; };
const rootlessAgent = (() => {   // B-8475's RED control: the checkpoint's agent — no root test on a live pid
  const src = fs.readFileSync(path.join(REPO, AGENT), 'utf8');
  const A = ANCHOR(src, " && LH.holdsRoot(pid, ROOT) !== false) { blockingPid = pid; return false; }", 'rootless agent');
  return A ? MUT.write(AGENT, src.split(A).join(') { blockingPid = pid; return false; }'), 'rootless') : null;
})();
const releaseAgent = (() => {
  const src = fs.readFileSync(path.join(REPO, AGENT), 'utf8');
  const A = "        if (pid === process.pid) { fs.unlinkSync(LOCK); continue; }\n";
  return src.includes(A) ? MUT.write(AGENT, src.split(A).join(''), 'release') : null;
})();
// r4263: THE SLOW CASE, PLACED (never load): the release's agent with a stall of STALL_MS placed right before its lock check — the
// hosted run's slow refusal, made certain on any machine
const STALL_MS = 800;
const stalledReleaseAgent = (() => {
  const src = fs.readFileSync(path.join(REPO, AGENT), 'utf8');
  const A = "        if (pid === process.pid) { fs.unlinkSync(LOCK); continue; }\n", S = ANCHOR(src, 'if (!acquireSingleton()) {\n  process.stderr.write(`vibespace-device: already running', 'the stall before the lock check');
  return src.includes(A) && S ? MUT.write(AGENT, src.split(A).join('').split(S).join(`Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ${STALL_MS}); ` + S), 'release-stalled') : null;
})();
const roots = [];
// B-a2fc slice C (主开发 r11469 / r11642): ONE root, minted by scratchDir under /tmp and STAMPED with this run's record; every leg's root is a
// fresh folder in it (mkRoot and the legs below). The end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and
// ends every agent under it by its own birth record (endDaemonsAndWait), then the root; each leg still ends its own children first
const SCR = scratchDir('agentlock');
process.on('exit', () => { try { endDaemonsAndWait(SCR); } catch { } try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const mkRoot = () => { const r = fs.mkdtempSync(path.join(SCR, 'agentlock-')); roots.push(r); fs.mkdirSync(path.join(r, 'agentd', 'state'), { recursive: true }); return r; };
const envOf = (root) => ({ PATH: process.env.PATH, HOME: root, VIBESPACE_AGENTD_ROOT: path.join(root, 'agentd'), VIBESPACE_SKIP_AGENT_HOOKS: '1', VS_NO_REAL_CLI: '1' });
const lockOf = (root) => path.join(root, 'agentd', 'state', 'agentd.lock');
// start the agent. «STARTED» IS A FACT OF THE AGENT's OWN (主开发 r4263, the final hosted run of 2.369.419, 45603569761: Node 22 at
// load 6): the lock WRITTEN BY THE AGENT ITSELF — its exclusive create holds exactly its pid, no newline (src/agentd/agentd.js
// acquireSingleton), which only an agent that passed its lock check writes; every planted lock differs (another pid, or the own-pid
// scene's shell `echo $$`, which ends in a newline). «REFUSED» = its EXIT. The wait is on one of the two — never a span of time: the
// release's helper called the agent started when the lock named it for five looks of 50 ms, and on a loaded runner the release's agent
// had not yet refused (exit 3) inside that quarter second. Bounded (RUN_BOUND_MS): the bound's expiry is a NAMED harness line, never a
// verdict. Each leg's child is watched once (watch) and read by its exit and its stderr's end
const RUN_BOUND_MS = 30000;
const watch = (child) => { const w = { exit: null, closed: false, err: '' }; child.stderr.on('data', (d) => { w.err += d; }); child.on('exit', (c) => { w.exit = c; }); child.on('close', () => { w.closed = true; }); return w; };
// (every lock a leg PLANTS ends in a newline — `echo $$`, String(pid) + '\n' — so no planted lock ever reads as the agent's own write)
const tookLock = (root, child) => { try { return fs.readFileSync(lockOf(root), 'utf8') === String(child.pid); } catch { return false; } };
const run = async (root, child, w = watch(child)) => {
  let took = false;
  for (const t0 = Date.now(); ; await sleep(20)) {
    if (tookLock(root, child)) { took = true; break; }
    if (w.exit !== null || Date.now() - t0 >= RUN_BOUND_MS) break;
  }
  const started = took && w.exit === null, timedOut = !took && w.exit === null;
  if (timedOut) ok(`HARNESS: the agent (pid ${child.pid}) neither wrote its own lock nor exited within ${RUN_BOUND_MS / 1000} s — no verdict is read from this start`, false, { root });
  if (w.exit === null) { try { child.kill('SIGTERM'); } catch { } }   // ours: by its own handle
  for (const t0 = Date.now(); !w.closed && Date.now() - t0 < 10000;) await sleep(20);   // its exit and the end of its stderr (the refusal's words)
  return { started, exit: w.exit, refusedSaid: /already running/.test(w.err), ...(timedOut ? { timedOut } : {}) };
};
// THE RELEASE's HELPER, kept ONLY as the harness's RED CONTROL (§1): «started» = the lock names the child's pid for five looks of
// 50 ms and the child still runs — a span of time a slow agent has not yet refused in
const guessStarted = async (root, child, w) => {
  let own = false;
  for (let t = 0; t < 100 && w.exit === null; t++) {
    let held = ''; try { held = fs.readFileSync(lockOf(root), 'utf8').trim(); } catch { }
    if (held === String(child.pid)) { own = true; if (t >= 4) break; }
    await sleep(50);
  }
  return w.exit === null && own;
};
// THE AGENT'S OWN PID IN THE LOCK: a shell writes its pid into the lock and EXECS the agent, which keeps that pid
const ownPidChild = (root, agentFile) => spawn('/bin/sh', ['-c', 'echo $$ > "$1"; exec "$2" "$3"', 'sh', lockOf(root), process.execPath, agentFile], { env: envOf(root), stdio: ['ignore', 'ignore', 'pipe'] });
const ownPid = (agentFile) => { const root = mkRoot(); return run(root, ownPidChild(root, agentFile)); };
const agentIn = (root, agentFile) => spawn(process.execPath, [agentFile], { env: envOf(root), stdio: ['ignore', 'ignore', 'pipe'] });

console.log('§1 a lock that names THIS process is stale — the agent takes it and starts');
const own = await ownPid(path.join(REPO, AGENT));
ok(`the agent handed the pid its lock already names STARTS (it removes the lock and takes it) — ${JSON.stringify(own)}`, gateOf(own.started) && !own.refusedSaid, own);
const red = releaseAgent ? await ownPid(releaseAgent) : null;
ok(`RED CONTROL (the release's agent, without the own-pid test): the same start REFUSES — «already running», exit 3 — ${JSON.stringify(red)}`, !!red && !red.started && red.exit === 3 && verdictOf(red.refusedSaid), red);
{   // r4263: the slow case PLACED — the release's agent stalled STALL_MS before its lock check, read by BOTH helpers at once
  const root = mkRoot(), child = stalledReleaseAgent ? ownPidChild(root, stalledReleaseAgent) : null, w = child ? watch(child) : null;
  const [guess, slow] = child ? await Promise.all([guessStarted(root, child, w), run(root, child, w)]) : [null, null];
  ok(`the release's agent STALLED ${STALL_MS} ms before its lock check (placed): the helper waits for its own act and reads the REFUSAL — exit 3, «already running», never a start — ${JSON.stringify(slow)}`, !!slow && !slow.started && slow.exit === 3 && verdictOf(slow.refusedSaid), slow);
  ok(`RED CONTROL (the release's helper — five looks of 50 ms): the SAME stalled refusal is read as a START (the hosted run's red, placed) — ${JSON.stringify({ guess })}`, guess === true, { guess, slow });
}

console.log('§2 the other two answers stand');
{
  const root = mkRoot();
  const gone = spawn('/bin/true'); const deadPid = gone.pid; await new Promise((r) => gone.on('exit', r));
  fs.writeFileSync(lockOf(root), String(deadPid) + '\n');   // planted as the shell's echo plants it (a newline): the agent's own write never ends in one
  const r = await run(root, agentIn(root, path.join(REPO, AGENT)));
  ok(`a lock holding a DEAD pid (${deadPid}) — the agent takes it and starts`, gateOf(r.started) && !r.refusedSaid, r);
}
{
  const root = mkRoot();
  // a live sibling agent: a process whose command line names an agent (as the lock check reads it)
  const sib = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)', 'vibespace-agentd-sibling'], { stdio: 'ignore', env: envOf(root) });   // an agent of THIS root (B-8475)
  await sleep(100);
  fs.writeFileSync(lockOf(root), String(sib.pid) + '\n');   // planted as the shell's echo plants it (a newline): the agent's own write never ends in one
  const r = await run(root, agentIn(root, path.join(REPO, AGENT)));
  try { sib.kill('SIGTERM'); } catch { }   // ours: by its own handle
  ok(`a lock holding a LIVE sibling agent (pid ${sib.pid}) — the agent still refuses, «already running», exit 3`, !r.started && r.exit === 3 && verdictOf(r.refusedSaid), r);
}
console.log('§3 B-8475 a live pid blocks only when it is an agent of THIS root');
const otherHolds = async (agentFile, envFor) => {
  const root = mkRoot(), other = mkRoot();
  const holder = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)', 'vibespace-agentd-other'], { stdio: 'ignore', env: envFor(other) });
  await sleep(100);
  fs.writeFileSync(lockOf(root), String(holder.pid) + '\n');   // planted as the shell's echo plants it (a newline): the agent's own write never ends in one
  const r = await run(root, agentIn(root, agentFile));
  try { holder.kill('SIGTERM'); } catch { }   // ours: by its own handle
  return r;
};
const otherRootEnv = (other) => ({ PATH: process.env.PATH, HOME: other, VIBESPACE_AGENTD_ROOT: path.join(other, 'agentd') });
const hubShapeEnv = (other) => ({ PATH: process.env.PATH, HOME: other });   // the hub's local agent: no root variable, ~/.vibespace/agentd
{
  const a = await otherHolds(path.join(REPO, AGENT), otherRootEnv);
  ok(`the lock holds a LIVE agent of ANOTHER root — the agent of this root takes the lock and STARTS — ${JSON.stringify(a)}`, gateOf(a.started) && !a.refusedSaid, a);
  const b = await otherHolds(path.join(REPO, AGENT), hubShapeEnv);
  ok(`…the hub's own local agent's shape (no root variable: its default ~/.vibespace/agentd under its HOME) — STARTS — ${JSON.stringify(b)}`, gateOf(b.started) && !b.refusedSaid, b);
  const LH = require(path.join(REPO, 'src/agentd/lock-holder.js'));
  const env = (o) => Object.entries(o).map(([k, v]) => `${k}=${v}`).join('\0') + '\0';
  ok('rootOfEnviron reads the agent\'s own rule: DEVICE_ROOT, then AGENTD_ROOT, then <HOME>/.vibespace/agentd; none ⇒ null; a name given twice ⇒ its FIRST value (getenv\'s)',
    LH.rootOfEnviron(env({ VIBESPACE_DEVICE_ROOT: '/d', VIBESPACE_AGENTD_ROOT: '/a', HOME: '/h' })) === '/d' && LH.rootOfEnviron(env({ VIBESPACE_AGENTD_ROOT: '/a', HOME: '/h' })) === '/a'
    && LH.rootOfEnviron(env({ HOME: '/h' })) === path.join('/h', '.vibespace', 'agentd') && LH.rootOfEnviron(env({ PATH: '/bin' })) === null
    && LH.rootOfEnviron('VIBESPACE_DEVICE_ROOT=/first\0VIBESPACE_DEVICE_ROOT=/second\0') === '/first');
  const deny = Object.assign(new Error('denied'), { code: 'EACCES' }), none = Object.assign(new Error('none'), { code: 'ENOENT' });
  ok('holdsRoot: this root ⇒ true, another ⇒ false; a block that cannot be read (EACCES: a non-dumpable process of this user) or no /proc (ENOENT) ⇒ null — the caller keeps today\'s answer, unknown stays a block',
    LH.holdsRoot(1, '/r', { read: () => env({ VIBESPACE_DEVICE_ROOT: '/r' }) }) === true && LH.holdsRoot(1, '/r', { read: () => env({ VIBESPACE_DEVICE_ROOT: '/x' }) }) === false
    && LH.holdsRoot(1, '/r', { read: () => { throw deny; } }) === null && LH.holdsRoot(1, '/r', { read: () => { throw none; } }) === null);
  {   // a root whose folder name is not ASCII: node decodes its env as UTF-8, so the block is read as UTF-8 too
    const uni = fs.mkdtempSync(path.join(SCR, 'agentlock-\u00e9-')); roots.push(uni); fs.mkdirSync(path.join(uni, 'agentd', 'state'), { recursive: true });
    const holder = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)', 'vibespace-agentd-same'], { stdio: 'ignore', env: envOf(uni) });
    await sleep(100);
    fs.writeFileSync(lockOf(uni), String(holder.pid) + '\n');   // planted as the shell's echo plants it (a newline): the agent's own write never ends in one
    const viaUtf8 = LH.holdsRoot(holder.pid, path.join(uni, 'agentd')), viaLatin1 = LH.holdsRoot(holder.pid, path.join(uni, 'agentd'), { read: (f) => fs.readFileSync(f, 'latin1') });
    const u = await run(uni, agentIn(uni, path.join(REPO, AGENT)));
    try { holder.kill('SIGTERM'); } catch { }   // ours: by its own handle
    ok(`a live agent of THIS root whose folder name is not ASCII (${path.basename(uni)}) BLOCKS — the second start refuses, «already running», exit 3 — ${JSON.stringify(u)}`, viaUtf8 === true && !u.started && u.exit === 3 && verdictOf(u.refusedSaid), { viaUtf8, u });
    ok('RED CONTROL: the same block read as latin1 (the first tip) answers «another root» for that genuine agent — two agents of one root would run', viaLatin1 === false, viaLatin1);
    fs.rmSync(uni, { recursive: true, force: true });
  }
  {   // a root reached through a SYMLINKED spelling (the image's /home/vibe → /home/<name>) is THAT root: compared canonically
    const real = mkRoot(), alias = real + '-alias'; fs.symlinkSync(real, alias); roots.push(alias);
    const holder = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)', 'vibespace-agentd-alias'], { stdio: 'ignore', env: { PATH: process.env.PATH, HOME: alias, VIBESPACE_AGENTD_ROOT: path.join(alias, 'agentd') } });
    await sleep(100);
    fs.writeFileSync(lockOf(real), String(holder.pid) + '\n');   // planted as the shell's echo plants it (a newline): the agent's own write never ends in one
    const viaCanon = LH.holdsRoot(holder.pid, path.join(real, 'agentd')), viaResolve = LH.holdsRoot(holder.pid, path.join(real, 'agentd'), { canon: path.resolve });
    const a2 = await run(real, agentIn(real, path.join(REPO, AGENT)));
    try { holder.kill('SIGTERM'); } catch { }   // ours: by its own handle
    ok(`a live agent of THIS root spelled through a symlink BLOCKS — the second start refuses, «already running» — ${JSON.stringify(a2)}`, viaCanon === true && !a2.started && a2.exit === 3 && verdictOf(a2.refusedSaid), { viaCanon, a2 });
    ok('RED CONTROL: the same roots compared as written (path.resolve, the first tips) answer «another root» — two agents of one root would run', viaResolve === false, viaResolve);
  }
  {   // a lock naming one of THIS agent's own threads (the pid space is shared) is stale
    let tids = []; try { tids = fs.readdirSync('/proc/self/task').map(Number).filter((t) => t !== process.pid); } catch { }
    const other = spawn('sleep', ['30'], { stdio: 'ignore' }); await sleep(50);
    const okT = typeof LH.isOwnThread === 'function' && tids.length > 0 && LH.isOwnThread(tids[0]) === true && LH.isOwnThread(process.pid) === false && LH.isOwnThread(other.pid) === false && LH.isOwnThread(0) === false;
    try { other.kill('SIGTERM'); } catch { }   // ours: by its own handle
    const AD = fs.readFileSync(path.join(REPO, AGENT), 'utf8');
    ok(`isOwnThread: a thread of this process (${tids[0]}) ⇒ true; this process's own pid, another process, 0 ⇒ false — and the agent treats a lock naming one of its own threads as stale, right after its own pid`,
      gateOf(okT) && verdictOf(AD.includes("        if (pid === process.pid) { fs.unlinkSync(LOCK); continue; }\n        if (LH.isOwnThread(pid)) { fs.unlinkSync(LOCK); continue; }")), { tids: tids.slice(0, 4) });
  }
  const red = rootlessAgent ? await otherHolds(rootlessAgent, otherRootEnv) : null;
  ok(`RED CONTROL (the checkpoint's agent, no root test): the same start REFUSES — «already running», exit 3 — ${JSON.stringify(red)}`, !!red && !red.started && red.exit === 3 && verdictOf(red.refusedSaid), red);
}

console.log('§4 B-8475 the image\'s user boot hook: the installer registers the agent\'s start there');
{
  const { spawnSync } = require('node:child_process');
  const SH = fs.readFileSync(path.join(REPO, 'scripts/vibespace-agentd-install.sh'), 'utf8');
  const B0 = "# >>> B-8475 THE IMAGE'S USER BOOT HOOK", B1 = '# <<< B-8475 <<<';
  const i0 = SH.indexOf(B0), i1 = SH.indexOf(B1);
  ok('the installer carries the hook\'s functions between their markers, before its TAKE OVER and PERSISTENCE parts (both use root_of_pid)',
    i0 > 0 && i1 > i0 && SH.indexOf('# TAKE OVER from a daemon already running') > i1 && SH.indexOf('# PERSISTENCE (the dead-Mac lesson') > i1);
  const FNS = i0 > 0 && i1 > i0 ? SH.slice(i0, i1 + B1.length) : '';
  ok('the fallback registers a DIAL pairing\'s start only where the image runs the hook (hook_runs_here), once the agent is up; a supervised start and a retired install drop their block',
    gateOf(SH.includes('  HOOK_WANTED=; if hook_runs_here && [ -s "$ROOT/state/dial.json" ]; then HOOK_WANTED=1; fi\n'))
    && gateOf(SH.includes('if daemon_up; then\n  if [ -n "${HOOK_WANTED:-}" ] && register_boot_hook; then started='))
    && gateOf(/\nelse\n  drop_hook_block "\$KEY" \|\| true/.test(SH)) && verdictOf(/drop_hook_block "\$K" \|\| true/.test(SH)));
  ok('the take-over and the retire stop a lock\'s pid only when it is an agent of THAT root (root_of_pid before each kill)',
    gateOf(SH.includes('OLDROOT=$(root_of_pid "$OLDPID"); if [ -n "$OLDROOT" ] && ! same_root "$OLDROOT" "$ROOT"; then OLDCMD="(an agent of another root)"; fi\n    case "$OLDCMD" in'))
    && verdictOf(/SR=\$\(root_of_pid "\$SP"\)\n\s+if \[ -n "\$SR" \] && ! same_root "\$SR" "\$HOME\/\.vibespace\/\$N"; then\n[^\n]*not stopped"\n\s+elif ! seen_agent "\$SP" "\$HOME\/\.vibespace\/\$N"; then/.test(SH)));   // r8020: the retire's stop is stop_sibling_agent's (the process the check saw)
  const T = fs.mkdtempSync(path.join(SCR, 'boothook-')); roots.push(T);
  const H = path.join(T, 'home'); fs.mkdirSync(H, { recursive: true });
  const HOOK = path.join(H, '.vibespace-init.sh');
  const mkDev = (name, withFiles = true) => { const R = path.join(H, '.vibespace', name); fs.mkdirSync(path.join(R, 'state'), { recursive: true }); fs.mkdirSync(path.join(R, 'current'), { recursive: true }); if (withFiles) { fs.writeFileSync(path.join(R, 'state', 'dial.json'), '{"url":"wss://hub.invalid/api/device-dial"}'); fs.writeFileSync(path.join(R, 'current', 'vibespace-device.js'), '// stand-in'); } return R; };
  const node = path.join(T, 'node'); fs.writeFileSync(node, `#!/bin/sh\necho "STARTED $VIBESPACE_DEVICE_ROOT env=\${VIBESPACE_HUB_ONLY:-clean}" >> ${JSON.stringify(path.join(T, 'started'))}\nenv > "$VIBESPACE_DEVICE_ROOT/state/agent.env.tmp" && mv "$VIBESPACE_DEVICE_ROOT/state/agent.env.tmp" "$VIBESPACE_DEVICE_ROOT/state/agent.env"\n`, { mode: 0o755 });
  const R1 = mkDev('device@a'), R2 = mkDev('device@b'), R3 = mkDev('device@c', false);
  for (const R of [R1, R2, R3]) fs.writeFileSync(path.join(R, 'state', 'node-path'), node);
  const fns = (fnsText) => { const f = path.join(T, 'fns-' + (fns.n = (fns.n || 0) + 1) + '.sh'); fs.writeFileSync(f, fnsText); return f; };
  const bashIn = (fnsFile, body) => spawnSync('bash', ['-c', `set -euo pipefail; HOME=${JSON.stringify(H)}; . ${JSON.stringify(fnsFile)}; ${body}`], { encoding: 'utf8' });
  const reg = (f, R, K) => bashIn(f, `ROOT=${JSON.stringify(R)}; KEY=${K}; register_boot_hook`);
  const F = fns(FNS);
  // where the hook is run: the image's entrypoint is there AND names the hook
  const runner = (text) => { const f = path.join(T, 'runner-' + (runner.n = (runner.n || 0) + 1)); if (text != null) fs.writeFileSync(f, text, { mode: 0o755 }); return f; };
  const runs = (f) => bashIn(F, `HOOK_RUNNER=${JSON.stringify(f)}; hook_runs_here`).status;
  const rYes = runs(runner('#!/bin/sh\nif [ -f "$HOME/.vibespace-init.sh" ]; then bash "$HOME/.vibespace-init.sh"; fi\n')), rNo = runs(runner('#!/bin/sh\nexec node server.js\n')), rNone = runs(runner(null));
  ok(`hook_runs_here: an entrypoint that runs ~/.vibespace-init.sh ⇒ yes; one that does not, or none ⇒ no (the honest «NO persistence» stays) — ${rYes},${rNo},${rNone}`, rYes === 0 && rNo !== 0 && rNone !== 0);
  const handWritten = '#!/bin/bash\n# the owner\'s own hook\necho own-line\nexit 0\n';
  fs.writeFileSync(HOOK, handWritten);
  const r1 = reg(F, R1, 'device-a'), r1b = reg(F, R1, 'device-a'), r2 = reg(F, R2, 'device-b'), r3 = reg(F, R3, 'device-c');
  const text = fs.readFileSync(HOOK, 'utf8');
  const blocks = (k, t = text) => t.split(`# >>> vibespace-device ${k} >>>`).length - 1;
  ok(`registered once per root, right under the hook's #! line; the owner's lines and its final «exit 0» stay, last — ${[r1, r1b, r2, r3].map((r) => r.status).join(',')}`,
    gateOf([r1, r1b, r2, r3].every((r) => r.status === 0)) && blocks('device-a') === 1 && blocks('device-b') === 1 && gateOf(text.startsWith('#!/bin/bash\n# >>> vibespace-device ')) && verdictOf(text.trimEnd().endsWith('echo own-line\nexit 0')), text.slice(0, 400));
  fs.rmSync(path.join(T, 'started'), { force: true });
  const tok = ['CLAUDE', 'CODE', 'OAUTH', 'TOKEN'].join('_');   // a credential NAME, built at runtime (no secret-shaped fixture)
  const BOOT_ENV = { PATH: process.env.PATH, HOME: H, LANG: 'C.UTF-8', VIBESPACE_HUB_ONLY: 'leaked', VIBESPACE_INSTANCE_NAME: 'pod-1', HTTPS_PROXY: 'http://proxy.invalid:3128', NODE_EXTRA_CA_CERTS: '/etc/ssl/company-ca.pem', npm_config_cache: '/tmp/npm', PORT: '3456', NODE_OPTIONS: '--max-old-space-size=64', [tok]: 'x', AGENT_BROWSER_PROFILE: 'p' };
  const boot = spawnSync('bash', [HOOK], { encoding: 'utf8', env: BOOT_ENV });
  // (主开发 r1324: the hook starts each agent in the BACKGROUND — setsid … & — so its lines come when the stand-in runs: waited on the wall
  // clock, bounded, the wait said; never a count of looks)
  const tS = Date.now(); let started = ''; while (Date.now() - tS < 10000 && started.split('\n').filter(Boolean).length < 2) { await sleep(50); try { started = fs.readFileSync(path.join(T, 'started'), 'utf8'); } catch { } }
  const startedMs = Date.now() - tS;
  ok(`the hook run as the entrypoint runs it STARTS each registered agent from its own files (the stand-in node), and skips a root without them — ${JSON.stringify(started)} · own-line ${/own-line/.test(boot.stdout)} (its lines waited ${startedMs} ms)`,
    boot.status === 0 && gateOf(/own-line/.test(boot.stdout)) && gateOf(started.includes(`STARTED ${R1}`)) && gateOf(started.includes(`STARTED ${R2}`)) && !started.includes(R3), { started, status: boot.status });
  ok('…and a VIBESPACE_* name of the entrypoint\'s own (the hub\'s) never reaches the agent',
    started.split('\n').filter(Boolean).length === 2 && !started.includes('env=leaked') && (started.match(/env=clean/g) || []).length === 2, started);
  // ONE ENVIRONMENT RULE FOR THE AGENT'S START (主开发's B-8475 verdict, as if a must): the boot start carries what the product's
  // own rule for the device agent keeps (src/agent-env.js daemonEnv — a DENY list: the proxy, the CA store, the locale stay;
  // the hub's VIBESPACE_*, npm_*, AGENT_BROWSER_* and the operational / credential names go) — name for name
  const AGE = require(path.join(REPO, 'src/agent-env.js'));
  const envOfAgent = (R) => { const o = {}; try { for (const l of fs.readFileSync(path.join(R, 'state', 'agent.env'), 'utf8').split('\n')) { const i = l.indexOf('='); if (i > 0) o[l.slice(0, i)] = l.slice(i + 1); } } catch { } return o; };
  // THE STAND-IN'S ENVIRONMENT, WAITED FOR — NEVER ONE READ (主开发 r1324: on the hotfix's release mirror 44910004129, fast 2/2 at load 6.6–7.1,
  // the RED CONTROL read agent.env the instant the stand-in's `env > file` had created it EMPTY: every name «lacked», the root too). The
  // stand-in writes its STARTED line first and its environment after, through a shell redirection that creates the file before `env` fills
  // it — the file's EXISTING is not the fact. The fact: the file holds names EVERY start keeps (PATH, HOME and the root — the short allow
  // list keeps them too) and reads the same twice, 50 ms apart. Bounded (10 s), the wait said in the leg. And the stand-in writes it WHOLE
  // (a temp file renamed): an env that writes line by line (uutils' — this box's /usr/bin/env) can pause mid-dump past two equal reads
  const envSettled = async (R) => { const t0 = Date.now(); let prev = null; while (Date.now() - t0 < 10000) { let txt = ''; try { txt = fs.readFileSync(path.join(R, 'state', 'agent.env'), 'utf8'); } catch { } if (txt && txt === prev && /^PATH=/m.test(txt) && /^HOME=/m.test(txt) && /^VIBESPACE_DEVICE_ROOT=/m.test(txt)) return { settled: true, ms: Date.now() - t0 }; prev = txt; await sleep(50); } return { settled: false, ms: Date.now() - t0 }; };
  const parity = (got) => { const want = AGE.daemonEnv(BOOT_ENV), off = []; for (const k of Object.keys(BOOT_ENV)) if ((k in got) !== (k in want)) off.push(`${k}: agent ${k in got ? 'has' : 'lacks'}, rule ${k in want ? 'keeps' : 'drops'}`); if (got.VIBESPACE_DEVICE_ROOT !== R1) off.push('root'); return off; };
  const e1 = await envSettled(R1), g1 = envOfAgent(R1), off1 = parity(g1);
  ok(`the boot start carries what the device agent's own env rule keeps (daemonEnv), name for name: the proxy, the CA store, the locale kept; the hub's VIBESPACE_*, npm_*, AGENT_BROWSER_*, PORT, NODE_OPTIONS and the credential name dropped — ${off1.length ? off1.join(' · ') : 'all ' + Object.keys(BOOT_ENV).length + ' names agree'} (its environment waited ${e1.ms} ms${e1.settled ? '' : ', NEVER SETTLED'})`, gateOf(e1.settled) && Object.keys(g1).length > 0 && off1.length === 0 && g1.HTTPS_PROXY === BOOT_ENV.HTTPS_PROXY && g1.NODE_EXTRA_CA_CERTS === BOOT_ENV.NODE_EXTRA_CA_CERTS, off1);
  const caseLine = (re) => { const m = re.exec(FNS); return m ? m[1].split('|') : null; };
  const shKeep = caseLine(/\n\s+(VIBESPACE_API\|[A-Z_|]+)\) ;;\n/), shDrop = caseLine(/\n\s+VIBESPACE_\*\|npm_\*\|AGENT_BROWSER_\*\|([A-Z_|]+)\) unset /);
  const sameSet = (a, b) => !!a && a.length === b.length && b.every((x) => a.includes(x));
  ok(`census: the boot block's kept names ARE DAEMON_ENV_KEEP (${shKeep ? shKeep.length : 0}) and its dropped names AGENT_ENV_DROP (${shDrop ? shDrop.length : 0}) — one rule, spelled from src/agent-env.js`, gateOf(sameSet(shKeep, [...AGE.DAEMON_ENV_KEEP])) && verdictOf(sameSet(shDrop, [...AGE.AGENT_ENV_DROP])), { shKeep, shDrop });
  ok('CONTROL: a census that lost one kept name goes red', !sameSet(shKeep && shKeep.slice(1), [...AGE.DAEMON_ENV_KEEP]));
  // …and the PREFIX rules: every `k.startsWith('…')` drop in agentEnv's own source is a `<prefix>*` of the block's drop line
  const AES = fs.readFileSync(path.join(REPO, 'src/agent-env.js'), 'utf8'), a0 = AES.indexOf('function agentEnv('), a1 = AES.indexOf('\nfunction ', a0 + 10);
  const jsPre = a0 >= 0 ? [...AES.slice(a0, a1 > a0 ? a1 : undefined).matchAll(/k\.startsWith\('([A-Za-z_]+)'\)/g)].map((m) => m[1]) : [];
  const shPre = ((/\n\s+((?:[A-Za-z_]+\*\|)+)[A-Z_|]+\) unset /.exec(FNS) || [])[1] || '').split('|').filter(Boolean).map((x) => x.replace(/\*$/, ''));
  ok(`census: the block's prefix drops ARE agentEnv's own prefix rules (${shPre.join(', ')} ≡ ${jsPre.join(', ')})`, jsPre.length >= 3 && verdictOf(sameSet(shPre, jsPre)), { shPre, jsPre });
  ok('CONTROL: a prefix rule agentEnv gained (and the block did not) goes red', !sameSet(shPre, [...jsPre, 'NEWPREFIX_']));
  const before = fs.readFileSync(HOOK, 'utf8');
  const d1 = bashIn(F, 'drop_hook_block device-a'), dNone = bashIn(F, 'drop_hook_block device-zz');
  const after = fs.readFileSync(HOOK, 'utf8');
  ok('a retired root\'s block is dropped (the others and the owner\'s lines stay); dropping a key the hook does not hold changes nothing',
    d1.status === 0 && dNone.status === 0 && !after.includes('vibespace-device device-a >>>') && gateOf(after.includes('vibespace-device device-b >>>')) && gateOf(after.includes('echo own-line\nexit 0')) && before !== after);
  const ino2 = fs.statSync(HOOK).ino; bashIn(F, 'drop_hook_block device-zz');
  ok('…a hook with nothing to drop keeps its very file (same inode)', fs.statSync(HOOK).ino === ino2);
  // THE HUB'S SSH UNPAIR: the installer's own functions up to their end marker on `bash -s` stdin, then drop_hook_block KEY
  const MPW = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok('the ssh unpair ships the installer\'s functions (its own markers) on `bash -s` stdin and calls drop_hook_block with the key; its sshRun writes that stdin; no sed range on the hook',
    gateOf(require(path.join(REPO, 'src/server/dial-teardown.js')).MARKS.hook.join() === [B0, B1].join()) && gateOf(fs.readFileSync(path.join(REPO, 'scripts/vibespace-agentd-install.sh'), 'utf8').includes('  vs_td_late || drop_hook_block "$key" 1>&2 || true'))   // r8804 (2): the hook block's drop, read against the run's own deadline first
    && gateOf(MPW.includes("const ran = made.script ? await sshRun('bash -s', 30000, made.script) : null;"))   // B-a40d (r8749): ONE text, ONE send — §6
    && gateOf(MPW.includes("made = DT.teardownScript(await fs.promises.readFile(path.join(rootDir, 'scripts', 'vibespace-agentd-install.sh'), 'utf-8'), require('path').basename(root));"))
    && gateOf(MPW.includes('if (input != null && child.stdin) { child.stdin.on(\'error\', () => { }); child.stdin.end(input); }')) && !/sed -i[^\n]*vibespace-device/.test(MPW));   // ckpt61 cure 2: the stdin guarded (none after a start that failed at once)
  const un = spawnSync('bash', ['-s'], { input: `${SH.slice(i0, i1)}\ndrop_hook_block device-b || true\necho TEARDOWN-RAN\n`, encoding: 'utf8', env: { PATH: process.env.PATH, HOME: H } });
  const afterUn = fs.readFileSync(HOOK, 'utf8');
  ok(`…that very script, run by \`bash -s\`, removes the key's block, keeps the owner's lines and goes on to the teardown — ${un.status}`, un.status === 0 && blocks('device-b', afterUn) === 0 && gateOf(afterUn.includes('echo own-line\nexit 0')) && verdictOf(/TEARDOWN-RAN/.test(un.stdout)), afterUn);
  // only a whole begin…end pair leaves: a begin whose end was deleted by hand is LEFT, and said
  const lone = '#!/bin/bash\n# >>> vibespace-device device-q >>> (written by its installer)\nR=/gone\necho mine-after\nexit 0\n';
  fs.writeFileSync(HOOK, lone);
  const dq = bashIn(F, 'drop_hook_block device-q');
  ok(`a begin without its end: the hook is left byte for byte, the drop says so and answers non-zero — ${dq.status} ${JSON.stringify(dq.stderr.trim().slice(0, 120))}`,
    dq.status !== 0 && fs.readFileSync(HOOK, 'utf8') === lone && verdictOf(/but not its end/.test(dq.stderr)));
  const AE = ANCHOR(FNS, 'skip && index($0, e) == 1 { skip = 0; next } !skip { print } END { if (skip) exit 3 }', 'drop to the end');
  const FE = AE ? fns(FNS.split(AE).join('index($0, e) == 1 { skip = 0; next } !skip { print }')) : null;
  fs.writeFileSync(HOOK, lone); if (FE) bashIn(FE, 'drop_hook_block device-q');
  const eaten = fs.readFileSync(HOOK, 'utf8');
  ok('RED CONTROL: the first tip\'s drop (to the end of the file) — the owner\'s lines after the lone begin VANISH', !!FE && !eaten.includes('echo mine-after'), eaten);
  // written THROUGH the hook: a symlinked hook keeps its link, the file its mode; a new hook is 0600; a hook without #! gets the block at its top
  const real = path.join(T, 'dotfiles-init.sh'); fs.writeFileSync(real, '#!/bin/bash\necho dotfile\n', { mode: 0o700 }); fs.chmodSync(real, 0o700);
  fs.rmSync(HOOK, { force: true }); fs.symlinkSync(real, HOOK);
  const rs = reg(F, R1, 'device-a');
  ok(`a symlinked hook (a dotfiles repo) stays a link; its real file gets the block and keeps its mode 0700 — ${rs.status} ${(fs.statSync(real).mode & 0o777).toString(8)}`,
    rs.status === 0 && gateOf(fs.lstatSync(HOOK).isSymbolicLink()) && blocks('device-a', fs.readFileSync(real, 'utf8')) === 1 && (fs.statSync(real).mode & 0o777) === 0o700);
  fs.rmSync(HOOK, { force: true });
  const rn = reg(F, R1, 'device-a');
  ok(`a hook that was not there is made 0600, a #! line first — ${rn.status} ${(fs.statSync(HOOK).mode & 0o777).toString(8)}`, rn.status === 0 && (fs.statSync(HOOK).mode & 0o777) === 0o600 && gateOf(fs.readFileSync(HOOK, 'utf8').startsWith('#!/bin/bash\n# >>> vibespace-device device-a >>>')) && verdictOf(fs.readFileSync(HOOK, 'utf8').includes('\n# ~/.vibespace-init.sh: run by')));
  fs.writeFileSync(HOOK, 'if true; then\n  echo first\nfi\n'); const rx = reg(F, R1, 'device-a'); const tx = fs.readFileSync(HOOK, 'utf8');
  fs.writeFileSync(HOOK, '#!/bin/bash'); const ry = reg(F, R1, 'device-a'); const ty = fs.readFileSync(HOOK, 'utf8');
  ok('a hook whose first line is not #! gets the block at its very top (never inside its first construct); a one-line #! hook with no newline keeps that line whole',
    rx.status === 0 && gateOf(tx.startsWith('# >>> vibespace-device device-a >>>')) && gateOf(tx.endsWith('if true; then\n  echo first\nfi\n')) && ry.status === 0 && verdictOf(ty.startsWith('#!/bin/bash\n# >>> vibespace-device device-a >>>')), { tx: tx.slice(0, 120), ty: ty.slice(0, 120) });
  // THE AGENT IS NEVER THE HOOK'S CHILD (its second reader's must): a person's hook that ends in `wait` returns while the
  // agent runs on — the block is a subshell that starts it and ends at once (setsid does not fork inside a non-interactive
  // shell's job). RED control: the block without its subshell — `wait` waits for the agent, the container never boots on.
  const stay = path.join(T, 'node-stay'), stayPid = path.join(T, 'stay.pid');
  fs.writeFileSync(stay, `#!/bin/sh\necho $$ > ${JSON.stringify(stayPid)}\nexec sleep 30\n`, { mode: 0o755 });
  const R4 = mkDev('device@d'); fs.writeFileSync(path.join(R4, 'state', 'node-path'), stay);
  const waitHook = '#!/bin/bash\nsleep 0.2 &\nwait\necho own-after-wait\n';
  // r11722 (B-a2fc slice C): A NUMBER IS THE SUITE's OWN BY MORE THAN ITS NAME. The stand-in sleep (a grandchild the hook starts; no handle
  // holds it) is taken only when (1) its pid file stands under this run's stamped root, (2) the process it names began AFTER this run
  // began (its start, read by its identity, later than this process's own), and (3) it is a sleep. Its identity (pid AND start) is then
  // recorded, and it is ended by that identity, read again at the signal (ends-by-identity endId). One it cannot prove so is left
  // alone and SAID — never ended.
  const RUN_ID = idOf(process.pid);
  const standInOf = (pidFile) => {
    const under = path.resolve(pidFile).startsWith(path.resolve(SCR) + path.sep);
    let pid = 0; try { pid = Number(fs.readFileSync(pidFile, 'utf8').trim()) || 0; } catch { }
    const id = pid > 1 ? idOf(pid) : null;
    let comm = ''; try { comm = fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim(); } catch { }
    const after = !!id && !!RUN_ID && Number(id.starttime) > Number(RUN_ID.starttime);
    const why = !under ? 'its pid file is not under this run\'s stamped root' : !id ? 'no such process' : !after ? 'it began before this run' : comm !== 'sleep' ? `it is ${comm || '?'}, not a sleep` : null;
    return { pid, comm, id: why ? null : id, why };
  };
  const stopStay = (own) => { let ended = null; if (own.id) ended = endId(own.id, 'SIGTERM').ok; else if (own.pid > 1) console.log(`    the stand-in pid ${own.pid} is left alone, never ended: ${own.why}`); fs.rmSync(stayPid, { force: true }); return { pid: own.pid, comm: own.comm, ended }; };   // ours: the stand-in this hook started, by its identity
  // (主开发 r1324's same look: the stand-in's pid file is written by `echo $$ > file` — created EMPTY before the echo — and the stand-in is
  // its script (comm node-stay) until its `exec sleep`: «started» is the FACT, the file holding a pid whose process is the stand-in's sleep, waited on the wall
  // clock, bounded 10 s and said (runningMs); never «the file exists» within twenty looks)
  const bootWait = async (f) => { fs.writeFileSync(HOOK, waitHook); fs.rmSync(stayPid, { force: true }); reg(f, R4, 'device-d'); const t0 = Date.now(); const b = spawnSync('bash', [HOOK], { encoding: 'utf8', env: { PATH: process.env.PATH, HOME: H }, timeout: 4000 }); const ms = Date.now() - t0; const tR = Date.now(); let started = false; while (!started && Date.now() - tR < 10000) { let pid = 0; try { pid = Number(fs.readFileSync(stayPid, 'utf8').trim()) || 0; } catch { } try { started = pid > 1 && fs.readFileSync(`/proc/${pid}/comm`, 'utf8').trim() === 'sleep'; } catch { } if (!started) await sleep(50); } return { status: b.status, signal: b.signal, timedOut: !!(b.error && b.error.code === 'ETIMEDOUT'), ms, said: /own-after-wait/.test(b.stdout || ''), started, runningMs: Date.now() - tR, stopped: stopStay(standInOf(stayPid)) }; };
  const w1 = await bootWait(F);
  ok(`a person's hook ending in \`wait\` RETURNS while the registered agent runs on (the block's subshell) — ${JSON.stringify(w1)}`, w1.status === 0 && !w1.timedOut && gateOf(w1.said) && gateOf(w1.started) && w1.stopped.comm === 'sleep', w1);   // returned by its status and no spawn timeout (an agent left holding the hook's stdout keeps the pipe open: status 0 with ETIMEDOUT) — no wall-clock bound (the ratchet is at 0)
  if (!REDS) console.log('    RED CONTROL (the block without its subshell: the hook does not return): run by the heavy twin test-agent-lock-reds (B-7e49)');
  if (REDS) {
  const AS1 = ANCHOR(FNS, '( R=$R\n', 'agent as the hook\'s child'), AS2 = ANCHOR(FNS, '  fi )\n# <<< vibespace-device $KEY <<<', 'agent as the hook\'s child');
  const FW = AS1 && AS2 ? fns(FNS.split(AS1).join('R=$R\n').split(AS2).join('  fi\n# <<< vibespace-device $KEY <<<')) : null;
  const w2 = FW ? await bootWait(FW) : null;
  ok(`RED CONTROL: the block without its subshell (the first two tips) — \`wait\` waits for the agent: the hook does not return — ${JSON.stringify(w2)}`, !!w2 && gateOf(w2.timedOut) && w2.signal === 'SIGTERM' && gateOf(w2.started) && !w2.said, w2);
  }
  fs.writeFileSync(HOOK, handWritten);
  // same_root: one folder whatever its spelling (a symlinked root is that root), else as written
  const sr = (a, b) => bashIn(F, `same_root ${JSON.stringify(a)} ${JSON.stringify(b)}`).status;
  const srReal = path.join(H, '.vibespace', 'device@a'), srAlias = path.join(T, 'alias-home'); fs.symlinkSync(H, srAlias);
  const srs = [sr(path.join(srAlias, '.vibespace', 'device@a'), srReal), sr(srReal + '/', srReal), sr(srReal, path.join(H, '.vibespace', 'device@b')), sr('/no/such/a', '/no/such/a/')];
  ok(`same_root: a symlinked spelling of a root ⇒ the same; a trailing / ⇒ the same; another root ⇒ not; a folder that is not there ⇒ as written — ${srs.join(',')}`, srs[0] === 0 && srs[1] === 0 && srs[2] !== 0 && srs[3] === 0);
  // root_of_pid: a live pid's root by the agent's own rule (the shell twin of lock-holder.js)
  const pidOf = (env) => spawn('sleep', ['30'], { stdio: 'ignore', env: { PATH: process.env.PATH, ...env } });
  const pD = pidOf({ HOME: '/h', VIBESPACE_AGENTD_ROOT: '/a', VIBESPACE_DEVICE_ROOT: '/d' }), pH = pidOf({ HOME: '/h' });
  await sleep(100);
  const rootOf = (pid) => bashIn(F, `root_of_pid ${pid}`).stdout.trim();
  const got = [rootOf(pD.pid), rootOf(pH.pid), rootOf(2 ** 22 + 7)];
  for (const c of [pD, pH]) { try { c.kill('SIGTERM'); } catch { } }   // ours: by their own handles
  ok(`root_of_pid: DEVICE_ROOT first, else <HOME>/.vibespace/agentd; a pid with no readable block ⇒ nothing — ${JSON.stringify(got)}`, got[0] === '/d' && got[1] === '/h/.vibespace/agentd' && got[2] === '');
  {   // RED CONTROL: the boot start with the short ALLOW list (2310a79ac) — the proxy and the CA store are lost after a restart
    const AL = ANCHOR(FNS, '    if [ -n "\\$N" ]; then\n      VIBESPACE_DEVICE_ROOT=', 'allow-list start');
    const FA = AL ? fns(FNS.split(AL).join('    if [ -n "\\$N" ]; then\n      exec env -i HOME="\\$HOME" PATH="\\$PATH" LANG="\\${LANG:-C.UTF-8}" VIBESPACE_DEVICE_ROOT=')) : null;
    fs.writeFileSync(HOOK, handWritten); fs.rmSync(path.join(R1, 'state', 'agent.env'), { force: true });
    let wA = { settled: false, ms: 0 };
    if (FA) { reg(FA, R1, 'device-a'); spawnSync('bash', [HOOK], { env: BOOT_ENV }); wA = await envSettled(R1); }   // the FACT, never «the file exists»
    const gA = envOfAgent(R1);
    ok(`RED CONTROL: the start with the short allow list (the tip before this) — the agent comes back WITHOUT the proxy and the CA store (${gA.HTTPS_PROXY ? 'has' : 'lacks'} HTTPS_PROXY; its environment waited ${wA.ms} ms${wA.settled ? '' : ', NEVER SETTLED'})`, !!FA && gateOf(wA.settled) && Object.keys(gA).length > 0 && !gA.HTTPS_PROXY && parity(gA).length > 0, parity(gA));
  }
  // RED CONTROL: a registration that writes no block — the container start starts nothing
  const A = ANCHOR(FNS, 'hook_block > "$T.vs-blk.$$"', 'no block written');
  const FR = A ? fns(FNS.split(A).join(': > "$T.vs-blk.$$"')) : null;
  fs.writeFileSync(HOOK, handWritten); fs.rmSync(path.join(T, 'started'), { force: true });
  if (FR) { reg(FR, R1, 'device-a'); spawnSync('bash', [HOOK], { env: { PATH: process.env.PATH, HOME: H } }); await sleep(300); }
  let redStarted = ''; try { redStarted = fs.readFileSync(path.join(T, 'started'), 'utf8'); } catch { }
  // r4263 (the class: never an absence read after a span alone): the FACT the start reads — the hook holds no block of that key
  const redBlock = fs.readFileSync(HOOK, 'utf8').includes('# >>> vibespace-device device-a >>>');
  ok('RED CONTROL: a registration that writes no block — the hook holds NO block of that key and the container start starts NO agent', !!FR && !redBlock && redStarted === '', { redStarted, redBlock });
  fs.rmSync(T, { recursive: true, force: true });
}
console.log('§5 r8020 THE KILL LAW AT THE INSTALLER: a signal goes only to the process the check saw');
{
  const { spawnSync, spawn: spawnChild } = require('node:child_process');
  const PI = require(path.join(REPO, 'src/proc-identity.js'));
  const SH = fs.readFileSync(path.join(REPO, 'scripts/vibespace-agentd-install.sh'), 'utf8');
  const K0 = '# >>> r8020 THE KILL LAW AT THE INSTALLER >>>', K1 = '# <<< r8020 <<<';
  const k0 = SH.indexOf(K0), k1 = SH.indexOf(K1);
  const KILLFNS = k0 > 0 && k1 > k0 ? SH.slice(k0, k1 + K1.length) : '';
  const t0 = SH.indexOf('take_over_agent() {'), t1 = SH.indexOf('\n}\ntake_over_agent\n', t0);
  const TAKEOVER = t0 > 0 && t1 > t0 ? SH.slice(t0, t1 + 3) : '';
  const B0 = "# >>> B-8475 THE IMAGE'S USER BOOT HOOK", B1 = '# <<< B-8475 <<<';
  const FNS = SH.slice(SH.indexOf(B0), SH.indexOf(B1) + B1.length);
  ok('the installer carries the kill law\'s block after the B-8475 functions and before the TAKE OVER; the take-over is a function called once, right below it',
    KILLFNS.length > 0 && TAKEOVER.length > 0 && k0 > SH.indexOf(B1) && SH.indexOf('# TAKE OVER from a daemon already running') > k1 && SH.split('\ntake_over_agent\n').length === 2);
  ok('the twin vs_same_proc is src/proc-identity.js procIdentityShellFns() VERBATIM (the tree\'s own token forms)', KILLFNS.includes(PI.procIdentityShellFns()));
  ok('both roads end an agent only through the block: the take-over by seen_agent + end_seen, the retire by stop_sibling_agent; no bare kill of the lock\'s number is left, nor the pkill by a file\'s name',
    gateOf(TAKEOVER.includes('if ! seen_agent "$OLDPID" "$ROOT"; then') && TAKEOVER.includes('end_seen "$OLDPID" "$SEEN_START"'))
    && gateOf(SH.includes('        stop_sibling_agent "$N"\n') && KILLFNS.includes('elif ! seen_agent "$SP" "$HOME/.vibespace/$N"; then'))
    && verdictOf(!/\bkill (?:-9 )?"\$(?:OLDPID|SP)"/.test(SH) && !/^\s*pkill\b/m.test(SH)));
  // r8037 (3): the words reach the person — the installer's OWN code for «left as is» is the one the hub's road turns into its words
  const WIRING = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  ok('r8037 (3): «left as is» ends the installer with its own code 20, and the hub\'s graduation road reads that code: no rollback, the installer\'s last words thrown as the answer',
    gateOf(KILLFNS.includes('  echo "$2"\n  exit 20\n}')) && gateOf(WIRING.includes('const LEFT_AS_IS = 20;') && WIRING.includes('if (!inst.ok && inst.code !== LEFT_AS_IS) { rollBack();'))
    && verdictOf(/if \(inst\.code === LEFT_AS_IS\) \{[^\n]*throw Object\.assign\(new Error\('the pairing is written on the machine, but it kept its running agent — '/.test(WIRING)));
  const T = fs.mkdtempSync(path.join(SCR, 'killlaw-')); roots.push(T);
  const file = (name, text) => { const f = path.join(T, name); fs.writeFileSync(f, text); return f; };
  // the REAL twin reads the start of a process THIS suite made, in the tree's own form (its /proc road)
  if (process.platform === 'linux') {
    const kid = spawnChild('sleep', ['30'], { stdio: 'ignore' });
    try {
      const fK = file('k-real.sh', KILLFNS);
      const r = spawnSync('bash', ['-c', `set -euo pipefail; . ${JSON.stringify(fK)}; seen_start ${kid.pid}; printf '%s|%s' "$SEEN_START" "$SEEN_WHY"`], { encoding: 'utf8' });
      const want = PI.startToken(kid.pid);
      ok(`seen_start (the real twin) reads this suite's own child's start as the tree does (${r.stdout} vs ${want})`, gateOf(!!want) && r.stdout.split('|')[0] === want);
    } finally { try { kid.kill('SIGKILL'); } catch { } }
  } else console.log('  ↷ the real-twin /proc read runs on Linux; the stand-ins below run everywhere');
  // r8037 (6): THE MAC ROAD of the start's read, through the REAL twin's ps road: a made-up number at 2^22 and above has no /proc entry,
  // and a stand-in `ps` answers its lstart — seen_start must leave the u-form token the tree's own reader gives
  {
    const Q = 4194306, LSTART = 'Wed Dec  2 10:00:00 2026';
    const fK = file('k-mac.sh', KILLFNS);
    const r = spawnSync('bash', ['-c', `set -euo pipefail; . ${JSON.stringify(fK)}; ps() { if [ "$*" = "-p ${Q} -o lstart=" ]; then echo "${LSTART}"; return 0; fi; return 1; }; seen_start ${Q}; printf '%s|%s' "$SEEN_START" "$SEEN_WHY"`], { encoding: 'utf8' });
    const enoent = () => { throw Object.assign(new Error('no such file'), { code: 'ENOENT' }); };
    const want = PI.startTokenOf(Q, { read: enoent, procfs: false, ps: () => ({ stdout: LSTART + '\n', status: 0 }) }).token;
    ok(`r8037 (6): the Mac road — the real twin's ps road gives seen_start the tree's own u-form token (${r.stdout.split('|')[0]} vs ${want})`, gateOf(/^u/.test(want)) && r.stdout.split('|')[0] === want, { out: r.stdout, err: r.stderr });
  }
  // STAND-INS — no real agent, no real signal: the process table is a folder ($TBL/<pid> = its start now; UNREAD; absent = gone),
  // kill / sleep / ps / root_of_pid / launchctl / systemctl are recorded or answered, never run. Made-up pids at 2^22 and above.
  const P = 4194305;
  const STUBS = `vs_same_proc() { local cur; cur=$(cat "$TBL/$1" 2>/dev/null || true); vs_sp_cur=; case "$cur" in '') VS_SAME_WHY=gone; return 1;; UNREAD) VS_SAME_WHY=unknown; return 1;; esac; vs_sp_cur=$cur; if [ "$cur" = "$2" ]; then VS_SAME_WHY=same; return 0; fi; VS_SAME_WHY=pid-recycled; return 1; }
kill() { echo "kill $*" >> "$TBL/.log"; if [ "$1" = -0 ]; then [ -s "$TBL/$2" ]; fi; }
sleep() { local n; n=$(( $(cat "$TBL/.slept" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$TBL/.slept"; if declare -F onsleep >/dev/null; then onsleep "$n"; fi; return 0; }
ps() { cat "$TBL/.cmd" 2>/dev/null || true; }
root_of_pid() { :; }
launchctl() { :; }; systemctl() { :; }
`;
  // a scene: its table, the agent's root (its lock naming P unless `lock: false`; a birth record when given), the road, the wait's turn
  const scene = (tag, killfns, { start = 'l100', birth = null, boot = '', onsleep = '', road = 'take-over', lock = true, takeover = TAKEOVER }) => {
    const D = path.join(T, tag); fs.mkdirSync(D, { recursive: true });
    const TBL = path.join(D, 'tbl'); fs.mkdirSync(TBL);
    if (start) fs.writeFileSync(path.join(TBL, String(P)), start);
    fs.writeFileSync(path.join(TBL, '.cmd'), `/usr/bin/node /x/agentd.js vibespace-device\n`);
    const H = path.join(D, 'home'), R = road === 'take-over' ? path.join(D, 'root') : path.join(H, '.vibespace', 'device@old');
    fs.mkdirSync(path.join(R, 'state'), { recursive: true }); if (lock) fs.writeFileSync(path.join(R, 'state', 'agentd.lock'), String(P));
    if (birth) fs.writeFileSync(path.join(R, 'state', 'agentd.birth'), JSON.stringify({ pid: P, start: birth, boot }));
    const fF = file(`${tag}-fns.sh`, FNS), fK = file(`${tag}-k.sh`, killfns), fT = file(`${tag}-to.sh`, takeover);
    const call = road === 'take-over' ? `ROOT=${JSON.stringify(R)}; ALLOW=; take_over_agent` : 'stop_sibling_agent device@old';
    const r = spawnSync('bash', ['-c', `set -euo pipefail; HOME=${JSON.stringify(H)}; TBL=${JSON.stringify(TBL)}; . ${JSON.stringify(fF)}; . ${JSON.stringify(fK)}; . ${JSON.stringify(fT)}; ${STUBS}${onsleep}\n${call}; echo "RETURNED"`], { encoding: 'utf8' });
    const log = (() => { try { return fs.readFileSync(path.join(TBL, '.log'), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } })();
    return { out: r.stdout, err: r.stderr, status: r.status, log, sent: log.filter((l) => !/^kill -0 /.test(l)), lock: fs.existsSync(path.join(R, 'state', 'agentd.lock')) };
  };
  const HANDED = `onsleep() { if [ "$1" = 1 ]; then echo l999 > "$TBL/${P}"; fi; }\n`;    // the number handed to another process inside the wait
  const ENDS = `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${P}"; fi; }\n`;            // the agent ends on its SIGTERM
  const UNREAD_LATER = `onsleep() { if [ "$1" = 1 ]; then echo UNREAD > "$TBL/${P}"; fi; }\n`;   // read at the check, NOT read at a later signal
  const TRUTH = /the new pairing is written: an agent of 2\.170 or later takes it within about 30 s; an older agent keeps its old pairing until it is stopped[\s\S]*NOT run: the supervisor's unit, the check that the agent runs, and the retire of older installs — they run when this command is run again/;
  // TODAY's road (the red): no start read at the check, no record, the signals sent with no re-read
  const TODAY = KILLFNS
    .replace('  if ! vs_same_proc "$1" "$2" ""; then if [ "$VS_SAME_WHY" = unknown ]; then return 2; fi; return 1; fi\n', '')
    .replace('  if [ -z "$SEEN_START" ]; then if [ "$SEEN_WHY" != gone ]; then SEEN_WHY=not-read; fi; return 1; fi\n', '')
    .replace(/  if \[ -n "\$bs" \] && \[ "\$bs" != "\$SEEN_START" \]; then [^\n]*\n/, '');
  ok('CONTROL: today\'s road is rebuilt from the block (its three checks taken away)', TODAY !== KILLFNS && TODAY.length < KILLFNS.length - 300);
  for (const road of ['take-over', 'retire']) {
    const a = scene(`${road}-handed`, KILLFNS, { onsleep: HANDED, road }), aR = scene(`${road}-handed-red`, TODAY, { onsleep: HANDED, road });
    ok(`${road} (a): the number handed to another process INSIDE the wait — SIGTERM to the agent seen, NO hard signal to the new holder; the agent taken as gone (${JSON.stringify(a.sent)})`,
      gateOf(a.sent.includes(`kill -TERM ${P}`)) && verdictOf(!a.sent.includes(`kill -KILL ${P}`)) && a.status === 0 && (road === 'retire' || a.lock === false), a);
    ok(`${road} RED (today's road): the hard signal LANDS on the number's new holder (${JSON.stringify(aR.sent)})`, aR.sent.includes(`kill -KILL ${P}`), aR);
    const b = scene(`${road}-birth`, KILLFNS, { birth: 'l555', road }), bR = scene(`${road}-birth-red`, TODAY, { birth: 'l555', road });
    ok(`${road} (b): «NOT OURS» — the agent's OWN birth record names another start: nothing sent${road === 'take-over' ? ', the LOCK KEPT (two agents on one folder is worse), the install ended (20) with its own words' : ', its one line said'} (${JSON.stringify(b.sent)})`,
      b.sent.length === 0 && (road === 'take-over'
        ? b.status === 20 && b.lock === true && !/RETURNED/.test(b.out) && /is NOT the agent this folder's own record names \(another start\): nothing was stopped, the lock is kept/.test(b.out) && TRUTH.test(b.out) && /it may be another program that took the number/.test(b.out)
        : b.status === 0 && /looks like its agent but is not the one its own record names — not stopped/.test(b.out)), b);
    ok(`${road} RED (today's road): the record unread, the signal sent (${JSON.stringify(bR.sent)})`, bR.sent.includes(`kill -TERM ${P}`), bR);
    const f = scene(`${road}-form`, KILLFNS, { birth: 'uWed Dec 2 10:00:00 2026', road });
    ok(`${road} (b'): a start read in ANOTHER FORM than the record's (a /proc read beside a ps record) is «not read», never «not ours»: nothing sent${road === 'take-over' ? ', the lock kept, the not-read words' : ''}`,
      f.sent.length === 0 && (road === 'take-over' ? f.status === 20 && f.lock === true && /its start could not be read here/.test(f.out) && !/NOT the agent this folder's own record names/.test(f.out) : /its start could not be read here/.test(f.out)), f);
    const c = scene(`${road}-older`, KILLFNS, { onsleep: ENDS, road }), c2 = scene(`${road}-older-agrees`, KILLFNS, { birth: 'l100', onsleep: ENDS, road });
    ok(`${road} (c): an agent OLDER than 430 (no birth record) is still ended by the start captured at the check, and so is one whose record agrees (${JSON.stringify(c.sent)} · ${JSON.stringify(c2.sent)})`,
      gateOf(c.sent.join() === `kill -TERM ${P}`) && gateOf(c2.sent.join() === `kill -TERM ${P}`) && c.status === 0 && (road === 'retire' || (c.lock === false && c2.lock === false)), { c, c2 });
    if (process.platform === 'linux') {
      const g = scene(`${road}-boot`, KILLFNS, { birth: 'l555', boot: 'not-this-machine-boot', onsleep: ENDS, road });
      ok(`${road} (c'): a birth record of ANOTHER BOOT is not this process's record — the start captured at the check is its identity, and it is ended (${JSON.stringify(g.sent)})`, g.sent.join() === `kill -TERM ${P}` && g.status === 0, g);
    }
    const d = scene(`${road}-unread`, KILLFNS, { start: 'UNREAD', road }), dR = scene(`${road}-unread-red`, TODAY, { start: 'UNREAD', road });
    ok(`${road} (d): the start NOT READ at the check — not gone, not ours: nothing sent, said by name with the command a person can run${road === 'take-over' ? '; the install ends (20) with the truth of the machine, its lock kept' : ''}`,
      d.sent.length === 0 && (road === 'take-over'
        ? d.status === 20 && d.lock === true && !/RETURNED/.test(d.out) && /is NOT stopped: its start could not be read here[\s\S]*its lock is kept/.test(d.out) && TRUTH.test(d.out) && /run this command again: kill 4194305/.test(d.out)
        : d.status === 0 && /was not stopped: its start could not be read here[^\n]*kill 4194305/.test(d.out)), d);
    ok(`${road} RED (today's road): a start not read is signalled anyway (${JSON.stringify(dR.sent)})`, dR.sent.includes(`kill -TERM ${P}`), dR);
    const e = scene(`${road}-unread-later`, KILLFNS, { onsleep: UNREAD_LATER, road });
    ok(`${road} (e): the start read at the check, NOT read at a later signal — no hard signal${road === 'take-over' ? '; the lock kept; the install ends (20): it may have stopped, run the command again' : '; its line said'} (${JSON.stringify(e.sent)})`,
      gateOf(e.sent.join() === `kill -TERM ${P}`) && (road === 'take-over'
        ? e.status === 20 && e.lock === true && /its start could not be read again: it may have stopped, or still run \(nothing more was sent\); its lock is kept/.test(e.out) && TRUTH.test(e.out)
        : /was not stopped further: its start could not be read again/.test(e.out)), e);
    if (road === 'take-over') {
      const NO_RC2 = TAKEOVER.replace(/        if \[ "\$rc" = 2 \]; then[^\n]*\n[^\n]*\n        fi\n/, '');
      const eR = scene(`${road}-unread-later-red`, KILLFNS, { onsleep: UNREAD_LATER, road, takeover: NO_RC2 });
      ok(`${road} RED (that branch taken away): it falls through to the lock's removal — a second agent could start (${eR.lock ? 'lock kept' : 'lock removed'})`, NO_RC2 !== TAKEOVER && eR.lock === false, eR);
      // r8036: THE LAWFUL COVER for the removed line's scene — the lock lost, the agent alive: its OWN birth record names it by number AND start
      const L = scene('cover', KILLFNS, { lock: false, birth: 'l100', onsleep: ENDS }), LR = scene('cover-red', KILLFNS.replace(/end_unlocked_agent\(\) \{ [^\n]*\n/, (m) => m + '  return 0\n'), { lock: false, birth: 'l100', onsleep: ENDS });
      ok(`r8036 the lost lock, the agent alive — it is ended by its OWN birth record (number and start), never by a pattern (${JSON.stringify(L.sent)})`, gateOf(L.sent.join() === `kill -TERM ${P}`) && /an agent of this folder runs without its lock \(pid 4194305, by its own birth record\)/.test(L.out) && L.status === 0, L);
      ok(`RED (no cover — the release): the lock lost, the agent alive, nothing ends it — two would run (${JSON.stringify(LR.sent)})`, LR.sent.length === 0 && LR.status === 0, LR);
      const L2 = scene('cover-dead', KILLFNS, { lock: false, birth: 'l100', start: null });
      ok('r8036: a record naming a dead number is left — nothing sent, nothing said', L2.sent.length === 0 && L2.status === 0 && !/without its lock/.test(L2.out), L2);
    }
  }
  // B-43ba (主开发 r10388 (3 iii), r10399): AN INSTALLER's UNIT IS CURED BEFORE THE TAKE-OVER's STOP, and only the RUNNING unit's own answer
  // counts — written again (write_systemd_unit, the ONE text), its manager told to read it again (never a restart), its kill mode read
  // back. ANYTHING ELSE IS SAID, in one line, BEFORE the stop. The stand-in systemctl RECORDS each call and answers as each scene says;
  // the unit file is the release's text. Reds: the release's order (no cure before the stop), and the first build's silent «|| true».
  {
    const W0 = SH.indexOf('write_systemd_unit() {'), W1 = SH.indexOf('\n}\n', W0);
    const WRITE = W0 > 0 && W1 > W0 ? SH.slice(W0, W1 + 3) : '';
    const C0 = SH.indexOf('vs_runtime_dir() {'), C1 = SH.indexOf('\n}\n', SH.indexOf('cure_unit_before_stop() {'));
    const CUREFNS = C0 > 0 && C1 > C0 ? SH.slice(C0, C1 + 3) : '';
    const OLD_TEXT = '[Unit]\nDescription=VibeSpace device agent (root)\n[Service]\nEnvironment=VIBESPACE_DEVICE_ROOT=/x\nEnvironment=VIBESPACE_AGENTD_ROOT=/x\nExecStart=/usr/bin/node /x/current/vibespace-device.js\nRestart=always\nRestartSec=5\nStandardOutput=append:/x/state/agentd.out\nStandardError=append:/x/state/agentd.out\n[Install]\nWantedBy=default.target\n';
    const CURE_CALL = '          cure_unit_before_stop "$KEY0" "$OLDPID"   # r10399, r10402: read back; said in one line, before the stop, only of an agent inside its unit\n';
    const CURE = '        if command -v systemctl >/dev/null 2>&1 && [ -f "$HOME/.config/systemd/user/vibespace-device-$KEY0.service" ] && [ -n "${NODE_BIN:-}" ]; then\n' + CURE_CALL + '        fi\n';
    const RELEASE_ORDER = TAKEOVER.replace(CURE, '');
    const SILENT = TAKEOVER.replace(CURE_CALL, '          KEY=$KEY0; write_systemd_unit && systemctl --user daemon-reload 2>/dev/null || true\n');
    // r10402 (e): TWO VERBS — WILL only on the manager's own reading of another kill mode, MAY where it did not answer or the agent's cgroup
    // could not be read — and the why in brackets
    const LINE = /This re-install (WILL|MAY) END the conversations running on this machine: the agent's service setting could not be (fixed first|checked from this shell) \(([^)\n]*)\)/;
    // the stand-in manager: `answer` = what its show says (a kill mode), `fails` = it answers no call (no runtime folder named), `needsRt`
    // = it answers only once XDG_RUNTIME_DIR is named; every call recorded; the stop also writes STOP-CALLED to the output (the order)
    // r10606 (4): the show answers as a real manager's `show -p KillMode` does — «KillMode=<mode>» (the read strips the name); `succ`: an
    // update's successor takes the lock at the stop (it names another process: 4194399)
    const SYSTEMCTL = ({ answer = 'process', fails = false, needsRt = false, succ = false }) => `systemctl() { echo "systemctl $* [rt=\${XDG_RUNTIME_DIR:-}]" >> "$TBL/.log"; if [ "\${2:-}" = stop ]; then echo STOP-CALLED; ${succ ? 'echo 4194399 > "$ROOT/state/agentd.lock"; ' : ''}fi; if ${fails ? 'true' : 'false'} || { ${needsRt ? 'true' : 'false'} && [ -z "\${XDG_RUNTIME_DIR:-}" ]; }; then echo "Failed to connect to bus: No medium found" >&2; return 1; fi; if [ "\${2:-}" = show ]; then echo "KillMode=${answer}"; fi; return 0; }\n`;
    // `cg`: the agent's own control group as vs_agent_cgroup reads it — inside its unit, outside it (a bare start beside a stale file), or
    // unreadable; `writeFails`: the unit's file cannot be written now (a full disk)
    const CGS = { inside: '0::/user.slice/user-1000.slice/user@1000.service/app.slice/vibespace-device-root.service', outside: '0::/user.slice/user-1000.slice/session-3.scope', unreadable: '' };
    const cureScene = (tag, takeover, man = {}, { rt = false, cg = 'inside', writeFails = false, noFile = false, noCmd = false, noNode = false } = {}) => {
      const D = path.join(T, tag); fs.mkdirSync(D, { recursive: true });
      const TBL = path.join(D, 'tbl'); fs.mkdirSync(TBL); fs.writeFileSync(path.join(TBL, String(P)), 'l100');
      fs.writeFileSync(path.join(TBL, '.cmd'), '/usr/bin/node /x/agentd.js vibespace-device\n');
      const H = path.join(D, 'home'), R = path.join(D, 'root'), U = path.join(H, '.config', 'systemd', 'user', 'vibespace-device-root.service');
      fs.mkdirSync(path.join(R, 'state'), { recursive: true }); fs.writeFileSync(path.join(R, 'state', 'agentd.lock'), String(P));
      fs.mkdirSync(path.dirname(U), { recursive: true }); if (!noFile) fs.writeFileSync(U, OLD_TEXT);
      const RT = path.join(D, 'rt'); if (rt) fs.mkdirSync(RT);
      const SWAPPED = STUBS.replace('launchctl() { :; }; systemctl() { :; }', 'launchctl() { :; }\n' + SYSTEMCTL(man));
      // r10606 (2): THE STAND-IN MANAGER IS IN PLACE BEFORE ANYTHING RUNS — a drifted anchor would hand the scene the REAL user manager
      if (SWAPPED === STUBS || !SWAPPED.includes('systemctl() { echo "systemctl $*')) { ok(`r10606 (2) ${tag}: the stand-in manager is in place before the scene runs — NOT IN PLACE: the scene is not run`, false); return { out: '', err: '', status: -1, log: [], unit: '', verb: null, said: null, lines: -1, lineAt: -1, stopAt: -1, lock: null, lockNames: null }; }
      // `noCmd`: no manager command (as on macOS, or a host whose init is not systemd) — `command -v systemctl` answers nothing
      const STUBBED = SWAPPED + `vs_agent_cgroup() { echo ${JSON.stringify(CGS[cg])}; }\n` + (writeFails ? 'write_systemd_unit() { return 1; }\n' : '') + (noCmd ? 'command() { if [ "$1" = -v ] && [ "$2" = systemctl ]; then return 1; fi; builtin command "$@"; }\n' : '');
      const fF = file(`${tag}-fns.sh`, FNS), fK = file(`${tag}-k.sh`, KILLFNS), fW = file(`${tag}-w.sh`, WRITE + CUREFNS), fT = file(`${tag}-to.sh`, takeover);
      const r = spawnSync('bash', ['-c', `set -euo pipefail; unset XDG_RUNTIME_DIR; HOME=${JSON.stringify(H)}; TBL=${JSON.stringify(TBL)}; NODE_BIN=${noNode ? '' : '/usr/bin/node'}; . ${JSON.stringify(fF)}; . ${JSON.stringify(fK)}; . ${JSON.stringify(fW)}; . ${JSON.stringify(fT)}; ${STUBBED}vs_runtime_dir() { echo ${JSON.stringify(RT)}; }\n${ENDS}\nROOT=${JSON.stringify(R)}; ALLOW=; take_over_agent; echo "RETURNED"`], { encoding: 'utf8' });
      const log = (() => { try { return fs.readFileSync(path.join(TBL, '.log'), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } })();
      const out = r.stdout || '', said = LINE.exec(out);
      const lockFile = path.join(R, 'state', 'agentd.lock');
      return { out, err: r.stderr, status: r.status, log, unit: (() => { try { return fs.readFileSync(U, 'utf8'); } catch { return null; } })(), verb: said ? said[1] : null, said: said ? said[3] : null, lines: (out.match(/This re-install (?:WILL|MAY) END/g) || []).length, lineAt: said ? out.indexOf(said[0]) : -1, stopAt: out.indexOf('STOP-CALLED'), lock: fs.existsSync(lockFile), lockNames: (() => { try { return fs.readFileSync(lockFile, 'utf8').trim(); } catch { return null; } })() };
    };
    const at = (x, re) => x.log.findIndex((l) => re.test(l));
    ok('the installer writes its systemd unit in ONE function — KillMode=process and OOMPolicy=continue after RestartSec=5, the mark VIBESPACE_SUPERVISED=1 — the install calls it, and the take-over cures through cure_unit_before_stop',
      gateOf(WRITE.includes('RestartSec=5\nKillMode=process\nOOMPolicy=continue\n') && WRITE.includes('Environment=VIBESPACE_SUPERVISED=1\n') && WRITE.includes('Restart=always\n'))
      && verdictOf(SH.includes('  write_systemd_unit   # B-43ba') && (SH.match(/<<UNIT_EOF/g) || []).length === 1) && gateOf(TAKEOVER.includes(CURE)) && gateOf(CUREFNS.includes('cure_unit_before_stop() {')));
    const c = cureScene('cure-ok', TAKEOVER);
    ok(`(3 iii) CURED: the file rewritten, the manager told to read it again, the RUNNING unit's kill mode read back «process» — THEN the stop; never a restart; NOTHING said (${JSON.stringify(c.log)})`,
      gateOf(at(c, /daemon-reload/) >= 0 && at(c, /show -p KillMode vibespace-device-root\.service$|show -p KillMode vibespace-device-root\.service \[/) > at(c, /daemon-reload/) && at(c, /stop vibespace-device-root\.service/) > at(c, /show -p KillMode/))
      && verdictOf(c.unit.includes('KillMode=process\nOOMPolicy=continue\n') && c.unit.includes('VIBESPACE_SUPERVISED=1')) && !c.log.some((l) => / restart /.test(l)) && c.lines === 0 && c.status === 0 && /RETURNED/.test(c.out), c);
    const w = cureScene('cure-write-fails', TAKEOVER, {}, { writeFails: true });
    ok(`r10402 (c): THE WRITE FAILS but the running unit already reads «process» (a cured machine, a full disk now): the read-back still runs — NOTHING said (${JSON.stringify(w.log)})`,
      gateOf(at(w, /show -p KillMode/) >= 0) && w.lines === 0 && w.unit === OLD_TEXT && w.status === 0, w);
    const o = cureScene('cure-outside', TAKEOVER, { answer: 'control-group' }, { cg: 'outside' });
    ok('r10402 (d): THE AGENT RUNS OUTSIDE ITS UNIT (a bare start beside a stale unit file): it is ended alone and its conversations live — NOTHING said, though the manager reads the old mode',
      o.lines === 0 && gateOf(at(o, /stop vibespace-device-root\.service/) >= 0) && o.status === 0, o);
    const n = cureScene('cure-no-answer', TAKEOVER, { fails: true });
    ok(`r10402 (e): THE MANAGER DOES NOT ANSWER, the agent inside its unit: ONE line, BEFORE the stop, with MAY — the setting could not be checked from this shell — and the manager's own words («${n.said}»); the take-over goes on`,
      gateOf(n.verb === 'MAY' && /could not be checked from this shell/.test(n.out) && /did not answer: Failed to connect to bus: No medium found/.test(n.said || '')) && n.lines === 1 && gateOf(n.lineAt >= 0 && n.stopAt > n.lineAt) && n.status === 0 && /RETURNED/.test(n.out), n);
    const m = cureScene('cure-old-mode', TAKEOVER, { answer: 'control-group' });
    ok(`r10402 (e): THE MANAGER's OWN READING is another kill mode, the agent inside: WILL, before the stop, naming what it reads («${m.said}»)`,
      gateOf(m.verb === 'WILL' && /still reads KillMode=control-group/.test(m.said || '')) && m.lines === 1 && gateOf(m.lineAt >= 0 && m.stopAt > m.lineAt), m);
    const u = cureScene('cure-cg-unread', TAKEOVER, { answer: 'control-group' }, { cg: 'unreadable' });
    ok(`r10402 (d): THE AGENT's CONTROL GROUP COULD NOT BE READ: it counts as inside, the doubt said with MAY («${u.said}»)`,
      u.verb === 'MAY' && /whether the agent runs under that setting could not be read/.test(u.said || '') && u.lines === 1 && u.stopAt > u.lineAt, u);
    const q = cureScene('cure-rt-named', TAKEOVER, { needsRt: true }, { rt: true }), q2 = cureScene('cure-rt-absent', TAKEOVER, { needsRt: true });
    ok(`(3 iii) A SHELL WITHOUT THE RUNTIME FOLDER's NAME: the folder plainly there ⇒ named for those calls, tried once more, cured, nothing said; not there ⇒ the MAY line (${JSON.stringify(q.log.slice(0, 4))})`,
      gateOf(q.lines === 0 && q.log.some((l) => /show -p KillMode .*\[rt=\/.+\/rt\]$/.test(l)) && at(q, /stop vibespace-device-root\.service/) > at(q, /\[rt=\/.+\/rt\]/)) && gateOf(q2.verb === 'MAY' && q2.lineAt >= 0 && q2.stopAt > q2.lineAt), { q, q2 });
    const s = cureScene('cure-silent-red', SILENT, { fails: true });
    ok(`RED (the first build's «|| true»): the manager does not answer, the file is rewritten, the stop goes on — and NOTHING is said (${JSON.stringify(s.log)})`, SILENT !== TAKEOVER && s.lines === 0 && s.stopAt >= 0, s);
    const cR = cureScene('cure-before-stop-red', RELEASE_ORDER);
    const rReload = at(cR, /daemon-reload/), rStop = at(cR, /stop vibespace-device-root\.service/);
    ok(`RED (the release's order): the stop comes first, the unit's old text untouched — on a machine the stop ends every conversation (${JSON.stringify(cR.log)})`,
      RELEASE_ORDER !== TAKEOVER && rStop >= 0 && (rReload < 0 || rReload > rStop) && cR.unit === OLD_TEXT, cR);
    // r10606 (1): AN UPDATE LANDING DURING THE RE-INSTALL — its successor takes the lock at the stop (the cured text ends the main only): the
    // take-over removes the lock ONLY while it names the process it ended. Its red: the release's bare removal
    const sc = cureScene('cure-successor-lock', TAKEOVER, { succ: true });
    ok(`r10606 (1): an update's successor took the lock during the take-over — its lock is KEPT (it names 4194399, not the agent ended): one agent on the root, never two`, sc.lock === true && sc.lockNames === '4194399' && sc.status === 0 && /RETURNED/.test(sc.out), sc);
    const GUARD = '        if [ "$(head -c 64 "$ROOT/state/agentd.lock" 2>/dev/null | tr -cd \'0-9\')" = "$OLDPID" ]; then rm -f "$ROOT/state/agentd.lock"; fi\n';
    const BARE = TAKEOVER.replace(GUARD, '        rm -f "$ROOT/state/agentd.lock"\n');
    const scR = cureScene('cure-successor-lock-red', BARE, { succ: true });
    ok('RED (the release\'s bare removal): the successor\'s lock is removed — a new main would take the root beside it', BARE !== TAKEOVER && scR.lock === false, scR);
    const sl = cureScene('cure-own-lock', TAKEOVER);
    ok('r10606 (1): the lock that names the agent ended is removed, as before', sl.lock === false, sl);
    // r10606 (7): THE CURE CALL's GUARDS — no manager command (as on macOS), no unit file, no node: nothing asked of a manager, nothing said
    const g1 = cureScene('cure-guard-no-cmd', TAKEOVER, { answer: 'control-group' }, { noCmd: true }), g2 = cureScene('cure-guard-no-file', TAKEOVER, { answer: 'control-group' }, { noFile: true }), g3 = cureScene('cure-guard-no-node', TAKEOVER, { answer: 'control-group' }, { noNode: true });
    const asked = (x) => x.log.some((l) => / (daemon-reload|show) /.test(l));
    ok(`r10606 (7): the cure call's guards — no manager command (${JSON.stringify(g1.log)}), no unit file, no node: NO reload, NO show, NO line; the take-over goes on`,
      !asked(g1) && !asked(g2) && !asked(g3) && g1.lines === 0 && g2.lines === 0 && g3.lines === 0 && g1.status === 0 && g2.status === 0 && g3.status === 0 && g2.unit === null && !g1.log.some((l) => / stop /.test(l)), { g1, g2, g3 });
    // the WILL line together with a failed write (r10606 page, lens three)
    const ww = cureScene('cure-old-mode-write-fails', TAKEOVER, { answer: 'control-group' }, { writeFails: true });
    ok(`WILL with a failed write: the manager reads the old mode and the file could not be written — both said in the one line («${ww.said}»)`, ww.verb === 'WILL' && /still reads KillMode=control-group, and its file could not be written/.test(ww.said || '') && ww.lines === 1, ww);
  }
}
console.log('§6 B-a40d THE HUB\'s TEARDOWN (主开发 r8747 / r8749): ONE text, ONE send; its own guard first; the agent by its birth record, each conversation by its meta');
{
  const { spawnSync } = require('node:child_process');
  const DT = require(path.join(REPO, 'src/server/dial-teardown.js'));
  const SH = fs.readFileSync(path.join(REPO, 'scripts/vibespace-agentd-install.sh'), 'utf8');
  const WIRING = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
  const T = fs.mkdtempSync(path.join(SCR, 'teardown-')); roots.push(T);
  const P = 4194320, C = P + 1, X = P + 2, UID = String(process.getuid ? process.getuid() : '');   // made-up pids at 2^22 and above: no live process carries one
  // THE STAND-INS (§5's): the process table is a folder ($TBL/<pid> = its start now; UNREAD; absent = gone); kill and sleep are recorded,
  // never run; systemctl, launchctl and drop_hook_block RECORD the words they were given. Defined after the product's blocks, before its call
  const STUBS = `vs_same_proc() { local cur; cur=$(cat "$TBL/$1" 2>/dev/null || true); vs_sp_cur=; case "$cur" in '') VS_SAME_WHY=gone; return 1;; UNREAD) VS_SAME_WHY=unknown; return 1;; esac; vs_sp_cur=$cur; if [ "$cur" = "$2" ]; then VS_SAME_WHY=same; return 0; fi; VS_SAME_WHY=pid-recycled; return 1; }
kill() { echo "kill $*" >> "$TBL/.log"; if [ "$1" = -0 ]; then [ -s "$TBL/$2" ]; fi; }
sleep() { local n; n=$(( $(cat "$TBL/.slept" 2>/dev/null || echo 0) + 1 )); echo "$n" > "$TBL/.slept"; if declare -F onsleep >/dev/null; then onsleep "$n"; fi; return 0; }
systemctl() { echo "systemctl $*" >> "$TBL/.sup"; }; launchctl() { echo "launchctl $*" >> "$TBL/.sup"; }; drop_hook_block() { echo "drop $*" >> "$TBL/.sup"; }
`;
  const CALL = '\nvs_hub_teardown "$1"\n';
  const product = (word = 'device@a.b-c', inst = SH) => DT.teardownScript(inst, word).script || '';
  ok('the ONE text: its word as `set -- \'<name>\'`, the guard before any function, the installer\'s three blocks, the call last — an odd word or a missing block makes NO text',
    product().startsWith(`set -- 'device@a.b-c'\n${DT.GUARD}\n# >>> B-8475`) && product().endsWith(CALL) && product().split(CALL).length === 2
    && !!DT.teardownScript(SH, '').error && !!DT.teardownScript(SH, 'device@a/..').error && !!DT.teardownScript(SH, "device@a'x").error && DT.teardownScript(SH.replace("# <<< B-a40d <<<", ''), 'device@a').error === 'script');
  const run = (tag, { word = 'device@a.b-c', text = null, table = {}, birth = null, lock = null, metas = [], onsleep = '', link = false, env = null, waitSup = false } = {}) => {
    const D = path.join(T, tag), TBL = path.join(D, 'tbl'), H = path.join(D, 'home'), V = path.join(H, '.vibespace');
    fs.mkdirSync(TBL, { recursive: true });
    for (const [pid, st] of Object.entries(table)) fs.writeFileSync(path.join(TBL, String(pid)), st);
    for (const [d, f] of [['device@b', 'keep'], ['tools', 'keep']]) { fs.mkdirSync(path.join(V, d), { recursive: true }); fs.writeFileSync(path.join(V, d, f), d); }
    const R = link ? path.join(D, 'elsewhere') : path.join(V, 'device@a.b-c');
    if (word !== null) {
      fs.mkdirSync(path.join(R, 'state', 'sessions'), { recursive: true });
      if (link) fs.symlinkSync(R, path.join(V, 'device@a.b-c'));
      if (birth) fs.writeFileSync(path.join(R, 'state', 'agentd.birth'), JSON.stringify(birth));
      if (lock) fs.writeFileSync(path.join(R, 'state', 'agentd.lock'), String(lock));
      fs.writeFileSync(path.join(R, 'state', 'dial.json'), '{}'); fs.writeFileSync(path.join(R, 'state', 'token'), 'x');
      metas.forEach((m, i) => fs.writeFileSync(path.join(R, 'state', 'sessions', `s${i}.json`), JSON.stringify(m)));
    }
    const t = (text ?? product()).replace(CALL, `\n${STUBS}${onsleep}${CALL}`);
    const r = spawnSync('bash', ['-s'], { input: t, encoding: 'utf8', env: env || { PATH: process.env.PATH, HOME: H, TBL } });
    const lines = (f) => { try { return fs.readFileSync(path.join(TBL, f), 'utf8').trim().split('\n').filter(Boolean); } catch { return []; } };
    // launchd's stop is asked in the BACKGROUND (r8930 (2)): its stand-in may write its record just after the run ends — waited for, bounded
    for (let i = 0; waitSup && i < 50 && !lines('.sup').some((l) => l.startsWith('launchctl ')); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    const there = (p) => { try { fs.lstatSync(p); return true; } catch { return false; } };
    return { out: r.stdout, err: r.stderr, status: r.status, end: DT.parseTeardownEnd(r.stdout), log: lines('.log'), sent: lines('.log').filter((l) => !/^kill -0 /.test(l)), sup: lines('.sup'),
      root: there(path.join(V, 'device@a.b-c')), target: there(R), vib: there(V), sib: there(path.join(V, 'device@b', 'keep')) && there(path.join(V, 'tools', 'keep')),
      dial: there(path.join(R, 'state', 'dial.json')), token: there(path.join(R, 'state', 'token')), endLines: (r.stdout.match(/^VS_TEARDOWN /gm) || []).length,
      slept: Number(lines('.slept')[0] || 0) };
  };
  // (1) THE GUARD, the script's first act: no word, an empty word, an odd word, no home — refused, nothing signalled, nothing removed
  const setLine = /^set -- '[^']*'\n/;
  for (const [tag, t] of [['no word', product().replace(setLine, '')], ['an empty word', product().replace(setLine, "set -- ''\n")], ['«..»', product().replace(setLine, "set -- '..'\n")],
    ['«device@a/..»', product().replace(setLine, "set -- 'device@a/..'\n")], ['a word without @', product().replace(setLine, "set -- 'device-a'\n")], ['two @', product().replace(setLine, "set -- 'device@a@b'\n")]]) {
    const g = run(`guard-${tag.replace(/\W+/g, '')}`, { text: t, table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P });
    ok(`(1) the guard refuses ${tag}: one end line «refused why=word»; nothing signalled, no supervisor asked, the folder, .vibespace and its siblings all stand`,
      !!g.end && g.end.outcome === 'refused' && g.end.why === 'word' && g.endLines === 1 && g.sent.length === 0 && g.sup.length === 0 && g.root && g.vib && g.sib, g);
  }
  const gh = run('guard-home', { env: { PATH: process.env.PATH, HOME: '', TBL: path.join(T, 'guard-home', 'tbl') }, table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P });
  ok('(1) the guard refuses a run with no HOME: «refused why=home», nothing signalled or removed', !!gh.end && gh.end.outcome === 'refused' && gh.end.why === 'home' && gh.sent.length === 0 && gh.root && gh.sib, gh);
  const red = run('guard-red', { text: product().replace(`${DT.GUARD}\n`, '').replace(setLine, "set -- ''\n") });
  ok('RED (the guard taken away, an empty word): the PARENT goes — .vibespace, every device folder and the tools with it', red.vib === false && red.sib === false, red);
  // the agent ended by its OWN birth record, a conversation by its meta, one whose meta says it ended skipped; the unit's key made ON THE MACHINE
  const ENDS = `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${P}" "$TBL/${C}"; fi; }\n`;
  const d = run('done', { waitSup: true, table: { [P]: 'l100', [C]: 'l200', [X]: 'l300' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: ENDS,
    metas: [{ childPid: C, startTime: 'l200', cmd: ['claude'] }, { childPid: X, startTime: 'l300', exited: 0 }] });
  ok('done: the agent (its birth record) and the live conversation (its meta) each get ONE SIGTERM, no hard signal after they end; the ended conversation is neither signalled nor said; ONE end line «done … ended=2 … folder=removed»; the folder goes, its siblings stand',
    !!d.end && d.end.outcome === 'done' && d.end.agent === 'ended' && d.end.pid === P && d.end.ended === 2 && d.end.folder === 'removed' && d.endLines === 1
    && d.sent.slice().sort().join('|') === [`kill -TERM ${P}`, `kill -TERM ${C}`].sort().join('|') && !d.sent.some((l) => l.includes(String(X))) && !d.root && d.sib, d);
  ok(`(2) the supervisors and the hook block are asked by the UNIT's key made on the machine from the folder's name (device@a.b-c → device-a.b-c); systemd is ASKED, never waited on (--no-block, r8804 (2)): ${d.sup.join(' · ')}`,
    d.sup.includes('systemctl --user --no-block disable --now vibespace-device-device-a.b-c.service') && d.sup.includes(`launchctl bootout gui/${UID}/cc.vibespace.device.device-a.b-c`) && d.sup.includes('drop device-a.b-c'), d.sup);
  const KEYLINE = `  key=$(printf '%s' "$1" | tr -c 'A-Za-z0-9.-' '-' | sed 's/-*$//')`;
  ok('CONTROL: the line the key\'s red is rebuilt from is in the installer\'s teardown block', SH.includes(KEYLINE));
  const dk = run('done-key-red', { text: product('device@a.b-c', SH.replace(KEYLINE, '  key=$1')), table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: ENDS });
  ok('RED (2) (the folder\'s name handed as the unit\'s key): the supervisors are asked for units that do not exist (vibespace-device-device@a.b-c…) — silently', dk.sup.some((l) => l.includes('vibespace-device-device@a.b-c.service')), dk.sup);
  // the release's pattern never reached a named agent: its title is set before its lock (agentd.js), and the title is its whole command line
  const AG = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  ok('RED (the release: «pkill -f "<root>/"»): the agent sets its title BEFORE it takes its lock, so a pattern over command lines misses the very agent a removal must end; the route sends no pattern now',
    AG.indexOf("process.title = 'vibespace-device'") > 0 && AG.indexOf("process.title = 'vibespace-device'") < AG.indexOf("fs.openSync(LOCK, 'wx')") && !/pkill|killall/.test(WIRING.slice(WIRING.indexOf("if (req.body?.remove) {"), WIRING.indexOf("return res.json({ success: true, removed: true"))));
  // KEPT: what was not read or still stands — the folder stays under it; only the dial record and the sign-in file go
  const k1 = run('kept-not-read', { table: { [P]: 'l100', [C]: 'UNREAD' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${P}"; fi; }\n`, metas: [{ childPid: C, startTime: 'l200' }] });
  ok('kept: a conversation whose start is not read is LEFT and said («left=C:not-read»), never signalled; the folder is KEPT, its dial record and sign-in file gone (it can no longer dial)',
    !!k1.end && k1.end.outcome === 'kept' && k1.end.agent === 'ended' && k1.end.left.length === 1 && k1.end.left[0].pid === C && k1.end.left[0].why === 'not-read' && k1.end.folder === 'kept'
    && k1.sent.join() === `kill -TERM ${P}` && k1.root && !k1.dial && !k1.token, k1);
  const k2 = run('kept-no-birth', { table: { [P]: 'l100' }, lock: P });
  ok('kept: an agent no birth record names, whose lock\'s number answers, is LEFT — its number SAID («agent=left-no-birth pid=P»), never signalled; the folder kept, dial record and sign-in file gone',
    !!k2.end && k2.end.outcome === 'kept' && k2.end.agent === 'left-no-birth' && k2.end.pid === P && k2.sent.length === 0 && k2.root && !k2.dial && !k2.token, k2);
  const k3 = run('kept-stands', { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P });
  ok('kept: an agent still there after the ONE shared wait and the hard signal is LEFT «stands»: SIGTERM, at most 50 waits, SIGKILL only to it, the folder kept',
    !!k3.end && k3.end.outcome === 'kept' && k3.end.agent === 'left-stands' && k3.sent.join('|') === `kill -TERM ${P}|kill -KILL ${P}` && k3.root, k3);
  // the removal's rules: a link alone as a link; a folder that is not there is said so
  const ln = run('link', { link: true, table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: ENDS });
  ok('a folder that is a LINK: the agent ended through it, then the link ALONE goes (its target stands), said «folder=link-removed»', !!ln.end && ln.end.outcome === 'done' && ln.end.folder === 'link-removed' && !ln.root && ln.target && ln.sib, ln);
  const ab = run('absent', { word: null });
  ok('a folder that is not there: «done … folder=absent», nothing signalled, the siblings stand', !!ab.end && ab.end.outcome === 'done' && ab.end.folder === 'absent' && ab.sent.length === 0 && ab.sib, ab);
  // r8804 (1) A START IS ONE VALUE: a Mac's start holds spaces. The form is the installer's OWN twin's (its ps road: no /proc entry for a
  // number at 2^22 and above, a stand-in `ps` answers the lstart), carried in the birth record, the meta and the stand-in table alike
  const LAW = DT.blockOf(SH, DT.MARKS.law);
  const macToken = (q, lstart) => spawnSync('bash', ['-c', `${LAW}\nps() { if [ "$*" = "-p ${q} -o lstart=" ]; then echo "${lstart}"; return 0; fi; return 1; }\nseen_start ${q}; printf '%s' "$SEEN_START"`], { encoding: 'utf8' }).stdout;
  const MA = macToken(P, 'Thu Dec  3 10:00:00 2026'), MC = macToken(C, 'Thu Dec  3 10:05:00 2026');
  ok(`(1) the Mac's start as the installer's own twin reads it: «${MA}» — ONE value holding spaces`, /^uThu Dec 3 10:00:00 2026$/.test(MA) && /^uThu Dec 3 10:05:00 2026$/.test(MC));
  const MAC = { table: { [P]: MA, [C]: MC, 3: 'l7', 2026: 'UNREAD' }, birth: { pid: P, start: MA, boot: '' }, lock: P, onsleep: ENDS, metas: [{ childPid: C, startTime: MC, cmd: ['claude'] }] };
  const mac = run('mac', MAC);
  ok('(1) a Mac: the agent and the conversation are each judged by their WHOLE start and get ONE SIGTERM; «ended=2» (the two seen to end); nothing is judged, signalled or said for the day (3) or the year (2026) of a start; the folder goes',
    !!mac.end && mac.end.outcome === 'done' && mac.end.agent === 'ended' && mac.end.ended === 2 && mac.sent.slice().sort().join('|') === [`kill -TERM ${P}`, `kill -TERM ${C}`].sort().join('|')
    && !mac.log.some((l) => /\s(3|2026)$/.test(l)) && !mac.root, mac);
  const JUDGED = '  tp[$n]=$1; ts[$n]=$2; n=$((n+1))\n';
  ok('CONTROL: the line the split\'s red is rebuilt from is in the installer\'s teardown block', SH.includes(JUDGED));
  const SPLIT = SH.replace(JUDGED, '  local w; for w in $1=$2; do tp[$n]=${w%%=*}; ts[$n]=${w#*=}; n=$((n+1)); done\n');   // the lined tip's road: «for id in $terms», each word a «pid=start»
  const macR = run('mac-red', { ...MAC, text: product('device@a.b-c', SPLIT) });
  ok(`RED (1) (the start split into words — the lined tip): NO signal reaches the agent or the conversation, words are counted «ended» (${macR.end && macR.end.ended}) and the year is said as a number to end`,
    !macR.sent.includes(`kill -TERM ${P}`) && !macR.sent.includes(`kill -TERM ${C}`) && !!macR.end && macR.end.ended > 2 && macR.end.left.some((x) => x.pid === 2026), macR);
  // «ended» is only ever a count of processes SEEN TO END: one judged and gone, one standing, one already gone before the run read it
  const seen = run('seen-to-end', { table: { [P]: 'l100', [C]: 'l200' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${C}"; fi; }\n`,
    metas: [{ childPid: C, startTime: 'l200' }, { childPid: X, startTime: 'l300' }] });
  ok('(1) «ended=1»: the conversation judged and then seen gone; the agent standing is LEFT «stands», the conversation already gone before the read is neither counted nor said',
    !!seen.end && seen.end.ended === 1 && seen.end.agent === 'left-stands' && seen.end.left.length === 1 && seen.end.left[0].pid === P && seen.end.left[0].why === 'stands' && !seen.end.left.some((x) => x.pid === X), seen);
  // r8930 (3) a Mac's start, the process STANDING: kept by its whole start, the folder kept
  const macS = run('mac-stands', { table: { [P]: MA, [C]: MC }, birth: { pid: P, start: MA, boot: '' }, lock: P, metas: [{ childPid: C, startTime: MC }], onsleep: `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${C}"; fi; }\n` });
  ok('(r8930 (3)) a Mac: the agent STANDS after the shared wait and the hard signal — LEFT «stands» by its whole start, SIGKILL only to it, the folder KEPT (its dial record and sign-in file gone); the conversation seen to end is «ended=1»',
    !!macS.end && macS.end.outcome === 'kept' && macS.end.agent === 'left-stands' && macS.end.pid === P && macS.end.ended === 1 && macS.end.left.length === 1 && macS.end.left[0].pid === P && macS.end.left[0].why === 'stands'
    && macS.sent.join('|') === [`kill -TERM ${P}`, `kill -TERM ${C}`, `kill -KILL ${P}`].join('|') && macS.root && !macS.dial && !macS.token && DT.teardownVerdict({ ok: true, out: macS.out }).ask.join() === String(P), macS);
  // r8804 (2) THE RUN'S OWN DEADLINE: read before every act that signals or removes; past it nothing more is done, and the end line says so
  const SLOW = `systemctl() { echo "systemctl $*" >> "$TBL/.sup"; SECONDS=$((SECONDS + 21)); }\n`;   // a supervisor that holds the run past its own 20 s (not past its reads' bound, 25 s)
  const LATE = { table: { [P]: 'l100', [C]: 'l200' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, metas: [{ childPid: C, startTime: 'l200' }], onsleep: SLOW };
  const l1 = run('late-supervisor', LATE);
  ok('(2) past its own deadline at the supervisor: NOTHING more is done — no other supervisor asked, no hook dropped, no signal, nothing removed (not even the dial record); «kept why=time … folder=untouched», each process LEFT «time» with its number',
    !!l1.end && l1.end.outcome === 'kept' && l1.end.why === 'time' && l1.end.folder === 'untouched' && l1.end.agent === 'left-time' && l1.sent.length === 0 && l1.sup.length === 1
    && l1.root && l1.dial && l1.token && [P, C].every((q) => l1.end.left.some((x) => x.pid === q && x.why === 'time')), l1);
  const LATEFN = '  [ $((SECONDS - t0)) -ge "$lim" ] || return 1\n';
  ok('CONTROL: the line the deadline\'s red is rebuilt from is in the installer\'s teardown block', SH.includes(LATEFN));
  const NOLATE = SH.replace(LATEFN, '  return 1\n');
  const l1R = run('late-supervisor-red', { ...LATE, text: product('device@a.b-c', NOLATE) });
  ok('RED (2) (no deadline of its own — the lined tip): past 20 s it still signals and removes (the dial record gone under a run the hub has already called cut)', l1R.sent.includes(`kill -TERM ${P}`) && !l1R.dial, l1R);
  const WAITLATE = `onsleep() { if [ "$1" = 1 ]; then SECONDS=$((SECONDS + 21)); fi; }\n`;
  const l2 = run('late-wait', { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: WAITLATE });
  ok('(2) the deadline passes INSIDE the shared wait: SIGTERM was sent before it, NO hard signal after it; the agent LEFT «time», the folder untouched',
    !!l2.end && l2.end.why === 'time' && l2.sent.join('|') === `kill -TERM ${P}` && l2.end.agent === 'left-time' && l2.end.folder === 'untouched' && l2.root && l2.dial, l2);
  const l2R = run('late-wait-red', { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: WAITLATE, text: product('device@a.b-c', NOLATE) });
  ok('RED (2): with no deadline of its own the hard signal is sent past it', l2R.sent.includes(`kill -KILL ${P}`), l2R);
  // r8930 (2) launchd's stop is asked in the background and waited for only until 10 s of the budget are left for the signals
  const BGLINE = '  if ! vs_td_late; then ( exec >/dev/null 2>&1 </dev/null; launchctl bootout "gui/$(id -u)/cc.vibespace.device.$key" ) & bj=$!; fi\n';
  ok('CONTROL: the background ask\'s line is in the installer\'s teardown block', SH.includes(BGLINE));
  const HOLD = `launchctl() { echo "launchctl $*" >> "$TBL/.sup"; SECONDS=$((SECONDS + 21)); }\n`;   // a stuck agent's bootout, holding 21 s
  const BOOT = { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: HOLD + `onsleep() { if [ "$1" = 1 ]; then rm -f "$TBL/${P}"; fi; }\n` };
  const bh = run('boot-holds', BOOT), bhR = run('boot-holds-red', { ...BOOT, text: product('device@a.b-c', SH.replace(BGLINE, '  vs_td_late || launchctl bootout "gui/$(id -u)/cc.vibespace.device.$key" >/dev/null 2>&1 || true\n')) });
  ok('(r8930 (2)) launchd\'s stop holding 21 s (a stuck agent) does not spend the run\'s budget: it is asked in the background, the agent is still ended by its record, «done» with no «why=time»',
    !!bh.end && bh.end.outcome === 'done' && !bh.end.why && bh.sent.includes(`kill -TERM ${P}`), bh);
  ok('RED (the cure\'s synchronous call): the 21 s go to launchd\'s stop — nothing is signalled, «kept why=time», the folder untouched', !!bhR.end && bhR.end.why === 'time' && bhR.sent.length === 0 && bhR.end.folder === 'untouched', bhR);
  const STUCK = `kill() { echo "kill $*" >> "$TBL/.log"; if [ "$1" = -0 ]; then [ "$2" = "$bj" ] && return 0; [ -s "$TBL/$2" ]; return; fi; [ "$1" = -TERM ] && rm -f "$TBL/$2"; return 0; }\nonsleep() { SECONDS=$((SECONDS + 1)); }\n`;   // the background ask never ends; each wait costs a second
  const BOUND = '-lt $((lim - 10)) ]; do sleep 0.1';
  const sk = run('boot-stuck', { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: STUCK });
  const skR = run('boot-stuck-red', { table: { [P]: 'l100' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: STUCK, text: product('device@a.b-c', SH.replace(BOUND, '-lt $((lim + 1)) ]; do sleep 0.1')) });
  ok(`(r8930 (2)) a background ask that never ends is waited for only until 10 s are left (${sk.slept} waits of a second): the agent is then ended by its record, «done»`,
    SH.includes(BOUND) && !!sk.end && sk.end.outcome === 'done' && !sk.end.why && sk.sent.includes(`kill -TERM ${P}`) && sk.slept >= 9 && sk.slept <= 11, sk);
  ok('RED (waited for past the budget): nothing is signalled, «kept why=time»', !!skR.end && skR.end.why === 'time' && !skR.sent.includes(`kill -TERM ${P}`), skR);
  // r8804 (a) a number of nought or one — or with a leading nought — is refused at the read: never judged, signalled or said
  const z = ['0', '1', '007'].map((n) => run(`lock-${n}`, { table: { 0: 'l1', 1: 'l1', 7: 'l1' }, lock: n }));
  ok('(a) a lock holding 0, 1 or 007 is refused at the read: nothing probed, nothing said, «agent=none pid=-»',
    z.every((r) => !!r.end && r.end.agent === 'none' && r.end.pid === null && !r.log.some((l) => /^kill -0 (0|1|007)$/.test(l))), z.map((r) => r.out));
  const PIDCASE = "  case \"$1\" in ''|0*|1|*[!0-9]*) return 1;; esac\n";
  ok('CONTROL: the refusal\'s line is in the installer\'s teardown block', SH.includes(PIDCASE));
  const zR = run('lock-0-red', { table: { 0: 'l1' }, lock: '0', text: product('device@a.b-c', SH.replace(PIDCASE, "  case \"$1\" in ''|*[!0-9]*) return 1;; esac\n")) });
  ok('RED (a) (no refusal): «kill -0 0» answers for the caller\'s own group, and the person would be asked to end «process 0»', !!zR.end && zR.end.agent === 'left-no-birth' && zR.end.pid === 0, zR);
  // r8804 (b) a conversation is «ended» only by its record's OWN status field — never because the word stands in its command line
  const EXGREP = `grep -q '[{,]"exited":' "$f"`;
  const EXW = { table: { [P]: 'l100', [C]: 'l200' }, birth: { pid: P, start: 'l100', boot: '' }, lock: P, onsleep: ENDS, metas: [{ childPid: C, startTime: 'l200', cmd: ['claude', '--resume', 'exited', '"exited":1'] }] };
  const ex = run('exited-word', EXW), exR = run('exited-word-red', { ...EXW, text: product('device@a.b-c', SH.replace(EXGREP, `grep -q '"exited"' "$f"`)) });
  ok('(b) a live conversation whose command line holds the word «exited» (and «"exited":» in an argument) is judged and ended like any other', SH.includes(EXGREP) && ex.sent.includes(`kill -TERM ${C}`) && !!ex.end && ex.end.ended === 2, ex);
  ok('RED (b) (the lined tip\'s word test): it is skipped, never signalled, and the folder goes under it', !exR.sent.includes(`kill -TERM ${C}`) && !exR.root, exR);
  // r8804 (e) a record value past its bound is ONE entry «not read» (said «-»): the end line stays whole
  const big = run('over-long', { table: { [P]: 'l100' }, birth: { pid: 12345678, start: 'l100', boot: '' }, metas: [{ childPid: 87654321, startTime: 'l200' }] });
  ok('(e) a birth record and a meta holding numbers past seven digits: «agent=left-not-read pid=-», «left=-:not-read»; the line parses whole, the folder kept',
    !!big.end && big.end.outcome === 'kept' && big.end.agent === 'left-not-read' && big.end.pid === null && big.end.left.length === 1 && big.end.left[0].pid === null && big.end.left[0].why === 'not-read' && big.root && big.sent.length === 0, big);
  ok('RED (e): the lined tip printed the number itself — the end line is not whole and the run reads as «not confirmed»', DT.parseTeardownEnd(`VS_TEARDOWN kept agent=left-not-read pid=12345678 ended=0 nleft=1 left=87654321:not-read folder=kept\n`) === null);
  // a birth record with no start proves nothing; the lock's number is set aside only where the record PROVED it is not the agent now
  const ub = run('unread-birth', { table: { [P]: 'l100' }, birth: { pid: P, start: '', boot: '' }, lock: P });
  const LOCKTEST = '{ [ "$agent" = none ] || [ "$lp" != "$bp" ]; }';
  const ubR = run('unread-birth-red', { table: { [P]: 'l100' }, birth: { pid: P, start: '', boot: '' }, lock: P, text: product('device@a.b-c', SH.replace(LOCKTEST, '[ "$lp" != "$bp" ]')) });
  ok('a birth record with NO start and the lock naming the same live number: LEFT «left-no-birth», its number said, never signalled; the folder kept', SH.includes(LOCKTEST) && !!ub.end && ub.end.agent === 'left-no-birth' && ub.end.pid === P && ub.sent.length === 0 && ub.root, ub);
  ok('RED (the lined tip set the lock aside whenever its number equalled the record\'s): the agent unsaid, the folder removed under it', !!ubR.end && ubR.end.outcome === 'done' && !ubR.root, ubR);
  const df = run('differs', { table: { [P]: 'l999', [X]: 'l300' }, birth: { pid: P, start: 'l100', boot: '' }, lock: X });
  ok('the record\'s number now another start, the lock naming another live number: «agent=left-differs pid=X», nothing signalled, the folder kept — and the person is NOT asked to end X (it may be a stranger\'s)',
    !!df.end && df.end.agent === 'left-differs' && df.end.pid === X && df.sent.length === 0 && df.root && DT.teardownVerdict({ ok: true, out: df.out }).ask.length === 0, df);
  // (1) ONE SEND at the route; (3) never gated on the link; (4) the reading
  const RM = WIRING.slice(WIRING.indexOf("if (req.body?.remove) {"), WIRING.indexOf("return res.json({ success: true, removed: true"));
  const SENDLINE = "const ran = made.script ? await sshRun('bash -s', 30000, made.script) : null;";
  const oneSend = (src) => { const rm = src.slice(src.indexOf("if (req.body?.remove) {"), src.indexOf("return res.json({ success: true, removed: true")); return rm.length > 0 && rm.split('sshRun(').length === 2 && rm.includes(SENDLINE); };
  ok('(1) the route sends ONE text ONCE: `bash -s` with the script dial-teardown.js makes (an installer that cannot be read sends nothing); no second send of any other text; (3) the teardown runs with no test of the link',
    oneSend(WIRING) && RM.includes("teardown = DT.teardownVerdict(ran, { error: made.error });") && !/dialLive|dialOnline/.test(RM), RM.length);
  const RELEASE = WIRING.replace(SENDLINE, `${SENDLINE}\n        if (!ran || !String(ran.out || '').includes('VS_REMOVED')) await sshRun(teardown, 30000);`);
  ok('RED (1) (r8804 (f): the release\'s second send put back INTO the product\'s own route text): the same judge says no', RELEASE !== WIRING && oneSend(RELEASE) === false);
  const V = (o, x) => DT.teardownVerdict(o, x || {});
  ok('(4) the reading: no text ⇒ «not-run, script» (nothing was sent); a SENT text with no end line ⇒ «not-confirmed, no-end»; the hub\'s cut ⇒ «not-confirmed, cut» (r8804 (2): never «did not run», never removed); a refusal ⇒ refused; kept and done read field by field, «clean» only for a done with nothing left',
    V(null, { error: 'script' }).outcome === 'not-run' && V(null, { error: 'script' }).why === 'script' && V({ ok: true, out: 'hello\n' }).outcome === 'not-confirmed' && V({ ok: true, out: 'hello\n' }).why === 'no-end'
    && V({ ok: false, out: '', timedOut: true }).outcome === 'not-confirmed' && V({ ok: false, out: '', timedOut: true }).why === 'cut' && V({ ok: false, out: '' }).outcome === 'not-confirmed'
    && V({ ok: true, out: 'VS_TEARDOWN refused why=home\n' }).outcome === 'refused'
    && V({ ok: true, out: `x\nVS_TEARDOWN kept agent=ended pid=${P} ended=1 nleft=1 left=${C}:not-read folder=kept\n` }).left[0].pid === C && V({ ok: true, out: `VS_TEARDOWN kept agent=ended pid=${P} ended=1 nleft=1 left=${C}:not-read folder=kept` }).clean === false
    && V({ ok: true, out: 'VS_TEARDOWN done agent=ended pid=1 ended=1 nleft=0 left= folder=removed\n' }).clean === true);
  ok('(4) a line not whole is no end line: an extra word, a nine-pid list, a number past seven digits — each «not-run, no-end»',
    V({ ok: true, out: 'VS_TEARDOWN done agent=ended pid=1 ended=1 nleft=0 left= folder=removed x\n' }).why === 'no-end'
    && V({ ok: true, out: `VS_TEARDOWN kept agent=ended pid=1 ended=0 nleft=9 left=${Array.from({ length: 9 }, (_, i) => `${i + 1}:stands`).join(',')} folder=kept\n` }).why === 'no-end'
    && V({ ok: true, out: 'VS_TEARDOWN kept agent=ended pid=12345678 ended=0 nleft=0 left= folder=kept\n' }).why === 'no-end');
  // r8930 (1) a send that never REACHED the machine is said as that — never «it may still be running there»
  const CONNECT = { ok: false, out: '', err: 'ssh: connect to host lab port 22: Connection refused\r\n', code: 255, timedOut: false };
  ok('(r8930 (1)) ssh\'s own exit (255), nothing back, and its words for a session never opened (refused, an unknown name, the key refused) ⇒ «not-reached»; a link broken mid-run, anything on stdout, or another exit stays «not-confirmed»; the route hands ssh\'s exit code to the verdict',
    V(CONNECT).outcome === 'not-reached' && V(CONNECT).why === 'connect' && V({ ...CONNECT, err: 'ssh: Could not resolve hostname lab: Name or service not known\n' }).outcome === 'not-reached' && V({ ...CONNECT, err: 'Permission denied (publickey).\n' }).outcome === 'not-reached'
    && V({ ...CONNECT, err: 'Connection to lab closed by remote host.\n' }).outcome === 'not-confirmed' && V({ ...CONNECT, out: 'partial\n' }).outcome === 'not-confirmed' && V({ ...CONNECT, code: 1 }).outcome === 'not-confirmed'
    && V({ ...CONNECT, timedOut: true }).outcome === 'not-confirmed' && WIRING.includes("timedOut: !!(err && err.killed), code: err ? (typeof err.code === 'number' ? err.code : null) : 0 }));"));
  ok('RED (r8930 (1): the cure\'s route, its result with no exit code): the failed connection reads «not confirmed — it may still be running there»', V({ ...CONNECT, code: undefined }).outcome === 'not-confirmed');
  // r8804 (d) the person is asked to end only what the run SHOWED to be VibeSpace's
  const vd = V({ ok: true, out: `VS_TEARDOWN kept agent=left-differs pid=${X} ended=0 nleft=2 left=${C}:stands,${P}:no-birth folder=kept\n` });
  ok('(d) «ask» holds only numbers judged by their own record and left (stands, time) — never the lock\'s number no record proves, one with no birth, or one not read', vd.ask.join() === String(C), vd);
  const OLDASK = (td) => [...(/^left-/.test(String(td.agent || '')) && td.pid ? [td.pid] : []), ...(td.left || []).map((x) => x.pid)].filter((x, i, a) => a.indexOf(x) === i);
  ok('RED (d) (the lined page\'s rule): the stranger\'s number and the unproven one are both in the ask', OLDASK(vd).includes(X) && OLDASK(vd).includes(P));
  // r8804 (c) the count before the press: THAT device folder's conversations only
  const HOSTS = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8');
  const SS = new Map([['a', { _agentdSession: true, host: 'h1', _dialDeviceId: 'd1' }], ['b', { _agentdSession: true, host: 'h1' }], ['c', { _agentdSession: true, host: 'h2', _dialDeviceId: 'd2' }]]);
  ok('(c) the conversations said before the press are those of THAT device folder (the dial road\'s `_dialDeviceId`), never the ssh-standing agent\'s on the same machine',
    DT.agentConversationsOn(SS, 'd1') === 1 && DT.agentConversationsOn(SS, '') === 0 && WIRING.includes('hosts.agentConversationsOf = (deviceId) => DT.agentConversationsOn(activeSessions, deviceId);') && HOSTS.includes('this.agentConversationsOf?.(h.deviceId)'));
  ok('RED (c) (the lined count by host): the ssh-standing agent\'s conversation is counted too', [...SS.values()].filter((x) => x._agentdSession && String(x.host) === 'h1').length === 2);
  // (4) / (5) the words: before the press, and each end (done, kept, not run), in en with their zh and ja rows
  const SM = fs.readFileSync(path.join(REPO, 'src/lib/sidebar-mounts.js'), 'utf8'), ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const KEYS = ['Removing dial-out stops the {n} conversation(s) running on "{name}" through it.', 'The removal did not run on "{name}" — its agent may still run there.',
    'Dial-out removed from "{name}", but its folder on that machine was kept: {n} process(es) VibeSpace started there may still run ({pids}) — end them on that machine.',
    'Dial-out removed from "{name}", but its folder on that machine could not be removed — remove it there by hand.',
    'The removal on "{name}" is not confirmed: it may still be running there — check that machine before you pair it again.',
    'The removal did not reach "{name}": no connection to it could be made, so nothing was done there — its agent may still run there.',
    'Dial-out removed from "{name}", but its folder on that machine was kept: something there may still run that could not be shown to belong to VibeSpace — check that machine.'];
  ok('(4) / (5) the page says the conversations it stops BEFORE the press, and each end in its own words (not run, kept, a folder not removed; the success words only for a clean run), each with its zh and ja rows',
    KEYS.every((k) => SM.includes(`tr(${JSON.stringify(k).replace(/\\"/g, '"').replace(/^"|"$/g, "'")}`) || SM.includes(`tr('${k}'`)) && KEYS.every((k) => ZH.includes(`  ${JSON.stringify(k)}: `) && JA.includes(`  ${JSON.stringify(k)}: `))
    && SM.includes("else if (td && td.outcome === 'kept')") && SM.includes("else if (td && td.outcome === 'not-confirmed')") && SM.includes("else if (td && td.outcome === 'not-reached')") && SM.includes("const ask = (Array.isArray(td.ask) ? td.ask : [])") && SM.includes("const nConv = Number(h.agentConversations) || 0;"));
}
for (const r of roots) { try { fs.rmSync(r, { recursive: true, force: true }); } catch { } }
console.log(`\n${fail ? fail + ' FAILED' : 'ALL PASS'} (${pass} passed${fail ? `, ${fail} failed` : ''})`);
process.exit(fail ? 1 : 0);
