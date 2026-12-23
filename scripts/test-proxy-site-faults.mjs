#!/usr/bin/env node
// test-proxy-site-faults — A SITE NEVER ENDS THE HUB, AND NEVER LEAVES A BROWSER WAITING WITHOUT AN END (row B-9d93, 主开发 r15093 / r15108,
// lane card-door-in-chat). The embedded browser's proxy package (unblocker 2.3.1) runs its answer steps with nothing around them and joins
// their streams by bare pipes: a body that is not the gzip it says, a cookie whose Expires is no date, a link Node cannot read reached the
// hub's uncaughtException, which ends it. src/server/proxy-pass.js `answered` makes every instance; these are its legs, THROUGH THE REAL
// DOORS (the sealed road and the own road, behind the hub's compressor) from a loopback stand-in posing as a site; no real site is asked.
//   THE HUB IS A CHILD of this suite, so that a red can die: ① one child under every fault stays up and answers each; ② the release's copy
//   (the bare package) under each fault, a child a fault: it ends; ③ what is not a fault is as on the release's copy, header by header and
//   byte by byte, and nothing is gathered; ④ a browser that leaves (inside its own upload too), a browser of HTTP/1.0; the bound of a broken answer (30 s in the hub), read on a stand-in
//   connection that takes nothing, with a bound of its own; ⑤ the journal's closed words; ⑥ THE SOCKETS of both roads, through server.js's own
//   dispatcher and the real pass table (never a stand-in of either: a stand-in that had the function the table lacked is how the hub's
//   end by every signed-in socket of the own road stayed unseen): one that opens, one the site does not open, one that is refused; and what is
//   thrown before the package's own answer steps.
// Run: node scripts/test-proxy-site-faults.mjs
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { Duplex, Readable, Transform } from 'node:stream';
import { anchored, deadPort, scratchDir } from './scratch.mjs';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url), PPM = require(path.join(REPO, 'src/server/proxy-pass.js')), { ok, report } = checker();
const EXPIRES_MS = 25000;   // an expiry for a leg that would never end (it then reads red by name), never a bound a green leg is judged by
const within = (p, what) => { let t = null; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`never came: ${what}`)), EXPIRES_MS); })]).finally(() => clearTimeout(t)); };
/** one part of the suite: what throws in it is its own red by name, and the parts after it still run */
const section = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} ran to its end`, String((e && e.message) || e).slice(0, 200)); } };
const until = async (fn, what) => { let v = fn(), over = false; try { await within((async () => { while (!v && !over) { await new Promise((r) => setTimeout(r, 10)); v = fn(); } })(), what); } finally { over = true; } return v; };   // its own loop ends at the expiry too

// ── THE HUB: a child. The doors as server.js mounts them (the compressor before them, the failure step after), no handler for an uncaught error: Node ends it, as server.js's own does
const DIR = scratchDir('proxy-site-faults'), CHILD = path.join(DIR, 'hub.cjs');
fs.writeFileSync(CHILD, `'use strict';
// the hub's proxy doors alone (test-proxy-site-faults): argv = the proxy-pass module (the tree's, or a copy), the repo, the server.js whose dispatcher it runs
const [mod, repo, server] = process.argv.slice(2);
const rq = require('module').createRequire(repo + '/package.json');
const http = require('http'), express = rq('express'), compression = rq('compression'), Unblocker = rq('unblocker');
const PP = require(mod), PUB = '93.184.215.14';
const lookup = (h, o, cb) => (h === 'site.example.com' ? (o && o.all ? cb(null, [{ address: PUB, family: 4 }]) : cb(null, PUB, 4)) : cb(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })));
const P = PP.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [], langOf: require(repo + '/src/landing-lang.js').landingLang });
const own = PP.answered(Unblocker, { prefix: '/proxy/', responseMiddleware: [function stripFrameHeaders(data) { delete data.headers['x-frame-options']; }] });
const app = express();
app.use(compression());
app.use('/proxy/', P.ownRoad());
app.use('/sealed/', P.door);
app.use(own);
app.use(['/proxy/', '/sealed/'], P.failure);
const s = http.createServer(app), pass = P.mint('view-faults', '127.0.0.1');
// THE SOCKETS: server.js's upgrade dispatcher, its own text run here with the real pass table; the sign-in alone is a stand-in, one that says yes
const SV = require('fs').readFileSync(server, 'utf8'), at = SV.indexOf("hub.attachToServers('upgrade', (req, socket, head) => {"), to = SV.indexOf('  } else if (desktopStream.upgradeId(pathname)) {', at);
if (at < 0 || to < 0) throw new Error('the upgrade dispatcher is not where it was: read it again');
s.on('upgrade', new Function('auth', 'require', 'proxyPass', 'unblocker', 'return ' + SV.slice(SV.indexOf('(req, socket, head) => {', at), to) + '  } else { socket.destroy(); }\\n}')({ upgradeHeld: () => false, requestAuthed: () => true, holdSocket() { } }, require('module').createRequire(repo + '/server.js'), P, own));
process.on('unhandledRejection', (e) => console.error('unhandledRejection: ' + ((e && (e.code || e.name)) || 'no name')));   // server.js records one and stays up (here its code alone)
setInterval(() => P.keep([pass], '127.0.0.1'), 10000).unref();   // as the hub's own page keeps it: a pass lives a minute from its last keep
s.listen(0, '127.0.0.1', () => process.stdout.write('READY ' + JSON.stringify({ port: s.address().port, pass }) + '\\n'));
process.stdin.on('end', () => process.exit(0)).resume();   // the suite's own end is this child's
`);
const children = new Set();
process.on('exit', () => { for (const c of children) endChild(c); });
async function hub(mod, server = path.join(REPO, 'server.js')) {
  const c = spawn(process.execPath, [CHILD, mod, REPO, server], { stdio: ['pipe', 'pipe', 'pipe'] }); children.add(c);
  const h = { out: '', code: null, said: () => h.out.split('\n').filter((l) => l.startsWith('[proxy] a fault')) };
  c.stdin.on('error', () => { }); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { h.out += d; });
  const over = new Promise((r) => c.on('close', (code, sig) => { h.code = code === null ? sig : code; children.delete(c); r(h.code); }));
  const ready = await until(() => /^READY (.*)\n/m.exec(h.out) || (h.code !== null ? [null, 'null'] : null), 'the child hub');
  Object.assign(h, JSON.parse(ready[1]) || {}); if (!h.port) throw new Error('the child hub did not start: ' + h.out.slice(0, 800));
  h.over = () => within(over, 'the child\'s end').catch(() => 'still up'); h.end = async () => { c.stdin.end(); await h.over(); };
  h.at = (road, address) => (road === 'own' ? '/proxy/' : `/sealed/${h.pass}/`) + address;
  h.sealed = (p, port = SP) => `/sealed/${h.pass}/http://site.example.com:${port}${p}`; h.own = (p, port = SP) => `/proxy/http://127.0.0.1:${port}${p}`;
  return h;
}

// ── THE SITE
const LINES = Array.from({ length: 600 }, (_, i) => `<p>line ${i} ${crypto.createHash('sha256').update(String(i)).digest('hex')}</p>`).join('\n');
const PAGE = `<!doctype html><html><head><title>a page</title></head><body>${LINES}</body></html>`, SMALL = '<!doctype html><html><head><title>a page</title></head><body>small</body></html>';
const HTML = { 'content-type': 'text/html; charset=utf-8' }, gz = zlib.gzipSync(PAGE), BIG = crypto.createHash('sha512').update('big').digest().toString('base64').repeat(60000);   // ~5 MB
const PART = 'x'.repeat(60000);
const COOKIES = ['good=1; Path=/', 'date=1; Expires=never', 'site=1; SameSite=Sometimes', '=nameless', 'prio=1; Priority=urgent'];
const seen = { asked: [], closed: [], over: [], conns: 0, events: 0, sent: 0 }, turns = [];   // over: the sockets that are over at the site · sent: what the endless answer's connection has taken
const send = (res, head, body, status = 200) => { res.writeHead(status, head); res.end(body); };
const cutAfter = (res, head, body) => { res.writeHead(200, { ...head, 'content-length': 1e6 }); res.write(body, () => res.socket.destroySoon()); };   // said to be a megabyte, ended after `body`
const ROUTES = {
  '/whole': (q, r) => send(r, { ...HTML, 'content-encoding': 'gzip' }, gz), '/plain': (q, r) => send(r, HTML, PAGE), '/small': (q, r) => send(r, HTML, SMALL),
  '/css': (q, r) => send(r, { 'content-type': 'text/css', 'content-encoding': 'gzip' }, zlib.gzipSync('a { background: url(/x.png) }\n'.repeat(200))),
  '/big': (q, r) => send(r, { 'content-type': 'application/octet-stream', 'content-length': BIG.length }, BIG),
  '/empty': (q, r) => send(r, undefined, undefined, 204), '/same': (q, r) => send(r, { etag: '"a"' }, undefined, 304), '/range': (q, r) => send(r, { 'content-type': 'audio/wav', 'content-range': 'bytes 0-3/8', 'accept-ranges': 'bytes', 'content-length': 4 }, 'RIFF', 206),
  '/go': (q, r) => send(r, { location: '/landed' }, '', 302), '/zlibdeflate': (q, r) => send(r, { ...HTML, 'content-encoding': 'deflate' }, zlib.deflateSync(PAGE)),
  '/cookiename': (q, r) => send(r, { ...HTML, cookie: 'a=1' }, SMALL),
  '/onecookie': (q, r) => send(r, { ...HTML, 'set-cookie': ['good=1; Path=/; Max-Age=60', 'two=2'] }, SMALL),
  // the faults
  '/notgzip': (q, r) => send(r, { ...HTML, 'content-encoding': 'gzip' }, 'words, and no gzip'),
  '/cut': (q, r) => send(r, { ...HTML, 'content-encoding': 'gzip' }, gz.subarray(0, gz.length - 12)),
  '/rawdeflate': (q, r) => send(r, { ...HTML, 'content-encoding': 'deflate' }, zlib.deflateRawSync(PAGE)),
  '/cookie': (q, r) => send(r, { ...HTML, 'set-cookie': COOKIES }, PAGE),
  '/location': (q, r) => send(r, { location: 'http://a[example.com/next' }, '', 302), '/badport': (q, r) => send(r, { location: 'http://next.example.com:bad/x' }, '', 302),
  '/link': (q, r) => send(r, HTML, '<!doctype html><html><head><title>t</title></head><body><a href="http://a[example.com/x">a link</a></body></html>'),
  '/coding': (q, r) => send(r, { 'content-type': 'text/html; charset=constructor' }, SMALL),
  '/metacoding': (q, r) => send(r, { 'content-type': 'text/html' }, SMALL.replace('<title>', '<meta charset="constructor"><title>')),
  '/aborted': (q, r) => cutAfter(r, { 'content-type': 'application/octet-stream' }, PART), '/abortedpage': (q, r) => cutAfter(r, HTML, SMALL.slice(0, -14)), '/abortedearly': (q, r) => { r.writeHead(200, { ...HTML, 'content-length': 1e6 }); r.flushHeaders(); r.socket.destroySoon(); },
  // the browser that leaves, the event stream
  '/hold': () => { }, '/endless': (q, r) => { r.writeHead(200, { 'content-type': 'application/octet-stream' }); const go = (err) => { if (err || r.destroyed) return; r.write(PART, (e) => { if (!e) seen.sent += PART.length; go(e); }); }; go(); },   // `err` first: Node calls back a write to a connection that is over in the same turn, before the answer hears of its end, so a writer that asks only the answer never gives the loop back
  '/events': (q, r) => { r.writeHead(200, { 'content-type': 'text/event-stream' }); turns.push(() => r.write(`data: ${++seen.events}\n\n`), () => r.end()); turns[0](); },
};
const site = http.createServer((q, r) => { const u = q.url.split('?')[0]; seen.asked.push(u); r.on('close', () => { if (!r.writableFinished) seen.closed.push(u); }); (ROUTES[u] || ((_, x) => send(x, {}, 'no such page', 404)))(q, r); });
const NO = 'HTTP/1.1 404 Not Found\r\nContent-Length: 2\r\n\r\nno', OPEN = 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: s3pPLMBiTxaQ9kYGzzhZRbK+xOo=\r\n\r\n';
site.on('upgrade', (q, so) => {   // /nosocket: a plain no, its connection left open · /silentsocket: nothing · /deafsocket: open, and it never ends its side · any other: a socket that says back what it hears
  seen.asked.push(q.url); so.on('error', () => { }); if (q.url === '/deafsocket') { so.write(OPEN); return so.resume(); } so.on('end', () => so.end()); so.on('close', () => seen.over.push(q.url));
  if (q.url === '/silentsocket') return so.resume(); if (q.url === '/nosocket') { so.write(NO); return so.resume(); }
  so.write(OPEN); return so.pipe(so);
});
site.keepAliveTimeout = 60000; site.on('connection', () => { seen.conns++; }); await new Promise((r) => site.listen(0, '127.0.0.1', r)); const SP = site.address().port;
// what Node's own server would never send, word for word on the wire
const NAMED = 'inline; filename="\u560d\u560aSet-Cookie: planted=1"';   // two letters whose bytes pass every check, and whose low bytes are a line's end
const RAW = {
  '/status042': 'HTTP/1.1 042 Odd\r\nContent-Type: text/html\r\nContent-Length: 2\r\n\r\nhi',
  '/switch': 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: other\r\nConnection: Upgrade\r\n\r\n',
  '/badchunk': 'HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nTransfer-Encoding: chunked\r\n\r\n5\r\nhello\r\n',   // and then a size that is none, once the browser holds the first piece (`badSize`)
  '/named': `HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nContent-Disposition: ${NAMED}\r\n\r\nhi`,
  '/trailer': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nTrailer: X-Sum\r\nContent-Length: 2\r\n\r\nhi',
  '/othercoding': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nTransfer-Encoding: identity\r\n\r\nhello',   // framed by the end of its connection
  '/early': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 10\r\n\r\ncame early',   // whole before the upload is over
};
let badSize = null; const rawOver = []; const raw = net.createServer((s) => { s.on('error', () => { }); let u = ''; s.on('close', () => rawOver.push(u)); s.on('data', (d) => { const m = /^(?:GET|POST) (\S+) HTTP/.exec(String(d)); if (!m) return; u = m[1]; s.write(RAW[u.split('?')[0]] || ''); if (u === '/othercoding') s.end(); if (u === '/badchunk') badSize = () => s.write('ZZ\r\n'); }); });
await new Promise((r) => raw.listen(0, '127.0.0.1', r)); const RP = raw.address().port;

// ── THE BROWSER: its answer as it came, and how it ended: «whole» (its own end read) or «broken»
const DOC = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
const ask = (h, u, { headers = {}, method = 'GET', onAnswer = null } = {}) => within(new Promise((resolve) => {
  const q = http.request({ host: '127.0.0.1', port: h.port, path: u, method, headers: { accept: DOC, ...headers }, agent: false }, (r) => {
    const parts = []; let how = null;
    const over = (w) => { if (how) return; how = w; const b = Buffer.concat(parts); let text = ''; try { text = r.headers['content-encoding'] === 'gzip' ? zlib.gunzipSync(b, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString() : b.toString(); } catch (e) { text = 'UNREADABLE ' + e.code; } resolve({ status: r.statusCode, headers: r.headers, raw: r.rawHeaders, bytes: b, text, how: w }); };
    r.on('data', (d) => parts.push(d)); r.on('end', () => over(r.complete ? 'whole' : 'broken')); r.on('error', () => over('broken')); r.on('close', () => over('broken'));
    if (onAnswer) onAnswer(r, q);
  });
  q.on('error', (e) => resolve({ status: 0, headers: {}, bytes: Buffer.alloc(0), text: '', how: String(e.code) })); q.end();
}), `an answer to ${u.split('/').pop()}`);
/** a browser on a bare connection: `text` as it came, `how` it ended (null = not yet). `asks`: an «end» alone is not believed, see ④ HTTP/1.0. `still`: it reads nothing until its socket is resumed */
const wire = (h, words, { asks = false, still = false } = {}) => { const w = { text: '', how: null }, c = net.connect({ port: h.port, host: '127.0.0.1', allowHalfOpen: asks }, () => c.write(words)); if (still) c.pause(); c.setEncoding('latin1'); w.sock = c; c.on('data', (d) => { w.text += d; }); c.on('error', (e) => { w.how = w.how || String(e.code); }); c.on('end', () => { if (asks && !w.how) return void c.write('x', (e) => { w.how = w.how || (e ? String(e.code) : 'ended'); c.destroy(); }); w.how = w.how || 'ended'; }); c.on('close', () => { w.how = w.how || 'closed'; }); return w; };
const socketAsk = (h, u) => wire(h, `GET ${u} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`);
const nextAfter = async (h) => { const w = wire(h, upload(h.sealed('/switch', RP), 600000, 'part')); await until(() => w.text.includes('HTTP/1.1 502 ') || w.how, 'the plain reply'); w.sock.write('x'.repeat(600000 - 4) + `GET ${h.sealed('/small')} HTTP/1.1\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`); return w; };   // an upload to a site that answers nothing, its rest sent once the plain reply is there (what the hub had passed on before is then never the whole of it), and the browser's next ask behind it
const upload = (u, length, body) => `POST ${u} HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: text/plain\r\nContent-Length: ${length}\r\n\r\n${body}`;
const GZ = { 'accept-encoding': 'gzip' }, brief = (a) => ({ status: a.status, how: a.how, length: a.text.length, text: a.text.slice(0, 90), seal: String(a.headers['content-security-policy'] || '').slice(0, 7) });
const PLAIN = PPM.FAILURE_KINDS.broken.words.en;
const UNREAD = { URIError: 'http://%zz@site.example.com/', ERR_INVALID_URL: 'http://a[b/' };   // the error the package's parser throws → an address it throws at
const socketEnd = async (h, u) => { const w = socketAsk(h, u); await until(() => w.how, 'the socket\'s end'); return w; };
const isPlain = (a, words = PLAIN) => a.status === 502 && a.how === 'whole' && a.text.startsWith(words) && /^text\/plain/.test(a.headers['content-type']) && a.headers['cache-control'] === 'no-store';
const isSealed = (a) => a.headers['content-security-policy'] === PPM.SEAL;

const REAL = path.join(REPO, 'src/server/proxy-pass.js'), SRC = fs.readFileSync(REAL, 'utf8'), MUT = mutantCopies('proxy-site-faults', REPO);
const copy = (from, to, name, tag) => MUT.write('src/server/proxy-pass.js', anchored(SRC, from, to, name), tag);
const cutAll = (pairs, tag) => MUT.write('src/server/proxy-pass.js', pairs.reduce((t, [from, to, name]) => anchored(t, from, to, name), SRC), tag);
const BARE = cutAll([   // the release's: the package as it is, in all four places, and its doors as they stood
  ['  const own = { ...config }, asks = new WeakMap();', '  return new Unblocker(config);\n  const own = { ...config }, asks = new WeakMap();', 'the bare package'],
  [' upgrade, schemeRefused, ownRoad,', ' upgrade, ownRoad,', 'the pass table with no scheme judge'],
  ["  } catch { return ''; }\n}\n/** the scheme the package would dial", '  } finally { /* thrown on */ }\n}\n/** the scheme the package would dial', 'an address that cannot be read'],
  ['{ try { return sealedSocket(req, socket, head); } catch (err) { return endSocketPlainly(socket, err, sayFailure); } }', '{ return sealedSocket(req, socket, head); }', 'the sealed socket\'s guard'],
  ['return (req, res, next) => road(req, res, next).catch(next);', 'return road;', 'the own road\'s rejection'],
], 'release');
// five of the cures taken out of one copy, each read by a leg of its own: the compressor emptied, the reset, the upload read on, the port's warning, the end of a socket the site does not open
const BLUNT = cutAll([
  ['  if (!press || press === res || typeof press.flush !== \'function\') return close();\n', '  return close();\n', 'the compressor emptied'],
  ['    if (res.req.httpVersionMinor === 0) return s.write(\'\', () => cutOff(res));   // after the last piece is out\n', '', 'the reset'],
  [' req.unpipe(asked); req.resume(); if (!ask.answer)', ' if (!ask.answer)', 'the upload read on'],
  ['try { URLL.parse(\'http://a:b/\'); } catch { /* none */ } finally', 'try { /* not said */ } finally', 'the port\'s warning'],
  ['    let over = false;\n', '    return;\n    let over = false;\n', 'the socket\'s end'],
], 'blunt');
const [H, OLD, DULL] = await Promise.all([REAL, BARE, BLUNT].map((m) => hub(m)));

// ① ONE HUB UNDER EVERY FAULT
await section('①', async () => {
  const PLAINLY = { notgzip: 'says gzip and is not', rawdeflate: 'deflate with no zlib head (the package\'s unzip step reads the headed form alone)', location: 'a Location Node cannot read', link: 'a link of the page Node cannot read', coding: 'a coding named «constructor», in the header', metacoding: 'the same in a meta tag', abortedearly: 'ended after its head' };
  const got = {}; for (const k of Object.keys(PLAINLY)) got[k] = [await ask(H, H.sealed('/' + k)), await ask(H, H.sealed('/' + k), { headers: GZ })];
  got.status042 = [await ask(H, H.sealed('/status042', RP)), await ask(H, H.sealed('/status042', RP), { headers: GZ })];
  const wrong = Object.entries(got).filter(([, l]) => !l.every((a) => isPlain(a) && isSealed(a)));
  ok(wrong.length === 0, `① the sealed road: where nothing of the page had gone out, the browser gets the hub's own plain reply (502, its words, under the seal), with the compressor asked for and not — ${[...Object.values(PLAINLY), 'a status of 042'].join(' · ')}`, wrong.map(([k, l]) => [k, l.map(brief)]));
  const cut = [await ask(H, H.sealed('/cut')), await ask(H, H.sealed('/cut'), { headers: GZ })];
  ok(cut.every((a) => a.status === 200 && a.how === 'broken' && a.text.startsWith('<!doctype html>') && a.text.includes('<p>line 300 ') && !a.text.includes('</html>')), '① a gzip page cut twelve bytes early: the browser gets what was read (its first half and more), then an answer that ends as broken — never an end that looks whole', cut.map(brief));
  const ab = await ask(H, H.sealed('/aborted')), page = [await ask(H, H.sealed('/abortedpage')), await ask(H, H.sealed('/abortedpage'), { headers: GZ })], chunk = await ask(H, H.sealed('/badchunk', RP), { onAnswer: (r) => r.once('data', () => badSize()) });
  ok(ab.status === 200 && ab.how === 'broken' && ab.text === PART && page.every((a) => a.how === 'broken' && a.text.endsWith('<body>small')) && page[1].headers['content-encoding'] === 'gzip' && chunk.how === 'broken' && chunk.text === 'hello', '① a site that ends inside its answer (by its length; by a chunk that is none): every byte it had sent, then broken; a small page the compressor still held is emptied to the browser first', [brief(ab), ...page.map(brief), brief(chunk)]);
  const silent = await ask(H, H.sealed('/switch', RP));
  ok(isPlain(silent, PPM.FAILURE_KINDS.unanswered.words.en) && isSealed(silent), '① a site that answers 101 to a request that asked for no socket (Node then says nothing): the browser gets «the site did not answer»', brief(silent));
  const up = await nextAfter(H); await until(() => /HTTP\/1\.1 200 [^]*\r\n0\r\n\r\n$/.test(up.text) || up.how, 'the ask after the upload'); up.sock.destroy();
  ok(up.text.startsWith('HTTP/1.1 502 ') && up.text.includes(PPM.FAILURE_KINDS.unanswered.words.en) && up.text.split('HTTP/1.1 200 ').length === 2, '① an upload to such a site: the plain reply, the rest of the upload is read to its end, and the same connection serves the browser\'s next ask', [up.how, up.text.slice(0, 90)]);
  const named = await ask(H, H.sealed('/named', RP)), namedOwn = await ask(H, H.own('/named', RP)), namedOld = await ask(OLD, OLD.sealed('/named', RP)), asCame = Buffer.from(NAMED).toString('latin1');
  ok([named, namedOwn].every((a) => a.how === 'whole' && a.text === 'hi' && a.headers['content-disposition'] === asCame && a.headers['set-cookie'] === undefined), '① a download\'s name with bytes that Node, writing it after the length, turns into a line\'s end: the name goes out as it came, and no header line of the site\'s own making, on both roads', [brief(named), named.headers, namedOwn.headers]);
  ok(JSON.stringify(namedOld.headers['set-cookie']) === JSON.stringify(['planted=1"']), '① RED (the release\'s copy): that name ends its line, and the site\'s own Set-Cookie stands in the hub\'s answer', namedOld.headers);
  const trailer = await ask(H, H.own('/trailer', RP)), coding = await ask(H, H.own('/othercoding', RP), { headers: { connection: 'keep-alive' } });
  ok(trailer.how === 'whole' && trailer.text === 'hi' && trailer.headers.trailer === undefined && coding.how === 'whole' && coding.text === 'hello' && coding.headers['transfer-encoding'] === 'chunked', '① a promise of trailers on an answer of a stated length, and a transfer coding that frames nothing: both dropped, the answer whole and framed by the hub', [brief(trailer), trailer.headers, brief(coding), coding.headers]);
  const port = await ask(H, H.sealed('/badport')); await ask(DULL, DULL.sealed('/badport')); await until(() => /DEP0170/.test(DULL.out), 'Node\'s warning');
  ok(port.status === 302 && port.how === 'whole' && !/DEP0170|next\.example/.test(H.out) && /next\.example\.com:bad/.test(DULL.out), '① a Location whose port is no number: the redirect as before, and Node\'s one warning, which carries the whole address, is not in the journal (RED: the copy that does not say it first has the site\'s address there)', [brief(port), DULL.out.split('\n').filter((l) => /DEP0170/.test(l))]);
  const ck = await ask(H, H.sealed('/cookie')), ckOwn = await ask(H, H.own('/cookie'));
  ok(ck.status === 200 && ck.how === 'whole' && ck.text.includes('<p>line 599 ') && ck.headers['set-cookie'] === undefined && ckOwn.status === 200 && ckOwn.how === 'whole' && ckOwn.text.includes('<p>line 599 ') && JSON.stringify(ckOwn.headers['set-cookie']) === JSON.stringify([`good=1; Path=/proxy/http://127.0.0.1:${SP}/`]), '① four cookie lines the package cannot write (an Expires that is no date, an unknown SameSite, no name, an unknown Priority) are dropped alone: the page is served whole on both roads; on the own road the good one is kept, under its proxy path', [brief(ck), brief(ckOwn), ckOwn.headers['set-cookie']]);
  const cn = await ask(H, H.sealed('/cookiename')), cnOwn = await ask(H, H.own('/cookiename')), READER = /set-cookie-parser/; await ask(OLD, OLD.sealed('/cookiename')); await until(() => READER.test(OLD.out), 'the package\'s cookie reader\'s line');
  ok([cn, cnOwn].every((a) => a.status === 200 && a.how === 'whole' && a.text.endsWith('small</body></html>') && a.headers.cookie === undefined) && !READER.test(H.out), '① a site\'s header named Cookie, with no Set-Cookie: it goes no further, the page is served, and the package\'s cookie reader has nothing to say (RED, the release\'s copy: it prints a line at every such answer)', [brief(cn), brief(cnOwn)]);
  const own = { notgzip: await ask(H, H.own('/notgzip')), location: await ask(H, H.own('/location')), status042: await ask(H, H.own('/status042', RP)), cut: await ask(H, H.own('/cut')) };
  ok(isPlain(own.notgzip) && isPlain(own.location) && isPlain(own.status042) && own.cut.how === 'broken' && own.cut.text.includes('<p>line 300 '), '① the own road (the hub\'s own instance, server.js\'s form): the same plain reply, the same broken end', Object.entries(own).map(([k, a]) => [k, brief(a)]));
  const after = await ask(H, H.sealed('/whole'));
  ok(H.code === null && after.status === 200 && after.how === 'whole' && after.text.includes('<p>line 599 '), '① after all of it the hub is up, the same process: a whole page reads whole', [H.code, brief(after)]);
});

// ② THE RED: the release's copy, a child a fault
await section('②', async () => {
  const DIES = { notgzip: 'Z_DATA_ERROR', cut: 'Z_BUF_ERROR', rawdeflate: 'Z_DATA_ERROR', cookie: 'TypeError', location: 'ERR_INVALID_URL', link: 'ERR_INVALID_URL', coding: 'TypeError', metacoding: 'TypeError' };   // each fault, and the name of the error that ends the hub
  const FAULTS = [...Object.entries(DIES).map(([k, name]) => [k, name, (h) => h.sealed('/' + k)]), ['status042', 'ERR_HTTP_INVALID_STATUS_CODE', (h) => h.sealed('/status042', RP)], ['trailer, on the own road', 'ERR_HTTP_TRAILER_INVALID', (h) => h.own('/trailer', RP)], ['cookie, on the own road', 'TypeError', (h) => h.own('/cookie')],
    // the sockets: any at all on the own road, and one whose address cannot be read on the sealed one
    ['a good socket of the own road', 'proxyPass.schemeRefused is not a function', (h) => h.own('/socket'), socketEnd], ...Object.entries(UNREAD).map(([name, a]) => [`a sealed socket to ${a}`, name, (h) => h.at('sealed', a), socketEnd])];
  const ends = []; for (let i = 0; i < FAULTS.length; i += 4) ends.push(...await Promise.all(FAULTS.slice(i, i + 4).map(async ([k, name, at, go = ask]) => { const h = await hub(BARE); await go(h, at(h)); return { k, code: await h.over(), named: h.out.includes(name) }; })));   // four hubs at a time
  ok(ends.every((e) => typeof e.code === 'number' && e.code !== 0 && e.named), `② RED (the release's copy: the bare package, each fault its own child): ${ends.length} hubs of ${ends.length} END, each by its fault's own error, which nobody heard`, ends);
  rawOver.length = 0; let state = 'waiting'; ask(OLD, OLD.sealed('/switch', RP)).then(() => { state = 'answered'; }, () => { state = 'never'; });
  await until(() => rawOver.includes('/switch'), 'the site\'s 101 connection over'); await ask(OLD, OLD.sealed('/small'));   // the site's connection is over, and a later ask has gone round
  ok(state === 'waiting', '② RED (the release\'s copy): the site that answered 101 is gone, a later page has come and gone, and the browser still waits', state);
});

// ③ WHAT IS NO FAULT IS AS IT WAS
await section('③', async () => {
  const other = [], faces = (a, h) => { const flat = (s) => String(s).split(h.pass).join('PASS').split(`:${h.port}`).join(':HUB'), x = a.raw.flatMap((n, i) => (i % 2 || /^date$/i.test(n) ? [] : [[n, a.raw[i + 1]]])), t = flat(a.text); return [a.status, a.how, flat(JSON.stringify(x)), t.length, crypto.createHash('sha256').update(t).digest('hex')].join(' | '); };   // the pass and the hub's port are each child's own
  const ASKS = [['/whole'], ['/whole', { headers: GZ }], ['/plain'], ['/plain', { headers: GZ }], ['/css'], ['/big'], ['/empty'], ['/same'], ['/range', { headers: { range: 'bytes=0-3' } }], ['/go'], ['/zlibdeflate'], ['/onecookie'], ['/whole', { method: 'HEAD' }], ['/big', { method: 'HEAD' }], ['/nowhere']];
  let deflated = ''; for (const [u, o] of ASKS) for (const road of ['sealed', 'own']) { const a = await ask(H, H[road](u), o), b = await ask(OLD, OLD[road](u), o); if (u === '/zlibdeflate') deflated = a.text; if (faces(a, H) !== faces(b, OLD)) other.push([road, u, faces(a, H), faces(b, OLD)]); }
  ok(other.length === 0 && deflated.includes('<p>line 599 '), `③ ${ASKS.length} answers with no fault on both roads (a gzip page, a style sheet, 5 MB, a 204, a 304, a range, a redirect, a deflate page, two good cookies, HEADs, a 404; with the compressor and without): status, the header lines as they came (their order, their spelling, each line of a repeated one) and text are the release copy's own`, other);
  const KEEP = { headers: { connection: 'keep-alive' } };   // the package hands the browser's own word on: a browser that says «close» has the site's connection closed too
  const connsOf = async (h) => { await ask(h, h.sealed('/small'), KEEP); const n = seen.conns; for (let i = 0; i < 3; i++) await ask(h, h.sealed('/small'), KEEP); return seen.conns - n; };
  const c0 = await connsOf(H), c1 = await connsOf(OLD);
  ok(c0 === 0 && c1 === 0, '③ an answer that is whole gives the site\'s connection back as before: three more pages in a row open none, here and on the release\'s copy', [c0, c1]);
  // an event stream: the site sends the next event only when the browser holds the one before, so a piece held back anywhere stops it
  const heardAt = []; const st = await ask(H, H.sealed('/events'), { onAnswer: (r) => r.on('data', (d) => { heardAt.push([String(d).trim(), seen.events]); turns[seen.events < 4 ? 0 : 1](); }) });
  ok(st.how === 'whole' && JSON.stringify(heardAt) === JSON.stringify([1, 2, 3, 4].map((n) => [`data: ${n}`, n])), '③ an event stream streams: each event reaches the browser before the site sends the next, and its end is the site\'s own', [brief(st), heardAt]);
});

// ④ THE BROWSER THAT LEAVES, AND THE BOUND OF A BROKEN ANSWER
await section('④', async () => {
  const leave = async (h, u, mid) => {   // it leaves once the site has its ask (before any answer), or at the answer's first piece
    seen.closed.length = seen.asked.length = 0;
    const q = http.get({ host: '127.0.0.1', port: h.port, path: h.sealed(u), headers: { accept: '*/*' }, agent: false }, (r) => { r.on('error', () => { }); r.once('data', () => { if (mid) q.destroy(); }); }); q.on('error', () => { });
    const gone = new Promise((r) => q.once('close', r)); if (!mid) { await until(() => seen.asked.includes(u), 'the site asked'); q.destroy(); }
    await within(gone, 'the browser gone');
  };
  await section('④ a browser that leaves', async () => {
  await leave(H, '/hold', false); await until(() => seen.closed.includes('/hold'), 'the site\'s held request ended');
  await leave(H, '/endless', true); await until(() => seen.closed.includes('/endless'), 'the site\'s endless answer ended');
  const still = await ask(H, H.sealed('/small'));
  ok(H.code === null && still.how === 'whole', '④ a browser that leaves: the site\'s request ends with it, before the site\'s answer and in the middle of it; the hub is up', [H.code, brief(still)]);
  });
  await section('④ a browser that reads nothing', async () => {
  // a browser that reads nothing of an answer without an end: whatever the site goes on writing, the hub stops reading it (the number: its own buffers and the connections')
  const FAR = 256e6, idle = async (u) => {
    seen.sent = seen.closed.length = 0; const c = net.connect(H.port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1\r\nAccept: */*\r\n\r\n`)); c.pause(); c.on('error', () => { });
    await until(() => seen.sent > 0, 'the endless answer begun'); let was = -1; while (seen.sent !== was && seen.sent < FAR) { was = seen.sent; for (let i = 0; i < 3; i++) await ask(H, H.sealed('/small')); await new Promise((r) => setTimeout(r, 100)); }
    const taken = seen.sent; c.destroy(); await until(() => seen.closed.includes('/endless'), 'the unread answer ended at the site'); return taken;
  };
  const took = [await idle(H.sealed('/endless')), await idle(H.own('/endless'))];
  ok(took.every((n) => n < FAR), `④ a browser that reads nothing of an answer without an end: the hub stops reading the site, on both roads; the site had written ${took.map((n) => (n / 1e6).toFixed(1)).join(' and ')} MB by then (sealed, own), and not one more while three later pages came and went`, took);
  });
  await section('④ the release\'s copy, left', async () => {
  await leave(OLD, '/hold', false); for (let i = 0; i < 3; i++) await ask(OLD, OLD.sealed('/small'));
  ok(!seen.closed.includes('/hold'), '④ RED (the release\'s copy): the browser is gone, three later pages have come and gone, and the site\'s request still stands', seen.closed);
  });
  // it leaves inside its own upload, the site's answer already whole: Node says nothing more to that ask
  const leaveUpload = async (h, who) => { const w = wire(h, upload(h.sealed('/early?' + who, RP), 1000000, 'part')); await until(() => w.text.includes('came early') || w.how, 'the early answer'); const came = w.text.includes('came early'); w.sock.destroy(); await until(() => w.how, 'the browser gone'); return came; };
  await section('④ a browser that leaves inside its upload', async () => {
  const upOld = await leaveUpload(OLD, 'old'); for (let i = 0; i < 3; i++) await ask(OLD, OLD.sealed('/small')); const stands = !rawOver.includes('/early?old');
  const upNow = await leaveUpload(H, 'now'); await until(() => rawOver.includes('/early?now'), 'the site\'s connection ended');
  ok(upNow && upOld && stands, '④ a browser that leaves inside its upload, after the site\'s whole answer: the site\'s connection ends with it (RED, the release\'s copy: three later pages have come and gone, and it still stands)', [upNow, upOld, stands]);
  });
  // a browser of HTTP/1.0: its answer ends where the connection does, so a broken one must not end as a whole one does
  // THE BROWSER'S OWN READER: where the last bytes and the reset lie there at one look, the reader of Node 22 (libuv 1.51, uv__stream_io) reports an ordinary end and never asks the system for the error;
  // Node 24's reads again and gets it. So this browser asks the system itself (`asks`): at an «end» it writes one byte, which a connection that was reset answers with ECONNRESET
  const old10 = (h) => { const w = wire(h, `GET ${h.sealed('/abortedpage')} HTTP/1.0\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`, { asks: true }); return until(() => w.how, 'its end').then(() => [w.how, w.text.slice(0, 13), /\r\n(?:content-length|transfer-encoding):/i.test(w.text)]); };
  await section('④ a browser of HTTP/1.0', async () => {
  const [ten, tenRed] = [await old10(H), await old10(DULL)];
  ok(JSON.stringify(ten) === JSON.stringify(['ECONNRESET', 'HTTP/1.1 200 ', false]) && JSON.stringify(tenRed) === JSON.stringify(['ended', 'HTTP/1.1 200 ', false]), '④ a browser of HTTP/1.0, whose answer has neither a length nor chunks: a broken one is RESET (RED, the reset out of a copy: it ends as a whole one does)', [ten, tenRed]);
  });
  // …and with no luck in it: the hub's door in this process, and a browser that reads nothing until the hub's own socket has said «close». The bytes and the reset always lie there together then
  const held10 = async (M, asks, { u = '/abortedpage', steps = [], opts = {}, begun = null, minor = 0, serve = null } = {}) => {
    let over = false; const door = serve || M.answered(require('unblocker'), { prefix: '/proxy/', responseMiddleware: steps }, { say() { }, tell() { }, ...opts }), s = http.createServer((q, r) => door(q, r, () => r.destroy())); s.on('connection', (c) => c.on('close', () => { over = true; }));
    await new Promise((r) => s.listen(0, '127.0.0.1', r)); const w = wire({ port: s.address().port }, `GET ${H.own(u)} HTTP/1.${minor}\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`, { asks, still: true });
    try { if (begun) await begun(); await until(() => over, 'the end of the hub\'s own socket'); const early = w.how || w.text; w.sock.resume(); await until(() => w.how, 'its end'); return [early, w.how, w.text.slice(0, 13)]; } finally { w.sock.destroy(); s.close(); }
  };
  await section('④ a browser of HTTP/1.0 that reads late', async () => {
  const cut = require(copy('    if (res.req.httpVersionMinor === 0) return s.write(\'\', () => cutOff(res));   // after the last piece is out\n', '', 'the reset', 'no-reset'));
  const now = await held10(PPM, true), red = await held10(cut, true), was = []; for (let i = 0; i < 5; i++) was.push((await held10(PPM, false))[1]);
  ok(JSON.stringify([now, red]) === JSON.stringify([['', 'ECONNRESET', 'HTTP/1.1 200 '], ['', 'ended', 'HTTP/1.1 200 ']]), '④ …and one that reads only when it is all over: the reset is still told from an ordinary end (RED, the reset out of a copy: it ends as a whole one does)', [now, red]);
  const [major, minor] = process.versions.uv.split('.').map(Number), skips = major === 1 && minor < 52;   // 1.51.0 has the short cut, 1.52.1 has it no more
  ok(was.every((x) => x === (skips ? 'ended' : 'ECONNRESET')), `④ RED (the reading as it was: the «end» believed), five times over: ${was.join(', ')} — ${skips ? 'the reset is not seen' : 'this Node reads again, nothing to miss'} (node ${process.version}, libuv ${process.versions.uv})`, was);
  });
  // EVERY PLACE THAT CUTS AN ANSWER THAT HAS BEGUN (cutOff): the bound of a broken one whose browser takes nothing, a step that throws in the middle of it, the failure's reply after its head.
  // To a browser of HTTP/1.0 an ordinary close there says «whole»: a cut page, a cut download
  await section('④ an answer cut in the middle, HTTP/1.0', async () => {
  const plainEnd = require(copy('  try { if (res.req.httpVersionMinor === 0 && s && !(s.writableEnded && !s.writableLength)) { s.resetAndDestroy(); return; } } catch { /* TLS */ }\n', '', 'the cut of an answer to HTTP/1.0', 'plain-cut'));
  const odd = function hubStep(data) { delete data.headers['content-length']; data.stream = data.stream.pipe(new Transform({ readableObjectMode: true, transform(c, e, cb) { this.push(c); setImmediate(() => { this.push(7); cb(); }); } })); };   // its second piece is none that can be written (an answer no text step reads: this one is the last)
  // its browser takes nothing, so the hub reads the site no more (the same count at thirty looks in a row, longer than the first knock of a connection at a full window), and hears nothing of its end either: the site's answer is broken off on the hub's own side
  let breakOff = null; const grabs = function hubStep(data) { breakOff = () => data.remoteResponse.destroy(new Error('gone')); };
  const stuck = async () => { let was = 0, same = 0; await until(() => { same = seen.sent && seen.sent === was ? same + 1 : 0; was = seen.sent; return same >= 30; }, 'the site held back'); breakOff(); };
  const ways = (M, say) => [
    ['the bound', { u: '/endless', steps: [grabs], opts: { boundMs: 40, say }, begun: stuck }],
    ['a step that throws', { u: '/big', steps: [odd], opts: { say } }],
    ['the failure\'s reply', { serve: (q, r) => { r.writeHead(200, { 'content-type': 'text/plain' }); r.write('half', () => M.failureReply(r, new Error('x'))); } }],
  ];
  const read = async (M, minor) => { const got = [], said = []; for (const [what, o] of ways(M, (w) => said.push(w))) { seen.sent = said.length = 0; const [early, how, head] = await held10(M, true, { ...o, minor }); got.push(`${what} (${said.join(', ')}): ${early || how} ${head.trim()}`); } return got; };
  const ten = await read(PPM, 0), tenRed = await read(plainEnd, 0), eleven = await read(PPM, 1), as = (how) => JSON.stringify(['the bound (aborted, late)', 'a step that throws (step)', 'the failure\'s reply ()'].map((w) => `${w}: ${how} HTTP/1.1 200`));
  ok(JSON.stringify(ten) === as('ECONNRESET'), '④ an answer to HTTP/1.0 cut in the middle, at the bound, by a step that throws, by the failure\'s reply: the connection is RESET, so a page or a download that broke never reads as a whole one', ten);
  ok(JSON.stringify(tenRed) === as('ended'), '④ RED (an ordinary close, in a copy: as it was): each of the three ends as a whole answer does', tenRed);
  ok(JSON.stringify(eleven) === as('ended'), '④ over HTTP/1.1 the connection closes as before: the missing end of the answer says it', eleven);
  });
  // THE TWO OTHER DOORS that hand another's answer on (a mounted service's, the hub's forwarder's), by the same rule: the far connection is reset in the middle of an answer framed by its end alone,
  // once the browser has the half that came. Node's reader calls such an answer complete, so nothing but the request's own error tells
  await section('④ the two other doors, a far connection that breaks', async () => {
  const MOUNT = 'src/server/path-mounts.js', FWD = 'src/server/egress-proxy.js', was = (f, from, to, name, tag) => MUT.write(f, anchored(fs.readFileSync(path.join(REPO, f), 'utf8'), from, to, name), tag);
  const broke = async (door, file, minor, whole = false) => {
    let line = null, w = null, told = 0; const far = net.createServer((c) => { line = c; c.on('error', () => { }); c.once('data', () => c.write(`HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n${whole ? 'Content-Length: 8\r\n' : ''}\r\nhalf`)); }); await new Promise((r) => far.listen(0, '127.0.0.1', r));
    const M = require(file), to = far.address().port, fwd = door === 'forwarder' ? M.create({ allow: () => ({ allow: true }), resolve: () => '127.0.0.1', failed: () => { told++; }, log: { log() { } } }) : null;
    const mount = fwd ? null : M.create({ getPortForwards: () => ({ pathMountTarget: () => ({ localPort: to, rec: { pathPublic: true } }) }) }), s = fwd ? null : http.createServer((q, r) => mount.handler(q, r)); if (s) await new Promise((r) => s.listen(0, '127.0.0.1', r));
    // `whole`: the second half lies in the hub, its caller too slow for it (the first write asks for a drain that is said by hand), when the connection breaks behind it, or is silent for the forwarder's bound (said by hand)
    const proto = http.ServerResponse.prototype, { write } = proto, { request } = http; let up = null, ur = null, out = null;
    if (whole) { proto.write = function (...a) { write.apply(this, a); if (out) return true; out = this; return false; }; http.request = (...a) => { up = request(...a); up.once('response', (r) => { ur = r; }); return up; }; }
    try {
      w = wire({ port: fwd ? await fwd.listen() : s.address().port }, `GET ${fwd ? `http://site.example.com:${to}/page` : '/svc/app/page'} HTTP/1.${minor}\r\nHost: 127.0.0.1\r\n\r\n`, { asks: true });
      await until(() => w.text.includes('half'), 'the half that came');
      if (whole) { line.write('half'); await until(() => ur.complete, 'the whole answer read'); if (whole === 'silent') up.socket.emit('timeout'); else { line.resetAndDestroy(); await until(() => up.destroyed, 'the break heard'); } out.emit('drain'); await until(() => w.how || w.text.endsWith('halfhalf'), 'its end'); return w.text.split('\r\n\r\n')[1] + (told || (fwd && fwd.stats.errors) ? `, ${fwd.stats.errors} counted, ${told} told` : ''); }
      line.resetAndDestroy(); await until(() => w.how, 'its end'); return `${w.how}${/\r\n0\r\n\r\n$/.test(w.text) ? ', the end of a whole one said' : ''}`;
    } finally { proto.write = write; http.request = request; if (w) w.sock.destroy(); far.close(); if (s) s.close(); if (fwd) await fwd.close(); }
  };
  const mountWas = was(MOUNT, 'else if (came && !came.complete) { came.unpipe(res); endBroken(res); } };', 'else res.destroy(); };', 'the cut of a mounted service\'s answer', 'mount-cut'), fwdWas = was(FWD, '          up.on(\'error\', () => { if (ur.complete) return; ur.unpipe(res); endBroken(res); });', '', 'the site whose connection breaks', 'fwd-cut');
  const now = [], red = []; for (const minor of [0, 1]) for (const [door, f, old] of [['mount', MOUNT, mountWas], ['forwarder', FWD, fwdWas]]) { now.push(await broke(door, path.join(REPO, f), minor)); red.push(await broke(door, old, minor)); }
  ok(JSON.stringify(now) === '["ECONNRESET","ECONNRESET","ended","ended"]', '④ a mounted service and a site behind the forwarder whose connection breaks in the middle of an answer framed by its end alone: to a caller of HTTP/1.0 the hub\'s is RESET, over HTTP/1.1 the end of a whole answer is never said', now);
  ok(JSON.stringify(red) === '["ended","ended","ended","ended, the end of a whole one said"]', '④ RED (the release\'s lines, in copies): to HTTP/1.0 both end as a whole answer does, and the forwarder says the end of a whole one over HTTP/1.1 too', red);
  const all = [], cut = []; for (const [door, how, f, ask, to] of [['mount', 'reset', MOUNT, 'came && !came.complete', 'came'], ['forwarder', 'reset', FWD, 'if (ur.complete) return; ', ''], ['forwarder', 'silent', FWD, 'came.complete || res.writableNeedDrain', 'res.writableNeedDrain']]) { all.push(await broke(door, path.join(REPO, f), 1, how)); cut.push(await broke(door, was(f, ask, to, 'the answer that is here whole', `${door}-${how}`), 1, how)); }
  const counted = await broke('forwarder', was(FWD, 'if (!(came && came.complete)) upFailed(e);', 'upFailed(e);', 'a whole answer is no failure', 'fwd-counted'), 1, 'reset');
  ok(counted === 'halfhalf, 1 counted, 1 told' && !all.join().includes('counted'), '④ …and it is no failure in the forwarder\'s count, nor one its door is told of (RED, in a copy: both)', [all, counted]);
  ok(JSON.stringify([all, cut]) === '[["halfhalf","halfhalf","halfhalf"],["half","half","half"]]', '④ …and one that is here whole when its connection breaks (a refusal sent before the upload is over ends so), or stays open and silent past the forwarder\'s bound: a slow caller has all of it, at both doors (RED, the answer not asked, in copies: its second half is lost)', [all, cut]);
  });
  // the forwarder's bound is for a site's silence: this browser takes nothing, so the hub reads the site no more, and the bound comes meanwhile (said by hand). The site then says its last word and ends
  await section('④ a browser that pauses, at the forwarder', async () => {
  const FWD = 'src/server/egress-proxy.js', real = path.join(REPO, FWD), src = fs.readFileSync(real, 'utf8'), no = (from, to, name, tag) => MUT.write(FWD, anchored(src, from, to, name), tag);
  const paused = async (file) => {
    const MB = Buffer.alloc(1 << 20, 'a'); let line = null, over = false, up = null, out = null, anew = 0;
    const far = net.createServer((c) => { line = c; c.on('error', () => { }); const more = () => { while (!over && c.write(MB)); if (over) c.end('the last word'); }; c.on('drain', more); c.once('data', () => { c.write('HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\n\r\n'); more(); }); }); await new Promise((r) => far.listen(0, '127.0.0.1', r));
    const fwd = require(file).create({ allow: () => ({ allow: true }), resolve: () => '127.0.0.1', log: { log() { } } }), { request } = http, proto = http.ServerResponse.prototype, { writeHead } = proto;
    http.request = (...a) => (up = request(...a)); proto.writeHead = function (...a) { out = this; return writeHead.apply(this, a); };
    const c = net.connect(await fwd.listen(), '127.0.0.1', () => c.write(`GET http://site.example.com:${far.address().port}/page HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n`)); let tail = '', ended = false; c.pause(); c.on('error', () => { }); c.on('data', (d) => { tail = (tail + d.subarray(-60).toString('latin1')).slice(-60); }); c.on('close', () => { ended = true; });
    try {
      await until(() => out && out.writableNeedDrain, 'the hub held back by its browser'); const s = up.socket, set = s.setTimeout; s.setTimeout = (...a) => { anew++; return set.apply(s, a); };
      s.emit('timeout'); over = true; c.resume(); await until(() => ended, 'its end'); return [tail.endsWith('\r\n0\r\n\r\n'), anew > 0];
    } finally { http.request = request; proto.writeHead = writeHead; c.destroy(); if (line) line.destroy(); far.close(); await fwd.close(); }
  };
  const now = await paused(real), red = await paused(no('came.complete || res.writableNeedDrain', 'came.complete', 'the hub\'s own pause', 'no-pause')), once = await paused(no('          res.on(\'drain\', () => { if (s.timeout) s.setTimeout(s.timeout); });\n', '', 'the bound that counts anew', 'no-anew'));
  ok(JSON.stringify([now, red[0], once]) === '[[true,true],false,[true,false]]', '④ a browser behind the forwarder that takes nothing for longer than the bound: its download goes on to the end, and the bound counts anew once it takes again (RED, the hub\'s own pause not told from the site\'s silence: the download is cut; RED, not counted anew: the bound is not set again)', [now, red, once]);
  });
  // a mounted service that answers before the upload is over and closes: the rest is thrown away, and must not stand on the caller's connection
  await section('④ an upload behind a mounted service that has answered', async () => {
  const mount = 'src/server/path-mounts.js', real = path.join(REPO, mount), unread = MUT.write(mount, anchored(fs.readFileSync(real, 'utf8'), '    up.on(\'close\', () => { req.unpipe(up); req.resume(); });', '', 'the rest of an upload'), 'mount-unread'), SIZE = 2000000, NEXT = 'GET /svc/app/next HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n';
  const after = async (file, later) => {
    const lines = [], far = net.createServer((c) => { lines.push(c); c.on('error', () => { }); c.once('data', (d) => { const get = String(d).startsWith('GET '); c.write(`HTTP/1.1 ${get ? '200 OK' : '413 Payload Too Large'}\r\nContent-Length: 4\r\n${get ? 'Connection: close\r\n' : ''}\r\n${get ? 'next' : 'huge'}`); if (!get) c.destroySoon(); }); }); await new Promise((r) => far.listen(0, '127.0.0.1', r));
    const door = require(file).create({ getPortForwards: () => ({ pathMountTarget: () => ({ localPort: far.address().port, rec: { pathPublic: true } }) }) }), s = http.createServer((q, r) => door.handler(q, r)); await new Promise((r) => s.listen(0, '127.0.0.1', r)); const at = { port: s.address().port };
    const w = wire(at, `POST /svc/app/up HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Length: ${SIZE}\r\n\r\npart`);
    try {
      await until(() => w.how || w.text.includes('huge'), 'the refusal'); w.sock.write('x'.repeat(SIZE - 4) + NEXT);
      if (later) for (let i = 0; i < 3; i++) { const o = wire(at, NEXT); await until(() => o.how || o.text.includes('next'), 'a later ask'); o.sock.destroy(); } else await until(() => w.how || w.text.includes('next'), 'the next ask');
      return [w.text.slice(0, 12), w.text.includes('next')];
    } finally { w.sock.destroy(); s.close(); far.close(); for (const c of lines) c.destroy(); }
  };
  const now = await after(real, false), red = await after(unread, true);
  ok(JSON.stringify([now, red]) === '[["HTTP/1.1 413",true],["HTTP/1.1 413",false]]', '④ an upload to a mounted service that refuses it and closes: the rest is read to its end, and the caller\'s next ask on that connection is heard (RED, left unread, in a copy: three later asks on others have come and gone, and it is not)', [now, red]);
  });
  // a browser that ended its side: Node ends the hub's side too, and a cut that comes while that end is on its way out can reset nothing (libuv refuses, and Node then never closes the connection)
  await section('④ a cut behind the connection\'s own end', async () => {
  const behind = async (M) => {
    let over = false; const s = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/plain' }); r.write('half', () => { r.socket.end(); process.nextTick(() => M.failureReply(r, new Error('x'))); }); }); s.on('connection', (c) => c.on('close', () => { over = true; }));
    await new Promise((r) => s.listen(0, '127.0.0.1', r)); const w = wire({ port: s.address().port }, 'GET / HTTP/1.0\r\nHost: 127.0.0.1\r\n\r\n', { asks: true });
    await until(() => w.how, 'its end'); for (let i = 0; i < 3; i++) await ask(H, H.sealed('/small')); s.close(); return [w.how, over];
  };
  const now = await behind(PPM), red = await behind(require(copy(' && !(s.writableEnded && !s.writableLength)', '', 'the end on its way out', 'always-reset')));
  ok(JSON.stringify([now, red]) === '[["ended",true],["ended",false]]', '④ …and one whose own end is on its way out is closed (RED, asked for a reset all the same, in a copy: the hub\'s connection still stands after three later pages)', [now, red]);
  });
  // the rest of an upload that nobody reads
  await section('④ an upload nobody reads', async () => {
  const stuck = await nextAfter(DULL); for (let i = 0; i < 3; i++) await ask(DULL, DULL.sealed('/small')); const second = stuck.text.includes('HTTP/1.1 200 '); stuck.sock.destroy();
  ok(stuck.text.startsWith('HTTP/1.1 502 ') && !second, '④ RED (the upload not read on, in a copy): the browser\'s next ask on that connection is never heard, three later pages on others have come and gone', [stuck.how, stuck.text.slice(0, 60)]);
  });
  // the bound, on a stand-in of the browser's connection (Node's own answer object on it) and of the package: `takes` = whether the browser reads
  const B = 40, turn = (ms) => new Promise((r) => setTimeout(r, ms));
  const serve = (M, takes, { read = () => { }, steps = [], ...opts } = {}) => {
    const x = { said: [], got: '', takes, waits: null, site: Object.assign(new Readable({ read }), { statusCode: 200, complete: false }) };
    x.sock = Object.assign(new Duplex({ read() { }, write(c, enc, cb) { if (x.takes) { x.got += c; cb(); } else x.waits = () => { x.got += c; cb(); }; } }), { destroySoon: net.Socket.prototype.destroySoon }); x.sock.on('error', () => { });
    const res = x.res = new http.ServerResponse({ method: 'GET', httpVersionMajor: 1, httpVersionMinor: 1 }); res.assignSocket(x.sock); x.sock.on('drain', () => res.emit('drain'));   // Node's server hands a connection's drain to its answer
    const Pack = Object.assign(function Pack(config) { return (req, r) => { const data = { url: 'http://site.example.com/', clientRequest: req, clientResponse: r, headers: {} }; for (const f of config.requestMiddleware) f(data); Object.assign(data, { remoteResponse: x.site, stream: x.site, headers: { 'content-type': 'text/plain' } }); for (const f of config.responseMiddleware) f(data); }; }, { cookies: () => ({ handleResponse() { } }) });
    M.answered(Pack, { prefix: '/x/', responseMiddleware: steps }, { boundMs: B, say: (w) => x.said.push(w), ...opts })({ headers: {} }, res, () => x.said.push('to the door'));
    return x;
  };
  const bounded = async (M, takes) => { const x = serve(M, takes); x.site.push('one'); await turn(3 * B); return x; };
  await section('④ the bound', async () => {
  const open = await bounded(PPM, true), before = open.got; open.site.push('two'); await turn(1); const after = open.got; open.site.complete = true; open.site.push(null); await until(() => open.got.endsWith('\r\n0\r\n\r\n'), 'its own end');
  ok(before.includes('one') && !before.includes('two') && after.includes('two') && open.said.length === 0 && !open.sock.destroyed, '④ an answer that goes well has no bound: silent for three bounds, its next piece goes through at once, its end is its own', [before, after, open.said]);
  const brk = async (M) => { const x = await bounded(M, false); const early = [...x.said]; x.site.destroy(new Error('gone')); await turn(3 * B); return [early.length, ...x.said, x.sock.destroyed]; };
  const late = await brk(PPM), lateRed = await brk(require(copy('    timer = setTimeout(() => { told(say, \'late\'); cutOff(res); }, boundMs); if (timer.unref) timer.unref();\n', '', 'the bound', 'no-bound')));
  ok(JSON.stringify(late) === JSON.stringify([0, 'aborted', 'late', true]), '④ a broken answer whose browser takes nothing: its connection ends at the bound, said as late', late);
  ok(JSON.stringify(lateRed) === JSON.stringify([0, 'aborted', false]), '④ RED (no bound, in a copy): the connection still stands after three bounds', lateRed);
  });
  // a browser that takes nothing, and then reads: the site is asked for no more than the connection's own buffers hold (counted in turns of the loop, never in time)
  await section('④ the site held back', async () => {
  const PIECES = 400, slow = async (M) => { let n = 0; const x = serve(M, false, { read() { if (n < PIECES) { n++; setImmediate(() => { if (!this.destroyed) this.push(PART.slice(0, 16384)); }); } } }); for (let i = 0; i < 4 * PIECES; i++) await new Promise((r) => setImmediate(r)); return { x, held: n, asked: () => n }; };
  const s0 = await slow(PPM), s1 = await slow(require(copy('start(); if (res.write(c) === false) last.pause(); }));', 'start(); res.write(c); }));', 'the pause', 'no-pause'))); s0.x.takes = true; s0.x.waits(); await until(() => s0.asked() === PIECES, 'the rest of the pieces');
  ok(s0.held < 40 && s0.asked() === PIECES && s1.held === PIECES, `④ a browser that does not take what comes: the site is held back (a handful of ${PIECES} pieces asked for), and goes on once the browser reads; RED (no pause, in a copy): all ${PIECES} are gathered in the hub`, [s0.held, s0.asked(), s1.held]); for (const s of [s0, s1]) s.x.res.destroy();
  });
  // a throw of a step of the hub's own: beside the closed word its class and its frames, never its message
  const thrown = async (M) => { const lines = [], x = serve(M, true, { steps: [function hubStep() { throw new TypeError('the words of a site'); }], log: { warn: (l) => lines.push(l) } }); await until(() => /\r\n\r\n[^]*\n$/.test(x.got), 'the plain reply'); return [x.got.slice(0, 13), [...x.said], lines]; };
  await section('④ a step that throws', async () => {
  const own1 = await thrown(PPM), own2 = await thrown(require(copy(' if (word === \'step\') told(tell, err, STEP_MET);', '', 'the error handed on', 'untold')));
  ok(own1[0] === 'HTTP/1.1 502 ' && JSON.stringify(own1[1]) === '["step"]' && own1[2].length === 1 && /^\[proxy\] a failure with no code, in a step of a site's answer: TypeError at hubStep /.test(own1[2][0]) && !own1[2][0].includes('the words') && own2[0] === 'HTTP/1.1 502 ' && own2[2].length === 0, '④ a step of the hub\'s own that throws: the plain reply, the closed word, and the error\'s class and frames in the journal, never its message (RED, not handed on, in a copy: it reads as a fault of the site)', [own1, own2]);
  });
  // a journal word that throws is no fault of the answer
  await section('④ a journal word that throws', async () => {
  const mute = async (M) => { const x = serve(M, true, { steps: [function hubStep() { throw new TypeError('x'); }], say() { throw new Error('no journal'); } }); await until(() => /\r\n\r\n[^]*\n$/.test(x.got) || x.said.length, 'its end'); return [x.got.slice(0, 13), ...x.said]; };
  const m1 = await mute(PPM), m2 = await mute(require(copy('{ try { to(...words); } catch { /* the answer first */ } };', '{ to(...words); };', 'the word in a try', 'loud-word')));
  ok(JSON.stringify([m1, m2]) === JSON.stringify([['HTTP/1.1 502 '], ['', 'to the door']]), '④ a fault whose journal word throws: the browser still gets the plain reply; RED (the word not in a try, in a copy): the throw reaches the door in its place', [m1, m2]);
  });
  // the compressor emptied before the end: without it the browser holds none of the page the hub had read
  const full = await ask(DULL, DULL.sealed('/small'), { headers: GZ }), lost = await ask(DULL, DULL.sealed('/abortedpage'), { headers: GZ });
  ok(full.how === 'whole' && full.text.includes('small') && lost.how !== 'whole' && !lost.text.includes('small'), '④ RED (the compressor not emptied, in a copy that serves the whole page right): the small page that had been read never reaches the browser', [brief(full), brief(lost)]);
});

// ⑥ THE SOCKETS, AND WHAT IS THROWN BEFORE THE PACKAGE'S ANSWER STEPS
await section('⑥', async () => {
  await section('⑥ a page\'s socket', async () => {
  const talks = []; for (const road of ['own', 'sealed']) { const w = socketAsk(H, H[road]('/socket')); await until(() => w.text.includes('\r\n\r\n') || w.how, 'the handshake'); w.sock.write('a word'); await until(() => w.text.endsWith('a word') || w.how, 'the word said back'); talks.push([road, w.text.slice(0, 13), w.text.endsWith('\r\n\r\na word'), w.how]); w.sock.destroy(); }
  ok(JSON.stringify(talks) === JSON.stringify([['own', 'HTTP/1.1 101 ', true, null], ['sealed', 'HTTP/1.1 101 ', true, null]]), '⑥ a page\'s socket on both roads, through server.js\'s own dispatcher: it opens and carries both ways (RED in ②: the release\'s hub ends at the own road\'s)', talks);
  });
  await section('⑥ an address nobody can read', async () => {
  const got = []; for (const road of ['own', 'sealed']) for (const a of Object.values(UNREAD)) { const w = await socketEnd(H, H.at(road, a)), page = await ask(H, H.at(road, a), { headers: { 'accept-language': 'zh' } }); got.push([road, a, w.text.slice(0, 13), page.status, page.how, page.text.includes(PPM.UNREAD_WORDS.zh)]); }
  const other = []; for (const road of ['own', 'sealed']) other.push((await ask(H, H.at(road, 'httpx://site.example.com/'), { headers: { 'accept-language': 'zh' } })).text.includes(PPM.SCHEME_WORDS.zh));
  ok(got.every((g) => g[2] === 'HTTP/1.1 400 ' && g[3] === 400 && g[4] === 'whole' && g[5]) && other.every(Boolean), '⑥ an address the package\'s parser cannot read, asked by a socket and by a page, on both roads: refused (400), and the page says that it cannot be read; one of another scheme is told that only http or https opens (both in the browser\'s own language)', [got, other]);
  });
  // A SOCKET THE SITE DOES NOT OPEN, on the own road: the browser's is ended, and nothing of it is left at the site
  const GONE = await deadPort();   // a port nothing listens at
  const started = async (h, p) => { const n = seen.asked.length, w = socketAsk(h, h.own(p)); await until(() => seen.asked.slice(n).includes(p) || w.how, `the site's ask for ${p}`); return w; };
  const three = async (h) => { for (let i = 0; i < 3; i++) await ask(h, h.sealed('/small')); };   // three later pages have come and gone
  await section('⑥ a socket the site does not open', async () => {
  const no = await socketEnd(H, H.own('/nosocket')), away1 = await started(H, '/silentsocket'); away1.sock.end();
  await until(() => seen.over.includes('/nosocket') && seen.over.includes('/silentsocket') && away1.how, 'the end of both at the site'); const dead = await socketEnd(H, H.own('/socket', GONE));
  ok(no.text === 'HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\n\r\n' && away1.text === '' && dead.text.startsWith('HTTP/1.1 502 ') && !H.out.includes(String(GONE)), '⑥ a socket the site does not open: its plain no ends the browser\'s with the site\'s status; a browser that leaves before any answer; each ends the hub\'s connection to the site; a site that cannot be reached is a 502, its address in no journal line', [no.text, away1, dead.text]);
  seen.over.length = 0; const no2 = await started(DULL, '/nosocket'), away2 = await started(DULL, '/silentsocket'); away2.sock.end(); await socketEnd(DULL, DULL.own('/socket', GONE)); await three(DULL);
  ok(no2.how === null && no2.text === '' && away2.how === null && seen.over.length === 0 && DULL.out.includes(String(GONE)), '⑥ RED (the package\'s socket road alone, in a copy): three later pages have come and gone, and the browser that was told no still waits, the one that left is still held, both connections stand at the site; and the address that could not be reached is in the journal', [no2.how, no2.text, away2.how, seen.over]);
  });
  // the same road in this process, where the browser's end of it is in hand: the bound, short, and a login that is revoked
  const doorOf = async (door) => { const s = http.createServer(), ends = [], thrown = []; s.on('upgrade', (q, so, head) => { so.on('error', () => { }); ends.push(so); try { door(q, so, head); } catch (e) { thrown.push(e.name); so.destroy(); } }); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return { ends, thrown, port: s.address().port, own: H.own }; };
  const stand = (M, opts, config) => doorOf(M.answered(require('unblocker'), { prefix: '/proxy/', ...config }, opts).onUpgrade);
  await section('⑥ a site that says nothing', async () => {
  const n0 = seen.asked.length, late = await socketEnd(await stand(PPM, { socketMs: 300 }), H.own('/silentsocket')); await until(() => !seen.asked.slice(n0).includes('/silentsocket') || seen.over.includes('/silentsocket'), 'its end at the site');   // a machine that stood still for the whole bound: the site was never asked
  const never = await started(await stand(require(copy('const bound = setTimeout(unanswered, socketMs);', 'const bound = setTimeout(() => { }, socketMs);', 'the bound of an unanswered ask', 'no-ask-bound')), { socketMs: 100 }), '/silentsocket'); await new Promise((r) => setTimeout(r, 300)); await three(H);
  ok(late.text.startsWith('HTTP/1.1 502 ') && PPM.SOCKET_ANSWER_MS === 30000 && never.how === null && never.text === '', '⑥ a site that says nothing to a socket\'s ask: ended at the bound (30 s where it ships), at the site too; RED (no bound, in a copy): after three bounds and three later pages the browser still waits', [late.text, never.how, never.text]); never.sock.destroy();
  });
  // a refused browser that goes on writing: the refusal is over on both sides, though nobody read what it wrote before
  await section('⑥ a refused browser that goes on writing', async () => {
  const wrote = async (M) => {
    const P = M.create({ hubAddrs: () => [], log: { warn() { }, log() { } } }), s = await doorOf((q, so, head) => { until(() => so.readableLength > 0, 'the browser\'s words').then(() => P.upgrade(q, so, head)).catch(() => so.destroy()); });
    const w = socketAsk(s, `/sealed/${'x'.repeat(24)}/http://site.example.com/socket`); await until(() => s.ends.length, 'the ask at the door'); w.sock.write('more words'); await until(() => w.how, 'its end'); return { w, over: () => s.ends[0].destroyed };
  };
  const read = await wrote(PPM); await until(read.over, 'the refused connection\'s end'); const unread = await wrote(require(copy('  if (typeof socket.resume === \'function\') socket.resume();\n', '', 'what it wrote read on', 'unread'))); await three(H);
  ok(read.w.text === 'HTTP/1.1 410 Gone\r\nContent-Length: 0\r\n\r\n' && unread.w.text === read.w.text && !unread.over(), '⑥ a refused socket whose browser goes on writing: its connection is over; RED (what it wrote left unread, in a copy): three later pages have come and gone, and the hub still holds it', [read.w.text, unread.w.text, unread.over()]);
  });
  // a refused browser that never ends its own side: over at the bound, whoever refused it (the hub, the site's plain no, the package at an address that names no site)
  await section('⑥ a refused browser that never ends', async () => {
  const lasting = async (M, p) => {
    const s = await stand(M, { boundMs: 200 }), sock = net.connect({ port: s.port, host: '127.0.0.1', allowHalfOpen: true }), w = { text: '' }; sock.setEncoding('latin1').on('data', (d) => { w.text += d; }).on('error', () => { });
    sock.write(`GET ${p} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n`); await until(() => sock.readableEnded, 'its refusal, whole'); return { sock, text: w.text.slice(0, 13), over: () => s.ends[0].destroyed };
  };
  const held = []; for (const p of [H.own('/nosocket'), H.own('/socket', GONE), '/proxy/']) { const x = await lasting(PPM, p); await until(x.over, 'the refused connection\'s end at the bound'); held.push(x.text); x.sock.destroy(); }
  const holds = await lasting(require(copy('  const late = setTimeout(() => socket.destroy(), boundMs);', '  const late = setTimeout(() => { }, boundMs);', 'the bound of a refused socket', 'refused-stands')), H.own('/nosocket')); await new Promise((r) => setTimeout(r, 600)); await three(H);
  ok(JSON.stringify(held) === JSON.stringify(['HTTP/1.1 404 ', 'HTTP/1.1 502 ', 'HTTP/1.1 400 ']) && !holds.over(), '⑥ a refused socket whose browser never ends its side: over at the bound, the site\'s no, a site that cannot be reached, an address that names no site; RED (no bound, in a copy): after three bounds and three later pages it stands', [held, holds.text, holds.over()]); holds.sock.destroy();
  });
  // the package throws once its request is made (a header Node writes only beside a chunked body): the door is told, and nothing of the request is left.
  // The hub takes that header out of every request (headOf), so a step of the scene's own, behind the hub's, puts it back
  await section('⑥ a request half made', async () => {
  const half = async (M) => {
    const agent = new http.Agent(), dial = agent.createConnection.bind(agent), lines = []; agent.createConnection = (...a) => { const l = dial(...a); lines.push(l); return l; };
    const s = await stand(M, {}, { httpAgent: agent, requestMiddleware: [(data) => { data.headers.trailer = 'x'; }] }), w = wire(s, `GET ${H.own('/silentsocket')} HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n\r\n`); await until(() => w.how, 'its end'); return { thrown: s.thrown, both: () => [lines.length, lines.every((l) => l.destroyed)] };
  };
  const cut = await half(PPM); await until(() => cut.both()[1], 'the end of what was asked'); const left = await half(require(copy(' made.destroy(); }', ' }', 'the end of a request half made', 'half-made'))); await three(H);
  ok(cut.thrown.length === 1 && cut.both()[0] === 1 && left.thrown.length === 1 && left.both()[0] === 1 && !left.both()[1], '⑥ the package throws once its request is made: the door is told, and the connection to the site is over; RED (in a copy): three later pages have come and gone, and it stands there', [cut.thrown, cut.both(), left.thrown, left.both()]);
  });
  await section('⑥ a login that is revoked', async () => {
  const revoked = async (M) => { const s = await stand(M), w = await started(s, '/socket'); await until(() => w.text.includes('\r\n\r\n'), 'the handshake'); seen.over.length = 0; s.ends[0].destroy(); await until(() => w.how, 'the browser\'s end'); };
  await revoked(PPM); await until(() => seen.over.includes('/socket'), 'the open socket\'s end at the site');
  await revoked(require(copy('      socket.once(\'close\', () => line.end());', '', 'the site\'s end of an open socket', 'line-left'))); await three(H);
  ok(!seen.over.includes('/socket'), '⑥ an open socket the hub ends (a login that is revoked) ends at the site too; RED (in a copy): three later pages have come and gone, and it stands there', seen.over);
  });
  // an open socket whose browser ended it, at a site that never ends its own side: both of the hub's connections are over at the bound
  await section('⑥ an open socket at a deaf site', async () => {
  const deaf = async (M, opts) => {
    const agent = new http.Agent(), dial = agent.createConnection.bind(agent), lines = []; agent.createConnection = (...a) => { const l = dial(...a); lines.push(l); return l; };
    const s = await stand(M, { boundMs: 200, ...opts }, { httpAgent: agent }), w = await started(s, '/deafsocket'); await until(() => w.text.includes('\r\n\r\n'), 'the handshake'); w.sock.end();
    await until(() => s.ends[0].readableEnded, 'the browser\'s end, heard by the hub'); return { w, both: () => [s.ends[0].destroyed, lines.length === 1 && lines[0].destroyed] };
  };
  const ends = await deaf(PPM, {}); await until(() => ends.both().every(Boolean) && ends.w.how, 'the end of both connections');
  const stays = await deaf(require(copy('late = setTimeout(() => { socket.destroy(); line.destroy(); }, boundMs);', 'late = setTimeout(() => { }, boundMs);', 'the bound of an open socket\'s end', 'half-open')), {}); await new Promise((r) => setTimeout(r, 600)); await three(H);
  ok(JSON.stringify(stays.both()) === '[false,false]' && stays.w.how === null, '⑥ an open socket the browser ends, at a site that never ends its side: over at the bound, both connections; RED (no bound, in a copy): after three bounds and three later pages both stand', [stays.both(), stays.w.how]);
  });
  // the two guards that stand for a throw nobody foresaw, each alone: a door's own step that throws before the package is asked
  const NOTHING = { warn() { }, log() { } }, throws = () => { throw new TypeError('x'); };
  await section('⑥ the sealed door\'s guard', async () => {
  const guarded = async (M) => { const P = M.create({ hubAddrs: () => [], log: NOTHING, keyOf: throws }), s = await doorOf(P.upgrade), w = await socketEnd(s, `/sealed/${P.mint('view-guard', '127.0.0.1')}/http://site.example.com/socket`); return [w.text.slice(0, 13), ...s.thrown]; };
  const g1 = await guarded(PPM), g2 = await guarded(require(copy('{ try { return sealedSocket(req, socket, head); } catch (err) { return endSocketPlainly(socket, err, sayFailure); } }', '{ return sealedSocket(req, socket, head); }', 'the sealed socket\'s guard', 'unguarded')));
  ok(JSON.stringify([g1, g2]) === JSON.stringify([['HTTP/1.1 500 '], ['', 'TypeError']]), '⑥ a step of the sealed socket\'s door that throws: answered on the socket (500); RED (the guard alone out, in a copy): the throw reaches the dispatcher', [g1, g2]);
  });
  await section('⑥ the own road\'s guard', async () => {
  const handed = async (M) => { let got = 'nobody told'; try { await M.create({ hubAddrs: () => [] }).ownRoad(throws)({ url: '/proxy/http://127.0.0.1/', headers: {} }, {}, (e) => { got = e && e.name; }); } catch { got = 'a rejection'; } return got; };
  const h1 = await handed(PPM), h2 = await handed(require(copy('return (req, res, next) => road(req, res, next).catch(next);', 'return road;', 'the own road\'s rejection', 'unheard')));
  ok(h1 === 'TypeError' && h2 === 'a rejection', '⑥ a step of the own road\'s async door that throws: handed to the failure step; RED (that alone out, in a copy): a rejection nobody hears', [h1, h2]);
  });
  // a refused socket stands until the browser has read its 400: one that resets its connection there is heard
  await section('⑥ a reset during its refusal', async () => {
  const HOLD = "require('./src/server/live-socket.js').holdRawSocket(socket, 'the embedded browser\\'s proxy'); ", HAND = "require('./src/server/tailnet-door.js').upgrade(unblocker)";
  const resets = async (h) => { const w = socketAsk(h, h.at('own', 'httpx://a/')); w.sock.once('data', () => w.sock.resetAndDestroy()); await until(() => w.how, 'the reset'); return w.text.slice(0, 13); };
  const kept = await resets(H); await until(() => /\[live-socket\] the embedded browser's proxy: E[A-Z]+ /.test(H.out) || H.code !== null, 'the reset heard');
  const unheld = await hub(REAL, MUT.write('server.js', anchored(anchored(fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), HOLD, '', 'the hold before the refusal'), HAND, HOLD + HAND, 'the hold before the hand-off'), 'held-late')), lost = await resets(unheld), code = await unheld.over();
  ok(H.code === null && kept === 'HTTP/1.1 400 ' && lost === kept && typeof code === 'number' && code !== 0 && /Unhandled 'error' event/.test(unheld.out), '⑥ a browser that resets its connection while its refusal is on the way: the hub hears it and stays up; RED (the socket held only before the hand-off, in a copy of the dispatcher): the hub ends', [H.code, kept, lost, code]);
  });
  // the two instances behind the own road's async door: the package throws while the request is made
  await section('⑥ the instances behind the own road', async () => {
  const MARKED = { accept: 'image/*', 'sec-fetch-site': 'same-origin', 'sec-fetch-mode': 'no-cors', 'sec-fetch-dest': 'image' }, UNMARKED = { accept: '*/*' }, away = `http://site.example.com:${SP}/small?__proxy_cookies_to=http://a[b/`;
  const thrown = [await ask(H, H.at('own', away), { headers: MARKED }), await ask(H, H.at('own', away), { headers: UNMARKED })];
  ok(thrown.every((a) => a.status === 500 && a.how === 'whole' && a.text.startsWith(PPM.FAILURE_KINDS.failed.words.en)), '⑥ a throw while the request is made, in the sub-resource instance and in the one of a request with no mark: the plain reply', thrown.map(brief));
  const waits = {}; for (const [k, u, headers] of [['marked', away, MARKED], ['unmarked', away, UNMARKED], ['unread', UNREAD.URIError, {}]]) { waits[k] = 'waiting'; ask(OLD, OLD.at('own', u), { headers }).then(() => { waits[k] = 'answered'; }, () => { waits[k] = 'never'; }); }
  await until(() => OLD.out.split('unhandledRejection: ').length === 4, 'the three rejections'); for (let i = 0; i < 3; i++) await ask(OLD, OLD.sealed('/small'));
  ok(Object.keys(waits).length === 3 && !Object.values(waits).includes('answered'), '⑥ RED (the release\'s copy): the same two and a page whose address cannot be read — each a rejection nobody answers; three later pages have come and gone, and all three browsers still wait', waits);
  });
  const after = await ask(H, H.sealed('/small')); ok(H.code === null && after.how === 'whole', '⑥ after all of it the hub is up, the same process', [H.code, brief(after)]);
});

// ⑤ THE JOURNAL
await section('⑤', async () => {
  const lines = H.said().filter((l) => !l.endsWith(' more since the last such line)')), words = lines.map((l) => (/^\[proxy\] a fault in a site's answer: ([a-z]+)$/.exec(l) || [])[1]);
  ok(words.sort().join() === ['unzip', 'short', 'aborted', 'step', 'head', /* the hub's own instance: */ 'unzip', 'short', 'step', 'head'].sort().join(), '⑤ the journal of the hub that met every fault: each closed word once a road (the sealed one: unzip, short, aborted, step, head; the own one: unzip, short, step, head), however often it came (server.js\'s instance and this file\'s three have a sayer each)', lines);
  const rest = H.out.split('\n').filter((l) => !l.startsWith('READY ')).join('\n');
  ok(!/example\.com|127\.0\.0\.1|http:|nameless|Sometimes|\b(?:good|prio|date)=|incorrect header|Invalid URL/.test(rest), '⑤ and nothing else of a site: no address, no name of a cookie, no message of an error', rest);
  ok(!/unhandledRejection|set-cookie-parser/.test(rest) && /^\[proxy\] a failure with no code, in a step of a site's answer: TypeError at /m.test(rest), '⑤ no rejection nobody heard, no line of the package\'s cookie reader; a step that threw with no code left its class and its frames', rest);
  const said = []; let t = 1000; const say = PPM.faultSayer({ log: { warn: (l) => said.push(l) }, now: () => t });
  say('unzip'); say('unzip'); say('unzip'); say('words of a site'); t += PPM.FAILURE_SAY_WINDOW_MS; say('unzip');
  ok(JSON.stringify(said) === JSON.stringify(['[proxy] a fault in a site\'s answer: unzip', '[proxy] a fault in a site\'s answer: step', '[proxy] a fault in a site\'s answer: unzip (2 more since the last such line)']), '⑤ a word is said once a window with the count since; a word outside the closed list is never written', said);
  const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8'), files = ['server.js', ...fs.readdirSync(path.join(REPO, 'src'), { recursive: true }).filter((f) => /\.[cm]?js$/.test(f)).map((f) => path.join('src', f))];
  const makes = files.flatMap((f) => Array(fs.readFileSync(path.join(REPO, f), 'utf8').split('new Unblocker(').length - 1).fill(f));
  ok(files.length > 100 && JSON.stringify(makes) === '["src/server/proxy-pass.js"]' && /const unblocker = require\('\.\/src\/server\/proxy-pass\.js'\)\.answered\(Unblocker, \{/.test(sv) && SRC.split('= made({ prefix: ').length === 4, `⑤ wiring: no instance of the package is made bare — over server.js and every file of src/ (${files.length}) the constructor is called once, in \`answered\`; server.js's own and the three of proxy-pass.js go through it`, makes);
  const asks = [...new Set([...sv.matchAll(/\bproxyPass\.(\w+)/g)].map((m) => m[1]))], lacks = (M) => { const P = M.create({}); return asks.filter((n) => typeof P[n] !== 'function'); };
  ok(asks.length >= 6 && lacks(PPM).length === 0 && JSON.stringify(lacks(require(BARE))) === '["schemeRefused"]', `⑤ wiring: every function server.js asks of the pass table (${asks.join(', ')}) is one it has; RED (the release's copy): it lacks schemeRefused`, [asks, lacks(PPM)]);
});

await Promise.all([H.end(), OLD.end(), DULL.end()]);
for (const s of [site, raw]) { try { s.closeAllConnections?.(); } catch { /* none */ } s.close(); }
report();
