#!/usr/bin/env node
// THE STORAGE SIGN-IN'S FIXED PORT AND WHO HAS ITS NUMBER (row B-4893). Fast tier, in process + small stand-in programs.
//
// rclone answers a sign-in at ONE port of the machine, a constant of the program, and the number lies inside the range the system
// hands to outgoing connections. A loopback connection that was given it made every sign-in fail while it stood. No suite can
// count on that one number being free on a machine others use, so every leg here takes the number a connection WAS GIVEN and
// stands the program's port there (MountManager.AUTH_PORT) — the rule is the same for any number.
//   ① the rule, measured on this machine's own system: a plain connection keeps its number from a listener, also for a while
//     after this side ended it; one dialled through src/loopback-share.js never does (CONTROL: the same dials unwrapped).
//     THE FOUNDATION: 200 such connections standing to ONE door have 200 numbers, and new ones never get an ended one's
//   ② every road of the hub passes the one place: net, a kept http connection, TLS, a WebSocket, fetch
//   ③ a dial by name is kept in sight and given back by a reset
//   ④ the table of connections read as text (PURE)
//   ⑤ the sign-in's real door (MountManager.startDriveAuth) with a stand-in program that binds as the real one does
//   ⑥ the attach program of a conversation on a dialled-in machine, started as the hub starts it: its standing connection too
//     (whose starts wrap the place, and where: scripts/test-loopback-dial-census.mjs)
// Never a real rclone, never its own port (r16059: no gate takes the real number), no setting of the system read or changed.
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import tls from 'node:tls';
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

  // THE FOUNDATION (round 537's first question): a dial that binds first gets its number before the far end is known. Were one number ever
  // given to two of them, the second to the same door would be refused
  const MANY = 200, dials = (n) => Promise.all(Array.from({ length: n }, () => connected(net.connect(EP, '127.0.0.1')).catch((e) => ({ refused: e.code || String(e) }))));
  const all = await dials(MANY), refusals = all.filter((c) => c.refused).map((c) => c.refused), at = all.filter((c) => !c.refused).map((c) => c.localPort);
  const open3 = []; for (const i of [0, 99, 199]) open3.push(at[i] ? await opens(at[i]) : 'no connection');
  ok(refusals.length === 0 && new Set(at).size === MANY && open3.every((v) => v === null), `${MANY} connections standing to ONE door: none refused, ${new Set(at).size} different numbers, a program may listen at any (three tried); said, not judged: ${at.filter((p) => p % 2).length} of them odd, from ${Math.min(...at)} to ${Math.max(...at)}`, { refusals, open3 });
  const ended = all.slice(0, 60).filter((c) => !c.refused), gone = new Set(ended.map((c) => c.localPort)), kept = new Set(at.filter((p) => !gone.has(p)));
  for (const c of ended) c.end();
  await Promise.all(ended.map(closed));
  const more = await dials(60), again = more.filter((c) => !c.refused).map((c) => c.localPort);
  ok(again.length === 60 && new Set(again).size === 60 && !again.some((p) => kept.has(p) || (LINUX && gone.has(p))), 'sixty ended by this side and sixty more dialled at once: none refused, none given a number that stands or one in its last minute', { refused: more.filter((c) => c.refused).map((c) => c.refused), met: again.filter((p) => kept.has(p) || gone.has(p)) });
  for (const c of [...all, ...more]) if (!c.refused) c.resetAndDestroy();
}

console.log('② every road passes the one place');
{
  /** one road: a server that holds its answer, the road's connection, its number as the server sees it → does a listener open there? */
  const roads = {
    'net.connect({ host, port })': async () => { const s = await connected(net.connect({ host: '127.0.0.1', port: EP })); return { at: s.localPort, end: () => s.destroy() }; },
    'new net.Socket().connect(port, host)': async () => { const s = new net.Socket(); s.connect(EP, '127.0.0.1'); await connected(s); return { at: s.localPort, end: () => s.destroy() }; },
    'tls.connect': async () => { let got; const seen = new Promise((r) => { got = r; }), srv = net.createServer((s) => { s.on('error', () => { }); s.on('data', () => { }); got(s.remotePort); }), p = await listenOn(srv); const c = tls.connect({ host: '127.0.0.1', port: p }); c.on('error', () => { }); const at = await seen; return { at, end: async () => { c.destroy(); await new Promise((r) => srv.close(r)); } }; },   // a far end that never answers the handshake: the connection stands
    ...(LINUX ? { 'another address of the loopback (127.0.0.2)': async () => { const srv = net.createServer((s) => { s.on('error', () => { }); s.on('data', () => { }); }); await new Promise((resolve, reject) => { srv.once('error', reject); srv.listen({ port: 0, host: '127.0.0.2' }, resolve); }); const s = await connected(net.connect({ host: '127.0.0.2', port: srv.address().port })); return { at: s.localPort, end: async () => { s.destroy(); await new Promise((r) => srv.close(r)); } }; } } : {}),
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
  if (LINUX) {   // the loopback under another address is dialled from 127.0.0.1 too: kept in sight as a name is
    const out = {};
    for (const host of ['0.0.0.0', '::ffff:127.0.0.1']) {
      const c = await connected(net.connect(EP, host)).catch((e) => ({ none: e.code || String(e) })); if (c.none) { out[host] = c; continue; }
      const at = c.localPort; c.on('error', () => { }); const held = await opens(at), n = LS.giveBack(at); await closed(c); out[host] = { held, n, after: await opens(at) };
    }
    const zero = out['0.0.0.0'], mapped = out['::ffff:127.0.0.1'];   // `held` of the mapped form is said, not judged: whether an IPv6 socket's number refuses an IPv4 listener is the kernel's own, and a machine without IPv6 has no such road
    ok(zero.held === 'EADDRINUSE' && zero.n === 1 && zero.after === null && (!!mapped.none || (mapped.n === 1 && mapped.after === null)), 'a dial to 0.0.0.0 and one to the mapped form of 127.0.0.1 are kept in sight too, and given back', out);
  }
  const K = LS.kindOf;
  ok(K({ host: '127.0.0.1', port: 1 }) === 'share' && K({ host: '127.0.1.1' }) === 'share' && K({ host: 'localhost' }) === 'name' && K({}) === 'name' && K({ host: '0.0.0.0' }) === 'name' && K({ host: '::ffff:127.0.0.1' }) === 'name' && K({ host: '::ffff:7f00:1' }) === 'name' && K({ host: '::ffff:192.0.2.7' }) === null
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
  const standin = (port, tag, { refusedAlways = false } = {}) => {
    const f = path.join(ROOT, 'rclone-' + tag), log = f + '.starts';
    fs.writeFileSync(f, `#!${process.execPath}
const http = require('http'), fs = require('fs'), P = ${port};
fs.appendFileSync(${JSON.stringify(log)}, 'start\\n');
const s = http.createServer((q, r) => { const u = new URL(q.url, 'http://x');
  if (u.pathname === '/auth') { r.writeHead(302, { location: 'http://127.0.0.1:' + P + '/consent?state=s' }); return r.end(); }
  r.end('ok'); if (u.searchParams.get('code')) { console.log('--->\\n{"access_token":"stand-in"}\\n<---'); } });
s.on('error', (e) => { console.error('Fatal error: failed to start auth webserver: listen tcp 127.0.0.1:' + P + ': bind: ' + (e.code === 'EADDRINUSE' ? 'address already in use' : e.code)); process.exit(1); });
${refusedAlways ? "s.emit('error', { code: 'EADDRINUSE' }); //" : ''}s.listen({ port: P, host: '127.0.0.1', exclusive: true }, () => console.error('NOTICE: go to the following link: http://127.0.0.1:' + P + '/auth?state=standin'));
`); fs.chmodSync(f, 0o755);
    return { bin: f, starts: () => { try { return fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).length; } catch { return 0; } } };
  };
  /** the stand-in was refused its port at least once in this press (its own words are in the sign-in's buffer) → `then` */
  const onceRefused = (mm, S, then, n = 1) => { const t = setInterval(() => { const st = mm._driveAuth; if (st && S.starts() >= n && /address already in use/.test(st.buf)) { clearInterval(t); then(mm); } }, 5); t.unref(); };
  /** one press at the real door, the program's port at `port` → what the person gets */
  const press = async (Cls, port, tag, { waitMs = 500, urlWaitMs = 60000, during = null, afterStarts = 1, inWait = null, refusedAlways = false, then = null } = {}) => {
    const keep = { p: Cls.AUTH_PORT, w: Cls.AUTH_PORT_WAIT_MS, u: Cls.AUTH_URL_WAIT_MS };
    Cls.AUTH_PORT = port; Cls.AUTH_PORT_WAIT_MS = waitMs; Cls.AUTH_URL_WAIT_MS = urlWaitMs;
    const dataDir = path.join(ROOT, 'data-' + tag); fs.mkdirSync(dataDir, { recursive: true });
    const mm = new Cls({ dataDir }), S = standin(port, tag, { refusedAlways });
    let begun = 0; mm.rcloneBin = () => { begun++; return S.bin; }; mm._killOrphanAuthorize = async () => [];   // asked once a start, at the start itself
    // each wait of the door for the number in this press, and how it ended (the door asks this very module); `inWait` acts once the first one stands
    const realOpenFor = LS.openFor, waits = [];
    LS.openFor = (...a) => { const p = realOpenFor(...a), w = {}; waits.push(w); p.then((v) => Object.assign(w, { open: v.open, stopped: !!v.stopped }), () => { }); if (inWait) { const act = inWait; inWait = null; act(mm); } return p; };
    let r = null, err = null, back = null;
    try {
      const p = mm.startDriveAuth({ backend: 'drive' }); if (during) onceRefused(mm, S, during, afterStarts);
      try { r = await p; } catch (e) { err = e; }
      if (r && r.url) back = await mm.forwardDriveCallback(`http://127.0.0.1:${port}/?state=s&code=c`).catch((e) => ({ error: e.message }));
      if (then) await then(waits);
      const st = mm._driveAuth, child = st && st.child;
      mm.cancelDriveAuth();
      if (child && child.exitCode === null && child.signalCode === null) await new Promise((res) => { const t = setTimeout(res, 4000); child.once('close', () => { clearTimeout(t); res(); }); });
      return { url: r && r.url, error: r && r.error, code: err && err.code, words: err && String(err.message), params: err && err.params, token: back && back.token, starts: S.starts(), begun, waits, left: !!st && !(r && r.url) };
    } finally { LS.openFor = realOpenFor; Cls.AUTH_PORT = keep.p; Cls.AUTH_PORT_WAIT_MS = keep.w; Cls.AUTH_URL_WAIT_MS = keep.u; }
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

  // THE BOUND: a number open to every look and refused to the program each time (it can be taken again between the two) — three starts again, then its own words
  const holds = await connected(net.connect(EP, '127.0.0.1'));   // open to a listener, and given to nobody else while it stands
  const never = await press(MountManager, holds.localPort, 'never', { refusedAlways: true, afterStarts: 1 + MountManager.AUTH_AGAIN_MAX, during: () => { MountManager.AUTH_URL_WAIT_MS = 0; } });
  ok(!never.url && !never.code && never.starts === 4 && /did not produce an auth URL: [\s\S]*address already in use/.test(String(never.error)), 'refused its port each time, with nobody there at any look: started again three times and no more, then the program\'s own words', said(never));
  holds.destroy();
  // NO TABLE (macOS has none): the look says only that the number is in use, and so does the sentence
  const mute = net.createServer(), MUTE = await listenOn(mute), blind = await LS.openFor(MUTE, { waitMs: 0, tables: async () => null }); await new Promise((r) => mute.close(r));
  const guess = MountManager.authPortRefusal(blind.who, MUTE);
  ok(blind.open === false && blind.who === null && guess.code === 'sign_in_port_taken' && gateOf(/that number is in use there/.test(guess.message)), 'a system with no table of connections: the refusal says the number is in use, never by whom', { blind, code: guess.code });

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
    x.say('alive'); for (let i = 0; !/echo alive/.test(x.heard()) && i < 1000; i++) await nap(10);
    ok(!stays.url && stays.code === 'sign_in_port_connection' && stays.params.peer === `127.0.0.1:${EP}` && stays.params.port === x.port && stays.starts === 1 && !stays.left && gateOf(/connection of another process there \(to 127\.0\.0\.1:\d+\)/.test(stays.words)) && gateOf(/echo alive/.test(x.heard())),
      'ANOTHER program\'s connection on the number: said as what it is, with its far end — never «another sign-in»; nothing of the sign-in is left and that connection is not touched', said(stays));
    const off = await press(MountManager, x.port, 'cancelled', { waitMs: 60000, inWait: (mm) => mm.cancelDriveAuth() });
    ok(!off.url && !off.code && /cancelled or started again/.test(String(off.error)) && off.waits.length === 1 && off.waits[0].stopped === true && off.begun === 1 && !off.left, 'a Cancel while the press waits for the number: the wait is stopped, never sat out, that press is answered, and nothing is started after it', said(off));
    const y = await other('dial'); let second = null, two = null;
    const first = await press(MountManager, y.port, 'pressed-twice', { waitMs: 60000,
      inWait: (mm) => { second = mm.startDriveAuth({ backend: 'drive' }).then((r) => ({ url: r.url, error: r.error }), (e) => ({ code: e.code })); },
      then: async (waits) => { for (let i = 0; waits.length < 2 && i < 3000; i++) await nap(10); y.say('reset'); two = await second; } });   // the first is answered while that connection stands; it ends once the second waits too
    ok(!first.url && !first.code && /cancelled or started again/.test(String(first.error)) && first.waits.length === 2 && first.waits[0].stopped === true && first.waits[1].open === true && !!two && !!two.url && first.begun === 3, 'a second press while the first waits: the first is answered at once and starts nothing more, the second goes on to its address', { first: said(first), two });
    await y.end();
    const goes = await press(MountManager, x.port, 'other-goes', { waitMs: 60000, inWait: () => x.say('reset') });
    ok(!!goes.url && goes.starts === 2 && !!goes.token, '…and when it ends while the press waits, the sign-in goes on by itself', said(goes));
    await x.end();

    const e = await other('dial'); e.say('end');
    for (let i = 0; i < 1000; i++) { if (LS.holdersOf(fs.readFileSync('/proc/net/tcp', 'utf8'), e.port).ended) break; await nap(10); }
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

console.log('⑥ the attach program of a conversation on a dialled-in machine: its two connections to the hub');
{
  // the real program as the hub's chat wrapper starts it (`--config <file> --offset n`), towards two stand-ins: the hub's door that hands
  // the link's word, and the door of the dialled-in device, which says nothing — so the connection stands, as it does for a whole conversation
  const attach = async (script, tag) => {
    const seen = {}; let stood; const standing = new Promise((r) => { stood = r; }), far = [];
    const door = net.createServer((s) => { far.push(s); s.on('error', () => { }); s.on('data', () => { }); opens(s.remotePort).then((v) => { seen.bridge = v; stood(); }); });
    const hub = http.createServer((q, r) => { opens(q.socket.remotePort).then((v) => { seen.ask = v; seen.path = q.url; r.end(JSON.stringify({ token: 'stand-in' })); }); });
    const cfg = path.join(ROOT, `attach-${tag}.json`);
    fs.writeFileSync(cfg, JSON.stringify({ sid: 'stand-in', tcp: { port: await listenOn(door) }, hub: { port: await listenOn(hub) } }));
    const child = spawn(process.execPath, [script, '--config', cfg, '--offset', '0'], { env: { PATH: process.env.PATH, VIBESPACE_SESSION_TOKEN: 'stand-in' }, stdio: ['pipe', 'ignore', 'pipe'] });
    let said = ''; child.stderr.on('data', (d) => { said += d; });
    const gone = new Promise((r) => child.once('close', r));
    await Promise.race([standing, gone]);
    child.kill('SIGKILL'); await gone;
    for (const s of far) s.destroy();
    hub.closeAllConnections(); await Promise.all([door, hub].map((s) => new Promise((r) => s.close(r))));
    return { ...seen, ...(said ? { said: said.slice(0, 300) } : {}) };
  };
  const AT = 'src/agentd/attach-cli.js', real = await attach(path.join(REPO, AT), 'real');
  ok(real.path === '/api/agent/vault/link-token' && real.ask === null && real.bridge === null, 'the real program: a listener opens at the number of its ask and at the number of the connection that stands as long as the conversation', real);
  const bare = await attach(M.write(AT, anchored(fs.readFileSync(path.join(REPO, AT), 'utf8'), "require('../loopback-share.js').install();", '', 'attach-unwrapped'), 'attach-unwrapped'), 'bare');
  if (LINUX) ok(bare.ask === 'EADDRINUSE' && bare.bridge === 'EADDRINUSE', 'CONTROL: the same program without its line keeps both numbers from a listener', bare);
}

LS.uninstall();
await new Promise((r) => { echo.close(r); setTimeout(r, 500); });
for (const c of copiesCensus(M.files, M.dir, REPO, { minCopies: 1 })) ok(verdictOf(c.pass), c.name, c.detail);
report();
