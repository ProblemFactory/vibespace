#!/usr/bin/env node
// test-login-sockets — B-2c22 U1's CURE (主开发 r9862, laws L1–L7): A REVOKED LOGIN HOLDS NO LIVE CONNECTION. In this process, on
// loopback: the ONE module (src/login-sockets.js) over stand-in sockets, then the REAL src/auth.js (its own routes and middleware), the
// REAL src/server/path-mounts.js and the REAL src/server/vault-hooks.js over the REAL vault engine, behind an upgrade handler that does
// what the hub's dispatcher does for /ws and /svc (the census at the end pins the hub's own lines). Every judgement is by ORDER or by an
// event: a socket ENDED = its close event came; a socket that STAYS = an echo comes back over it after the act (a revoke destroys in the
// act's own turn, so a socket it ended can never answer later). Each law has its RED: a copy of the product with the law's line cut.
//   L1 the dispatcher keeps a page road's raw socket under the login its cookie names, in the judge's turn; no second read of the login
//   L2 every revoke ends that login's sockets: a sign-out (both tabs of it), a changed word, a vault lock, an imported sign-in, a
//      removal under single sign-on — the lock's own /ws close (4401) still comes first (the CONTROL)
//   L3 THE CHANGER's OWN PAGE STAYS: its sockets move to its fresh login, so that login's later sign-out ends them
//   L4 sign-in turned OFF ends nothing
//   L5 never kept: a PUBLIC mount's socket, a head that carries a bearer, a device's dial (the census)
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const express = require(path.join(REPO, 'node_modules/express'));
const { WebSocket, WebSocketServer } = require(path.join(REPO, 'node_modules/ws'));
const LS = require(path.join(REPO, 'src/login-sockets.js'));
const { TOKEN_COOKIE } = require(path.join(REPO, 'src/auth.js'));
const HOST = '127.0.0.1', WORD = 'login sockets suite word one', WORD2 = 'login sockets suite word two';
const quiet = { log() { }, warn() { }, error() { } };
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 700) : '')); } };
const BOUND_MS = 5000;   // the outer guard of every wait below: an event, or this
const within = (p, ms = BOUND_MS) => { let t = null; return Promise.race([p, new Promise((r) => { t = setTimeout(() => r('the bound'), ms); })]).finally(() => clearTimeout(t)); };
const M = mutantCopies('login-sockets', REPO);
// a RED's copy: the product's text with ONE line cut (an anchor found any count but one is a red row of its own, never a silent copy)
function cut(rel, from, to, tag) {
  const text = fs.readFileSync(path.join(REPO, rel), 'utf8'), n = text.split(from).length - 1;
  if (n !== 1) ok(false, `ANCHOR (${rel}, ${tag}): found ${n} times, one meant — the copy is not the control it says`);
  return require(M.write(rel, text.replace(from, to), tag));
}

// ── the module alone, over stand-in sockets ──
{
  const fake = () => { const s = new EventEmitter(); s.destroyed = false; s.destroy = () => { if (s.destroyed) return; s.destroyed = true; s.emit('close'); }; return s; };
  const R = LS.create();
  const a1 = fake(), a2 = fake(), b1 = fake(), c1 = fake();
  for (const [s, d] of [[a1, 'A'], [a2, 'A'], [b1, 'B'], [c1, 'C']]) R.add(s, d);
  const one = R.revokeOne('A');
  ok(one === 2 && a1.destroyed && a2.destroyed && !b1.destroyed && !c1.destroyed && R.count() === 2 && R.count('A') === 0, 'the module: revokeOne ends every socket of that login (both of its tabs), and only those', { one, count: R.count() });
  const moved = R.rebind('B', 'B2'), ended = R.revokeAll('B2');
  ok(moved === 1 && ended === 1 && !b1.destroyed && c1.destroyed && R.count('B2') === 1 && R.count('B') === 0, 'the module: rebind moves a login\'s sockets to another; revokeAll spares only the login it is told to keep', { moved, ended });
  b1.destroy();
  ok(R.count() === 0, 'the module: a socket\'s own close drops it from the keep (after a rebind too)', R.count());
  const dead = fake(); dead.destroyed = true;
  ok(R.add(dead, 'D') === false && R.add(fake(), '') === false && R.count() === 0, 'the module: a destroyed socket, or one with no login, is never kept');
  const e1 = fake(); R.add(e1, 'E');
  ok(R.forgetAll() === 1 && !e1.destroyed && R.count() === 0 && R.revokeAll() === 0, 'the module: forgetAll stops keeping and ends nothing');
}

// ── a world: the real sign-in table, its routes, a /ws road and two /svc mounts (one private, one public) ──
const echoOn = (wss) => wss.on('connection', (c) => c.on('message', (d) => { try { c.send('echo:' + String(d)); } catch { } }));
async function world({ authMod = require(path.join(REPO, 'src/auth.js')), pmMod = require(path.join(REPO, 'src/server/path-mounts.js')), clerk = null } = {}) {
  const dataDir = scratch('login-sockets-auth'); fs.mkdirSync(dataDir, { recursive: true });
  const auth = new authMod.Auth(dataDir, { clerk });
  auth.setPassword(WORD);
  const app = express();
  auth.registerRoutes(app); app.use(auth.middleware());
  app.all(/.*/, (req, res) => res.json({ reached: true }));
  const svc = new WebSocketServer({ port: 0, host: HOST }); echoOn(svc);
  await new Promise((r) => svc.once('listening', r));
  const PM = pmMod.create({ getPortForwards: () => ({ pathMountTarget: (n) => (n === 'priv' ? { rec: { pathPublic: false }, localPort: svc.address().port } : n === 'pub' ? { rec: { pathPublic: true }, localPort: svc.address().port } : null) }), requestAuthed: (req) => auth.requestAuthed(req), holdSocket: (req, socket) => auth.holdSocket(req, socket) });
  const wss = new WebSocketServer({ noServer: true }); echoOn(wss);
  const srv = http.createServer(app);
  srv.on('upgrade', (req, socket, head) => {   // what the hub's dispatcher does for these two roads (server.js; the census below)
    const p = (req.url || '').split('?')[0];
    if (p === '/ws') {
      if (!auth.requestAuthed(req)) { socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n'); socket.destroy(); return; }
      auth.holdSocket(req, socket);
      wss.handleUpgrade(req, socket, head, (ws) => wss.emit('connection', ws, req));
    } else if (p.startsWith('/svc/')) PM.handleUpgrade(req, socket, head);
    else socket.destroy();
  });
  await new Promise((r) => srv.listen(0, HOST, r));
  const port = srv.address().port;
  const cookieOf = (tok) => `${TOKEN_COOKIE}=${tok}`;
  const made = [];
  const sock = (p, tok, headers = {}) => {
    const s = { opened: false, refused: null, ended: false, code: null }; made.push(s);
    s.ws = new WebSocket(`ws://${HOST}:${port}${p}`, { headers: { Cookie: cookieOf(tok), ...headers } });
    s.open = new Promise((r) => { s.ws.on('open', () => { s.opened = true; r(true); }); s.ws.on('unexpected-response', (q, res) => { s.refused = res.statusCode; try { res.resume(); } catch { } r(false); }); s.ws.on('error', () => r(false)); });
    s.closed = new Promise((r) => s.ws.on('close', (code) => { s.ended = true; s.code = code; r(code); }));
    return s;
  };
  const post = (p, tok, body = {}) => new Promise((resolve) => {
    const data = JSON.stringify(body);
    const q = http.request({ host: HOST, port, path: p, method: 'POST', headers: { Cookie: cookieOf(tok), 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } }, (r) => {
      r.resume(); r.on('end', () => { const set = [].concat(r.headers['set-cookie'] || []).map((x) => String(x).split(';')[0]).find((x) => x.startsWith(TOKEN_COOKIE + '=') && x.length > TOKEN_COOKIE.length + 1); resolve({ status: r.statusCode, fresh: set ? set.slice(TOKEN_COOKIE.length + 1) : null }); });
    });
    q.on('error', (e) => resolve({ status: 0, error: String(e && e.message) })); q.write(data); q.end();
  });
  const close = async () => { for (const s of made) { try { s.ws.terminate(); } catch { } } for (const c of wss.clients) { try { c.terminate(); } catch { } } for (const c of svc.clients) { try { c.terminate(); } catch { } } const shut = new Promise((r) => srv.close(r)); srv.closeAllConnections(); await shut; svc.close(); try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { } };
  return { auth, port, wss, sock, post, close, issue: (ua) => auth.issueToken(ua) };
}
// a socket that STAYS: an echo comes back over it now (after the act) — one the act ended cannot answer
async function answers(s, word) {
  if (!s.opened || s.ended) return false;
  const got = new Promise((r) => { const f = (d) => { if (String(d) === 'echo:' + word) { s.ws.off('message', f); r(true); } }; s.ws.on('message', f); });
  try { s.ws.send(word); } catch { return false; }
  return (await within(Promise.race([got, s.closed.then(() => false)]))) === true;
}
// a socket the act ENDED: the same round trip fails (its close comes instead) — settled by an event either way, never by waiting the bound
const gone = async (s, word) => s.opened && !(await answers(s, word));

// ── L2: A SIGN-OUT ends both tabs of that login; another login stays ──
async function signOutLeg(authMod) {
  const W = await world({ authMod });
  const A = W.issue('tab one and two'), B = W.issue('another login');
  const a1 = W.sock('/ws', A), a2 = W.sock('/ws', A), b1 = W.sock('/ws', B);
  const opened = (await Promise.all([a1.open, a2.open, b1.open])).every(Boolean);
  const kept = W.auth.sockets.count();
  const out = await W.post('/api/logout', A);
  const r = { opened, kept, out: out.status, a1Ended: await gone(a1, 'a1-after-the-sign-out'), a2Ended: await gone(a2, 'a2-after-the-sign-out'), bAnswers: await answers(b1, 'b-after-the-sign-out') };
  await W.close();
  return r;
}
{
  const g = await signOutLeg();
  ok(g.opened && g.kept === 3 && g.out === 200 && g.a1Ended && g.a2Ended && g.bAnswers, 'L2 A SIGN-OUT: both tabs of that login END (the one that signed out and the other), another login\'s socket still answers', g);
  const r = await signOutLeg(cut('src/auth.js', "    if (d) this.sockets.revokeOne(d);", '', 'sign-out ends nothing'));
  ok(r.opened && r.out === 200 && !r.a2Ended && r.bAnswers, 'L2 RED «the sign-out ends nothing» (revokeToken\'s line cut): the second tab of a signed-out login stays open', r);
}

// ── L2 + L3: A CHANGED WORD ends the other logins; THE CHANGER's OWN PAGE STAYS, moved to its fresh login ──
async function changeLeg(authMod) {
  const W = await world({ authMod });
  const C = W.issue('the changer'), O = W.issue('the other device');
  const c1 = W.sock('/ws', C), c2 = W.sock('/ws', C), o1 = W.sock('/ws', O);
  const opened = (await Promise.all([c1.open, c2.open, o1.open])).every(Boolean);
  const ch = await W.post('/api/auth/set-password', C, { current: WORD, newPassword: WORD2 });
  const oEnded = await gone(o1, 'o1-after-the-change');
  const cStay = (await answers(c1, 'c1-after-the-change')) && (await answers(c2, 'c2-after-the-change'));
  const out = ch.fresh ? await W.post('/api/logout', ch.fresh) : { status: null };   // the fresh login signs out later
  const cEndedLater = (await gone(c1, 'c1-after-its-sign-out')) && (await gone(c2, 'c2-after-its-sign-out'));
  await W.close();
  return { opened, ch: ch.status, fresh: !!ch.fresh, oEnded, cStay, out: out.status, cEndedLater };
}
{
  const g = await changeLeg();
  ok(g.opened && g.ch === 200 && g.fresh && g.oEnded && g.cStay && g.out === 200 && g.cEndedLater, 'L2 + L3 A CHANGED WORD: the other device\'s socket ENDS; the changer\'s own two tabs STAY (they answer after the change) — moved to its fresh login, whose later sign-out ends them', g);
  const all = await changeLeg(cut('src/auth.js', "      this.revokeAllTokens(null, { keepSocketsOf: was });", "      this.revokeAllTokens();", 'a change that ends them all'));
  ok(all.ch === 200 && all.oEnded && !all.cStay, 'L3 RED «a change that ends them all» (the changer not spared): the changer\'s own page is thrown out with the rest', all);
  const dead = await changeLeg(cut('src/auth.js', "      if (was) this.sockets.rebind(tokenDigest(was), tokenDigest(token));", '', 'kept on a dead login'));
  ok(dead.ch === 200 && dead.cStay && dead.out === 200 && !dead.cEndedLater, 'L3 RED «kept on a dead login» (spared, never moved): the changer\'s sockets outlive the sign-out of its fresh login', dead);
}

// ── L2 THE LOCK (the CONTROL: its own /ws close still comes, with its code) + every other road of every login ends ──
{
  const W = await world();
  const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
  const { wireVaultHooks, SIGNED_OUT_CODE } = require(path.join(REPO, 'src/server/vault-hooks.js'));
  const vd = scratch('login-sockets-vault'); fs.mkdirSync(vd, { recursive: true });
  const v = VE.create({ dataDir: vd, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false });
  wireVaultHooks({ vault: v, auth: W.auth, wss: W.wss, log: quiet });
  const set = await v.setup('login sockets suite vault word', {});
  const A = W.issue('a page'), B = W.issue('another page');
  const p1 = W.sock('/ws', A), m1 = W.sock('/svc/priv/', B), u1 = W.sock('/svc/pub/', B);
  const opened = (await Promise.all([p1.open, m1.open, u1.open])).every(Boolean);
  v.lock('door');
  const r = { set: !!(set && set.ok), opened, pCode: await within(p1.closed), mEnded: await gone(m1, 'private-after-the-lock'), uAnswers: await answers(u1, 'public-after-the-lock'), kept: W.auth.sockets.count() };
  ok(r.set && r.opened && r.pCode === SIGNED_OUT_CODE, `L2 THE LOCK — CONTROL: the lock's own release still comes first, the page's /ws closed with ${SIGNED_OUT_CODE} (code read: ${r.pCode})`, r);
  ok(r.mEnded && r.uAnswers && r.kept === 0, 'L2 THE LOCK: a private mount\'s socket of another login ENDS with it; a PUBLIC mount\'s socket still answers (never kept: L5)', r);
  v.close(); await W.close(); try { fs.rmSync(vd, { recursive: true, force: true }); } catch { }
}

// ── L2 AN IMPORTED SIGN-IN, L2 / L4 A REMOVAL (with and without single sign-on) ──
async function removalLeg({ authMod, clerk = null, act }) {
  const W = await world({ authMod, clerk });
  const A = W.issue('a page');
  const a1 = W.sock('/ws', A);
  const opened = await a1.open;
  act(W.auth);
  const r = { opened, enabledAfter: W.auth.enabled, a1Answers: await answers(a1, 'after-the-act'), kept: W.auth.sockets.count() };
  await W.close();
  return r;
}
{
  const imp = await removalLeg({ act: (a) => a.importPasswordRecord(a.exportPasswordRecord()) });
  ok(imp.opened && !imp.a1Answers && imp.kept === 0, 'L2 AN IMPORTED SIGN-IN: every login ends, and every login\'s socket with it', imp);
  const off = await removalLeg({ act: (a) => a.removePassword() });
  ok(off.opened && off.enabledAfter === false && off.a1Answers && off.kept === 0, 'L4 SIGN-IN TURNED OFF ends nothing: the page\'s socket still answers (and is no login\'s any more: nothing kept)', off);
  const offR = await removalLeg({ authMod: cut('src/auth.js', "    if (this.enabled) this.sockets.revokeAll(); else this.sockets.forgetAll();", "    this.sockets.revokeAll();", 'a removal that ends all'), act: (a) => a.removePassword() });
  ok(offR.enabledAfter === false && !offR.a1Answers, 'L4 RED «a removal that ends all»: turning sign-in off drops every page for nothing', offR);
  const CLERK = { enabled: true, emailAllowed: () => true, verifyToken: async () => ({ email: 'o@example.test' }) };
  const sso = await removalLeg({ clerk: CLERK, act: (a) => a.removePassword() });
  ok(sso.opened && sso.enabledAfter === true && !sso.a1Answers && sso.kept === 0, 'L2 A REMOVAL UNDER SINGLE SIGN-ON (sign-in stays on, every login wiped): the page\'s socket ENDS', sso);
}

// ── L5: a PUBLIC mount and a head with a BEARER are never kept ──
async function survivorLeg({ authMod, pmMod }) {
  const W = await world({ authMod, pmMod });
  const A = W.issue('a page');
  const priv = W.sock('/svc/priv/', A), pub = W.sock('/svc/pub/', A), bear = W.sock('/ws', A, { Authorization: 'Bearer vsst_a-stand-in-agent-token' });
  const opened = (await Promise.all([priv.open, pub.open, bear.open])).every(Boolean);
  const out = await W.post('/api/logout', A);
  const r = { opened, out: out.status, privEnded: await gone(priv, 'private-after-the-sign-out'), pubAnswers: await answers(pub, 'public-after-the-sign-out'), bearAnswers: await answers(bear, 'bearer-after-the-sign-out') };
  await W.close();
  return r;
}
{
  const g = await survivorLeg({});
  ok(g.opened && g.out === 200 && g.privEnded && g.pubAnswers && g.bearAnswers, 'L5 a sign-out ends the PRIVATE mount\'s socket of that login; its PUBLIC mount\'s socket and a head that carries a bearer still answer', g);
  const pubR = await survivorLeg({ pmMod: cut('src/server/path-mounts.js', '    if (!t.rec?.pathPublic) holdSocket(req, socket);', '    holdSocket(req, socket);', 'a public mount kept') });
  ok(pubR.opened && !pubR.pubAnswers, 'L5 RED «a public mount kept»: the public mount\'s socket ends with the page\'s sign-out', pubR);
  const bearR = await survivorLeg({ authMod: cut('src/auth.js', "    if (/^Bearer\\s/i.test(String((req.headers && req.headers.authorization) || ''))) return false;\n", '', 'a bearer kept') });
  ok(bearR.opened && !bearR.bearAnswers, 'L5 RED «a bearer kept»: a head that carries a bearer ends with the cookie\'s sign-out', bearR);
}

// ── THE CENSUS (L1 / L5): the hub's own dispatcher keeps every PAGE road, in its judge's turn, and never a device's dial; the keep reads
//    the login nowhere a second time ──
function dispatcherCensus(serverText, authText, pmText) {
  const i0 = serverText.indexOf("hub.attachToServers('upgrade',"), i1 = serverText.indexOf("pathname === '/api/device-dial' || pathname === '/api/agentd-dial'", i0);
  const i2 = i1 < 0 ? -1 : serverText.indexOf('} else', i1 + 1);
  const pages = i0 < 0 || i1 < 0 ? '' : serverText.slice(i0, i1), dial = i1 < 0 || i2 < 0 ? '' : serverText.slice(i1, i2);
  const branch = (from, call) => { const a = pages.indexOf(from), b = a < 0 ? -1 : pages.indexOf(call, a); const h = a < 0 ? -1 : pages.indexOf('auth.holdSocket(req, socket);', a); return a >= 0 && b > a && h > a && h < b; };
  const roads = {
    ws: branch("if (pathname === '/ws') {", 'wss.handleUpgrade('),
    proxy: branch("pathname.startsWith('/proxy/')", 'unblocker.onUpgrade('),
    desktop: branch('desktopStream.upgradeId(pathname)) {', 'desktopStream.handleUpgrade('),
    browser: branch("pathname === '/api/browser/stream' && browserStream", 'browserStream.handleUpgrade('),
  };
  const svcWired = /require\('\.\/src\/server\/path-mounts\.js'\)\.create\(\{[^\n]*holdSocket: \(req, socket\) => auth\.holdSocket\(req, socket\)/.test(serverText);
  const pmOnce = pmText.split('holdSocket(req, socket)').length - 1 === 1 && /if \(!t\.rec\?\.pathPublic && !requestAuthed\(req\)\)[^\n]*\n\s*if \(!t\.rec\?\.pathPublic\) holdSocket\(req, socket\);/.test(pmText);
  const k0 = authText.indexOf('  holdSocket(req, socket) {'), k1 = k0 < 0 ? -1 : authText.indexOf('\n  }\n', k0);
  const keep = k0 < 0 || k1 < 0 ? '' : authText.slice(k0, k1);
  const noSecondRead = !!keep && !/checkToken|_login\(|loginAlive|requestAuthed/.test(keep);
  return { found: !!pages && !!dial, roads, dialNever: !!dial && !dial.includes('holdSocket'), svcWired, pmOnce, noSecondRead };
}
{
  const S = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), A = fs.readFileSync(path.join(REPO, 'src/auth.js'), 'utf8'), P = fs.readFileSync(path.join(REPO, 'src/server/path-mounts.js'), 'utf8');
  const c = dispatcherCensus(S, A, P);
  ok(c.found && Object.values(c.roads).every(Boolean) && c.dialNever && c.svcWired && c.pmOnce && c.noSecondRead, 'CENSUS (L1 / L5): server.js\'s dispatcher keeps /ws, /proxy/, the desktop and the browser streams before each handler, in the judge\'s turn; a private /svc mount through path-mounts\' one callback after its judge; never a device\'s dial; the keep reads no login a second time', c);
  const r1 = dispatcherCensus(S.replace("    auth.holdSocket(req, socket);\n    desktopStream.handleUpgrade(", '    desktopStream.handleUpgrade('), A, P);
  const r2 = dispatcherCensus(S.replace("      const { deviceId } = gate;", "      const { deviceId } = gate; auth.holdSocket(req, socket);"), A, P);
  ok(r1.roads.desktop === false && r2.dialNever === false, 'CENSUS RED: a dispatcher whose desktop road keeps nothing, and one that keeps a device\'s dial, are each named', { desktop: r1.roads.desktop, dialNever: r2.dialNever });
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
