#!/usr/bin/env node
// DESKTOP APPS ON A PAIRED DEVICE — the real-daemon gate of lane C1
// (docs/design-desktop-apps-seamless.zh.md §3.5, D5 / D8). The test-sysinfo-op
// template: a REAL agentd booted from the BUILT bundle (data/bin/vibespace-
// agentd.js) under a scratch HOME is the fake paired device; the hub side is
// src/server/desktop-access.js with a HostManager stand-in that hands that
// daemon's DeviceManager out for one host id. Legs:
//   §1 the daemon advertises `desktop-serve` in its hello-ack; `facts` answers
//      the DEVICE's own facts through the op
//   §2 launch an xterm on the device (the xpra rung) ⇒ ready; the record is the
//      DEVICE's (~/.vibespace/desktop-apps.json under its HOME — D8), its logs
//      in its own dir
//   §3 forwardPicture ⇒ a socket file of the hub's piped over the agentd data plane
//      (tcpForward by the APP'S NAME: the agent finds the picture's file in its own record) ⇒ a REAL xpra hello through it ⇒ "abc" typed lands in a
//      file the app writes; the latencies measured and printed (§8-7)
//   §4 windows / keep-alive / status, then the daemon SIGKILLed and a new one
//      booted on the same HOME ⇒ the live record is ADOPTED at boot (the
//      device-held record outlives its daemon)
//   §5 stop ⇒ exited, nothing carries the session marker, the forward closed
//   §6 THE CAPABILITY GATE: a daemon COPY whose hello-ack lacks the capability
//      ⇒ `host_needs_daemon` within 1 s (never asked); CONTROL = the same copy
//      with the handler removed too answers NOTHING to a raw op (the hang the
//      gate exists for, bounded here at 1.5 s); a handle with no desktopServe
//      (stand-in) and an unknown host are refused by name, never a silent
//      local run (the real ssh rung — a daemon installed over ssh, a failed
//      bootstrap = host_unavailable — is test-desktop-serve §5)
//   §7 LANE C2 — THE HUB SIDE, end to end: the REAL hub keeper (its registry of
//      a paired machine's apps) over desktop-access over the real daemon, and the
//      REAL bridge (src/server/desktop-stream.js) on an http server: a launch with
//      host ⇒ the record re-labelled, followed to ready ⇒ the bridge's upgrade
//      resolves the target to the hub forward (streamEndpointFor) ⇒ a real xpra
//      hello THROUGH THE BRIDGE ⇒ ping→ping_echo RTTs + "abc" typed → the file
//      (the §8-7 numbers, printed) ⇒ the socket's forward reference released ⇒
//      stop through the keeper; the daemon killed ⇒ the record KEPT as
//      unknown-host-offline, the bridge refuses its upgrade (404, never a local
//      connect); a keeper launch on an agent without the capability ⇒
//      host_needs_daemon within 1 s
//      LANE D (b): the app's default scale (`scaleChoice`, the launch dialog's) rides the op INSIDE `body`, the
//      device's record runs at it with origin 'app' over the hub's explicit Settings value (GDK_SCALE on the device —
//      2 for 1.5×, lane D (a)'s ceil rule, and the record's gdkScale / pictureScale reach the hub's copy)
//   §8 C2 verify: an op IN FLIGHT when the device's link dies answers
//      host_unavailable at once (CONTROL: the pre-fix client waits out the op's
//      own timeout); run-stream's belt is per op; the install run past its
//      deadline is install_timeout with the device's child waited out.
//      verify r2: the install runs DETACHED — the device's facts report it
//      (`installing` from its pidfile, then `lastInstall`); the daemon SIGKILLed
//      mid-install ⇒ the install still reaches its end (F4; CONTROL: the pre-fix
//      rung dies with the daemon); the HUB's side of the link destroyed with a
//      4 MB run-stream producer in flight ⇒ the daemon resumes it into
//      ~/.vibespace/run-stream/<pid>.log and it finishes (F2; CONTROL: the
//      pre-fix bundle leaves it paused for good)
//      verify r3: the same with the child paused AT the cut and <pid>.log a
//      /dev/full symlink ⇒ it still runs to its end (M2; CONTROL: a pre-fix
//      bundle through mutant-copy, frozen at 6 s); a full <pid>.log left by a
//      previous process (pid wrap) takes only this orphan's marker lines (L6;
//      CONTROL: the pre-fix bundle appends up to another 8 MiB)
//      verify r4: the device's detached install holds its lock on LOCAL storage,
//      never in its state dir: `installing.lock` names it while it runs and the
//      lock is held; verify r5 L3: its directory is named by the daemon's UID
//      (/run/user/<uid>, else /tmp/vibespace-<uid>) — the daemons here run with
//      $XDG_RUNTIME_DIR a scratch dir, and the lock is never under it
// SKIPs with evidence without xpra / Xvfb / xauth / xterm (§8 needs none). Zero vendor calls;
// the scratch HOME and every process it started are reaped on exit.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { scratch, scratchHome } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { endAgent, idOf, endId } from './lib/ends-by-identity.mjs';   // B-0bd4 U1 (r6740): a device agent ended by its own birth record
import { verdictOf, gateOf } from './lib/check.mjs';
import { listensOf } from './lib/listens-of.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WebSocket = require('ws');
const PA = require('../src/sock-path.js');
const P = await import(path.join(REPO, 'src/lib/xpra-proto.js'));
const D = require(path.join(REPO, 'src/desktop-display.js'));
const DS = require(path.join(REPO, 'src/desktop-serve.js'));
const ACC = require(path.join(REPO, 'src/server/desktop-access.js'));
const K = require(path.join(REPO, 'src/server/desktop-app-keeper.js'));
const S = require(path.join(REPO, 'src/server/desktop-stream.js'));
const http = require('http');

let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n, why) => { skipped++; console.log(`  - SKIP ${n}: ${why}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000, step = 100) => { const t = Date.now() + ms; while (Date.now() < t) { const v = await fn(); if (v) return v; await sleep(step); } return null; };

const BUNDLE = path.join(REPO, 'data/bin/vibespace-agentd.js');
const home = scratchHome('dsremote-home', fs, ['.vibespace']);
const home2 = scratchHome('dsremote-home2', fs, ['.vibespace']);
const home3 = scratchHome('dsremote-home3', fs, ['.vibespace']);
const home4 = scratchHome('dsremote-home4', fs, ['.vibespace']);
const home5 = scratchHome('dsremote-home5', fs, ['.vibespace']); // verify r3 M2 control (the pre-fix bundle)
const home6 = scratchHome('dsremote-home6', fs, ['.vibespace']); // verify r3 L6 control (the pre-fix bundle)
const hubDir = scratch('dsremote-hub'); fs.mkdirSync(hubDir, { recursive: true });
const work = scratch('dsremote-work'); fs.mkdirSync(work, { recursive: true });
// (verify r5 L3) the install lock's directory is named by the UID, never the environment: the daemons this suite boots
// get $XDG_RUNTIME_DIR = a SCRATCH dir and §8 pins that the lock is NOT under it but under LOCKROOT; the lock NAME is the
// sha1 of the scratch state dir's realpath (never production's), removed at cleanup
const XDG = path.join(work, 'xdg'); fs.mkdirSync(XDG, { recursive: true, mode: 0o700 }); process.env.XDG_RUNTIME_DIR = XDG;
const UID = process.getuid();
const LOCKROOT = (() => { const d = `/run/user/${UID}`; try { const st = fs.statSync(d); fs.accessSync(d, fs.constants.W_OK); if (st.isDirectory() && st.uid === UID) return d; } catch { } return `/tmp/vibespace-${UID}`; })();
const lockPathOf = (st) => path.join(LOCKROOT, `${require(path.join(REPO, 'src/desktop-apps.js')).INSTALL_LOCK_PREFIX}${require('crypto').createHash('sha1').update(fs.realpathSync(st)).digest('hex').slice(0, 12)}.lock`);
const copyDir = scratch('dsremote-bundle');
const rootOf = (h) => path.join(h, 'agentd-root');
const started = []; // { home } — every daemon root this suite booted (reaped on exit, by its pidfile)
const ids = new Set();
const orphanIds = []; // producers the F2 leg started, each by its pid AND its start time, taken while it runs (the control's stays paused — reaped on exit)
function killDaemon(h, sig = 'SIGKILL') { try { const pid = Number(fs.readFileSync(path.join(rootOf(h), 'state', 'agentd.pid'), 'utf8')); if (pid > 0) endAgent(path.join(rootOf(h), 'state'), sig); return pid; } catch { return null; } }   // B-0bd4 U1: by its own birth record
// B-1279 (主开发 r8061): a session's processes by FACTS the run holds — the DEVICE's own record of it (<home>/.vibespace/desktop-apps.json:
// the pids and starts of its x, server, app and wm), each part still that process, with the trees of those parts read from their own
// /proc entries while they run; never a listing that opens every process's environment (the session marker was read that way)
const recOf = (id) => { for (const h of [home, home2, home3, home4, home5, home6]) { try { const r = JSON.parse(fs.readFileSync(path.join(h, '.vibespace', 'desktop-apps.json'), 'utf8')).apps[id]; if (r) return r; } catch { } } return null; };
const treeOf = (pid) => { const out = [], seen = new Set(), q = [Number(pid)]; while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); let ts = []; try { ts = fs.readdirSync(`/proc/${x}/task`); } catch { } for (const t of ts) { let kids = []; try { kids = fs.readFileSync(`/proc/${x}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { } for (const c of kids) if (!seen.has(c)) { out.push(c); q.push(c); } } } return out; };
const sameStart = (x) => { const n = idOf(x.pid); return !!n && String(n.starttime) === String(x.starttime); };
const sessionIds = (id) => {
  const r = recOf(id), out = [];
  if (!r || !r.pids) return out;
  for (const part of Object.keys(r.pids)) {
    const pid = Number(r.pids[part]), st = r.starts && r.starts[part];
    if (!(pid > 1) || st == null || !sameStart({ pid, starttime: st })) continue;
    for (const p of [pid, ...treeOf(pid)]) { const i = idOf(p); if (i && !out.some((x) => x.pid === i.pid)) out.push(i); }
  }
  return out;
};
const standing = (xs) => xs.filter(sameStart);
const cleanup = () => {
  for (const id of ids) for (const x of sessionIds(id)) endId(x, 'SIGKILL'); // B-1279: OUR sessions, by the device's own record and those processes' trees
  for (const x of orphanIds) endId(x, 'SIGKILL'); // the F2 control's producer, paused for good by construction (B-a2fc slice A3, 主开发 r15040: by its identity, never its bare number)
  for (const h of [home, home2, home3, home4, home5, home6]) { try { endAgent(path.join(rootOf(h), 'state'), 'SIGCONT'); } catch { } killDaemon(h); }
  for (const h of [home, home2, home3, home4, home5, home6]) { try { fs.rmSync(lockPathOf(path.join(h, '.vibespace')), { force: true }); } catch { } } // the locks our daemons' installs named (r5 L3)
  for (const d of [home, home2, home3, home4, home5, home6, work, copyDir, hubDir]) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

const { DeviceManager } = require(path.join(REPO, 'src/agentd/client.js'));
/** A DeviceManager over a daemon booted from `bundlePath` under `h` (the daemon inherits this process's env). */
function deviceOn(h, bundlePath = BUNDLE) {
  process.env.HOME = h; process.env.VIBESPACE_AGENTD_ROOT = rootOf(h);
  const dataDir = path.join(h, 'hub-data'); fs.mkdirSync(dataDir, { recursive: true });
  started.push(h);
  return new DeviceManager({ dataDir, bundlePath, version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
}
const realHome = process.env.HOME;
/** The hub's view of the paired machines: ONE device id, plus an ssh host with no daemon. */
function hostsFor(map) {
  return {
    get: (h) => (map[h] !== undefined ? { id: h } : null),
    isLocal: () => false,
    deviceBounded: async (h) => { const v = map[h]; if (v === undefined) throw new Error('unknown'); return typeof v === 'function' ? v() : v; },
  };
}

console.log('§0 the built bundle carries the op');
const bundleText = fs.existsSync(BUNDLE) ? fs.readFileSync(BUNDLE, 'utf8') : '';
ok(gateOf(/capabilities: \[[^\]]*["']desktop-serve["'][^\]]*\]/.test(bundleText)) && gateOf(/desktop-serve-result/.test(bundleText)) && verdictOf(/runDesktopServeOp/.test(bundleText)), 'data/bin/vibespace-agentd.js advertises desktop-serve and bundles runDesktopServeOp (run `npm run build:agentd` when this is red)');
if (!bundleText) { console.log(`\n${fail} FAILED (${pass} passed)`); process.exit(1); }

const dm = deviceOn(home);
const conn = await dm.connect();
const acc = ACC.create({ hosts: hostsFor({ 'dev-a': dm, 'ssh-only': {} }), install: false, tmpBase: work, log: { log() { }, warn() { } } });

console.log('§1 the capability and the device\'s own facts');
ok(verdictOf(conn.info?.capabilities?.includes?.('desktop-serve')), 'the daemon\'s hello-ack names desktop-serve (the client asks only such a daemon)');
const facts = (await acc.call('dev-a', 'facts', { fresh: true })).facts;
const bins = facts.bins || {};
ok(gateOf(facts) && typeof bins === 'object' && 'xpra' in bins && 'Xvfb' in bins, 'facts answer through the op: the device\'s own binaries (xpra / Xvfb / …)', Object.keys(bins));
const XTERM = D.binOnPath('xterm', { env: process.env });
const WWW = bins.xpra ? D.xpraWwwDir({ binPath: bins.xpra, env: process.env }) : null;
const canRun = !!(bins.xpra && bins.Xvfb && bins.xauth && XTERM && WWW && fs.existsSync(path.join(WWW, 'js/lib/rencode.js')));
const XTERM_ALL = XTERM, WWW_ALL = WWW, canRunAll = () => canRun; // §7 (after §6's scope) reuses the facts
if (!canRun) skip('§2–§5 (the app legs)', `this machine lacks one of xpra (${!!bins.xpra}) / Xvfb (${!!bins.Xvfb}) / xauth (${!!bins.xauth}) / xterm (${!!XTERM}) / the html5 client's rencode.js (${WWW || 'no www'})`);
else {
  vm.runInThisContext(fs.readFileSync(path.join(WWW, 'js/lib/rencode.js'), 'utf8'), { filename: 'rencode.js' });
  const frame = (pk) => { const body = Buffer.from(globalThis.rencode(pk)); const h = Buffer.alloc(8); h[0] = 0x50; h[1] = 16; h.writeUInt32BE(body.length, 4); return Buffer.concat([h, body]); };
  const typeOf = (m) => { try { return P.bytesToString(globalThis.rdecode(new Uint8Array(m.subarray(8)))[0]); } catch { return null; } };
  const settings = { 'desktop.backendPrefs': '', 'desktop.appScale': '1', 'desktop.idleTimeoutMin': 0 };

  console.log('§2 launch on the device');
  const list = await acc.call('dev-a', 'list', { settings });
  ok(gateOf(list.availability) && list.availability.backend === 'xpra' && list.availability.stream === 'xpra', `the device's ladder resolves the xpra rung (${list.availability && list.availability.backend})`, list.availability);
  const out = path.join(work, 'typed.txt');
  const t0 = Date.now();
  const L = await acc.call('dev-a', 'launch', { settings, body: { exec: XTERM, args: ['-geometry', '80x24', '-T', 'vs-remote', '-e', 'sh', '-c', `stty -icanon; cat > ${out}`], label: 'remote xterm' } });
  const app = L.app; ids.add(app.id);
  ok(gateOf(app) && app.state === 'launching' && app.backend === 'xpra' && app.hostId === 'local', 'launch answers a launching record on xpra — hostId "local" is the DEVICE\'s view of itself (the hub re-labels it)', app && { state: app.state, backend: app.backend, hostId: app.hostId });
  const ready = await until(async () => { const s = (await acc.call('dev-a', 'status', { id: app.id })).app; if (s.state === 'failed' || s.state === 'exited') return s; return s.state === 'ready' ? s : null; }, 30000, 250);
  ok(gateOf(ready) && ready.state === 'ready' && ready.sock === true && ready.port === null && ready.pids.app > 0, `ready ${Date.now() - t0} ms after the launch op: its picture at a file of the device's (no port, no path said), display ${ready && ready.display}`, ready && { state: ready.state, lastError: ready.lastError });
  const devStore = path.join(home, '.vibespace', 'desktop-apps.json');
  const onDisk = (() => { try { return JSON.parse(fs.readFileSync(devStore, 'utf8')).apps[app.id]; } catch { return null; } })();
  ok(gateOf(onDisk) && onDisk.state === 'ready' && onDisk.pids.app === ready.pids.app, 'the record is the DEVICE\'s own (~/.vibespace/desktop-apps.json under its HOME — D8: the device holds it, the hub is a registry)');
  ok(verdictOf(fs.existsSync(path.join(home, '.vibespace', 'desktop-apps', app.id, 'app.log'))), 'the session\'s logs and Xauthority live in the device\'s own per-app dir');

  if (ready && ready.state === 'ready') {
    console.log('§3 the picture forward + a real xpra hello + typing');
    ok(verdictOf(PA.isPictureFile(onDisk.sock, app.id)) && onDisk.port === null && listensOf(D.sessionCensus([ready.pids.x, ready.pids.app], { fresh: true })).tcp.length === 0, 'on the device: the record names the app\'s own file, and none of its processes listens on a port', { sock: onDisk.sock, port: onDisk.port });
    const fwd = await acc.forwardPicture('dev-a', { app: app.id });
    ok(gateOf(fwd) && verdictOf(PA.isFileAt(fwd.at)) && fs.statSync(fwd.at).isSocket() && acc.forwards().length === 1 && acc.forwards()[0].localPort === null, `forwardPicture listens at a socket file of the hub's → dev-a, ${app.id}; no port at this end either`, acc.forwards());
    // the agent looks the app up; what the hub sends is a name and never a place
    const refused = async (what) => dm.tcpForward({ picture: what }).then((h) => { h.close(); return 'connected'; }, (e) => e.message);
    const held = dm._conn.sessions.size, no = [await refused(onDisk.sock), await refused('/etc/hostname'), await refused('da-nobody-1'), await refused(`../${app.id}`)];
    ok(no.every((m) => m === 'no picture of that app is open on this machine') && dm._conn.sessions.size === held, 'asked for a path (the right one, another file, a way around) or an app it does not hold, the agent connects to nothing, and no channel of the question is kept', { no, held, now: dm._conn.sessions.size });
    const tHello = Date.now();
    const ws = new WebSocket(PA.wsUrlOf(fwd.at), ['binary']);
    const back = []; ws.on('message', (m) => back.push(Buffer.from(m)));
    let buf = Buffer.alloc(0); const packets = [];
    ws.on('message', (m) => { buf = Buffer.concat([buf, Buffer.from(m)]); while (buf.length >= 8 && buf[0] === 0x50) { const size = buf.readUInt32BE(4); if (buf.length < 8 + size) break; const one = buf.subarray(0, 8 + size); buf = buf.subarray(8 + size); if (one[3] === 0) packets.push(one); } });
    await new Promise((r, j) => { ws.once('open', r); ws.once('error', j); });
    ws.send(frame(['hello', { ...P.helloCaps({ width: 800, height: 600, dpi: 96, uuid: `vs-remote-${process.pid}`, layout: 'us' }), lz4: false, brotli: false, compression_level: 0 }]));
    const saw = (t) => packets.some((m) => typeOf(m) === t);
    const helloAt = await until(() => (saw('hello') ? Date.now() : null), 15000, 20);
    const nwAt = await until(() => (saw('new-window') ? Date.now() : null), 15000, 20);
    ok(!!helloAt && !!nwAt, `xpra answered the hello THROUGH the forward in ${helloAt ? helloAt - tHello : '—'} ms and announced the app's window ${nwAt ? nwAt - tHello : '—'} ms after the connect`);
    const nwm = packets.find((m) => typeOf(m) === 'new-window');
    const nw = nwm ? globalThis.rdecode(new Uint8Array(nwm.subarray(8))) : null;
    ws.send(frame(P.keyboardConfigPacket(['keyboard-config'], { layout: 'us' })));
    if (nw) { ws.send(frame(P.mapWindow(nw[1], { x: 0, y: 0, w: nw[4], h: nw[5] }))); ws.send(frame(P.focusPacket(nw[1]))); }
    await until(() => (saw('draw') ? true : null), 10000, 50);
    await sleep(300);
    const tKeys = Date.now();
    for (const kk of new P.ImeKeymap().plan('abc').keys) { ws.send(frame(P.keyAction(nw ? nw[1] : 1, kk, true))); ws.send(frame(P.keyAction(nw ? nw[1] : 1, kk, false))); }
    const typed = await until(() => { try { const t = fs.readFileSync(out, 'utf8'); return t.length >= 3 ? t : null; } catch { return null; } }, 8000, 10);
    const keyMs = Date.now() - tKeys;
    ok(typed === 'abc', `"abc" typed through the forward LANDED in the app's file (${JSON.stringify(typed)}, ${keyMs} ms from the first key-action to the third byte on disk)`);
    console.log(`  latency (§8-7, loopback device): hello ${helloAt - tHello} ms, keystrokes→file ${keyMs} ms — the forward adds the device link's RTT and nothing else (bytes are relayed, never parsed)`);
    ws.close();
    await sleep(200);

    console.log('§4 windows / keep-alive / status, then the daemon dies and a new one adopts');
    const win = await acc.call('dev-a', 'windows', { id: app.id });
    ok(gateOf(Array.isArray(win.windows)) && verdictOf(win.windows.some((w) => /vs-remote/.test(String(w.title || '')))), `windows answers the app's own rows on the device (${win.windows.map((w) => w.title).join(' | ')})`);
    const ka = await acc.call('dev-a', 'keep-alive', { id: app.id });
    ok(gateOf(ka.app) && ka.app.idleTimeoutMs === 0, 'keep-alive sets the record\'s idle timeout to never (the hub\'s policy, held on the device record)');
    const st = await acc.call('dev-a', 'status', {});
    ok(gateOf(Array.isArray(st.apps)) && verdictOf(st.apps.some((a) => a.id === app.id)), 'status without an id lists the device\'s records (+ the latest samples the hub judges)');
    const oldPid = killDaemon(home);
    await sleep(500);
    ok(oldPid > 0 && !D.pidAlive(oldPid) && verdictOf(D.pidAlive(ready.pids.app)), `the daemon (pid ${oldPid}) is SIGKILLed — the app (pid ${ready.pids.app}) keeps running (sessions never belong to a connection)`);
    dm.stop();
    const dm2 = deviceOn(home);
    await dm2.connect();
    const acc2 = ACC.create({ hosts: hostsFor({ 'dev-a': dm2 }), install: false, tmpBase: work, log: { log() { }, warn() { } } });
    const adopted = await until(async () => { const s = (await acc2.call('dev-a', 'status', { id: app.id })).app; return s && s.adoptedAt ? s : null; }, 15000, 250);
    ok(gateOf(adopted) && adopted.state === 'ready' && adopted.adoptedAt > 0, 'a NEW daemon on the same HOME adopted the live record at boot (pid + starttime re-proved — the device-held record outlived its daemon)', adopted && { state: adopted.state, adoptedAt: adopted.adoptedAt, lastError: adopted.lastError });

    console.log('§5 stop');
    const before5 = sessionIds(app.id);   // B-1279: what the device recorded for it, and those processes' trees, read while they run
    const s = await acc2.call('dev-a', 'stop', { id: app.id });
    ok(gateOf(s.app) && s.app.state === 'exited' && s.app.stoppedBy === 'user', 'stop answers exited / user, verified on the device', s.app && { state: s.app.state, lastError: s.app.lastError });
    await sleep(500);
    ok(gateOf(before5.length >= 1) && verdictOf(standing(before5).length === 0), `nothing of ${app.id} is left after the stop (the device record's parts and their trees, ${before5.length} read before it)`, standing(before5));
    ok(fwd.close() === true && acc.forwards().length === 0 && gateOf(await until(() => (fs.existsSync(fwd.at) ? null : true), 2000, 20)), 'the forward\'s last reference released ⇒ its listener is closed and its file gone');
    const bad = await acc2.call('dev-a', 'stop', { id: 'da-nope' }).then(() => null, (e) => e);
    ok(gateOf(bad) && bad.code === 'not-found', 'an op on a record the device does not hold is refused by code (not-found), thrown hub-side as ONE shape', bad && bad.message);
    dm2.stop();
  }
}

console.log('§6 the capability gate');
{
  // a daemon COPY whose hello-ack does NOT name the capability (an old agent)
  fs.mkdirSync(copyDir, { recursive: true });
  // BY CONTENT, never by the list's tail (verify r2 F5): the hello-ack list is found by its key, desktop-serve removed
  // from INSIDE it wherever it sits — one capability appended after it must not turn this gate red
  const CAP_LIST = /capabilities: \[([^\]]*)\]/;
  const capsOf = (txt) => { const m = CAP_LIST.exec(txt); return m ? m[1].split(',').map((x) => x.trim()).filter(Boolean) : null; };
  const dropCap = (txt) => txt.replace(CAP_LIST, (all, inner) => `capabilities: [${inner.split(',').map((x) => x.trim()).filter((x) => x && x !== '"desktop-serve"').join(', ')}]`);
  const capsNow = capsOf(bundleText);
  ok(gateOf(capsNow) && gateOf(capsNow.includes('"desktop-serve"')) && (bundleText.match(/capabilities: \[/g) || []).length === 1, 'the bundle has ONE hello-ack capability list and it names desktop-serve (the copy removes exactly it)', capsNow);
  const oldText = dropCap(bundleText);
  const capsOld = capsOf(oldText);
  ok(gateOf(capsOld) && !capsOld.includes('"desktop-serve"') && capsOld.length === capsNow.length - 1 && capsNow.filter((c) => c !== '"desktop-serve"').join() === capsOld.join(), 'the old-daemon copy\'s list lacks desktop-serve and keeps every other capability in order', capsOld);
  const oldBundle = path.join(copyDir, 'vibespace-agentd.js');
  fs.writeFileSync(oldBundle, oldText);
  const dmOld = deviceOn(home2, oldBundle);
  const connOld = await dmOld.connect();
  ok(!connOld.info?.capabilities?.includes?.('desktop-serve'), 'the old daemon\'s hello-ack lacks desktop-serve');
  const accOld = ACC.create({ hosts: hostsFor({ 'dev-old': dmOld, 'ssh-only': {} }), install: false, tmpBase: work, log: { log() { }, warn() { } } });
  const t1 = Date.now();
  const e1 = await accOld.call('dev-old', 'facts', {}).then(() => null, (e) => e);
  const ms1 = Date.now() - t1;
  ok(gateOf(e1) && e1.code === 'host_needs_daemon' && ms1 < 1000, `an old daemon is NEVER asked: host_needs_daemon in ${ms1} ms (< 1 s), never a hang`, e1 && { code: e1.code, message: e1.message });
  // lane C2: the same gate through the HUB keeper's launch (the route's path) — refused by name, nothing registered
  const kOld = K.create({ dataDir: path.join(hubDir, 'k-old'), env: () => ({ PATH: process.env.PATH, HOME: realHome }), broadcast: () => { }, display: D, log: { log() { }, warn() { } }, access: () => accOld });
  const tk = Date.now();
  const ek = await kOld.launch({ exec: 'xterm' }, { host: 'dev-old' }).then(() => null, (e) => e);
  const msk = Date.now() - tk;
  ok(gateOf(ek) && ek.code === 'host_needs_daemon' && msk < 1000 && kOld.listApps().length === 0, `the hub keeper's launch on that agent ⇒ host_needs_daemon in ${msk} ms, nothing registered (C2)`, ek && ek.code);
  kOld.shutdown();
  // CONTROL — why the gate exists: the same old daemon asked anyway (a raw request past the gate) answers nothing
  fs.writeFileSync(oldBundle, oldText.replace('if (msg.op === "desktop-serve") {', 'if (false) {'));
  killDaemon(home2); dmOld.stop();
  const dmOld2 = deviceOn(home2, oldBundle);
  // the .197 integration: install the rewritten copy EXPLICITLY — a spawn reuses <root>/current when it exists, and this
  // control used to get the rewritten file only through a version-mismatch "upgrade" (the bundle's VERSION marker sat
  // past the 400 000 bytes the client read, so the expected version was never the daemon's); lane-pairing verify-r1 C1
  // reads the whole bundle, the versions now agree and nothing is pushed — the control must say which daemon it runs
  dmOld2.installLocal();
  await dmOld2.connect();
  const t2 = Date.now();
  const raw = await dmOld2._request({ op: 'desktop-serve', action: 'facts', params: {}, timeoutMs: 1500 }).then((r) => ({ answered: r }), (e) => ({ error: e.message }));
  ok(!raw.answered && Date.now() - t2 >= 1400, `CONTROL: a daemon that does not know the op answers NOTHING to it (${raw.error || 'answered'} after ${Date.now() - t2} ms) — the hang the capability gate prevents`, raw);
  dmOld2.stop(); killDaemon(home2);
  const e2 = await accOld.call('ssh-only', 'facts', {}).then(() => null, (e) => e);
  ok(gateOf(e2) && e2.code === 'host_needs_daemon' && verdictOf(/no VibeSpace agent/.test(e2.message)), 'a machine handle with no desktopServe (stand-in) is refused BY NAME (host_needs_daemon) — never a silent local run', e2 && e2.message);
  const e3 = await accOld.call('nowhere', 'facts', {}).then(() => null, (e) => e);
  ok(gateOf(e3) && e3.code === 'unsupported-host', 'an unknown host is refused by name (unsupported-host)', e3 && e3.message);
  const e4 = await accOld.forwardPicture('ssh-only', { port: 1234 }).then(() => null, (e) => e);
  ok(gateOf(e4) && e4.code === 'host_needs_daemon' && accOld.forwards().length === 0, 'forwardPicture to that handle is refused the same way, no listener left', e4 && e4.code);
}

if (canRunAll()) {
  console.log('§7 LANE C2 — the hub side end to end: the hub keeper + the real bridge over the paired daemon');
  if (typeof globalThis.rencode !== 'function') vm.runInThisContext(fs.readFileSync(path.join(WWW_ALL, 'js/lib/rencode.js'), 'utf8'), { filename: 'rencode.js' }); // §2 loaded it already
  const frame = (pk) => { const body = Buffer.from(globalThis.rencode(pk)); const h = Buffer.alloc(8); h[0] = 0x50; h[1] = 16; h.writeUInt32BE(body.length, 4); return Buffer.concat([h, body]); };
  const typeOf = (m) => { try { return P.bytesToString(globalThis.rdecode(new Uint8Array(m.subarray(8)))[0]); } catch { return null; } };
  const dm3 = deviceOn(home);
  await dm3.connect();
  let devUp = true;
  const hosts3 = { get: (h) => (h === 'dev-a' ? { id: h } : null), isLocal: () => false, deviceBounded: async (h) => { if (h !== 'dev-a') throw new Error('unknown'); if (!devUp) throw new Error('device link not responding within 8s'); return dm3; } };
  const acc3 = ACC.create({ hosts: hosts3, install: false, tmpBase: work, log: { log() { }, warn() { } } });
  const bc = [];
  const settings3 = { 'desktop.backendPrefs': '', 'desktop.appScale': '1', 'desktop.idleTimeoutMin': 0 };
  const hub = K.create({ dataDir: path.join(hubDir, 'data'), env: () => ({ PATH: process.env.PATH, HOME: realHome }), broadcast: (m) => bc.push(m), serverSetting: (k) => settings3[k], display: D, log: { log() { }, warn() { } }, access: () => acc3, hostLabel: (h) => (h === 'dev-a' ? 'Test device' : h), remoteHosts: () => ['dev-a'] });
  const out = path.join(work, 'typed-hub.txt');
  const t0 = Date.now();
  const L = await hub.launch({ exec: XTERM_ALL, args: ['-geometry', '80x24', '-T', 'vs-remote-hub', '-e', 'sh', '-c', `stty -icanon; cat > ${out}`], label: 'hub xterm' }, { host: 'dev-a' });
  ids.add(L.id);
  ok(gateOf(L) && L.hostId === 'dev-a' && L.hostLabel === 'Test device' && L.state === 'launching', 'the hub keeper\'s launch with host runs on the device and answers the record re-labelled (hostId + label)', L && { hostId: L.hostId, state: L.state });
  const ready = await until(() => { const r = hub.get(L.id); return r && (r.state === 'ready' || r.state === 'failed' || r.state === 'exited') ? r : null; }, 30000, 100);
  const readyMs = Date.now() - t0;
  ok(gateOf(ready) && ready.state === 'ready' && ready.hostId === 'dev-a', `the launch is FOLLOWED to ready (${readyMs} ms; the launch dialog's window never waits a whole tick)`, ready && { state: ready.state, lastError: ready.lastError });
  ok(verdictOf(bc.some((m) => m.type === 'desktop-apps-updated' && m.apps.some((a) => a.id === L.id && a.state === 'ready' && a.hostLabel === 'Test device'))), 'every client hears it (desktop-apps-updated carries the paired machine\'s record)');
  const st = hub.streamTarget(L.id);
  ok(gateOf(st) && st.kind === 'xpra' && st.hostId === 'dev-a' && st.app === L.id && st.port === undefined, 'the bridge\'s target names the app and its machine, no port', st);
  // the REAL bridge, the production resolveTarget + forwardPicture wiring (window-live-wiring's two lines)
  const bridge = S.create({ auth: { requestAuthed: () => true }, resolveTarget: (id) => hub.streamTarget(id), forwardPicture: (h, p) => acc3.forwardPicture(h, p), log: { log() { }, warn() { } } });
  const srv = http.createServer((q, r) => { r.writeHead(404); r.end(); });
  srv.on('upgrade', (req, sock, head) => { const id = S.upgradeId(new URL(req.url, 'http://x').pathname); if (!id) { sock.destroy(); return; } bridge.handleUpgrade(req, sock, head, id); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = `ws://127.0.0.1:${srv.address().port}${S.streamPath(L.id)}`;
  const tOpen = Date.now();
  const ws = new WebSocket(url, ['binary']);
  let buf = Buffer.alloc(0); const pk = [];
  ws.on('message', (m) => { buf = Buffer.concat([buf, Buffer.from(m)]); while (buf.length >= 8 && buf[0] === 0x50) { const size = buf.readUInt32BE(4); if (buf.length < 8 + size) break; const one = buf.subarray(0, 8 + size); buf = buf.subarray(8 + size); if (one[3] === 0) pk.push([Date.now(), one]); } });
  const opened = await new Promise((r) => { ws.once('open', () => r(true)); ws.once('error', () => r(false)); ws.once('unexpected-response', () => r(false)); });
  const openMs = Date.now() - tOpen;
  ok(gateOf(opened) && acc3.forwards().length === 1 && acc3.forwards()[0].app === L.id && acc3.forwards()[0].localPort === null, `the bridge's upgrade resolved the target through streamEndpointFor to a forward by the app's name (ws open ${openMs} ms)`, acc3.forwards());
  if (opened) {
    const tHello = Date.now();
    ws.send(frame(['hello', { ...P.helloCaps({ width: 800, height: 600, dpi: 96, uuid: `vs-remote-hub-${process.pid}`, layout: 'us' }), lz4: false, brotli: false, compression_level: 0 }]));
    const saw = (t) => pk.find(([, m]) => typeOf(m) === t);
    const h = await until(() => saw('hello'), 15000, 10);
    const nwp = await until(() => saw('new-window'), 15000, 10);
    ok(!!h && !!nwp, `a REAL xpra hello answered THROUGH THE BRIDGE in ${h ? h[0] - tHello : '—'} ms, the app's window announced`);
    const nw = nwp ? globalThis.rdecode(new Uint8Array(nwp[1].subarray(8))) : null;
    ws.send(frame(P.keyboardConfigPacket(['keyboard-config'], { layout: 'us' })));
    if (nw) { ws.send(frame(P.mapWindow(nw[1], { x: 0, y: 0, w: nw[4], h: nw[5] }))); ws.send(frame(P.focusPacket(nw[1]))); }
    await until(() => saw('draw'), 10000, 20);
    const rtts = [];
    for (let i = 0; i < 5; i++) { const n0 = pk.length; const tp = Date.now(); ws.send(frame(P.pingPacket(tp))); const e = await until(() => pk.slice(n0).find(([, m]) => typeOf(m) === 'ping_echo'), 5000, 1); if (e) rtts.push(e[0] - tp); await sleep(50); }
    ok(rtts.length === 5, `xpra ping → ping_echo through the bridge + forward: ${rtts.join(' / ')} ms (the input path's round trip)`, rtts);
    await sleep(200);
    const tKeys = Date.now();
    for (const kk of new P.ImeKeymap().plan('abc').keys) { ws.send(frame(P.keyAction(nw ? nw[1] : 1, kk, true))); ws.send(frame(P.keyAction(nw ? nw[1] : 1, kk, false))); }
    const typed = await until(() => { try { const t = fs.readFileSync(out, 'utf8'); return t.length >= 3 ? t : null; } catch { return null; } }, 8000, 5);
    const keyMs = Date.now() - tKeys;
    ok(typed === 'abc', `"abc" typed through the BRIDGE landed in the app's file on the device (${JSON.stringify(typed)}, ${keyMs} ms first key-action → third byte on disk)`);
    console.log(`  §8-7 (loopback device, through the hub bridge): launch→ready ${readyMs} ms, ws open ${openMs} ms, hello ${h ? h[0] - tHello : '—'} ms, ping RTT ${rtts.join('/')} ms, keystrokes→file ${keyMs} ms`);
    ws.close();
    const released = await until(() => (acc3.forwards().length === 0 ? true : null), 3000, 20);
    ok(verdictOf(released), 'the socket closed ⇒ the bridge released its forward reference (the listener is gone)', acc3.forwards());
  }
  // the machine stops answering ⇒ kept as unknown-host-offline, the bridge refuses (never a local connect)
  devUp = false;
  await hub.syncHost('dev-a');
  const off = hub.get(L.id);
  ok(gateOf(off) && off.state === 'unknown-host-offline' && off.lastKnownState === 'ready', 'the device stops answering ⇒ the record is KEPT as unknown-host-offline (the app runs on)', off && off.state);
  const code = await new Promise((r) => { const w2 = new WebSocket(url, ['binary']); w2.once('unexpected-response', (_q, res) => r(res.statusCode)); w2.once('open', () => { w2.close(); r('open'); }); w2.once('error', () => r('error')); });
  ok(code === 404, `the bridge refuses an offline machine's stream (${code}) — never a connect to the device's port number on THIS machine`);
  devUp = true;
  await hub.syncHost('dev-a');
  ok(hub.get(L.id).state === 'ready', 'the device answers again ⇒ ready (re-asked, never re-launched)');
  const beforeH = sessionIds(L.id);   // B-1279: read while they run
  const sp = await hub.stop(L.id, { why: 'user' });
  ok(gateOf(sp) && sp.state === 'exited' && sp.stoppedBy === 'user' && sp.hostId === 'dev-a', 'stop through the hub keeper ⇒ exited on the device');
  await sleep(400);
  ok(gateOf(beforeH.length >= 1) && verdictOf(standing(beforeH).length === 0), `nothing of the session is left after the stop (the device record's parts and their trees, ${beforeH.length} read before it)`, standing(beforeH));
  // AN OLDER HUB BESIDE THIS AGENT, and an older agent beside this hub (r19402): each pair still shows an app, over a port of the device's
  const plain = { exec: XTERM_ALL, args: ['-geometry', '40x10', '-T', 'vs-remote-pair'], label: 'pair xterm' };
  const readyOn = (d, id) => until(async () => { const s = (await d._request({ op: 'desktop-serve', action: 'status', params: { id }, timeoutMs: 8000 })).result.app; return s.state === 'launching' ? null : s; }, 30000, 200);
  const oldHub = (await dm3._request({ op: 'desktop-serve', action: 'launch', params: { settings: settings3, body: plain }, timeoutMs: 60000 })).result.app; ids.add(oldHub.id);   // the op as an older hub sends it: no word of a file
  const oh = await readyOn(dm3, oldHub.id), ohf = oh.port ? await acc3.forwardPort('dev-a', oh.port) : null;   // …and the way it reaches a picture
  ok(oh.state === 'ready' && oh.port > 0 && !oh.sock && gateOf(!!ohf) && await D.portAnswers('http', ohf.localPort, 4000) === true, 'an older hub asks as it always did: the agent gives that app a port, and the picture answers through that hub\'s forward', { state: oh.state, port: oh.port, sock: oh.sock });
  ohf?.close(); await acc3.call('dev-a', 'stop', { id: oldHub.id });
  const NAME = '"picture-file"', at = bundleText.indexOf(NAME);
  ok(at > 0 && /[,[]\s*$/.test(bundleText.slice(at - 3, at)), 'the bundle names picture-file among what it can do');
  const olderBundle = path.join(copyDir, 'vibespace-agentd.js'); fs.mkdirSync(copyDir, { recursive: true }); fs.writeFileSync(olderBundle, bundleText.slice(0, at) + '"picture-file-not-yet"' + bundleText.slice(at + NAME.length));
  killDaemon(home2);
  const dmA = deviceOn(home2, olderBundle); dmA.installLocal(); const cA = await dmA.connect();
  const accA = ACC.create({ hosts: hostsFor({ 'dev-older': dmA }), install: false, tmpBase: work, log: { log() { }, warn() { } } });
  const oa0 = (await accA.call('dev-older', 'launch', { settings: settings3, body: plain })).app; ids.add(oa0.id);
  const oa = await readyOn(dmA, oa0.id), oaf = oa.port ? await accA.forwardPicture('dev-older', { port: oa.port }) : null;
  ok(!cA.info.capabilities.includes('picture-file') && oa.state === 'ready' && oa.port > 0 && !oa.sock && gateOf(!!oaf) && PA.isFileAt(oaf.at) && await D.portAnswers('http', oaf.at, 4000) === true, 'an older agent is not asked for a file: its app has a port there, and this hub\'s own end is a socket file all the same', { state: oa.state, err: oa.lastError, port: oa.port });
  const notAsked = await dmA.tcpForward({ picture: oa.id }).then(() => 'asked', (e) => e.code);
  ok(notAsked === 'host_needs_daemon', 'and it is never asked by an app\'s name (refused here, by name)', notAsked);
  oaf?.close(); await accA.call('dev-older', 'stop', { id: oa.id }); dmA.stop(); killDaemon(home2);
  // lane D (b): the app's default scale (the launch dialog's `scaleChoice`) rides the `launch` op INSIDE `body` — the op's
  // shape otherwise unchanged — and the DEVICE's record runs at it with origin 'app', over the hub's explicit Settings
  // value ('1' here: without the field the device would answer 1× · setting — the leg discriminates)
  const opLog = [];
  const realCall = acc3.call;
  acc3.call = (...a) => { opLog.push(a); return realCall(...a); };
  try {
    const Ld = await hub.launch({ exec: XTERM_ALL, args: ['-geometry', '40x10', '-T', 'vs-remote-lane-d'], label: 'hub xterm lane D', scaleChoice: 1.5 }, { host: 'dev-a' });
    ids.add(Ld.id);
    const lo = opLog.find(([h, op]) => h === 'dev-a' && op === 'launch');
    ok(!!lo && JSON.stringify(Object.keys(lo[2]).sort()) === JSON.stringify(['body', 'settings']) && lo[2].body.scaleChoice === 1.5 && lo[2].settings['desktop.appScale'] === '1', 'lane D: the launch op to the device = {body, settings} as before, `scaleChoice: 1.5` INSIDE body (the hub\'s Settings value 1 beside it)', lo && lo[2]);
    const rd = await until(() => { const r = hub.get(Ld.id); return r && (r.state === 'ready' || r.state === 'failed' || r.state === 'exited') ? r : null; }, 30000, 100);
    const devRec = (() => { try { return JSON.parse(fs.readFileSync(path.join(home, '.vibespace', 'desktop-apps.json'), 'utf8')).apps[Ld.id]; } catch { return null; } })();
    const gdk = (() => { try { return (fs.readFileSync(`/proc/${devRec.pids.app}/environ`, 'latin1').split('\0').find((l) => l.startsWith('GDK_SCALE=')) || '').slice(10) || null; } catch { return null; } })();
    ok(!!rd && rd.state === 'ready' && rd.scale === 1.5 && rd.scaleOrigin === 'app' && rd.gdkScale === 2 && rd.pictureScale === 0.75 && !!devRec && devRec.scale === 1.5 && devRec.dpi === 96 && devRec.gdkScale === 2 && devRec.pictureScale === 0.75 && devRec.scaleOrigin === 'app' && gdk === '2', `lane D: the DEVICE's record runs at the app default — ${devRec && devRec.scale}× drawn at GDK_SCALE ${devRec && devRec.gdkScale} (${devRec && devRec.dpi} dpi) shown at ${devRec && devRec.pictureScale} (lane D (a)'s rule), origin ${devRec && devRec.scaleOrigin} (the hub's copy: ${rd && rd.scale}× ${rd && rd.scaleOrigin}, GDK_SCALE ${rd && rd.gdkScale} × ${rd && rd.pictureScale}); GDK_SCALE=${gdk} in the app's environ on the device`, { rd: rd && { state: rd.state, scale: rd.scale, gdk: rd.gdkScale, pic: rd.pictureScale, origin: rd.scaleOrigin }, devRec: devRec && { scale: devRec.scale, dpi: devRec.dpi, gdk: devRec.gdkScale, pic: devRec.pictureScale, origin: devRec.scaleOrigin } });
    const beforeD = sessionIds(Ld.id);   // B-1279: read while they run
    if (rd) await hub.stop(Ld.id, { why: 'user' });
    await sleep(400);
    ok(gateOf(beforeD.length >= 1) && verdictOf(standing(beforeD).length === 0), `lane D: nothing of that session is left after its stop (the device record's parts and their trees, ${beforeD.length} read before it)`, standing(beforeD));
  } finally { acc3.call = realCall; }
  hub.shutdown(); acc3.shutdown(); srv.close(); dm3.stop();
}

console.log('§8 the link dies MID-OP, and a long run past its deadline (C2 verify findings 1 + 3, a real daemon)');
{
  const MUT = mutantCopies('dsremote', REPO);
  const daemonPid = (h) => { try { return Number(fs.readFileSync(path.join(rootOf(h), 'state', 'agentd.pid'), 'utf8')); } catch { return null; } };
  /** An op IN FLIGHT when the daemon dies: SIGSTOP (the request is written, nobody reads it), prove it pending, SIGKILL
   *  (the socket closes ⇒ mux.onDead). → { e, ms, pendingBefore } */
  const midOp = async (dmX, ask) => {
    await dmX.connect();
    // lane lg-providers (主开发 r6359): a fresh link asks the machine's command-sandbox fact at link-up (src/agentd/client.js
    // probeSandbox) — let that ask SETTLE first, so the cut below holds this op's request alone (the count the legs read). B-fb3d: the link
    // asks whether the machine has dtach there too, where a hub takes the answer (onDtach): settled the same way
    await Promise.race([typeof dmX.probeSandbox === 'function' ? dmX.probeSandbox() : null, sleep(3000)]);
    await Promise.race([typeof dmX.askDtach === 'function' ? dmX.askDtach() : null, sleep(3000)]);
    const pid = daemonPid(home3);
    endAgent(path.join(rootOf(home3), 'state'), 'SIGSTOP');   // B-0bd4 U1: by its own birth record
    const t = Date.now();
    const p = ask().then(() => null, (e) => e);
    await sleep(200);
    const pendingBefore = dmX._conn ? dmX._conn.pending.size : -1;
    endAgent(path.join(rootOf(home3), 'state'), 'SIGKILL');
    const e = await p;
    return { e, ms: Date.now() - t, pendingBefore };
  };
  const dm4 = deviceOn(home3);
  await dm4.connect();
  const acc4 = ACC.create({ hosts: hostsFor({ 'dev-m': dm4 }), install: false, tmpBase: work, log: { log() { }, warn() { } } });
  const warm = await acc4.call('dev-m', 'facts', {}).then((r) => r.ok, () => false);
  ok(verdictOf(warm), 'a healthy desktop-serve op answers first (the leg starts from a working link)');
  const r1 = await midOp(dm4, () => acc4.call('dev-m', 'windows', { id: 'da-nope' }));
  ok(r1.pendingBefore === 1 && gateOf(r1.e) && r1.e.code === 'host_unavailable' && gateOf(/device link lost/.test(r1.e.message)) && r1.ms < 2000, `a per-click op in flight when the device's link dies ⇒ host_unavailable in ${r1.ms} ms (was: the op's own 60 s timeout), naming the lost link`, r1.e && { code: r1.e.code, message: r1.e.message, pendingBefore: r1.pendingBefore });
  ok(!dm4._conn || dm4._conn.pending.size === 0, 'nothing is left pending on the dead connection');
  dm4.stop();
  // CONTROL: the pre-fix client (mux.onDead left conn.pending alone) waits out the request's own timeout — bounded here
  const clSrc = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
  const fixLine = "                for (const r of pending.values()) { try { r({ error: 'device link lost', linkLost: true }); } catch { } }\n                pending.clear();\n";   // B-43ba road (i): the hello's tail sits inside openLink
  ok(clSrc.split(fixLine).length === 2, 'CONTROL setup: the in-flight reject is spelled once');
  const { DeviceManager: DMpre } = MUT.load('src/agentd/client.js', editAnchor(clSrc, fixLine, '\n\n', "src/agentd/client.js"), 'nopendingreject');
  process.env.HOME = home3; process.env.VIBESPACE_AGENTD_ROOT = rootOf(home3);
  const dmPre = new DMpre({ dataDir: path.join(home3, 'hub-data'), bundlePath: BUNDLE, version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
  const rc = await midOp(dmPre, () => dmPre._request({ op: 'desktop-serve', action: 'windows', params: { id: 'da-nope' }, timeoutMs: 2500 }));
  ok(rc.pendingBefore === 1 && gateOf(rc.e) && gateOf(/timeout/.test(rc.e.message)) && rc.ms >= 2400, `CONTROL: the pre-fix client answers only at the request's own timeout (${rc.ms} ms for a 2.5 s timeout; the product's is 60 s)`, rc.e && rc.e.message);
  dmPre.stop();
  // the run-stream belt is PER OP now, and the install rung's run outlives its own deadline (findings 3 + 4)
  const dm5 = deviceOn(home3);
  await dm5.connect();
  const tb = Date.now();
  const belt = await dm5.runStream('sh', ['-c', 'exec sleep 3'], { by: 'system:test', timeoutMs: 700 });
  const beltMs = Date.now() - tb;
  ok(gateOf(belt) && belt.timedOut === true && belt.code == null && beltMs < 2000, `run-stream honours the caller's timeoutMs over the real daemon (settled timedOut after ${beltMs} ms for 700 ms — the 120 s constant is only the default)`, belt);
  const acc5 = ACC.create({ hosts: hostsFor({ 'dev-m': dm5 }), install: false, tmpBase: work, log: { log() { }, warn() { } }, installMs: 1000, holdMs: 15000 });
  const pidf = path.join(work, 'install-child.pid');
  const got = [];
  const t5 = Date.now();
  const e5 = await acc5.runArgv('dev-m', ['sh', '-c', `echo $$ > '${pidf}'; echo started; exec sleep 3`], { onData: (d) => got.push(String(d)) }).then(() => null, (e) => e);
  const ms5 = Date.now() - t5;
  const cpid = Number(fs.readFileSync(pidf, 'utf8'));
  ok(gateOf(e5) && e5.code === 'install_timeout' && !/exited/.test(e5.message) && ms5 < 2500 && verdictOf(got.join('').includes('started')), `a paired machine's run past installMs ⇒ install_timeout in ${ms5} ms, the log streamed until then — never "the install exited 1" at 120 s`, e5 && { code: e5.code, message: e5.message });
  ok(verdictOf(D.pidAlive(cpid)), 'the child on the device is not killed (apt is waited out, never interrupted)');
  // (verify r2 F3/F4) the DEVICE's facts carry the slot: its state dir (the machine keeper's ~/.vibespace), the
  // detached install `installing` while it lives, its recorded exit once it ended — the real installState over the op
  const fr = (await acc5.call('dev-m', 'facts', { install: true })).install;
  ok(gateOf(fr) && fr.stateDir === path.join(home3, '.vibespace') && gateOf(fr.installing) && fr.installing.pid > 0 && verdictOf(fs.existsSync(path.join(home3, '.vibespace', 'xpra-install.log'))), `the device's facts report the install running (installing {pid ${fr && fr.installing && fr.installing.pid}}) from ITS state dir, the log beside it`, fr && { stateDir: fr.stateDir, installing: fr.installing });
  const lockHeld = (K) => { try { require('child_process').execFileSync('flock', ['-n', K, 'true'], { stdio: 'ignore' }); return false; } catch { return true; } };
  ok(gateOf(fr) && gateOf(fr.installing) && typeof fr.installing.lock === 'string' && fr.installing.lock === lockPathOf(path.join(home3, '.vibespace')) && path.dirname(fr.installing.lock) === LOCKROOT && !fr.installing.lock.startsWith(XDG) && !fr.installing.lock.startsWith(home3) && verdictOf(lockHeld(fr.installing.lock)), `(verify r4 + r5 L3) the device's install holds its lock on LOCAL storage, in the directory named by the daemon's UID — never under its $XDG_RUNTIME_DIR (a scratch dir here), never its state dir (installing.lock ${fr && fr.installing && fr.installing.lock}), held while it runs`, fr && fr.installing);
  const fe = await until(async () => { const x = (await acc5.call('dev-m', 'facts', { install: true })).install; return x && x.installing === null && x.lastInstall ? x : null; }, 6000, 200);
  ok(gateOf(fe) && fe.lastInstall.code === 0 && !D.pidAlive(cpid), 'it ends on its own; the device\'s facts then say gone, its exit recorded (0) — the evidence a held slot waits for', fe && fe.lastInstall);
  // (verify r2 F4) THE DAEMON DIES MID-INSTALL (its re-exec on every hub update, a machine restart of the agent): the
  // follower on the daemon's pipe goes with it — the install, detached, runs to its end; CONTROL: the pre-fix rung
  const daemonDies = async (accX, tag) => {
    const marker = path.join(work, `f4dev-${tag}.marker`);
    const p6 = accX.runArgv('dev-m', ['sh', '-c', `echo one; sleep 1.5; echo two; echo end > '${marker}'`], {}).then((r) => r, (e) => e);
    await sleep(600);
    killDaemon(home3);
    const r6 = await p6;
    const landed = await until(() => fs.existsSync(marker), tag === 'fix' ? 4000 : 2500, 100);
    return { code: r6 && (r6.code || (r6.message && r6.message.slice(0, 80))), landed: !!landed };
  };
  const d6 = await daemonDies(acc5, 'fix');
  ok(d6.code === 'install_link_lost' && verdictOf(d6.landed), `the device's daemon is SIGKILLed mid-install ⇒ install_link_lost for the follower, and the install runs to its END on the device (its marker landed)`, d6);
  const fd = (await acc5.call('dev-m', 'facts', { install: true })).install; // the reconnect spawned a new daemon
  ok(gateOf(fd) && fd.installing === null && gateOf(fd.lastInstall) && fd.lastInstall.code === 0, 'the NEW daemon\'s facts report the install gone with its exit recorded (0) — what a held slot waits for', fd && { installing: fd.installing, lastInstall: fd.lastInstall });
  const accSrc5 = fs.readFileSync(path.join(REPO, 'src/server/desktop-access.js'), 'utf8');
  const launchLine5 = '    const launch = SLOT.installLauncherArgv(argv, { stateDir, mode });\n'; // lane dc-apps-rows: the slot's own module
  ok(accSrc5.split(launchLine5).length === 2, 'CONTROL setup: the launcher wrap is spelled once');
  const AccPre5 = MUT.load('src/server/desktop-access.js', editAnchor(accSrc5, launchLine5, '    const launch = argv;\n', "src/server/desktop-access.js"), 'nolauncher5');
  const accPre5 = AccPre5.create({ hosts: hostsFor({ 'dev-m': dm5 }), install: false, tmpBase: work, log: { log() { }, warn() { } }, installMs: 10000, holdMs: 15000 });
  const d6pre = await daemonDies(accPre5, 'pre');
  ok(!d6pre.landed, 'CONTROL: the pre-fix rung (the install a child on the daemon\'s pipe) dies with the daemon — SIGPIPE at its next line, the marker never lands', d6pre);
  await dm5.connect();
  // THE HUB'S SIDE OF THE LINK DIES WITH A 4 MB PRODUCER IN FLIGHT (verify r2 F2): the daemon lives, its connection is
  // gone — the child's stdout was paused on the dead link's window and wedged for good (~440 KB in, still stuck after a
  // re-dial). Now it is resumed into ~/.vibespace/run-stream/<pid>.log and runs to its end.
  /** `stall` (verify r3 M2): the hub's loop is busy for 400 ms on the first chunk (no credit leaves), THEN the link is
   *  cut — the child is paused on window pressure AT the cut. `plant(logf, dir, pid)` runs just before the cut (the
   *  child's pid is known: it writes it first). A planted log that is not a regular file is never READ (a /dev/full
   *  symlink reads zeros forever). */
  const orphanLeg = async (dmX, h, tag, { stall = false, plant = null, lines = 1000, fast = false, waitMs = null } = {}) => {
    await dmX.connect();
    const prog = path.join(work, `${tag}-progress`), marker = path.join(work, `${tag}-marker`), pidfX = path.join(work, `${tag}-pid`);
    const script = `echo $$ > '${pidfX}'; i=0; line=$(head -c 4095 /dev/zero | tr '\\0' x); while [ $i -lt ${lines} ]; do echo "$line"; i=$((i+1)); ${fast ? '' : '[ $((i % 10)) -eq 0 ] && sleep 0.01; '}echo $i > '${prog}'; done; echo done > '${marker}'`;
    const logDir = path.join(h, '.vibespace', 'run-stream');
    const logOf = (pid) => path.join(logDir, `${pid}.log`);
    const plantNow = () => { if (!plant) return; const pid = Number(fs.readFileSync(pidfX, 'utf8')); fs.mkdirSync(logDir, { recursive: true, mode: 0o700 }); plant(logOf(pid), logDir, pid); };
    let got = 0, tCut = 0;
    const holdProducer = () => { try { const x = idOf(Number(fs.readFileSync(pidfX, 'utf8'))); if (x) orphanIds.push(x); } catch { /* it never wrote its number: the leg's own checks say so */ } }; // B-a2fc slice A3: taken BEFORE the cut, while it certainly runs — after it, a producer that reached its end has given its number back
    const cut = () => { if (tCut) return; holdProducer(); plantNow(); tCut = Date.now(); dmX._conn.mux.destroy(); }; // the hub's side only — the daemon is untouched
    const st = dmX.runStream('sh', ['-c', script], { by: 'system:test', onData: (b) => { got += b.length; if (stall && !tCut) { const t = Date.now(); while (Date.now() - t < 400) { /* the hub's loop is busy: no credit leaves */ } cut(); } }, timeoutMs: 60000 });
    if (!stall) { await until(() => fs.existsSync(pidfX), 3000, 20); await sleep(200); cut(); }
    const settled = await st;
    const gotAtCut = got;
    const landed = await until(() => fs.existsSync(marker), waitMs || (tag.startsWith('pre') ? 3000 : 10000), 100);
    const pid = Number(fs.readFileSync(pidfX, 'utf8'));
    const line = (() => { try { return Number(fs.readFileSync(prog, 'utf8').trim()); } catch { return null; } })();
    const logf = logOf(pid);
    const isFile = () => { try { return fs.lstatSync(logf).isFile(); } catch { return false; } };
    if (isFile()) await until(() => { try { return /ended: exit 0/.test(fs.readFileSync(logf, 'utf8')); } catch { return false; } }, tag === 'pre' ? 10 : 3000, 50);
    let logText = null; if (isFile()) { try { logText = fs.readFileSync(logf, 'utf8'); } catch { logText = null; } }
    return { settled, gotAtCut, landed: !!landed, ms: Date.now() - tCut, pid, alive: D.pidAlive(pid), line, logBytes: logText ? Buffer.byteLength(logText) : 0, logText, logEnds: !!(logText && /ended: exit 0\s*$/.test(logText)), logHead: !!(logText && /the hub's link was lost/.test(logText)) };
  };
  const o1 = await orphanLeg(dm5, home3, 'fix');
  ok(gateOf(o1.settled) && o1.settled.error === 'device link lost' && o1.gotAtCut > 0 && o1.gotAtCut < 4096000, `the link died MID-stream (the hub had ${o1.gotAtCut} of 4 096 000 bytes; the stream settled "${o1.settled && o1.settled.error}")`, o1);
  ok(gateOf(o1.landed) && !o1.alive, `the orphaned producer runs to its END: its marker landed ${o1.ms} ms after the cut (≤ 10 s), the process gone`, o1);
  ok(gateOf(o1.logHead) && gateOf(o1.logEnds) && o1.logBytes > 1000000, `the rest of its output is in ~/.vibespace/run-stream/<pid>.log (${o1.logBytes} bytes, a header naming the lost link, the exit at its end)`, { logBytes: o1.logBytes, logHead: o1.logHead, logEnds: o1.logEnds });
  // (verify r3 M2) THE LOG CANNOT BE WRITTEN and the child is PAUSED at the cut (the hub's consumer stalled): a Writable
  // that errors never emits 'drain' — the child paused on it stayed paused for good. <pid>.log planted as a symlink to
  // /dev/full (ENOSPC on the first write): the child must still run to its end.
  const devFull = (logf) => fs.symlinkSync('/dev/full', logf);
  const m2 = await orphanLeg(dm5, home3, 'fix-enospc', { stall: true, plant: devFull, lines: 4000, fast: true });
  ok(gateOf(m2.landed) && !m2.alive && m2.line === 4000 && m2.ms <= 10000, `the log cannot be written (<pid>.log → /dev/full) and the child was paused at the cut ⇒ it still runs to its END: marker ${m2.ms} ms after the cut, line ${m2.line} of 4000, the process gone`, { landed: m2.landed, ms: m2.ms, line: m2.line, alive: m2.alive });
  // (verify r3 L6) THE CAP IS PER FILE: a pid wrap appends to an existing <pid>.log — a full one (8 MiB + its two marker
  // lines, a previous process's) takes only this orphan's marker lines, never another 8 MiB
  const fullLog = (logf) => { fs.writeFileSync(logf, Buffer.alloc(8 * 1024 * 1024, 0x79)); fs.appendFileSync(logf, '\n[vibespace-agentd 2026-09-24T00:00:00.000Z] log capped at 8388608 bytes — output past this point is dropped\n[vibespace-agentd 2026-09-24T00:00:01.000Z] pid 1 ended: exit 0\n'); };
  const plantedBytes = 8 * 1024 * 1024 + Buffer.byteLength('\n[vibespace-agentd 2026-09-24T00:00:00.000Z] log capped at 8388608 bytes — output past this point is dropped\n[vibespace-agentd 2026-09-24T00:00:01.000Z] pid 1 ended: exit 0\n');
  const l6 = await orphanLeg(dm5, home3, 'fix-full', { plant: fullLog, lines: 2000 });
  ok(gateOf(l6.landed) && l6.logBytes > plantedBytes && l6.logBytes - plantedBytes < 1024 && !/x{64}/.test(l6.logText || '') && gateOf(/this file is at its 8388608-byte cap/.test(l6.logText || '')) && verdictOf(l6.logEnds), `a full <pid>.log from a previous process (pid wrap) ⇒ the orphan adds only its marker lines (+${l6.logBytes - plantedBytes} bytes on ${plantedBytes}, none of its output), saying the file is at its cap; the child still ran to its end`, { landed: l6.landed, logBytes: l6.logBytes, plantedBytes });
  dm5.stop(); killDaemon(home3);
  // CONTROL: the pre-fix daemon (the bundle without the orphan resume) leaves the same producer PAUSED for good
  const bText = fs.readFileSync(BUNDLE, 'utf8');
  const orphanLine = 'for (const rec of streamChans.values()) orphanRunStream(rec, reason);';
  ok(bText.split(orphanLine).length === 2, 'CONTROL setup: the bundle spells the orphan resume once');
  fs.mkdirSync(copyDir, { recursive: true });
  const preBundle = path.join(copyDir, 'vibespace-agentd-noorphan.js');
  fs.writeFileSync(preBundle, bText.replace(orphanLine, ''));
  const dmPre2 = deviceOn(home4, preBundle);
  const o2 = await orphanLeg(dmPre2, home4, 'pre');
  const line2 = o2.line; await sleep(600);
  const line3 = (() => { try { return Number(fs.readFileSync(path.join(work, 'pre-progress'), 'utf8').trim()); } catch { return null; } })();
  ok(!o2.landed && gateOf(o2.alive) && line2 != null && line2 < 1000 && line3 === line2 && o2.logBytes === 0, `CONTROL: the pre-fix daemon leaves the producer PAUSED — alive, its marker absent 3 s after the cut, frozen at line ${line2} of 1000 (still ${line3} later), no log`, o2);
  dmPre2.stop(); killDaemon(home4);
  // (verify r3) the two new controls — pre-fix bundles written through scripts/mutant-copy.mjs (`selfPath`: the daemon
  // copy keeps its own __filename; only `require` resolves beside the real bundle)
  // (B-e55c) the shipped bundle has no left margin — build:agentd strips it (scripts/agentd-bundle-strip.mjs) — so each anchor
  // starts at a line's first character
  const m2Err = '\nout.on("error", () => {\nout = null;\nresumeChild();\n});\n';
  const m2Arm = '\nw.on("error", go);\nw.on("close", go);\n';
  const l6Seed = '\ntry {\nconst st0 = fs.statSync(file);\nif (st0.isFile()) written = st0.size;\n} catch {\n}\n';
  ok(verdictOf([m2Err, m2Arm, l6Seed].every((x) => bText.split(x).length === 2)), 'CONTROL setup: the bundle spells the errored-log resume, the drain/error/close arming and the per-file seed once each');
  const preM2 = MUT.write('data/bin/vibespace-agentd.js', bText.replace(m2Err, '\nout.on("error", () => {\nout = null;\n});\n').replace(m2Arm, '\n'), 'prem2', { selfPath: true });
  const dmPre5 = deviceOn(home5, preM2);
  const c2 = await orphanLeg(dmPre5, home5, 'pre-enospc', { stall: true, plant: devFull, lines: 4000, fast: true, waitMs: 6000 });
  ok(!c2.landed && gateOf(c2.alive) && c2.line != null && c2.line < 4000, `CONTROL: the pre-fix bundle (resume on 'drain' only, an errored log never resumes) leaves the child FROZEN — alive, marker absent 6 s after the cut, stuck at line ${c2.line} of 4000`, { landed: c2.landed, alive: c2.alive, line: c2.line });
  dmPre5.stop(); killDaemon(home5);
  const preL6 = MUT.write('data/bin/vibespace-agentd.js', bText.replace(l6Seed, '\n'), 'prel6', { selfPath: true });
  const dmPre6 = deviceOn(home6, preL6);
  const c6 = await orphanLeg(dmPre6, home6, 'pre-full', { plant: fullLog, lines: 2000, waitMs: 10000 });
  ok(gateOf(c6.landed) && c6.logBytes - plantedBytes > 1024 * 1024, `CONTROL: the pre-fix bundle (the cap per orphan event) appends up to another 8 MiB to a full <pid>.log (+${c6.logBytes - plantedBytes} bytes on ${plantedBytes})`, { landed: c6.landed, logBytes: c6.logBytes });
  dmPre6.stop(); killDaemon(home6);
  for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 3 })) ok(verdictOf(r.pass), '§tree ' + r.name + (r.pass ? '' : ' — ' + r.detail));
}
// ── design 014 D1 (lane desktop-vnc-native): a Windows / macOS machine's WHOLE DESKTOP over a REAL agent. The daemon
// is this Linux box's; a handle that REPORTS darwin / win32 (its status only — every op is the real daemon's) stands in
// for the owner's machines, and the machine's "5900" is a FAKE RFB server on this host. Needs no xpra. ──
console.log('§D014 the whole desktop over a real agent: the probe through its tcp-connect, Run on its desktop through its run-cmd, the TightVNC install slot');
{
  const net = require('net');
  const A = require(path.join(REPO, 'src/desktop-apps.js'));
  const home7 = scratchHome('dsremote-home7', fs, ['.vibespace']);
  process.on('exit', () => { killDaemon(home7); try { fs.rmSync(home7, { recursive: true, force: true }); } catch { } });
  const real = deviceOn(home7);
  await real.connect();
  const as = (platform, over = {}) => new Proxy(real, { get(t, k) { if (k === 'status') return () => { const s = t.status(); return { ...s, info: s.info ? { ...s.info, platform } : s.info }; }; if (k in over) return over[k]; const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; } });
  // the machine's own VNC server: Apple's greeting, ARD only (a Mac with Screen Sharing on, no VNC-password option)
  const vncConns = [];
  const fakeMac = net.createServer((s) => { vncConns.push(s); s.on('error', () => { }); s.write('RFB 003.889\n'); s.once('data', () => s.write(Buffer.from([1, 30]))); });
  await new Promise((r) => fakeMac.listen(0, '127.0.0.1', r));
  const macPort = fakeMac.address().port;
  const logs = [];
  const quiet = { log: (m) => logs.push(String(m)), warn: (m) => logs.push(String(m)) };
  const mk = (map, opts = {}) => ACC.create({ hosts: { ...hostsFor(map), list: () => Object.keys(map).map((id) => ({ id, name: id, transport: 'dial', online: true })), linkState: () => 'online', connectedDevice: (h) => map[h] || null }, install: false, tmpBase: work, log: quiet, vncPort: macPort, probeMs: 3000, ...opts });
  const accR = mk({ 'mac-r': as('darwin'), 'win-r': as('win32'), 'lin-r': real });
  const rows = await accR.machines();
  const macRow = rows.find((r) => r.hostId === 'mac-r'), linRow = rows.find((r) => r.hostId === 'lin-r');
  const brief = (x) => x && { code: x.code, auth: x.auth, vnc: x.vnc, platform: x.platform };
  ok(gateOf(macRow) && macRow.code === 'desktop_ready' && macRow.auth === 'ard' && macRow.vnc.server === '003.889' && gateOf(linRow) && linRow.code === 'ready' && !('vnc' in linRow), 'the probe rides the REAL agent\'s tcp-connect: the Mac row is desktop_ready (ARD), the Linux row unchanged', { mac: brief(macRow), lin: brief(linRow) });
  ok(vncConns.length === 2 && verdictOf(await until(() => vncConns.every((s) => s.destroyed || s.readableEnded), 3000)), 'ONE probe connection per Windows / macOS row (the Mac, the Windows box — the Linux row none), each closed before any sign-in', vncConns.length);
  const accDead = mk({ 'mac-r': as('darwin') }, { vncPort: 9 });
  let dead = null; try { await accDead.openMachineDesktop('mac-r'); } catch (e) { dead = e; }
  ok(gateOf(dead) && dead.code === 'no_vnc' && dead.vnc.code === 'no_listener', 'nothing on the machine\'s port ⇒ no_vnc / no_listener through the real agent', dead && dead.vnc);
  ok(JSON.stringify(real.status().info.capabilities) === JSON.stringify(['probe', 'transcript-op', 'transcript-picture', 'pipe-detach' /* B-beaf: a CLOSE on a pipe session's channel ends its tail */, 'pipe-attach-end' /* B-5a4d: an attach at its file's end */, 'device-key', 'hub-key', 'answer-bounds' /* lane lg-remote-hardening (q-042 D8): an over-long answer or push is refused by name, the link kept */, 'producer-bounds' /* B-5278 unit 2: each producer bounded by construction — the hub lowers its caps for this agent (answer-caps BOUNDED_CAPS) */, 'probe-sandbox' /* lane lg-providers (r5751) */, 'kill-result' /* B-0bd4 U0 */, 'usage-scan', 'usage-scan-hub-cursor', 'discovery-claims', 'discovery-pid-start' /* B-55ac */, 'place-secret', 'quota-refresh', 'quota-refresh-bearer-law' /* B-5e0d: this agent's quota-refresh never sends a long-lived token */, 'settings-reveal' /* B-cef0 U1 */, 'usage-events', 'pool-orders', 'sysinfo', 'dir-collect' /* r1636: the folder field's facts collected HERE (src/dir-collect.js; the hub plans and shapes) — an agent without it is asked nothing (the hub keeps the sh road) */, 'design-fs', 'session-events', 'proc-list', 'left-behind' /* B-69a7: a READ of what a stopped turn's tool left (pid, name, start only) */, 'left-behind-end' /* B-69a7 (b): a person's press on that line, ended HERE (each row re-proven) */, 'settings-merge' /* B-e7c0: a subscription pick's merge of the person's own settings file, made HERE */, 'peer-post', 'opencode-serve', 'opencode-serve-word', 'browser-serve', 'browser-builds', 'browser-remove', 'browser-end-daemon', 'browser-stop-facts' /* B-e799: the stop answers its outcome in fields */, 'browser-owner' /* row B-456e */, 'desktop-serve', 'picture-file', 'window-track', 'window-pin', 'dial-status', 'run-shell', 'app-install', 'fs-portable', 'fs-write-stream', 'read-range-counted', 'desktop-apps-list', 'display-facts', 'remoteapp-facts', 'codex-own-thread' /* B-7e2d (主开发 r14696 / r14710) */, 'run-stream-end' /* r10878 (2) */, 'claude-own-conversation' /* row B-8656 */, 'claude-terminals-say' /* row B-1c52 */, 'locale-facts' /* row B-1c15 */, 'socks-reach' /* row B-1c15 */, 'codex-front' /* row B-9a0f */, 'probe-programs' /* row B-6631 */, 'program-act' /* row B-6631 */, 'cli-level' /* B-24e2: probe-cli answers `level` for the build a conversation runs (an agent without it is asked nothing) — placed before the stream run: suites pin the list's head, its last twelve and its tail */, 'dtach-fact' /* B-fb3d (主开发 r15441 3): probe-cli with `dtach` */, 'transcript-folds' /* E3 (lane lg-store-writes, 主开发 r7106) */, 'gap-snap' /* E1 (主开发 r8097 / r8119): this agent's gap info and slabs keep the ONE cut rule (its unstamped ceiling snapped on the file, its slab run-snapped when the hub asks `snap`) — a hub asks an agent's gap ONLY when it names this; else its own road on its own copy */, 'gap-results' /* THE SLAB's RESULTS (主开发 r10681, lane lg-rewind): this agent's slab draws the calls it leaves open WITH their results when the hub asks `results` (inside the page's wait it hands down, `waitMs`), and says every cause BY NAME as its answer ({ refused }) — a hub asks it so ONLY when it names this; else the old slab, the older agent's road */, 'gap-parts' /* 主开发 r16099: the ONE cut rule reads a message whose parts do not touch */, 'read-once' /* 主开发 r16307 */, 'peer-state' /* B-95fc U1: is a conversation running here and its inbox open (an agent without it is asked nothing) */, 'folder-secret', 'input-lost' /* B-4f35: an input its living program could not be handed is said */, 'peer-post-wait' /* B-95fc U2: peer-post's waitMs — the machine waits for its own registry record, then posts */, 'sent-rows' /* B-9a2e: a transcript op's params may carry {id: rows} — what VibeSpace sent, held for that op's reads */, 'stream-offer', 'input-events', 'stream-facts', 'stream-screen', 'stream-mac', 'stream-window', 'stream-windows', 'settings-open', 'desktop-grab', 'desktop-input', 'stream-mic', 'stream-audio']), 'no new device op but B-7e2d\'s codex-own-thread (r14696): the agent\'s hello names (+ dc-twins design-fs, the Design window\'s folder op) the capabilities it named at ed1e0b83 + the two this release\'s other lanes added (remote-profile-start browser-remove, windows-device-fs fs-portable — the 2.369.204 integration) + exit-transfer\'s fs-write-stream (a push, 2.369.205) + machine-desktop-apps\' desktop-apps-list (the installed-apps LIST, 2.369.252 — not the rung) + machine-app-crop\'s window-track / window-pin (one app\'s own window — route ② of B-bb0b, its own ops); lane remoteapp-r1b\'s remoteapp-facts (the RemoteApp settings card\'s read-only facts, not the rung); lane stream-p1a-transport\'s stream-offer / input-events (the WebRTC stream rung\'s own ops + THE injector — beside the VNC picture, never instead of its doors); lane stream-p1b-screen\'s stream-facts / stream-screen (the screen source\'s facts op + the capability that the agent captures its own screen — the stream rung\'s, not the VNC rung\'s); lane stream-p3m-build\'s stream-mac (a Mac\'s screen helper) + stream-window (ONE window as the stream — a Mac\'s or a Windows machine\'s, lane stream-p2w-build); stream-windows (its picker op\'s own word — int304); lane stream-mac-stall\'s settings-open (「打开系统设置」 shows the pane ON the Mac — the strip\'s door, not a rung); lane desktop-handover\'s desktop-grab / desktop-input (ops on a live stream session — an agent the owner handed the desktop to, not a rung); lane ledger-dedup-law\'s usage-scan-hub-cursor (2.369.362 — the hub keeps the usage cursor: a FLAG of the usage-scan op, its cursor on stdin; the three touches: its answer is usage-scan\'s own channel stream (no reply op added), no unsolicited push, no watch to re-arm); lane bl-keys-misc\'s pipe-attach-end (B-5a4d, 2.369.424 — attach-pipe-session\'s offset \'end\', a FLAG of the existing attach op; the three touches: its answer is the attach\'s own pipe-session-open + byte channel (no reply op added to the id-keyed set), an older agent is never asked it (the client refuses \'end\' by name, nothing sent), no watch to re-arm on reconnect); 主开发 r15982\'s folder-secret (a FLAG of the existing serve-folder: its answer is that op\'s own reply, an older agent is never sent one, no push and no watch); the whole-desktop VNC rung still rides tcp-connect + run-cmd', real.status().info.capabilities);

  // RUN ON ITS DESKTOP — the darwin argv runs for real (the agent's run-cmd; /bin/sh exists here too)
  const out = path.join(work, 'd014-run.txt');
  const line = `printf a > '${out}' && sleep 2 && printf b >> '${out}'`;
  const t0 = Date.now();
  const r = await accR.runOnDesktop('mac-r', line);
  const took = Date.now() - t0;
  ok(gateOf(r.ok) && r.shown === line && took < 1800, `the answer comes at once (${took} ms — the command is DETACHED: its sleep 2 still runs) and shows the command as itself`, { r, took });
  ok(verdictOf(await until(() => fs.existsSync(out) && fs.readFileSync(out, 'utf8') === 'a', 1500)), 'the first half ran…');
  ok(verdictOf(await until(() => fs.existsSync(out) && fs.readFileSync(out, 'utf8') === 'ab', 5000)), '…and the `&&` half after it: the line ran WHOLE, as ONE command');
  const hid = path.join(work, 'd014-hidden.txt');
  let e1 = null; try { await accR.runOnDesktop('mac-r', `touch '${hid}'${String.fromCodePoint(0x202e)}`); } catch (e) { e1 = e; }
  let e2 = null; try { await accR.runOnDesktop('mac-r', `touch '${hid}'\ntouch '${hid}2'`); } catch (e) { e2 = e; }
  await sleep(300);
  ok(gateOf(e1) && e1.code === 'hidden_chars' && gateOf(/U\+202E/.test(e1.message)) && gateOf(e2) && e2.code === 'multi_line' && !fs.existsSync(hid) && !fs.existsSync(hid + '2'), 'a hidden character / a line break is refused BY NAME before anything runs (nothing was created)', [e1 && e1.code, e2 && e2.code]);
  let e3 = null; try { await accR.runOnDesktop('lin-r', 'xterm'); } catch (e) { e3 = e; }
  ok(gateOf(e3) && e3.code === 'not_desktop_machine', 'a Linux machine is refused not_desktop_machine (its apps keep their own windows)', e3 && e3.code);
  ok(!logs.some((l) => l.includes('printf a')), 'the hub log says a command ran (its length), never its text', logs.filter((l) => /started on/.test(l)));
  // verify r1 F4: audited like an exit run — ONE line of the exit proxy's audit per run / refused line, a row of the owner's
  // "Commands run on {machine}" list (exit-reach runRow), no conversation key (an agent's `vibespace-exit runs` never lists it)
  { const aud = []; const accA = mk({ 'mac-r': as('darwin') }, { audit: (l) => aud.push(l) }); const ER = require(path.join(REPO, 'src/exit-reach.js'));
    const okLine = `printf c > '${path.join(work, 'd014-audit.txt')}'`;
    await accA.runOnDesktop('mac-r', okLine); let ref = null; try { await accA.runOnDesktop('mac-r', `echo a${String.fromCodePoint(0xe0041)}`); } catch (e) { ref = e; }
    const rows = aud.map((l) => ER.runRow({ ...l, at: 1, id: 'x' }));
    ok(aud.length === 2 && aud[0].cmd === okLine && aud[0].by === 'user' && aud[0].ok === true && aud[0].code === 0 && aud[0].sessionKey === null && gateOf(rows[0]) && rows[0].outcome === 'ran' && gateOf(ref) && ref.code === 'hidden_chars' && aud[1].refusal === 'hidden_chars' && gateOf(rows[1]) && rows[1].outcome === 'refused', 'every run and every refused line is ONE exit-audit line, a row of the owner\'s Commands list (verify r1 F4)', aud);
    const srvSrc = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    ok(verdictOf(/desktop-access\.js'\)\.create\(\{[^\n]*audit: \(line\) => \{ try \{ return exitProxy\.audit\(line\);/.test(srvSrc)), 'server.js hands the access layer the exit proxy\'s ONE audit writer'); }

  // THE TIGHTVNC INSTALL: the plan from the agent's hello, the frozen flags, the ONE slot, no_admin, done = the probe
  const plan = await accR.installPlan('win-r', 'tightvnc');
  const starter = Buffer.from(plan.plan.argv[plan.plan.argv.length - 1], 'base64').toString('utf16le');
  const inner = Buffer.from(/'-EncodedCommand','([^']+)'/.exec(starter)[1], 'base64').toString('utf16le');
  ok(gateOf(plan.plan.ok) && plan.plan.flags.join(' ') === A.TIGHTVNC.flags.join(' ') && gateOf(inner.includes(`/qn /norestart ${A.TIGHTVNC.flags.join(' ')} VALUE_OF_PASSWORD="' + $p + '"`)) && inner === plan.plan.commands.join('\n') && verdictOf(plan.digest), 'the plan names the frozen flags, and what Windows runs elevated IS the shown commands');
  let macPlan = null; try { macPlan = (await accR.installPlan('mac-r', 'tightvnc')).plan; } catch (e) { macPlan = { code: e.code }; }
  ok(gateOf(macPlan) && macPlan.code === 'not_windows', 'a Mac is planned not_windows (it switches Screen Sharing on instead)', macPlan);
  let release = null; const runs = [];
  const accI = mk({ 'win-r': as('win32', { runStream: (cmd, args, o) => { runs.push([cmd, args.length]); o.onData?.(Buffer.from('Windows granted no administrator rights: The operation was canceled by the user.\n')); return new Promise((res) => { release = res; }); } }) });
  const first = accI.installPackage('win-r', { what: 'tightvnc', expectDigest: plan.digest });
  await until(() => !!release, 3000);
  let busy = null; try { await accI.installPackage('win-r', { what: 'tightvnc' }); } catch (e) { busy = e; }
  ok(gateOf(busy) && busy.code === 'busy' && verdictOf(accI.installBusy('win-r')), 'ONE install per machine: a second press while Windows waits for its Yes is busy', busy && busy.code);
  release({ code: A.TIGHTVNC_NO_ADMIN_EXIT });
  let na = null; try { await first; } catch (e) { na = e; }
  ok(gateOf(na) && na.code === 'no_admin' && gateOf(na.plan) && gateOf(na.plan.commands) && !accI.installBusy('win-r') && runs.length === 1 && runs[0][0] === 'powershell.exe', 'nobody clicked Yes there ⇒ no_admin by name, the plan handed back (its commands for an administrator PowerShell), the slot free', na && na.code);
  let pc = null; try { await accI.installPackage('win-r', { what: 'tightvnc', expectDigest: 'not-the-shown-plan' }); } catch (e) { pc = e; }
  ok(gateOf(pc) && pc.code === 'plan_changed' && runs.length === 1, 'a press naming another plan than the one shown ⇒ plan_changed, nothing run', pc && pc.code);
  const accOk = mk({ 'win-r': as('win32', { runStream: async () => ({ code: 0 }) }) });
  const done = await accOk.installPackage('win-r', { what: 'tightvnc', expectDigest: plan.digest });
  ok(gateOf(done.ok) && gateOf(done.after) && gateOf(done.after.ok) && done.after.auth === 'ard', 'the install exits 0 ⇒ done is judged by the 5900 probe afterwards (through the real agent)', done.after);
  const everything = JSON.stringify(logs);
  ok(!/VALUE_OF_PASSWORD="?[^"' ]/.test(everything) && verdictOf(logs.some((l) => /Windows asks for administrator rights on that machine's screen/.test(l))), 'the hub log names the install and the UAC step — no password anywhere (it is typed on that machine)');
  // (lane mirror-green-212) A SERVER THAT SPEAKS FIRST over the real agent's tcp-connect, the hub's loop STALLED 150 ms
  // between the ask and the resume — a loaded runner: the 2.369.212 Actions mirror lost the greeting twice ("silent").
  // The fake RFB server is ANOTHER process, so it accepts and speaks while this one stalls: the agent's tcp-open and the
  // greeting reach the hub in ONE read, before tcpForward's caller has set onData. Judged by arrival, not by a clock:
  // each chunk is stamped as it reaches the handle's session, before or after the probe attached its consumer.
  {
    const cp = require('child_process');
    const marks = path.join(work, 'mg212-greetings'); fs.writeFileSync(marks, '');
    const kid = cp.spawn(process.execPath, ['-e', `const net = require('net'), fs = require('fs'); const s = net.createServer((c) => { c.on('error', () => { }); c.write('RFB 003.889\\n', () => fs.appendFileSync(${JSON.stringify(marks)}, 'x')); }); s.listen(0, '127.0.0.1', () => console.log(s.address().port));`], { stdio: ['ignore', 'pipe', 'inherit'] });
    process.on('exit', () => { try { kid.kill('SIGKILL'); } catch { } });
    const kidPort = await new Promise((r) => kid.stdout.once('data', (d) => r(Number(String(d).trim()))));
    const spin = (done) => { while (!done()); };
    async function stalledProbes(dm, n, waitMs) {
      const early = new Set(), attached = new Set(), sessions = dm._conn.sessions, set0 = sessions.set.bind(sessions);
      sessions.set = (chan, s) => set0(chan, { ...s, onData: (b) => { if (!attached.has(chan)) early.add(chan); s.onData(b); } });
      let seen = 0;
      for (let i = 0; i < n; i++) {
        const k = fs.statSync(marks).size;
        const asked = dm.tcpForward(kidPort);
        // the ask is on the wire (tcpForward writes it in microtasks); stall until the server has spoken, then 150 ms more
        setImmediate(() => { const t = Date.now() + 3000; spin(() => fs.statSync(marks).size > k || Date.now() > t); const t2 = Date.now() + 150; spin(() => Date.now() > t2); });
        const h = await asked;
        if (await new Promise((res) => { const t = setTimeout(() => res(false), waitMs); attached.add(h.chan); h.onData = (d) => { clearTimeout(t); res(String(d).startsWith('RFB 003.889')); }; })) seen++;
        h.close();
      }
      delete sessions.set;
      return { n, seen, early: early.size };
    }
    const fx = await stalledProbes(real, 40, 3000);
    ok(fx.seen === 40 && fx.early >= 1, `a server that speaks first, the hub stalled 150 ms between the ask and the resume ⇒ the greeting is seen ${fx.seen}/40 (${fx.early} of them reached the handle BEFORE its consumer was attached — kept, then handed over)`, fx);
    const MT = mutantCopies('dsremote-tcp', REPO);
    const cText = fs.readFileSync(path.join(REPO, 'src/agentd/client.js'), 'utf8');
    const FIX_H = 'const handle = { chan, get onData() { return dataFn; }, set onData(f) { dataFn = f; drain(); }, get onClose() { return closeFn; }, set onClose(f) { closeFn = f; drain(); } };';
    const FIX_S = 'conn.sessions.set(chan, { manualCredit: true, onData: (b) => { came += b.length; if (dataFn && !early.length) hand(b); else early.push(b); }, onFarClose: () => { noMore(); far = true; lastOf(); }, onClose: () => { noMore(); far = false; closed = true; drain(); }, onWritable: () => { try { handle.onWritable?.(); } catch { } } });';   // the session line as the separation's piece 1 left it (its onWritable: a write that said false hears the drain)
    ok(cText.split(FIX_H).length === 2 && cText.split(FIX_S).length === 2, 'CONTROL setup: the client spells the early-chunk handle and its session once each');
    const preC = MT.load('src/agentd/client.js', editAnchor(editAnchor(cText, FIX_H, 'const handle = { chan, onData: null, onClose: null };', "src/agentd/client.js"), FIX_S, 'conn.sessions.set(chan, { onData: (b) => handle.onData?.(b), onClose: () => handle.onClose?.() });', "src/agentd/client.js"), 'pretcp');
    const home8 = scratchHome('dsremote-home8', fs, ['.vibespace']);
    process.on('exit', () => { killDaemon(home8); try { fs.rmSync(home8, { recursive: true, force: true }); } catch { } });
    process.env.HOME = home8; process.env.VIBESPACE_AGENTD_ROOT = rootOf(home8);
    const data8 = path.join(home8, 'hub-data'); fs.mkdirSync(data8, { recursive: true }); started.push(home8);
    const dmPre = new preC.DeviceManager({ dataDir: data8, bundlePath: BUNDLE, version: '0.0.0-t', nodeModules: path.join(REPO, 'node_modules'), log: () => { } });
    await dmPre.connect();
    const pre = await stalledProbes(dmPre, 10, 500);
    ok(pre.early >= 1 && pre.seen === pre.n - pre.early, `CONTROL: the pre-fix handle (onData null until the caller resumes) LOSES every greeting that came before its consumer — ${pre.n - pre.seen} of ${pre.n} lost, ${pre.early} arrived early`, pre);
    for (const r of copiesCensus(MT.files, MT.dir, REPO, { minCopies: 1 })) ok(verdictOf(r.pass), '§tree (tcp control) ' + r.name + (r.pass ? '' : ' — ' + r.detail));
    dmPre.stop(); killDaemon(home8); kid.kill('SIGKILL');
  }
  for (const s of vncConns) s.destroy();
  fakeMac.close(); accR.shutdown(); accDead.shutdown(); accI.shutdown(); accOk.shutdown();
  real.stop(); killDaemon(home7);
}
process.env.HOME = realHome;

console.log(fail ? `\n${fail} FAILED (${pass} passed, ${skipped} skipped)` : `\nALL PASS (${pass}${skipped ? `, ${skipped} skipped` : ''})`);
process.exit(fail ? 1 : 0);
