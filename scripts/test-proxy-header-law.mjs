#!/usr/bin/env node
// B-9d93 half one, r12151 STEP TWO (主开发 r12263 / r12267 / r12269), THE HEADER LAW: its legs, moved WORD FOR WORD out of
// test-proxy-post 4c (15) by 主开发 r12368 (test-proxy-post read 14.4 s quiet alone at ba4871197, past FAST_MAX_MS). The shared
// stand-ins of 4c (a loopback site posing as a PUBLIC one; no real site is ever asked) are set up again here word for word; its own
// mutant copies. A request header reaches the site only where the browser or the page could have set it; a site's preflight answer
// reaches the page, its max-age capped below the hub's memory.
import { anchored } from './scratch.mjs';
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
  const got = [], muted = new Set();   // r12786 B1: the addresses whose ask the stand-in site answers only once
  const site = http.createServer((req, res) => {
    got.push({ url: req.url, method: req.method, cookie: req.headers.cookie || null, referer: req.headers.referer || null, origin: req.headers.origin || null, headers: { ...req.headers } });
    if (req.method === 'OPTIONS' && req.url.startsWith('/mute')) { if (muted.has(req.url)) return req.socket.destroy(); muted.add(req.url); }   // r12786 B1: a second ask the site never answers
    if (req.method === 'OPTIONS' && req.url.startsWith('/w70')) { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': Array.from({ length: 70 }, (_, i) => `x-w-${i}`).join(', '), 'access-control-allow-methods': 'GET', 'access-control-max-age': '600' }); return res.end(); }   // r12839: one answer wider than the constant
    if (req.method === 'OPTIONS' && req.url.startsWith('/err')) { res.writeHead(500, { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'x-page-own', 'access-control-allow-methods': 'GET' }); return res.end(); }   // r12839: an answer with an error status
    if (req.method === 'OPTIONS') { const star = req.url.startsWith('/star'), wide = req.url.startsWith('/wide'); res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-headers': star ? '*' : wide ? 'x-page-own, x-other-own, x-made-in-front' : 'x-page-own, x-made-in-front', 'access-control-allow-methods': star ? '*' : wide ? 'GET, PUT, DELETE' : 'GET, PUT', 'access-control-max-age': '600' }); return res.end(); }   // r12535 M1: /wide and /star answer more than the page asks   // r12263: the site's preflight answer
    if (req.url === '/go') { res.writeHead(302, { location: `http://site.test:${site.address().port}/landed` }); return res.end(); }
    res.writeHead(200, { 'content-type': 'text/html', 'set-cookie': 'sid=1; Path=/', 'x-frame-options': 'DENY', 'content-security-policy': "frame-ancestors 'none'" });
    res.end(`<html><body><a href="http://other.test:${site.address().port}/x">other</a></body></html>`);
  });
  await new Promise((r) => site.listen(0, '127.0.0.1', r));
  const SP = site.address().port;
  const lookup = (h, o, cb) => { const ip = h === 'site.test' || h === 'other.test' ? PUB : h === 'evil.test' ? PRIV : h === 'both.test' ? [PUB, PRIV] : null; if (!ip) return cb(Object.assign(new Error('ENOTFOUND ' + h), { code: 'ENOTFOUND' })); const list = (Array.isArray(ip) ? ip : [ip]).map((a) => ({ address: a, family: 4 })); return o && o.all ? cb(null, list) : cb(null, list[0].address, 4); };
  const dial = (ip) => (ip === PUB || ip === PRIV ? '127.0.0.1' : ip);
  let clock = 1000000;
  const listen = async (a) => { const s = http.createServer(a); await new Promise((r) => s.listen(0, '127.0.0.1', r)); return s; };
  const MUP = mutantCopies('proxy-header-law', REPO);
  // (15) r12151 step two (主开发 r12263 / r12267), THE HEADER LAW: a request header reaches the site only where the browser or the page
  //      could have set it. A made-up header of NO known family, added in front on every request, never reaches the site — on a
  //      navigation, a tag's load, the preflight, and the page's own fetch even where the page's preflight NAMED it (the name was
  //      learned where no page can set one); the page's own header arrives after its preflight; the site's allow answer reaches the
  //      page, its max-age capped. REDs: the ten lines as written (no learned set), the law without the preflight memory, P1's tip.
  const lawRoad = async (Pm) => { const ap = express(); ap.use('/sealed/', Pm.door); const s = await listen(ap); const pp = Pm.mint('view-law', '127.0.0.1'), base = `http://127.0.0.1:${s.address().port}/sealed/${pp}/http://site.test:${SP}`; const ask = async (u, opts = {}) => { const r = await timed(fetch(base + u, { redirect: 'manual', ...opts }), 6000).catch(() => null); if (!r) return { status: 0, h: {} }; const h = Object.fromEntries(r.headers); await r.text().catch(() => ''); return { status: r.status, h }; }; return { s, ask, pp }; };
  const FRONT = { 'x-made-in-front': 'the person', 'tailscale-user-login': 'user-l@example.invalid' };
  const NAV = { 'sec-fetch-dest': 'iframe', 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'same-origin' };
  const TAG = { 'sec-fetch-dest': 'image', 'sec-fetch-mode': 'no-cors', 'sec-fetch-site': 'same-origin' };
  const XHR = { 'sec-fetch-dest': 'empty', 'sec-fetch-mode': 'cors', 'sec-fetch-site': 'cross-site', origin: 'null' };
  const hostile = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/nav', { headers: { ...NAV, ...FRONT } });   // the frame's document: the front's name seen where no page sets one
    await ask('/pic', { headers: { ...TAG, ...FRONT } });   // a tag's load
    const pre = await ask('/api', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-made-in-front, x-page-own', ...FRONT } });
    await ask('/api', { headers: { ...XHR, ...FRONT, 'x-page-own': 'mine' } });   // the page's fetch: its own name, and the front's named too (hostile)
    await ask('/api2', { headers: { ...XHR, 'x-unnamed': 'v' } });   // no preflight named it
    const pick = (u, m = 'GET') => got.find((x) => x.url === u && x.method === m);
    const out = { nav: pick('/nav'), pic: pick('/pic'), pre: pick('/api', 'OPTIONS'), api: pick('/api'), api2: pick('/api2'), preAnswer: pre.h, learned: Pm.learned() };
    await closedIn(s); return out;
  };
  const has = (x, n) => !!x && !!x.headers && x.headers[n] !== undefined;
  const PLAW = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const lw = await hostile(PLAW);
  ok('B-9d93 (r12151 step two): a made-up header of NO known family added in front never reaches the site — on a navigation, a tag\'s load, the preflight, and the page\'s own fetch where the page\'s preflight NAMED it (learned where no page can set one)', !!lw.nav && !has(lw.nav, 'x-made-in-front') && !!lw.pic && !has(lw.pic, 'x-made-in-front') && !!lw.pre && !has(lw.pre, 'x-made-in-front') && !!lw.api && !has(lw.api, 'x-made-in-front') && lw.learned.includes('x-made-in-front'), JSON.stringify({ learned: lw.learned, api: lw.api && Object.keys(lw.api.headers) }));
  ok('B-9d93 (r12151 step two): the page\'s OWN header on its own fetch arrives after its preflight named it; one no preflight named is dropped there and never learned; the site\'s preflight answer reaches the page with its allow names, its max-age capped BELOW the hub\'s memory (50 of 60 s)', has(lw.api, 'x-page-own') && lw.api.headers['x-page-own'] === 'mine' && !!lw.api2 && !has(lw.api2, 'x-unnamed') && !lw.learned.includes('x-unnamed') && /x-page-own/.test(String(lw.preAnswer['access-control-allow-headers'] || '')) && /PUT/.test(String(lw.preAnswer['access-control-allow-methods'] || '')) && lw.preAnswer['access-control-max-age'] === String(PPM.PREFLIGHT_CAP_S) && PPM.PREFLIGHT_CAP_S < PPM.PREFLIGHT_MS / 1000, JSON.stringify({ own: lw.api && lw.api.headers['x-page-own'], pre: lw.preAnswer }));
  // r12269 (2): the browser's own names a site may opt into (the older client hints, an event stream's resume) pass on a load and are never learned
  { const { s, ask } = await lawRoad(PLAW); got.length = 0;
    await ask('/hints', { headers: { ...NAV, dpr: '2', 'viewport-width': '800', 'device-memory': '8', 'last-event-id': '7', 'alt-used': 'hub.example' } });
    const hn = got.find((x) => x.url === '/hints');
    ok('B-9d93 (r12151 step two, r12269; r12535 M2): the browser\'s own names a site may opt into (dpr, viewport-width, device-memory, last-event-id) pass on a load and are never learned; Alt-Used — on the sealed road only ever the HUB\'s name — never reaches the site', !!hn && ['dpr', 'viewport-width', 'device-memory', 'last-event-id'].every((n) => has(hn, n)) && !has(hn, 'alt-used') && !['dpr', 'last-event-id'].some((n) => PLAW.learned().includes(n)), JSON.stringify({ hn: hn && Object.keys(hn.headers), learned: PLAW.learned() }));
    await closedIn(s); }
  // the minute's edge: a preflight older than the hub's memory names nothing
  let wclock = 9000000;
  const PWm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => wclock, mono: () => wclock });   // r12535 A2: the memory's clock moved with the wall here
  { const { s, ask, pp: wpp } = await lawRoad(PWm); got.length = 0;
    await ask('/late', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    wclock += PPM.PREFLIGHT_MS / 2; PWm.keep([wpp], '127.0.0.1'); wclock += PPM.PREFLIGHT_MS / 2 + 1;   // the pass kept by its own keep across the minute; the preflight past the hub's memory
    await ask('/late', { headers: { ...XHR, 'x-page-own': 'late' } });
    const late = got.find((x) => x.url === '/late' && x.method === 'GET');
    ok('B-9d93 (r12151 step two): a preflight older than the hub\'s memory (PREFLIGHT_MS) names nothing — the page\'s header is dropped on that fetch, never learned', !!late && !has(late, 'x-page-own') && !PWm.learned().includes('x-page-own'), JSON.stringify({ late: late && Object.keys(late.headers) }));
    await closedIn(s); }
  // a socket's handshake carries no page header: a name there not the browser's own is learned
  { const PSk = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
    const s = http.createServer(); s.on('upgrade', (q, so, h) => PSk.upgrade(q, so, h)); await new Promise((r) => s.listen(0, '127.0.0.1', r));
    const pp = PSk.mint('view-sock', '127.0.0.1');
    await new Promise((resolve) => { const c = net.connect(s.address().port, '127.0.0.1', () => c.write(`GET /sealed/${pp}/http://site.test:${SP}/ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nX-Front-Ws: the person\r\n\r\n`)); const t = setTimeout(() => { c.destroy(); resolve(); }, 1500); c.on('data', () => {}); c.on('close', () => { clearTimeout(t); resolve(); }); c.on('error', () => {}); });
    ok('B-9d93 (r12151 step two): a name on a socket\'s handshake that is not the browser\'s own is learned (a page sets only its subprotocols there)', PSk.learned().includes('x-front-ws'), JSON.stringify(PSk.learned()));
    await closedIn(s); }
  // r12535 M1: WHAT THE BROWSER MAY SEND WITHOUT A NEW PREFLIGHT, THE HUB PASSES — ONE MEMORY AN ADDRESS, holding the methods and names
  // the page asked and the SITE allowed (the star too), for the capped age; the learned names stay the fence above it. RED: this tip's
  // memory (one method at one address, the names the page asked), in a copy.
  const cacheOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/nav', { headers: { ...NAV, ...FRONT } });   // the front's name seen where no page sets one: learned
    await ask('/wide', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    await ask('/wide', { method: 'PUT', headers: { ...XHR, 'x-page-own': 'put' } });   // another method, inside the browser's cached preflight
    await ask('/wide', { method: 'DELETE', headers: { ...XHR, 'x-other-own': 'del' } });   // a name the site allowed and the page never asked
    await ask('/wide?front', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-made-in-front' } });
    await ask('/wide?front', { headers: { ...XHR, 'x-made-in-front': 'asked' } });   // the fence: a learned name, asked and allowed, never passes
    await ask('/star', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'PATCH', 'access-control-request-headers': 'x-a' } });
    await ask('/star', { method: 'PATCH', headers: { ...XHR, 'x-b': 'star' } });   // the star: a name and a method the page never asked
    const pick = (u, m) => got.find((x) => x.url === u && x.method === m);
    const out = { put: pick('/wide', 'PUT'), del: pick('/wide', 'DELETE'), front: pick('/wide?front', 'GET'), star: pick('/star', 'PATCH') };
    await closedIn(s); return out;
  };
  const cc = await cacheOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('B-9d93 law follow (r12535 M1): what the browser may send without a new preflight reaches the site — another method with the same header, a name the site allowed and the page never asked, the star; a LEARNED name never, asked and allowed or not', has(cc.put, 'x-page-own') && has(cc.del, 'x-other-own') && has(cc.star, 'x-b') && !!cc.front && !has(cc.front, 'x-made-in-front'), JSON.stringify({ put: cc.put && Object.keys(cc.put.headers), del: cc.del && Object.keys(cc.del.headers), star: cc.star && Object.keys(cc.star.headers) }));
  const SRCM1 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const atTip = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, "  const covers = (r, method, n) => !!r && (SAFE_METHODS.has(method) || freshIn(r.methods, '*') || freshIn(r.methods, method)) && pageOwn(r, n);\n", "  const covers = (r, method, n) => !!r && [...r.methods.keys()].pop() === method && r.asked.has(n);\n", 'the memory an address'), 'law-tipmem');   // the asked method is the last an entry's answer keeps (r12786 B1)
  const ccRed = await cacheOf(atTip.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (this tip\'s memory, in a copy: one method at one address, the names the page asked): the PUT under the cached preflight and the allowed name the page never asked lose their headers with no word', !!ccRed.put && !has(ccRed.put, 'x-page-own') && !!ccRed.del && !has(ccRed.del, 'x-other-own'), JSON.stringify({ put: ccRed.put && Object.keys(ccRed.put.headers) }));
  // r12535 A1: A HUB OVER PLAIN http GETS NO FETCH MARKS — an unmarked request passes a name its preflight named and that was never
  // learned (a preflight is known without a mark). RED: the unmarked kind left out, in a copy.
  const plainOf = async (Pm) => { const { s, ask } = await lawRoad(Pm); got.length = 0; await ask('/plain', { method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } }); await ask('/plain', { headers: { origin: 'null', 'x-page-own': 'plain', 'x-never-named': 'n' } }); await closedIn(s); return got.find((x) => x.url === '/plain' && x.method === 'GET'); };
  const pl = await plainOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('B-9d93 law follow (r12535 A1): with NO fetch mark (a hub over plain http), the page\'s own header after its preflight reaches the site; a name no preflight named does not', has(pl, 'x-page-own') && !has(pl, 'x-never-named'), JSON.stringify(pl && Object.keys(pl.headers)));
  const noUnmarked = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, "    const page = kind === 'fetch' || kind === 'unmarked';", "    const page = kind === 'fetch';", 'the unmarked kind'), 'law-nounmarked');
  const plRed = await plainOf(noUnmarked.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the unmarked kind left out, in a copy): on a plain-http hub the page\'s own header is dropped even after its preflight', !!plRed && !has(plRed, 'x-page-own'), JSON.stringify(plRed && Object.keys(plRed.headers)));
  // r12535 A2: THE MEMORY BOUNDED BY AGE (a page that preflights many addresses at once keeps them all), ON A CLOCK THAT CANNOT JUMP.
  // REDs: the order bound of this tip (64), in a copy; the memory read on the wall clock (the tip's), by its seam.
  const manyOf = async (Pm) => { const { s, ask } = await lawRoad(Pm); got.length = 0; for (let i = 0; i < 80; i++) await ask(`/many${i}`, { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } }); for (let i = 0; i < 80; i++) await ask(`/many${i}`, { headers: { ...XHR, 'x-page-own': String(i) } }); await closedIn(s); return got.filter((x) => x.method === 'GET' && x.url.startsWith('/many')).filter((x) => has(x, 'x-page-own')).length; };
  const many = await manyOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('B-9d93 law follow (r12535 A2): a page that preflights 80 addresses at once keeps every one: all 80 fetches carry its header (the memory bounded by age)', many === 80, String(many));
  const orderBound = MUP.load('src/server/proxy-pass.js', anchored(SRCM1, 'const PREFLIGHT_KEEP_MAX = 1024;', 'const PREFLIGHT_KEEP_MAX = 64;', 'the bound'), 'law-order');
  const manyRed = await manyOf(orderBound.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (this tip\'s bound of 64 by order, in a copy): the first preflights are lost before their fetches come', manyRed < 80, String(manyRed));
  const jumpOf = async (monoFromWall) => { let wall = 7000000, steady = 7000000; const Pm = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => wall, mono: monoFromWall ? () => wall : () => steady }); const { s, ask, pp } = await lawRoad(Pm); got.length = 0; await ask('/jump', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } }); wall += 30000; steady += 23000; Pm.keep([pp], '127.0.0.1'); wall += 31000; steady += 23000; await ask('/jump', { headers: { ...XHR, 'x-page-own': 'jump' } }); await closedIn(s); return got.find((x) => x.url === '/jump' && x.method === 'GET'); };
  const jp = await jumpOf(false), jpRed = await jumpOf(true);
  ok('B-9d93 law follow (r12535 A2): the wall clock jumping 15 s ahead inside the browser\'s cached preflight (46 s of real time, 61 s on the wall) keeps the memory — it is read on the clock that cannot jump', has(jp, 'x-page-own'), JSON.stringify(jp && Object.keys(jp.headers)));
  ok('RED CONTROL (the memory read on the wall clock, the tip\'s, by its seam): the jump forgets the preflight while the browser still holds it — the header dropped', !!jpRed && !has(jpRed, 'x-page-own'), JSON.stringify(jpRed && Object.keys(jpRed.headers)));
  // r12842: THE LEARNED NAMES never age (r12535 A3's ageing is gone: the never-again leg and the scene below).
  // r12542 F1: EVERY NAME A LEARNING REQUEST CARRIES IS LEARNED BY IT — a front that adds twenty unknown names: after the first navigation
  // all twenty are learned, and a fetch whose preflight named the last of them does not carry it (the front's value never reaches the
  // site). A request that alone carries more than the kept set holds is refused by name. RED: this commit's first form (eight a request).
  const FRONT20 = {}; for (let i = 0; i < 20; i++) FRONT20[`x-front-${i}`] = 'the person';
  const front20Of = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/nav20', { headers: { ...NAV, ...FRONT20 } });   // the first navigation: the front adds its twenty
    const learnedAfterNav = Pm.learned().filter((n) => n.startsWith('x-front-')).length;
    await ask('/star20', { method: 'OPTIONS', headers: { ...XHR, ...FRONT20, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-front-19' } });
    await ask('/star20', { headers: { ...XHR, ...FRONT20 } });   // the page's fetch: the front still adds all twenty; the page's preflight named the last
    const big = {}; for (let i = 0; i < PPM.LEARNED_MAX + 1; i++) big[`x-big-${i}`] = 'b';
    const refused = await ask('/big', { headers: { ...NAV, ...big } });
    const f = got.find((x) => x.url === '/star20' && x.method === 'GET');
    await closedIn(s);
    return { learnedAfterNav, carried19: has(f, 'x-front-19'), refused: refused.status, bigAsked: got.some((x) => x.url === '/big') };
  };
  const f20 = await front20Of(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok(`B-9d93 law follow (r12542 F1): a front adding twenty unknown names — all twenty learned at the first navigation, and a fetch whose preflight named the last of them carries none of it to the site; a request alone carrying ${PPM.LEARNED_MAX + 1} names is refused by name (431), never sent`, f20.learnedAfterNav === 20 && !f20.carried19 && f20.refused === 431 && !f20.bigAsked, JSON.stringify(f20));
  const SRCF1 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const eightAReq = MUP.load('src/server/proxy-pass.js', anchored(SRCF1, "      const teach = kind === 'load' && h['sec-fetch-dest'] == null && !first ? [] : carried;   // r12880 M2: where no fetch mark stands, only the pass's first request teaches as a load; a later load known only by its Accept teaches nothing\n", '      const teach = carried.filter((n) => learned(n)).concat(carried.filter((n) => !learned(n)).slice(0, 8));\n', 'every name learned'), 'law-eight');
  const f20Red = await front20Of(eightAReq.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (this commit\'s first form, in a copy: eight names a request): after the first navigation twelve of the front\'s names stand unlearned, and the page\'s preflight names one: the front\'s value reaches the site', f20Red.learnedAfterNav === 8 && f20Red.carried19, JSON.stringify(f20Red));
  // r12542 F2: AN ADDRESS THE HUB CANNOT READ HAS NO MEMORY — the key helper's empty word records nothing and covers nothing; and the
  // package's inner reader the key stands on is FOUND (an update that moves it is red here, never a silent widening)
  let innerFound = true; try { require.resolve('unblocker/lib/get-real-url.js', { paths: [REPO] }); } catch { innerFound = false; }
  const PASSX = 'K'.repeat(24);
  ok('B-9d93 law follow (r12542 F2): the package\'s inner reader (unblocker/lib/get-real-url.js) is found, and the key of a sealed address is the package\'s own address of it', innerFound && PPM.lawKey(`/sealed/${PASSX}/http://site.test/x?y=1`, `/sealed/${PASSX}/`) === 'http://site.test/x?y=1', JSON.stringify({ innerFound, key: PPM.lawKey(`/sealed/${PASSX}/http://site.test/x?y=1`, `/sealed/${PASSX}/`) }));
  const nokeyOf = async (M) => { const { s, ask } = await lawRoad(M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, keyOf: () => '' })); got.length = 0;
    await ask('/nokey', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    await ask('/nokey-elsewhere', { headers: { ...XHR, 'x-page-own': 'n' } });
    const nk = got.find((x) => x.url === '/nokey-elsewhere');
    await closedIn(s); return nk; };
  const nk = await nokeyOf(PPM);
  ok('B-9d93 law follow (r12542 F2): where the address cannot be read (its key the empty word) nothing is remembered and nothing covered — a preflight at one address never covers a fetch at another', !!nk && !has(nk, 'x-page-own'), JSON.stringify(nk && Object.keys(nk.headers)));
  const SRCF2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const keyless = MUP.load('src/server/proxy-pass.js', anchored(anchored(SRCF2, "  const freshOf = (e, key) => { if (!key) return null; const r = e.law && e.law.get(key); return r && mono() - r.at <= PREFLIGHT_MS ? r : null; };   // r12542 F2: no key, no memory\n", "  const freshOf = (e, key) => { const r = e.law && e.law.get(key); return r && mono() - r.at <= PREFLIGHT_MS ? r : null; };   // r12542 F2: no key, no memory\n", 'no key, no memory'), "    if (kind === 'preflight' && key) asks.set(req, { key, asked: namesOf(h['access-control-request-headers']), method: String(h['access-control-request-method']).toUpperCase() });   // r12535 M1: ONE MEMORY AN ADDRESS (r12542 F2: an address unread has none); r12786 B1: the ask waits on its own request for the site's answer\n", "    if (kind === 'preflight') asks.set(req, { key, asked: namesOf(h['access-control-request-headers']), method: String(h['access-control-request-method']).toUpperCase() });   // r12535 M1: ONE MEMORY AN ADDRESS (r12542 F2: an address unread has none); r12786 B1: the ask waits on its own request for the site's answer\n", 'an address unread asks nothing'), 'law-keyless');
  const nkRed = await nokeyOf(keyless);
  ok('RED CONTROL (r12786 B3: the empty key read as an address, in a copy): the preflight at one unread address covers the fetch at another — the header reaches the site', has(nkRed, 'x-page-own'), JSON.stringify(nkRed && Object.keys(nkRed.headers)));
  // r12842: A NAME SEEN WHERE NO PAGE CAN SET ONE NEVER PASSES AGAIN WHILE THIS HUB RUNS (no ageing; the cap kept). The ageing leg of
  // r12535 A3 restated: unseen past the old bound (10 min), the name still never passes. And the scene that ruled it: a front signs
  // every request but the preflights; the page, after its one load, sends only unsigned preflights for longer than the old bound, then
  // sets that name itself (the front would overwrite its value with the person's): it never passes. RED: the tip's ageing, in a copy.
  const OLD_BOUND = 10 * 60 * 1000;   // the tip's LEARNED_MS, gone with r12842
  const neverOf = async (M) => {
    let steady = 5000000; const Pm = M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, mono: () => steady }); const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/age', { headers: { ...NAV, 'x-other-own': 'front?', 'x-made-in-front': 'front' } });   // both learned
    steady += OLD_BOUND / 2; await ask('/age2', { headers: { ...NAV, 'x-made-in-front': 'front' } });   // the front's name seen again
    steady += OLD_BOUND / 2 + 1;   // x-other-own unseen past the old bound
    await ask('/wide?age', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-other-own, x-made-in-front' } });
    await ask('/wide?age', { headers: { ...XHR, 'x-other-own': 'own', 'x-made-in-front': 'asked' } });
    const ag = got.find((x) => x.url === '/wide?age' && x.method === 'GET');
    await ask('/scene', { headers: { ...NAV, 'x-person-id': 'the person' } });   // the page's one load, signed by the front
    for (let i = 0; i < 11; i++) { steady += 60000; await ask('/star-scene', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } }); }   // unsigned preflights alone, 11 min
    await ask('/star-scene', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-person-id' } });   // the page asks the name; the site allows it
    await ask('/star-scene', { headers: { ...XHR, 'x-person-id': 'the person' } });   // the page sets it; the front overwrites it with the person's
    const sc = got.filter((x) => x.url === '/star-scene' && x.method === 'GET').pop();
    await closedIn(s);
    return { other: has(ag, 'x-other-own'), front: has(ag, 'x-made-in-front'), person: has(sc, 'x-person-id'), asked: !!ag && !!sc };
  };
  const nv = await neverOf(PPM);
  ok('B-9d93 law follow (r12842): a name seen where no page sets one never passes again — unseen past the old bound (10 min) it is still dropped, asked and allowed; a front\'s name seen again stays dropped', nv.asked && !nv.other && !nv.front, JSON.stringify(nv));
  ok('B-9d93 law follow (r12842, the scene): a front\'s name carried by the page\'s one load, then only unsigned preflights for 11 min, then the page sets that name itself after a preflight the site allows — it does not pass (the person\'s value never leaves)', nv.asked && !nv.person, JSON.stringify(nv));
  const SRCAGE = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const ageing = MUP.load('src/server/proxy-pass.js', anchored(SRCAGE, "  const learned = (n) => learnedNames.has(n);   // r12842: a name seen where no page can set one never passes again while this hub runs (no ageing; the cap kept)\n", "  const learned = (n) => { const at = learnedNames.get(n); return at !== undefined && mono() - at <= 600000; };\n", 'the ageing'), 'law-ageing');
  const nvRed = await neverOf(ageing);
  ok('RED CONTROL (the tip\'s ageing, in a copy: a learned name aged out after 10 min unseen): the unseen name passes past the bound, and in the scene the person\'s value reaches the site', nvRed.other && nvRed.person, JSON.stringify(nvRed));
  // r12786 B1: ONE ENTRY's NAMES BOUNDED BY A CONSTANT NO PAGE MOVES — one address preflighted many times, each time with a fresh name,
  // keeps LAW_NAMES_MAX of the names (the newest); and a page's ask alone renews nothing: an address whose second ask the site never
  // answers ages from its only answer, one whose second ask is answered is renewed. REDs, each in a copy: the bound cut (the tip's
  // join kept every name), the ask recorded at once (the tip renewed the entry at each ask).
  const SRCB = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const N_FRESH = PPM.LAW_NAMES_MAX + 16;
  const freshNamesOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    for (let i = 0; i < N_FRESH; i++) await ask('/fresh', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': `x-n-${i}` } });
    const all = {}; for (let i = 0; i < N_FRESH; i++) all[`x-n-${i}`] = String(i);
    await ask('/fresh', { headers: { ...XHR, ...all } });
    const f = got.find((x) => x.url === '/fresh' && x.method === 'GET');
    await closedIn(s);
    return { passed: f ? Object.keys(f.headers).filter((n) => n.startsWith('x-n-')).length : -1, newest: has(f, `x-n-${N_FRESH - 1}`), oldest: has(f, 'x-n-0') };
  };
  const fnm = await freshNamesOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok(`B-9d93 law follow's small follow (r12786 B1): one address preflighted ${N_FRESH} times, each with a fresh name, keeps ${PPM.LAW_NAMES_MAX} of the names — the newest passes, the oldest is dropped first`, fnm.passed === PPM.LAW_NAMES_MAX && fnm.newest && !fnm.oldest, JSON.stringify(fnm));
  const noBound = MUP.load('src/server/proxy-pass.js', anchored(SRCB, "const LAW_NAMES_MAX = 64;   // r12786 B1: the names (and the methods) one memory entry holds, each list: a constant no page moves, the oldest dropped first\n", "const LAW_NAMES_MAX = Infinity;   // r12786 B1: the names (and the methods) one memory entry holds, each list: a constant no page moves, the oldest dropped first\n", 'the bound of an entry'), 'law-nobound');
  const fnmRed = await freshNamesOf(noBound.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok(`RED CONTROL (the bound cut, in a copy: the tip's join kept every name a page asked): all ${N_FRESH} names pass`, fnmRed.passed === N_FRESH, JSON.stringify(fnmRed));
  const askAloneOf = async (Pm, tick) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0; muted.clear();
    const pre = (u) => ask(u, { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    await pre('/mute'); await pre('/renew');   // both answered
    tick(PPM.PREFLIGHT_MS * 2 / 3);
    await pre('/mute'); await pre('/renew');   // the site never answers /mute's second ask; /renew's is answered
    tick(PPM.PREFLIGHT_MS / 3 + 1);   // past PREFLIGHT_MS from /mute's only answer
    await ask('/mute', { headers: { ...XHR, 'x-page-own': 'mute' } }); await ask('/renew', { headers: { ...XHR, 'x-page-own': 'renew' } });
    const pick = (u) => got.find((x) => x.url === u && x.method === 'GET');
    const out = { mute: has(pick('/mute'), 'x-page-own'), renew: has(pick('/renew'), 'x-page-own'), muteAsks: got.filter((x) => x.url === '/mute' && x.method === 'OPTIONS').length };
    await closedIn(s); return out;
  };
  { let steady = 3000000; const mk = (M) => M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, mono: () => steady }); const tick = (ms) => { steady += ms; };
    const aa = await askAloneOf(mk(PPM), tick);
    ok('B-9d93 law follow\'s small follow (r12786 B1): a page\'s ask alone renews nothing — the address whose second ask the site never answered ages from its only answer (its header dropped past PREFLIGHT_MS); the address whose second ask was answered is renewed (its header passes)', !aa.mute && aa.renew && aa.muteAsks === 2, JSON.stringify(aa));
    const atAsk = MUP.load('src/server/proxy-pass.js', anchored(SRCB, "    if (kind === 'preflight' && key) asks.set(req, { key, asked: namesOf(h['access-control-request-headers']), method: String(h['access-control-request-method']).toUpperCase() });   // r12535 M1: ONE MEMORY AN ADDRESS (r12542 F2: an address unread has none); r12786 B1: the ask waits on its own request for the site's answer\n", "    if (kind === 'preflight' && key) remember(e, { key, asked: namesOf(h['access-control-request-headers']), method: String(h['access-control-request-method']).toUpperCase() }, [], []);   // r12535 M1: ONE MEMORY AN ADDRESS (r12542 F2: an address unread has none); r12786 B1: the ask waits on its own request for the site's answer\n", 'the ask recorded at once'), 'law-atask');
    const aaRed = await askAloneOf(mk(atAsk), tick);
    ok('RED CONTROL (the ask recorded at once, in a copy, as the tip did): the unanswered ask renews the entry — the header passes past the bound', aaRed.mute && aaRed.muteAsks === 2, JSON.stringify(aaRed)); }
  // r12786 B2 + B3 (the fence's order): a name of the families a script never sets (sec-, proxy-) never passes by the memory, under a
  // star or not; a preflight that asks the cookie and the two authorization names, answered with the star, sends none of the three to
  // the site; site A's answer does not cover site B at the same path. RED (B2): the families' clause cut from the page's-own judge (pageOwn, which covers reads), in a copy.
  const fenceOf = async (Pm) => {
    const { s, pp } = await lawRoad(Pm); got.length = 0;
    const raw = (host, u, method, headers) => new Promise((resolve) => { const q = http.request({ host: '127.0.0.1', port: s.address().port, path: `/sealed/${pp}/http://${host}:${SP}${u}`, method, headers }, (r) => { r.resume(); r.on('end', () => resolve(r.statusCode)); }); q.on('error', () => resolve(0)); q.setTimeout(6000, () => { q.destroy(); resolve(0); }); q.end(); });
    const pre = (host, u, names) => raw(host, u, 'OPTIONS', { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': names });
    await pre('site.test', '/star-fam', 'sec-made-up, proxy-made-up, x-page-own');
    await raw('site.test', '/star-fam', 'GET', { ...XHR, 'sec-made-up': 's', 'proxy-made-up': 'p', 'x-page-own': 'fam' });
    await pre('site.test', '/star-cred', 'cookie, authorization, proxy-authorization');
    await raw('site.test', '/star-cred', 'GET', { ...XHR, cookie: 'sid=person', authorization: 'Bearer person', 'proxy-authorization': 'Basic person', 'x-page-own': 'cred' });
    await pre('site.test', '/star-ab', 'x-page-own');
    await raw('other.test', '/star-ab', 'GET', { ...XHR, 'x-page-own': 'b' });
    await raw('site.test', '/star-ab', 'GET', { ...XHR, 'x-page-own': 'a' });
    const at = (host, u) => got.find((x) => x.url === u && x.method === 'GET' && String(x.headers.host || '').startsWith(host));
    const out = { fam: at('site.test', '/star-fam'), cred: at('site.test', '/star-cred'), b: at('other.test', '/star-ab'), a: at('site.test', '/star-ab') };
    await closedIn(s); return out;
  };
  const fc = await fenceOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock })), keys = (x) => x && Object.keys(x.headers);
  ok('B-9d93 law follow\'s small follow (r12786 B2): under a star preflight that named the two, sec-made-up and proxy-made-up (families a script never sets) never reach the site; the page\'s own x-page-own beside the two does', !!fc.fam && !has(fc.fam, 'sec-made-up') && !has(fc.fam, 'proxy-made-up') && has(fc.fam, 'x-page-own'), JSON.stringify(keys(fc.fam)));
  ok('B-9d93 law follow\'s small follow (r12786 B3): a preflight asking the cookie, authorization and proxy-authorization, answered with the star — none of the three reaches the site on the fetch after it (the page\'s own name beside the three does)', !!fc.cred && !has(fc.cred, 'cookie') && !has(fc.cred, 'authorization') && !has(fc.cred, 'proxy-authorization') && has(fc.cred, 'x-page-own'), JSON.stringify(keys(fc.cred)));
  ok('B-9d93 law follow\'s small follow (r12786 B3): site A\'s answer does not cover site B at the same path — the header dropped at other.test, passed at site.test', !!fc.b && !has(fc.b, 'x-page-own') && has(fc.a, 'x-page-own'), JSON.stringify({ b: keys(fc.b), a: keys(fc.a) }));
  const noFam = MUP.load('src/server/proxy-pass.js', anchored(SRCB, "  const pageOwn = (r, n) => !!r && !SCRIPT_NEVER.some((p) => n.startsWith(p)) && (freshIn(r.asked, n) || freshIn(r.names, '*') || freshIn(r.names, n));\n", "  const pageOwn = (r, n) => !!r && (freshIn(r.asked, n) || freshIn(r.names, '*') || freshIn(r.names, n));\n", 'the families a script never sets'), 'law-nofam');
  const fcRed = await fenceOf(noFam.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the families\' clause cut from the page\'s-own judge, in a copy): the star carries sec-made-up and proxy-made-up to the site', has(fcRed.fam, 'sec-made-up') && has(fcRed.fam, 'proxy-made-up'), JSON.stringify(keys(fcRed.fam)));
  // r12786 B4: an unmarked request that asks for a document (a navigation over plain http) is a load — it passes nothing, and a name
  // added in front on the pass's first such load (no script preceded it) is learned and never passes, even where a star preflight
  // named it later (r12839 M: the later load does not teach it again, it is the page's own there; r12843 named it). RED: every unmarked
  // request the unmarked kind (the tip), in a copy.
  const docOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/doc-first', { headers: { accept: 'text/html,application/xhtml+xml', 'x-front-doc': 'the person' } });   // the pass's first load: the front's name on it, nothing asked yet
    await ask('/star-doc', { method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-front-doc' } });
    await ask('/star-doc', { headers: { accept: 'text/html,application/xhtml+xml', 'x-front-doc': 'the person' } });
    const d = got.find((x) => x.url === '/star-doc' && x.method === 'GET');
    const out = { served: !!d, carried: has(d, 'x-front-doc'), learned: Pm.learned().includes('x-front-doc') };
    await closedIn(s); return out;
  };
  const dc = await docOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('B-9d93 law follow\'s small follow (r12786 B4): an unmarked request asking for a document (Accept text/html) is a load — it passes nothing; the front\'s name, learned at the pass\'s first load, never reaches the site, though a star preflight named it later', dc.served && !dc.carried && dc.learned, JSON.stringify(dc));
  const noDoc = MUP.load('src/server/proxy-pass.js', anchored(SRCB, "  if (d == null) return /text\\/html/i.test(String(h.accept || '')) ? 'load' : 'unmarked';   // r12786 B4: an unmarked request that asks for a document is a navigation's: a load\n", "  if (d == null) return 'unmarked';\n", 'an unmarked document'), 'law-nodoc');
  const dcRed = await docOf(noDoc.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (every unmarked request the unmarked kind, in a copy: the tip): the star preflight covers the front\'s name on the navigation — it reaches the site', dcRed.carried, JSON.stringify(dcRed));
  // r12839 M: A REQUEST A PAGE'S SCRIPT CAN SHAPE NEVER TEACHES — over plain http (no marks) a script's fragment fetch asking for
  // text/html is a load: the name its preflight made the page's own is neither passed on it nor taught, and passes on the page's JSON
  // fetch after it; the first load of a pass (nothing asked yet) still teaches a name it carries (r12880 M2: the fragment load is not the
  // pass's first request, so it teaches nothing). RED: a load taught every name, in a copy.
  const fragOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/frag-first', { headers: { accept: 'text/html', 'x-front-first': 'the person' } });   // the pass's first load: nothing asked yet
    const firstTaught = Pm.learned().includes('x-front-first');
    await ask('/wide-frag', { method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-page-own' } });
    await ask('/wide-frag', { headers: { origin: 'null', accept: 'text/html, */*; q=0.01', 'x-page-own': 'fragment' } });   // the fragment load
    const taughtOwn = Pm.learned().includes('x-page-own');
    await ask('/wide-frag', { headers: { origin: 'null', accept: 'application/json', 'x-page-own': 'json' } });
    const gets = got.filter((x) => x.url === '/wide-frag' && x.method === 'GET');
    await closedIn(s);
    return { firstTaught, fragCarried: has(gets[0], 'x-page-own'), taughtOwn, jsonCarried: has(gets[1], 'x-page-own'), n: gets.length };
  };
  const fr = await fragOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('B-9d93 law follow (r12839 M): over plain http a script\'s fragment fetch (Accept text/html, a load) carries the name its preflight allowed — not passed on it and NOT learned; the same name then passes on the page\'s JSON fetch; the pass\'s first load (nothing asked) still teaches what it carries', fr.n === 2 && fr.firstTaught && !fr.fragCarried && !fr.taughtOwn && fr.jsonCarried, JSON.stringify(fr));
  const SRCM = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const teachAll = MUP.load('src/server/proxy-pass.js', anchored(SRCM, "      const teach = kind === 'load' && h['sec-fetch-dest'] == null && !first ? [] : carried;   // r12880 M2: where no fetch mark stands, only the pass's first request teaches as a load; a later load known only by its Accept teaches nothing\n", "      const teach = carried;\n", 'a load known by its Accept'), 'law-teachall');
  const frRed = await fragOf(teachAll.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the tip, in a copy: a load teaches every name it carries): the fragment load teaches the page\'s own name — dropped on the page\'s JSON fetch after it', frRed.taughtOwn && !frRed.jsonCarried, JSON.stringify(frRed));
  // r12839 shoulds: the order at a re-stamp when the cap is met (64 names asked, the oldest asked again, then one newer: the re-stamped
  // name survives, the next oldest goes); two preflights of one address in flight together both join; one answer wider than the
  // constant keeps its newest LAW_NAMES_MAX (the page's asked names, kept apart, still pass); an answer with an error status joins
  // nothing (the browser fails that preflight). RED (the last): the status line cut, in a copy.
  const shouldsOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    const pre = (u, names) => ask(u, { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': names } });
    for (let i = 0; i < PPM.LAW_NAMES_MAX; i++) await pre('/restamp', `x-r-${i}`);
    await pre('/restamp', 'x-r-0'); await pre('/restamp', `x-r-${PPM.LAW_NAMES_MAX}`);
    await ask('/restamp', { headers: { ...XHR, 'x-r-0': 'kept', 'x-r-1': 'gone' } });
    await Promise.all([pre('/join', 'x-ja'), pre('/join', 'x-jb')]);
    await ask('/join', { headers: { ...XHR, 'x-ja': 'a', 'x-jb': 'b' } });
    await pre('/w70', 'x-page-own');
    await ask('/w70', { headers: { ...XHR, 'x-page-own': 'own', 'x-w-0': 'old', 'x-w-69': 'new' } });
    await pre('/err', 'x-page-own');
    await ask('/err', { headers: { ...XHR, 'x-page-own': 'err' } });
    const at = (u) => got.find((x) => x.url === u && x.method === 'GET');
    const out = { r0: has(at('/restamp'), 'x-r-0'), r1: has(at('/restamp'), 'x-r-1'), ja: has(at('/join'), 'x-ja'), jb: has(at('/join'), 'x-jb'), wOwn: has(at('/w70'), 'x-page-own'), w0: has(at('/w70'), 'x-w-0'), w69: has(at('/w70'), 'x-w-69'), err: has(at('/err'), 'x-page-own'), errAsked: got.some((x) => x.url === '/err' && x.method === 'OPTIONS') };
    await closedIn(s); return out;
  };
  const sh = await shouldsOf(PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok(`B-9d93 law follow (r12839, a should): ${PPM.LAW_NAMES_MAX} names asked at one address, the oldest asked again, then one newer — the re-stamped name passes, the next oldest is the one dropped`, sh.r0 && !sh.r1, JSON.stringify(sh));
  ok('B-9d93 law follow (r12839, a should): two preflights of one address in flight together — both asks join, both names pass', sh.ja && sh.jb, JSON.stringify(sh));
  ok(`B-9d93 law follow (r12839, a should; named item (1)): one answer allowing 70 names keeps its newest ${PPM.LAW_NAMES_MAX} (x-w-69 passes, x-w-0 is dropped); the page's asked name, kept apart, still passes`, sh.wOwn && !sh.w0 && sh.w69, JSON.stringify(sh));
  ok('B-9d93 law follow (r12839, a should): a preflight the site answers with an error status (500) joins nothing — the name the page asked is dropped on the fetch after it (the browser fails such a preflight and sends nothing)', sh.errAsked && !sh.err, JSON.stringify(sh));
  const SRCS = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const noStatus = MUP.load('src/server/proxy-pass.js', anchored(SRCS, "    const st = Number(data.remoteResponse && data.remoteResponse.statusCode); if (!(st >= 200 && st <= 299)) return;   // r12839 (a should): an answer that is not ok fails the preflight in the browser — nothing of it joins the memory\n", '', 'the answer\'s status'), 'law-nostatus');
  const shRed = await shouldsOf(noStatus.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the status line cut, in a copy): the error answer joins the memory — the asked name passes on the fetch after it', shRed.err, JSON.stringify({ err: shRed.err }));
  // r12880 M2: WHERE A REQUEST CARRIES NO FETCH MARK, ONLY THE PASS'S FIRST REQUEST TEACHES AS A LOAD (the frame's own navigation: no
  // script of that page exists yet); every later load known only by its Accept teaches nothing; a marked load, a preflight and a socket
  // teach as before. The round's scenes (the address's entry, bounded, is no longer asked what to teach): one answer allowing 70 names,
  // then a text/html request carrying a name the entry dropped; the entry pushed out by other addresses (a copy with a ceiling of four),
  // then the same. Each: NOT learned, and the name still passes on a later JSON request after a preflight that asks it. RED of each:
  // this tip's teaching line (85334e622: a load known by its Accept taught what the entry did not hold), in a copy.
  const SRCM2 = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const tipTeach = MUP.load('src/server/proxy-pass.js', anchored(SRCM2, "      const teach = kind === 'load' && h['sec-fetch-dest'] == null && !first ? [] : carried;   // r12880 M2: where no fetch mark stands, only the pass's first request teaches as a load; a later load known only by its Accept teaches nothing\n", "      const own = kind === 'load' && h['sec-fetch-dest'] == null ? freshOf(e, key) : null, teach = own ? carried.filter((n) => !pageOwn(own, n)) : carried;   // r12839 M: a load known only by its Accept (a script can shape it) never teaches the page's own names\n", 'the round tip\'s teaching'), 'law-tipteach');
  const smallSrc = anchored(SRCM2, "const PREFLIGHT_KEEP_MAX = 1024;   // r12535 A2: a pass's memory is bounded by AGE; this is only the ceiling of addresses one pass holds at once\n", "const PREFLIGHT_KEEP_MAX = 4;   // r12535 A2: a pass's memory is bounded by AGE; this is only the ceiling of addresses one pass holds at once\n", 'a ceiling of four');
  const small = MUP.load('src/server/proxy-pass.js', smallSrc, 'law-small');
  const smallTip = MUP.load('src/server/proxy-pass.js', anchored(smallSrc, "      const teach = kind === 'load' && h['sec-fetch-dest'] == null && !first ? [] : carried;   // r12880 M2: where no fetch mark stands, only the pass's first request teaches as a load; a later load known only by its Accept teaches nothing\n", "      const own = kind === 'load' && h['sec-fetch-dest'] == null ? freshOf(e, key) : null, teach = own ? carried.filter((n) => !pageOwn(own, n)) : carried;   // r12839 M: a load known only by its Accept (a script can shape it) never teaches the page's own names\n", 'the round tip\'s teaching'), 'law-smalltip');
  const PLAINPRE = (names) => ({ method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': names } });
  const seventyOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/w70-doc', { headers: { accept: 'text/html' } });   // the pass's first request: the frame's own navigation
    await ask('/w70', PLAINPRE('x-page-own'));   // the site allows 70 names; the entry keeps the newest 64
    await ask('/w70', { headers: { origin: 'null', accept: 'text/html', 'x-w-0': 'dropped by the entry' } });   // inside the browser's window: no new preflight, a load by its Accept
    const taught = Pm.learned().includes('x-w-0');
    await ask('/w70-json', PLAINPRE('x-w-0')); await ask('/w70-json', { headers: { origin: 'null', accept: 'application/json', 'x-w-0': 'json' } });
    const j = got.find((x) => x.url === '/w70-json' && x.method === 'GET');
    await closedIn(s); return { taught, passes: has(j, 'x-w-0') };
  };
  const evictOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/ev-doc', { headers: { accept: 'text/html' } });   // the pass's first request
    await ask('/evict', PLAINPRE('x-ev'));
    for (let i = 0; i < 5; i++) await ask(`/ev-${i}`, PLAINPRE('x-page-own'));   // five other addresses push its entry out (a ceiling of four)
    await ask('/evict', { headers: { origin: 'null', accept: 'text/html', 'x-ev': 'pushed out' } });
    const taught = Pm.learned().includes('x-ev');
    await ask('/evict-json', PLAINPRE('x-ev')); await ask('/evict-json', { headers: { origin: 'null', accept: 'application/json', 'x-ev': 'json' } });
    const j = got.find((x) => x.url === '/evict-json' && x.method === 'GET');
    await closedIn(s); return { taught, passes: has(j, 'x-ev') };
  };
  const mk2 = (M) => M.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock });
  const sv = await seventyOf(mk2(PPM)), svRed = await seventyOf(mk2(tipTeach));
  ok('B-9d93 law follow (r12880 M2, the seventy-name scene): one answer allowing 70 names, then a text/html request carrying the first of those names (the entry kept the newest 64) — NOT learned; the name still passes on a later JSON request after a preflight that asks it', !sv.taught && sv.passes, JSON.stringify(sv));
  ok('RED CONTROL (this tip\'s teaching line, in a copy: the entry asked what a load teaches): the dropped name is taught — the page\'s own header is then dropped on its JSON request, for the hub\'s life', svRed.taught && !svRed.passes, JSON.stringify(svRed));
  const ev = await evictOf(mk2(small)), evRed = await evictOf(mk2(smallTip));
  ok('B-9d93 law follow (r12880 M2, the eviction scene, a ceiling of four in a copy): the address\'s entry pushed out by five other addresses, then a text/html request carrying its name — NOT learned; the name still passes on a later JSON request after a preflight that asks it', !ev.taught && ev.passes, JSON.stringify(ev));
  ok('RED CONTROL (this tip\'s teaching line, the same ceiling, in a copy): with the entry gone the load teaches every name it carries — the page\'s own header then dropped', evRed.taught && !evRed.passes, JSON.stringify(evRed));
  // the pass's first request teaches a front's name; its SECOND text/html request, carrying a new name, teaches nothing; a preflight and
  // a socket after that still teach what each carries; a preflight's ASKED names are never taught (r12880 s2). RED: this tip's teaching line.
  const secondOf = async (Pm) => {
    const { s, ask, pp } = await lawRoad(Pm); s.on('upgrade', (q, so, hd) => Pm.upgrade(q, so, hd)); got.length = 0;
    await ask('/p1', { headers: { accept: 'text/html', 'x-front-one': 'the person' } });   // the pass's first request
    await ask('/p2', { headers: { accept: 'text/html', 'x-front-two': 'the person' } });   // its second, a load by its Accept
    await ask('/p3', { method: 'OPTIONS', headers: { origin: 'null', 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-asked-only', 'x-front-pf': 'the person' } });
    await new Promise((resolve) => { const c = net.connect(s.address().port, '127.0.0.1', () => c.write(`GET /sealed/${pp}/http://site.test:${SP}/ws HTTP/1.1\r\nHost: 127.0.0.1\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nX-Front-Ws2: the person\r\n\r\n`)); const t = setTimeout(() => { c.destroy(); resolve(); }, 300); c.on('data', () => {}); c.on('close', () => { clearTimeout(t); resolve(); }); c.on('error', () => {}); });
    const L2 = Pm.learned();
    await closedIn(s);
    return { one: L2.includes('x-front-one'), two: L2.includes('x-front-two'), pf: L2.includes('x-front-pf'), ws: L2.includes('x-front-ws2'), askedOnly: L2.includes('x-asked-only') };
  };
  const sc2 = await secondOf(mk2(PPM)), sc2Red = await secondOf(mk2(tipTeach));
  ok('B-9d93 law follow (r12880 M2): over plain http the pass\'s first request teaches a front\'s name; its SECOND text/html request, carrying a new name, teaches nothing; a preflight and a socket after that still teach the names each carries', sc2.one && !sc2.two && sc2.pf && sc2.ws, JSON.stringify(sc2));
  ok('B-9d93 law follow (r12880, a should): a preflight\'s ASKED names (inside Access-Control-Request-Headers) are never taught', !sc2.askedOnly, JSON.stringify(sc2));
  ok('RED CONTROL (this tip\'s teaching line, in a copy): the second text/html request teaches its new name', sc2Red.two, JSON.stringify(sc2Red));
  // r12880 shoulds: a front that adds a fresh name a request fills the cap, and the name in hand at every request (its identity) survives;
  // a name the page set first and a front's request (a navigation) carries later never passes again
  const capOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    for (let i = 0; i < PPM.LEARNED_MAX + 10; i++) await ask(`/cap${i}`, { headers: { ...NAV, 'x-person-id': 'the person', [`x-fresh-${i}`]: 'f' } });
    const L3 = Pm.learned(); await closedIn(s);
    return { id: L3.includes('x-person-id'), size: L3.length, oldest: L3.includes('x-fresh-0'), newest: L3.includes(`x-fresh-${PPM.LEARNED_MAX + 9}`) };
  };
  const cp = await capOf(mk2(PPM));
  ok(`B-9d93 law follow (r12880, a should): a front adding a fresh name at each of ${PPM.LEARNED_MAX + 10} navigations fills the cap (${PPM.LEARNED_MAX}) — the oldest fresh name goes, the identity name in hand at every request survives`, cp.id && cp.size === PPM.LEARNED_MAX && !cp.oldest && cp.newest, JSON.stringify(cp));
  const lateOf = async (Pm) => {
    const { s, ask } = await lawRoad(Pm); got.length = 0;
    await ask('/late-doc', { headers: { ...NAV } });   // the pass's first request, no front name yet
    const pre = () => ask('/wide-late', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-late' } });
    await pre(); await ask('/wide-late', { headers: { ...XHR, 'x-late': 'mine' } });   // the page's own: passes
    await ask('/late-nav', { headers: { ...NAV, 'x-late': 'a front' } });   // a navigation carries it: learned
    await pre(); await ask('/wide-late', { headers: { ...XHR, 'x-late': 'mine again' } });
    const gs = got.filter((x) => x.url === '/wide-late' && x.method === 'GET');
    await closedIn(s); return { first: has(gs[0], 'x-late'), after: has(gs[1], 'x-late'), learned: Pm.learned().includes('x-late') };
  };
  const lt = await lateOf(mk2(PPM));
  ok('B-9d93 law follow (r12880, a should): a name the page set first passes; once a navigation carries it (a front\'s), it is learned and never passes again — the page\'s own later request drops it', lt.first && !lt.after && lt.learned, JSON.stringify(lt));
  // r12882 s1: the drop of a learned name a page asked for and its site allowed is said ONCE a hub run, in the journal, by its code and
  // never the name; a second such drop says nothing
  { const said = []; const sink = { warn: (m) => said.push(String(m)), log: (m) => said.push(String(m)), error: (m) => said.push(String(m)), info: () => {} };
    const Pq = PPM.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock, log: sink }); const { s, ask } = await lawRoad(Pq); got.length = 0;
    await ask('/said-doc', { headers: { ...NAV, 'x-made-in-front': 'the person' } });   // learned where no page can set one
    const pre = () => ask('/wide-said', { method: 'OPTIONS', headers: { ...XHR, 'access-control-request-method': 'GET', 'access-control-request-headers': 'x-made-in-front' } });
    await pre(); await ask('/wide-said', { headers: { ...XHR, 'x-made-in-front': 'asked' } });   // the page asked, the site allowed: dropped, said
    await pre(); await ask('/wide-said', { headers: { ...XHR, 'x-made-in-front': 'asked again' } });   // a second drop: nothing said
    const lines = said.filter((l) => l.includes('sealed-learned-drop'));
    await closedIn(s);
    ok('B-9d93 law follow (r12882 s1): the first drop of a learned name a page asked for and its site allowed is said ONCE in the journal, by its code and never the name; a second drop says nothing', lines.length === 1 && lines[0] === PPM.LEARNED_DROP_LINE && !lines[0].includes('x-made-in-front') && !got.filter((x) => x.url === '/wide-said' && x.method === 'GET').some((x) => has(x, 'x-made-in-front')), JSON.stringify({ lines, said: said.length })); }
  // r12535 M2: the sub-resource instance's request step drops Alt-Used too (beside the cookie and the authorizations)
  { const hs = { 'alt-used': 'hub.example', cookie: 'c=1', accept: '*/*' }; PPM.subresourceRequest({ headers: hs, url: 'http://site.test/s.js' }); const hs2 = { 'alt-used': 'hub.example', accept: '*/*' }; PPM.sealedRequest({ headers: hs2, url: 'http://site.test/' });
    ok('B-9d93 law follow (r12535 M2): Alt-Used is deleted by the sealed road\'s request step and the sub-resource instance\'s, beside the cookie', hs['alt-used'] === undefined && hs2['alt-used'] === undefined && hs.accept === '*/*', JSON.stringify({ hs, hs2 })); }
  const SRCLAW = fs.readFileSync(path.join(REPO, 'src/server/proxy-pass.js'), 'utf8');
  const tenLines = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "      for (const n of teach) { learnedNames.delete(n); learnedNames.set(n, mono()); }   // seen again moves to the newest end (the cap drops the oldest first; r12842: never aged)\n", '', 'the learned set'), 'law-ten');
  const lwRed = await hostile(tenLines.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the ten lines as written, in a copy: nothing learned): the hostile page names the front\'s header in its preflight and the person\'s value reaches the site', has(lwRed.api, 'x-made-in-front'), JSON.stringify({ api: lwRed.api && Object.keys(lwRed.api.headers) }));
  const noMemory = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "      const pass = page && !learned(n) && covers(r, method, n);   // the page's own, inside what the browser may send with no new preflight\n", "      const pass = false;\n", 'the preflight memory'), 'law-nomem');
  const lwRed2 = await hostile(noMemory.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (the law without the preflight memory, in a copy): the page\'s own header is lost on its fetch', !!lwRed2.api && !has(lwRed2.api, 'x-page-own'), JSON.stringify({ api: lwRed2.api && Object.keys(lwRed2.api.headers) }));
  const atP1Law = MUP.load('src/server/proxy-pass.js', anchored(SRCLAW, "    if (!headerLaw(req, e, keyOf(full, `${PREFIX}${m[1]}/`), requestKind(req))) return wordsPage(res, 431, LAW_REFUSED_WORDS[lang] || LAW_REFUSED_WORDS.en);   // r12151 step two: the header law, before the package reads (r12535 M1: the address as the package reads it; r12542 F1: refused by name)\n", '', 'the law at the door'), 'law-p1tip');
  const lwRed3 = await hostile(atP1Law.create({ Unblocker, lookup, dial, hubAddrs: () => [], now: () => clock }));
  ok('RED CONTROL (P1\'s tip, in a copy: no law at the door): the made-up header reaches the site on a navigation and on the page\'s fetch', has(lwRed3.nav, 'x-made-in-front') && has(lwRed3.api, 'x-made-in-front'), JSON.stringify({ nav: lwRed3.nav && Object.keys(lwRed3.nav.headers) }));
  await new Promise((r) => site.close(r));
}

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
