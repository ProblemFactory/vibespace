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
