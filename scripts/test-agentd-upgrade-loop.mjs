#!/usr/bin/env node
// AGENTD UPGRADE CONVERGENCE (2.330.0, after an 8-hour real incident).
// Two independent defenses, both pinned here:
//   1. the version a daemon is expected to report is the one baked into the
//      BUNDLE WE SHIP — comparing against the server's package version makes
//      the check unsatisfiable whenever the repo was rebuilt without a restart
//      (or restarted without a rebuild), which is a normal state during dev
//      AND for a few seconds of every update.sh run;
//   2. a bounded retry: an upgrade that does not move the reported version can
//      never converge, so after 3 attempts the link is KEPT and the failure is
//      announced. Silent infinite retry drove RSS to 20GB with no error line.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { DeviceManager } = require('../src/agentd/client.js');
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + JSON.stringify(e) : '')); } };

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-upg-'));
try {
  const bundle = path.join(tmp, 'agentd.js');
  fs.writeFileSync(bundle, 'x'.repeat(500) + '\nmodule.exports = { VERSION: "9.9.9" };\n');
  const dm = new DeviceManager({ dataDir: tmp, bundlePath: bundle, version: '1.1.1', log: () => {} });

  ok(dm._expectedVersion() === '9.9.9', 'expected version comes from the BUNDLE, not package.json', dm._expectedVersion());
  // cache invalidates on a rebuild (mtime+size key)
  fs.writeFileSync(bundle, 'y'.repeat(600) + '\nmodule.exports = { VERSION: "9.9.10" };\n');
  ok(dm._expectedVersion() === '9.9.10', 'a rebuilt bundle is picked up (cache keyed by mtime+size)', dm._expectedVersion());
  // unreadable/marker-less bundle falls back to the package version, never throws
  fs.writeFileSync(bundle, 'no marker here');
  ok(dm._expectedVersion() === '1.1.1', 'marker-less bundle falls back to the package version');
  fs.rmSync(bundle);
  ok(dm._expectedVersion() === '1.1.1', 'missing bundle never throws');

  // the loop breaker is a pure counter decision — model the gate exactly as
  // written in client.js so the bound cannot silently regress
  const gate = (reported, expected, tries) => {
    if (reported !== expected && tries > 2) return 'give-up';
    if (reported !== expected) return 'upgrade';
    return 'ok';
  };
  ok(gate('2.284.3', '2.329.0', 0) === 'upgrade', 'first mismatch upgrades');
  ok(gate('2.284.3', '2.329.0', 2) === 'upgrade', 'attempts 1-3 upgrade');
  ok(gate('2.284.3', '2.329.0', 3) === 'give-up', 'after 3 failed attempts it GIVES UP (bounded, never spins)');
  ok(gate('2.329.0', '2.329.0', 9) === 'ok', 'a matching daemon is accepted regardless of past attempts');

  // the incident's exact shape: bundle 2.329.0 shipped by a 2.322.0 server —
  // with the old comparison this NEVER converges even on a healthy daemon
  const incidentBundle = path.join(tmp, 'b2.js');
  fs.writeFileSync(incidentBundle, 'module.exports = { VERSION: "2.329.0" };\n');
  const dm2 = new DeviceManager({ dataDir: tmp, bundlePath: incidentBundle, version: '2.322.0', log: () => {} });
  ok(gate('2.329.0', dm2._expectedVersion(), 0) === 'ok',
    'INCIDENT SHAPE: a daemon running the shipped bundle is accepted by an older server (was: infinite upgrade loop)');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

// ── verify-r1 C1 (2026-09-28): THE LEDGER — the breaker's count must outlive the DeviceManager instance, because the
// dial path REBUILDS the instance on every fresh stream (measured on a real daemon: 180 upgrades in 45 s once the
// handshake ran on every dial-in). A fake daemon over the REAL Mux that never moves its reported version; four
// "dial-ins", each a fresh DeviceManager the way deviceForDial rebuilds one; ONE ledger shared ⇒ ≤ 3 upgrades and
// the fourth link is KEPT. Control: the same four without a ledger ⇒ four upgrades (the pre-fix shape). ──
console.log('— the ledger across rebuilt instances (a fake never-converging daemon over the real Mux) —');
{
  const net = await import('node:net');
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
  const { create } = require('../src/server/dial-pairing.js');
  const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-upg-ledger-'));
  const bundle = path.join(t2, 'agentd.js');
  // the marker PAST 400 000 bytes — where the real bundle has it (byte 1 076 247 of 1.6 MB); the reader must find it
  fs.writeFileSync(bundle, '/*' + 'x'.repeat(450000) + '*/\nmodule.exports = { VERSION: "9.9.9" };\n');
  // lane device-bundle-signing (design q-042 D2): a hub pushes only the SIGNED release to another machine — the fake bundle
  // carries its release manifest (a throwaway key: the hub checks the manifest names these bytes; the device verifies)
  { const SIG = require('../src/agentd-signature.js'); const crypto = require('node:crypto'); const k = SIG.generateKeyPair({ crypto }); fs.writeFileSync(path.join(t2, 'agentd.manifest.json'), JSON.stringify(SIG.sign(k.privateKeyPem, fs.readFileSync(bundle), '9.9.9', { crypto }))); }
  let upgrades = 0; const upgradeVersions = []; let helloVersion = '0.0.1';
  const srv = net.createServer((sock) => {
    let expect = 0, got = 0;
    const mux = new Mux(sock, {
      onControl: (m) => {
        if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: helloVersion, capabilities: [], platform: 'win32' });
        if (m.op === 'upgrade') { upgrades++; upgradeVersions.push(m.version); expect = m.size; got = 0; }
      },
      onData: (chan, buf) => { got += buf.length; mux.credit(chan, buf.length); if (expect && got >= expect) { mux.control({ op: 'upgrade-done' }); expect = 0; setTimeout(() => sock.destroy(), 50); } },
      onDead: () => {},
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const port = srv.address().port;
  const dialIn = () => new Promise((res, rej) => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => res(s)); s.on('error', rej); });
  const run = async (ledger, tag, { DM = DeviceManager, hooks = {} } = {}) => {
    upgrades = 0; upgradeVersions.length = 0;
    const outcomes = [];
    for (let i = 0; i < 4; i++) {
      const stream = await dialIn();
      let live = stream;
      // an upgrading instance's link ENDS (the fake daemon destroys it after upgrade-done) — `pending` is judged on
      // that close, the 1.5 s cap is only the never-closes guard (a fixed 1.5 s wait × 7 instances was 10.5 s)
      const ended = new Promise((res) => stream.on('close', () => { live = null; setTimeout(() => res('pending'), 30); }));
      const dm = new DM({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {}, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => live }, ...(ledger ? { upgradeLedger: ledger } : {}), ...hooks });
      const r = await Promise.race([dm.connect().then(() => 'connected'), ended, new Promise((res) => setTimeout(() => res('pending'), 1500))]);
      outcomes.push(r);
      dm.stop(); // deviceForDial's stale-stream rebuild: the next dial-in gets a NEW instance
      try { stream.destroy(); } catch { }
    }
    return { upgrades, outcomes, versions: [...upgradeVersions] };
  };
  const ledger = create({ rootDir: t2, AGENTD_DIR: t2, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null }).upgradeLedgerFor('devL');
  const withLedger = await run(ledger, 'ledger');
  ok(withLedger.upgrades === 3 && withLedger.outcomes[3] === 'connected', `WITH the per-device ledger four rebuilt instances make 3 upgrade attempts, then the fourth link is KEPT (${JSON.stringify(withLedger)})`);
  ok(verdictOf(withLedger.versions.every((v) => v === '9.9.9')), `the upgrade op names the BUNDLE's version (9.9.9 — what the re-exec'd daemon will report), never the package's 1.1.1 (${JSON.stringify(withLedger.versions)})`);
  const control = await run(null, 'noledger');
  ok(control.upgrades === 4, `CONTROL: the same four instances WITHOUT a ledger upgrade four times — the unbounded pre-fix shape (${control.upgrades})`);
  // the marker past 400 000 bytes is what `expected` reads (the whole file), so 9.9.9 — not the package version
  const dmv = new DeviceManager({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {} });
  ok(dmv._expectedVersion() === '9.9.9', 'the marker is found wherever esbuild put it (past the first 400 000 bytes)');
  // device-update unit 1 (主开发 r14718 / r14730): the dial road's ledger is THE ONE try ledger (device-upgrade-watch ledgerFor,
  // 'dev:<id>'), mirrored through the watch's door; a rebuilt bundle starts over; the release's 10-minute decay is GONE
  const doorEvents = [];
  const DP2 = create({ rootDir: t2, AGENTD_DIR: t2, agentdHostToken: () => 'x', getHosts: () => ({ onAgentUpgrade: (ev, f) => { doorEvents.push([ev, f]); return null; } }), getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null });
  const L2 = DP2.upgradeLedgerFor('devD');
  L2.set('9.9.9', { tries: 3, gaveUp: true, final: true });
  ok(L2.get('9.9.9')?.gaveUp === true && L2.get('9.9.10') === null, 'the ledger answers for ITS bundle version only (a rebuilt bundle starts over)');
  ok(DP2.UPGRADE_RETRY_AFTER_MS === undefined && L2.get('9.9.9')?.final === true, 'the release\'s 10-minute decay is GONE: three fresh tries every ten minutes at a next hello are no more — a version given up stays given up');
  ok(doorEvents.some(([ev, f]) => ev === 'tries-set' && f.key === 'dev:devD' && f.rec.expected === '9.9.9' && f.rec.tries === 3 && f.rec.final === true), 'the record is MIRRORED through the watch\'s door (tries-set, keyed dev:<id>) — a hub restart keeps it', doorEvents.map(([ev]) => ev));
  // WIRING PIN (feedback: a pure fix whose call site is not staged is dead for 24 versions): deviceForDial builds
  // its DeviceManager WITH the per-device ledger, and the loop breaker reads through the ledger accessors
  const dpSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/server/dial-pairing.js'), 'utf8');
  const clSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/agentd/client.js'), 'utf8');
  ok(verdictOf(/upgradeLedger: upgradeLedgerFor\(deviceId\)/.test(dpSrc)), 'WIRING: deviceForDial constructs its DeviceManager with upgradeLedgerFor(deviceId)');
  ok(gateOf(/const led = this\._ledgerRead\(expected\);/.test(clSrc)) && verdictOf(/led\.tries \+= 1; this\._ledgerWrite\(expected, led\);/.test(clSrc)), 'WIRING: the hello-ack loop breaker counts through _ledgerRead / _ledgerWrite (never the bare instance field)');
  ok(verdictOf(/op: 'upgrade', version: this\._expectedVersion\(\)/.test(clSrc)), 'WIRING: the upgrade op carries _expectedVersion() (the bundle\'s), not this._version');
  // ── lane device-upgrade-stuck: THE DOOR — the give-up reaches `onUpgradeStuck` ONCE with (from, to, {platform, capabilities});
  // a hello AT the expected version reaches `onVersionMatch`; a daemon that could not land says so (`upgrade-failed`) ──
  {
    const stuckCalls = [], matchCalls = [];
    const hooks = { onUpgradeStuck: (f, t, i) => stuckCalls.push([f, t, i]), onVersionMatch: (v) => matchCalls.push(v) };
    const L = create({ rootDir: t2, AGENTD_DIR: t2, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null }).upgradeLedgerFor('devHook');
    const r1 = await run(L, 'hook', { hooks });
    ok(r1.upgrades === 3 && stuckCalls.length === 1 && stuckCalls[0][0] === '0.0.1' && stuckCalls[0][1] === '9.9.9' && stuckCalls[0][2].platform === 'win32' && verdictOf(Array.isArray(stuckCalls[0][2].capabilities)), `DUS-H1: the loop breaker's give-up calls onUpgradeStuck exactly once with (from, to, the hello's platform + capabilities) (${JSON.stringify(stuckCalls)})`);
    helloVersion = '9.9.9';
    const r2 = await run(null, 'match', { hooks });
    ok(r2.upgrades === 0 && matchCalls.length === 4 && gateOf(matchCalls.every((v) => v === '9.9.9')) && stuckCalls.length === 1, `DUS-H2: a hello AT the expected version calls onVersionMatch (the watch resolves its item) and never onUpgradeStuck (${JSON.stringify(matchCalls)})`);
    helloVersion = '0.0.1';
    const fm = { onControl: () => {}, data: () => {}, control: (m) => { if (m.op === 'upgrade') setTimeout(() => fm.onControl({ op: 'upgrade-failed', version: m.version, error: 'EPERM: operation not permitted, rename' }), 5); } };
    // "NOW" is the daemon's own answer ending the attempt (lane wall-clock-ratchet-down: `< 2000 ms` judged the machine):
    // the rejection carries its reason — the 30 s timer's ends `upgrade timeout` (the CONTROL below); the ms are information
    const t0 = Date.now();
    const u = await new DeviceManager({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {} })._upgrade(fm).then(() => 'done', (e) => e.message);
    ok(gateOf(/could not land the upgrade — EPERM: operation not permitted, rename/.test(u)) && u !== 'upgrade timeout', `DUS-H3: a daemon's \`upgrade-failed\` ends the attempt NOW with its reason — never a silent 30 s timeout (${u}, ${Date.now() - t0} ms)`);
    // CONTROL: the `upgrade-failed` branch removed (device-update unit 1: the landing bound handed in at 300 ms so the control is
    // quick) — the attempt ends on the BOUND, landing-silent, with no reason of the device's: DUS-H3 goes red
    {
      const c0 = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/agentd/client.js'), 'utf8');
      const cm = c0.replace("        else if (msg.op === 'upgrade-failed') {", "        else if (false) {");
      ok(cm !== c0 && gateOf(cm.includes('else if (false) {')), '(control) the patch applies');
      const DMf = mutantCopies('upgloopf', path.join(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/agentd/client.js', cm, 'nofailop').DeviceManager;
      const fm2 = { onControl: () => {}, data: () => {}, control: (m) => { if (m.op === 'upgrade') setTimeout(() => fm2.onControl({ op: 'upgrade-failed', version: m.version, error: 'EPERM: x' }), 5); } };
      const u2 = await new DMf({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {}, upgradeBounds: { landingMs: 300, tickMs: 20 } })._upgrade(fm2).then(() => 'done', (e) => e.code);
      ok(u2 === 'landing-silent', `CONTROL: without the branch the device's reason is lost and the attempt ends only on the landing bound — DUS-H3 goes red (${u2})`);
    }
    // CONTROL: the hook never assigned (the pre-fix constructor) — DUS-H1 goes red
    const clSrc0 = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/agentd/client.js'), 'utf8');
    const clMut = clSrc0.replace("this._onUpgradeStuck = typeof onUpgradeStuck === 'function' ? onUpgradeStuck : null;", 'this._onUpgradeStuck = null;');
    ok(clMut !== clSrc0, '(control) the patch applies');
    const MC = mutantCopies('upgloop', path.join(path.dirname(new URL(import.meta.url).pathname), '..'));
    const DMm = MC.load('src/agentd/client.js', clMut, 'nohook').DeviceManager;
    const before = stuckCalls.length;
    const L3 = create({ rootDir: t2, AGENTD_DIR: t2, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null }).upgradeLedgerFor('devHookMut');
    const r3 = await run(L3, 'hookmut', { DM: DMm, hooks });
    ok(r3.upgrades === 3 && stuckCalls.length === before, `CONTROL: a DeviceManager that never assigns the hook gives up in silence — DUS-H1 goes red (${stuckCalls.length - before} calls)`);
    const dpSrc2 = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/server/dial-pairing.js'), 'utf8');
    const hoSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/hosts.js'), 'utf8');
    const svSrc = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../server.js'), 'utf8');
    ok(gateOf(/onUpgradeStuck: \(from, to, info\) => \{ const h = hosts\.findByDeviceId\(deviceId\); hosts\.onAgentUpgrade\?\.\('stuck'/.test(dpSrc2)) && gateOf(/onUpgradeStuck: \(from, to, info\) => this\.onAgentUpgrade\?\.\('stuck'/.test(hoSrc)) && gateOf(/onUpgradeStuck: \(from, to, info\) => hosts\.onAgentUpgrade\?\.\('stuck', \{ \.\.\.\(info \|\| \{\}\), hostKey: 'local'/.test(svSrc)) && verdictOf(/hosts\.onAgentUpgrade = \(event, facts\) => deviceUpgradeWatch\.onAgentUpgrade\(event, facts\);/.test(svSrc)), 'WIRING: dial, ssh and the local daemon pass the SAME door (hosts.onAgentUpgrade → the watch)');
    ok(verdictOf(/console\.log\('\[device-dial\]', JSON\.stringify\(String\(deviceId\)\)/.test(dpSrc2)), 'WIRING: a dial device\'s upgrade lines NAME the device (two devices read as one machine\'s "two versions")');
  }
  srv.close();
  fs.rmSync(t2, { recursive: true, force: true });
}
// ── device-update unit 1 (主开发 r14718 / r14724 / r14730): THE BOUNDS BY PROGRESS in place of the one 30 s timer, THE MARKS from the
// first silence or loss, THE REASON (a closed code word and the bytes, ONE journal line by the machine's key), THE ONE LEDGER (kept
// across a restart through the watch's door; the ssh road's too), and THE AUDIT through each road's REAL construction. Every stand-in is
// a closed world: a device over the real Mux that plays only the upgrade's receive (its credits, its answer); a stand-in clock. ──
console.log('— device-update unit 1: the bounds by progress, the marks, the reason, the one ledger, the audit —');
{
  const net = await import('node:net');
  const { Worker } = await import('node:worker_threads');
  const crypto = require('node:crypto');
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js');
  const SIG = require('../src/agentd-signature.js');
  const { create } = require('../src/server/dial-pairing.js');
  const REPO = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
  const CL = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
  const MC = mutantCopies('upgu1', REPO);
  const patchOf = (src, from, to) => { const n = src.split(from).length - 1; if (n !== 1) throw new Error(`the anchor is found ${n} times: ${from.slice(0, 80)}`); return src.split(from).join(to); };
  const copyOf = (from, to, tag) => MC.load('src/agentd/client.js', patchOf(CL, from, to), tag).DeviceManager;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(10); } return false; };
  const t3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-upg-u1-'));
  const KEY = SIG.generateKeyPair({ crypto });
  const signedBundle = (file, bytes, ver = '9.9.9') => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, '/*' + 'x'.repeat(bytes) + '*/\nmodule.exports = { VERSION: "' + ver + '" };\n'); fs.writeFileSync(file.replace(/\.js$/, '') + '.manifest.json', JSON.stringify(SIG.sign(KEY.privateKeyPem, fs.readFileSync(file), ver, { crypto }))); return file; };
  const BIG = signedBundle(path.join(t3, 'big', 'agentd.js'), 450000);     // past the 256 KiB window: the Mux queues, each credit moves it
  const SMALL = signedBundle(path.join(t3, 'small', 'agentd.js'), 100000); // inside the window: every byte goes at once
  const SIZE_BIG = fs.statSync(BIG).size, SIZE_SMALL = fs.statSync(SMALL).size;
  const B = { stallMs: 250, landingMs: 250, helloCeilingMs: 1200, linkCeilingMs: 1200, tickMs: 20 };   // the bounds scaled down (a credit gap of 100 ms is under half the stall)
  const dsrv = net.createServer();
  try {
    // THE DEVICE STAND-IN for the bounds: one socket, the upgrade's receive alone — each slice credited `creditEveryMs` after the one
    // before (never past `creditUpTo`), the link dropped after `dropAfter` bytes; once every byte is credited, its answer
    const deviceOn = ({ creditEveryMs = 0, creditUpTo = Infinity, answer = 'done', dropAfter = 0 } = {}) => new Promise((res) => {
      const srv = net.createServer((sock) => {
        let size = 0, got = 0, credited = 0, busy = false, stopped = false; const owed = [];
        const say = () => { if (answer === 'done') mux.control({ op: 'upgrade-done' }); else if (answer === 'uncoded') mux.control({ op: 'upgrade-failed', error: 'EIO: i/o error, fsync' }); else if (answer === 'coded') mux.control({ op: 'upgrade-failed', code: 'bundle-not-synced', error: 'bundle-not-synced: not on disk' }); };
        const pump = (chan) => {
          if (busy || stopped || !owed.length) return;
          const n = owed.shift();
          if (credited + n > creditUpTo) { stopped = true; owed.length = 0; return; }   // it takes no more: no credit, no answer
          const give = () => { busy = false; credited += n; mux.credit(chan, n); if (size && credited >= size) say(); pump(chan); };
          if (creditEveryMs) { busy = true; setTimeout(give, creditEveryMs); } else give();
        };
        const mux = new Mux(sock, {
          onControl: (m) => { if (m.op === 'upgrade') size = m.size; },
          onData: (chan, buf) => { got += buf.length; if (dropAfter && got >= dropAfter) { sock.destroy(); return; } owed.push(buf.length); pump(chan); },
          onDead: () => { },
        });
      });
      srv.listen(0, '127.0.0.1', () => res(srv));
    });
    const linkTo = async (port) => { const sock = net.connect(port, '127.0.0.1'); await new Promise((r) => sock.on('connect', r)); return new Mux(sock, { onControl: () => { }, onData: () => { }, onDead: () => { } }); };
    const pushTo = async (DM, bundle, dev, { bounds = B } = {}) => {
      const srv = await deviceOn(dev), mux = await linkTo(srv.address().port);
      const dm = new DM({ dataDir: t3, bundlePath: bundle, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null }, upgradeBounds: bounds });
      const t0 = Date.now();
      const r = await dm._upgrade(mux, { from: '0.0.1' }).then(() => ({ ok: true }), (e) => ({ ok: false, code: e.code, bytes: e.bytes, size: e.size }));
      r.ms = Date.now() - t0;
      try { mux.destroy(); } catch { } srv.close();
      return r;
    };
    const STALL_LINE = '        if (now - movedAt >= B.stallMs) failWith(';
    const LANDING_LINE = '        if (allAt != null) { if (now - allAt >= B.landingMs) failWith(';
    const LOOK_LINE = 'looking = true; setImmediate(() => { looking = false; judge(); });';
    // ① A DEVICE THAT TAKES THE BUNDLE SLOWLY BUT MOVES (one slice every 100 ms: the whole push far past the stall bound's span) LANDS
    const slow = await pushTo(DeviceManager, BIG, { creditEveryMs: 100 });
    ok(slow.ok === true && slow.ms > 2 * B.stallMs, `① a device that takes the bundle slowly but MOVES lands — the stall bound counts from the LAST credit, never from the start (${JSON.stringify(slow)})`);
    const slowR = await pushTo(copyOf(STALL_LINE, '        if (now - t0 >= B.stallMs) failWith(', 'from-start'), BIG, { creditEveryMs: 100 });
    ok(slowR.ok === false && slowR.code === 'transfer-stalled', `RED (one wall clock: the bound judged from the start, the release's shape): the same moving push is ENDED (${JSON.stringify(slowR)})`);
    // ② CREDITS STOP after two slices: transfer-stalled, with the bytes the device took
    const stop = await pushTo(DeviceManager, BIG, { creditUpTo: 131072 });
    ok(stop.ok === false && stop.code === 'transfer-stalled' && stop.bytes === 131072 && stop.size === SIZE_BIG && stop.ms < B.linkCeilingMs, `② the device stops taking: transfer-stalled, «${stop.bytes} of ${stop.size} bytes» — the bytes it took, read from the Mux's own send state (${JSON.stringify(stop)})`);
    const stopR = await pushTo(copyOf(STALL_LINE, '        if (false) failWith(', 'no-stall'), BIG, { creditUpTo: 131072 }, { bounds: { ...B, linkCeilingMs: 600 } });
    ok(stopR.ok === false && stopR.code === 'try-ceiling', `RED (no stall bound): the stalled push holds on until the try's ceiling (${JSON.stringify(stopR)})`);
    // ③ EVERY BYTE TAKEN, NO ANSWER: landing-silent, every byte named
    const mute = await pushTo(DeviceManager, SMALL, { answer: 'none' });
    ok(mute.ok === false && mute.code === 'landing-silent' && mute.bytes === SIZE_SMALL && mute.size === SIZE_SMALL, `③ every byte taken, no answer: landing-silent, «${mute.bytes} of ${mute.size} bytes» (${JSON.stringify(mute)})`);
    const muteR = await pushTo(copyOf(LANDING_LINE, '        if (allAt != null) { if (false) failWith(', 'no-landing'), SMALL, { answer: 'none' }, { bounds: { ...B, linkCeilingMs: 600 } });
    ok(muteR.ok === false && muteR.code === 'try-ceiling', `RED (no landing bound): the silent landing holds on until the try's ceiling (${JSON.stringify(muteR)})`);
    // ④ THE LINK ENDS during the push: link-lost AT ONCE (the release waited out its timer)
    const lost = await pushTo(DeviceManager, BIG, { dropAfter: 65536 });
    ok(lost.ok === false && lost.code === 'link-lost' && lost.ms < B.stallMs && lost.bytes < lost.size, `④ the link ends mid-push: link-lost at once (${JSON.stringify(lost)})`);
    // ⑤ THE DEVICE's OWN END: an answer with no code is landing-error (the spaced kind); a coded one keeps its own word
    const unc = await pushTo(DeviceManager, SMALL, { answer: 'uncoded' }), cod = await pushTo(DeviceManager, SMALL, { answer: 'coded' });
    ok(unc.code === 'landing-error' && cod.code === 'bundle-not-synced', `⑤ the device's answer with no code: landing-error; with one: its own word (${unc.code}, ${cod.code})`);
    // ⑥ THE HUB's LOOP HELD during the push while the device (its own thread) takes every byte and answers: it LANDS
    const WORKER = "const { parentPort, workerData } = require('worker_threads'); const net = require('net'); const { Mux } = require(workerData.mux);\n" +
      "const srv = net.createServer((sock) => { let size = 0, got = 0; const mux = new Mux(sock, { onControl: (m) => { if (m.op === 'upgrade') size = m.size; }, onData: (chan, buf) => { got += buf.length; mux.credit(chan, buf.length); if (size && got >= size) mux.control({ op: 'upgrade-done' }); }, onDead: () => {} }); });\n" +
      "srv.listen(0, '127.0.0.1', () => parentPort.postMessage(srv.address().port));\n";
    const heldPush = async (DM) => {
      const w = new Worker(WORKER, { eval: true, workerData: { mux: path.join(REPO, 'src/agentd/mux.js') } });
      try {
        const port = await new Promise((r, j) => { w.once('message', r); w.once('error', j); });
        const mux = await linkTo(port);
        const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null }, upgradeBounds: B });
        const p = dm._upgrade(mux, { from: '0.0.1' }).then(() => ({ ok: true }), (e) => ({ ok: false, code: e.code }));
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3 * B.landingMs);   // the hub's loop HELD past every bound, right after its send
        const r = await p; try { mux.destroy(); } catch { }
        return r;
      } finally { await w.terminate(); }
    };
    const held = await heldPush(DeviceManager);
    ok(held.ok === true, `⑥ the hub's loop HELD past every bound while the device took the bundle and answered: each look reads the socket FIRST (its turn after the poll) — it LANDS (${JSON.stringify(held)})`);
    const heldR = await heldPush(copyOf(LOOK_LINE, 'judge();', 'no-look'));
    ok(heldR.ok === false, `RED (the bound judged in the timer's own turn, before the socket is read — the release's timer fired first): the landed push is ENDED (${JSON.stringify(heldR)})`);

    // ⑦–⑫ THE MARKS by a stand-in clock, through the HELLO: a fake daemon at the OLD version over the real Mux that takes every byte of an
    // upgrade and says nothing (landing-silent under the bounds above)
    let pushes = 0;
    dsrv.on('connection', (sock) => {
      const mux = new Mux(sock, {
        onControl: (m) => { if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: '0.0.1', capabilities: [], platform: 'win32' }); if (m.op === 'upgrade') pushes++; },
        onData: (chan, buf) => { mux.credit(chan, buf.length); },
        onDead: () => { },
      });
    });
    await new Promise((r) => dsrv.listen(0, '127.0.0.1', r));
    let clock = 5000000; const timers = [];
    const C = { now: () => clock, setTimeout: (fn, ms) => { const t = { fn, ms, unref() { } }; timers.push(t); return t; }, clearTimeout: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); } };
    const journal = [];
    const DPm = create({ rootDir: t3, AGENTD_DIR: t3, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null });
    const dialIn = async (key, DM = DeviceManager) => {
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      let live = s; const closed = new Promise((res) => s.on('close', () => { live = null; setTimeout(() => res('pending'), 30); }));
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => live }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: B, upgradeClock: C });
      const r = await Promise.race([dm.connect().then(() => 'connected'), closed, sleep(3000).then(() => 'pending')]);
      return { dm, r };
    };
    const L = DPm.upgradeLedgerFor('devM');
    // ⑦ THE FIRST SILENCE puts the version in the marks: ONE try at a hello, said in ONE journal line by the machine's key
    const a = await dialIn('devM'); a.dm.stop();
    const l1 = L.get('9.9.9') || {};
    ok(pushes === 1 && l1.spaced === true && l1.mark === 0 && l1.tries === 1 && l1.code === 'landing-silent' && l1.nextAt === clock + 120000, `⑦ the FIRST silence puts the version in the marks (mark 1 in 2 min), after ONE try`, l1);
    ok(journal.some((l) => /^\[agentd\] update try 1 to 9\.9\.9 of machine dev:devM: landing-silent after \d+ of \d+ bytes — the next try at mark 1 of 5, in 2 min/.test(l)) && !journal.some((l) => /127\.0\.0\.1|Error:/.test(l)), `the REASON: ONE journal line — the machine by its key, the closed word, the bytes; no address, no error's message (${journal[journal.length - 1]})`);
    const b = await dialIn('devM');
    ok(pushes === 1 && b.r === 'connected' && timers.length === 1 && timers[0].ms === 120000, `⑧ a hello BEFORE mark 1 is due opens the link WITHOUT a push (a person waits behind ONE try an update), mark 1 armed on it (${JSON.stringify({ pushes, r: b.r, timers: timers.map((t) => t.ms) })})`);
    // ⑨ mark 1 on an IDLE link: the try goes over it (counted), ends landing-silent, the next mark (15 min); its link is dropped
    clock += 120000; timers.shift().fn();
    const moved = await waitFor(() => (L.get('9.9.9') || {}).mark === 1);
    const l2 = L.get('9.9.9') || {}; b.dm.stop();
    ok(moved && pushes === 2 && l2.tries === 2 && l2.nextAt === clock + 15 * 60000, `⑨ mark 1 on an idle link: the try goes OVER the open link (counted), ends landing-silent, the version moves to mark 2 in 15 min`, l2);
    // ⑩ RED (the mark never armed): after its first silence the kept link is never tried again
    const NOARM = copyOf('            if (armMark) this._armMark(expected, this._conn);\n', '', 'no-arm');
    const n1 = await dialIn('devN', NOARM); n1.dm.stop();
    const before = timers.length, n2 = await dialIn('devN', NOARM);
    ok(n2.r === 'connected' && timers.length === before, `RED (no mark armed): after its first silence the kept link is NEVER tried again (${timers.length - before} armed)`);
    n2.dm.stop();
    // ⑪ a mark on a link that HOLDS A LIVE SESSION: no try (the strict reading); the try goes at the first hello after the mark is due
    const c = await dialIn('devM');
    const mk2 = timers[timers.length - 1];
    c.dm._conn.sessions.set(99, { onExit() { } });   // a person's live terminal on that link
    clock += 15 * 60000; timers.splice(timers.indexOf(mk2), 1); mk2.fn();
    await sleep(60);
    ok(c.r === 'connected' && pushes === 2 && journal.some((l) => /its mark came while its link holds a live session/.test(l)), `⑪ mark 2 came while the link holds a live session: NO try (nothing of a person's ends) — said in the journal`);
    c.dm._conn.sessions.clear(); c.dm.stop();
    const d = await dialIn('devM'); d.dm.stop();
    ok(pushes === 3 && (L.get('9.9.9') || {}).mark === 2, `a machine whose link is never idle: ITS TRIES ARE ITS HELLOS — the first hello after the due mark pushes, before the ok`, L.get('9.9.9'));
    // ⑫ THE FIFTH MARK's failure gives the version up: the next hello opens the link with no push and no mark
    L.set('9.9.9', { ...L.get('9.9.9'), mark: 4, nextAt: clock });
    const e5 = await dialIn('devM'); e5.dm.stop();
    const lf = L.get('9.9.9') || {}, tb = timers.length;
    const f = await dialIn('devM');
    ok(pushes === 4 && lf.final === true && f.r === 'connected' && timers.length === tb, `⑫ the FIFTH mark's failure gives the version up: the next hello opens the link with no push and no mark (never without end)`, lf);
    f.dm.stop();
    // ⑬ EACH END's ROAD (the codes table): the spaced kind enters the marks at its first failure; every other end keeps the release's
    // three; a signature refusal is never pushed again
    const roadOf = (code, tries) => {
      const k = `road-${code}-${tries}`, Lr = DPm.upgradeLedgerFor(k);
      const dm = new DeviceManager({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:' + k, upgradeLedger: Lr, upgradeClock: C });
      Lr.set('9.9.9', { tries, gaveUp: false, spaced: false, mark: 0, nextAt: 0, code: 'pushing', pushId: 'a1b2c3d4', final: false });
      dm._tryFailed(Object.assign(new Error(code), { code }), { from: '0.0.1', expected: '9.9.9', info: { platform: 'win32', capabilities: [] }, pushId: 'a1b2c3d4' });
      return Lr.get('9.9.9') || {};
    };
    const spacedRoads = ['transfer-stalled', 'landing-silent', 'try-ceiling', 'link-lost', 'landing-error'].map((x) => [x, roadOf(x, 1)]);
    const nc1 = roadOf('not-converged', 1), nc3 = roadOf('not-converged', 3), bs3 = roadOf('bundle-not-synced', 3), sig = roadOf('bad-signature', 1);
    ok(spacedRoads.every(([, r]) => r.spaced === true && r.final === false && r.mark === 0) && nc1.spaced === false && nc1.final === false && nc3.final === true && bs3.final === true && sig.final === true,
      '⑬ the spaced kind (transfer-stalled, landing-silent, try-ceiling, link-lost, landing-error) enters the marks at its FIRST failure; not-converged and a coded refusal keep the release\'s three (the third gives up); a signature refusal is never pushed again', { spacedRoads, nc1, nc3, bs3, sig });
    // ⑬b round 378's MUST 2 (主开发 r14735): A TRY COUNTED AT ITS START AND NEVER JUDGED — a hub that dies in the middle of a push leaves
    // its record at «pushing». The next life's hello judges it FIRST, as a lost link: a restart loop never turns into a loop of pushes.
    // The crash stands in: a manager whose push is in flight loses its judges (nothing of it is written again), then it stops.
    const crashIn = async (key, DM) => {
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      const before = pushes;
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: { ...B, landingMs: 5000, stallMs: 5000 }, upgradeClock: C });
      const conn = dm.connect().then(() => 'open', () => 'failed');
      const end = await Promise.race([conn, waitFor(() => pushes > before, 1500).then((p) => (p ? 'pushed' : 'none'))]);
      if (end === 'pushed') { dm._tryFailed = () => { }; dm._refused = () => { }; dm._tryDone = () => { }; }   // the hub DIES: nothing of this try is judged
      dm.stop(); try { s.destroy(); } catch { }
      await Promise.race([conn, sleep(200)]);
      return end === 'pushed';
    };
    const NOJUDGE = copyOf("            if (msg.daemonVersion !== expected && led.code === 'pushing') {", "            if (false) {", 'no-judge');
    const threeLives = async (key, DM) => {
      const p0 = pushes;
      for (let i = 0; i < 3; i++) await crashIn(key, DM);
      const after = await dialIn(key, DM); after.dm.stop();
      return { pushes: pushes - p0, rec: DPm.upgradeLedgerFor(key).get('9.9.9') || {} };
    };
    const lives = await threeLives('devS', DeviceManager);
    ok(lives.pushes === 1 && lives.rec.spaced === true && lives.rec.final === false && lives.rec.code === 'link-lost', `⑬b three hub restarts in the middle of first tries: ONE push — the second life's hello judges the first try as a lost link (the marks), nothing is pushed again before its mark (${JSON.stringify(lives)})`);
    const livesR = await threeLives('devSR', NOJUDGE);
    ok(livesR.pushes === 3 && livesR.rec.final === true, `RED (no judge of an unjudged try): three restarts push three times, spend the three tries with nothing judged, and give the version up for good (${JSON.stringify(livesR)})`);
    const midMark = async (key, DM) => {
      DPm.upgradeLedgerFor(key).set('9.9.9', { tries: 4, gaveUp: true, spaced: true, mark: 1, nextAt: clock - 1, code: 'pushing', pushId: 'feed0001' });   // a spaced try in flight when the hub died
      const p0 = pushes, x = await dialIn(key, DM); x.dm.stop();
      return { pushes: pushes - p0, rec: DPm.upgradeLedgerFor(key).get('9.9.9') || {} };
    };
    const mm = await midMark('devT', DeviceManager), mmR = await midMark('devTR', NOJUDGE);
    ok(mm.pushes === 0 && mm.rec.mark === 2 && mm.rec.code === 'link-lost' && mm.rec.nextAt === clock + 60 * 60000, `a restart in the middle of a SPACED try: the hello judges it (mark 2, in 1 h) and pushes nothing (${JSON.stringify(mm)})`);
    ok(mmR.pushes === 1, `RED (no judge): the same mark, still due, is pushed again at every start (${JSON.stringify(mmR)})`);
    // ⑬c round 378's MUST 1 (r14735): A MARK's PUSH HOLDS ITS LINK — a session asked during that push lands on the link that FOLLOWS it
    // and lives (the failed try drops the pushing link; the device dials again)
    const holdLeg = async (key, DM) => {
      let cur = null, redial = true;
      const open = async () => { const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r)); s.on('close', () => { if (cur === s) cur = null; if (redial) setTimeout(() => { open().catch(() => { }); }, 20); }); cur = s; };
      await open();
      DPm.upgradeLedgerFor(key).set('9.9.9', { tries: 1, spaced: true, mark: 0, nextAt: clock + 120000, code: 'landing-silent' });
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => cur }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: B, upgradeClock: C });
      const first = await dm.connect();
      const mk = timers[timers.length - 1]; timers.splice(timers.indexOf(mk), 1);
      clock += 120000; mk.fn();   // the mark: the push goes over the idle link
      const asked = await Promise.race([dm.connect(), sleep(4000).then(() => null)]);   // a person's session asks for the link meanwhile
      await sleep(100);
      const lives = !!asked && dm._conn === asked && !asked.mux._dead;
      redial = false; dm.stop(); try { cur && cur.destroy(); } catch { }
      return { same: asked === first, lives };
    };
    const hl = await holdLeg('devQ', DeviceManager);
    ok(hl.same === false && hl.lives === true, `⑬c a session asked during a mark's push waits, lands on the link that FOLLOWS the push and lives (${JSON.stringify(hl)})`);
    const NOHOLD = copyOf('    while (this._pushing && !(on && on === this._pushing.on)) { try { await this._pushing.done; } catch { } }\n', '', 'no-hold');
    const hlR = await holdLeg('devQR', NOHOLD);
    ok(hlR.same === true, `RED (no hold): the session lands on the PUSHING link, which the failed try then drops (${JSON.stringify(hlR)})`);
    // ⑭ THE LEDGER HOLDS ACROSS A RESTART: a fresh module (its memory empty) reads the record its store kept
    const store = new Map(), S = { get: (k) => store.get(k), set: (k, r) => store.set(k, r) };
    const W = require('../src/server/device-upgrade-watch.js');
    W.ledgerFor('dev:devP', { store: S }).set('9.9.9', { tries: 2, spaced: true, mark: 1, nextAt: 77, code: 'try-ceiling' });
    const W2 = require(MC.write('src/server/device-upgrade-watch.js', fs.readFileSync(path.join(REPO, 'src/server/device-upgrade-watch.js'), 'utf8'), 'restart', { same: true }));
    const back = W2.ledgerFor('dev:devP', { store: S }).get('9.9.9');
    ok(W2 !== W && !!back && back.tries === 2 && back.spaced === true && back.mark === 1 && back.nextAt === 77 && back.code === 'try-ceiling', '⑭ the ONE ledger holds across a restart: a fresh module (its memory empty) reads the record its store kept — a restart loop gets no fresh tries', back);
    const wd = path.join(t3, 'watch'); fs.mkdirSync(wd, { recursive: true });
    const watch = W.create({ dataDir: wd, tickMs: 0, writer: { dirty: () => { }, durable: () => true, owed: () => null } });
    const kept = watch.onAgentUpgrade('tries-set', { key: 'dev:devW', rec: { expected: '9.9.9', tries: 1, spaced: true, code: 'link-lost' } });
    const got = watch.onAgentUpgrade('tries-get', { key: 'dev:devW' });
    ok(kept === true && !!got && got.expected === '9.9.9' && got.code === 'link-lost' && !!watch.tries()['dev:devW'], 'the watch\'s door keeps the record in its own record (tries-set / tries-get, written through its store writer)', got);
    try { watch.stop(); } catch { }
    // ⑮ THE SSH ROAD (hosts._deviceConnect, its REAL construction): THE ONE ledger keyed as its hello key, and a journal of its own; and
    // ⑯ THE AUDIT through each road's REAL construction into the REAL audit file — a push is ONE line there
    const { HostManager } = require('../src/hosts.js');
    const pushOver = (dm) => { const fm = { onControl: () => { }, data: () => true, control: (m) => { if (m.op === 'upgrade') setImmediate(() => fm.onControl({ op: 'upgrade-done' })); } }; return dm._upgrade(fm, { from: '0.0.1' }); };
    const upgradeLines = async (H) => { await H.deviceAudit.whenWritten(); let t = ''; try { t = fs.readFileSync(H.deviceAudit.file, 'utf8'); } catch { } return t.split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.op === 'upgrade'); };
    const stubConnect = async (fn) => { const orig = DeviceManager.prototype.connect; DeviceManager.prototype.connect = async function () { return {}; }; try { return await fn(); } finally { DeviceManager.prototype.connect = orig; } };   // the link stands in: nothing is spawned
    const sshRoad = async (HM, tag) => {
      const dir = path.join(t3, 'ssh-' + tag); fs.mkdirSync(dir, { recursive: true });
      const H = new HM({ dataDir: dir });
      const id = H.add({ name: 'studio', host: 'studio.example', user: 'u' });
      H.agentdDeps = { ensureAgentdOnHost: async () => { }, bundlePath: SMALL, version: '1.1.1', agentdHostToken: () => 'vsht_x' };
      H._armDirtyPush = () => { };
      const dm = await stubConnect(() => H.device(id));
      dm._ledgerWrite('9.9.9', { tries: 1, spaced: true, code: 'link-lost' });
      await pushOver(dm);
      const lines = await upgradeLines(H);
      const kept = W.ledgerFor('host:' + id).get('9.9.9');
      const journals = typeof dm._journal === 'function';
      try { dm.stop(); } catch { }
      return { id, lines, kept, journals };
    };
    const ss = await sshRoad(HostManager, 'real');
    ok(!!ss.kept && ss.kept.tries === 1 && ss.kept.spaced === true && ss.journals, `⑮ the SSH road keeps THE ONE ledger (keyed host:<id>, its hello key) and a journal of its own (its log is silent)`, ss.kept);
    ok(ss.lines.length === 1 && ss.lines[0].hostId === ss.id && ss.lines[0].by === 'system:device-upgrade' && ss.lines[0].ok === true && ss.lines[0].layer === 'code', `⑯ THE AUDIT, ssh road (its REAL construction): a push is ONE line in the REAL audit file, by the machine's row id`, ss.lines);
    const HSRC = fs.readFileSync(path.join(REPO, 'src/hosts.js'), 'utf8');
    const HNA = MC.load('src/hosts.js', patchOf(HSRC, '      onAct: (line) => this.noteAct(id, line), // lane device-act-audit: every act sent over this link = one line of data/device-audit.jsonl\n', ''), 'no-act').HostManager;
    const ssR = await sshRoad(HNA, 'red');
    ok(ssR.lines.length === 0, `RED (the ssh road without its audit writer): the push leaves NO line — the leg above reads the writer's wiring (${ssR.lines.length})`);
    const dialRoad = async (DPM, tag) => {
      const dir = path.join(t3, 'dial-' + tag), data = path.join(dir, 'data'); fs.mkdirSync(path.join(data, 'bin'), { recursive: true }); fs.mkdirSync(path.join(dir, 'agentd'), { recursive: true });
      fs.copyFileSync(SMALL, path.join(data, 'bin', 'vibespace-agentd.js')); fs.copyFileSync(SMALL.replace(/\.js$/, '') + '.manifest.json', path.join(data, 'bin', 'vibespace-agentd.manifest.json'));
      const H = new HostManager({ dataDir: data });
      const DP = DPM.create({ rootDir: dir, AGENTD_DIR: path.join(dir, 'agentd'), agentdHostToken: () => 'vsht_x', getHosts: () => H, getMounts: () => null, getMachineMounts: () => ({ onMachineUnpaired() { } }), getPortForwards: () => ({ onMachineUnpaired() { } }), getExitProxy: () => ({ onMachineUnpaired() { } }) });
      const dev = 'devA' + tag, id = H.add({ name: 'laptop', transport: 'dial', deviceId: dev });
      DP.agentdDials.set(dev, { write: () => true, on: () => { }, destroy: () => { } });
      const dm = await stubConnect(() => DP.deviceForDial(dev));
      await pushOver(dm);
      const lines = await upgradeLines(H);
      try { dm.stop(); } catch { }
      return { id, lines };
    };
    const ds = await dialRoad(require('../src/server/dial-pairing.js'), 'real');
    ok(ds.lines.length === 1 && ds.lines[0].hostId === ds.id && ds.lines[0].by === 'system:device-upgrade' && ds.lines[0].ok === true, `⑯ THE AUDIT, dial road (its REAL construction): a push is ONE line in the REAL audit file, by the machine's row id (never host-dial-<device>)`, ds.lines);
    const DSRC = fs.readFileSync(path.join(REPO, 'src/server/dial-pairing.js'), 'utf8');
    const DNA = MC.load('src/server/dial-pairing.js', patchOf(DSRC, "      onAct: (line) => { const h = hosts.findByDeviceId(deviceId); hosts.noteAct(h ? h.id : 'host-dial-' + deviceId, line); },\n", ''), 'no-act-dial');
    const dsR = await dialRoad(DNA, 'red');
    ok(dsR.lines.length === 0, `RED (the dial road without its audit writer): the push leaves NO line (${dsR.lines.length})`);
  } finally {
    try { dsrv.close(); } catch { }
    fs.rmSync(t3, { recursive: true, force: true });
  }
}
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
