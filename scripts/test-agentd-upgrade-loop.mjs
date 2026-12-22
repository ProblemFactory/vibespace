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
import { anchored } from './scratch.mjs';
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
  // device-update unit 1 (主开发 r14718 / r14730 / r14752): the dial road's record lives in the try ledger (device-upgrade-watch ledgerFor,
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
  // ── lane device-upgrade-stuck: THE DOOR — the give-up reaches `onUpgradeStuck` with (from, to, {platform, capabilities}) at the THIRD
  // failed try; device-update unit 3 (form A, round 396 S5): EVERY later failed try tells it again (the machine's one item re-worded) —
  // this run stops at three, so it is told once, with the try's facts (its count, its road);
  // a hello AT the expected version reaches `onVersionMatch`; a daemon that could not land says so (`upgrade-failed`) ──
  {
    const stuckCalls = [], matchCalls = [];
    const hooks = { onUpgradeStuck: (f, t, i) => stuckCalls.push([f, t, i]), onVersionMatch: (v) => matchCalls.push(v) };
    const L = create({ rootDir: t2, AGENTD_DIR: t2, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null }).upgradeLedgerFor('devHook');
    const r1 = await run(L, 'hook', { hooks });
    ok(r1.upgrades === 3 && stuckCalls.length === 1 && stuckCalls[0][0] === '0.0.1' && stuckCalls[0][1] === '9.9.9' && stuckCalls[0][2].platform === 'win32' && gateOf(Array.isArray(stuckCalls[0][2].capabilities)) && gateOf(stuckCalls[0][2].tries >= 3) && verdictOf(typeof stuckCalls[0][2].road === 'string' && stuckCalls[0][2].road.length > 0), `DUS-H1: the loop breaker's give-up calls onUpgradeStuck at the third failed try — this three-try run tells it once — with (from, to, the hello's platform + capabilities, the try's count and road) (${JSON.stringify(stuckCalls)})`);
    helloVersion = '9.9.9';
    const r2 = await run(null, 'match', { hooks });
    ok(r2.upgrades === 0 && matchCalls.length === 4 && gateOf(matchCalls.every((v) => v === '9.9.9')) && stuckCalls.length === 1, `DUS-H2: a hello AT the expected version calls onVersionMatch (the watch resolves its item) and never onUpgradeStuck (${JSON.stringify(matchCalls)})`);
    helloVersion = '0.0.1';
    const fm = { onControl: () => {}, data: () => {}, control: (m) => { if (m.op === 'upgrade') setTimeout(() => fm.onControl({ op: 'upgrade-failed', version: m.version, error: 'EPERM: operation not permitted, rename' }), 5); } };
    // "NOW" is the daemon's own answer ending the attempt (lane wall-clock-ratchet-down: `< 2000 ms` judged the machine):
    // the rejection carries the device's own words, which no bound of ours can (the CONTROL below); the ms are information
    const t0 = Date.now();
    const u = await new DeviceManager({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {} })._upgrade(fm).then(() => 'done', (e) => e.message);
    const H3 = /could not land the upgrade — EPERM: operation not permitted, rename/;
    ok(gateOf(H3.test(u)), `DUS-H3: a daemon's \`upgrade-failed\` ends the attempt NOW with its reason — never a silent 30 s timeout (${u}, ${Date.now() - t0} ms)`);
    // CONTROL: the `upgrade-failed` branch removed (device-update unit 1: the landing bound handed in at 300 ms so the control is
    // quick) — the attempt ends on the BOUND, landing-silent, with no reason of the device's: DUS-H3 goes red
    {
      const c0 = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), '../src/agentd/client.js'), 'utf8');
      const cm = c0.replace("        else if (msg.op === 'upgrade-failed') {", "        else if (false) {");
      ok(cm !== c0 && gateOf(cm.includes('else if (false) {')), '(control) the patch applies');
      const DMf = mutantCopies('upgloopf', path.join(path.dirname(new URL(import.meta.url).pathname), '..')).load('src/agentd/client.js', cm, 'nofailop').DeviceManager;
      const fm2 = { onControl: () => {}, data: () => {}, control: (m) => { if (m.op === 'upgrade') setTimeout(() => fm2.onControl({ op: 'upgrade-failed', version: m.version, error: 'EPERM: operation not permitted, rename' }), 5); } };
      const u2 = await new DMf({ dataDir: t2, bundlePath: bundle, version: '1.1.1', log: () => {}, upgradeBounds: { landingMs: 300, tickMs: 20 } })._upgrade(fm2).then(() => ({}), (e) => ({ code: e.code, words: e.message }));
      ok(gateOf(u2.code === 'landing-silent') && !H3.test(u2.words), `CONTROL: without the branch the device's reason is lost and the attempt ends only on the landing bound — DUS-H3 goes red (${u2.code})`);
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
// a closed world: a device over the real Mux that plays only the upgrade's receive (its credits, its answer); a stand-in clock.
// THE SUITE's ONE RULE FOR THE CLOCK (主开发 r14790): a leg moves a stand-in clock (`vclock`, or `clock` with its `timers`) ONLY AFTER
// every look of the round has SEEN what the round gave — a round of looks (`looks()`), a fact the leg waits on (a record judged, the
// device's push seen, the clock's reads counted), or a timer the leg fires by hand. A move before the looks saw the bytes freezes a
// bound's start at the moved time (leg 5b's hang in its first gate). ──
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
  const patchOf = (src, from, to) => anchored(src, from, to, 'device-update unit 1');   // the anchored door: found once, else it fails by name
  const copyOf = (from, to, tag) => MC.load('src/agentd/client.js', patchOf(CL, from, to), tag).DeviceManager;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(10); } return false; };
  const t3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-upg-u1-'));
  const KEY = SIG.generateKeyPair({ crypto });
  const signedBundle = (file, bytes, ver = '9.9.9') => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, '/*' + 'x'.repeat(bytes) + '*/\nmodule.exports = { VERSION: "' + ver + '" };\n'); fs.writeFileSync(file.replace(/\.js$/, '') + '.manifest.json', JSON.stringify(SIG.sign(KEY.privateKeyPem, fs.readFileSync(file), ver, { crypto }))); return file; };
  const BIG = signedBundle(path.join(t3, 'big', 'agentd.js'), 450000);     // past the 256 KiB window: the Mux queues, each credit moves it
  const SMALL = signedBundle(path.join(t3, 'small', 'agentd.js'), 100000); // inside the window: every byte goes at once
  const SIZE_BIG = fs.statSync(BIG).size, SIZE_SMALL = fs.statSync(SMALL).size;
  // the bounds scaled down (a credit gap of 100 ms is under half the stall); the ceilings above ①'s slow push (its 7 slices of 65 536
  // bytes at 200 ms each: 1 400 ms on the manager's clock — 1 200 ended it at try-ceiling in its first gate)
  const B = { stallMs: 250, landingMs: 250, helloCeilingMs: 2000, linkCeilingMs: 2000, tickMs: 20 };
  const dsrv = net.createServer();
  try {
    // THE BOUNDS ON THE MANAGER's CLOCK (r14735 (c): no bounds leg runs on the wall): a stand-in clock `vclock` the leg moves; the
    // look's own pace stays real and small (tickMs), so after a move the leg gives the looks a few real milliseconds.
    // THE DEVICE STAND-IN: one socket, the upgrade's receive alone — it credits a slice only when told (`give(n)`; `auto` = at once),
    // drops the link after `dropAfter` bytes, and once every byte is credited says `answer`; `late()` = an upgrade-done sent afterwards
    let vclock = 1000; const VC = { now: () => vclock };
    const deviceOn = ({ auto = false, answer = 'done', dropAfter = 0 } = {}) => new Promise((res) => {
      const st = { owed: [], got: 0, credited: 0, size: 0, chan: 1, mux: null };
      const say = () => { if (answer === 'done') st.mux.control({ op: 'upgrade-done' }); else if (answer === 'uncoded') st.mux.control({ op: 'upgrade-failed', error: 'EIO: i/o error, fsync' }); else if (answer === 'coded') st.mux.control({ op: 'upgrade-failed', code: 'bundle-not-synced', error: 'bundle-not-synced: not on disk' }); };
      st.give = (n = 1) => { for (let i = 0; i < n && st.owed.length; i++) { const k = st.owed.shift(); st.credited += k; st.mux.credit(st.chan, k); } if (st.size && st.credited >= st.size) { say(); st.size = 0; } };
      st.late = () => st.mux.control({ op: 'upgrade-done' });
      const srv = net.createServer((sock) => {
        st.mux = new Mux(sock, {
          onControl: (m) => { if (m.op === 'upgrade') st.size = m.size; },
          onData: (chan, buf) => { st.got += buf.length; st.chan = chan; if (dropAfter && st.got >= dropAfter) { sock.destroy(); return; } st.owed.push(buf.length); if (auto) st.give(st.owed.length); },
          onDead: () => { },
        });
      });
      srv.listen(0, '127.0.0.1', () => res({ srv, st }));
    });
    const linkTo = async (port, onControl = () => { }) => { const sock = net.connect(port, '127.0.0.1'); await new Promise((r) => sock.on('connect', r)); return new Mux(sock, { onControl, onData: () => { }, onDead: () => { } }); };
    const begin = async (DM, bundle, dev, { bounds = B, onControl } = {}) => {
      const { srv, st } = await deviceOn(dev), mux = await linkTo(srv.address().port, onControl);
      const dm = new DM({ dataDir: t3, bundlePath: bundle, version: '1.1.1', log: () => { }, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => null }, upgradeBounds: bounds, upgradeClock: VC });
      const v0 = vclock;
      const p = dm._upgrade(mux, { from: '0.0.1' }).then(() => ({ ok: true }), (e) => ({ ok: false, code: e.code, bytes: e.bytes, size: e.size }));
      const out = async () => { const r = await p; r.vms = vclock - v0; return r; };
      return { p, st, mux, dm, out, close: () => { try { mux.destroy(); } catch { } srv.close(); } };
    };
    const looks = () => sleep(6 * B.tickMs);   // a few of the looks' real turns
    const STALL_LINE = '        if (now - movedAt >= B.stallMs) failWith(';
    const LANDING_LINE = '        if (allAt != null) { if (now - allAt >= B.landingMs) failWith(';
    const LOOK_LINE = 'looking = true; setImmediate(() => { looking = false; judge(); });';
    const run = async (h, step) => { for (let i = 0; i < 40; i++) { const r = await Promise.race([h.p, looks().then(() => null)]); if (r) break; await step(i); } const r = await h.out(); h.close(); return r; };
    // ① A DEVICE THAT TAKES THE BUNDLE SLOWLY BUT MOVES: one slice each 0.8 of the stall bound on the manager's clock, the whole push far
    // past the stall bound's span — it LANDS (the bound counts from the LAST credit)
    const slowly = (h) => run(h, async () => { vclock += 0.8 * B.stallMs; h.st.give(1); });
    const slow = await slowly(await begin(DeviceManager, BIG, {}));
    ok(slow.ok === true && slow.vms > 2 * B.stallMs, `① a device that takes the bundle slowly but MOVES lands — the stall bound counts from the LAST credit, on the manager's clock (${JSON.stringify(slow)})`);
    const slowR = await slowly(await begin(copyOf(STALL_LINE, '        if (now - u0 >= B.stallMs) failWith(', 'from-start'), BIG, {}));
    ok(slowR.ok === false && slowR.code === 'transfer-stalled', `RED (one wall clock: the bound judged from the start, the release's shape): the same moving push is ENDED (${JSON.stringify(slowR)})`);
    // ② CREDITS STOP after two slices: transfer-stalled, with the bytes the device took
    const stopsAt2 = (h, jump) => run(h, async (i) => { if (i === 0) h.st.give(2); else vclock += jump; });
    const stop = await stopsAt2(await begin(DeviceManager, BIG, {}), B.stallMs + 1);
    ok(stop.ok === false && stop.code === 'transfer-stalled' && stop.bytes === 131072 && stop.size === SIZE_BIG, `② the device stops taking: transfer-stalled, «${stop.bytes} of ${stop.size} bytes» — the bytes it took, read from the Mux's own send state (${JSON.stringify(stop)})`);
    const stopR = await stopsAt2(await begin(copyOf(STALL_LINE, '        if (false) failWith(', 'no-stall'), BIG, {}), B.linkCeilingMs + 1);
    ok(stopR.ok === false && stopR.code === 'try-ceiling', `RED (no stall bound): the stalled push holds on until the try's ceiling (${JSON.stringify(stopR)})`);
    // ③ EVERY BYTE TAKEN, NO ANSWER: landing-silent, every byte named
    const silent = (h, jump) => run(h, async () => { vclock += jump; });
    const mute = await silent(await begin(DeviceManager, SMALL, { auto: true, answer: 'none' }), B.landingMs + 1);
    ok(mute.ok === false && mute.code === 'landing-silent' && mute.bytes === SIZE_SMALL && mute.size === SIZE_SMALL, `③ every byte taken, no answer: landing-silent, «${mute.bytes} of ${mute.size} bytes» (${JSON.stringify(mute)})`);
    const muteR = await silent(await begin(copyOf(LANDING_LINE, '        if (allAt != null) { if (false) failWith(', 'no-landing'), SMALL, { auto: true, answer: 'none' }), B.linkCeilingMs + 1);
    ok(muteR.ok === false && muteR.code === 'try-ceiling', `RED (no landing bound): the silent landing holds on until the try's ceiling (${JSON.stringify(muteR)})`);
    // ④ THE LINK ENDS during the push: link-lost AT ONCE, with the last bytes SEEN (r14735 (b): the dead link's queue is cleared before
    // its death is told — a reading of it then counts the never-sent bytes as taken)
    const lostOf = async (DM) => { const h = await begin(DM, BIG, { auto: false, dropAfter: 65536 }); return run(h, async () => { }); };
    const lost = await lostOf(DeviceManager);
    ok(lost.ok === false && lost.code === 'link-lost' && lost.bytes === 0 && lost.vms === 0, `④ the link ends mid-push: link-lost at once, «0 of ${lost.size} bytes» — the last bytes SEEN (${JSON.stringify(lost)})`);
    const lostR = await lostOf(copyOf('        const took = mux && mux._dead ? lastTaken : this._bytesTaken(mux, size);', '        const took = this._bytesTaken(mux, size);', 'read-dead'));   // stale-pins: kept — the red's replacement: the dead link read as before
    ok(lostR.ok === false && lostR.code === 'link-lost' && lostR.bytes > 0, `RED (the dead link read): its cleared queue counts never-sent bytes as taken («${lostR.bytes}»)`);
    // ⑤ THE DEVICE's OWN END: an answer with no code is landing-error (the spaced kind); a coded one keeps its own word
    const ends = async (answer) => { const h = await begin(DeviceManager, SMALL, { auto: true, answer }); return run(h, async () => { }); };
    const unc = await ends('uncoded'), cod = await ends('coded');
    ok(unc.code === 'landing-error' && cod.code === 'bundle-not-synced', `⑤ the device's answer with no code: landing-error; with one: its own word (${unc.code}, ${cod.code})`);
    // ⑤b A LATE DONE AFTER A BOUND (r14735 (g)): the try ended landing-silent; the device's done that comes after it reaches the link's OWN
    // handler again (put back at the try's end) — the next hello meets the new version
    const lateOf = async (DM) => {
      const seen = []; const h = await begin(DM, SMALL, { auto: true, answer: 'none' }, { onControl: (m) => seen.push(m.op) });
      // the clock moves after each round of looks (③'s pattern): a look must have SEEN every byte taken before the landing bound counts
      // (one move before any look froze its start at the moved clock: the try never ended, its first gate's bound cut the suite)
      for (let i = 0; i < 40; i++) { const x = await Promise.race([h.p, looks().then(() => null)]); if (x) break; vclock += B.landingMs + 1; }
      const r = await h.out();
      h.st.late(); await sleep(40);
      h.close();
      return { code: r.code, seen };
    };
    const late = await lateOf(DeviceManager);
    ok(late.code === 'landing-silent' && late.seen.includes('upgrade-done'), `⑤b a done that comes after the bound reaches the link's own handler again (${JSON.stringify(late)})`);
    const lateR = await lateOf(copyOf('ended = true; clearInterval(tick); this._liveTries.delete(onStop); mux.onControl = origOnControl;', 'ended = true; clearInterval(tick); this._liveTries.delete(onStop);', 'no-restore'));
    ok(lateR.code === 'landing-silent' && !lateR.seen.includes('upgrade-done'), `RED (the handler not put back): the late done is swallowed by the ended try (${JSON.stringify(lateR)})`);
    // ⑤c THE TIMERS AT STOP (r14735 (c)/(g)): a try in flight ENDS when its manager stops (link-lost), its look's timer with it
    const stopOf = async (DM) => { const h = await begin(DM, BIG, {}); await looks(); h.dm.stop(); const r = await Promise.race([h.p, sleep(300).then(() => null)]); h.close(); return r; };
    const st1 = await stopOf(DeviceManager);
    ok(!!st1 && st1.ok === false && st1.code === 'link-lost', `⑤c a manager that stops ends its try in flight at once — no look's timer outlives it (${JSON.stringify(st1)})`);
    const st1R = await stopOf(copyOf(' for (const f of [...this._liveTries]) { try { f(); } catch { } }', '', 'no-stop-end'));
    ok(st1R === null, 'RED (stop not ending the try): the push and its look go on after the manager stopped');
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
    // the version its hello says; `done` = it lands a push (then says hello at 9.9.9); `silent` = it takes a push and says nothing (a try
    // left in flight); else, its bytes taken, it answers a failure with NO code — landing-error, the spaced kind, judged at once (the
    // bounds read the stand-in clock here)
    // `stay` (r14742 MUST 1, r14752 (e)(1)): after its done the OLD agent still answers hello at the old version (its re-exec window)
    // until the leg says it re-exec'd — a FACT the leg sets, never a span of the wall clock
    const dmode = { helloV: '0.0.1', done: false, silent: false, stay: false };
    dsrv.on('connection', (sock) => {
      let expect = 0, got = 0;
      const mux = new Mux(sock, {
        onControl: (m) => { if (m.op === 'hello') mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: dmode.helloV, capabilities: [], platform: 'win32' }); if (m.op === 'upgrade') { pushes++; expect = m.size; got = 0; } },
        onData: (chan, buf) => {
          mux.credit(chan, buf.length); got += buf.length;
          if (!expect || got < expect) return;
          expect = 0;
          if (dmode.done) { mux.control({ op: 'upgrade-done' }); if (!dmode.stay) dmode.helloV = '9.9.9'; setTimeout(() => sock.destroy(), 30); }
          else if (!dmode.silent) mux.control({ op: 'upgrade-failed', error: 'EIO: i/o error, fsync' });
        },
        onDead: () => { },
      });
    });
    await new Promise((r) => dsrv.listen(0, '127.0.0.1', r));
    let clock = 5000000; const timers = [];
    // (`reads` counts the clock's reads: a leg waits on «the looks read the moved clock», a fact, never a window of the wall)
    const C = { reads: 0, now: () => { C.reads++; return clock; }, setTimeout: (fn, ms) => { const t = { fn, ms, unref() { } }; timers.push(t); return t; }, clearTimeout: (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); } };
    const journal = [];
    const DPm = create({ rootDir: t3, AGENTD_DIR: t3, agentdHostToken: () => 'x', getHosts: () => null, getMounts: () => null, getMachineMounts: () => null, getPortForwards: () => null, getExitProxy: () => null });
    const dialIn = async (key, DM = DeviceManager, ledger = null, extra = {}) => {
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      let live = s; const closed = new Promise((res) => s.on('close', () => { live = null; setTimeout(() => res('pending'), 30); }));
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => live }, upgradeLedger: ledger || DPm.upgradeLedgerFor(key), upgradeBounds: B, upgradeClock: C, ...extra });
      const r = await Promise.race([dm.connect().then(() => 'connected'), closed, sleep(3000).then(() => 'pending')]);
      return { dm, r };
    };
    const L = DPm.upgradeLedgerFor('devM');
    // ⑦ THE FIRST SILENCE puts the version in the marks: ONE try at a hello, said in ONE journal line by the machine's key
    const a = await dialIn('devM'); a.dm.stop();
    const l1 = L.get('9.9.9') || {};
    ok(pushes === 1 && l1.spaced === true && l1.mark === 0 && l1.tries === 1 && l1.code === 'landing-error' && l1.nextAt === clock + 120000, `⑦ the FIRST failure of the spaced kind puts the version in the marks (mark 1 in 2 min), after ONE try`, l1);
    ok(journal.some((l) => /^\[agentd\] update try 1 to 9\.9\.9 of machine dev:devM: landing-error after \d+ of \d+ bytes — the next try at mark 1 of 5, in 2 min/.test(l)) && !journal.some((l) => /127\.0\.0\.1|Error:/.test(l)), `the REASON: ONE journal line — the machine by its key, the closed word, the bytes; no address, no error's message (${journal[journal.length - 1]})`);
    const b = await dialIn('devM');
    ok(pushes === 1 && b.r === 'connected' && timers.length === 1 && timers[0].ms === 120000, `⑧ a hello BEFORE mark 1 is due opens the link WITHOUT a push (a person waits behind ONE try an update), mark 1 armed on it (${JSON.stringify({ pushes, r: b.r, timers: timers.map((t) => t.ms) })})`);
    // ⑨ mark 1 on an IDLE link: the try goes over it (counted), ends landing-error (the stand-in's uncoded answer), the next mark (15 min);
    // its link is dropped
    clock += 120000; timers.shift().fn();
    const moved = await waitFor(() => (L.get('9.9.9') || {}).mark === 1);
    const l2 = L.get('9.9.9') || {}; b.dm.stop();
    ok(moved && pushes === 2 && l2.tries === 2 && l2.nextAt === clock + 15 * 60000, `⑨ mark 1 on an idle link: the try goes OVER the open link (counted), ends landing-error, the version moves to mark 2 in 15 min`, l2);
    // ⑩ RED (the mark never armed): after its first silence the kept link is never tried again (its first dial PUSHES, on its own
    // fresh record: the legs below count their pushes from `p10`)
    const NOARM = copyOf('            if (armMark) this._armMark(expected, this._conn);\n', '', 'no-arm');
    const n1 = await dialIn('devN', NOARM); n1.dm.stop();
    const before = timers.length, n2 = await dialIn('devN', NOARM);
    ok(n2.r === 'connected' && timers.length === before, `RED (no mark armed): after its first silence the kept link is NEVER tried again (${timers.length - before} armed)`);
    n2.dm.stop();
    const p10 = pushes;
    // ⑪ a mark on a link that HOLDS A LIVE SESSION: no try (the strict reading); the try goes at the first hello after the mark is due
    const c = await dialIn('devM');
    const mk2 = timers[timers.length - 1];
    c.dm._conn.sessions.set(99, { onExit() { } });   // a person's live terminal on that link
    clock += 15 * 60000; timers.splice(timers.indexOf(mk2), 1); mk2.fn();
    await sleep(60);
    const slowLook = timers.some((t) => t.ms === 60000);
    ok(c.r === 'connected' && pushes === p10 && slowLook && journal.some((l) => /its mark came while its link holds live work \(a byte channel, a stream, a followed window or a request in flight\)/.test(l)), `⑪ mark 2 came while the link holds a live session: NO try (nothing of a person's ends), a SLOW LOOK stays on that link — said in the journal`);
    c.dm._conn.sessions.clear(); c.dm.stop();
    ok(!timers.some((t) => t.ms === 60000), '⑤c / ⑪ the TIMERS AT STOP: the slow look ends with its manager (stop clears it)');
    const d = await dialIn('devM'); d.dm.stop();
    ok(pushes === p10 + 1 && (L.get('9.9.9') || {}).mark === 2, `a machine whose link is never idle: ITS TRIES ARE ITS HELLOS — the first hello after the due mark pushes, before the ok`, L.get('9.9.9'));
    // ⑫ THE FIFTH MARK's failure gives the version up: the next hello opens the link with no push and no mark
    L.set('9.9.9', { ...L.get('9.9.9'), mark: 4, nextAt: clock });
    const e5 = await dialIn('devM'); e5.dm.stop();
    const lf = L.get('9.9.9') || {}, tb = timers.length;
    const f = await dialIn('devM');
    ok(pushes === p10 + 2 && lf.final === true && f.r === 'connected' && timers.length === tb, `⑫ the FIFTH mark's failure gives the version up: the next hello opens the link with no push and no mark (never without end)`, lf);
    f.dm.stop();
    // ⑪b THE SLOW LOOK (r14735 (d)): a link busy at its mark gets its try once it goes idle — the look counts no try while it is busy
    const SLOW_LINE = '      this._markTimer = this._upSet(() => { this._markTimer = null; this._markTry(expected, conn); }, this._upBounds.slowLookMs);\n';
    const busyLeg = async (key, DM) => {
      DPm.upgradeLedgerFor(key).set('9.9.9', { tries: 2, spaced: true, mark: 1, nextAt: clock + 15 * 60000, code: 'landing-silent' });
      const p0 = pushes, cb = await dialIn(key, DM);
      const mk = timers[timers.length - 1]; timers.splice(timers.indexOf(mk), 1);
      cb.dm._conn.sessions.set(99, { onExit() { } });   // a person's live terminal on that link
      clock += 15 * 60000; mk.fn(); await sleep(30);
      const busy = pushes - p0, look = timers.find((t) => t.ms === 60000);
      cb.dm._conn.sessions.clear();   // the person closes it: the link is idle
      if (look) { timers.splice(timers.indexOf(look), 1); look.fn(); }
      await waitFor(() => pushes - p0 === 1, 1500);
      const tried = pushes - p0; cb.dm.stop();
      return { busy, look: !!look, tried };
    };
    const bz = await busyLeg('devB', DeviceManager);
    ok(bz.busy === 0 && bz.look === true && bz.tried === 1, `⑪b a link busy at its mark: no try; its slow look gives the try once the link is idle (${JSON.stringify(bz)})`);
    const bzR = await busyLeg('devBR', copyOf(SLOW_LINE, '', 'no-slow-look'));
    ok(bzR.busy === 0 && bzR.look === false && bzR.tried === 0, `RED (no slow look): the busy link that went idle waits for a hello it may never send (${JSON.stringify(bzR)})`);
    // ⑫b r14735 (e): a hello at the EXPECTED version writes the ledger only where the record differs — a clean record, no write
    const writesAt = async (key, DM) => {
      let sets = 0; const Lw = DPm.upgradeLedgerFor(key); const counted = { get: (v) => Lw.get(v), set: (v, r) => { sets++; Lw.set(v, r); } };
      dmode.helloV = '9.9.9';
      try { const x = await dialIn(key, DM, counted); x.dm.stop(); const y = await dialIn(key, DM, counted); y.dm.stop(); return { sets, r: x.r }; } finally { dmode.helloV = '0.0.1'; }
    };
    const wr = await writesAt('devV', DeviceManager), wrR = await writesAt('devVR', copyOf('if (ledgerDirty(this._ledgerRead(expected))) this._ledgerWrite(', 'this._ledgerWrite(', 'write-always'));
    ok(wr.r === 'connected' && wr.sets === 0 && wrR.sets === 2, `⑫b two hellos at the expected version over a clean record write NOTHING (RED, written at each hello: ${wrR.sets})`, { wr, wrR });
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
      dmode.silent = true;   // the device takes the push and says nothing: the try is in flight when the hub dies
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      const before = pushes;
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => journal.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: { ...B, landingMs: 5000, stallMs: 5000 }, upgradeClock: C });
      const conn = dm.connect().then(() => 'open', () => 'failed');
      const end = await Promise.race([conn, waitFor(() => pushes > before, 1500).then((p) => (p ? 'pushed' : 'none'))]);
      if (end === 'pushed') { dm._tryFailed = () => { }; dm._refused = () => { }; dm._tryDone = () => { }; }   // the hub DIES: nothing of this try is judged
      dm.stop(); try { s.destroy(); } catch { }
      await Promise.race([conn, sleep(200)]);
      dmode.silent = false;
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
    const REDIAL_MS = 700;   // the re-exec window's wait after a push's end, on the manager's clock (_afterReexec)
    const fireRedial = () => { const rd = timers.find((t) => t.ms === REDIAL_MS); if (rd) { timers.splice(timers.indexOf(rd), 1); rd.fn(); } return !!rd; };
    const holdLeg = async (key, DM, { landed = false, stay = false, tries = 1 } = {}) => {
      dmode.done = landed; dmode.helloV = '0.0.1'; dmode.stay = stay;   // landed: the push lands; `stay`: the OLD agent answers at the old version until the leg says it re-exec'd
      const jl = [];
      // the device dials again AT ONCE whenever its link is gone (a stream asked for finds a fresh one): a waiter released early meets
      // the old agent inside its window, never a backoff
      let cur = null;
      const fresh = () => { cur = net.connect(dsrv.address().port, '127.0.0.1'); return cur; };
      await new Promise((r) => fresh().on('connect', r));
      DPm.upgradeLedgerFor(key).set('9.9.9', { tries, spaced: true, mark: 0, nextAt: clock + 120000, code: 'landing-silent' });
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: (l) => jl.push(l), helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => (cur && !cur.destroyed ? cur : fresh()) }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: B, upgradeClock: C });
      const first = await dm.connect();
      const mk = timers[timers.length - 1]; timers.splice(timers.indexOf(mk), 1);
      clock += 120000; mk.fn();   // the mark: the push goes over the idle link
      const askedP = Promise.race([dm.connect(), sleep(4000).then(() => null)]);   // a person's session asks for the link meanwhile
      if (landed) {
        // THE FACTS the leg waits on (r14752 (e)(1)): the landed end armed its re-dial on the manager's clock; no dial is in flight (a
        // waiter released early has had its hello answered — by the OLD agent); only then does the device re-exec and the re-dial get its time
        await waitFor(() => timers.some((t) => t.ms === REDIAL_MS));
        await waitFor(() => !dm._connecting);
        dmode.helloV = '9.9.9';
        fireRedial();
      }
      const asked = await askedP;
      await sleep(100);
      const lives = !!asked && dm._conn === asked && !asked.mux._dead;
      dm.stop(); try { cur && cur.destroy(); } catch { }
      dmode.done = false; dmode.helloV = '0.0.1'; dmode.stay = false;
      return { same: asked === first, lives, notConverged: jl.some((l) => /not-converged/.test(l)) };
    };
    const hl = await holdLeg('devQ', DeviceManager);
    ok(hl.same === false && hl.lives === true, `⑬c a session asked during a mark's push waits, lands on the link that FOLLOWS the push and lives (${JSON.stringify(hl)})`);
    const NOHOLD = copyOf('    while (this._pushing && !(on && on === this._pushing.on)) { try { await this._pushing.done; } catch { } }\n', '', 'no-hold');
    const hlL = await holdLeg('devQL', DeviceManager, { landed: true });
    ok(hlL.same === false && hlL.lives === true, `⑬c THE INSTANT A MARK's PUSH LANDS (r14738): a caller waiting in connect() gets the link that FOLLOWS — the pushing link is let go before the hold is released, by construction — and it lives (${JSON.stringify(hlL)})`);
    const hlR = await holdLeg('devQR', NOHOLD);
    ok(hlR.same === true, `RED (no hold): the session lands on the PUSHING link, which the failed try then drops (${JSON.stringify(hlR)})`);
    // ⑬d round 380's MUST 1 (r14742): THE HOLD STANDS THROUGH THE RE-EXEC WINDOW — the old agent still answers hello at the old version
    // until its re-exec (a fact the leg sets once the hub's re-dial is armed and no dial is in flight); the waiter joins the dial that
    // follows: no false «not converged», a link that lives. The record holds two tries, so the mark's is the third: a false «not
    // converged» gives the version up at that hello (no second push)
    const hlW = await holdLeg('devQW', DeviceManager, { landed: true, stay: true, tries: 2 });
    ok(hlW.same === false && hlW.lives === true && hlW.notConverged === false, `⑬d a landed mark's waiter joins the dial that follows the re-exec window: no «not converged», a link that lives (${JSON.stringify(hlW)})`);
    const hlWR = await holdLeg('devQWR', copyOf('      if (!landed) resolve();\n', '      resolve();\n', 'release-at-once'), { landed: true, stay: true, tries: 2 });
    ok(hlWR.notConverged === true, `RED (the hold released at once): the waiter dials before the re-exec, meets the OLD agent and counts a false «not converged» (${JSON.stringify(hlWR)})`);
    // ⑬e round 380's MUST 2: NO RE-DIAL ONCE STOPPED — a mark's push in flight, then stop(): once the try's end is judged (a fact: its
    // record says link-lost), no re-dial is armed, and none connects when each one armed is given its time on the manager's clock
    const stopLeg = async (key, DM) => {
      dmode.silent = true;
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      DPm.upgradeLedgerFor(key).set('9.9.9', { tries: 1, spaced: true, mark: 0, nextAt: clock + 120000, code: 'landing-silent' });
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, upgradeLedger: DPm.upgradeLedgerFor(key), upgradeBounds: B, upgradeClock: C });
      await dm.connect();
      const mk = timers[timers.length - 1]; timers.splice(timers.indexOf(mk), 1);
      const p0 = pushes; clock += 120000; mk.fn();
      await waitFor(() => pushes > p0, 1500);
      let after = 0; const real = dm._connectNow.bind(dm); dm._connectNow = (...a) => { after++; return real(...a); };
      const before = new Set(timers);
      dm.stop();
      await waitFor(() => (DPm.upgradeLedgerFor(key).get('9.9.9') || {}).code === 'link-lost');   // the end judged: its timers are armed by now
      const armed = timers.filter((t) => !before.has(t) && t.ms === REDIAL_MS);
      for (const t of armed) { timers.splice(timers.indexOf(t), 1); t.fn(); }   // each re-dial armed after the stop gets its time
      try { s.destroy(); } catch { } dmode.silent = false;
      return { armed: armed.length, after };
    };
    const st2 = await stopLeg('devX', DeviceManager);
    ok(st2.armed === 0 && st2.after === 0, `⑬e a mark's try ended by stop() arms NO re-dial: no connect after the stop (${JSON.stringify(st2)})`);
    const REDIAL = MC.load('src/agentd/client.js', patchOf(patchOf(CL, '      if (this._stopped) { resolve(); return; }\n', ''), 'if (this._stopped) stopped(); else go();', 'go();'), 'redial-after-stop').DeviceManager;
    const st2R = await stopLeg('devXR', REDIAL);
    ok(st2R.armed === 1 && st2R.after === 1, `RED (a re-dial armed after the stop): it outlives the stop and connects on the stopped manager (${JSON.stringify(st2R)})`);
    // ⑬f r14742 (g): A REVERSE FORWARD's ACCEPT on a pushing link is REFUSED (no new work on it)
    const acceptOn = (DM) => {
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { } });
      const closed = []; let made = 0;
      const conn = { mux: { closeChan: (c) => closed.push(c), credit: () => { }, data: () => true }, sessions: new Map(), pending: new Map(), info: {} };
      dm._conn = conn; dm._pushing = { on: conn, done: Promise.resolve() };
      dm._reverseForwards.set(5900, () => { made++; return { on() { }, once() { }, write: () => true, pause() { }, resume() { }, end() { }, destroy() { }, setNoDelay() { } }; });
      try { dm._onTcpAccept({ op: 'tcp-accept', port: 5900, chan: 7 }); } catch { }
      return { closed, made, sessions: conn.sessions.size };
    };
    const ac = acceptOn(DeviceManager);
    ok(ac.closed.includes(7) && ac.made === 0 && ac.sessions === 0, `⑬f a reverse forward's accept on the pushing link is REFUSED — no local socket, no session (${JSON.stringify(ac)})`);
    const acR = acceptOn(copyOf("    if (this._pushing && this._pushing.on === conn) return reject();   // device-update unit 1 (r14735): a mark's push holds this link — no new work on it\n", '', 'accept-on-push'));
    ok(acR.made === 1, `RED (no refusal): the accept lands on the pushing link (${JSON.stringify(acR)})`);
    // ⑬g r14742 (c)/(g): AN OWNER's ALLOW whose try fails DROPS its link and says so in its journal line
    const allowLeg = async (key, DM) => {
      const logs = [];
      const gate = { verdict: () => ({ verdict: 'ask' }), check: () => sleep(50).then(() => ({ ok: true, ask: 'asked', answeredBy: 'person:owner' })) };   // the owner answers once the link is open
      const x = await dialIn(key, DM, null, { log: (l) => logs.push(String(l)), actGate: gate });
      const conn0 = x.dm._conn;
      await waitFor(() => logs.some((l) => /the allowed update did not land/.test(l)), 2000);
      const dropped = !!conn0 && conn0.mux._dead === true;
      x.dm.stop();
      return { dropped, line: logs.find((l) => /the allowed update did not land/.test(l)) || '' };
    };
    const al = await allowLeg('devAl', DeviceManager);
    ok(al.dropped === true && /its link was dropped; the update is asked again at the next hello/.test(al.line), `⑬g an owner's Allow whose try fails DROPS its link and says so: «${al.line.slice(0, 160)}»`);
    const alR = await allowLeg('devAlR', copyOf('return again(false).then(() => { if (e && typeof e === \'object\') e.linkDropped = true; throw e; }); });', 'throw e; });', 'allow-keeps-link'));
    ok(alR.dropped === false && !/its link was dropped/.test(alR.line), `RED (no drop): the failed Allow keeps its link, and its line says no drop (${JSON.stringify(alR)})`);
    // ⑬h r14742 (b), kept by r14752 (C): a signature refusal is written WHATEVER the record's push id (the id moves on ONE road too,
    // by a second link's hello) — its give-up and its item
    const sigFact = (DM) => {
      const Ls = DPm.upgradeLedgerFor('devSig' + (DM === DeviceManager ? '' : 'R')), heard = [];
      Ls.set('9.9.9', { tries: 1, code: 'pushing', pushId: 'aaaa0000' });   // the record moved on: a later try's id is in it
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: () => { }, upgradeLedger: Ls, onUpgradeRefused: (...a) => heard.push(a) });
      const e = Object.assign(new Error('bad-signature: no'), { code: 'bad-signature' });
      dm._refused(e, '0.0.1', '9.9.9', null, 'bbbb1111'); dm._tryFailed(e, { from: '0.0.1', expected: '9.9.9', pushId: 'bbbb1111' });
      const r = Ls.get('9.9.9') || {};
      return { final: r.final === true, gaveUp: r.gaveUp === true, heard: heard.length };
    };
    const sf = sigFact(DeviceManager);
    ok(sf.final && sf.gaveUp && sf.heard === 1, `⑬h a signature refusal is written WHATEVER the record's push id — its give-up and its item (${JSON.stringify(sf)})`);
    const SIGR = MC.load('src/agentd/client.js', patchOf(patchOf(CL, '    const cur = this._ledgerRead(to);\n    cur.tries = Math.max(3, cur.tries);', '    const cur = this._ledgerRead(to);\n    if (pushId != null && cur.pushId !== pushId) return;\n    cur.tries = Math.max(3, cur.tries);'), ' && !SIG.REFUSALS.includes(code)) return;', ') return;'), 'sig-by-id').DeviceManager;   // stale-pins: kept — the red's replacement: the id check round 380 removed
    const sfR = sigFact(SIGR);
    ok(!sfR.final && sfR.heard === 0, `RED (the refusal dropped because the record's id moved): no give-up, no item (${JSON.stringify(sfR)})`);
    // ⑬i r14752 (e)(2): A MARK's PUSH TAKES THE HELLO's CEILING — the two ceilings DIFFERENT (the hello's 2 s, an open link's 50 s, on
    // the stand-in clock; the stall and landing bounds out of reach); the device takes every byte and says nothing. The clock moves past
    // the hello's ceiling alone, and the leg waits for a FACT: the record judged, or the looks having read the moved clock three times
    const ceilLeg = async (key, DM) => {
      dmode.silent = true;
      const s = net.connect(dsrv.address().port, '127.0.0.1'); await new Promise((r) => s.on('connect', r));
      const Lc = DPm.upgradeLedgerFor(key);
      Lc.set('9.9.9', { tries: 1, spaced: true, mark: 0, nextAt: clock + 120000, code: 'landing-silent' });
      const dm = new DM({ dataDir: t3, bundlePath: SMALL, version: '1.1.1', log: () => { }, journal: () => { }, helloKey: 'dev:' + key, transport: { kind: 'stream', hostToken: 'vsht_x', getStream: () => s }, upgradeLedger: Lc, upgradeBounds: { stallMs: 1e9, landingMs: 1e9, helloCeilingMs: 2000, linkCeilingMs: 50000, tickMs: 20 }, upgradeClock: C });
      await dm.connect();
      const mk = timers[timers.length - 1]; timers.splice(timers.indexOf(mk), 1);
      const p0 = pushes; clock += 120000; mk.fn();
      await waitFor(() => pushes > p0);   // the device saw the push: the try began (its ceiling counts from its start)
      await looks();                      // the suite's clock rule: the round's looks see the credits before the clock moves
      clock += 2500;                      // past the hello's ceiling, far under an open link's
      const r0 = C.reads;
      await waitFor(() => (Lc.get('9.9.9') || {}).code !== 'pushing' || C.reads >= r0 + 3);
      const code = (Lc.get('9.9.9') || {}).code, looked = C.reads - r0;
      dm.stop(); try { s.destroy(); } catch { } dmode.silent = false;
      return { code, looked };
    };
    const cl = await ceilLeg('devC', DeviceManager);
    ok(cl.code === 'try-ceiling', `⑬i a mark's push ends at the HELLO's ceiling (2 s of 50 s): try-ceiling (${JSON.stringify(cl)})`);
    const clR = await ceilLeg('devCR', copyOf('ceilingMs: mark ? this._upBounds.helloCeilingMs : this._upBounds.linkCeilingMs', 'ceilingMs: this._upBounds.linkCeilingMs', 'no-mark-ceiling'));
    ok(clR.code === 'pushing' && clR.looked >= 3, `RED (the mark word dropped): the looks read the moved clock and the try runs on under an open link's ceiling (${JSON.stringify(clR)})`);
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
    // ⑮ THE SSH ROAD (hosts._deviceConnect, its REAL construction): its OWN record (host:<id>), and a journal of its own; and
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
    ok(!!ss.kept && ss.kept.tries === 1 && ss.kept.spaced === true && ss.journals, `⑮ the SSH road keeps its OWN record (keyed host:<id>) and a journal of its own (its log is silent)`, ss.kept);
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
    // ⑰ r14752 (A) / (e)(3): TWO ROADS, TWO RECORDS, BY CONSTRUCTION — a GRADUATED host's ssh road (hosts.js, its real construction) and
    // its device's dial road (dial-pairing's upgradeLedgerFor) reach two agent PROCESSES that can stand at different versions; each keeps
    // its own record. (1) Road A (the dial road) lands; road B (the ssh road) then says hello at ITS OWN old version: no «not converged»,
    // no try of A's counted against B, B is due and pushed. (2) Road A given up: B is still due and pushed. (3) A match on B leaves A's
    // record as it is. Each road's link stands in over the stand-in device, with the record its construction built.
    const roadsOf = async (HM, tag) => {
      const dir = path.join(t3, 'roads-' + tag); fs.mkdirSync(dir, { recursive: true });
      const H = new HM({ dataDir: dir });
      const id = H.add({ name: 'studio', host: 'studio.example', user: 'u' });
      const dev = H.graduateDial(id).deviceId;
      H.agentdDeps = { ensureAgentdOnHost: async () => { }, bundlePath: SMALL, version: '1.1.1', agentdHostToken: () => 'vsht_x' };
      H._armDirtyPush = () => { };
      const ssh = await stubConnect(() => H.device(id));
      const LB = ssh._upgradeLedger; try { ssh.stop(); } catch { }
      return { dev, LA: DPm.upgradeLedgerFor(dev), LB };
    };
    const twoRoads = async (HM, tag) => {
      const { dev, LA, LB } = await roadsOf(HM, tag);
      LA.set('9.9.9', {}); LB.set('9.9.9', {});   // both records clean (a row id may repeat across runs; the map is the module's)
      const nc = (j0) => journal.slice(j0).some((l) => /not-converged/.test(l));
      dmode.done = true; dmode.helloV = '0.0.1';
      let p0 = pushes; const j0 = journal.length;
      const a = await dialIn(dev, DeviceManager, LA); a.dm.stop();   // (1) road A's hello pushes; the push lands
      const aCode = (LA.get('9.9.9') || {}).code;
      dmode.helloV = '0.0.1';                                        // road B's agent: its own old version
      const b = await dialIn(dev, DeviceManager, LB); b.dm.stop();
      const one = { pushes: pushes - p0, notConverged: nc(j0), aCode, bTries: (LB.get('9.9.9') || {}).tries };
      LB.set('9.9.9', {}); LA.set('9.9.9', { tries: 3, gaveUp: true, final: true, code: 'not-converged' });   // (2) road A given up
      dmode.helloV = '0.0.1'; p0 = pushes;
      const b2 = await dialIn(dev, DeviceManager, LB); b2.dm.stop();
      const two = { pushes: pushes - p0 };
      dmode.helloV = '9.9.9';                                        // (3) road B's agent at the expected version
      const b3 = await dialIn(dev, DeviceManager, LB); b3.dm.stop();
      const three = { aFinal: (LA.get('9.9.9') || {}).final === true, b: b3.r };
      dmode.done = false; dmode.helloV = '0.0.1';
      return { one, two, three };
    };
    const rd = await twoRoads(HostManager, 'real');
    ok(rd.one.pushes === 2 && rd.one.notConverged === false && rd.one.aCode === 'done' && rd.one.bTries === 1 && rd.two.pushes === 1 && rd.three.aFinal === true && rd.three.b === 'connected', `⑰ two roads, TWO records (by each road's construction): road A's landing makes no false «not converged» on road B, counts nothing against it, B is pushed; road A given up, B is still pushed; a match on B leaves A's record (${JSON.stringify(rd)})`);
    const HSHARED = MC.load('src/hosts.js', patchOf(HSRC, "ledgerFor('host:' + id, { store:", "ledgerFor(h.deviceId ? 'dev:' + h.deviceId : 'host:' + id, { store:"), 'shared-key').HostManager;   // stale-pins: kept — the red's replacement: the shared key round 381 took out
    const rdR = await twoRoads(HSHARED, 'red');
    ok(rdR.one.notConverged === true && rdR.two.pushes === 0 && rdR.three.aFinal === false, `RED (the shared key put back): road A's landing is road B's false «not converged», A's give-up closes B, B's match clears A (${JSON.stringify(rdR)})`);
  } finally {
    try { dsrv.close(); } catch { }
    fs.rmSync(t3, { recursive: true, force: true });
  }
}
console.log(fail ? `FAIL (${fail})` : `ALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
