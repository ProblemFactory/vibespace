#!/usr/bin/env node
// Device #0 is REACHABLE (CS separation keystone, 2.276.0 — live proof).
//
// hosts.device(falsy) returning the local DeviceManager is what lets every
// consumer be written once. test-writer-sweep proves the consumer logic with
// fakes; THIS test proves the actual chain — a real daemon on a real unix
// socket, resolved through hosts.deviceBounded(null), running a real command
// — because 2.276.0 routed a destructive SIGTERM sweep through this handle
// and an unverified keystone is how "local never had the sweep" repeats
// with the opposite sign.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };

// throwaway root + dataDir (never the user's real ~/.vibespace or data/):
// construct device #0 EXACTLY as server.js does — the DeviceManager's local
// transport provisions and spawns its own daemon under VIBESPACE_AGENTD_ROOT.
// B-a2fc slice C (主开发 r11469 / r11642): ONE root, minted by scratchDir under /tmp and STAMPED with this run's record; the agent's root
// and the manager's data are folders in it. The end is armed BEFORE the start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends
// device #0 by its own birth record (endDaemonsAndWait), then the root; the closing leg below ends it first on the ordinary road
const SCR = scratchDir('dev0');
const root = path.join(SCR, 'root'); fs.mkdirSync(root);
const dataDir = path.join(SCR, 'data'); fs.mkdirSync(dataDir);
process.on('exit', () => { try { endDaemonsAndWait(root); } catch { } try { fs.rmSync(SCR, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(root, 'agentd');
const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const dm = new DeviceManager({
  dataDir,
  bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'),
  version: require(path.join(REPO, 'package.json')).version,
  nodeModules: path.join(REPO, 'node_modules'),
  log: () => { },
});
await dm.connect();

// a hosts-like object EXACTLY as server.js wires it (setLocalDevice at boot)
const { HostManager } = require(path.join(REPO, 'src/hosts.js'));
const hosts = Object.create(HostManager.prototype);
hosts._localDevice = null;
hosts.setLocalDevice(dm);

// ── the keystone: falsy hostId resolves device #0 through the SAME API ──
const viaNull = await hosts.device(null);
const viaLocal = await hosts.device('local');
const viaBounded = await hosts.deviceBounded(null, 5000);
ok(viaNull === dm && viaLocal === dm && viaBounded === dm, "device(null) / device('local') / deviceBounded(null) all resolve device #0");

const r = await viaBounded.runCmd('sh', ['-c', 'echo dev0-$((6*7))'], { by: 'system:test', timeoutMs: 8000 });
ok(verdictOf(String(r?.stdout || '').includes('dev0-42')), 'runCmd over the local unix socket executes for real');

// fs ops — the same op surface every remote consumer uses
const p = path.join(root, 'probe.txt');
await viaBounded.fsWrite(p, Buffer.from('one surface'), { by: 'system:test' });
const rd = await viaBounded.fsReadRange(p, 0, 1024);
ok(rd?.data?.toString() === 'one surface', 'fsWrite + fsReadRange round-trip on device #0');

// discovery-snapshot answers too (2.278.0 shared facts run HERE for dial devices)
const snap = await viaBounded.discoverySnapshot();
ok(gateOf(snap) && gateOf(Array.isArray(snap.locks)) && verdictOf(Array.isArray(snap.jsonls)), 'discovery-snapshot serves from the same daemon');

// honesty when device #0 is absent: throw, never a silent pretend-machine
hosts.setLocalDevice(null);
let threw = null;
try { await hosts.device(null); } catch (e) { threw = e; }
ok(gateOf(threw) && verdictOf(/local device/.test(threw.message)), 'no local daemon ⇒ device(null) throws (callers keep their legacy fallback)');

try { dm.stop?.(); } catch { }
// device #0 must be GONE before its root goes: its SIGTERM handler's last log line re-creates agentd/state/agentd.log
// under a racing rmSync (ENOTEMPTY, the 2.369.217 runner red)
const end = endDaemonsAndWait(root);
ok(end.pids.length >= 1 && gateOf(end.gone) && !end.killed, 'device #0 ends on SIGTERM and is gone before its root is removed');
fs.rmSync(SCR, { recursive: true, force: true });
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
