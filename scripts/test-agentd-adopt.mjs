#!/usr/bin/env node
// Pipe-session ADOPTION across a daemon restart (the 2026-07-17 userL
// outage): a remote chat child is spawned as `sh -lc '… exec … <cli>'`, so
// after the execs its /proc cmdline no longer contains the recorded argv0
// ('sh'). The old _childAlive cmdline check therefore misjudged every LIVE
// child as a recycled pid when a daemon upgrade re-exec forced re-adoption —
// open() synthesized a `_remote_exit code:143 crashed` sentinel, the wrapper
// finalized the session dead, and the real claude ran on ORPHANED (and the
// same misjudgment made kill-pipe-session a no-op). Fix = exec-proof
// startTime identity + an adopted-child liveness watcher (keeper parity).
// Run: node scripts/test-agentd-adopt.mjs
import './scratch.mjs';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';   // r5404: the harness's own end-and-wait
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { endAgent, endId, endIds, idOf } from './lib/ends-by-identity.mjs';   // B-0bd4 U1 (r6740): a device agent ended by its own birth record
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A2 (主开发 r15040, slice A1's form): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end
// is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under the WHOLE root by its own
// birth record (endDaemonsAndWait), then the sessions' children it leaves by design, each by its identity read at its start (born: an
// agent's end never ends them), then the root; the suite's own end at its last lines still ends its agent first
const tmp = scratchDir('agentd-adopt');
const kids = [];
const born = (pid) => { const id = idOf(pid); if (id) kids.push(id); return id; };   // the child's number AND start, read the moment its session is ready
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { endIds(kids); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
const dataDir = path.join(tmp, 'data');
fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const until = async (fn, ms, step = 250) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await sleep(step); } return fn(); };

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const ROOT = process.env.VIBESPACE_AGENTD_ROOT;
const sessFile = (sid, ext) => path.join(ROOT, 'state', 'sessions', sid + ext);
const daemonPid = () => Number(fs.readFileSync(path.join(ROOT, 'state', 'agentd.pid'), 'utf8'));
const killDaemon = async () => {
  const pid = daemonPid();
  endAgent(path.join(ROOT, 'state'), 'SIGTERM');   // B-0bd4 U1: by the agent's own birth record, never the pid file's number
  await until(() => !alive(pid), 5000);
  return !alive(pid);
};
const mkDm = () => new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });

let dm = mkDm();
dm.installLocal();
await dm.connect();

console.log('— adoption: a live exec-away child survives a daemon restart —');
let childA;
{
  // the REAL remote-chat spawn shape: sh -lc '… exec …' (cmdline loses "sh")
  const h = await dm.openPipeSession({ sid: 'adopt-a', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {} });
  const r = await h.ready;
  childA = r.pid; born(childA);
  check('pipe child spawned (fresh)', !r.existing && childA > 0, JSON.stringify(r));
  // (right at an exec the kernel shows an EMPTY command line, for as long as it lays the new one: «no sh in it» is true of that one too — the one red of 2.369.469's own public run)
  await until(() => { try { return fs.readFileSync(`/proc/${childA}/cmdline`, 'utf8').startsWith('sleep'); } catch { return false; } }, 3000, 25);
  let cmdline = ''; try { cmdline = fs.readFileSync(`/proc/${childA}/cmdline`, 'utf8').replace(/\0/g, ' ').trim(); } catch { }
  check('child exec\'d away from argv0 (cmdline lacks "sh")', verdictOf(cmdline.startsWith('sleep')), cmdline);
  await until(() => { try { return !!JSON.parse(fs.readFileSync(sessFile('adopt-a', '.json'), 'utf8')).childPid; } catch { return false; } }, 10000);   // its number is written behind the answer (row B-a89e)
  const meta = JSON.parse(fs.readFileSync(sessFile('adopt-a', '.json'), 'utf8'));
  check('meta records exec-proof startTime', !!meta.startTime, JSON.stringify(meta));

  check('daemon killed (simulated upgrade re-exec)', verdictOf(await killDaemon()), '');
  dm.stop();
  dm = mkDm();
  await dm.connect(); // respawns a fresh daemon on the same root

  const h2 = await dm.openPipeSession({ sid: 'adopt-a', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {}, offset: 0 });
  const r2 = await h2.ready;
  check('re-open ADOPTS the live child (existing, not exited)', gateOf(r2.existing) && r2.exited === undefined, JSON.stringify(r2));
  await sleep(600);
  const out = fs.readFileSync(sessFile('adopt-a', '.out'), 'utf8');
  check('NO synthesized crash sentinel for the live child', !out.includes('_remote_exit'), out.slice(-200));
  check('child still running after adoption', verdictOf(alive(childA)), String(childA));
}

console.log('— kill-pipe-session actually kills an ADOPTED child (terminate path) —');
{
  const ka = await dm.killPipeSession('adopt-a');
  check('adopted child killed by kill-pipe-session — and the kill ANSWERS it (B-0bd4 U0: ok)', ka.ok === true && verdictOf(await until(() => !alive(childA), 6000)), `${childA} ${JSON.stringify(ka)}`);
}

// B-0bd4 U0 (主开发 r6725): a record with NO birth is never signalled — and the hub that asked is TOLD (kill-result), so the person's
// Terminate says «not stopped» by name instead of nothing. The same child, its birth put back: proven, signalled, ended (the agent ends
// its own child: nothing here signals it)
console.log('— a kill ANSWERS: a record with no birth is refused and said, never signalled —');
{
  const h = await dm.openPipeSession({ sid: 'adopt-d', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {} });
  const { pid } = await h.ready; born(pid);
  const mf = sessFile('adopt-d', '.json');
  await until(() => { try { return !!JSON.parse(fs.readFileSync(mf, 'utf8')).childPid; } catch { return false; } }, 10000);   // its number is written behind the answer (row B-a89e)
  const meta = JSON.parse(fs.readFileSync(mf, 'utf8'));
  const birth = meta.startTime;
  delete meta.startTime;   // an older agent's record: no birth
  fs.writeFileSync(mf, JSON.stringify(meta));
  const r1 = await dm.killPipeSession('adopt-d');
  await sleep(3000);   // r6796 (4): past the agent's 2.5 s second step — a refused record gets no late SIGKILL either
  check('a birthless record: the kill is REFUSED and answered (unprovable, its pid) — the child lives past the second step\'s 2.5 s', !!birth && r1.ok === false && r1.why === 'unprovable' && r1.pid === pid && verdictOf(alive(pid)), `${pid} ${JSON.stringify(r1)}`);
  fs.writeFileSync(mf, JSON.stringify({ ...meta, startTime: birth }));
  const r2 = await dm.killPipeSession('adopt-d');
  check('its birth back: the kill is answered ok and the child ends', r2.ok === true && verdictOf(await until(() => !alive(pid), 6000)), `${pid} ${JSON.stringify(r2)}`);
  const r3 = await dm.killPipeSession('no-such-sid');
  check('a sid with no record: answered no-session (nothing of it runs there)', r3.ok === false && r3.why === 'no-session', JSON.stringify(r3));
}

console.log('— adopted-child watcher writes the exit sentinel (no wait() possible) —');
{
  const h = await dm.openPipeSession({ sid: 'adopt-b', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {} });
  const { pid } = await h.ready, was = born(pid);
  check('daemon killed again', verdictOf(await killDaemon()), '');
  dm.stop();
  dm = mkDm();
  await dm.connect();
  const h2 = await dm.openPipeSession({ sid: 'adopt-b', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {}, offset: 0 });
  const r2 = await h2.ready;
  check('second child adopted alive', gateOf(r2.existing) && r2.exited === undefined, JSON.stringify(r2));
  const sent = endId(was, 'SIGKILL'); // the child dies while only ADOPTED (unwaitable) — by its identity, read at its start (B-a2fc slice A2)
  const ok = await until(() => {
    try { return fs.readFileSync(sessFile('adopt-b', '.out'), 'utf8').includes('_remote_exit'); } catch { return false; }
  }, 12000, 500);
  check('watcher wrote the exit sentinel for the dead adopted child', gateOf(sent.ok) && verdictOf(ok), `the kill: ${JSON.stringify(sent)}`);
  let meta = {}; await until(() => { try { meta = JSON.parse(fs.readFileSync(sessFile('adopt-b', '.json'), 'utf8')); } catch { return false; } return meta.exited !== undefined; }, 12000, 50);   // the end mark goes first, the record lands behind it (row B-802b)
  check('meta finalized (exited set, adopted-flagged)', meta.exited !== undefined && meta.adopted === true, JSON.stringify(meta));
}

console.log('— a birthless record (an older agent wrote it) is re-adopted AS IT IS: no birth minted, its kill answered unprovable (B-0bd4 U2 G) —');
{
  const h = await dm.openPipeSession({ sid: 'adopt-c', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {} });
  const { pid } = await h.ready, was = born(pid);
  // simulate a pre-fix meta: strip startTime (old daemons never wrote it)
  const mf = sessFile('adopt-c', '.json');
  await until(() => { try { return !!JSON.parse(fs.readFileSync(mf, 'utf8')).childPid; } catch { return false; } }, 10000);   // its number is written behind the answer (row B-a89e)
  const meta = JSON.parse(fs.readFileSync(mf, 'utf8'));
  delete meta.startTime;
  fs.writeFileSync(mf, JSON.stringify(meta));
  check('daemon killed a third time', verdictOf(await killDaemon()), '');
  dm.stop();
  dm = mkDm();
  await dm.connect();
  // B-0bd4 U2 (G, 主开发 r6855): the restarted agent adopts it AS IT IS — no birth is minted (the release wrote the pid's start of NOW
  // into it here) — so its kill stays refused and answered (unprovable, its pid), the child alive. RED: the fast
  // scripts/test-agentd-adopt-pins.mjs plants the release's mint back into the adopt and reads the birth it writes
  const h3 = await dm.openPipeSession({ sid: 'adopt-c', cmd: 'sh', args: ['-lc', 'exec sleep 300'], cwd: tmp, env: {}, offset: 0 });
  const r3 = await h3.ready;
  const after = JSON.parse(fs.readFileSync(mf, 'utf8'));
  const k3 = await dm.killPipeSession('adopt-c');
  await sleep(3000);   // past the agent's 2.5 s second step
  check('the restarted agent re-adopts a birthless record as it is (no startTime written) and its kill is refused, unprovable, the child alive', r3.existing === true && !after.startTime && k3.ok === false && k3.why === 'unprovable' && k3.pid === pid && alive(pid), `${pid} ${JSON.stringify({ r3, startTime: after.startTime, k3 })}`);
  // (the legacy fallback's cmdline pin — MOVED to the fast scripts/test-agentd-adopt-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  endId(was, 'SIGKILL');   // its record is refused by design: the suite ends the child itself, by its identity read at its start
}

dm.stop();
// r5404 (lane bl-machines-b — the 2.369.422 hosted proof's red, placed): a daemon must be GONE before its root goes — its SIGTERM
// handler's last log line re-creates agentd/state/agentd.log under a racing rmSync (ENOTEMPTY, the 2.369.217 runner red's class)
// (before: a SIGTERM, a fixed 300 ms standing for «gone», and a removal whose error was swallowed)
const end = endDaemonsAndWait(ROOT);
check('the daemon ends on SIGTERM and is gone before its root is removed', end.pids.length >= 1 && gateOf(end.gone) && !end.killed, JSON.stringify(end));
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
console.log(failed ? `\n${failed} FAILED` : '\nagentd adoption test passed');
process.exit(failed ? 1 : 0);
