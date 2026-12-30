#!/usr/bin/env node
// Unit test for PortForwardManager (B-0b60 tunnel path): detect() parsing +
// end-to-end piping through a MOCK device (tcpForward → a real loopback echo
// server standing in for the device's service). No daemon/ssh needed.
import net from 'node:net';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { PortForwardManager } = require('../src/port-forward.js');
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e ? '\n      ' + e : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pf-'));

// ── a "device service": an echo server on some loopback port ──
const SERVICE_PORT = await new Promise((res) => {
  const s = net.createServer((c) => c.on('data', (d) => c.write(Buffer.concat([Buffer.from('echo:'), d]))));
  s.listen(0, '127.0.0.1', () => res(s.address().port));
});

// ── a mock DeviceManager: tcpForward(port) connects to the loopback service;
//    runCmd returns canned ss/lsof output for detect() ──
let ssMode = 'ss';
const mockDm = {
  async runCmd(cmd, args) {
    const out = ssMode === 'ss'
      ? 'LISTEN 0 511 127.0.0.1:5173 0.0.0.0:* users:(("node",pid=42,fd=20))\n'
        + 'LISTEN 0 128 0.0.0.0:22 0.0.0.0:* users:(("sshd",pid=1,fd=3))\n'
        + 'LISTEN 0 4096 [::1]:8080 [::]:* users:(("python3",pid=99,fd=5))\n'
      : 'COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME\n'
        + 'node   42 me  20u IPv4 123 0t0 TCP 127.0.0.1:5173 (LISTEN)\n'
        + 'Python 99 me  5u  IPv6 456 0t0 TCP [::1]:8080 (LISTEN)\n';
    return { code: 0, stdout: out, stderr: '' };
  },
  async tcpForward(port, host) {
    (mockDm._calls = mockDm._calls || []).push({ port, host: host || null }); // all calls (background probes clobber a single-slot capture)
    const sock = net.connect(port, '127.0.0.1');
    const handle = { onData: null, onClose: null, write: (b) => sock.write(b), close: () => sock.destroy() };
    sock.on('data', (b) => handle.onData?.(b));
    sock.on('close', () => handle.onClose?.());
    sock.on('error', () => handle.onClose?.());
    return handle;
  },
};
let deviceThrows = false;
const hosts = {
  async device() { if (deviceThrows) throw new Error('device "x" is offline'); return mockDm; },
  // mirror the real HostManager interface (2.247.0): consumers call the
  // bounded variant for read-only/interactive paths
  deviceBounded(id, ms) { return this.device(id); },
  list: () => [{ id: 'h1', name: 'mock-mac', transport: 'dial' }],
};

const events = [];
const pf = new PortForwardManager({ hosts, dataDir, broadcast: (m) => events.push(m), log: () => {} });

try {
  // ── machine #0 (this instance): detect + record-only forward ──
  {
    const lp = await pf.detect('__local__');
    check('detectLocal sees the real test listener', verdictOf(lp.some((p) => p.port === SERVICE_PORT)), JSON.stringify(lp.slice(0, 6)));
    const lf = await pf.forward('__local__', SERVICE_PORT, { label: 'local test' });
    check('local forward is active with a direct URL (no tunnel)', gateOf(lf.active) && lf.localPort === SERVICE_PORT && lf.url === `http://127.0.0.1:${SERVICE_PORT}/`, JSON.stringify(lf));
    await pf.unforward(lf.id);
    check('local forward removed', !pf.list().some((r) => r.hostId === '__local__'), '');
  }

  // ── vscode-style NEW-port watch: baseline silent, diff notifies ──
  const runCmd0 = mockDm.runCmd; // restore after the watch scenario (detect tests below flip ssMode)
  ssMode = 'ss';
  events.length = 0;
  await pf._watchSweep();
  check('watch baseline sweep is silent', !events.some((e) => e.type === 'machine-ports-new'), JSON.stringify(events));
  ssMode = 'ss2'; // adds a port
  mockDm.runCmd = async () => ({ code: 0, stdout:
    'LISTEN 0 511 127.0.0.1:5173 0.0.0.0:* users:(("node",pid=42,fd=20))\n'
    + 'LISTEN 0 128 0.0.0.0:22 0.0.0.0:* users:(("sshd",pid=1,fd=3))\n'
    + 'LISTEN 0 4096 [::1]:8080 [::]:* users:(("python3",pid=99,fd=5))\n'
    + 'LISTEN 0 511 127.0.0.1:3000 0.0.0.0:* users:(("node",pid=77,fd=21))\n'
    + 'LISTEN 0 511 127.0.0.1:49999 0.0.0.0:* users:(("chrome",pid=88,fd=9))\n', stderr: '' });
  await pf._watchSweep();
  const evNew = events.find((e) => e.type === 'machine-ports-new');
  check('watch notifies the NEW port with host name + proc', !!evNew && evNew.hostName === 'mock-mac' && verdictOf(evNew.ports.some((p) => p.port === 3000 && p.proc === 'node')), JSON.stringify(evNew));
  check('watch ignores ephemeral ports (>32767)', !evNew.ports.some((p) => p.port === 49999), JSON.stringify(evNew));
  check('watch does not re-announce baseline ports', !evNew.ports.some((p) => p.port === 5173 || p.port === 22 || p.port === 8080), JSON.stringify(evNew));
  events.length = 0;
  await pf._watchSweep();
  check('unchanged sweep stays silent', !events.some((e) => e.type === 'machine-ports-new'), JSON.stringify(events));
  // CHURN regression (owner report: the reverse-tunnel port re-toasted as
  // "new" on every reappearance): a port that DISAPPEARS and comes back is
  // NOT news — the seen-set accumulates, it never resets to the snapshot
  const churnAdd = mockDm.runCmd;
  mockDm.runCmd = async () => ({ code: 0, stdout:
    'LISTEN 0 511 127.0.0.1:5173 0.0.0.0:* users:(("node",pid=42,fd=20))\n'
    + 'LISTEN 0 128 0.0.0.0:22 0.0.0.0:* users:(("sshd",pid=1,fd=3))\n', stderr: '' });
  await pf._watchSweep(); // 3000/8080 vanish
  mockDm.runCmd = churnAdd;
  events.length = 0;
  await pf._watchSweep(); // …and reappear
  check('reappearing port does NOT re-announce (seen-set accumulates)', !events.some((e) => e.type === 'machine-ports-new'), JSON.stringify(events));
  mockDm.runCmd = runCmd0; // the detect tests below drive ssMode themselves
  ssMode = 'ss';

  // ── detect() parses both ss and lsof ──
  ssMode = 'ss';
  let ports = await pf.detect('h1');
  check('detect (ss) finds all listening ports', gateOf(ports.some((p) => p.port === 5173 && p.proc === 'node')) && gateOf(ports.some((p) => p.port === 22)) && verdictOf(ports.some((p) => p.port === 8080)), JSON.stringify(ports));
  ssMode = 'lsof';
  ports = await pf.detect('h1');
  check('detect (lsof) parses BSD/macOS output', gateOf(ports.some((p) => p.port === 5173 && p.proc === 'node')) && verdictOf(ports.some((p) => p.port === 8080)), JSON.stringify(ports));

  // ── forward() binds a local port that reaches the device service ──
  const f = await pf.forward('h1', SERVICE_PORT, { label: 'dev server' });
  check('forward returns an active record with a local URL', gateOf(f.active) && f.localPort > 0 && verdictOf(f.url.includes(String(f.localPort))), JSON.stringify(f));
  check('forward broadcasts port-forwards-updated', verdictOf(events.some((e) => e.type === 'port-forwards-updated')), JSON.stringify(events.slice(-1)));

  // pipe a request through the forwarded port → device echo service
  const reply = await new Promise((res, rej) => {
    const c = net.connect(f.localPort, '127.0.0.1', () => c.write('ping'));
    let buf = '';
    c.on('data', (d) => { buf += d; if (buf.includes('echo:ping')) { c.end(); res(buf); } });
    c.on('error', rej); setTimeout(() => rej(new Error('timeout, got: ' + buf)), 3000);
  }).catch((e) => e.message);
  check('bytes round-trip through the forward to the device service', reply === 'echo:ping', String(reply));

  // ── idempotent: same host+port returns the same record ──
  const f2 = await pf.forward('h1', SERVICE_PORT);
  check('forward is idempotent by host+remotePort', f2.id === f.id && f2.localPort === f.localPort);

  // ── persistence: a fresh manager restores the forward ──
  const pf2 = new PortForwardManager({ hosts, dataDir, broadcast: () => {}, log: () => {} });
  check('persisted forward reloads from disk (inactive until restore)', verdictOf(pf2.list().some((r) => r.id === f.id && !r.active)));
  await pf2.restore();
  check('restore() re-establishes the forward on a fresh port', pf2.list().find((r) => r.id === f.id)?.active === true);
  // both managers now bind — tear the second down so ports free
  await pf2.unforward(f.id);

  // ── offline device: forward fails loud, record kept for retry ──
  deviceThrows = true;
  let offErr = null;
  try { await pf.forward('h2', 9999); } catch (e) { offErr = e.message; }
  check('forward to an offline device fails loud', verdictOf(/offline/i.test(offErr || '')), offErr);
  check('the offline forward is still recorded (retries on relink)', verdictOf(pf._state.forwards.some((r) => r.hostId === 'h2')));
  deviceThrows = false;
  await pf.onMachineLinked('h2'); // still offline service (port 9999) → error recorded, no throw
  check('onMachineLinked retries without throwing', true);

  // ── unpair drops a machine's forwards ──
  pf.onMachineUnpaired('h1');
  check('onMachineUnpaired removes the machine forwards', !pf._state.forwards.some((r) => r.hostId === 'h1') && !pf.list().some((r) => r.hostId === 'h1'));

  // ── unforward removes + frees ──
  await pf.unforward('pf-h2-9999');
  check('unforward removes the record', !pf._state.forwards.some((r) => r.id === 'pf-h2-9999'));

  // ── manual LAN-target forward (jump host into the device's network) ──
  {
    const lf = await pf.forward('h1', 8080, { targetHost: '10.0.0.5' });
    check('LAN forward records targetHost', lf.targetHost === '10.0.0.5' && verdictOf(lf.active), JSON.stringify(lf));
    check('LAN forward id encodes host:port', verdictOf(/10\.0\.0\.5.*8080/.test(lf.id)), lf.id);
    // tcpForward is per-connection — open one to trigger it, then assert one
    // call reached the device with the LAN target (background probes also call
    // tcpForward, so check the full list, not a single-slot capture)
    mockDm._calls = [];
    await new Promise((res) => { const c = net.connect(lf.localPort, '127.0.0.1', () => { setTimeout(() => { c.destroy(); res(); }, 200); }); c.on('error', res); });
    check('_start pipes to the LAN target host:port on the device', verdictOf(mockDm._calls.some((c) => c.port === 8080 && c.host === '10.0.0.5')), JSON.stringify(mockDm._calls));
    // a plain port forward and a LAN forward for the SAME remotePort coexist
    const plain = await pf.forward('h1', 8080);
    check('bare-port and LAN forward to the same port are DISTINCT records', plain.id !== lf.id && !plain.targetHost, JSON.stringify(plain));
    let bad = ''; try { await pf.forward('h1', 22, { targetHost: 'bad host!' }); } catch (e) { bad = e.message; }
    check('invalid target host rejected', verdictOf(/invalid target host/.test(bad)), bad);
    await pf.unforward(lf.id); await pf.unforward(plain.id);
  }

  // ── LOCAL (This machine) forward to a LAN target must PROXY, not loopback-
  // short-circuit (real report: 本机→Tailscale-IP gave a blank browser). Here
  // the "LAN target" is another loopback echo the instance can reach. ──
  {
    const LAN_PORT = await new Promise((res) => { const s = net.createServer((c) => c.on('data', (d) => c.write(Buffer.concat([Buffer.from('LAN:'), d])))); s.listen(0, '0.0.0.0', () => res(s.address().port)); }); // all-ifaces so 127.0.0.2 reaches it
    const lf = await pf.forward('__local__', LAN_PORT, { targetHost: '127.0.0.2' }); // 127.0.0.2 = a non-loopback-127.0.0.1 target
    check('local LAN forward binds a REAL proxy port (not the remotePort short-circuit)', gateOf(lf.localPort) && lf.localPort !== LAN_PORT, JSON.stringify({ localPort: lf.localPort, remotePort: LAN_PORT }));
    // NOTE: 127.0.0.2 reaches the same loopback echo on Linux — proves the
    // proxy dials targetHost:port rather than assuming the service is local.
    const reply = await new Promise((resolve) => {
      const c = net.connect(lf.localPort, '127.0.0.1', () => c.write('hey'));
      let b = ''; c.on('data', (d) => { b += d; if (b.includes('LAN:hey')) { c.end(); resolve(b); } });
      c.on('error', () => resolve('')); setTimeout(() => { try { c.destroy(); } catch {} resolve(b); }, 3000);
    });
    check('local LAN forward proxies bytes to targetHost:port', verdictOf(reply.includes('LAN:hey')), JSON.stringify(reply));
    await pf.unforward(lf.id);
  }

  // ── protocol detection + user override (2.185.0) ──
  {
    const httpSrv = (await import('node:http')).createServer((q, s) => s.end('ok'));
    const HTTP_PORT = await new Promise((r) => httpSrv.listen(0, '127.0.0.1', function () { r(this.address().port); }));
    check('probeHostPort: local plaintext HTTP → http', (await pf.probeHostPort('__local__', HTTP_PORT)) === 'http');
    check('probeHostPort: local raw echo → tcp', (await pf.probeHostPort('__local__', SERVICE_PORT)) === 'tcp');
    // remote probing rides the device tunnel (mock tcpForward → the echo)
    check('probeHostPort: remote via device tunnel → tcp', (await pf.probeHostPort('h1', SERVICE_PORT)) === 'tcp');
    const lp = await pf.detect('__local__', { probe: true });
    const hit = lp.find((p) => p.port === HTTP_PORT);
    check('detect({probe}) tags listeners with proto', hit?.proto === 'http', JSON.stringify(hit));
    const f = await pf.forward('__local__', HTTP_PORT);
    await sleep(700); // _probeForward is fire-and-forget
    let rec = pf.list().find((r) => r.id === f.id);
    check('forward record carries the detected proto', rec?.protoDetected === 'http' && rec?.proto === 'http', JSON.stringify(rec));
    await pf.setProtoOverride(f.id, 'tcp');
    rec = pf.list().find((r) => r.id === f.id);
    check('override wins over detection (effective proto)', rec.proto === 'tcp' && rec.protoOverride === 'tcp' && rec.protoDetected === 'http', JSON.stringify(rec));
    try { require('../src/store-writer.js').storeWriter().flushSync([path.join(dataDir, 'port-forwards.json')]); } catch { }   // B-574d (r4827): a suite's direct call names no side — its save rides the writer; landed before the file is read
    const disk = JSON.parse(fs.readFileSync(path.join(dataDir, 'port-forwards.json'), 'utf-8'));
    check('override persists to disk', disk.forwards.find((r) => r.id === f.id)?.protoOverride === 'tcp');
    await pf.setProtoOverride(f.id, null);
    rec = pf.list().find((r) => r.id === f.id);
    check('Auto clears the override (back to detected)', rec.protoOverride === null && rec.proto === 'http', JSON.stringify(rec));
    let bad = ''; try { await pf.setProtoOverride(f.id, 'ftp'); } catch (e) { bad = e.message; }
    check('invalid proto rejected with guidance', verdictOf(/http, https, tcp/.test(bad)), bad);
    await pf.unforward(f.id);
    httpSrv.close();
  }

  // ── orphan detection (B-16d9): REAL listener in a DELETED cwd ──
  if (process.platform === 'linux') {
    const { spawn } = await import('node:child_process');
    const os = await import('node:os');
    const tmp = fs.mkdtempSync(os.tmpdir() + '/pf-orphan-');
    // child prints its port, keeps listening; its cwd is the temp dir
    const proc = spawn('node', ['-e', `require('http').createServer(() => {}).listen(0, '127.0.0.1', function () { console.log(this.address().port); });`], { cwd: tmp, stdio: ['ignore', 'pipe', 'ignore'] });
    const port = await new Promise((resolve, reject) => {
      const to = setTimeout(() => reject(new Error('listener never reported')), 8000);
      proc.stdout.on('data', (d) => { clearTimeout(to); resolve(Number(String(d).trim())); });
    });
    fs.rmSync(tmp, { recursive: true, force: true }); // the worktree "cleanup" that forgets the process
    await new Promise((r) => setTimeout(r, 300));
    const ports = await pf.detectLocal();
    const mine = ports.find((p) => p.port === port);
    check('deleted-cwd listener detected', !!mine, JSON.stringify(ports.slice(0, 5)));
    check('flagged orphan with its pid', !!(mine?.orphan && mine?.pid === proc.pid), JSON.stringify(mine));
    // guard: killOrphan refuses a HEALTHY process (our own test runner)
    let refused = '';
    const startOf = (pid) => require('../src/proc-identity.js').startToken(pid);   // B-55ac: an end names its process by number AND start
    try { pf.killOrphan(process.pid, startOf(process.pid)); } catch (e) { refused = e.message; }
    check('killOrphan refuses a healthy process', verdictOf(/refusing/.test(refused)), refused);
    // and kills the real orphan
    const kr = pf.killOrphan(proc.pid, mine?.pidStart);   // (the row's own start: scripts/test-page-named-ends.mjs holds the pair's law)
    const gone = await new Promise((r) => { proc.on('exit', () => r(true)); setTimeout(() => r(false), 5000); });
    check('killOrphan terminates the orphan', !!kr.ok && verdictOf(gone));
  } else {
    console.log('  · SKIP orphan e2e: /proc is linux-only');
  }
  // ── lane job-publish-stable: a published forward keeps its public NAME, and the protocol probe never races a
  //    service start (the 2026-10-04 incident: a boot-replayed service probed before it listened was republished TCP
  //    and lost its subdomain). A fake frp plugin decides like the real one (hint, else probe → unreachable = http).
  {
    const { probeProto } = require('../src/plugins.js');
    const { freePort } = await import('./scratch.mjs');   // 主开发 r14041: the helper's pick (scratch.mjs: the band, claimed for this process's life)
    const P = await freePort();
    let srv = null;
    const up = (kind) => new Promise((res) => {
      srv = kind === 'http' ? http.createServer((q, s) => s.end('ok')) : net.createServer((c) => c.on('data', (d) => c.write(Buffer.concat([Buffer.from('echo:'), d]))));
      srv.listen(P, '127.0.0.1', res);
    });
    const down = () => new Promise((res) => { if (!srv) return res(); srv.close(() => res()); srv.closeAllConnections?.(); srv = null; });
    let seq = 0;
    const calls = [];
    const fakePlugins = {
      async frpPublish(name, port, { preferPort = 0, preferSub = '', proto = '' } = {}) {
        const p = ['http', 'https', 'tcp'].includes(proto) ? proto : await probeProto(port).catch(() => 'http');
        calls.push({ name, port, preferSub, preferPort, proto: p });
        if (p === 'http') { const sub = /^[a-z0-9][a-z0-9-]{1,62}$/.test(preferSub) ? preferSub : 'vs' + (++seq).toString(16).padStart(10, 'a'); return { name, subdomain: sub, proto: p, url: `https://${sub}.relay.test/`, publicHost: sub + '.relay.test' }; }
        const remotePort = preferPort || 22000 + (++seq);
        return { name, remotePort, proto: p, url: p === 'tcp' ? `tcp://relay.test:${remotePort}` : `${p}://relay.test:${remotePort}/` };
      },
      async frpUnpublish() { return { ok: true }; },
    };
    const pdir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pfpub-'));
    const logs = [];
    const made = [];   // S-ports (r12145): each manager's 30-s sweep stopped before the folder goes — a sweep past it wrote into a removed folder (the process writer's ENOENT line)
    const mk = (PF = PortForwardManager) => { const m = new PF({ hosts, dataDir: pdir, plugins: fakePlugins, broadcast: () => {}, log: (l) => logs.push(l) }); made.push(m); return m; };
    const disk = () => { try { require('../src/store-writer.js').storeWriter().flushSync([path.join(pdir, 'port-forwards.json')]); } catch { } return JSON.parse(fs.readFileSync(path.join(pdir, 'port-forwards.json'), 'utf-8')); };   // B-574d (r4796): port-forwards.json is the store writer's — a save no person pressed (a reprobe) lands before the file is read
    const id = 'pf-__local__-' + P;

    // the probe: a port nobody listens on is UNDECIDED (throws), not 'tcp'
    let thrown = null; try { await probeProto(P, { timeoutMs: 800 }); } catch (e) { thrown = e; }
    check('probeProto: a refused port is undecided (throws EUNREACHABLE), never "tcp"', gateOf(thrown) && thrown.code === 'EUNREACHABLE', String(thrown));
    await up('tcp');
    check('probeProto: a raw-TCP listener still reads "tcp"', (await probeProto(P, { timeoutMs: 800 })) === 'tcp');
    await down();

    // 1. a web service published http gets subdomain S
    await up('http');
    const pa = mk();
    await pa.forward('__local__', P, { label: 'service: demo' });
    const r1 = await pa.publish(id);
    const S = pa.list().find((f) => f.id === id).publicSub;
    check('publish of a live web service → https://<sub>', gateOf(/^https:\/\/vs[0-9a-f]+\.relay\.test\/$/.test(r1.publicUrl)) && !r1.pending, JSON.stringify(r1));
    // 2. server restart (a new manager over the same data/) keeps the subdomain
    const pb = mk();
    await pb.restore();
    check('server restart: the restored forward republishes the SAME subdomain', pb.list().find((f) => f.id === id).publicUrl === r1.publicUrl && calls.at(-1).preferSub === S, JSON.stringify(calls.at(-1)));
    // 3. reboot: the service is not listening yet when the job publishes — the probe cannot decide → the LAST protocol
    await down();
    const r3 = await pb.publish(id);
    check('nothing answers yet: publish keeps the last protocol (http) and the same name — no TCP fallback', r3.publicUrl === r1.publicUrl && r3.proto === 'http' && r3.pending === true, JSON.stringify(r3));
    check('…the forward is marked protoPending (re-probed by the heal sweep / reprobe)', gateOf(pb.list().find((f) => f.id === id)) && disk().forwards.find((f) => f.id === id).protoPending === true);
    check('…one log line names the decision', verdictOf(logs.some((l) => l.includes(`publish ${id}: http (nothing answers yet, kept the last protocol)`))), logs.slice(-3).join(' | '));
    // 4. the late listener answers → reprobe confirms http, same URL, pending cleared
    await up('http');
    const r4 = await pb.reprobe(id);
    check('late listener: reprobe confirms http under the same URL, pending cleared', !r4.changed && r4.publicUrl === r1.publicUrl && !disk().forwards.find((f) => f.id === id).protoPending, JSON.stringify(r4));
    // 5. a protocol change never discards the name: a raw-TCP answer publishes TCP, the subdomain stays on the record…
    await down(); await up('tcp');
    const r5 = await pb.reprobe(id);
    const rec5 = disk().forwards.find((f) => f.id === id);
    check('a TCP decision publishes tcp:// and KEEPS publicSub on the record', gateOf(r5.changed) && gateOf(/^tcp:\/\//.test(r5.publicUrl)) && rec5.publicSub === S, JSON.stringify(rec5));
    // …and a web answer repairs the TCP publish to http with the SAME subdomain
    await down(); await up('http');
    const r6 = await pb.reprobe(id);
    check('repair: a wrong TCP publish goes back to http with the same subdomain', gateOf(r6.changed) && r6.publicUrl === r1.publicUrl, JSON.stringify(r6));
    // 6. a stopping service (unpublish + unforward keepName) gets its name back at its next start
    await pb.unpublish(id, { keepName: true }); await pb.unforward(id, { keepName: true });
    check('stop: the forward is gone, its public name waits in the store', !pb.list().some((f) => f.id === id) && disk().names[id].sub === S, JSON.stringify(disk().names));
    await pb.forward('__local__', P, { label: 'service: demo' });
    const r7 = await pb.publish(id);
    check('start: the recreated forward publishes the SAME URL', r7.publicUrl === r1.publicUrl && !disk().names[id], JSON.stringify(r7));
    // 7. an EXPLICIT unpublish forgets the name — the next publish gets a new one
    await pb.unpublish(id);
    const rec8 = disk().forwards.find((f) => f.id === id);
    check('explicit unpublish clears publicSub / publicPort', rec8.publicSub === null && rec8.publicPort === null && !rec8.publicUrl, JSON.stringify(rec8));
    const r8 = await pb.publish(id);
    check('…and the next publish has a NEW subdomain', gateOf(/^https:\/\/vs/.test(r8.publicUrl)) && r8.publicUrl !== r1.publicUrl, r8.publicUrl);
    await pb.unpublish(id);

    // PATCHED-COPY CONTROLS (outside the tree): each fix reverted on its own reproduces the incident
    const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const M = mutantCopies('port-forward-publish', ROOT);
    const PF_SRC = fs.readFileSync(path.join(ROOT, 'src/port-forward.js'), 'utf-8');
    const PL_SRC = fs.readFileSync(path.join(ROOT, 'src/plugins.js'), 'utf-8');
    // item 1 — the pre-fix adopt line: a TCP publish drops the subdomain, the repair gets a random one
    const STICKY = 'rec.publicSub = r.subdomain || rec.publicSub || null;';
    check('the sticky adopt line is present once', PF_SRC.split(STICKY).length === 2);
    const PF1 = M.load('src/port-forward.js', editAnchor(PF_SRC, STICKY, 'rec.publicSub = r.subdomain || null;', "src/port-forward.js"), 'pre-sticky').PortForwardManager;
    const drive = async (PF) => {
      try { require('../src/store-writer.js').storeWriter().flushSync([path.join(pdir, 'port-forwards.json')]); } catch { }   // B-574d (r4827): the last life's owed write lands BEFORE the file is removed (never after, over the fresh start)
      fs.rmSync(path.join(pdir, 'port-forwards.json'), { force: true });
      const pm = mk(PF);
      await down(); await up('http');
      await pm.forward('__local__', P, { label: 'service: demo' });
      const a = await pm.publish(id);
      await down(); await up('tcp'); await pm.reprobe(id);
      await down(); await up('http'); const c = await pm.reprobe(id);
      await pm.unpublish(id);
      return { a: a.publicUrl, c: c.publicUrl };
    };
    const real1 = await drive(PortForwardManager), mut1 = await drive(PF1);
    check('CONTROL item 1: with the fix, http → tcp → http comes back to the same URL', real1.a === real1.c, JSON.stringify(real1));
    check('NEGATIVE CONTROL item 1: the pre-fix adopt line loses the subdomain across the protocol change', mut1.a !== mut1.c, JSON.stringify(mut1));
    // item 2 — the pre-fix probe (a refused port reads "tcp") + the pre-fix decision (frpPublish probes, no last protocol)
    const THROW = "  if (!isHttp && !reached) throw Object.assign(new Error('nothing answers on that port'), { code: 'EUNREACHABLE' });\n";
    check('the undecided-probe throw is present once', PL_SRC.split(THROW).length === 2);
    const plugMut = M.write('src/plugins.js', editAnchor(PL_SRC, THROW, '', "src/plugins.js"), 'pre-throw');
    const PF2 = M.load('src/port-forward.js', editAnchor(PF_SRC, "require('./plugins')", `require(${JSON.stringify(plugMut)})`, "src/port-forward.js"), 'pre-probe').PortForwardManager;
    const drive2 = async (PF) => {
      try { require('../src/store-writer.js').storeWriter().flushSync([path.join(pdir, 'port-forwards.json')]); } catch { }   // B-574d (r4827): the last life's owed write lands BEFORE the file is removed (never after, over the fresh start)
      fs.rmSync(path.join(pdir, 'port-forwards.json'), { force: true });
      const pm = mk(PF);
      await down(); await up('http');
      await pm.forward('__local__', P, { label: 'service: demo' });
      const a = await pm.publish(id);
      await down();
      const b = await pm.publish(id); // the job publishes before the service listens
      await pm.unpublish(id);
      return { a: a.publicUrl, b: b.publicUrl, proto: b.proto };
    };
    const real2 = await drive2(PortForwardManager), mut2 = await drive2(PF2);
    check('CONTROL item 2: a publish before the service listens keeps http + the URL', real2.a === real2.b && real2.proto === 'http', JSON.stringify(real2));
    check('NEGATIVE CONTROL item 2: the pre-fix probe reads the refused port as TCP and publishes tcp://', mut2.proto === 'tcp' && verdictOf(/^tcp:\/\//.test(mut2.b)), JSON.stringify(mut2));
    await down();
    for (const m of made) { clearInterval(m._watch); if (m._hold && m._hold.stop) m._hold.stop(); }
    fs.rmSync(pdir, { recursive: true, force: true });
  }
  // ── r3009 (B-f276 family, lane bl-machines-a): THE STORE-READ LAW for port-forwards.json. A read that FAILS (a PLACED refusal of
  // the read call: EIO, made-up records) is never «no forwards»: the person's next Forward and the boot's replay write NOTHING over the
  // file, the new Forward is refused BY NAME, and the list says why (the Ports panel reads it) ──
  {
    const sdir = fs.mkdtempSync(path.join(path.dirname(dataDir), 'pf-hold-')), sfile = path.join(sdir, 'port-forwards.json');
    const KEPT = { forwards: [{ id: 'pf-kept-1', hostId: '__local__', remotePort: 5501, label: 'kept forward', publicUrl: 'https://kept-sub.relay.example.test', publicName: 'kept-sub', publicSub: 'kept-sub', proto: 'http' }] };
    fs.writeFileSync(sfile, JSON.stringify(KEPT, null, 2)); const before = fs.readFileSync(sfile, 'utf8');
    const realRead = fs.readFileSync;
    fs.readFileSync = function (q, ...a) { if (String(q) === sfile) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return realRead.call(this, q, ...a); };
    let ph = null; try { ph = new PortForwardManager({ hosts, dataDir: sdir, broadcast: () => {}, log: () => {} }); } finally { fs.readFileSync = realRead; }
    if (ph._hold && ph._hold.stop) ph._hold.stop();   // the hold's own re-read ladder stays out of this scene (its law is the helper's)
    let fwdErr = null; try { await ph.forward('__local__', 5502, { label: 'a new forward' }); } catch (e) { fwdErr = e; }
    await ph.restore().catch(() => {});
    // r5029: «write NOTHING» is read after the product could have written — the store writer asked to land what it owes for the file first
    const owedAfter = !!ph._writer().pending(sfile);   // read BEFORE the flush: what the product owed then
    ph._writer().flushSync([sfile]);
    const after = fs.readFileSync(sfile, 'utf8');
    const listed = typeof ph.heldWords === 'function' ? ph.heldWords() : null;
    check('r3009: port-forwards.json read FAILED (a placed EIO) — the person\'s next Forward and the boot replay write NOTHING over it: the file\'s content survives', after === before && !owedAfter, after.slice(0, 240));
    check('r3009: …the new Forward is refused BY NAME (503 ports_unread), and the store says why (the Ports panel\'s words), never an empty list', !!fwdErr && fwdErr.status === 503 && fwdErr.code === 'ports_unread' && verdictOf(/could not be read/.test(String(listed || ''))), JSON.stringify({ err: fwdErr && fwdErr.message, code: fwdErr && fwdErr.code, listed }));
    // r3104 (a): a SECOND ROAD that looks a forward up through the list — /svc/<name> (src/server/path-mounts.js) — answers the hold's
    // words while held (503 ports_unread), never «no service mounted»
    const PM = require('../src/server/path-mounts.js').create({ getPortForwards: () => ph, requestAuthed: () => true });
    const svc = await new Promise((resolve) => { const res = { status(c) { this.c = c; return this; }, json(b) { resolve({ c: this.c, b }); }, redirect(c, u) { resolve({ c, u }); } }; PM.handler({ originalUrl: '/svc/kept-sub/', url: '/svc/kept-sub/', headers: {} }, res); });
    check('r3104 (a): while held, /svc/<name> answers the hold\'s words (503 ports_unread), never «no service mounted»', svc.c === 503 && gateOf(svc.b) && svc.b.code === 'ports_unread' && verdictOf(/could not be read/.test(String(svc.b.error))), JSON.stringify(svc));
    clearInterval(ph._watch);
    fs.rmSync(sdir, { recursive: true, force: true });
  }
  // r3174 smalls: a machine UNPAIRED while held loses its forwards at the LIFT (never before: the list is unread), and /svc answers a
  // caller who is not signed in with a plain 503 (the hold's words are a signed-in page's). r3228 (round whu7689zw): each with its RED
  // CONTROL in a copy — the unpair's held line cut (its forwards come back at the lift), the plain 503 cut (the hold's words reach a
  // caller who is not signed in)
  {
    const ROOTu = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
    const { anchored: anchU } = await import('./scratch.mjs');
    const MU = mutantCopies('port-forward-smalls', ROOTu);
    const unpairScene = async (PFM, PMmod, tag) => {
      const udir = fs.mkdtempSync(path.join(path.dirname(dataDir), 'pf-unpair-')), ufile = path.join(udir, 'port-forwards.json');
      fs.writeFileSync(ufile, JSON.stringify({ forwards: [{ id: 'pf-h1-7001', hostId: 'h1', remotePort: 7001, label: 'on h1' }, { id: 'pf-__local__-7002', hostId: '__local__', remotePort: 7002, label: 'local' }] }, null, 2));
      const before = fs.readFileSync(ufile, 'utf8'), realRead = fs.readFileSync;
      fs.readFileSync = function (q, ...a) { if (String(q) === ufile) throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); return realRead.call(this, q, ...a); };
      let pu = null; try { pu = new PFM({ hosts, dataDir: udir, broadcast: () => {}, log: () => {} }); } finally { fs.readFileSync = realRead; }
      pu.onMachineUnpaired('h1');
      // r5029 (B-574d: this store's writes ride the STORE WRITER since slice «mounts-and-forwards»): «nothing written then» is read AFTER
      // the product could have written — the writer asked to land every write it owes for the file (none is owed while held), then the read
      const PW = pu._writer(), owedHeld = !!PW.pending(ufile);   // read BEFORE the flush: what the product owed while held
      PW.flushSync([ufile]);
      const heldFile = fs.readFileSync(ufile, 'utf8');
      const PMu = PMmod.create({ getPortForwards: () => pu, requestAuthed: () => false });
      const anon = await new Promise((resolve) => { const res = { status(c) { this.c = c; return this; }, json(b) { resolve({ c: this.c, b }); }, redirect(c, u) { resolve({ c, u }); } }; PMu.handler({ originalUrl: '/svc/x/', url: '/svc/x/', headers: {} }, res); });
      if (pu._hold && pu._hold.again) await pu._hold.again().catch(() => false);
      // r5029: the lift's own write is the writer's: the file is read when the WRITER says it landed (its own fact, durable() — never a
      // sleep; nothing owed answers at once, so a write never asked reads the old file)
      const landed = await PW.durable(ufile, { timeoutMs: 15000 });
      // afterIds (memory) naming only the local forward is what proves the lift had run before durable() was asked — an early «true»
      // (nothing owed yet) cannot pass the leg: onDisk would still name the unpaired machine's forward
      const afterIds = pu.list().map((r) => r.id).sort().join(','), onDisk = JSON.parse(fs.readFileSync(ufile, 'utf8')).forwards.map((r) => r.id).sort().join(',');
      clearInterval(pu._watch);
      fs.rmSync(udir, { recursive: true, force: true });
      return { tag, heldFile: heldFile === before, owedHeld, landed, afterIds, onDisk, anon };
    };
    const PM0 = require('../src/server/path-mounts.js');
    const u0 = await unpairScene(PortForwardManager, PM0, 'now');
    check('r3174: a machine unpaired WHILE HELD writes nothing then (the file as it was) and loses its forwards at the LIFT (listed and on disk: only the other machine\'s)', gateOf(u0.heldFile) && !u0.owedHeld && u0.landed === true && u0.afterIds === 'pf-__local__-7002' && u0.onDisk === 'pf-__local__-7002', JSON.stringify(u0));
    check('r3174: /svc to a caller NOT signed in while held — a plain 503 (no hold words, no file name)', u0.anon.c === 503 && gateOf(u0.anon.b) && !/port-forwards|could not be read/.test(JSON.stringify(u0.anon.b)), JSON.stringify(u0.anon));
    const PFS = fs.readFileSync(path.join(ROOTu, 'src/port-forward.js'), 'utf8'), PMS = fs.readFileSync(path.join(ROOTu, 'src/server/path-mounts.js'), 'utf8');
    const UNPAIR_HELD = "    if (this._hold.held()) { (this._unpairedHeld = this._unpairedHeld || new Set()).add(hostId); return; }   // r3174: held — its forwards go at the lift\n";
    const PLAIN = "res.status(503).json(requestAuthed(req) ? { error: heldW, code: 'ports_unread' } : { error: 'unavailable' })";
    const u1 = await unpairScene(MU.load('src/port-forward.js', anchU(PFS, UNPAIR_HELD, '', 'unpair-held-cut'), 'unpair-held-cut').PortForwardManager, PM0, 'unpair-held-cut');
    check('RED CONTROL r3228: the unpair\'s held line cut (in a copy) — the unpaired machine\'s forward comes back at the lift', verdictOf(u1.afterIds.includes('pf-h1-7001')), JSON.stringify(u1));
    // r5029: RED CONTROL — the lift's write never asked (the unpair road's _persist cut, in a copy): the list drops the machine, the landing
    // answers at once (nothing owed) and the file still names its forward — the on-disk clause, read after the landing, can see a lost write
    const UNPAIR_WRITE = "    this._persist({ now });   // r5036: a machine's REMOVAL by a person lands at once (its callers pass now); the unpair at a lift rides the writer\n";
    const u3 = await unpairScene(MU.load('src/port-forward.js', anchU(PFS, UNPAIR_WRITE, '', 'unpair-write-cut'), 'unpair-write-cut').PortForwardManager, PM0, 'unpair-write-cut');
    check('RED CONTROL r5029: the unpair\'s write cut (in a copy) — listed without the machine, but read after the landing the file still holds its forward', u3.landed === true && u3.afterIds === 'pf-__local__-7002' && verdictOf(u3.onDisk.includes('pf-h1-7001')), JSON.stringify(u3));
    // B-574d family (4), slice S-ports (主开发 r12116 / r12119, lane bl-windows; the law r11357) — in the place of r5116's N3 («on disk
    // when its call returns», the old synchronous flush): A PERSON'S ACT ON THE PORTS `now` ROAD AWAITS ITS LANDING, it never holds the
    // hub's loop. PLACED, never load: the REAL writer on a stand-in thread (scripts/fixtures/store-stand-writer.cjs), port-forwards.json's
    // write held until released. TWO WRITERS (主开发 r15591): W2, its bound 10 s, serves every scene whose answer is the LANDING's (each
    // releases its hold itself, so no answer comes by the bound); W, its grace 600 ms (the bound 200 ms), serves the scenes that END at the
    // bound: S2 and the old wait's reds. One writer for both let a machine that took 200 ms for its thread's first start answer S1 by the
    // bound (a hosted run's first try: answered once, not on disk yet). Each has written once before its first scene.
    // EVERY door (the Ports presses, Try again, a machine removed by either road): S1 HELD — the loop turns while it waits (a timer set BEFORE the press fires first), no answer, no broadcast, nothing
    // on disk; released: on disk, answered ONCE, broadcast ONCE. S2 THE BOUND — held past it: the door answers what it answered after the
    // old flush's bound (no refusal), its broadcast with it, the write still held; released, it lands. S3 TWICE while held — each press
    // answered once, after the landing (a press that wrote nothing waits for what is owed), one broadcast each. S4 THE STOP while held —
    // the stop's hand-over (beginExit, exitFlush) lands the act; the answer is not sent inside the exit's run (the hub ends there: said
    // in the line). RED (a copy): the old wait planted back — the door answers before the loop has turned
    {
      const SWs = require('../src/store-writer.js');
      const standDir = fs.mkdtempSync(path.join(path.dirname(dataDir), 'pf-stand-'));
      const STANDs = require('./fixtures/store-stand-writer.cjs').make(standDir);
      const quiet = { log() {}, info() {}, warn() {}, error() {} };
      const B = 'port-forwards.json';
      const writerOf = (graceMs) => SWs.create({ log: quiet, workerPath: STANDs.path, graceMs, durableMs: 60000 });
      const started = (Wq) => { const f = path.join(standDir, 'first.json'); Wq.dirty(f, { name: 'a stand-in thread started', produce: () => '{}', debounceMs: 0, onWritten: () => {} }); return Wq.durable(f, { timeoutMs: 30000 }); };   // its first write is no scene's
      const until = async (f, ms = 8000) => { const t0 = Date.now(); while (!f() && Date.now() - t0 < ms) await sleep(5); return !!f(); };   // a bounded wait for a witness, never a judgement by the clock
      const PUB = { publicUrl: 'https://made-up.relay.example.test', publicName: 'made-up', publicSub: 'made-up', publicProto: 'http', proto: 'http' };
      const L = (n, extra = {}) => ({ id: `pf-__local__-${n}`, hostId: '__local__', remotePort: n, label: `made-up ${n}`, ...extra });
      const R = (h, n, extra = {}) => ({ id: `pf-${h}-${n}`, hostId: h, remotePort: n, label: `made-up ${n}`, ...extra });
      const relayCalls = [];
      const sWorld = (PFM, W, rows, H = hosts) => {
        const d = fs.mkdtempSync(path.join(path.dirname(dataDir), 'pf-sports-')), file = path.join(d, B), sent = [];
        fs.writeFileSync(file, JSON.stringify({ forwards: rows }, null, 2));
        const plugins = { frpPublish: async () => { relayCalls.push('publish'); return { url: PUB.publicUrl, name: PUB.publicName, proto: 'http', subdomain: PUB.publicSub }; }, frpUnpublish: async () => { relayCalls.push('unpublish'); } };
        const pf = new PFM({ hosts: H, dataDir: d, broadcast: (m) => { if (m && m.type === 'port-forwards-updated') sent.push(m); }, log: () => {}, storeWriter: W, plugins });
        clearInterval(pf._watch);
        pf._probeForward = () => {}; pf._decideProto = async () => ({ proto: 'http', why: 'override' });
        const disk = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };
        const end = () => { clearInterval(pf._watch); if (pf._hold && pf._hold.stop) pf._hold.stop(); fs.rmSync(d, { recursive: true, force: true }); };
        return { d, file, pf, sent, disk, end };
      };
      const row = (doc, id) => ((doc && doc.forwards) || []).find((r) => r.id === id) || null;
      // the doors: a world's rows, the press, and the act ON DISK (read from the file)
      const DOORS = [
        { name: 'forward', rows: [], press: (pf) => pf.forward('__local__', 47101, { label: '', now: true }), on: (doc) => !!row(doc, 'pf-__local__-47101') },
        { name: 'unforward', rows: [L(47102)], press: (pf) => pf.unforward('pf-__local__-47102', { now: true }), on: (doc) => !!doc && !row(doc, 'pf-__local__-47102') },
        { name: 'publish', rows: [L(47103)], press: (pf) => pf.publish('pf-__local__-47103', { now: true }), on: (doc) => !!(row(doc, 'pf-__local__-47103') || {}).publicUrl },
        { name: 'unpublish', rows: [L(47104, PUB)], press: (pf) => pf.unpublish('pf-__local__-47104', { now: true }), on: (doc) => !!row(doc, 'pf-__local__-47104') && !row(doc, 'pf-__local__-47104').publicUrl },
        { name: 'setPathMount (mount)', rows: [L(47105)], press: (pf) => pf.setPathMount('pf-__local__-47105', 'made-up-a', { now: true }), on: (doc) => (row(doc, 'pf-__local__-47105') || {}).pathMount === 'made-up-a' },
        { name: 'setPathMount (unmount)', rows: [L(47106, { pathMount: 'made-up-b' })], press: (pf) => pf.setPathMount('pf-__local__-47106', null, { now: true }), on: (doc) => !!row(doc, 'pf-__local__-47106') && !row(doc, 'pf-__local__-47106').pathMount },
        { name: 'setProtoOverride', rows: [L(47107)], press: (pf) => pf.setProtoOverride('pf-__local__-47107', 'https', { now: true }), on: (doc) => (row(doc, 'pf-__local__-47107') || {}).protoOverride === 'https' },
        { name: 'unpublishAgain (Try again)', rows: [L(47108, { ...PUB, unpublishOwed: { code: 'relay_unpublish_failed', reason: 'made-up', since: 1 } })], press: (pf) => pf.unpublishAgain('pf-__local__-47108'), on: (doc) => !!row(doc, 'pf-__local__-47108') && !row(doc, 'pf-__local__-47108').unpublishOwed },
        { name: 'onMachineUnpaired (removeHost, an ssh machine)', rows: [R('host-made-r', 47109), L(47110)], press: (pf) => pf.onMachineUnpaired('host-made-r', { now: true }), on: (doc) => !!doc && !row(doc, 'pf-host-made-r-47109') && !!row(doc, 'pf-__local__-47110') },
        { name: 'onMachineUnpaired (unpairDialDevice, its one bound)', rows: [R('host-made-s', 47111)], press: (pf) => pf.onMachineUnpaired('host-made-s', { now: true, bound: {} }), on: (doc) => !!doc && !row(doc, 'pf-host-made-s-47111') },
      ];
      const inflight = (W, w) => W.stats().some((x) => x.file === w.file && x.inflight);
      // r12145: THE GROUND OF EACH SCENE. The witness is the hold APPLIED on the stand-in thread (a cold thread's slow first write is no
      // hold); and a scene ENDS only once its write has landed and the writer is idle — every world's file has the same base name, so a
      // write a scene left held (a red's door answers at the bound) would be held again by the next scene's hold, the next door's write
      // never handed, and its folder removed under it
      const heldOn = () => STANDs.applied(B).includes('hold');
      const idle = (Wq) => !Wq.stats().some((x) => x.inflight || x.dirty);
      const begin = async (Wq) => { STANDs.unhold(B); const ok1 = await until(() => idle(Wq), 15000); STANDs.clearApplied(B); STANDs.holdUntil(B); return ok1; };
      const settle = async (Wq, w) => { STANDs.unhold(B); await Wq.durable(w.file, { timeoutMs: 15000 }); await until(() => idle(Wq), 15000); };
      const S1 = async (PFM, W, D) => {
        const w = sWorld(PFM, W, D.rows);
        const ground = await begin(W);
        let answered = 0, threw = null, atTimer = null;
        setTimeout(() => { atTimer = { answered, sent: w.sent.length }; }, 0);   // set BEFORE the press: it fires only when the loop turns
        const p = Promise.resolve().then(() => D.press(w.pf)).then(() => { answered++; }, (e) => { answered++; threw = (e && e.message) || String(e); });
        const formed = ground && await until(() => heldOn() && atTimer !== null);
        const before = { answered, sent: w.sent.length, onDisk: D.on(w.disk()) };
        STANDs.unhold(B);
        await until(() => answered > 0); await p;
        const after = { answered, sent: w.sent.length, onDisk: D.on(w.disk()) };
        const applied = STANDs.applied(B); await settle(W, w); w.end();
        return { formed, atTimer, before, after, threw, applied };
      };
      const S2 = async (PFM, W, D) => {
        const w = sWorld(PFM, W, D.rows);
        const ground = await begin(W);
        let answered = 0, threw = null;
        const p = D.press(w.pf); Promise.resolve(p).then(() => { answered++; }, (e) => { answered++; threw = (e && e.message) || String(e); });
        const by = ground && await until(() => answered > 0);   // the bound (200 ms) ends the wait while the write is still held
        const atBound = { answered, held: inflight(W, w) && heldOn(), onDisk: D.on(w.disk()), sent: w.sent.length };
        STANDs.unhold(B);
        const landed = await W.durable(w.file, { timeoutMs: 15000 });
        const later = D.on(w.disk()), applied = STANDs.applied(B); await settle(W, w); w.end();
        return { by, atBound, threw, landed, later, applied };
      };
      const S3 = async (PFM, W, D) => {
        const w = sWorld(PFM, W, D.rows);
        const ground = await begin(W);
        const n = [0, 0], threw = [];
        const ps = [0, 1].map((i) => Promise.resolve(D.press(w.pf)).then(() => { n[i]++; }, (e) => { n[i]++; threw.push((e && e.message) || String(e)); }));
        const formed = ground && await until(() => heldOn());
        await sleep(20);   // both presses at their landing (each a few microtasks in)
        const before = { n: [...n], sent: w.sent.length };
        STANDs.unhold(B);
        await until(() => n[0] > 0 && n[1] > 0); await Promise.all(ps);
        const after = { n: [...n], sent: w.sent.length, onDisk: D.on(w.disk()) }, applied = STANDs.applied(B); await settle(W, w); w.end();
        return { formed, before, after, threw, applied };
      };
      const S4 = async (PFM, D) => {
        const Wx = writerOf(30000);
        try {
          const w = sWorld(PFM, Wx, D.rows);
          const ground = await begin(Wx);
          let answered = 0; const p = Promise.resolve(D.press(w.pf)).then(() => { answered++; }, () => { answered++; });
          const formed = ground && await until(() => inflight(Wx, w) && heldOn());
          Wx.beginExit(); STANDs.unhold(B); Wx.exitFlush();
          const atExit = { answered, onDisk: D.on(w.disk()) };   // read in the SAME synchronous run as the exit's flush (the hub's process.exit follows it there)
          await p.catch(() => {}); w.end();
          return { formed, atExit };
        } finally { try { Wx.stop(); } catch { } STANDs.unhold(B); }
      };
      const W = writerOf(600), W2 = writerOf(30000);
      try {
        await started(W); await started(W2);
        for (const D of DOORS) {
          const s1 = await S1(PortForwardManager, W2, D);
          check(`S-ports S1 ${D.name}: HELD — the loop turns while the door waits (a timer set before the press fired, nothing answered, nothing broadcast, nothing on disk); released: on disk, answered ONCE, broadcast ONCE`,
            gateOf(s1.formed && s1.applied.includes('hold')) && verdictOf(!!s1.atTimer && s1.atTimer.answered === 0 && s1.atTimer.sent === 0 && s1.before.answered === 0 && s1.before.sent === 0 && s1.before.onDisk === false && s1.after.answered === 1 && s1.after.sent === 1 && s1.after.onDisk === true && !s1.threw), JSON.stringify(s1));
          const s2 = await S2(PortForwardManager, W, D);
          check(`S-ports S2 ${D.name}: THE BOUND — held past it, the door answers what it answered after the old flush's bound (no refusal) with its broadcast, the write still held; released, it lands`,
            gateOf(s2.by && s2.applied.includes('hold')) && verdictOf(s2.atBound.answered === 1 && s2.atBound.held === true && s2.atBound.onDisk === false && s2.atBound.sent === 1 && !s2.threw && s2.landed === true && s2.later === true), JSON.stringify(s2));
          const s3 = await S3(PortForwardManager, W2, D);
          check(`S-ports S3 ${D.name}: TWICE while held — neither press answered before the landing; each answered once after it, one broadcast each, on disk`,
            gateOf(s3.formed && s3.applied.includes('hold')) && verdictOf(s3.before.n[0] === 0 && s3.before.n[1] === 0 && s3.before.sent === 0 && s3.after.n[0] === 1 && s3.after.n[1] === 1 && s3.after.sent === 2 && s3.after.onDisk === true), JSON.stringify(s3));
          const s4 = await S4(PortForwardManager, D);
          check(`S-ports S4 ${D.name}: THE STOP while held — the stop's hand-over lands the act (on disk at the end of the exit's flush); its answer is not sent inside the exit's run`,
            gateOf(s4.formed) && verdictOf(s4.atExit.onDisk === true && s4.atExit.answered === 0), JSON.stringify(s4));
        }
        // R2's closes, each with its red (a copy): (a) a press that wrote nothing (the same Forward from a second page) answers after
        // the landing — S3 forward above; its RED: the wait taken off a press that wrote nothing. (b) an Unpublish whose landing a
        // publish met meanwhile says so (r3327's 409, the same words), never a silent success. (c) an Unpublish of a row removed
        // meanwhile answers after what is owed has landed
        // its red is the naive cure: each write site awaits its own landing, a press that wrote nothing waits for nothing
        const FWD_WAIT = "    try { await this._start(rec, by); } finally { if (now) await this._landing(now); }\n";
        const FWD_PUSH = "      this._state.forwards.push(rec); this._persist({ now });\n";
        const naive = anchU(anchU(PFS, FWD_WAIT, '    await this._start(rec, by);\n', 'sports-wait-where-written'), FWD_PUSH, '      this._state.forwards.push(rec); this._persist({ now }); if (now) await this._landing(now);\n', 'sports-wait-where-written');
        const r3a = await S3(MU.load('src/port-forward.js', naive, 'sports-wait-where-written').PortForwardManager, W2, DOORS[0]);
        check('RED CONTROL S-ports R2 (a): the wait only where a press wrote (in a copy) — the second page\'s Forward, which wrote nothing, answers before the landing', gateOf(r3a.formed && r3a.applied.includes('hold')) && verdictOf(r3a.before.n[0] + r3a.before.n[1] === 1), JSON.stringify(r3a));
        const republishScene = async (PFM) => {
          const w = sWorld(PFM, W2, [L(47120, PUB)]), id = 'pf-__local__-47120';
          const ground = await begin(W2);
          let out = null; const p = w.pf.unpublish(id, { now: true }).then(() => { out = { ok: true }; }, (e) => { out = { code: e && e.code, status: e && e.status, error: e && e.message }; });
          const formed = ground && await until(() => heldOn());
          await w.pf.publish(id);   // a publish while the Unpublish's landing waits (no `now`: the jobs engine's, a second page's own landing aside)
          STANDs.unhold(B); await until(() => out !== null); await p;
          const landed = await W2.durable(w.file, { timeoutMs: 15000 }), onDisk = !!(row(w.disk(), id) || {}).publicUrl, applied = STANDs.applied(B); await settle(W2, w); w.end();
          return { formed, out, landed, onDisk, applied };
        };
        const rb = await republishScene(PortForwardManager);
        check('S-ports R2 (b): a publish that came while an Unpublish\'s landing waited stands — the Unpublish answers r3327\'s 409 (republished_meanwhile, the same words), the address public on disk', gateOf(rb.formed && rb.applied.includes('hold')) && verdictOf(!!rb.out && rb.out.code === 'republished_meanwhile' && rb.out.status === 409 && rb.landed === true && rb.onDisk === true), JSON.stringify(rb));
        const RECHECK = "    if (now) { await this._landing(now); meanwhile(); }   // S-ports (R2): asked again ON THE YES — a publish that came while the landing waited stands, said in the same words\n";
        const rbr = await republishScene(MU.load('src/port-forward.js', anchU(PFS, RECHECK, '    if (now) await this._landing(now);\n', 'sports-no-recheck'), 'sports-no-recheck').PortForwardManager);
        check('RED CONTROL S-ports R2 (b): the check on the yes cut (in a copy) — the Unpublish answers a silent success while the address is public again', gateOf(rbr.formed && rbr.applied.includes('hold')) && verdictOf(!!rbr.out && rbr.out.ok === true && rbr.onDisk === true), JSON.stringify(rbr));
        const goneScene = async (PFM) => {
          const w = sWorld(PFM, W2, [L(47121)]), id = 'pf-__local__-47121';
          const ground = await begin(W2);
          let fwdGone = false, unpub = false;
          const p1 = w.pf.unforward(id, { now: true }).then(() => { fwdGone = true; });
          const formed = ground && await until(() => heldOn());
          const p2 = w.pf.unpublish(id, { now: true }).then(() => { unpub = true; });   // the row is gone in memory: its removal waits for its landing
          await sleep(20);
          const before = { fwdGone, unpub };
          STANDs.unhold(B); await until(() => fwdGone && unpub); await Promise.all([p1, p2]);
          const applied = STANDs.applied(B); await settle(W2, w); w.end();
          return { formed, before, after: { fwdGone, unpub }, applied };
        };
        const rc = await goneScene(PortForwardManager);
        check('S-ports R2 (c): an Unpublish of a row removed meanwhile (its removal still landing) answers after that landing, never before', gateOf(rc.formed && rc.applied.includes('hold')) && verdictOf(rc.before.unpub === false && rc.before.fwdGone === false && rc.after.unpub === true && rc.after.fwdGone === true), JSON.stringify(rc));
        const GONE = "    if (!rec) { if (now) await this._landing(now); return; }   // S-ports: a press on a row gone meanwhile answers after what is owed has landed\n";
        const rcr = await goneScene(MU.load('src/port-forward.js', anchU(PFS, GONE, '    if (!rec) return;\n', 'sports-gone-no-wait'), 'sports-gone-no-wait').PortForwardManager);
        check('RED CONTROL S-ports R2 (c): the early return as it was (in a copy) — the Unpublish answers before the removal it met has landed', gateOf(rcr.formed && rcr.applied.includes('hold')) && verdictOf(rcr.before.unpub === true), JSON.stringify(rcr));
        // ── THE FOLLOW (主开发 r12169): F1, F2 and the required legs ──
        // F1 THROUGH THE REAL CALLERS: exit-routes' removeHost (its DELETE route, an ssh machine) and dial-pairing's unpairDialDevice (a dial
        // machine, by the same route). The forwards' write held: a Forward of that very machine pressed in the window is refused BY NAME
        // (machine_leaving); once the removal has answered no row and no listener of the machine stands. THE ORDER read at the callers:
        // while the landing waits neither the token's drop nor the record's removal has run; at each, port-forwards.json on disk holds no
        // row of the machine. ITS RED: the Forward door's refusal cut (the tip ceea79214's form) — the Forward lands inside the removal
        // and its row and listener outlive the machine
        const ER = require('../src/server/exit-routes.js'), DPm = require('../src/server/dial-pairing.js');
        const callers = (w) => {
          const order = [], routes = new Map();
          const onDiskOf = (hid) => !(((w.disk() || {}).forwards) || []).some((r) => r.hostId === hid);
          const machines = new Map([['host-made-x', { id: 'host-made-x', transport: 'ssh', name: 'made-up x' }], ['host-made-y', { id: 'host-made-y', transport: 'dial', deviceId: 'dev-made-y', name: 'made-up y' }]]);
          const H = { unreadWords: () => null, held: () => false, get: (id) => machines.get(id), findByDeviceId: (dv) => [...machines.values()].find((m) => m.deviceId === dv) || null, noteRetiredDial() { }, dialTokenHash: () => null, remove: (id) => { order.push(['the record removed', id, onDiskOf(id)]); machines.delete(id); } };
          const exitProxy = { onMachineUnpaired() { } };
          const app = new Proxy({}, { get: (t, verb) => (p0, ...hs) => { if (typeof p0 === 'string' && hs.length && typeof hs[hs.length - 1] === 'function') routes.set(`${String(verb).toUpperCase()} ${p0}`, hs[hs.length - 1]); } });
          const DP = DPm.create({ rootDir: w.d, AGENTD_DIR: path.join(w.d, 'agentd'), agentdHostToken: () => 'vsht_made_up', getHosts: () => H, getMounts: () => null, getMachineMounts: () => ({ onMachineUnpaired: async () => [] }), getPortForwards: () => w.pf, getExitProxy: () => exitProxy, dropHostToken: (id) => order.push(['the token dropped', id, onDiskOf('host-made-y')]), bcastAll: () => { } });
          ER.create({ app, rootDir: ROOTu, AGENT_BIN_DIR: path.join(ROOTu, 'data/bin'), activeSessions: new Map(), auth: null, wss: { clients: new Set() }, WS_OPEN: 1, bcastAll: () => { }, integrationEnabled: () => true, unpairDialDevice: (dv) => DP.unpairDialDevice(dv), hosts: H, getExitProxy: () => exitProxy, getMounts: () => null, getPortForwards: () => w.pf });
          const del = (id) => new Promise((resolve) => { const res = { c: 200, status(c) { this.c = c; return this; }, json(b) { resolve({ c: this.c, b }); }, setHeader() { }, set() { return this; } }; const h = routes.get('DELETE /api/hosts/:id'); if (!h) { resolve({ c: 'no route' }); return; } Promise.resolve(h({ params: { id }, headers: {}, query: {}, body: {} }, res)).catch((e) => resolve({ c: 'threw', b: String((e && e.message) || e) })); });
          return { order, del };
        };
        const closeLive = (pf) => { for (const [, l] of pf._live) { try { l.server && l.server.close(); } catch { } } };
        const f1Scene = async (PFM, hid) => {
          const w = sWorld(PFM, W2, [R(hid, 47130), L(47131)]), cw = callers(w);
          const ground = await begin(W2);
          let answered = null; const pr = cw.del(hid).then((r) => { answered = r; });
          const formed = ground && await until(() => heldOn());
          const heldOrder = cw.order.slice();
          let fwd = null; const pf2 = w.pf.forward(hid, 47132, { now: true }).then((r) => { fwd = { ok: true, id: r && r.id }; }, (e) => { fwd = { code: e && e.code, status: e && e.status, error: e && e.message }; });
          await until(() => fwd !== null || !!w.pf._state.forwards.find((r) => r.id === `pf-${hid}-47132` && w.pf._live.has(r.id)), 5000);   // refused at once, or (the red) its row written and its listener open
          STANDs.unhold(B);
          await until(() => answered !== null && fwd !== null, 15000); await pr; await pf2;
          const after = { rows: w.pf._state.forwards.filter((r) => r.hostId === hid).map((r) => r.id), live: [...w.pf._live.keys()].filter((k) => k.startsWith(`pf-${hid}-`)) };
          await settle(W2, w);
          const disk = (((w.disk() || {}).forwards) || []).filter((r) => r.hostId === hid).map((r) => r.id), applied = STANDs.applied(B);
          closeLive(w.pf); w.end();
          return { formed, heldOrder, answered, fwd, after, disk, order: cw.order, applied };
        };
        const LEAVING = "    if (this._leaving && this._leaving.get(hostId)) throw Object.assign(new Error('this machine is being removed — its forwards go with it'), { code: 'machine_leaving', status: 409 });\n";
        const PFtip = MU.load('src/port-forward.js', anchU(PFS, LEAVING, '', 'sports-f1-no-leaving'), 'sports-f1-no-leaving').PortForwardManager;
        for (const [road, hid] of [['removeHost, an ssh machine', 'host-made-x'], ['unpairDialDevice, a dial machine', 'host-made-y']]) {
          const g1 = await f1Scene(PortForwardManager, hid);
          const ord = g1.order.map(([what, id, onDisk]) => `${what} ${id} ${onDisk ? 'after' : 'BEFORE'} the forwards' landing`);
          check(`S-ports F1 (${road}, through its real caller): a Forward of the machine pressed while its removal lands is refused BY NAME (machine_leaving); once the removal answered no row and no listener of it stands; the order — ${ord.join(', ') || 'none'}`,
            gateOf(g1.formed && g1.applied.includes('hold')) && verdictOf(!!g1.answered && g1.answered.c === 200 && !!g1.answered.b && g1.answered.b.success === true && g1.heldOrder.length === 0 && !!g1.fwd && g1.fwd.code === 'machine_leaving' && g1.fwd.status === 409 && g1.after.rows.length === 0 && g1.after.live.length === 0 && g1.disk.length === 0 && g1.order.length === (hid === 'host-made-y' ? 2 : 1) && g1.order.every(([, , onDisk]) => onDisk === true) && g1.order[g1.order.length - 1][0] === 'the record removed'), JSON.stringify(g1));
          const r1 = await f1Scene(PFtip, hid);
          check(`RED CONTROL S-ports F1 (${road}): the Forward door's refusal cut (the tip's form, in a copy) — the Forward lands inside the removal: its row and listener outlive the machine`,
            gateOf(r1.formed && r1.applied.includes('hold')) && verdictOf(!!r1.fwd && r1.fwd.ok === true && (r1.after.rows.length > 0 || r1.after.live.length > 0)), JSON.stringify(r1));
        }
        // F1 (b): NO LISTENER OUTLIVES ITS ROW — a Forward of a machine whose start waits on the device while the machine is removed opens
        // nothing when the device answers, and its press is told so by name (forward_gone). ITS RED: that check cut — the listener stands
        const startScene = async (PFM) => {
          let release = null; const gate = new Promise((r) => { release = r; });
          const gh = { ...hosts, deviceBounded: async () => { await gate; return mockDm; } };
          const w = sWorld(PFM, W2, [], gh);
          const ground = await until(() => idle(W2), 15000);
          let fwd = null; const pf1 = w.pf.forward('host-made-z', 47140, { now: true }).then((r) => { fwd = { ok: true, id: r && r.id }; }, (e) => { fwd = { code: e && e.code, status: e && e.status, error: e && e.message }; });
          const formed = ground && await until(() => !!w.pf._state.forwards.find((r) => r.id === 'pf-host-made-z-47140'));   // its row written, its start waiting on the device
          await w.pf.onMachineUnpaired('host-made-z', { now: true });   // the machine removed by a person while the forward starts (its landing awaited)
          release();
          await until(() => fwd !== null, 15000); await pf1;
          const live = w.pf._live.has('pf-host-made-z-47140'), row = !!w.pf._state.forwards.find((r) => r.id === 'pf-host-made-z-47140');
          await settle(W2, w); closeLive(w.pf); w.end();
          return { formed, fwd, live, row };
        };
        const sb = await startScene(PortForwardManager);
        check('S-ports F1 (b): a Forward whose start waited on the device while its machine was removed opens NO listener and is told so by name (forward_gone, 409); no row stands', gateOf(sb.formed) && verdictOf(!!sb.fwd && sb.fwd.code === 'forward_gone' && sb.fwd.status === 409 && sb.live === false && sb.row === false), JSON.stringify(sb));
        const GONE_START = "    if (!this._state.forwards.includes(rec) || rec.forwardGone) { try { server.close(); } catch { } throw forwardGone(); }\n";
        const sbr = await startScene(MU.load('src/port-forward.js', anchU(PFS, GONE_START, '', 'sports-f1-start-cut'), 'sports-f1-start-cut').PortForwardManager);
        check('RED CONTROL S-ports F1 (b): the start\'s check cut (in a copy) — a listener of the removed machine stands', gateOf(sbr.formed) && verdictOf(sbr.live === true), JSON.stringify(sbr));
        // F2: «IT IS PUBLIC AGAIN» ONLY WHERE A PUBLISH REALLY CAME — a row REMOVED meanwhile (in the relay's wait, or in the landing's) is
        // answered as a row gone meanwhile, never the 409; a publish meanwhile keeps the 409 (R2 (b) above). ITS RED: the count compared by
        // inequality (the tip's form) — the 409 for a row the relay has just confirmed down. The row is published in this process first,
        // so the count it takes is one, not nought
        const JUDGE = "      const cur = this._state.forwards.find((r) => r.id === id);\n      const came = cur === rec ? (this._pubGen.get(id) || 0) > gen0 : !!(cur && cur.publicUrl);\n      if (!came) return cur === rec ? null : 'gone';\n";
        const PFineq = MU.load('src/port-forward.js', anchU(PFS, JUDGE, "      if ((this._pubGen.get(id) || 0) === gen0) return;\n", 'sports-f2-inequality'), 'sports-f2-inequality').PortForwardManager;   // stale-pins: kept — the tip's form, compiled back in as the red control
        const f2Scene = async (PFM, where) => {
          const w = sWorld(PFM, W2, [L(47150)]), id = 'pf-__local__-47150';
          await w.pf.publish(id);   // published in this process: its count is one
          let first = true, release = null; const gate = new Promise((r) => { release = r; });
          if (where === 'relay') w.pf.plugins.frpUnpublish = async () => { relayCalls.push('unpublish'); if (first) { first = false; await gate; } };
          const ground = where === 'landing' ? await begin(W2) : await until(() => idle(W2), 15000);
          let out = null; const p = w.pf.unpublish(id, { now: true }).then(() => { out = { ok: true }; }, (e) => { out = { code: e && e.code, status: e && e.status, error: e && e.message }; });
          const formed = ground && (where === 'landing' ? await until(() => heldOn()) : await until(() => !first));
          await w.pf.unforward(id);   // a second page's Remove (or a service's stop): the row goes while the Unpublish waits
          if (where === 'relay') release(); else STANDs.unhold(B);
          await until(() => out !== null, 15000); await p;
          await settle(W2, w); w.end();
          return { formed, out };
        };
        for (const where of ['relay', 'landing']) {
          const g2 = await f2Scene(PortForwardManager, where);
          check(`S-ports F2: a row REMOVED while the Unpublish waits on the ${where === 'relay' ? 'relay' : 'landing'} is answered as a row gone meanwhile — never «public again» (no 409)`, gateOf(g2.formed) && verdictOf(!!g2.out && g2.out.ok === true), JSON.stringify(g2));
          const r2 = await f2Scene(PFineq, where);
          check(`RED CONTROL S-ports F2 (${where}): the count compared by inequality (the tip's form, in a copy) — a false 409 «public again» for a row that went`, gateOf(r2.formed) && verdictOf(!!r2.out && r2.out.code === 'republished_meanwhile'), JSON.stringify(r2));
        }
        // S3 (主开发 r12173): THE DOOR NEVER ANSWERS AN EMPTY 200 — a Remove landing inside a Forward's landing (a forward on the hub's own
        // machine: its start opens nothing to wait on): the Forward answers the named refusal (forward_gone), never an empty body; the Remove
        // answers. ITS RED: the check cut (this tip's form: the list's row, none — an empty 200)
        const s3Scene = async (PFM) => {
          const w = sWorld(PFM, W2, []), id = 'pf-__local__-47160';
          const ground = await begin(W2);
          let fwd = null; const p1 = w.pf.forward('__local__', 47160, { now: true }).then((r) => { fwd = { ok: true, empty: r === undefined }; }, (e) => { fwd = { code: e && e.code, status: e && e.status, error: e && e.message }; });
          const formed = ground && await until(() => heldOn() && !!w.pf._state.forwards.find((r) => r.id === id));
          let rem = null; const p2 = w.pf.unforward(id, { now: true }).then(() => { rem = { ok: true }; }, (e) => { rem = { error: e && e.message }; });
          STANDs.unhold(B);
          await until(() => fwd !== null && rem !== null, 15000); await Promise.all([p1, p2]);
          await settle(W2, w); w.end();
          return { formed, fwd, rem };
        };
        const s3 = await s3Scene(PortForwardManager);
        check('S-ports S3 (r12173): a Remove landing inside a Forward\'s landing — the Forward answers the named refusal (forward_gone, 409), never an empty 200; the Remove answers', gateOf(s3.formed) && verdictOf(!!s3.fwd && s3.fwd.code === 'forward_gone' && s3.fwd.status === 409 && !!s3.rem && s3.rem.ok === true), JSON.stringify(s3));
        const S3LINE = "    if (now && !out) throw forwardGone();\n";
        const s3r = await s3Scene(MU.load('src/port-forward.js', anchU(PFS, S3LINE, '', 'sports-s3-empty'), 'sports-s3-empty').PortForwardManager);
        check('RED CONTROL S-ports S3: the check cut (this tip\'s form, in a copy) — the Forward answers an EMPTY body', gateOf(s3r.formed) && verdictOf(!!s3r.fwd && s3r.fwd.ok === true && s3r.fwd.empty === true), JSON.stringify(s3r));
        // A WRITE THE DISK REFUSES (r12169's legs), at a press and at a removal: the write held, then refused by the storage (the stand-in's
        // failOn) — the loop turns, the door answers once, with no throw and its broadcast, as at the bound; nothing on disk, the store owed
        // («failed»); the storage answers again: it lands
        const refusedScene = async (PFM, D) => {
          const w = sWorld(PFM, W2, D.rows);
          const ground = await begin(W2); STANDs.failOn(B, true);
          let answered = 0, threw = null, atTimer = null;
          setTimeout(() => { atTimer = { answered, sent: w.sent.length }; }, 0);
          const p = Promise.resolve().then(() => D.press(w.pf)).then(() => { answered++; }, (e) => { answered++; threw = (e && e.message) || String(e); });
          const formed = ground && await until(() => heldOn() && atTimer !== null);
          STANDs.unhold(B);   // released: the storage REFUSES the write
          await until(() => answered > 0, 15000); await p;
          const at = { answered, sent: w.sent.length, onDisk: D.on(w.disk()), why: (W2.whyNotDurable(w.file) || {}).why || null, said: typeof w.pf.said === 'function' ? w.pf.said({ ok: true }) : null };
          const applied = STANDs.applied(B);
          STANDs.failOn(B, false); await settle(W2, w);
          const later = D.on(w.disk()), saidLater = w.pf.said({ ok: true }); w.end();
          return { formed, atTimer, at, threw, applied, later, saidLater };
        };
        for (const D of [DOORS[1], DOORS[8]]) {
          const rf = await refusedScene(PortForwardManager, D);
          check(`S-ports a write THE DISK REFUSES (${D.name}): the loop turns while held; refused, the door answers ONCE with no throw and its broadcast, as at the bound; nothing on disk, the store owed («failed»); it lands once the storage answers`,
            gateOf(rf.formed && rf.applied.includes('hold') && rf.applied.includes('fail')) && verdictOf(rf.atTimer.answered === 0 && rf.at.answered === 1 && !rf.threw && rf.at.sent === 1 && rf.at.onDisk === false && rf.at.why === 'failed' && rf.later === true), JSON.stringify(rf));
          check(`row B-574d (c) (${D.name}): what did not land is said beside the door's answer (it was plain success), and no more once it lies on the disk`, verdictOf(JSON.stringify(rf.at.said) === '{"ok":true,"notOnDisk":true}' && JSON.stringify(rf.saidLater) === '{"ok":true}'), JSON.stringify({ at: rf.at.said, later: rf.saidLater }));
        }
        { const srv = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'server.js'), 'utf8'), acts = srv.split('\n').filter((l) => /await portForwards\.(?:forward|unforward|publish|unpublish|setPathMount|setProtoOverride)\(/.test(l)), plain = acts.filter((l) => !/res\.json\(portForwards\.said\(/.test(l));
          check(`row B-574d (c): each of the ${acts.length} doors of a person's act on a port answers through that word`, verdictOf(acts.length === 7 && !plain.length), JSON.stringify(plain)); }
        // THE RED of the law (bar 5): the old wait planted back in _landing (in a copy) — every door holds the loop for the bound: it
        // answers before the timer set before its press has fired. Its witness: the write was held (applied) and the planted line was read
        const LANDED = "      return Promise.resolve(W.durable(this.file, { timeoutMs, press: !(now && now.bound) })).catch(() => false);\n";
        const OLD_WAIT = "      globalThis.__sportsPlant = (globalThis.__sportsPlant || 0) + 1; W.flushSync([this.file], { waitedBy: 'port-forwards.json: the old wait, planted back (a red control)', ...(now && now.bound ? { deadline: now.bound.deadline } : {}) }); return Promise.resolve(true);\n";
        const PFold = MU.load('src/port-forward.js', anchU(PFS, LANDED, OLD_WAIT, 'sports-old-wait'), 'sports-old-wait').PortForwardManager;
        for (const D of DOORS) {
          globalThis.__sportsPlant = 0;
          const r1 = await S1(PFold, W, D);
          check(`RED CONTROL S-ports ${D.name}: the old wait planted back (in a copy) holds the loop — the door answers before the timer set before its press fires`,
            gateOf(r1.formed && r1.applied.includes('hold') && globalThis.__sportsPlant > 0) && verdictOf(!!r1.atTimer && r1.atTimer.answered === 1), JSON.stringify({ ...r1, plantRead: globalThis.__sportsPlant }));
        }
      } finally { try { W.stop(); } catch { } try { W2.stop(); } catch { } STANDs.unhold(B); STANDs.failOn(B, false); fs.rmSync(standDir, { recursive: true, force: true }); }
    }
    const u2 = await unpairScene(PortForwardManager, MU.load('src/server/path-mounts.js', anchU(PMS, PLAIN, "res.status(503).json({ error: heldW, code: 'ports_unread' })", 'plain-503-cut'), 'plain-503-cut'), 'plain-503-cut');
    check('RED CONTROL r3228: the plain 503 cut (in a copy) — the hold\'s words (the file\'s name) reach a caller who is not signed in', u2.anon.c === 503 && verdictOf(/port-forwards|could not be read/.test(JSON.stringify(u2.anon.b || {}))), JSON.stringify(u2.anon));
  }
  // r3104: TORN BYTES — kept aside once (the helper), the list then starts EMPTY, and the store NAMES the copy for the Ports panel
  // («the list was damaged; its damaged bytes are kept beside it as <name>» — never «restore it»: they are the damaged bytes)
  {
    const tdir = fs.mkdtempSync(path.join(path.dirname(dataDir), 'pf-torn-')), tfile = path.join(tdir, 'port-forwards.json');
    fs.writeFileSync(tfile, '{"forwards": [{"id": "pf-torn-1", "hostId": "__local__", "remotePo');
    const pt = new PortForwardManager({ hosts, dataDir: tdir, broadcast: () => {}, log: () => {} });
    const t0 = Date.now(); while (!(typeof pt.tornCopy === 'function' && pt.tornCopy()) && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 25));
    const copy = typeof pt.tornCopy === 'function' ? pt.tornCopy() : null;
    const copyOk = !!copy && fs.existsSync(path.join(tdir, copy)) && fs.readFileSync(path.join(tdir, copy), 'utf8') === '{"forwards": [{"id": "pf-torn-1", "hostId": "__local__", "remotePo';
    const zh = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src/lib/i18n-zh.js'), 'utf8');
    check('r3104: torn port-forwards.json — its bytes kept aside once, the list starts empty, and the store names the copy for the Ports panel (its sentence in zh too)', gateOf(copyOk) && gateOf(/^port-forwards\.json\.corrupt-/.test(copy)) && pt.list().length === 0 && verdictOf(zh.includes('"The list of port forwards was damaged; its damaged bytes are kept beside it as {name}.')), JSON.stringify({ copy, n: pt.list().length }));
    if (pt._hold && pt._hold.stop) pt._hold.stop(); clearInterval(pt._watch);
    fs.rmSync(tdir, { recursive: true, force: true });
  }
} catch (e) {
  failed++; console.error('  ✗ harness threw:', e.stack || e.message);
} finally {
  fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(failed ? `\n${failed} FAILED` : '\nport-forward test passed');
process.exit(failed ? 1 : 0);
