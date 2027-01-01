#!/usr/bin/env node
// Path mounts (2.358.0): /svc/<name>/ reverse proxy — REAL http round trips
// against a live target: prefix strip, X-Forwarded-Prefix, Location rewrite,
// honest 404/502, no-trailing-slash canonical redirect, ws upgrade splice.
import { anchored, freePort } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import http from 'node:http';
import crypto from 'node:crypto';
import net from 'node:net';
import { EventEmitter } from 'node:events';
import path from 'node:path';
import { createRequire } from 'node:module';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);

let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e ? ' — ' + e : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ── fake target service ──
const target = http.createServer((req, res) => {
  if (req.url === '/redir') { res.writeHead(302, { location: '/login' }); return res.end(); }
  res.writeHead(200, { 'content-type': 'application/json' });
  res.end(JSON.stringify({ path: req.url, prefix: req.headers['x-forwarded-prefix'] || null, host: req.headers.host }));
});
target.on('upgrade', (req, socket) => {
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n');
  socket.write('ECHO:' + req.url);
});
await new Promise((r) => target.listen(0, '127.0.0.1', r));
const tPort = target.address().port;

// ── the module under test, against a stub forwards registry ──
// authed is flipped by the tests: /svc is EXEMPT from the global cookie
// middleware, so THESE per-mount checks are the only gate for private mounts
let authed = true;
const registry = { app: { pathMount: 'app', localPort: tPort }, dead: { pathMount: 'dead', localPort: null }, pub: { pathMount: 'pub', localPort: tPort, pathPublic: true } };
const pm = require(REPO + '/src/server/path-mounts.js').create({
  getPortForwards: () => ({ pathMountTarget: (name) => (registry[name] ? { localPort: registry[name].localPort, rec: registry[name] } : null) }),
  requestAuthed: () => authed,
});
const express = require(path.join(REPO, 'node_modules/express'));
const app = express();
app.use('/svc', pm.handler);
const srv = http.createServer(app);
srv.on('upgrade', (req, socket, head) => { if ((req.url || '').startsWith('/svc/')) pm.handleUpgrade(req, socket, head); else socket.destroy(); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const port = srv.address().port;
const get = (p, opts = {}) => fetch(`http://127.0.0.1:${port}${p}`, { redirect: 'manual', ...opts });

// prefix strip + forwarded headers
let r = await get('/svc/app/api/x?q=1');
let j = await r.json();
ok(r.status === 200 && j.path === '/api/x?q=1', 'prefix stripped, query preserved', JSON.stringify(j));
ok(j.prefix === '/svc/app', 'X-Forwarded-Prefix carries the mount');
ok(verdictOf(String(j.host).startsWith('127.0.0.1:')), 'Host rewritten to the local target');
// root form
j = await (await get('/svc/app/')).json();
ok(j.path === '/', 'mount root maps to target root');
// canonical redirect without trailing slash
r = await get('/svc/app');
ok(r.status === 302 && r.headers.get('location') === '/svc/app/', 'no-slash form redirects to the canonical /svc/app/');
// Location rewrite (the classic login bounce)
r = await get('/svc/app/redir');
ok(r.status === 302 && r.headers.get('location') === '/svc/app/login', 'absolute-path redirect rewritten under the mount', r.headers.get('location'));
// honest failures
r = await get('/svc/nope/');
ok(r.status === 404, 'unknown mount = 404');
r = await get('/svc/dead/');
ok(r.status === 502 && verdictOf(/not active/.test((await r.json()).error || '')), 'mounted-but-down forward = honest 502');
// per-mount auth (2.359.0): the /svc prefix is middleware-exempt, so these
// checks ARE the security boundary — pin both sides
authed = false;
r = await get('/svc/app/');
ok(r.status === 401, 'PRIVATE mount without a login = 401 (the only gate — /svc is middleware-exempt)');
r = await get('/svc/pub/');
ok(r.status === 200 && (await r.json()).path === '/', 'PUBLIC mount serves WITHOUT a login');
const wsDenied = await new Promise((resolve) => {
  const sock = net.connect(port, '127.0.0.1', () => sock.write(`GET /svc/app/ws HTTP/1.1\r\nhost: x\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n`));
  let buf = ''; sock.on('data', (d) => { buf += d; }); sock.on('close', () => resolve(buf)); sock.on('error', () => resolve(buf));
  setTimeout(() => { sock.destroy(); }, 2000);
});
ok(verdictOf(/401/.test(wsDenied)), 'PRIVATE mount ws upgrade without a login = 401', wsDenied.slice(0, 40));
authed = true;
// 主开发 r15957's class: THE ONE WHO ASKED LEFT, AND THE SERVICE THAT DID — each scene on a door of its own, its red the same scene on a copy.
//   stream  a page leaves its event stream (every reload does): the service's own connection ends too, also behind a REAL forward's listener,
//           which takes a plain end for half a conversation; RED: nobody hears the page's line; RED: a plain end, and the forward not told of it
//   early   a page leaves in the middle of an upload the service has answered already; queued: two requests at once on one connection, the
//           second waiting its turn; RED: heard at the reply, which was finished, or (Node 22) never told
//   cut     the service ends in the middle of its answer: the page is cut too; RED: it waits for the rest
//   whole   a request handed over whole by one who leaves at once still arrives whole; RED: ended at once
//   away    …and one with NO body, behind a forward that still waits for its machine (a reset ends the forward's socket before anything was read
//           of it); RED: reset at once
//   upload  a whole upload whose answer has begun: an orderly end (its last bytes may still be on their way), of which a forward is told by word, and
//           a close later; RED: reset at once; RED: neither of the two; RED: the forward not told (behind an end nothing more is heard)
//   rests   (主开发 r16338, r16378) a whole upload to a service of THIS machine that takes nothing till long past the wait, 1 MB from its start and 40 MB from
//           its last piece on: the hub's side stays, and every byte arrives; RED: a reset by the clock drops what stood on the hub's side. One that writes a
//           line to the page while it still reads; RED: a plain close by the clock, the machine answers that line with a reset. One that answered whole
//           before it read the rest, and ends by a reset: the hub's side stays all the same, and nothing throws; RED: the pool closes it with the answer
//   tail    (主开发 r16378) every byte has come to the hub, the last of them in the request's own memory, the service's connection being full, as the page leaves:
//           they are handed on, also where the page's line breaks; RED: a request not read to its end is taken for a cut one, and what stood in the machine's
//           buffers goes with it. Beside it 40 MB to a service at rest from the start, the page's own end right behind its last byte: whether that last
//           piece meets a full connection is chance there, and its line says it (`kept`)
//   waits   …one whose last piece stands in the hub's own memory at the clock: it goes out, however late; RED: closed whatever waits. Given up when nothing
//           goes out within the bound, and so is one the service took whole and never ends: one journal line each; RED: no bound
//   soon    a request with no body and no answer yet, behind a forward: told as the end is sent; RED: at the clock alone
//   lan     a forward to an address of the person's own network: what its own connection there has not let out is waited for; RED: that one says nothing waits
//   stays   a page that is STILL THERE and reads nothing for many looks: no word is said of it, all 40 MB arrive; RED: the word said by hand
//   again   the port of a closed caller given to the next one while the first's bytes still wait: the second stands
//   late    …and one answered whole after its page left, behind a forward: the service's connection ends with the hub's own; RED: not told. The same where
//           the forward was told at the leaving and looks once a minute; RED: the second word not heard
//   handed  a whole upload that still waits for the link to its machine when its page's connection closes: it arrives whole; RED: that connection
//           closed at the word; one of which nothing moves any more is closed when its bound is over; RED: no look; one that moves in steps, with looks
//           between that see nothing, arrives whole; RED: given up at such a look. The word names the listener, and is over once said of a closed one
//   paced   …the same over a link that PAUSES its writer (src/slow-reader.js): the listener reads no faster than the link takes, so the end of the
//           upload stands in the hub's own connection when its page leaves, for longer than the wait: it arrives whole; RED: that connection
//           reset by the clock, the end is lost. (What has reached the listener's side the machine hands on behind a reset too: an upload that fits
//           there loses nothing, so this one is larger than any.) One whose link stands still for good is closed when its bound is over; RED: no look
//   pours   a service that takes an upload only behind its own answer, the page gone: the answer is read away, the upload arrives whole, and the hub's own
//           connection ends with the forward's; RED: the answer left unread
//   rest    a service that answers in the middle of an upload and is gone: the rest is read away, and the page's next request on that connection
//           is answered; RED: left unread, it never is
//   sock    a WebSocket whose page is gone, or has said its end and no more, or whose line broke, behind a forward: its last words arrive, then it
//           ends; RED: the release's lines
//   console another protocol's caller that ends its writing side and reads on is served to its end, asked by its own method; RED: taken for a WebSocket's
//   polite  a service that says a last word and its own end to a WebSocket's: the hub's connection to it closes then; RED: it stands till the close
//   view    the hub's own Web view of a forward's port (/proxy/http://127.0.0.1:<port>/): its page gone from an event stream or a WebSocket, or its connection
//           closed idle: the service on the other machine is told; RED: the view tells nobody. A page that is gone in the very turn its request is made: the
//           forward's listener keeps nothing, a WebSocket's too; RED: the connection dropped before it stood. An upload's is closed at a look, for its last
//           piece; RED: at once.
//           Whose close is said, off stand-in connections
//   never   its site's connection never comes to stand: it ends a second behind the page; RED: it is waited for without end
//   unmet   a close said before the listener has met the connection, as of one of several made in one turn: kept for that moment; RED: lost, and it is held.
//           An upload's closes it at a look; RED: at once; never. An older caller of the same port, still there with words nobody took, is not taken for it; RED: it is.
//           One the listener has met before its own side hears that it stands is not kept, or it would wait for the next caller at that port; RED: it is
//           One said of a connection met and over touches nobody, nor one whose connection never comes once a look is over: the next caller at that port
//           stands; RED: kept for whoever comes; never let go. One its caller reset before it was met is dropped
//           NOT COVERED by any of these: a forward opened as https in the Web view (its connection stands before its handshake is over)
//   press   behind the hub's compressor: an event stream's piece comes at once, and what came of an answer that ended or broke is shown; RED: each line taken out
//   json    a JSON body through the hub's body rule (server.js OWN_BODY_RE) reaches the service, a DELETE's too; RED: the rule without /svc/; its length dropped
{
  const PM = 'src/server/path-mounts.js', text = fs.readFileSync(path.join(REPO, 'src/server/path-mounts.js'), 'utf8'), WAIT = 5000, LOOK = 300, LONG = 1000;   // LOOK: how long a red is looked at; LONG: one whose green twin closes by its looks, 300 ms late
  const MUT = mutantCopies('path-mounts-left', REPO), copy = (from, to, tag, ...more) => MUT.load(PM, more.reduce((t, [a, b]) => anchored(t, a, b, tag), anchored(text, from, to, tag)), tag);
  const HEARD = "req.socket.prependOnceListener('close', left); up.once('close', () => req.socket.removeListener('close', left));";
  const CUT = "ur.on('close', () => { if (!ur.complete) endBroken(res); });";
  const TELL = ["sock.once('close', () => { if (port) getPortForwards()?.callerClosed?.(id, to, port); });", ''], WS_END = "if (/\\bwebsocket\\b/i.test(String(req.headers.upgrade || ''))) socket.once('end', left);";
  const TAKES = "const takes = (sock, t) => !!(sock && sock.localPort) && getPortForwards()?.callerClosed?.(t.rec?.id, t.localPort, sock.localPort, { stands: true }) === true;", LATER = "if (!takes(up.socket, t)) { if (!body) later(closes, leftMs, up); else if (up.socket) stays(up.socket); else up.once('socket', stays); }", BY_HAND = 'if (req.complete && !up.writableEnded) { req.unpipe(up); for (let b; (b = req.read()) !== null;) up.write(b); up.end(); }', AWAY = 'if (came) { came.unpipe(res); came.resume(); }';
  const mods = {
    now: require(path.join(REPO, PM)),
    untold: copy(HEARD, '', 'untold'), plain: copy('const cut = () => { if (up.socket) up.socket.resetAndDestroy(); else up.destroy(); };', 'const cut = () => up.destroy();', 'plain', TELL), unsaid: copy(...TELL, 'unsaid', [TAKES, 'const takes = () => false;']), byClock: copy(LATER, 'later(cut, leftMs, up);', 'by-the-clock'), unheard: copy(AWAY, '', 'answer-unread'),
    byReply: copy(HEARD, "res.once('close', () => { if (!res.writableFinished) left(); });", 'by-reply'),
    uncut: copy(CUT, '', 'uncut'), lost: copy(CUT, "ur.on('close', () => { if (!ur.complete) res.destroy(); });", 'cut-unflushed'),
    atOnce: copy('if (!whole || (came && !body)) return cut();', 'return cut();', 'at-once'),
    bodiless: copy('(came && !body)', '!body', 'reset-unread'), drops: copy('(came && !body)', 'came', 'reset-upload'), noLater: copy(LATER, '', 'no-later'), toldLate: copy(LATER, 'later(closes, leftMs, up);', 'told-late'), hasty: copy(LATER, 'if (!takes(up.socket, t)) later(closes, leftMs, up);', 'closed-by-the-clock'), forGood: copy('const givesUp = () => {', 'const givesUp = () => { return;', 'waits-for-good'), pooled: copy("s.emit('agentRemove');", '', 'left-in-the-pool'), byEnd: copy(BY_HAND, '', 'not-read-to-its-end'),
    sockWas: copy(WS_END, '', 'socket-was', ["socket.on('close', left);", "socket.on('close', () => { try { up.destroy(); } catch { } });"], TELL), anyEnd: copy(WS_END, "socket.once('end', left);", 'any-end', ['`${req.method} ${p.rest} HTTP/1.1`', '`GET ${p.rest} HTTP/1.1`']), unread: copy("socket.once('close', () => setImmediate(() => up.resume()));", '', 'socket-unread'),
    noLength: copy("headers['x-forwarded-prefix'] = `/svc/${p.name}`;", "delete headers['content-length']; headers['x-forwarded-prefix'] = `/svc/${p.name}`;", 'no-length'), breaks: copy('{ came.unpipe(res); endBroken(res); } };', 'res.destroy(); };', 'breaks'), kept: copy('up.on(\'close\', () => { req.unpipe(up); req.resume(); });', '', 'kept'),
    pressed: copy("h['cache-control'] = [h['cache-control'], 'no-transform'].filter(Boolean).join(', ');", ';', 'pressed'),
  };
  const turns = (n, fn) => setImmediate(() => (n > 1 ? turns(n - 1, fn) : fn()));   // this process holds both ends: by then the hub has read what was written
  const until = async (fn, ms = WAIT) => { const end = Date.now() + ms; for (;;) { if (fn()) return true; if (Date.now() > end) return false; await sleep(5); } };
  // more than ONE connection of the machine holds for a side that does not read (4 MB and 32 MB on a new Linux). A way of several may hold all of it unread: no
  // scene leans on that. Numbered words, so a piece lost, doubled or out of its place is seen (none of them holds the end of a head: every fourth byte is a 0 or a 1)
  const words = new Uint32Array(10000000); for (let i = 0; i < words.length; i++) words[i] = 10000000 + i;
  const MUCH = Buffer.from(words.buffer);
  // the service: the requests whose connection stands (by their key), the bodies it took whole, the answers it holds back
  const held = new Set(), took = new Map(), sums = new Map(), holds = new Map(), how = new Map(), ends = [];   // how = the way its line ended («end», or an error's code)
  const listening = (srv) => new Promise((r) => { ends.push(srv); srv.listen(0, '127.0.0.1', () => r(srv.address().port)); });
  const stands = (req, sock) => { const u = new URL(req.url, 'http://service'), k = u.searchParams.get('k'), says = (w) => { if (!how.has(k)) how.set(k, w); }; held.add(k); sock.once('close', () => held.delete(k)); sock.once('end', () => says('end')); sock.on('error', (e) => says(e.code)); return { u, k }; };
  const sumOf = (b) => crypto.createHash('sha256').update(b).digest('hex'), MUCH_SUM = sumOf(MUCH);
  const takesAll = (req, k, then) => { let n = 0; const sum = crypto.createHash('sha256'); req.on('data', (b) => { n += b.length; sum.update(b); }); req.on('end', () => { sums.set(k, sum.digest('hex')); took.set(k, n); then?.(); }); };
  const cameWhole = (k, n) => took.get(k) === n && sums.get(k) === (n === MUCH.length ? MUCH_SUM : sumOf(MUCH.subarray(0, n)));   // each byte in its place, not their count alone
  const service = () => { const srv = http.createServer((req, res) => {
    const { u, k } = stands(req, req.socket);
    if (u.pathname === '/events') { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('data: one\n\n'); return; }   // never ended by the service
    if (u.pathname === '/early') { res.writeHead(413, { 'content-length': 2 }); res.end('no'); return; }   // answered whole, its upload still coming
    if (u.pathname === '/cut') { res.writeHead(200, { 'content-type': 'text/plain', 'content-length': 4000 }); res.write('0123456789', () => req.socket.end()); return; }
    if (u.pathname === '/torn') { res.writeHead(200, { 'content-type': 'text/plain', 'content-length': 4000 }); res.write('0123456789', () => turns(5, () => req.socket.resetAndDestroy())); return; }
    if (u.pathname === '/quits') { res.writeHead(200, { 'content-length': 2 }); res.end('no', () => turns(5, () => req.socket.resetAndDestroy())); return; }   // answered whole in the middle of an upload, and gone
    if (u.pathname === '/pours') { res.writeHead(200, { 'content-type': 'text/plain' }); res.write('pours'); holds.set(k, { pours: () => { res.write(MUCH); const t = setInterval(() => (req.socket.destroyed ? clearInterval(t) : res.write('.')), 20); }, takes: () => takesAll(req, k) }); return; }   // takes its upload behind its own answer, which it never ends: a word more each 20 ms
    if (u.pathname === '/hold') { holds.set(k, res); return; }
    if (u.pathname === '/much') { res.writeHead(200, { 'content-length': MUCH.length }); res.end(MUCH); return; }
    takesAll(req, k, () => res.end('taken'));
  }).on('upgrade', (req, sock) => { const { k } = stands(req, sock); let said = ''; sock.on('data', (b) => { said += b; took.set(k, said); }); sock.once('end', () => sock.end()); sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); }); srv.keepAliveTimeout = 0; return listening(srv); };   // 0: no connection of it ends by its own clock
  /** a service that is a bare socket (Node's own http server drops what its handler has not read yet at the caller's end): it takes the n bytes of request k, 512 KB
   *  each 10 ms, and nothing while its scene says so: from the very start its side of the machine holds what a new connection may, no more. `says` = what it writes to
   *  its caller as it goes on after a rest, before it reads on; `last` = the end of its answer (null: it never ends its own side), `breaks` = then a reset */
  const bare = (k, n, r) => listening(net.createServer({ pauseOnConnect: true, allowHalfOpen: r.last === null }, (s) => {
    let head = Buffer.alloc(0), got = -1, room = 0; const sum = crypto.createHash('sha256'), go = () => r.on(() => { if (r.says) { s.write(r.says); r.says = ''; } s.resume(); }); r.sock = s; held.add(k); s.on('error', () => { }); s.once('close', () => held.delete(k));
    s.on('data', (b) => {
      if (got < 0) { head = Buffer.concat([head, b]); const i = head.indexOf('\r\n\r\n'); if (i < 0) return; b = head.subarray(i + 4); got = 0; }
      got += b.length; room += b.length; sum.update(b); if (got === n) { sums.set(k, sum.digest('hex')); took.set(k, n); if (r.breaks) s.resetAndDestroy(); else if (r.last !== null) s.end(r.last ?? 'HTTP/1.1 200 OK\r\nContent-Length: 0\r\nConnection: close\r\n\r\n'); return; }
      if (room >= 524288 || r.stops) { room = 0; s.pause(); setTimeout(go, 10); }
    });
    go();
  }));
  const [sPort, alone] = await Promise.all([service(), service()]);
  // a forward to a service of another machine, the manager's own listener; the link to that machine stands in as a connection of its own
  const { PortForwardManager } = require(REPO + '/src/port-forward.js');
  const overLink = (p) => new Promise((done, no) => { const c = net.connect(p, '127.0.0.1'), h = { onData: null, onClose: null, write: (b) => c.write(b), goesOn: () => c.resume(), close: () => c.destroy(), last: () => c.destroySoon() }; c.on('data', (b) => { if (h.onData?.(b) === false && h.drained) c.pause(); }); c.on('close', () => h.onClose?.()); c.once('error', no); c.once('connect', () => done(h)); });
  /** a link with a queue of its own, as the agent's: what is written waits there. `moves` = one piece of it goes out each time it is looked at (`every`: each so many times) */
  const queueLink = (link) => async (p) => { const h = await overLink(p), out = h.write, q = []; link.took = 0; link.closed = false; h.write = (b) => { if (link.head === undefined && b.includes('\r\n\r\n')) link.head = link.took + b.indexOf('\r\n\r\n') + 4; q.push(b); link.took += b.length; return false; }; let asked = 0; h.untaken = () => { const n = q.reduce((a, b) => a + b.length, 0); if (link.moves && q.length && ++asked % (link.every || 1) === 0) out(q.shift()); return n; }; const shut = h.close; h.close = () => { link.closed = true; if (link.moves && !q.length) h.last(); else shut(); }; return h; };
  /** …and one that pauses its writer as the agent's does (`drained`, `onWritable`): 16 KB (or `room`) go out each 10 ms, its writer goes on once all is out, and what still waits falls with its close. `owes` = the service has not taken what is out */
  const pacedLink = (link) => async (p) => {
    const h = await overLink(p), out = h.write, q = [], waits = () => q.reduce((a, b) => a + b.length, 0), shut = h.close; let full = false; link.took = 0; link.closed = false;
    const t = setInterval(() => { if (link.stops) return; let room = link.room || 16384; while (q.length && room > 0) { const b = q.shift(); out(b.subarray(0, room)); if (b.length > room) q.unshift(b.subarray(room)); room -= b.length; } if (full && !q.length) { full = false; h.onWritable?.(); } }, 10);
    h.write = (b) => { if (link.head === undefined && b.includes('\r\n\r\n')) link.head = link.took + b.indexOf('\r\n\r\n') + 4; q.push(b); link.took += b.length; full = waits() >= (link.room || 1); return !full; };
    h.drained = () => h.goesOn(); h.untaken = () => waits() + (link.owes?.() ? 1 : 0); h.close = () => { clearInterval(t); link.closed = true; if (waits()) shut(); else h.last(); }; return h;
  };
  const fdir = path.join(MUT.dir, 'forwards'), gates = []; let slow = false;   // gates: the connections that wait for the machine «slow»
  const pf = new PortForwardManager({ dataDir: fdir, hosts: { deviceBounded: async (id) => { if (slow && id === 'slow') await new Promise((r) => gates.push(r)); return { tcpForward: (p) => overLink(p) }; } }, log: () => { }, leftMs: 60 });
  fs.mkdirSync(fdir, { recursive: true });
  const rec = { id: 'pf-left', hostId: 'another', remotePort: sPort }; pf._state.forwards.push(rec);
  const recSlow = { id: 'pf-slow', hostId: 'slow', remotePort: sPort }; pf._state.forwards.push(recSlow);
  const fPort = (await pf._start(rec)).localPort, slowPort = (await pf._start(recSlow)).localPort; slow = true;
  const PF = 'src/port-forward.js', pfText = fs.readFileSync(path.join(REPO, PF), 'utf8'), managers = [pf], heldPorts = new Map();
  /** a forward of one copy of the manager over a link that queues; `stillMs` = how long nothing of it may move */
  const heldBy = async (key, mod, how, linkOf = queueLink, { stillMs = 60000, leftMs = 60, of = {} } = {}) => {
    const link = { said: [], ...how }, dir = path.join(MUT.dir, 'forwards-' + key), id = 'pf-' + key; fs.mkdirSync(dir, { recursive: true });
    const m = new mod.PortForwardManager({ dataDir: dir, hosts: { deviceBounded: async () => ({ tcpForward: linkOf(link) }) }, log: (l) => link.said.push(l), leftMs, stillMs }), r = { id, hostId: 'another', remotePort: sPort, ...of };
    m._state.forwards.push(r); managers.push(m); link.id = id; link.pf = m; link.port = (await m._start(r)).localPort; heldPorts.set(link.port, link); return link;
  };
  /** the door of one copy on a server of its own: `gone` = how many of its pages' lines have closed */
  const door = async (key, to, { leftMs, stillMs, before = [] } = {}) => {
    const far = heldPorts.get(to), id = far ? far.id : to === fPort ? rec.id : to === slowPort ? recSlow.id : 'here';
    const at = { gone: 0, words: 0, said: [] };   // words: how often a forward was told of one that still stands; said: its journal lines
    const pmx = mods[key].create({ leftMs, stillMs, log: (l) => at.said.push(l), getPortForwards: () => ({ pathMountTarget: () => ({ localPort: to, rec: { id, pathMount: 'svc', localPort: to } }), callerClosed: (...a) => { if (a[3]?.stands) at.words++; return (far ? far.pf : pf).callerClosed(...a); } }), requestAuthed: () => true });
    const a = express(); for (const f of before) a.use(f); a.use('/svc', pmx.handler);
    const srv2 = http.createServer(a); srv2.on('upgrade', (req, s, head) => pmx.handleUpgrade(req, s, head)); srv2.on('connection', (c) => c.once('close', () => { at.gone++; }));
    at.port = await listening(srv2); return at;
  };
  const page = (at, words) => { const c = { got: '', closed: false, sock: net.connect(at.port, '127.0.0.1') }; c.sock.on('error', () => { }); c.sock.on('data', (d) => { c.got += d; }); c.sock.on('close', () => { c.closed = true; }); c.sock.write(words); return c; };
  const ask = (m, p, body = '', length = body.length) => `${m} /svc/svc${p} HTTP/1.1\r\nHost: t\r\n${m === 'POST' || body ? `Content-Length: ${length}\r\n` : ''}\r\n${body}`;
  const posts = (at, p, n) => { const c = page(at, ask('POST', p, '', n)); c.sock.write(MUCH.subarray(0, n)); return c; };   // the first n bytes of MUCH
  let seq = 0; const key = () => 'k' + (++seq), stay = (mod) => (mod === 'now' ? WAIT : LOOK);
  const dials = http.globalAgent.createConnection, dialed = []; http.globalAgent.createConnection = function (o, ...a) { const c = dials.call(this, o, ...a); dialed.push([Number(o.port), c]); return c; };
  const mine = (port) => dialed.filter(([to, c]) => to === port && !c.destroyed).map(([, c]) => c), ours = (port) => mine(port).length > 0;   // the mount's own connections to that listener, the pool's or not
  /** what is written to a socket stands in its own memory until the word → that word (a machine whose buffers are full, at any size) */
  const holdsBack = (sock) => { const w = sock._write, v = sock._writev, q = []; sock._write = (...a) => { q.push(() => w.apply(sock, a)); }; sock._writev = (...a) => { q.push(() => v.apply(sock, a)); }; return () => { sock._write = w; sock._writev = v; for (const f of q.splice(0)) f(); }; };
  const SCENES = {
    stream: async (mod, to = sPort) => { const k = key(), c = page(await door(mod, to), ask('GET', `/events?k=${k}`)); const got = await until(() => c.got.includes('data: one')), stood = held.has(k); c.sock.destroy(); return { got, stood, ended: await until(() => !held.has(k), stay(mod)) }; },
    early: async (mod) => { const k = key(), c = page(await door(mod, sPort), ask('POST', `/early?k=${k}`, 'ten bytes.', 1000)); const got = await until(() => c.got.includes('413') && c.got.endsWith('no')), stood = held.has(k); c.sock.destroy(); return { got, stood, ended: await until(() => !held.has(k), stay(mod)) }; },
    queued: async (mod) => { const k = key(), k2 = key(), c = page(await door(mod, sPort), ask('GET', `/events?k=${k}`) + ask('GET', `/events?k=${k2}`)); const got = await until(() => held.has(k) && held.has(k2)), stood = await until(() => c.got.includes('data: one')); c.sock.destroy(); return { got, stood, first: await until(() => !held.has(k)), ended: await until(() => !held.has(k2), stay(mod)) }; },
    cut: async (mod) => { const c = page(await door(mod, sPort), ask('GET', `/cut?k=${key()}`)); const got = await until(() => c.got.endsWith('0123456789')); const r = { got, ended: await until(() => c.closed, stay(mod)) }; c.sock.destroy(); return r; },
    // one connection to that service at a time, and it is taken: the upload stands whole at the door, not yet handed on, when its page leaves
    whole: async (mod) => {
      const k = key(), k2 = key(), k3 = key(), at = await door(mod, alone);
      const first = page(at, ask('GET', `/hold?k=${k}`)); await until(() => holds.has(k));
      const c = page(at, ask('POST', `/take?k=${k2}`, 'whole')); await until(() => c.sock.bytesWritten > 0 && c.sock.writableLength === 0); c.sock.end(); const left = await until(() => at.gone === 1);
      const last = page(at, ask('GET', `/take?k=${k3}`)); holds.get(k).end('x');
      const after = await until(() => last.got.includes('taken'));   // asked behind it, at a service that takes one connection at a time: the upload's own (in the copy), or the next one in its place (its own is out of the pool: the line below waits for the upload)
      if (mod === 'now') await until(() => took.has(k2)); const r = { left, after, took: took.get(k2) }; first.sock.destroy(); last.sock.destroy(); return r;
    },
    away: async (mod) => {
      const k = key(), at = await door(mod, slowPort), c = page(at, ask('DELETE', `/take?k=${k}`)), waits = await until(() => gates.length === 1);
      c.sock.destroy(); const left = await until(() => at.gone === 1); await sleep(20); gates.pop()?.();
      return { waits, left, came: await until(() => took.has(k), stay(mod)), ended: await until(() => !held.has(k), stay(mod)) };
    },
    upload: async (mod, to = sPort, leftMs = undefined) => { const k = key(), c = page(await door(mod, to, { leftMs }), ask('POST', `/events?k=${k}`, 'ten bytes.')); const got = await until(() => c.got.includes('data: one')); c.sock.destroy(); return { got, ended: await until(() => !held.has(k), stay(mod)), how: how.get(k) || null }; },
    handed: async (link, n = link.every ? 130000 : 400000) => {
      const k = key(), c = posts(await door('now', link.port, { leftMs: 50 }), `/take?k=${k}`, n), all = await until(() => link.took - link.head === n);
      c.sock.destroy(); const closed = await until(() => link.closed, link.stands ? LONG : WAIT); return { all, closed, came: await until(() => cameWhole(k, n), link.moves && !link.red ? WAIT : 50) };
    },
    paced: async (mod, link, ms = 4 * WAIT, n = 600000) => {   // the link stands still from the moment the hub has read all of it, and its page leaves (one with `room`: till long past the wait). behind = what the listener had not read by then
      let asked = null; const k = key(), at = await door(mod, link.port, { leftMs: 60, before: [(req, res, next) => { asked = req; req.once('end', () => { link.stops = true; }); next(); }] }), c = posts(at, `/take?k=${k}`, n);
      const all = await until(() => asked && asked.readableEnded, 4 * WAIT), behind = n - (link.took - link.head); c.sock.destroy();
      const closes = until(() => !ours(link.port), ms).then((own) => ({ own, short: n - (link.took - link.head) }));   // short = what the listener still had not read as the hub's own connection to it went
      if (link.room) { await until(() => at.gone === 1); await until(() => !ours(link.port), LOOK); link.stops = false; }
      const closed = await until(() => link.closed, ms), ended = closed && await until(() => !held.has(k)); return { all, behind, closed, ended, ...(await closes), came: cameWhole(k, n), went: link.took - link.head };
    },
    // its page reads no more behind the first word: what the hub writes to it stands in that connection's own memory, so the hub stops reading the answer, and the service
    // takes the upload only once the hub has READ all of it. (That the machine took the answer says nothing: with room for 32 MB at one connection it may hold all of it unread.
    // So the service goes on with a word at a time: one that does not read and has nothing left to write is told of no end, however long ago its connection was closed)
    pours: async (mod, link, ms = WAIT, n = 300000) => {
      let asked = null; const k = key(); link.owes = () => took.get(k) !== n; const c = posts(await door(mod, link.port, { leftMs: 60, before: [(req, res, next) => { asked = req; next(); }] }), `/pours?k=${k}`, n);
      const word = await until(() => c.got.includes('pours') && asked.readableEnded && holds.has(k)), up = mine(link.port)[0]; if (!word || !up) { c.sock.destroy(); return { got: false }; }
      const before = up.bytesRead, all = () => up.bytesRead - before > MUCH.length; holdsBack(asked.socket); holds.get(k).pours(); const got = await until(() => asked.socket.writableNeedDrain) && !all();
      c.sock.resetAndDestroy(); await until(() => all() || !held.has(k), 4 * WAIT); const read = all(); if (read) holds.get(k).takes();
      const ended = await until(() => !held.has(k), 4 * WAIT); return { got, read, came: cameWhole(k, n), ended, own: await until(() => !ours(link.port), ms) };
    },
    // on this machine: the service takes nothing more from the start, or from the moment the hub has read all of the upload (`all`), till long past the wait
    rests: async (mod, n, all, how = {}) => {
      let asked = null; const k = key(), waits = [], r = { ...how, stops: !all, on: (f) => (r.stops ? waits.push(f) : f()) }, to = await bare(k, n, r);
      const at = await door(mod, to, { leftMs: 60, before: [(req, res, next) => { asked = req; if (all) req.once('end', () => { r.stops = true; }); next(); }] }), c = posts(at, '/', n);
      const read = await until(() => asked && asked.readableEnded, 4 * WAIT); c.sock.destroy(); await until(() => at.gone === 1); if (how.answers) r.sock.write(how.answers);   // answered whole, and none of the rest is read yet
      const early = await until(() => !ours(to), mod === 'now' ? LOOK : WAIT); r.stops = false; for (const f of waits.splice(0)) f();   // early: the hub had closed its own before the service took the rest
      const came = await until(() => cameWhole(k, n) || !held.has(k), 4 * WAIT) && cameWhole(k, n); return { read, early, came, ended: await until(() => !held.has(k) && !ours(to)) };
    },
    // the page leaves as every byte has come to the hub and the service's connection is full, by hand: what comes last stands in the request's own memory
    tail: async (mod, breaks = false, first = 600000, full = 70000, n = first + full + 10000) => {
      let asked = null, sent = 0; const k = key(), waits = [], r = { stops: true, on: (f) => (r.stops ? waits.push(f) : f()) }, to = await bare(k, n, r), at = await door(mod, to, { leftMs: 60, before: [(req, res, next) => { asked = req; next(); }] });
      const c = page(at, ask('POST', '/', '', n)), send = (m) => c.sock.write(MUCH.subarray(sent, sent += m)); send(first);
      const out = await until(() => mine(to)[0]?.bytesWritten > first && mine(to)[0].writableLength === 0), up = mine(to)[0]; if (!out) { c.sock.destroy(); return { formed: false }; }
      const go = holdsBack(up); send(full); const stuck = await until(() => up.writableLength + asked.readableLength >= full && asked.isPaused());
      send(n - sent); const formed = stuck && await until(() => asked.complete) && !asked.readableEnded && asked.readableLength >= 10000;
      if (breaks) c.sock.resetAndDestroy(); else c.sock.destroy(); const left = await until(() => at.gone === 1); await sleep(4 * 60); if (!up.destroyed) go(); r.stops = false; for (const f of waits.splice(0)) f();
      const came = await until(() => cameWhole(k, n) || !held.has(k)) && cameWhole(k, n); return { formed, left, came, ended: await until(() => !held.has(k) && !ours(to)), said: at.said };
    },
    // …and as it comes about: the service rests from the start, the page ends right behind its last byte, and is heard only as the hub has read all of it. kept = its last piece stood in the
    // request's own memory then (this ear is put there before the mount's own, so it hears the close behind it; a request's end is said a turn after its last piece is read)
    ends: async (n) => {
      let kept = null; const k = key(), waits = [], r = { stops: true, on: (f) => (r.stops ? waits.push(f) : f()) }, to = await bare(k, n, r), at = await door('now', to, { leftMs: 60, before: [(req, res, next) => { req.socket.prependOnceListener('close', () => { kept = req.complete && !req.readableEnded; }); next(); }] }), c = page(at, ask('POST', '/', '', n)); c.sock.end(MUCH.subarray(0, n));
      const early = await until(() => at.gone === 1 || held.has(k) && !ours(to), LOOK); r.stops = false; for (const f of waits.splice(0)) f();
      const came = await until(() => cameWhole(k, n) || !held.has(k), 4 * WAIT) && cameWhole(k, n); return { early, came, kept, left: await until(() => at.gone === 1), ended: await until(() => !held.has(k) && !ours(to)) };
    },
    // a service that takes all of an upload and never ends its side: the hub gives its own up when its bound is over, and says it
    open: async (mod, n = 10000) => {
      let asked = null; const k = key(), r = { stops: false, last: null, on: (f) => f() }, to = await bare(k, n, r), at = await door(mod, to, { leftMs: 20, stillMs: 200, before: [(req, res, next) => { asked = req; next(); }] }), c = posts(at, '/', n);
      const took1 = await until(() => cameWhole(k, n) && asked.readableEnded); c.sock.destroy(); await until(() => at.gone === 1); const res = { took: took1, closed: await until(() => !ours(to), stay(mod)), said: at.said }; for (const s of mine(to)) s.destroy(); r.sock?.destroy(); return res;
    },
    // …and one whose bytes stand in the hub's own memory at the clock: none has gone out by then. `lets` = they go out behind it
    waits: async (mod, { lets = true, stillMs = 60000 } = {}, n = 10000) => {
      let asked = null, go = null; const k = key(), to = await service(), at = await door(mod, to, { leftMs: 60, stillMs, before: [(req, res, next) => { asked = req; next(); go = holdsBack(mine(to)[0]); }] }), c = posts(at, `/take?k=${k}`, n);
      const read = await until(() => asked && asked.readableEnded); c.sock.destroy(); await until(() => at.gone === 1); const early = await until(() => !ours(to), lets && mod !== 'now' ? WAIT : lets ? LOOK : stay(mod)); if (lets && !early) go();
      const r = { read, early, came: await until(() => cameWhole(k, n), lets && !early ? WAIT : 50), closed: await until(() => !ours(to), stay(mod)), said: at.said }; for (const s of mine(to)) s.destroy(); return r;
    },
    // an address of the person's own network, which this machine reaches itself: the forward's own connection to it stands in for one that is full
    lan: async (link, red = false, n = 10000) => {
      let asked = null, go = null; const k = key(), conn = net.connect; net.connect = (...a) => { if (a[0]?.host !== LAN) return conn.apply(net, a); const s = conn.call(net, { ...a[0], host: '127.0.0.1' }); go = holdsBack(s); return s; };
      const c = posts(await door('now', link.port, { leftMs: 60, before: [(req, res, next) => { asked = req; next(); }] }), `/take?k=${k}`, n), read = await until(() => go && asked && asked.readableEnded); net.connect = conn;
      c.sock.destroy(); const early = await until(() => !ours(link.port), red ? WAIT : LOOK); if (!early) go?.(); return { read, early, came: await until(() => cameWhole(k, n), early ? 50 : WAIT), closed: await until(() => !ours(link.port)) };
    },
    // a page that is still there and reads nothing for many looks. `says` = the word is said of it all the same, by hand
    stays: async (link, says = false) => {
      const at = await door('now', link.port, { leftMs: 20 }), sum = crypto.createHash('sha256'); let n = 0, res = null;
      const req = http.get({ host: '127.0.0.1', port: at.port, path: `/svc/svc/much?k=${key()}`, agent: false }, (x) => { res = x; x.on('error', () => { }); }); req.on('error', () => { }); await until(() => res);
      if (says) for (const s of mine(link.port)) link.pf.callerClosed(link.id, link.port, s.localPort, { stands: true });
      await sleep(400); const resting = res.socket.bytesRead < MUCH.length / 2, words = at.words; res.on('data', (b) => { n += b.length; sum.update(b); });
      await until(() => res.destroyed, 4 * WAIT); req.destroy(); return { resting, words, n, whole: n === MUCH.length && sum.digest('hex') === MUCH_SUM };
    },
    // a request with no body and no answer yet, its page gone: a forward is told as the end is sent, not at the clock (a minute here)
    soon: async (mod) => { const k = key(), c = page(await door(mod, fPort, { leftMs: 60000 }), ask('GET', `/hold?k=${k}`)), got = await until(() => holds.has(k)); c.sock.destroy(); return { got, ended: await until(() => !held.has(k), mod === 'now' ? WAIT : LONG) }; },
    // a port the machine really gives out again, while the forward still holds what its first owner handed on
    again: async (link) => {
      const to = (port) => new Promise((done, no) => { const c = net.connect({ port: link.port, host: '127.0.0.1', localPort: port }); c.once('error', no); c.once('connect', () => { c.on('error', () => { }); done(c); }); });
      // a port of its own for both: one that the machine picks for a connection may be shared with others, and nobody can ask for it by name
      const those = () => [...link.pf._live.get(link.id).sockets]; let first = null, port = 0; for (let i = 0; !first && i < 20; i++) { port = await freePort(); first = await to(port).catch(() => null); }
      first.end('its last words');
      await until(() => those()[0]?._readableState.ended && link.took > 0); const l1 = those()[0]; await new Promise((r) => { first.once('close', r); first.resetAndDestroy(); });   // behind an end it has read the listener hears no reset
      const word = link.pf.callerClosed(link.id, link.port, port);
      const second = await to(port); await until(() => those().length === 2); let over = false; second.on('close', () => { over = true; }); second.resume(); await sleep(10 * 20);
      const r = { word, same: second.localPort === port, first: !!l1 && !l1.destroyed, stands: !over }; second.end(); r.said = link.pf.callerClosed(link.id, link.port, port, { stands: true }); r.closed = await until(() => over); return r;
    },
    rest: async (mod) => {
      const k = key(), n = 600000, c = page(await door(mod, sPort), ask('POST', `/quits?k=${k}`, 'part', n)), got = await until(() => c.got.endsWith('no') && !held.has(k));
      c.sock.write('x'.repeat(n - 4) + ask('GET', `/take?k=${key()}`)); const next = await until(() => c.got.includes('taken'), stay(mod)); c.sock.destroy(); return { got, next };
    },
    late: async (mod, to = fPort, body = 'ten bytes.', ms = stay(mod)) => {
      const k = key(), at = await door(mod, to), c = page(at, ask(body ? 'POST' : 'GET', `/hold?k=${k}`, body)), got = await until(() => holds.has(k));
      c.sock.destroy(); const left = await until(() => at.gone === 1); await sleep(20); holds.get(k)?.end('x');
      return { got, left, ended: await until(() => !held.has(k), ms) };
    },
    sock: async (mod, to, leaves) => {
      const k = key(), c = page(await door(mod, to, { leftMs: 200 }), `GET /svc/svc/ws?k=${k} HTTP/1.1\r\nHost: t\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n`); const got = await until(() => c.got.includes('101 '));
      c.sock.write('its last words'); if (leaves === 'end') c.sock.end(); else if (leaves === 'breaks') { await until(() => took.get(k) === 'its last words'); c.sock.resetAndDestroy(); } else c.sock.destroySoon();
      const r = { got, words: await until(() => took.get(k) === 'its last words'), ended: await until(() => !held.has(k), stay(mod)) }; c.sock.destroy(); return r;
    },
    // its caller says its end; the rest comes three times as long after it as a WebSocket's connection would be kept
    console: async (mod) => {
      let asked = ''; const to = await listening(net.createServer({ allowHalfOpen: true }, (s) => { s.on('error', () => { }); s.once('data', (d) => { asked = String(d).split(' ')[0]; s.write('HTTP/1.1 101 UPGRADED\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n'); }); s.once('end', () => setTimeout(() => s.end('the rest'), 300)); }));
      const c = page(await door(mod, to, { leftMs: 100 }), 'POST /svc/svc/attach HTTP/1.1\r\nHost: t\r\nConnection: Upgrade\r\nUpgrade: tcp\r\n\r\n'), got = await until(() => c.got.includes('101 '));
      c.sock.end(); await until(() => c.closed); return { got, asked, rest: c.got.endsWith('the rest') };
    },
    // a service that answers the end with a last word and its own end: the hub's own connection to it is closed, not kept for the reset
    polite: async (mod, breaks = false) => {
      const to = await listening(net.createServer({ allowHalfOpen: true }, (s) => { s.on('error', () => { }); s.once('data', () => s.write('HTTP/1.1 101 Switching Protocols\r\n\r\n')); s.once('end', () => s.end('its last word')); })), at = await door(mod, to), conn = net.connect, mine = [];
      net.connect = (...a) => { const s = conn.apply(net, a); if (a[0] === to) mine.push(s); return s; };
      const c = page(at, 'GET /svc/svc/ws HTTP/1.1\r\nHost: t\r\nConnection: Upgrade\r\nUpgrade: websocket\r\n\r\n'), got = await until(() => c.got.includes('101 ')); net.connect = conn;
      // a line that broke closes the hub's socket at once, before that last word: it is left on the hub's own connection. A page that ends is a half-closed socket still, and the word goes through it
      if (breaks) c.sock.resetAndDestroy(); else c.sock.destroy(); const left = await until(() => at.gone === 1);
      return { got, left, one: mine.length, closed: await until(() => mine.every((s) => s.destroyed), stay(mod)) };
    },
    /** the page asks the hub's own Web view (`web` = its module, or a copy) for that port. `tells` = the view is handed the forward's ear; `kind` = what is asked. shut = the hub's own connection is over: only then is the service's looked at */
    view: async (web, kind, { to = fPort, tells = true, ms = WAIT } = {}) => {
      const k = key(), own = [], far = heldPorts.get(to), of = far ? far.pf : pf, l = of._live.get(far ? far.id : rec.id), r = { got: false, stood: false, met: false }; l.server.once('connection', () => { r.met = true; });
      const v = web.answered(require(path.join(REPO, 'node_modules/unblocker')), { prefix: '/proxy/' }, { boundMs: 60, reached: (s, body) => { own.push(s); if (tells) of.followCaller(s, body); } });
      const a = express(); a.use((req, res, next) => { v(req, res, next); if (kind === 'gone') req.socket.destroy(); });   // gone: its line closes in the turn the hub asks the service
      const srv3 = http.createServer(a), UP = 'Connection: Upgrade\r\nUpgrade: websocket\r\n'; srv3.on('upgrade', (req, s, head) => { v.onUpgrade(req, s, head); if (kind === 'wsgone') s.destroy(); });
      const c = page({ port: await listening(srv3) }, `${kind === 'hold' ? 'POST' : 'GET'} /proxy/http://127.0.0.1:${to}/${{ gone: 'events', wsgone: 'ws' }[kind] || kind}?k=${k} HTTP/1.1\r\nHost: t\r\n${{ ws: UP, wsgone: UP, hold: 'Content-Length: 5\r\n' }[kind] || ''}\r\n${kind === 'hold' ? 'whole' : ''}`);
      r.got = await until(() => ({ events: c.got.includes('data: one'), ws: c.got.includes('101 '), take: c.got.includes('taken'), hold: holds.has(k), gone: c.closed, wsgone: c.closed })[kind]); r.stood = held.has(k);
      if (kind === 'take') own[0].destroy(); else c.sock.destroy();   // (take: answered whole, its connection kept for the next request; the pool closes an idle one so)
      r.shut = await until(() => own.length === 1 && own[0].destroyed); r.ended = await until(() => (far ? r.met && !l.sockets.size : !held.has(k)), ms); c.sock.destroy(); return r;
    },
    // …and a site whose connection never comes to stand (its agent hands over one that is being made for good), the page gone in the turn it asks
    never: async (web, ms = WAIT) => {
      const own = [], httpAgent = Object.assign(new http.Agent(), { createConnection: () => Object.assign(new net.Socket(), { connecting: true }) }), v = web.answered(require(path.join(REPO, 'node_modules/unblocker')), { prefix: '/proxy/', httpAgent }, { boundMs: 60, reached: (s) => { own.push(s); } });
      const a = express(); a.use((req, res, next) => { v(req, res, next); req.socket.destroy(); }); const c = page({ port: await listening(http.createServer(a)) }, `GET /proxy/http://127.0.0.1:${fPort}/events HTTP/1.1\r\nHost: t\r\n\r\n`);
      const made = await until(() => own.length === 1 && c.closed), over = await until(() => own[0]?.destroyed, ms); own[0]?.destroy(); return { made, over };
    },
    /** `older` = a caller of that port that ended its side and is gone, its last words not yet taken: its connection stands at the listener as the followed one is made. `body` = the followed one's last request was an upload. `first` = a connection from that port met before it, reset and over by the time its close is said ('own': it is the followed one's own, met before that one hears that it stands); `late` = the next one comes so long behind the word. `looks` = how far apart the looks are from its meeting on (the word itself is kept as long as the manager was built for). The one followed is a stand-in; the one the listener meets is real and ends its side, no more */
    unmet: async (link, { first = false, older = false, body = false, late = 0, looks = 0, ms = WAIT } = {}) => {
      const l = link.pf._live.get(link.id), port = await freePort(), sock = Object.assign(new EventEmitter(), { connecting: older || first === 'own', remoteAddress: '127.0.0.1', remotePort: link.port, localPort: port }), r = { before: true, met: 0, stood: null, no: '' }; let old = null;
      l.server.on('connection', (s) => { r.met++; s.once('end', () => setImmediate(() => { r.stood = !s.destroyed; })); }); const comes = () => { const c = net.connect({ host: '127.0.0.1', port: link.port, localPort: port, allowHalfOpen: true }); c.on('error', (e) => { r.no = e.code; }); return c; };
      if (first) { if (first === 'own') link.pf.followCaller(sock); const c = comes(); r.before = await until(() => l.sockets.size === 1); if (first === 'own') { sock.connecting = false; sock.emit('connect'); } else link.pf.followCaller(sock); c.resetAndDestroy(); r.before &&= await until(() => !l.sockets.size); } else if (!older) link.pf.followCaller(sock, body);
      else {
        const c = comes(); r.before = await until(() => l.sockets.size === 1); [old] = l.sockets; old.pause(); c.end('its last words'); r.before &&= await until(() => old._readableState.ended);
        await new Promise((done) => { c.once('close', done); c.resetAndDestroy(); }); r.before &&= !old.destroyed && !old.readableEnded; link.pf.followCaller(sock, body); sock.connecting = false; sock.emit('connect');
      }
      if (looks) l.server.prependListener('connection', () => { link.pf._leftMs = looks; });
      sock.emit('close'); if (late) await sleep(late); const n = r.met, c = comes(); c.end(`GET /events?k=${key()} HTTP/1.1\r\nHost: t\r\n\r\n`);
      r.came = await until(() => r.met === n + 1); r.ended = await until(() => r.came && ![...l.sockets].some((s) => s !== old), ms); await until(() => r.stood !== null); c.destroy(); old?.destroy(); return r;
    },
    // asked as a browser asks: a pressed answer, unpacked as far as it came
    press: async (mod, p) => {
      const at = await door(mod, sPort, { before: [require(path.join(REPO, 'node_modules/compression'))()] }), r = { text: '', head: false, pressed: null, closed: false, whole: null }, parts = [], zlib = require('node:zlib');
      const req = http.get({ host: '127.0.0.1', port: at.port, path: `/svc/svc${p}?k=${key()}`, headers: { 'accept-encoding': 'gzip' }, agent: false }, (res) => { r.head = true; r.pressed = res.headers['content-encoding'] || null; res.on('data', (b) => { parts.push(b); r.text = r.pressed ? zlib.gunzipSync(Buffer.concat(parts), { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString() : Buffer.concat(parts).toString(); }); res.on('error', () => { }); res.on('close', () => { r.closed = true; r.whole = res.complete; }); });
      req.on('error', () => { r.closed = true; });
      if (p !== '/events') await until(() => r.closed); else { await until(() => r.head); await until(() => r.text.includes('data: one'), stay(mod)); }
      req.destroy(); return r;
    },
    json: async (rule, m = 'POST', mod = 'now') => { const k = key(), json = express.json({ limit: '50mb' }), text = '{"a":1}', at = await door(mod, sPort, { before: [(req, res, next) => (rule.test(req.path) ? next() : json(req, res, next))] }); const c = page(at, ask(m, `/take?k=${k}`, text).replace('Host: t', 'Host: t\r\nContent-Type: application/json')); await until(() => took.has(k), rule === OWN ? WAIT : LOOK); c.sock.destroy(); return took.get(k) ?? null; },
  };
  const pfNow = require(path.join(REPO, PF)), pfCopy = (from, to, tag) => MUT.load(PF, anchored(pfText, from, to, tag), tag);
  const OWN = (() => { const m = /OWN_BODY_RE = \/(\^.*?)\/;/.exec(fs.readFileSync(path.join(REPO, 'server.js'), 'utf8')); return new RegExp(m ? m[1] : '$^'); })();
  const LAN = '192.0.2.7';   // an address kept for documents, dialed by nobody: the scene hands its connection to this machine's own service
  const S = async (name, ...a) => SCENES[name](...a);
  const most = http.globalAgent.maxSockets;
  try {
    const [st, stFar, stRed, stFarRed, ea, eaRed, qu, quRed, cu, cuRed] = await Promise.all([S('stream', 'now'), S('stream', 'now', fPort), S('stream', 'untold'), S('stream', 'plain', fPort), S('early', 'now'), S('early', 'byReply'), S('queued', 'now'), S('queued', 'byReply'), S('cut', 'now'), S('cut', 'uncut')]);
    ok(st.got && st.stood && st.ended, 'a page that leaves its event stream: the service\'s own connection ends too', JSON.stringify(st));
    ok(stRed.got && stRed.stood && !stRed.ended, 'RED (the page\'s line not heard, a copy): the service holds the stream of a page that is gone', JSON.stringify(stRed));
    ok(stFar.got && stFar.stood && stFar.ended, 'the same behind a forward: a service on another machine is told', JSON.stringify(stFar));
    ok(stFarRed.got && stFarRed.stood && !stFarRed.ended, 'RED (a plain end, a copy): the forward\'s listener takes it for half a conversation, and the service holds on', JSON.stringify(stFarRed));
    ok(ea.got && ea.stood && ea.ended, 'a page that leaves in the middle of an upload the service has answered: its connection ends', JSON.stringify(ea));
    ok(eaRed.got && eaRed.stood && !eaRed.ended, 'RED (heard at the reply, a copy): the reply was finished, and nothing ends it', JSON.stringify(eaRed));
    ok(qu.got && qu.stood && qu.first && qu.ended, 'two requests at once on one connection that ends: the one waiting its turn ends at the service too', JSON.stringify(qu));
    const major = Number(process.versions.node.split('.')[0]);
    if (major <= 22) ok(quRed.got && quRed.first && !quRed.ended, `RED (heard at the reply, a copy; Node ${major}): the one waiting its turn is never told`, JSON.stringify(quRed));
    else console.log(`  - heard at the reply, a copy, on Node ${major}: the waiting one ${quRed.ended ? 'ends too' : 'stands'} (Node 22 leaves it; not judged here)`);
    ok(cu.got && cu.ended, 'a service that ends in the middle of its answer: the page is cut there too', JSON.stringify(cu));
    ok(cuRed.got && !cuRed.ended, 'RED (the release\'s way, a copy): the page waits for the rest', JSON.stringify(cuRed));
    const aw = await S('away', 'now'), awRed = await S('away', 'bodiless');
    ok(aw.waits && aw.left && aw.came && aw.ended, 'a request with no body whose page leaves while the forward still waits for its machine: it arrives, and ends at its answer', JSON.stringify(aw));
    ok(awRed.waits && awRed.left && !awRed.came, 'RED (reset at once, a copy): it never reaches the service', JSON.stringify(awRed));
    const [torn, tornRed, la, laRed, co, coRed, upFarUnsaid, wsBroke, wsBrokeRed] = await Promise.all([S('press', 'now', '/torn'), S('press', 'breaks', '/torn'), S('late', 'now'), S('late', 'unsaid'), S('console', 'now'), S('console', 'anyEnd'), S('upload', 'unsaid', fPort, 50), S('sock', 'now', fPort, 'breaks'), S('sock', 'sockWas', fPort, 'breaks')]);
    const [up, upRed, upFar, upFarRed, wsEnd, wsGone, wsHere, wsEndRed, wsGoneRed, sse, sseRed, half, halfRed] = await Promise.all([S('upload', 'now'), S('upload', 'drops'), S('upload', 'now', fPort, 200), S('upload', 'noLater', fPort, 200), S('sock', 'now', fPort, 'end'), S('sock', 'now', fPort, 'gone'), S('sock', 'now', sPort, 'gone'), S('sock', 'sockWas', fPort, 'end'), S('sock', 'sockWas', fPort, 'gone'), S('press', 'now', '/events'), S('press', 'pressed', '/events'), S('press', 'now', '/cut'), S('press', 'lost', '/cut')]);
    ok(up.got && up.ended && up.how === 'end', 'a whole upload whose answer has begun, its page gone: the service meets an orderly end', JSON.stringify(up));
    ok(upRed.got && upRed.how === 'ECONNRESET', 'RED (reset at once, a copy): the service meets a reset, which may overtake the upload\'s last bytes', JSON.stringify(upRed));
    ok(upFar.got && upFar.ended, 'the same behind a forward: told by word, it ends', JSON.stringify(upFar));
    ok(upFarRed.got && !upFarRed.ended, 'RED (neither told nor closed later, a copy): the service on another machine holds on', JSON.stringify(upFarRed));
    ok(upFarUnsaid.got && !upFarUnsaid.ended, 'RED (the forward not told, a copy): behind an end it has read the forward hears nothing more, and the service holds on', JSON.stringify(upFarUnsaid));
    ok(la.got && la.left && la.ended, 'an upload answered whole after its page left, behind a forward: the service\'s connection ends with the hub\'s own', JSON.stringify(la));
    ok(laRed.got && laRed.left && !laRed.ended, 'RED (the forward not told, a copy): it stands', JSON.stringify(laRed));
    ok([wsEnd, wsGone, wsHere, wsBroke].every((x) => x.got && x.words && x.ended), 'a WebSocket whose page is gone, says its end and no more, or whose line broke: its last words arrive and the service\'s own connection ends (behind a forward three times, and on this machine)', JSON.stringify([wsEnd, wsGone, wsHere, wsBroke]));
    ok([wsEndRed, wsGoneRed, wsBrokeRed].every((x) => x.got && x.words && !x.ended), 'RED (the release\'s lines, a copy): behind a forward the service holds the socket of a page that is gone', JSON.stringify([wsEndRed, wsGoneRed, wsBrokeRed]));
    ok(co.got && co.rest && co.asked === 'POST' && coRed.got && !coRed.rest && coRed.asked === 'GET', 'another protocol\'s caller that ends its writing side and reads on has the rest, and the service was asked by its own method (RED: taken for a WebSocket\'s page, a copy, it is cut; asked by GET)', JSON.stringify({ co, coRed }));
    const ENDS = 'if (!whole() && still < this._stillMs) return;', noLook = pfCopy(ENDS, 'return;', 'no-look'), few = { stillMs: 180 };
    const links = await Promise.all([['moves', pfNow, { moves: true }], ['stuck', pfNow, {}, queueLink, few], ['cuts', pfCopy('seen = taken(); look = setInterval(', 'sock.destroy(); return; look = setInterval(', 'at-the-word'), { moves: true, red: true }], ['blind', noLook, { red: true, stands: true }, queueLink, few],
      ['steps', pfNow, { moves: true, every: 7 }, queueLink, { leftMs: 20 }], ['one-look', pfCopy('still < this._stillMs', 'still < this._leftMs', 'one-look'), { moves: true, every: 7, red: true }, queueLink, { leftMs: 20 }]].map((a) => heldBy(...a)));
    const handed = Promise.all(links.map((l) => S('handed', l))), many = { room: 524288 };   // many: 512 KB each 10 ms, a quarter of what the hub hands on in one turn, so the buffers before the listener are full
    const [pLink, pRed, pStill, pBlind, pours, unheard] = await Promise.all([['paced', pfNow, many], ['by-clock', pfNow, many], ['still', pfNow, {}, few], ['still-blind', noLook, {}, few], ['pours', pfNow, {}], ['pours-unheard', pfNow, {}, few]].map(([k, m, how, o]) => heldBy(k, m, how, pacedLink, o)));
    const paced = Promise.all([S('paced', 'now', pLink, 4 * WAIT, MUCH.length), S('paced', 'byClock', pRed, 4 * WAIT, MUCH.length), S('paced', 'now', pStill), S('paced', 'now', pBlind, LONG), S('pours', 'now', pours), S('pours', 'unheard', unheard, LONG)]);
    const [ha, stuck, haRed, stuckRed, steps, stepsRed] = await handed;
    ok(ha.all && ha.came && ha.closed, 'a whole upload that still waits for the link when its page\'s connection closes: it arrives whole, piece by piece, and the forward\'s connection is closed behind it', JSON.stringify(ha));
    ok(haRed.all && haRed.closed && !haRed.came, 'RED (closed at the word, a copy): what waited is dropped, and the service never has it', JSON.stringify(haRed));
    ok(stuck.all && stuck.closed && !stuck.came, '…and one of which nothing moves any more is closed when its bound is over, never held for good', JSON.stringify(stuck));
    ok(stuckRed.all && !stuckRed.closed, 'RED (no look, a copy): it stands', JSON.stringify(stuckRed));
    const gaveUp = (said) => said.filter((l) => /was given up/.test(l)), lostAt = [links[1], links[0], links[4]].map((l) => gaveUp(l.said));
    ok(lostAt[0].length === 1 && lostAt[0][0].includes(links[1].id) && /its end is lost$/.test(lostAt[0][0]) && !lostAt[1].length && !lostAt[2].length, '…and the journal says it once, by the forward\'s id: its page is gone, nobody else is told. Of one that arrives whole it says nothing', JSON.stringify(lostAt));
    ok(steps.all && steps.came && steps.closed, 'a slow reader is seen to move only in steps, with looks between that see nothing: the upload arrives whole', JSON.stringify(steps));
    ok(stepsRed.all && stepsRed.closed && !stepsRed.came, 'RED (given up at the first look that sees nothing move, a copy): the service has a part of it', JSON.stringify(stepsRed));
    const [pa, paRed, sl, slRed, po2, po2Red] = await paced;
    ok(pa.all && pa.behind > 150000 && pa.came && pa.closed && pa.ended && pa.own && pa.short === 0, 'a whole upload whose end still stands in the hub\'s own connection, its link being slow: it arrives whole, long past the wait, and both connections are closed behind it', JSON.stringify(pa));
    ok(paRed.all && paRed.behind > 150000 && paRed.closed && paRed.ended && paRed.short > 0 && !paRed.came, 'RED (reset by the clock, a copy): what stood on the hub\'s side of it is dropped, and the service never has all of it', JSON.stringify(paRed));
    ok(sl.all && sl.behind > 150000 && sl.closed && sl.own && !sl.came, '…and one whose link stands still from then on is closed when its bound is over, on both sides, never held for good', JSON.stringify(sl));
    ok(slRed.all && !slRed.closed && !slRed.own, 'RED (no look, a copy): both stand', JSON.stringify(slRed));
    ok(po2.got && po2.read && po2.came && po2.ended && po2.own, 'a service that answers before it takes the upload, its page gone: the answer is read away, the upload arrives whole, its connection ends, and the hub\'s own with it', JSON.stringify(po2));
    ok(po2Red.got && !po2Red.read && !po2Red.came && po2Red.ended && !po2Red.own, 'RED (the answer left unread, a copy): it never takes the upload, and the hub\'s own connection hears no end', JSON.stringify(po2Red));
    const ofLan = { leftMs: 20, of: { hostId: '__local__', targetHost: LAN } }, here = { leftMs: 20, stillMs: 60 };
    const slowLook = { leftMs: 60000 }, [lLan, lLanRed, lStays, lStaysRed, lAgain, lLate, lLateRed] = await Promise.all([['lan', pfNow, {}, queueLink, ofLan], ['lan-red', pfCopy('untaken: () => up.writableLength };', 'untaken: () => 0 };', 'lan-untold'), {}, queueLink, ofLan],
      ['stays', pfNow, many, pacedLink, here], ['stays-red', pfNow, many, pacedLink, here], ['again', pfNow, { stops: true }, pacedLink, { leftMs: 20 }], ['late', pfNow, {}, () => overLink, slowLook], ['late-red', pfCopy('if (!stands) { sock.once', 'if (!stands && !look) { sock.once', 'second-word-unheard'), {}, () => overLink, slowLook]].map((a) => heldBy(...a)));
    const TALKS = { says: 'HTTP/1.1 200 OK\r\nTransfer-Encoding: chunked\r\n\r\n5\r\nhalf\n\r\n', last: '0\r\n\r\n' }, ANSWERED = { answers: 'HTTP/1.1 202 Accepted\r\nContent-Length: 2\r\n\r\nok', breaks: true };
    const [ta, taRed, tl, tlRed, tb, en, wr, wrRed, op, opRed, re, reRed, own, ownRed, wa, waRed, wo, woRed, so, soRed, sta, staRed, ag, an, anRed, [la1, la2]] = await Promise.all([S('rests', 'now', 1000000, false, TALKS), S('rests', 'hasty', 1000000, false, TALKS), S('tail', 'now'), S('tail', 'byEnd'), S('tail', 'now', true), S('ends', MUCH.length), S('rests', 'now', 600000, false, ANSWERED), S('rests', 'pooled', 600000, false, ANSWERED), S('open', 'now'), S('open', 'forGood'), S('rests', 'now', 1000000, false), S('rests', 'byClock', 1000000, false), S('rests', 'now', MUCH.length, true), S('rests', 'byClock', MUCH.length, true),
      S('waits', 'now'), S('waits', 'hasty'), S('waits', 'now', { lets: false, stillMs: 100 }), S('waits', 'forGood', { lets: false, stillMs: 100 }), S('soon', 'now'), S('soon', 'toldLate'), S('stays', lStays), S('stays', lStaysRed, true), S('again', lAgain), S('late', 'now', lLate.port, ''), S('late', 'now', lLateRed.port, '', LONG),
      S('lan', lLan).then(async (a) => [a, await S('lan', lLanRed, true)])]);   // the two of `lan` one behind the other: each stands in for net.connect
    ok(re.read && !re.early && re.came && re.ended, 'a whole upload to a service of this machine that takes nothing till long past the wait, its page gone: the hub\'s side stays, and every byte arrives', JSON.stringify(re));
    ok(reRed.read && reRed.ended && !reRed.came, 'RED (reset by the clock, a copy): what stood on the hub\'s side of the machine is dropped, and the service has a part of it', JSON.stringify(reRed));
    ok(ta.read && !ta.early && ta.came && ta.ended, 'the same with a service that writes a line to the page before it reads the rest: every byte arrives', JSON.stringify(ta));
    ok(taRed.read && taRed.early && taRed.ended && !taRed.came, 'RED (a plain close by the clock, a copy): the machine answers that line with a reset, and the service has a part of it', JSON.stringify(taRed));
    ok(wr.read && !wr.early && wr.came && wr.ended, '…and with one that answered whole before it read the rest and ends by a reset: the hub\'s side stays till then, and the hub lives', JSON.stringify(wr));
    ok(wrRed.read && wrRed.early, 'RED (left to the pool, a copy): closed as the answer is whole', JSON.stringify(wrRed));
    ok(tl.formed && tl.left && tl.came && tl.ended && !tl.said.length, 'a page that leaves as every byte has come to the hub, the last of them behind a service\'s connection that is full: the service has all of it', JSON.stringify(tl));
    ok(tlRed.formed && tlRed.left && tlRed.ended && !tlRed.came, 'RED (taken for a request cut in the middle, a copy): the service has a part of it', JSON.stringify(tlRed));
    ok(tb.formed && tb.left && tb.came && tb.ended && !tb.said.length, '…and where the page\'s line breaks at that moment: the same', JSON.stringify(tb));
    ok(!en.early && en.came && en.left && en.ended, '40 MB to a service at rest from the start, the page\'s end right behind its last byte: every byte arrives, in its place', JSON.stringify(en));
    ok(op.took && op.closed && gaveUp(op.said).length === 1 && op.said[0].includes('the forward here ') && /may be lost$/.test(op.said[0]), 'a service that took all of it and never ends its side: the hub gives its own up when its bound is over, and the journal says it once', JSON.stringify(op));
    ok(opRed.took && !opRed.closed && !opRed.said.length, 'RED (no such bound, a copy): it stands', JSON.stringify(opRed));
    ok(own.read && !own.early && own.came && own.ended, 'the same with an upload larger than the machine\'s own buffers, 40 MB, at rest from its last piece on: every byte arrives, in its place', JSON.stringify(own));
    ok(ownRed.read && ownRed.ended && !ownRed.came, 'RED (reset by the clock, a copy): its end is lost', JSON.stringify(ownRed));
    ok(wa.read && !wa.early && wa.came && wa.closed && !wa.said.length, '…and one whose last piece still stands in the hub at the clock: it goes out, and nothing is said', JSON.stringify(wa));
    ok(waRed.read && waRed.early && !waRed.came, 'RED (closed at the clock whatever waits, a copy): it never leaves the hub', JSON.stringify(waRed));
    ok(wo.read && wo.early && wo.closed && !wo.came && gaveUp(wo.said).length === 1 && /so it is cut$/.test(wo.said[0]), '…given up when nothing of it goes out for as long as anyone may read nothing, and the journal says that it is cut', JSON.stringify(wo));
    ok(woRed.read && !woRed.closed, 'RED (no such bound, a copy): it stands', JSON.stringify(woRed));
    ok(so.got && so.ended, 'a request with no body and no answer yet, its page gone: a service on another machine is told as the end is sent, not at the clock', JSON.stringify(so));
    ok(soRed.got && !soRed.ended, 'RED (the word at the clock alone, a copy): it hears nothing for that long', JSON.stringify(soRed));
    ok(la1.read && !la1.early && la1.came && la1.closed, 'a forward to an address of the person\'s own network: what its own connection there has not let out is waited for, and arrives whole', JSON.stringify(la1));
    ok(la2.read && la2.early && !la2.came, 'RED (that connection says nothing waits, a copy): closed at the second look, and the service never has it', JSON.stringify(la2));
    ok(sta.resting && sta.words === 0 && sta.whole, 'a page that is still there and reads nothing for many looks is never cut: no word is said of it, and all 40 MB arrive, each in its place', JSON.stringify(sta));
    ok(staRed.resting && !staRed.whole && staRed.n < MUCH.length, 'RED (the word said of it by hand): it is given up in the middle', JSON.stringify(staRed));
    ok(ag.word && ag.same && ag.first && ag.stands, 'the machine gives the port of a closed caller to the next one while the first\'s bytes still wait: the second connection stands after ten looks', JSON.stringify(ag));
    ok(ag.said && ag.closed, '(control: the word said of the second itself closes it)', JSON.stringify(ag));
    ok(an.got && an.left && an.ended, 'a request answered after its page left, behind a forward that looks once a minute: told of at the leaving and again as the hub closes its own, the service\'s connection ends then, not at a look', JSON.stringify(an));
    ok(anRed.got && anRed.left && !anRed.ended, 'RED (the second word not heard while the forward looks, a copy): a service that serves one at a time answers nobody meanwhile', JSON.stringify(anRed));
    const plain = (PM2) => { const m = new PM2.PortForwardManager({ dataDir: path.join(MUT.dir, 'forwards-none'), hosts: {}, log: () => { } }); return [m._leftMs, m._stillMs]; }, shipped = [...plain(pfNow), ...Object.values(mods.now.create({ getPortForwards: () => null })._bounds)];
    ok(JSON.stringify(shipped) === '[30000,600000,30000,600000]', 'the bounds as shipped, no seam: a look each thirty seconds and ten minutes with nothing taken, at the forward; thirty seconds and the same ten minutes at the mount', JSON.stringify(shipped));
    ok(plain(pfCopy('const LEFT_LOOK_MS = 30 * 1000;', 'const LEFT_LOOK_MS = 3 * 1000;', 'other-look'))[0] === 3000, 'RED (another number shipped, a copy): it is read');
    const named = []; { const c = net.connect(fPort, '127.0.0.1'); c.on('error', () => { }); const mine = () => [...pf._live.get(rec.id).sockets].find((s) => s._vsCaller === c.localPort); await until(() => c.localPort && mine()); const s = mine(), was = s._vsGone; s._vsGone = () => named.push(1); pf.callerClosed(rec.id, slowPort, c.localPort); named.push(0); pf.callerClosed(rec.id, fPort, c.localPort); named.push(pf.callerClosed(rec.id, fPort, c.localPort)); s._vsGone = was; c.destroy(); }
    ok(JSON.stringify(named) === '[0,1,false]', 'the word names the listener: one said of another port (a forward opened anew under the same id) closes nothing; and once said of a closed one it is over: its port may be the next caller\'s', JSON.stringify(named));
    const [rest, restRed] = await Promise.all([S('rest', 'now'), S('rest', 'kept')]);
    ok(rest.got && rest.next, 'a service that answers in the middle of an upload and is gone: the page\'s next request on that connection is answered', JSON.stringify(rest));
    ok(restRed.got && !restRed.next, 'RED (the rest left unread, a copy): it never is', JSON.stringify(restRed));
    const po = await S('polite', 'now'), poBroke = await S('polite', 'now', true), poRed = await S('polite', 'unread', true);
    ok([po, poBroke].every((x) => x.got && x.left && x.one === 1 && x.closed), 'a service that answers a WebSocket\'s end with a last word and its own: the hub\'s connection to it is closed at once, its page ended or its line broken', JSON.stringify([po, poBroke]));
    ok(poRed.got && poRed.left && poRed.one === 1 && !poRed.closed, 'RED (its last word not read away, a copy): that connection stands until the reset', JSON.stringify(poRed));
    ok(sse.pressed === null && sse.text.includes('data: one'), 'behind the hub\'s compressor an event comes as it is said', JSON.stringify(sse));
    ok(sseRed.pressed === 'gzip' && !sseRed.text.includes('data: one'), 'RED (that line taken out, a copy): the event waits in the compressor for the next ones', JSON.stringify(sseRed));
    ok(half.pressed === 'gzip' && half.text === '0123456789' && half.closed && half.whole === false, 'a pressed answer cut at its service: what came of it is shown, and it reads as cut', JSON.stringify(half));
    ok(halfRed.closed && halfRed.text === '', 'RED (destroyed at once, a copy): nothing of it is shown', JSON.stringify(halfRed));
    ok(torn.pressed === 'gzip' && torn.text === '0123456789' && torn.closed && torn.whole === false, 'the same for one whose service ends by a reset', JSON.stringify(torn));
    ok(tornRed.closed && tornRed.text === '', 'RED (the page cut at the connection\'s error, a copy): nothing of it is shown', JSON.stringify(tornRed));
    const PP = 'src/server/proxy-pass.js', web = require(path.join(REPO, PP)), ppText = fs.readFileSync(path.join(REPO, PP), 'utf8'), ppCopy = (from, to, tag) => MUT.load(PP, anchored(ppText, from, to, tag), tag), dropped = ppCopy('if (!reached || !s || !s.connecting) return asked.destroy();', 'return asked.destroy();', 'dropped');
    const LOST = pfCopy('if (over) { sock._vsCaller = null; sock._vsGone(over.looks); }', '', 'word-lost'), [vGone, vGoneRed, vUp, vUpLook, vUpRed, vUnmet, vUnmetRed, vNext, vNextRed, vNever, vNeverRed] = await Promise.all([['view-gone', pfNow], ['view-gone-red', pfNow], ['view-up', pfNow], ['view-up-look', pfNow, { leftMs: 60 }], ['view-up-red', pfCopy('s._vsGone(stands || looks);', 's._vsGone(stands);', 'view-at-once')], ['view-unmet', pfNow], ['view-unmet-red', LOST], ['view-next', pfNow], ['view-next-red', pfCopy('if (l.unmet.has(port)) { l.unmet.set(port, word);', '{ l.unmet.set(port, word);', 'for-anyone')], ['view-never', pfNow, { leftMs: 60 }], ['view-never-red', pfCopy('if (l.unmet.get(port) === word) l.unmet.delete(port);', '', 'never-let-go'), { leftMs: 60 }]].map(([k, m, o = slowLook]) => heldBy(k, m, {}, () => overLink, o)));
    const [vi, viWs, viKept, viRed, viWsRed, viKeptRed, go, goRed, ul, ulLook, ulRed, um, umRed, nx, nxRed, nv, nvRed] = await Promise.all([S('view', web, 'events'), S('view', web, 'ws'), S('view', web, 'take'), ...['events', 'ws', 'take'].map((x) => S('view', web, x, { tells: false, ms: LOOK })),
      S('view', web, 'gone', { to: vGone.port }), S('view', dropped, 'gone', { to: vGoneRed.port, ms: LOOK }), S('view', web, 'hold', { to: vUp.port, ms: LOOK }), S('view', web, 'hold', { to: vUpLook.port }), S('view', web, 'hold', { to: vUpRed.port }), S('unmet', vUnmet), S('unmet', vUnmetRed, { ms: LOOK }), S('unmet', vNext, { first: true, ms: LOOK }), S('unmet', vNextRed, { first: true }), S('unmet', vNever, { late: 3 * LOOK, ms: LOOK }), S('unmet', vNeverRed, { late: 3 * LOOK })]);
    const [vWsGone, vWsGoneRed, vUpUnmet, vUpUnmetRed, vUpLost, vOlder, vOlderRed, vOwn, vOwnRed] = await Promise.all([['view-ws-gone', pfNow], ['view-ws-gone-red', pfNow], ['view-up-unmet', pfNow], ['view-up-unmet-red', pfCopy('sock._vsGone(over.looks);', 'sock._vsGone(false);', 'unmet-at-once')], ['view-up-lost', pfCopy('if (over) { sock._vsCaller = null;', 'if (over && !over.looks) { sock._vsCaller = null;', 'up-word-lost')], ['view-older', pfNow], ['view-older-red', pfCopy('s._vsNo > since)', '!s.readableEnded)', 'older-taken')], ['view-own', pfNow], ['view-own-red', pfCopy('since = sock.connecting ? this._met : -1;', 'since = sock.connecting ? Infinity : -1;', 'kept-though-met')]].map(([k, m]) => heldBy(k, m, {}, () => overLink, slowLook)));
    const [wg, wgRed, ne, neRed, uu, uuRed, uuLost, od, odRed, ow, owRed] = await Promise.all([S('view', web, 'wsgone', { to: vWsGone.port }), S('view', ppCopy('cutAsk(asked); socket.destroy();', 'asked.destroy(); socket.destroy();', 'socket-dropped'), 'wsgone', { to: vWsGoneRed.port, ms: LOOK }), S('never', web), S('never', ppCopy('t = setTimeout(() => setImmediate(go), CUT_WAIT_MS);', 't = null;', 'waits-for-good'), 1000 + LOOK),
      S('unmet', vUpUnmet, { body: true, looks: 60 }), S('unmet', vUpUnmetRed, { body: true }), S('unmet', vUpLost, { body: true, looks: 60, ms: LOOK }), S('unmet', vOlder, { older: true }), S('unmet', vOlderRed, { older: true, ms: LOOK }), S('unmet', vOwn, { first: 'own', ms: LOOK }), S('unmet', vOwnRed, { first: 'own' })]);
    ok(wg.got && wg.met && wg.shut && wg.ended, 'a page that is gone in the turn its WebSocket is asked for: the listener keeps nothing of it', JSON.stringify(wg));
    ok(wgRed.got && wgRed.met && wgRed.shut && !wgRed.ended, 'RED (that road drops it before it stood, a copy): it is held', JSON.stringify(wgRed));
    ok(ne.made && ne.over, 'a site whose connection never comes to stand: it is let go of a second behind the page', JSON.stringify(ne));
    ok(neRed.made && !neRed.over, 'RED (no bound, a copy): the hub waits for it as long as the machine does', JSON.stringify(neRed));
    ok(uu.came && uu.stood && uu.ended, 'an upload\'s close said before the listener has met it: it stands as its end is read, and is closed at a look', JSON.stringify(uu));
    ok(uuRed.came && uuRed.stood === false && uuRed.ended, 'RED (closed as its end is read, a copy): its last piece would fall', JSON.stringify(uuRed));
    ok(uuLost.came && uuLost.stood && !uuLost.ended, 'RED (an upload\'s word not heard as it comes, a copy): it is held, looks or no looks', JSON.stringify(uuLost));
    ok(od.before && od.came && od.ended, 'an older caller of the same port, gone, whose last words the listener still holds, is not taken for the one whose close is said: that one is closed as it comes', JSON.stringify(od));
    ok(odRed.before && odRed.came && !odRed.ended, 'RED (taken for it while its end is not read, a copy): the word goes to the older one, and this one is held', JSON.stringify(odRed));
    ok(ow.before && ow.came && ow.stood && !ow.ended, 'a connection the listener has met before its own side hears that it stands: its close is not kept, and the next caller at that port, which has ended its side and reads on, stands', JSON.stringify(ow));
    ok(owRed.before && owRed.came && owRed.ended, 'RED (kept of every one that was still being made, a copy): that caller is cut', JSON.stringify(owRed));
    ok([vi, viWs, viKept].every((x) => x.got && x.stood && x.shut && x.ended), 'a page of the hub\'s own Web view that leaves a forward\'s port, its event stream or its WebSocket, and a connection kept for its next request and closed idle: the service on the other machine is told', JSON.stringify([vi, viWs, viKept]));
    ok([viRed, viWsRed, viKeptRed].every((x) => x.got && x.stood && x.shut && !x.ended), 'RED (the view tells nobody): the service holds all three, the hub\'s own connection long over', JSON.stringify([viRed, viWsRed, viKeptRed]));
    ok(go.got && go.met && go.shut && go.ended, 'a page that is gone in the turn its request is made, the connection to the forward still being made: the listener keeps nothing of it', JSON.stringify(go));
    ok(goRed.got && goRed.met && goRed.shut && !goRed.ended, 'RED (dropped before it stood, a copy): the listener meets a connection that only ended its side, nobody says its close, and it is held', JSON.stringify(goRed));
    ok(ul.got && ul.met && ul.shut && !ul.ended && ulLook.got && ulLook.shut && ulLook.ended, 'an upload whose page leaves before its answer: its connection is not closed at the word (its looks come once a minute here) but at a look (sixteen a second there), for the last piece of it', JSON.stringify([ul, ulLook]));
    ok(ulRed.got && ulRed.met && ulRed.shut && ulRed.ended, 'RED (closed at the word, a copy): what the other machine\'s end still holds of it would fall', JSON.stringify(ulRed));
    ok(um.came && um.ended, 'a close said before the listener has met the connection: it is kept, and closes it as it comes', JSON.stringify(um));
    ok(umRed.came && !umRed.ended, 'RED (the word not kept, a copy): it is held', JSON.stringify(umRed));
    ok(nx.before && nx.came && nx.stood && !nx.ended, 'a close said of a connection that was met and is over: the next caller at that port, which has ended its side and reads on, stands', JSON.stringify(nx));
    ok(nxRed.before && nxRed.came && nxRed.ended, 'RED (kept whether or not one is to come, a copy): it is cut', JSON.stringify(nxRed));
    ok(nv.came && nv.stood && !nv.ended, 'a close said of a connection that never comes to the listener is let go of behind a look: the next caller at that port stands', JSON.stringify(nv));
    ok(nvRed.came && nvRed.ended, 'RED (never let go of, a copy): it is cut', JSON.stringify(nvRed));
    const meets = async (mod, k) => { const l = (await heldBy(k, mod, {}, () => overLink, slowLook)), live = l.pf._live.get(l.id), dead = new net.Socket(); live.server.emit('connection', dead); await sleep(20); const r = [dead.destroyed, live.sockets.size]; dead.destroy(); return JSON.stringify(r); };   // a socket with no peer to name, as one is whose caller reset it before
    const deadNow = await meets(pfNow, 'view-dead'), deadRed = await meets(pfCopy("if (port === undefined) { sock.on('error', () => { /* dead */ }); sock.destroy(); return; }", '', 'dead-kept'), 'view-dead-red');
    ok(deadNow === '[true,0]' && deadRed === '[false,1]', 'a connection its caller reset before the listener met it, which no word can name, is dropped (RED: kept, a copy)', deadNow + deadRed);
    // whose close is said: stand-ins for the connection, a manager with one listener on port 7 and a service of this machine at the same number behind it
    const follows = (mod, { addr = '127.0.0.1', port: to = 7, late = false, bodies = [false] } = {}) => {
      const told = [], sock = new EventEmitter(), it = { _followed: new WeakMap(), _live: new Map([['pf-x', { server: {}, sockets: new Set(), unmet: new Map(), rec: { localPort: 7 } }], ['pf-here', { server: null, sockets: new Set(), unmet: new Map(), rec: { localPort: 7 } }]]), callerClosed: (id, p, from, { looks }) => told.push(`${id} ${p} ${from}${looks ? ' looks' : ''}`) }, stand = () => Object.assign(sock, { connecting: false, remoteAddress: addr, remotePort: to, localPort: 9 });
      if (late) sock.connecting = true; else stand(); for (const body of bodies) mod.PortForwardManager.prototype.followCaller.call(it, sock, body); if (late) { stand(); sock.emit('connect'); }
      for (const x of ['remoteAddress', 'remotePort', 'localPort']) delete sock[x]; sock.emit('close'); return told.join(', ');   // (a closed one no longer says them)
    };
    const whose = (mod) => [follows(mod), follows(mod, { late: true }), follows(mod, { addr: '::ffff:127.0.0.1' }), follows(mod, { bodies: [false, false, true] }), follows(mod, { port: 8 }), follows(mod, { addr: LAN }), follows(mod, { bodies: [true, false] })], real = whose(pfNow);
    ok(JSON.stringify(real) === JSON.stringify(['pf-x 7 9', 'pf-x 7 9', 'pf-x 7 9', 'pf-x 7 9 looks', '', '', 'pf-x 7 9']), 'the close is said of a connection that reached a forward\'s listener on this machine, once however often it is handed over, by the looks where its last request was an upload, and not where a plain one came behind the upload; of another port, or of that number at another machine, nothing is said', JSON.stringify(real));
    ok(whose(pfCopy("if (/^(::ffff:)?127\\.0\\.0\\.1$/.test(ip || '')) ", '', 'any-machine'))[5] === 'pf-x 7 9', 'RED (the address not asked, a copy): a site at that port of another machine is taken for the forward');
    ok(whose(pfCopy('if (l.server && l.rec.localPort === to)', 'if (l.rec.localPort === to)', 'any-row'))[0] === 'pf-here 7 9', 'RED (any row of that number, a copy): the word goes to a service of this machine, which has no listener to hear it');
    ok(whose(pfCopy('if (known) { known.body = body; return; }', '', 'each-time'))[3].split(', ').length === 3, 'RED (each request heard, a copy): the close of a kept connection is said once for each');
    ok(whose(pfCopy('known.body = body;', 'known.body ||= body;', 'upload-for-good'))[6] === 'pf-x 7 9 looks', 'RED (one upload marks the connection for good, a copy): its close waits for a look though a plain request was its last');
    ok(fs.readFileSync(path.join(REPO, 'server.js'), 'utf8').split('reached: (sock, body) => portForwards.followCaller(sock, body) });').length === 2, 'the hub hands its Web view that ear (server.js)');
    const was = new RegExp(OWN.source.replace('svc\\/|', '')), js = await S('json', OWN), jsRed = await S('json', was);
    ok(js === 7 && was.source !== OWN.source, 'a JSON upload to a mounted service arrives (server.js leaves its body unread)', String(js));
    ok(jsRed !== 7, 'RED (the release\'s rule): the hub reads the body itself, and none of it arrives', String(jsRed));
    const del = await S('json', OWN, 'DELETE'), delRed = await S('json', OWN, 'DELETE', 'noLength');
    ok(del === 7 && delRed !== 7, 'a DELETE\'s JSON body arrives too (RED: with its length dropped, a copy, the service reads none of it)', JSON.stringify({ del, delRed }));
    http.globalAgent.maxSockets = 1;
    const wh = await S('whole', 'now'), whRed = await S('whole', 'atOnce');
    ok(wh.left && wh.after && wh.took === 5, 'an upload handed over whole by one who leaves at once: the service has all of it', JSON.stringify(wh));
    ok(whRed.left && whRed.after && whRed.took === undefined, 'RED (ended at once, a copy): it never reaches the service', JSON.stringify(whRed));
  } finally {
    http.globalAgent.maxSockets = most; http.globalAgent.createConnection = dials;
    for (const x of ends) { x.closeAllConnections?.(); x.close(); }
    for (const g of gates) g();
    for (const m of managers) for (const r of [...m._state.forwards]) await m.unforward(r.id).catch(() => { });
  }
}
// ws upgrade splice
const wsResp = await new Promise((resolve, reject) => {
  const sock = net.connect(port, '127.0.0.1', () => {
    sock.write(`GET /svc/app/ws HTTP/1.1\r\nhost: x\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n`);
  });
  let buf = '';
  sock.on('data', (d) => { buf += d; if (buf.includes('ECHO:')) { sock.destroy(); resolve(buf); } });
  sock.on('error', reject);
  setTimeout(() => reject(new Error('ws timeout: ' + buf)), 4000);
});
ok(gateOf(/101 Switching Protocols/.test(wsResp)) && verdictOf(wsResp.includes('ECHO:/ws')), 'ws upgrade spliced with the prefix stripped', wsResp.slice(0, 80));

// setPathMount store rules (validation + uniqueness) on the real manager
{
  const os = await import('node:os'); const fs = await import('node:fs');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pm-'));
  const { PortForwardManager } = require(REPO + '/src/port-forward.js');
  const pf = new PortForwardManager({ dataDir: dir, hosts: {}, log: () => { } });
  pf._state.forwards.push({ id: 'pf-a', hostId: '__local__', remotePort: 1234, label: 'service: nightly digest' }, { id: 'pf-b', hostId: '__local__', remotePort: 5678 });
  // B-574d family (4) S-ports: setPathMount is async (a person's press answers after its landing) — every call awaited
  ok((await pf.setPathMount('pf-a', 'myapp')).pathMount === 'myapp', 'setPathMount stores a valid name');
  let threw = null; try { await pf.setPathMount('pf-b', 'myapp'); } catch (e) { threw = e.message; }
  // lane-redact verify r8 ①: the owner is named by WHERE it points, never by its label (a service's label is a job's name,
  // and this refusal is toasted into every device's toast history — "Clear content…" cannot reach it)
  ok(gateOf(/already mounted by the forward of this machine:1234$/.test(threw || '')) && !/nightly digest/.test(threw || ''), 'duplicate name refused with the owner named by machine + port (never its label — a job\'s name)', threw);
  threw = null; try { await pf.setPathMount('pf-b', 'Bad_Name'); } catch (e) { threw = e.message; }
  ok(verdictOf(/lowercase/.test(threw || '')), 'invalid name refused');
  ok((await pf.setPathMount('pf-a', null)).pathMount === null, 'unmount clears');
  ok(pf.pathMountTarget('myapp') === null, 'cleared mount resolves to null');
}

// ── B-9d93 (主开发 r11764 F3): A PRIVATE MOUNT IS NOT ANSWERED TO A TOP-LEVEL ARRIVAL THE BROWSER MARKS AS COMING FROM ELSEWHERE —
// the hub's page in words, its one press the same address (then the person's own act, from the hub's page); a frame, a sub-request,
// the person's own typed address and a PUBLIC mount are served as before ──
{
  const PMF = require(REPO + '/src/server/path-mounts.js');
  const svcSeen = [];   // r12059 M-b: every address the service is asked
  const svcS = http.createServer((req, res) => { svcSeen.push(req.url); res.end('svc'); });
  await new Promise((r) => svcS.listen(0, '127.0.0.1', r));
  const MARK = require(REPO + '/src/write-origin.js').PRESS_MARK;
  const reg = { home: { pathMount: 'home', localPort: svcS.address().port }, pub: { pathMount: 'pub', localPort: svcS.address().port, pathPublic: true } };
  const arrive = async (PMod) => {
    const pmx = PMod.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: reg[n].localPort, rec: reg[n] } : null) }), requestAuthed: () => true });
    const a = express(); a.use('/svc', pmx.handler);
    const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const ask = async (p, h) => { const r = await fetch(`http://127.0.0.1:${s.address().port}${p}`, { headers: h, redirect: 'manual' }); return { status: r.status, text: await r.text(), location: r.headers.get('location') }; };
    svcSeen.length = 0;
    const out = {
      elsewhere: await ask('/svc/home/x?y=1', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site' }),
      sibling: await ask('/svc/home/', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-site', 'accept-language': 'ja' }),
      own: await ask('/svc/home/', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin' }),
      typed: await ask('/svc/home/', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none' }),
      frame: await ask('/svc/home/', { 'sec-fetch-dest': 'iframe', 'sec-fetch-site': 'cross-site' }),
      unmarked: await ask('/svc/home/', {}),
      pub: await ask('/svc/pub/', { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site' }),
      pressOwn: await ask(`/svc/home/x?y=1&${MARK}`, { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin' }),   // r12059 M-b: the person's press
      pressTyped: await ask(`/svc/home/?${MARK}`, { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'none' }),
      markedElsewhere: await ask(`/svc/home/x?y=1&${MARK}`, { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'cross-site' }),
      pressTwice: await ask(`/svc/home/x?y=1&${MARK}&${MARK}`, { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin' }),   // r12073 (3): a doubly marked press, one hop
      pressHead: await (async () => { const r = await fetch(`http://127.0.0.1:${s.address().port}/svc/home/x?y=1&${MARK}`, { method: 'HEAD', headers: { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin' }, redirect: 'manual' }); return { status: r.status, location: r.headers.get('location') }; })(),   // r12071 K2
    };
    out.seen = [...svcSeen];
    // r12071 K2: a method that is not the press, carrying the mark, is served as at the base (the service gets it as it came)
    out.postMarked = await (async () => { const r = await fetch(`http://127.0.0.1:${s.address().port}/svc/home/x?y=1&${MARK}`, { method: 'POST', headers: { 'sec-fetch-dest': 'empty', 'sec-fetch-site': 'same-origin', 'content-type': 'text/plain' }, body: 'p', redirect: 'manual' }); return { status: r.status, text: await r.text() }; })();
    out.seenAfterPost = [...svcSeen];
    await new Promise((r) => s.close(r));
    return out;
  };
  const g = await arrive(PMF);
  ok(g.elsewhere.status === 403 && /opens from VibeSpace itself/.test(g.elsewhere.text) && g.elsewhere.text.includes(`href="/svc/home/x?y=1&amp;${MARK}"`) && g.sibling.status === 403 && g.sibling.text.includes('VibeSpace 自身から開きます'), 'B-9d93 F3: a PRIVATE mount arrived at as a page from another site (cross-site, or a same-site sibling) gets the hub\'s page in words, its one press the same address MARKED (r12059 M-b) — in the person\'s language', JSON.stringify({ e: g.elsewhere.status, s: g.sibling.status }));
  ok(['own', 'typed', 'frame', 'unmarked', 'pub'].every((k) => g[k].text === 'svc'), 'B-9d93 F3: from the hub\'s own page, a typed address, inside a frame, a browser with no mark, and a PUBLIC mount — served as before', JSON.stringify(Object.fromEntries(['own', 'typed', 'frame', 'unmarked', 'pub'].map((k) => [k, g[k].status]))));
  const MUF = mutantCopies('path-mounts-f3', REPO);
  const red = await arrive(MUF.load('src/server/path-mounts.js', anchored(fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8'), "    if (!t.rec?.pathPublic && require('../write-origin.js').svcArrivalRefused(req, res, require('../landing-lang.js').landingLang)) return;   // B-9d93 (主开发 r11764 F3): a private mount, arrived at from elsewhere as a page\n", '', 'the arrival door'), 'f3-release'));
  ok(red.elsewhere.text === 'svc', 'RED CONTROL (the release\'s /svc, in a copy): a private mount is answered as a page of the hub to an arrival from another site', String(red.elsewhere.status));
  // r12059 M-b: THE PRESS LEAVES THROUGH ONE REDIRECT OF THE HUB's OWN — the marked press (same-origin) and the marked address typed are
  // answered with a 302 to the arrival's own address (the browser carries the fragment over it: measured in Chrome by
  // test-svc-arrival-chrome), never asked of the service; an arrival from elsewhere already marked gets a press marked once
  ok(g.pressOwn.status === 302 && g.pressOwn.location === '/svc/home/x?y=1' && g.pressTyped.status === 302 && g.pressTyped.location === '/svc/home/' && g.markedElsewhere.status === 403 && g.markedElsewhere.text.includes(`href="/svc/home/x?y=1&amp;${MARK}&amp;${MARK}"`) && g.pressTwice.status === 302 && g.pressTwice.location === `/svc/home/x?y=1&${MARK}` && !g.seen.some((u) => u.includes(MARK)),
    'r12059 M-b: the PRESS (the marked address, same-origin) and the marked address typed are answered by ONE redirect to the arrival\'s own address, never asked of the service; r12073 (3): an arrival from elsewhere already marked gets a press marked AS IT STANDS (two marks: two hops, each taking one off — never the page\'s own address); the service never sees the mark', JSON.stringify({ own: [g.pressOwn.status, g.pressOwn.location], typed: [g.pressTyped.status, g.pressTyped.location], seen: g.seen }));
  const WOK = require(REPO + '/src/write-origin.js');
  const resOf = () => { const r = { code: 0, headers: {}, ended: false }; r.status = (c) => { r.code = c; return r; }; r.set = (h) => { Object.assign(r.headers, h); return r; }; r.end = () => { r.ended = true; return r; }; r.send = () => { r.ended = true; return r; }; return r; };
  const beltRes = resOf(), beltAnswered = WOK.svcArrivalRefused({ method: 'GET', headers: { 'sec-fetch-dest': 'document', 'sec-fetch-site': 'same-origin' }, originalUrl: `/\\evil.example/x?${MARK}` }, beltRes);
  ok(g.pressHead.status === 302 && g.pressHead.location === '/svc/home/x?y=1' && g.postMarked.status === 200 && g.postMarked.text === 'svc' && g.seenAfterPost.some((u) => u.includes(MARK)) && beltAnswered === false && beltRes.headers.Location === undefined,
    'r12071 K2: a HEAD press hops like the GET one; a POST carrying the mark is no press — served as at the base, the service asked it as it came; the hop\'s guard (a belt by routing) refuses an address whose first slash is followed by a backslash', JSON.stringify({ head: g.pressHead, post: g.postMarked.status, belt: beltAnswered }));
  const WOF = fs.readFileSync(REPO + '/src/write-origin.js', 'utf8');
  const woTip = MUF.write('src/write-origin.js', anchored(anchored(WOF, 'href: withPressMark(here) }));', 'href: here }));', 'the marked press'), "    res.status(302).set({ Location: back, 'Cache-Control': 'no-store' }).end();", '    return false;', 'the hop'), 'mb-tip');
  const redB = await arrive(MUF.load('src/server/path-mounts.js', fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8').split("require('../write-origin.js')").join(`require(${JSON.stringify(woTip)})`), 'mb-tip'));
  ok(redB.elsewhere.text.includes('href="/svc/home/x?y=1"') && redB.pressOwn.status === 200 && redB.pressOwn.text === 'svc' && redB.seen.some((u) => u.includes(MARK)), 'RED CONTROL (the doors follow\'s press, in a copy): the press is the page\'s own address (with the fragment the script adds, a move inside the document: nothing fetched) and a marked address reaches the service as it came', JSON.stringify({ href: (/href="[^"]*"/.exec(redB.elsewhere.text) || [''])[0], own: redB.pressOwn.status, seen: redB.seen }));
  await new Promise((r) => svcS.close(r));
}

target.close(); srv.close();
// ── B-9d93 U1 (主开发 r11743): THE HUB's OWN SIGN-IN NEVER RIDES TO THE SERVICE — what /svc forwards (HTTP and its socket) carries
// the service's own cookies and never the hub's sign-in; the mount's own auth still reads it (the cut is AFTER the read) ──
{
  const TOK = 'vs_token=' + 'a'.repeat(64);
  const seen = [];
  const rec = http.createServer((req, res) => { seen.push({ path: req.url, cookie: req.headers.cookie || null }); res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok'); });
  rec.on('upgrade', (req, socket) => { seen.push({ path: req.url, cookie: req.headers.cookie || null, ws: true }); socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n'); socket.end(); });
  await new Promise((r) => rec.listen(0, '127.0.0.1', r));
  const world = async (PM) => {
    let authSaw = '';
    const reg = { home: { pathMount: 'home', localPort: rec.address().port } };
    const pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: reg[n].localPort, rec: reg[n] } : null) }), requestAuthed: (req) => { authSaw = String(req.headers.cookie || ''); return authSaw.includes(TOK); } });
    const a = express(); a.use('/svc', pmx.handler);
    const s = http.createServer(a); s.on('upgrade', (req, socket, head) => pmx.handleUpgrade(req, socket, head));
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const pt = s.address().port;
    seen.length = 0;
    const h = await fetch(`http://127.0.0.1:${pt}/svc/home/x`, { headers: { cookie: `${TOK}; site=1; other=2` } });
    await new Promise((resolve) => { const c = net.connect(pt, '127.0.0.1', () => c.write(`GET /svc/home/ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nCookie: ${TOK}; site=1\r\n\r\n`)); const t = setTimeout(() => { c.destroy(); resolve(); }, 2000); c.on('close', () => { clearTimeout(t); resolve(); }); c.on('error', () => { clearTimeout(t); resolve(); }); c.resume(); });
    await new Promise((r) => s.close(r));
    return { status: h.status, authSaw, http: seen.find((x) => !x.ws) || null, ws: seen.find((x) => x.ws) || null };
  };
  const g = await world(require(REPO + '/src/server/path-mounts.js'));
  ok(g.status === 200 && g.authSaw.includes(TOK) && !!g.http && g.http.cookie === 'site=1; other=2', 'B-9d93 U1: /svc forwards the service\'s own cookies and NOT the hub\'s sign-in — and the private mount\'s own auth read it first', { status: g.status, sent: g.http && g.http.cookie });
  ok(!!g.ws && g.ws.cookie === 'site=1', 'B-9d93 U1: /svc\'s SOCKET forwards the service\'s own cookie and NOT the hub\'s sign-in', { sent: g.ws && g.ws.cookie });
  const MUTU = mutantCopies('path-mounts-u1', REPO);
  const SRCP = fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8');
  const red = await world(MUTU.load('src/server/path-mounts.js', anchored(anchored(SRCP, "    require('../signin-table.js').dropSignIn(headers);   // B-9d93 U1 (主开发 r11743): the hub's own sign-in never rides to the service (read above)\n", '', 'the HTTP cut'), "Object.entries(require('../signin-table.js').dropSignIn({ ...req.headers }))", 'Object.entries(req.headers)', 'the socket cut'), 'no-cut'));
  ok(!!red.http && !!red.ws && red.http.cookie.includes(TOK) && red.ws.cookie.includes(TOK), 'RED CONTROL (the release\'s /svc, in a copy): the hub\'s sign-in rides to the service on both roads', { http: red.http && red.http.cookie, ws: red.ws && red.ws.cookie });
  await new Promise((r) => rec.close(r));
}

// ── B-9d93 U2 (主开发 r11743): NOTHING FROM ELSEWHERE LANDS AS THE HUB's — a service's cookie bearing the sign-in's name is dropped; every
// other one is kept under ITS OWN mount (Path under /svc/<name>, Domain removed), never the whole site ──
{
  const SET = ['vs_token=evil; Path=/', 'sess=1; Path=/', 'd=2; Domain=example.test; Path=/a', 'p=3; Path=/svc/home/x', 'n=4'];
  const svc = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/plain', 'set-cookie': SET }); res.end('svc'); });
  await new Promise((r) => svc.listen(0, '127.0.0.1', r));
  const answer = async (PM) => {
    const reg = { home: { pathMount: 'home', localPort: svc.address().port } };
    const pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: reg[n].localPort, rec: reg[n] } : null) }), requestAuthed: () => true });
    const a = express(); a.use('/svc', pmx.handler);
    const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const r = await fetch(`http://127.0.0.1:${s.address().port}/svc/home/`);
    await new Promise((x) => s.close(x));
    return r.headers.getSetCookie();
  };
  const g = await answer(require(REPO + '/src/server/path-mounts.js'));
  const GONE = (n) => `${n}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;   // r11905 F2: each name's root-path copy removed by the same answer
  ok(JSON.stringify(g) === JSON.stringify(['sess=1; Path=/svc/home', 'd=2; Path=/svc/home/a', 'p=3; Path=/svc/home/x', 'n=4; Path=/svc/home', GONE('sess'), GONE('d'), GONE('p'), GONE('n')]), 'B-9d93 U2: a service\'s cookies land under its own mount (Path under /svc/home, its Domain removed, its own mount path kept, a cookie without a Path given the mount\'s) and its vs_token never lands (r11905 F2: nor its root removal)', JSON.stringify(g));
  // 主开发 r11748 (2): «/» or none becomes the mount's own address WITHOUT the closing slash — judged by the browsers' path-match
  // rule, RFC 6265 5.1.4 («the cookie-path and the request-path are identical», or a prefix of it whose last character is «/», or a
  // prefix followed in the request-path by «/»): the bare mount address and all under it carry it; a SIBLING mount never does
  const pathMatch = (req, cp) => req === cp || (req.startsWith(cp) && (cp.endsWith('/') || req[cp.length] === '/'));
  const sessPath = ((g.find((c) => /^sess=1;/.test(c)) || '').match(/; Path=([^;]+)/) || [])[1] || '';
  ok(pathMatch('/svc/home', sessPath) && pathMatch('/svc/home/', sessPath) && pathMatch('/svc/home/x/y', sessPath) && !pathMatch('/svc/home2', sessPath) && !pathMatch('/svc/home2/x', sessPath) && !pathMatch('/svc', sessPath) && !pathMatch('/', sessPath), 'B-9d93 U2: a service\'s whole-site cookie rides the bare mount address and all under it, and NEVER its sibling mount (home2) or the hub\'s own paths', sessPath);
  ok(!pathMatch('/svc/home', '/svc/home/') && pathMatch('/svc/home2', '/svc/home') === false && pathMatch('/svc/home2', '/svc/') === true, 'CONTROL (the judge itself): with the closing slash the bare mount address would carry none of it; the sibling is told apart only by the «/» rule — a path that stops at /svc/ would reach it', sessPath);
  const MUT2 = mutantCopies('path-mounts-u2', REPO);
  const red = await answer(MUT2.load('src/server/path-mounts.js', anchored(fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8'), "      if (h['set-cookie'] != null) h['set-cookie'] = mountCookies(h['set-cookie'], p.name);\n", '', 'the mount\'s cookies'), 'u2-no-mount'));
  ok(red.some((c) => /^vs_token=evil/.test(c)) && red.includes('sess=1; Path=/'), 'RED CONTROL (the release\'s /svc, in a copy): the service\'s vs_token lands, and its cookie covers the whole site', JSON.stringify(red));
  // its SOCKET answer: the head's cookies as HTTP's; every byte after the head as it came
  svc.on('upgrade', (req, socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: vs_token=evil; Path=/\r\nSet-Cookie: sess=1; Path=/\r\n\r\nTAIL'); socket.end(); });
  const wsAnswer = async (PM) => {
    const reg = { home: { pathMount: 'home', localPort: svc.address().port } };
    const pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: reg[n].localPort, rec: reg[n] } : null) }), requestAuthed: () => true });
    const s = http.createServer(); s.on('upgrade', (req, socket, head) => pmx.handleUpgrade(req, socket, head));
    await new Promise((r) => s.listen(0, '127.0.0.1', r)); const pt = s.address().port;
    const got = await new Promise((resolve) => { let d = ''; const c = net.connect(pt, '127.0.0.1', () => c.write('GET /svc/home/ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, 2000); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); });
    await new Promise((r) => s.close(r));
    return got;
  };
  const ws = await wsAnswer(require(REPO + '/src/server/path-mounts.js'));
  ok(ws === `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: sess=1; Path=/svc/home\r\nSet-Cookie: ${GONE('sess')}\r\n\r\nTAIL`, 'B-9d93 U2: /svc\'s SOCKET answer sets the service\'s cookie under its own mount and never its vs_token — the bytes after the head as they came', JSON.stringify(ws));
  const wsRed = await wsAnswer(MUT2.load('src/server/path-mounts.js', anchored(fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8'), "      socket.pipe(up);\n      headThrough(up, socket,", "      socket.pipe(up).pipe(socket); (() => 0)(up, socket,", 'the socket answer\'s cookies'), 'u2-no-head'));
  ok(/\r\nSet-Cookie: vs_token=evil; Path=\/\r\n/.test(wsRed) && /\r\nSet-Cookie: sess=1; Path=\/\r\n/.test(wsRed), 'RED CONTROL (the release\'s raw socket pipe, in a copy): the service\'s socket answer lands vs_token and a whole-site cookie on the hub', JSON.stringify(wsRed));
  await new Promise((r) => svc.close(r));
}

// ── THE ADDRESS IS THE HUB'S, A SERVICE HAS ITS MOUNT (the refactor, line C): the reach it names for a worker it installs (Service-Worker-Allowed) is its mount's, as its
// cookies are; what acts on a whole address (WHOLE below) is left out of its answer, on both roads. Its other lines pass as they came ──
{
  const WHOLE = { 'clear-site-data': '"*"', 'strict-transport-security': 'max-age=31536000; includeSubDomains', 'alt-svc': 'h3=":443"; ma=86400', nel: '{"report_to":"x","max_age":1}', 'report-to': '{"group":"x","max_age":1,"endpoints":[{"url":"https://elsewhere.example"}]}', 'reporting-endpoints': 'x="https://elsewhere.example"',
    'secure-session-registration': '(ES256);path="/start";challenge="c"', 'sec-session-registration': '(ES256);path="/start"', 'set-login': 'logged-out', 'accept-ch': 'Sec-CH-UA-Model', 'critical-ch': 'Sec-CH-UA-Model', 'origin-agent-cluster': '?0' };
  const OWN = { 'x-of-its-own': 'kept', 'content-security-policy': "default-src 'self'; report-to x", 'x-report-to': 'kept too' }; let says = '/';
  const svc = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/javascript', ...OWN, ...WHOLE, ...(says === null ? {} : { 'service-worker-allowed': says }) }); res.end('// a worker'); });
  svc.on('upgrade', (req, socket) => { socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n${Object.entries(WHOLE).map(([k, v]) => `${k.replace(/^./, (c) => c.toUpperCase())}: ${v}\r\n`).join('')}Alt-Svc: h3=":8443";\r\n ma=60\nNel: {}\rX-Of-Its-Own: kept\r\n\r\nNEL: of its own bytes\r\n`); socket.end(); });
  await new Promise((r) => svc.listen(0, '127.0.0.1', r));
  const world = async (PM, run) => {
    const rec = { pathMount: 'home', localPort: svc.address().port }, pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (n === 'home' ? { localPort: rec.localPort, rec } : null) }), requestAuthed: () => true });
    const a = express(); a.use('/svc', pmx.handler); const s = http.createServer(a); s.on('upgrade', (req, socket, head) => pmx.handleUpgrade(req, socket, head)); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    try { return await run(s.address().port); } finally { await new Promise((x) => s.close(x)); }
  };
  const ask = async (port) => { const r = await fetch(`http://127.0.0.1:${port}/svc/home/static/worker.js`); await r.text(); return r.headers; };
  const reach = (PM) => world(PM, async (port) => { const out = []; for (const word of ['/', '/app/', '../../', `http://127.0.0.1:${port}/`, '/svc/other/', null]) { says = word; const h = await ask(port); out.push([h.get('service-worker-allowed'), h.get('x-of-its-own')].join()); } return out; });
  const whole = (PM) => world(PM, async (port) => { const h = await ask(port); return { came: Object.keys(WHOLE).filter((n) => h.get(n) !== null), own: Object.entries(OWN).every(([k, v]) => h.get(k) === v) }; });
  const head = (PM) => world(PM, (port) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write('GET /svc/home/ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, 2000); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); }));
  const PMSRC = fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8'), MUT3 = mutantCopies('path-mounts-address', REPO), REAL = require(REPO + '/src/server/path-mounts.js');
  const got = await reach(REAL);
  ok(JSON.stringify(got) === JSON.stringify([...Array(5).fill('/svc/home/,kept'), ',kept']), 'a mounted service\'s worker reaches its own mount at most, whatever the service names: «/», a path, a way up, a whole address, another mount; none named, none added', JSON.stringify(got));
  const red = await reach(MUT3.load('src/server/path-mounts.js', anchored(PMSRC, "h['service-worker-allowed'] = reachOf(p.name);", ';', 'the worker\'s reach'), 'no-worker-reach'));
  ok(red[0] === '/,kept' && red[4] === '/svc/other/,kept', 'RED (that line out, in a copy): the reach the service names is handed on', JSON.stringify(red));
  const w = await whole(REAL), ws = await head(REAL);
  ok(w.came.length === 0 && w.own, `what acts on the whole address is left out of a service's answer: ${Object.keys(WHOLE).join(', ')}; its other lines pass, its own content policy among them`, JSON.stringify(w));
  ok(ws === 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nX-Of-Its-Own: kept\r\n\r\nNEL: of its own bytes\r\n', '…and out of its socket\'s head, a line that goes on over the next one whole; every byte behind the head as it came', JSON.stringify(ws));
  {   // a plain answer that comes by the socket's road: a front that puts «Upgrade» on every request makes it so
    const svcU = http.createServer(() => { }); svcU.on('upgrade', (req, socket) => { socket.write(`HTTP/1.1 200 OK\r\nContent-Type: text/javascript\r\nservice-Worker-allowed: /\r\nX-Of-Its-Own: kept\r\nService-Worker-Allowed:\r\n /svc/other/\r\nX-Service-Worker-Allowed: /\r\nContent-Length: 27\r\n\r\nService-Worker-Allowed: /\r\n`); socket.end(); }); await new Promise((r) => svcU.listen(0, '127.0.0.1', r));
    const byU = async (PM) => { const rec = { pathMount: 'home', localPort: svcU.address().port }, pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (n === 'home' ? { localPort: rec.localPort, rec } : null) }), requestAuthed: () => true }), s = http.createServer(); s.on('upgrade', (req, socket, h0) => pmx.handleUpgrade(req, socket, h0)); await new Promise((r) => s.listen(0, '127.0.0.1', r));
      try { return await new Promise((resolve) => { let d = ''; const c = net.connect(s.address().port, '127.0.0.1', () => c.write('GET /svc/home/worker.js HTTP/1.1\r\nHost: x\r\nUpgrade: x\r\nConnection: Upgrade\r\n\r\n')); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, 2000); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => { }); }); } finally { await new Promise((x) => s.close(x)); } };
    const real = await byU(REAL), cutU = await byU(MUT3.load('src/server/path-mounts.js', anchored(PMSRC, ".replace(REACH_LINES, `$1: ${reachOf(p.name)}`)", '', 'the worker\'s reach, by the socket'), 'no-worker-reach-socket')), TAIL = 'X-Service-Worker-Allowed: /\r\nContent-Length: 27\r\n\r\nService-Worker-Allowed: /\r\n';
    ok(real === `HTTP/1.1 200 OK\r\nContent-Type: text/javascript\r\nservice-Worker-allowed: /svc/home/\r\nX-Of-Its-Own: kept\r\nService-Worker-Allowed: /svc/home/\r\n${TAIL}`, '…and its worker\'s reach by the socket\'s road too, each line of it, one that goes on over the next whole; a name that only ends like it and every byte behind the head as they came', JSON.stringify(real));
    ok(/^service-Worker-allowed: \/\r$/m.test(cutU), 'RED (that out of the socket\'s road, in a copy): the reach the service names is handed on there', JSON.stringify(cutU));
    await new Promise((r) => svcU.close(r));
  }
  for (const n of Object.keys(WHOLE)) {
    const M4 = MUT3.load('src/server/path-mounts.js', anchored(PMSRC, `'${n}'`, "'x-nobody'", `${n} in the list`), `address-${n}`), a = await whole(M4), b = await head(M4);
    ok(a.came.join() === n && new RegExp(`^${n}:`, 'im').test(b.split('\r\n\r\n')[0]), `RED (${n} out of the list, in a copy): the service says it for the hub's whole address, on both roads`, JSON.stringify([a.came, b.slice(0, 300)]));
  }
  await new Promise((r) => svc.close(r));
}

// ── r11905 (the joint unit's FOLLOW, record 3967): F1 the table asks the hub's own sign-in word in BOTH forms; F2 a root copy an
// older version let a service plant does not outlive the service's own word; F4 an attribute named as a browser names it; the
// round's tests on the mounted socket's head (in pieces, past its bound, an upstream that ends before it) and a sibling's Path ──
{
  const os = require('node:os');
  const TBL = require(REPO + '/src/signin-table.js');
  const DIRF = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-pmf-'));
  const GONE = (n) => `${n}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
  let answerSet = [], sockWrite = null;
  const seenF = [];
  const svcF = http.createServer((req, res) => { seenF.push(req.headers.cookie || ''); res.writeHead(200, { 'content-type': 'text/plain', ...(answerSet.length ? { 'set-cookie': answerSet } : {}) }); res.end('ok'); });
  svcF.on('upgrade', (req, socket) => { if (sockWrite) sockWrite(socket); else socket.end(); });
  const svcSockets = new Set(); svcF.on('connection', (c) => { svcSockets.add(c); c.on('close', () => svcSockets.delete(c)); });   // an upgraded or half-read socket is no idle connection: ended by hand before the close
  await new Promise((r) => svcF.listen(0, '127.0.0.1', r));
  const front = async (PM, fn) => {
    const reg = { home: { pathMount: 'home', localPort: svcF.address().port } };
    const pmx = PM.create({ getPortForwards: () => ({ pathMountTarget: (n) => (reg[n] ? { localPort: reg[n].localPort, rec: reg[n] } : null) }), requestAuthed: () => true });
    const a = express(); a.use('/svc', pmx.handler);
    const s = http.createServer(a); s.on('upgrade', (req, socket, head) => pmx.handleUpgrade(req, socket, head));
    await new Promise((r) => s.listen(0, '127.0.0.1', r));
    try { return await fn(s.address().port); } finally { await new Promise((r) => s.close(r)); }
  };
  /** one HTTP request through /svc: what the service was sent, what the browser is told to set */
  const road = (PM, { cookie = '', set = [] } = {}) => front(PM, async (pt) => { answerSet = set; seenF.length = 0; const r = await fetch(`http://127.0.0.1:${pt}/svc/home/`, { headers: cookie ? { cookie } : {} }); answerSet = []; return { sent: seenF[0] == null ? null : seenF[0], got: r.headers.getSetCookie() }; });
  /** one socket through /svc whose upstream writes `w(socket)`: every byte the browser's side got, and whether it closed */
  const sock = (PM, w) => front(PM, (pt) => new Promise((resolve) => { sockWrite = w; let d = ''; const c = net.connect(pt, '127.0.0.1', () => c.write('GET /svc/home/ws HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve({ d, closed: false }); }, 3000); c.on('close', () => { clearTimeout(t); resolve({ d, closed: true }); }); c.on('error', () => {}); })).finally(() => { sockWrite = null; });
  const PMR = require(REPO + '/src/server/path-mounts.js');
  const SRCPM = fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8');
  const MUTF = mutantCopies('sso-state-f1', REPO);

  // (F1) ONE QUESTION, THE HUB's OWN, IN BOTH FORMS — on the product's road: what /svc forwards and what its answer may set
  const quiet = (fn) => { const e = console.error, w0 = console.warn, l = console.log; console.error = console.warn = console.log = () => {}; try { return fn(); } finally { console.error = e; console.warn = w0; console.log = l; } };
  const clerkOn = () => ({ enabled: true, frontendApi: 'sso.example', emailAllowed: () => true, verifyToken: async () => ({ email: 'person@example.test' }) });
  const CK = 'vs_token=t; __session=s; clerk_active_context=c; site=1';
  const SETF = ['__session=planted; Path=/', 'site=2; Path=/'];
  let dn = 0;
  const plainForm = (A) => () => quiet(() => new A.Auth(fs.mkdirSync(path.join(DIRF, `p${++dn}`), { recursive: true }) || path.join(DIRF, `p${dn}`), { clerk: clerkOn() }));
  const pipedForm = (P) => () => quiet(() => new P.PipedAuth(fs.mkdirSync(path.join(DIRF, `q${++dn}`), { recursive: true }) || path.join(DIRF, `q${dn}`), { clerk: null, log: { log() {}, warn() {}, error() {} }, subscribe: (fn) => fn({ op: 'signin-state', sso: true, enabled: true, password: false }), revoke: () => {}, revokePending: () => false, revokeFloor: () => 0 }));
  const formRoad = async (make) => { TBL.useSsoState(null); make(); try { return await road(PMR, { cookie: CK, set: SETF }); } finally { TBL.useSsoState(null); } };
  const cutRight = (g) => g.sent === 'site=1' && !g.got.some((c) => /^__session=/.test(c)) && g.got[0] === 'site=2; Path=/svc/home';
  const AUTHM = require(REPO + '/src/auth.js'), PIPEDM = require(REPO + '/src/server/piped-auth.js');
  const gp = await formRoad(plainForm(AUTHM)), gq = await formRoad(pipedForm(PIPEDM));
  ok(cutRight(gp), 'r11905 F1: the PLAIN form signing in through single sign-on — /svc forwards no provider cookie (nor clerk_active_context) and lands none of its names, read through the hub\'s own Auth (no hand-set table)', JSON.stringify(gp));
  ok(cutRight(gq), 'r11905 F1: the PIPED form whose INTERFACE signs in through single sign-on (this process holds no provider object) — the same cut, by the hub\'s own word (PipedAuth.ssoEnabled)', JSON.stringify(gq));
  const AUTH_SRC = fs.readFileSync(REPO + '/src/auth.js', 'utf8'), PIPED_SRC = fs.readFileSync(REPO + '/src/server/piped-auth.js', 'utf8');
  const LINE = "    require('./signin-table.js').useSsoState(() => !!this.ssoEnabled);\n";
  const noLine = MUTF.load('src/auth.js', anchored(AUTH_SRC, LINE, '', 'the wiring'), 'f1-none');
  const gpRed = await formRoad(plainForm(noLine));
  ok(!cutRight(gpRed) && /__session=s/.test(String(gpRed.sent)), 'RED CONTROL (the wiring removed, in a copy): the plain form forwards the provider\'s session cookie — the leg reads the line', JSON.stringify(gpRed));
  const todayPath = MUTF.write('src/auth.js', anchored(AUTH_SRC, LINE, "    require('./signin-table.js').useSsoState(() => !!(this._clerk && this._clerk.enabled));\n", 'today\'s line'), 'f1-today');
  const pipedToday = MUTF.load('src/server/piped-auth.js', anchored(PIPED_SRC, "const { Auth } = require('../auth.js');", `const { Auth } = require(${JSON.stringify(todayPath)});`, 'its parent'), 'f1-today');
  const gqRed = await formRoad(pipedForm(pipedToday));
  ok(!cutRight(gqRed) && /__session=s/.test(String(gqRed.sent)), 'RED CONTROL (the joint unit\'s line — the process\'s own provider object — in a copy): the piped form whose interface signs in through single sign-on forwards the provider\'s session cookie', JSON.stringify(gqRed));
  // the provider's names on the MOUNTED SOCKET's answer too (its head)
  TBL.useSsoState(() => true);
  const wsSso = await sock(PMR, (socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: __session=planted; Path=/\r\nSet-Cookie: s=1; Path=/\r\n\r\nT'); socket.end(); });
  TBL.useSsoState(null);
  ok(!/__session/.test(wsSso.d) && wsSso.d.includes('Set-Cookie: s=1; Path=/svc/home\r\n'), 'r11905 (the round\'s tests): with single sign-on on, a mounted service\'s SOCKET answer lands no provider cookie — its own cookie under its mount', JSON.stringify(wsSso.d));

  // (F2) A SIGN-OUT AFTER THE UPDATE TRULY SIGNS OUT; A NEW SIGN-IN LEAVES ONE COPY, UNDER THE MOUNT — read by a browser's jar (RFC 6265
  // 5.3: a cookie is its name, domain and path; one host here; Max-Age=0 or a past Expires removes it), the root copy planted as an older
  // version let the service set it
  const jarApply = (jar, lines) => { for (const l of lines) { const [nv, ...attrs] = String(l).split(';').map((x) => x.trim()); const name = nv.slice(0, nv.indexOf('=')).trim(), value = nv.slice(nv.indexOf('=') + 1); let p = null, gone = false; for (const x of attrs) { const k = x.split('=')[0].trim().toLowerCase(), v = x.slice(x.indexOf('=') + 1).trim(); if (k === 'path') p = v.startsWith('/') ? v : null; if ((k === 'max-age' && Number(v) <= 0) || (k === 'expires' && Date.parse(v) < Date.now())) gone = true; } const key = `${name}|${p || '/svc'}`; if (gone) jar.delete(key); else jar.set(key, value); } return jar; };
  const walk = async (PM) => {
    const out = await road(PM, { set: ['sid=; Path=/; Max-Age=0'] });
    const afterOut = [...jarApply(new Map([['sid|/', 'old']]), out.got).keys()];
    const inn = await road(PM, { set: ['sid=new; Path=/', 'vs_ground=x; Path=/', 'vs_token=evil; Path=/'] });
    const afterIn = [...jarApply(new Map([['sid|/', 'old']]), inn.got).entries()].filter(([k]) => k.startsWith('sid|')).map(([k, v]) => `${k}=${v}`);   // the service's sid (its vs_ground under the mount aside)
    return { afterOut, afterIn, outLines: out.got, inLines: inn.got };
  };
  const wk = await walk(PMR);
  ok(wk.afterOut.length === 0 && wk.outLines.includes(GONE('sid')), 'r11905 F2: a sign-out pressed AFTER the update truly signs out — the service\'s delete reaches its mount AND the root copy an older version let it plant', JSON.stringify(wk));
  ok(JSON.stringify(wk.afterIn) === JSON.stringify(['sid|/svc/home=new']) && !wk.inLines.some((l) => /^vs_ground=; Path=\/;/.test(l) || /^vs_token=/.test(l)), 'r11905 F2: a new sign-in leaves ONE copy, under the mount — never a root removal of the hub\'s own vs_ground, never a sign-in\'s name', JSON.stringify(wk));
  const F2RED = MUTF.load('src/server/path-mounts.js', anchored(SRCPM, '  return [...kept, ...names.map(rootGone)];', '  return kept;', 'the root removal'), 'f2-none');
  const wkRed = await walk(F2RED);
  ok(wkRed.afterOut.includes('sid|/') && wkRed.afterIn.includes('sid|/=old'), 'RED CONTROL (the joint unit\'s rule, no root removal, in a copy): after the sign-out the root copy still signs the person in; after a new sign-in two copies ride', JSON.stringify(wkRed));

  // (F4) AN ATTRIBUTE IS NAMED AS A BROWSER NAMES IT — «Path =/» and «Domain =x»; the browser takes the LAST Path
  const lastPath = (l) => { let p = null; for (const x of String(l).split(';').slice(1)) if (x.split('=')[0].trim().toLowerCase() === 'path') p = x.slice(x.indexOf('=') + 1).trim(); return p; };
  const hasDomain = (l) => String(l).split(';').slice(1).some((x) => x.split('=')[0].trim().toLowerCase() === 'domain');
  const f4 = async (PM) => { const g = await road(PM, { set: ['a=1; Path=/svc/home/x; Path =/', 'b=2; Domain =example.test', 'c=3; Path=/svc/other'] }); return { a: g.got.find((l) => /^a=1;/.test(l)) || '', b: g.got.find((l) => /^b=2;/.test(l)) || '', c: g.got.find((l) => /^c=3;/.test(l)) || '' }; };
  const g4 = await f4(PMR);
  ok(lastPath(g4.a) === '/svc/home' && !hasDomain(g4.b) && lastPath(g4.b) === '/svc/home', 'r11905 F4: «Path =/» (a space before the equals sign) is a Path — the cookie\'s last Path stays under its mount; «Domain =x» is a Domain — removed', JSON.stringify(g4));
  ok(lastPath(g4.c) === '/svc/home/svc/other', 'r11905 (the round\'s tests): a service\'s Path naming a SIBLING mount goes under its own mount — never the sibling\'s', JSON.stringify(g4.c));
  const F4RED = MUTF.load('src/server/path-mounts.js', anchored(anchored(SRCPM, "attrName(x) !== 'domain'", "!/^domain=/i.test(x)", 'the Domain\'s name'), "if (i === 0 || attrName(x) !== 'path') return x;", 'if (i === 0 || !/^path=/i.test(x)) return x;', 'the Path\'s name'), 'f4-exact');
  const g4Red = await f4(F4RED);
  ok(lastPath(g4Red.a) === '/' && hasDomain(g4Red.b), 'RED CONTROL (the names matched by their exact spelling — the joint unit\'s rule, in a copy): «Path =/» puts the cookie at the root, «Domain =…» keeps its Domain', JSON.stringify(g4Red));
  // a FOLDED Set-Cookie line in a socket's head is read with its line (the table's head filter): the road, and the rule with its red
  const wsFold = await sock(PMR, (socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: vs_token=evil;\r\n Path=/\r\nSet-Cookie: s=1;\r\n\tPath=/\r\n\r\nT'); socket.end(); });
  ok(!/vs_token/.test(wsFold.d) && wsFold.d.includes('Set-Cookie: s=1; Path=/svc/home\r\n') && !/\r\n[ \t]/.test(wsFold.d.split('\r\n\r\n')[0]), 'r11905 F4: a folded Set-Cookie line in a mounted socket\'s head is read WITH its line — the sign-in\'s line gone whole, the service\'s kept under its mount, no continuation left loose', JSON.stringify(wsFold.d));
  const HEADF = 'HTTP/1.1 101 X\r\nSet-Cookie: vs_token=evil;\r\n Path=/\r\nA: 1\r\n\r\n';
  const unfoldOk = (T) => T.headCookies(HEADF, T.setCookiesWithoutSignIn) === 'HTTP/1.1 101 X\r\nA: 1\r\n\r\n';
  const TREDF = MUTF.load('src/signin-table.js', anchored(fs.readFileSync(REPO + '/src/signin-table.js', 'utf8'), "  const lines = String(head).split(/\\r\\n|\\r|\\n/).reduce((acc, l) => { if (acc.length > 1 && /^[ \\t]/.test(l) && acc[acc.length - 1] !== '') acc[acc.length - 1] += ' ' + l.trim(); else acc.push(l); return acc; }, []);", "  const lines = String(head).split(/\\r\\n|\\r|\\n/);", 'the unfolding'), 'f4-fold');
  ok(unfoldOk(TBL) && !unfoldOk(TREDF), 'r11905 F4: the head filter unfolds a continuation into its line — RED (the joint unit\'s split by line, in a copy): the continuation « Path=/» is left as a line of its own after the cut', JSON.stringify(TREDF.headCookies(HEADF, TREDF.setCookiesWithoutSignIn)));

  // the round's tests: THE MOUNTED SOCKET's HEAD — in pieces (read whole first); past its bound (64 KiB: both ends closed, nothing
  // passed); an upstream that ends before its head (the browser's side ends with nothing: at the release those half-head bytes were
  // passed on — a person's page sees its socket fail either way, now with no partial answer)
  const pieces = await sock(PMR, (socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: web'); setTimeout(() => socket.write('socket\r\nConnection: Upgrade\r\nSet-Cookie: vs_token=evil; Path=/\r\nSet-Cook'), 30); setTimeout(() => { socket.write('ie: s=1; Path=/\r\n\r\nTAIL'); socket.end(); }, 60); });
  ok(pieces.d === `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: s=1; Path=/svc/home\r\nSet-Cookie: ${GONE('s')}\r\n\r\nTAIL`, 'the round\'s tests: a mounted socket\'s head that arrives IN PIECES is read whole first, then put through the rule — the bytes after it as they came', JSON.stringify(pieces.d));
  const past = await sock(PMR, (socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nX-Pad: ' + 'x'.repeat(70 * 1024)); });
  ok(past.closed && past.d === '', 'the round\'s tests: a head PAST its bound (64 KiB with no end) — both ends closed, nothing passed to the browser', JSON.stringify({ closed: past.closed, n: past.d.length }));
  const early = await sock(PMR, (socket) => { socket.end('HTTP/1.1 101 Switching Protocols\r\nSet-Cookie: vs_token=evil'); });
  ok(early.closed && early.d === '', 'the round\'s tests: an upstream that ENDS before its head — the browser\'s side ends with nothing (no half head, no unfiltered cookie)', JSON.stringify({ closed: early.closed, d: early.d }));
  // ── r12041 (record 3967's SECOND follow): (M) A «__Host-» COOKIE STAYS AT THE ROOT, AS AT THE RELEASE — a browser takes that prefix only
  // at Path=/; the smalls: a lone line feed ends a socket head's line and the head itself; a line with an empty name is dropped ──
  const HOSTSET = ['__Host-csrf=t; Path=/; Secure; HttpOnly; Domain=example.test', 'sid=1; Path=/'];
  const hostLine = (g) => g.got.find((l) => /^__Host-csrf=t;/.test(l)) || '';
  const gh = await road(PMR, { set: HOSTSET });
  ok(hostLine(gh) === '__Host-csrf=t; Path=/; Secure; HttpOnly' && !gh.got.some((l) => /^__Host-csrf=;/.test(l)) && gh.got.includes('sid=1; Path=/svc/home') && gh.got.includes(GONE('sid')), 'r12041 (M): a service\'s «__Host-» cookie passes as it came, its Domain removed, and NO root removal of its name — at the root as at the release (a browser takes that prefix nowhere else); an ordinary name beside it is still confined and its root copy removed', JSON.stringify(gh.got));
  const HRED = MUTF.load('src/server/path-mounts.js', anchored(SRCPM, 'const hostOnly = (n) => /^__host-/i.test(String(n).trim());', 'const hostOnly = () => false;', 'the host prefix'), 'm-host');
  const ghRed = await road(HRED, { set: HOSTSET });
  ok(lastPath(hostLine(ghRed)) === '/svc/home' && ghRed.got.some((l) => /^__Host-csrf=; Path=\/;/.test(l)), 'RED CONTROL (the first follow\'s rule, in a copy): the «__Host-» line goes under the mount — a browser refuses it in silence — and its root copy is removed in the same answer', JSON.stringify(ghRed.got));
  // a LONE line feed: inside a head that ends with CRLF (the cookie reader), and as the head's own end (the head reader)
  const wsLf = await sock(PMR, (socket) => { socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\nSet-Cookie: vs_token=evil; Path=/\r\nSet-Cookie: s=1; Path=/\r\n\r\nT'); socket.end(); });
  ok(!/vs_token/.test(wsLf.d) && wsLf.d.includes('Set-Cookie: s=1; Path=/svc/home\r\n') && wsLf.d.endsWith('\r\n\r\nT'), 'r12041: a Set-Cookie line after a LONE line feed in a mounted socket\'s head is a line the rule reads — the sign-in\'s line gone, the service\'s under its mount', JSON.stringify(wsLf.d));
  const TBL_SRC = fs.readFileSync(REPO + '/src/signin-table.js', 'utf8');
  const HEADL = 'HTTP/1.1 101 X\nSet-Cookie: vs_token=e; Path=/\r\nA: 1\r\n\r\n';
  const HEADC = 'HTTP/1.1 101 X\rSet-Cookie: vs_token=e; Path=/\r\nA: 1\r\n\r\n';   // r12043: a lone carriage return (the superset)
  const endsOk = (T, H) => T.headCookies(H, T.setCookiesWithoutSignIn) === 'HTTP/1.1 101 X\r\nA: 1\r\n\r\n';
  const lfOk = (T) => endsOk(T, HEADL);
  const SPLIT = 'String(head).split(/\\r\\n|\\r|\\n/)';
  const TREDL = MUTF.load('src/signin-table.js', anchored(TBL_SRC, SPLIT, "String(head).split('\\r\\n')", 'the line ends'), 'lf-split');
  ok(lfOk(TBL) && !lfOk(TREDL), 'r12041: the head filter ends a line at a lone line feed as at CRLF — RED (the two-byte end only, in a copy): the sign-in\'s line hides inside the status line and passes', JSON.stringify(TREDL.headCookies(HEADL, TREDL.setCookiesWithoutSignIn)));
  const TREDC = MUTF.load('src/signin-table.js', anchored(TBL_SRC, SPLIT, 'String(head).split(/\\r?\\n/)', 'the lone carriage return'), 'cr-split');
  ok(endsOk(TBL, HEADC) && !endsOk(TREDC, HEADC) && !endsOk(TREDL, HEADC), 'r12043: a lone carriage return ends a head\'s line for the rule too (the superset: whether a browser reads it so is not established) — RED (the line feed\'s split alone, and the two-byte end only, in copies): the sign-in\'s line rides inside the status line', JSON.stringify(TREDC.headCookies(HEADC, TREDC.setCookiesWithoutSignIn)));
  const LFHEAD = 'HTTP/1.1 101 Switching Protocols\nUpgrade: websocket\nConnection: Upgrade\nSet-Cookie: vs_token=evil; Path=/\nSet-Cookie: s=1; Path=/\n\nT';
  const wsLfEnd = await sock(PMR, (socket) => { socket.write(LFHEAD); socket.end(); });
  ok(wsLfEnd.d === `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: s=1; Path=/svc/home\r\nSet-Cookie: ${GONE('s')}\r\n\r\nT`, 'r12041: a head that ENDS with lone line feeds (a blank line as a browser reads one) is read whole, put through the rule and passed — as a service with such a head worked at the release', JSON.stringify(wsLfEnd.d));
  const HTRED = MUTF.load('src/server/path-mounts.js', anchored(SRCPM, 'm = /\\r?\\n\\r?\\n/.exec(s);', 'm = /\\r\\n\\r\\n/.exec(s);', 'the head\'s end'), 'lf-end');
  const wsLfRed = await sock(HTRED, (socket) => { socket.write(LFHEAD); socket.end(); });
  ok(wsLfRed.d === '', 'RED CONTROL (the head\'s end at CRLF CRLF only, in a copy): that head is never read whole — the browser\'s side gets nothing', JSON.stringify({ closed: wsLfRed.closed, d: wsLfRed.d }));
  // a line with an EMPTY name: dropped by the table on both roads; no root removal is built from its text
  const EMPTY = ['=vs_token=x; Path=/', ' =y; Path=/', 'novalue; Path=/', 'a=1; Path=/'];
  const ge = await road(PMR, { set: EMPTY });
  ok(JSON.stringify(ge.got) === JSON.stringify(['a=1; Path=/svc/home', GONE('a')]), 'r12041: a Set-Cookie line with an EMPTY name (nothing before «=», or no «=» at all — a browser keeps its text as a nameless cookie that can read as another name) is dropped; no root removal is built from its text', JSON.stringify(ge.got));
  const TREDE = MUTF.load('src/signin-table.js', anchored(TBL_SRC, "  return [].concat(lines == null ? [] : lines).filter((l) => { const nv = String(l).split(';')[0], i = nv.indexOf('='); return i > 0 && nv.slice(0, i).trim() !== '' && !isSignInName(nv.slice(0, i)); });", "  return [].concat(lines == null ? [] : lines).filter((l) => !isSignInName(String(l).split(';')[0].split('=')[0]));", 'the empty name'), 'empty-name');
  ok(JSON.stringify(TBL.setCookiesWithoutSignIn(EMPTY)) === JSON.stringify(['a=1; Path=/']) && TREDE.setCookiesWithoutSignIn(EMPTY).length === 4, 'r12041: the table drops the empty-named lines — RED (the first follow\'s filter, in a copy): all four lines pass', JSON.stringify(TREDE.setCookiesWithoutSignIn(EMPTY)));
  for (const c of svcSockets) c.destroy();
  await Promise.race([new Promise((r) => svcF.close(r)), sleep(2000)]);   // never a hung close (the gate's timeout read this block's end as rc 124 once)
  fs.rmSync(DIRF, { recursive: true, force: true });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
