#!/usr/bin/env node
// test-revoked-login-sockets — B-2c22 U1's FIRST COMMIT, THE HARM MEASURED (主开发 r9862 PART FOUR; the design read wf_ad24ca5f-265):
// on today's tree A REVOKED LOGIN STILL HOLDS LIVE CONNECTIONS. Every leg states the LAW (U1: «a revoked login holds no live
// connection») by a PLACED order, never by load. It was RED on the tree before U1's cure (the kit's read r9905 at 047735a36: all four
// harms, both tries); the cure (src/login-sockets.js, kept by the dispatcher and ended by every revoke, test-login-sockets) turns each green.
//   ① A SIGN-OUT WITH A SECOND TAB (a real hub with a sign-in): one login, two page sockets; the first tab signs out (POST /api/logout:
//      src/auth.js revokeToken, no socket closed). LAW: the second tab's main /ws ends with the login. TODAY: it stays open, and an act
//      sent on it (a draft written: state-set) is still TAKEN — a second, valid login's own socket hears it as a state-sync.
//   ② A CHANGED SIGN-IN WORD WITH A SECOND LOGIN (the same hub): two logins; the first changes the word (POST /api/auth/set-password:
//      revokeAllTokens, a fresh login for the changer). LAW: the second login's /ws ends. TODAY: it stays open and its act is taken.
//   ③ A PRIVATE MOUNT's TAB (the real src/server/path-mounts.js over the real src/auth.js, in this process): a signed-in socket through
//      /svc/<private mount>/ to a stand-in service of the suite's own (an echo); the login signs out. LAW: the mount's socket ends.
//      TODAY: it stays open and still carries bytes both ways (nothing sends that tab away: it has no main /ws).
//   ④ THE FORWARDED DESKTOP TARGET (the real src/server/desktop-stream.js over the real src/auth.js, in this process): a viewer of a
//      target on another machine, judged at its upgrade, then parked on the forward a stand-in HOLDS; the login signs out while the
//      forward is held, then the forward answers. LAW: a viewer whose login was revoked before its join never joins. TODAY: it JOINS.
//   ② also reads L3 on the real hub: THE CHANGER's OWN PAGE STAYS (its socket still acts after the change, heard on its fresh login).
// A red leg names its harm in plain words. ③ and ④ keep their sockets as the hub's dispatcher does (path-mounts' own callback; the
// dispatcher's line before the desktop bridge — test-login-sockets' census pins the hub's own lines).
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, vncEnv, scratch } from './scratch.mjs';
import { mintRoot, startHub, strippedEnv } from './hub-boot.mjs';

const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { WebSocket, WebSocketServer } = require('ws');
let failed = 0, passed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean`); if (c) { passed++; console.log(`  ✓ ${n}`); } else { failed++; console.log(`  ✗ ${n}${e !== undefined ? ' — ' + JSON.stringify(e).slice(0, 900) : ''}`); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms, step = 20) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };

// a page socket of the suite's own: open (or how it was refused), every frame it heard, and whether it ended
function pageSocket(url, cookie) {
  const s = { opened: false, refused: null, ended: false, endCode: null, heard: [] };
  s.ws = new WebSocket(url, { headers: { Cookie: cookie } });
  s.ws.on('open', () => { s.opened = true; });
  s.ws.on('unexpected-response', (q, r) => { s.refused = r.statusCode; try { r.resume(); } catch { } });
  s.ws.on('message', (d) => { if (s.heard.length < 400) s.heard.push(String(d)); });
  s.ws.on('close', (code) => { s.ended = true; s.endCode = code; });
  s.ws.on('error', () => { });
  return s;
}
const settled = (s, ms = 10000) => until(() => (s.opened || s.refused != null || s.ended ? true : null), ms);
const alive = (s) => s.opened && !s.ended && s.ws.readyState === WebSocket.OPEN;

// ── ③ and ④: the real modules over the real sign-in table, in this process ──
{
  const { Auth } = require(path.join(repo, 'src/auth.js'));
  const dataDir = scratch('revoked-auth'); fs.mkdirSync(dataDir, { recursive: true });   // the suite's own folder (scratch: the reaper's shape)
  const auth = new Auth(dataDir);
  auth.setPassword('revoked-login-suite-word-1');
  // ③ A PRIVATE MOUNT's TAB: the stand-in service is an echo of the suite's own; the mount table answers one private mount
  const echo = new WebSocketServer({ port: 0, host: '127.0.0.1' });
  echo.on('connection', (c) => c.on('message', (d) => { try { c.send('echo:' + String(d)); } catch { } }));
  await new Promise((r) => echo.once('listening', r));
  const PM = require(path.join(repo, 'src/server/path-mounts.js')).create({ getPortForwards: () => ({ pathMountTarget: (n) => (n === 'priv' ? { rec: { pathPublic: false }, localPort: echo.address().port } : null) }), holdSocket: (req, socket) => auth.holdSocket(req, socket), requestAuthed: (req) => auth.requestAuthed(req) });
  const srvM = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
  srvM.on('upgrade', (req, socket, head) => { if ((req.url || '').startsWith('/svc/')) PM.handleUpgrade(req, socket, head); else socket.destroy(); });
  await new Promise((r) => srvM.listen(0, '127.0.0.1', r));
  const tokM = auth.issueToken('the mount tab');
  const m = pageSocket(`ws://127.0.0.1:${srvM.address().port}/svc/priv/`, `vs_token=${tokM}`);
  await settled(m);
  const n0 = m.heard.length; if (alive(m)) m.ws.send('before'); await until(() => m.heard.length > n0, 3000);
  const beforeOk = m.heard.includes('echo:before');
  auth.revokeToken(tokM);   // the sign-out (src/auth.js revokeToken: the login's own token)
  const judgedAfter = auth.checkToken(tokM);   // the table's own word on that login now
  const mClosed = (await until(() => (m.ended ? true : null), 5000)) === true;   // 主开发 r10036 (c): an END is the socket's OWN close event, never a sleep
  const n1 = m.heard.length; if (alive(m)) m.ws.send('after'); await until(() => m.heard.length > n1, 3000);
  const afterEcho = m.heard.includes('echo:after');
  check(`③ A PRIVATE MOUNT's TAB (LAW: its socket ends with its login) — before the sign-out the socket carried bytes (${beforeOk}); the login is then signed out (the table now says ${judgedAfter}); after it the socket is ${alive(m) ? 'STILL OPEN' : 'ended'} and ${afterEcho ? 'STILL CARRIES bytes both ways' : 'carries nothing'} — THE HARM WHEN RED: a page open on a private service keeps using it after its sign-out`,
    beforeOk === true && judgedAfter === false && mClosed && !alive(m) && !afterEcho, { mClosed, opened: m.opened, refused: m.refused, ended: m.ended, endCode: m.endCode, heard: m.heard.slice(0, 6) });
  try { m.ws.terminate(); } catch { }
  // ④ THE FORWARDED DESKTOP TARGET: the forward is a stand-in that HOLDS until the leg lets it go; the upstream speaks the RFB banner
  const rfb = net.createServer((c) => { c.on('error', () => { }); c.write('RFB 003.008\n'); });
  await new Promise((r) => rfb.listen(0, '127.0.0.1', r));
  let letGo = null, asked = 0;
  const forwardPort = () => { asked++; return new Promise((r) => { letGo = () => r({ localPort: rfb.address().port, close() { } }); }); };
  const DS = require(path.join(repo, 'src/server/desktop-stream.js')).create({ auth, resolveTarget: (id) => (id === 'da-fwd' ? { kind: 'rfb', port: 5999, hostId: 'm-stand-in' } : null), forwardPort, log: { log() { }, warn() { }, error() { } } });
  const srvD = http.createServer((q, r) => { r.statusCode = 404; r.end(); });
  srvD.on('upgrade', (req, socket, head) => { const p = (req.url || '').split('?')[0]; const id = DS.upgradeId(p); if (id) { auth.holdSocket(req, socket); DS.handleUpgrade(req, socket, head, id); } else socket.destroy(); });
  await new Promise((r) => srvD.listen(0, '127.0.0.1', r));
  const tokD = auth.issueToken('the desktop viewer');
  const d = pageSocket(`ws://127.0.0.1:${srvD.address().port}${DS.streamPath ? DS.streamPath('da-fwd') : '/api/desktop/da-fwd/stream'}`, `vs_token=${tokD}`);
  const parked = await until(() => (asked > 0 && letGo ? true : null), 5000);   // judged at its upgrade, now parked on the forward
  auth.revokeToken(tokD);   // the sign-out lands WHILE the forward is held
  const judgedD = auth.checkToken(tokD);
  if (letGo) letGo();       // the forward answers after the revoke
  await settled(d, 5000);   // r10036 (c): its open, its refusal or its own close — no placed settle after it
  check(`④ THE FORWARDED DESKTOP TARGET (LAW: a viewer whose login was revoked before its join never joins) — the viewer was judged and parked on the held forward (${!!parked}); the login was signed out meanwhile (the table now says ${judgedD}); when the forward answered the viewer ${d.opened ? 'JOINED (101, a live desktop socket)' : d.refused != null ? `was refused ${d.refused}` : 'did not join'} — THE HARM WHEN RED: keyboard and mouse on a whole desktop for a login already signed out`,
    parked === true && judgedD === false && d.opened === false, { opened: d.opened, refused: d.refused, ended: d.ended, endCode: d.endCode });
  try { d.ws.terminate(); } catch { }
  for (const s of [srvM, srvD, rfb]) { try { s.close(); } catch { } }
  try { echo.close(); } catch { }
  try { fs.rmSync(dataDir, { recursive: true, force: true }); } catch { }
}

// ── ① and ②: a real hub with a sign-in ──
const VNC_ENV = await vncEnv();
const [PORT] = await freePorts(1);
const BASE = `http://127.0.0.1:${PORT}`, WSU = `ws://127.0.0.1:${PORT}/ws`;
const WORD = 'revoked login suite word one', WORD2 = 'revoked login suite word two';
const root = mintRoot('rl-wt'), wt = path.join(root, 't'), fakeHome = path.join(root, 'home');
fs.mkdirSync(fakeHome, { recursive: true });
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js', 'package.json']) execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`);
execSync(`rm -rf ${wt}/data/bin && mkdir -p ${wt}/data && cp -r ${repo}/data/bin ${wt}/data/bin`);
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
const hub = startHub({ root, tree: wt, port: PORT, env: { ...strippedEnv(), ...VNC_ENV, HOME: fakeHome, VIBESPACE_SKIP_AGENT_HOOKS: '1', VIBESPACE_PASSWORD: WORD }, log: 'hub-revoked' });
check('the hub started WITH a sign-in word', await hub.ready() === true, hub.log().slice(-600));
const req = (method, p, { cookie = null, body = null } = {}) => new Promise((resolve) => {
  const data = body == null ? null : JSON.stringify(body);
  const q = http.request(`${BASE}${p}`, { method, headers: { ...(cookie ? { Cookie: cookie } : {}), ...(data ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) } : {}) } }, (r) => {
    let b = ''; r.on('data', (x) => { b += x; }); r.on('end', () => { const set = [].concat(r.headers['set-cookie'] || []).map((x) => String(x).split(';')[0]).find((x) => x.startsWith('vs_token=') && x.length > 'vs_token='.length) || null; resolve({ status: r.statusCode, set, body: b }); });
  });
  q.on('error', (e) => resolve({ status: 0, set: null, body: String(e && e.message) }));
  if (data) q.write(data); q.end();
});
const signIn = async (word) => (await req('POST', '/api/login', { body: { password: word } })).set;
const draftHeard = (s, key) => s.heard.some((x) => { try { const m = JSON.parse(x); return m && m.type === 'state-sync' && m.store === 'drafts' && JSON.stringify(m).includes(key); } catch { return false; } });
const draftAct = async (from, witness, key) => { if (!alive(from)) return false; from.ws.send(JSON.stringify({ type: 'state-set', store: 'drafts', key, value: 'written by a login already signed out' })); return !!(await until(() => (draftHeard(witness, key) ? true : null), 5000)); };
// ① A SIGN-OUT WITH A SECOND TAB
{
  const c = await signIn(WORD), v = await signIn(WORD);
  const tab1 = pageSocket(WSU, c), tab2 = pageSocket(WSU, c), wit = pageSocket(WSU, v);
  await Promise.all([settled(tab1), settled(tab2), settled(wit)]);
  const opened = alive(tab1) && alive(tab2) && alive(wit);
  const out = await req('POST', '/api/logout', { cookie: c });
  const homeAfter = (await req('GET', '/api/home', { cookie: c })).status;   // the table's word on that login now
  const tab2Closed = (await until(() => (tab2.ended ? true : null), 5000)) === true;   // r10036 (c): the end is its own close event
  const tab2Open = alive(tab2), taken = await draftAct(tab2, wit, 'u1-harm-signout-' + PORT);
  check(`① A SIGN-OUT WITH A SECOND TAB (LAW: the second tab's connection ends with the login) — two tabs of one login and a second, valid login, all open (${opened}); the first tab signed out (${out.status}; the home route now answers that login ${homeAfter}); the second tab's connection is ${tab2Open ? 'STILL OPEN' : 'ended'} and a draft it wrote was ${taken ? 'TAKEN (the valid login heard it)' : 'not taken'} — THE HARM WHEN RED: after «Sign out» another tab of that sign-in keeps typing into terminals, feeding conversations and answering permission asks`,
    opened === true && out.status === 200 && homeAfter === 401 && tab2Closed && !tab2Open && !taken, { tab2Closed, tab2: { ended: tab2.ended, endCode: tab2.endCode }, out: out.status, homeAfter });
  for (const s of [tab1, tab2, wit]) { try { s.ws.terminate(); } catch { } }
}
// ② A CHANGED SIGN-IN WORD WITH A SECOND LOGIN
{
  const changer = await signIn(WORD), other = await signIn(WORD);
  const sc = pageSocket(WSU, changer), so = pageSocket(WSU, other);
  await Promise.all([settled(sc), settled(so)]);
  const opened = alive(sc) && alive(so);
  const ch = await req('POST', '/api/auth/set-password', { cookie: changer, body: { current: WORD, newPassword: WORD2 } });
  const fresh = ch.set;   // the changer's fresh login (src/auth.js: the caller stays signed in)
  const otherHome = (await req('GET', '/api/home', { cookie: other })).status;
  const wit = fresh ? pageSocket(WSU, fresh) : null; if (wit) await settled(wit);
  const soClosed = (await until(() => (so.ended ? true : null), 5000)) === true;   // r10036 (c): the end is its own close event
  const soOpen = alive(so), taken = wit ? await draftAct(so, wit, 'u1-harm-word-' + PORT) : false;
  check(`② A CHANGED SIGN-IN WORD WITH A SECOND LOGIN (LAW: the other login's connection ends) — two logins open (${opened}); the first changed the word (${ch.status}, a fresh login for it: ${!!fresh}); the home route now answers the other login ${otherHome}; the other login's connection is ${soOpen ? 'STILL OPEN' : 'ended'} and a draft it wrote was ${taken ? 'TAKEN (the changer heard it)' : 'not taken'} — THE HARM WHEN RED: the device the change was meant to throw out keeps working`,
    opened === true && ch.status === 200 && !!fresh && otherHome === 401 && soClosed && !soOpen && !taken, { soClosed, so: { ended: so.ended, endCode: so.endCode }, ch: ch.status, otherHome, witOpen: wit ? alive(wit) : null });
  // L3 on the real hub (主开发 r9862): THE CHANGER's OWN PAGE STAYS — its socket still acts after the change, heard on its fresh login
  const scOpen = alive(sc), scActs = wit ? await draftAct(sc, wit, 'u1-changer-' + PORT) : false;
  check(`② L3 THE CHANGER's OWN PAGE STAYS (LAW: the person who changed the word is not thrown out by it) — the changer's socket is ${scOpen ? 'still open' : 'ENDED'} and a draft it wrote after the change was ${scActs ? 'TAKEN (heard on its fresh login)' : 'not taken'} — THE HARM WHEN RED: the change signs out the person who made it`,
    scOpen === true && scActs === true, { sc: { ended: sc.ended, endCode: sc.endCode }, witOpen: wit ? alive(wit) : null });
  for (const s of [sc, so, wit].filter(Boolean)) { try { s.ws.terminate(); } catch { } }
}
console.log(failed ? `\n${failed} FAILED (${passed} passed)` : `\nALL PASS (${passed})`);
process.exit(failed ? 1 : 0);
