#!/usr/bin/env node
// B-9d93 half one, P1's FOLLOW and SECOND FOLLOW (主开发 r12270 / r12272 / r12285 / r12346): their legs, moved WORD FOR WORD out of
// test-proxy-post 4c (13) and (14) by 主开发 r12368 (test-proxy-post read 14.4 s quiet alone at ba4871197, past FAST_MAX_MS). The
// shared stand-ins of 4c (a loopback site posing as a PUBLIC one: the lookup answers a public-looking address for its names and
// `dial` maps it to the stand-in; no real site is ever asked) are set up again here word for word; its own mutant copies.
// (13) the pass bound to its mint's address; the true words and the second instance on the cookie road; the package's cookie-copy
// word; both socket doors' guard; the bounds; the agent's options; the round's legs; the slow-request record. (14) one pass per view
// and address; the mint's reason codes; the environment proxy's clause; the bytes on the wire; the journal seam; the plain-answered socket.
import { anchored, deadPort } from './scratch.mjs';
import http from 'http';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import { mutantCopies } from './mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const express = require(path.join(REPO, 'node_modules/express'));
const Unblocker = require(path.join(REPO, 'node_modules/unblocker'));
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (typeof cond !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra ? ' — ' + extra : ''}`); } };
const timed = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT ' + ms + 'ms')), ms))]);
const closedIn = (s, ms = 3000) => { try { s.closeAllConnections?.(); } catch { } let won = false; return Promise.race([new Promise((r) => s.close(r)), new Promise((r) => setTimeout(() => { won = true; r(); }, ms).unref())]).then(() => { if (won) console.log(`  · a server's close waited out its ${ms} ms bound (something it held never closed: r12535 A6 says it, never hides it)`); }); };   // a server's close under a bound: a leftover socket never holds the suite

{
  const PPM = require(path.join(REPO, 'src/server/proxy-pass.js'));
  const PUB = '93.184.215.14', PRIV = '192.168.7.7';
  const got = [];
  const site = http.createServer((req, res) => {
    got.push({ url: req.url, method: req.method, cookie: req.headers.cookie || null, referer: req.headers.referer || null, origin: req.headers.origin || null, headers: { ...req.headers } });
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'x-page-own, x-made-in-front', 'access-control-allow-methods': 'GET, PUT', 'access-control-max-age': '600' }); return res.end(); }   // r12263: the site's preflight answer
    if (req.url === '/go') { res.writeHead(302, { location: `http://site.test:${site.address().port}/landed` }); return res.end(); }
    if (req.url === '/nm-media' && req.headers.range) { res.writeHead(206, { 'content-type': 'audio/wav', 'accept-ranges': 'bytes', 'content-range': 'bytes 0-3/8', 'content-length': 4, 'set-cookie': 'sid=1; Path=/', 'content-security-policy': "frame-ancestors 'none'" }); return res.end('RIFF'); }   // r13593 (4): the media ask's range answered as a site does
    res.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'sid=1; Path=/', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" });
    res.end(`<html><body><a href="http://other.test:${site.address().port}/x">other</a></body></html>`);
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const SP = site.address().port;
  const lookup = (h, o, cb) => { const ip = h === 'site.test' || h === 'other.test' ? PUB : h === 'evil.test' ? PRIV : h === 'both.test' ? [PUB, PRIV] : null; if (!ip) return cb(Object.assign(new Error('ENOTFOUND ' + h), { code: 'ENOTFOUND' })); const list = (Array.isArray(ip) ? ip : [ip]).map((a) => ({ address: a, family: 4 })); return o && o.all ? cb(null, list) : cb(null, list[0].address, 4); };
  const dial = (ip) => (ip === PUB || ip === PRIV ? '127.0.0.1' : ip);
  let clock = 1000000;
  const P = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const TDJ = require(path.join(REPO, 'src/server/tailnet-door.js')).create({ log: { log() {}, info() {}, warn() {}, error() {} }, lookup, dial });
  const listen = async (a) => { const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const sockAsk = (port, u) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d.split('\r\n')[0]); }, 3000); c.on('close', () => { clearTimeout(t); resolve(d.split('\r\n')[0]); }); c.on('error', () => {}); });
  const SVP = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
  const DEAD = await deadPort();
  const MUP = mutantCopies('proxy-follows', REPO);
  // (13) P1's FOLLOW (主开发 r12270 / r12272). M1: THE PAGE HOLDS ITS PASS (its own address), so a pass is BOUND at its mint to the
  //      address the mint came from — the socket's: the sign-in layer knows a client by nothing else — and the door and the socket answer
  //      any other address as a pass that is gone; the same address keeps working across the view's keep. RED: P1's tip, in a copy.
  const rawAsk = (port, u, headers = {}, method = 'GET') => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port, path: u, headers, method, agent: false }, (r) => { let b = ''; r.setEncoding('utf8'); r.on('data', (c) => { b += c; }); r.on('end', () => resolve({ status: r.statusCode, headers: r.headers, text: b })); }); q.on('error', (e) => resolve({ status: 0, headers: {}, text: String(e.code || e.message) })); q.setTimeout(6000, () => q.destroy(new Error('TIMEOUT'))); q.end(); });
  const bindRoad = async (Pm) => { const ap = express(); ap.use('/sealed/', Pm.door); const s = http.createServer(ap); s.on('upgrade', (q, so, h) => Pm.upgrade(q, so, h)); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const bound = async (Pm, { sock = true } = {}) => {   // `sock`: the red asks no socket (an opened one would wait out sockAsk's bound)
    const s = await bindRoad(Pm), port = s.address().port;
    const far = Pm.mint('view-far', '10.9.8.7'), near = Pm.mint('view-near', '127.0.0.1');
    got.length = 0;
    const farAsk = await rawAsk(port, `/sealed/${far}/http://site.test:${SP}/bind-far`), farSock = sock ? await sockAsk(port, `/sealed/${far}/http://site.test:${SP}/bind-far-ws`) : 'not asked';
    clock += PPM.DIES_AFTER_MS - 1000; const kept = Pm.keep([far, near], '127.0.0.1'); clock += 2000;
    const nearAsk = await rawAsk(port, `/sealed/${near}/http://site.test:${SP}/bind-near`);
    await closedIn(s);
    return { far: farAsk.status, farSock, farAsked: got.filter((x) => x.url.startsWith('/bind-far')).map((x) => x.url), kept: kept.map((p) => (p === near ? 'near' : p === far ? 'far' : p)), near: nearAsk.status, nearSealed: nearAsk.headers['content-security-policy'] === PPM.SEAL, farLive: !!Pm.live(far), nearLive: !!Pm.live(near) };
  };
  const PB = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const b1 = await bound(PB);
  const appB = express(); appB.use(express.json()); PB.registerRoutes(appB); const SB = await listen(appB);
  const mB = await fetch(`http://127.0.0.1:${SB.address().port}/api/proxy/pass`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: `http://site.test:${SP}/m`, view: 'view-bound' }) }).then((r) => r.json()).catch(() => null);
  await closedIn(SB);
  const mBe = mB && mB.pass ? PB.live(mB.pass) : null;
  ok('P1 follow M1 (r12270): a live pass used from ANOTHER address is answered as a pass that is gone — the door 410, the socket 410, the site never asked; the keep from another address keeps nothing (that pass ends); its own address works across the keep, sealed; the mint binds the pass to the address the mint came from', b1.far === 410 && /^HTTP\/1\.1 410/.test(b1.farSock) && b1.farAsked.length === 0 && JSON.stringify(b1.kept) === '["near"]' && !b1.farLive && b1.nearLive && b1.near === 200 && b1.nearSealed && !!mBe && mBe.addr === '127.0.0.1', JSON.stringify({ b1, minted: mBe && mBe.addr }));
  const SRCF1 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const atP1 = MUP.load('src/server/proxy-pass.js', anchored(anchored(anchored(SRCF1, "    const e = found && found.addr === clientAddr(req) ? found : null;   // r12270 M1: another address is answered as a pass that is gone\n", '    const e = found;\n', 'the door\'s binding'), "    const e = found && found.addr === clientAddr(req) ? found : null;   // r12270 M1, the socket too\n", '    const e = found;\n', 'the socket\'s binding'), 'if (e && e.addr === a) { e.keptAt = now(); alive.push(String(p)); }', 'if (e) { e.keptAt = now(); alive.push(String(p)); }', 'the keep\'s binding'), 'p1f-nobind');
  const b1Red = await bound(atP1.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }), { sock: false });
  ok('RED CONTROL (P1\'s tip, its pass bound to nothing, in a copy): a pass used from another address fetches the site through the hub; a keep from anywhere keeps it', b1Red.far === 200 && b1Red.farAsked.includes('/bind-far') && b1Red.kept.includes('far') && b1Red.farLive, JSON.stringify(b1Red));
  // M2 (1): A PUBLIC DOCUMENT ON THE SIGN-IN ROAD gets words TRUE of how it came, in three languages: from a page of an own machine
  // (its Referer under /proxy/) — another site's; it does not open here; how to open it sealed; a press opening it in a tab of its own;
  // with no Referer the same truth plainly; the «older page» words only where the hub's own page framed it (r12285: the browser's
  // same-origin mark AND the Referer: a link on ANOTHER site, its Referer that site's, gets the plain words). REDs: P1's tip's words;
  // the follow's first choice (the Referer alone) in a copy.
  const langOfH = (al) => (/^zh/.test(String(al || '')) ? 'zh' : /^ja/.test(String(al || '')) ? 'ja' : 'en');
  const roadAsk = async (Pm, u, headers = {}, method = 'GET') => { const ap = express(); ap.use('/proxy/', Pm.ownRoad(langOfH)); ap.use((req, res) => res.end('own road')); const s = await listen(ap); const r = await rawAsk(s.address().port, u, headers, method); await closedIn(s); return r; };
  const OWN_REF = 'http://hub.test/proxy/http://box.lan/app', HUB_REF = 'http://hub.test/?desktop=1';
  const NAV_ACCEPT = 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7';   // Chrome's Accept on a navigation (a frame's and a form's the same)
  // «plain» is a navigation with no Referer and no mark (r13088): a bare ask with neither a mark nor a navigation's words is a sub-resource by THE NO-MARK RULE, (15)
  const wordsOf = async (Pm) => {
    got.length = 0;
    const out = {};
    const SO1 = { 'sec-fetch-site': 'same-origin' };
    for (const [k, h] of Object.entries({ own: { ...SO1, referer: OWN_REF }, ownZh: { ...SO1, referer: OWN_REF, 'accept-language': 'zh-CN' }, ownJa: { ...SO1, referer: OWN_REF, 'accept-language': 'ja' }, plain: { accept: NAV_ACCEPT, 'upgrade-insecure-requests': '1' }, older: { ...SO1, referer: HUB_REF }, elsewhere: { 'sec-fetch-site': 'cross-site', referer: 'http://other.example/page' }, elsewhereProxy: { 'sec-fetch-site': 'cross-site', referer: 'http://other.example/proxy/x' } })) out[k] = await roadAsk(Pm, `/proxy/http://site.test:${SP}/doc-${k}`, h);
    return { out, asked: got.map((x) => x.url) };
  };
  const esc1 = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const RW = PPM.ROAD_WORDS;
  const wd = await wordsOf(PB);
  const plainOf = (r) => r.status === 403 && r.text.includes('data-road="plain"') && !/sealed now/.test(r.text);
  ok('P1 follow M2 (1) (r12285): a link on ANOTHER site that points at the hub\'s /proxy/ road (its Referer that site\'s, the browser\'s mark cross-site) gets the PLAIN words — never «this page of VibeSpace is older than the update», nor the own-page words when that site\'s own path begins /proxy/', plainOf(wd.out.elsewhere) && plainOf(wd.out.elsewhereProxy), JSON.stringify({ elsewhere: wd.out.elsewhere.text.slice(0, 160), elsewhereProxy: wd.out.elsewhereProxy.text.slice(0, 160) }));
  const SRCWR = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const byRefOnly = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCWR, "      if (hubAsked && ref && !ref.pathname.startsWith('/proxy/')) {", "      if (ref && !ref.pathname.startsWith('/proxy/')) {", 'the mark for the older words'), "      const fromOwnPage = hubAsked && !!ref && ref.pathname.startsWith('/proxy/');\n", "      const fromOwnPage = !!ref && ref.pathname.startsWith('/proxy/');\n", 'the mark for the own-page words'), 'p1f-refonly');
  const wdRef = await wordsOf(byRefOnly.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the follow\'s first choice, the Referer alone, in a copy): another site\'s link is told its VibeSpace page is older than the update; a site whose path begins /proxy/ gets the own-page words', /sealed now/.test(wdRef.out.elsewhere.text) && wdRef.out.elsewhereProxy.text.includes('data-road="own-page"'), JSON.stringify({ elsewhere: wdRef.out.elsewhere.text.slice(0, 160), elsewhereProxy: wdRef.out.elsewhereProxy.text.slice(0, 160) }));
  const newTab = (r, k) => r.text.includes(`href="http://site.test:${SP}/doc-${k}" target="_blank" rel="noopener noreferrer"`);
  ok('P1 follow M2 (1): a public link from a page of an own machine gets words TRUE of it (another site\'s; it does not open here; how to open it sealed) in English, Chinese and Japanese, its press opening the site in a tab of its own; with no Referer the plain truth; the «older page» words only for the hub\'s own page — every one 403, the site never asked', wd.out.own.status === 403 && wd.out.own.text.includes(esc1(RW.ownPage.en.says)) && wd.out.ownZh.text.includes(esc1(RW.ownPage.zh.says)) && wd.out.ownJa.text.includes(esc1(RW.ownPage.ja.says)) && newTab(wd.out.own, 'own') && newTab(wd.out.ownZh, 'ownZh') && wd.out.plain.status === 403 && wd.out.plain.text.includes(esc1(RW.plain.en.says)) && newTab(wd.out.plain, 'plain') && wd.out.older.status === 403 && /sealed now/.test(wd.out.older.text) && /href="\/" target="_top"/.test(wd.out.older.text) && !/sealed now/.test(wd.out.own.text + wd.out.plain.text) && wd.asked.length === 0, JSON.stringify({ st: Object.fromEntries(Object.entries(wd.out).map(([k, v]) => [k, v.status])), own: wd.out.own.text.slice(0, 300), asked: wd.asked }));
  const SRCW = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const oldWords = MUP.load('src/server/proxy-pass.js', anchored(SRCW, "      if (hubAsked && ref && !ref.pathname.startsWith('/proxy/')) {   // the hub's own page framed it: an older page — the words true of it\n", '      if (true) {\n', 'the true words'), 'p1f-oldwords');
  const wdRed = await wordsOf(oldWords.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip\'s words, in a copy): a public link from an own machine\'s page says the page of VibeSpace is older than the update, its press reloading VibeSpace', /sealed now/.test(wdRed.out.own.text) && /href="\/" target="_top"/.test(wdRed.out.own.text), JSON.stringify(wdRed.out.own.text.slice(0, 200)));
  // M2 (2) (r12272): A PUBLIC SUB-RESOURCE OF AN OWN PAGE is served on the sign-in road by a SECOND instance of the package on the public-only
  // agents (a pool of their own): only with the browser's same-origin mark and a sub-resource's kind; it carries no cookie, no sign-in, no
  // Referer; its answer sets nothing under the hub's address, says nosniff and is never stored; the same address asked as a DOCUMENT right
  // after it is refused; a worker, a prefetch, a navigation, a cross-site ask or an unmarked NAVIGATION is a document (an unmarked
  // sub-resource goes by THE NO-MARK RULE, (15) below, r13088). RED: P1's tip refuses it.
  const SUB = { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'script', 'sec-fetch-mode': 'no-cors' };
  const subOf = async (Pm) => {
    got.length = 0;
    const sub = await roadAsk(Pm, `/proxy/http://site.test:${SP}/sub.js`, { ...SUB, cookie: 'vs_token=' + 'c'.repeat(64) + '; site=1', authorization: 'Bearer ' + 'z'.repeat(12), referer: OWN_REF, 'tailscale-user-login': 'user-l@example.invalid', 'x-forwarded-for': '198.51.100.7' });
    const sent = got.find((x) => x.url === '/sub.js');
    const doc = await roadAsk(Pm, `/proxy/http://site.test:${SP}/sub.js`, { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate', referer: OWN_REF });
    const kinds = {};
    for (const [k, h] of Object.entries({ worker: { ...SUB, 'sec-fetch-dest': 'worker' }, sharedworker: { ...SUB, 'sec-fetch-dest': 'sharedworker' }, frame: { ...SUB, 'sec-fetch-dest': 'iframe' }, unmarkedNav: { accept: NAV_ACCEPT, 'upgrade-insecure-requests': '1' }, crossSite: { ...SUB, 'sec-fetch-site': 'cross-site' }, prefetch: { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'no-cors', 'sec-purpose': 'prefetch' }, navigateEmpty: { 'sec-fetch-site': 'same-origin', 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'navigate' } })) kinds[k] = (await roadAsk(Pm, `/proxy/http://site.test:${SP}/k-${k}`, h)).status;
    return { sub: { status: sub.status, setCookie: sub.headers['set-cookie'] || null, nosniff: sub.headers['x-content-type-options'] || null, store: sub.headers['cache-control'] || null }, sent: sent ? { cookie: sent.cookie, referer: sent.referer, auth: sent.headers.authorization || null, id: sent.headers['tailscale-user-login'] || null, fwd: sent.headers['x-forwarded-for'] || null } : null, doc: doc.status, kinds, served: got.filter((x) => x.url === '/sub.js').length, askedKinds: got.filter((x) => x.url.startsWith('/k-')).map((x) => x.url) };
  };
  const s2 = await subOf(PB);
  ok('P1 follow M2 (2): a public SCRIPT of an own page is served on the sign-in road (200) — the site gets no cookie, no authorization, no Referer, nothing of who the person is, no forwarded mark; the answer sets no cookie, says nosniff and «no-store»', s2.sub.status === 200 && s2.sub.setCookie === null && s2.sub.nosniff === 'nosniff' && s2.sub.store === 'no-store' && !!s2.sent && s2.sent.cookie === null && s2.sent.referer === null && s2.sent.auth === null && s2.sent.id === null && s2.sent.fwd === null, JSON.stringify(s2));
  ok('P1 follow M2 (2): the SAME address asked as a DOCUMENT right after it is refused (403, the site asked once); a worker, a shared worker, a frame, an unmarked NAVIGATION (r13088: an unmarked sub-resource goes by THE NO-MARK RULE, (15)), a cross-site one, a prefetch and a navigation\'s mode are documents too — refused, the site never asked', s2.doc === 403 && s2.served === 1 && Object.values(s2.kinds).every((x) => x === 403) && s2.askedKinds.length === 0, JSON.stringify({ doc: s2.doc, served: s2.served, kinds: s2.kinds, asked: s2.askedKinds }));
  const SRCS2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const SUBLINE = SRCS2.split('\n').find((l) => l.startsWith('      if (ownPageSubresource(req)) { req.url = full; handNoCookie(req); return subresourceInst()(')) || '';
  const noSub = MUP.load('src/server/proxy-pass.js', anchored(SRCS2, SUBLINE + '\n', '', 'the second instance'), 'p1f-nosub');
  const s2Red = await subOf(noSub.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip, in a copy): an own page\'s public script is refused on the sign-in road (its words in place of the script)', !!SUBLINE && s2Red.sub.status === 403 && s2Red.served === 0, JSON.stringify(s2Red.sub));
  // (15) THE NO-MARK RULE (B-9d93, 主开发 r13083 / r13088 / r13096): a browser sends NO fetch mark to a hub that is not a secure context
  // (plain http at a non-loopback address). A request with no mark at all is served as a public sub-resource by the same request step
  // (no cookie, no authorization, no Referer onward) only with none of a navigation's words: no document in its Accept, no
  // Upgrade-Insecure-Requests, no Sec-Purpose or Purpose, no Service-Worker; of any method. Its answer says nosniff and a BARE sandbox
  // over the site's own policy. A navigation, a frame's, a form's POST, a prefetch and a service worker's script get the plain words, the
  // site never asked. A request with only SOME marks keeps the marked road's rule. The kinds' Accept words are Chrome's. REDs, in copies:
  // the rule out (P1's tip), each word's check out, the marks' check out, the sandbox out, the answer step out.
  // r13112 (the FULL round): M1, a script's fetch whose own Accept names a document (a library's HTML load) gets the plain words (the
  // price of the first law; a leg, no red: the rule as it stands); S1, each mark alone, each mark's check out alone; S2, the hub's
  // Origin, an identity and a forwarded header never reach the site (RED: the request step out); S3 (i), the hub's allowlist names no
  // policy header (a pin, its control the names it must hold); S5, a redirect answer (its Location under the prefix, the next ask
  // judged from the start) and a failure (the hub's words, nosniff, none of the site's bytes), each answered by the words with the rule
  // out. NO LEG: a HEAD and an OPTIONS with no mark. r13339: a STREAMED answer's head (the event stream held open) carries both seal words.
  const roadPost = async (Pm, u, headers, body) => { const ap = express(); ap.use('/proxy/', Pm.ownRoad(langOfH)); ap.use((req, res) => res.end('own road')); const s = await listen(ap); const r = await new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port: s.address().port, path: u, method: 'POST', headers: { ...headers, 'content-length': Buffer.byteLength(body) }, agent: false }, (x) => { let b = ''; x.setEncoding('utf8'); x.on('data', (c) => { b += c; }); x.on('end', () => resolve({ status: x.statusCode, headers: x.headers, text: b })); }); q.on('error', (e) => resolve({ status: 0, headers: {}, text: String(e.code || e.message) })); q.setTimeout(6000, () => q.destroy(new Error('TIMEOUT'))); q.end(body); }); await closedIn(s); return r; };
  const NM_SERVED = { script: { accept: '*/*' }, style: { accept: 'text/css,*/*;q=0.1' }, font: { accept: '*/*' }, image: { accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8' }, media: { accept: '*/*', range: 'bytes=0-' }, events: { accept: 'text/event-stream' }, bare: {}, fromPage: { accept: '*/*', origin: 'http://hub.test', 'tailscale-user-login': 'user-l@example.invalid', 'x-forwarded-for': '198.51.100.7' } };
  const NM_REFUSED = { nav: { accept: NAV_ACCEPT, 'upgrade-insecure-requests': '1' }, acceptOnly: { accept: NAV_ACCEPT }, xhtml: { accept: 'application/xhtml+xml' }, uirOnly: { accept: '*/*', 'upgrade-insecure-requests': '1' }, prefetch: { accept: '*/*', 'sec-purpose': 'prefetch' }, purpose: { accept: '*/*', purpose: 'prefetch' }, serviceWorker: { accept: '*/*', 'service-worker': 'script' }, destOnly: { accept: '*/*', 'sec-fetch-dest': 'script' }, siteOnly: { accept: '*/*', 'sec-fetch-site': 'same-origin' }, modeOnly: { accept: '*/*', 'sec-fetch-mode': 'no-cors' }, libHtml: { accept: 'text/html, */*; q=0.01' } };
  const HUBS = { cookie: 'vs_token=' + 'c'.repeat(64) + '; site=1', authorization: 'Bearer ' + 'z'.repeat(12), referer: OWN_REF };
  const ansOf = (r) => ({ status: r.status, nosniff: r.headers['x-content-type-options'] || null, csp: r.headers['content-security-policy'] || null, setCookie: r.headers['set-cookie'] || null, plain: r.text.includes('data-road="plain"'), range: r.headers['content-range'] || null });
  const noMarkOf = async (Pm, only = null) => {   // `only`: the kinds a red asks (each red asks just what it reads)
    got.length = 0;
    const served = {}, refused = {}, want = (k) => !only || only.includes(k);
    for (const [k, h] of Object.entries(NM_SERVED)) if (want(k)) served[k] = ansOf(await roadAsk(Pm, `/proxy/http://site.test:${SP}/nm-${k}`, { ...h, ...HUBS }));
    if (want('head')) { const h0 = Date.now(); served.head = ansOf(await roadAsk(Pm, `/proxy/http://site.test:${SP}/nm-head`, { accept: '*/*', ...HUBS }, 'HEAD')); served.head.ms = Date.now() - h0; }   // r13593 (4): a HEAD with no mark, its own cost read
    if (want('post')) served.post = ansOf(await roadPost(Pm, `/proxy/http://site.test:${SP}/nm-post`, { accept: '*/*', 'content-type': 'text/plain;charset=UTF-8', ...HUBS }, 'from the page'));
    for (const [k, h] of Object.entries(NM_REFUSED)) if (want(k)) refused[k] = ansOf(await roadAsk(Pm, `/proxy/http://site.test:${SP}/nr-${k}`, h));
    if (want('postNav')) refused.postNav = ansOf(await roadPost(Pm, `/proxy/http://site.test:${SP}/nr-postNav`, { accept: NAV_ACCEPT, 'upgrade-insecure-requests': '1', 'content-type': 'application/x-www-form-urlencoded' }, 'q=1'));
    const marked = want('marked') ? ansOf(await roadAsk(Pm, `/proxy/http://site.test:${SP}/nm-marked`, { ...SUB, referer: OWN_REF })) : null;
    const extra = {};   // S5: a redirect answer, the next ask judged from the start; a failure
    if (want('go')) {
      const r = await roadAsk(Pm, `/proxy/http://site.test:${SP}/go`, { accept: '*/*' });
      extra.go = { ...ansOf(r), location: r.headers.location || null };
      const at = String(r.headers.location || '').indexOf('/proxy/'), next = at >= 0 ? String(r.headers.location).slice(at) : null;
      if (next) { extra.goNav = ansOf(await roadAsk(Pm, next, { accept: NAV_ACCEPT, 'upgrade-insecure-requests': '1' })); extra.goOn = ansOf(await roadAsk(Pm, next, { accept: '*/*' })); }
    }
    if (want('fail')) { const r = await roadAsk(Pm, `/proxy/http://site.test:${DEAD}/nm-fail`, { accept: '*/*' }); extra.fail = { ...ansOf(r), type: r.headers['content-type'] || null, siteBytes: /<html|<a href/i.test(r.text) }; }
    const sentS = got.filter((x) => x.url.startsWith('/nm-') && x.url !== '/nm-marked');
    return { served, refused, marked, extra, sent: sentS.map((x) => ({ url: x.url, method: x.method, cookie: x.cookie, referer: x.referer, auth: x.headers.authorization || null, range: x.headers.range || null, origin: x.origin, id: x.headers['tailscale-user-login'] || null, fwd: x.headers['x-forwarded-for'] || null })), askedRefused: got.filter((x) => x.url.startsWith('/nr-')).map((x) => x.url), landed: got.filter((x) => x.url === '/landed').length, wentGo: got.filter((x) => x.url === '/go').length };
  };
  const nm = await noMarkOf(PB);
  const walls = (a) => a.status === 200 && a.nosniff === 'nosniff' && a.csp === PPM.NO_MARK_SEAL && a.setCookie === null;
  ok('B-9d93 no-mark (r13088): with NO fetch mark, a public script, style, font, picture, media file (its range: the site\'s 206 and its content-range, under both walls, r13593), event stream, a bare ask, a HEAD and a script\'s POST of an own page are served — each with nosniff and the BARE sandbox over the site\'s own policy, no cookie set; the site gets no cookie, no authorization, no Referer; the POST arrives as a POST, the range as asked; an ask carrying the hub\'s Origin, an identity and a forwarded header reaches the site with its own Origin and neither header (r13112 S2)', PPM.NO_MARK_SEAL === 'sandbox' && Object.entries(nm.served).every(([k, a]) => (k === 'media' ? a.status === 206 && a.range === 'bytes 0-3/8' && a.nosniff === 'nosniff' && a.csp === PPM.NO_MARK_SEAL && a.setCookie === null : walls(a))) && nm.sent.length === Object.keys(NM_SERVED).length + 2 && (nm.sent.find((x) => x.url === '/nm-head') || {}).method === 'HEAD' && nm.sent.every((x) => x.cookie === null && x.referer === null && x.auth === null) && nm.sent.find((x) => x.url === '/nm-post').method === 'POST' && nm.sent.find((x) => x.url === '/nm-media').range === 'bytes=0-' && nm.sent.find((x) => x.url === '/nm-fromPage').origin === `http://site.test:${SP}` && nm.sent.find((x) => x.url === '/nm-fromPage').id === null && nm.sent.find((x) => x.url === '/nm-fromPage').fwd === null, JSON.stringify({ served: nm.served, sent: nm.sent }));
  ok('B-9d93 no-mark (r13088): with NO fetch mark, a navigation (its Accept, its Upgrade-Insecure-Requests, each alone), an xhtml ask, a form\'s POST navigation, a prefetch (Sec-Purpose, Purpose), a service worker\'s script, an ask with only ONE mark (Sec-Fetch-Site, -Mode or -Dest alone, r13112 S1) and a script\'s fetch whose own Accept names a document (a library\'s HTML load, r13112 M1: the price of the first law) get the plain words (403), the site never asked; a MARKED sub-resource keeps the marked road (served, no sandbox of the no-mark road)', Object.values(nm.refused).every((a) => a.status === 403 && a.plain) && nm.askedRefused.length === 0 && nm.marked.status === 200 && nm.marked.csp === null && nm.marked.nosniff === 'nosniff', JSON.stringify({ refused: Object.fromEntries(Object.entries(nm.refused).map(([k, a]) => [k, a.status])), asked: nm.askedRefused, marked: nm.marked }));
  ok(`B-9d93 no-mark (r13593 (4)): a HEAD with no mark is served with both walls, the site asked by HEAD (the leg\'s own cost: ${nm.served.head && nm.served.head.ms} ms)`, !!nm.served.head && walls(nm.served.head), JSON.stringify(nm.served.head));
  const PASSED = Object.keys(PPM.PASSED_HEADERS || {});
  ok('B-9d93 no-mark (r13112 S3): the hub\'s own allowlist names no policy header — so the site\'s policy never passes the marked road\'s step and the no-mark answer holds the bare sandbox alone (its control: the list holds the type, the length and the redirect\'s address)', PASSED.includes('content-type') && PASSED.includes('content-length') && PASSED.includes('location') && !PASSED.some((n) => /^content-security-policy/i.test(n)), JSON.stringify(PASSED));
  ok('B-9d93 no-mark (r13112 S5): a public answer that REDIRECTS is served with both walls, its Location under the hub\'s prefix; the next ask is judged from the start (with a navigation\'s words: the plain words, the site not asked; as a sub-resource: served); a FAILURE answers the hub\'s own words with nosniff and none of the site\'s bytes', nm.extra.go.status === 302 && nm.extra.go.nosniff === 'nosniff' && nm.extra.go.csp === PPM.NO_MARK_SEAL && /\/proxy\/http:\/\/site\.test:\d+\/landed$/.test(String(nm.extra.go.location)) && nm.extra.goNav.status === 403 && nm.extra.goNav.plain && walls(nm.extra.goOn) && nm.wentGo === 1 && nm.landed === 1 && nm.extra.fail.status >= 500 && nm.extra.fail.nosniff === 'nosniff' && /^text\/plain/.test(String(nm.extra.fail.type)) && !nm.extra.fail.siteBytes, JSON.stringify({ extra: nm.extra, landed: nm.landed, wentGo: nm.wentGo }));
  const SRCNM = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const NMLINE = SRCNM.split('\n').find((l) => l.startsWith('      if (noMarkSubresource(req)) { req.url = full; handNoCookie(req); return noMarkInstance()(')) || '';
  const nmCopy = (to, tag) => MUP.load('src/server/proxy-pass.js', to(SRCNM), tag).create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const nmOff = await noMarkOf(nmCopy((s) => anchored(s, NMLINE + '\n', '', 'the no-mark door'), 'nm-off'), ['script', 'style', 'font', 'image', 'head', 'post', 'go', 'fail']);
  ok('RED CONTROL (P1\'s tip: the rule out, in a copy): an own page\'s unmarked public script, style, font, picture and POST get the words; so do a redirecting answer and a failing one (the site not dialled)', !!NMLINE && ['script', 'style', 'font', 'image', 'head', 'post'].every((k) => nmOff.served[k].status === 403) && nmOff.extra.go.status === 403 && nmOff.extra.fail.status === 403, JSON.stringify(Object.fromEntries(Object.entries(nmOff.served).map(([k, a]) => [k, a.status]))));
  const nmAcc = await noMarkOf(nmCopy((s) => anchored(s, "!DOCUMENT_ACCEPT.test(String(h.accept || '')) && ", '', 'the Accept check'), 'nm-acc'), ['acceptOnly', 'xhtml', 'libHtml']);
  ok('RED CONTROL (the Accept check out, in a copy): an unmarked navigation known by its Accept alone, an xhtml ask and a library\'s HTML load (r13593) are served', nmAcc.refused.acceptOnly.status === 200 && nmAcc.refused.xhtml.status === 200 && nmAcc.refused.libHtml.status === 200, JSON.stringify({ acceptOnly: nmAcc.refused.acceptOnly.status, xhtml: nmAcc.refused.xhtml.status, libHtml: nmAcc.refused.libHtml.status }));
  const nmUir = await noMarkOf(nmCopy((s) => anchored(s, "h['upgrade-insecure-requests'] == null && ", '', 'the UIR check'), 'nm-uir'), ['uirOnly']);
  ok('RED CONTROL (the Upgrade-Insecure-Requests check out, in a copy): an unmarked ask known by that word alone is served', nmUir.refused.uirOnly.status === 200, JSON.stringify(nmUir.refused.uirOnly));
  const nmNav = await noMarkOf(nmCopy((s) => anchored(anchored(s, "!DOCUMENT_ACCEPT.test(String(h.accept || '')) && ", '', 'the Accept check'), "h['upgrade-insecure-requests'] == null && ", '', 'the UIR check'), 'nm-nav'), ['nav', 'postNav']);
  ok('RED CONTROL (both of a navigation\'s words out, in a copy): an unmarked navigation and a form\'s POST navigation reach the site and are served', nmNav.refused.nav.status === 200 && nmNav.refused.postNav.status === 200 && nmNav.askedRefused.includes('/nr-postNav'), JSON.stringify({ nav: nmNav.refused.nav.status, postNav: nmNav.refused.postNav.status }));
  const nmPur = await noMarkOf(nmCopy((s) => anchored(s, "h['sec-purpose'] == null && h.purpose == null && h['service-worker'] == null", "h['service-worker'] == null", 'the purpose check'), 'nm-pur'), ['prefetch', 'purpose']);
  ok('RED CONTROL (the Sec-Purpose / Purpose check out, in a copy): an unmarked prefetch is served', nmPur.refused.prefetch.status === 200 && nmPur.refused.purpose.status === 200, JSON.stringify({ prefetch: nmPur.refused.prefetch.status, purpose: nmPur.refused.purpose.status }));
  const nmSw = await noMarkOf(nmCopy((s) => anchored(s, "h['sec-purpose'] == null && h.purpose == null && h['service-worker'] == null", "h['sec-purpose'] == null && h.purpose == null", 'the Service-Worker check'), 'nm-sw'), ['serviceWorker']);
  ok('RED CONTROL (the Service-Worker check out, in a copy): a service worker\'s unmarked script is served', nmSw.refused.serviceWorker.status === 200, JSON.stringify(nmSw.refused.serviceWorker));
  const nmSite = await noMarkOf(nmCopy((s) => anchored(s, "return h['sec-fetch-site'] == null && h['sec-fetch-mode'] == null", "return h['sec-fetch-mode'] == null", 'the Site mark\'s check'), 'nm-site'), ['siteOnly']);
  ok('RED CONTROL (the Sec-Fetch-Site check out alone, in a copy): an ask with that mark alone is served past the marked road\'s rule', nmSite.refused.siteOnly.status === 200, JSON.stringify(nmSite.refused.siteOnly));
  const nmMode = await noMarkOf(nmCopy((s) => anchored(s, "h['sec-fetch-site'] == null && h['sec-fetch-mode'] == null && h['sec-fetch-dest'] == null", "h['sec-fetch-site'] == null && h['sec-fetch-dest'] == null", 'the Mode mark\'s check'), 'nm-mode'), ['modeOnly']);
  ok('RED CONTROL (the Sec-Fetch-Mode check out alone, in a copy): an ask with that mark alone is served past the marked road\'s rule', nmMode.refused.modeOnly.status === 200, JSON.stringify(nmMode.refused.modeOnly));
  const nmDest = await noMarkOf(nmCopy((s) => anchored(s, "h['sec-fetch-dest'] == null && !DOCUMENT_ACCEPT", '!DOCUMENT_ACCEPT', 'the Dest mark\'s check'), 'nm-dest'), ['destOnly']);
  ok('RED CONTROL (the Sec-Fetch-Dest check out alone, in a copy): an ask with that mark alone is served past the marked road\'s rule', nmDest.refused.destOnly.status === 200, JSON.stringify(nmDest.refused.destOnly));
  const nmSand = await noMarkOf(nmCopy((s) => anchored(s, "  data.headers['content-security-policy'] = NO_MARK_SEAL;\n", '', 'the sandbox'), 'nm-sand'), ['script', 'style', 'post', 'bare']);
  ok('RED CONTROL (the sandbox out, in a copy): the unmarked answers leave with no sandbox (the site\'s own policy dropped by the hub\'s own allowlist, none set)', ['script', 'style', 'post', 'bare'].every((k) => nmSand.served[k].status === 200 && nmSand.served[k].csp === null), JSON.stringify(nmSand.served.script));
  const nmStep = await noMarkOf(nmCopy((s) => anchored(s, 'responseMiddleware: [noMarkResponse]', 'responseMiddleware: []', 'the answer step'), 'nm-step'), ['script']);
  ok('RED CONTROL (the answer step out, in a copy): an unmarked answer says no nosniff, no sandbox, and the site\'s cookie is set under the hub\'s address', nmStep.served.script.status === 200 && nmStep.served.script.nosniff === null && nmStep.served.script.csp === null && nmStep.served.script.setCookie !== null, JSON.stringify(nmStep.served.script));
  const nmReq = await noMarkOf(nmCopy((s) => anchored(s, 'requestMiddleware: [subresourceRequest], responseMiddleware: [noMarkResponse]', 'requestMiddleware: [], responseMiddleware: [noMarkResponse]', 'the request step'), 'nm-req'), ['fromPage']);
  ok('RED CONTROL (the third instance\'s request step out, in a copy): the identity header and the forwarded one reach the site', nmReq.sent.length === 1 && nmReq.sent[0].id !== null && nmReq.sent[0].fwd !== null, JSON.stringify(nmReq.sent));
  // r13339 (the probe's one limit, read with no browser): A STREAMED public answer with no fetch mark — an event stream the site holds
  // OPEN — carries the two seal words at its HEAD's write (nosniff and the bare sandbox reach the page with the head, before any end),
  // and its first event arrives while the site still holds the answer open (passed through, never buffered to its end). RED: the
  // answer step out, in a copy: the head carries neither word, the stream still arrives open (so the leg reads the head, not the end).
  const streamOf = async (Pm) => {
    let held = null;
    const ss = http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'content-security-policy': "frame-ancestors 'none'" }); r.write('data: one\n\n'); held = r; });
    await new Promise((r) => ss.listen(0, '127.0.0.1', r));
    const ap = express(); ap.use('/proxy/', Pm.ownRoad(langOfH)); ap.use((req, res) => res.end('own road')); const s = await listen(ap);
    const out = await new Promise((resolve) => {
      const q = http.request({ host: '127.0.0.1', port: s.address().port, path: `/proxy/http://site.test:${ss.address().port}/nm-stream`, headers: { accept: 'text/event-stream' }, agent: false }, (x) => {
        const head = { status: x.statusCode, type: x.headers['content-type'] || null, nosniff: x.headers['x-content-type-options'] || null, csp: x.headers['content-security-policy'] || null };
        let b = ''; x.setEncoding('utf8');
        x.on('data', (c) => { b += c; if (b.includes('data: one\n\n')) { const open = !!held && !held.writableEnded; resolve({ ...head, first: b, open }); q.destroy(); } });
        x.on('end', () => resolve({ ...head, first: b, open: false, ended: true }));
      });
      q.on('error', () => { });
      q.setTimeout(6000, () => { resolve({ status: 0, timedOut: true }); q.destroy(); });
      q.end();
    });
    try { if (held) held.end(); } catch { }
    await closedIn(s); await closedIn(ss);
    return out;
  };
  const nmStream = await streamOf(PB);
  ok('B-9d93 no-mark (r13339): a STREAMED public answer with no fetch mark (an event stream the site holds open) carries nosniff and the bare sandbox at its HEAD\'s write, read before any end — and its first event arrives while the site still holds it open (passed through, never buffered)', nmStream.status === 200 && /^text\/event-stream/.test(String(nmStream.type)) && nmStream.nosniff === 'nosniff' && nmStream.csp === PPM.NO_MARK_SEAL && nmStream.first === 'data: one\n\n' && nmStream.open === true, JSON.stringify(nmStream));
  const nmStreamR = await streamOf(nmCopy((s) => anchored(s, 'responseMiddleware: [noMarkResponse]', 'responseMiddleware: []', 'the answer step'), 'nm-step-stream'));
  ok('RED CONTROL (the answer step out, in a copy): the streamed answer\'s head carries neither seal word, while the stream still arrives open — the leg reads the head, not the end', nmStreamR.status === 200 && nmStreamR.nosniff === null && nmStreamR.csp === null && nmStreamR.open === true, JSON.stringify(nmStreamR));
  // the package's cookie-copy word (lib/cookies.js: a __proxy_cookies_to query answers a redirect ITSELF, its Set-Cookie made from the
  // request's cookie header, BEFORE the hub's request step) copies none of the hub's cookies — the own road runs BEFORE the sign-in
  // road's wrapper cuts the hub's sign-in, so the second instance is handed no cookie; the sealed door the same. RED: no cut, in a copy.
  const COPY = '?__proxy_cookies_to=http://box.lan/';
  const copyOf = async (Pm) => {
    const r = await roadAsk(Pm, `/proxy/http://site.test:${SP}/copy.js${COPY}`, { ...SUB, cookie: 'vs_token=' + 'c'.repeat(64) });
    const s = await bindRoad(Pm); const r2 = await rawAsk(s.address().port, `/sealed/${Pm.mint('view-copy', '127.0.0.1')}/http://site.test:${SP}/copy${COPY}`, { cookie: 'vs_token=' + 'c'.repeat(64) }); await closedIn(s);
    const sc = (x) => [].concat(x.headers['set-cookie'] || []).join(' | ');
    return { sub: r.status, sealed: r2.status, subCookies: sc(r), sealedCookies: sc(r2) };
  };
  const cp = await copyOf(PB);
  ok('P1 follow: the package\'s cookie-copy word copies none of the hub\'s cookies — on the own page\'s sub-resource road and on the sealed door its redirect carries no Set-Cookie of the hub\'s token', cp.sub === 307 && cp.sealed === 307 && !/vs_token/.test(cp.subCookies) && !/vs_token/.test(cp.sealedCookies), JSON.stringify(cp));
  const noCut = MUP.load('src/server/proxy-pass.js', anchored(SRCS2, 'if (ownPageSubresource(req)) { req.url = full; handNoCookie(req); return', 'if (ownPageSubresource(req)) { req.url = full; return', 'the cut before the second instance'), 'p1f-nocut');
  const cpRed = await copyOf(noCut.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the second instance handed the request\'s cookie, in a copy): the hub\'s token comes back as a cookie the page\'s script can read (no HttpOnly), under the hub\'s own address', /vs_token=c{64}/.test(cpRed.subCookies) && !/HttpOnly/i.test(cpRed.subCookies), JSON.stringify(cpRed.subCookies.slice(0, 160)));
  // a NAME judged public that answers a PRIVATE address at the second instance's connection is refused there (its pool is the public-only
  // agents'); the sealed road's connection judge by a NAME the same. RED: the judge of a name's answers out, in a copy — the stand-in asked.
  let flips = 0;
  const flipLookup = (h, o, cb) => (h === 'flip.test' ? cb(null, [{ address: flips++ === 0 ? PUB : PRIV, family: 4 }]) : lookup(h, o, cb));
  const flipOf = async (Pm) => {
    flips = 0; got.length = 0;
    const r = await roadAsk(Pm, `/proxy/http://flip.test:${SP}/flip.js`, SUB);
    const s = await bindRoad(Pm); const r2 = await rawAsk(s.address().port, `/sealed/${Pm.mint('view-name', '127.0.0.1')}/http://evil.test:${SP}/own-name`); await closedIn(s);
    return { sub: r.status, sealed: r2.status, asked: got.map((x) => x.url), flips };
  };
  const fl = await flipOf(PPM.create({ Unblocker, lookup: flipLookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('P1 follow M2 (2): a name judged public that answers a private address at the second instance\'s connection is refused (403), the stand-in never asked; the sealed door\'s judge by a NAME that answers privately the same', fl.sub === 403 && fl.sealed === 403 && fl.flips === 2 && fl.asked.length === 0, JSON.stringify(fl));
  const noNames = MUP.load('src/server/proxy-pass.js', anchored(SRCS2, '.filter((ip) => !isOwnAddress(ip, own));\n', ';\n', 'the judge of a name\'s answers'), 'p1f-nonames');
  const flRed = await flipOf(noNames.create({ Unblocker, lookup: flipLookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the judge of a name\'s answers out, in a copy): the second instance and the sealed door reach the person\'s OWN address by a name — the stand-in asked', flRed.asked.includes('/flip.js') && flRed.asked.includes('/own-name'), JSON.stringify(flRed));
  // r12270's MUST: A DOOR THAT NEEDS NO SIGN-IN NEVER ENDS THE HUB. The package's socket road runs every request step with no response, so
  // its cookie-copy step throws out of onUpgrade (on null): answered 502 on the socket, one journal line; the cookie road's socket the same.
  // RED: P1's tip's socket door (and the wrapper before this follow), in copies — the throw reaches the caller (the hub's uncaught road).
  const fakeSock = () => ({ ended: null, write() { return true; }, end(c) { this.ended = String(c || ''); }, destroy() { this.ended = this.ended || 'destroyed'; }, on() { return this; }, once() { return this; }, pipe() { return this; } });
  const sockReq = (u) => ({ url: u, method: 'GET', headers: { host: '127.0.0.1', upgrade: 'websocket', connection: 'Upgrade' }, socket: { remoteAddress: '127.0.0.1' }, connection: {} });
  const guardOf = (Pm, TDm) => {
    const fs1 = fakeSock(), fs2 = fakeSock(); let t1 = null, t2 = null;
    try { Pm.upgrade(sockReq(`/sealed/${Pm.mint('view-guard', '127.0.0.1')}/http://site.test:${SP}/ws${COPY}`), fs1, Buffer.alloc(0)); } catch (e) { t1 = e && e.constructor && e.constructor.name; }
    try { TDm.upgrade(PPM.answered(Unblocker, { prefix: '/proxy/', ...TDm.agents() }))(sockReq(`/proxy/http://127.0.0.1:${SP}/ws${COPY}`), fs2, Buffer.alloc(0)); } catch (e) { t2 = e && e.constructor && e.constructor.name; }
    return { sealed: t1 || fs1.ended, cookie: t2 || fs2.ended };
  };
  const gLines = [], quiet = { log() {}, info() {}, warn() {}, error() {} };
  const PG = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: { warn: (l) => gLines.push(String(l)) } });
  const g = guardOf(PG, TDJ);
  const SG = await bindRoad(PG); const gReal = await sockAsk(SG.address().port, `/sealed/${PG.mint('view-guard2', '127.0.0.1')}/http://site.test:${SP}/ws${COPY}`); await closedIn(SG);
  ok('P1 follow (r12270 MUST): a socket ask with the package\'s cookie-copy word ends in a plain reply on the socket (the kind\'s status: a throw with no code, 500) — the sealed door (no sign-in) and the cookie road\'s — never a throw to the hub\'s uncaught road; one journal line by its class; a real socket the same, this process alive', /^HTTP\/1\.1 500 /.test(g.sealed) && /^HTTP\/1\.1 500 /.test(g.cookie) && /^HTTP\/1\.1 500/.test(gReal) && gLines.length === 1 && /answered 500: TypeError at /.test(gLines[0]), JSON.stringify({ g, gReal, gLines }));
  const SRCG = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8'), SRCTG = fs.readFileSync(path.join(REPO, 'src/server/tailnet-door.js'), 'utf8');
  const noGuard = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCG, '{ try { return sealedSocket(req, socket, head); } catch (err) { return endSocketPlainly(socket, err, sayFailure); } }', '{ return sealedSocket(req, socket, head); }', 'the whole door\'s guard'), '    try { instOf(m[1], e).onUpgrade(req, socket, head); } catch (err) { endSocketPlainly(socket, err, sayFailure); } finally { askedOf = null; }\n', '    try { instOf(m[1], e).onUpgrade(req, socket, head); } finally { askedOf = null; }\n', 'the socket door\'s guard'), 'p1f-noguard');
  const MUG = mutantCopies('proxy-follow-guard', REPO);
  const tdNoGuard = MUG.load('src/server/tailnet-door.js', anchored(SRCTG, "try { require('../signin-table.js').dropSignIn(req.headers); handshakeWithoutCookies(socket); return unblocker.onUpgrade(req, socket, head); } catch (err) { const PP = require('./proxy-pass.js'); return PP.endSocketPlainly(socket, err, saySocket || (saySocket = PP.failureSayer({ log }))); }", "require('../signin-table.js').dropSignIn(req.headers); handshakeWithoutCookies(socket); return unblocker.onUpgrade(req, socket, head);", 'the cookie road\'s socket guard'), 'td-noguard');
  const gRed = guardOf(noGuard.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet }), tdNoGuard.create({ log: quiet, lookup, dial }));
  ok('RED CONTROL (P1\'s tip\'s socket door and the release\'s cookie-road wrapper, in copies): the package\'s TypeError reaches the caller on both — in the hub, its uncaught-error road, which exits', gRed.sealed === 'TypeError' && gRed.cookie === 'TypeError', JSON.stringify(gRed));
  // the shoulds (r12270): EVERY NAME LOOKUP BOUNDED — the mint's judge refuses in words, the own road answers its plain reply, the dialling
  // agent's lookup fails plainly; RED: the bound out, in a copy (the judge never answers). The machine's own addresses read once a connection.
  const never = (h, o, cb) => (h === 'slow.test' ? undefined : lookup(h, o, cb));
  const PL = PPM.create({ Unblocker, lookup: never, dial, hubAddrs: () => [], now: () => clock, lookupMs: 150 });
  const appL = express(); appL.use(express.json()); PL.registerRoutes(appL); const SL = await listen(appL);
  const t0 = Date.now();
  const mL = await fetch(`http://127.0.0.1:${SL.address().port}/api/proxy/pass`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url: 'http://slow.test/', view: 'view-slow' }) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) })).catch((e) => ({ status: 0, json: String(e) }));
  await closedIn(SL);
  const oL = await roadAsk(PL, '/proxy/http://slow.test/x');
  const SLs = await bindRoad(PL); const dL = await rawAsk(SLs.address().port, `/sealed/${PL.mint('view-slow2', '127.0.0.1')}/http://slow.test:${SP}/x`); await closedIn(SLs);
  const tL = Date.now() - t0;
  ok('P1 follow (r12270 should): a name that never answers is bounded on every road — the mint refuses in words (400, «did not answer within 150 ms»), the own road answers «does not resolve» (502), the sealed road\'s connection the same (unbounded, each would wait for ever: the red below)', mL.status === 400 && /did not answer within 150 ms/.test(String(mL.json && mL.json.error)) && oL.status === 502 && /does not resolve/.test(oL.text) && dL.status === 502 && /does not resolve/.test(dL.text), JSON.stringify({ mint: mL, own: [oL.status, oL.text], dial: [dL.status, dL.text], ms: tL }));
  const unbounded = MUP.load('src/server/proxy-pass.js', anchored(SRCG, 'function boundedLookup(lookup, ms = LOOKUP_MS) {\n', 'function boundedLookup(lookup, ms = LOOKUP_MS) {\n  if (ms > 0) return lookup;\n', 'the bound'), 'p1f-nobound');
  const jRed = await Promise.race([unbounded.judgeTarget('http://slow.test/', { lookup: never, hubAddrs: [], lookupMs: 150 }).then(() => 'answered'), new Promise((r) => setTimeout(() => r('still waiting after 1 s'), 1000))]);
  ok('RED CONTROL (P1\'s tip\'s lookups, unbounded, in a copy): the mint\'s judge of a name that never answers never answers', jRed === 'still waiting after 1 s', jRed);
  let hubCalls = 0;
  const multi = (h, o, cb) => (h === 'multi.test' ? cb(null, [{ address: PRIV, family: 4 }, { address: '10.0.0.8', family: 4 }, { address: PUB, family: 4 }]) : lookup(h, o, cb));
  const PO = PPM.create({ Unblocker, lookup: multi, dial, hubAddrs: () => { hubCalls++; return []; }, now: () => clock });
  const viaO = await new Promise((resolve) => { const q = http.get({ host: 'multi.test', port: SP, path: '/multi', agent: PO.agents.httpAgent }, (r) => { r.resume(); resolve(r.statusCode); }); q.on('error', (e) => resolve(e.code || e.message)); });
  ok('P1 follow (r12270 should): the dialling agent reads the machine\'s own addresses ONCE a connection (a name answering three addresses: one read), and reaches the public one', viaO === 200 && hubCalls === 1, JSON.stringify({ viaO, hubCalls }));
  // the dialling agent takes the options the sign-in road's agent takes (its idle sockets end), minus proxyEnv (an environment's proxy
  // resolves the target itself, past the connection's judge)
  const GA = { options: { keepAlive: false, keepAliveMsecs: 7, scheduling: 'fifo', timeout: 4321, maxSockets: 9, maxFreeSockets: 3, maxTotalSockets: 11, noDelay: true, proxyEnv: { HTTP_PROXY: 'http://proxy.invalid:8' } } };
  const mineA = PPM.agentOptionsOf(GA), theirsA = { ...require(path.join(REPO, 'src/server/tailnet-door.js')).agentOptions(GA) }; delete theirsA.proxyEnv;
  ok('P1 follow (r12270 should): the dialling agent\'s options are the sign-in road\'s (the global agent\'s: its idle timeout, its pool sizes) minus proxyEnv; keep-alive on', JSON.stringify(mineA) === JSON.stringify(theirsA) && !('proxyEnv' in mineA) && mineA.keepAlive === true && P.agents.httpAgent.options.timeout === http.globalAgent.options.timeout, JSON.stringify({ mineA, theirsA, t: P.agents.httpAgent.options.timeout }));
  // THE ROUND's MISSING LEGS: an answer with NO TYPE on the sealed road, a 304 and a ranged answer keep the seal and nosniff (r12270: on
  // every sealed answer, the gone words too); a redirect from a public address to a private one, followed as ONE chain, ends refused.
  // RED: nosniff out, in a copy (the typeless answer is sniffed).
  const kindSite = http.createServer((q, r) => {
    if (q.url === '/notype') { r.writeHead(200); return r.end('<b>no type</b>'); }
    if (q.url === '/etag') { if (q.headers['if-none-match'] === '"v1"') { r.writeHead(304, { etag: '"v1"' }); return r.end(); } r.writeHead(200, { etag: '"v1"', 'content-type': 'text/plain' }); return r.end('v1'); }
    if (q.url === '/range') { r.writeHead(206, { 'content-type': 'video/mp4', 'content-range': 'bytes 0-3/10', 'accept-ranges': 'bytes' }); return r.end('abcd'); }
    if (q.url === '/to-private') { r.writeHead(302, { location: `http://127.0.0.1:${SP}/own-chain` }); return r.end(); }
    r.writeHead(404); return r.end();
  });
  await new Promise((r) => kindSite.listen(0, '127.0.0.1', r));
  const KP = kindSite.address().port;
  const kindsOf = async (Pm) => {
    const s = await bindRoad(Pm), port = s.address().port, pp = Pm.mint('view-kinds', '127.0.0.1'), b = `/sealed/${pp}/http://site.test:${KP}`;
    const sealOf = (r) => ({ status: r.status, type: r.headers['content-type'] || null, csp: r.headers['content-security-policy'] === PPM.SEAL, nosniff: r.headers['x-content-type-options'] || null, range: r.headers['content-range'] || null });
    const out = { notype: sealOf(await rawAsk(port, `${b}/notype`)), etag: sealOf(await rawAsk(port, `${b}/etag`, { 'if-none-match': '"v1"' })), range: sealOf(await rawAsk(port, `${b}/range`, { range: 'bytes=0-3' })), gone: sealOf(await rawAsk(port, `/sealed/${'G'.repeat(24)}/http://site.test:${KP}/notype`)) };
    got.length = 0;
    const chain = await timed(fetch(`http://127.0.0.1:${port}${b}/to-private`, { redirect: 'follow' }), 6000).then(async (r) => ({ status: r.status, url: r.url, text: await r.text() })).catch((e) => ({ status: 0, url: '', text: String(e) }));
    out.chain = { status: chain.status, last: chain.url.replace(`http://127.0.0.1:${port}`, '').replace(pp, '<pass>'), ownAsked: got.some((x) => x.url === '/own-chain') };
    await closedIn(s); return out;
  };
  const kd = await kindsOf(PB);
  ok('P1 follow (the round\'s legs): an answer with NO type, a 304 and a ranged answer (206, its range passed) keep the seal and say nosniff; the gone words too; a redirect from a public address to a private one, followed as ONE chain, ends refused (403) under the pass — the own address never asked', ['notype', 'etag', 'range', 'gone'].every((k) => kd[k].csp && kd[k].nosniff === 'nosniff') && kd.notype.status === 200 && kd.notype.type === null && kd.etag.status === 304 && kd.range.status === 206 && kd.range.range === 'bytes 0-3/10' && kd.gone.status === 410 && kd.chain.status === 403 && kd.chain.last === `/sealed/<pass>/http://127.0.0.1:${SP}/own-chain` && !kd.chain.ownAsked, JSON.stringify(kd));
  const noSniff = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCG, "  h['x-content-type-options'] = 'nosniff';   // r12270: a body is never run as a type it does not say\n", '', 'nosniff on the answer'), " res.setHeader('X-Content-Type-Options', 'nosniff'); } catch { /* sent */ }", ' } catch { /* sent */ }', 'nosniff on every answer'), 'p1f-nosniff');
  const kdRed = await kindsOf(noSniff.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip\'s seal, nosniff out, in a copy): the typeless answer goes out with no type and no nosniff — the browser sniffs it', kdRed.notype.status === 200 && kdRed.notype.type === null && kdRed.notype.nosniff === null, JSON.stringify(kdRed.notype));
  await closedIn(kindSite);
  // the cookie road's own refusal and its connection judge, each with its red (the round: both had none)
  const ownRefusal = MUP.load('src/server/proxy-pass.js', anchored(SRCG, "      if (!j.ok || j.own) return next();   // not an address: the package answers as before · own: the cookie road as today\n", '      return next();\n', 'the own road\'s refusal'), 'p1f-noown');
  const oRed = await roadAsk(ownRefusal.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }), `/proxy/http://site.test:${SP}/a`, { referer: HUB_REF });
  ok('RED CONTROL (the own road\'s refusal out, in a copy): a PUBLIC document goes on to the sign-in road (the package\'s mount answers it)', oRed.text === 'own road', JSON.stringify(oRed.text.slice(0, 120)));
  const tdNoJudge = MUG.load('src/server/tailnet-door.js', anchored(SRCTG, '.filter((x) => PP.isOwnAddress(x.address, hub));', ';', 'the sign-in road\'s connection judge'), 'td-nojudge');
  const TDR = tdNoJudge.create({ log: quiet, lookup, dial });
  got.length = 0;
  const roadRed = await new Promise((resolve) => { const q = http.get({ host: 'site.test', port: SP, path: '/road-red', agent: TDR.agents().httpAgent }, (r) => { r.resume(); resolve('reached ' + r.statusCode); }); q.on('error', (e) => resolve(e.code || e.message)); });
  ok('RED CONTROL (the sign-in road\'s connection judge out, in a copy): a name answering a PUBLIC address is dialled on the cookie road — the stand-in asked', roadRed === 'reached 200' && got.some((x) => x.url === '/road-red'), JSON.stringify({ roadRed, asked: got.map((x) => x.url) }));
  // the readers' «not verified», read (r12270): the hub's slow-request record (server.js, the telemetry ledger) kept a path's first three
  // segments — under /sealed/ the third is the PASS. A sealed path's route is «/sealed»; every other as before. RED: the release's rule.
  const PASSX = 'R'.repeat(24), sealedPath = `/sealed/${PASSX}/https://site.example/slow`;
  const releaseRule = (p) => p.split('/').slice(0, 4).join('/') || '/';
  // 主开发 r13818: server.js records the hub's OWN route word (Telemetry.routeWordOf, lane bl-accounts' event words) — on a sealed path that
  // word is «/sealed» too, never its pass; ledgerRouteOf and its pure checks stand as they are
  const rwSealed = require(path.join(REPO, 'src/telemetry.js')).Telemetry.routeWordOf({ method: 'GET', originalUrl: sealedPath, url: sealedPath });
  ok('P1 follow: the slow-request record names a sealed path «/sealed», never its pass; an /api/ path keeps its first three segments as before; server.js records through Telemetry.routeWordOf, whose word on that sealed path holds no pass', PPM.ledgerRouteOf(sealedPath) === '/sealed' && PPM.ledgerRouteOf('/api/file/serve/a/b.txt') === '/api/file/serve' && PPM.ledgerRouteOf('/') === '/' && SVP.includes("_httpWin.slow.push({ route: Telemetry.routeWordOf(req), ms: Math.round(ms) });") && rwSealed === 'GET /sealed' && !rwSealed.includes(PASSX), JSON.stringify([PPM.ledgerRouteOf(sealedPath), PPM.ledgerRouteOf('/api/file/serve/a/b.txt'), rwSealed]));
  ok('RED CONTROL (the release\'s rule, on a sealed path): the pass stands in the ledger\'s route', releaseRule(sealedPath).includes(PASSX), releaseRule(sealedPath));
  // (14) P1's SECOND FOLLOW (主开发 r12346, the follow's short round). M-A: ONE PASS PER VIEW AND ADDRESS — a Web view's id is its window's
  //      synced id, so one view open on two devices that reach the hub directly mints from two addresses: both passes live, each kept
  //      only from its own address, each door answering its own address and the other's as gone (S2: the gone words name that cause).
  //      RED: the follow's line (a mint deleted the same view's pass of another address), in a copy.
  const twoOf = async (Pm) => {
    const pA = Pm.mint('view-two', '10.9.8.7'), pB = Pm.mint('view-two', '127.0.0.1'), pA2 = Pm.mint('view-two', '10.9.8.7');
    const keptA = Pm.keep([pA, pB], '10.9.8.7'), keptB = Pm.keep([pA, pB], '127.0.0.1');
    const s = await bindRoad(Pm), port = s.address().port;
    const own = await rawAsk(port, `/sealed/${pB}/http://site.test:${SP}/two-b`), other = await rawAsk(port, `/sealed/${pA}/http://site.test:${SP}/two-a`);
    await closedIn(s);
    const nm = (l) => l.map((p) => (p === pA ? 'A' : p === pB ? 'B' : '?'));
    return { both: !!Pm.live(pA) && !!Pm.live(pB), sameA: pA === pA2, distinct: pA !== pB, keptA: nm(keptA), keptB: nm(keptB), own: own.status, other: other.status, otherWords: other.text.includes('opened from another address') };
  };
  const tw = await twoOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('P1 second follow M-A (r12346): one Web view minted from two addresses holds TWO passes — both live, the same address answered its own again, each kept only from its own address; each door answers its own address and the other\'s as gone, the gone words naming that cause (S2)', tw.both && tw.sameA && tw.distinct && JSON.stringify(tw.keptA) === '["A"]' && JSON.stringify(tw.keptB) === '["B"]' && tw.own === 200 && tw.other === 410 && tw.otherWords, JSON.stringify(tw));
  const SRC2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const atFollow = MUP.load('src/server/proxy-pass.js', anchored(SRC2, '    for (const [p, e] of passes) if (e.view === v && e.addr === a) { e.keptAt = now(); return p; }\n', '    for (const [p, e] of passes) if (e.view === v) { if (e.addr === a) { e.keptAt = now(); return p; } passes.delete(p); }\n', 'one pass per view and address'), 'p1f2-oneview');
  const twRed = await twoOf(atFollow.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the follow\'s mint, in a copy): the second device\'s mint ends the first one\'s pass, and the first one\'s mint again ends the second\'s — the two frames reload each other without end', !twRed.both && !twRed.sameA, JSON.stringify(twRed));
  // S1: THE MINT's REFUSAL CARRIES A REASON CODE (the page says its sentence in its own language): an address that is none, a scheme, a
  // name that did not answer in time (and, where the hub's own road uses its environment's proxy, the flag for S6's clause), no view.
  const PC = PPM.create({ Unblocker, lookup: never, dial, hubAddrs: () => [], now: () => clock, lookupMs: 150, envProxy: () => true });
  const appC = express(); appC.use(express.json()); PC.registerRoutes(appC); const SC = await listen(appC);
  const mintC = async (b) => fetch(`http://127.0.0.1:${SC.address().port}/api/proxy/pass`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, json: await r.json().catch(() => null) })).catch((e) => ({ status: 0, json: String(e) }));
  const codes = { none: await mintC({ url: 'no address at all', view: 'v' }), scheme: await mintC({ url: 'javascript:alert(1)', view: 'v' }), late: await mintC({ url: 'http://slow.test/', view: 'v' }), noView: await mintC({ url: `http://site.test:${SP}/` }) };
  await closedIn(SC);
  const cOf = (k) => codes[k].json && codes[k].json.code;
  ok('P1 second follow S1 / S6 (r12346): every refusal of the mint carries its reason CODE beside its words (not-address, scheme, late, no-view), and a late name where the hub\'s own road uses its environment\'s proxy says so (the page adds its clause)', Object.values(codes).every((c) => c.status === 400) && cOf('none') === 'not-address' && cOf('scheme') === 'scheme' && cOf('late') === 'late' && codes.late.json.envProxy === true && cOf('noView') === 'no-view', JSON.stringify(codes));
  // S6: a sealed page's NETWORK failure (a name that does not resolve) adds the clause only where the hub's own road uses its environment's
  // proxy; a refused address never does
  const noteOf = async (on) => { const Pm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, envProxy: () => on }); const s = await bindRoad(Pm), port = s.address().port, pp = Pm.mint('view-env', '127.0.0.1'); const un = await rawAsk(port, `/sealed/${pp}/http://nowhere.test:${SP}/`), rf = await rawAsk(port, `/sealed/${pp}/http://127.0.0.1:${SP}/own`); await closedIn(s); return { un: [un.status, un.text], rf: [rf.status, rf.text] }; };
  const nOn = await noteOf(true), nOff = await noteOf(false);
  const CL = PPM.ENV_PROXY_WORDS.en;
  ok('P1 second follow S6 (r12346): where the hub\'s own road uses its environment\'s proxy, a sealed page\'s name that does not resolve says that sealed pages do not use it; without that proxy it does not; a refused own address never does', nOn.un[0] === 502 && nOn.un[1].includes(CL) && nOff.un[0] === 502 && !nOff.un[1].includes(CL) && nOn.rf[0] === 403 && !nOn.rf[1].includes(CL), JSON.stringify({ nOn, nOff }));
  // S7: THE BYTES ON THE WIRE of the sealed socket's plain answer (written past the handshake head's wrapper): the status line, at most an
  // empty length, the end of the head — nothing of the hub, nothing of the site
  const wireAsk = (port, u, ms = 3000) => new Promise((resolve) => { let d = ''; const c = net.connect(port, '127.0.0.1', () => c.write(`GET ${u} HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n`)); c.on('data', (x) => { d += x; }); const t = setTimeout(() => { c.destroy(); resolve(d); }, ms); c.on('close', () => { clearTimeout(t); resolve(d); }); c.on('error', () => {}); });
  const PW = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet });
  const SW7 = await bindRoad(PW); const wire = await wireAsk(SW7.address().port, `/sealed/${PW.mint('view-wire', '127.0.0.1')}/http://site.test:${SP}/ws${COPY}`); await closedIn(SW7);
  ok('P1 second follow S7 (r12346): the sealed socket\'s plain answer reaches the wire as its status line and the end of its head alone', /^HTTP\/1\.1 500 Internal Server Error\r\n(Content-Length: 0\r\n)?\r\n$/.test(wire), JSON.stringify(wire));
  // W2: THE PACKAGE's SOCKET ROAD PRINTS A FAILED UPSTREAM's WHOLE ERROR TO THE JOURNAL (lib/websockets.js onError, console.error of its
  // arguments): the dialling agents' errors reach it reduced to their code — the journal seam holds neither the site's name nor its
  // address or port. RED: the follow's agents, in a copy (the refused connection's address and port in the journal).
  const journalOf = async (Pm) => {
    const said = [], ce = console.error;
    console.error = (...a) => { said.push(require('util').inspect(a, { depth: 4 })); };
    try {
      const s = await bindRoad(Pm), port = s.address().port, pp = Pm.mint('view-journal', '127.0.0.1');
      await sockAsk(port, `/sealed/${pp}/http://site.test:${DEAD}/ws`); await sockAsk(port, `/sealed/${pp}/http://evil.test:${SP}/ws`);
      await closedIn(s);
    } finally { console.error = ce; }
    const all = said.join('\n');
    return { lines: said.length, refusedSaid: /ECONNREFUSED/.test(all), ownSaid: /EOWNADDRESS/.test(all), names: ['site.test', 'evil.test', `127.0.0.1:${DEAD}`, `:${DEAD})`, `:${DEAD}\n`, PUB].filter((x) => all.includes(x)) };
  };
  const jn = await journalOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet }));
  ok('P1 second follow W2 (r12346): a sealed socket whose upstream is refused or judged own leaves the package\'s journal lines with the CODE only — no site name, no address, no port', jn.refusedSaid && jn.ownSaid && jn.names.length === 0, JSON.stringify(jn));
  const SRCW2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const loud = MUP.load('src/server/proxy-pass.js', anchored(SRCW2, 'const quietErrors = (s) => {', 'const quietErrors = (s) => s; const quietErrorsWas = (s) => {', 'the reduced errors'), 'p1f2-loud');
  const jnRed = await journalOf(loud.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet }));
  ok('RED CONTROL (the follow\'s agents, in a copy): the refused connection\'s address and port stand in the package\'s journal line', jnRed.names.includes(`127.0.0.1:${DEAD}`), JSON.stringify(jnRed));
  // W3: A SITE THAT ANSWERS THE SOCKET ASK WITH A PLAIN ANSWER (no handshake): the package neither writes nor ends the browser's socket;
  // the sealed door ends it plainly after its own bound. RED: no bound, in a copy (the socket stands, nothing written).
  const plainSite = http.createServer((q, r) => r.end('plain')); plainSite.on('upgrade', (q, so) => { so.end('HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nContent-Length: 5\r\n\r\nplain'); });
  await new Promise((r) => plainSite.listen(0, '127.0.0.1', r));
  const standOf = async (Pm) => { const s = await bindRoad(Pm); const got3 = await wireAsk(s.address().port, `/sealed/${Pm.mint('view-plain', '127.0.0.1')}/http://site.test:${plainSite.address().port}/ws`, 1500); await closedIn(s); return got3; };
  const st = await standOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }));
  ok('P1 second follow W3 (r12346): a site answering the socket ask with a plain answer — the sealed door ends the browser\'s socket plainly after its bound (502)', /^HTTP\/1\.1 502 Bad Gateway\r\n/.test(st) && !/plain/.test(st), JSON.stringify(st));
  const noBound = MUP.load('src/server/proxy-pass.js', anchored(SRCW2, /    const answerT = setTimeout\([^\n]*\n/, '    const answerT = null;\n', 'the socket\'s bound'), 'p1f2-nobound');
  const stRed = await standOf(noBound.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: quiet, socketAnswerMs: 300 }));
  ok('RED CONTROL (the follow\'s socket door, in a copy): the browser\'s socket stands with nothing written', stRed === '', JSON.stringify(stRed));
  await closedIn(plainSite);
  await new Promise((r) => site.close(r));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
