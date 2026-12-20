#!/usr/bin/env node
// device-folder-mount CHAIN acceptance (2.150.0): the daemon serves a folder
// over WEBDAV on 127.0.0.1 (serve-folder), the server reaches it through the
// mux via tcp-forward, and a DAV client does PROPFIND listings + ranged file
// GETs — the exact path an rclone `webdav` mount takes. Proves the
// device-side serve + the tunnel together (the rclone mount is the last mile).
// Run: node scripts/test-agentd-devicemount.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, scratchDir } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('dm');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// fixture folder with a subdir + a file with known ranged content
const share = path.join(tmp, 'share'); fs.mkdirSync(path.join(share, 'sub'), { recursive: true });
const CONTENT = 'device-folder-mount 内容🎯 ' + 'X'.repeat(2000);
fs.writeFileSync(path.join(share, 'hello.txt'), CONTENT);
fs.writeFileSync(path.join(share, '多字节.md'), '# device mount ✓\n');
fs.writeFileSync(path.join(share, 'sub', 'nested.txt'), 'nested-ok');

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
dm.installLocal();
dm._ensureLocalToken();
const daemon = spawn(process.execPath, [path.join(process.env.VIBESPACE_AGENTD_ROOT, 'current', 'agentd.js')], { detached: true, stdio: 'ignore', env: { ...process.env } });
daemon.unref();
await sleep(700);
await dm.connect();

// helper: HTTP request through a tcp-forward bridge to the device's folder server
async function httpThroughTunnel(devicePort, reqPath, headers = {}, method = 'GET') {
  // local bridge: a net.Server that pipes each connection to a fresh tcpForward
  const bridge = net.createServer(async (sock) => {
    sock.on('error', () => { });
    let fwd;
    try { fwd = await dm.tcpForward(devicePort); }
    catch { try { sock.destroy(); } catch { } return; } // port gone (post-unserve)
    fwd.onData = (b) => { try { sock.write(b); } catch { } };
    fwd.onClose = () => { try { sock.end(); } catch { } };
    sock.on('data', (d) => fwd.write(d));
    sock.on('close', () => fwd.close());
  });
  await new Promise((r) => bridge.listen(0, '127.0.0.1', r));
  const lp = bridge.address().port;
  const out = await new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port: lp, path: reqPath, method, headers }, (res) => {
      const chunks = []; res.on('data', (d) => chunks.push(d)); res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject); req.end();
  });
  bridge.close();
  return out;
}

console.log('— serve-folder binds a device-side HTTP server —');
const sf = await dm.serveFolder(share, { by: 'system:test' });
check('serve-folder returned a port', sf.port > 0, JSON.stringify(sf));

console.log('— PROPFIND listings through the tunnel (rclone webdav backend shape) —');
{
  const r = await httpThroughTunnel(sf.port, '/', { Depth: '1' }, 'PROPFIND');
  const xml = r.body.toString('utf8');
  check('root PROPFIND served (207 + entries)', r.status === 207
    && gateOf(/<D:displayname>hello.txt<\/D:displayname>/.test(xml))
    && gateOf(/<D:href>\/sub\/<\/D:href>/.test(xml)) && verdictOf(/<D:collection\/>/.test(xml)), JSON.stringify(xml.slice(0, 240)));
  const rs = await httpThroughTunnel(sf.port, '/sub/', { Depth: '1' }, 'PROPFIND');
  check('subdirectory PROPFIND served', rs.status === 207 && verdictOf(/<D:displayname>nested.txt<\/D:displayname>/.test(rs.body.toString())), JSON.stringify(rs.body.toString().slice(0, 160)));
  const opt = await httpThroughTunnel(sf.port, '/', {}, 'OPTIONS');
  check('OPTIONS advertises DAV', opt.status === 200 && verdictOf(String(opt.headers.dav || '').includes('1')), JSON.stringify(opt.headers.dav));
  const dirGet = await httpThroughTunnel(sf.port, '/sub/');
  check('GET on a directory refused (list via PROPFIND)', dirGet.status === 403, String(dirGet.status));
}

console.log('— full file GET byte-exact (incl multibyte) —');
{
  const r = await httpThroughTunnel(sf.port, '/hello.txt');
  check('full GET byte-exact', r.status === 200 && r.body.toString('utf8') === CONTENT, `len ${r.body.length} vs ${Buffer.byteLength(CONTENT)}`);
  check('Accept-Ranges advertised (rclone needs it)', r.headers['accept-ranges'] === 'bytes', JSON.stringify(r.headers['accept-ranges']));
}

console.log('— ranged GET (the VFS read pattern) —');
{
  const r = await httpThroughTunnel(sf.port, '/hello.txt', { Range: 'bytes=10-19' });
  const expect = Buffer.from(CONTENT).subarray(10, 20);
  check('206 partial content, exact 10 bytes', r.status === 206 && verdictOf(r.body.equals(expect)), `got ${r.body.length}b status ${r.status}`);
  const cr = r.headers['content-range'];
  check('Content-Range header correct', cr === `bytes 10-19/${Buffer.byteLength(CONTENT)}`, JSON.stringify(cr));
}

console.log('— traversal blocked —');
{
  const r = await httpThroughTunnel(sf.port, '/../../etc/passwd');
  check('path traversal refused (403/404, no leak)', (r.status === 403 || r.status === 404) && !/root:/.test(r.body.toString()), String(r.status));
}

console.log('— unserve-folder frees the device port —');
{
  await dm.unserveFolder(sf.port);
  await sleep(300);
  let gone = false;
  try { const r = await httpThroughTunnel(sf.port, '/'); gone = !r.body.length || r.status >= 500; } catch { gone = true; }
  check('folder server torn down (port no longer serves)', verdictOf(gone), 'still served after unserve');
}

endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
dm.stop();
fs.rmSync(tmp, { recursive: true, force: true });
if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log('\nall device-folder-mount chain tests passed');
process.exit(0);
