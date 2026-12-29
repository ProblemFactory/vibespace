#!/usr/bin/env node
// A VIBESPACE THAT NOBODY SIGNS IN TO ANSWERS ONLY BY NAMES NO WEBSITE CAN USE (row B-e978, lane bl-fleet; src/own-names.js, src/door.js, src/auth.js, src/stranger-page.js).
// A website may point a name of its own at this machine; its script is then same-origin with this hub for every browser, and nothing but the name tells it apart.
//   ① THE NAMES: what passes, what does not, what never does; every name a request carries is judged, one stranger is enough
//   ② THE GATE, the real Auth over a real server, no sign-in: such a page's read, write and socket are refused, its document gets a page that says why and both ways on; the forwarded name set by its script
//      does not help; the doors that have a secret of their own, and an instance with a sign-in, answer as before. RED: the class that asks no name; the sockets' judge that asks none; the forwarded name believed first
//      The password goes only by a name that passes without it. RED: the person is shut out by the press
//      The two doors that ask no word of their own while no sign-in is on, an editor opened from a conversation's shell and a browser's report, ask the name too. RED: they do not
//   ③ THE ADDRESSES a VibeSpace was told it has let their name in; the one made at the relay never does. RED: the relay's address let in
//   ④ THE SEPARATED FORM's sign-in road asks the same: a stranger's page sets no password there, and its journal says so. RED: it does
//   ⑤ THE PAGE BEHIND A PROXY THAT HIDES THE NAME (it writes a local Host): every plain read passes, only the socket carries the name; the page asks for it and shows why. RED: any refusal is taken for the hub's
// in-process over loopback servers of its own; a scratch folder.
import { scratch, anchored } from './scratch.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { checker } from './lib/check.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { ok, report } = checker();
const M = mutantCopies('own-names', REPO), J = JSON.stringify, read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const T = scratch('own-names'); fs.mkdirSync(T, { recursive: true });
let nDir = 0; const freshDir = () => { const d = path.join(T, `d${++nDir}`); fs.mkdirSync(d, { mode: 0o700 }); return d; };
const warned = []; const warn0 = console.warn; console.warn = (...a) => { const l = a.map(String).join(' '); if (/asked for this VibeSpace by a name/.test(l)) warned.push(l); else warn0(...a); };
const N = require(path.join(REPO, 'src/own-names.js')), SITE = 'news.site.example', express = require('express'), at = (h, p = 3456) => `${h}:${p}`;   // (a name with a port, never spelled whole: test-architecture §81)

console.log('① the names');
{
  const own = { machine: 'Box-7.corp.example', set: ['https://home.person.example/', 'http://[fd00::7]:3456', 'bare.person.example:8080', '*.cert.example'], never: ['https://box.relay.example/', 'http://203.0.113.9:21000/', 'http://tcp.relay.example:22000/'], port: 3456 };
  const one = (host, more = {}) => { const s = N.strangerIn({ host, ...more }, own); return s ? `${s.from}:${s.name}` : 'passes'; };
  const PASS = [at('127.0.0.1'), '192.168.1.20', at('[::1]'), '[fd00::7]:3456', at('localhost'), 'LOCALHOST', at('app.localhost'), 'mybox', 'mybox:3456', 'box.local', 'box.lan', 'vs.home.arpa', 'box.home', 'nas.corp', 'srv.intranet', 'x.private', 'box.localdomain', '[fe80::1%25eth0]:3456', 'hub.internal', 'host.docker.internal:3456', 'box.tail1234.ts.net', 'hub.test', 'vibespace.team.svc', 'vibespace.team.svc.cluster.local', 'box-7.corp.example', 'Box-7.corp.example.', 'home.person.example', 'home.person.example:8443', '203.0.113.9:3456', 'bare.person.example', 'vs.cert.example'];
  const NOT = ['198.51.100.7:22000', 'mybox:21000', 'cert.example', 'a.b.cert.example', SITE, `${SITE}:3456`, 'localhost.site.example', '127.0.0.1.site.example', 'notlocalhost.example', 'mylocal.example', 'local.example', 'home.example', 'corp.example', 'person.example', 'x.home.person.example', 'relay.example', 'box.relay.example', 'box.relay.example:443', '203.0.113.9:21000', 'xlocal.site', 'fritz.box'];
  ok(J(PASS.filter((h) => one(h) !== 'passes')) === '[]', `① ${PASS.length} names no website can use pass: figures, localhost, a name without a dot, the ends of one house, one mesh or one cluster, the machine's own, the addresses it was told it has`, PASS.filter((h) => one(h) !== 'passes'));
  ok(J(NOT.filter((h) => one(h) === 'passes')) === '[]', `① ${NOT.length} that a website could own do not, nor one that only looks like a local one, nor the relay's address, by its name, or by the port it was given there whatever stands before it`, NOT.filter((h) => one(h) === 'passes'));
  const L = at('localhost'), each = [one(SITE, { 'x-forwarded-host': L }), one(L, { 'x-forwarded-host': SITE }), one(L, { 'x-forwarded-host': `${L}, ${SITE}` }), one(L, { forwarded: `for=1.2.3.4;host="${SITE}:80";proto=http` }), one(L, { forwarded: `for=1.2.3.4, host=${SITE}` }), one(L, { origin: `http://${SITE}` })];
  ok(J(each) === J([`host:${SITE}`, `x-forwarded-host:${SITE}`, `x-forwarded-host:${SITE}`, `forwarded:${SITE}`, `forwarded:${SITE}`, `origin:${SITE}`]), '① every name is judged by itself: a forwarded one that passes helps no other, and one stranger anywhere is a refusal', each);
  const fine = [one(L, { 'x-forwarded-host': 'home.person.example', origin: 'https://home.person.example' }), one(L, { origin: 'null' }), one(L, { origin: 'chrome-extension://abcdef' }), N.strangerIn({}, own), N.strangerIn(undefined, own)], odd = [one(''), one('a b'), one(`${SITE}@localhost`), one(`localhost/${SITE}`), one(L, { origin: 'http://' })];
  ok(J(fine) === '["passes","passes","passes",null,null]' && odd.every((x) => /^(host|origin):$/.test(x)), '① a page of its own behind a proxy passes, an origin that names no host is left to the same-origin rule, a request with no name is no browser\'s; what is no host at all is refused', [fine, odd]);
  const src = read('src/own-names.js'); ok(!/require\(|process\.|Date\./.test(src.replace(/\/\/.*$/gm, '')), '① PURE: it imports nothing and reads neither the clock nor the environment');
}

/** ONE request to a server on this machine, by any name → { status, code, body, type } */
const ask = (port, method, p, headers = {}) => new Promise((resolve) => {
  const q = http.request({ host: '127.0.0.1', port, method, path: p, agent: false, headers }, (r) => { let d = ''; r.setEncoding('utf8'); r.on('data', (c) => { d += c; }); r.on('end', () => { let j = null; try { j = JSON.parse(d); } catch { } resolve({ status: r.statusCode, code: j && (j.code || j.error), body: d, type: String(r.headers['content-type'] || ''), csp: String(r.headers['content-security-policy'] || ''), mark: r.headers['x-vibespace-refused'] || '' }); }); });
  q.on('upgrade', (r, s) => { s.destroy(); resolve({ status: 101 }); }); q.on('error', (e) => resolve({ status: 0, code: e.code })); q.end();
});
/** a press on the password's door → its code, or the status */
const press = (H, host, body, cookie) => new Promise((resolve) => { const b = J(body), q = http.request({ host: '127.0.0.1', port: H.port, method: 'POST', path: '/api/auth/set-password', agent: false, headers: { ...page(host), cookie, 'content-type': 'application/json', 'content-length': b.length } }, (r) => { let d = ''; r.on('data', (c) => { d += c; }); r.on('end', () => { let j = null; try { j = JSON.parse(d); } catch { } resolve((j && j.error) || r.statusCode); }); }); q.on('error', () => resolve(0)); q.end(b); });
/** the hub's order: the gate before every route, the sockets by requestAuthed (server.js) */
const hubOver = async (Auth, { password = null, names = null } = {}) => {
  const auth = new Auth(freshDir()); if (password) auth.setPassword(password); auth.ownNames = names; auth.port = 3456;
  const app = express(); app.use(auth.middleware()); auth.registerRoutes(app); app.use((req, res) => res.json({ code: 'served', at: req.path }));
  const held = new Set(), srv = http.createServer(app); srv.on('upgrade', (req, s) => { held.add(s); s.on('error', () => { }); s.on('close', () => held.delete(s)); if (!auth.requestAuthed(req)) { s.end('HTTP/1.1 401 Unauthorized\r\nconnection: close\r\ncontent-length: 0\r\n\r\n'); return; } s.write('HTTP/1.1 101 Switching Protocols\r\nupgrade: websocket\r\nconnection: Upgrade\r\n\r\n'); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); return { auth, port: srv.address().port, close: () => new Promise((r) => { for (const s of held) s.destroy(); srv.closeAllConnections?.(); srv.close(r); }) };
};
const WS = { connection: 'Upgrade', upgrade: 'websocket', 'sec-websocket-key': 'dGhlIHNhbXBsZSBub25jZQ==', 'sec-websocket-version': '13' }, page = (host) => ({ host, origin: `http://${host}`, 'sec-fetch-site': 'same-origin' });
const AUTH = 'src/auth.js', DOOR = 'src/door.js', NAMES = 'src/own-names.js', { Auth } = require(path.join(REPO, AUTH));
/** what a page under `host` gets: a read, a write, a socket, its document; and the same with a local name in the forwarded header */
const rebound = async (H, host = `${SITE}:3456`) => { const P = page(host), fw = { ...P, 'x-forwarded-host': at('localhost') }, r = []; for (const [m, p, h] of [['GET', '/api/home', P], ['POST', '/api/tasks', P], ['GET', '/ws', { ...P, ...WS }], ['GET', '/', { ...P, accept: 'text/html' }], ['GET', '/api/home', fw], ['GET', '/ws', { ...fw, ...WS }]]) { const a = await ask(H.port, m, p, h); r.push(a.status === 101 || a.code === 'served' ? 'open' : a.status); } return r.join(' '); };

console.log('② the gate');
{
  const H = await hubOver(Auth), got = await rebound(H), mine = [await rebound(H, at('localhost')), await rebound(H, '192.168.1.20:3456'), await rebound(H, 'mybox')];
  ok(got === '403 403 401 403 403 401', '② no sign-in: a page under a website\'s name reads nothing, writes nothing, opens no socket, and a local name in the forwarded header does not help it', got);
  ok(mine.every((x) => x === 'open open open open open open'), '② the same page under a name of the house: as before', mine);
  const j = await ask(H.port, 'GET', '/api/home', page(SITE)), html = {}; for (const l of ['en', 'zh-CN', 'ja']) html[l] = await ask(H.port, 'GET', '/', { host: `${SITE}:8443`, accept: 'text/html', 'accept-language': l });
  ok(j.code === 'stranger_name' && /VIBESPACE_PUBLIC_URL/.test(j.body) && Object.values(html).every((h) => h.status === 403 && /text\/html/.test(h.type) && h.body.includes(SITE) && h.body.includes(`VIBESPACE_PUBLIC_URL=http://${SITE}:8443<`) && h.body.includes('VIBESPACE_SIGNIN=required VIBESPACE_PASS' + 'WORD=') && h.body.includes(`http://${at('localhost', 8443)}<`)), '② the refusal is named, and its page says why and both ways on: a sign-in, or this name as the address, with the port the person used', [j, Object.values(html).map((h) => h.status)]);
  ok(Object.values(html).every((h) => h.mark === 'stranger_name' && !h.body.includes('proxy_set_header')) && j.mark === 'stranger_name', '② each refusal carries the mark by which the page knows it for the hub\'s own');
  ok(/does not open under this name/.test(html.en.body) && /不会在这个名字下打开/.test(html['zh-CN'].body) && /この名前では開きません/.test(html.ja.body), '② …in the language of the browser');
  ok(Object.values(html).every((h) => !/<(?:a|button|form|script|input)\b/i.test(h.body) && /default-src 'none'/.test(h.csp) && /frame-ancestors 'none'/.test(h.csp)), '② …and with nothing to press: a stranger\'s name never stands beside a button');
  const warnedAt = warned.length;   // of this hub alone, so far
  const SP = require(path.join(REPO, 'src/stranger-page.js')), rel = ['en', 'zh', 'ja'].map((l) => SP.strangerAnswer({ method: 'GET', headers: { host: 'box.relay.example', accept: 'text/html', 'accept-language': l }, stranger: N.strangerIn({ host: 'box.relay.example' }, { never: ['https://box.relay.example/'] }), port: 3456 }).body), relJ = SP.strangerAnswer({ headers: {}, stranger: { name: 'x', relay: true } }).body;
  ok(rel.every((b, i) => !b.includes('VIBESPACE_PUBLIC_URL') && b.includes(SP.WORDS[['en', 'zh', 'ja'][i]].relay) && b.includes('VIBESPACE_PASSWORD')) && !relJ.includes('VIBESPACE_PUBLIC_URL'), '② at the relay\'s address only the sign-in is told: this name as the address would change nothing');
  // a proxy in front: the port it was asked at is its own; one that writes a local Host hides the name from all but the Origin
  const MY = 'my.site.example', HID = { host: at('127.0.0.1'), origin: `https://${MY}`, accept: 'text/html', 'accept-language': 'en' }, tls = await ask(H.port, 'GET', '/', { host: `${MY}:8443`, 'x-forwarded-proto': 'https', accept: 'text/html' }), hid = await ask(H.port, 'OPTIONS', '/api/home', { ...HID, 'sec-fetch-site': 'same-origin' });
  ok(tls.body.includes(`http://${at('localhost')}<`) && tls.body.includes(`VIBESPACE_PUBLIC_URL=https://${MY}:8443<`), '② behind a proxy the page tells the hub\'s own port for localhost, and the proxy\'s for the address');
  ok(hid.status === 403 && hid.mark === 'stranger_name' && /text\/html/.test(hid.type) && hid.body.includes(`VIBESPACE_PUBLIC_URL=https://${MY}<`) && hid.body.includes('proxy_set_header Host $http_host;') && hid.body.includes(`http://${at('localhost')}<`), '② what such a page asks when its socket is refused is answered with the page, the address by the Origin\'s own scheme, and that the proxy must pass the Host', [hid.status, hid.type]);
  const none = SP.strangerAnswer({ method: 'GET', headers: { host: 'a b', accept: 'text/html' }, stranger: { from: 'host', name: '' } }).body; ok(!none.includes('VIBESPACE_PUBLIC_URL') && none.includes('VIBESPACE_PASSWORD'), '② what is no name at all is not told as an address');
  const Y = await hubOver(Auth, { names: () => ({ set: [`https://${MY}`] }) }), sock = async (h) => (await ask(Y.port, 'GET', '/ws', { ...WS, origin: `https://${MY}`, ...h })).status, L0 = at('127.0.0.1');
  const after = [await sock({ host: L0, 'sec-fetch-site': 'same-origin' }), await sock({ host: L0 }), await sock({ host: MY, 'x-forwarded-proto': 'https' })];
  ok(J(after) === '[101,401,101]', '② told its address, the hub opens the socket behind such a proxy; a browser that sends no Sec-Fetch-Site gets it only where the proxy passes the Host, as the page says', after);
  // the machine's own name, as the system tells it
  const os = require('os'), hn = os.hostname, own = []; try { os.hostname = () => 'vs.person.example'; own.push((await ask(H.port, 'GET', '/api/home', page('vs.person.example'))).status); } finally { os.hostname = hn; } own.push((await ask(H.port, 'GET', '/api/home', page('vs.person.example'))).status);
  ok(J(own) === '[200,403]', '② the machine\'s own name passes, whatever its ending, and only while it is that', own);
  // a private service's page (src/server/path-mounts.js): a door, its judge asks requestAuthed
  const svc = async (more) => { const auth = new Auth(freshDir()), app = express(), pm = require(path.join(REPO, 'src/server/path-mounts.js')).create({ getPortForwards: () => ({ pathMountTarget: () => ({ rec: { pathPublic: false }, localPort: null }) }), requestAuthed: (r) => auth.requestAuthed(r) }); auth.port = 3456; if (more) app.locals.refuseStranger = (a, b) => auth.refuseStranger(a, b); app.use(auth.middleware()); app.use('/svc', pm.handler); const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const o = []; for (const h of [SITE, at('localhost')]) { const a = await ask(srv.address().port, 'GET', '/svc/app/', { host: h, accept: 'text/html' }); o.push(a.status, a.mark); } srv.closeAllConnections?.(); await new Promise((r) => srv.close(r)); return J(o); };
  const sv = await svc(true), svWas = await svc(false);
  ok(sv === '[403,"stranger_name",502,""]' && svWas === '[401,"",502,""]', '② a private service asked by a stranger\'s name says so, with the page; RED (its own words): it asks for a login that this VibeSpace has none of', [sv, svWas]);
  // nobody is shut out by a press: the password goes only by a name that passes without it
  const gone = async (A, host, names = null) => { const G = await hubOver(A, { password: 'made-up-2', names }), c = `vs_token=${G.auth.issueToken('ua')}`, r = await press(G, host, { current: 'made-up-2', remove: true }, c), then = (await ask(G.port, 'GET', '/login', { host, accept: 'text/html' })).status; await G.close(); return `${r} ${G.auth.passwordEnabled} ${then}`; };
  const pw = [await gone(Auth, SITE), await gone(Auth, at('localhost')), await gone(Auth, MY, () => ({ set: [`https://${MY}`] }))], pwRed = await gone(M.load(AUTH, anchored(read(AUTH), 'const off = this._turnOffNo(req);', 'const off = this._turnOffNo();', 'the press\'s own name goes unasked'), 'shut-out').Auth, SITE);
  ok(pw[0] === 'signin-name true 200' && pw[1].startsWith('200 false') && pw[2].startsWith('200 false') && !pw[1].endsWith('403') && !pw[2].endsWith('403'), '② the password is not removed by a name that would be a stranger\'s then; at localhost, or once the address is told, it is', pw);
  ok(pwRed === '200 false 403', '② RED (the press\'s own name goes unasked): the password is gone, and the person before a closed door', pwRed);
  await Y.close();
  const evil = SP.strangerAnswer({ method: 'GET', headers: { accept: 'text/html' }, stranger: { from: 'host', name: '<img src=x>' + 'a'.repeat(400) } });
  ok(!evil.body.includes('<img') && !evil.body.includes('a'.repeat(200)), '② the name is shown escaped and cut');
  ok(warnedAt === 5 && warned.every((l) => !l.includes(SITE)), '② the journal says it, five times a minute at most, and never the name', warned.length);
  const DOORS = [['POST', '/api/agent/session-status'], ['GET', '/dav/x'], ['POST', '/hook/a'], ['GET', '/p/abc'], ['GET', '/svc/a/'], ['GET', '/vibespace-device.js'], ['POST', '/api/frontend/pair']], through = []; for (const [m, p] of DOORS) through.push((await ask(H.port, m, p, page(SITE))).code);
  ok(through.every((c) => c === 'served'), '② the doors that judge a secret of their own are asked as before, by any name', through);
  const S = await hubOver(Auth, { password: 'made-up-1' }), signed = [(await ask(S.port, 'GET', '/api/home', page(SITE))).status, (await ask(S.port, 'GET', '/', { host: SITE, accept: 'text/html' })).status, (await ask(S.port, 'GET', '/login', { host: SITE, accept: 'text/html' })).status, (await ask(S.port, 'GET', '/ws', { ...page(SITE), ...WS })).status];
  ok(J(signed) === '[401,302,200,401]', '② with a sign-in on, every name works as before: the sign-in decides', signed);
  // the reds: a copy of the gate over a copy of the class, or of the names
  const OPENS = "  const stranger = enabled ? null : strangerIn(req.headers, names || {});", SOCK = 'return !this.strangerName(req);';
  const doorCopy = M.write(DOOR, anchored(read(DOOR), OPENS, '  const stranger = null;', 'the class asks no name'), 'door-asks-none');
  const D = await hubOver(M.load(AUTH, anchored(read(AUTH), "require('./door.js')", `require(${J(doorCopy)})`, 'its class'), 'gate-asks-none').Auth), K = await hubOver(M.load(AUTH, anchored(read(AUTH), SOCK, 'return true;', 'the sockets\' judge asks no name'), 'socket-asks-none').Auth);
  const FWD = "  if (h.host != null) add('host', h.host);\n", trusting = M.write(NAMES, anchored(read(NAMES), FWD, "  if (h.host != null && h['x-forwarded-host'] == null) add('host', h.host);\n", 'the forwarded name instead of the Host'), 'forwarded-first');
  const doorF = M.write(DOOR, anchored(read(DOOR), "require('./own-names.js')", `require(${J(trusting)})`, 'its names'), 'door-forwarded'), F = await hubOver(M.load(AUTH, anchored(anchored(read(AUTH), "require('./own-names.js')", `require(${J(trusting)})`, 'its names'), "require('./door.js')", `require(${J(doorF)})`, 'its class'), 'gate-forwarded').Auth);
  const reds = [await rebound(D), await rebound(K)];
  ok(reds[0] === 'open open 401 open open 401' && reds[1] === '403 403 open 403 403 open', '② RED (nobody asks for the name, as it was): a website\'s page reads and writes; RED (the sockets do not ask): it holds a socket', reds);
  const plain = await ask(F.port, 'GET', '/api/home', { host: SITE, 'x-forwarded-host': 'localhost' }), now = await ask(H.port, 'GET', '/api/home', { host: SITE, 'x-forwarded-host': 'localhost' });
  ok(plain.code === 'served' && now.status === 403, '② RED (the forwarded name believed instead of the Host): a plain read passes with a header that any script can set', [plain.code, now.status]);
  // the door that asks a word only while a sign-in is on (src/routes/editor.js): without the word, the name decides
  const ED = 'src/routes/editor.js', editor = async (mod) => { const sent = [], auth = new Auth(freshDir()), app = express(); app.locals.authEnabled = false; app.locals.strangerName = (r) => auth.strangerName(r); app.use(auth.middleware()); app.use(express.json()); (mod.registerEditorRoutes || mod)(app, { activeSessions: new Map([['s1', { agentToken: 'vsst_made-up-word' }]]), wss: { clients: new Set([{ readyState: 1, send: (m) => sent.push(m) }]) }, WS_OPEN: 1, readSessionMeta: () => null, writeSessionMeta: () => { }, getRemoteFs: () => null });
    const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const go = (host, more = {}) => new Promise((resolve) => { const b = J({ file: '/work/a', signal: '/work/b' }), q = http.request({ host: '127.0.0.1', port: srv.address().port, method: 'POST', path: '/api/editor/open', agent: false, headers: { ...page(host), 'content-type': 'application/json', 'content-length': b.length, ...more } }, (r) => { r.resume(); r.on('end', () => resolve(r.statusCode)); }); q.on('error', () => resolve(0)); q.end(b); });
    const out = [await go(SITE), await go(at('127.0.0.1')), await go(SITE, { authorization: 'Bearer vsst_made-up-word' }), sent.length]; srv.closeAllConnections?.(); await new Promise((r) => srv.close(r)); return J(out); };
  const eNow = await editor(require(path.join(REPO, ED))), eRed = await editor(M.load(ED, anchored(read(ED), '  if (!ok && app.locals.strangerName && app.locals.strangerName(req))', '  if (false)', 'the editor\'s door asks no name'), 'editor-asks-none'));
  ok(eNow === '[403,200,200,2]', '② an editor is not opened for a website\'s page; for a shell of this machine, or with its conversation\'s word, it is', eNow);
  ok(eRed === '[200,200,200,3]', '② RED (that door asks no name): a website\'s page opens an editor in every window, on a file of its choice', eRed);
  const CR = 'src/server/csp-reports.js', report = async (mod) => { const dir = freshDir(), cr = mod.create({ dataDir: dir, log: { log() { }, warn() { }, error() { } } }), auth = new Auth(freshDir()), app = express(); app.locals.strangerName = (r) => auth.strangerName(r); app.use(auth.middleware()); app.post('/api/csp-report', cr.handler); const srv = http.createServer(app); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const b = J({ 'csp-report': { 'document-uri': 'https://a.example/', 'violated-directive': 'connect-src', 'blocked-uri': 'https://planted.example' } }), go = (host) => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port: srv.address().port, method: 'POST', path: '/api/csp-report', agent: false, headers: { ...page(host), 'content-type': 'application/csp-report', 'content-length': b.length } }, (r) => { r.resume(); r.on('end', () => resolve(r.statusCode)); }); q.on('error', () => resolve(0)); q.end(b); }); const out = [await go(SITE), await go(at('localhost'))]; srv.closeAllConnections?.(); await new Promise((r) => srv.close(r)); return out; };
  const cNow = await report(require(path.join(REPO, CR))), cRed = await report(M.load(CR, anchored(read(CR), "if (typeof asked === 'function' && asked(req)) return", 'if (false) return', 'the report door asks no name'), 'report-asks-none'));
  ok(cNow[0] === 403 && cNow[1] < 300, '② a website\'s page files no report either (each could be a notice with a name of its choice); the hub\'s own page does', cNow);
  ok(cRed[0] < 300, '② RED (that door asks no name): its report is taken', cRed);
  for (const x of [H, S, D, K, F]) await x.close();
}

console.log('③ the addresses it was told it has');
{
  const { create } = require(path.join(REPO, 'src/server/instance-url.js')), F = 'src/server/instance-url.js';
  const over = (make) => { const dir = freshDir(); fs.writeFileSync(path.join(dir, 'instance-url.json'), J({ desired: true, url: 'https://box.relay.example/', sub: 'box' })); return make({ dataDir: dir, port: 3456, plugins: null, serverSetting: (k) => (k === 'agentd.publicUrl' ? 'https://home.person.example' : null), httpsUrl: () => 'https://box.tail.example', portUrls: () => ['https://port.relay.example/'], authEnabled: () => false, broadcast: () => { }, log: () => { } }); };
  const was = process.env.VIBESPACE_PUBLIC_URL; process.env.VIBESPACE_PUBLIC_URL = 'http://env.person.example:8080/';
  try {
    const iu = over(create), H = await hubOver(Auth, { names: () => iu.ownNames() }), at = async (S) => { const o = []; for (const h of ['home.person.example', 'env.person.example:8080', 'box.tail.example', 'box.relay.example', 'port.relay.example', SITE]) o.push((await ask(S.port, 'GET', '/api/home', page(h))).status); return J(o); };
    const got = await at(H), RED = "never: [state.url, ...p].filter(Boolean) };", ri = over(M.load(F, anchored(read(F), 'return { set: [settingUrl(), envUrl(), ...own].filter(Boolean), ' + RED, 'return { set: [settingUrl(), envUrl(), ...own, state.url].filter(Boolean), never: [] };', 'the relay\'s address counts as told'), 'relay-is-own').create), R = await hubOver(Auth, { names: () => ri.ownNames() }), red = await at(R);
    ok(got === '[200,200,200,403,403,403]', '③ the setting, the environment and the hub\'s own https let their name in; the address made at the relay never does, the whole VibeSpace\'s or its port\'s', got);
    ok(red === '[200,200,200,200,403,403]', '③ RED (the relay\'s address counts as told): whoever knows it gets in', red);
    await H.close(); await R.close();
  } finally { if (was === undefined) delete process.env.VIBESPACE_PUBLIC_URL; else process.env.VIBESPACE_PUBLIC_URL = was; }
  const { PortForwardManager } = require(path.join(REPO, 'src/port-forward.js')), pf = new PortForwardManager({ hosts: { list: () => [], get: () => null }, dataDir: freshDir(), broadcast: () => { }, log: () => { }, hubPort: 3456, plugins: null }); clearInterval(pf._watch); pf._state.forwards = [{ id: 'a', hostId: '__local__', remotePort: 3456, publicUrl: 'https://p.relay.example/' }, { id: 'b', hostId: '__local__', remotePort: 8080, publicUrl: 'https://q.relay.example/' }, { id: 'c', hostId: '__local__', remotePort: 3456 }];
  const plan = require(path.join(REPO, 'src/tls-plan.js')).tlsPlan({ setting: 'files', port: 3456, env: { VIBESPACE_TLS_CERT: '/c', VIBESPACE_TLS_KEY: '/k' }, files: { envReadable: true, envNames: ['vs.cert.example', '*.cert.example'] }, tailscale: {}, now: 1 });
  ok(J(pf.hubUrls()) === '["https://p.relay.example/"]' && J(plan.names) === '["vs.cert.example","*.cert.example"]', '③ the address of VibeSpace\'s own port is told, no other port\'s; and every name of the person\'s certificate', [pf.hubUrls(), plan.names]);
  const WIRED = ['auth.ownNames = () => instanceUrl.ownNames();', 'auth.port = PORT;', 'portUrls: () => portForwards.hubUrls()', 'httpsNames: () => hub.names()', 'app.locals.strangerName = (req) => auth.strangerName(req);', 'app.locals.refuseStranger = (req, res) => auth.refuseStranger(req, res);'], s = read('server.js'), m = read('src/interface/main.js');
  ok(WIRED.every((x) => s.split(x).length === 2) && m.split('ownNames: () => ({ machine: os.hostname(), set: [process.env.VIBESPACE_PUBLIC_URL] })').length === 2, '③ the hub and the separated form hand them over, once each', WIRED.filter((x) => s.split(x).length !== 2));
}

console.log('④ the separated form\'s sign-in road');
{
  const SG = 'src/interface/signin.js', heard = [], say = { log() { }, warn: (l) => { heard.push(String(l)); }, error() { } };
  const road = async (mod) => { const file = path.join(freshDir(), 'auth.json'), t = mod.create({ file, log: say, port: 3456, ownNames: () => ({ machine: 'box', set: ['https://home.person.example'] }) }); await t.load(); const srv = http.createServer((req, res) => { if (!t.road(req, res, { secure: false, addr: '127.0.0.1', port: 1 })) { req.resume(); res.end('{"code":"relayed"}'); } }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
    const set = (host) => new Promise((resolve) => { const b = J({ newPassword: 'taken-over-1' }), q = http.request({ host: '127.0.0.1', port, method: 'POST', path: '/api/auth/set-password', agent: false, headers: { ...page(host), 'content-type': 'application/json', 'content-length': b.length } }, (r) => { r.resume(); r.on('end', () => resolve(r.statusCode)); }); q.on('error', () => resolve(0)); q.end(b); });
    const first = await set(SITE), on = t.enabled, then = await set('home.person.example'); srv.closeAllConnections?.(); await new Promise((r) => srv.close(r)); await t.flushed?.(); return J([first, on, then, t.enabled]); };
  const now = await road(require(path.join(REPO, SG))), red = await road(M.load(SG, anchored(read(SG), 'names: enabled() ? null : { port, ...ownNames() } });\n    if (d.kind === \'stranger\')', 'names: enabled() ? null : { port, ...ownNames() } });\n    if (false)', 'the road asks no name'), 'road-asks-none'));
  ok(now === '[403,false,200,true]', '④ a stranger\'s page sets no password on a VibeSpace that has none; a page under its own address does', now);
  const told = heard.filter((l) => /by a name a website could use/.test(l)); ok(told.length === 1 && !told[0].includes(SITE), '④ …and its journal says so, without the name', heard);
  ok(/^\[200,true/.test(red), '④ RED (the road asks no name): the stranger\'s page set it, and shut the person out', red);
}
console.log('⑤ a page behind a proxy that hides the name');
{
  const { pathToFileURL } = await import('node:url'), WS_F = 'src/lib/ws.js', file = M.write(WS_F, anchored(read(WS_F), "import { metric } from './telemetry-client.js';", 'const metric = () => { };', 'its measures'), 'page-socket'), { WsManager } = await import(pathToFileURL(file).href);
  const was = ['location', 'WebSocket', 'fetch', 'document', 'DOMParser'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]), put = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  const scene = async ({ opens = false, status = 403, mark = 'stranger_name', home = 200, Manager = WsManager } = {}) => {
    const asked = [], shown = { nodes: null }, loc = { protocol: 'https:', host: 'my.site.example', href: '', reloads: 0, reload() { this.reloads++; } }; put('location', loc);
    put('WebSocket', class { constructor() { setTimeout(() => { if (opens) this.onopen?.(); this.onclose?.({ code: 1006 }); }, 1); } send() { } });
    put('fetch', async (u, o = {}) => { asked.push(`${o.method || 'GET'} ${u}`); return o.method ? { status, ok: status < 300, headers: { get: (k) => (/refused/i.test(k) ? mark : 'text/html; charset=utf-8') }, text: async () => 'the refusal' } : { status: home, ok: home < 300 }; });
    put('DOMParser', class { parseFromString(t) { return { body: { childNodes: ['why', 'ways'], style: { cssText: 'font:x' } } }; } });
    put('document', { body: { replaceChildren: (...n) => { shown.nodes = n; }, style: {} } });
    const m = new Manager(); m.connect = () => { }; await new Promise((r) => setTimeout(r, 60)); const cut = J([asked, shown.nodes]); if (shown.nodes) m.ws.onopen(); return `${cut}${loc.reloads ? ' reloaded' : ''}`;
  };
  try {
    const ASKED = ['GET /api/home', 'OPTIONS /api/home'], TOLD = J([ASKED, ['why', 'ways']]) + ' reloaded', got = [await scene(), await scene({ opens: true }), await scene({ status: 200 }), await scene({ opens: true, home: 403 }), await scene({ mark: null }), await scene({ status: 502, mark: null })];
    ok(got[0] === TOLD, '⑤ a page that was served and whose socket never opened: it asks once in a way that carries the name, and shows the hub\'s page that says why; when a socket opens after all, the page is loaded anew', got[0]);
    ok(got[1] === J([['GET /api/home'], null]) && got[2] === J([ASKED, null]), '⑤ a socket that was open and fell asks nothing more, and where the name is not refused the page stays', got.slice(1, 3));
    ok(got[3] === TOLD, '⑤ a page that was open when its name stopped passing (its reads are refused now) is told too', got[3]);
    ok(got[4] === J([ASKED, null]) && got[5] === got[4], '⑤ a refusal that is not the hub\'s, a proxy\'s own page, never takes the app\'s place', got.slice(4));
    const anyF = M.write(WS_F, anchored(anchored(read(WS_F), "import { metric } from './telemetry-client.js';", 'const metric = () => { };', 'its measures'), " || r.headers.get('X-VibeSpace-Refused') !== 'stranger_name'", '', 'whose refusal it is goes unasked'), 'page-any-refusal'), any = await scene({ mark: null, Manager: (await import(pathToFileURL(anyF).href)).WsManager });
    ok(any === TOLD, '⑤ RED (whose refusal it is goes unasked): a proxy\'s own page takes the app\'s place', any);
  } finally { for (const [k, d] of was) { if (d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; } }
}
report();
