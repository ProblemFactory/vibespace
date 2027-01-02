#!/usr/bin/env node
// ROW B-54e3 (主开发 r15625 (b)): A READER SLOWER THAN ITS WRITER. The hub stands between two sockets on every forward and in the browser's
// mediating proxy; it read the far side at full speed and wrote on, so a client that stopped reading kept ALL that the browser sent in the
// hub's memory, with nothing to end it. No browser and no vendor call: a stand-in browser, a stand-in device agent (agentd's own
// tcp-connect lines over the real Mux), a far TCP server and the clients in THIS process; the REAL slow-reader, mediator, forwards and
// device client in it and in two children:
//   ① THE RULE, pure: when it pauses and goes on (the live view's own numbers), what the quiet clock counts, what it never ends; fifty rounds
//      of a pause and a going on leave no listener and no clock behind
//   ② THE HUB'S MEMORY, a child each: 45 MB, and what the kernels may take, sent to a client that reads nothing, on three roads (this machine, a paired one, the raw
//      road): the form as it was holds all that the kernels on the way do not take, this one a stated bound (how much they take is the machine's own, printed)
//   ③ THE OTHER FORWARDS, both ways at once: a port forward (a paired machine's, a LAN one), a desktop's picture, a mounted folder, an exit,
//      a paired browser: the near side rests, then reads on: every byte in its order, then the end; another connection answers meanwhile. The same
//      for a caller that ended its writing side with its request (curl, rclone), on the five that keep such a one
//   ③b A FAR SIDE THAT CLOSES: while its reader rests (the last part comes before the end does), while its client sends (read on, never at
//      rest for good), a link that drops; an exit whose far side has not greeted yet, and one that ends instead
//   ④ THE END BY TIME: that client's connection alone, by name; the paired machine's forward judges only a client that dialed it itself; a
//      slow client that reads is never ended, one that reads less than a kernel's step in the whole bound is (the limit); what waits for the
//      vault's scrub is counted, and its order stands
//   ⑤ WHAT A REST MAKES LATE: a login filled and gone again meanwhile (in a tab opened meanwhile too), a download folder's bound; and the other way, a client that sends
//      more than its browser takes. RED: each
// Port 0, scratch dirs only.
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { channel } from 'node:diagnostics_channel';
import { fork } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { kernels, systemRoom, sendMost, toIt, fromIt } from './lib/kernel-room.mjs';   // how much the kernels on the way took, for the log alone; and the most that they may

const require = createRequire(import.meta.url);
const SELF = fileURLToPath(import.meta.url), REPO = path.resolve(path.dirname(SELF), '..');
const { WebSocket, WebSocketServer } = require('ws');
const { drainMark } = require('../src/ws-keepalive.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** how long what is EXPECTED to come is waited for: far past what a crowded machine needs (at load 78 the vault's leg was not done after nine seconds), and clearly less
 *  than the thirty after which the WebSocket library itself destroys a connection whose closing handshake never came: past those a hub that forgot to end one reads as one
 *  that ended it. A red copy that waits its whole time out names a short one of its own */
const LONG = 20000;
const until = async (f, ms = LONG, every = 10) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(every); } };
const listen = (srv, at = '127.0.0.1') => new Promise((res, rej) => { srv.once('error', rej); srv.listen(0, at, () => res(srv.address().port)); });
const MB = 1e6, mb = (n) => Math.round(n / 1e5) / 10;
/** WHAT THE KERNELS OF ONE CONNECTION MAY TAKE HERE (4 MB on most machines, 33 on one): every scene sends so much more than it is to see standing, for what they take is the machine's own. `more(n)`: that, in messages of `n` bytes */
const ROOM = sendMost(), more = (n) => Math.ceil(ROOM / n), FLOOD = 900000, CALLS = 70 + 5 * Math.ceil(2 * ROOM / (5 * FLOOD));   // (five at a time, over two connections)
const quiet = { log() { }, info() { }, warn() { }, error() { } };
const F_SLOW = 'src/slow-reader.js', F_MED = 'src/server/cdp-mediator.js', F_ACC = 'src/server/browser-access.js', F_LINK = 'src/agentd/client.js', F_PF = 'src/port-forward.js', F_EXIT = 'src/exit-proxy.js';

/** A hub's own link to the stand-in device agent: the real DeviceManager over a stream. */
async function deviceLink(port, tag, { DeviceManager } = require('../' + F_LINK)) {
  const sock = net.connect({ host: '127.0.0.1', port }); sock.setNoDelay(true); sock.on('error', () => { });
  await new Promise((res, rej) => { sock.once('connect', res); sock.once('error', rej); });
  const dir = scratchDir('slow-reader-' + tag);
  return Object.assign(new DeviceManager({ dataDir: dir, bundlePath: path.join(dir, 'no-bundle.js'), version: '0.0.0', transport: { kind: 'stream', getStream: () => sock, hostToken: 'device-fixture-' + 'secret' }, log: () => { } }), { cutLink: () => sock.destroy() });
}
const labHosts = (dm) => ({ isLocal: (h) => !h || h === 'local', get: () => ({ id: 'lab' }), deviceBounded: async () => dm, device: async () => dm });

// ═══ A HUB (a child): `cure` = the tree; `release` = the forms as they were, laid in the place of src/slow-reader.js before anything loads it ═══
async function hub(form) {
  // every byte its own sockets have read, those it accepted and those it opened: what says that it reads on
  const socks = new Set(); let readBefore = 0;
  for (const name of ['net.server.socket', 'net.client.socket']) channel(name).subscribe(({ socket }) => { socks.add(socket); socket.once('close', () => { socks.delete(socket); readBefore += socket.bytesRead; }); });
  if (form === 'release') {
    const at = require.resolve('../src/slow-reader.js'), real = require(at);
    require.cache[at].exports = { ...real,
      wsFlow: (o) => ({ ...real.wsFlow({ ...o, endMs: 0 }), sent() { } }),
      toSocket: (_h, sock) => (b) => { try { sock.write(b); } catch { /* gone */ } },
      fromSocket: (h) => (b) => { try { h.write(b); } catch { /* gone */ } } };
  }
  const med = require('../' + F_MED).create({ log: quiet });
  let dm = null, access = null, mount = null;
  const does = {
    async link({ port }) { dm = await deviceLink(port, form); access = require('../' + F_ACC).create({ hosts: labHosts(dm), install: false, log: quiet }); return {}; },
    async grant({ key, upstream }) { return { url: (await med.grantFor({ profileId: 'bp-' + key, browserKey: 'k-' + key, upstream, targetIds: ['T1'], mode: 'scope' })).url }; },
    async forward({ url }) { return { url: (await access.forwardCdp('lab', Number(new URL(url).port), { remoteUrl: url })).url }; },
    /** the six forwards of ③, each to the far server's port */
    async six({ port, lan, lanPort }) {
      const { PortForwardManager } = require('../src/port-forward.js'), { ExitProxyManager } = require('../src/exit-proxy.js');
      const dir = scratchDir('slow-reader-six-' + form), hosts = labHosts(dm);
      const pf = new PortForwardManager({ hosts, dataDir: dir }), row = (id, hostId, remotePort, targetHost = '') => ({ id, hostId, remotePort, targetHost });
      const rows = [row('pf-1', 'lab', port), row('pf-2', '__local__', lanPort, lan)]; pf._state.forwards.push(...rows);
      const ex = new ExitProxyManager({ hosts: { ...hosts, deviceBounded: async () => Object.assign(Object.create(dm), { serveSocks: async () => ({ port }) }) }, dataDir: dir });
      ex._credOk = () => true;
      require('../src/server/child-starter.js').setChildStarter({ run: async () => ({ started: true, code: 0 }) });   // the mount's `ls`: it is up
      const rclone = path.join(dir, 'rclone'), mp = path.join(dir, 'mp'); fs.mkdirSync(mp); fs.writeFileSync(rclone, '#!/bin/sh\nexec /bin/sleep 60\n', { mode: 0o755 });
      mount = await require('../src/device-mount.js').deviceFolderMount({ device: { serveFolder: async () => ({ port }), unserveFolder: async () => { }, tcpForward: (p) => dm.tcpForward(p) }, remotePath: '/made-up', mountpoint: mp, rcloneBin: rclone, preCleaned: true, canRelease: () => false });
      const desk = require('../src/server/desktop-access.js').create({ hosts, install: false, log: quiet });
      return { 'a port forward, paired': (await pf._start(rows[0])).localPort, 'a port forward, LAN': (await pf._start(rows[1])).localPort, 'a desktop\'s picture': (await desk.forwardPort('lab', port)).localPort, 'a mounted folder': mount.bridgePort,
        'an exit': (await ex._forward({ id: 'lab', name: 'lab' }, { by: 'system:suite' })).localPort, 'a paired browser': Number(new URL((await access.forwardCdp('lab', port, { remoteUrl: `ws://127.0.0.1:${port}/x` })).url).port) };
    },
    async mem() { global.gc(); global.gc(); const m = process.memoryUsage(); return { n: m.external + m.heapUsed, read: [...socks].reduce((n, x) => n + x.bytesRead, readBefore) }; },
    async end() { if (mount) { await mount.teardown(); await sleep(400); } return {}; }, // its stand-in rclone is ended by the mount's own teardown
  };
  process.on('message', async (m) => { let r; try { r = await does[m.cmd](m.a || {}); } catch (e) { r = { failed: String((e && e.stack) || e).slice(0, 600) }; } process.send({ n: m.n, r }); });
  process.on('disconnect', () => process.exit(0));
  process.send({ up: true });
}

// ═══ THIS PROCESS ═════════════════════════════════════════════════════════════
const kids = new Set(), closers = [];
process.on('exit', () => { for (const k of kids) { try { k.kill('SIGKILL'); } catch { /* gone */ } } });
async function kid(form) {
  const k = fork(SELF, ['hub', form], { execArgv: ['--expose-gc'], stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); kids.add(k);
  let n = 0, dead = null, up; const wait = new Map(), ready = new Promise((r) => { up = r; });
  k.on('message', (m) => { if (m.up) return up(); const f = wait.get(m.n); if (f) { wait.delete(m.n); f(m.r); } });
  k.on('error', () => { }); k.once('exit', (c, s) => { kids.delete(k); dead = `the ${form} hub ended (${s || c})`; up(); for (const f of wait.values()) f({ failed: dead }); wait.clear(); });
  await ready;
  const ask = async (cmd, a = {}) => { const r = dead ? { failed: dead } : await new Promise((res) => { const i = ++n; wait.set(i, res); k.send({ n: i, cmd, a }); }); if (r && r.failed) throw new Error(`${form} ${cmd}: ${r.failed}`); return r; };
  return { ask, end: async () => { await ask('end'); k.disconnect(); await until(() => dead); } };
}
const NEXT = 'https://in.example/next?p=short', AT = 'https://in.example/sign-in';   // where the made-up sign-in went, and where it stood
const ANSWERS = { 'Target.attachToTarget': (p) => ({ sessionId: 'S-' + p.targetId }), 'Page.getFrameTree': (p) => ({ frameTree: { frame: { id: 'T1', url: NEXT } }, ...(p.large ? { pad: 'x'.repeat(p.large) } : {}) }) };
/** THE STAND-IN BROWSER: answers every call at once; a call's `tag` names the connection it came on (`by`), so a leg can send on it. */
async function browser() {
  const srv = http.createServer((q, s) => { s.setHeader('Content-Type', 'application/json'); s.end(q.url === '/json/version' ? '{"Browser":"Chrome/150.0.0.0"}' : '[]'); });
  const wss = new WebSocketServer({ server: srv, perMessageDeflate: false }), B = { by: new Map(), url: null };
  wss.on('connection', (w) => {
    w.goneAt = null; w.got = []; w.on('close', () => { w.goneAt = Date.now(); }); w.on('error', () => { });
    w.on('message', (d) => { const m = JSON.parse(String(d)); if (m.params && m.params.tag) B.by.set(m.params.tag, w); w.got.push(m.method);
      const say = () => w.send(JSON.stringify({ id: m.id, result: ANSWERS[m.method] ? ANSWERS[m.method](m.params) : {}, ...(m.sessionId ? { sessionId: m.sessionId } : {}) })); if (w.keeps && m.method === 'Browser.getVersion') w.keeps.push(say); else say(); });   // `keeps`: a scene's own hand says them; the browser's own order: a large answer is read by its envelope alone (src/cdp-large-reply.js)
  });
  B.url = `ws://127.0.0.1:${await listen(srv)}/devtools/browser/stand-in`;
  closers.push(() => { for (const w of wss.clients) w.terminate(); srv.closeAllConnections?.(); srv.close(); });
  return B;
}
/** THE STAND-IN DEVICE AGENT: src/agentd/agentd.js tcp-connect, onData, onWritable and onClose, over the real Mux. */
async function device() {
  const { Mux, PROTO_VERSION } = require('../src/agentd/mux.js'), links = new Set();
  const srv = net.createServer((link) => {
    links.add(link); link.setNoDelay(true); link.on('error', () => { });
    const chans = new Map();
    const mux = new Mux(link, {
      onControl: (m) => {
        if (m.op === 'hello') { mux.control({ op: 'hello-ack', protoVersion: PROTO_VERSION, daemonVersion: 'stand-in', platform: 'linux', arch: 'x64', nodeVersion: process.version, capabilities: [] }); return; }
        if (m.op === 'tcp-unlisten') { mux.control({ op: 'listen-open', id: m.id, port: Number(m.port), closed: true }); return; }
        if (m.op !== 'tcp-connect') return;
        const t = net.connect({ host: '127.0.0.1', port: Number(m.port) }), c = m.chan; t.setNoDelay(true); t.setMaxListeners(0);   // one drain listener a chunk below, as the agent lays them
        t.on('connect', () => mux.control({ op: 'tcp-open', id: m.id, chan: c }));
        t.on('data', (d) => { try { if (!mux.data(c, d)) t.pause(); } catch { /* gone */ } });
        t.on('close', () => { chans.delete(c); try { mux.control({ op: 'tcp-close', chan: c }); } catch { /* gone */ } });
        t.on('error', () => { chans.delete(c); });
        chans.set(c, t);
      },
      onData: (c, b) => { const t = chans.get(c); if (!t) return; let took = false; try { took = t.write(b); } catch { /* gone */ } if (took) mux.credit(c, b.length); else t.once('drain', () => { try { mux.credit(c, b.length); } catch { /* gone */ } }); },
      onClose: (c) => { const t = chans.get(c); if (t) { chans.delete(c); t.destroy(); } try { mux.forget(c); } catch { /* gone */ } },
      onWritable: (c) => { try { chans.get(c)?.resume(); } catch { /* gone */ } },
    });
  });
  const port = await listen(srv); closers.push(() => { for (const l of links) l.destroy(); srv.close(); });
  return port;
}
const EVENT = (i, bytes) => Buffer.from(`{"method":"Tracing.dataCollected","params":{"value":[{"n":${i}}],"pad":"${'x'.repeat(bytes)}"}}`);
const flood = (conn, n, bytes, from = 0) => { let sent = 0; for (let i = from; i < from + n; i++) { const b = EVENT(i, bytes); conn.send(b, { binary: false }); sent += b.length; } return sent; };
/** What a sender still has: it could not hand it on. */
const left = (sock) => { const m = sock ? drainMark({ _socket: sock }) : null; return m ? m.backlog : 0; };
/** THE HUB'S MEMORY AT REST: its own sockets have read more than `past` since `from` (a hub that holds all it reads: all that was sent), and at five looks after that one, 60 ms apart, not one
 *  byte more, nor had a sender of the list handed anything on. What stands with a sender is no sign by itself (restOf below): it goes in steps of some MB, and three looks fell between two of
 *  them, 27.9 MB still to come */
async function rests(H, from, socks, past = 0) {
  let last = null, same = 0;
  const settled = !!await until(async () => { const m = await H.ask('mem'), now = { held: m.n - from.n, read: m.read - from.read, kept: socks.map(left) }; same = last && now.read > past && now.read === last.read && Math.abs(now.held - last.held) < MB / 2 && String(now.kept) === String(last.kept) ? same + 1 : 0; last = now; return same >= 5; }, LONG, 60);
  return { ...last, settled };
}
/** ONE CLIENT over the real library. `tag` = its connection's name at the stand-in browser. `seen` = the events' numbers, in their order.
 *  ITS ROAD IS ASKED FOR AGAIN AT A 502, four times in all. The mediator gives a browser eight seconds to open, by the clock (src/server/cdp-mediator.js UPSTREAM_OPEN_MS). In ④ that hub,
 *  the browser and some thirty scenes that all begin at once are this one process: on a machine at a load of 75 a turn of its loop took so long that the hub gave up a browser that stood
 *  there (12-26, twice), and the word ended the whole suite with no road named. No scene here judges how a road opens; one that never does is said by its name */
async function client(url, tag) {
  for (let asked = 1; ; asked++) {
    try { return await opens(url, tag); } catch (e) {
      if (asked >= 4 || !/\b502\b/.test(String(e && e.message))) throw new Error(`the road of «${tag}» did not open, asked for ${asked} time(s): ${(e && e.message) || e}`);
      console.log(`  · the road of «${tag}» did not open in the hub's time, asked for again: ${e.message}`);
    }
  }
}
async function opens(url, tag) {
  const w = new WebSocket(url, { perMessageDeflate: false, maxPayload: 1 << 28 }), wait = new Map(), C = { w, seen: [], raw: [], said: [], over: null }; let id = 0;
  w.on('error', () => { }); w.on('close', (code, why) => { C.over = { code, why: String(why) }; for (const f of wait.values()) f(null); });
  w.on('message', (d) => { const t = String(d), n = /"value":\[\{"n":(\d+)\}/.exec(t.slice(0, 120)); if (n) { C.seen.push(Number(n[1])); if (C.keep) C.raw.push(t); return; } const m = JSON.parse(t), f = wait.get(m.id); if (f) { wait.delete(m.id); f(m); } else if (m.method && m.method !== 'Page.lifecycleEvent') C.said.push(m); });
  await new Promise((res, rej) => { w.once('open', res); w.once('error', rej); });
  C.call = (params = {}, method = 'Page.enable', sessionId = undefined) => new Promise((r) => { if (C.over) return r(null); const n = ++id; wait.set(n, r); w.send(JSON.stringify({ id: n, method, params, sessionId })); });
  C.answers = async () => !!(await Promise.race([C.call(), sleep(LONG)]));
  await C.call({ tag });
  return C;
}
const inOrder = (seen, n) => seen.length === n && seen.every((x, i) => x === i);

async function row() {
  const { ok, report } = checker();
  const SLOW = require('../' + F_SLOW), M = require('../src/browser-mediation.js'), S = require('../src/browser-stream.js');
  const MED = require('../' + F_MED), ACC = require('../' + F_ACC);
  const COPY = mutantCopies('browser-slow-reader', REPO), src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const copy = (f, from, to, tag) => COPY.load(f, anchored(src(f), from, to, 'RED ' + tag), tag);
  /** the mediator, or the exit, over a copy of the slow reader */
  const overSlow = (from, to, tag, f = F_MED, asks = "require('../slow-reader.js')") => copy(f, asks, `require(${JSON.stringify(COPY.write(F_SLOW, anchored(src(F_SLOW), from, to, 'RED ' + tag), tag))})`, tag + '-over');

  console.log('① the rule: when it pauses, when it goes on, what the quiet clock counts');
  {
    const flowOf = (waiting = () => 0, lookMs = 10, endMs = 60) => { const w = { ws: { bufferedAmount: 0, _socket: { _handle: { writeQueueSize: 0 }, _bytesDispatched: 0, bytesWritten: 0 } }, said: [], ended: [] }; w.flow = SLOW.wsFlow({ ws: w.ws, up: { pause: () => w.said.push('pause'), resume: () => w.said.push('resume') }, waiting, verdict: (h, p) => S.backpressureVerdict([h], p), lookMs, endMs, onEnd: (e) => w.ended.push(e) }); return w; };
    const L = S.BACKPRESSURE, a = flowOf(), steps = [];
    for (const n of [L.pauseAbove, L.pauseAbove + 1]) { a.ws.bufferedAmount = n; a.flow.sent(); steps.push(a.said.join()); }
    a.ws.bufferedAmount = L.resumeBelow; await sleep(35); steps.push(a.said.join()); a.ws.bufferedAmount = L.resumeBelow - 1; await until(() => a.said.length === 2); steps.push(a.said.join());
    ok(steps.join('|') === '|pause|pause|pause,resume' && L.pauseAbove === 8 * 1024 * 1024 && L.resumeBelow === 1024 * 1024, 'the browser is paused above 8 MiB held for one client and goes on below 1 MiB: the live view\'s own numbers and verdict', { steps, L });
    a.flow.end();
    const still = flowOf(), scrub = flowOf(() => 9 * 1024 * 1024), mute = flowOf(), eats = flowOf();
    for (const x of [still, mute, eats]) x.ws.bufferedAmount = 9 * 1024 * 1024; mute.ws._socket._handle = null;
    for (const x of [still, scrub, mute, eats]) x.flow.sent();
    const t = setInterval(() => { eats.ws._socket._bytesDispatched += 1000; }, 15); await until(() => still.ended.length > 0); await sleep(120); clearInterval(t);
    ok(still.ended.length === 1 && still.ended[0].quietMs >= 60 && still.ended[0].held === 9 * 1024 * 1024, 'a paused client that takes no byte for the whole bound is ended ONCE, with how long and how much', still.ended);
    ok(scrub.said.join() === 'pause' && scrub.ended.length === 0 && mute.ended.length === 0 && eats.ended.length === 0, 'never ended: one whose bytes all wait for the vault\'s scrub (it owes no read), one whose socket tells nothing, one that takes bytes however slowly', { scrub: scrub.ended, mute: mute.ended, eats: eats.ended });
    for (const x of [still, scrub, mute, eats]) x.flow.end();
    const held = flowOf(() => 0, 100, 400); held.ws.bufferedAmount = 9 * 1024 * 1024; held.flow.sent();
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 450); await sleep(1); const after = held.ended.length;   // the loop held for longer than the whole bound
    held.ws._socket._bytesDispatched += 1; await sleep(110);
    ok(after === 0 && held.ended.length === 0 && SLOW.READS_NOTHING_MS === 600000, 'a loop held for longer than the bound is ONE look, never a client that read nothing; the shipped bound is ten minutes', { after, ended: held.ended });
    held.flow.end();
    // a road that hands no end arms no clock at all, and the browser's own forward is the one that hands one
    const real = globalThis.setInterval; let armed = 0; const full = { write: () => false, on() { }, once() { }, _handle: { writeQueueSize: 9 }, _bytesDispatched: 0, bytesWritten: 9 }, clocks = [];
    globalThis.setInterval = (...a) => { armed++; const i = real(...a); clocks.push(i); return i; };
    try { SLOW.toSocket({}, full)(Buffer.from('x')); clocks.none = armed; SLOW.toSocket({}, full, { endMs: 60, onEnd: () => { } })(Buffer.from('x')); clocks.one = armed; } finally { globalThis.setInterval = real; for (const i of clocks) clearInterval(i); }
    const joins = Object.fromEntries([F_PF, F_ACC, 'src/exit-proxy.js', 'src/device-mount.js', 'src/server/desktop-access.js'].map((f) => [f, [...src(f).matchAll(/SLOW\.toSocket\((\w+), (\w+)(\)|, \{)/g)].map((x) => x[3] !== ')')]));
    ok(clocks.none === 0 && clocks.one === 1 && Object.entries(joins).every(([f, with3]) => with3.length === 1 && with3[0] === (f === F_ACC)), 'a port forward, a desktop\'s picture, a mounted folder and an exit have no clock: a reader that rests there is never ended', { none: clocks.none, one: clocks.one, joins });
    // …and on the road that has one, a look counts only while the socket holds bytes: a socket that is ending says no 'drain', and its reader may have taken all of it
    const looked = (mod, writableLength) => { const r = { ended: 0 }; mod.toSocket({}, { ...full, writableLength }, { endMs: 60, onEnd: () => { r.ended++; } })(Buffer.from('x')); return r; };
    const [owes, owesNone, anyway] = [looked(SLOW, 9), looked(SLOW, 0), looked(copy(F_SLOW, 'sock.writableLength > 0 && (!counts || counts())', '!counts || counts()', 'empty-counted'), 0)]; await until(() => owes.ended && anyway.ended); await sleep(40);
    ok(owes.ended === 1 && owesNone.ended === 0 && anyway.ended === 1, 'a client that has taken all of it is never ended for reading nothing (RED: the empty socket counted)', { owes, owesNone, anyway });
    /** FIFTY ROUNDS of a pause and a going on, on one forward and one pair of WebSockets: `drain` and `close` listeners of the socket, `drain` of the pair's, the clocks armed; at rest | going on */
    const rounds = (mod) => {
      const armed = new Set(), looks = [], seen = new Set(), clear = globalThis.clearInterval, near = Object.assign(new EventEmitter(), { write: () => false, pause() { }, resume() { }, writableLength: 9 }), h = { drained() { }, write: () => false }, w = { bufferedAmount: 0, _socket: new EventEmitter().setMaxListeners(0) };
      globalThis.setInterval = (fn, ms) => { const i = real(fn, ms); armed.add(i); looks.push(fn); return i; }; globalThis.clearInterval = (i) => { armed.delete(i); clear(i); };
      try {
        const down = mod.toSocket(h, near, { endMs: 1e6, onEnd() { } }), up = mod.fromSocket(h, near), flow = mod.wsFlow({ ws: w, up: { pause() { }, resume() { } }, verdict: (x, p) => S.backpressureVerdict([x], p), endMs: 1e6, onEnd() { } }), x = Buffer.from('x');
        const state = () => [near.listenerCount('drain'), near.listenerCount('close'), w._socket.listenerCount('drain'), armed.size].join();
        for (let i = 0; i < 50; i++) { // the pair goes on at its socket's 'drain' the first half of them, at a look the second
          looks.length = 0; down(x); up(x); w.bufferedAmount = 9 * 1024 * 1024; flow.sent(); const rests = state();
          near.emit('drain'); h.onWritable(); w.bufferedAmount = 0; if (i < 25) w._socket.emit('drain'); else looks[1](); seen.add(`${rests}|${state()}`);
        }
        down(x); near.emit('finish'); flow.end(); return [...seen, 'ended ' + armed.size];   // …and a socket this side ended, all of it handed on
      } finally { globalThis.setInterval = real; globalThis.clearInterval = clear; for (const i of armed) clear(i); }
    };
    const same = rounds(SLOW), grows = rounds(copy(F_SLOW, 'if (!listens && ws._socket', 'if (ws._socket', 'a-listener-a-pause'));
    ok(same.join(' ') === '1,1,1,2|1,1,0,0 1,1,1,2|1,1,1,0 ended 0' && grows.length > 20, 'fifty rounds of a pause and a going on leave the listeners and the clocks as they were (RED: a listener a pause)', { same, grows: grows.length });
    const off = SLOW.noteHubReader({ localPort: 5001, remotePort: 7001 }), says = [[5001, 7001], [5001, 7002], [5002, 7001]].map(([remotePort, localPort]) => SLOW.isHubReader({ remotePort, localPort })); off(); says.push(SLOW.isHubReader({ remotePort: 5001, localPort: 7001 }));
    ok(says.join() === 'true,false,false,false', 'the proxy\'s own connection is known by both its ends: a port given again to another connection is not it', says);
    const N = new (require('../src/session-status.js').SessionStatusManager)({ dataDir: scratchDir('slow-reader-notices') }), note = (about, text) => N.pushNotice('s-1', { kind: 'browser-client-ended', about, text });
    const counts = [note('bp-a', 'one'), note('bp-b', 'two'), note('bp-a', 'three'), note('bp-a', 'three')], texts = N.pendingNotices('s-1').map((n) => n.text);
    ok(counts.join() === '1,2,2,2' && texts.join() === 'two,three', 'two browsers\' ended clients are two notices; the same browser\'s next one takes the place of the last', { counts, texts });
    const lent = M.windowStep(null, { kind: 'set', by: 'k', behavior: 'allowAndName', now: 0, boundMs: 10 }).state, shut = M.windowStep(lent, { kind: 'bound', now: 20, unread: true, ordered: true }), gone = M.windowStep(shut.state, { kind: 'putBackDone', n: lent.n, via: 'ordered' }).state, begun = M.windowStep(gone, { kind: 'begin', own: true, guid: 'g', by: 'k' });
    const flight = M.windowStep({ ...lent, began: ['g'] }, { kind: 'bound', now: 20, unread: true });
    ok(shut.putBack && gone.phase === 'lapsed' && gone.unseen && begun.told === M.UNSEEN_BEGIN_TOLD && flight.told === shut.told && M.windowStep(gone, { kind: 'set', by: 'k', behavior: 'allow', now: 30 }).state.phase === 'open'
      && [shut.told, begun.told].every((why) => /could not see|cannot tell you/.test(M.windowToldText(why, { label: 'Team' })) && !/Downloads folder|no download/.test(M.windowToldText(why))), 'a download folder whose bound passes unread is put back, and the agent is told what the hub could not see, never that no download began', { shut, gone, begun });
  }

  const B = await browser(), D = await device();
  const hubs = Promise.all([kid('cure'), kid('release')]);

  // ── ② + ③, in the two children beside each other ──
  /** the far TCP server: `GIVE` = a blob at once; `TAKE` = it rests until told; `ECHO`. (An exit's far side is the machine's own SOCKS: its greeting first.) */
  const BLOB = Buffer.concat(Array.from({ length: 10 }, (_, i) => { const b = crypto.randomBytes(1 << 20); b.writeUInt32BE(i, 0); return b; })), sum = (b) => crypto.createHash('sha1').update(b).digest('hex');
  const ALL = Buffer.concat([BLOB, ...Array.from({ length: more(BLOB.length) }, () => BLOB)], BLOB.length + ROOM), WHOLE = sum(ALL);   // one sender's share: 10 MB, and what the kernels may take of it
  const farBy = new Map(), onFar = (s) => {
    let head = Buffer.alloc(0), mode = null; const rec = { s, n: 0, h: crypto.createHash('sha1') };
    const take = (b) => { rec.n += b.length; rec.h.update(b); };
    s.on('error', () => { });
    s.on('data', (b) => {
      if (mode === 'TAKE') return take(b); if (mode === 'ECHO') return void s.write(b); if (mode) return;
      head = Buffer.concat([head, b]); if (head[0] === 5 && head.length >= 3) { s.write(Buffer.from([5, 0])); head = head.subarray(3); }
      const i = head.indexOf(10); if (i < 0) return;
      const [cmd, tag] = head.subarray(0, i).toString().split('/'), more = head.subarray(i + 1); mode = cmd; farBy.set(tag, rec);
      if (cmd === 'GIVE') { if (tag.startsWith('release')) s.write(BLOB); s.end(ALL); } else if (cmd === 'TAKE') { s.pause(); if (more.length) take(more); } else if (more.length) s.write(more);
    });
  };
  const farSrvs = [0, 1].map(() => net.createServer({ allowHalfOpen: true }, onFar)), farPort = await listen(farSrvs[0]), farLan = await listen(farSrvs[1], '127.0.0.2');   // a LAN target = an address that is not the hub's own loopback name
  closers.push(() => { for (const r of farBy.values()) r.s.destroy(); for (const f of farSrvs) f.close(); });
  /** a near end of a forward: it asks, and rests; an exit's greets and signs in first; `half`: it ends its writing side with the ask */
  async function near(port, ask, exit, half = false) {
    const s = net.connect({ host: '127.0.0.1', port }), N = { s, n: 0, h: crypto.createHash('sha1'), ended: false }; s.on('error', () => { }); s.on('end', () => { N.ended = true; });
    await new Promise((res, rej) => { s.once('connect', res); s.once('error', rej); });
    if (exit) for (const b of [[5, 1, 2], [1, 1, 117, 1, 112]]) { s.write(Buffer.from(b)); await new Promise((r) => s.once('data', r)); }
    s.pause(); if (half) s.end(ask + '\n'); else s.write(ask + '\n');
    N.read = () => { s.on('data', (b) => { N.n += b.length; N.h.update(b); }); s.resume(); };
    return N;
  }
  const ROAD = 50 + more(FLOOD);
  async function inHub(H, form) {
    const out = { roads: {}, down: null, up: null, lines: [] }, which = form === 'cure' ? '' : ', the hub as it was';
    /** what a pass left in the hub is let go before the next one takes its own start figure: else the next pass is read too small */
    const letGo = (from) => until(async () => (await H.ask('mem')).n - from < 2 * MB, LONG, 60);
    await H.ask('link', { port: D });
    const paired = (await H.ask('forward', { url: B.url })).url;
    const urls = { here: (await H.ask('grant', { key: 'here', upstream: B.url })).url, paired: (await H.ask('grant', { key: 'paired', upstream: paired })).url, raw: paired };
    for (const [road, url] of Object.entries(urls)) {
      const tag = `${form}-${road}`, c = await client(url, tag), conn = B.by.get(tag); c.w.pause();
      const m0 = await H.ask('mem'), sent = flood(conn, ROAD, FLOOD), twice = road === 'paired' ? 2 : 1, at = await rests(H, m0, [conn._socket], form === 'release' ? sent * twice - 1 : road === 'raw' ? 0 : S.BACKPRESSURE.pauseAbove * twice);   // the proxy over a forward: the hub reads each byte twice; the cured proxy pauses above 8 MiB held, so it has read more than that by then
      out.roads[road] = { sent, start: m0.n, held: at.held, read: at.read, kept: at.kept[0], settled: at.settled, stood: !conn.goneAt };
      out.lines.push(await kernels(`${road}${which}: the client's own connection`, [toIt(c.w._socket)]), await kernels(`${road}${which}: the browser's`, [fromIt(conn._socket)])); if (road === 'here') out.lines.push(systemRoom());
      if (form === 'cure' && road === 'paired') { c.w.resume(); await until(() => c.seen.length === ROAD); out.roads[road].whole = inOrder(c.seen, ROAD); }
      c.w.terminate(); await until(() => conn.goneAt); out.roads[road].gone = !!(await letGo(m0.n));
    }
    const ports = Object.entries(await H.ask('six', { port: farPort, lan: '127.0.0.2', lanPort: farLan }));
    for (const way of ['down', 'up']) {
      const m0 = await H.ask('mem'), tagOf = (name) => `${form} ${way} ${name}`;
      const ends = await Promise.all(ports.map(([name, port]) => near(port, `${way === 'down' ? 'GIVE' : 'TAKE'}/${tagOf(name)}`, name === 'an exit')));
      // beside them a second caller each, whose writing side is ended with its request; a desktop's picture ends there, by design (src/server/desktop-access.js)
      const half = form === 'cure' && way === 'down' ? ports.filter(([name]) => name !== 'a desktop\'s picture').map(([name, port]) => [`${name}, half-closed`, port, name === 'an exit']) : [];
      ends.push(...await Promise.all(half.map(([name, port, exit]) => near(port, `GIVE/${tagOf(name)}`, exit, true))));
      const all = [...ports, ...half]; await until(() => all.every(([name]) => farBy.has(tagOf(name))));
      if (way === 'up') for (const e of ends) { if (form !== 'cure') e.s.write(BLOB); e.s.write(ALL); }   // the hub as it was is given 10 MB more, both ways: its red is what stays in it, and the kernels on the way took 44 of 60 MB on a loaded machine
      const fars = all.map(([name]) => farBy.get(tagOf(name))), senders = way === 'down' ? fars.map((f) => f.s) : ends.map((e) => e.s);
      const at = await rests(H, m0, senders, form === 'release' ? 6 * (BLOB.length + ALL.length) - 1 : 0), o = out[way] = { start: m0.n, held: at.held, read: at.read, settled: at.settled, kept: Object.fromEntries(all.map(([name], i) => [name, at.kept[i]])) };
      out.lines.push(await kernels(`${way}${which}: the near ends`, ends.map((x) => (way === 'down' ? toIt(x.s) : fromIt(x.s)))), await kernels(`${way}${which}: the far ends`, fars.map((x) => (way === 'down' ? fromIt(x.s) : toIt(x.s)))));
      const e = await near(ports[0][1], `ECHO/${form} ${way} echo`, false); let back = ''; e.s.on('data', (b) => { back += b; }); e.s.resume(); e.s.write('still here'); o.echo = !!(await until(() => back === 'still here')); e.s.destroy();
      if (form === 'cure') { // the resting side reads on
        const takers = way === 'down' ? ends : fars; for (const x of takers) { if (x.read) x.read(); else x.s.resume(); }
        await until(() => takers.every((x) => x.n >= ALL.length && (way === 'up' || x.ended))); o.whole = Object.fromEntries(all.map(([name], i) => [name, takers[i].n === ALL.length && takers[i].h.digest('hex') === WHOLE && (way === 'up' || takers[i].ended)]));
      }
      for (const x of [...ends, ...fars]) x.s.destroy();
      if (way === 'down') await letGo(m0.n);
    }
    await H.end();
    return out;
  }
  let looks = 0; const judged = rests({ ask: async () => ({ n: 0, read: Math.min(4, Math.max(0, ++looks - 8)) }) }, { n: 0, read: 0 }, []);   // the judge itself, over a made-up hub: eight looks at which it has not begun, four at which it had read more, then none
  const T0 = performance.now(), took = [], timed = (what, p) => p.then((v) => { took.push([what, Math.round(performance.now() - T0)]); return v; });   // each scene's own end
  const measured = hubs.then(([a, b]) => Promise.all([timed('the hub now', inHub(a, 'cure')), timed('the hub as it was', inHub(b, 'release'))])); measured.catch(() => { });

  // ── ③b, in this process ──
  /** A SENDER IS AT REST when the HUB's own end of its connection is paused and has read nothing for fifteen looks, and more than `most` bytes stand with the sender. What stands there is no
   *  sign by itself: it goes in steps of a good part of a kernel's buffer, so it is the same for many turns of this loop while the hub reads on, or has not begun. → a look; its `hub`: what the hub had read of it, and whether it had paused */
  const accepted = []; channel('net.server.socket').subscribe(({ socket }) => { accepted.push(socket); });
  async function restOf(s) {
    const its = await until(() => accepted.find((x) => x.remotePort === s.localPort && x.localPort === s.remotePort)); let same = 0, was = '';
    const look = (most) => { const l = left(s), now = `${l} ${its?.bytesRead}`; same = l > most && its?.isPaused() && now === was ? same + 1 : 0; was = now; return same >= 15; };
    return Object.assign(look, { hub: () => ({ read: its?.bytesRead, paused: its?.isPaused() }) });
  }
  /** THE FAR SIDE CLOSES WHILE ITS READER RESTS: it says `first`, the reader takes it and rests, it says `last` and closes. → per shape: what
   *  had come when the reader was told «closed», and whether that was while it still rested. Told to go on, it takes all that still comes, in however many
   *  pieces: one that rested again would be told no end, rightly */
  async function tails(Link, tag, said = null) {   // `said`: the shape whose early word is waited for (the old form's)
    const WINDOW = require('../src/agentd/mux.js').INITIAL_WINDOW, link = await deviceLink(D, tag, Link), out = {}; closers.push(() => link.stop?.());
    await Promise.all([['a short answer', 1000, 0], ['one window', WINDOW, 0], ['one window and a last part', WINDOW, 30000], ['many windows and a last part', 5 * WINDOW, 30000], ['many windows, and as it goes on more than one', 5 * WINDOW, 2 * WINDOW + 30000]].map(async ([name, first, last]) => {
      let far = null; const srv = net.createServer((s) => { far = s; s.on('error', () => { }); s.write(BLOB.subarray(0, first)); }), port = await listen(srv); closers.push(() => { far?.destroy(); srv.close(); });
      const h = await link.tcpForward(port), sha = crypto.createHash('sha1'), r = out[name] = { want: first + last, n: 0, closedAt: null, early: false }; let rests = first <= WINDOW, goesOn = false;
      h.onClose = () => { r.closedAt = r.n; }; h.onData = (b) => { r.n += b.length; sha.update(b); if (r.n > first - WINDOW) rests = true; return goesOn || !rests; };
      let same = 0, was = -1; r.rested = !!(await until(() => { same = rests && r.n && r.n === was ? same + 1 : 0; was = r.n; return same >= 4; }));
      if (last) far.end(BLOB.subarray(first, first + last)); else far.end(); if (name === said) await until(() => r.closedAt !== null); else { await until(() => far.destroyed, 250); await sleep(30); }
      r.early = r.closedAt !== null; goesOn = true; h.drained(); await until(() => r.closedAt !== null);
      r.same = sha.digest('hex') === sum(BLOB.subarray(0, r.want)); h.close();
    }));
    return out;
  }
  /** IT CLOSES WHILE ITS CLIENT SENDS (and the link itself drops): the near socket is read on, its bytes dropped, and it ends. The client writes ON until it stands, as `pushes` below: how much
   *  the kernels on the way take is the machine's own, and at times they took all of a fixed 31 MB, so that nothing stood with it whatever the hub did. `MOST` is past what the kernels of the
   *  two sockets on the way hold at most (32 MiB to receive and `ROOM` to send each). → `early`: it was over before anybody closed; `hub`: what the hub had read of it by then, and
   *  whether it had paused; `then`: the same at the end. NOT AT REST WITH `early`, OR WITH A HUB THAT HAD READ ABOUT ALL OF `MOST`, IS THE PRODUCT: it ended a client nobody had closed, or it read
   *  on past a far side that takes nothing. AT REST AND NOT OVER: where `then` has read no more than `hub`, nobody told it to go on; where it
   *  has read about all that was sent, its end was never said: the product, both. In every other red the time ran out */
  const MOST = 12 * BLOB.length + 2 * ROOM;
  async function sends({ Link, Pf = require('../' + F_PF) } = {}, tag, ms = LONG) {
    const link = await deviceLink(D, tag, Link), hosts = labHosts(link), acc = ACC.create({ hosts, install: false, log: quiet }), pf = new Pf.PortForwardManager({ hosts, dataDir: scratchDir('slow-reader-' + tag) }), lan = { id: 'pf-cut', hostId: '__local__', remotePort: farLan, targetHost: '127.0.0.2' };
    pf._state.forwards.push(lan); closers.push(() => { acc.shutdown(); link.stop?.(); });
    const paired = (await acc.forwardCdp('lab', farPort)).localPort, out = {};
    for (const [name, port, cut] of [['a LAN one', (await pf._start(lan)).localPort, null], ['a paired machine\'s', paired, null], ['its link drops', paired, () => link.cutLink()]]) {
      const t = `${tag} ${name}`, e = await near(port, `TAKE/${t}`, false); await until(() => farBy.has(t)); let over = false, sent = 0, rests = false; e.s.on('close', () => { over = true; }); e.s.resume();
      const stands = await restOf(e.s); await until(() => { if (over || (rests = stands(2 * MB))) return true; if (left(e.s) <= 2 * MB && sent < MOST) { e.s.write(BLOB); sent += BLOB.length; } return false; }, LONG, 20);
      const at = { rests, early: over, sent, kept: left(e.s), hub: stands.hub() }; if (cut) cut(); else farBy.get(t).s.destroy();
      out[name] = { ...at, over: !!(await until(() => over, ms)), then: stands.hub() }; e.s.destroy(); farBy.get(t).s.destroy();
    }
    return out;
  }
  /** A CALLER THAT ENDS ITS WRITING SIDE WITH ITS REQUEST, over a forward that ends its own at that word: what it is given */
  async function halfWas(Pf, tag) {
    const pf = new Pf.PortForwardManager({ hosts: labHosts(null), dataDir: scratchDir('slow-reader-' + tag) }), rec = { id: 'pf-half', hostId: '__local__', remotePort: farLan, targetHost: '127.0.0.2' }; pf._state.forwards.push(rec);
    const e = await near((await pf._start(rec)).localPort, `GIVE/${tag}`, false, true); let over = false; e.s.on('close', () => { over = true; }); e.read(); await until(() => over); return { n: e.n, over };
  }
  /** AN EXIT WHOSE FAR SIDE HAS NOT GREETED YET, and a caller that sends 200 KB meanwhile. The channel is this suite's own hand: never full, so it never says «go on».
   *  `ends`: it ends instead of greeting, and the caller leaves behind what it sent */
  async function unmet(Ex, tag, { ends: over = false, ms = LONG } = {}) {
    const ch = { got: [], drained() { }, close() { }, write: (b) => { ch.got.push(b); return true; } }, ex = new Ex.ExitProxyManager({ hosts: labHosts({ serveSocks: async () => ({ port: 1 }), tcpForward: async () => ch }), dataDir: scratchDir('slow-reader-' + tag) }); ex._credOk = () => true;
    const { localPort } = await ex._forward({ id: 'lab', name: 'lab' }, { by: 'system:suite' }), live = ex._live.get('lab'); closers.push(() => { for (const x of live.sockets) x.destroy(); live.server.close(); });
    const says = BLOB.toString('hex', 0, 100000), e = await near(localPort, says, true), sock = [...live.sockets][0], body = () => Buffer.concat(ch.got.slice(1));   // the first is the hub's own greeting to the machine
    const held = !!(await until(() => ch.got.length === 1 && sock.isPaused())); closers.push(() => e.s.destroy());
    if (over) { ch.onWritable?.(); await sleep(30); ch.onClose(); e.s.end(); return { held, gone: !!(await until(() => live.sockets.size === 0, ms)) }; }
    ch.onData(Buffer.from([5, 0])); await until(() => body().length > says.length, ms); const got = body().toString('latin1'); return { held, n: got.length, of: says.length + 1, same: got === says + '\n', paused: sock.isPaused() };
  }

  // ── ④, in this process, beside them ──
  const hand = () => { const looks = new Set(); return { looks, lookEvery: (fn) => { looks.add(fn); return setInterval(() => { }, 1 << 30); } }; };   // the looks of a scene are its own
  const world = async (Med, o = {}) => { const w = { told: [], lines: [] }; w.med = Med.create({ log: { ...quiet, warn: (l) => { if (!/ upstream refused a /.test(l)) w.lines.push(String(l)); } }, readsNothingMs: 300, ...o });   /* a road asked for again (client) is no line of a reader */ w.med.onTold((e) => w.told.push(e)); w.grant = async (key, upstream = B.url, targetIds = ['T1']) => (await w.med.grantFor({ profileId: 'bp-one', browserKey: key, upstream, targetIds, mode: 'scope' })).url; closers.push(() => w.med.shutdown()); return w; };
  let seq = 0;
  async function ends(Med, { wait = LONG, cutIn = LONG, by = null } = {}) { // ONE client of three rests: two connections of one conversation, and another conversation on the same browser
    const w = await world(Med, by ? { lookEvery: by.lookEvery } : {}), n = ++seq, a = await w.grant('k-a'), one = await client(a, `one-${n}`), two = await client(a, `two-${n}`), other = await client(await w.grant('k-b'), `other-${n}`);
    const conn = B.by.get(`one-${n}`); one.w.pause(); flood(conn, 28 + more(FLOOD), FLOOD);
    if (by) { await until(() => by.looks.size > 0); for (let i = 0; i < 24; i++) { for (const look of by.looks) look(); await sleep(1); } }   // four times the bound, look by look
    await until(() => w.told.length > 0, wait); const cut = !!(await until(() => conn.goneAt, cutIn)); await sleep(20);
    const out = { told: w.told.slice(), lines: w.lines.slice(), cut, took: await kernels('the client that takes no byte for the bound', [toIt(one.w._socket)]), two: await two.answers(), other: await other.answers() };
    one.w.resume(); await until(() => one.over, cut ? LONG : 100); Object.assign(out, { over: one.over, order: one.seen.every((x, i) => x === i) });
    out.again = await (async () => { try { const c = await client(await w.grant('k-a'), `again-${n}`); const r = await c.answers(); c.w.terminate(); return r; } catch { return false; } })();
    for (const c of [one, two, other]) c.w.terminate();
    return out;
  }
  const dm = await deviceLink(D, 'here'); closers.push(() => dm.stop?.());
  async function rawEnds() { // the raw road: a client that dialed the paired machine's forward itself; two records hold that forward
    const lines = [], e1 = [], e2 = [], acc = ACC.create({ hosts: labHosts(dm), install: false, log: { ...quiet, warn: (l) => lines.push(String(l)) }, readsNothingMs: 300 }), port = Number(new URL(B.url).port); closers.push(() => acc.shutdown());
    const url = (await acc.forwardCdp('lab', port, { remoteUrl: B.url, onEnded: (e) => e1.push(e) })).url; await acc.forwardCdp('lab', port, { remoteUrl: B.url, onEnded: (e) => e2.push(e) });
    const one = await client(url, 'raw-one'), two = await client(url, 'raw-two'), conn = B.by.get('raw-one'); one.w.pause(); flood(conn, 28 + more(FLOOD), FLOOD);
    await until(() => e1.length > 0); const cut = !!(await until(() => conn.goneAt)), out = { e1, e2, lines, cut, port, took: await kernels('the same on the raw road', [toIt(one.w._socket)]), two: await two.answers() };
    one.w.terminate(); two.w.terminate(); return out;
  }
  let spared = 0; { const its = SLOW.isHubReader; SLOW.isHubReader = (s) => { const r = its(s); if (r) spared++; return r; }; }   // asked at a look that found nothing taken: each one spared is a look that would have counted
  async function pairedRest(Acc, tag) { // a paired machine's browser through the mediator: ITS client rests, the forward's own reader is the hub
    const acc = Acc.create({ hosts: labHosts(dm), install: false, log: quiet, readsNothingMs: 200 }), w = await world(MED, { readsNothingMs: 0 }); closers.push(() => acc.shutdown());
    const c = await client(await w.grant('k-p', (await acc.forwardCdp('lab', Number(new URL(B.url).port), { remoteUrl: B.url })).url), tag), conn = B.by.get(tag); c.w.pause(); const from = spared; let n = 0;
    // judged by the forward's own clock: sixteen looks at which it found nothing taken (its bound is four), the road kept full meanwhile (what the kernels on it take is the machine's own)
    await until(() => { if (conn.goneAt || spared - from >= 16) return true; if (n < 240 && left(conn._socket) <= 4 * MB) { flood(conn, 10, 900000, n); n += 10; } return false; }, LONG, 40);
    const stands = !conn.goneAt, full = stands && spared - from >= 16; c.w.resume(); await until(() => c.seen.length === n || c.over);
    const out = { n, stands, full, whole: inOrder(c.seen, n), over: c.over }; c.w.terminate(); return out;
  }
  async function sips(Med, tag) { // one message of 60 MB and `ROOM`, taken a little at a time over twice the bound: longer than the kernels on its way hold at most (16 MiB of a large one to receive, and `ROOM`) and all the sips together, so that some of it always waits in the hub. They took a whole one of 30 MB, and then no look counts anything. `waited`: the looks at which some did. THE LOOKS ARE THE LEG's OWN, one a sip: on a crowded machine the loop looks oftener than this client can read. Nine sips are more than any one step a kernel takes (src/slow-reader.js takenBy): it says that there is room again once a third of a send buffer is free
    const { looks, lookEvery } = hand();
    const w = await world(Med, { readsNothingMs: 500, lookEvery }), c = await client(await w.grant('k-s'), tag), conn = B.by.get(tag), SIP = Math.max(800000, Math.ceil(ROOM / 20)), its = await until(() => accepted.find((x) => x.remotePort === c.w._socket.localPort && x.localPort === c.w._socket.remotePort)); let got = 0, slow = true, n = 0, waited = 0;
    c.w.pause(); c.w._socket.on('data', (b) => { got += b.length; if (slow && got >= SIP) c.w.pause(); }); c.w.pause(); flood(conn, 1, 60 * MB + ROOM); await until(() => looks.size > 0);
    for (; n < 22 && !conn.goneAt; n++) { got = 0; c.w.resume(); await until(() => got >= SIP || conn.goneAt, LONG, 2); await sleep(10); if (its?.writableLength > 0) waited++; for (const look of looks) look(); await sleep(1); }
    const out = { ended: w.told.length, stands: !conn.goneAt, looks: n, waited, took: await kernels('one long message, taken a little at a time', [toIt(c.w._socket)]) }; slow = false; c.w.resume(); await until(() => c.seen.length === 1 || c.over);
    out.whole = c.seen.length === 1; c.w.terminate(); return out;
  }
  /** …and one that takes less than a step of the kernel: a client of the suite's own hand that reads ONE KB a look (Node's `onread`), after its road has filled up */
  async function crumbs(Med, tag) {
    const { looks, lookEvery } = hand(), w = await world(Med, { readsNothingMs: 500, lookEvery }), u = new URL(await w.grant('k-c')), KB = 1024; let got = 0, head = '';
    const met = () => head.includes('\r\n\r\n'), s = net.connect({ host: u.hostname, port: Number(u.port), onread: { buffer: Buffer.alloc(KB), callback: (n, b) => { got += n; if (!met()) head += b.toString('latin1', 0, n); return !met(); } } }); s.on('error', () => { }); closers.push(() => s.destroy());
    s.write(`GET ${u.pathname}${u.search} HTTP/1.1\r\nHost: ${u.host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${crypto.randomBytes(16).toString('base64')}\r\nSec-WebSocket-Version: 13\r\n\r\n`); await until(met);
    const m = Buffer.from(JSON.stringify({ id: 1, method: 'Page.enable', params: { tag } })); s.write(Buffer.concat([Buffer.from([0x81, 0x80 | m.length, 0, 0, 0, 0]), m])); const conn = await until(() => B.by.get(tag));
    flood(conn, 28 + more(FLOOD), FLOOD); await until(() => looks.size > 0); { let same = 0, was = -1; await until(() => { const l = left(conn._socket); same = l === was ? same + 1 : 0; was = l; return same >= 8; }, LONG, 25); }
    const took = await kernels('the client that reads one KB a look, its road full', [toIt(s)]), from = got; let n = 0; for (; n < 40 && !w.told.length; n++) { const g = got; s.resume(); await until(() => got > g || s.destroyed, LONG, 1); for (const look of looks) look(); await sleep(1); }
    return { told: w.told.length, looks: n, read: got - from, took, cut: !!(await until(() => conn.goneAt)) };
  }
  const VALUE = 'Vz' + crypto.randomBytes(9).toString('hex') + 'Q';   // made up at the run
  /** The vault's scrub is slower than the browser: what waits for it is held for this client too. SLOWER BY A FACT, not by a clock: no large frame leaves the scrub until the
   *  browser side rests or all forty have come to it (`at` = how many had). At 15 ms a frame alone a hosted runner read them too slowly for what waits to pass the bound,
   *  and the RED copy withheld nothing (12-24: 40 of 40 at its client) */
  async function scrubs(Med, tag, { rest = false, endMs = 0 } = {}) {
    const real = require('../src/server/browser-dialogs.js').create({ keeper: null, log: quiet, labelOf: () => 'a made-up profile' }); real._recordScrubSecret('bp-one', 'made-up-login', VALUE, { persist: false });
    let come = 0, at = 0, go; const held = new Promise((r) => { go = () => { at = at || come; r(); }; });
    let line = held; const fence = { ...real, scrubCdpFrameAsync: (pid, str) => { const r = real.scrubCdpFrameAsync(pid, str); if (str.length < 65536) return r; if (++come === 40) go(); line = line.then(() => sleep(15)); const turn = line; return Promise.resolve(r).then((a) => turn.then(() => (typeof a === 'string' ? { out: a } : a))); } };
    const w = await world(Med, { loginFence: fence, clientQueueMaxBytes: 12 * MB, readsNothingMs: endMs, lookEvery: (fn, ms) => { go(); return setInterval(fn, ms); } }), c = await client(await w.grant('k-v'), tag), conn = B.by.get(tag); c.keep = true; if (rest) c.w.pause();
    for (let i = 0; i < 40; i++) conn.send(Buffer.from(`{"method":"Tracing.dataCollected","params":{"value":[{"n":${i}}],"at":"${VALUE}","pad":"${'x'.repeat(900000)}"}}`), { binary: false });
    const last = c.call();   // its answer comes behind all of them
    if (endMs) { await until(() => conn.goneAt); await sleep(60); c.w.terminate(); return { told: w.told.length, cut: !!conn.goneAt }; }
    if (rest) { let same = 0, was = -1; await until(() => { const l = left(conn._socket); same = l === was ? same + 1 : 0; was = l; return same >= 8; }, LONG, 25); c.w.resume(); }
    const answered = await Promise.race([last.then((a) => !!a), sleep(LONG).then(() => false)]);
    const out = { answered, at, n: c.seen.length, order: c.seen.every((x, i) => !i || x > c.seen[i - 1]), shown: c.raw.filter((t) => t.includes(VALUE)).length }; c.w.terminate(); return out;
  }
  /** …until the browser side RESTS: its client reads nothing, and the pause's clock is laid */
  const untilRests = async (H, conn, sessionId) => { const pad = 'x'.repeat(900000); for (let i = 0; i < 80 && !H.looks.size; i++) { conn.send(JSON.stringify({ method: 'Page.lifecycleEvent', params: { name: 'made up', pad }, sessionId })); if (i % 4 === 3) await sleep(10); } await until(() => H.looks.size > 0); };
  const fenceOf = (filled, counts) => ({ liveFillTarget: (_p, t) => (filled.has(t) ? { targetId: t, urlAtFill: AT } : null), fillEpochOf: (_p, t) => (t ? counts.get(t) || 0 : [...counts.values()].reduce((a, b) => a + b, 0)), hasActiveFillOnProfile: () => filled.size > 0, navShowsValue: () => false, allowVerbInFlight: () => 'open' });
  const opened = { sessionId: 'S-T3', targetInfo: { targetId: 'T3', openerId: 'T1', type: 'page', title: 'short', url: NEXT }, waitingForDebugger: false };
  /** A LOGIN IS FILLED AND GONE AGAIN WHILE ITS TAB'S CLIENT RESTS: what the browser said of that tab meanwhile is still judged by the fence. */
  async function lateFill(Med, tag) {
    const H = hand(), filled = new Set(), counts = new Map();
    const w = await world(Med, { loginFence: fenceOf(filled, counts), readsNothingMs: 0, lookEvery: H.lookEvery }), c = await client(await w.grant('k-f', B.url, ['T1', 'T2']), tag), conn = B.by.get(tag);
    const [s1, s2] = await Promise.all(['T1', 'T2'].map(async (targetId) => (await c.call({ targetId, flatten: true }, 'Target.attachToTarget')).result.sessionId));
    const say = (method, params, sessionId) => conn.send(JSON.stringify({ method, params, sessionId }));
    c.w.pause(); await untilRests(H, conn, s1);
    filled.add('T1'); counts.set('T1', 1);
    const trees = [0, 200000].map((large) => c.call({ large }, 'Page.getFrameTree', s1)); await until(() => conn.got.filter((m) => m === 'Page.getFrameTree').length === 2);   // a small answer, and one past src/cdp-large-reply.js LARGE_PAST
    say('Page.screencastFrame', { is: 'the filled tab' }, s1); say('Page.frameNavigated', { frame: { id: 'T1', url: NEXT, urlFragment: '#short' } }, s1); say('Target.targetInfoChanged', { targetInfo: { targetId: 'T1', type: 'page', title: 'short', url: NEXT } });
    filled.add('T3'); counts.set('T3', 1);   // …and one filled in a tab that T1 opened meanwhile: the hub has not read that it is there
    say('Target.attachedToTarget', opened); say('Page.screencastFrame', { is: 'a tab opened meanwhile' }, 'S-T3'); say('Page.frameNavigated', { frame: { id: 'T3', url: NEXT } }, 'S-T3');
    say('Page.screencastFrame', { is: 'another tab' }, s2); say('Tracing.dataCollected', { value: [{ n: 7 }] });
    filled.clear(); await sleep(20); c.w.resume();
    const asked = !!(await until(() => conn.got.includes('Browser.getVersion'))), at = (await Promise.all(trees)).map((a) => a && a.result); await c.call();   // behind the browser's answer to the hub's own question
    say('Page.screencastFrame', { is: 'the same tab afterwards' }, s1); say('Page.screencastFrame', { is: 'the new tab afterwards' }, 'S-T3'); await c.call();
    const out = { asked, tree: at.map((r) => r && `${r.frameTree.frame.url} ${(r.pad || '').length}`), traced: c.seen.length, said: c.said.map((m) => `${m.method.split('.')[1]} ${m.params.is || JSON.stringify(m.params.frame || m.params.targetInfo)}`) }; c.w.terminate(); return out;
  }
  /** A SECOND REST THAT BEGINS BEFORE THE FIRST ONE'S ANSWER IS READ, a login standing filled in T1 all the while: T3, opened in the first, is late until the
   *  first answer alone (never filled itself). The browser's two answers are said by hand. → the pictures of T3 the agent was shown */
  async function twoRests(Med, tag) {
    const H = hand(), filled = new Set(), counts = new Map(), w = await world(Med, { loginFence: fenceOf(filled, counts), readsNothingMs: 0, lookEvery: H.lookEvery }), c = await client(await w.grant('k-2'), tag), conn = B.by.get(tag); conn.keeps = [];
    const s1 = (await c.call({ targetId: 'T1', flatten: true }, 'Target.attachToTarget')).result.sessionId, say = (method, params, sessionId) => conn.send(JSON.stringify({ method, params, sessionId }));
    for (const n of [1, 2]) { const had = conn.keeps.length; H.looks.clear(); c.w.pause(); await untilRests(H, conn, s1); if (n === 1) { filled.add('T1'); counts.set('T1', 1); say('Target.attachedToTarget', opened); } c.w.resume(); await until(() => conn.keeps.length > had); }
    const [first, ...others] = conn.keeps; conn.keeps = null; first?.(); say('Page.screencastFrame', { is: 'between' }, 'S-T3'); for (const x of others) x();
    await c.call(); await c.call();   // the first comes behind all that waited for a client that rested again: every rest has ended and asked; the second behind those answers
    say('Page.screencastFrame', { is: 'behind both' }, 'S-T3');
    await until(() => c.said.some((m) => m.params.is === 'behind both')); const out = c.said.map((m) => m.params.is).filter(Boolean).join(); c.w.terminate(); return out;
  }
  /** A LENT DOWNLOAD FOLDER WHOSE BOUND PASSES WHILE ITS OWNER'S CONNECTION RESTS, and a download that is read only afterwards. The put-back's answer lies unread as long as
   *  that client rests: past the hub's own bound for it (four seconds) the hub puts the folder back by another road, and until that is answered it says of a download that it began «while this
   *  profile's download folder was being put back», rightly. That bound is held off here, so the leg judges the one order it is about */
  async function unseen(Med, tag, ms = LONG) {
    const H = hand(), w = await world(Med, { readsNothingMs: 0, lookEvery: H.lookEvery, windowBoundMs: 200, windowAnswerMs: 2 * LONG }), c = await client(await w.grant('k-d'), tag), conn = B.by.get(tag), sets = () => conn.got.filter((m) => m === 'Browser.setDownloadBehavior').length;
    c.w.pause(); await untilRests(H, conn);
    c.call({ behavior: 'allowAndName', downloadPath: '/made-up', eventsEnabled: true }, 'Browser.setDownloadBehavior');
    await until(() => w.told.length > 0 && sets() > 1);   // lent, and put back on the same connection
    conn.send(JSON.stringify({ method: 'Browser.downloadWillBegin', params: { frameId: 'T1', guid: 'g-1', url: 'https://in.example/f', suggestedFilename: 'f' } }));
    c.w.resume(); await until(() => w.told.length > 1, ms);
    const out = w.told.map((x) => x.why); c.w.terminate(); return out;
  }
  /** THE OTHER WAY: a client sends more than its browser takes. `cut`: the browser goes while it rests. */
  async function pushes(Med, tag, { cut = false, ms = LONG } = {}) {
    const w = await world(Med, { readsNothingMs: 0 }), c = await client(await w.grant('k-u'), tag), conn = B.by.get(tag), pad = 'x'.repeat(900000), calls = [], stands = await restOf(c.w._socket); conn.pause(); let rests = false;
    while (!(rests = stands(2 * MB)) && calls.length < CALLS) { if (left(c.w._socket) <= 2 * MB) for (let i = 0; i < 5; i++) calls.push(c.call({ pad })); await sleep(20); }
    if (!rests) await until(() => left(c.w._socket) === 0);   // all of it went into the hub
    const out = { sent: calls.length, kept: left(c.w._socket) }; let over = false; c.w.on('close', () => { over = true; });
    if (cut) { conn.terminate(); out.over = !!(await until(() => over, ms)); } else { conn.resume(); out.answered = (await Promise.race([Promise.all(calls), sleep(LONG).then(() => [])])).filter(Boolean).length; }
    c.w.terminate(); return out;
  }
  const OLD_CLOSE = copy(F_LINK, "if (m.op === 'tcp-close' && sessions.get(m.chan)?.onFarClose) { sessions.get(m.chan).onFarClose(); return; }", '', 'close-as-said'), AT_REST = copy(F_LINK, ' try { handle.onWritable?.(); } catch { } };   // this side', ' };   // this side', 'never-told-on');
  const LAN_REST = copy(F_PF, 'gone = true; handle.onWritable?.(); handle.onClose?.();', 'gone = true; handle.onClose?.();', 'lan-never-told-on');
  const JUST_READ = COPY.load(F_MED, anchored(anchored(src(F_MED), 'const evLate = Boolean(late && (evTid ? isLate(late, evTid) : evSid));', 'const evLate = false;', 'RED late-events-raw'), ' : conn.late ? pend.filledAt : null;', ' : null;', 'RED late-answers-raw'), 'late-raw'), KNOWN = copy(F_MED, 'knew: was.sum !== sum ? tabs : null', 'knew: null', 'opened-meanwhile'), LAST_ONE = copy(F_MED, 'const l = others(); conn.late = l.length ? l : null;', 'if (conn.late[conn.late.length - 1] === late) conn.late = null;', 'the-last-answer-alone'), BLINDLY = copy(F_MED, 'unread: !!(x.conn && x.conn.flow && x.conn.flow.facts().paused)', 'unread: false', 'bound-says-none');
  const ONE_WAY = copy(F_MED, ': String(data)); flowUp.sent(); }', ': String(data)); }', 'one-way'), HUNG = copy(F_MED, 'if (c.flowUp.end()) {', 'if (c.flowUp.end() && false) {', 'client-left-at-rest');
  const NONE = overSlow('if (quiet >= endMs) {', 'if (false) {', 'nobody-ended'), BLIND = overSlow('taken > last ||', '', 'progress-ignored');
  const LEASE = copy(F_MED, "      closeBoth(1008, 'client_read_nothing');", "      closeConns(g, 1008, 'client_read_nothing');", 'whole-lease'), POLITE = copy(F_MED, 'if (paused) up.terminate(); else up.close();', 'up.close();', 'closed-politely');
  const TWICE = copy(F_ACC, 'counts: () => !SLOW.isHubReader(sock),', '', 'judged-twice'), UNCOUNTED = copy(F_MED, 'waiting: out.bytes,', '', 'scrub-not-counted');
  const ONE_END = copy(F_PF, 'net.createServer({ allowHalfOpen: true }', 'net.createServer({ allowHalfOpen: false }', 'both-ends-at-once'), SAYS_NONE = overSlow('if (ok !== false || !tells) return true;', 'if (ok !== false || !tells) return;', 'gives-nothing-back', F_EXIT, "require('./slow-reader.js')"), KEEPS_ON = copy(F_EXIT, 'gone = true; pend = []; try { sock.end(); } catch {} sock.resume();', 'try { sock.end(); } catch {}', 'ended-and-kept');
  const EXIT = require('../' + F_EXIT);
  const SCENES = 'end none lease polite raw rest3 twice sip blind scrub uncounted scrubRest scrubEnd tail tailWas send sendWas late lateWas dl dlWas push pushCut pushWas pushHung lateNew crumb halfRed greeted greetedWas closed closedWas two twoWas'.split(' ');
  const [end, none, lease, polite, raw, rest3, twice, sip, blind, scrub, uncounted, scrubRest, scrubEnd, tail, tailWas, send, sendWas, late, lateWas, dl, dlWas, push, pushCut, pushWas, pushHung, lateNew, crumb, halfRed, greeted, greetedWas, closed, closedWas, two, twoWas] = await Promise.all([ends(MED), ends(NONE, { by: hand(), wait: 50, cutIn: 200 }), ends(LEASE), ends(POLITE, { cutIn: 1000 }), rawEnds(), pairedRest(ACC, 'paired-rest'), pairedRest(TWICE, 'paired-twice'), sips(MED, 'sip'), sips(BLIND, 'sip-blind'), scrubs(MED, 'scrub'), scrubs(UNCOUNTED, 'scrub-uncounted'), scrubs(MED, 'scrub-rest', { rest: true }), scrubs(MED, 'scrub-end', { rest: true, endMs: 300 }),
    tails(undefined, 'tail'), tails(OLD_CLOSE, 'tail-was', 'one window and a last part'), sends({}, 'send'), sends({ Link: AT_REST, Pf: LAN_REST }, 'send-was', 1200), lateFill(MED, 'late'), lateFill(JUST_READ, 'late-was'), unseen(MED, 'unseen'), unseen(BLINDLY, 'unseen-was', 1500), pushes(MED, 'push'), pushes(MED, 'push-cut', { cut: true }), pushes(ONE_WAY, 'push-was'), pushes(HUNG, 'push-hung', { cut: true, ms: 1500 }),
    lateFill(KNOWN, 'late-new'), crumbs(MED, 'crumb'), halfWas(ONE_END, 'half-was'), unmet(EXIT, 'greeted'), unmet(SAYS_NONE, 'greeted-was', { ms: 800 }), unmet(EXIT, 'closed', { ends: true }), unmet(KEEPS_ON, 'closed-was', { ends: true, ms: 800 }), twoRests(MED, 'two'), twoRests(LAST_ONE, 'two-was')].map((p, i) => timed(SCENES[i], p)));
  const [cure, was] = await measured;
  const slowly = await judged;

  console.log(`② the hub's memory while a client reads nothing (${mb(ROAD * FLOOD)} MB sent: 45, and what the kernels of one connection may take here)`);
  for (const [road, name, bound] of [['here', 'this machine\'s browser', 12], ['paired', 'a paired machine\'s, through the proxy', 12], ['raw', 'the raw road to a paired machine\'s', 4]]) {
    const a = cure.roads[road], b = was.roads[road];
    ok(b.kept < MB && b.held > bound * MB && a.held < bound * MB && (road === 'raw' || a.held > MB) && [a, b].every((x) => x.settled && x.stood && x.gone), `${name}: as it was the hub held ${mb(b.held)} MB of ${mb(b.sent)}; now ${mb(a.held)} MB (under ${bound}); ${mb(a.kept)} MB stay with the browser, the rest in the kernels on the way`, { now: a, was: b });
  }
  ok(slowly.settled && slowly.read === 4 && looks === 17, 'at rest is five looks at which the hub had read nothing more: with all else equal from the first look on, one that has not begun, or that still reads, is waited for (three equal looks of all else were taken for a rest while 28 MB were to come)', { slowly, looks });
  ok(cure.roads.paired.whole === true, 'that client reads on: every message arrives, in its order (the longest road)', cure.roads.paired);
  console.log(`③ the forwards: the near side rests (down), the far side rests (up); ${mb(ALL.length)} MB each, all at once (${mb(ALL.length + BLOB.length)} MB each at the hub as it was)`);
  for (const [way, text] of [['down', 'the near side does not read'], ['up', 'the far side does not read']]) {
    const a = cure[way], b = was[way], names = Object.keys(a.kept), n = way === 'down' ? 11 : 6;   // …and the five half-closed
    ok(names.length === n && b.held > 20 * MB && a.held < n * MB && a.settled && b.settled, `${text}: as it was the hub held ${mb(b.held)} MB for six; now ${mb(a.held)} MB for ${n} (under one each); ${mb(names.reduce((x, n) => x + a.kept[n], 0))} MB stay with their senders, the rest in the kernels on the way`, { now: a, was: b });
    ok(names.every((n) => a.whole[n]) && a.echo && b.echo, `…it reads on: all ${n} get every byte in its order${way === 'down' ? ', then the end' : ''} (${names.join(', ')}); another connection of the same machine answered meanwhile`, a);
  }
  for (const l of [...cure.lines, ...was.lines]) console.log(l);
  console.log('③b a far side that closes');
  const kinds = Object.keys(tail);
  ok(kinds.length === 5 && kinds.every((k) => tail[k].rested && tail[k].same && tail[k].n === tail[k].want && tail[k].closedAt === tail[k].want && !tail[k].early), `while its reader rests: what it said last is there before the end is (${kinds.join(', ')})`, tail);
  const cutTail = tailWas['one window and a last part'];
  ok(cutTail.early && cutTail.n < cutTail.want && !cutTail.same, `RED (the close taken as it is said): ${cutTail.want - cutTail.n} bytes of the answer never came, and the reader saw a clean end`, tailWas);
  const cuts = Object.keys(send);
  ok(cuts.length === 3 && cuts.every((k) => send[k].rests && send[k].kept > 0 && send[k].over), `while its client sends: the client is read on and its connection ends (${cuts.join(', ')})`, send);
  ok(cuts.every((k) => sendWas[k].rests && sendWas[k].kept > 0 && !sendWas[k].over && sendWas[k].then.read === sendWas[k].hub.read), 'RED (nobody told to go on): the client\'s connection rests for good, on both roads: not one byte more is read of it', sendWas);
  ok(halfRed.over && halfRed.n < ALL.length, `RED of the half-closed callers of ③ (a forward that ends its own side at the caller's end): ${halfRed.n} of ${ALL.length} bytes came`, halfRed);
  ok(greeted.held && greeted.same && !greeted.paused, `an exit whose far side greets late: the caller sent ${greeted.of} bytes meanwhile, rested past the first 64 KB of them, and goes on: all of them, in their order`, greeted);
  ok(greetedWas.held && greetedWas.n < greetedWas.of && greetedWas.paused, 'RED (the join gives nothing back): nothing sets that caller going again', greetedWas);
  ok(closed.held && closed.gone && closedWas.held && !closedWas.gone, '…one that ends before its greeting: what the caller still sends is read and dropped, its leaving is seen and the exit keeps no entry (RED: it is held as before the greeting: its connection stays)', { closed, closedWas });
  console.log('④ the end by time');
  const t = end.told[0] || {};
  ok(end.told.length === 1 && t.browserKey === 'k-a' && t.profileId === 'bp-one' && t.why === M.SLOW_CLIENT_TOLD && t.quietMs >= 300 && t.held > 8 * MB && end.cut && end.over && end.over.code === 1008 && end.over.why === 'client_read_nothing' && end.order, 'a client that takes no byte for the bound: ITS connection ends, by name (1008 client_read_nothing, read when it reads again); the browser\'s side is cut at once; its conversation is told once, with how long and how much', end);
  ok(end.two && end.other && end.again, '…the same conversation\'s other connection and another conversation on that browser go on, and it connects again', end);
  ok(end.lines.length === 1 && /k-a on bp-one: a client's connection was ended: it had taken nothing from the hub for \d+ seconds while \d+\.\d MB waited for it/.test(end.lines[0]) && !/xxxx|Tracing/.test(end.lines[0]), '…one line in the journal: numbers, no content', end.lines);
  ok(raw.e1.length === 1 && raw.e2.length === 1 && raw.e1[0].quietMs >= 300 && raw.e1[0].held > 0 && raw.e1[0].hostId === 'lab' && raw.e1[0].remotePort === raw.port && raw.cut && raw.two && raw.lines.length === 1 && /cdp forward lab:\d+: a client's connection was ended: it had taken nothing from the hub for \d+ seconds while \d+\.\d MB waited for it/.test(raw.lines[0]) && !/xxxx|Tracing/.test(raw.lines[0]), 'the raw road: the client that dialed the forward itself is ended the same way; every asker of the forward hears it, with the machine and its port; another client on it goes on', raw);
  ok(rest3.stands && rest3.full && rest3.whole && !rest3.over, 'a paired machine\'s browser THROUGH the proxy: the forward never ends the proxy\'s own connection while its client rests; that client reads on, every message in its order', rest3);
  ok(sip.ended === 0 && sip.stands && sip.whole && sip.looks === 22 && sip.waited === 22, 'one long message (60 MB and more) taken a little at a time, for more than twice the bound, some of it waiting in the hub at every look: never ended, and whole', sip);
  ok(crumb.told === 1 && crumb.cut && crumb.looks >= 10 && crumb.read === crumb.looks * 1024, `THE LIMIT of that: one that takes less than a step of the kernel in the whole bound (here one KB a look, ${crumb.looks} of them) is ended as one that reads nothing: its kernel asks for no more, and the hub cannot see it`, crumb);
  for (const x of [end, raw, sip, crumb]) console.log(x.took);
  ok(scrub.answered && scrub.at > 0 && scrub.at * 0.9 < 12 && scrub.n === 40 && scrub.order && scrub.shown === 0, 'a profile with a vault value: what waits for the scrub counts, so the browser is paused before the scrub\'s own bound: nothing withheld, the order stands, no value shown', scrub);
  ok(scrubRest.answered && scrubRest.n === 40 && scrubRest.order && scrubRest.shown === 0 && scrubEnd.told === 1 && scrubEnd.cut, '…the same with a client that rests and then reads on: all of it, in its order, no value shown; one that never reads on is ended by time with frames still at the scrub', { scrubRest, scrubEnd });
  ok(none.told.length === 0 && !none.cut, 'RED (no end): the connection stands for ever', none);
  ok(lease.told.length === 1 && !lease.two && lease.other, 'RED (the whole lease ended): the conversation\'s other connection goes with it', lease);
  ok(polite.told.length === 1 && !polite.cut, 'RED (a closing handshake with a paused socket): the browser keeps what it had for that client', polite);
  ok(!twice.stands, 'RED (the forward judges the proxy\'s connection too): a client that rests is ended by a clock that is not its own', twice);
  ok(blind.ended === 1 && !blind.stands && blind.looks <= 12, 'RED (progress not looked at): a slow client that reads is ended at the bound', blind);
  ok(uncounted.answered && uncounted.at === 40 && uncounted.n < 40, 'RED (what waits for the scrub not counted): messages past the scrub\'s bound are withheld', uncounted);

  console.log('⑤ what a rest makes late, and the other way');
  const LATE = ['another tab', 'the same tab afterwards', 'the new tab afterwards'].map((x) => 'screencastFrame ' + x), NAMED = ['frameNavigated {"id":"T1","url":"https://in.example"}', 'targetInfoChanged {"targetId":"T1","type":"page","title":"","url":"https://in.example"}', 'attachedToTarget {"targetId":"T3","openerId":"T1","type":"page","title":"","url":"https://in.example"}', 'frameNavigated {"id":"T3","url":"https://in.example"}'];
  ok(late.asked && late.said.join('|') === [...NAMED, ...LATE].join('|') && late.traced === 0 && late.tree.join('|') === `${AT} 0|${AT} 200000`, 'a login filled and gone again while its tab\'s client rested: that tab\'s picture and the trace are not shown, its next address is its site alone, its title nothing, and an answer asked meanwhile, a small one and a large, is the fence\'s; the same for a tab it opened and filled meanwhile, which the hub did not know yet; another tab is untouched, and so are these once the browser has answered', late);
  ok(lateWas.said.length > late.said.length && lateWas.said.some((x) => /the filled tab/.test(x)) && lateWas.said.some((x) => x.includes('?p=short')) && lateWas.tree.join('|') === `${NEXT} 0|${NEXT} 200000`, 'RED (judged as it is read): the filled tab\'s picture and the address with the typed value reach the agent, in events and in both answers', lateWas);
  ok(lateNew.said.some((x) => /a tab opened meanwhile/.test(x)) && lateNew.said.filter((x) => x.includes('?p=short')).length === 2 && !lateNew.said.some((x) => /the filled tab/.test(x)), 'RED (the tabs known at the rest\'s end alone): the picture and the address of the tab opened meanwhile reach the agent', lateNew);
  ok(two === 'between,behind both' && twoWas === 'behind both', 'a second rest before the first one\'s answer is read: a tab opened in the first is shown again behind the first answer (RED: only the last answer counts, and a slow client loses that tab\'s events)', { two, twoWas });
  ok(dl.length === 2 && M.windowToldText(dl[0]).includes('could not see how your download stood') && dl[1] === M.UNSEEN_BEGIN_TOLD, 'a download folder\'s bound that passes while its owner\'s connection rests: told as not seen, and a download read afterwards as one whose place the hub cannot name', dl);
  ok(/no download of its tab began/.test(dlWas[0]), 'RED (the rest not looked at): the agent is told that no download began', dlWas);
  ok(push.kept > 2 * MB && push.answered === push.sent, `a client that sends more than its browser takes keeps the rest itself (${mb(push.kept)} of ${mb(push.sent * 900000)} MB); the browser takes on: every call is answered`, push);
  ok(pushCut.kept > 2 * MB && pushCut.over, '…and when its browser goes meanwhile, its connection ends', pushCut);
  ok(pushWas.kept === 0 && pushWas.sent === CALLS, `RED (one way alone): all ${mb(pushWas.sent * 900000)} MB of it went into the hub`, pushWas);
  ok(pushHung.kept > 2 * MB && !pushHung.over, 'RED (the client left at rest): its closing handshake is never read', pushHung);

  console.log(`(ms from the scenes' start to each one's end, the last five: ${took.sort((a, b) => b[1] - a[1]).slice(0, 5).map((x) => x.join(' ')).join(' · ')})`);
  for (const r of copiesCensus(COPY.files, COPY.dir, REPO, { minCopies: 23 })) ok(r.pass === true, r.name, r.detail);
  for (const c of closers.reverse()) { try { c(); } catch { /* closed */ } }
  report();
}

if (process.argv[2] === 'hub') await hub(process.argv[3]); else await row();
