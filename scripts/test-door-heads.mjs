#!/usr/bin/env node
// test-door-heads — ANOTHER'S HEAD NEVER ENDS THE HUB, at the two doors beside the Web view's own (row B-9d93's class; lane bl-tests-chrome):
//   a MOUNTED SERVICE (src/server/path-mounts.js, /svc/<name>/, public or behind the sign-in) and THE HUB'S FORWARDER (src/server/egress-proxy.js,
//   the road of an agent's browser with an allowlist or a proxy of its own). Node's writer throws at a head it refuses: a promise of trailers on
//   a message of a stated length or none, a status below 100, a download's name of some letters behind a length. Thrown inside a request's or an
//   answer's own event nobody hears it, and the hub ends (server.js's uncaught-error road). What a site answers at the Web view's door:
//   test-proxy-site-faults; what its caller asks: here.
//   ① one hub under every fault, each door, both directions: it stays up, and each caller has an answer: whole where the head can be put right,
//     the door's own 502 where it cannot, and where the service opens a socket nobody asked for (Node then says nothing at all). A refused head
//     closes its service's connection; an answer that dies in its middle ends the caller's; a CONNECT to a port past the last is refused
//   ② RED: the release's copies, a hub a fault: it ENDS, each by that fault's own error; and the one that says nothing leaves its caller waiting
//   ③ a download's name that Node turns into header lines of the service's own making (a cookie on the hub's address): it goes out as it came;
//     RED: planted at a mounted service; at the forwarder it is one of ②'s
//   ④ what is no fault is as on the release's copies, line by line; a service that sends bytes behind a whole answer is heard to its end (r16132)
//   ⑤ the same name in a caller's own request, at the forwarder (with a proxy of the profile's own and without), the Web view and a mounted service: one
//     request goes on. RED: a second one, written by the caller, arrives behind it, past the forwarder's list of allowed sites
//   ⑥ a body behind any method goes on to a mounted service framed as its caller framed it. RED: a GET's body arrives as a request of its own; a JSON body never
//   ⑦ a caller that leaves in the middle (a stream, a pressed one, an upload, one the service has refused already) ends the service's side, and one gone before the door asks it nothing; a request handed over whole arrives whole. RED each
// THE HUB IS A CHILD of this suite (its doors alone, behind the hub's compressor), so that a red can die. The service and the site are one
// loopback stand-in that answers word for word, and for ⑤ to ⑦ a server of Node's own, which reads what it is sent as a service does. Run: node scripts/test-door-heads.mjs
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { anchored, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { ok, report } = checker();
const WAIT_MS = 20000, LOOK_MS = 400;   // WAIT_MS: an expiry, never a bound a green leg is judged by · LOOK_MS: how long the red that waits is looked at
const until = async (fn, ms = WAIT_MS) => { const end = Date.now() + ms; for (;;) { const v = fn(); if (v) return v; if (Date.now() > end) return v; await new Promise((r) => setTimeout(r, 5)); } };

// ── THE SERVICE, AND THE SITE: every answer word for word, `heard` = the last head it was asked with, by its path
const NAMED = 'inline; filename="\u560d\u560aSet-Cookie: planted=1"';   // two letters whose bytes pass every check, and whose low bytes are a line's end
const REPORT = 'attachment; filename="年度报告.txt"';   // an ordinary name, sent plainly
const T = 'Content-Type: text/plain\r\n', SAYS = {
  '/trailer': `HTTP/1.1 200 OK\r\n${T}Trailer: X-Sum\r\nContent-Length: 2\r\n\r\nhi`,
  '/status042': `HTTP/1.1 042 Odd\r\n${T}Content-Length: 2\r\n\r\nhi`,
  '/switch': 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: other\r\nConnection: Upgrade\r\n\r\n',
  '/named': `HTTP/1.1 200 OK\r\n${T}Content-Length: 2\r\nContent-Disposition: ${NAMED}\r\n\r\nhi`,
  '/report': `HTTP/1.1 200 OK\r\n${T}Content-Length: 2\r\nContent-Disposition: ${REPORT}\r\n\r\nhi`,
  // no fault
  '/fine': `HTTP/1.1 200 OK\r\n${T}X-One: 1\r\nx-two: 2\r\nContent-Length: 2\r\n\r\nhi`,
  '/headed': `HTTP/1.1 200 OK\r\n${T}X-One: 1\r\nContent-Length: 2\r\n\r\nhi`,   // a HEAD is answered with the body too (an old server's way)
  '/chunks': `HTTP/1.1 200 OK\r\n${T}Transfer-Encoding: chunked\r\n\r\n2\r\nhi\r\n0\r\n\r\n`,
  '/tothe': `HTTP/1.1 200 OK\r\n${T}\r\nhi`,   // framed by the end of its connection
  '/file': `HTTP/1.1 200 OK\r\n${T}Content-Length: 2\r\nContent-Disposition: attachment; filename="a b.txt"; filename*=UTF-8''%e4%b8%ad.txt\r\n\r\nhi`,
  '/cookies': `HTTP/1.1 200 OK\r\n${T}Set-Cookie: a=1; Path=/\r\nSet-Cookie: b=2; HttpOnly\r\nContent-Length: 2\r\n\r\nhi`,
  '/go': 'HTTP/1.1 302 Found\r\nLocation: /next\r\nContent-Length: 0\r\n\r\n',
  '/none': 'HTTP/1.1 204 No Content\r\nX-One: 1\r\n\r\n',
  '/same': 'HTTP/1.1 304 Not Modified\r\nETag: "a"\r\n\r\n',
  '/trailed': `HTTP/1.1 200 OK\r\n${T}Transfer-Encoding: chunked\r\nTrailer: X-Sum\r\n\r\n2\r\nhi\r\n0\r\nX-Sum: 9\r\n\r\n`,   // a lawful promise, kept
  '/coded': `HTTP/1.1 200 OK\r\n${T}Transfer-Encoding: identity\r\n\r\nhi`,   // a coding that frames nothing: its end is its connection's
  '/dies': `HTTP/1.1 200 OK\r\n${T}Content-Length: 10\r\n\r\nhi`,   // and then its connection ends, eight bytes short
  '/no': `HTTP/1.1 404 Not Found\r\n${T}Content-Length: 2\r\n\r\nno`,
};
const ENDS = ['/tothe', '/coded', '/dies'], heard = new Map(), over = [], conns = new Set();   // over: the paths whose connection is closed, here
const service = net.createServer((s) => {
  conns.add(s); let u = ''; s.on('error', () => { }); s.on('close', () => { conns.delete(s); over.push(u); });
  s.on('data', (d) => { const m = /^[A-Z]+ (\S+) HTTP/.exec(String(d)); if (!m) return; u = m[1].replace(/^http:\/\/[^/]+/, '').split('?')[0]; heard.set(u, String(d)); const says = SAYS[u] || SAYS['/no']; s.write(/^HEAD /.test(String(d)) && u !== '/headed' ? says.slice(0, says.indexOf('\r\n\r\n') + 4) : says); if (ENDS.includes(u)) s.end(); });
});
await new Promise((r) => service.listen(0, '127.0.0.1', r)); const SP = service.address().port;
// …and a real one: `took` = every request it read to its end, `stands` = the paths whose connection is open, `holds` = the answers it keeps back
const took = [], stands = new Set(), holds = new Map();
const real = http.createServer((req, res) => {
  const u = req.url, h = req.headers, parts = []; stands.add(u); req.socket.once('close', () => stands.delete(u)); req.on('error', () => { });
  if (u.startsWith('/stream')) { res.writeHead(200, { 'content-type': 'text/plain' }); res.write('one'); return; }   // never ended by the service
  if (u.startsWith('/hold')) { holds.set(u, res); return; }
  if (u.startsWith('/early')) { res.writeHead(413, { 'content-length': 2 }); res.end('no'); return; }   // answered whole, the upload still coming
  req.on('data', (d) => parts.push(d)); req.on('end', () => { took.push({ u, body: Buffer.concat(parts).toString(), length: h['content-length'], coding: h['transfer-encoding'], named: h['content-disposition'] }); res.end('ok'); });
});
real.keepAliveTimeout = 0; await new Promise((r) => real.listen(0, '127.0.0.1', r)); const RP = real.address().port;
const got = (end) => took.find((x) => x.u.endsWith(end));

// ── THE HUB: a child, no handler for an uncaught error: Node ends it, as server.js's own does
const DIR = scratchDir('door-heads'), CHILD = path.join(DIR, 'hub.cjs');
fs.writeFileSync(CHILD, `'use strict';
// the hub's doors alone (test-door-heads): argv = the path-mounts, the egress-proxy and the proxy-pass module (the tree's, or a copy), the repo, the two services' ports, server.js's rule of the bodies it leaves unread
const [mounts, egress, page, repo, to, real, rule] = process.argv.slice(2);
const rq = require('module').createRequire(repo + '/package.json'), express = rq('express'), compression = rq('compression');
const web = require(page).answered(rq('unblocker'), { prefix: '/proxy/' });
const door = require(mounts).create({ getPortForwards: () => ({ pathMountTarget: (name) => ({ localPort: Number(name === 'real' ? real : to), rec: { pathMount: 'app', pathPublic: true } }) }), requestAuthed: () => false });
const made = (more) => require(egress).create({ allow: () => ({ allow: true }), resolve: () => '127.0.0.1', log: { log() { } }, ...more });
const over = (port) => made({ upstream: () => ({ scheme: 'http', host: '127.0.0.1', port: Number(port) }) }), forwarder = made(), own = over(to), far = over(real);   // own, far: that of a profile with a proxy of its own
const app = express();
const json = express.json({ limit: '50mb' }), unread = new RegExp(rule);
app.use(compression());
app.use((req, res, next) => (unread.test(req.path) ? next() : json(req, res, next)));
app.use((req, res, next) => (req.url.includes('/stream-late') ? req.socket.once('close', () => setImmediate(next)) : next()));   // a sign-in still being asked about when its caller leaves
app.use('/svc', door.handler);
app.use(web);
const s = require('http').createServer(app);
s.on('connection', (c) => { const from = c.remotePort; c.once('close', () => process.stdout.write('GONE ' + from + '\\n')); });   // Node's own listener came first: the door has heard it
Promise.all([forwarder.listen(), own.listen(), far.listen()]).then(([site, own, far]) => s.listen(0, '127.0.0.1', () => process.stdout.write('READY ' + JSON.stringify({ svc: s.address().port, site, own, far }) + '\\n')));
process.stdin.on('data', (d) => { const a = require('http').globalAgent; a.maxSockets = Number(d) || Infinity; for (const idle of Object.values(a.freeSockets)) for (const c of idle) c.destroy(); process.stdout.write('MAX ' + Number(d) + '\\n'); });   // how many connections a service is given at once
process.stdin.on('end', () => process.exit(0));   // the suite's own end is this child's
`);
const children = new Set(); process.on('exit', () => { for (const c of children) endChild(c); });
async function hub([mounts, egress, page, rule]) {
  const c = spawn(process.execPath, [CHILD, mounts, egress, page, REPO, String(SP), String(RP), rule], { stdio: ['pipe', 'pipe', 'pipe'] }), h = { out: '', code: null }; children.add(c);
  c.stdin.on('error', () => { }); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { h.out += d; });
  c.on('close', (code, sig) => { h.code = code === null ? sig : code; children.delete(c); });
  const ready = await until(() => /^READY (.*)\n/m.exec(h.out) || h.code !== null);
  if (!ready || ready === true) throw new Error('the child hub did not start: ' + h.out.slice(0, 800));
  h.ports = JSON.parse(ready[1]); h.gone = (a) => h.out.includes(`GONE ${a.from}\n`); h.most = async (n) => { const was = h.out.split('MAX ').length; c.stdin.write(`${n}\n`); await until(() => h.out.split('MAX ').length > was); }; h.end = async () => { c.stdin.end(); await until(() => h.code !== null); };
  return h;
}
/** one ask of a caller's own words, at a door: its answer as it came, and whether its connection is over */
const ask = (h, door, p, { method = 'GET', lines = '', body = '', to = null, stays = false } = {}) => {   // stays: its connection may serve another request
  const far = `http://site.example.com:${SP}${p}`, a = { door, p, text: '', over: false, sent: false, from: 0 }, at = to || { svc: `/svc/app${p}`, site: far, own: far, web: `/proxy/http://127.0.0.1:${SP}${p}` }[door], c = net.connect(h.ports[door === 'web' || door === 'real' ? 'svc' : door], '127.0.0.1', () => { a.from = c.localPort; c.write(`${method} ${at} HTTP/1.1\r\nHost: hub.example.com\r\n${lines}Connection: ${stays ? 'keep-alive' : 'close'}\r\n\r\n${body}`, () => { a.sent = true; }); });
  c.setEncoding('latin1'); c.on('data', (d) => { a.text += d; }); c.on('error', () => { a.over = true; }); c.on('close', () => { a.over = true; }); a.leave = () => c.destroy(); return a;
};
const answered = async (...x) => { const a = ask(...x); await until(() => a.over); const [head, ...rest] = a.text.split('\r\n\r\n'), [first, ...ls] = head.split('\r\n'); return { door: a.door, p: a.p, status: Number((first || '').split(' ')[1]) || 0, lines: ls, body: rest.join('\r\n\r\n'), over: a.over }; };
const has = (a, name) => a.lines.filter((l) => l.toLowerCase().startsWith(name + ':')), brief = (a) => `${a.door}${a.p} ${a.status} ${a.lines.join(' | ')} › ${a.body.slice(0, 120)}`;

const PM = 'src/server/path-mounts.js', EG = 'src/server/egress-proxy.js', PP = 'src/server/proxy-pass.js', MUT = mutantCopies('door-heads', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const copy = (f, pairs, tag = 'release') => MUT.write(f, pairs.reduce((t, [from, to, name]) => anchored(t, from, to, name), read(f)), tag);
const RULE = (/OWN_BODY_RE = \/(\^.*?)\/;/.exec(read('server.js')) || [])[1] || '$^', RULE_WAS = RULE.replace('svc\\/|', '');
const HANDED = 'if (!whole || (came && !body)) return cut();', LEAVES = '    req.socket.prependOnceListener(\'close\', left); up.once(\'close\', () => req.socket.removeListener(\'close\', left));\n', ASKS = 'const headers = headOf(req.headers);';
const TREE = [...[PM, EG, PP].map((f) => path.join(REPO, f)), RULE], WAS = !read(PM).includes('headOf(') ? TREE : [copy(PM, [   // the release's lines (a tree that has none of the cure is the release's own copy)
  [ASKS, 'const headers = { ...req.headers }; delete headers[\'content-length\'];', 'the caller\'s head as it came but for its length, at the mount'],
  [LEAVES, '', 'the caller that is gone, at the mount'],
  ['else if (came && !came.complete) { came.unpipe(res); endBroken(res); } };', 'else try { res.destroy(); } catch { } };', 'an error behind a head that is out, at the mount'],
  ['    if (req.socket.destroyed) return;', '', 'the caller gone before the door'],
  ['const h = headOf(ur.headers);', 'const h = { ...ur.headers };', 'the service\'s head put right'],
  ['      if (!headFits(ur.statusCode, h)) { ur.destroy(); return failed(\'its answer cannot be handed on\'); }\n', '', 'the service\'s head asked first'],
  ['    up.on(\'close\', () => { if (!res.headersSent) failed(\'it ended without an answer\'); });\n', '', 'the service that says nothing'],
  ['      ur.on(\'close\', () => { if (!ur.complete) endBroken(res); });', '', 'the service that dies inside its answer'],
]), copy(EG, [
  [ASKS, 'const headers = { ...req.headers };', 'the caller\'s head as it came, at the forwarder'],
  ['const h = headOf({ ...ur.headers, connection: \'close\' });', 'const h = { ...ur.headers, connection: \'close\' };', 'the site\'s head put right'],
  ['          if (!headFits(ur.statusCode, h)) { ur.destroy(); return upFailed(new Error(\'its answer cannot be handed on\')); }\n', '', 'the site\'s head asked first'],
  ['        up.on(\'close\', () => { if (!res.headersSent) upFailed(new Error(\'it ended without an answer\')); });', '', 'the site that says nothing'],
  ['          ur.on(\'close\', () => { if (!ur.complete) endBroken(res); });', '', 'the site that dies inside its answer'],
  ['const port = m && Number(m[2]) <= 65535 ? Number(m[2]) : 0;', 'const port = m ? Number(m[2]) : 0;', 'the port past the last'],
]), copy(PP, [
  ['ask.data = data; data.headers = headOf(data.headers); }', 'ask.data = data; }', 'the caller\'s head as it came, at the Web view'],
]), RULE_WAS];
const LEFT = [copy(PM, [['{ ur.destroy(); return failed(', '{ return failed(', 'the refused head\'s connection, at the mount'], [ASKS, 'const headers = { ...req.headers };', 'its length kept, and the head as it came'], [HANDED, 'return cut();', 'the request ended at once'], [LEAVES, '    res.on(\'close\', () => { if (!res.writableFinished) left(); });\n', 'the reply heard alone']], 'left'), copy(EG, [['{ ur.destroy(); return upFailed(new Error(\'its', '{ return upFailed(new Error(\'its', 'the refused head\'s connection, at the forwarder']], 'left'), TREE[2], RULE];
const DOORS = ['svc', 'site'], PROMISE = { lines: 'Trailer: X-Sum\r\n' }, WIDE = { method: 'CONNECT', to: 'site.example.com:99999' };
const FAULTS = DOORS.flatMap((d) => [[d, '/fine', PROMISE, 'ERR_HTTP_TRAILER_INVALID', 'a caller\'s promise of trailers'], [d, '/trailer', {}, 'ERR_HTTP_TRAILER_INVALID', 'an answer\'s'], [d, '/status042', {}, 'ERR_HTTP_INVALID_STATUS_CODE', 'a status of 042']]).concat([['web', '/fine', PROMISE, 'ERR_HTTP_TRAILER_INVALID', 'a caller\'s promise of trailers'],
  ['own', '/trailer', {}, 'ERR_HTTP_TRAILER_INVALID', 'an answer\'s promise, through the profile\'s own proxy'], ['site', '', WIDE, 'ERR_SOCKET_BAD_PORT', 'a CONNECT to port 99999'], ['site', '/named', {}, 'ERR_INVALID_CHAR', 'a download\'s name'], ['site', '/report', {}, 'ERR_INVALID_CHAR', 'an ordinary Chinese file name']]);
try {
  const [now, was, left] = await Promise.all([hub(TREE), hub(WAS), hub(LEFT)]), HI = '2\r\nhi\r\n0\r\n\r\n';   // HI: the two letters as one chunk, and the end of it

  // ① ONE HUB UNDER EVERY FAULT
  for (const d of DOORS) {
    over.length = 0;
    const name = d === 'svc' ? 'a mounted service' : 'the forwarder', asked = await answered(now, d, '/fine', PROMISE), told = heard.get('/fine') || '', promised = await answered(now, d, '/trailer'), odd = await answered(now, d, '/status042'), none = await answered(now, d, '/switch'), shut = await until(() => over.includes('/status042'));
    const died = await answered(now, d, '/dies'), trailed = await answered(now, d, '/trailed'), coded = await answered(now, d, '/coded');
    ok(asked.status === 200 && asked.body === 'hi' && told.startsWith('GET /fine ') && !/^trailer:/im.test(told), `① ${name}: a caller that promises trailers and sends no chunks is answered, and the promise goes no further`, [brief(asked), told]);
    ok(promised.status === 200 && promised.body === 'hi' && has(promised, 'trailer').length === 0, `① ${name}: an answer of a stated length that promises trailers arrives whole, without the promise`, brief(promised));
    ok(odd.status === 502 && odd.over && odd.body.includes('its answer cannot be handed on') && shut === true, `① ${name}: an answer with a status of 042: the door's own 502 says so, and the service's connection is closed`, [brief(odd), shut]);
    ok(none.status === 502 && none.over && none.body.includes('it ended without an answer'), `① ${name}: a 101 nobody asked for: the door's own 502, never a caller that waits`, brief(none));
    ok(died.status === 200 && died.over && died.body.length < 10 && has(died, 'content-length').join().endsWith(' 10'), `① ${name}: an answer that dies in its middle: the caller's ends there, short of its length, never a caller that waits`, brief(died));
    ok(trailed.status === 200 && trailed.over && trailed.body === HI && has(trailed, 'trailer').length === 0, `① ${name}: a chunked answer with trailers, a lawful one: its body is whole and its end is said`, brief(trailed));
    ok(coded.status === 200 && coded.over && coded.body === HI && has(coded, 'transfer-encoding').length === 1 && / chunked$/i.test(has(coded, 'transfer-encoding')[0]), `① ${name}: a transfer coding that frames nothing goes no further, and the answer's end is said`, brief(coded));
  }
  const viewed = await answered(now, 'web', '/fine', PROMISE);
  ok(viewed.status === 200 && viewed.body === 'hi' && !/^trailer:/im.test(heard.get('/fine') || ''), '① the Web view: a caller that promises trailers is answered, and the promise goes no further', [brief(viewed), heard.get('/fine')]);
  const through = await answered(now, 'own', '/trailer'), oddThrough = await answered(now, 'own', '/status042'), wide = await answered(now, 'site', '', WIDE);
  ok(through.status === 200 && through.body === 'hi' && has(through, 'trailer').length === 0 && oddThrough.status === 502 && oddThrough.body.includes('its answer cannot be handed on'), '① the forwarder of a profile with a proxy of its own: the same two answers, the same', [brief(through), brief(oddThrough)]);
  ok(wide.status === 403 && wide.over && wide.body.includes('no port'), '① the forwarder: a CONNECT to port 99999 is refused as one that names no port', brief(wide));

  // ③ A DOWNLOAD'S NAME (the release's hub first: it is the one that lives)
  const asCame = Buffer.from(NAMED).toString('latin1'), named = await Promise.all(DOORS.map((d) => answered(now, d, '/named'))), planted = await answered(was, 'svc', '/named');
  ok(named.every((a) => a.status === 200 && a.body === 'hi' && has(a, 'set-cookie').length === 0 && has(a, 'content-disposition').join() === `content-disposition: ${asCame}`), '③ a download\'s name whose bytes Node, writing it after the length, turns into a line\'s end: it goes out as it came, and no line of the service\'s own making, at both doors', named.map(brief));
  ok(has(planted, 'set-cookie').length === 1 && has(planted, 'set-cookie')[0].includes('planted=1'), '③ RED (the release\'s copy of the mounted service; at the forwarder Node checks the letters, and the same name ENDS the hub, ②; it rests on Node\'s own way of writing that header: a Node that writes it as any other turns this one red, and no fault of the hub\'s): the name ends its line, and a cookie the service wrote stands in the hub\'s own answer', brief(planted));

  const plain = await Promise.all(DOORS.map((d) => answered(now, d, '/report'))), cut = await answered(was, 'svc', '/report'), whole8 = `content-disposition: ${Buffer.from(REPORT).toString('latin1')}`;
  ok(plain.every((a) => a.status === 200 && a.body === 'hi' && has(a, 'content-disposition').join() === whole8), '③ an ordinary Chinese file name, sent plainly behind the length: it arrives in the site\'s own bytes, at both doors', plain.map(brief));
  ok(cut.status === 200 && has(cut, 'content-disposition').length === 1 && has(cut, 'content-disposition').join() !== whole8, '③ RED (the release\'s copy of the mounted service): each letter is cut to one byte; at the forwarder it is one of ②\'s', brief(cut));

  // ④ WHAT IS NO FAULT
  const FINE = ['/fine', '/chunks', '/tothe', '/file', '/cookies', '/go', '/none', '/same', '/nowhere'], face = (a) => JSON.stringify([a.status, a.lines.filter((l) => !/^date:/i.test(l)).sort(), a.body]), other = [];
  for (const d of DOORS) for (const [p, o] of [...FINE.map((x) => [x]), ['/fine', { method: 'HEAD' }], ['/fine', { method: 'POST', lines: 'Transfer-Encoding: chunked\r\n', body: '0\r\n\r\n' }]]) { const a = await answered(now, d, p, o), b = await answered(was, d, p, o); if (!(a.status > 0) || face(a) !== face(b)) other.push([(o && o.method) || 'GET', brief(a), brief(b)]); }
  ok(other.length === 0, `④ ${DOORS.length * (FINE.length + 2)} answers with no fault (a length, chunks, neither, a file's name, cookies, a redirect, a 204, a 304, a 404, a HEAD, a chunked upload; both doors): the status, every line and the body as on the release's copies`, other);

  const headed = await Promise.all(DOORS.map((d) => answered(now, d, '/headed', { method: 'HEAD' }))), emptied = await answered(was, 'svc', '/headed', { method: 'HEAD' });
  ok(headed.every((a) => a.status === 200 && has(a, 'x-one').length === 1 && a.body === ''), '④ a service that sends more behind a whole answer (a HEAD answered with a body): the answer arrives, at both doors', headed.map(brief));
  ok(emptied.status === 0 && emptied.over, '④ RED (the release\'s copy of the mounted service): the caller\'s answer is empty', brief(emptied));
  // ⑤ THE SAME NAME, ASKED: a caller's own request (a page's fetch may write that header), its length before it. What a door writes is read by a real server
  const EOL = '\u560d\u560a', TO = (d, p) => (d === 'real' ? `/svc/real${p}` : d === 'web' ? `/proxy/http://127.0.0.1:${RP}${p}` : `http://site.example.com:${RP}${p}`);
  const plant = (h, d, tag) => { const hidden = `/hidden-${tag}-${d}`, name = `x${EOL}${EOL}hiGET ${d === 'far' ? 'http://hidden.example.com' : ''}${hidden} HTTP/1.1${EOL}Host: hidden.example.com${EOL}Content-Length: 2`, p = `/plain-${tag}-${d}`; return { d, p, hidden, name: Buffer.from(name).toString('latin1'), a: ask(h, d, p, { method: 'POST', to: TO(d, p), lines: `Content-Length: 2\r\nContent-Disposition: ${name}\r\n`, body: 'hi' }) }; };
  const ASKED = ['site', 'far', 'web', 'real'], one = ASKED.map((d) => plant(now, d, 'now')); await until(() => one.every((x) => x.a.over));
  const oneOf = (x) => { const r = got(x.p); return !!r && r.body === 'hi' && r.named === x.name && !got(x.hidden) && x.a.text.startsWith('HTTP/1.1 200 '); };
  ok(one.every(oneOf), '⑤ a caller\'s request that names a file so, behind its length (the forwarder, the same through the profile\'s own proxy, the Web view, a mounted service): one request goes on, its line as it came', one.map((x) => [x.d, got(x.p), got(x.hidden), x.a.text.slice(0, 200)]));
  const two = ['site', 'far', 'web'].map((d) => plant(was, d, 'was')).concat(plant(left, 'real', 'left')); await until(() => two.every((x) => got(x.hidden)));
  ok(two.every((x) => got(x.hidden)), '⑤ RED (the release\'s copies; at the mounted service, one that keeps the length and not the rule; it rests on Node\'s way of writing that header, as ③ does): a second request of the caller\'s own writing arrives, through the profile\'s proxy one to a site the forwarder was never asked for', two.map((x) => [x.d, got(x.p), got(x.hidden)]));

  // ⑥ A BODY BEHIND ANY METHOD, at a mounted service: its bytes read as a request where nothing frames them
  const inner = (tag) => `GET /second-${tag} HTTP/1.1\r\nHost: x\r\n\r\n`, sends = (h, tag, method, coded) => { const b = inner(tag), p = `/framed-${tag}`; return { p, b, coded, a: ask(h, 'real', p, { method, to: TO('real', p), stays: true, lines: coded ? 'Transfer-Encoding: chunked\r\n' : `Content-Length: ${b.length}\r\n`, body: coded ? `${b.length.toString(16)}\r\n${b}\r\n0\r\n\r\n` : b }) }; };
  const JSONED = { method: 'POST', stays: true, lines: 'Content-Type: application/json\r\nContent-Length: 7\r\n', body: '{"n":7}' }, says = (h, tag) => ask(h, 'real', '', { ...JSONED, to: TO('real', `/json-${tag}`) });
  const framed = [sends(now, 'get', 'GET', false), sends(now, 'delete', 'DELETE', false), sends(now, 'chunks', 'GET', true)], said = says(now, 'now'), odder = await answered(now, 'svc', '/fine', { lines: 'Transfer-Encoding: identity\r\n', body: 'hi' });
  await until(() => framed.every((x) => got(x.p)) && got('/json-now'));
  ok(framed.every((x) => { const r = got(x.p); return !!r && r.body === x.b && (x.coded ? r.coding === 'chunked' && r.length === undefined : r.length === String(x.b.length) && r.coding === undefined); }) && !took.some((r) => r.u.startsWith('/second')), '⑥ a GET\'s and a DELETE\'s body of a stated length, and a GET\'s in chunks, whose bytes are a request: each arrives as the body it is, framed as its caller framed it', framed.map((x) => got(x.p)));
  ok((got('/json-now') || {}).body === '{"n":7}' && got('/json-now').length === '7' && RULE_WAS !== RULE, '⑥ a JSON body arrives too (server.js leaves it unread)', got('/json-now'));
  ok(odder.status === 400, '⑥ a request whose transfer coding frames nothing is refused by Node\'s own reader, before any door', brief(odder));
  const bare = sends(was, 'was', 'GET', false), unsaid = says(was, 'was'); await until(() => got('/second-was') && got('/json-was'));
  ok(!!got('/second-was') && got(bare.p).body === '', '⑥ RED (the release\'s copy): the GET\'s body arrives at the service as a second request', took.filter((r) => /-was$/.test(r.u)));
  ok((got('/json-was') || {}).body === '', '⑥ RED (the release\'s rule): the hub read the JSON itself, and the service has none of it', got('/json-was'));

  // ⑦ A CALLER THAT LEAVES
  const leaves = async (h, tag) => {
    const LIVE = [['/stream', {}], ['/stream-pressed', { lines: 'Accept-Encoding: gzip\r\n' }], ['/upload', { method: 'POST', lines: 'Content-Length: 10\r\n', body: 'ab' }]].map(([p, o]) => ({ u: `${p}-${tag}`, a: ask(h, 'real', '', { ...o, stays: true, to: TO('real', `${p}-${tag}`) }) }));
    const stood = await until(() => LIVE.every((x) => stands.has(x.u)) && LIVE[0].a.text.includes('one')); for (const x of LIVE) x.a.leave();
    await until(() => !LIVE.some((x) => stands.has(x.u)), h === now ? WAIT_MS : LOOK_MS); return { stood, over: LIVE.map((x) => !stands.has(x.u)) };
  };
  // …and one gone before its request reached the door (a sign-in still being asked about). One connection to that service at a time: what is given to nobody is missed by the next
  const late = async (h, tag) => {
    await h.most(1); const free = await answered(h, 'real', '', { to: TO('real', `/free-${tag}`) });
    const a = ask(h, 'real', '', { to: TO('real', `/stream-late-${tag}`) }); await until(() => a.sent); a.leave(); const heardIt = await until(() => h.gone(a));
    const next = ask(h, 'real', '', { to: TO('real', `/later-${tag}`) }), came = await until(() => next.over, h === now ? WAIT_MS : LOOK_MS); next.leave(); await h.most(0);
    return { free: free.status, heardIt, came, text: next.text.slice(0, 80) };
  };
  const lateNow = await late(now, 'now'), lateWas = await late(was, 'was');
  ok(lateNow.free === 200 && lateNow.heardIt && lateNow.came && lateNow.text.startsWith('HTTP/1.1 200 '), '⑦ a caller gone before its request reached the door: the service is not asked, and the next caller is served', lateNow);
  ok(lateWas.free === 200 && lateWas.heardIt && !lateWas.came, '⑦ RED (the release\'s copy): a connection to the service is taken for nobody, for good, and the next caller waits', lateWas);
  const [went, stay] = [await leaves(now, 'now'), await leaves(was, 'was')];
  ok(went.stood && went.over.every(Boolean), '⑦ a caller that leaves its stream, one the hub\'s compressor holds, or its own upload in the middle: the service\'s connection ends', went);
  ok(stay.stood && !stay.over.some(Boolean), '⑦ RED (the release\'s copy): all three stand, with nobody to listen', stay);
  // one connection to that service at a time, and it is taken: the upload stands whole at the door, not yet handed on, when its caller leaves
  const handed = async (h, tag) => {
    await h.most(1); const first = ask(h, 'real', '', { to: TO('real', `/hold-${tag}`) }); await until(() => holds.has(`/hold-${tag}`));
    const c = ask(h, 'real', '', { method: 'POST', to: TO('real', `/whole-${tag}`), lines: 'Content-Length: 5\r\n', body: 'whole' }); await until(() => c.sent); c.leave(); const heardIt = await until(() => h.gone(c));
    const last = ask(h, 'real', '', { to: TO('real', `/after-${tag}`) }); const kept = holds.get(`/hold-${tag}`); if (kept) kept.end('x'); const next = await until(() => got(`/after-${tag}`)); await h.most(0);
    for (const x of [first, last]) x.leave(); return { kept: !!kept, heardIt, next: !!next, whole: got(`/whole-${tag}`) || null };
  };
  const whole = await handed(now, 'now'), dropped = await handed(left, 'left');
  ok(whole.kept && whole.heardIt && whole.next && whole.whole !== null && whole.whole.body === 'whole', '⑦ an upload handed over whole by a caller that leaves at once, while it still waits for its connection: it arrives whole', whole);
  ok(dropped.kept && dropped.heardIt && dropped.next && dropped.whole === null, '⑦ RED (a copy that ends it at once): the service never has it', dropped);
  // …and the answer that is over before the upload is (behind the leg above: what the red copy leaves standing holds that service's one connection)
  const inside = async (h, tag) => { const u = `/early-${tag}`, a = ask(h, 'real', '', { method: 'POST', stays: true, to: TO('real', u), lines: 'Content-Length: 1000\r\n', body: 'ten bytes.' }); const refused = await until(() => a.text.startsWith('HTTP/1.1 413 ') && a.text.endsWith('\r\n\r\nno')), stood = stands.has(u); a.leave(); return { refused, stood, over: !!(await until(() => !stands.has(u), h === now ? WAIT_MS : LOOK_MS)) }; };
  const inNow = await inside(now, 'now'), inLeft = await inside(left, 'left');
  ok(inNow.refused && inNow.stood && inNow.over, '⑦ a service that refuses an upload before it is over, and a caller that leaves inside it: the service\'s connection ends', inNow);
  ok(inLeft.refused && inLeft.stood && !inLeft.over, '⑦ RED (a copy that hears the reply alone): the reply was finished, and the connection stands', inLeft);
  for (const x of [...one, ...two, ...framed, bare]) x.a.leave();
  said.leave(); unsaid.leave();

  const after = [await answered(now, 'svc', '/fine'), await answered(now, 'site', '/fine')];
  ok(now.code === null && after.every((a) => a.status === 200 && a.body === 'hi'), '① after all of it the hub is up, the same process, and both doors serve', [now.code, after.map(brief), now.out.slice(-600)]);

  // ② THE RED: a hub a fault
  const ends = await Promise.all(FAULTS.map(async ([d, p, o, code, what]) => { const h = await hub(WAS); ask(h, d, p, o); await until(() => h.code !== null); return { what: `${d}: ${what}`, ended: h.code, named: h.out.includes(code), out: h.out.slice(-300) }; }));
  ok(ends.every((e) => typeof e.ended === 'number' && e.ended !== 0 && e.named), `② RED (the release's copies, a hub a fault): ${ends.length} of ${ends.length} hubs END, each by its fault's own error, which nobody heard`, ends);
  over.length = 0; const ways = ['/switch', '/dies'], waits = DOORS.flatMap((d) => ways.map((p) => ask(was, d, p))), gone = (p) => over.filter((u) => u === p).length;
  await until(() => ways.every((p) => gone(p) === 2)); await until(() => waits.some((a) => a.over), LOOK_MS);   // a bounded look: it can err towards green alone
  ok(ways.every((p) => gone(p) === 2) && waits.every((a) => !a.over && (a.p === '/switch' ? a.text === '' : a.text.endsWith('\r\n\r\nhi'))), '② RED (the release\'s copies): the 101 nobody asked for and the answer that died in its middle are over at the service, and their callers still wait, at both doors', waits.map((a) => [a.door, a.p, a.text, a.over]));
  const lawful = []; for (const d of DOORS) lawful.push(await answered(was, d, '/trailed'), await answered(was, d, '/coded'));
  ok(lawful.every((a, i) => a.status === 200 && (i % 2 ? has(a, 'transfer-encoding').join().endsWith(' identity') && a.body === 'hi' : has(a, 'trailer').length === 1)), '② RED (the release\'s copies): the promise of trailers is handed on and nothing keeps it, and the coding that frames nothing is handed on', lawful.map(brief));
  over.length = 0; const kept = await Promise.all(DOORS.map((d) => answered(left, d, '/status042'))); await until(() => over.includes('/status042'), LOOK_MS);
  ok(kept.every((a) => a.status === 502) && !over.includes('/status042'), '② RED (copies that refuse the head alone): the 502 goes out, and the service\'s connection stands', [kept.map(brief), over.slice()]);
  for (const a of waits) a.leave();
  ok(was.code === null, '② (the release\'s hub that met no fatal fault lived to here, so ③ and ④ compared a hub that served)', [was.code, was.out.slice(-400)]);
  await Promise.all([now.end(), was.end(), left.end()]);
} finally {
  for (const c of children) endChild(c);
  for (const s of conns) s.destroy();
  service.close(); real.closeAllConnections(); real.close();
}
report();
