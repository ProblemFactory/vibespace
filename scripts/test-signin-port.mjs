#!/usr/bin/env node
// THE STORAGE SIGN-IN'S FIXED PORT AND WHO HAS ITS NUMBER (row B-4893). Fast tier, in process + small stand-in programs.
//
// rclone answers a sign-in at ONE port of the machine, a constant of the program, and the number lies inside the range the system
// hands to outgoing connections. A loopback connection that was given it made every sign-in fail while it stood. No suite can
// count on that one number being free on a machine others use, so every leg here takes the number a connection WAS GIVEN and
// stands the program's port there (MountManager.AUTH_PORT) — the rule is the same for any number.
//   ① the rule, measured on this machine's own system: a plain connection keeps its number from a listener, also for a while
//     after this side ended it; one dialled through src/loopback-share.js never does (CONTROL: the same dials unwrapped)
//   ② every road of the hub passes the one place: net, a kept http connection, a WebSocket, fetch
//   ③ a dial by name is kept in sight and given back by a reset
//   ④ the table of connections read as text (PURE)
//   ⑤ the sign-in's real door (MountManager.startDriveAuth) with a stand-in program that binds as the real one does
//   ⑥ the place is wrapped at the start of the hub and of the device agent
// Never a real rclone, never its own port, no setting of the system read or changed.
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, anchored } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { checker, verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const { ok, report } = checker();
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const LS = require(path.join(REPO, 'src/loopback-share.js'));
const { MountManager } = require(path.join(REPO, 'src/mounts.js'));
const { WebSocketServer, WebSocket } = require('ws');
const ROOT = scratch('held-port');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch {} });
const M = mutantCopies('held-port', REPO);

const listenOn = (srv, port = 0) => new Promise((resolve, reject) => { srv.once('error', reject); srv.listen({ port, host: '127.0.0.1', exclusive: true }, () => resolve(srv.address().port)); });
/** A listener's bind as rclone's (Go) and node's both make it — SO_REUSEADDR, 127.0.0.1, that number: null = it opened */
const opens = async (port) => { const s = net.createServer(); try { await listenOn(s, port); } catch (e) { return e.code; } await new Promise((r) => s.close(r)); return null; };
const echoes = (sock, word) => new Promise((resolve) => { const t = setTimeout(() => resolve(false), 4000); sock.once('data', (d) => { clearTimeout(t); resolve(String(d) === word); }); sock.write(word); });
const connected = (sock) => new Promise((resolve, reject) => { sock.once('connect', () => resolve(sock)); sock.once('error', reject); });
const closed = (sock) => (sock.destroyed && sock.closed ? Promise.resolve() : new Promise((r) => sock.once('close', r)));
const echo = net.createServer((s) => { s.on('error', () => { }); s.on('data', (d) => s.write(d)); });
const EP = await listenOn(echo);
const LINUX = process.platform === 'linux';

console.log('① the rule, on this machine\'s own system');
{
  const plain = await connected(net.connect(EP, '127.0.0.1')), N = plain.localPort;
  const during = await opens(N), alive = await echoes(plain, 'plain');
  if (LINUX) ok(during === 'EADDRINUSE' && gateOf(alive), 'CONTROL: a plain connection to a loopback address keeps its number from a listener there — the picture of the row', { during, alive });
  plain.end(); await closed(plain);
  const after = await opens(N);
  if (LINUX) ok(after === 'EADDRINUSE', 'CONTROL: ended by this side it STILL keeps the number (the system holds it for a minute) — so to look at the number, end and dial again would leave it taken', after);
  const reset = await connected(net.connect(EP, '127.0.0.1')), R = reset.localPort;
  reset.resetAndDestroy(); await closed(reset);
  ok(await opens(R) === null, 'ended by a reset it leaves nothing behind: a listener opens at once');

  ok(LS.install() === true && LS.install() === false, 'the place is wrapped once; a second ask changes nothing');
  const shared = await connected(net.connect(EP, '127.0.0.1')), S = shared.localPort;
  const srv = net.createServer((s) => { s.on('error', () => { }); s.end('the program answers'); });
  let bindErr = null; try { await listenOn(srv, S); } catch (e) { bindErr = e.code; }
  const said = bindErr ? null : await new Promise((r) => { let b = ''; const c = net.connect(S, '127.0.0.1'); c.on('data', (d) => { b += d; }); c.on('close', () => r(b)); c.on('error', () => r(null)); });
  ok(bindErr === null && said === 'the program answers' && gateOf(await echoes(shared, 'shared')), 'a connection dialled through the place: a program listens at its very number and is reached there, and the connection goes on carrying its own words', { bindErr, said });
  if (!bindErr) await new Promise((r) => srv.close(r));
  shared.end(); await closed(shared);
  ok(await opens(S) === null, '…and ended by this side its number is open at once');
}

console.log('② every road passes the one place');
{
  /** one road: a server that holds its answer, the road's connection, its number as the server sees it → does a listener open there? */
  const roads = {
    'net.connect({ host, port })': async () => { const s = await connected(net.connect({ host: '127.0.0.1', port: EP })); return { at: s.localPort, end: () => s.destroy() }; },
    'new net.Socket().connect(port, host)': async () => { const s = new net.Socket(); s.connect(EP, '127.0.0.1'); await connected(s); return { at: s.localPort, end: () => s.destroy() }; },
    'http.get (no agent of its own)': () => heldHttp((p) => http.get({ host: '127.0.0.1', port: p, path: '/x' }).on('error', () => { })),
    'fetch': () => heldHttp((p) => { fetch(`http://127.0.0.1:${p}/x`).then((r) => r.text()).catch(() => { }); }),
    'a WebSocket': async () => { const w = new WebSocketServer({ host: '127.0.0.1', port: 0 }); await new Promise((r) => w.once('listening', r)); let at = 0; const got = new Promise((r) => w.once('connection', (_s, q) => { at = q.socket.remotePort; r(); })); const c = new WebSocket(`ws://127.0.0.1:${w.address().port}/`); c.on('error', () => { }); await got; return { at, end: async () => { c.terminate(); await new Promise((r) => w.close(r)); } }; },
  };
  async function heldHttp(ask) { let at = 0, res = null; const srv = http.createServer(); const got = new Promise((r) => srv.once('request', (q, s) => { at = q.socket.remotePort; res = s; r(); })); const p = await listenOn(srv); ask(p); await got; return { at, end: async () => { res.end('x'); srv.closeAllConnections(); await new Promise((r) => srv.close(r)); } }; }
  const readAll = async () => { const out = {}; for (const [name, dial] of Object.entries(roads)) { const c = await dial(); out[name] = await opens(c.at); await c.end(); } return out; };
  const on = await readAll();
  ok(Object.values(on).every((v) => v === null), `each road's connection leaves its number open to a program (${Object.keys(roads).length} roads)`, on);
  LS.uninstall();
  const off = await readAll();
  LS.install();
  if (LINUX) ok(Object.values(off).every((v) => v === 'EADDRINUSE'), 'CONTROL: the same roads unwrapped each keep it', off);

  // the agents name their kept connections by the options they were dialled with: the caller's options stay as they were
  const seen = []; const srv = http.createServer((q, s) => { seen.push(q.socket.remotePort); s.end('kept'); }); const p = await listenOn(srv);
  const agent = new http.Agent({ keepAlive: true, maxSockets: 1 });
  const ask = () => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: p, path: '/', agent }, (r) => { r.resume(); r.on('end', () => setImmediate(resolve)); }).on('error', reject));
  await ask(); await ask(); await ask();
  const given = Object.freeze({ host: '127.0.0.1', port: EP }); const f = await connected(net.connect(given)); const untouched = !('localAddress' in given); f.destroy();
  ok(new Set(seen).size === 1 && seen.length === 3 && gateOf(untouched), 'a kept http connection is still used again (three asks, one connection), and the caller\'s own options are not written on', { seen, untouched });
  agent.destroy(); await new Promise((r) => srv.close(r));
}

console.log('③ a dial by name is kept in sight, and given back by a reset');
{
  const s = await connected(net.connect(EP, 'localhost')), N = s.localPort; s.on('error', () => { });
  const during = await opens(N), n = LS.giveBack(N);
  await closed(s);
  ok((!LINUX || during === 'EADDRINUSE') && n === 1 && gateOf(await opens(N) === null) && LS.giveBack(N) === 0, 'the connection by name has the number until it is asked for; then it is reset, the number is open at once and nothing is kept of it', { during, n });
  const K = LS.kindOf;
  ok(K({ host: '127.0.0.1', port: 1 }) === 'share' && K({ host: '127.0.1.1' }) === 'share' && K({ host: 'localhost' }) === 'name' && K({}) === 'name'
    && K({ host: '192.0.2.7' }) === null && K({ host: '::1' }) === null && K({ path: '/x.sock' }) === null && K({ host: '127.0.0.1', localPort: 5 }) === null && K({ host: '127.0.0.1', localAddress: '127.0.0.2' }) === null,
  'who is bound, who is watched, who is left alone: an address of the loopback / a name / another machine, a socket file, a bind the caller chose');
}

console.log('④ the table of connections, read as text');
{
  const row = (n, l, r, st) => `   ${n}: ${l} ${r} ${st} 00000000:00000000 00:00000000 00000000  1000        0 4242 1`;
  const hex = (n) => n.toString(16).toUpperCase().padStart(4, '0'), P = 41000, h = hex(P), FAR = EP;   // the far end's number = the echo server's own, any will do
  const T = (...rows) => ['  sl  local_address rem_address   st tx_queue rx_queue', ...rows].join('\n');
  const a = LS.holdersOf(T(row(0, `0100007F:${h}`, `0100007F:${hex(FAR)}`, '01'), row(1, `0100007F:${hex(FAR)}`, `0100007F:${h}`, '01')), P);
  const b = LS.holdersOf(T(row(0, `0100007F:${h}`, '00000000:0000', '0A')), P), any = LS.holdersOf(T(row(0, `00000000:${h}`, '00000000:0000', '0A')), P);
  const six = LS.holdersOf(T(row(0, `${'0'.repeat(32)}:${h}`, `${'0'.repeat(32)}:0000`, '0A')), P), one6 = LS.holdersOf(T(row(0, `${'0'.repeat(24)}01000000:${h}`, `${'0'.repeat(32)}:0000`, '0A')), P);
  const w = LS.holdersOf(T(row(0, `0100007F:${h}`, `0100007F:${hex(FAR)}`, '06')), P);
  const lan = LS.holdersOf(T(row(0, `0702000A:${h}`, `0100007F:${hex(443)}`, '01')), P), none = LS.holdersOf('', P);
  ok(JSON.stringify(a) === JSON.stringify({ listening: false, connections: [`127.0.0.1:${FAR}`], ended: 0 }), 'a connection that has the number: its far end is said; the far end\'s own row is not counted', a);
  ok(b.listening && any.listening && six.listening && !one6.listening && w.ended === 1 && w.connections.length === 0 && !lan.listening && lan.connections.length === 0 && none.connections.length === 0,
    'a listener (at 127.0.0.1, at every address, at every address of both families), a connection that has ended; a connection from another address of the machine does not stand in the way, nor a listener at ::1 alone', { b, any, six, one6, w, lan });
}

console.log('⑤ the sign-in\'s own door, with a stand-in program that binds as the real one does');
{
  // the stand-in = rclone authorize's shape: it listens at its port (or says rclone's own words and ends), prints the local address,
  // sends a browser on, and prints the token between its marks once a code comes back. Each start is noted in a file
  const standin = (port, tag) => {
    const f = path.join(ROOT, 'rclone-' + tag), log = f + '.starts';
    fs.writeFileSync(f, `#!${process.execPath}
const http = require('http'), fs = require('fs'), P = ${port};
fs.appendFileSync(${JSON.stringify(log)}, 'start\\n');
const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (u.pathname === '/auth') { r.writeHead(302, { location: 'http://127.0.0.1:' + P + '/consent?state=s' }); return r.end(); }
  r.end('ok'); if (u.searchParams.get('code')) { console.log('--->\\n{"access_token":"stand-in"}\\n<---'); } });
s.on('error', (e) => { console.error('Fatal error: failed to start auth webserver: listen tcp 127.0.0.1:' + P + ': bind: ' + (e.code === 'EADDRINUSE' ? 'address already in use' : e.code)); process.exit(1); });
s.listen({ port: P, host: '127.0.0.1', exclusive: true }, () => console.error('NOTICE: go to the following link: http://127.0.0.1:' + P + '/auth?state=standin'));
`); fs.chmodSync(f, 0o755);
    return { bin: f, starts: () => { try { return fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } } };
  };
  /** the stand-in was refused its port at least once in this press (its own words are in the sign-in's buffer) → `then` */
  const onceRefused = (mm, then) => { const t = setInterval(() => { const st = mm._driveAuth; if (st && /address already in use/.test(st.buf)) { clearInterval(t); then(); } }, 5); t.unref(); };
  /** one press at the real door, the program's port at `port` → what the person gets */
  const press = async (Cls, port, tag, { waitMs = 500, urlWaitMs = 6000, during = null } = {}) => {
    const keep = { p: Cls.AUTH_PORT, w: Cls.AUTH_PORT_WAIT_MS, u: Cls.AUTH_URL_WAIT_MS };
    Cls.AUTH_PORT = port; Cls.AUTH_PORT_WAIT_MS = waitMs; Cls.AUTH_URL_WAIT_MS = urlWaitMs;
    const dataDir = path.join(ROOT, 'data-' + tag); fs.mkdirSync(dataDir, { recursive: true });
    const mm = new Cls({ dataDir }), S = standin(port, tag);
    mm.rcloneBin = () => S.bin; mm._killOrphanAuthorize = async () => [];
    let r = null, err = null, back = null;
    try {
      const p = mm.startDriveAuth({ backend: 'drive' }); if (during) onceRefused(mm, during);
      try { r = await p; } catch (e) { err = e; }
      if (r && r.url) back = await mm.forwardDriveCallback(`http://127.0.0.1:${port}/?state=s&code=c`).catch((e) => ({ error: e.message }));
      const st = mm._driveAuth, child = st && st.child;
      mm.cancelDriveAuth();
      if (child && child.exitCode === null && child.signalCode === null) await new Promise((res) => { const t = setTimeout(res, 4000); child.once('close', () => { clearTimeout(t); res(); }); });
      return { url: r && r.url, error: r && r.error, code: err && err.code, words: err && String(err.message), params: err && err.params, token: back && back.token, starts: S.starts(), left: !!(err && st) };
    } finally { Cls.AUTH_PORT = keep.p; Cls.AUTH_PORT_WAIT_MS = keep.w; Cls.AUTH_URL_WAIT_MS = keep.u; }
  };
  const said = (r) => ({ ...r, words: r.words && r.words.slice(0, 120) });
  const src = fs.readFileSync(path.join(REPO, 'src/mounts.js'), 'utf8');
  const OLD = M.load('src/mounts.js', anchored(src, 'if (st.portTaken && again++ < MountManager.AUTH_AGAIN_MAX)', 'if (false)', 'door-as-released'), 'door-as-released').MountManager;

  // THE RED PICTURE: the hub's own plain connection on the number, the door as released
  LS.uninstall();
  const held = await connected(net.connect(EP, '127.0.0.1'));
  const red = await press(OLD, held.localPort, 'red', { during: () => { OLD.AUTH_URL_WAIT_MS = 0; } });   // its whole wait is over once the program has said why it ended
  if (LINUX) ok(!red.url && /did not produce an auth URL: [\s\S]*address already in use/.test(String(red.error)) && red.starts === 1 && gateOf(await echoes(held, 'still')), 'CONTROL, the row\'s picture: a plain connection of the hub on the number, the door as released — no sign-in, only the program\'s own words after the whole wait', said(red));
  held.destroy(); LS.install();

  const mine = await connected(net.connect(EP, '127.0.0.1'));
  const own = await press(MountManager, mine.localPort, 'own');
  ok(!!own.url && own.starts === 1 && !!own.token && gateOf(await echoes(mine, 'mine')), 'a connection of the hub ON the number: the sign-in opens at its FIRST start, a code returned brings its token, and the connection goes on', said(own));
  mine.destroy();

  const byName = await connected(net.connect(EP, 'localhost')); byName.on('error', () => { });
  const named = await press(MountManager, byName.localPort, 'by-name', { waitMs: 60000 });
  ok(!!named.url && !!named.token && named.starts === (LINUX ? 2 : 1) && gateOf(!LINUX || byName.destroyed), 'a connection of the hub dialled BY NAME on the number: it is given back and the sign-in starts again by itself — one press', said(named));
  byName.destroy();

  // ANOTHER PROGRAM: a child of its own that dials as any program does and does what it is told
  const other = async (how) => {
    const f = path.join(ROOT, 'other.mjs');
    fs.writeFileSync(f, `import net from 'node:net';
if (process.argv[2] === 'listen') { const s = net.createServer(() => { }); s.listen(0, '127.0.0.1', () => console.log(s.address().port)); }
else { const c = net.connect(Number(process.argv[3]), '127.0.0.1', () => console.log(c.localPort)); c.on('error', () => { }); c.on('data', (d) => console.log('echo ' + d));
  process.stdin.on('data', (d) => { const w = String(d).trim(); if (w === 'end') c.end(); else if (w === 'reset') c.resetAndDestroy(); else c.write(w); }); }
`);
    const child = spawn(process.execPath, [f, how, String(EP)], { stdio: ['pipe', 'pipe', 'inherit'] });
    let out = ''; child.stdout.on('data', (d) => { out += d; });
    for (let i = 0; !/\n/.test(out) && i < 1000; i++) await nap(10);
    return { port: Number(out.split('\n')[0]), say: (w) => child.stdin.write(w + '\n'), heard: () => out, end: () => new Promise((r) => { child.once('close', r); child.kill('SIGKILL'); }) };
  };
  if (LINUX) {
    const x = await other('dial');
    const stays = await press(MountManager, x.port, 'other-stays');
    x.say('alive'); for (let i = 0; !/echo alive/.test(x.heard()) && i < 200; i++) await nap(10);
    ok(!stays.url && stays.code === 'sign_in_port_connection' && stays.params.peer === `127.0.0.1:${EP}` && stays.params.port === x.port && stays.starts === 1 && !stays.left && gateOf(/connection of another program there \(to 127\.0\.0\.1:\d+\)/.test(stays.words)) && gateOf(/echo alive/.test(x.heard())),
      'ANOTHER program\'s connection on the number: said as what it is, with its far end — never «another sign-in»; nothing of the sign-in is left and that connection is not touched', said(stays));
    const goes = await press(MountManager, x.port, 'other-goes', { waitMs: 60000, during: () => x.say('reset') });
    ok(!!goes.url && goes.starts === 2 && !!goes.token, '…and when it ends while the press waits, the sign-in goes on by itself', said(goes));
    await x.end();

    const e = await other('dial'); e.say('end');
    for (let i = 0; i < 200; i++) { if (LS.holdersOf(fs.readFileSync('/proc/net/tcp', 'utf8'), e.port).ended) break; await nap(10); }
    const ending = await press(MountManager, e.port, 'other-ended');
    ok(!ending.url && ending.code === 'sign_in_port_ending' && gateOf(/just ended keeps that number for up to a minute/.test(ending.words)), 'a connection that has just ended still has the number: said so, with the minute it takes', said(ending));
    await e.end();
  }
  if (LINUX) {
  const l = await other('listen');
  const listens = await press(MountManager, l.port, 'other-listens', { waitMs: 24 * 3600e3 });   // a wait it must not sit out: a listener is said after the short grace
  ok(!listens.url && listens.code === 'sign_in_port_listening' && listens.starts === 1, 'another program LISTENS there: said so, without sitting out the wait (a day here)', said(listens));
  await l.end();
  }

  const dlg = fs.readFileSync(path.join(REPO, 'src/lib/mounts-dialog.js'), 'utf8');
  ok(verdictOf(dlg.includes(`'http://127.0.0.1:${MountManager.AUTH_PORT}/?state=…&code=…'`)), 'the door\'s port is the one the dialog shows a person');
}

console.log('⑥ wrapped at the start of the hub and of the device agent');
{
  const at = (f) => { const t = fs.readFileSync(path.join(REPO, f), 'utf8'); return { n: t.split("loopback-share.js').install()").length - 1, before: t.indexOf("loopback-share.js').install()") }; };
  const hub = at('server.js'), agent = at('src/agentd/agentd.js'), hubText = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(hub.n === 1 && agent.n === 1 && verdictOf(hub.before < hubText.indexOf("require('./src/telemetry')")), 'one install each, before the hub loads what dials', { hub, agent });
}

LS.uninstall();
await new Promise((r) => { echo.close(r); setTimeout(r, 500); });
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1 })) ok(verdictOf(c.pass), c.name, c.detail);
report();
