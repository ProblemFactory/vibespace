#!/usr/bin/env node
// test-dial-download-real — B-a1c5 (主开发 r11053, a hotfix): THE HEAVY LEG of scripts/test-dial-download.mjs — a paired machine's
// download through a REAL agent (the bundle as it ships, scripts/agentd-bundle.mjs, its own root and home), the REAL DeviceManager
// and the REAL RemoteFs, into a real http reply read by a real client. (1) A file of 8 MiB (32 of the link's 256 KiB windows) to a
// reader that takes nothing for 1.5 s, then reads: whole, in order, ended clean; the bytes the hub held for it (handed to the reply,
// not yet taken — counted at every write) never passed the window + the reply's mark (L2). RED: a copy credited on arrival (the
// release's road) holds far more. (2) The link ended mid-transfer: the reply DESTROYED, the body not complete (L1). RED: a copy that
// ends it clean (the release's rule). Heavy: a real agent and its bundle.
// Run: node scripts/test-dial-download-real.mjs
import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { anchored, endDaemonsAndWait, scratchDir } from './scratch.mjs';   // FIRST after node's own (§113)
import { agentdBundle } from './agentd-bundle.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { ok, report } = checker();
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('dialdl');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_NODE_MODULES = path.join(REPO, 'node_modules');
process.env.HOME = path.join(tmp, 'home');
const dataDir = path.join(tmp, 'data');
for (const d of [dataDir, process.env.HOME]) fs.mkdirSync(d, { recursive: true });
const WINDOW = 262144;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

const MUT = mutantCopies('dial-download-real', REPO);
const RFS = 'src/remote-fs.js', rfsText = fs.readFileSync(path.join(REPO, RFS), 'utf8');
const REAL_RFS = require(path.join(REPO, RFS)).RemoteFs;
const RED_L1 = MUT.load(RFS, anchored(rfsText, 'if (!clean && wrote) {', 'if (false) {', 'L1-clean-end'), 'L1-clean-end').RemoteFs;
const RED_L2 = MUT.load(RFS, anchored(rfsText, '{ paced: { take, ...(this._dialBounds || DIAL_BOUNDS) }, by: this._actBy,', '{ onData: (b) => { take(b); }, by: this._actBy,', 'L2-unpaced'), 'L2-unpaced').RemoteFs;

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });
const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => { } });
dm.installLocal();
await dm.connect();

const big = path.join(tmp, 'big.bin'), content = crypto.randomBytes(8 * 1048576);
fs.writeFileSync(big, content);

// one transfer through the door: a real server, RemoteFs over the real agent, a real client that may pause; `during` runs mid-way
async function transfer(RemoteFs, { pauseMs = 0, during = null, waitMs = 60000 } = {}) {
  const hosts = { get: (id) => ({ id, name: 'm1', transport: 'dial' }), deviceBounded: async () => dm, dataPlaneOn: () => false };
  const rfs = new RemoteFs(hosts);
  rfs._dialBounds = { silenceMs: 5000, takerMs: 20000 };
  const seen = { maxOut: 0, reply: null };
  const server = http.createServer((req, res) => {
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };
    res.on('error', () => { });
    seen.reply = res;
    const w = res.write.bind(res);
    res.write = (...a) => { const r = w(...a); seen.maxOut = Math.max(seen.maxOut, res.writableLength); return r; };
    rfs.downloadTo('m1', big, res, { attachment: true });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const got = await new Promise((resolve) => {
    let settled = false; const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    const timer = setTimeout(() => done({ body: Buffer.alloc(0), complete: null, timedOut: true }), waitMs);
    const req = http.get({ host: '127.0.0.1', port: server.address().port, path: '/' }, (res) => {
      const chunks = [];
      if (pauseMs) { res.pause(); setTimeout(() => res.resume(), pauseMs); }
      if (during) setTimeout(() => { try { during(); } catch { } }, Math.min(500, pauseMs || 500));
      res.on('data', (b) => chunks.push(b));
      res.on('error', () => { });
      res.on('close', () => { clearTimeout(timer); done({ status: res.statusCode, body: Buffer.concat(chunks), complete: res.complete }); });
    });
    req.on('error', () => { clearTimeout(timer); done({ body: Buffer.alloc(0), complete: false }); });
  });
  server.close(); server.closeAllConnections?.();
  return { ...got, seen, whole: got.body.length === content.length && sha(got.body) === sha(content) };
}

try {
  const caps = (dm.status && dm.status().info && dm.status().info.capabilities) || [];
  ok(Array.isArray(caps) && caps.length > 0, `the real agent answered its hello (${caps.length} capabilities)`);

  console.log('(1) L2 — 8 MiB through the real door to a slow taker: whole, and the hub holds at most one window');
  const now = await transfer(REAL_RFS, { pauseMs: 1500 });
  const bound = WINDOW + (now.seen.reply?.writableHighWaterMark || 65536) + 1024;   // + the chunk frames
  ok(now.whole && now.complete === true, `8 MiB to a reader that took nothing for 1.5 s: whole, in order, ended clean (${now.body.length} bytes)`, { complete: now.complete, got: now.body.length });
  ok(now.seen.maxOut <= bound, `the bytes the hub held (handed to the reply, not yet taken) never passed the window + the reply's mark: ${now.seen.maxOut} ≤ ${bound}`);
  const red = await transfer(RED_L2, { pauseMs: 1500 });
  ok(red.seen.maxOut > 4 * bound, `RED: credited on arrival (the release's road), the hub held ${red.seen.maxOut} bytes — over four times the bound`);

  console.log('(2) L1 — the link ended mid-transfer: the reply destroyed, never a whole file');
  const cut = await transfer(REAL_RFS, { pauseMs: 1500, during: () => dm._conn?.mux?.destroy() });
  ok(cut.complete === false && cut.body.length < content.length, `the link ended after the first bytes: the reply DESTROYED (${cut.body.length} of ${content.length} bytes, not complete)`, { complete: cut.complete, got: cut.body.length });
  await dm.connect();   // the next leg's own link
  const cutRed = await transfer(RED_L1, { pauseMs: 1500, during: () => dm._conn?.mux?.destroy() });
  ok(cutRed.complete === true && cutRed.body.length < content.length, `RED: the release's rule ends the cut transfer CLEAN — ${cutRed.body.length} of ${content.length} bytes saved as whole`, { complete: cutRed.complete, got: cutRed.body.length });
} catch (e) {
  ok(false, `the suite threw: ${(e && e.stack) || e}`);
} finally {
  dm.stop();
  endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
  await sleep(200);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { }
}
report();
