#!/usr/bin/env node
// Path mounts (2.358.0): /svc/<name>/ reverse proxy — REAL http round trips
// against a live target: prefix strip, X-Forwarded-Prefix, Location rewrite,
// honest 404/502, no-trailing-slash canonical redirect, ws upgrade splice.
import { anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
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
  ok(pf.setPathMount('pf-a', 'myapp').pathMount === 'myapp', 'setPathMount stores a valid name');
  let threw = null; try { pf.setPathMount('pf-b', 'myapp'); } catch (e) { threw = e.message; }
  // lane-redact verify r8 ①: the owner is named by WHERE it points, never by its label (a service's label is a job's name,
  // and this refusal is toasted into every device's toast history — "Clear content…" cannot reach it)
  ok(gateOf(/already mounted by the forward of this machine:1234$/.test(threw || '')) && !/nightly digest/.test(threw || ''), 'duplicate name refused with the owner named by machine + port (never its label — a job\'s name)', threw);
  threw = null; try { pf.setPathMount('pf-b', 'Bad_Name'); } catch (e) { threw = e.message; }
  ok(verdictOf(/lowercase/.test(threw || '')), 'invalid name refused');
  ok(pf.setPathMount('pf-a', null).pathMount === null, 'unmount clears');
  ok(pf.pathMountTarget('myapp') === null, 'cleared mount resolves to null');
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
  ok(JSON.stringify(g) === JSON.stringify(['sess=1; Path=/svc/home', 'd=2; Path=/svc/home/a', 'p=3; Path=/svc/home/x', 'n=4; Path=/svc/home']), 'B-9d93 U2: a service\'s cookies land under its own mount (Path under /svc/home, its Domain removed, its own mount path kept, a cookie without a Path given the mount\'s) and its vs_token never lands', JSON.stringify(g));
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
  ok(ws === 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSet-Cookie: sess=1; Path=/svc/home\r\n\r\nTAIL', 'B-9d93 U2: /svc\'s SOCKET answer sets the service\'s cookie under its own mount and never its vs_token — the bytes after the head as they came', JSON.stringify(ws));
  const wsRed = await wsAnswer(MUT2.load('src/server/path-mounts.js', anchored(fs.readFileSync(REPO + '/src/server/path-mounts.js', 'utf8'), "      socket.pipe(up);\n      headThrough(up, socket,", "      socket.pipe(up).pipe(socket); (() => 0)(up, socket,", 'the socket answer\'s cookies'), 'u2-no-head'));
  ok(/\r\nSet-Cookie: vs_token=evil; Path=\/\r\n/.test(wsRed) && /\r\nSet-Cookie: sess=1; Path=\/\r\n/.test(wsRed), 'RED CONTROL (the release\'s raw socket pipe, in a copy): the service\'s socket answer lands vs_token and a whole-site cookie on the hub', JSON.stringify(wsRed));
  await new Promise((r) => svc.close(r));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
