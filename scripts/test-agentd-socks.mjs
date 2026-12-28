#!/usr/bin/env node
// On-demand EGRESS through a device (task #164): the daemon serves a SOCKS5
// proxy on its loopback, the server reaches it via tcpForward, and a real
// SOCKS5 client (curl-equivalent handshake) tunnels a TCP connection to an
// arbitrary "internet" host THROUGH the device. Proves the exit path end to
// end against a REAL daemon. Run: node scripts/test-agentd-socks.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { endDaemonsAndWait, deadPort as pickDead, scratchDir } from './scratch.mjs';
import { agentdBundle } from './agentd-bundle.mjs';   // B-ba47's class: the daemon bundled at a stamp, nothing written under src/
import { verdictOf, gateOf } from './lib/check.mjs';
const dir = path.dirname(fileURLToPath(import.meta.url));
const repo = path.join(dir, '..');
// B-a2fc slice A1 (主开发 r14380 / r14385, record 4084's form): the root is minted by scratchDir under /tmp and STAMPED with this
// run's record; the end is armed BEFORE the first start — on exit and on SIGTERM, SIGINT and SIGHUP — and ends every agent under
// that root by its own birth record (endDaemonsAndWait), then the root; the suite's own end at its last lines still ends its agents first
const tmp = scratchDir('socks');
process.on('exit', () => { try { endDaemonsAndWait(tmp); } catch { } try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { } });
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(1));
process.env.VIBESPACE_AGENTD_ROOT = path.join(tmp, 'agentd');
process.env.VIBESPACE_NODE_MODULES = path.join(repo, 'node_modules');
const dataDir = path.join(tmp, 'data'); fs.mkdirSync(dataDir, { recursive: true });

let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n    ' + e : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const version = require('../package.json').version;
const bundle = path.join(tmp, 'agentd.js');
await agentdBundle({ version, outfile: bundle });   // build:agentd's own bundle, the stamp answered in the build (scripts/agentd-bundle.mjs): nothing written under src/

const { DeviceManager } = require('../src/agentd/client.js');
const dm = new DeviceManager({ dataDir, bundlePath: bundle, version, log: () => {} });
dm.installLocal();
await dm.connect();

// an "internet" origin the device will reach through its own network (here:
// loopback, but the daemon connects to it as an arbitrary CONNECT target)
let origin, ORIGIN_PORT;
try {
  origin = http.createServer((q, s) => { s.writeHead(200, { 'X-Seen-Host': q.headers.host || '' }); s.end('EGRESS_OK:' + q.url); });
  ORIGIN_PORT = await new Promise((r) => origin.listen(0, '127.0.0.1', function () { r(this.address().port); }));

  // 1) device serves a SOCKS5 proxy on ITS loopback
  const { port: devSocksPort } = await dm.serveSocks({ by: 'system:test' });
  check('daemon serve-socks returns a device port', devSocksPort > 0, String(devSocksPort));

  // 2) bring it to the "server" loopback the port-forward way: a local server
  //    piping each conn into dm.tcpForward(devSocksPort)
  const sockets = new Set();
  const relay = net.createServer({ allowHalfOpen: true }, async (sock) => {
    sockets.add(sock); sock.on('close', () => sockets.delete(sock)); sock.on('error', () => { try { sock.destroy(); } catch {} });
    let h; try { h = await dm.tcpForward(devSocksPort); } catch { try { sock.destroy(); } catch {} return; }
    if (sock.destroyed) { try { h.close(); } catch {} return; }
    h.onData = (b) => { try { sock.write(b); } catch {} };
    h.onClose = () => { try { sock.end(); } catch {} };
    sock.on('data', (b) => { try { h.write(b); } catch {} });
    sock.on('close', () => { try { h.close(); } catch {} });
  });
  const localSocks = await new Promise((r) => relay.listen(0, '127.0.0.1', function () { r(this.address().port); }));
  check('SOCKS reachable on the server loopback via tcpForward', localSocks > 0);

  // 3) a minimal SOCKS5 client: CONNECT to 127.0.0.1:ORIGIN_PORT THROUGH the
  //    tunnel, then speak HTTP — the request egresses via the DEVICE.
  const socksHttpGet = (targetHost, targetPort, pathUrl, useDomain) => new Promise((resolve, reject) => {
    const c = net.connect(localSocks, '127.0.0.1');
    let stage = 0, acc = Buffer.alloc(0);
    const to = setTimeout(() => { try { c.destroy(); } catch {} reject(new Error('timeout')); }, 8000);
    c.on('connect', () => c.write(Buffer.from([0x05, 0x01, 0x00]))); // greeting: 1 method, no-auth
    c.on('data', (d) => {
      acc = Buffer.concat([acc, d]);
      if (stage === 0) {
        if (acc.length < 2) return;
        if (!(acc[0] === 0x05 && acc[1] === 0x00)) { clearTimeout(to); return reject(new Error('no-auth rejected: ' + acc.toString('hex'))); }
        acc = acc.subarray(2); stage = 1;
        // CONNECT request
        let req;
        if (useDomain) {
          const hb = Buffer.from(targetHost, 'utf8');
          req = Buffer.concat([Buffer.from([0x05, 0x01, 0x00, 0x03, hb.length]), hb, Buffer.from([targetPort >> 8, targetPort & 0xff])]);
        } else {
          const ip = targetHost.split('.').map(Number);
          req = Buffer.from([0x05, 0x01, 0x00, 0x01, ...ip, targetPort >> 8, targetPort & 0xff]);
        }
        c.write(req);
      }
      if (stage === 1) {
        if (acc.length < 10) return; // reply header (ipv4 bind = 10 bytes)
        if (acc[1] !== 0x00) { clearTimeout(to); return reject(new Error('SOCKS reply code ' + acc[1])); }
        acc = acc.subarray(10); stage = 2;
        c.write(`GET ${pathUrl} HTTP/1.0\r\nHost: ${targetHost}:${targetPort}\r\n\r\n`);
      }
      if (stage === 2) { /* accumulate HTTP response in acc after header strip */ }
    });
    c.on('close', () => { clearTimeout(to); resolve(acc.toString('utf8')); });
    c.on('error', (e) => { clearTimeout(to); reject(e); });
  });

  const respIp = await socksHttpGet('127.0.0.1', ORIGIN_PORT, '/hi', false);
  check('IPv4 CONNECT egresses to the origin through the device', verdictOf(respIp.includes('EGRESS_OK:/hi')), JSON.stringify(respIp.slice(0, 80)));

  const respDom = await socksHttpGet('localhost', ORIGIN_PORT, '/dom', true);
  check('domain CONNECT (socks5h — DNS resolves on the device) works', verdictOf(respDom.includes('EGRESS_OK:/dom')), JSON.stringify(respDom.slice(0, 80)));

  // 4) a CONNECT to a dead port must get a SOCKS failure reply, not a hang
  const deadPort = await pickDead();   // 主开发 r14041: the helper's pick (scratch.mjs: the band, claimed for this process's life)
  let refused = '';
  try { await socksHttpGet('127.0.0.1', deadPort, '/x', false); } catch (e) { refused = e.message; }
  check('CONNECT to a dead port returns a SOCKS failure (no hang)', verdictOf(/reply code/.test(refused)), refused);

  // 4b) an ask that comes in pieces is waited for, wherever it is cut, and the agent goes on (主开发 r18565)
  const piecesOf = (host, byName) => { const n = Buffer.from(host); return Buffer.concat([Buffer.from([5, 1, 0, byName ? 3 : 1]), byName ? Buffer.concat([Buffer.from([n.length]), n]) : Buffer.from(host.split('.').map(Number)), Buffer.from([ORIGIN_PORT >> 8, ORIGIN_PORT & 255])]); };
  /** one ask over `link` ({ write, close, onData, onClose }), its first `cut` bytes first → the code it is answered with, or why none */
  const askedIn = (link, ask, cut) => new Promise((yes) => {
    let acc = Buffer.alloc(0), step = 0; const end = (c) => { clearTimeout(t); try { link.close(); } catch { } yes(c); }, t = setTimeout(() => end('no answer'), 4000);
    link.onClose = () => end('closed'); link.onData = (b) => { acc = Buffer.concat([acc, b]); if (step === 0 && acc.length >= 2) { acc = acc.subarray(2); step = 1; link.write(ask.subarray(0, cut)); setTimeout(() => { try { link.write(ask.subarray(cut)); } catch { } }, 40); } if (step === 1 && acc.length >= 2) end(acc[1]); };
    link.write(Buffer.from([5, 1, 0]));
  });
  const got = {}; for (const [host, byName] of [['127.0.0.1', false], ['localhost', true]]) { const ask = piecesOf(host, byName); got[host] = []; for (let cut = 1; cut < ask.length; cut++) got[host].push(await dm.tcpForward(devSocksPort).then((h) => askedIn(h, ask, cut), (e) => `no link: ${e.message}`)); }
  check('an ask that comes in two pieces is waited for, by address and by name, wherever it is cut', got['127.0.0.1'].length === 9 && got.localhost.length === 15 && [...got['127.0.0.1'], ...got.localhost].every((c) => c === 0), JSON.stringify(got));
  const still = await socksHttpGet('127.0.0.1', ORIGIN_PORT, '/still', false).catch((e) => e.message); check('…and the same door of the same agent answers behind them', still.includes('EGRESS_OK:/still'), JSON.stringify(still.slice(0, 80)));

  // 4c) row B-1c15: THE NARROW DOOR of the same agent (src/agentd/socks-door.js; its rules: scripts/test-exit-door.mjs). It says how far it goes, and by neither word this machine itself is reached; the open one above is as it was
  const codeOf = async (port, host, byName) => { const h = await dm.tcpForward(port); let acc = Buffer.alloc(0), step = 0; return new Promise((yes) => { const end = (c) => { clearTimeout(t); try { h.close(); } catch {} yes(c); }, t = setTimeout(() => end('no answer'), 8000); h.onClose = () => end('closed'); h.onData = (b) => { acc = Buffer.concat([acc, b]); if (step === 0 && acc.length >= 2) { acc = acc.subarray(2); step = 1; const n = Buffer.from(host); h.write(Buffer.concat([Buffer.from([5, 1, 0, byName ? 3 : 1]), byName ? Buffer.concat([Buffer.from([n.length]), n]) : Buffer.from(host.split('.').map(Number)), Buffer.from([ORIGIN_PORT >> 8, ORIGIN_PORT & 255])])); } if (step === 1 && acc.length >= 2) end(acc[1]); }; h.write(Buffer.from([5, 1, 0])); }); };
  for (const reach of ['public', 'network']) { const n = await dm.serveSocks({ by: 'system:test', reach }), c = [await codeOf(n.port, '127.0.0.1', false), await codeOf(n.port, 'localhost', true)], u = await dm.unserveSocks(n.port); check(`B-1c15: opened to «${reach}» the agent says so, and its own machine is refused by address and by name`, n.reach === reach && c.join() === '2,2' && u.closed === true, JSON.stringify({ reach: n.reach, c, u })); }
  const wide = [await codeOf(devSocksPort, '127.0.0.1', false), await codeOf(devSocksPort, 'localhost', true)]; check('B-1c15: the door opened with no word goes there still', wide.join() === '0,0', JSON.stringify(wide));
  const odd = []; for (const reach of ['everything', '', false]) odd.push(await dm.serveSocks({ by: 'system:test', reach }).then(() => 'served', (e) => `${e.code} ${/is no reach this machine knows/.test(e.message)}`)); check('B-1c15: a word the agent does not know is refused by name and by its code, an empty one too', odd.every((x) => x === 'bad-reach true'), JSON.stringify(odd));
  const bare = await dm.serveSocks({ by: 'system:test' }); await dm.unserveSocks(bare.port); check('B-1c15: with no word the answer says none', bare.port > 0 && !('reach' in bare), JSON.stringify(bare));
  const loc = await dm.localeFacts(); check('B-1c15: the agent says its machine\'s time zone, one the runtime knows', typeof loc.timezone === 'string' && (() => { try { new Intl.DateTimeFormat('en-US', { timeZone: loc.timezone }); return true; } catch { return false; } })() && (loc.language === null || typeof loc.language === 'string'), JSON.stringify(loc));

  // 5) unserve-socks stops the device server
  const un = await dm.unserveSocks(devSocksPort);
  check('unserve-socks closes the device SOCKS server', gateOf(un) && un.closed === true, JSON.stringify(un));

  // 6) tcp-connect HONORS an explicit target host (2.186.3 LAN-forward / jump
  //    host): the daemon must connect to targetHost:port on ITS network, not a
  //    hardcoded 127.0.0.1. Bind an echo on 127.0.0.2 ONLY — a forward with
  //    host='127.0.0.2' reaches it; the default (loopback) does NOT.
  const lanEcho = net.createServer((c) => c.on('data', (d) => c.write(Buffer.concat([Buffer.from('LANDEV:'), d]))));
  const LAN_PORT = await new Promise((res, rej) => { lanEcho.once('error', rej); lanEcho.listen(0, '127.0.0.2', () => res(lanEcho.address().port)); }).catch(() => null);
  if (LAN_PORT == null) { console.log('  · SKIP the target-host check: cannot bind 127.0.0.2'); }
  else {
    const roundtrip = async (host) => {
      let h; try { h = await dm.tcpForward(LAN_PORT, host, { by: 'system:test' }); } catch { return ''; } // refused (loopback, 127.0.0.2-only echo) = did not reach
      return await new Promise((resolve) => {
        let got = ''; h.onData = (b) => { got += b.toString(); if (got.includes('LANDEV:hi')) resolve(got); };
        h.onClose = () => resolve(got);
        try { h.write('hi'); } catch {}
        setTimeout(() => { try { h.close(); } catch {} resolve(got); }, 1500);
      });
    };
    check('tcp-connect with host=127.0.0.2 reaches the LAN target', verdictOf((await roundtrip('127.0.0.2')).includes('LANDEV:hi')));
    check('tcp-connect with NO host stays on loopback (does NOT reach 127.0.0.2-only)', !(await roundtrip(undefined)).includes('LANDEV:hi'));
  }
  try { lanEcho.close(); } catch {}

  for (const s of sockets) { try { s.destroy(); } catch {} }
  relay.close();
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  try { origin?.close(); } catch {}
  dm.stop();
  endDaemonsAndWait(process.env.VIBESPACE_AGENTD_ROOT);
  await sleep(200);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(failed ? `\n${failed} FAILED` : '\nagentd SOCKS egress test passed');
process.exit(failed ? 1 : 0);
