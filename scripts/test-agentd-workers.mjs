#!/usr/bin/env node
// R2 — daemon worker isolation (docs/design-three-tier.md).
//
// THE INVARIANT: a hung filesystem path (dead FUSE mount class) may starve a
// WORKER — which the pool then deadlines, terminates and respawns — but can
// never starve the daemon loop that keeps every session pipe alive. This
// drives a REAL daemon: a read on a FIFO with no writer blocks the sync open
// forever; the op must come back as a deadline ERROR while the daemon keeps
// answering other ops THROUGHOUT, and fs ops must work again afterwards
// (worker respawned). Also pins the id-leak regression found while building
// this: the pool job id must never overwrite the mux request id (the two id
// spaces happened to align until unrelated ops skewed them — ops then hung).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { verdictOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };

// B-a2fc slice C (主开发 r12290 / r12291, the thirteen rows' first slice): the root is minted by scratchDir under /tmp and STAMPED with
// this run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('r2w');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir);
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
const { DeviceManager } = require(REPO + '/src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: path.join(REPO, 'data/bin/vibespace-agentd.js'), version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
await dm.connect();

// ── id-skew guard first: burn mux ids with NON-fs ops, then do fs ops ──
const srv = net.createServer((s) => s.pipe(s));
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
await dm.tcpForward(srv.address().port);
try { await dm.tcpForward(1); } catch { }
const p1 = path.join(tmp, 'skew.txt');
await dm.fsWrite(p1, 'post-skew', { by: 'system:test' });
const rr1 = await dm.fsReadRange(p1, 0, 64);
ok(rr1.data.toString() === 'post-skew', 'fs ops answer correctly AFTER unrelated ops skewed the id spaces (the id-leak regression)');

// ── the hang: a FIFO with no writer blocks the worker's sync open ──
const fifo = path.join(tmp, 'hang.fifo');
execFileSync('mkfifo', [fifo]);
const t0 = Date.now();
let hangErr = null;
const hungOp = dm.fsReadRange(fifo, 0, 10).catch((e) => { hangErr = e; });

// while the op is stuck, the daemon must keep answering EVERYTHING else
await new Promise((r) => setTimeout(r, 1500));
const mid = await dm.runCmd('echo', ['alive'], { by: 'system:test' });
ok(mid.stdout.trim() === 'alive', 'daemon answers run-cmd WHILE an fs op is wedged on the FIFO');
const midProbe = await dm.probeCli();
ok(!!midProbe?.facts, 'daemon answers probe ops mid-hang (session-pipe loop never starved)');
const p2 = path.join(tmp, 'during.txt');
await dm.fsWrite(p2, 'during-hang', { by: 'system:test' });
ok(fs.readFileSync(p2, 'utf8') === 'during-hang', 'OTHER fs ops complete mid-hang (second worker serves them)');

await hungOp;
const took = Date.now() - t0;
ok(!!hangErr && verdictOf(/deadline/.test(hangErr.message)), `the wedged op surfaces as a DEADLINE error (${hangErr && hangErr.message})`);
ok(took < 25000, `deadline fired in bounded time (${(took / 1000).toFixed(1)}s), not a 30s+ transport timeout`);

// ── self-heal: the terminated worker respawns; fs ops keep working ──
await new Promise((r) => setTimeout(r, 800));
const p3 = path.join(tmp, 'after.txt');
await dm.fsWrite(p3, 'healed', { by: 'system:test' });
const rr3 = await dm.fsReadRange(p3, 0, 64);
ok(rr3.data.toString() === 'healed', 'pool self-heals after terminating the wedged worker');

srv.close();
endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); // a worker may still be flushing agentd/state when the suite tears down: ENOTEMPTY once on the Actions mirror (2.369.125 r8), node retries it
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
