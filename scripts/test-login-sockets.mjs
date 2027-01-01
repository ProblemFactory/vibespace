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
// B-2c22 U2 (主开发 r10171): THE PIPED FORM, in this process — the REAL interface and its REAL table in front of the hub's REAL party on a
// real link, behind the REAL PipedAuth: each road of the interface TELLS the logins it ended and the hub ends exactly those (the
// changer moved, L3; sign-in off tells nothing, L4); (a) an interface that cannot tell is said ONCE, a hub too old for the line breaks
// nothing; (b) the line is judged before it acts; (c) a head stamped before its login ended is refused, both orders by ORDER, the
// remembered logins under their own ceiling (a small one through a seam); (d) THE END, both forms: nothing sent into the wait is read,
// what was written before goes out whole, the wait bounded; (e) the lock ends every kept socket; (f) the ended tab's probe reads 401.
// U2's FOLLOW (主开发 r10224): the end on a REAL websocket (a frame sent into the wait fires no message; RED paused and kept); the
// remembered logins' size ceiling; a table from disk told in as many lines as it takes; the removal under single sign-on; a line from
// a page ends nothing; said once across a re-join; the production wiring (the hub's port); the 4401 on a REAL channel socket short of credit.
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import crypto from 'node:crypto';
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
  for (const [s, d] of [[a1, 'A'], [a2, 'A'], [b1, 'B'], [c1, 'C']]) R.keep(s, d);
  const one = R.revokeOne('A');
  ok(one === 2 && a1.destroyed && a2.destroyed && !b1.destroyed && !c1.destroyed && R.count() === 2 && R.count('A') === 0, 'the module: revokeOne ends every socket of that login (both of its tabs), and only those', { one, count: R.count() });
  const moved = R.rebind('B', 'B2'), ended = R.revokeAll('B2');
  ok(moved === 1 && ended === 1 && !b1.destroyed && c1.destroyed && R.count('B2') === 1 && R.count('B') === 0, 'the module: rebind moves a login\'s sockets to another; revokeAll spares only the login it is told to keep', { moved, ended });
  b1.destroy();
  ok(R.count() === 0, 'the module: a socket\'s own close drops it from the keep (after a rebind too)', R.count());
  const dead = fake(); dead.destroyed = true;
  ok(R.keep(dead, 'D') === false && R.keep(fake(), '') === false && R.count() === 0, 'the module: a destroyed socket, or one with no login, is never kept');
  const e1 = fake(); R.keep(e1, 'E');
  ok(R.forgetAll() === 1 && !e1.destroyed && R.count() === 0 && R.revokeAll() === 0, 'the module: forgetAll stops keeping and ends nothing');
}

// ── a world: the real sign-in table, its routes, a /ws road and two /svc mounts (one private, one public) ──
const echoOn = (wss, seen = null) => wss.on('connection', (c, req) => {
  if (seen) seen.push(c);   // every service-side socket, kept by the suite: a closed one leaves wss.clients, never this list
  c.on('message', (d) => { if (!c.tag) c.tag = String(d); const big = /^big:(\d+)$/.exec(String(d)); try { c.send(big ? Buffer.alloc(Number(big[1])) : 'echo:' + String(d)); } catch { } });
  c.rawEnded = false; const raw = req && req.socket; if (raw) { raw.on('end', () => { c.rawEnded = true; }); raw.on('close', () => { c.rawEnded = true; }); }   // r10036 (b): the service's own side
});
async function world({ authMod = require(path.join(REPO, 'src/auth.js')), pmMod = require(path.join(REPO, 'src/server/path-mounts.js')), clerk = null } = {}) {
  const dataDir = scratch('login-sockets-auth'); fs.mkdirSync(dataDir, { recursive: true });
  const auth = new authMod.Auth(dataDir, { clerk });
  auth.setPassword(WORD);
  const app = express();
  auth.registerRoutes(app); app.use(auth.middleware());
  app.all(/.*/, (req, res) => res.json({ reached: true }));
  const svc = new WebSocketServer({ port: 0, host: HOST }), svcSeen = []; echoOn(svc, svcSeen);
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
  return { auth, port, wss, svc, sock, post, close, issue: (ua) => auth.issueToken(ua), svcSide: (tag) => svcSeen.find((c) => c.tag === tag) || null };
}
// ONE ROUND TRIP after the act, settled by an EVENT: 'echo' (it answered: it STAYS), 'closed' (its own close came: it ENDED), or «the
// bound» — which is neither: never read as ended (主开发 r10036 (c))
async function roundTrip(s, word) {
  if (!s.opened) return 'never opened';
  if (s.ended) return 'closed';
  const got = new Promise((r) => { const f = (d) => { if (String(d) === 'echo:' + word) { s.ws.off('message', f); r('echo'); } }; s.ws.on('message', f); });
  try { s.ws.send(word); } catch { /* a socket going: its close answers */ }
  return within(Promise.race([got, s.closed.then(() => 'closed')]));
}
const answers = async (s, word) => (await roundTrip(s, word)) === 'echo';
const gone = async (s, word) => (await roundTrip(s, word)) === 'closed';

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
  const dead = await changeLeg(cut('src/auth.js', "        if (was) { if (token) this.sockets.rebind(tokenDigest(was), tokenDigest(token)); else this.sockets.revokeOne(tokenDigest(was)); }", '', 'kept on a dead login'));
  ok(dead.ch === 200 && dead.cStay && dead.out === 200 && !dead.cEndedLater, 'L3 RED «kept on a dead login» (spared, never moved): the changer\'s sockets outlive the sign-out of its fresh login', dead);
  const noAll = await changeLeg(cut('src/auth.js', '    this.sockets.revokeAll(d || (keepSocketsOf ? tokenDigest(keepSocketsOf) : null));\n', '', 'the revoke-all ends nothing'));
  ok(noAll.ch === 200 && !noAll.oEnded, 'L2 RED «the revoke-all ends nothing» (revokeAllTokens\' socket line cut, 主开发 r10036 (d)): the other device\'s socket outlives the changed word', noAll);
}

// ── L2 THE LOCK (the CONTROL: its own /ws close still comes, with its code) + every other road of every login ends ──
async function lockLeg(hooksPath = path.join(REPO, 'src/server/vault-hooks.js')) {
  const W = await world();
  const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
  const { wireVaultHooks, SIGNED_OUT_CODE } = require(hooksPath);
  const vd = scratch('login-sockets-vault'); fs.mkdirSync(vd, { recursive: true });
  const v = VE.create({ dataDir: vd, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false });
  wireVaultHooks({ vault: v, auth: W.auth, wss: W.wss, log: quiet });
  const set = await v.setup('login sockets suite vault word', {});
  const A = W.issue('a page'), B = W.issue('another page');
  const p1 = W.sock('/ws', A), m1 = W.sock('/svc/priv/', B), u1 = W.sock('/svc/pub/', B);
  const opened = (await Promise.all([p1.open, m1.open, u1.open])).every(Boolean);
  v.lock('door');
  const r = { set: !!(set && set.ok), opened, pCode: await within(p1.closed), mEnded: await gone(m1, 'private-after-the-lock'), uAnswers: await answers(u1, 'public-after-the-lock'), kept: W.auth.sockets.count() };
  v.close(); await W.close(); try { fs.rmSync(vd, { recursive: true, force: true }); } catch { }
  return { ...r, code: SIGNED_OUT_CODE };
}
{
  const r = await lockLeg();
  ok(r.set && r.opened && r.pCode === r.code, `L2 THE LOCK — CONTROL: the lock's own release still comes first, the page's /ws closed with ${r.code} (code read: ${r.pCode})`, r);
  ok(r.mEnded && r.uAnswers && r.kept === 0, 'L2 THE LOCK: a private mount\'s socket of another login ENDS with it; a PUBLIC mount\'s socket still answers (never kept: L5)', r);
  const H = 'src/server/vault-hooks.js', hooks = fs.readFileSync(path.join(REPO, H), 'utf8');
  const CLOSE_LOOP = "      if (wss) for (const c of wss.clients) { try { c.close(SIGNED_OUT_CODE, 'signed out: the vault was locked'); } catch { } }\n", REVOKE = '      const n = auth.revokeAllTokens();\n';
  const swapped = hooks.includes(CLOSE_LOOP + REVOKE) ? hooks.replace(CLOSE_LOOP + REVOKE, REVOKE + CLOSE_LOOP) : (ok(false, `ANCHOR (${H}): the lock's close loop then its revoke, found 0 times — the copy is not the control it says`), hooks);
  const rr = await lockLeg(M.write(H, swapped, 'the lock ends before its close'));
  ok(rr.opened && rr.pCode !== rr.code, `L2 RED «the ends before the close code» (the lock's two lines in their old order, 主开发 r10036 (d)): the raw socket is ended before its release is written — the page reads ${rr.pCode}, not ${rr.code}`, rr);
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
  const offR = await removalLeg({ authMod: cut('src/auth.js', "    if (this.guarded) this.sockets.revokeAll(keepSocketsOf ? tokenDigest(keepSocketsOf) : null); else this.sockets.forgetAll();", "    this.sockets.revokeAll();", 'a removal that ends all'), act: (a) => a.removePassword() });
  ok(offR.enabledAfter === false && !offR.a1Answers, 'L4 RED «a removal that ends all»: turning sign-in off drops every page for nothing', offR);
  const CLERK = { enabled: true, emailAllowed: () => true, verifyToken: async () => ({ email: 'o@example.test' }) };
  const sso = await removalLeg({ clerk: CLERK, act: (a) => a.removePassword() });
  ok(sso.opened && sso.enabledAfter === true && !sso.a1Answers && sso.kept === 0, 'L2 A REMOVAL UNDER SINGLE SIGN-ON (sign-in stays on, every login wiped): the page\'s socket ENDS', sso);
  const impR = await removalLeg({ authMod: cut('src/auth.js', '    this.sockets.revokeAll();   // B-2c22 U1 (L2): an imported sign-in ends every login — and every login\'s live sockets\n', '', 'the import ends nothing'), act: (a) => a.importPasswordRecord(a.exportPasswordRecord()) });
  ok(impR.opened && impR.a1Answers, 'L2 RED «the import ends nothing» (importPasswordRecord\'s socket line cut, 主开发 r10036 (d)): the page\'s socket outlives an imported sign-in', impR);
  const ssoR = await removalLeg({ clerk: CLERK, authMod: cut('src/auth.js', '    if (this.guarded) this.sockets.revokeAll(keepSocketsOf ? tokenDigest(keepSocketsOf) : null); else this.sockets.forgetAll();', '    this.sockets.forgetAll();', 'a removal under single sign-on ends nothing'), act: (a) => a.removePassword() });
  ok(ssoR.opened && ssoR.enabledAfter === true && ssoR.a1Answers, 'L2 RED «a removal under single sign-on ends nothing» (主开发 r10036 (d)): every login wiped, the page\'s socket still answers', ssoR);
}

// ── L5: a PUBLIC mount is never kept. 主开发 r10036 (e): THE KEEP GOES BY WHAT ADMITTED THE SOCKET — a cookie-admitted head that also
//    carries a bearer's line is kept, and ends with the cookie's sign-out. (b): a private mount's SERVICE side ends with its client ──
async function survivorLeg({ authMod, pmMod }) {
  const W = await world({ authMod, pmMod });
  const A = W.issue('a page');
  const priv = W.sock('/svc/priv/', A), pub = W.sock('/svc/pub/', A), bear = W.sock('/ws', A, { Authorization: 'Bearer vsst_a-stand-in-agent-token' });
  const opened = (await Promise.all([priv.open, pub.open, bear.open])).every(Boolean);
  const tagged = (await answers(priv, 'tag-private')) && !!W.svcSide('tag-private');   // the service's side of the private mount, by its first word
  const out = await W.post('/api/logout', A);
  const r = { opened, tagged, out: out.status, privEnded: await gone(priv, 'private-after-the-sign-out'), pubAnswers: await answers(pub, 'public-after-the-sign-out'), bearEnded: await gone(bear, 'bearer-after-the-sign-out') };
  const side = W.svcSide('tag-private'); r.serviceSideEnded = !!side && side.rawEnded === true;   // read after the public round trip through the same service: ordered after the revoke's end
  await W.close();
  return r;
}
{
  const g = await survivorLeg({});
  ok(g.opened && g.tagged && g.out === 200 && g.privEnded && g.serviceSideEnded && g.pubAnswers && g.bearEnded, 'L5 a sign-out ends the PRIVATE mount\'s socket of that login AND the service\'s side of it (r10036 (b)); its PUBLIC mount\'s socket still answers; a cookie-admitted head that also carries a bearer\'s line ENDS with the cookie (r10036 (e))', g);
  const upR = await survivorLeg({ pmMod: cut('src/server/path-mounts.js', "    socket.on('close', left); if (/\\bwebsocket\\b/i.test(String(req.headers.upgrade || ''))) socket.once('end', left);", '', 'the upstream left open') });
  ok(upR.opened && upR.privEnded && !upR.serviceSideEnded, 'RED «the upstream left open» (path-mounts\' close line cut, r10036 (b)): the page\'s socket ended, but the service\'s side stays open', upR);
  const pubR = await survivorLeg({ pmMod: cut('src/server/path-mounts.js', '    if (!t.rec?.pathPublic) holdSocket(req, socket);', '    holdSocket(req, socket);', 'a public mount kept') });
  ok(pubR.opened && !pubR.pubAnswers, 'L5 RED «a public mount kept»: the public mount\'s socket ends with the page\'s sign-out', pubR);
  const bearR = await survivorLeg({ authMod: cut('src/auth.js', '    const t = Auth.cookieToken(req);\n    return t ? this.sockets.keep(socket, tokenDigest(t)) : false;', "    if (/^Bearer\\s/i.test(String((req.headers && req.headers.authorization) || ''))) return false;\n    const t = Auth.cookieToken(req);\n    return t ? this.sockets.keep(socket, tokenDigest(t)) : false;", 'kept by the header') });
  ok(bearR.opened && !bearR.bearEnded, 'RED «kept by the header, not by what admitted it» (the bearer exemption as it was, r10036 (e)): a cookie-admitted head with a bearer\'s line outlives the cookie\'s sign-out', bearR);
}

// ── THE CENSUS (L1 / L5; 主开发 r10036 (a)): EVERY branch of the hub's upgrade dispatcher, from its head to its last else, either keeps
//    its socket (auth.holdSocket) or is exempt BY NAME — so a new road that keeps nothing is red; the exempt ones keep nothing at the
//    dispatcher; the private mount is kept through path-mounts' one callback after its judge; the keep reads the login nowhere a second time ──
const EXEMPT = {
  "pathname.startsWith('/svc/')": "a mount: path-mounts keeps a PRIVATE one after its own judge (its callback), never a public one",
  "pathname === '/api/device-dial' || pathname === '/api/agentd-dial'": "a device's dial: no cookie, never kept (L5)",
  "pathname.startsWith('/sealed/')": "a sealed page's socket (B-9d93; 主开发 r12957): the pass is the credential, never the cookie, so no login names this socket; nothing of the hub's or the person's rides it (the sealed road relays a public site's own bytes); a NEW handshake ends with the pass, within a minute of sign-out; an OPEN socket lives until one of its ends closes it or the hub stops",
  else: 'no road: the socket is destroyed',
};
function dispatcherCensus(serverText, authText, pmText) {
  const i0 = serverText.indexOf("hub.attachToServers('upgrade',"), i1 = i0 < 0 ? -1 : serverText.indexOf('\n});', i0);
  const body = i0 < 0 || i1 < 0 ? '' : serverText.slice(i0, i1);
  const heads = [...body.matchAll(/^  (?:\} else )?if \((.+?)\) \{|^  \} else \{/gm)];
  const branches = heads.map((m, k) => {
    const text = body.slice(m.index, k + 1 < heads.length ? heads[k + 1].index : body.length), cond = m[1] || 'else';
    return { cond, keeps: text.includes('auth.holdSocket(req, socket)'), exempt: Object.prototype.hasOwnProperty.call(EXEMPT, cond) };
  });
  const missing = branches.filter((b) => !b.keeps && !b.exempt).map((b) => b.cond), exemptKeeping = branches.filter((b) => b.exempt && b.keeps).map((b) => b.cond);
  const svcWired = /require\('\.\/src\/server\/path-mounts\.js'\)\.create\(\{[^\n]*holdSocket: \(req, socket\) => auth\.holdSocket\(req, socket\)/.test(serverText);
  const pmOnce = pmText.split('holdSocket(req, socket)').length - 1 === 1 && /if \(!t\.rec\?\.pathPublic && !requestAuthed\(req\)\)[^\n]*\n\s*if \(!t\.rec\?\.pathPublic\) holdSocket\(req, socket\);/.test(pmText);
  const k0 = authText.indexOf('  holdSocket(req, socket) {'), k1 = k0 < 0 ? -1 : authText.indexOf('\n  }\n', k0);
  const keep = k0 < 0 || k1 < 0 ? '' : authText.slice(k0, k1);
  const noSecondRead = !!keep && !/checkToken|_login\(|loginAlive|requestAuthed/.test(keep);
  return { branches: branches.map((b) => `${b.cond}: ${b.keeps ? 'keeps' : b.exempt ? 'exempt' : 'NOTHING'}`), missing, exemptKeeping, svcWired, pmOnce, noSecondRead };
}
{
  const S = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), A = fs.readFileSync(path.join(REPO, 'src/auth.js'), 'utf8'), P = fs.readFileSync(path.join(REPO, 'src/server/path-mounts.js'), 'utf8');
  const c = dispatcherCensus(S, A, P);
  ok(c.branches.length >= 7 && c.missing.length === 0 && c.exemptKeeping.length === 0 && c.svcWired && c.pmOnce && c.noSecondRead, `CENSUS (L1 / L5, r10036 (a)): every one of the dispatcher's ${c.branches.length} branches keeps its socket in its judge's turn or is exempt by name (the mount, the device's dial, the sealed page's socket, the last else), and the exempt ones keep nothing there; a private mount kept through path-mounts' one callback after its judge; the keep reads no login a second time`, c);
  const sub = (from, to) => { const n = S.split(from).length - 1; if (n !== 1) ok(false, `ANCHOR (server.js): ${JSON.stringify(from).slice(0, 80)} found ${n} times, one meant — the census red is not the control it says`); return S.replace(from, to); };
  const r1 = dispatcherCensus(sub("  } else if (pathname.startsWith('/svc/')) {", "  } else if (pathname === '/api/a-new-road') {\n    newRoad.handleUpgrade(req, socket, head);\n  } else if (pathname.startsWith('/svc/')) {"), A, P);
  const r2 = dispatcherCensus(sub("    auth.holdSocket(req, socket);\n    desktopStream.handleUpgrade(", '    desktopStream.handleUpgrade('), A, P);
  const r3 = dispatcherCensus(sub("    const { deviceId } = gate;", "    const { deviceId } = gate; auth.holdSocket(req, socket);"), A, P);
  ok(JSON.stringify(r1.missing) === JSON.stringify(["pathname === '/api/a-new-road'"]) && r2.missing.includes('desktopStream.upgradeId(pathname)') && r3.exemptKeeping.includes("pathname === '/api/device-dial' || pathname === '/api/agentd-dial'"), 'CENSUS RED: a NEW fifth road that keeps nothing, a desktop road that keeps nothing, and a device\'s dial that is kept — each named by its branch', { r1: r1.missing, r2: r2.missing, r3: r3.exemptKeeping });
}

// ── B-2c22 U2 (主开发 r10171): THE PIPED FORM — the REAL interface (src/interface/index.js) over its REAL table
// (src/interface/signin.js) in front of the hub's REAL party (src/server/interface-party.js) on a real link, behind the REAL PipedAuth
// (src/server/piped-auth.js), in this process. Each page socket reaches the hub as a channel socket and is kept as the hub's dispatcher
// keeps it (the judge, auth.holdSocket, the road). A suite's seam may HOLD a head between the interface's stamp and the hub's judge
// (on its way): the head-in-flight legs are judged by ORDER, never a clock ──
const P_WORD = 'login sockets piped word one', P_WORD2 = 'login sockets piped word two';
const P_SAME = { 'sec-fetch-site': 'same-origin' };
const ssoStandIn = () => ({ enabled: true, frontendApi: 'sso.example', publishableKey: ['pk', 'test', 'c3NvLmV4YW1wbGUk'].join('_'),   /* r10224 (15): a token-shaped value is built at run time from pieces */ emailAllowed: () => true, verifyToken: async () => ({ email: 'a@example.test' }) });
const askP = (port, method, p, { headers = {}, body } = {}) => new Promise((resolve) => {
  const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
  const q = http.request({ host: HOST, port, method, path: p, agent: false, headers: { ...(data ? { 'content-type': 'application/json', 'content-length': data.length } : {}), ...headers } }, (r) => {
    r.resume(); r.on('end', () => { const t = [].concat(r.headers['set-cookie'] || []).map((x) => /^vs_token=([a-f0-9]+);/.exec(x)).find(Boolean); resolve({ status: r.statusCode, token: t ? t[1] : null }); });
  });
  q.on('error', (e) => resolve({ status: 0, error: e.code, token: null }));
  if (data) q.write(data); q.end();
});
const digestP = (tok) => crypto.createHash('sha256').update(String(tok)).digest('hex');
// a RED's copy with SEVERAL lines changed (each anchor found once, as cut())
function cutMany(rel, pairs, tag) {
  let text = fs.readFileSync(path.join(REPO, rel), 'utf8');
  for (const [from, to] of pairs) { const n = text.split(from).length - 1; if (n !== 1) ok(false, `ANCHOR (${rel}, ${tag}): found ${n} times, one meant — the copy is not the control it says`); text = text.replace(from, to); }
  return require(M.write(rel, text, tag));
}
async function pw({ siMod, ixMod, pMod, paMod, lsMod, endedKeepMs, endedMax, now, sso = false, preload = null } = {}) {
  const SI = siMod || require(path.join(REPO, 'src/interface/signin.js')), IX = ixMod || require(path.join(REPO, 'src/interface/index.js'));
  const P = pMod || require(path.join(REPO, 'src/server/interface-party.js')), PA = paMod || require(path.join(REPO, 'src/server/piped-auth.js'));
  const dir = scratch('login-sockets-piped'); fs.mkdirSync(dir, { recursive: true }); fs.chmodSync(dir, 0o700);   // the table's folder: this account's alone
  const said = [], lines = [];
  if (preload) preload(path.join(dir, 'auth.json'));   // a table read from disk (r10224 (6))
  const table = SI.create({ file: path.join(dir, 'auth.json'), log: quiet, clerkAuth: sso ? ssoStandIn() : null }); await table.load();
  const I = IX.create({ signin: table, log: quiet });
  const where = await I.listen(0, HOST);
  const link = path.join(dir, 'l.sock');
  const linkSrv = net.createServer((x) => I.attachLink(x)).listen(link); await new Promise((r) => linkSrv.once('listening', r));
  let stateFn = () => { }, party = null, hold = null;
  const auth = new PA.PipedAuth(dir, { subscribe: (fn) => { stateFn = fn; }, revoke: (why) => { try { party.mux.control({ op: 'signin-revoke-all', id: 1, why }); } catch { } }, revokePending: () => false, revokeFloor: () => 0, log: { log() { }, error() { }, warn: (x) => said.push(String(x)) }, endedKeepMs, endedMax, now });
  if (lsMod) auth.sockets = lsMod.create();   // a RED's copy of the keep (the end as it was)
  const app = express(); app.use(auth.middleware()); auth.registerRoutes(app); app.get('/api/home', (q, r) => r.json({ ok: true }));
  const hub = http.createServer(app), wss = new WebSocketServer({ noServer: true }); echoOn(wss);
  hub.on('upgrade', (req, socket, head) => {   // THE DISPATCHER's order, as server.js's: the judge, the keep, the road
    const go = () => { if (!auth.requestAuthed(req)) { try { socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); } catch { } return; } auth.holdSocket(req, socket); wss.handleUpgrade(req, socket, head, (c) => wss.emit('connection', c, req)); };
    if (hold) hold.push(go); else go();
  });
  const k = crypto.randomBytes(32).toString('hex'); I.admit({ party: 'hub', digest: digestP(k) });
  party = await P.join({ start: { party: 'hub', secret: k, link }, server: hub, onSignin: (m) => { lines.push(m); stateFn(m); }, log: quiet });
  const port = where.port;
  const first = sso || preload ? { status: 200 } : await askP(port, 'POST', '/api/auth/set-password', { headers: P_SAME, body: { newPassword: P_WORD } });
  const told = await within(new Promise((r) => { const t = setInterval(() => { if (auth.enabled === true && (sso || auth.passwordEnabled === true)) { clearInterval(t); r(true); } }, 5); }));
  const made = [];
  const sock = (tok) => {
    const s = { opened: false, refused: null, ended: false, code: null }; made.push(s);
    s.ws = new WebSocket(`ws://${HOST}:${port}/ws`, { headers: { Cookie: `vs_token=${tok}`, Origin: `http://${HOST}:${port}`, ...P_SAME } });
    s.open = new Promise((r) => { s.ws.on('open', () => { s.opened = true; r(true); }); s.ws.on('unexpected-response', (q, res) => { s.refused = res.statusCode; try { res.resume(); } catch { } r(false); }); s.ws.on('error', () => r(false)); });
    s.closed = new Promise((r) => s.ws.on('close', (code) => { s.ended = true; s.code = code; r(code); }));
    return s;
  };
  const close = async () => {
    for (const s of made) { try { s.ws.terminate(); } catch { } }
    try { party.mux.destroy(); } catch { } try { hub.close(); } catch { } try { wss.close(); } catch { }
    try { await I.close(); } catch { } try { linkSrv.close(); } catch { } try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  };
  return {
    port, auth, lines, said, sock, close, set: first.status === 200 && told === true,
    login: async (w = P_WORD) => (await askP(port, 'POST', '/api/login', { headers: P_SAME, body: { password: w } })).token,
    post: (p, tok, body = {}) => askP(port, 'POST', p, { headers: { ...P_SAME, cookie: `vs_token=${tok}` }, body }),
    home: async (tok) => (await askP(port, 'GET', '/api/home', { headers: { accept: 'application/json', cookie: `vs_token=${tok}` } })).status,
    holdHeads: () => { hold = []; }, heldHeads: () => (hold ? hold.length : 0), releaseHeads: () => { const h = hold || []; hold = null; for (const g of h) g(); return h.length; },
    hear: (m) => stateFn(m),   // a line as the link's interface side hands it (the party passes only that side's lines)
    wss, ssoLogin: async () => (await askP(port, 'POST', '/api/clerk-login', { headers: P_SAME, body: { token: 'good' } })).token,
    rejoin: async () => { party = await P.join({ start: { party: 'hub', secret: k, link }, server: hub, onSignin: (m) => { lines.push(m); stateFn(m); }, log: quiet }); },   // a second hello-ack: the interface re-attaches the party
    endedLines: () => lines.filter((m) => m && m.op === 'signin-ended'),
  };
}
const untilP = async (f) => within(new Promise((r) => { const t = setInterval(() => { if (f()) { clearInterval(t); r(true); } }, 2); }));

// U2-1 + U2-2 + (f): EACH ROAD OF THE INTERFACE TELLS THE LOGINS IT ENDED; THE HUB ENDS EXACTLY THOSE; the changer moves (L3)
async function pipedSignOut(opts = {}) {
  const W = await pw(opts);
  const A = await W.login(), B = await W.login();
  const a1 = W.sock(A), a2 = W.sock(A), b1 = W.sock(B);
  const opened = (await Promise.all([a1.open, a2.open, b1.open])).every(Boolean);
  const out = await W.post('/api/logout', A);   // the line goes on the link in the table's own turn, before the answer: every frame a socket sends after it is read after it
  const r = { set: W.set, opened, out: out.status, dA: digestP(A), a1Gone: await gone(a1, 'p-a1-after'), a2Gone: await gone(a2, 'p-a2-after'), bStays: await answers(b1, 'p-b1-after'), home: await W.home(A) };
  r.line = W.endedLines()[0] || null;
  await W.close(); return r;
}
{
  const s = await pipedSignOut();
  ok(s.set && s.opened && s.out === 200 && !!s.line && JSON.stringify(s.line.ended) === JSON.stringify([s.dA]) && !s.line.moved && s.a1Gone && s.a2Gone && s.bStays && s.home === 401,
    'U2 PIPED, A SIGN-OUT: the interface tells the hub the one login it ended ({op:\'signin-ended\', ended:[its digest]}); the hub ends both tabs of it and only those; the ended tab\'s own probe (GET /api/home, as src/lib/ws.js onclose asks) reads 401 — the person goes to the sign-in by U1\'s road (r10171 (f))', s);
  const silent = await pipedSignOut({ siMod: cut('src/interface/signin.js', ' tellEnded([l.d]); try { await save(); }', ' try { await save(); }', 'the sign-out tells nothing') });
  ok(silent.out === 200 && !silent.line && !silent.a2Gone && silent.bStays, 'U2 RED «the sign-out tells nothing» (the interface\'s line cut): the second tab of the signed-out login stays open — the harm of ⑤', silent);
  const deaf = await pipedSignOut({ paMod: cut('src/server/piped-auth.js', '      else if (m && m.op === \'signin-ended\') this.#endedLine(m);\n', '', 'the hub does not answer') });
  ok(deaf.out === 200 && !!deaf.line && !deaf.a2Gone, 'U2 RED «the hub does not answer» (its answer cut): told, and the tab still stays', deaf);
}
async function pipedChange(opts = {}) {
  const W = await pw(opts);
  const C = await W.login(), O = await W.login();
  const c1 = W.sock(C), o1 = W.sock(O);
  const opened = (await Promise.all([c1.open, o1.open])).every(Boolean);
  const ch = await W.post('/api/auth/set-password', C, { current: P_WORD, newPassword: P_WORD2 });
  const r = { opened, ch: ch.status, fresh: !!ch.token, dC: digestP(C), dO: digestP(O), dF: ch.token ? digestP(ch.token) : null, oGone: await gone(o1, 'p-o-after'), cStays: await answers(c1, 'p-c-after') };
  r.line = W.endedLines()[0] || null;
  const out = ch.token ? await W.post('/api/logout', ch.token) : { status: 0 };
  r.out = out.status; r.cLater = await gone(c1, 'p-c-after-its-sign-out');
  await W.close(); return r;
}
{
  const g = await pipedChange();
  ok(g.opened && g.ch === 200 && g.fresh && !!g.line && g.line.ended.includes(g.dO) && !g.line.ended.includes(g.dC) && !g.line.ended.includes(g.dF) && g.line.moved && g.line.moved.from === g.dC && g.line.moved.to === g.dF && g.oGone && g.cStays && g.out === 200 && g.cLater,
    'U2 PIPED, A CHANGED WORD: the line names every other login ended (the other device\'s among them, never the changer\'s old or fresh one) and the changer MOVED (from its old login to its fresh one); the other device\'s socket ends, the changer\'s stays (L3), and its fresh login\'s later sign-out ends it', g);
  const nomove = await pipedChange({ paMod: cut('src/server/piped-auth.js', '    if (m.moved) { this.sockets.rebind(m.moved.from, m.moved.to); this.#remember(m.moved.from, t); }', '', 'never moved') });
  ok(nomove.ch === 200 && nomove.cStays && !nomove.cLater, 'U2 RED «never moved» (the rebind cut): the changer\'s socket outlives the sign-out of its fresh login', nomove);
}
{   // the password removed with sign-in turned off: nothing is told and nothing ends (L4). Under single sign-on the same line tells every
    // password login ended (the code's one branch); its leg needs a single sign-on login first and is named, not built, in this piece
  const W = await pw();
  const A = await W.login(); const a1 = W.sock(A); const opened = await a1.open;
  const r0 = await W.post('/api/auth/set-password', A, { current: P_WORD, remove: true });
  const off = { opened, status: r0.status, stays: await answers(a1, 'p-rm-after'), lines: W.endedLines().length };
  await W.close();
  ok(off.opened && off.status === 200 && off.lines === 0 && off.stays, 'U2 PIPED, THE PASSWORD REMOVED WITH SIGN-IN TURNED OFF: nothing is told and nothing ends (L4, as the plain form)', off);
}

// (b) THE LINE IS JUDGED BEFORE IT ACTS: a line of noise and one over its bound end NOTHING, each said by name
async function pipedBadLines(paMod) {
  const W = await pw({ paMod });
  const A = await W.login(); const a1 = W.sock(A); const opened = await a1.open; const dA = digestP(A);
  W.hear({ op: 'signin-ended', ended: 'every login' });
  W.hear({ op: 'signin-ended', ended: [dA, ...Array.from({ length: 200 }, (_, i) => digestP('over-' + i))] });
  W.hear({ op: 'signin-ended', ended: [dA.toUpperCase()] });
  const r = { opened, stays: await answers(a1, 'p-bad-after'), said: W.said.filter((x) => /could not be read/.test(x)).length };
  await W.close(); return r;
}
{
  const b = await pipedBadLines();
  ok(b.opened && b.stays && b.said === 3, 'U2 (r10171 (b)) a line the hub cannot read ends NOTHING by a guess and is said by name: a list that is not a list, 201 logins in one line (the table holds at most 200), a digest not of the table\'s form', b);
  const blind = await pipedBadLines(cut('src/server/piped-auth.js', '    if (why) { this.#sayBad(why); return; }', '', 'the line not judged'));
  ok(!blind.stays, 'U2 RED «the line not judged»: the line over its bound acts — the login it names is ended by a line the hub should not have read', blind);
}

// (c) A HEAD ON ITS WAY: stamped before its login ended, judged after the hub heard it — refused; the other order — kept, then ended.
// By ORDER: the suite's seam holds the head between the interface's stamp and the hub's judge. The remembered logins have their own
// ceiling, by age (ENDED_KEEP_MS), proven by a small one through the seam with the suite's own clock
async function pipedInFlight(paMod) {
  let t = 1e6; const W = await pw({ paMod, endedKeepMs: 1000, now: () => t });
  const A = await W.login();
  W.holdHeads(); const late = W.sock(A); await untilP(() => W.heldHeads() === 1);   // stamped alive, on its way
  await W.post('/api/logout', A); await untilP(() => W.endedLines().length === 1);  // the hub heard it ended
  W.releaseHeads(); const lateOpen = await late.open;                               // judged now
  const B = await W.login(); const early = W.sock(B); const earlyOpen = await early.open;   // judged and kept first
  await W.post('/api/logout', B); const earlyGone = await gone(early, 'p-early-after');
  const held = W.auth.endedHeld(); t += 1001; const after = W.auth.endedHeld();     // the ceiling: past it, nothing is remembered
  const r = { lateOpen, lateRefused: late.refused, earlyOpen, earlyGone, held, after };
  await W.close(); return r;
}
{
  const f = await pipedInFlight();
  ok(f.lateOpen === false && f.lateRefused === 401 && f.earlyOpen && f.earlyGone && f.held === 2 && f.after === 0,
    'U2 (r10171 (c)) A HEAD ON ITS WAY, BOTH ORDERS: stamped alive before its sign-out and judged after the hub heard it, it is REFUSED (401); judged and kept first, the sign-out ends it; the hub remembers each ended login for its ceiling and forgets it past it (a 1 s ceiling through the seam, the suite\'s clock)', f);
  const open = await pipedInFlight(cut('src/server/piped-auth.js', '    if (this.#endedHas(f.alive)) return false;', '', 'the head in flight honoured'));
  ok(open.lateOpen === true, 'U2 RED «the head in flight honoured» (the remembered check cut): a head stamped before its login ended joins after it', open);
}

// (a) THE TWO SIDES NOT OF ONE VERSION: a hub behind an interface that names no «signin-ended@1» says so ONCE and nothing else changes;
// an interface that tells a hub too old to know the line breaks nothing and nothing is said twice
{
  const oldIx = cutMany('src/interface/index.js', [[", 'signin-ended@1'];", '];'], ["if (table) { table.onChange(tell); if (typeof table.onEnded === 'function') table.onEnded(tell); } }", 'if (table) table.onChange(tell); }']], 'an older interface');
  const W = await pw({ ixMod: oldIx });
  const A = await W.login(), B = await W.login(); const a1 = W.sock(A); await a1.open;
  await W.post('/api/logout', A); await W.post('/api/logout', B);
  const oldSaid = W.said.filter((x) => /signin-ended@1/.test(x)).length;
  await W.close();
  const W2 = await pw();
  const newSaid = W2.said.filter((x) => /signin-ended@1/.test(x)).length; await W2.close();
  // a hub too old for the line: its reader as it was (the two new branches cut). Its party as it was takes an unknown line to no
  // branch at all (read in src/server/interface-party.js: only the state, the ack and an open act); a COPY of the party cannot stand
  // in here, since a copy's sign-in fact is a symbol of its own that the hub's gate cannot read
  const oldReader = cutMany('src/server/piped-auth.js', [["      else if (m && m.op === 'signin-ended') this.#endedLine(m);\n", ''], ["      else if (m && m.op === 'link-abilities') this.#abilities(m);\n", '']], 'a hub too old for the line');
  const W3 = await pw({ paMod: oldReader });
  const C = await W3.login(); const c1 = W3.sock(C); await c1.open;
  const out = await W3.post('/api/logout', C);
  const D = await W3.login(); const d1 = W3.sock(D); const dOpen = await d1.open;
  const r3 = { out: out.status, cStays: await answers(c1, 'p-old-hub-c'), dOpen, dAnswers: await answers(d1, 'p-old-hub-d'), said: W3.said.length };
  await W3.close();
  ok(oldSaid === 1 && newSaid === 0 && r3.out === 200 && r3.dOpen && r3.dAnswers && r3.said === 0,
    'U2 (r10171 (a)) THE TWO SIDES: behind an interface whose opening words name no «signin-ended@1» the hub says so ONCE (two sign-outs, one line) and nothing else changes; behind today\'s interface nothing is said; a hub too old for the line ignores it — the link stays, a later head is served, nothing said', { oldSaid, newSaid, r3 });
}

// (e) A LOCK IN THE PIPED FORM ENDS EVERY KEPT ROAD (heavy ⑦ walks each road U1's census names; here the page socket and the keep)
async function pipedLock(paMod) {
  const W = await pw({ paMod });
  const VE = require(path.join(REPO, 'src/server/vault-engine.js')), { wireVaultHooks, SIGNED_OUT_CODE } = require(path.join(REPO, 'src/server/vault-hooks.js'));
  const vd = scratch('login-sockets-piped-vault'); fs.mkdirSync(vd, { recursive: true });
  const v = VE.create({ dataDir: vd, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false });
  const A = await W.login(); const a1 = W.sock(A), a2 = W.sock(A); const opened = (await Promise.all([a1.open, a2.open])).every(Boolean);
  const kept = W.auth.sockets.count();
  wireVaultHooks({ vault: v, auth: W.auth, wss: { clients: new Set() }, log: quiet });   // the page road's own 4401 loop is U1's; here the keep alone
  await v.setup('login sockets piped vault word', {});
  v.lock('door');
  const r = { opened, kept, a1Gone: await gone(a1, 'p-lock-a1'), a2Gone: await gone(a2, 'p-lock-a2'), left: W.auth.sockets.count(), code: SIGNED_OUT_CODE };
  v.close(); try { fs.rmSync(vd, { recursive: true, force: true }); } catch { } await W.close(); return r;
}
{
  const l = await pipedLock();
  ok(l.opened && l.kept === 2 && l.a1Gone && l.a2Gone && l.left === 0, 'U2 (r10171 (e)) A LOCK, PIPED: PipedAuth.revokeAllTokens ends every kept socket itself (the keep holds none after it)', l);
  const asWas = await pipedLock(cut('src/server/piped-auth.js', ' this.sockets.revokeAll(); return 0; }', ' return 0; }', 'the lock ends nothing kept'));
  ok(!asWas.a1Gone && asWas.left === 2, 'U2 RED «the lock ends nothing kept» (revokeAllTokens as it was): every kept socket outlives the lock', asWas);
}

// ── U2's FOLLOW (主开发 r10224), its points by the round's numbers ──
// (1, 7, 14) THE REMEMBERED LOGINS HAVE A SIZE CEILING TOO (ENDED_HELD_MAX = 4 × the table's MAX_TOKENS; a seam of 3 here)
{
  const ds = Array.from({ length: 5 }, (_, i) => digestP('size-' + i));
  const heldOf = async (paMod) => { const W = await pw({ paMod, endedMax: 3 }); for (const d of ds) W.hear({ op: 'signin-ended', ended: [d] }); const n = W.auth.endedHeld(); await W.close(); return n; };
  const capped = await heldOf(), uncapped = await heldOf(cut('src/server/piped-auth.js', '    while (this.#ended.size > this.#endedMax) this.#ended.delete(this.#ended.keys().next().value);\n', '', 'no size ceiling'));
  ok(capped === 3 && uncapped === 5, 'U2 (r10224 (1, 7, 14)) THE REMEMBERED LOGINS HAVE A SIZE CEILING as well as their age: five logins ended, three held (the oldest went first); RED «no size ceiling»: all five held', { capped, uncapped });
}
// (6) A TABLE READ FROM DISK WITH MORE LOGINS THAN ONE LINE's BOUND: every ended login is told, in as many lines as it takes
async function pipedTall(siMod) {
  const TT = require(path.join(REPO, 'src/signin-table.js'));
  const toks = Array.from({ length: 250 }, () => crypto.randomBytes(24).toString('hex'));
  const preload = (file) => {
    const salt = crypto.randomBytes(16).toString('hex'), t = Date.now(), tokens = {};
    for (const tk of toks) tokens[digestP(tk)] = { createdAt: t, usedAt: t, ua: 'from disk' };
    fs.writeFileSync(file, JSON.stringify({ passwordHash: TT.hashSync(P_WORD, salt), salt, userSet: true, tokens }), { mode: 0o600 });
  };
  const W = await pw({ siMod, preload });
  const last = W.sock(toks[249]); const opened = await last.open;   // the 250th login, past the first line's bound
  const ch = await W.post('/api/auth/set-password', toks[0], { current: P_WORD, newPassword: P_WORD2 });   // the first login changes the word: no new login is added before it
  const r = { set: W.set, opened, ch: ch.status, lastGone: await gone(last, 'p-tall-last') };
  r.lines = W.endedLines().length; r.told = W.endedLines().reduce((n, l) => n + l.ended.length, 0); r.bound = W.endedLines().every((l) => l.ended.length <= 200);
  await W.close(); return r;
}
{
  const tall = await pipedTall();
  const cutAt = await pipedTall(cut('src/interface/signin.js', 'i === 0 || i < ended.length; i += T.MAX_TOKENS)', 'i === 0 || i < Math.min(ended.length, T.MAX_TOKENS); i += T.MAX_TOKENS)', 'the cut at the bound'));
  ok(tall.set && tall.opened && tall.ch === 200 && tall.lines === 2 && tall.told === 249 && tall.bound && tall.lastGone && cutAt.lines === 1 && !cutAt.lastGone,
    'U2 (r10224 (6)) A TABLE READ FROM DISK WITH 250 LOGINS: the changed word tells all 249 others, in two lines each inside the bound, and the 250th login\'s socket ends; RED «the cut at the bound»: one line of 200, and the 250th login\'s socket stays open', { tall, cutAt });
}
// (16) THE PASSWORD REMOVED UNDER SINGLE SIGN-ON: every password login is told ended (its leg, named not built at U2's line)
async function pipedSsoRemoval(siMod) {
  const W = await pw({ siMod, sso: true });
  const S = await W.ssoLogin();
  const set = await W.post('/api/auth/set-password', S, { newPassword: P_WORD });   // the first password, set by the signed-in person
  const A = await W.login(); const a1 = W.sock(A); const opened = await a1.open;
  const rm = await W.post('/api/auth/set-password', set.token, { current: P_WORD, remove: true });
  const r = { set: W.set, sso: !!S, first: set.status, opened, rm: rm.status, aGone: await gone(a1, 'p-sso-removal') };
  r.named = W.endedLines().some((l) => l.ended.includes(digestP(A)));
  await W.close(); return r;
}
{
  const g = await pipedSsoRemoval();
  const silent = await pipedSsoRemoval(cut('src/interface/signin.js', '        if (enabled()) tellEnded(before);', '', 'the removal tells nothing'));
  ok(g.set && g.sso && g.first === 200 && g.opened && g.rm === 200 && g.named && g.aGone && !silent.aGone,
    'U2 (r10224 (16)) THE PASSWORD REMOVED UNDER SINGLE SIGN-ON: every password login is told ended and its socket ends; RED «the removal tells nothing»: the password login\'s socket stays open', { g, silent });
}
// (18) A LINE WRITTEN FROM A PAGE (a frame on its own connection: channel bytes through the relay) ENDS NOTHING
{
  const W = await pw();
  const A = await W.login(), B = await W.login(); const a1 = W.sock(A), b1 = W.sock(B);
  const opened = (await Promise.all([a1.open, b1.open])).every(Boolean);
  const LINE = JSON.stringify({ op: 'signin-ended', ended: [digestP(B)] });
  a1.ws.send(LINE);
  const r = { opened, bStays: await answers(b1, 'p-page-line-b'), aStays: await answers(a1, 'p-page-line-a'), lines: W.endedLines().length };
  await W.close();
  ok(r.opened && r.bStays && r.aStays && r.lines === 0, 'U2 (r10224 (18)) a «signin-ended» line written from a PAGE (on its own connection, channel bytes through the relay) ends nothing: only the link\'s control side is heard', r);
  // ITS RED (主开发 r10338 (a)): the SAME bytes the page wrote, fed to the sign-in door (as the link's interface side hands a line) — B's
  // socket ends and A's stays: the «ends nothing» above is the door's (channel bytes never reach it), not a line too weak to end anything
  const W2 = await pw();
  const A2 = await W2.login(), B2 = await W2.login(); const a2 = W2.sock(A2), b2 = W2.sock(B2);
  const opened2 = (await Promise.all([a2.open, b2.open])).every(Boolean);
  W2.hear(JSON.parse(LINE.split(digestP(B)).join(digestP(B2))));
  const red = { opened: opened2, bGone: await gone(b2, 'p-page-line-red-b'), aStays: await answers(a2, 'p-page-line-red-a') };
  await W2.close();
  ok(red.opened && red.bGone && red.aStays, 'U2 (r10224 (18)) RED «the page\'s bytes fed to the sign-in door» (r10338 (a)): the same line, heard as the link\'s control side hands it, ends B\'s socket and leaves A\'s', red);
}
// (10) «SAID ONCE», TOLD APART FROM «SAID EVERY TIME»: an older interface re-joins (a second hello-ack) — one journal line still
{
  const older = cutMany('src/interface/index.js', [[", 'signin@1', 'signin-ended@1'];", ", 'signin@1'];"], ["if (table) { table.onChange(tell); if (typeof table.onEnded === 'function') table.onEnded(tell); } }", 'if (table) table.onChange(tell); }']], 'an older interface, again');
  const onceOf = async (paMod) => { const W = await pw({ ixMod: older, paMod }); await W.rejoin(); await within(new Promise((r) => setTimeout(r, 50))); const n = W.said.filter((x) => /signin-ended@1/.test(x)).length; await W.close(); return n; };
  const once = await onceOf(), every = await onceOf(cut('src/server/piped-auth.js', '    if (can || this.#oldSaid) return;', '    if (can) return;', 'said every time'));
  ok(once === 1 && every === 2, 'U2 (r10224 (10)) SAID ONCE: an older interface\'s two hello-acks (a re-join) give one journal line; RED «said every time»: two', { once, every });
}
// (11) THROUGH THE PRODUCTION WIRING: the hub's port (src/server/hub-port.js decide + wire, its own join and listener) carries the
// ended line to PipedAuth with no suite's hook in between
{
  const { PassThrough } = await import('node:stream');
  const HP = require(path.join(REPO, 'src/server/hub-port.js')), PA = require(path.join(REPO, 'src/server/piped-auth.js'));
  const SI = require(path.join(REPO, 'src/interface/signin.js')), IX = require(path.join(REPO, 'src/interface/index.js'));
  const dir = scratch('login-sockets-wired'); fs.mkdirSync(dir, { recursive: true }); fs.chmodSync(dir, 0o700);
  const table = SI.create({ file: path.join(dir, 'auth.json'), log: quiet }); await table.load();
  const I = IX.create({ signin: table, log: quiet }); const where = await I.listen(0, HOST);
  const link = path.join(dir, 'l.sock'); const linkSrv = net.createServer((x) => I.attachLink(x)).listen(link); await new Promise((r) => linkSrv.once('listening', r));
  const auth = new PA.PipedAuth(dir, { log: quiet });   // no suite hook: the port's own listener and revoke line
  const app = express(); app.use(auth.middleware()); auth.registerRoutes(app);
  const hub = http.createServer(app), wss = new WebSocketServer({ noServer: true }); echoOn(wss);
  hub.on('upgrade', (req, socket, head) => { if (!auth.requestAuthed(req)) { try { socket.end('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n'); } catch { } return; } auth.holdSocket(req, socket); wss.handleUpgrade(req, socket, head, (c) => wss.emit('connection', c, req)); });
  const k = crypto.randomBytes(32).toString('hex'); I.admit({ party: 'hub', digest: digestP(k) });
  const pipe = new PassThrough(); pipe.write(JSON.stringify({ op: 'start', party: 'hub', secret: k, link }) + '\n');
  const decision = await HP.decide({ pipe });
  HP.wire(decision, { hub, server: hub, log: quiet, end: () => { } });
  hub.listen(0, HOST);   // the piped form's one boot call: it joins the interface, never listens
  const port = where.port;
  const first = await askP(port, 'POST', '/api/auth/set-password', { headers: P_SAME, body: { newPassword: P_WORD } });
  const told = await within(new Promise((r) => { const t = setInterval(() => { if (auth.passwordEnabled === true) { clearInterval(t); r(true); } }, 5); }));
  const login = async () => (await askP(port, 'POST', '/api/login', { headers: P_SAME, body: { password: P_WORD } })).token;
  const A = await login(), B = await login();
  const mk = (tok) => { const x = { opened: false, ended: false }; x.ws = new WebSocket(`ws://${HOST}:${port}/ws`, { headers: { Cookie: `vs_token=${tok}`, Origin: `http://${HOST}:${port}`, ...P_SAME } }); x.open = new Promise((r) => { x.ws.on('open', () => { x.opened = true; r(true); }); x.ws.on('unexpected-response', () => r(false)); x.ws.on('error', () => r(false)); }); x.closed = new Promise((r) => x.ws.on('close', (c) => { x.ended = true; r(c); })); return x; };
  const a1 = mk(A), b1 = mk(B); const opened = (await Promise.all([a1.open, b1.open])).every(Boolean);
  const out = await askP(port, 'POST', '/api/logout', { headers: { ...P_SAME, cookie: `vs_token=${A}` } });
  const r = { set: first.status === 200 && told === true, opened, out: out.status, aGone: await gone(a1, 'p-wired-a'), bStays: await answers(b1, 'p-wired-b') };
  for (const x of [a1, b1]) { try { x.ws.terminate(); } catch { } }
  try { hub.close(); } catch { } try { wss.close(); } catch { } try { await I.close(); } catch { } try { linkSrv.close(); } catch { } try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
  ok(r.set && r.opened && r.out === 200 && r.aGone && r.bStays, 'U2 (r10224 (11)) THROUGH THE PRODUCTION WIRING (the hub\'s port: decide, wire, its own join and listener; PipedAuth with no suite hook): a sign-out at the interface ends that login\'s socket, another login\'s stays', r);
}
// (12) THE WRITTEN 4401 ON A REAL CHANNEL SOCKET SHORT OF CREDIT: the page stops reading while the hub sends it 16 MB; the vault locks
// (its 4401 written behind them, waiting); the page reads again. LAW: it reads every byte, then the 4401. RED: the end as U1 had it
// (destroyed at once) drops what waited, the 4401 with it
async function pipedCredit(lsMod) {
  const W = await pw({ lsMod });
  const VE = require(path.join(REPO, 'src/server/vault-engine.js')), { wireVaultHooks } = require(path.join(REPO, 'src/server/vault-hooks.js'));
  const vd = scratch('login-sockets-credit-vault'); fs.mkdirSync(vd, { recursive: true });
  const v = VE.create({ dataDir: vd, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false, register: false });
  wireVaultHooks({ vault: v, auth: W.auth, wss: W.wss, log: quiet });
  await v.setup('login sockets credit vault word', {});
  const A = await W.login(); const a1 = W.sock(A); const opened = await a1.open;
  let got = 0; a1.ws.on('message', (d) => { got += d.length || 0; });
  a1.ws._socket.pause();   // the page stops reading
  a1.ws.send('big:16777216');
  const short = await within(new Promise((r) => { const t = setInterval(() => { const c = [...W.wss.clients][0]; if (c && c._socket && Number(c._socket.writableLength) > 0) { clearInterval(t); r(true); } }, 5); }), 3000);
  v.lock('door');
  a1.ws._socket.resume();
  const code = await within(a1.closed, 5000);
  const r = { opened, short: short === true, code, got };
  v.close(); try { fs.rmSync(vd, { recursive: true, force: true }); } catch { } await W.close(); return r;
}
{
  const c = await pipedCredit();
  const u1 = await pipedCredit(cut('src/login-sockets.js', '    if (!(Number(socket.writableLength) > 0)) {', '    if (true) {', 'destroyed at once, as U1'));
  ok(c.opened && c.short && c.code === 4401 && c.got === 16777216 && u1.short && u1.code !== 4401,
    'U2 (r10224 (12)) THE WRITTEN 4401 ON A REAL CHANNEL SOCKET SHORT OF CREDIT: the page stopped reading under 16 MB, the vault locked, the page read again — every byte came, then the 4401; RED «destroyed at once, as U1»: what waited is dropped and the 4401 never comes', { c, u1 });
}

// (d) THE END, BOTH FORMS (src/login-sockets.js, r10171 (d)): nothing the page sends from the revoke on is read by its road; what was
// written before it goes out whole; the wait has its bound. A stand-in socket of each kind: one whose write went out at once (a
// plain form's net.Socket handing it to the kernel) and one whose write waits for its credit (a piped form's channel socket); a write
// has GONE OUT only when its credit came. The same module serves both forms; U1's own legs above run with this end unchanged
{
  const { Duplex } = await import('node:stream');
  const BEFORE = 'the 4401 written before the revoke', AFTER = 'a frame the page sent after the revoke';
  const standIn = (waits) => {
    const s = new Duplex({ read() { }, write(c, e, cb) { const go = () => { s.out.push(String(c)); cb(); }; if (waits) s.credit = go; else go(); } });
    s.out = []; s.read2 = []; s.credit = null;
    s.on('data', (c) => s.read2.push(String(c)));   // the road's own reader
    return s;
  };
  const endOf = async (mod, { waits, creditComes, endMs = 60 }) => {
    const R = mod.create({ endMs }), s = standIn(waits);
    s.write(BEFORE);
    R.keep(s, 'A');
    const closed = new Promise((r) => s.once('close', () => r(true)));
    R.revokeOne('A');
    s.push(AFTER);   // into the wait
    if (creditComes && s.credit && !s.destroyed) { const go = s.credit; s.credit = null; go(); }   // the credit comes: what waited goes out
    const byEnd = await within(closed, 2000);
    return { destroyed: s.destroyed, readAfter: s.read2.includes(AFTER), wentOut: s.out.includes(BEFORE), closed: byEnd === true };
  };
  const plainNow = await endOf(LS, { waits: false });
  const pipedFlush = await endOf(LS, { waits: true, creditComes: true });
  const pipedNever = await endOf(LS, { waits: true, creditComes: false, endMs: 40 });
  ok(plainNow.closed && plainNow.wentOut && !plainNow.readAfter && pipedFlush.closed && pipedFlush.wentOut && !pipedFlush.readAfter && pipedNever.closed && pipedNever.destroyed && !pipedNever.readAfter,
    'U2 (r10171 (d)) THE END, BOTH FORMS: a write that went out at once — destroyed at once, as U1; a write still waiting — it goes out whole when its credit comes, then the socket ends; no credit ever — ended at its bound; in each, a frame the page sent into the wait is read by NO road', { plainNow, pipedFlush, pipedNever });
  const END_LINE = "    try { if (typeof socket.unpipe === 'function') socket.unpipe(); socket.removeAllListeners('data'); socket.on('data', DROP); if (typeof socket.resume === 'function') socket.resume(); } catch { /* a socket that cannot flow is destroyed below */ }   // r10171 (d) + r10224: nothing the page sends from here is read by its road, nor kept for its close\n";
  const reads = await endOf(cut('src/login-sockets.js', END_LINE, '', 'the road still reads'), { waits: true, creditComes: true });
  ok(reads.readAfter === true, 'U2 RED «the road still reads» (the readers left on through the wait): a frame the page sent after the revoke reaches the road', reads);
  const eats = await endOf(cut('src/login-sockets.js', '    if (!(Number(socket.writableLength) > 0)) {', '    if (true) {', 'the end eats what was written'), { waits: true, creditComes: true });
  ok(eats.destroyed && eats.wentOut === false, 'U2 RED «the end eats what was written» (destroyed at once, as U1 ended it, in the piped form): the 4401 written before the revoke never goes out', eats);
  // U2's follow (主开发 r10224, the MUST): THE END ON A REAL WEBSOCKET of the pinned library (ws: a server made with no listener of
  // its own, the upgrade handed in) over a socket whose writes wait for their credit. The lock's 4401 is written and waits; the login is
  // revoked; the page sends a masked frame INTO THE WAIT. NO 'message' may fire: the library's own close handler reads whatever a paused
  // socket still holds as one chunk and hands it to its receiver, whose listener is still attached
  const maskedText = (text) => { const p = Buffer.from(text), m = crypto.randomBytes(4), out = Buffer.alloc(6 + p.length); out[0] = 0x81; out[1] = 0x80 | p.length; m.copy(out, 2); for (let i = 0; i < p.length; i++) out[6 + i] = p[i] ^ m[i % 4]; return out; };
  const realWsEnd = async (mod) => {
    let hold = false; const held = [];
    const s = new Duplex({ read() { }, write(c, e, cb) { if (hold) held.push(cb); else cb(); } });
    s.setTimeout = () => s; s.setNoDelay = () => s; s.setKeepAlive = () => s;
    const wsrv = new WebSocketServer({ noServer: true });
    const req = { method: 'GET', url: '/ws', headers: { host: HOST, upgrade: 'websocket', connection: 'Upgrade', 'sec-websocket-key': crypto.randomBytes(16).toString('base64'), 'sec-websocket-version': '13' } };
    const conn = await within(new Promise((r) => wsrv.handleUpgrade(req, s, Buffer.alloc(0), r)), 2000);
    if (!conn || conn === 'the bound') { wsrv.close(); return { formed: false }; }
    let heard = 0; conn.on('message', () => { heard++; });
    const R = mod.create({ endMs: 40 }); R.keep(s, 'A');
    hold = true; conn.close(4401, 'signed out');   // the lock's close frame: written, waiting for its credit
    const waiting = Number(s.writableLength) > 0;
    R.revokeOne('A');
    s.push(maskedText('a frame the page sent into the wait'));
    const closed = await within(new Promise((r) => (s.destroyed ? r(true) : s.once('close', () => r(true)))), 2000);
    await new Promise((r) => setImmediate(r));
    try { wsrv.close(); } catch { }
    return { formed: true, waiting, closed: closed === true, heard };
  };
  const real = await realWsEnd(LS);
  const kept = await realWsEnd(cut('src/login-sockets.js', END_LINE, "    try { if (typeof socket.unpipe === 'function') socket.unpipe(); socket.removeAllListeners('data'); if (typeof socket.pause === 'function') socket.pause(); } catch { }\n", 'paused and kept'));
  ok(real.formed && real.waiting && real.closed && real.heard === 0, 'U2 (r10224, the must) THE END ON A REAL WEBSOCKET (the pinned library, the upgrade handed in): the lock\'s 4401 waits for its credit, the login is revoked, the page sends a masked frame into the wait — NO message fires (the library\'s close handler finds nothing left to read)', real);
  ok(kept.formed && kept.waiting && kept.heard === 1, 'U2 RED «paused and kept» (the end as U2 lined it, read RED at e41cb6ec9 on both zones): the library\'s close handler reads the paused buffer and the frame sent into the wait FIRES a message', kept);
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
