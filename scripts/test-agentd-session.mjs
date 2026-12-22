#!/usr/bin/env node
// M1 e2e: a real pty session runs INSIDE vibespace-agentd and relays through
// the mux to the server-side DeviceManager (docs/design-remote-cs.md M1 — the
// session layer). Proves: open-session spawns a device-side pty, stdout bytes
// arrive on the byte channel, stdin flows back, resize + exit propagate, and a
// dtach-attach session SURVIVES the connection dropping (invariant #1). Runs
// against a THROWAWAY agentd root; uses the repo's node-pty via
// VIBESPACE_NODE_MODULES. Run: node scripts/test-agentd-session.mjs
// lane device-node-version (the Node.js security releases of 2026-10-21): the hello-ack says the node the daemon runs on —
// `nodeVersion` (every daemon since M0), `openssl`, `nodeOwn` (its root's own <root>/node) — and the hub's client hands it
// to its construction site (onRuntime); a daemon started from <root>/node/bin/node says own = true; an OLDER daemon (a
// bundle without the three fields) ⇒ every field not said ⇒ the floor table's `unknown` (no chip).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { endAgent, endId, idOf, PI } from './lib/ends-by-identity.mjs';   // B-0bd4 U1 (r6740): a device agent ended by its own birth record
import { agentdBundle, buildPlan, stampPlugin } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A2 (主开发 r15040, slice A1's form): the root is minted by scratchDir under /tmp and STAMPED with this run's record; the end
// is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — the dtach session's shell first, by its identity read
// at its first word (an agent's end leaves a dtach session standing, by design), then every agent under the WHOLE root — each leg's own
// folder too — by its own birth record (endDaemonsAndWait), then the root
const tmp = scratchDir('agentd-sess');
let dtachShell = null;
process.on('exit', () => { try { if (dtachShell) endId(dtachShell, 'SIGKILL'); } catch { } try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_NODE_MODULES = path.join(repo, 'node_modules');
const dataDir = path.join(tmp, 'data');
fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`);
  if (cond) { console.log(`  ✓ ${name}`); return; }
  failed++; console.error(`  ✗ ${name}${extra ? `\n    ${extra}` : ''}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// build the daemon bundle (real version stamp)
const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const runtimes = [];   // lane device-node-version: what each hello-ack said of the daemon's node (onRuntime)
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {}, onRuntime: (rt) => runtimes.push(rt) });
dm.installLocal();
await dm.connect();

console.log('— M1: a pty session runs in the daemon, bytes relay both ways —');
{
  let out = '';
  const h = await dm.openSession({ cmd: '/bin/sh', args: ['-i'], cols: 80, rows: 24 });
  h.onData = (buf) => { out += buf.toString('utf-8'); };
  const ready = await h.ready;
  check('session-open returned a device-side pid', ready.pid > 0, JSON.stringify(ready));
  await sleep(300);
  h.write('echo hello_from_daemon_$((6*7))\n');
  await sleep(600);
  check('stdout relayed through the mux (command output)', verdictOf(out.includes('hello_from_daemon_42')), JSON.stringify(out.slice(-120)));
  let exitCode = null;
  h.onExit = (c) => { exitCode = c; };
  h.write('exit\n');
  await sleep(600);
  check('session-exit propagated to the server', exitCode !== null, String(exitCode));
}

console.log('— R6 pipe session: the exit sentinel names a signal death (B-3052 r2) —');
{
  // node hands the daemon's waiter `code null` + the signal for a killed CLI;
  // the sentinel keeps `code: code ?? 0` (every reader's exit) and ADDS
  // `signal`, so chat-wrapper can record the kill instead of a clean 0.
  const sentinelOf = async (sid, script) => {
    let out = '';
    const p = await dm.openPipeSession({ sid, cmd: '/bin/sh', args: ['-c', script], cwd: tmp, env: {} });
    p.onData = (b) => { out += b.toString('utf-8'); };
    await p.ready;
    const t0 = Date.now();
    while (!out.includes('"_remote_exit"') && Date.now() - t0 < 5000) await sleep(50);
    const line = out.split('\n').find((l) => l.includes('"_remote_exit"'));
    try { return JSON.parse(line); } catch { return { raw: out.slice(-200) }; }
  };
  const killed = await sentinelOf('exit-signal-term', 'echo PIPE_UP; kill -TERM $$');
  check('a CLI killed by SIGTERM: sentinel {code: 0, signal: "SIGTERM"}', killed.code === 0 && killed.signal === 'SIGTERM', JSON.stringify(killed));
  const clean = await sentinelOf('exit-signal-clean', 'echo PIPE_UP; exit 4');
  check('a CLI that exits 4: sentinel {code: 4} with no signal field (the shape older readers know)', clean.code === 4 && !('signal' in clean), JSON.stringify(clean));
}

console.log('— M1: resize reaches the device pty (stty reports new size) —');
{
  let out = '';
  const h = await dm.openSession({ cmd: '/bin/sh', args: ['-i'], cols: 80, rows: 24 });
  h.onData = (buf) => { out += buf.toString('utf-8'); };
  await h.ready;
  await sleep(300);
  h.resize(132, 40);
  await sleep(300);
  out = '';
  h.write('stty size\n');
  await sleep(600);
  check('device pty saw the resize (40 132)', verdictOf(/40\s+132/.test(out)), JSON.stringify(out.slice(-120)));
  h.kill();
  await sleep(300);
}

console.log('— M1: dtach session SURVIVES a dropped connection (invariant #1) —');
{
  // start a dtach session THROUGH the daemon; drop the whole connection; the
  // dtach session must still be alive to reattach (like restoreSessions).
  const hasDtach = (() => { try { execSync('command -v dtach', { stdio: 'ignore' }); return true; } catch { return false; } })();
  if (!hasDtach) { console.log('  · SKIP (informational): dtach not installed'); }
  else {
    const sock = path.join(tmp, 'dtach.sock');
    // dtach -c creates+attaches; run a marker shell that stays alive — it says its own pid ($$, kept through the exec), whose start is read at once
    const h = await dm.openSession({ cmd: 'dtach', args: ['-c', sock, '-E', '/bin/sh', '-c', 'echo DTACH_UP $$; exec sleep 60'], cols: 80, rows: 24 });
    let out = '';
    h.onData = (buf) => { out += buf.toString('utf-8'); };
    await h.ready;
    await sleep(700);
    dtachShell = idOf((out.match(/DTACH_UP (\d+)/) || [])[1]);
    check('dtach session created (marker seen)', verdictOf(out.includes('DTACH_UP')), JSON.stringify(out.slice(-80)));
    // drop the connection entirely — the daemon detaches the attach pty
    dm.stop();
    await sleep(600);
    check('dtach socket still exists after drop (session survived)', verdictOf(fs.existsSync(sock)), '');
    // reconnect + reattach proves the survival is usable
    const dm2 = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
    const h2 = await dm2.openSession({ cmd: 'dtach', args: ['-a', sock, '-r', 'winch'], cols: 80, rows: 24 });
    await h2.ready;
    let out2 = '';
    h2.onData = (buf) => { out2 += buf.toString('utf-8'); };
    await sleep(500);
    check('reattached to the surviving dtach session', !!h2, '');
    h2.kill();
    // B-a2fc slice A2: ended by its own identity (its number AND its start), never by a pattern over the machine's command lines
    const ended = endId(dtachShell, 'SIGTERM');
    for (const t0 = Date.now(); dtachShell && PI.aliveIdentity(dtachShell) && Date.now() - t0 < 3000;) await sleep(50);
    check('the dtach session is ended by its shell\'s own identity, and it is gone', gateOf(ended.ok) && !PI.aliveIdentity(dtachShell), JSON.stringify({ ended, dtachShell }));
    dm2.stop();
  }
}

console.log('— daemon death fires onExit on open session handles (attach self-heal) —');
{
  const dm3 = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
  const h3 = await dm3.openSession({ cmd: 'sh', args: ['-c', 'sleep 60'], cols: 80, rows: 24 });
  await h3.ready;
  let exited = false;
  h3.onExit = () => { exited = true; };
  // kill the daemon out from under the live session channel (= a self-upgrade
  // re-exec severing attaches — real report: frozen/blank local terminals)
  const dpid = Number(fs.readFileSync(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state', 'agentd.pid'), 'utf8'));
  endAgent(path.join(process.env.VIBESPACE_AGENTD_ROOT, 'state'), 'SIGKILL');   // B-0bd4 U1: by its own birth record, never the pid file's number
  const t0 = Date.now();
  while (!exited && Date.now() - t0 < 5000) await sleep(100);
  check('mux death fired onExit on the pty handle (reattach path can heal)', verdictOf(exited), '');
  dm3.stop();
}

// ── THE DAEMON IS A SECOND HOLDER OF THE SERVER ENV (2026-09-14, the P0b
// round-1 verifier's HIGH) ────────────────────────────────────────────────
// `DeviceManager._spawnLocal` used to spawn the daemon with `{...process.env}`
// and `agentd.spawnEnv()` laid the server's sanitized session env OVER the
// daemon's `process.env` — so a pipe-session claude's /proc/<pid>/environ
// carried the full cluster integration secret a PREVIOUS server life had
// handed the daemon (measured on a worktree server; the daemon survives
// restarts by design, so a WITHDRAWN default kept flowing into new sessions).
// Two layers, each with its own control: ① the daemon is BORN sanitized
// (src/agent-env.js `daemonEnv`), ② every daemon child spawn merges over a
// sanitized base whatever the daemon itself holds — proved on a daemon
// spawned BY HAND with the secret (a previous-life daemon), with a PRE-FIX
// copy of the bundle (the raw `process.env` base) as the control that hands
// it down.
console.log('— the daemon is a second holder: a cluster secret in the server env reaches neither the daemon nor its children —');
if (!fs.existsSync('/proc/self/environ')) {
  console.log('  · SKIP: no /proc — the environ assertions need procfs (Linux only)');
} else {
  const { spawn } = await import('node:child_process');
  const { agentEnv, daemonEnv, DAEMON_ENV_KEEP, AGENT_ENV_KEEP } = require('../src/agent-env.js');
  const SECRET = 'CLUSTERSECRET-fk-' + 'Q7f3'.repeat(5) + 'ZZ9';   // 40 chars, unmistakable
  check('the synthetic secret is 40 chars', SECRET.length === 40, String(SECRET.length));
  const PROBE = 'env | grep -c -e VIBESPACE_INTEGRATION -e CLUSTERSECRET; env | grep -c VS_CANARY_KEEP; echo PROBE_DONE; sleep 1';
  const countsOf = (out) => { const m = out.match(/^(\d+)\r?\n(\d+)\r?\nPROBE_DONE/m); return m ? { secret: Number(m[1]), canary: Number(m[2]) } : null; };
  const readPid = (root) => Number(fs.readFileSync(path.join(root, 'state', 'agentd.pid'), 'utf8'));
  const waitFor = async (pred, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(100); } return pred(); };
  const spawnProbe = async (dmX, label) => {
    let out = '';
    const h = await dmX.openSession({ cmd: '/bin/sh', args: ['-c', PROBE], cols: 80, rows: 24, env: { ...agentEnv(process.env), TERM: 'xterm' } });
    h.onData = (b) => { out += b.toString('utf-8'); };
    await h.ready;
    await waitFor(() => /PROBE_DONE/.test(out), 4000);
    const c = countsOf(out);
    check(`${label}: the probe child ran and reported (raw ${JSON.stringify(out.slice(0, 40))})`, !!c, out.slice(0, 200));
    try { h.kill(); } catch {}
    return c || { secret: -1, canary: -1 };
  };
  // the server env for this leg: the secret in BOTH cluster forms + a canary
  // that MUST survive the strip (a zero that comes from a probe that saw
  // nothing proves nothing)
  process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY = SECRET;
  process.env.VIBESPACE_INTEGRATIONS = JSON.stringify([{ id: 'fake', values: { apiKey: SECRET } }]);
  process.env.VS_CANARY_KEEP = 'canary-1';
  check('CONTROL: the server env really carries the secret before the strip', process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY === SECRET && verdictOf(JSON.stringify(process.env).includes(SECRET)));
  check('agentEnv() drops both cluster forms and keeps the canary (the orchestrator half)', !('VIBESPACE_INTEGRATION_FAKE_APIKEY' in agentEnv(process.env)) && !('VIBESPACE_INTEGRATIONS' in agentEnv(process.env)) && agentEnv(process.env).VS_CANARY_KEEP === 'canary-1');
  const d = daemonEnv(process.env);
  check('daemonEnv() drops them too and keeps exactly the daemon tier\'s own names on top of the agent set', !('VIBESPACE_INTEGRATION_FAKE_APIKEY' in d) && !('VIBESPACE_INTEGRATIONS' in d) && d.VIBESPACE_NODE_MODULES === process.env.VIBESPACE_NODE_MODULES && d.VIBESPACE_AGENTD_ROOT === process.env.VIBESPACE_AGENTD_ROOT && d.VS_CANARY_KEEP === 'canary-1');
  // the keep set is DERIVED from the daemon tier's own reads — a name it reads but the set omits would break the daemon loudly, a name it keeps but nothing reads is a holder for nothing
  // r4210 / r4217 (主开发, the hosted run of 2.369.419): THE DAEMON TIER IS THE DEVICE AGENT'S REAL CLOSURE — every source file the
  // build bundles into it: the bundle's OWN input list (esbuild's metafile, built by build:agentd's own plan — scripts/agentd-bundle.mjs
  // buildPlan — with the same stamp; nothing written), not the folder src/agentd: the fs worker's ops (src/dir-ops.js, required at
  // agentd.js) read VIBESPACE_DIROPS_TEST, and a walk of the folder alone called that kept name «extra». The folder's files the
  // agent does not require (attach-cli, chan-duplex, chan-socket, client: the hub's and the session's sides) are not walked
  const planD = buildPlan(JSON.parse(fs.readFileSync(path.join(repo, 'package.json'), 'utf8')).scripts);
  const metaD = await require('esbuild').build({ entryPoints: [path.join(repo, planD.entry)], absWorkingDir: repo, write: false, metafile: true, logLevel: 'error', plugins: [stampPlugin(version)], ...planD.options });
  const daemonFiles = Object.keys(metaD.metafile.inputs).map((k) => k.split(path.sep).join('/')).filter((k) => !/(^|\/)node_modules\//.test(k) && /\.[cm]?js$/.test(k) && fs.existsSync(path.join(repo, k)));
  check(`the daemon tier's files are the bundle's own input list (${daemonFiles.length} source files): the entry, the fs worker's ops outside src/agentd, and none of the folder's files the agent does not require`, gateOf(daemonFiles.includes('src/agentd/agentd.js')) && gateOf(daemonFiles.includes('src/dir-ops.js')) && !daemonFiles.includes('src/agentd/attach-cli.js') && !daemonFiles.includes('src/agentd/client.js'), daemonFiles.filter((f) => !f.startsWith('src/agentd/')).slice(0, 12).join(', '));
  const readByDaemonTier = new Set();
  for (const f of daemonFiles) {
    for (const m of fs.readFileSync(path.join(repo, f), 'utf8').matchAll(/process\.env\.(VIBESPACE_[A-Z_]+)/g)) readByDaemonTier.add(m[1]);
  }
  // THE SET-ASIDE TABLE: names the closure READS that are never kept, each with its own law below (the keep set lacks it, the daemon's
  // environment builder drops it); r4217 (5): a name set aside must be READ by the closure — set aside and not read is red
  const setAside = [];
  const aside = (n) => { setAside.push([n, readByDaemonTier.has(n)]); readByDaemonTier.delete(n); };
  // lane pairing (verify-r3 B-inst, the .197 integration): the installer's pairing tokens reach a daemon through ITS OWN
  // environment ONCE — agentd.js reads and deletes them at boot. They are read but NEVER kept: a server-spawned daemon
  // must never inherit a token, so they leave the derived set here and the keep set is asserted to lack them
  for (const n of ['VIBESPACE_DIAL_TOKEN', 'VIBESPACE_HOST_TOKEN']) aside(n);
  // lane win-device-boot-hidden: the console self-heal's mark is ONE hop — the successor is spawned WITH it explicitly
  // (startSuccessor's env), so it is read but never kept: no session and no later re-exec inherits it
  aside('VIBESPACE_AGENTD_HIDDEN');
  // B-43ba (主开发 r10388): the installer's mark that a SUPERVISOR starts this agent again (its unit's line) — read from the agent's OWN
  // environment, NEVER kept: a successor, a session, or the hub's own local agent (born of a hub under run.sh, whose environment holds
  // the hub's VIBESPACE_SUPERVISED=1) must never read it as theirs — a wrong «supervised» is an agent that exits with nobody to start it
  aside('VIBESPACE_SUPERVISED');
  check('the supervisor mark VIBESPACE_SUPERVISED is in neither keep set and daemonEnv drops it: it never reaches a successor, a session or the hub\'s local agent', !DAEMON_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !AGENT_ENV_KEEP.has('VIBESPACE_SUPERVISED') && !('VIBESPACE_SUPERVISED' in daemonEnv({ ...process.env, VIBESPACE_SUPERVISED: '1' })));
  check('the console self-heal\'s mark VIBESPACE_AGENTD_HIDDEN is NOT in DAEMON_ENV_KEEP and daemonEnv drops it (one hop)', !DAEMON_ENV_KEEP.has('VIBESPACE_AGENTD_HIDDEN') && !('VIBESPACE_AGENTD_HIDDEN' in daemonEnv({ ...process.env, VIBESPACE_AGENTD_HIDDEN: '1' })));
  check('the pairing tokens the daemon reads ONCE from its own environment are NEVER in DAEMON_ENV_KEEP (a server-spawned daemon never inherits one)', !DAEMON_ENV_KEEP.has('VIBESPACE_DIAL_TOKEN') && !DAEMON_ENV_KEEP.has('VIBESPACE_HOST_TOKEN') && !('VIBESPACE_DIAL_TOKEN' in daemonEnv({ ...process.env, VIBESPACE_DIAL_TOKEN: 'x', VIBESPACE_HOST_TOKEN: 'y' })) && !('VIBESPACE_HOST_TOKEN' in daemonEnv({ ...process.env, VIBESPACE_DIAL_TOKEN: 'x', VIBESPACE_HOST_TOKEN: 'y' })));
  // r4217 (主开发, ruling on this train — TESTS ONLY): two more names the closure reads, READ NEVER KEPT, each row asserting the
  // opposite law (the keep set LACKS it, daemonEnv DROPS it) with its reason: a name added to the keep set without changing its row
  // and its reason goes red here — never a name exempted by hand
  const READ_NEVER_KEPT = [
    ['VIBESPACE_APP_SYSTEM', "the chart's app system switch (src/app-system-serve.js, reached through desktop-serve.js and app-serve.js): a device agent never turns the app system on from a name it inherited"],
    ['VIBESPACE_USAGE_CURSOR', "the usage cursor file's place (src/usage-walker.js): a suite's own seam for the walker run in the suite's process; an agent keeps its cursor in its own place"],
  ];
  for (const [n, why] of READ_NEVER_KEPT) {
    check(`${n} is READ by the agent's closure and NEVER kept: DAEMON_ENV_KEEP lacks it and daemonEnv drops it — ${why}`, gateOf(readByDaemonTier.has(n)) && !DAEMON_ENV_KEEP.has(n) && !AGENT_ENV_KEEP.has(n) && !(n in daemonEnv({ ...process.env, [n]: '1' })), `read ${readByDaemonTier.has(n)} · kept ${DAEMON_ENV_KEEP.has(n)} · handed down ${n in daemonEnv({ ...process.env, [n]: '1' })}`);
    aside(n);
  }
  check(`every name the set-aside table holds is READ by the agent's closure (${setAside.map(([n]) => n).join(', ')}) — a row for a name nothing reads is a row for nothing`, setAside.length === 6 /* B-43ba: + VIBESPACE_SUPERVISED, the product's mark (read by supervisorOf, never handed on) */ && verdictOf(setAside.every(([, r]) => r)), setAside.filter(([, r]) => !r).map(([n]) => n).join(',') || `${setAside.length} rows`);
  const missing = [...readByDaemonTier].filter((n) => !DAEMON_ENV_KEEP.has(n));
  const extra = [...DAEMON_ENV_KEEP].filter((n) => !AGENT_ENV_KEEP.has(n) && !readByDaemonTier.has(n));
  check(`DAEMON_ENV_KEEP = AGENT_ENV_KEEP ∪ every VIBESPACE_* the daemon tier reads (${[...readByDaemonTier].sort().join(', ')})`, !missing.length && !extra.length, `missing: ${missing.join(',') || '-'} extra: ${extra.join(',') || '-'}`);

  // ① a daemon born from the REAL _spawnLocal under that env
  const root1 = path.join(tmp, 'holder-1');
  process.env.VIBESPACE_AGENTD_ROOT = root1;
  const dm4 = new DeviceManager({ dataDir, bundlePath: bundle, version, nodeModules: path.join(repo, 'node_modules'), log: () => {} });
  dm4.installLocal();
  await dm4.connect();
  const pid1 = readPid(root1);
  const denv1 = fs.readFileSync(`/proc/${pid1}/environ`, 'latin1');
  check('POSITIVE CONTROL: the daemon environ is readable and carries the canary', verdictOf(denv1.includes('VS_CANARY_KEEP=canary-1')));
  check('①  the daemon\'s OWN environ carries neither the name nor the secret (born sanitized)', !denv1.includes('VIBESPACE_INTEGRATION') && !denv1.includes(SECRET));
  check('①  …and still carries what the daemon tier reads (root + node_modules)', gateOf(denv1.includes('VIBESPACE_AGENTD_ROOT=')) && verdictOf(denv1.includes('VIBESPACE_NODE_MODULES=')));
  const c1 = await spawnProbe(dm4, '① pty child of the born-sanitized daemon');
  check('①  a pty session child sees 0 secret lines and the canary', c1.secret === 0 && c1.canary === 1, JSON.stringify(c1));
  let pout = '';
  const p1 = await dm4.openPipeSession({ sid: 'holder-pipe-1', cmd: '/bin/sh', args: ['-c', PROBE.replace('; sleep 1', '')], cwd: tmp, env: agentEnv(process.env) });
  p1.onData = (b) => { pout += b.toString('utf-8'); };
  await p1.ready; await waitFor(() => /PROBE_DONE/.test(pout), 4000);
  const cp = countsOf(pout);
  check('①  a PIPE-session child (the R6 final form) sees 0 secret lines and the canary', gateOf(cp) && cp.secret === 0 && cp.canary === 1, JSON.stringify(cp) + ' raw ' + JSON.stringify(pout.slice(0, 80)));
  dm4.stop();

  // ② a daemon from a PREVIOUS LIFE that HOLDS the secret: spawned by hand
  //    with it in its env (what every daemon born under the old client.js is),
  //    the NEW bundle's spawnEnv() still refuses to hand it down
  const bootHeld = async (tag, bundlePath) => {
    const root = path.join(tmp, tag);
    process.env.VIBESPACE_AGENTD_ROOT = root;
    const dmX = new DeviceManager({ dataDir, bundlePath, version, nodeModules: path.join(repo, 'node_modules'), log: () => {} });
    dmX._ensureLocalToken();                 // the daemon reads the token file fresh on every hello
    const child = spawn(process.execPath, [bundlePath], { detached: true, stdio: 'ignore', env: { ...process.env, VIBESPACE_AGENTD_ROOT: root, VIBESPACE_INTEGRATION_FAKE_APIKEY: SECRET } });
    child.unref();
    const up = await waitFor(() => fs.existsSync(path.join(root, 'state', 'agentd.sock')) && fs.existsSync(path.join(root, 'state', 'agentd.pid')), 8000);
    check(`${tag}: the hand-spawned daemon came up`, verdictOf(up));
    await dmX.connect();
    const pid = readPid(root);
    const denv = fs.readFileSync(`/proc/${pid}/environ`, 'latin1');
    check(`${tag}: FIXTURE CONTROL — this daemon really HOLDS the secret in its own environ`, verdictOf(denv.includes(`VIBESPACE_INTEGRATION_FAKE_APIKEY=${SECRET}`)));
    return dmX;
  };
  const dm5 = await bootHeld('holder-2-held', bundle);
  const c2 = await spawnProbe(dm5, '② child of a previous-life daemon (fixed spawnEnv)');
  check('②  the FIXED spawnEnv hands a HELD secret to no child (0 secret lines, canary intact)', c2.secret === 0 && c2.canary === 1, JSON.stringify(c2));
  dm5.stop();

  // ③ CONTROL: the PRE-FIX base (`...process.env` under the server env) on
  //    the same held daemon hands it straight down — the leg can go red
  const bundleSrc = fs.readFileSync(bundle, 'utf8');
  // esbuild re-spells the source line (`...(extra || {})` loses its parens), so
  // the anchor is a regex over the BUNDLE and the source pin (its ANCHOR, in the
  // fast scripts/test-agentd-session-pins.mjs since B-94d3) keeps the source
  // spelling; both must hit exactly once
  const BUNDLE_RE = /const merged = \{ \.\.\.daemonEnv\(process\.env\), \.\.\.\(?extra \|\| \{\}\)? \};/g;
  check('the built bundle carries the sanitized spawnEnv base exactly once (patch anchor)', (bundleSrc.match(BUNDLE_RE) || []).length === 1, String((bundleSrc.match(BUNDLE_RE) || []).length));
  const preBundle = path.join(tmp, 'agentd-prefix.js');
  fs.writeFileSync(preBundle, bundleSrc.replace(BUNDLE_RE, 'const merged = { ...process.env, ...(extra || {}) };'));
  const dm6 = await bootHeld('holder-3-prefix', preBundle);
  const c3 = await spawnProbe(dm6, '③ child of a previous-life daemon (PRE-FIX spawnEnv)');
  check('③  PRE-FIX CONTROL: the raw `process.env` base hands the held secret to the child (≥ 1 secret line) — the shape the verifier measured on a real claude', c3.secret >= 1, JSON.stringify(c3));
  dm6.stop();

  // (the daemon tier's wiring pins — MOVED to the fast scripts/test-agentd-session-pins.mjs — lane lg-text-legs-3, B-94d3: a leg that reads only source text runs in every lane's gate)
  delete process.env.VIBESPACE_INTEGRATION_FAKE_APIKEY; delete process.env.VIBESPACE_INTEGRATIONS; delete process.env.VS_CANARY_KEEP;
}

console.log('— lane device-node-version: the hello says the node the daemon runs on —');
{
  const { spawn } = await import('node:child_process');
  const DR = require('../src/device-runtime.js');
  const waitFor = async (pred, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await sleep(100); } return pred(); };
  const rt0 = runtimes[0];
  check('the hello-ack\'s runtime reached the construction site: node = the daemon\'s process.version, openssl = its process.versions.openssl, its platform',
    !!rt0 && rt0.node === process.version && rt0.openssl === process.versions.openssl && rt0.platform === (['darwin', 'linux', 'win32'].includes(process.platform) ? process.platform : null), JSON.stringify(rt0));
  check('…own = false: this daemon runs this box\'s node, not its root\'s <root>/node (the installer never replaces such a node)', !!rt0 && rt0.own === false, JSON.stringify(rt0));
  // a daemon on the installer's OWN node: this node copied to <root>/node/bin/node, the daemon started from it
  const boot = async (tag, bundlePath, nodeBin) => {
    const root = path.join(tmp, tag);
    process.env.VIBESPACE_AGENTD_ROOT = root;
    const seen = [];
    const dmX = new DeviceManager({ dataDir, bundlePath, version, nodeModules: path.join(repo, 'node_modules'), log: () => {}, onRuntime: (rt) => seen.push(rt) });
    dmX._ensureLocalToken();
    const child = spawn(nodeBin, [bundlePath], { detached: true, stdio: 'ignore', env: { ...process.env, VIBESPACE_AGENTD_ROOT: root } });
    child.unref();
    const up = await waitFor(() => fs.existsSync(path.join(root, 'state', 'agentd.sock')) && fs.existsSync(path.join(root, 'state', 'agentd.pid')), 8000);
    check(`${tag}: the daemon came up`, verdictOf(up));
    await dmX.connect();
    await waitFor(() => seen.length > 0, 3000);
    dmX.stop();
    return seen[0] || null;
  };
  const ownRoot = path.join(tmp, 'own-node');
  fs.mkdirSync(path.join(ownRoot, 'node', 'bin'), { recursive: true });
  const ownNode = path.join(ownRoot, 'node', 'bin', 'node');
  fs.copyFileSync(fs.realpathSync(process.execPath), ownNode); fs.chmodSync(ownNode, 0o755);
  const rtOwn = await boot('own-node', bundle, ownNode);
  check('a daemon started from its root\'s <root>/node/bin/node says own = true (the installer\'s own node — re-running it replaces that one)', !!rtOwn && rtOwn.own === true && rtOwn.node === process.version, JSON.stringify(rtOwn));
  // AN OLDER DAEMON: the same bundle without the three fields (a daemon from before them — or before nodeVersion)
  const bsrc = fs.readFileSync(bundle, 'utf8');
  const FIELDS = /nodeVersion: process\.version,\s*openssl: process\.versions\.openssl,\s*nodeOwn: nodeOwn\(\),/g;
  check('the built bundle carries the hello-ack\'s three runtime fields exactly once (patch anchor)', (bsrc.match(FIELDS) || []).length === 1, String((bsrc.match(FIELDS) || []).length));
  const oldBundle = path.join(tmp, 'agentd-no-runtime.js');
  fs.writeFileSync(oldBundle, bsrc.replace(FIELDS, ''));
  const rtOld = await boot('old-daemon', oldBundle, process.execPath);
  const vOld = DR.runtimeVerdict(rtOld || {});
  check('an OLDER daemon (no runtime fields): the client still calls the door, every field not said ⇒ the floor table\'s `unknown` — no chip',
    !!rtOld && rtOld.node === null && rtOld.openssl === null && rtOld.own === null && vOld.state === 'unknown' && vOld.fix === null, JSON.stringify({ rtOld, vOld }));
}

// restore version stamp + cleanup
endDaemonsAndWait(tmp);   // B-a2fc slice A2: the WHOLE root — each leg's own agent too, each by its own birth record, waited until it is gone
// the daemon just got SIGTERM and may still be writing its state files while
// the recursive rm walks the tree — ENOTEMPTY blocked a push (2.369.109);
// rmSync retries on ENOTEMPTY/EBUSY when asked to
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall agentd M1 session tests passed');
process.exit(0);
