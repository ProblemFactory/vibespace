#!/usr/bin/env node
// test-proxy-site-faults — A SITE NEVER ENDS THE HUB, AND NEVER LEAVES A BROWSER WAITING WITHOUT AN END (row B-9d93, 主开发 r15093 / r15108,
// lane card-door-in-chat). The embedded browser's proxy package (unblocker 2.3.1) runs its answer steps with nothing around them and joins
// their streams by bare pipes: a body that is not the gzip it says, a cookie whose Expires is no date, a link Node cannot read reached the
// hub's uncaughtException, which ends it. src/server/proxy-pass.js `answered` makes every instance; these are its legs, THROUGH THE REAL
// DOORS (the sealed road and the own road, behind the hub's compressor) from a loopback stand-in posing as a site; no real site is asked.
//   THE HUB IS A CHILD of this suite, so that a red can die: ① one child under every fault stays up and answers each; ② the release's copy
//   (the bare package) under each fault, a child a fault: it ends; ③ what is not a fault is as on the release's copy, header by header and
//   byte by byte, and nothing is gathered; ④ a browser that leaves (inside its own upload too), a browser of HTTP/1.0; the bound of a broken answer (30 s in the hub), read on a stand-in
//   connection that takes nothing, with a bound of its own; ⑤ the journal's closed words.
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
import { Duplex, Readable } from 'node:stream';
import { checker } from './lib/check.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { anchored, scratchDir } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url), PPM = require(path.join(REPO, 'src/server/proxy-pass.js')), { ok, report } = checker();
const EXPIRES_MS = 25000;   // an expiry for a leg that would never end (it then reads red by name), never a bound a green leg is judged by
const within = (p, what) => { let t = null; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(`never came: ${what}`)), EXPIRES_MS); })]).finally(() => clearTimeout(t)); };
/** one part of the suite: what throws in it is its own red by name, and the parts after it still run */
const section = async (name, fn) => { try { await fn(); } catch (e) { ok(false, `${name} ran to its end`, String((e && e.message) || e).slice(0, 200)); } };
const until = async (fn, what) => { let v = fn(); await within((async () => { while (!v) { await new Promise((r) => setTimeout(r, 10)); v = fn(); } })(), what); return v; };

// ── THE HUB: a child. The doors as server.js mounts them (the compressor before them, the failure step after), no handler for an uncaught error: Node ends it, as server.js's own does
const DIR = scratchDir('proxy-site-faults'), CHILD = path.join(DIR, 'hub.cjs');
fs.writeFileSync(CHILD, `'use strict';
// the hub's proxy doors alone (test-proxy-site-faults): argv = the proxy-pass module (the tree's, or a copy), the repo
const [mod, repo] = process.argv.slice(2);
const rq = require('module').createRequire(repo + '/package.json');
const http = require('http'), express = rq('express'), compression = rq('compression'), Unblocker = rq('unblocker');
const PP = require(mod), PUB = '93.184.215.14';
const lookup = (h, o, cb) => (h === 'site.example.com' ? (o && o.all ? cb(null, [{ address: PUB, family: 4 }]) : cb(null, PUB, 4)) : cb(Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' })));
const P = PP.create({ Unblocker, lookup, dial: (ip) => (ip === PUB ? '127.0.0.1' : ip), hubAddrs: () => [] });
const own = PP.answered(Unblocker, { prefix: '/proxy/', responseMiddleware: [function stripFrameHeaders(data) { delete data.headers['x-frame-options']; }] });
const app = express();
app.use(compression());
app.use('/proxy/', P.ownRoad());
app.use('/sealed/', P.door);
app.use(own);
app.use(['/proxy/', '/sealed/'], P.failure);
const s = http.createServer(app), pass = P.mint('view-faults', '127.0.0.1');
setInterval(() => P.keep([pass], '127.0.0.1'), 10000).unref();   // as the hub's own page keeps it: a pass lives a minute from its last keep
s.listen(0, '127.0.0.1', () => process.stdout.write('READY ' + JSON.stringify({ port: s.address().port, pass }) + '\\n'));
process.stdin.on('end', () => process.exit(0)).resume();   // the suite's own end is this child's
`);
const children = new Set();
process.on('exit', () => { for (const c of children) endChild(c); });
async function hub(mod) {
  const c = spawn(process.execPath, [CHILD, mod, REPO], { stdio: ['pipe', 'pipe', 'pipe'] }); children.add(c);
  const h = { out: '', code: null, said: () => h.out.split('\n').filter((l) => l.startsWith('[proxy] a fault')) };
  c.stdin.on('error', () => { }); for (const s of [c.stdout, c.stderr]) s.on('data', (d) => { h.out += d; });
  const over = new Promise((r) => c.on('close', (code, sig) => { h.code = code === null ? sig : code; children.delete(c); r(h.code); }));
  const ready = await until(() => /^READY (.*)\n/m.exec(h.out) || (h.code !== null ? [null, 'null'] : null), 'the child hub');
  Object.assign(h, JSON.parse(ready[1]) || {}); if (!h.port) throw new Error('the child hub did not start: ' + h.out.slice(0, 800));
  h.over = () => within(over, 'the child\'s end').catch(() => 'still up'); h.end = async () => { c.stdin.end(); await h.over(); };
  h.sealed = (p, port = SP) => `/sealed/${h.pass}/http://site.example.com:${port}${p}`; h.own = (p, port = SP) => `/proxy/http://127.0.0.1:${port}${p}`;
  return h;
}

// ── THE SITE
const LINES = Array.from({ length: 600 }, (_, i) => `<p>line ${i} ${crypto.createHash('sha256').update(String(i)).digest('hex')}</p>`).join('\n');
const PAGE = `<!doctype html><html><head><title>a page</title></head><body>${LINES}</body></html>`, SMALL = '<!doctype html><html><head><title>a page</title></head><body>small</body></html>';
const HTML = { 'content-type': 'text/html; charset=utf-8' }, gz = zlib.gzipSync(PAGE), BIG = crypto.createHash('sha512').update('big').digest().toString('base64').repeat(60000);   // ~5 MB
const PART = 'x'.repeat(60000);
const COOKIES = ['good=1; Path=/', 'date=1; Expires=never', 'site=1; SameSite=Sometimes', '=nameless', 'prio=1; Priority=urgent'];
const seen = { asked: [], closed: [], conns: 0, events: 0 }, turns = [];
const send = (res, head, body, status = 200) => { res.writeHead(status, head); res.end(body); };
const cutAfter = (res, head, body) => { res.writeHead(200, { ...head, 'content-length': 1e6 }); res.write(body, () => res.socket.destroySoon()); };   // said to be a megabyte, ended after `body`
const ROUTES = {
  '/whole': (q, r) => send(r, { ...HTML, 'content-encoding': 'gzip' }, gz), '/plain': (q, r) => send(r, HTML, PAGE), '/small': (q, r) => send(r, HTML, SMALL),
  '/css': (q, r) => send(r, { 'content-type': 'text/css', 'content-encoding': 'gzip' }, zlib.gzipSync('a { background: url(/x.png) }\n'.repeat(200))),
  '/big': (q, r) => send(r, { 'content-type': 'application/octet-stream', 'content-length': BIG.length }, BIG),
  '/empty': (q, r) => send(r, undefined, undefined, 204), '/same': (q, r) => send(r, { etag: '"a"' }, undefined, 304), '/range': (q, r) => send(r, { 'content-type': 'audio/wav', 'content-range': 'bytes 0-3/8', 'accept-ranges': 'bytes', 'content-length': 4 }, 'RIFF', 206),
  '/go': (q, r) => send(r, { location: '/landed' }, '', 302), '/zlibdeflate': (q, r) => send(r, { ...HTML, 'content-encoding': 'deflate' }, zlib.deflateSync(PAGE)),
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
  '/hold': () => { }, '/endless': (q, r) => { r.writeHead(200, { 'content-type': 'application/octet-stream' }); const go = () => { if (!r.destroyed) r.write(PART, go); }; go(); },
  '/events': (q, r) => { r.writeHead(200, { 'content-type': 'text/event-stream' }); turns.push(() => r.write(`data: ${++seen.events}\n\n`), () => r.end()); turns[0](); },
};
const site = http.createServer((q, r) => { const u = q.url.split('?')[0]; seen.asked.push(u); r.on('close', () => { if (!r.writableFinished) seen.closed.push(u); }); (ROUTES[u] || ((_, x) => send(x, {}, 'no such page', 404)))(q, r); });
site.keepAliveTimeout = 60000; site.on('connection', () => { seen.conns++; }); await new Promise((r) => site.listen(0, '127.0.0.1', r)); const SP = site.address().port;
// what Node's own server would never send, word for word on the wire
const NAMED = 'inline; filename="\u560d\u560aSet-Cookie: planted=1"';   // two letters whose bytes pass every check, and whose low bytes are a line's end
const RAW = {
  '/status042': 'HTTP/1.1 042 Odd\r\nContent-Type: text/html\r\nContent-Length: 2\r\n\r\nhi',
  '/switch': 'HTTP/1.1 101 Switching Protocols\r\nUpgrade: other\r\nConnection: Upgrade\r\n\r\n',
  '/badchunk': 'HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nTransfer-Encoding: chunked\r\n\r\n5\r\nhello\r\nZZ\r\n',
  '/named': `HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 2\r\nContent-Disposition: ${NAMED}\r\n\r\nhi`,
  '/trailer': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nTrailer: X-Sum\r\nContent-Length: 2\r\n\r\nhi',
  '/othercoding': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nTransfer-Encoding: identity\r\n\r\nhello',   // framed by the end of its connection
  '/early': 'HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 10\r\n\r\ncame early',   // whole before the upload is over
};
const rawOver = []; const raw = net.createServer((s) => { s.on('error', () => { }); let u = ''; s.on('close', () => rawOver.push(u)); s.on('data', (d) => { const m = /^(?:GET|POST) (\S+) HTTP/.exec(String(d)); if (!m) return; u = m[1]; s.write(RAW[u] || ''); if (u === '/othercoding') s.end(); }); });
await new Promise((r) => raw.listen(0, '127.0.0.1', r)); const RP = raw.address().port;

// ── THE BROWSER: its answer as it came, and how it ended: «whole» (its own end read) or «broken»
const DOC = 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8';
const ask = (h, u, { headers = {}, method = 'GET', onAnswer = null } = {}) => within(new Promise((resolve) => {
  const q = http.request({ host: '127.0.0.1', port: h.port, path: u, method, headers: { accept: DOC, ...headers }, agent: false }, (r) => {
    const parts = []; let how = null;
    const over = (w) => { if (how) return; how = w; const b = Buffer.concat(parts); let text = ''; try { text = r.headers['content-encoding'] === 'gzip' ? zlib.gunzipSync(b, { finishFlush: zlib.constants.Z_SYNC_FLUSH }).toString() : b.toString(); } catch (e) { text = 'UNREADABLE ' + e.code; } resolve({ status: r.statusCode, headers: r.headers, bytes: b, text, how: w }); };
    r.on('data', (d) => parts.push(d)); r.on('end', () => over(r.complete ? 'whole' : 'broken')); r.on('error', () => over('broken')); r.on('close', () => over('broken'));
    if (onAnswer) onAnswer(r, q);
  });
  q.on('error', (e) => resolve({ status: 0, headers: {}, bytes: Buffer.alloc(0), text: '', how: String(e.code) })); q.end();
}), `an answer to ${u.split('/').pop()}`);
/** a browser on a bare connection: `text` as it came, `how` it ended (null = not yet) */
const wire = (h, words) => { const w = { text: '', how: null }, c = net.connect(h.port, '127.0.0.1', () => c.write(words)); c.setEncoding('latin1'); w.sock = c; c.on('data', (d) => { w.text += d; }); c.on('error', (e) => { w.how = w.how || String(e.code); }); c.on('end', () => { w.how = w.how || 'ended'; }); c.on('close', () => { w.how = w.how || 'closed'; }); return w; };
const upload = (u, length, body) => `POST ${u} HTTP/1.1\r\nHost: 127.0.0.1\r\nContent-Type: text/plain\r\nContent-Length: ${length}\r\n\r\n${body}`;
const GZ = { 'accept-encoding': 'gzip' }, brief = (a) => ({ status: a.status, how: a.how, length: a.text.length, text: a.text.slice(0, 90), seal: String(a.headers['content-security-policy'] || '').slice(0, 7) });
const PLAIN = PPM.FAILURE_KINDS.broken.words.en;
const isPlain = (a, words = PLAIN) => a.status === 502 && a.how === 'whole' && a.text.startsWith(words) && /^text\/plain/.test(a.headers['content-type']) && a.headers['cache-control'] === 'no-store';
const isSealed = (a) => a.headers['content-security-policy'] === PPM.SEAL;

const REAL = path.join(REPO, 'src/server/proxy-pass.js'), SRC = fs.readFileSync(REAL, 'utf8'), MUT = mutantCopies('proxy-site-faults', REPO);
const copy = (from, to, name, tag) => MUT.write('src/server/proxy-pass.js', anchored(SRC, from, to, name), tag);
const BARE = copy('  const own = { ...config }, asks = new WeakMap();', '  return new Unblocker(config);\n  const own = { ...config }, asks = new WeakMap();', 'the bare package', 'release');   // the release's: the package as it is, in all four places
// four of the cures taken out of one copy, each read by a leg of its own: the compressor emptied, the reset, the upload read on, the port's warning
const BLUNT = MUT.write('src/server/proxy-pass.js', [
  ['  if (!press || press === res || typeof press.flush !== \'function\') return close();\n', '  return close();\n', 'the compressor emptied'],
  ['    if (res.req.httpVersionMinor === 0) return s.write(\'\', () => reset(s));   // after the last piece is out\n', '', 'the reset'],
  [' req.unpipe(asked); req.resume(); if (!ask.answer)', ' if (!ask.answer)', 'the upload read on'],
  ['try { URLL.parse(\'http://a:b/\'); } catch { /* none */ } finally', 'try { /* not said */ } finally', 'the port\'s warning'],
].reduce((t, [from, to, name]) => anchored(t, from, to, name), SRC), 'blunt');
const [H, OLD, DULL] = await Promise.all([REAL, BARE, BLUNT].map(hub));

// ① ONE HUB UNDER EVERY FAULT
await section('①', async () => {
  const PLAINLY = { notgzip: 'says gzip and is not', rawdeflate: 'deflate with no zlib head (the package\'s unzip step reads the headed form alone)', location: 'a Location Node cannot read', link: 'a link of the page Node cannot read', coding: 'a coding named «constructor», in the header', metacoding: 'the same in a meta tag', abortedearly: 'ended after its head' };
  const got = {}; for (const k of Object.keys(PLAINLY)) got[k] = [await ask(H, H.sealed('/' + k)), await ask(H, H.sealed('/' + k), { headers: GZ })];
  got.status042 = [await ask(H, H.sealed('/status042', RP)), await ask(H, H.sealed('/status042', RP), { headers: GZ })];
  const wrong = Object.entries(got).filter(([, l]) => !l.every((a) => isPlain(a) && isSealed(a)));
  ok(wrong.length === 0, `① the sealed road: where nothing of the page had gone out, the browser gets the hub's own plain reply (502, its words, under the seal), with the compressor asked for and not — ${[...Object.values(PLAINLY), 'a status of 042'].join(' · ')}`, wrong.map(([k, l]) => [k, l.map(brief)]));
  const cut = [await ask(H, H.sealed('/cut')), await ask(H, H.sealed('/cut'), { headers: GZ })];
  ok(cut.every((a) => a.status === 200 && a.how === 'broken' && a.text.startsWith('<!doctype html>') && a.text.includes('<p>line 300 ') && !a.text.includes('</html>')), '① a gzip page cut twelve bytes early: the browser gets what was read (its first half and more), then an answer that ends as broken — never an end that looks whole', cut.map(brief));
  const ab = await ask(H, H.sealed('/aborted')), page = [await ask(H, H.sealed('/abortedpage')), await ask(H, H.sealed('/abortedpage'), { headers: GZ })], chunk = await ask(H, H.sealed('/badchunk', RP));
  ok(ab.status === 200 && ab.how === 'broken' && ab.text === PART && page.every((a) => a.how === 'broken' && a.text.endsWith('<body>small')) && page[1].headers['content-encoding'] === 'gzip' && chunk.how === 'broken' && chunk.text === 'hello', '① a site that ends inside its answer (by its length; by a chunk that is none): every byte it had sent, then broken; a small page the compressor still held is emptied to the browser first', [brief(ab), ...page.map(brief), brief(chunk)]);
  const silent = await ask(H, H.sealed('/switch', RP));
  ok(isPlain(silent, PPM.FAILURE_KINDS.unanswered.words.en) && isSealed(silent), '① a site that answers 101 to a request that asked for no socket (Node then says nothing): the browser gets «the site did not answer»', brief(silent));
  const next = `GET ${H.sealed('/small')} HTTP/1.1\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`, up = wire(H, upload(H.sealed('/switch', RP), 600000, 'x'.repeat(600000)) + next);
  await until(() => up.text.endsWith('\r\n0\r\n\r\n') || up.how, 'the ask after the upload'); up.sock.destroy();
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
  const own = { notgzip: await ask(H, H.own('/notgzip')), location: await ask(H, H.own('/location')), status042: await ask(H, H.own('/status042', RP)), cut: await ask(H, H.own('/cut')) };
  ok(isPlain(own.notgzip) && isPlain(own.location) && isPlain(own.status042) && own.cut.how === 'broken' && own.cut.text.includes('<p>line 300 '), '① the own road (the hub\'s own instance, server.js\'s form): the same plain reply, the same broken end', Object.entries(own).map(([k, a]) => [k, brief(a)]));
  const after = await ask(H, H.sealed('/whole'));
  ok(H.code === null && after.status === 200 && after.how === 'whole' && after.text.includes('<p>line 599 '), '① after all of it the hub is up, the same process: a whole page reads whole', [H.code, brief(after)]);
});

// ② THE RED: the release's copy, a child a fault
await section('②', async () => {
  const DIES = { notgzip: 'Z_DATA_ERROR', cut: 'Z_BUF_ERROR', rawdeflate: 'Z_DATA_ERROR', cookie: 'TypeError', location: 'ERR_INVALID_URL', link: 'ERR_INVALID_URL', coding: 'TypeError', metacoding: 'TypeError' };   // each fault, and the name of the error that ends the hub
  const ends = await Promise.all([...Object.entries(DIES).map(([k, name]) => [k, name, (h) => h.sealed('/' + k)]), ['status042', 'ERR_HTTP_INVALID_STATUS_CODE', (h) => h.sealed('/status042', RP)], ['trailer, on the own road', 'ERR_HTTP_TRAILER_INVALID', (h) => h.own('/trailer', RP)], ['cookie, on the own road', 'TypeError', (h) => h.own('/cookie')]].map(async ([k, name, at]) => { const h = await hub(BARE); await ask(h, at(h)); return { k, code: await h.over(), named: h.out.includes(name) }; }));
  ok(ends.every((e) => typeof e.code === 'number' && e.code !== 0 && e.named), `② RED (the release's copy: the bare package, each fault its own child): ${ends.length} hubs of ${ends.length} END, each by its fault's own error, which nobody heard`, ends);
  rawOver.length = 0; let state = 'waiting'; ask(OLD, OLD.sealed('/switch', RP)).then(() => { state = 'answered'; }, () => { state = 'never'; });
  await until(() => rawOver.includes('/switch'), 'the site\'s 101 connection over'); await ask(OLD, OLD.sealed('/small'));   // the site's connection is over, and a later ask has gone round
  ok(state === 'waiting', '② RED (the release\'s copy): the site that answered 101 is gone, a later page has come and gone, and the browser still waits', state);
});

// ③ WHAT IS NO FAULT IS AS IT WAS
await section('③', async () => {
  const other = [], faces = (a, h) => { const flat = (s) => String(s).split(h.pass).join('PASS').split(`:${h.port}`).join(':HUB'), x = { ...a.headers }, t = flat(a.text); delete x.date; return [a.status, a.how, flat(JSON.stringify(x)), t.length, crypto.createHash('sha256').update(t).digest('hex')].join(' | '); };   // the pass and the hub's port are each child's own
  const ASKS = [['/whole'], ['/whole', { headers: GZ }], ['/plain'], ['/plain', { headers: GZ }], ['/css'], ['/big'], ['/empty'], ['/same'], ['/range', { headers: { range: 'bytes=0-3' } }], ['/go'], ['/zlibdeflate'], ['/onecookie'], ['/whole', { method: 'HEAD' }], ['/big', { method: 'HEAD' }], ['/nowhere']];
  let deflated = ''; for (const [u, o] of ASKS) for (const road of ['sealed', 'own']) { const a = await ask(H, H[road](u), o), b = await ask(OLD, OLD[road](u), o); if (u === '/zlibdeflate') deflated = a.text; if (faces(a, H) !== faces(b, OLD)) other.push([road, u, faces(a, H), faces(b, OLD)]); }
  ok(other.length === 0 && deflated.includes('<p>line 599 '), `③ ${ASKS.length} answers with no fault on both roads (a gzip page, a style sheet, 5 MB, a 204, a 304, a range, a redirect, a deflate page, two good cookies, HEADs, a 404; with the compressor and without): status, headers and text are the release copy's own`, other);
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
  await leave(H, '/hold', false); await until(() => seen.closed.includes('/hold'), 'the site\'s held request ended');
  await leave(H, '/endless', true); await until(() => seen.closed.includes('/endless'), 'the site\'s endless answer ended');
  const still = await ask(H, H.sealed('/small'));
  ok(H.code === null && still.how === 'whole', '④ a browser that leaves: the site\'s request ends with it, before the site\'s answer and in the middle of it; the hub is up', [H.code, brief(still)]);
  await leave(OLD, '/hold', false); for (let i = 0; i < 3; i++) await ask(OLD, OLD.sealed('/small'));
  ok(!seen.closed.includes('/hold'), '④ RED (the release\'s copy): the browser is gone, three later pages have come and gone, and the site\'s request still stands', seen.closed);
  // it leaves inside its own upload, the site's answer already whole: Node says nothing more to that ask
  const leaveUpload = async (h) => { rawOver.length = 0; const w = wire(h, upload(h.sealed('/early', RP), 1000000, 'part')); await until(() => w.text.includes('came early') || w.how, 'the early answer'); const came = w.text.includes('came early'); w.sock.destroy(); await until(() => w.how, 'the browser gone'); return came; };
  const upOld = await leaveUpload(OLD); for (let i = 0; i < 3; i++) await ask(OLD, OLD.sealed('/small')); const stands = !rawOver.includes('/early');
  const upNow = await leaveUpload(H); await until(() => rawOver.includes('/early'), 'the site\'s connection ended');
  ok(upNow && upOld && stands, '④ a browser that leaves inside its upload, after the site\'s whole answer: the site\'s connection ends with it (RED, the release\'s copy: three later pages have come and gone, and it still stands)', [upNow, upOld, stands]);
  // a browser of HTTP/1.0: its answer ends where the connection does, so a broken one must not end as a whole one does
  const old10 = (h) => { const w = wire(h, `GET ${h.sealed('/abortedpage')} HTTP/1.0\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`); return until(() => w.how, 'its end').then(() => [w.how, w.text.slice(0, 13), /\r\n(?:content-length|transfer-encoding):/i.test(w.text)]); };
  const [ten, tenRed] = [await old10(H), await old10(DULL)];
  ok(JSON.stringify(ten) === JSON.stringify(['ECONNRESET', 'HTTP/1.1 200 ', false]) && JSON.stringify(tenRed) === JSON.stringify(['ended', 'HTTP/1.1 200 ', false]), '④ a browser of HTTP/1.0, whose answer has neither a length nor chunks: a broken one is RESET (RED, the reset out of a copy: it ends as a whole one does)', [ten, tenRed]);
  // the rest of an upload that nobody reads
  const stuck = wire(DULL, upload(DULL.sealed('/switch', RP), 600000, 'x'.repeat(600000)) + `GET ${DULL.sealed('/small')} HTTP/1.1\r\nHost: 127.0.0.1\r\nAccept: ${DOC}\r\n\r\n`);
  await until(() => stuck.text.includes('HTTP/1.1 502 ') || stuck.how, 'the plain reply'); for (let i = 0; i < 3; i++) await ask(DULL, DULL.sealed('/small')); const second = stuck.text.includes('HTTP/1.1 200 '); stuck.sock.destroy();
  ok(stuck.text.startsWith('HTTP/1.1 502 ') && !second, '④ RED (the upload not read on, in a copy): the browser\'s next ask on that connection is never heard, three later pages on others have come and gone', [stuck.how, stuck.text.slice(0, 60)]);
  // the bound, on a stand-in of the browser's connection (Node's own answer object on it) and of the package: `takes` = whether the browser reads
  const B = 40, turn = (ms) => new Promise((r) => setTimeout(r, ms));
  const bounded = async (M, takes) => {
    const x = { said: [], got: '', site: Object.assign(new Readable({ read() { } }), { statusCode: 200, complete: false }) };
    x.sock = Object.assign(new Duplex({ read() { }, write(c, enc, cb) { if (takes) { x.got += c; cb(); } } }), { destroySoon: net.Socket.prototype.destroySoon }); x.sock.on('error', () => { });
    const res = new http.ServerResponse({ method: 'GET', httpVersionMajor: 1, httpVersionMinor: 1 }); res.assignSocket(x.sock);
    const Pack = Object.assign(function Pack(config) { return (req, r) => { const data = { url: 'http://site.example.com/', clientRequest: req, clientResponse: r }; for (const f of config.requestMiddleware) f(data); Object.assign(data, { remoteResponse: x.site, stream: x.site, headers: { 'content-type': 'text/plain' } }); for (const f of config.responseMiddleware) f(data); }; }, { cookies: () => ({ handleResponse() { } }) });
    M.answered(Pack, { prefix: '/x/' }, { boundMs: B, say: (w) => x.said.push(w) })({ headers: {} }, res, () => x.said.push('to the door'));
    x.site.push('one'); await turn(3 * B); return x;
  };
  const open = await bounded(PPM, true), before = open.got; open.site.push('two'); await turn(1); const after = open.got; open.site.complete = true; open.site.push(null); await until(() => open.got.endsWith('\r\n0\r\n\r\n'), 'its own end');
  ok(before.includes('one') && !before.includes('two') && after.includes('two') && open.said.length === 0 && !open.sock.destroyed, '④ an answer that goes well has no bound: silent for three bounds, its next piece goes through at once, its end is its own', [before, after, open.said]);
  const brk = async (M) => { const x = await bounded(M, false); const early = [...x.said]; x.site.destroy(new Error('gone')); await turn(3 * B); return [early.length, ...x.said, x.sock.destroyed]; };
  const late = await brk(PPM), lateRed = await brk(require(copy('    timer = setTimeout(() => { say(\'late\'); res.destroy(); }, boundMs); if (timer.unref) timer.unref();\n', '', 'the bound', 'no-bound')));
  ok(JSON.stringify(late) === JSON.stringify([0, 'aborted', 'late', true]), '④ a broken answer whose browser takes nothing: its connection ends at the bound, said as late', late);
  ok(JSON.stringify(lateRed) === JSON.stringify([0, 'aborted', false]), '④ RED (no bound, in a copy): the connection still stands after three bounds', lateRed);
  // the compressor emptied before the end: without it the browser holds none of the page the hub had read
  const full = await ask(DULL, DULL.sealed('/small'), { headers: GZ }), lost = await ask(DULL, DULL.sealed('/abortedpage'), { headers: GZ });
  ok(full.how === 'whole' && full.text.includes('small') && lost.how !== 'whole' && !lost.text.includes('small'), '④ RED (the compressor not emptied, in a copy that serves the whole page right): the small page that had been read never reaches the browser', [brief(full), brief(lost)]);
});

// ⑤ THE JOURNAL
await section('⑤', async () => {
  const lines = H.said(), words = lines.map((l) => (/^\[proxy\] a fault in a site's answer: ([a-z]+)$/.exec(l) || [])[1]);
  ok(words.sort().join() === ['unzip', 'short', 'aborted', 'step', 'head', /* the hub's own instance: */ 'unzip', 'short', 'step', 'head'].sort().join(), '⑤ the journal of the hub that met every fault: each closed word once a road (the sealed one: unzip, short, aborted, step, head; the own one: unzip, short, step, head), however often it came (server.js\'s instance and this file\'s three have a sayer each)', lines);
  const rest = H.out.split('\n').filter((l) => !l.startsWith('READY ')).join('\n');
  ok(!/example\.com|127\.0\.0\.1|http:|nameless|Sometimes|\b(?:good|prio|date)=|incorrect header|Invalid URL/.test(rest), '⑤ and nothing else of a site: no address, no name of a cookie, no message of an error', rest);
  const said = []; let t = 1000; const say = PPM.faultSayer({ log: { warn: (l) => said.push(l) }, now: () => t });
  say('unzip'); say('unzip'); say('unzip'); say('words of a site'); t += PPM.FAILURE_SAY_WINDOW_MS; say('unzip');
  ok(JSON.stringify(said) === JSON.stringify(['[proxy] a fault in a site\'s answer: unzip', '[proxy] a fault in a site\'s answer: step', '[proxy] a fault in a site\'s answer: unzip (2 more since the last such line)']), '⑤ a word is said once a window with the count since; a word outside the closed list is never written', said);
  const sv = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  ok(!/new Unblocker\(/.test(sv) && /const unblocker = require\('\.\/src\/server\/proxy-pass\.js'\)\.answered\(Unblocker, \{/.test(sv) && SRC.split('new Unblocker(').length === 2 && SRC.split('= made({ prefix: ').length === 4, '⑤ wiring: no instance of the package is made bare — server.js\'s own and the three of proxy-pass.js go through `answered`, the one place that calls the constructor');
});

await Promise.all([H.end(), OLD.end(), DULL.end()]);
for (const s of [site, raw]) { try { s.closeAllConnections?.(); } catch { /* none */ } s.close(); }
report();
