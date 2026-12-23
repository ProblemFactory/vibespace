#!/usr/bin/env node
// test-door-heads — ANOTHER'S HEAD NEVER ENDS THE HUB, at the two doors beside the Web view's own (row B-9d93's class; lane bl-tests-chrome):
//   a MOUNTED SERVICE (src/server/path-mounts.js, /svc/<name>/, public or behind the sign-in) and THE HUB'S FORWARDER (src/server/egress-proxy.js,
//   the road of an agent's browser with an allowlist or a proxy of its own). Node's writer throws at a head it refuses: a promise of trailers on
//   a message of a stated length or none, a status below 100. Thrown inside a request's or an answer's own event nobody hears it, and the hub
//   ends (server.js's uncaught-error road). What a site answers at the Web view's door: test-proxy-site-faults; what its caller asks: here.
//   ① one hub under every fault, each door, both directions: it stays up, and each caller has an answer: whole where the head can be put right,
//     the door's own 502 where it cannot, and where the service opens a socket nobody asked for (Node then says nothing at all). A refused head
//     closes its service's connection; an answer that dies in its middle ends the caller's; a CONNECT to a port past the last is refused
//   ② RED: the release's copies, a hub a fault: it ENDS, each by that fault's own error; and the one that says nothing leaves its caller waiting
//   ③ a download's name that Node turns into header lines of the service's own making (a cookie on the hub's address): it goes out as it came;
//     RED: planted
//   ④ what is no fault is as on the release's copies, line by line
// THE HUB IS A CHILD of this suite (its doors alone, behind the hub's compressor), so that a red can die. The service and the site are one
// loopback stand-in that answers word for word. Run: node scripts/test-door-heads.mjs
import fs from 'node:fs';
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
const T = 'Content-Type: text/plain\r\n', SAYS = {
  '/trailer': `HTTP/1.1 200 OK\r\n${T}Trailer: X-Sum\r\nContent-Length: 2\r\n\r\nhi`,
  '/status042': `HTTP/1.1 042 Odd\r\n${T}Content-Length: 2\r\n\r\nhi`,
  '/switch': 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: other\r\nConnection: Upgrade\r\n\r\n',
  '/named': `HTTP/1.1 200 OK\r\n${T}Content-Length: 2\r\nContent-Disposition: ${NAMED}\r\n\r\nhi`,
  // no fault
  '/fine': `HTTP/1.1 200 OK\r\n${T}X-One: 1\r\nx-two: 2\r\nContent-Length: 2\r\n\r\nhi`,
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
  s.on('data', (d) => { const m = /^[A-Z]+ (\S+) HTTP/.exec(String(d)); if (!m) return; u = m[1].replace(/^http:\/\/[^/]+/, '').split('?')[0]; heard.set(u, String(d)); s.write(SAYS[u] || SAYS['/no']); if (ENDS.includes(u)) s.end(); });
});
await new Promise((r) => service.listen(0, '127.0.0.1', r)); const SP = service.address().port;

// ── THE HUB: a child, no handler for an uncaught error: Node ends it, as server.js's own does
const DIR = scratchDir('door-heads'), CHILD = path.join(DIR, 'hub.cjs');
fs.writeFileSync(CHILD, `'use strict';
// the hub's doors alone (test-door-heads): argv = the path-mounts, the egress-proxy and the proxy-pass module (the tree's, or a copy), the repo, the service's port
const [mounts, egress, page, repo, to] = process.argv.slice(2);
const rq = require('module').createRequire(repo + '/package.json'), express = rq('express'), compression = rq('compression');
const web = require(page).answered(rq('unblocker'), { prefix: '/proxy/' });
const door = require(mounts).create({ getPortForwards: () => ({ pathMountTarget: () => ({ localPort: Number(to), rec: { pathMount: 'app', pathPublic: true } }) }), requestAuthed: () => false });
const made = (more) => require(egress).create({ allow: () => ({ allow: true }), resolve: () => '127.0.0.1', log: { log() { } }, ...more });
const forwarder = made(), own = made({ upstream: () => ({ scheme: 'http', host: '127.0.0.1', port: Number(to) }) });   // own: that of a profile with a proxy of its own
const app = express();
app.use(compression());
app.use('/svc', door.handler);
app.use(web);
const s = require('http').createServer(app);
Promise.all([forwarder.listen(), own.listen()]).then(([site, own]) => s.listen(0, '127.0.0.1', () => process.stdout.write('READY ' + JSON.stringify({ svc: s.address().port, site, own }) + '\\n')));
process.stdin.on('end', () => process.exit(0)).resume();   // the suite's own end is this child's
`);
const children = new Set(); process.on('exit', () => { for (const c of children) endChild(c); });
async function hub([mounts, egress, page]) {
  const c = spawn(process.execPath, [CHILD, mounts, egress, page, REPO, String(SP)], { stdio: ['pipe', 'pipe', 'pipe'] }), h = { out: '', code: null }; children.add(c);
  c.stdin.on('error', () => { }); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { h.out += d; });
  c.on('close', (code, sig) => { h.code = code === null ? sig : code; children.delete(c); });
  const ready = await until(() => /^READY (.*)\n/m.exec(h.out) || h.code !== null);
  if (!ready || ready === true) throw new Error('the child hub did not start: ' + h.out.slice(0, 800));
  h.ports = JSON.parse(ready[1]); h.end = async () => { c.stdin.end(); await until(() => h.code !== null); };
  return h;
}
/** one ask of a caller's own words, at a door: its answer as it came, and whether its connection is over */
const ask = (h, door, p, { method = 'GET', lines = '', to = null } = {}) => {
  const far = `http://site.example.com:${SP}${p}`, a = { door, p, text: '', over: false }, at = to || { svc: `/svc/app${p}`, site: far, own: far, web: `/proxy/http://127.0.0.1:${SP}${p}` }[door], c = net.connect(h.ports[door === 'web' ? 'svc' : door], '127.0.0.1', () => c.write(`${method} ${at} HTTP/1.1\r\nHost: hub.example.com\r\nConnection: close\r\n${lines}\r\n`));
  c.setEncoding('latin1'); c.on('data', (d) => { a.text += d; }); c.on('error', () => { a.over = true; }); c.on('close', () => { a.over = true; }); a.leave = () => c.destroy(); return a;
};
const answered = async (...x) => { const a = ask(...x); await until(() => a.over); const [head, ...rest] = a.text.split('\r\n\r\n'), [first, ...ls] = head.split('\r\n'); return { door: a.door, p: a.p, status: Number((first || '').split(' ')[1]) || 0, lines: ls, body: rest.join('\r\n\r\n'), over: a.over }; };
const has = (a, name) => a.lines.filter((l) => l.toLowerCase().startsWith(name + ':')), brief = (a) => `${a.door}${a.p} ${a.status} ${a.lines.join(' | ')} › ${a.body.slice(0, 120)}`;

const PM = 'src/server/path-mounts.js', EG = 'src/server/egress-proxy.js', PP = 'src/server/proxy-pass.js', MUT = mutantCopies('door-heads', REPO), read = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const copy = (f, pairs, tag = 'release') => MUT.write(f, pairs.reduce((t, [from, to, name]) => anchored(t, from, to, name), read(f)), tag);
const TREE = [PM, EG, PP].map((f) => path.join(REPO, f)), WAS = !read(PM).includes('headOf(') ? TREE : [copy(PM, [   // the release's lines (a tree that has none of the cure is the release's own copy)
  ['    delete headers.trailer;\n', '', 'the caller\'s promise of trailers, at the mount'],
  ['const h = headOf(ur.headers);', 'const h = { ...ur.headers };', 'the service\'s head put right'],
  ['      if (!headFits(ur.statusCode, h)) { ur.destroy(); return failed(\'its answer cannot be handed on\'); }\n', '', 'the service\'s head asked first'],
  ['    up.on(\'close\', () => { if (!res.headersSent) failed(\'it ended without an answer\'); });\n', '', 'the service that says nothing'],
  ['      ur.on(\'close\', () => { if (!ur.complete) endBroken(res); });', '', 'the service that dies inside its answer'],
]), copy(EG, [
  [' delete headers.trailer;', '', 'the caller\'s promise of trailers, at the forwarder'],
  ['const h = headOf({ ...ur.headers, connection: \'close\' });', 'const h = { ...ur.headers, connection: \'close\' };', 'the site\'s head put right'],
  ['          if (!headFits(ur.statusCode, h)) { ur.destroy(); return upFailed(new Error(\'its answer cannot be handed on\')); }\n', '', 'the site\'s head asked first'],
  ['        up.on(\'close\', () => { if (!res.headersSent) upFailed(new Error(\'it ended without an answer\')); });', '', 'the site that says nothing'],
  ['          ur.on(\'close\', () => { if (!ur.complete) endBroken(res); });', '', 'the site that dies inside its answer'],
  ['const port = m && Number(m[2]) <= 65535 ? Number(m[2]) : 0;', 'const port = m ? Number(m[2]) : 0;', 'the port past the last'],
]), copy(PP, [
  [' delete data.headers.trailer;', '', 'the caller\'s promise of trailers, at the Web view'],
])];
const LEFT = [copy(PM, [['{ ur.destroy(); return failed(', '{ return failed(', 'the refused head\'s connection, at the mount']], 'left'), copy(EG, [['{ ur.destroy(); return upFailed(new Error(\'its', '{ return upFailed(new Error(\'its', 'the refused head\'s connection, at the forwarder']], 'left'), TREE[2]];
const DOORS = ['svc', 'site'], PROMISE = { lines: 'Trailer: X-Sum\r\n' }, WIDE = { method: 'CONNECT', to: 'site.example.com:99999' };
const FAULTS = DOORS.flatMap((d) => [[d, '/fine', PROMISE, 'ERR_HTTP_TRAILER_INVALID', 'a caller\'s promise of trailers'], [d, '/trailer', {}, 'ERR_HTTP_TRAILER_INVALID', 'an answer\'s'], [d, '/status042', {}, 'ERR_HTTP_INVALID_STATUS_CODE', 'a status of 042']]).concat([['web', '/fine', PROMISE, 'ERR_HTTP_TRAILER_INVALID', 'a caller\'s promise of trailers'],
  ['own', '/trailer', {}, 'ERR_HTTP_TRAILER_INVALID', 'an answer\'s promise, through the profile\'s own proxy'], ['site', '', WIDE, 'ERR_SOCKET_BAD_PORT', 'a CONNECT to port 99999']]);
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
  const after = [await answered(now, 'svc', '/fine'), await answered(now, 'site', '/fine')];
  ok(now.code === null && after.every((a) => a.status === 200 && a.body === 'hi'), '① after all of it the hub is up, the same process, and both doors serve', [now.code, after.map(brief), now.out.slice(-600)]);

  // ③ A DOWNLOAD'S NAME (the release's hub first: it is the one that lives)
  const asCame = Buffer.from(NAMED).toString('latin1'), named = await Promise.all(DOORS.map((d) => answered(now, d, '/named'))), planted = await Promise.all(DOORS.map((d) => answered(was, d, '/named')));
  ok(named.every((a) => a.status === 200 && a.body === 'hi' && has(a, 'set-cookie').length === 0 && has(a, 'content-disposition').join() === `content-disposition: ${asCame}`), '③ a download\'s name whose bytes Node, writing it after the length, turns into a line\'s end: it goes out as it came, and no line of the service\'s own making, at both doors', named.map(brief));
  ok(planted.every((a) => has(a, 'set-cookie').length === 1 && has(a, 'set-cookie')[0].includes('planted=1')), '③ RED (the release\'s copies; it rests on Node\'s own way of writing that header: a Node that writes it as any other turns this one red, and no fault of the hub\'s): the name ends its line, and a cookie the service wrote stands in the hub\'s own answer', planted.map(brief));

  // ④ WHAT IS NO FAULT
  const FINE = ['/fine', '/chunks', '/tothe', '/file', '/cookies', '/go', '/none', '/same', '/nowhere'], face = (a) => JSON.stringify([a.status, a.lines.filter((l) => !/^date:/i.test(l)).sort(), a.body]), other = [];
  for (const d of DOORS) for (const [p, o] of [...FINE.map((x) => [x]), ['/fine', { method: 'HEAD' }], ['/fine', { method: 'POST', lines: 'Transfer-Encoding: chunked\r\n' + '\r\n0\r\n' }]]) { const a = await answered(now, d, p, o), b = await answered(was, d, p, o); if (!(a.status > 0) || face(a) !== face(b)) other.push([brief(a), brief(b)]); }
  ok(other.length === 0, `④ ${DOORS.length * (FINE.length + 2)} answers with no fault (a length, chunks, neither, a file's name, cookies, a redirect, a 204, a 304, a 404, a HEAD, a chunked upload; both doors): the status, every line and the body as on the release's copies`, other);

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
  service.close();
}
report();
